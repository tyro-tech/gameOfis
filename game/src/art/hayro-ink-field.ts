import { INK, toInk, type InkRamp } from './boss-ink-kit';
import { HAYRO_FOOT, HAYRO_FRAMES } from './hayro-art';
import { HAYRO_INK_PAL as P } from './hayro-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * Hayro Şef saha seti, mürekkep dilinde (72×72; adlar `HAYRO_FRAMES` ile aynı). Çizim, duruş, saldırı kareleri ve uyarı
 * renkleri (sarı ünlem ve halkalar, çorba) bugünkü; yalnız altı tonlu rampalar figürün iki tonu + tek lekesine iner,
 * renkli iç çizgiler mürekkep olur. Süreler `HAYRO_ATK`.
 */
const RAMPS: InkRamp[] = [
  // ceket: uzak, yakın (ortak iki açık ton yakın kolun: sonraki rampa kazanır); şapka
  [
    ['#3a3f59', '#646b87', '#8f96ae', '#bcc0ce', '#d6d8e0', '#f5f2ea'],
    [P.farSh, P.farCoat, P.coat],
  ],
  [
    ['#454a66', '#757c98', '#a7adc1', '#d6d8e0', '#f5f2ea', '#ffffff'],
    [P.coatSh, P.coat, P.coatHi],
  ],
  [
    ['#6d7390', '#9298b0', '#bcc0d0', '#e4e4e6', '#faf7ef', '#ffffff'],
    [P.coatSh, P.coat, P.coatHi],
  ],
  [
    ['#131c30', '#24344f', '#374e6f', '#4f6a8f', '#7191b8', '#a4c0dc'],
    [P.apronSh, P.apron, P.apronHi],
  ],
  [
    ['#0b0c12', '#15171f', '#232630', '#343845', '#4a5060', '#666d80'],
    [P.pantsSh, P.pants, P.pantsHi],
  ],
  [
    ['#08080b', '#121218', '#201f28', '#33323d', '#514f5c', '#8b8996'],
    [P.shoeSh, P.shoe, P.shoeHi],
  ],
  // ten: ışıkta, şapka gölgesinde; saç
  [
    ['#5e2a30', '#96493f', '#c4704f', '#e39b70', '#f6c093', '#ffe4c0'],
    [P.skinSh, P.skin, P.skinHi],
  ],
  [
    ['#2c1218', '#431d22', '#5c2b2b', '#793f38', '#8f5043', '#a5654f'],
    [P.shadeSh, P.shade, P.lid],
  ],
  [
    ['#0d0b12', '#17141f', '#262130', '#3a3347', '#575066', '#837b94'],
    [P.hairSh, P.hair, P.hairHi],
  ],
  // çelik, çorba, pilav
  [
    ['#23283a', '#4b526b', '#7f889f', '#b3bccd', '#e0e7ef', '#ffffff'],
    [P.steelSh, P.steel, P.steelHi],
  ],
  [
    ['#6e2c0c', '#9c4413', '#c9641a', '#ee8a2c', '#ffb45a', '#ffe0a0'],
    [P.soupSh, P.soup, P.soupHi],
  ],
  [
    ['#8a7f6c', '#b8ab90', '#ddd0b2', '#f4ecd6', '#fffaf0', '#ffffff'],
    ['#ddd0b2', '#f4ecd6', '#ffffff'],
  ],
];
/** ayakkabı tabanı, bebek ve ağız içinin koyuları mürekkebe; gözün koyu sarısı figürünkine */
const SWAP: Record<string, string> = {
  '#0b0709': INK,
  '#17131c': INK,
  '#33090f': P.mouth,
  '#6a1420': P.mouth,
  '#c98a1e': P.eyeLo,
};
export const HAYRO_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(HAYRO_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, HAYRO_FOOT, SWAP)]),
);
