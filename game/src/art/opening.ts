/**
 * Açılış sahnesi (Cenk 2026-12-02; park revizyonu aynı gün): iş hayatının "ön kandırmacı" yüzü. Güneşli plaza
 * kuleleri arasında sıradan bir şehir parkı; Pınar bankta tek başına oturur, elinde ice latte. Tek sahne, iki palet:
 *  - `vitrin`: oryantasyon broşürü. Fazla parlak güneş, fazla doygun gök, kopyala-yapıştır bulutlar ve ağaçlar,
 *    cetvelle biçilmiş çim, fazla yeşil çit. Kart okuyucu Pınar'ın telefonu (PDKS uygulaması, NFC).
 *  - `gri`: kart okutulunca maske düşer. Yağmurlu sabah, aynı park; solgun ama okunur.
 * Sahne palet indeksiyle çizilir (her piksel bir rol: `OP_ROLES`); renkler `palette.json → opening`. Bazı roller
 * vitrinde kamuflajlıdır ve yalnız gride çıkar: yanan ofis pencereleri (sabah mesaisi), sokak lambası, inşaat vinci,
 * yoldaki su birikintileri, kapalı gök; lobi turnike LED'leri yeşilden kırmızıya döner; çim şeritleri silinir.
 * Ara geçiş `openingPalette(t)` (t: 0 vitrin → 1 gri).
 *
 * Saf veri (DOM yok): katmanlar `Uint8Array` indeks haritası (0 = saydam). Boyama, büst, logo, yağmur ve şimşek
 * `ui/openingArt.ts`'te. Koordinatlar 1× sanat pikseli; ölçek çağıranın işi (tam sayı, yumuşatma kapalı).
 * Genişlik/yükseklik değişkendir: kompozisyon ortadan kurulur, dikeyde gök ve zemin, yatayda ufuk uzar.
 * Işık sol üstten (güneş sol üstte), 1 px dış çizgi #15171c, geçişler 2×2 Bayer.
 */
import PALETTE from './palette.json';

export const OP_ROLES = [
  'out',
  'sky0',
  'sky1',
  'sky2',
  'sky3',
  'sky4',
  'sun',
  'sunHalo',
  'murk',
  'murkLo',
  'cloud0',
  'cloud1',
  'cloud2',
  'far0',
  'far1',
  'farWin',
  'crane',
  'glass0',
  'glass1',
  'glass2',
  'glass3',
  'side0',
  'side1',
  'shine',
  'win',
  'mull',
  'gold',
  'goldHi',
  'beacon',
  'lobby',
  'lobbyF',
  'stone0',
  'stone1',
  'stone2',
  'pud',
  'pudHi',
  'shade',
  'leaf0',
  'leaf1',
  'leaf2',
  'bloom',
  'bloom2',
  'grass0',
  'grass1',
  'grass2',
  'grassSh',
  'wood0',
  'wood1',
  'wood2',
  'iron',
  'lamp',
  'awnA',
  'awnB',
  'awnC',
  'awnD',
  'shopWin',
  'sign',
  'signOn',
  'pole',
  'poleS',
  'gate0',
  'gate1',
  'gateLed',
  'flare',
  'flareRing',
  'sticker',
  'stickC0',
  'stickC1',
  'stickC2',
  'stickSh',
] as const;
export type OpRole = (typeof OP_ROLES)[number];
/** rol → indeks (1'den başlar; 0 saydam) */
const I = Object.fromEntries(OP_ROLES.map((r, i) => [r, i + 1])) as Record<OpRole, number>;

export type Rgba = [number, number, number, number];
const rgba = (h: string): Rgba => [
  parseInt(h.slice(0, 2), 16),
  parseInt(h.slice(2, 4), 16),
  parseInt(h.slice(4, 6), 16),
  h.length > 6 ? parseInt(h.slice(6, 8), 16) : 255,
];
const PAL_V = OP_ROLES.map((r) => rgba(PALETTE.opening.vitrin[r]));
const PAL_G = OP_ROLES.map((r) => rgba(PALETTE.opening.gri[r]));

/** Geçiş adımları: vitrin, iki ara palet, gri (sahne bunlarla kare kare değişir; ara renk üretmez). */
export const OP_STEPS = [0, 1 / 3, 2 / 3, 1] as const;

/**
 * t (0 vitrin → 1 gri) paleti: indeks → RGBA (indeks 0 saydam). Saydam rollerde (vitrinde olmayan) renk gri
 * tarafından alınır, yalnız alfa artar; böylece ara karede koyu bir hayalet değil gri rengin kendisi belirir.
 */
export function openingPalette(t: number): Rgba[] {
  const k = Math.max(0, Math.min(1, t));
  const out: Rgba[] = [[0, 0, 0, 0]];
  for (let i = 0; i < OP_ROLES.length; i++) {
    const a = PAL_V[i],
      b = PAL_G[i];
    const src = a[3] === 0 ? b : a,
      dst = b[3] === 0 ? a : b;
    out.push([
      Math.round(src[0] + (dst[0] - src[0]) * k),
      Math.round(src[1] + (dst[1] - src[1]) * k),
      Math.round(src[2] + (dst[2] - src[2]) * k),
      Math.round(a[3] + (b[3] - a[3]) * k),
    ]);
  }
  return out;
}

/** Bulutlar ve kapalı gök arka arkaya döşenir (yatay sarar): saniyede 1 sanat pikseli kaydırılır. */
export const OP_LAYERS = ['sky', 'clouds', 'far', 'tower', 'street', 'front'] as const;
export type OpLayer = (typeof OP_LAYERS)[number];

/**
 * En dar 128: telefonda büst genişliğin ~%48'i olsun diye sahne kaba ölçekte kurulur (402 CSS px'de 3 CSS px =
 * 1 sanat pikseli → 134 genişlik). PC 1280×800'de ×4 → 320×200.
 */
export const OP_MIN_W = 128,
  OP_MIN_H = 200;
/** ortadaki güvenli kolonun genişliği (logo + oturan Pınar) */
export const OP_COL = 120;
/**
 * kolon içinde: logo üstte, bankta oturan tam boy Pınar (56×123; baş ~22 px, kapak büstünün başı; son satır ayak
 * tabanının dış çizgisi) altta. `OP_SEAT`: figürde kalçanın oturduğu satır (bankın oturak arka kenarı bu hizada).
 */
export const OP_FIG_W = 56,
  OP_FIG_H = 123,
  OP_SEAT = 74;
/**
 * Kart okuyucu: parkın plaza girişi tarafında, bankın sağında yolun bittiği yerde okuyuculu turnike (sprite boyutu;
 * okuyucu kafası üstte `OP_RD.head` satır). Önde durur ve telefonda ilk bakışta hedef olsun diye iri: kafası
 * oturan Pınar'ın göğüs hizasında. Arkada, Kartal Yuvası'nın kapısı önünde sade turnikeler aynı sırayı tamamlar.
 */
export const OP_RD = { w: 16, h: 40, head: 10 } as const;
/** ana kulenin lobi (zemin kat) yüksekliği */
export const OP_LOBBY = 20;
/** şimşek flaşı (tek kare, tam ekran) */
export const OP_FLASH = '#e8eef5';

export interface OpeningLayout {
  w: number;
  h: number;
  c: number;
  /** ufuk/zemin çizgisi (kule tabanı, kaldırım) */
  gy: number;
  /** güvenli kolon: logo + oturan Pınar; dışı süsleme */
  col: { x: number; y: number; w: number; h: number };
  /** logo kutusu (kolonun üstü) ve oturan Pınar'ın sol üst köşesi (alan adı tarihsel: `bust`) */
  logo: { x: number; y: number; w: number; h: number };
  bust: { x: number; y: number };
  /** vitrinde latte buharı (büst koordinatı + bu) */
  steam: { x: number; y: number };
  sun: { x: number; y: number; r: number };
  /** ana kule: ön yüz x0..fx, yan yüz fx+1..x1, tepe ty */
  tower: { x0: number; fx: number; x1: number; ty: number };
  /** canlılık noktaları: kule ikaz lambası, sade turnikelerin LED'leri */
  beacon: { x: number; y: number };
  leds: { x: number; y: number }[];
  /** bank: oturak üst yüzü (kalça hizası), uçlar x0..x1, ayakların bastığı satır */
  seatY: number;
  bench: { x0: number; x1: number };
  feetY: number;
  /** kart okuyucu: bankın sağındaki turnike, sprite sol üstü (boyut `OP_RD`); tabanı ayak hizasında çime basar */
  reader: { x: number; y: number };
  /** bankın çimdeki gölgesi (kart bölgesi bunun altından başlar) */
  mat: { x: number; y: number; w: number; h: number };
}

/** Park–Miller; aynı boyut = aynı resim. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const BAYER = [
  [0, 2],
  [3, 1],
];
/** 2×2 Bayer eşiği (0..1) */
export const bayer = (x: number, y: number) => (BAYER[y & 1][x & 1] + 0.5) / 4;

/** Ayakların en üst konumu: figür + logo sahneye sığar. */
export const OP_FEET_MIN = OP_FIG_H - 1 + 42;
/**
 * `feetMax`/`feetMin` (yatay ekran, FB4): ayaklar bu aralıkta; sahne yakın ölçekte (büyük k) kart bölgesine yer
 * kalsın diye kompozisyon yukarı alınır (altta çim uzar), logonun üstünde broşür payı kalır. Verilmezse telefon
 * kompozisyonu aynen.
 */
export function openingLayout(
  width: number,
  height: number,
  feetMax = Infinity,
  feetMin = OP_FEET_MIN,
): OpeningLayout {
  const w = Math.max(OP_MIN_W, Math.round(width)),
    h = Math.max(OP_MIN_H, Math.round(height)),
    c = w >> 1;
  // ayaklar: kart bölgesi altta kalsın (eski ufuk + 60), figür + logo üstte sığsın
  const feetY = Math.max(
    feetMin,
    Math.min(feetMax, Math.max(100, Math.min(h - 118, Math.round(h * 0.57))) + 60),
  );
  // park derin: arkalık ufkun (kaldırım + çit) altında kalır, dükkânların vitrini ve kapısı bankın üstünden görünür
  const gy = feetY - 84;
  const ty = Math.max(6, gy - 172);
  const tower = { x0: c + 20, fx: c + 54, x1: c + 64, ty };
  // plaza kapısının önünde sade turnikeler (LED: vitrinde yeşil, gride kırmızı)
  const leds = [c + 24, c + 44, c + 55].map((x) => ({ x, y: gy - 7 }));
  const bust = { x: c - OP_FIG_W / 2, y: feetY - (OP_FIG_H - 1) },
    colY = bust.y - 4 - 38;
  return {
    w,
    h,
    c,
    gy,
    col: { x: c - OP_COL / 2, y: colY, w: OP_COL, h: feetY + 1 - colY },
    logo: { x: c - 36, y: colY, w: 72, h: 38 },
    bust,
    steam: { x: 18, y: 37 },
    // geniş ekranda kardeş kulenin solunda kalsın (kule tepesi alçaksa üstünde)
    sun: { x: Math.max(14, c - (gy - 118 < 40 ? 104 : 66)), y: Math.max(20, gy - 196), r: 11 },
    tower,
    beacon: { x: tower.x0 + 6, y: ty - 9 },
    leds,
    seatY: bust.y + OP_SEAT,
    bench: { x0: c - 44, x1: c + 44 },
    feetY,
    reader: { x: c + 46, y: feetY + 1 - OP_RD.h },
    mat: { x: c - 40, y: feetY - 1, w: 92, h: 4 },
  };
}

/** İndeks haritası üstünde küçük çizim yardımcıları (taşanı kırpar). */
class Map8 {
  readonly d: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8Array(w * h);
  }
  px(i: number, x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = i;
  }
  /** yatay sarar (bulut katmanı) */
  wpx(i: number, x: number, y: number) {
    this.px(i, ((Math.round(x) % this.w) + this.w) % this.w, y);
  }
  rect(i: number, x: number, y: number, w: number, h: number) {
    for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) this.d[yy * this.w + xx] = i;
  }
  get(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x];
  }
  line(i: number, x0: number, y0: number, x1: number, y1: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) this.px(i, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  }
  /** dolu piksellerin boş komşularına dış çizgi */
  outline(o = I.out) {
    const { w, h, d } = this,
      add: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (d[y * w + x]) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))
          add.push(y * w + x);
      }
    for (const k of add) d[k] = o;
  }
}

// --- gök: beş bant, geçişler 2×2 Bayer (3 satır) + fazla parlak güneş ---
function sky(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    bands = [I.sky0, I.sky1, I.sky2, I.sky3, I.sky4],
    top = L.gy + 2; // gök ufkun biraz altına iner (uzak siluetin arkası)
  for (let y = 0; y < top; y++) {
    // bantlar ufka doğru sıklaşır (yukarısı uzun ve koyu)
    const v = Math.pow(y / top, 1.6) * (bands.length - 0.001),
      b = Math.floor(v),
      f = v - b;
    for (let x = 0; x < L.w; x++) {
      const dz = f > 0.78 && b + 1 < bands.length && (f - 0.78) / 0.22 > bayer(x, y);
      m.px(dz ? bands[b + 1] : bands[b], x, y);
    }
  }
  const { x: sx, y: sy, r } = L.sun;
  for (let y = -r - 8; y <= r + 8; y++)
    for (let x = -r - 8; x <= r + 8; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r) m.px(I.sun, sx + x, sy + y);
      else if (d <= r + 4) m.px(I.sunHalo, sx + x, sy + y);
      else if (d <= r + 8 && bayer(sx + x, sy + y) < (r + 8 - d) / 8) m.px(I.sunHalo, sx + x, sy + y);
    }
  // güneşte "fazla parlak" kenar: halenin içinde tek piksel sun halkası kesik kesik
  return m;
}

/** Bulut damgası: dört top (kopyala-yapıştır; vitrinde hepsi birebir aynı) */
const PUFFS: [number, number, number][] = [
  [0, 0, 6],
  [8, -4, 8],
  [17, -1, 7],
  [25, 2, 5],
];
function cloud(m: Map8, ox: number, oy: number) {
  for (let y = -13; y <= 7; y++)
    for (let x = -7; x <= 31; x++) {
      if (y > 6) continue; // düz taban
      let inside = false;
      for (const [px, py, r] of PUFFS) if ((x - px) ** 2 + (y - py) ** 2 <= r * r) inside = true;
      if (!inside) continue;
      // ışık sol üst: üst-sol kenar cloud0, gövde cloud1, alt iki satır cloud2
      const lit = PUFFS.some(
        ([px, py, r]) =>
          (x - px + 2) ** 2 + (y - py + 2) ** 2 > r * r &&
          (x - px) ** 2 + (y - py) ** 2 <= r * r &&
          x - px < 2 &&
          y - py < 1,
      );
      m.wpx(y >= 5 ? I.cloud2 : lit ? I.cloud0 : I.cloud1, ox + x, oy + y);
    }
}

function clouds(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w } = L;
  // gri: kapalı gök (vitrinde saydam). Alt kenarı dalgalı, döşenebilir (periyot = w).
  const base = L.sun.y + 4;
  for (let x = 0; x < w; x++) {
    const e =
      base +
      Math.round(3 * Math.sin((2 * Math.PI * 3 * x) / w) + 2 * Math.sin((2 * Math.PI * 7 * x) / w + 1));
    for (let y = 0; y < e; y++) m.px(y > e - 5 ? I.murkLo : I.murk, x, y);
    for (let y = e; y < e + 4; y++) if ((e + 4 - y) / 5 > bayer(x, y)) m.px(I.murkLo, x, y);
  }
  // kopyala-yapıştır bulutlar: aynı damga, aynı aralık (ikinci bakışta fark edilir)
  const step = 74,
    rows = [L.sun.y + 22, L.sun.y + 50];
  const n = Math.max(1, Math.round(w / step));
  rows.forEach((y, j) => {
    if (y > L.gy - 60) return;
    for (let k = 0; k < n; k++) cloud(m, Math.round((k * w) / n + j * (w / n / 2)), y);
  });
  return m;
}

function far(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w, gy, c } = L;
  // inşaat vinci (vitrinde saydam: broşürde yok)
  const vx = c - 86;
  if (vx > 4) {
    const top = gy - 96;
    for (let y = top; y < gy; y++) {
      m.px(I.crane, vx, y);
      m.px(I.crane, vx + 2, y);
      if ((y - top) % 3 === 0) m.px(I.crane, vx + 1, y);
    }
    for (let x = vx - 12; x <= vx + 40; x++) {
      m.px(I.crane, x, top);
      if ((x - vx) % 3 === 0) m.px(I.crane, x, top + 1);
    }
    m.rect(I.crane, vx - 12, top + 1, 5, 3);
    m.line(I.crane, vx + 1, top - 6, vx - 12, top);
    m.line(I.crane, vx + 1, top - 6, vx + 40, top);
    m.line(I.crane, vx + 30, top + 1, vx + 30, top + 22);
    m.rect(I.crane, vx + 29, top + 22, 3, 2);
  }
  const r = rng(311 + w);
  for (let x = -4; x < w;) {
    const bw = 8 + Math.floor(r() * 11),
      top = gy - 18 - Math.floor(r() * 40);
    m.rect(I.far0, x, top, bw, gy - top + 2);
    m.rect(I.far1, x, top, bw, 1);
    m.rect(I.far1, x, top, 1, gy - top + 2);
    if (r() < 0.35) m.rect(I.far0, x + (bw >> 1), top - 4, 1, 4);
    for (let yy = top + 3; yy < gy - 1; yy += 3)
      for (let xx = x + 2; xx < x + bw - 1; xx += 3) if (r() < 0.22) m.rect(I.farWin, xx, yy, 2, 1);
    x += bw + Math.floor(r() * 3);
  }
  return m;
}

const EAGLE = ['100010001', '110111011', '011111110', '001111100', '000101000'];

/** Cam kule: ön yüz (sol kenar ışıklı), yan yüz gölgede, kat bandı, pencere hücreleri, broşür parıltısı. */
function glassTower(m: Map8, x0: number, fx: number, x1: number, top: number, bottom: number, seed: number) {
  const r = rng(seed);
  const topAt = (x: number) =>
    x <= fx ? top + Math.floor((x - x0) / 5) : top + Math.floor((fx - x0) / 5) + Math.floor((x - fx) / 3);
  for (let x = x0; x <= x1; x++) {
    const t = topAt(x);
    m.rect(x <= fx ? I.glass1 : I.side1, x, t, 1, bottom - t);
    if (x <= fx) m.px(I.glass3, x, t);
  }
  m.rect(I.glass3, x0, topAt(x0) + 1, 1, bottom - topAt(x0) - 1);
  for (let y = top + 6; y < bottom - 1; y += 4) {
    for (let x = x0 + 1; x <= fx; x++) if (y > topAt(x) + 1) m.px(I.mull, x, y);
    for (let x = fx + 1; x <= x1; x++) if (y > topAt(x) + 1) m.px(I.side0, x, y);
    for (let x = x0 + 2; x + 2 <= fx; x += 4) {
      if (y + 1 <= topAt(x + 2) + 1) continue;
      m.rect(r() < 0.3 ? I.win : I.glass2, x, y + 1, 3, 2);
    }
    for (let x = fx + 2; x + 1 <= x1 - 1; x += 3)
      if (y + 1 > topAt(x) + 1) m.rect(r() < 0.25 ? I.win : I.side0, x, y + 1, 2, 2);
  }
  // broşür parıltısı: ön yüzde iki çapraz beyaz şerit (gride sönük)
  for (let x = x0 + 1; x <= fx; x++)
    for (let y = topAt(x) + 1; y < bottom; y++) {
      const d = x - x0 + (y - top) * 0.5;
      if ((d > 22 && d < 26) || (d > 30 && d < 32)) {
        const cur = m.get(x, y);
        if (cur === I.glass1 || cur === I.glass2) m.px(I.shine, x, y);
      }
    }
  return topAt;
}

function tower(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { c, gy } = L,
    { x0, fx, x1, ty } = L.tower;
  // soldaki kardeş kule: kısa, düz çatılı
  const lt = Math.max(10, gy - 118);
  glassTower(m, c - 74, c - 50, c - 42, lt, gy - 12, 41);
  m.rect(I.side1, c - 66, lt - 4, 10, 4);
  m.rect(I.glass3, c - 66, lt - 4, 10, 1);
  // lobi (kardeş)
  m.rect(I.lobby, c - 73, gy - 11, 31, 11);
  for (let x = c - 70; x < c - 42; x += 5) m.rect(I.lobbyF, x, gy - 11, 1, 11);
  // ana kule
  const topAt = glassTower(m, x0, fx, x1, ty, gy - OP_LOBBY, 2424);
  // tepe: kartal amblemi + anten + ikaz lambası yuvası
  const ex = x0 + 8,
    ey = ty + 4;
  EAGLE.forEach((row, j) => {
    for (let i = 0; i < 9; i++) if (row[i] === '1') m.px(j === 0 ? I.goldHi : I.gold, ex + i, ey + j);
  });
  m.rect(I.glass3, L.beacon.x, L.beacon.y + 1, 1, topAt(L.beacon.x) - L.beacon.y - 1);
  m.px(I.beacon, L.beacon.x, L.beacon.y);
  // plaza girişi (zemin kat): saçak + aydınlık cam lobi + çerçeve; ortada çift kanatlı cam kapı ve üstünde amblem
  const lt0 = gy - OP_LOBBY;
  m.rect(I.glass3, x0 - 2, lt0 - 1, x1 - x0 + 5, 1);
  m.rect(I.lobby, x0, lt0, fx - x0 + 1, OP_LOBBY);
  m.rect(I.lobbyF, fx + 1, lt0, x1 - fx, OP_LOBBY);
  for (let x = x0 + 5; x < fx; x += 7) m.rect(I.lobbyF, x, lt0, 1, OP_LOBBY);
  const dx = c + 30,
    dw = 12,
    dt = gy - 16;
  m.rect(I.gate0, dx - 2, dt - 3, dw + 4, 2); // kapı saçağı
  m.rect(I.gate1, dx - 2, dt - 3, dw + 4, 1);
  m.rect(I.mull, dx, dt, dw, gy - dt);
  m.rect(I.lobbyF, dx + 1, dt + 1, (dw >> 1) - 1, gy - dt - 1);
  m.rect(I.lobbyF, dx + (dw >> 1) + 1, dt + 1, (dw >> 1) - 2, gy - dt - 1);
  m.px(I.shine, dx + 1, dt + 1);
  m.px(I.shine, dx + 2, dt + 1);
  m.px(I.shine, dx + 1, dt + 2);
  m.rect(I.signOn, dx + (dw >> 1) - 2, dt + 7, 1, 3); // kulplar
  m.rect(I.signOn, dx + (dw >> 1) + 1, dt + 7, 1, 3);
  EAGLE.forEach((row, j) => {
    for (let i = 0; i < 9; i++) if (row[i] === '1') m.px(I.gold, dx + 1 + i, dt - 9 + j);
  });
  // alçak plaza kuleleri (iki ana kule baskın kalır) ve diplerinde zemin kat dükkânları
  for (const t of SMALL) {
    const a = c + t.x,
      b = a + t.w - 1;
    if (b < -2 || a > L.w + 2) continue;
    const st = Math.max(14, gy - t.h);
    glassTower(m, a, b - Math.max(4, t.w >> 3), b, st, gy - SHOP_H, 700 + t.x);
    m.rect(I.glass3, a - 1, gy - SHOP_H - 1, t.w + 2, 1);
    // zemin kat: taş cephe kaldırıma oturur, dükkânlar yan yana
    m.rect(I.stone1, a, gy - SHOP_H, t.w, SHOP_H);
    m.rect(I.stone2, a, gy - SHOP_H, 1, SHOP_H);
    let sx = a + ((t.w - t.shops.length * SHOP_W) >> 1);
    for (const k of t.shops) {
      shop(m, sx, SHOP_W, gy, k);
      sx += SHOP_W;
    }
  }
  m.outline();
  return m;
}

/** Alçak kuleler: ana eksene göre x, genişlik, yükseklik, dipteki dükkânlar (soldan). */
type ShopKind = 'kahve' | 'burger' | 'simit' | 'temizleme';
const SMALL: { x: number; w: number; h: number; shops: ShopKind[] }[] = [
  { x: -40, w: 29, h: 52, shops: ['kahve', 'burger'] },
  { x: -118, w: 37, h: 64, shops: ['simit', 'temizleme'] },
  { x: 68, w: 33, h: 72, shops: ['burger', 'kahve'] },
  { x: 104, w: 29, h: 56, shops: ['temizleme', 'simit'] },
  { x: -150, w: 29, h: 48, shops: ['kahve', 'burger'] },
  { x: 136, w: 37, h: 66, shops: ['simit', 'kahve'] },
];
const SHOP_W = 14,
  SHOP_H = 20;
/** Dükkân tabelası ikonları (5 geniş; yazı ve marka yok, genel simge). */
const ICON: Record<ShopKind, string[]> = {
  kahve: ['.#.#.', '#.#..', '.....', '####.', '#####', '####.', '.##..'],
  burger: ['.###.', '#####', '.....', '#####', '.....', '.###.'],
  simit: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  temizleme: ['..#..', '...#.', '..#..', '.#.#.', '#...#', '#####'],
};
const AWN: Record<ShopKind, number> = { kahve: I.awnC, burger: I.awnA, simit: I.awnD, temizleme: I.glass2 };

/**
 * Zemin kat dükkânı (SHOP_W×SHOP_H, taban `base` = kaldırım): üstte koyu tabela + ikon (gride neon gibi yanar),
 * çizgili tente (fistolu alt kenar), taş cephede çerçeveli vitrin camı (parıltı + rafta ürün) ve camlı kapı, altta
 * eşik. Vitrinde davetkâr renkler; gride tente söner, cam sıcak sarı yanar.
 */
function shop(m: Map8, x: number, w: number, base: number, k: ShopKind) {
  const top = base - SHOP_H;
  m.rect(I.sign, x, top, w, 7);
  m.rect(I.mull, x, top + 7, w, 1);
  const ic = ICON[k],
    ix = x + ((w - 5) >> 1),
    iy = top + ((7 - ic.length) >> 1);
  ic.forEach((row, j) => {
    for (let i = 0; i < 5; i++) if (row[i] === '#') m.px(I.signOn, ix + i, iy + j);
  });
  // tente: dikey şeritler, alt kenar fistolu
  for (let xx = x; xx < x + w; xx++) {
    const col = ((xx - x) >> 1) & 1 ? I.awnB : AWN[k];
    m.rect(col, xx, top + 8, 1, 2);
    if (((xx - x) & 1) === 0) m.px(col, xx, top + 10);
  }
  // vitrin: koyu çerçeve, cam, sol üstte parıltı, rafta iki ürün, altta denizlik
  const wx = x + 1,
    ww = w - 7,
    wy = top + 12;
  m.rect(I.mull, wx, wy, ww, 6);
  m.rect(I.shopWin, wx + 1, wy + 1, ww - 2, 4);
  m.px(I.shine, wx + 1, wy + 1);
  m.px(I.shine, wx + 2, wy + 1);
  m.px(I.shine, wx + 1, wy + 2);
  m.px(AWN[k], wx + 2, wy + 4);
  m.px(I.awnB, wx + 4, wy + 4);
  m.rect(I.stone2, wx, wy + 6, ww, 1);
  // kapı: çerçeve, üstte cam, kulp; kaldırıma iner
  const dx = x + w - 5;
  m.rect(I.mull, dx, top + 11, 4, SHOP_H - 11);
  m.rect(I.shopWin, dx + 1, top + 12, 2, 4);
  m.px(I.signOn, dx + 1, top + 17);
  // eşik + cephe tabanı
  m.rect(I.stone0, x, base - 1, w, 1);
  m.rect(I.stone2, dx - 1, base - 1, 6, 1);
}

/** `src`'nin dolu piksellerini `dst`'ye bas (ayrı dış çizgili parçalar için). */
function stamp(dst: Map8, src: Map8) {
  for (let k = 0; k < src.d.length; k++) if (src.d[k]) dst.d[k] = src.d[k];
}

/** Budanmış kurumsal ağaç: düzgün top, gövde (vitrinde hepsi aynı damga, aynı aralık). */
function roundTree(m: Map8, tx: number, base: number, r = 8) {
  const cy = base - 9 - r;
  m.rect(I.poleS, tx, cy + r - 2, 2, base - (cy + r - 2));
  m.rect(I.pole, tx, cy + r - 2, 1, base - (cy + r - 2));
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r) continue;
      const lit = (x + 3) ** 2 + (y + 3) ** 2 < r * 2,
        dark = x + y > r - 2;
      m.px(lit ? I.leaf2 : dark ? I.leaf0 : I.leaf1, tx + 1 + x, cy + y);
    }
}

/** arkalığın üst çıtası oturaktan bu kadar yukarıda (figürde kürek kemiği hizası) */
const BACK = 32;
/** Park bankı: dört tahta sırtlık, oturak, döküm ayak ve kolçaklar; ayrı haritada çizilip dış çizgiyle basılır. */
function bench(L: OpeningLayout) {
  const b = new Map8(L.w, L.h),
    { x0, x1 } = L.bench,
    s = L.seatY;
  const slat = (y: number) => {
    b.rect(I.wood2, x0 + 1, y, x1 - x0 - 1, 1);
    b.rect(I.wood1, x0 + 1, y + 1, x1 - x0 - 1, 1);
    b.rect(I.wood0, x0 + 1, y + 2, x1 - x0 - 1, 1);
    b.px(I.wood2, x0 + 1, y + 1);
  };
  // sırtlık dikmeleri (döküm) + dört çıta (sırt yaslanır: üst çıta kürek kemiği hizasında, alttaki bele)
  for (const x of [x0 + 3, x1 - 3]) b.rect(I.iron, x, s - BACK - 1, 1, BACK + 2);
  for (let k = 0; k < 4; k++) slat(s - BACK + k * 7);
  // oturak (hafif yukarıdan): ince tahtalar arası koyu (derinlik), önde kalın tahta dizlerin hizasında
  for (const y of [s, s + 2, s + 4, s + 6]) {
    b.rect(I.wood2, x0, y, x1 - x0 + 1, 1);
    b.rect(I.iron, x0, y + 1, x1 - x0 + 1, 1);
  }
  b.rect(I.wood2, x0 - 1, s + 8, x1 - x0 + 3, 1);
  b.rect(I.wood1, x0 - 1, s + 9, x1 - x0 + 3, 1);
  b.rect(I.wood0, x0 - 1, s + 10, x1 - x0 + 3, 1);
  // kolçak: uçta kıvrık döküm
  for (const [x, dx] of [
    [x0, 1],
    [x1, -1],
  ] as const) {
    b.rect(I.iron, Math.min(x, x + dx * 5), s - 9, 6, 2);
    b.rect(I.iron, x, s - 9, 1, 20);
    b.px(I.iron, x + dx * 5, s - 7);
  }
  // oturak altı kayıt (döküm) ve ayaklar: çime iner, tabanda pabuç
  b.rect(I.iron, x0 + 2, s + 11, x1 - x0 - 3, 1);
  for (const x of [x0 + 2, x1 - 4]) {
    // bank ayakları Pınar'ın botlarından geride basar (oturan kişinin ayakları öne uzanır)
    b.rect(I.iron, x, s + 11, 3, L.feetY - 6 - s - 11);
    b.rect(I.iron, x - 1, L.feetY - 7, 5, 2);
  }
  b.outline();
  return b;
}

/**
 * Park: kaldırım, cetvelle biçilmiş çim (broşür şeritleri; gride silinir), banka inen taş yol (gride su birikintisi),
 * fazla düzgün çit, kopyala-yapıştır ağaçlar, sokak lambaları (gride yanar), bank ve gölgesi, okuyucunun ayağı.
 */
function street(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w, h, c, gy } = L,
    { x1 } = L.tower;
  // kaldırım (kule önü) ve altında çim
  const sw = gy + 3;
  m.rect(I.stone1, 0, gy, w, 3);
  m.rect(I.stone2, 0, gy, w, 1);
  for (let x = 2; x < w; x += 8) m.px(I.stone0, x, gy + 1);
  // çim: ufka doğru sıklaşan şeritler (fazla düzgün), seyrek koyu tutam
  const r = rng(77 + w);
  for (let y = sw, k = 0; y < h; k++) {
    const bh = 2 + Math.floor(k * 1.3);
    m.rect(k % 2 ? I.grass1 : I.grass2, 0, y, w, bh);
    y += bh;
  }
  for (let i = 0; i < Math.floor((w * (h - sw)) / 70); i++) {
    const x = Math.floor(r() * w),
      y = sw + 2 + Math.floor(r() * (h - sw - 2));
    m.px(I.grass0, x, y);
    m.px(I.grass0, x + 1, y - 1);
  }
  // kulenin gölgesi kaldırıma (ışık sol üst)
  for (let y = gy; y < gy + 3; y++) for (let x = x1 + 1; x < x1 + 6 + (y - gy) * 2; x++) m.px(I.shade, x, y);
  // plaza girişinin önünde sade turnikeler (okuyuculu olan ayrı sprite: CoverScene): paslanmaz dolap, üstte LED,
  // sağa uzanan kol. LED vitrinde yeşil, gride kırmızı.
  for (const led of L.leds) {
    const x = led.x - 2;
    m.rect(I.out, x - 1, gy - 9, 7, 12);
    m.rect(I.gate0, x, gy - 8, 5, 10);
    m.rect(I.gate1, x, gy - 8, 5, 1);
    m.rect(I.gate1, x, gy - 8, 1, 10);
    m.px(I.gateLed, led.x, led.y);
    m.px(I.gateLed, led.x + 1, led.y);
    m.rect(I.out, x + 5, gy - 5, 5, 4);
    m.rect(I.gate1, x + 5, gy - 4, 4, 1);
    m.rect(I.gate0, x + 5, gy - 3, 4, 1);
  }
  // taş yol: bankın önünden aşağı açılır; derzler + su birikintileri (vitrinde taşla aynı renk)
  const pTop = L.feetY - 3,
    half = (y: number) => 16 + Math.floor((y - pTop) * 0.55);
  for (let y = pTop, k = 0; y < h; y++) {
    const hw = half(y),
      joint = y === pTop + Math.round(k * (k + 3) * 0.5);
    if (joint) k++;
    for (let x = c - hw; x <= c + hw; x++) m.px(joint ? I.stone0 : I.stone1, x, y);
    m.px(I.stone2, c - hw, y);
    m.px(I.stone0, c + hw, y);
    m.px(I.out, c - hw - 1, y);
    m.px(I.out, c + hw + 1, y);
  }
  const pud = (px: number, py: number, rx: number) => {
    const ry = 1 + Math.floor(rx / 6),
      in_ = (x: number, y: number) => (x * x) / (rx * rx) + (y * y) / ((ry + 0.6) * (ry + 0.6)) <= 1;
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const cur = m.get(px + x, py + y);
        if (!in_(x, y) || (cur !== I.stone1 && cur !== I.stone0)) continue;
        // ışık sol üst: üst kenarın sol yarısı parlak
        m.px(y === -ry && x < 0 && x > -rx + 1 ? I.pudHi : I.pud, px + x, py + y);
      }
  };
  for (let i = 0, y = pTop + 9; y < h - 2 && i < 4; i++, y += 11 + i * 4)
    pud(c + Math.round((r() - 0.5) * half(y)), y, 4 + Math.floor(r() * 4));
  // çit: fazla düzgün, fazla yeşil, çiçekler cetvelle dikilmiş (bankın arkasında)
  const hy = sw;
  for (let x = 0; x < w; x++) {
    const t = hy + ((x >> 2) & 1 ? 0 : 1);
    m.px(I.out, x, t - 1);
    for (let y = t; y < hy + 6; y++) m.px(y === t ? I.leaf2 : y >= hy + 5 ? I.leaf0 : I.leaf1, x, y);
    if (x % 6 === 3) m.px(I.bloom, x, hy + 2);
    if (x % 6 === 0) m.px(I.bloom2, x, hy + 3);
  }
  m.rect(I.out, 0, hy + 6, w, 1);
  // kopyala-yapıştır ağaçlar: aynı damga, cetvel aralığı; Pınar'ın arkası boş kalır
  const trees = new Map8(w, h);
  for (let tx = c - 66; tx > -10; tx -= 30) roundTree(trees, tx, hy + 24);
  for (let tx = c + 74; tx < w + 10; tx += 30) roundTree(trees, tx, hy + 24);
  trees.outline();
  stamp(m, trees);
  // sokak lambaları (vitrinde sönük, gride yanar)
  const lamps = new Map8(w, h);
  for (const lx of [c - 56, c + 72]) {
    if (lx < 3 || lx > w - 4) continue;
    const top = L.feetY - 46,
      base = L.feetY - 6;
    lamps.rect(I.pole, lx, top, 1, base - top);
    lamps.rect(I.poleS, lx + 1, top, 1, base - top);
    lamps.rect(I.poleS, lx - 1, base - 2, 4, 2);
    lamps.rect(I.gate1, lx - 2, top - 4, 6, 1);
    lamps.rect(I.lamp, lx - 1, top - 3, 4, 3);
  }
  lamps.outline();
  stamp(m, lamps);
  // bankın gölgesi (sağa düşer), bank, okuyucu direğinin beton ayağı
  const { mat } = L;
  for (let y = mat.y; y < mat.y + mat.h; y++)
    for (let x = mat.x + (y - mat.y); x < mat.x + mat.w - (mat.y + mat.h - 1 - y); x++) {
      const cur = m.get(x, y);
      if (cur === I.stone1 || cur === I.stone0 || cur === I.pud || cur === I.pudHi) m.px(I.shade, x, y);
      else if (cur !== I.out && cur !== I.stone2) m.px(I.grassSh, x, y);
    }
  // oturağın altı: koyu gölge (bacaklar bunun önünden sarkar; oturuşun ana ipucu), aşağıda damalı söner
  const u0 = L.seatY + 11,
    u1 = u0 + 12;
  for (let y = u0; y < u1 + 8; y++)
    for (let x = L.bench.x0 + 2; x <= L.bench.x1 - 2; x++)
      if (y < u0 + 2) m.px(I.iron, x, y);
      else if (y < u1 || bayer(x, y) < (u1 + 8 - y) / 9) m.px(I.grassSh, x, y);
  stamp(m, bench(L));
  // Pınar'ın gölgesi arkalığa ve oturağa (ışık sol üst → sağına düşer): sırtı arkalığa yaslı
  for (let y = L.seatY - BACK; y < L.seatY + 8; y++)
    for (let x = L.c + 14; x < L.c + 19 - (y > L.seatY - 1 ? 0 : 1); x++) {
      const cur = m.get(x, y);
      if (cur === I.wood2 || cur === I.wood1) m.px(I.wood0, x, y);
    }
  // okuyuculu turnikenin beton zemini (bankın sağında, yolun bittiği yer)
  const rx = L.reader.x;
  m.rect(I.out, rx + 1, L.feetY - 1, OP_RD.w - 2, 4);
  m.rect(I.stone2, rx + 2, L.feetY, OP_RD.w - 4, 1);
  m.rect(I.stone1, rx + 2, L.feetY + 1, OP_RD.w - 4, 1);
  fakes(m, L);
  return m;
}

/**
 * Broşürün ikinci bakışta ele veren iki ipucu (yalnız vitrinde; gride saydam): kusursuz hizalı lens parlaması
 * (güneşten sağ alta eşit aralıklı halkalar) ve kuleye yapıştırılmış stok bulut (beyaz kesim payı + gölge,
 * gökteki bulutlarla birebir aynı damga). Dış çizgi almaz.
 */
function fakes(m: Map8, L: OpeningLayout) {
  const { x: sx, y: sy } = L.sun,
    tx = L.c + 2,
    tyy = L.col.y + 14,
    sizes = [2, 4, 3, 5];
  sizes.forEach((r, k) => {
    const f = (k + 1) / (sizes.length + 0.5),
      cx = Math.round(sx + (tx - sx) * f),
      cy = Math.round(sy + (tyy - sy) * f);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y), Math.round((Math.abs(x) + Math.abs(y)) * 0.75));
        if (d === r) m.px(I.flareRing, cx + x, cy + y);
        else if (d < r && bayer(cx + x, cy + y) < 0.25) m.px(I.flare, cx + x, cy + y);
      }
  });
  // stok bulut çıkartması: ana kulenin ön yüzünde
  const tmp = new Map8(48, 30);
  cloud(tmp, 9, 16);
  const ox = L.tower.x0 + 4,
    oy = L.tower.ty + 46,
    remap: Record<number, number> = { [I.cloud0]: I.stickC0, [I.cloud1]: I.stickC1, [I.cloud2]: I.stickC2 };
  const has = (x: number, y: number) => tmp.get(x, y) > 0;
  const edge = (x: number, y: number) =>
    !has(x, y) && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1));
  for (let y = 0; y < 31; y++)
    for (let x = 0; x < 49; x++)
      if (!has(x, y) && !edge(x, y) && (edge(x - 1, y - 1) || has(x - 1, y - 1)))
        m.px(I.stickSh, ox + x, oy + y);
  for (let y = 0; y < 30; y++)
    for (let x = 0; x < 48; x++) {
      if (has(x, y)) m.px(remap[tmp.get(x, y)], ox + x, oy + y);
      else if (edge(x, y)) m.px(I.sticker, ox + x, oy + y);
    }
}

/** Önde: iki köşede çiçekli çalı (banka değmez). Telefonda alt yarı boş kalmasın; yaka kartı yolun üstüne gelir. */
function front(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w, h, feetY } = L;
  const top = feetY - 8;
  for (const bx of [3, w - 19]) {
    if (top + 12 >= h || (bx + 16 > L.bench.x0 - 2 && bx < Math.max(L.bench.x1, L.reader.x + OP_RD.w) + 2))
      continue;
    for (let y = -6; y <= 4; y++)
      for (let x = -8; x <= 8; x++) {
        if (x * x + y * y * 1.8 > 64) continue;
        const lit = (x + 3) ** 2 + (y + 3) ** 2 < 12;
        m.px(lit ? I.leaf2 : x + y > 4 ? I.leaf0 : I.leaf1, bx + 8 + x, top + 6 + y);
      }
    m.px(I.bloom, bx + 5, top + 3);
    m.px(I.bloom2, bx + 10, top + 4);
    m.px(I.bloom, bx + 12, top + 7);
  }
  m.outline();
  return m;
}

export type OpeningMaps = Record<OpLayer, Uint8Array>;

/** Tüm katmanların indeks haritaları (aynı boyut = aynı resim). */
export function drawOpening(L: OpeningLayout): OpeningMaps {
  return {
    sky: sky(L).d,
    clouds: clouds(L).d,
    far: far(L).d,
    tower: tower(L).d,
    street: street(L).d,
    front: front(L).d,
  };
}

// --- yağmur ve şimşek (gri hâl). Döşenebilir 64×64 çizgi dokuları: indeks 1 baş (açık), 2 gövde. ---
export const RAIN_SIZE = 64;
export const RAIN_COL = {
  near: ['#dfe6ef', '#a9b4c3'],
  far: ['#9aa3b1', '#7d8695'],
} as const;
/** Rüzgâr soldan: her 3 satırda 1 px sola kayar. `near` uzun ve seyrek, `far` kısa ve sık. */
export function rainMap(kind: 'near' | 'far'): Uint8Array {
  const S = RAIN_SIZE,
    d = new Uint8Array(S * S),
    r = rng(kind === 'near' ? 5 : 9),
    n = kind === 'near' ? 14 : 30,
    len = kind === 'near' ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const x0 = Math.floor(r() * S),
      y0 = Math.floor(r() * S);
    for (let k = 0; k < len; k++) {
      const x = (((x0 - Math.floor(k / 3)) % S) + S) % S,
        y = (y0 + k) % S;
      d[y * S + x] = k === len - 1 ? 1 : 2;
    }
  }
  return d;
}

export const BOLT_W = 28,
  BOLT_H = 96;
export const BOLT_COL = ['#f4f8ff', '#9fb4d8', '#aab8cc'] as const;
/**
 * Şimşek kareleri (0 öncü: yalnız üst yarı, ince ışıltı; 1 tam: çekirdek + ışıltı + dal; 2 iz: sönük çekirdek).
 * İndeks 1 çekirdek, 2 ışıltı, 3 iz. Ardından tek kare tam ekran `OP_FLASH`.
 */
export function boltMap(frame: 0 | 1 | 2): Uint8Array {
  const d = new Uint8Array(BOLT_W * BOLT_H),
    r = rng(1907),
    pts: [number, number][] = [[16, 0]];
  while (pts[pts.length - 1][1] < BOLT_H - 1) {
    const [x, y] = pts[pts.length - 1];
    pts.push([
      Math.max(3, Math.min(BOLT_W - 4, x + Math.round((r() - 0.55) * 7))),
      Math.min(BOLT_H - 1, y + 4 + Math.floor(r() * 5)),
    ]);
  }
  const put = (x: number, y: number, i: number) => {
    if (x < 0 || y < 0 || x >= BOLT_W || y >= BOLT_H) return;
    const k = y * BOLT_W + x;
    if (!d[k] || i < d[k] || d[k] === 2) d[k] = i;
  };
  const seg = (a: [number, number], b: [number, number], i: number, glow: boolean) => {
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * k) / n),
        y = Math.round(a[1] + ((b[1] - a[1]) * k) / n);
      if (glow) {
        put(x - 1, y, 2);
        put(x + 1, y, 2);
      }
      if (i) put(x, y, i);
    }
  };
  const until = frame === 0 ? BOLT_H * 0.45 : BOLT_H;
  for (let j = 1; j < pts.length; j++) {
    if (pts[j][1] > until) break;
    if (frame === 0) seg(pts[j - 1], pts[j], 2, false);
    else if (frame === 1) seg(pts[j - 1], pts[j], 1, true);
    else seg(pts[j - 1], pts[j], 3, false);
  }
  if (frame === 1) {
    // dal: ortadan sola aşağı
    const m = pts[Math.floor(pts.length / 2)];
    seg(m, [m[0] - 9, m[1] + 14], 1, true);
    seg([m[0] - 9, m[1] + 14], [m[0] - 12, m[1] + 24], 2, false);
  }
  return d;
}
