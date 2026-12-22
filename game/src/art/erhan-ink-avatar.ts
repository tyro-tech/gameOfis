import type { Pt } from './cel';
import { any, flip, InkPad, inLimb, inPoly, KEY, lee, type InkFrame, type Mask } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { ERHAN_PAL as P } from './erhan-ink-figure';

/**
 * Lodos Erhan'ın avatar karesi, mürekkep dili (64×72; çerçeve `INK_AVATAR`): HUD, kadro şeridi, Sicil, terfi kartı.
 * Büyük figürden küçültülmez; göz, kaş, burun ve ağız bu boyda elle yerleşir. Kimlik: sola savrulan kumral saç, uzun dar
 * sakalsız yüz, ela göz, ensede yeşil kapüşon ve beyaz ipler. Eşya yok.
 */
const EYE = ['..ccccc..', '.vvvvvvv.', 'lllllllll', '.wwwEEIw.', '..wwIiw..'],
  EYE_B = ['..ccccc..', '.vvvvvvv.', 'lllllllll', '.wwwEEIw.', '..wwIiw..'],
  BROW = ['..bbbbbb', 'bbbbbbbb'],
  /** kaldırılmış */
  BROW_UP = ['..bbbbb.', '.bbbbbbb', 'bb....bb'],
  NOSE = ['h..s', 'h..s', 'h..s', 'n..n', '.nn.'],
  MOUTH = ['......ll', '.RRRlll.', 'llll....', '.rrr....', '........', '..ss....'],
  AKEY: Record<string, string> = {
    ...KEY,
    c: '#b06c48',
    v: '#dfa67c',
    s: P.skinSh,
    h: P.skinHi,
    b: '#6f451e',
    E: '#2a1a0c',
    I: '#7a5a1e',
    i: '#c79a3c',
    R: '#b0604f',
    r: '#d98a76',
    n: '#6b3a28',
  };
const poly = (...p: Pt[]) => inPoly(p),
  flipU = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  both = (p: Pt[]): Pt[] => [...p, ...flipU(p).reverse()];
/** kökten uca incelen tutam */
const lock = (a: Pt, b: Pt, c: Pt, r: number): Mask => {
  const q = Array.from({ length: 15 }, (_, i): [number, number, number] => {
    const t = i / 14,
      g = (k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * b[k] + t * t * c[k];
    return [g(0), g(1), 0.5 + (r - 0.5) * (1 - t) ** 0.72];
  });
  return (x, y) => q.some(([u, v, w]) => (x - u) ** 2 + (y - v) ** 2 <= w * w);
};

export function erhanInkAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 1, [0, 0], [mid, 0], 1);
  // ensedeki kapüşon
  const ring = poly(
    ...both([
      [9, 37],
      [15.4, 39],
      [18.6, 43.4],
      [19, 50],
      [12, 56],
    ]),
  );
  pad.shape(ring, P.hood, [
    [P.hoodHi, poly([-18.6, 49], [-17.6, 43.6], [-14.6, 40.4], [-12, 39.6], [-15, 43], [-16.6, 49])],
    [P.hoodSh, (u) => u > 12],
    [P.rim, (u, y) => u > 10 && lee(ring, 1.3, 0.3)(u, y)],
    [
      P.hoodIn,
      poly(
        ...both([
          [8, 41],
          [13, 43.4],
          [14, 50],
          [6, 56],
        ]),
      ),
    ],
  ]);
  // omuzlar: iki yan simetrik
  const SIDE: Pt[] = [
      [0, 54],
      [8, 50],
      [15, 50],
      [21.4, 52.4],
      [25.4, 56],
      [27.4, 62],
      [28.2, 73],
      [0, 73],
    ],
    r = poly(...SIDE);
  pad.shape(any(r, poly(...flipU(SIDE))), P.hood, [
    [P.hoodHi, poly([-24.6, 59], [-20.6, 54.8], [-15, 52.8], [-16.4, 55.4], [-21, 58], [-23.6, 62])],
    [P.hoodSh, poly([-31, 67], [-23, 65], [-22, 73], [-31, 73])],
    [P.hoodSh, (u) => u > 23.6],
    [P.rim, (u, y) => lee(r, 1.4, -0.4)(u, y) && u > 15],
  ]);
  pad.shape(poly([-7.4, 40], [7.4, 40], [8, 50], [0, 58], [-8, 50]), P.skinSh, [
    [P.skin, poly([-8, 49], [-4, 49], [0, 58], [-8, 58])],
  ]);
  const roll: Pt[] = [
    [17.6, 47],
    [15.4, 52],
    [8, 57],
    [1, 61.4],
    [-0.6, 58.6],
    [4.4, 53],
    [10.6, 48.4],
    [13.6, 44.6],
  ];
  pad.shape(poly(...flipU(roll)), P.hood, [
    [
      P.hoodHi,
      inLimb(
        [
          [-15, 47.6],
          [-12.6, 50.4],
          [-6, 55],
        ],
        0.8,
      ),
    ],
  ]);
  pad.shape(poly(...roll), P.hood, [
    [P.hoodSh, lee(poly(...roll), 1, 1.2)],
    [P.rim, (u, y) => u > 13 && lee(poly(...roll), 1.2)(u, y)],
  ]);
  for (const [a, b] of [
    [-6, -9],
    [5, 2.4],
  ])
    pad.shape(
      inLimb(
        [
          [a, 58],
          [a - 0.6, 62],
          [b, 66.4],
        ],
        0.9,
      ),
      P.cord,
    );

  // ---- yüz: uzun, dar
  const face = poly(
    ...both([
      [6, 16],
      [10.6, 20],
      [11.6, 26],
      [11.8, 32],
      [11.4, 37.4],
      [9.6, 41.6],
      [6.4, 45],
      [3, 46.4],
    ]),
  );
  pad.shape(face, P.skin, [
    [P.skinSh, lee(face, 1.5, -0.4)],
    [P.skinSh, poly([12, 35], [9, 37], [6.6, 43], [8.6, 44], [12, 39])],
    [P.skinHi, poly([-8, 21.6], [-3, 20.4], [-3, 23], [-8, 24.4])],
  ]);
  for (const s of [-1, 1]) {
    const ear = poly(
      [s * 11.8, 28],
      [s * 14, 27.4],
      [s * 15, 29],
      [s * 14.8, 33],
      [s * 13.4, 35.6],
      [s * 11.8, 35],
    );
    pad.shape(
      ear,
      s < 0 ? P.skin : P.skinSh,
      s > 0 ? [[P.rim, lee(ear, 1)]] : [[P.skinSh, poly([-14, 29.6], [-13, 29.6], [-13, 33], [-14, 33])]],
    );
  }
  pad.stamp(mid - 11, 28, EYE, AKEY).stamp(mid + 2, 28, EYE_B, AKEY);
  pad.stamp(mid - 11, 25, BROW, AKEY).stamp(mid + 3, 23, flip(BROW_UP), AKEY);
  pad.stamp(mid - 2, 32, NOSE, AKEY);
  pad.stamp(mid - 4, 39, MOUTH, AKEY);

  // ---- saç: rüzgâr sola
  const top: Pt[] = [
      [12.4, 29],
      [13.4, 23],
      [12.8, 17.6],
      [10.4, 13.6],
      [6, 11.4],
      [0, 11],
    ],
    crown = poly(
      ...top,
      ...flipU(top).reverse(),
      [-10.8, 29],
      [-10.6, 24],
      [-9, 21.4],
      [9, 20.6],
      [10.6, 24],
      [10.8, 29],
    ),
    L: Mask[] = [
      lock([-9, 19], [-14, 21], [-19.6, 26.4], 2.8),
      lock([-7, 17], [-15, 17.4], [-22.6, 20.4], 3.1),
      lock([9, 15], [0, 5.4], [-14, 7], 4),
      lock([5, 16], [-7, 8], [-21.4, 9.6], 4),
      lock([0, 17], [-10, 12.4], [-24, 15], 3.6),
      lock([10, 19.6], [5, 17], [-3.4, 21.8], 2.5),
      lock([3, 19], [-3, 17.4], [-10.6, 23], 2.6),
    ],
    R = [2.8, 3.1, 4, 4, 3.6, 2.5, 2.6],
    tones = [P.hair, P.hairMid, P.hairHi] as string[],
    all = any(crown, ...L);
  pad.shape(all, P.hair);
  pad.spot((u, y) => crown(u, y) && Math.abs(u) > 10.4 && y > 18, P.hairMid, tones);
  L.forEach((m, i) => {
    pad.spot((u, y) => m(u, y - 1) && !m(u, y) && u < (i < 5 ? 2 : 6), P.hairLo, tones);
    pad.spot(m, P.hair, [...tones, P.hairLo]);
    pad.spot((u, y) => m(u, y) && !m(u, y + R[i] * 0.7), P.hairMid, tones);
  });
  for (const p of [
    [
      [2, 9],
      [-5, 8.4],
      [-12, 8],
    ],
    [
      [-4, 11.6],
      [-10, 10.6],
      [-17, 10.8],
    ],
    [
      [-7, 14.4],
      [-13, 14],
      [-19, 14.8],
    ],
    [
      [2, 17.6],
      [-2.6, 18],
      [-7, 20.4],
    ],
  ] as Pt[][])
    pad.spot(inLimb(p, 0.55), P.hairHi, [P.hair]);
  pad.spot((u, y) => u > 5 && y < 27 && !all(u + 1.2, y - 0.6), P.rim, [...tones, P.hairLo]);
  return pad.frame(1, [1, 1]);
}
export const ERHAN_INK_AVATAR: Record<string, () => InkFrame> = { erhan_avatar: erhanInkAvatar };
