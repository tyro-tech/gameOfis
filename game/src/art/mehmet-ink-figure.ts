import type { Pt } from './cel';
import {
  any,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { INK_H } from './pinar-ink-figure';

/**
 * Ajan Mehmet, mürekkep dili, büyük figür 240×184. Siyah takımlı müdür: jilet gibi ütü, bembeyaz gömlek, dar siyah kravat
 * ve gümüş iğnesi, içeride bile çıkmayan köşeli gözlük (camda tek soğuk yansıma), kulağından yakasına inen kıvrık kablo.
 * İfadesizliği duruştan okunur: dimdik, iki yanı simetrik, ağzı kıpırdamaz, en çok bir kaşı oynar. Siyah takım koyu
 * zeminde omuz ve yaka kenarındaki tek ince açık çizgiyle ayrılır.
 *
 * Mağaza kuralı: yalnız "siyah takımlı ajan" arketipi; yüz (köşeli çene, dümdüz alın çizgisi, yana taranmış saç) kimseye
 * benzetilmez. Kare anahtarları ve sırası bugünkü figürle aynı (`mehmetf_0..7`: bekleyiş, kulaklık, üç kişi dinler,
 * kravat, gözlük, camda parıltı, söz ×2). Ölçüler tuval pikselidir.
 */
const K = 0.1286,
  CX = 104,
  H = INK_H * K;
/** İskelet (px). Test bu sayıları ölçer. */
export const MEHMET_INK_BONES = {
  head: H,
  /** ceket dahil omuz genişliği */
  shoulder: 1.68 * H,
  joint: [58, 149] as Pt,
  upper: 1.3 * H,
  fore: 1.05 * H,
  hand: 0.7 * H,
  palm: 0.32 * H,
};
export const MEHMET_INK_PAL = {
  skin: '#f0c39c',
  skinSh: '#c78d68',
  skinHi: '#fde2c2',
  hair: '#1f212e',
  hairMid: '#3b4165',
  hairHi: '#6f7bab',
  suit: '#262b3a',
  suitSh: '#191c27',
  suitHi: '#46506a',
  /** omuz ve yaka kenarındaki ince soğuk çizgi */
  edge: '#aab6cc',
  shirt: '#fbfcff',
  shirtSh: '#c3cbdc',
  tie: '#1c202e',
  tieHi: '#4c5878',
  pin: '#dbe4f2',
  lens: '#141824',
  lensLo: '#38425e',
  glint: '#e2f0ff',
  wire: '#d3dbe8',
  wireSh: '#8591a8',
  led: '#8fd6ff',
  lip: '#b06a58',
  mouth: '#5a1f24',
} as const;
const P = MEHMET_INK_PAL;
// ---------- araçlar: maskeler tuval pikselinde yazılır
const toPad =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K + CX, (y - 44) * K + 1);
export class SuitPad extends InkPad {
  /**
   * `z`: çizim ölçeği (figür 1, arkadaki kopya 0,78, avatar 0,4); `at` = figürdeki (104, 1) noktasının tuvaldeki yeri.
   * Avatar boyunda çizgi 1 px, titreme yok; ince çizgiler `bold` kadar kalınlaşır.
   */
  constructor(
    w = 240,
    h = 184,
    z = 1,
    at: Pt = [CX, 1],
    readonly bold = 1,
  ) {
    super(w, h, K * z, [MID, 44], at, z < 0.6 ? 1 : 2, z < 0.6 ? 0 : 3);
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
  /** iç çizgi (ek yeri, ağız) */
  cut(r: number, ...p: Pt[]) {
    return this.dab(inLimb(p, r), INK);
  }
}
const poly = (...p: Pt[]) => inPoly(p),
  blob = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  both =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.every((f) => f(x, y));
type Digit = [number, number, number][];
/** düğüm başına kalınlıklı kırık çizgi: parmak uca doğru incelir */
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
/** elin yerel çerçevesi: `o` bilek, `a` radyan, `s` = −1 ayna, `f` parmak boyunca kısalma (izleyiciye uzanan el) */
interface Loc {
  o: Pt;
  a: number;
  s?: 1 | -1;
  f?: number;
}
const loc =
    ({ o, a, s = 1, f = 1 }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        n = Math.sin(a);
      return m((dx * c + dy * n) * s, (dy * c - dx * n) / f);
    },
  out = ({ o, a, s = 1, f = 1 }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * s * Math.cos(a) - y * f * Math.sin(a),
    o[1] + x * s * Math.sin(a) + y * f * Math.cos(a),
  ];
/** yüz ortasına göre ayna: gövde iki yanda birebir aynı */
const mir = (p: Pt[]): Pt[] => p.map(([x, y]): Pt => [2 * CX - x, y]);

// ---------- baş
/** uzun, köşeli yüz: şakaktan çeneye dümdüz iner, çene ucu geniş ve düz */
const FACE = poly(
  [80, 42],
  [78, 54],
  [77.6, 78],
  [78.6, 94],
  [81.4, 103],
  [89, 111.6],
  [96, 115],
  [113, 115],
  [120, 111.6],
  [127.6, 103],
  [130.4, 94],
  [131.4, 78],
  [131, 54],
  [129, 42],
  [105, 36],
);
/** kısa, yana taranmış saç; alın çizgisi cetvel gibi */
const HAIR = poly(
  [76.6, 71],
  [72.6, 68],
  [71, 52],
  [73, 40],
  [79, 31],
  [88, 26.4],
  [102, 24],
  [118, 25],
  [129, 29.4],
  [135.4, 38],
  [138, 51],
  [136.4, 67],
  [132.6, 71],
  [131.4, 55],
  [128.6, 47.6],
  [84, 47.6],
  [79, 53],
);
export interface MehmetLook {
  mouth?: 'flat' | 'talk' | 'talk2';
  /** uzak kaş gözlüğün üstünde bu kadar px havada */
  brow?: number;
  glint?: boolean;
}
/** kulak, yüz, saç, kablo: hatlar hariç (avatar da kullanır) */
export function mehmetHead(pad: SuitPad) {
  const b = pad.bold;
  pad.ink(inOval(132.6, 84, 3.6, 8), P.skinSh);
  pad.ink(inOval(75.6, 84, 4.4, 8.6), P.skin, [[P.skinSh, inOval(77, 85, 2.6, 5.4)]]);
  pad.ink(FACE, P.skin, [
    [P.skinHi, poly([88, 51], [104, 51], [102, 58], [89, 58])],
    [
      P.skinSh,
      any(
        // saçın gölgesi, uzak yanak, çene altı; iki yanda içe çökük yanak
        poly([76, 40], [134, 40], [134, 50], [82, 50], [79, 57], [76, 57]),
        both(lee(FACE, 4.6, 0), (x) => x > 104),
        poly([132, 88], [121, 95], [118, 106], [122, 116], [134, 110]),
        poly([76, 90], [82.6, 96], [85.6, 106], [84, 112], [76, 106]),
        both(FACE, (_, y) => y > 112),
      ),
    ],
  ]);
  pad.ink(HAIR, P.hair, [
    [
      P.hairMid,
      any(
        limb(1.5 * b, [92, 42], [99, 34], [112, 30], [124, 32]),
        limb(1.3 * b, [104, 43], [112, 37], [122, 36], [129, 39]),
        limb(1.2 * b, [75.6, 62], [75, 52], [77.6, 42]),
      ),
    ],
    [P.hairHi, blob([90, 36], [96, 30.4], [106, 28], [114, 28.4], [104, 31], [97, 35])],
    [P.edge, both(lee(HAIR, 2.6 * b, 0), (x, y) => x > 128 && y > 33)],
  ]);
  // ayrık çizgisi
  pad.cut(b > 1 ? 1.2 : 0.8, [88, 46], [86, 38], [87, 31]);
}
/** kulaklık ve yakaya inen halka halka kablo (avatar da kullanır) */
export function earpiece(pad: SuitPad) {
  const b = pad.bold > 1 ? 1.35 : 1,
    path: Pt[] = [
      [75, 91],
      [76.6, 99],
      [81, 107],
      [84.6, 115],
      [86, 124],
      [84.6, 133],
    ];
  pad.ink(limb(1.7 * b, ...path), P.wire, [], 1);
  for (let i = 0; i < path.length - 1; i++)
    for (const t of b > 1 ? [0.5] : [0.15, 0.55, 0.95]) {
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * t,
        y = path[i][1] + (path[i + 1][1] - path[i][1]) * t;
      pad.dab(
        both(
          limb(2 * b, ...path),
          poly([x - 4 * b, y - 0.8 * b], [x + 4 * b, y - 1.8 * b], [x + 4 * b, y], [x - 4 * b, y + b]),
        ),
        P.wireSh,
      );
    }
  pad.ink(inOval(75, 86, 3.8 * b, 4.4 * b), P.suit, [[P.led, inOval(74.4, 85, 1.5 * b, 1.5 * b)]], 1);
}
/** yüz hatları: hepsi şekil, kopyalarda küçülür */
function features(pad: SuitPad, o: MehmetLook) {
  // burun: dümdüz sırt, tek gölge, altta kısa çizgi
  pad.dab(poly([104, 80], [106, 80], [106.4, 94], [103, 94]), P.skinHi);
  pad.dab(poly([107.4, 78], [110, 83], [114, 95], [112, 98.4], [107, 97], [108, 90]), P.skinSh);
  pad.cut(0.9, [102, 97], [105, 99], [110, 99], [113, 96.4]);
  // ağız: cetvelle çizilmiş
  const m = o.mouth ?? 'flat';
  if (m === 'flat') {
    pad.cut(0.9, [96, 105.6], [114, 105.6]);
    pad.dab(poly([99, 108], [111, 108], [109, 110], [101, 110]), P.lip);
  } else {
    const h = m === 'talk' ? 5.4 : 3;
    pad.ink(
      poly([96, 104], [114, 104], [112, 104 + h], [98, 104 + h]),
      P.mouth,
      [[P.shirt, (_, y) => y < 106.4]],
      1,
    );
    pad.dab(poly([100, 107 + h], [110, 107 + h], [109, 108.6 + h], [101, 108.6 + h]), P.lip);
  }
  // kaş: gözlüğün üst çubuğunun hemen üstünde, uzaktaki kalkabilir
  const by = 63 - (o.brow ?? 0);
  pad.dab(poly([82, 63.6], [100, 64.6], [100, 67], [82, 66.4]), INK);
  pad.dab(
    o.brow
      ? poly([110, by + 3], [117, by], [128, by + 1.6], [128, by + 4], [117, by + 3], [110, by + 6])
      : poly([110, 64.6], [128, 63.6], [128, 66.4], [110, 67]),
    INK,
  );
  // gözlük: tek parça düz üst çubuk, köşeli dar camlar, alt yarıda koyu gri, yakın camda tek sert yansıma
  const near = poly([80, 70], [103.6, 70], [102.6, 79.6], [98, 85], [85.6, 85], [81, 79.6]),
    far = poly([109.4, 70], [130.6, 70], [129.8, 79.6], [125.6, 85], [114.6, 85], [110.4, 79.6]);
  for (const g of [near, far]) pad.ink(g, P.lens, [[P.lensLo, (_, y) => y > 79.6]], 1);
  pad.ink(poly([76, 69], [132.6, 69], [132.6, 72], [76, 72]), P.lens, [], 1);
  pad.dab(poly([79, 69], [131, 69], [131, 70], [79, 70]), P.lensLo);
  pad.dab(both(near, poly([90, 72], [95.4, 72], [88.4, 86], [83, 86])), P.glint);
  pad.dab(both(near, poly([97.6, 72], [99.4, 72], [92.4, 86], [90.6, 86])), P.lensLo);
  pad.dab(both(far, poly([120, 72], [122, 72], [115.4, 86], [113.4, 86])), P.lensLo);
  earpiece(pad);
  if (o.glint) {
    // dört kollu tek sert parıltı
    const [gx, gy] = [87, 71];
    pad.dab(
      any(
        poly([gx - 11, gy], [gx, gy - 1.8], [gx + 11, gy], [gx, gy + 1.8]),
        poly([gx, gy - 13], [gx + 1.8, gy], [gx, gy + 13], [gx - 1.8, gy]),
        inOval(gx, gy, 3.6, 3.6),
        limb(0.9, [gx, gy - 9], [gx, gy + 9]),
      ),
      '#ffffff',
    );
  }
}

// ---------- gövde
const JACKET: Pt[] = [
    [87, 127],
    [74, 131.6],
    [56, 134.6],
    [42, 137.6],
    [35, 144],
    [32.6, 158],
    [30, 200],
    [30, 250],
    [104, 250],
    [102, 196],
    [94, 176],
    [87, 154],
  ],
  LAPEL: Pt[] = [
    [88, 122],
    [80, 127],
    [66, 149],
    [75.6, 152],
    [69.6, 158],
    [102.6, 204],
    [102, 192],
    [95, 176],
    [88, 152],
  ];
export function mehmetTorso(pad: SuitPad) {
  const big = pad.bold === 1;
  pad.ink(poly([88, 100], [121, 100], [121, 128], [125, 136], [105, 146], [84, 136], [88, 128]), P.skin, [
    [
      P.skinSh,
      any(
        poly([84, 100], [126, 100], [126, 120], [113, 124], [96, 122], [84, 118]),
        poly([114, 100], [130, 100], [130, 146], [112, 146]),
      ),
    ],
  ]);
  // gömlek, dar siyah kravat, gümüş iğne
  pad.ink(poly([82, 130], [126, 130], [130, 250], [78, 250]), P.shirt, [
    [
      P.shirtSh,
      any(poly([116, 134], [130, 134], [130, 200], [113, 200]), poly([84, 130], [94, 150], [88, 150])),
    ],
  ]);
  pad.ink(poly([100, 144], [108, 144], [111, 190], [104, 204], [97, 190]), P.tie, [
    [P.tieHi, poly([101, 146], [102.8, 146], [101.4, 198], [98.6, 190])],
  ]);
  if (big) pad.dab(poly([98.8, 154.6], [109.2, 154.6], [109.4, 157], [98.6, 157]), P.pin);
  pad.ink(poly([98.4, 135], [109.6, 135], [107.6, 146], [100.4, 146]), P.tie, [
    [P.tieHi, poly([99.4, 136], [103, 136], [102, 145], [101, 145])],
  ]);
  // yakanın iki sivri ucu
  const col: Pt[] = [
    [86, 123],
    [90, 125],
    [103.4, 136],
    [92, 150],
    [83, 135],
  ];
  pad.ink(poly(...col), P.shirt, [[P.shirtSh, poly([84, 122], [90, 122], [96, 131], [88, 128])]]);
  pad.ink(poly(...mir(col)), P.shirt, [[P.shirtSh, poly([113, 136], [128, 122], [128, 140], [114, 152])]]);
  for (const s of [0, 1]) {
    const J = poly(...(s ? mir(JACKET) : JACKET)),
      L = poly(...(s ? mir(LAPEL) : LAPEL)),
      at = (...p: Pt[]) => (s ? mir(p) : p),
      w = big ? 1 : 1.5;
    pad.ink(J, P.suit, [
      [P.suitSh, s ? (x) => x > 158 : poly([26, 176], [50, 162], [54, 250], [26, 250])],
      // ütü çizgisi: kol boyunca ince ışık
      [P.suitHi, limb(w, ...at([45, 152], [42.6, 166], [41, 250]))],
      // omuzda tek ince soğuk çizgi; arka ışık yanında (sağ) biraz kalın
      [
        P.edge,
        both(
          J,
          limb(
            s ? 1.5 * w : 1.1 * w,
            ...at([82, 131.6], [74, 134.4], [56, 137.4], [43.6, 140], [38, 146], [35.6, 158]),
          ),
        ),
      ],
      ...(s ? ([[P.edge, both(lee(J, 2.4, 0), (x, y) => x > 170 && y > 150)]] as [string, Mask][]) : []),
    ]);
    pad.cut(0.9 * w, ...at([55, 154], [57, 168], [57, 250]));
    pad.ink(L, P.suit, [
      ...(s ? ([[P.suitSh, (x, y) => x < 121 - (y - 150) * 0.3]] as [string, Mask][]) : []),
      [
        P.edge,
        both(L, limb(1.1 * w, ...at([81, 128.6], [68.4, 148], [78.4, 151.6], [72.4, 158.4], [102, 200]))),
      ],
    ]);
  }
}

// ---------- kol ve el
/** Ceket kolu: jilet gibi, tek ütü ışığı; ucunda bir parmak beyaz manşet (el çiziminden sonra çağrılır). */
function arm(pad: SuitPad, elbow: Pt, f: Loc, rim = false, ra = 15.4, rb = 11.6) {
  const cuff = loc(f, poly([-8.4, 5], [8.4, 5], [9.4, 14], [-9.4, 14])),
    b = out(f, [0, 12]),
    L = Math.hypot(b[0] - elbow[0], b[1] - elbow[1]),
    ex = (b[0] - elbow[0]) / L,
    ey = (b[1] - elbow[1]) / L,
    along = (x: number, y: number) => (x - elbow[0]) * ex + (y - elbow[1]) * ey,
    side = (x: number, y: number) => (x - elbow[0]) * ey - (y - elbow[1]) * ex,
    r = (t: number) => ra + (rb - ra) * Math.max(0, Math.min(1, t / L)),
    m: Mask = (x, y) => {
      const t = along(x, y);
      return t < 0 ? Math.hypot(x - elbow[0], y - elbow[1]) <= ra : t <= L && Math.abs(side(x, y)) <= r(t);
    },
    up = ey < 0 ? -1 : 1;
  pad.ink(cuff, P.shirt, [[P.shirtSh, loc(f, (x) => x > 4)]]);
  pad.ink(m, P.suit, [
    [P.suitSh, lee(m, 7, 3)],
    [
      P.suitHi,
      (x, y) => {
        const t = along(x, y),
          d = r(t) + side(x, y) * up;
        return d > 6 && d < 8 && t > L * 0.1 && t < L * 0.9;
      },
    ],
    [P.edge, rim ? lee(m, 2) : both(m, (x, y) => !m(x - 1.7, y - 1.7))],
  ]);
}
interface Grip {
  mass: Digit[];
  front: Digit[];
  slits?: Pt[][];
}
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
/** El: bilek (0, 0), parmaklar yukarı (−y), başparmak solda. Boyu 0,7 H, eni 0,32 H. */
const HANDS: Record<'back' | 'point' | 'pinch', Grip> = {
  /** elin sırtı: dört parmak bitişik */
  back: {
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
  point: {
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
  /** başparmak ile işaret parmağı kravatı tutar, öbür üçü bükük */
  pinch: {
    mass: [
      digit(-8.6, [-10.6, -33], [-7, -40]),
      [
        [-9.4, -9, 3.5],
        [-16, -20, 3],
        [-12, -36, 2.4],
      ],
    ],
    front: [curl(-2.4), curl(4), curl(10.2)],
  },
};
function hand(pad: SuitPad, f: Loc, kind: keyof typeof HANDS) {
  const { mass, front, slits = [] } = HANDS[kind],
    tone = (m: Mask): [string, Mask][] => [[P.skinSh, lee(m, 1.6, 1.2)]],
    body = loc(f, any(WRIST, PALM, ...[...mass, ...front].map((d) => taper(...d))));
  pad.ink(body, P.skin, tone(body));
  for (const d of front) {
    const m = loc(f, taper(...d));
    pad.ink(m, P.skin, tone(m), 1);
  }
  const th = front[front.length - 1];
  if (th && kind === 'point')
    pad.dab(loc(f, inOval(th[0][0] + 0.8, th[0][1] + 1.6, 3.4, 3.4)), P.skin, [INK]);
  for (const p of slits) pad.dab(loc(f, limb(0.55, ...p)), INK);
}

// ---------- pozlar
interface Pose extends MehmetLook {
  head?: Pt;
  front?(pad: SuitPad): void;
  /** iki yanda, bir adım geride aynı anda aynı şeyi yapan iki kopya */
  trio?: boolean;
}
function render(o: Pose, z = 1, at: Pt = [CX, 1]): InkFrame {
  const pad = new SuitPad(240, 184, z, at);
  mehmetTorso(pad);
  pad.shift = [(o.head?.[0] ?? 0) * z, (o.head?.[1] ?? 0) * z];
  mehmetHead(pad);
  features(pad, o);
  pad.shift = [0, 0];
  o.front?.(pad);
  return pad.frame(1, [2, 2]);
}
/** kopya: çizim altı düz soğuk maviye iner, kontur mürekkep kalır (saha kareleri de kullanır) */
export const COPY_BLUE = ['#1d2747', '#2c3a68', '#475a99', '#6d82c6', '#96aaea', '#cbd8ff'];
export function photocopy(f: InkFrame, ramp: string[], ink: string = INK): InkFrame {
  const rgb = [...ramp, ink].map((c) => [1, 3, 5].map((q) => parseInt(c.slice(q, q + 2), 16)));
  return {
    ...f,
    pixels() {
      // kopyası alınır: kaynak karenin pikselleri değişmesin
      const d = f.pixels().slice();
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        if (d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c) {
          d.set(rgb[6], i);
          continue;
        }
        const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d.set(rgb[v < 36 ? 0 : v < 60 ? 1 : v < 110 ? 2 : v < 172 ? 3 : v < 226 ? 4 : 5], i);
      }
      return d;
    },
  };
}
/** katmanlar sırayla üst üste, ilki en arkada; `dx` px kaydırır */
export function stack(layers: { f: InkFrame; dx?: number }[]): InkFrame {
  const { w, h } = layers[0].f;
  return {
    ...layers[0].f,
    pixels() {
      const o = new Uint8ClampedArray(w * h * 4);
      for (const { f, dx = 0 } of layers) {
        const s = f.pixels();
        for (let y = 0; y < h; y++)
          for (let x = Math.max(0, dx); x < Math.min(w, w + dx); x++) {
            const i = (y * w + x - dx) * 4;
            if (s[i + 3]) o.set(s.subarray(i, i + 4), (y * w + x) * 4);
          }
      }
      return o;
    },
  };
}
export function mehmetPose(o: Pose): InkFrame {
  const me = render(o);
  if (!o.trio) return me;
  const back = (x: number) => ({ f: photocopy(render({ ...o, brow: 0 }, 0.78, [x, 1]), COPY_BLUE) });
  return stack([back(65), back(148), { f: me }]);
}

/** eller önde bağlı: yakın el üstte, dirsekler gövdeye yapışık */
const clasped = (pad: SuitPad) => {
  const far: Loc = { o: [135, 181], a: -1.3, s: -1, f: 0.82 },
    near: Loc = { o: [75, 182], a: 1.3, f: 0.82 };
  hand(pad, far, 'back');
  arm(pad, [166, 222], far, true);
  hand(pad, near, 'back');
  arm(pad, [42, 222], near);
};
/** kravatın düğümünü iki parmakla tutar */
const knot = (pad: SuitPad) => {
  const f: Loc = { o: [137, 170], a: -0.62 };
  hand(pad, f, 'pinch');
  arm(pad, [168, 222], f, true);
};
const POSES: Pose[] = [
  // 0 bekleyiş: dimdik, eller önde
  { front: clasped },
  // 1 parmağı kulaklıkta, dinliyor
  {
    front(pad) {
      const f: Loc = { o: [39, 134], a: 0.5, s: -1 };
      hand(pad, f, 'point');
      arm(pad, [28, 200], f);
    },
  },
  // 2 kopyaları gelmiş: üçü kıpırdamadan dinler
  { trio: true, front: clasped },
  // 3 üçü aynı anda kravatını düzeltir: bir el düğümde, öteki kravatı aşağı çeker
  {
    trio: true,
    front(pad) {
      const f: Loc = { o: [70, 189], a: 0.98, s: -1 };
      hand(pad, f, 'pinch');
      arm(pad, [42, 224], f);
      knot(pad);
    },
  },
  // 4 üçü aynı anda gözlüğünü tek parmakla iter
  {
    trio: true,
    front(pad) {
      const f: Loc = { o: [160, 118], a: -0.5 };
      hand(pad, f, 'point');
      arm(pad, [168, 190], f, true);
    },
  },
  // 5 eller yeniden önde; camda parıltı, tek kaş havada
  { trio: true, front: clasped, glint: true, brow: 5 },
  // 6–7 söz: eli kravatında, sesi hiç yükselmez
  { mouth: 'talk', brow: 5, front: knot },
  { mouth: 'talk2', head: [0, 1], front: knot },
];
/** Bugünkü `MEHMET_FIGURE_FRAMES` ile aynı sıra ve anahtarlar. */
export const MEHMET_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  POSES.map((o, i) => [`mehmetf_${i}`, () => mehmetPose(o)]),
);
/** yüz ortası (tuval pikseli) */
export const MEHMET_INK_FACE: Pt[] = POSES.map((o): Pt => [CX + (o.head?.[0] ?? 0), 78 + (o.head?.[1] ?? 0)]);
