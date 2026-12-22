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
export const poly = (...p: Pt[]): Mask => {
  // satır başına kesişimler bir kez hesaplanır
  const rows = new Map<number, number[]>();
  let last = NaN,
    cut: number[] = [];
  return boxed(p, 0, (x, y) => {
    if (y !== last) {
      last = y;
      const old = rows.get(y);
      cut = old ?? [];
      if (!old) rows.set(y, cut);
      for (let i = 0, j = p.length - 1; !old && i < p.length; j = i++) {
        const [ax, ay] = p[i],
          [bx, by] = p[j];
        if (ay > y !== by > y) cut.push(((bx - ax) * (y - ay)) / (by - ay) + ax);
      }
    }
    let r = false;
    for (let i = 0; i < cut.length; i++) if (x < cut[i]) r = !r;
    return r;
  });
};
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
export const limb = (...p: Joint[]): Mask => {
  const n = Math.max(1, p.length - 1),
    q = Array.from({ length: n }, (_, i) => {
      const [ax, ay, ar] = p[i],
        [bx, by, br] = p[Math.min(i + 1, p.length - 1)],
        [ex, ey] = [bx - ax, by - ay];
      return { ax, ay, ar, ex, ey, er: br - ar, l: ex * ex + ey * ey || 1 };
    });
  return boxed(
    p.map(([x, y]) => [x, y]),
    Math.max(...p.map((j) => j[2])),
    (x, y) => {
      for (let i = 0; i < n; i++) {
        const { ax, ay, ar, ex, ey, er, l } = q[i],
          u = ((x - ax) * ex + (y - ay) * ey) / l,
          t = u < 0 ? 0 : u > 1 ? 1 : u,
          r = ar + er * t,
          dx = x - ax - ex * t,
          dy = y - ay - ey * t;
        if (dx * dx + dy * dy <= r * r) return true;
      }
      return false;
    },
  );
};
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
export const both = (a: Mask, b: Mask): Mask => {
  const f: Mask = (x, y) => a(x, y) && b(x, y);
  f.box = a.box;
  return f;
};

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
      ink = pack(INK),
      c0 = pack(base),
      cs = spots.map(([c]) => pack(c));
    if (W < 1 || H < 1) return this;
    // kenarda bir piksellik boş çerçeve: komşu denetimi sınırsız
    const S = W + 2,
      on = new Uint8Array(S * (H + 2));
    for (let y = 0; y < H; y++) {
      const v = (y + y0 + 0.5 - at[1]) / k;
      for (let x = 0; x < W; x++) if (m((x + x0 + 0.5 - at[0]) / k, v)) on[(y + 1) * S + x + 1] = 1;
    }
    for (let y = 0; y < H; y++) {
      const v = (y + y0 + 0.5 - at[1]) / k;
      for (let x = 0; x < W; x++) {
        const i = (y + 1) * S + x + 1;
        if (!on[i]) continue;
        if (lw && !(on[i - 1] && on[i + 1] && on[i - S] && on[i + S]))
          for (let b = -lw; b <= lw; b++)
            for (let a = -lw; a <= lw; a++) {
              const X = x + x0 + a,
                Y = y + y0 + b;
              if (a * a + b * b > lw * lw + 0.3 || X < 0 || Y < 0 || X >= w || Y >= h) continue;
              const [u, q] = [x + a, y + b];
              if (u < 0 || q < 0 || u >= W || q >= H || !on[(q + 1) * S + u + 1]) d[Y * w + X] = ink;
            }
        const u = (x + x0 + 0.5 - at[0]) / k;
        let c = c0;
        for (let q = 0; q < cs.length; q++) if (spots[q][1](u, v)) c = cs[q];
        d[(y + y0) * w + x + x0] = c;
      }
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
              for (let q = 1; q <= Math.max(sx, sy); q++)
                put(x + u + Math.min(q, sx), y + v + Math.min(q, sy));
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
  n: '#b06a48',
  s: P.skinSh,
  h: P.skinHi,
  R: '#c25666',
  r: '#e08a90',
  S: P.skin,
  L: INK,
  p: P.blush,
  k: '#3a1218',
  m: '#8c3444',
};
type Eyes = PinarPose['eyes'] | 'fierce';
/**
 * Yüzün tamamı 1× boyda elle (Cenk 2026-12-22: "daha feminen"): 17×17, orta sütun 8, son satır çene ucu. Kısa oval,
 * elmacıkta en geniş, küçük yumuşak çene; saç dibi ortadan ayrık. Göz, kaş, dudak üstüne basılır.
 */
const FACE = [
  '........L........',
  '......LLhLL......',
  '.....LhhSSSL.....',
  '....LhhSSSSSL....',
  '...LSSSSSSSSsL...',
  '..LSSSSSSSSSSsL..',
  '.LSSSSSSSSSSSSsL.',
  '.LSSSSSSSSSSSSsL.',
  'LSSSSSSSSSSSSSssL',
  'LSSSSSSSSSSSSSssL',
  'LSSSSSSSSSSSSSssL',
  'LSSSSSSSSSSSSSssL',
  '.LSSSSSSSSSSSssL.',
  '.LSSSSSSSSSSSssL.',
  '..LSSSSSSSSSssL..',
  '...LLSSSSSssLL...',
  '.....LLLLLLL.....',
];
/** sol göz 6×4 (dış uç solda, 1 px kirpik); sağ göz aynası. 'E' iris, bakışla kayar */
const EYES: Record<Eyes, string[]> = {
  open: ['l.vvv.', '.lllll', '.wIEIw', '..cIc.'],
  half: ['..vvv.', 'l.vvvv', '.lllll', '..wEIw'],
  closed: ['..vvv.', '.vvvvv', '.vvvvv', 'llllll'],
  squint: ['......', '.vvvv.', 'llllll', '..cEIc'],
  up: ['l.vvv.', '.lIEIl', '.wwIww', '..cwc.'],
  wide: ['l.lll.', '.lwwwl', '.wIEIw', '..wIw.'],
  fierce: ['l.....', '.lllll', '.wIEIw', '..cIc.'],
};
const BROW: Record<PinarPose['brows'], [string[], number]> = {
  [-1]: [['.bbb..', '....b.'], 0],
  0: [['.bbbb.'], 0],
  1: [['..bbb.', '.b....'], -1],
  2: [['...bb.', '.bb...'], -2],
  3: [['.bbbb.'], 0],
};
/** 5×2; üst dudak koyu, alt dudak tek parlak piksel */
const MOUTH: Record<PinarPose['mouth'], string[]> = {
  flat: ['.RmR.', '..r..'],
  tight: ['.RmR.', '.....'],
  o: ['..R..', '.RkR.', '..R..'],
  sigh: ['..R..', '.mrm.'],
};
/** Koşunun ara boyları: aynı yüz, her boyda elle basılır (gözün sol üstü, yüz ortasına göre). */
interface RunFace {
  eye: string[];
  eyeAt: Pt;
  brow: string[];
  browAt: Pt;
  lips: string[];
  lipsAt: Pt;
  nose: string[];
  noseAt: Pt;
  cheek: string[];
  cheekAt: Pt;
}
const RUN_FACE: [number, RunFace][] = [
  [
    1.5,
    {
      eye: ['..vvvvv', 'lvvvvvv', '.llllll', '..wIEIw', '...cIc.'],
      eyeAt: [-9, -13],
      brow: ['.bbbb..', '.....b.'],
      browAt: [-9, -16],
      lips: ['RmmR', '.rr.'],
      lipsAt: [-2, -4],
      nose: ['nn'],
      noseAt: [-1, -7],
      cheek: ['.ppp', 'ppp.'],
      cheekAt: [-9, -7],
    },
  ],
  [
    2.4,
    {
      eye: ['..vvvvvv.', '.vvvvvvvv', 'l.vvvvvvv', '.llllllll', '..wIEEgIw', '..wIEEIw.', '...cIIc..'],
      eyeAt: [-12, -18],
      brow: ['.bbbbb...', 'b....bbb.'],
      browAt: [-12, -22],
      lips: ['.RRRR.', 'RmmmmR', '.rrrr.'],
      lipsAt: [-3, -7],
      nose: ['.s..', '.s..', '.nn.'],
      noseAt: [-2, -12],
      cheek: ['.pppp', 'ppppp', '.ppp.'],
      cheekAt: [-12, -10],
    },
  ],
];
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
  /** 1: koşu, saç arkaya (sağa) savrulur; `phase` dalgası */
  flow?: 0 | 1;
  phase?: number;
}
/** Gövdeden önce: ense saçı ve topuz. `(x, y)` çene ucu. */
export function headBack(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const at = (p: Pt): Pt => [x + p[0], y + p[1]],
    s = (o.sw ?? 0) * 0.6;
  if (o.flow) {
    // uzun saç arkada tek kütle savrulur, uçları sivri tutamlara ayrılır
    const w = (o.phase ?? 0) * 1.55,
      wave = (q: number, n: number) => Math.sin(w + q) * n,
      tip = (u: number, v: number, q: number): Pt => at([u + wave(q + 1, 1.2), v + wave(q, 2.2)]),
      cut = (u: number, v: number, q: number): Pt => at([u, v + wave(q, 1)]),
      mass = poly(
        at([3, -17]),
        cut(13, -16.4, 0.2),
        cut(21, -15, 0.4),
        tip(30, -14.6, 0.6),
        cut(23.4, -11, 0.7),
        tip(35, -7.4, 1),
        cut(24.6, -5.4, 1.2),
        tip(33.4, 1.4, 1.6),
        cut(20.4, 0.2, 1.8),
        tip(26.6, 9.4, 2.2),
        cut(13.6, 4.6, 2.4),
        tip(16.4, 14.6, 2.8),
        at([7, 6.4]),
        at([-4, 6]),
        at([-8.4, 0]),
        at([-8.4, -10]),
      ),
      lock = (u0: number, v0: number, u: number, v: number, q: number, n: number) => {
        const [a, b, c] = [at([u0, v0]), cut((u0 + u) / 2, (v0 + v) / 2 - 1.6, q), tip(u, v, q)];
        return poly(a, b, c, [b[0] - 0.4, b[1] + n]);
      };
    pad.shape(mass, P.hair, [
      [
        P.hairLo,
        any(
          poly(at([-9, -2]), at([9, -2]), at([14, 2.6]), at([7, 7]), at([-9, 8])),
          lock(8, -3, 31, 0.6, 1.6, 1.6),
          lock(8, 1, 24.6, 8, 2.2, 1.6),
        ),
      ],
      [
        P.hairMid,
        any(lock(9, -13.4, 28, -13.6, 0.6, 1.2), lock(9, -8.4, 33, -7, 1, 1.4), lock(9, -4, 25, 0, 1.6, 0.9)),
      ],
      [P.hairHi, lock(12, -10.4, 24, -9, 1, 0.7)],
      [P.rim, both(lee(mass, 0, -0.7), (h, v) => h > x + 12.5 && v < y - 11.6)],
    ]);
  } else
    pad.shape(
      poly(at([-8.6, -10]), at([8.6, -10]), at([8, 2]), at([6.4 + s, 11]), at([-6.4 + s, 11]), at([-8, 2])),
      P.hairLo,
    );
  const bun = oval(x, y - 25.7, 3.3, 2.7);
  pad.shape(bun, P.hair, [
    [P.hairMid, limb([x - 2.4, y - 25.2, 0.5], [x + 1.6, y - 27.2, 0.5])],
    [P.rim, both(lee(bun, 1), (_, v) => v > y - 27)],
  ]);
}

/** Koşunun ara boylarında elle basılmış yüz; `true`: basıldı. */
function runFace(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const f = RUN_FACE.find(([k]) => pad.k < k)?.[1];
  if (!f) return false;
  const [X, Y] = pad.to(x, y).map(Math.round),
    two = (rows: string[], [u, v]: Pt) =>
      pad.stamp(X + u, Y + v, rows, KEY).stamp(X - u - rows[0].length, Y + v, flip(rows), KEY);
  two(f.cheek, f.cheekAt);
  two(f.eye, f.eyeAt);
  two(f.brow, [f.browAt[0], f.browAt[1] + (o.brows === -1 ? 1 : 0)]);
  pad.stamp(X + f.noseAt[0], Y + f.noseAt[1], f.nose, KEY);
  pad.stamp(X + f.lipsAt[0], Y + f.lipsAt[1], f.lips, KEY);
  return true;
}

/**
 * Koşu planlarının yüzü: ölçüler kapaktan (çene ucuna göre, baş 22 birim); alçak yarı kapalı badem göz, düz kısa kaş.
 * Koşarken kararlı: kaşların iç ucu iner, dudak çizgisi düz. Çizgiler her boyda en az bir piksel.
 */
function bigFace(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const px = 1 / pad.k,
    big = pad.k > 2.4,
    mad = o.brows === -1 ? 1 : 0,
    skin = [P.skin, P.skinHi, P.skinSh];
  for (const s of [-1, 1]) {
    const A = (...p: Pt[]) => p.map(([u, v]): Pt => [x + s * u, y + v]),
      white = curve(...A([6.2, -8.9], [1.9, -8.6 + mad * 0.2], [2.5, -7.5], [4, -7], [5.6, -7.6])),
      ix = x + s * 4.05,
      iris = both(oval(ix, y - 8.2, 1.35, 1.35), white),
      t = Math.max(0.5, px);
    // kapak ve kapak kıvrımı
    if (big) {
      pad.spot(poly(...A([6.4, -9], [6, -10], [4, -10.4], [2, -9.9], [1.8, -8.8])), P.lid, skin);
      pad.spot(
        limb(...A([6, -10.1], [4, -10.5], [2, -10]).map(([u, v]): Joint => [u, v, 0.18])),
        '#bd7350',
        skin,
      );
    }
    pad.spot(white, '#fffaf0');
    pad.spot(iris, big ? '#6b3519' : '#5a2c15');
    if (big) {
      pad.spot(both(oval(ix, y - 7.6, 0.95, 0.65), white), '#a35c2e');
      pad.spot(both(oval(ix, y - 8.4, 0.78, 0.85), white), '#23110d');
      pad.spot(oval(ix - 0.62, y - 8.35, 0.34, 0.34), '#ffffff');
    }
    // kirpik çizgisi: düz ve kalın, dış uç hafif dışarı
    pad.spot(
      poly(
        ...A(
          [7, -9.3],
          [6.2, -9.6],
          [1.6, -9.1 + mad * 0.35],
          [1.6, -9.1 + mad * 0.35 + t],
          [6.2, -9.5 + t * 1.2],
        ),
      ),
      INK,
    );
    // kaş
    pad.spot(
      poly(
        ...A(
          [6.4, -12.2],
          [2, -11.7 + mad * 0.7],
          [1.8, -11.7 + mad * 0.7 + Math.max(0.6, px)],
          [6.4, -12.1 + Math.max(0.6, px)],
        ),
      ),
      '#1c1419',
    );
    // allık
    pad.spot(oval(x + s * 5.3, y - 4.9, 1.7, 0.85), P.blush, skin);
    if (big)
      for (const d of [0, 0.9])
        pad.spot(
          limb(...A([5.3 + d * s, -4.5], [5.7 + d * s, -5.3]).map(([u, v]): Joint => [u, v, 0.16])),
          '#d9626a',
        );
  }
  if (big) {
    pad.spot(poly([x - 0.35, y - 7.4], [x + 0.1, y - 5.2], [x - 0.5, y - 5.2]), P.skinHi, skin);
    pad.spot(poly([x + 0.4, y - 7.4], [x + 1.2, y - 5.2], [x + 0.4, y - 4.8]), P.skinSh, skin);
  } else pad.spot(limb([x + 0.4, y - 7, 0.4], [x + 0.6, y - 5.4, 0.4]), P.skinSh, skin);
  pad.spot(
    limb(
      [x - 0.9, y - 4.7, 0.24],
      [x - 0.4, y - 4.35, 0.3],
      [x + 0.4, y - 4.35, 0.3],
      [x + 0.9, y - 4.7, 0.24],
    ),
    big ? INK : '#8a4a34',
  );
  // dudak
  pad.spot(
    poly([x - 1.6, y - 2.6], [x - 0.6, y - 3.3], [x, y - 3.1], [x + 0.6, y - 3.3], [x + 1.6, y - 2.6]),
    '#b9505f',
    skin,
  );
  pad.spot(poly([x - 1.4, y - 2.5], [x + 1.4, y - 2.5], [x + 0.7, y - 1.7], [x - 0.7, y - 1.7]), '#d67783');
  pad.spot(
    poly(
      [x - 2, y - 2.7],
      [x + 2, y - 2.7],
      [x + 2, y - 2.7 + Math.max(0.36, px)],
      [x - 2, y - 2.7 + Math.max(0.36, px)],
    ),
    big ? INK : '#6d2733',
  );
  if (big) pad.spot(limb([x - 1, y - 1, 0.17], [x + 1, y - 1, 0.17]), P.skinSh, skin);
}

/** Gövdeden sonra: öne inen tutamlar, yüz, ortadan ayrık saç, kulaklık. */
export function headFront(pad: ParkPad, x: number, y: number, o: FaceOpt) {
  const A = (...p: Pt[]) => p.map(([u, v]): Pt => [x + u, y + v]),
    mir = (...p: Pt[]) => A(...p.map(([u, v]): Pt => [-u, v])),
    s = o.sw ?? 0;
  // öne inen iki ince tutam: şakaktan başlar, çeneyi sarar, ucu sivri göğse iner
  const l: Pt[] = [
      [-9, -6],
      [-9.2, 1],
      [-8, 7],
      [-7.8 + s * 0.5, 12],
      [-6.6 + s, 17.4],
      [-5.6 + s * 0.6, 11],
      [-5.8, 6],
      [-7.2, 0],
      [-7.4, -6],
    ],
    r: Pt[] = [
      [9, -6],
      [9.2, 1],
      [8, 7],
      [8 + s * 0.6, 12],
      [7.6 + s * 1.4, 18],
      [6 + s * 0.8, 11],
      [5.8, 6],
      [7.2, 0],
      [7.4, -6],
    ];
  if (o.flow) {
    // koşuda sol tutam yanağın yanından geriye kıvrılır; sağdaki arkaya savrulmuştur
    const d = Math.sin((o.phase ?? 0) * 1.7) * 1.4,
      m = poly(...A([-9, -6], [-9.3, 2], [-8.2, 8], [-4.6 + d, 13.4], [-6.4, 6], [-7, 0], [-7.3, -5]));
    pad.shape(m, P.hair, [[P.hairMid, poly(...A([-8.6, -4], [-8, -4], [-7.8, 4], [-6.6, 8], [-8, 5]))]]);
  } else {
    pad.shape(poly(...A(...l)), P.hair, [
      [P.hairMid, poly(...A([-8.6, -2], [-7.8, -2], [-6.8, 9], [-7.6, 7]))],
    ]);
    const rl = poly(...A(...r));
    pad.shape(rl, P.hair, [[P.rim, both(lee(rl, 1), (_, v) => v > y + 1)]]);
  }
  // yüz: kısa oval, elmacıkta en geniş, küçük yumuşak çene
  const small = pad.k <= 1.15;
  if (!small) {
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
    if (!runFace(pad, x, y, o)) bigFace(pad, x, y, o);
  }
  // ortadan ayrık saç; ara boylarda alın biraz alçak (kısa oval)
  const dip = small || pad.k > 2.4 ? 0 : 1.7;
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
      [4.8, -14.6 + dip],
      [2.2, -17.2 + dip],
    ];
  pad.shape(
    poly(
      ...A([0, -22], ...out, ...inn, [0, -18.8 + dip]),
      ...mir(...[...inn].reverse(), ...[...out].reverse()),
    ),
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
  if (small) {
    // 1× boy: yüz elle basılı harita, saçın üstüne (saç dibi de haritada)
    const [X, Y] = pad.to(x, y).map((q, i) => (i ? Math.round(q) : Math.floor(q))),
      e = EYES[o.eyes],
      [b, up] = BROW[o.brows],
      m = MOUTH[o.mouth];
    pad.stamp(X - 8, Y - 16, FACE, KEY);
    pad.stamp(X - 7, Y - 5, ['.pp', 'ppp'], KEY).stamp(X + 5, Y - 5, ['pp.', 'ppp'], KEY);
    pad.stamp(X - 7, Y - 9, gaze(e, o.look), KEY).stamp(X + 2, Y - 9, gaze(flip(e), o.look), KEY);
    pad.stamp(X - 7, Y - 11 + up, b, KEY).stamp(X + 2, Y - 11 + up - (o.brows === 3 ? 1 : 0), flip(b), KEY);
    pad.stamp(X, Y - 5, ['n'], KEY);
    pad.stamp(X - 2, Y - (m.length > 2 ? 4 : 3), m, KEY);
  }
  // kulaklık: ince bant, küçük yastık
  const arc = (a: number, r2: number): Joint => [x + Math.sin(a) * 10.4, y - 11.6 - Math.cos(a) * 11.6, r2],
    ring = (a0: number, a1: number, w: number) =>
      limb(...Array.from({ length: 11 }, (_, i) => arc(a0 + ((a1 - a0) * i) / 10, w)));
  pad.shape(ring(-1.5, 1.5, 0.95), P.pink, [
    [P.pinkSh, (u) => u > x + 0.4],
    [P.pinkHi, ring(-1.05, -0.35, 0.45)],
  ]);
  if (pad.k > 1.5)
    for (const q of [-1, 1])
      pad.shape(
        limb([x + q * 10.5, y - 14.6, 0.62], [x + q * 11, y - 10.8, 0.62]),
        q < 0 ? P.metal : P.metalSh,
      );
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
