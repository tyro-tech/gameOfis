import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * İK v2 (iç id `can`; Cenk 2026-12-22: "diğer bosslarıda çiz"): nazik gülümsemeyle not kıran kurum görevlisi. Kimlik
 * eskisiyle aynı (atlas `can_*`, büst `ui/bossArt.ts`): kahverengi topuz, zincirli gözlük, mor takım, bej gömlek,
 * boyu kadar kırmızı kalem, performans formlu klasör. Mizah yalnız not, form ve prosedürden. Özgün tasarım.
 * Sağa bakan 3/4 önden; yakın (sol) el kalemi, uzak (sağ) el klasörü taşır.
 *
 * Kareler 72×72, ayak tabanı y=58 (Mute Bey v2 ile aynı: ortadan 22 px aşağıda), gölge elipsi içinde. Çizim
 * `art/cel.ts`; poz = iskelet (`Pose`), kareler `IK_ANIMS`:
 * - `ik_0..7` yürüyüş: kalem omuzda, topuz, zincir ve ceket eteği bir kare geriden gelir;
 * - `ikA_0..7` konuşarak yürüyüş: kalem metronom gibi sallanır;
 * - `ikN_*` not yelpazesi: kalemi geriye gerer (cam parlar), klasörün üstünden çeker, formlar uçar;
 * - `ikB_*` kırmızı bant: klasörü yere bırakır, kalemi iki elle başının üstüne kaldırır, formun ortasına indirir;
 * - `ikM_*` maiyet ve çağırma: formda iki onay kutusu işaretler, klasörü havaya kaldırıp ekibi çağırır.
 * Saldırı kareleri saldırının kendi saatiyle seçilir (`IK_ATK`, `ikFrame`): vuruş karesi uyarının bittiği anda gelir.
 * Kalem ucu her karede `ikTip` (not yelpazesinin nişan yıldızı buraya oturur; eskiden sabit `CAN_PEN`).
 */
const SUIT = tones('#180d2c', '#2b1a4c', '#43296f', '#5f4099', '#8463c4', '#b79aea');
const SUIT_FAR = tones('#130a24', '#22143d', '#352059', '#4b317b', '#6a4da5', '#8c70c8');
const LAPEL = tones('#12091f', '#1f1238', '#301c54', '#412771', '#5f4099', '#8463c4');
const SHIRT = tones('#6f5a5e', '#a08a84', '#c9b7a4', '#e9dcc4', '#f8f0de', '#fffdf4');
const PANTS = tones('#0b0916', '#151126', '#211a38', '#30274d', '#463a68', '#655688');
const PANTS_FAR = tones('#090712', '#100c1e', '#19132c', '#251d3d', '#352b52', '#4a3e6b');
const SHOE = tones('#14060c', '#2c0c18', '#4f1626', '#782436', '#a83e4c', '#e08a86');
const SKIN = tones('#6b3230', '#9c5346', '#c98062', '#eaab84', '#f8cfa6', '#ffeccd');
const HAIR = tones('#150a07', '#28150d', '#432617', '#643b22', '#8c5733', '#c08a55');
const PEN = tones('#4a0716', '#8a122c', '#bf2440', '#e83a54', '#ff7a80', '#ffd3c8');
const CAP = tones('#0c0a12', '#1c1826', '#2e2a3c', '#454056', '#6a647e', '#a49fb6');
const WOOD = tones('#2c180c', '#4e2e18', '#74481f', '#9a6a3a', '#c4935a', '#e8c48c');
const PAPER = tones('#7c7082', '#aaa0a6', '#d2c9c0', '#f1eadb', '#fbf7ec', '#ffffff');
const STEEL = tones('#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
const INK = '#15171c',
  RED = '#e83a54',
  RED_HI = '#ffc2b8',
  STAR = '#e6b422',
  SOLE = '#0b0709';

/** Kare boyu ve ayak tabanı (sprite ortası sabit: ayak = ORTA + 22). */
export const IK_SIZE = 72,
  IK_FOOT = 58;
/** kalemin boyu ve elin sapa uzaklığı (px): her karede aynı kalem */
const PEN_L = 37,
  PEN_G = 8;

type Eyes = 'calm' | 'wide' | 'down' | 'joy' | 'glint';
type Mouth = 'smile' | 'grin' | 'talk' | 'wide' | 'small' | 'tight';
interface Arm {
  /** omza göre dirsek ve el */
  el: Pt;
  ha: Pt;
  open?: boolean;
}
interface Board {
  x: number;
  y: number;
  /** kırmızı onay işareti sayısı */
  tick?: number;
  /** yerde yatık (y = üst kenar) */
  flat?: boolean;
  /** gövdenin arkasında (uzak kol geride) */
  behind?: boolean;
  /** elde değil (düşüyor) */
  free?: boolean;
}
interface Pose {
  /** gövdenin kayması (ağırlık aktarımı), öne eğim, çökme (+ ezilme, − uzama) */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  /** ceket eteğinin savrulması (yatay) */
  hem?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** kaş: 0 düz, 1 çatık, −1 kalkık */
  brow?: number;
  /** gözlük zincirinin savrulması */
  chain?: Pt;
  near: Arm;
  far: Arm;
  /** kalem: ucun yönü (derece; 0 sağ, −90 yukarı), elin sapa uzaklığı */
  pen: number;
  grip?: number;
  board?: Board;
  /** yakın kol + kalem başın arkasında */
  back?: boolean;
  /** uzak el de kalemi tutar (iki el) */
  both?: boolean;
  /** ışık/iz (figürün arkasında) ve en üstteki ekler */
  under?: (c: Cel) => unknown;
  after?: (c: Cel) => unknown;
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dirOf = (deg: number): Pt => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

// ---------- iskelet ----------
/** Gövde noktası → kare: ağırlık kayması + eğim + çökme (kalçada 0, omuzda tam). */
function rig(o: Pose) {
  const X = o.x ?? 0,
    Y = o.y ?? 0,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0;
  const T = (x: number, y: number): Pt => {
    const k = Math.max(0, (52 - y) / 19);
    return [x + X + ln * k, y + Y + sq * k];
  };
  const hd = o.head ?? [0, 0];
  return {
    T,
    X,
    Y,
    near: T(22, 36.6),
    far: T(48.4, 36.6),
    // baş tam piksele oturur (kareler arası biçim titremez)
    head: [Math.round(37 + X + ln * 1.3 + hd[0]), Math.round(22 + Y + sq * 1.2 + hd[1])] as Pt,
  };
}
/** Kalemin ucu (kare pikseli). */
function tipOf(o: Pose): Pt {
  const h = add(rig(o).near, o.near.ha),
    d = dirOf(o.pen),
    k = PEN_L - (o.grip ?? PEN_G);
  return [Math.round(h[0] + d[0] * k), Math.round(h[1] + d[1] * k)];
}

// ---------- parçalar ----------
function leg(c: Cel, ramp: typeof PANTS, hip: Pt, foot: Pt) {
  const [fx, lift] = foot,
    y = IK_FOOT - lift;
  const id = c.limb(ramp, [
    [hip[0], hip[1], 4.9],
    [(hip[0] + fx) / 2 + 0.6, (hip[1] + y - 4) / 2, 4],
    [fx, y - 4, 3.2],
  ]);
  // ütü çizgisi
  c.crease(id, 1, [
    [hip[0] + 1, hip[1] + 2],
    [fx + 0.5, y - 4],
  ]);
  c.fill(SHOE, [fx - 5, y - 4, fx + 8, y], (px, py) => {
    const nx = (px - fx - 1.3) / 5.6,
      ny = (py - y - 0.4) / 3.5;
    return nx * nx + ny * ny <= 1 && py < y + 1 ? toneOf(nx * 0.8, ny * 0.9 + 0.1) : 0;
  });
  c.line(SOLE, [
    [fx - 3, y],
    [fx + 5, y],
  ]);
  c.px('#e08a86', fx + 3, y - 2);
}

/** Ceket kolu (omuz → dirsek → bilek) ve gömlek manşeti; el ayrı çizilir (kalemin üstüne biner). */
function sleeve(c: Cel, s: Pt, a: Arm, far = false) {
  const el = add(s, a.el),
    ha = add(s, a.ha),
    k = far ? 0.88 : 1,
    L = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    at = (d: number) => mix(el, ha, Math.max(0, 1 - d / L));
  c.limb(SHIRT, [
    [...at(4), 3.3 * k],
    [...at(2), 3.2 * k],
  ]);
  const id = c.limb(
    far ? SUIT_FAR : SUIT,
    [
      [s[0], s[1], 5 * k],
      [el[0], el[1], 4.1 * k],
      [...at(4.4), 3.6 * k],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  // dirsek kıvrımı
  c.crease(id, -1, [add(el, [-2, -2]), add(el, [2, 0])]);
  c.crease(id, 1, [add(el, [-2, -3]), add(el, [1, -2])]);
}
/** El: avuç + kavrayan parmak boğumları; `open`: açık el. */
function hand(c: Cel, h: Pt, from: Pt, open = false) {
  if (open) {
    const d = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
      ux = (h[0] - from[0]) / d,
      uy = (h[1] - from[1]) / d;
    for (const [a, l] of [
      [-0.55, 4.8],
      [-0.12, 5.6],
      [0.32, 5.2],
      [1.3, 4],
    ]) {
      const x = ux * Math.cos(a) - uy * Math.sin(a),
        y = ux * Math.sin(a) + uy * Math.cos(a);
      c.limb(
        SKIN,
        [
          [h[0], h[1], 1.4],
          [h[0] + x * l, h[1] + y * l, 1.05],
        ],
        { edge: 'shade' },
      );
    }
    c.ball(SKIN, h[0], h[1], 2.9, 2.9, { edge: 'none' });
    return;
  }
  c.ball(SKIN, h[0], h[1], 3.2, 3);
  c.px('#9c5346', h[0] + 1, h[1] - 1)
    .px('#9c5346', h[0] + 1, h[1] + 1)
    .px('#9c5346', h[0] - 1, h[1] + 1);
}

/** Kırmızı kalem: koyu başlık, altın halka, dolgun kırmızı gövde, koyu koni, kırmızı uç. */
function pen(c: Cel, h: Pt, deg: number, grip: number) {
  const d = dirOf(deg),
    n: Pt = [d[1], -d[0]],
    at = (s: number, o = 0): Pt => [h[0] + d[0] * (s - grip) + n[0] * o, h[1] + d[1] * (s - grip) + n[1] * o],
    seg = (ramp: typeof PEN, a: number, b: number, r0: number, r1: number, first = false) =>
      c.limb(
        ramp,
        [
          [...at(a), r0],
          [...at(b), r1],
        ],
        first ? { cast: [1, 2] } : { edge: 'none' },
      );
  seg(PEN, 5, PEN_L - 10, 3, 3, true);
  seg(CAP, 1.6, 3.6, 2.5, 2.7);
  seg(PEN, PEN_L - 1.6, PEN_L - 1, 1, 0.9);
  seg(CAP, PEN_L - 8, PEN_L - 3.4, 2.7, 1.5);
  // gövdede ışık şeridi (sol üst yan) ve gölge yanı
  const lit = n[0] * -0.5 + n[1] * -0.65 > 0 ? 1 : -1;
  c.line('#ff7a80', [at(8, lit), at(PEN_L - 12, lit)]).line('#bf2440', [
    at(7, -lit * 2),
    at(PEN_L - 11, -lit * 2),
  ]);
  c.line('#ffd3c8', [at(10, lit), at(15, lit)]);
  // altın halkalar: gövdeye dik iki çizgi
  for (const s of [5.4, PEN_L - 9.6])
    for (const o of [-2, -1, 0, 1, 2]) {
      const p = at(s, o);
      c.px(o * lit > 0 ? '#ffe27a' : '#bd8a1e', p[0], p[1]);
    }
}

/** Ceket: omuz vatkası, bel, etek; bej gömlek V'si, yakalar, altın düğmeler. */
function torso(c: Cel, o: Pose, R: (x: number, y: number) => Pt) {
  // ceket boyu bacak görünecek kadar kısa: gövde haritası dikeyde 0,87
  const T = (x: number, y: number) => R(x, 31.8 + (y - 32.4) * 0.87),
    hm = o.hem ?? 0,
    at = (x: number, y: number): Pt => {
      const p = T(x, y);
      return y > 46 ? [p[0] + (hm * (y - 46)) / 6, p[1]] : p;
    };
  const A = T(34, 38.5),
    W = at(36, 49);
  const id = c.poly(
    SUIT,
    [
      at(27, 32.6),
      at(20.4, 34.4),
      at(18.6, 38),
      at(21.4, 42),
      at(23.6, 45.5),
      at(21, 52),
      at(28, 53.6),
      at(43, 53.8),
      at(51, 52),
      at(48.4, 45.5),
      at(50.6, 41),
      at(51.8, 37),
      at(49.6, 34),
      at(44, 32.4),
    ],
    (x, y) => {
      if (y > W[1] - 3) {
        const nx = (x - W[0]) / 16.6;
        return toneOf(Math.max(-0.98, Math.min(0.98, nx)), (y - W[1]) / 11 - 0.1);
      }
      const nx = (x - A[0]) / 18.6,
        ny = (y - A[1]) / 13,
        m = nx * nx + ny * ny,
        s = m > 0.96 ? 0.98 / Math.sqrt(m) : 1;
      return toneOf(nx * s, ny * s + 0.04);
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
  // bel kıvrımları (koyu + üstünde açık), etek dikişi, ön kapama
  cr(-1, [24, 45], [29, 46], [34, 45]);
  cr(1, [24, 44], [29, 45]);
  cr(-1, [48, 45], [45, 46.5]);
  cr(-1, [27, 47], [26, 52]);
  cr(1, [30, 48], [29.4, 52]);
  cr(-2, [41.4, 45], [42, 49], [43.4, 53]);
  cr(1, [42.6, 46], [43.2, 49], [44.6, 52]);
  // gömlek V'si
  const v = c.poly(SHIRT, [T(33, 31), T(46.4, 31), T(41.2, 45)], (x) => (x < T(42, 0)[0] ? 4 : 3), {
    edge: 'none',
  });
  c.crease(v, -1, [T(41.4, 35), T(41.4, 44)]);
  c.px('#a08a84', ...T(40.4, 39)).px('#a08a84', ...T(40.8, 42));
  // boyun
  c.poly(SKIN, [T(33.6, 29), T(43, 29), T(42.6, 33.4), T(40, 36), T(35, 33)], () => 2, { edge: 'none' });
  // gömlek yakası: iki uç
  c.poly(SHIRT, [T(32, 30.6), T(34.6, 30.6), T(39.6, 35.4), T(36.6, 38), T(32.4, 34)], () => 4, {
    cast: [1, 1],
  });
  c.poly(SHIRT, [T(43.6, 31), T(46.2, 31.6), T(45, 37), T(41.4, 35.6)], () => 3, { cast: [0, 1] });
  // ceket yakaları (çentikli): yakın geniş, uzak ince
  c.poly(
    LAPEL,
    [
      T(28.6, 31.8),
      T(32.4, 31),
      T(36, 37.6),
      T(41.6, 45.6),
      T(39.4, 46.6),
      T(31, 40.6),
      T(33, 38.6),
      T(29.4, 37),
    ],
    (x, y) => (x - T(30, 0)[0] < (y - T(0, 31)[1]) * 0.55 ? 4 : 3),
    { cast: [-1, 1] },
  );
  c.poly(
    LAPEL,
    [T(46.2, 31), T(48.6, 32.4), T(48.8, 37), T(46.6, 38), T(47.4, 39.6), T(42.2, 46), T(41.8, 44.6)],
    () => 2,
  );
  // altın düğmeler (2×2 + gölge)
  for (const [bx, by] of [
    [44.4, 46.6],
    [45, 50],
  ] as Pt[]) {
    const p = at(bx, by).map(Math.round) as Pt;
    c.box('#e6b422', p[0], p[1], 2, 2)
      .px('#fff6c8', p[0], p[1])
      .px('#8a5a12', p[0] + 1, p[1] + 1);
  }
  // yaka iğnesi
  c.px('#ffe27a', ...T(33, 36.4)).px('#bd8a1e', ...T(34, 36.4));
}

const LENS = {
  W: '#fffdf8',
  K: '#22122e',
  b: '#cdbcf2',
  c: '#d9946e',
  h: '#f8cfa6',
  k: '#4a2018',
  g: '#ffffff',
  v: '#b98cff',
};
/** yakın cam 6×5, uzak cam 3×5 */
const EYE: Record<Eyes, [string[], string[]]> = {
  calm: [
    ['cccccc', 'kkkkkk', 'WWWKKW', 'bWWKKb', 'cbbbbc'],
    ['ccc', 'kkk', 'WKK', 'bKK', 'cbc'],
  ],
  wide: [
    ['kkkkkk', 'WWWWWW', 'WWWKKW', 'WWWKKW', 'bWWWWb'],
    ['kkk', 'WWW', 'WKK', 'WKK', 'bWb'],
  ],
  down: [
    ['cccccc', 'cccccc', 'kkkkkk', 'bWWKKW', 'cbbKKc'],
    ['ccc', 'ccc', 'kkk', 'WKK', 'cKK'],
  ],
  joy: [
    ['hhhhhh', 'hhKKhh', 'hKKKKh', 'KKhhKK', 'hhhhhh'],
    ['hhh', 'hKK', 'KKK', 'Khh', 'hhh'],
  ],
  glint: [
    ['gggggv', 'ggggvb', 'gggvbg', 'ggvbgg', 'gvbggg'],
    ['ggv', 'gvb', 'vbg', 'bgg', 'ggg'],
  ],
};
const MOUTH: Record<Mouth, string[]> = {
  smile: ['d.....d', '.ddddd.', '..lll..'],
  grin: ['d......d', 'dwwwwwwd', '.dwwwwd.', '..llll..'],
  talk: ['.ddddd.', '.dwwwd.', '.drrrd.', '..lll..'],
  wide: ['ddddddd', 'dwwwwwd', 'drrrrrd', '.drprd.', '..lll..'],
  small: ['.......', '..ddd..', '..drd..', '...l...'],
  tight: ['.......', 'ddddddd', '..lll..'],
};

/** Baş: kafatası + ince çene, geriye taranmış saç, topuz, kulak + küpe, zincirli gözlük. */
function headOf(c: Cel, hx: number, hy: number, o: Pose) {
  const U = (u: number, v: number): Pt => [hx + u, hy + v],
    box: [number, number, number, number] = [hx - 13, hy - 13, hx + 13, hy + 14],
    [cx, cy] = o.chain ?? [0, 0];
  // topuz: başın arkasında, saçla aynı rampa; üstünde sarma çizgileri
  const bun = c.ball(HAIR, hx - 3.4, hy - 12.6, 6.4, 5.3);
  c.crease(bun, -1, [U(-8, -12), U(-5, -15), U(-1, -15), U(1, -12)]);
  c.crease(bun, 1, [U(-8, -14), U(-5, -17), U(-2, -17)]);
  c.crease(bun, -1, [U(-6, -10), U(-3, -12), U(0, -10)]);
  const skull = (x: number, y: number) => {
    const ax = (x - hx) / 9.9,
      ay = (y - hy + 0.6) / 10,
      bx = (x - hx - 1.6) / 7.9,
      bb = (y - hy - 5) / 7.7,
      q = ax * ax + ay * ay,
      r = bx * bx + bb * bb;
    if (q > 1 && r > 1) return 0;
    return q <= 1 && (r > 1 || y < hy + 3)
      ? toneOf(ax * 0.94, ay * 0.86)
      : toneOf(bx * 0.94, bb * 0.62 + 0.06);
  };
  const face = c.fill(SKIN, box, skull, { cast: [0, 2] });
  // saç: tepe + yan; alın çizgisi sağdan sola inen yumuşak dalga
  const hair = c.fill(
    HAIR,
    box,
    (x, y) => {
      const ax = (x - hx + 0.4) / (x > hx ? 9.7 : 10.6),
        ay = (y - hy + 0.8) / 10.8,
        u = x - hx,
        v = y - hy;
      if (ax * ax + ay * ay > 1) return 0;
      const line = u > 1 ? -6.4 + (u - 1) * 0.18 : -6.4 + (1 - u) * 0.95;
      return v < line || (u < -5.2 && v < 7.4) ? toneOf(ax * 0.95, ay * 0.9) : 0;
    },
    { edge: 'shade' },
  );
  // tarama telleri topuza doğru
  c.crease(hair, -1, [U(8, -7), U(3, -9), U(-2, -10)]);
  c.crease(hair, 1, [U(6, -8), U(2, -10), U(-1, -10.6)]);
  c.crease(hair, -1, [U(-1, -5), U(-4, -7), U(-5, -9)]);
  c.crease(hair, -1, [U(-6, 2), U(-7, -2), U(-6, -6)]);
  c.crease(hair, 1, [U(-8, 0), U(-8, -4)]);
  // kulak
  c.ball(SKIN, hx - 4.6, hy + 2, 2.3, 3, { edge: 'all' });
  c.px('#9c5346', hx - 5, hy + 2);

  // burun
  c.limb(
    SKIN,
    [
      [hx + 8.4, hy + 1.8, 1],
      [hx + 10, hy + 4.4, 1.7],
    ],
    { edge: 'shade' },
  );
  c.px('#ffeccd', hx + 9, hy + 3).px('#6b3230', hx + 9, hy + 6);
  // gözlük: ince koyu çerçeve, köşesi yuvarlak, sapı kulağa
  const [n, f] = EYE[o.eyes ?? 'calm'],
    y0 = hy - 3;
  c.box(INK, hx - 1, y0, 8, 1)
    .box(INK, hx - 1, y0 + 6, 8, 1)
    .box(INK, hx - 1, y0, 1, 7)
    .box(INK, hx + 6, y0, 1, 7)
    .stamp(hx, y0 + 1, n, LENS);
  c.box(INK, hx + 8, y0, 3, 1)
    .box(INK, hx + 8, y0 + 6, 3, 1)
    .box(INK, hx + 8, y0, 1, 7)
    .stamp(hx + 9, y0 + 1, f, LENS);
  c.px(INK, hx + 7, y0 + 2).line(INK, [U(-2, -2), U(-4, -1)]);
  // kaşlar
  const b = o.brow ?? 0;
  c.line('#432617', [U(0, -5 - b), U(5, -5 + b)]).px('#28150d', hx + 1, hy - 5 - b);
  // uzak kaş yalnız yüzün üstünde (dışına taşarsa şapka siperi gibi okunur)
  c.line('#432617', [U(8, -5 + (b > 0 ? 1 : b)), U(10, -5 + b)], face);
  // yanak (gülümseme) + ağız
  c.px('#c98062', hx, hy + 6).px('#c98062', hx - 1, hy + 7);
  c.stamp(hx + 1, hy + 7, MOUTH[o.mouth ?? 'smile'], {
    d: '#5e1226',
    l: '#c4485a',
    w: '#fffaf0',
    r: '#7a1a2c',
    p: '#d8606a',
  });
  // zincir: gözlük sapından çene kenarı boyunca yakaya sarkar, enseye döner
  const P: Pt[] = [U(-3, 0), [hx - 4 + cx * 0.3, hy + 6], [hx - 5.4 + cx, hy + 13.6 + cy], U(-10, 11)];
  let i = 0,
    last = '';
  for (let k = 0; k < 3; k++)
    for (let t = 0; t < 1; t += 0.06) {
      const q = mix(P[k], P[k + 1], t),
        key = `${Math.round(q[0])},${Math.round(q[1])}`;
      if (key === last) continue;
      last = key;
      c.px(i++ % 3 === 1 ? '#fff6c8' : '#e0a820', q[0], q[1]);
    }
}

/** Performans formu: 5 yıldızın 3'ü dolu, çan eğrisi, kırmızı çizili satır; `tick`: atılan onay işaretleri. */
function board(c: Cel, b: Board) {
  const x = Math.round(b.x),
    y = Math.round(b.y);
  if (b.flat) {
    // yerde yatık
    c.poly(
      WOOD,
      [
        [x, y],
        [x + 15, y],
        [x + 18, y + 5],
        [x - 2, y + 5],
      ],
      (_, v) => (v > y + 4 ? 2 : 4),
    );
    c.poly(
      PAPER,
      [
        [x + 1.6, y + 0.8],
        [x + 13.6, y + 0.8],
        [x + 15.6, y + 4],
        [x + 0.4, y + 4],
      ],
      () => 4,
      { edge: 'none' },
    );
    c.line('#aaa0a6', [
      [x + 3, y + 2],
      [x + 12, y + 2],
    ]).line(RED, [
      [x + 3, y + 3],
      [x + 9, y + 3],
    ]);
    return;
  }
  c.rect(WOOD, x, y, 15, 19, (a, v) => (a < x + 1 || v < y + 1 ? 5 : a > x + 14 || v > y + 18 ? 2 : 3), {
    cast: [-1, 2],
  });
  c.rect(PAPER, x + 1, y + 2, 13, 16, (a, v) => (v > y + 17 || a > x + 13 ? 3 : 4), { edge: 'none' });
  c.rect(STEEL, x + 5, y - 1, 5, 3, (_, v) => (v < y ? 5 : v < y + 1 ? 4 : 2));
  for (let k = 0; k < 5; k++) c.box(k < 3 ? STAR : '#d2c9c0', x + 2 + k * 2 + (k > 2 ? 1 : 0), y + 4, 1, 1);
  // çan eğrisi (mor), taban çizgisi
  c.stamp(x + 2, y + 6, ['....vv.....', '...v..v....', '..v....v...', 'vv......vvv'], { v: '#8463c4' });
  for (const [v, w] of [
    [12, 9],
    [15, 7],
  ])
    c.line('#aaa0a6', [
      [x + 4, y + v],
      [x + 3 + w, y + v],
    ]);
  const n = b.tick ?? 0;
  // onay işaretleri: satır başında kırmızı; yoksa üstü çizilmiş satır
  for (let i = 0; i < n; i++)
    c.line(RED, [
      [x + 1, y + 11 + i * 3],
      [x + 3, y + 13 + i * 3],
      [x + 7, y + 9 + i * 3],
    ]);
  if (!n)
    c.line(RED, [
      [x + 3, y + 13],
      [x + 12, y + 11],
    ]);
}
/** Klasörü alttan tutan parmaklar + öne binen başparmak. */
function grip(c: Cel, x: number, y: number) {
  c.limb(SKIN, [
    [x + 6, y + 19, 2.3],
    [x + 10, y + 19, 2.3],
  ]);
  c.px('#9c5346', x + 6, y + 20)
    .px('#9c5346', x + 8, y + 20)
    .px('#9c5346', x + 10, y + 20);
  c.box('#eaab84', x + 5, y + 16, 2, 2)
    .px('#f8cfa6', x + 5, y + 16)
    .px('#9c5346', x + 7, y + 17);
}

// ---------- kompozisyon ----------
function draw(o: Pose): Cel {
  const c = new Cel(IK_SIZE, IK_SIZE),
    { T, X, Y, near, far, head } = rig(o),
    [nf, ff] = o.feet,
    half = Math.max(16, Math.abs(ff[0] - nf[0]) / 2 + 10);
  c.ball(SHADOW, (nf[0] + ff[0]) / 2 + 1, 60.4, half, Y > 2 ? 3.3 : 2.5);
  o.under?.(c);
  const nh = add(near, o.near.ha),
    pg = o.grip ?? PEN_G,
    pd = dirOf(o.pen),
    // iki elle tutuşta uzak el sapın üstüne oturur
    fh: Pt = o.both ? [nh[0] - pd[0] * (pg - 4), nh[1] - pd[1] * (pg - 4)] : add(far, o.far.ha),
    farArm: Arm = { ...o.far, ha: [fh[0] - far[0], fh[1] - far[1]] };
  if (o.board?.behind) board(c, o.board);
  sleeve(c, far, farArm, true);
  if (o.far.open) hand(c, fh, add(far, o.far.el), true);
  leg(c, PANTS_FAR, [41 + X, 48 + Y], ff);
  leg(c, PANTS, [31 + X, 48 + Y], nf);
  torso(c, o, T);
  const arm = () => {
    sleeve(c, near, o.near);
    pen(c, nh, o.pen, pg);
    if (o.both) hand(c, fh, fh);
    hand(c, nh, nh);
  };
  if (o.back) arm();
  headOf(c, head[0], head[1], o);
  if (o.board && !o.board.behind) {
    board(c, o.board);
    if (!o.board.flat && !o.board.free) grip(c, Math.round(o.board.x), Math.round(o.board.y));
  }
  if (!o.back) arm();
  o.after?.(c);
  return c;
}

const TAU = Math.PI * 2;
/** Yürüyüş iskeleti (`f`/8): ölçülü, dik, topuklu adım; gövde inişte ezilir, zincir, etek ve kalem geriden gelir. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    bob = (k: number) => [0, 1, 0, -1][(k + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  return {
    x: Math.round(-1.2 * sw),
    y: b,
    sq: b > 0 ? 0.8 : b < 0 ? -0.6 : 0,
    lean: 0.6,
    hem: -1.3 * Math.sin(ph - 0.8),
    feet: [
      [31.5 + 6 * co, co < 0.95 && sw < -0.1 ? Math.round(-3.6 * sw) : 0],
      [39.5 - 6 * co, sw > 0.1 ? Math.round(3.6 * sw) : 0],
    ],
    head: [sw * 0.5, lag * 0.6 - b * 0.4],
    chain: [-1.6 * sw, lag * 0.8],
    near: { el: [-4.6, 8], ha: [5.4, 9 + lag * 0.7] },
    far: { el: [5, 7], ha: [9.6, 9 + lag * 0.6] },
    pen: -113 + lag * 1.6,
    grip: 7,
    back: true,
    board: { x: 50 - Math.round(sw), y: 27 + b + (lag > 0 ? 1 : 0) },
    eyes: 'calm',
    brow: 0,
    mouth: 'smile',
  };
}

/** Konuşarak yürüyüş: aynı adım; kalem omuzdan iner, metronom gibi sallanır, baş onunla onaylar. */
function talk(f: number): Pose {
  const s = stride(f),
    sway = [-107, -101, -90, -80, -76, -82, -92, -102][f];
  return {
    ...s,
    head: [s.head![0], s.head![1] + (f % 4 === 2 ? 1 : 0)],
    near: { el: [-6.4, 6], ha: [-6.4, -1 + (f % 4 === 2 ? 1 : 0)] },
    pen: sway,
    grip: 10,
    eyes: f === 5 ? 'joy' : f % 4 < 2 ? 'wide' : 'calm',
    brow: f % 4 < 2 ? -1 : 0,
    mouth: (['talk', 'wide', 'talk', 'smile', 'talk', 'grin', 'wide', 'small'] as const)[f],
  };
}

const STAND: Pose = {
  feet: [
    [28, 0],
    [43, 0],
  ],
  near: { el: [-4.6, 8], ha: [5.4, 9] },
  far: { el: [5, 7], ha: [9.6, 9] },
  pen: -113,
  board: { x: 50, y: 27 },
};
/** saldırı duruşu: ayrık ayaklar */
const wide = (a: number, b: number, la = 0, lb = 0): { feet: [Pt, Pt] } => ({
  feet: [
    [a, la],
    [b, lb],
  ],
});

/** Not yelpazesi: geriye gerer, bekler (cam parlar), klasörün üstünden çeker; formlar uçar. */
const NOTES: Pose[] = [
  // 0 kalem omuzdan kalkar
  {
    ...STAND,
    y: 1,
    sq: 1,
    lean: 1,
    near: { el: [-7, 4], ha: [-6, -3] },
    pen: -108,
    back: true,
    mouth: 'smile',
    brow: -1,
    board: { x: 51, y: 27 },
  },
  // 1–2 gerilir: gövde arkada, ön ayak havada, kalem en geride
  {
    ...STAND,
    ...wide(27, 45, 0, 2),
    x: -1,
    y: 1,
    lean: -2.4,
    hem: 1.5,
    chain: [1.6, 0],
    near: { el: [-6, -3], ha: [-6, -9] },
    pen: -107,
    grip: 10,
    back: true,
    eyes: 'calm',
    mouth: 'grin',
    brow: 1,
    board: { x: 51, y: 25 },
    far: { el: [6, 5], ha: [13, 6] },
  },
  {
    ...STAND,
    ...wide(27, 46, 0, 4),
    x: -2,
    y: 1,
    lean: -3.4,
    hem: 2,
    chain: [2.4, -0.6],
    near: { el: [-5, -3], ha: [-4, -9] },
    pen: -110,
    grip: 10,
    back: true,
    eyes: 'glint',
    mouth: 'grin',
    brow: 1,
    board: { x: 52, y: 24 },
    far: { el: [7, 4], ha: [15, 5] },
  },
  // 3 savurma ortası: kalem başın önünden geçer
  {
    ...STAND,
    ...wide(25, 49, 1, 0),
    x: 1,
    y: 1,
    lean: 2,
    hem: -2,
    chain: [-2, 0],
    near: { el: [9, 5], ha: [23, 2] },
    pen: -62,
    grip: 10,
    eyes: 'wide',
    mouth: 'wide',
    brow: 1,
    far: { el: [-2, 8], ha: [-6, 10] },
    board: { x: 9, y: 31, behind: true },
    under: (c) => sweep(c, 34, 38, 34, -165, -58, 1),
  },
  // 4–5 vuruş: tüm ağırlık önde, kalem aşağı çekilmiş, formlar havada
  {
    ...STAND,
    ...wide(22, 50, 2, 0),
    x: 1,
    y: 3,
    sq: 1.6,
    lean: 5,
    hem: -3,
    chain: [-3, -1],
    near: { el: [9, 5], ha: [17, 3] },
    pen: 32,
    eyes: 'wide',
    mouth: 'wide',
    brow: 1,
    far: { el: [-3, 8], ha: [-8, 9] },
    board: { x: 7, y: 33, behind: true },
    under: (c) => sweep(c, 40, 34, 30, -118, 30, 1.25),
    after: (c) => {
      sheet(c, 53, 4, 0);
      sheet(c, 63, 15, 1);
      sheet(c, 64, 31, 0);
    },
  },
  {
    ...STAND,
    ...wide(23, 50, 1, 0),
    x: 1,
    y: 3,
    sq: 2,
    lean: 5,
    hem: 1,
    chain: [1, 1],
    near: { el: [9, 6], ha: [16, 5] },
    pen: 40,
    eyes: 'calm',
    mouth: 'grin',
    brow: 0,
    far: { el: [-3, 8], ha: [-8, 9] },
    board: { x: 8, y: 34, behind: true },
    under: (c) => sweep(c, 40, 35, 30, -30, 36, 0.7),
  },
  // 6 toparlanma: gülümser, kalem dikilir
  {
    ...STAND,
    y: 1,
    sq: 0.8,
    lean: 1,
    near: { el: [-4, 8], ha: [2, 4] },
    pen: -98,
    back: true,
    eyes: 'joy',
    mouth: 'smile',
    brow: -1,
    chain: [-1, 0],
  },
];
/** Kalem izi: figürün arkasında, uçta kalın kırmızı yay (açı derece, `k` kalınlık). */
function sweep(c: Cel, x: number, y: number, r: number, a0: number, a1: number, k: number) {
  c.light((px, py) => {
    const d = Math.hypot(px - x, py - y),
      t = ((Math.atan2(py - y, px - x) * 180) / Math.PI - a0) / (a1 - a0);
    if (t < 0 || t > 1) return null;
    const e = (d - r + 2 * t * k) / (0.5 + 3.4 * t * k);
    return Math.abs(e) > 1 ? null : e > 0.45 ? RED_HI : e > -0.35 ? '#ff5d6c' : '#bf2440';
  });
}
/** Uçan değerlendirme kâğıdı (7×8): iki satır + kırmızı işaret. */
function sheet(c: Cel, x: number, y: number, v: number) {
  const s = v ? 1 : 0;
  c.poly(
    PAPER,
    [
      [x + s, y],
      [x + 6 + s, y + 1 - s],
      [x + 6 - s, y + 8],
      [x - s, y + 7 + s],
    ],
    (a) => (a > x + 5 ? 3 : 4),
  );
  c.line('#aaa0a6', [
    [x + 1, y + 2],
    [x + 4, y + 2],
  ]).line(RED, [
    [x + 1, y + 5],
    [x + 2, y + 6],
    [x + 4, y + 4],
  ]);
}

/** Kırmızı bant: klasörü yere bırakır, kalemi iki elle başının üstüne kaldırır, formun ortasına indirir. */
const over = (y: number, pen: number, o: Partial<Pose>): Pose => ({
  ...STAND,
  ...wide(25, 47),
  y,
  sq: 0.6,
  head: [0, 1],
  near: { el: [-6.5, -8], ha: [7, -30.6 - (y - 2)] },
  far: { el: [6.5, -8], ha: [0, 0] },
  pen,
  grip: 18,
  back: true,
  both: true,
  brow: 1,
  board: { x: 50, y: 55, flat: true },
  ...o,
});
const slam = (o: Partial<Pose>): Pose => ({
  ...STAND,
  ...wide(20, 45, 1, 0),
  x: -2,
  y: 4,
  sq: 3,
  lean: 5,
  near: { el: [5, 7], ha: [16, 3.4] },
  far: { el: [1, 7], ha: [0, 0] },
  pen: 34,
  grip: 13,
  both: true,
  brow: 1,
  board: { x: 51, y: 55, flat: true },
  ...o,
});
const BAND: Pose[] = [
  // 0 klasör elden bırakılır
  {
    ...STAND,
    y: 0,
    lean: 0,
    near: { el: [-4, 8], ha: [4, 7] },
    far: { el: [6, 3], ha: [12, -1], open: true },
    pen: -104,
    back: true,
    eyes: 'down',
    mouth: 'small',
    brow: -1,
    board: { x: 52, y: 38, free: true },
  },
  // 1 çöker, kalemi iki elle kavrar
  {
    ...STAND,
    ...wide(24, 47),
    y: 3,
    sq: 3,
    lean: 1,
    hem: 1,
    near: { el: [-4, 7], ha: [6, 9] },
    far: { el: [3, 7], ha: [-4, 8] },
    pen: 186,
    grip: 20,
    both: true,
    eyes: 'calm',
    mouth: 'tight',
    brow: 1,
    board: { x: 50, y: 55, flat: true },
  },
  // 2 kaldırır; 3–5 tutar: her basamakta biraz daha gerilir, sonda cam parlar
  over(2, 188, { sq: -0.4, eyes: 'wide', mouth: 'wide', brow: -1, chain: [0, -2], hem: 1 }),
  over(3, 185, { eyes: 'calm', mouth: 'smile', chain: [0.6, 1] }),
  over(3, 180, { x: -1, eyes: 'calm', mouth: 'grin', chain: [-0.6, 0.6], hem: 1 }),
  over(4, 174, { x: -1, eyes: 'glint', mouth: 'grin', chain: [0.6, 1], hem: -1 }),
  // 6 iniş başlar: kalem önde yukarıda
  {
    ...STAND,
    ...wide(22, 47, 2, 0),
    y: 1,
    sq: 0,
    lean: 3,
    hem: -2,
    chain: [-2, 0],
    near: { el: [10, 5], ha: [24, -4] },
    far: { el: [4, 4], ha: [2, -2] },
    pen: -58,
    grip: 14,
    both: true,
    eyes: 'wide',
    mouth: 'wide',
    brow: 1,
    board: { x: 51, y: 55, flat: true },
    under: (c) => sweep(c, 34, 38, 34, -170, -55, 1),
  },
  // 7–8 vuruş: uç formda, dikey kırmızı şerit + mürekkep
  slam({ eyes: 'wide', mouth: 'wide', chain: [-3, -2], hem: -3, under: (c) => strike(c, 2) }),
  slam({ sq: 3.4, eyes: 'calm', mouth: 'grin', chain: [1, 1], hem: 1, under: (c) => strike(c, 1) }),
  // 9 doğrulur, klasör yine elde
  {
    ...STAND,
    y: 2,
    sq: 2,
    lean: 2,
    hem: 1,
    near: { el: [-4, 8], ha: [3, 6] },
    pen: -96,
    back: true,
    eyes: 'joy',
    mouth: 'smile',
    brow: -1,
    board: { x: 50, y: 29 },
    far: { el: [5, 7], ha: [7, 7.6] },
  },
];
/** Vuruş: ucun değdiği yerden yukarı çekilen kırmızı fırça darbesi (bandın kendisi) ve sıçrayan mürekkep. */
const DROPS: [number, number, number][] = [
  [-8, -3, 1.7],
  [-6, -9, 1.2],
  [7, -5, 1.6],
  [8, -11, 1],
  [-11, -7, 0.9],
];
function strike(c: Cel, k: number) {
  const x = 62.5,
    y = 57;
  c.light((px, py) => {
    const u = (y - py) / 55,
      row = Math.floor(py),
      h = (k > 1 ? 4.6 : 2.4) * (1 - 0.5 * u),
      e = (px - x - Math.sin(py / 7) * 0.5) / h;
    if (u > 0 && u < 1 && Math.abs(e) < 1) {
      // fırça ucu yukarıda telleşir
      const dry = (u - (k > 1 ? 0.55 : 0.3)) * 2.2;
      if (
        dry > 0 &&
        ((row * 7 + Math.floor(px) * 3) % 10) / 10 < dry &&
        Math.floor(px) % 2 === (row >> 3) % 2
      )
        return null;
      return Math.abs(e + 0.15) < 0.3 && u < 0.75 && k > 1 ? RED_HI : e > 0.45 ? '#bf2440' : '#ff5d6c';
    }
    for (const [dx, dy, r] of DROPS)
      if (
        Math.hypot(px - x - dx * (k > 1 ? 1 : 1.15), py - y - dy * (k > 1 ? 1 : 0.7)) <
        r * (k > 1 ? 1.2 : 0.9)
      )
        return RED;
    return null;
  });
}

/** Maiyet / çağırma: formda iki kutu işaretler, klasörü havaya kaldırır, kalemi yere diker, ekibi çağırır. */
const write = (tick: number, dy: number, o: Partial<Pose>): Pose => ({
  ...STAND,
  y: 1,
  sq: 1,
  lean: 1,
  near: { el: [0, 9], ha: [16, 5 + dy] },
  pen: -24,
  grip: 22,
  far: { el: [4, 7], ha: [8, 6] },
  eyes: 'down',
  mouth: 'small',
  brow: 0,
  board: { x: 51, y: 24, tick },
  head: [-1, 0],
  ...o,
});
const call = (o: Partial<Pose>): Pose => ({
  ...STAND,
  ...wide(25, 46),
  y: 0,
  sq: -0.8,
  near: { el: [-6, 6], ha: [-9, 3] },
  far: { el: [7, -3], ha: [7, -13.4] },
  pen: -90,
  grip: 18,
  back: true,
  eyes: 'wide',
  mouth: 'wide',
  brow: -1,
  head: [-2, 0],
  board: { x: 49, y: 4, tick: 2 },
  ...o,
});
const CALL: Pose[] = [
  write(0, 0, { eyes: 'calm', mouth: 'smile' }),
  write(1, 0, {}),
  write(2, 3, { y: 2, brow: 1 }),
  // 3 klasörü göğsüne çeker, çöker
  {
    ...STAND,
    ...wide(25, 46),
    y: 3,
    sq: 3,
    hem: 1,
    chain: [0, 1],
    near: { el: [-6, 7], ha: [-7, 4] },
    pen: -96,
    grip: 14,
    back: true,
    far: { el: [3, 8], ha: [4, 10] },
    eyes: 'joy',
    mouth: 'tight',
    board: { x: 45, y: 34, tick: 2 },
  },
  call({ chain: [0, -2], hem: 2, under: (c) => beams(c, 56.5, 13.5, 0) }),
  call({
    y: 1,
    sq: 0,
    chain: [0, 1],
    board: { x: 49, y: 5, tick: 2 },
    mouth: 'talk',
    under: (c) => beams(c, 56.5, 14.5, 2),
  }),
  {
    ...STAND,
    y: 1,
    sq: 1,
    lean: 1,
    near: { el: [-5, 8], ha: [-1, 5] },
    pen: -100,
    back: true,
    eyes: 'calm',
    mouth: 'smile',
    brow: -1,
    board: { x: 50, y: 28, tick: 2 },
  },
];
/** Kaldırılan klasörün iki yanında kısa vurgu çizgileri (çağrı); `off` dışa kayma. */
function beams(c: Cel, x: number, y: number, off: number) {
  c.light((px, py) => {
    const dx = px - x,
      dy = py - y,
      d = Math.hypot(dx * 1.15, dy),
      a = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
    for (const t of [-34, -2, 30]) {
      const r = Math.abs(((a - t) * Math.PI) / 180) * d,
        r0 = 12.5 + off;
      if (d > r0 && d < r0 + 6 && r < 1.3) return d < r0 + 3.6 ? '#ffe27a' : '#e6b422';
    }
    return null;
  });
}

const eight = (f: (i: number) => Pose) => Array.from({ length: 8 }, (_, i) => f(i));
/** Animasyon → pozlar; kare adı `<anim>_<i>`. */
const POSES: Record<string, Pose[]> = {
  ik: eight(stride),
  ikA: eight(talk),
  ikN: NOTES,
  ikB: BAND,
  ikM: CALL,
};
const FPS: Record<string, number> = { ik: 10, ikA: 10 };
export const IK_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => Cel; name: (i: number) => string }
> = Object.fromEntries(
  Object.entries(POSES).map(([k, ps]) => [
    k,
    {
      n: ps.length,
      fps: FPS[k] ?? 8,
      repeat: FPS[k] ? -1 : 0,
      f: (i: number) => draw(ps[i]),
      name: (i: number) => `${k}_${i}`,
    },
  ]),
);
/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const IK_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.values(IK_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);
const TIPS: Record<string, Pt> = Object.fromEntries(
  Object.entries(POSES).flatMap(([k, ps]) => ps.map((p, i) => [`${k}_${i}`, tipOf(p)])),
);
/** Kalem ucunun karedeki yeri (not yelpazesi nişan yıldızı); bu dosyanın karesi değilse null. */
export const ikTip = (frame: string): Pt | null => TIPS[frame] ?? null;

/**
 * Saldırı zaman çizelgesi: `[başlangıç ms, kare]`. Uyarı süresi (`tele`) `data/boss-attacks.json` ile aynıdır (test);
 * `hit` karesi tam o anda gelir, sonrası toparlanma. `lead` ve `minions` aynı çağırma pozunu kendi süresinde oynar.
 */
export const IK_ATK: Record<string, { tele: number; end: number; hit: string; keys: [number, string][] }> = {
  lead: {
    tele: 600,
    end: 1060,
    hit: 'ikM_4',
    keys: [
      [0, 'ikM_0'],
      [110, 'ikM_1'],
      [250, 'ikM_2'],
      [400, 'ikM_3'],
      [600, 'ikM_4'],
      [760, 'ikM_5'],
      [920, 'ikM_6'],
    ],
  },
  grades: {
    tele: 600,
    end: 1080,
    hit: 'ikN_4',
    keys: [
      [0, 'ikN_0'],
      [100, 'ikN_1'],
      [260, 'ikN_2'],
      [510, 'ikN_3'],
      [600, 'ikN_4'],
      [740, 'ikN_5'],
      [900, 'ikN_6'],
    ],
  },
  band: {
    tele: 1500,
    end: 1980,
    hit: 'ikB_7',
    keys: [
      [0, 'ikB_0'],
      [150, 'ikB_1'],
      [330, 'ikB_2'],
      [450, 'ikB_3'],
      [700, 'ikB_4'],
      [900, 'ikB_3'],
      [1020, 'ikB_4'],
      [1140, 'ikB_5'],
      [1400, 'ikB_6'],
      [1500, 'ikB_7'],
      [1620, 'ikB_8'],
      [1800, 'ikB_9'],
    ],
  },
  minions: {
    tele: 800,
    end: 1240,
    hit: 'ikM_4',
    keys: [
      [0, 'ikM_0'],
      [150, 'ikM_1'],
      [340, 'ikM_2'],
      [560, 'ikM_3'],
      [800, 'ikM_4'],
      [960, 'ikM_5'],
      [1120, 'ikM_6'],
    ],
  },
};
/** vuruş karesi, sırada başka uyarı olsa da en az bu kadar ekranda kalır (sn) */
const HOLD = 0.14;

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface IkPose {
  id: string;
  at: number;
}
/**
 * İK'nın o anki pozu (saf). `live`: uyarısı süren saldırılar (kimlik → geçen sn), `now`: oyun saati. Dört saldırının
 * uyarıları üst üste binebilir (not 2,8 sn, çağırma 5 sn, bant 6,5 sn): önce vuracak olan oynar, vuruş karesi `HOLD`
 * kadar kalır, sonra öteki kendi anından sürer. Uyarı yoksa toparlanma, o da bitince null → yürüyüş.
 */
export function ikPose(cur: IkPose | null, live: Record<string, number>, now: number): IkPose | null {
  const left = (id: string) => IK_ATK[id].tele / 1000 - live[id],
    ids = Object.keys(live).filter((id) => IK_ATK[id]),
    // vurmuş, toparlanan poz
    past = cur && live[cur.id] === undefined ? now - cur.at : -1;
  if (!ids.length) return cur && past >= 0 && past * 1000 < IK_ATK[cur.id].end ? cur : null;
  const id = ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  if (cur && past >= 0 && past < IK_ATK[cur.id].tele / 1000 + HOLD && left(id) > HOLD) return cur;
  return { id, at: now - live[id] };
}
/** Pozun karesi (saf). */
export function ikFrame(p: IkPose, now: number): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = IK_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  return f;
}
/**
 * Boss saldırı durumundan (`AtkState.t` geri sayaçları) ve sahadaki bantlardan `live` (saf). Not, maiyet ve çağırma
 * uyarısı sayaç `tele` altına inince başlar (bosses.ts `drawBossTells` ile aynı koşul); bant ateşlenince başlar.
 */
export function ikLive(
  t: Record<string, number>,
  bands: { src: string; t: number; hit?: boolean }[],
): Record<string, number> {
  const live: Record<string, number> = {};
  for (const id of ['lead', 'grades', 'minions']) {
    const T = IK_ATK[id].tele / 1000;
    if (t[id] > 0 && t[id] < T) live[id] = T - t[id];
  }
  for (const b of bands) if (b.src === 'can' && !b.hit) live.band = Math.max(live.band ?? 0, b.t);
  return live;
}

/** Boot: kareleri bir kez üretip `boss_ik` dokusuna diz, animasyonları kur. */
export function buildIk(scene: Phaser.Scene) {
  const tex = scene.textures,
    key = 'boss_ik',
    cols = 8;
  if (tex.exists(key)) return;
  const names = Object.keys(IK_FRAMES),
    S = IK_SIZE,
    cv = document.createElement('canvas');
  cv.width = S * cols;
  cv.height = S * Math.ceil(names.length / cols);
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(cv.width, cv.height);
  names.forEach((n, i) => {
    const d = IK_FRAMES[n]().pixels(),
      ox = (i % cols) * S,
      oy = Math.floor(i / cols) * S;
    for (let y = 0; y < S; y++)
      img.data.set(d.subarray(y * S * 4, (y + 1) * S * 4), ((oy + y) * cv.width + ox) * 4);
  });
  cx.putImageData(img, 0, 0);
  const t = tex.addCanvas(key, cv)!;
  names.forEach((n, i) => t.add(n, 0, (i % cols) * S, Math.floor(i / cols) * S, S, S));
  for (const [k, d] of Object.entries(IK_ANIMS))
    scene.anims.create({
      key: k,
      frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: d.name(i) })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
}

/** Boss başına süren poz (kopya boss olabilir). */
const CUR = new WeakMap<object, IkPose>();
/**
 * Sahadaki İK'nın karesi: uyarı ve toparlanma boyunca saldırının kendi saatinden (`ikPose`), balonu açıkken konuşarak
 * yürüyüş, yoksa yürüyüş. Yalnız çizim: simülasyona, zamanlamaya ve RNG'ye dokunmaz.
 */
export function poseIk(
  e: { spr: Phaser.GameObjects.Sprite },
  live: Record<string, number>,
  now: number,
  talking: boolean,
) {
  const { spr } = e,
    pose = ikPose(CUR.get(e) ?? null, live, now);
  if (pose) {
    CUR.set(e, pose);
    const f = ikFrame(pose, now);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  CUR.delete(e);
  const want = talking ? 'ikA' : 'ik',
    a = spr.anims;
  if (a.isPlaying && a.currentAnim?.key === want) return;
  // iki yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i % IK_ANIMS[want].n });
}
