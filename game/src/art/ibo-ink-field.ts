import type { Pt } from './cel';
import { IBO_PAL as P } from './ibo-ink-figure';
import { INK, InkPad, inLimb, inOval, inPoly, lee, type InkFrame, type Mask } from './pinar-ink';

/**
 * Demirbaş İbrahim saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları
 * bugünküyle aynı). Parçalar elle piksel haritası (baş, gövde, laptop, ayakkabı), kol ve bacak iskeletten: ikişer 3 px,
 * aynı boy. Yüz bu boyda elle yerleşti: düz kaş, yarım kapak, torba, 3 px ağız. Adam kıpırdamaz; kareler arasında yüz
 * değişmez, hareket koldan ve ekrandan gelir.
 */
const K: Record<string, string> = {
  k: INK,
  h: P.hair,
  m: P.hairMid,
  M: P.hairHi,
  g: P.gray,
  p: P.rim,
  s: P.skin,
  S: P.skinSh,
  t: P.skinHi,
  b: '#1d1512',
  v: P.lid,
  w: '#fffaf0',
  E: '#1d120e',
  u: P.bag,
  r: '#7a3f38',
  c: P.coat,
  C: P.coatSh,
  L: P.coatHi,
  T: P.shirtHi,
  B: P.shirt,
  D: P.shirtSh,
  Q: P.paper,
  j: '#41639c',
  J: '#2b4473',
  f: '#5a6478',
  F: '#3a4150',
  o: '#f2f0ea',
  O: '#c9c6d3',
  a: P.lapHi,
  l: P.lap,
  A: P.lapSh,
  n: P.pine,
  G: P.green,
  y: P.moss,
  Y: P.mint,
  W: '#ffffff',
};
const HEAD = [
    '....hhhhhhh....',
    '..hhmmhmMMhhh..',
    '..hmmhmMMhhhhp.',
    '..hmhhhhhhhhhp.',
    '..hmhhhhshhhhp.',
    '..hhttsssssShp.',
    '..gsttsssssSgp.',
    '.sgbbbsssbbbgS.',
    '.sgvvvsssvvvgS.',
    '.SgkkkssskkkgS.',
    '..swEwsSswEwS..',
    '..suuusSsuuuS..',
    '..ssssSSSsSSS..',
    '...sssrrrsSS...',
    '...ssssssSSS...',
    '....ssssSSS....',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali. Kaş hiç kıpırdamaz. */
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    blink: { 9: '.SgvvvsssvvvgS.', 10: '..skkksSskkkS..' },
  },
  /** başı öne düşmüş: tepesi ve kır şakaklar */
  DOWN = [
    '...hhhhhhh...',
    '.hhmmmhhhhhh.',
    'hhmMMmmhhhhhp',
    'hmMMmhhhhhhhp',
    'hhmhhhhhhhhhp',
    'ghhhhhhhhhhhg',
    'sghhhhhhhhhgS',
    '.ssghhhhhgSS.',
  ],
  TORSO = [
    '....cTnnnTC....',
    '..ccLkTBTkcCC..',
    '..cLLLTBDcCCC..',
    '..ccLLBBDcQkQ..',
    '..cccLBBDcQkQ..',
    '..cccLBBDcCCC..',
    '..cccLBBDcCCC..',
    '..ccckBBDkCCC..',
  ],
  HEM = ['cccc.....CCCC', 'ccc.......CCC'],
  SHOE = ['fFFF.', 'fFFFF', 'ooooO'],
  /** otururken taban bize dönük */
  SOLE = ['fFoo', 'fFoO', 'FFoO', 'FFOO'],
  /** kapalı laptop: koltuk altında, yeşil ışığı yanar */
  SIDE = ['aaaaaaaaa', 'lllllllll', 'llllllllA', 'lGlllllAA', 'AAAAAAAAA'],
  /** avuçta yatay */
  FLAT = ['.aaaaaaaaaa', 'lllllllllA.', 'AAGAAAAAA..'],
  /** kapak yarım */
  HALF = ['......aaaaa', '...aalllllA', '..annnnnnA.', 'lkkkkkkkA..', 'AAAAAAAAA..'],
  OPEN = [
    '...aaaaaaaa',
    '...annnnnnA',
    '..annnnnnA.',
    '..annnnnnA.',
    '.annnnnnA..',
    '.aAAAAAAA..',
    'lkAkAkAkA..',
    'AAAAAAAAA..',
  ],
  LIT = ['', '...anGGGynA', '..annGGynA.', '..anYYYnnA.', '.annyyynA..'],
  HOT = ['...YYYYYYYY', '...YYyyyYYA', '..YWWWWYYA.', '..YYyyyyYA.', '.YYYyyYYA..'],
  /** göğse bastırılmış kapak */
  CHEST = [
    'aaaaaaaaaaaaa',
    'lllllllllllll',
    'llQkQllllllGA',
    'llQkQlllllllA',
    'llllllllllllA',
    'llllllllllllA',
    'AAAAAAAAAAAAA',
  ];
type Screen = 'off' | 'lit' | 'hot';
const open = (s: Screen): string[] =>
  OPEN.map((r, i) => (s === 'off' ? r : (s === 'lit' ? LIT : HOT)[i] || r));

/** kol ile ceket arasındaki kıvrım (siyah değil: küçük boyda mürekkep birikmesin) */
const FOLD = '#5f3f22';
/** Harita, çevresine 1 px mürekkeple basılır (altındaki parçadan ayrılır). */
export function part(pad: InkPad, x: number, y: number, map: string[], key: Record<string, string> = K) {
  x = Math.round(x);
  y = Math.round(y);
  map.forEach((r, v) =>
    [...r].forEach((q, u) => {
      if (!key[q]) return;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!key[map[v + b]?.[u + a]]) pad.px(INK, x + u + a, y + v + b);
    }),
  );
  pad.stamp(x, y, map, key);
}
const hand = (pad: InkPad, [x, y]: Pt) => part(pad, x - 1, y - 0.5, ['ts', 'sS']);

interface Pose {
  /** gövde ve başın kayması */
  body?: Pt;
  head?: Pt;
  face?: 'rest' | 'blink';
  /** ceket eteği bu kadar geride kalır (px) */
  sway?: number;
  /** ayak bilekleri (taban y = 45 için 42) ve dizin kırılması */
  feet?: [Pt, Pt];
  knee?: Pt;
  /** laptop: koltuk altında, göğse bastırılmış ya da `item` çizer */
  lap?: 'side' | 'hug' | null;
  /** laptopun ışığı sönük (bekleyişte yanıp söner) */
  dim?: boolean;
  /** sol el (laptop koltuk altında değilken) ve sağ el; sağ el verilmezse cepte */
  left?: Pt;
  right?: Pt;
  bend?: Pt;
  under?(pad: InkPad): void;
  /** avuçtaki laptop: sağ elden önce */
  item?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
/** kolun renkleri: taban, leke ve gövdeden ayıran kıvrım */
export interface SleeveTone {
  near: [string, string];
  far: [string, string];
  fold: string;
}
const COAT_ARM: SleeveTone = { near: [P.coat, P.coatHi], far: [P.coatSh, P.coat], fold: FOLD };
/** omuzdan ele iki parça kol; dirsek `bend` kadar dışa */
export function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, shade: boolean, c: SleeveTone = COAT_ARM) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]];
  pad.spot(inLimb([s, e, h], 2.5), c.fold);
  pad.shape(
    inLimb([s, e, h], 1.6),
    (shade ? c.far : c.near)[0],
    [[(shade ? c.far : c.near)[1], inLimb([[s[0] - 0.7, s[1] - 0.3], [e[0] - 0.7, e[1] - 0.3], h], 0.6)]],
    0,
  );
}
const thigh = (pad: InkPad, p: Pt[], far: boolean) => {
  const m = inLimb(p, 1.75);
  pad.shape(m, far ? K.J : K.j, far ? [] : [[K.J, lee(m, 1.1)]]);
};
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  thigh(pad, [hip, [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2], foot], far);
  part(pad, foot[0] - 1.5, foot[1], SHOE);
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
    lap = o.lap === undefined ? 'side' : o.lap;
  o.under?.(pad);
  leg(pad, [33.2 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false);
  if (lap === 'side') part(pad, 16 + bx, 30 + by, o.dim ? SIDE.map((r) => r.replace('G', 'y')) : SIDE);
  part(pad, 25 + bx + (o.sway ?? 0), 35 + by, HEM);
  part(pad, 24 + bx, 27 + by, TORSO);
  if (o.right) {
    if (lap !== 'hug') arm(pad, [37 + bx, 29.8 + by], o.right, o.bend ?? [0.6, 1.4], true);
  } else if (lap !== 'hug') arm(pad, [37.2 + bx, 29.8 + by], [36.6 + bx, 35.6 + by], [2, 0], true);
  if (lap === 'side') {
    arm(pad, [25 + bx, 29.6 + by], [24.4 + bx, 35.4 + by], [-1, 0], false);
    hand(pad, [24 + bx, 36 + by]);
  }
  part(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => FACES[o.face ?? 'rest'][i] ?? r),
  );
  if (lap === 'hug') {
    part(pad, 27 + bx, 28 + by, CHEST);
    arm(pad, [25 + bx, 29.8 + by], [32 + bx, 36 + by], [-3, 2.2], false);
    hand(pad, [33.6 + bx, 35.4 + by]);
    arm(pad, [39 + bx, 30.6 + by], [37.6 + bx, 35.4 + by], [1.8, 0.4], true);
    hand(pad, [36.4 + bx, 34.4 + by]);
  }
  o.item?.(pad);
  if (o.right && lap !== 'hug') hand(pad, o.right);
  if (lap === null && o.left) {
    arm(pad, [25 + bx, 29.8 + by], o.left, o.bend && !o.right ? o.bend : [-1.2, 1.6], false);
    hand(pad, o.left);
  }
  o.over?.(pad);
  return pad;
}
/** dış kontur 1 px (parçaların kendi mürekkebi varsa ikinci kat binmez), mürekkep gölge yalnız altta: sağda kütle yok */
export const still = (pad: InkPad) => {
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

// ---------- eski kod: koyu zeminde bir satır dolu bir satır boş, yazı yok
const CODE = ['GGGG.yyy.YY.GGG.yy.', 'yy.GGG.Y.GGGGG.yyyy.', 'GG.YYY.yyyy.GGG.W.y.'];
const code = (pad: InkPad, m: Mask) =>
  pad.shape(
    m,
    P.pine,
    ['G', 'y', 'Y', 'W'].map((c): [string, Mask] => [
      K[c],
      (x, y) => {
        const v = Math.floor(y),
          r = CODE[((v >> 1) + 9) % 3];
        return v % 2 === 0 && r[(Math.floor(x) + v * 5) % r.length] === c;
      },
    ]),
    0,
  );
const bit = (pad: InkPad, x: number, y: number, n: number, c: string) => part(pad, x, y, [c.repeat(n)]);
/** ekrandan yere dökülen satırlar */
const fall = inPoly([
  [45, 32],
  [51, 32],
  [53, 39],
  [57, 46],
  [41, 46],
  [44, 40],
]);
const either =
  (...m: Mask[]): Mask =>
  (x, y) =>
    m.some((f) => f(x, y));

// ---------- yürüyüş: temas, iniş, geçiş; sonra öbür ayak. Üst beden dimdik, yalnız etek geride kalır
const STEP: [number, number, number][] = [
    [4.2, 0, 0.6],
    [2.3, 0, 0.9],
    [-0.5, 0, 0],
    [-3.8, 0, 0.6],
    [-3.3, -2.2, 1.6],
    [1.4, -2.4, 2],
  ],
  BOB = [0, 1, 0, 0, 1, 0];
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6];
  return {
    body: [0, BOB[i]],
    sway: i % 3 === 0 ? -1 : 0,
    feet: [
      [30 + a[0], 42 + a[1]],
      [32 + b[0], 42 + b[1]],
    ],
    knee: [a[2], b[2]],
  };
};
/** avuçtaki laptopun elden kayması */
const palm = (map: string[], dy: number) => (pad: InkPad) => part(pad, 40, 32 - map.length + dy, map);
const PALM: Pt = [43, 33];
const ATTACK: Pose[] = [
  // yaka düzeltilir → kapak aralanır → parmak kalkar → TUŞ → kod ayağa yayılır → kapak iner → duruş
  { lap: null, right: PALM, left: [29.4, 29.4], face: 'blink', item: palm(FLAT, 0) },
  { lap: null, right: PALM, left: [29.4, 29.4], item: palm(HALF, 0) },
  {
    lap: null,
    right: PALM,
    left: [20.4, 25],
    item: palm(open('lit'), 0),
    over: (pad) => part(pad, 20, 21, ['t', 's', 's', 's']),
  },
  {
    lap: null,
    right: PALM,
    left: [40, 29.4],
    under(pad) {
      code(pad, either(fall, inOval(46, 47, 14, 3.6)));
      const star = (q: number): Mask =>
        inPoly(
          Array.from({ length: 16 }, (_, i): Pt => {
            const a = (i / 16) * Math.PI * 2 - 1.37,
              r = q * (i % 2 ? 0.62 : 1);
            return [47 + r * Math.cos(a), 25.5 + r * Math.sin(a) * 1.08];
          }),
        );
      pad.shape(star(14), P.green, [
        [P.mint, star(11)],
        ['#ffffff', star(8)],
      ]);
    },
    item: palm(open('hot'), 0),
  },
  {
    lap: null,
    right: PALM,
    left: [40, 29.4],
    under: (pad) => code(pad, either(fall, inOval(33, 47.4, 28, 4.4))),
    item: palm(open('hot'), 0),
    over(pad) {
      bit(pad, 54, 21, 4, 'G');
      bit(pad, 56, 27, 3, 'Y');
      bit(pad, 6, 37, 4, 'G');
      bit(pad, 11, 33, 3, 'Y');
    },
  },
  {
    lap: null,
    right: PALM,
    left: [38, 30.4],
    face: 'blink',
    item: palm(HALF, 0),
    under(pad) {
      bit(pad, 11, 46, 5, 'y');
      bit(pad, 20, 49, 6, 'G');
      bit(pad, 39, 49, 5, 'y');
      bit(pad, 48, 46, 5, 'G');
    },
  },
  {},
];
const HIT: Pose[] = [
  {
    body: [-2, 0],
    lap: 'hug',
    face: 'blink',
    feet: [
      [27, 42],
      [34, 41],
    ],
  },
  {
    body: [-2, 1],
    lap: 'hug',
    face: 'blink',
    feet: [
      [27, 42],
      [34.6, 41],
    ],
    knee: [0, 1],
  },
  { body: [-1, 0], lap: 'hug' },
];
/** yerde: sırtı dik, bacaklar uzanmış, laptop kucakta. `down`: alnı klavyede */
function sit(screen: Screen, o: { face?: Pose['face']; sink?: number; down?: boolean } = {}): InkFrame {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    y = o.sink ?? 0;
  if (o.down) code(pad, inOval(38, 47.4, 24, 3.8));
  part(pad, 21, 36 + y, TORSO.slice(0, 9 - y));
  thigh(
    pad,
    [
      [31, 42],
      [39, 37.6],
      [46, 42],
    ],
    true,
  );
  part(pad, 47, 40, SOLE);
  thigh(
    pad,
    [
      [29, 43],
      [36, 39.6],
      [43, 43],
    ],
    false,
  );
  part(pad, 44, 42, SOLE);
  const lap = open(screen);
  if (o.down) {
    part(pad, 38, 28, lap);
    part(pad, 28, 29, DOWN);
    arm(pad, [23, 39 + y], [36, 38.4], [-1, 2.6], false);
    hand(pad, [37, 38]);
    return still(pad);
  }
  part(
    pad,
    21,
    20 + y,
    HEAD.map((r, i) => FACES[o.face ?? 'rest'][i] ?? r),
  );
  part(pad, 36, 30, lap);
  arm(pad, [22.4, 38.6 + y], [34, 38.6], [-1, 2.4], false);
  hand(pad, [35, 37.6]);
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () => still(draw({ lap: 'hug', body: [-1, 0] })),
  () =>
    still(
      draw({
        lap: 'hug',
        body: [-3, 3],
        feet: [
          [28, 42],
          [35, 42],
        ],
        knee: [2, 2.6],
      }),
    ),
  () =>
    still(
      draw({
        lap: 'hug',
        body: [-5, 7],
        face: 'blink',
        feet: [
          [33, 42],
          [40, 41],
        ],
        knee: [1.4, 1.6],
      }),
    ),
  () => sit('off', { face: 'blink' }),
  () => sit('lit'),
  () => sit('lit', { face: 'blink', sink: 1 }),
  () => sit('hot', { down: true, sink: 1 }),
];
const IDLE: Pose[] = [{}, { head: [0, 1], dim: true }, { head: [0, 1], face: 'blink', dim: true }, {}];
/** vurulmanın ilk karesi: bugünkü gibi düz açık siluet (mürekkep kontur kalır) */
export const flash = (f: InkFrame): InkFrame => ({
  ...f,
  pixels() {
    const d = f.pixels();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) d.set([255, 250, 240], i);
    return d;
  },
});
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`ibo_${a}_${i}`, f]);
const plain = (list: Pose[]) => list.map((o) => () => still(draw(o)));
/** Bugünkü `IBO_FRAMES` ile aynı 27 anahtar. */
export const IBO_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('idle', plain(IDLE)),
  ...named('walk', plain(STEP.map((_, i) => walk(i)))),
  ...named('attack', plain(ATTACK)),
  ...named(
    'hit',
    HIT.map((o, i) => () => (i ? still(draw(o)) : flash(still(draw(o))))),
  ),
  ...named('death', DEATH),
]);
