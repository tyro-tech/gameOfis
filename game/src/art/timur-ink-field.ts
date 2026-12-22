import type { Pt } from './cel';
import { arm, flash, part, still, type SleeveTone } from './ibo-ink-field';
import { INK, InkPad, inLimb, lee, type InkFrame, type Mask } from './pinar-ink';
import { TIMUR_PAL as P } from './timur-ink-figure';

/**
 * Sensei Timur saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle
 * aynı). Eller arkada, sütun gibi. Saldırı (Avuç İçi): ayak ve gövde yerinden oynamaz, yalnız avuç çıkar; kravat ve sakal
 * savrulur. Yığılmaz, kalas gibi devrilir; çalan telefonunu bakmadan ters çevirir.
 */
const K: Record<string, string> = {
  k: '#15171c',
  a: P.whiteHi,
  b: P.white,
  B: P.whiteSh,
  p: P.rim,
  s: P.skin,
  S: P.skinSh,
  t: P.skinHi,
  w: '#fffaf0',
  E: '#22130c',
  r: P.lip,
  c: P.coat,
  C: P.coatSh,
  L: P.coatHi,
  i: P.shirt,
  I: P.shirtSh,
  T: P.tie,
  V: P.tieSh,
  H: P.tieHi,
  G: '#e6b422',
  n: '#7a6a44',
  j: '#403c56',
  J: '#2a273a',
  e: '#6b5048',
  f: '#2c2020',
  o: '#4a3630',
  d: P.dark,
  D: P.darkHi,
  q: P.screen,
  Q: P.screenSh,
  R: P.red,
  y: P.air,
  Y: P.airSh,
};
const BUN = ['..bbb..', '.aabbB.', '.abbBB.', '..HTV..'],
  HEAD = [
    '....abbbbbB....',
    '...abbbbbbBB...',
    '..aabBbbbBBBp..',
    '.aabssbbbssBBp.',
    '.absstssssssBB.',
    '.bbsssssssssBB.',
    '.baaaassaaaaBB.',
    '.bBBBBssBBBBSB.',
    'sskkkkstkkkkSSS',
    'tbswEwssSwEwSBS',
    '.bssssssSssssB.',
    '.bbaaaaaaaaaBB.',
    '..baaakkkaaaB..',
    '..bbaarrraBBB..',
    '...bbaaabbBB...',
  ],
  FACES: Record<string, Record<number, string>> = {
    calm: {},
    shut: { 8: 'sssssssstssSSSS', 9: 'tbskkksSskkkSBS' },
    open: { 9: 'tbswEEssSwEESBS', 10: '.bswwEsSswwESB.' },
    squint: {
      6: '.bsssssssssSBB.',
      7: '.baaaassaaaaBB.',
      9: 'tbsskksSskksSBS',
    },
  },
  /** sakalın göğsün ortasında biten ucu; ayrıca kayar */
  BEARD = ['.bbaaabBBB.', '..baaabBB..', '...baabB...', '...bbbB....', '....bB.....'],
  /** ceket kalçada biter (8 satır), altı pantolon: bacak 12 satır */
  TORSO = [
    '...cLiiTIiCc...',
    '..cLLciTIcCcC..',
    '..cLLciTIcCcC..',
    '..cLcciTVcCCC..',
    '..cccLcTcCCCC..',
    '..cnccLGcnCCC..',
    '..cccccccCCCC..',
  ],
  HEM = '..ccccc.CCCCC..',
  SHOE = ['offf.', 'eofff', 'eeeee'],
  FIST = ['.ss.', 'ssSs', 'sssS', '.SS.'],
  OPEN = ['.sSsS.', '.sSsSs', 'ssSsSs', 'sssssS', '.sssS.'],
  STRIKE = ['.ss.ss.', '.sSsSsS', '.sSsSsS', 'ssSsSsS', 'sssssSS', 'ssssssS', '.ssssS.', '..sSS..'],
  /** rüzgârda kravat (sola); sağa savrulurken aynası */
  FLY = ['.HTT......', 'HTTTTT....', '.VVTTTTTT.', '...VVVTTTT'],
  PUFF = ['.yy', 'yyY'],
  LIT = ['ddddddd', 'dqqqRRd', 'dqqqRRd', 'dQQqqqd', 'ddddddd'],
  DOWN = ['DDDDDDD', 'ddddddd', '.qqqqq.'],
  ARMS: SleeveTone = { near: [P.coat, P.coatHi], far: [P.coatSh, P.coat], fold: '#8a7a50' };

const put = (pad: InkPad, x: number, y: number, map: string[]) => part(pad, x, y, map, K),
  mirror = (m: string[]) => m.map((r) => [...r].reverse().join(''));
/** satırlar aşağı indikçe `b` px'e kadar yana kayar */
const drift = (m: string[], b: number) => {
  const off = m.map((_, i) => Math.round((b * (i + 1)) / m.length)),
    lo = Math.min(0, ...off),
    hi = Math.max(0, ...off);
  return { x: lo, map: m.map((r, i) => '.'.repeat(off[i] - lo) + r + '.'.repeat(hi - off[i])) };
};
interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  feet?: [Pt, Pt];
  knee?: Pt;
  /** sakal ucunun, eteğin ve topuzun kayması (px) */
  beard?: number;
  hem?: number;
  bun?: number;
  /** kravat rüzgârda: yön (−1 sola) ve satır */
  tie?: [1 | -1, number];
  /** çıkan avuç: el yeri ve haritası; verilmezse iki el de arkada */
  palm?: { at: Pt; map: string[]; bend?: Pt };
  /** kollar çizilmez (yatarken) */
  bare?: boolean;
  back?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const m = inLimb([hip, [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2], foot], 1.9);
  pad.shape(m, far ? K.J : K.j, far ? [] : [[K.J, lee(m, 1.2)]]);
  put(pad, foot[0] - 1.5, foot[1], SHOE);
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28, 42],
      [34, 42],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    near: Pt = [25.6 + bx, 29.8 + by],
    far: Pt = [37.2 + bx, 29.8 + by];
  o.back?.(pad);
  // eller arkada kavuşur: dirsekler gövdenin iki yanından eşit çıkar
  if (!o.bare) {
    if (!o.palm) arm(pad, far, [33.6 + bx, 34.6 + by], [3.9, 1.2], true, ARMS);
    arm(pad, near, [29.2 + bx, 34.6 + by], [-3.5, 1.2], false, ARMS);
  }
  leg(pad, [33.4 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29 + bx, 34.5 + by], fl, kl, false);
  const sway = Math.sign(o.hem ?? 0);
  put(pad, 24 + bx, 27 + by, [...TORSO, sway < 0 ? HEM.slice(1) : '.'.repeat(sway) + HEM]);
  pad.stamp(31 + bx + sway, 35 + by, ['k'], K);
  if (o.tie) {
    const [d, y] = o.tie;
    put(pad, d < 0 ? 16 + bx : 37 + bx, y + by, d < 0 ? FLY : mirror(FLY));
  }
  put(pad, 28 + hx + (o.bun ?? 0), 7 + hy, BUN);
  put(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => FACES[o.face ?? 'calm'][i] ?? r),
  );
  const tail = drift(BEARD, o.beard ?? 0);
  put(pad, 26 + hx + tail.x, 26 + hy, tail.map);
  // sakal başla, topuz saçla tek kütle: aradaki kontur silinir, topuzun bağı görünür
  pad.stamp(24 + hx, 25 + hy, [HEAD[14]], K);
  pad.stamp(28 + hx + (o.bun ?? 0), 10 + hy, [BUN[3]], K);
  if (o.palm) {
    const { at, map, bend } = o.palm;
    arm(pad, far, at, bend ?? [0, 0], false, ARMS);
    put(pad, at[0], at[1] - map.length / 2, map);
  }
  o.over?.(pad);
  return pad;
}
/** avucun önünde dışa açılan hilal; `gap` kırık */
const gust = (pad: InkPad, R: number, w: number, gap = false) => {
  const m: Mask = (x, y) => {
    const dy = (y - 28) * 0.8,
      a = Math.atan2(dy, x - 42),
      e = Math.abs(Math.hypot(x - 42, dy) - R);
    return Math.abs(a) < 0.72 && e < w * Math.cos(a * 1.4) && !(gap && Math.abs(Math.abs(a) - 0.26) < 0.07);
  };
  pad.shape(m, P.air, [[P.airSh, lee(m, 0.9, 0)]]);
};
const puffs = (pad: InkPad, a: number, b: number, up = 0) => {
  put(pad, a, 43 - up, PUFF);
  put(pad, b, 43 - up, mirror(PUFF));
};

// ---------- yürüyüş: kısa, ağır adım; temas, iniş, geçiş; sonra öbür ayak
const STEP: [number, number, number][] = [
    [3.6, 0, 0.4],
    [1.8, 0, 0.7],
    [-0.6, 0, 0],
    [-3.2, 0, 0.4],
    [-2.8, -1.8, 1.4],
    [1.2, -2, 1.8],
  ],
  BOB = [0, 1, 0, 0, 1, 0],
  LAG = [-1, -1, 0, -1, -1, 0];
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6];
  return {
    body: [0, BOB[i]],
    beard: LAG[i],
    hem: i % 3 === 0 ? -1 : 0,
    feet: [
      [29.6 + a[0], 42 + a[1]],
      [32.4 + b[0], 42 + b[1]],
    ],
    knee: [a[2], b[2]],
  };
};
const BLOW: Pose = {
    body: [0, 1],
    face: 'open',
    beard: -4,
    hem: -2,
    bun: -1,
    tie: [-1, 25],
    palm: { at: [47, 28], map: STRIKE },
  },
  ATTACK: Pose[] = [
    // avuç toplanır → çöker, toz kalkar → AVUÇ → yay açılır → iner → yerine döner
    { face: 'shut', beard: 1, palm: { at: [39.6, 30], map: FIST, bend: [1.6, 3] } },
    {
      body: [0, 1],
      face: 'shut',
      beard: 1,
      palm: { at: [36.6, 31.4], map: FIST, bend: [2.6, 3] },
      back: (pad) => puffs(pad, 21, 40),
    },
    {
      ...BLOW,
      back(pad) {
        gust(pad, 13.8, 1.3);
        gust(pad, 18.9, 0.8);
      },
    },
    { ...BLOW, beard: -3, bun: 0, tie: [-1, 27], back: (pad) => gust(pad, 18.6, 1.1, true) },
    { beard: -1, tie: [-1, 29], palm: { at: [43, 29.4], map: OPEN, bend: [0, 1.4] } },
    { beard: 1, palm: { at: [38.6, 34.6], map: FIST, bend: [2.4, 0.6] } },
  ];
const recoil: Pose = {
    body: [-1, 0],
    head: [-1, 0],
    face: 'squint',
    beard: 3,
    bun: 1,
    hem: 1,
    tie: [1, 25],
    feet: [
      [27, 42],
      [34, 42],
    ],
  },
  HIT: Pose[] = [recoil, recoil, { beard: 1 }];
const IDLE: Pose[] = [
  {},
  {},
  { body: [0, 1], face: 'shut', back: (pad) => puffs(pad, 21, 40) },
  { body: [0, 1], face: 'shut', back: (pad) => puffs(pad, 20, 41, 1) },
];

/** iç konturu düşürüp `f` ile yeniden yerleştirir (en yakın komşu); kontur `still` ile geri gelir */
function turn(src: InkPad, f: (x: number, y: number) => Pt): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1);
  for (let y = 0; y < 60; y++)
    for (let x = 0; x < 64; x++) {
      const [u, v] = f(x + 0.5, y + 0.5).map(Math.floor);
      if (u < 0 || v < 0 || u > 63 || v > 59) continue;
      const c = src.d[v * 64 + u];
      if (c && c !== INK) pad.d[y * 64 + x] = c;
    }
  return pad;
}
/** kalas gibi: ayak tabanından `a` radyan geriye */
const tip = (o: Pose, a: number, to: Pt): InkPad => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return turn(draw(o), (x, y) => [
    26 + (x - to[0]) * c - (y - to[1]) * s,
    45 + (x - to[0]) * s + (y - to[1]) * c,
  ]);
};
/** sırtüstü dümdüz: baş solda, sakal göğse yatar; `after` üstüne eller ve telefon */
const lie = (face: string, beard: number, after: (pad: InkPad) => void): InkPad => {
  const pad = turn(draw({ face, beard, bare: true, body: [-2, 0], head: [2, 0] }), (x, y) => [69 - y, x - 8]);
  after(pad);
  return pad;
};
const rest = (pad: InkPad, hand: Pt) => {
  arm(pad, [36, 41], hand, [0.6, 2], false, ARMS);
  put(pad, hand[0] - 1, hand[1] - 1.5, ['sss', 'sSS']);
};
const DEATH: (() => InkPad)[] = [
  () => draw({ body: [-1, 0], head: [-1, 0], face: 'squint', beard: 2, hem: 1 }),
  () => tip({ face: 'shut', beard: 2, hem: 1 }, 0.42, [30, 46]),
  () => tip({ face: 'shut', beard: 4, hem: 1, tie: [1, 25] }, 0.98, [38, 46.5]),
  () =>
    lie('shut', 3, (pad) => {
      rest(pad, [41, 37.5]);
      puffs(pad, 6, 56);
    }),
  () =>
    lie('shut', 0, (pad) => {
      put(pad, 36, 28, LIT);
      rest(pad, [41, 37.5]);
    }),
  () =>
    lie('calm', 0, (pad) => {
      put(pad, 36, 28, LIT);
      rest(pad, [42.5, 32]);
    }),
  () =>
    lie('shut', 0, (pad) => {
      put(pad, 36, 30, DOWN);
      rest(pad, [42.5, 30]);
    }),
];
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`timur_${a}_${i}`, f]);
const plain = (list: Pose[]) => list.map((o) => () => still(draw(o)));
/** Bugünkü `TIMUR_FRAMES` ile aynı 26 anahtar. */
export const TIMUR_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('idle', plain(IDLE)),
  ...named('walk', plain(STEP.map((_, i) => walk(i)))),
  ...named('attack', plain(ATTACK)),
  ...named(
    'hit',
    HIT.map((o, i) => () => (i ? still(draw(o)) : flash(still(draw(o))))),
  ),
  ...named(
    'death',
    DEATH.map((f) => () => still(f())),
  ),
]);
