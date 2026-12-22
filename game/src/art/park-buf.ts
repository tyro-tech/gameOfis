/**
 * Açılış parkının piksel tamponu ve paleti (`opening-v3.ts`, `park-scenery.ts` ortak). Saf veri, DOM yok; renkler
 * paketli RGBA. `mode`: 0 olduğu gibi, 1 fırtına tonu (dekor), 2 fırtınada figür (daha az solar: göz Pınar'da kalır).
 */
export const V3_OUTLINE = 0x15171c;
export const pack = (c: number) =>
  (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff)) >>> 0;
export const hash = (x: number, y = 0, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (v: number) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
export const mixc = (a: number, b: number, t: number) => {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t,
    g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t,
    bl = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};
/** fırtına tonu. `hero`: figür daha az solar (deri ve gömlek okunur), dekor koyu mavi-yeşile iner */
const graded = [new Map<number, number>(), new Map<number, number>()];
export function grade(c: number, hero = false) {
  const m = graded[hero ? 1 : 0];
  let v = m.get(c);
  if (v !== undefined) return v;
  const r = (c >> 16) & 255,
    g = (c >> 8) & 255,
    b = c & 255,
    y = 0.3 * r + 0.59 * g + 0.11 * b,
    f = (q: number, keep: number, k: number, add: number) =>
      Math.min(255, Math.round((q * keep + y * (1 - keep)) * k + add));
  v = hero
    ? (f(r, 0.94, 0.86, 2) << 16) | (f(g, 0.94, 0.85, 5) << 8) | f(b, 0.94, 0.9, 14)
    : (f(r, 0.62, 0.42, 5) << 16) | (f(g, 0.62, 0.48, 10) << 8) | f(b, 0.62, 0.6, 22);
  m.set(c, v);
  return v;
}

export type Pt = [number, number];
/** `Buf.inked` kenar payı */
export const INKED = 2;
const RING = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [1, 1],
  [2, 1],
  [1, 2],
];
export class Buf {
  d: Uint32Array;
  w: number;
  h: number;
  /** 1: renkler fırtına tonundan geçer; 2: fırtınada figür tonu */
  mode = 0;
  /** true: ton uygulanmaz (ışık, LED, yanan pencere) */
  raw = false;
  /** çizim kayması (tam sayı): parça çizimlerini (baş, kol) yerinden oynatmak için; outline/blit etkilenmez */
  ox = 0;
  oy = 0;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint32Array(w * h);
  }
  col(c: number) {
    return pack(this.mode && !this.raw ? grade(c, this.mode === 2) : c);
  }
  p(x: number, y: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = this.col(c);
  }
  get(x: number, y: number) {
    x += this.ox;
    y += this.oy;
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
    const k = this.col(c),
      x0 = Math.max(0, x),
      x1 = Math.min(this.w, x + w),
      y1 = Math.min(this.h, y + h);
    if (x1 <= x0) return;
    for (let j = Math.max(0, y); j < y1; j++) {
      const o = j * this.w;
      if (x1 - x0 > 8) this.d.fill(k, o + x0, o + x1);
      else for (let i = x0; i < x1; i++) this.d[o + i] = k;
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      this.p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  }
  fill(f: (x: number, y: number) => boolean, x0: number, y0: number, x1: number, y1: number, c: number) {
    const k = this.col(c),
      { ox, oy } = this;
    x0 = Math.max(0, Math.floor(x0) + ox);
    y0 = Math.max(0, Math.floor(y0) + oy);
    x1 = Math.min(this.w, Math.ceil(x1) + ox);
    y1 = Math.min(this.h, Math.ceil(y1) + oy);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (f(x - ox + 0.5, y - oy + 0.5)) this.d[y * this.w + x] = k;
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: number) {
    this.fill(
      (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
      cx - rx - 1,
      cy - ry - 1,
      cx + rx + 1,
      cy + ry + 1,
      c,
    );
  }
  /** çokgen (çift-tek kuralı, piksel merkezi): satır başına kesişimler bir kez hesaplanır (aynı sonuç, hızlı) */
  poly(pts: Pt[], c: number) {
    const n = pts.length,
      k = this.col(c),
      { ox, oy, w } = this;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const q = pts[i];
      if (q[0] < minX) minX = q[0];
      if (q[0] > maxX) maxX = q[0];
      if (q[1] < minY) minY = q[1];
      if (q[1] > maxY) maxY = q[1];
    }
    const x0 = Math.max(0, Math.floor(minX) + ox),
      y0 = Math.max(0, Math.floor(minY) + oy),
      x1 = Math.min(w, Math.ceil(maxX + 1) + ox),
      y1 = Math.min(this.h, Math.ceil(maxY + 1) + oy),
      xs: number[] = [];
    for (let Y = y0; Y < y1; Y++) {
      const y = Y - oy + 0.5;
      xs.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = pts[i][0],
          yi = pts[i][1],
          xj = pts[j][0],
          yj = pts[j][1];
        if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
      }
      if (!xs.length) continue;
      for (let X = x0; X < x1; X++) {
        const x = X - ox + 0.5;
        let inside = false;
        for (let m = 0; m < xs.length; m++) if (x < xs[m]) inside = !inside;
        if (inside) this.d[Y * w + X] = k;
      }
    }
  }
  /** yalnız dolu piksellerin üstüne (gölge, doku) */
  over(x: number, y: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x])
      this.d[y * this.w + x] = this.col(c);
  }
  /** dolu piksellerin çevresine 1 px dış çizgi (4 komşu) */
  outline(c: number) {
    const { w, h, d } = this,
      k = this.col(c),
      src = d.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        if (
          (x > 0 && src[y * w + x - 1]) ||
          (x < w - 1 && src[y * w + x + 1]) ||
          (y > 0 && src[(y - 1) * w + x]) ||
          (y < h - 1 && src[(y + 1) * w + x])
        )
          d[y * w + x] = k;
      }
  }
  /**
   * Ön plan mürekkebi (kapaktaki dil): dış çizgi 1 px kalınlaşır, gölgesi sağ alta 1 px kayar. Yeni tampon her yandan
   * `INKED` px büyüktür, çizerken o kadar geri alınır.
   */
  inked(c: number) {
    const s = new Buf(this.w + 2 * INKED, this.h + 2 * INKED);
    s.mode = this.mode;
    const k = s.col(c),
      { w, h, d } = this,
      put = (x: number, y: number) => {
        const i = (y + INKED) * s.w + x + INKED;
        if (!s.d[i]) s.d[i] = k;
      };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s.d[(y + INKED) * s.w + x + INKED] = d[y * w + x];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!d[i] || (x && y && x < w - 1 && y < h - 1 && d[i - 1] && d[i + 1] && d[i - w] && d[i + w]))
          continue;
        for (const [u, v] of RING) put(x + u, y + v);
      }
    return s;
  }
  /** dolu pikseli `c`'ye doğru `a` (0..1) kadar boyar (pus, ışık huzmesi, yansıma) */
  tint(x: number, y: number, c: number, a: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x,
      p = this.d[i];
    if (!p) return;
    const k = Math.round(a * 256),
      r = (((p & 255) * (256 - k) + ((c >> 16) & 255) * k) >> 8) & 255,
      g = ((((p >> 8) & 255) * (256 - k) + ((c >> 8) & 255) * k) >> 8) & 255,
      b = ((((p >> 16) & 255) * (256 - k) + (c & 255) * k) >> 8) & 255;
    this.d[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  }
  /** satır satır yatay kayan kopya (rüzgârda eğilen ağaç, sallanan yaprak): `shift(y)` tam sayıya yuvarlanır */
  blitBent(s: Buf, dx: number, dy: number, shift: (y: number) => number) {
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (let y = 0; y < s.h; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= this.h) continue;
      const o = dx + Math.round(shift(y)),
        x0 = Math.max(0, -o),
        x1 = Math.min(s.w, this.w - o);
      for (let x = x0; x < x1; x++) {
        const v = s.d[y * s.w + x];
        if (v) this.d[ty * this.w + x + o] = v;
      }
    }
  }
  /** iki tonlu kopya (yıldırım anı): parlaklığı `cut`'ın üstünde kalan `hi`, gerisi `lo` */
  blitTwo(
    s: Buf,
    dx: number,
    dy: number,
    cut: number,
    hi: number,
    lo: number,
    shift?: (y: number) => number,
  ) {
    const H = pack(hi),
      O = pack(lo);
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (let y = 0; y < s.h; y++) {
      const ty = y + dy,
        o = dx + (shift ? Math.round(shift(y)) : 0);
      if (ty < 0 || ty >= this.h) continue;
      for (let x = Math.max(0, -o); x < Math.min(s.w, this.w - o); x++) {
        const v = s.d[y * s.w + x];
        if (v)
          this.d[ty * this.w + x + o] =
            (v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11 > cut ? H : O;
      }
    }
  }
  blit(s: Buf, dx: number, dy: number) {
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (let y = 0; y < s.h; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < s.w; x++) {
        const tx = x + dx,
          v = s.d[y * s.w + x];
        if (v && tx >= 0 && tx < this.w) this.d[ty * this.w + tx] = v;
      }
    }
  }
}

// ---------------------------------------------------------------- palet
export const SKY = [0x2470cf, 0x3585dc, 0x4d9ce6, 0x6fb5ee, 0x97cdf5, 0xc0e2fa, 0xdff0fb];
export const SKY_ST = [0x10141f, 0x161c2a, 0x1e2637, 0x283246, 0x334056, 0x3f4e66, 0x4a5a72];
export const WOOD = [0x6b4226, 0x9a6234, 0xc98a4a, 0xe8b571];
export const IRON = [0x1d2028, 0x2e323e, 0x474c5c, 0x6c7388];
export const STEEL = [0x4d566c, 0x7a859c, 0xaab4c6, 0xdfe5ee];
export const PINKC = [0x9a3d62, 0xd9668f, 0xf58fb4, 0xffc4da];
export const LEAF = [0x1d4a2c, 0x2f6e36, 0x4b9a3f, 0x77c04c, 0xa6dc62];
export const GRASS = [0x3a8a3a, 0x4fa843, 0x66bd4e, 0x86cf5c, 0xa9df72];
export const STONE = [0x9c9482, 0xbfb49a, 0xd8cdb0, 0xece4cc];
