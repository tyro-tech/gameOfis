import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * Murat Bey v2 (Cenk 2026-12-22: "diğer ana karakterleri de böyle detaylandıralım"): çay ocağındaki Murat (`muratCounter`) da
 * buradan; saha seti ve büyük figür kahraman kaydını (`art/hero-look.ts`) bekler.
 * Kimlik (bugünkü `murat_0..5` ve `ui/heroArt.ts` büstü): kısa siyah saç yana taranmış, şakaklarda kır (45), dolgun
 * siyah bıyık, lacivert kazak, beyaz askılı önlük (cepte kırmızı kalem), koyu pantolon, siyah ayakkabı, gümüş tepside
 * iki ince belli çay. Güleryüzlü ve sakin.
 *
 * Duruş: dik; yakın el hep arkada, tepsi uzak elin avucunda. Gövde yürürken iner çıkar, tepsi inip çıkmaz: bir damla
 * dökülmez. Silahı Tepsi Turu: tepsiyi parmağında çevirir, fırlatır, dönen tepsiyi avucuyla karşılar (bardaklar dolu).
 * Yığılmada tepsi havada kalır, yatay iner, karnına konar; bir kare tek gözü açıktır (`murat_death_5`).
 *
 * Saha seti `art/pinar-art.ts` ile aynı ölçü ve ad düzeni: 64×60, sağa bakan 3/4 önden, taban çizgisi y=46, çapa
 * `MURAT_ANCHOR` eski atlasla aynı dünya noktası. Büyük figür 120×92 (`muratf_0..5`, `MURAT_FIGURE_SEQ`): bekleyiş,
 * çay koyuş (boss bağırırken; dinler), bardak dolunca tek bakış, tepsi parmakta, fırlatış, çayı uzatıp lafını söyleyiş.
 */

const NAVY = tones('#0d1326', '#17203b', '#212e55', '#2e4175', '#465c96', '#7a91c8');
const APRON = tones('#8d877c', '#bdb6a8', '#dad4c6', '#f3efe6', '#ffffff', '#ffffff');
const PANTS = tones('#0f1219', '#1a1e29', '#282d3b', '#383f50', '#515a70', '#77829c');
const PANTS_FAR = tones('#0c0e14', '#141720', '#1f232e', '#2c313f', '#3d4455', '#515a70');
const SHOE = tones('#08080c', '#101018', '#1c1c27', '#2c2c3a', '#55556c', '#b4b4cc');
const SKIN = tones('#874837', '#b0664a', '#d58f69', '#eeb68c', '#fed5ae', '#ffebcf');

/** harf → renk (baş, tepsi, bardak haritaları) */
const KEY: Record<string, string> = {
  n: '#14121a',
  h: '#23202b',
  H: '#3b3746',
  s: '#6d687b',
  // şakaktaki kır
  G: '#a6a2ac',
  g: '#6f6b78',
  L: '#fed5ae',
  M: '#eeb68c',
  S: '#d58f69',
  d: '#c0785a',
  D: '#93533f',
  B: '#17141c',
  b: '#393442',
  l: '#1a1019',
  w: '#fffdf6',
  e: '#2b150e',
  v: '#dc9d76',
  q: '#ea9c7c',
  m: '#96493d',
  r: '#6a1c20',
  t: '#ffffff',
  // çelik
  '1': '#ffffff',
  '2': '#e4eaf2',
  '3': '#bcc6d6',
  '4': '#8d98ae',
  '5': '#5d667c',
  // ince belli
  W: '#f4fbff',
  c: '#ffc9a0',
  R: '#dd4a24',
  o: '#97220f',
  // demlik
  p: '#5a1015',
  k: '#8a1c22',
  x: '#b32c2c',
  X: '#d6433a',
  y: '#f0705c',
  Y: '#ffc0ae',
};

type Eyes = 'calm' | 'smile' | 'shut' | 'grit' | 'open' | 'peek' | 'sharp';
/** Baş 13×14: soldan ayrık kısa saç, şakakta kır, dolgun bıyık; ağız bıyığın altında yarım gülümser. */
const HEAD = [
  '.............',
  '...hHHHhhn...',
  '..HssHHhhhnn.',
  '.hHsHHhhhhhhn',
  '.GnHLLnhhhhnn',
  '.GgLLLLLLnnnn',
  '.GgLLLLLLMMgn',
  '.gMLLLLLLMMS.',
  'DdMLLLLLLMMS.',
  'dSMqLLLLSdqS.',
  '.dMLLbBBBBMS.',
  '..MLbBBBBBBS.',
  '..SSMMmmmMMS.',
  '...SSMMMMSS..',
];
const HEAD_AT: Pt = [-6, -12];
/** kaş, kapak, kirpik, göz; köşe baş haritasında (4, 5) */
const EYES: Record<Eyes, string[]> = {
  calm: ['BBB.BBB', '.......', 'vll.vll', 'wee.wee'],
  smile: ['BBB.BBB', '.......', 'lll.lll', 'l.l.l.l'],
  shut: ['BBB.BBB', '.......', 'vvv.vvv', 'lll.lll'],
  grit: ['BBB.BBB', '.......', 'll...ll', '.ll.ll.'],
  open: ['BBB.BBB', '.......', 'wee.wee', 'wee.wee'],
  peek: ['....BBB', 'BBB....', 'vvv.vll', 'lll.wee'],
  sharp: ['BBB.BBB', '.......', 'lll.lll', 'wwe.wwe'],
};
const EYES_AT: Pt = [4, 5];
/** İnce belli 4×6 */
const GLASS = ['WWWW', 'cRRo', 'cRRo', '.Ro.', 'cRRo', 'cRoo'];
/** boş bardak (dolmadan önce) ve yarısı dolu */
const GLASS_EMPTY = ['WWWW', 'W223', 'W223', '.23.', 'W223', 'W333'];
const GLASS_HALF = ['WWWW', 'W223', 'W223', '.Ro.', 'cRRo', 'cRoo'];
/** Demlik 9×7, dik ve eğik (ağzı sağda, kulp solda) */
const POT = ['....2....', '..t1123..', 'k.kkkkk.X', 'k.YyXXxXx', 'k.yXXXxx.', '.kyXXXx..', '..xxxkk..'];
const POT_TILT = ['....23...', '..kt112..', '.k.kkk1..', 'k.YyXXkk.', 'k.yXXXXxX', '.kxXXXxxX', '...kxxk.x'];
/** Tepsi 13×3 (yandan) + iki tabak */
const TRAY = ['.1222.12223..', '1222222333334', '.34444455555.'];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface MuratPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  /** önlük eteği gövdeyi geriden izler */
  sway?: number;
  /** yakın kol; verilmezse el arkada (`bob`: dirsek oynaması) */
  near?: Arm;
  bob?: number;
  far: Arm;
  /**
   * tepsi: elde (varsayılan), `level` kare pikselinde sabit yükseklik (gövde sallanır, tepsi sallanmaz), `null` elde
   * değil. `hop`: bardakların tepsiden kalkması
   */
  tray?: { level?: number; hop?: number; dx?: number } | null;
  /** boş el: avuç açık (yukarı) ya da ileri uzanan parmaklar */
  palm?: 'up' | 'out' | 'tip';
  /** başka kare (çay ocağı): boy, gövde ortası, taban çizgisi; verilmezse saha karesi */
  frame?: { w: number; h: number; cx: number; foot: number };
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const MURAT_W = 64,
  MURAT_H = 60,
  MURAT_FOOT = 45;
/** Atlas çapası: eski karede 31/34 (taban çizgisinin 3 px üstü); yeni karede aynı dünya noktası */
export const MURAT_ANCHOR = { x: 0.5, y: 44 / MURAT_H };
const CX = 31,
  HIP = -13.8,
  NECK = -24.2;

/** İki kemikli bacak: koyu pantolon, siyah ayakkabı. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt, base: Pt) {
  const fx = base[0] + foot[0],
    y = base[1] + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 3,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 5.2 * 5.2 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.8],
    [kn[0], kn[1], 2.3],
    [ax, ay, 2],
  ]);
  const id = c.fill(SHOE, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.8) / 3.5,
      ny = (py - y + 0.2) / 2.8;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.8, ny * 0.85) : 0;
  });
  c.line(
    '#08080c',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  ).px('#dcdcea', fx + 2, Math.round(y) - 3, id);
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}
/** haritayı 90° çevir: sırtüstü (yüz yukarı, baş solda) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};

/** Tepsi + iki dolu bardak; (x, y) tepsi alt çizgisinin ortası. */
function tray(c: Cel, x: number, y: number, hop = 0) {
  const X = Math.round(x) - 6,
    Y = Math.round(y) - 2;
  stampAt(c, TRAY, X, Y);
  stampAt(c, GLASS, X + 2, Y - 6 - hop);
  stampAt(c, GLASS, X + 7, Y - 6 - (hop ? hop + 1 : 0));
}
/** bardaklardan ince buhar: dış çizgisiz, siluetin arkasında */
const steam = (x: number, y: number, k: number, n = 4) => {
  const on = new Set<string>();
  for (let i = 0; i < n; i++) {
    const w = [0, 1, 1, 0, -1, -1][(i + k) % 6];
    if ((i + k) % 5 !== 4) on.add(`${Math.round(x) + w},${Math.round(y) - i}`);
  }
  return (c: Cel) => c.light((a, b) => (on.has(`${Math.floor(a)},${Math.floor(b)}`) ? '#e9eef4' : null));
};

function arm(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * 1.8, ha[1] - ((ha[1] - el[1]) / d) * 1.8],
    r = far ? 1.9 : 2.2;
  c.ball(SKIN, ha[0], ha[1], 1.8, 1.7);
  c.limb(
    NAVY,
    [
      [s[0], s[1], r + 0.3],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.2],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

export function muratFigure(o: MuratPose): Cel {
  const k = o.frame ?? { w: MURAT_W, h: MURAT_H, cx: CX, foot: MURAT_FOOT },
    base: Pt = [k.cx, k.foot],
    c = new Cel(k.w, k.h),
    X = k.cx + (o.x ?? 0),
    Y = k.foot + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    sw = o.sway ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 10, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.4, NECK + (o.head?.[1] ?? 0)),
    fs = T(4, NECK + 3.2),
    ns = T(-4.6, NECK + 3.2),
    bob = o.bob ?? 0,
    // arkadaki el: dirsek sırtın gerisinde
    el: Pt = [ns[0] - 2.8, ns[1] + 5 + bob];
  if (!o.near)
    c.limb(NAVY, [
      [el[0], el[1], 2],
      [X - 1, Y + HIP - 1.4 + bob * 0.5, 1.8],
    ]);
  leg(c, true, T(2.4, HIP), o.feet[1], base);
  leg(c, false, T(-2.2, HIP), o.feet[0], base);
  // gövde: dik sırt, düz omuz
  c.poly(
    NAVY,
    [
      T(-1.6, NECK),
      T(-4.6, NECK + 0.8),
      T(-6, NECK + 3),
      T(-5.6, NECK + 7),
      T(-5, HIP + 0.8),
      T(5.4, HIP + 0.8),
      T(5.8, NECK + 7),
      T(5.6, NECK + 3.2),
      T(4.6, NECK + 1),
      T(2.6, NECK),
    ],
    (x, y) => toneOf((x - X - ln * 0.4 + 0.2) / 8, (y - Y - HIP + 5) / 9),
  );
  // önlük: göğüslük + etek (dizin üstünde biter, geriden sallanır)
  const ap = c.poly(
    APRON,
    [
      T(-2, NECK + 4.4),
      T(4.8, NECK + 4.4),
      T(5.6, HIP - 2.6),
      [X + 5.8 + sw * 0.5, Y + HIP + 1.4],
      [X + 5.6 + sw, Y + HIP + 3.6],
      [X - 3.4 + sw, Y + HIP + 3.6],
      [X - 3.8 + sw * 0.5, Y + HIP + 1.4],
      T(-3.2, HIP - 2.6),
    ],
    (x, y) => (x > X + 3.4 + ln * 0.5 ? 2 : y > Y + HIP + 2.6 ? 2 : x < X - 1.6 + ln * 0.5 ? 4 : 3),
    { cast: [0, 1] },
  );
  // kuşak, cep, kırmızı kalem
  c.line('#bdb6a8', [T(-3.4, HIP - 3), T(5.6, HIP - 3)], ap);
  c.line('#a9a294', [T(-0.8, HIP + 0.6), T(3.2, HIP + 0.6)], ap);
  c.px('#c8402a', ...T(0.4, HIP - 0.4), ap).px('#c8402a', ...T(0.4, HIP - 1.4), ap);
  // boyun, ribana yaka, askı
  c.limb(SKIN, [
    [hd[0] + 0.4, hd[1] - 1, 2.2],
    [T(0.8, NECK)[0], T(0, NECK + 0.4)[1], 2.1],
  ]);
  c.line('#465c96', [T(-1.4, NECK + 0.8), T(0.6, NECK + 1.8), T(3, NECK + 0.8)]);
  c.line('#ffffff', [T(-2.6, NECK + 1.4), T(-1.6, NECK + 4)]).line('#dad4c6', [
    T(4, NECK + 1.4),
    T(4.4, NECK + 4),
  ]);
  // baş
  const hxr = Math.round(hd[0]),
    hyr = Math.round(hd[1]);
  stampAt(c, HEAD, hxr + HEAD_AT[0], hyr + HEAD_AT[1]);
  stampAt(c, EYES[o.eyes ?? 'calm'], hxr + HEAD_AT[0] + EYES_AT[0], hyr + HEAD_AT[1] + EYES_AT[1]);
  // uzak kol gövdenin önünde: tepsiyi taşıyan el
  let far = o.far;
  const lv = o.tray?.level;
  if (lv !== undefined) far = { el: far.el, ha: [far.ha[0], lv + 1.6 - fs[1]] };
  const fh = arm(c, fs, far, true),
    fx = Math.round(fh[0]),
    fy = Math.round(fh[1]);
  if (o.tray !== null) {
    const ty = lv ?? fh[1] - 1.6;
    tray(c, fh[0] + (o.tray?.dx ?? 0), ty, o.tray?.hop);
    // parmak uçları tepsinin altında, başparmak kenarda
    c.box(KEY.M, fx - 1, Math.round(ty) + 1, 4, 1).box(KEY.S, fx, Math.round(ty) + 2, 2, 1);
  } else if (o.palm === 'up')
    c.box(KEY.M, fx - 1, fy - 1, 4, 1)
      .px(KEY.L, fx + 3, fy - 2)
      .px(KEY.L, fx - 2, fy - 2);
  else if (o.palm === 'out') c.box(KEY.L, fx, fy - 1, 4, 1).box(KEY.M, fx, fy, 3, 1);
  else if (o.palm === 'tip') c.box(KEY.L, fx, fy - 4, 1, 3);
  // yakın kol
  if (o.near) arm(c, ns, o.near, false);
  else
    c.limb(NAVY, [
      [ns[0], ns[1], 2.5],
      [el[0], el[1], 2.1],
    ]);
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
/** tepsi alt çizgisinin kare yüksekliği (bekleyiş ve yürüyüşte sabit) */
const LEVEL = 26;
const FAR: Arm = { el: [2.8, 4.6], ha: [10.2, 3.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];
const STAND: [Pt, Pt] = [
  [-2.8, 0],
  [2.8, 0],
];

/** Bekleyiş: nefes alır, tepsi kıpırdamaz; buhar oynar. */
function idleF(i: number) {
  return muratFigure({
    feet: STAND,
    y: pick(i, 0, 0, 1, 1),
    head: pick<Pt>(i, [0, 0], [0, 0], [0, -1], [0, 0]),
    bob: pick(i, 0, 0, -0.4, -0.4),
    far: { el: [2.8, pick(i, 4.6, 4.6, 4, 4)], ha: FAR.ha },
    tray: { level: LEVEL },
    under: steam(CX + 13, LEVEL - 9, i),
  });
}

/** Yürüyüş: dik ve acelesiz; el arkada, tepsi yere göre sabit, dizler farkı yutar. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.2, 0], [1.4, 0], [-2, 0], [-4.2, 0.6], [-1.8, 2.8], [2.2, 2]),
    y = pick(i, 1, 0, -1);
  return muratFigure({
    feet: [foot(i), foot(i + 3)],
    y,
    lean: 0.5,
    sway: pick(i, 0.8, 0, -0.8, 0.8, 0, -0.8),
    bob: pick(i, 0.4, 0, -0.4),
    far: { el: [2.8, 4.8 - y * 0.6], ha: FAR.ha },
    tray: { level: LEVEL },
    under: steam(CX + 11 - (i % 2), LEVEL - 9, i),
  });
}

/** hız yayı: (cx, cy) çevresinde `a0`→`a1`, uca doğru kalınlaşır */
const sweep =
  (cx: number, cy: number, r: number, a0: number, a1: number, k = 0.5, w = 2) =>
  (c: Cel) =>
    c.light((x, y) => {
      const dx = x - cx,
        dy = (y - cy) / k,
        u = (Math.atan2(dy, dx) - a0) / (a1 - a0);
      if (u < 0 || u > 1) return null;
      const e = Math.abs(Math.hypot(dx, dy) - r) / (0.5 + w * u);
      return e > 1 ? null : e < 0.5 ? '#ffffff' : '#c3ccdb';
    });
/** düz hız çizgileri (x0, y0 → x1, y1), ucu parlak */
const dash = (seg: [number, number, number, number][]) => (c: Cel) =>
  c.light((x, y) => {
    for (const [a, b, d, e] of seg) {
      const u = (x - a) / (d - a);
      if (u >= 0 && u <= 1 && Math.abs(y - 0.5 - b - (e - b) * u) < 0.5)
        return u > 0.45 ? '#ffffff' : '#c3ccdb';
    }
    return null;
  });
/** dönüş çizgileri: tepsinin iki yanında kısa yay */
const spin = (x: number, y: number, k: number) => (c: Cel) =>
  c.light((a, b) => {
    const dx = a - x,
      dy = (b - y) / 0.4,
      r = Math.hypot(dx, dy),
      t = (Math.atan2(dy, dx) + Math.PI * 2 + k) % Math.PI;
    return Math.abs(r - 10) < 1.1 && t < 1.9 ? (t < 0.8 ? '#ffffff' : '#c3ccdb') : null;
  });

/** Tepsi Turu: avuçtan parmağa, döner, geriye çeker, fırlatır; el arkada kalır, tepsi avuca geri konar. */
function attackF(i: number) {
  const P: MuratPose[] = [
    { feet: STAND, y: 1, lean: -0.4, far: { el: [3.4, 4.6], ha: [9.4, 5] }, eyes: 'calm' },
    {
      feet: [
        [-3, 0],
        [3.2, 0],
      ],
      lean: -0.8,
      eyes: 'calm',
      far: { el: [5.4, 1.4], ha: [8.4, -4.6] },
      palm: 'tip',
      tray: null,
      under: spin(CX + 12.4, 14, 0),
      after: (c) => tray(c, CX + 12, 15),
    },
    {
      feet: [
        [-3, 0],
        [3.2, 0],
      ],
      y: -1,
      lean: -1.4,
      eyes: 'smile',
      far: { el: [5.4, 0.8], ha: [8.4, -5.6] },
      palm: 'tip',
      tray: null,
      under: spin(CX + 11.8, 12, 1.6),
      after: (c) => tray(c, CX + 11, 13),
    },
    {
      feet: [
        [-4.4, 0],
        [4, 0.8],
      ],
      x: -1,
      y: 1,
      lean: -2.6,
      eyes: 'sharp',
      sway: -0.8,
      far: { el: [1.8, 5.4], ha: [-3, 8.4] },
    },
    {
      feet: [
        [-5.2, 0],
        [5.2, 0],
      ],
      x: 1,
      y: 1,
      lean: 3,
      eyes: 'sharp',
      sway: -1.6,
      far: { el: [5.4, 1], ha: [11.4, 0.4] },
      palm: 'out',
      tray: null,
      under: sweep(CX + 7, 27, 17, 2.1, 0.1, 0.42, 2.4),
      after: (c) => tray(c, CX + 25, 27),
    },
    {
      feet: [
        [-5.2, 0],
        [5.2, 0],
      ],
      x: 1,
      y: 1,
      lean: 2.6,
      eyes: 'calm',
      sway: 1.4,
      far: { el: [5.2, 1.2], ha: [11, 0.8] },
      palm: 'out',
      tray: null,
      under: dash([
        [47, 21, 59, 21],
        [51, 24, 62, 24],
        [47, 28, 57, 28],
      ]),
    },
    {
      feet: [
        [-3.4, 0],
        [3.4, 0],
      ],
      lean: 0.4,
      eyes: 'calm',
      far: { el: [3, 4.6], ha: [10.2, 4.8] },
      palm: 'up',
      tray: null,
      under: dash([
        [56, 13, 61, 11],
        [57, 17, 62, 15],
        [55, 20, 60, 18],
      ]),
      after: (c) => tray(c, CX + 16, 20, 1),
    },
    {
      feet: STAND,
      y: 1,
      eyes: 'smile',
      far: { el: [3, 4.6], ha: [10.2, 5] },
      tray: { hop: 1 },
      under: steam(CX + 13, LEVEL - 9, 2),
    },
  ];
  return muratFigure(P[i]);
}

export interface MuratFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): MuratFrame => ({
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

/** Vurulma: gövde geriye gider, tepsi yerinde; bardaklar bir an havalanıp geri oturur. */
function hitF(i: number): MuratFrame {
  const recoil = (k: number, hop: number) =>
    muratFigure({
      feet: [
        [-2.8 - k, 0],
        [2.8 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.4,
      lean: -k,
      head: [k * 0.3, 0],
      eyes: k > 1 ? 'grit' : 'calm',
      sway: k * 0.5,
      far: { el: [3.4, 4], ha: [10.2 + k * 1.2, 0] },
      tray: { level: LEVEL, hop },
    });
  return i === 0 ? flash(recoil(3, 0)) : i === 1 ? recoil(3, 2) : recoil(1, 0);
}

/** Sırtüstü yatış: baş solda, eller önlüğün iki yanında; tepsi (`at` alt çizgi) karnının üstünde. */
function lying(o: { y?: number; eyes: Eyes; knee?: number; at: Pt; hop?: number; under?: (c: Cel) => void }) {
  const c = new Cel(MURAT_W, MURAT_H),
    G = MURAT_FOOT + 1 - (o.y ?? 0),
    k = o.knee ?? 0;
  o.under?.(c);
  const shoe = (x: number, y: number) =>
    c.fill(SHOE, [x - 3, y - 6, x + 4, y + 3], (px, py) => {
      const nx = (px - x) / 2.5,
        ny = (py - y + 1.4) / 4;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
  c.limb(PANTS_FAR, [
    [39, G - 4, 2.5],
    [47, G - 3 - k * 0.4, 2.2],
    [53, G - 2.8, 2],
  ]);
  shoe(55.6, G - 2.6);
  c.limb(PANTS, [
    [38, G - 3.4, 2.8],
    [45, G - 3.6 - k, 2.4],
    [51, G - 3.4, 2],
  ]);
  shoe(53.2, G - 3.4);
  c.poly(
    NAVY,
    [
      [22, G - 6.4],
      [26, G - 8],
      [38, G - 7.6],
      [40, G - 4],
      [39.6, G],
      [23, G],
      [21.4, G - 3],
    ],
    (x, y) => toneOf((x - 32) / 13, (y - G + 3.4) / 8),
    undefined,
    true,
  );
  // önlük: göğüsten dize örtü gibi serilir
  const ap = c.poly(
    APRON,
    [
      [25.6, G - 7.6],
      [38, G - 8],
      [44.6, G - 7 - k * 0.8],
      [45.4, G - 4 - k * 0.7],
      [38.4, G - 3.6],
      [26, G - 3.6],
    ],
    (_, y) => (y < G - 6.4 ? 4 : 3),
  );
  c.line(
    '#bdb6a8',
    [
      [38, G - 8],
      [38, G - 4],
    ],
    ap,
  );
  c.px('#c8402a', 34, G - 6, ap).px('#c8402a', 35, G - 6, ap);
  stampAt(c, ccw(HEAD), 9, G - 13);
  stampAt(c, ccw(EYES[o.eyes].map((q) => q.padEnd(7, '.'))), 9 + EYES_AT[1], G - 13 + (13 - EYES_AT[0] - 7));
  // yakın kol yerde, gövdenin önünde; el yanında açık
  c.ball(SKIN, 36.4, G - 1.7, 2.2, 1.6);
  c.limb(NAVY, [
    [24.4, G - 3.4, 2.3],
    [29, G - 2.2, 2.1],
    [33, G - 1.9, 1.8],
  ]);
  tray(c, o.at[0], o.at[1], o.hop);
  return c;
}

/** Yığılma: gövde gider, tepsi havada yatay kalır, ağır ağır iner, karnına konar. Bir kare tek gözü açık. */
function deathF(i: number): MuratFrame {
  if (i === 0)
    return muratFigure({
      feet: [
        [-3.4, 0],
        [3.2, 0],
      ],
      x: -1,
      lean: -2.2,
      eyes: 'grit',
      far: { el: [3.6, 3.4], ha: [11.6, 0] },
      tray: { level: LEVEL - 1, hop: 1 },
    });
  if (i === 1)
    return muratFigure({
      feet: [
        [-2, 0],
        [5, 1.4],
      ],
      x: -3,
      y: 1,
      lean: -4.2,
      eyes: 'open',
      near: { el: [-3, 1.4], ha: [-6, -1.6] },
      far: { el: [4.6, 1.8], ha: [10, -0.6] },
      palm: 'up',
      tray: null,
      after: (c) => tray(c, 42, LEVEL - 4),
    });
  if (i === 2)
    return muratFigure({
      feet: [
        [2, 0],
        [8.4, 2.4],
      ],
      x: -5,
      y: 5,
      lean: -5.4,
      eyes: 'open',
      near: { el: [-2.8, -0.6], ha: [-5, -4.4] },
      far: { el: [3.6, -0.6], ha: [7.6, -3.4] },
      palm: 'up',
      tray: null,
      after: (c) => tray(c, 41, LEVEL - 6),
    });
  if (i === 3) return lying({ y: 3, eyes: 'shut', knee: 5, at: [38, 25] });
  if (i === 4) return lying({ eyes: 'shut', knee: 2.6, at: [35, 32] });
  return lying({
    eyes: i === 5 ? 'peek' : 'shut',
    knee: i === 5 ? 1.6 : 1.2,
    at: [34, 37],
    hop: i === 5 ? 1 : 0,
    under: steam(34, 27, i, 5),
  });
}

export const MURAT_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => MuratFrame }
> = {
  murat_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  murat_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  murat_attack: { n: 8, fps: 16, repeat: 0, f: attackF },
  murat_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  murat_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar kadronun atlas ad düzeni). */
export const MURAT_FRAMES: Record<string, () => MuratFrame> = Object.fromEntries(
  Object.entries(MURAT_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- çay ocağı (`hub_murat_*`, art/hub-room-art.ts) ----------
/**
 * Tezgâhın arkasında saha figürünün kendisi (aynı ölçü), 40×34 kare: başı bugünkü yerde, belden aşağısını tezgâh örter
 * (üst çizgi satır 21, bardak satır 20'de durur). 0 boşta (el tezgâhta), 1 gözü güler, 2..5 çay koyar: demliği alır →
 * eğer → yükselterek doldurur → dolu bardak; 6 bardağı uzatır.
 */
export function muratCounter(i: number): Cel {
  const POUR = [
      { el: [2.4, 4], ha: [2.8, 0.2], glass: GLASS_EMPTY, pot: POT, eyes: 'calm' },
      { el: [4.6, 1.4], ha: [5.4, -4.2], glass: GLASS_HALF, pot: POT_TILT, eyes: 'calm' },
      { el: [4.6, 0.8], ha: [5.4, -8], glass: GLASS, pot: POT_TILT, eyes: 'calm' },
      { el: [2.4, 4], ha: [2.8, 0.2], glass: GLASS, pot: POT, eyes: 'smile' },
    ] as const,
    p = POUR[i - 2],
    far: Arm = p
      ? { el: [...p.el], ha: [...p.ha] }
      : i === 6
        ? { el: [4.4, 4], ha: [9.4, -0.4] }
        : { el: [3.2, 5], ha: [6.6, 2.8] };
  return muratFigure({
    frame: { w: 40, h: 34, cx: 19, foot: 36 },
    feet: STAND,
    eyes: p ? p.eyes : i ? 'smile' : 'calm',
    far,
    tray: null,
    palm: i === 6 ? 'up' : undefined,
    after: (c) => {
      const saucer = (x: number, y: number) => c.box('#bcc6d6', x - 1, y, 6, 1).box('#ffffff', x, y, 2, 1);
      if (i === 6) {
        saucer(31, 13);
        stampAt(c, GLASS, 31, 7);
      }
      if (!p) return;
      const y = Math.round(16.2 + p.ha[1]) - 4;
      stampAt(c, p.pot, p.pot === POT ? 25 : 28, y);
      if (p.pot === POT_TILT)
        c.line('#dd4a24', [
          [36, y + 7],
          [36, 14],
        ]);
      saucer(34, 20);
      stampAt(c, p.glass, 34, 14);
    },
  });
}
/** Saha ve çay ocağı karelerinin bütün renkleri (palet testi). */
export const MURAT_COLORS: readonly string[] = [
  ...new Set([
    ...Object.values(KEY),
    ...[NAVY, APRON, PANTS, PANTS_FAR, SHOE, SKIN].flat().map((v) => '#' + v.toString(16).padStart(6, '0')),
    ...['#a9a294', '#dcdcea', '#c8402a', '#ffffff', '#dad4c6', '#bdb6a8', '#465c96'],
  ]),
];

// ---------- büyük figür (kahraman girişi, boss girişi) ----------
const F_SKIN = tones('#85473a', '#b0684e', '#d58f69', '#eeb68c', '#fcd6ac', '#ffebcf');
const F_HAND = tones('#a8614a', '#c67c5c', '#dc9a72', '#f0ba90', '#fcd6ac', '#ffebcf');
const F_HAIR = tones('#0b0a10', '#14121a', '#1e1c26', '#2c2935', '#464252', '#6d687b');
const F_NAVY = tones('#0d1326', '#17203b', '#212e55', '#2e4175', '#40558c', '#6079b4');
const F_RIB = tones('#0d1326', '#141c35', '#1c284a', '#273864', '#3a4e82', '#546aa2');
const F_APRON = tones('#a39c8f', '#c4bdb0', '#dcd6ca', '#f1ede4', '#fffdf8', '#ffffff');
const STEEL = tones('#4a5266', '#68728a', '#949fb4', '#bfc8d7', '#e2e8f0', '#ffffff');
const RIM = tones('#4a5266', '#7d879b', '#a9b3c5', '#d3dae5', '#ffffff', '#ffffff');
const CAM = tones('#7f9bb0', '#a3bccd', '#c6d9e4', '#e3eff5', '#ffffff', '#ffffff');
const TEA = tones('#4a0e0a', '#741810', '#a32714', '#cc3f1c', '#ea6c30', '#ffb26a');
const PLATE = tones('#9aa0ab', '#bdc2cb', '#dcdfe4', '#f3f4f6', '#ffffff', '#ffffff');
const DEM = tones('#5a1015', '#8a1c22', '#b32c2c', '#d6433a', '#f0705c', '#ffc0ae');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır */
const DRAW_W = 164,
  DRAW_H = 116;
export const MURAT_FIGURE_W = 120,
  MURAT_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#1a0f16',
  c: '#b0684e',
  v: '#e3a67d',
  V: '#c98560',
  w: '#fffaf0',
  W: '#d8ccca',
  E: '#160c0a',
  I: '#40240f',
  i: '#7a4a22',
  g: '#ffffff',
  u: '#c98560',
};
type FEyes = 'warm' | 'pour' | 'know' | 'joy' | 'aim' | 'talk';
/** [yakın göz 12 px, uzak göz 10 px]; satır 0 kapak kıvrımı */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  warm: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '..llllllll..',
      'llwWEEEIwwl.',
      '.wwwEgEIiw..',
      '.wwwEEIIiw..',
      '..wwIiiiw...',
      '..uuuuuuu...',
      '............',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '..llllll..',
      '.lWEEEIwll',
      '.wwEgEIiw.',
      '.wwEEIIiw.',
      '..wIiiiw..',
      '..uuuuu...',
      '..........',
    ],
  ],
  // bardağa bakar: kapaklar inik, kirpik aşağıda
  pour: [
    [
      '............',
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '..l.wEEIi.l.',
      '...uuuuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.VVVVVVVV.',
      'llllllllll',
      '.l.wEEIil.',
      '...uuuu...',
    ],
  ],
  // tek kare: ışıksız, dosdoğru
  know: [
    [
      '............',
      '.cccccccccc.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.WwwEEEEwwW.',
      '.wwwEEEEwww.',
      '..wwIEEIww..',
      '...uuuuuu...',
      '............',
    ],
    [
      '..........',
      '.cccccccc.',
      '.VVVVVVVV.',
      'llllllllll',
      '.WwEEEEwW.',
      '.wwEEEEww.',
      '..wIEEIw..',
      '...uuuu...',
      '..........',
    ],
  ],
  joy: [
    [
      '............',
      '............',
      '....llll....',
      '..llllllll..',
      '.lll....lll.',
      'll........ll',
      '............',
      '..uuuuuuuu..',
      '............',
    ],
    [
      '..........',
      '..........',
      '...llll...',
      '..llllll..',
      '.ll....ll.',
      'll......ll',
      '..........',
      '..uuuuuu..',
      '..........',
    ],
  ],
  aim: [
    [
      '............',
      '.cccccccccc.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.wWwwwEEEEIl',
      '.wwwwwEgEEi.',
      '..wwwwEEIi..',
      '...uuuuuu...',
      '............',
    ],
    [
      '..........',
      '.cccccccc.',
      '.VVVVVVVV.',
      'llllllllll',
      '.wWwwEEEEl',
      '.wwwwEgEi.',
      '..wwwEEI..',
      '...uuuu...',
      '..........',
    ],
  ],
  talk: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '..llllllll..',
      'llwWwEEEIwl.',
      '.wwwwEgEIi..',
      '.wwwwEEIIi..',
      '..wwwIiii...',
      '..uuuuuuu...',
      '............',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '..llllll..',
      '.lWwEEEIll',
      '.wwwEgEIi.',
      '.wwwEEIIi.',
      '..wwIiii..',
      '..uuuuu...',
      '..........',
    ],
  ],
};
type FMouth = 'smile' | 'grin' | 'talk';
/** bıyığın altında */
const F_MOUTH: Record<FMouth, string[]> = {
  smile: ['d............d', '.dd........dd.', '...dddddddd...', '....rpppr.....', '.....uuuu.....'],
  grin: ['.d..........d.', '.dtttttttttttd', '..dttttttttd..', '...dddddddd...', '.....uuuu.....'],
  talk: ['..dddddddddd..', '..dttttttttd..', '..dmmmmmmmmd..', '...dmoooomd...', '....dddddd....'],
};
const MOUTH_KEY = {
  d: '#6e2c2c',
  r: '#c0705f',
  p: '#dd9080',
  u: '#b57c62',
  t: '#fffaf0',
  m: '#5a1418',
  o: '#cf625c',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
interface FigPose {
  head?: Pt;
  lean?: number;
  y?: number;
  eyes: FEyes;
  mouth: FMouth;
  /** kaş: dış/iç uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  far?: FigArm;
  /** yakın kol; verilmezse el arkada */
  near?: FigArm;
  /** gövde ile yakın kol arasında */
  mid?: (c: Cel) => void;
  farFront?: boolean;
  /** alnı ve gözü saran gölge */
  shade?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}
const OX = 16;
const turn = (o: Pt, a: number) => {
  const ca = Math.cos(a),
    sa = Math.sin(a);
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};

/** Tepsi (düz disk): kalkık kenar, oluk, iç yüzde dönen çelik parıltısı; `a` eğim, `spin` parıltı açısı. */
function disc(c: Cel, at: Pt, rx: number, ry: number, a = 0, spin = 0.6, lip = 2) {
  const [x0, y0] = [at[0] + OX, at[1]],
    ca = Math.cos(a),
    sa = Math.sin(a),
    R = Math.max(rx, ry) + 1,
    uv = (x: number, y: number): Pt => [
      ((x - x0) * ca + (y - y0) * sa) / rx,
      (-(x - x0) * sa + (y - y0) * ca) / ry,
    ];
  if (lip)
    c.fill(STEEL, [x0 - R, y0 - R + lip, x0 + R, y0 + R + lip], (x, y) => {
      const [u, v] = uv(x, y - lip);
      return u * u + v * v <= 1 ? (u < -0.3 ? 3 : u < 0.4 ? 2 : 1) : 0;
    });
  c.fill(
    RIM,
    [x0 - R, y0 - R, x0 + R, y0 + R],
    (x, y) => {
      const [u, v] = uv(x, y),
        r = Math.hypot(u, v);
      return r > 1 ? 0 : u * 0.5 + v * 0.8 < -0.1 ? 4 : u * 0.5 + v * 0.8 < 0.5 ? 3 : 2;
    },
    { edge: 'none' },
  );
  c.fill(
    STEEL,
    [x0 - R, y0 - R, x0 + R, y0 + R],
    (x, y) => {
      const [u, v] = uv(x, y),
        r = Math.hypot(u / 0.88, v / (1 - 2 / Math.max(6, ry)));
      if (r > 1) return 0;
      if (r > 0.88) return u * 0.5 + v * 0.8 < 0 ? 2 : 4;
      const q = Math.cos(2 * (Math.atan2(v, u) - spin));
      return q > 0.86 ? 5 : q > 0.35 ? 4 : q > -0.5 ? 3 : 2;
    },
    { edge: 'none' },
  );
}

/** İnce belli bardak: (x, y) taban ortası, `h` boy, `fill` doluluk (dudak payı 0.86). */
function glass(c: Cel, x: number, y: number, h = 25, fill = 0.84) {
  const X = x + OX,
    k = h / 25,
    // yarıçap: ağız geniş, bel dar, karın dolgun
    prof: Pt[] = [
      [0, 7],
      [0.12, 6.6],
      [0.3, 5.2],
      [0.44, 4.5],
      [0.56, 5],
      [0.74, 6.6],
      [0.88, 6.4],
      [1, 5],
    ],
    r = (t: number) => {
      const i = Math.max(
          1,
          prof.findIndex((p) => p[0] >= t),
        ),
        [a, b] = [prof[i - 1], prof[i]];
      return (a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])) * k;
    };
  c.fill(
    CAM,
    [X - 8 * k, y - h, X + 8 * k, y],
    (px, py) => {
      const t = (py - y + h) / h;
      if (t < 0 || t > 1) return 0;
      const n = (px - X) / r(t);
      return Math.abs(n) > 1 ? 0 : n < -0.5 ? 4 : n > 0.5 ? 2 : 3;
    },
    { cast: [1, 1] },
  );
  const top = 1 - fill;
  c.fill(
    TEA,
    [X - 8 * k, y - h, X + 8 * k, y],
    (px, py) => {
      const t = (py - y + h) / h;
      if (t < top || t > 0.94) return 0;
      const n = (px - X) / (r(t) - 1.1);
      if (Math.abs(n) > 1) return 0;
      // yüzey çizgisi açık, karında ışık toplanır
      if (t < top + 1.2 / h) return 4;
      return n < -0.55 ? 4 : n > 0.55 ? 1 : t > 0.62 && n < 0.25 ? 4 : t > 0.4 && t < 0.52 ? 2 : 3;
    },
    { edge: 'none' },
  );
  // cam parıltısı: solda dikey çizgi, ağızda kenar
  const L = Math.round(X - 4.4 * k);
  c.line('#ffffff', [
    [L, Math.round(y - h * 0.94)],
    [L, Math.round(y - h * 0.8)],
  ]).line('#ffd9b0', [
    [L + 1, Math.round(y - h * 0.34)],
    [L + 1, Math.round(y - h * 0.2)],
  ]);
  c.px('#ffffff', L + 1, y - h * 0.66);
}
/** Tabak: beyaz, kırmızı kenar noktalı. */
function saucer(c: Cel, x: number, y: number, rx = 11) {
  const id = c.ball(PLATE, x + OX, y, rx, 2.8, { cast: [0, 2] });
  for (let i = -rx + 2; i < rx - 1; i += 4) c.px('#d6433a', x + OX + i, y + 0.6, id);
}
/** Demlik: kırmızı emaye, beyaz kapak, solda ağız, sağda kulp; `a` eğim. Döner: ağız ucu. */
function pot(c: Cel, at: Pt, a: number): Pt {
  const K = 0.88,
    q = turn([at[0] + OX, at[1]], a),
    T = (x: number, y: number) => q(x * K, y * K);
  // kulp
  c.limb(DEM, [
    [...T(10, -5), 1.8],
    [...T(18, -6), 1.8],
    [...T(19, 3), 1.8],
    [...T(11, 6), 1.8],
  ]);
  // ağız
  c.limb(DEM, [
    [...T(-9, 5), 3.6],
    [...T(-15, 0), 2.4],
    [...T(-19, -7), 1.7],
  ]);
  const [cx, cy] = T(0, 1);
  c.ball(DEM, cx, cy, 13 * K, 11 * K);
  // kuşak ve kapak
  c.limb(PLATE, [
    [...T(-8, -8.4), 2.2],
    [...T(0, -10.4), 2.6],
    [...T(8, -8.4), 2.2],
  ]);
  c.ball(DEM, ...T(0, -14), 2.2, 2.2);
  return T(-19.6, -8);
}
/** Kapalı el (kulp, tabak kenarı): dört parmak; dir +1 sağa kıvrılır. */
function grip(c: Cel, at: Pt, a: number, dir: 1 | -1, len = 9) {
  const T = turn([at[0] + OX, at[1]], a);
  for (const [v, d] of [
    [-5.2, -1.2],
    [-1.8, 0],
    [1.6, -0.2],
    [4.8, -1.6],
  ])
    c.limb(F_HAND, [
      [...T(-dir * 2.4, v + 0.4), 2],
      [...T(dir * (len + d - 3), v), 1.8],
    ]);
}
/** Tepsi altındaki avuç: parmaklar açık, uçları yukarı; tepsi üstüne çizilir. */
function palmUp(c: Cel, at: Pt, w = 1) {
  const [x, y] = [at[0] + OX, at[1]];
  c.ball(F_HAND, x, y, 7 * w, 4.4);
  for (const [u, v] of [
    [-10.5, -4.5],
    [-4.6, -6],
    [2, -6],
    [8.4, -4.8],
  ])
    c.limb(F_HAND, [
      [x + u * 0.45, y - 0.6, 2.2],
      [x + u * w, y + v, 1.8],
    ]);
}
/** Tabağı alttan tutan el: başparmak tabağın üstünde, parmaklar altta. */
function hold(c: Cel, at: Pt, dir: 1 | -1) {
  const [x, y] = [at[0] + OX, at[1]];
  c.ball(F_HAND, x - dir * 3, y + 1.6, 5.6, 4.6);
  for (const [u, v] of [
    [6, 1],
    [5, 4],
    [3, 6.6],
  ])
    c.limb(F_HAND, [
      [x - dir * 3, y + v, 2],
      [x + dir * u, y + v, 1.8],
    ]);
  c.limb(F_HAND, [
    [x - dir * 5, y - 0.6, 2],
    [x + dir * 1.6, y - 2.8, 1.7],
  ]);
}
/** buhar kıvrımı: ince, dış çizgisiz (boşlukta) */
const wisp = (list: { x: number; y: number; n: number; lean?: number; k?: number }[]) => (c: Cel) =>
  c.light((a, b) => {
    for (const { x, y, n, lean = 0, k = 0 } of list) {
      const v = y - b;
      if (v < 0 || v > n) continue;
      const u = v / n,
        e = Math.abs(a - OX - x - lean * u * u - Math.sin(v * 0.42 + k) * (0.8 + u * 1.8));
      if (e < 1.1 * (1 - u * 0.55) && (u < 0.7 || Math.floor(b) % 3)) return u < 0.5 ? '#dfe5ee' : '#a9adbf';
    }
    return null;
  });

function muratBig(o: FigPose): Cel {
  const c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y],
    A = (p: Pt): Pt => [p[0] + OX, p[1]];
  o.under?.(c);
  /** kol: ince örgü kazak, ribanalı bilek */
  const sleeve = (a: FigArm, r: number) => {
    const s = A(a.s),
      el = A(a.el),
      ha = A(a.ha),
      d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
      n: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
      w: Pt = [ha[0] - n[0] * 12, ha[1] - n[1] * 12];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [...ha, r * 0.46],
    ]);
    const id = c.limb(
      F_NAVY,
      [
        [...s, r],
        [...el, r * 0.88],
        [...w, r * 0.7],
      ],
      { cast: [1, 2] },
    );
    c.crease(id, -1, [
      [el[0] - r * 0.5, el[1] - r * 0.3],
      [el[0] + r * 0.4, el[1] - r * 0.5],
    ]).crease(id, -1, [
      [el[0] - r * 0.4, el[1] + r * 0.3],
      [el[0] + r * 0.6, el[1] + r * 0.1],
    ]);
    const q = r * 0.72,
      at = (u: number, v: number): Pt => [w[0] + n[0] * u - n[1] * v, w[1] + n[1] * u + n[0] * v],
      cuff = c.poly(F_RIB, [at(1.4, -q), at(7.4, -q * 0.92), at(7.4, q * 0.92), at(1.4, q)], (x, y) =>
        Math.max(2, toneOf(((x - w[0]) / q) * 0.8, ((y - w[1]) / q) * 0.8)),
      );
    for (const v of [-0.5, 0.1]) c.crease(cuff, 1, [at(2.6, v * q), at(6, v * q)]);
  };
  if (!o.near)
    // arkadaki el: ön kol sırtın gerisinde
    c.limb(F_NAVY, [
      [...A([13.6, 100]), 7.6],
      [...A([40, 106]), 7],
    ]);
  if (o.far && !o.farFront) sleeve(o.far, 8.8);
  // gövde: dik omuz, düz göğüs
  const body = c.poly(
    F_NAVY,
    [
      T(43, 61),
      T(33, 65.4),
      T(25, 69),
      T(20.4, 76),
      T(19.6, 92),
      T(21, 117),
      T(84, 117),
      T(85, 92),
      T(83.4, 76),
      T(79, 69.4),
      T(71, 65.4),
      T(61, 61),
    ],
    (x, y) => toneOf((x - T(50, y)[0]) / 40, (y - 88 - Y) / 44),
  );
  c.crease(body, -1, [T(28, 77), T(31, 84), T(31, 96)]).crease(body, -1, [T(77, 77), T(75, 84), T(76, 94)]);
  // önlük: göğüslük, üst kenar dikişi, cep, kırmızı kalem
  {
    const id = c.poly(
      F_APRON,
      [T(34.6, 82), T(71.4, 82), T(74, 94), T(75.4, 117), T(30, 117), T(31.6, 94)],
      (x, y) => {
        const u = x - T(53, y)[0];
        return y < T(0, 84.6)[1] ? 4 : u < -14 ? 4 : u > 17 ? 1 : u > 11 ? 2 : 3;
      },
      { cast: [1, 2] },
    );
    c.crease(id, -1, [T(34, 85), T(72, 85)]);
    // göğüs cebi
    const pk = c.poly(F_APRON, [T(57, 91), T(68, 91), T(68, 104), T(57, 104)], (_, y) =>
      y < T(0, 93)[1] ? 3 : 2,
    );
    c.crease(pk, -1, [T(57, 93), T(68, 93)]);
    const [a, b] = T(60, 87).map(Math.round) as Pt;
    c.box('#7a1a18', a, b, 3, 5).box('#d6433a', a, b, 2, 5).box('#f0705c', a, b, 1, 4);
    c.crease(id, -1, [T(38, 89), T(40, 96), T(39, 104)]).crease(id, -1, [T(66, 88), T(64, 95)]);
  }
  // boyun + ribana bisiklet yaka
  {
    const id = c.poly(F_SKIN, [H(-9, 12), H(9.8, 12), T(61, 65), T(53, 71), T(44, 65)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 7; k++) c.crease(id, -1, [H(-10, 16 + k), H(11, 16 + k)]);
  }
  {
    const id = c.poly(
      F_RIB,
      [
        T(42, 59.6),
        T(38.6, 63.4),
        T(44, 71.4),
        T(53, 75),
        T(62, 71.4),
        T(66.4, 63.4),
        T(63, 59.6),
        T(59.6, 66),
        T(53, 69.6),
        T(46, 66),
      ],
      (x) => (x < T(48, 0)[0] ? 4 : x > T(58, 0)[0] ? 2 : 3),
      { cast: [0, 2] },
    );
    for (let u = 41; u < 65; u += 3) c.crease(id, -1, [T(u, 60), T(53 + (u - 53) * 0.8, 76)]);
  }
  // askılar: boyundan göğüslüğe
  c.poly(F_APRON, [T(38, 64), T(41.4, 63), T(40.4, 83), T(36.4, 83)], (x, y) => (x < T(38.6, y)[0] ? 4 : 3), {
    cast: [1, 1],
  });
  c.poly(F_APRON, [T(64.6, 63), T(68, 64), T(69.4, 83), T(65.4, 83)], (x, y) => (x > T(67, y)[0] ? 1 : 2), {
    cast: [1, 1],
  });
  o.mid?.(c);
  // kulaklar
  for (const [u, rx] of [
    [-16, 3.2],
    [16.4, 2.7],
  ]) {
    c.ball(F_SKIN, ...H(u, 4.6), rx, 5.4);
    c.line('#b0684e', [H(u - 0.4, 2.6), H(u - 0.8, 6)]);
  }
  // yüz: uzunca, köşeli çene
  const face = c.poly(
    F_SKIN,
    [
      H(-15.4, -8),
      H(-15.6, 3),
      H(-15, 11),
      H(-11.8, 18),
      H(-5.4, 21.6),
      H(5.4, 21.8),
      H(12, 18.2),
      H(15.4, 11),
      H(15.8, 3),
      H(15.4, -8),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 13 - Math.max(0, v - 6) * 0.6 || v > 19.6
        ? 2
        : ((u + 4) / 9) ** 2 + ((v + 8) / 3.4) ** 2 < 1 || ((u + 9.4) / 4) ** 2 + ((v - 7.6) / 2.6) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  if (o.shade) for (let v = -13; v <= 3; v++) c.crease(face, -1, [H(-16, v + (v > 1 ? 1 : 0)), H(16, v)]);
  // saç: soldan ayrık, kısa; ön tutam sağa yatar
  {
    const id = c.poly(
      F_HAIR,
      [
        H(-16.6, 5),
        H(-17.6, -4),
        H(-17, -11.6),
        H(-13, -18),
        H(-6, -21.6),
        H(1, -22.8),
        H(8, -22),
        H(14.6, -18),
        H(17.8, -10),
        H(17.4, 0),
        H(16.6, 5),
        H(15, 2),
        H(14.6, -5),
        H(12.6, -8),
        H(7, -9.4),
        H(1, -11.6),
        H(-4.6, -14.6),
        H(-7.6, -14),
        H(-11, -10),
        H(-13.6, -5),
        H(-14, 3),
      ],
      (x, y) => Math.min(4, toneOf(((x - hx) / 20) * 0.95, (y - hy + 6) / 17.5)),
      { cast: [0, 2] },
    );
    // ayrık çizgisi ve tarak izleri
    for (const [d, p] of [
      [-2, [H(-7, -14), H(-8.4, -20)]],
      [1, [H(-4.6, -16), H(-1, -20.6), H(4, -21.6)]],
      [1, [H(0, -14), H(5, -18), H(11, -18.6)]],
      [-1, [H(-2, -14.6), H(3, -19), H(9, -20.4)]],
      [-1, [H(4, -12), H(9.6, -15), H(15, -13.6)]],
      [1, [H(8, -11), H(12, -12), H(15.4, -9)]],
      [-1, [H(-10, -12), H(-14, -14)]],
      [1, [H(-9.6, -15), H(-13, -14.6)]],
    ] as [number, Pt[]][])
      c.crease(id, d, p);
    // şakaklarda kır: favori kır, yukarı doğru birkaç tel
    for (const [col, p] of [
      ['#7c7786', [H(-16.6, -3), H(-16.6, 4)]],
      ['#c4c0ca', [H(-15.6, -4), H(-15.4, 4)]],
      ['#a09ba8', [H(-14.6, -3), H(-14.4, 3)]],
      ['#a09ba8', [H(-16, -5), H(-15, -10)]],
      ['#7c7786', [H(-14, -5), H(-12.6, -9)]],
      ['#7c7786', [H(15.4, -4), H(15.4, 3)]],
      ['#5a5564', [H(16.4, -5), H(16, -10)]],
      ['#a09ba8', [H(15.4, -1), H(15.4, 1)]],
    ] as [string, Pt[]][])
      c.line(col, p, id);
  }
  // göz, kaş, göz kenarı kırışığı
  const [en, ef] = F_EYES[o.eyes];
  c.stamp(X - 13, Q - 2, en, EYE_KEY).stamp(X + 4, Q - 2, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, 0],
    [0, 0],
  ];
  for (const d of [0, 1, 2]) {
    const col = d === 2 ? '#2c2935' : '#17141c',
      e = d === 0 ? 2 : 0;
    // hafif kavis: dış uç iner
    c.line(
      col,
      [
        [X - 14 + e, Q - 5 + bn[0] + d],
        [X - 10, Q - 7 + bn[0] + d],
        [X - 3, Q - 6 + bn[1] + d],
      ],
      face,
    ).line(
      col,
      [
        [X + 4, Q - 6 + bf[1] + d],
        [X + 11, Q - 7 + bf[0] + d],
        [X + 14 - e, Q - 5 + bf[0] + d],
      ],
      face,
    );
  }
  if (o.eyes !== 'know') {
    c.line('#cf8c68', [H(-14.4, 6), H(-15.4, 8)], face).line('#c07c5c', [H(13.6, 6), H(14.4, 8)], face);
    c.px('#cf8c68', X - 15, Q + 3, face).px('#c07c5c', X + 14, Q + 3, face);
  }
  // burun
  c.line('#d58f69', [
    [X + 3, Q + 2],
    [X + 4, Q + 7],
  ]).line('#ffebcf', [
    [X, Q + 4],
    [X, Q + 7],
  ]);
  c.box('#fcd6ac', X - 1, Q + 6, 3, 2)
    .line('#b0684e', [
      [X - 2, Q + 9],
      [X + 4, Q + 9],
    ])
    .px('#85473a', X - 1, Q + 9)
    .px('#85473a', X + 3, Q + 9)
    .px('#c98560', X + 5, Q + 8)
    .px('#d58f69', X - 3, Q + 8);
  // gülüş çizgileri
  c.line('#cf8c68', [H(-7, 9), H(-10, 12), H(-10.6, 15)], face).line(
    '#c07c5c',
    [H(8, 9), H(11, 12), H(11.4, 15)],
    face,
  );
  // ağız, sonra bıyık (üst dudağı örter)
  c.stamp(X - 7, Q + (o.mouth === 'smile' ? 16 : 15), F_MOUTH[o.mouth], MOUTH_KEY);
  {
    const id = c.poly(
      F_HAIR,
      [
        H(0.6, 10.2),
        H(4, 10),
        H(8, 11.8),
        H(10.8, 15.4),
        H(8.6, 16.6),
        H(4, 16),
        H(0.6, 15.6),
        H(-3, 16),
        H(-7.6, 16.6),
        H(-9.6, 15.2),
        H(-7, 11.8),
        H(-3, 10),
      ],
      (_, y) => (y < hy + 11.8 ? 4 : y < hy + 14.4 ? 3 : 2),
      { edge: 'none' },
    );
    for (const u of [-6, -3, 3, 6]) c.crease(id, -1, [H(u * 0.7, 11), H(u * 1.15, 16)]);
    c.px('#a6a2ac', X - 6, Q + 14, id)
      .px('#a6a2ac', X + 7, Q + 13, id)
      .px('#8a8594', X + 5, Q + 15, id);
  }
  if (o.near) sleeve(o.near, 9.2);
  else {
    const id = c.limb(
      F_NAVY,
      [
        [...A([26 + ln, 79]), 9.2],
        [...A([14, 100]), 8],
      ],
      { cast: [1, 1] },
    );
    c.crease(id, -1, [A([8, 94]), A([17, 92])]);
  }
  if (o.far && o.farFront) sleeve(o.far, 8.8);
  o.after?.(c);
  return c;
}

/** sağ kenarda sıcak kenar ışığı (persona rengi; Pınar'ın pembesiyle aynı dil) */
const rim = (c: MuratFrame): MuratFrame => ({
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
        [0xff, 0x9a, 0x7a].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});

/** Kadraj: çizim tuvalinden giriş karesi (Pınar'ınkiyle aynı köşe ve boy). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): MuratFrame => {
  const c = rim(muratBig(o));
  return {
    w: MURAT_FIGURE_W,
    h: MURAT_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(MURAT_FIGURE_W * MURAT_FIGURE_H * 4);
      for (let y = 0; y < MURAT_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + MURAT_FIGURE_W * 4), y * MURAT_FIGURE_W * 4);
      }
      return d;
    },
  };
};

/** Havada tek parmak: `len` işaret parmağı, kalanı avuca kıvrık. */
function fingerUp(c: Cel, at: Pt, len: number) {
  const [x, y] = [at[0] + OX, at[1]];
  c.ball(F_HAND, x + 1, y, 6, 6);
  c.limb(F_HAND, [
    [x - 2, y - 1, 2.4],
    [x - 1.6, y - len, 1.9],
  ]);
  for (const [u, v] of [
    [2.4, -4],
    [5, -2.4],
    [6.4, 0.4],
  ])
    c.limb(F_HAND, [
      [x + u, y + v, 2],
      [x + u - 1.4, y + v + 3.4, 1.8],
    ]);
  c.limb(F_HAND, [
    [x - 5, y + 2, 2],
    [x + 1.4, y + 2.4, 1.8],
  ]);
}
/** Fırlatan el: parmaklar açık, `a` yönünde uzanır. */
function release(c: Cel, at: Pt, a: number) {
  const T = turn([at[0] + OX, at[1]], a);
  c.ball(F_HAND, ...T(0, 0), 5.6, 5.2);
  for (const [u, v, w] of [
    [9, 4.6, 3],
    [12, 2, 1.4],
    [13.4, -0.8, -0.6],
    [14.6, -3.6, -2.8],
  ])
    c.limb(F_HAND, [
      [...T(0, w), 2.2],
      [...T(u, v), 1.7],
    ]);
  c.limb(F_HAND, [
    [...T(-3, 2.6), 2.2],
    [...T(5, 6.6), 1.8],
  ]);
}

/** gövdenin önündeki bardaktan buhar (dış çizgisiz ışık orada görünmez) */
const curl = (c: Cel, x: number, y: number, n: number) => {
  for (let v = 0; v < n; v++) {
    if (v > n * 0.6 && v % 3 === 2) continue;
    const u = x + OX + Math.round(Math.sin(v * 0.55) * 1.6);
    c.px(v < n * 0.5 ? '#eef2f8' : '#b9c4dc', u, y - v);
    if (v < n * 0.4) c.px('#cfd8e8', u + 1, y - v);
  }
};
/** yakın elde, göğüs önünde tabaklı bardak (çevirirken de fırlatırken de kıpırdamaz) */
const cup = (c: Cel) => {
  saucer(c, 42, 89);
  glass(c, 42, 88, 23);
  hold(c, [34, 91], 1);
};
const CUP_ARM: FigArm = { s: [26, 79], el: [8, 101], ha: [29, 93] };
/** çay koyarken: bardağın orta çizgisi, taban */
const POUR: Pt = [72, 91];
const POUR_ARM: FigArm = { s: [26, 79], el: [22, 112], ha: [60, 96] };
/** çay akışı: ağızdan bardağa düz inen ip */
const stream = (c: Cel, x: number, y0: number, y1: number) => {
  for (let y = Math.round(y0); y <= y1; y++)
    c.px('#7a1a10', x + 1, y)
      .px('#e2592a', x, y)
      .px(y % 7 === 2 ? '#ffd9b0' : '#ff9a52', x - 1, y);
};

/**
 * Kareler: 0 bekleyiş (tepsi avuçta, el arkada), 1 dinler (boss bağırırken çay koyar), 2 bardak doldu: bir anlık
 * bakış, 3 tepsi parmakta döner, 4 fırlatış, 5 tepsi geri gelmiş koltuk altında; çayı uzatıp lafını söyler.
 */
export const MURAT_FIGURE_SEQ = { idle: 0, listen: 1, sign: [2, 3, 4], say: 5 } as const;
const FIG_POSES: FigPose[] = [
  {
    eyes: 'warm',
    mouth: 'smile',
    far: { s: [79, 78], el: [97, 114], ha: [94, 80] },
    under: wisp([
      { x: 83, y: 40, n: 17, k: 0 },
      { x: 101, y: 41, n: 13, k: 2 },
    ]),
    after: (c) => {
      palmUp(c, [93, 77]);
      disc(c, [93, 68], 21, 4.6, 0, 0.5, 2);
      saucer(c, 84, 66.6, 8);
      saucer(c, 102, 66.6, 8);
      glass(c, 84, 66, 24);
      glass(c, 102, 66, 24);
    },
  },
  {
    head: [0, 1],
    eyes: 'pour',
    mouth: 'smile',
    brows: [
      [-2, -2],
      [-2, -2],
    ],
    far: { s: [79, 78], el: [104, 72], ha: [108, 25] },
    near: POUR_ARM,
    after: (c) => {
      saucer(c, POUR[0], POUR[1] + 1);
      glass(c, POUR[0], POUR[1], 24, 0.5);
      hold(c, [POUR[0] - 8, POUR[1] + 3], 1);
      const [x, y] = pot(c, [91, 28], -0.55);
      stream(c, Math.round(x) - 1, y + 1, POUR[1] - 12);
      grip(c, [107, 21], -0.55, -1, 8);
    },
  },
  {
    head: [0, 1],
    eyes: 'know',
    mouth: 'smile',
    shade: true,
    brows: [
      [2, 3],
      [2, 3],
    ],
    far: { s: [79, 78], el: [104, 80], ha: [109, 41] },
    near: POUR_ARM,
    after: (c) => {
      saucer(c, POUR[0], POUR[1] + 1);
      glass(c, POUR[0], POUR[1], 24);
      curl(c, POUR[0] + 1, 64, 13);
      hold(c, [POUR[0] - 8, POUR[1] + 3], 1);
      pot(c, [92, 38], 0.06);
      grip(c, [108, 37], 0.06, -1, 8);
    },
  },
  {
    head: [0, -1],
    eyes: 'joy',
    mouth: 'grin',
    brows: [
      [-2, -2],
      [-2, -2],
    ],
    far: { s: [79, 78], el: [104, 98], ha: [94, 64] },
    near: CUP_ARM,
    after: (c) => {
      cup(c);
      fingerUp(c, [94, 60], 17);
      disc(c, [92, 40], 20.6, 7, -0.1, 1.1, 2);
    },
  },
  {
    head: [1, 0],
    lean: 3,
    eyes: 'aim',
    mouth: 'smile',
    brows: [
      [0, 0],
      [-3, -2],
    ],
    far: { s: [82, 78], el: [91, 98], ha: [99, 73] },
    farFront: true,
    near: CUP_ARM,
    after: (c) => {
      cup(c);
      release(c, [100, 69], -0.95);
      disc(c, [97, 27], 17, 10, -0.45, 0.2, 2);
    },
    under: (c) =>
      c.light((x, y) => {
        // tepsinin geride bıraktığı iki yay: elden yukarı
        for (const k of [1, 2]) {
          const dx = x - OX - 97 + k * 2,
            dy = y - 27 - k * 7.5,
            u = (dx * Math.cos(0.45) - dy * Math.sin(0.45)) / (17 - k * 2.5),
            v = (dx * Math.sin(0.45) + dy * Math.cos(0.45)) / (10 - k * 1.5),
            r = Math.hypot(u, v);
          if (v > 0.25 && Math.abs(r - 1) < 0.075) return k === 1 ? '#c3ccdb' : '#6d7690';
        }
        return null;
      }),
  },
  {
    eyes: 'talk',
    mouth: 'talk',
    brows: [
      [-1, -1],
      [-4, -3],
    ],
    far: { s: [79, 78], el: [101, 106], ha: [87, 88] },
    farFront: true,
    near: { s: [26, 79], el: [13, 100], ha: [26, 122] },
    mid: (c) => disc(c, [35, 92], 16, 17.4, 0, 0.9, 0),
    under: wisp([{ x: 97, y: 52, n: 20, k: 0.6 }]),
    after: (c) => {
      saucer(c, 98, 81, 11);
      glass(c, 98, 80, 26);
      hold(c, [90, 83], 1);
    },
  },
];
export const MURAT_FIGURE_FRAMES: Record<string, () => MuratFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`muratf_${i}`, () => frame(o)]),
);
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const MURAT_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
