import type { Cel, Pt } from './cel';
import {
  at,
  bossPad,
  fillQuad,
  finish,
  inkEntrance,
  INK,
  lerp,
  quadUv,
  stamp,
  taper,
  type Joint,
  type Node,
  type Quad,
  type Spot,
} from './boss-ink-kit';
import { any, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';
import { SIZI_ENTRANCE } from './sizi-entrance';

/**
 * Sizi Ararız, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı adam, aynı
 * hareket: iskelet ve kare sırası `sizi-entrance.ts` ile birebir, tuval iki katı (240×280; ayak tabanı 268).
 * Özgeçmişinizi okur, kapağı kapatır, kapak telefonun kablosunu keser; ayakları ve gülümsemesi hiç oynamaz, yalnız
 * gözleri ilk kez açılır. Kimlik: mavi-gri takım, koyu mavi kravat, yan ayrımlı kusursuz saç, askıda yazısız yaka
 * kartı, renkli sekmeli mavi dosya, kesik kablolu ahize. Hiçbir kâğıtta yazı yok. `S` 1: büst (64×72).
 */
export const SIZI_INK_PAL = {
  skin: '#f0bd96',
  skinSh: '#c78767',
  skinHi: '#ffe4c8',
  nose: '#8d4f3c',
  shade: '#8e6564',
  shadeSh: '#5f4655',
  hair: '#292c42',
  hairSh: '#1b1d2d',
  hairMid: '#474d6c',
  hairHi: '#98a1c6',
  suit: '#747da6',
  suitSh: '#4e567c',
  suitLo: '#363c5b',
  suitHi: '#abb4d4',
  lapel: '#5d668d',
  lapelSh: '#434a6e',
  pants: '#5a628a',
  pantsSh: '#3e4568',
  pantsHi: '#8891b8',
  far: '#3e4568',
  farSh: '#2a2f4b',
  shoe: '#2d2b37',
  shoeSh: '#1c1b23',
  shoeHi: '#a9a8bb',
  shirt: '#e6eaf5',
  shirtSh: '#abb4d4',
  shirtHi: '#ffffff',
  tie: '#2f3a92',
  tieSh: '#1c2362',
  tieHi: '#6474e6',
  blue: '#7485f7',
  blueSh: '#4a57c4',
  blueLo: '#2f3a92',
  blueHi: '#b9c3ff',
  phone: '#2a2f4b',
  phoneSh: '#1b1d2d',
  phoneHi: '#9ba8d6',
  cord: '#6977b8',
  cordSh: '#38427c',
  cordHi: '#ccd5fb',
  page: '#f7f3e8',
  pageSh: '#cbc4b0',
  rule: '#9a927e',
  glow: '#7a8cff',
  glowHi: '#d8dfff',
  copper: '#ffb45e',
  spark: '#fff1c4',
  mouth: '#4a0d18',
  tongue: '#d8606a',
} as const;
const P = SIZI_INK_PAL;
const TABS = ['#ffd84d', '#5be0a3', '#ff7d8e'],
  TABS_SH = ['#c9951f', '#2f9f73', '#c04a62'];

/** `smile`: kısık yay (bakış okunmaz); `peek` aralık; `slit` gölgede aralık (bakış kesiti); `open` ilk kez açık */
type Eyes = 'smile' | 'peek' | 'slit' | 'open';
export interface SiziRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  /** ağzın açıklığı (birim): 0 sabit gülümseme; köşeler hiç oynamaz */
  jaw: number;
  /** dosyayı tutan kol (izleyicinin solu): dirsek, el */
  L: [Pt, Pt];
  /** ahizeyi tutan kol: dirsek */
  R: Pt;
  /** yaka kartının savruluşu, ceket eteğinin açılması */
  sway: number;
  hem: number;
  /** ahizeden çıkan kablo; `cut` ise ucu kesik ve kıvılcımlı; `cordBack` kolun arkasından geçer */
  cord: Pt[];
  cut?: boolean;
  cordBack?: boolean;
  /** kesilen kablonun yerde kalan parçası (ilk nokta kesik uç) */
  tail?: Pt[];
  /** açık dosya: sol ve sağ kapak (sü, sağü, sağa, sola); sırt ortak kenar */
  open?: [Quad, Quad];
  /** kapalı dosya: ön kapak ve kalınlığın kayması */
  shut?: { q: Quad; thick: Pt };
  /** en arkada (kapağın ışığı, büstte dosya yığını) */
  under?(pad: InkPad): void;
}
const fine = (pad: InkPad) => pad.k > 1;
const pleat = (pad: InkPad, c: string, only: string[], ...n: Node[]) => pad.spot(taper(...n), c, only);
/** dörtgenin içinde (s, t) ∈ [0,1]² noktası */
const on = (q: Quad, s: number, t: number): Pt => lerp(lerp(q[0], q[1], s), lerp(q[3], q[2], s), t);
const inset = (q: Quad, a: number, b: number, c: number, d: number): Quad => [
  on(q, a, b),
  on(q, 1 - c, b),
  on(q, 1 - c, 1 - d),
  on(q, a, 1 - d),
];
const move = (q: Quad, x: number, y: number) => q.map((p) => [p[0] + x, p[1] + y]) as Quad;

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, foot: Pt, dir: number, far = false) {
  const [x, y] = foot,
    knee = lerp(hip, foot, 0.5),
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    // sivri, cilalı ayakkabı: burun dışa
    shoe = inPoly(
      smooth([
        q(-6, -8),
        q(3.6, -8),
        q(9, -5.6),
        q(14.2, -2.8),
        q(14.8, -0.8),
        q(13.4, 0),
        q(-6.4, 0),
        q(-7, -3.6),
      ]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 3],
    [P.shoeHi, taper([...q(5, -5.8), 0.4], [...q(8, -4.6), 0.7], [...q(10.4, -3.6), 0.3])],
    [INK, (_, b) => b > y - 1],
  ]);
  const tube = taper([...hip, 8], [...knee, 6.8], [x, y - 7, 6.2], [x, y, 6.2]),
    m: Mask = (a, b) => b < y - 5.4 && tube(a, b),
    base = far ? P.far : P.pants,
    sh = far ? P.farSh : P.pantsSh,
    only = [base, P.pantsHi];
  pad.shape(m, base, [
    [sh, lee(m, 4, 0)],
    ...(far
      ? []
      : [
          [
            P.pantsHi,
            taper([hip[0] - 1, hip[1] + 8, 0.3], [knee[0] - 1.4, knee[1], 0.7], [x - 1.4, y - 6, 0.6]),
          ] as Spot,
        ]),
  ]);
  pleat(
    pad,
    sh,
    only,
    [knee[0] - 6, knee[1] + 1.6, 0.3],
    [knee[0] - 1, knee[1] + 3.6, 0.9],
    [knee[0] + 4, knee[1] + 3, 0.4],
  );
  pleat(pad, sh, only, [x - 6, y - 9.4, 0.3], [x - 1, y - 7.6, 0.8], [x + 4, y - 9, 0.4]);
}

/** Ceket kolu + gömlek manşeti; `rim`: sağ kenarda mavi ışık. */
function sleeve(pad: InkPad, s: Pt, el: Pt, ha: Pt, rim = false) {
  const j = at(el, Math.atan2(ha[1] - el[1], ha[0] - el[0])),
    n = Math.hypot(ha[0] - el[0], ha[1] - el[1]),
    cuff = j.poly([n * 0.5, -4.5], [n * 0.84, -4.2], [n * 0.84, 4.2], [n * 0.5, 4.5]);
  pad.shape(cuff, P.shirtHi, [[P.shirtSh, lee(cuff, 2.6, 1.6)]]);
  const up = taper([...s, 7.6], [...lerp(s, el, 0.5), 6.7], [...el, 5.8]),
    fore = taper([...el, 5.8], [...j.p(n * 0.36, 0), 5.5], [...j.p(n * 0.66, 0), 5]),
    flat = j.m((u) => u < n * 0.66),
    m: Mask = (x, y) => up(x, y) || (fore(x, y) && flat(x, y));
  pad.shape(m, P.suit, [
    [P.suitSh, lee(m, 3.4, 1.8)],
    [P.suitHi, (x, y) => !m(x - 2.8, y - 2) && m(x - 1, y - 0.8)],
    ...(rim ? [[P.glow, (x, y) => !m(x + 1, y - 0.2) && x > s[0] + 3] as Spot] : []),
  ]);
  const only = [P.suit, P.suitHi],
    d = lerp(s, el, 0.72);
  pleat(pad, P.suitSh, only, [d[0] - 5, d[1] - 2.6, 0.3], [d[0], d[1] + 0.6, 1.1], [d[0] + 5, d[1], 0.4]);
  // dirsek kırığı: iki parçanın birleştiği yerde kısa mürekkep
  const inner = lerp(s, ha, 0.5),
    c = lerp(el, inner, 4.6 / (Math.hypot(inner[0] - el[0], inner[1] - el[1]) || 1));
  pad.spot(taper([...lerp(el, c, 0.1), 0.3], [...lerp(el, c, 1), 0.7]), P.suitLo, [
    P.suit,
    P.suitSh,
    P.suitHi,
  ]);
  if (fine(pad))
    pad.spot(j.limb([n * 0.58, -4.8, 0.3], [n * 0.58, 4.8, 0.3]), P.suitLo, [P.suit, P.suitSh, P.suitHi]);
}

// ---------- gövde
function torso(pad: InkPad, r: SiziRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    e = r.hem,
    body = T.soft(
      [-7, -5],
      [-17, -1.8],
      [-22.4, 5],
      [-19.6, 16],
      [-17.2, 27],
      [-18.6 - e * 0.4, len],
      [-19.6 - e, len + 9],
      [-12, len + 11.4],
      [-3, len + 11.4],
      [4, len + 11.4],
      [13, len + 11.4],
      [20.4 + e, len + 9],
      [19.2 + e * 0.4, len],
      [17.6, 27],
      [20, 16],
      [22.4, 5],
      [17, -1.8],
      [8, -5],
    );
  pad.shape(body, P.suit, [
    [P.suitSh, T.m((u, v) => u > 11.6 - Math.sin(Math.max(0, v) * 0.13) * 2.4 && v > 4)],
    [P.suitHi, T.soft([-18.6, 1.4], [-11, -1.4], [-10.6, 2.4], [-16.6, 7.6], [-20, 8.4])],
    [P.suitHi, T.soft([-17.6, len + 2], [-14.6, len], [-15, len + 8], [-18.4, len + 8.6])],
  ]);
  const base = [P.suit, P.suitHi],
    pl = (c: string, o: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, o);
  // tek düğmeden açılan kıvrımlar, cepler, ön kapanış
  pl(P.suitSh, base, [-17.4, 12.6, 0.3], [-13, 15.4, 1], [-9.6, 14.6, 0.3]);
  pl(P.suitSh, base, [-3, 27, 0.4], [-9, 24, 1], [-14, 24, 0.3]);
  pl(P.suitSh, base, [-16, 31.4, 0.3], [-10, 30.4, 0.8], [-6, 28.6, 0.3]);
  pl(P.suitLo, [P.suitSh], [2, 28, 0.4], [9, 26, 0.9], [15, 27, 0.3]);
  pl(P.suitLo, [P.suitSh, P.suit, P.suitHi], [-1, 28, 0.35], [-2.4, len + 3, 0.35], [-4.4, len + 12, 0.35]);
  for (const [u0, u1, v0, v1] of [
    [6.6, 16.4, len - 4, len - 5],
    [-15.4, -8.4, len - 5, len - 4],
  ]) {
    pad.spot(T.poly([u0, v0], [u1, v1], [u1, v1 + 2.6], [u0, v0 + 2.6]), P.lapelSh, [
      P.suit,
      P.suitSh,
      P.suitHi,
    ]);
    pl(P.suitLo, [P.suit, P.suitSh, P.lapelSh], [u0, v0 + 2.8, 0.35], [u1, v1 + 2.8, 0.35]);
  }

  // boyun, gömlek, kravat
  const neck = T.limb([0.6, -10, 6], [0.4, 0, 6]);
  pad.shape(neck, P.skinSh, [[P.skin, T.poly([-7, -10], [-2.4, -10], [-1.6, 2], [-7, 2])]]);
  const shirt = T.poly([-8, -4.4], [7.6, -4.4], [5.6, 8], [-1.4, 25], [-7.4, 9]);
  pad.shape(shirt, P.shirt, [
    [P.shirtSh, T.m((u, v) => u > 1.4 - (v - 6) * 0.14)],
    [P.shirtHi, T.m((u) => u < -4)],
  ]);
  pad.shape(
    T.poly([-4.8, -5], [4, -5], [-0.8, 1.6]),
    P.skinSh,
    [[P.skin, T.poly([-6, -5], [-2, -5], [-1.4, 2])]],
    0,
  );
  const tie = T.soft([-2.6, 5], [1.4, 5], [2, 11], [2.8, 17.4], [-1, 24.4], [-4.8, 17.4], [-3.2, 11]);
  pad.shape(tie, P.tie, [
    [P.tieSh, lee(tie, 2, 0.6)],
    ...[9, 14.4, 19.8].map((v): Spot => [P.tieHi, T.limb([-5, v + 1.4, 0.5], [3, v - 1.8, 0.5])]),
  ]);
  const knot = T.soft([-3.8, 0.8], [2.4, 0.8], [1.6, 6.2], [-3, 6.2]);
  pad.shape(knot, P.tie, [
    [P.tieSh, lee(knot, 1.6, 0.8)],
    [P.tieHi, T.limb([-2.2, 2.2, 0.5], [-1.8, 4, 0.3])],
  ]);
  const cl = T.poly([-7.6, -7], [-3.4, -3], [-1.4, 2.2], [-6, 6.6], [-10, -1.2]),
    cr = T.poly([7, -7], [2.8, -3], [0.4, 2.2], [4.8, 6.6], [9.6, -1.2]);
  pad.shape(cl, P.shirtHi, [[P.shirtSh, lee(cl, 0.3, 1.4)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2, 1)]]);
  // yakalar: keskin çentik
  const ll = T.poly(
      [-10, -3.4],
      [-6.4, 6],
      [-1.6, 26],
      [-7.4, 20.4],
      [-15, 10.4],
      [-11.2, 7.4],
      [-14.6, 3.6],
    ),
    lr = T.poly([9.6, -3.4], [5.6, 6], [-0.4, 26], [6.4, 20.4], [14.4, 10.4], [10.6, 7.4], [14, 3.6]);
  pad.shape(ll, P.lapel, [
    [P.lapelSh, lee(ll, 1.6, 0.6)],
    [P.suitHi, (x, y) => !ll(x - 1.4, y) && ll(x - 0.4, y)],
  ]);
  pad.shape(lr, P.lapelSh, [[P.lapel, (x, y) => !lr(x - 2.4, y)]]);
  const btn = T.m(inOval(-1, 28.4, 1.3, 1.3));
  pad.shape(btn, P.suitLo, [[P.suitHi, T.m(inOval(-1.4, 28, 0.5, 0.5))]], fine(pad) ? 1 : 0);

  // askı + yazısız yaka kartı (fotoğraf karesi ve iki çizgi)
  const b = T.p(9 + r.sway, 17 - Math.abs(r.sway) * 0.35),
    lw = fine(pad) ? 1 : 0;
  for (const s of [
    taper([...T.p(8.4, -2.4), 0.8], [b[0] + 0.4, b[1], 0.8]),
    T.limb([-8.4, -2.4, 0.8], [-9.6, 7, 0.8]),
  ])
    pad.shape(s, P.blue, [[P.blueSh, lee(s, 0.8, 0)]], lw);
  const k = at(b, -r.sway * 0.05),
    clip = k.poly([-1.8, -1.4], [2.4, -1.4], [2.4, 1.6], [-1.8, 1.6]),
    card = k.poly([-5.4, 1], [5.8, 1], [5.8, 13.6], [-5.4, 13.6]);
  pad.shape(clip, P.shoeHi, [], lw);
  pad.shape(card, P.page, [
    [P.pageSh, lee(card, 1, 1)],
    [P.blue, k.m((_, v) => v < 3.6)],
    [P.suitHi, k.poly([-4, 5], [0.2, 5], [0.2, 10.6], [-4, 10.6])],
    [
      P.suitLo,
      any(k.m(inOval(-1.9, 6.9, 1.1, 1.2)), k.poly([-3.6, 10.6], [-2.8, 8.6], [-1, 8.6], [-0.2, 10.6])),
    ],
    ...[6, 8.2].map((v): Spot => [P.rule, k.poly([1.6, v], [4.6, v], [4.6, v + 0.6], [1.6, v + 0.6])]),
    [P.rule, k.poly([-3.6, 11.6], [3.4, 11.6], [3.4, 12.2], [-3.6, 12.2])],
  ]);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  w: '#ffffff',
  q: P.shirtSh,
  B: P.glow,
  H: P.glowHi,
  E: '#101436',
  d: P.shadeSh,
};
/** yakın ve uzak göz. `smile`: gülen yay, altında mavi kısık parıltı; `open`: iğne ucu iris, hep size dönük */
const EYE: Record<Eyes, [string[], string[]]> = {
  smile: [
    [
      '......llllllll......',
      '....llllllllllll....',
      '..lllllllllllllll...',
      '.lllll.......lllll..',
      '.lll...BBHHBB..llll.',
      'lll....BBBBBB....lll',
      'll................ll',
      'l..................l',
    ],
    [
      '...llllll...',
      '.llllllllll.',
      '.lllllllllll',
      'llll....llll',
      'll..BHHB..ll',
      'l...BBBB...l',
      'l..........l',
    ],
  ],
  peek: [
    [
      '......llllllll......',
      '....llllllllllll....',
      '..llllllllllllllll..',
      '.lllwwwwwwwwwwwlll..',
      '.llwwwwBBHHBBwwwlll.',
      'll.wwwwBHEEBBwwww.ll',
      'l...qqqBBBBBBqqq...l',
      '....................',
    ],
    [
      '...llllll...',
      '.llllllllll.',
      'llllllllllll',
      'llwwwwwwwwll',
      'l.wBBHHBww.l',
      'l.wBHEEBww.l',
      '...qBBBBq...',
    ],
  ],
  slit: [
    [
      '......dddddddd......',
      '....dddddddddddd....',
      '..llllllllllllllll..',
      '.llllllllllllllllll.',
      'lllwwwBBHHHBBwwwwlll',
      '.lwwwwBHEEEBBwwwwwl.',
      '.llwwwBBEEEBBwwwwll.',
      '...llqqBBBBBqqqll...',
      '.....lllllllllll....',
    ],
    [
      '...dddddd...',
      '.dddddddddd.',
      '.llllllllll.',
      'llllllllllll',
      'lwwBBHHBwwwl',
      'lwwBHEEBwwwl',
      '.lwBBEEBwwl.',
      '..lqBBBqll..',
      '...llllll...',
    ],
  ],
  open: [
    [
      '.....llllllllll.....',
      '...llllllllllllll...',
      '..lllwwwwwwwwwwlll..',
      '.llwwwwwwwwwwwwwwll.',
      '.lwwwwwwBBBBwwwwwwl.',
      'lwwwwwwBBHHBBwwwwwwl',
      'lwwwwwwBHEEBBwwwwwwl',
      'lwwwwwwBBEEBBwwwwwwl',
      '.lwwwwwwBBBBwwwwwql.',
      '.lqwwwwwwwwwwwwwqql.',
      '..lqqwwwwwwwwwqqql..',
      '...llqqqqqqqqqqll...',
      '.....llllllllll.....',
    ],
    [
      '....llllll...',
      '..llllllllll.',
      '.llwwwwwwwll.',
      'lwwwwwwwwwwwl',
      'lwwwBBBBwwwwl',
      'lwwBBHHBBwwwl',
      'lwwBHEEBBwwwl',
      'lwwBBEEBBwwwl',
      'lwwwBBBBwwwql',
      '.lwwwwwwwwql.',
      '.lqqwwwwqqql.',
      '..llqqqqqll..',
      '....lllll....',
    ],
  ],
};
/** büst boyu (1 px): göz haritaları elle */
const EYE_S: Record<Eyes, [string[], string[]]> = {
  smile: [
    ['...llll...', '.llllllll.', 'lll....lll', 'l..BHHB..l'],
    ['..lll..', '.lllll.', 'll...ll', 'l.BHB.l'],
  ],
  peek: [
    ['..llllll..', 'llllllllll', 'lwwBHBwwwl', '..qBBBqq..'],
    ['.lllll.', 'lllllll', 'lwBHBwl', '..BBBq.'],
  ],
  slit: [
    ['.dddddddd.', 'llllllllll', 'lwwBHBwwwl', '.llBBBlll.'],
    ['.ddddd.', 'lllllll', 'lwBHBwl', '.lBBBl.'],
  ],
  open: [
    ['..llllll..', '.lwwwwwwl.', 'lwwwBBwwwl', 'lwwBEEBwwl', 'lwwwBBwwwl', '.lqwwwwql.', '..llllll..'],
    ['..lll..', '.lwwwl.', 'lwBBwwl', 'lBEEBwl', 'lwBBwwl', '.lwwql.', '..lll..'],
  ],
};

function headOf(pad: InkPad, r: SiziRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    lw = big ? 1 : 0,
    J = r.jaw,
    c = J * 0.62,
    face = inPoly(
      smooth([
        [-13.8, -6],
        [-14, 0],
        [-13.8, 6],
        [-12.4, 11.4 + c * 0.4],
        [-9, 16.4 + c],
        [-3.6, 19.2 + c],
        [2.4, 18.4 + c],
        [7.6, 14.4 + c * 0.7],
        [11.4, 8.4],
        [13.4, 0],
        [13.4, -8],
        [8, -15],
        [0, -16.4],
        [-9, -14.6],
      ]),
    ),
    dark = r.eyes === 'open' || r.eyes === 'slit';
  pad.shape(h.m(face), P.skin, [
    [P.skinSh, h.m(lee(face, 3, 1.6))],
    [P.skinHi, h.soft([6, 3.6], [9.6, 2.6], [9.6, 6.4], [6.6, 7.6])],
    // gözler açılınca alın ve göz yuvası gölgeye girer, gülümseme aydınlıkta kalır
    ...(dark
      ? ([
          [P.shade, h.m((u, v) => v < 2.4 - ((u + 3) / 9) ** 2 * 1.4)],
          [P.shadeSh, h.m((u, v) => v < -5.2 - ((u + 3) / 9) ** 2 * 0.8)],
        ] as Spot[])
      : []),
  ]);
  const ear = h.m(inOval(12, 2.4, 3.2, 4.6));
  pad.shape(ear, P.skin, [
    [P.skinSh, lee(ear, 1.4, 1)],
    [P.nose, h.limb([12.8, 0.2, 0.35], [11, 2, 0.4], [12, 4.4, 0.35])],
  ]);

  // ---- saç: tek parça, yandan ayrık; ayrımın sağı yüksek dalga, tek tel oynamaz
  const top = h.soft(
      [-5.4, -10.4],
      [-5.6, -14],
      [-4.4, -17.6],
      [0, -20.2],
      [6, -20],
      [11.4, -16.8],
      [14.6, -11],
      [15.2, -4],
      [14.4, 1.4],
      [12.8, 2.4],
      [11, 0.6],
      [10.4, -4.4],
      [8.4, -8],
      [3, -9.8],
      [-2, -10.4],
    ),
    side = h.soft(
      [-5, -10.6],
      [-5, -14.6],
      [-6.6, -17],
      [-10.6, -15.6],
      [-13.8, -11.4],
      [-14.9, -5.4],
      [-14.2, -2.6],
      [-12.6, -5],
      [-10.6, -8.6],
    );
  pad.shape(side, P.hair, [
    [P.hairSh, lee(side, 0.6, 2)],
    [P.hairMid, h.limb([-12.6, -9, 0.4], [-10.4, -12.8, 0.9], [-7.4, -15, 0.4])],
  ]);
  pad.shape(top, P.hair, [
    [P.hairSh, lee(top, 2.6, 2.2)],
    [P.hairMid, h.limb([-3.4, -13.6, 0.5], [1.6, -16.6, 1.6], [7.6, -15.6, 1.5], [11.6, -11, 0.5])],
    [P.hairHi, h.limb([-1.8, -16, 0.3], [2.4, -17.8, 0.75], [6.6, -17, 0.6], [8.6, -15.4, 0.3])],
  ]);
  const on1 = [P.hair, P.hairMid, P.hairSh];
  if (big)
    for (const [a, b, d] of [
      [
        [-3.2, -11.8],
        [3, -13.6],
        [9.4, -9.8],
      ],
      [
        [-3.4, -15.4],
        [3.4, -15.2],
        [11.6, -8.4],
      ],
      [
        [1, -19],
        [8, -18],
        [13, -11.4],
      ],
    ] as [Pt, Pt, Pt][])
      pad.spot(h.limb([...a, 0.3], [...b, 0.35], [...d, 0.3]), P.hairSh, [P.hair, P.hairMid]);
  pad.spot(h.limb([-5.2, -10.8, 0.5], [-5.2, -15.6, 0.4]), P.skinSh, on1);
  if (big) pad.spot((x, y) => top(x, y) && !top(x + 1, y - 0.3) && x > r.head[0] + 6, P.glow, on1);

  // ---- kaş: kibarca yukarı kavisli, hiçbir karede çatılmaz
  const dv = big ? 0 : 1.7;
  for (const m of [
    h.limb([-2.4, dv - 7, 0.8], [2, dv - 8.7, big ? 1.25 : 0.9], [7.4, dv - 6.2, 0.6]),
    h.limb([-12.8, dv - 5.8, 0.6], [-10.2, dv - 8.4, big ? 1.15 : 0.8], [-6.8, dv - 7.4, 0.8]),
  ])
    pad.shape(m, P.hairSh, big ? [[P.hairMid, (x, y) => !m(x, y - 0.8) && m(x, y - 0.3)]] : [], lw);

  // ---- gözler
  const eye = (cu: number, i: 0 | 1) => {
    const e = (big ? EYE : EYE_S)[r.eyes][i],
      v = { smile: -1.4, peek: -1.2, slit: -0.6, open: 0 }[r.eyes];
    stamp(pad, h, cu - e[0].length / pad.k / 2, v - e.length / pad.k / 2, e, FK);
  };
  eye(2.2, 0);
  eye(-9.4, 1);

  // ---- burun: ince, düz
  const lit = any(h.limb([-5.6, -1, 0.9], [-7, 3.6, 1.5]), h.m(inOval(-6.8, 4.6, 2, 1.7)));
  pad.spot(lit, P.skin, [P.shade, P.shadeSh, P.skinSh]);
  pad.spot(h.limb([-6.2, 0.4, 0.3], [-7.6, 3.8, 0.6]), P.skinHi, [P.skin]);
  pad.spot(h.limb([-4.4, 2.6, 0.3], [-4.6, 4.6, 0.5], [-5.4, 6, 0.4]), P.skinSh, [P.skin]);
  pad.spot(h.limb([-8.8, 4.4, 0.4], [-8.4, 6, 0.4], [-6.6, 6.5, 0.4], [-5, 6, 0.35]), big ? INK : P.nose);

  // ---- gülümseme: köşeler sabit ve yukarıda, dişler hep görünür; konuşurken yalnız alt çene iner
  const uL = -12.8,
    uR = 5.4,
    uM = (uL + uR) / 2,
    half = (uR - uL) / 2,
    q = (u: number) => ((u - uM) / half) ** 2,
    up = (u: number) => 11.2 - 3.6 * q(u),
    low = (u: number) => up(u) + (4.8 + J) * (1 - q(u)) + 0.5,
    lip: Mask = (u, v) => u > uL && u < uR && v > up(u) && v < low(u),
    bite = (u: number) => (J ? Math.min(low(u), up(u) + 3.6) : low(u));
  pad.shape(h.m(lip), J ? P.mouth : '#ffffff', [
    ...(J ? [[P.tongue, h.m(inOval(uM + 0.6, low(uM) + 0.6, 5, J > 4 ? 3.4 : 2))] as Spot] : []),
    ['#ffffff', h.m((u, v) => v < bite(u))],
    // diş araları; kapalıyken alt-üst diş çizgisi
    ...(big ? [-10.2, -7.4, -4.4, -1.2, 1.8] : [-8.5, -4.5, -0.5]).map((g): Spot => [
      P.shirtSh,
      h.m((u, v) => Math.abs(u - g) < (big ? 0.26 : 0.5) && v < bite(u) && v > up(u) + (big ? 0 : 0.8)),
    ]),
    ...(J || !big
      ? []
      : [[P.shirtSh, h.m((u, v) => Math.abs(v - up(u) - (low(u) - up(u)) * 0.56) < 0.27)] as Spot]),
  ]);
  // köşe çizgileri ve alt dudağın gölgesi
  pad.spot(h.limb([uR + 0.2, 8.6, 0.4], [uR + 1.6, 6.6, 0.5], [uR + 1.6, 5.4, 0.25]), P.nose, [
    P.skin,
    P.skinSh,
    P.skinHi,
  ]);
  pad.spot(h.limb([uL - 0.4, 7.8, 0.3], [uL - 0.6, 6.4, 0.35]), P.nose, [P.skin, P.skinSh]);
  pad.spot(
    h.limb([uM - 2.6, low(uM) + 1.7, 0.3], [uM, low(uM) + 2, 0.5], [uM + 3, low(uM) + 1.6, 0.3]),
    P.skinSh,
    [P.skin],
  );
}

// ---------- ahize, el, kablo
/** Ahize: kulaktan çeneye C. */
function handset(pad: InkPad, h: Joint) {
  const bar = h.limb([14.6, -3, 3.3], [18.6, 1, 2.9], [19.8, 7, 2.8], [17.6, 13.4, 2.9], [12.4, 17.6, 3.2]),
    mic = h.m(inOval(10.4, 18, 4.8, 3.9)),
    cup = h.m(inOval(13.2, -3.4, 3.8, 5.2));
  pad.shape(bar, P.phone, [
    [P.phoneSh, lee(bar, 1.8, 1.2)],
    [P.phoneHi, h.limb([16.4, -4, 0.5], [19.4, -0.4, 0.7], [20.6, 3, 0.3])],
  ]);
  for (const m of [cup, mic])
    pad.shape(m, P.phone, [
      [P.phoneSh, lee(m, 1.8, 1.4)],
      [P.phoneHi, (x, y) => !m(x - 1.6, y - 1.6) && m(x - 0.6, y - 0.6)],
    ]);
  if (fine(pad)) for (const u of [8.4, 10.6, 12.8]) pad.spot(h.m(inOval(u, 18.4, 0.6, 0.6)), INK);
}
/** Ahizeyi kavrayan el: el sırtı sağda, dört parmak sapın önünden dolanır. */
function grip(pad: InkPad, h: Joint) {
  const back = h.soft([19, 1.6], [24, 1.2], [27, 5], [26.6, 12], [24.6, 16.6], [19.6, 16.4], [18, 9]);
  pad.shape(back, P.skin, [
    [P.skinSh, lee(back, 1.8, 1.4)],
    [P.glow, (x, y) => back(x, y) && !back(x + 0.8, y - 0.2)],
  ]);
  for (let i = 3; i >= 0; i--) {
    const v = 2.8 + i * 3.4,
      u = 19.6 - Math.abs(i - 1) * 0.5,
      f = h.limb([u + 3.6, v + 0.5, 2], [u + 0.6, v - 0.1, 2.05], [u - 2.6, v + 0.2, 1.8]);
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.4, 1.3)],
        [P.skinHi, h.limb([u - 1.4, v - 0.8, 0.4], [u + 1, v - 0.9, 0.4])],
      ],
      1,
    );
  }
}
/** açık Catmull-Rom, yaklaşık `step` birim aralıkla */
function path(p: Pt[], step: number): Pt[] {
  const raw: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24,
        f = (q: 0 | 1) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      raw.push([f(0), f(1)]);
    }
  }
  raw.push(p[p.length - 1]);
  const out: Pt[] = [raw[0]];
  let acc = 0;
  for (let i = 1; i < raw.length; i++) {
    acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (acc >= step) {
      out.push(raw[i]);
      acc -= step;
    }
  }
  return out;
}
/** Spiral kablo: eğik sarımlar, araları mürekkep; kesikse ucunda üç bakır tel ve kıvılcım. */
function coil(pad: InkPad, pts: Pt[], cut: boolean) {
  const N = path(pts, 0.5),
    n = N.length,
    R = 2.3,
    x0 = Math.min(...N.map((p) => p[0])) - 4,
    x1 = Math.max(...N.map((p) => p[0])) + 4,
    y0 = Math.min(...N.map((p) => p[1])) - 4,
    y1 = Math.max(...N.map((p) => p[1])) + 4,
    memo = new Map<number, [d: number, side: number, ph: number] | null>(),
    near = (x: number, y: number) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return null;
      const id = Math.round(x * 4) * 4096 + Math.round(y * 4);
      const hit = memo.get(id);
      if (hit !== undefined) return hit;
      let k = 0,
        q = 1e9;
      for (let i = 0; i < n; i++) {
        const d = (N[i][0] - x) ** 2 + (N[i][1] - y) ** 2;
        if (d < q) {
          q = d;
          k = i;
        }
      }
      let v: [number, number, number] | null = null;
      if (q < R * R) {
        const a = N[Math.max(0, k - 2)],
          b = N[Math.min(n - 1, k + 2)],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          ex = (b[0] - a[0]) / L,
          ey = (b[1] - a[1]) / L,
          s = ex * (y - N[k][1]) - ey * (x - N[k][0]),
          // ışık üst solda: normalin o yana bakan ucu artı
          lit = (-ey * -0.6 + ex * -0.8) * s;
        v = [Math.sqrt(q), lit, ((((k * 0.5 + s * 0.22) % 2.7) + 2.7) % 2.7) / 2.7];
      }
      memo.set(id, v);
      return v;
    };
  // sarımın ortası kalın, araları ince: kenar dalgalı okunur
  const m: Mask = (x, y) => {
    const v = near(x, y);
    return !!v && v[0] < (v[2] < 0.62 ? R : R - 1.1);
  };
  pad.shape(m, P.cord, [
    [P.cordSh, (x, y) => near(x, y)![1] < -0.7],
    [P.cordHi, (x, y) => near(x, y)![1] > 0.5 && near(x, y)![2] > 0.1 && near(x, y)![2] < 0.5],
    [INK, (x, y) => near(x, y)![2] >= 0.72],
  ]);
  if (!cut) return;
  const e = N[n - 1],
    q = N[Math.max(0, n - 7)],
    a = Math.atan2(e[1] - q[1], e[0] - q[0]);
  for (const s of [-0.6, 0.7, 0.05]) {
    const L = s === 0.05 ? 6 : 4.8,
      tip: Pt = [e[0] + Math.cos(a + s) * L, e[1] + Math.sin(a + s) * L],
      w = taper([...e, 0.7], [...tip, 0.7]);
    pad.shape(w, P.copper, [[P.spark, inOval(...tip, 1.3, 1.3)]], 1);
  }
}

// ---------- dosya
/** Özgeçmiş sayfası: fotoğraf karesi, satır çizgileri, boş damga halkası. Yazı yok. (s, t) → renk */
const cv = (photo: boolean) => (s: number, t: number) => {
  const row = (y: number, a: number, b: number) => Math.abs(t - y) < 0.017 && s > a && s < b;
  if (photo && s > 0.1 && s < 0.5 && t > 0.09 && t < 0.46) {
    const u = (s - 0.3) / 0.2,
      v = (t - 0.275) / 0.185;
    if (Math.max(Math.abs(u), Math.abs(v)) > 0.9) return P.suitSh;
    if ((u / 0.36) ** 2 + ((v + 0.22) / 0.36) ** 2 < 1) return P.suitLo;
    if ((u / 0.72) ** 2 + ((v - 0.95) / 0.62) ** 2 < 1) return P.suitLo;
    return P.suitHi;
  }
  if (
    photo
      ? row(0.13, 0.6, 0.9) || row(0.23, 0.6, 0.8) || row(0.33, 0.6, 0.9) || row(0.43, 0.6, 0.84)
      : row(0.12, 0.12, 0.88) || row(0.22, 0.12, 0.72) || row(0.32, 0.12, 0.88) || row(0.42, 0.12, 0.6)
  )
    return P.rule;
  if (row(0.56, 0.12, 0.88) || row(0.66, 0.12, 0.76)) return P.rule;
  if (photo && (row(0.76, 0.12, 0.84) || row(0.86, 0.12, 0.5))) return P.rule;
  if (!photo) {
    const d = Math.hypot((s - 0.68) / 0.15, (t - 0.81) / 0.12);
    if (row(0.76, 0.12, 0.44)) return P.rule;
    if (d > 0.74 && d < 1.02) return P.glow;
  }
  return null;
};
function tab(pad: InkPad, m: Mask, i: number) {
  pad.shape(m, TABS[i], [[TABS_SH[i], lee(m, 0.9, 0.9)]]);
}
function folder(pad: InkPad, r: SiziRig) {
  if (r.open) {
    const [a, b] = r.open;
    // sekmeler sağ sayfanın üstünden taşar
    TABS.forEach((_, i) => {
      const p = on(b, 0.14 + i * 0.27, 0.02),
        q = on(b, 0.32 + i * 0.27, 0.02);
      tab(pad, inPoly([[p[0], p[1] - 4], [q[0], q[1] - 4], q, p]), i);
    });
    const ma = inPoly(a),
      mb = inPoly(b);
    pad.shape(ma, P.blue, [[P.blueHi, (x, y) => !ma(x - 1.2, y - 0.6)]]);
    pad.shape(mb, P.blueSh, [[P.blue, (x, y) => !mb(x + 1.4, y)]]);
    for (const [q, ph] of [
      [inset(a, 0.08, 0.06, 0.02, 0.08), true],
      [inset(b, 0.02, 0.06, 0.08, 0.08), false],
    ] as [Quad, boolean][]) {
      const uv = quadUv(q),
        m = inPoly(q);
      // sırta yakın kenar gölgede
      pad.shape(
        m,
        P.page,
        [
          [P.shirtHi, (x, y) => x + y < q[0][0] + q[0][1] + 12],
          [P.pageSh, (x, y) => ((s) => !!s && (ph ? s[0] > 0.93 : s[0] < 0.07))(uv(x, y))],
        ],
        1,
      );
      if (fine(pad)) fillQuad(pad, q, cv(ph));
    }
    pad.spot(taper([...a[1], 0.7], [...a[2], 0.7]), P.blueLo);
  }
  if (r.shut) {
    const { q, thick: d } = r.shut,
      back = move(q, ...d),
      mid = inset(move(q, d[0] * 0.55, d[1] * 0.55), -0.01, 0.045, -0.02, 0.02),
      mb = inPoly(back),
      mq = inPoly(q);
    TABS.forEach((_, i) => {
      const p = on(back, 1, 0.13 + i * 0.24),
        s = on(back, 1, 0.29 + i * 0.24);
      tab(
        pad,
        inPoly([
          [p[0] - 1, p[1]],
          [p[0] + 3.4, p[1]],
          [s[0] + 3.4, s[1]],
          [s[0] - 1, s[1]],
        ]),
        i,
      );
    });
    pad.shape(mb, P.blueLo, []);
    const mp = inPoly(mid);
    pad.shape(
      mp,
      P.page,
      [[P.pageSh, (x, y) => ((x + 0.25) * 1) % 1.5 < 0.5 && !mq(x, y)]],
      fine(pad) ? 1 : 0,
    );
    // kapak: üç sert bant, sol üst ışıkta
    pad.shape(mq, P.blue, [
      [P.blueSh, (x, y) => x + y - q[0][0] - q[0][1] > 47],
      [P.blueHi, (x, y) => x + y - q[0][0] - q[0][1] < 7],
      [P.blueHi, (x, y) => ((s) => s > 12 && s < 14.4)(x + y - q[0][0] - q[0][1])],
      [P.blueSh, lee(mq, 1.4, 1.4)],
    ]);
    // boş etiket ve boş damga halkası
    const e = inset(q, 0.2, 0.2, 0.2, 0.56),
      ml = inPoly(e);
    pad.shape(ml, P.glowHi, [[P.shirtHi, (x, y) => !ml(x - 1.2, y - 1.2)]], fine(pad) ? 1 : 0);
    pad.spot(taper([...on(q, 0.3, 0.32), 0.35], [...on(q, 0.7, 0.32), 0.35]), P.blue, [P.glowHi, P.shirtHi]);
    const uv = quadUv(q),
      [w, hh] = [
        Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]),
        Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]),
      ];
    pad.spot(
      (x, y) => {
        const s = uv(x, y);
        if (!s) return false;
        const a = (s[0] - 0.62) * w,
          b = (s[1] - 0.72) * hh,
          R = Math.hypot(a, b);
        return R < 5.6 && R > 4.6 && Math.sin(Math.atan2(b, a) * 9) > -0.6;
      },
      P.blueHi,
      [P.blue, P.blueSh],
    );
  }
}

// ---------- figür
const W = 120,
  H = 140;
export function drawSizi(r: SiziRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S),
    T = at(r.chest, r.tilt),
    hd = at(r.head, r.nod),
    cord = [hd.p(9.6, 21), ...r.cord],
    [el, ha] = r.L;
  r.under?.(pad);
  if (r.tail) coil(pad, [...r.tail].reverse(), true);
  leg(pad, [r.hip[0] + 8, r.hip[1] + 4], [r.hip[0] + 11, 134], 1, true);
  leg(pad, [r.hip[0] - 8, r.hip[1] + 4], [r.hip[0] - 11, 134], -1);
  torso(pad, r);
  headOf(pad, r);
  if (r.cordBack) coil(pad, cord, true);
  sleeve(pad, T.p(18, 6), r.R, hd.p(22, 11), true);
  handset(pad, hd);
  grip(pad, hd);
  if (r.cut && !r.cordBack) coil(pad, cord, true);
  // dosya kolu, dosya, önden kavrayan parmaklar
  sleeve(pad, T.p(-18, 6), el, ha);
  const palm = inOval(ha[0], ha[1], 5.4, 4.8);
  pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 1.6, 1.6)]]);
  folder(pad, r);
  // sağlam kablo açık sayfaların üstünden geçer: kapak onu ısıracak
  if (!r.cut) coil(pad, cord, false);
  for (let i = 0; i < 4; i++) {
    const x = ha[0] - 5.4 + i * 3.6,
      y = ha[1] - 1 - i * (r.shut ? 0.5 : 0),
      f = taper([x, y + 3, 2], [x + 0.3, y - 2.6 - (i === 1 || i === 2 ? 0.8 : 0), 1.8]);
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.9, 1)],
        [P.skinHi, taper([x - 0.4, y - 2.2, 0.45], [x - 0.5, y, 0.4])],
      ],
      1,
    );
  }
  return pad;
}

// ---------- pozlar (iskelet `sizi-entrance.ts` ile aynı)
/** `f` 0: okuyor; 1: kibarca baş eğer, kablo sayfaların üstünde */
const prep = (f: number): SiziRig => ({
  hip: [62, 86],
  chest: [62 - f, 49 + f * 3],
  tilt: 0,
  head: [61 - f * 3, 26 + f * 9],
  nod: -0.06 - f * 0.07,
  eyes: 'smile',
  jaw: 0,
  L: [
    [34, 73 + f * 2],
    [42, 91 + f * 2],
  ],
  R: [90, 71],
  sway: 0,
  hem: 0,
  // yerde, tuvalin içinde biter: PC'de kenarda kesik görünmez
  cord: [
    [67 - f * 2, 57 + f * 7],
    [56, 70 + f * 3],
    [40, 78 + f * 2],
    [26, 86],
    [18, 104],
    [11, 125],
    [5, 130.6],
  ],
  open: [
    [
      [17, 61 + f * 2],
      [41, 66 + f * 2],
      [41, 93 + f * 2],
      [17, 87 + f * 2],
    ],
    [
      [41, 66 + f * 2],
      [65, 60 + f * 2],
      [65, 86 + f * 2],
      [41, 93 + f * 2],
    ],
  ],
});
const SNAP: SiziRig[] = [
  // kapaklar kanat gibi açılır, kablo gerilir
  {
    ...prep(1),
    head: [60, 28],
    nod: -0.12,
    eyes: 'peek',
    chest: [62, 49],
    L: [
      [31, 69],
      [36, 88],
    ],
    sway: -2,
    hem: 1,
    cord: [
      [66, 57],
      [52, 66],
      [34, 74],
      [16, 80],
      [8, 104],
      [5, 128],
    ],
    open: [
      [
        [6, 52],
        [35, 63],
        [35, 93],
        [6, 78],
      ],
      [
        [35, 63],
        [63, 49],
        [63, 77],
        [35, 93],
      ],
    ],
  },
  // çene kapanıyor: iki kapak kablonun iki yanında, aradan ışık
  {
    ...prep(1),
    head: [59, 27],
    nod: -0.1,
    eyes: 'peek',
    chest: [61, 49],
    tilt: -0.03,
    L: [
      [29, 76],
      [30, 94],
    ],
    sway: -4,
    hem: 3,
    cord: [
      [64, 60],
      [50, 68],
      [30, 76],
      [12, 82],
      [7, 106],
      [5, 126],
    ],
    open: [
      [
        [13, 53],
        [28, 66],
        [28, 102],
        [13, 84],
      ],
      [
        [28, 66],
        [45, 51],
        [45, 82],
        [28, 102],
      ],
    ],
    // kapağın geldiği yol: sol kenarın dışında uçlara doğru incelen ışık
    under(pad) {
      const e = (x: number, y: number) => {
        const k = 1 - ((y - 67) / 19) ** 2,
          d = 14 - x;
        return k <= 0 || d < 0 || d > 10.4 * k ? null : d / k;
      };
      pad.shape((x, y) => e(x, y) !== null, P.glow, [
        [P.glowHi, (x, y) => e(x, y)! < 6.4],
        ['#ffffff', (x, y) => e(x, y)! < 3],
      ]);
    },
  },
];
/** donan poz: dosya kapalı, uzatılmış; gözler açık. `f` 1–2 yalnız kablo, kart ve etek kımıldar */
const cut = (f: number): SiziRig => ({
  hip: [62, 86],
  chest: [60, 49],
  tilt: -0.04,
  head: [58, 26],
  nod: -0.13,
  eyes: 'open',
  jaw: 0,
  L: [
    [31, 69],
    [28, 98],
  ],
  R: [89, 71],
  sway: [-5, -3, -4][f],
  hem: [5, 3, 4][f],
  cord: [
    [
      [70, 55],
      [82, 63],
      [93, 58],
      [98, 44],
      [104, 33],
    ],
    [
      [70, 56],
      [81, 66],
      [94, 63],
      [100, 50],
      [103, 38],
    ],
    [
      [70, 55],
      [82, 64],
      [94, 60],
      [100, 47],
      [106, 39],
    ],
  ][f] as Pt[],
  cut: true,
  tail: [
    [
      [15, 107],
      [25, 113],
      [26, 122],
      [15, 127.6],
      [5, 130.6],
    ],
    [
      [18, 109],
      [27, 116],
      [24, 125],
      [13, 128],
      [5, 130.6],
    ],
    [
      [16, 111],
      [26, 115],
      [26, 124],
      [14, 128.6],
      [5, 130.6],
    ],
  ][f] as Pt[],
  shut: {
    q: [
      [13, 58],
      [41, 52],
      [47, 92],
      [16, 101],
    ],
    thick: [5, -3],
  },
});
/** VS: ahize kulakta, kesik kablo kolun üstünden sarkar; dosya göğse yaslı (sekmeleri görünür). */
const vs = (jaw: number, eyes: Eyes, f: number): SiziRig => ({
  hip: [60, 86],
  chest: [60, 49],
  tilt: 0,
  head: [56, 26 - (jaw > 3 ? 1 : 0)],
  nod: jaw > 3 ? -0.08 : -0.04,
  eyes,
  jaw,
  L: [
    [38, 72],
    [48, 84],
  ],
  R: [83, 69],
  sway: 0,
  hem: 0,
  cord: [
    [72, 55],
    [80, 60],
    [87, 58 - (f % 2)],
    [89, 50],
    [87 + (f % 2), 43 - (f % 2)],
  ],
  cut: true,
  cordBack: true,
  shut: {
    q: [
      [38, 53],
      [62, 51],
      [64, 85],
      [40, 88],
    ],
    thick: [3, -3],
  },
});
const RIGS: Record<string, () => SiziRig> = {
  prep0: () => prep(0),
  prep1: () => prep(1),
  eye: () => ({ ...prep(1), nod: -0.03, eyes: 'slit' }),
  snap0: () => SNAP[0],
  snap1: () => SNAP[1],
  cut0: () => cut(0),
  cut1: () => cut(1),
  cut2: () => cut(2),
  vs0: () => vs(2.4, 'smile', 0),
  vs1: () => vs(5.4, 'smile', 1),
  vs2: () => vs(0, 'open', 2),
  vs3: () => vs(0, 'smile', 3),
};
/** `SIZI_ENTRANCE.frames` ile aynı 12 anahtar, 240×280. */
export const SIZI_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawSizi(r()), 2)]),
);

/** Uçuşan özgeçmiş: altı karelik dönüş (ön, 3/4, kenar, boş arka, kenar, 3/4); 22×26 birim, 44×52 px. */
const sheet = (f: number) => (): InkFrame => {
  const pad = bossPad(22, 26, 2),
    w = [15, 10, 3, 11, 3, 9][f],
    dy = [0, 0, -1, 0, 0, 0][f],
    sk = [0, 1.5, 0, -1.5, 0, 1][f],
    x = 11 - w / 2,
    q: Quad = [
      [x, 3.4 + dy + sk],
      [x + w, 3.4 + dy - sk],
      [x + w, 21.8 + dy - sk],
      [x, 21.8 + dy + sk],
    ],
    m = inPoly(q);
  pad.shape(m, P.page, [
    [P.pageSh, lee(m, 1, 1)],
    ...(f === 3 || w < 5 ? [[P.pageSh, (a: number) => a > 11.6] as Spot] : []),
  ]);
  if (w > 5 && f !== 3) {
    fillQuad(pad, q, cv(true));
    pad.spot(
      (a, b) =>
        ((d) => d < 2.6 && d > 1.6)(
          Math.hypot((a - on(q, 0.74, 0.84)[0]) * (15 / w), b - on(q, 0.74, 0.84)[1]),
        ),
      P.glow,
      [P.page, P.pageSh, P.rule],
    );
  }
  return finish(pad, 2);
};
export const SIZI_INK_PROP: (() => InkFrame)[] = Array.from({ length: 6 }, (_, i) => sheet(i));
/** Motorun `ENTRANCES.sizi` satırına konacak veri: ölçüler bugünkü birimde, `px` 2. */
export const SIZI_INK_ENTRANCE = {
  ...inkEntrance(SIZI_ENTRANCE, SIZI_INK_FIGURE),
  // kareler iki katı boyda: motor ölçeği `prop.px`'e böler
  prop: { frames: SIZI_INK_PROP as unknown as (() => Cel)[], n: 11, px: 2 },
};
/** Ek: 2. gelişte VS duruşu; gülümseme yine bozulmaz, yalnız gözler açık kalır. Bugünkü sette karşılığı yok. */
export const SIZI_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawSizi(vs(5.4, 'open', 0)), 2),
  mad1: () => finish(drawSizi(vs(2.4, 'open', 1)), 2),
};
