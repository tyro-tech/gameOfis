import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * Neyse Hale v2 (Cenk 2026-12-22: "diğer ana karakterleri de böyle detaylandıralım"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: ortadan ayrık uzun düz sarı saç, büyük siyah kulaklık (mor "sessiz" ışığı), dize inen önü açık mor hırka,
 * koyu balıkçı yaka, dar koyu pantolon, beyaz sneaker, soğumuş kahve kupası, turkuaz göz. Fit ve şık; enerjisi sıfır:
 * ağırlık arkada, kupa aşağıda, boş el hep cepte. Çökük ya da hasta durmaz, yalnız umursamaz.
 *
 * Saha seti `art/pinar-art.ts` ile aynı ölçü ve ad düzeni: 64×60, sağa bakan 3/4 önden, taban çizgisi y=46, çapa
 * `HALE_ANCHOR` eski atlasla aynı dünya noktası, bekleyiş 38 px. Silahı Sessize Al: göz devirir, tek parmakla
 * kulaklığa dokunur, dalga yayılır; yüzünün güldüğü tek an o. `hale_plant_*` + `hale_dnd_*`: tasarımdaki yere dikilen
 * levha (yazı yok, çizili hoparlör). Yığılmada levhayı ayağına asar.
 * Büyük figür 120×92 (`halef_0..6`, `HALE_FIGURE_SEQ`): bekleyiş, tırnağına bakış (dinler), göz devirme, kulaklığa
 * dokunuş (gözü karşıda), sessizlik, arkasını dönüş, omzunun üstünden lafını söyleyiş.
 */

const HAIR = tones('#7c561a', '#a87a28', '#cda03c', '#ecc85e', '#fce694', '#fff8d2');
const HAIR_BACK = tones('#6b4814', '#8a6220', '#a87c2a', '#c99b3a', '#e3bf55', '#f7dc84');
const KNIT = tones('#55407a', '#6e5792', '#8a72b0', '#aa93cf', '#cbb8ea', '#eadffa');
const KNIT_BACK = tones('#3d2d5a', '#4c3a6c', '#604c84', '#77629e', '#8f7ab6', '#aa93cf');
const NECKY = tones('#15111d', '#221b2e', '#322a42', '#463c5a', '#63577a', '#8a7ea2');
const PANTS = tones('#14121b', '#211f2b', '#322f40', '#47435a', '#645f7c', '#8b86a4');
const PANTS_FAR = tones('#100e16', '#1a1822', '#272531', '#383547', '#4d4960', '#645f7c');
const SHOE = tones('#4a4660', '#9a96ae', '#c4c1d2', '#eceaf2', '#ffffff', '#ffffff');
const SKIN = tones('#95614e', '#bf846a', '#dfa687', '#f6cdab', '#ffe3c8', '#fff3e4');
const VIO = '#b48cff',
  VIO_HI = '#e6d6ff',
  VIO_LO = '#7b4bd6';

/** harf → renk (baş, kupa, levha haritaları) */
const KEY: Record<string, string> = {
  // saç
  k: '#8f6520',
  n: '#b5862f',
  h: '#d9ae48',
  H: '#f2d06a',
  s: '#fff0ae',
  // kulaklık
  X: '#0f0d14',
  Y: '#2a2633',
  Z: '#565168',
  V: VIO,
  // yüz
  L: '#ffe0c4',
  S: '#f2c3a0',
  d: '#d99e80',
  D: '#a86c57',
  B: '#a8792a',
  l: '#2a1a20',
  v: '#e9b595',
  w: '#fffdf6',
  c: '#2fa8a0',
  C: '#176a68',
  b: '#f3b19c',
  m: '#a4545a',
  r: '#7c2f3a',
  // kupa
  '0': '#fffdf4',
  '1': '#ece6d6',
  '2': '#b9b1a0',
  '3': '#6a4329',
  '4': '#472a1a',
  '5': '#9a7cd6',
  // levha
  P: '#fffdf4',
  p: '#d8cfe8',
  q: '#5b34b8',
  Q: '#44248e',
  R: '#ff5d7e',
  W: '#ffffff',
};

type Eyes = 'half' | 'calm' | 'roll' | 'shut' | 'smile' | 'wince' | 'down';
/** Baş 13×13: bant tepede, ortadan ayrık perde saç, iki yanda kulaklık yastığı (yakında mor ışık). */
const HEAD = [
  '...YZZZYYY...',
  '..YhHssHhnYY.',
  '.YhHHsHhkhnY.',
  '.YHHsHhkLkhnY',
  '.hHHHhkLLLkhY',
  'XYYXhLLLLLSkX',
  'YZYYXLLLLLSYX',
  'YVYYXLLLLLSYX',
  'YVYYXLLLLLSYX',
  'YYYXhLLLLLSYX',
  '.XXhhLLLLSSk.',
  '.hHhk.dSSd...',
  '.hHh...dd....',
];
/** ışık söndü (vurulma, yığılma) */
const HEAD_OFF = HEAD.map((r) => r.replace('V', 'Z'));
/** köşe, çene altı ortasına göre */
const HEAD_AT: Pt = [-6, -12];
/** kaş, kapak, göz, ağız; köşe baş haritasında (5, 4) */
const EYES: Record<Eyes, string[]> = {
  half: ['.B....', 'B.B.BB', 'vvv.vv', 'lll.ll', 'wCc.Cc', '......', '......', '.mmm..'],
  calm: ['......', 'BBB.BB', 'vvv.vv', 'lll.ll', 'wCc.Cc', '......', '......', '..mm..'],
  roll: ['BB..BB', '..B...', 'lll.ll', 'wCc.wC', 'www.ww', '......', '......', '..mmm.'],
  shut: ['......', 'BBB.BB', '......', 'vvv.vv', 'lll.ll', '......', '......', '.mmm..'],
  smile: ['......', 'BBB.BB', '......', 'vvv.vv', 'lll.ll', '......', 'm...m.', '.mmm..'],
  wince: ['B...B.', '.BB.B.', '......', 'l.l.l.', '.ll.ll', '......', '......', '.mrr..'],
  down: ['BBB.BB', '......', 'vvv.vv', 'vvv.vv', 'lll.ll', 'CC..C.', '......', '..mm..'],
};
const EYES_AT: Pt = [5, 3];
/** soğumuş kahve kupası; el sağdaki kulpta */
const MUG = ['.00001.', '0333342', '0111112', '0000012', '5555552', '0000112', '.11122.'];
/** elin kupa haritasındaki yeri */
const MUG_AT: Pt = [6, 3];
/** kapı askısı levha: kanca yuvası, çizili hoparlör; yazı yok */
const PLATE = [
  '.PPPPPPPPP.',
  'PqqqXXXqqQp',
  'PqqqXXXqqQp',
  'PqqqpppqqQp',
  'PqqqqqqqqQp',
  'PqqqqWqqqRp',
  'PqqqWWqqRQp',
  'PqWWWWqRqQp',
  'PqWWWWRqWQp',
  'PqWWWRqqWQp',
  'PqqqRWqqqQp',
  'PqqRqWqqqQp',
  'PqRqqqqqqQp',
  'PQQQQQQQQQp',
  '.ppppppppp.',
];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface HalePose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  /** saç ucu ve hırka eteği gövdeyi geriden izler */
  hair?: Pt;
  hem?: Pt;
  near: Arm;
  /** yok = elde kupa yok */
  mug?: boolean;
  /** boş el; verilmezse cepte */
  far?: Arm;
  /** parmak yönü (px): tek parmak dokunuş */
  point?: Pt;
  off?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const HALE_W = 64,
  HALE_H = 60,
  HALE_FOOT = 45;
/** Atlas çapası: eski karede 31/34 (taban çizgisinin 3 px üstü); yeni karede aynı dünya noktası */
export const HALE_ANCHOR = { x: 0.5, y: 44 / HALE_H };
const CX = 32,
  /** kalça ve çene altı yüksekliği (tabandan): uzun bacak, ince gövde */
  HIP = -14.4,
  NECK = -23.6;

/** İki kemikli bacak: dar koyu pantolon, bilekte ten, beyaz sneaker. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = HALE_FOOT + 1 - foot[1],
    ax = fx - 0.5,
    ay = y - 3.6,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.7 * Math.sqrt(Math.max(0, 5.5 * 5.5 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  c.limb(SKIN, [
    [ax, ay - 0.6, 1.1],
    [ax, ay + 1.2, 1.1],
  ]);
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.3],
    [kn[0], kn[1], 1.75],
    [ax, ay - 0.9, 1.45],
  ]);
  const id = c.fill(SHOE, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.7) / 3.1,
      ny = (py - y + 0.1) / 2.7;
    return nx * nx + ny * ny <= 1 && py < y ? (far ? 2 : ny < -0.6 ? 4 : 3) : 0;
  });
  c.line(
    far ? '#6e6a80' : '#9a96ae',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}
/** haritayı 90° çevir: sırtüstü (yüz yukarı, baş solda) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};

function arm(c: Cel, s: Pt, a: Arm, far: boolean, pocket = false) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * 1.2, ha[1] - ((ha[1] - el[1]) / d) * 1.2],
    r = far ? 1.7 : 1.9;
  if (!pocket) c.ball(SKIN, ha[0], ha[1], 1.45, 1.45);
  // bol kol bileğe doğru genişler
  c.limb(
    KNIT,
    [
      [s[0], s[1], r],
      [el[0], el[1], r],
      [w[0], w[1], r + 0.25],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

export function haleFigure(o: HalePose): Cel {
  const c = new Cel(HALE_W, HALE_H),
    X = CX + (o.x ?? 0),
    Y = HALE_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T(o.head?.[0] ?? 0, NECK + (o.head?.[1] ?? 0)),
    [sx, sy] = o.hair ?? [0, 0],
    [hx, hy] = o.hem ?? [0, 0],
    a = (u: number, v: number): Pt => [hd[0] + u, hd[1] + v];
  // arka saç: düz, bele iner, ucu düz kesik
  {
    const id = c.poly(
      HAIR_BACK,
      [
        a(-5, -6),
        a(-5.8 + sx * 0.2, 2 + sy * 0.2),
        a(-6 + sx * 0.6, 7 + sy * 0.6),
        a(-5.8 + sx, 11 + sy),
        a(-1.6 + sx * 0.8, 11.4 + sy),
        a(0, 4),
        a(4.4, 2),
        a(4.4, -6),
      ],
      (x, y) => toneOf((x - hd[0] + 3.4 - sx * (y - hd[1]) * 0.07) / 4.6, (y - hd[1] - 1) / 24),
    );
    c.crease(id, -1, [a(-3.4, 2), a(-3.6 + sx * 0.6, 7), a(-3.4 + sx, 11 + sy)]);
  }
  // hırkanın arkası: bacakların gerisinde dize iner
  c.poly(
    KNIT_BACK,
    [
      T(-3.4, NECK + 6),
      T(3.6, NECK + 6),
      T(4.4 + hx * 0.4, HIP + 3),
      T(4.8 + hx * 0.9, HIP + 6.2 + hy),
      T(-5 + hx, HIP + 6.6 + hy),
      T(-4.6 + hx * 0.5, HIP + 2),
    ],
    (_x, y) => (y > Y + HIP + 4 ? 2 : 3),
  );
  leg(c, true, T(1.7, HIP), o.feet[1]);
  leg(c, false, T(-1.2, HIP), o.feet[0]);
  const fs = T(3.3, NECK + 2.6),
    ns = T(-3.5, NECK + 2.8);
  // cepteki uzak kol gövdenin gerisinde: dirsek hafif dışarıda
  if (!o.far) arm(c, fs, { el: [1.9, 3.9], ha: [0.6, 7.6] }, true, true);
  // balıkçı yaka: dar bel, yüksek bel pantolona girer
  c.poly(
    NECKY,
    [
      T(-2.6, NECK + 0.6),
      T(3, NECK + 0.6),
      T(3.6, NECK + 3),
      T(2.7, NECK + 6.6),
      T(3.3, HIP + 1),
      T(-2.8, HIP + 1),
      T(-2.4, NECK + 6.6),
      T(-3, NECK + 3),
    ],
    (x, y) => toneOf((x - T(0.4, y - Y)[0]) / 4.4, (y - Y - NECK - 4) / 12),
    { edge: 'none' },
  );
  c.line('#8b86a4', [T(-1.2, HIP - 0.4), T(2.4, HIP - 0.4)]);
  // hırka önü: yakın kanat kalçanın dışından dize, uzak kanat ince
  const lit = (x: number, y: number) => toneOf((x - X + 0.6) / 9, (y - Y + 15) / 20);
  const L = c.poly(
      KNIT,
      [
        T(-1.6, NECK + 0.6),
        T(-3.8, NECK + 1),
        T(-4.8, NECK + 2.8),
        T(-4.2, NECK + 6.4),
        T(-4.9 + hx * 0.4, HIP + 1),
        T(-5.6 + hx, HIP + 6.4 + hy),
        T(-1.9 + hx * 0.9, HIP + 6.8 + hy),
        T(-1.1 + hx * 0.3, HIP + 1),
        T(-0.9, NECK + 5),
      ],
      lit,
      { edge: 'shade', cast: [1, 0] },
    ),
    R = c.poly(
      KNIT,
      [
        T(2.8, NECK + 0.6),
        T(4, NECK + 1),
        T(4.7, NECK + 2.8),
        T(4, NECK + 6.4),
        T(4.8 + hx * 0.3, HIP + 1),
        T(5.4 + hx * 0.7, HIP + 5.8 + hy),
        T(3.2 + hx * 0.7, HIP + 6 + hy),
        T(2.8 + hx * 0.2, HIP + 1),
        T(2.3, NECK + 5),
      ],
      lit,
      { edge: 'none' },
    );
  c.crease(L, -1, [T(-3, NECK + 6), T(-3.2 + hx * 0.5, HIP + 2), T(-3.6 + hx, HIP + 7.4 + hy)]);
  c.crease(L, -1, [T(-5.4 + hx, HIP + 5.8 + hy), T(-2 + hx * 0.9, HIP + 6 + hy)]);
  c.crease(R, -1, [T(3.9, NECK + 6), T(4 + hx * 0.7, HIP + 6)]);
  if (!o.far) c.line('#5c4778', [T(3.4, HIP + 0.6), T(4.8, HIP + 0.2)]);
  // boyun: katlı yaka
  c.limb(SKIN, [
    [hd[0] + 0.4, hd[1] - 1, 1.6],
    [...T(0.6, NECK + 0.4), 1.6],
  ]);
  c.limb(
    NECKY,
    [
      [...T(-1.4, NECK + 1), 1.2],
      [...T(2.6, NECK + 1), 1.2],
    ],
    { edge: 'none' },
  );
  // baş
  const hxr = Math.round(hd[0]),
    hyr = Math.round(hd[1]);
  stampAt(c, o.off ? HEAD_OFF : HEAD, hxr + HEAD_AT[0], hyr + HEAD_AT[1]);
  stampAt(c, EYES[o.eyes ?? 'half'], hxr + HEAD_AT[0] + EYES_AT[0], hyr + HEAD_AT[1] + EYES_AT[1]);
  // göğse inen iki düz perde
  const lock = (x: number, w: number, n: number) => {
    const id = c.limb(
      HAIR,
      [
        [hxr + x, hyr - 1, w],
        [hxr + x + sx * 0.25, hyr + 2.4, w],
        [hxr + x + sx * 0.6, hyr + n + sy * 0.6, w * 0.8],
      ],
      { edge: 'shade' },
    );
    return id;
  };
  lock(4.9, 0.95, 5);
  if (o.far) {
    const fh = arm(c, fs, o.far, true);
    if (o.point)
      c.line(KEY.L, [
        [fh[0], fh[1]],
        [fh[0] + o.point[0], fh[1] + o.point[1]],
      ]);
  }
  lock(-4, 1.35, 6.4);
  const nh = arm(c, ns, o.near, false);
  if (o.mug !== false) {
    const x = Math.round(nh[0]) - MUG_AT[0],
      y = Math.round(nh[1]) - MUG_AT[1];
    stampAt(c, MUG, x, y);
    c.box(KEY.L, x + 5, y + 2, 3, 1)
      .box(KEY.S, x + 5, y + 3, 3, 1)
      .box(KEY.d, x + 6, y + 4, 2, 1);
  }
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
/** kupa eli: kol aşağı bırakılmış, dirsek neredeyse düz */
const NEAR: Arm = { el: [-1.8, 4], ha: [-1.9, 8.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

/** Bekleyiş: ağırlık arka bacakta, öndeki ayak dışarı bırakılmış; nefes alıyor, o kadar. */
function idleF(i: number) {
  return haleFigure({
    feet: [
      [-1.6, 0],
      [4.2, 0],
    ],
    lean: -1.4,
    y: pick(i, 0, 0, 1, 1),
    head: pick<Pt>(i, [0, 0], [0, 0], [0, -1], [0, 0]),
    hair: pick<Pt>(i, [0, 0], [-0.4, 0.2], [-0.6, -0.8], [-0.2, -0.4]),
    hem: pick<Pt>(i, [0, 0], [-0.2, 0], [-0.6, -0.8], [-0.4, -0.6]),
    near: { el: NEAR.el, ha: [-1.9, pick(i, 8.4, 8.4, 7.8, 7.6)] },
  });
}

/** Yürüyüş: ayak sürür (az kalkar), gövde geride kalır; etek ve saç arkadan gelir, kupa sarkaç gibi. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.6, 0], [1.6, 0], [-1.8, 0], [-4.6, 0.6], [-1.8, 1.8], [2.4, 1.2]),
    y = (j: number) => pick(j, 1, 0, 0),
    lag = y(i + 5) - y(i);
  return haleFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: -0.8,
    head: [pick(i, 0, 0, 1), 0],
    eyes: 'calm',
    hair: [pick(i, -1.4, -2, -1.6), lag * 0.8],
    hem: [pick(i, -3, -2.2, -1.6), pick(i, -1, -0.4, 0) + lag * 0.4],
    near: {
      el: pick<Pt>(i, [-2.6, 3.8], [-2.2, 4], [-1.6, 4.2], [-1, 4.2], [-1.4, 4.2], [-2.2, 4]),
      ha: pick<Pt>(i, [-4, 7.8], [-3, 8.2], [-1.6, 8.6], [-0.4, 8.4], [-1, 8.6], [-3, 8.2]),
    },
  });
}

/** çizili hoparlör rozeti 11×9: sessize alındı */
const MUTED = [
  '.qqqqqqqqq.',
  'qqqqWqqqRqq',
  'qqqWWqqRqqQ',
  'qWWWWqRqWqQ',
  'qWWWWRqqWqQ',
  'qWWWRqqqWqQ',
  'qqqRWqqqqqQ',
  'qqRqWqqqqqQ',
  '.QQQQQQQQQ.',
];

/**
 * Sessize Al: göz devirir, tek parmakla kulaklığa dokunur; dalga saçı ve eteği savurur, kendisi huzurlu. Halka karede
 * yok: oyun silahın gerçek alanını kendi mor halkasıyla çizer (systems/weapons.ts `sessiz`).
 */
function attackF(i: number) {
  const stand: [Pt, Pt] = [
    [-2, 0],
    [3.4, 0],
  ];
  const P: HalePose[] = [
    {
      feet: stand,
      lean: -1.2,
      eyes: 'roll',
      hair: [-0.4, 0.4],
      near: NEAR,
      far: { el: [3.4, 3.2], ha: [5.6, 0.4] },
    },
    {
      feet: stand,
      lean: -2.4,
      head: [-1, 0],
      eyes: 'roll',
      hair: [1, 0.6],
      hem: [1, 0],
      near: { el: [-1.4, 4], ha: [-1, 8.4] },
      far: { el: [5.4, 0.8], ha: [7, -4.4] },
      point: [-3, -1],
    },
    {
      feet: stand,
      y: 1,
      head: [1, 0],
      eyes: 'shut',
      near: NEAR,
      far: { el: [5.4, -0.2], ha: [5.4, -5.4] },
      point: [-2, -1],
    },
    {
      feet: [
        [-2.6, 0],
        [3.8, 0],
      ],
      head: [1, 0],
      eyes: 'smile',
      hair: [-4.6, -3],
      hem: [-3.6, -2],
      near: { el: [-2.6, 3.6], ha: [-3.6, 7.6] },
      far: { el: [5.4, -0.6], ha: [5.4, -6] },
      point: [-2, -1],
      after: (c) => stampAt(c, MUTED, 48, 3),
    },
    {
      feet: stand,
      eyes: 'smile',
      hair: [-2, -1],
      hem: [-1.8, -0.6],
      near: { el: [-2.2, 3.8], ha: [-2.6, 8] },
      far: { el: [4.6, 2], ha: [6.6, -1.6] },
      after: (c) => stampAt(c, MUTED, 48, 2),
    },
    {
      feet: stand,
      lean: -0.8,
      eyes: 'half',
      hair: [0.6, 0.4],
      hem: [0.6, 0.2],
      near: NEAR,
      far: { el: [2.6, 4], ha: [2.4, 7.6] },
    },
  ];
  return haleFigure(P[i]);
}

export interface HaleFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): HaleFrame => ({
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
const COFFEE = tones('#2a160c', '#472a1a', '#6a4329', '#8e5f3c', '#c29a72', '#fff6e4');
const drop = (c: Cel, x: number, y: number, r: number) => c.ball(COFFEE, x, y, r, r);

/** Vurulma: gövde geri gider, kahve kupadan sıçrar; bakışı kızgın değil, bıkkın. */
function hitF(i: number): HaleFrame {
  const recoil = (k: number, o: Partial<HalePose> = {}) =>
    haleFigure({
      feet: [
        [-2 - k, 0],
        [3 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.5,
      lean: -k,
      eyes: k > 1 ? 'wince' : 'roll',
      hair: [k * 1.2, -k * 0.6],
      hem: [k * 0.8, -k * 0.3],
      near: { el: [-2 - k * 0.3, 3.4], ha: [-3 - k * 0.8, 7.4 - k * 0.9] },
      far: { el: [2.4 + k * 0.5, 3], ha: [3 + k, 5 - k * 1.2] },
      ...o,
    });
  if (i === 0) return flash(recoil(3));
  if (i === 1)
    return recoil(3, {
      after: (c) => {
        drop(c, 13, 19, 1.5);
        drop(c, 18, 16, 1.2);
      },
    });
  return recoil(1);
}

/** Sırtüstü yatış: baş solda, yüz yukarı; uzak ayak dik, levhanın asıldığı burun. */
function lying(o: {
  y?: number;
  eyes: Eyes;
  hair?: number;
  knee?: number;
  cosy?: boolean;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(HALE_W, HALE_H),
    G = HALE_FOOT + 1 - (o.y ?? 0),
    h = o.hair ?? 0,
    k = o.knee ?? 0;
  // yere yayılan düz saç
  {
    const id = c.poly(
      HAIR,
      [
        [15, G - 6],
        [10 - h, G - 5],
        [5 - h, G - 2.4 - h * 0.5],
        [4.4 - h, G],
        [30, G],
        [31, G - 2],
        [26, G - 7],
      ],
      (_, y) => (y < G - 3.4 ? 4 : y < G - 1.4 ? 3 : 2),
    );
    c.crease(id, -1, [
      [6 - h, G - 1.4],
      [16, G - 2.6],
    ]);
  }
  // hırka yere serilir
  c.poly(
    KNIT_BACK,
    [
      [27, G - 3],
      [44, G - 3],
      [47, G],
      [26, G],
    ],
    (_, y) => (y < G - 1.4 ? 3 : 2),
  );
  const shoe = (x: number, y: number, far: boolean) => {
    c.limb(SKIN, [
      [x - 2.6, y, 1.2],
      [x - 0.6, y, 1.2],
    ]);
    c.fill(SHOE, [x - 1, y - 6, x + 3, y + 2], (px, py) => {
      const nx = (px - x - 0.4) / 2.2,
        ny = (py - y + 1.7) / 3.6;
      return nx * nx + ny * ny <= 1 ? (far ? 2 : nx < 0 ? 4 : 3) : 0;
    });
  };
  c.limb(PANTS_FAR, [
    [40, G - 3.8, 2],
    [47, G - 3.4, 1.8],
    [51.4, G - 3, 1.5],
  ]);
  shoe(55, G - 2.8, true);
  c.limb(PANTS, [
    [39, G - 2.8, 2.3],
    [45, G - 3 - k, 1.95],
    [50, G - 2, 1.6],
  ]);
  shoe(53.4, G - 1.6, false);
  // gövde: balıkçı yaka, üstünde hırka
  c.poly(
    NECKY,
    [
      [28, G - 6.4],
      [33, G - 7.6],
      [39.6, G - 6],
      [40.4, G - 2],
      [28, G - 2],
    ],
    (_, y) => (y < G - 5.4 ? 4 : 3),
  );
  const id = c.poly(
    KNIT,
    o.cosy
      ? [
          // çenesine kadar çekilmiş, battaniye
          [28.4, G - 8],
          [33, G - 8.8],
          [40, G - 7],
          [46, G - 6],
          [47, G - 1],
          [28, G],
          [27, G - 4],
        ]
      : [
          [27.4, G - 4.4],
          [34, G - 4.8],
          [41, G - 4.2],
          [45, G - 2.4],
          [45.4, G],
          [27, G],
        ],
    (x, y) => toneOf((x - 36) / 13, (y - G + 3) / 8),
  );
  c.crease(id, -1, [
    [33, G - 7],
    [36, G - 3],
    [42, G - 1.6],
  ]);
  stampAt(c, ccw(HEAD_OFF), 15, G - 13);
  stampAt(c, ccw(EYES[o.eyes].map((q) => q.padEnd(6, '.'))), 15 + EYES_AT[1], G - 13 + (13 - EYES_AT[0] - 6));
  if (!o.cosy)
    c.limb(KNIT, [
      [30, G - 4, 2],
      [34, G - 2.4, 2],
      [38, G - 1.8, 1.9],
    ]);
  o.after?.(c);
  return c;
}

/** Yığılma: direnmez. Geriye bırakır kendini, düşer, hırkayı çeker, levhayı ayağına asar; kupa yanında dimdik. */
function deathF(i: number): HaleFrame {
  const mug = (x: number, y: number) => (c: Cel) => stampAt(c, MUG, x, y);
  if (i === 0)
    return haleFigure({
      feet: [
        [-2.4, 0],
        [3, 0],
      ],
      lean: -2,
      eyes: 'roll',
      off: true,
      hair: [1.6, -0.6],
      near: { el: [-2.2, 3.6], ha: [-3, 7.2] },
      far: { el: [2.6, 3.6], ha: [3.4, 6.6] },
    });
  if (i === 1)
    return haleFigure({
      feet: [
        [-1, 0],
        [4, 0.8],
      ],
      x: -2,
      lean: -5,
      eyes: 'shut',
      off: true,
      hair: [3, -2],
      hem: [2, -1],
      near: { el: [-1.4, 3.8], ha: [-0.6, 7.4] },
      far: { el: [2.4, 3.4], ha: [3.6, 6.6] },
    });
  if (i === 2)
    return haleFigure({
      feet: [
        [3, 0],
        [8, 2],
      ],
      x: -3,
      y: 4,
      lean: -9,
      head: [-1, 1],
      eyes: 'shut',
      off: true,
      hair: [3, -6],
      hem: [4, -3],
      mug: false,
      near: { el: [-0.6, 3.8], ha: [0.8, 7] },
      far: { el: [2.6, 3], ha: [4.2, 5.8] },
      after: mug(43, 13),
    });
  if (i === 3) return lying({ y: 3, eyes: 'shut', knee: 3, hair: -2, after: mug(42, 19) });
  if (i === 4)
    return lying({
      eyes: 'shut',
      hair: 1,
      knee: 1,
      after: (c) => {
        stampAt(c, MUG, 41, 38);
        drop(c, 40, 32, 1.1);
        drop(c, 49, 33, 1.3);
      },
    });
  return lying({
    eyes: i === 5 ? 'shut' : 'smile',
    cosy: true,
    after: (c) => {
      stampAt(c, MUG, 41, 39);
      if (i === 6) hanger(c, 51, 30);
    },
  });
}
/** ayakkabının burnuna asılı küçük levha */
const hanger = (c: Cel, x: number, y: number) =>
  stampAt(
    c,
    [
      '.PPPPPP.',
      'PqqXXqqP',
      'PqqqqqRP',
      'PqqWqRqP',
      'PWWWRqqP',
      'PWWRqWqP',
      'PqRWqqqP',
      'PRqqqqQP',
      '.pppppp.',
    ],
    x,
    y,
  );

// ---------- yere dikilen levha (tasarım: 2026-12-18-signature-weapons.md) ----------
const post = (c: Cel, x: number, y0: number, y1: number) =>
  c.poly(
    tones('#4a4658', '#6a6580', '#8d88a4', '#b6b1ca', '#dcd9e8', '#ffffff'),
    [
      [x - 1, y0],
      [x + 1.4, y0],
      [x + 1.4, y1],
      [x - 1, y1],
    ],
    (q) => (q < x ? 4 : 2),
  );
/** Levhayı diker: omzundan kaldırır, tek hamlede yere saplar, dirseğini dayayıp kendi köşesine çekilir. */
function plantF(i: number) {
  const held = (x: number, y: number, foot: number) => (c: Cel) => {
    post(c, x + 5.5, y + 13, foot);
    stampAt(c, PLATE, x, y);
  };
  const P: HalePose[] = [
    {
      feet: [
        [-2.4, 0],
        [3.4, 0],
      ],
      lean: -2.4,
      eyes: 'roll',
      hair: [0.8, 0.4],
      near: NEAR,
      far: { el: [4.6, 0.6], ha: [9, -2.6] },
      under: held(38, 2, 28),
    },
    {
      feet: [
        [-3.6, 0],
        [4, 0],
      ],
      y: 1,
      lean: 2.4,
      eyes: 'calm',
      hair: [-2.4, -2],
      hem: [-2, -1],
      near: { el: [-2.8, 3.4], ha: [-4.4, 6.6] },
      far: { el: [4.6, 0.6], ha: [8.6, 0] },
      under: (c) => {
        c.light((x, y) => {
          const e = Math.abs(Math.hypot((x - 49) / 12, (y - 45) / 4.4) - 1);
          return y < 43.5 && e < 0.13 ? (Math.floor(x / 3) % 3 ? VIO : VIO_HI) : null;
        });
        held(43, 22, 46)(c);
      },
    },
    {
      feet: [
        [-3, 0],
        [2.4, 0],
      ],
      lean: 2,
      head: [0.6, 1],
      eyes: 'smile',
      hair: [0.6, 0.2],
      near: NEAR,
      far: { el: [8.4, -3], ha: [3.2, -4.4] },
      under: held(43, 22, 46),
    },
  ];
  return haleFigure(P[i]);
}
/**
 * Sahada kalan levha 24×32 (taban y=30, çapa 0.5 / 30/32; bağ `art/sig-art.ts` → `systems/sig-place.ts`): `hale_dnd`
 * bekleyiş (2: kanca ışığı söner, yanar), `hale_dndin` dikilme (3: havada eğik, saplanır, titrer), `hale_dndhit` nabız
 * (3: plaka parlar, dar halka açılıp kopar), `hale_dndout` kalkış (3: yerden çıkar, yana döner, söner).
 */
export const DND_W = 24,
  DND_H = 32;
export const DND_ANCHOR = { x: 0.5, y: 30 / DND_H };
const STEEL = tones('#4a4658', '#6a6580', '#8d88a4', '#b6b1ca', '#dcd9e8', '#ffffff');
/** plaka: `lean` satır kayması (üst uç, px), `on` parlak yüz */
const plate = (c: Cel, x: number, y: number, lean = 0, on = false) => {
  const key = on ? { ...KEY, q: '#8a5cf0', Q: '#6a3fd0', p: '#ffffff' } : KEY;
  PLATE.forEach((r, j) =>
    c.stamp(x + Math.round((lean * (PLATE.length - 1 - j)) / PLATE.length), y + j, [r], key),
  );
};
const base = (c: Cel) => c.ball(STEEL, 12, 29, 4, 1.4);
/** levhanın çevresinde dar halka: `keep` kalan yay payı */
const hum = (c: Cel, r: number, keep: number) =>
  c.light((x, y) => {
    const dx = x - 12,
      dy = (y - 13.5) * 0.95,
      e = Math.abs(Math.hypot(dx, dy) - r),
      q = ((Math.atan2(dy, dx) / Math.PI + 1) * 3) % 1; // altı yay
    if (Math.abs(q - 0.5) * 2 > keep) return null;
    return e < 0.6 ? VIO_HI : e < 1.3 ? '#a9a4c4' : null;
  });
function dndF(i: number) {
  const c = new Cel(DND_W, DND_H);
  post(c, 12, 19, 30);
  base(c);
  plate(c, 7, 6);
  if (i) c.box(VIO, 11, 7, 3, 1);
  return c;
}
function dndIn(i: number) {
  const c = new Cel(DND_W, DND_H);
  if (i === 0) {
    // havada: üstünde hız çizgileri, altında ince gölge
    c.light((x, y) => (y < 5 && (Math.abs(x - 9) < 0.6 || Math.abs(x - 16) < 0.6) ? VIO : null));
    post(c, 12, 16, 25);
    plate(c, 6, 4, 2);
    c.box('#2a2633', 10, 29, 5, 1);
    return c;
  }
  if (i === 1) {
    // saplandı: plaka tabana iner, iki yana ses kırıntısı
    c.light((x, y) => {
      const e = Math.abs(Math.hypot((x - 12) / 10.4, (y - 28.4) / 2.6) - 1);
      return y > 26 && e < 0.24 ? (Math.abs(x - 12) > 7 ? VIO_HI : VIO) : null;
    });
    post(c, 12, 22, 30);
    base(c);
    plate(c, 7, 11);
    for (const [x, y] of [
      [3, 23],
      [20, 22],
      [5, 20],
      [19, 25],
    ])
      c.px(VIO_HI, x, y);
    return c;
  }
  post(c, 12, 19, 30);
  base(c);
  plate(c, 7, 6, -1);
  return c;
}
function dndHit(i: number) {
  const c = new Cel(DND_W, DND_H);
  hum(c, [8.6, 10, 10.6][i], [1, 0.72, 0.36][i]);
  post(c, 12, 19, 30);
  base(c);
  plate(c, 7, i ? 6 : 5, 0, i < 2);
  return c;
}
function dndOut(i: number) {
  const c = new Cel(DND_W, DND_H);
  if (i === 0) {
    // yerden sökülür
    post(c, 12, 16, 27);
    plate(c, 7, 3, -1);
    c.box('#2a2633', 9, 29, 6, 1).px('#8d88a4', 7, 28).px('#8d88a4', 17, 28);
    return c;
  }
  if (i === 1) {
    // yana döner: plaka kenardan görünür
    post(c, 12, 15, 24);
    c.box('#fffdf4', 11, 3, 1, 14).box('#5b34b8', 12, 3, 1, 14).box('#44248e', 13, 4, 1, 12);
    return c;
  }
  c.light((x, y) => {
    const dx = Math.abs(x - 12.5),
      dy = Math.abs(y - 10.5);
    return dx < 0.6 && dy < 5 ? VIO_HI : dy < 0.6 && dx < 4 ? VIO_HI : dx + dy < 3 ? '#ffffff' : null;
  });
  return c;
}

export const HALE_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => HaleFrame }
> = {
  hale_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  hale_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  hale_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  hale_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  hale_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
const framesOf = (set: typeof HALE_ANIMS): Record<string, () => HaleFrame> =>
  Object.fromEntries(
    Object.entries(set).flatMap(([k, d]) =>
      Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
    ),
  );
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const HALE_FRAMES = framesOf(HALE_ANIMS);
/** Levhalı sürüm (silah değişince): dikme pozu + sahada kalan levha. Bugünkü atlasta karşılığı yok. */
export const HALE_SIGN_ANIMS: typeof HALE_ANIMS = {
  hale_plant: { n: 3, fps: 10, repeat: 0, f: plantF },
  hale_dnd: { n: 2, fps: 2, repeat: -1, f: dndF },
  hale_dndin: { n: 3, fps: 15, repeat: 0, f: dndIn },
  hale_dndhit: { n: 3, fps: 12, repeat: 0, f: dndHit },
  hale_dndout: { n: 3, fps: 10, repeat: 0, f: dndOut },
};
export const HALE_SIGN_FRAMES = framesOf(HALE_SIGN_ANIMS);

// ---------- büyük figür (kahraman girişi, boss girişi) ----------
const F_SKIN = tones('#9a6450', '#c68c70', '#e2aa8a', '#f5ccaa', '#ffe2c8', '#fff3e4');
const F_HAND = tones('#b87c62', '#d39a7c', '#e8b394', '#f8d2b2', '#ffe6d0', '#fff3e4');
const F_HAIR = tones('#7c561a', '#a4762a', '#c99a3a', '#e8c257', '#fae08c', '#fff6cc');
const F_DEEP = tones('#5e3f12', '#7c561a', '#9a6f26', '#bd8f36', '#d9ae48', '#f2d06a');
const F_CAN = tones('#08070b', '#17141d', '#25212e', '#363141', '#56506a', '#8a84a2');
const F_PAD = tones('#08070b', '#100e15', '#1a1721', '#25212e', '#363141', '#56506a');
const F_MUG = tones('#8f8878', '#b9b1a0', '#d8d1c0', '#f2ede0', '#ffffff', '#ffffff');
const F_NAIL = tones('#5b34b8', '#7b4bd6', '#9468e6', '#b48cff', '#d8c4ff', '#ffffff');
const DRAW_W = 164,
  DRAW_H = 116;
export const HALE_FIGURE_W = 120,
  HALE_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#2a1a20',
  c: '#c98f72',
  v: '#ecbb9a',
  V: '#dba182',
  w: '#fffaf4',
  W: '#d9d0da',
  E: '#0d2c30',
  I: '#1a6e6d',
  i: '#36b3a8',
  t: '#8fe8da',
  g: '#ffffff',
  u: '#d69c80',
};
type FEyes = 'half' | 'down' | 'roll' | 'side' | 'rest';
/** [yakın göz 13 px, uzak göz 11 px]; kapak ağır: yarı açıkta bile irisin üstü örtülü */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  half: [
    [
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.VVVVVVVVVVV.',
      'llllllllllll.',
      '..lWIEEEIwwl.',
      '..wwIgEEIww..',
      '...wiIIitw...',
      '....uuuuu....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.VVVVVVVVV.',
      '.llllllllll',
      '.lWIEEEIwl.',
      '..wIgEEIw..',
      '..wiIIitw..',
      '...uuuuu...',
    ],
  ],
  // tırnağına bakar: kapak neredeyse kapalı, iris altta
  down: [
    [
      '.............',
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.VVVVVVVVVVV.',
      'lllllllllllll',
      '..lwwwwwIEEI.',
      '....wwwwiIIi.',
      '.....uuuuuu..',
    ],
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.VVVVVVVVV.',
      'lllllllllll',
      '.lwwwwIEEI.',
      '...wwwiIIi.',
      '....uuuuu..',
    ],
  ],
  // göz devirme: iris yukarı kaçar, altı bembeyaz
  roll: [
    [
      '..ccccccccc..',
      '.VVVVVVVVVVV.',
      'lllllllllllll',
      '.lwIEgEEIwwl.',
      '.wwwiIIiwwww.',
      '.WwwwwwwwwwW.',
      '.WwwwwwwwwwW.',
      '..WwwwwwwwW..',
      '...WWwwwWW...',
      '....uuuuu....',
    ],
    [
      '..ccccccc..',
      '.VVVVVVVVV.',
      'lllllllllll',
      '.lIEgEEIwl.',
      '.wwiIIiwww.',
      '.WwwwwwwwW.',
      '.WwwwwwwwW.',
      '..WwwwwwW..',
      '...WwwwW...',
      '....uuu....',
    ],
  ],
  side: [
    [
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.VVVVVVVVVVV.',
      'llllllllllll.',
      '..lWwwwIEEEl.',
      '..wwwwwIgEE..',
      '...wwwwiIIi..',
      '....uuuuuu...',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.VVVVVVVVV.',
      '.llllllllll',
      '.lWwwIEEEl.',
      '..wwwIgEE..',
      '..wwwiIIi..',
      '...uuuuu...',
    ],
  ],
  // huzur: kapalı, kirpik aşağı kavisli
  rest: [
    [
      '.............',
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      'lvvvvvvvvvvvl',
      '.llVVVVVVVll.',
      '...lllllll...',
      '..l..l..l....',
    ],
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lvvvvvvvvvl',
      '.lVVVVVVVl.',
      '..lllllll..',
      '...l..l..l.',
    ],
  ],
};
type FMouth = 'flat' | 'twist' | 'smile' | 'talk';
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['.........', 'ddddddddd', '..rrprr..', '...uuu...'],
  twist: ['.........', '.dddddddd', 'd..rrpr..', '...uuu...'],
  smile: ['d.......d', '.ddddddd.', '..rrprr..', '...uuu...'],
  talk: ['.ddddddd.', 'dwwwwwwwd', '.dmtttmd.', '..ddddd..', '..rrprr..', '...uuu...'],
};
const MOUTH_KEY = {
  d: '#8a3f4a',
  r: '#cf7c80',
  p: '#eba9a6',
  u: '#dba182',
  w: '#fffaf4',
  m: '#6a1f2c',
  t: '#d56f78',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
interface FigPose {
  /** baş (52, 41)'e göre; gövde omuzdan kayar */
  head?: Pt;
  lean?: number;
  y?: number;
  /** ön, sırtı dönük, sırtı dönük ama omzunun üstünden bakar */
  view?: 'front' | 'back' | 'over';
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: dış/iç uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  hair?: Pt;
  /** kulaklık ışığı: yandı */
  lit?: boolean;
  near: FigArm;
  far: FigArm;
  /** uzak kol gövdenin önünden geçer */
  cross?: boolean;
  mug: { at: Pt; a?: number };
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}
const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};
const back = (o: Pt, a: number) => {
  const ca = Math.cos(a),
    sa = Math.sin(a);
  return (x: number, y: number): Pt => [
    (x - o[0]) * ca + (y - o[1]) * sa,
    -(x - o[0]) * sa + (y - o[1]) * ca,
  ];
};

/** Kocaman kupa: kalın kenar, içinde dumanı çoktan gitmiş kahve; kulp solda, tek mor çizgi. */
function bigMug(c: Cel, at: Pt, a: number) {
  const T = turn(at, a),
    B = back(at, a);
  c.limb(F_MUG, [
    [...T(-9, -5), 1.7],
    [...T(-14, -5), 1.7],
    [...T(-15.6, 0.6), 1.7],
    [...T(-13.6, 6), 1.7],
    [...T(-9, 6.4), 1.7],
  ]);
  c.poly(F_MUG, [T(-10, -11), T(10, -11), T(9.6, 9), T(7.6, 12), T(-7.6, 12), T(-9.6, 9)], (x, y) => {
    const [u, v] = B(x, y);
    return v > 10 ? 2 : u < -7 ? 4 : u < -4.6 ? 5 : u > 7 ? 1 : u > 3.6 ? 2 : 3;
  });
  c.poly(
    KNIT,
    [T(-9.8, 2), T(9.8, 2), T(9.7, 5), T(-9.7, 5)],
    (x, y) => (B(x, y)[0] < -4 ? 4 : B(x, y)[0] > 5 ? 2 : 3),
    { edge: 'none' },
  );
  const oval = (
    rx: number,
    ry: number,
    v: number,
    ramp: Parameters<Cel['fill']>[0],
    f: (u: number) => number,
  ) =>
    c.fill(
      ramp,
      [at[0] - 16, at[1] - 22, at[0] + 16, at[1]],
      (x, y) => {
        const [p, q] = B(x, y);
        return (p / rx) ** 2 + ((q - v) / ry) ** 2 <= 1 ? f(p) : 0;
      },
      { edge: 'none' },
    );
  oval(10.6, 3.4, -11, F_MUG, (u) => (u < 0 ? 4 : 3));
  oval(8.6, 2.2, -10.6, COFFEE, () => 1);
  // kahvenin üstünde tutan ince zar
  c.line('#6a4329', [T(-5, -10.4), T(1, -9.8)]).line('#8e5f3c', [T(2, -11), T(5, -10.8)]);
}
/** Kupayı saran el: dört parmak öne, kısa mor ojeler. */
function grip(c: Cel, at: Pt, a: number, dir: 1 | -1 = 1) {
  const T = turn(at, a);
  for (const [v, tip] of [
    [-5.4, 1],
    [-1.8, -0.6],
    [1.8, -0.4],
    [5.2, 1.2],
  ]) {
    c.limb(F_HAND, [
      [...T(10 * dir, v + 0.8), 2],
      [...T(tip * dir, v), 1.65],
    ]);
    nail(c, T(tip * dir - 0.6 * dir, v));
  }
}
const nail = (c: Cel, [x, y]: Pt, q = 1.15) => c.ball(F_NAIL, x, y, q, q * 0.9, { edge: 'none' });

/** Açık el, sırtı bize dönük: parmaklar `a` yönünde, `open` yelpaze; `bend` uçların kıvrılması. */
function fan(c: Cel, at: Pt, a: number, open: number, bend: number, nails = true) {
  const T = turn(at, a);
  // başparmak
  c.limb(F_HAND, [
    [...T(-2, -4), 2.2],
    [...T(3.4, -7.4), 1.9],
    [...T(6.6, -7), 1.5],
  ]);
  c.ball(F_HAND, at[0], at[1], 6, 5.8);
  [-1.5, -0.5, 0.5, 1.5].forEach((q, i) => {
    const b = q * open,
      L = [11.4, 13.4, 12.8, 10][i],
      p = (d: number, k: number): Pt => T(3 + d * Math.cos(b) - 0, q * 2.7 + d * Math.sin(b) + k);
    c.limb(F_HAND, [
      [...p(0, 0), 2],
      [...p(L * 0.55, 0), 1.85],
      [...p(L, bend), 1.5],
    ]);
    if (nails) nail(c, p(L + 0.2, bend), 1.7);
  });
}
/** Tek parmak: `a` yönünde uzun işaret parmağı, üçü avuca kıvrık. */
function press(c: Cel, at: Pt, a: number) {
  const R = turn(at, a),
    T = (u: number, v: number) => R(u, -v);
  c.ball(F_HAND, at[0], at[1], 5.6, 5.4);
  for (const [u, v] of [
    [4.4, 0.6],
    [3.8, 3.6],
    [2.4, 6],
  ])
    c.limb(F_HAND, [
      [...T(-0.6, v), 1.8],
      [...T(u, v), 1.9],
    ]);
  c.limb(F_HAND, [
    [...T(1, -3), 2.2],
    [...T(7, -3.8), 2],
    [...T(12.6, -3), 1.6],
  ]);
  nail(c, T(12.4, -3.2));
}

const OX = 16;
function haleBig(o: FigPose): Cel {
  const c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    [sx, sy] = o.hair ?? [0, 0],
    view = o.view ?? 'front',
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y],
    A = (p: Pt): Pt => [p[0] + OX, p[1]];
  o.under?.(c);
  const strand = (x: number, y: number, cx: number, rx: number) =>
    toneOf(((x - cx) / rx) * 0.9, (y - hy - 6) / 90 - 0.1);

  /** bol örgü kol: dirsekte kıvrım, elin yarısını örten lastikli manşet */
  const sleeve = (a: FigArm, r: number) => {
    const s = A(a.s),
      el = A(a.el),
      ha = A(a.ha),
      d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
      n: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
      at = (u: number, v: number): Pt => [ha[0] + n[0] * u - n[1] * v, ha[1] + n[1] * u + n[0] * v];
    const id = c.limb(
      KNIT,
      [
        [...s, r],
        [...el, r],
        [...at(-9, 0), r * 0.94],
      ],
      { edge: 'shade', cast: [1, 2] },
    );
    for (const q of [-0.45, 0.1, 0.6])
      c.crease(id, -1, [
        [s[0] + r * q, s[1] + r * 0.6],
        [(s[0] + el[0]) / 2 + r * q, (s[1] + el[1]) / 2],
      ]);
    c.crease(id, -1, [
      [el[0] - r * 0.6, el[1] - r * 0.3],
      [el[0] + r * 0.4, el[1] - r * 0.5],
    ]).crease(id, -1, [
      [el[0] - r * 0.5, el[1] + r * 0.3],
      [el[0] + r * 0.6, el[1] + r * 0.1],
    ]);
    c.limb(F_SKIN, [
      [...at(-4, 0), r * 0.5],
      [...at(1, 0), r * 0.5],
    ]);
    const q = r * 0.86,
      cuff = c.poly(KNIT, [at(-10, -q), at(-3, -q * 0.86), at(-3, q * 0.86), at(-10, q)], (x, y) =>
        Math.min(4, toneOf(((x - at(-6, 0)[0]) / q) * 0.8, ((y - at(-6, 0)[1]) / q) * 0.8) + 1),
      );
    for (let k = -3; k <= 3; k += 2) c.crease(cuff, -1, [at(-9.4, (k * q) / 4), at(-3, (k * q) / 4.4)]);
  };

  // saçın arkada kalan kütlesi: önden iki yanda, sırttan bütün, omuz üstü bakışta yalnız sırt tarafında
  const mane = () => {
    const over = view === 'over',
      front = view !== 'front',
      id = c.poly(
        front ? F_HAIR : F_DEEP,
        [
          H(-14, -10),
          H(-16.4, 4),
          H(-17.8 + sx * 0.3, 24),
          H(-19.4 + sx * 0.7, 42 + sy * 0.6),
          H(-19.4 + sx, 55 + sy),
          H(-6 + sx * 0.6, 57 + sy),
          ...(over
            ? [H(-3, 48), H(-1, 34), H(2, 20)]
            : [
                H(8 + sx * 0.4, 56.6 + sy),
                H(18.6 + sx * 0.8, 54 + sy),
                H(18.6 + sx * 0.5, 40 + sy * 0.6),
                H(17, 22),
              ]),
          H(16, 4),
          H(14, -10),
        ],
        (x) => {
          if (!front) return x < hx ? 3 : 2;
          const u = (x - hx + (over ? 9 : 3)) / (over ? 11 : 20);
          return Math.max(1, toneOf(u * 0.95, 0.1));
        },
        { cast: front ? [2, 2] : undefined },
      );
    for (const [u, d] of [
      [-16, -1],
      [-13, 1],
      [-10, -1],
      [-6.6, -1],
      [-3, 1],
      [0, -1],
      [4, -1],
      [7.4, 1],
      [10.4, -1],
      [14, -1],
    ])
      c.crease(id, d, [
        H(u * 0.7, -6),
        H(u, 14),
        H(u * 1.1 + sx * 0.6, 38 + sy * 0.6),
        H(u * 1.1 + sx, 56 + sy),
      ]);
    return id;
  };
  if (view === 'front') mane();
  if (!o.cross) sleeve(o.far, 8);

  // gövde
  const light = (x: number, y: number) => toneOf((x - T(48, y)[0]) / 36, (y - 86 - Y) / 60);
  if (view === 'front') {
    const neck = c.poly(
      NECKY,
      [T(44, 61), T(61, 61), T(66, 84), T(63, 100), T(65, 117), T(39, 117), T(41, 100), T(38, 84)],
      (x, y) => toneOf((x - T(51, y)[0]) / 15, (y - 90 - Y) / 40),
    );
    for (const u of [44, 48, 52, 56, 60]) c.crease(neck, u % 8 ? -1 : 1, [T(u, 68), T(u, 117)]);
    const L = c.poly(
        KNIT,
        [
          T(45, 62),
          T(36, 66),
          T(28.4, 71),
          T(24, 80),
          T(22, 117),
          T(40, 117),
          T(41.6, 98),
          T(42.6, 80),
          T(47, 66),
        ],
        light,
        { cast: [2, 1] },
      ),
      R = c.poly(
        KNIT,
        [
          T(59, 62.6),
          T(67, 66),
          T(74, 71),
          T(77.6, 80),
          T(80, 117),
          T(65, 117),
          T(64, 98),
          T(62.4, 80),
          T(57.6, 66),
        ],
        light,
      );
    // lastikli ön pat
    const band = (p: Pt[], id: number) =>
      c.crease(id, 1, p).crease(
        id,
        -1,
        p.map(([x, y]) => [x - 3, y] as Pt),
      );
    band([T(45, 68), T(41, 80), T(40, 98), T(38.4, 117)], L);
    c.crease(R, 1, [T(59.6, 68), T(64, 80), T(65.8, 98), T(66.8, 117)]).crease(R, -1, [
      T(62.6, 68),
      T(67, 80),
      T(68.8, 98),
      T(69.8, 117),
    ]);
    for (const q of [26, 30.6, 35]) c.crease(L, -1, [T(q + 4, 70), T(q + 1, 88), T(q - 0.6, 117)]);
    for (const q of [73, 77]) c.crease(R, -1, [T(q - 2, 70), T(q - 0.6, 88), T(q, 117)]);
    // katlanmış balıkçı yaka
    c.poly(NECKY, [H(-8.6, 14), H(9.4, 14), H(10.4, 24), H(1, 28), H(-9.4, 24)], (x, y) =>
      toneOf((x - hx) / 13, (y - hy - 20) / 16),
    );
    const fold = c.poly(
      NECKY,
      [H(-9.6, 18.4), H(0.6, 21.6), H(10.6, 18.4), H(11.4, 24.4), H(1, 28.6), H(-10.4, 24.4)],
      (x, y) => Math.min(4, toneOf((x - hx) / 13, (y - hy - 22) / 12) + 1),
    );
    for (const u of [-7, -3.6, 0, 3.6, 7]) c.crease(fold, -1, [H(u, 20), H(u * 1.06, 27)]);
  } else {
    // sırt: düşük omuzlu hırka, ense altında dikiş, sırt ortasında kıvrım
    const B = c.poly(
      KNIT,
      [
        T(44, 62),
        T(34, 66),
        T(27, 71),
        T(23, 82),
        T(21.4, 117),
        T(81, 117),
        T(79, 82),
        T(75, 71),
        T(68, 66),
        T(58, 62),
      ],
      light,
    );
    for (const q of [28, 34, 70, 75])
      c.crease(B, -1, [T(q, 74), T(q - (q < 50 ? 1.4 : -1.4), 94), T(q, 117)]);
    c.crease(B, -1, [T(30, 72), T(40, 76), T(62, 76), T(72, 72)]);
  }

  // kafa: arkadan saç, önden yüz
  const X = Math.round(hx),
    Q = Math.round(hy);
  if (view !== 'front') mane();
  c.ball(view === 'back' ? F_HAIR : F_DEEP, ...H(0, -3), 16.4, 17.4, {
    edge: view === 'back' ? 'none' : 'all',
  });
  if (view === 'back') {
    // tepeden inen düz taranmış saç, tek ayrım, tepede ışık halkası
    const id = c.poly(
      F_HAIR,
      [
        H(-15.6, -6),
        H(-10, -17),
        H(0, -20.4),
        H(10, -17),
        H(15.6, -6),
        H(16.6, 12),
        H(14, 20),
        H(0, 24),
        H(-14, 20),
        H(-16.6, 12),
      ],
      (x, y) => Math.max(1, toneOf(((x - hx + 3) / 20) * 0.95, Math.max(-0.4, Math.min(0.1, (y - hy) / 40)))),
      { edge: 'none' },
    );
    for (const [u, d] of [
      [-13, 1],
      [-10, -1],
      [-6.6, -1],
      [-3, 1],
      [0, -1],
      [4, -1],
      [7.4, 1],
      [10.4, -1],
      [14, -1],
    ])
      c.crease(id, d, [H(u * 0.15, -19), H(u * 0.75, -9), H(u, 4), H(u * 1.03, 24)]);
    for (let u = -11; u <= 7; u++) c.crease(id, 1, [H(u, -5 - (u % 3 ? 1 : 0)), H(u, -2 - (u % 2) * 2)]);
  } else {
    const face = c.poly(
      F_SKIN,
      [
        H(-14, -6),
        H(-14.4, 3),
        H(-13.2, 9.6),
        H(-9, 15.8),
        H(-3, 19.8),
        H(3.2, 20),
        H(9, 16),
        H(13.2, 9.6),
        H(14.6, 3),
        H(14.2, -6),
        H(9, -15),
        H(0, -17),
        H(-9, -15),
      ],
      (x, y) => {
        const u = x - hx,
          v = y - hy;
        return u > 12.2 - Math.max(0, v - 6) * 0.75 || v > 18 || (v > 14 && u > 6)
          ? 2
          : ((u + 5) / 8) ** 2 + ((v + 7) / 4) ** 2 < 1 || ((u + 8) / 4.4) ** 2 + ((v - 8) / 2.8) ** 2 < 1
            ? 4
            : 3;
      },
      { cast: [0, 3] },
      true,
    );
    // ortadan ayrık düz perdeler: şakağı örter, omuza dökülür
    const curtain = (p: Pt[], cx: number, d: number) => {
      const id = c.poly(
        F_HAIR,
        p,
        (x, y) =>
          Math.min(
            d ? 3 : 5,
            y < hy - 6 ? toneOf((x - hx + 2) / 21, (y - hy + 2) / 22) : strand(x, y, cx, 6),
          ),
        { cast: [d ? -1 : 1, 2] },
      );
      return id;
    };
    const L = curtain(
        [
          H(1, -20),
          H(-7, -19.4),
          H(-13.6, -14.4),
          H(-17, -4),
          H(-17.6, 10),
          H(-18.4 + sx * 0.3, 26),
          H(-19.6 + sx * 0.7, 42 + sy * 0.6),
          H(-19 + sx, 53 + sy),
          H(-11.4 + sx * 0.9, 54.4 + sy),
          H(-10.4 + sx * 0.6, 40 + sy * 0.6),
          H(-11 + sx * 0.3, 26),
          H(-12.2, 16),
          H(-13, 6),
          H(-12.4, -2),
          H(-9, -8.6),
          H(-3.4, -13.4),
          H(1, -16),
        ],
        hx - 15,
        0,
      ),
      R = curtain(
        [
          H(1, -20),
          H(8.4, -19),
          H(14, -13),
          H(16.6, -3),
          H(17, 10),
          H(17.8 + sx * 0.3, 26),
          H(18.6 + sx * 0.6, 40 + sy * 0.6),
          H(17.6 + sx * 0.8, 49 + sy),
          H(12.4 + sx * 0.8, 50 + sy),
          H(12.2 + sx * 0.5, 38 + sy * 0.6),
          H(12.4 + sx * 0.2, 26),
          H(13, 14),
          H(13.4, 5),
          H(12.6, -3),
          H(9, -10),
          H(4.4, -14),
          H(1, -16),
        ],
        hx + 14,
        1,
      );
    c.crease(L, 1, [H(-1, -18.4), H(-8, -15), H(-13.4, -7), H(-15.4, 4)]);
    c.crease(L, -1, [H(0, -17), H(-7, -12.6), H(-12.6, -4), H(-14.4, 8)]);
    c.crease(L, -1, [H(-14.4, 16), H(-14.8 + sx * 0.4, 30), H(-14.6 + sx, 52 + sy)]);
    c.crease(L, 1, [H(-16.6, 18), H(-17 + sx * 0.4, 30), H(-17.4 + sx, 50 + sy)]);
    c.crease(L, -1, [H(-18, 36), H(-18 + sx, 52 + sy)]);
    c.crease(R, -1, [H(3, -18), H(9.6, -13), H(14, -4), H(15, 8)]).crease(R, 1, [H(6, -18), H(12, -12)]);
    c.crease(R, -1, [H(15, 16), H(15.2 + sx * 0.4, 30), H(15 + sx * 0.8, 48 + sy)]);
    // göz, kaş, burun, ağız
    const [en, ef] = F_EYES[o.eyes ?? 'half'];
    c.stamp(X - 13, Q - 2, en, EYE_KEY).stamp(X + 3, Q - 2, ef, EYE_KEY);
    const [bn, bf] = o.brows ?? [
      [0, 0],
      [0, 0],
    ];
    for (const d of [0, 1]) {
      const col = d ? '#a8792a' : '#8a6220';
      c.line(
        col,
        [
          [X - 11 - (d ? 0 : 1), Q - 6 + bn[0] + d],
          [X - 3, Q - 6 + bn[1] + d],
        ],
        face,
      ).line(
        col,
        [
          [X + 4, Q - 6 + bf[1] + d],
          [X + 11 + (d ? 0 : 1), Q - 6 + bf[0] + d],
        ],
        face,
      );
    }
    c.line('#e2aa8a', [
      [X + 3, Q + 5],
      [X + 4, Q + 8],
    ])
      .line('#fff3e4', [
        [X + 1, Q + 6],
        [X + 1, Q + 8],
      ])
      .px('#9a6450', X, Q + 10)
      .px('#c68c70', X + 1, Q + 10)
      .px('#9a6450', X + 3, Q + 10)
      .px('#c68c70', X + 2, Q + 10);
    // çok hafif renk: yorgun değil, umursamaz
    for (const bx of [X - 11, X + 7])
      c.line(
        '#f5b89c',
        [
          [bx, Q + 9],
          [bx + 4, Q + 9],
        ],
        face,
      ).line(
        '#f5b89c',
        [
          [bx + 1, Q + 10],
          [bx + 5, Q + 10],
        ],
        face,
      );
    c.stamp(X - 3, Q + 13, F_MOUTH[o.mouth ?? 'flat'], MOUTH_KEY);
  }

  // kulaklık: kalın bant, iri köşeli yastıklar, mor ışık çubuğu
  c.limb(F_CAN, [
    [...H(-17, 0), 1.9],
    [...H(-17.4, -7), 2],
    [...H(-13.6, -16), 2.2],
    [...H(-6, -21.2), 2.4],
    [...H(1, -22.4), 2.5],
    [...H(8.6, -20.8), 2.4],
    [...H(14.8, -14.4), 2.1],
    [...H(17.8, -6), 1.9],
    [...H(17.8, 0), 1.8],
  ]);
  const can = (u: number, w: number, pad: number) => {
    const box = (a: number, b: number, h: number, ramp: typeof F_CAN, k: number) =>
      c.fill(ramp, [hx + a - 1, hy - 8, hx + b + 1, hy + 18], (x, y) => {
        const mx = hx + (a + b) / 2,
          nx = (x - mx) / ((b - a) / 2),
          ny = (y - hy - 5) / h;
        return nx ** 4 + ny ** 4 <= 1 ? Math.min(k, toneOf(nx * 0.8, ny * 0.86)) : 0;
      });
    box(u + pad, u + pad + 5, 8.4, F_PAD, 3);
    box(u, u + w, 9.6, F_CAN, 5);
  };
  can(13.6, 7.6, -2);
  can(-21.6, 9, 6);
  const led = Math.round(hx - 18.6),
    ly = Q + 1;
  c.box(o.lit ? VIO_HI : VIO, led, ly, 2, 9).box(o.lit ? '#ffffff' : VIO_HI, led, ly + 1, 1, o.lit ? 7 : 3);
  if (o.lit)
    c.box(VIO, led - 1, ly, 1, 9)
      .box(VIO, led + 2, ly, 1, 9)
      .box(VIO, X + 18, ly, 2, 9);

  if (view === 'over') {
    // boynun kenarı + çenenin önüne kalkan omuz
    c.poly(NECKY, [H(-5, 20.4), H(4, 20), H(12, 15), H(14, 26), H(-3, 31)], (x, y) =>
      toneOf((x - hx - 2) / 13, (y - hy - 20) / 16),
    );
    const id = c.poly(
      KNIT,
      [T(47, 76), T(54, 67), T(63, 62.4), T(72, 64), T(79, 70), T(82, 82), T(84, 117), T(46, 117), T(45, 92)],
      (x, y) => toneOf((x - T(60, y)[0]) / 30, (y - 88 - Y) / 34),
      { cast: [-1, -1], edge: 'shade' },
      true,
    );
    c.crease(id, -1, [T(70, 74), T(72, 88), T(71, 117)]).crease(id, -1, [T(76, 76), T(78, 117)]);
    c.crease(id, -1, [T(51, 78), T(50, 92), T(51, 117)]).crease(id, 1, [
      T(48.6, 80),
      T(47.6, 92),
      T(48.4, 117),
    ]);
  }
  if (o.cross) sleeve(o.far, 8);
  sleeve(o.near, 8);
  bigMug(c, A(o.mug.at), o.mug.a ?? 0);
  grip(c, A(o.mug.at), o.mug.a ?? 0);
  o.after?.(c);
  return c;
}

/** sağ kenarda mor kenar ışığı (persona rengi; Pınar'ın pembesiyle aynı dil) */
const rim = (c: HaleFrame): HaleFrame => ({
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
        [0xb4, 0x8c, 0xff].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});
/** Kadraj: çizim tuvalinden giriş karesi (Pınar'ınkiyle aynı köşe ve boy). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): HaleFrame => {
  const c = rim(haleBig(o));
  return {
    w: HALE_FIGURE_W,
    h: HALE_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(HALE_FIGURE_W * HALE_FIGURE_H * 4);
      for (let y = 0; y < HALE_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + HALE_FIGURE_W * 4), y * HALE_FIGURE_W * 4);
      }
      return d;
    },
  };
};

/** Kulaklıktan yayılan sessizlik halkaları (figürün arkasında); içeriden dışarı incelir. */
const hush = (c: Cel, o: Pt, rs: [number, number][]) =>
  c.light((x, y) => {
    const d = Math.hypot(x - o[0], y - o[1]);
    for (const [r, w] of rs) {
      const e = Math.abs(d - r) / w;
      if (e <= 1) return e < 0.36 ? VIO_HI : e < 0.72 ? VIO : VIO_LO;
    }
    return null;
  });
/** çizili hoparlör rozeti 21×19 (yazı yok) */
function badge(c: Cel, x: number, y: number) {
  c.poly(
    tones(VIO_LO, '#44248e', '#4f2ca4', '#5b34b8', '#7b4bd6', '#b48cff'),
    [
      [x + 2, y],
      [x + 20, y],
      [x + 22, y + 2],
      [x + 22, y + 17],
      [x + 20, y + 19],
      [x + 2, y + 19],
      [x, y + 17],
      [x, y + 2],
    ],
    (_, b) => (b < y + 1.6 ? 4 : b > y + 17 ? 1 : 3),
  );
  c.stamp(
    x + 4,
    y + 3,
    [
      '......W.......',
      '.....WW....RR.',
      '....WWW...RR..',
      'WWWWWWW..RR.W.',
      'WWWWWWW.RR..W.',
      'WWWWWWWRR.W..W',
      'WWWWWWRR..W..W',
      'WWWWWRR...W..W',
      'WWWWRRW.....W.',
      'WWWRRWW.....W.',
      '..RRWWW.......',
      '.RR..WW.......',
      'RR....W.......',
    ],
    KEY,
  );
}

/**
 * Kareler: 0 bekleyiş (bir kol öbür dirseğin altında, kupa omuz hizasında), 1 dinler (tırnağına bakar), 2 göz devirir,
 * 3 tek parmakla kulaklığa dokunur (gözü karşıda), 4 sessizlik (gözler kapalı, gülümser), 5 arkasını döner,
 * 6 omzunun üstünden lafını söyler.
 */
export const HALE_FIGURE_SEQ = { idle: 0, listen: 1, sign: [2, 3, 4, 5], say: 6 } as const;
const FIG_POSES: FigPose[] = [
  {
    head: [1, 0],
    lean: -1,
    eyes: 'half',
    mouth: 'flat',
    cross: true,
    near: { s: [29, 78], el: [21, 97], ha: [26, 74] },
    far: { s: [75, 78], el: [80, 93], ha: [36, 95] },
    mug: { at: [15, 70], a: -0.08 },
  },
  {
    head: [4, 2],
    lean: 2,
    eyes: 'down',
    mouth: 'flat',
    brows: [
      [0, 0],
      [-2, -2],
    ],
    hair: [0.6, 0],
    near: { s: [29, 79], el: [18, 102], ha: [25, 90] },
    far: { s: [75, 78], el: [103, 95], ha: [95, 77] },
    mug: { at: [15, 86], a: -0.2 },
    after: (c) => fan(c, [OX + 92, 71], -2.3, 0.15, -1.6),
  },
  {
    head: [-2, -2],
    lean: -3,
    eyes: 'roll',
    mouth: 'twist',
    brows: [
      [-2, -2],
      [-3, -3],
    ],
    hair: [1.4, 0.6],
    near: { s: [27, 78], el: [17, 101], ha: [25, 88] },
    far: { s: [72, 77], el: [84, 98], ha: [80, 118] },
    mug: { at: [15, 84], a: -0.12 },
  },
  {
    head: [1, 0],
    eyes: 'side',
    mouth: 'flat',
    lit: true,
    near: { s: [28, 78], el: [18, 101], ha: [25, 88] },
    far: { s: [75, 78], el: [100, 80], ha: [88, 57] },
    mug: { at: [15, 84], a: -0.1 },
    after: (c) => press(c, [OX + 85, 51], -2.95),
  },
  {
    head: [1, -1],
    eyes: 'rest',
    mouth: 'smile',
    lit: true,
    brows: [
      [-1, -1],
      [-1, -1],
    ],
    hair: [-4, -5],
    near: { s: [28, 78], el: [18, 101], ha: [25, 88] },
    far: { s: [75, 78], el: [100, 84], ha: [91, 60] },
    mug: { at: [15, 84], a: -0.1 },
    under: (c) =>
      hush(
        c,
        [OX + 53, 46],
        [
          [32, 2.6],
          [44, 2],
          [54, 1.4],
        ],
      ),
    after: (c) => {
      press(c, [OX + 89, 54], -2.4);
      badge(c, OX + 88, 12);
    },
  },
  {
    view: 'back',
    head: [-1, 1],
    near: { s: [27, 79], el: [17, 101], ha: [24, 88] },
    far: { s: [75, 78], el: [98, 82], ha: [97, 56] },
    mug: { at: [14, 84], a: -0.14 },
    after: (c) => fan(c, [OX + 97, 49], -1.2, 0.16, 5, false),
  },
  {
    view: 'over',
    head: [1, 1],
    eyes: 'side',
    mouth: 'talk',
    brows: [
      [0, 0],
      [-3, -2],
    ],
    near: { s: [27, 79], el: [17, 99], ha: [25, 82] },
    far: { s: [77, 84], el: [84, 108], ha: [80, 124] },
    mug: { at: [15, 78], a: -0.1 },
  },
];
export const HALE_FIGURE_FRAMES: Record<string, () => HaleFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`halef_${i}`, () => frame(o)]),
);
/** Baş merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur; 5. karede yüz değil ense. */
export const HALE_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
