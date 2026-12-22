import type { Pt } from './cel';
import { INK, InkPad, inLimb, lee, type InkFrame, type Mask } from './pinar-ink';
import { MEHMET_INK_PAL as P, photocopy, stack } from './mehmet-ink-figure';

/**
 * Ajan Mehmet'in saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46). 41 kare, adlar ve
 * sırası bugünküyle aynı: `mehmet_*` 29 kare, `kopya_*` 12 kare. Baş, gövde ve ayakkabı elle piksel haritası; kol ve
 * bacaklar iskeletten, iki yanda aynı boy. Dimdik durur: yürürken başı ve omzu hiç oynamaz. Bu boyda yüzü üç işaret
 * taşır: tek parça siyah gözlük (yakın camda eğik parıltı), dümdüz ağız, kulağından inen kablo.
 *
 * Kopya: saldırı karesinde mavisi çizimdedir; `kopya_*` nötr gridir (r = g = b), oyun soğuk maviye boyar.
 */
const PANTS = '#2a3042',
  PANTS_SH = '#1c202c',
  K: Record<string, string> = {
    k: INK,
    h: P.hair,
    m: P.hairMid,
    M: P.hairHi,
    p: P.edge,
    s: P.skin,
    S: P.skinSh,
    H: P.skinHi,
    b: '#1c1419',
    L: P.lens,
    j: P.lensLo,
    G: P.glint,
    u: '#8a4a3c',
    e: P.suit,
    o: P.led,
    q: P.wireSh,
    w: '#fffaf0',
    E: '#23110d',
    c: P.suit,
    C: P.suitSh,
    f: P.suitHi,
    a: P.edge,
    T: P.shirt,
    t: P.tie,
    n: P.shirtSh,
    x: '#2b3042',
    X: '#1c202c',
    y: '#59627c',
  };

const HEAD = [
    '....hhhhhhh....',
    '..hhkmMMMmhhp..',
    '.hhkmMmmmmhhhp.',
    '.hhkmhhhmmmhhp.',
    '.hhHHhhhhhhhhp.',
    '.hhHHHsssssshp.',
    '.hhHssssssssSh.',
    '.hhsssssssssSh.',
    '.kkkkkkkkkkkkk.',
    '.eLGGLLsLLLLLS.',
    '.osGLLssSLLLsS.',
    '.eqsssssHSssS..',
    '..qsssssssss...',
    '..qsssuuuusS...',
    '...qssssssSS...',
    '....SSSSSSS....',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali */
  FACES: Record<string, Record<number, string>> = {
    flat: {},
    /** uzak kaş havada */
    brow: { 6: '.hhHssssbbbbSh.' },
    /** gözlük bir piksel düşmüş: üstünden kayıtsız gözler bakar */
    slip: {
      5: '.hhbbbsssbbbhp.',
      7: '.hhskkksskkkSh.',
      8: '.hsswwEsswwEsS.',
      9: '.kkkkkkkkkkkkk.',
      10: '.eLGGLLsLLLLLS.',
      11: '.oqGLLssSLLLS..',
    },
    loose: {
      8: '.hssssssssssSS.',
      9: '.kkkkkkkkkkkkk.',
      10: '.eLGGLLsLLLLLS.',
      11: '.oqGLLssSLLLS..',
    },
  },
  TORSO = [
    '..aaTTTtTTTaa..',
    '.accTTTtTTTccp.',
    '.acccTTtTTccCp.',
    '.fcccaTtTaccCp.',
    '.fccccatacCCCp.',
    '..ccccckcccCC..',
    '..ccccckcccCC..',
    '..cccccccccCC..',
  ],
  /** cilalı siyah ayakkabı */
  FOOT = ['.cC..', '.xyX.', 'xxyxX', 'XXXXX'],
  HAND = ['sS', 'sS'];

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
/** omuzdan ele kol: ince soğuk ışık, ucunda bir piksel beyaz manşet, küçük el */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far: boolean) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]],
    L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
    c: Pt = [h[0] - ((h[0] - e[0]) / L) * 2.2, h[1] - ((h[1] - e[1]) / L) * 2.2];
  pad.spot(inLimb([s, e, h], 2.5), INK);
  pad.shape(
    inLimb([s, e, c], 1.6),
    far ? P.suitSh : P.suit,
    [
      [far ? P.suit : P.suitHi, inLimb([[s[0] - 0.6, s[1]], [e[0] - 0.6, e[1]], c], 0.6)],
      ...(far ? ([[P.edge, (x: number) => x > Math.max(s[0], e[0], c[0]) + 0.8]] as [string, Mask][]) : []),
    ],
    0,
  );
  pad.shape((x, y) => Math.max(Math.abs(x - c[0]), Math.abs(y - c[1])) < 1, P.shirt, [], 0);
  part(pad, h[0] - 1, h[1] - 1, HAND);
}
/** jilet gibi pantolon: önde tek ütü çizgisi */
function leg(pad: InkPad, hip: Pt, foot: Pt, [kx, ky]: Pt, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + kx, (hip[1] + foot[1]) / 2 + ky],
    m = inLimb([hip, k, foot], 1.7);
  pad.shape(
    m,
    far ? PANTS_SH : PANTS,
    far
      ? [[P.suitHi, (x, y) => lee(m, 0.9)(x, y) && x > hip[0]]]
      : [
          [PANTS_SH, lee(m, 1.1)],
          [
            P.suitHi,
            inLimb(
              [
                [hip[0] - 0.4, hip[1] + 2],
                [k[0] - 0.4, k[1]],
                [foot[0] - 0.4, foot[1]],
              ],
              0.5,
            ),
          ],
        ],
  );
  part(pad, foot[0] - 2, foot[1], FOOT);
}

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  /** ayak bilekleri (taban y = 45 için 42) ve dizin yer değiştirmesi */
  feet?: [Pt, Pt];
  knee?: [Pt, Pt];
  /** yakın ve uzak el (tuvalde); yoksa önde bağlı */
  left?: Pt;
  leftBend?: Pt;
  right?: Pt;
  bend?: Pt;
  /** uzak kol başın önünden geçer (gözlüğü iten el) */
  top?: boolean;
  over?(pad: InkPad): void;
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28.5, 42],
      [33.5, 42],
    ],
    [kl, kr] = o.knee ?? [
      [0, 0],
      [0, 0],
    ],
    // bağlı eller: uzak el altta, yakın el üstte
    left = o.left ?? [31.6 + bx, 36.6 + by],
    right = o.right ?? [32.6 + bx, 36.6 + by],
    farArm = () => arm(pad, [36.4 + bx, 29.8 + by], right, o.bend ?? (o.right ? [0.5, 0.4] : [2.4, 1]), true);
  leg(pad, [33 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false);
  part(pad, 24 + bx, 27 + by, TORSO);
  if (!o.top) farArm();
  arm(pad, [26 + bx, 29.8 + by], left, o.leftBend ?? (o.left ? [-0.5, 0.4] : [-2.4, 1]), false);
  const f = FACES[o.face ?? 'flat'];
  part(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => f[i] ?? r),
  );
  if (o.top) farArm();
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
/** dört kare bekleyiş: yalnız bir piksel nefes, eller önde bağlı */
const IDLE: Pose[] = [0, 0, 1, 1].map((y) => ({ body: [0, y] }));
/** kısa, ölçülü adım: [ayak x, ayak y, diz x] */
const STEP: [number, number, number][] = [
    [3.6, 0, 0.4],
    [1.8, 0, 0.5],
    [-0.8, 0, 0],
    [-3.6, 0, 0.4],
    [-2.6, -1.8, 1.4],
    [1.4, -2, 1.6],
  ],
  SWING = [-3, -1.6, 0.6, 3, 1.6, -0.6];
/** baş ve üst gövde hiç oynamaz: yalnız bacaklar ve kollar yürür */
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6],
    // geçiş adımlarında ayaklar üst üste binmez
    w = [0, -1.6, 1.6, 0, 1.4, 2.5][i];
  return {
    feet: [
      [30 + a[0] - w, 42 + a[1]],
      [32 + b[0] + w, 42 + b[1]],
    ],
    knee: [
      [a[2], 0],
      [b[2], 0],
    ],
    left: [25.6 + SWING[i], 36.4 - Math.abs(SWING[i]) * 0.3],
    right: [37.4 - SWING[i], 36.4 - Math.abs(SWING[i]) * 0.3],
  };
};

// ---------- saldırı: yumruğu kopyası atar, kendisi kravatını düzeltir
/** eli kravatında, öteki kolu yanında */
const TIE: Pose = { left: [30.6, 31], leftBend: [-2.2, 2.6], right: [37.6, 36.6] };
const LUNGE: Pose = {
  body: [2, 1],
  feet: [
    [24.5, 42],
    [38, 42],
  ],
  knee: [
    [0.4, 0],
    [1.4, 0],
  ],
};
/** vuruş izi: üç kısa kama */
const impact = (pad: InkPad) => {
  for (const [x, y, u, v] of [
    [54, 26, 56, 23],
    [55, 29, 57, 29],
    [54, 32, 56, 35],
  ] as [number, number, number, number][])
    pad.shape(
      inLimb(
        [
          [x, y],
          [u, v],
        ],
        0.7,
      ),
      P.shirt,
    );
};
/** 0 kurulma, 1 düz yumruk, 2 kol havada, 3 toparlanma */
const STRIKE: Pose[] = [
  {
    body: [-1, 0],
    feet: [
      [26.5, 42],
      [34.5, 42],
    ],
    left: [30, 32.4],
    leftBend: [-2.4, 1.6],
    right: [36, 33],
    bend: [3.4, 2],
  },
  { ...LUNGE, left: [30, 34], leftBend: [-2.4, 1.6], right: [50, 28.6], bend: [0, 0.2], over: impact },
  { ...LUNGE, left: [30, 34], leftBend: [-2.4, 1.6], right: [48.5, 29.4], bend: [0, 0.5] },
  { left: [26, 36.6], right: [37.6, 36.6] },
];
const blue = (o: Pose) =>
  photocopy(make(o), ['#1a2138', '#232c4b', '#3a4a80', '#6d82c6', '#96aaea', '#cbd8ff']);
/** kopya: [gerçeğe göre kayma, duruşu]; 0'da arkasından ayrılır, 5'te yeniden arkasına girer */
const COPY: [number, Pose][] = [
  [3, STRIKE[3]],
  [7, STRIKE[3]],
  [8, STRIKE[0]],
  [4, STRIKE[1]],
  [5, STRIKE[2]],
  [3, STRIKE[3]],
];
const ASIDE: Pose = {
  ...TIE,
  feet: [
    [27.5, 42],
    [34.5, 42],
  ],
};
const REAL: [number, Pose][] = [
  [0, TIE],
  [-3, ASIDE],
  [-6, ASIDE],
  [-9, ASIDE],
  [-6, ASIDE],
  [0, { ...TIE, face: 'brow' }],
];
const attack = (i: number): InkFrame => {
  const me = { f: make(REAL[i][1]), dx: REAL[i][0] },
    copy = { f: blue(COPY[i][1]), dx: COPY[i][0] };
  // yumrukta kopya öne geçer
  return stack(i === 3 || i === 4 ? [me, copy] : [copy, me]);
};

// ---------- vurulma, eğilme
const RECOIL: Pose = {
  body: [-1, 0],
  head: [-1, 0],
  face: 'slip',
  feet: [
    [27, 42],
    [33.5, 42],
  ],
  left: [24, 36],
  right: [38, 35.6],
};
const HIT: Pose[] = [
  RECOIL,
  RECOIL,
  // tek parmakla gözlüğünü yerine iter
  { left: [26, 36.6], right: [38, 20.6], bend: [3.2, 3.4], top: true },
];
/** kaçınma: eğilip ayakkabısını bağlar */
const CROUCH: Pose = {
  body: [0, 6],
  head: [2, 1],
  feet: [
    [35, 42],
    [24, 42],
  ],
  knee: [
    [5, -2.4],
    [-1, 1.4],
  ],
  left: [35, 42],
  leftBend: [-1, 1.4],
  right: [39, 42],
  bend: [1.6, 0.6],
};
const DODGE: Pose[] = [
  {
    body: [1, 3],
    head: [1, 0],
    feet: [
      [33, 42],
      [27, 42],
    ],
    knee: [
      [3, -0.6],
      [-1, 0.4],
    ],
    left: [33, 39.4],
    right: [39, 39.4],
  },
  CROUCH,
  { ...CROUCH, face: 'brow' },
];

// ---------- yığılma: eli kravatında çöker, cetvel gibi uzanır
/** Sırtüstü: dik poz sola yatırılır (90°): baş solda, yüzü yukarı, ayakkabı burunları havada. */
function lying(o: { lift?: number; tie?: number; glint?: boolean }): InkFrame {
  const s = draw({
      feet: [
        [29.5, 42],
        [32.5, 42],
      ],
      left: o.tie === 2 ? [31, 31] : o.tie === 1 ? [31, 34.4] : [27, 37],
      leftBend: o.tie ? [-1.6, 2.4] : [-0.6, 0.4],
      right: [36.6, 37],
    }),
    pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    up = o.lift ?? 0;
  for (let y = 8; y < 48; y++)
    for (let x = 20; x < 42; x++) {
      const c = s.d[y * 64 + x];
      if (c) pad.px(c, y + 3, 69 - x - up);
    }
  if (o.glint) star(pad, 22, 31);
  return still(pad);
}
/** camda tek sert parıltı */
function star(pad: InkPad, x: number, y: number) {
  for (let i = -3; i <= 3; i++) pad.px('#ffffff', x + i, y).px('#ffffff', x, y + i);
  for (const [a, b] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    pad.px(P.glint, x + a, y + b);
}
const DEATH: (() => InkFrame)[] = [
  () => make({ ...TIE, face: 'loose' }),
  () =>
    make({
      ...TIE,
      body: [0, 6],
      face: 'loose',
      left: [30.6, 37],
      right: [38, 41.6],
      feet: [
        [24, 42],
        [29, 42],
      ],
      knee: [
        [4, 1],
        [4.4, 1],
      ],
    }),
  () =>
    make({
      ...TIE,
      body: [-6, 8],
      face: 'loose',
      left: [24.6, 39],
      right: [33, 43],
      feet: [
        [40, 41.4],
        [44, 41.4],
      ],
      knee: [
        [0, 0.4],
        [0, 0.4],
      ],
    }),
  () => lying({ lift: 2 }),
  () => lying({}),
  () => lying({ tie: 1 }),
  () => lying({ tie: 2, glint: true }),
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
/** nötr gri kopya: takım ve gözlük koyu kalır, ten ve gömlek açık (oyunun mavi tint'i için) */
const grey = (o: Pose) =>
  photocopy(make(o), ['#1b1b1b', '#262626', '#4a4a4a', '#8c8c8c', '#c4c4c4', '#f4f4f4'], '#161616');
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`${a}_${i}`, f]);
const poses = (list: Pose[], f = make) => list.map((o) => () => f(o));
const WALK = STEP.map((_, i) => walk(i));
/** Bugünkü `MEHMET_FRAMES` ile aynı 41 anahtar, aynı sıra. */
export const MEHMET_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('mehmet_idle', poses(IDLE)),
  ...named('mehmet_walk', poses(WALK)),
  ...named(
    'mehmet_attack',
    REAL.map((_, i) => () => attack(i)),
  ),
  ...named(
    'mehmet_hit',
    poses(HIT).map((f, i) => (i ? f : () => flash(f()))),
  ),
  ...named('mehmet_death', DEATH),
  ...named('mehmet_dodge', poses(DODGE)),
  ...named('kopya_idle', poses([IDLE[0], IDLE[2]], grey)),
  ...named('kopya_walk', poses(WALK, grey)),
  ...named('kopya_attack', poses(STRIKE, grey)),
]);
