import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Ajan Mehmet v2 (Cenk 2026-12-22: "tüm karakterleri böyle çizelim"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: müdür, üç numara saç, antrasit çizgili takım, beyaz gömlek, siyah ayakkabı. Aşırı düzgün, aşırı sakin.
 * Kendine özgü ayrıntılar: boynunda üç yaka kartı (her toplantının kartı ayrı), kolunun altında renkli ayraçlı bordo
 * ajanda, kocaman gümüş saat, burnunun ucunda siyah yarım çerçeve yakın gözlüğü (üstünden bakar).
 *
 * Mağaza kuralı: koyu takım + siyah güneş gözlüğü + kulaklık üçlüsü yok (v1'de vardı, kalktı), ince siyah kravat
 * gümüş çizgili oldu, geriye yatarak mermi kaçırma pozu yok. Mermiyi ayakkabısını bağlamak için eğilince atlatır.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`mehmet_idle_0`…). Yürürken başı oynamaz.
 * Kopya fotokopidir: gri toner tonları, siyah yerine soluk kontur. `kopya_*` kareleri gri çizilir; oyun bugün
 * kopyaya `0x9fb8ff` tint verdiği için sahnede mavi okunur, `mehmet_attack` içindeki kopyada aynı tint gömülüdür.
 *
 * Büyük figür 120×92 (`mehmetf_0..7`): bekleyiş, boss'u dinleme (ajandaya bakar; kopyası yerine dinler), imza
 * (ajandalar aynı anda kapanır, üçü aynı anda saate bakar, hafta sonu sayfası), söz. Görsellerde yazı ve logo yok.
 */

const SUIT = tones('#12141b', '#1d202a', '#2c303d', '#3e4354', '#565c71', '#7d849c');
const PANTS = tones('#0f1117', '#191c25', '#262a35', '#363b4a', '#4b5163', '#6a7187');
const PANTS_FAR = tones('#0c0e13', '#14161d', '#1e212b', '#2b2f3c', '#3c4151', '#4b5163');
const SHIRT = tones('#7f859c', '#a9adc2', '#d5d8e4', '#f8f7f4', '#ffffff', '#ffffff');
const SHOE = tones('#08090d', '#101218', '#1a1c25', '#2a2d38', '#565c6e', '#b3bccd');
const SKIN = tones('#84452f', '#ad6748', '#d08f66', '#efb98f', '#ffd8b4', '#ffecd4');
/** ajanda kapağı (bordo) */
const BOOK = tones('#3a0d1c', '#571529', '#7a2038', '#9c2d49', '#c04a63', '#e58a98');
const TEAL = '#2fb8a6',
  AMBER = '#f2b632',
  RED = '#e2525c',
  STEEL = '#c9d1de',
  DIAL = '#f4fbff';

/** harf → renk (baş, yüz, yaka kartı haritaları) */
const KEY: Record<string, string> = {
  n: '#1f1a1d',
  h: '#2c2629',
  H: '#3f373b',
  s: '#5f545a',
  q: '#b98666',
  L: '#f8c8a0',
  S: '#e2a47a',
  d: '#c17f5a',
  D: '#96573f',
  U: '#a8735a',
  B: '#1a1618',
  l: '#1a1416',
  c: '#a8694c',
  x: '#e0c3ae',
  w: '#fffdf8',
  e: '#22120f',
  i: '#6b3d22',
  k: '#14141b',
  g: '#eef7ff',
  G: '#b9cfe0',
  m: '#8a3a38',
  r: '#d3706c',
  t: '#ffffff',
  T: TEAL,
  A: AMBER,
  R: RED,
  2: '#cfd6e2',
  3: '#8f99ad',
};

type Eyes = 'over' | 'down' | 'shut' | 'wide' | 'out';
type Mouth = 'flat' | 'ok' | 'say' | 'oh';
/** Baş 13×14: üç numara saç, düz favori, köşeli çene. Köşe çene altı ortasına göre. */
const HEAD = [
  '...hhhhhhh...',
  '..hHssHHHhh..',
  '.hHsHHHHHhhn.',
  '.hHHHHHHhhnn.',
  '.hhqLqLqLqnn.',
  '.hqLLLLLLLSn.',
  '.nLLLLLLLLSn.',
  '.ULLLLLLLSSS.',
  '.SdLLLLLLSSS.',
  '.dSLLLLLLSSS.',
  '..SLLLLLLSSS.',
  '..SLLLLLLSSS.',
  '..dLLLLLSSSd.',
  '...dSSSSSSd..',
];
const HEAD_AT: Pt = [-7, -13];
/** kaş + ağır göz kapağı + göz: köşe baş haritasında (2, 5) */
const EYES: Record<Eyes, string[]> = {
  over: ['.BBBB..BBB.', '.cccc..ccc.', '.wwei..wei.'],
  down: ['.BBBB..BBB.', '.SSSS..SSS.', '.cccc..ccc.'],
  shut: ['...........', '.BBBB..BBB.', '.cccc..ccc.'],
  wide: ['.BBBB..BBB.', '.wwei..wei.', '.wwei..wei.'],
  out: ['.l.l...l.l.', '..l.....l..', '.l.l...l.l.'],
};
const EYES_AT: Pt = [2, 5];
/** Yakın gözlüğü: siyah üst çubuk, açık cam; köşe baş haritasında (1, 9). */
const GLASS = ['k..........', '.kkkkkkkkkk', '..xxk..kxxk'];
const GLASS_AT: Pt = [2, 8];
/** köşe baş haritasında (6, 12) */
const MOUTH: Record<Mouth, string[]> = {
  flat: ['.....', '.mmmm'],
  ok: ['....m', '.mmm.'],
  say: ['.mmmm', '.mrm.'],
  oh: ['..mm.', '..mm.'],
};
const MOUTH_AT: Pt = [5, 11];
/** yaka kartları: renkli başlık, küçük baş silueti; yazı yok */
const BADGE = (c: string) => [`${c}${c}${c}`, 't3t', 'tt2'];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface MehmetPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** gözlüğün yerinden oynaması (yoksa burnun ucunda); null = düşmüş */
  glass?: Pt | null;
  /** yaka kartlarının savrulması */
  sway?: Pt;
  hem?: Pt;
  near: Arm;
  far: Arm;
  /** ajanda: koltuk altında, uzak elde (açı) ya da yok */
  book?: 'arm' | 'none' | number;
  /** saat kadranı: tik (açık) / tak */
  tick?: boolean;
  /** uzak kol en önde (kaldırılmış ajanda) */
  front?: boolean;
  after?: (c: Cel) => void;
}

export const MEHMET_W = 64,
  MEHMET_H = 60,
  MEHMET_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const MEHMET_ANCHOR = { x: 0.5, y: 44 / MEHMET_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -13,
  NECK = -22;

export interface MehmetFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}

const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];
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
const stampAt = (c: Cel, rows: string[], x: number, y: number) =>
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
/** haritayı −90° çevir: tepe sola, yüz yukarı (sırtüstü) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((r) => r.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};

function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 3, y - 3, fx + 5, y], (px, py) => {
    const nx = (px - fx - 0.9) / 3.5,
      ny = (py - y + 0.2) / 2.9;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.7, ny * 0.8) : 0;
  });
  // cilalı burun
  c.px('#b3bccd', fx + 2.4, y - 2, id);
}

/** İki kemikli bacak: jilet gibi ütülü pantolon ayakkabının üstüne iner. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = MEHMET_FOOT + 1 - foot[1],
    ax = fx - 0.3,
    ay = y - 2.6,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.7 * Math.sqrt(Math.max(0, 5.2 * 5.2 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  shoe(c, fx, y);
  const id = c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.4],
    [kn[0], kn[1], 1.95],
    [ax, ay, 1.7],
  ]);
  // ütü çizgisi
  if (!far) c.crease(id, 1, [[hip[0] + 0.4, hip[1] + 2], kn, [ax + 0.3, ay]]);
}

/** Ajanda (saha): elde tutulan bordo dilim; sayfa kenarı krem, renkli ayraçlar uçta. */
function book(c: Cel, at: Pt, a: number) {
  const P = turn(at, a);
  // ayraçlar
  c.px(TEAL, ...P(-1.4, -10.4)).px(AMBER, ...P(0.6, -10.4));
  const id = c.poly(BOOK, [P(-3, -9.6), P(2.6, -9.6), P(2.6, 0.4), P(-3, 0.4)], (x, y) => {
    const [u, v] = back(at, a)(x, y);
    return u + v * 0.3 < -3.4 ? 4 : u > 0.6 ? 2 : 3;
  });
  c.line('#f4eddc', [P(2.4, -9), P(2.4, -0.4)], id);
}

function sleeve(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    u: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
    q = far ? 2.9 : 1.9,
    w: Pt = [ha[0] - u[0] * q, ha[1] - u[1] * q],
    r = far ? 1.8 : 1.95;
  c.ball(SKIN, ha[0], ha[1], 1.6, 1.6);
  c.limb(
    SUIT,
    [
      [s[0], s[1], r + 0.1],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.15],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return { ha, u, w };
}

export function mehmetFigure(o: MehmetPose): Cel {
  const c = new Cel(MEHMET_W, MEHMET_H),
    X = CX + (o.x ?? 0),
    Y = MEHMET_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y],
    hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)),
    [hx, hy] = o.hem ?? [0, 0],
    HEM = HIP + 1.4,
    bk = o.book ?? 'arm';
  leg(c, true, T(1.7, HIP), o.feet[1]);
  leg(c, false, T(-1.3, HIP), o.feet[0]);
  const fs = T(3.9, NECK + 2.7),
    ns = T(-4, NECK + 2.8);
  // uzak kol: bilekte kocaman gümüş saat
  const farArm = () => {
    const { ha, u } = sleeve(c, fs, o.far, true),
      wx = Math.round(ha[0] - u[0] * 2.4) - 1,
      wy = Math.round(ha[1] - u[1] * 2.4) - 1;
    if (typeof bk === 'number') {
      book(c, ha, bk);
      c.ball(SKIN, ha[0], ha[1], 1.5, 1.5);
    }
    c.box('#8f99ad', wx, wy, 3, 3)
      .px(STEEL, wx, wy)
      .px(STEEL, wx + 1, wy)
      .px(STEEL, wx, wy + 1)
      .px(o.tick ? '#7fd8ff' : DIAL, wx + 1, wy + 1);
  };
  if (!o.front) farArm();
  // ceket: kapalı, düz omuz
  const light = (x: number, y: number) => toneOf((x - X + 0.3) / 8, (y - Y + 18) / 15),
    J = c.poly(
      SUIT,
      [
        T(3, NECK),
        T(4.6, NECK + 0.5),
        T(5.2, NECK + 2),
        T(4.6, NECK + 6),
        T(4.7 + hx * 0.5, HEM + hy * 0.6),
        T(0.2 + hx * 0.7, HEM + 0.3 + hy),
        T(-4.7 + hx, HEM + hy),
        T(-4.6, NECK + 6),
        T(-5.3, NECK + 2),
        T(-4.4, NECK + 0.5),
        T(-1.6, NECK),
      ],
      light,
    );
  // gömlek V + gümüş kravat
  c.poly(SHIRT, [T(-1.4, NECK), T(3, NECK), T(1.2, NECK + 5.6)], () => 3, { edge: 'none' });
  c.line('#8f9bb3', [T(0.6, NECK + 1), T(0.8, NECK + 4)]).px('#c9d1de', ...T(0.6, NECK + 1));
  c.crease(J, 1, [T(-2.2, NECK + 1), T(0, NECK + 6)]).crease(J, 1, [T(3.6, NECK + 1), T(2, NECK + 6)]);
  // üç yaka kartı
  {
    const [sx, sy] = o.sway ?? [0, 0],
      f = (k: number): Pt => [sx * k, sy * k];
    const hang = (from: Pt, to: Pt, col: string, k: string, q: number) => {
      const [dx, dy] = f(q),
        e: Pt = [to[0] + dx, to[1] + dy];
      c.line(col, [T(...from), T(...e)]);
      const p = T(...e);
      stampAt(c, BADGE(k), p[0] - 1, p[1]);
    };
    hang([-1.8, NECK + 0.6], [-1.2, NECK + 4], RED, 'R', 0.8);
    hang([3.4, NECK + 0.6], [3, NECK + 5.4], TEAL, 'T', 1.1);
  }
  // boyun, baş
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [T(0.7, NECK)[0], T(0, NECK + 1)[1], 1.8],
  ]);
  const hxr = Math.round(hd[0]) + HEAD_AT[0],
    hyr = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, hxr, hyr);
  stampAt(c, EYES[o.eyes ?? 'over'], hxr + EYES_AT[0], hyr + EYES_AT[1]);
  stampAt(c, MOUTH[o.mouth ?? 'flat'], hxr + MOUTH_AT[0], hyr + MOUTH_AT[1]);
  if (o.glass !== null)
    stampAt(c, GLASS, hxr + GLASS_AT[0] + (o.glass?.[0] ?? 0), hyr + GLASS_AT[1] + (o.glass?.[1] ?? 0));
  // koltuk altında ajanda, üstünde yakın kol
  if (bk === 'arm') {
    c.px(AMBER, ...T(-10.4, NECK + 6.2)).px(TEAL, ...T(-10.6, NECK + 8.2));
    const id = c.poly(
      BOOK,
      [T(-9.6, NECK + 4.6), T(1.4, NECK + 6.8), T(0.4, NECK + 12.4), T(-10, NECK + 10.4)],
      (x, y) => (y - T(0, NECK + 7)[1] - (x - X) * 0.2 < -0.6 ? 4 : 3),
    );
    c.line('#f4eddc', [T(-8.6, NECK + 9.9), T(0.2, NECK + 11.6)], id);
  }
  sleeve(c, ns, o.near, false);
  if (o.front) farArm();
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const HOLD: Arm = { el: [-1.8, 4.4], ha: [3.4, 8.4] },
  WATCH: Arm = { el: [2.4, 4.4], ha: [5.6, -1.6] },
  STAND: [Pt, Pt] = [
    [-2.2, 0],
    [2.8, 0],
  ];

/** Bekleyiş: dimdik, ajanda koltuk altında, saat hep göz hizasında; saat tık tık eder. */
const idleP = (i: number): MehmetPose => ({
  feet: STAND,
  y: pick(i, 0, 0, 1, 1),
  near: HOLD,
  far: WATCH,
  tick: i % 2 === 1,
});
const idleF = (i: number) => mehmetFigure(idleP(i));

/** Yürüyüş: kısa, hızlı, ölçülü adım. Başı ve omzu oynamaz; yalnız yaka kartları ve etek sallanır. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.4, 0], [1.6, 0], [-1.8, 0], [-4.4, 0.6], [-1.4, 2.6], [2.6, 2]),
    s = pick(i, -1, -0.6, 0.4, 1, 0.6, -0.4);
  return mehmetFigure({
    feet: [foot(i), foot(i + 3)],
    lean: 0.4,
    sway: [s, 0],
    hem: [-0.5 - Math.abs(s) * 0.4, 0],
    near: HOLD,
    far: { el: [1 + s * 0.7, 4.2], ha: [3 + s * 1.6, 6.8 - Math.abs(s) * 0.6] },
    tick: i > 2,
  });
}

/** Fotokopi tonları: siyah kontur dahil 7 basamak. Oyundaki `0x9fb8ff` tint'iyle çarpılınca mavi okunur. */
const COPY = [0x40, 0x5c, 0x7a, 0x9c, 0xc0, 0xe2, 0xff],
  /** `kopya_*`: oyun ayrıca 0,6 alfa verir, zeminde çamurlaşmasın diye açık basamaklar */
  COPY_PALE = [0x24, 0x6c, 0x98, 0xc0, 0xe0, 0xf4, 0xff],
  TINT = [0x9f / 255, 0xb8 / 255, 1];
/** 4×4 sıralı serpme: kopya belirirken ve silinirken toner gibi dağılır */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Çizimi fotokopi yap: parlaklık → toner basamağı; `keep` 1 altındaysa serpme ile seyrelir. */
function photocopy(c: MehmetFrame, tint: boolean, keep: number | ((x: number, y: number) => number) = 1) {
  const d = c.pixels();
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const n = i / 4,
      x = n % c.w,
      y = (n - x) / c.w,
      k = typeof keep === 'number' ? keep : keep(x, y);
    if (BAYER[(y & 3) * 4 + (x & 3)] >= k * 16) {
      d[i + 3] = 0;
      continue;
    }
    const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11,
      g = (tint ? COPY : COPY_PALE)[
        v < 26 ? 0 : v < 48 ? 1 : v < 78 ? 2 : v < 118 ? 3 : v < 165 ? 4 : v < 215 ? 5 : 6
      ];
    for (let q = 0; q < 3; q++) d[i + q] = tint ? Math.round(g * TINT[q]) : g;
  }
  return d;
}
const asFrame = (w: number, h: number, pixels: () => Uint8ClampedArray): MehmetFrame => ({ w, h, pixels });
/** `under` katmanını (dx kaymış) `top` altına koy */
function stack(top: MehmetFrame, layers: { d: () => Uint8ClampedArray; dx: number; dy?: number }[]) {
  const { w, h } = top;
  return asFrame(w, h, () => {
    const out = new Uint8ClampedArray(w * h * 4);
    const lay = (s: Uint8ClampedArray, dx: number, dy: number) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const a = x - dx,
            b = y - dy;
          if (a < 0 || b < 0 || a >= w || b >= h) continue;
          const i = (b * w + a) * 4,
            j = (y * w + x) * 4;
          if (s[i + 3]) out.set(s.subarray(i, i + 4), j);
        }
    };
    for (const l of layers) lay(l.d(), l.dx, l.dy ?? 0);
    lay(top.pixels(), 0, 0);
    return out;
  });
}

/** Kopyanın ajandayla vuruşu: kaldırır, indirir, dosyalar. */
const SMACK: MehmetPose[] = [
  {
    feet: [
      [-3.4, 0],
      [3.4, 0],
    ],
    lean: -1.6,
    eyes: 'over',
    near: { el: [-1.6, 4], ha: [1, 7] },
    far: { el: [3.8, -1.2], ha: [5.4, -6.4] },
    book: -0.15,
    front: true,
    sway: [-1, 0],
  },
  {
    feet: [
      [-5, 0.4],
      [4.4, 0],
    ],
    y: 1,
    lean: 2.4,
    eyes: 'over',
    mouth: 'say',
    near: { el: [-3, 3], ha: [-4, 6.4] },
    far: { el: [2.8, -1.6], ha: [5.2, -1.8] },
    book: 0.8,
    sway: [1.4, -1],
    hem: [-1.6, -0.6],
  },
  {
    feet: [
      [-5, 0.4],
      [4.6, 0],
    ],
    y: 1,
    lean: 2.2,
    eyes: 'over',
    mouth: 'say',
    near: { el: [-3, 3], ha: [-4.4, 6] },
    far: { el: [2.8, 2], ha: [4, 4.8] },
    book: 2.2,
    sway: [1.6, -0.6],
    hem: [-1.2, -0.3],
  },
  {
    feet: STAND,
    near: { el: [-0.8, 4.4], ha: [1.6, 7.4] },
    far: { el: [1.8, 4], ha: [3, 6.4] },
    book: 0.5,
    eyes: 'down',
  },
];
/** Vuruş yayı: ajandanın ucunun izi */
const arc =
  (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, col = '#ffffff') =>
  (c: Cel) =>
    c.light((x, y) => {
      const d = Math.hypot(x - cx, y - cy),
        a = Math.atan2(y - cy, x - cx),
        t = (a - a0) / (a1 - a0);
      return t > 0 && t < 1 && d < r1 && d > r1 - (r1 - r0) * t ? (d > r1 - 1.4 ? '#ffffff' : col) : null;
    });
const smack = (i: number) => {
  const c = mehmetFigure({
    ...SMACK[i],
    after: i === 1 ? arc(36, 27, 8, 17, -2.2, -0.1, '#cfd6e2') : undefined,
  });
  return c;
};

/** Adım adım kopya: öne çıkarken elleri düzgün, bakışı ilerde */
const stepOut = (k: number): MehmetPose => ({
  feet: k
    ? [
        [-3.6, 0.5],
        [4.4, 0],
      ]
    : [
        [-1.6, 0],
        [3.6, 0.8],
      ],
  lean: 1,
  near: HOLD,
  far: { el: [1.8, 4], ha: [4.4, 6] },
  sway: [-0.8, 0],
  hem: [-0.6, 0],
});

/** Kopyalar: kopya, onun içinden bir adım öne çıkar ve gidip vurur; aslı kıpırdamaz, ajandayı koltuğa koyup saate bakar. */
function attackF(i: number): MehmetFrame {
  const main: MehmetPose[] = [
    { feet: STAND, y: 1, near: HOLD, far: { el: [2, 4.6], ha: [5, 1] }, eyes: 'shut' },
    { feet: STAND, x: -2, near: HOLD, far: WATCH, eyes: 'over', mouth: 'say' },
    { feet: STAND, x: -3, near: HOLD, far: WATCH, tick: true },
    { feet: STAND, x: -3, near: HOLD, far: WATCH, eyes: 'down' },
    { feet: STAND, x: -2, near: HOLD, far: WATCH, eyes: 'down', tick: true },
    { feet: STAND, near: HOLD, far: WATCH, mouth: 'ok' },
  ];
  const ghost: [MehmetFrame, number, number][][] = [
    [[mehmetFigure(main[0]), 2, 0.55]],
    [[mehmetFigure(stepOut(0)), 7, 1]],
    [[mehmetFigure(SMACK[0]), 11, 1]],
    [[smack(1), 10, 1]],
    [[smack(2), 10, 0.72]],
    [[smack(2), 10, 0.2]],
  ];
  return stack(
    mehmetFigure(main[i]),
    ghost[i].map(([f, dx, k]) => ({ d: () => photocopy(f, true, k), dx })),
  );
}

/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): MehmetFrame =>
  asFrame(c.w, c.h, () => {
    const d = c.pixels();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]) {
        const ink = d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c;
        d[i] = ink ? 0xec : 255;
        d[i + 1] = ink ? 0xe4 : 255;
        d[i + 2] = ink ? 0xf8 : 255;
      }
    return d;
  });

/** Vurulma: gövde tahta gibi esner, kartlar havalanır, gözlük burnundan zıplar; yüz ifadesi değişmez. */
function hitF(i: number): MehmetFrame {
  const P = (k: number, o: Partial<MehmetPose> = {}): MehmetPose => ({
    feet: [
      [-2.2 - k * 0.6, 0],
      [2.8, k > 2 ? 1.2 : 0],
    ],
    x: -k * 0.4,
    lean: -k * 0.35,
    near: HOLD,
    far: { el: [2.6, 3.2], ha: [6, -0.6 - k * 0.4] },
    ...o,
  });
  const hard: Partial<MehmetPose> = { eyes: 'wide', glass: [3, -11], sway: [2.4, -4], hem: [0.6, 0] };
  if (i === 0) return flash(mehmetFigure(P(3, hard)));
  if (i === 1) return mehmetFigure(P(3, hard));
  return mehmetFigure(P(1, { eyes: 'shut', glass: [0, -1], sway: [1, -1] }));
}

/** Eğilerek atlatma (yeni, isteğe bağlı): ayakkabısını bağlamak için eğilir; mermi tesadüfen üstünden geçer. */
function dodgeF(i: number) {
  const low: MehmetPose = {
    feet: [
      [-6, 0],
      [5, 0],
    ],
    x: -1,
    y: 6,
    lean: 5,
    head: [1, 2],
    eyes: 'down',
    sway: [1.4, 0],
    near: { el: [0, 5], ha: [5.4, 10] },
    far: { el: [2, 4.6], ha: [3.6, 9.6] },
  };
  if (i === 0)
    return mehmetFigure({
      ...low,
      y: 3,
      lean: 3,
      head: [0.6, 1],
      feet: [
        [-4, 0],
        [4, 0],
      ],
      near: { el: [-0.4, 5], ha: [3, 8.6] },
      far: { el: [2, 4.8], ha: [4, 8.6] },
    });
  return mehmetFigure(i === 1 ? low : { ...low, eyes: 'over', mouth: 'ok' });
}

/** Sırtüstü, cetvel gibi: baş solda, ayakkabı burunları tavanda. */
function plank(o: {
  y?: number;
  eyes: Eyes;
  /** ajanda: düşerken (x, y, açı) ya da yüzünde */
  fall?: [number, number, number];
  face?: boolean;
  fold?: boolean;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(MEHMET_W, MEHMET_H),
    G = MEHMET_FOOT + 1 - (o.y ?? 0);
  // ayakkabılar dik
  for (const [x, far] of [
    [50.4, 1],
    [52, 0],
  ]) {
    const id = c.ball(SHOE, x, G - 4 - far * 0.6, 1.9, 3.7);
    c.px('#b3bccd', x - 0.4, G - 7, id);
  }
  c.limb(PANTS_FAR, [
    [35, G - 4.4, 2.3],
    [49, G - 3.6, 1.8],
  ]);
  const lg = c.limb(PANTS, [
    [35, G - 3, 2.7],
    [50, G - 2.4, 2],
  ]);
  c.crease(lg, 1, [
    [36, G - 4],
    [49, G - 3.4],
  ]);
  c.poly(
    SUIT,
    [
      [20, G - 6.6],
      [23, G - 8.2],
      [30, G - 8.4],
      [36, G - 6.8],
      [36.6, G],
      [21, G],
      [19.6, G - 3],
    ],
    (x, y) => toneOf((x - 28) / 14, (y - G + 3.4) / 8),
  );
  // gömlek, kravat
  c.line('#f8f7f4', [
    [20, G - 6],
    [23, G - 7],
  ]).line(STEEL, [
    [21, G - 6],
    [25, G - 7],
  ]);
  c.line(RED, [
    [22, G - 5],
    [27, G - 5],
  ]).line(TEAL, [
    [22, G - 4],
    [26, G - 3],
  ]);
  stampAt(c, ['Rtt', 'R3t', 'Rtt'], 28, G - 7);
  stampAt(c, ['Ttt', 'T32'], 27, G - 3);
  const hx = 7,
    hy = G - 13;
  stampAt(c, ccw(HEAD), hx, hy);
  const put = (m: string[], [ex, ey]: Pt) => {
    const w = Math.max(...m.map((r) => r.length));
    stampAt(c, ccw(m), hx + ey, hy + HEAD[0].length - ex - w);
  };
  put(EYES[o.eyes], EYES_AT);
  put(MOUTH.flat, MOUTH_AT);
  if (!o.face) put(GLASS, GLASS_AT);
  // yakın kol: yanda ya da göbekte kavuşuk
  if (o.fold) {
    c.ball(SKIN, 32.4, G - 8, 1.7, 1.5);
    c.limb(SUIT, [
      [23.6, G - 3.6, 2.1],
      [27.6, G - 1.8, 1.9],
      [30.8, G - 6.4, 1.6],
    ]);
    c.ball(SKIN, 31.6, G - 7.8, 2, 1.6);
    c.px(STEEL, 30, G - 6).px(DIAL, 30, G - 7);
  } else {
    c.ball(SKIN, 36.6, G - 1.8, 1.6, 1.5);
    c.limb(SUIT, [
      [23.6, G - 3.4, 2.1],
      [29, G - 2, 1.9],
      [34.6, G - 1.8, 1.7],
    ]);
  }
  if (o.fall) book(c, [o.fall[0], o.fall[1]], o.fall[2]);
  if (o.face) {
    // açık ajanda yüzüne kapanmış: sırtı ortada, sayfa kenarı altta
    c.px(TEAL, 5, G - 9).px(AMBER, 5, G - 7);
    const b = c.poly(
      BOOK,
      [
        [8.4, G - 14.6],
        [18.8, G - 14.6],
        [20.4, G - 4.6],
        [6.6, G - 4.6],
      ],
      (x, y) => (y < G - 12.4 ? 4 : x < 13 ? 3 : 2),
    );
    c.line(
      '#3a0d1c',
      [
        [13, G - 13],
        [13, G - 5],
      ],
      b,
    ).line(
      '#f4eddc',
      [
        [8, G - 6],
        [19, G - 6],
      ],
      b,
    );
  }
  o.after?.(c);
  return c;
}

/** Yığılma bile planlı: saate son kez bakar, çöker, oturur, cetvel gibi uzanır; ajanda yüzüne kapanır, eller göbekte. */
function deathF(i: number): MehmetFrame {
  if (i === 0) return mehmetFigure({ feet: STAND, eyes: 'out', mouth: 'oh', near: HOLD, far: WATCH });
  if (i === 1)
    return mehmetFigure({
      feet: [
        [-1.6, 0],
        [4.6, 0],
      ],
      x: -1,
      y: 5,
      lean: 0.6,
      eyes: 'out',
      glass: [1, -1],
      sway: [0.6, -2],
      near: { el: [-2.4, 3.6], ha: [-2, 8] },
      far: { el: [2.4, 3.6], ha: [4.4, 7] },
      book: 'none',
      after: (c) => book(c, [16, 21], -0.5),
    });
  if (i === 2)
    return mehmetFigure({
      feet: [
        [12.4, 0],
        [14.6, 0.6],
      ],
      x: -4,
      y: 10,
      lean: -0.4,
      eyes: 'out',
      near: { el: [-2, 3.6], ha: [-1.4, 7] },
      far: { el: [2.6, 4], ha: [5.6, 6.6] },
      book: 'none',
      after: (c) => book(c, [15, 14], -1.2),
    });
  if (i === 3) return plank({ y: 2, eyes: 'out', fall: [18, 14, -2.2] });
  if (i === 4)
    return plank({
      eyes: 'out',
      fall: [14, 25, -1.6],
    });
  return plank({ eyes: 'shut', face: true, fold: i === 6 });
}

/** Kopyanın kendi seti: gri fotokopi. Bekleyişte saate bakar, yürürken aynı yürüyüş, vuruşta ajanda. */
const kopya = (f: (i: number) => MehmetFrame) => (i: number) => {
  const c = f(i);
  return asFrame(c.w, c.h, () => photocopy(c, false));
};

export const MEHMET_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => MehmetFrame }
> = {
  mehmet_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  mehmet_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  mehmet_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  mehmet_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  mehmet_death: { n: 7, fps: 12, repeat: 0, f: deathF },
  mehmet_dodge: { n: 3, fps: 10, repeat: 0, f: dodgeF },
  kopya_idle: {
    n: 2,
    fps: 2,
    repeat: -1,
    f: kopya((i) => mehmetFigure({ ...idleP(0), eyes: 'down', tick: i === 1 })),
  },
  kopya_walk: { n: 6, fps: 10, repeat: -1, f: kopya(walkF) },
  kopya_attack: { n: 4, fps: 12, repeat: 0, f: kopya(smack) },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı; `mehmet_dodge` ve `kopya_*` yeni). */
export const MEHMET_FRAMES: Record<string, () => MehmetFrame> = Object.fromEntries(
  Object.entries(MEHMET_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#7d402c', '#a9654a', '#cc8a62', '#eab288', '#fbd0a6', '#ffe8cc');
const F_HAND = tones('#a45f45', '#bd7a57', '#d5966d', '#efb98f', '#fbd0a6', '#ffe8cc');
const F_SUIT = tones('#0e1016', '#191c25', '#262a36', '#343949', '#454b5f', '#646c86');
const F_HAIR = tones('#110e10', '#1b1719', '#282225', '#372f33', '#4a4045', '#6b5f65');
const F_BOOK = tones('#3a0d1c', '#571529', '#7a2038', '#98294a', '#b83f5b', '#df7c8d');
const F_PAGE = tones('#a89a80', '#c9bda4', '#e2d8c2', '#f6f0e2', '#fffaf0', '#ffffff');
const F_TIE = tones('#3a4256', '#525c74', '#6b768f', '#8a96ae', '#aeb9cd', '#dfe6f0');
const F_STEEL = tones('#3c4356', '#68728a', '#98a2b8', '#c3cbda', '#eef2f8', '#ffffff');
const F_CARD = tones('#8793ab', '#a9b4c9', '#d3dae6', '#f4f7fb', '#ffffff', '#ffffff');
const F_SHIRT = tones('#7f859c', '#a9adc2', '#d5d8e4', '#f8f7f4', '#ffffff', '#ffffff');
const F_RED = tones('#7e2230', '#a8323f', '#c8404c', RED, '#f07a80', '#ffb0b0'),
  F_TEAL = tones('#125a52', '#1b7c70', '#249a8b', TEAL, '#5cd6c6', '#b0f2e8'),
  F_AMBER = tones('#8a5a10', '#b57c18', '#d79a22', AMBER, '#ffd46a', '#ffecb0');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const MEHMET_FIGURE_W = 120,
  MEHMET_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#1b1417',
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
type FEyes = 'over' | 'side' | 'down' | 'shut';
/** [yakın göz 11 px, uzak göz 10 px]; ağır kapaklı, sakin */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  over: [
    ['..ccccccc..', '.vvvvvvvvv.', '.vvvvvvvvv.', 'lllllllllll', '.WWEEEEwwl.', '.wwEgEiwwv.', '..wEEIiwv..'],
    ['..cccccc..', '.vvvvvvvv.', '.vvvvvvvv.', 'llllllllll', '.WEEEEwwl.', '.wEgEiwwv.', '..EEIiwv..'],
  ],
  side: [
    ['..ccccccc..', '.vvvvvvvvv.', '.vvvvvvvvv.', 'lllllllllll', '.WWwwEEEEl.', '.wwwwEgEiv.', '..wwwEEIv..'],
    ['..cccccc..', '.vvvvvvvv.', '.vvvvvvvv.', 'llllllllll', '.WwwEEEEl.', '.wwwEgEiv.', '..wwEEIv..'],
  ],
  down: [
    ['...........', '..ccccccc..', '.vvvvvvvvv.', '.vvvvvvvvv.', '.vvvvvvvvv.', 'lllllllllll', '..wEEEEwl..'],
    ['..........', '..cccccc..', '.vvvvvvvv.', '.vvvvvvvv.', '.vvvvvvvv.', 'llllllllll', '..wEEEwl..'],
  ],
  shut: [
    ['...........', '..ccccccc..', '.vvvvvvvvv.', '.vvvvvvvvv.', '.vvvvvvvvv.', 'lllllllllll', '..uuuuuuu..'],
    ['..........', '..cccccc..', '.vvvvvvvv.', '.vvvvvvvv.', '.vvvvvvvv.', 'llllllllll', '..uuuuuu..'],
  ],
};
type FMouth = 'flat' | 'ok' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 5 px solu, 14 px altı; hep ölçülü, dişini göstermez */
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['............', '.dddddddddd.', '...rrrrrr...', '....uuuu....'],
  ok: ['..........d.', '.ddddddddd..', '...rrrrrr...', '....uuuu....'],
  talk: ['.dddddddddd.', '..dwwwwwwd..', '..dmmmmmmd..', '...drrrrd...', '....uuuu....'],
  talk2: ['............', '.dddddddddd.', '..dmmmmmmd..', '...rrrrrr...', '....uuuu....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#6e2a28',
  r: '#c57a68',
  u: '#cc8a62',
  w: '#fffaf0',
  m: '#5a141a',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el biçimi: kavrayış, saate bakarken gevşek el (sırtı bize), kalem tutan, çeneye dayalı */
type HandKind = 'grip' | 'loose' | 'pen' | 'chin';
interface FigHand {
  kind: HandKind;
  a?: number;
  k?: number;
  flip?: 1 | -1;
}
type FigBook =
  | { kind: 'arm' }
  | { kind: 'open'; at: Pt; a: number }
  | { kind: 'shut'; at: Pt; a: number }
  | { kind: 'week'; at: Pt; a: number };
interface FigPose {
  /** tuvalde yatay kayma (kopyalarla yan yana dururken) */
  dx?: number;
  dy?: number;
  head?: Pt;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş yüksekliği (yakın, uzak) */
  brows?: Pt;
  far: FigArm;
  near: FigArm;
  farHand: FigHand;
  nearHand?: FigHand;
  book?: FigBook;
  glint?: boolean;
  after?: (c: Cel, M: (p: Pt) => Pt) => void;
}

/** Parçanın yerel dikdörtgenini boya: dönmüş yüzeyde kenarlar temiz kalır. */
function decal(c: Cel, id: number, col: string, at: Pt, a: number, k: number, [u0, v0, u1, v1]: number[]) {
  const B = back(at, a, k),
    R = Math.hypot(Math.max(Math.abs(u0), Math.abs(u1)), Math.max(Math.abs(v0), Math.abs(v1))) * k + 1;
  for (let y = Math.floor(at[1] - R); y <= at[1] + R; y++)
    for (let x = Math.floor(at[0] - R); x <= at[0] + R; x++) {
      const [u, v] = B(x + 0.5, y + 0.5);
      if (u >= u0 && u <= u1 && v >= v0 && v <= v1) c.px(col, x, y, id);
    }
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
  switch (h.kind) {
    case 'loose':
      // elin sırtı: parmaklar yan yana, hafif kıvrık
      for (const [x, y, u, v] of [
        [4.4, -2, 3, -8.4],
        [2, -3.4, 0.2, -11],
        [-0.8, -3.6, -2.8, -11],
        [-3.4, -2.6, -5.6, -9],
      ])
        L(N(x, y, 2), N((x + u) / 2 + 0.6, (y + v) / 2, 1.9), N(u, v, 1.6));
      c.limb(F_HAND, [N(-0.4, 2.4, 4.4), N(0.4, -1.4, 4.7)]);
      L(N(-4, 2, 2), N(-7, -1.4, 1.7));
      break;
    case 'pen': {
      // kalem işaret parmağıyla başparmak arasında, ucu yukarı
      c.limb(F_HAND, [N(0, 3, 4.6), N(1.4, -0.6, 4.8)]);
      c.limb(F_CARD, [N(4.4, 4, 1.7), N(-6.6, -17, 1.7)]);
      c.limb(F_BOOK, [N(-3.6, -11.4, 1.8), N(4.4, 4, 1.8)]);
      c.px(AMBER, ...T(-3.8, -11.8)).px(AMBER, ...T(-2.9, -12.2));
      L(N(1.4, -4, 2), N(-0.6, -8.6, 1.9), N(-2.8, -7.4, 1.7));
      L(N(4.4, -3.2, 2), N(4.2, -7, 1.9), N(1.4, -5.6, 1.7));
      L(N(6.4, -1, 1.8), N(5.6, 2.6, 1.7));
      L(N(-3.6, 2.4, 2.2), N(-5.4, -3, 2), N(-3.2, -5.6, 1.7));
      break;
    }
    case 'chin':
      // yumruk çenenin altında, işaret parmağı yanakta
      c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.6, -1, 5)]);
      L(N(3.6, -3, 2), N(5, -9, 1.9), N(5.6, -13, 1.6));
      for (const [x, y] of [
        [-4, -2.6],
        [-1.4, -3.4],
        [1.2, -3],
      ])
        L(N(x, y, 2), N(x + 0.4, y + 4, 1.9));
      break;
    default:
      c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.6, -1, 5)]);
      for (const [y, q] of [
        [-3.4, 2],
        [-0.4, 2],
        [2.6, 1.9],
      ])
        L(N(5, y, q), N(-0.4, y + 0.4, q - 0.2));
      L(N(-4.6, 1.6, 2.1), N(-3.4, -4.4, 1.9));
  }
}

/** Kocaman gümüş saat: halka, beyaz kadran, iki ibre; yazı yok. */
function bigWatch(c: Cel, at: Pt, u: Pt) {
  const n: Pt = [-u[1], u[0]];
  c.limb(F_STEEL, [
    [at[0] - n[0] * 4.4, at[1] - n[1] * 4.4, 2.6],
    [at[0] + n[0] * 4.4, at[1] + n[1] * 4.4, 2.6],
  ]);
  c.ball(F_STEEL, at[0], at[1], 5.2, 5.2);
  const X = Math.round(at[0] - 0.5),
    Y = Math.round(at[1] - 0.5);
  const id = c.ball(F_CARD, X + 0.5, Y + 0.5, 3.7, 3.7, { edge: 'none' });
  for (const [a, b] of [
    [0, -3],
    [3, 0],
    [0, 3],
    [-3, 0],
  ])
    c.px('#8793ab', X + a, Y + b, id);
  // 17:59'a pek yakın
  c.line('#1a1c25', [
    [X, Y],
    [X, Y - 2],
  ]).line(RED, [
    [X, Y],
    [X + 2, Y + 1],
  ]);
}

/** Ajanda, dört hâl: koltuk altında dik, okunurken (kapağı bize), kapalı (elde), hafta sayfası bize dönük. */
function bigBook(c: Cel, b: FigBook, M: (p: Pt) => Pt) {
  if (b.kind === 'arm') {
    // gövdeye yaslı, hafif yatık; üst kenardan ayraçlar taşar
    const at = M([33, 96]),
      a = -0.1,
      P = turn(at, a);
    for (const [x, r] of [
      [3.4, F_TEAL],
      [8.6, F_RED],
    ] as const)
      c.poly(r, [P(x - 1.8, -23), P(x + 1.8, -23), P(x + 1.8, -15), P(x - 1.8, -15)], () => 3);
    c.poly(F_PAGE, [P(-6, -18.4), P(13.6, -18.4), P(13.6, 24), P(-11, 24)], () => 2);
    const id = c.poly(F_BOOK, [P(-7, -17), P(11.6, -17), P(11.6, 24), P(-13, 24)], (x, y) => {
      const [u, v] = back(at, a)(x, y);
      return u < -11 || v < -15.4 ? 4 : u + v * 0.4 > 10 ? 2 : 3;
    });
    decal(c, id, '#571529', at, a, 1, [6, -16, 7.6, 24]);
    return;
  }
  const at = M(b.at),
    P = turn(at, b.a),
    B = back(at, b.a);
  if (b.kind === 'shut') {
    for (const [y, r] of [
      [-6, F_TEAL],
      [0, F_AMBER],
      [6, F_RED],
    ] as const)
      c.poly(r, [P(12, y - 1.8), P(19, y - 1.8), P(19, y + 1.8), P(12, y + 1.8)], () => 3);
    c.poly(F_PAGE, [P(-13, -10), P(16, -10), P(16, 12.6), P(-13, 12.6)], () => 3);
    const id = c.poly(F_BOOK, [P(-15, -12), P(14.4, -12), P(14.4, 10.6), P(-15, 10.6)], (x, y) => {
      const [u, v] = B(x, y);
      return v < -10.4 || u < -13.4 ? 4 : u * 0.5 + v > 9 ? 2 : 3;
    });
    decal(c, id, '#571529', at, b.a, 1, [8, -12, 9.6, 10.6]);
    decal(c, id, '#df7c8d', at, b.a, 1, [-10, -6, 1, -5]);
    return;
  }
  if (b.kind === 'open') {
    // kapak bize dönük: iki kanat, ortada sırt; üstte sayfa kenarı ve ayraçlar
    for (const [x, r] of [
      [-13, F_TEAL],
      [-6, F_RED],
      [12, F_AMBER],
    ] as const)
      c.poly(r, [P(x - 1.8, -17), P(x + 1.8, -17), P(x + 1.8, -9), P(x - 1.8, -9)], () => 3);
    c.poly(F_PAGE, [P(-19, -13.4), P(-2, -11), P(2, -11), P(19, -13.4), P(19, 8), P(-19, 8)], () => 3);
    const L = c.poly(F_BOOK, [P(-21, -11.6), P(-1.6, -9), P(-1.6, 14), P(-21, 11)], (x, y) =>
      B(x, y)[1] < -9.4 + (B(x, y)[0] + 21) * 0.13 ? 4 : 3,
    );
    c.poly(F_BOOK, [P(1.6, -9), P(21, -11.6), P(21, 11), P(1.6, 14)], () => 2);
    c.poly(F_BOOK, [P(-1.6, -9), P(1.6, -9), P(1.6, 14), P(-1.6, 14)], () => 1);
    decal(c, L, '#571529', at, b.a, 1, [-17, -12, -15.6, 13]);
    return;
  }
  // hafta sayfası: yedi sütun; ilk beşi dolu, son ikisi (hafta sonu) kırmızı çember içinde
  for (const [x, r] of [
    [-17, F_TEAL],
    [-9, F_AMBER],
  ] as const)
    c.poly(r, [P(x - 1.8, -22), P(x + 1.8, -22), P(x + 1.8, -14), P(x - 1.8, -14)], () => 3);
  c.poly(F_BOOK, [P(-26, -18), P(26, -18), P(26, 16), P(-26, 16)], () => 3);
  const pg = c.poly(F_PAGE, [P(-24, -16), P(24, -16), P(24, 14), P(-24, 14)], (x, y) =>
    B(x, y)[1] > 12 ? 2 : 4,
  );
  decal(c, pg, '#8793ab', at, b.a, 1, [-22, -13.6, 22, -11]);
  for (let i = 0; i < 7; i++) {
    const x = -21.6 + i * 6.3,
      we = i > 4;
    decal(c, pg, we ? '#f6b7b4' : '#d3dae6', at, b.a, 1, [x, -9, x + 4.6, 10]);
    if (!we)
      for (let r = 0; r < 3; r++)
        decal(c, pg, '#8793ab', at, b.a, 1, [x + 0.8, -7 + r * 6, x + 3.6, -5.6 + r * 6]);
  }
  // hafta sonu kırmızı kalemle çember içinde
  const [ox, oy] = P(16.2, 0.6);
  for (let y = -16; y <= 16; y++)
    for (let x = -11; x <= 11; x++) {
      const q = (x / 8.6) ** 2 + (y / 13) ** 2;
      if (q <= 1.04 && q > 0.66) c.px(RED, ox + x, oy + y);
    }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola ve kopyaya yer). */
const OX = 16;

function mehmetBig(o: FigPose): Cel {
  const c = new Cel(DRAW_W, DRAW_H),
    DX = OX + (o.dx ?? 0),
    DY = o.dy ?? 0,
    M = ([x, y]: Pt): Pt => [x + DX, y + DY],
    T = (x: number, y: number): Pt => [x + DX, y + DY],
    hx = 52 + DX + (o.head?.[0] ?? 0),
    hy = 40 + DY + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v];
  const sleeveBig = (A0: FigArm, r: number, far: boolean) => {
    const A = { s: M(A0.s), el: M(A0.el), ha: M(A0.ha) },
      d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      u: Pt = [(A.ha[0] - A.el[0]) / d, (A.ha[1] - A.el[1]) / d],
      q = far ? 15 : 9,
      w: Pt = [A.ha[0] - u[0] * q, A.ha[1] - u[1] * q];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [A.ha[0] - u[0] * 2, A.ha[1] - u[1] * 2, r * 0.46],
    ]);
    // beyaz manşet
    c.limb(F_SHIRT, [
      [...w, r * 0.72],
      [w[0] + u[0] * 2.6, w[1] + u[1] * 2.6, r * 0.7],
    ]);
    const id = c.limb(
      F_SUIT,
      [
        [...A.s, r],
        [...A.el, r * 0.92],
        [w[0] - u[0], w[1] - u[1], r * 0.8],
      ],
      { cast: [1, 2] },
    );
    c.crease(id, -1, [
      [A.el[0] - r * 0.5, A.el[1] + 1],
      [A.el[0] + r * 0.6, A.el[1] - 2],
    ]);
    c.crease(id, 1, [
      [A.s[0] - r * 0.4, A.s[1] + 3],
      [A.el[0] - r * 0.45, A.el[1] - 3],
    ]);
    return { w, u, ha: A.ha };
  };
  // gömlek, kravat
  const tee = c.poly(F_SHIRT, [T(42, 62), T(64, 62), T(60, 100), T(47, 100)], (x) =>
    x > T(57, 0)[0] || x < T(47, 0)[0] ? 2 : 3,
  );
  c.crease(tee, -1, [T(46, 74), T(49, 84)]).crease(tee, -1, [T(60, 74), T(57, 84)]);
  const tie = c.poly(
    F_TIE,
    [T(50.4, 72.4), T(55.6, 72.4), T(55, 76.6), T(57, 96), T(53, 101), T(49, 96), T(51, 76.6)],
    (x) => (x < T(52, 0)[0] ? 4 : 3),
  );
  for (let k = 0; k < 5; k++) c.crease(tie, -2, [T(49, 82 + k * 5), T(57, 78.6 + k * 5)]);
  c.crease(tie, -1, [T(50, 76), T(56, 76)]);
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-6.4, 14), H(8, 14), T(60, 66), T(53, 72), T(45.6, 66)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-7, 16 + k), H(9, 16 + k)]);
  }
  // gömlek yakası: iki sivri uç, kusursuz simetri
  c.poly(F_SHIRT, [T(44.4, 62), T(47, 64), T(52.4, 72), T(47, 78), T(42.8, 68)], (x) =>
    x < T(46, 0)[0] ? 3 : 4,
  );
  c.poly(F_SHIRT, [T(61.6, 62), T(59, 64), T(53.6, 72), T(59, 78), T(63.2, 68)], () => 3);
  // ceket: düz omuz, tek sıra kapalı, ince çizgili
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 36, (y - 86 - DY) / 60);
  const L = c.poly(
      F_SUIT,
      [T(43.4, 63), T(33, 65.6), T(26, 68.4), T(23, 78), T(25, 117), T(54, 117), T(52, 99), T(46.6, 82)],
      body,
      { cast: [2, 1] },
    ),
    R = c.poly(
      F_SUIT,
      [T(62.4, 63), T(73, 65.6), T(79.6, 68.4), T(82, 78), T(80, 117), T(52, 117), T(54, 99), T(59.4, 82)],
      body,
    );
  for (const x of [29, 34, 39]) c.crease(L, 1, [T(x + 0.6, 70), T(x + 1.4, 117)]);
  for (const x of [66, 71, 76]) c.crease(R, 1, [T(x + 0.6, 70), T(x, 117)]);
  const lapel = (p: Pt[], t: number) => c.poly(F_SUIT, p, () => t, { cast: [1, 2] });
  const LL = lapel(
      [T(44, 61.4), T(38.4, 64.6), T(34, 77), T(39, 79), T(36.6, 82.6), T(51.6, 101), T(47, 80)],
      4,
    ),
    LR = lapel(
      [T(62, 61.4), T(67.6, 64.6), T(71.4, 76), T(66.8, 78.6), T(69, 82), T(54.4, 101), T(59, 80)],
      3,
    );
  c.crease(LL, 1, [T(39, 66), T(35.4, 76)]).crease(LR, 1, [T(67, 66), T(70, 75)]);
  // üç yaka kartı: üç askı, üç renk (her toplantı ayrı kart ister)
  const badge = (from: Pt, mid: Pt, to: Pt, ramp: typeof F_RED, a: number) => {
    const [hd, sh] =
      ramp === F_RED ? [RED, '#a8323f'] : ramp === F_TEAL ? [TEAL, '#1b7c70'] : [AMBER, '#b57c18'];
    const strap = [from, mid, to];
    for (const [q, col] of [
      [-1, hd],
      [0, hd],
      [1, sh],
    ] as const)
      c.line(
        col,
        strap.map(([x, y]) => T(x + q, y)),
      );
    const at = T(to[0], to[1] + 8),
      P = turn(at, a);
    c.px('#c3cbda', at[0], at[1] - 8);
    const id = c.poly(
      F_CARD,
      [P(-5.4, -6.6), P(5.4, -6.6), P(5.4, 7.6), P(-5.4, 7.6)],
      (x, y) => {
        const [u, v] = back(at, a)(x, y);
        return u > 4 || v > 6.2 ? 2 : 4;
      },
      { cast: [1, 1] },
    );
    decal(c, id, hd, at, a, 1, [-4.4, -5.6, 4.4, -3]);
    decal(c, id, '#8793ab', at, a, 1, [-1.6, -1.6, 1.6, 1]);
    decal(c, id, sh, at, a, 1, [-3, 1.6, 3, 3.6]);
    decal(c, id, '#c3cbda', at, a, 1, [-3.4, 4.8, 3.4, 5.8]);
  };
  badge([60, 66], [63.6, 74], [67, 84], F_TEAL, 0);
  badge([46, 66], [44.4, 76], [48.6, 86], F_AMBER, 0);
  badge([61.6, 65], [61, 76], [58, 80], F_RED, 0);
  // kulak, yüz: köşeli çene, uzun ve düz
  c.ball(F_SKIN, ...H(-15, 3), 2.8, 4.8);
  c.px('#a9654a', ...H(-15.4, 2))
    .px('#a9654a', ...H(-15.4, 3))
    .px('#a9654a', ...H(-14.6, 4));
  c.ball(F_SKIN, ...H(14.8, 3), 2.1, 4.4);
  c.poly(
    F_SKIN,
    [
      H(-14, -8),
      H(-14.4, 3),
      H(-13.6, 12),
      H(-11.4, 17.4),
      H(-6, 21.4),
      H(1, 22.4),
      H(8, 21),
      H(12.2, 16.4),
      H(14, 9),
      H(14.8, 1),
      H(14.2, -8),
      H(9, -16),
      H(0, -18),
      H(-9, -16),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.4 - Math.max(0, v - 6) * 0.6 || v > 20.4 || (v > 16 && u > 7)
        ? 2
        : ((u + 5) / 8) ** 2 + ((v + 9) / 3) ** 2 < 1 || ((u + 9) / 3) ** 2 + ((v - 12) / 2) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  // üç numara saç: kafatasını izleyen ince kat, düz kesilmiş alın çizgisi, nokta doku
  const hair = c.poly(
    F_HAIR,
    [
      H(-15.4, 1),
      H(-15.8, -7),
      H(-14.4, -14.6),
      H(-9, -20.4),
      H(0, -22.6),
      H(9, -20.8),
      H(14.4, -15.4),
      H(16, -7),
      H(15.6, 1),
      H(13.8, 1),
      H(13.2, -7),
      H(11.4, -11.4),
      H(5, -13),
      H(-4, -13),
      H(-11, -11.4),
      H(-12.6, -7),
      H(-13.4, 1),
    ],
    (x, y) => toneOf(((x - hx + 1) / 18) * 0.95, (y - hy + 13) / 13),
    { cast: [0, 1] },
  );
  for (let y = -22; y <= 0; y++)
    for (let x = -15; x <= 15; x++) {
      const k = (x * 3 + y * 5 + 200) % 7;
      if (k === 0)
        c.crease(hair, 1, [
          [X + x, Q + y],
          [X + x, Q + y],
        ]);
      else if (k === 4)
        c.crease(hair, -1, [
          [X + x, Q + y],
          [X + x, Q + y],
        ]);
    }
  // alın çizgisinde seyrelen dipler
  for (let x = -10; x <= 11; x++) if (x & 1) c.px('#b98666', X + x, Q - 12 + (Math.abs(x) > 8 ? 1 : 0));
  // kaş: kalın, dümdüz
  const [bn, bf] = o.brows ?? [0, 0];
  for (const d of [0, 1]) {
    c.line(d ? '#2a2225' : '#1b1719', [
      [X - 13, Q - 8 + bn + d],
      [X - 3, Q - 8 + bn + d],
    ]);
    c.line(d ? '#2a2225' : '#1b1719', [
      [X + 4, Q - 8 + bf + d],
      [X + 13, Q - 8 + bf + d],
    ]);
  }
  const [en, ef] = F_EYES[o.eyes ?? 'over'];
  c.stamp(X - 13, Q - 5, en, EYE_KEY).stamp(X + 4, Q - 5, ef, EYE_KEY);
  // burun
  c.line('#cc8a62', [
    [X + 3, Q + 1],
    [X + 5, Q + 9],
  ]).line('#ffe8cc', [
    [X + 1, Q],
    [X + 1, Q + 3],
  ]);
  c.px('#7d402c', X - 1, Q + 11)
    .px('#a9654a', X, Q + 11)
    .px('#cc8a62', X + 1, Q + 12)
    .px('#a9654a', X + 2, Q + 11)
    .px('#7d402c', X + 3, Q + 11)
    .px('#a9654a', X + 5, Q + 10);
  c.stamp(X - 5, Q + 14, F_MOUTH[o.mouth ?? 'flat'], MOUTH_KEY);
  // yakın gözlüğü: burnun ucunda, siyah yarım çerçeve; sapı kulağa çıkar
  const gy = Q + 5;
  for (const [x0, x1] of [
    [X - 13, X - 2],
    [X + 4, X + 14],
  ]) {
    for (let y = gy + 1; y <= gy + 5; y++)
      for (let x = x0 + 1; x < x1; x++) {
        if (y === gy + 5 && (x === x0 + 1 || x === x1 - 1)) continue;
        const q = x - x0 + (y - gy);
        c.px(
          o.glint ? (q % 7 < 5 ? '#ffffff' : '#dbe9f2') : q === 4 || q === 5 ? '#fff6ea' : '#f0cdb0',
          x,
          y,
        );
      }
    c.line('#14141b', [
      [x0, gy],
      [x1, gy],
    ]).line('#2b2d38', [
      [x0, gy + 1],
      [x1, gy + 1],
    ]);
    c.line('#14141b', [
      [x0, gy + 1],
      [x0, gy + 4],
    ]).line('#14141b', [
      [x1, gy + 1],
      [x1, gy + 4],
    ]);
    c.line('#6d7488', [
      [x0 + 2, gy + 6],
      [x1 - 2, gy + 6],
    ])
      .px('#6d7488', x0 + 1, gy + 5)
      .px('#6d7488', x1 - 1, gy + 5);
  }
  c.line('#14141b', [
    [X - 1, gy + 1],
    [X + 3, gy + 1],
  ]);
  c.line('#14141b', [
    [X - 14, gy],
    [X - 17, gy - 3],
  ]);
  // ajanda, kollar, eller
  const bookPart = () => o.book && bigBook(c, o.book, M);
  if (o.book?.kind === 'arm') bookPart();
  const near = sleeveBig(o.near, 7.8, false),
    far = sleeveBig(o.far, 7.6, true);
  if (o.book && o.book.kind !== 'arm') bookPart();
  if (o.nearHand) bigHand(c, near.ha, near.w, { flip: -1, ...o.nearHand });
  bigHand(c, far.ha, far.w, o.farHand);
  bigWatch(c, [far.ha[0] - far.u[0] * 9.6, far.ha[1] - far.u[1] * 9.6], far.u);
  o.after?.(c, M);
  return c;
}

/** sağ kenarda gümüş kenar ışığı (persona rengi) */
const rim = (c: Cel): MehmetFrame =>
  asFrame(c.w, c.h, () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        const dark = s[i] + s[i + 1] + s[i + 2] < 330;
        [0xc9, 0xd1, 0xde].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  });

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe). */
const CROP: Pt = [13, 6];
interface Scene extends FigPose {
  /** arkadaki kopyalar (kendi pozu; önce çizilen en arkada) */
  crew?: FigPose[];
}
/** Kopya kare kenarına yaklaştıkça toner gibi seyrelir: kenarda kesik görünmez. */
const edgeFade = (x: number) => Math.min(1, Math.min(x - CROP[0] - 1, CROP[0] + MEHMET_FIGURE_W - 2 - x) / 9);
const frame = (o: Scene): MehmetFrame => {
  const all = stack(
    rim(mehmetBig(o)),
    (o.crew ?? []).map((q) => ({ d: () => photocopy(mehmetBig(q), true, edgeFade), dx: 0 })),
  );
  return asFrame(MEHMET_FIGURE_W, MEHMET_FIGURE_H, () => {
    const s = all.pixels(),
      d = new Uint8ClampedArray(MEHMET_FIGURE_W * MEHMET_FIGURE_H * 4);
    for (let y = 0; y < MEHMET_FIGURE_H; y++) {
      const i = ((y + CROP[1]) * all.w + CROP[0]) * 4;
      d.set(s.subarray(i, i + MEHMET_FIGURE_W * 4), y * MEHMET_FIGURE_W * 4);
    }
    return d;
  });
};

const HUG: FigArm = { s: [29, 76], el: [19, 101], ha: [44, 116] };
/** saate bakan poz (aslı ve kopyaları aynı anda) */
const TIME: FigPose = {
  eyes: 'down',
  head: [2, 1],
  near: HUG,
  book: { kind: 'arm' },
  far: { s: [76, 76], el: [90, 100], ha: [71, 75] },
  farHand: { kind: 'loose', a: -0.75 },
};
/** Kapanış sesi: ajandanın iki yanında kısa çizgiler */
const clap = (c: Cel, M: (p: Pt) => Pt) => {
  for (const [a, b] of [
    [
      [38, 71],
      [34, 66],
    ],
    [
      [33, 77],
      [27, 74],
    ],
    [
      [66, 71],
      [70, 66],
    ],
    [
      [71, 77],
      [77, 74],
    ],
  ] as [Pt, Pt][])
    c.line('#fffaf0', [M(a), M(b)]).line('#fffaf0', [M([a[0], a[1] + 1]), M([b[0], b[1] + 1])]);
};
/** ajandayı kapatan poz */
const CLAP: FigPose = {
  eyes: 'shut',
  near: { s: [29, 76], el: [20, 102], ha: [34, 90] },
  nearHand: { kind: 'grip', a: 0.1 },
  book: { kind: 'shut', at: [51, 88], a: -0.06 },
  far: { s: [76, 76], el: [87, 103], ha: [69, 90] },
  farHand: { kind: 'grip', a: -0.1 },
  after: clap,
};
/** boss'u onun yerine dinleyen kopya: el çenede, pürdikkat, göz boss'ta */
const STANDIN: FigPose = {
  dx: 27,
  dy: -2,
  eyes: 'side',
  head: [1, 0],
  brows: [-2, -2],
  mouth: 'ok',
  near: HUG,
  far: { s: [76, 76], el: [82, 100], ha: [63, 68] },
  farHand: { kind: 'chin', a: -0.2 },
};
const FIG_POSES: Scene[] = [
  // 0 bekleyiş: ajanda koltukta, saat ortada, gözlüğün üstünden sana bakar
  {
    head: [0, -1],
    near: HUG,
    book: { kind: 'arm' },
    far: { s: [76, 76], el: [92, 99], ha: [77, 77] },
    farHand: { kind: 'loose', a: -0.6 },
  },
  // 1 boss konuşurken: ajandasını okur, başını kaldırmaz
  {
    head: [0, 2],
    eyes: 'down',
    near: { s: [29, 76], el: [18, 102], ha: [32, 92] },
    nearHand: { kind: 'grip', a: 0.1 },
    book: { kind: 'open', at: [52, 88], a: 0 },
    far: { s: [76, 76], el: [88, 104], ha: [72, 92] },
    farHand: { kind: 'grip', a: -0.1 },
  },
  // 2 arkasından kopyası çıkar, onun yerine dinler; kendisi saatine bakar
  { ...TIME, dx: -8, crew: [STANDIN] },
  // 3 ikisi ajandayı aynı anda kapatır
  { ...CLAP, dx: -8, crew: [{ ...CLAP, dx: 27, dy: -2 }] },
  // 4 üçü aynı anda saate bakar
  {
    ...TIME,
    crew: [
      { ...TIME, dx: -31, dy: -3 },
      { ...TIME, dx: 31, dy: -3 },
    ],
  },
  // 5 kaçınılmaz olan: hafta sayfası, son iki gün kırmızı çember içinde
  {
    head: [0, -2],
    brows: [0, -2],
    near: { s: [29, 76], el: [15, 102], ha: [25, 90] },
    nearHand: { kind: 'grip', a: 0.1 },
    book: { kind: 'week', at: [52, 85], a: 0 },
    far: { s: [76, 76], el: [90, 104], ha: [80, 93] },
    farHand: { kind: 'grip', a: -0.1 },
  },
  // 6–7 söz: kalem havada, sesi hiç yükselmez; iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): Scene => ({
    head: [0, i ? 0 : -1],
    mouth,
    brows: [0, i ? 0 : -1],
    near: HUG,
    book: { kind: 'arm' },
    far: { s: [76, 76], el: [90, 101], ha: [91, i ? 77 : 75] },
    farHand: { kind: 'pen', a: 0.05 },
  })),
];

export const MEHMET_FIGURE_FRAMES: Record<string, () => MehmetFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`mehmetf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (okur → kopyası dinler), imza hareketi, söz (iki ağız karesi). */
export const MEHMET_FIGURE_USE = { idle: [0], listen: [1, 2], move: [3, 4, 5], talk: [6, 7] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const MEHMET_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.dx ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  41 + (o.dy ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
