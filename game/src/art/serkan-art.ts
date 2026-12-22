import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Hallederiz Serkan v2 (Cenk 2026-12-22: "diğer ana karakterleri de böyle detaylandıralım"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: siyah jöleli kabarık saç, hafif sakal, ince metal gözlük, önü açık lacivert ceket, beyaz tişört, lacivert
 * pantolon, beyaz spor ayakkabı, yeşil ışıklı akıllı saat. Yaka cebinde mendil yerine kartvizitler.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`serkan_idle_0`…). Duruşu: bir el cepte, ötekinde
 * iki parmak arasında kartvizit. Saldırı = kart atışı: deste iskambil gibi açılır, kart omuzdan ters elle savrulur.
 * Vurulup düşünce yüzükoyun kalır, kartvizitini beyaz bayrak gibi kaldırır.
 *
 * Büyük figür 120×92 (`serkanf_0..7`): bekleyiş, boss'u dinleme (parmak "bir dakika", telefonda takvim), imza
 * hareketi (yelpaze, gerilme, atış, "ara beni"), söz (iki ağız karesi). Kartlarda yazı ve logo yok, yalnız şerit.
 */

const NAVY = tones('#0f1830', '#1b294c', '#263966', '#36508a', '#4d6cb0', '#86a5e2');
const PANTS = tones('#0c1326', '#141d38', '#1d2a4c', '#2a3b66', '#3d5387', '#5d78b0');
const PANTS_FAR = tones('#0a1020', '#10182e', '#18233f', '#223054', '#2f4270', '#3d5387');
const TEE = tones('#7f859c', '#a9adc2', '#d5d8e4', '#f8f7f4', '#ffffff', '#ffffff');
const SHOE = tones('#6b7288', '#98a1b6', '#c9cfdc', '#f3f5f9', '#ffffff', '#ffffff');
const SKIN = tones('#84452f', '#ad6748', '#d08f66', '#efb98f', '#ffd8b4', '#ffecd4');
/** kart: iç çizgi mavi gri, yüz beyaz */
const CARD = tones('#6f86b8', '#a9bbdc', '#d3def0', '#f4f7fd', '#ffffff', '#ffffff');
const BLUE = '#5b8cff',
  SKY = '#8fb8ff',
  LINE = '#a3aec8',
  WATCH = '#5be0a3';

/** harf → renk (baş, yüz haritaları) */
const KEY: Record<string, string> = {
  k: '#17161e',
  n: '#22202c',
  h: '#302d3d',
  H: '#413d52',
  s: '#736e8e',
  L: '#f8c8a0',
  S: '#e2a47a',
  d: '#c17f5a',
  D: '#96573f',
  u: '#c9936f',
  U: '#a8735a',
  B: '#1a1820',
  f: '#5a5c74',
  F: '#9a9db6',
  w: '#fffdf8',
  e: '#22120f',
  i: '#6b3d22',
  m: '#8a3a38',
  r: '#d3706c',
  t: '#ffffff',
};

type Eyes = 'smug' | 'happy' | 'side' | 'grit' | 'blink' | 'out';
type Mouth = 'smirk' | 'grin' | 'grit' | 'shout' | 'flat';
/** Baş 13×14: öne kabaran saç, kısa yan, kulak, çene hattında seyrek sakal. Köşe çene altı ortasına göre. */
const HEAD = [
  '.......hHHh..',
  '....hHHssHHh.',
  '..hHHssHHHhn.',
  '.hHHHHhhHHhn.',
  '.hhhhnnnnhnn.',
  '.hnnnLLLLnnn.',
  '.knLLLLLLLSn.',
  '.UkLLLLLLSSS.',
  '.SdLLLLLLSSS.',
  '.dSLLLLLLSSS.',
  '..uLLLLLdSSS.',
  '..uLLLLLSSSU.',
  '...uLLLSSSU..',
  '....uUuUuU...',
];
const HEAD_AT: Pt = [-7, -13];
/** kaş + gözlük + göz: köşe baş haritasında (2, 5) */
const EYES: Record<Eyes, string[]> = {
  smug: ['.......BBB.', '.BBBB......', '.fffff.ffff', 'ffwee.f.wef', '..wei...wif', '..FFF...FF.'],
  happy: ['.BBB...BBB.', '...........', '.fffff.ffff', 'ff....f...f', '..lll...llf', '..FFF...FF.'],
  side: ['.......BBB.', '.BBBB......', '.fffff.ffff', 'ffwwe.f.wef', '..wwe...wef', '..FFF...FF.'],
  grit: ['...........', '.BB.....BB.', '.fBBB.BBfff', 'ffwee.f.wef', '..wei...wif', '..FFF...FF.'],
  blink: ['...........', '.BBBB..BBB.', '.fffff.ffff', 'ff....f...f', '..lll...llf', '..FFF...FF.'],
  out: ['.BB.....BB.', '...........', '.fffff.ffff', 'ffl.l.fl.l.', '...l....l..', '..l.l..l.l.'],
};
const EYES_AT: Pt = [2, 5];
/** köşe baş haritasında (5, 11) */
const MOUTH: Record<Mouth, string[]> = {
  smirk: ['....mm', '.mmm..'],
  grin: ['mwwwwm', '.mwwm.', '..mm..'],
  grit: ['.mmmm.', '.wwww.', '.mmmm.'],
  shout: ['mmmmm.', 'mrrrm.', '.mmm..'],
  flat: ['......', '.mmmm.'],
};
const MOUTH_AT: Pt = [5, 11];
KEY.l = '#1a1820';

interface Arm {
  el: Pt;
  ha: Pt;
}
type HandCard = 'face' | 'tip' | 'edge' | 'back' | 'call' | 'none';
export interface SerkanPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** ceket eteği savrulması */
  hem?: Pt;
  near: Arm;
  far: Arm;
  /** yakın el cepte (varsayılan) ya da dışarıda */
  pocket?: boolean;
  /** uzak kol gövdenin önünden geçer (ters el gerilmesi) */
  cross?: boolean;
  card?: HandCard;
  /** yakın eldeki deste: açı, açıklık (rad), kart sayısı */
  fan?: { a: number; w: number; n: number };
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const SERKAN_W = 64,
  SERKAN_H = 60,
  SERKAN_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const SERKAN_ANCHOR = { x: 0.5, y: 44 / SERKAN_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -13,
  NECK = -22;

function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 3, y - 3, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.8) / 3.2,
      ny = (py - y + 0.2) / 2.8;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.7, ny * 0.8) : 0;
  });
  // taban + topukta mavi parça
  c.line(
    '#98a1b6',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
  c.px(BLUE, fx - 1.6, y - 2, id);
}

/** İki kemikli bacak: diz öne kırılır; dar pantolon, çıplak bilek, alçak spor ayakkabı. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = SERKAN_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 4.1,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 4.5 * 4.5 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  c.limb(
    SKIN,
    [
      [ax, ay, 1.1],
      [ax + 0.1, y - 2.4, 1.1],
    ],
    { edge: 'none' },
  );
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.45],
    [kn[0], kn[1], 2],
    [ax, ay - 0.4, 1.55],
  ]);
  shoe(c, fx, y);
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}
/** haritayı 90° çevir: tepe sağa, yüz aşağı (yüzükoyun) */
const cw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((_q, i) => m[m.length - 1 - i][r] ?? '.').join(''));
};

const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};
const back = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) / k,
    sa = Math.sin(a) / k;
  return (x: number, y: number): Pt => [
    (x - o[0]) * ca + (y - o[1]) * sa,
    -(x - o[0]) * sa + (y - o[1]) * ca,
  ];
};

/** Saha kartları (elle): yüz, eğik iki yön, kenar; yazı yok, mavi şerit + gri çizgi. */
const CARDS = {
  face: ['tttttt2', 'tbbbtt2', 'tttttt2', 'tgggtt2', '2222223'],
  tip: ['..ttttt2', '.tbbbtt2', '.ttttt2.', 'tgggt22.', '222223..'],
  lean: ['ttttt2..', 'tbbbtt2.', '.ttttt2.', '.tgggtt2', '..222223'],
  edge: ['t2', 't2', 't2', 't2', 't2', '23'],
  flat: ['.tttttt', '2222223'],
  fly: ['..ttttttt2', '.tbbbbttt2', '.tttttttt2', 'tggggttt2.', 'tttttttt2.', '222222223.'],
};
Object.assign(KEY, { b: BLUE, g: LINE, '2': '#cfdbee', '3': '#9db0d6' });
/** kart haritasını ortasından yerleştir */
const card = (c: Cel, k: keyof typeof CARDS, x: number, y: number) =>
  stampAt(c, CARDS[k], x - CARDS[k][0].length / 2, y - CARDS[k].length / 2);

/** Deste: el ekseninde yelpaze açılan kartlar (iskambil gibi). */
function fan(c: Cel, at: Pt, a: number, w: number, n: number) {
  for (let i = 0; i < n; i++) {
    const q = a + (n < 2 ? 0 : (i / (n - 1) - 0.5) * w),
      T = turn(at, q);
    const id = c.poly(
      CARD,
      [T(-2.3, -10.6), T(2.3, -10.6), T(1.5, -1), T(-1.5, -1)],
      () => (i === n - 1 ? 4 : 3),
      {
        edge: 'all',
      },
    );
    c.px(BLUE, ...T(-0.4, -8.8), id);
  }
}

function sleeve(c: Cel, s: Pt, a: Arm, far: boolean, hand = true) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    q = hand ? 1.7 : 0.4,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * q, ha[1] - ((ha[1] - el[1]) / d) * q],
    r = far ? 1.8 : 1.95;
  if (hand) c.ball(SKIN, ha[0], ha[1], 1.6, 1.6);
  c.limb(
    NAVY,
    [
      [s[0], s[1], r + 0.1],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.1],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return { ha, w };
}

export function serkanFigure(o: SerkanPose): Cel {
  const c = new Cel(SERKAN_W, SERKAN_H),
    X = CX + (o.x ?? 0),
    Y = SERKAN_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)),
    [hx, hy] = o.hem ?? [0, 0],
    HEM = HIP + 1.2;
  leg(c, true, T(1.7, HIP), o.feet[1]);
  leg(c, false, T(-1.3, HIP), o.feet[0]);
  const fs = T(3.8, NECK + 2.8),
    ns = T(-3.9, NECK + 2.9);
  /** uzak kol + saat + kart (iki parmak arasında) */
  const farArm = () => {
    const { ha: h, w } = sleeve(c, fs, o.far, true);
    c.px(WATCH, w[0], w[1]).px('#12241c', w[0], w[1] + 1);
    return h;
  };
  const farHand = (h: Pt) => {
    const x = Math.round(h[0]),
      y = Math.round(h[1]),
      k = o.card ?? 'face';
    if (k === 'none') return;
    if (k === 'back') {
      // omuza çekilmiş kart: parmaklar kartın önünde
      card(c, 'lean', x - 3, y - 1);
      c.px(KEY.L, x, y - 1).px(KEY.S, x, y);
      return;
    }
    if (k === 'call') {
      // "ara beni": başparmak kulağa, serçe çeneye
      stampAt(c, ['L...', '.LLS', '..LS', '.LSd', 'S...'], x - 2, y - 2);
      return;
    }
    card(c, k, x + (k === 'edge' ? 1 : 2), y - (k === 'edge' ? 4 : 3.5));
    // iki parmak kartın üstüne biner
    c.px(KEY.L, x, y - 2)
      .px(KEY.S, x + 1, y - 2)
      .px(KEY.L, x, y - 1)
      .px(KEY.S, x + 1, y - 1)
      .px(KEY.d, x + 1, y);
  };
  let fh: Pt | undefined;
  if (!o.cross) fh = farArm();
  // gövde: beyaz tişört, önü açık ceket
  c.poly(TEE, [T(-1.8, NECK), T(3.2, NECK), T(3.2, HIP + 0.4), T(-1.6, HIP + 0.4)], (x, y) =>
    toneOf((x - T(0.8, 0)[0]) / 4.6, (y - Y - HIP + 6) / 16),
  );
  const light = (x: number, y: number) => toneOf((x - X + 0.3) / 8.4, (y - Y + 18) / 15);
  const L = c.poly(
      NAVY,
      [
        T(-1.4, NECK),
        T(-3.8, NECK + 0.4),
        T(-5.2, NECK + 2.2),
        T(-4.7, NECK + 6),
        T(-4.6 + hx, HEM + hy),
        T(-1.7 + hx * 0.5, HEM + 0.4 + hy * 0.5),
        T(-0.4, NECK + 7),
        T(0.1, NECK + 3.4),
      ],
      light,
      { cast: [1, 0] },
    ),
    R = c.poly(
      NAVY,
      [
        T(2.7, NECK),
        T(4.2, NECK + 0.4),
        T(5.1, NECK + 2.2),
        T(4.7, NECK + 6),
        T(4.8 + hx * 0.5, HEM + hy * 0.6),
        T(3 + hx * 0.3, HEM + 0.3),
        T(2.6, NECK + 7),
        T(2.3, NECK + 3.4),
      ],
      light,
    );
  // yaka (ışık alan kenar) + yaka cebinde kartvizitler
  c.crease(L, 1, [T(-1.6, NECK + 0.6), T(-0.4, NECK + 3.6), T(-0.8, NECK + 7)]);
  c.crease(L, -1, [T(-3.2, NECK + 5), T(-3.2 + hx * 0.5, HEM)]);
  c.crease(R, 1, [T(3, NECK + 0.6), T(2.8, NECK + 3.4)]);
  c.px('#ffffff', ...T(3.6, NECK + 4), R).px('#cfdbee', ...T(4.5, NECK + 4), R);
  // boyun, baş
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [T(0.7, NECK)[0], T(0, NECK + 1)[1], 1.8],
  ]);
  const hxr = Math.round(hd[0]) + HEAD_AT[0],
    hyr = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, hxr, hyr);
  stampAt(c, EYES[o.eyes ?? 'smug'], hxr + EYES_AT[0], hyr + EYES_AT[1]);
  stampAt(c, MOUTH[o.mouth ?? 'smirk'], hxr + MOUTH_AT[0], hyr + MOUTH_AT[1]);
  // yakın kol
  const free = o.pocket === false,
    nearArm = () => {
      const { ha: nh } = sleeve(c, ns, o.near, false, free);
      if (!free) return;
      if (o.fan) {
        fan(c, nh, o.fan.a, o.fan.w, o.fan.n);
        c.box(KEY.L, Math.round(nh[0]) - 1, Math.round(nh[1]) - 1, 2, 2).px(
          KEY.S,
          Math.round(nh[0]),
          Math.round(nh[1]),
        );
      }
    };
  if (o.cross) {
    nearArm();
    farHand(farArm());
  } else {
    farHand(fh!);
    nearArm();
  }
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const POCKET: Arm = { el: [-2.6, 4], ha: [0.2, 7.4] },
  FAR: Arm = { el: [2.4, 3.8], ha: [6.2, 0.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

/** Bekleyiş: ağırlık arkada, öndeki ayak ritim tutar, kart parmakta oynar. */
const idleF = (i: number) =>
  serkanFigure({
    feet: [
      [-2.6, 0],
      [4.6, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    lean: -0.5,
    near: POCKET,
    far: { el: FAR.el, ha: [6.2, pick(i, 0.4, 0, -0.6, 0)] },
    card: pick<HandCard>(i, 'face', 'face', 'tip', 'tip'),
    hem: pick<Pt>(i, [0, 0], [0, 0], [-0.3, -0.4], [0, 0]),
  });

/** Yürüyüş: rahat, uzun adım; el cepte, ceket eteği geriden gelir, kart adım arasında çevrilir. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.8, 0], [1.6, 0], [-2, 0], [-4.6, 0.6], [-1.6, 3], [2.8, 2.4]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i);
  return serkanFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: pick(i, 0.4, 0, -0.4),
    head: [-0.2, 0],
    hem: [pick(i, -1.8, -1.2, -0.5, -1.4, -1.8, -0.8), lag * 0.5],
    near: { el: [pick(i, -3.2, -2.8, -2.2, -1.8, -2.2, -2.8), 4], ha: [0.2, 7.4] },
    far: { el: [2.4, 3.8], ha: [pick(i, 6, 6.4, 6.8, 6.8, 6.4, 6), 0.4 + lag * 0.6] },
    card: pick<HandCard>(i, 'face', 'tip', 'edge', 'face', 'tip', 'edge'),
  });
}

/** Kart izi: elin üstünde ve altında kısa hız çizgileri [x, y, boy]; kartın ardında, uçları beyaz. */
const dash = (c: Cel, P: [number, number, number][]) =>
  c.light((a, b) => {
    for (const [x, y, n] of P)
      if (Math.floor(b) === y && a >= x && a < x + n) return a > x + n * 0.55 ? '#ffffff' : SKY;
    return null;
  });

/** Kart atışı: deste açılır, kart yakın omuza çekilir, ters elle öne savrulur; sonra "ara beni". */
function attackF(i: number) {
  const P: SerkanPose[] = [
    {
      feet: [
        [-3, 0],
        [3.6, 0],
      ],
      y: 1,
      lean: -1,
      mouth: 'grin',
      pocket: false,
      near: { el: [-3, 1.6], ha: [-6, -1.4] },
      far: { el: [1.2, 4], ha: [-2, 2.6] },
      cross: true,
      card: 'none',
      fan: { a: -0.75, w: 2.3, n: 4 },
    },
    {
      feet: [
        [-3.8, 0],
        [4.6, 1.6],
      ],
      x: -1,
      lean: -3,
      eyes: 'grit',
      mouth: 'grin',
      hem: [0.6, 0],
      pocket: false,
      near: { el: [-3.2, 2.6], ha: [-7, 1.4] },
      far: { el: [0.6, 4], ha: [-4.6, 3] },
      cross: true,
      card: 'back',
      fan: { a: -1, w: 2.2, n: 4 },
    },
    {
      feet: [
        [-6.4, 0.4],
        [6.6, 0],
      ],
      x: 1,
      y: 1,
      lean: 3.6,
      eyes: 'grit',
      mouth: 'shout',
      hem: [-2.6, -0.8],
      pocket: false,
      near: { el: [-4, 1.6], ha: [-8, 3] },
      far: { el: [4.6, 0.2], ha: [9.6, -0.6] },
      card: 'none',
      fan: { a: -1.3, w: 1.9, n: 4 },
      under: (c) =>
        dash(c, [
          [44, 23, 9],
          [43, 24, 7],
          [44, 32, 10],
          [47, 34, 6],
        ]),
      after: (c) => card(c, 'fly', 56, 27),
    },
    {
      feet: [
        [-6.4, 0.6],
        [6.6, 0],
      ],
      x: 1,
      y: 1,
      lean: 3.8,
      mouth: 'grin',
      hem: [-1, -0.3],
      pocket: false,
      near: { el: [-3.8, 2.2], ha: [-7.4, 4.4] },
      far: { el: [4.6, 1], ha: [9.2, 1.6] },
      card: 'none',
      fan: { a: -1.2, w: 1.7, n: 4 },
      under: (c) =>
        dash(c, [
          [52, 24, 9],
          [55, 26, 7],
          [53, 32, 8],
        ]),
    },
    {
      feet: [
        [-4, 0],
        [4.4, 0],
      ],
      lean: -0.4,
      eyes: 'happy',
      mouth: 'grin',
      pocket: false,
      near: { el: [-3, 3.4], ha: [-4.6, 6.6] },
      far: { el: [4.4, 1.8], ha: [6.6, -3] },
      card: 'call',
      fan: { a: -0.9, w: 1, n: 3 },
    },
    {
      feet: [
        [-2.8, 0],
        [3.6, 0],
      ],
      y: -1,
      lean: -0.5,
      near: POCKET,
      far: { el: FAR.el, ha: [6.2, -0.8] },
      card: 'tip',
    },
  ];
  return serkanFigure(P[i]);
}

export interface SerkanFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): SerkanFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]) {
        const ink = d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c;
        d[i] = ink ? 0xec : 255;
        d[i + 1] = ink ? 0xe4 : 255;
        d[i + 2] = ink ? 0xf8 : 255;
      }
    return d;
  },
});

/** Vurulma: el cepten fırlar, kart parmaktan kaçar, yine de toparlar. */
function hitF(i: number): SerkanFrame {
  const recoil = (k: number, o: Partial<SerkanPose> = {}) =>
    serkanFigure({
      feet: [
        [-2.6 - k, 0],
        [3.2 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.5,
      lean: -k,
      eyes: k > 1 ? 'grit' : 'blink',
      mouth: k > 1 ? 'grit' : 'flat',
      hem: [k * 0.4, -k * 0.2],
      pocket: k < 2,
      near: k < 2 ? POCKET : { el: [-3, 2], ha: [-6, 0.6] },
      far: { el: [2.6, 3], ha: [6.4, 0.4 - k * 0.7] },
      ...o,
    });
  if (i === 0) return flash(recoil(3));
  if (i === 1)
    return recoil(3, {
      card: 'none',
      after: (c) => {
        card(c, 'lean', 46, 9);
        card(c, 'flat', 53, 17);
      },
    });
  return recoil(1);
}

/** Yüzükoyun: baş sağda, yanağı yerde; `arm`: beyaz bayrak gibi kalkan kartvizit. */
function prone(o: {
  y?: number;
  eyes: Eyes;
  mouth?: Mouth;
  arm?: number;
  knee?: number;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(SERKAN_W, SERKAN_H),
    G = SERKAN_FOOT + 1 - (o.y ?? 0),
    k = o.knee ?? 0;
  const foot = (x: number, y: number) => {
    const id = c.ball(SHOE, x, y, 2.2, 3);
    c.px(BLUE, x + 1, y - 1, id);
  };
  foot(10, G - 3.4 - k * 0.6);
  c.limb(PANTS_FAR, [
    [28, G - 4.4, 2.4],
    [20, G - 4 - k * 0.3, 2],
    [13, G - 3.8 - k * 0.6, 1.7],
  ]);
  foot(12, G - 2.6);
  c.limb(PANTS, [
    [28, G - 3, 2.6],
    [20.5, G - 2.4, 2.1],
    [15, G - 2.4, 1.8],
  ]);
  // sırt: ceket, ortada yırtmaç
  const id = c.poly(
    NAVY,
    [
      [25, G - 6],
      [31, G - 7.6],
      [38, G - 8.4],
      [43, G - 7],
      [44.4, G - 3],
      [43, G],
      [26, G],
      [24.4, G - 3],
    ],
    (x, y) => toneOf((x - 34) / 14, (y - G + 3.4) / 8),
  );
  c.crease(id, -1, [
    [25, G - 4],
    [32, G - 4.6],
  ]);
  const hx = 41,
    hy = G - 13;
  stampAt(c, cw(HEAD), hx, hy);
  const put = (m: string[], [ex, ey]: Pt) => stampAt(c, cw(m), hx + HEAD.length - ey - m.length, hy + ex);
  put(EYES[o.eyes], EYES_AT);
  put(MOUTH[o.mouth ?? 'flat'], MOUTH_AT);
  if (o.arm) {
    const y = G - 7 - o.arm;
    c.ball(SKIN, 36.6, y, 1.6, 1.6);
    c.limb(NAVY, [
      [37.5, G - 4.6, 2.1],
      [35.4, G - 8, 2],
      [36.4, y + 2.2, 1.8],
    ]);
    c.px(WATCH, 36.4, y + 2.4);
    card(c, 'face', 38.5, y - 3.5);
    c.px(KEY.L, 36, y - 1).px(KEY.S, 37, y - 1);
  } else
    c.limb(NAVY, [
      [39, G - 4, 2.1],
      [34, G - 2.4, 2],
      [30, G - 1.8, 1.8],
    ]);
  o.after?.(c);
  return c;
}

/** Yığılma: deste havaya saçılır, dizler çözülür, yüzükoyun kapaklanır; kartlar üstüne yağar, sonuncusunu kaldırır. */
function deathF(i: number): SerkanFrame {
  if (i === 0)
    return serkanFigure({
      feet: [
        [-3, 0],
        [3.4, 0],
      ],
      x: -1,
      lean: -2.6,
      eyes: 'out',
      mouth: 'shout',
      pocket: false,
      near: { el: [-3, 1], ha: [-6, -1.4] },
      far: { el: [2.8, 2], ha: [6.6, -1.6] },
      card: 'none',
      fan: { a: -0.8, w: 2.3, n: 4 },
    });
  const rain = (P: [keyof typeof CARDS, number, number][]) => (c: Cel) => {
    for (const [k, x, y] of P) card(c, k, x, y);
  };
  if (i === 1)
    return serkanFigure({
      feet: [
        [-2.4, 0],
        [4.4, 1.4],
      ],
      x: -1.6,
      y: 1,
      lean: -3,
      eyes: 'out',
      mouth: 'shout',
      hem: [1, -1],
      pocket: false,
      near: { el: [-3.4, -0.6], ha: [-5.6, -4.6] },
      far: { el: [3.4, -0.4], ha: [6.6, -4] },
      card: 'none',
      after: rain([
        ['lean', 14, 14],
        ['flat', 24, 5],
        ['tip', 45, 6],
        ['edge', 54, 15],
      ]),
    });
  if (i === 2)
    return serkanFigure({
      feet: [
        [-8, 0],
        [-4, 0],
      ],
      x: 0,
      y: 5,
      lean: 3.4,
      eyes: 'out',
      mouth: 'flat',
      hem: [-1, -1.6],
      pocket: false,
      near: { el: [-1.6, 3.4], ha: [-3, 6.8] },
      far: { el: [2, 3.6], ha: [3, 7] },
      card: 'none',
      after: rain([
        ['edge', 13, 10],
        ['tip', 23, 5],
        ['lean', 48, 6],
        ['flat', 56, 14],
      ]),
    });
  if (i === 3)
    return prone({
      y: 2,
      knee: 9,
      eyes: 'out',
      after: rain([
        ['tip', 14, 15],
        ['edge', 27, 9],
        ['flat', 40, 13],
        ['lean', 54, 18],
      ]),
    });
  if (i === 4)
    return prone({
      knee: 4,
      eyes: 'out',
      after: rain([
        ['flat', 15, 27],
        ['lean', 28, 21],
        ['edge', 42, 24],
        ['tip', 56, 30],
      ]),
    });
  return prone({
    eyes: i === 5 ? 'blink' : 'side',
    mouth: i === 5 ? 'flat' : 'smirk',
    arm: i === 5 ? 3 : 8,
    after: rain([
      ['lean', 19, 41],
      ['tip', 29, 38],
      ['flat', 59, 45],
    ]),
  });
}

export const SERKAN_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => SerkanFrame }
> = {
  serkan_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  serkan_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  serkan_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  serkan_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  serkan_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const SERKAN_FRAMES: Record<string, () => SerkanFrame> = Object.fromEntries(
  Object.entries(SERKAN_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#7d402c', '#a9654a', '#cc8a62', '#eab288', '#fbd0a6', '#ffe8cc');
const F_HAND = tones('#a45f45', '#bd7a57', '#d5966d', '#efb98f', '#fbd0a6', '#ffe8cc');
const F_CARD = tones('#6f86b8', '#9db0d6', '#cfdbee', '#f4f7fd', '#ffffff', '#ffffff');
const F_NAVY = tones('#0f1830', '#192648', '#22345e', '#2f4a82', '#3f60a2', '#5a7ec4');
const F_HAIR = tones('#0b0a10', '#13121a', '#1c1a25', '#282534', '#3c384c', '#736e8e');
const F_DARK = tones('#0b0c12', '#14161f', '#1f2230', '#2f3447', '#4c5470', '#8f9ab8');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const SERKAN_FIGURE_W = 120,
  SERKAN_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#17121a',
  c: '#b8704f',
  v: '#d9986f',
  w: '#fffaf0',
  W: '#d5cbd0',
  E: '#1d0d0b',
  I: '#4c2917',
  i: '#85502c',
  g: '#ffffff',
  u: '#c17f5a',
};
type FEyes = 'cool' | 'side' | 'sharp' | 'wink';
/** [yakın göz 11 px, uzak göz 10 px], gözlük camının içinde */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  cool: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '.WWEEEEwwl.',
      '.wwEgEEwwv.',
      '..wEEIiwv..',
      '...wIiwv...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.llllllll.',
      '.WEEEEwwl.',
      '.wEgEEwwv.',
      '.wEEIiwv..',
      '..wIiwv...',
      '...uuu....',
    ],
  ],
  side: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '.WWwwEEEEl.',
      '.wwwwEgEEv.',
      '..wwwEEIi..',
      '...wwwIi...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.llllllll.',
      '.WwwEEEEl.',
      '.wwwEgEEv.',
      '.wwwEEIi..',
      '..wwwIi...',
      '...uuu....',
    ],
  ],
  sharp: [
    [
      '...........',
      'll.........',
      '.lllll.....',
      '.WWllllllll',
      '.wwEgEEwwl.',
      '..wEEIiwv..',
      '...wIiwv...',
      '....uuu....',
    ],
    [
      '..........',
      '........ll',
      '.....llll.',
      'llllllll..',
      '.wEgEEwwl.',
      '.wEEIiwv..',
      '..wIiwv...',
      '...uuu....',
    ],
  ],
  wink: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '.WWEEEEwwl.',
      '.wwEgEEwwv.',
      '..wEEIiwv..',
      '...wIiwv...',
      '....uuu....',
    ],
    [
      '..........',
      '..........',
      '..cccccc..',
      '...llll...',
      '.lll..lll.',
      'll......ll',
      '..........',
      '...uuuu...',
    ],
  ],
};
type FMouth = 'smirk' | 'grin' | 'laugh' | 'hmm' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 4 px solu, 12 px altı */
const F_MOUTH: Record<FMouth, string[]> = {
  smirk: ['...........d', '..........du', '.d......dd..', '..dddddd.rp.', '...rrrpp....', '....uuu.....'],
  grin: ['d..........d', 'dddddddddddd', '.dwwwwwwwwd.', '.dwwwwwwwWd.', '..dwwwwwWd..', '...dddddd...'],
  laugh: [
    'd..........d',
    'dddddddddddd',
    'dwwwwwwwwwWd',
    '.dwwwwwwwWd.',
    '.dmmmmmmmmd.',
    '..dmttttmd..',
    '...dddddd...',
  ],
  hmm: ['............', '....dddddd..', '..dd....uu..', '...rrpp.....', '...uuuu.....'],
  talk: ['d..........d', '.dddddddddd.', '.dwwwwwwwWd.', '.dmmmmmmmmd.', '..dmttttmd..', '...dddddd...'],
  talk2: ['...........d', '.dddddddddd.', '..dwwwwwWd..', '...dddddd...', '....uuu.....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#6e2a28',
  r: '#bd6a5c',
  p: '#dd9080',
  u: '#cc8a62',
  w: '#fffaf0',
  W: '#d8cfd2',
  m: '#5a141a',
  t: '#d05f62',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el biçimi: kart tutan iki parmak, işaret parmağı, "ara beni", açık avuç, deste/telefon kavrayışı, yeni bırakmış */
type HandKind = 'card' | 'one' | 'call' | 'palm' | 'fist' | 'flick' | 'chest';
interface FigHand {
  kind: HandKind;
  /** parmak yönü (0 = yukarı, rad) */
  a?: number;
  k?: number;
  /** −1: aynalı (yakın el) */
  flip?: 1 | -1;
}
interface FigPose {
  head?: Pt;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: [dış, iç] uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  far: FigArm;
  near: FigArm;
  farHand: FigHand;
  /** yoksa el cepte (kadraj dışı) */
  nearHand?: FigHand;
  /** yakın kol gövdeden sonra, uzak kol en önde */
  glint?: boolean;
  fan?: { at: Pt; a: number; w: number; n: number; k?: number };
  phone?: { at: Pt; a: number };
  /** uzak kol gövdenin önünden (ters el gerilmesi, atış) */
  farFront?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

/** Parçanın yerel dikdörtgenini boya (dönmüş kartın bandı, çizgisi): kenarlar temiz kalır. */
function decal(c: Cel, id: number, col: string, at: Pt, a: number, k: number, [u0, v0, u1, v1]: number[]) {
  const B = back(at, a, k),
    R = Math.hypot(Math.max(Math.abs(u0), Math.abs(u1)), Math.max(Math.abs(v0), Math.abs(v1))) * k + 1;
  for (let y = Math.floor(at[1] - R); y <= at[1] + R; y++)
    for (let x = Math.floor(at[0] - R); x <= at[0] + R; x++) {
      const [u, v] = B(x + 0.5, y + 0.5);
      if (u >= u0 && u <= u1 && v >= v0 && v <= v1) c.px(col, x, y, id);
    }
}

/** Büyük kart: üstte mavi bant, altında silik iki çizgi (yazı ve logo yok); `q` yatay daralma (dönerken). */
function bigCard(c: Cel, at: Pt, a: number, k = 1, q = 1) {
  const T = turn(at, a, k),
    B = back(at, a, k),
    w = 9.5 * q;
  const id = c.poly(
    F_CARD,
    [T(-w, -6), T(w, -6), T(w, 6), T(-w, 6)],
    (x, y) => {
      const [u, v] = B(x, y);
      return u / q > 7.8 || v > 4.6 ? 2 : u / q + v > 9 ? 3 : 4;
    },
    { cast: [1, 2] },
  );
  decal(c, id, BLUE, at, a, k, [-w + 1, -5, w - 1, -5 + Math.max(2, 1.6 / k)]);
  decal(c, id, LINE, at, a, k, [-w + 2 * q, -0.4, w * 0.4, -0.4 + 1.05 / k]);
  decal(c, id, '#c6d0e6', at, a, k, [-w + 2 * q, 2.2, w * 0.05, 2.2 + 1.05 / k]);
}

/** Büyük deste: el ekseninde açılan dik kartlar. */
function bigFan(c: Cel, { at, a, w, n, k = 1 }: NonNullable<FigPose['fan']>) {
  for (let i = 0; i < n; i++) {
    const q = a + (i / (n - 1) - 0.5) * w,
      T = turn(at, q, k),
      B = back(at, q, k);
    const id = c.poly(F_CARD, [T(-5.4, -27), T(5.4, -27), T(4, -2), T(-4, -2)], (x, y) =>
      B(x, y)[0] > 3.8 ? 2 : i === n - 1 ? 4 : 3,
    );
    decal(c, id, BLUE, at, q, k, [-4.4, -26, 4.4, -24]);
    decal(c, id, LINE, at, q, k, [-3.4, -21, 1.8, -19.9]);
    decal(c, id, '#c6d0e6', at, q, k, [-3.4, -18.4, 0, -17.3]);
  }
}

/** Büyük el; yerel eksende parmaklar yukarı, başparmak solda (`flip` ile sağda). `front` kartın önündeki parmaklar. */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand) {
  const k = h.k ?? 1,
    f = h.flip ?? 1,
    T0 = turn(at, h.a ?? 0, k),
    T = (x: number, y: number): Pt => T0(x * f, y),
    N = (x: number, y: number, r: number): Node => [...T(x, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p);
  c.limb(F_SKIN, [[...wrist, 3.6 * k], N(0, 3, 4 * k)]);
  const palm = () => c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.6, -1, 5)]),
    folded = () => {
      L(N(4.6, -3.4, 1.9), N(3.6, 1, 1.8));
      L(N(6.4, -1.2, 1.7), N(5.4, 2.6, 1.6));
    };
  switch (h.kind) {
    case 'card': {
      palm();
      L(N(2.6, -3.6, 2), N(4.6, -13, 1.8));
      bigCard(c, T(1, -16), (h.a ?? 0) + 0.12 * f, k * 1.12);
      L(N(-1.6, -3.4, 2.1), N(-0.8, -8, 2), N(0.6, -12.6, 1.8));
      folded();
      L(N(-4.6, 2, 2.1), N(-2, -1.4, 1.9), N(1.4, -1.8, 1.7));
      break;
    }
    case 'one':
      palm();
      L(N(-1.6, -3.4, 2.2), N(-1.8, -9, 2), N(-1.6, -15, 1.8));
      L(N(2.4, -4, 2), N(1.8, 0.6, 1.9));
      folded();
      L(N(-4.8, 2.4, 2.1), N(-2, 0, 2), N(2, 0.4, 1.7));
      break;
    case 'flick':
      palm();
      L(N(-1.8, -3.4, 2.1), N(-2.4, -9, 1.9), N(-2.6, -13.4, 1.7));
      L(N(1.8, -3.8, 2.1), N(2.2, -10, 1.9), N(2.4, -14.4, 1.7));
      folded();
      L(N(-4.6, 2, 2.1), N(-6.6, -2.4, 1.9), N(-7, -5, 1.6));
      break;
    case 'call':
      palm();
      L(N(-3.4, 1, 2.3), N(-7.6, -2.6, 2), N(-10.4, -7, 1.7));
      L(N(4.4, 1, 1.9), N(9, 1, 1.7), N(12.4, -2.4, 1.5));
      for (const [x, y] of [
        [-1.6, -4],
        [1.4, -3.8],
        [4, -2.4],
      ])
        L(N(x, y, 2.1), N(x - 0.6, y + 4.6, 1.9));
      break;
    case 'palm':
      // avuç yukarı, parmaklar dışa açık
      L(N(2.6, 0.6, 2), N(9, 1.6, 1.8), N(13, 0.2, 1.5));
      L(N(2.6, -1.6, 2.1), N(10, -1.4, 1.9), N(14.6, -3.4, 1.5));
      c.limb(F_HAND, [N(-3, 2, 4), N(2.4, -0.6, 3.8)]);
      L(N(2, -3.2, 2), N(8.6, -4.4, 1.8), N(12.8, -7, 1.5));
      L(N(-3, -0.6, 2.2), N(-1.6, -6, 2), N(0.6, -9.4, 1.6));
      break;
    case 'chest':
      // göğse konan el: dört parmak yan yana
      palm();
      for (const [x, y, q] of [
        [-3, -3, -9.6],
        [-0.2, -4, -11.4],
        [2.6, -3.8, -11],
        [5, -2.6, -8.6],
      ])
        L(N(x, y, 2), N(x + 0.4, q, 1.7));
      L(N(-4.6, 2, 2.1), N(-7.2, -2.4, 1.8));
      break;
    default:
      palm();
      for (const [y, q] of [
        [-3.4, 2],
        [-0.4, 2],
        [2.6, 1.9],
      ])
        L(N(5, y, q), N(-0.4, y + 0.4, q - 0.2));
      L(N(-4.6, 1.6, 2.1), N(-3.4, -4.4, 1.9));
  }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola ve uçan karta yer): pozlar 112 px'lik gövde ızgarasında yazılır. */
const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    arm = (a: FigArm): FigArm => ({ s: m(a.s), el: m(a.el), ha: m(a.ha) });
  return {
    ...o,
    far: arm(o.far),
    near: arm(o.near),
    fan: o.fan && { ...o.fan, at: m(o.fan.at) },
    phone: o.phone && { ...o.phone, at: m(o.phone.at) },
  };
};

function serkanBig(pose: FigPose): Cel {
  const o = slide(pose),
    c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  o.under?.(c);
  const sleeveBig = (A: FigArm, r: number, far: boolean) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      ux = (A.ha[0] - A.el[0]) / d,
      uy = (A.ha[1] - A.el[1]) / d,
      cuff = far ? 13 : 9,
      w: Pt = [A.ha[0] - ux * cuff, A.ha[1] - uy * cuff];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [A.ha[0] - ux * 2, A.ha[1] - uy * 2, r * 0.46],
    ]);
    const id = c.limb(
      F_NAVY,
      [
        [...A.s, r],
        [...A.el, r * 0.94],
        [...w, r * 0.8],
      ],
      { cast: [1, 2] },
    );
    // dirsek kıvrımları + kol ağzı
    const mx = A.el[0] - (A.el[0] - A.s[0]) * 0.18,
      my = A.el[1] - (A.el[1] - A.s[1]) * 0.18;
    c.crease(id, -1, [
      [mx - r * 0.7, my - 2],
      [mx + r * 0.5, my + 1],
    ]);
    c.crease(id, -1, [
      [A.el[0] - r * 0.5, A.el[1] + 1],
      [A.el[0] + r * 0.6, A.el[1] - 2],
    ]);
    c.crease(id, -1, [
      [w[0] - ux * 2 - -uy * r, w[1] - uy * 2 - ux * r],
      [w[0] - ux * 2 + -uy * r, w[1] - uy * 2 + ux * r],
    ]);
    return w;
  };
  const farPart = () => {
    const w = sleeveBig(o.far, 7.8, true);
    if (o.fan) bigFan(c, o.fan);
    bigHand(c, o.far.ha, w, o.farHand);
    // akıllı saat: koyu kayış, yeşil ışıklı ekran (elin altında, bilekte)
    const d = Math.hypot(o.far.ha[0] - w[0], o.far.ha[1] - w[1]) || 1,
      ux = (o.far.ha[0] - w[0]) / d,
      uy = (o.far.ha[1] - w[1]) / d,
      q: Pt = [w[0] + ux * 4.4, w[1] + uy * 4.4];
    c.limb(F_DARK, [
      [q[0] + uy * 2.6, q[1] - ux * 2.6, 1.8],
      [q[0] - uy * 2.6, q[1] + ux * 2.6, 1.8],
    ]);
    c.ball(F_DARK, q[0], q[1], 2.7, 2.7);
    const [gx, gy] = [Math.round(q[0]) - 1, Math.round(q[1]) - 1];
    c.box(WATCH, gx, gy, 2, 2).px('#d2f8e6', gx, gy);
  };
  if (!o.farFront) farPart();
  // tişört
  const tee = c.poly(TEE, [T(44, 66), T(62, 66), T(63, 116), T(42, 116)], (x, y) =>
    x > T(58, y)[0] ? 2 : x < T(46, y)[0] ? 2 : y < T(0, 73)[1] ? 3 : 4,
  );
  c.crease(tee, -1, [T(50, 92), T(54, 95), T(57, 94)]).crease(tee, -1, [T(48, 104), T(52, 106)]);
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-6, 14), H(8, 14), T(60.4, 67), T(53, 73), T(45.4, 67)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-7, 15 + k), H(9, 15 + k)]);
    c.crease(id, -1, [H(3, 20), T(55, 70)]);
    c.line('#c3c7da', [T(45, 67.6), T(49, 72), T(53, 73.6), T(57, 72), T(61, 67.6)]);
  }
  // ceket: iki kanat, devrik yaka, cepte kartlar
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 36, (y - 86 - Y) / 60);
  const L = c.poly(
      F_NAVY,
      [
        T(45, 63),
        T(35, 66),
        T(27.4, 69.6),
        T(23.4, 80),
        T(25, 117),
        T(45, 117),
        T(47.4, 100),
        T(47, 84),
        T(46, 72),
      ],
      body,
      { cast: [2, 1] },
    ),
    R = c.poly(
      F_NAVY,
      [
        T(60, 63),
        T(69, 66),
        T(75.6, 69.6),
        T(79, 80),
        T(78, 117),
        T(61, 117),
        T(58.8, 100),
        T(59, 84),
        T(60, 72),
      ],
      body,
    );
  c.crease(L, -1, [T(31, 88), T(34, 100), T(33, 117)]).crease(L, 1, [T(27, 78), T(28, 92)]);
  c.crease(R, -1, [T(73, 90), T(71, 104), T(72, 117)]);
  // yaka cebi: mendil yerine üç kartvizit
  for (const [x, y, a] of [
    [67.6, 82.6, -0.22],
    [72, 82.4, 0.2],
  ]) {
    const P = turn(T(x, y), a);
    c.poly(F_CARD, [P(-3.6, -4), P(3.6, -4), P(3.6, 6), P(-3.6, 6)], (_, y0) => (y0 < P(0, -2)[1] ? 4 : 3));
  }
  const pk = c.poly(F_NAVY, [T(63.6, 86.4), T(76.6, 85.4), T(76.6, 97), T(64, 97)], body, { edge: 'none' });
  c.line('#4d6cb0', [T(64, 86.4), T(76.4, 85.4)], pk).line('#1b294c', [T(64, 87.4), T(76.4, 86.4)], pk);
  const lapel = (p: Pt[], t: number) => c.poly(F_NAVY, p, () => t, { cast: [1, 2] });
  const LL = lapel(
      [T(46, 61.4), T(40.4, 65), T(36, 78), T(40.4, 80), T(38, 83.6), T(47, 104), T(49, 88), T(47.6, 72)],
      4,
    ),
    LR = lapel(
      [
        T(59.6, 61.4),
        T(65, 65),
        T(68.6, 77),
        T(64.6, 79.4),
        T(66.6, 83),
        T(59.4, 104),
        T(57.6, 88),
        T(58.6, 72),
      ],
      3,
    );
  c.crease(LL, 1, [T(41, 66), T(37, 77)]).crease(LR, 1, [T(64.6, 66), T(67.6, 76)]);
  // yüz: kulak, çene hattı
  c.ball(F_SKIN, ...H(-15.2, 3), 2.9, 4.8);
  c.px('#a9654a', ...H(-15.6, 2))
    .px('#a9654a', ...H(-15.6, 3))
    .px('#a9654a', ...H(-14.8, 4));
  c.ball(F_SKIN, ...H(14.8, 3), 2.2, 4.4);
  const face = c.poly(
    F_SKIN,
    [
      H(-14.2, -6),
      H(-14.6, 3),
      H(-13.4, 10.6),
      H(-9.8, 16.4),
      H(-4, 20.4),
      H(2.6, 21),
      H(8, 18.6),
      H(12, 13.6),
      H(14.2, 7),
      H(14.8, 1),
      H(14.4, -7),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.4 - Math.max(0, v - 5) * 0.75 || v > 19 || (v > 14 && u > 6)
        ? 2
        : ((u + 5) / 8) ** 2 + ((v + 8) / 3.4) ** 2 < 1 || ((u + 8) / 4) ** 2 + ((v - 9.4) / 2) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  // hafif sakal: çene hattını izleyen seyrek dama, ince bıyık gölgesi
  for (let y = 5; y <= 21; y++)
    for (let x = -14; x <= 15; x++) {
      const edge = Math.abs(x - 0.4) - (13.6 - Math.max(0, y - 9) ** 2 * 0.1),
        jaw = y > 7 && edge > -4 && edge < 1,
        chin = y > 17,
        lip = y === 11 && x > -4 && x < 8;
      if (!(jaw || chin || lip) || (x + y) & 1) continue;
      c.px(x > 8 || y > 19 ? '#a06a4e' : '#c18a66', X + x, Q + y, face);
    }
  // favoriler + saç: yan kısa, tepe öne ve yukarı taranmış
  c.poly(
    F_HAIR,
    [H(-15.4, -12), H(-12, -13), H(-12.4, -5), H(-13.2, 1.6), H(-14.8, 1.6), H(-15.8, -4)],
    (x) => (x < hx - 14 ? 2 : 1),
  );
  c.poly(F_HAIR, [H(15.6, -12), H(12.4, -13), H(13, -6), H(14, 0), H(15.2, 0), H(15.8, -5)], () => 1);
  const top = c.poly(
    F_HAIR,
    [
      H(-15.6, -8),
      H(-15.8, -15),
      H(-11.4, -21),
      H(-4, -23.8),
      H(3, -26.4),
      H(9.4, -28.4),
      H(14.6, -27.4),
      H(17.4, -22.6),
      H(17, -16),
      H(15.4, -9),
      H(13, -11.6),
      H(8, -14.6),
      H(3, -13.4),
      H(-2, -14.8),
      H(-7, -12.6),
      H(-11, -10),
      H(-13, -6.6),
    ],
    (x, y) => toneOf(((x - hx + 1) / 19) * 0.95, (y - hy + 18) / 12),
    { cast: [1, 2] },
    true,
  );
  // tutamlar: ayrımdan (sol) öne kavis
  for (const [d, p] of [
    [1, [H(-12, -14), H(-6, -19), H(2, -23), H(9, -25.6), H(13, -25)]],
    [1, [H(-10, -18), H(-3, -22.4), H(4, -26), H(9, -28)]],
    [-1, [H(-12.6, -11), H(-7, -16), H(1, -19.6), H(9, -21.4), H(15, -20)]],
    [-1, [H(-14, -14), H(-8, -20), H(0, -24.4), H(8, -27)]],
    [-1, [H(-9, -11.6), H(-2, -16.4), H(6, -17), H(13, -15)]],
    [1, [H(-4, -16.6), H(4, -19), H(11, -18.6)]],
    [1, [H(6, -15), H(11, -14.6), H(15, -11.6)]],
    [-1, [H(12, -28), H(15.6, -23), H(15, -16)]],
  ] as [number, Pt[]][])
    c.crease(top, d, p);
  // jöleden kaçan iki uç
  c.limb(F_HAIR, [
    [...H(10, -26.8), 1.6],
    [...H(15, -28.8), 0.9],
  ]);
  c.limb(F_HAIR, [
    [...H(13.6, -24), 1.8],
    [...H(18, -24), 0.9],
  ]);
  // kaş, göz, gözlük
  const [en, ef] = F_EYES[o.eyes ?? 'cool'];
  c.stamp(X - 12, Q - 3, en, EYE_KEY).stamp(X + 4, Q - 3, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, 0],
    [-1, -3],
  ];
  for (const d of [0, 1, 2]) {
    const q = d === 2 ? 1 : 0;
    c.line(d ? '#22202c' : '#17161e', [
      [X - 13 + q, Q - 8 + bn[0] + d],
      [X - 3 - q, Q - 8 + bn[1] + d],
    ]);
    c.line(d ? '#22202c' : '#17161e', [
      [X + 4 + q, Q - 8 + bf[1] + d],
      [X + 13 - q, Q - 8 + bf[0] + d],
    ]);
  }
  // burun
  c.line('#cc8a62', [
    [X + 3, Q + 4],
    [X + 5, Q + 9],
  ]).line('#ffe8cc', [
    [X + 1, Q + 4],
    [X + 1, Q + 8],
  ]);
  c.px('#7d402c', X - 1, Q + 10)
    .px('#a9654a', X, Q + 10)
    .px('#cc8a62', X + 1, Q + 11)
    .px('#a9654a', X + 2, Q + 10)
    .px('#7d402c', X + 3, Q + 10)
    .px('#a9654a', X + 5, Q + 9);
  c.stamp(X - 5, Q + 13, F_MOUTH[o.mouth ?? 'smirk'], MOUTH_KEY);
  // ince metal çerçeve: üst kenar açık, alt kenar koyu; camda çapraz parıltı
  const wire = '#7c7f98',
    hi = '#c3c7dc';
  for (const [x0, x1] of [
    [X - 14, X - 1],
    [X + 3, X + 14],
  ]) {
    c.line(hi, [
      [x0 + 1, Q - 4],
      [x1 - 1, Q - 4],
    ]).line(wire, [
      [x0 + 2, Q + 6],
      [x1 - 2, Q + 6],
    ]);
    c.line(wire, [
      [x0, Q - 3],
      [x0, Q + 4],
    ]).line(wire, [
      [x1, Q - 3],
      [x1, Q + 4],
    ]);
    c.px(wire, x0 + 1, Q + 5).px(wire, x1 - 1, Q + 5);
    for (let y = Q - 3; y <= Q + 5; y++)
      for (let x = x0 + 1; x < x1; x++) {
        const q = x - x0 + (y - Q);
        if (o.glint ? (q > 3 && q < 8) || q === 9 : y < Q + 1 && (q === 1 || q === 2) && y > Q - 3)
          c.px(o.glint ? '#f4faff' : '#eaf6ff', x, y);
      }
  }
  c.line(hi, [
    [X, Q - 2],
    [X + 2, Q - 2],
  ]);
  c.line(wire, [
    [X - 17, Q - 1],
    [X - 15, Q - 2],
  ]);
  // yakın kol, deste, telefon, eller
  const nearPart = () => {
    const w = sleeveBig(o.near, 8, false);
    if (o.phone) bigPhone(c, o.phone.at, o.phone.a);
    if (o.nearHand) bigHand(c, o.near.ha, w, { flip: -1, ...o.nearHand });
  };
  nearPart();
  if (o.farFront) farPart();
  o.after?.(c);
  return c;
}

/** Telefon: ekranda takvim (gün kareleri, sarı nokta = "bir sonraki toplantı"); yazı yok. */
function bigPhone(c: Cel, at: Pt, a: number) {
  const P = turn(at, a);
  c.poly(F_DARK, [P(-7, -12), P(7, -12), P(7, 12), P(-7, 12)], (x) => (x < P(-5, 0)[0] ? 4 : 2), {
    cast: [2, 2],
  });
  const scr = c.poly(
    tones('#1a2c55', '#24407c', '#3b63b8', SKY, '#cfe2ff', '#ffffff'),
    [P(-5.6, -10), P(5.6, -10), P(5.6, 10), P(-5.6, 10)],
    (_, y) => (y < P(0, -6)[1] ? 2 : 4),
    { edge: 'none' },
  );
  for (let r = 0; r < 4; r++)
    for (let q = 0; q < 4; q++)
      c.px(SKY, ...P(-4 + q * 2.6, -3.4 + r * 3.2), scr).px(SKY, ...P(-3 + q * 2.6, -3.4 + r * 3.2), scr);
  const d = P(1.6, 3);
  c.box('#ffd84d', Math.round(d[0]) - 1, Math.round(d[1]) - 1, 3, 3);
}

/** sağ kenarda mavi kenar ışığı (persona rengi) */
const rim = (c: Cel): SerkanFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        // çizgi olmayan son piksel: sağında dış çizgi, onun sağında boşluk
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        const dark = s[i] + s[i + 1] + s[i + 2] < 330;
        [0x5b, 0x8c, 0xff].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});

/** Hız izi: elden karta incelen üç şerit (figürün arkasında). */
const streak = (c: Cel, a: Pt, b: Pt, w: number) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / d,
    uy = (b[1] - a[1]) / d;
  c.light((x, y) => {
    const u = ((x - a[0]) * ux + (y - a[1]) * uy) / d,
      v = (y - a[1]) * ux - (x - a[0]) * uy;
    if (u < 0 || u > 1) return null;
    for (const [m, r] of [
      [0, 1],
      [-0.62, 0.42],
      [0.62, 0.42],
    ]) {
      const e = Math.abs(v - m * w * u) / (w * 0.34 * r * u);
      if (e < 1) return e < 0.45 ? '#ffffff' : e < 0.75 ? '#bcd6f0' : SKY;
    }
    return null;
  });
};

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe: yüzler aynı yerde durur). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): SerkanFrame => {
  const c = rim(serkanBig(o));
  return {
    w: SERKAN_FIGURE_W,
    h: SERKAN_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(SERKAN_FIGURE_W * SERKAN_FIGURE_H * 4);
      for (let y = 0; y < SERKAN_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + SERKAN_FIGURE_W * 4), y * SERKAN_FIGURE_W * 4);
      }
      return d;
    },
  };
};

const POCKET_BIG: FigArm = { s: [30, 76.4], el: [20.4, 101], ha: [40, 118] };
const FIG_POSES: FigPose[] = [
  // 0 bekleyiş: el cepte, kart iki parmak arasında, tek kaş havada
  {
    lean: -1,
    head: [0, -1],
    near: POCKET_BIG,
    far: { s: [73, 77], el: [89, 98], ha: [92, 80] },
    farHand: { kind: 'card', a: 0.1 },
  },
  // 1 boss'u dinleme: "bir dakika" parmağı, telefonda takvim, göz boss'ta
  {
    lean: -3,
    head: [-1, -1],
    eyes: 'side',
    mouth: 'hmm',
    brows: [
      [0, 1],
      [-2, -4],
    ],
    near: { s: [30, 78], el: [16, 100], ha: [31, 92] },
    nearHand: { kind: 'fist', a: 0.1 },
    phone: { at: [36, 84], a: 0.08 },
    far: { s: [71, 77], el: [92, 96], ha: [89, 74] },
    farHand: { kind: 'one', a: 0.06 },
  },
  // 2 imza: deste iskambil gibi açılır, sırıtış, camda parıltı
  {
    y: 1,
    head: [-1, 0],
    eyes: 'sharp',
    mouth: 'grin',
    brows: [
      [-2, 1],
      [-3, 0],
    ],
    glint: true,
    farFront: true,
    near: POCKET_BIG,
    far: { s: [73, 77], el: [89, 101], ha: [87, 88] },
    farHand: { kind: 'fist', a: 0.05 },
    fan: { at: [86.6, 87], a: 0.02, w: 1.9, n: 5, k: 1.04 },
  },
  // 3 gerilme: el cepten çıkmaz, kart yakın omzun üstüne çekilir
  {
    lean: -5,
    y: 2,
    head: [2, 1],
    eyes: 'sharp',
    mouth: 'smirk',
    brows: [
      [-2, 2],
      [-2, 2],
    ],
    near: { s: [26, 79], el: [17, 102], ha: [38, 119] },
    far: { s: [68, 80], el: [62, 99], ha: [26, 79] },
    farHand: { kind: 'card', a: -0.75 },
    farFront: true,
  },
  // 4 atış: kart ekrana doğru, destenin kalanı peşinden
  {
    lean: 4,
    y: 3,
    head: [-3, 1],
    eyes: 'sharp',
    mouth: 'laugh',
    brows: [
      [-2, 1],
      [-3, 1],
    ],
    near: { s: [34, 80], el: [21, 101], ha: [42, 119] },
    far: { s: [75, 81], el: [88, 100], ha: [90, 84] },
    farHand: { kind: 'flick', a: 0.34, k: 1.16 },
    farFront: true,
    under: (c) => streak(c, [62 + OX, 88], [100 + OX, 44], 15),
    after: (c) => {
      bigCard(c, [98 + OX, 47], 0.38, 1.6);
      bigCard(c, [80 + OX, 17], -0.5, 0.82, 0.8);
      bigCard(c, [105 + OX, 21], 0.7, 0.66, 0.5);
      bigCard(c, [108 + OX, 76], -0.35, 0.72, 0.8);
    },
  },
  // 5 "ara beni": göz kırpar, başparmak kulakta serçe çenede
  {
    lean: -2,
    eyes: 'wink',
    mouth: 'grin',
    brows: [
      [-1, -2],
      [0, 0],
    ],
    near: POCKET_BIG,
    far: { s: [71, 77], el: [87, 90], ha: [76, 48] },
    farHand: { kind: 'call', a: -1.25, flip: -1 },
  },
  // 6–7 söz: el göğüste, avuç açık; iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): FigPose => ({
    lean: 1,
    y: i ? 1 : 0,
    head: [0, i ? 0 : -1],
    eyes: 'cool',
    mouth,
    brows: [
      [0, -1],
      [-1, -3],
    ],
    near: { s: [31, 77], el: [19, 103], ha: [40, 90] },
    nearHand: { kind: 'chest', a: 0.95, flip: 1 },
    far: { s: [74, 77], el: [87, 100], ha: [99, i ? 86 : 83] },
    farHand: { kind: 'palm', a: -0.12 },
  })),
];

export const SERKAN_FIGURE_FRAMES: Record<string, () => SerkanFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`serkanf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken, imza hareketi, söz (iki ağız karesi dönüşümlü). */
export const SERKAN_FIGURE_USE = { idle: [0], listen: [1], move: [2, 3, 4, 5], talk: [6, 7] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const SERKAN_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
