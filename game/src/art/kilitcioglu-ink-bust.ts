import type { Pt } from './cel';
import { finish } from './boss-ink-kit';
import { drawKilit, type KilitRig } from './kilitcioglu-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * Kilitçioğlu büstü, ince piksel: 64×72, `bossArt.ts` `m55` ile aynı boy. Büyük figürle aynı iskelet ve aynı yüz (birim
 * başına 1 px, göz haritaları elle). `bare` değilse omzunun arkasında kilitli kronometre; bugünkü büstün tek hâli var,
 * ikincisi VS girişi ve küçük yüz kutuları için yalın.
 */
export const KILIT_BUST_W = 64;
export const KILIT_BUST_H = 72;
/** göz ortaları (px): göz kırpma ve bakış kaplamaları için, `Bust.eyes` ile aynı düzen */
export const KILIT_INK_BUST_EYES: Pt[] = [
  [18, 27],
  [30, 27],
];
const RIG: KilitRig = {
  hip: [35, 88],
  chest: [34, 53],
  tilt: 0,
  head: [31, 27],
  nod: 0,
  eyes: 'mean',
  mouth: 'shut',
  brow: 1.2,
  lift: 0,
  tie: [
    [0.4, 7],
    [0, 17],
    [-1, 27],
    [-1, 34],
  ],
  L: { el: [2, 78], ha: [4, 98], bare: true },
  R: { el: [66, 78], ha: [64, 98], bare: true },
  legL: [
    [24, 104],
    [22, 120],
  ],
  legR: [
    [46, 104],
    [48, 120],
  ],
};
const make = (o: Partial<KilitRig>) => (): InkFrame =>
  finish(drawKilit({ ...RIG, ...o }, 1, KILIT_BUST_W, KILIT_BUST_H), 1);
const CLOCK: KilitRig['clock'] = { at: [53.5, 16.5], r: 9, a: 0, open: 0, sec: 0.983, back: true };
export const KILIT_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = {
  bust: make({ clock: CLOCK }),
  bare: make({}),
};
/** Ek ifadeler (yalın): konuşur, bağırır, öfkeli, göz kırpar. */
export const KILIT_INK_FACES: Record<string, () => InkFrame> = {
  talk: make({ mouth: 'open', lift: 1 }),
  shout: make({ mouth: 'shout', eyes: 'wide', brow: 1.7, lift: 2 }),
  mad: make({ mouth: 'grit', eyes: 'glare', brow: 1.8 }),
  blink: make({ eyes: 'blink' }),
};
