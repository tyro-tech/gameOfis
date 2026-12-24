import type { Pt } from './cel';
import {
  at,
  fingers,
  limb,
  loc,
  openHand,
  out,
  poly,
  taper,
  type Loc,
  type SkinTone,
} from './ibo-ink-figure';
import {
  any,
  flip,
  INK,
  InkPad,
  inOval,
  inPoly,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { gaze, INK_H } from './pinar-ink-figure';

/**
 * Murat Bey, mürekkep dili: büyük figür 240×184. Kare anahtarları ve sırası bugünkü `murat-art.ts` ile aynı
 * (`muratf_0..5`: bekleyiş, dinlerken çay koyar, bardak doldu ve tek bakış, tepsi parmakta, fırlatış, çayı uzatıp laf).
 * Araçlar `pinar-ink.ts`'ten, eller `ibo-ink-figure.ts`'ten.
 *
 * Kim: 45, çaycı ve mentor; asıl CEO o, bunu yalnız bakışındaki rahatlık sezdirir. Dik durur, acele etmez. Dolgun ve
 * düzgün kesilmiş siyah bıyık, yandan ayrık saç, şakakta kır, göz kenarında gülümseme çizgisi; lacivert balıkçı yaka
 * kazak, beyaz önlük, cebinde kırmızı kalem, tepside iki ince belli çay. Gövde koordinatı: u = x − yüz ortası.
 */
export const MURAT_PAL = {
  skin: '#e2a87c',
  skinSh: '#b87350',
  skinHi: '#f6d0a4',
  lid: '#cf9269',
  lip: '#a95c4c',
  hair: '#1c1b27',
  hairLo: '#111119',
  hairMid: '#3b3c5c',
  hairHi: '#6b6f98',
  gray: '#a9a8b6',
  rim: '#ff9a7a',
  navy: '#2f4783',
  navySh: '#1b2a55',
  navyHi: '#5a78bd',
  apron: '#f3ede2',
  apronSh: '#c5bdb0',
  apronHi: '#ffffff',
  steel: '#c3ccdb',
  steelSh: '#7d8aa2',
  glass: '#d9e8f1',
  glassSh: '#8fa9bd',
  tea: '#d9481f',
  teaSh: '#8f2014',
  teaHi: '#ffa45e',
  red: '#d8433a',
  redSh: '#96212a',
  redHi: '#ff8f7c',
  steam: '#ffffff',
  steamSh: '#c4d2e2',
} as const;
const P = MURAT_PAL;

/** İskelet (kaynak birimi). Test bu sayıları ölçer. */
export const MURAT_INK_BONES = {
  /** kazak dahil omuz genişliği */
  shoulder: 1.65 * INK_H,
  joint: [440, 1190] as Pt,
  upper: 1.3 * INK_H,
  fore: 1.05 * INK_H,
  hand: 0.7 * INK_H,
  palm: 0.33 * INK_H,
};
const neg = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]);
const curve = (...p: Pt[]): Mask => inPoly(at(smooth(p, 5)));

// ---------- baş
/** geniş, yumuşak köşeli: yanak dolgun, çene yuvarlak (İbrahim'in uzun köşeli yüzünün tersi) */
const JAW: Pt[] = [
    [120, 330],
    [212, 420],
    [228, 540],
    [232, 660],
    [226, 770],
    [198, 850],
    [140, 910],
    [60, 936],
  ],
  FACE = curve(...JAW, ...neg(JAW).reverse()),
  EAR: Pt[] = [
    [222, 604],
    [252, 588],
    [274, 616],
    [270, 684],
    [252, 746],
    [220, 756],
  ],
  /** soldan ayrık, sağa taranmış dolgun saç; tepe yuvarlak */
  HAIR: Pt[] = [
    [-226, 690],
    [-244, 600],
    [-248, 480],
    [-228, 370],
    [-176, 292],
    [-96, 250],
    [10, 238],
    [120, 250],
    [204, 300],
    [246, 390],
    [254, 500],
    [246, 610],
    [226, 690],
    [208, 680],
    [210, 580],
    [196, 500],
    [150, 440],
    [60, 418],
    [-40, 396],
    [-110, 350],
    [-150, 400],
    [-184, 470],
    [-206, 560],
    [-206, 680],
  ],
  /** bıyık: dolgun ama düzgün kesilmiş; uçları ağız köşesinde biter, sarkmaz */
  TASH: Pt[] = [
    [0, 800],
    [48, 786],
    [104, 796],
    [146, 822],
    [160, 856],
    [118, 864],
    [54, 862],
    [0, 856],
  ];
const crop = curve(...HAIR),
  tash = poly(...TASH, ...neg(TASH).reverse());
/** `rim`: sağ kenardaki sıcak ışığın eni; `fine` kapalı: avatar boyu */
export function muratHead(
  pad: InkPad,
  face: (X: number, row: (y: number) => number) => void,
  rim = 1,
  fine = true,
) {
  for (const s of [-1, 1]) {
    const m = poly(...EAR.map(([u, y]): Pt => [u * s, y]));
    pad.shape(m, s < 0 ? P.skin : P.skinSh, [
      [P.skinSh, poly([s * 234, 634], [s * 254, 626], [s * 254, 700], [s * 234, 716])],
      ...(s > 0 ? ([[P.rim, lee(m, 16 * rim)]] as [string, Mask][]) : []),
    ]);
  }
  pad.shape(FACE, P.skin, [
    [P.skinSh, lee(FACE, 30, -10)],
    [P.skinSh, poly([240, 690], [182, 730], [160, 800], [186, 880], [150, 940], [240, 940])],
    [P.skinSh, poly([-240, 770], [-206, 790], [-186, 850], [-150, 910], [-240, 910])],
    [
      P.skinHi,
      any(
        poly([-150, 470], [-40, 440], [-46, 512], [-138, 524]),
        curve([-206, 748], [-160, 738], [-134, 762], [-160, 792], [-200, 788]),
      ),
    ],
  ]);
  face(Math.round(pad.at[0] + pad.shift[0]), (y) => Math.round((y - 44) * pad.k + pad.at[1] + pad.shift[1]));
  // avatar boyunda bıyık elle piksel haritası (konturu yutmasın)
  if (fine)
    pad.shape(
      tash,
      P.hair,
      [
        [P.hairMid, poly([-138, 838], [-100, 808], [-46, 800], [-10, 814], [-56, 824], [-104, 838])],
        [P.hairMid, poly([18, 810], [58, 802], [106, 814], [134, 838], [98, 832], [54, 822])],
        [P.hairHi, poly([-104, 820], [-62, 806], [-32, 808], [-66, 817])],
      ],
      1,
    );
  pad.shape(crop, P.hair, [
    // ayrımdan sağa taranmış iki bant + tek leke
    [P.hairMid, poly([-212, 400], [-178, 326], [-126, 286], [-116, 330], [-160, 380], [-196, 470])],
    [
      P.hairMid,
      poly([-84, 336], [-40, 284], [60, 272], [150, 300], [206, 372], [130, 336], [40, 326], [-30, 352]),
    ],
    [P.hairMid, poly([10, 384], [90, 380], [170, 416], [216, 490], [150, 428], [80, 406])],
    [P.hairHi, poly([-50, 318], [10, 290], [80, 290], [120, 304], [50, 308], [-14, 326])],
    [P.hairLo, limb(fine ? 6 : 10, [-108, 356], [-100, 306], [-66, 262])],
    // şakaklar kır
    [
      P.gray,
      (x, y) =>
        Math.abs(x - MID) > 210 &&
        y > 520 &&
        y < 690 &&
        (fine ? (y - Math.abs(x - MID) * 0.5 + 400) % 38 < 20 : true),
    ],
    [P.rim, (x, y) => lee(crop, 18 * rim)(x, y) && x > MID + 140 && y > 280 && y < 560],
  ]);
}

/** yüz haritalarının harfleri */
export const MKEY: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  w: '#fffaf0',
  W: '#d9cbc8',
  E: '#1f100c',
  I: '#4f2d1b',
  i: '#84532f',
  g: '#ffffff',
  b: '#17151e',
  H: P.hair,
  m: P.hairMid,
  s: P.skinSh,
  h: P.skinHi,
  r: P.lip,
  M: '#5a1a22',
  t: '#fffaf0',
};
/** sıcak ve acelesiz: yarım kapak, alt kapak gülerek kalkar (dış köşe solda; öbür göz aynası) */
const EYES: Record<'warm' | 'pour' | 'joy', string[]> = {
    warm: [
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '...lllllllllllll...',
      '.lllllllllllllllll.',
      'lllWWEEEEEEEWWWWll.',
      '..lwwEggEEEIwwww...',
      '...wwEggEEIIwww....',
      '....wwEIIiiww......',
      '.....ccccccccc.....',
      '...................',
      '....cccccccc.......',
    ],
    /** bardağa bakar: kapak iner, altında iris dilimi */
    pour: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'llvvvvvvvvvvvvvvvl.',
      '.lllllllllllllllll.',
      '...llWEEEEEWlll....',
      '.....ccccccccc.....',
    ],
    joy: [
      '...................',
      '...................',
      '.....vvvvvvvvv.....',
      '......lllllll......',
      '....lllllllllll....',
      '..lllll.....lllll..',
      '.lll...........lll.',
      '.l...............l.',
      '....ccccccccccc....',
    ],
  },
  BROW = [
    '.......bbbbbbbb......',
    '....bbbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbbbbb.',
    '.bbbbbbbbbbbbbbbbbbbb',
    'bbbbbbbb..bbbbbbbbbbb',
    'bbb...........bbbbbb.',
  ],
  /** bıyığın altında yalnız alt dudak görünür */
  MOUTHS = {
    smile: ['l.............l', '.lllllllllllll.', '...rrrrrrrrr...', '...............', '.....sssss.....'],
    grin: ['.lttttttttttl.', '.lttttttttttl.', '..llllllllll..', '...rrrrrrrr...', '.....ssss.....'],
    talk: ['.lWWWWWWWWWWl.', '.lMMMMMMMMMMl.', '..lMMMMMMMMl..', '...llllllll...', '....rrrrrr....'],
  };
interface Face {
  look?: number;
  eyes?: keyof typeof EYES;
  mouth?: keyof typeof MOUTHS;
  /** kaşların satır kayması [sol, sağ] (− yukarı) */
  brow?: [number, number];
}
function face(pad: InkPad, X: number, row: (y: number) => number, o: Face) {
  const e = row(645) - 5,
    kind = o.eyes ?? 'warm',
    g = (q: string[]) => (kind === 'warm' ? gaze(q, o.look ?? 0) : q),
    [bl, br] = o.brow ?? [0, 0];
  pad.stamp(X - 26, e, g(EYES[kind]), MKEY).stamp(X + 7, e, g(flip(EYES[kind])), MKEY);
  pad.stamp(X - 27, row(556) - 2 + bl, BROW, MKEY).stamp(X + 6, row(556) - 2 + br, flip(BROW), MKEY);
  // göz kenarında iki gülümseme çizgisi, burundan bıyığa inen kıvrım
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of [
      [168, 694, 200, 702],
      [158, 706, 184, 720],
    ])
      pad.spot(limb(4, [s * a, b], [s * c, d]), P.skinSh);
    pad.spot(limb(4, [s * 66, 748], [s * 112, 772], [s * 164, 806]), P.skinSh);
  }
  // burun: kökü düz, ucu yuvarlak ve dolgun
  pad.spot(poly([-20, 640], [-6, 640], [-4, 748], [-24, 748]), P.skinHi);
  pad.spot(poly([14, 610], [22, 660], [48, 736], [54, 770], [20, 782], [12, 740]), P.skinSh);
  pad.stamp(X - 7, row(766), ['l.............l', 'll...sssss...ll', '.lllll...lllll.'], MKEY);
  pad.stamp(X - 7, row(872), MOUTHS[o.mouth ?? 'smile'], MKEY);
}

// ---------- giysi
const BODY: Pt[] = [
  [100, 1000],
  [170, 1010],
  [290, 1046],
  [430, 1086],
  [512, 1136],
  [548, 1220],
  [558, 1480],
  [0, 1480],
];
/** örgü lastik: dik çizgiler (yaka ve manşet) */
const rib =
  (step = 47): Mask =>
  (x) =>
    (((x - MID) % step) + step) % step < step * 0.42;
/** `fine` kapalı: avatar boyu */
export function muratTorso(pad: InkPad, rim = 1, fine = true) {
  pad.shape(poly([-112, 850], [112, 850], [118, 1010], [-118, 1010]), P.skinSh, [
    [P.skin, poly([-118, 936], [-44, 936], [-50, 1010], [-126, 1010])],
  ]);
  const body = poly(...BODY, ...neg(BODY).reverse());
  pad.shape(body, P.navy, [
    [P.navySh, poly([402, 1050], [600, 1050], [600, 1490], [410, 1490])],
    [P.navySh, poly([-600, 1330], [-440, 1290], [-406, 1490], [-600, 1490])],
    [P.navyHi, curve([-440, 1140], [-380, 1096], [-270, 1066], [-240, 1080], [-330, 1116], [-420, 1170])],
    [P.rim, (x, y) => lee(body, 20 * rim, -8)(x, y) && x > MID + 380],
  ]);
  if (fine)
    for (const s of [-1, 1])
      pad.shape(poly([s * 392, 1200], [s * 414, 1180], [s * 416, 1480], [s * 394, 1480]), INK, [], 0);
  // önlük: iki askı, göğüslük, cep, kırmızı kalem
  for (const s of [-1, 1]) {
    const strap = poly([s * 142, 1010], [s * 190, 1018], [s * 214, 1220], [s * 166, 1220]);
    pad.shape(
      strap,
      s > 0 ? P.apronSh : P.apron,
      s > 0 ? [[P.apron, poly([130, 1000], [172, 1000], [194, 1230], [150, 1230])]] : [],
    );
  }
  const bib = poly([-226, 1200], [226, 1200], [250, 1480], [-250, 1480]);
  pad.shape(bib, P.apron, [
    [P.apronSh, poly([164, 1200], [230, 1200], [260, 1490], [190, 1490])],
    [P.apronHi, poly([-206, 1222], [-160, 1222], [-176, 1480], [-226, 1480])],
  ]);
  if (fine) {
    pad.spot(limb(4, [-214, 1236], [214, 1236]), P.apronSh);
    pad.shape(poly([84, 1280], [112, 1280], [112, 1390], [84, 1390]), P.red, [
      [P.redHi, poly([80, 1270], [95, 1270], [95, 1400], [80, 1400])],
      [P.redSh, poly([80, 1326], [116, 1326], [116, 1342], [80, 1342])],
    ]);
    pad.shape(poly([44, 1346], [184, 1346], [184, 1490], [44, 1490]), P.apron, [
      [P.apronSh, poly([44, 1346], [184, 1346], [184, 1362], [44, 1362])],
      [P.apronSh, poly([160, 1346], [190, 1346], [190, 1490], [160, 1490])],
    ]);
  }
  // balıkçı yaka: kalın lastik örgü
  const collar = curve(
    [-140, 960],
    [-60, 990],
    [0, 996],
    [60, 990],
    [140, 960],
    [156, 1010],
    [134, 1064],
    [60, 1092],
    [0, 1098],
    [-60, 1092],
    [-134, 1064],
    [-156, 1010],
  );
  pad.shape(collar, P.navy, [
    [P.navySh, fine ? rib() : (x) => x > MID + 60],
    [P.navyHi, poly([-140, 972], [-70, 1002], [-76, 1018], [-146, 990])],
    [P.navySh, lee(collar, 30, 16)],
  ]);
}
/** kazak kolu: omuz → (dirsek) → bilek, uçta lastik manşet */
function sleeve(pad: InkPad, pts: Pt[], ra: number, rb: number, rim = 0) {
  const p = at(pts),
    m = taper(p, ra, rb),
    [a, b] = p.slice(-2),
    L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
    along: Mask = (x, y) => (x - b[0]) * n[0] + (y - b[1]) * n[1] < 0,
    cut: Mask = (x, y) => m(x, y) && ((x - a[0]) * n[0] + (y - a[1]) * n[1] < 0 || along(x, y));
  pad.shape(cut, P.navy, [
    [P.navyHi, (x, y) => cut(x, y) && !m(x - 26, y - 34) && m(x - 12, y - 14)],
    [P.navySh, lee(m, 44, 24)],
    ...(rim ? ([[P.rim, (x, y) => lee(m, 20 * rim, -14)(x, y) && x > b[0]]] as [string, Mask][]) : []),
  ]);
  // manşet: kola dik bant, çizgileri kol boyunca
  const q = (d: number, w: number): Pt => [b[0] - MID + n[0] * d - n[1] * w, b[1] + n[1] * d + n[0] * w],
    r = rb + 6,
    band = poly(q(-52, r), q(8, r - 8), q(8, 8 - r), q(-52, -r));
  pad.shape(band, P.navy, [
    [P.navySh, (x, y) => ((((x - b[0]) * n[1] - (y - b[1]) * n[0]) % 40) + 40) % 40 < 17],
    ...(rim ? ([[P.rim, lee(band, 16 * rim)]] as [string, Mask][]) : []),
  ]);
}

// ---------- tepsi, bardak, demlik, buhar
/** düz çelik tepsi: kalkık kenar, iç yüzde karşılıklı iki sert parıltı; `spin` parıltının açısı */
export function tray(pad: InkPad, [u, y]: Pt, rx: number, ry: number, a = 0, spin = 0.5, rim = 1) {
  const f: Loc = { o: [u, y], a },
    el = (kx: number, ky = kx): Mask => loc(f, inOval(0, 0, rx * kx, ry * ky)),
    lip = Math.min(22, ry * 0.4),
    edge = any(
      el(1),
      loc(f, (x, v) => Math.abs(x) < rx && v > 0 && v < lip + ry * Math.sqrt(1 - (x / rx) ** 2)),
    );
  pad.shape(edge, P.steel, [
    [P.steelSh, loc(f, (x, v) => v > ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)))],
    ['#ffffff', loc(f, (x, v) => x < -rx * 0.2 && v < 0)],
    [P.rim, (x, v) => lee(edge, 16 * rim)(x, v) && loc(f, (q) => q > rx * 0.7)(x, v)],
  ]);
  pad.shape(
    el(0.86, 0.8),
    P.steelSh,
    [
      [
        P.steel,
        loc(f, (x, v) => {
          const t = Math.atan2(v / ry, x / rx) - spin;
          return Math.abs(Math.sin(t)) < 0.62;
        }),
      ],
      [
        '#ffffff',
        loc(f, (x, v) => {
          const t = Math.atan2(v / ry, x / rx) - spin;
          return Math.abs(Math.sin(t)) < 0.2;
        }),
      ],
    ],
    1,
  );
}
/** ince belli bardağın yarı eni (0 ağız, 1 taban) */
const WAIST: Pt[] = [
  [0, 82],
  [0.1, 78],
  [0.42, 50],
  [0.72, 72],
  [0.9, 64],
  [1, 48],
];
const waist = (t: number) => {
  for (let i = 1; i < WAIST.length; i++) {
    const [a, p] = WAIST[i - 1],
      [b, q] = WAIST[i];
    if (t <= b) {
      const k = (t - a) / (b - a);
      return p + (q - p) * (k * k * (3 - 2 * k));
    }
  }
  return 0;
};
/** İnce belli bardak: (u, y) taban ortası, `h` boy, `fill` doluluk. Cam iki ton + tek sert parlama. */
export function glass(pad: InkPad, [u, y]: Pt, h = 310, fill = 0.86, k = h / 310) {
  const box =
      (inset: number, t0: number, t1: number): Mask =>
      (x, v) => {
        const t = (v - y + h) / h;
        return t >= t0 && t <= t1 && Math.abs(x - MID - u) <= waist(t) * k - inset;
      },
    top = 1 - fill,
    all = box(0, 0, 1);
  pad.shape(all, P.glass, [
    [P.glassSh, (x, v) => all(x, v) && x > MID + u + 30 * k],
    [P.tea, box(13, top, 0.93)],
    [P.teaSh, (x, v) => box(13, top, 0.93)(x, v) && x > MID + u + (waist((v - y + h) / h) * k - 13) * 0.3],
    [P.teaSh, box(13, top, top + 0.035)],
    [P.teaHi, (x, v) => box(13, 0.6, 0.84)(x, v) && x < MID + u - 26 * k && x > MID + u - 48 * k],
    ['#ffffff', (x, v) => box(0, 0.05, 0.34)(x, v) && x < MID + u - 34 * k && x > MID + u - 56 * k],
  ]);
}
/** tabak: beyaz, kenarında kırmızı noktalar */
export function saucer(pad: InkPad, [u, y]: Pt, rx = 124) {
  const m = inOval(MID + u, y, rx, rx * 0.2);
  pad.shape(m, P.apronHi, [
    [P.apronSh, (x, v) => m(x, v) && !m(x, v + 12)],
    [
      P.red,
      (x, v) =>
        m(x, v) &&
        !m(x * 1.0, v + 14) === false &&
        Math.abs(((x - MID - u) % 62) + (x < MID + u ? 62 : 0) - 31) < 9 &&
        v > y + 2,
    ],
  ]);
}
/** buhar: iki ton ince kıvrım, ortası dolgun, ucu incelir */
export function steam(pad: InkPad, [u, y]: Pt, h: number, s = 1, w = 13) {
  const m: Mask = (x, v) => {
    const t = (y - v) / h;
    if (t < 0 || t > 1) return false;
    return (
      Math.abs(x - MID - u - s * 24 * Math.sin(t * 7.4) * (0.5 + t * 0.6)) <
      w * (0.75 + 0.5 * Math.sin(t * 3.1)) * (1 - t * 0.62)
    );
  };
  pad.shape(m, P.steam, [[P.steamSh, lee(m, 9, 2)]], 1);
}
/** Kırmızı emaye demlik; (u, y) gövde ortası, `a` eğim. Döner: ağız ucu (akışın başı). */
function pot(pad: InkPad, [u, y]: Pt, a: number, rim = 1): Pt {
  const f: Loc = { o: [u, y], a },
    L = (m: Mask) => loc(f, m),
    spout = L(
      inPoly([
        [-80, 40],
        [-150, 0],
        [-214, -76],
        [-238, -70],
        [-204, 30],
        [-120, 96],
      ]),
    );
  // kulp gövdenin arkasında
  pad.shape(
    L((x, v) => {
      const r = Math.hypot((x - 116) / 86, (v - 4) / 82);
      return r < 1 && r > 0.62;
    }),
    P.redSh,
  );
  pad.shape(spout, P.red, [[P.redSh, lee(spout, -4, 26)]]);
  const body = L((x, v) => (x / 138) ** 2 + (v / 112) ** 2 < 1 && v < 98);
  pad.shape(body, P.red, [
    [P.redSh, lee(body, 34, 40)],
    [
      P.redHi,
      L(
        inPoly([
          [-92, -30],
          [-64, -62],
          [-34, -72],
          [-46, -30],
          [-76, 14],
          [-98, 14],
        ]),
      ),
    ],
    [P.rim, (x, v) => lee(body, 14 * rim, 0)(x, v)],
  ]);
  const cap = L((x, v) => (x / 100) ** 2 + ((v + 72) / 54) ** 2 < 1 && v < -66);
  pad.shape(cap, P.apronHi, [[P.apronSh, lee(cap, 30, 12)]]);
  pad.shape(L(inOval(0, -136, 22, 20)), P.red, [[P.redHi, L(inOval(-7, -142, 8, 7))]]);
  return out(f, [-232, -78]);
}

// ---------- eller (Murat'ın teni)
const hands = (pad: InkPad, f: Loc, list: Pt[][], nail = false, c: SkinTone = P) =>
  fingers(pad, f, list, nail, c);
/** tepsiyi alttan taşıyan açık avuç: parmak uçları tepsinin altında kalır */
const under = (pad: InkPad, [u, y]: Pt, a = 0) => openHand(pad, { o: [u, y], a }, P);
/**
 * Tabağı alttan taşıyan el (elin geldiği yan `s`: 1 sol, −1 sağ): tabak işaret ve orta parmağın ucunda durur, yüzük ve
 * serçe arkaya doğru kısalıp yelpaze gibi altta toplanır, başparmak kenara üstten basar. `item` tabak ve bardak,
 * başparmaktan önce çizilir.
 */
export function hold(pad: InkPad, [u, y]: Pt, s: 1 | -1, item: () => void, c: SkinTone = P) {
  const f: Loc = { o: [u, y], a: 0 },
    S = (p: Pt[]): Pt[] => p.map(([x, v]) => [x * s, v]),
    palm = loc(
      f,
      inPoly(
        S([
          [-246, 14],
          [-150, -20],
          [-100, 20],
          [-104, 150],
          [-140, 206],
          [-226, 214],
          [-268, 120],
        ]),
      ),
    );
  pad.shape(palm, c.skin, [[c.skinSh, s > 0 ? loc(f, (_, v) => v > 130) : lee(palm, 26, 14)]]);
  hands(
    pad,
    f,
    [
      S([
        [-160, 176],
        [-112, 178],
        [-62, 142],
      ]),
      S([
        [-156, 138],
        [-84, 144],
        [-14, 104],
      ]),
      S([
        [-152, 94],
        [-56, 100],
        [34, 62],
      ]),
      S([
        [-146, 46],
        [-40, 54],
        [66, 26],
      ]),
    ],
    false,
    c,
  );
  item();
  hands(
    pad,
    f,
    [
      S([
        [-206, 24],
        [-156, -18],
        [-92, -30],
      ]),
    ],
    false,
    c,
  );
}
/** kulpu saran yumruk: boğumlar solda, dört parmak üst üste */
function gripHand(pad: InkPad, f: Loc) {
  const palm = loc(
    f,
    inPoly([
      [-20, -96],
      [70, -90],
      [104, -20],
      [96, 84],
      [30, 124],
      [-30, 104],
    ]),
  );
  pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 34, 16)]]);
  hands(
    pad,
    f,
    [-78, -24, 30, 84].map((v, i): Pt[] => [
      [40, v],
      [-14, v - 4],
      [-58 + Math.abs(i - 1.4) * 10, v + 6],
    ]),
  );
}
/** havada tek parmak (tepsiyi çevirir): `f` parmağın dibi, +y aşağı */
function pointer(pad: InkPad, f: Loc) {
  hands(
    pad,
    f,
    [
      [
        [-70, 20],
        [-72, -90],
        [-66, -196],
      ],
    ],
    true,
  );
  const back = loc(
    f,
    inPoly([
      [-104, 0],
      [-70, -24],
      [92, -10],
      [108, 70],
      [84, 190],
      [-60, 190],
      [-104, 90],
    ]),
  );
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 34, 14)]]);
  hands(pad, f, [
    [
      [-16, 74],
      [-18, 10],
      [-14, -34],
    ],
    [
      [38, 80],
      [36, 18],
      [40, -24],
    ],
    [
      [88, 90],
      [86, 34],
      [88, -2],
    ],
  ]);
  // başparmak kıvrık parmakların önünden geçer
  hands(pad, f, [
    [
      [-86, 110],
      [-30, 96],
      [34, 74],
    ],
  ]);
}

// ---------- pozlar
interface Pose extends Face {
  head?: Pt;
  rim?: number;
  /** gövdenin arkası */
  back?(pad: InkPad): void;
  front(pad: InkPad): void;
}
/** göğüs hizasında tabaklı bardak, sol elde (çevirirken de fırlatırken de kıpırdamaz) */
const CUP: Pt = [-300, 1392];
const chestCup = (pad: InkPad) => {
  sleeve(
    pad,
    [
      [-560, 1760],
      [-560, 1560],
      [CUP[0] - 226, CUP[1] + 130],
    ],
    116,
    84,
  );
  hold(pad, CUP, 1, () => {
    saucer(pad, [CUP[0], CUP[1] - 4]);
    glass(pad, [CUP[0], CUP[1] - 12], 280);
  });
  steam(pad, [CUP[0] - 4, CUP[1] - 312], 120, -1, 10);
};
/** çay koyarken: bardak önlüğün önünde, sol el tabağında */
const POUR: Pt = [380, 1392];
const pourCup = (pad: InkPad, fill: number) => {
  sleeve(
    pad,
    [
      [-260, 1700],
      [POUR[0] - 236, POUR[1] + 120],
    ],
    112,
    84,
  );
  hold(pad, POUR, 1, () => {
    saucer(pad, [POUR[0], POUR[1] - 4]);
    glass(pad, [POUR[0], POUR[1] - 12], 290, fill);
  });
};
export const MURAT_INK_POSES: Pose[] = [
  {
    look: 1,
    front(pad) {
      sleeve(
        pad,
        [
          [560, 1740],
          [600, 1470],
        ],
        112,
        86,
        1,
      );
      under(pad, [604, 1424]);
      tray(pad, [604, 1196], 292, 46, 0, 0.4);
      for (const [u, d, s] of [
        [480, 1190, 1],
        [728, 1190, -1],
      ] as [number, number, 1 | -1][]) {
        steam(pad, [u, d - 326], 170, s);
        saucer(pad, [u, d], 104);
        glass(pad, [u, d - 8], 300);
      }
    },
  },
  {
    eyes: 'pour',
    brow: [-1, -1],
    head: [0, 1],
    front(pad) {
      sleeve(
        pad,
        [
          [434, 1204],
          [764, 1236],
          [814, 626],
        ],
        108,
        86,
        1,
      );
      pourCup(pad, 0.46);
      const [x, y] = pot(pad, [624, 520], -0.5);
      gripHand(pad, { o: [790, 470], a: -0.5 });
      // ağızdan bardağa düz inen ip
      const s = poly([x - 12, y + 6], [x + 12, y + 2], [x + 10, 1240], [x - 10, 1240]);
      pad.shape(s, P.tea, [
        [P.teaHi, poly([x - 14, y], [x - 2, y], [x - 2, 1250], [x - 12, 1250])],
        [P.teaSh, poly([x + 5, y], [x + 14, y], [x + 14, 1250], [x + 5, 1250])],
      ]);
    },
  },
  {
    look: 2,
    brow: [1, -3],
    head: [0, 1],
    front(pad) {
      sleeve(
        pad,
        [
          [434, 1204],
          [764, 1246],
          [812, 852],
        ],
        108,
        86,
        1,
      );
      pourCup(pad, 0.86);
      steam(pad, [POUR[0] + 4, POUR[1] - 322], 190, 1);
      pot(pad, [640, 700], 0.04);
      gripHand(pad, { o: [810, 700], a: 0.04 });
    },
  },
  {
    eyes: 'joy',
    mouth: 'grin',
    brow: [-2, -2],
    head: [0, -1],
    rim: 1.4,
    front(pad) {
      chestCup(pad);
      sleeve(
        pad,
        [
          [560, 1720],
          [648, 1286],
        ],
        114,
        86,
        1.4,
      );
      pointer(pad, { o: [650, 1090], a: 0 });
      tray(pad, [612, 800], 292, 92, -0.08, 1.0, 1.4);
      // dönüş çizgileri
      for (const s of [-1, 1])
        pad.shape(
          taper(
            at(
              [
                [612 + s * 250, 940 + s * 10],
                [612 + s * 180, 984],
                [612 + s * 90, 1004],
              ].map(([a, b]): Pt => [a, b]),
            ),
            13,
            4,
          ),
          P.apronHi,
          [],
          1,
        );
    },
  },
  {
    look: 3,
    brow: [1, -2],
    head: [-2, 0],
    rim: 2,
    front(pad) {
      chestCup(pad);
      sleeve(
        pad,
        [
          [500, 1720],
          [512, 1246],
        ],
        114,
        86,
        2,
      );
      openHand(pad, { o: [548, 1134], a: 0.36 }, P);
      // tepsinin geride bıraktığı iki yay: kenarın izi
      for (const [d, r, c] of [
        [1, 17, P.apronHi],
        [2, 12, P.steel],
      ] as [number, number, string][]) {
        const f: Loc = { o: [508 - 16 * d, 330 + 78 * d], a: -0.46 };
        pad.shape(
          taper(
            at(
              Array.from({ length: 9 }, (_, i): Pt => {
                const t = Math.PI * (0.86 - i * 0.082);
                return out(f, [(218 - d * 24) * Math.cos(t), (146 - d * 12) * Math.sin(t)]);
              }),
            ),
            4,
            r,
          ),
          c,
          [],
          1,
        );
      }
      tray(pad, [508, 330], 218, 130, -0.46, 0.2, 2);
    },
  },
  {
    look: 2,
    mouth: 'talk',
    brow: [-1, -3],
    front(pad) {
      // tepsi koltuk altında
      tray(pad, [-330, 1420], 186, 250, 0.08, 1.2, 0);
      sleeve(
        pad,
        [
          [-470, 1220],
          [-520, 1760],
        ],
        112,
        104,
      );
      sleeve(
        pad,
        [
          [420, 1760],
          [440, 1452],
        ],
        112,
        86,
        1,
      );
      const c: Pt = [664, 1310];
      hold(pad, c, 1, () => {
        saucer(pad, [c[0], c[1] - 4], 132);
        glass(pad, [c[0], c[1] - 12], 330);
      });
      steam(pad, [c[0] - 4, c[1] - 360], 190, 1);
    },
  },
];

/** Tek kare. */
export function muratInk(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, 0.1286, [MID, 44], [104, 1], 2, 3),
    rim = o.rim ?? 1;
  o.back?.(pad);
  muratTorso(pad, rim);
  pad.shift = o.head ?? [0, 0];
  muratHead(pad, (X, row) => face(pad, X, row, o), rim);
  // bıyığın altındaki ağız bıyıktan sonra: alt dudak görünür
  pad.shift = [0, 0];
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `MURAT_FIGURE_FRAMES` ile aynı anahtarlar. */
export const MURAT_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  MURAT_INK_POSES.map((o, i) => [`muratf_${i}`, () => muratInk(o)]),
);
/** Yüz merkezi (kare pikseli) */
export const MURAT_INK_FACE: Pt[] = MURAT_INK_POSES.map(({ head = [0, 0] }) => [104 + head[0], 78 + head[1]]);
