import type { InkFrame } from './pinar-ink';
import { move } from './stage-move-kit';
import { serkanStance, type SerkanStance } from './stage-serkan';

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
    lean: -13,
    head: [2, 1],
    hair: 9,
    flare: -7,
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
    hand: { f: { o: [50, 198], a: 0.2 }, elbow: [84, 238], k: 1.55, turn: { gold: true } },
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
    hand: { f: { o: [50, 204], a: 0.1 }, elbow: [88, 238], k: 1.35, fan: [2, 0.95] },
  },
  {
    lean: 7,
    hair: 5,
    flare: 6,
    face: { look: 1, flash: true, mouth: 'grin' },
    hand: { f: { o: [54, 202], a: 0.16 }, elbow: [88, 242], k: 1.28, fan: [2.6, 1.05] },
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
    dip: 2,
    lean: -2,
    hair: -3,
    flare: -3,
    face: { wink: true },
    hand: { f: { o: [76, 178], a: 0.2 }, elbow: [83, 247], turn: { roll: -0.2, face: 0.5 } },
  },
  {
    dip: 1,
    hand: { f: { o: [75, 174], a: 0.13 }, elbow: [81, 245] },
  },
];
export const serkanMove = (i: number): InkFrame => serkanStance(POSES[i]);
export const SERKAN_MOVE = move(
  ['wind', 110, () => serkanMove(0)],
  ['wind', 160, () => serkanMove(1)],
  ['hit', 50, () => serkanMove(2)],
  ['swing', 90, () => serkanMove(3)],
  ['swing', 130, () => serkanMove(4)],
  ['swing', 130, () => serkanMove(5)],
  ['settle', 160, () => serkanMove(6)],
  ['settle', 170, () => serkanMove(7)],
);
