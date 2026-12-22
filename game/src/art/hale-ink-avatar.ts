import type { Pt } from './cel';
import { any, flip, InkPad, inLimb, inPoly, KEY, lee, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { HALE_PAL as P } from './hale-ink-figure';

/**
 * Neyse Hale'nin avatar karesi, mürekkep dili (64×72; çerçeve `INK_AVATAR`): HUD, kadro şeridi, Sicil, terfi kartı.
 * Büyük figürden küçültülmez; göz, kaş, burun ve ağız bu boyda elle yerleşir. Kimlik: ortadan ayrık düz sarı saç, siyah
 * kulaklık ve mor ışığı, ağır mor kapak, turkuaz iris yana bakar, koyu balıkçı yaka. Eşya yok.
 */
const EYE = ['..cccc..', '.vvvvvv.', '.VVVVVV.', 'llllllll', 'l.wwEIIw', '..wwIiw.'],
  EYE_B = ['..cccc..', '.vvvvvv.', '.VVVVVV.', 'llllllll', 'wwwEII.l', '.wwIiw..'],
  /** düz ve alçak: üzgün değil, umursamaz */
  BROW = ['bbbbbbb', '.....bb'],
  NOSE = ['h..', 'h.s', 'h.s', 'nnn'],
  MOUTH = ['.RR.RR.', 'mmmmmmm', '..rrr..', '.......', '..sss..'],
  AKEY: Record<string, string> = {
    ...KEY,
    c: '#b9786a',
    v: '#e6b093',
    V: '#c993a4',
    E: '#0e3438',
    I: '#1c827d',
    i: '#4fd0c0',
    b: '#8f6424',
    n: '#b06f57',
    s: P.skinSh,
    h: P.skinHi,
    m: '#7c3040',
    R: '#c4626d',
    r: '#e08e90',
  };
const poly = (...p: Pt[]) => inPoly(p),
  flipU = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  both = (p: Pt[]): Pt[] => [...p, ...flipU(p).reverse()];

export function haleInkAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 1, [0, 0], [mid, 0], 1);
  // arkada kalan saç
  pad.shape(
    poly(
      ...both([
        [12, 18],
        [16, 30],
        [16, 56],
      ]),
    ),
    P.hairLo,
  );
  // balıkçı yaka ve önü açık hırka: iki yan simetrik
  pad.shape(poly([-10, 50], [10, 50], [9, 73], [-9, 73]), P.neck, [
    [P.neckSh, (u) => u > 4],
    [P.neckHi, poly([-6, 54], [-4.6, 54], [-4.6, 70], [-6, 70])],
  ]);
  const SIDE: Pt[] = [
      [5, 49],
      [12, 50],
      [19, 52.4],
      [23.6, 55.6],
      [25.8, 61],
      [26.6, 73],
      [7.4, 73],
      [8.4, 60],
    ],
    r = poly(...SIDE);
  pad.shape(poly(...flipU(SIDE)), P.knit, [
    [P.knitHi, poly([-23, 58], [-19.6, 54.4], [-14, 52.6], [-15.4, 55], [-20, 57.4], [-22.4, 61])],
    [P.knitSh, poly([-30, 66], [-21.6, 64], [-20.6, 73], [-30, 73])],
  ]);
  pad.shape(r, P.knit, [
    [P.knitSh, (u) => u > 22.4],
    [P.rim, (u, y) => lee(r, 1.4, -0.4)(u, y) && u > 15],
  ]);
  pad.shape(poly([-6, 41], [6, 41], [7, 47], [7.4, 51.6], [-7.4, 51.6], [-7, 47]), P.neck, [
    [P.neckSh, (u, y) => u > 3 || y < 47.6],
    [P.neckHi, poly([-6, 48.6], [-4, 48.6], [-4, 51], [-6, 51])],
  ]);

  // ---- yüz
  const face = poly(
    ...both([
      [7, 17],
      [11, 21],
      [12.2, 27],
      [12.4, 32],
      [11.4, 37],
      [8.8, 41.4],
      [5, 44.8],
      [2, 46],
    ]),
  );
  pad.shape(face, P.skin, [
    [P.skinSh, lee(face, 1.5, -0.8)],
    [P.skinHi, poly([-5, 21], [-1.6, 20], [-2, 22.6], [-5, 23.4])],
  ]);
  // önde inen iki düz tutam
  for (const s of [-1, 1]) {
    const m = poly(
      [s * 12.4, 34],
      [s * 11, 41],
      [s * 9.6, 52],
      [s * 9, 69],
      [s * 16.8, 68.4],
      [s * 17, 54],
      [s * 16, 34],
    );
    pad.shape(m, P.hair, [
      [P.hairLo, (_, y) => y < 43],
      [
        P.hairMid,
        inLimb(
          [
            [s * 11.4, 46],
            [s * 11, 73],
          ],
          0.6,
        ),
      ],
      [
        P.hairHi,
        s < 0
          ? inLimb(
              [
                [-15, 46],
                [-15.4, 64],
              ],
              0.9,
            )
          : inLimb(
              [
                [12.8, 46],
                [12.6, 60],
              ],
              0.5,
            ),
      ],
      ...(s > 0 ? ([[P.rim, lee(m, 1.2)]] as [string, (x: number, y: number) => boolean][]) : []),
    ]);
  }
  pad.stamp(mid - 12, 27, EYE, AKEY).stamp(mid + 4, 27, EYE_B, AKEY);
  pad.stamp(mid - 11, 25, BROW, AKEY).stamp(mid + 4, 24, flip(BROW), AKEY);
  pad.stamp(mid - 1, 33, NOSE, AKEY);
  pad.stamp(mid - 4, 39, MOUTH, AKEY);
  // tepe: ortadan ayrık iki perde
  const inner: Pt[] = [
      [0.4, 18.4],
      [3.4, 19.8],
      [7, 22.6],
      [10, 26],
      [11.8, 30],
      [12.4, 37],
    ],
    outer: Pt[] = [
      [15.6, 37],
      [15.6, 27],
      [14.6, 20.6],
      [12, 15.8],
      [8, 12.4],
      [3, 11],
    ],
    crown = poly(...inner, ...outer, ...flipU(outer).reverse(), ...flipU(inner).reverse());
  pad.shape(crown, P.hair, [
    [
      P.hairMid,
      any(
        poly(
          [-1.4, 13],
          [-6.6, 16],
          [-11, 21.6],
          [-13, 29],
          [-11.8, 29],
          [-9, 22.4],
          [-5, 18.4],
          [-1.4, 16.6],
        ),
        poly([2, 13], [8, 15.6], [12, 21], [13.6, 28], [12.4, 28], [10, 22], [6, 18], [2, 15.6]),
      ),
    ],
    [P.hairHi, poly([-12.6, 24], [-11, 19], [-7, 15], [-3.6, 13.4], [-6, 17], [-9.4, 20], [-11.4, 26])],
    [P.hairHi, poly([3.4, 17.4], [6, 19.4], [8.6, 22.6], [7.2, 22.6], [5, 20.4], [3, 18.8])],
    [P.rim, (u, y) => u > 6 && y < 26 && !crown(u + 1.2, y - 0.6)],
    [P.hairLo, poly([-0.6, 10], [0.6, 10], [0.6, 19], [-0.6, 19])],
  ]);
  // kulaklık
  const arc: Pt[] = [
      [-17, 28],
      [-16.8, 21],
      [-14.4, 14.6],
      [-10, 10.2],
      [-5, 8.2],
      [0, 7.6],
      [5, 8.2],
      [10, 10.2],
      [14.4, 14.6],
      [16.8, 21],
      [17, 28],
    ],
    band = inLimb(arc, 1.9);
  pad.shape(band, P.can, [
    [P.canSh, (u) => u > 0],
    [
      P.canHi,
      inLimb(
        [
          [-16.6, 20],
          [-14.4, 14.4],
          [-10, 9.8],
          [-5, 7.8],
        ],
        0.6,
      ),
    ],
    [
      P.rim,
      inLimb(
        [
          [6, 7.4],
          [11, 9.6],
          [15.4, 14],
          [17.8, 20.4],
        ],
        0.7,
      ),
    ],
  ]);
  for (const s of [-1, 1]) {
    pad.shape(
      poly([s * 12.6, 27.4], [s * 15, 26], [s * 15.6, 33], [s * 15, 41], [s * 12.8, 39.6], [s * 12.2, 33]),
      P.canSh,
    );
    const cup = poly(
      [s * 15, 25.6],
      [s * 18.6, 25.8],
      [s * 20.8, 28.6],
      [s * 21.4, 33],
      [s * 20.8, 38.6],
      [s * 18.6, 41.6],
      [s * 15, 41.6],
    );
    pad.shape(cup, P.can, [
      [P.canSh, lee(cup, 0, 2)],
      s < 0
        ? [P.canHi, poly([-20, 29.6], [-18.4, 27], [-17, 27], [-18.6, 29], [-19.4, 31])]
        : [P.rim, lee(cup, 1.2)],
    ]);
    const x = mid + (s < 0 ? -18 : 17);
    for (let y = 30; y < 38; y++) pad.px(y < 34 ? P.ledHi : P.led, x, y);
  }
  return pad.frame(1, [1, 1]);
}
export const HALE_INK_AVATAR: Record<string, () => InkFrame> = { hale_avatar: haleInkAvatar };
