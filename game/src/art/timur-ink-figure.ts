import type { Pt } from './cel';
import {
  at,
  fingers,
  grip,
  limb,
  loc,
  openHand,
  out,
  poly,
  slab,
  sleeve,
  taper,
  type Loc,
} from './ibo-ink-figure';
import { hold, steam } from './murat-ink-figure';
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
 * Sensei Timur, mürekkep dili: büyük figür 240×184. Kare anahtarları ve sırası bugünkü `timur-art.ts` ile aynı
 * (`timurf_0..8`: bekleyiş, gözü kapalı kahve, gelen maile bakış, telefon altlık olur, avuç toplanır, tek avuç, söz söner,
 * söz ×2). Araçlar `pinar-ink.ts`'ten, eller `ibo-ink-figure.ts`'ten.
 *
 * Kim: 58, plaza direktörü; "Sensei" yalnız lakabı, giyimi takım elbise. Uzun dar yüz, ağır kapak, gür ak kaş, geriye
 * taranmış ak saç ve tepede topuz, göğse inen bakımlı ak sakal. Ak kütleler iki ton + sert gölge, tel çizilmez.
 * Fikir: beden kıpırdamaz, yalnız avuç çıkar; savrulan kravatı ve sakalıdır, elindeki fincan hiç oynamaz.
 * Gövde koordinatı: u = x − yüz ortası.
 */
export const TIMUR_PAL = {
  skin: '#e4b087',
  skinSh: '#b97a5b',
  skinHi: '#f9d8b0',
  lid: '#d0976f',
  lip: '#b4685a',
  white: '#e8ecf4',
  whiteSh: '#a4aec6',
  whiteHi: '#ffffff',
  whiteLo: '#7c87a6',
  rim: '#ffc94d',
  coat: '#ddcfa9',
  coatSh: '#a59468',
  coatHi: '#f8efd6',
  shirt: '#cfe0f3',
  shirtSh: '#93aed2',
  shirtHi: '#f5faff',
  tie: '#24666e',
  tieSh: '#12383f',
  tieHi: '#4fa3a8',
  cup: '#ffffff',
  cupSh: '#b9c3d6',
  coffee: '#4a2a1b',
  coffeeHi: '#8a5634',
  dark: '#20222e',
  darkHi: '#5b617c',
  screen: '#cfe6ff',
  screenSh: '#8fbdea',
  red: '#e2483d',
  redSh: '#9c2430',
  page: '#fdf7ec',
  pageSh: '#cfc4b8',
  air: '#fff7dc',
  airSh: '#dcc58a',
} as const;
const P = TIMUR_PAL;

/** İskelet (kaynak birimi). Test bu sayıları ölçer. */
export const TIMUR_INK_BONES = {
  /** ceket dahil omuz genişliği */
  shoulder: 1.62 * INK_H,
  joint: [440, 1190] as Pt,
  upper: 1.3 * INK_H,
  fore: 1.05 * INK_H,
  hand: 0.7 * INK_H,
  palm: 0.33 * INK_H,
};
const neg = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  curve = (...p: Pt[]): Mask => inPoly(at(smooth(p, 5)));

// ---------- baş
const JAW: Pt[] = [
    [112, 330],
    [194, 420],
    [208, 540],
    [210, 660],
    [202, 780],
    [170, 870],
    [110, 924],
    [50, 940],
  ],
  FACE = curve(...JAW, ...neg(JAW).reverse()),
  EAR: Pt[] = [
    [202, 596],
    [238, 580],
    [262, 610],
    [258, 690],
    [236, 760],
    [202, 768],
  ],
  /** geriye taranmış: alın açık, iki yanda hafif açılma, tepe topuza gerilir */
  HAIR: Pt[] = [
    [206, 700],
    [230, 604],
    [240, 490],
    [224, 380],
    [176, 300],
    [96, 256],
    [0, 244],
  ],
  LINE: Pt[] = [
    [0, 402],
    [34, 392],
    [74, 376],
    [116, 372],
    [150, 396],
    [168, 440],
    [174, 506],
    [192, 560],
    [196, 620],
    [188, 700],
  ],
  hair = curve(...HAIR, ...neg(HAIR).reverse().slice(1), ...neg(LINE).reverse(), ...LINE.slice(1)),
  /** favoriden göğse: yanak çizgisi temiz, uç tek nokta */
  BEARD: Pt[] = [
    [208, 640],
    [226, 740],
    [222, 850],
    [196, 950],
    [150, 1040],
    [92, 1116],
    [34, 1180],
    [0, 1204],
  ],
  CHEEK: Pt[] = [
    [188, 650],
    [182, 720],
    [158, 780],
    [110, 806],
    [0, 800],
  ],
  /** bıyık: iki geniş yaprak, uçları sakala karışır */
  TASH: Pt[] = [
    [0, 804],
    [46, 782],
    [104, 788],
    [152, 822],
    [186, 884],
    [142, 890],
    [92, 876],
    [40, 866],
    [0, 846],
  ];
/** sakal ucu rüzgârla kayar: çeneden aşağısı, uca doğru artarak */
const swing = ([bx, by]: Pt, p: Pt[]): Pt[] =>
  p.map(([u, y]) => {
    const t = Math.max(0, (y - 830) / 370);
    return [u + bx * t ** 1.25, y + by * t];
  });
/** `rim`: sağ kenardaki sıcak ışığın eni; `beard`: ucun kayması; `fine` kapalı: avatar boyu */
export function timurHead(
  pad: InkPad,
  face: (X: number, row: (y: number) => number) => void,
  rim = 1,
  fine = true,
  beard: Pt = [0, 0],
) {
  // topuz ve bağı başın arkasında
  const bun = inOval(MID + 4, 164, 90, 72);
  pad.shape(bun, P.white, [
    [P.whiteSh, lee(bun, 34, 26)],
    [P.whiteHi, curve([-58, 162], [-46, 116], [-6, 102], [4, 116], [-28, 138], [-38, 176])],
    ...(fine ? ([[P.whiteLo, limb(5, [-34, 208], [14, 176], [30, 126])]] as [string, Mask][]) : []),
    [P.rim, lee(bun, 15 * rim, 0)],
  ]);
  pad.shape(poly([-52, 212], [60, 212], [72, 262], [-64, 262]), P.tie, [
    [P.tieSh, poly([20, 200], [80, 200], [80, 270], [26, 270])],
    [P.tieHi, poly([-50, 216], [-14, 216], [-16, 230], [-54, 230])],
  ]);
  for (const s of [-1, 1]) {
    const m = poly(...EAR.map(([u, y]): Pt => [u * s, y]));
    pad.shape(m, s < 0 ? P.skin : P.skinSh, [
      [P.skinSh, poly([s * 222, 630], [s * 242, 622], [s * 242, 704], [s * 222, 722])],
      ...(s > 0 ? ([[P.rim, lee(m, 16 * rim)]] as [string, Mask][]) : []),
    ]);
  }
  pad.shape(FACE, P.skin, [
    [P.skinSh, lee(FACE, 26, -10)],
    // elmacık altı çöker
    [P.skinSh, poly([230, 676], [160, 716], [132, 790], [140, 830], [230, 830])],
    [P.skinSh, poly([-230, 730], [-186, 736], [-158, 780], [-150, 830], [-230, 830])],
    [
      P.skinHi,
      any(
        poly([-128, 452], [-30, 430], [-40, 496], [-118, 512]),
        poly([-184, 694], [-138, 700], [-118, 722], [-146, 742], [-184, 730]),
      ),
    ],
  ]);
  const X = Math.round(pad.at[0] + pad.shift[0]),
    row = (y: number) => Math.round((y - 44) * pad.k + pad.at[1] + pad.shift[1]);
  pad.shape(hair, P.white, [
    // topuza gerilen üç kütle: sağ yan bütünüyle gölgede
    [
      P.whiteSh,
      curve([70, 262], [120, 330], [134, 398], [186, 500], [196, 700], [260, 700], [260, 240], [110, 236]),
    ],
    [P.whiteSh, curve([-134, 418], [-104, 344], [-40, 268], [-16, 262], [-52, 336], [-78, 402])],
    [P.whiteHi, curve([-206, 500], [-194, 396], [-140, 318], [-116, 316], [-160, 400], [-178, 500])],
    [
      P.whiteLo,
      any(limb(fine ? 5 : 9, [62, 398], [54, 330], [22, 270]), limb(fine ? 5 : 9, [-206, 610], [-200, 540])),
    ],
    [P.rim, (x, y) => lee(hair, 18 * rim)(x, y) && x > MID + 130 && y > 270 && y < 600],
  ]);
  const b = (p: Pt[]) => swing(beard, p),
    mass = curve(
      ...b(BEARD),
      ...b(neg(BEARD)).reverse().slice(1),
      ...neg(CHEEK),
      ...CHEEK.slice(0, -1).reverse(),
    );
  pad.shape(mass, P.white, [
    // sert gölge: sağ yarı tek kenarla kesilir, solda iki geniş tutam arası
    [
      P.whiteSh,
      poly(
        ...b([
          [250, 620],
          [168, 780],
          [124, 880],
          [96, 960],
          [66, 1060],
          [26, 1130],
          [2, 1220],
          [120, 1200],
          [260, 1000],
        ]),
      ),
    ],
    [
      P.whiteSh,
      curve(
        ...b([
          [-150, 860],
          [-122, 960],
          [-76, 1060],
          [-24, 1140],
          [-46, 1140],
          [-108, 1070],
          [-154, 970],
          [-172, 880],
        ]),
      ),
    ],
    [
      P.whiteHi,
      curve(
        ...b([
          [-196, 760],
          [-180, 850],
          [-150, 940],
          [-138, 940],
          [-150, 850],
          [-170, 770],
        ]),
      ),
    ],
    [
      P.whiteHi,
      curve(
        ...b([
          [-60, 920],
          [-36, 1020],
          [2, 1100],
          [22, 1030],
          [20, 930],
        ]),
      ),
    ],
    ...(fine
      ? ([
          [
            P.whiteLo,
            any(
              limb(
                5,
                ...b([
                  [52, 910],
                  [44, 1010],
                  [14, 1110],
                ]),
              ),
              limb(
                5,
                ...b([
                  [-96, 900],
                  [-70, 1000],
                ]),
              ),
            ),
          ],
        ] as [string, Mask][])
      : []),
    [P.rim, (x, y) => lee(mass, 15 * rim)(x, y) && x > MID + 90 && y > 760 && y < 1060],
  ]);
  const lip = curve(...TASH, ...neg(TASH).reverse().slice(1, -1));
  if (fine)
    pad.shape(lip, P.whiteHi, [
      [P.white, poly([0, 790], [200, 790], [200, 900], [0, 900])],
      [
        P.whiteSh,
        any(
          poly([20, 846], [96, 846], [190, 878], [190, 900], [20, 880]),
          poly([-20, 852], [-96, 856], [-180, 882], [-180, 900], [-20, 880]),
        ),
      ],
    ]);
  face(X, row);
}

/** yüz haritalarının harfleri */
export const TKEY: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  w: '#fffaf0',
  W: '#d9cbc8',
  E: '#1f100c',
  I: '#4f2d1b',
  i: '#84532f',
  g: '#ffffff',
  a: P.whiteHi,
  b: P.white,
  B: P.whiteSh,
  s: P.skinSh,
  h: P.skinHi,
  r: P.lip,
  M: '#5a1a22',
  t: '#fffaf0',
};
/** ağır kapak, düz bakış (dış köşe solda; öbür göz aynası) */
const EYES: Record<'calm' | 'shut' | 'down' | 'open', string[]> = {
    calm: [
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '..lllllllllllllll..',
      'lllllllllllllllllll',
      '.lWWWEEEEEEWWWWWl..',
      '..wwwEggEEEIwwww...',
      '...wwEggEEIIwww....',
      '....wwEIIiiww......',
      '.....ccccccccc.....',
      '...................',
      '....ccccccc........',
    ],
    shut: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'l.vvvvvvvvvvvvvvv.l',
      'lll.............lll',
      '.lllllllllllllllll.',
      '....lllllllllll....',
      '...................',
      '....ccccccccc......',
    ],
    down: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'lvvvvvvvvvvvvvvvvvl',
      'lllllllllllllllllll',
      '..llWWEEEEEEWlll...',
      '....wwEIIIIww......',
      '.....cccccccc......',
    ],
    open: [
      '...ccccccccccccc...',
      '..vvvvvvvvvvvvvvv..',
      '..lllllllllllllll..',
      'lllllllllllllllllll',
      '.lWWWEEEEEEEWWWWl..',
      '..wwwEggEEEEIwww...',
      '..wwwEggEEEIIwww...',
      '..wwwwEEEEIiiwww...',
      '...wwwwEIIiiwww....',
      '.....wwwwwwwww.....',
      '......ccccccc......',
    ],
  },
  /** gür ak kaş: iki ton, altında ten gölgesi; dış ucu hafif kabarık */
  BROW = [
    '....aaaaaaaaaaa......',
    '.aaaaaaaaaaaaaaaaaa..',
    'aaaaaabbbbbbbbbbbbbbb',
    'aabbbbBBBBBBBBBBBbbbb',
    'bBBBBBllllllllllBBBB.',
    '.lllll..........llll.',
  ],
  MOUTHS = {
    rest: ['.lllllllllll.', '..rrrrrrrrr..', '...rrrrrrr...', '....BBBBB....'],
    smile: ['l...........l', '.lllllllllll.', '..rrrrrrrrr..', '...rrrrrrr...', '....BBBBB....'],
    // diş ak bıyığa karışmasın: ağız mürekkeple çevrili, içi koyu
    talk: [
      '.llllllllllll.',
      '.lttttttttttl.',
      '.lMMMMMMMMMMl.',
      '.lMMMMMMMMMMl.',
      '..lMMrrrrMMl..',
      '...llllllll...',
      '....rrrrrr....',
    ],
    talk2: ['.llllllllllll.', '..lttttttttl..', '...llllllll...', '....rrrrrr....', '.....BBBB.....'],
  };
export interface Face {
  look?: number;
  eyes?: keyof typeof EYES;
  mouth?: keyof typeof MOUTHS | null;
  /** kaşların satır kayması [sol, sağ] (− yukarı) */
  brow?: Pt;
}
export function face(pad: InkPad, X: number, row: (y: number) => number, o: Face) {
  const e = row(645) - 5,
    kind = o.eyes ?? 'calm',
    g = (q: string[]) => (kind === 'calm' || kind === 'open' ? gaze(q, o.look ?? 0) : q),
    [bl, br] = o.brow ?? [0, 0],
    b = row(548) - 2;
  pad.stamp(X - 25, e, g(EYES[kind]), TKEY).stamp(X + 6, e, g(flip(EYES[kind])), TKEY);
  pad.stamp(X - 27, b + bl, BROW, TKEY).stamp(X + 6, b + br, flip(BROW), TKEY);
  // alında iki, göz kenarında birer çizgi: yaşı buradan okunur
  for (const [a, q, d] of [
    [452, -60, 70],
    [480, -84, 88],
  ])
    pad.spot(limb(4, [a === 452 ? q + 6 : q, a + 4], [0, a], [d, a + 4]), P.skinSh);
  for (const s of [-1, 1]) pad.spot(limb(4, [s * 172, 684], [s * 190, 700]), P.skinSh);
  // burun: uzun, düz
  pad.spot(poly([-18, 610], [-4, 610], [-2, 744], [-22, 744]), P.skinHi);
  pad.spot(poly([12, 590], [20, 650], [44, 736], [46, 764], [16, 770], [10, 730]), P.skinSh);
  pad.stamp(X - 6, row(758), ['l...........l', 'll..sssss..ll', '.lll.sss.lll.'], TKEY);
  if (o.mouth !== null) pad.stamp(X - 6, row(866), MOUTHS[o.mouth ?? 'rest'], TKEY);
}

// ---------- giysi: keten kruvaze ceket, kırlangıç yaka, petrol kravat
const COAT: Pt[] = [
    [90, 1004],
    [150, 994],
    [286, 1028],
    [432, 1060],
    [516, 1106],
    [540, 1190],
    [550, 1480],
    [-20, 1480],
    [-20, 1404],
  ],
  LAPEL: Pt[] = [
    [130, 994],
    [184, 1000],
    [224, 1084],
    [336, 1062],
    [304, 1150],
    [30, 1424],
    [-10, 1402],
    [74, 1230],
  ];
/** `blown`: kravat ceketin dışına çıkmış (kendisi `ribbon` ile çizilir); `fine` kapalı: avatar boyu */
export function timurTorso(pad: InkPad, rim = 1, fine = true, blown = false) {
  pad.shape(poly([-92, 850], [92, 850], [100, 1060], [-100, 1060]), P.skinSh, [
    [P.skin, poly([-104, 936], [-40, 936], [-46, 1070], [-110, 1070])],
  ]);
  pad.shape(poly([-150, 1000], [150, 1000], [150, 1480], [-150, 1480]), P.shirt, [
    [P.shirtSh, poly([50, 1000], [160, 1000], [160, 1490], [50, 1490])],
  ]);
  if (!blown) {
    pad.shape(poly([-28, 1110], [28, 1110], [56, 1420], [-56, 1420]), P.tie, [
      [P.tieSh, poly([12, 1100], [64, 1100], [64, 1430], [18, 1430])],
      [P.tieHi, poly([-26, 1130], [-10, 1130], [-22, 1330], [-38, 1330])],
    ]);
  }
  pad.shape(poly([-34, 1040], [34, 1040], [44, 1066], [26, 1124], [-26, 1124], [-44, 1066]), P.tie, [
    [P.tieSh, poly([10, 1030], [50, 1030], [50, 1130], [14, 1130])],
  ]);
  // sol ön, sonra üstüne binen sağ ön
  for (const s of [1, -1]) {
    const by = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
      m = poly(...by(COAT)),
      // avatar boyunda V açılır: kravat 1 px'lik konturlara boğulmasın
      l = poly(...by(fine ? LAPEL : [...LAPEL.slice(0, 5), [70, 1424], [60, 1400], [118, 1190]]));
    pad.shape(m, P.coat, [
      [
        P.coatSh,
        s > 0
          ? poly([392, 1000], [600, 1000], [600, 1490], [400, 1490])
          : poly([-600, 1310], [-436, 1270], [-400, 1490], [-600, 1490]),
      ],
      ...(s < 0
        ? ([[P.coatHi, poly([-446, 1082], [-318, 1050], [-280, 1058], [-318, 1092], [-464, 1134])]] as [
            string,
            Mask,
          ][])
        : [[P.rim, (x: number, y: number) => lee(m, 20 * rim, -8)(x, y) && x > MID + 370] as [string, Mask]]),
    ]);
    if (fine) pad.shape(poly([s * 386, 1190], [s * 406, 1170], [s * 406, 1480], [s * 386, 1480]), INK, [], 0);
    pad.shape(l, s > 0 ? P.coat : P.coatHi, [
      [P.coatSh, s > 0 ? lee(l, 34, -10) : lee(l, 16, 10)],
      ...(s < 0 ? ([[P.coat, lee(l, 50, 4)]] as [string, Mask][]) : []),
    ]);
  }
  const flap: Pt[] = [
    [104, 962],
    [140, 996],
    [118, 1116],
    [40, 1062],
    [24, 1040],
  ];
  pad.shape(poly(...neg(flap)), P.shirtHi, [
    [P.shirt, poly([-160, 1080], [-20, 1036], [-30, 1076], [-118, 1140])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([34, 1048], [112, 992], [116, 1016], [46, 1070])]]);
  if (!fine) return;
  // iki sıra düğme
  for (const u of [-116, 116])
    pad.shape(inOval(MID + u, 1440, 18, 18), '#5d4f33', [['#a08a58', inOval(MID + u - 5, 1434, 7, 7)]], 1);
}
/** rüzgârda kravat: düğümden sol omza, ucu sivri; `lift` ucun yüksekliği */
function ribbon(pad: InkPad, lift = 0) {
  const top: Pt[] = [
      [0, 1074],
      [-110, 1070 - lift * 0.3],
      [-210, 1024 - lift * 0.6],
      [-320, 1030 - lift],
      [-420, 984 - lift * 1.2],
      [-506, 1012 - lift * 1.4],
    ],
    low: Pt[] = [
      [-452, 1078 - lift * 1.2],
      [-340, 1132 - lift],
      [-216, 1108 - lift * 0.6],
      [-106, 1138 - lift * 0.2],
      [0, 1114],
    ],
    m = poly(...top, ...low);
  pad.shape(m, P.tie, [
    [P.tieSh, lee(m, -6, 30)],
    [P.tieHi, limb(9, [-60, 1086 - lift * 0.2], [-150, 1070 - lift * 0.5], [-230, 1050 - lift * 0.7])],
  ]);
}

// ---------- fincan, tabak, telefon, balon
/** porselen fincan: (0, 0) gövde ortası, kulp sağda, petrol çizgi */
export function cup(pad: InkPad, f: Loc, coffee = true) {
  pad.shape(
    loc(f, (x, y) => {
      const r = Math.hypot((x - 92) / 58, (y + 6) / 48);
      return r < 1 && r > 0.5;
    }),
    P.cupSh,
  );
  const wide = (y: number) => 94 - Math.max(0, (y + 20) / 96) ** 2 * 44,
    body = loc(
      f,
      (x, y) => y > -72 && y < 66 + 8 * Math.sqrt(Math.max(0, 1 - (x / 60) ** 2)) && Math.abs(x) < wide(y),
    );
  pad.shape(body, P.cup, [
    [P.cupSh, loc(f, (x, y) => x > 34 - y * 0.1)],
    [P.tie, loc(f, (x, y) => Math.abs(y + 14 - 10 * Math.sqrt(Math.max(0, 1 - (x / 96) ** 2))) < 9)],
  ]);
  const lip = loc(f, inOval(0, -72, 96, 22));
  pad.shape(
    lip,
    P.cup,
    coffee
      ? [
          [P.coffee, loc(f, inOval(0, -69, 78, 14))],
          [P.coffeeHi, loc(f, inOval(-22, -72, 40, 6))],
        ]
      : [[P.cupSh, loc(f, inOval(0, -68, 80, 14))]],
    1,
  );
}
export function dish(pad: InkPad, [u, y]: Pt, rx = 146) {
  const m = inOval(MID + u, y, rx, rx * 0.17);
  pad.shape(m, P.cup, [
    [P.cupSh, (x, v) => m(x, v) && !m(x, v + 11)],
    [P.cupSh, inOval(MID + u + 6, y - 3, rx * 0.56, rx * 0.07)],
  ]);
}
/** telefon, ekranı bize dönük: yalnız zarf ve kırmızı nokta */
function phone(pad: InkPad, f: Loc) {
  const body = loc(f, slab(-108, -200, 108, 200, 30));
  pad.shape(body, P.dark, [[P.darkHi, loc(f, (x) => x < -96)]]);
  pad.shape(
    loc(f, slab(-90, -168, 90, 168, 10)),
    P.screen,
    [[P.screenSh, loc(f, (x, y) => x * 0.7 + y > 96)]],
    1,
  );
  const env = loc(f, slab(-62, -124, 62, -30, 8));
  pad.shape(
    env,
    P.page,
    [
      [
        P.pageSh,
        any(
          loc(f, (_, y) => y > -42),
          loc(f, (x, y) => Math.abs(y + 122 - (62 - Math.abs(x)) * 0.75) < 8),
        ),
      ],
    ],
    1,
  );
  pad.shape(
    loc(f, inOval(60, -128, 30, 30)),
    P.red,
    [[P.redSh, loc(f, (x, y) => (x - 52) ** 2 + (y + 136) ** 2 > 32 ** 2)]],
    1,
  );
}
/** ters çevrilmiş telefon: fincanın altlığı; altından ışığı sızar */
function coaster(pad: InkPad, [u, y]: Pt) {
  const m = poly(
    [u - 150, y - 26],
    [u + 150, y - 26],
    [u + 172, y + 6],
    [u + 160, y + 26],
    [u - 160, y + 26],
    [u - 172, y + 6],
  );
  pad.shape(m, P.dark, [
    [P.darkHi, poly([u - 146, y - 28], [u + 150, y - 28], [u + 154, y - 14], [u - 156, y - 14])],
    [P.screenSh, poly([u - 170, y + 12], [u + 170, y + 12], [u + 170, y + 30], [u - 170, y + 30])],
  ]);
}
/** Boss'un sözü: içinde yazı değil öfkeli karalama. `k` 0 avuçta yassılmış, 1 havada sönmüş. */
function rant(pad: InkPad, [u, y]: Pt, k: 0 | 1) {
  const o = (p: Pt[]): Pt[] => p.map(([a, b]) => [a + u, b + y]);
  if (!k) {
    const m = curve(
      ...o([
        [-150, -190],
        [-60, -236],
        [40, -226],
        [92, -170],
        [84, -90],
        [100, 0],
        [86, 96],
        [96, 170],
        [40, 226],
        [-50, 210],
        [-120, 150],
        [-150, 0],
      ]),
    );
    // kuyruk boss tarafında, yukarıda
    pad.shape(
      poly(
        ...o([
          [24, -214],
          [112, -286],
          [84, -160],
        ]),
      ),
      P.page,
    );
    pad.shape(m, P.page, [[P.pageSh, lee(m, 24, 20)]]);
    pad.spot(
      poly(
        ...o([
          [34, -214],
          [98, -262],
          [76, -176],
        ]),
      ),
      P.page,
    );
    for (const [v, a, n] of [
      [-160, -96, 6],
      [-92, -60, 5],
      [-24, -40, 5],
      [44, -40, 5],
      [112, -60, 5],
    ])
      pad.spot(
        limb(7, ...o(Array.from({ length: n + 1 }, (_, i): Pt => [a + i * 25, v + (i & 1 ? 26 : 0)]))),
        P.red,
      );
    return;
  }
  const m = curve(
    ...o([
      [-74, -70],
      [-10, -98],
      [60, -76],
      [80, -10],
      [72, 60],
      [56, 96],
      [30, 80],
      [4, 122],
      [-22, 82],
      [-54, 92],
      [-78, 30],
    ]),
  );
  pad.shape(m, P.page, [[P.pageSh, lee(m, 20, 26)]]);
  pad.spot(
    limb(
      6,
      ...o([
        [-46, -30],
        [-24, -52],
        [-4, -30],
        [50, -30],
      ]),
    ),
    P.red,
  );
  for (const [v, a, b] of [
    [6, -46, 46],
    [40, -38, 26],
  ])
    pad.spot(
      limb(
        6,
        ...o([
          [a, v],
          [b, v],
        ]),
      ),
      P.pageSh,
    );
}
/** hava yayı: avucun önünden dışa açılan hilal */
function arc(pad: InkPad, [u, y]: Pt, r: number, a0: number, a1: number, w: number) {
  const p = Array.from({ length: 9 }, (_, i): Pt => {
    const a = a0 + ((a1 - a0) * i) / 8;
    return [u + r * Math.cos(a), y + r * Math.sin(a)];
  });
  pad.shape(any(taper(at(p.slice(0, 5)), 3, w), taper(at(p.slice(4)), w, 3)), P.air, [], 1);
}

// ---------- pozlar
interface Pose extends Face {
  head?: Pt;
  rim?: number;
  beard?: Pt;
  /** kravat rüzgârda: ucun yüksekliği */
  tie?: number;
  /** gövdenin arkası */
  back?(pad: InkPad): void;
  front(pad: InkPad): void;
}
/** sağda tabaklı fincan (öbür el arkada) */
const SERVE: Pt = [598, 1330];
const serve = (pad: InkPad) => {
  sleeve(pad, [400, 1760], [SERVE[0] - 224, SERVE[1] + 134], 114, 86, 0, P);
  hold(
    pad,
    SERVE,
    1,
    () => {
      dish(pad, [SERVE[0], SERVE[1] - 2]);
      cup(pad, { o: [SERVE[0], SERVE[1] - 74], a: 0 });
    },
    P,
  );
  steam(pad, [SERVE[0] - 8, SERVE[1] - 176], 210, 1);
};
/** solda telefon altlık, üstünde fincan: 3'ten sonra hiç oynamaz */
const REST: Pt = [-262, 1392];
const rest = (pad: InkPad) => {
  sleeve(pad, [-560, 1800], [REST[0] - 214, REST[1] + 136], 112, 86, 0, P);
  hold(
    pad,
    REST,
    1,
    () => {
      coaster(pad, REST);
      cup(pad, { o: [REST[0], REST[1] - 92], a: 0 });
    },
    P,
  );
};
/** açık avuç; kol dirsekten yukarı */
const palm = (pad: InkPad, f: Loc, elbow: Pt, rim: number) => {
  sleeve(pad, elbow, out(f, [0, 134]), 114, 86, rim, P);
  openHand(pad, f, P);
};
const talk = (mouth: Face['mouth'], lift: number): Pose => ({
  mouth,
  look: 1,
  brow: [-lift, -lift],
  head: [0, -lift],
  beard: [0, lift * -14],
  front(pad) {
    rest(pad);
    palm(pad, { o: [500, 1262 - lift * 30], a: lift ? 0.74 : 0.94 }, [330, 1760], 1);
  },
});
export const TIMUR_INK_POSES: Pose[] = [
  // 0 bekleyiş: bir el arkada, buhar dimdik
  { look: 1, front: serve },
  // 1 boss bağırır: gözü kapalı, yudumlar; sakalı ve kravatı savrulur, kendisi yerinde
  {
    eyes: 'shut',
    mouth: null,
    beard: [-150, -40],
    tie: 0,
    back(pad) {
      // söz sağda sivri, ona yaklaştıkça düzleşir
      for (const [y, a, b] of [
        [440, 330, 640],
        [580, 420, 744],
        [720, 340, 660],
      ])
        pad.shape(
          limb(
            8,
            ...Array.from({ length: 11 }, (_, i): Pt => [
              a + ((b - a) * i) / 10,
              y + (i & 1 ? 1 : -1) * 44 * Math.max(0, (i - 2) / 8) ** 1.3,
            ]),
          ),
          P.red,
          [],
          1,
        );
    },
    front(pad) {
      sleeve(pad, [-560, 1800], [REST[0] - 214, REST[1] + 136], 112, 86, 0, P);
      hold(pad, REST, 1, () => dish(pad, [REST[0], REST[1] - 2]), P);
      const f: Loc = { o: [16, 884], a: -0.3 };
      sleeve(pad, [560, 1330], [290, 1000], 118, 86, 1, P);
      cup(pad, f, false);
      // kulpu tutan el: boğumlar sağda, üç parmak kulbun üstünde
      const h: Loc = { o: [196, 890], a: -0.3 },
        back = loc(
          h,
          inPoly([
            [-10, -66],
            [70, -60],
            [104, 10],
            [92, 96],
            [20, 110],
            [-24, 70],
          ]),
        );
      pad.shape(back, P.skin, [[P.skinSh, lee(back, 28, 18)]]);
      fingers(
        pad,
        h,
        [-46, 8, 62].map((v): Pt[] => [
          [44, v],
          [-10, v - 6],
          [-54, v + 4],
        ]),
        false,
        P,
      );
    },
  },
  // 2 mail geldi: tek kaş kalkar, göz ekrana iner; cevap yok
  {
    eyes: 'down',
    brow: [1, -3],
    head: [-1, 1],
    front(pad) {
      serve(pad);
      const f: Loc = { o: [-360, 1196], a: -0.1 };
      sleeve(pad, [-440, 1800], out(f, [-96, 292]), 112, 86, 0, P);
      phone(pad, f);
      grip(pad, f, 108, 26, 1, false, P);
      // başparmak öbür kenardan ekrana basar
      fingers(
        pad,
        f,
        [
          [
            [124, 196],
            [122, 116],
            [82, 52],
          ],
        ],
        true,
        P,
      );
    },
  },
  // 3 telefon ters döner, fincan üstünde: mail artık altlık
  {
    eyes: 'shut',
    mouth: 'smile',
    brow: [-1, -1],
    front(pad) {
      rest(pad);
      steam(pad, [REST[0] - 6, REST[1] - 196], 150, 1, 10);
    },
  },
  // 4 avuç toplanır: gövde yerinde
  {
    look: 2,
    beard: [16, 0],
    rim: 1.4,
    front(pad) {
      rest(pad);
      const f: Loc = { o: [446, 1120], a: 0.1 };
      arc(pad, [446, 1040], 236, -0.86, 0.5, 14);
      arc(pad, [446, 1040], 300, -0.62, 0.3, 11);
      palm(pad, f, [470, 1800], 1.4);
    },
  },
  // 5 tek avuç: boss'un sözü avuçta yassılır; kravat ve sakal savrulur, fincan kıpırdamaz
  {
    eyes: 'open',
    look: 2,
    brow: [1, 1],
    beard: [-170, -60],
    tie: 60,
    rim: 2,
    front(pad) {
      rest(pad);
      rant(pad, [560, 650], 0);
      palm(pad, { o: [424, 850], a: 0.06, k: 1.2 }, [470, 1760], 2);
    },
  },
  // 6 söz havada söner; göz çoktan kapanmış
  {
    eyes: 'shut',
    mouth: 'smile',
    brow: [-1, -1],
    beard: [24, 0],
    rim: 1.4,
    front(pad) {
      rest(pad);
      rant(pad, [604, 800], 1);
      palm(pad, { o: [430, 920], a: 0.05, k: 1.06 }, [470, 1780], 1.4);
    },
  },
  talk('talk', 1),
  talk('talk2', 0),
];

/** Tek kare. */
export function timurInk(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, 0.1286, [MID, 44], [104, 1], 2, 3),
    rim = o.rim ?? 1;
  o.back?.(pad);
  timurTorso(pad, rim, true, o.tie !== undefined);
  if (o.tie !== undefined) ribbon(pad, o.tie);
  pad.shift = o.head ?? [0, 0];
  timurHead(pad, (X, row) => face(pad, X, row, o), rim, true, o.beard);
  pad.shift = [0, 0];
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `TIMUR_FIGURE_FRAMES` ile aynı anahtarlar. */
export const TIMUR_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  TIMUR_INK_POSES.map((o, i) => [`timurf_${i}`, () => timurInk(o)]),
);
/** Yüz merkezi (kare pikseli) */
export const TIMUR_INK_FACE: Pt[] = TIMUR_INK_POSES.map(({ head = [0, 0] }) => [104 + head[0], 78 + head[1]]);
