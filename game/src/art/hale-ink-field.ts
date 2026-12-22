import type { Pt } from './cel';
import { INK, InkPad, inLimb, inPoly, lee, type InkFrame } from './pinar-ink';
import { HALE_PAL as P } from './hale-ink-figure';

/**
 * Neyse Hale'nin saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle
 * aynı). Baş, gövde, kupa ve ayakkabı bu boyda elle yerleşen piksel haritaları; kollar ve bacaklar iskeletten (iki yan
 * aynı boy ve kalınlık). Omuz dar, bel belli, hırka dize iner; saç ucu ve etek gövdeyi geriden izler.
 */
const PANTS = '#3f3b52',
  PANTS_SH = '#2a2738',
  /** kol ile hırka arasındaki kıvrım: siyah değil, örgünün koyusu */
  FOLD = '#664c93';
/** harf → renk */
const K: Record<string, string> = {
  k: INK,
  h: P.hair,
  H: P.hairHi,
  m: P.hairMid,
  q: P.hairLo,
  p: P.rim,
  // kulaklık
  Y: P.can,
  y: P.canSh,
  Z: P.canHi,
  V: P.led,
  // yüz
  s: P.skin,
  S: P.skinSh,
  v: '#d3a0a4',
  b: '#8f6424',
  w: '#fffaf0',
  C: '#17706d',
  c: '#49cbbb',
  r: '#b8505f',
  D: '#5a1a28',
  // giysi
  n: P.neck,
  N: P.neckSh,
  t: P.knitHi,
  a: P.knit,
  A: P.knitSh,
  e: '#ffffff',
  E: '#bdb8cd',
  // kupa
  '0': P.mug,
  '1': P.mugSh,
  '3': P.coffee,
  '4': P.film,
  '5': P.band,
  // rozet
  G: P.sign,
  g: P.signSh,
  R: P.slash,
};

/** baş 15×15: bant tepede, iki yanda ışıklı hazne, ortadan ayrık saç; göz ağır kapaklı, ağız üç piksel */
const HEAD = [
    '....ZZYYYpp....',
    '..ZYYhhmhhYpp..',
    '.ZYhHHhmhhhmYp.',
    '.YhHHhhmhhhhmp.',
    '.YhHhhssshhhhY.',
    'YYhhsssssssmhYY',
    'YZYsbbbsbbbsYYp',
    'YVYsvvvsvvvSYVp',
    'YVYkkkkskkkkYVp',
    'YVYswCcswCcSYVp',
    'YYYssssSssssYYp',
    '.YhssssssssSYY.',
    '.hhhssrrrssShh.',
    '.hHhmssssssmhp.',
    '.hHhmnnnNNmmhp.',
  ],
  SHUT = { 8: 'YVYsvvvsvvvSYVp', 9: 'YVYkkkkskkkkYVp' },
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    calm: SHUT,
    /** iris yukarı kaçar, altı bembeyaz */
    roll: {
      5: 'YYhhbbbsbbbmhYY',
      6: 'YZYsvvvsvvvSYYp',
      7: 'YVYkkkkskkkkYVp',
      8: 'YVYswCcswCcSYVp',
      9: 'YVYswwwswwwSYVp',
      12: '.hhhssrrssrShh.',
    },
    /** yüzünün güldüğü tek an */
    smile: { ...SHUT, 11: '.YhssrsssrsSYY.', 12: '.hhhssrrrssShh.' },
    /** sıkılmış göz, düz kaş: kızgın değil, bıkkın */
    wince: {
      6: 'YZYsbbbsbbbsYYp',
      7: 'YVYsssssssssYVp',
      8: 'YVYkkssssskkYVp',
      9: 'YVYsskkskkssYVp',
      10: 'YYYkksssSskkYYp',
      12: '.hhhssrrrssShh.',
      13: '.hHhmsDDDsmmhp.',
    },
  },
  /** gövde 13×11: dar omuz, belde 9; önü açık hırka, altta iki etek ucu */
  TORSO = [
    '...tnnnNNa...',
    '.taannnNNaaA.',
    'ttaatnnNtaaAA',
    'ttaatnnNtaaAA',
    '.taatnnNtaaA.',
    '..aatnnNtaA..',
    '..aatnnNtaA..',
    '.taatnnNtaaA.',
    '.taatNNNtaaA.',
  ],
  SHOES = ['.eeE..', 'eeeeEE', 'EEEEEE'],
  /** kupa (7×7, bugünkü setle aynı boy): kulp solda, tek mor çizgi */
  MUG = ['.000000', '.034330', '0000001', '0.55551', '0000011', '.000011', '..1111.'],
  /** çizili hoparlör: sessize alındı (yazı yok) */
  MUTED = [
    '.GGGGGGGGGGG.',
    'GGGGGwGGGGRGg',
    'GGGGwwGGGRGGg',
    'GGwwwwGGRGwGg',
    'GGwwwwGRGGGwg',
    'GGwwwwRGGGGwg',
    'GGwwwRGGGGwGg',
    'GGGGRwGGGGGGg',
    'GGGRGwGGGGGgg',
    '.ggggggggggg.',
  ],
  /** ayağa asılan küçük levha */
  HANGER = ['..k..k..', 'GGGGGGGg', 'GGGwGGRg', 'GwwwGRGg', 'GwwwRGGg', 'GwwRGwGg', 'GGRwGGGg', 'gggggggg'];

/** Harita, çevresine 1 px mürekkeple basılır (altındaki parçadan ayrılır). */
function part(pad: InkPad, x: number, y: number, map: string[]) {
  x = Math.round(x);
  y = Math.round(y);
  map.forEach((r, v) =>
    [...r].forEach((q, u) => {
      if (!K[q]) return;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!K[map[v + b]?.[u + a]]) pad.px(INK, x + u + a, y + v + b);
    }),
  );
  pad.stamp(x, y, map, K);
}
/** omuzdan ele iki parça kol; ucunda açık manşet, 2×2 el; `hand`: cepte (yok), açık, tek parmak */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far: boolean, hand: 'none' | 'open' | 'point') {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]];
  pad.spot(inLimb([s, e, h], 2.6), FOLD);
  pad.shape(
    inLimb([s, e, h], 1.6),
    far ? P.knitSh : P.knit,
    [[far ? P.knit : P.knitHi, inLimb([[s[0] - 0.6, s[1] - 0.3], [e[0] - 0.6, e[1] - 0.3], h], 0.6)]],
    0,
  );
  if (hand === 'none') return;
  const L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
    d: Pt = [(h[0] - e[0]) / L, (h[1] - e[1]) / L];
  pad.shape(inLimb([h, [h[0] + d[0] * 0.8, h[1] + d[1] * 0.8]], 1.4), P.knitHi, [], 0);
  const x = Math.floor(h[0] + d[0] * 2.4 - 0.5),
    y = Math.floor(h[1] + d[1] * 2.4 - 0.5);
  if (hand === 'point') part(pad, x - 1, y - 1, ['s..', '.ss', '.sS']);
  else part(pad, x, y, ['ss', 'sS']);
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2],
    m = inLimb([hip, k, foot], 1.6);
  pad.shape(m, far ? PANTS_SH : PANTS, far ? [] : [[PANTS_SH, lee(m, 1)]]);
  part(pad, foot[0] - 2.4, foot[1], SHOES);
}
/** Omuzdan göğse inen iki düz tutam; uçlar `sway` kadar geride kalır, `lift` kadar havalanır. */
function locks(pad: InkPad, x: number, y: number, [sway, lift]: Pt, under = false) {
  const n = 9;
  for (const [u, map] of [
    [1, 'hHm'],
    [11, 'mhp'],
  ] as const)
    for (let i = 0; i < n; i++) {
      const X = Math.round(x + u + (sway * i * i) / (n * n)),
        Y = Math.round(y + i * (1 - lift / n));
      for (const a of [-1, 3]) pad.px(INK, X + a, Y);
      if (i === n - 1) for (const a of [0, 1, 2]) pad.px(INK, X + a, Y + 1);
      if (!under) pad.stamp(X, Y, [map], K);
    }
}

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  /** kulaklık ışığı söndü */
  off?: boolean;
  feet?: [Pt, Pt];
  knee?: [number, number];
  /** saç ucu ve etek gövdeyi geriden izler */
  hair?: Pt;
  hem?: Pt;
  /** kupayı tutan el (tuvalde) */
  near?: Pt;
  nearBend?: Pt;
  mug?: boolean;
  /** boş el; verilmezse cepte */
  far?: Pt;
  farBend?: Pt;
  point?: boolean;
  over?(pad: InkPad): void;
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = o.body ?? [0, 0],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [29.4, 43],
      [35, 43],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    [ex, ey] = o.hem ?? [0, 0],
    near = o.near ?? [24.6 + bx, 35 + by],
    cross = fl[0] > fr[0];
  // eteğin arkası: bacakların gerisinde dize iner
  pad.shape(
    inPoly([
      [26.4 + bx, 32 + by],
      [36.6 + bx, 32 + by],
      [37.6 + bx + ex, 40.4 + by + ey],
      [25.4 + bx + ex, 40.4 + by + ey],
    ]),
    P.knitSh,
  );
  leg(pad, [(cross ? 32.2 : 33.4) + bx, 34 + by], fr, kr, true);
  leg(pad, [(cross ? 30.8 : 29.6) + bx, 34 + by], fl, kl, false);
  // önü açık iki etek ucu
  for (const s of [-1, 1]) {
    const c = 31.5 + bx,
      m = inPoly([
        [c + s * 2.6, 31 + by],
        [c + s * 5.4, 31 + by],
        [c + s * 6.4 + ex, 39.6 + by + ey],
        [c + s * 3.6 + ex, 39.6 + by + ey],
      ]);
    pad.shape(m, P.knit, s < 0 ? [[P.knitHi, lee(m, -1.2)]] : [[P.knitSh, lee(m, 1.2)]]);
  }
  part(pad, 25 + bx, 25 + by, TORSO);
  // etek ile bel tek kumaş
  for (const x of [26, 27, 28, 34, 35, 36]) pad.px(x < 30 ? P.knit : P.knitSh, x + bx, 34 + by);
  const f = FACES[o.face ?? 'rest'],
    farArm = () =>
      arm(
        pad,
        [37 + bx, 28 + by],
        o.far ?? [38 + bx, 34.4 + by],
        o.farBend ?? (o.far ? [1.6, 1.4] : [1.2, 0]),
        true,
        o.far ? (o.point ? 'point' : 'open') : 'none',
      );
  if (!o.point) farArm();
  locks(pad, 24 + hx, 24 + hy, o.hair ?? [0, 0]);
  part(
    pad,
    24 + hx,
    10 + hy,
    HEAD.map((r, i) => (o.off ? (f[i] ?? r).replace(/V/g, 'Z') : (f[i] ?? r))),
  );
  // tutam başın devamı: aradaki çizgi silinir
  for (const [u, q] of [
    [1, 'h'],
    [2, 'H'],
    [3, 'm'],
    [11, 'm'],
    [12, 'h'],
    [13, 'p'],
  ] as const)
    pad.px(K[q], 24 + Math.round(hx) + u, 25 + Math.round(hy));
  if (o.point) farArm();
  arm(pad, [26 + bx, 28 + by], near, o.nearBend ?? [-0.9, 0], false, 'open');
  if (o.mug !== false) {
    const x = Math.round(near[0]) - 8,
      y = Math.round(near[1]) - 2;
    part(pad, x, y, MUG);
    // parmaklar kupanın önünde
    pad.stamp(x + 5, y + 3, ['ss', 'sS'], K);
    for (const v of [2, 5]) pad.px(INK, x + 5, y + v).px(INK, x + 6, y + v);
    for (const v of [3, 4]) pad.px(INK, x + 4, y + v);
  }
  o.over?.(pad);
  return pad;
}
/** dış kontur 1 px (kendi mürekkebi varsa ikinci kat binmez), mürekkep gölge yalnız altta */
const still = (pad: InkPad) => {
  const { w, d } = pad,
    add = d.flatMap((c, i) =>
      c
        ? []
        : [
              [i - 1, i % w],
              [i + 1, (i + 1) % w],
              [i - w, 1],
              [i + w, 1],
            ].some(([j, ok]) => ok && d[j] && d[j] !== INK)
          ? [i]
          : [],
    );
  for (const i of add) d[i] = INK;
  return pad.frame(0, [0, 1]);
};

// ---------- bekleyiş ve yürüyüş
/** ağırlık arkada, kupa aşağıda, boş el cepte; nefes alır, o kadar */
const IDLE: Pose[] = [
  {},
  { hair: [-0.6, 0] },
  { body: [0, 1], near: [24.6, 35.4], hair: [-1, 1], face: 'calm' },
  { body: [0, 1], near: [24.6, 35], hair: [-0.4, 0.6] },
];
const STEP: [number, number, number][] = [
    [4.4, 0, 0.6],
    [2, 0, 0.8],
    [-1.4, 0, 0],
    [-4, 0, 0.5],
    [-3.2, -1.6, 1.4],
    [2.6, -1.8, 1.6],
  ],
  BOB = [1, 0, 0, 1, 0, 0];
/** ayak sürür (az kalkar); etek ve saç arkadan gelir, kupa sarkaç gibi */
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6],
    y = BOB[i],
    // ayaklar yan yana geçerken ayrılmazsa ikisi tek ayak okunur
    gap = [0, 1.2, 0, 0, 0, 2.2][i];
  return {
    body: [0, y],
    feet: [
      [31.2 + a[0] + gap, 43 + a[1]],
      [32.6 + b[0] - gap, 43 + b[1]],
    ],
    knee: [a[2], b[2]],
    near: [24.4 - a[0] * 0.35, 35.2 + (i % 3 === 1 ? 0.6 : 0)],
    hair: [[-1.6, -2.4, -2][i % 3], [0, 1, 0.4][i % 3]],
    hem: [[-1.8, -1.4, -1][i % 3], [-0.6, 0, 0][i % 3]],
  };
};

// ---------- Sessize Al: göz devirir, tek parmakla kulaklığa dokunur, dalga saçı ve eteği savurur
const ATTACK: Pose[] = [
  { face: 'roll', far: [43, 29.6], farBend: [0.4, 2] },
  { body: [-1, 0], face: 'roll', far: [45.4, 24.6], farBend: [0.4, 2.8], point: true, hair: [0.6, 0] },
  { body: [0, 1], face: 'calm', far: [43, 23.4], farBend: [3, 2.6], point: true, hair: [-1, 0] },
  {
    face: 'smile',
    far: [43, 22.4],
    farBend: [3, 2.6],
    point: true,
    hair: [-5, 3],
    hem: [-3, -2],
    over: (pad) => part(pad, 48, 4, MUTED),
  },
  {
    face: 'smile',
    far: [44.6, 28],
    farBend: [0.8, 2],
    hair: [-2.4, 1],
    hem: [-1.6, -0.6],
    over: (pad) => part(pad, 48, 3, MUTED),
  },
  { far: [40.4, 32], farBend: [1.2, 0.6], hair: [0.6, 0] },
];

// ---------- vurulma: kahve kupadan sıçrar; kızgın değil, bıkkın
const drop = (pad: InkPad, x: number, y: number) => part(pad, x, y, ['43', '33']);
const recoil = (k: number, o: Partial<Pose> = {}): Pose => ({
  body: [-k, k > 1 ? 0 : 1],
  head: [k > 1 ? -1 : 0, 0],
  face: k > 1 ? 'wince' : 'roll',
  feet: [
    [29.4 - k * 0.8, 43],
    [35.4, k > 1 ? 42 : 43],
  ],
  near: [23.8 - k * 1.4, 34.4 - k * 0.8],
  far: [40 + k * 0.6, 31.4 - k],
  farBend: [0.8, 1.2],
  hair: [k * 1.4, k * 0.5],
  hem: [k * 0.8, -k * 0.4],
  ...o,
});
const HIT: Pose[] = [
  recoil(2),
  recoil(2, {
    over(pad) {
      drop(pad, 9, 24);
      drop(pad, 15, 20);
    },
  }),
  recoil(1),
];

// ---------- yığılma: direnmez; geriye bırakır kendini, hırkayı çeker, levhayı ayağına asar, kupa yanında dimdik
function lying(o: {
  face: string;
  y?: number;
  knee?: number;
  hair?: number;
  /** hırka çenesine kadar çekilmiş */
  cosy?: boolean;
  over?(pad: InkPad): void;
}): InkFrame {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    G = 45 - (o.y ?? 0),
    k = o.knee ?? 0,
    h = o.hair ?? 0,
    toe = ['eE.', 'eeE', 'eeE', 'eeE', 'EEE'];
  // yere yayılan düz saç
  const mane = inPoly([
    [16, G - 7],
    [9, G - 5],
    [3 - h, G - 2.6 - h],
    [2.4 - h, G + 0.6 - h * 0.6],
    [16, G + 0.6],
    [27, G + 0.6],
    [27, G - 4],
  ]);
  pad.shape(mane, P.hair, [
    [P.hairMid, (_, y) => y > G - 1],
    [
      P.hairHi,
      inLimb(
        [
          [6 - h, G - 2.4 - h * 0.6],
          [14, G - 4],
        ],
        0.6,
      ),
    ],
  ]);
  for (const [far, dy] of [
    [true, -1.4],
    [false, 0],
  ] as const) {
    const m = inLimb(
      [
        [40, G - 1.8 + dy],
        [46.6, G - 2.6 + dy - k],
        [53, G - 1.2 + dy],
      ],
      1.6,
    );
    pad.shape(m, far ? PANTS_SH : PANTS, far ? [] : [[PANTS_SH, lee(m, 0.4, 1)]]);
    part(pad, far ? 55 : 53, G - 4 + Math.round(dy), toe);
  }
  if (o.cosy) {
    const m = inPoly([
      [25, G - 8],
      [30, G - 9],
      [37, G - 7.4],
      [44, G - 6],
      [46, G - 3],
      [46, G + 0.6],
      [25, G + 0.6],
    ]);
    pad.shape(m, P.knit, [
      [P.knitSh, (x, y) => y > G - 1.4 || x > 44],
      [
        P.knitHi,
        inPoly([
          [27, G - 7],
          [31, G - 8],
          [37, G - 6.4],
          [36, G - 5],
          [30, G - 5.6],
        ]),
      ],
      [
        FOLD,
        inLimb(
          [
            [31, G - 2],
            [35, G - 4],
            [40, G - 3.4],
          ],
          0.5,
        ),
      ],
    ]);
  } else {
    pad.shape(
      inPoly([
        [24, G - 7],
        [29, G - 8.4],
        [35, G - 7],
        [41, G - 5],
        [41.6, G + 0.6],
        [24, G + 0.6],
      ]),
      P.neck,
      [[P.neckHi, (x, y) => y < G - 6 && x < 35]],
    );
    const m = inPoly([
      [24, G - 4.6],
      [32, G - 5],
      [41, G - 3.6],
      [46, G - 1.4],
      [46, G + 0.6],
      [24, G + 0.6],
    ]);
    pad.shape(m, P.knit, [[P.knitSh, (_, y) => y > G - 1.2]]);
  }
  // baş: dik harita sola yatar, ışık sönük
  const f = FACES[o.face],
    H = HEAD.slice(0, 14).map((r, i) => (f[i] ?? r).replace(/V/g, 'Z'));
  part(
    pad,
    11,
    G - 14,
    Array.from({ length: 15 }, (_, y) => H.map((r) => r[14 - y]).join('')),
  );
  if (!o.cosy) arm(pad, [28, G - 3.4], [35, G - 4], [0, 1.6], false, 'open');
  o.over?.(pad);
  return still(pad);
}
const mugAt = (x: number, y: number) => (pad: InkPad) => part(pad, x, y, MUG);
const DEATH: (() => InkFrame)[] = [
  () => still(draw({ ...recoil(1), off: true })),
  () =>
    still(
      draw({
        body: [-4, 1],
        head: [-2, 0],
        face: 'calm',
        off: true,
        near: [19, 34],
        far: [37, 30],
        farBend: [0.8, 1.2],
        feet: [
          [29.4, 43],
          [35.6, 42],
        ],
        knee: [1, 1.6],
        hair: [3, 1],
        hem: [2, 0],
      }),
    ),
  () =>
    still(
      draw({
        body: [-8, 6],
        head: [-3, 1],
        face: 'calm',
        off: true,
        mug: false,
        near: [13.6, 36],
        far: [33.4, 33],
        farBend: [0.8, 1],
        feet: [
          [33, 43],
          [39.5, 41.6],
        ],
        knee: [1, 1.4],
        hair: [3, 3],
        hem: [4, -3],
        over: mugAt(42, 12),
      }),
    ),
  () => lying({ face: 'calm', y: 2, knee: 3, hair: -1, over: mugAt(43, 18) }),
  () =>
    lying({
      face: 'calm',
      knee: 1,
      over(pad) {
        mugAt(42, 38)(pad);
        drop(pad, 40, 30);
        drop(pad, 51, 31);
      },
    }),
  () => lying({ face: 'calm', cosy: true, knee: 0.6, over: mugAt(42, 38) }),
  () =>
    lying({
      face: 'smile',
      cosy: true,
      knee: 0.6,
      over(pad) {
        mugAt(42, 38)(pad);
        part(pad, 52, 32, HANGER);
      },
    }),
];
/** vurulmanın ilk karesi: düz açık siluet */
const flash = (f: InkFrame): InkFrame => ({
  ...f,
  pixels() {
    const d = f.pixels();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) d.set([255, 250, 240], i);
    return d;
  },
});
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`hale_${a}_${i}`, f]);
/** Bugünkü `HALE_FRAMES` ile aynı 26 anahtar. */
export const HALE_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named(
    'idle',
    IDLE.map((o) => () => still(draw(o))),
  ),
  ...named(
    'walk',
    STEP.map((_, i) => () => still(draw(walk(i)))),
  ),
  ...named(
    'attack',
    ATTACK.map((o) => () => still(draw(o))),
  ),
  ...named(
    'hit',
    HIT.map((o, i) => () => (i ? still(draw(o)) : flash(still(draw(o))))),
  ),
  ...named('death', DEATH),
]);
