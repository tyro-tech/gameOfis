import type { Tones } from './cel';
import { INK, toInk, type InkRamp } from './boss-ink-kit';
import type { InkFrame } from './pinar-ink';
import { SIZI_FOOT, SIZI_FRAMES } from './sizi-art';
import { SIZI_TONES as T } from './sizi-entrance';
import { SIZI_INK_PAL as P } from './sizi-ink-figure';

/**
 * Sizi Ararız saha seti, mürekkep dilinde (72×72; adlar `SIZI_FRAMES` ile aynı). Çizim, adımlar, yakında açılan göz ve
 * uzatılan dosya bugünkü; yalnız altı tonlu rampalar figürün iki tonu + tek lekesine iner, renkli iç çizgiler mürekkep
 * olur. Gölge elipsi, sekmeler ve göz ışığı aynı renkte kalır.
 */
/** ortak ton tablosu sayı tutar: `#rrggbb` hâli */
const hex = (t: Tones) => t.map((v) => '#' + v.toString(16).padStart(6, '0'));
const RAMPS: InkRamp[] = [
  // uzak bacağın iki açık tonu yakın bacakla ortak: sonraki rampa kazanır
  [hex(T.PANTS_FAR), [P.farSh, P.far, P.pants]],
  [hex(T.PANTS), [P.pantsSh, P.pants, P.pantsHi]],
  [hex(T.SHOE), [P.shoe, '#4a4858', P.shoeHi]],
  [hex(T.LAPEL), [P.lapelSh, P.lapel, P.suit]],
  [hex(T.SUIT), [P.suitSh, P.suit, P.suitHi]],
  [hex(T.CORD), [P.cordSh, P.cord, P.cordHi]],
  [hex(T.PHONE), [P.phoneSh, P.phone, P.phoneHi]],
  [hex(T.TIE), [P.tieSh, P.tie, P.tieHi]],
  [hex(T.BLUE), [P.blueSh, P.blue, P.blueHi]],
  [hex(T.PAGE), [P.pageSh, P.page, P.shirtHi]],
  [hex(T.SHIRT), [P.shirtSh, P.shirt, P.shirtHi]],
  [hex(T.SKIN), [P.skinSh, P.skin, P.skinHi]],
  [hex(T.SHADE), [P.shadeSh, P.shade, P.skinSh]],
  // sahadaki koyu saç rampası
  [
    ['#0b0c13', '#10111a', '#181a27', '#23263a', '#343952', '#59628c'],
    [P.hairSh, P.hair, P.hairMid],
  ],
];
/** taban, saçın iç çizgisi ve kablonun açık halkası figürünkine */
const SWAP: Record<string, string> = {
  '#07070a': INK,
  // uzak yakanın düz koyusu: gömleğin yanında siyah kama olmasın
  '#1b1f33': P.suitLo,
  '#0d0e16': INK,
  '#1b1c29': INK,
  '#a9b4e0': P.cordHi,
  '#fff0c8': P.spark,
};
export const SIZI_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(SIZI_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, SIZI_FOOT, SWAP)]),
);
