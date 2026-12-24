import type { Pt } from './cel';
import {
  any,
  flip,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  lee,
  MID,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { gaze, INK_H } from './pinar-ink-figure';

/**
 * Demirbaş İbrahim, mürekkep dili: büyük figür 240×184 (Cenk 2026-12-22: "bunun üzerinden devam edelim" + "vücut ve
 * uzuvlarını doğru altın oran olarak simetrik doğru yapmalıyız"). Kare anahtarları ve sırası bugünkü `ibo-art.ts` ile aynı
 * (`ibof_0..6`: bekleyiş, dinler, yaka, parmak havada, tek tuş, laf ×2). Araçlar `pinar-ink.ts`'ten.
 *
 * Kim: ~40, on yıldır aynı prod'u ayakta tutan yazılımcı. Uzun köşeli yüz, düz kalın kaş, göz altı torbası, kıpırdamayan
 * ağız, şakakta kır; düz tepeli kısa saç. Fikir: beden kıpırdamaz, tek parmak iner, olan çevreye olur. Yakasındaki
 * demirbaş barkodunun aynısı laptopunda da yapışık (soyut çizgi, yazı yok). Gövde koordinatı: u = x − yüz ortası.
 */
export const IBO_PAL = {
  skin: '#e6b189',
  skinSh: '#bd7f5f',
  skinHi: '#f7d5ae',
  lid: '#d39c78',
  bag: '#c48a70',
  bagSh: '#97604e',
  lip: '#b56f5c',
  hair: '#30251f',
  hairLo: '#1d1512',
  hairMid: '#5d493d',
  hairHi: '#927a67',
  gray: '#a79e96',
  rim: '#5be0a3',
  coat: '#b98a57',
  coatSh: '#875d36',
  coatHi: '#dcb584',
  shirt: '#bcd5f1',
  shirtSh: '#85a5d3',
  shirtHi: '#f2f8ff',
  lap: '#b6bdca',
  lapSh: '#7c8596',
  lapHi: '#eceff5',
  keys: '#3a4150',
  paper: '#fbf6ea',
  paperSh: '#c9c6d3',
  pine: '#12392c',
  moss: '#2b9c6c',
  green: '#5be0a3',
  mint: '#c4ffe2',
} as const;
const P = IBO_PAL;

/** İskelet (kaynak birimi). Test bu sayıları ölçer. */
export const IBO_INK_BONES = {
  /** ceket dahil omuz genişliği */
  shoulder: 1.67 * INK_H,
  joint: [440, 1190] as Pt,
  upper: 1.3 * INK_H,
  fore: 1.05 * INK_H,
  hand: 0.7 * INK_H,
  palm: 0.33 * INK_H,
};

export const at = (p: Pt[]): Pt[] => p.map(([u, y]) => [u + MID, y]),
  poly = (...p: Pt[]) => inPoly(at(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(at(p), r);
const neg = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]);

/** yerel çerçeve: `o` (u, y) merkezli, `a` radyan dönmüş parça; `m` −1: yerel x aynalı (öbür el); `k` ölçek */
export interface Loc {
  o: Pt;
  a: number;
  m?: 1 | -1;
  k?: number;
}
export const loc =
    ({ o, a, m: f = 1, k = 1 }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - MID - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(((dx * c + dy * s) * f) / k, (dy * c - dx * s) / k);
    },
  out = ({ o, a, m = 1, k = 1 }: Loc, [x, y]: Pt): Pt => [
    o[0] + k * (x * m * Math.cos(a) - y * Math.sin(a)),
    o[1] + k * (x * m * Math.sin(a) + y * Math.cos(a)),
  ];
/** köşeleri yuvarlak kutu (yerel) */
export const slab =
  (x0: number, y0: number, x1: number, y1: number, r: number): Mask =>
  (x, y) => {
    const dx = Math.max(x0 + r - x, 0, x - x1 + r),
      dy = Math.max(y0 + r - y, 0, y - y1 + r);
    return x >= x0 && x <= x1 && y >= y0 && y <= y1 && dx * dx + dy * dy <= r * r;
  };

// ---------- baş
/** uzun, köşeli: şakak dik iner, çene köşesi belli, çene ucu düz */
const JAW: Pt[] = [
    [130, 330],
    [212, 420],
    [220, 540],
    [220, 700],
    [214, 800],
    [180, 878],
    [116, 928],
    [60, 934],
  ],
  FACE = poly(...JAW, ...neg(JAW).reverse()),
  EAR: Pt[] = [
    [214, 598],
    [246, 584],
    [266, 612],
    [262, 684],
    [244, 746],
    [212, 756],
  ],
  /** düz tepeli kısa saç: köşeli siluet, yandan ayrık, alın çizgisi hafif açılmış */
  CROP: Pt[] = [
    [-220, 700],
    [-236, 610],
    [-240, 480],
    [-232, 380],
    [-204, 306],
    [-156, 272],
    [-40, 262],
    [-22, 250],
    [70, 252],
    [170, 262],
    [208, 296],
    [234, 376],
    [242, 480],
    [236, 610],
    [220, 700],
    [202, 690],
    [206, 560],
    [194, 480],
    [176, 436],
    [158, 380],
    [80, 396],
    [-20, 390],
    [-104, 408],
    [-132, 376],
    [-170, 412],
    [-186, 470],
    [-206, 560],
    [-202, 690],
  ];
/** `rim`: sağ kenardaki yeşil ışığın eni (ekran yanınca kalınlaşır) */
export function iboHead(
  pad: InkPad,
  face: (X: number, row: (y: number) => number) => void,
  rim = 1,
  fine = true,
) {
  for (const s of [-1, 1]) {
    const m = poly(...EAR.map(([u, y]): Pt => [u * s, y]));
    pad.shape(m, s < 0 ? P.skin : P.skinSh, [
      [P.skinSh, poly([s * 226, 630], [s * 246, 622], [s * 246, 700], [s * 226, 716])],
      ...(s > 0 ? ([[P.rim, lee(m, 16 * rim)]] as [string, Mask][]) : []),
    ]);
  }
  pad.shape(FACE, P.skin, [
    [P.skinSh, lee(FACE, 26, -12)],
    // elmacığın altı çöker: iki yanda aynı açı, ışıksız yanda geniş
    [P.skinSh, poly([230, 700], [150, 742], [128, 822], [150, 940], [230, 940])],
    [P.skinSh, poly([-230, 742], [-188, 756], [-170, 830], [-150, 890], [-230, 880])],
    [
      P.skinHi,
      any(
        poly([-140, 452], [-20, 440], [-34, 512], [-126, 520]),
        poly([-196, 690], [-150, 712], [-160, 744], [-204, 726]),
      ),
    ],
    ...(rim > 1 ? ([[P.rim, lee(FACE, 9 * rim, -4 * rim)]] as [string, Mask][]) : []),
  ]);
  face(Math.round(pad.at[0] + pad.shift[0]), (y) => Math.round((y - 44) * pad.k + pad.at[1] + pad.shift[1]));
  const crop = poly(...CROP);
  pad.shape(crop, P.hair, [
    // ayrımdan sağa taranmış bant, tek leke
    [
      P.hairMid,
      poly([-194, 336], [-150, 298], [-66, 290], [-98, 332], [-112, 376], [-160, 386], [-204, 460]),
    ],
    [
      P.hairMid,
      poly([-34, 304], [70, 286], [164, 304], [192, 372], [120, 330], [40, 330], [-40, 366], [-62, 346]),
    ],
    [P.hairHi, poly([-20, 314], [66, 297], [120, 307], [50, 320], [-10, 342])],
    [P.hairLo, limb(fine ? 6 : 10, [-106, 410], [-92, 346], [-54, 290])],
    // şakaklar kır
    [
      P.gray,
      (x, y) =>
        Math.abs(x - MID) > 206 &&
        y > 500 &&
        y < 690 &&
        (fine ? (y + Math.abs(x - MID) * 0.6) % 40 < 20 : true),
    ],
    [P.rim, (x, y) => lee(crop, 18 * rim)(x, y) && x > MID + 150 && y > 292 && y < 560],
  ]);
}

/** yüz haritalarının harfleri */
export const IKEY: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  w: '#fffaf0',
  W: '#d3c8cb',
  E: '#1d120e',
  I: '#4c3020',
  i: '#7d5636',
  g: '#ffffff',
  b: '#1d1512',
  u: P.bag,
  U: P.bagSh,
  s: P.skinSh,
  h: P.skinHi,
  r: P.lip,
  M: '#5a1a22',
  t: '#c9605c',
};
/** ağır kapak, küçük iris, altında iki katlı torba (dış köşe solda; öbür göz aynası) */
const EYE = [
    '...ccccccccccccc...',
    '..vvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvv.',
    'lllllllllllllllllll',
    '.llllllllllllllllll',
    '..WWWWEEEEEEEWWWW..',
    '..wwwwEggEEEIwwww..',
    '...wwwEggEEIIwww...',
    '....wwwEIIiiww.....',
    '.....uuuuuuuuuu....',
    '..uuuuuuuuuuuuuu...',
    '.UuuuuuuuuuuuuuuU..',
    '..UUuuuuuuuuuuUU...',
    '....UUUUUUUUUU.....',
  ],
  SHUT = [
    '...................',
    '...ccccccccccccc...',
    '..vvvvvvvvvvvvvvv..',
    '.vvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvv.',
    '.vvvvvvvvvvvvvvvvv.',
    'lvvvvvvvvvvvvvvvvvl',
    'lllllllllllllllllll',
    '..lllllllllllllll..',
    '.....uuuuuuuuuu....',
    '..uuuuuuuuuuuuuu...',
    '.UuuuuuuuuuuuuuuU..',
    '..UUuuuuuuuuuuUU...',
    '....UUUUUUUUUU.....',
  ],
  BROWS = {
    rest: [
      '..bbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbbb',
      '.bbbbbbbbbbbbbbbbbb..',
    ],
    /** dış ucu kalkık tek kaş: yüzdeki tek hareket */
    up: [
      '....bbbbbbbbb........',
      '..bbbbbbbbbbbbbb.....',
      '.bbbbbbbbbbbbbbbbbb..',
      'bbbbbbbbbbbbbbbbbbbbb',
      'bbbbb...bbbbbbbbbbbbb',
      'bb..........bbbbbbbb.',
    ],
  },
  MOUTHS = {
    flat: [
      '...................',
      '..lllllllllllllll..',
      'lllllllllllllllllll',
      'l...rrrrrrrrrrr...l',
      '...................',
      '.....sssssssss.....',
      '......sssssss......',
    ],
    /** konuşurken bile kıpırdamaz: köşeli, dar yarık */
    talk: [
      '...rrrrrrrrrrrrr...',
      '..lllllllllllllll..',
      '..lWWWWWWWWWWWWWl..',
      '..lMMMMMMMMMMMMMl..',
      '..lMMMMMMMMMMMMMl..',
      '..lllllllllllllll..',
      '....rrrrrrrrrrr....',
      '...................',
      '......sssssss......',
    ],
    talk2: [
      '...................',
      '..lllllllllllllll..',
      '.llMMMMMMMMMMMMMll.',
      '..lllllllllllllll..',
      '....rrrrrrrrrrr....',
      '...................',
      '.....sssssssss.....',
      '......sssssss......',
    ],
  };
interface Face {
  look?: number;
  shut?: boolean;
  /** sağ (boss tarafı) kaş kalkık */
  up?: boolean;
  mouth?: keyof typeof MOUTHS;
}
function face(pad: InkPad, X: number, row: (y: number) => number, o: Face) {
  const e = row(645) - 5,
    m = o.shut ? SHUT : EYE,
    g = (q: string[]) => (o.shut ? q : gaze(q, o.look ?? 0));
  pad.stamp(X - 25, e, g(m), IKEY).stamp(X + 6, e, g(flip(m)), IKEY);
  pad.stamp(X - 26, row(556) - 1, BROWS.rest, IKEY);
  pad.stamp(X + 5, row(556) - (o.up ? 4 : 1), flip(BROWS[o.up ? 'up' : 'rest']), IKEY);
  // uzun düz burun: yan gölge + alt çizgi
  pad.spot(poly([-22, 640], [-8, 640], [-4, 762], [-24, 762]), P.skinHi);
  pad.spot(poly([14, 610], [24, 660], [44, 772], [20, 792], [10, 760]), P.skinSh);
  pad.stamp(X - 6, row(782), ['ll.........ll', '.lllll.lllll.', '...sssssss...'], IKEY);
  // burun kanadından ağza inen iki çizgi
  for (const s of [-1, 1]) pad.spot(limb(4, [s * 80, 768], [s * 106, 806], [s * 112, 836]), P.skinSh);
  pad.stamp(X - 9, row(836) - 1, MOUTHS[o.mouth ?? 'flat'], IKEY);
}

// ---------- giysi
const COAT: Pt[] = [
    [96, 1010],
    [156, 1000],
    [270, 1040],
    [420, 1078],
    [508, 1124],
    [548, 1210],
    [566, 1480],
    [96, 1480],
  ],
  LAPEL: Pt[] = [
    [140, 996],
    [186, 1008],
    [236, 1062],
    [208, 1092],
    [276, 1122],
    [126, 1480],
    [84, 1480],
    [96, 1300],
  ];
/**
 * Demirbaş etiketi: beyaz kâğıt + dikey çizgiler, yazı yok. Yakadaki ve laptoptaki aynı harita: adam da demirbaş, makine
 * de. (x, y) sol üst, kaynak birimi.
 */
const TAG = [
  'pppppppppppppppppp',
  'pppppppppppppppppp',
  'pllplpllplpplplllp',
  'pllplpllplpplplllp',
  'pllplpllplpplplllp',
  'pllplpllplpplplllp',
  'pllplpllplpplplllp',
  'pppppppppppppppppp',
  'qqqqqqqqqqqqqqqqqq',
];
function tag(pad: InkPad, [u, y]: Pt) {
  const [sx, sy] = pad.shift,
    x0 = Math.round((u + MID - pad.from[0]) * pad.k + pad.at[0] + sx),
    y0 = Math.round((y - pad.from[1]) * pad.k + pad.at[1] + sy);
  for (let v = -1; v <= TAG.length; v++)
    for (let q = -1; q <= TAG[0].length; q++)
      if ((v >= 0 && v < TAG.length) || (q >= 0 && q < TAG[0].length)) pad.px(INK, x0 + q, y0 + v);
  pad.stamp(x0, y0, TAG, { p: P.paper, q: P.paperSh, l: INK });
}
/** `fine` kapalı: avatar boyu (etiket, düğme ve kol dikişi basılmaz) */
export function iboTorso(pad: InkPad, rim = 1, fine = true) {
  // boyun: kalın, düz
  pad.shape(poly([-104, 850], [104, 850], [110, 1050], [-110, 1050]), P.skinSh, [
    [P.skin, poly([-110, 930], [-40, 930], [-46, 1060], [-120, 1060])],
  ]);
  // gömlek: en üst düğme de ilikli
  pad.shape(poly([-150, 1000], [150, 1000], [150, 1480], [-150, 1480]), P.shirt, [
    [P.shirtSh, poly([44, 1000], [160, 1000], [160, 1490], [44, 1490])],
    [P.shirtHi, poly([-96, 1130], [-60, 1130], [-60, 1480], [-90, 1480])],
  ]);
  if (fine) pad.shape(limb(3, [30, 1090], [30, 1480]), P.shirtSh, [], 0);
  if (fine) for (const y of [1120, 1246, 1372]) pad.shape(inOval(MID, y, 12, 12), P.shirtHi, [], 1);
  for (const s of [-1, 1]) {
    const flip = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
      m = poly(...flip(COAT)),
      l = poly(...flip(LAPEL));
    pad.shape(m, P.coat, [
      [
        P.coatSh,
        s > 0
          ? poly([402, 1000], [600, 1000], [600, 1490], [410, 1490])
          : poly([-600, 1300], [-440, 1260], [-406, 1490], [-600, 1490]),
      ],
      ...(s < 0
        ? ([[P.coatHi, poly([-420, 1096], [-300, 1066], [-262, 1078], [-300, 1108], [-440, 1140])]] as [
            string,
            Mask,
          ][])
        : []),
      ...(s > 0
        ? ([[P.rim, (x: number, y: number) => lee(m, 20 * rim, -8)(x, y) && x > MID + 380]] as [
            string,
            Mask,
          ][])
        : []),
    ]);
    if (fine) pad.shape(poly([s * 395, 1180], [s * 416, 1160], [s * 416, 1480], [s * 395, 1480]), INK, [], 0);
    pad.shape(l, s > 0 ? P.coat : P.coatHi, [
      [
        P.coatSh,
        s > 0
          ? poly([186, 1000], [300, 1000], [300, 1200], [100, 1500], [60, 1500], [190, 1180])
          : lee(l, 22, 6),
      ],
      ...(s < 0 ? ([[P.coat, lee(l, 58, 0)]] as [string, Mask][]) : []),
    ]);
  }
  // yaka: iki sivri uç, ortada kapanır
  const flap: Pt[] = [
    [112, 966],
    [150, 1000],
    [128, 1140],
    [10, 1066],
    [22, 1044],
  ];
  pad.shape(poly(...neg(flap)), P.shirtHi, [
    [P.shirt, poly([-160, 1090], [-10, 1050], [-10, 1090], [-128, 1160])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([30, 1052], [120, 1000], [122, 1024], [40, 1074])]]);
  if (fine) tag(pad, [118, 1126]);
}

/** ceket kolunun renkleri */
export type CoatTone = Record<'coat' | 'coatSh' | 'coatHi' | 'shirtHi' | 'shirtSh' | 'rim', string>;
/** ceket kolu: konik, gölge sağ altta, üstte tek parlama, dirsekte iki kıvrım; ucunda gömlek manşeti */
export function sleeve(pad: InkPad, a: Pt, b: Pt, ra: number, rb: number, rim = 0, c: CoatTone = P) {
  const [A, B] = at([a, b]),
    ex = B[0] - A[0],
    ey = B[1] - A[1],
    L = Math.hypot(ex, ey),
    m: Mask = (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (y - A[1]) * ey) / (L * L))),
        r = ra + (rb - ra) * t;
      return (x - A[0] - ex * t) ** 2 + (y - A[1] - ey * t) ** 2 <= r * r;
    },
    n = [ex / L, ey / L],
    q = (along: number, across: number): Pt => [
      B[0] - MID + n[0] * along - n[1] * across,
      B[1] + n[1] * along + n[0] * across,
    ];
  // manşet önce: ceket ağzı üstüne biner
  const cuff = poly(q(-10, rb - 6), q(46, rb - 14), q(46, 14 - rb), q(-10, 6 - rb));
  pad.shape(cuff, c.shirtHi, [[c.shirtSh, lee(cuff, 34, 20)]]);
  const cut: Mask = (x, y) => m(x, y) && (x - B[0]) * n[0] + (y - B[1]) * n[1] < 8;
  pad.shape(cut, c.coat, [
    [c.coatHi, (x, y) => cut(x, y) && !m(x - 26, y - 34) && m(x - 12, y - 14)],
    [c.coatSh, lee(m, 44, 24)],
    ...(rim ? ([[c.rim, lee(m, 20 * rim)]] as [string, Mask][]) : []),
  ]);
}

// ---------- laptop
/** kapalı, kapağı bize dönük; yerel orta (0, 0) */
const LID = { w: 700, h: 500 };
function lid(pad: InkPad, f: Loc, sticker = true) {
  const { w, h } = LID,
    m = loc(f, slab(-w / 2, -h / 2, w / 2, h / 2, 44));
  pad.shape(m, P.lap, [
    [P.lapHi, loc(f, (_, y) => y < -h / 2 + 16)],
    [P.lapSh, loc(f, (x, y) => x > w / 2 - 34 || y > h / 2 - 50)],
    // tek sert parlama
    [P.lapHi, loc(f, (x, y) => x + y * 0.8 > -286 && x + y * 0.8 < -206 && y > -h / 2 + 34)],
    [P.rim, (x, y) => lee(m, 14)(x, y) && loc(f, (u) => u > 0)(x, y)],
  ]);
  if (sticker) tag(pad, out(f, [-90, -176]));
  // köşede ışık, çizikler
  pad.shape(loc(f, slab(w / 2 - 100, -h / 2 + 50, w / 2 - 66, -h / 2 + 68, 4)), P.green, [], 1);
  for (const [x, y] of [
    [150, -40],
    [176, -14],
  ])
    pad.spot(limb(4, out(f, [x, y]), out(f, [x + 52, y - 34])), P.lapSh, [P.lap]);
}
/** Açık laptop: menteşe `o`dan sağa kalkar; klavye bize, ekran sola ve bize bakar. `on` 0 karanlık · 1 bekliyor · 2 yanık */
function open(pad: InkPad, o: Pt, on: 0 | 1 | 2) {
  const g = (u: number, v: number, z: number): Pt => [
      o[0] + 400 * u - 168 * v + 62 * z,
      o[1] - 92 * u + 118 * v - 330 * z,
    ],
    quad = (a: Pt, b: Pt, c: Pt, d: Pt) => poly(a, b, c, d);
  // gövdenin kalınlığı, sonra klavye yüzü
  const e = 34,
    down = ([x, y]: Pt): Pt => [x, y + e];
  pad.shape(
    poly(g(0, 0, 0), g(1, 0, 0), down(g(1, 0, 0)), down(g(1, 1, 0)), down(g(0, 1, 0)), g(0, 1, 0)),
    P.lapSh,
    [],
  );
  pad.shape(quad(g(0, 0, 0), g(1, 0, 0), g(1, 1, 0), g(0, 1, 0)), P.lapHi, [
    [P.lap, quad(g(0, 0, 0), g(1, 0, 0), g(1, 0.5, 0), g(0, 0.5, 0))],
  ]);
  pad.shape(
    quad(g(0.08, 0.1, 0), g(0.92, 0.1, 0), g(0.92, 0.62, 0), g(0.08, 0.62, 0)),
    P.keys,
    [[P.lapSh, any(...[0.28, 0.46].map((v) => limb(4, g(0.12, v, 0), g(0.88, v, 0))))]],
    0,
  );
  const back = quad(g(0, 0, 0), g(1, 0, 0), g(1, 0, 1), g(0, 0, 1));
  pad.shape(back, P.lap, [
    [P.lapHi, quad(g(0, 0, 0.96), g(1, 0, 0.96), g(1, 0, 1), g(0, 0, 1))],
    [P.rim, lee(back, 14)],
  ]);
  const s = (u: number, z: number): Pt => g(u, 0, z),
    cam = quad(s(0.06, 0.1), s(0.94, 0.1), s(0.94, 0.92), s(0.06, 0.92));
  pad.shape(
    cam,
    on === 2 ? P.green : P.pine,
    on === 2 ? [[P.mint, quad(s(0.1, 0.14), s(0.9, 0.14), s(0.9, 0.88), s(0.1, 0.88))]] : [],
    1,
  );
  // satırlar: girinti + uzunluk (soyut)
  const rows: [number, number][] = [
    [0.12, 0.52],
    [0.2, 0.74],
    [0.28, 0.6],
    [0.28, 0.84],
    [0.2, 0.44],
    [0.12, 0.66],
  ];
  if (on)
    rows.slice(0, on === 1 ? 5 : 6).forEach(([a, b], i) => {
      const z = 0.82 - i * 0.125;
      pad.spot(
        limb(9, s(a, z), s(b, z)),
        on === 2 ? (i % 3 === 1 ? '#ffffff' : P.moss) : i === 2 ? P.mint : i % 2 ? P.moss : P.green,
        on === 2 ? [P.mint] : [P.pine],
      );
    });
  return g;
}

// ---------- eller: erkek eli, dört parmak birden 0,33 H (29 px); parmak 6 → 4 px, araları 1 px mürekkep. Öbür
// erkek personalar da bu elleri kullanır: `c` kendi ten tonları.
export interface SkinTone {
  skin: string;
  skinSh: string;
  skinHi: string;
}
const STEP = 54,
  R0 = 23,
  R1 = 17;
/** uca doğru incelen kırık çizgi */
export const taper = (p: Pt[], r0: number, r1: number): Mask => {
  const seg = p.slice(1).map((b, i) => {
      const a = p[i];
      return { a, ex: b[0] - a[0], ey: b[1] - a[1], L: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    }),
    all = seg.reduce((n, q) => n + q.L, 0);
  return (x, y) => {
    let run = 0;
    for (const { a, ex, ey, L } of seg) {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (L * L))),
        r = r0 + ((r1 - r0) * (run + t * L)) / all;
      if ((x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r) return true;
      run += L;
    }
    return false;
  };
};
/** Yan yana parmaklar: dış kontur 2 px, aralar 1 px; tırnak ucu açık ton. */
export function fingers(pad: InkPad, f: Loc, list: Pt[][], nail = false, c: SkinTone = P) {
  const m = list.map((p) => loc(f, taper(p, R0, R1)));
  pad.shape(any(...m), c.skin);
  list.forEach((p, i) => {
    const [tx, ty] = p[p.length - 1],
      [px, py] = p[p.length - 2],
      L = Math.hypot(tx - px, ty - py);
    pad.shape(
      m[i],
      c.skin,
      [
        [c.skinSh, lee(m[i], 3, 13)],
        ...(nail
          ? ([[c.skinHi, loc(f, inOval(tx + ((tx - px) / L) * 3, ty + ((ty - py) / L) * 3 - 3, 10, 9))]] as [
              string,
              Mask,
            ][])
          : []),
      ],
      1,
    );
  });
}
/** Kenarı saran el: `f` kenarın yerel çerçevesi, `half` kenarın x'i, `y0` üst parmak; `s` = −1 sağdan sarar. `tap` işaret parmağı kalkık. */
export function grip(
  pad: InkPad,
  f: Loc,
  half: number,
  y0: number,
  s: 1 | -1 = 1,
  tap = false,
  c: SkinTone = P,
) {
  const S = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * s, y + y0]),
    palm = loc(
      f,
      inPoly(
        S([
          [-half - 28, 0],
          [-half + 26, -10],
          [-half + 30, 206],
          [-half - 10, 226],
          [-half - 46, 130],
        ]),
      ),
    );
  pad.shape(palm, c.skin, [[c.skinSh, s > 0 ? loc(f, (_, y) => y > y0 + 180) : lee(palm, 26, 14)]]);
  fingers(
    pad,
    f,
    [96, 122, 112, 84].map((tip, i) => {
      const y = 16 + i * STEP;
      return S(
        tap && !i
          ? [
              [-half - 8, y - 4],
              [-half + 62, y - 40],
              [-half + 134, y - 56],
            ]
          : [
              [-half - 8, y],
              [-half + 40, y - 3],
              [-half + tip, y + (i - 1.5) * -2],
            ],
      );
    }),
    false,
    c,
  );
}
/**
 * Kenarı tutan elin başparmağı: avuçtan çıkar, kenarın dışından kıvrılıp eşyanın arkasına geçer. Eşyadan ÖNCE çizilir
 * (`grip` ile aynı `half`, `y0`, `s`).
 */
export function hook(pad: InkPad, f: Loc, half: number, y0: number, s: 1 | -1 = 1, c: SkinTone = P) {
  const m = loc(
    f,
    taper(
      (
        [
          [-half - 16, 104],
          [-half - 33, 24],
          [-half - 22, -46],
          [-half + 34, -74],
        ] as Pt[]
      ).map(([x, y]): Pt => [x * s, y + y0]),
      R0 + 4,
      R1,
    ),
  );
  pad.shape(m, c.skin, [[c.skinSh, lee(m, 14, 8)]]);
}
/** Yumruk: el sırtı + bükülmüş parmaklar (yerel; +x boğumlar, bilek −x). `point` işaret parmağının yolu. */
export function fist(pad: InkPad, f: Loc, point?: Pt[], c: SkinTone = P) {
  const back = loc(
    f,
    inPoly([
      [-168, -62],
      [-70, -98],
      [40, -104],
      [62, 100],
      [-60, 104],
      [-168, 58],
    ]),
  );
  if (point) fingers(pad, f, [point], true, c);
  pad.shape(back, c.skin, [[c.skinSh, lee(back, 10, 34)]]);
  fingers(
    pad,
    f,
    [0, 1, 2, 3].slice(point ? 1 : 0).map((i): Pt[] => {
      const y = -82 + i * STEP;
      return [
        [14, y],
        [54, y - 4],
        [92 - Math.abs(i - 1.4) * 9, y + 6],
      ];
    }),
    false,
    c,
  );
  // başparmak kapanan parmakların üstünde
  fingers(
    pad,
    f,
    [
      [
        [-70, 66],
        [-10, 96],
        [50, 84],
      ],
    ],
    false,
    c,
  );
}
/** Yukarı açık avuç, dört parmak yelpaze: "olan bu" */
export function openHand(pad: InkPad, f: Loc, c: SkinTone = P) {
  fingers(
    pad,
    f,
    [
      [-66, -60, -88, -140, -104, -214],
      [-22, -76, -28, -160, -36, -250],
      [24, -74, 32, -156, 36, -240],
      [66, -54, 84, -122, 100, -192],
    ].map(([a, b, q, d, e, g]): Pt[] => [
      [a, b],
      [q, d],
      [e, g],
    ]),
    false,
    c,
  );
  fingers(
    pad,
    f,
    [
      [
        [-66, 40],
        [-126, -10],
        [-156, -76],
      ],
    ],
    false,
    c,
  );
  const palm = loc(
    f,
    inPoly([
      [-88, -70],
      [-22, -92],
      [48, -90],
      [90, -62],
      [84, 40],
      [52, 110],
      [-48, 110],
      [-88, 44],
    ]),
  );
  pad.shape(palm, c.skin, [
    [c.skinSh, lee(palm, 26, 22)],
    [c.skinHi, loc(f, inOval(-28, -30, 26, 18))],
  ]);
  pad.spot(
    any(
      loc(
        f,
        inLimb(
          [
            [-60, -44],
            [70, -40],
          ],
          4,
        ),
      ),
      loc(
        f,
        inLimb(
          [
            [-58, 0],
            [20, -14],
          ],
          4,
        ),
      ),
    ),
    c.skinSh,
  );
}

// ---------- eski kod
/** Eğriye göre yer: [başlangıçtan uzaklık (0–1), yana kayma] */
const along = (path: Pt[]) => {
  const p = at(path),
    seg = p.slice(1).map((b, i) => {
      const a = p[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { a, L, ex: (b[0] - a[0]) / L, ey: (b[1] - a[1]) / L };
    }),
    all = seg.reduce((n, q) => n + q.L, 0);
  return (x: number, y: number): Pt => {
    let d = Infinity,
      run = 0,
      hit: Pt = [-1, 1e9];
    for (const s of seg) {
      const dx = x - s.a[0],
        dy = y - s.a[1],
        q = Math.max(0, Math.min(s.L, dx * s.ex + dy * s.ey)),
        e = Math.hypot(dx - s.ex * q, dy - s.ey * q);
      if (e < d) {
        d = e;
        hit = [(run + q) / all, (dy * s.ex - dx * s.ey > 0 ? 1 : -1) * e];
      }
      run += s.L;
    }
    return hit;
  };
};
/**
 * Eski kod: ekrandan boşalan terminal şeridi. `rows` satır satır desen, bir harf bir parça (g yeşil, m yosun, w açık
 * yeşil, p kâğıt, nokta boş; yazı yok). Yarı en `r0`dan `r1`e açılır; ucu satır satır kırık biter.
 */
const CODE: Record<string, string> = { g: P.green, m: P.moss, w: P.mint, p: P.paper };
function ribbon(pad: InkPad, path: Pt[], r0: number, r1: number, rows: string[]) {
  const where = along(path),
    n = rows.length,
    spot = (x: number, y: number): [number, number, number] => {
      const [t, s] = where(x, y),
        v = (s / (r0 + (r1 - r0) * t) + 1) / 2;
      return [t, Math.floor(v * n), v * n - Math.floor(v * n)];
    },
    m: Mask = (x, y) => {
      const [t, i] = spot(x, y);
      return i >= 0 && i < n && t > 0.001 && t * rows[0].length < rows[i].length;
    };
  pad.shape(
    m,
    P.pine,
    Object.keys(CODE).map((c): [string, Mask] => [
      CODE[c],
      (x, y) => {
        const [t, i, q] = spot(x, y);
        return q > 0.22 && q < 0.78 && rows[i]?.[Math.floor(t * rows[0].length)] === c;
      },
    ]),
  );
}
/** şeritten kopan parça: kısa, düz satır */
const chip = (pad: InkPad, [u, y]: Pt, w: number, c: string) =>
  pad.shape(poly([u - w, y - 19], [u + w, y - 19], [u + w, y + 19], [u - w, y + 19]), c);

/** ekrandan patlayan ışık: iki katlı sivri yıldız */
function flash(pad: InkPad, [u, y]: Pt, R: number) {
  const star = (k: number): Mask =>
    inPoly(
      at(
        Array.from({ length: 22 }, (_, i): Pt => {
          const a = (i / 22) * Math.PI * 2 - 1.2,
            q = R * k * (i % 2 ? 0.66 : [1, 1.12, 0.94, 1.2, 0.98][(i / 2) % 5]);
          return [u + q * Math.cos(a), y + q * Math.sin(a) * 0.96];
        }),
      ),
    );
  pad.shape(star(1), P.green, [
    [P.mint, star(0.82)],
    ['#ffffff', star(0.6)],
  ]);
}

// ---------- pozlar
interface Pose extends Face {
  head?: Pt;
  /** yeşil kenar ışığı katı */
  rim?: number;
  under?(pad: InkPad): void;
  front(pad: InkPad): void;
}
const HUG: Loc = { o: [-150, 1474], a: -0.03 };
const hug =
  (tap: boolean) =>
  (pad: InkPad): void => {
    hook(pad, HUG, 350, -170);
    hook(pad, HUG, 350, -150, -1);
    lid(pad, HUG);
    grip(pad, HUG, 350, -170, 1, tap);
    grip(pad, HUG, 350, -150, -1);
  };
/** sağ avuçta açık laptop: kol, avuç, laptop, ön kenarda üç parmak ucu */
const HINGE: Pt = [490, 1150];
function tray(pad: InkPad, on: 0 | 1 | 2, rim = 1) {
  sleeve(pad, [540, 1740], [530, 1430], 112, 90, rim);
  const w: Loc = { o: [520, 1334], a: 0 };
  const palm = loc(
    w,
    inPoly([
      [-100, -60],
      [130, -70],
      [90, 40],
      [70, 110],
      [-60, 110],
      [-84, 40],
    ]),
  );
  pad.shape(palm, P.skinSh, [[P.skin, loc(w, (x) => x < 0)]]);
  open(pad, HINGE, on);
  fingers(
    pad,
    { o: [0, 0], a: 0 },
    [
      [452, 1262],
      [508, 1242],
      [562, 1224],
    ].map(([x, y]): Pt[] => [
      [x + 6, y + 64],
      [x, y + 6],
    ]),
  );
}
const talk = (mouth: Face['mouth'], lift: number): Pose => ({
  look: 1,
  up: true,
  mouth,
  front(pad) {
    // öbür el laptopu bırakmaz (ön kol karenin altında)
    hook(pad, HUG, 350, -170);
    lid(pad, HUG);
    grip(pad, HUG, 350, -170);
    const h: Loc = { o: [650, 1200 - lift], a: 0.72 };
    sleeve(pad, [500, 1720], out(h, [-10, 160]), 112, 88, 1);
    openHand(pad, h);
  },
});
export const IBO_INK_POSES: Pose[] = [
  { front: hug(false) },
  { look: 4, up: true, front: hug(true) },
  {
    shut: true,
    head: [0, -1],
    front(pad) {
      tray(pad, 0);
      sleeve(pad, [-520, 1500], [-330, 1330], 118, 92);
      fist(pad, { o: [-214, 1214], a: -0.8 });
    },
  },
  {
    look: 1,
    rim: 1.6,
    front(pad) {
      tray(pad, 1, 1.6);
      const f: Loc = { o: [-590, 1090], a: -1.45 };
      sleeve(pad, [-560, 1640], out(f, [-190, 0]), 116, 88);
      fist(pad, f, [
        [30, -76],
        [120, -84],
        [230, -84],
      ]);
    },
  },
  {
    look: 1,
    rim: 2.6,
    under(pad) {
      // şerit ekrandan çıkar, başın arkasından dolanır
      ribbon(
        pad,
        [
          [620, 900],
          [590, 600],
          [470, 320],
          [250, 172],
          [0, 146],
          [-250, 180],
          [-450, 320],
          [-580, 560],
          [-630, 840],
          [-640, 1120],
        ],
        52,
        92,
        [
          '.ggg.mmmmm..ww.gggggg..mm.ggg.ww..mmmm..gggg.pp.mm',
          '.mm.gggg..ww.ggggggg.mmm..pp.ggggg..www.ggg.mmm',
          '.gggggg.mm..ggg.www..mmmmm.gggg.mm.ggggg..ww',
        ],
      );
      // ve boss'a (sağ üst) boşalır
      ribbon(
        pad,
        [
          [700, 960],
          [716, 700],
          [780, 450],
          [880, 210],
        ],
        60,
        112,
        [
          '.mmm.ggggg..ww.gggg.mm',
          '.gggg.ww.ggggg..mmm.gggg',
          '.mm.gggggg..pp.ggg.mm',
          '.ggg..mm.wwww.ggggg',
        ],
      );
      for (const [x, y, r, c] of [
        [800, 108, 44, P.green],
        [944, 96, 26, P.mint],
        [962, 330, 36, P.green],
        [946, 420, 22, P.mint],
        [-700, 1206, 34, P.green],
      ] as [number, number, number, string][])
        chip(pad, [x, y], r, c);
      flash(pad, [690, 980], 262);
    },
    front(pad) {
      tray(pad, 2, 2.6);
      const f: Loc = { o: [392, 1096], a: 0.3 };
      sleeve(pad, [-360, 1480], out(f, [-196, 0]), 118, 90);
      fist(pad, f, [
        [20, -74],
        [106, -62],
        [160, 34],
      ]);
    },
  },
  talk('talk', 0),
  talk('talk2', -10),
];

/** Tek kare. */
export function iboInk(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, 0.1286, [MID, 44], [104, 1], 2, 3),
    rim = o.rim ?? 1;
  o.under?.(pad);
  iboTorso(pad, rim);
  pad.shift = o.head ?? [0, 0];
  iboHead(pad, (X, row) => face(pad, X, row, o), rim);
  pad.shift = [0, 0];
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `IBO_FIGURE_FRAMES` ile aynı anahtarlar. */
export const IBO_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  IBO_INK_POSES.map((o, i) => [`ibof_${i}`, () => iboInk(o)]),
);
/** Yüz merkezi (kare pikseli) */
export const IBO_INK_FACE: Pt[] = IBO_INK_POSES.map(({ head = [0, 0] }) => [104 + head[0], 78 + head[1]]);
