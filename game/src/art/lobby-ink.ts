/**
 * Mürekkep dili (Cenk 2026-12-22, onaylı Pınar portresi: `pinar-ink.ts InkPad`) lobinin ön planı için, tuval
 * pikselinde: kalın mürekkep kontur, sağ alta kaymış sert gölge, yüzey başına iki ton + tek parlama. Saf (DOM yok).
 * İki dal birleşince ortak tuval `InkPad` olabilir; davranış aynı (şekil + leke + `frame`).
 */
import type { Pt } from './cel';

export const INK = 0x15171c;
/** [gölge, taban, parlama] */
export type Trio = readonly [number, number, number];
export type Mask = (x: number, y: number) => boolean;
export interface Img {
  w: number;
  h: number;
  px: Uint8ClampedArray;
}
export const trio = (...c: [string, string, string]) =>
  c.map((h) => parseInt(h.slice(1), 16)) as unknown as Trio;

export const oval =
  (cx: number, cy: number, rx: number, ry = rx): Mask =>
  (x, y) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
export const poly =
  (...p: Pt[]): Mask =>
  (x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
    }
    return r;
  };
/** kalınlığı uçtan uca değişen kol/bacak parçası: düğümler [x, y, yarıçap] */
export const limb =
  (...n: [number, number, number][]): Mask =>
  (x, y) =>
    n.slice(1).some(([bx, by, br], i) => {
      const [ax, ay, ar] = n[i],
        ex = bx - ax,
        ey = by - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      return Math.hypot(x - ax - ex * t, y - ay - ey * t) <= ar + (br - ar) * t;
    });
export const any =
  (...m: Mask[]): Mask =>
  (x, y) =>
    m.some((f) => f(x, y));
/** şeklin sağ alt hilali: sert gölge */
export const lee =
  (m: Mask, dx = 2, dy = 1): Mask =>
  (x, y) =>
    !m(x + dx, y + dy);

/** Konturu `out` px kalınlaştırır, mürekkep gölgeyi sağ alta kaydırır; tuval her yanda `m` px büyür. */
export function thicken(s: Img, m = 2, out = 1, sx = 1, sy = 1): Img {
  const w = s.w + 2 * m,
    h = s.h + 2 * m,
    px = new Uint8ClampedArray(w * h * 4),
    at = (x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[(y * s.w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = x - m,
        b = y - m,
        i = (y * w + x) * 4;
      if (at(a, b)) {
        const j = (b * s.w + a) * 4;
        px.set(s.px.subarray(j, j + 4), i);
        continue;
      }
      let hit = false;
      for (let v = -out; v <= out; v++)
        for (let u = -out; u <= out; u++)
          if (u * u + v * v <= out * out + 0.3 && (at(a + u, b + v) || at(a + u - sx, b + v - sy)))
            hit = true;
      if (hit) px.set([INK >> 16, (INK >> 8) & 255, INK & 255, 255], i);
    }
  return { w, h, px };
}

/** Mürekkep tuvali: her şekil çevresine 1 px mürekkep, içine taban, gölge ve tek parlama. */
export class InkCanvas {
  private readonly d: Int32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Int32Array(w * h).fill(-1);
  }
  px(c: number, x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    return this;
  }
  /** yatay çizgi: x0…x1 */
  row(c: number, x0: number, x1: number, y: number) {
    for (let x = Math.round(x0); x <= Math.round(x1); x++) this.px(c, x, y);
    return this;
  }
  line(c: number, ...p: Pt[]) {
    p.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = p[i],
        n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let k = 0; k <= n; k++) this.px(c, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
    });
    return this;
  }
  shape(m: Mask, [sh, base, hi]: Trio, shade: Mask = lee(m), glint?: Mask, ink = true) {
    const { w, h } = this,
      on = new Uint8Array(w * h);
    for (let i = 0; i < on.length; i++) if (m((i % w) + 0.5, Math.floor(i / w) + 0.5)) on[i] = 1;
    if (ink)
      on.forEach((q, i) => {
        if (!q) return;
        const x = i % w;
        if (x && !on[i - 1]) this.d[i - 1] = INK;
        if (x < w - 1 && !on[i + 1]) this.d[i + 1] = INK;
        if (i >= w && !on[i - w]) this.d[i - w] = INK;
        if (i < on.length - w && !on[i + w]) this.d[i + w] = INK;
      });
    on.forEach((q, i) => {
      if (!q) return;
      const x = (i % w) + 0.5,
        y = Math.floor(i / w) + 0.5;
      this.d[i] = glint?.(x, y) ? hi : shade(x, y) ? sh : base;
    });
    return this;
  }
  /** çizgisiz leke, yalnız dolu pikselde */
  spot(m: Mask, c: number, only?: number[]) {
    for (let i = 0; i < this.d.length; i++)
      if (
        this.d[i] >= 0 &&
        (!only || only.includes(this.d[i])) &&
        m((i % this.w) + 0.5, Math.floor(i / this.w) + 0.5)
      )
        this.d[i] = c;
    return this;
  }
  stamp(x: number, y: number, rows: string[], key: Record<string, number>) {
    rows.forEach((r, v) => [...r].forEach((q, u) => q in key && this.px(key[q], x + u, y + v)));
    return this;
  }
  /** kalın kontur + sert gölge; tuval boyu aynı kalır */
  pixels(): Uint8ClampedArray {
    const px = new Uint8ClampedArray(this.d.length * 4);
    this.d.forEach((c, i) => c >= 0 && px.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4));
    return thicken({ w: this.w, h: this.h, px }, 0).px;
  }
}
