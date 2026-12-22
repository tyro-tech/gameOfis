import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Lodos Erhan v2 (Cenk 2026-12-22: "tüm karakterleri böyle çizelim"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: koyu yeşil kapüşonlu (kapüşon ensede, beyaz ipler), rüzgârda dağılan kumral saç, kot, spor ayakkabı, yeşil
 * halkalı radar tablet. Rüzgâr hep onun etrafında: saç, ipler ve etek her karede havaya göre durur (`Hair`, `wind`).
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`erhan_idle_0`…). Duruşu: uzak elde radar (çizgisi
 * döner), yakın avuç açık, havayı yoklar. Saldırı = Lodos: kol arkada rüzgârı toplar, kırbaç gibi öne savrulur; saç,
 * ipler ve kâğıtlar rüzgârla öne uçar. Rüzgârın kendisi oyundaki efekttir, karede yalnız elden çıkışı var. Yığılınca
 * kendi rüzgârı onu sırtüstü yatırır; hava diner, saç ilk kez düz durur, son kâğıt yüzüne iner.
 *
 * Büyük figür 120×92 (`erhanf_0..9`): bekleyiş; boss'u dinlerken parmağını ıslatır, kaldırır, "olmaz" diye başını iki
 * yana sallar; imza hareketi (toplama, savurma, hava açtı); söz (hava durumu sunar gibi, iki ağız karesi). Radardaki
 * kırmızı nokta boss'tur: bekleyişte kenarda, dinlerken ortada, savurmadan sonra yok. Hiçbir karede yazı yok.
 */

const HOOD = tones('#12201a', '#1d3229', '#2b493b', '#3f6a55', '#5a8d72', '#8cbb9f');
const HOOD_IN = tones('#0d1713', '#14231c', '#1b2f26', '#243f33', '#2f5242', '#3f6a55');
const JEANS = tones('#121a2c', '#1e2c47', '#2f4468', '#47628d', '#6884b0', '#9db6d8');
const JEANS_FAR = tones('#0f1625', '#18243b', '#253654', '#374d72', '#4c6690', '#6884b0');
const SHOE = tones('#101218', '#1e222c', '#30353f', '#4a505d', '#727a8a', '#a7aebb');
const SKIN = tones('#7a4434', '#ab6f56', '#d39b78', '#f0c39d', '#fddcbb', '#fff0dc');
const SOLE = '#e6e8ec',
  CORD = '#f1eee4',
  CORD_S = '#b9bdb4',
  G = '#5be0a3',
  MINT = '#c4ffe2',
  MOSS = '#2b8f66',
  RED = '#ff5d6e',
  WIND = '#bfe9ff',
  WIND_S = '#7fbfe0';

/** harf → renk (baş, saç, tablet ve kâğıt haritaları) */
const KEY: Record<string, string> = {
  k: '#4a2f1b',
  n: '#6b4628',
  h: '#8f6239',
  H: '#b17f4b',
  s: '#d0a067',
  z: '#edcb94',
  L: '#fddcbb',
  S: '#f0c39d',
  d: '#d39b78',
  D: '#ab6f56',
  B: '#7a5130',
  l: '#4a2d20',
  w: '#fffdf6',
  e: '#22140e',
  i: '#6e4a2c',
  m: '#93463f',
  r: '#5a1c1c',
  // tablet
  P: '#4d7a62',
  p: '#28463a',
  Q: '#10261b',
  G,
  M: MINT,
  g: MOSS,
  R: RED,
  // kâğıt
  t: '#ffffff',
  T: '#e3e9f2',
  '2': '#c3cede',
  '3': '#93a0b8',
};

/** Baş 13×13: yüz ve kulak; saç ayrı haritadır. Köşe çene altı ortasına göre. */
const HEAD = [
  '.............',
  '.............',
  '...LLLLLLL...',
  '..LLLLLLLLS..',
  '.SLLLLLLLLSS.',
  '.SLLLLLLLLSS.',
  '.SLLLLLLLLSS.',
  'dSdLLLLLLLSS.',
  'dDdLLLLLLLSS.',
  '.dSLLLLLLSSS.',
  '..SLLLLLLSSd.',
  '..dSLLLLSSd..',
  '...dSSSSSd...',
];
const HEAD_AT: Pt = [-7, -12];
type Hair = 'calm' | 'calm2' | 'back' | 'up' | 'fwd' | 'fwd2' | 'flat';
/** Saç, rüzgâra göre: köşe baş haritasında (−4, −3); 20 sütun. */
const HAIR: Record<Hair, string[]> = {
  calm: [
    '....................',
    '.........HHHHH......',
    '..hH...HHsszssHh....',
    '...hHHHssssHHssHn...',
    '.hHHHHHssHHHssHHn...',
    '...nhHHHHhhHHhhnn...',
    '..hhhhHhnn.nn..n....',
    '....nhhn............',
    '...hhnn.............',
    '.....n..............',
  ],
  calm2: [
    '....................',
    '.hH......HHHHH......',
    '..hHH..HHsszssHh....',
    '....HHHssssHHssHn...',
    '..hHHHHssHHHssHHn...',
    'hhhhhHHHHhhHHhhnn...',
    '....hhHhnn.nn..n....',
    '..hhhhhn............',
    '....nnn.............',
    '.....n..............',
  ],
  back: [
    '....................',
    '...hHHh..HHHHh......',
    'hHHHHHHHHsszssHh....',
    '..nhHHHssssHHssHn...',
    'hhHHHHHssHHHHsHHn...',
    '..nnhHHHHhhHHhhnn...',
    'hhhhhhHhnn.nn..n....',
    '...nnhhn............',
    '..hhhnn.............',
    '....nn..............',
  ],
  up: [
    '....................',
    '.........HH..hH.....',
    '....hH.HHssHHsH.hh..',
    '.....HHHssszssHHh...',
    '...hHHHssssHHsHhn...',
    '..hH.HHHsHHHHHhhhn..',
    '...nhHHhnhHn.hn.nn..',
    '....nhhn............',
    '...hnnn.............',
    '....................',
  ],
  fwd: [
    '....................',
    '.........HHHHHh.HH..',
    '......hHHssszssHHh..',
    '.....HHssssHHssHHHHh',
    '....hHHssHHHsssHHh..',
    '....hHHHHhhHHHHHHHhh',
    '...nhhhnnn.hHHhhhn..',
    '....nhn......nhhn...',
    '....hn..............',
    '....................',
  ],
  fwd2: [
    '....................',
    '........HHHHHh......',
    '......hHsszsssHHhHHh',
    '.....HHssssHHssHHh..',
    '....hHHssHHHsssHHHHh',
    '....hHHHHhhHHHHHHhn.',
    '...nhhhnnn.hHHhhhhh.',
    '....nhn......nhhn...',
    '....hn..............',
    '....................',
  ],
  flat: [
    '....................',
    '....................',
    '.......hHHHHHhh.....',
    '.....hHHsszssHHh....',
    '....hHHssssHHsHhn...',
    '....hHHHsHHHHHHhhn..',
    '...nhHHhHHhHHhHhhn..',
    '...nhhHhhHnhHn.hnn..',
    '...nhhnnhn.nh...n...',
    '....nn...n..........',
  ],
};
const HAIR_AT: Pt = [-4, -3];

type Eyes = 'calm' | 'shut' | 'keen' | 'up' | 'wince' | 'out';
/** kaş + göz: köşe baş haritasında (3, 5) */
const EYES: Record<Eyes, string[]> = {
  calm: ['.BBB..BB.', '.........', '..lll..ll', '..wei..we', '.........'],
  shut: ['.BBB..BB.', '.........', '.........', '.llll.lll', '..dd...d.'],
  keen: ['.........', '.BBB..BBB', '.llll.lll', '..wei..we', '..wei..we'],
  up: ['.BBB..BBB', '..lll..ll', '..wei..we', '..www..ww', '.........'],
  wince: ['.........', '.BBBB.BBB', '.........', '..lll..ll', '.l....l..'],
  out: ['.BBB..BBB', '.........', '..l.l.l.l', '...l...l.', '..l.l.l.l'],
};
const EYES_AT: Pt = [3, 4];
type Mouth = 'calm' | 'flat' | 'blow' | 'open';
/** köşe baş haritasında (6, 9) */
const MOUTH: Record<Mouth, string[]> = {
  calm: ['....m', '.mmm.'],
  flat: ['.....', '.mmm.'],
  blow: ['..mm.', '..rm.'],
  open: ['.mrrm', '.mrrm'],
};
const MOUTH_AT: Pt = [6, 9];

/** Radar tablet: halka, dönen tarama çizgisi (4 yön), kırmızı nokta = boss */
const RADAR = (sweep: number, blip = true) => {
  const rows = [
    'PPPPPPPp',
    'PQGGGGQp',
    'PGQQQQGp',
    'PGQQQQGp',
    'PGQQQQGp',
    'PGQQQQGp',
    'PQGGGGQp',
    'pppppppp',
  ].map((r) => r.split(''));
  for (const [x, y] of [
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
  ][((sweep % 4) + 4) % 4])
    rows[y][x] = 'M';
  if (blip) rows[2][5] = 'R';
  return rows.map((r) => r.join(''));
};

/** Kâğıtlar (elle): rüzgârda dönen A4; gri satır izleri, yazı yok. */
const PAPERS = {
  face: ['..ttttt', '.t333t2', '.ttttt2', 't333t2.', 'ttttt2.', '22222..'],
  tilt: ['ttttt..', 't333t2.', '.ttttt2', '.t333t2', '..ttttt', '..22222'],
  curl: ['ttttt...', 't333tt2.', '.tttttt2', '..t333t2', '...22222'],
  flat: ['..tttttt', '.222222.'],
  edge: ['.t2', '.t2', '.t2', 't2.', 't2.', '2..'],
};
type Paper = keyof typeof PAPERS;

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface ErhanPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  hair?: Hair;
  eyes?: Eyes;
  mouth?: Mouth;
  /** rüzgâr: ip, etek ve kapüşon kayması (− geri, + ileri) */
  wind?: Pt;
  near: Arm;
  far: Arm;
  /** uzak eldeki radar: tarama yönü; `null` elde yok */
  radar?: number | null;
  /** gövde dönüşü: yakın omuz öne (savurma) */
  twist?: number;
  /** yakın avuç açık (parmaklar ayrık) */
  palm?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const ERHAN_W = 64,
  ERHAN_H = 60,
  ERHAN_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const ERHAN_ANCHOR = { x: 0.5, y: 44 / ERHAN_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -13.6,
  NECK = -22;

function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.7) / 3.3,
      ny = (py - y + 0.2) / 3;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.75, ny * 0.85) : 0;
  });
  c.line(
    SOLE,
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
}

/** İki kemikli bacak: dar kot, paça bir kıvrım. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = ERHAN_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 3.2,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 5.1 * 5.1 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B],
    ramp = far ? JEANS_FAR : JEANS;
  shoe(c, fx, y);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 2.4],
    [kn[0], kn[1], 1.95],
    [ax, ay, 1.75],
  ]);
  c.line(
    far ? '#6884b0' : '#9db6d8',
    [
      [ax - 2, ay + 1],
      [ax + 1, ay + 1],
    ],
    id,
  );
}

const stampAt = (c: Cel, rows: string[], x: number, y: number) =>
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
const paper = (c: Cel, k: Paper, x: number, y: number) =>
  stampAt(c, PAPERS[k], x - PAPERS[k][0].length / 2, y - PAPERS[k].length / 2);
const papers = (P: [Paper, number, number][]) => (c: Cel) => {
  for (const [k, x, y] of P) paper(c, k, x, y);
};
/** haritayı 90° sola yatır: tepe sola, yüz yukarı (sırtüstü) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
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

/** Rüzgâr izi: kısa yatay çizgiler [x, y, boy]; figürün ardında, dış çizgisi yok. Oyun kahramana parlak kenar çizer:
 * çizgiler en az 5 px aralıklı durur ki kenarlar birleşip leke olmasın. */
const puff = (c: Cel, P: [number, number, number][]) =>
  c.light((a, b) => {
    for (const [x, y, n] of P)
      if (Math.floor(b) === y && a >= x && a < x + n)
        return a > x + n * 0.3 && a < x + n * 0.8 ? '#ffffff' : WIND;
    return null;
  });

/** açık avuç, kolun yönüne göre: birleşik parmaklar + ayrık başparmak */
const PALM = {
  back: ['.LS.', 'LLSS', 'LSSd', 'SS..'],
  up: ['LL.S', 'LLSS', 'LSSd', '.Sd.'],
  fwd: ['.LS..', 'LLSSS', 'LSSd.', '.LS..'],
};
/** Kırbaç izi: elin arkadan tepeden öne çizdiği yay; ele doğru kalınlaşır. */
const whip = (c: Cel, x: number, y: number, rx: number, ry: number, a0: number, a1: number) =>
  c.light((a, b) => {
    const dx = (a - x) / rx,
      dy = (b - y) / ry,
      t = (Math.atan2(dy, dx) - a0) / (a1 - a0);
    if (t < 0 || t > 1) return null;
    const e = Math.abs(Math.hypot(dx, dy) - 1) * ((rx + ry) / 2),
      w = 0.5 + 1.7 * t;
    return e > w ? null : e < w * 0.5 ? '#ffffff' : WIND;
  });
function sleeve(c: Cel, s: Pt, a: Arm, far: boolean, palm = false) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    u: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
    r = far ? 1.8 : 1.95,
    w: Pt = [ha[0] - u[0] * 2, ha[1] - u[1] * 2];
  if (far) c.ball(SKIN, ha[0], ha[1], 1.6, 1.6);
  const id = c.limb(
    HOOD,
    [
      [s[0], s[1], r],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.1],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  // lastikli kol ağzı
  c.crease(id, -1, [
    [w[0] + u[0] - u[1] * 2 - 0.5, w[1] + u[1] + u[0] * 2 - 0.5],
    [w[0] + u[0] + u[1] * 2 - 0.5, w[1] + u[1] - u[0] * 2 - 0.5],
  ]);
  if (!far)
    stampAt(
      c,
      palm ? PALM[u[0] > 0.5 ? 'fwd' : u[1] < 0 ? 'up' : 'back'] : ['LLS', 'LSS', '.Sd'],
      ha[0] - 1.5,
      ha[1] - 1.5,
    );
  return ha;
}

export function erhanFigure(o: ErhanPose): Cel {
  const c = new Cel(ERHAN_W, ERHAN_H),
    X = CX + (o.x ?? 0),
    Y = ERHAN_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    [wx, wy] = o.wind ?? [-0.6, 0],
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)),
    HEM = HIP + 1.6;
  // kapüşon: ensede, rüzgârla şişer
  c.limb(HOOD_IN, [
    [...T(-1, NECK + 0.6), 3.4],
    [...T(-3.4 + Math.min(0, wx) * 0.5, NECK + 1.4 + wy * 0.3), 3],
  ] as Node[]);
  leg(c, true, T(1.6, HIP), o.feet[1]);
  leg(c, false, T(-1.3, HIP), o.feet[0]);
  const fs = T(3.6, NECK + 3),
    ns = T(-3.5 + (o.twist ?? 0), NECK + 3.1);
  const fh = sleeve(c, fs, o.far, true);
  // gövde: bol kapüşonlu, lastikli etek
  const light = (x: number, y: number) => toneOf((x - X + 0.2) / 7.8, (y - Y + 18) / 15),
    B = c.poly(
      HOOD,
      [
        T(-2.6, NECK + 0.4),
        T(-4.7, NECK + 2),
        T(-4.5, NECK + 5.6),
        T(-4.4 + wx * 0.7, HEM - 1 + wy),
        T(-3.7 + wx * 0.8, HEM + 0.6 + wy),
        T(3.7 + wx * 0.8, HEM + 0.6 + wy * 0.4),
        T(4.3 + wx * 0.7, HEM - 1 + wy * 0.4),
        T(4.4, NECK + 5.6),
        T(4.3, NECK + 2),
        T(3, NECK + 0.4),
      ],
      light,
      { cast: [1, 0] },
    );
  c.crease(B, -1, [T(-5 + wx * 0.7, HEM - 1 + wy), T(4.6 + wx * 0.7, HEM - 1 + wy * 0.4)]);
  // kanguru cebi
  c.crease(B, -1, [T(-1.6, HEM - 2.4), T(-0.6, HEM - 4.6), T(3, HEM - 4.6), T(3.8, HEM - 2.4)]);
  // boyun, kapüşon ağzı, ipler
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.8],
    [T(0.8, NECK)[0], T(0, NECK + 0.8)[1], 1.7],
  ]);
  c.limb(HOOD, [
    [...T(-3.4, NECK - 0.4), 1.5],
    [...T(-0.4, NECK + 2.2), 1.5],
    [...T(2.4, NECK + 1.8), 1.3],
    [...T(3.8, NECK + 0.2), 1.1],
  ] as Node[]);
  const cord = (x: number, n: number) => {
    const [px, py] = T(x, NECK + 3.4).map(Math.round),
      s = Math.round(Math.max(-2, Math.min(2, wx * 0.8)));
    for (let k = 0; k < n; k++)
      c.px(k === n - 1 ? CORD_S : CORD, px + (k > 1 ? s : 0), py + k - (Math.abs(s) > 1 && k > 1 ? 1 : 0));
  };
  cord(-1.2, 4);
  cord(1.6, 3);
  // baş
  const hx = Math.round(hd[0]) + HEAD_AT[0],
    hy = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, hx, hy);
  stampAt(c, EYES[o.eyes ?? 'calm'], hx + EYES_AT[0], hy + EYES_AT[1]);
  stampAt(c, MOUTH[o.mouth ?? 'calm'], hx + MOUTH_AT[0], hy + MOUTH_AT[1]);
  stampAt(c, HAIR[o.hair ?? 'calm'], hx + HAIR_AT[0], hy + HAIR_AT[1]);
  // radar uzak elde, başparmak kenarda
  if (o.radar !== null) {
    const x = Math.round(fh[0]),
      y = Math.round(fh[1]);
    stampAt(c, RADAR(o.radar ?? 0), x - 1, y - 7);
    c.px(KEY.L, x, y - 1)
      .px(KEY.S, x + 1, y - 1)
      .px(KEY.S, x, y)
      .px(KEY.d, x + 1, y);
  }
  sleeve(c, ns, o.near, false, o.palm);
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const FAR: Arm = { el: [1.8, 4], ha: [5.6, 2.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

/** Bekleyiş: hafif geriye yaslı, avucu havaya açık; saç ve ipler kıpırdar, radar çizgisi döner. */
const idleF = (i: number) =>
  erhanFigure({
    feet: [
      [-3, 0],
      [4.6, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    lean: -0.9,
    hair: pick<Hair>(i, 'calm', 'calm2', 'calm', 'calm2'),
    wind: pick<Pt>(i, [-0.8, 0], [-1.3, -0.3], [-0.8, 0], [-0.4, 0]),
    near: { el: [-2.4, 3.8], ha: [pick(i, -5.4, -5.6, -5.4, -5.2), pick(i, 6.2, 5.8, 5.4, 5.8)] },
    palm: true,
    far: FAR,
    radar: i,
  });

/** Yürüyüş: uzun, hafif adım; rüzgâr arkada kalır, radar önde sabit. */
function walkF(i: number) {
  const foot = (j: number): Pt => pick<Pt>(j, [5, 0], [1.6, 0], [-2.2, 0], [-5, 0.8], [-1.6, 3.2], [3, 2.6]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i);
  return erhanFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 0.9,
    hair: pick<Hair>(i, 'back', 'calm2', 'calm', 'back', 'calm2', 'calm'),
    wind: [pick(i, -2.2, -1.8, -1.2, -2.2, -1.8, -1.2), lag * 0.5],
    near: {
      el: [pick(i, -3.2, -2.6, -1.4, -0.2, -1.4, -2.6), 3.9],
      ha: [pick(i, -5, -3.2, -0.4, 2.4, -0.4, -3.2), pick(i, 7, 7.8, 8.2, 7, 8.2, 7.8)],
    },
    far: { el: [1.8, 4], ha: [5.4, 2.4 + lag * 0.5] },
    radar: i,
  });
}

/** Lodos: kol arkada rüzgârı toplar, geriye gerilir, kırbaç gibi öne savrulur; kâğıtlar önden uçar. */
function attackF(i: number) {
  const P: ErhanPose[] = [
    {
      feet: [
        [-3, 0],
        [3.6, 0],
      ],
      y: 1,
      lean: -1.6,
      eyes: 'keen',
      mouth: 'flat',
      hair: 'up',
      wind: [-1.4, -1],
      palm: true,
      near: { el: [-3.8, 0.8], ha: [-7, -2.6] },
      far: { el: [1.8, 4], ha: [5, 3] },
      radar: 0,
      under: (c) =>
        puff(c, [
          [10, 20, 6],
          [8, 26, 5],
          [12, 33, 6],
        ]),
      after: papers([
        ['flat', 14, 41],
        ['edge', 51, 40],
      ]),
    },
    {
      feet: [
        [-4, 0],
        [5, 2],
      ],
      x: -1,
      lean: -3.6,
      eyes: 'keen',
      mouth: 'blow',
      hair: 'back',
      wind: [-2.4, -1],
      palm: true,
      near: { el: [-3.8, -1.8], ha: [-6.6, -6.4] },
      far: { el: [1.8, 4], ha: [5, 3.4] },
      radar: 1,
      under: (c) =>
        puff(c, [
          [5, 12, 9],
          [3, 17, 8],
          [7, 23, 6],
          [4, 28, 7],
        ]),
      after: papers([
        ['tilt', 9, 34],
        ['edge', 18, 6],
      ]),
    },
    {
      feet: [
        [-6.8, 0.4],
        [6.4, 0],
      ],
      x: 0.6,
      y: 1,
      lean: 3.8,
      eyes: 'keen',
      mouth: 'open',
      hair: 'fwd',
      wind: [3, -0.8],
      palm: true,
      twist: 3.4,
      near: { el: [5, 0.6], ha: [11.4, -1] },
      far: { el: [-8, 3], ha: [-13.4, 5] },
      radar: 2,
      under: (c) => {
        whip(c, 30, 28, 17, 23, -1.95, -0.06);
        puff(c, [
          [51, 20, 9],
          [49, 26, 13],
          [50, 32, 10],
        ]);
      },
      after: papers([
        ['curl', 57, 12],
        ['tilt', 57, 41],
      ]),
    },
    {
      feet: [
        [-6.8, 0.6],
        [6.4, 0],
      ],
      x: 0.8,
      y: 1,
      lean: 4,
      eyes: 'calm',
      mouth: 'blow',
      hair: 'fwd2',
      wind: [2.6, -0.4],
      palm: true,
      twist: 3.4,
      near: { el: [4.8, 2], ha: [10.6, 4] },
      far: { el: [-8, 3.4], ha: [-13, 6] },
      radar: 3,
      under: (c) =>
        puff(c, [
          [53, 25, 8],
          [50, 31, 11],
          [53, 37, 7],
        ]),
      after: papers([['edge', 60, 16]]),
    },
    {
      feet: [
        [-4, 0],
        [4.4, 0],
      ],
      lean: 1,
      eyes: 'shut',
      mouth: 'calm',
      hair: 'up',
      wind: [1, -0.4],
      near: { el: [-0.6, 4], ha: [2.8, 7] },
      far: { el: [1.8, 4], ha: [5, 4.4] },
      radar: 0,
      after: papers([['flat', 52, 14]]),
    },
    {
      feet: [
        [-3, 0],
        [4.6, 0],
      ],
      y: -1,
      lean: -0.6,
      hair: 'calm2',
      wind: [-0.6, 0],
      palm: true,
      near: { el: [-2, 4], ha: [-4, 7] },
      far: FAR,
      radar: 1,
      after: papers([['tilt', 52, 26]]),
    },
  ];
  return erhanFigure(P[i]);
}

export interface ErhanFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): ErhanFrame => ({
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

/** Vurulma: radar elden fırlar, iki eliyle havada yakalar. */
function hitF(i: number): ErhanFrame {
  const recoil = (k: number, o: Partial<ErhanPose> = {}) =>
    erhanFigure({
      feet: [
        [-2.6 - k, 0],
        [3.2 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.5,
      lean: -k,
      eyes: 'wince',
      mouth: k > 1 ? 'open' : 'flat',
      hair: k > 1 ? 'fwd' : 'up',
      wind: [k * 0.7, -k * 0.3],
      near: { el: [1.6, 3.4], ha: [6.4, 0.4] },
      far: { el: [2.8, 2.6], ha: [6.6, -1.4] },
      radar: null,
      after: (c) => stampAt(c, RADAR(1), 43, 8),
      ...o,
    });
  if (i === 0) return flash(recoil(3));
  if (i === 1) return recoil(3);
  return recoil(1, {
    near: { el: [-0.6, 4], ha: [4.6, 5.4] },
    far: { el: [2.2, 4], ha: [4, 3.4] },
    radar: 2,
    after: undefined,
  });
}

/** Sırtüstü: baş solda, yüz yukarı; dizin biri dik. */
function supine(o: {
  y?: number;
  hair?: Hair;
  eyes: Eyes;
  mouth?: Mouth;
  /** diz yüksekliği */
  knee?: number;
  /** yüzdeki kâğıt */
  cover?: boolean;
  /** kalkık yakın el (yükseklik) */
  arm?: number;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(ERHAN_W, ERHAN_H),
    Q = ERHAN_FOOT + 1 - (o.y ?? 0),
    k = o.knee ?? 7;
  const foot = (x: number, y: number) => {
    const id = c.ball(SHOE, x, y, 2, 3);
    c.line(
      SOLE,
      [
        [x + 1, y - 2],
        [x + 1, y + 2],
      ],
      id,
    );
  };
  // uzak bacak uzanmış, yakın bacak dizden dik
  foot(55.4, Q - 3.6);
  c.limb(JEANS_FAR, [
    [37, Q - 4, 2.4],
    [45, Q - 3.8, 2],
    [53, Q - 2.8, 1.7],
  ]);
  c.limb(HOOD_IN, [
    [22, Q - 3.4, 3],
    [25, Q - 3, 3.2],
  ]);
  const id = c.poly(
    HOOD,
    [
      [23.6, Q - 6.4],
      [27, Q - 7.8],
      [33, Q - 7.8],
      [38.4, Q - 6.4],
      [39.4, Q - 3],
      [38, Q],
      [24.6, Q],
      [23, Q - 3],
    ],
    (x, y) => toneOf((x - 31) / 13, (y - Q + 3.4) / 7.6),
  );
  c.crease(id, -1, [
    [37, Q - 7],
    [37.6, Q],
  ]);
  c.line(CORD, [
    [25, Q - 6],
    [28, Q - 5],
    [30, Q - 5],
  ]);
  const shoeY = Q;
  shoe(c, 47, shoeY);
  c.limb(JEANS, [
    [37, Q - 3.6, 2.6],
    [42.4, Q - 3.6 - k, 2.1],
    [46.4, Q - 3.6, 1.8],
  ]);
  const hx = 11,
    hy = Q - 14,
    put = (m: string[], [ex, ey]: Pt) => {
      const w = Math.max(...m.map((q) => q.length));
      stampAt(c, ccw(m), hx + ey, hy + HEAD[0].length - ex - w);
    };
  put(HEAD, [0, 0]);
  put(EYES[o.eyes], EYES_AT);
  put(MOUTH[o.mouth ?? 'flat'], MOUTH_AT);
  put(HAIR[o.hair ?? 'up'], HAIR_AT);
  if (o.arm) {
    const y = Q - 7 - o.arm;
    c.limb(HOOD, [
      [27, Q - 5, 2.1],
      [30.6, Q - 8, 2],
      [30.4, y + 2.4, 1.8],
    ]);
    stampAt(c, PALM.up, 29, y - 2);
  } else {
    c.limb(HOOD, [
      [26, Q - 4, 2.1],
      [30, Q - 2.2, 2],
      [34, Q - 1.9, 1.8],
    ]);
    stampAt(c, ['LS.', 'LSS', 'SSd'], 35, Q - 4);
  }
  if (o.cover) {
    // kâğıt yüzün üstüne iner, iki ucu sarkar
    const p = c.poly(
      tones('#93a0b8', '#c3cede', '#e3e9f2', '#ffffff', '#ffffff', '#ffffff'),
      [
        [14, Q - 13],
        [19, Q - 14.8],
        [26, Q - 13.4],
        [27.6, Q - 4.4],
        [22, Q - 3],
        [15.6, Q - 4.2],
      ],
      (x, y) => (x > 25 || y > Q - 5 ? 2 : 3),
    );
    for (const [y, x1] of [
      [11, 23],
      [9, 24],
      [7, 21],
    ])
      c.line(
        KEY['3'],
        [
          [17, Q - y],
          [x1, Q - y],
        ],
        p,
      );
  }
  o.after?.(c);
  return c;
}

/** Yığılma: kendi rüzgârı kaldırır, sırtüstü yatırır; hava diner, son kâğıt yüzüne iner. */
function deathF(i: number): ErhanFrame {
  const fly = (x: number, y: number) => (c: Cel) => stampAt(c, RADAR(3, false), x, y);
  if (i === 0)
    return erhanFigure({
      feet: [
        [-3.2, 0],
        [4.6, 0],
      ],
      x: -1,
      lean: -2.6,
      eyes: 'out',
      mouth: 'open',
      hair: 'up',
      wind: [-1, -1.4],
      palm: true,
      near: { el: [-3.6, 0.6], ha: [-6.6, -2.4] },
      far: { el: [2.8, 1.8], ha: [6.6, -1.6] },
      radar: 0,
    });
  if (i === 1)
    return erhanFigure({
      feet: [
        [-1, 1.4],
        [6.4, 4.6],
      ],
      x: -2.4,
      y: -1,
      lean: -5,
      head: [0.6, 1],
      eyes: 'out',
      mouth: 'open',
      hair: 'fwd',
      wind: [2.4, -1.6],
      palm: true,
      near: { el: [-2.4, -2.4], ha: [-4, -6.6] },
      far: { el: [3.8, -0.6], ha: [7.4, -3.6] },
      radar: null,
      under: (c) =>
        puff(c, [
          [40, 28, 13],
          [43, 33, 12],
          [41, 23, 9],
        ]),
      after: (c) => {
        fly(46, 6)(c);
        papers([
          ['tilt', 54, 22],
          ['edge', 9, 12],
        ])(c);
      },
    });
  if (i === 2)
    return supine({
      y: 9,
      knee: 9,
      hair: 'back',
      eyes: 'out',
      mouth: 'open',
      arm: 7,
      after: (c) => {
        fly(42, 5)(c);
        papers([
          ['curl', 12, 12],
          ['flat', 56, 20],
        ])(c);
      },
    });
  if (i === 3)
    return supine({
      y: 2,
      knee: 9,
      hair: 'up',
      eyes: 'out',
      mouth: 'open',
      arm: 4,
      after: (c) => {
        fly(47, 14)(c);
        papers([
          ['tilt', 20, 8],
          ['edge', 32, 17],
        ])(c);
      },
    });
  const down = (c: Cel) => {
    // radar ayak ucunda yere düşmüş, ekran boş
    stampAt(c, ['PPPPPPPPp', 'PQGMGGGQp', 'ppppppppp'], 45, 43);
  };
  if (i === 4)
    return supine({
      hair: 'flat',
      eyes: 'out',
      mouth: 'flat',
      after: (c) => {
        down(c);
        papers([
          ['curl', 23, 14],
          ['flat', 36, 30],
        ])(c);
      },
    });
  if (i === 5)
    return supine({
      hair: 'flat',
      eyes: 'calm',
      mouth: 'flat',
      after: (c) => {
        down(c);
        papers([
          ['tilt', 18, 25],
          ['flat', 33, 38],
        ])(c);
      },
    });
  return supine({
    hair: 'flat',
    eyes: 'calm',
    cover: true,
    after: (c) => {
      down(c);
      papers([['flat', 33, 38]])(c);
    },
  });
}

export const ERHAN_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => ErhanFrame }
> = {
  erhan_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  erhan_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  erhan_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  erhan_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  erhan_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const ERHAN_FRAMES: Record<string, () => ErhanFrame> = Object.fromEntries(
  Object.entries(ERHAN_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#74402f', '#a86c53', '#d29a79', '#f0c4a0', '#fcdcbe', '#fff0de');
const F_HAND = tones('#a0624a', '#bd7f61', '#d9a582', '#f4cba6', '#fcdcbe', '#fff0de');
const F_HOOD = tones('#11201a', '#1a2f26', '#274536', '#37604c', '#4a7a62', '#6da085');
const F_RIB = tones('#11201a', '#17291f', '#20392d', '#2d4f3f', '#3c6552', '#56876f');
const F_IN = tones('#0a120f', '#0e1a15', '#14251d', '#1b3127', '#264436', '#37604c');
const F_HAIR = tones('#3d2614', '#5a3a20', '#80562f', '#a97845', '#cb9c62', '#eccb95');
const F_LOCK = tones('#69451f', '#6d4726', '#8a5e33', '#ad7c48', '#cb9c62', '#e6c18a');
const F_CASE = tones('#0c1a13', '#1f3a2c', '#2f5443', '#456f5b', '#6b9a83', '#9cc7b1');
const F_PAPER = tones('#8794ae', '#aab6ca', '#cfd8e6', '#f3f6fb', '#ffffff', '#ffffff');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const ERHAN_FIGURE_W = 120,
  ERHAN_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#2a1a14',
  c: '#c58668',
  v: '#e2ae8c',
  w: '#fffaf0',
  W: '#d9cfd0',
  E: '#22130c',
  I: '#54371f',
  i: '#94683c',
  g: '#ffffff',
  u: '#d29a79',
};
type FEyes = 'calm' | 'side' | 'up' | 'shut' | 'keen';
/** [yakın göz 11 px, uzak göz 10 px] */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  calm: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '.WWEgEEwwl.',
      '..wEEIiww..',
      '...wIiiw...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.llllllll.',
      '.WEgEEwwl.',
      '.wEEIiww..',
      '..wIiiw...',
      '...uuu....',
    ],
  ],
  side: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '.WwwwEgEEl.',
      '..wwwEEIi..',
      '...wwwIi...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.llllllll.',
      '.WwwEgEEl.',
      '.wwwEEIi..',
      '..wwwIi...',
      '...uuu....',
    ],
  ],
  up: [
    [
      '..ccccccc..',
      '.lllllllll.',
      '.WEgEEwwwl.',
      '.wEEIiwwww.',
      '.wwIiiwwww.',
      '..wwwwwww..',
      '...uuuuu...',
      '...........',
    ],
    [
      '..cccccc..',
      '.llllllll.',
      '.EgEEwwwl.',
      '.EEIiwwww.',
      '.wIiiwwww.',
      '..wwwwww..',
      '...uuuu...',
      '..........',
    ],
  ],
  shut: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvvl',
      'llvvvvvvll.',
      '..lllllll..',
      '...........',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvvl',
      'llvvvvvll.',
      '..lllll...',
      '..........',
    ],
  ],
  keen: [
    [
      '..ccccccc..',
      '.lllllllll.',
      'llWWEEEEwwl',
      '.wwEgEEIww.',
      '.wwEEEIiww.',
      '..wwIiiww..',
      '...wwwww...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.llllllll.',
      'lWEEEEwwll',
      '.wEgEEIww.',
      '.wEEEIiww.',
      '..wIiiww..',
      '...wwww...',
      '...uuu....',
    ],
  ],
};
type FMouth = 'calm' | 'lick' | 'flat' | 'no' | 'blow' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 5 px solu, 13 px altı */
const F_MOUTH: Record<FMouth, string[]> = {
  calm: ['..........d.', '.d.......du.', '..dddddddd..', '...rrpppp...', '....uuuu....'],
  lick: ['....dddd....', '...dmmmmd...', '...dmttmd...', '....dttd....', '.....dd.....'],
  flat: ['............', '..dddddddd..', '...rrppp....', '....uuu.....'],
  no: ['............', '...dddddd...', '..d......d..', '...rrppp....', '....uuu.....'],
  blow: ['............', '....rddr....', '...rdmmdr...', '...rdmmdp...', '....rppp....'],
  talk: ['.d.......d..', '..ddddddddd.', '..dwwwwwwWd.', '..dmmmmmmmd.', '...dmttmmd..', '....ddddd...'],
  talk2: ['..........d.', '..dddddddd..', '...dwwwwd...', '....dddd....', '.....uu.....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#7a332d',
  r: '#c07465',
  p: '#e09a88',
  u: '#d29a79',
  w: '#fffaf0',
  W: '#d8cfd2',
  m: '#5a161a',
  t: '#d2686a',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el biçimi: işaret parmağı, savuran el, sunan avuç, tablet kavrayışı */
type HandKind = 'one' | 'sweep' | 'palm' | 'hold';
interface FigHand {
  kind: HandKind;
  /** parmak yönü (0 = yukarı, rad) */
  a?: number;
  k?: number;
  /** −1: aynalı (yakın el) */
  flip?: 1 | -1;
}
/** Radar ekranı: tarama açısı, boss noktası [açı, uzaklık 0..1], dinlerken yanıp sönen halka, hava durumu simgesi */
interface FigRadar {
  at: Pt;
  a: number;
  k?: number;
  sweep: number;
  blip?: Pt;
  alarm?: boolean;
  cloud?: boolean;
}
interface FigPose {
  head?: Pt;
  /** başın dönüşü (px): yüz çizgileri bu kadar kayar */
  turn?: number;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: [dış, iç] uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  /** rüzgâr: saç uçlarının ve iplerin yönü (x ileri, y aşağı; 0..1) */
  wind: Pt;
  /** saç dalgası (kareler arası kıpırtı) */
  wave?: number;
  far: FigArm;
  near: FigArm;
  farHand?: FigHand;
  nearHand?: FigHand;
  radar?: FigRadar;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

/** Büyük el; yerel eksende parmaklar yukarı, başparmak solda (`flip` ile sağda). */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand) {
  const k = h.k ?? 1,
    f = h.flip ?? 1,
    T0 = turn(at, h.a ?? 0, k),
    T = (x: number, y: number): Pt => T0(x * f, y),
    N = (x: number, y: number, r: number): Node => [...T(x, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p);
  c.limb(F_SKIN, [[...wrist, 3.6 * k], N(0, 3, 4 * k)]);
  const palm = () => c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.6, -1, 5)]);
  switch (h.kind) {
    case 'one':
      palm();
      L(N(-1.6, -3.4, 2.2), N(-1.8, -9, 2), N(-1.6, -15, 1.8));
      L(N(2.4, -4, 2), N(1.8, 0.6, 1.9));
      L(N(4.6, -3.4, 1.9), N(3.6, 1, 1.8));
      L(N(6.4, -1.2, 1.7), N(5.4, 2.6, 1.6));
      L(N(-4.8, 2.4, 2.1), N(-2, 0, 2), N(2, 0.4, 1.7));
      break;
    case 'sweep':
      // savuran el: parmaklar yan yana, rüzgârın yönünde
      for (const [x, x2, y2] of [
        [4.8, 7.4, -10],
        [2.4, 4.2, -13.4],
        [-0.4, 0.6, -14.6],
        [-3.2, -3, -13],
      ])
        L(N(x, -2.6, 2.2), N((x + x2) / 2, (y2 - 2.6) / 2, 2), N(x2, y2, 1.6));
      palm();
      L(N(-4.6, 3, 2.3), N(-8.4, -1.6, 2), N(-9.2, -5.6, 1.6));
      break;
    case 'palm':
      // sunan avuç: parmaklar yana, avuç yukarı
      L(N(2.6, 0.6, 2), N(9, 1.6, 1.8), N(13, 0.2, 1.5));
      L(N(2.6, -1.6, 2.1), N(10, -1.4, 1.9), N(14.6, -3.4, 1.5));
      c.limb(F_HAND, [N(-3, 2, 4), N(2.4, -0.6, 3.8)]);
      L(N(2, -3.2, 2), N(8.6, -4.4, 1.8), N(12.8, -7, 1.5));
      L(N(-3, -0.6, 2.2), N(-1.6, -6, 2), N(0.6, -9.4, 1.6));
      break;
    default:
      // tablet kavrayışı: dört parmak alt kenardan öne kıvrılır
      c.limb(F_HAND, [N(0, 8, 4.8), N(0, 4, 5.8)]);
      for (const [x, y] of [
        [-5.4, 0.4],
        [-1.8, -0.4],
        [1.8, -0.2],
        [5.2, 0.8],
      ])
        L(N(x, y + 4, 2.1), N(x, y - 1.4, 2));
  }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola yer): pozlar 112 px'lik gövde ızgarasında yazılır. */
const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    arm = (a: FigArm): FigArm => ({ s: m(a.s), el: m(a.el), ha: m(a.ha) });
  return { ...o, far: arm(o.far), near: arm(o.near), radar: o.radar && { ...o.radar, at: m(o.radar.at) } };
};

/** Radar tablet: yeşil kasa, üç halka, dönen tarama dilimi, kırmızı nokta; yazı yok. */
function bigRadar(c: Cel, { at, a, k = 1, sweep, blip, alarm, cloud }: FigRadar) {
  const T = turn(at, a, k),
    B = back(at, a, k),
    W = 14,
    H = 15;
  c.poly(
    F_CASE,
    [
      T(-W + 1.5, -H),
      T(W - 1.5, -H),
      T(W, -H + 1.5),
      T(W, H - 1.5),
      T(W - 1.5, H),
      T(-W + 1.5, H),
      T(-W, H - 1.5),
      T(-W, -H + 1.5),
    ],
    (x, y) => {
      const [u, v] = B(x, y);
      return u < -W + 1.6 || v < -H + 1.6 ? 5 : u > W - 1.8 || v > H - 1.8 ? 2 : 3;
    },
    { cast: [1, 2] },
  );
  const scr = c.poly(
      tones('#0a1611', '#0c1c15', '#10261b', '#10261b', '#163525', '#163525'),
      [T(-W + 3, -H + 3), T(W - 3, -H + 3), T(W - 3, H - 4), T(-W + 3, H - 4)],
      () => 3,
      { edge: 'none' },
    ),
    R = Math.ceil(24 * k);
  const bx = blip ? Math.cos(blip[0]) * blip[1] * 9.6 : 0,
    by = blip ? Math.sin(blip[0]) * blip[1] * 9.6 : 0;
  for (let y = Math.floor(at[1] - R); y <= at[1] + R; y++)
    for (let x = Math.floor(at[0] - R); x <= at[0] + R; x++) {
      const [u, v0] = B(x + 0.5, y + 0.5),
        v = v0 + 0.5,
        d = Math.hypot(u, v);
      let col = '';
      const q = (((Math.atan2(v, u) - sweep) % 6.283) + 6.283) % 6.283,
        lag = 6.283 - q; // tarama çizgisinin gerisi
      if (d < 9.8 && lag < 1.1) col = lag < 0.5 ? '#2b8f66' : '#1d5a41';
      if (Math.abs(u) < 0.5 / k || Math.abs(v) < 0.5 / k) col = d < 9.8 ? col || '#1d5a41' : col;
      for (const r of [3.4, 6.6]) if (Math.abs(d - r) < 0.5 / k) col = '#2b8f66';
      if (Math.abs(d - 9.8) < 0.62 / k) col = alarm ? RED : G;
      if (d < 9.6 && (lag < 0.09 || q < 0.09)) col = MINT;
      if (cloud) {
        // hava durumu: bulut + altında yağmur, üstünde boss noktası
        const cl = Math.min(
          Math.hypot(u + 3.4, v + 0.6) - 2.6,
          Math.hypot(u - 0.4, v + 2.6) - 3.8,
          Math.hypot(u - 4, v + 0.4) - 2.8,
        );
        if ((cl < 0 && v < 1.6) || (v > -0.6 && v < 1.6 && Math.abs(u) < 5))
          col = v < -2.4 && u < 2 ? '#ffffff' : '#cfe6f4';
        else if (v > 2.6 && v < 7.4 && Math.abs(u) < 5.6 && ((Math.round(u + v * 0.5) % 4) + 4) % 4 === 0)
          col = WIND;
        else if (cl < 1.1 && v < 2.6) col = '#10261b';
      }
      if (blip) {
        const e = Math.hypot(u - bx, v - by);
        if (e < 1.7) col = e < 0.8 ? '#ffd0d5' : RED;
        else if (alarm && Math.abs(e - 3.6) < 0.5) col = RED;
      }
      if (col) c.px(col, x, y, scr);
    }
  // camda çapraz parıltı
  for (let y = Math.floor(at[1] - R); y <= at[1] + R; y++)
    for (let x = Math.floor(at[0] - R); x <= at[0] + R; x++) {
      const [u, v] = B(x + 0.5, y + 0.5);
      if (v < -H + 6 && u + v > -W - 6 && u + v < -W - 4.4) c.px('#4f8a72', x, y, scr);
    }
}

/** Büyük kâğıt: A4, bir köşesi rüzgârla kıvrık; gri satır izleri, yazı yok. */
function bigPaper(c: Cel, at: Pt, a: number, k = 1, q = 1) {
  const T = turn(at, a, k),
    B = back(at, a, k),
    w = 7.6 * q,
    bend = (v: number) => Math.sin(v * 0.22) * 1.6;
  const L: Pt[] = [],
    Rr: Pt[] = [];
  for (let v = -10; v <= 10; v += 2.5) {
    L.push(T(-w + bend(v), v));
    Rr.unshift(T(w + bend(v), v));
  }
  const id = c.poly(F_PAPER, [...L, ...Rr], (x, y) => {
    const [u, v] = B(x, y);
    return v > 6.4 || u / q > 6 ? 2 : v < -5 ? 4 : 3;
  });
  for (const [v, n] of [
    [-6, 0.4],
    [-3, 0.8],
    [0, 0.7],
    [3, 0.1],
  ])
    c.line('#a3b0c6', [T(-w * 0.68 + bend(v), v), T(w * n + bend(v), v)], id);
}

/** Elips yayı, `gust` için (iki uçlu eğri parçaları); açılar rad, saat yönü artı. */
const arc = (x: number, y: number, rx: number, ry: number, a0: number, a1: number, n = 4): Pt[] =>
  Array.from({ length: 2 * n + 1 }, (_, i): Pt => {
    const a = a0 + ((a1 - a0) * i) / (2 * n),
      k = i & 1 ? 1 / Math.cos((a1 - a0) / (2 * n)) : 1;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });

/** Rüzgâr şeridi: eğri boyunca incelen iz, içi beyaz; figürün ardında, dış çizgisi yok. */
function gust(c: Cel, P: Pt[], w: number) {
  const q: Pt[] = [];
  for (let i = 0; i + 2 < P.length; i += 2)
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        m = 1 - t;
      q.push([
        m * m * P[i][0] + 2 * m * t * P[i + 1][0] + t * t * P[i + 2][0] + OX,
        m * m * P[i][1] + 2 * m * t * P[i + 1][1] + t * t * P[i + 2][1],
      ]);
    }
  c.light((x, y) => {
    let b = 9e9,
      at = 0;
    q.forEach(([a, e], i) => {
      const d = (a - x) ** 2 + (e - y) ** 2;
      if (d < b) {
        b = d;
        at = i;
      }
    });
    const t = at / (q.length - 1),
      r = w * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)),
      e = Math.sqrt(b) / r;
    return e < 0.42 ? '#ffffff' : e < 0.78 ? WIND : e < 1 ? WIND_S : null;
  });
}

/** Tutam: kökten uca incelen, rüzgâr yönünde kıvrılan saç. */
const lock = (c: Cel, root: Pt, dir: Pt, wind: Pt, len: number, r: number, wave: number) => {
  const m: Pt = [root[0] + dir[0] * len * 0.45, root[1] + dir[1] * len * 0.45],
    x = dir[0] * 0.35 + wind[0],
    y = dir[1] * 0.35 + wind[1],
    n = Math.hypot(x, y) || 1,
    e: Pt = [m[0] + (x / n) * len * 0.62, m[1] + (y / n) * len * 0.62 + wave];
  return c.limb(
    F_LOCK,
    [
      [...root, r * 0.8],
      [...m, r],
      [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2 - wave * 0.3, r * 0.66],
      [...e, 0.6],
    ],
    { edge: 'shade' },
  );
};

function erhanBig(pose: FigPose): Cel {
  const o = slide(pose),
    c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    tr = o.turn ?? 0,
    [wx, wy] = o.wind,
    wv = o.wave ?? 0,
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  o.under?.(c);
  const sleeveBig = (A: FigArm, r: number) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      ux = (A.ha[0] - A.el[0]) / d,
      uy = (A.ha[1] - A.el[1]) / d,
      w: Pt = [A.ha[0] - ux * 10, A.ha[1] - uy * 10];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [A.ha[0] - ux * 2, A.ha[1] - uy * 2, r * 0.46],
    ]);
    // lastikli kol ağzı kolun altında kalır
    const rib = c.limb(F_RIB, [
      [w[0] - ux * 2, w[1] - uy * 2, r * 0.62],
      [w[0] + ux * 1, w[1] + uy * 1, r * 0.6],
    ]);
    for (const q of [-3, 0, 3])
      c.crease(rib, -1, [
        [w[0] - uy * q - ux * 3, w[1] + ux * q - uy * 3],
        [w[0] - uy * q + ux * 5, w[1] + ux * q + uy * 5],
      ]);
    const id = c.limb(
      F_HOOD,
      [
        [...A.s, r],
        [...A.el, r * 0.98],
        [w[0] - ux * 5, w[1] - uy * 5, r * 0.86],
      ],
      { cast: [1, 2] },
    );
    // dirsek kıvrımları, kol ağzı bolluğu
    const mx = A.el[0] - (A.el[0] - A.s[0]) * 0.2,
      my = A.el[1] - (A.el[1] - A.s[1]) * 0.2;
    c.crease(id, -1, [
      [mx - r * 0.7, my - 2],
      [mx + r * 0.5, my + 1],
    ]);
    c.crease(id, -1, [
      [A.el[0] - r * 0.5, A.el[1] + 1],
      [A.el[0] + r * 0.6, A.el[1] - 2],
    ]);
    c.crease(id, 1, [
      [A.el[0] - r * 0.5, A.el[1] + 2],
      [A.el[0] + r * 0.4, A.el[1] - 1],
    ]);
    c.crease(id, -1, [
      [w[0] - ux * 6 + uy * r * 0.8, w[1] - uy * 6 - ux * r * 0.8],
      [w[0] - ux * 4, w[1] - uy * 4],
    ]);
    return w;
  };
  // ense saçı + kapüşon (başın ardında; rüzgârla şişer)
  c.poly(
    F_HOOD,
    [
      H(-17 + wx * 3, 6),
      H(-20 + wx * 4, 14),
      T(27, 66),
      T(40, 76),
      T(66, 76),
      T(77, 66),
      H(19 + wx * 3, 14),
      H(16 + wx * 2, 6),
      H(0, 2),
    ],
    (x, y) => toneOf((x - hx) / 26, (y - hy - 16) / 22),
    undefined,
    true,
  );
  c.poly(F_IN, [H(-15, 9), H(-16, 16), T(38, 68), T(66, 68), H(15, 16), H(14, 9)], () => 2, { edge: 'none' });
  const farPart = () => {
    const w = sleeveBig(o.far, 7.1);
    if (o.radar) {
      c.limb(F_HAND, [
        [...o.far.ha, 5],
        [o.far.ha[0], o.far.ha[1] - 4, 5],
      ]);
      bigRadar(c, o.radar);
    }
    if (o.farHand) bigHand(c, o.far.ha, w, o.farHand);
  };
  farPart();
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-5.6, 14), H(7.4, 14), T(60, 68), T(53, 74), T(45.8, 68)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-7, 16 + k), H(9, 16 + k)]);
    c.crease(id, -1, [H(3, 20), T(55, 70)]);
  }
  // gövde: bol kapüşonlu
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 34, (y - 88 - Y) / 56);
  const B = c.poly(
    F_HOOD,
    [
      T(43, 65),
      T(34, 67),
      T(27, 71),
      T(23.6, 81),
      T(25.4 + wx * 1.5, 100),
      T(26 + wx * 2, 117),
      T(77 + wx * 2, 117),
      T(77.4 + wx * 1.5, 100),
      T(78.6, 81),
      T(75, 71),
      T(68, 67),
      T(61.6, 65),
      T(57, 72),
      T(52.6, 74),
      T(48, 72),
    ],
    body,
    { cast: [1, 2] },
  );
  c.crease(B, -1, [T(33, 88), T(35, 100), T(34, 117)]).crease(B, -1, [T(71, 90), T(69, 102), T(71, 117)]);
  c.crease(B, 1, [T(30, 78), T(31, 92)]).crease(B, -1, [T(44, 84), T(50, 88), T(56, 87)]);
  // kanguru cebi
  const pk = c.poly(
    F_HOOD,
    [T(39, 93), T(65, 93), T(71, 117), T(33, 117)],
    (x, y) => Math.max(1, body(x, y) - 0),
    {
      edge: 'all',
    },
  );
  c.crease(pk, 1, [T(40, 94.6), T(64, 94.6)]);
  // kapüşon ağzı: boynun iki yanından göğse iner
  const rimA = c.limb(F_HOOD, [
    [...T(36.6, 64), 4.4],
    [...T(41, 71), 4.8],
    [...T(50, 77.4), 4],
  ]);
  const rimB = c.limb(F_HOOD, [
    [...T(67.4, 64), 3.8],
    [...T(63.4, 71), 4.4],
    [...T(54.4, 77.4), 3.8],
  ]);
  c.crease(rimA, -1, [T(39, 66), T(43, 73), T(50, 79)]).crease(rimB, -1, [T(65.4, 66), T(62, 73), T(55, 79)]);
  // ipler: rüzgârla savrulur, uçları metal
  const cord = (x: number, y: number, n: number, p: number) => {
    const P: Pt[] = [];
    let [a, b] = T(x, y);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        gx = wx * 1.5 * u,
        gy = 1 - Math.min(0.9, Math.abs(wx)) * u * 0.9 + wy * u * 0.6;
      P.push([a, b]);
      a += gx + Math.sin(i * 0.7 + p) * 0.24;
      b += gy;
    }
    for (const [i, q] of P.entries()) {
      const tip = i > n - 4;
      c.px(tip ? '#98a2ac' : i & 1 ? '#dcd9cc' : CORD, q[0], q[1]).px(
        tip ? '#d9dfe6' : CORD_S,
        q[0] + 1,
        q[1],
      );
    }
  };
  // yüz: kulaklar, çene hattı
  const ear = (u: number, r: number) => {
    c.ball(F_SKIN, ...H(u, 3), r, 4.8);
  };
  ear(-14.6 - tr * 0.4, 2.9);
  c.px('#a86c53', ...H(-15 - tr * 0.4, 2))
    .px('#a86c53', ...H(-15 - tr * 0.4, 3))
    .px('#a86c53', ...H(-14.2 - tr * 0.4, 4));
  ear(14 - tr * 0.4, 2.2);
  c.poly(
    F_SKIN,
    [
      H(-13.6, -6),
      H(-14, 3),
      H(-12.8, 10.6),
      H(-9.4, 16.8),
      H(-4, 21),
      H(2, 21.8),
      H(7.4, 19.4),
      H(11.4, 14),
      H(13.6, 7),
      H(14, 1),
      H(13.6, -7),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 11.6 - Math.max(0, v - 5) * 0.75 || v > 19.6 || (v > 14 && u > 6)
        ? 2
        : ((u + 5 - tr) / 8) ** 2 + ((v + 9) / 3) ** 2 < 1 ||
            ((u + 7.6 - tr) / 4) ** 2 + ((v - 9.6) / 2) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx) + tr,
    Q = Math.round(hy);
  // göz, kaş, burun, ağız
  const [en, ef] = F_EYES[o.eyes ?? 'calm'];
  c.stamp(X - 12, Q - 3, en, EYE_KEY).stamp(X + 3, Q - 3, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, -1],
    [-1, 0],
  ];
  for (const d of [0, 1]) {
    c.line(d ? '#80562f' : '#5a3a20', [
      [X - 12 + d, Q - 7 + bn[0] + d],
      [X - 8, Q - 8 + (bn[0] + bn[1]) / 2 + d],
      [X - 3 - d, Q - 7 + bn[1] + d],
    ]);
    c.line(d ? '#80562f' : '#5a3a20', [
      [X + 4 + d, Q - 7 + bf[1] + d],
      [X + 8, Q - 8 + (bf[0] + bf[1]) / 2 + d],
      [X + 12 - d, Q - 7 + bf[0] + d],
    ]);
  }
  c.line('#d29a79', [
    [X + 3, Q + 4],
    [X + 4, Q + 9],
  ]).line('#fff0de', [
    [X + 1, Q + 4],
    [X + 1, Q + 8],
  ]);
  c.px('#a86c53', X - 1, Q + 10)
    .px('#a86c53', X, Q + 10)
    .px('#d29a79', X + 1, Q + 11)
    .px('#a86c53', X + 2, Q + 10)
    .px('#a86c53', X + 3, Q + 10);
  c.stamp(X - 5, Q + 13, F_MOUTH[o.mouth ?? 'calm'], MOUTH_KEY);
  bigHair(c, H, [wx, wy], wv, tr);
  // ipler çenenin altında, elin arkasında
  cord(46, 77, 17, 0);
  cord(58, 77, 15, 1.6);
  // yakın kol, el
  const w = sleeveBig(o.near, 7.3);
  if (o.nearHand) bigHand(c, o.near.ha, w, { flip: -1, ...o.nearHand });
  o.after?.(c);
  return c;
}

/** Kumral saç: yanlar kısa, tepe uzun; her tutam rüzgârın yönüne kıvrılır. */
function bigHair(c: Cel, H: (u: number, v: number) => Pt, w: Pt, wave: number, tr: number) {
  const L = (u: number, v: number, d: Pt, len: number, r: number, i: number) =>
      lock(c, H(u, v), d, w, len, r, Math.sin(i * 2.1 + wave * 2.2) * 1.2),
    s = w[0] < 0 ? -1 : 1;
  // yan ve favoriler
  c.poly(F_HAIR, [H(-15, -11), H(-11, -13), H(-11.6, -5), H(-12.6, 1), H(-14.2, 1.4), H(-15.4, -4)], () => 2);
  c.poly(F_HAIR, [H(15, -11), H(11.6, -13), H(12.4, -6), H(13.2, -0.6), H(14.4, -0.6), H(15.2, -5)], () => 1);
  // arka tutamlar: rüzgâr yönünde dışarı taşan üç yumuşak uç
  if (s < 0) {
    L(-10, -7, [-0.7, 0.7], 8, 2.6, 1);
    L(-9, -13, [-1, 0.2], 13, 3.4, 2);
    L(-5, -19, [-1, 0], 16, 3.8, 3);
  } else {
    L(10.6, -7.6, [0.7, 0.6], 8, 2.4, 1);
    L(9, -14, [1, 0.1], 13, 3.2, 2);
    L(5, -19.4, [1, 0], 16, 3.8, 3);
  }
  const cap = c.poly(
    F_HAIR,
    [
      H(-14.4, -7),
      H(-15.4, -14),
      H(-12, -20),
      H(-5, -23.6),
      H(3, -24.4),
      H(10, -22),
      H(14.6, -16.4),
      H(15, -8.6),
      H(11.6, -12),
      H(7, -14.4),
      H(1, -13.4),
      H(-5, -14),
      H(-9.6, -11.6),
      H(-12.4, -7),
    ],
    (x, y) => {
      const [ox, oy] = H(-2, -13);
      return toneOf((x - ox) / 20, (y - oy) / 13);
    },
    { cast: [1, 2] },
    true,
  );
  for (const [d, p] of [
    [-1, [H(12, -13), H(6, -19), H(-2, -20.6), H(-10, -18)]],
    [1, [H(9, -17), H(3, -21.6), H(-5, -21.6)]],
    [-1, [H(8, -14.6), H(1, -17), H(-7, -16.4), H(-13, -12)]],
  ] as [number, Pt[]][])
    c.crease(cap, d, p);
  // tepe ve perçem: ayrımdan kalkıp rüzgârla yatan uzun tutamlar (çoğu tepe çizgisinin içinde kalır)
  if (s < 0) {
    L(13, -13, [-0.4, -0.9], 15, 3.2, 7);
    L(10, -18.6, [-0.8, -0.5], 17, 3.4, 6);
    L(4, -21.6, [-1, -0.25], 17, 3.2, 5);
    L(11 + tr * 0.3, -13.4, [-0.9, -0.5], 15, 2.7, 8);
    L(3 + tr * 0.3, -14.6, [-1, -0.1], 14, 2.8, 9);
  } else {
    L(-12, -13, [0.4, -0.9], 15, 3.2, 7);
    L(-9, -18.6, [0.8, -0.5], 17, 3.4, 6);
    L(-3, -21.6, [1, -0.25], 17, 3.2, 5);
    L(-9 + tr * 0.3, -13.4, [0.9, -0.5], 15, 2.7, 8);
    L(-1 + tr * 0.3, -14.6, [1, -0.1], 14, 2.8, 9);
  }
}

/** sağ kenarda camgöbeği kenar ışığı (persona rengi) */
const rim = (c: Cel): ErhanFrame => ({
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
        const dark = s[i] + s[i + 1] + s[i + 2] < 420;
        [0x4f, 0xd3, 0xff].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe: yüzler aynı yerde durur). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): ErhanFrame => {
  const c = rim(erhanBig(o));
  return {
    w: ERHAN_FIGURE_W,
    h: ERHAN_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(ERHAN_FIGURE_W * ERHAN_FIGURE_H * 4);
      for (let y = 0; y < ERHAN_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + ERHAN_FIGURE_W * 4), y * ERHAN_FIGURE_W * 4);
      }
      return d;
    },
  };
};

const REST: FigArm = { s: [30, 78], el: [22, 102], ha: [26, 124] },
  HOLD: FigArm = { s: [73, 78], el: [88, 103], ha: [93, 92] };
const FIG_POSES: FigPose[] = [
  // 0 bekleyiş: radar elde, nokta kenarda; yüzünde "hava dönecek"
  {
    lean: -1,
    head: [0, -1],
    wind: [-0.75, -0.1],
    near: REST,
    far: HOLD,
    farHand: { kind: 'hold', a: 0.06 },
    radar: { at: [92.5, 75.5], a: 0, sweep: -0.6, blip: [-0.75, 0.86] },
  },
  // 1 dinler: parmağını ıslatır, gözü boss'ta; radarda nokta ortaya yaklaşır
  {
    lean: -2,
    eyes: 'side',
    mouth: 'lick',
    brows: [
      [0, -1],
      [-2, -2],
    ],
    wind: [-0.7, 0],
    wave: 1,
    near: { s: [29, 79], el: [17, 101], ha: [38, 70] },
    nearHand: { kind: 'one', a: 0.62 },
    far: HOLD,
    farHand: { kind: 'hold', a: 0.06 },
    radar: { at: [92.5, 75.5], a: 0, sweep: 0.6, blip: [-0.6, 0.55] },
  },
  // 2 parmak havada: rüzgârın yönünü yoklar
  {
    lean: 1,
    head: [1, 0],
    turn: -2,
    eyes: 'up',
    mouth: 'flat',
    brows: [
      [-2, -2],
      [-2, -2],
    ],
    wind: [-0.9, -0.2],
    wave: 2,
    near: { s: [30, 78], el: [12, 72], ha: [18, 36] },
    nearHand: { kind: 'one', a: -0.04 },
    far: HOLD,
    farHand: { kind: 'hold', a: 0.06 },
    radar: { at: [92.5, 75.5], a: 0, sweep: 1.9, blip: [-0.4, 0.25], alarm: true },
    under: (c) => {
      gust(
        c,
        [
          [37, 15],
          [26, 10],
          [17, 13],
          [8, 17],
          [0, 12],
        ],
        1.5,
      );
      gust(
        c,
        [
          [36, 27],
          [27, 21],
          [18, 25],
          [9, 30],
          [-1, 25],
        ],
        1.6,
      );
      gust(
        c,
        [
          [12, 36],
          [6, 39],
          [0, 36],
        ],
        1.1,
      );
    },
  },
  // 3–4 "olmaz": baş iki yana, gözler kapalı, parmak hâlâ havada
  ...([-1, 1] as const).map((d, i): FigPose => ({
    lean: 0,
    head: [d * 1.6, 1],
    turn: d * 3,
    eyes: 'shut',
    mouth: 'no',
    brows: [
      [0, -2],
      [0, -2],
    ],
    wind: [-0.75, d * 0.12],
    wave: 3 + i,
    near: { s: [30, 78], el: [13, 76], ha: [19, 42] },
    nearHand: { kind: 'one', a: d * 0.2 },
    far: HOLD,
    farHand: { kind: 'hold', a: 0.06 },
    radar: { at: [92.5, 75.5], a: 0, sweep: 3.2 + i * 1.3, blip: [0, 0], alarm: i === 0 },
  })),
  // 5 imza: kol geride, rüzgâr avucuna toplanır
  {
    lean: -5,
    y: 2,
    head: [2, 0],
    eyes: 'keen',
    mouth: 'flat',
    brows: [
      [-1, 1],
      [-1, 1],
    ],
    wind: [-0.95, -0.35],
    wave: 5,
    near: { s: [27, 80], el: [9, 92], ha: [15, 59] },
    nearHand: { kind: 'sweep', a: -0.62 },
    far: { s: [70, 80], el: [83, 106], ha: [84, 128] },
    under: (c) => {
      gust(c, arc(16, 45, 17, 30, 2.5, 5.4), 2.2);
      gust(c, arc(17, 47, 12, 21, 2.9, 6.3), 1.7);
      gust(c, arc(16, 52, 18, 20, 0.6, 1.9), 1.6);
    },
    after: (c) => {
      bigPaper(c, [31 + OX, 21], 0.7, 0.72, 0.85);
      bigPaper(c, [5 + OX, 27], -0.6, 0.6, 0.6);
    },
  },
  // 6 savurma: tek el, rüzgâr boss tarafına; saç, ipler ve kâğıtlar peşinden, yüzü sakin
  {
    lean: 5,
    y: 3,
    head: [-3, 1],
    turn: 2,
    eyes: 'calm',
    mouth: 'blow',
    brows: [
      [-1, -1],
      [-2, -1],
    ],
    wind: [1, -0.18],
    wave: 6,
    near: { s: [38, 82], el: [60, 98], ha: [88, 74] },
    nearHand: { kind: 'sweep', a: 1.15, k: 1.12 },
    far: { s: [74, 82], el: [84, 106], ha: [82, 128] },
    under: (c) => {
      gust(
        c,
        [
          [60, 66],
          [84, 44],
          [114, 40],
        ],
        3.2,
      );
      gust(
        c,
        [
          [62, 74],
          [90, 56],
          [114, 60],
        ],
        3.4,
      );
      gust(
        c,
        [
          [70, 86],
          [92, 84],
          [114, 80],
        ],
        2.6,
      );
      gust(
        c,
        [
          [66, 50],
          [84, 30],
          [112, 26],
        ],
        2.2,
      );
    },
    after: (c) => {
      bigPaper(c, [92 + OX, 22], 1.1, 0.95);
      bigPaper(c, [107 + OX, 49], 0.5, 0.7, 0.55);
      bigPaper(c, [104 + OX, 90], -1, 0.66, 0.8);
    },
  },
  // 7 hava açtı: saç iner, radar boş, son kâğıt avucuna iner
  {
    lean: -1,
    y: 1,
    eyes: 'shut',
    mouth: 'calm',
    brows: [
      [-1, -2],
      [-1, -2],
    ],
    wind: [-0.35, 0.75],
    wave: 7,
    near: { s: [30, 78], el: [16, 101], ha: [25, 84] },
    nearHand: { kind: 'palm', a: -0.35, flip: -1 },
    far: HOLD,
    farHand: { kind: 'hold', a: 0.06 },
    radar: { at: [92.5, 75.5], a: 0, sweep: 0.2 },
    after: (c) => bigPaper(c, [17 + OX, 64], 1.3, 0.95),
  },
  // 8–9 söz: hava durumu sunar gibi ekranı gösterir; iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): FigPose => ({
    lean: -2,
    y: i ? 1 : 0,
    head: [0, i ? 0 : -1],
    eyes: 'calm',
    mouth,
    brows: [
      [0, -1],
      [-2, -2],
    ],
    wind: [-0.7, i ? -0.12 : 0.02],
    wave: 8 + i,
    near: { s: [31, 79], el: [32, 104], ha: [62, i ? 91 : 90] },
    nearHand: { kind: 'palm', a: -0.3, flip: 1 },
    far: { s: [71, 78], el: [95, 100], ha: [96, 80] },
    farHand: { kind: 'hold', a: 0.1 },
    radar: { at: [94.5, 62.5], a: 0, k: 1.1, sweep: i * 0.8, blip: [1.2, 0.8], cloud: true },
  })),
];

export const ERHAN_FIGURE_FRAMES: Record<string, () => ErhanFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`erhanf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (ıslat, kaldır, başını salla), imza hareketi, söz. */
export const ERHAN_FIGURE_USE = { idle: [0], listen: [1, 2, 3, 4], move: [5, 6, 7], talk: [8, 9] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const ERHAN_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
