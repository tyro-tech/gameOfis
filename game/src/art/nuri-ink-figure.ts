import type { Pt } from './cel';
import { any, INK, inLimb, inOval, inPoly, KEY, lee, smooth, type InkFrame, type Mask } from './pinar-ink';
import { gaze, INK_H } from './pinar-ink-figure';
import { SuitPad } from './mehmet-ink-figure';

/**
 * Don Juan Nuri, mürekkep dili, büyük figür 240×184. Tamamen kel (tepesinde tek sert parıltı), ince ve ortadan ayrık
 * bıyığının uçları yukarı kıvrık, yakası açık pembe gömlek, altın zincir, kırmızı gül. Komiği kendine duyduğu sarsılmaz
 * güven: gülü boss'a kibarca uzatır, kendi kendini selamlar, yaprağı kendi üstüne kendi saçar.
 *
 * Kare anahtarları ve sırası bugünkü figürle aynı (`nurif_0..8`: bekleyiş, telefonda bıyığını burar, fark eder, gülü
 * koklar, uzatır, eğilir, yaprak saçar, söz ×2). Telefonda yazı ve uygulama arayüzü yok. Ölçüler tuval pikselidir.
 */
const K = 0.1286,
  CX = 104,
  H = INK_H * K;
/** İskelet (px). Test bu sayıları ölçer. */
export const NURI_INK_BONES = {
  head: H,
  shoulder: 1.62 * H,
  joint: [55, 150] as Pt,
  upper: 1.3 * H,
  fore: 1.05 * H,
  hand: 0.7 * H,
  palm: 0.31 * H,
};
export const NURI_INK_PAL = {
  skin: '#f4bd8f',
  skinSh: '#cf8960',
  skinHi: '#ffe0bb',
  shine: '#fffaf0',
  lid: '#dd9a70',
  stache: '#2c1a12',
  stacheHi: '#7a4b2b',
  pink: '#f0628f',
  pinkSh: '#b0356a',
  pinkHi: '#ffa9c4',
  collar: '#ffd0de',
  collarSh: '#e88fae',
  /** sağdan arka ışık: pembe gömlekte açık, tende persona rengi */
  rim: '#ffc4d6',
  rimSkin: '#ff5d8f',
  gold: '#f0b92c',
  goldSh: '#a8701a',
  goldHi: '#fff0a0',
  rose: '#e2263f',
  roseSh: '#93112d',
  roseHi: '#ff8a90',
  stem: '#3fb368',
  stemSh: '#1f7043',
  phone: '#2b3044',
  phoneHi: '#59628a',
  screen: '#a8c8ff',
  screenSh: '#5f86d8',
  white: '#fffaf0',
  mouth: '#5a1a22',
  tongue: '#d9566b',
  lip: '#b5604f',
} as const;
const P = NURI_INK_PAL;

// ---------- araçlar (tuval pikseli)
const poly = (...p: Pt[]) => inPoly(p),
  blob = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  both =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.every((f) => f(x, y));
type Digit = [number, number, number][];
/** düğüm başına kalınlıklı kırık çizgi */
const taper = (...p: Digit): Mask =>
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
  );
/** yerel çerçeve: `o` merkez, `a` radyan, `s` = −1 ayna, `k` büyütme */
interface Loc {
  o: Pt;
  a: number;
  s?: 1 | -1;
  k?: number;
}
const loc =
    ({ o, a, s = 1, k = 1 }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = (x - o[0]) / k,
        dy = (y - o[1]) / k,
        c = Math.cos(a),
        n = Math.sin(a);
      return m((dx * c + dy * n) * s, dy * c - dx * n);
    },
  out = ({ o, a, s = 1, k = 1 }: Loc, [x, y]: Pt): Pt => [
    o[0] + k * (x * s * Math.cos(a) - y * Math.sin(a)),
    o[1] + k * (x * s * Math.sin(a) + y * Math.cos(a)),
  ];
const mir = (p: Pt[]): Pt[] => p.map(([x, y]): Pt => [2 * CX - x, y]);

// ---------- baş
/** yumurta kafa: geniş kubbe, dar yuvarlak çene */
const FACE = blob(
  [104, 28],
  [88, 30.6],
  [77.6, 40],
  [73, 55],
  [73.6, 72],
  [76.4, 88],
  [82.6, 101],
  [92, 111],
  [101, 115],
  [109, 115],
  [118, 111],
  [126.6, 101],
  [131.6, 88],
  [134, 72],
  [134.4, 55],
  [130, 40],
  [120, 30.6],
);
/** kulak ve kel kafa: hatlar hariç (avatar da kullanır) */
export function nuriHead(pad: SuitPad) {
  const b = pad.bold;
  pad.ink(inOval(135.6, 80, 4.4, 9), P.skinSh, [[P.rimSkin, inOval(138.6, 79, 1.8 * b, 6)]]);
  pad.ink(inOval(71.4, 80, 5.2, 9.6), P.skin, [[P.skinSh, inOval(72.6, 81, 2.8, 6)]]);
  pad.ink(FACE, P.skin, [
    [
      P.skinSh,
      any(
        both(lee(FACE, 6, 1), (x) => x > 104),
        poly([134, 86], [122, 95], [118, 108], [122, 118], [138, 110]),
        both(FACE, (_, y) => y > 112),
      ),
    ],
    [P.skinHi, blob([80, 50], [82, 40], [91, 33.6], [103, 32.6], [104, 37], [96, 41], [89, 47], [84, 54])],
    // tek sert parıltı: cilalı kel
    [P.shine, blob([86, 42], [90, 37.4], [97, 36], [98, 38.6], [92, 41.6], [88, 46])],
    [P.rimSkin, both(lee(FACE, 2.4 * b, 0), (x, y) => x > 122 && y > 36 && y < 74)],
  ]);
}

// ---------- yüz hatları
const FKEY: Record<string, string> = { ...KEY, v: P.lid, s: P.skinSh, h: P.skinHi, b: '#2c1a12' };
/** yakın göz 19, uzak göz 15 sütun; ağır kapak: kendinden emin yarım bakış */
const EYES_N = {
    rest: [
      '....ccccccccccc....',
      '..ccvvvvvvvvvvvcc..',
      '.vvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvv',
      'lllllllllllllllllll',
      'll.WWEEEEEEWWWWW.l.',
      '...wwEggEEEIwwww...',
      '....wEggEEIIwww....',
      '.....wEIiiIww......',
      '......sssssss......',
    ],
    charm: [
      '....ccccccccccc....',
      '..ccvvvvvvvvvvvcc..',
      '.vvvvvvvvvvvvvvvvv.',
      'lllllllllllllllllll',
      'll.WEEEEEEEEWWWW.l.',
      '...wEggEEEEIwwww...',
      '...wEggEEEEIwwww...',
      '....wEEEEIIIwww....',
      '.....wEIiiIww......',
      '......sssssss......',
    ],
    wide: [
      '.....lllllllll.....',
      '...lllllllllllll...',
      '..lWWWWWWWWWWWWWl..',
      '..lwwwwwEEEEwwwwl..',
      '..lwwwwEggEEEwwwl..',
      '..lwwwwEggEIEwwwl..',
      '..lwwwwEEIIIEwwwl..',
      '...lwwwwEIiIwwwl...',
      '....lwwwwwwwwwl....',
      '.....lllllllll.....',
    ],
    shut: [
      '...................',
      '..ccccccccccccccc..',
      '.vvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvv',
      'l.vvvvvvvvvvvvvvv.l',
      'lll.vvvvvvvvvvv.lll',
      '..lllll.....lllll..',
      '....lllllllllll....',
      '.....l..l..l.......',
      '...................',
    ],
  },
  EYES_F = {
    rest: [
      '..cccccccccc...',
      '.cvvvvvvvvvvcc.',
      'vvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvv',
      'lllllllllllllll',
      'l.WEEEEEEWWW.ll',
      '..wEggEEEIww...',
      '..wEggEEIIw....',
      '...wEIiiIw.....',
      '....sssss......',
    ],
    charm: [
      '..cccccccccc...',
      '.cvvvvvvvvvvcc.',
      'vvvvvvvvvvvvvv.',
      'lllllllllllllll',
      'l.EEEEEEEEWW.ll',
      '..EggEEEEIww...',
      '..EggEEEEIww...',
      '..wEEEEIIIw....',
      '...wEIiiIw.....',
      '....sssss......',
    ],
    wide: [
      '....lllllll....',
      '..lllllllllll..',
      '.lWWWWWWWWWWWl.',
      '.lwwwwEEEEwwwl.',
      '.lwwwEggEEEwwl.',
      '.lwwwEggEIEwwl.',
      '.lwwwEEIIIEwwl.',
      '..lwwwEIiIwwl..',
      '...lwwwwwwwl...',
      '....lllllll....',
    ],
    shut: [
      '...............',
      '..ccccccccccc..',
      '.vvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvv',
      'l.vvvvvvvvvvv.l',
      'lll.vvvvvvv.lll',
      '..llll...llll..',
      '....lllllll....',
      '.....l..l......',
      '...............',
    ],
  };
type Eye = keyof typeof EYES_N;
type Mouth = 'smirk' | 'pout' | 'oops' | 'grin' | 'talk' | 'talk2';
export interface NuriLook {
  eyes?: [Eye, Eye];
  look?: number;
  /** kaşların kalkması (px): yakın, uzak */
  brow?: Pt;
  mouth?: Mouth;
  /** eğilmiş baş: hatlar alta toplanır */
  bow?: boolean;
}
/** İnce, ortadan ayrık, uçları yukarı kıvrık bıyık (Murat Bey'in dolgun fırçasından bir bakışta ayrılır). */
function stache(pad: SuitPad, y: number, k = 1) {
  const half = (s: number): Digit => [
      [CX + 1 + s * k * 2, y + 0.4, 1.6],
      [CX + 1 + s * k * 8, y + 1.8, 2.7],
      [CX + 1 + s * k * 14, y + 0.6, 2.1],
      [CX + 1 + s * k * 19, y - 3, 1.5],
      [CX + 1 + s * k * 19.6, y - 7, 1.3],
      [CX + 1 + s * k * 16.4, y - 8.4, 1.3],
    ],
    m = any(taper(...half(-1)), taper(...half(1)));
  pad.dab(m, P.stache);
  for (const s of [-1, 1])
    pad.dab(
      limb(0.55, [CX + 1 + s * k * 6, y + 0.6], [CX + 1 + s * k * 11, y + 0.4], [CX + 1 + s * k * 15, y - 1]),
      P.stacheHi,
    );
}
function features(pad: SuitPad, o: NuriLook) {
  const dy = o.bow ? 11 : 0,
    [sx, sy] = pad.shift,
    [n, f] = o.eyes ?? ['rest', 'rest'],
    [bn, bf] = o.brow ?? [0, 5],
    dark = '#2c1a12';
  // kaş: kalın, yay gibi
  pad.dab(taper([82, 63 - bn + dy, 1.6], [90, 58 - bn + dy, 2.5], [100, 61 - bn * 0.8 + dy, 1.9]), dark);
  pad.dab(
    taper([110, 61 - bf * 0.7 + dy, 1.9], [119, 57.4 - bf + dy, 2.5], [128.6, 62 - bf + dy, 1.4]),
    dark,
  );
  pad.stamp(81 + sx, 68 + sy + dy, gaze(EYES_N[n], o.look ?? 0), FKEY);
  pad.stamp(110 + sx, 68 + sy + dy, gaze(EYES_F[f], o.look ?? 0), FKEY);
  // burun: uzun, ucu yuvarlak; eğilince kısalır
  const t = o.bow ? 8 : 0;
  pad.dab(poly([104, 74 + dy + t], [106.4, 74 + dy + t], [107, 90 + dy], [103, 90 + dy]), P.skinHi);
  pad.dab(
    poly(
      [108, 74 + dy + t],
      [110.4, 82 + dy],
      [114.6, 90 + dy],
      [113, 93.6 + dy],
      [107.6, 93 + dy],
      [108.6, 86 + dy],
    ),
    P.skinSh,
  );
  pad.cut(0.9, [100.6, 90.6 + dy], [103, 93 + dy], [106.4, 94 + dy], [110.6, 93.4 + dy], [113.6, 91 + dy]);
  if (o.bow) return stache(pad, 96 + dy, 0.82);
  const m = o.mouth ?? 'smirk';
  if (m === 'smirk') {
    pad.cut(1, [97, 105.6], [105, 106.4], [113, 104], [116, 101.6]);
    pad.dab(poly([101, 108.4], [110, 107.6], [108, 109.8], [103, 110]), P.lip);
  } else if (m === 'pout') {
    pad.dab(inOval(105, 105.4, 5, 2.8), P.lip);
    pad.cut(0.9, [100, 105.4], [105, 104.6], [110, 105.4]);
  } else if (m === 'oops') {
    pad.cut(0.9, [98, 107], [104, 105], [112, 106.4]);
    pad.dab(poly([102, 108.6], [109, 108.6], [108, 110], [103, 110]), P.lip);
  } else if (m === 'grin')
    pad.ink(
      poly([95, 103], [117, 102], [113, 108], [106, 110.4], [99, 108]),
      P.white,
      [
        [P.white, () => true],
        [KEY.W, (_, y) => y > 107.6],
      ],
      1,
    );
  else {
    const h = m === 'talk' ? 8.4 : 5;
    pad.ink(
      poly([96, 103], [116, 102.4], [113, 102.6 + h], [106, 104 + h], [99, 102.6 + h]),
      P.mouth,
      [
        [P.white, (_, y) => y < 105],
        [P.tongue, inOval(106, 104 + h, 5, h * 0.36)],
      ],
      1,
    );
  }
  stache(pad, 98);
}

// ---------- gövde: yakası açık pembe gömlek, altın zincir
const SHIRT: Pt[] = [
    [88, 126],
    [74, 131],
    [58, 135],
    [45, 139],
    [37.6, 147],
    [35, 162],
    [33, 200],
    [33, 250],
    [104, 250],
    [104, 188],
    [92, 164],
    [86, 142],
  ],
  COLLAR: Pt[] = [
    [88, 119.6],
    [79, 126],
    [65, 147],
    [81, 158],
    [86.4, 151],
    [103, 188],
    [94, 156],
    [89, 136],
  ];
export function nuriTorso(pad: SuitPad) {
  const w = pad.bold === 1 ? 1 : 1.5;
  // boyun ve açık göğüs
  pad.ink(poly([90, 100], [119, 100], [120, 128], [130, 134], [104, 200], [78, 134], [89, 128]), P.skin, [
    [
      P.skinSh,
      any(
        poly([86, 100], [124, 100], [124, 119], [113, 124], [98, 122], [86, 115]),
        poly([114, 100], [130, 100], [130, 150], [111, 176], [112, 146]),
      ),
    ],
  ]);
  // köprücük
  pad.dab(limb(0.8, [93, 137], [99, 140], [102, 143]), P.skinSh);
  // zincir: halka halka, ucunda yuvarlak madalyon
  const chain = limb(1.5 * w, [CX - 15, 132], [CX - 9.6, 146], [CX, 155], [CX + 9.6, 146], [CX + 15, 132]);
  pad.ink(
    chain,
    P.gold,
    [
      [P.goldSh, (x, y) => (Math.floor((y + Math.abs(x - CX) * 0.4) / 1.6) & 3) === 0],
      [P.goldHi, (x, y) => x < CX && (Math.floor((y + (CX - x) * 0.4) / 1.6) & 3) === 2],
    ],
    1,
  );
  pad.ink(inOval(CX, 160.6, 5.6, 5.8), P.gold, [
    [P.goldSh, both(inOval(CX, 160.6, 5.6, 5.8), (x, y) => x - CX + (y - 160.6) > 2.4)],
    [P.goldHi, inOval(CX - 1.8, 158.6, 2.2, 1.6)],
  ]);
  for (const s of [0, 1]) {
    const S = poly(...(s ? mir(SHIRT) : SHIRT)),
      C = poly(...(s ? mir(COLLAR) : COLLAR)),
      at = (...p: Pt[]) => (s ? mir(p) : p);
    pad.ink(S, P.pink, [
      [
        P.pinkSh,
        s
          ? any((x) => x > 160, poly([104, 186], [112, 180], [116, 250], [104, 250]))
          : poly([30, 176], [48, 164], [56, 172], [58, 250], [30, 250]),
      ],
      ...(s
        ? ([[P.rim, both(lee(S, 2.6 * w, 0), (x, y) => x > 150 && y > 138)]] as [string, Mask][])
        : ([
            [P.pinkHi, blob([45, 146], [54, 141.6], [68, 138], [58, 144], [47, 151], [42, 162], [40.6, 154])],
          ] as [string, Mask][])),
      // kumaş kıvrımı
      [P.pinkSh, limb(0.9 * w, ...at([60, 160], [66, 172], [78, 180]))],
    ]);
    pad.cut(0.9 * w, ...at([55, 155], [57, 168], [56, 250]));
    pad.ink(
      C,
      s ? P.collarSh : P.collar,
      s ? [[P.collar, both(C, lee(C, -3, 0))]] : [[P.white, limb(0.9 * w, [80, 129], [71, 146])]],
    );
  }
}

// ---------- kol ve el
/** Gömlek kolu omuzdan bileğe konik; bilekte açık pembe manşet. El çiziminden sonra çağrılır. */
function sleeve(pad: SuitPad, pts: Pt[], f: Loc, rim = false) {
  const b = out(f, [0, 13]),
    all = [...pts, b],
    n = all.length - 1,
    m = taper(
      ...all.map(([x, y], i): [number, number, number] => [x, y, i === n ? 11.4 : i === n - 1 ? 14.6 : 15.4]),
    ),
    cut = loc(f, (_, y) => y > 11),
    body = both(m, cut),
    cuff = loc(f, poly([-10.4, 4], [10.4, 4], [11.6, 14], [-11.6, 14]));
  pad.ink(body, P.pink, [
    [P.pinkSh, lee(m, 6.4, 3)],
    [P.pinkHi, (x, y) => m(x - 2.2, y - 1.8) && !m(x - 5, y - 4)],
    [P.pink, loc(f, (_, y) => y > 44 || y < 17)],
    [
      P.pinkSh,
      both(
        lee(m, 6.4, 3),
        loc(f, (_, y) => y > 44 || y < 17),
      ),
    ],
    ...(rim ? ([[P.rim, both(lee(m, 2.4, 0), (x) => x > 120)]] as [string, Mask][]) : []),
  ]);
  pad.ink(cuff, P.collar, [[P.collarSh, loc(f, (x) => x > 3)]]);
}
const PALM = blob(
    [-7.4, 3],
    [-11.2, -8],
    [-12.6, -18],
    [-11.6, -27],
    [-4, -29],
    [6, -29],
    [12.2, -25],
    [12.2, -14],
    [8.4, -4],
    [7.4, 3],
  ),
  WRIST = limb(6.4, [0, 14], [0, -2]),
  digit = (x: number, ...p: Pt[]): Digit => [
    [x, -22, 3],
    ...p.map(([u, v], i): [number, number, number] => [u, v, i ? 2.3 : 2.8]),
  ],
  curl = (x: number): Digit => [
    [x, -24.4, 3],
    [x - 0.6, -13.6, 2.6],
  ];
interface Grip {
  mass: Digit[];
  front: Digit[];
  slits?: Pt[][];
}
/** El: bilek (0, 0), parmaklar yukarı (−y), başparmak solda. */
const HANDS: Record<'back' | 'pinch' | 'fist' | 'open', Grip> = {
  back: {
    mass: [
      digit(-9, [-9.2, -38], [-8.4, -46]),
      digit(-3, [-3, -40], [-2.6, -51]),
      digit(3.1, [3.3, -39], [3.5, -49]),
      digit(8.8, [9.2, -35], [9.2, -42]),
      [
        [-7, -9, 3.7],
        [-15.4, -19, 2.9],
        [-17.4, -28, 2.3],
      ],
    ],
    front: [],
    slits: [
      [
        [-6, -28],
        [-5.6, -46],
      ],
      [
        [0.1, -28],
        [0.6, -49],
      ],
      [
        [6.2, -28],
        [6.4, -43],
      ],
    ],
  },
  /** başparmak ile işaret parmağı uçta kapanır (ucu −8, −41), öbür üç parmak kıvrık; havada tek parmak yok */
  pinch: {
    mass: [
      [
        [-7, -22, 3.2],
        [-7.4, -33, 2.9],
        [-8, -41, 2.2],
      ],
      [
        [-9.2, -9, 3.6],
        [-14.6, -20, 3.1],
        [-12.6, -32, 2.6],
        [-9.4, -39, 2],
      ],
    ],
    front: [curl(-1), curl(4.6), curl(9.8)],
    slits: [
      [
        [-10.6, -24],
        [-10.4, -33],
      ],
    ],
  },
  fist: {
    mass: [],
    front: [
      curl(-8.8),
      curl(-2.5),
      curl(3.8),
      curl(9.8),
      [
        [-10.2, -8, 3.2],
        [-7, -14.6, 2.9],
        [3, -15, 2.5],
      ],
    ],
  },
  open: {
    mass: [
      digit(-8.8, [-12.6, -38], [-13.8, -48]),
      digit(-2.6, [-3.4, -40], [-2.8, -53]),
      digit(3.7, [5.6, -39], [7.4, -50]),
      digit(9.2, [14, -34], [17.8, -42]),
      [
        [-7, -8, 3.7],
        [-16, -17, 2.9],
        [-21.6, -24.6, 2.3],
      ],
    ],
    front: [],
  },
};
function hand(pad: SuitPad, f: Loc, kind: keyof typeof HANDS) {
  const { mass, front, slits = [] } = HANDS[kind],
    tone = (m: Mask): [string, Mask][] => [[P.skinSh, lee(m, 1.6, 1.2)]],
    body = loc(f, any(WRIST, PALM, ...[...mass, ...front].map((d) => taper(...d))));
  pad.ink(body, P.skin, tone(body));
  if (kind === 'open')
    pad.dab(
      loc(f, any(limb(0.7, [-7, -20], [1, -17.6], [8, -19]), limb(0.7, [-6, -6], [-3, -11], [-4.4, -15]))),
      P.skinSh,
    );
  for (const d of front) {
    const m = loc(f, taper(...d));
    pad.ink(m, P.skin, tone(m), 1);
  }
  if (kind === 'fist') pad.dab(loc(f, inOval(-9.4, -6.4, 3.2, 3.2)), P.skin, [INK]);
  for (const p of slits) pad.dab(loc(f, limb(0.55, ...p)), INK);
}

// ---------- gül, yaprak, telefon
/** Gül: `at` goncanın ortası, `end` sapın ucu. Taç yaprakları iki ton, altta sert gölge, katları mürekkep çizgi. */
function rose(pad: SuitPad, at: Pt, end: Pt, k = 1) {
  const a = Math.atan2(end[0] - at[0], end[1] - at[1]) * -1,
    f: Loc = { o: at, a, k },
    len = Math.hypot(end[0] - at[0], end[1] - at[1]) / k,
    stem = loc(f, limb(1.7, [0, 9], [1.4, len * 0.55], [0, len])),
    leaf = loc(
      f,
      blob(
        [1, len * 0.46],
        [6, len * 0.36],
        [13, len * 0.32],
        [18, len * 0.28],
        [15, len * 0.42],
        [8, len * 0.48],
      ),
    ),
    bloom = loc(
      f,
      any(
        inOval(0, -1, 13, 12),
        inOval(-8, -4, 7.6, 8.6),
        inOval(8, -4, 7.6, 8.6),
        inOval(-5, 6, 8.4, 7),
        inOval(5.4, 6, 8.4, 7),
        inOval(0, -9.6, 8, 5.4),
      ),
    ),
    fold = (...p: Pt[]) => pad.dab(both(bloom, loc(f, limb(0.62, ...p))), INK);
  pad.ink(stem, P.stem, [[P.stemSh, lee(stem, 1.4, 0.4)]]);
  pad.ink(leaf, P.stem, [[P.stemSh, loc(f, (x, y) => y > len * 0.4 - (x - 8) * 0.012 * len)]]);
  // çanak yaprakları
  pad.ink(
    loc(f, poly([-10, 10], [0, 7], [10, 10], [7, 15], [3, 13.4], [0, 18], [-3, 13.4], [-7, 15])),
    P.stem,
  );
  pad.ink(bloom, P.rose, [
    [
      P.roseSh,
      any(
        lee(bloom, 4.4 * k, 3.6 * k),
        loc(
          f,
          both(inOval(0, -4.4, 6.4, 5.4), (x, y) => y > -6 || x > 1),
        ),
      ),
    ],
    [
      P.roseHi,
      loc(
        f,
        any(
          blob([-14, -6], [-11, -11], [-6, -10.6], [-9, -6], [-12, -1]),
          blob([-10, 5], [-6, 3.6], [-3, 6], [-7, 8.6]),
        ),
      ),
    ],
  ]);
  // katlar: ortada sarmal, dışta üç dudak
  fold(
    [-3, -4],
    [0, -6],
    [3, -4.4],
    [2, -1.6],
    [-2.6, -1.4],
    [-6, -4],
    [-4.6, -8.4],
    [1, -10],
    [6.4, -7.4],
    [6.6, -1.6],
    [2, 1.8],
  );
  fold([-15, -1], [-9, 0.6], [-4, 4.6], [-1, 10]);
  fold([15, -2], [9.4, 0], [4, 4], [-3, 5]);
}
function petal(pad: SuitPad, x: number, y: number, a: number, k = 1) {
  const f: Loc = { o: [x, y], a, k },
    m = loc(
      f,
      blob(
        [-8.4, 2.6],
        [-5, -2.4],
        [0, -5.4],
        [5.4, -5.6],
        [7.4, -2],
        [5.6, 0],
        [6.4, 3],
        [2.6, 5.4],
        [-3, 4.6],
      ),
    );
  pad.ink(m, P.rose, [
    [P.roseSh, any(lee(m, 1.8, 2.2), loc(f, poly([-9, 3.4], [-6, 0], [-1, 1.6], [-4, 5])))],
    [P.roseHi, loc(f, blob([-2, -2], [1, -4], [4.6, -4], [2, -1.6]))],
  ]);
}
/** Telefon: arkası (yalnız mercek) ya da ekranda kendisi; yazı, logo ve uygulama arayüzü yok. */
function phone(pad: SuitPad, f: Loc, screen = false) {
  const body = loc(f, (x, y) => {
      const u = Math.max(0, Math.abs(x) - 11),
        v = Math.max(0, Math.abs(y) - 23);
      return u * u + v * v <= 16;
    }),
    at = (m: Mask) => loc(f, m);
  pad.ink(body, P.phone, [
    [P.phoneHi, lee(body, -2, -1)],
    [P.rimSkin, lee(body, 1.8, 0)],
  ]);
  if (!screen) {
    pad.ink(
      at(inOval(-6, -17, 4.4, 4.4)),
      P.phoneHi,
      [
        [INK, at(inOval(-5.4, -16.4, 2.8, 2.8))],
        [P.screen, at(inOval(-6.6, -17.6, 1.2, 1.2))],
      ],
      1,
    );
    pad.dab(at(any(limb(0.8, [-7, 4], [6, -9]), limb(0.8, [-7, 9], [2, 0]))), P.phoneHi);
    return;
  }
  const s: Mask = (x, y) => Math.abs(x) <= 12 && Math.abs(y) <= 23.6;
  pad.dab(at(s), P.screen);
  // ekranda o: kel, bıyıklı, pembe gömlekli
  pad.dab(at(both(s, inOval(0, 22, 12, 12))), P.pink);
  pad.dab(at(poly([-3, 6], [3, 6], [3, 14], [-3, 14])), P.skinSh);
  pad.dab(at(inOval(0, -2, 8, 10)), P.skin);
  pad.dab(at(inOval(-3, -7.4, 2.4, 1.8)), P.shine);
  pad.dab(
    at(
      any(
        poly([-5, -3], [-1.6, -3], [-1.6, -1.4], [-5, -1.4]),
        poly([1.6, -3], [5, -3], [5, -1.4], [1.6, -1.4]),
      ),
    ),
    INK,
  );
  pad.dab(at(any(limb(0.9, [-6, 1.4], [-4, 3.4], [0, 2.8], [4, 3.4], [6, 1.4]))), P.stache);
}

// ---------- pozlar
interface Pose extends NuriLook {
  body?: Pt;
  head?: Pt;
  front?(pad: SuitPad): void;
}
export function nuriPose(o: Pose): InkFrame {
  const pad = new SuitPad(),
    body = o.body ?? [0, 0];
  pad.shift = body;
  nuriTorso(pad);
  pad.shift = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  nuriHead(pad);
  features(pad, o);
  pad.shift = [0, 0];
  o.front?.(pad);
  return pad.frame(1, [2, 2]);
}
/** bilek yeri: `pinch` parmak uçları verilen noktada birleşsin */
const pinchAt = ([x, y]: Pt, a: number, s: 1 | -1 = 1): Loc => {
  const [u, v] = out({ o: [0, 0], a, s }, [-9.6, -40]);
  return { o: [x - u, y - v], a, s };
};
/** yakın el göğüste: "bendeniz" */
const bosom = (pad: SuitPad, at: Pt = [58, 182], a = 1.12) => {
  const f: Loc = { o: at, a };
  hand(pad, f, 'back');
  sleeve(pad, [[34, 216]], f);
};
/** gül mikrofon: uzak el sapı tutar */
const mic = (pad: SuitPad) => {
  const f: Loc = { o: [170, 172], a: -0.5 };
  rose(pad, [140, 112], [163, 168]);
  hand(pad, f, 'fist');
  sleeve(pad, [[184, 222]], f, true);
};
const talk = (mouth: Mouth, y: number): Pose => ({
  head: [0, y],
  eyes: ['charm', 'charm'],
  look: 1,
  brow: [2, 5],
  mouth,
  front(pad) {
    mic(pad);
    const f: Loc = { o: [60, 166 + y * 3], a: -0.86, s: -1 };
    hand(pad, f, 'open');
    sleeve(pad, [[46, 226]], f);
  },
});
const POSES: Pose[] = [
  // 0 bekleyiş: gül iki parmak arasında, öteki el yakasında, bir kaş havada
  {
    front(pad) {
      // sap işaret parmağının önünden, başparmağın altından geçer; ucu avuçta görünür
      const f = pinchAt([50, 136], 0.1, -1),
        thumb = loc(f, taper(...HANDS.pinch.mass[1]));
      hand(pad, f, 'pinch');
      sleeve(pad, [[36, 214]], f);
      rose(pad, [44, 82], [50, 164]);
      pad.ink(thumb, P.skin, [[P.skinSh, lee(thumb, 1.6, 1.2)]], 1);
      pad.dab(loc(f, inOval(-8.4, -8.6, 3.6, 3.8)), P.skin, [INK]);
      const g: Loc = { o: [150, 170], a: -0.72 };
      hand(pad, g, 'fist');
      sleeve(pad, [[180, 214]], g, true);
    },
  },
  // 1 boss konuşurken: telefon kamerasında bıyığını burar
  {
    head: [-2, 0],
    look: -3,
    brow: [2, 3],
    mouth: 'pout',
    front(pad) {
      phone(pad, { o: [32, 120], a: -0.14 });
      const f: Loc = { o: [34, 172], a: -0.08, s: -1 };
      hand(pad, f, 'fist');
      sleeve(pad, [[38, 222]], f);
      const g = pinchAt([125, 92], -0.62);
      hand(pad, g, 'pinch');
      sleeve(pad, [[176, 196]], g, true);
    },
  },
  // 2 sözün onda olduğunu fark eder: telefon inmiş (ekranda kendisi), parmak bıyıkta kalmış
  {
    head: [0, -2],
    eyes: ['wide', 'wide'],
    brow: [6, 7],
    mouth: 'oops',
    front(pad) {
      phone(pad, { o: [44, 134], a: 0.12 }, true);
      const f: Loc = { o: [38, 186], a: 0.12, s: -1 };
      hand(pad, f, 'fist');
      sleeve(pad, [[36, 226]], f);
      const g = pinchAt([127, 90], -0.62);
      hand(pad, g, 'pinch');
      sleeve(pad, [[178, 194]], g, true);
    },
  },
  // 3 imza: gülü koklar
  {
    body: [0, 1],
    head: [3, 1],
    eyes: ['shut', 'shut'],
    brow: [3, 4],
    front(pad) {
      bosom(pad);
      const f = pinchAt([158, 154], -0.42);
      rose(pad, [141, 113], [163, 166]);
      hand(pad, f, 'pinch');
      sleeve(pad, [[190, 220]], f, true);
    },
  },
  // 4 gülü boss'a uzatır: gül öne büyür
  {
    body: [2, 2],
    head: [-2, 0],
    eyes: ['charm', 'charm'],
    look: 2,
    brow: [1, 5],
    mouth: 'grin',
    front(pad) {
      bosom(pad, [60, 183]);
      rose(pad, [181, 78], [152, 170], 1.36);
      const f: Loc = { o: [176, 158], a: -0.98, s: -1, k: 1.12 };
      hand(pad, f, 'fist');
      sleeve(pad, [[196, 230]], f, true);
      petal(pad, 160, 34, 0.5);
    },
  },
  // 5 kendi kendine selam: tepe öne gelir, el göğüste, kol yana açık
  {
    body: [0, 18],
    head: [0, 6],
    bow: true,
    eyes: ['shut', 'shut'],
    brow: [1, 1],
    front(pad) {
      bosom(pad, [54, 186], 1.2);
      const f: Loc = { o: [171, 130], a: 0.34 };
      hand(pad, f, 'open');
      sleeve(pad, [[166, 222]], f, true);
      petal(pad, 44, 66, 0.6);
      petal(pad, 152, 40, -0.5);
      petal(pad, 184, 52, 0.9, 0.8);
    },
  },
  // 6 yaprağı kendi üstüne kendi saçar, tek gözle alkış bekler
  {
    eyes: ['shut', 'charm'],
    look: 1,
    brow: [3, 7],
    mouth: 'grin',
    front(pad) {
      const f: Loc = { o: [45, 136], a: -0.12, s: -1 };
      hand(pad, f, 'open');
      sleeve(pad, [[45, 222]], f);
      const g: Loc = { o: [172, 135], a: 0.2 };
      hand(pad, g, 'open');
      sleeve(pad, [[166, 222]], g, true);
      for (const [x, y, a, k] of [
        [40, 58, 0.5, 1.1],
        [66, 22, -0.4, 1],
        [137, 17, 0.9, 1],
        [168, 50, -0.7, 1.1],
        [193, 66, 0.2, 0.9],
        [144, 131, -0.5, 0.9],
        [26, 34, 1.3, 0.8],
      ])
        petal(pad, x, y, a, k);
    },
  },
  // 7–8 söz: gül mikrofon olur, öteki el salona
  talk('talk', -1),
  talk('talk2', 0),
];
/** Bugünkü `NURI_FIGURE_FRAMES` ile aynı sıra ve anahtarlar. */
export const NURI_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  POSES.map((o, i) => [`nurif_${i}`, () => nuriPose(o)]),
);
/** yüz ortası (tuval pikseli) */
export const NURI_INK_FACE: Pt[] = POSES.map(({ body = [0, 0], head = [0, 0], bow }): Pt => [
  CX + body[0] + head[0],
  78 + body[1] + head[1] + (bow ? 11 : 0),
]);
