import { DEEP, HOT, hsh, LIT, MAIN, Pad } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import { ERHAN_PAL as P } from './erhan-ink-figure';
import { lee, smooth, type InkFrame, type InkPad } from './pinar-ink';
import { erhanPose, type ErhanPose } from './stage-erhan';
import { ink, limb, loc, soft, type Loc } from './stage-mehmet';
import { dress, move, type Fx } from './stage-move-kit';

/**
 * Erhan'ın imza hareketi (karakter seçimi): hava bir an durur (saçı iner), radarı kaldırır, tarama parlar, bora sağdan
 * patlar: saç, kapüşon, ipler ve mont eteği sola savrulur, yaprak ve kâğıt uçar; diner, o aynı rahatlıkta. Malzeme
 * silahınınki (`brush-table.ts lodos`: rampa, yapraklar). Poz = `ErhanPose`; bir el bütün hareket boyunca cepte.
 */
const { ramp, accent: LEAF = ramp } = BRUSH.lodos!,
  /** ortası figürün belinde, bütün tuvali kapsar */
  AT: Pt = [150, 230];

// ---------- rüzgâr kurdelesi
interface Gust {
  /** tuval pikseli; ilk nokta kuyruk (sağda), son nokta baş */
  path: Pt[];
  w: number;
  /** başta içe kıvrılan sarmalın yarıçapı; işaret dönüş yönü */
  curl?: number;
  /** çizilen pay: kuyruk 0 … baş 1 */
  from?: number;
  /** kopukluk 0…1 */
  tear?: number;
  hot?: boolean;
  thin?: boolean;
  seed: number;
}
/** açık yol: yumuşak, eşit aralıklı (0,6 px) */
const course = (p: Pt[]): Pt[] => {
  const q = smooth([p[0], ...p, p[p.length - 1]], 60).slice(60, 60 * p.length + 1),
    o: Pt[] = [q[0]];
  for (const [x, y] of q)
    for (;;) {
      const [a, b] = o[o.length - 1],
        d = Math.hypot(x - a, y - b);
      if (d < 0.6) break;
      o.push([a + ((x - a) * 0.6) / d, b + ((y - b) * 0.6) / d]);
    }
  return o;
};
function gust(p: Pad, { path, w, curl = 0, from = 0, tear = 0, hot, thin, seed }: Gust) {
  const P0 = course(path),
    e = P0[P0.length - 1],
    d = P0[P0.length - 4],
    a0 = Math.atan2(e[1] - d[1], e[0] - d[0]),
    s = Math.sign(curl),
    R = Math.abs(curl);
  // uçta sarmal: yolun devamı, içe doğru küçülür
  if (R)
    for (let a = 0, [x, y] = e; a < 5.2; a += 0.6 / Math.max(2, R * (1 - a * 0.13))) {
      x += Math.cos(a0 + s * a) * 0.6;
      y += Math.sin(a0 + s * a) * 0.6;
      P0.push([x, y]);
    }
  const n = P0.length;
  for (const dark of [true, false])
    for (let i = Math.floor(from * n); i < n - 1; i++) {
      const t = (i / n - from) / (1 - from);
      if (tear && hsh(seed, Math.floor(i / 14)) < tear * (1.2 - t)) continue;
      const [ax, ay] = P0[Math.max(0, i - 1)],
        [bx, by] = P0[i + 1],
        L = Math.hypot(bx - ax, by - ay) || 1,
        nx = -(by - ay) / L,
        ny = (bx - ax) / L,
        h = Math.max(0.5, (w / 2) * Math.min(1, 0.12 + t * 1.6) * Math.min(1, 0.3 + (1 - t) * 2.6)),
        put = (q: number, c: number) => p.set(P0[i][0] - AT[0] + nx * q, P0[i][1] - AT[1] + ny * q, c);
      if (dark) {
        if (w > 1.5) for (const q of [h + 0.6, h + 1.3]) put(q * (ny > 0 ? 1 : -1), DEEP);
      } else
        for (let q = -h; q <= h; q += 0.5) {
          const v = q / h;
          put(
            q,
            thin
              ? MAIN
              : hot
                ? Math.abs(v) < 0.7
                  ? HOT
                  : LIT
                : v * ny < -0.25
                  ? LIT
                  : v * ny < 0.35
                    ? HOT
                    : MAIN,
          );
        }
    }
}
const wind = (...g: Gust[]): Fx => {
    const p = new Pad(232);
    for (const q of g) gust(p, q);
    return { p, at: AT, ramp };
  },
  /** radardan yukarı ve sola açılan ışınlar (sağı ekranın kıyısı); `gap` içi boşalır, `ping` tarama halkaları */
  scan = (x: number, y: number, k: number, gap: number, ...ping: [r: number, c: number][]): Fx => {
    const p = new Pad(96);
    [-3.02, -2.72, -2.46, -2.2, -1.94, -1.7, -1.45, -1.18].forEach((a, i) => {
      const L = k * [0.8, 0.62, 0.92, 0.7, 1, 0.74, 0.96, 0.6][i],
        c = Math.cos(a),
        s = Math.sin(a);
      p.fill((u, v) => {
        const r = u * c + v * s;
        if (r < L * gap || r > L) return 0;
        const q = Math.abs(v * c - u * s) / ((i % 2 ? 4 : 6.4) * (1 - r / L) + 0.5);
        return q > 1 ? 0 : q < 0.6 && !gap ? HOT : gap ? MAIN : LIT;
      });
    });
    for (const [r, c] of ping)
      p.fill((u, v) => {
        const a = Math.atan2(v, u);
        return a < -1.1 && Math.abs(Math.hypot(u, v) - r) < 1.1 - 0.5 * Math.abs(a + 2.1) ? c : 0;
      });
    return { p, at: [x, y], ramp };
  };

// ---------- uçan parçalar (tuval pikseli; `InkPad` çizer, figürle aynı kontur)
const at = (x: number, y: number, a: number, s: 1 | -1 = 1): Loc => ({ o: [x - 146, y - 5], a, s });
/** kuru yaprak: sivri uç, sap, tek damar; `k` boy, `s` −1 arka yüz */
function leaf(pad: InkPad, x: number, y: number, a: number, k = 1, s: 1 | -1 = 1) {
  const f = at(x, y, a, s),
    m = loc(
      f,
      soft([-9 * k, 0], [-4 * k, -5 * k], [3 * k, -5.4 * k], [11 * k, 1], [3 * k, 4.4 * k], [-4 * k, 4 * k]),
    );
  ink(pad, loc(f, limb(0.9, [-14 * k, 2], [-7 * k, 0])), LEAF[2], [], 1);
  ink(
    pad,
    m,
    LEAF[1],
    [
      [LEAF[0], loc(f, (_, v) => v * s < -0.6)],
      [LEAF[2], loc(f, limb(0.6, [-8 * k, 0], [8 * k, 0.4]))],
    ],
    1,
  );
}
/** A4: ortasından bükülür, gri satır izleri; `b` büküm */
function sheet(pad: InkPad, x: number, y: number, a: number, b = 3, k = 1) {
  const f = at(x, y, a),
    m = loc(
      f,
      soft(
        [-9 * k, -12 * k],
        [-8.6 * k, -12.4 * k],
        [0, -12 * k + b],
        [8.6 * k, -13 * k],
        [9 * k, -12.6 * k],
        [9 * k + b, 0],
        [9 * k, 11 * k],
        [8.6 * k, 11.4 * k],
        [0, 12 * k + b],
        [-8.6 * k, 12.4 * k],
        [-9 * k, 12 * k],
        [-9 * k + b, 0],
      ),
    );
  ink(pad, m, P.paper, [
    [P.paperSh, lee(m, 4, 1)],
    ...[-7, -3, 1, 5].map(
      (v, i) =>
        [P.line, loc(f, limb(0.6, [-5 + b * 0.6, v], [(i % 2 ? 1 : 5) + b * 0.6, v]))] as [
          string,
          ReturnType<typeof loc>,
        ],
    ),
  ]);
}

/** Pozlar (sıra: iki hazırlık, vuruş, iki savrulma, iki oturma) */
export const POSES: ErhanPose[] = [
  // 0 rüzgâr kesilir: saç iner, gözü ekranda
  {
    dip: 2,
    lean: 2,
    wind: 0,
    wave: 3,
    look: 5,
    sweep: 1,
    brow: [
      ['low', 0],
      ['up', -3],
    ],
    mouth: 'flat',
    held: { o: [80, 163], elbow: [88, 246] },
  },
  // 1 radarı kaldırır, göğe bakar: halka kırmızı
  {
    dip: -1,
    lean: 4,
    wind: -0.3,
    wave: 1,
    look: 4,
    lift: 1,
    eyes: 'wide',
    sweep: 2,
    gust: 0.2,
    brow: [
      ['up', -4],
      ['up', -4],
    ],
    mouth: 'flat',
    held: { o: [80, 98], elbow: [97, 238] },
  },
  // 2 VURUŞ: ekran parlar, bora sağdan girer
  {
    dip: -2,
    lean: 10,
    wind: -1.3,
    wave: 2,
    look: 4,
    eyes: 'keen',
    gust: 0.2,
    blow: 0.75,
    sweep: 2,
    brow: [
      ['low', 0],
      ['low', 0],
    ],
    held: { o: [76, 92], elbow: [96, 236], lit: true },
    over(pad) {
      leaf(pad, 226, 214, 2.7, 1.1);
      sheet(pad, 196, 330, 0.5, -3);
      leaf(pad, 238, 366, 3.5);
    },
  },
  // 3 tam bora: her şey sola
  {
    dip: -1,
    lean: 12,
    wind: -1.35,
    wave: 4,
    look: 3,
    eyes: 'keen',
    gust: 1,
    blow: 1,
    sweep: 3,
    held: { o: [75, 94], elbow: [96, 237], lit: true },
    over(pad) {
      leaf(pad, 128, 186, 3.4, 1.1, -1);
      sheet(pad, 92, 358, -0.7, 3);
      leaf(pad, 170, 398, 2.5);
      leaf(pad, 78, 152, 3, 0.9);
      sheet(pad, 206, 292, 1.1, -3, 0.8);
    },
  },
  // 4 bora geçer, gözü kapalı tadını çıkarır
  {
    dip: 1,
    lean: 4,
    wind: -1.1,
    wave: 6,
    look: 2,
    eyes: 'shut',
    gust: 0.3,
    blow: 0.55,
    sweep: 4,
    held: { o: [82, 116], elbow: [96, 243] },
    over(pad) {
      sheet(pad, 66, 396, -1.7, 4);
      leaf(pad, 74, 216, 2.2, 1.1);
      leaf(pad, 110, 440, 3.7, 1, -1);
      sheet(pad, 118, 326, 0.3, -4, 0.8);
    },
  },
  // 5 diner: saç bir an düşer, son yaprak önünden iner
  {
    dip: 3,
    lean: -2,
    wind: -0.45,
    wave: 7,
    gust: 0.9,
    sweep: 0,
    held: { o: [81, 164], elbow: [88, 246] },
    over(pad) {
      leaf(pad, 92, 396, 1.2, 1.05);
      sheet(pad, 66, 486, 1.35, 3, 0.8);
    },
  },
  // 6 neredeyse poz
  { dip: 1, wind: -0.8, wave: 0.6, gust: 0.3, sweep: 0 },
];
/** kurdele: en, tohum, seçenekler, yol (x, y, x, y … tuval pikseli) */
const g = (w: number, seed: number, o: Partial<Gust>, ...q: number[]): Gust => ({
  ...o,
  w,
  seed,
  path: Array.from({ length: q.length / 2 }, (_, i): Pt => [q[i * 2], q[i * 2 + 1]]),
});
/** [arka, ön] */
const FX: Record<number, () => [Fx[], Fx[]?]> = {
  1: () => [[scan(226, 102, 58, 0.7, [48, MAIN])]],
  2: () => [
    [scan(232, 98, 92, 0, [58, HOT]), wind(g(9, 5, { hot: true }, 259, 440, 220, 420, 160, 434, 112, 418))],
    [
      wind(
        g(22, 1, { hot: true }, 259, 232, 226, 268, 176, 292, 108, 282),
        g(5, 2, { hot: true }, 259, 214, 214, 246, 150, 264),
        g(4, 6, { hot: true }, 258, 272, 214, 306, 140, 318),
      ),
    ],
  ],
  3: () => [
    [
      wind(
        g(14, 3, { curl: -17, from: 0.06 }, 258, 22, 206, 44, 150, 30, 84, 70),
        g(10, 5, { curl: 14, from: 0.1 }, 259, 446, 206, 420, 146, 440, 84, 418),
      ),
    ],
    [
      wind(
        g(21, 1, { curl: 21, from: 0.05 }, 256, 250, 204, 292, 146, 300, 82, 262),
        g(6, 2, { from: 0.16 }, 250, 230, 204, 266, 150, 276, 92, 242),
        g(6, 7, { curl: -11, from: 0.1 }, 256, 286, 196, 322, 132, 328, 76, 310),
      ),
    ],
  ],
  4: () => [
    [wind(g(9, 3, { curl: -15, from: 0.5, tear: 0.3 }, 258, 22, 206, 38, 146, 24, 78, 80))],
    [
      wind(
        g(13, 1, { curl: 19, from: 0.36, tear: 0.25 }, 254, 252, 200, 292, 140, 300, 76, 256),
        g(5, 7, { curl: -10, from: 0.45, tear: 0.25 }, 256, 286, 196, 324, 130, 332, 72, 316),
      ),
    ],
  ],
  5: () => [[], [wind(g(5, 9, { curl: 9, from: 0.1, tear: 0.1 }, 158, 424, 120, 408, 96, 424, 76, 414))]],
};
export const erhanMove = (i: number): InkFrame => {
  const f = erhanPose(POSES[i]);
  return FX[i] ? dress(f, ...FX[i]()) : f;
};
export const ERHAN_MOVE = move(
  ['wind', 130, () => erhanMove(0)],
  ['wind', 170, () => erhanMove(1)],
  ['hit', 50, () => erhanMove(2)],
  ['swing', 90, () => erhanMove(3)],
  ['swing', 130, () => erhanMove(4)],
  ['settle', 160, () => erhanMove(5)],
  ['settle', 200, () => erhanMove(6)],
);
