import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Ajan Mehmet v3 (Cenk 2026-12-22: buz gibi olsun): siyah takımlı ajan. Kayıt `art/hero-looks.ts`'te; kare adları,
 * sayıları, tuval ve çapa v2 ile aynı.
 * Kimlik: müdür; simsiyah, jilet gibi takım, bembeyaz gömlek, ince siyah kravat ve gümüş iğnesi, içeride bile çıkmayan dar
 * siyah gözlük (camda tek soğuk yansıma), kulağından yakasına inen kıvrık kablo, kısa düzgün koyu saç. Dimdik durur,
 * eli önünde ya da kravatındadır; yüzünde en çok bir kaş oynar. Siyah, zeminde kaybolmasın: omuz, yaka ve ütü çizgisi
 * soğuk gri ışıkla okunur.
 *
 * Mağaza kuralı: yalnız "siyah takımlı ajan" arketipi. Yüz (köşeli çene, düz alın çizgisi) kimseye benzetilmez, yeşil kod
 * yağmuru ve geriye yatarak mermi kaçırma pozu yok. Mermiyi ayakkabısını bağlamak için eğilince atlatır.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`mehmet_idle_0`…). Yürürken başı oynamaz.
 * Kopya da siyah takımlı ve gözlüklüdür, yalnız teni ve gömleği soluktur: `kopya_*` kareleri gri çizilir (oyun
 * `0x9fb8ff` tint ve alfa verir), `mehmet_attack` içindeki kopyada aynı tint gömülüdür.
 *
 * Büyük figür 120×92 (`mehmetf_0..7`): bekleyiş, boss'u dinleme (parmağı kulaklıkta → iki kopyasıyla kıpırdamadan), imza
 * (üçü aynı anda kravatını düzeltir → gözlüğünü tek parmakla iter → ellerini bağlar), söz. Görsellerde yazı ve logo yok.
 */

/** simsiyah kumaş: gövde neredeyse kontur kadar koyu, ışık alan kenar soğuk gri */
const SUIT = tones('#06070a', '#0c0d12', '#13151c', '#1c1f29', '#465169', '#9aa8c0');
const PANTS = tones('#06070a', '#0b0c11', '#11131a', '#191c25', '#2c3447', '#66748f');
const PANTS_FAR = tones('#050609', '#090a0e', '#0e1015', '#14161d', '#1e2330', '#2c3447');
const SHIRT = tones('#8790a8', '#b1b9cc', '#dbe0ea', '#fdfdfb', '#ffffff', '#ffffff');
const SHOE = tones('#050609', '#0a0b0f', '#11131a', '#1c1f29', '#5a6780', '#c3cede');
const SKIN = tones('#7c4333', '#a5664c', '#cb8f6c', '#ecbb95', '#fbd6b4', '#ffecd8');
const RIM = '#9aa8c0',
  LINE = '#465169',
  TIE = '#0c0d12',
  PIN = '#c9d3e2',
  CUFF = '#fdfdfb';

/** harf → renk (baş, yüz, gözlük haritaları) */
const KEY: Record<string, string> = {
  n: '#1a1d27',
  h: '#232733',
  H: '#323848',
  s: '#6b7894',
  L: '#f5cba8',
  S: '#dba27c',
  d: '#b9795a',
  U: '#a06850',
  B: '#1a1c24',
  c: '#a8694c',
  w: '#fffdf8',
  l: '#465169',
  t: '#0c0d12',
  e: '#22120f',
  i: '#6b3d22',
  m: '#87473f',
  r: '#c57068',
  // gözlük: çerçeve, cam, soğuk yansıma
  k: '#08090c',
  K: '#1e2330',
  g: '#d8e8fa',
  b: '#6c82a6',
  W: '#ffffff',
  // kulaklık ve kablosu
  p: '#eef3fa',
  q: '#93a0b8',
  Q: '#566179',
};

type Mouth = 'flat' | 'say';
/** Baş 13×14: kısa, yana taranmış koyu saç, düz alın çizgisi, köşeli çene. Köşe çene altı ortasına göre. */
const HEAD = [
  '...hhhhhhh...',
  '..hHssHHhhh..',
  '.hHssHHHHhhn.',
  '.hHLLLLLLLhn.',
  '.hLLLLLLLLSn.',
  '.hLLLLLLLLSn.',
  '.hLLLLLLLLSS.',
  'dSLLLLLLLSSS.',
  'dSLLLLLSLSSS.',
  '.dSLLLLdSSSS.',
  '..SLLLLLLSSS.',
  '..SLLLLLLSSS.',
  '..SLLLLLSSSS.',
  '...SSSSSSSd..',
];
const HEAD_AT: Pt = [-7, -13];
/** gözlük kayınca altından çıkan göz: ağır kapaklı, umursamaz; köşe baş haritasında (2, 5) */
const EYES = ['...........', '.cccc..ccc.', '.wwei..wei.'];
const EYES_AT: Pt = [2, 5];
/** Güneş gözlüğü: dümdüz üst çubuk kulağa uzanır, dar cam; tek yansıma yakın camda. Köşe baş haritasında (1, 5). */
const GLASS = ['kkkkkkkkkkk', '.kKgbkkKKKk', '..kbKk.kkk.'];
const GLASS_AT: Pt = [1, 5];
/** kalkan tek kaş (yakın), gözlüğün üstünde */
const BROW = ['BBB', '...'];
const BROW_AT: Pt = [4, 3];
/** kulaklık ve yakaya inen kıvrık kablo; köşe baş haritasında (0, 8) */
const EAR = ['p.', '.q', '.Q', '.q', '.Q', '..q'];
const EAR_AT: Pt = [0, 8];
/** köşe baş haritasında (5, 11) */
const MOUTH: Record<Mouth, string[]> = {
  flat: ['.....', '.mmmm'],
  say: ['.mmmm', '.mrm.'],
};
const MOUTH_AT: Pt = [5, 11];
const FRONT = ['lwwtwwl', '.lwtwl.', '.lwtwl.', '..lpl..', '...l...'];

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
  mouth?: Mouth;
  /** gözlüğün yerinden kayması */
  glass?: Pt;
  /** tek kaş havada */
  brow?: boolean;
  hem?: Pt;
  near: Arm;
  far: Arm;
  /** uzak kol gövdenin önünde (kravatta, gözlükte, önde bağlı) */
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
  c.px('#c3cede', fx + 2.4, y - 2, id);
}

/** İki kemikli bacak: jilet gibi ütülü pantolon ayakkabının üstüne iner; ütü çizgisi soğuk gri. */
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
  const id = c.limb(
    far ? PANTS_FAR : PANTS,
    [
      [hip[0], hip[1], 2.4],
      [kn[0], kn[1], 1.95],
      [ax, ay, 1.7],
    ],
    { edge: 'shade' },
  );
  if (!far) c.line(LINE, [[hip[0] + 0.4, hip[1] + 2.4], kn, [ax + 0.3, ay]], id);
}

/** Kol: sol üst kenarı soğuk ışık alır, bilekte bir çizgi beyaz manşet. */
function sleeve(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    u: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
    w: Pt = [ha[0] - u[0] * 2.4, ha[1] - u[1] * 2.4],
    r = far ? 1.8 : 1.95;
  c.ball(SKIN, ha[0], ha[1], 1.7, 1.6, { edge: 'none' });
  c.limb(
    SUIT,
    [
      [s[0], s[1], r + 0.1],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.15],
    ],
    { edge: 'shade', cast: far ? undefined : [1, 0] },
  );
  for (const q of [-0.8, 0.4])
    c.px(CUFF, w[0] + u[0] * 1.3 - u[1] * q - 0.5, w[1] + u[1] * 1.3 + u[0] * q - 0.5);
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
    HEM = HIP + 1.4;
  leg(c, true, T(1.7, HIP), o.feet[1]);
  leg(c, false, T(-1.3, HIP), o.feet[0]);
  const fs = T(3.9, NECK + 2.7),
    ns = T(-4, NECK + 2.8);
  if (!o.front) sleeve(c, fs, o.far, true);
  // ceket: tek düğme kapalı, düz omuz
  const light = (x: number, y: number) => Math.min(4, toneOf((x - X + 0.3) / 7, (y - Y + 18) / 15)),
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
      (x, y) => Math.max(2, light(x, y) - 1),
      { edge: 'shade' },
    );
  // uzak omuz ve etek ucu: ince soğuk ışık
  c.line(RIM, [T(3.4, NECK + 0.6), T(4.4, NECK + 1)], J).line(LINE, [T(4, NECK + 5), T(4.1, HEM - 1)], J);
  // boyun, baş
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [T(0.7, NECK)[0], T(0, NECK + 1)[1], 1.8],
  ]);
  // yaka V'si: bembeyaz gömlek, ince siyah kravat, gümüş iğne, iki yanda yakanın soğuk çizgisi
  FRONT.forEach((row, k) => stampAt(c, [row], ...T(-2.6, NECK + 1 + k)));
  const hxr = Math.round(hd[0]) + HEAD_AT[0],
    hyr = Math.round(hd[1]) + HEAD_AT[1],
    [gx, gy] = o.glass ?? [0, 0];
  stampAt(c, HEAD, hxr, hyr);
  stampAt(c, EYES, hxr + EYES_AT[0], hyr + EYES_AT[1]);
  stampAt(c, MOUTH[o.mouth ?? 'flat'], hxr + MOUTH_AT[0], hyr + MOUTH_AT[1]);
  if (o.brow) stampAt(c, BROW, hxr + BROW_AT[0], hyr + BROW_AT[1]);
  stampAt(c, EAR, hxr + EAR_AT[0], hyr + EAR_AT[1]);
  stampAt(c, GLASS, hxr + GLASS_AT[0] + gx, hyr + GLASS_AT[1] + gy);
  sleeve(c, ns, o.near, false);
  if (o.front) sleeve(c, fs, o.far, true);
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const STAND: [Pt, Pt] = [
  [-2.2, 0],
  [2.8, 0],
];
/** eller önde bağlı */
const CLASP = {
  near: { el: [-1.9, 4.8], ha: [4.6, 9.4] },
  far: { el: [2, 4.8], ha: [-2.2, 9.6] },
  front: true,
} satisfies Partial<MehmetPose>;
/** bir eli kravatta, öteki yanında */
const KNOT: Arm = { el: [-1.4, 4.6], ha: [4.4, 1.6] },
  SIDE: Arm = { el: [1, 5], ha: [1.2, 9.6] };

/** Bekleyiş: dimdik, eller önde; nefesten başka bir şey kıpırdamaz. */
const idleP = (i: number): MehmetPose => ({ feet: STAND, y: pick(i, 0, 0, 1, 1), ...CLASP });
const idleF = (i: number) => mehmetFigure(idleP(i));

/** Yürüyüş: kısa, hızlı, ölçülü adım; kollar iki yanda sarkaç, başı ve omzu oynamaz. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.4, 0], [1.6, 0], [-1.8, 0], [-4.4, 0.6], [-1.4, 2.6], [2.6, 2]),
    s = pick(i, -1, -0.6, 0.4, 1, 0.6, -0.4),
    up = Math.abs(s) * 0.6;
  return mehmetFigure({
    feet: [foot(i), foot(i + 3)],
    lean: 0.4,
    hem: [-0.5 - Math.abs(s) * 0.4, 0],
    near: { el: [-1 + s * 1.1, 4.9], ha: [0.2 + s * 3, 9.6 - up] },
    far: { el: [1.2 - s * 1.1, 4.7], ha: [1.8 - s * 3, 9 - up] },
  });
}

/** Kopya basamakları: takım ve gözlük siyah kalır, ten ve gömlek solar; kontur bir basamak açık. */
const COPY = { ink: 0x4c, ramp: [0x10, 0x1c, 0x2c, 0x62] },
  /** `kopya_*`: oyun ayrıca 0,6 alfa verir */
  COPY_PALE = { ink: 0x2a, ramp: [0x06, 0x0e, 0x18, 0x7a] },
  TINT = [0x9f / 255, 0xb8 / 255, 1];
/** 4×4 sıralı serpme: kopya belirirken ve silinirken dağılır */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Çizimi soğuk kopyaya çevir: parlaklık → gri basamak; `keep` 1 altındaysa serpme ile seyrelir. */
function photocopy(c: MehmetFrame, tint: boolean, keep: number | ((x: number, y: number) => number) = 1) {
  const d = c.pixels(),
    { ink, ramp } = tint ? COPY : COPY_PALE;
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
      // koyu kumaşta basamak, ten ve gömlekte yumuşak geçiş (hacim kalsın)
      g =
        d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c
          ? ink
          : v < 96
            ? ramp[v < 16 ? 0 : v < 26 ? 1 : v < 48 ? 2 : 3]
            : Math.round(ramp[3] + ((v - 96) / 159) ** 0.9 * (255 - ramp[3]));
    for (let q = 0; q < 3; q++) d[i + q] = tint ? Math.round(g * TINT[q]) : g;
  }
  return d;
}
const asFrame = (w: number, h: number, pixels: () => Uint8ClampedArray): MehmetFrame => ({ w, h, pixels });
/** Katmanları sırayla (dx kaymış) üst üste koy; ilk katman en arkada. */
function stack(w: number, h: number, layers: { d: () => Uint8ClampedArray; dx?: number }[]) {
  return asFrame(w, h, () => {
    const out = new Uint8ClampedArray(w * h * 4);
    for (const { d, dx = 0 } of layers) {
      const s = d();
      for (let y = 0; y < h; y++)
        for (let x = Math.max(0, dx); x < Math.min(w, w + dx); x++) {
          const i = (y * w + x - dx) * 4;
          if (s[i + 3]) out.set(s.subarray(i, i + 4), (y * w + x) * 4);
        }
    }
    return out;
  });
}

/** Vuruş: gerilir, dümdüz vurur, geri çeker, kravatını düzeltir. Öteki eli vururken bile kravattadır. */
const STRIKE: MehmetPose[] = [
  {
    feet: [
      [-3.4, 0],
      [3.4, 0],
    ],
    lean: -0.6,
    near: KNOT,
    far: { el: [-2.4, 3.6], ha: [2.6, 2.6] },
    front: true,
  },
  {
    feet: [
      [-5, 0.4],
      [4.8, 0],
    ],
    y: 1,
    lean: 2,
    near: KNOT,
    far: { el: [5, 0.2], ha: [10.4, -0.2] },
    hem: [-1.4, -0.4],
    after: (c) => {
      // yumruğun önünde kısa darbe çizgileri
      const [x, y] = [CX + 18.6, MEHMET_FOOT + 1 + 1 + NECK + 2.4];
      c.light((a, b) => {
        const dx = a - x,
          dy = b - y,
          q = Math.hypot(dx, dy);
        return q > 1.6 &&
          q < 5.4 &&
          dx > -1 &&
          (Math.abs(dy) < 0.6 || Math.abs(Math.abs(dy) - Math.abs(dx)) < 0.8)
          ? '#ffffff'
          : null;
      });
    },
  },
  {
    feet: [
      [-5, 0.4],
      [4.8, 0],
    ],
    y: 1,
    lean: 1.6,
    near: KNOT,
    far: { el: [4.6, 1], ha: [9.4, 0.6] },
    hem: [-1, -0.2],
  },
  { feet: STAND, near: KNOT, far: SIDE },
];
const strike = (i: number) => mehmetFigure(STRIKE[i]);

/**
 * Kopyalar: aslı kravatını tutar, kopyası içinden bir adım öne çıkar; ikisi aynı anda aynı hareketi yapar, düşmana
 * değen kopyadır. Sonunda kopya dağılır.
 */
function attackF(i: number): MehmetFrame {
  const step: MehmetPose = {
      feet: [
        [-3, 0.5],
        [4, 0],
      ],
      lean: 0.8,
      near: KNOT,
      far: { el: [0, 4.6], ha: [3.4, 6.6] },
      front: true,
      hem: [-0.6, 0],
    },
    pose = [{ feet: STAND, near: KNOT, far: SIDE }, step, STRIKE[0], STRIKE[1], STRIKE[2], STRIKE[3]][i],
    // aslın ve kopyanın kayması, kopyanın doluluğu
    [x, dx, keep] = [
      [0, 2, 0.55],
      [-2, 6, 1],
      [-6, 7, 1],
      [-6, 7, 1],
      [-5, 7, 0.7],
      [-2, 7, 0.2],
    ][i],
    f = mehmetFigure(pose),
    // darbe çizgisi yalnız değen kopyada
    real = { d: () => mehmetFigure({ ...pose, after: undefined }).pixels(), dx: x },
    copy = { d: () => photocopy(f, true, keep), dx };
  // önce içinden (arkasından) sıyrılır, sonra önüne geçer
  return stack(MEHMET_W, MEHMET_H, i < 2 ? [copy, real] : [real, copy]);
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

/** Vurulma: gözlük bir an yana kayar, altından umursamaz bir göz çıkar; hemen tek parmakla düzeltir. */
function hitF(i: number): MehmetFrame {
  const jolt: MehmetPose = {
    feet: [
      [-3.4, 0],
      [2.8, 1],
    ],
    x: -1,
    lean: -0.8,
    glass: [2, 2],
    near: { el: [-2, 4.4], ha: [-1.2, 8.8] },
    far: { el: [2.4, 4.2], ha: [4.6, 8] },
    hem: [0.6, 0],
  };
  if (i === 0) return flash(mehmetFigure(jolt));
  if (i === 1) return mehmetFigure(jolt);
  return mehmetFigure({
    feet: STAND,
    glass: [1, 0],
    near: { el: [-1, 5], ha: [0, 9.6] },
    far: { el: [4.4, 0.6], ha: [1.6, -6.4] },
    front: true,
  });
}

/** Eğilerek atlatma: ayakkabısını bağlamak için eğilir; mermi tesadüfen üstünden geçer. */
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
  return mehmetFigure(i === 1 ? low : { ...low, brow: true });
}

/** Sırtüstü, cetvel gibi: baş solda, ayakkabı burunları tavanda; kravat göğsünde dümdüz. */
function plank(o: { y?: number; fold?: boolean; glint?: boolean }) {
  const c = new Cel(MEHMET_W, MEHMET_H),
    G = MEHMET_FOOT + 1 - (o.y ?? 0);
  // ayakkabılar dik
  for (const [x, far] of [
    [50.4, 1],
    [52, 0],
  ]) {
    const id = c.ball(SHOE, x, G - 4 - far * 0.6, 1.9, 3.7);
    c.px('#c3cede', x - 0.4, G - 7, id);
  }
  c.limb(PANTS_FAR, [
    [35, G - 4.4, 2.3],
    [49, G - 3.6, 1.8],
  ]);
  const lg = c.limb(
    PANTS,
    [
      [35, G - 3, 2.7],
      [50, G - 2.4, 2],
    ],
    { edge: 'shade' },
  );
  c.line(
    LINE,
    [
      [36, G - 4],
      [49, G - 3.4],
    ],
    lg,
  );
  const J = c.poly(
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
    (x, y) => Math.max(2, toneOf((x - 28) / 14, (y - G + 3.4) / 8) - 1),
    { edge: 'shade' },
  );
  c.line(
    RIM,
    [
      [24, G - 8],
      [30, G - 8],
    ],
    J,
  ).line(
    LINE,
    [
      [31, G - 8],
      [35, G - 7],
    ],
    J,
  );
  // gömlek, kravat, iğne: hepsi yerinde
  c.poly(
    SHIRT,
    [
      [19.6, G - 8],
      [22, G - 8.2],
      [30, G - 5.6],
      [20, G - 3],
    ],
    () => 3,
    { edge: 'none' },
  );
  c.line(TIE, [
    [20, G - 6],
    [28, G - 6],
  ]).px(PIN, 25, G - 6);
  const hx = 7,
    hy = G - 13,
    put = (m: string[], [ex, ey]: Pt) => {
      const w = Math.max(...m.map((r) => r.length));
      stampAt(c, ccw(m), hx + ey, hy + HEAD[0].length - ex - w);
    };
  stampAt(c, ccw(HEAD), hx, hy);
  put(MOUTH.flat, MOUTH_AT);
  put(EAR.slice(0, 6), EAR_AT);
  put(GLASS, GLASS_AT);
  // yakın kol: yanda ya da kravatın üstünde
  if (o.fold) {
    c.limb(
      SUIT,
      [
        [23.6, G - 3.2, 2.1],
        [30.6, G - 1.8, 1.9],
        [30.4, G - 5.2, 1.6],
      ],
      { edge: 'shade' },
    );
    c.ball(SKIN, 28.8, G - 7.4, 2, 1.6);
    c.px(CUFF, 30, G - 7).px(CUFF, 31, G - 7);
  } else {
    c.ball(SKIN, 37, G - 1.8, 1.6, 1.5);
    c.limb(
      SUIT,
      [
        [23.6, G - 3, 2.1],
        [29, G - 2, 1.9],
        [34, G - 1.8, 1.7],
      ],
      { edge: 'shade' },
    );
    c.px(CUFF, 35, G - 3).px(CUFF, 35, G - 2);
  }
  if (o.glint)
    for (const [x, y, k] of [
      [0, 0, 'W'],
      [-1, 0, 'g'],
      [1, 0, 'g'],
      [0, -1, 'g'],
      [0, 1, 'g'],
      [0, -2, 'b'],
      [-2, 0, 'b'],
    ] as const)
      c.px(KEY[k], 13 + x, G - 14 + y);
  return c;
}

/** Yığılma bile düzgün: kravatını tutar, diz çöker, oturur, cetvel gibi uzanır; son işi kravatını düzeltmek. */
function deathF(i: number): MehmetFrame {
  if (i === 0) return mehmetFigure({ feet: STAND, near: KNOT, far: SIDE, glass: [1, 1] });
  if (i === 1)
    return mehmetFigure({
      feet: [
        [-1.6, 0],
        [4.6, 0],
      ],
      x: -1,
      y: 5,
      lean: 0.6,
      near: KNOT,
      far: { el: [2.4, 3.6], ha: [4.4, 7] },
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
      near: KNOT,
      far: { el: [2.6, 4], ha: [5.6, 6.6] },
    });
  return plank({ y: i === 3 ? 2 : 0, fold: i > 4, glint: i === 6 });
}

/** Kopyanın kendi seti (gri): bekleyiş, aynı yürüyüş, aynı vuruş. */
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
  kopya_idle: { n: 2, fps: 2, repeat: -1, f: kopya((i) => idleF(i * 2)) },
  kopya_walk: { n: 6, fps: 10, repeat: -1, f: kopya(walkF) },
  kopya_attack: { n: 4, fps: 12, repeat: 0, f: kopya(strike) },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı; `mehmet_dodge` ve `kopya_*` atlasta yok). */
export const MEHMET_FRAMES: Record<string, () => MehmetFrame> = Object.fromEntries(
  Object.entries(MEHMET_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#6e3f36', '#985f4e', '#bd8a70', '#e2b699', '#f4d2b8', '#ffecdc');
const F_HAND = tones('#96604f', '#b27c65', '#cc987c', '#e8bd9f', '#f6d5bc', '#ffecdc');
const F_SUIT = tones('#050609', '#0b0c11', '#12141b', '#1a1d27', '#272d3d', '#343c50');
const F_LAPEL = tones('#050609', '#0b0c11', '#14161e', '#20242f', '#3a4359', '#8794ae');
const F_HAIR = tones('#08090c', '#0e0f14', '#161820', '#20232d', '#363e50', '#66748f');
const F_TIE = tones('#050609', '#090a0e', '#0e0f15', '#171923', '#2c3345', '#566179');
const F_SHIRT = tones('#7f88a0', '#aab3c6', '#d6dce8', '#fbfcfd', '#ffffff', '#ffffff');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const MEHMET_FIGURE_W = 120,
  MEHMET_FIGURE_H = 92;

type FMouth = 'flat' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 5 px solu, 14 px altı; hep dümdüz */
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['............', '.dddddddddd.', '...rrrrrr...', '....uuuu....'],
  talk: ['.dddddddddd.', '..wwwwwwww..', '..mmmmmmmm..', '..dddddddd..', '....uuuu....'],
  talk2: ['............', '.dddddddddd.', '..dmmmmmmd..', '...rrrrrr...', '....uuuu....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#6a2f2c',
  r: '#bb7565',
  u: '#bd8a70',
  w: '#fffaf0',
  m: '#4a141a',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el biçimi: yumruk (kravatı tutar), elin sırtı (önde bağlı), tek işaret parmağı uzanmış */
type HandKind = 'grip' | 'back' | 'point';
interface FigHand {
  kind: HandKind;
  a?: number;
  k?: number;
}
interface FigPose {
  /** tuvalde yatay kayma (kopyalarla yan yana dururken) */
  dx?: number;
  dy?: number;
  head?: Pt;
  mouth?: FMouth;
  /** tek kaş havada (px) */
  brow?: number;
  far: FigArm;
  near: FigArm;
  farHand?: FigHand;
  nearHand?: FigHand;
  /** yakın el üstte (önde bağlı eller) */
  nearTop?: boolean;
  /** camda parıltı */
  glint?: boolean;
}

/** Büyük el; yerel eksende parmaklar yukarı. Uzak elde işaret parmağı sağda, yakın elde (`flip`) solda. */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand, flip: 1 | -1) {
  const k = h.k ?? 1,
    T0 = turn(at, h.a ?? 0, k),
    N = (x: number, y: number, r: number): Node => [...T0(x * flip, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p);
  c.limb(F_SKIN, [[...wrist, 3.6 * k], N(0, 3, 4 * k)]);
  switch (h.kind) {
    case 'back':
      // parmaklar yan yana, düz
      for (const [x, y, u, v] of [
        [4, -2.4, 3.4, -9],
        [1.6, -3.4, 1, -10.6],
        [-1, -3.4, -1.4, -10.4],
        [-3.4, -2.6, -3.8, -8.6],
      ])
        L(N(x, y, 1.9), N(u, v, 1.6));
      c.limb(F_HAND, [N(-0.2, 2.4, 4.4), N(0.2, -1.4, 4.6)]);
      break;
    case 'point':
      // işaret parmağı uzanır, ötekiler avuçta
      c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.4, -1, 5)]);
      L(N(3.4, -3, 2), N(4.6, -9, 1.9), N(5, -14, 1.6));
      for (const [x, y] of [
        [-4, -2.6],
        [-1.6, -3.4],
        [0.9, -3.2],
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

/** Güneş gözlüğü: tek parça düz üst çubuk, dar köşeli camlar, camlardan yalnız birinde soğuk yansıma. */
function shades(c: Cel, X: number, Y: number, glint: boolean) {
  for (const [x0, x1, near] of [
    [X - 14, X - 2, 1],
    [X + 4, X + 14, 0],
  ])
    for (let y = 0; y < 8; y++)
      for (let x = x0; x <= x1; x++) {
        const cut = y === 7 ? 2 : y === 6 ? 1 : 0;
        if (x < x0 + cut || x > x1 - cut) continue;
        const rim = y === 0 || y === 7 || x === x0 + cut || x === x1 - cut,
          s = x - x0 + y; // çapraz yansıma
        c.px(
          rim
            ? '#07080b'
            : near && (s === 6 || s === 7) && y < 6
              ? '#dcebfb'
              : near && s === 9 && y < 6
                ? '#6c82a6'
                : y > 4
                  ? '#232937'
                  : '#12141c',
          x,
          Y + y,
        );
      }
  // üst çubuğun ince ışığı, köprü, sap
  c.line('#4b566e', [
    [X - 13, Y - 1],
    [X + 13, Y - 1],
  ]);
  c.line('#07080b', [
    [X - 14, Y],
    [X + 14, Y],
  ]).line('#07080b', [
    [X - 1, Y + 1],
    [X + 3, Y + 1],
  ]);
  for (const y of [0, 1])
    c.line('#07080b', [
      [X - 15, Y + y],
      [X - 17, Y + y + 1],
    ]);
  if (!glint) return;
  // dört kollu soğuk parıltı
  const gx = X - 11,
    gy = Y + 1;
  for (let k = -6; k <= 6; k++) {
    const q = Math.abs(k),
      col = q < 3 ? '#ffffff' : q < 5 ? '#d8e8fa' : '#8fa6c8';
    c.px(col, gx + k, gy).px(col, gx, gy + k);
  }
  c.box('#ffffff', gx - 1, gy - 1, 3, 3);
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
  const arm = (A0: FigArm, r: number, hand: FigHand | undefined, flip: 1 | -1) => {
    const A = { s: M(A0.s), el: M(A0.el), ha: M(A0.ha) },
      d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      u: Pt = [(A.ha[0] - A.el[0]) / d, (A.ha[1] - A.el[1]) / d],
      w: Pt = [A.ha[0] - u[0] * 9, A.ha[1] - u[1] * 9];
    // beyaz manşet: ceketin ucundan bir parmak taşar
    c.limb(F_SHIRT, [[w[0] - u[0] * 1.4, w[1] - u[1] * 1.4, r * 0.72]]);
    const id = c.limb(
      F_SUIT,
      [
        [...A.s, r],
        [...A.el, r * 0.92],
        [w[0] - u[0] * 5, w[1] - u[1] * 5, r * 0.8],
      ],
      { edge: 'shade', cast: [1, 2] },
    );
    c.crease(id, -1, [
      [A.el[0] - r * 0.5, A.el[1] + 1],
      [A.el[0] + r * 0.6, A.el[1] - 2],
    ]);
    if (hand) bigHand(c, A.ha, [w[0] + u[0] * 5, w[1] + u[1] * 5], hand, flip);
  };
  // gömlek, ince siyah kravat, gümüş iğne
  const tee = c.poly(F_SHIRT, [T(42, 62), T(64, 62), T(60, 104), T(47, 104)], (x) =>
    x > T(58, 0)[0] || x < T(46, 0)[0] ? 2 : 3,
  );
  c.crease(tee, -1, [T(46, 74), T(48, 84)]).crease(tee, -1, [T(60, 74), T(58, 84)]);
  const tie = c.poly(
    F_TIE,
    [T(50, 71.4), T(56, 71.4), T(54.8, 76.4), T(56.4, 98), T(53, 103), T(49.6, 98), T(51.2, 76.4)],
    (x) => (x < T(52, 0)[0] ? 4 : 3),
    { cast: [1, 1] },
  );
  c.crease(tie, 1, [T(51, 72), T(53, 75)]).crease(tie, -2, [T(51, 76), T(55, 76)]);
  c.line('#8f9bb3', [T(51.6, 82), T(54.6, 82)], tie).px('#eef3fa', ...T(51.6, 82), tie);
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-6.4, 14), H(8, 14), T(60, 66), T(53, 72), T(45.6, 66)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-7, 16 + k), H(9, 16 + k)]);
  }
  // gömlek yakası: iki sivri uç, kusursuz simetri
  c.poly(F_SHIRT, [T(44.4, 61), T(47, 63), T(52.6, 72), T(47, 78), T(42.8, 68)], (x) =>
    x < T(46, 0)[0] ? 3 : 4,
  );
  c.poly(F_SHIRT, [T(61.6, 61), T(59, 63), T(53.4, 72), T(59, 78), T(63.2, 68)], () => 3);
  // ceket: düz omuz, tek sıra kapalı, desensiz siyah
  const body = (x: number, y: number) => Math.min(4, toneOf((x - T(48, y)[0]) / 34, (y - 88 - DY) / 46));
  const L = c.poly(
      F_SUIT,
      [T(43.4, 63), T(33, 65.6), T(26, 68.4), T(23, 78), T(25, 117), T(54, 117), T(52, 103), T(46, 82)],
      body,
      { edge: 'shade', cast: [2, 1] },
    ),
    R = c.poly(
      F_SUIT,
      [T(62.4, 63), T(73, 65.6), T(79.6, 68.4), T(82, 78), T(80, 117), T(52, 117), T(54, 103), T(60, 82)],
      body,
      { edge: 'shade' },
    );
  // omuz çizgisi: iki yanda soğuk ışık
  c.line('#9aa8c0', [T(42, 64), T(34, 66)], L).line('#66748f', [T(33, 67), T(27, 69)], L);
  c.line('#9aa8c0', [T(65, 64), T(73, 66)], R).line('#66748f', [T(74, 67), T(79, 69)], R);
  // yaka: jilet kenarı
  const lapel = (p: Pt[], t: number) => c.poly(F_LAPEL, p, () => t, { edge: 'shade', cast: [1, 2] });
  const LL = lapel(
      [T(43.4, 61), T(38, 64.4), T(34, 77), T(39, 79), T(36.6, 82.6), T(51.6, 105), T(46.4, 80)],
      3,
    ),
    LR = lapel(
      [T(62.6, 61), T(68, 64.4), T(71.4, 76), T(66.8, 78.6), T(69, 82), T(54.4, 105), T(59.6, 80)],
      3,
    );
  c.line('#7685a1', [T(38, 65), T(34, 77), T(39, 79), T(37, 83), T(51, 104)], LL);
  c.line('#4b566e', [T(68, 65), T(71, 76), T(67, 79), T(69, 82), T(55, 104)], LR);
  c.line('#4b566e', [T(44, 63), T(47, 80), T(51, 98)], LL);
  // kulaklar, yüz: köşeli çene
  c.ball(F_SKIN, ...H(-15, 3), 2.8, 4.8);
  c.ball(F_SKIN, ...H(14.8, 3), 2.1, 4.4);
  c.poly(
    F_SKIN,
    [
      H(-14, -8),
      H(-14.4, 3),
      H(-13.8, 12),
      H(-12, 18),
      H(-6.4, 21.8),
      H(1, 22.4),
      H(8.4, 21.4),
      H(12.6, 17),
      H(14.2, 9),
      H(14.8, 1),
      H(14.2, -8),
      H(9, -16),
      H(0, -18),
      H(-9, -16),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 11.6 - Math.max(0, v - 6) * 0.5 || v > 20.4 || (v > 16 && u > 6)
        ? 2
        : ((u + 6) / 5) ** 2 + ((v + 10) / 2.2) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  // yanak çukuru: ifadesiz, keskin
  c.line('#cf9f84', [
    [X - 12, Q + 9],
    [X - 9, Q + 14],
  ]).line('#985f4e', [
    [X + 11, Q + 9],
    [X + 9, Q + 14],
  ]);
  // kısa koyu saç: yana taranmış, alın çizgisi dümdüz
  const hair = c.poly(
    F_HAIR,
    [
      H(-15.4, 0),
      H(-15.8, -7),
      H(-14.4, -14.6),
      H(-9, -20.4),
      H(0, -22.6),
      H(9, -20.8),
      H(14.4, -15.4),
      H(16, -7),
      H(15.6, 0),
      H(13.8, 0),
      H(13.4, -9),
      H(13, -11),
      H(10.6, -13.4),
      H(4, -14),
      H(-5, -14),
      H(-10.4, -13.4),
      H(-12.6, -11),
      H(-13, -9),
      H(-13.4, 0),
    ],
    (x, y) => Math.min(4, toneOf(((x - hx + 1) / 18) * 0.95, (y - hy + 13) / 13)),
    { cast: [0, 1] },
  );
  // ayrık ve tarak izleri; tepede tek şerit soğuk ışık
  c.line('#08090c', [H(-7, -14), H(-6, -20)], hair);
  for (const x of [-2, 2, 6, 9.6]) c.crease(hair, -1, [H(x - 2, -20.4 + x * 0.12), H(x + 1, -14)]);
  c.line('#66748f', [H(-4, -20), H(3, -20.4)], hair).line('#4b566e', [H(-4, -19), H(1, -19)], hair);
  // burun
  c.line('#bd8a70', [
    [X + 3, Q + 2],
    [X + 4, Q + 9],
  ]).line('#ffecdc', [
    [X + 1, Q + 3],
    [X + 1, Q + 6],
  ]);
  c.px('#6e3f36', X - 1, Q + 10)
    .px('#985f4e', X, Q + 10)
    .px('#bd8a70', X + 1, Q + 11)
    .px('#985f4e', X + 2, Q + 10)
    .px('#6e3f36', X + 3, Q + 10)
    .px('#985f4e', X + 4, Q + 9);
  c.stamp(X - 5, Q + 14, F_MOUTH[o.mouth ?? 'flat'], MOUTH_KEY);
  // kalkan tek kaş (uzak); öteki gözlüğün arkasında kalır
  const b = o.brow ?? 0;
  if (b)
    for (const d of [0, 1])
      c.line(d ? '#1a1c24' : '#14161d', [
        [X + 4, Q - 9 - b + d],
        [X + 9, Q - 10 - b + d],
        [X + 13, Q - 9 - b + d],
      ]);
  shades(c, X, Q - 6, !!o.glint);
  // kulaklık: kulakta siyah tıpa, enseden yakaya inen halka halka kablo (gümüş gri, kısa)
  for (let k = 0; k < 18; k++) {
    const x = X - 16 + Math.round(k * 0.24),
      y = Q + 7 + k;
    [
      ['#c9d3e2', '#93a0b8', '#566179'],
      ['#3a4359', '#2c3345', '#1a1d27'],
    ][k & 1].forEach((col, j) => c.px(col, x + j, y));
  }
  c.ball(F_TIE, ...H(-14.8, 4), 2.6, 2.8);
  c.px('#8fd6ff', X - 15, Q + 3);
  // kollar, eller
  if (o.nearTop) {
    arm(o.far, 7.6, o.farHand, 1);
    arm(o.near, 7.8, o.nearHand, -1);
  } else {
    arm(o.near, 7.8, o.nearHand, -1);
    arm(o.far, 7.6, o.farHand, 1);
  }
  return c;
}

/** Soğuk kenar ışığı: sağ kenarda gümüş, solda sönük; siyah takım koyu zeminde kaybolmaz. */
const rim = (c: Cel): MehmetFrame =>
  asFrame(c.w, c.h, () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c,
      put = (i: number, r: number, g: number, b: number) => {
        // yalnız koyu kumaş ve saç; ten ve gömlek kendi ışığını taşır
        if (s[i] <= s[i + 2] && s[i] < 0x70) [d[i], d[i + 1], d[i + 2]] = [r, g, b];
      };
    for (let y = 0; y < c.h; y++)
      for (let x = 2; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        if (!s[i + 3] || ink(i)) continue;
        if (ink(i + 4) && !s[i + 11]) put(i, 0x9a, 0xa8, 0xc0);
        else if (ink(i - 4) && !s[i - 5]) put(i, 0x56, 0x63, 0x7d);
      }
    return d;
  });

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe). */
const CROP: Pt = [13, 6];
interface Scene extends FigPose {
  /** arkadaki kopyalar (önce çizilen en arkada) */
  crew?: FigPose[];
}
/** Kopya kare kenarına yaklaştıkça seyrelir: kenarda kesik görünmez. */
const edgeFade = (x: number) => Math.min(1, Math.min(x - CROP[0] - 1, CROP[0] + MEHMET_FIGURE_W - 2 - x) / 5);
const frame = (o: Scene): MehmetFrame => {
  const all = stack(DRAW_W, DRAW_H, [
    ...(o.crew ?? []).map((q) => ({ d: () => photocopy(rim(mehmetBig(q)), true, edgeFade) })),
    { d: () => rim(mehmetBig(o)).pixels() },
  ]);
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
/**
 * Üç Mehmet: iki yanda, bir adım geride kopyaları; hepsi aynı anda aynı pozda. Aralık 27 px: 390 px telefonda iki yüz de
 * kadrajda kalır. Kopyanın uzak dirseği gövdeye yakın, sağ kenara sığar.
 */
const trio = (p: FigPose): Scene => {
  const q: FigPose = { ...p, dy: -3, far: { ...p.far, el: [p.far.el[0] - 6, p.far.el[1]] } };
  return {
    ...p,
    crew: [
      { ...q, dx: -27 },
      { ...q, dx: 27 },
    ],
  };
};

/** eller önde bağlı */
const CLASPED: FigPose = {
  near: { s: [29, 76], el: [20.5, 101], ha: [47, 93] },
  nearHand: { kind: 'back', a: 1.75 },
  far: { s: [76, 76], el: [86, 101], ha: [59, 94] },
  farHand: { kind: 'grip', a: -1.2 },
  nearTop: true,
};
/** yakın kol yanda, dümdüz (el kadraj dışında) */
const DOWN: FigArm = { s: [29, 76], el: [20.5, 100], ha: [23, 126] };
const FIG_POSES: Scene[] = [
  // 0 bekleyiş: dimdik, eller önde
  { ...CLASPED, head: [0, -1] },
  // 1 boss konuşurken: parmağı kulaklıkta, dinliyor
  {
    head: [0, -1],
    near: { s: [29, 76], el: [17, 88], ha: [31, 57] },
    nearHand: { kind: 'point', a: 0.75 },
    far: { s: [76, 76], el: [84, 101], ha: [82, 126] },
  },
  // 2 kopyaları gelmiş: üçü kıpırdamadan dinler
  trio({ ...CLASPED, head: [0, -1] }),
  // 3 üçü aynı anda kravatını düzeltir
  trio({
    head: [0, -1],
    near: { s: [29, 76], el: [21, 102], ha: [46, 91] },
    nearHand: { kind: 'grip', a: 0.7, k: 0.95 },
    far: { s: [76, 76], el: [87, 100], ha: [60, 76] },
    farHand: { kind: 'grip', a: -0.7, k: 0.95 },
  }),
  // 4 üçü aynı anda gözlüğünü tek parmakla iter
  trio({
    head: [0, 0],
    near: DOWN,
    far: { s: [76, 76], el: [88, 90], ha: [64, 50] },
    farHand: { kind: 'point', a: -0.95 },
  }),
  // 5 eller yeniden önde; camda parıltı, tek kaş havada
  trio({ ...CLASPED, head: [0, -1], glint: true, brow: 1 }),
  // 6–7 söz: eli kravatında, sesi hiç yükselmez; iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): Scene => ({
    head: [0, i ? 0 : -1],
    mouth,
    brow: i ? 0 : 1,
    near: DOWN,
    far: { s: [76, 76], el: [87, 101], ha: [59, 82] },
    farHand: { kind: 'grip', a: -0.9, k: 0.95 },
  })),
];

export const MEHMET_FIGURE_FRAMES: Record<string, () => MehmetFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`mehmetf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (kulaklık → üçü dinler), imza hareketi, söz (iki ağız karesi). */
export const MEHMET_FIGURE_USE = { idle: [0], listen: [1, 2], move: [3, 4, 5], talk: [6, 7] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const MEHMET_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.dx ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  41 + (o.dy ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
