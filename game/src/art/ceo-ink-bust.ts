import { finish } from './boss-ink-kit';
import type { Pt } from './cel';
import { drawCeo, type CeoRig } from './ceo-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * CEO büstü, ince piksel: 64×72, `bossArt.ts` `gm()` ile aynı boy ve düzen (sağda telefon). Büyük figürle aynı iskelet
 * ve aynı yüz (birim başına 1 px). `bare`: telefonsuz.
 */
export const CEO_BUST_W = 64;
export const CEO_BUST_H = 72;
/** kızıl gözlerin ortası (px): parıltı kaplamaları için, `Bust.eyes` ile aynı düzen */
export const CEO_INK_BUST_EYES: Pt[] = [
  [19, 28],
  [32, 28],
];
const RIG: CeoRig = {
  hip: [34, 90],
  chest: [34, 52],
  tilt: 0,
  head: [30, 31],
  nod: 0,
  eyes: 'cool',
  mouth: 'grin',
  brow: 0.9,
  blow: 0,
  tie: [
    [-1, 16],
    [-1.6, 30],
  ],
  L: { el: [8, 76], ha: [8, 95], hand: 'none' },
  R: { el: [70, 82], ha: [53, 72], hand: 'hold', keep: true },
  legL: [
    [24, 108],
    [20, 128],
  ],
  legR: [
    [46, 108],
    [50, 128],
  ],
  phone: { at: [52, 57], a: 0.1, w: 6.4, h: 10, screen: 'mail', badge: 3.6, held: true },
  coat: 'open',
};
const BARE: Partial<CeoRig> = { R: { el: [62, 76], ha: [62, 95], hand: 'none' }, phone: null };
const draw = (o: Partial<CeoRig>) => () => finish(drawCeo({ ...RIG, ...o }, 1, CEO_BUST_W, CEO_BUST_H), 1);
export const CEO_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = { bust: draw({}), bare: draw(BARE) };
/** Ek ifadeler (yalın): sırıtır, kahkaha atar, gözlüğün üstünden bakar (öfke), göz ışığı söner (kırpma). */
export const CEO_INK_FACES: Record<string, () => InkFrame> = {
  rest: draw({ ...BARE, mouth: 'smirk' }),
  shout: draw({ ...BARE, mouth: 'laugh', eyes: 'glare', brow: 0.4 }),
  mad: draw({ ...BARE, eyes: 'over', brow: 1.4 }),
  blink: draw({ ...BARE, eyes: 'off' }),
};
