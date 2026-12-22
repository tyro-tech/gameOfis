import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Node, type Pt, type Tones } from './cel';

/**
 * Kilitçioğlu v2 (`m55`, 17:55; Cenk 2026-12-22 "diğer bosslarıda çiz"): işi mesai bitimine sıkıştıran, saati kilitleyen
 * "son dakika" müdürü. Kalite ve kalıp `art/mute-art.ts` ile aynı (aynı kare boyu, ayak, ışık). Kimlik saha karesinden:
 * kel tepe + kabarık yan saç, kalın pala bıyık, ince çerçeveli kehribar cam, kısa kollu beyaz gömlek, kırmızı kravat,
 * altın saat, turuncu ışık sızan dizüstü (büstteki mavi gömlek + turuncu kravat, `ui/bossArt.ts m55`, burada yok).
 * Mute Bey'den ayıran siluet: öne atılan gövde, omzundan arkaya uçan kravat,
 * koltuk altında kapalı dizüstü + taşan evrak, önde kelepçeli dev kronometre (yuvarlak; Mute'un ekranı dikdörtgen).
 * Kronometre aynı zamanda asma kilit: kelepçesi yalnız "iş saati" saldırısında açılır, vuruşta kapanır (saati kilitler).
 *
 * Kareler 72×72, ayak tabanı y=58 (`KILIT_FOOT`); köken karede (`KILIT_PIVOT`): eski 56×56 atlas karesiyle aynı dünya
 * ayağı. Gölge elipsi sprite'ın içinde.
 * - `kilit_0..7` yürüyüş: uzun, telaşlı adım; kravat, evrak ve bıyık geriden gelir, kırmızı saniye ibresi adımla atar;
 * - `kilitA_0..7` konuşarak yürüyüş (balonu açıkken): saati yüzünün yanında sallar, bağırır;
 * - `kilitL_*` maiyet (`lead`): saati başlama işareti gibi tepeye diker, bağırır, öne hamle eder ("peşimden");
 * - `kilitC_*` çağrı (`minions`): dizüstünü açar, yüzü alttan aydınlanır, parmağını gerer, tuşa basar;
 * - `kilitR_*` iş saati (`rush`): kelepçeyi açar, saati iki eliyle omzunun arkasına gerer, yere çakar.
 * Saldırı kareleri fps ile değil saldırının kendi saatiyle seçilir (`KILIT_ATK`, `kilitFrame`).
 */
const SHIRT = tones('#4a4358', '#857d92', '#bab4c0', '#e6e2e5', '#f8f6f3', '#ffffff');
const COLLAR = tones('#5a5268', '#948c9e', '#c4bec8', '#eae7ea', '#fbfaf8', '#ffffff');
const PANTS = tones('#0b0c10', '#15181e', '#22262e', '#333943', '#4a525e', '#66707e');
const PANTS_FAR = tones('#08090c', '#101216', '#191c22', '#262a32', '#363c46', '#4a525e');
const SHOE = tones('#08080b', '#131318', '#22222a', '#363843', '#565a68', '#a6acba');
const SKIN = tones('#542b2a', '#8b4f3f', '#bd7c5e', '#e2a680', '#f5cba3', '#ffecd0');
const HAIR = tones('#0d0a10', '#191520', '#2a2430', '#3f3744', '#5b515f', '#81768a');
const TIE = tones('#3a080c', '#6d1015', '#a01c1d', '#d13328', '#f0634a', '#ffb091');
const GOLD = tones('#4a2408', '#864a10', '#bf7a18', '#eab02e', '#ffdb62', '#fff6c4');
const FACE = tones('#8a6a48', '#c0a47c', '#dccaa4', '#f8efd6', '#fffaec', '#ffffff');
const STEEL = tones('#1c1f2b', '#3a4052', '#5b6378', '#838da2', '#b2bccc', '#eef3f8');
const LID = tones('#171a24', '#2b303e', '#434a5b', '#626b7f', '#8b95a8', '#d3dae4');
const BELT = tones('#0a0708', '#1a1012', '#301c1a', '#4a2c24', '#6e4632', '#a87850');
const PAPER = tones('#6d6a80', '#9d9db0', '#c6c8d2', '#eceae6', '#fbf9f2', '#ffffff');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
const INK = '#15171c',
  SEC = '#e0262e',
  /** boss rengi (`bossc.json`) ve açıkları: dizüstü ışığı, kadran parlaması */
  AMBER = '#ff9a3c',
  AMBER_HI = '#ffd27a',
  AMBER_LO = '#c8601c',
  HOT = '#fff6d8';

/** Kare boyu, ayak tabanı, karedeki köken (eski 56×56 atlas karesinde taban 50, köken 53: aynı dünya ayağı). */
export const KILIT_SIZE = 72,
  KILIT_FOOT = 58,
  KILIT_PIVOT: Pt = [0.5, (KILIT_FOOT + 3) / KILIT_SIZE];

type Eyes = 'wide' | 'half' | 'squint' | 'shine';
type Mouth = 'shut' | 'small' | 'open' | 'wide' | 'grin';
type Hand = 'fist' | 'open' | 'point' | 'none';
interface Arm {
  /** omza göre dirsek ve el … */
  el?: Pt;
  ha?: Pt;
  /** … ya da elin karedeki yeri; dirsek `bend` yanına kırılır (1 el yönünün sağı) */
  to?: Pt;
  bend?: number;
  hand?: Hand;
}
/** x, kalkma, eğim (rad; + topuk havada, − burun havada) */
type Foot = [number, number, number?];
interface Pose {
  /** gövdenin kayması, omuzların öne eğimi, omuz çökmesi (+ ezilme, − uzama), göbeğin gecikmesi */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  belly?: number;
  feet: [Foot, Foot];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** kaş: 0 düz, 1 çatık, −1 kalkık */
  brow?: number;
  /** bıyık uçlarının kalkması (px; gecikme ve nefes) */
  stache?: number;
  /** kravat: düğüme göre üç nokta (uç son); `tieOver`: arkaya uçarken yakın omzun önünden geçer */
  tie: [Pt, Pt, Pt];
  tieOver?: boolean;
  near: Arm;
  far: Arm;
  /** alttan turuncu ışık (dizüstü açıkken): 0 yok, 1 çene + bıyık, 2 bütün yüz altı */
  lit?: number;
  /** yakın kol başın arkasında */
  nearBack?: boolean;
  farFront?: boolean;
  /** çizim sırası kancaları: en arkada · gövdeden sonra (yakın kolun altında) · her şeyden sonra */
  under?: (c: Cel) => unknown;
  mid?: (c: Cel, at: At) => unknown;
  after?: (c: Cel, at: At) => unknown;
}
interface At {
  near: Pt;
  far: Pt;
  head: Pt;
  T: (x: number, y: number) => Pt;
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** (0,0) çevresinde `a` rad dönüp (cx, cy)'ye taşınan yerel → kare dönüşümü */
const place = (cx: number, cy: number, a: number) => {
  const co = Math.cos(a),
    si = Math.sin(a);
  return (u: number, v: number): Pt => [cx + u * co - v * si, cy + u * si + v * co];
};

// ---------- parçalar ----------
/** Bacak + ayakkabı: ayak burun ya da topuk üstünde döner, taban siyahı eğimi izler. */
function leg(c: Cel, ramp: Tones, hip: Pt, foot: Foot) {
  const [fx, lift, tilt = 0] = foot,
    y = KILIT_FOOT - lift,
    px = tilt > 0 ? 6 : -4,
    W = place(fx + px, y, tilt),
    ank = W(-px - 0.2, -4),
    knee: Pt = [(hip[0] + ank[0]) / 2 + 0.8 + lift * 0.5, (hip[1] + ank[1]) / 2 - lift * 0.1];
  c.limb(ramp, [
    [hip[0], hip[1], 5],
    [knee[0], knee[1], 4.5],
    [ank[0], ank[1], 3.7],
  ]);
  const co = Math.cos(tilt),
    si = Math.sin(tilt);
  c.fill(SHOE, [fx - 9, y - 15, fx + 12, y + 8], (x, b) => {
    const dx = x - fx - px,
      dy = b - y - 0.5,
      u = dx * co + dy * si + px,
      v = -dx * si + dy * co,
      nx = (u - 1.3) / 6.3,
      ny = (v - 0.2) / (u > 2 ? 3.3 : 4.1);
    return nx * nx + ny * ny <= 1 && v < 0.6 ? toneOf(nx * 0.8, ny * 0.9 + 0.1) : 0;
  });
  c.line('#050507', [W(-px - 3, 0), W(-px + 6, 0)]);
  c.px('#a6acba', ...W(-px + 3, -2)).px('#6c7280', ...W(-px + 4, -2));
}

/** Kolun dirseği ve eli (karede): verilen noktalar ya da hedefe iki kemikli kol. */
function bones(s: Pt, a: Arm): [Pt, Pt] {
  if (!a.to) return [add(s, a.el ?? [0, 8]), add(s, a.ha ?? [0, 16])];
  const A = 9.6,
    B = 10.4,
    dx = a.to[0] - s[0],
    dy = a.to[1] - s[1],
    d = Math.hypot(dx, dy) || 1,
    q = Math.min(1, Math.max(-1, (A * A + d * d - B * B) / (2 * A * d))),
    u = d > A + B ? d / 2 : A * q,
    v = d > A + B ? 0 : A * Math.sqrt(1 - q * q) * (a.bend ?? 1);
  return [[s[0] + (dx * u - dy * v) / d, s[1] + (dy * u + dx * v) / d], a.to];
}
/** Çıplak kol + kısa kol (kabarık yen, kenar dikişi). */
function arm(c: Cel, s: Pt, a: Arm, far = false) {
  const [el, ha] = bones(s, a),
    k = far ? 0.9 : 1;
  c.limb(SKIN, [
    [...mix(s, el, 0.4), 3.9 * k],
    [el[0], el[1], 3.8 * k],
    [...mix(el, ha, 0.45), 3.8 * k],
    [ha[0], ha[1], 2.7 * k],
  ]);
  const q = mix(s, el, 0.72);
  const id = c.limb(
    SHIRT,
    [
      [s[0], s[1], 5.5 * k],
      [q[0], q[1], 5.6 * k],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  // yen kenarı: kola dik dikiş çizgisi
  const d = Math.hypot(el[0] - s[0], el[1] - s[1]) || 1,
    ux = (el[0] - s[0]) / d,
    uy = (el[1] - s[1]) / d,
    m = add(q, [ux * 3.2, uy * 3.2]);
  c.crease(id, -1, [add(m, [-uy * 5, ux * 5]), add(m, [uy * 5, -ux * 5])]);
  hand(c, ha, mix(el, ha, 0.8), a.hand ?? 'fist');
  return ha;
}

function hand(c: Cel, h: Pt, from: Pt, kind: Hand) {
  if (kind === 'none') return;
  const d = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
    ux = (h[0] - from[0]) / d,
    uy = (h[1] - from[1]) / d;
  if (kind === 'open') {
    for (const [a, l] of [
      [-0.62, 5],
      [-0.2, 6],
      [0.22, 5.8],
      [0.62, 4.8],
      [1.35, 4.4],
    ]) {
      const x = ux * Math.cos(a) - uy * Math.sin(a),
        y = ux * Math.sin(a) + uy * Math.cos(a);
      c.limb(
        SKIN,
        [
          [h[0], h[1], 1.5],
          [h[0] + x * l, h[1] + y * l, 1.1],
        ],
        { edge: 'shade' },
      );
    }
    c.ball(SKIN, h[0], h[1], 3.3, 3.3, { edge: 'none' });
    return;
  }
  c.ball(SKIN, h[0], h[1], 3.5, 3.4);
  if (kind === 'point')
    c.limb(SKIN, [
      [h[0] + ux * 2, h[1] + uy * 2, 1.5],
      [h[0] + ux * 8, h[1] + uy * 8, 1.25],
    ]);
  c.px('#8b4f3f', h[0] + 1, h[1]).px('#8b4f3f', h[0] + 1, h[1] + 2);
}

/** Kurdele: orta çizgi + yarı genişlik; ton çizgiye göre ışık yanından gölge yanına. Uç sivri. */
function ribbon(c: Cel, ramp: Tones, pts: Node[], o?: { cast?: Pt }) {
  const n = pts.length,
    L: Pt[] = [],
    R: Pt[] = [];
  let tip: Pt = [0, 0];
  pts.forEach(([x, y, w], i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      ux = (b[0] - a[0]) / d,
      uy = (b[1] - a[1]) / d;
    L.push([x + uy * w, y - ux * w]);
    R.push([x - uy * w, y + ux * w]);
    if (i === n - 1) tip = [x + ux * w * 1.5, y + uy * w * 1.5];
  });
  return c.poly(
    ramp,
    [...L, tip, ...R.reverse()],
    (x, y) => {
      let q = 1e9,
        t = 3;
      for (let i = 0; i < n - 1; i++) {
        const [ax, ay, aw] = pts[i],
          [bx, by, bw] = pts[i + 1],
          dx = bx - ax,
          dy = by - ay,
          k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
          ex = x - ax - dx * k,
          ey = y - ay - dy * k,
          e = Math.hypot(ex, ey);
        if (e < q) {
          q = e;
          const v = (-ex * 0.6 - ey * 0.8) / (aw + (bw - aw) * k);
          t = v > 0.35 ? 4 : v > -0.4 ? 3 : 2;
        }
      }
      return t;
    },
    o,
  );
}

/** Gövde: kambur sırt + fıçı göğüs, kemer, kıvrımlar, açık yaka, kravat düğümü, gömlek cebi. */
function torso(c: Cel, o: Pose, T: At['T']) {
  const by = o.belly ?? 0,
    X = o.x ?? 0,
    Y = (o.y ?? 0) - 3;
  c.poly(
    PANTS,
    [
      [22.5 + X, 46 + Y],
      [48 + X, 46 + Y],
      [48 + X, 53 + Y],
      [36 + X, 55 + Y],
      [23.4 + X, 53 + Y],
    ],
    (x, y) => toneOf(((x - 34 - X) / 16) * 0.95, (y - 47 - Y) / 14),
  );
  c.poly(
    BELT,
    [
      [22 + X, 46 + Y],
      [48.6 + X, 46 + Y],
      [48 + X, 49.8 + Y],
      [36 + X, 52 + Y],
      [22.6 + X, 49.8 + Y],
    ],
    (x) => (x < 27 + X ? 4 : x < 42 + X ? 3 : 2),
    { edge: 'none' },
  );
  c.box('#d8dde6', 38 + X, Math.round(48.8 + Y), 4, 3).box('#4a2c24', 39 + X, Math.round(49.8 + Y), 2, 1);
  c.px('#ffffff', 38 + X, Math.round(48.8 + Y));
  const at = (x: number, y: number): Pt => {
    const p = T(x, y);
    return y > 38 ? [p[0], p[1] + by * Math.min(1, (y - 38) / 6)] : p;
  };
  const chest = T(33, 36),
    belly = at(36, 43.5);
  const id = c.poly(
    SHIRT,
    [
      at(27, 28.4),
      at(20.6, 30.4),
      at(17.4, 35.6),
      at(18, 41.6),
      at(20.8, 46),
      at(24, 48.6),
      at(32, 49.8),
      at(41, 49.8),
      at(47.6, 48),
      at(50.4, 43),
      at(50.6, 37),
      at(48.6, 32),
      at(44, 29.4),
      at(35, 28.4),
    ],
    (x, y) => {
      const ax = (x - chest[0]) / 18,
        ay = (y - chest[1]) / 11,
        bx = (x - belly[0]) / 16.5,
        bb = (y - belly[1]) / 9.5,
        q = ax * ax + ay * ay,
        r = bx * bx + bb * bb,
        za = 11.5 * Math.sqrt(Math.max(0, 1 - q)),
        zb = 11.5 * Math.sqrt(Math.max(0, 1 - r)) - 1.8,
        [nx, ny, m] = za > zb || (r > 1 && q < r) ? [ax, ay, q] : [bx, bb, r],
        s = m > 0.98 ? 0.99 / Math.sqrt(m) : 1;
      return toneOf(nx * s, ny * s);
    },
    undefined,
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map((q) => at(q[0], q[1])),
    );
  // kıvrımlar: yakın koltuk altından göbeğe, uzak koltuk altı, bel büzgüsü, düğme patı
  cr(-1, [26, 38], [30, 40.5], [35, 41]);
  cr(1, [26, 37], [30, 39.5], [34, 40]);
  cr(-1, [50, 38], [46, 40], [42.5, 40.4]);
  cr(1, [49, 40], [45, 41.4]);
  cr(-1, [27, 48], [29, 45.6], [30, 44]);
  cr(-1, [46, 48], [45, 45.6]);
  cr(-1, [36, 49], [36.4, 46.6]);
  cr(-1, [41.6, 34], [42.4, 41], [42, 46], [41, 49]);
  c.px('#776f84', ...at(40.6, 41)).px('#776f84', ...at(40.4, 45));
  // boyun, açık yaka
  const nk = c.poly(SKIN, [T(32, 27), T(46, 27), T(42, 33), T(40, 35.4)], () => 2, { edge: 'none' });
  c.crease(nk, -1, [T(33, 29), T(40, 30.4), T(45, 29)]);
  c.poly(
    COLLAR,
    [T(29.6, 27.4), T(33, 27.4), T(39, 33), T(35.4, 36.4), T(30, 31)],
    (x) => (x < T(35, 0)[0] ? 4 : 3),
    { cast: [1, 1] },
  );
  c.poly(COLLAR, [T(47, 27.6), T(49, 29.4), T(46, 35.4), T(42, 33)], () => 2, { cast: [0, 1] });
  if (!o.tieOver) tieOf(c, o, T);
  const K = knot(T);
  c.poly(
    TIE,
    [
      [K[0] - 2.5, K[1] - 2.8],
      [K[0] + 2.6, K[1] - 2.6],
      [K[0] + 1.6, K[1] + 1.6],
      [K[0] - 1.6, K[1] + 1.4],
    ],
    (x) => (x < K[0] ? 4 : 3),
  );
}
const knot = (T: At['T']) => T(40.4, 34.6);
/** Kravat: düğüm yakadan sarkmış, gövde `tie` noktalarından geçer; uç sivri. */
function tieOf(c: Cel, o: Pose, T: At['T']) {
  const K = knot(T),
    [a, b, e] = o.tie.map((p) => add(K, p)),
    id = ribbon(
      c,
      TIE,
      [
        [K[0], K[1], 1.2],
        [a[0], a[1], 1.7],
        [b[0], b[1], 2.4],
        [e[0], e[1], 3],
      ],
      { cast: [1, 1] },
    );
  c.crease(id, -1, [mix(a, b, 0.4), b, mix(b, e, 0.8)]);
}

/** Cam içi 6×4 (yakın) ve 3×4 (uzak): kehribar yansıma, koyu bebek. */
const EYE: Record<Eyes, [string[], string[]]> = {
  wide: [
    ['aHyyyy', 'yyyKKy', 'yyyKKy', 'aayyya'],
    ['yyy', 'yKK', 'yKK', 'aya'],
  ],
  half: [
    ['llllll', 'dddddd', 'HyyKKy', 'ayyKKy'],
    ['lll', 'ddd', 'yKK', 'yKK'],
  ],
  squint: [
    ['llllll', 'dddddd', 'HyKKKy', 'llllll'],
    ['lll', 'ddd', 'KKy', 'lll'],
  ],
  shine: [
    ['yHHHHy', 'HWWWWH', 'HWWWWH', 'yHHHHy'],
    ['yHH', 'HWW', 'HWW', 'yHH'],
  ],
};
const EYE_KEY = {
  y: '#ffc65a',
  a: '#f09436',
  H: '#fff0b4',
  W: '#ffffff',
  K: '#1d0f12',
  l: '#bd7c5e',
  d: '#542b2a',
};

/** Baş: yumurta kafatası + çene, kabarık yan saç, kulak, ince gözlük, gür kaş, burun, pala bıyık, ağız. */
function headOf(c: Cel, hx: number, hy: number, o: Pose) {
  const [ox, oy] = [Math.round(hx), Math.round(hy)],
    R = (u: number, v: number): Pt => [ox + u, oy + v];
  // enseden dışarı taşan saç (siluet)
  c.ball(HAIR, hx - 9.4, hy - 0.6, 3.4, 3.2);
  c.ball(HAIR, hx - 10, hy + 3, 3.6, 3.2);
  c.ball(HAIR, hx - 8, hy + 6.4, 3.4, 2.8);
  const skull = (x: number, y: number) => {
    const ax = (x - hx) / 10,
      ay = (y - hy + 2.4) / 11.4,
      bx = (x - hx - 1.6) / 9.2,
      bb = (y - hy - 5) / 7.8,
      q = ax * ax + ay * ay,
      r = bx * bx + bb * bb;
    if (q > 1 && r > 1) return 0;
    return q <= 1 && (r > 1 || y < hy + 3)
      ? toneOf(ax * 0.96, ay * 0.92)
      : toneOf(bx * 0.96, bb * 0.62 + 0.08);
  };
  const box: [number, number, number, number] = [hx - 12, hy - 15, hx + 13, hy + 14];
  const id = c.fill(SKIN, box, skull, { cast: [0, 2] });
  // yan saç: şakaktan enseye
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const ax = (x - hx) / 10.2,
        ay = (y - hy + 1) / 11;
      return ax * ax + ay * ay <= 1.02 &&
        x < hx - 4.4 - Math.max(0, hy - 2 - y) * 0.9 &&
        y > hy - 6 &&
        y < hy + 8
        ? toneOf(ax * 0.9, (y - hy) / 9)
        : 0;
    },
    { edge: 'none' },
  );
  // kulak
  c.ball(SKIN, hx - 5, hy + 2, 2.7, 3.5);
  c.px('#8b4f3f', ...R(-5, 2)).px('#8b4f3f', ...R(-5, 3));
  // alın: kaş üstü gölge, tepe parıltısı
  c.crease(id, -1, [R(0, -7), R(8, -7)]);
  c.crease(id, -1, [R(2, -10), R(7, -10)]);
  // gözlük: ince çerçeve, köşesiz
  const [n, f] = EYE[o.eyes ?? 'half'],
    RIM = '#241c22';
  c.box(RIM, ox + 9, oy - 3, 3, 1)
    .box(RIM, ox + 9, oy + 2, 3, 1)
    .box(RIM, ox + 12, oy - 2, 1, 4)
    .box(RIM, ox + 8, oy - 2, 1, 4)
    .stamp(ox + 9, oy - 2, f, EYE_KEY);
  c.box(RIM, ox, oy - 3, 6, 1)
    .box(RIM, ox, oy + 2, 6, 1)
    .box(RIM, ox - 1, oy - 2, 1, 4)
    .box(RIM, ox + 6, oy - 2, 1, 4)
    .stamp(ox, oy - 2, n, EYE_KEY);
  c.px(RIM, ox + 7, oy - 2).line(RIM, [R(-2, -2), R(-4, -1)]);
  // gür kaşlar: çatıkken iç uç gözlüğe iner
  const b = o.brow ?? 0;
  c.limb(
    HAIR,
    [
      [...R(-1.4, -5 - b * 1.4), 1.5],
      [...R(3, -5.2 + b * 0.4), 1.9],
      [...R(6.4, -4.4 + b * 1.2), 1.4],
    ],
    { edge: 'shade' },
  );
  c.limb(
    HAIR,
    [
      [...R(8.4, -4.2 + b), 1.3],
      [...R(10.8, -5 - b * 0.4), 1.2],
    ],
    { edge: 'shade' },
  );
  // yanak kıvrımı
  c.line('#bd7c5e', [R(0, 4), R(-1, 5), R(-1, 6)]);
  // ağız bıyığın altında
  const D = '#2c0810',
    M: Record<Mouth, string[]> = {
      shut: ['.......', '.ddddd.', '..lll..'],
      small: ['.ddddd.', '.drrrd.', '..ddd..'],
      open: ['ddddddd', 'drrrrrd', 'drppprd', '.ddddd.'],
      wide: ['ddddddddd', 'drrrrrrrd', 'drrrrrrrd', 'drrppprrd', '.ddddddd.'],
      grin: ['ddddddddd', 'dwwwwwwwd', '.dwwwwwd.', '..ddddd..'],
    };
  c.stamp(ox + 1, oy + 8, M[o.mouth ?? 'shut'], {
    d: D,
    w: '#fffaf0',
    r: '#6a1420',
    p: '#d8606a',
    l: '#8b4f3f',
  });
  // pala bıyık: iki kanat, uçlar aşağı; uzak kanat yüzün dışına taşar
  const s = o.stache ?? 0;
  c.limb(HAIR, [
    [hx + 7.6, hy + 6.6, 2],
    [hx + 11.4, hy + 7.4, 2.3],
    [hx + 14.2, hy + 9.4 - s, 1.2],
  ]);
  const st = c.limb(HAIR, [
    [hx + 7.6, hy + 6.4, 2.3],
    [hx + 3.4, hy + 7.2, 2.9],
    [hx - 0.6, hy + 9, 2.2],
    [hx - 3, hy + 10.6 - s, 1.1],
  ]);
  c.crease(st, 1, [R(1, 6), R(4, 5), R(6, 5)]);
  c.crease(st, -1, [R(1, 9), R(4, 9), R(6, 8)]);
  // burun camların önünde
  c.limb(
    SKIN,
    [
      [ox + 7.6, oy + 1, 1.2],
      [ox + 10.2, oy + 3.6, 2.5],
    ],
    { edge: 'shade' },
  );
  c.px('#542b2a', ox + 9, oy + 5)
    .px('#ffecd0', ox + 9, oy + 2)
    .px('#ffecd0', ox + 10, oy + 2);
  if (o.lit) {
    // dizüstünden vuran turuncu ışık: çene altı, bıyık alt kenarı, burun altı, cam altı
    c.line(AMBER, [R(-2, 11), R(0, 12), R(6, 12), R(9, 11)], id);
    c.line(AMBER_LO, [R(1, 9), R(4, 9), R(6, 8)], st);
    c.line(AMBER_HI, [R(9, 5), R(11, 5)]);
    if (o.lit > 1) c.line(AMBER_HI, [R(-1, 12), R(1, 13), R(5, 13)], id).line(AMBER, [R(0, 4), R(5, 4)], id);
  }
}

interface ClockOpt {
  /** saniye ibresi (tur 0..1) */
  sec?: number;
  /** kelepçe açıklığı (px; 0 kilitli) */
  open?: number;
  /** 18:00 (vuruş) yoksa 17:55 */
  six?: boolean;
  /** kadran: krem, kehribar (dolu), beyaz (vuruş) */
  lamp?: 0 | 1 | 2;
  /** eğim (rad): kelepçe ve kadran birlikte */
  tilt?: number;
}
/** Kelepçeli kronometre: çelik kelepçe, altın kasa, krem kadran, 17:55. */
function clock(c: Cel, x: number, y: number, r: number, o: ClockOpt = {}) {
  const t = o.tilt ?? 0,
    W = place(x, y, t),
    op = o.open ?? 0,
    w = r * 0.5,
    top = -r - r * 0.42 - op;
  // kelepçe: açıkken yukarı kalkar, uzak bacağı kasadan çıkar
  c.limb(STEEL, [
    [...W(-w, -r * 0.7), 1.5],
    [...W(-w, top + w * 0.4), 1.5],
    [...W(-w * 0.55, top - w * 0.35), 1.5],
    [...W(w * 0.55, top - w * 0.35), 1.5],
    [...W(w, top + w * 0.4), 1.5],
    [...W(w, op ? top + w * 1.1 : -r * 0.7), 1.5],
  ]);
  c.ball(GOLD, x, y, r, r, { cast: [-1, 2] });
  const f = r - (r > 9 ? 2.6 : 2.2),
    lamp = o.lamp ?? 0,
    ramp: Tones =
      lamp === 2
        ? tones(AMBER, HOT, HOT, '#ffffff', '#ffffff', '#ffffff')
        : lamp === 1
          ? tones(AMBER_LO, AMBER, AMBER, AMBER_HI, AMBER_HI, HOT)
          : FACE;
  c.fill(ramp, [x - f, y - f, x + f, y + f], (a, b) => {
    const nx = (a - x) / f,
      ny = (b - y) / f;
    // çukur kadran: gölge sol üst iç kenarda
    return nx * nx + ny * ny <= 1 ? (nx * 0.6 + ny * 0.8 < -0.62 ? 2 : nx + ny > 0.9 ? 4 : 3) : 0;
  });
  const P = (a: number, d: number): Pt => {
    const q = a * Math.PI * 2;
    return W(Math.sin(q) * d - 0.5, -Math.cos(q) * d - 0.5);
  };
  for (let i = 0; i < 12; i += r > 9 ? 1 : 3) c.px(i % 3 ? '#a8885c' : INK, ...P(i / 12, f - 1));
  const C = P(0, 0),
    m = o.six ? 0 : 11 / 12,
    h = o.six ? 0.5 : 0.493;
  c.line(INK, [C, P(m, f - 1.6)]).line(INK, [C, P(h, f * 0.62)]);
  if (r > 9) {
    c.line(INK, [add(C, [1, 0]), add(P(h, f * 0.55), [1, 0])]);
    if (!o.six) c.line(INK, [add(C, [1, 0]), add(P(m, f * 0.7), [1, 0])]);
  }
  if (o.sec !== undefined) c.line(SEC, [C, P(o.sec, f - 1.4)]);
  c.px('#7a1016', ...C);
}
/** Kasayı yandan/alttan kavrayan parmaklar. */
function hold(c: Cel, x: number, y: number, a: number, n = 3) {
  const W = place(x, y, a);
  for (let i = 0; i < n; i++)
    c.limb(
      SKIN,
      [
        [...W(0, i * 2.8 - (n - 1) * 1.4), 1.6],
        [...W(3.2, i * 2.8 - (n - 1) * 1.4), 1.5],
      ],
      { edge: 'shade' },
    );
}

/** Kapalı dizüstü (kapak bize dönük), ortası (cx, cy), eğimi `a`; aralığından turuncu ışık sızar, evrak taşar. */
function slab(c: Cel, cx: number, cy: number, a: number, flap = 0, w = 21, h = 14) {
  const W = place(cx, cy, a),
    co = Math.cos(a),
    si = Math.sin(a),
    L = (x: number, y: number): Pt => [(x - cx) * co + (y - cy) * si, -(x - cx) * si + (y - cy) * co];
  // evrak: arka kenardan taşan iki yaprak, uçları uçuşur
  c.poly(
    PAPER,
    [
      W(-w / 2 + 3, -h / 2 + 1),
      W(-w / 2 - 5, -h / 2 + 2 - flap),
      W(-w / 2 - 4, h / 2 - 4 - flap),
      W(-w / 2 + 3, h / 2 - 2),
    ],
    () => 2,
  );
  c.poly(
    PAPER,
    [
      W(-w / 2 + 3, -h / 2 + 3),
      W(-w / 2 - 3, -h / 2 + 4 + flap),
      W(-w / 2 - 3, h / 2 - 2 + flap * 0.6),
      W(-w / 2 + 3, h / 2 - 1),
    ],
    (x, y) => (L(x, y)[1] < -1 ? 4 : 3),
  );
  c.line('#9d9db0', [W(-w / 2 - 2, flap), W(-w / 2 + 1, 0)]);
  const id = c.poly(
    LID,
    [
      W(-w / 2 + 1, -h / 2),
      W(w / 2 - 1, -h / 2),
      W(w / 2, -h / 2 + 1),
      W(w / 2, h / 2 - 1),
      W(w / 2 - 1, h / 2),
      W(-w / 2 + 1, h / 2),
      W(-w / 2, h / 2 - 1),
      W(-w / 2, -h / 2 + 1),
    ],
    (x, y) => {
      const [u, v] = L(x, y);
      if (v < -h / 2 + 1.2 || u < -w / 2 + 1.1) return 5;
      if (v > h / 2 - 1.2) return 2;
      const k = u + v * 0.9;
      return k < -w * 0.24 ? 4 : k > w * 0.3 ? 2 : 3;
    },
    { cast: [1, 2] },
  );
  // alt kenarda aralık: turuncu ışık
  c.line(AMBER, [W(-w / 2 + 2, h / 2 - 1.6), W(w / 2 - 2, h / 2 - 1.6)], id);
  c.line(AMBER_HI, [W(-w / 2 + 5, h / 2 - 1.6), W(w / 2 - 6, h / 2 - 1.6)], id);
  return id;
}

// ---------- kompozisyon ----------
function draw(o: Pose): Cel {
  const c = new Cel(KILIT_SIZE, KILIT_SIZE),
    X = o.x ?? 0,
    Y = (o.y ?? 0) - 3,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0,
    T = (x: number, y: number): Pt => {
      const k = Math.max(0, (52 - y) / 20);
      return [x + X + ln * k, y + Y + sq * k];
    };
  const [nf, ff] = o.feet,
    mid = (nf[0] + ff[0]) / 2 + 1,
    half = Math.max(17, Math.abs(ff[0] - nf[0]) / 2 + 10);
  c.ball(SHADOW, mid, 60.4, half, (o.y ?? 0) > 2 ? 3.3 : 2.5);
  o.under?.(c);
  const sn = T(21.6, 34.4),
    sf = T(47.4, 35),
    hd = o.head ?? [0, 0],
    H: Pt = [Math.round(38 + X + ln * 1.35 + hd[0]), Math.round(19 + Y + sq * 1.2 + hd[1])];
  let farHa = bones(sf, o.far)[1],
    nearHa = bones(sn, o.near)[1];
  if (!o.farFront) farHa = arm(c, sf, o.far, true);
  leg(c, PANTS_FAR, [41.5 + X, 49 + Y], ff);
  leg(c, PANTS, [29.5 + X, 49 + Y], nf);
  torso(c, o, T);
  const at: At = { near: nearHa, far: farHa, head: H, T };
  if (o.nearBack) nearHa = arm(c, sn, o.near);
  o.mid?.(c, at);
  headOf(c, H[0], H[1], o);
  if (o.farFront) farHa = arm(c, sf, o.far, true);
  if (!o.nearBack) nearHa = arm(c, sn, o.near);
  if (o.tieOver) tieOf(c, o, T);
  o.after?.(c, { near: nearHa, far: farHa, head: H, T });
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş iskeleti: `f`/8 döngü; gövde hep ayağın önünde, geciken her şey (kravat, evrak, bıyık) bir kare geriden. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    bob = (k: number) => [0, 1, 0, -1][(k + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  const foot = (x: number, s: number, k: number): Foot =>
    s < -0.1
      ? [x + 6.4 * k, Math.round(-4.4 * s), k < -0.5 ? 0.46 : k > 0.5 ? -0.2 : 0.2]
      : [x + 6.4 * k, 0, k > 0.9 ? -0.24 : k < -0.9 ? 0.32 : 0];
  return {
    x: -3 + Math.round(-1.2 * sw),
    y: b,
    sq: b > 0 ? 1 : b < 0 ? -0.6 : 0,
    lean: 4,
    belly: lag * 0.8,
    feet: [foot(27, sw, co), foot(40, -sw, -co)],
    head: [sw * 0.5, lag * 0.7 - b * 0.4],
    stache: -lag * 0.8,
    tie: [
      [-6, -3.6 + lag * 0.4],
      [-15, -6 - lag * 1.4],
      [-25, -4.6 + 3 * Math.sin(ph * 2 - 0.6)],
    ],
    tieOver: true,
    near: { el: [-4.6 - co * 0.8, 7.4], ha: [2.6 - co * 1.2, 14.4 + lag * 0.4], hand: 'none' },
    far: { el: [6, 7], ha: [11.6, 7.4 + lag * 0.7], hand: 'fist' },
    eyes: 'half',
    brow: 1,
    mouth: 'shut',
    mid: (c, at) => slab(c, at.near[0] - 0.5, at.near[1] - 6.4, -0.12 + lag * 0.03, lag * 1.2),
    after: (c, at) => {
      hold(c, at.near[0] - 1.6, at.near[1] + 0.4, 0.1, 3);
      clock(c, at.far[0] + 1.5, at.far[1] - 5, 8.2, { sec: f / 8, tilt: 0.06 * sw });
      hold(c, at.far[0] - 6, at.far[1] - 1, -0.35, 3);
    },
  };
}
const walkF = (f: number) => draw(stride(f));

/** Konuşarak yürüyüş: aynı adım; saat yüz hizasında sallanır, ağız durmaz. */
function talk(f: number): Cel {
  const s = stride(f),
    sh = [0, -2, -3, -1][f % 4],
    ti = [0.12, -0.2, 0.2, -0.12][f % 4];
  return draw({
    ...s,
    far: { el: [8, 3.4], ha: [11, -4 + sh], hand: 'fist' },
    eyes: f % 8 === 5 ? 'half' : 'wide',
    brow: f % 4 < 2 ? 1 : -1,
    stache: [1, -0.6, 1.4, 0][f % 4],
    mouth: (['wide', 'open', 'wide', 'small', 'wide', 'open', 'wide', 'open'] as const)[f],
    after: (c, at) => {
      hold(c, at.near[0] - 1.6, at.near[1] + 0.4, 0.1, 3);
      clock(c, at.far[0] + 2.6, at.far[1] - 5, 8.2, { sec: f / 8, tilt: ti });
      hold(c, at.far[0] - 4.6, at.far[1] - 1, -0.35, 3);
    },
  });
}

// ---------- saldırılar ----------
/** Arkaya uçan, sarkan ve öne savrulan kravat. */
const TIE_BACK = (k = 0): Pose['tie'] => [
    [-6, -3.6],
    [-15, -6 - k],
    [-25, -4 + k * 2],
  ],
  TIE_DOWN = (k = 0): Pose['tie'] => [
    [0.6 + k * 0.3, 4],
    [1 + k * 0.8, 8.4],
    [1.4 + k * 1.6, 12.4],
  ];
/** Yakın kolun altındaki dizüstü ve onu tutan parmaklar. */
const tucked =
  (a = -0.12, flap = 0) =>
  (c: Cel, at: At) =>
    slab(c, at.near[0] - 0.5, at.near[1] - 6.4, a, flap);
const grip = (c: Cel, at: At) => hold(c, at.near[0] - 1.6, at.near[1] + 0.4, 0.1, 3);
/** Uçuşan evrak yaprağı. */
function leaf(c: Cel, x: number, y: number, a: number, w = 6, h = 4.6) {
  const W = place(x, y, a);
  c.poly(PAPER, [W(-w / 2, -h / 2), W(w / 2, -h / 2), W(w / 2, h / 2), W(-w / 2, h / 2)], (u, v) =>
    u - x + v - y < 0.6 ? 4 : 3,
  );
  c.line('#9d9db0', [W(-w / 2 + 1.6, -0.6), W(w / 2 - 1.8, -0.6)]);
}
/** Kısa vurgu çizgileri: (x, y) çevresinde açı → [iç, dış] yarıçap. */
function marks(c: Cel, x: number, y: number, list: [number, number, number][], col = AMBER_HI) {
  for (const [a, r0, r1] of list)
    c.line(col, [
      [x + Math.cos(a) * r0, y + Math.sin(a) * r0],
      [x + Math.cos(a) * r1, y + Math.sin(a) * r1],
    ]);
}

/**
 * Maiyet (`lead`, uyarı 600 ms): çömelip hız alır, kronometreyi başlama işareti gibi tepeye diker ve bağırır, geri
 * yaylanır; vuruşta (maiyet peşine takılırken) öne hamle eder, saat ileride, evrak arkada savrulur.
 */
function lead(f: number): Cel {
  const T: Pose[] = [
    // topla: saat göbekte, gözler kısık
    {
      x: -2,
      y: 1,
      sq: 4,
      lean: 5,
      feet: [
        [24, 0],
        [43, 0],
      ],
      tie: TIE_BACK(1),
      tieOver: true,
      near: { el: [-5, 7], ha: [2, 14], hand: 'none' },
      far: { to: [54, 43], bend: -1 },
      eyes: 'squint',
      brow: 1,
      mouth: 'shut',
    },
    // kaldır
    {
      x: -1,
      lean: 1,
      sq: 0,
      feet: [
        [25, 0],
        [42, 0],
      ],
      tie: TIE_DOWN(-1),
      near: { el: [-5.4, 7], ha: [1, 14.6], hand: 'none' },
      far: { to: [57, 29], bend: -1 },
      eyes: 'half',
      brow: 0,
      mouth: 'small',
      stache: 1,
    },
    // tepede, bağırır (iki kare titrer)
    {
      x: -2,
      lean: -1,
      sq: 0,
      feet: [
        [25, 0],
        [42, 0],
      ],
      head: [0, 1],
      tie: TIE_DOWN(1),
      near: { el: [-5.4, 7], ha: [0.4, 14.6], hand: 'none' },
      far: { to: [56, 21], bend: -1 },
      eyes: 'wide',
      brow: -1,
      mouth: 'wide',
      stache: 2,
    },
    {
      x: -2,
      lean: -1.8,
      sq: 0,
      feet: [
        [25, 0],
        [42, 0],
      ],
      head: [0, 0],
      tie: TIE_DOWN(0),
      near: { el: [-5.4, 7], ha: [0.4, 14.6], hand: 'none' },
      far: { to: [56.6, 21.4], bend: -1 },
      eyes: 'wide',
      brow: -1,
      mouth: 'open',
      stache: 1,
    },
    // geri yaylan
    {
      x: -1,
      y: 1,
      lean: -5,
      sq: 1.4,
      feet: [
        [23, 0],
        [43, 2, 0.35],
      ],
      head: [1, 1],
      tie: TIE_DOWN(3),
      near: { el: [-5.4, 6.6], ha: [2.4, 14.2], hand: 'none' },
      far: { to: [54, 23], bend: -1 },
      eyes: 'squint',
      brow: 1,
      mouth: 'grin',
    },
    // vuruş: hamle
    {
      x: -9,
      y: 3,
      lean: 7,
      sq: 3,
      belly: 1,
      feet: [
        [11, 0, 0.36],
        [46, 0],
      ],
      head: [0, 0],
      tie: TIE_BACK(3),
      tieOver: true,
      near: { el: [-5, 6.6], ha: [1, 14], hand: 'none' },
      far: { to: [58.4, 39], bend: -1 },
      eyes: 'wide',
      brow: 1,
      mouth: 'wide',
      stache: 2,
    },
    {
      x: -9,
      y: 3,
      lean: 6.4,
      sq: 2.6,
      feet: [
        [11, 0, 0.32],
        [46, 0],
      ],
      tie: TIE_BACK(-1),
      tieOver: true,
      near: { el: [-5, 7], ha: [1.4, 14.4], hand: 'none' },
      far: { to: [57.4, 38], bend: -1 },
      eyes: 'wide',
      brow: 1,
      mouth: 'open',
      stache: 0,
    },
    // toparlan
    {
      x: -5,
      y: 1,
      lean: 5,
      sq: 1.4,
      feet: [
        [18, 0, 0.2],
        [44, 0],
      ],
      tie: TIE_BACK(0),
      tieOver: true,
      near: { el: [-5, 7], ha: [0, 14.4], hand: 'none' },
      far: { to: [56, 38], bend: -1 },
      eyes: 'half',
      brow: 1,
      mouth: 'shut',
    },
  ];
  const tilt = [0.1, -0.1, -0.16, 0.16, -0.34, 0.5, 0.34, 0.12][f],
    flap = [0, 1, 2, -1, 1, 3.4, 2.4, 1][f];
  return draw({
    ...T[f],
    mid: tucked([-0.12, -0.2, -0.24, -0.2, -0.2, 0.3, 0.2, 0][f], flap),
    after: (c, at) => {
      grip(c, at);
      clock(c, at.far[0] + 2.4, at.far[1] - 5, 8.2, { sec: f / 8, tilt });
      hold(c, at.far[0] - 4.8, at.far[1] - 1, -0.35, 3);
      if (f === 5 || f === 6)
        // hamlenin arkasında kalan hız çizgileri
        for (const [x, y, w] of [
          [5, 13, 11],
          [2, 18, 8],
          [7, 23, 6],
        ])
          c.box(f === 5 ? AMBER_HI : AMBER, x, y, f === 5 ? w : w - 4, 1);
    },
  });
}

/** Açık dizüstü: kapağın sırtı bize dönük, `u` açıklık; ekranın ışığı kapağın üstünden taşar. */
function openLap(c: Cel, x: number, y: number, u: number, beam: number) {
  const h = 13 * u,
    k = 2.6 * u;
  if (beam > 0)
    c.poly(
      tones(AMBER_LO, AMBER, AMBER, AMBER_HI, HOT, HOT),
      [
        [x - 10 + k, y - h + 1],
        [x + 11 + k, y - h - 1],
        [x + 11 + k + beam * 0.5, y - h - 1 - beam],
        [x - 11 + k - beam * 0.4, y - h - beam * 0.8],
      ],
      (_, v) => (v > y - h - beam * 0.45 ? 4 : 3),
      { edge: 'none' },
    );
  const lid = c.poly(
    LID,
    [
      [x - 11, y + 1],
      [x + 11, y - 1],
      [x + 11 + k, y - 1 - h],
      [x - 11 + k, y + 1 - h],
    ],
    (a, b) => {
      const q = (a - x - k * 0.5) / 11 + (b - y + h / 2) / 9;
      return q < -0.75 ? 4 : q > 0.8 ? 2 : 3;
    },
    { cast: [-1, 2] },
  );
  if (h > 5) {
    c.line(
      HOT,
      [
        [x - 10 + k, y + 1 - h],
        [x + 10.6 + k, y - 1 - h],
      ],
      lid,
    );
    c.box(AMBER, x + k * 0.5 - 1, Math.round(y - h / 2) - 1, 2, 2);
  }
  // alt kasa: ince, ışık menteşeden sızar
  c.poly(
    LID,
    [
      [x - 12, y + 1],
      [x + 12, y - 1],
      [x + 12, y + 2.4],
      [x - 12, y + 4.4],
    ],
    (_, b) => (b < y + 1.4 ? 4 : 2),
  );
  if (u > 0)
    c.line(AMBER, [
      [x - 10, y + 1],
      [x + 10, y - 1],
    ]);
}

/** Dizüstünden fışkıran ışınların açıları (rad). */
const RAYS = [-1.32, -0.88, -0.44];
/**
 * Çağrı (`minions`, uyarı 800 ms): saati kelepçesinden kemere asar, dizüstünü açar (yüzü alttan turuncu aydınlanır),
 * parmağını tepeye gerer, vuruşta "gönder" tuşuna iner: ışık ve evrak fışkırır.
 */
function call(f: number): Cel {
  const base = { x: -2, eyes: 'half' as Eyes, brow: 1, near: {}, far: {} };
  const N: [Partial<Pose> & { near: Arm; feet: [Foot, Foot] }, number, number, Pt][] = [
    // [poz, kapak açıklığı, ışık, dizüstü yeri]
    [
      {
        lean: 2,
        sq: 1,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [31, 42], bend: 1, hand: 'fist' },
        mouth: 'shut',
        tie: TIE_DOWN(-1),
      },
      0.04,
      0,
      [45, 42],
    ],
    [
      {
        lean: 2,
        sq: 1,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [35, 36], bend: 1, hand: 'fist' },
        mouth: 'small',
        lit: 1,
        tie: TIE_DOWN(0),
      },
      0.55,
      1.6,
      [46, 44],
    ],
    [
      {
        lean: -1,
        sq: 0,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [13, 20], bend: 1, hand: 'fist' },
        nearBack: true,
        mouth: 'open',
        eyes: 'wide',
        brow: -1,
        lit: 2,
        tie: TIE_DOWN(1),
      },
      1,
      2,
      [48, 45],
    ],
    [
      {
        y: 0,
        lean: -3,
        sq: -1,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [13, 15], bend: 1, hand: 'point' },
        nearBack: true,
        mouth: 'grin',
        eyes: 'shine',
        lit: 2,
        stache: 2,
        tie: TIE_DOWN(1),
      },
      1,
      2.4,
      [48, 45],
    ],
    [
      {
        y: 0,
        lean: -3.6,
        sq: -1,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [12, 13.4], bend: 1, hand: 'point' },
        nearBack: true,
        mouth: 'grin',
        eyes: 'shine',
        lit: 2,
        stache: 1,
        tie: TIE_DOWN(0),
      },
      1,
      3,
      [48, 45],
    ],
    [
      {
        lean: 1,
        sq: -0.6,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [36.5, 33], bend: -1, hand: 'point' },
        mouth: 'wide',
        eyes: 'shine',
        lit: 2,
        stache: 3,
        tie: TIE_DOWN(3),
      },
      1,
      2.4,
      [48, 45],
    ],
    [
      {
        y: 3,
        lean: 5,
        sq: 4.4,
        belly: 1.4,
        feet: [
          [22, 0],
          [45, 0],
        ],
        near: { to: [41, 43], bend: -1, hand: 'fist' },
        mouth: 'wide',
        eyes: 'shine',
        lit: 2,
        stache: 3,
        tie: TIE_BACK(3),
        tieOver: true,
      },
      0.86,
      4,
      [50, 51],
    ],
    [
      {
        y: 3,
        lean: 4,
        sq: 3.4,
        feet: [
          [22, 0],
          [45, 0],
        ],
        near: { to: [40, 43], bend: -1, hand: 'fist' },
        mouth: 'grin',
        eyes: 'shine',
        lit: 2,
        stache: 1,
        tie: TIE_BACK(1),
        tieOver: true,
      },
      0.9,
      3,
      [50, 50],
    ],
    [
      {
        y: 1,
        lean: 3,
        sq: 1.6,
        feet: [
          [24, 0],
          [43, 0],
        ],
        near: { to: [37, 38], bend: 1, hand: 'fist' },
        mouth: 'shut',
        lit: 1,
        tie: TIE_BACK(0),
        tieOver: true,
      },
      0.4,
      1.4,
      [47, 45],
    ],
  ];
  const [p, u, beam, L] = N[f];
  const sway = [0, 1, 2, 1, -1, -2, 1, -1, 0][f];
  return draw({
    ...base,
    ...p,
    tie: p.tie ?? TIE_DOWN(),
    far: { to: [L[0] + 9, L[1] + 3], bend: -1 },
    farFront: true,
    under: (c) => {
      if (f < 3 || f === 8) return;
      // ışık yelpazesi: kapağın üstünden, figürün arkasında
      const R = [0, 0, 0, 23, 26, 25, 31, 27][f],
        [ox, oy] = [L[0] - 3, L[1] - 11];
      c.light((x, y) => {
        const d = Math.hypot(x - ox, y - oy),
          a = Math.atan2(y - oy, x - ox),
          r = RAYS.find((q) => Math.abs(a - q) < 0.13);
        if (r === undefined) return null;
        const m = Math.min(R, (69 - ox) / Math.cos(r + 0.13)); // ışın karenin içinde biter
        return d > m ? null : d > m * 0.8 ? AMBER : d > m * 0.5 ? AMBER_HI : HOT;
      });
    },
    mid: (c) =>
      clock(c, 25.5 + (p.x ?? -2) + sway * 0.6, 48 + (p.y ?? 0), 6.2, { sec: f / 9, tilt: -sway * 0.08 }),
    after: (c) => {
      openLap(c, L[0], L[1], u, beam);
      hold(c, L[0] + 7, L[1] + 3.6, 0.1, 2);
      if (f < 2 || f === 8) {
        // yakın el kapağın kenarında
        const q = p.near.to!;
        c.ball(SKIN, q[0], q[1], 3.2, 3);
        hold(c, q[0] + 1, q[1], 0.1, 3);
      }
      if (f === 6 || f === 7) {
        const g = f - 6;
        leaf(c, 13 - g * 2, 24 - g * 3, -0.5 + g * 0.6);
        leaf(c, 21 - g, 9 - g * 2, 0.4 - g * 0.5, 5.4, 4.2);
        leaf(c, 64, 14 - g * 4, 0.7 + g * 0.5, 5.4, 4.2);
      }
    },
  });
}

/** Savrulan saatin izi: (cx, cy) çevresinde `a0`..`a1` yayı (rad; sağ 0, yukarı −π/2), kuyruğa doğru incelir. */
const swoosh =
  (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) =>
  (c: Cel): unknown =>
    c.light((x, y) => {
      const dx = x - cx,
        dy = y - cy,
        d = Math.hypot(dx, dy);
      let a = Math.atan2(dy, dx);
      if (a > a1) a -= TAU;
      if (a < a0) return null;
      const u = (a - a0) / (a1 - a0),
        q = r1 - (r1 - r0) * (0.25 + 0.75 * u);
      return d < q || d > r1 ? null : u > 0.66 ? HOT : u > 0.3 ? AMBER_HI : AMBER;
    });

/**
 * İş saati (`rush`, uyarı 900 ms): kelepçeyi açar, saati iki eliyle omzunun arkasına gerer (kadran dolar, ibre koşar),
 * savurur; vuruşta yere çakar: kelepçe kapanır, saat 18:00'e atlar. Dizüstü kemerin arkasında.
 */
function rush(f: number): Cel {
  type K = Partial<Pose> & { near: Arm; far: Arm; feet: [Foot, Foot]; tie: Pose['tie'] };
  const N: [K, Pt, number, ClockOpt][] = [
    // [poz, saatin yeri, yarıçap, saat]
    [
      {
        x: -1,
        lean: 2,
        sq: 1,
        feet: [
          [25, 0],
          [42, 0],
        ],
        near: { to: [39, 43], bend: 1 },
        far: { to: [59, 42], bend: -1 },
        tie: TIE_BACK(0),
        tieOver: true,
        eyes: 'wide',
        brow: -1,
        mouth: 'small',
        stache: 1,
      },
      [50, 41],
      9,
      { open: 2.6, sec: 0, tilt: 0.16 },
    ],
    [
      {
        x: 0,
        y: 2,
        lean: 5,
        sq: 4,
        feet: [
          [24, 0],
          [43, 0],
        ],
        near: { to: [40, 48], bend: 1 },
        far: { to: [59, 47], bend: -1 },
        tie: TIE_BACK(1),
        tieOver: true,
        eyes: 'squint',
        brow: 1,
        mouth: 'shut',
      },
      [50, 48],
      9.4,
      { open: 2.6, sec: 0.12, tilt: 0.34 },
    ],
    [
      {
        x: 1,
        lean: -1,
        sq: 0,
        feet: [
          [24, 0],
          [43, 0],
        ],
        near: { to: [17, 34], bend: 1 },
        far: { to: [24, 27], bend: 1 },
        tie: TIE_DOWN(3),
        eyes: 'half',
        brow: 1,
        mouth: 'shut',
      },
      [15, 28],
      9.4,
      { open: 2.6, sec: 0.25, tilt: -0.5 },
    ],
    [
      {
        x: 4,
        y: -1,
        lean: -4,
        sq: -1,
        feet: [
          [24, 0],
          [47, 1, 0.3],
        ],
        head: [2, 1],
        near: { to: [20, 27], bend: 1 },
        far: { to: [27, 20], bend: 1 },
        tie: TIE_DOWN(2),
        eyes: 'wide',
        brow: 1,
        mouth: 'grin',
        stache: 1,
      },
      [17.4, 20.4],
      9.6,
      { open: 2.6, sec: 0.5, tilt: -0.44 },
    ],
    [
      {
        x: 4,
        y: -1,
        lean: -4.8,
        sq: -1,
        feet: [
          [24, 0],
          [47, 2, 0.4],
        ],
        head: [2, 1],
        near: { to: [19, 28], bend: 1 },
        far: { to: [26, 20], bend: 1 },
        tie: TIE_DOWN(1),
        eyes: 'wide',
        brow: 1,
        mouth: 'grin',
        stache: 2,
      },
      [16.4, 21.4],
      9.6,
      { open: 2.6, sec: 0.75, lamp: 1, tilt: -0.5 },
    ],
    [
      {
        x: 4,
        y: -1,
        lean: -5.2,
        sq: -1,
        feet: [
          [24, 0],
          [47, 3, 0.5],
        ],
        head: [2, 1],
        near: { to: [20, 28], bend: 1 },
        far: { to: [27, 20], bend: 1 },
        tie: TIE_DOWN(2),
        eyes: 'shine',
        brow: 1,
        mouth: 'grin',
        stache: 1,
      },
      [17.4, 21],
      9.6,
      { open: 2.6, sec: 0.98, lamp: 1, tilt: -0.42 },
    ],
    [
      {
        x: 0,
        y: -1,
        lean: 3,
        sq: 0,
        feet: [
          [22, 1, 0.3],
          [46, 0],
        ],
        head: [-3, 4],
        near: { to: [44, 17], bend: 1 },
        nearBack: true,
        far: { to: [59, 25], bend: -1 },
        tie: TIE_BACK(-2),
        tieOver: true,
        eyes: 'squint',
        brow: 1,
        mouth: 'wide',
        stache: 3,
      },
      [54, 19.6],
      9.4,
      { open: 2.6, sec: 0.98, lamp: 1, tilt: 0.42 },
    ],
    [
      {
        x: -3,
        y: 2,
        lean: 8,
        sq: 4,
        feet: [
          [19, 0, 0.3],
          [44, 0],
        ],
        head: [-1, 0],
        near: { to: [47, 41], bend: 1 },
        far: { to: [64, 42], bend: -1 },
        tie: TIE_BACK(-4),
        tieOver: true,
        eyes: 'squint',
        brow: 1,
        mouth: 'wide',
        stache: 3,
      },
      [57, 37.6],
      9.4,
      { open: 2.6, sec: 0.98, lamp: 1, tilt: 0.36 },
    ],
    [
      {
        x: -4,
        y: 4,
        lean: 10,
        sq: 8,
        belly: 1.6,
        feet: [
          [17, 0, 0.36],
          [40, 0],
        ],
        head: [-1, 0],
        near: { to: [47, 47], bend: 1 },
        far: { to: [67, 48], bend: -1 },
        tie: TIE_BACK(-6),
        tieOver: true,
        eyes: 'squint',
        brow: 1,
        mouth: 'wide',
        stache: 4,
      },
      [57, 48.6],
      10,
      { six: true, lamp: 2, tilt: 0.2 },
    ],
    [
      {
        x: -4,
        y: 4,
        lean: 9,
        sq: 7,
        feet: [
          [17, 0, 0.3],
          [40, 0],
        ],
        head: [-1, 0],
        near: { to: [47, 47], bend: 1 },
        far: { to: [67, 48], bend: -1 },
        tie: TIE_BACK(-3),
        tieOver: true,
        eyes: 'squint',
        brow: 1,
        mouth: 'grin',
        stache: 0,
      },
      [57, 48.6],
      10,
      { six: true, lamp: 1, tilt: 0.14 },
    ],
    [
      {
        x: -4,
        y: 3,
        lean: 7,
        sq: 4.6,
        feet: [
          [19, 0, 0.2],
          [41, 0],
        ],
        head: [0, -1],
        near: { to: [47, 47], bend: 1 },
        far: { to: [67, 48], bend: -1 },
        tie: TIE_BACK(1),
        tieOver: true,
        eyes: 'half',
        brow: 0,
        mouth: 'grin',
        stache: 1,
      },
      [57, 48.6],
      9.8,
      { six: true, tilt: 0.14 },
    ],
    [
      {
        x: -3,
        y: 1,
        lean: 5,
        sq: 2,
        feet: [
          [22, 0],
          [42, 0],
        ],
        near: { to: [46, 42], bend: 1 },
        far: { to: [64, 42], bend: -1 },
        tie: TIE_BACK(0),
        tieOver: true,
        eyes: 'half',
        brow: 1,
        mouth: 'shut',
      },
      [55.4, 41.6],
      9,
      { sec: 0.1, tilt: 0.1 },
    ],
  ];
  const [p, C, r, k] = N[f],
    back = f >= 2 && f <= 5;
  return draw({
    ...p,
    under: (c) => {
      if (f === 6) swoosh(32, 35, 15, 31, -2.9, -0.95)(c);
      if (f === 7) swoosh(32, 36, 17, 33, -1.9, -0.2)(c);
      if (f === 8) swoosh(30, 44, 24, 37, -1.1, -0.1)(c);
      // dizüstü kemerin arkasında
      slab(c, 16 + (p.x ?? 0), 40 + (p.y ?? 0), -1.25, f === 8 ? 3 : f % 2, 18, 12);
    },
    mid: (c) => {
      if (back) clock(c, C[0], C[1], r, k);
    },
    after: (c, at) => {
      if (!back) clock(c, C[0], C[1], r, k);
      hold(c, at.near[0] - 1.4, at.near[1] - 0.4, back ? -0.6 : 0.1, 3);
      if (!back) hold(c, at.far[0] + 0.8, at.far[1], 2.7, 3);
      if (f === 8 || f === 9) {
        // çakılma: zemine yayılan kırıklar, kasadan sıçrayan kıvılcım
        const g = f - 8;
        c.line(HOT, [
          [44 - g * 2, 59],
          [39 - g * 4, 60],
        ])
          .line(HOT, [
            [68, 59],
            [70, 60],
          ])
          .line(g ? AMBER : HOT, [
            [50 - g, 61],
            [45 - g * 3, 62 + g],
          ])
          .line(g ? AMBER : HOT, [
            [60, 61],
            [62 + g, 63 + g],
          ]);
        if (!g)
          marks(c, C[0], C[1], [
            [-0.8, 13, 16],
            [-0.4, 13, 14],
          ]);
      }
    },
  });
}

/** Saldırı çizelgesi: uyarı süresi (veriyle aynı, ms), pozun bitişi, vuruş karesi, [ms, kare]. */
export const KILIT_ATK: Record<string, { tele: number; end: number; hit: string; keys: [number, string][] }> =
  {
    lead: {
      tele: 600,
      end: 1000,
      hit: 'kilitL_5',
      keys: [
        [0, 'kilitL_0'],
        [100, 'kilitL_1'],
        [180, 'kilitL_2'],
        [280, 'kilitL_3'],
        [370, 'kilitL_2'],
        [460, 'kilitL_4'],
        [600, 'kilitL_5'],
        [740, 'kilitL_6'],
        [880, 'kilitL_7'],
      ],
    },
    minions: {
      tele: 800,
      end: 1240,
      hit: 'kilitC_6',
      keys: [
        [0, 'kilitC_0'],
        [110, 'kilitC_1'],
        [230, 'kilitC_2'],
        [330, 'kilitC_3'],
        [430, 'kilitC_4'],
        [530, 'kilitC_3'],
        [630, 'kilitC_4'],
        [730, 'kilitC_5'],
        [800, 'kilitC_6'],
        [930, 'kilitC_7'],
        [1080, 'kilitC_8'],
      ],
    },
    rush: {
      tele: 900,
      end: 1400,
      hit: 'kilitR_8',
      keys: [
        [0, 'kilitR_0'],
        [130, 'kilitR_1'],
        [250, 'kilitR_2'],
        [340, 'kilitR_3'],
        [470, 'kilitR_4'],
        [600, 'kilitR_5'],
        [690, 'kilitR_4'],
        [770, 'kilitR_6'],
        [840, 'kilitR_7'],
        [900, 'kilitR_8'],
        [1010, 'kilitR_9'],
        [1130, 'kilitR_10'],
        [1280, 'kilitR_11'],
      ],
    },
  };

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface KilitPose {
  id: string;
  at: number;
}
/**
 * O anki poz (saf; `mutePose` ile aynı kural). `live`: uyarısı süren saldırılar (kimlik → geçen sn), `now`: oyun
 * saati. Süren poz uyarı + toparlanma boyunca kalır; yeni uyarı toparlanmayı keser; iki uyarı üst üste binerse
 * önce vuracak olan oynar, öteki kaldığı yerden. null → yürüyüş.
 */
export function kilitPose(
  cur: KilitPose | null,
  live: Record<string, number>,
  now: number,
): KilitPose | null {
  const left = (id: string) => KILIT_ATK[id].tele / 1000 - live[id],
    ids = Object.keys(live).filter((id) => KILIT_ATK[id]);
  if (cur && live[cur.id] === undefined && !ids.length)
    return (now - cur.at) * 1000 < KILIT_ATK[cur.id].end ? cur : null;
  if (!ids.length) return null;
  const id = cur && live[cur.id] !== undefined ? cur.id : ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  return { id, at: now - live[id] };
}
/** Pozun karesi (saf). */
export function kilitFrame(p: KilitPose, now: number): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = KILIT_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  return f;
}

export const KILIT_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => Cel; name: (i: number) => string }
> = {
  kilit: { n: 8, fps: 10, repeat: -1, f: walkF, name: (i) => `kilit_${i}` },
  kilitA: { n: 8, fps: 10, repeat: -1, f: talk, name: (i) => `kilitA_${i}` },
  kilitL: { n: 8, fps: 8, repeat: 0, f: lead, name: (i) => `kilitL_${i}` },
  kilitC: { n: 9, fps: 8, repeat: 0, f: call, name: (i) => `kilitC_${i}` },
  kilitR: { n: 12, fps: 8, repeat: 0, f: rush, name: (i) => `kilitR_${i}` },
};

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const KILIT_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.values(KILIT_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);

const TEX = 'boss_kilit',
  COLS = 8;
/** Boot: kareleri bir kez üretip `boss_kilit` dokusuna diz (köken karede), animasyonları kur (atlas `sp`'de varsa atla). */
export function buildKilit(scene: Phaser.Scene) {
  const tex = scene.textures;
  if (tex.exists(TEX) || tex.get('sp').has('kilit_0')) return;
  const names = Object.keys(KILIT_FRAMES),
    S = KILIT_SIZE,
    cv = document.createElement('canvas');
  cv.width = S * COLS;
  cv.height = S * Math.ceil(names.length / COLS);
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(cv.width, cv.height);
  names.forEach((n, i) => {
    const d = KILIT_FRAMES[n]().pixels(),
      ox = (i % COLS) * S,
      oy = Math.floor(i / COLS) * S;
    for (let y = 0; y < S; y++)
      img.data.set(d.subarray(y * S * 4, (y + 1) * S * 4), ((oy + y) * cv.width + ox) * 4);
  });
  cx.putImageData(img, 0, 0);
  const t = tex.addCanvas(TEX, cv)!;
  names.forEach((n, i) => {
    const fr = t.add(n, 0, (i % COLS) * S, Math.floor(i / COLS) * S, S, S);
    if (!fr) return;
    fr.customPivot = true;
    [fr.pivotX, fr.pivotY] = KILIT_PIVOT;
  });
  for (const [key, d] of Object.entries(KILIT_ANIMS))
    scene.anims.create({
      key,
      frames: Array.from({ length: d.n }, (_, i) => ({ key: TEX, frame: d.name(i) })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
}

/** Boss başına süren poz (Herkes Davetli kopyası olabilir). */
const POSES = new WeakMap<object, KilitPose>();
/**
 * Sahadaki kare: saldırırken saldırının kendi saatinden (`kilitPose`), balonu açıkken konuşarak yürüyüş, yoksa
 * yürüyüş. Yalnız çizim: simülasyona, zamanlamaya ve RNG'ye dokunmaz.
 */
export function poseKilit(
  e: { spr: Phaser.GameObjects.Sprite },
  live: Record<string, number>,
  now: number,
  talking: boolean,
) {
  const { spr } = e,
    pose = kilitPose(POSES.get(e) ?? null, live, now);
  if (pose) {
    POSES.set(e, pose);
    const f = kilitFrame(pose, now);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  POSES.delete(e);
  const want = talking ? 'kilitA' : 'kilit',
    a = spr.anims;
  if (a.isPlaying && a.currentAnim?.key === want) return;
  // iki yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i % KILIT_ANIMS[want].n });
}
