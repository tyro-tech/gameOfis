import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * Demirbaş İbrahim v2 (Cenk 2026-12-22: "diğer ana karakterleri de böyle detaylandıralım"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: ~40, kısa koyu saç (şakakta kır), gözlük yok, tıraşlı; açık kahve ceket (önü açık), açık mavi gömlek, kot,
 * koyu spor ayakkabı, gri eski laptop + yeşil ışık. Laptopun kapağında demirbaş etiketi (soyut çizgi, yazı yok).
 *
 * Fikir: herkes silahını bütün gövdesiyle savurur; İbrahim'in bedeni kıpırdamaz, tek parmağı iner, olan çevreye olur.
 * Silah Legacy Kod yerde iz bırakır: tek tuşla laptoptan dökülen eski kod (okunmayan yeşil satırlar) zemine yayılır.
 * Vurulunca kendini değil laptopu korur; yığılınca oturduğu yerde alnı klavyeye düşer, ışık yanmaya devam eder.
 *
 * Yapı `art/pinar-art.ts` ile aynı: saha seti 64×60 (`ibo_idle_0`…), taban çizgisi y=46, çapa `IBO_ANCHOR`; büyük
 * figür 120×92 (`ibof_0..6`), rolleri `IBO_FIGURE_ROLES`.
 */

const HAIR = tones('#0e0b0a', '#1a1412', '#2a211d', '#3c302a', '#58483d', '#7d6a5a');
const JACKET = tones('#5b3d23', '#7f5a38', '#a2794e', '#c49c6c', '#dfbd8e', '#f4dcb4');
const SHIRT = tones('#5b80b8', '#83a8d8', '#a3c5ea', '#c6dff7', '#e6f2fe', '#ffffff');
const JEANS = tones('#141d33', '#23345a', '#35507f', '#4d6da3', '#7393c6', '#a5bfe4');
const JEANS_FAR = tones('#111829', '#1b2846', '#294066', '#3b5785', '#5674a6', '#7393c6');
const SHOE = tones('#101218', '#1c1f28', '#2c303c', '#434957', '#666e7f', '#99a2b2');
const SKIN = tones('#7d4636', '#ad6d50', '#d3966f', '#efbf97', '#fddcb8', '#fff0da');
const LAP = tones('#39404c', '#59616f', '#7f8796', '#a4acb9', '#c8ced8', '#eef1f5');
/** ekran camı: kapalı koyu → yanık */
const SCREEN = tones('#0b1613', '#0f1f1a', '#16302a', '#2b9c6c', '#5be0a3', '#c4ffe2');
const SOLE = '#e6e8ec',
  GREEN = '#5be0a3',
  MINT = '#c4ffe2',
  MOSS = '#2b9c6c',
  PINE = '#12392c';

/** harf → renk (baş haritaları) */
const KEY: Record<string, string> = {
  k: '#1a1412',
  n: '#2a211d',
  h: '#3c302a',
  H: '#58483d',
  s: '#7d6a5a',
  g: '#8d847c',
  G: '#6b625b',
  L: '#fddcb8',
  S: '#efbf97',
  d: '#d3966f',
  D: '#ad6d50',
  B: '#241a17',
  l: '#6e3f33',
  w: '#fffdf6',
  e: '#1c1210',
  i: '#5a3b28',
  m: '#8f4a40',
  t: '#ffffff',
  r: '#5a1c1c',
};

type Eyes = 'half' | 'blink' | 'open' | 'wince' | 'out';
/** Baş 13×13: kısa saç, yana taranmış ön; kulak ve şakakta kır. */
const HEAD = [
  '...hhHHHhh...',
  '.hhHssHHhhhn.',
  'hhHHHHhhhhhhn',
  'hhhHhhnnhLLhn',
  'hhhnnLLLLLLLn',
  'ghhnLLLLLLLSS',
  'gGnLLLLLLLLSS',
  'GnLLLLLLLLLSS',
  'dSdLLLLLLSLSd',
  '.dDLLLLLLSSSd',
  '..SSLLLLSSSS.',
  '..dSSSSSSSSd.',
  '...dSSSSSSd..',
];
/** köşe, çene altı ortasına göre */
const HEAD_AT: Pt = [-7, -12];
/** kaş, kapak, göz, ağız; köşe baş haritasında (3, 5) */
const EYES: Record<Eyes, string[]> = {
  half: ['.BBBB.BBB', '.........', '.llll.lll', '..wee..we', '.........', '.........', '...mmm...'],
  blink: ['.BBBB.BBB', '.........', '.........', '.llll.lll', '..dd...d.', '.........', '...mmm...'],
  open: ['.BBBB.BBB', '.........', '..wee..we', '..wee..we', '.........', '.........', '...rrm...'],
  wince: ['.........', '.BBBB.BBB', '.........', '..lll..ll', '.l....l..', '.........', '...mmmm..'],
  out: ['.BBBB.BBB', '.........', '.........', '.l..l.l.l', '..ll...l.', '.........', '....rr...'],
};
const EYES_AT: Pt = [3, 5];

interface Arm {
  el: Pt;
  ha: Pt;
}
type Lap =
  /** koltuk altında kapalı (varsayılan) */
  | { at: 'under' }
  /** iki kolla göğse basılı: vurulunca */
  | { at: 'hug' }
  /** uzak avuçta: `lid` 0 kapalı … 1 açık, `glow` ekran */
  | { at: 'palm'; lid: number; glow?: 0 | 1 | 2 };
export interface IboPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  /** ceket eteği savrulması */
  hem?: Pt;
  near?: Arm;
  far?: Arm;
  /** uzak el pantolon cebinde */
  pocket?: boolean;
  /** yakın elin işaret parmağı (yön) */
  point?: Pt;
  lap?: Lap;
  /** laptop ışığı: 1 yanık, 0 sönük (bekleyişte yavaş yanıp söner) */
  led?: 0 | 1;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const IBO_W = 64,
  IBO_H = 60,
  IBO_FOOT = 45;
/** Pınar'la aynı çapa: taban çizgisinin 2 px üstü */
export const IBO_ANCHOR = { x: 0.5, y: 44 / IBO_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -14.2,
  NECK = -24;

/** İki kemikli bacak: diz öne kırılır; düz kot, beyaz tabanlı spor ayakkabı. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = IBO_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 2.8,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 5.4 * 5.4 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  const ramp = far ? JEANS_FAR : JEANS;
  c.limb(ramp, [
    [hip[0], hip[1], 2.5],
    [kn[0], kn[1], 2.1],
    [ax, ay, 2],
  ]);
  shoe(c, fx, y);
}
function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.6) / 3.3,
      ny = (py - y + 0.2) / 3;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.8, ny * 0.85) : 0;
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

const stampAt = (c: Cel, rows: string[], x: number, y: number) =>
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
/** haritayı saat yönünde çevir: yüz aşağı (alnı klavyede) */
const cw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((_q, i) => m[m.length - 1 - i][r] ?? '.').join(''));
};

function arm(c: Cel, s: Pt, a: Arm, far: boolean, hand = true) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    u: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
    r = far ? 1.9 : 2.05;
  if (hand) {
    c.ball(SKIN, ha[0], ha[1], 1.6, 1.6);
    // gömlek manşeti
    c.limb(
      SHIRT,
      [
        [ha[0] - u[0] * 1.6, ha[1] - u[1] * 1.6, 1.5],
        [ha[0] - u[0] * 1.9, ha[1] - u[1] * 1.9, 1.5],
      ],
      { edge: 'none' },
    );
  }
  c.limb(
    JACKET,
    [
      [s[0], s[1], r],
      [el[0], el[1], r],
      [ha[0] - u[0] * 2.6, ha[1] - u[1] * 2.6, r],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

/** Kapalı laptop: gri dilim, kalın alt kenar. `at` orta, `a` açı. */
function slab(c: Cel, at: Pt, a: number, w = 13, h = 7.4) {
  const T = turn(at, a),
    B = back(at, a);
  c.poly(
    LAP,
    [T(-w / 2, -h / 2), T(w / 2, -h / 2), T(w / 2, h / 2), T(-w / 2, h / 2)],
    (x, y) => {
      const [u, v] = B(x, y);
      return v > h / 2 - 1.6 ? 2 : v < -h / 2 + 1.2 ? 5 : u + v < -2 ? 4 : 3;
    },
    { cast: [1, 1] },
  );
}
/** Açık laptop, avucun üstünde: klavye bize yatık, ekran sola ve bize bakar. */
function openLap(c: Cel, [x, y]: Pt, lid: number, glow: 0 | 1 | 2) {
  c.poly(
    LAP,
    [
      [x - 7, y - 1.6],
      [x + 1.6, y + 0.4],
      [x + 8, y - 1.6],
      [x - 1.4, y - 4],
    ],
    (px, py) => (py > y - 1.8 + (px - x) * 0.1 ? 2 : 4),
  );
  c.line('#59616f', [
    [x - 4, y - 2],
    [x + 2, y - 1],
  ]);
  if (lid <= 0) return;
  const tx = 1.6 * lid - (1 - lid) * 8,
    ty = -11 * lid - (1 - lid) * 3,
    B: Pt = [x + 1.6, y + 0.4],
    C: Pt = [x + 8.4, y - 1.6];
  // (u, v): menteşe boyunca, yukarı
  const S = (u: number, v: number): Pt => [
    B[0] + (C[0] - B[0]) * u + tx * v,
    B[1] + (C[1] - B[1]) * u + ty * v,
  ];
  c.poly(LAP, [S(0, 0), S(1, 0), S(1, 1), S(0, 1)], () => 4);
  const id = c.poly(
    SCREEN,
    [S(0.16, 0.12), S(0.88, 0.12), S(0.88, 0.92), S(0.16, 0.92)],
    () => (glow === 2 ? 4 : 2),
    {
      edge: 'none',
    },
  );
  // üç kısa düz satır: harfe benzemesin diye arası açık, hep soldan
  if (glow)
    for (let r = 0; r < 3; r++) {
      const [px, py] = S(0.24, 0.74 - r * 0.25).map(Math.round);
      c.line(
        glow === 2 ? '#ffffff' : r === 1 ? MOSS : GREEN,
        [
          [px, py],
          [px + pick(r, 3, 1, 2), py],
        ],
        id,
      );
    }
}

/** Uydurma satır deseni: `row` satırında `q` konumu dolu mu, ne parlaklıkta (okunur harf yok) */
const HASH = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
function dash(row: number, q: number, unit = 1): number {
  // girinti + 2–7 birim parçalar, aralarında 1 birim boşluk
  let p = -300 - Math.floor(HASH(row) * 5);
  for (let k = 0; k < 260; k++) {
    const n = (2 + Math.floor(HASH(row * 17 + k) * 5)) * unit;
    if (q < p + n) return q >= p ? 1 + Math.floor(HASH(row * 31 + k * 3) * 3) : 0;
    // kısa boşluk, arada satır sonu (uzun boşluk)
    p += n + unit * (HASH(row * 13 + k * 7) < 0.4 ? 4 : 1);
  }
  return 0;
}
const CODE = [GREEN, GREEN, MOSS, MINT];

/** Zemine yayılan eski kod: basık elips içinde satırlar, `off` akış. En çok 18 px: silahın 1. seviye alanı (wd.json r 18–28),
 * çizim gerçek alandan geniş görünmez. */
function spill(c: Cel, cx: number, rx: number, off: number, fade = false) {
  const cy = 48,
    ry = Math.min(7.4, rx * 0.34);
  c.light((x, y) => {
    const u = (x - cx) / rx,
      v = (y - cy) / ry,
      q = u * u + v * v,
      row = Math.floor((y - 40) / 2);
    if (q > 1) return null;
    if (Math.floor(y - 40) % 2) return q < 0.72 && !fade ? PINE : null;
    const n = dash(row, Math.floor(x) + off);
    if (!n) return q < 0.72 && !fade ? PINE : null;
    if (fade && HASH(Math.floor(x / 2) * 7 + row) < 0.45) return null;
    return q > 0.72 ? MOSS : CODE[n];
  });
}
/** Laptoptan yere dökülen kod perdesi. */
function pour(c: Cel, x0: number, x1: number, y0: number, y1: number, off: number) {
  c.light((x, y) => {
    const v = (y - y0) / (y1 - y0);
    if (v < 0 || v > 1) return null;
    const bend = Math.sin(v * 2.2) * 2.4,
      a = x0 + bend - v * 1.6,
      b = x1 + bend + v * 3;
    if (x < a || x > b) return null;
    const row = Math.floor((y + off) / 2);
    if (Math.floor(y + off) % 2) return PINE;
    return dash(row, Math.floor(x)) ? (x < a + 2 ? MINT : GREEN) : PINE;
  });
}
/** kopup uçan satır parçası (dış çizgili) */
const chip = (c: Cel, x: number, y: number, w: number, col = GREEN) => c.box(col, x, y, w, 1).px(MINT, x, y);

export function iboFigure(o: IboPose): Cel {
  const c = new Cel(IBO_W, IBO_H),
    X = CX + (o.x ?? 0),
    Y = IBO_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 10, Y + y],
    lap = o.lap ?? { at: 'under' };
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0));
  leg(c, true, T(2, HIP), o.feet[1]);
  leg(c, false, T(-1.6, HIP), o.feet[0]);
  const fs = T(4, NECK + 3),
    ns = T(-4.4, NECK + 3.2);
  const far = o.far ?? { el: [2.6, 4.2], ha: [0.6, 8.8] };
  const fh = arm(c, fs, far, true, !(o.pocket ?? !o.far));
  // gövde: açık mavi gömlek, üstünde önü açık ceket (iki kanat)
  const [hx, hy] = o.hem ?? [0, 0],
    HEM = HIP + 1;
  c.poly(SHIRT, [T(-2.4, NECK), T(3.4, NECK), T(3.4, HEM - 0.6), T(-2.2, HEM - 0.6)], (x, y) =>
    toneOf((x - T(0.6, 0)[0]) / 5, (y - Y - HEM + 8) / 18),
  );
  const light = (x: number, y: number) => toneOf((x - X + 0.4) / 9, (y - Y + 19) / 17);
  const L = c.poly(
      JACKET,
      [
        T(-1.6, NECK),
        T(-4, NECK + 0.5),
        T(-5.5, NECK + 2.4),
        T(-5.4 + hx * 0.4, NECK + 6),
        T(-5.6 + hx, HEM + 0.4 + hy),
        T(-3 + hx * 0.7, HEM + 0.7 + hy * 0.6),
        T(-1.6 + hx * 0.3, HEM + 0.2),
        T(-1, NECK + 6.4),
        T(-0.6, NECK + 2.4),
      ],
      light,
      { cast: [1, 0] },
    ),
    R = c.poly(
      JACKET,
      [
        T(2.8, NECK),
        T(4.6, NECK + 0.5),
        T(5.4, NECK + 2.4),
        T(5.2, NECK + 6),
        T(5.6 + hx * 0.5, HEM + 0.2 + hy * 0.6),
        T(3.4 + hx * 0.3, HEM + 0.3),
        T(3, NECK + 6.4),
        T(2.8, NECK + 2.4),
      ],
      light,
    );
  // revers + cep
  c.crease(L, 1, [T(-2.4, NECK + 0.6), T(-2, NECK + 5)]).crease(L, -1, [
    T(-3.2, NECK + 1.4),
    T(-2.6, NECK + 5.4),
  ]);
  c.crease(R, -1, [T(4.2, NECK + 1), T(3.8, NECK + 5)]);
  c.line('#7f5a38', [T(3.6, HEM - 3), T(5, HEM - 3)], R);
  // düğme sırası
  for (const y of [4, 6.4, 8.8]) c.px('#83a8d8', ...T(1, NECK + y));
  // boyun, yaka
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [T(0.6, NECK)[0], T(0, NECK + 0.8)[1], 1.9],
  ]);
  const yk = T(0.6, NECK + 1.4);
  c.line('#ffffff', [
    [yk[0] - 2.4, yk[1] - 0.6],
    [yk[0] - 1, yk[1] + 0.8],
  ]).line('#e6f2fe', [
    [yk[0] + 2, yk[1] - 0.6],
    [yk[0] + 1, yk[1] + 0.8],
  ]);
  const X0 = Math.round(hd[0]) + HEAD_AT[0],
    Y0 = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, X0, Y0);
  stampAt(c, EYES[o.eyes ?? 'half'], X0 + EYES_AT[0], Y0 + EYES_AT[1]);

  if (lap.at === 'palm') {
    // kapalıyken geniş yüzü bize dönük tutulur: ince yandan görünüş küçük boyda başka şeye benziyor
    if (lap.lid) openLap(c, [fh[0] + 2.2, fh[1] - 1], lap.lid, lap.glow ?? 0);
    else {
      const at: Pt = [fh[0] + 1.6, fh[1] - 3.6];
      slab(c, at, -0.3, 12, 8.4);
      label(c, at, -0.3);
    }
    // avuç klavyenin altında, başparmak önde
    c.box(KEY.S, Math.round(fh[0]) - 1, Math.round(fh[1]), 3, 1).px(
      KEY.d,
      Math.round(fh[0]) + 1,
      Math.round(fh[1]) + 1,
    );
  }
  const near = o.near ?? { el: [-2.2, 5], ha: [0.6, 9.4] };
  if (lap.at === 'under') {
    const at: Pt = [ns[0] - 2.4 + near.ha[0] * 0.4, ns[1] + near.ha[1] - 3.2];
    slab(c, at, -0.12);
    label(c, at, -0.12, o.led ?? 1);
  } else if (lap.at === 'hug') {
    const at = T(1.8, NECK + 6.4);
    slab(c, at, -0.14, 13, 10);
    label(c, [at[0] + 9, at[1] - 3], -0.14);
    arm(c, [fs[0] + 0.6, fs[1]], { el: [1.6, 4.6], ha: [-3.4, 7.4] }, false);
  }
  const nh = arm(c, ns, near, false);
  if (o.point) {
    const [px, py] = o.point;
    for (let k = 1; k <= 3; k++) c.px(k === 3 ? KEY.L : KEY.S, nh[0] - 0.5 + px * k, nh[1] - 0.5 + py * k);
  }
  o.after?.(c);
  return c;
}
/** kapaktaki yeşil ışık */
function label(c: Cel, at: Pt, a: number, on = 1) {
  const T = turn(at, a),
    p = T(-5, 0.6);
  c.px(on ? GREEN : MOSS, ...p).px(on ? MINT : PINE, p[0] + 1, p[1]);
}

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

// ---------- pozlar ----------
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];
const STAND: [Pt, Pt] = [
  [-3, 0],
  [3, 0],
];

/** Bekleyiş: laptop koltuk altında, el cepte; kımıldayan yalnız göz kapağı ve nefes. */
function idleF(i: number) {
  return iboFigure({
    feet: STAND,
    y: pick(i, 0, 0, 1, 1),
    head: pick<Pt>(i, [0, 0], [0, 0], [0, 0], [0, -1]),
    eyes: pick<Eyes>(i, 'half', 'half', 'blink', 'half'),
    led: pick<0 | 1>(i, 1, 1, 0, 1),
    hem: pick<Pt>(i, [0, 0], [0, 0.2], [-0.3, -0.4], [-0.2, 0]),
  });
}

/** Yürüyüş: acelesi yok; gövde dik, el cepte, adım topuktan. Ceket eteği bir kare geriden gelir. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.4, 0], [1.6, 0], [-1.8, 0], [-4.6, 0.8], [-1.8, 2.8], [2.8, 2]),
    y = (j: number) => pick(j, 1, 0, 0),
    lag = y(i + 5) - y(i);
  return iboFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 0.4,
    hem: [pick(i, -1.4, -0.8, -0.2, -1, -1.4, -0.4), lag * 0.5],
    near: { el: [-2.4, 5], ha: [0.4 + pick(i, -0.4, 0, 0.4, 0.4, 0, -0.4), 9.4 + lag * 0.4] },
    eyes: 'half',
  });
}

/** Tek tuş: yaka düzelir, kapak açılır, parmak kalkar, iner; kod laptoptan dökülüp zemine yayılır. Yüz hiç değişmez. */
function attackF(i: number) {
  const tray: Arm = { el: [2, 4.6], ha: [6.6, 4.4] };
  const P: IboPose[] = [
    {
      // yaka: yakın el revere, laptop uzak avuca geçti
      feet: STAND,
      y: 1,
      near: { el: [-3.4, 2.6], ha: [3, -0.4] },
      far: tray,
      lap: { at: 'palm', lid: 0 },
      eyes: 'blink',
    },
    {
      feet: STAND,
      head: [0, -1],
      hem: [-0.8, -0.6],
      near: { el: [-3.8, 1.8], ha: [3.2, -1.4] },
      far: tray,
      lap: { at: 'palm', lid: 0.72 },
      eyes: 'blink',
    },
    {
      // parmak havada
      feet: STAND,
      y: -1,
      near: { el: [3.6, 3.6], ha: [14, -3] },
      point: [0.3, -1],
      far: tray,
      lap: { at: 'palm', lid: 1, glow: 1 },
    },
    {
      // tuş
      feet: STAND,
      y: 1,
      hem: [-2.4, -1.4],
      near: { el: [3, 4.4], ha: [9.4, 1.6] },
      point: [0.5, 1],
      far: tray,
      lap: { at: 'palm', lid: 1, glow: 2 },
      under: (c) => {
        burst(c, 49.5, 21.5);
        pour(c, 41, 47, 30, 48, 0);
        spill(c, 42, 13, 0);
      },
      after: (c) => {
        chip(c, 56, 14, 4);
        chip(c, 57, 27, 3, MOSS);
      },
    },
    {
      feet: STAND,
      y: 1,
      hem: [-3, -2],
      near: { el: [3, 4.4], ha: [9.4, 2] },
      point: [0.5, 1],
      far: tray,
      lap: { at: 'palm', lid: 1, glow: 2 },
      under: (c) => {
        pour(c, 41, 48, 30, 50, 3);
        spill(c, 33, 18, 4);
      },
      after: (c) => {
        chip(c, 58, 19, 3);
        chip(c, 8, 42, 4);
        chip(c, 14, 38, 3, MOSS);
        chip(c, 55, 41, 5);
      },
    },
    {
      // kapağı parmak ucuyla kapatır
      feet: STAND,
      hem: [-0.6, -0.4],
      near: { el: [2.6, 3.8], ha: [9, 0.6] },
      far: tray,
      lap: { at: 'palm', lid: 0.66 },
      eyes: 'blink',
      under: (c) => spill(c, 33, 18, 9, true),
    },
    { feet: STAND, y: 1, eyes: 'half', hem: [0.6, 0.2] },
  ];
  return iboFigure(P[i]);
}
/** ekran parlaması: camın çevresinde ışık çerçevesi + kopuk ışın çizgileri */
function burst(c: Cel, x0: number, y0: number) {
  c.light((x, y) => {
    const dx = Math.abs(x - x0),
      dy = Math.abs(y - y0);
    return dx < 5.4 && dy < 7.6 && dx + dy < 11.5
      ? MINT
      : dx < 6.6 && dy < 8.8 && dx + dy < 13.4
        ? GREEN
        : null;
  });
  for (const [u, v] of [
    [0, -1],
    [0.7, -0.75],
    [1, 0],
    [0.7, 0.75],
    [-0.7, -0.75],
  ] as Pt[]) {
    const p = (k: number): Pt => [x0 + u * (k - 2), y0 + v * k];
    c.light((x, y) => {
      for (let k = 12.5; k <= 16; k += 0.25)
        if (Math.floor(x) === Math.floor(p(k)[0]) && Math.floor(y) === Math.floor(p(k)[1])) return MINT;
      return null;
    });
  }
}

export interface IboFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): IboFrame => ({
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

/** Vurulma: kendini değil laptopu korur; iki kol kapağın üstünde. */
function hitF(i: number): IboFrame {
  const hug = (k: number) =>
    iboFigure({
      feet: [
        [-3 - k * 0.6, 0],
        [3 + k * 0.3, k > 2 ? 1 : 0],
      ],
      x: -k * 0.5,
      y: k > 1 ? 1 : 0,
      lean: -k * 0.8,
      eyes: k > 1 ? 'wince' : 'half',
      hem: [k * 0.5, -k * 0.3],
      near: { el: [-1.4, 4.6], ha: [6.4, 5.4] },
      lap: { at: 'hug' },
    });
  if (i === 0) return flash(hug(3));
  return hug(i === 1 ? 3 : 1);
}

/** Oturmuş: bacaklar önde, laptop kucakta açık; `nod` alnın klavyeye inişi (0 dik, 1 düşüyor, 2 alın klavyede). */
function seated(o: {
  lift?: number;
  nod: 0 | 1 | 2;
  eyes: Eyes;
  knee?: number;
  lap?: 0 | 1 | 2;
  under?: (c: Cel) => void;
}) {
  const c = new Cel(IBO_W, IBO_H),
    G = IBO_FOOT + 1,
    y = G - (o.lift ?? 0),
    k = o.knee ?? 0;
  o.under?.(c);
  const foot = (x: number, yy: number) => {
    const id = c.fill(SHOE, [x - 3, yy - 6, x + 3, yy + 2], (px, py) => {
      const nx = (px - x) / 2.7,
        ny = (py - yy + 2) / 3.8;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
    c.line(
      SOLE,
      [
        [x + 2, yy - 5],
        [x + 2, yy + 1],
      ],
      id,
    );
  };
  // uzak bacak düz, yakın bacak hafif kırık
  c.limb(JEANS_FAR, [
    [26, y - 4, 2.6],
    [37, G - 5 - k, 2.3],
    [46, G - 3.4, 2],
  ]);
  foot(49.4, G - 2.4);
  c.limb(JEANS, [
    [24.6, y - 3, 2.8],
    [34, G - 4.6 - k * 1.4, 2.4],
    [42, G - 2.6, 2.1],
  ]);
  foot(45.4, G - 1.6);
  const b = o.nod,
    nx = pick(b, 24, 25.6, 28),
    ny = y - pick(b, 14.4, 14, 12.6);
  // gövde öne kapanır
  c.poly(
    SHIRT,
    [
      [nx, ny],
      [nx + 4, ny + 1],
      [29, y - 3],
      [24, y - 3],
    ],
    () => 3,
  );
  const id = c.poly(
    JACKET,
    [
      [nx + 1.6, ny - 0.4],
      [nx - 3.4, ny + 0.6],
      [nx - 4.6, ny + 4],
      [20.4, y - 5],
      [19.6, y - 0.4],
      [27, y - 0.4],
      [27, y - 6],
      [nx + 2.6, ny + 4],
    ],
    (px, py) => toneOf((px - 25) / 8, (py - y + 8) / 12),
  );
  c.crease(id, -1, [
    [nx + 0.6, ny + 1],
    [25, y - 4],
  ]);
  const L: Pt = [36.6, G - 7.4 - k * 0.5];
  openLap(c, L, 1, o.lap ?? 1);
  const s: Pt = [nx - 2, ny + 3.2];
  if (b === 2) {
    c.limb(SKIN, [
      [nx + 1, ny + 0.6, 2.2],
      [nx + 3, ny + 1, 2.2],
    ]);
    // alın klavyede: baş saat yönünde yatar
    stampAt(c, cw(HEAD), nx + 1, ny - 4);
    stampAt(c, cw(EYES.blink.map((q) => q.padEnd(9, '.'))), nx + 1 + (13 - 5 - 7), ny - 4 + 3);
    arm(c, s, { el: [-0.6, 5], ha: [5, 7.4] }, false);
  } else {
    c.limb(SKIN, [
      [nx + 1.4, ny - 1, 1.9],
      [nx + 1, ny + 0.6, 1.9],
    ]);
    const hx = Math.round(nx + 1.6 + b * 2) + HEAD_AT[0],
      hy = Math.round(ny + b * 2) + HEAD_AT[1];
    stampAt(c, HEAD, hx, hy);
    stampAt(c, EYES[o.eyes], hx + EYES_AT[0], hy + EYES_AT[1]);
    arm(c, s, { el: [0.6, 5.2], ha: [8, 5.6] }, false);
  }
  return c;
}

/** Yığılma: laptopa sarılır, dizler çözülür, oturur kalır; laptop kucağında açılır, alnı klavyeye düşer, ekran yanık. */
function deathF(i: number): IboFrame {
  if (i === 0)
    return iboFigure({
      feet: STAND,
      x: -1,
      lean: -2,
      eyes: 'open',
      hem: [1, -0.6],
      near: { el: [-1.4, 4.6], ha: [6.4, 5.4] },
      lap: { at: 'hug' },
    });
  if (i === 1)
    return iboFigure({
      feet: [
        [-2, 0],
        [4.4, 1],
      ],
      x: -2,
      y: 4,
      lean: -3,
      eyes: 'open',
      hem: [1.4, -1.4],
      near: { el: [-1.4, 4.6], ha: [6.4, 5.4] },
      lap: { at: 'hug' },
    });
  if (i === 2)
    return iboFigure({
      feet: [
        [3, 0],
        [8, 1.6],
      ],
      x: -4,
      y: 8,
      lean: -3.4,
      eyes: 'wince',
      hem: [1.4, -3],
      near: { el: [-1.4, 4.6], ha: [6.4, 5.4] },
      lap: { at: 'hug' },
    });
  if (i === 3) return seated({ lift: 1, nod: 0, eyes: 'wince', knee: 5, lap: 0 });
  if (i === 4) return seated({ nod: 0, eyes: 'out', knee: 2, lap: 1 });
  if (i === 5) return seated({ nod: 1, eyes: 'blink', knee: 1, lap: 1 });
  return seated({ nod: 2, eyes: 'blink', knee: 0, lap: 2, under: (c) => spill(c, 44, 13, 2) });
}

export const IBO_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => IboFrame }
> = {
  ibo_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  ibo_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  ibo_attack: { n: 7, fps: 16, repeat: 0, f: attackF },
  ibo_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  ibo_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const IBO_FRAMES: Record<string, () => IboFrame> = Object.fromEntries(
  Object.entries(IBO_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#84503f', '#b0745a', '#d29a79', '#ecc09c', '#fbdcbe', '#fff0dc');
const F_HAND = tones('#a86d54', '#c08466', '#d9a282', '#efc4a0', '#fbdcbe', '#fff0dc');
const F_LAP = tones('#39404c', '#565e6c', '#7f8796', '#a4acb9', '#c8ced8', '#eef1f5');
const F_KEYS = tones('#1c2028', '#2b303b', '#39404c', '#4a5260', '#59616f', '#7f8796');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar'la aynı) */
const DRAW_W = 164,
  DRAW_H = 116;
export const IBO_FIGURE_W = 120,
  IBO_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#2a1a16',
  c: '#b0745a',
  v: '#dfae8b',
  w: '#fffaf0',
  W: '#d8ccca',
  E: '#17100d',
  I: '#3f2a1c',
  i: '#6b4a30',
  g: '#ffffff',
  u: '#c78d6e',
  x: '#c78d6e',
};
type FEyes = 'half' | 'side' | 'closed' | 'down';
/** [yakın göz 13 px, uzak göz 11 px]: ağır kapak, küçük göz, altında uykusuzluk çizgisi */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  half: [
    [
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.lllllllllll.',
      '..WwEEEEEww..',
      '..wwEgEIIww..',
      '...wEEIiIw...',
      '....uuuuu....',
      '.............',
      '...xxxxxx....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '..WEEEEEw..',
      '..wEgEIIw..',
      '..wEEIiI...',
      '...uuuuu...',
      '...........',
      '...xxxxx...',
    ],
  ],
  side: [
    [
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.lllllllllll.',
      '..WwwwEEEEE..',
      '..wwwwEgEII..',
      '...wwwEEIi...',
      '....uuuuu....',
      '.............',
      '...xxxxxx....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '..WwwEEEEE.',
      '..wwwEgEII.',
      '...wwEEIi..',
      '...uuuuu...',
      '...........',
      '...xxxxx...',
    ],
  ],
  closed: [
    [
      '.............',
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.lllllllllll.',
      '....uuuuu....',
      '.............',
      '...xxxxxx....',
    ],
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '...uuuuu...',
      '...........',
      '...xxxxx...',
    ],
  ],
  down: [
    [
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.lllllllllll.',
      '..wwwEEEEEw..',
      '...wwEEIiI...',
      '....uuuuu....',
      '.............',
      '...xxxxxx....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.lllllllll.',
      '..wwEEEEE..',
      '...wEEIiI..',
      '...uuuuu...',
      '...........',
      '...xxxxx...',
    ],
  ],
};
type FMouth = 'flat' | 'purse' | 'corner' | 'talk' | 'talk2';
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['...........', '.ddddddddd.', '...........', '...uuuuu...'],
  purse: ['...........', '...dddddddd', '..........u', '....uuuuu..'],
  corner: ['..........d', '.ddddddddd.', '...........', '...uuuuu...'],
  talk: ['.ddddddddd.', '.dwwwwwwwd.', '.dmmtttmmd.', '..ddddddd..', '...uuuuu...'],
  talk2: ['...........', '..ddddddd..', '..dmmmmmd..', '...ddddd...', '...uuuuu...'],
};
const MOUTH_KEY = { d: '#8a4a40', u: '#d29a79', w: '#fffaf0', m: '#5a1c1c', t: '#c9685f' };

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
interface FigPose {
  /** baş (52, 40)'a göre; gövde omuzdan kayar */
  head?: Pt;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: [dış, iç] yükseklik (yakın, uzak) */
  brows?: [Pt, Pt];
  /** ceket yakası savrulması (rüzgâr) */
  wind?: number;
  near: FigArm;
  far: FigArm;
  nearHand: 'over' | 'tap' | 'lapel' | 'raise' | 'press' | 'none';
  farHand: 'over' | 'tray' | 'open';
  /** kapalı kapak: orta, açı · açık: avuçtaki orta, ekran ışığı */
  lap: { at: Pt; a?: number; open?: 0 | 1 | 2 | 3 };
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    a = (q: FigArm): FigArm => ({ s: m(q.s), el: m(q.el), ha: m(q.ha) });
  return { ...o, near: a(o.near), far: a(o.far), lap: { ...o.lap, at: m(o.lap.at) } };
};

/** Kapalı laptop, kapağı bize dönük: aşınmış köşe, demirbaş etiketi (soyut çizgi kodu), köşede ışık. */
function bigLid(c: Cel, at: Pt, a: number, tag: boolean) {
  const T = turn(at, a),
    B = back(at, a),
    W = 23,
    H = 15.5;
  c.poly(
    F_LAP,
    [
      T(-W + 2, -H),
      T(W - 2, -H),
      T(W, -H + 2),
      T(W, H - 2),
      T(W - 2, H),
      T(-W + 2, H),
      T(-W, H - 2),
      T(-W, -H + 2),
    ],
    (x, y) => {
      const [u, v] = B(x, y);
      if (v > H - 3.4) return v > H - 2.2 ? 1 : 2;
      if (v < -H + 1.6 || u < -W + 1.6) return 5;
      const q = u + v * 1.5;
      return q > -13 && q < -8 ? 5 : q < 4 ? 4 : 3;
    },
    { cast: [1, 3] },
  );
  // etiket: beyaz kâğıt, dikey çizgiler; bir köşesi kalkmış
  if (tag) {
    const id = c.poly(
      tones('#7f8796', '#a9adc4', '#d3d6e4', '#f7f5f1', '#ffffff', '#ffffff'),
      [T(-9, -11), T(4, -11), T(5.4, -9.6), T(5.4, -2), T(-9, -2)],
      (x, y) => (B(x, y)[1] > -3.2 ? 3 : 4),
    );
    for (const [u, w] of [
      [-7, 2],
      [-4, 1],
      [-2, 1],
      [0, 2],
      [3, 1],
    ])
      for (let k = 0; k < w; k++) {
        const [px, py] = T(u + k, -9).map(Math.round);
        c.line(
          '#2b303b',
          [
            [px, py],
            [px, py + 4],
          ],
          id,
        );
      }
  }
  // çizik ve ışık
  c.line('#7f8796', [T(8, 2), T(13, -1)]).line('#7f8796', [T(10, 4), T(13, 2)]);
  const g = T(W - 5, H - 6);
  c.box(GREEN, Math.round(g[0]), Math.round(g[1]), 3, 2).px(MINT, g[0], g[1]);
}

/** Açık laptop avuçta: klavye yatık, ekran sola ve bize; `glow` 1 bekliyor, 2 tuş yandı, 3 tam parlak. */
function bigOpen(c: Cel, [x, y]: Pt, glow: number) {
  const P = (u: number, v: number): Pt => [x + u, y + v],
    A = P(-20, 0),
    B = P(1, 6),
    C = P(20, -3),
    D = P(-3, -8);
  // gövde kalınlığı + klavye yüzü
  c.poly(F_LAP, [A, B, C, P(20, 0.4), P(1, 9.6), P(-20, 3.4)], () => 2);
  c.poly(F_LAP, [A, B, C, D], () => 4, { edge: 'shade' });
  const K = (u: number, v: number): Pt => [
    A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v,
    A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v,
  ];
  const keys = c.poly(F_KEYS, [K(0.14, 0.3), K(0.92, 0.3), K(0.92, 0.94), K(0.14, 0.94)], () => 3, {
    edge: 'none',
  });
  for (const v of [0.46, 0.62, 0.78]) c.line('#59616f', [K(0.2, v), K(0.88, v)], keys);
  if (glow > 1) {
    const q = K(0.4, 0.56);
    c.box(MINT, Math.round(q[0]) - 1, Math.round(q[1]) - 1, 4, 2);
  }
  // kapak
  const tx = 5,
    ty = -30,
    S = (u: number, v: number): Pt => [B[0] + (C[0] - B[0]) * u + tx * v, B[1] + (C[1] - B[1]) * u + ty * v];
  c.poly(F_LAP, [S(0, 0), S(1, 0), S(1.09, 0.02), S(1.09, 1.02), S(1, 1), S(0, 1)], (px) =>
    px > S(1, 0)[0] + 3 ? 2 : 4,
  );
  const id = c.poly(
    SCREEN,
    [S(0.1, 0.1), S(0.92, 0.1), S(0.92, 0.93), S(0.1, 0.93)],
    () => (glow > 2 ? 4 : glow > 1 ? 3 : 2),
    {
      edge: 'none',
    },
  );
  for (let r = 0; r < 9; r++) {
    const v = 0.86 - r * 0.082,
      u0 = 0.16 + (r % 4 === 1 ? 0.12 : r % 4 === 2 ? 0.22 : 0),
      u1 = Math.min(0.86, u0 + 0.22 + HASH(r + 3) * 0.46);
    if (glow < 2 && r > 5) break;
    c.line(glow > 2 ? '#ffffff' : r === 2 ? MINT : r % 3 ? GREEN : MOSS, [S(u0, v), S(u1, v)], id);
  }
}

/** Boğumlu kısa parmaklı yumruk; `a` dönüş. Parmaklar yerel +x'e sarılır. */
function fist(c: Cel, at: Pt, a: number) {
  const T = turn(at, a);
  c.limb(F_SKIN, [
    [...T(-2, 1), 5],
    [...T(1.4, 0.6), 5],
  ]);
  for (const v of [4.2, 1.4, -1.4, -4])
    c.limb(F_HAND, [
      [...T(-1.4, v), 1.9],
      [...T(4.6, v * 0.94), 1.8],
    ]);
  return T;
}
/** Kenarı saran dört parmak: `at` kenar üstünde orta, parmak yönü `a`. */
function wrap(c: Cel, at: Pt, a: number, wrist: Pt, lift = 0) {
  const T = turn(at, a);
  c.limb(F_SKIN, [
    [...wrist, 4],
    [...T(-5, 0), 4.8],
  ]);
  [-4.6, -1.5, 1.6, 4.6].forEach((v, k) => {
    const up = k === 0 ? lift : 0;
    c.limb(F_HAND, [
      [...T(-4.4, v), 2],
      [...T(1, v - up * 0.6), 1.9],
      [...T(6 - Math.abs(v) * 0.3 - up * 0.3, v - up), 1.7],
    ]);
    c.px('#fff0da', ...T(5.4 - Math.abs(v) * 0.3 - up * 0.3, v - up - 0.4));
  });
}

function iboBig(pose: FigPose): Cel {
  const o = slide(pose),
    c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    wd = o.wind ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  o.under?.(c);
  /** ceket kolu: omuz, dirsek, bilek + gömlek manşeti; dirsekte kıvrım */
  const sleeve = (A: FigArm, r: number, end = 6) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      u: Pt = [(A.ha[0] - A.el[0]) / d, (A.ha[1] - A.el[1]) / d],
      w: Pt = [A.ha[0] - u[0] * end, A.ha[1] - u[1] * end];
    c.limb(F_SKIN, [
      [...w, 4],
      [...A.ha, 4],
    ]);
    c.limb(
      SHIRT,
      [
        [w[0] - u[0] * 2, w[1] - u[1] * 2, r * 0.72],
        [w[0] + u[0] * 0.4, w[1] + u[1] * 0.4, r * 0.7],
      ],
      { edge: 'shade' },
    );
    const id = c.limb(
      JACKET,
      [
        [...A.s, r],
        [...A.el, r * 0.96],
        [w[0] - u[0] * 3.4, w[1] - u[1] * 3.4, r * 0.84],
      ],
      { cast: [1, 2] },
    );
    const nx = -u[1],
      ny = u[0];
    for (const [k, q0, q1, t] of [
      [2, -0.8, 0.3, -1],
      [5, -0.3, 0.8, -1],
      [3.4, -0.7, 0.1, 1],
    ])
      c.crease(id, t, [
        [A.el[0] + u[0] * k + nx * r * q0, A.el[1] + u[1] * k + ny * r * q0],
        [A.el[0] + u[0] * (k + 2) + nx * r * q1, A.el[1] + u[1] * (k + 2) + ny * r * q1],
      ]);
    // kol ağzı dikişi
    c.crease(id, -1, [
      [w[0] - u[0] * 3 + nx * r, w[1] - u[1] * 3 + ny * r],
      [w[0] - u[0] * 3 - nx * r, w[1] - u[1] * 3 - ny * r],
    ]);
    return w;
  };
  const farBack = o.farHand !== 'over';
  let fw: Pt = o.far.ha;
  if (farBack) fw = sleeve(o.far, 8.4);
  // gömlek + düğme patı
  const shirt = c.poly(SHIRT, [T(43, 65), T(62, 65), T(64, 116), T(40, 116)], (x, y) => {
    const u = x - T(52, y)[0];
    return u < -7 || u > 7 ? 2 : u < -3 ? 4 : 3;
  });
  c.line('#a3c5ea', [T(51, 72), T(51, 116)], shirt).line('#83a8d8', [T(55.4, 72), T(55.4, 116)], shirt);
  for (const y of [78, 88, 98, 108])
    c.box('#ffffff', ...(T(52.6, y).map(Math.round) as Pt), 2, 2).px('#5b80b8', T(53.6, 0)[0], y + 1 + Y);
  // ceket kanatları
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 38, (y - 86 - Y) / 62);
  const L = c.poly(
      JACKET,
      [
        T(44, 64),
        T(34, 67),
        T(26, 71),
        T(21.4, 80),
        T(19, 117),
        T(41 - wd, 117),
        T(43 - wd, 98),
        T(46, 80),
        T(47, 68),
      ],
      body,
      { cast: [2, 1] },
    ),
    R = c.poly(
      JACKET,
      [
        T(60, 64),
        T(69, 67),
        T(76.6, 71),
        T(80.6, 80),
        T(83, 117),
        T(63 + wd, 117),
        T(61 + wd * 0.6, 98),
        T(59, 80),
        T(59, 68),
      ],
      body,
    );
  c.crease(L, -1, [T(29, 84), T(33, 100), T(32, 116)]).crease(R, -1, [T(75, 84), T(72, 100), T(73, 116)]);
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-6.4, 13), H(9, 13), T(61, 68), T(53, 73), T(44.6, 68)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-8, 15 + k), H(11, 15 + k)]);
  }
  // gömlek yakası: iki sivri uç
  c.poly(SHIRT, [T(43.6, 62.6), T(40.6, 66), T(43.4, 78), T(52, 71.4)], (x) => (x < T(46, 70)[0] ? 5 : 4), {
    cast: [1, 2],
  });
  c.poly(SHIRT, [T(61.6, 62.6), T(65, 66), T(62.6, 78), T(54, 71.4)], () => 4, { cast: [0, 2] });
  // reversler: çentikli, geniş
  const lap1 = c.poly(
      JACKET,
      [
        T(41, 63),
        T(36.4, 66.4),
        T(33 - wd * 0.5, 79),
        T(37.6, 82),
        T(34.6 - wd, 85),
        T(43 - wd * 0.6, 100),
        T(46, 82),
      ],
      (x, y) => (x - T(40, y)[0] < -2 ? 4 : 3),
      { cast: [1, 2] },
    ),
    lap2 = c.poly(
      JACKET,
      [
        T(64, 63),
        T(68.6, 66.4),
        T(71.6 + wd * 0.5, 79),
        T(67, 82),
        T(70 + wd, 85),
        T(61 + wd * 0.6, 100),
        T(59, 82),
      ],
      () => 3,
      { cast: [1, 2] },
    );
  c.crease(lap1, 1, [T(37.4, 68), T(35, 77)]).crease(lap2, 1, [T(66, 67), T(69, 76)]);
  // kulaklar
  c.ball(F_SKIN, ...H(-15.6, 4.6), 2.8, 4.8);
  c.ball(F_SKIN, ...H(15.8, 4.6), 2, 4.4);
  c.px('#b0745a', ...H(-16.4, 4)).px('#b0745a', ...H(-16, 5.4));
  // yüz: köşeli çene
  const face = c.poly(
    F_SKIN,
    [
      H(-14.4, -8),
      H(-14.8, 3),
      H(-13.8, 10.6),
      H(-11, 16),
      H(-5.4, 19.8),
      H(1, 20.4),
      H(7, 19.8),
      H(12, 16),
      H(14.2, 10.6),
      H(15, 3),
      H(14.6, -8),
      H(8, -17),
      H(-8, -17),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.4 - Math.max(0, v - 8) * 0.55 || v > 18.2 || (v > 14.6 && u > 7)
        ? 2
        : ((u + 4) / 8) ** 2 + ((v + 6.5) / 3.4) ** 2 < 1 || ((u + 8) / 4) ** 2 + ((v - 8.6) / 2.6) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  // tıraşlı çene: tek ton gölge
  c.crease(face, -1, [H(-11, 14.6), H(-7, 17.6), H(-2, 18.8)]);
  // saç: kısa, yandan ayrık; şakaklar kısacık ve kır
  const hair = c.poly(
    HAIR,
    [
      H(-15.4, 2),
      H(-16.4, -6),
      H(-15.4, -14),
      H(-11, -20),
      H(-3, -23),
      H(6, -22.6),
      H(12.6, -19),
      H(16, -12.6),
      H(16.4, -5),
      H(15.4, 2),
      H(14.2, -3),
      H(13.4, -8.6),
      H(9.4, -11.6),
      H(4, -12.4),
      H(-1, -13),
      H(-6, -11),
      H(-11.4, -10),
      H(-13.2, -6),
      H(-13.8, -1),
    ],
    (x, y) => toneOf(((x - hx + 1) / 19) * 0.95, (y - hy + 6) / 19),
    { cast: [1, 2] },
  );
  // ayrım çizgisi + yana taranmış tutamlar
  c.crease(hair, -1, [H(-6.4, -11.4), H(-9, -16), H(-8, -20)]);
  for (const [a, b, m, t] of [
    [H(-6, -13.6), H(4, -19), H(12, -15), 1],
    [H(-4, -13.4), H(5, -16.6), H(13, -11), -1],
    [H(-7, -17), H(0, -21), H(8, -20), 1],
    [H(0, -13.4), H(7, -14.4), H(13.6, -8.6), 1],
  ] as [Pt, Pt, Pt, number][])
    c.crease(hair, t, [a, b, m]);
  for (const [u, v] of [
    [-15, -8],
    [-14, -6],
    [-15, -4],
    [-14, -2],
    [-15, 0],
    [-15, -11],
    [-13, -9],
    [-16, -6],
    [15, -7],
    [15, -4],
    [15, -1],
    [14, -9],
  ] as Pt[])
    c.line(v % 4 ? '#8d847c' : '#b3aaa2', [H(u, v), H(u, v + 1)], hair);
  // göz, kaş, burun, ağız
  const X = Math.round(hx),
    Q = Math.round(hy);
  const [en, ef] = F_EYES[o.eyes ?? 'half'];
  c.stamp(X - 14, Q - 2, en, EYE_KEY).stamp(X + 4, Q - 2, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, 0],
    [0, 0],
  ];
  for (const d of [0, 1, 2]) {
    const col = d === 0 ? '#3c302a' : '#241a17';
    c.line(
      col,
      [
        [X - 13 + (d === 0 ? 2 : 0), Q - 7 + bn[0] + d],
        [X - 3, Q - 7 + bn[1] + d],
      ],
      face,
    ).line(
      col,
      [
        [X + 5, Q - 7 + bf[1] + d],
        [X + 13 - (d === 0 ? 2 : 0), Q - 7 + bf[0] + d],
      ],
      face,
    );
  }
  c.line('#d29a79', [
    [X + 3, Q + 3],
    [X + 4, Q + 9],
  ]).line('#fff0dc', [
    [X + 1, Q + 6],
    [X + 1, Q + 8],
  ]);
  c.line('#b0745a', [
    [X - 1, Q + 10],
    [X + 5, Q + 10],
  ])
    .px('#84503f', X - 1, Q + 10)
    .px('#84503f', X + 5, Q + 10)
    .px('#b0745a', X + 5, Q + 9);
  c.stamp(X - 4, Q + 13, F_MOUTH[o.mouth ?? 'flat'], MOUTH_KEY);

  // laptop, kollar, eller
  const { at, a = 0, open } = o.lap;
  if (o.farHand === 'tray') {
    // avuç altta, parmaklar ön kenarda
    c.limb(F_SKIN, [
      [...fw, 4.2],
      [at[0] - 1, at[1] + 11, 5],
      [at[0] + 7, at[1] + 9.4, 4],
    ]);
  }
  if (open !== undefined) bigOpen(c, at, open);
  else bigLid(c, at, a, o.farHand === 'over');
  if (o.farHand === 'tray') {
    for (const [u, v] of [
      [-6, 6.4],
      [-1.6, 8],
      [2.8, 8.6],
    ])
      c.limb(F_HAND, [
        [at[0] + u, at[1] + v + 3.4, 1.9],
        [at[0] + u - 0.4, at[1] + v, 1.7],
      ]);
  } else if (o.farHand === 'over') {
    fw = sleeve(o.far, 8.4);
    wrap(c, o.far.ha, Math.PI - 0.12, fw);
  } else {
    // açık avuç, yukarı: "olan bu"
    const P = turn(o.far.ha, -0.35);
    for (const [u, v, r] of [
      [-4.6, -8.6, 0],
      [-0.6, -10.6, 0],
      [3.4, -10, 0],
      [7, -7.6, 0],
    ])
      c.limb(F_HAND, [
        [...P(u * 0.6, -1), 2.1],
        [...P(u, v + r), 1.8],
      ]);
    c.ball(F_HAND, ...P(0, 1), 5.6, 4.8);
    c.limb(F_HAND, [
      [...P(-3, 2), 2.2],
      [...P(-8.4, -1.4), 1.9],
    ]);
  }
  if (o.nearHand !== 'none') {
    const nw = sleeve(o.near, 8.8);
    if (o.nearHand === 'over' || o.nearHand === 'tap')
      wrap(c, o.near.ha, 0.1, nw, o.nearHand === 'tap' ? 6 : 0);
    else if (o.nearHand === 'lapel') {
      const P = fist(c, o.near.ha, -0.5);
      // başparmak kumaşın üstünde
      c.limb(F_HAND, [
        [...P(-3, -5), 2.1],
        [...P(3.4, -6.4), 1.9],
      ]);
    } else {
      const up = o.nearHand === 'raise',
        P = fist(c, o.near.ha, up ? -0.2 : 0.5),
        tip = up ? P(1.4, -15.6) : P(8.6, 13);
      c.limb(F_HAND, [
        [...P(up ? 0.6 : 3, up ? -3 : 1), 2.3],
        [...(up ? P(1, -9) : P(6, 7)), 2.1],
        [...tip, 1.9],
      ]);
      c.px('#fff0dc', tip[0] - 0.6, tip[1] - (up ? 1 : 0));
      // başparmak yumruğun üstünde
      c.limb(F_HAND, [
        [...P(-4, 2.4), 2],
        [...P(2.6, 0.4), 1.9],
      ]);
    }
  } else sleeve(o.near, 8.8);
  o.after?.(c);
  return c;
}

/** Sağ kenarda yeşil kenar ışığı (persona rengi); `n` > 1: ekran yanınca ışık yüze ve cekete n px işler. */
const lit = (c: IboFrame, n: number): IboFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      G = [0x5b, 0xe0, 0xa3],
      code = [GREEN, MINT, MOSS, PINE].map((q) => parseInt(q.slice(1), 16)),
      rgb = (i: number) => (s[i] << 16) | (s[i + 1] << 8) | s[i + 2],
      ink = (i: number) => s[i + 3] > 0 && rgb(i) === 0x15171c,
      // zemin: boşluk ya da arkadaki kod
      out = (i: number) => !s[i + 3] || code.includes(rgb(i));
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        if (out(i) || ink(i) || !ink(i + 4) || !out(i + 8)) continue;
        for (let k = 0; k < n && x - k >= 0; k++) {
          const j = i - k * 4;
          if (out(j) || ink(j)) break;
          const dark = s[j] + s[j + 1] + s[j + 2] < 330;
          if (k && dark) continue;
          G.forEach(
            (v, q) => (d[j + q] = dark ? v : k < n / 2 ? (s[j + q] * 2 + v) / 3 : (s[j + q] * 5 + v) / 6),
          );
        }
      }
    return d;
  },
});

/**
 * Eski kod fırtınası: ekrandan çıkan satırlar tepeden sola, figürün arkasına dolanır; her satır ayrı yerde biter.
 * Beden kıpırdamaz.
 */
function storm(c: Cel) {
  const cx = 66,
    cy = 68;
  c.light((x, y) => {
    const dx = (x - cx) / 60,
      dy = (y - cy) / 50,
      d = Math.hypot(dx, dy);
    // 0 ekran (sağ), 1 sol altta kuyruk
    let u = (0.12 - Math.atan2(dy, dx)) / (Math.PI * 1.3);
    if (u < 0) u += 2 / 1.3;
    if (u > 1) return null;
    // satır izi: ekranda geniş, uzaklaştıkça sıklaşır
    const t = (d - 0.6) / (0.5 - 0.24 * u) - 0.36 * u,
      k = Math.floor(t * 7);
    if (k < 0 || k > 6 || u > 0.5 + HASH(k * 5 + 2) * 0.5) return null;
    if (t * 7 - k > 0.72) return null;
    const n = dash(k + 40, Math.floor(u * 210), 3);
    return n ? CODE[n === 3 && HASH(k * 9 + Math.floor(u * 40)) < 0.55 ? 1 : n] : PINE;
  });
}
const shard = (c: Cel, x: number, y: number, w: number, col = GREEN) =>
  c.box(col, x, y, w, 2).box(MINT, x, y, 2, 1);

/** Kadraj: Pınar'la aynı; yüz aynı boyda ve aynı yerde. */
const CROP: Pt = [13, 6];
const frame = (o: FigPose, glow = 1): IboFrame => {
  const c = iboBig(o),
    cut: IboFrame = {
      w: IBO_FIGURE_W,
      h: IBO_FIGURE_H,
      pixels: () => {
        const s = c.pixels(),
          d = new Uint8ClampedArray(IBO_FIGURE_W * IBO_FIGURE_H * 4);
        for (let y = 0; y < IBO_FIGURE_H; y++) {
          const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
          d.set(s.subarray(i, i + IBO_FIGURE_W * 4), y * IBO_FIGURE_W * 4);
        }
        return d;
      },
    };
  return lit(cut, glow);
};

const HUG_NEAR: FigArm = { s: [30, 78], el: [19, 97], ha: [44, 91] },
  HUG_FAR: FigArm = { s: [74, 78], el: [85, 96], ha: [68, 85] };
const TRAY: FigArm = { s: [74, 78], el: [85, 98], ha: [88, 94] };
/** 0 bekleyiş · 1 boss'u dinler · 2 yaka · 3 parmak havada · 4 tek tuş · 5–6 lafını söyler */
const FIG_POSES: { o: FigPose; glow?: number }[] = [
  {
    o: {
      near: HUG_NEAR,
      far: HUG_FAR,
      nearHand: 'over',
      farHand: 'over',
      lap: { at: [55, 90], a: -0.1 },
    },
  },
  {
    o: {
      head: [-1, 0],
      eyes: 'side',
      mouth: 'purse',
      brows: [
        [1, 1],
        [-2, -3],
      ],
      near: HUG_NEAR,
      far: HUG_FAR,
      nearHand: 'tap',
      farHand: 'over',
      lap: { at: [55, 90], a: -0.1 },
    },
  },
  {
    o: {
      head: [1, -2],
      eyes: 'closed',
      mouth: 'flat',
      brows: [
        [-1, -1],
        [-1, -1],
      ],
      near: { s: [30, 77], el: [13, 93], ha: [38, 77] },
      far: TRAY,
      nearHand: 'lapel',
      farHand: 'tray',
      lap: { at: [92, 82], open: 0 },
    },
  },
  {
    o: {
      eyes: 'half',
      mouth: 'flat',
      near: { s: [30, 78], el: [16, 96], ha: [21, 68] },
      far: TRAY,
      nearHand: 'raise',
      farHand: 'tray',
      lap: { at: [92, 82], open: 1 },
    },
    glow: 2,
  },
  {
    o: {
      y: 1,
      eyes: 'half',
      mouth: 'flat',
      wind: 3,
      near: { s: [31, 79], el: [45, 99], ha: [76, 67] },
      far: { s: [75, 79], el: [90, 99], ha: [82, 97] },
      nearHand: 'press',
      farHand: 'tray',
      lap: { at: [81, 85], open: 3 },
      under: storm,
      after: (c) => {
        shard(c, 119, 66, 8);
        shard(c, 123, 78, 5, MOSS);
        shard(c, 17, 90, 6);
      },
    },
    glow: 5,
  },
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, k) => ({
    o: {
      head: [0, k] as Pt,
      eyes: 'half' as FEyes,
      mouth,
      brows: [
        [0, 0],
        [-1, -2],
      ] as [Pt, Pt],
      near: { s: [30, 78], el: [20, 99], ha: [40, 98] } as FigArm,
      far: { s: [74, 78], el: [88, 99], ha: [96, 82 + k] } as FigArm,
      nearHand: 'over' as const,
      farHand: 'open' as const,
      lap: { at: [46, 95] as Pt, a: -0.16 },
    },
  })),
];
export const IBO_FIGURE_FRAMES: Record<string, () => IboFrame> = Object.fromEntries(
  FIG_POSES.map((p, i) => [`ibof_${i}`, () => frame(p.o, p.glow)]),
);
/** Hangi kare ne zaman: bekleyiş, boss konuşurken, imza hareketi (sırayla), kendi lafını söylerken (dönüşümlü). */
export const IBO_FIGURE_ROLES = { idle: [0], listen: [1], move: [2, 3, 4], say: [5, 6] };
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const IBO_FIGURE_FACE: Pt[] = FIG_POSES.map(({ o }) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
