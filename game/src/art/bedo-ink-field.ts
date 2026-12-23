import { BEDO_FOOT, BEDO_FRAMES } from './bedo-art';
import { BEDO_INK_PAL as P } from './bedo-ink-figure';
import { INK, toInk, type InkRamp } from './boss-ink-kit';
import type { InkFrame } from './pinar-ink';

/**
 * BEDO AI saha seti, mürekkep dilinde (72×72; adlar `BEDO_FRAMES` ile aynı, 80 kare). Çizim, duruş, saldırı kareleri,
 * göz yarıklarının yeri (`BEDO_EYES`) ve bütün ışık renkleri bugünkü; yalnız `bedo-art.ts`'in altı tonlu rampaları iki
 * ton + tek lekeye iner, renkli iç çizgiler mürekkep olur.
 */
const RAMPS: InkRamp[] = [
  // takım, uzak kol, yaka, pantolon
  [
    ['#080b1c', '#111a38', '#1c2957', '#2c4180', '#4b6ab0', '#8fb0e6'],
    [P.suitSh, P.suit, P.suitHi],
  ],
  [
    ['#070916', '#0d142c', '#162044', '#223263', '#37508c', '#5674b4'],
    [P.farSh, P.far, P.suit],
  ],
  [
    ['#060815', '#0f1733', '#17224a', '#22346a', '#3f5b9e', '#7f9fd9'],
    [P.lapSh, P.lap, P.lapHi],
  ],
  [
    ['#060815', '#0d132b', '#151e42', '#203060', '#354c88', '#5a79ba'],
    [P.suitSh, P.suit, P.suitHi],
  ],
  [
    ['#050712', '#0a0f22', '#101733', '#18244b', '#263a6c', '#3f5b9e'],
    [P.farSh, P.far, P.suit],
  ],
  // ayakkabı, gömlek, kravat
  [
    ['#05060b', '#0b0d16', '#151927', '#252c42', '#4a5680', '#b3c2e6'],
    [P.shoeSh, P.shoe, P.shoeHi],
  ],
  [
    ['#5a6488', '#8e9abb', '#bcc8de', '#e6ecf5', '#fbfbf7', '#ffffff'],
    [P.shirtSh, P.shirt, P.white],
  ],
  [
    ['#071a52', '#0d2f8f', '#1546c4', '#2b6bff', '#6f9dff', '#c8dcff'],
    [P.tieSh, P.tie, P.tieHi],
  ],
  // maske, kabuk, çelik, koyu cam
  [
    ['#3b4461', '#7480a0', '#a3afc9', '#d0d9e6', '#f0f3f7', '#ffffff'],
    [P.maskSh, P.mask, P.maskHi],
  ],
  [
    ['#1f2438', '#30374f', '#4c5672', '#717d9b', '#a0adc6', '#e0e7f0'],
    [P.shellSh, P.shell, P.shellHi],
  ],
  [
    ['#1d2133', '#434b66', '#6f7996', '#a0abc3', '#d2d9e6', '#ffffff'],
    [P.steelSh, P.steel, P.steelHi],
  ],
  [
    ['#07080f', '#0c0e19', '#141826', '#20263a', '#35405c', '#6a779a'],
    [P.dark, P.dark, P.darkHi],
  ],
];
/** Panel çizgileri ve mafsallar mürekkebe; ışıklar, balonlar ve beyaz çekirdek yerinde kalır. */
const SWAP: Record<string, string> = {
  '#434b66': INK,
  '#1b2033': P.dark,
  '#151a2b': P.dark,
  '#ffffff': P.white,
};
/** `BEDO_FRAMES` ile aynı 80 ad. */
export const BEDO_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(BEDO_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, BEDO_FOOT, SWAP)]),
);
