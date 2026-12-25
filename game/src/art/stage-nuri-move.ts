import { petal, satin } from './brush-desk';
import { HOT, LIT, Pad, type Ramp } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import { NURI_INK_PAL as P } from './nuri-ink-figure';
import type { InkFrame, InkPad } from './pinar-ink';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';
import { nuriStand, type NuriPose } from './stage-nuri';

/**
 * Nuri'nin imza hareketi (karakter seçimi): gülü koklar, parmaklarında çevirir, bize uzatır; saten kurdele belinden tek
 * tur döner, yapraklar süzülür, göz kırpar. Öbür eli bütün hareket boyunca göğsünde: kendine de hayran. Malzeme
 * silahınınki (`brush-table.ts gul`); yapraklar elindeki gülün rengidir. Poz = `NuriPose`.
 */
const { ramp } = BRUSH.gul!,
  RED: Ramp = ['#ffd3d2', P.roseHi, P.rose, P.roseSh, '#3d0a17'],
  UP = -Math.PI / 2,
  PI = Math.PI,
  /** kurdelenin ortası: kalçanın hemen üstü (tuval pikseli) */
  AT: Pt = [150, 268];

/** saten: yol boyunca `from`–`to` payı; `W` en, `hot` vuruş anı */
const silk = (path: Pt[], W: number, ph: number, { hot = false, from = 0, to = 1, turns = 1.6 } = {}): Fx => {
  const p = new Pad(150),
    n = path.length - 1,
    at = (u: number): [number, number] => {
      const q = Math.max(0, Math.min(n - 1e-6, u * n)),
        i = Math.floor(q),
        [ax, ay] = path[i],
        [bx, by] = path[i + 1];
      // uçta yön kaybolmasın: yolun dışı son parçanın uzantısı
      const f = u * n - i;
      return [ax + (bx - ax) * f - AT[0], ay + (by - ay) * f - AT[1]];
    };
  satin(p, at, W, turns, ph, { from, to, hot, n: 900 });
  return { p, at: AT, ramp };
};
/** kalçanın çevresinde yatık halka; açı: π sol, π/2 ön, 0 sağ, −π/2 arka */
const lap = (a0: number, a1: number, rise = 0, k = 1) =>
  orbit([150, 280], 94 * k, 34 * k, a0, a1, { rot: -0.1, rise, n: 90 });
/** yapraklar: [x, y, yön, boy] tuval pikseli */
const petals = (...q: [number, number, number, number][]): Fx => {
  const p = new Pad(292);
  q.forEach(([x, y, a, L], i) =>
    petal(p, x - 146, y - 292, a, L * 1.25, L * 1.25 * (i % 3 === 1 ? 0.26 : 0.4), false, i % 4 === 3),
  );
  return { p, at: [146, 292], ramp: RED };
};
/** gülün ardından açılan geniş ışınlar; yüze giden yön boş */
const burst = (): Fx => {
  const p = new Pad(84);
  [
    [1.05, 46],
    [1.5, 60],
    [1.95, 50],
    [2.35, 70],
    [2.75, 56],
    [3.12, 78],
    [3.5, 58],
    [3.86, 80],
    [4.22, 56],
    [4.55, 62],
  ].forEach(([a, L], i) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    p.fill((x, y) => {
      const r = x * c + y * s;
      if (r < 0 || r > L) return 0;
      const q = Math.abs(y * c - x * s) / ((i % 2 ? 7 : 5) * (1 - r / L) + 0.4);
      return q > 1 ? 0 : q < 0.62 ? HOT : LIT;
    });
  });
  return { p, at: [116, 126], ramp };
};
/** gülün parmaklarda çizdiği yay */
const twirl = (): Fx => {
  const p = new Pad(70);
  trail(
    p,
    orbit([0, 0], 50, 50, -PI * 0.98, 0.2),
    13,
    { seed: 6, tail: 0.6, dry: 0.4, wear: 0, heat: 0.15, core: 0.4 },
    true,
  );
  return { p, at: [80, 162], ramp };
};
const kept: Record<string, Fx> = {},
  once = (k: string, f: () => Fx) => (kept[k] ??= f()),
  /** gövdenin önüne; aynı efekt boş yerde `dress` arkasıyla sürer */
  over =
    (k: string, f: () => Fx) =>
    (pad: InkPad): void =>
      lay(pad, once(k, f));
/** Pozlar (sıra: iki hazırlık, vuruş, iki savrulma, iki oturma) */
export const POSES: NuriPose[] = [
  // 0 gülü koklar
  {
    dip: 1,
    lean: -2,
    nod: [-2, 1],
    eyes: ['shut', 'shut'],
    brow: [3, 7],
    grip: { f: { o: [-46, 180], a: UP + 0.06 }, e: [-82, 239], at: [-29, 96] },
  },
  // 1 parmaklarında çevirir: sap işaret parmağının üstünden döner
  {
    dip: 3,
    lean: -9,
    look: -3,
    brow: [4, 9],
    grip: { f: { o: [-66, 186], a: UP - 0.1 }, e: [-84, 242], spin: 1.95 },
    under: over('twirl', twirl),
  },
  // 2 VURUŞ: bize uzatır
  {
    dip: -1,
    lean: 9,
    eyes: ['charm', 'charm'],
    brow: [4, 9],
    mouth: 'grin',
    flare: 7,
    grip: { f: { o: [-51, 206], a: UP + 0.3 }, e: [-84, 241], at: [-38, 120], k: 1.42 },
    under: over('burst', burst),
  },
  // 3 kurdele bir tur
  {
    lean: 10,
    eyes: ['charm', 'charm'],
    brow: [4, 9],
    mouth: 'grin',
    flare: 10,
    grip: { f: { o: [-51, 207], a: UP + 0.28 }, e: [-84, 241], at: [-40, 121], k: 1.45 },
  },
  // 4 göz kırpar
  {
    dip: 1,
    lean: 3,
    eyes: ['charm', 'shut'],
    brow: [4, 3],
    mouth: 'grin',
    flare: 4,
    grip: { f: { o: [-57, 192], a: UP + 0.08 }, e: [-82, 240], at: [-56, 100], k: 1.15 },
  },
  // 5 el yerine döner
  { dip: 2, lean: -2, eyes: ['charm', 'shut'], brow: [3, 3], tilt: 4 },
  // 6 neredeyse poz
  { dip: 1, tilt: 2 },
];
/** [arka, ön] */
const FX: Record<number, () => [Fx[], Fx[]?]> = {
  1: () => [[once('twirl', twirl)]],
  2: () => [
    [once('burst', burst)],
    [
      silk(lap(PI * 1.02, 0.02), 34, -0.5, { hot: true, turns: 0.9 }),
      petals(
        [76, 92, 3.6, 17],
        [96, 62, 4.3, 15],
        [160, 172, 0.5, 16],
        [66, 150, 2.8, 14],
        [178, 206, 0.9, 15],
      ),
    ],
  ],
  3: () => [
    [silk(lap(0.1, -PI * 0.98, 30), 26, 1.1, { turns: 1.1 })],
    [
      silk(lap(PI, -0.02), 34, 1, { turns: 1.3 }),
      petals(
        [58, 104, 3.2, 18],
        [84, 40, 4.6, 16],
        [196, 158, -0.4, 17],
        [62, 196, 2.2, 16],
        [224, 232, 0.6, 17],
        [174, 352, 1.4, 16],
        [96, 340, 2.4, 15],
        [238, 120, -0.9, 14],
      ),
    ],
  ],
  4: () => [
    [silk(lap(0.1, -PI * 0.98, 34), 19, 2, { from: 0.42, turns: 1.4 })],
    [
      silk(lap(PI * 1.02, PI * 0.42, -34), 18, 2.6, { turns: 0.7 }),
      petals(
        [56, 176, 2.6, 17],
        [64, 262, 1.9, 16],
        [208, 226, 0.4, 17],
        [234, 318, 1.2, 16],
        [168, 420, 1.8, 15],
        [92, 408, 2.7, 15],
        [240, 186, -0.2, 14],
      ),
    ],
  ],
  5: () => [
    [],
    [
      petals(
        [58, 288, 2.1, 15],
        [222, 318, 0.9, 16],
        [240, 420, 1.6, 14],
        [104, 468, 2.9, 14],
        [196, 478, 0.3, 13],
      ),
    ],
  ],
  6: () => [[], [petals([216, 424, 0.4, 13], [70, 432, 2.4, 12])]],
};
export const nuriMove = (i: number): InkFrame => {
  const f = nuriStand(POSES[i]);
  return FX[i] ? dress(f, ...FX[i]()) : f;
};
export const NURI_MOVE = move(
  ['wind', 120, () => nuriMove(0)],
  ['wind', 160, () => nuriMove(1)],
  ['hit', 50, () => nuriMove(2)],
  ['swing', 90, () => nuriMove(3)],
  ['swing', 130, () => nuriMove(4)],
  ['settle', 150, () => nuriMove(5)],
  ['settle', 200, () => nuriMove(6)],
);
