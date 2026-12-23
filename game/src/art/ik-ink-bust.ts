import { finish } from './boss-ink-kit';
import type { Pt } from './cel';
import { drawIk, type IkRig } from './ik-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * İK büstü, ince piksel: 64×72, `bossArt.ts` `can()` ile aynı boy ve düzen (solda kalkık kırmızı kalem, sağda klasör).
 * Büyük figürle aynı iskelet ve aynı yüz (birim başına 1 px, göz haritaları elle). `bare`: eşyasız.
 */
export const IK_BUST_W = 64;
export const IK_BUST_H = 72;
/** göz ortaları (px): göz kırpma ve bakış kaplamaları için, `Bust.eyes` ile aynı düzen */
export const IK_INK_BUST_EYES: Pt[] = [
  [21, 33],
  [33, 33],
];
const RIG: IkRig = {
  hip: [35, 92],
  chest: [35, 59],
  tilt: 0,
  head: [33, 32],
  nod: 0,
  eyes: 'calm',
  mouth: 'smile',
  brow: 1,
  wind: 0,
  L: { el: [8, 80], ha: [8, 60], keep: true },
  R: { el: [60, 80], ha: [57, 92] },
  legL: [
    [25, 107],
    [23, 123],
  ],
  legR: [
    [45, 107],
    [47, 123],
  ],
  pen: { by: 'L', a: -92, grip: 12 },
  board: { at: [54, 72], tilt: 0.08 },
};
const BARE: Partial<IkRig> = { L: { el: [2, 84], ha: [6, 100] }, items: false };
const draw = (o: Partial<IkRig>) => () => finish(drawIk({ ...RIG, ...o }, 1, IK_BUST_W, IK_BUST_H), 1);
export const IK_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = { bust: draw({}), bare: draw(BARE) };
/** Ek ifadeler (yalın): konuşur, bağırır, camları parlar (öfke; gülümseme bozulmaz), göz kırpar. */
export const IK_INK_FACES: Record<string, () => InkFrame> = {
  talk: draw({ ...BARE, mouth: 'talk' }),
  shout: draw({ ...BARE, mouth: 'wide', eyes: 'wide', brow: 2 }),
  mad: draw({ ...BARE, eyes: 'glare', brow: 0 }),
  blink: draw({ ...BARE, eyes: 'blink' }),
};
