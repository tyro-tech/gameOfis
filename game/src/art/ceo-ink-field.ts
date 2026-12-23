import { INK, toInk, type InkRamp } from './boss-ink-kit';
import { CEO_FOOT, CEO_FRAMES, CEO_SKINS } from './ceo-art';
import type { Tones } from './cel';
import { CEO_INK_PAL as P } from './ceo-ink-figure';
import type { InkFrame } from './pinar-ink';

/**
 * CEO saha seti, mürekkep dilinde (72×72; adlar `CEO_FRAMES` ile aynı: `gm` + Yönetim Kurulu `gmk1..3`). Çizim, duruş,
 * saldırı kareleri ve uyarı renkleri bugünkü; yalnız `ceo-art.ts`'in altı tonlu rampaları iki ton + tek lekeye iner,
 * renkli iç çizgiler mürekkep olur. CEO figürün paletini, kurul üyeleri kendi kumaşlarını kullanır.
 */
const COMMON: InkRamp[] = [
  // ayakkabı, kemer, telefon kılıfı, altın düğme, rozet
  [
    ['#050509', '#0c0c13', '#171822', '#282a3a', '#50566e', '#c3cbdd'],
    [P.farSh, P.shoe, P.shoeHi],
  ],
  [
    ['#07070b', '#101018', '#1b1c28', '#2c2e40', '#474b62', '#8890a8'],
    [P.farSh, P.shoe, P.shellHi],
  ],
  [
    ['#05070c', '#0b0e18', '#161a28', '#262c3e', '#4a536c', '#98a4bf'],
    [P.lens, P.shell, P.shellHi],
  ],
  [
    ['#4e2c08', '#8a5410', '#c4861a', '#eeb92c', '#ffdf66', '#fff6c0'],
    [P.tieSh, P.tie, P.tieHi],
  ],
  [
    ['#4c0a1a', '#8a1730', '#c02a42', '#ea4257', '#ff7b81', '#ffc2b8'],
    [P.glowSh, P.badge, P.badgeHi],
  ],
  // ten, gümüş saç, gömlek
  [
    ['#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6'],
    [P.skinSh, P.skin, P.skinHi],
  ],
  [
    ['#2f3142', '#555a70', '#7f869c', '#abb2c3', '#d3d8e3', '#ffffff'],
    [P.hairSh, P.hair, P.hairHi],
  ],
  [
    ['#4a5078', '#8088a8', '#b0b9d0', '#dfe4ee', '#f8f8f6', '#ffffff'],
    [P.shirtSh, P.shirt, P.white],
  ],
];
/** Gözlük, ceket dikişi, ağız ve kaşın koyuları mürekkebe; ekranın mavileri iki tona. Işık ve halka renkleri kalır. */
const SWAP: Record<string, string> = {
  '#07080e': INK,
  '#030305': INK,
  '#05050a': INK,
  '#17131c': INK,
  '#3c3f52': INK,
  '#33090f': P.mouth,
  '#6a1420': P.mouth,
  '#fffdf6': P.white,
  '#f4fbff': P.white,
  '#c3cfdc': P.shirtSh,
  '#7fa9c9': P.skySh,
  '#93b7d3': P.skySh,
  '#8f99b4': P.shoeHi,
  '#8d9bbd': P.gloss,
  '#5d668f': P.metalSh,
  '#3a4258': P.shell,
  '#8d93a8': P.hair,
  '#ff7a78': P.glowHi,
  '#ffc2b8': '#ffc2b8',
  '#c02a42': '#c02a42',
  '#ffffff': P.white,
};
const hex = (r: Tones) => r.map((n) => '#' + n.toString(16).padStart(6, '0'));
const ramp = (r: Tones, to: [string, string, string]) => [hex(r), to] as unknown as InkRamp;
/** kendi kumaşının gölgesi, tabanı ve parlağı */
const own = (r: Tones, hi = 5) => ramp(r, [hex(r)[2], hex(r)[3], hex(r)[hi]]);
const SKINS: Record<string, InkRamp[]> = Object.fromEntries(
  Object.entries(CEO_SKINS).map(([id, k]) => [
    id,
    id === 'gm'
      ? [
          ...COMMON,
          ramp(k.lining, [P.liningSh, P.lining, P.liningHi]),
          ramp(k.leg, [P.farSh, P.suitSh, P.suit]),
          ramp(k.lapel, [P.lapSh, P.lap, P.lapHi]),
          ramp(k.suit, [P.suitSh, P.suit, P.suitHi]),
        ]
      : [...COMMON, own(k.hair), own(k.wear), own(k.lining), own(k.leg, 4), own(k.lapel), own(k.suit)],
  ]),
);
/** `CEO_FRAMES` ile aynı 228 ad (dört kıyafet × 57 kare). */
export const CEO_INK_FRAMES: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(CEO_FRAMES).map(([k, f]) => [
    k,
    () => toInk(f() as InkFrame, SKINS[/^gmk\d/.exec(k)?.[0] ?? 'gm'], CEO_FOOT, SWAP),
  ]),
);
