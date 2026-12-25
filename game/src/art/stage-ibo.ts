import type { Pt } from './cel';
import { IBO_PAL as P, iboHead, iboInk, slab, taper } from './ibo-ink-figure';
import { any, INK, inOval, lee, type InkFrame, type Mask } from './pinar-ink';
import { CANVAS, stageFrame } from './stage-kit';
import {
  arm,
  both,
  clasp,
  ease,
  Fig,
  hinge,
  lay,
  limb,
  loc,
  poly,
  soft,
  sway,
  tilt,
  trouser,
  wrist,
  type Arm,
  type Cloth,
  type Local,
  type Spot,
} from './stage-mahmut';

/**
 * Demirbaş İbrahim, boydan (kayıt: `stage-look.ts`). Baş ve yüz onaylı büyük figürden (`ibo-ink-figure.ts`); ceket,
 * kot, spor ayakkabı ve iki el burada. Duruş: kıpırdamaz, ağırlık sağ bacakta; laptop göğsünde, bir ön kol alttan
 * taşır (parmaklar altta, başparmak kapakta), öbür el yan kenarı sarar. Boy 6,1 baş. Koordinat: u = eksene göre px,
 * y = tuval satırı.
 */
const JEAN: Cloth = { base: '#44659a', sh: '#2c4470', hi: '#5f82bb', rim: P.rim },
  COAT: Cloth = { base: P.coat, sh: P.coatSh, hi: P.coatHi, rim: P.rim },
  SHOE = { base: '#5b6478', sh: '#3b4254', hi: '#8b95aa', sole: '#eef0ea', soleSh: '#b3b8b6' };

/** taban satırı (tuvalde) */
export const IBO_SOLE = 566;
/** tabanların [x, y, yarı en]i */
export const IBO_FEET: [number, number, number][] = [
  [-54, -3, 26],
  [34, 0, 21],
];

// ---------- duruş: ağırlık sağ bacakta, kalça sağa kayar
const HIP = 4,
  PELVIS = -0.025,
  BODY = sway(
    (y) => HIP * ease(y, 170, 270),
    (y) => 0.012 + (PELVIS - 0.012) * ease(y, 180, 280),
  ),
  STAND = sway(
    (y) => HIP - 5 * ease(y, 310, 520),
    (y) => PELVIS * (1 - ease(y, 300, 390)),
  ),
  LOOSE = sway(
    (y) => HIP - 6 * ease(y, 310, 520) - 3 * Math.sin(Math.PI * ease(y, 310, 540)),
    (y) => PELVIS * (1 - ease(y, 300, 390)),
  );

function shoes(g: Fig) {
  g.bend = LOOSE;
  const b = soft(
    [-30, 540],
    [-28, 552],
    [-29, 561],
    [-36, 564],
    [-70, 564],
    [-82, 562],
    [-83, 554],
    [-75, 547],
    [-66, 540],
  );
  g.shape(b, SHOE.base, [
    [SHOE.sh, lee(b, 8, 5)],
    [SHOE.hi, soft([-66, 545], [-57, 545], [-64, 551], [-74, 554], [-76, 550])],
    [SHOE.sole, (_, y) => y > 557],
    [SHOE.soleSh, (u, y) => y > 561.6 || (y > 557 && u > -40)],
  ]);
  // bağcık
  for (const q of [0, 5, 10])
    g.spot(limb(0.8, [-50 - q, 542 + q * 0.7], [-44 - q, 547 + q * 0.7]), SHOE.sole);
  g.spot(limb(0.7, [-83, 557], [-29, 557]), INK, [SHOE.base, SHOE.sh, SHOE.hi, SHOE.sole, SHOE.soleSh]);
  g.bend = STAND;
  const a = soft(
    [14, 540],
    [12, 550],
    [9, 557],
    [10, 565],
    [18, 567],
    [46, 567],
    [54, 564],
    [54, 556],
    [51, 540],
  );
  g.shape(a, SHOE.base, [
    [SHOE.sh, lee(a, 9, 4)],
    [SHOE.hi, soft([16, 551], [22, 548], [22, 554], [15, 558])],
    [P.rim, both(lee(a, 2), (_, y) => y < 559)],
    [SHOE.sole, (_, y) => y > 560],
    [SHOE.soleSh, (u, y) => y > 564.6 || (y > 560 && u > 42)],
  ]);
  for (const q of [0, 4.5, 9]) g.spot(limb(0.8, [27, 543 + q], [38, 543 + q]), SHOE.sole);
  g.spot(limb(0.7, [9, 560], [54, 560]), INK, [SHOE.base, SHOE.sh, SHOE.hi, SHOE.sole, SHOE.soleSh, P.rim]);
}
function jeans(g: Fig) {
  g.bend = LOOSE;
  trouser(
    g,
    [
      [-50, 262],
      [-55, 290],
      [-57, 320],
      [-58, 360],
      [-57, 400],
      [-58, 440],
      [-62, 490],
      [-64, 528],
      [-65, 541],
      [-60, 547],
    ],
    [
      [2, 270],
      [2, 306],
      [-4, 340],
      [-12, 390],
      [-18, 430],
      [-24, 480],
      [-28, 530],
      [-28, 543],
      [-34, 547],
    ],
    JEAN,
    [
      [JEAN.hi, limb(1, [-43, 322], [-39, 356], [-39, 396])],
      [JEAN.hi, limb(1, [-42, 446], [-46, 486], [-50, 512])],
      // diz arkası ve paça kırışıkları
      [JEAN.sh, limb(1.1, [-18, 414], [-32, 424], [-46, 426])],
      [JEAN.sh, limb(1, [-20, 432], [-31, 438], [-41, 438])],
      [JEAN.sh, soft([-66, 522], [-46, 530], [-28, 522], [-28, 527], [-46, 536], [-66, 528])],
      [JEAN.sh, soft([-64, 533], [-48, 538], [-30, 533], [-30, 537], [-48, 543], [-64, 537])],
      [JEAN.sh, limb(1, [-2, 316], [-16, 310], [-27, 300])],
    ],
  );
  g.bend = STAND;
  trouser(
    g,
    [
      [-2, 270],
      [-1, 306],
      [3, 340],
      [8, 390],
      [11, 430],
      [12, 480],
      [11, 530],
      [11, 543],
      [16, 549],
    ],
    [
      [52, 262],
      [57, 290],
      [59, 320],
      [58, 360],
      [55, 400],
      [53, 440],
      [53, 490],
      [54, 532],
      [54, 541],
      [48, 549],
    ],
    JEAN,
    [
      [JEAN.hi, limb(1, [20, 322], [25, 356], [28, 396])],
      [JEAN.hi, limb(1, [28, 448], [29, 486], [28, 514])],
      [JEAN.sh, limb(1.1, [53, 414], [40, 423], [27, 425])],
      [JEAN.sh, limb(1, [52, 432], [43, 438], [34, 438])],
      [JEAN.sh, soft([11, 524], [32, 532], [54, 525], [54, 530], [32, 538], [11, 530])],
      [JEAN.sh, soft([12, 535], [30, 541], [52, 536], [52, 540], [30, 546], [12, 540])],
      [JEAN.sh, limb(1, [4, 318], [18, 311], [28, 300])],
    ],
    2.2,
  );
  g.bend = BODY;
  g.spot(limb(0.8, [4, 286], [6, 298], [2, 308]), JEAN.sh, [JEAN.base]);
}

/** Demirbaş etiketi: beyaz kâğıt, dikey çizgi, yazı yok. Yakada ve laptopta aynısı. */
const TAG = [
  'llllllllllllllllllll',
  'lppppppppppppppppppl',
  'lppppppppppppppppppl',
  'lpllplpllplpplplllpl',
  'lpllplpllplpplplllpl',
  'lpllplpllplpplplllpl',
  'lpllplpllplpplplllpl',
  'lpllplpllplpplplllpl',
  'lppppppppppppppppppl',
  'lqqqqqqqqqqqqqqqqqql',
  'llllllllllllllllllll',
];
const tag = (g: Fig, u: number, y: number) => g.stamp(u, y, TAG, { l: INK, p: P.paper, q: P.paperSh });

function torso(g: Fig, flare = 0) {
  // ceketin içi, arkada
  g.shape(poly([-46, 200], [46, 200], [50, 312], [-50, 312]), P.coatSh);
  g.still(() => jeans(g));
  g.shape(poly([-13.4, 108], [13.4, 108], [14, 136], [-14, 136]), P.skinSh, [
    [P.skin, poly([-14, 120], [-5, 120], [-6, 137], [-15, 137])],
  ]);
  // gömlek kemere girer
  const s = soft(
    [-19, 130],
    [19, 130],
    [27, 160],
    [38, 200],
    [41, 240],
    [42, 268],
    [0, 274],
    [-42, 268],
    [-41, 240],
    [-38, 200],
    [-27, 160],
  );
  g.shape(s, P.shirt, [
    [P.shirtSh, soft([14, 130], [50, 130], [50, 276], [18, 276], [24, 240], [20, 200])],
    [P.shirtSh, soft([-50, 256], [-20, 264], [20, 264], [20, 278], [-50, 278])],
    [P.shirtHi, soft([-22, 232], [-17, 232], [-15, 250], [-18, 262], [-22, 252])],
    [P.shirtSh, limb(1, [-34, 240], [-24, 252], [-20, 264])],
  ]);
  g.spot(limb(0.7, [4, 138], [5, 272]), P.shirtSh);
  for (const y of [145, 158, 243, 258])
    g.stamp(-2, y, ['.ll.', 'lwwl', 'lwwl', '.ll.'], { l: INK, w: P.shirtHi });
  const belt = soft([-44, 266], [0, 272], [44, 266], [45, 276], [0, 283], [-45, 276]);
  g.shape(belt, '#4a3527', [
    ['#2e2019', any(lee(belt, 0, 4), (u) => u > 22)],
    ['#7a5a40', both((u) => u < -16, limb(0.8, [-44, 270], [0, 276]))],
  ]);
  g.shape(poly([-8, 270], [8, 270], [8, 284], [-8, 284]), '#c9ced8', [
    [
      '#7c8596',
      any(
        (_, y) => y > 281,
        (u) => u > 5,
      ),
    ],
    ['#2e2019', poly([-4.4, 274], [4, 274], [4, 280], [-4.4, 280])],
  ]);
  // ceketin iki önü: omuzdan düz iner, kutu değil; önü açık, etek ucu yuvarlak
  for (const k of [-1, 1] as const) {
    const S = (...p: Pt[]): Pt[] => p.map(([u, y]) => [u * k, y]),
      m = soft(
        ...S(
          [12, 131],
          [20, 129],
          [36, 134],
          [53, 139],
          [62, 150],
          [60, 176],
          [56, 206],
          [54, 232],
          [57, 262],
          [61, 296],
          [63, 314],
          [62.6, 319],
          [59, 322],
          [48, 323],
          [36, 322.6],
          [32.6, 320],
          [30.6, 312],
          [27, 280],
          [22, 240],
          [16, 200],
          [11, 168],
        ),
      );
    // ön açılır: göğüste 0, etek ucunda `flare` px dışa
    if (flare) g.bend = (x, y) => BODY(x - k * flare * ease(y, 180, 322) ** 1.4, y);
    g.shape(m, P.coat, [
      ...((k > 0
        ? [
            [P.coatSh, soft([46, 134], [70, 140], [72, 326], [44, 326], [47, 280], [42, 230], [45, 180])],
            [P.rim, both(lee(m, 2.4), (_, y) => y > 250)],
          ]
        : [
            [
              P.coatSh,
              soft([-66, 172], [-52, 178], [-46, 210], [-46, 240], [-52, 270], [-60, 300], [-72, 300]),
            ],
            [P.coatSh, both(lee(m, 4, 0), (_, y) => y > 236)],
            [P.coatHi, soft([-50, 143], [-37, 139], [-33, 141], [-38, 145], [-52, 149])],
            [P.coatHi, soft([-40, 262], [-37, 262], [-38, 290], [-42, 306], [-44, 292])],
          ]) as Spot[]),
    ]);
    // cep kapağı
    g.shape(
      poly(...S([33, 274], [55, 270], [57, 281], [34, 285])),
      k > 0 ? P.coatSh : P.coat,
      [
        [
          k > 0 ? P.coat : P.coatHi,
          both(
            (_, y) => y < 275,
            (u) => u * k < 50,
          ),
        ],
      ],
      1,
    );
    g.bend = BODY;
    const l = poly(
      ...S([18, 128], [24, 130], [30, 137], [27, 141], [36, 145], [17, 196], [11, 196], [12, 167]),
    );
    g.shape(l, k > 0 ? P.coat : P.coatHi, [
      [
        P.coatSh,
        k > 0 ? poly([24, 126], [40, 126], [40, 155], [16, 200], [10, 200], [24, 152]) : lee(l, 2.8, 0.8),
      ],
      ...(k < 0 ? ([[P.coat, lee(l, 7.4)]] as Spot[]) : []),
    ]);
  }
  const flap: Pt[] = [
    [14.4, 124.6],
    [19.3, 129],
    [16.5, 147],
    [1.3, 137.4],
    [2.8, 134.6],
  ];
  g.shape(poly(...flap.map(([u, y]): Pt => [-u, y])), P.shirtHi, [
    [P.shirt, poly([-20.6, 140.5], [-1.3, 135.3], [-1.3, 140.5], [-16.5, 149.5])],
  ]);
  g.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([3.9, 135.6], [15.4, 129], [15.7, 132], [5.1, 138.5])]]);
  g.bend = null;
}

// ---------- laptop ve eller
/** kapağı bize dönük, kapalı; yerel orta (0, 0), px */
const LAP: Local = { o: [-3, 197], a: -0.035 },
  SIZE: Pt = [90, 62];
/** `sy` kapağın görünen boy payı (1 dik, 0,3 yatık), `y` alt kenarın kayması, `base` altında gövdenin kalınlığı görünür */
interface Lid {
  sy: number;
  y: number;
  base?: boolean;
  /** kapakla gövde arasından sızan ışık */
  leak?: boolean;
}
const FOOT = 228;
function laptop(g: Fig, lid?: Lid) {
  if (lid?.base) {
    const y = FOOT + lid.y,
      m = slab(-47, y - 3, 42, y + 6.4, 3);
    g.shape(m, P.lapSh, [
      [P.lap, (_, v) => v < y + 2.4],
      [P.lapHi, (u, v) => v > y - 0.4 && v < y + 0.8 && u < 30],
      [P.keys, (u, v) => v > y + 3.4 && v < y + 5 && ((u + 100) % 9 < 5 ? u > 8 && u < 36 : false)],
    ]);
  }
  if (lid) {
    const { sy, y } = lid;
    g.bend = (u, v) => [u, FOOT + (v - y - FOOT) / sy];
  }
  const [w, h] = SIZE,
    at = (m: Mask) => loc(LAP, m),
    m = at(slab(-w / 2, -h / 2, w / 2, h / 2, 5.6));
  g.shape(m, P.lap, [
    [P.lapHi, at((_, y) => y < -h / 2 + 2.2)],
    [P.lapSh, at((x, y) => x > w / 2 - 4.4 || y > h / 2 - 5)],
    [P.lapHi, at((x, y) => x + y * 0.8 > -34 && x + y * 0.8 < -24 && y > -h / 2 + 4.4)],
    [P.lapHi, at((x, y) => x + y * 0.8 > -21 && x + y * 0.8 < -18.6 && y > -h / 2 + 4.4)],
    [
      P.rim,
      both(
        lee(m, 1.9),
        at((x) => x > 0),
      ),
    ],
  ]);
  g.shape(at(slab(w / 2 - 14, -h / 2 + 6, w / 2 - 9, -h / 2 + 9, 1)), P.green, [], 1);
  for (const [x, y] of [
    [20, 6],
    [23, 9],
  ])
    g.spot(at(limb(0.6, [x, y], [x + 7, y - 4.4])), P.lapSh, [P.lap]);
  g.bend = null;
  if (!lid) return void tag(g, -9, 186);
  // etiket kapakla birlikte yatar
  const top = FOOT + lid.y + (186 - FOOT) * lid.sy,
    rows =
      lid.sy > 0.8
        ? TAG
        : lid.sy > 0.4
          ? TAG.filter((_, i) => i % 2 === 0)
          : TAG.filter((_, i) => i % 3 === 0);
  g.stamp(-9, top, rows, { l: INK, p: P.paper, q: P.paperSh });
  if (lid.leak) g.spot(any(limb(1.2, [-43, FOOT + lid.y - 1], [38, FOOT + lid.y - 1])), P.mint);
}
/** alttan taşıyan el: parmaklar kapağın altında sola uzanır (laptoptan önce), başparmak kapağa basar (sonra) */
const DIGIT: [Pt[], number, number][] = [
  [
    [
      [24, 246],
      [8, 250],
      [-6, 247],
    ],
    3.1,
    2.3,
  ],
  [
    [
      [24, 241],
      [2, 245],
      [-17, 241],
    ],
    3.3,
    2.5,
  ],
  [
    [
      [24, 236],
      [-2, 239],
      [-24, 234],
    ],
    3.4,
    2.6,
  ],
  [
    [
      [24, 232],
      [0, 233],
      [-22, 228],
    ],
    3.4,
    2.6,
  ],
];
function under(g: Fig) {
  const palm = soft([46, 236], [30, 226], [18, 228], [14, 238], [18, 249], [30, 254], [46, 256]);
  g.shape(palm, P.skin, [[P.skinSh, (u, y) => y > 246 + (u - 14) * 0.08]]);
  const m = DIGIT.map(([p, a, b]) => taper(p, a, b));
  g.shape(any(...m), P.skin);
  for (const q of m) g.shape(q, P.skin, [[P.skinSh, lee(q, 0, 1.8)]], 1);
  g.spot(soft([34, 232], [21, 232], [21, 249], [34, 252]), P.skin, [INK]);
  g.spot(soft([36, 247], [18, 246], [20, 252], [36, 256]), P.skinSh, [P.skin, INK]);
}
/** başparmak: kapağın üstünde; `edge` laptop yatıkken gövdenin kenarına kıvrılır */
function over(g: Fig, edge = false) {
  const m = taper(
      edge
        ? [
            [33, 239],
            [28, 229],
            [20, 225],
            [12, 225],
          ]
        : [
            [33, 238],
            [27, 226],
            [19, 218],
            [9, 213],
          ],
      4.6,
      2.8,
    ),
    tip: Pt = edge ? [14, 224.4] : [11, 212.4];
  g.shape(m, P.skin, [
    [P.skinSh, lee(m, 1.2, 2.2)],
    [P.skinHi, inOval(...tip, 2.2, 1.2)],
  ]);
  g.spot(inOval(33, 239, 5, 5.4), P.skin, [INK, P.skinSh]);
}
/** yan kenarı saran el */
const EDGE: Local = { o: [-43, 184], a: 0.06 },
  CUFF: [string, string] = [P.shirtHi, P.shirtSh],
  L: Arm = {
    p: [[-62, 158], [-79, 250], wrist(EDGE, 1)],
    r: [14, 14, 11],
    upper: [
      [-48, 146],
      [-58, 141],
      [-68, 146],
      [-74, 160],
      [-79, 190],
      [-87, 222],
      [-93, 246],
      [-88, 261],
      [-75, 263],
      [-64, 250],
      [-58, 220],
      [-53, 188],
      [-48, 164],
    ],
    cuff: CUFF,
  },
  R: Arm = {
    p: [
      [62, 158],
      [80, 250],
      [43, 244],
    ],
    r: [14, 13.6, 11.6],
    upper: [
      [48, 146],
      [58, 141],
      [68, 146],
      [74, 160],
      [79, 190],
      [87, 222],
      [93.6, 246],
      [89, 261],
      [76, 264],
      [65, 252],
      [59, 220],
      [54, 188],
      [49, 164],
    ],
    cuff: CUFF,
    rim: 2.2,
  };

/** Duruş parametreleri; hepsi boşken bekleyişin 0. karesi. İmza hareketi (`stage-ibo-move.ts`) bunlarla kurulur. */
export interface IboStance {
  /** üst gövde aşağı (px) */
  dip?: number;
  /** eğilme: artı sağa (px, başta) */
  lean?: number;
  head?: Pt;
  /** saçın tepesi havalanır (px) */
  hair?: number;
  /** ceketin önü açılır (px, etek ucunda) */
  flare?: number;
  /** yüzdeki ve ensedeki yeşil ışığın katı (1 bekleyiş) */
  rim?: number;
  face?: Pick<Parameters<typeof iboInk>[0], 'shut' | 'look' | 'up' | 'mouth'>;
  /** laptop ve taşıyan el birlikte bu kadar kayar */
  carry?: Pt;
  /** taşıyan kolun dirseği */
  elbow?: Pt;
  lid?: Lid;
  /** kenarı tutan el */
  edge?: { f: Local; elbow?: Pt };
  /** işaret parmağı kalkık (0–1) */
  tap?: number;
  /** gövdenin önünde, kolların, başın ve laptopun arkasında · en önde */
  under?(g: Fig): void;
  over?(g: Fig): void;
}
export function iboStance(o: IboStance = {}): InkFrame {
  const g = new Fig(),
    dip = o.dip ?? 0,
    [cx, cy] = o.carry ?? [0, 0],
    held: Pt = [cx, dip + cy],
    edge = o.edge?.f ?? EDGE,
    near: Arm = {
      ...L,
      p: [L.p[0], o.edge?.elbow ?? L.p[1], wrist(edge, 1)],
      upper: o.edge?.elbow ? hinge(L.upper!, L.p[0], L.p[1], o.edge.elbow) : L.upper,
    },
    far: Arm = {
      ...R,
      p: [R.p[0], o.elbow ?? R.p[1], [R.p[2][0] + cx, R.p[2][1] + cy]],
      upper: o.elbow ? hinge(R.upper!, R.p[0], R.p[1], o.elbow) : R.upper,
    };
  shoes(g);
  g.plant(-96, -16, IBO_SOLE - 3).plant(0, 70, IBO_SOLE);
  g.bend = BODY;
  // nefes yalnız üst gövdede: kot ve ayak oynamaz
  g.pad.shift = [0, dip];
  torso(g, o.flare);
  o.under?.(g);
  arm(g, { ...far, only: 'upper' }, COAT);
  arm(g, { ...near, only: 'upper' }, COAT);
  tag(g, 16, 147);
  let cap: (string | null)[] = [];
  iboInk({ ...o.face, front: (p) => void (cap = p.d.slice()) });
  const [hx, hy] = o.head ?? [0, 0];
  g.pad.shift = [hx, dip + hy];
  if (o.hair) {
    // saç çizgisinin üstü yukarı uzar, ucu hafif sağa: alttan gelen hava
    const up = o.hair / CANVAS.k;
    g.pad.warp = (x, y) => {
      const q = Math.max(0, Math.min(1, (420 - y) / 150));
      return [x - up * 0.35 * q * q, y + up * q];
    };
  }
  iboHead(
    g.pad,
    () => {
      const w = g.pad.warp;
      g.pad.warp = null;
      lay(g, cap, 240, [hx, dip + hy], (u, y) => y > 69 && y < 118 && Math.abs(u) < (y > 103 ? 17 : 27));
      g.pad.warp = w;
    },
    o.rim,
  );
  g.pad.warp = null;
  g.pad.shift = held;
  under(g);
  laptop(g, o.lid);
  over(g, o.lid?.base);
  g.pad.shift = [0, dip];
  arm(g, { ...far, only: 'fore' }, COAT);
  clasp(g, edge, 1, P, 1, o.tap ?? 0);
  arm(g, { ...near, only: 'fore' }, COAT);
  o.over?.(g);
  tilt(g.pad, o.lean ?? 0);
  return stageFrame(g.pad);
}
/** Bekleyiş: `t` 1 nefes (üst gövde 1 px iner), `shut` göz kapalı, `tap` işaret parmağı kapaktan kalkık, `look` bakış */
export const stageIbo = (t: 0 | 1 = 0, shut = false, tap = 0, look = 0): InkFrame =>
  iboStance({ dip: t, face: { shut, look }, tap });
/** bekleyiş: nefes, işaret parmağı kapağa iki kez vurur, göz kırpma; gövde kıpırdamaz */
export const IBO_IDLE: readonly (() => InkFrame)[] = [
  () => stageIbo(),
  () => stageIbo(0, false, 1),
  () => stageIbo(1),
  () => stageIbo(1, false, 1),
  () => stageIbo(0, true),
];
