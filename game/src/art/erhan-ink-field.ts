import type { Pt } from './cel';
import { flip, INK, InkPad, inLimb, inPoly, lee, type InkFrame } from './pinar-ink';
import { ERHAN_PAL as P } from './erhan-ink-figure';

/**
 * Lodos Erhan'ın saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle
 * aynı). Baş, saç, gövde, radar ve ayakkabı bu boyda elle yerleşen piksel haritaları; kollar ve bacaklar iskeletten (iki
 * yan aynı boy ve kalınlık). Rüzgârın yönü tek yerden (`wind`) gelir: saç, ipler, esinti ve kâğıtlar aynı yöne gider;
 * hiçbiri yüzün önüne geçmez.
 */
const JEAN = '#456aa3',
  JEAN_SH = '#2c4674',
  /** kol ile gövde arasındaki kıvrım: siyah değil, kumaşın koyusu */
  FOLD = '#16382a';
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
  b: '#6f451e',
  w: '#fffaf0',
  E: '#2a1a0c',
  i: '#a57a2c',
  r: '#a8564a',
  D: '#5a1a22',
  g: P.hood,
  G: P.hoodSh,
  t: P.hoodHi,
  d: P.hoodIn,
  c: P.cord,
  n: '#66708c',
  N: '#454d68',
  e: '#f4f6fb',
  // radar
  '1': P.boxHi,
  '2': P.box,
  '3': P.boxSh,
  '0': P.glass,
  '4': P.ring,
  '5': P.sweep,
  R: P.blip,
  // kâğıt, esinti
  P: P.paper,
  q: P.paperSh,
  l: P.line,
  W: P.gustHi,
  u: P.gust,
};

/** yüz 13×12 (iki kulak dahil): dar, uzun; kapak yarı inik, ağız üç piksel */
const FACE = [
    '.sssssssssss.',
    '.HHssssssssS.',
    '.sbbbsssbbbS.',
    'sssssssssssSp',
    'SkkkksskkkkSp',
    'SswEisswEisSp',
    '.ssssSsssssS.',
    '.ssssSSssssS.',
    '.sssssssssSS.',
    '..sssrrrsSS..',
    '..ssssssssS..',
    '....ssssS....',
  ],
  SHUT = { 4: 'SssssssssssSp', 5: 'SkkkksskkkkSp' },
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    calm: SHUT,
    /** gözü hedefte, kaş alçak */
    keen: { 2: '.sssssssssSS.', 3: 'sbbbbssbbbbSp', 5: 'SswwEsswwESSp' },
    blow: { 5: 'SswwEsswwESSp', 9: '..ssssDrsSS..', 10: '..ssssrsssS..' },
    hurt: {
      3: 'skssssssskSSp',
      4: 'SskkssskksSSp',
      5: 'SksssssssksSp',
      8: '.ssssrrrssSS.',
      9: '..sssDDDsSS..',
      10: '..sssrrrssS..',
    },
    smile: { ...SHUT, 8: '.sssrsssrsSS.', 9: '..sssrrrsSS..' },
  },
  /** saç 21×9; yüzün 7 px solundan ve 4 px üstünden başlar. Sola esen; sağa esende aynalanır */
  BLOWN = [
    [
      '......hhhhhhhhhh.....',
      '..hhhhhMMMhhhhhhhhp..',
      '....mmmmhhhhhhhhhhhp.',
      'hhhhhhhhhMMMhhhhhhhp.',
      '.mmhhhMMhhhhhhhhmhhp.',
      '....mhhhhmmmm..mmmhp.',
      '..hhhhhmm.........mp.',
      '...mmmmm..........m..',
      '......mm..........m..',
    ],
    [
      '......hhhhhhhhhh.....',
      '...hhhhhhMMMhhhhhhp..',
      '.....mmhhhhhhhhhhhhp.',
      '..hhhhhhhMMMhhhhhhhp.',
      'hhhhhhMMhhhhhhhhmhhp.',
      '.mmmmhhhhmmmm..mmmhp.',
      '....hhhmm.........mp.',
      '.hhhhmmm..........m..',
      '...mm.mm..........m..',
    ],
  ],
  CALM = [
    '.........hhhhhhh.....',
    '.......hhhMMhhhhhp...',
    '......hhMMhhhhhhhhp..',
    '......hhMhhmhhhmhhhp.',
    '......hhhmhhhmhhhmhp.',
    '.......hhm.hhm.hhmhp.',
    '.......hm...m...hmhp.',
    '........m.........mp.',
    '........m.........m..',
  ],
  /** gövde 15×11: ensede kapüşon, öne inen iki kenar, altta cep */
  TORSO = [
    '..ttg.....ggG..',
    '.ttgdddddddgGp.',
    '.tggggdddgggGGp',
    'tgtggggSggggGGG',
    'ttggtgggggGgGGG',
    '.gggggggggggGG.',
    '..gggggggggGG..',
    '..gggggggggGG..',
    '..ggGGGGGGgGG..',
    '..gGgggggGgGG..',
    '..GGGGGGGGGGG..',
  ],
  SHOES = ['.nnN..', 'nnnnNN', 'eeeeee'],
  /** radar 8×8: halka ve tarama çizgisi; nokta ve çizgi ayrıca basılır */
  RADAR = ['12222223', '20444403', '24000043', '24000043', '24000043', '24000043', '20444403', '33333333'],
  /** tarama çizgisinin dört yönü */
  SWEEP: Pt[][] = [
    [
      [4, 3],
      [5, 2],
    ],
    [
      [4, 4],
      [5, 5],
    ],
    [
      [3, 4],
      [2, 5],
    ],
    [
      [3, 3],
      [2, 2],
    ],
  ],
  /** rüzgârda dönen A4: düz, çapraz, yan */
  SHEETS = [
    ['PPPPP', 'PlllP', 'PPPPq', 'PllPq', 'PPqqq'],
    ['..PPPP', '.PllPq', '.PPPPq', 'PllPq.', 'PPqq..'],
    ['.PPPPPP', 'PllllPq', '.qqqqq.'],
  ],
  /** elden çıkan esinti: iki kısa şerit (sola akar; sağa akarken aynalanır) */
  GUST = ['..uWWWW', 'uWWuu..'];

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
/** saç ve yüz tek harita: 21×16, yüzün sol kenarı 7. sütunda, alnı 4. satırda */
function headMap(face: string, wind: number, wave = 0) {
  const f = FACES[face],
    g = Array.from({ length: 16 }, () => new Array<string>(21).fill('.')),
    put = (x: number, y: number, m: string[]) =>
      m.forEach((r, v) => [...r].forEach((q, u) => q !== '.' && (g[y + v][x + u] = q)));
  put(
    7,
    4,
    FACE.map((r, i) => f[i] ?? r),
  );
  const blown = BLOWN[wave % 2];
  if (Math.abs(wind) < 0.2) put(0, 0, CALM);
  else if (wind < 0) put(0, 0, blown);
  else
    // aynalanan saç yüzün ortasına göre döner; arka ışık yalnız uçta kalır
    flip(blown).forEach((r, v) =>
      [...r.replace(/p/g, 'h')].forEach((q, u) => {
        const x = u + 6;
        if (q === '.' || x > 26) return;
        while (g[v].length <= x) g[v].push('.');
        g[v][x] = q;
      }),
    );
  const w = Math.max(...g.map((r) => r.length));
  return g.map((r) => Array.from({ length: w }, (_, i) => r[i] ?? '.').join(''));
}
/** omuzdan ele iki parça kol; ucunda koyu manşet; `hand`: açık avuç, yumruk, yok */
function arm(pad: InkPad, s: Pt, h: Pt, bend: Pt, far = false, hand: 'fist' | 'open' | 'none' = 'fist') {
  const e: Pt = [(s[0] + h[0]) / 2 + bend[0], (s[1] + h[1]) / 2 + bend[1]];
  pad.spot(inLimb([s, e, h], 2.7), FOLD);
  pad.shape(
    inLimb([s, e, h], 1.7),
    far ? P.hoodSh : P.hood,
    [[far ? P.hood : P.hoodHi, inLimb([[s[0] - 0.7, s[1] - 0.3], [e[0] - 0.7, e[1] - 0.3], h], 0.7)]],
    0,
  );
  const L = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1,
    d: Pt = [(h[0] - e[0]) / L, (h[1] - e[1]) / L];
  pad.shape(inLimb([h, [h[0] + d[0] * 0.8, h[1] + d[1] * 0.8]], 1.5), P.hoodSh, [], 0);
  if (hand === 'none') return;
  const x = Math.floor(h[0] + d[0] * 2.6 - 0.5),
    y = Math.floor(h[1] + d[1] * 2.6 - 0.5);
  if (hand === 'open')
    part(pad, x - (d[0] < 0 ? 1 : 0), y - 1, d[0] < 0 ? ['s.s', 'sss', '.sS'] : ['s.s', 'sss', 'sS.']);
  else part(pad, x, y, ['ss', 'sS']);
}
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const k: Pt = [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2],
    m = inLimb([hip, k, foot], 1.9);
  pad.shape(m, far ? JEAN_SH : JEAN, far ? [] : [[JEAN_SH, lee(m, 1.1)]]);
  part(pad, foot[0] - 2.4, foot[1], SHOES);
}
/** `blip`: boss noktası görünür */
function radar(pad: InkPad, x: number, y: number, sweep = 0, blip = true) {
  x = Math.round(x);
  y = Math.round(y);
  part(pad, x, y, RADAR);
  for (const [u, v] of SWEEP[sweep % 4]) pad.px(P.sweep, x + u, y + v);
  if (blip) pad.px(P.blip, x + 5, y + 2);
}
const sheet = (pad: InkPad, x: number, y: number, k = 0) => part(pad, x, y, SHEETS[k]);
const gust = (pad: InkPad, x: number, y: number, right = false) => part(pad, x, y, right ? flip(GUST) : GUST);

interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  wind?: number;
  wave?: number;
  feet?: [Pt, Pt];
  knee?: [number, number];
  /** savuran el (tuvalde) */
  near?: Pt;
  bend?: Pt;
  hand?: 'fist' | 'open';
  /** radarı tutan el; radar ayasının üstünde durur */
  far?: Pt;
  farBend?: Pt;
  radar?: 'up' | 'back' | null;
  sweep?: number;
  blip?: boolean;
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = o.body ?? [0, 0],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28.6, 43],
      [35.2, 43],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    wind = o.wind ?? -0.7,
    near = o.near ?? [21.4 + bx, 32.6 + by],
    far = o.far ?? [43.2 + bx, 31.4 + by],
    cross = fl[0] > fr[0];
  o.under?.(pad);
  if (o.radar === 'back') radar(pad, 19 + bx, 28 + by, o.sweep, o.blip);
  leg(pad, [(cross ? 32.4 : 33.8) + bx, 34.6 + by], fr, kr, true);
  leg(pad, [(cross ? 30.6 : 29.4) + bx, 34.6 + by], fl, kl, false);
  const farArm = () =>
    arm(pad, [37.4 + bx, 28.4 + by], far, o.farBend ?? [0.2, 2], true, o.radar === null ? 'fist' : 'none');
  if (o.radar !== 'back') farArm();
  part(pad, 24 + bx, 23 + by, TORSO);
  // ipler rüzgârın yönüne döner
  for (const x of [29, 34])
    for (let i = 0; i < 3; i++) pad.px(P.cord, Math.round(x + bx + wind * i * 0.55), Math.round(27 + by + i));
  part(pad, 18 + hx, 9 + hy, headMap(o.face ?? 'rest', wind, o.wave ?? 0));
  if (o.radar === undefined || o.radar === 'up') {
    const x = Math.round(far[0]) - 2,
      y = Math.round(far[1]) - 9;
    radar(pad, x, y, o.sweep, o.blip);
    // alttan kavrayan parmaklar
    pad.stamp(x + 2, y + 7, ['sss', 'sSS'], K);
    for (const [u, v] of [
      [1, 7],
      [1, 8],
      [5, 7],
      [5, 8],
      [2, 9],
      [3, 9],
      [4, 9],
      [2, 6],
      [3, 6],
      [4, 6],
    ])
      pad.px(INK, x + u, y + v);
  }
  arm(pad, [26 + bx, 28.6 + by], near, o.bend ?? [-1.2, 0.2], false, o.hand ?? 'open');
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
/** avucu havaya açık; saç ve ipler kıpırdar, tarama çizgisi döner */
const IDLE: Pose[] = [
  { sweep: 0 },
  { sweep: 1, wave: 1 },
  { sweep: 2, body: [0, 1], near: [21.4, 33], far: [43.2, 32], face: 'calm' },
  { sweep: 3, wave: 1, body: [0, 1], near: [21.4, 32.6], far: [43.2, 32] },
];
const STEP: [number, number, number][] = [
    [4.6, 0, 0.6],
    [2.6, 0, 0.9],
    [-1, 0, 0],
    [-4.2, 0, 0.6],
    [-3.6, -2, 1.6],
    [2, -2.4, 2],
  ],
  BOB = [0, 1, -1, 0, 1, -1];
/** uzun, hafif adım; rüzgâr arkadan gelir, radar önde sabit */
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6],
    y = BOB[i],
    // ayaklar yan yana geçerken ayrılmazsa ikisi tek ayak okunur
    gap = [0, 0.8, 0, 0, 0, 2][i];
  return {
    body: [0, y],
    wave: i,
    wind: -0.95,
    sweep: i,
    feet: [
      [31 + a[0] + gap, 43 + a[1]],
      [32.6 + b[0] - gap, 43 + b[1]],
    ],
    knee: [a[2], b[2]],
    near: [21.6 - a[0] * 0.45, 32.8 + y - Math.abs(a[0]) * 0.14],
    hand: 'fist',
    far: [43.2, 31.4 + BOB[(i + 5) % 6] * 0.6],
  };
};

/** Lodos: kol arkada rüzgârı toplar, geriye gerilir, kırbaç gibi öne savrulur; kâğıtlar önden uçar, hava diner */
const ATTACK: Pose[] = [
  {
    body: [0, 1],
    face: 'keen',
    near: [18.4, 28.6],
    bend: [-1.4, 1.6],
    wave: 1,
    under(pad) {
      gust(pad, 6, 21);
      sheet(pad, 8, 38, 2);
    },
  },
  {
    body: [-2, 0],
    face: 'keen',
    wind: -1,
    near: [14.6, 24.6],
    bend: [-1, 3],
    feet: [
      [27, 43],
      [36.4, 42],
    ],
    knee: [0, 1],
    under(pad) {
      gust(pad, 3, 15);
      sheet(pad, 5, 33, 1);
      sheet(pad, 8, 3, 0);
    },
  },
  {
    body: [3, 1],
    head: [0, 0],
    face: 'blow',
    wind: 1,
    radar: 'back',
    near: [47, 28.6],
    bend: [-1, 1.6],
    feet: [
      [25, 43],
      [39.6, 43],
    ],
    knee: [0.4, 1.2],
    under(pad) {
      gust(pad, 53, 22, true);
      sheet(pad, 55, 11, 0);
      sheet(pad, 54, 35, 1);
    },
  },
  {
    body: [3, 1],
    face: 'blow',
    wind: 1,
    wave: 1,
    radar: 'back',
    near: [47, 31],
    bend: [-1, 1.4],
    sweep: 1,
    feet: [
      [25, 43],
      [39.6, 43],
    ],
    knee: [0.4, 1.2],
    under(pad) {
      gust(pad, 54, 26, true);
      sheet(pad, 57, 8, 1);
      sheet(pad, 56, 38, 2);
    },
  },
  {
    body: [1, 1],
    face: 'smile',
    wind: 0,
    blip: false,
    near: [22, 33.6],
    hand: 'fist',
    under: (pad) => sheet(pad, 53, 8, 2),
  },
  { wind: -0.6, sweep: 2, under: (pad) => sheet(pad, 54, 36, 1) },
];

// ---------- vurulma: radar elden fırlar, havada yakalar
const recoil = (k: number, o: Partial<Pose> = {}): Pose => ({
  body: [-k, k > 1 ? 0 : 1],
  head: [k > 1 ? -1 : 0, 0],
  face: k > 1 ? 'hurt' : 'calm',
  wind: k > 1 ? 1 : 0,
  feet: [
    [28.4 - k * 0.8, 43],
    [35.4, k > 1 ? 42 : 43],
  ],
  ...o,
});
const HIT: Pose[] = [1, 1, 0].map((up, i) =>
  up
    ? recoil(2, {
        radar: null,
        near: [36, 30],
        bend: [-1, 1.6],
        hand: 'fist',
        far: [43, 25.4],
        farBend: [0.6, 1.4],
        wave: i,
        over: (pad) => radar(pad, 46, 9, i),
      })
    : recoil(1, { near: [22, 33] }),
);

// ---------- yığılma: kendi rüzgârı kaldırır, sırtüstü yatırır; hava diner, son kâğıt göğsüne iner (yüzü açık)
function lying(o: {
  face: string;
  wind: number;
  y?: number;
  knee?: number;
  /** kol havada */
  reach?: boolean;
  /** radar yerde, yan yatmış */
  down?: boolean;
  over?(pad: InkPad): void;
}): InkFrame {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    G = 45 - (o.y ?? 0),
    k = o.knee ?? 7,
    toe = ['nN.', 'nne', 'nne', 'nne', 'NNe'];
  // uzak bacak düz, yakın dizi dik
  const farLeg = inLimb(
    [
      [39, G - 2.6],
      [46, G - 2.6],
      [53, G - 1.8],
    ],
    1.9,
  );
  pad.shape(farLeg, JEAN_SH);
  part(pad, 54, G - 5, toe);
  const m = inLimb(
    [
      [39, G - 2.4],
      [43.4, G - 2.4 - k],
      [48, G - 0.8],
    ],
    1.9,
  );
  pad.shape(m, JEAN, [[JEAN_SH, lee(m, 1, 0.6)]]);
  part(pad, 46.4, G - 2, SHOES);
  const body = inPoly([
    [23, G + 0.6],
    [23, G - 7.6],
    [28, G - 9],
    [35, G - 8.4],
    [40, G - 6],
    [41, G + 0.6],
  ]);
  pad.shape(body, P.hood, [
    [P.hoodSh, (x, y) => y > G - 1.6 || x > 38.6],
    [
      P.hoodHi,
      inPoly([
        [26, G - 7],
        [30, G - 8.4],
        [35, G - 7.6],
        [33, G - 6],
        [28, G - 5.4],
      ]),
    ],
  ]);
  // kapüşon ensede
  pad.shape(
    inPoly([
      [22, G - 8.4],
      [25.4, G - 7.6],
      [26, G - 1],
      [22, G + 0.6],
    ]),
    P.hoodSh,
  );
  // baş: dik harita sola yatar; saç uçları aşağı sarkar
  const H = headMap(o.face, o.wind).map((r) => r.slice(0, 21));
  part(
    pad,
    8,
    G - 14,
    Array.from({ length: 21 }, (_, y) => H.map((r) => r[20 - y]).join('')).filter((_, y) => o.y || y < 15),
  );
  if (o.reach) arm(pad, [28, G - 6], [32, G - 13], [-1, -0.6]);
  else arm(pad, [28, G - 4], [35.4, G - 2.4], [0, 1]);
  if (o.down) {
    part(pad, 49, G - 1, ['12222223', '33333333']);
  }
  o.over?.(pad);
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () => still(draw(recoil(1, { face: 'hurt', near: [18.4, 27], bend: [-1.2, 1.4], wind: -1 }))),
  () =>
    still(
      draw({
        body: [-6, 1],
        head: [-2, 0],
        face: 'hurt',
        wind: 1,
        radar: null,
        near: [13, 24],
        bend: [-1, 2],
        far: [38, 25],
        farBend: [0.6, 1.4],
        feet: [
          [29, 43],
          [38, 40.6],
        ],
        knee: [1.2, 1],
        over(pad) {
          radar(pad, 44, 5, 1, false);
          sheet(pad, 53, 20, 1);
          sheet(pad, 4, 5, 0);
        },
      }),
    ),
  () =>
    lying({
      face: 'hurt',
      wind: -0.7,
      y: 9,
      reach: true,
      over(pad) {
        radar(pad, 43, 6, 2, false);
        sheet(pad, 55, 18, 2);
        sheet(pad, 3, 8, 1);
      },
    }),
  () =>
    lying({
      face: 'hurt',
      wind: -0.7,
      y: 4,
      reach: true,
      over(pad) {
        radar(pad, 47, 16, 3, false);
        sheet(pad, 20, 7, 0);
      },
    }),
  () => lying({ face: 'calm', wind: 0, down: true, over: (pad) => sheet(pad, 24, 13, 1) }),
  () => lying({ face: 'calm', wind: 0, down: true, over: (pad) => sheet(pad, 30, 23, 2) }),
  () => lying({ face: 'smile', wind: 0, down: true, over: (pad) => sheet(pad, 27, 33, 2) }),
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
  list.map((f, i): [string, () => InkFrame] => [`erhan_${a}_${i}`, f]);
/** Bugünkü `ERHAN_FRAMES` ile aynı 26 anahtar. */
export const ERHAN_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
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
