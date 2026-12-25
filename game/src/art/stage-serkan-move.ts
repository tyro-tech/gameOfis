import { HOT, LIT, MAIN, Pad, type Bristle } from './brush-fx';
import { drawCard } from './brush-forms';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame } from './pinar-ink';
import { CANVAS } from './stage-kit';
import type { Fig } from './stage-mahmut';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';
import { serkanStance, type SerkanStance } from './stage-serkan';

/**
 * Serkan'ın imza hareketi (karakter seçimi): kart iki parmağının arasında döner, arkası altın çıkar, bize uzatır; el
 * deste olur, altın yelpaze tam açılır, kapanır, göz kırpar, eldeki yine tek beyaz kart. Öbür el cepten hiç çıkmaz.
 * Malzeme silahının evriminin yaldızı (`brush-table.ts altinkv`). Koordinat: u = eksene göre px, y = tuval satırı.
 */
const { ramp } = BRUSH.altinkv!,
  AX = CANVAS.at[0],
  PI = Math.PI,
  /** `at` noktasına (u, y) yerel ortalı efekt */
  fx = (at: Pt, r: number, draw: (p: Pad) => void): Fx => {
    const p = new Pad(r);
    draw(p);
    return { p, at: [AX + at[0], at[1]], ramp };
  },
  FOIL: Bristle = { seed: 7, tail: 0.6, dry: 0.4, wear: 0, heat: 0.1, core: 0.34 },
  /** dört kollu pırıltı: uzun ince haç */
  glint = (p: Pad, x: number, y: number, r: number) => {
    for (let i = -r; i <= r; i++) {
      const c = Math.abs(i) < r * 0.45 ? HOT : Math.abs(i) < r * 0.75 ? LIT : MAIN;
      p.set(x + i, y, c);
      p.set(x, y + i, c);
    }
    if (r > 4)
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        p.set(x + a, y + b, LIT);
  },
  /** havada altın kartlar: [u, y, dönüş, boy, en] (en azaldıkça yan döner) */
  cards = (...q: [number, number, number, number, number][]): Fx =>
    fx([0, 160], 150, (p) => {
      for (const [x, y, a, L, W] of q) drawCard(p, x, y - 160, a, L, W, W < 9);
    }),
  sparks = (...q: [number, number, number][]): Fx =>
    fx([0, 160], 150, (p) => {
      for (const [x, y, r] of q) glint(p, x, y - 160, r);
    });

/** kartın ardında patlayan yaldız: dışarı kısa, kalın fırça darbeleri */
const burst = (at: Pt, r0: number, r1: number, n: number, b: Partial<Bristle> = {}): Fx =>
    fx(at, r1 + 4, (p) => {
      for (let i = 0; i < n; i++) {
        const a = 0.25 + (i * 2 * PI) / n,
          // telefonda ekranın sağ kenarı u ≈ 118: o yöne giden darbe kısa
          L = Math.min(
            r1 * (0.72 + 0.28 * (((i * 7) % 5) / 4)),
            Math.cos(a) > 0.1 ? (110 - at[0]) / Math.cos(a) : 999,
          );
        if (L < r0 + 6) continue;
        trail(
          p,
          [
            [Math.cos(a) * L, Math.sin(a) * L],
            [Math.cos(a) * r0, Math.sin(a) * r0],
          ],
          i % 2 ? 15 : 22,
          { ...FOIL, tail: 0.35, dry: 0.3, seed: 30 + i, ...b },
        );
      }
    }),
  /** kartın yolu: sol göğüsten belin önünden dolanıp sağ üste */
  PATH: Pt[] = [[-52, 132], ...orbit([13, 156], 74, 76, PI * 1.02, 0.1, { n: 40 }), [90, 138], [92, 116]],
  /** izin arkadan dolanan devamı: sağdan sola, omuz hizasında */
  BACK = orbit([12, 200], 96, 50, 0.3, -PI * 0.98, { rot: 0.16 }),
  from = (P: Pt[], [x0, y0]: Pt) => P.map(([x, y]): Pt => [x - x0, y - y0]),
  MID: Pt = [10, 170];
/** gövdenin önünde, kolun arkasında kalan iz; siluetin dışına da aynısı (`dress`) */
const TRAILS: Record<number, () => Fx> = {
    2: () =>
      fx(MID, 124, (p) => trail(p, from(PATH, MID), 50, { ...FOIL, tail: 0.45, dry: 0.12, heat: 0.2 })),
    3: () =>
      fx(MID, 124, (p) =>
        trail(p, from(PATH.slice(6, 40), MID), 38, { ...FOIL, tail: 0.5, dry: 0.45, wear: 0.36 }, true),
      ),
  },
  kept: Record<number, Fx> = {},
  sweep = (i: number) => (kept[i] ??= TRAILS[i]()),
  under = (i: number) => (g: Fig) => lay(g.pad, sweep(i)),
  round = (w: number, b: Partial<Bristle>): Fx =>
    fx(MID, 124, (p) => trail(p, from(BACK, MID), w, { ...FOIL, ...b }, true));

export const POSES: SerkanStance[] = [
  {
    dip: 1,
    lean: -4,
    hair: 3,
    face: { look: -1, mouth: 'smirk' },
    hand: { f: { o: [62, 194], a: -0.16 }, elbow: [82, 250], turn: { roll: 0.3, face: 0.62 } },
  },
  {
    dip: 4,
    lean: -10,
    head: [2, 1],
    hair: 9,
    flare: -3,
    face: {
      look: 3,
      mouth: 'smirk',
      brow: [
        ['mad', 1],
        ['mad', 1],
      ],
    },
    hand: { f: { o: [-12, 198], a: -0.6 }, elbow: [46, 242], turn: { roll: 0.5, face: 0.2, gold: true } },
  },
  {
    dip: 1,
    lean: 9,
    hair: -15,
    flare: -14,
    face: {
      look: 2,
      mouth: 'grin',
      brow: [
        ['mad', 1],
        ['up', -4],
      ],
    },
    under: under(2),
    hand: { f: { o: [45, 198], a: 0.18 }, elbow: [84, 238], k: 1.55, turn: { gold: true } },
  },
  {
    dip: 1,
    lean: 10,
    hair: -11,
    flare: -20,
    face: {
      look: 1,
      flash: true,
      mouth: 'grin',
      brow: [
        ['mad', 1],
        ['up', -4],
      ],
    },
    under: under(3),
    hand: { f: { o: [40, 204], a: 0.04 }, elbow: [88, 238], k: 1.3, fan: [1.9, 0.95] },
  },
  {
    lean: 7,
    hair: 5,
    flare: 6,
    face: { look: 1, flash: true, mouth: 'grin' },
    hand: { f: { o: [39, 204], a: 0 }, elbow: [88, 242], k: 1.26, fan: [2.45, 1.05] },
  },
  {
    dip: 2,
    lean: 2,
    hair: 6,
    flare: 9,
    face: { wink: true, mouth: 'grin' },
    hand: { f: { o: [68, 190], a: 0.12 }, elbow: [84, 248], k: 1.1, fan: [0.5, 0.85] },
  },
  {
    dip: 1,
    lean: -1,
    hair: -2,
    hand: { f: { o: [75, 174], a: 0.16 }, elbow: [81, 246], turn: { roll: -0.08, face: 0.94 } },
  },
];
/** arkada ve önde: vuruşta dolu yıldız, yelpazede ışın uçları, havalanan kartlar, sonda kartın köşesinde tek pırıltı */
const GLOW: Record<number, () => [back: Fx[], front?: Fx[]]> = {
  1: () => [[], [sparks([-40, 136, 6])]],
  2: () => [[burst([73, 116], 8, 70, 15, { heat: 0.25 }), sweep(2)], [sparks([106, 92, 7])]],
  3: () => [
    [
      round(30, { tail: 0.4, dry: 0.3, heat: 0.05 }),
      burst([50, 180], 62, 96, 15, { wear: 0.25, dry: 0.5 }),
      sweep(3),
      cards([-62, 116, -0.5, 20, 12], [96, 72, 0.9, 18, 7]),
    ],
    [sparks([-4, 148, 5], [98, 130, 7])],
  ],
  4: () => [
    [
      round(24, { tail: 0.75, dry: 0.7, wear: 0.5, heat: -0.1 }),
      cards([-76, 92, -1.1, 20, 6], [-58, 58, 0.4, 18, 11], [70, 48, -0.6, 18, 11], [106, 84, 1.3, 20, 6]),
      sparks([-84, 124, 4], [50, 72, 4], [88, 24, 3]),
    ],
    [sparks([-6, 158, 6], [60, 128, 7], [104, 150, 4])],
  ],
  5: () => [
    [cards([-80, 128, 0.7, 16, 10], [104, 116, -0.4, 16, 4]), sparks([-66, 84, 3], [78, 66, 3])],
    [sparks([92, 134, 6])],
  ],
  6: () => [[], [sparks([100, 108, 7])]],
};
export const serkanMove = (i: number): InkFrame => {
  const f = serkanStance(POSES[i]);
  return GLOW[i] ? dress(f, ...GLOW[i]()) : f;
};
export const SERKAN_MOVE = move(
  ['wind', 110, () => serkanMove(0)],
  ['wind', 170, () => serkanMove(1)],
  ['hit', 50, () => serkanMove(2)],
  ['swing', 100, () => serkanMove(3)],
  ['swing', 150, () => serkanMove(4)],
  ['settle', 170, () => serkanMove(5)],
  ['settle', 200, () => serkanMove(6)],
);
