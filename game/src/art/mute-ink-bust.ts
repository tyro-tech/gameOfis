import type { Pt } from './cel';
import { bossPad, finish } from './boss-ink-kit';
import { drawMute, MUTE_INK_PAL as P, type MuteRig } from './mute-ink-figure';
import { any, inOval, inPoly, type InkFrame } from './pinar-ink';

/**
 * Mute Bey büstü, ince piksel: 64×72, `bossArt.ts` `mute(bare)` ile aynı boy ve iki hâl. Büyük figürle aynı iskelet ve
 * aynı yüz (birim başına 1 px, göz haritaları elle). `bare` değilse arkada dört katılımcı kutusu, biri konuşuyor.
 */
export const MUTE_BUST_W = 64;
export const MUTE_BUST_H = 72;
/** göz ortaları (px): göz kırpma ve bakış kaplamaları için, `Bust.eyes` ile aynı düzen */
export const MUTE_INK_BUST_EYES: Pt[] = [
  [19, 29],
  [34, 30],
];
const RIG: MuteRig = {
  hip: [32, 89],
  chest: [32, 54],
  tilt: 0,
  head: [32, 29],
  nod: 0,
  eyes: 'smug',
  mouth: 'open',
  brow: 0.4,
  tie: [
    [0, 18],
    [-1, 33],
  ],
  L: { el: [-3, 78], ha: [0, 95], hand: 'none' },
  R: { el: [67, 78], ha: [64, 95], hand: 'none' },
  legL: [
    [22, 104],
    [20, 120],
  ],
  legR: [
    [42, 104],
    [44, 120],
  ],
  rec: true,
};
const TILES: [number, number, string, string][] = [
  [1, 4, '#2b6f8c', '#8fd3e8'],
  [1, 18, '#99622d', '#ffcf87'],
  [51, 4, '#7a3f77', '#e5a3d6'],
  [51, 18, '#3c4f99', '#a9b9ff'],
];
function bust(bare: boolean): InkFrame {
  const under = bare
    ? undefined
    : (pad: ReturnType<typeof bossPad>) => {
        for (const [x, y, bg, fg] of TILES) {
          const box = (d: number) =>
            inPoly([
              [x + d, y + d],
              [x + 12 - d, y + d],
              [x + 12 - d, y + 11 - d],
              [x + d, y + 11 - d],
            ]);
          const live = x > 40 && y < 10;
          pad.shape(box(0), live ? P.live : bg, [
            [bg, box(1)],
            [
              fg,
              (u, v) =>
                box(live ? 1 : 0)(u, v) &&
                any(inOval(x + 6, y + 4.6, 2, 2.2), inOval(x + 6, y + 11.4, 4, 4))(u, v),
            ],
          ]);
        }
      };
  return finish(drawMute({ ...RIG, under }, 1, MUTE_BUST_W, MUTE_BUST_H), 1);
}
export const MUTE_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = {
  bust: () => bust(false),
  bare: () => bust(true),
};
/** Ek ifadeler (yalın): dinler, bağırır, öfkeli, göz kırpar. */
export const MUTE_INK_FACES: Record<string, () => InkFrame> = Object.fromEntries(
  (
    [
      ['rest', { mouth: 'smirk' }],
      ['shout', { mouth: 'shout', eyes: 'wide', brow: -0.6 }],
      ['mad', { mouth: 'grit', eyes: 'glare', brow: 1.4 }],
      ['blink', { mouth: 'smirk', eyes: 'blink' }],
    ] as [string, Partial<MuteRig>][]
  ).map(([k, o]) => [k, () => finish(drawMute({ ...RIG, ...o }, 1, MUTE_BUST_W, MUTE_BUST_H), 1)]),
);
