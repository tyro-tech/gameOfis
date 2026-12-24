/**
 * Arayüz v3, MÜREKKEP DİLİ (Cenk 2026-12-22 "hudları, butonları, terfi ekranını… görsel upgrade edelim"): ortak
 * parçaların çizimi. Ölçüt boyalı kapak ve `art/pinar-ink.ts`: kalın mürekkep kontur, sağ alta kaymış sert gölge, iki
 * ton + tek parlama, krem kâğıt, sarı, kırmızı, siyah şerit, yarım ton nokta. Malzeme ofis evrakı.
 *
 * Saf (DOM/Phaser yok, Vitest): her parça bir kez çizilen RGBA piksel dizisi. Kenarları `cut` ile dokuz dilime ayrılır;
 * köşedeki süs (parlama, nokta, kıvrım, koçan) dilimin içinde kaldığı için büyüyünce gerilmez. 1 piksel = 1 mantıksal
 * px (ikonlar ve büyük figürle aynı yoğunluk). Sahne tarafı: `ui/kit-parts.ts`.
 */
export const KIT = {
  ink: '#15171c',
  /** masa: mürekkep moru, kontur ve sarı üstünde seçilir */
  desk: '#3b3768',
  deskDot: '#454179',
  deskSh: '#2b284e',
  paper: '#fbf3df',
  paperHi: '#ffffff',
  paperSh: '#e0d1ae',
  line: '#cdbd98',
  kraft: '#e9bd62',
  kraftHi: '#ffdf98',
  kraftSh: '#c48f34',
  yellow: '#ffd23f',
  yellowHi: '#fff2b3',
  yellowSh: '#e7a41c',
  red: '#d9263f',
  redHi: '#ff8d97',
  redSh: '#8f1229',
  blue: '#7fa6ea',
  blueHi: '#d5e4ff',
  blueSh: '#4d72b8',
  mint: '#5fcf97',
  mintSh: '#2f9a66',
  pink: '#f58fb4',
  pinkSh: '#cf5a87',
  /** kâğıt üstünde ikincil yazı (≥ 7:1) */
  soft: '#4a4258',
  /** kâğıt üstünde anlamlı renkli yazı (≥ 4,5:1) */
  good: '#12693d',
  bad: '#a81c31',
  link: '#2d4fa8',
} as const;

export const num = (hex: string) => parseInt(hex.slice(1), 16);

export interface Art {
  w: number;
  h: number;
  /** dilim: sol, sağ, üst, alt */
  cut: [number, number, number, number];
  px: Uint8ClampedArray;
}
type Mask = (x: number, y: number) => boolean;

class Pad {
  readonly px: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Uint8ClampedArray(w * h * 4);
  }
  set(x: number, y: number, c: string | null, a = 255) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      n = c ? num(c) : 0;
    this.px.set(c ? [(n >> 16) & 255, (n >> 8) & 255, n & 255, a] : [0, 0, 0, 0], i);
  }
  fill(m: Mask, c: string | null, a = 255) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (m(x, y)) this.set(x, y, c, a);
  }
  rect(x: number, y: number, w: number, h: number, c: string | null, a = 255) {
    this.fill((i, j) => i >= x && j >= y && i < x + w && j < y + h, c, a);
  }
  art(cut: number | [number, number, number, number]): Art {
    return { w: this.w, h: this.h, px: this.px, cut: typeof cut === 'number' ? [cut, cut, cut, cut] : cut };
  }
}

/** köşesi `r` yuvarlak kutu (piksel basamaklı); `top` false: üst köşeler, `bot` false: alt köşeler düz */
const box =
  (x0: number, y0: number, w: number, h: number, r: number, top = true, bot = true): Mask =>
  (x, y) => {
    const i = x - x0,
      j = y - y0;
    if (i < 0 || j < 0 || i >= w || j >= h) return false;
    const up = j < r && top,
      dn = j >= h - r && bot;
    if (!up && !dn) return true;
    const dy = r - (up ? j : h - 1 - j) - 0.5,
      dx = Math.max(r - i - 0.5, r - (w - 1 - i) - 0.5);
    return dx <= 0 || dx * dx + dy * dy <= (r - 0.2) ** 2;
  };
const shift =
  (m: Mask, dx: number, dy: number): Mask =>
  (x, y) =>
    m(x - dx, y - dy);
/** `n` piksel aşınmış şekil (kontur içi) */
const erode =
  (m: Mask, n: number): Mask =>
  (x, y) => {
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) if (Math.abs(i) + Math.abs(j) <= n + 1 && !m(x + i, y + j)) return false;
    return true;
  };
/** yarım ton: 5 px ızgarada, `k(x,y)` 0–1 yoğunluğuyla büyüyen noktalar */
const halftone =
  (k: (x: number, y: number) => number): Mask =>
  (x, y) => {
    const row = Math.floor(y / 4),
      ox = (row % 2) * 3,
      gx = Math.floor((x + ox) / 6) * 6 - ox + 2.5,
      gy = row * 4 + 1.5,
      r = 2.3 * k(gx, gy);
    return r > 0.55 && Math.abs(x - gx) + Math.abs(y - gy) <= r;
  };

interface Sheet {
  w: number;
  h: number;
  line: number;
  drop: number;
  r: number;
  body: string;
  hi?: string;
  sh?: string;
  /** alt gölge bandı ve üst ışık satırı kalınlığı */
  band?: [number, number];
  /** sol üstte tek parlama lekesi */
  shine?: string;
  /** sağ alt köşede yarım ton (rengi) */
  dots?: string;
  out?: string;
  dropC?: string;
  /** basılı: yüz gölgenin üstüne oturur */
  press?: number;
}

/** kâğıt/plastik levha: sert gölge, kontur, iki ton gövde, parlama */
function sheet(o: Sheet, shape?: Mask): Pad {
  const p = new Pad(o.w, o.h),
    s = o.press ?? 0,
    fw = o.w - o.drop,
    fh = o.h - o.drop,
    face = shift(shape ?? box(0, 0, fw, fh, o.r), s, s),
    out = o.out ?? KIT.ink,
    inner = erode(face, o.line);
  for (let k = o.drop - s; k > 0; k--) p.fill(shift(face, k, k), o.dropC ?? KIT.ink);
  p.fill(face, out);
  p.fill(inner, o.body);
  const [bs, bh] = o.band ?? [3, 1];
  if (o.sh) p.fill((x, y) => inner(x, y) && !inner(x, y + bs), o.sh);
  if (o.hi) p.fill((x, y) => inner(x, y) && !inner(x, y - bh), o.hi);
  if (o.dots) {
    const d = halftone((x, y) => 1.15 - (fw + s - x + (fh + s - y) * 1.3) / 48);
    p.fill((x, y) => inner(x, y) && inner(x, y + 1) && d(x, y), o.dots);
  }
  if (o.shine) {
    const q = o.line + 3 + s;
    p.rect(q + 1, q, 5, 2, o.shine);
    p.rect(q, q + 1, 2, 4, o.shine);
    p.rect(q + 7, q, 2, 2, o.shine);
  }
  return p;
}

const BTN = {
  primary: { body: KIT.yellow, hi: KIT.yellowHi, sh: KIT.yellowSh, shine: '#ffffff' },
  second: { body: KIT.paper, hi: KIT.paperHi, sh: KIT.paperSh, shine: '#ffffff' },
  dark: { body: '#3b3663', hi: '#544d86', sh: '#2a264a', shine: '#8f87b8' },
  danger: { body: KIT.red, hi: KIT.redHi, sh: KIT.redSh, shine: '#ffc4ca' },
} as const;
/** düğme: basılınca yüz gölgesine oturur (`BTN_DROP - 1` px) */
export const BTN_DROP = 4,
  BTN_SINK = 3;
const btn = (k: keyof typeof BTN, press = 0) =>
  sheet({ w: 40, h: 40, line: 3, drop: BTN_DROP, r: 6, band: [3, 1], press, ...BTN[k] }).art(18);

/** Terfi evrakları: koçan (sol renkli sütun) + kâğıt. Tür malzemeden ayrılır (renk tek başına değil). */
export type CardKind = 'new' | 'up' | 'pas' | 'perk' | 'evo' | 'modA' | 'modB' | 'modC' | 'modD' | 'dept';
export const CARD_KINDS: readonly CardKind[] = [
  'new',
  'up',
  'pas',
  'perk',
  'evo',
  'modA',
  'modB',
  'modC',
  'modD',
  'dept',
];
interface CardSpec {
  stub: string;
  stubSh: string;
  dot: string;
  paper: string;
  sh: string;
}
export const CARD: Record<CardKind, CardSpec> = {
  // zimmet koçanı: delikli yırtma çizgisi, kenarda bilet çentiği
  new: { stub: KIT.yellow, stubSh: KIT.yellowSh, dot: '#f0b429', paper: '#fff8e2', sh: '#e6d7ae' },
  // terfi yazısı: antetli kâğıt, sağ üst köşesi kıvrık
  up: { stub: KIT.blue, stubSh: KIT.blueSh, dot: '#5f88d2', paper: '#f7f6ef', sh: '#cfd4de' },
  // yapışkan not: köşesiz, sağ altı kalkmış
  pas: { stub: KIT.mint, stubSh: KIT.mintSh, dot: '#45b680', paper: '#dcf5de', sh: '#acd8b6' },
  // yaka kartı: iri yuvarlak köşe, askı yuvası
  perk: { stub: KIT.pink, stubSh: KIT.pinkSh, dot: '#e06f9a', paper: '#ffeaf1', sh: '#efbfd0' },
  // sertifika: oyuk köşe, kırmızı iç çerçeve
  evo: { stub: KIT.red, stubSh: KIT.redSh, dot: '#b3182f', paper: '#ffe79a', sh: '#e3b23c' },
  modA: { stub: '#2ec4b6', stubSh: '#1a8b81', dot: '#22a89b', paper: '#e4f6f2', sh: '#b4d9d2' },
  modB: { stub: '#9c8fff', stubSh: '#6a5bd6', dot: '#8274f0', paper: '#efecff', sh: '#cbc3ee' },
  modC: { stub: '#f2b84b', stubSh: '#bd8420', dot: '#dc9f2f', paper: '#fff3da', sh: '#e6cd9c' },
  modD: { stub: '#ff8b98', stubSh: '#d25563', dot: '#ee7280', paper: '#ffeceb', sh: '#eec3c4' },
  dept: { stub: '#5a5486', stubSh: '#3d3863', dot: '#4b4576', paper: '#f1eee6', sh: '#d2ccc0' },
};
/** koçan genişliği (kontur dahil) ve kart gölgesi */
export const STUB_W = 72,
  CARD_DROP = 4;

function card(k: CardKind): Art {
  const c = CARD[k],
    W = STUB_W + 12 + 6 + 30,
    H = 74,
    fw = W - CARD_DROP,
    fh = H - CARD_DROP,
    px = STUB_W,
    near = (x: number, y: number, cx: number, cy: number, r: number) =>
      (x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2 < r * r;
  let shape: Mask = box(0, 0, fw, fh, 5);
  if (k === 'new') {
    const b = shape;
    shape = (x, y) => b(x, y) && !near(x, y, px, 0, 6) && !near(x, y, px, fh, 6);
  } else if (k === 'up') {
    const b = box(0, 0, fw, fh, 3);
    shape = (x, y) => b(x, y) && x - y < fw - 13;
  } else if (k === 'pas') {
    shape = (x, y) => x >= 0 && y >= 0 && x < fw && y < fh && x + y < fw + fh - 13;
  } else if (k === 'perk') shape = box(0, 0, fw, fh, 11);
  else if (k === 'evo') {
    shape = (x, y) =>
      x >= 0 &&
      y >= 0 &&
      x < fw &&
      y < fh &&
      ![0, fw].some((cx) => [0, fh].some((cy) => near(x, y, cx, cy, 7)));
  } else if (k !== 'dept') {
    // tadil: köşeleri kırpılmış teknik çizim paftası
    shape = (x, y) =>
      x >= 0 &&
      y >= 0 &&
      x < fw &&
      y < fh &&
      x + y >= 7 &&
      x - y < fw - 7 &&
      y - x < fh - 7 &&
      x + y < fw + fh - 8;
  }
  const p = sheet(
      { w: W, h: H, line: 3, drop: CARD_DROP, r: 5, body: c.paper, hi: '#ffffff', sh: c.sh },
      shape,
    ),
    inner = erode(shape, 3);
  // koçan: renk + üstten inen yarım ton + altta gölge
  p.fill((x, y) => inner(x, y) && x < px, c.stub);
  const d = halftone((x, y) => (y < 26 ? 1.05 - (x + y * 1.5) / 52 : 0));
  p.fill((x, y) => inner(x, y) && x < px - 1 && d(x, y), c.dot);
  p.fill((x, y) => inner(x, y) && x < px && !inner(x, y + 4), c.stubSh);
  if (k === 'new') {
    // yırtma çizgisi dikeyde gerilir: kesik çizgiyi sahne çizer (kit-parts perf), burada yalnız ince iz
    p.fill((x, y) => inner(x, y) && x >= px && x < px + 1, c.sh);
  } else p.fill((x, y) => inner(x, y) && x >= px - 1 && x < px + 1, KIT.ink);
  if (k === 'up') {
    // kıvrık köşe
    p.fill((x, y) => x - y >= fw - 16 && x - y < fw - 13 && x < fw && y >= 0 && y < 13, KIT.ink);
    p.fill(
      (x, y) => x - y >= fw - 26 && x - y < fw - 16 && x < fw - 3 && y >= 3 && y < 13 && x >= fw - 16,
      c.sh,
    );
    p.fill((x, y) => x >= fw - 17 && x < fw - 15 && y >= 0 && y < 15 && inner(x, y), KIT.ink);
    p.fill((x, y) => y >= 13 && y < 15 && x >= fw - 17 && inner(x, y), KIT.ink);
  }
  if (k === 'pas') {
    // kalkan köşe: altından koyu ton
    p.fill((x, y) => inner(x, y) && x + y >= fw + fh - 30 && x >= fw - 17 && y >= fh - 17, c.sh);
    p.fill((x, y) => inner(x, y) && (x === fw - 17 || y === fh - 17) && x + y >= fw + fh - 33, KIT.ink);
  }
  if (k === 'perk') {
    p.fill(box(26, 5, 20, 5, 2), KIT.ink);
    p.fill(box(28, 7, 16, 1, 0), '#6a63a8');
  }
  if (k === 'evo') {
    const i1 = erode(shape, 6),
      i2 = erode(shape, 8);
    p.fill((x, y) => i1(x, y) && !i2(x, y) && x > px + 2, KIT.red);
  }
  return p.art([STUB_W + 12, 30, 34, 34]);
}

/** Bütün parçalar (ad → çizim). Bir kez üretilir. */
export const KIT_ART: Record<string, () => Art> = {
  btn: () => btn('primary'),
  btn_p: () => btn('primary', BTN_SINK),
  cream: () => btn('second'),
  cream_p: () => btn('second', BTN_SINK),
  btn2: () => btn('dark'),
  btn2_p: () => btn('dark', BTN_SINK),
  danger: () => btn('danger'),
  danger_p: () => btn('danger', BTN_SINK),
  btn_off: () =>
    sheet({
      w: 40,
      h: 40,
      line: 3,
      drop: 4,
      r: 6,
      body: '#bdb6aa',
      sh: '#a29a8d',
      out: '#3b3646',
      dropC: '#2a2636',
    }).art(18),
  /** krem pano: kalın kontur, sert gölge, sağ altta yarım ton */
  paper: () =>
    sheet({
      w: 74,
      h: 74,
      line: 3,
      drop: 5,
      r: 6,
      body: KIT.paper,
      hi: '#ffffff',
      sh: KIT.paperSh,
      dots: '#ead9b2',
    }).art(36),
  /** siyah şerit pano (HUD, koyu kutular): ince krem iç çizgi yok, üstte tek ışık */
  dark: () =>
    sheet({
      w: 34,
      h: 34,
      line: 2,
      drop: 3,
      r: 5,
      body: '#25223c',
      hi: '#3a365c',
      sh: '#1a1830',
      dropC: '#0b0b10',
    }).art(15),
  /** koyu cam pano (karakter seçimi): sahne altından hafif geçer; mürekkep kontur, içte ince mor çizgi, kesik köşe */
  glass: () => {
    const n = 40,
      p = new Pad(n, n),
      cut = (x: number, y: number) => Math.min(x, n - 1 - x) + Math.min(y, n - 1 - y),
      edge = (x: number, y: number) => Math.min(x, y, n - 1 - x, n - 1 - y, cut(x, y) - 5);
    p.fill((x, y) => edge(x, y) >= 0, KIT.ink);
    p.fill((x, y) => edge(x, y) >= 3, '#6a6298', 235);
    p.fill((x, y) => edge(x, y) >= 4, '#1b172e', 226);
    return p.art(12);
  },
  /** karton dosya */
  folder: () =>
    sheet({
      w: 74,
      h: 74,
      line: 3,
      drop: 5,
      r: 7,
      body: KIT.kraft,
      hi: KIT.kraftHi,
      sh: KIT.kraftSh,
      dots: '#d6a23f',
    }).art(36),
  /** bildirim kâğıdı: normal krem, tehlikede pembe, sistem satırı siyah ekran */
  note: () =>
    sheet({
      w: 28,
      h: 28,
      line: 2,
      drop: 3,
      r: 4,
      body: KIT.paper,
      hi: '#ffffff',
      sh: KIT.paperSh,
      band: [2, 1],
    }).art(12),
  note_red: () =>
    sheet({
      w: 28,
      h: 28,
      line: 2,
      drop: 3,
      r: 4,
      body: '#ffe3e1',
      hi: '#ffffff',
      sh: '#f0b6b8',
      band: [2, 1],
    }).art(12),
  note_sys: () => sheet({ w: 28, h: 28, line: 2, drop: 3, r: 4, body: '#05070f', out: '#1f6f8f' }).art(12),
  /** siyah başlık şeridi (kapaktaki "SURVIVORS"): amber gölgeli */
  strip: () =>
    sheet({ w: 30, h: 26, line: 1, drop: 3, r: 4, body: KIT.ink, dropC: KIT.yellowSh }).art([13, 13, 11, 11]),
  /** küçük etiket: beyaz gövde, rengi sahnede `tint` */
  tag: () => sheet({ w: 18, h: 18, line: 2, drop: 0, r: 3, body: '#ffffff' }).art(6),
  /** dolum çubuğu yuvası ve üstüne binen kontur (dolgunun köşesini mürekkeple kapatır) */
  track: () =>
    sheet({ w: 18, h: 14, line: 2, drop: 0, r: 5, body: KIT.paper, hi: '#d9caa6', band: [1, 2] }).art([
      7, 7, 6, 6,
    ]),
  tube: () => {
    const p = new Pad(18, 14),
      f = box(0, 0, 18, 14, 5),
      i = erode(f, 2);
    p.fill((x, y) => (f(x, y) || x < 5 || x > 12) && !i(x, y) && (f(x, y) || y < 5 || y > 8), KIT.ink);
    return p.art([7, 7, 6, 6]);
  },
  /** seçili kart çerçevesi: kırmızı keçeli kalem + beyaz iç çizgi */
  sel: () => {
    const p = new Pad(34, 34),
      f = box(0, 0, 34, 34, 7),
      a = erode(f, 4),
      b = erode(f, 5);
    p.fill((x, y) => f(x, y) && !a(x, y), KIT.red);
    p.fill((x, y) => a(x, y) && !b(x, y), '#ffffff');
    return p.art(15);
  },
  /** dosya sekmesi: açık olan panoyla birleşir (altta kontur yok) */
  tab_on: () => {
    const f = box(0, 0, 34, 40, 7, true, false),
      i = erode((x, y) => f(x, Math.min(y, 30)), 3),
      p = new Pad(34, 34);
    p.fill(f, KIT.ink);
    p.fill(i, KIT.paper);
    p.fill((x, y) => i(x, y) && y < 7, KIT.yellow);
    p.fill((x, y) => i(x, y) && y === 7, KIT.yellowSh);
    return p.art([12, 12, 12, 12]);
  },
  tab_off: () => {
    const f = box(0, 0, 34, 40, 7, true, false),
      i = erode((x, y) => f(x, Math.min(y, 30)), 3),
      p = new Pad(34, 34);
    p.fill(f, KIT.ink);
    p.fill(i, KIT.kraft);
    p.fill((x, y) => i(x, y) && !i(x, y - 1), KIT.kraftHi);
    p.fill((x, y) => i(x, y) && y > 27, KIT.kraftSh);
    return p.art([12, 12, 12, 12]);
  },
  /** form satırı: kâğıtta gömük hücre; `row_red`: geri alınamaz */
  row: () =>
    sheet({
      w: 22,
      h: 22,
      line: 1,
      drop: 0,
      r: 4,
      body: '#fffdf6',
      sh: '#ece0c3',
      out: '#8d8067',
      band: [2, 0],
    }).art(9),
  row_red: () =>
    sheet({
      w: 22,
      h: 22,
      line: 1,
      drop: 0,
      r: 4,
      body: '#ffe3e1',
      sh: '#f3bfc0',
      out: KIT.bad,
      band: [2, 0],
    }).art(9),
  /** yaka kartı çerçevesi (yüz ikonu): sarı zemin, yarım ton */
  face: () => {
    const p = sheet({ w: 44, h: 44, line: 3, drop: 0, r: 6, body: '#f5c83f' });
    const i = erode(box(0, 0, 44, 44, 6), 3),
      d = halftone((x, y) => (x < 20 && y < 20 ? 1 - (x + y) / 30 : 0));
    p.fill((x, y) => i(x, y) && d(x, y), '#e6ab2c');
    return p.art(20);
  },
  /** yüz ikonunun üstüne binen kontur (büstün köşesini kapatır) */
  face_ring: () => {
    const p = new Pad(26, 26),
      f = box(0, 0, 26, 26, 6),
      i = erode(f, 3);
    p.fill((x, y) => f(x, y) && !i(x, y), KIT.ink);
    return p.art(11);
  },
  ...Object.fromEntries(CARD_KINDS.map((k) => [`card_${k}`, () => card(k)])),
};

/** Döşenen dokular (TileSprite): masa noktası, dolgu çizgisi, yırtma çizgisi, HUD bandının alt saçağı */
export const KIT_TILE: Record<string, () => { w: number; h: number; px: Uint8ClampedArray }> = {
  desk: () => {
    const p = new Pad(24, 24);
    p.rect(0, 0, 24, 24, KIT.desk);
    for (const [cx, cy] of [
      [6, 6],
      [18, 18],
    ])
      p.fill((x, y) => Math.abs(x - cx + 0.5) + Math.abs(y - cy + 0.5) <= 3, KIT.deskDot);
    return p;
  },
  stripe: () => {
    const p = new Pad(12, 12);
    p.fill((x, y) => (x + y) % 12 < 5, '#000000', 34);
    return p;
  },
  perf: () => {
    const p = new Pad(3, 9);
    p.rect(0, 0, 3, 5, KIT.ink);
    return p;
  },
  fringe: () => {
    const p = new Pad(12, 10);
    [
      [2.5, 1.5, 2.6],
      [8.5, 1.5, 2.6],
      [5.5, 5.5, 1.7],
      [11.5, 5.5, 1.7],
      [-0.5, 5.5, 1.7],
      [2.5, 8.5, 0.8],
      [8.5, 8.5, 0.8],
    ].forEach(([cx, cy, r]) => p.fill((x, y) => Math.abs(x - cx) + Math.abs(y - cy) <= r, KIT.ink));
    return p;
  },
};

/** 7×7 tür işaretleri (koçanda ×2): yeni +, terfi ok, güçlendirme şimşek, özel kalp, evrim yıldız, tadil dişli */
export const GLYPH: Record<string, readonly string[]> = {
  new: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'],
  up: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'],
  pas: ['...###.', '..###..', '.###...', '.#####.', '...###.', '..##...', '.##....'],
  perk: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  evo: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '#.....#'],
  mod: ['.#.#.#.', '#######', '.##.##.', '##...##', '.##.##.', '#######', '.#.#.#.'],
  shield: ['#######', '#######', '#######', '.#####.', '.#####.', '..###..', '...#...'],
  prev: ['....#..', '...##..', '..###..', '.####..', '..###..', '...##..', '....#..'],
  next: ['..#....', '..##...', '..###..', '..####.', '..###..', '..##...', '..#....'],
  dept: ['..###..', '..#.#..', '..###..', '...#...', '#######', '#..#..#', '#..#..#'],
};
