import { INK, toInk, type InkRamp } from './boss-ink-kit';
import { MUTE_FOOT, MUTE_FRAMES } from './mute-art';
import { MUTE_INK_PAL as P } from './mute-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * Mute Bey saha seti, mürekkep dilinde (72×72, ayak 58; 40 kare, adlar `MUTE_FRAMES` ile aynı). Çizim, duruş, saldırı
 * kareleri ve uyarı renkleri bugünkü; yalnız `mute-art.ts`'in altı tonlu rampaları figürün iki tonu + tek lekesine iner,
 * renkli iç çizgiler mürekkep olur. Süreler `MUTE_ATK`. İki rampada ortak renkte sondaki kazanır.
 */
const RAMPS: InkRamp[] = [
  // dizüstü metali
  [
    ['#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff'],
    [P.metalSh, P.metal, P.shirtHi],
  ],
  // kulaklık, çerçeve
  [
    ['#0a0b13', '#181a28', '#292d41', '#414863', '#69718f', '#b0bbd4'],
    [P.setSh, P.set, P.setHi],
  ],
  // pantolon: uzak ve yakın bacak
  [
    ['#0c0c18', '#131426', '#1e2038', '#2b2f4d', '#3c4266', '#566088'],
    [P.farSh, P.far, P.far],
  ],
  [
    ['#0f0f1e', '#1a1b31', '#292c49', '#3c4266', '#566088', '#7682a8'],
    [P.pantsSh, P.pants, P.pantsHi],
  ],
  // gömlek ve kıvrık kol
  [
    ['#363a5e', '#5d668f', '#8c97bb', '#bcc7dd', '#e4eaf3', '#fffdf4'],
    [P.shirtSh, P.shirt, P.shirtHi],
  ],
  [
    ['#4a5078', '#7d88ad', '#aab5d0', '#dbe2ee', '#f6f7f6', '#ffffff'],
    [P.shirtSh, P.shirt, P.shirtHi],
  ],
  // ayakkabı, kemer, kravat
  [
    ['#120a0c', '#27151a', '#452428', '#6b3a36', '#97594a', '#d49a78'],
    [P.shoeSh, P.shoe, P.shoeHi],
  ],
  [
    ['#0e0809', '#23130f', '#3d211a', '#5b3426', '#84513a', '#c08a62'],
    [P.belt, P.belt, P.beltHi],
  ],
  [
    ['#25060f', '#470c1c', '#6d1629', '#952339', '#bf4452', '#ea8d86'],
    [P.tieSh, P.tie, P.tieHi],
  ],
  // ten, kirli sakal, yan saç
  [
    ['#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6'],
    [P.skinSh, P.skin, P.skinHi],
  ],
  [
    ['#4e2832', '#7c4448', '#a5695e', '#c88d79', '#dcab92', '#f0cdb2'],
    [P.stubSh, P.stub, P.stub],
  ],
  [
    ['#120f18', '#211b29', '#372d3e', '#524658', '#726578', '#988b9c'],
    [P.hair, P.hair, P.hairHi],
  ],
];
/** taban, kaş, gözlük ve ağız içinin koyuları mürekkebe; kâğıdın ve metalin kırık beyazları tek tona */
const SWAP: Record<string, string> = {
  '#0b0709': INK,
  '#17131c': INK,
  '#1d1723': INK,
  '#4e2328': INK,
  '#33090f': P.mouth,
  '#0c0e18': P.screen,
  '#4a4f66': P.set,
  '#9d9db0': P.metalSh,
  '#6d6a80': P.metalSh,
  '#c6c8d2': P.metal,
  '#d98a68': P.skinSh,
  '#8b94b2': P.setHi,
  '#6a1420': P.tieSh,
  '#ffd0cc': P.shirtHi,
  '#ff8088': '#ff7b81',
  '#dff2fa': P.shirtHi,
  '#e0f8e4': P.shirtHi,
  '#f0e2ff': P.shirtHi,
  '#ffe8c8': P.shirtHi,
  '#fffaf0': P.shirtHi,
  '#fbf9f2': P.shirtHi,
};
export const MUTE_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(MUTE_FRAMES).map(([k, f]) => [k, () => toInk(f() as InkFrame, RAMPS, MUTE_FOOT, SWAP)]),
);
