import type { Pt } from './cel';
import {
  any,
  INK,
  INK_PAL,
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
import { gaze } from './pinar-ink-figure';

/**
 * EYT Mahmut, mürekkep dili (Cenk 2026-12-22: "bunun üzerinden devam edelim", "vücut ve uzuvları doğru altın oran,
 * simetrik"): büyük figür 240×184, kare anahtarları ve sırası bugünkü figürle aynı (`mahmutf_0..5`). Araçlar
 * `pinar-ink.ts`'ten; çizim burada piksel koordinatıyla yazılır (u = x − yüz ortası, y = kare satırı).
 *
 * Kimlik: siyah, geriye taranmış saç (saç çizgisi önde), bıyıksız kirli sakal (sert kenarlı ton lekesi + birkaç nokta),
 * kaldırılmış tek kaş, kum rengi uzun kollu gömlek, cepte mavi kalem, gazete, kehribar tespih. Kilo yalnız gövde eninde:
 * baş, el ve kol boyu öbür personalarla aynı. Yaş işareti (kırışık, torba, beyaz tel) yok.
 */
export const MAHMUT_PAL = {
  skin: '#eab288',
  skinSh: '#c9835d',
  skinHi: '#fbd7ae',
  stub: '#c8937a',
  stubSh: '#9f6c5b',
  dot: '#6d4a45',
  hair: INK_PAL.hair,
  hairLo: INK_PAL.hairLo,
  hairMid: INK_PAL.hairMid,
  hairHi: INK_PAL.hairHi,
  /** arka ışık: persona rengi (kehribar) */
  rim: '#ffb347',
  shirt: '#dfcda3',
  shirtSh: '#b59d6f',
  shirtHi: '#f6ebcd',
  collar: '#fdf7e8',
  collarSh: '#d8caa9',
  pen: '#3f7fd0',
  penSh: '#274f92',
  paper: '#fbf6ea',
  paperSh: '#d5cab1',
  line: '#b0a794',
  head: '#34323e',
  banner: '#e8a03a',
  fax: '#e8edf5',
  faxMid: '#a9b4ca',
  faxSh: '#75819f',
  rub: '#2b2b3a',
  rubHi: '#6a6b8e',
  red: '#e5453b',
  redHi: '#ffa08a',
  redSh: '#9c2029',
  lcd: '#1d7a4b',
  lcdHi: '#6be8a4',
  bead: '#e08a1e',
  beadHi: '#ffcf78',
} as const;
const P = MAHMUT_PAL;

/** kaynak birimi başına piksel ve baş boyu (tepe 28 → çene 115), Pınar'la aynı */
const K = 0.1286;
export const MAHMUT_INK_H = 87;
/** İskelet (px): test bu sayıları ölçer. Kilo yalnız `shoulder` ve `belly`de; kol, el, baş kurala uyar. */
export const MAHMUT_INK_BONES = {
  /** gömlek dahil omuz genişliği */
  shoulder: 1.95 * MAHMUT_INK_H,
  /** iki kolun arasında kalan gövde */
  belly: 1.5 * MAHMUT_INK_H,
  /** omuz başı (eklem) */
  joint: [64, 146] as Pt,
  upper: 1.3 * MAHMUT_INK_H,
  fore: 1.05 * MAHMUT_INK_H,
  hand: 0.7 * MAHMUT_INK_H,
  /** dört parmak (elin eni) */
  palm: 0.33 * MAHMUT_INK_H,
};

// ---------- piksel koordinatlı çizim
/** px maskesi → kaynak birimi (el titremesi kaynak biriminde kalır) */
const src =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K, (y - 44) * K + 1);
type Spot = [string, Mask];
const draw = (pad: InkPad, m: Mask, base: string, spots: Spot[] = [], lw = 2) =>
  void pad.shape(
    src(m),
    base,
    spots.map(([c, f]): Spot => [c, src(f)]),
    lw,
  );
const tint = (pad: InkPad, m: Mask, c: string, only?: string[]) => void pad.spot(src(m), c, only);
const poly = (...p: Pt[]) => inPoly(p),
  soft = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  flipU = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]);
/** mürekkep çizgi (kıvrım, dikiş) */
const pen = (pad: InkPad, r: number, ...p: Pt[]) => draw(pad, limb(r, ...p), INK, [], 0);

/** yerel çerçeve: `o` merkezli, `a` radyan dönük */
interface Loc {
  o: Pt;
  a: number;
}
const loc =
    ({ o, a }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(dx * c + dy * s, dy * c - dx * s);
    },
  out = ({ o, a }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * Math.sin(a),
    o[1] + x * Math.sin(a) + y * Math.cos(a),
  ];

// ---------- baş
/** arka saç: yanlar kısa, kulağın üstünde başa yapışır */
const HAIR: Pt[] = [
  [-33.5, 80],
  [-35.6, 72],
  [-35.6, 56],
  [-31, 44],
  [-20, 36],
  [20, 36],
  [31, 44],
  [35.6, 56],
  [35.6, 72],
  [33.5, 80],
];
/** yüz: geniş alın, dolgun yanak, köşeli kısa çene */
const JAW: Pt[] = [
  [0, 42],
  [18, 43],
  [29, 52],
  [32, 66],
  [33.4, 80],
  [34, 91],
  [30.4, 102],
  [20, 111.6],
  [0, 115],
];
const FACE = inPoly(smooth([...JAW, ...flipU(JAW.slice(1, -1)).reverse()]));
/** sakalın üst sınırı: favoriden yanağa iner, ağzın altından geçer (üst dudak boş: bıyık yok) */
const CHEEK: Pt[] = [
  [-38, 78],
  [-30, 82],
  [-27, 90],
  [-19, 96],
  [-14, 105],
  [-7, 109],
  [7, 109],
  [14, 105],
  [19, 96],
  [27, 90],
  [30, 82],
  [38, 78],
  [38, 120],
  [-38, 120],
];
const DOTS: Pt[] = [
  [-29, 90],
  [-26, 96],
  [-29, 98],
  [-32, 87],
  [-20, 98],
  [-31, 94],
  [-22, 101],
  [-25, 104],
  [-18, 104],
  [-19, 109],
  [-12, 110],
  [-4, 112],
  [4, 111],
  [11, 110],
  [17, 105],
  [20, 109],
  [22, 101],
  [32, 88],
  [19, 98],
  [24, 105],
  [26, 95],
  [29, 99],
  [30, 91],
];

const MKEY: Record<string, string> = {
  ...KEY,
  v: '#d6976c',
  s: P.skinSh,
  h: P.skinHi,
  R: '#a9574c',
  r: '#d0806c',
  M: '#5a1a22',
  t: '#d9566b',
  d: P.stubSh,
};
/** yüz 66 px: göz 20×6, iris 8; kapak ağır, kuyruk yok (kirpik değil kapak çizgisi) */
const EYE_L = [
    '....cccccccccccc....',
    '..ccvvvvvvvvvvvvcc..',
    '.vvvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvvv.',
    'llllllllllllllllllll',
    'llllllllllllllllllll',
    '.lWWWWEEEEEEEEWWWWl.',
    '..wwwwEggEEEEIwwww..',
    '..wwwwEggEEEIIwwww..',
    '...wwwEEEEIIIIwww...',
    '....wwwIIiiIIwww....',
    '......cccccccc......',
  ],
  SHUT = [
    '....................',
    '..ccvvvvvvvvvvvvcc..',
    '.vvvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvvv.',
    'llvvvvvvvvvvvvvvvvll',
    '.lllvvvvvvvvvvvvlll.',
    '...llllllllllllll...',
    '......llllllll......',
  ],
  BROWS = {
    /** düz ve alçak: ağır, kalın */
    rest: [
      '.......bbbbbbbbbbb..',
      '..bbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb',
      '.bbbbbbbbbbbbbbbbb..',
      '..bbbbbb............',
    ],
    /** kaldırılmış tek kaş */
    up: [
      '.......bbbbbbbb.....',
      '....bbbbbbbbbbbbbb..',
      '..bbbbbbbbbbbbbbbbbb',
      '.bbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbb...bbbbbbbb',
      'bbbbbb.........bbbbb',
      'bbb................b',
    ],
  },
  /** geniş uç, iki kanat */
  NOSE = ['.l...........l.', 'll...........ll', '.l..l.....l..l.', '....lllllll....'],
  MOUTHS = {
    none: [],
    /** kendinden memnun: sağ köşe yukarıda */
    smirk: [
      '................ll',
      '..............lll.',
      '....RRRRRRRlllll..',
      '.lllllllllllll....',
      'll.rrrrrrrrr......',
      '....rrrrrrr.......',
      '..................',
      '.....sssssss......',
    ],
    flat: [
      '..................',
      '....RRRRRRRRRR....',
      '.llllllllllllllll.',
      'll.rrrrrrrrrrrr.ll',
      '.....rrrrrrrr.....',
      '..................',
      '......ssssss......',
    ],
    purse: [
      '..................',
      '.....RRRRRRRR.....',
      '....RRRRRRRRRR....',
      '...llllllllllll...',
      '....rrrrrrrrrr....',
      '......rrrrrr......',
      '..................',
      '......ssssss......',
    ],
    talk: [
      '....RRRRRRRRR.....',
      '..RRlllllllllRll..',
      '..lwwwwwwwwwwwl...',
      '..lwwwwwwwwwwwl...',
      '..lMMMMMMMMMMMl...',
      '...lMMttttttMl....',
      '...llttttttll.....',
      '.....llllll.......',
      '.....rrrrrr.......',
      '..................',
      '.....ssssss.......',
    ],
  };
const flip = (r: string[]) => r.map((q) => [...q].reverse().join(''));

interface Face {
  look?: number;
  shut?: boolean;
  /** [biçim, dikey kayma]: sol, sağ */
  brow?: [[keyof typeof BROWS, number], [keyof typeof BROWS, number]];
  mouth?: keyof typeof MOUTHS;
}
function head(pad: InkPad, o: Face) {
  draw(pad, inPoly(HAIR), P.hair);
  draw(pad, FACE, P.skin, [
    [P.skinSh, lee(FACE, 4, -1)],
    [P.skinHi, poly([-20, 55], [-5, 53], [-7, 61], [-19, 62])],
  ]);
  // sakal: sert kenarlı leke, gölge yanı koyu, birkaç nokta
  const beard = inPoly(CHEEK);
  tint(pad, beard, P.stub, [P.skin, P.skinHi]);
  tint(pad, beard, P.stubSh, [P.skinSh]);
  tint(pad, (u, y) => beard(u, y) && y > 111 - Math.abs(u) * 0.12, P.stubSh, [P.stub]);
  const X = Math.round(pad.at[0] + pad.shift[0]),
    R = (y: number) => y + Math.round(pad.shift[1]);
  for (const [u, y] of DOTS) if (pad.d[R(y) * pad.w + X + u] !== INK) pad.px(P.dot, X + u, R(y));
  // favori: yandan sakala incelerek iner
  for (const s of [-1, 1])
    draw(
      pad,
      poly([s * 36, 50], [s * 27, 50], [s * 28.6, 62], [s * 30, 74], [s * 32.4, 84], [s * 36, 84]),
      P.hair,
      [],
      0,
    );
  // kulaklar en önde: saç arkasında kalır
  for (const s of [-1, 1]) {
    const e = soft([s * 34, 72], [s * 38, 70], [s * 42, 75], [s * 41, 85], [s * 37, 92], [s * 34, 90]);
    draw(pad, e, s < 0 ? P.skin : P.skinSh, [
      [s < 0 ? P.skinSh : P.stubSh, limb(1.5, [s * 37.4, 76], [s * 38, 84])],
      ...(s > 0 ? ([[P.rim, lee(e, 2)]] as Spot[]) : []),
    ]);
  }
  // tepe: geriye taranmış, alından kalkan kütle
  const crown = inPoly([
    [-35, 66],
    [-35.8, 56],
    [-35.4, 48],
    [-32.6, 39.6],
    [-27, 33],
    [-19, 28.8],
    [-9, 27],
    [6, 27],
    [16, 28.4],
    [25, 32.6],
    [31.6, 39],
    [35, 47.6],
    [35.8, 56],
    [35, 66],
    [30, 64],
    [28, 55],
    [22, 50.6],
    [8, 48.6],
    [-9, 48.6],
    [-22, 51],
    [-28, 56],
    [-30, 64],
  ]);
  draw(pad, crown, P.hair, [
    [
      P.hairMid,
      any(
        poly([-20, 48], [-14, 48], [-11, 39], [-2, 32], [7, 29], [-8, 29], [-17, 35]),
        poly([-8, 47], [-2, 47], [3, 39], [12, 33], [20, 32], [8, 31], [-2, 37]),
        poly([4, 46], [10, 46], [15, 40], [24, 36], [28, 37], [18, 34], [9, 38]),
        poly([16, 47], [21, 48], [25, 43], [31, 43], [33, 46], [28, 39.6], [20, 41]),
        poly([-34, 64], [-31, 64], [-29, 50], [-23, 40], [-28, 40], [-33.6, 50]),
      ),
    ],
    [P.hairHi, poly([-28, 45], [-25, 37], [-15, 31], [-10, 31], [-19, 39], [-23, 47])],
    [P.rim, (u, y) => u > 14 && !crown(u + 2.6, y - 1.6)],
  ]);
  tint(pad, (u, y) => Math.abs(u) > 28 && Math.abs(u) < 34 && y > 58 && y < 68, P.hair, [INK]);
  // ---- yüz haritaları
  const [bl, br] = o.brow ?? [
      ['rest', 0],
      ['up', -4],
    ],
    eye = o.shut ? SHUT : gaze(EYE_L, o.look ?? 0),
    eyeR = o.shut
      ? flip(SHUT)
      : gaze(
          flip(EYE_L).map((r) => r.replace(/I(E+)gg/, 'Egg$1I')),
          o.look ?? 0,
        );
  pad.stamp(X - 27, R(74), eye, MKEY).stamp(X + 7, R(74), eyeR, MKEY);
  pad.stamp(X - 28, R(65) + bl[1], BROWS[bl[0]], MKEY).stamp(X + 8, R(65) + br[1], flip(BROWS[br[0]]), MKEY);
  // burun: geniş, düz sırt
  tint(pad, poly([-4, 77], [-1, 77], [-1, 89], [-5, 89]), P.skinHi, [P.skin]);
  tint(pad, poly([3, 75], [6, 84], [7, 90], [7, 93], [3, 92]), P.skinSh, [P.skin]);
  pad.stamp(X - 7, R(90), NOSE, MKEY);
  pad.stamp(X - 9, R(99), MOUTHS[o.mouth ?? 'smirk'], MKEY);
}

// ---------- gövde
const SIDE: Pt[] = [
  [1, 151],
  [22, 118],
  [36, 121],
  [57, 127],
  [73, 136],
  [81, 149],
  [85, 167],
  [87, 190],
  [2, 190],
];
/** kol: konik kumaş, sol üstte ışık, sağ altta gölge; ucunda açık manşet */
function sleeve(pad: InkPad, a: Pt, b: Pt, ra = 16, rb = 12, o: { rim?: boolean; cuff?: boolean } = {}) {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = Math.hypot(ex, ey),
    m: Mask = (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (L * L))),
        r = ra + (rb - ra) * t;
      // ucu düz: yuvarlak kapak manşetin üstüne taşmasın
      return (
        (x - a[0]) * ex + (y - a[1]) * ey <= L * L &&
        (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r
      );
    };
  draw(pad, m, P.shirt, [
    [P.shirtHi, (x, y) => m(x - 7, y - 4) && !m(x - 4, y - 3) && m(x - 3, y - 2)],
    [P.shirtSh, lee(m, 6, 4)],
    ...(o.rim ? ([[P.rim, lee(m, 3)]] as Spot[]) : []),
  ]);
  const n = [ex / L, ey / L],
    q = (along: number, across: number): Pt => [
      b[0] + n[0] * along - n[1] * across,
      b[1] + n[1] * along + n[0] * across,
    ];
  // kıvrım: dirsek tarafında iki kısa mürekkep çizgi
  pen(pad, 0.8, q(-16, -rb + 1), q(-12, -rb + 8));
  if (o.cuff !== false)
    draw(pad, poly(q(-5, rb + 1), q(3, rb + 1), q(3, -rb - 1), q(-5, -rb - 1)), P.collar, [
      [
        P.collarSh,
        poly(
          q(-6, rb * 0.1),
          q(5, rb * 0.1),
          q(5, ex > 0 ? rb * 2 : -rb * 2),
          q(-6, ex > 0 ? rb * 2 : -rb * 2),
        ),
      ],
    ]);
}
/** gömlek: iki yan simetrik, kollar arasında dolgun gövde; açık yaka, patlet, cep ve kalem */
function torso(pad: InkPad) {
  // boyun ve açık yaka: tek parça ten, ortası gölgeli
  draw(pad, poly([-24, 98], [24, 98], [25, 122], [0, 152], [-25, 122]), P.skinSh, [
    [P.skin, poly([-28, 119], [-14, 121], [-4, 152], [-28, 152])],
    [P.skin, poly([5, 127], [17, 122], [2, 152], [-4, 152])],
  ]);
  const r = inPoly(
      smooth(SIDE.slice(0, 8), 4)
        .slice(0, -7)
        .concat([
          [87, 190],
          [0, 190],
        ]),
    ),
    l: Mask = (x, y) => r(-x, y);
  draw(pad, l, P.shirt, [
    [P.shirtHi, poly([-66, 140], [-56, 133], [-42, 130], [-44, 136], [-58, 142], [-66, 152])],
    [P.shirtHi, poly([-50, 152], [-34, 149], [-24, 149], [-26, 154], [-42, 159], [-50, 170])],
    [P.shirtSh, poly([-90, 168], [-66, 160], [-58, 190], [-90, 190])],
  ]);
  draw(pad, r, P.shirt, [
    [P.shirtSh, (u, y) => u > 71 - (y - 130) * 0.04 || (u > 60 - (y - 148) * 0.24 && u < 66 && y > 148)],
    [P.shirtHi, poly([12, 152], [22, 150], [20, 156], [12, 164])],
    [P.rim, (u, y) => lee(r, 3.2, -1)(u, y) && u > 44],
  ]);
  // kol ayrımı: gövde dolgun, çizgi aşağı doğru dışa açılır
  for (const s of [-1, 1]) pen(pad, 0.95, [s * 57, 147], [s * 61, 156], [s * 65, 170], [s * 67, 190]);
  // patlet
  draw(pad, poly([-6, 151], [0, 146], [7, 150], [7, 190], [-6, 190]), P.shirt, [
    [P.shirtHi, poly([-7, 140], [-2, 140], [-2, 190], [-7, 190])],
  ]);
  for (const y of [159, 175]) {
    draw(pad, inOval(0.6, y, 2.1, 2.1), P.collar, [], 1);
    // düğme hizasında gergin kumaş
    pen(pad, 0.7, [-8, y + 1], [-17, y - 2]);
    pen(pad, 0.7, [9, y + 1], [18, y - 2]);
  }
  // cep ve kalem
  draw(pad, poly([31, 142], [36, 142], [36, 160], [31, 160]), P.pen, [[P.penSh, (u) => u > 33.6]]);
  draw(pad, poly([24, 153], [46, 152], [47, 170], [36, 176], [25, 171]), P.shirt, [
    [P.shirtSh, poly([42, 150], [50, 150], [50, 180], [42, 180])],
    [P.shirtHi, poly([22, 150], [42, 150], [42, 157], [22, 157])],
  ]);
  // yaka: iki yanda aynı
  const flap: Pt[] = [
    [23, 112],
    [35, 122],
    [30, 144],
    [4, 149],
    [16, 132],
  ];
  draw(pad, poly(...flipU(flap)), P.collar, [
    [P.collarSh, poly([-34, 152], [-34, 136], [-24, 139], [-6, 144], [-2, 152])],
  ]);
  draw(pad, poly(...flap), P.collarSh, [
    [P.collar, poly([22, 110], [28, 115], [21, 134], [10, 147], [2, 151], [16, 132])],
  ]);
}

// ---------- eller
/** uca doğru incelen parmak */
const cone = (a: Pt, b: Pt, ra: number, rb: number): Mask => {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = ex * ex + ey * ey;
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L)),
      r = ra + (rb - ra) * t;
    return (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r;
  };
};
/** dört parmak: ucun x'i, kökün ve ucun y'si, kök ve uç yarıçapı; toplam en 0,33 H */
const FINGERS = [
  [13, 0, 1.4, 3.2, 2.5],
  [16, 7.4, 7.8, 3.2, 2.5],
  [15, 14.8, 14.6, 3.1, 2.4],
  [11, 21.8, 21, 2.8, 2.2],
];
/** Kenarı saran el: ayası dışarıda, dört parmak önde (dış kontur kalın, araları 1 px). `s` = 1 soldan, −1 sağdan sarar. */
function grip(pad: InkPad, f: Loc, s: 1 | -1 = 1, reach = 1) {
  const S = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * s, y]);
  draw(
    pad,
    loc(
      f,
      inPoly(
        smooth(
          S([
            [-5, -3],
            [3, -3],
            [5, 26],
            [2, 35],
            [-13, 34],
            [-11.5, 22],
            [-9.5, 8],
          ]),
        ),
      ),
    ),
    P.skin,
    [[P.skinSh, loc(f, (u, y) => y > 23 || (s < 0 && u > 5.6))]],
  );
  const all = FINGERS.map(([x, y, v, ra, rb]) => ({
    x: x * reach * s,
    v,
    m: loc(f, cone([-4 * s, y], [x * reach * s, v], ra, rb)),
  }));
  draw(pad, any(...all.map((q) => q.m)), P.skin);
  for (const { x, v, m } of all)
    draw(
      pad,
      m,
      P.skin,
      [
        [P.skinSh, loc(f, (_, q) => q > v + 0.9)],
        // kısa kesilmiş tırnak
        [P.skinHi, loc(f, (u, q) => (u - x) * s > -0.6 && q < v + 0.6)],
      ],
      1,
    );
}
/** yumruğun üstüne kapanan başparmak (eşya tutan `grip`te başparmak eşyanın arkasında kalır) */
function thumb(pad: InkPad, f: Loc, s: 1 | -1 = 1) {
  const m = loc(
    f,
    any(cone([-7.6 * s, 7], [-3 * s, -3.4], 4, 3.4), cone([-3 * s, -3.4], [8 * s, -4.6], 3.4, 2.6)),
  );
  draw(pad, m, P.skin, [
    [P.skinSh, lee(m, 1, 2)],
    [P.skinHi, loc(f, (u, q) => u * s > 7.4 && q < -4.4)],
  ]);
  tint(pad, loc(f, inOval(-6.4 * s, 8, 3.4, 4)), P.skin, [INK]);
}
/** elin bileği (kol buraya iner) */
const wrist = (f: Loc, s: 1 | -1 = 1): Pt => out(f, [-6 * s, 31]);
/** İşaret parmağı: yerel çerçevede yukarı bakar, öbür üçü avuca kıvrık, başparmak önde. */
function pointing(pad: InkPad, f: Loc) {
  draw(pad, loc(f, limb(7, [-1, 6], [-1, 17])), P.skin, [[P.skinSh, loc(f, (u) => u > 2)]]);
  const index = loc(f, cone([-6, 2], [-6.8, -26], 3.8, 2.7));
  draw(pad, index, P.skin, [
    [P.skinSh, loc(f, (u) => u > -5.4)],
    [P.skinHi, loc(f, (u, v) => u < -5.6 && v < -24)],
  ]);
  // boğum
  draw(pad, loc(f, limb(0.7, [-8.4, -11], [-6.4, -11])), P.skinSh, [], 0);
  draw(pad, loc(f, soft([-10, -7], [6, -9], [13, -5], [12, 8], [4, 12], [-9, 11])), P.skin, [
    [P.skinSh, loc(f, (u, v) => v > 5 || u > 9)],
  ]);
  const curl = [1, 7, 12.6].map((x, i): [number, Mask] => [
    x,
    loc(f, cone([x, -8.6 + i * 1.5], [x, 1 + i * 0.4], 3, 2.6)),
  ]);
  draw(pad, any(...curl.map((q) => q[1])), P.skin);
  for (const [x, m] of curl) draw(pad, m, P.skin, [[P.skinSh, loc(f, (u, v) => u > x + 0.9 || v > 1.2)]], 1);
  draw(pad, loc(f, cone([-9, 7], [3.6, 3.4], 3.3, 2.6)), P.skin, [[P.skinSh, loc(f, (_, v) => v > 6.2)]], 1);
}

// ---------- gazete
const PAPERS: string[] = [P.paper, P.paperSh];
/** Gazete sayfası (yazı yok: bant, manşet, fotoğraf, sütun çizgisi). `o` sol üst köşe; `dark`: gölgedeki yarı. */
function page(
  pad: InkPad,
  f: Loc,
  w: number,
  h: number,
  o: { dark?: boolean; banner?: boolean; photo?: Pt } = {},
) {
  const base = o.dark ? P.paperSh : P.paper,
    box = (x0: number, y0: number, x1: number, y1: number): Mask =>
      loc(f, (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1),
    ink = (m: Mask, c: string) => tint(pad, m, c, [...PAPERS, P.line]);
  draw(
    pad,
    loc(
      f,
      inPoly([
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ]),
    ),
    base,
    [[P.paperSh, loc(f, (x) => x > w - 4)], ...(o.dark ? ([[P.line, loc(f, (x) => x < 3)]] as Spot[]) : [])],
  );
  let y = 6;
  if (o.banner !== false) {
    ink(box(5, y, w - 6, y + 6), P.banner);
    y += 10;
  }
  ink(box(5, y, w * 0.86, y + 4), P.head);
  ink(box(5, y + 7, w * 0.6, y + 10), P.head);
  y += 15;
  const [px, py] = o.photo ?? [w * 0.46, y],
    pw = w - 6 - px;
  for (let v = y; v < h - 3; v += 5) {
    const beside = v + 2 > py - 2 && v < py + 24;
    if (!beside) ink(box(5, v, w - (Math.round(v) % 3 === 0 ? 14 : 7), v + 2), P.line);
    else if (px > 16) ink(box(5, v, px - 4, v + 2), P.line);
  }
  // düşen çubuklar
  ink(box(px, py, px + pw, py + 22), P.head);
  tint(pad, box(px + 2, py + 2, px + pw - 2, py + 20), o.dark ? P.line : P.paperSh, [P.head]);
  for (let i = 0; i * 5 + 8 < pw; i++)
    tint(pad, box(px + 4 + i * 5, py + 5 + i * 3.4, px + 7 + i * 5, py + 20), P.head, [P.paperSh, P.line]);
}
/** kehribar tespih: taneler ipin üstünde, ucunda püskül */
function beads(pad: InkPad, p: Pt[]) {
  for (const [x, y] of p)
    draw(pad, inOval(x, y, 3, 3), P.bead, [[P.beadHi, inOval(x - 1, y - 1, 1.3, 1.3)]], 1);
}

// ---------- faks
/** `o` güvertenin sol arka köşesi; `press`: tuş basılı */
function fax(pad: InkPad, [X, Y]: Pt, press = false) {
  const p = (...q: Pt[]) => poly(...q.map(([a, b]): Pt => [X + a, Y + b])),
    L = (r: number, ...q: Pt[]) => limb(r, ...q.map(([a, b]): Pt => [X + a, Y + b])),
    O = (a: number, b: number, rx: number, ry: number) => inOval(X + a, Y + b, rx, ry);
  // kâğıt yuvası
  draw(pad, p([14, -11], [80, -11], [84, 6], [10, 6]), P.faxSh, [
    [P.faxMid, p([14, -12], [80, -12], [81, -7], [13, -7])],
  ]);
  // güverte
  draw(pad, p([6, 0], [104, 0], [114, 26], [-2, 26]), P.fax, [
    [P.faxMid, p([84, -2], [106, -2], [118, 28], [94, 28])],
    [P.collar, p([8, 3], [30, 3], [26, 8], [6, 8])],
  ]);
  const front = p([-2, 26], [114, 26], [112, 76], [0, 76]);
  draw(pad, front, P.faxMid, [
    [P.fax, p([-3, 26], [5, 26], [6, 80], [-3, 80])],
    [P.faxSh, p([92, 24], [118, 24], [118, 80], [86, 80])],
    [P.faxSh, p([-3, 25], [118, 25], [118, 30], [5, 30])],
    [P.rim, lee(front, 3)],
  ]);
  for (const v of [37, 45])
    for (let i = 0; i < 7; i++)
      draw(
        pad,
        p([14 + i * 10, v], [20 + i * 10, v], [20 + i * 10, v + 4], [14 + i * 10, v + 4]),
        P.fax,
        [],
        0,
      );
  draw(pad, p([95, 38], [101, 38], [101, 44], [95, 44]), P.lcdHi, [], 1);
  // kırmızı tuş
  draw(pad, O(20, 17, 14, 6), P.rub);
  const dome = press ? O(20, 15, 10.5, 4.5) : O(20, 11, 10.5, 8);
  draw(pad, dome, P.red, [
    [P.redSh, lee(dome, 4, 3)],
    [P.redHi, press ? O(15, 13, 4, 1.4) : O(16, 7, 3.6, 2)],
  ]);
  // gösterge
  draw(pad, p([42, 9], [76, 9], [78, 20], [41, 20]), P.lcd, [
    [P.lcdHi, press ? p([46, 13], [73, 13], [73, 16], [46, 16]) : p([46, 13], [58, 13], [58, 16], [46, 16])],
  ]);
  // ahize
  const hand = any(L(5, [88, -4], [101, 20]), O(87, -5, 8, 6.5), O(102, 22, 8.5, 7));
  draw(pad, hand, P.rub, [
    [P.rubHi, any(L(1.2, [86, -8], [90, -5], [98, 12]), L(1, [97, 20], [100, 18]))],
    [P.rim, (x, y) => !hand(x + 2.4, y) && y < Y + 14],
  ]);
}
/** Akan faks kâğıdı: `path` boyunca şerit, enine baskı satırı. `from`: bu orandan sonrası öne kıvrılır (arka yüz, koyu). */
function ribbon(pad: InkPad, path: Pt[], w: [number, number], turn = 1) {
  const c = path.flatMap((b, i) => {
      if (i === path.length - 1) return [b];
      const a = path[Math.max(0, i - 1)],
        q = path[i + 1],
        d = path[Math.min(path.length - 1, i + 2)];
      return Array.from({ length: 10 }, (_, k): Pt => {
        const t = k / 10,
          g = (n: 0 | 1) =>
            0.5 *
            (2 * b[n] +
              (q[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * q[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * q[n] + d[n]) * t ** 3);
        return [g(0), g(1)];
      });
    }),
    len = [0];
  for (let i = 1; i < c.length; i++)
    len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const L = len[len.length - 1],
    rail = (side: 1 | -1) =>
      c.map((q, i): Pt => {
        const a = c[Math.max(0, i - 1)],
          b = c[Math.min(c.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          h = (w[0] + (w[1] - w[0]) * (len[i] / L)) * side;
        return [q[0] - ((b[1] - a[1]) / l) * h, q[1] + ((b[0] - a[0]) / l) * h];
      }),
    A = rail(1),
    B = rail(-1),
    cut = Math.round((c.length - 1) * turn);
  const part = (i0: number, i1: number, dark: boolean) => {
    const m = inPoly([...A.slice(i0, i1 + 1), ...B.slice(i0, i1 + 1).reverse()]);
    draw(pad, m, dark ? P.paperSh : P.paper, [[dark ? P.line : P.paperSh, lee(m, 4, 1)]]);
    // baskı satırları
    for (let s = 8, n = 0; s < L - 5; s += 7, n++) {
      const i = len.findIndex((q) => q >= s);
      if (i <= i0 + 1 || i >= i1 - 1) continue;
      const at = (t: number): Pt => [A[i][0] + (B[i][0] - A[i][0]) * t, A[i][1] + (B[i][1] - A[i][1]) * t];
      tint(pad, limb(0.95, at(0.2), at(n % 3 === 1 ? 0.58 : 0.8)), dark ? P.head : P.line, [
        P.paper,
        P.paperSh,
      ]);
    }
  };
  part(0, cut, false);
  if (cut < c.length - 1) part(cut, c.length - 1, true);
}
/** kopan kâğıt parçası */
function scrap(pad: InkPad, o: Pt, a: number, k = 1) {
  const f: Loc = { o, a },
    m = loc(
      f,
      inPoly([
        [-8 * k, -5 * k],
        [6 * k, -6 * k],
        [8 * k, 4 * k],
        [-6 * k, 6 * k],
      ]),
    );
  draw(pad, m, P.paper, [[P.paperSh, lee(m, 4, 2)]]);
  tint(
    pad,
    loc(f, (x, y) => Math.abs(y) < 1 && Math.abs(x) < 4 * k),
    P.line,
    PAPERS,
  );
}

// ---------- pozlar
interface Pose extends Face {
  body?: Pt;
  head?: Pt;
  /** gövdeden sonra, baştan önce */
  mid?(pad: InkPad): void;
  /** baştan sonra (öne) */
  front(pad: InkPad): void;
}
/** laf: kopan faks kâğıdı elinde, gazete koltuk altında */
const say = (mouth: Face['mouth']): Pose => ({
  look: 3,
  mouth,
  brow: [
    ['rest', 0],
    ['up', -4],
  ],
  mid(pad) {
    // koltuk altındaki gazete: katı önde
    const f: Loc = { o: [-64, 152], a: -0.12 };
    page(pad, f, 50, 24, { photo: [60, 0] });
    sleeve(pad, [-73, 158], [-77, 196], 15.5, 14.5, { cuff: false });
  },
  front(pad) {
    ribbon(
      pad,
      [
        [84, 178],
        [83, 140],
        [84, 100],
        [90, 62],
        [102, 44],
      ],
      [19, 19],
    );
    const f: Loc = { o: [104, 128], a: 0.06 };
    sleeve(pad, [100, 214], wrist(f, -1), 16, 12, { rim: true });
    grip(pad, f, -1);
  },
});
export const MAHMUT_INK_POSES: Pose[] = [
  // bekleyiş: gazete elde, tespih öbür elde
  {
    front(pad) {
      const l: Loc = { o: [-46, 134], a: -0.16 };
      sleeve(pad, [-84, 206], wrist(l), 16, 12);
      // tespih işaret parmağından asılı: bir kolu elin arkasında, öbürü parmakların önünden iner; başparmak ipi tutar
      beads(pad, [
        [-27, 160],
        [-25, 166],
        [-24, 172],
        [-25, 178],
        [-28, 184],
      ]);
      grip(pad, l, 1);
      beads(pad, [
        [-41, 131],
        [-40, 137],
        [-39, 143],
        [-38, 149],
        [-37, 155],
        [-37, 161],
        [-37, 167],
        [-37, 173],
        [-36, 179],
        [-33, 184],
      ]);
      thumb(pad, l);
      const n: Loc = { o: [46, 92], a: 0.1 };
      page(pad, n, 56, 82);
      const r: Loc = { o: [97, 136], a: 0.1 };
      sleeve(pad, [104, 216], wrist(r, -1), 16, 12, { rim: true });
      grip(pad, r, -1);
    },
  },
  // dinler: açık gazetenin üstünden bakar
  {
    look: 4,
    mouth: 'none',
    brow: [
      ['rest', 0],
      ['up', -4],
    ],
    head: [0, 1],
    front(pad) {
      page(pad, { o: [-88, 104], a: -0.045 }, 90, 100, { photo: [44, 36] });
      page(pad, { o: [2, 100], a: 0.045 }, 90, 100, { dark: true, photo: [40, 40] });
      const l: Loc = { o: [-84, 136], a: -0.05 },
        r: Loc = { o: [89, 136], a: 0.05 };
      sleeve(pad, [-84, 214], wrist(l), 16, 12);
      grip(pad, l, 1);
      sleeve(pad, [88, 214], wrist(r, -1), 16, 12, { rim: true });
      grip(pad, r, -1);
    },
  },
  // gazeteyi katlar, perdeler iner
  {
    shut: true,
    mouth: 'purse',
    body: [-1, 1],
    head: [-1, 0],
    brow: [
      ['up', -4],
      ['up', -4],
    ],
    front(pad) {
      draw(pad, poly([6, 130], [44, 116], [46, 190], [6, 190]), P.paperSh, [
        [P.line, poly([6, 128], [13, 126], [13, 190], [6, 190])],
      ]);
      for (let y = 134; y < 184; y += 6) tint(pad, limb(0.95, [17, y], [40, y - 8]), P.line, PAPERS);
      page(pad, { o: [-40, 128], a: 0.02 }, 47, 70);
      const l: Loc = { o: [-39, 146], a: 0 },
        r: Loc = { o: [45, 142], a: 0 };
      sleeve(pad, [-84, 200], wrist(l), 16, 12);
      grip(pad, l, 1);
      sleeve(pad, [90, 200], wrist(r, -1), 16, 12, { rim: true });
      grip(pad, r, -1);
    },
  },
  // parmak havada, önünde faks
  {
    look: 2,
    mouth: 'flat',
    body: [2, 0],
    brow: [
      ['rest', 1],
      ['up', -1],
    ],
    front(pad) {
      fax(pad, [10, 122]);
      const f: Loc = { o: [-70, 92], a: 0.06 };
      sleeve(pad, [-74, 206], out(f, [-1, 26]), 17, 12);
      pointing(pad, f);
    },
  },
  // basar: gözü karşıda, kâğıt başının üstüne fırlar
  {
    look: 4,
    mouth: 'smirk',
    body: [2, 1],
    head: [1, 1],
    brow: [
      ['rest', 1],
      ['up', -3],
    ],
    front(pad) {
      ribbon(
        pad,
        [
          [61, 126],
          [60, 92],
          [63, 54],
          [79, 26],
          [100, 24],
          [109, 46],
          [106, 76],
          [95, 96],
        ],
        [17, 18],
        0.6,
      );
      scrap(pad, [44, 24], -0.4);
      scrap(pad, [120, 104], 0.5, 0.9);
      fax(pad, [10, 122], true);
      const f: Loc = { o: [0, 136], a: 1.7 };
      sleeve(pad, [-76, 192], out(f, [-1, 24]), 17, 12);
      pointing(pad, f);
    },
  },
  say('talk'),
];

export function mahmutInkPose(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, K, [MID, 44], [104, 1], 2, 3),
    body = o.body ?? [0, 0];
  pad.shift = body;
  torso(pad);
  o.mid?.(pad);
  pad.shift = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  head(pad, o);
  pad.shift = body;
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `MAHMUT_FIGURE_FRAMES` ile aynı anahtarlar. */
export const MAHMUT_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  MAHMUT_INK_POSES.map((o, i) => [`mahmutf_${i}`, () => mahmutInkPose(o)]),
);
/** Sıraya bağlı olmayan ek kare: lafının sonunda ağzı kapanır, "ben söylemiştim" bakışı kalır. */
export const MAHMUT_INK_EXTRA: Record<string, () => InkFrame> = {
  mahmutf_said: () => mahmutInkPose(say('smirk')),
};
/** Yüz merkezi (kare pikseli) */
export const MAHMUT_INK_FACE: Pt[] = MAHMUT_INK_POSES.map(({ body = [0, 0], head: h = [0, 0] }) => [
  104 + body[0] + h[0],
  78 + body[1] + h[1],
]);
