import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * Mute Bey v2 (Cenk 2026-12-22: "opusun son modelinin gücünü kullanalım"; ilk sürüm T31a 2026-12-19): Survivor'da öğle
 * arası boss'u; öğle arasına online toplantı koyan, susmayan müdür. Özgün çizim, marka/arayüz taklidi yok. Okuma
 * anahtarı (Kilitçioğlu ve CEO'dan ayrılsın diye): başta mikrofonlu kulaklık, kalın siyah gözlük, sıvalı gömlek, gevşek
 * bordo kravat, dışa dönük dizüstü (jenerik 2×2 katılımcı ızgarası), göğüs cebinde yanıp sönen kırmızı kayıt noktası.
 * Sağa bakan 3/4 önden; sol kol bize yakın (gövdenin önünde), sağ kol uzak (gövdenin arkasından dizüstünü taşır).
 *
 * Kareler 72×72, sprite ortası sabit: ayak tabanı y=58 (56×56 karede y=50; ortadan 22 px aşağıda, dünyadaki ayak yeri
 * aynı). Gölge elipsi sprite'ın içinde. Çizim `art/cel.ts` (yüzey normalinden ton), poz = iskelet (`Pose`):
 * - `mute_0..7` yürüyüş: temas, iniş, geçiş, çıkış; baş, göbek, kravat ve dizüstü gövdeyi bir kare geriden izler;
 * - `muteA_0..5` konuşarak yürüyüş (balonu açıkken), yakın el konuşur;
 * - `muteD_*` davet: takvim kartını başının arkasına gerer, fırlatır; `muteP_*` ekran paylaşımı: çöker, dizüstünü
 *   iki eliyle başının üstüne kaldırır; `muteS_*` sessize alma: parmak dudakta, sonra kolunu uzatıp kırmızı düğmeye basar.
 * Saldırı kareleri fps ile değil saldırının kendi saatiyle seçilir (`MUTE_ATK`, `muteFrame`): vuruş karesi her zaman
 * uyarının bittiği anda gelir. Maiyet `invite_0..5` 20×20: dönen takvim kartı (ön, 3/4, kenar, arka…).
 */
const SHIRT = tones('#363a5e', '#5d668f', '#8c97bb', '#bcc7dd', '#e4eaf3', '#fffdf4');
const CUFF = tones('#4a5078', '#7d88ad', '#aab5d0', '#dbe2ee', '#f6f7f6', '#ffffff');
const PANTS = tones('#0f0f1e', '#1a1b31', '#292c49', '#3c4266', '#566088', '#7682a8');
const PANTS_FAR = tones('#0c0c18', '#131426', '#1e2038', '#2b2f4d', '#3c4266', '#566088');
const SHOE = tones('#120a0c', '#27151a', '#452428', '#6b3a36', '#97594a', '#d49a78');
const SKIN = tones('#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6');
const STUB = tones('#4e2832', '#7c4448', '#a5695e', '#c88d79', '#dcab92', '#f0cdb2');
const HAIR = tones('#120f18', '#211b29', '#372d3e', '#524658', '#726578', '#988b9c');
const TIE = tones('#25060f', '#470c1c', '#6d1629', '#952339', '#bf4452', '#ea8d86');
const SET = tones('#0a0b13', '#181a28', '#292d41', '#414863', '#69718f', '#b0bbd4');
const METAL = tones('#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff');
const BELT = tones('#0e0809', '#23130f', '#3d211a', '#5b3426', '#84513a', '#c08a62');
const PAPER = tones('#6d6a80', '#9d9db0', '#c6c8d2', '#eceae6', '#fbf9f2', '#ffffff');
const RED = tones('#4c0a1a', '#8a1730', '#c02a42', '#ea4257', '#ff7b81', '#ffc2b8');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
const INK = '#15171c',
  LIVE = '#5be37d',
  LIVE_HI = '#c9ffd2',
  REC_ON = '#ff3b4a',
  REC_OFF = '#6e1a24',
  WAVE = '#ffd45e',
  WAVE_HI = '#fff3c0';

/** Kare boyu ve ayak tabanı. */
export const MUTE_SIZE = 72,
  MUTE_FOOT = 58,
  /** Sprite kökeni (öteki boss'lardaki gibi ayağın 3 px altı): taban halkanın içinde durur. */
  MUTE_PIVOT: Pt = [0.5, (MUTE_FOOT + 3) / MUTE_SIZE];

/** gövdenin iskelet üstündeki yükselmesi (bacak boyu) */
const RISE = -2;

type Eyes = 'wide' | 'half' | 'squint';
type Mouth = 'shut' | 'small' | 'open' | 'wide' | 'grin' | 'shh';
type Hand = 'fist' | 'open' | 'point' | 'lip' | 'none';
interface Arm {
  /** omza göre dirsek ve el */
  el: Pt;
  ha: Pt;
  hand?: Hand;
}
interface Pose {
  /** gövdenin yatay/dikey kayması (ağırlık aktarımı), omuzların öne eğimi, omuz çökmesi (+ ezilme, − uzama) */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  /** göbeğin dikey gecikmesi */
  belly?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** kaş: 0 düz, 1 çatık, −1 kalkık */
  brow?: number;
  /** kravat ucunun savrulması (x, y) */
  tie?: Pt;
  near: Arm;
  far: Arm;
  /** dizüstü sol üst köşesi (gövdeye göre değil, kareye göre); yoksa çizilmez */
  lap?: Pt;
  /** ekran: ızgara (konuşan kutu), ya da kırmızı susturma simgesi */
  screen?: 'grid' | 'mute';
  speak?: number;
  rec?: boolean;
  /** yakın kol başın arkasında (kol yukarı gerili) */
  nearBack?: boolean;
  /** gövdeden önce / her şeyden sonra çizilen ekler */
  under?: (c: Cel) => unknown;
  after?: (c: Cel, at: { near: Pt; far: Pt; head: Pt }) => void;
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------- parçalar ----------
/** Bacak + ayakkabı; `lift` ayağı yerden kaldırır. */
function leg(c: Cel, ramp: typeof PANTS, hip: Pt, foot: Pt) {
  const [fx, lift] = foot,
    y = MUTE_FOOT - lift;
  c.limb(ramp, [
    [hip[0], hip[1], 5],
    [(hip[0] + fx) / 2, (hip[1] + y - 4) / 2, 4.5],
    [fx, y - 4, 3.9],
  ]);
  c.fill(SHOE, [fx - 5, y - 4, fx + 8, y], (px, py) => {
    const nx = (px - fx - 1.4) / 6,
      ny = (py - y - 0.4) / 3.9;
    return nx * nx + ny * ny <= 1 && py < y + 1 ? toneOf(nx * 0.8, ny * 0.9 + 0.1) : 0;
  });
  c.line('#0b0709', [
    [fx - 3, y],
    [fx + 6, y],
  ]);
  c.px('#d49a78', fx + 3, y - 2);
}

/** Omuz → dirsek (gömlek), sıvama kıvrımı, çıplak ön kol, el. */
function arm(c: Cel, s: Pt, a: Arm, far = false) {
  const el = add(s, a.el),
    ha = add(s, a.ha),
    k = far ? 0.88 : 1;
  c.limb(
    SHIRT,
    [
      [s[0], s[1], 5.6 * k],
      [el[0], el[1], 4.7 * k],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  const at = (d: number) => mix(el, ha, Math.min(0.6, d / (Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1)));
  const q = at(1.5);
  c.limb(SKIN, [
    [q[0], q[1], 3.9 * k],
    [ha[0], ha[1], 2.9 * k],
  ]);
  c.limb(CUFF, [
    [...at(0.4), 4.9 * k],
    [...at(2), 4.7 * k],
  ]);
  hand(c, ha, mix(el, ha, 0.8), a.hand ?? 'fist');
  return ha;
}

function hand(c: Cel, h: Pt, from: Pt, kind: Hand) {
  if (kind === 'none') return;
  const d = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
    ux = (h[0] - from[0]) / d,
    uy = (h[1] - from[1]) / d;
  if (kind === 'open') {
    // açık el: dört parmak yelpazesi + başparmak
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
  if (kind === 'point' || kind === 'lip') {
    const [x, y] = kind === 'lip' ? [0.12, -1] : [ux, uy],
      L = kind === 'lip' ? 7.5 : 8;
    c.ball(SKIN, h[0], h[1], 3.4, 3.3);
    c.limb(SKIN, [
      [h[0] + x * 2, h[1] + y * 2, 1.5],
      [h[0] + x * L, h[1] + y * L, 1.25],
    ]);
  } else c.ball(SKIN, h[0], h[1], 3.4, 3.3);
  // boğumlar: elin gölge tarafında iki kısa çizgi
  c.px('#96493f', h[0] + 1, h[1]).px('#96493f', h[0] + 1, h[1] + 2);
}

/** Gövde: göğüs + göbek iki hacim, kemer, kıvrımlar, yaka, kravat, kayıt noktası. */
function torso(c: Cel, o: Pose, T: (x: number, y: number) => Pt) {
  const by = o.belly ?? 0,
    X = o.x ?? 0,
    Y = (o.y ?? 0) + RISE;
  // pantolon beli + kemer (göbek üstüne biner)
  c.poly(
    PANTS,
    [
      [21.5 + X, 46 + Y],
      [50 + X, 46 + Y],
      [49.4 + X, 53 + Y],
      [37 + X, 55 + Y],
      [22.4 + X, 53 + Y],
    ],
    (x, y) => toneOf(((x - 34 - X) / 17) * 0.95, (y - 47 - Y) / 14),
  );
  c.poly(
    BELT,
    [
      [21 + X, 46 + Y],
      [51 + X, 46 + Y],
      [50 + X, 50 + Y],
      [37 + X, 52.2 + Y],
      [21.6 + X, 50 + Y],
    ],
    (x) => (x < 27 + X ? 4 : x < 44 + X ? 3 : 2),
    { edge: 'none' },
  );
  c.box('#e8b84a', 39 + X, Math.round(49 + Y), 4, 3).box('#5b3426', 40 + X, Math.round(50 + Y), 2, 1);
  c.px('#fff0b0', 39 + X, Math.round(49 + Y));
  const at = (x: number, y: number): Pt => {
    const p = T(x, y);
    return y > 38 ? [p[0], p[1] + by * Math.min(1, (y - 38) / 6)] : p;
  };
  const chest = T(32, 38),
    belly = at(37, 44);
  const id = c.poly(
    SHIRT,
    [
      at(26, 30.5),
      at(20.8, 33.5),
      at(18.6, 39),
      at(18.8, 44.6),
      at(22.5, 48.4),
      at(31, 49.8),
      at(41, 50),
      at(48.6, 48.2),
      at(52.2, 43.6),
      at(51.8, 38),
      at(49.5, 33.5),
      at(44.5, 30.5),
      at(35, 29.5),
    ],
    (x, y) => {
      const ax = (x - chest[0]) / 17.5,
        ay = (y - chest[1]) / 11,
        bx = (x - belly[0]) / 18,
        bb = (y - belly[1]) / 9.5,
        q = ax * ax + ay * ay,
        r = bx * bx + bb * bb,
        za = 10.5 * Math.sqrt(Math.max(0, 1 - q)),
        zb = 12.5 * Math.sqrt(Math.max(0, 1 - r)) - 1.6,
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
  // koltuk altından gelen çekme kıvrımları (koyu + yanında açık), göbek yanı, düğme patı
  cr(-1, [25, 39], [29, 41], [33, 41]);
  cr(1, [25, 38], [29, 40], [32, 40]);
  cr(-1, [51, 38], [47, 40], [44, 40]);
  cr(1, [50, 40], [47, 41]);
  cr(-1, [20, 45], [24, 47], [28, 47]);
  cr(-1, [52, 45], [48, 47], [45, 47.5]);
  cr(-1, [42, 34], [43, 41], [42.5, 46], [41, 49]);
  c.px('#5d668f', ...at(41, 48));
  // boyun, açık yaka, iki yaka ucu
  const nk = c.poly(SKIN, [T(32, 28), T(45, 28), T(41, 33.5), T(39, 36)], () => 2, { edge: 'none' });
  c.crease(nk, -1, [T(33, 30), T(39, 31), T(44, 30)]);
  // kravat: düğüm yakadan aşağıda, ucu gövdeyi geriden izler
  const [tx, ty] = o.tie ?? [0, 0],
    K = at(39.6, 36),
    M = add(at(40.5, 41), [tx * 0.4, ty * 0.3]),
    E = add(at(41, 46.2), [tx, ty]);
  c.poly(
    TIE,
    [
      [K[0] - 1.2, K[1]],
      [K[0] + 1.4, K[1]],
      [M[0] + 2.6, M[1]],
      [E[0] + 3.1, E[1] - 0.6],
      [E[0] + 0.3, E[1] + 2.4],
      [E[0] - 2.6, E[1] - 0.4],
      [M[0] - 1.9, M[1]],
    ],
    (x, y) => {
      const u =
        x - (y < M[1] ? K[0] + ((M[0] - K[0]) * (y - K[1])) / 5 : M[0] + ((E[0] - M[0]) * (y - M[1])) / 6);
      return u < -0.8 ? 4 : u < 1.2 ? 3 : 2;
    },
    { cast: [1, 1] },
  );
  c.poly(
    TIE,
    [
      [K[0] - 2.3, K[1] - 2.6],
      [K[0] + 2.5, K[1] - 2.6],
      [K[0] + 1.3, K[1] + 1],
      [K[0] - 1.1, K[1] + 1],
    ],
    (x) => (x < K[0] ? 4 : 3),
  );
  c.poly(
    CUFF,
    [T(30, 28.5), T(33, 28.5), T(38.5, 34), T(35, 37), T(30.5, 32)],
    (x) => (x < T(35, 0)[0] ? 4 : 3),
    {
      cast: [1, 1],
    },
  );
  c.poly(CUFF, [T(46, 28.5), T(48, 30), T(45.5, 36), T(41.4, 34)], () => 2, { cast: [0, 1] });
  // göğüs cebi + kayıt noktası (3×3, yanarken parlak)
  const P = at(27, 37.4).map(Math.round) as Pt;
  c.line(
    '#5d668f',
    [
      [P[0] - 1, P[1] + 2],
      [P[0] + 5, P[1] + 2],
    ],
    id,
  );
  c.crease(id, -1, [
    [P[0] - 1, P[1] + 3],
    [P[0] - 1, P[1] + 7],
    [P[0] + 5, P[1] + 7],
    [P[0] + 5, P[1] + 3],
  ]);
  c.box(INK, P[0], P[1] - 1, 5, 5).box(o.rec ? REC_ON : REC_OFF, P[0] + 1, P[1], 3, 3);
  if (o.rec)
    c.px('#ffd0cc', P[0] + 1, P[1])
      .px('#ff8088', P[0] + 2, P[1])
      .px('#ff8088', P[0] + 1, P[1] + 1);
  else c.px('#a83a44', P[0] + 1, P[1]);
}

const EYE: Record<Eyes, [string[], string[]]> = {
  wide: [
    ['gWWWWb', 'WWWKKW', 'WWWKKW', 'WWWWWb', 'bbbbbb'],
    ['WWW', 'WKK', 'WKK', 'WWb', 'bbb'],
  ],
  half: [
    ['cccccc', 'kkkkkk', 'WWWKKW', 'bWWKKb', 'bbbbbb'],
    ['ccc', 'kkk', 'WKK', 'bKK', 'bbb'],
  ],
  squint: [
    ['cccccc', 'cccccc', 'kkkkkk', 'WWWKKW', 'cccccc'],
    ['ccc', 'ccc', 'kkk', 'WKK', 'ccc'],
  ],
};
const EYE_KEY = { W: '#ffffff', K: '#17131c', g: '#ffffff', b: '#a9c9dc', c: '#d98a68', k: '#4e2328' };

/** Baş: kafatası + çene tek parça, kulaklık, gözlük, burun, ağız, mikrofon. (hx, hy) kafatası ortası. */
function headOf(c: Cel, hx: number, hy: number, o: Pose) {
  const U = (u: number, v: number): Pt => [hx + u, hy + v],
    R = (u: number, v: number): Pt => [Math.round(hx) + u, Math.round(hy) + v];
  const skull = (x: number, y: number) => {
    const ax = (x - hx) / 10.6,
      ay = (y - hy + 1) / 10.4,
      bx = (x - hx - 1.6) / 9.3,
      bb = (y - hy - 5) / 7.8,
      q = ax * ax + ay * ay,
      r = bx * bx + bb * bb;
    if (q > 1 && r > 1) return 0;
    return q <= 1 && (r > 1 || y < hy + 4)
      ? toneOf(ax * 0.96, ay * 0.9)
      : toneOf(bx * 0.96, bb * 0.62 + 0.08);
  };
  const box: [number, number, number, number] = [hx - 12, hy - 13, hx + 13, hy + 14];
  const id = c.fill(SKIN, box, skull, { cast: [0, 2] });
  // tıraş gölgesi: çene ve ağız çevresi bir ton soğuk
  c.fill(
    STUB,
    box,
    (x, y) => (y > hy + 6.2 - Math.max(0, hx - 1 - x) * 0.5 && x > hx - 8 ? skull(x, y) : 0),
    { edge: 'none' },
  );
  // yan saç (kulaklığın arkasında ve altında)
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const ax = (x - hx) / 10.9,
        ay = (y - hy + 1) / 10.6;
      return ax * ax + ay * ay <= 1 && x < hx - 5 - Math.max(0, hy - 1 - y) * 0.9 && y < hy + 8
        ? toneOf(ax * 1.02, ay * 0.7)
        : 0;
    },
    { edge: 'none' },
  );
  // alın çizgileri + tepe parıltısı
  c.crease(id, -1, [U(1, -8), U(7, -8)]);
  // uzak cam + göz, burun köprüsü, yakın cam + göz
  const [n, f] = EYE[o.eyes ?? 'half'];
  const [ox, oy] = R(0, 0);
  c.box(INK, ox + 8, oy - 5, 4, 8).stamp(ox + 9, oy - 3, f, EYE_KEY);
  c.box(INK, ox - 1, oy - 5, 8, 8).stamp(ox, oy - 3, n, EYE_KEY);
  c.box(INK, ox + 7, oy - 3, 1, 2).line(INK, [R(-2, -3), R(-5, -3)]);
  c.box('#4a4f66', ox, oy - 5, 3, 1).box('#4a4f66', ox + 9, oy - 5, 2, 1);
  // burun camların önünde
  c.limb(
    SKIN,
    [
      [ox + 8.3, oy + 1.8, 1.1],
      [ox + 10.4, oy + 4.6, 2],
    ],
    { edge: 'shade' },
  );
  c.px('#5e2a30', ox + 10, oy + 6)
    .px('#ffe7c6', ox + 9, oy + 3)
    .px('#ffe7c6', ox + 10, oy + 3);
  // kaşlar (kalın): çatıkken iç uç aşağı, şaşkınken yukarı
  const b = o.brow ?? 0;
  for (const [v, col] of [
    [0, '#372d3e'],
    [1, '#1d1723'],
  ] as [number, string][])
    c.line(col, [R(-1, -8 - b + v), R(6, -7 + b + v)]);
  c.line('#1d1723', b > 0 ? [R(8, -6), R(9, -7)] : [R(8, -7), R(9, -7)]);
  // yanak + ağız kenarı kıvrımı
  c.line('#c67458', [R(1, 4), R(0, 5), R(0, 6)]);
  const [mx, my] = R(1, 7),
    D = '#33090f',
    M: Record<Mouth, string[]> = {
      shut: ['.......', 'ddddddd', '.lllll.'],
      small: ['.ddddd.', '.dtttd.', '..lll..'],
      open: ['ddddddd', 'dwwwwwd', 'drrrrrd', '.ddddd.'],
      wide: ['.ddddddd.', 'dwwwwwwwd', 'drrrrrrrd', 'drppppprd', '.ddddddd.'],
      grin: ['d......d', 'dwwwwwwd', '.dwwwwd.', '..dddd..'],
      shh: ['...dd..', '..drrd.', '...dd..'],
    };
  c.stamp(mx, my - (o.mouth === 'wide' ? 1 : 0), M[o.mouth ?? 'shut'], {
    d: D,
    w: '#fffaf0',
    t: '#fffaf0',
    r: '#6a1420',
    p: '#d8606a',
    l: '#7c4448',
  });
  // kulaklık: bant (yakın kulaktan tepeyi aşar), yastık, ışık, mikrofon kolu + süngeri
  c.limb(SET, [
    [...U(-5.4, -3), 1.5],
    [...U(-5, -7), 1.45],
    [...U(-2.6, -10.6), 1.45],
    [...U(1.2, -12), 1.35],
    [...U(3.6, -11.8), 0.9],
  ]);
  c.ball(SET, ...U(-5.6, 1.4), 5, 6.2);
  c.ball(SET, ...U(-6.4, 1.2), 3, 4, { edge: 'all' });
  c.box(o.rec ? LIVE : '#2f8f55', Math.round(hx - 7), Math.round(hy), 2, 2);
  if (o.rec) c.px(LIVE_HI, Math.round(hx - 7), Math.round(hy));
  c.limb(SET, [
    [...U(-4, 7), 1.05],
    [...U(-1.5, 11), 1.05],
    [...U(4, 13), 1.05],
    [...U(9.5, 12.2), 1.05],
  ]);
  c.ball(SET, ...U(12, 10.2), 3, 2.9);
  c.px('#8b94b2', ...R(11, 9)).px('#8b94b2', ...R(13, 10));
}

/** kutu tonları (yüz yok: jenerik kafa + omuz) */
const TILE = [
  ['#2b6288', '#6fb4d4', '#dff2fa'],
  ['#6a4c98', '#b48fdc', '#f0e2ff'],
  ['#357552', '#7cc792', '#e0f8e4'],
  ['#96602f', '#e2a560', '#ffe8c8'],
];
/** 2×2 katılımcı ızgarası, kutular `w`×`h`; konuşan kutunun kenarı yeşil. */
function grid(c: Cel, x: number, y: number, w: number, h: number, speak: number) {
  TILE.forEach(([bg, fg, hd], i) => {
    const tx = x + (i % 2) * (w + 1),
      ty = y + (i >> 1) * (h + 1),
      m = tx + (w >> 1) - 1;
    c.box(bg, tx, ty, w, h);
    c.box(hd, m, ty + 1, 2, 2).box(fg, m - 1, ty + 3, 4, 1);
    if (h > 4) c.box(fg, m - 2, ty + 4, 6, h - 4);
    if (i === speak)
      c.line(LIVE, [
        [tx, ty],
        [tx + w - 1, ty],
        [tx + w - 1, ty + h - 1],
        [tx, ty + h - 1],
        [tx, ty],
      ]);
  });
}

/** Üstü çizili mikrofon (jenerik "sessiz" simgesi), 9×9. */
const MIC_OFF = [
  '..www..ss',
  '..www.ss.',
  '..wwwss..',
  'w.wwss.w.',
  'w.wssw.w.',
  '.wssw.w..',
  '.sswww...',
  'ss..w....',
  '..wwwww..',
];
/** Kırmızı susturma düğmesi: yarıçap `r`, içinde simge. */
function muteDisc(c: Cel, x: number, y: number, r: number) {
  c.ball(RED, x, y, r, r);
  c.stamp(Math.round(x - 4.5), Math.round(y - 4.5), MIC_OFF, { w: '#ffffff', s: '#3a0612' });
}

/** Dışa dönük dizüstü: 19×13 kapak + klavye tabanı. */
function laptop(c: Cel, x: number, y: number, o: Pose) {
  x = Math.round(x);
  y = Math.round(y);
  c.fill(
    METAL,
    [x, y, x + 18, y + 12],
    (a, b) => {
      const cx = a < x + 1 || a > x + 18,
        cy = b < y + 1 || b > y + 12.9;
      return a > x && a < x + 19 && b > y && b < y + 13 && !(cx && cy && b < y + 2)
        ? b < y + 1 || a < x + 1
          ? 4
          : 2
        : 0;
    },
    { cast: [-1, 2] },
  );
  c.box('#0c0e18', x + 1, y + 1, 17, 11);
  if (o.screen === 'mute') {
    c.box('#3a0a18', x + 1, y + 1, 17, 11);
    c.stamp(x + 5, y + 2, MIC_OFF, { w: '#ffffff', s: REC_ON });
  } else grid(c, x + 1, y + 1, 8, 5, o.speak ?? 1);
  // taban: menteşe, klavye, ön kenar
  c.poly(
    METAL,
    [
      [x - 0.5, y + 13],
      [x + 19.5, y + 13],
      [x + 21, y + 16],
      [x - 2, y + 16],
    ],
    (_, b) => (b < y + 14 ? 2 : b < y + 15 ? 3 : 4),
    { edge: 'none' },
  );
  for (let a = 0; a < 18; a += 2) c.px('#4b526b', x + a + 1, y + 14);
}

/** Dizüstünü alttan tutan parmaklar + kenardaki başparmak. */
function grip(c: Cel, x: number, y: number) {
  c.limb(SKIN, [
    [x + 7, y + 17, 2.4],
    [x + 11, y + 17, 2.4],
  ]);
  c.px('#96493f', x + 7, y + 18)
    .px('#96493f', x + 9, y + 18)
    .px('#96493f', x + 11, y + 18);
  // başparmak tabanın üstünde
  c.box('#e79d76', x + 6, y + 14, 2, 2)
    .px('#f8c397', x + 6, y + 14)
    .px('#96493f', x + 8, y + 15);
}

/** Takvim kartı (davet), ortası (x, y), genişlik `w`: kırmızı başlık, halkalar, işaretli öğle kutusu. */
function card(c: Cel, x: number, y: number, w: number, h: number, back = false) {
  const x0 = Math.round(x - w / 2),
    y0 = Math.round(y - h / 2);
  c.rect(PAPER, x0, y0, w, h, (a, b) => (b > y0 + h - 1 ? 2 : a > x0 + w - 1 ? 2 : a < x0 + 1 ? 5 : 4));
  if (back) {
    // arka yüz: zarf kapağı
    if (w > 5)
      c.line('#9d9db0', [
        [x0 + 1, y0 + 1],
        [x0 + (w >> 1), y0 + (h >> 1)],
        [x0 + w - 2, y0 + 1],
      ]);
    return;
  }
  c.rect(RED, x0, y0, w, 4, (a, b) => (b < y0 + 1 ? 4 : a > x0 + w - 1 || b > y0 + 3 ? 2 : 3), {
    edge: 'none',
  });
  if (w < 5) return;
  for (const a of w > 8 ? [x0 + 2, x0 + w - 3] : [x0 + 1, x0 + w - 2])
    c.px('#ffffff', a, y0 + 1)
      .px(INK, a, y0)
      .px(INK, a, y0 - 1);
  for (let b = y0 + 5; b < y0 + h - 1; b += 2)
    for (let a = x0 + 1; a < x0 + w - 1; a += 2) c.px('#9d9db0', a, b);
  // işaretli kutu: öğle arası
  if (w > 8) c.box(REC_ON, x0 + w - 6, y0 + h - 5, 3, 3).px('#ffffff', x0 + w - 5, y0 + h - 4);
  else c.box(REC_ON, x0 + w - 4, y0 + h - 5, 2, 3);
}

/** Mikrofondan çıkan ses yayları: 2 px kalın, arası açık (eski tek pikselli yaylar karalama gibi okunuyordu). */
function waves(c: Cel, x: number, y: number, n: number, off = 0) {
  for (let k = 0; k < n; k++) {
    const r = 5 + off + k * 5;
    c.fill(
      tones(WAVE, WAVE, WAVE, WAVE, WAVE_HI, WAVE_HI),
      [x, y - r - 2, x + r + 2, y],
      (a, b) => {
        const d = Math.hypot(a - x, b - y),
          t = Math.atan2(b - y, a - x);
        return d >= r && d < r + 2 && t > -1.2 && t < -0.25 ? (d < r + 1 ? 4 : 3) : 0;
      },
      { edge: 'none' },
    );
  }
}

// ---------- kompozisyon ----------
function draw(o: Pose): Cel {
  const c = new Cel(MUTE_SIZE, MUTE_SIZE),
    X = o.x ?? 0,
    Y = (o.y ?? 0) + RISE,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0;
  const T = (x: number, y: number): Pt => {
    const k = Math.max(0, (52 - y) / 20);
    return [x + X + ln * k, y + Y + sq * k];
  };
  const [nf, ff] = o.feet,
    mid = (nf[0] + ff[0]) / 2 + 1,
    half = Math.max(17, Math.abs(ff[0] - nf[0]) / 2 + 10);
  c.ball(SHADOW, mid, 60.4, half, (o.y ?? 0) > 2 ? 3.3 : 2.5);
  o.under?.(c);
  const sn = T(22.5, 36),
    sf = T(49, 36.5),
    hd = o.head ?? [0, 0],
    // baş tam piksele oturur: kare kare biçim değiştirmez (titreme yok)
    H: Pt = [Math.round(38 + X + ln * 1.25 + hd[0]), Math.round(19 + Y + sq * 1.15 + hd[1])];
  const farHa = arm(c, sf, o.far, true);
  leg(c, PANTS_FAR, [42.5 + X, 50 + Y], ff);
  leg(c, PANTS, [29 + X, 50 + Y], nf);
  torso(c, o, T);
  let nearHa: Pt = add(sn, o.near.ha);
  if (o.nearBack) arm(c, sn, o.near);
  headOf(c, H[0], H[1], o);
  if (o.lap) {
    laptop(c, o.lap[0], o.lap[1], o);
    grip(c, Math.round(o.lap[0]), Math.round(o.lap[1]));
  }
  if (!o.nearBack) nearHa = arm(c, sn, o.near);
  o.after?.(c, { near: nearHa, far: farHa, head: H });
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş iskeleti: `f`/8 döngü. Ağırlık basan ayağa kayar; gövde inişte ezilir, baş/göbek/kravat/dizüstü geriden gelir. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    // iniş f=1,5; çıkış f=3,7
    bob = (k: number) => [0, 1, 0, -1][(k + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  const near: Pt = [28.5 + 4.2 * co, co < 0.95 && sw < -0.1 ? Math.round(-3.2 * sw) : 0],
    far: Pt = [43.5 - 4.2 * co, sw > 0.1 ? Math.round(3.2 * sw) : 0];
  return {
    x: Math.round(-1.4 * sw),
    y: b,
    sq: b > 0 ? 1 : b < 0 ? -0.6 : 0,
    lean: 1,
    belly: lag * 0.9,
    feet: [near, far],
    head: [sw * 0.6, lag * 0.7 - b * 0.4],
    tie: [-2.2 * Math.sin(ph * 2 - 1.1) * 0.7 - sw, -lag * 0.8],
    near: { el: [-4.4 - 1.4 * co, 7], ha: [-3 - 4.6 * co, 16.5 - Math.abs(co)] },
    far: { el: [5, 8], ha: [11, 10 + lag * 0.6], hand: 'none' },
    lap: [49 - Math.round(sw), 28 + b + (lag > 0 ? 1 : 0)],
    speak: 1,
    rec: f < 4,
    eyes: 'half',
    brow: 1,
    mouth: (['open', 'small', 'open', 'shut'] as const)[f % 4],
  };
}
const walkF = (f: number) => draw(stride(f));

/** Konuşarak yürüyüş: aynı adım, yakın el havada keser, ağız durmaz, mikrofondan ses yayları. */
function talk(f: number): Cel {
  const s = stride(f),
    up = [0, -3, -5, -3, 0, 2, 3, 2][f];
  return draw({
    ...s,
    near: { el: [-6, 5], ha: [-11 + (f % 4 > 1 ? 1 : 0), -3 + up], hand: 'open' },
    eyes: f % 8 === 5 ? 'half' : 'wide',
    brow: f % 4 < 2 ? 1 : -1,
    mouth: (['wide', 'open', 'wide', 'small', 'wide', 'open', 'wide', 'open'] as const)[f],
    speak: (f >> 1) % 4,
    after: (c, at) => waves(c, at.head[0] + 14, at.head[1] + 5, 1 + (f % 2), f % 2 ? 0 : 2),
  });
}

/** Davet: kartı cebinden çeker, başının arkasına gerer, bekler, fırlatır, eli önde kalır, toparlanır. */
function davet(f: number): Cel {
  const base: Pose = {
    feet: [
      [27, 0],
      [45, 0],
    ],
    near: { el: [0, 0], ha: [0, 0] },
    far: { el: [5, 8], ha: [10, 13], hand: 'none' },
    lap: [48, 32],
    rec: f % 2 === 0,
    speak: f % 4,
  };
  const held = (w: number, dx: number, dy: number) => (c: Cel, at: { near: Pt }) => {
    card(c, at.near[0] + dx, at.near[1] + dy, w, w);
    // kartı tutan parmaklar öne biner
    c.limb(SKIN, [
      [at.near[0] - 1.5, at.near[1] - 0.5, 1.5],
      [at.near[0] + 2.5, at.near[1] - 0.5, 1.5],
    ]);
  };
  const P: Partial<Pose>[] = [
    // 0 kart cepten çıkar
    {
      y: 1,
      sq: 1,
      lean: 1,
      brow: -1,
      mouth: 'grin',
      near: { el: [-6, 7], ha: [-5, -2] },
      after: held(11, -2, -6),
    },
    // 1 geriye açılır
    {
      x: -1,
      y: 2,
      sq: 1.6,
      lean: -1,
      belly: 1,
      tie: [2, 0],
      eyes: 'wide',
      brow: -1,
      mouth: 'open',
      near: { el: [-9, 0], ha: [-11, -10] },
      nearBack: true,
      after: held(13, -1, -6),
    },
    // 2–3 gerili bekleyiş: gövde arkada, ön ayak havada, kart en yüksekte
    {
      x: -1,
      sq: -0.4,
      lean: -3,
      head: [1, 1],
      belly: -1,
      tie: [4, -1],
      feet: [
        [26, 0],
        [47, 3],
      ],
      eyes: 'wide',
      brow: 1,
      mouth: 'wide',
      near: { el: [-6, -8], ha: [-7, -18] },
      nearBack: true,
      lap: [49, 30],
      after: held(13, -1, -5),
    },
    {
      x: -2,
      y: 1,
      sq: -0.4,
      lean: -3.6,
      head: [1, 1],
      belly: -1,
      tie: [5, -2],
      feet: [
        [26, 0],
        [48, 4],
      ],
      eyes: 'wide',
      brow: 1,
      mouth: 'wide',
      near: { el: [-6, -8], ha: [-6, -18] },
      nearBack: true,
      lap: [49, 29],
      after: held(13, -1, -5),
    },
    // 4 fırlatma: kol başın üstünden öne, kart elden çıkarken kırmızı iz
    {
      x: 1,
      y: 1,
      sq: 1,
      lean: 3,
      belly: -1,
      tie: [-5, -2],
      feet: [
        [24, 1],
        [50, 0],
      ],
      eyes: 'wide',
      brow: 1,
      mouth: 'wide',
      near: { el: [16, 4], ha: [31, -4], hand: 'open' },
      far: { el: [4, 9], ha: [2, 16], hand: 'none' },
      lap: [46, 37],
      under: throwArc,
      after: (c) => card(c, 63, 14, 13, 13),
    },
    // 5 vuruş: tüm ağırlık önde, parmak hedefte
    {
      x: 2,
      y: 3,
      sq: 2.4,
      lean: 5,
      belly: 1,
      tie: [-4, -3],
      feet: [
        [22, 2],
        [51, 0],
      ],
      eyes: 'squint',
      brow: 1,
      mouth: 'grin',
      near: { el: [13, 2], ha: [28, 0], hand: 'point' },
      far: { el: [2, 9], ha: [0, 15], hand: 'none' },
      lap: [46, 38],
    },
    // 6 toparlanma
    {
      x: 1,
      y: 1,
      sq: 1,
      lean: 2,
      belly: 1,
      tie: [2, 0],
      feet: [
        [26, 0],
        [47, 0],
      ],
      brow: -1,
      mouth: 'grin',
      near: { el: [0, 8], ha: [9, 10], hand: 'open' },
      lap: [49, 32],
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Fırlatılan kartın izi: arkadan başın üstünden öne, kalınlaşan kırmızı yay (gövdenin arkasında). */
function throwArc(c: Cel) {
  c.light((x, y) => {
    const d = Math.hypot((x - 34) / 1.04, y - 34),
      k = (Math.atan2(y - 34, x - 34) + 2.85) / 2.1; // 0 (arkada, ince) → 1 (önde, kalın)
    if (k < 0 || k > 1) return null;
    const e = (d - 28.6) / (0.6 + 3 * k);
    return Math.abs(e) > 1 ? null : e > 0.5 ? '#ffc2b8' : e > -0.3 ? '#ff5d6c' : '#c02a42';
  });
}

/** Ekran paylaşımı: dizüstünü göğse çeker, çöker, iki eliyle başının üstüne kaldırır; ekran dolar, patlar, iner. */
function paylas(f: number): Cel {
  const base: Pose = {
    feet: [
      [24, 0],
      [48, 0],
    ],
    near: { el: [-5, 7], ha: [6, 10], hand: 'fist' },
    far: { el: [5, 8], ha: [-2, 10], hand: 'none' },
    rec: f % 2 === 0,
    speak: f % 4,
    brow: 1,
  };
  /** kollar yukarıda, baş omuzların arasında; dizüstünün üst kenarı `top`, ekranı `lv` (0 ızgara, 1–3 dolar, 4 sönüş, 5 patlama) */
  const over = (top: number, lv: number, head: number): Partial<Pose> => ({
    nearBack: true,
    head: [-1.5, head],
    near: { el: [-8.5, -6], ha: [-2, top + 17 - 36], hand: 'none' },
    far: { el: [8.5, -6], ha: [2, top + 17 - 36], hand: 'none' },
    under: lv >= 4 ? (c) => rays(c, 36, top + 8, lv === 5) : undefined,
    after: (c) => bigScreen(c, 36, top, lv),
  });
  const P: Partial<Pose>[] = [
    // 0 dizüstünü göğsüne çeker
    { y: 1, sq: 1, belly: 1, tie: [1, 0], mouth: 'grin', brow: -1, lap: [27, 31] },
    // 1 çöker, güç toplar
    {
      y: 4,
      sq: 3.2,
      belly: 1,
      tie: [-1, 0],
      feet: [
        [22, 0],
        [50, 0],
      ],
      eyes: 'squint',
      mouth: 'shut',
      lap: [27, 36],
    },
    // 2 fırlar: dizüstü başın üstünde
    {
      y: 1,
      sq: 0,
      belly: -1.6,
      tie: [1, -5],
      feet: [
        [25, 1],
        [47, 1],
      ],
      eyes: 'wide',
      brow: -1,
      mouth: 'wide',
      ...over(1, 0, 5),
    },
    // 3–5 tutar: ekran adım adım dolar, dizler titrer
    { y: 3, sq: 1, belly: 1, tie: [0, 1], eyes: 'wide', mouth: 'open', ...over(3, 1, 4.5) },
    { y: 3, sq: 1, belly: 0, tie: [1, 0], eyes: 'wide', mouth: 'wide', ...over(3, 2, 4.5) },
    {
      y: 4,
      sq: 1.4,
      belly: 1,
      tie: [-1, 0],
      feet: [
        [23, 0],
        [49, 0],
      ],
      eyes: 'squint',
      mouth: 'grin',
      ...over(4, 3, 4.2),
    },
    // 6–7 vuruş: ekran patlar, ışın demetleri
    {
      y: 1,
      sq: 0,
      belly: -1.5,
      tie: [2, -6],
      feet: [
        [23, 0],
        [49, 0],
      ],
      eyes: 'wide',
      mouth: 'wide',
      ...over(1, 5, 5),
    },
    {
      y: 2,
      sq: 0.6,
      belly: 1,
      tie: [-2, -2],
      feet: [
        [23, 0],
        [49, 0],
      ],
      eyes: 'wide',
      mouth: 'wide',
      ...over(2, 4, 4.8),
    },
    // 8 iner
    {
      y: 2,
      sq: 2,
      lean: 1,
      belly: 1.4,
      tie: [1, 1],
      brow: -1,
      mouth: 'small',
      near: { el: [-5, 7], ha: [0, 15] },
      far: { el: [6, 6], ha: [10, 9], hand: 'none' },
      lap: [47, 31],
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Ekrandan taşan ışın demetleri (figürün arkasında, çizgisiz): dışa açılan kamalar, içte beyaz, uçta kesik yeşil. */
function rays(c: Cel, x: number, y: number, full: boolean) {
  c.light((px, py) => {
    const dx = Math.abs(px - x),
      dy = py - y,
      d = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx);
    for (const [t, l] of [
      [-0.2, 1],
      [0.16, 0.86],
      [0.52, 1],
      [0.9, 0.8],
    ]) {
      const e = Math.abs(a - t) / (full ? 0.1 : 0.065),
        L = (full ? 36 : 31) * l;
      if (e >= 1 || d >= L) continue;
      // uçta kesik kesik söner (ışık, sert kapaklı çubuk gibi okunmasın)
      if (d > L * 0.78) return Math.floor(L - d) % 3 ? LIVE : null;
      return e < 0.5 ? '#ffffff' : d < L * 0.6 ? LIVE_HI : LIVE;
    }
    return null;
  });
}
/** Baş üstü dizüstü (29×15 kapak + taban), yatay orta `x`, üst kenar `y0`. */
function bigScreen(c: Cel, x: number, y0: number, lv: number) {
  const w = 29,
    h = 15,
    x0 = x - 14;
  c.rect(METAL, x0 - 1, y0 + h - 1, w + 2, 3, (_, b) => (b < y0 + h + 1 ? 4 : 2));
  c.fill(METAL, [x0, y0, x0 + w - 1, y0 + h - 1], (a, b) => {
    const corner = (a < x0 + 1 || a > x0 + w - 1) && b < y0 + 1;
    return a > x0 && a < x0 + w && b > y0 && b < y0 + h && !corner ? (b < y0 + 1 || a < x0 + 1 ? 5 : 3) : 0;
  });
  const sx = x0 + 1,
    sy = y0 + 1,
    sw = w - 2,
    sh = h - 2,
    frame = (col: string) =>
      c.line(col, [
        [sx, sy],
        [sx + sw - 1, sy],
        [sx + sw - 1, sy + sh - 1],
        [sx, sy + sh - 1],
        [sx, sy],
      ]);
  c.box('#0c0e18', sx, sy, sw, sh);
  if (lv === 5) {
    c.box('#ffffff', sx, sy, sw, sh);
    frame(LIVE_HI);
  } else {
    // paylaşılan pencere aşağıdan yukarı dolar; dolunca içinde jenerik çubuk grafik
    const full = lv >= 3 ? sh : Math.round((sh * lv) / 3);
    grid(c, sx, sy, 13, 6, lv === 0 ? 1 : -1);
    if (full) c.box('#1d6b43', sx, sy + sh - full, sw, full).box(LIVE, sx, sy + sh - full, sw, 1);
    if (lv >= 3) {
      [3, 5, 4, 7, 6, 9].forEach((v, i) =>
        c.box(i === 5 ? '#ffffff' : LIVE, sx + 3 + i * 4, sy + sh - 1 - v, 2, v),
      );
      frame(LIVE);
    }
  }
  // iki elin parmakları kapağın alt köşelerinde
  for (const [hx, k] of [
    [x0 + 1, 1],
    [x0 + w - 2, -1],
  ])
    c.limb(SKIN, [
      [hx, y0 + h + 0.5, 2.8],
      [hx + k, y0 + h - 2.5, 2],
    ]);
}

/** Sessize alma: parmak dudağa gider, bekletir (ekranda kırmızı simge), avucunda düğmeyi gerer, öne basar. */
function sessize(f: number): Cel {
  const base: Pose = {
    feet: [
      [27, 0],
      [45, 0],
    ],
    near: { el: [5, 7], ha: [21, -3], hand: 'lip' },
    far: { el: [5, 8], ha: [11, 10], hand: 'none' },
    lap: [50, 30],
    screen: 'mute',
    rec: f % 2 === 0,
    mouth: 'shh',
    eyes: 'squint',
    brow: 1,
  };
  const hit: Partial<Pose> = {
    x: 2,
    y: 3,
    lean: 5,
    sq: 2,
    belly: 1,
    feet: [
      [21, 2],
      [51, 0],
    ],
    near: { el: [12, 2], ha: [22, 3], hand: 'fist' },
    far: { el: [3, 8], ha: [3, 15] },
    lap: undefined,
    // kapalı dizüstü uzak koltuğunun altında
    under: (c) =>
      c.poly(
        METAL,
        [
          [52, 36],
          [61, 37],
          [63.5, 51],
          [54, 53],
        ],
        (x) => (x > 61 ? 4 : 2),
      ),
    mouth: 'grin',
  };
  const P: Partial<Pose>[] = [
    // 0 el kalkar
    {
      lean: 1,
      near: { el: [-4, 8], ha: [8, 4], hand: 'point' },
      screen: 'grid',
      speak: -1,
      mouth: 'shut',
      eyes: 'half',
    },
    // 1–3 "şşş": her karede biraz daha geriye yaslanır, göz kısık
    { x: 0, lean: 0, belly: 1, tie: [1, 0] },
    { x: -1, y: 1, lean: -1, sq: 0.8, belly: 0.6, tie: [1.5, 0] },
    { x: -1, y: 1, lean: -2, sq: 1.4, tie: [2, 0], head: [1, 0] },
    // 4 gerilir: kol geride, avuçta düğme
    {
      x: -1,
      y: 1,
      lean: -3,
      sq: 1,
      belly: -1,
      tie: [4, -1],
      feet: [
        [26, 0],
        [47, 3],
      ],
      near: { el: [-8, 3], ha: [-9, -9], hand: 'fist' },
      eyes: 'wide',
      mouth: 'shut',
      after: (c, at) => {
        muteDisc(c, at.near[0] + 0.5, at.near[1] - 6, 6.6);
        // düğmeyi alttan kavrayan parmaklar
        c.limb(SKIN, [
          [at.near[0] - 2.5, at.near[1], 1.7],
          [at.near[0] + 2.5, at.near[1], 1.7],
        ]);
      },
    },
    // 5–6 vuruş: kol sonuna kadar önde, büyük düğme, basış çizgileri
    { ...hit, tie: [-5, -3], eyes: 'wide', after: (c, at) => pressed(c, at, 8.5, true) },
    { ...hit, lean: 4, sq: 1.6, belly: 0, tie: [-3, -1], after: (c, at) => pressed(c, at, 7.5, false) },
    // 7 toparlanma
    {
      x: 1,
      y: 1,
      lean: 2,
      sq: 1,
      belly: 1,
      tie: [2, 0],
      near: { el: [0, 8], ha: [9, 10], hand: 'open' },
      eyes: 'half',
      brow: -1,
      mouth: 'grin',
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Yumruğun bastığı düğme; `burst`: önünde sıkışan hava yayı. */
function pressed(c: Cel, at: { near: Pt }, r: number, burst: boolean) {
  const x = at.near[0] + 6,
    y = at.near[1] - 2;
  if (burst)
    c.light((px, py) => {
      const d = Math.hypot(px - x, py - y),
        a = Math.abs(Math.atan2(py - y, px - x));
      return a < 1.05 && d > r + 2.4 && d < r + 4.3 - a * 0.8 ? (d < r + 3.4 ? '#ffffff' : '#ff7b81') : null;
    });
  muteDisc(c, x, y, r);
}

// ---------- maiyet ----------
/** Uçan toplantı daveti: 6 karelik dönüş (ön, 3/4, kenar, arka 3/4, kenar, 3/4), hafif iniş çıkış. */
function invite(f: number): Cel {
  const c = new Cel(20, 20),
    w = [13, 9, 3, 9, 3, 9][f],
    y = 10.5 + [0, 0, -1, -1, 0, 1][f];
  card(c, 10.5, y, w, 13, f === 3);
  return c;
}

/**
 * Saldırı zaman çizelgesi: `[başlangıç ms, kare]`. Uyarı süresi (`tele`) `data/boss-attacks.json` ile aynıdır (test);
 * `hit` karesi tam o anda gelir, sonrası toparlanma. Uyarı süresi değişirse çizelge de elle güncellenir (test kırmızı olur).
 */
export const MUTE_ATK: Record<string, { tele: number; end: number; hit: string; keys: [number, string][] }> =
  {
    davet: {
      tele: 900,
      end: 1260,
      hit: 'muteD_5',
      keys: [
        [0, 'muteD_0'],
        [140, 'muteD_1'],
        [280, 'muteD_2'],
        [430, 'muteD_3'],
        [550, 'muteD_2'],
        [650, 'muteD_3'],
        [770, 'muteD_4'],
        [900, 'muteD_5'],
        [1090, 'muteD_6'],
      ],
    },
    paylas: {
      tele: 1300,
      end: 1760,
      hit: 'muteP_6',
      keys: [
        [0, 'muteP_0'],
        [150, 'muteP_1'],
        [330, 'muteP_2'],
        [450, 'muteP_3'],
        [720, 'muteP_4'],
        [980, 'muteP_5'],
        [1300, 'muteP_6'],
        [1420, 'muteP_7'],
        [1580, 'muteP_8'],
      ],
    },
    sessize: {
      tele: 900,
      end: 1330,
      hit: 'muteS_5',
      keys: [
        [0, 'muteS_0'],
        [130, 'muteS_1'],
        [300, 'muteS_2'],
        [480, 'muteS_3'],
        [680, 'muteS_4'],
        [900, 'muteS_5'],
        [1020, 'muteS_6'],
        [1180, 'muteS_7'],
      ],
    },
  };

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface MutePose {
  id: string;
  at: number;
}
/**
 * Mute Bey'in o anki pozu (saf). `live`: uyarısı süren saldırılar (kimlik → geçen sn), `now`: oyun saati. Süren
 * poz uyarı + toparlanma boyunca kalır; toparlanırken yeni uyarı gelirse hemen ona geçer; aynı anda iki uyarı
 * varsa önce vuracak olan oynar, öteki kaldığı yerden (vuruş karesi yine anında). null → yürüyüş.
 */
export function mutePose(cur: MutePose | null, live: Record<string, number>, now: number): MutePose | null {
  const left = (id: string) => MUTE_ATK[id].tele / 1000 - live[id],
    ids = Object.keys(live).filter((id) => MUTE_ATK[id]);
  if (cur && live[cur.id] === undefined && !ids.length)
    return (now - cur.at) * 1000 < MUTE_ATK[cur.id].end ? cur : null;
  if (!ids.length) return null;
  const id = cur && live[cur.id] !== undefined ? cur.id : ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  return { id, at: now - live[id] };
}
/** Pozun karesi (saf). */
export function muteFrame(p: MutePose, now: number): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = MUTE_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  return f;
}

export const MUTE_ANIMS: Record<
  string,
  {
    n: number;
    fps: number;
    repeat: number;
    yoyo?: boolean;
    f: (i: number) => Cel;
    name: (i: number) => string;
  }
> = {
  mute: { n: 8, fps: 10, repeat: -1, f: walkF, name: (i) => `mute_${i}` },
  muteA: { n: 8, fps: 10, repeat: -1, f: talk, name: (i) => `muteA_${i}` },
  muteD: { n: 7, fps: 8, repeat: 0, f: davet, name: (i) => `muteD_${i}` },
  muteP: { n: 9, fps: 8, repeat: 0, f: paylas, name: (i) => `muteP_${i}` },
  muteS: { n: 8, fps: 8, repeat: 0, f: sessize, name: (i) => `muteS_${i}` },
  invite: { n: 6, fps: 12, repeat: -1, f: invite, name: (i) => `invite_${i}` },
};

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const MUTE_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.values(MUTE_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);

/** Boot: kareleri bir kez üretip `boss_mute` ve `bug_invite` dokularına diz, animasyonları kur (atlas `sp`'de varsa atla). */
export function buildMute(scene: Phaser.Scene) {
  const tex = scene.textures;
  const sheet = (key: string, anims: string[], cols: number) => {
    if (tex.exists(key)) return;
    const names = anims.flatMap((a) =>
      Array.from({ length: MUTE_ANIMS[a].n }, (_, i) => MUTE_ANIMS[a].name(i)),
    );
    if (tex.get('sp').has(names[0])) return;
    const cels = names.map((n) => MUTE_FRAMES[n]()),
      fw = cels[0].w,
      fh = cels[0].h,
      cv = document.createElement('canvas');
    // ızgara: tek satır 40 kare × 72 px eski telefonların doku sınırına yaklaşırdı
    cv.width = fw * Math.min(cols, names.length);
    cv.height = fh * Math.ceil(names.length / cols);
    const cx = cv.getContext('2d')!,
      img = cx.createImageData(cv.width, cv.height);
    cels.forEach((q, i) => {
      const d = q.pixels(),
        ox = (i % cols) * fw,
        oy = Math.floor(i / cols) * fh;
      for (let y = 0; y < fh; y++)
        img.data.set(d.subarray(y * fw * 4, (y + 1) * fw * 4), ((oy + y) * cv.width + ox) * 4);
    });
    cx.putImageData(img, 0, 0);
    const t = tex.addCanvas(key, cv)!;
    names.forEach((n, i) => {
      const f = t.add(n, 0, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh);
      if (!f || key !== 'boss_mute') return; // takvim kartı ortadan
      f.customPivot = true;
      [f.pivotX, f.pivotY] = MUTE_PIVOT;
    });
    for (const a of anims) {
      const d = MUTE_ANIMS[a];
      scene.anims.create({
        key: a,
        frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: d.name(i) })),
        frameRate: d.fps,
        repeat: d.repeat,
        yoyo: d.yoyo,
      });
    }
  };
  sheet('boss_mute', ['mute', 'muteA', 'muteD', 'muteP', 'muteS'], 8);
  sheet('bug_invite', ['invite'], 6);
}

/** Boss başına süren poz (Herkes Davetli kopyası olabilir). */
const POSES = new WeakMap<object, MutePose>();
/**
 * Sahadaki Mute Bey'in karesi: saldırırken saldırının kendi saatinden (`mutePose`), balonu açıkken konuşarak yürüyüş,
 * yoksa yürüyüş. Yalnız çizim: simülasyona, zamanlamaya ve RNG'ye dokunmaz.
 */
export function poseMute(
  e: { spr: Phaser.GameObjects.Sprite },
  live: Record<string, number>,
  now: number,
  talking: boolean,
) {
  const { spr } = e,
    pose = mutePose(POSES.get(e) ?? null, live, now);
  if (pose) {
    POSES.set(e, pose);
    const f = muteFrame(pose, now);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  POSES.delete(e);
  const want = talking ? 'muteA' : 'mute',
    a = spr.anims;
  if (a.isPlaying && a.currentAnim?.key === want) return;
  // iki yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i % MUTE_ANIMS[want].n });
}
