import { DEEP, HOT, INK, LIT, MAIN, Pad, star, type Ramp } from './brush-fx';
import { course, fat } from './brush-line';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame, InkPad } from './pinar-ink';
import { huseyinPose, type HuseyinPose } from './stage-huseyin';
import { dress, lay, move, type Fx } from './stage-move-kit';

/**
 * Hüseyin'in imza hareketi (karakter seçimi): telefonuna bakar, başparmağı tuşta; telefonu kaldırıp gönderir. Mavi mesaj
 * şimşeği telefondan çıkar, biri başının arkasından, biri göğsünün önünden zikzak iner, çatallanır; her ucunda bir zarf.
 * Ajanda elinden ayrılmaz. Malzeme silahınınki (`brush-table.ts grup`).
 */
const { ramp } = BRUSH.grup!,
  /** açık takımın üstünde de okunsun: aynı rampanın doygun ucu */
  BLUE: Ramp = [ramp[0], '#86d2ff', '#2584f4', ramp[3], ramp[4]],
  /** efekt tuvalinin ortası; noktalar tuval pikselinde yazılır */
  MIDDLE: Pt = [150, 190],
  local = (p: Pt[]): Pt[] => p.map(([x, y]) => [x - MIDDLE[0], y - MIDDLE[1]]);
/** köşe köşe şimşek: her parça silahın hattıyla (`course`) kırılır */
const jag = (P: Pt[], amp: number, seed: number, tick: number): Pt[] => {
  const q = local(P);
  return q.slice(1).flatMap((b, i) => {
    const a = q[i];
    return course(b[0] - a[0], b[1] - a[1], amp, seed + i * 5, tick).map(([x, y]): Pt => [
      x + a[0],
      y + a[1],
    ]);
  });
};
interface Branch {
  to: Pt[];
  w: number;
}
/** `k` 0 patlama (beyaz çekirdek, geniş hale) · 1 gövde (koyu kontur) · 2 kopuk ince tel · 3 son kırıntı */
type Stage = 0 | 1 | 2 | 3;
const LAYERS: [grow: number, color: number, keep: number][][] = [
  [
    [7, INK, 1],
    [5, MAIN, 1],
    [1, LIT, 1],
    [-1, HOT, 1],
  ],
  [
    [5, INK, 1],
    [3, MAIN, 1],
    [-1, LIT, 1],
    [-3, HOT, 0.8],
  ],
  [
    [1, INK, 0.62],
    [-1, MAIN, 0.62],
    [-4, LIT, 0.5],
  ],
  [
    [-1, INK, 0.2],
    [-3, MAIN, 0.2],
  ],
];
function zap(p: Pad, list: Branch[], k: Stage, seed: number) {
  const L = list.map(({ to, w }, i) => ({
    w,
    a: jag(to, 6.5, seed + i * 31, k),
    b: jag(to, 12, seed + 7 + i * 31, k),
  }));
  if (k < 2)
    for (const { b } of L) {
      fat(p, b, 3, DEEP, 0.55, seed + 3 + k);
      fat(p, b, 1, LIT, 0.5, seed + 3 + k);
    }
  // kütle önce bütün kollarda, çekirdek sonra: çatal gövdeye çizgisiz bağlanır; uca doğru incelir
  for (const [d, c, keep] of LAYERS[k])
    for (const { a, w } of L)
      a.slice(1).forEach((q, i) => {
        const t = i / (a.length - 1);
        fat(
          p,
          [a[i], q],
          Math.max(c === INK ? 3 : 1, (w + d) * (1.1 - 0.55 * t)),
          c,
          keep,
          seed + 11 + i * 3,
        );
      });
}
/** başın arkasından geçen kol ve göğsün önünden inen zikzak */
const BACK: Branch[] = [
    {
      w: 5,
      to: [
        [222, 50],
        [196, 19],
        [142, 15],
        [96, 31],
        [66, 74],
      ],
    },
    {
      w: 3,
      to: [
        [96, 31],
        [62, 25],
      ],
    },
    {
      w: 3,
      to: [
        [226, 46],
        [250, 18],
      ],
    },
  ],
  FRONT: Branch[] = [
    {
      w: 7,
      to: [
        [208, 96],
        [120, 176],
        [172, 204],
        [112, 318],
      ],
    },
    {
      w: 4,
      to: [
        [120, 176],
        [66, 152],
      ],
    },
    {
      w: 4,
      to: [
        [172, 204],
        [226, 268],
      ],
    },
  ],
  /** zarfların durduğu uçlar */
  ENDS: Pt[] = [
    [66, 80],
    [110, 322],
    [64, 152],
    [232, 270],
  ];
const bolt = (list: Branch[], k: Stage, seed: number): Fx => {
  const p = new Pad(200);
  zap(p, list, k, seed);
  return { p, at: MIDDLE, ramp: BLUE };
};
const STAGES: Record<number, Stage> = { 2: 0, 3: 1, 4: 2, 5: 3 };
const kept: Record<string, Fx> = {},
  back = (i: number) => (kept[`b${i}`] ??= bolt(BACK, STAGES[i], 21)),
  front = (i: number) => (kept[`f${i}`] ??= bolt(FRONT, STAGES[i], 47));
const ENVELOPE = [
    'iiiiiiiiiiiiiiiiiii',
    'ihdhhhhhhhhhhhhhdhi',
    'ihhdhhhhhhhhhhhdhhi',
    'ihhhddhhhhhhhddhhhi',
    'ihhhhhddhhhddhhhhli',
    'ihhhhdhhdddhhdhhlli',
    'ihhhdhhhhhhhhhdllli',
    'ihhdhhhhhhhhhlldlli',
    'ihdhhhhhhhhllllldli',
    'ihhhllllllllllllhli',
    'illllllllllllllllli',
    'iiiiiiiiiiiiiiiiiii',
  ],
  KEY: Record<string, number> = { i: INK, h: HOT, l: LIT, d: MAIN };
/** iletildi: her ucunda yıldız ve zarf; `rise` yükselme, `gap` yıldızın boşalması */
const letters = (rise: number, gap: number): Fx[] =>
  ENDS.map(([x, y], i) => {
    const p = new Pad(26);
    star(p, 22 - gap * 6, 10, i * 0.8, 500 + i, gap, 0.3);
    ENVELOPE.forEach((q, v) =>
      [...q].forEach((c, u) => p.set(u - 9, v - 6 + Math.round((u - 9) * (i % 2 ? 0.16 : -0.16)), KEY[c])),
    );
    return { p, at: [x, y - rise], ramp: BLUE };
  });
/** gönderilen tuşun parlaması: telefonun arkasından ışır */
const flash = (len: number, gap: number, hot: number): Fx => {
  const p = new Pad(len + 2);
  star(p, len, 18, -2.7, 9, gap, hot);
  return { p, at: [222, 84], ramp };
};

export const POSES: HuseyinPose[] = [
  // 0 telefona bakar, göğsüne çeker
  {
    dip: 1,
    eyes: 'down',
    phone: { o: [58, 166], a: -0.12, k: 1.04, screen: 'list', elbow: [76, 238] },
  },
  // 1 başparmak tuşta, gövde çöker
  {
    dip: 3,
    eyes: 'down',
    brow: -1,
    hair: -1,
    phone: { o: [50, 160], a: -0.2, k: 1.16, screen: 'button', elbow: [80, 230] },
  },
  // 2 VURUŞ: telefon havada, gönderdi
  {
    dip: -1,
    brow: -2,
    hair: -4,
    flare: 4,
    tie: [-46, 14],
    swing: 5,
    phone: { o: [78, 84], a: 0.05, k: 1.34, screen: 'button', elbow: [88, 186] },
    under(pad: InkPad) {
      lay(pad, front(2));
      lay(pad, flash(70, 0, 0.8));
    },
  },
  // 3 şimşek iner, mesaj uçlara varır
  {
    dip: -1,
    brow: -2,
    glad: true,
    hair: -5,
    flare: 7,
    tie: [-54, 4],
    swing: 8,
    phone: { o: [80, 82], a: 0.16, k: 1.26, screen: 'sent', elbow: [89, 184] },
    under(pad: InkPad) {
      lay(pad, front(3));
    },
  },
  // 4 tel kopar, zarflar yükselir
  {
    eyes: 'shut',
    brow: -2,
    glad: true,
    hair: -2,
    flare: 3,
    tie: [-38, -14],
    swing: 3,
    phone: { o: [80, 98], a: 0.1, k: 1.14, screen: 'sent', elbow: [85, 204] },
    under(pad: InkPad) {
      lay(pad, front(4));
    },
  },
  // 5 telefon yerine iner
  {
    dip: 2,
    brow: -1,
    glad: true,
    hair: 1,
    swing: -2,
    phone: { o: [77, 140], a: 0.08, k: 1.02, screen: 'sent', elbow: [73, 240] },
  },
  // 6 oturur
  { dip: 1 },
];
const TOP: Record<number, () => Fx[]> = {
  3: () => letters(0, 0.2),
  4: () => letters(7, 0.7),
};
const REAR: Record<number, () => Fx[]> = {
  2: () => [back(2), front(2), flash(70, 0, 0.8)],
  3: () => [back(3), front(3)],
  4: () => [back(4), front(4)],
  5: () => [back(5), front(5)],
};
export const huseyinMove = (i: number): InkFrame =>
  dress(huseyinPose(POSES[i]), REAR[i]?.() ?? [], TOP[i]?.() ?? []);
export const HUSEYIN_MOVE = move(
  ['wind', 120, () => huseyinMove(0)],
  ['wind', 170, () => huseyinMove(1)],
  ['hit', 50, () => huseyinMove(2)],
  ['swing', 90, () => huseyinMove(3)],
  ['swing', 130, () => huseyinMove(4)],
  ['settle', 160, () => huseyinMove(5)],
  ['settle', 200, () => huseyinMove(6)],
);
