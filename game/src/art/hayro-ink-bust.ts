import type { Pt } from './cel';
import { finish, taper } from './boss-ink-kit';
import { drawHayro, HAYRO_INK_PAL as P, type HayroRig } from './hayro-ink-figure';
import { any, inOval, inPoly, lee, type InkFrame, type InkPad } from './pinar-ink';

/**
 * Hayro Şef büstü, ince piksel: 64×72, `bossArt.ts` `kuyruk` ile aynı boy. Büyük figürle aynı iskelet ve aynı yüz (birim
 * başına 1 px, göz haritaları elle), kepçesi omzunun yanında dik. `bare` değilse arkasında tepsili sıra ona bakar; VS
 * girişi ve küçük yüz kutuları için yalın.
 */
export const HAYRO_BUST_W = 64;
export const HAYRO_BUST_H = 72;
/** göz ortaları (px): göz kırpma ve bakış kaplamaları için, `Bust.eyes` ile aynı düzen */
export const HAYRO_INK_BUST_EYES: Pt[] = [
  [13, 40],
  [25, 40],
];
const RIG: HayroRig = {
  hip: [28, 104],
  chest: [29, 63],
  tilt: 0.02,
  head: [27, 42],
  nod: 0,
  hat: [0, 3],
  eyes: 'glare',
  mouth: 'grit',
  brow: 0.9,
  whisk: 1,
  L: { el: [-3, 92], ha: [10, 108], hand: 'none' },
  R: { el: [66, 84], ha: [53, 61], hand: 'fist' },
  legL: [
    [14, 118],
    [10, 134],
  ],
  legR: [
    [44, 118],
    [48, 134],
  ],
  hem: [
    [0, 0],
    [0, 0],
  ],
  ladle: { a: -93, n: 34, up: -90, soup: true },
};
/** Sıradakiler: iki yanda tepsili koyu silüet, şefe çevrili küçük gözler. */
function queue(pad: InkPad) {
  for (const [x, y, d] of [
    [4, 40, 1],
    [61, 42, -1],
  ]) {
    const m = any(
      inOval(x, y, 4.8, 5.6),
      taper([x, y + 6, 3], [x, y + 9, 4]),
      inPoly([
        [x - 8, y + 11],
        [x - 5, y + 8],
        [x + 5, y + 8],
        [x + 8, y + 11],
        [x + 9, 74],
        [x - 9, 74],
      ]),
    );
    pad.shape(m, P.mistSh, [
      [P.apronSh, lee(m, 2, 1)],
      [P.mist, (a, b) => !m(a - 1.4, b - 1.2) && m(a, b) && b < y + 6],
    ]);
    for (const u of [0, 3]) pad.px('#ffffff', x + u * d, y - 1).px('#ffffff', x + u * d, y);
    pad.shape(
      inPoly([
        [x - 9, y + 17],
        [x + 9, y + 17],
        [x + 8, y + 19.4],
        [x - 8, y + 19.4],
      ]),
      P.steel,
      [],
    );
  }
}
const make = (o: Partial<HayroRig>) => (): InkFrame =>
  finish(drawHayro({ ...RIG, ...o }, 1, HAYRO_BUST_W, HAYRO_BUST_H), 1);
export const HAYRO_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = {
  bust: make({ under: queue }),
  bare: make({}),
};
/** Ek ifadeler (yalın): konuşur, bağırır, bıyık altından güler, göz kırpar. */
export const HAYRO_INK_FACES: Record<string, () => InkFrame> = {
  talk: make({ mouth: 'open', whisk: 2.5, brow: 0.6 }),
  shout: make({ mouth: 'shout', eyes: 'wide', brow: 1.3, whisk: 4 }),
  smug: make({ mouth: 'smug', eyes: 'lazy', brow: 0.6, whisk: 2.5 }),
  blink: make({ mouth: 'smug', eyes: 'blink', whisk: 2.5 }),
};
