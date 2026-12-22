import type { Pt } from './cel';
import { FKEY, INK, INK_PAL as P, InkPad, inLimb, inOval, lee, type InkFrame, type Mask } from './pinar-ink';

/**
 * Saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle aynı). Parçalar
 * elle piksel haritası (baş, gövde, bardak, bot), kollar ve bacaklar iskeletten: iki kol 3 px, iki bacak 3 px, aynı boy.
 * Baş okunurluk için iri kalır; bacak (kalça y 35 → taban y 45) gövdeden (y 27 → 35) uzundur. Sahada kulaklık yok.
 */
const K: Record<string, string> = { ...FKEY, D: '#5a1a22', n: '#ffffff', b: '#3a2531' };

const HEAD = [
    '......hhh......',
    '.....hMmhp.....',
    '.....mhhhp.....',
    '..hhhhkkkhhhh..',
    '.hhmmhhhhhmmhp.',
    '.hmMMhhshhmmhp.',
    '.hmMhhsssshhhp.',
    '.hmhsHHsssshhp.',
    '.hmsbbbsssbbSp.',
    '.hmsssssssssSp.',
    '.hmkkkksskkkkh.',
    '.hmswEisswEiSh.',
    '.hmsqqssSsqSSh.',
    '.hmhssssssShhh.',
    '.hmhhsRRrShhhh.',
    '.hmhhhsssShhhh.',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali */
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    blink: { 10: '.hmsssssssssSh.', 11: '.hmkkkksskkkkh.' },
    side: { 11: '.hmswwEsswwESh.' },
    mad: { 8: '.hmkkssssskkSp.', 9: '.hmskkssskkSSp.', 11: '.hmswwEsswwESh.' },
    grit: {
      8: '.hmkkssssskkSp.',
      9: '.hmskkssskkSSp.',
      11: '.hmswwEsswwESh.',
      13: '.hmhssrrrsShhh.',
      14: '.hmhhkwnwkhhhh.',
    },
    shout: {
      8: '.hmkkssssskkSp.',
      9: '.hmskkssskkSSp.',
      11: '.hmswwEsswwESh.',
      13: '.hmhssrrrsShhh.',
      14: '.hmhhkDDDkhhhh.',
      15: '.hmhhhrrrShhhh.',
    },
    hurt: {
      8: '.hmsssssssssSp.',
      9: '.hmkkssssskkSp.',
      10: '.hmskkssskkSSh.',
      11: '.hmkkssssskkSh.',
      13: '.hmhssrrrsShhh.',
      14: '.hmhhkDDDkhhhh.',
    },
    ko: { 8: '.hmsssssssssSp.', 10: '.hmsssssssssSh.', 11: '.hmkkkksskkkkh.', 14: '.hmhhssrsShhhh.' },
  },
  LOCK_L = ['hmh', 'hmh', 'hm.', 'hm.', 'hh.', '.h.'],
  LOCK_R = ['hhh', 'hhh', '.hp', '.hp', '.hp', '.h.'],
  TORSO = [
    '....ckSSSkC....',
    '..ctckTTTkcCa..',
    '..ctckTTGkcaC..',
    '..ctckTTGkaCC..',
    '..ctckTTGaACC..',
    '...tckTTaAtC...',
    '...tckaATGtC...',
    '....ckjjJktC...',
  ],
  BAG = ['aaaa', 'aggA', 'aaAA'],
  BOOT = ['fFfF.', 'FfFfF', 'oooOO', 'ooooO'],
  CUP = [
    '..PuP....',
    '.....u...',
    '.....P...',
    'TTTTTTTTT',
    'GTTTTTTGG',
    '.IxIIxxp.',
    '.IxIIxxp.',
    '.Iyyyyyp.',
    '.Iyyyyyp.',
    '.Izzzzzp.',
    '..zzzzz..',
  ],
  /** ağzı sağ üste bakan açık bardak */
  CUP_TILT = [
    '.....TT...',
    '....TxxT..',
    '...IxxxxT.',
    '..IyyxxxT.',
    '.IyyyyyT..',
    '.zzyyyp...',
    '..zzyp....',
    '...zz.....',
  ],
  PHONE = ['PPP', 'PQP', 'PPP', 'PPP', 'QQQ'];

/** kol ile gömlek arasındaki kıvrım (siyah değil: küçük boyda mürekkep birikmesin) */
const FOLD = '#5c7db6';
const box = (x0: number, y0: number, x1: number, y1: number): Mask => {
  return (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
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

interface Pose {
  /** gövde ve başın kayması */
  body?: Pt;
  head?: Pt;
  face?: keyof typeof FACES | string;
  /** saç uçları bu kadar geride kalır (px) */
  sway?: number;
  /** ayak bilekleri (taban y = 45 için 42) ve dizin öne kırılması */
  feet?: [Pt, Pt];
  knee?: [number, number];
  /** telefon eli ve bardak eli (gövdeye göre değil, tuvalde); dirsek otomatik */
  left?: Pt;
  right?: Pt;
  /** bardak: elde, eğik, yok */
  cup?: 'hold' | 'tilt' | null;
  phone?: boolean;
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
/** omuzdan ele iki parça kol; dirsek `bend` kadar dışa */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, shade: boolean) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]],
    m = inLimb([s, e, h], 1.6);
  pad.spot(inLimb([s, e, h], 2.5), FOLD);
  pad.shape(
    m,
    shade ? P.shirtSh : P.shirt,
    [[shade ? P.shirt : P.stripe, inLimb([[s[0] - 0.6, s[1]], [e[0] - 0.6, e[1]], h], 0.6)]],
    0,
  );
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2],
    m = inLimb([hip, k, [foot[0], foot[1]]], 1.7);
  pad.shape(m, far ? P.jeansSh : P.jeans, far ? [] : [[P.jeansSh, lee(m, 1.1)]]);
  part(pad, foot[0] - 2, foot[1], BOOT);
}

function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28.5, 42],
      [33.5, 42],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    left = o.left ?? [24.5 + bx, 34.5 + by],
    right = o.right ?? [40.5 + bx, 31.5 + by],
    sway = o.sway ?? 0,
    locks = (map: string[], x: number) =>
      map.forEach((r, i) => pad.stamp(x + Math.round((sway * i) / 4), 26 + hy + i + 1, [r], K));
  o.under?.(pad);
  leg(pad, [33 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.4 + bx, 34.5 + by], fl, kl, false);
  if (o.cup === null) arm(pad, [36.5 + bx, 29.5 + by], right, [0.6, 0.8], true);
  part(pad, 24 + bx, 27 + by, TORSO);
  part(pad, 34 + bx - Math.sign(sway), 34 + by, BAG);
  // telefonlu kol
  arm(pad, [26 + bx, 29.5 + by], left, [-0.9, 0], false);
  if (o.phone !== false) part(pad, left[0] - 1.5, left[1], PHONE);
  pad
    .px(P.skin, Math.floor(left[0]) - 1, Math.floor(left[1]) + 1)
    .px(P.skin, Math.floor(left[0]) - 1, Math.floor(left[1]) + 2);
  // baş: tutamlar gömleğin üstüne iner
  const f = FACES[o.face ?? 'rest'];
  part(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => f[i] ?? r),
  );
  locks(LOCK_L, 25 + hx);
  locks(LOCK_R, 35 + hx);
  // bardaklı kol en önde
  if (o.cup !== null) {
    arm(pad, [36.8 + bx, 29.8 + by], right, [0.8, 1.6], true);
    const [x, y] = right.map(Math.floor);
    if (o.cup === 'tilt') part(pad, x - 1, y - 6, CUP_TILT);
    else part(pad, x, y - 8, CUP);
    for (const v of [0, 1])
      pad
        .px(P.skin, x, y + v)
        .px(P.skin, x + 1, y + v)
        .px(P.nail, x + 2, y + v);
  } else
    pad
      .px(P.skin, Math.floor(right[0]) + 1, Math.floor(right[1]))
      .px(P.skin, Math.floor(right[0]) + 1, Math.floor(right[1]) - 1)
      .px(P.nail, Math.floor(right[0]) + 2, Math.floor(right[1]) - 1);
  o.over?.(pad);
  return pad;
}
const drop = (pad: InkPad, x: number, y: number, c: string = P.latte) =>
    void pad.shape(box(x, y, x + 2, y + 2), c, [[P.cream, box(x, y, x + 1, y + 1)]]),
  cube = (pad: InkPad, x: number, y: number) =>
    void pad.shape(box(x, y, x + 2, y + 2), P.ice, [[P.iceSh, box(x + 1, y + 1, x + 2, y + 2)]]),
  /** dış kontur 1 px (parçaların kendi mürekkebi varsa ikinci kat binmez), mürekkep gölge yalnız altta: sağda kütle yok */
  still = (pad: InkPad) => {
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

// ---------- yürüyüş: temas, iniş, geçiş; sonra öbür ayak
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
    b = STEP[(i + 3) % 6],
    y = BOB[i];
  return {
    body: [0, y],
    head: [0, i % 3 === 1 ? 0 : 0],
    sway: -1 - (i % 3 === 0 ? 1 : 0),
    feet: [
      [30 + a[0], 42 + a[1]],
      [32 + b[0], 42 + b[1]],
    ],
    knee: [a[2], b[2]],
    // kol, bacağın tersine; bardak yürürken bir kare geriden gelir (dökülmesin)
    left: [24.5 - a[0] * 0.45, 35 + y - Math.abs(a[0]) * 0.12],
    right: [40.5 + (i % 3 === 0 ? 0.6 : 0), 31.5 + BOB[(i + 5) % 6]],
  };
};
// ---------- latte yayı: kolun savruluş yolunda büyüyen damlalar tek dalgada birleşir (düz kenar kazma gibi okunuyordu)
const arc = (pad: InkPad) => {
  const at = (a: number, r: number): Pt => [38 + r * Math.cos(a), 31 + r * Math.sin(a)],
    blob = (list: [number, number, number][]): Mask => {
      const m = list.map(([a, r, q]) => inOval(...at(a, r), q, q));
      return (x, y) => m.some((f) => f(x, y));
    },
    m = blob([
      [-1.38, 23, 1.3],
      [-1.24, 22.6, 1.8],
      [-1.08, 22.2, 2.3],
      [-0.92, 21.6, 2.8],
      [-0.76, 20.6, 3.3],
      [-0.6, 19.4, 3.5],
      [-0.44, 17.4, 2.8],
      [-0.66, 24.4, 1.9],
      [-0.44, 23.6, 2.3],
      [-0.24, 21.6, 1.9],
    ]);
  pad.shape(m, P.cream, [
    [P.latte, (x, y) => !m(x - 1.6, y + 1.8)],
    [
      P.tee,
      blob([
        [-1.02, 22.4, 0.9],
        [-0.88, 22, 1],
        [-0.72, 21.8, 1.1],
        [-0.56, 21.6, 0.9],
      ]),
    ],
  ]);
  drop(pad, 37, 6, P.cream);
  drop(pad, 41, 5, P.latte);
  cube(pad, 58, 9);
  drop(pad, 53, 5);
  drop(pad, 61, 28, P.cream);
};
const ATTACK: Pose[] = [
  // tartar → geriye kurulur → fırlatır → damlalar → el havada → bardaksız duruş → yeni bardak
  { body: [-1, 1], head: [0, 0], face: 'mad', sway: 0, right: [39, 27.5], knee: [-0.6, 0.6], left: [23, 34] },
  {
    body: [-3, 0],
    head: [0, 0],
    face: 'grit',
    sway: 1,
    feet: [
      [27, 42],
      [35, 40.4],
    ],
    knee: [0, 1.4],
    right: [38.5, 20],
    left: [21, 34],
  },
  {
    body: [3, 2],
    head: [1, 0],
    face: 'shout',
    sway: -2,
    feet: [
      [25, 42],
      [38, 42],
    ],
    knee: [0.4, 1.4],
    right: [44.5, 30.5],
    left: [22, 31],
    cup: 'tilt',
    under: arc,
  },
  {
    body: [3, 2],
    head: [1, 0],
    face: 'shout',
    sway: -2,
    feet: [
      [25, 42],
      [38, 42],
    ],
    knee: [0.4, 1.4],
    right: [45, 30],
    left: [22, 31.5],
    cup: null,
    over(pad) {
      cube(pad, 52, 18);
      cube(pad, 57, 25);
      drop(pad, 48, 14);
      drop(pad, 56, 11);
      drop(pad, 61, 18);
      drop(pad, 54, 30, P.cream);
    },
  },
  {
    body: [2, 1],
    face: 'mad',
    sway: -1,
    feet: [
      [26.5, 42],
      [37, 42],
    ],
    knee: [0.2, 0.8],
    right: [43, 32.5],
    left: [23, 33.5],
    cup: null,
  },
  { body: [0, 1], face: 'blink', right: [39.4, 35.5], cup: null, knee: [-0.3, 0.3] },
  { face: 'side', right: [40.5, 32.5] },
];
const HIT: Pose[] = [
  {
    body: [-2, 0],
    face: 'hurt',
    sway: 2,
    right: [39, 29],
    feet: [
      [27.5, 42],
      [34, 41],
    ],
  },
  {
    body: [-2, 1],
    head: [-1, 0],
    face: 'hurt',
    sway: 2,
    right: [40, 29],
    left: [22, 32.5],
    feet: [
      [27, 42],
      [35, 41],
    ],
    knee: [0, 1],
    over(pad) {
      drop(pad, 49, 13);
      drop(pad, 53, 17);
    },
  },
  { body: [-1, 1], face: 'mad', sway: 1, right: [39.8, 32], knee: [-0.3, 0.3] },
];
/** yerde: dik poz sola yatırılır (90°), taban çizgisine oturur; telefon kolu ve bardak ayrı */
function lying(o: { cup?: Pt; phone?: Pt; glow?: boolean; drops?: Pt[] }): InkFrame {
  const s = draw({ face: 'ko', cup: null, phone: false, left: [24.8, 36], right: [38.4, 36], sway: 0 }),
    pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1);
  // (x, y) → (y + 6, 45 − (x − 24)): baş solda
  for (let y = 8; y < 48; y++)
    for (let x = 20; x < 44; x++) {
      const c = s.d[y * 64 + x];
      if (c) pad.px(c, y + 6, 45 - (x - 24));
    }
  if (o.phone) {
    const [x, y] = o.phone;
    arm(pad, [36, 37], [x + 1.5, y + 5.5], [1, 0], false);
    part(pad, x - 1, y, ['PPPPP', 'PQPPP', 'QQQQQ']);
    pad.px(P.skin, x + 1, y + 3).px(P.skin, x + 2, y + 3);
  }
  if (o.cup) part(pad, o.cup[0], o.cup[1], CUP);
  for (const [x, y] of o.drops ?? []) drop(pad, x, y);
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () =>
    still(
      draw({ body: [-1, 0], face: 'hurt', sway: 1, right: [41, 27], left: [20.5, 28], knee: [-0.4, 0.4] }),
    ),
  () =>
    still(
      draw({
        body: [-5, 3],
        head: [-2, 1],
        face: 'hurt',
        sway: 3,
        cup: null,
        right: [39, 25],
        left: [17, 28],
        feet: [
          [28, 42],
          [36, 41],
        ],
        knee: [1.4, 2],
        over: (pad) => part(pad, 46, 10, CUP),
      }),
    ),
  () =>
    still(
      draw({
        body: [-8, 7],
        head: [-3, 1],
        face: 'ko',
        sway: 3,
        cup: null,
        right: [36, 31],
        left: [12.5, 32],
        feet: [
          [33, 42],
          [38.5, 41],
        ],
        knee: [1, 1.4],
        over: (pad) => part(pad, 47, 4, CUP),
      }),
    ),
  () => lying({ cup: [44, 14] }),
  () =>
    lying({
      cup: [52, 34],
      drops: [
        [50, 27],
        [60, 25],
      ],
    }),
  () => lying({ cup: [52, 34], phone: [27, 24] }),
  () => lying({ cup: [52, 34], phone: [27, 22] }),
];
const IDLE: Pose[] = [
  {},
  { head: [0, 1], right: [40.5, 32.5], sway: 0 },
  { head: [0, 1], body: [0, 0], right: [40.5, 32.5], left: [24.5, 36.5], face: 'side', sway: 0 },
  { right: [40.5, 32], face: 'blink' },
];
/** vurulmanın ilk karesi: bugünkü gibi düz açık siluet (mürekkep kontur kalır) */
const flash = (f: InkFrame): InkFrame => ({
  ...f,
  pixels() {
    const d = f.pixels();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) d.set([255, 250, 240], i);
    return d;
  },
});
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`pinar_${a}_${i}`, f]);
/** Bugünkü `PINAR_FRAMES` ile aynı 27 anahtar. */
export const PINAR_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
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
