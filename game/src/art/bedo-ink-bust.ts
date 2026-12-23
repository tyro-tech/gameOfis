import { finish } from './boss-ink-kit';
import { drawBedo, type BedoRig } from './bedo-ink-figure';
import type { Pt } from './cel';
import type { InkFrame } from './pinar-ink';

/**
 * BEDO AI büstü, ince piksel: 64×72, `bossArt.ts` `bedo()` ile aynı boy. Büyük figürle aynı iskelet ve aynı kafa (birim
 * başına 1 px). `bust`: el düğümde, yanında "yazıyor…" balonu; `bare`: yalın.
 */
export const BEDO_BUST_W = 64;
export const BEDO_BUST_H = 72;
/** ışık yarıklarının ortası (px): parıltı kaplamaları için, `Bust.eyes` ile aynı düzen */
export const BEDO_INK_BUST_EYES: Pt[] = [
  [15, 26],
  [26, 26],
];
const RIG: BedoRig = {
  hip: [34, 84],
  chest: [33, 52],
  tilt: 0,
  head: [28, 27],
  nod: 0,
  k: 1,
  neck: [
    [34, 55],
    [33, 46],
    [32, 38],
  ],
  eyes: 'on',
  say: 0,
  jaw: 0,
  brow: 0,
  tie: [
    [0.4, 6],
    [0.6, 12],
    [0.6, 19],
    [0.6, 26],
  ],
  L: { el: [6, 75], ha: [23, 62], hand: 'pinch' },
  R: { el: [62, 74], ha: [62, 94], hand: 'none', back: true },
  legL: [
    [24, 108],
    [20, 128],
  ],
  legR: [
    [46, 108],
    [50, 128],
  ],
  bub: { at: [53, 9], dot: 1 },
  dot: 1,
};
const BARE: Partial<BedoRig> = { L: { el: [6, 74], ha: [6, 94], hand: 'none' }, bub: undefined };
const draw = (o: Partial<BedoRig>) => () =>
  finish(drawBedo({ ...RIG, ...o }, 1, BEDO_BUST_W, BEDO_BUST_H), 1);
export const BEDO_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = { bust: draw({}), bare: draw(BARE) };
/** Ek hâller (yalın): konuşur, dinler, bant söner (kırpma), öfke (aynı yüz, kırmızı ışık; baş öne eğik). */
export const BEDO_INK_FACES: Record<string, () => InkFrame> = {
  talk: draw({ ...BARE, say: 1, jaw: 2, brow: 1 }),
  low: draw({ ...BARE, eyes: 'low' }),
  blink: draw({ ...BARE, eyes: 'blink' }),
  mad: draw({ ...BARE, eyes: 'blaze', say: 1, jaw: 2, brow: -0.8, rage: true, head: [26, 29] }),
};
