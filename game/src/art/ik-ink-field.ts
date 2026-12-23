import { INK, toInk, type InkRamp } from './boss-ink-kit';
import { IK_FOOT, IK_FRAMES } from './ik-art';
import { IK_INK_PAL as P } from './ik-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * İK saha seti, mürekkep dilinde (72×72, ayak 58; 40 kare, adlar `IK_FRAMES` ile aynı). Çizim, duruş, saldırı kareleri
 * ve uyarı renkleri bugünkü; yalnız `ik-art.ts`'in altı tonlu rampaları figürün iki tonu + tek lekesine iner, renkli iç
 * çizgiler mürekkep olur. Süreler `IK_ATK`. İki rampada ortak renkte sondaki kazanır.
 */
const RAMPS: InkRamp[] = [
  // ceket: uzak kol, yaka, yakın yüz
  [
    ['#130a24', '#22143d', '#352059', '#4b317b', '#6a4da5', '#8c70c8'],
    [P.lapSh, P.lap, P.lapHi],
  ],
  [
    ['#12091f', '#1f1238', '#301c54', '#412771', '#5f4099', '#8463c4'],
    [P.lapSh, P.lap, P.lapHi],
  ],
  [
    ['#180d2c', '#2b1a4c', '#43296f', '#5f4099', '#8463c4', '#b79aea'],
    [P.suitSh, P.suit, P.suitHi],
  ],
  [
    ['#6f5a5e', '#a08a84', '#c9b7a4', '#e9dcc4', '#f8f0de', '#fffdf4'],
    [P.shirtSh, P.shirt, P.white],
  ],
  // pantolon: uzak ve yakın bacak, ayakkabı
  [
    ['#090712', '#100c1e', '#19132c', '#251d3d', '#352b52', '#4a3e6b'],
    [P.farSh, P.pantsSh, P.pants],
  ],
  [
    ['#0b0916', '#151126', '#211a38', '#30274d', '#463a68', '#655688'],
    [P.pantsSh, P.pants, P.pantsHi],
  ],
  [
    ['#14060c', '#2c0c18', '#4f1626', '#782436', '#a83e4c', '#e08a86'],
    [P.shoeSh, P.shoe, P.shoeHi],
  ],
  // ten, saç
  [
    ['#6b3230', '#9c5346', '#c98062', '#eaab84', '#f8cfa6', '#ffeccd'],
    [P.skinSh, P.skin, P.skinHi],
  ],
  [
    ['#150a07', '#28150d', '#432617', '#643b22', '#8c5733', '#c08a55'],
    [P.hairSh, P.hair, P.hairHi],
  ],
  // kalem, klasör
  [
    ['#4a0716', '#8a122c', '#bf2440', '#e83a54', '#ff7a80', '#ffd3c8'],
    [P.penSh, P.pen, P.penHi],
  ],
  [
    ['#0c0a12', '#1c1826', '#2e2a3c', '#454056', '#6a647e', '#a49fb6'],
    [P.capSh, P.cap, P.capHi],
  ],
  [
    ['#2c180c', '#4e2e18', '#74481f', '#9a6a3a', '#c4935a', '#e8c48c'],
    [P.woodSh, P.wood, P.woodHi],
  ],
  [
    ['#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff'],
    [P.steelSh, P.steel, P.white],
  ],
  [
    ['#7c7082', '#aaa0a6', '#d2c9c0', '#f1eadb', '#fbf7ec', '#ffffff'],
    [P.paperSh, P.paper, P.white],
  ],
];
/** Taban, çerçeve, kaş ve göz çizgisi mürekkebe; altın üç tona. Çizginin kırmızısı ile formun yazı grisi aynen kalır. */
const SWAP: Record<string, string> = {
  '#0b0709': INK,
  '#22122e': INK,
  '#4a2018': INK,
  '#5e1226': P.mouth,
  '#7a1a2c': P.mouth,
  '#d9946e': P.skinSh,
  '#fffdf8': P.white,
  '#fffaf0': P.white,
  '#e0a820': P.gold,
  '#fff6c8': P.goldHi,
  '#bd8a1e': P.goldSh,
  '#8a5a12': P.goldSh,
  '#bf2440': '#bf2440',
  '#ff7a80': P.penHi,
  '#aaa0a6': P.text,
};
/** `IK_FRAMES` ile aynı 40 ad. */
export const IK_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(IK_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, IK_FOOT, SWAP)]),
);
