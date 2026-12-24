import type { Pt } from './cel';
import { limb, openHand, out, poly, sleeve, taper, type Loc } from './ibo-ink-figure';
import { hold, steam } from './murat-ink-figure';
import { INK, inOval, lee, MID, type InkFrame, type InkPad, type Mask } from './pinar-ink';
import { cup, dish, face, timurHead, TIMUR_PAL as P, type Face } from './timur-ink-figure';
import { CANVAS, curve, leg, rowOf, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Sensei Timur, boydan (kayıt: `stage-look.ts`). Baş, topuz, sakal, yaka ve fincan onaylı büyük figürden
 * (`timur-ink-figure.ts`); ceketin eteği, pantolon ve ayakkabı burada. Duruş: dimdik, bir el arkada, öbüründe tabaklı
 * fincan; ağırlık sol bacakta. Boy 6,35 baş.
 */
const PANT = { base: '#403c56', sh: '#2a273a', hi: '#615c80' },
  TROUSER: ClothTone = { ...PANT, rim: P.rim },
  SHOE = { base: '#5a3a2c', sh: '#35211b', hi: '#96694c' };

function shoes(pad: InkPad) {
  const b = curve(
    [262, 4300],
    [250, 4390],
    [252, 4450],
    [320, 4470],
    [590, 4470],
    [668, 4450],
    [660, 4400],
    [580, 4352],
    [500, 4300],
    [440, 4250],
  );
  pad.shape(b, SHOE.base, [
    [SHOE.sh, lee(b, 40, 34)],
    [SHOE.hi, curve([430, 4330], [500, 4342], [570, 4384], [540, 4390], [470, 4366])],
    ['#1f1412', (_, y) => y > 4444],
    [P.rim, (x, y) => lee(b, 14)(x, y) && y < 4440],
  ]);
  const a = curve(
    [-300, 4290],
    [-330, 4370],
    [-370, 4430],
    [-366, 4476],
    [-300, 4492],
    [-120, 4492],
    [-70, 4470],
    [-70, 4380],
    [-90, 4280],
  );
  pad.shape(a, SHOE.base, [
    [SHOE.sh, lee(a, 60, 26)],
    [SHOE.hi, curve([-290, 4370], [-250, 4360], [-270, 4420], [-320, 4440], [-326, 4420])],
    ['#1f1412', (_, y) => y > 4466],
    [P.rim, (x, y) => lee(a, 13)(x, y) && y < 4460],
  ]);
}
function trousers(pad: InkPad) {
  leg(
    pad,
    [
      [2, 2300],
      [10, 2600],
      [48, 2950],
      [98, 3300],
      [150, 3700],
      [204, 4080],
      [224, 4300],
      [236, 4350],
    ],
    [
      [420, 2300],
      [430, 2600],
      [428, 2950],
      [430, 3300],
      [452, 3700],
      [484, 4080],
      [500, 4270],
      [480, 4316],
    ],
    TROUSER,
    [
      // ütü çizgisi: tek uzun parlama
      [PANT.hi, limb(8, [214, 2560], [262, 3260], [318, 3900], [344, 4240])],
      [PANT.sh, limb(8, [400, 3250], [340, 3330], [280, 3350])],
      [PANT.sh, curve([330, 4130], [410, 4180], [490, 4140], [496, 4176], [410, 4226], [340, 4180])],
    ],
  );
  leg(
    pad,
    [
      [-424, 2300],
      [-440, 2600],
      [-424, 2950],
      [-392, 3300],
      [-376, 3700],
      [-362, 4080],
      [-362, 4290],
      [-340, 4350],
    ],
    [
      [0, 2300],
      [-6, 2600],
      [-26, 2950],
      [-52, 3300],
      [-62, 3700],
      [-64, 4080],
      [-56, 4300],
      [-76, 4350],
    ],
    TROUSER,
    [
      [PANT.hi, limb(8, [-226, 2560], [-228, 3260], [-226, 3900], [-224, 4250])],
      [PANT.sh, limb(8, [-80, 3260], [-140, 3340], [-200, 3356])],
      [PANT.sh, curve([-200, 4160], [-130, 4206], [-58, 4160], [-58, 4200], [-130, 4250], [-196, 4206])],
    ],
    0,
  );
}
/** ceket kolunun üst yarısı: omuzdan dirseğe */
function upperArm(pad: InkPad, s: 1 | -1) {
  const S = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
    m = curve(
      ...S([
        [396, 1100],
        [444, 1064],
        [520, 1108],
        [566, 1230],
        [612, 1500],
        [676, 1800],
        [716, 1960],
        [680, 2070],
        [584, 2070],
        [520, 1960],
        [462, 1720],
        [418, 1480],
        [398, 1290],
      ]),
    );
  pad.shape(m, P.coat, [
    ...(s < 0
      ? ([
          [
            P.coatHi,
            curve([-540, 1160], [-500, 1120], [-520, 1300], [-590, 1620], [-616, 1620], [-574, 1300]),
          ],
          [P.coatSh, lee(m, 54, 10)],
          [P.coatSh, limb(8, [-500, 1810], [-570, 1850], [-640, 1846])],
        ] as [string, Mask][])
      : ([
          [P.coatSh, lee(m, 104, 6)],
          [P.rim, lee(m, 21)],
        ] as [string, Mask][])),
  ]);
}
const LAPEL: Pt[] = [
  [130, 994],
  [184, 1000],
  [224, 1084],
  [336, 1062],
  [304, 1150],
  [150, 1424],
  [30, 1560],
  [-10, 1500],
  [74, 1230],
];
/** `blown`: kravat ceketin dışına çıkmış, pozun kendisi çizer */
function coat(pad: InkPad, blown = false) {
  pad.shape(poly([-92, 850], [92, 850], [100, 1060], [-100, 1060]), P.skinSh, [
    [P.skin, poly([-104, 936], [-40, 936], [-46, 1070], [-110, 1070])],
  ]);
  pad.shape(poly([-150, 1000], [150, 1000], [150, 1600], [-150, 1600]), P.shirt, [
    [P.shirtSh, poly([50, 1000], [160, 1000], [160, 1610], [50, 1610])],
  ]);
  if (!blown)
    pad.shape(poly([-28, 1110], [28, 1110], [60, 1560], [-60, 1560]), P.tie, [
      [P.tieSh, poly([12, 1100], [68, 1100], [68, 1570], [18, 1570])],
      [P.tieHi, poly([-26, 1130], [-10, 1130], [-22, 1330], [-38, 1330])],
    ]);
  pad.shape(poly([-34, 1040], [34, 1040], [44, 1066], [26, 1124], [-26, 1124], [-44, 1066]), P.tie, [
    [P.tieSh, poly([10, 1030], [50, 1030], [50, 1130], [14, 1130])],
  ]);
  // sol ön, sonra üstüne binen sağ ön (kruvaze: kapanış sağa kayık)
  for (const s of [1, -1] as const) {
    const by = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
      m = curve(
        ...by([
          [96, 1010],
          [150, 996],
          [286, 1028],
          [432, 1062],
          [470, 1180],
          [450, 1480],
          [424, 1800],
          [440, 2080],
          [478, 2340],
          [486, 2500],
        ]),
        ...(s > 0
          ? ([
              [300, 2536],
              [100, 2540],
              [60, 2200],
              [40, 1700],
              [-10, 1540],
              [70, 1240],
            ] as Pt[])
          : ([
              [-300, 2540],
              [-60, 2556],
              [120, 2540],
              [176, 2500],
              [172, 2200],
              [164, 1760],
              [120, 1600],
              [10, 1530],
              [-70, 1240],
            ] as Pt[])),
      ),
      l = poly(...by(LAPEL));
    pad.shape(m, P.coat, [
      ...(s > 0
        ? ([
            [P.coatSh, poly([330, 1000], [600, 1000], [600, 2600], [350, 2600], [300, 1900])],
            [P.rim, (x, y) => lee(m, 20)(x, y) && y > 2040],
          ] as [string, Mask][])
        : ([
            // bel oturur: gölge kolun altından eteğe
            [
              P.coatSh,
              curve([-470, 1300], [-404, 1500], [-372, 1820], [-392, 2100], [-430, 2560], [-520, 2560]),
            ],
            [P.coatSh, curve([60, 2560], [96, 2200], [110, 1800], [180, 1700], [190, 2560])],
            [P.coatHi, curve([-300, 1560], [-262, 1560], [-240, 1900], [-262, 2020], [-290, 1880])],
            [P.coatSh, limb(8, [-396, 1880], [-300, 1850], [-190, 1880])],
          ] as [string, Mask][])),
    ]);
    // cep kapağı
    pad.shape(
      poly(
        ...by([
          [236, 2104],
          [420, 2076],
          [430, 2150],
          [242, 2180],
        ]),
      ),
      s > 0 ? P.coatSh : P.coat,
      [[s > 0 ? P.coatSh : P.coatHi, (_, y) => y < 2116]],
      1,
    );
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
  pad.shape(poly(...flap.map(([u, y]): Pt => [-u, y])), P.shirtHi, [
    [P.shirt, poly([-160, 1080], [-20, 1036], [-30, 1076], [-118, 1140])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([34, 1048], [112, 992], [116, 1016], [46, 1070])]]);
  for (const [u, y] of [
    [-128, 1660],
    [98, 1660],
    [-128, 1850],
    [100, 1850],
    [-128, 2040],
    [102, 2040],
  ])
    pad.shape(inOval(MID + u, y, 21, 21), '#5d4f33', [['#a08a58', inOval(MID + u - 6, y - 7, 9, 9)]], 1);
}

/** bacaklar 8 px uzar: ayak ucunda tam, kalçada sıfır */
const LEGS = 65,
  TALL = (x: number, y: number): Pt => [x, y - LEGS * Math.max(0, Math.min(1, (y - 2600) / 1200))];
/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet ve ayaklar hep aynı kalır. */
export interface TimurPose {
  /** gövde ve başın inişi (px) */
  dip?: number;
  /** omuzun yana kayması (kaynak birimi); etek ve ayaklar yerinde */
  lean?: number;
  face?: Face;
  /** sakal ucunun kayması; sıcak arka ışığın eni */
  beard?: Pt;
  rim?: number;
  /** ceketten sonra, baştan önce: dışarı savrulan kravat (varsa ceketin içindeki çizilmez) */
  tie?(pad: InkPad): void;
  /** öndeki açık avuç: `f` avuç ortası (`k` büyüdükçe bize yaklaşır), dirsek, manşetin yarı eni; yoksa el arkada */
  palm?: { f: Loc; elbow: Pt; cuff?: number };
  /** üst koldan sonra, ön kol ve avuçtan önce: avucun çevresindeki iz gövdenin ve omzun önünden geçer */
  under?(pad: InkPad): void;
  /** fincan tuvalde kıpırdamaz: gövde inse de dökülmez */
  steady?: boolean;
  /** buharın yatıklığı: 1 / −1 */
  puff?: number;
}
const sway =
  (lean: number) =>
  (x: number, y: number): Pt => {
    const t = Math.max(0, Math.min(1, (y - 1100) / 1200));
    return [x - lean * (1 - t * t * (3 - 2 * t)), y];
  };
/** Tek kare. */
export function timurPose(o: TimurPose = {}): InkFrame {
  const pad = stagePad(),
    dip = o.dip ?? 0,
    lean = o.lean ?? 0,
    body: Pt = [0, dip],
    warp = lean ? sway(lean) : null;
  // arkadaki kol: dirsekten bele kıvrılır, el sırtın arkasında (ceket örter)
  pad.shift = body;
  if (!o.palm) sleeve(pad, [-626, 1968], [-250, 2150], 92, 82, 0, P);
  pad.shift = [0, 0];
  pad.warp = TALL;
  shoes(pad);
  trousers(pad);
  pad.warp = warp;
  pad.shift = body;
  coat(pad, !!o.tie);
  if (!o.palm) {
    upperArm(pad, -1);
    // dirsek: ön kol üst kolun devamı, dış yarıda çizgi yok (iç yarıda kıvrım kalır)
    pad.spot(limb(34, [-598, 2046], [-556, 2010]), P.coatSh, [INK]);
  }
  pad.warp = null;
  pad.shift = [Math.round(lean * CANVAS.k), dip];
  o.tie?.(pad);
  timurHead(pad, (X, row) => face(pad, X, row, o.face ?? {}), o.rim, true, o.beard);
  pad.shift = body;
  pad.warp = warp;
  upperArm(pad, 1);
  pad.warp = null;
  const c: Pt = [736, 1500],
    sink = o.steady ? dip / CANVAS.k : 0;
  if (o.steady) pad.shift = [0, 0];
  // manşet el ayasının altında: bilek ön kolun devamı
  sleeve(pad, [624, 1980 + sink], [c[0] - 168, c[1] + 238], 104, 84, 1, P);
  hold(
    pad,
    c,
    1,
    () => {
      dish(pad, [c[0], c[1] - 2]);
      const f: Loc = { o: [c[0], c[1] - 74], a: 0 };
      cup(pad, f);
    },
    P,
  );
  steam(pad, [c[0] - 8, c[1] - 176], 230, o.puff ?? 1);
  pad.shift = body;
  if (o.palm) {
    const { f, elbow, cuff = 86 } = o.palm,
      m = taper(
        [
          [MID - 478 + lean, 1180],
          [MID + elbow[0], elbow[1]],
        ],
        84,
        104,
      );
    pad.shape(m, P.coat, [
      [P.coatHi, limb(12, [-530 + lean, 1200], [elbow[0] - 66, elbow[1] - 60])],
      [P.coatSh, lee(m, 54, 10)],
    ]);
    pad.shift = [0, 0];
    o.under?.(pad);
    pad.shift = body;
    sleeve(pad, elbow, out(f, [0, 134]), 106, cuff, 0, P);
    openHand(pad, f, P);
  }
  return stageFrame(pad);
}
/** `t`: bekleyiş karesi (1 nefes: üst gövde 1 px iner) */
export const stageTimur = (t: 0 | 1 = 0): InkFrame => timurPose({ dip: t, puff: t ? -1 : 1 });
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const TIMUR_FEET: [number, number, number][] = [
  [-28, 0, 19],
  [59, -3, 26],
];
/** taban satırı (tuvalde) */
export const TIMUR_SOLE = rowOf(4492 + LEGS);
