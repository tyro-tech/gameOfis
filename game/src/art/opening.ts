/**
 * Açılış sahnesi (Cenk 2026-12-02): iş hayatının "ön kandırmacı" yüzü. Tek sahne, iki palet:
 *  - `vitrin`: oryantasyon broşürü. Fazla parlak güneş, fazla doygun gök, kopyala-yapıştır bulutlar, fazla yeşil çit.
 *  - `gri`: kart okutulunca maske düşer. Yağmurlu sabah, solgun ama okunur.
 * Sahne palet indeksiyle çizilir (her piksel bir rol: `OP_ROLES`); renkler `palette.json → opening`. Bazı roller
 * vitrinde kamuflajlıdır ve yalnız gride çıkar: yanan ofis pencereleri (sabah mesaisi), inşaat vinci, su birikintileri,
 * kapalı gök; turnike LED'leri yeşilden kırmızıya döner. Ara geçiş `openingPalette(t)` (t: 0 vitrin → 1 gri).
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
  'flagA',
  'flagB',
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
/** ortadaki güvenli kolon (logo + Pınar büstü) */
export const OP_COL = 120;
/** kolon içinde: logo üstte, büst (64×72) altta */
export const OP_BUST_W = 64,
  OP_BUST_H = 72;
/** şimşek flaşı (tek kare, tam ekran) */
export const OP_FLASH = '#e8eef5';

export interface OpeningLayout {
  w: number;
  h: number;
  c: number;
  /** ufuk/zemin çizgisi (kule tabanı) */
  gy: number;
  /** güvenli kolon: logo + büst; dışı süsleme */
  col: { x: number; y: number; w: number; h: number };
  /** logo kutusu (kolonun üstü) ve büstün sol üst köşesi */
  logo: { x: number; y: number; w: number; h: number };
  bust: { x: number; y: number };
  /** vitrinde latte buharı (büst koordinatı + bu) */
  steam: { x: number; y: number };
  sun: { x: number; y: number; r: number };
  /** ana kule: ön yüz x0..fx, yan yüz fx+1..x1, tepe ty */
  tower: { x0: number; fx: number; x1: number; ty: number };
  /** canlılık noktaları: kule ikaz lambası, turnike LED'leri */
  beacon: { x: number; y: number };
  leds: { x: number; y: number }[];
  /** önde paslanmaz turnike korkuluğu (front katmanı) üst kenarı: büstün yalnız son 4 satırı arkasında kalır */
  railY: number;
  /** korkuluğun önünde logolu paspas (amblem, yazısız) */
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

export function openingLayout(width: number, height: number): OpeningLayout {
  const w = Math.max(OP_MIN_W, Math.round(width)),
    h = Math.max(OP_MIN_H, Math.round(height)),
    c = w >> 1;
  const gy = Math.max(110, Math.min(h - 52, Math.round(h * 0.64)));
  const colY = gy + 26 - OP_COL;
  const ty = Math.max(6, gy - 172);
  const tower = { x0: c + 20, fx: c + 54, x1: c + 64, ty };
  const leds = [];
  for (let i = 0; i < 5; i++) leds.push({ x: tower.x0 + 4 + i * 7, y: gy - 5 });
  return {
    w,
    h,
    c,
    gy,
    col: { x: c - OP_COL / 2, y: colY, w: OP_COL, h: OP_COL },
    logo: { x: c - 36, y: colY, w: 72, h: 38 },
    bust: { x: c - OP_BUST_W / 2, y: colY + OP_COL - OP_BUST_H },
    steam: { x: 15, y: 39 },
    // geniş ekranda kardeş kulenin solunda kalsın (kule tepesi alçaksa üstünde)
    sun: { x: Math.max(14, c - (gy - 118 < 40 ? 104 : 66)), y: Math.max(20, gy - 196), r: 11 },
    tower,
    beacon: { x: tower.x0 + 6, y: ty - 9 },
    leds,
    railY: gy + 22,
    mat: { x: c - 22, y: gy + 33, w: 44, h: 9 },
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
  const topAt = glassTower(m, x0, fx, x1, ty, gy - 12, 2424);
  // tepe: kartal amblemi + anten + ikaz lambası yuvası
  const ex = x0 + 8,
    ey = ty + 4;
  EAGLE.forEach((row, j) => {
    for (let i = 0; i < 9; i++) if (row[i] === '1') m.px(j === 0 ? I.goldHi : I.gold, ex + i, ey + j);
  });
  m.rect(I.glass3, L.beacon.x, L.beacon.y + 1, 1, topAt(L.beacon.x) - L.beacon.y - 1);
  m.px(I.beacon, L.beacon.x, L.beacon.y);
  // lobi: saçak + aydınlık cam + çerçeve
  m.rect(I.glass3, x0 - 2, gy - 13, x1 - x0 + 5, 1);
  m.rect(I.lobby, x0, gy - 12, fx - x0 + 1, 12);
  m.rect(I.lobbyF, fx + 1, gy - 12, x1 - fx, 12);
  for (let x = x0 + 5; x < fx; x += 7) m.rect(I.lobbyF, x, gy - 12, 1, 12);
  m.outline();
  return m;
}

function street(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w, h, c, gy } = L,
    { x1 } = L.tower;
  // plaza taşı: perspektif derzleri (yatay aralık aşağı doğru açılır), derzin altında 1 px ışık
  m.rect(I.stone1, 0, gy, w, h - gy);
  for (let y = gy, k = 0; y < h; k++, y += 3 + k * 2) {
    m.rect(I.stone0, 0, y, w, 1);
    m.rect(I.stone2, 0, y + 1, w, 1);
  }
  for (let y = gy; y < h; y++) {
    const s = 9 + (y - gy) * 0.8;
    for (let k = -40; k <= 40; k++) {
      const x = Math.round(c + 4 + k * s);
      if (x >= 0 && x < w && m.get(x, y) === I.stone1) m.px(I.stone0, x, y);
    }
  }
  // kulenin gölgesi sağa düşer (ışık sol üst)
  for (let y = gy; y < Math.min(h, gy + 12); y++) {
    const s = y - gy;
    for (let x = x1 + 1; x < x1 + 6 + s * 2; x++) if (m.get(x, y) !== I.stone0) m.px(I.shade, x, y);
  }
  // su birikintileri (vitrinde taşla aynı renk)
  const r = rng(77 + w);
  for (let i = 0; i < 4 + Math.floor(w / 60); i++) {
    const px = Math.floor(r() * w),
      py = gy + 6 + Math.floor(r() * Math.max(1, h - gy - 10)),
      rx = 5 + Math.floor(r() * 9),
      ry = 1 + Math.floor(rx / 5);
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++)
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) m.px(I.pud, px + x, py + y);
    m.rect(I.pudHi, px - rx + 2, py, Math.max(2, rx - 2), 1);
  }
  // lobi önü turnike sırası (LED: vitrinde yeşil, gride kırmızı)
  for (const led of L.leds) {
    m.rect(I.gate0, led.x - 1, gy - 4, 3, 5);
    m.rect(I.gate1, led.x - 1, gy - 4, 3, 1);
    m.px(I.gate1, led.x - 1, gy - 3);
    m.px(I.gateLed, led.x, led.y);
  }
  // bayrak direkleri (sol): marka renkleri
  [
    [c - 96, I.flagA],
    [c - 84, I.flagB],
  ].forEach(([px, col]) => {
    if (px < 1) return;
    const top = gy - 46;
    m.rect(I.pole, px, top, 1, gy - top + 3);
    m.rect(I.poleS, px + 1, top + 1, 1, gy - top + 2);
    for (let x = 0; x < 11; x++) {
      const wave = Math.round(Math.sin(x / 2.2));
      m.rect(col, px + 2 + x, top + 1 + wave, 1, 6);
      if (x === 0) m.rect(I.pole, px + 2, top + 1 + wave, 1, 6);
    }
    m.px(I.gate1, px, top - 1);
  });
  // ağaçlar: düzgün top (budanmış kurumsal ağaç)
  [c - 58, c + 84].forEach((tx) => {
    if (tx < 6 || tx > w - 6) return;
    const cy = gy - 14;
    m.rect(I.poleS, tx, cy, 2, 16);
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        const d = x * x + y * y;
        if (d > 49) continue;
        const lit = (x + 3) ** 2 + (y + 3) ** 2 < 14,
          dark = x + y > 5;
        m.px(lit ? I.leaf2 : dark ? I.leaf0 : I.leaf1, tx + 1 + x, cy + y);
      }
  });
  // lobi camının yansıması taşta (damalı): vitrinde parlak, gride sıcak ışık
  const { x0, fx } = L.tower;
  for (let y = gy + 1; y < gy + 9; y++)
    for (let x = x0; x <= fx; x++)
      if (bayer(x, y) < 0.5 - (y - gy) / 18 && m.get(x, y) !== I.stone0) m.px(I.lobby, x, y);
  // arkadaki çit: fazla düzgün, fazla yeşil, çiçekler cetvelle dikilmiş (Pınar'ın arkasında kalır)
  const hy = gy + 10;
  for (let x = 0; x < w; x++) {
    const t = hy + ((x >> 2) & 1 ? 0 : 1);
    m.px(I.out, x, t - 1);
    for (let y = t; y < hy + 9; y++) {
      const lit = y === t || (y === t + 1 && x % 4 === 1);
      m.px(lit ? I.leaf2 : y >= hy + 7 ? I.leaf0 : I.leaf1, x, y);
    }
    if (x % 6 === 3) m.px(I.bloom, x, hy + 3);
    if (x % 6 === 0) m.px(I.bloom2, x, hy + 5);
  }
  m.rect(I.out, 0, hy + 9, w, 1);
  m.outline();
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

/**
 * Önde paslanmaz turnike korkuluğu (büstün yalnız son 4 satırını örter), direkler, logolu paspas (kartal amblemi,
 * yazısız) ve iki yanda budanmış saksı. Telefonda alt yarı boş kalmasın; turnike + yaka kartı bunun altına gelir.
 */
function front(L: OpeningLayout) {
  const m = new Map8(L.w, L.h),
    { w, h, railY, mat, gy } = L;
  if (railY + 6 >= h) return m;
  m.rect(I.gate1, 0, railY, w, 1);
  m.rect(I.gate0, 0, railY + 1, w, 2);
  m.rect(I.poleS, 0, railY + 3, w, 1);
  for (let x = 6; x < w; x += 30) {
    m.rect(I.gate0, x, railY + 4, 3, 10);
    m.rect(I.gate1, x, railY + 4, 1, 10);
  }
  // logolu paspas
  if (mat.y + mat.h < h) {
    m.rect(I.side0, mat.x, mat.y, mat.w, mat.h);
    m.rect(I.side1, mat.x, mat.y, mat.w, 1);
    m.rect(I.gold, mat.x + 2, mat.y + 2, mat.w - 4, 1);
    m.rect(I.gold, mat.x + 2, mat.y + mat.h - 3, mat.w - 4, 1);
    const ex = mat.x + (mat.w >> 1) - 4;
    ['100010001', '011111110', '000101000'].forEach((row, j) => {
      for (let i = 0; i < 9; i++) if (row[i] === '1') m.px(j ? I.gold : I.goldHi, ex + i, mat.y + 3 + j);
    });
  }
  // saksılar (iki yanda)
  for (const px of [3, w - 19]) {
    const top = gy + 32;
    if (top + 16 >= h) break;
    m.rect(I.stone2, px, top + 8, 16, 1);
    m.rect(I.stone1, px, top + 9, 16, 6);
    m.rect(I.stone0, px, top + 15, 16, 1);
    for (let y = -6; y <= 2; y++)
      for (let x = -7; x <= 7; x++) {
        if (x * x + y * y * 1.6 > 49) continue;
        const lit = (x + 3) ** 2 + (y + 3) ** 2 < 10;
        m.px(lit ? I.leaf2 : x + y > 3 ? I.leaf0 : I.leaf1, px + 8 + x, top + 6 + y);
      }
    m.px(I.bloom, px + 6, top + 2);
    m.px(I.bloom2, px + 10, top + 3);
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
