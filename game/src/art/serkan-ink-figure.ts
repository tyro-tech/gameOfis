import type { Pt } from './cel';
import {
  any,
  flip,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  KEY,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { gaze, INK_H } from './pinar-ink-figure';

/**
 * Hallederiz Serkan, mürekkep dili, büyük figür 240×184 (Cenk 2026-12-22: "bunun üzerinden devam edelim"). Kopil danışman:
 * ince uzun yüz, keskin çene, yana taranmış yüksek saç, ince siyah gözlük, yarım gülüş, tek kaş havada; lacivert blazer,
 * beyaz tişört, cebinde kartvizitler. Hep yarım dönük durur: yüzü ve bakışı sağ üstteki boss'a kayar.
 *
 * Kare anahtarları ve sırası bugünkü figürle aynı (`serkanf_0..7`: bekleyiş, "bir dakika", yelpaze, gerilme, atış,
 * "ara beni", söz ×2). Pınar'ın araçları kullanılır; burada bütün ölçüler tuval pikselidir. PNG atlasının kaynağıdır.
 */
const K = 0.1286,
  CX = 104;
/** baş boyu (px): saçın kabarığı hariç tepe y 28 → çene y 115 */
const H = INK_H * K;
/** İskelet (px). Test bu sayıları ölçer. */
export const SERKAN_INK_BONES = {
  head: H,
  /** blazer dahil omuz genişliği */
  shoulder: 1.64 * H,
  /** omuz başı (eklem), yüz ortasına göre */
  joint: [56, 149] as Pt,
  upper: 1.3 * H,
  fore: 1.05 * H,
  hand: 0.7 * H,
  /** dört parmağın eni */
  palm: 0.32 * H,
};
export const SERKAN_INK_PAL = {
  skin: '#ecb78c',
  skinSh: '#c98659',
  skinHi: '#fbd9b1',
  lid: '#d99f73',
  stub: '#c39878',
  stubSh: '#9c6a4f',
  hair: '#1d1c29',
  hairLo: '#121119',
  hairMid: '#3d3a6b',
  hairHi: '#6259ac',
  navy: '#304c90',
  navySh: '#1f3064',
  navyHi: '#5f86d8',
  rim: '#6ea8ff',
  tee: '#fbf6ea',
  teeSh: '#c9c6d3',
  card: '#fdfdff',
  cardSh: '#c5d2ec',
  band: '#5b8cff',
  line: '#9db0d6',
  strap: '#2b3044',
  strapHi: '#4d5570',
  led: '#5be0a3',
  glint: '#eef6ff',
  screen: '#cfe2ff',
  screenSh: '#3b63b8',
  dot: '#ffd84d',
} as const;
const P = SERKAN_INK_PAL;

// ---------- araçlar: maskeler tuval pikselinde yazılır
const toPad =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K + CX, (y - 44) * K + 1);
export class Sheet extends InkPad {
  /**
   * `z`: çizim ölçeği (figür 1, avatar 0,4); `at` = figürdeki (104, 1) noktasının tuvaldeki yeri. Küçük boyda çizgi 1 px,
   * titreme yok, saç bantları kalınlaşır (`bold`).
   */
  constructor(
    w = 240,
    h = 184,
    z = 1,
    at: Pt = [CX, 1],
    readonly bold = 1,
  ) {
    super(w, h, K * z, [MID, 44], at, z < 1 ? 1 : 2, z < 1 ? 0 : 3);
  }
  ink(m: Mask, base: string, spots: [string, Mask][] = [], lw?: number) {
    return this.shape(
      toPad(m),
      base,
      spots.map(([c, f]): [string, Mask] => [c, toPad(f)]),
      lw,
    );
  }
  dab(m: Mask, c: string, only?: string[]) {
    return this.spot(toPad(m), c, only);
  }
  /** iç çizgi (kıvrım, ek yeri) */
  cut(r: number, ...p: Pt[]) {
    return this.dab(inLimb(p, r), INK);
  }
}
const poly = (...p: Pt[]) => inPoly(p),
  blob = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  /** düğüm başına kalınlıklı kırık çizgi: parmak uca doğru incelir */
  taper = (...p: [number, number, number][]): Mask =>
    any(
      ...p.slice(1).map(([bx, by, br], i): Mask => {
        const [ax, ay, ar] = p[i],
          ex = bx - ax,
          ey = by - ay,
          q = ex * ex + ey * ey;
        return (x, y) => {
          const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / q));
          return Math.hypot(x - ax - ex * t, y - ay - ey * t) <= ar + (br - ar) * t;
        };
      }),
    ),
  both =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.every((f) => f(x, y));

/** yerel çerçeve: `o` merkezli, `a` radyan dönmüş, `s` = −1 yatay ayna */
interface Loc {
  o: Pt;
  a: number;
  s?: 1 | -1;
}
const loc =
    ({ o, a, s = 1 }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        n = Math.sin(a);
      return m((dx * c + dy * n) * s, dy * c - dx * n);
    },
  out = ({ o, a, s = 1 }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * s * Math.cos(a) - y * Math.sin(a),
    o[1] + x * s * Math.sin(a) + y * Math.cos(a),
  ];

// ---------- baş
const FACE = blob(
  [80, 46],
  [77, 62],
  [77, 80],
  [79, 93],
  [85, 103],
  [94, 111],
  [102, 115],
  [112, 115],
  [119, 110],
  [126, 99],
  [129, 88],
  [130, 78],
  [129, 66],
  [130, 54],
  [124, 42],
  [100, 38],
);
/** sakal gölgesi: favoriden çeneye ince bant, bıyık; ağzın çevresi açık kalır */
const STUBBLE = any(
  both(
    FACE,
    poly(
      [70, 84],
      [81, 84],
      [85, 95],
      [92, 103],
      [100, 108],
      [113, 108],
      [120, 102],
      [126, 90],
      [140, 86],
      [140, 130],
      [70, 130],
    ),
  ),
  poly([99, 101], [104, 98.6], [113, 98.6], [118, 101], [118, 102.6], [99, 102.6]),
);
const SKEY = {
  ...KEY,
  v: P.lid,
  s: P.skinSh,
  h: P.skinHi,
  R: '#a55b4b',
  r: '#cf8b70',
  M: '#5a1a22',
  t: '#d9566b',
  d: P.stubSh,
};
const EYE_N = [
    '....ccccccccccc....',
    '.ccvvvvvvvvvvvvvcc.',
    '..vvvvvvvvvvvvvvv..',
    'lllllllllllllllllll',
    '.lllllllllllllllll.',
    '..WWWEEEEEEEWWWWW..',
    '..wwwEggEEEEIwwww..',
    '...wwEggEEEIIwww...',
    '....wwEEIIiIwww....',
    '......wIiiIww......',
  ],
  EYE_F = [
    '..ccccccccc...',
    'cvvvvvvvvvvcc.',
    '.vvvvvvvvvvv..',
    'llllllllllllll',
    '.llllllllllll.',
    '.WWEEEEEEEWW..',
    '.wwEggEEEIww..',
    '..wEggEEIIw...',
    '...EEIIiIw....',
    '....IiiIw.....',
  ],
  /** kırpılmış uzak göz */
  WINK = [
    '..............',
    '..............',
    '..ccccccccc...',
    '..............',
    '...lllllll....',
    '.lllllllllll..',
    'llll.....llll.',
    'll.........ll.',
    '..............',
    '...ccccccc....',
  ];
/** uzak kaş `flip` ile; satır sonu burun tarafı */
const BROWS = {
  rest: [
    '...........bbbbb.',
    '....bbbbbbbbbbbbb',
    '.bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb.',
    '.bbbbb...........',
  ],
  up: [
    '.....bbbbbbb.....',
    '...bbbbbbbbbbb...',
    '.bbbbbbbbbbbbbbb.',
    'bbbbbbb...bbbbbbb',
    'bbbb..........bbb',
  ],
  mad: [
    'bbbbbb...........',
    'bbbbbbbbbbb......',
    '..bbbbbbbbbbbbb..',
    '......bbbbbbbbbbb',
    '...........bbbbbb',
  ],
};
const MOUTHS = {
  smirk: [
    '................ll',
    '..............lll.',
    '....RRR.RRRRlll...',
    '.lllllllllllll....',
    'll..rrrrrrrr......',
    '.....rrrrrr.......',
  ],
  hmm: [
    '..................',
    '...............ll.',
    '....RRRR.RRRlll...',
    '..llllllllllll....',
    '.....rrrrrrr......',
    '......rrrrr.......',
  ],
  grin: [
    '................ll',
    'll.............ll.',
    '.llllllllllllllll.',
    '.lwwwwwwwwwwwwwl..',
    '..lwwwwwwwwwwwl...',
    '..llWWWWWWWWll....',
    '....llllllll......',
    '.....rrrrrr.......',
  ],
  shout: [
    'l................l',
    'llllllllllllllllll',
    '.lwwwwwwwwwwwwwwl.',
    '.lWwwwwwwwwwwwwWl.',
    '.lMMMMMMMMMMMMMMl.',
    '..lMMMMMMMMMMMMl..',
    '..lMMttttttttMMl..',
    '...lMttttttttMl...',
    '....llllllllll....',
    '......rrrrrr......',
  ],
  talk: [
    '..................',
    '..llllllllllllll..',
    '..lwwwwwwwwwwwll..',
    '...lMMMMMMMMMMl...',
    '...lMMttttttMl....',
    '....lllllllll.....',
    '.....rrrrrrr......',
  ],
  talk2: [
    '................l.',
    '..llllllllllllll..',
    '...lwwwwwwwwwll...',
    '....llllllllll....',
    '.....rrrrrrr......',
  ],
};
interface Look {
  look?: number;
  wink?: boolean;
  /** camda tam parıltı */
  flash?: boolean;
  /** kaşlar: [biçim, satır kayması] yakın, uzak */
  brow?: [[keyof typeof BROWS, number], [keyof typeof BROWS, number]];
  mouth?: keyof typeof MOUTHS;
}

const QUIFF: Pt[] = [
  [73, 52],
  [70, 42],
  [72, 32],
  [79, 23],
  [91, 16],
  [106, 11],
  [122, 8],
  [133, 10],
  [146, 7],
  [142, 16],
  [149, 21],
  [141, 27],
  [138, 38],
  [134, 50],
  [130, 57],
  [127, 48],
  [118, 44],
  [106, 46],
  [95, 44],
  [87, 50],
  [83, 59],
];

/** kulak, yüz, sakal, saç: yüz hatları hariç (avatar da kullanır) */
export function serkanHead(pad: Sheet) {
  const b = pad.bold;
  // kulak (yakın yan)
  const ear = inOval(75.5, 83, 5, 8.4);
  pad.ink(ear, P.skin, [
    [P.skinSh, any(inOval(77, 84, 3, 5.4), (_, y) => y > 89)],
    [P.skinHi, inOval(72.6, 79, 1.2, 3)],
  ]);
  pad.ink(FACE, P.skin, [
    [
      P.skinHi,
      any(poly([90, 52], [104, 49], [102, 57], [91, 59]), poly([82, 92], [88, 95], [87, 99], [82, 96])),
    ],
    [
      P.skinSh,
      any(
        lee(FACE, 3.4, -2),
        both(
          FACE,
          poly([70, 40], [140, 40], [140, 46], [128, 50], [108, 48], [94, 48], [86, 54], [80, 62], [70, 62]),
        ),
      ),
    ],
    [P.stub, STUBBLE],
    [P.stubSh, both(STUBBLE, lee(FACE, 4, 1.5))],
  ]);
  // yan saç: kısa, favori kulağın önünde
  pad.ink(
    poly([74, 44], [71, 56], [71, 74], [76, 75], [77, 84], [81, 84], [81.6, 70], [84, 54], [88, 44]),
    P.hair,
    [[P.hairMid, poly([74, 50], [77, 50], [76, 70], [73.4, 70])]],
  );
  const q = inPoly(QUIFF);
  pad.ink(q, P.hair, [
    [
      P.hairMid,
      any(
        limb(1.5 * b, [79, 45], [87, 34], [101, 25], [119, 18], [136, 14]),
        limb(1.3 * b, [88, 44], [100, 34], [116, 28], [135, 24]),
        limb(1 * b, [104, 42], [116, 37], [132, 34]),
      ),
    ],
    [P.hairHi, blob([79, 36], [85, 28], [97, 21], [109, 17], [99, 25], [88, 34])],
    [P.rim, both(lee(q, 3 * b, 0), (x, y) => x > 128 && y > 13)],
  ]);
}
/** kaş, göz, burun, ağız, gözlük: büyük boyun piksel haritaları */
function features(pad: Sheet, o: Look) {
  const X = CX + pad.shift[0],
    Y = pad.shift[1],
    [bn, bf] = o.brow ?? [
      ['rest', 0],
      ['up', -4],
    ],
    eye = (m: string[]) => gaze(m, o.look ?? 0);
  pad.stamp(X - 19, 75 + Y, eye(EYE_N), SKEY);
  pad.stamp(X + 8, 75 + Y, o.wink ? WINK : eye(EYE_F), SKEY);
  pad.stamp(X - 21, 65 + Y + bn[1], BROWS[bn[0]], SKEY);
  pad.stamp(X + 9, 65 + Y + bf[1], flip(BROWS[bf[0]]), SKEY);
  // burun: uzun, ucu sağa
  pad.dab(poly([106, 82], [108, 82], [109, 94], [106, 95]), P.skinHi);
  pad.dab(poly([109, 80], [111, 84], [116, 95], [113, 98], [109, 97], [110, 92]), P.skinSh);
  pad.stamp(X + 3, 96 + Y, ['ll.......l', '.ll....lll', '...llll...'], SKEY);
  pad.stamp(X - 6, 102 + Y, MOUTHS[o.mouth ?? 'smirk'], SKEY);
  // ---- gözlük: ince siyah çerçeve, camda tek sert parlama
  const lens = (x0: number, x1: number, g: number) => {
    const [a, b, t, u] = [x0 + X - CX, x1 + X - CX, 72 + Y, 91 + Y];
    for (let x = a + 1; x < b; x++)
      pad
        .px(INK, x, t)
        .px(INK, x, t + 1)
        .px(INK, x, u);
    for (let y = t + 1; y < u; y++) pad.px(INK, a, y).px(INK, b, y);
    pad.px(INK, a + 1, u - 1).px(INK, b - 1, u - 1);
    for (let i = 0; i < 5; i++) for (const j of [0, 1, 2]) pad.px(P.glint, b - g - i + j, u - 6 + i);
    // yelpaze anında cam baştan başa parlar
    if (o.flash)
      for (let y = t + 2; y < u; y++)
        for (let x = a + 1; x < b; x++) {
          const v = x - a + (y - t);
          if (v > 5 && v < 12) pad.px(P.glint, x, y);
        }
  };
  lens(82, 105, 4);
  lens(111, 128, 4);
  for (const x of [106, 107, 108, 109, 110]) pad.px(INK, x + X - CX, 77 + Y).px(INK, x + X - CX, 78 + Y);
  for (const x of [76, 77, 78, 79, 80, 81]) pad.px(INK, x + X - CX, 77 + Y);
}

// ---------- gövde
export function serkanTorso(pad: Sheet) {
  // boyun
  pad.ink(poly([91, 100], [119, 100], [119, 128], [124, 136], [106, 146], [86, 136], [91, 128]), P.skin, [
    [
      P.skinSh,
      any(
        poly([88, 100], [122, 100], [122, 118], [112, 124], [98, 122], [88, 114]),
        poly([113, 100], [130, 100], [130, 146], [110, 146]),
      ),
    ],
  ]);
  // tişört
  pad.ink(poly([88, 131], [97, 139], [107, 142], [117, 139], [123, 131], [130, 184], [84, 184]), P.tee, [
    [
      P.teeSh,
      any(
        poly([116, 130], [140, 130], [140, 190], [118, 190]),
        both(
          poly(
            [84, 126],
            [97, 139],
            [107, 142],
            [117, 139],
            [128, 128],
            [128, 138],
            [117, 146],
            [107, 149],
            [96, 146],
            [84, 136],
          ),
          // avatarda yaka gölgesi tek satır
          (_, y) => pad.bold === 1 || y < 143,
        ),
      ),
    ],
    [
      P.tee,
      both(
        () => pad.bold === 1,
        poly(
          [93, 140],
          [98, 143],
          [107, 146],
          [113, 145],
          [112, 143.4],
          [107, 144.4],
          [99, 141.6],
          [94, 138.6],
        ),
      ),
    ],
  ]);
  const L = blob(
      [90, 126],
      [78, 131],
      [60, 136],
      [44, 141],
      [37, 150],
      [34, 164],
      [32, 192],
      [102, 192],
      [98, 172],
      [92, 150],
    ),
    R = blob(
      [121, 126],
      [132, 131],
      [150, 136],
      [165, 141],
      [172, 150],
      [175, 164],
      [177, 192],
      [112, 192],
      [116, 172],
      [119, 150],
    );
  pad.ink(L, P.navy, [
    [P.navySh, poly([30, 172], [54, 160], [58, 192], [30, 192])],
    [P.navyHi, blob([44, 146], [52, 142], [64, 139], [54, 145], [45, 152], [41, 162], [40, 154])],
  ]);
  pad.ink(R, P.navy, [
    [P.navySh, (x, y) => x > 156 - (y - 140) * 0.1],
    [P.rim, both(lee(R, 3, -1), (x) => x > 150)],
  ]);
  // kol evi dikişi
  pad.cut(0.9, [55, 152], [57, 166], [57, 190]);
  pad.cut(0.9, [159, 152], [157, 166], [157, 190]);
  // yaka cebi: mendil yerine kartvizitler
  for (const [x, y, a] of [
    [148, 159, 0.2],
    [142, 160, -0.1],
  ] as [number, number, number][]) {
    const c = loc({ o: [x, y], a }, poly([-6, -8], [6, -8], [6, 10], [-6, 10]));
    pad.ink(c, P.card, [[P.band, loc({ o: [x, y], a }, poly([-6, -6], [6, -6], [6, -3.6], [-6, -3.6]))]], 1);
  }
  pad.ink(
    poly([134, 167], [154, 164], [154, 180], [135, 183]),
    P.navy,
    [[P.navyHi, poly([134, 167], [154, 164], [154, 166], [134, 169])]],
    1,
  );
  // devrik yaka, iki yanda aynı
  const near = poly([90, 122], [82, 128], [70, 151], [79, 154], [73, 161], [101, 192], [101, 176], [95, 150]),
    far = poly(
      [121, 122],
      [128, 128],
      [136, 149],
      [129, 152],
      [133, 159],
      [113, 192],
      [114, 176],
      [118, 150],
    );
  pad.ink(near, P.navy, [[P.navyHi, both(near, lee(near, -2.4, 0), (_, y) => y < 152)]]);
  pad.ink(far, P.navySh, [[P.navy, both(far, lee(far, -3, 0))]]);
}

// ---------- kol, el, kart
/** Blazer kolu: konik; gölge sağ altta, sol kenarda tek parlama, bilekte dikiş ve düğme. */
function sleeve(pad: Sheet, a: Pt, b: Pt, ra: number, rb: number, rim = false, cuff = true) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ex = (b[0] - a[0]) / L,
    ey = (b[1] - a[1]) / L,
    along = (x: number, y: number) => (x - a[0]) * ex + (y - a[1]) * ey,
    side = (x: number, y: number) => (x - a[0]) * ey - (y - a[1]) * ex,
    r = (t: number) => ra + (rb - ra) * Math.max(0, Math.min(1, t / L)),
    m: Mask = (x, y) => {
      const t = along(x, y);
      // omuz ve dirsek yuvarlak, kol ağzı düz
      return t < 0 ? Math.hypot(x - a[0], y - a[1]) <= ra : t <= L && Math.abs(side(x, y)) <= r(t);
    },
    left = ey < 0 ? -1 : 1;
  pad.ink(m, P.navy, [
    [P.navySh, lee(m, 7, 3)],
    [
      P.navyHi,
      (x, y) => {
        const t = along(x, y),
          d = r(t) + side(x, y) * left;
        return d > 2 && d < 4.4 && t > L * 0.25 && t < L * 0.72;
      },
    ],
    ...(rim ? ([[P.rim, lee(m, 2.8)]] as [string, Mask][]) : []),
  ]);
  if (!cuff) return;
  const at = (t: number, v: number): Pt => [a[0] + ex * t + ey * v, a[1] + ey * t - ex * v];
  pad.dab(both(m, limb(0.8, at(L - 5, -rb - 2), at(L - 5, rb + 2))), INK);
}
/** kartvizit: üstte mavi bant, altında silik iki çizgi (yazı ve logo yok); `w` × `h` px, merkez `o` */
function card(pad: Sheet, f: Loc, w = 40, h = 25, lw?: number) {
  const box = (x0: number, y0: number, x1: number, y1: number) =>
      loc(f, (x, y) => x >= x0 * w && x <= x1 * w && y >= y0 * h && y <= y1 * h),
    m = box(-0.5, -0.5, 0.5, 0.5);
  pad.ink(
    m,
    P.card,
    [
      [P.cardSh, lee(m, 2.6, 2.2)],
      [P.band, box(-0.5, -0.4, 0.5, -0.16)],
      [P.line, any(box(-0.38, 0.02, 0.2, 0.1), box(-0.38, 0.22, -0.02, 0.3))],
    ],
    lw,
  );
}
/** hız izi: parmak ucundan karta açılan tek kama, içinde sert beyaz şerit */
function streak(pad: Sheet, a: Pt, b: Pt, c: Pt) {
  const on = (t: number): Pt => [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t];
  pad.ink(poly(a, b, c), P.rim, [
    [P.band, poly(a, on(0.72), c)],
    [P.card, poly(a, on(0.3), on(0.56))],
  ]);
}
type Hand = 'card' | 'one' | 'flick' | 'call' | 'open' | 'chest';
type Digit = [number, number, number][];
const PALM = blob(
    [-7.6, 3],
    [-11.6, -8],
    [-13, -18],
    [-12, -27],
    [-4, -29],
    [6, -29],
    [12.6, -25],
    [12.6, -14],
    [8.6, -4],
    [7.6, 3],
  ),
  /** bileğin dolgusu */
  WRIST = limb(6.6, [0, 14], [0, -2]),
  /** uzanan parmak: kökte 6 px, uçta 5 px */
  digit = (x: number, ...p: Pt[]): Digit => [
    [x, -22, 3.1],
    ...p.map(([u, v], i): [number, number, number] => [u, v, i ? 2.4 : 2.9]),
  ],
  /** avuca bükülen parmak, ucu aşağıda */
  curl = (x: number): Digit => [
    [x, -24.4, 3.1],
    [x - 0.6, -13.6, 2.7],
  ];
/**
 * El: bilek (0, 0), parmaklar yukarı (−y), başparmak solda (`s` = −1 ayna). Avuç 29 px, orta parmak 26 px. Avuç ile
 * parmaklar önce tek kütle (kalın dış kontur), sonra öndeki parmaklar 1 px çizgiyle ayrılır.
 */
const HANDS: Record<Hand, { mass: Digit[]; front: Digit[]; slits?: Pt[][] }> = {
  card: {
    mass: [digit(-9, [-7.6, -38], [-4, -51]), digit(-2, [0.6, -39], [4, -51])],
    front: [
      curl(4.4),
      curl(10.4),
      [
        [-10.4, -9, 3.2],
        [-6, -17.4, 3],
        [3.6, -18, 2.6],
      ],
    ],
  },
  one: {
    mass: [digit(-9, [-9.2, -38], [-8.4, -52])],
    front: [
      curl(-2.4),
      curl(4),
      curl(10.2),
      [
        [-10.4, -9, 3.2],
        [-7, -17.4, 3],
        [1, -18, 2.6],
      ],
    ],
  },
  // kart az önce çıktı: iki parmak hâlâ bitişik, ileriyi gösterir
  flick: {
    mass: [
      digit(-9, [-7.6, -38], [-4.6, -50]),
      digit(-2.4, [-0.6, -40], [2.4, -53]),
      [
        [-8, -8, 3.6],
        [-16, -17, 3],
        [-19.4, -26, 2.4],
      ],
    ],
    front: [curl(4.4), curl(10.4)],
    slits: [
      [
        [-5.6, -27],
        [-4, -39],
        [-1.4, -50],
      ],
    ],
  },
  call: {
    mass: [
      [
        [9.6, -22, 3],
        [13.6, -34, 2.7],
        [16.4, -43, 2.2],
      ],
      [
        [-8, -10, 3.8],
        [-15, -20, 3.2],
        [-18, -32, 2.6],
      ],
    ],
    front: [curl(-8.4), curl(-2.2), curl(4)],
  },
  open: {
    mass: [
      digit(-9, [-12.6, -38], [-13.6, -48]),
      digit(-2.6, [-3.4, -40], [-2.8, -53]),
      digit(3.8, [5.6, -39], [7.4, -50]),
      digit(9.4, [14, -34], [17.6, -42]),
      [
        [-7, -8, 3.8],
        [-16, -17, 3],
        [-21.6, -24.6, 2.4],
      ],
    ],
    front: [],
  },
  chest: {
    mass: [
      digit(-9.2, [-9.4, -38], [-8.6, -46]),
      digit(-3, [-3, -40], [-2.6, -51]),
      digit(3.2, [3.4, -39], [3.6, -49]),
      digit(9, [9.4, -35], [9.4, -42]),
      [
        [-7, -9, 3.8],
        [-15.6, -19, 3],
        [-17.6, -28, 2.4],
      ],
    ],
    front: [],
    slits: [
      [
        [-6.2, -28],
        [-5.8, -46],
      ],
      [
        [0.1, -28],
        [0.6, -49],
      ],
      [
        [6.3, -28],
        [6.6, -43],
      ],
    ],
  },
};
function hand(pad: Sheet, f: Loc, kind: Hand) {
  const { mass, front, slits = [] } = HANDS[kind],
    tone = (m: Mask): [string, Mask][] => [[P.skinSh, lee(m, 1.6, 1.2)]],
    body = loc(f, any(WRIST, PALM, ...[...mass, ...front].map((d) => taper(...d))));
  pad.ink(body, P.skin, tone(body));
  if (kind === 'card') {
    // kart iki parmağın arasında sıkışır: alt kenarı 10 px içeride, işaret parmağının arkasında, orta parmağın önünde
    card(pad, { o: out(f, [3.8, -53]), a: f.a + 0.32 * (f.s ?? 1) });
    const i = taper(...mass[0]);
    pad.ink(
      loc(
        f,
        both(i, (_, y) => y < -27),
      ),
      P.skin,
      tone(loc(f, i)),
      1,
    );
    pad.dab(
      loc(
        f,
        both(i, (_, y) => y >= -29 && y < -24),
      ),
      P.skin,
      [INK],
    );
  }
  if (kind === 'open')
    pad.dab(
      loc(f, any(limb(0.7, [-7, -20], [1, -17.6], [8, -19]), limb(0.7, [-6, -6], [-3, -11], [-4.4, -15]))),
      P.skinSh,
    );
  for (const d of front) {
    const m = loc(f, taper(...d));
    pad.ink(m, P.skin, tone(m), 1);
  }
  // başparmağın kökü avuçla birleşir
  const th = front[front.length - 1];
  if (th && (kind === 'card' || kind === 'one'))
    pad.dab(loc(f, inOval(th[0][0] + 0.8, th[0][1] + 1.6, 3.4, 3.4)), P.skin, [INK]);
  for (const p of slits) pad.dab(loc(f, limb(0.55, ...p)), INK);
}
/** akıllı saat: koyu kayış, yeşil ışıklı ekran */
function watch(pad: Sheet, f: Loc) {
  pad.ink(
    loc(f, poly([-8, 3], [8, 3], [8, 9], [-8, 9])),
    P.strap,
    [[P.strapHi, loc(f, poly([-8, 3], [-4, 3], [-4, 9], [-8, 9]))]],
    1,
  );
  pad.ink(loc(f, poly([-5, 1], [5, 1], [5, 11], [-5, 11])), P.strap, [], 1);
  // ekran çizgisi titremesiz: iki kısa çubuk
  pad.dab(loc(f, poly([-3, 3.4], [3, 3.4], [3, 5.4], [-3, 5.4])), P.led);
  pad.dab(loc(f, poly([-3, 7], [0.4, 7], [0.4, 8.6], [-3, 8.6])), P.led);
}
/** uzak (sağ) kol: dirsek kadrajın altında, bilekte saat */
function farArm(pad: Sheet, f: Loc, elbow: Pt, kind: Hand) {
  hand(pad, f, kind);
  watch(pad, f);
  sleeve(pad, elbow, out(f, [0, 12]), 15, 11.5, true);
}
/** eşyayı saran dört parmak: `x` kök, uçlar `tips`; aralarında 1 px çizgi */
function grip(pad: Sheet, f: Loc, [x, y0]: Pt, tips: number[]) {
  const ds = tips.map((t, i) => {
    const y = y0 + i * 6.2;
    return loc(f, taper([x, y, 3], [(x + t) / 2, y, 3], [t, y + 0.5, 2.4]));
  });
  pad.ink(any(...ds), P.skin);
  for (const m of ds) pad.ink(m, P.skin, [[P.skinSh, lee(m, 0.5, 1.7)]], 1);
}
/** elde açılan deste: beş kart, önde dört parmak */
function fan(pad: Sheet, f: Loc, elbow: Pt) {
  pad.ink(loc(f, limb(7.2, [0, 14], [0, -6])), P.skin, [[P.skinSh, loc(f, (x) => x > 2)]]);
  pad.ink(loc(f, blob([-9, -4], [-10, -28], [8, -33], [13, -26], [12, -6], [4, 0])), P.skin);
  for (let i = 0; i < 5; i++) {
    const a = f.a + (i / 4 - 0.5) * 1.9,
      o = out({ o: out(f, [0, -14]), a }, [0, -30]),
      m = loc({ o, a }, (x, y) => Math.abs(y) <= 21 && Math.abs(x) <= 10.5 + (y < 0 ? 1 : 1 - y * 0.12));
    pad.ink(m, P.card, [
      [P.cardSh, loc({ o, a }, (x) => x > 8.4)],
      [P.band, loc({ o, a }, (_, y) => y > -18.6 && y < -13)],
      [
        P.line,
        loc(
          { o, a },
          (x, y) => (y > -9 && y < -7 && x < 5 && x > -8) || (y > -4 && y < -2 && x < 0 && x > -8),
        ),
      ],
    ]);
  }
  grip(pad, f, [10, -26], [-6, -8.4, -7.6, -5]);
  watch(pad, f);
  sleeve(pad, elbow, out(f, [0, 12]), 15, 11.5, true);
}
/** telefonda takvim: gün kareleri, sarı nokta = bir sonraki toplantı (yazı ve gerçek arayüz yok) */
function phone(pad: Sheet, f: Loc, elbow: Pt) {
  // avuç telefonun arkasında
  pad.ink(loc(f, limb(7.2, [-1, 50], [-1, 34])), P.skin, [[P.skinSh, loc(f, (x) => x > 2)]]);
  pad.ink(
    loc(f, blob([-14, 0], [-20, 6], [-20, 24], [-10, 38], [8, 38], [19, 24], [19, 8], [12, 0])),
    P.skin,
    [[P.skinSh, loc(f, (x, y) => x > 9 || y > 34)]],
  );
  const body = loc(f, (x, y) => {
      const u = Math.max(0, Math.abs(x) - 12),
        v = Math.max(0, Math.abs(y) - 25);
      return u * u + v * v <= 16;
    }),
    scr = loc(f, (x, y) => Math.abs(x) <= 13 && Math.abs(y) <= 24);
  pad.ink(body, P.strap, [
    [P.strapHi, lee(body, -2)],
    [P.screen, scr],
    [
      P.screenSh,
      both(
        scr,
        loc(f, (_, y) => y < -15),
      ),
    ],
  ]);
  pad.dab(
    loc(
      f,
      (x, y) => y > -11.4 && y < 21 && Math.abs(x) < 10.4 && (x + 10.4) % 5.4 < 3.4 && (y + 11.4) % 6.6 < 4,
    ),
    P.band,
  );
  pad.dab(
    loc(f, (x, y) => x > 0 && x < 5 && y > 1.4 && y < 6.6),
    P.dot,
  );
  grip(pad, f, [-17, 3], [-9.4, -8, -8.4, -10]);
  const th = loc(f, taper([17, 22, 3.6], [15, 12, 3.2], [11, 3, 2.5]));
  pad.ink(th, P.skin, [[P.skinSh, lee(th, 2, 0.6)]]);
  sleeve(pad, elbow, out(f, [-1, 46]), 15, 11.5);
}

// ---------- pozlar
interface Pose extends Look {
  body?: Pt;
  head?: Pt;
  under?(pad: Sheet): void;
  front?(pad: Sheet): void;
}
export function serkanPose(o: Pose): InkFrame {
  const pad = new Sheet(),
    body = o.body ?? [0, 0];
  o.under?.(pad);
  pad.shift = body;
  serkanTorso(pad);
  pad.shift = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  serkanHead(pad);
  features(pad, o);
  pad.shift = [0, 0];
  o.front?.(pad);
  return pad.frame(1, [2, 2]);
}
const talk = (i: 0 | 1): Pose => ({
  body: [1, i],
  head: [0, i ? 0 : -1],
  look: 1,
  mouth: i ? 'talk2' : 'talk',
  brow: [
    ['rest', 0],
    ['up', i ? -3 : -5],
  ],
  front(pad) {
    const n: Loc = { o: [58, 167 + i], a: 1.12 };
    hand(pad, n, 'chest');
    sleeve(pad, [2, 206], out(n, [0, 9]), 15, 11.5);
    farArm(pad, { o: [184, 164 + i * 2], a: 0.38 + i * 0.12 }, [203, 262], 'open');
  },
});
const POSES: Pose[] = [
  // 0 bekleyiş: el cepte, kart iki parmak arasında jilet gibi, tek kaş havada
  { front: (pad) => farArm(pad, { o: [187, 158], a: 0.12 }, [200, 262], 'card') },
  // 1 dinleme: "bir dakika" parmağı, telefonda takvim, göz boss'ta
  {
    body: [-2, 0],
    look: 3,
    mouth: 'hmm',
    brow: [
      ['rest', 1],
      ['up', -5],
    ],
    front(pad) {
      phone(pad, { o: [50, 134], a: -0.1 }, [22, 262]);
      farArm(pad, { o: [189, 160], a: 0.06 }, [202, 262], 'one');
    },
  },
  // 2 imza: deste iskambil gibi açılır, camda parıltı
  {
    body: [0, 1],
    head: [-1, 0],
    look: 1,
    flash: true,
    mouth: 'grin',
    brow: [
      ['mad', 1],
      ['up', -4],
    ],
    front: (pad) => fan(pad, { o: [168, 164], a: 0.04 }, [185, 262]),
  },
  // 3 gerilme: kart yakın omzun arkasına çekilir
  {
    body: [-3, 2],
    head: [3, 1],
    look: 3,
    mouth: 'smirk',
    brow: [
      ['mad', 1],
      ['mad', 1],
    ],
    front(pad) {
      const f: Loc = { o: [80, 166], a: -0.85, s: -1 };
      sleeve(pad, [160, 159], [148, 204], 16.5, 15, false, false);
      hand(pad, f, 'card');
      watch(pad, f);
      sleeve(pad, [146, 196], out(f, [0, 12]), 15, 11.5);
    },
  },
  // 4 atış: kart ekrana doğru, destenin kalanı peşinden
  {
    body: [3, 2],
    head: [-5, 1],
    look: 3,
    mouth: 'shout',
    brow: [
      ['mad', 1],
      ['mad', 1],
    ],
    front(pad) {
      // boss sahnesi vuruş anında figürü ~14 px sağa iter: kart ve el x ≤ 210'da kalır
      streak(pad, [191, 114], [161, 56], [192, 64]);
      farArm(pad, { o: [174, 163], a: 0.32 }, [156, 252], 'flick');
      card(pad, { o: [177.5, 44], a: 0.36 }, 44, 30);
      card(pad, { o: [156, 84], a: 0.7 }, 18, 12);
      card(pad, { o: [165, 110], a: -0.3 }, 14, 10);
    },
  },
  // 5 "ara beni": göz kırpar, başparmak kulakta, serçe çenede
  {
    body: [-2, 0],
    wink: true,
    mouth: 'grin',
    brow: [
      ['up', -2],
      ['rest', 1],
    ],
    front: (pad) => farArm(pad, { o: [172, 122], a: -1.05, s: -1 }, [204, 212], 'call'),
  },
  talk(0),
  talk(1),
];
/** Bugünkü `SERKAN_FIGURE_FRAMES` ile aynı anahtarlar. */
export const SERKAN_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  POSES.map((o, i) => [`serkanf_${i}`, () => serkanPose(o)]),
);
/** Yüz merkezi (kare pikseli) */
export const SERKAN_INK_FACE: Pt[] = POSES.map(({ body = [0, 0], head = [0, 0] }) => [
  CX + body[0] + head[0],
  78 + body[1] + head[1],
]);
