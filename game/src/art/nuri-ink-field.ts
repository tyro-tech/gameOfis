import type { Pt } from './cel';
import { INK, InkPad, inLimb, lee, type InkFrame } from './pinar-ink';
import { NURI_INK_PAL as P } from './nuri-ink-figure';

/**
 * Don Juan Nuri'nin saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46). 26 kare, adlar ve
 * sırası bugünküyle aynı. Baş, gövde, ayakkabı ve gonca elle piksel haritası; kol ve bacaklar iskeletten, iki yanda aynı
 * boy. Bu boyda onu üç işaret taşır: tepesinde tek parıltı olan kel baş, uçları kıvrık bıyık, havadaki kırmızı gül.
 */
const PANTS = '#f3ecd9',
  PANTS_SH = '#c2b494',
  K: Record<string, string> = {
    k: INK,
    s: P.skin,
    S: P.skinSh,
    H: P.skinHi,
    O: P.shine,
    p: P.rimSkin,
    v: P.lid,
    b: P.stache,
    M: P.stache,
    l: INK,
    w: P.white,
    E: '#23110d',
    u: '#8a4a3c',
    x: P.mouth,
    e: P.pink,
    D: P.pinkSh,
    f: P.pinkHi,
    a: P.rim,
    L: P.collar,
    J: P.collarSh,
    g: P.gold,
    G: P.goldHi,
    c: PANTS,
    C: PANTS_SH,
    z: '#8f5530',
    y: '#d39a66',
    Z: '#4a2814',
    r: P.rose,
    R: P.roseSh,
    o: P.roseHi,
  };

const HEAD = [
    '....HHHssss....',
    '..sHHOOHssssS..',
    '.sHOOHsssssssS.',
    '.sHOHssssssssp.',
    '.sHssssssbbbsp.',
    '.ssbbbsssssssp.',
    '.ssvvvsssvvvsS.',
    'SsslllssslllsS.',
    'SsswwEssswwEsS.',
    '.ssssssHSssssS.',
    '..sMsssHSsSMS..',
    '..sMMMMsMMMMS..',
    '..sssSuuuuSS...',
    '...ssssssssS...',
    '....ssssssS....',
    '....SSSSSSS....',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali (göz ve ağız ayrı seçilir) */
  FACES: Record<string, Record<number, string>> = {
    shut: { 7: 'SssvvvsssvvvsS.', 8: 'SsslllssslllsS.' },
    joy: { 7: 'SsslllssslllsS.', 8: 'SslssslslssslS.' },
    peek: { 7: 'SssvvvssslllsS.', 8: 'SssllllsswwEsS.' },
    keen: { 4: '.sHssssssssssp.', 5: '.ssbbbsssbbbsp.' },
    wide: {
      3: '.sHObbbssbbbsp.',
      4: '.sHssssssssssp.',
      5: '.ssssssssssssp.',
      6: '.sslllssslllsS.',
      7: 'SsswEwssswEwsS.',
      8: 'SsswwwssswwwsS.',
    },
    grin: { 12: '..sslwwwwlSS...', 13: '...sslwwlsSS...' },
    shout: { 12: '..ssslxxlsSS...', 13: '...sslxxlsSS...' },
    flat: { 12: '..ssssSuuSSS...' },
  },
  /** açık yaka, zincir, yeni ütülü pembe gömlek, kahve kemer */
  TORSO = [
    '..eLLsssSJJea..',
    '.eeLLgsSgJJeDa.',
    '.fefLLgggJeeDa.',
    '.feeeLsGSJeeDa.',
    '.feeeeLSJeeDDa.',
    '..eeeeeDeeeDD..',
    '..eeeeeDeeeDD..',
    '..zzzzzgzzzZZ..',
  ],
  /** kahve loafer */
  FOOT = ['.cC..', '.zyZ.', 'zyzzZ', 'ZZZZZ'],
  HAND = ['sS', 'sS'],
  /** açık el */
  PALM = ['sss', 'ssS', '.S.'],
  BLOOM = ['.oorr.', 'orRRrr', 'rRrrRr', 'rrRRrR', '.rrRR.'],
  PETAL = [
    ['.or', 'rrR'],
    ['or.', '.rR'],
  ];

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
/** omuzdan ele kol: ucunda bir piksel açık manşet, küçük el */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far: boolean, open = false) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]],
    L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
    c: Pt = [h[0] - ((h[0] - e[0]) / L) * 2.2, h[1] - ((h[1] - e[1]) / L) * 2.2];
  pad.spot(inLimb([s, e, h], 2.5), INK);
  const m = inLimb([s, e, c], 1.6);
  pad.shape(
    m,
    P.pink,
    far
      ? [
          [P.pinkSh, lee(m, 1, 0.6)],
          [P.rim, (x, y) => x > Math.max(s[0], e[0], c[0]) + 0.8 && m(x, y)],
        ]
      : [
          [P.pinkSh, lee(m, 0.8, 1.2)],
          [P.pinkHi, inLimb([[s[0] - 0.6, s[1] - 0.4], [e[0] - 0.6, e[1] - 0.4], c], 0.55)],
        ],
    0,
  );
  pad.shape((x, y) => Math.max(Math.abs(x - c[0]), Math.abs(y - c[1])) < 1, P.collar, [], 0);
  if (open) part(pad, h[0] - 1.5, h[1] - 1.5, PALM);
  else part(pad, h[0] - 1, h[1] - 1, HAND);
}
/** krem pantolon */
function leg(pad: InkPad, hip: Pt, foot: Pt, [kx, ky]: Pt, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + kx, (hip[1] + foot[1]) / 2 + ky],
    m = inLimb([hip, k, foot], 1.8);
  pad.shape(m, far ? PANTS_SH : PANTS, far ? [[PANTS, inLimb([hip, k], 0.6)]] : [[PANTS_SH, lee(m, 1.1)]]);
  part(pad, foot[0] - 2, foot[1], FOOT);
}
/** gül: gonca ortası `at`, sapın ucu `end`; tek yaprak */
function rose(pad: InkPad, at: Pt, end: Pt) {
  const m: Pt = [(at[0] + end[0]) / 2, (at[1] + end[1]) / 2 + 0.6];
  pad.shape(inLimb([at, end], 0.55), P.stem);
  pad.shape(inLimb([m, [m[0] + 2, m[1] - 1]], 0.7), P.stemSh);
  pad.spot(inLimb([at, end], 0.55), P.stem);
  part(pad, at[0] - 3, at[1] - 2.5, BLOOM);
}
const petals = (pad: InkPad, ...p: Pt[]) => p.forEach(([x, y], i) => part(pad, x, y, PETAL[i % 2]));
/** gülün izi: konturlu ince kavis */
const swoosh = (pad: InkPad, a: Pt, b: Pt, h: number) => {
  const q = (t: number): Pt => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * h,
  ];
  pad.shape(inLimb([0, 0.25, 0.5, 0.75, 1].map(q), 0.75), P.collar, [
    [P.white, (x) => x > (a[0] + b[0]) / 2],
  ]);
};

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string[];
  /** ayak bilekleri (taban y = 45 için 42) ve dizin yer değiştirmesi */
  feet?: [Pt, Pt];
  knee?: [Pt, Pt];
  /** yakın el; yoksa belde */
  left?: Pt;
  leftBend?: Pt;
  leftOpen?: boolean;
  /** yakın el başın önünden geçer (alnına giden el) */
  leftTop?: boolean;
  right?: Pt;
  bend?: Pt;
  rightOpen?: boolean;
  /** uzak kol başın önünde */
  top?: boolean;
  /** elindeki gül: goncanın yeri */
  rose?: Pt;
  over?(pad: InkPad): void;
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28, 42],
      [34.5, 42],
    ],
    [kl, kr] = o.knee ?? [
      [0, 0],
      [0, 0],
    ],
    left = o.left ?? [27.4 + bx, 36.2 + by],
    right = o.right ?? [42 + bx, 31.4 + by],
    farArm = () => {
      const s: Pt = [36.4 + bx, 29.8 + by];
      if (o.rose) {
        const [x, y] = o.rose,
          L = Math.hypot(right[0] - x, right[1] - y) || 1;
        rose(pad, o.rose, [right[0] + ((right[0] - x) / L) * 2.4, right[1] + ((right[1] - y) / L) * 2.4]);
      }
      arm(pad, s, right, o.bend ?? [0.6, 2.8], true, o.rightOpen);
    },
    nearArm = () =>
      arm(
        pad,
        [26 + bx, 29.8 + by],
        left,
        o.leftBend ?? (o.left ? [-0.5, 0.4] : [-4.6, 0]),
        false,
        o.leftOpen,
      );
  leg(pad, [33 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false);
  part(pad, 24 + bx, 27 + by, TORSO);
  if (!o.top) farArm();
  if (!o.leftTop) nearArm();
  const f = Object.assign({}, ...(o.face ?? []).map((n) => FACES[n])) as Record<number, string>;
  part(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => f[i] ?? r),
  );
  if (o.top) farArm();
  if (o.leftTop) nearArm();
  o.over?.(pad);
  return pad;
}
/** dış kontur 1 px (parçaların kendi mürekkebi varsa ikinci kat binmez), mürekkep gölge yalnız altta */
const still = (pad: InkPad): InkFrame => {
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
const make = (o: Pose) => still(draw(o));

// ---------- bekleyiş ve yürüyüş
/** el belde, göğüs önde, gül parmakta salınır; üçüncü karede gözünü kapatıp kendini beğenir */
const IDLE: Pose[] = [0, 0.6, 1.2, 0.6].map((x, i) => {
  const y = i > 1 ? 1 : 0;
  return { body: [0, y], right: [42, 30.4 + y], rose: [43 + x, 21.4 + y], face: i === 2 ? ['shut'] : [] };
});
/** podyum adımı: [ayak x, ayak y, diz x] */
const STEP: [number, number, number][] = [
  [4.4, 0, 0.4],
  [2, 0, 0.5],
  [-0.8, 0, 0],
  [-4.2, 0, 0.4],
  [-3, -2, 1.6],
  [1.6, -2.4, 1.8],
];
/** göğüs önde, yakın el seyirciye selam verir */
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6],
    // geçiş adımlarında ayaklar üst üste binmez
    w = [-2, -2.4, 1.6, 0, 1.4, 2.5][i],
    y = [0, 0, -1][i % 3],
    wave = [0, 0.6, 1.2, 1.6, 1.2, 0.6][i];
  return {
    body: [0, y],
    feet: [
      [30 + a[0] - w, 42 + a[1]],
      [32.4 + b[0] + w, 42 + b[1]],
    ],
    knee: [
      [a[2], 0],
      [b[2], 0],
    ],
    left: [18.4 + wave, 25 + y],
    leftBend: [-0.6, 3],
    leftOpen: true,
    right: [42.4, 31 + y],
    rose: [43.4 + wave * 0.6, 22 + y],
  };
};

// ---------- saldırı: koklar, omuz üstüne gerer, bilekten bırakır, alkış bekler
const OPEN: Pose = { left: [17.4, 25.4], leftBend: [0.4, 2.6], leftOpen: true, rightOpen: true };
const LUNGE: Pose = {
  body: [2, 1],
  feet: [
    [24.5, 42],
    [38.4, 42],
  ],
  knee: [
    [0.4, 0],
    [1.4, 0],
  ],
  left: [18, 27.4],
  leftBend: [0.6, 2],
  leftOpen: true,
  rightOpen: true,
};
const ATTACK: Pose[] = [
  // koklar
  { face: ['shut'], right: [39.6, 32.4], bend: [2.4, 1.8], rose: [40.4, 23.6], top: true },
  // gerer: gül yakın omzun üstünde
  {
    body: [-1, 0],
    feet: [
      [27.4, 42],
      [35, 40.6],
    ],
    left: [19.6, 36.6],
    right: [24, 29.4],
    bend: [0, 1.6],
    top: true,
    rose: [17.6, 21.4],
  },
  // bırakır: kol uzanır, gül uçar
  {
    ...LUNGE,
    face: ['keen', 'grin'],
    right: [48.4, 28.6],
    bend: [0, 0.4],
    over(pad) {
      swoosh(pad, [42, 20], [51, 20.6], 2.6);
      rose(pad, [57, 21.6], [52.4, 27]);
      petals(pad, [44, 13], [54, 32]);
    },
  },
  // izler: gül gitti, yapraklar kaldı
  {
    ...LUNGE,
    face: ['grin'],
    right: [48, 31],
    bend: [0, 0.6],
    over(pad) {
      swoosh(pad, [50, 19.4], [58, 21], 1.6);
      petals(pad, [46, 13], [53, 26], [44, 22]);
    },
  },
  // alkış bekler
  {
    ...OPEN,
    face: ['joy', 'grin'],
    right: [45, 25.4],
    bend: [-0.4, 2.6],
    over: (pad) => petals(pad, [50, 31], [54, 21]),
  },
  // tek gözünü açar: geldi mi?
  {
    ...OPEN,
    left: [17.6, 27],
    face: ['peek'],
    right: [44.8, 27],
    bend: [-0.4, 2.6],
    over: (pad) => petals(pad, [52, 40]),
  },
];

// ---------- vurulma: önce gülü korur, sonra yakasını düzeltir
const RECOIL: Pose = {
  body: [-2, 0],
  head: [-1, 0],
  face: ['wide', 'shout'],
  feet: [
    [25.6, 42],
    [34.5, 42],
  ],
  left: [16.6, 27],
  leftBend: [0.4, 2.4],
  leftOpen: true,
  right: [42.4, 24],
  bend: [1.6, 2.6],
  rose: [45, 15],
};
const HIT: Pose[] = [
  RECOIL,
  { ...RECOIL, over: (pad) => petals(pad, [53, 11], [55, 20], [50, 27]) },
  {
    face: ['shut', 'flat'],
    left: [30.6, 30.6],
    leftBend: [-3.6, 2.8],
    right: [42, 30.4],
    rose: [43.6, 21.4],
    over: (pad) => petals(pad, [51, 35]),
  },
];

// ---------- yığılma: bayılma, seyirciye uzanış, diz üstü final, gül göğüste
/** Sırtüstü: dik poz sola yatırılır (90°): baş solda, yüzü yukarı; uzak diz kırık. */
function lying(o: { pose: Pose; lift?: number; rose?: boolean; petals?: Pt[] }): InkFrame {
  const s = draw({
      feet: [
        [29.5, 42],
        [33.4, 40],
      ],
      knee: [
        [0, 0],
        [4.6, 0],
      ],
      left: [27, 37],
      ...o.pose,
    }),
    pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    up = o.lift ?? 0;
  if (o.rose) rose(pad, [36, 21.6], [36, 34]);
  for (let y = 8; y < 48; y++)
    for (let x = 14; x < 50; x++) {
      const c = s.d[y * 64 + x];
      if (c) pad.px(c, y + 3, 69 - x - up);
    }
  petals(pad, ...(o.petals ?? []));
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () =>
    make({
      body: [-1, 0],
      face: ['shut', 'shout'],
      left: [28.6, 14.4],
      leftBend: [-8.4, 0.6],
      leftTop: true,
      right: [38.4, 33.4],
      bend: [2.6, 1.6],
      top: true,
      rose: [40.6, 25],
    }),
  () =>
    make({
      ...LUNGE,
      body: [1, 1],
      face: ['wide', 'shout'],
      left: [31.6, 33.6],
      leftBend: [-3, 1.8],
      leftOpen: false,
      right: [48, 26],
      bend: [0, 1],
      over: (pad) => petals(pad, [50, 11], [55, 19], [46, 17], [14, 18]),
    }),
  () =>
    make({
      body: [0, 6],
      face: ['joy', 'grin'],
      feet: [
        [19.6, 42],
        [38.4, 42],
      ],
      knee: [
        [3.4, 1.4],
        [2.6, -2.6],
      ],
      left: [17.6, 29.4],
      leftBend: [0.2, 3],
      leftOpen: true,
      right: [44.6, 30],
      bend: [0.4, 3],
      rose: [46.6, 21],
      over: (pad) => petals(pad, [13, 14], [26, 8], [40, 11], [55, 28]),
    }),
  () =>
    lying({
      lift: 5,
      pose: {
        face: ['wide', 'shout'],
        right: [45, 29],
        bend: [0, 0.6],
        rightOpen: true,
        feet: [
          [33, 41],
          [38, 39],
        ],
      },
      petals: [
        [12, 14],
        [26, 9],
        [41, 12],
        [50, 20],
      ],
    }),
  () =>
    lying({
      pose: { face: ['shut', 'flat'], right: [43.4, 32], bend: [0.4, 1], rightOpen: true },
      petals: [
        [15, 23],
        [28, 17],
        [43, 21],
        [54, 29],
      ],
    }),
  () =>
    lying({
      rose: true,
      pose: {
        face: ['shut', 'flat'],
        left: [34, 33],
        leftBend: [-2.4, 1.6],
        right: [36, 34.4],
        bend: [1.4, 0.6],
      },
      petals: [
        [13, 28],
        [44, 26],
        [54, 34],
      ],
    }),
  () =>
    lying({
      rose: true,
      pose: { face: ['peek'], left: [34, 33], leftBend: [-2.4, 1.6], right: [36, 34.4], bend: [1.4, 0.6] },
      petals: [
        [45, 30],
        [57, 42],
        [6, 43],
      ],
    }),
];

/** vurulmanın ilk karesi: bugünkü gibi düz açık siluet */
const flash = (f: InkFrame): InkFrame => ({
  ...f,
  pixels() {
    const d = f.pixels();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) d.set([255, 250, 240], i);
    return d;
  },
});
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`${a}_${i}`, f]);
const poses = (list: Pose[]) => list.map((o) => () => make(o));
/** Bugünkü `NURI_FRAMES` ile aynı 26 anahtar, aynı sıra. */
export const NURI_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('nuri_idle', poses(IDLE)),
  ...named('nuri_walk', poses(STEP.map((_, i) => walk(i)))),
  ...named('nuri_attack', poses(ATTACK)),
  ...named(
    'nuri_hit',
    poses(HIT).map((f, i) => (i ? f : () => flash(f()))),
  ),
  ...named('nuri_death', DEATH),
]);
