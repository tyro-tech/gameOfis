import { INK, toInk, type InkRamp } from './boss-ink-kit';
import { KILIT_FOOT, KILIT_FRAMES } from './kilitcioglu-art';
import { KILIT_INK_PAL as P } from './kilitcioglu-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * Kilitçioğlu saha seti, mürekkep dilinde (72×72; 45 kare, adlar `KILIT_FRAMES` ile aynı). Çizim, duruş, saldırı
 * kareleri ve uyarı renkleri (kehribar ekran, kırmızı dilim, akkor kelepçe) bugünkü; yalnız altı tonlu rampalar figürün
 * iki tonu + tek lekesine iner, renkli iç çizgiler mürekkep olur. Süreler `KILIT_ATK`.
 */
const RAMPS: InkRamp[] = [
  // çelik (kelepçe) ve dizüstü kapağı
  [
    ['#1c1f2b', '#3a4052', '#5b6378', '#838da2', '#b2bccc', '#eef3f8'],
    [P.steelSh, P.steel, P.steelHi],
  ],
  [
    ['#171a24', '#2b303e', '#434a5b', '#626b7f', '#8b95a8', '#d3dae4'],
    ['#434a5b', '#68718a', P.steelHi],
  ],
  // gömlek, yaka
  [
    ['#4a4358', '#857d92', '#bab4c0', '#e6e2e5', '#f8f6f3', '#ffffff'],
    [P.shirtSh, P.shirt, P.shirtHi],
  ],
  [
    ['#5a5268', '#948c9e', '#c4bec8', '#eae7ea', '#fbfaf8', '#ffffff'],
    [P.shirtSh, P.shirtHi, P.shirtHi],
  ],
  // pantolon: uzak ve yakın bacak
  [
    ['#08090c', '#101216', '#191c22', '#262a32', '#363c46', '#4a525e'],
    [P.farSh, P.far, P.far],
  ],
  [
    ['#0b0c10', '#15181e', '#22262e', '#333943', '#4a525e', '#66707e'],
    [P.pantsSh, P.pants, P.pantsHi],
  ],
  [
    ['#08080b', '#131318', '#22222a', '#363843', '#565a68', '#a6acba'],
    [P.shoeSh, P.shoe, P.shoeHi],
  ],
  [
    ['#0a0708', '#1a1012', '#301c1a', '#4a2c24', '#6e4632', '#a87850'],
    [P.belt, P.belt, P.beltHi],
  ],
  [
    ['#3a080c', '#6d1015', '#a01c1d', '#d13328', '#f0634a', '#ffb091'],
    [P.tieSh, P.tie, P.tieHi],
  ],
  // ten, saç, altın kasa, kadran
  [
    ['#542b2a', '#8b4f3f', '#bd7c5e', '#e2a680', '#f5cba3', '#ffecd0'],
    [P.skinSh, P.skin, P.skinHi],
  ],
  [
    ['#0d0a10', '#191520', '#2a2430', '#3f3744', '#5b515f', '#81768a'],
    [P.hairSh, P.hair, P.hairHi],
  ],
  [
    ['#4a2408', '#864a10', '#bf7a18', '#eab02e', '#ffdb62', '#fff6c4'],
    [P.goldSh, P.gold, P.goldHi],
  ],
  [
    ['#8a6a48', '#c0a47c', '#dccaa4', '#f8efd6', '#fffaec', '#ffffff'],
    [P.dialSh, P.dial, P.shirtHi],
  ],
];
/** ayakkabı tabanı, çerçeve ve ağız içinin koyuları mürekkebe; kâğıdın kırık beyazları tek tona */
const SWAP: Record<string, string> = {
  '#050507': INK,
  '#241c22': INK,
  '#1d0f12': INK,
  '#2c0810': P.mouth,
  '#6a1420': P.mouth,
  '#9d9db0': P.paperSh,
  '#6d6a80': P.paperSh,
  '#c6c8d2': P.paperSh,
  '#eceae6': P.paper,
  '#fffaf0': P.shirtHi,
};
export const KILIT_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(KILIT_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, KILIT_FOOT, SWAP)]),
);
