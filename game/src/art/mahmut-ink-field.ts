import type { Pt } from './cel';
import { INK, InkPad, inLimb, inPoly, lee, type InkFrame } from './pinar-ink';
import { MAHMUT_PAL as P } from './mahmut-ink-figure';

/**
 * EYT Mahmut'un saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle
 * aynı). Baş, gövde, gazete, faks ve ayakkabı bu boyda elle yerleşen piksel haritaları; kollar ve bacaklar iskeletten
 * (iki yan aynı boy ve kalınlık). Kilo gövde haritasında: göbek omuzdan geniş, baş ve kollar öbür personalarla aynı.
 */
const PANTS = '#4f5a74',
  PANTS_SH = '#343c50',
  SHOE = '#96592c',
  SHOE_SH = '#5f3418';
/** harf → renk */
const K: Record<string, string> = {
  k: INK,
  h: P.hair,
  m: P.hairMid,
  M: P.hairHi,
  p: P.rim,
  s: P.skin,
  S: P.skinSh,
  H: P.skinHi,
  x: P.stub,
  X: P.stubSh,
  b: '#241a26',
  w: '#fffaf0',
  E: '#23110d',
  i: '#8f4d28',
  r: '#8c3d3a',
  D: '#5a1a22',
  c: P.shirt,
  C: P.shirtSh,
  t: P.shirtHi,
  W: P.collar,
  V: P.collarSh,
  B: '#2e2a35',
  g: '#ffcf4a',
  u: P.pen,
  o: SHOE,
  O: SHOE_SH,
  l: '#c98a50',
  // gazete, faks
  P: P.paper,
  q: P.paperSh,
  G: P.line,
  K: P.head,
  A: P.banner,
  '1': P.fax,
  '2': P.faxMid,
  '3': P.faxSh,
  '4': P.rub,
  '5': P.rubHi,
  R: P.red,
  T: P.redHi,
  z: P.redSh,
  L: P.lcdHi,
};

/** baş 15×15: iki kulak dahil; saç geriye taranmış, sol kaş düz, sağ kaş yukarıda kavisli; ağız üç piksel */
const HEAD = [
    '....hhhhhhh....',
    '..hhMMhmmhmhp..',
    '.hhMMhmmhmmhhp.',
    '.hmMhhmmhmmhhp.',
    '.hmhHHsssssshh.',
    '.hhHHsssbbbshh.',
    '.hsbbbsssssbSh.',
    'sSssssssssssSSp',
    'sSkkkksskkkkSSp',
    'sSswEisswEisSSp',
    '.xsssssSSsssSk.',
    '.xxssssssssxXk.',
    '.xxxsssssrxxXk.',
    '..xxsssrrxxXk..',
    '...xxxxxxXXk...',
  ],
  LEVEL = { 5: '.hhHHssssssshh.', 6: '.hsbbbssbbbsSh.' },
  MAD = { 5: '.hhHHssssssshh.', 6: '.hsbbssssbbsSh.', 7: 'sSssbbssbbssSSp' },
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    /** perdeler inik */
    calm: { ...LEVEL, 8: 'sSssssssssssSSp', 9: 'sSkkkksskkkkSSp' },
    side: { 9: 'sSswwEsswwEsSSp' },
    /** basarken: gözü karşıda, iki kaş alçak */
    dead: { ...LEVEL, 9: 'sSswwEsswwEsSSp' },
    grit: { ...MAD, 9: 'sSswwEsswwEsSSp', 12: '.xxxskkkksxxXk.', 13: '..xxswwwsxxXk..' },
    hurt: {
      ...MAD,
      8: 'sSskssssssksSSp',
      9: 'sSsskksskksSSSp',
      12: '.xxxssrrssxxXk.',
      13: '..xxsrDDsxxXk..',
    },
    ko: {
      ...LEVEL,
      8: 'sSssssssssssSSp',
      9: 'sSkkkksskkkkSSp',
      12: '.xxxssssssxxXk.',
      13: '..xxssrrsxxXk..',
    },
  },
  /** gövde 17×10: omuz 13, göbek 17 ve kemerin üstüne taşar */
  TORSO = [
    '....cWWsSWWc.....',
    '..ctcWWsSWVccccC.',
    '.cttccWWWVccuccC.',
    '.cttcccVcccccccCC',
    'cctccccccccccccCC',
    'cctttcccccccccccC',
    'ccttccccVcccccccC',
    'ccccccccccccccCCC',
    '.CCccccccccccCCC.',
    '..BCCCCCCCCCCBB..',
  ],
  SHOES = ['.ooO..', 'olooOO', 'OOOOOO'],
  /** katlı gazete: bant, manşet, fotoğraf, sütun; yazı yok */
  NEWS = [
    '.PPPPPPPPq',
    '.PAAAAAAPq',
    '.PAAAAAAPq',
    '.PPPPPPPPq',
    'PKKKKKKPq.',
    'PPPPPPPPq.',
    'PGGGPKKKq.',
    'PPPPPKGKq.',
    'PGGGPKKKq.',
    'PPPPPPPPq.',
    'PGGGGGGPq.',
    'qqqqqqqqq.',
  ],
  /** köşesi rüzgârda */
  NEWS_FLAP = ['.PPPPPP.qq', '.PAAAAAqqq', '.PAAAAAAPq', ...NEWS.slice(3)],
  /** yan yatmış gazete (havada, düşerken) */
  NEWS_FLAT = [
    '...PPPPPPP...',
    '.PPPAAAAAPPq.',
    'PPAAPPPPPPKKq',
    'PPPPGGGGPKKPq',
    '.PPGPPPPPPPq.',
    '..qqqqqqqqq..',
  ],
  /** açık gazete: sırtı yukarıda, iki sayfa yana düşer (yüzün üstünde) */
  TENT = [
    '.......PP.......',
    '....PPPPqqqq....',
    '..PPPAAPqAAqqq..',
    'PPPAAPPPqqqAAqqq',
    'PPPPGGGPqGGGqqqq',
    'PPGGGPPPqqqGGGqq',
    'PPPPGGGPqGGGqqqq',
    'PGGGPPq..qqqGGGq',
    'PPPq........qqqq',
  ],
  /** faks: solda kırmızı tuş, arkada kâğıt yuvası, sağda ahize, önde yeşil ışık */
  FAX = [
    '......33333.44..',
    '.RTR..22222.454.',
    'zRRRz11111114444',
    '1111111111224454',
    '1111111112224443',
    '2222222222222333',
    '2131313132222333',
    '222222222LL22333',
    '2131313132222333',
    '.33333333333333.',
  ],
  FAX_ON = [FAX[0], '......22222.454.', 'zRTRz11111114444', ...FAX.slice(3)];

/** kol ile gömlek arasındaki kıvrım: siyah değil, kumaşın koyusu */
const FOLD = '#8a7449';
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
/** omuzdan ele iki parça kol; dirsek `bend` kadar dışa; ucunda 1 px açık manşet, 2×2 el */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far = false, point = false) {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]],
    m = inLimb([s, e, h], 1.8);
  pad.spot(inLimb([s, e, h], 2.8), FOLD);
  pad.shape(
    m,
    far ? P.shirtSh : P.shirt,
    [[far ? P.shirt : P.shirtHi, inLimb([[s[0] - 0.7, s[1] - 0.3], [e[0] - 0.7, e[1] - 0.3], h], 0.7)]],
    0,
  );
  const L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
    d: Pt = [(h[0] - e[0]) / L, (h[1] - e[1]) / L];
  pad.shape(
    inLimb(
      [
        [h[0] + d[0] * 0.4, h[1] + d[1] * 0.4],
        [h[0] + d[0] * 0.8, h[1] + d[1] * 0.8],
      ],
      1.5,
    ),
    P.collar,
    [],
    0,
  );
  const x = Math.floor(h[0] + d[0] * 2.6 - 0.5),
    y = Math.floor(h[1] + d[1] * 2.6 - 0.5);
  part(pad, x, y, point ? ['s..', 's..', 'sss', 'sSS'] : ['ss', 'sS']);
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2],
    m = inLimb([hip, k, foot], 2);
  pad.shape(m, far ? PANTS_SH : PANTS, far ? [] : [[PANTS_SH, lee(m, 1.2)]]);
  part(pad, foot[0] - 2.4, foot[1], SHOES);
}

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  feet?: [Pt, Pt];
  knee?: [number, number];
  /** göbek gövdeyi geriden izler (px, dikey) */
  sag?: number;
  /** eller tuvalde: yakın (tespih), uzak (gazete ya da faks) */
  left?: Pt;
  right?: Pt;
  bend?: Pt;
  /** gazete: elde, köşesi kalkık, koltuk altında, yok */
  news?: 'up' | 'flap' | 'tuck' | null;
  fax?: 'up' | 'on' | null;
  /** tespih sallanması (px); null = yok */
  beads?: number | null;
  /** yakın kol: önde (varsayılan), havada parmak, yok */
  near?: 'point' | 'press' | null;
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const beads = (pad: InkPad, x: number, y: number, sway: number) => {
  for (let i = 0; i < 5; i++) {
    const u = Math.round(x + (sway * i) / 3);
    for (const a of [-1, 1, 2]) if (!pad.d[(y + i) * pad.w + u + a]) pad.px(INK, u + a, y + i);
    pad.px(i % 2 ? P.bead : P.beadHi, u, y + i).px(P.bead, u + 1, y + i);
  }
  pad.px(INK, Math.round(x + (sway * 5) / 3), y + 5).px(INK, Math.round(x + (sway * 5) / 3) + 1, y + 5);
};

function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = o.body ?? [0, 0],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28.4, 43],
      [35.4, 43],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    left = o.left ?? [21.6 + bx, 34 + by],
    right = o.right ?? [42.5 + bx, 30 + by],
    sag = Math.round(o.sag ?? 0);
  o.under?.(pad);
  leg(pad, [(fl[0] > fr[0] ? 33.4 : 35) + bx, 35 + by], fr, kr, true);
  leg(pad, [(fl[0] > fr[0] ? 31 : 29.4) + bx, 35 + by], fl, kl, false);
  // uzak kol gövdenin arkasından çıkar
  const farArm = () => arm(pad, [39.6 + bx, 28.4 + by], right, [0.4, 1.8], true);
  if (!o.fax && !o.news) farArm();
  part(pad, 24 + bx, 25 + by, sag ? [...TORSO.slice(0, 5), TORSO[4], ...TORSO.slice(5)] : TORSO);
  if (o.news === 'tuck') {
    part(pad, 21 + bx, 30 + by, ['PPPPPPPq', 'AAAAAAPq', 'PPPPPPPq', 'KKKKPPPq']);
  }
  const f = FACES[o.face ?? 'rest'];
  part(
    pad,
    24 + hx,
    10 + hy,
    HEAD.map((r, i) => f[i] ?? r),
  );
  const [rx, ry] = right.map(Math.floor);
  if (o.fax) {
    farArm();
    part(pad, rx - 2, ry - 9, o.fax === 'on' ? FAX_ON : FAX);
    // tutan elin parmakları altta
    pad.stamp(rx + 1, ry + 1, ['sss', 'SSS'], K);
    for (const [u, v] of [
      [0, 1],
      [0, 2],
      [4, 1],
      [4, 2],
      [1, 3],
      [2, 3],
      [3, 3],
    ])
      pad.px(INK, rx + u, ry + v);
  } else if (o.news === 'up' || o.news === 'flap') {
    farArm();
    part(pad, rx + 1, ry - 11, o.news === 'flap' ? NEWS_FLAP : NEWS);
    // parmaklar kenarın önünde
    pad.stamp(rx + 1, ry - 3, ['ss', 'sS', 'ss'], K);
    for (const v of [-4, 0]) pad.px(INK, rx + 1, ry + v).px(INK, rx + 2, ry + v);
    for (const v of [-3, -2, -1]) pad.px(INK, rx + 3, ry + v);
  }
  if (o.near !== null) {
    if (o.beads !== null && o.beads !== undefined)
      beads(pad, Math.floor(left[0]) - 1, Math.floor(left[1]) + 3, o.beads);
    arm(pad, [25.4 + bx, 28.6 + by], left, o.bend ?? [-1.2, 0], false, o.near === 'point');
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
const IDLE: Pose[] = [
  { news: 'up', beads: 0 },
  { news: 'up', beads: 0, head: [0, 1], right: [42.5, 31] },
  { news: 'up', beads: 1, head: [0, 1], right: [42.5, 31], left: [21.6, 33], face: 'calm' },
  { news: 'flap', beads: 0, right: [42.5, 30.4], left: [21.6, 33.4], face: 'side' },
];
const STEP: [number, number, number][] = [
    [4.5, 0, 0.6],
    [2.5, 0, 0.9],
    [-0.5, 0, 0],
    [-4, 0, 0.6],
    [-3.5, -2.2, 1.6],
    [1.5, -2.4, 2],
  ],
  BOB = [0, 1, -1, 0, 1, -1];
/** ağır ama dik: gazete önde durur, yakın kol ve tespih sallanır */
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6],
    y = BOB[i],
    // 6. karede kalkan yakın ayak yerdekinin önüne geçer; ayrılmazsa ikisi tek ayak okunur
    gap = i === 5 ? 2 : 0;
  return {
    body: [0, y],
    news: i % 3 === 1 ? 'flap' : 'up',
    feet: [
      [30.4 + a[0] + gap, 43 + a[1]],
      [32.6 + b[0] - gap, 43 + b[1]],
    ],
    knee: [a[2], b[2]],
    left: [21.8 - a[0] * 0.5, 34 + y - Math.abs(a[0]) * 0.16],
    beads: a[0] > 1 ? 1 : a[0] < -1 ? -1 : 0,
    right: [42.5, 30 + BOB[(i + 5) % 6]],
  };
};

// ---------- faks kâğıdı
/** `p` boyunca akan şerit; kenarları koyu, enine baskı satırlı; `turn` dizininden sonrası arka yüz */
function ribbon(pad: InkPad, p: Pt[], r: number, turn = 99) {
  const rail = (s: 1 | -1) =>
      p.map(([x, y], i): Pt => {
        const a = p[Math.max(0, i - 1)],
          b = p[Math.min(p.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [x - ((b[1] - a[1]) / l) * r * s, y + ((b[0] - a[0]) / l) * r * s];
      }),
    A = rail(1),
    B = rail(-1),
    piece = (i0: number, i1: number, dark: boolean) => {
      if (i1 <= i0) return;
      const m = inPoly([...A.slice(i0, i1 + 1), ...B.slice(i0, i1 + 1).reverse()]);
      pad.shape(m, dark ? P.paperSh : P.paper, dark ? [] : [[P.paperSh, lee(m, 1)]]);
      for (let i = i0 + 1; i < i1; i++) {
        const q = (t: number): Pt => [A[i][0] + (B[i][0] - A[i][0]) * t, A[i][1] + (B[i][1] - A[i][1]) * t];
        pad.spot(inLimb([q(0.26), q(i % 2 ? 0.74 : 0.6)], 0.5), dark ? P.head : P.line, [P.paper, P.paperSh]);
      }
    },
    cut = Math.min(turn, p.length - 1);
  piece(0, cut, false);
  piece(cut, p.length - 1, true);
}
const SCRAPS = [
    ['PPPPq', 'PGGPq', '.qqqq'],
    ['.PPP.', 'PGGPq', '.qqq.'],
    ['..PPq', '.PGPq', 'PPq..'],
  ],
  scrap = (pad: InkPad, x: number, y: number, k = 0) => part(pad, x, y, SCRAPS[k]);

/** gazete koltuk altına, faks öne, parmak havaya; tuşa iner, kâğıt başının üstüne fırlar ve kopar */
const ATTACK: Pose[] = [
  {
    body: [0, 1],
    face: 'calm',
    news: 'tuck',
    fax: 'up',
    right: [42.5, 34],
    left: [30, 33],
    bend: [-1.6, 1.4],
  },
  {
    body: [-1, 0],
    face: 'calm',
    news: 'tuck',
    fax: 'up',
    right: [42.5, 33],
    left: [19.6, 19],
    bend: [-2.6, 1.6],
    near: 'point',
    feet: [
      [27, 43],
      [36, 42.4],
    ],
  },
  {
    body: [-1, -1],
    face: 'calm',
    news: 'tuck',
    fax: 'up',
    right: [42.5, 32],
    left: [19.8, 15.6],
    bend: [-2.6, 1.4],
    near: 'point',
    feet: [
      [27, 43],
      [36.4, 41.6],
    ],
    knee: [0, 1],
  },
  {
    body: [2, 1],
    head: [1, 0],
    face: 'dead',
    news: 'tuck',
    fax: 'on',
    right: [45.5, 35],
    left: [41.6, 26],
    bend: [-1, 2.6],
    near: 'press',
    feet: [
      [25.4, 43],
      [38.6, 43],
    ],
    knee: [0.3, 1],
    under: (pad) =>
      ribbon(
        pad,
        [
          [52, 28],
          [52, 24.6],
          [52, 21],
          [53, 17.4],
          [55.6, 14.8],
          [59, 14.4],
        ],
        3,
      ),
  },
  {
    body: [2, 1],
    head: [1, 0],
    face: 'side',
    news: 'tuck',
    fax: 'on',
    right: [45.5, 35],
    left: [41.6, 26],
    bend: [-1, 2.6],
    near: 'press',
    feet: [
      [25.4, 43],
      [38.6, 43],
    ],
    knee: [0.3, 1],
    under(pad) {
      ribbon(
        pad,
        [
          [52, 28],
          [52, 24.4],
          [51.6, 20.8],
          [51, 17.2],
          [51, 13.6],
          [52, 10.2],
          [54.6, 8],
          [57.4, 9.4],
          [58.6, 12.8],
          [59, 16.4],
          [59, 20],
        ],
        3,
        6,
      );
      scrap(pad, 43, 8, 1);
    },
  },
  {
    body: [1, 0],
    face: 'side',
    news: 'tuck',
    fax: 'up',
    right: [44.5, 34],
    left: [35, 28],
    bend: [-1.6, 2],
    feet: [
      [26.4, 43],
      [37, 43],
    ],
    under(pad) {
      ribbon(
        pad,
        [
          [46, 11],
          [49.6, 9],
          [53.2, 8.6],
          [56.6, 10.4],
          [58.6, 13.6],
          [59.4, 17.2],
        ],
        3,
      );
      scrap(pad, 51, 19, 1);
    },
  },
  {
    body: [0, 1],
    face: 'calm',
    news: 'tuck',
    left: [27, 33.4],
    bend: [-1.6, 0.6],
    right: [43, 34],
    under(pad) {
      scrap(pad, 55, 25, 0);
      scrap(pad, 49, 18, 2);
    },
  },
  { news: 'flap', beads: -1, right: [42.5, 29.4], under: (pad) => scrap(pad, 56, 36, 0) },
];
const recoil = (k: number, over?: Pose['over']): Pose => ({
  body: [-k, k > 1 ? 0 : 1],
  head: [k > 1 ? -1 : 0, 0],
  face: k > 1 ? 'hurt' : 'grit',
  news: 'flap',
  beads: k > 1 ? -2 : -1,
  left: [22 - k * 1.6, 33.4 - k * 0.6],
  right: [42.5 - k * 0.4, 29.6],
  feet: [
    [28 - k * 0.6, 43],
    [35, k > 1 ? 42 : 43],
  ],
  over,
});
const HIT: Pose[] = [
  recoil(2),
  recoil(2, (pad) => {
    scrap(pad, 45, 9, 1);
    scrap(pad, 55, 13, 0);
  }),
  recoil(1),
];

// ---------- yığılma: gazete havaya uçar, sırtüstü iner, gazete yüzüne konar (öğle uykusu)
function lying(o: {
  face: string;
  y?: number;
  tent?: number;
  knee?: number;
  over?(pad: InkPad): void;
}): InkFrame {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    G = 45 - (o.y ?? 0),
    k = o.knee ?? 0,
    // bacaklar: uzak olan arkada, dizi hafif kalkık; ayak uçları yukarıda
    toe = ['oO.', 'ooO', 'ooO', 'loO', 'OOO'];
  for (const [far, dy] of [
    [true, -1.4],
    [false, 0],
  ] as const) {
    const m = inLimb(
      [
        [40, G - 2 + dy],
        [47, G - 3 + dy - k],
        [53, G - 1.6 + dy],
      ],
      2,
    );
    pad.shape(m, far ? PANTS_SH : PANTS, far ? [] : [[PANTS_SH, lee(m, 0.6, 1.2)]]);
    part(pad, far ? 55 : 53, G - 4 + Math.round(dy), toe);
  }
  // gövde: göbek kubbe gibi
  const body = inPoly([
    [24, G + 0.6],
    [23.4, G - 7],
    [27, G - 9.6],
    [31, G - 12.4],
    [35.4, G - 13],
    [39.6, G - 10.4],
    [41.6, G - 5],
    [41.4, G + 0.6],
  ]);
  pad.shape(body, P.shirt, [
    [P.shirtSh, (x, y) => y > G - 2 || x > 39.4 - (y < G - 9 ? 1 : 0)],
    [
      P.shirtHi,
      inPoly([
        [27, G - 7],
        [31, G - 11],
        [35, G - 12],
        [33, G - 9.6],
        [29, G - 6],
      ]),
    ],
    [K.B, (x) => x > 41],
  ]);
  pad.px(K.g, 41, G - 4).px(K.g, 41, G - 5);
  part(pad, 24, G - 9, ['W', 'W', 'W', 'S', 'V', 'V']);
  // baş: dik harita sola yatar
  const f = FACES[o.face],
    h = HEAD.map((r, i) => f[i] ?? r);
  part(
    pad,
    9,
    G - 14,
    Array.from({ length: 15 }, (_, y) => h.map((r) => r[14 - y]).join('')),
  );
  // el göbeğin üstünde
  arm(pad, [27.6, G - 4], [34, G - 7], [-0.6, 1.6]);
  if (o.tent !== undefined) part(pad, 8, G - 17 - o.tent, TENT);
  o.over?.(pad);
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () => still(draw({ ...recoil(1), face: 'hurt', left: [18.6, 28], beads: null })),
  () =>
    still(
      draw({
        body: [-5, 2],
        head: [-2, 1],
        face: 'hurt',
        left: [15, 23],
        bend: [-1.4, 1],
        right: [38.6, 22],
        feet: [
          [28, 43],
          [36, 42],
        ],
        knee: [1.4, 2],
        over: (pad) => part(pad, 43, 6, NEWS_FLAP),
      }),
    ),
  () =>
    still(
      draw({
        body: [-8, 6],
        head: [-3, 1],
        face: 'hurt',
        left: [11, 25],
        bend: [-1.2, 1],
        right: [34.4, 25],
        feet: [
          [33, 43],
          [39.5, 41.6],
        ],
        knee: [1, 1.4],
        over: (pad) => part(pad, 34, 4, NEWS_FLAT),
      }),
    ),
  () => lying({ face: 'hurt', y: 2, knee: 4, over: (pad) => part(pad, 21, 6, NEWS_FLAT) }),
  () => lying({ face: 'ko', tent: 9, knee: 2 }),
  () => lying({ face: 'ko', tent: -2, knee: 1.4 }),
  () => lying({ face: 'ko', tent: -1, knee: 1 }),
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
  list.map((f, i): [string, () => InkFrame] => [`mahmut_${a}_${i}`, f]);
/** Bugünkü `MAHMUT_FRAMES` ile aynı 28 anahtar. */
export const MAHMUT_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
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
