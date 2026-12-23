import type { Pt } from './cel';
import { finish } from './boss-ink-kit';
import { inPoly, type InkFrame, type InkPad } from './pinar-ink';
import { drawSizi, type SiziRig } from './sizi-ink-figure';

/**
 * Sizi Ararız büstü, ince piksel: 64×72, `bossArt.ts` `sizi` ile aynı boy. Büyük figürle aynı iskelet ve aynı yüz (birim
 * başına 1 px, göz haritaları elle): ahize kulağında, dosyanız göğsünde. `bare` değilse arkada dosya yığınları (bugünkü
 * gibi sönük); yalın hâl VS girişi ve küçük yüz kutuları için.
 */
export const SIZI_BUST_W = 64;
export const SIZI_BUST_H = 72;
/** göz ortaları (px): `Bust.eyes` ile aynı düzen */
export const SIZI_INK_BUST_EYES: Pt[] = [
  [19, 28],
  [31, 28],
];
/** arkadaki başvurular: dar koyu dosyalar, sırtlarında sönük sekme */
function piles(pad: InkPad) {
  const TAB = ['#6a5a2a', '#2a5a48', '#6a3040'];
  for (const [x0, y0, n] of [
    [1, 33, 7],
    [52, 37, 6],
  ])
    for (let k = n - 1; k >= 0; k--) {
      const y = y0 + k * 5,
        x = x0 + (k % 2),
        box = (a: number, b: number, c: number, d: number) =>
          inPoly([
            [a, b],
            [c, b],
            [c, d],
            [a, d],
          ]);
      pad.shape(box(x, y, x + 10, y + 4), '#2e3566', [
        ['#1c2146', box(x, y + 3, x + 11, y + 5)],
        ['#5a5f74', box(x + 1, y + 1, x + 9, y + 2)],
        [TAB[k % 3], box(x + 6, y + 2, x + 9, y + 3)],
      ]);
    }
}
const RIG: SiziRig = {
  hip: [30, 90],
  chest: [29, 53],
  tilt: 0,
  head: [28, 28],
  nod: -0.03,
  eyes: 'smile',
  jaw: 0,
  L: [
    [6, 78],
    [12, 98],
  ],
  R: [55, 74],
  sway: 0,
  hem: 0,
  // kablo ağızlıktan kolun arkasına iner; kesik uç kadraj dışında
  cord: [
    [42, 58],
    [52, 66],
    [60, 84],
  ],
  cordBack: true,
  shut: {
    q: [
      [1, 59],
      [21, 57],
      [23, 92],
      [3, 95],
    ],
    thick: [3, -2],
  },
};
const make = (o: Partial<SiziRig>) => (): InkFrame =>
  finish(drawSizi({ ...RIG, ...o }, 1, SIZI_BUST_W, SIZI_BUST_H), 1);
export const SIZI_INK_BUST: Record<'bust' | 'bare', () => InkFrame> = {
  bust: make({ under: piles }),
  bare: make({}),
};
/** Ek ifadeler (yalın): konuşur, güler, gözleri açılır, aralar. Gülümsemenin köşeleri hiçbirinde oynamaz. */
export const SIZI_INK_FACES: Record<string, () => InkFrame> = {
  talk: make({ jaw: 2.4 }),
  shout: make({ jaw: 5.4 }),
  mad: make({ eyes: 'open' }),
  peek: make({ eyes: 'peek' }),
};
