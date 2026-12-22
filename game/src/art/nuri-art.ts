import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Don Juan Nuri v2 (Cenk 2026-12-22: "tüm karakterleri böyle çizelim"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik (bugünkü kareler + `ui/heroArt.ts nuri()`): tamamen kel, uçları kıvrık ince bıyık, yakası açık pembe gömlek,
 * altın zincir, krem pantolon, kahve loafer, kırmızı gül. Mizah kendine hayranlığından: her kare bir sahne selamı.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`nuri_idle_0`…). Duruşu: göğüs önde, el belde, gül
 * havada; yürürken seyirci selamlar. Saldırı = gül: koklar, omuzdan bilek hareketiyle atar, kollar açık alkış bekler.
 * Yığılınca sırtüstü yatar, gülü göğsüne diker, tek gözle alkış var mı diye bakar.
 *
 * Büyük figür 120×92 (`nurif_0..8`): bekleyiş; boss konuşurken telefon kamerasında bıyığını düzeltir, sözün onda
 * olduğunu fark eder; imza (koklar, gülü uzatır, kendi kendine eğilir, kendi üstüne yaprak saçar); söz (gül mikrofon).
 * Telefonda yazı ve uygulama arayüzü yok: arkası, sonra yalnız kendi görüntüsü.
 */

const SHIRT = tones('#5a1f38', '#94405c', '#b25574', '#cf7391', '#ec9cb3', '#ffd0dd');
const SHIRT_FAR = tones('#5a1f38', '#803550', '#9c4866', '#b85f7e', '#d5829d', '#ec9cb3');
const PANTS = tones('#7a705a', '#aba38c', '#cdc6b4', '#ebe6d8', '#fbf9f0', '#ffffff');
const PANTS_FAR = tones('#6d644f', '#968d76', '#b4ac97', '#cdc6b4', '#e2dccb', '#f4f0e4');
const SHOE = tones('#2e190d', '#45280f', '#5f3820', '#7a4a2c', '#96623c', '#b07a50');
const SKIN = tones('#84452f', '#ad6748', '#d08f66', '#efb98f', '#ffd8b4', '#ffecd4');
const RED = tones('#5e1022', '#8e1f33', '#b52a42', '#d63a52', '#f26a78', '#ffb0b4');
const STEM = '#3aa865',
  STEM_D = '#1f6a3e',
  GOLD = '#e6b422',
  GOLD_H = '#ffe27a',
  PINK = '#ff5d8f';

/** harf → renk (baş, yüz haritaları) */
const KEY: Record<string, string> = {
  Q: '#fff6e6',
  P: '#ffe2c4',
  L: '#f8c8a0',
  S: '#e2a47a',
  d: '#c17f5a',
  D: '#96573f',
  B: '#3b2616',
  M: '#3b2616',
  l: '#2a1710',
  w: '#fffdf8',
  e: '#22120f',
  i: '#6b3d22',
  m: '#8a3a38',
  r: '#d3706c',
  v: '#d99a70',
};

type Eyes = 'smug' | 'shut' | 'joy' | 'peek' | 'keen' | 'wide' | 'rest' | 'spy';
type Mouth = 'smirk' | 'grin' | 'shout' | 'flat' | 'none';
/** Baş 13×14: tam kel, sol üstte parıltı, kulak. Köşe çene altı ortasına göre. */
const HEAD = [
  '....LLLLL....',
  '..LPPPLLLSS..',
  '.LPQQPLLLLSS.',
  '.LPQPLLLLLLS.',
  '.LPPLLLLLLLSS',
  '.LLLLLLLLLLSS',
  '.LLLLLLLLLLSS',
  '.SdSLLLLLLLSS',
  '.dLDLLLLLLLSS',
  '..dDLLLLLLSS.',
  '...SLLLLLLSS.',
  '...SLLLLLSS..',
  '...SSLLLSSS..',
  '....dSSSSd...',
];
const HEAD_AT: Pt = [-7, -13];
/** kaş + göz: köşe baş haritasında (4, 2), 9×5 */
const EYES: Record<Eyes, string[]> = {
  smug: ['.....BBB.', '.BBB.....', '.........', '.eee..ee.', '.wei..wi.'],
  shut: ['.BBB..BB.', '.........', '.........', 'l..l.l.l.', '.ll...l..'],
  joy: ['.BBB..BB.', '.........', '.........', '.ll...l..', 'l..l.l.l.'],
  peek: ['.....BBB.', '.BBB.....', '......ee.', 'l..l..we.', '.ll...we.'],
  // sırtüstü: çevrilince sade kalsın diye kaşsız
  rest: ['.........', '.........', '.........', '.lll..ll.'],
  spy: ['.........', '.........', '.....eee.', '.lll..we.', '......we.'],
  keen: ['.........', 'BB.....B.', '..BB.BB..', '.wee..we.', '.wei..wi.'],
  wide: ['.BB...BB.', '.........', '.www..ww.', '.wwe..we.', '.www..ww.'],
};
const EYES_AT: Pt = [4, 2];
/** Bıyık: ince, uçları bir piksel yukarı kıvrık. Köşe (5, 8). */
const STACHE = ['M..d..M', '.MM.MM.'];
const STACHE_AT: Pt = [5, 8];
/** köşe baş haritasında (6, 10) */
const MOUTH: Record<Mouth, string[]> = {
  smirk: ['.....', '...m.', '.mm..'],
  grin: ['mwwwm', '.mmm.'],
  shout: ['.mmm.', '.mrm.', '.mmm.'],
  flat: ['.....', '.mmm.'],
  none: [],
};
const MOUTH_AT: Pt = [6, 10];

interface Arm {
  el: Pt;
  ha: Pt;
}
/** el: yumruk, açık parmaklar (yön rad, 0 = yukarı) */
interface Fingers {
  a: number;
  n?: number;
}
export interface NuriPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  near: Arm;
  far: Arm;
  nearOpen?: Fingers;
  farOpen?: Fingers;
  /** uzak kol gövdenin önünden geçer */
  cross?: boolean;
  /** uzak eldeki gül: sap açısı (0 = yukarı), boyu */
  rose?: { a: number; n?: number };
  /** diz çökme: kalçayı indirir */
  kneel?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const NURI_W = 64,
  NURI_H = 60,
  NURI_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const NURI_ANCHOR = { x: 0.5, y: 44 / NURI_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -13.4,
  NECK = -22;

const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 3, y - 3, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.7) / 3.1,
      ny = (py - y + 0.2) / 2.5;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.7, ny * 0.8) : 0;
  });
  c.line(
    '#2e190d',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
  c.px('#c08a5c', fx + 0.6, y - 2, id);
}

/** İki kemikli bacak: ütülü krem pantolon loafer'ın üstüne iner. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = NURI_FOOT + 1 - foot[1],
    ax = fx - 0.3,
    ay = y - 2.8,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 5.2 * 5.2 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  shoe(c, fx, y);
  const id = c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.4],
    [kn[0], kn[1], 2],
    [ax, ay, 1.8],
  ]);
  // ütü çizgisi
  if (!far)
    c.crease(id, 1, [
      [hip[0] + 0.4, hip[1] + 2],
      [kn[0] + 0.4, kn[1]],
      [ax + 0.2, ay],
    ]);
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}
/** haritayı saat yönünün tersine çevir: tepe sola, yüz yukarı (sırtüstü) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};

/** Gül: elden çıkan sap, yaprak, katmerli gonca. */
function rose(c: Cel, at: Pt, a: number, n = 6) {
  const T = turn(at, a),
    tip = T(0, -n - 1.6);
  c.line(STEM_D, [T(0, 1.6), T(0, 0)]).line(STEM, [T(0, 0), T(0, -n)]);
  c.px(STEM, ...T(1.1, -n * 0.45)).px(STEM_D, ...T(1.9, -n * 0.45 - 0.8));
  const id = c.ball(RED, tip[0], tip[1], 2.7, 2.6),
    x = Math.floor(tip[0]),
    y = Math.floor(tip[1]);
  c.px('#8e1f33', x, y, id)
    .px('#f7848e', x - 1, y - 1, id)
    .px('#8e1f33', x + 1, y - 1, id);
}
/** Dökülen yapraklar: [x, y, büyük mü] */
type Petal = [number, number, (0 | 1)?];
const petals = (P: Petal[]) => (c: Cel) => {
  for (const [x, y, b] of P) {
    c.px('#ff9ca4', x, y).px('#ee5a6c', x + 1, y);
    if (b)
      c.px('#ee5a6c', x + 2, y)
        .px('#d63a52', x, y + 1)
        .px('#d63a52', x + 1, y + 1);
    else c.px('#d63a52', x + 1, y + 1);
  }
};

function sleeve(c: Cel, s: Pt, a: Arm, far: boolean, open?: Fingers) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    ux = (ha[0] - el[0]) / d,
    uy = (ha[1] - el[1]) / d,
    w: Pt = [ha[0] - ux * 1.8, ha[1] - uy * 1.8],
    r = far ? 1.75 : 1.9;
  if (open) {
    // açık el: üç parmak + başparmak
    const T = turn(ha, open.a);
    for (const q of open.n === 1 ? [0] : [-0.45, 0, 0.45]) {
      const [x, y] = [Math.sin(q) * 3.1, -Math.cos(q) * 3.1];
      c.line('#f8c8a0', [T(x * 0.3, y * 0.3), T(x, y)]);
    }
  }
  const id = c.limb(
    far ? SHIRT_FAR : SHIRT,
    [
      [s[0], s[1], r + 0.15],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.15],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  // manşet
  c.px('#ffd0dd', w[0] + uy * 0.8, w[1] - ux * 0.8, id).px('#ec9cb3', w[0] - uy * 0.8, w[1] + ux * 0.8, id);
  c.ball(SKIN, ha[0], ha[1], 1.6, 1.6, { edge: 'none' });
  return ha;
}

export function nuriFigure(o: NuriPose): Cel {
  const c = new Cel(NURI_W, NURI_H),
    X = CX + (o.x ?? 0),
    Y = NURI_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0));
  if (o.kneel) {
    // tek diz yerde: yakın bacak arkaya katlanır, uzak ayak önde basar
    const kx = CX + o.feet[0][0],
      fx = CX + o.feet[1][0],
      g = NURI_FOOT + 1,
      h1 = T(1.6, HIP),
      h0 = T(-1.4, HIP);
    shoe(c, fx, g);
    c.limb(PANTS_FAR, [
      [h1[0], h1[1], 2.4],
      [fx + 0.4, h1[1] + 0.6, 2.1],
      [fx - 0.2, g - 2.8, 1.8],
    ]);
    c.limb(SHOE, [
      [kx - 7.4, g - 1.8, 1.5],
      [kx - 9, g - 2.6, 1.4],
    ]);
    c.limb(PANTS, [
      [h0[0], h0[1], 2.4],
      [kx, g - 2, 2],
      [kx - 5.4, g - 1.8, 1.7],
    ]);
  } else {
    leg(c, true, T(1.6, HIP), o.feet[1]);
    leg(c, false, T(-1.4, HIP), o.feet[0]);
  }
  const fs = T(3.7, NECK + 2.8),
    ns = T(-3.9, NECK + 2.9);
  const farArm = () => {
    if (o.rose) {
      const h: Pt = [fs[0] + o.far.ha[0], fs[1] + o.far.ha[1]];
      rose(c, h, o.rose.a, o.rose.n);
    }
    const h = sleeve(c, fs, o.far, true, o.farOpen);
    // parmaklar sapın önünde
    if (o.rose) c.px(STEM, ...turn(h, o.rose.a)(0, -1.6));
  };
  if (!o.cross) farArm();
  // gövde: pembe gömlek, göğüs önde, bele oturur
  const light = (x: number, y: number) => toneOf((x - X + 0.6) / 8, (y - Y + 18.4) / 15);
  const S = c.poly(
    SHIRT,
    [
      T(-1.6, NECK),
      T(-3.8, NECK + 0.4),
      T(-5.2, NECK + 2.2),
      T(-4.4, NECK + 6),
      T(-3.7, HIP + 1.4),
      T(3.7, HIP + 1.4),
      T(4.7, NECK + 5.6),
      T(5, NECK + 2.2),
      T(4.2, NECK + 0.4),
      T(2.7, NECK),
    ],
    light,
    { cast: [0, 1] },
  );
  c.crease(S, -1, [T(-3.7, HIP + 0.8), T(3.7, HIP + 0.8)]);
  c.crease(S, -1, [T(1.5, NECK + 5), T(1.3, HIP + 1)]);
  // boyun + açık yakada ten
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [T(0.7, NECK)[0], T(0, NECK + 1)[1], 1.8],
  ]);
  c.poly(SKIN, [T(-1.4, NECK + 0.2), T(3.4, NECK + 0.2), T(1.5, NECK + 5)], (x) => (x > X + 1.8 ? 2 : 3), {
    edge: 'none',
  });
  // yaka uçları, zincir
  c.line('#ffd0dd', [T(-1.8, NECK + 0.6), T(-0.6, NECK + 3)]).line('#ec9cb3', [
    T(3.6, NECK + 0.6),
    T(2.9, NECK + 2.6),
  ]);
  c.px(GOLD, ...T(0, NECK + 2))
    .px(GOLD, ...T(1, NECK + 3))
    .px(GOLD_H, ...T(1.4, NECK + 3.9))
    .px(GOLD, ...T(2.2, NECK + 2.6));
  const hx = Math.round(hd[0]) + HEAD_AT[0],
    hy = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, hx, hy);
  stampAt(c, EYES[o.eyes ?? 'smug'], hx + EYES_AT[0], hy + EYES_AT[1]);
  stampAt(c, STACHE, hx + STACHE_AT[0], hy + STACHE_AT[1]);
  stampAt(c, MOUTH[o.mouth ?? 'smirk'], hx + MOUTH_AT[0], hy + MOUTH_AT[1]);
  sleeve(c, ns, o.near, false, o.nearOpen);
  if (o.cross) farArm();
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
/** el belde: dirsek geride, arada boşluk */
const AKIMBO: Arm = { el: [-4.6, 3.6], ha: [-0.6, 7.6] },
  FAR: Arm = { el: [3, 3.6], ha: [6.4, 0.6] };

/** Bekleyiş: el belde, göğüs önde, gül parmakta döner; üçüncü karede gözünü kapatıp kendini beğenir. */
const idleF = (i: number) =>
  nuriFigure({
    feet: [
      [-3.2, 0],
      [4.8, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    lean: -0.8,
    eyes: pick<Eyes>(i, 'smug', 'smug', 'shut', 'smug'),
    near: AKIMBO,
    far: { el: FAR.el, ha: [6.4, pick(i, 0.6, 0.2, -0.4, 0.2)] },
    rose: { a: pick(i, 0.1, 0.2, 0.32, 0.2) },
  });

/** Yürüyüş: podyum adımı; göğüs önde, yakın el seyirciye selam verir. */
function walkF(i: number) {
  const foot = (j: number): Pt => pick<Pt>(j, [5, 0], [1.6, 0], [-2, 0], [-4.8, 0.6], [-1.6, 3], [3, 2.6]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i);
  return nuriFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: pick(i, -0.4, -0.8, -1.2),
    head: [-0.2, 0],
    near: { el: [-4, 2.6], ha: [pick(i, -6.6, -6.2, -5.8, -5.6, -5.8, -6.2), -1.8 + lag * 0.4] },
    nearOpen: { a: pick(i, -0.5, -0.3, -0.05, 0.15, -0.05, -0.3) },
    far: { el: [3.2, 4], ha: [pick(i, 7, 7.2, 7.4, 7.4, 7.2, 7), 1.6 + lag * 0.6] },
    rose: { a: pick(i, 0.1, 0.18, 0.28, 0.28, 0.18, 0.1) },
  });
}

/** Gül izi: zarif kavis, ucu pembe beyaz. */
const arc = (c: Cel, from: Pt, to: Pt, h: number, t0 = 0) =>
  c.light((x, y) => {
    const t = (x - from[0]) / (to[0] - from[0]);
    if (t < t0 || t > 1) return null;
    const v = y - (from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * h),
      r = 0.5 + t * 0.9;
    return Math.abs(v) < r ? (Math.abs(v) < r * 0.45 && t > 0.4 ? '#ffffff' : '#ffb3c8') : null;
  });

/** Gül atışı: koklar, omuz üstüne gerer, bilekten bırakır, kollar açık alkış bekler, tek gözle bakar. */
function attackF(i: number) {
  const P: NuriPose[] = [
    // kokla
    {
      feet: [
        [-3, 0],
        [3.6, 0],
      ],
      lean: -0.6,
      head: [0.4, 0],
      eyes: 'shut',
      mouth: 'none',
      near: { el: [-3.4, 3.4], ha: [1.4, 4.4] },
      far: { el: [3.4, 3.4], ha: [4.4, -0.4] },
      cross: true,
      rose: { a: -0.35, n: 3 },
    },
    // ger: gül yakın omzun üstünde, parmak ucunda
    {
      feet: [
        [-3.4, 0],
        [4.4, 2],
      ],
      x: -1,
      lean: -2.8,
      eyes: 'smug',
      near: { el: [-3.8, 3], ha: [-6.4, 6] },
      nearOpen: { a: -2.2 },
      far: { el: [0.4, 3.6], ha: [-7, -0.4] },
      cross: true,
      rose: { a: -0.75, n: 5 },
    },
    // bırak: kol uzanır, bilek düşer
    {
      feet: [
        [-6, 0.6],
        [5.6, 0],
      ],
      x: 1,
      lean: 2.4,
      eyes: 'keen',
      mouth: 'grin',
      near: { el: [-4.4, 1], ha: [-8.4, -1.6] },
      nearOpen: { a: -1.2 },
      far: { el: [4.6, -0.6], ha: [9.4, -2.6] },
      farOpen: { a: 2.1 },
      under: (c) => arc(c, [36, 20], [54, 21], 5),
      after: (c) => {
        rose(c, [50, 23.5], 1.15, 5);
        petals([
          [45, 14],
          [49, 32],
        ])(c);
      },
    },
    // takip: gül gitti, yapraklar kalır
    {
      feet: [
        [-6, 0.8],
        [5.6, 0],
      ],
      x: 1,
      lean: 2,
      eyes: 'smug',
      mouth: 'grin',
      near: { el: [-4.4, 0.6], ha: [-8.6, -2.4] },
      nearOpen: { a: -1.1 },
      far: { el: [4.6, 0], ha: [9.2, -0.6] },
      farOpen: { a: 2.4 },
      under: (c) => arc(c, [40, 17], [58, 19], 4, 0.6),
      after: petals([
        [50, 17, 1],
        [46, 13],
        [54, 30],
      ]),
    },
    // alkış bekler: kollar iki yana, gözler kapalı
    {
      feet: [
        [-3.4, 0],
        [4.2, 0],
      ],
      lean: -1.6,
      y: -1,
      eyes: 'joy',
      mouth: 'grin',
      near: { el: [-5, 0.8], ha: [-9, -3.4] },
      nearOpen: { a: -0.7 },
      far: { el: [4.8, 0.6], ha: [8.8, -3.6] },
      farOpen: { a: 0.7 },
      after: petals([
        [49, 31],
        [54, 24],
      ]),
    },
    // tek gözünü açar: alkış geldi mi?
    {
      feet: [
        [-3.4, 0],
        [4.2, 0],
      ],
      lean: -1.2,
      eyes: 'peek',
      mouth: 'smirk',
      near: { el: [-5, 1.4], ha: [-8.8, -2] },
      nearOpen: { a: -0.8 },
      far: { el: [4.8, 1.2], ha: [8.6, -2.2] },
      farOpen: { a: 0.8 },
      after: petals([[52, 39]]),
    },
  ];
  return nuriFigure(P[i]);
}

export interface NuriFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): NuriFrame => ({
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

/** Vurulma: önce gülü korur (kendini değil), sonra gömleğinin yakasını düzeltir. */
function hitF(i: number): NuriFrame {
  const recoil: NuriPose = {
    feet: [
      [-5.4, 0],
      [4, 1.2],
    ],
    x: -1.4,
    lean: -3,
    eyes: 'wide',
    mouth: 'shout',
    near: { el: [-4.4, 1], ha: [-7.6, -2.6] },
    nearOpen: { a: -0.6 },
    far: { el: [3.4, 0.4], ha: [6, -4.4] },
    rose: { a: 0.2, n: 6 },
  };
  if (i === 0) return flash(nuriFigure(recoil));
  if (i === 1)
    return nuriFigure({
      ...recoil,
      after: petals([
        [50, 11, 1],
        [54, 19],
        [47, 27],
      ]),
    });
  return nuriFigure({
    feet: [
      [-3.4, 0],
      [4.2, 0],
    ],
    lean: -1.4,
    eyes: 'shut',
    mouth: 'flat',
    near: { el: [-4, 3.6], ha: [2.6, 3] },
    far: { el: [3.2, 3], ha: [6.4, -0.8] },
    rose: { a: 0.24 },
    after: petals([[51, 33]]),
  });
}

/** Sırtüstü: baş solda, ayaklar sağda, uzak diz kırık; `clasp`: eller göğüste, gül dimdik. */
function supine(o: {
  y?: number;
  eyes: Eyes;
  mouth?: Mouth;
  legs?: number;
  clasp?: boolean;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(NURI_W, NURI_H),
    G = NURI_FOOT + 1 - (o.y ?? 0),
    k = o.legs ?? 0;
  // ayak ucu yukarı bakar
  const foot = (x: number, y: number) => {
    const id = c.ball(SHOE, x, y, 1.9, 3);
    c.px('#c08a5c', x - 1, y - 1.4, id).line(
      '#2e190d',
      [
        [x + 1.4, y - 2],
        [x + 1.4, y + 2],
      ],
      id,
    );
  };
  // uzak bacak: diz havada
  foot(50 - k * 0.2, G - 3.2 - k * 0.9);
  c.limb(PANTS_FAR, [
    [36, G - 4, 2.4],
    [43, G - 8.4 - k * 0.5, 2.1],
    [48.4 - k * 0.2, G - 3 - k * 0.8, 1.8],
  ]);
  foot(55, G - 3 - k);
  c.limb(PANTS, [
    [36, G - 2.8, 2.6],
    [45, G - 2.6 - k * 0.6, 2.1],
    [53, G - 2.2 - k, 1.8],
  ]);
  const id = c.poly(
    SHIRT,
    [
      [19.6, G - 6.4],
      [24, G - 8.6],
      [30, G - 8.4],
      [37, G - 6],
      [38, G - 2.6],
      [37, G],
      [21, G],
      [19, G - 3],
    ],
    (x, y) => toneOf((x - 27) / 14, (y - G + 3.4) / 8),
  );
  c.crease(id, -1, [
    [37, G - 5],
    [37, G - 1],
  ]);
  const hx = 5,
    hy = G - 13;
  stampAt(c, ccw(HEAD), hx, hy);
  const put = (m: string[], [ex, ey]: Pt) => {
    const w = Math.max(0, ...m.map((q) => q.length));
    if (w) stampAt(c, ccw(m), hx + ey, hy + HEAD[0].length - ex - w);
  };
  put(EYES[o.eyes], EYES_AT);
  put(STACHE, STACHE_AT);
  put(MOUTH[o.mouth ?? 'flat'], MOUTH_AT);
  // zincir yana kaymış
  c.px(GOLD, 20, G - 7)
    .px(GOLD_H, 21, G - 6)
    .px(GOLD, 20, G - 5);
  if (o.clasp) {
    rose(c, [29.5, G - 9], 0.04, 7);
    c.limb(SHIRT_FAR, [
      [24, G - 6.6, 1.8],
      [27.4, G - 8.6, 1.7],
    ]);
    c.ball(SKIN, 29.6, G - 9.2, 1.9, 1.7);
    c.limb(
      SHIRT,
      [
        [23.6, G - 4.4, 2],
        [28, G - 3.6, 1.9],
        [30, G - 6.4, 1.6],
      ],
      { edge: 'shade' },
    );
    c.ball(SKIN, 30.2, G - 8.2, 1.8, 1.6, { edge: 'none' });
  } else {
    // kol yana savrulmuş, el havada
    c.limb(SHIRT, [
      [23.6, G - 5, 2],
      [27, G - 10.4, 1.8],
      [31, G - 13, 1.7],
    ]);
    c.ball(SKIN, 32.6, G - 14, 1.6, 1.6);
  }
  o.after?.(c);
  return c;
}

/** Yığılma: el alında bayılma, seyirciye uzanış, diz üstü final, geriye düşüş; gül göğüste, tek göz alkışta. */
function deathF(i: number): NuriFrame {
  if (i === 0)
    return nuriFigure({
      feet: [
        [-3.4, 0],
        [4, 0],
      ],
      x: -0.6,
      lean: -2.6,
      head: [-0.4, 0],
      eyes: 'shut',
      mouth: 'shout',
      near: { el: [-5, -1.6], ha: [-1.4, -8.6] },
      far: { el: [3, 3.4], ha: [-1.6, 3] },
      cross: true,
      rose: { a: 0.5, n: 5 },
    });
  if (i === 1)
    return nuriFigure({
      feet: [
        [-5.6, 0],
        [4.4, 0],
      ],
      x: 0.4,
      y: 1,
      lean: 2,
      eyes: 'wide',
      mouth: 'shout',
      near: { el: [-3.6, 3.6], ha: [1.6, 3.4] },
      far: { el: [4.8, -0.6], ha: [9.2, -3] },
      farOpen: { a: 1.1 },
      after: petals([
        [50, 11, 1],
        [55, 18],
        [46, 8],
        [14, 18],
      ]),
    });
  if (i === 2)
    return nuriFigure({
      feet: [
        [-3.4, 0],
        [6.4, 0],
      ],
      kneel: true,
      y: 6,
      lean: -1.6,
      eyes: 'joy',
      mouth: 'grin',
      near: { el: [-4.8, 0], ha: [-8.6, -4.6] },
      nearOpen: { a: -0.6 },
      far: { el: [4.6, -0.2], ha: [8.4, -4.8] },
      rose: { a: 0.5, n: 6 },
      after: petals([
        [14, 13],
        [27, 8, 1],
        [42, 10],
        [56, 27],
      ]),
    });
  if (i === 3)
    return supine({
      y: 4,
      legs: 9,
      eyes: 'wide',
      mouth: 'shout',
      after: petals([
        [12, 14, 1],
        [26, 9],
        [40, 13],
        [30, 22, 1],
      ]),
    });
  if (i === 4)
    return supine({
      legs: 3,
      eyes: 'rest',
      after: petals([
        [16, 24],
        [28, 17, 1],
        [42, 22],
        [52, 30, 1],
      ]),
    });
  return supine({
    eyes: i === 5 ? 'rest' : 'spy',
    mouth: i === 5 ? 'flat' : 'smirk',
    clasp: true,
    after:
      i === 5
        ? petals([
            [14, 30],
            [38, 30, 1],
            [48, 35],
          ])
        : petals([
            [34, 38],
            [43, 41, 1],
            [23, 40],
            [58, 44],
          ]),
  });
}

export const NURI_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => NuriFrame }
> = {
  nuri_idle: { n: 4, fps: 5, repeat: -1, f: idleF },
  nuri_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  nuri_attack: { n: 6, fps: 14, repeat: 0, f: attackF },
  nuri_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  nuri_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const NURI_FRAMES: Record<string, () => NuriFrame> = Object.fromEntries(
  Object.entries(NURI_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#7d402c', '#a9654a', '#cc8a62', '#eab288', '#fbd0a6', '#ffe8cc');
const F_HAND = tones('#a45f45', '#bd7a57', '#d5966d', '#efb98f', '#fbd0a6', '#ffe8cc');
const F_SHIRT = tones('#6e2943', '#94405c', '#b45776', '#cf7391', '#e593ab', '#ffc6d5');
const F_COLLAR = tones('#8a3a56', '#b45776', '#d9809b', '#f0a5b9', '#ffd0dd', '#ffe8ee');
const F_RED = tones('#5e1022', '#8a1c30', '#b0283f', '#d63a52', '#ee6272', '#ff9ca4');
const F_GREEN = tones('#123d24', '#1f5a35', '#2e8a55', '#3aa865', '#6fd08f', '#a8ecbe');
const F_DARK = tones('#0b0c12', '#14161f', '#23273a', '#363c54', '#59628a', '#a5b0d8');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const NURI_FIGURE_W = 120,
  NURI_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#1c100c',
  c: '#b8704f',
  v: '#d9986f',
  w: '#fffaf0',
  W: '#d5cbd0',
  E: '#1d0d0b',
  I: '#4c2917',
  i: '#85502c',
  g: '#ffffff',
  u: '#c98a62',
};
type FEyes = 'cool' | 'left' | 'wide' | 'shut' | 'charm' | 'peek';
/** [yakın göz 11 px, uzak göz 10 px] */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  // ağır kapaklı, kendinden emin
  cool: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.WwEgEEwwl.',
      '.wwEEIiwv..',
      '..wwIiwv...',
      '...uuuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.wEgEEwwl.',
      '.wEEIiwv..',
      '..wIiwv...',
      '...uuu....',
    ],
  ],
  // telefonuna bakar (sol alt)
  left: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.EgEEwwwwl.',
      '.EEIiwwwv..',
      '..Iiwwwv...',
      '...uuuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.EgEEwwwl.',
      '.EEIiwwv..',
      '..Iiwwv...',
      '...uuu....',
    ],
  ],
  // yakalandı: gözler fal taşı, bakış boss'ta
  wide: [
    [
      '..lllllll..',
      '.lwwwwwwwl.',
      '.wwwwwwwww.',
      '.wwwwwEEEw.',
      '.wwwwwEgEw.',
      '.wwwwwEEIw.',
      '..wwwwwwW..',
      '...uuuuu...',
    ],
    [
      '..llllll..',
      '.lwwwwwwl.',
      '.wwwwwwww.',
      '.wwwwEEEw.',
      '.wwwwEgEw.',
      '.wwwwEEIw.',
      '..wwwwwW..',
      '...uuuu...',
    ],
  ],
  // koklarken, eğilirken
  shut: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'l.vvvvvvv.l',
      '.ll.....ll.',
      '..lllllll..',
      '...........',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'l.vvvvvv.l',
      '.ll....ll.',
      '..llllll..',
      '..........',
    ],
  ],
  // sahneye bakış: açık, parlak
  charm: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.lllllllll.',
      'lWWwEEEEwwl',
      '.wwwEgEEww.',
      '.wwwEEIiwv.',
      '..wwwIiwv..',
      '...uuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.llllllll.',
      'lWwEEEEwwl',
      '.wwEgEEww.',
      '.wwEEIiwv.',
      '..wwIiwv..',
      '...uuuu...',
    ],
  ],
  // tek gözünü aralar: alkış var mı?
  peek: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'l.vvvvvvv.l',
      '.ll.....ll.',
      '..lllllll..',
      '...........',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.llllllll.',
      'lWwwEEEEwl',
      '.wwwEgEEw.',
      '..wwEEIiv.',
      '...wwIiv..',
      '...uuuu...',
    ],
  ],
};
type FMouth = 'smirk' | 'grin' | 'pout' | 'oops' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 5 px solu, 15 px altı (bıyığın altında) */
const F_MOUTH: Record<FMouth, string[]> = {
  smirk: ['..........dd', '.d.....ddd..', '..dddddrp...', '...uuuuu....'],
  grin: ['dddddddddddd', '.dwwwwwwwWd.', '..dwwwwwWd..', '...dddddd...'],
  pout: ['............', '....dddd....', '....rppr....', '.....uu.....'],
  oops: ['............', '..dddddddd..', '.d.......d..', '............'],
  talk: ['.dddddddddd.', '.dwwwwwwwWd.', '.dmmmmmmmmd.', '..dmttttmd..', '...dddddd...'],
  talk2: ['............', '.dddddddddd.', '..dmmmmmmd..', '...dddddd...'],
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
/** el biçimi: gül/telefon kavrayışı, birleşen iki parmak ucu (serçe havada), açık parmaklar, avuç, göğse konan el */
type HandKind = 'fist' | 'pinch' | 'open' | 'palm' | 'chest';
interface FigHand {
  kind: HandKind;
  /** parmak yönü (0 = yukarı, rad) */
  a?: number;
  k?: number;
  /** −1: aynalı (yakın el) */
  flip?: 1 | -1;
}
interface BigRose {
  /** gonca merkezi ve sapın elden geçtiği nokta */
  at: Pt;
  hold: Pt;
  k?: number;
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
  farHand?: FigHand;
  nearHand?: FigHand;
  rose?: BigRose;
  /** gülü yakın el tutar */
  roseNear?: boolean;
  phone?: { at: Pt; a: number; screen?: boolean };
  /** uzak kol gövdenin önünden */
  farFront?: boolean;
  /** eğilme: tepe öne gelir, yüz aşağı iner */
  bow?: boolean;
  /** bıyık ucu iki parmak arasında (nokta) */
  twirl?: Pt;
  petals?: [number, number, number, number?][];
}

/** Büyük gül: sap, yaprak, çanak, katmerli gonca. */
function bigRose(c: Cel, { at, hold, k = 1 }: BigRose) {
  const a = Math.atan2(at[0] - hold[0], hold[1] - at[1]),
    T = turn(at, a, k),
    d = Math.hypot(at[0] - hold[0], at[1] - hold[1]) / k,
    N = (x: number, y: number, r: number): Node => [...T(x, y), r * k];
  c.limb(F_GREEN, [N(0, 4, 1.2), N(0.4, d * 0.5, 1.15), N(0, d + 9 / k, 1.1)]);
  c.poly(F_GREEN, [T(0.6, d * 0.62), T(3.4, d * 0.4), T(8, d * 0.34), T(6, d * 0.54)], (x, y) =>
    x + y < T(4.4, d * 0.46)[0] + T(4.4, d * 0.46)[1] ? 4 : 3,
  );
  c.poly(F_GREEN, [T(-4.6, 3.4), T(0, 5), T(4.6, 3.4), T(1.6, 7.6), T(-1.6, 7.6)], () => 2);
  // dış yapraklar, orta kat, göbek
  c.ball(F_RED, ...T(0, 0), 6.6 * k, 6.1 * k);
  c.limb(F_RED, [N(-5.4, -2.6, 1.9), N(-5, 1.6, 2.5), N(-1, 4, 2.5)]);
  c.limb(F_RED, [N(5.6, -2.4, 1.8), N(5, 1.8, 2.4), N(1.4, 3.6, 2.6)]);
  c.ball(F_RED, ...T(-0.2, -1.6), 4.4 * k, 3.6 * k);
  const id = c.ball(F_RED, ...T(0.2, -2.6), 2.8 * k, 2.1 * k);
  c.line('#8a1c30', [T(-1.4, -2.8), T(0.2, -1.8), T(1.6, -2.8), T(0.4, -3.8)], id);
}

/** Uçuşan gül yaprağı */
function bigPetal(c: Cel, x: number, y: number, a: number, k = 1) {
  const T = turn([x, y], a, k);
  const id = c.poly(
    F_RED,
    [T(-3.6, 0.4), T(-1.4, -2.4), T(2, -2), T(3.8, 0.6), T(1.2, 2.4), T(-1.8, 2.2)],
    (px, py) => (px - x + (py - y) < -0.6 ? 4 : 3),
  );
  c.px('#ff9ca4', ...T(-1.2, -0.8), id);
}

/** Büyük el; yerel eksende parmaklar yukarı, başparmak solda (`flip` ile sağda). */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand) {
  const k = h.k ?? 1,
    f = h.flip ?? 1,
    T0 = turn(at, h.a ?? 0, k),
    N = (x: number, y: number, r: number): Node => [...T0(x * f, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p);
  c.limb(F_SKIN, [[...wrist, 3.6 * k], N(0, 3, 4 * k)]);
  const palm = () => c.limb(F_HAND, [N(-0.6, 3, 4.6), N(0.6, -1, 5)]);
  switch (h.kind) {
    case 'pinch':
      // iki parmak ucu birleşir (PINCH), ortadakiler kapanır, serçe zarifçe havada
      palm();
      L(N(5.6, -1.4, 1.8), N(8.6, -5.6, 1.6), N(9, -10, 1.3));
      L(N(4, -2.6, 2), N(3.4, -6.4, 1.9), N(1.4, -5.2, 1.7));
      L(N(1.4, -3, 2.1), N(0.4, -7.4, 1.9), N(-1.6, -6, 1.7));
      L(N(-4.4, 1.6, 2.2), N(-6.6, -2.8, 2), N(-6.6, -7.6, 1.6));
      L(N(-1.6, -2.6, 2.1), N(-3.4, -7.8, 1.9), N(-6, -9.8, 1.6));
      break;
    case 'open':
      // seyirciye açılmış el: parmaklar yelpaze
      palm();
      L(N(6, -0.4, 1.7), N(9.6, -4.4, 1.6), N(11.4, -8.4, 1.4));
      L(N(4.2, -2.6, 1.9), N(6, -8, 1.8), N(6.6, -11.4, 1.5));
      L(N(1.6, -3.4, 2), N(1.4, -9.4, 1.9), N(0.4, -12.8, 1.6));
      L(N(-1.4, -3, 2.1), N(-3.6, -8.6, 1.9), N(-5.6, -12.2, 1.6));
      L(N(-4.4, 2, 2.2), N(-7, -3.6, 2), N(-6.8, -9.6, 1.6));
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

/** Telefon: arkası (yalnız mercek) ya da ekranda kendi yüzü; yazı, logo ve uygulama arayüzü yok. */
function bigPhone(c: Cel, at: Pt, a: number, screen = false) {
  const P = turn(at, a);
  const id = c.poly(
    F_DARK,
    [P(-7.6, -13), P(7.6, -13), P(7.6, 13), P(-7.6, 13)],
    (x) => (x < P(-5.6, 0)[0] ? 4 : x > P(5.8, 0)[0] ? 2 : 3),
    { cast: [2, 2] },
  );
  if (!screen) {
    c.ball(F_DARK, ...P(-3.4, -8.6), 2.8, 2.8);
    c.px('#a5b0d8', ...P(-4.2, -9.4)).px('#4fa3ff', ...P(-3, -8.2));
    c.crease(id, 1, [P(-5, 3), P(3, -5)]).crease(id, 1, [P(-5, 6), P(5, -4)]);
    return;
  }
  const S = tones('#1a2c55', '#24407c', '#3b63b8', '#6f9be0', '#a8c8ff', '#ffffff'),
    s = c.poly(S, [P(-6, -11), P(6, -11), P(6, 11), P(-6, 11)], () => 3, { edge: 'none' });
  // ekranda o: kel baş, bıyık, pembe gömlek
  const put = (col: string, u0: number, u1: number, v: number) => {
    for (let u = u0; u <= u1; u++) c.px(col, ...P(u, v), s);
  };
  [
    [-2, 1],
    [-3, 2],
    [-3, 2],
    [-3, 2],
    [-3, 2],
    [-3, 2],
    [-2, 2],
    [-2, 1],
  ].forEach(([p, q], i) => put(i < 2 ? '#fbd0a6' : '#eab288', p, q, -7 + i));
  put('#1c100c', -2, -2, -4);
  put('#1c100c', 1, 1, -4);
  put('#3b2616', -2, 1, -1);
  put('#3b2616', -3, -3, -2);
  put('#3b2616', 2, 2, -2);
  for (let v = 2; v <= 11; v++) put(v < 4 ? '#cf7391' : '#b45776', v < 3 ? -3 : -5, v < 3 ? 2 : 4, v);
  put('#eab288', -1, 0, 1);
  put('#eab288', -1, 0, 2);
}

/** Figür tuvalde 16 px sağda durur: pozlar 112 px'lik gövde ızgarasında yazılır. */
const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    arm = (a: FigArm): FigArm => ({ s: m(a.s), el: m(a.el), ha: m(a.ha) });
  return {
    ...o,
    far: arm(o.far),
    near: arm(o.near),
    rose: o.rose && { ...o.rose, at: m(o.rose.at), hold: m(o.rose.hold) },
    phone: o.phone && { ...o.phone, at: m(o.phone.at) },
  };
};

function nuriBig(pose: FigPose): Cel {
  const o = slide(pose),
    c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  const sleeveBig = (A: FigArm, r: number, far: boolean) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      ux = (A.ha[0] - A.el[0]) / d,
      uy = (A.ha[1] - A.el[1]) / d,
      w: Pt = [A.ha[0] - ux * 9, A.ha[1] - uy * 9];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [A.ha[0] - ux * 2, A.ha[1] - uy * 2, r * 0.46],
    ]);
    const id = c.limb(
      F_SHIRT,
      [
        [...A.s, r],
        [...A.el, r * 0.92],
        [...w, r * 0.74],
      ],
      { cast: [1, 2] },
    );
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
    // manşet: açık pembe, geniş
    c.limb(
      F_COLLAR,
      [
        [w[0] - ux * 2.6 - uy * r * 0.34, w[1] - uy * 2.6 + ux * r * 0.34, r * 0.5],
        [w[0] - ux * 2.6 + uy * r * 0.34, w[1] - uy * 2.6 - ux * r * 0.34, r * 0.5],
      ],
      { edge: far ? 'shade' : 'all' },
    );
    return w;
  };
  const farPart = () => {
    const w = sleeveBig(o.far, 7.6, true);
    if (o.rose && !o.roseNear) bigRose(c, o.rose);
    if (o.farHand) bigHand(c, o.far.ha, w, o.farHand);
  };
  if (!o.farFront) farPart();
  // gömlek: göğüs dolgun, bele doğru daralır
  const body = c.poly(
    F_SHIRT,
    [
      T(44, 63),
      T(35, 66),
      T(27.4, 69.6),
      T(23.8, 80),
      T(26, 98),
      T(28, 117),
      T(75, 117),
      T(77, 98),
      T(79, 80),
      T(75.6, 69.6),
      T(68, 66),
      T(61, 63),
    ],
    (x, y) => toneOf((x - T(48, y)[0]) / 36, (y - 84 - Y) / 58),
    { cast: [2, 1] },
  );
  c.crease(body, -1, [T(32, 86), T(38, 92), T(46, 94)]).crease(body, 1, [T(31, 74), T(30, 86)]);
  c.crease(body, -1, [T(74, 88), T(68, 94), T(61, 95)]).crease(body, -1, [T(33, 98), T(35, 117)]);
  c.crease(body, -1, [T(72, 98), T(70, 117)]).crease(body, 1, [T(38, 80), T(44, 84)]);
  // pat + düğmeler (açık olanlar yukarıda kaldı)
  c.crease(body, -1, [T(56.4, 90), T(56, 117)]).crease(body, 1, [T(50.4, 91), T(50, 117)]);
  for (const y of [97, 107]) c.box('#ffe8ee', Math.round(T(52.4, y)[0]), Math.round(T(0, y)[1]), 2, 2);
  // boyun + açık yaka
  {
    const id = c.poly(
      F_SKIN,
      [H(-6.4, 14), H(8.4, 14), T(60.6, 66), T(60, 74), T(53.4, 88.6), T(46.4, 74), T(45, 66)],
      (x, y) => (x > T(57.4, y)[0] ? 2 : 3),
      { edge: 'none' },
    );
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-7, 15 + k), H(9, 15 + k)]);
    c.crease(id, -1, [T(53.4, 84), T(53.4, 88)]).crease(id, 1, [T(48.6, 74), T(51.6, 77)]);
    // zincir + madalyon
    for (let k = 0; k <= 16; k++) {
      const t = k / 16,
        q = T(46.4 + 13.4 * t, 70 + Math.sin(t * Math.PI) * 10.6);
      c.px(k & 1 ? GOLD : '#b98a14', q[0], q[1]);
      if (k & 1) c.px(GOLD_H, q[0], q[1] - 1);
    }
    const m = T(53.2, 82.4);
    c.ball(tones('#7a5a08', '#b98a14', '#d19f1a', GOLD, GOLD_H, '#fff6c8'), m[0], m[1], 2.3, 2.5);
  }
  const collar = (p: Pt[], t: number) => c.poly(F_COLLAR, p, () => t, { cast: [1, 2] });
  const CL = collar([T(45.6, 61.6), T(40, 65), T(37.6, 74.6), T(45, 79.6), T(50.6, 86.6), T(47, 73)], 4),
    CR = collar([T(60, 61.6), T(65.4, 65), T(68, 74), T(61.4, 79), T(55.8, 86.6), T(59.4, 73)], 3);
  c.crease(CL, 1, [T(40.6, 66), T(38.6, 74)]).crease(CR, 1, [T(65, 66), T(67, 73)]);
  if (o.bow) bowHead(c, H);
  else head(c, o, hx, hy, H);
  const nearPart = () => {
    const w = sleeveBig(o.near, 7.8, false);
    if (o.phone) bigPhone(c, o.phone.at, o.phone.a, o.phone.screen);
    if (o.rose && o.roseNear) bigRose(c, o.rose);
    if (o.nearHand) bigHand(c, o.near.ha, w, { flip: -1, ...o.nearHand });
  };
  nearPart();
  if (o.farFront) farPart();
  if (o.twirl) {
    // çekilen bıyık ucu parmakların arasına girer
    const [x, y] = [o.twirl[0] + OX, o.twirl[1]];
    c.line('#3b2616', [
      [x - 5, y + 1],
      [x - 2, y + 1],
      [x + 1, y - 1],
    ]).line('#3b2616', [
      [x - 4, y + 2],
      [x - 2, y + 2],
    ]);
    c.px('#fbd0a6', x + 1, y)
      .px('#efb98f', x + 2, y)
      .px('#fbd0a6', x + 2, y - 1);
  }
  for (const [x, y, a, k] of o.petals ?? []) bigPetal(c, x + OX, y, a, k);
  return c;
}

/** Kel tepe ışığı: küre tonu, sol üstte yumuşak parıltı. */
const dome = (u: number, v: number, cy: number) => {
  const a = ((u + 5.6) / 5.4) ** 2 + ((v - cy) / 3.1) ** 2;
  return a < 0.55 ? 5 : a < 2.1 ? 4 : 0;
};

function head(c: Cel, o: FigPose, hx: number, hy: number, H: (u: number, v: number) => Pt) {
  // kulaklar
  for (const [x, rx] of [
    [-15.2, 2.9],
    [15, 2.3],
  ])
    c.ball(F_SKIN, ...H(x, 3), rx, 4.8);
  c.px('#a9654a', ...H(-15.6, 1))
    .px('#a9654a', ...H(-15.6, 2))
    .px('#a9654a', ...H(-14.8, 3))
    .px('#a9654a', ...H(-15.4, 4));
  const face = c.poly(
    F_SKIN,
    [
      H(-14.6, -6),
      H(-14.4, 3),
      H(-13.2, 10.4),
      H(-9.6, 16.4),
      H(-4, 20.4),
      H(2.6, 21),
      H(8, 18.6),
      H(12, 13.6),
      H(14.2, 7),
      H(15, -1),
      H(15, -8),
      H(12.9, -14.6),
      H(7.8, -19.5),
      H(0.4, -21.4),
      H(-7.4, -19.7),
      H(-12.7, -14.6),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy,
        q = dome(u, v, -13.2);
      if (q) return q;
      const side = 12.6 - Math.max(0, v - 5) * 0.75 - Math.max(0, -8 - v) * 0.55;
      return u > side || v > 19 || (v > 14 && u > 6)
        ? 2
        : ((u + 8) / 4) ** 2 + ((v - 8.4) / 2) ** 2 < 1 || ((u - 1) / 7) ** 2 + ((v + 8.4) / 1.6) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  const [en, ef] = F_EYES[o.eyes ?? 'cool'];
  c.stamp(X - 12, Q - 3, en, EYE_KEY).stamp(X + 4, Q - 3, ef, EYE_KEY);
  // kaş: ince, bakımlı, kavisli
  const [bn, bf] = o.brows ?? [
    [0, -1],
    [-2, -4],
  ];
  const brow = (x0: number, x1: number, a: number, b: number) => {
    const mid = Math.round((x0 + x1) / 2),
      top = Math.min(a, b) - (Math.abs(a - b) < 2 ? 1 : 0);
    for (const d of [0, 1])
      c.line(d ? '#4a3020' : '#3b2616', [
        [x0, Q - 7 + a + d],
        [mid, Q - 7 + top + d],
        [x1, Q - 7 + b + d],
      ]);
  };
  brow(X - 13, X - 4, bn[0], bn[1]);
  brow(X + 13, X + 5, bf[0], bf[1]);
  // kalkan kaşın üstünde alın çizgisi
  if (Math.min(...bf) <= -3)
    c.crease(face, -1, [
      [X + 5, Q - 13],
      [X + 11, Q - 12],
    ]);
  // burun
  c.line('#cc8a62', [
    [X + 3, Q + 4],
    [X + 5, Q + 8],
  ]).line('#ffe8cc', [
    [X + 1, Q + 3],
    [X + 1, Q + 7],
  ]);
  c.px('#7d402c', X - 1, Q + 9)
    .px('#a9654a', X, Q + 9)
    .px('#cc8a62', X + 1, Q + 10)
    .px('#a9654a', X + 2, Q + 9)
    .px('#7d402c', X + 3, Q + 9)
    .px('#a9654a', X + 5, Q + 8);
  c.stamp(X - 5, Q + 14, F_MOUTH[o.mouth ?? 'smirk'], MOUTH_KEY);
  stache(c, X, Q + 11);
}

/** İnce bıyık: burnun altında ayrık, uçları iki piksel yukarı kıvrık. */
function stache(c: Cel, X: number, y: number) {
  c.stamp(
    X - 7,
    y - 2,
    ['hM.............Mh', 'M...............M', 'MM...hMM.MMh...MM', '.MMMMMMM.MMMMMMM.', '...MMM.....MMM...'],
    { M: '#3b2616', h: '#6a4830' },
  );
}

/** Eğilmiş baş: tepe öne gelir, kaş, kapalı göz ve bıyık alta toplanır. */
function bowHead(c: Cel, H: (u: number, v: number) => Pt) {
  const [hx, hy] = H(0, 0);
  for (const x of [-15.4, 15.6]) c.ball(F_SKIN, ...H(x, 9), 2.5, 4);
  const face = c.poly(
    F_SKIN,
    [
      H(-15, 6),
      H(-14.4, 13),
      H(-11, 20),
      H(-5, 24.4),
      H(2, 25),
      H(8.4, 22.6),
      H(13, 17),
      H(15, 10),
      H(15.4, 1),
      H(13.4, -7),
      H(7.6, -12.6),
      H(0, -14.4),
      H(-7.8, -12.6),
      H(-13.4, -7),
      H(-15.4, 0),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return (
        dome(u, v, -5) || (u > 12 - Math.max(0, v - 12) * 0.7 - Math.max(0, -1 - v) * 0.5 || v > 22 ? 2 : 3)
      );
    },
    { cast: [0, 4] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  for (const d of [0, 1])
    c.line(d ? '#4a3020' : '#3b2616', [
      [X - 12, Q + 9 + d],
      [X - 8, Q + 8 + d],
      [X - 3, Q + 9 + d],
    ]).line(d ? '#4a3020' : '#3b2616', [
      [X + 13, Q + 8 + d],
      [X + 9, Q + 7 + d],
      [X + 5, Q + 9 + d],
    ]);
  c.stamp(X - 11, Q + 13, ['l.......l', '.ll...ll.', '...lll...'], EYE_KEY);
  c.stamp(X + 5, Q + 13, ['l......l', '.ll..ll.', '...ll...'], EYE_KEY);
  c.crease(face, -1, [
    [X + 2, Q + 12],
    [X + 4, Q + 17],
  ]);
  c.px('#a9654a', X, Q + 18)
    .px('#7d402c', X + 1, Q + 18)
    .px('#a9654a', X + 2, Q + 18);
  stache(c, X, Q + 20);
}

/** sağ kenarda pembe kenar ışığı (persona rengi) */
const rim = (c: Cel): NuriFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      v = parseInt(PINK.slice(1), 16),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        // çizgi olmayan son piksel: sağında dış çizgi, onun sağında boşluk
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        const dark = s[i] + s[i + 1] + s[i + 2] < 330;
        [v >> 16, (v >> 8) & 255, v & 255].forEach((q, k) => (d[i + k] = dark ? q : (s[i + k] + q * 2) / 3));
      }
    return d;
  },
});

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe: yüzler aynı yerde durur). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): NuriFrame => {
  const c = rim(nuriBig(o));
  return {
    w: NURI_FIGURE_W,
    h: NURI_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(NURI_FIGURE_W * NURI_FIGURE_H * 4);
      for (let y = 0; y < NURI_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + NURI_FIGURE_W * 4), y * NURI_FIGURE_W * 4);
      }
      return d;
    },
  };
};

/** el merkezi: `pinch` parmak uçları verilen noktada birleşsin (`f` −1: yakın el) */
const pinchAt = (x: number, y: number, a: number, f = 1): Pt => {
  const [u, v] = turn([0, 0], a)(-6.3 * f, -9.4);
  return [x - u, y - v];
};
const FIG_POSES: FigPose[] = [
  // 0 bekleyiş: gül kulak hizasında iki parmakta, öteki el yakasında, kaş havada
  {
    lean: -1,
    head: [0, -1],
    near: { s: [30, 77], el: [13, 101], ha: pinchAt(27, 71, 0.05, -1) },
    nearHand: { kind: 'pinch', a: 0.05 },
    rose: { at: [23, 45], hold: [27, 72] },
    roseNear: true,
    far: { s: [73, 78], el: [95, 96], ha: [71, 77] },
    farHand: { kind: 'fist', a: -0.75 },
    farFront: true,
  },
  // 1 boss konuşurken: telefon kamerasında bıyığını burar
  {
    lean: -4,
    head: [-1, 0],
    eyes: 'left',
    mouth: 'pout',
    brows: [
      [-2, -4],
      [-1, -2],
    ],
    near: { s: [29, 78], el: [11, 103], ha: [13, 77] },
    nearHand: { kind: 'fist', a: -0.12 },
    phone: { at: [14, 63], a: -0.16 },
    far: { s: [71, 78], el: [91, 94], ha: pinchAt(59, 50.4, -0.5) },
    farHand: { kind: 'pinch', a: -0.5 },
    farFront: true,
    twirl: [58, 50],
  },
  // 2 fark eder: göz boss'ta, telefon inmiş (ekranda kendisi), parmak bıyıkta kalmış
  {
    lean: -2,
    head: [0, -2],
    eyes: 'wide',
    mouth: 'oops',
    brows: [
      [-4, -5],
      [-4, -5],
    ],
    near: { s: [30, 78], el: [12, 100], ha: [18, 89] },
    nearHand: { kind: 'fist', a: 0.1 },
    phone: { at: [20, 73], a: 0.14, screen: true },
    far: { s: [72, 78], el: [92, 93], ha: pinchAt(62, 48.4, -0.5) },
    farHand: { kind: 'pinch', a: -0.5 },
    farFront: true,
    twirl: [61, 48],
  },
  // 3 imza: gülü koklar
  {
    y: 1,
    head: [1, 1],
    eyes: 'shut',
    mouth: 'smirk',
    brows: [
      [-2, -4],
      [-2, -4],
    ],
    near: { s: [30, 78], el: [18, 102], ha: [41, 93] },
    nearHand: { kind: 'chest', a: 0.95, flip: 1 },
    rose: { at: [64, 60], hold: [76, 80] },
    far: { s: [73, 78], el: [95, 99], ha: pinchAt(75.4, 79, -0.3) },
    farHand: { kind: 'pinch', a: -0.3 },
    farFront: true,
  },
  // 4 gülü boss'a uzatır: öne eğilir, gül öne büyür
  {
    lean: 4,
    y: 2,
    head: [-2, 0],
    eyes: 'charm',
    mouth: 'grin',
    brows: [
      [-1, -3],
      [-2, -5],
    ],
    near: { s: [33, 79], el: [19, 101], ha: [42, 92] },
    nearHand: { kind: 'chest', a: 0.95, flip: 1 },
    rose: { at: [99, 42], hold: [92, 74], k: 1.5 },
    far: { s: [75, 80], el: [86, 101], ha: [92, 79] },
    farHand: { kind: 'fist', a: 0.12, k: 1.2 },
    farFront: true,
    petals: [[81, 22, 0.5, 0.9]],
  },
  // 5 kendi kendine selam: tepe öne gelir, el göğüste, kol yana açık
  {
    y: 9,
    head: [0, 4],
    bow: true,
    near: { s: [28, 72], el: [15, 94], ha: [41, 88] },
    nearHand: { kind: 'chest', a: 1.2, flip: 1 },
    far: { s: [75, 72], el: [92, 80], ha: [101, 58] },
    farHand: { kind: 'palm', a: -0.35 },
    petals: [
      [24, 34, 0.6, 1],
      [85, 24, -0.5, 1],
      [96, 40, 0.9, 0.8],
    ],
  },
  // 6 yaprağı kendi üstüne kendi saçar, tek gözle alkış bekler
  {
    lean: -1,
    y: 1,
    head: [0, -1],
    eyes: 'peek',
    mouth: 'grin',
    brows: [
      [-2, -4],
      [-3, -5],
    ],
    near: { s: [31, 78], el: [16, 90], ha: [13, 62] },
    nearHand: { kind: 'open', a: -0.3, k: 1.05 },
    far: { s: [72, 78], el: [88, 90], ha: [91, 62] },
    farHand: { kind: 'open', a: 0.3, k: 1.05 },
    petals: [
      [20, 32, 0.5, 1.1],
      [33, 14, -0.4, 1],
      [72, 15, 0.9, 1],
      [84, 29, -0.7, 1.1],
      [100, 24, 0.2, 0.8],
      [30, 62, 1.1, 0.8],
      [76, 58, -0.9, 0.9],
      [7, 20, 1.3, 0.8],
    ],
  },
  // 7–8 söz: gül mikrofon olur, öteki el salona
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): FigPose => ({
    lean: 1,
    y: i ? 1 : 0,
    head: [0, i ? 0 : -1],
    eyes: 'charm',
    mouth,
    brows: [
      [0, -2],
      [-2, -4],
    ],
    near: { s: [31, 77], el: [20, 101], ha: [16, i ? 83 : 80] },
    nearHand: { kind: 'palm', a: -0.2, flip: -1 },
    rose: { at: [67, 61], hold: [78, 83] },
    far: { s: [74, 78], el: [95, 101], ha: [80, 87] },
    farHand: { kind: 'fist', a: -0.35 },
    farFront: true,
  })),
];

export const NURI_FIGURE_FRAMES: Record<string, () => NuriFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`nurif_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (telefon, fark ediş), imza hareketi, söz (iki ağız karesi). */
export const NURI_FIGURE_USE = { idle: [0], listen: [1, 2], move: [3, 4, 5, 6], talk: [7, 8] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const NURI_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
