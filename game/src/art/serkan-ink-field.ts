import type { Pt } from './cel';
import { INK, InkPad, inLimb, inPoly, lee, type InkFrame, type Mask } from './pinar-ink';
import { SERKAN_INK_PAL as P } from './serkan-ink-figure';

/**
 * Hallederiz Serkan'ın saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; 26 kare, adlar
 * bugünküyle aynı). Baş, gövde, ayakkabı ve kartlar elle piksel haritası; kollar ve bacaklar iskeletten, 3 px, iki yanda
 * aynı boy. Bir el cepte, ötekinde iki parmak arasında kart. Yüz bu boyda ayrıca kuruldu: gözlük = açık
 * gri çerçeve + bir ton açık cam, altında yukarı kıvrılan küçük ağız. Bacak (y 35 → 45) gövdeden (y 27 → 34) uzun.
 */
const SHOE = '#f3f5f9',
  SHOE_SH = '#c3cadb',
  SOLE = '#8e97ad',
  PANTS = '#293a69',
  PANTS_SH = '#1a2646',
  K: Record<string, string> = {
    k: INK,
    h: P.hair,
    m: P.hairMid,
    M: P.hairHi,
    p: P.rim,
    s: P.skin,
    S: P.skinSh,
    H: P.skinHi,
    q: P.stub,
    Q: P.stubSh,
    b: '#1c1419',
    /** gözlük: açık gri-mavi tek piksel çerçeve, camın altında ten bir ton açık */
    F: '#a9b8d6',
    v: '#f7cfa4',
    u: '#7c3f33',
    w: '#fffaf0',
    E: '#23110d',
    i: '#8f4d28',
    g: P.glint,
    R: '#9a4a40',
    D: '#5a1a22',
    c: P.navy,
    C: P.navySh,
    t: P.navyHi,
    T: P.tee,
    G: P.teeSh,
    W: P.card,
    z: P.cardSh,
    B: P.band,
    l: P.line,
    x: SHOE,
    X: SHOE_SH,
    y: SOLE,
    L: P.led,
  };

const HEAD = [
    '.......hhhhhh..',
    '....hhhmmmmhhp.',
    '..hhmMMmhhhhhpp',
    '.hhMMmhhmmmhhp.',
    '.hmMhhmmhhhhhp.',
    '.hmhhhhhhhhhp..',
    '.hmhHHsssbbbhp.',
    '.hhbbbbsssssS..',
    '.hhFFFFFsFFFF..',
    '.hsFkkkFFFkkF..',
    '.ssFwEvFsFwEF..',
    '.SsqFFFsHSFFS..',
    '..qsssssHSsuS..',
    '..qsssssSSuSS..',
    '...qsssuuuSQ...',
    '....qqqqqQQ....',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali */
  FACES: Record<string, Record<number, string>> = {
    smug: {},
    blink: { 9: '.hsFvvvFFFvvF..', 10: '.ssFkkkFsFkkF..' },
    side: { 10: '.ssFvwEFsFvwE..' },
    grit: {
      6: '.hmhHHssssshhp.',
      7: '.hhbbbssssbbb..',
      12: '..qsssssHSssS..',
      13: '..qsssssSSsuS..',
      14: '...qsuwwwuSQ...',
    },
    shout: {
      6: '.hmhHHssssshhp.',
      7: '.hhbbbssssbbb..',
      12: '..qsssssHSssS..',
      13: '..qssssuuuusS..',
      14: '...qsssDDDDQ...',
      15: '....qqqqRRQ....',
    },
    grin: { 13: '..qsssssSSsuS..', 14: '...qsuwwwuSQ...' },
    happy: {
      9: '.hsFvvvFFFvvF..',
      10: '.ssFkkkFsFkkF..',
      13: '..qsssssSSsuS..',
      14: '...qsuwwwuSQ...',
    },
    hurt: {
      6: '.hmhHHsbbsbbhp.',
      7: '.hhbbbsssssbb..',
      9: '.hsFvvvFFFvvF..',
      10: '.ssFkkkFsFkkF..',
      12: '..qsssssHSssS..',
      13: '..qsssssSSssS..',
      14: '...qsssuDDuQ...',
      15: '....qqquDDQ....',
    },
    ko: {
      6: '.hmhHHssssshhp.',
      7: '.hhbbbbssssbb..',
      9: '.hsFvvvFFFvvF..',
      10: '.ssFkkkFsFkkF..',
      12: '..qsssssHSssS..',
      13: '..qsssssSSssS..',
      14: '...qssssuuSQ...',
    },
  },
  TORSO = [
    '....tkSSSkc...',
    '..cctkSTTkccC.',
    '.cctcckTTcCCCp',
    '.cctcckTGcCWzp',
    '.cccckkTGcCBzp',
    '..ctcckTGcCCCp',
    '..cccccckcCCC.',
    '..ccccccckCCC.',
  ],
  FOOT = ['.sS..', '.xxX.', 'BxxxX', 'yyyyy'],
  /** kartlar: yazı yok, mavi bant + tek gri çizgi */
  CARDS = {
    face: ['WWWWWWz', 'BBBBBBz', 'WWWWWWz', 'WllWWWz', 'zzzzzzz'],
    tip: ['..WWWWWz', '.BBBBBBz', '.WWWWWz.', 'WllWWWz.', 'zzzzzz..'],
    lean: ['WWWWWz..', 'BBBBBBz.', '.WWWWWz.', '.WllWWWz', '..zzzzzz'],
    edge: ['Wz', 'Bz', 'Wz', 'Wz', 'Wz', 'zz'],
    flat: ['.WWWWWW', 'zzzzzzz'],
    fly: ['...WWWWWWWz', '..BBBBBBBBz', '.WWWWWWWWz.', '.WlllWWWWz.', 'zzzzzzzzz..'],
  };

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
/** kartı ortasından yerleştirir */
const card = (pad: InkPad, k: keyof typeof CARDS, x: number, y: number) =>
  part(pad, x - CARDS[k][0].length / 2, y - CARDS[k].length / 2, CARDS[k]);

/** omuzdan ele iki parça kol; dirsek `bend` kadar kayar. Gövdeyle arasında siyah değil kumaşın koyusu. */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far: boolean) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]],
    m = inLimb([s, e, h], 1.6);
  pad.spot(inLimb([s, e, h], 2.5), far ? '#152245' : P.navySh);
  pad.shape(
    m,
    far ? P.navySh : P.navy,
    [[far ? P.navy : P.navyHi, inLimb([[s[0] - 0.6, s[1]], [e[0] - 0.6, e[1]], h], 0.6)]],
    0,
  );
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2],
    m = inLimb([hip, k, foot], 1.7);
  pad.shape(m, far ? PANTS_SH : PANTS, far ? [] : [[PANTS_SH, lee(m, 1.1)]]);
  part(pad, foot[0] - 2, foot[1], FOOT);
}
/** elde açılan deste */
function fan(pad: InkPad, [x, y]: Pt, a: number, w: number, n: number) {
  for (let i = 0; i < n; i++) {
    const q = a + (n < 2 ? 0 : (i / (n - 1) - 0.5) * w),
      T = (u: number, v: number): Pt => [
        x + u * Math.cos(q) - v * Math.sin(q),
        y + u * Math.sin(q) + v * Math.cos(q),
      ],
      box = (u0: number, v0: number, u1: number, v1: number): Mask =>
        inPoly([T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]);
    pad.shape(box(-2, -10.5, 2, -2.4), P.card, [
      [P.cardSh, box(0.9, -10.5, 2, -2.4)],
      [P.band, box(-2, -9.4, 2, -7.4)],
    ]);
  }
}

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  /** ayak bilekleri (taban y = 45 için 42) ve dizin öne kırılması */
  feet?: [Pt, Pt];
  knee?: [number, number];
  /** yakın el (tuvalde); yoksa cepte */
  left?: Pt;
  leftBend?: Pt;
  /** kartlı el ve dirseği */
  right?: Pt;
  bend?: Pt;
  card?: 'face' | 'tip' | 'edge' | 'lean' | 'call' | null;
  /** yakın eldeki deste: açı, açıklık, kart sayısı */
  fan?: [number, number, number];
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const px2 = (pad: InkPad, x: number, y: number, rows: string[]) => pad.stamp(x, y, rows, K);
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28, 42],
      [34, 42],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    right = o.right ?? [42.5 + bx, 29 + by];
  o.under?.(pad);
  leg(pad, [33 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false);
  part(pad, 24 + bx, 27 + by, TORSO);
  // yakın kol: el cepte ya da desteyle dışarıda
  if (o.left) {
    arm(pad, [26 + bx, 29.5 + by], o.left, o.leftBend ?? [-0.9, 0.6], false);
    const [x, y] = o.left.map(Math.round);
    if (o.fan) fan(pad, [x, y], ...o.fan);
    part(pad, x - 1, y - 1, ['sS', 'sS']);
  } else {
    arm(pad, [26 + bx, 29.5 + by], [26.6 + bx, 36 + by], [-2.4, 0.4], false);
    pad.px(INK, 26 + bx, 37 + by).px(INK, 27 + bx, 37 + by);
  }
  const f = FACES[o.face ?? 'smug'];
  part(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => f[i] ?? r),
  );
  // kartlı kol en önde
  arm(pad, [36.6 + bx, 29.8 + by], right, o.bend ?? [0.4, 2.8], true);
  const [x, y] = right.map(Math.floor),
    c = o.card === undefined ? 'face' : o.card;
  if (c === 'call') part(pad, x - 2, y - 3, ['s....', 'ss.S.', '.sssS', '.sssS', 'ssSS.']);
  else if (c) {
    card(pad, c, x + (c === 'edge' ? 2 : 3), y - (c === 'edge' ? 5 : 4));
    // iki parmak kartın önünde
    part(pad, x, y - 1, ['sS', 'sS']);
    px2(pad, x, y - 2, ['sS']);
  } else part(pad, x, y - 1, ['sS', 'sS']);
  pad.px(P.led, x, y + 1);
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

// ---------- bekleyiş ve yürüyüş
const IDLE: Pose[] = [
  {},
  { head: [0, 1], right: [42.5, 29] },
  { head: [0, 1], right: [42.5, 28.4], card: 'tip', face: 'side' },
  { right: [42.5, 28], card: 'tip', face: 'blink' },
];
const STEP: [number, number, number][] = [
    [4.5, 0, 0.6],
    [2.5, 0, 0.9],
    [-0.5, 0, 0],
    [-4, 0, 0.6],
    [-3.5, -2.4, 1.8],
    [1.5, -2.6, 2.2],
  ],
  BOB = [0, 1, -1, 0, 1, -1];
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6];
  // geçiş adımında (5) ayaklar üst üste binmesin
  const w = i === 5 ? 2.5 : 0;
  return {
    body: [0, BOB[i]],
    feet: [
      [30 + a[0] - w, 42 + a[1]],
      [32 + b[0] + w, 42 + b[1]],
    ],
    knee: [a[2], b[2]],
    right: [42.5 + (i % 3 === 0 ? 0.6 : 0), 28 + BOB[(i + 5) % 6]],
    // kart adım arasında parmakta döner
    card: (['face', 'tip', 'edge'] as const)[i % 3],
  };
};
// ---------- kart atışı: deste açılır, kart yakın omza çekilir, ters elle savrulur, "ara beni"
const LUNGE: Pick<Pose, 'feet' | 'knee' | 'body' | 'head'> = {
  body: [3, 2],
  head: [1, 0],
  feet: [
    [24.5, 42],
    [39, 42],
  ],
  knee: [0.4, 1.4],
};
const dash = (pad: InkPad, list: [number, number, number][]) => {
  for (const [x, y, n] of list) {
    const m: Mask = (u, v) => v >= y && v < y + 2 && u >= x + (v < y + 1 ? 0 : 2) && u < x + n;
    pad.shape(m, P.rim, [[P.card, (u, v) => v < y + 1 && u > x + n * 0.4]]);
  }
};
const ATTACK: Pose[] = [
  {
    body: [-1, 1],
    face: 'grin',
    left: [19, 28],
    fan: [-0.7, 2.1, 4],
    right: [35, 32.5],
    bend: [2.6, 1.6],
    card: null,
  },
  {
    body: [-3, 0],
    face: 'grit',
    feet: [
      [26, 42],
      [35, 40.6],
    ],
    knee: [0, 1.4],
    left: [16, 30],
    fan: [-0.9, 2, 4],
    right: [27.5, 33],
    bend: [3, 1.4],
    card: 'lean',
  },
  {
    ...LUNGE,
    face: 'shout',
    left: [17, 32],
    fan: [-1.1, 1.8, 4],
    right: [48.5, 28.5],
    bend: [0, 0.4],
    card: null,
    under: (pad) =>
      dash(pad, [
        [47, 21, 9],
        [48, 32, 9],
      ]),
    over: (pad) => card(pad, 'fly', 56, 27),
  },
  {
    ...LUNGE,
    face: 'grin',
    left: [17.5, 33],
    fan: [-1.1, 1.7, 4],
    right: [48, 30],
    bend: [0, 0.6],
    card: null,
    under: (pad) =>
      dash(pad, [
        [53, 23, 8],
        [54, 30, 7],
      ]),
  },
  {
    body: [1, 1],
    face: 'happy',
    feet: [
      [27, 42],
      [36, 42],
    ],
    left: [21, 36],
    fan: [-0.9, 1.1, 3],
    right: [44, 25],
    bend: [2, 2.6],
    card: 'call',
  },
  { body: [0, 0], right: [42.5, 27.6], card: 'tip' },
];
// ---------- vurulma, yığılma
const RECOIL: Pose = {
  body: [-2, 0],
  head: [-1, 0],
  face: 'hurt',
  feet: [
    [26.5, 42],
    [34.5, 41],
  ],
  knee: [0, 1],
  left: [19.5, 29],
  right: [43, 27],
  bend: [0.6, 2],
  card: null,
};
const HIT: Pose[] = [
  RECOIL,
  {
    ...RECOIL,
    over(pad) {
      card(pad, 'lean', 48, 12);
      card(pad, 'flat', 55, 20);
    },
  },
  { body: [-1, 1], face: 'grit', knee: [-0.3, 0.3], right: [41.4, 29] },
];
/** Yüzükoyun: dik poz sağa yatırılır (90°), baş sağda, yüz yerde; `flag`: beyaz bayrak gibi kalkan kart. */
function lying(o: { lift?: number; flag?: number; cards: [keyof typeof CARDS, number, number][] }): InkFrame {
  const s = draw({ face: 'ko', right: [37, 36], bend: [1, 0], card: null }),
    pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    up = o.lift ?? 0;
  for (const [k, x, y] of o.cards) if (y < 40) card(pad, k, x, y);
  // (x, y) → (55 − (y − 10), x + 6): saç ve sırt üstte, yüz aşağıda
  for (let y = 8; y < 48; y++)
    for (let x = 18; x < 41; x++) {
      const c = s.d[y * 64 + x];
      if (c) pad.px(c, 65 - y, x + 5 - up);
    }
  if (o.flag) {
    const y = 28 - o.flag;
    arm(pad, [36.5, 33], [36.5, y + 3], [-0.6, 0], false);
    card(pad, 'face', 39, y - 3);
    part(pad, 36, y, ['sS', 'sS']);
    pad.px(P.led, 36, y + 2);
  }
  for (const [k, x, y] of o.cards) if (y >= 40) card(pad, k, x, y);
  return still(pad);
}
const rain =
  (...list: [keyof typeof CARDS, number, number][]) =>
  (pad: InkPad) => {
    for (const [k, x, y] of list) card(pad, k, x, y);
  };
const DEATH: (() => InkFrame)[] = [
  () =>
    still(
      draw({
        body: [-1, 0],
        face: 'hurt',
        left: [18.5, 28],
        fan: [-0.7, 2.1, 4],
        right: [43, 26],
        bend: [1, 2],
        card: null,
      }),
    ),
  () =>
    still(
      draw({
        body: [-3, 2],
        head: [-1, 0],
        face: 'hurt',
        left: [18, 24],
        right: [41, 23],
        bend: [1.6, 1],
        card: null,
        feet: [
          [28, 42],
          [36, 41],
        ],
        knee: [1, 2],
        over: rain(['lean', 14, 14], ['flat', 22, 5], ['tip', 46, 7], ['edge', 54, 15]),
      }),
    ),
  () =>
    still(
      draw({
        body: [1, 6],
        head: [2, 1],
        face: 'ko',
        left: [24, 41],
        leftBend: [-1.4, 0],
        right: [43, 41],
        bend: [1.6, 0],
        card: null,
        feet: [
          [22, 42],
          [27, 42],
        ],
        knee: [5, 5.4],
        over: rain(['edge', 13, 12], ['tip', 21, 6], ['lean', 50, 8], ['flat', 57, 17]),
      }),
    ),
  () =>
    lying({
      lift: 2,
      cards: [
        ['tip', 14, 16],
        ['edge', 27, 10],
        ['flat', 40, 14],
        ['lean', 55, 17],
      ],
    }),
  () =>
    lying({
      cards: [
        ['flat', 14, 27],
        ['lean', 27, 21],
        ['edge', 40, 23],
        ['tip', 53, 19],
      ],
    }),
  () =>
    lying({
      flag: 3,
      cards: [
        ['lean', 21, 41],
        ['flat', 11, 45],
      ],
    }),
  () =>
    lying({
      flag: 7,
      cards: [
        ['lean', 21, 41],
        ['flat', 11, 45],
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
  list.map((f, i): [string, () => InkFrame] => [`serkan_${a}_${i}`, f]);
const poses = (list: Pose[]) => list.map((o) => () => still(draw(o)));
/** Bugünkü `SERKAN_FRAMES` ile aynı 26 anahtar. */
export const SERKAN_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('idle', poses(IDLE)),
  ...named('walk', poses(STEP.map((_, i) => walk(i)))),
  ...named('attack', poses(ATTACK)),
  ...named(
    'hit',
    poses(HIT).map((f, i) => (i ? f : () => flash(f()))),
  ),
  ...named('death', DEATH),
]);
