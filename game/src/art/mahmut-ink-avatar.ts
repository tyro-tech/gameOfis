import type { Pt } from './cel';
import { any, flip, INK, InkPad, inLimb, inPoly, KEY, lee, type InkFrame, type Mask } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { MAHMUT_PAL as P } from './mahmut-ink-figure';

/**
 * EYT Mahmut'un avatar karesi, mürekkep dili (64×72; çerçeve `INK_AVATAR`): HUD, kadro şeridi, Sicil, terfi kartı. Büyük
 * figürden küçültülmez; kaş, göz, burun ve ağız bu boyda elle yerleşir. Kimlik: kalın düz sol kaş, kaldırılmış sağ kaş,
 * kirli sakal lekesi, geriye taranmış saç, açık yaka. Eşya yok.
 */
const EYE = ['..ccccc..', '.vvvvvvv.', 'lllllllll', '.wwEEIww.', '..wIIiw..'],
  EYE_B = ['..ccccc..', '.vvvvvvv.', 'lllllllll', '.wwEEIww.', '..wIIiw..'],
  BROW = ['..bbbbbbb', 'bbbbbbbbb', '.bbbb....'],
  /** kaldırılmış: kavisli, iki satır yukarıda */
  BROW_UP = ['..bbbb..', '.bbbbbbb', 'bbb..bbb'],
  NOSE = ['h..s', 'h..s', 'h..s', 'n..n', '.nn.'],
  MOUTH = ['.......l', '.RRRRll.', 'lllll...', '.rrr....', '........', '..ss....'],
  AKEY: Record<string, string> = {
    ...KEY,
    v: '#d6976c',
    s: P.skinSh,
    h: P.skinHi,
    R: '#a9574c',
    r: '#d0806c',
    n: '#5d2f26',
  };
const poly = (...p: Pt[]) => inPoly(p),
  both = (p: Pt[]): Pt[] => [
    ...p,
    ...p
      .slice()
      .reverse()
      .map(([u, y]): Pt => [-u, y]),
  ];

export function mahmutInkAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 1, [0, 0], [mid, 0], 1),
    // omuzlar: iki yan simetrik, dolgun
    side = (s: 1 | -1) =>
      poly(
        ...(
          [
            [0, 60],
            [9, 46],
            [15, 47.4],
            [22, 50],
            [26.6, 54],
            [29, 60],
            [30, 73],
            [0, 73],
          ] as Pt[]
        ).map(([u, y]): Pt => [u * s, y]),
      ),
    r = side(1);
  // boyun, açık yaka
  pad.shape(poly([-10, 38], [10, 38], [10, 50], [0, 62], [-10, 50]), P.skinSh, [
    [P.stubSh, (_, y) => y < 48],
    [P.skin, poly([2, 51], [7, 49], [0, 61], [-2, 61])],
  ]);
  pad.shape(side(-1), P.shirt, [
    [P.shirtHi, poly([-25, 56], [-19, 51], [-14, 50], [-15, 53], [-21, 56], [-25, 61])],
    [P.shirtSh, poly([-33, 65], [-25, 63], [-24, 73], [-33, 73])],
  ]);
  pad.shape(r, P.shirt, [
    [P.shirtSh, (u) => u > 25.4],
    [P.rim, (u, y) => lee(r, 1.4, -0.4)(u, y) && u > 16],
  ]);
  for (const s of [-1, 1])
    pad.shape(
      inLimb(
        [
          [s * 22, 57],
          [s * 23.6, 62],
          [s * 24.6, 73],
        ],
        0.5,
      ),
      INK,
      [],
      0,
    );
  pad.shape(poly([-2.4, 60], [2.6, 60], [2.6, 73], [-2.4, 73]), P.shirtHi, [[P.shirt, (u) => u > 0]]);
  for (const y of [64, 69]) pad.px(INK, mid, y);
  pad.shape(poly([9.4, 43], [14, 47.6], [12, 56], [1.6, 59], [6.6, 51]), P.collarSh, [
    [P.collar, poly([9, 42], [11.4, 45], [8.4, 53], [3, 59], [1, 59], [6, 51])],
  ]);
  pad.shape(poly([-9.4, 43], [-14, 47.6], [-12, 56], [-1.6, 59], [-6.6, 51]), P.collar, [
    [P.collarSh, poly([-14, 54], [-8, 55], [-2, 57], [-1, 60], [-14, 60])],
  ]);

  // ---- baş
  pad.shape(
    poly(
      ...both([
        [13.4, 32],
        [14, 28],
        [14, 20],
        [8, 16],
      ]),
    ),
    P.hair,
  );
  const face = poly(
    ...both([
      [6, 17],
      [11.6, 20],
      [12.6, 26],
      [13.4, 32],
      [13.4, 37],
      [11.8, 41.4],
      [8, 45],
      [4, 46.2],
    ]),
  );
  pad.shape(face, P.skin, [
    [P.skinSh, lee(face, 1.6, 0)],
    [P.skinHi, poly([-7, 22], [-2, 21.6], [-2, 24], [-7, 24.6])],
  ]);
  const beard = poly(
    [-16, 31.4],
    [-12, 33],
    [-10.6, 36.6],
    [-7, 39],
    [-5.4, 42.4],
    [-2, 44.2],
    [2, 44.2],
    [5.4, 42.4],
    [7, 39],
    [10.6, 36.6],
    [12, 33],
    [16, 31.4],
    [16, 47],
    [-16, 47],
  );
  pad.spot(beard, P.stub, [P.skin, P.skinHi]).spot(beard, P.stubSh, [P.skinSh]);
  pad.spot((u, y) => beard(u, y) && y > 45, P.stubSh, [P.stub]);
  for (const [u, y] of [
    [-12, 36],
    [-10, 39],
    [-8, 42],
    [-3, 45],
    [3, 45],
    [7, 42],
    [9, 39],
    [11, 36],
  ])
    pad.px(P.dot, mid + u, y);
  // favori ve kulak
  for (const s of [-1, 1]) {
    pad.shape(
      poly([s * 14.4, 21], [s * 10.8, 21], [s * 11.6, 27], [s * 12.6, 32], [s * 14.4, 32]),
      P.hair,
      [],
      0,
    );
    const ear = poly(
      [s * 13.4, 27.4],
      [s * 15.6, 27],
      [s * 16.4, 28.6],
      [s * 16.4, 32.6],
      [s * 15, 35.6],
      [s * 13.4, 35],
    );
    pad.shape(
      ear,
      s < 0 ? P.skin : P.skinSh,
      s > 0 ? [[P.rim, lee(ear, 1)]] : [[P.skinSh, poly([-15, 29], [-14, 29], [-14, 33], [-15, 33])]],
    );
  }
  const crown = poly(
    [-14, 26],
    [-14.4, 21],
    [-13.4, 16.6],
    [-10.4, 12.8],
    [-6, 11],
    [5, 11],
    [10, 12.6],
    [13.4, 16.6],
    [14.4, 21],
    [14, 26],
    [12, 26],
    [11, 22],
    [8.6, 20.4],
    [-8.6, 20.4],
    [-11, 22],
    [-12, 26],
  );
  const strand = (x: number): Mask =>
    poly([x, 20], [x + 2, 20], [x + 3, 17], [x + 6.4, 14], [x + 10, 13], [x + 5, 13], [x + 1.4, 16]);
  pad.shape(crown, P.hair, [
    [
      P.hairMid,
      any(
        strand(-8),
        strand(-3.6),
        strand(0.8),
        poly([4.6, 20], [6.6, 20], [8, 18], [11, 17.6], [11, 16.6], [7, 16.6]),
        poly([-13.4, 25], [-12.2, 25], [-11.4, 20], [-9, 16], [-11.6, 17]),
      ),
    ],
    [P.hairHi, poly([-11, 18.6], [-9.6, 15], [-6, 12.8], [-4, 12.8], [-7.4, 16], [-9, 19])],
    [P.rim, (u, y) => u > 6 && !crown(u + 1, y - 0.7)],
  ]);
  pad.spot((u, y) => Math.abs(u) > 11.4 && Math.abs(u) < 13.6 && y > 24 && y < 28, P.hair, [INK]);
  // ---- yüz: elle
  pad.stamp(mid - 11, 29, EYE, AKEY).stamp(mid + 2, 29, EYE_B, AKEY);
  pad.stamp(mid - 11, 26, BROW, AKEY).stamp(mid + 2, 23, flip(BROW_UP), AKEY);
  pad.stamp(mid - 2, 33, NOSE, AKEY);
  pad.stamp(mid - 4, 39, MOUTH, AKEY);
  return pad.frame(1, [1, 1]);
}
export const MAHMUT_INK_AVATAR: Record<string, () => InkFrame> = { mahmut_avatar: mahmutInkAvatar };
