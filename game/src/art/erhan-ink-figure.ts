import type { Pt } from './cel';
import {
  any,
  flip,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  KEY,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';

/**
 * Lodos Erhan, mürekkep dili: büyük figür 240×184, kare anahtarları ve sırası bugünkü figürle aynı (`erhanf_0..9`).
 * Araçlar `pinar-ink.ts`'ten; çizim piksel koordinatıyla yazılır (u = x − yüz ortası, y = kare satırı).
 *
 * Kimlik: koyu yeşil kapüşonlu (kapüşon ensede, beyaz ipler), kumral saç, yeşil kasalı radar tablet. Yüz: uzun ve dar,
 * ince kaş, düz uzun burun, sakalsız; kapak yarı inik, havayı dinler gibi. Rüzgâr tek sayıdan okunur (`wind`: −1 sola,
 * +1 sağa, 0 dindi): saç, ipler, esinti ve kâğıtlar hep aynı yöne gider. Hiçbir parça yüzün önüne geçmez, yazı yok.
 */
export const ERHAN_PAL = {
  skin: '#f0c198',
  skinSh: '#cc8f68',
  skinHi: '#ffe3c2',
  hair: '#b67d3e',
  hairMid: '#8d5c2a',
  hairLo: '#64401f',
  hairHi: '#e3b06a',
  /** arka ışık: persona rengi (camgöbeği) */
  rim: '#4fd3ff',
  hood: '#2f6e50',
  hoodSh: '#1e4a37',
  hoodHi: '#4f9a74',
  hoodIn: '#142b24',
  cord: '#f6f1e2',
  cordSh: '#c3bca6',
  box: '#8ecbab',
  boxSh: '#4b8c6c',
  boxHi: '#d3f2df',
  glass: '#0e2a22',
  glassHi: '#1b4a3a',
  ring: '#3fbf86',
  sweep: '#9df5c6',
  blip: '#ff4d5e',
  blipHi: '#ffc2c4',
  gust: '#9fe4ff',
  gustHi: '#f4fdff',
  paper: '#fbf6ea',
  paperSh: '#cdd5e4',
  line: '#9aa6c0',
} as const;
const P = ERHAN_PAL;

const K = 0.1286;
export const ERHAN_INK_H = 87;
/** İskelet (px): test bu sayıları ölçer. */
export const ERHAN_INK_BONES = {
  /** kapüşonlu dahil omuz genişliği */
  shoulder: 1.65 * ERHAN_INK_H,
  /** iki kolun arasında kalan gövde */
  chest: 1.2 * ERHAN_INK_H,
  /** omuz başı (eklem) */
  joint: [56, 145] as Pt,
  upper: 1.3 * ERHAN_INK_H,
  fore: 1.05 * ERHAN_INK_H,
  hand: 0.7 * ERHAN_INK_H,
  /** dört parmak (elin eni) */
  palm: 0.32 * ERHAN_INK_H,
};

// ---------- piksel koordinatlı çizim
const src =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K, (y - 44) * K + 1);
type Spot = [string, Mask];
const draw = (pad: InkPad, m: Mask, base: string, spots: Spot[] = [], lw = 2) =>
  void pad.shape(
    src(m),
    base,
    spots.map(([c, f]): Spot => [c, src(f)]),
    lw,
  );
const tint = (pad: InkPad, m: Mask, c: string, only?: string[]) => void pad.spot(src(m), c, only);
const poly = (...p: Pt[]) => inPoly(p),
  soft = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  flipU = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]);
const pen = (pad: InkPad, r: number, ...p: Pt[]) => draw(pad, limb(r, ...p), INK, [], 0);

/** yerel çerçeve: `o` merkezli, `a` radyan dönük */
interface Loc {
  o: Pt;
  a: number;
}
const loc =
    ({ o, a }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(dx * c + dy * s, dy * c - dx * s);
    },
  out = ({ o, a }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * Math.sin(a),
    o[1] + x * Math.sin(a) + y * Math.cos(a),
  ];
/** uca doğru incelen parça */
const cone = (a: Pt, b: Pt, ra: number, rb: number): Mask => {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = ex * ex + ey * ey;
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L)),
      r = ra + (rb - ra) * t;
    return (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r;
  };
};
/** Eğri şerit: `p` üç denetim noktası (ikinci derece eğri), `r` yol boyunca yarıçap; `t0..t1` arası çizilir. */
const swoosh = (p: [Pt, Pt, Pt], r: (t: number) => number, t0 = 0, t1 = 1, n = 22): Mask => {
  const c = Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
      const t = t0 + ((t1 - t0) * i) / n,
        q = 1 - t,
        g = (k: 0 | 1) => q * q * p[0][k] + 2 * q * t * p[1][k] + t * t * p[2][k];
      return [g(0), g(1), Math.max(0, r(t))];
    }),
    lo = [0, 1].map((k) => Math.min(...c.map((q) => q[k] - q[2]))),
    hi = [0, 1].map((k) => Math.max(...c.map((q) => q[k] + q[2])));
  return (x, y) =>
    x >= lo[0] &&
    x <= hi[0] &&
    y >= lo[1] &&
    y <= hi[1] &&
    c.some(([a, b, q]) => (x - a) ** 2 + (y - b) ** 2 <= q * q);
};

// ---------- saç: her tutam kökünden rüzgârın yönüne savrulur
/** [kök, orta, uç, kök yarıçapı]; sola esen rüzgâra göre, sağa esende aynalanır */
type Lock = [Pt, Pt, Pt, number];
const BLOWN: Lock[] = [
    // yan ve arka: başın arkasından çıkar
    [[-26, 46], [-36, 52], [-51, 65], 7],
    [[-22, 40], [-40, 42], [-60, 50], 8],
    // tepe: sağdan sola yatan üç kütle
    [[24, 37], [4, 18], [-35, 20], 9],
    [[14, 38], [-16, 21], [-57, 28], 9.4],
    [[2, 40], [-24, 28], [-63, 37], 9],
    // alın: iki kısa tutam, göze inmez
    [[27, 47], [14, 40], [-8, 53], 6.4],
    [[8, 45], [-8, 42], [-27, 57], 6.4],
  ],
  /** hava dindi: saç kendi ağırlığıyla iner */
  CALM: Lock[] = [
    [[20, 32], [32, 34], [38, 58], 8],
    [[-20, 32], [-32, 34], [-39, 60], 8],
    [[12, 30], [28, 32], [31, 51], 8],
    [[-8, 29], [-26, 31], [-33, 53], 8.4],
    [[6, 30], [18, 38], [19, 57], 7],
    [[0, 30], [-10, 38], [-15, 58], 7.4],
    [[4, 31], [4, 42], [2, 54], 6],
  ];
const FLAT = [P.hair, P.hairMid, P.hairHi] as string[];
/** `wind` −1…1; `wave` tutamları kareden kareye kıpırdatır */
function hair(pad: InkPad, wind: number, wave: number) {
  const calm = Math.abs(wind) < 0.2,
    s = wind > 0 ? -1 : 1,
    k = calm ? 1 : 0.82 + 0.24 * Math.abs(wind),
    list = (calm ? CALM : BLOWN).map(([a, b, c, r], i): Lock => {
      const j = Math.sin(wave * 1.9 + i * 2.1) * (calm ? 0.6 : 2.4),
        tip: Pt = [a[0] + (c[0] - a[0]) * k, c[1] + j];
      return [[a[0] * s, a[1]], [b[0] * s, b[1] + j * 0.4], [tip[0] * s, tip[1]], r];
    }),
    top: Pt[] = [
      [-32.6, 72],
      [-34.4, 58],
      [-33.4, 45],
      [-29, 34],
      [-20, 26.6],
      [-8, 23.4],
      [8, 23.4],
      [20, 26.6],
      [29, 34],
      [33.4, 45],
      [34.4, 58],
      [32.6, 72],
      [29.4, 72],
      [28, 60],
      [25, 53],
      [12, 49],
      [-12, 49],
      [-25, 53],
      [-28, 60],
      [-29.4, 72],
    ],
    crown = inPoly(top),
    mask = (q: Lock, w = 1) => swoosh([q[0], q[1], q[2]], (t) => (0.7 + (q[3] - 0.7) * (1 - t) ** 0.72) * w),
    all = list.map((q) => mask(q));
  draw(pad, any(crown, ...all), P.hair);
  // yanlar kısa ve koyu
  tint(pad, (u, y) => crown(u, y) && Math.abs(u) > 27 && y > 44, P.hairMid, FLAT);
  list.forEach((q, i) => {
    // ayrım mürekkep değil koyu ton: tepe tek kütle okunur; ucu açıkta kalan tutamın konturu zaten var
    tint(
      pad,
      swoosh(
        [q[0], q[1], q[2]],
        (t) => 0.7 + (q[3] - 0.7) * (1 - t) ** 0.72 + 1.5,
        calm ? 0.22 : i < 5 ? 0.4 : 0.5,
      ),
      P.hairLo,
      FLAT,
    );
    tint(pad, all[i], P.hair, [...FLAT, P.hairLo]);
    // alt yarısı gölgede, sırtında ince ışık
    // (tepedeki üç kütlenin kökü düz kalır, leke bırakmaz)
    const root = !calm && i > 1 && i < 5 ? 3 : 99;
    tint(pad, (u, y) => u * s < root && all[i](u, y) && !all[i](u, y + q[3] * 0.62), P.hairMid, FLAT);
    const up = (p: Pt): Pt => [p[0], p[1] - q[3] * 0.36];
    if (i % 2 === 0 || calm)
      tint(
        pad,
        swoosh([up(q[0]), up(q[1]), q[2]], () => 0.95, 0.24, 0.74),
        P.hairHi,
        [P.hair],
      );
  });
  if (!calm) tint(pad, (u, y) => u * s > 6 && y < 42, P.hair, [P.hairLo]);
  // arka ışık sağ kenarda
  const hull = any(crown, ...all);
  const w = wind > 0.2 ? 1.2 : 2.4;
  tint(pad, (u, y) => u > 12 && y < 70 && !hull(u + w, y - w / 2), P.rim, [...FLAT, P.hairLo]);
}

// ---------- baş
/** uzun, dar; elmacık belirgin, çene ince ama yuvarlak */
const JAW: Pt[] = [
    [0, 40],
    [17, 41],
    [27, 50],
    [30.4, 64],
    [31, 78],
    [30.2, 91],
    [26.4, 102],
    [18.4, 111.6],
    [9, 116],
    [0, 116.6],
  ],
  FACE = inPoly(smooth([...JAW.slice(0, -1), ...flipU(JAW.slice(1, -1)).reverse()]));
const MKEY: Record<string, string> = {
    ...KEY,
    c: '#a4623f',
    v: '#dfa67c',
    s: P.skinSh,
    h: P.skinHi,
    b: '#6f451e',
    E: '#2a1a0c',
    I: '#7a5a1e',
    i: '#c79a3c',
    R: '#b0604f',
    r: '#d98a76',
    M: '#5a1a22',
    t: '#d9566b',
  },
  /** göz 19×7: kapak kalın ve hafif düşük, dış köşe yumuşak */
  EYES = {
    calm: [
      '....ccccccccccc....',
      '..ccvvvvvvvvvvvcc..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvlllllllllllllvv.',
      'lllllllllllllllllll',
      'llWWWWWWWWWWWWWWWll',
      '.lwwwwwwwwwwwwwwwl.',
      '..wwwwwwwwwwwwwww..',
      '...wwwwwwwwwwwww...',
      '.....wwwwwwwww.....',
      '......ccccccc......',
    ],
    /** gökyüzüne bakar: kapak yukarıda */
    wide: [
      '...ccccccccccccc...',
      '.vvvvvvvvvvvvvvvvv.',
      '...lllllllllllll...',
      '.lllllllllllllllll.',
      'llWWWWWWWWWWWWWWWll',
      'lwwwwwwwwwwwwwwwwwl',
      '.wwwwwwwwwwwwwwwww.',
      '..wwwwwwwwwwwwwww..',
      '...wwwwwwwwwwwww...',
      '.....wwwwwwwww.....',
      '......ccccccc......',
    ],
    /** gözü hedefte: kapak alçak ve düz */
    keen: [
      '...................',
      '..ccccccccccccccc..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'lllllllllllllllllll',
      'lllllllllllllllllll',
      '.lWWWWWWWWWWWWWWWl.',
      '..wwwwwwwwwwwwwww..',
      '...wwwwwwwwwwwww...',
      '...ccccccccccccc...',
    ],
    shut: [
      '...................',
      '..ccvvvvvvvvvvvcc..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'llvvvvvvvvvvvvvvvll',
      '.llllvvvvvvvvvllll.',
      '...lllllllllllll...',
    ],
  },
  IRIS = ['.EEEEE.', 'EEggEEE', 'EEggEEI', 'EIIEEII', '.IIiiI.'],
  /** ince, kumral */
  BROWS = {
    rest: [
      '......bbbbbbbbb....',
      '..bbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbb',
      '.bbbb......bbbbbb..',
    ],
    up: [
      '......bbbbbbbbb....',
      '...bbbbbbbbbbbbbbb.',
      '.bbbbbbbbbbbbbbbbbb',
      'bbbbbbbbb..bbbbbbbb',
      'bbbbb.........bbbbb',
      'bb...............b.',
    ],
    low: ['bbbbbbbb...........', 'bbbbbbbbbbbbbbbb...', '..bbbbbbbbbbbbbbbbb', '..........bbbbbbbbb'],
  },
  NOSE = ['.l.........l.', 'll.........ll', '.ll.lllll.ll.'],
  MOUTHS = {
    /** kendi bildiğiyle hafif gülümser */
    smile: [
      '..............ll',
      '.............ll.',
      '....RRRRRRRlll..',
      'llllllllllll....',
      '...rrrrrrrr.....',
      '....rrrrrr......',
      '................',
      '.....sssss......',
    ],
    flat: [
      '................',
      '....RRRRRRRR....',
      '.llllllllllllll.',
      '...rrrrrrrrrr...',
      '.....rrrrrr.....',
      '................',
      '.....ssssss.....',
    ],
    /** "olmaz": iki uç aşağıda */
    no: [
      '................',
      '....RRRRRRRR....',
      '..llllllllllll..',
      '.ll.rrrrrrrr.ll.',
      'll...rrrrrr...ll',
      '................',
      '.....ssssss.....',
    ],
    /** parmağını ıslatır */
    lick: [
      '.....RRRRRR.....',
      '....llllllll....',
      '...llMMMMMMll...',
      '...lMMMMMMMMl...',
      '...lMttttttMl...',
      '...lltttttTll...',
      '....llllllll....',
      '.....rrrrrr.....',
    ],
    /** üfler */
    blow: [
      '......RRRR......',
      '.....llllll.....',
      '....llMMMMll....',
      '....lMMMMMMl....',
      '....llMMMMll....',
      '.....llllll.....',
      '......rrrr......',
      '................',
      '.....ssssss.....',
    ],
    calm: [
      'l..............l',
      'll............ll',
      '.lll.RRRRRR.lll.',
      '...llllllllll...',
      '....rrrrrrrr....',
      '.....rrrrrr.....',
      '................',
      '.....ssssss.....',
    ],
    talk: [
      '...RRRRRRRRRR...',
      '.RRllllllllllRR.',
      '.llwwwwwwwwwwll.',
      '..lwwwwwwwwwwl..',
      '..lMMMMMMMMMMl..',
      '..llMMttttMMll..',
      '...llttttttll...',
      '....llllllll....',
      '.....rrrrrr.....',
    ],
    talk2: [
      '................',
      '...RRRRRRRRRR...',
      '.RllllllllllllR.',
      '.llwwwwwwwwwwll.',
      '..llMMMMMMMMll..',
      '...llllllllll...',
      '.....rrrrrr.....',
      '................',
      '.....ssssss.....',
    ],
  };
interface Face {
  /** iris kayması (px, + sağa) ve yukarı kayma */
  look?: number;
  lift?: number;
  eyes?: keyof typeof EYES;
  /** [biçim, dikey kayma]: sol, sağ */
  brow?: [[keyof typeof BROWS, number], [keyof typeof BROWS, number]];
  mouth?: keyof typeof MOUTHS;
  /** rüzgâr: −1 sola … +1 sağa; 0 dindi */
  wind?: number;
  wave?: number;
}
/** iris yalnız akın içine düşer; parıltı iki gözde de solda */
const eyeMap = (o: Face, right: boolean) => {
  const base = EYES[o.eyes ?? 'calm'],
    m = right ? flip(base) : base;
  if (o.eyes === 'shut') return m;
  const v0 = m.findIndex((r) => /[Ww]/.test(r)) - (o.lift ?? 0),
    u0 = 6 + (o.look ?? 0);
  return m.map((r, v) =>
    [...r]
      .map((c, u) => {
        const q = IRIS[v - v0]?.[u - u0];
        return /[Ww]/.test(c) && q && q !== '.' ? q : c;
      })
      .join(''),
  );
};
function head(pad: InkPad, o: Face) {
  draw(pad, FACE, P.skin, [
    [P.skinSh, lee(FACE, 4, -1)],
    // elmacık gölgesi: yüz ince okunur
    [P.skinSh, poly([32, 84], [24, 90], [16, 105], [22, 110], [32, 98])],
    [P.skinSh, poly([-32, 92], [-26, 94], [-20, 106], [-24, 108], [-32, 100])],
    [P.skinHi, poly([-21, 56], [-6, 53], [-8, 60], [-20, 63])],
    [P.skinHi, poly([-25, 88], [-18, 89], [-19, 94], [-24, 93])],
  ]);
  const X = Math.round(pad.at[0] + pad.shift[0]),
    R = (y: number) => y + Math.round(pad.shift[1]);
  for (const s of [-1, 1]) {
    const e = soft(
      [s * 30, 72],
      [s * 34.6, 69.6],
      [s * 38.4, 74],
      [s * 37.6, 84],
      [s * 34, 91],
      [s * 30, 89],
    );
    draw(pad, e, s < 0 ? P.skin : P.skinSh, [
      [s < 0 ? P.skinSh : '#a86f50', limb(1.4, [s * 34.2, 76], [s * 34.8, 83.6])],
      ...(s > 0 ? ([[P.rim, lee(e, 2)]] as Spot[]) : []),
    ]);
  }
  const [bl, br] = o.brow ?? [
    ['rest', 0],
    ['up', -2],
  ];
  pad.stamp(X - 26, R(74), eyeMap(o, false), MKEY).stamp(X + 7, R(74), eyeMap(o, true), MKEY);
  pad.stamp(X - 27, R(66) + bl[1], BROWS[bl[0]], MKEY).stamp(X + 8, R(66) + br[1], flip(BROWS[br[0]]), MKEY);
  // burun: uzun, düz, ince sırt
  tint(pad, poly([-2.6, 74], [0, 74], [0, 91], [-4, 91]), P.skinHi, [P.skin]);
  tint(pad, poly([2.4, 72], [4.6, 82], [5.6, 91], [5.6, 95], [2.4, 94]), P.skinSh, [P.skin]);
  // göz altı: ince tek çizgi, uykusuz ama yaşlı değil
  tint(pad, any(limb(0.6, [-22, 87], [-13, 88.4]), limb(0.6, [22, 87], [13, 88.4])), P.skinSh, [P.skin]);
  pad.stamp(X - 6, R(93), NOSE, MKEY);
  pad.stamp(X - 8, R(100), MOUTHS[o.mouth ?? 'smile'], MKEY);
  hair(pad, o.wind ?? -0.7, o.wave ?? 0);
}

// ---------- gövde
const SIDE: Pt[] = [
  [1, 128],
  [22, 120],
  [36, 122],
  [52, 128],
  [63, 136],
  [69, 148],
  [72, 166],
  [74, 190],
];
/** ensedeki kapüşon: başın arkasında kalın halka, içi karanlık */
function hoodBack(pad: InkPad) {
  const ring = soft(
    [-50, 128],
    [-49, 110],
    [-40, 98],
    [-22, 93],
    [22, 93],
    [40, 98],
    [49, 110],
    [50, 128],
    [30, 144],
    [-30, 144],
  );
  draw(pad, ring, P.hood, [
    [P.hoodHi, limb(2.6, [-45, 122], [-43, 111], [-36, 102.6], [-26, 98.4])],
    [P.hoodSh, (u) => u > 30],
    [P.rim, (u, y) => u > 26 && lee(ring, 3, 0.6)(u, y)],
    [P.hoodIn, soft([-36, 126], [-34, 110], [-20, 103], [20, 103], [34, 110], [36, 126], [0, 146])],
  ]);
}
/** kapüşonlu: iki yan simetrik; kollar gövdeden ayrı okunur, altta kanguru cebi */
function torso(pad: InkPad, wind: number) {
  const side = smooth([...SIDE, [74, 200], [0, 200]], 4).filter(([, y]) => y < 196),
    r = inPoly([[0, 126], ...side.filter(([u]) => u > 0.6), [74, 192], [0, 192]]),
    both: Mask = (u, y) => r(Math.abs(u), y);
  draw(pad, both, P.hood, [
    [P.hoodHi, poly([-58, 141], [-50, 134], [-38, 130], [-40, 136], [-52, 142], [-58, 152])],
    [P.hoodHi, poly([-40, 158], [-28, 152], [-18, 154], [-30, 160], [-38, 172])],
    [P.hoodSh, poly([-80, 170], [-58, 162], [-51, 190], [-80, 190])],
    [P.hoodSh, (u, y) => u > 60 - (y - 136) * 0.02 || (u > 50 - (y - 150) * 0.2 && u < 54 && y > 150)],
    [P.hoodSh, poly([14, 156], [34, 148], [38, 153], [20, 164], [16, 176])],
    [P.rim, (u, y) => lee(both, 3, -1)(u, y) && u > 38],
  ]);
  for (const s of [-1, 1]) pen(pad, 0.95, [s * 49, 146], [s * 52, 156], [s * 54, 170], [s * 54, 190]);
  // kanguru cebi
  pen(pad, 0.95, [-31, 190], [-25, 173], [25, 173], [31, 190]);
  tint(pad, limb(0.9, [-23, 176], [23, 176]), P.hoodHi, [P.hood]);
  // boyun
  draw(pad, poly([-17, 100], [17, 100], [18, 124], [0, 143], [-18, 124]), P.skinSh, [
    [P.skin, poly([-20, 118], [-9, 121], [-1, 143], [-20, 143])],
  ]);
  // öne inen iki kalın kenar
  const roll: Pt[] = [
    [46, 112],
    [44, 124],
    [33, 134],
    [18, 142],
    [2, 152],
    [-1, 146],
    [9, 133],
    [21, 122],
    [30, 110],
    [38, 104],
  ];
  const l = inPoly(smooth(flipU(roll))),
    q = inPoly(smooth(roll));
  draw(pad, l, P.hood, [
    [P.hoodHi, limb(2, [-41, 113], [-38, 122], [-27, 130], [-14, 138])],
    [P.hoodSh, lee(l, -2.4, 3.4)],
  ]);
  draw(pad, q, P.hood, [
    [P.hoodHi, limb(1.6, [30, 117], [22, 126], [12, 135])],
    [P.hoodSh, lee(q, 2.4, 3)],
    [P.rim, (u, y) => u > 34 && lee(q, 2.6)(u, y)],
  ]);
  // ipler: rüzgâr nereye eserse
  for (const [s, len] of [
    [-1, 25],
    [1, 22],
  ] as const) {
    const a: Pt = [s * 13, 142],
      e: Pt = [a[0] + wind * 17, a[1] + len - Math.abs(wind) * 6],
      m = swoosh([a, [a[0] + wind * 3, a[1] + len * 0.7], e], (t) => (t > 0.86 ? 2.5 : 1.7));
    draw(pad, m, P.cord, [[P.cordSh, lee(m, 1.2, 1)]], 1);
  }
}
/** kol: konik kumaş, sol üstte ışık, sağ altta gölge; ucunda lastikli manşet */
function sleeve(pad: InkPad, a: Pt, b: Pt, ra = 16, rb = 11.5, o: { rim?: boolean; cuff?: boolean } = {}) {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = Math.hypot(ex, ey),
    m: Mask = (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (L * L))),
        r = ra + (rb - ra) * t;
      return (
        (x - a[0]) * ex + (y - a[1]) * ey <= L * L &&
        (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r
      );
    };
  draw(pad, m, P.hood, [
    [P.hoodHi, (x, y) => m(x - 7, y - 4) && !m(x - 4, y - 3) && m(x - 3, y - 2)],
    [P.hoodSh, lee(m, 6, 4)],
    ...(o.rim ? ([[P.rim, lee(m, 3)]] as Spot[]) : []),
  ]);
  if (o.cuff === false) return;
  const n = [ex / L, ey / L],
    q = (along: number, across: number): Pt => [
      b[0] + n[0] * along - n[1] * across,
      b[1] + n[1] * along + n[0] * across,
    ];
  pen(pad, 0.8, q(-18, -rb + 1), q(-13, -rb + 8));
  const cuff = poly(q(-6, rb - 0.6), q(2, rb - 1.6), q(2, -rb + 1.6), q(-6, -rb + 0.6));
  draw(pad, cuff, P.hood, [[P.hoodSh, lee(cuff, 5, 2)]]);
  for (const v of [-6, -2, 2, 6]) tint(pad, limb(0.6, q(-5, v), q(1, v)), P.hoodSh, [P.hood]);
}

// ---------- eller (erkek eli: dört parmak 0,32 H)
/** İşaret parmağı yukarı, öbür üçü avuca kıvrık, başparmak önde. */
function pointing(pad: InkPad, f: Loc) {
  draw(pad, loc(f, limb(7, [-1, 6], [-1, 17])), P.skin, [[P.skinSh, loc(f, (u) => u > 2)]]);
  draw(pad, loc(f, cone([-6, 2], [-6.8, -27], 3.7, 2.6)), P.skin, [
    [P.skinSh, loc(f, (u) => u > -5.4)],
    [P.skinHi, loc(f, (u, v) => u < -5.6 && v < -25)],
  ]);
  draw(pad, loc(f, limb(0.7, [-8.4, -11], [-6.4, -11])), P.skinSh, [], 0);
  draw(pad, loc(f, soft([-10, -7], [6, -9], [13, -5], [12, 8], [4, 12], [-9, 11])), P.skin, [
    [P.skinSh, loc(f, (u, v) => v > 5 || u > 9)],
  ]);
  const curl = [1, 7, 12.6].map((x, i): [number, Mask] => [
    x,
    loc(f, cone([x, -8.6 + i * 1.5], [x, 1 + i * 0.4], 3, 2.6)),
  ]);
  draw(pad, any(...curl.map((q) => q[1])), P.skin);
  for (const [x, m] of curl) draw(pad, m, P.skin, [[P.skinSh, loc(f, (u, v) => u > x + 0.9 || v > 1.2)]], 1);
  draw(pad, loc(f, cone([-9, 7], [3.6, 3.4], 3.3, 2.6)), P.skin, [[P.skinSh, loc(f, (_, v) => v > 6.2)]], 1);
}
/** Açık avuç: dört parmak yelpaze, başparmak ayrı. `s` = 1 başparmak solda, −1 sağda; `bend` parmak uçlarını yatırır. */
function open(pad: InkPad, f: Loc, s: 1 | -1 = 1, bend = 0) {
  const S = (p: Pt): Pt => [p[0] * s, p[1]],
    base = loc(
      f,
      soft(
        ...(
          [
            [-11, -1],
            [0, -4],
            [11, -1],
            [11.6, 9],
            [7.6, 20],
            [7, 28],
            [-7, 28],
            [-8, 20],
            [-12, 9],
          ] as Pt[]
        ).map(S),
      ),
    ),
    thumb = loc(f, any(cone(S([-8, 15]), S([-17, 5]), 4, 3.2), cone(S([-17, 5]), S([-19, -5]), 3.2, 2.4)));
  draw(pad, any(thumb, base), P.skin, [
    [P.skinSh, lee(base, 3, 1.4)],
    [P.skinSh, loc(f, (u, v) => v > 21 && u * s > -5)],
  ]);
  const all = [
    [-8.6, -0.16, 23],
    [-2.9, -0.04, 27],
    [2.9, 0.08, 25],
    [8.4, 0.22, 19],
  ].map(([x, a, l]) => {
    const k: Pt = [x + Math.sin(a) * l * 0.5, -1 - Math.cos(a) * l * 0.5],
      b = a + bend,
      tip: Pt = [k[0] + Math.sin(b) * l * 0.5, k[1] - Math.cos(b) * l * 0.5];
    return loc(f, any(cone(S([x, 2]), S(k), 3, 2.8), cone(S(k), S(tip), 2.8, 2.1)));
  });
  draw(pad, any(...all), P.skin);
  for (const m of all) draw(pad, m, P.skin, [[P.skinSh, lee(m, 1.7, 0.6)]], 1);
  // avuç içi parmak köklerini örter; iki çizgi
  tint(pad, loc(f, inOval(0, 5.4, 9.4, 4.6)), P.skin, [INK, P.skinSh]);
  tint(
    pad,
    loc(f, any(limb(0.6, S([-7, 7]), S([2, 6]), S([8, 3])), limb(0.6, S([-5, 9]), S([-2, 15]), S([-3, 20])))),
    P.skinSh,
    [P.skin],
  );
}
/**
 * Tableti alttan tutan sol el: ekran bize dönük, avuç tabletin arkasında; `[x, y]` alt kenarda elin ortası. Önce arkada
 * kalan ayası ve bileği (`holdBack`), sonra tablet, en son alt çerçeveye öne basan başparmak (`holdThumb`).
 */
function holdBack(pad: InkPad, [x, y]: Pt) {
  const p = soft(
    [x - 14, y - 8],
    [x + 14, y - 8],
    [x + 13.6, y + 7],
    [x + 9, y + 21],
    [x - 8, y + 21],
    [x - 14, y + 9],
  );
  draw(pad, p, P.skin, [[P.skinSh, (u, v) => u > x + 6 || v > y + 15 || v < y + 4.4]]);
}
function holdThumb(pad: InkPad, [x, y]: Pt) {
  const m = any(
    cone([x - 7, y + 10], [x - 12, y - 1], 5, 3.6),
    cone([x - 12, y - 1], [x - 9.4, y - 12], 3.6, 2.6),
  );
  draw(pad, m, P.skin, [
    [P.skinSh, lee(m, 2, 1.4)],
    // kısa tırnak
    [P.skinHi, inOval(x - 9.8, y - 12, 1.7, 2)],
  ]);
  // başparmağın kökü avuca çizgisiz bağlanır
  tint(pad, inOval(x - 4.6, y + 12, 5, 5), P.skin, [INK, P.skinSh]);
}

// ---------- radar, kâğıt, esinti
interface Radar {
  o: Pt;
  sweep: number;
  /** boss: [açı, uzaklık 0…1] */
  blip?: Pt;
  alarm?: boolean;
  cloud?: boolean;
}
/** Yeşil kasa, üç halka, dönen tarama dilimi, kırmızı nokta; yazı yok. */
function radar(pad: InkPad, { o: [X, Y], sweep, blip, alarm, cloud }: Radar) {
  const box = (a: number, b: number, c = 3): Mask =>
    poly(
      [X - a + c, Y - b],
      [X + a - c, Y - b],
      [X + a, Y - b + c],
      [X + a, Y + b - c],
      [X + a - c, Y + b],
      [X - a + c, Y + b],
      [X - a, Y + b - c],
      [X - a, Y - b + c],
    );
  const kase = box(26, 28, 4);
  draw(pad, kase, P.box, [
    [P.boxSh, lee(kase, 5, 5)],
    [P.boxHi, (u, y) => kase(u, y) && (u < X - 23.4 || y < Y - 25.4) && u < X + 14 && y < Y + 12],
    [P.rim, lee(kase, 2.6)],
  ]);
  const glass = box(20.5, 22.5, 2),
    G = [P.glass, P.glassHi, P.ring];
  draw(pad, glass, P.glass, [[P.glassHi, poly([X - 21, Y - 23], [X - 6, Y - 23], [X - 21, Y - 6])]], 1);
  const at = (a: number, r: number): Pt => [X + Math.cos(a) * r, Y + Math.sin(a) * r],
    ring = (r: number, c: string, w = 0.8) =>
      tint(pad, (u, y) => Math.abs(Math.hypot(u - X, y - Y) - r) < w, c, [...G, P.sweep]);
  tint(
    pad,
    (u, y) => {
      const d = (sweep - Math.atan2(y - Y, u - X) + 25.13) % 6.283;
      return Math.hypot(u - X, y - Y) < 18 && d < 0.8;
    },
    P.ring,
    G,
  );
  ring(18, alarm ? P.blip : P.ring, 1);
  ring(11.6, P.ring);
  ring(5, P.ring);
  tint(pad, limb(0.9, [X, Y], at(sweep, 17)), P.sweep, G);
  if (cloud) {
    draw(
      pad,
      any(
        inOval(X - 5, Y - 2, 7, 5),
        inOval(X + 4, Y - 3.4, 7.4, 7),
        limb(2.6, [X - 9, Y + 1], [X + 9, Y + 1]),
      ),
      P.gustHi,
      [[P.gust, (_, y) => y > Y + 0.6]],
      1,
    );
    for (const [u, y] of [
      [-7, 7],
      [0, 9],
      [7, 7],
    ])
      tint(pad, limb(0.9, [X + u, Y + y], [X + u - 2, Y + y + 4]), P.gust);
  }
  if (blip) {
    const [x, y] = at(blip[0], blip[1] * 17);
    draw(pad, inOval(x, y, 2.9, 2.9), P.blip, [[P.blipHi, inOval(x - 0.8, y - 0.8, 1.2, 1.2)]], 1);
  }
}
/** A4: bir köşesi rüzgârla kıvrık; gri satır izleri, yazı yok */
function sheet(pad: InkPad, o: Pt, a: number, k = 1, turn = 1) {
  const f: Loc = { o, a },
    w = 10 * k * turn,
    h = 13 * k,
    m = loc(
      f,
      inPoly(
        smooth(
          [
            [-w, -h],
            [0, -h + 2 * k],
            [w, -h - 1.6 * k],
            [w + 1.4 * k, 0],
            [w, h - 2 * k],
            [0, h + 1.6 * k],
            [-w, h],
            [-w - 1.4 * k, 0],
          ],
          3,
        ),
      ),
    );
  draw(pad, m, P.paper, [
    [
      P.paperSh,
      any(
        lee(m, 3.4, 1),
        loc(f, (x, y) => x + y > (w + h) * 0.72),
      ),
    ],
  ]);
  for (let y = -h + 6; y < h - 4; y += 4.6)
    tint(
      pad,
      loc(f, (x, v) => Math.abs(v - y) < 0.8 && x > -w * 0.62 && x < w * (Math.round(y) % 2 ? 0.62 : 0.3)),
      P.line,
      [P.paper, P.paperSh],
    );
}
/** esinti: iki ucu sivri şerit, içi beyaz */
function gust(pad: InkPad, p: [Pt, Pt, Pt], r = 2.6) {
  const m = swoosh(p, (t) => r * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7, 0, 1, 70);
  draw(pad, m, P.gust, [[P.gustHi, swoosh(p, (t) => r * 0.46 * Math.sin(Math.PI * t), 0, 1, 70)]], 1);
}

// ---------- pozlar
interface Pose extends Face {
  body?: Pt;
  head?: Pt;
  /** her şeyin arkasında (esinti) */
  under?(pad: InkPad): void;
  /** baştan sonra (öne) */
  front(pad: InkPad): void;
}
/** radar sağ elde, omuz hizasında */
const hold = (pad: InkPad, r: Omit<Radar, 'o'>, o: Pt = [83, 121]) => {
  sleeve(pad, [90, 214], [o[0] + 1, o[1] + 51], 16, 11.5, { rim: true });
  const h: Pt = [o[0], o[1] + 29];
  holdBack(pad, h);
  radar(pad, { ...r, o });
  holdThumb(pad, h);
};
/** sol el parmak havada */
const finger = (pad: InkPad, f: Loc) => {
  sleeve(pad, [-76, 206], out(f, [-1, 26]), 17, 12);
  pointing(pad, f);
};
/** hava durumu sunar gibi avucuyla ekranı gösterir */
const say = (mouth: Face['mouth'], i: number): Pose => ({
  body: [-2, i],
  head: [0, -i],
  look: 2,
  mouth,
  wind: -0.7,
  wave: 8 + i,
  front(pad) {
    hold(pad, { sweep: i * 0.8, blip: [1.2, 0.86], cloud: true }, [84, 114]);
    const f: Loc = { o: [22, 160 - i], a: 1.12 };
    sleeve(pad, [-66, 190], out(f, [0, 27]), 17, 11.5);
    open(pad, f, 1, -0.12);
  },
});
export const ERHAN_INK_POSES: Pose[] = [
  // 0 bekleyiş: radar elde, nokta kenarda; yüzünde "hava dönecek"
  {
    wave: 0,
    look: 2,
    front: (pad) => hold(pad, { sweep: -0.6, blip: [-0.75, 0.88] }),
  },
  // 1 dinler: parmağını ıslatır, gözü boss'ta
  {
    body: [-2, 0],
    look: 4,
    mouth: 'lick',
    wave: 1,
    brow: [
      ['rest', -1],
      ['up', -3],
    ],
    front(pad) {
      hold(pad, { sweep: 0.6, blip: [-0.6, 0.56] });
      finger(pad, { o: [-12, 134], a: 0.55 });
    },
  },
  // 2 parmak havada: rüzgârın yönünü yoklar
  {
    look: -1,
    lift: 1,
    eyes: 'wide',
    mouth: 'flat',
    wind: -0.95,
    wave: 2,
    head: [1, 0],
    brow: [
      ['up', -4],
      ['up', -4],
    ],
    under(pad) {
      gust(pad, [
        [-30, 26],
        [-62, 4],
        [-100, 18],
      ]);
      gust(pad, [
        [-34, 50],
        [-70, 34],
        [-101, 44],
      ]);
    },
    front(pad) {
      hold(pad, { sweep: 1.9, blip: [-0.4, 0.3], alarm: true });
      finger(pad, { o: [-68, 88], a: -0.04 });
    },
  },
  // 3–4 "olmaz": baş iki yana, gözler kapalı, parmak hâlâ havada
  ...([-1, 1] as const).map((d, i): Pose => ({
    head: [d * 3, 1],
    eyes: 'shut',
    mouth: 'no',
    wind: -0.75,
    wave: 3 + i,
    brow: [
      ['up', -2],
      ['up', -2],
    ],
    front(pad) {
      hold(pad, { sweep: 3.2 + i * 1.3, blip: [0, 0], alarm: i === 0 });
      finger(pad, { o: [-67 + d * 2, 92], a: d * 0.2 });
    },
  })),
  // 5 imza: kol geride, rüzgâr avucuna toplanır
  {
    body: [-5, 2],
    head: [2, 0],
    look: 4,
    eyes: 'keen',
    mouth: 'flat',
    wind: -1,
    wave: 5,
    brow: [
      ['low', 0],
      ['low', 0],
    ],
    under(pad) {
      gust(
        pad,
        [
          [-46, 74],
          [-58, 40],
          [-92, 64],
        ],
        3,
      );
      gust(
        pad,
        [
          [-91, 76],
          [-95, 126],
          [-70, 150],
        ],
        2.8,
      );
      sheet(pad, [-78, 30], 0.7, 0.86);
      sheet(pad, [-85, 164], -0.5, 0.7);
    },
    front(pad) {
      const f: Loc = { o: [-70, 112], a: -0.5 };
      sleeve(pad, [-66, 206], out(f, [0, 28]), 17, 12);
      open(pad, f, -1, 0.1);
    },
  },
  // 6 savurma: tek el, rüzgâr boss tarafına; saç, ipler ve kâğıtlar peşinden, yüzü sakin
  {
    body: [2, 3],
    head: [-3, 0],
    look: 4,
    mouth: 'blow',
    wind: 1,
    wave: 6,
    brow: [
      ['up', -1],
      ['up', -2],
    ],
    under(pad) {
      gust(
        pad,
        [
          [38, 104],
          [64, 66],
          [98, 64],
        ],
        3.4,
      );
      gust(
        pad,
        [
          [44, 122],
          [70, 94],
          [101, 95],
        ],
        3.8,
      );
      gust(
        pad,
        [
          [50, 168],
          [78, 172],
          [100, 159],
        ],
        3,
      );
    },
    front(pad) {
      sheet(pad, [80, 58], 1.05, 0.95);
      sheet(pad, [92, 113], 0.45, 0.76, 0.8);
      const f: Loc = { o: [66, 142], a: 1.1 };
      sleeve(pad, [-58, 152], [6, 184], 17, 15, { cuff: false });
      sleeve(pad, [2, 184], out(f, [0, 28]), 15.5, 11.5);
      open(pad, f, 1, -0.1);
    },
  },
  // 7 hava açtı: saç iner, radar boş, son kâğıt avucuna iner
  {
    body: [-1, 1],
    eyes: 'shut',
    mouth: 'calm',
    wind: 0,
    wave: 7,
    brow: [
      ['up', -2],
      ['up', -2],
    ],
    front(pad) {
      hold(pad, { sweep: 0.2 });
      const f: Loc = { o: [-66, 146], a: -0.35 };
      sleeve(pad, [-58, 214], out(f, [0, 28]), 17, 12);
      open(pad, f, -1);
      sheet(pad, [-74, 92], 1.3, 0.95);
    },
  },
  say('talk', 0),
  say('talk2', 1),
];

export function erhanInkPose(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, K, [MID, 44], [104, 1], 2, 3),
    body = o.body ?? [0, 0],
    at: Pt = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  pad.shift = body;
  o.under?.(pad);
  hoodBack(pad);
  torso(pad, o.wind ?? -0.7);
  pad.shift = at;
  head(pad, o);
  pad.shift = body;
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `ERHAN_FIGURE_FRAMES` ile aynı anahtarlar. */
export const ERHAN_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  ERHAN_INK_POSES.map((o, i) => [`erhanf_${i}`, () => erhanInkPose(o)]),
);
/** Sıraya bağlı olmayan ek kare: lafının sonunda ağzı kapanır. */
export const ERHAN_INK_EXTRA: Record<string, () => InkFrame> = {
  erhanf_said: () => erhanInkPose(say('smile', 0)),
};
/** Yüz merkezi (kare pikseli) */
export const ERHAN_INK_FACE: Pt[] = ERHAN_INK_POSES.map(({ body = [0, 0], head: h = [0, 0] }) => [
  104 + body[0] + h[0],
  78 + body[1] + h[1],
]);
