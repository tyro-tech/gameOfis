/**
 * Parktaki Pınar'ın mürekkep dili (Cenk 2026-12-22: "kapak resmindeki kıza benzet, mümkün olduğu kadar"): maskeler,
 * baş ve yüz. Tuval ve palet `pinar-ink.ts`'ten. Birim = 1× parkın sanat pikseli; baş boyu (tepe–çene, topuz ve
 * kulaklık hariç) `HEAD` = 22. Aynı çizim `pad.k` ile büyük planlarda yeniden çizilir, yüz her boyda ayrı haritadır.
 */
import type { Pt } from './cel';
import type { PinarPose } from './opening-v3';
import { INK, INK_PAL as P, type InkFrame } from './pinar-ink';

export const HEAD = 22;
type Box = [number, number, number, number];
/** şeklin içi; `box` varsa yalnız o kutu taranır (sahne telefonda takılmadan kurulsun) */
export interface Mask {
  (x: number, y: number): boolean;
  box?: Box;
}
const boxed = (p: Pt[], r: number, m: Mask): Mask => {
  const xs = p.map((q) => q[0]),
    ys = p.map((q) => q[1]),
    b: Box = [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r],
    f: Mask = (x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && m(x, y);
  f.box = b;
  return f;
};
export const poly = (...p: Pt[]): Mask =>
  boxed(p, 0, (x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
    }
    return r;
  });
/** köşeleri yuvarlanmış kapalı eğri (Catmull-Rom) */
export const curve = (...p: Pt[]): Mask =>
  poly(
    ...p.flatMap((b, i) => {
      const a = p[(i + p.length - 1) % p.length],
        c = p[(i + 1) % p.length],
        d = p[(i + 2) % p.length];
      return Array.from({ length: 6 }, (_, q): Pt => {
        const t = q / 6,
          f = (k: 0 | 1) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        return [f(0), f(1)];
      });
    }),
  );
/** uzuv: düğümler [x, y, yarıçap], arası incelir */
export type Joint = [number, number, number];
export const limb = (...p: Joint[]): Mask =>
  boxed(
    p.map(([x, y]) => [x, y]),
    Math.max(...p.map((q) => q[2])),
    (x, y) =>
      p.slice(1).some(([bx, by, br], i) => {
        const [ax, ay, ar] = p[i],
          ex = bx - ax,
          ey = by - ay,
          t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))),
          r = ar + (br - ar) * t;
        return (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2 <= r * r;
      }),
  );
export const oval = (cx: number, cy: number, rx: number, ry: number): Mask =>
  boxed(
    [
      [cx - rx, cy - ry],
      [cx + rx, cy + ry],
    ],
    0,
    (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
  );
export const any = (...m: Mask[]): Mask => {
  const f: Mask = (x, y) => m.some((q) => q(x, y)),
    b = m.map((q) => q.box);
  if (b.every((q): q is Box => !!q))
    f.box = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...b.map((q) => q![i]))) as Box;
  return f;
};
/** şeklin (dx, dy) yönündeki kenarında hilal: gölge ya da arka ışık */
export const lee =
  (m: Mask, dx: number, dy = 0): Mask =>
  (x, y) =>
    !m(x + dx, y + dy);
export const both =
  (a: Mask, b: Mask): Mask =>
  (x, y) =>
    a(x, y) && b(x, y);

const rgb = new Map<string, number>();
const pack = (c: string) => {
  let v = rgb.get(c);
  if (v === undefined) {
    const n = parseInt(c.slice(1), 16);
    rgb.set(c, (v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0));
  }
  return v;
};
/**
 * Mürekkepli tuval (`InkPad`'in kutulu, hızlı hâli): şekil birim koordinatında, `k` piksel/birim. Şeklin çevresine `lw`
 * mürekkep, içine taban, sonra lekeler; `frame` dış konturu kalınlaştırır ve gölgeyi sağ alta kaydırır.
 */
export class ParkPad {
  readonly d: Uint32Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly k = 1,
    /** birim (0, 0) bu piksele düşer */
    readonly at: Pt = [0, 0],
    readonly lw = 1,
  ) {
    this.d = new Uint32Array(w * h);
  }
  /** birim → piksel */
  to(x: number, y: number): Pt {
    return [x * this.k + this.at[0], y * this.k + this.at[1]];
  }
  private range(m: Mask, r: number) {
    const { w, h } = this,
      b = m.box;
    if (!b) return [0, 0, w - 1, h - 1];
    const [x0, y0] = this.to(b[0], b[1]),
      [x1, y1] = this.to(b[2], b[3]);
    return [
      Math.max(0, Math.floor(x0) - r),
      Math.max(0, Math.floor(y0) - r),
      Math.min(w - 1, Math.ceil(x1) + r),
      Math.min(h - 1, Math.ceil(y1) + r),
    ];
  }
  shape(m: Mask, base: string, spots: [string, Mask][] = [], lw = this.lw) {
    const { w, h, d, k, at } = this,
      [x0, y0, x1, y1] = this.range(m, 0),
      W = x1 - x0 + 1,
      H = y1 - y0 + 1,
      ink = pack(INK);
    if (W < 1 || H < 1) return this;
    const on = new Uint8Array(W * H),
      un = (x: number, y: number): Pt => [(x + 0.5 - at[0]) / k, (y + 0.5 - at[1]) / k];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m(...un(x + x0, y + y0))) on[y * W + x] = 1;
    const has = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!on[y * W + x]) continue;
        if (lw && !(has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1)))
          for (let v = -lw; v <= lw; v++)
            for (let u = -lw; u <= lw; u++) {
              const X = x + x0 + u,
                Y = y + y0 + v;
              if (u * u + v * v > lw * lw + 0.3 || has(x + u, y + v)) continue;
              if (X >= 0 && Y >= 0 && X < w && Y < h) d[Y * w + X] = ink;
            }
        const q = un(x + x0, y + y0);
        let c = base;
        for (const [s, f] of spots) if (f(...q)) c = s;
        d[(y + y0) * w + x + x0] = pack(c);
      }
    return this;
  }
  /** Çizgisiz leke; `only`: yalnız bu renklerin üstüne. */
  spot(m: Mask, c: string, only?: string[]) {
    const [x0, y0, x1, y1] = this.range(m, 0),
      o = only?.map(pack),
      v = pack(c);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const q = this.d[y * this.w + x];
        if (q && (!o || o.includes(q)) && m((x + 0.5 - this.at[0]) / this.k, (y + 0.5 - this.at[1]) / this.k))
          this.d[y * this.w + x] = v;
      }
    return this;
  }
  /** piksel haritası; `(x, y)` tuval pikseli */
  stamp(x: number, y: number, rows: string[], key: Record<string, string>) {
    rows.forEach((r, v) =>
      [...r].forEach((q, u) => {
        const X = x + u,
          Y = y + v;
        if (key[q] && X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.d[Y * this.w + X] = pack(key[q]);
      }),
    );
    return this;
  }
  frame(out = 1, [sx, sy]: Pt = [1, 1]): InkFrame {
    const { w, h, d } = this,
      o = d.slice(),
      ink = pack(INK),
      put = (x: number, y: number) => {
        if (x >= 0 && y >= 0 && x < w && y < h && !o[y * w + x]) o[y * w + x] = ink;
      };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!d[i] || (x && y && x < w - 1 && y < h - 1 && d[i - 1] && d[i + 1] && d[i - w] && d[i + w]))
          continue;
        for (let v = -out; v <= out; v++)
          for (let u = -out; u <= out; u++)
            if (u * u + v * v <= out * out + 0.3) {
              put(x + u, y + v);
              put(x + u + sx, y + v + sy);
            }
      }
    const px = new Uint8ClampedArray(o.buffer);
    return { w, h, pixels: () => px };
  }
}

// ---------- yüz haritaları (yüz ortasındaki piksele göre)
const KEY: Record<string, string> = {
  l: INK,
  c: '#bd7350',
  v: P.lid,
  w: '#fffaf0',
  W: '#d9cfd3',
  E: '#23110d',
  I: '#7a3f1e',
  g: '#ffffff',
  b: '#1c1419',
  n: '#8a4a34',
  s: P.skinSh,
  h: P.skinHi,
  R: '#b9505f',
  r: '#d67783',
  p: P.blush,
  k: '#3a1218',
  m: '#6d2733',
};
type Eyes = PinarPose['eyes'] | 'fierce';
/** sol göz 6×5 (dış uç solda); sağ göz aynası. 'E' iris, bakışla kayar */
const EYES: Record<Eyes, string[]> = {
  open: ['.vvvvv', 'llllll', '.wIEIw', '..wIw.'],
  half: ['.vvvvv', '.vvvvv', 'llllll', '.wIEw.'],
  closed: ['.vvvvv', '.vvvvv', '.vvvvv', 'lllll.'],
  squint: ['......', '.lllll', 'l.IEw.', '..ccc.'],
  up: ['.lllll', 'l.IEIw', '.wwIww', '..www.'],
  wide: ['.lllll', 'l.wIww', '.wwEww', '..www.'],
  fierce: ['l.....', '.lllll', '.wIEIw', '..wIw.'],
};
const BROW: Record<PinarPose['brows'], [string[], number]> = {
  [-1]: [['bb....', '.bbbb.', '....b.'], -1],
  0: [['.bbbbb', 'b.....'], 0],
  1: [['.bbbbb', 'b.....'], -1],
  2: [['..bbbb', '.b....'], -2],
  3: [['.bbbbb', 'b.....'], 0],
};
const MOUTH: Record<PinarPose['mouth'], string[]> = {
  flat: ['.RRR.', 'mmmmm', '.rrr.'],
  tight: ['.....', 'mmmmm', '..r..'],
  o: ['.RRR.', '.RkR.', '.RRR.'],
  sigh: ['.RRR.', '.mmm.', 'm...m'],
};
const flip = (r: string[]) => r.map((q) => [...q].reverse().join(''));
/** irisi `d` piksel kaydırır */
const gaze = (rows: string[], d: number) =>
  !d
    ? rows
    : rows.map((r) => {
        const i = r.search(/[EI]/);
        if (i < 0) return r;
        const n = r.match(/[EI]+/)![0],
          a = [...r.replace(/[EI]/g, 'w')],
          j = Math.max(r.search(/[wEI]/), Math.min(r.length - n.length, i + d));
        [...n].forEach((q, u) => (a[j + u] = q));
        return a.join('');
      });

export interface FaceOpt {
  eyes: Eyes;
  look: -1 | 0 | 1;
  brows: PinarPose['brows'];
  mouth: PinarPose['mouth'];
  /** saç ucu rüzgârda sağa kayar (0..2) */
  sw?: number;
}

/** Gövdeden önce: ense saçı ve topuz. `(x, y)` çene ucu. */
export function headBack(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const at = (p: Pt): Pt => [x + p[0], y + p[1]],
    s = (o.sw ?? 0) * 0.6;
  pad.shape(
    poly(at([-8.6, -10]), at([8.6, -10]), at([8.8, 4]), at([7.6 + s, 14]), at([-7.6 + s, 14]), at([-8.8, 4])),
    P.hairLo,
  );
  const bun = oval(x, y - 25.7, 3.3, 2.7);
  pad.shape(bun, P.hair, [
    [P.hairMid, limb([x - 2.4, y - 25.2, 0.5], [x + 1.6, y - 27.2, 0.5])],
    [P.rim, both(lee(bun, 1), (_, v) => v > y - 27)],
  ]);
}

/** Gövdeden sonra: öne inen tutamlar, yüz, ortadan ayrık saç, kulaklık. */
export function headFront(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const A = (...p: Pt[]) => p.map(([u, v]): Pt => [x + u, y + v]),
    mir = (...p: Pt[]) => A(...p.map(([u, v]): Pt => [-u, v])),
    s = o.sw ?? 0;
  // öne inen iki tutam: ince, uçları sivri
  const l: Pt[] = [
      [-8.8, -5],
      [-9.2, 6],
      [-8.4 + s * 0.4, 13],
      [-6.8 + s, 18],
      [-5.6 + s * 0.6, 12],
      [-5.4, 4],
      [-6, -5],
    ],
    r: Pt[] = [
      [8.8, -5],
      [9.2, 6],
      [9 + s * 0.6, 13],
      [7.8 + s * 1.4, 18.6],
      [6 + s * 0.8, 12],
      [5.4, 4],
      [6, -5],
    ];
  pad.shape(poly(...A(...l)), P.hair, [[P.hairMid, poly(...A([-8, -4], [-7, -4], [-7, 10], [-8, 6]))]]);
  const rl = poly(...A(...r));
  pad.shape(rl, P.hair, [[P.rim, both(lee(rl, 1), (_, v) => v > y + 1)]]);
  // yüz: oval, çeneye incelir
  const half: Pt[] = [
      [3, -18],
      [5.6, -15],
      [7.1, -11.4],
      [7.5, -8],
      [6.9, -5],
      [4.8, -1.9],
      [2, -0.1],
    ],
    face = curve(...A([0, -18.8], ...half, [0, 0]), ...mir(...[...half].reverse()));
  pad.shape(face, P.skin, [
    [P.skinSh, both(lee(face, 1.2, -0.4), (u) => u > x)],
    [P.skinHi, poly(...A([-4.2, -15], [-0.6, -16.4], [-1, -14], [-3.8, -13.4]))],
  ]);
  const [X, Y] = pad.to(x, y).map((q, i) => (i ? Math.round(q) : Math.floor(q))),
    e = EYES[o.eyes],
    [b, up] = BROW[o.brows];
  pad.stamp(X - 7, Y - 11, gaze(e, o.look), KEY).stamp(X + 2, Y - 11, gaze(flip(e), o.look), KEY);
  pad.stamp(X - 7, Y - 14 + up, b, KEY).stamp(X + 2, Y - 14 + up - (o.brows === 3 ? 2 : 0), flip(b), KEY);
  pad.stamp(X - 6, Y - 6, ['ppp', '.pp'], KEY).stamp(X + 4, Y - 6, ['ppp', 'pp.'], KEY);
  pad.stamp(X, Y - 8, ['.s', '.s', 'nn'], KEY);
  pad.stamp(X - 2, Y - 4, MOUTH[o.mouth], KEY);
  // ortadan ayrık saç
  const out: Pt[] = [
      [2.6, -21.6],
      [5.8, -19.8],
      [8.2, -16.4],
      [9.3, -12],
      [9.4, -3],
    ],
    inn: Pt[] = [
      [6.4, -3],
      [7.4, -7.4],
      [6.7, -11],
      [4.8, -14.6],
      [2.2, -17.2],
    ];
  pad.shape(
    poly(...A([0, -22], ...out, ...inn, [0, -18.8]), ...mir(...[...inn].reverse(), ...[...out].reverse())),
    P.hair,
    [
      [
        P.hairMid,
        poly(
          ...A([-1.4, -21], [-5, -19.4], [-7.6, -15.6], [-8.4, -10], [-7.2, -12], [-5.4, -16], [-1.6, -18.8]),
        ),
      ],
      [P.hairHi, poly(...A([-6.8, -13.4], [-5.6, -16.4], [-3, -18], [-3.4, -17], [-5.8, -13.8]))],
      [P.hairMid, poly(...A([2, -20.6], [5, -18.8], [6.6, -16.4], [4.6, -17.8], [2, -19.4]))],
      [P.hairLo, poly(...A([-0.5, -22], [0.5, -22], [0.5, -18.4], [-0.5, -18.4]))],
    ],
  );
  // kulaklık: ince bant, küçük yastık
  const arc = (a: number, r2: number): Joint => [x + Math.sin(a) * 10.4, y - 11.6 - Math.cos(a) * 11.6, r2],
    ring = (a0: number, a1: number, w: number) =>
      limb(...Array.from({ length: 11 }, (_, i) => arc(a0 + ((a1 - a0) * i) / 10, w)));
  pad.shape(ring(-1.5, 1.5, 0.95), P.pink, [
    [P.pinkSh, (u) => u > x + 0.4],
    [P.pinkHi, ring(-1.05, -0.35, 0.45)],
  ]);
  const shell = poly(
      ...A([-9.4, -11.6], [-11.6, -11], [-12.6, -8.6], [-12.4, -5.6], [-11, -3.8], [-9.4, -3.8]),
    ),
    sr = poly(...mir([-9.4, -11.6], [-11.6, -11], [-12.6, -8.6], [-12.4, -5.6], [-11, -3.8], [-9.4, -3.8]));
  pad.shape(shell, P.pink, [
    [P.pinkSh, (_, v) => v > y - 5.4],
    [P.pinkHi, poly(...A([-12, -10], [-10.6, -10.6], [-10.6, -9], [-12, -8]))],
    [P.cush, (u) => u > x - 10.2],
  ]);
  pad.shape(sr, P.pinkSh, [
    [
      P.cush,
      any(
        (u) => u < x + 10.2,
        (_, v) => v > y - 5.4,
      ),
    ],
    [P.rim, both(lee(sr, 1), (_, v) => v < y - 5)],
  ]);
}
