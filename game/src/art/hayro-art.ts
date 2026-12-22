import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Pt, type Tones } from './cel';

/**
 * Hayro Şef v2 (iç id `kuyruk`; Cenk 2026-12-22: "diğer bosslarıda çiz", ölçüt `art/mute-art.ts`). Kimlik eskisiyle
 * aynı (docs/art/hayro-chef.md): uzun pileli şef şapkası, çift sıra düğmeli beyaz ceket, sıvalı kol, gri mavi önlük +
 * çorba lekesi, kısa siyah saç, gür bıyık, şapka gölgesinde parlayan sarı gözler, dev kepçe, çelik tepsi (mermisiyle
 * aynı: iki çay bardağı). Yöresel hiçbir öğe yok. Sağa bakan 3/4 önden; yakın kol (solda) kepçe, uzak kol tepsi.
 *
 * Kareler 72×72, ayak tabanı y=67 (şapkaya yer açmak için Mute Bey'den 9 px aşağıda); her karenin kendi pivotu ayak
 * tabanıdır (`HAYRO_PIVOT`), atlastaki eski 66×62 karelerle aynı dünya yeri. Çizim `art/cel.ts`, poz = iskelet (`Pose`):
 * - `kuyruk_0..7` yürüyüş: temas, iniş, geçiş, çıkış; göbek, şapka, etek ve tepsi gövdeyi bir kare geriden izler;
 * - `kuyrukA_*` kepçe: arkaya gerer, başının üstünden savurur, yere kadar iner;
 * - `kuyrukT_*` tepsi: üç tepsiyi garson gibi yukarı kaldırır, öne fırlatır (yürürken de oynar: adım atar);
 * - `kuyrukP_*` porsiyon: pilavı havaya atar, bekler, inerken kepçeyi tepsiye vurur; tepsiden minicik porsiyon çıkar;
 * - `kuyrukC_*` çağrı (maiyet): tepsiyi gong gibi çalar, sıra toplanır.
 * Saldırı kareleri fps ile değil saldırının kendi saatiyle seçilir (`HAYRO_ATK`, `hayroFrame`).
 */
const JACKET = tones('#454a66', '#757c98', '#a7adc1', '#d6d8e0', '#f5f2ea', '#ffffff');
const JACKET_FAR = tones('#3a3f59', '#646b87', '#8f96ae', '#bcc0ce', '#d6d8e0', '#f5f2ea');
const HAT = tones('#6d7390', '#9298b0', '#bcc0d0', '#e4e4e6', '#faf7ef', '#ffffff');
const APRON = tones('#131c30', '#24344f', '#374e6f', '#4f6a8f', '#7191b8', '#a4c0dc');
const PANTS = tones('#0b0c12', '#15171f', '#232630', '#343845', '#4a5060', '#666d80');
const SHOE = tones('#08080b', '#121218', '#201f28', '#33323d', '#514f5c', '#8b8996');
const SKIN = tones('#5e2a30', '#96493f', '#c4704f', '#e39b70', '#f6c093', '#ffe4c0');
const SHADE = tones('#2c1218', '#431d22', '#5c2b2b', '#793f38', '#8f5043', '#a5654f');
const HAIR = tones('#0d0b12', '#17141f', '#262130', '#3a3347', '#575066', '#837b94');
const STEEL = tones('#23283a', '#4b526b', '#7f889f', '#b3bccd', '#e0e7ef', '#ffffff');
const SOUP = tones('#6e2c0c', '#9c4413', '#c9641a', '#ee8a2c', '#ffb45a', '#ffe0a0');
const RICE = tones('#8a7f6c', '#b8ab90', '#ddd0b2', '#f4ecd6', '#fffaf0', '#ffffff');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
const INK = '#15171c',
  SOLE = '#0b0709',
  STEAM = '#e6ebf3',
  BANG = '#ffd84d',
  BANG_HI = '#fff6cf';

/** Kare boyu, ayak tabanı satırı ve pivot (tabanın alt kenarı = düşmanın yer noktası, `Enemy.y`). */
export const HAYRO_SIZE = 72,
  HAYRO_FOOT = 67,
  HAYRO_PIVOT = { x: 0.5, y: (HAYRO_FOOT + 1) / HAYRO_SIZE };

type Eyes = 'wide' | 'glare' | 'squint' | 'up';
type Mouth = 'grit' | 'open' | 'wide' | 'smug' | 'puff';
type Hand = 'fist' | 'open' | 'none';
interface Arm {
  /** omza göre dirsek ve el */
  el: Pt;
  ha: Pt;
  hand?: Hand;
}
interface Ladle {
  /** sapın yönü (derece; 0 sağ, −90 yukarı) ve elden çanağa uzunluk */
  a: number;
  n: number;
  /** çanağın ağzının baktığı yön (derece, varsayılan yukarı) */
  up?: number;
  food?: 'soup' | 'rice' | 'none';
  steam?: number;
}
type Load = 'cay' | 'bos' | 'porsiyon';
interface Pose {
  /** gövdenin kayması, omuzların öne eğimi, omuz çökmesi (+ ezilme, − uzama) */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  /** göbeğin dikey, şapka tepesinin ve önlük eteğinin (x, y) gecikmesi */
  belly?: number;
  hat?: Pt;
  hem?: Pt;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** kaş: 1 çatık (varsayılan), −1 kalkık */
  brow?: number;
  near: Arm;
  far: Arm;
  ladle?: Ladle;
  /** elde tepsi: uzak ele göre ortası, eğimi (derece), yığın sayısı, üstündeki */
  tray?: { d?: Pt; a?: number; n?: number; load?: Load; rattle?: number };
  /** tepsi önden, gong gibi: uzak ele göre kayma ve vurulma anı */
  gong?: [number, number, boolean];
  /** gövdeden önce / her şeyden sonra çizilen ekler */
  under?: (c: Cel) => unknown;
  after?: (c: Cel, at: { near: Pt; far: Pt; head: Pt; bowl: Pt }) => unknown;
}

/** gövdenin iskelet üstündeki yeri: bacak boyu ve sağdaki tepsiye pay */
const RISE = -2,
  LEFT = -2;
const RAD = Math.PI / 180;
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------- parçalar ----------
/** Kalın kısa bacak + burnu yuvarlak iş ayakkabısı; `lift` ayağı yerden kaldırır. */
function leg(c: Cel, hip: Pt, foot: Pt) {
  const [fx, lift] = foot,
    y = HAYRO_FOOT - lift;
  c.limb(PANTS, [
    [hip[0], hip[1], 6],
    [fx, y - 4, 4.8],
  ]);
  c.fill(SHOE, [fx - 6, y - 5, fx + 9, y], (px, py) => {
    const nx = (px - fx - 1.4) / 7,
      ny = (py - y - 0.4) / 4.5;
    return nx * nx + ny * ny <= 1 && py < y + 1 ? toneOf(nx * 0.8, ny * 0.9 + 0.1) : 0;
  });
  c.line(SOLE, [
    [fx - 4, y],
    [fx + 7, y],
  ]);
  c.px('#8b8996', fx + 4, y - 3);
}

/** Omuz → dirsek (ceket), sıvama kıvrımı, kalın çıplak ön kol, el; `hold`: eldeki eşya, yumruktan önce çizilir. */
function arm(c: Cel, s: Pt, a: Arm, far = false, hold?: (h: Pt) => void) {
  const el = add(s, a.el),
    ha = add(s, a.ha),
    k = far ? 0.88 : 1,
    L = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    at = (d: number) => mix(el, ha, Math.min(0.6, d / L));
  c.limb(
    far ? JACKET_FAR : JACKET,
    [
      [s[0], s[1], 6.4 * k],
      [el[0], el[1], 5.3 * k],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  const q = at(1.5);
  c.limb(SKIN, [
    [q[0], q[1], 4.5 * k],
    [...at(L * 0.45), 4.3 * k],
    [ha[0], ha[1], 3 * k],
  ]);
  c.limb(far ? JACKET : HAT, [
    [...at(0.4), 5.5 * k],
    [...at(2.2), 5.2 * k],
  ]);
  hold?.(ha);
  hand(c, ha, mix(el, ha, 0.8), a.hand ?? 'fist');
  return ha;
}

function hand(c: Cel, h: Pt, from: Pt, kind: Hand) {
  if (kind === 'none') return;
  if (kind === 'open') {
    const d = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
      ux = (h[0] - from[0]) / d,
      uy = (h[1] - from[1]) / d;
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
          [h[0], h[1], 1.6],
          [h[0] + x * l, h[1] + y * l, 1.2],
        ],
        { edge: 'shade' },
      );
    }
    c.ball(SKIN, h[0], h[1], 3.4, 3.4, { edge: 'none' });
    return;
  }
  c.ball(SKIN, h[0], h[1], 3.7, 3.5);
  c.px('#96493f', h[0] + 1, h[1] - 1)
    .px('#96493f', h[0] + 1, h[1] + 1)
    .px('#96493f', h[0], h[1] + 2);
}

/** Dev kepçe: ucu kancalı sap, çelik çanak, içinde çorba ya da pilav. Döner: çanağın ortası. */
function ladle(c: Cel, h: Pt, o: Ladle): Pt {
  const ax = Math.cos(o.a * RAD),
    ay = Math.sin(o.a * RAD),
    ux = Math.cos((o.up ?? -90) * RAD),
    uy = Math.sin((o.up ?? -90) * RAD),
    vx = -uy,
    vy = ux,
    R = 7.4,
    B: Pt = [h[0] + ax * o.n, h[1] + ay * o.n],
    tail: Pt = [h[0] - ax * 5.6, h[1] - ay * 5.6];
  // sapın topuzu
  c.ball(STEEL, tail[0], tail[1], 2.1, 2.1);
  // sap çanağın sırtına oturur
  c.limb(STEEL, [
    [tail[0], tail[1], 1.5],
    [B[0] - ux * 4 - ax * 2, B[1] - uy * 4 - ay * 2, 1.7],
  ]);
  // çanak: yarım küre (ağız düzleminin arkası)
  c.fill(STEEL, [B[0] - 9, B[1] - 9, B[0] + 9, B[1] + 9], (x, y) => {
    const dx = x - B[0],
      dy = y - B[1],
      u = (dx * vx + dy * vy) / R,
      v = -(dx * ux + dy * uy) / 7.8;
    if (v < 0 || u * u + v * v > 1) return 0;
    const nx = u * vx - v * ux,
      ny = u * vy - v * uy;
    return toneOf(nx * 0.98, ny * 0.98);
  });
  // ağız: parlak kenar + içi
  const lip = (r: number, q: number) => (x: number, y: number) => {
    const dx = x - B[0],
      dy = y - B[1],
      u = (dx * vx + dy * vy) / r,
      v = (dx * ux + dy * uy) / q;
    return u * u + v * v <= 1 ? (u < -0.2 ? 5 : u < 0.5 ? 4 : 3) : 0;
  };
  const box: [number, number, number, number] = [B[0] - 9, B[1] - 9, B[0] + 9, B[1] + 9];
  // aşağı bakan çanağın içi görünmez
  if (uy < 0.5) {
    c.fill(STEEL, box, lip(R + 0.3, 2.7), { edge: 'none' });
    const food = o.food ?? 'soup';
    c.fill(food === 'none' ? PANTS : food === 'rice' ? RICE : SOUP, box, lip(R - 1.3, 1.7), { edge: 'none' });
    if (food === 'soup') {
      c.px('#ffe0a0', B[0] - vx * 3 - 0.5, B[1] - vy * 3 - 0.5);
      c.px('#7fae4a', B[0] + vx * 2, B[1] + vy * 2);
    }
    if (food === 'rice') c.ball(RICE, B[0] + ux * 2, B[1] + uy * 2, 5.2, 4.2, { edge: 'none' });
  } else
    c.line('#ffffff', [
      [B[0] - vx * 5, B[1] - vy * 5],
      [B[0] + vx * 1, B[1] + vy * 1],
    ]);
  if (o.steam !== undefined) steam(c, B[0], B[1] - 4, o.steam);
  return B;
}

/** Çorbanın buharı: iki kıvrımlı tüy, kareye göre yukarı kayar (figürün arkasında, çizgisiz). */
function steam(c: Cel, x: number, y: number, f: number) {
  c.light((px, py) => {
    const d = y - py;
    if (d < 0 || d > 11 - (f % 2)) return null;
    for (const [o, ph, l] of [
      [-3, 0, 11],
      [2.5, 2.2, 8],
    ]) {
      const w = x + o + 1.5 * Math.sin((d + f * 1.6) * 0.75 + ph);
      if (d < l && Math.abs(px - w) < (d < l * 0.55 ? 1 : 0.6)) return d < l * 0.55 ? STEAM : '#c9cfdc';
    }
    return null;
  });
}

/** Damla / tane saçılması: [x, y, boy] */
function bits(c: Cel, ramp: Tones, pts: [number, number, number][]) {
  for (const [x, y, r] of pts) c.ball(ramp, x, y, r, r, { edge: 'shade' });
}

/** Çelik tabldot tepsisi yandan (genişlik 18), ortası (x, y), eğim `a`°; üstünde çay bardakları ya da porsiyon. */
function tray(c: Cel, x: number, y: number, a = 0, load: Load = 'cay', rattle = 0) {
  const cx = Math.cos(a * RAD),
    sx = Math.sin(a * RAD),
    at = (u: number, v: number): Pt => [x + u * cx - v * sx, y + u * sx + v * cx];
  if (load === 'cay')
    for (const [u, k] of [
      [-4.5, rattle],
      [4, -rattle],
    ]) {
      const [gx, gy] = at(u, -2).map(Math.round) as Pt,
        t = gy - Math.max(0, k);
      // ince belli değil düz küçük bardak: mermideki tepsiyle aynı
      c.box(INK, gx - 2, t - 5, 5, 6)
        .box('#f4f7fb', gx - 1, t - 5, 3, 1)
        .box('#c8323e', gx - 1, t - 4, 3, 3)
        .box('#f0716a', gx - 1, t - 4, 1, 3)
        .box('#e6ebf3', gx - 1, t - 1, 3, 1);
    }
  // porsiyon: koca tepside minicik pilav
  if (load === 'porsiyon') {
    c.ball(RICE, ...at(1, -2), 2.9, 3.4);
    c.px('#4f9a4a', ...at(0.6, -5.4)).px('#7fc46a', ...at(1.6, -5.4));
  }
  c.fill(
    STEEL,
    [x - 13, y - 9, x + 13, y + 9],
    (px, py) => {
      const u = (px - x) * cx + (py - y) * sx,
        v = -(px - x) * sx + (py - y) * cx;
      if (Math.abs(u) > 9.4 || v < -2 || v > 1.9 || (v > 0.4 && Math.abs(u) > 8)) return 0;
      return v < -0.9 ? 5 : v < 0.2 ? (u < 3 ? 4 : 3) : 2;
    },
    { cast: [-1, 2] },
  );
}

/** Tepsinin altındaki parmaklar. */
function grip(c: Cel, x: number, y: number) {
  c.limb(SKIN, [
    [x - 2, y, 2.3],
    [x + 2.4, y, 2.3],
  ]);
  c.px('#96493f', x - 1, y + 1).px('#96493f', x + 1, y + 1);
}

/** Tepsi önden (gong): 19×15 yuvarlak köşe, içi bir kademe çukur. */
function gong(c: Cel, x: number, y: number, hit: boolean) {
  const face = (w: number, h: number) => (px: number, py: number) => {
    const u = Math.abs(px - x) / w,
      v = Math.abs(py - y) / h;
    return u ** 4 + v ** 4 <= 1;
  };
  const o = face(10, 8),
    i = face(7.4, 5.4);
  c.fill(STEEL, [x - 11, y - 9, x + 11, y + 9], (px, py) =>
    o(px, py) ? (i(px, py) ? 0 : px - x + (py - y) < -4 ? 5 : px - x + (py - y) < 6 ? 4 : 2) : 0,
  );
  c.fill(
    STEEL,
    [x - 9, y - 7, x + 9, y + 7],
    (px, py) => {
      if (!i(px, py)) return 0;
      const d = px - x + (py - y);
      return hit
        ? Math.hypot(px - x + 3, py - y) < 4
          ? 5
          : 4
        : d > -3 && d < 0
          ? 4
          : d > 2 && d < 4
            ? 4
            : 3;
    },
    { edge: 'shade' },
  );
}

/** Gövde: göğüs + kocaman göbek, çift sıra düğme, dik yaka, belden bağlı önlük (cep + çorba lekesi). */
function torso(c: Cel, o: Pose, T: (x: number, y: number) => Pt) {
  const by = o.belly ?? 0,
    [ex, ey] = o.hem ?? [0, 0];
  const at = (x: number, y: number): Pt => {
    const p = T(x, y);
    return y > 45 ? [p[0], p[1] + by * Math.min(1, (y - 45) / 5)] : p;
  };
  const chest = T(33, 45),
    belly = at(36.5, 51);
  const vol = (x: number, y: number) => {
    const ax = (x - chest[0]) / 19,
      ay = (y - chest[1]) / 11.5,
      bx = (x - belly[0]) / 20.5,
      bb = (y - belly[1]) / 11.5,
      q = ax * ax + ay * ay,
      r = bx * bx + bb * bb,
      za = 10 * Math.sqrt(Math.max(0, 1 - q)),
      zb = 14 * Math.sqrt(Math.max(0, 1 - r)) - 1.4,
      [nx, ny, m] = za > zb || (r > 1 && q < r) ? [ax, ay, q] : [bx, bb, r],
      s = m > 0.98 ? 0.99 / Math.sqrt(m) : 1;
    return toneOf(nx * s, ny * s);
  };
  const id = c.poly(
    JACKET,
    [
      at(27, 37),
      at(20.6, 39.5),
      at(16.6, 45),
      at(15.6, 51),
      at(18, 56),
      at(30, 58),
      at(44, 58),
      at(53.5, 55),
      at(56, 50),
      at(54.6, 44),
      at(50.5, 39),
      at(44, 36.6),
      at(35, 36),
    ],
    vol,
    undefined,
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map((q) => at(q[0], q[1])),
    );
  // koltuk altı çekmeleri, göbek üstü gerginlik, ceketin kapanma çizgisi
  cr(-1, [23, 47], [27, 48.5], [31, 48]);
  cr(1, [23, 46], [27, 47.5]);
  cr(-1, [54, 44], [50, 46.5], [47, 46.5]);
  cr(1, [53, 46], [50, 47.5]);
  cr(-1, [36, 41], [34.5, 45], [34, 50]);
  // çift sıra düğme
  for (const [bx, b2] of [
    [30.5, 44],
    [30, 48],
    [40.5, 44],
    [40.5, 48],
  ]) {
    const [x, y] = at(bx, b2).map(Math.round);
    c.box('#454a66', x, y, 2, 2).px('#a7adc1', x, y);
  }
  // dik yaka (gıdının altından iki uç)
  c.poly(
    HAT,
    [T(30, 37.5), T(34, 38), T(40.5, 41.5), T(38.5, 44.4), T(31, 41.5)],
    (x) => (x < T(35, 0)[0] ? 4 : 3),
    {
      cast: [1, 1],
    },
  );
  c.poly(HAT, [T(49, 37.5), T(51, 39.5), T(46, 43.6), T(41, 41.8)], () => 2, { cast: [0, 1] });
  // önlük: göbeği sarar, eteği gövdeyi geriden izler
  const hem = (x: number, y: number): Pt => add(at(x, y), [ex, ey]);
  const ap = c.poly(
    APRON,
    [
      at(15.4, 50.6),
      at(25, 52.9),
      at(36.5, 53.8),
      at(48, 52.8),
      at(56.2, 49.8),
      at(56, 54),
      hem(54, 56.8),
      hem(48.4, 60.6),
      hem(37, 62.4),
      hem(24.6, 61.4),
      hem(18, 57.4),
      at(15.6, 55.5),
    ],
    (x, y) => {
      const bx = (x - belly[0]) / 21.5,
        bb = (y - belly[1] + 1) / 15,
        m = bx * bx + bb * bb,
        s = m > 0.98 ? 0.99 / Math.sqrt(m) : 1;
      return toneOf(bx * s, bb * s * 0.8);
    },
    { cast: undefined },
  );
  const ac = (d: number, ...p: Pt[]) => c.crease(ap, d, p);
  // kuşak ve dikişi, cep, etek kıvrımları
  c.line('#24344f', [at(16, 52.4), at(25, 54.6), at(36.5, 55.5), at(48, 54.6), at(55.5, 52)], ap);
  c.line('#7191b8', [at(16.6, 51.4), at(25, 53.6), at(34, 54.4)], ap);
  c.line('#24344f', [at(25, 60), at(25, 57), at(32.6, 57.8), at(32.6, 60.8)], ap);
  ac(-1, hem(20, 54), hem(23.4, 61));
  ac(-1, hem(50, 54), hem(47.4, 60));
  ac(-1, hem(38, 58), hem(37.4, 62));
  ac(1, hem(37, 58), hem(36.4, 62));
  // çorba lekesi: bütün tehdidi bozan yer
  const [sx, sy] = at(41, 56.6).map(Math.round);
  c.stamp(sx, sy, ['.oo.', 'oOoo', '.oo.', '..o.'], { o: '#b0561a', O: '#ee8a2c' });
  c.px('#b0561a', sx + 5, sy - 1);
}

const EYE: Record<Eyes, [string[], string[]]> = {
  wide: [
    ['dYYYYd', 'YHYKKY', 'YYYKKY', 'YYYYYY', 'dooood'],
    ['dYY', 'YKK', 'YKK', 'YYY', 'doo'],
  ],
  glare: [
    ['dddddd', 'YYdddd', 'YHYKKY', 'oYYKKo', 'dooood'],
    ['ddd', 'ddd', 'YKK', 'YKK', 'doo'],
  ],
  squint: [
    ['dddddd', 'dddddd', 'YHYKKY', 'dooood', 'dddddd'],
    ['ddd', 'ddd', 'YKK', 'doo', 'ddd'],
  ],
  up: [
    ['dYKKYd', 'YHKKYY', 'YYYYYY', 'YYYYYY', 'dooood'],
    ['dKK', 'YKK', 'YYY', 'YYY', 'doo'],
  ],
};
const EYE_KEY = { Y: '#ffd84d', H: '#fff6cf', K: '#17131c', o: '#c98a1e', d: '#2c1218' };

/** Baş: kafa + gıdı, saç, kulak, şapka gölgesi, gözler, kaşlar, burun, ağız, bıyık, şapka. (hx, hy) tam piksel. */
function headOf(c: Cel, hx: number, hy: number, o: Pose) {
  const R = (u: number, v: number): Pt => [hx + u, hy + v],
    box: [number, number, number, number] = [hx - 13, hy - 13, hx + 14, hy + 15];
  // ense katı
  c.ball(SKIN, hx - 6, hy + 8, 5.4, 5);
  const skull = (x: number, y: number) => {
    const ax = (x - hx) / 10.8,
      ay = (y - hy + 1) / 10.4,
      bx = (x - hx - 1.2) / 11,
      bb = (y - hy - 5.4) / 8,
      q = ax * ax + ay * ay,
      r = bx * bx + bb * bb;
    if (q > 1 && r > 1) return 0;
    return q <= 1 && (r > 1 || y < hy + 3)
      ? toneOf(ax * 0.96, ay * 0.7)
      : toneOf(bx * 0.96, bb * 0.66 + 0.08);
  };
  const id = c.fill(SKIN, box, skull, { cast: [0, 2] });
  // gıdı kıvrımı
  c.crease(id, -1, [R(-4, 11), R(2, 12.6), R(8, 11.6)]);
  // şapka gölgesi: yüzün üst yarısı
  c.fill(
    SHADE,
    box,
    (x, y) => (y < hy - 0.2 + (x - hx) * 0.04 ? Math.max(2, skull(x, y)) * +(skull(x, y) > 0) : 0),
    {
      edge: 'none',
    },
  );
  // kısa saç + favori
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const ax = (x - hx) / 11.2,
        ay = (y - hy + 1) / 10.8;
      return ax * ax + ay * ay <= 1 && x < hx - 4.6 + Math.max(0, y - hy - 1) * -0.55 && y < hy + 6
        ? toneOf(ax * 1.02, ay * 0.7)
        : 0;
    },
    { edge: 'none' },
  );
  // kulak
  c.ball(SKIN, hx - 5.6, hy + 2, 2.9, 3.6);
  c.px('#96493f', hx - 6, hy + 2)
    .px('#96493f', hx - 6, hy + 3)
    .px('#5e2a30', hx - 5, hy + 1);
  // gözler gölgede yanar
  const [n, f] = EYE[o.eyes ?? 'glare'];
  c.stamp(hx - 1, hy - 5, n, EYE_KEY).stamp(hx + 7, hy - 5, f, EYE_KEY);
  // kalın kaşlar: V
  const b = o.brow ?? 1,
    K = ['#3a3347', '#0d0b12'];
  K.forEach((col, v) => {
    c.line(col, [R(-3, -7 - b + v), R(4, -6 + b + v)]);
    c.line(col, b > 0 ? [R(7, -5 + v), R(10, -7 + v)] : [R(7, -7 + v), R(10, -7 + v)]);
  });
  // ağız: bıyığın altında
  const D = '#33090f',
    M: Record<Mouth, string[]> = {
      grit: ['ddddddd', 'wgwwgwd', 'wgwwgwd', '.ddddd.'],
      open: ['ddddddd', 'dwwwwwd', 'drrrrrd', '.ddddd.'],
      wide: ['ddddddddd', 'dwwwwwwwd', 'drrrrrrrd', 'drppppprd', 'drppppprd', '.ddddddd.'],
      smug: ['.......', 'd.....d', 'dwwwwwd', '.ddddd.'],
      puff: ['..ddd..', '.drrrd.', '.drrrd.', '..ddd..'],
    };
  c.stamp(hx + (o.mouth === 'wide' ? 2 : 3), hy + 8, M[o.mouth ?? 'grit'], {
    d: D,
    w: '#fffaf0',
    g: '#b9a994',
    r: '#6a1420',
    p: '#d8606a',
  });
  // bıyık: ortadan iki yana sarkan iki kalın tutam (ağız açılınca uçlar kalkar)
  const up = o.mouth === 'wide' ? 1.5 : o.mouth === 'smug' ? 2.5 : 0;
  c.limb(HAIR, [
    [hx + 11, hy + 6, 1.9],
    [hx + 13, hy + 8.5 - up * 0.6, 1.5],
    [hx + 13.2, hy + 10.6 - up, 0.8],
  ]);
  c.limb(HAIR, [
    [hx + 8.5, hy + 5.8, 2.3],
    [hx + 4, hy + 6.6, 2.7],
    [hx + 0.6, hy + 9 - up * 0.7, 2.1],
    [hx - 0.8, hy + 11.6 - up * 1.4, 1],
  ]);
  c.line('#837b94', [R(3, 5), R(6, 4)]);
  // iri burun bıyığa biner
  c.limb(
    SKIN,
    [
      [hx + 8.4, hy + 0.4, 1.3],
      [hx + 10.6, hy + 3.4, 2.9],
    ],
    { edge: 'shade' },
  );
  c.px('#ffe4c0', hx + 9, hy + 2).px('#ffe4c0', hx + 10, hy + 2);
  c.px('#5e2a30', hx + 10, hy + 5);
  // şapka: kabarık pileli tepe (gecikir) + dik bant
  const [sx, sy] = o.hat ?? [0, 0],
    P = (u: number, v: number, k = 1): Pt => [hx + u + sx * k, hy + v + sy * k];
  c.ball(HAT, ...P(8.2, -17.6), 5.6, 5);
  c.ball(HAT, ...P(-7.8, -17.4), 5.8, 5.1);
  c.ball(HAT, ...P(0, -18.6), 7.2, 5.4, { edge: 'shade' });
  const cap = c.poly(
    HAT,
    [
      P(-12, -17.4),
      P(-6, -19.6),
      P(1, -20),
      P(8, -19.6),
      P(12.6, -17.4),
      R(10.8, -12),
      R(0, -11),
      R(-10.8, -12),
    ],
    (x, y) => toneOf(((x - hx - sx * 0.5) / 13.4) * 0.96, ((y - hy + 16) / 16) * 0.6),
    { edge: 'none' },
  );
  for (const [u, w] of [
    [-7.4, -8.6],
    [-3, -3.4],
    [2, 2.2],
    [6.6, 7.8],
  ]) {
    c.crease(cap, -1, [R(u, -12), P(w, -18)]);
    c.crease(cap, 1, [R(u + 1, -12), P(w + 1, -17)]);
  }
  const band = c.poly(
    HAT,
    [
      R(-11.4, -13.6),
      R(0, -12.6),
      R(11.4, -13.6),
      R(11.6, -9),
      R(6, -7.4),
      R(0, -7),
      R(-6, -7.4),
      R(-11.6, -9),
    ],
    (x) => toneOf(((x - hx) / 11.8) * 0.97, -0.05),
    { cast: [0, 1] },
  );
  c.crease(band, -1, [R(-11, -9), R(-6, -8), R(0, -8), R(6, -8), R(11, -9)]);
}

// ---------- kompozisyon ----------
function draw(o: Pose): Cel {
  const c = new Cel(HAYRO_SIZE, HAYRO_SIZE),
    X = (o.x ?? 0) + LEFT,
    Y = (o.y ?? 0) + RISE,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0;
  const T = (x: number, y: number): Pt => {
    const k = Math.max(0, (60 - y) / 20);
    return [x + X + ln * k, y + Y + sq * k];
  };
  const [nf, ff] = o.feet,
    mid = (nf[0] + ff[0]) / 2 + 1,
    half = Math.max(20, Math.abs(ff[0] - nf[0]) / 2 + 11);
  c.ball(SHADOW, mid, 68.4, half, (o.y ?? 0) > 2 ? 3 : 2.4);
  o.under?.(c);
  const sn = T(21.8, 44),
    sf = T(50, 44),
    hd = o.head ?? [0, 0],
    // baş tam piksele oturur: kare kare biçim değiştirmez
    H: Pt = [Math.round(40 + X + ln * 1.2 + hd[0]), Math.round(28 + Y + sq * 1.2 + hd[1])];
  const farHa = arm(c, sf, o.far, true);
  leg(c, [44 + X, 58 + Y], ff);
  leg(c, [28 + X, 58 + Y], nf);
  torso(c, o, T);
  headOf(c, H[0], H[1], o);
  const t = o.tray;
  if (t) {
    const [dx, dy] = t.d ?? [1, -3];
    for (let i = 0; i < (t.n ?? 1); i++)
      tray(
        c,
        farHa[0] + dx + (i % 2 ? 1 : 0),
        farHa[1] + dy - i * 4,
        t.a,
        i < (t.n ?? 1) - 1 ? 'bos' : t.load,
        t.rattle,
      );
    grip(c, Math.round(farHa[0]), Math.round(farHa[1]));
  }
  if (o.gong) {
    const [dx, dy, hit] = o.gong,
      gx = Math.round(farHa[0] + dx),
      gy = Math.round(farHa[1] + dy);
    gong(c, gx, gy - 7, hit);
    grip(c, gx, gy);
  }
  let bowl: Pt = [0, 0];
  const nearHa = arm(c, sn, o.near, false, (h) => {
    if (o.ladle) bowl = ladle(c, h, o.ladle);
  });
  o.after?.(c, { near: nearHa, far: farHa, head: H, bowl });
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş: `f`/8 döngü. Ağırlık basan ayağa kayar; iniş 2 px ezilir, göbek/şapka/etek/tepsi bir kare geriden gelir. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    bob = (k: number) => [0, 2, 0, -1][(k + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  const near: Pt = [27.5 + 4.2 * co, co < 0.95 && sw < -0.1 ? Math.round(-3.4 * sw) : 0],
    far: Pt = [43.5 - 4.2 * co, sw > 0.1 ? Math.round(3.4 * sw) : 0];
  return {
    x: Math.round(-1.2 * sw),
    y: b > 0 ? 1 : b,
    sq: b > 0 ? 1.2 : b < 0 ? -0.3 : 0,
    lean: 1,
    belly: lag > 0 ? 1 : lag < 0 ? -0.8 : 0,
    hat: [-1.2 * sw - 0.4, lag > 0 ? 0.8 : -0.3],
    hem: [-1.6 * co, lag > 0 ? 0.6 : 0],
    feet: [near, far],
    head: [sw * 0.6, lag > 0 ? 0.6 : 0],
    near: { el: [-6.4 - 0.8 * co, 6.6], ha: [-7.6 - 1.2 * co, -1.4 + (lag > 0 ? 1 : 0)] },
    ladle: { a: -92 - 4 * co, n: 20, up: -90 - 8 * co, steam: f },
    far: { el: [5, 8], ha: [10.5, 5 + lag * 0.5], hand: 'none' },
    tray: { rattle: f % 4 === 1 ? 1 : f % 4 === 2 ? -1 : 0, a: co * 2 },
    eyes: 'glare',
    mouth: 'grit',
  };
}
const walkF = (f: number) => draw(stride(f));

/** Kepçe: toplar, başının arkasına gerer, bekler, üstten savurur, yere kadar iner, toparlanır. */
function kepce(f: number): Cel {
  const base: Pose = {
    feet: [
      [26, 0],
      [45, 0],
    ],
    near: { el: [0, 0], ha: [0, 0] },
    far: { el: [5, 8], ha: [10.5, 5], hand: 'none' },
    tray: {},
  };
  const back = (x: number, y: number, lift: number): Partial<Pose> => ({
    x,
    y,
    sq: -0.4,
    lean: -4,
    head: [1.5, 1],
    belly: -1,
    hat: [-1.6, 0.4],
    hem: [2, -0.4],
    feet: [
      [25, 0],
      [48, lift],
    ],
    eyes: 'wide',
    mouth: 'grit',
    near: { el: [-5, -9], ha: [4.6, -19] },
    ladle: { a: -166, n: 11.5, up: -78 },
    far: { el: [7, 4], ha: [14, -1], hand: 'none' },
    tray: { a: -8, rattle: lift % 2 ? 1 : -1 },
  });
  const P: Partial<Pose>[] = [
    // 0 kavrar, dizleri kırar
    {
      y: 2,
      sq: 1.8,
      belly: 1,
      hat: [0, 1],
      eyes: 'squint',
      near: { el: [-6, 4], ha: [-6, -6] },
      ladle: { a: -98, n: 17, up: -98 },
    },
    // 1 kepçe başının arkasına kalkar
    {
      x: -1,
      y: 1,
      lean: -2,
      sq: 0.6,
      belly: 0.6,
      hat: [1.4, 0],
      eyes: 'wide',
      near: { el: [-8, -4], ha: [-1, -14] },
      ladle: { a: -126, n: 11, up: -86 },
    },
    // 2–3 gerili bekleyiş: ön ayak havada, çorba taşar
    { ...back(-1, 0, 3), after: (c, at) => bits(c, SOUP, [[at.bowl[0] - 2, at.bowl[1] - 5, 1.6]]) },
    {
      ...back(-1, 1, 5),
      eyes: 'glare',
      after: (c, at) =>
        bits(c, SOUP, [
          [at.bowl[0] + 3, at.bowl[1] - 7, 1.6],
          [at.bowl[0] - 4, at.bowl[1] - 4, 1.2],
        ]),
    },
    // 4 savurma: kepçe başın üstünden öne
    {
      x: 1,
      y: 1,
      lean: 3,
      sq: 0.6,
      belly: -1,
      hat: [-2.4, 0],
      hem: [-2, 0],
      feet: [
        [24, 1],
        [50, 0],
      ],
      eyes: 'wide',
      mouth: 'wide',
      near: { el: [10, -5], ha: [21, -12] },
      ladle: { a: -28, n: 14, up: -40 },
      far: { el: [-6, 4], ha: [-12, 6], hand: 'none' },
      tray: undefined,
      under: (c) => (behind(c, 49, -24, 1), smear(c)),
    },
    // 5 vuruş: tüm ağırlık önde, çorba saçılır
    {
      x: -1,
      y: 3,
      sq: 2.4,
      lean: 5,
      belly: 1.4,
      hat: [-1.6, -1.4],
      hem: [-2.6, -0.6],
      feet: [
        [21, 2],
        [51, 0],
      ],
      eyes: 'glare',
      mouth: 'wide',
      near: { el: [10, 3], ha: [23.5, 6] },
      ladle: { a: 12, n: 14.5, up: -58 },
      far: { el: [-6, 4], ha: [-12, 6], hand: 'none' },
      tray: undefined,
      under: (c) => behind(c, 44, -34, 1),
      after: (c, at) =>
        bits(c, SOUP, [
          [at.bowl[0] + 2, at.bowl[1] - 8, 2.4],
          [at.bowl[0] + 7, at.bowl[1] - 12, 1.7],
          [at.bowl[0] - 1, at.bowl[1] - 15, 1.6],
          [at.bowl[0] + 5, at.bowl[1] - 19, 1.2],
        ]),
    },
    // 6 yere iner: gövde kepçenin peşinden gider
    {
      x: -1,
      y: 4,
      sq: 3.2,
      lean: 5,
      belly: 0.6,
      hat: [2, 1.4],
      hem: [1, 0.4],
      feet: [
        [22, 0],
        [50, 0],
      ],
      eyes: 'squint',
      mouth: 'grit',
      near: { el: [9, 5], ha: [21, 9] },
      ladle: { a: 20, n: 14, up: -76, food: 'none' },
      far: { el: [-6, 4], ha: [-12, 6], hand: 'none' },
      tray: undefined,
      under: (c) => behind(c, 48, -20, 0),
      after: (c, at) =>
        bits(c, SOUP, [
          [at.bowl[0] + 4, at.bowl[1] - 8, 1.5],
          [at.bowl[0] - 3, at.bowl[1] - 11, 1.2],
        ]),
    },
    // 7 toparlanma: nefes
    {
      x: 1,
      y: 2,
      sq: 1.6,
      lean: 2,
      belly: 1,
      hat: [1, 0.6],
      brow: -1,
      eyes: 'squint',
      mouth: 'puff',
      near: { el: [-3, 9], ha: [-4, 9] },
      ladle: { a: -106, n: 17, up: -94, food: 'none' },
      far: { el: [5, 8], ha: [8, 6], hand: 'none' },
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Savururken tepsi sırtının arkasında karşı ağırlık: uzak elin yumruğu kenarından tutar. */
function behind(c: Cel, y: number, a: number, rattle: number) {
  tray(c, 13, y, a, 'cay', rattle);
  c.limb(SKIN, [
    [16.5, y + 1, 2.6],
    [22, y + 2, 3.2],
  ]);
}
/** Kepçenin izi: arkadan başın üstünden öne kalınlaşan çelik yay (gövdenin arkasında). */
function smear(c: Cel) {
  c.light((x, y) => {
    const d = Math.hypot((x - 35) / 1.02, y - 36),
      k = (Math.atan2(y - 36, x - 35) + 2.95) / 2.3;
    if (k < 0 || k > 0.8) return null; // ucu şapkanın arkasında biter
    const e = (d - 29.4 + 4.6 * k) / (0.8 + 3.6 * k);
    return Math.abs(e) > 1 ? null : e > 0.45 ? '#ffffff' : e > -0.35 ? BANG_HI : BANG;
  });
}

/** Tepsi: iner, üç tepsiyi omuz üstüne kaldırır, sallar, tek hamlede öne fırlatır, arkadan yenisini çeker. */
function tepsi(f: number): Cel {
  const low: Partial<Pose> = {
    near: { el: [-4.5, 8], ha: [-0.5, 14.5] },
    ladle: { a: 158, n: 7, up: -100 },
  };
  const base: Pose = {
    feet: [
      [27, 0],
      [45, 0],
    ],
    near: { el: [0, 0], ha: [0, 0] },
    far: { el: [5, 8], ha: [10, 6], hand: 'none' },
    ...low,
  };
  const P: Partial<Pose>[] = [
    // 0 tepsileri kucaklar
    {
      y: 2,
      sq: 1.6,
      lean: 1,
      belly: 1,
      hat: [0, 1],
      feet: [
        [31, 0],
        [40, 0],
      ],
      brow: -1,
      mouth: 'smug',
      far: { el: [6, 9], ha: [10, 8], hand: 'none' },
      tray: { n: 3, rattle: 1 },
    },
    // 1 yukarı süpürür
    {
      sq: 0,
      lean: -1,
      belly: 0.8,
      hat: [0.8, 0.4],
      feet: [
        [28, 3],
        [44, 0],
      ],
      eyes: 'up',
      brow: -1,
      mouth: 'open',
      far: { el: [8, 2], ha: [12, -7], hand: 'none' },
      tray: { n: 3, a: -6, rattle: -1 },
    },
    // 2–3 garson duruşu: yığın şapkanın yanında sallanır
    {
      x: -1,
      sq: -0.8,
      lean: -3,
      belly: -0.8,
      hat: [-1, 0],
      hem: [1.4, 0],
      feet: [
        [24, 0],
        [47, 0],
      ],
      eyes: 'glare',
      mouth: 'smug',
      far: { el: [9, -4], ha: [14.5, -16], hand: 'none' },
      tray: { n: 3, a: 6, rattle: 1 },
    },
    {
      x: -1,
      lean: -4,
      sq: -0.4,
      belly: 0.6,
      hat: [-1.6, 0.4],
      hem: [2, 0],
      feet: [
        [25, 0],
        [47, 4],
      ],
      eyes: 'wide',
      mouth: 'grit',
      far: { el: [10, -4], ha: [15.5, -15], hand: 'none' },
      tray: { n: 3, a: -7, rattle: -1 },
    },
    // 4 fırlatış: kol iner, tepsiler elden kopar
    {
      x: 1,
      y: 1,
      lean: 3,
      sq: 1,
      belly: -1,
      hat: [-2, 0],
      hem: [-1.6, 0],
      feet: [
        [24, 1],
        [50, 0],
      ],
      eyes: 'wide',
      mouth: 'wide',
      near: { el: [-7, 2], ha: [-8, -7] },
      ladle: { a: -96, n: 13, up: -84 },
      far: { el: [8, -2], ha: [13, -9], hand: 'open' },
      after: (c, at) => {
        tray(c, 60, at.far[1] - 9, 18, 'cay', 1);
        tray(c, 61, at.far[1] - 3, 14, 'bos');
      },
    },
    // 5 vuruş: açık el önde, kepçe arkada karşı ağırlık, üç hız izi
    {
      x: 0,
      y: 3,
      sq: 2.2,
      lean: 5,
      belly: 1.2,
      hat: [-1.6, -1],
      hem: [-2.4, -0.4],
      feet: [
        [21, 3],
        [51, 0],
      ],
      eyes: 'glare',
      mouth: 'wide',
      near: { el: [-9, 0], ha: [-9, -10] },
      ladle: { a: -102, n: 13, up: -62 },
      far: { el: [6, 2], ha: [11, 2], hand: 'open' },
      under: whoosh,
    },
    // 6 toparlanma: yeni tepsi hazır, stok bitmez
    {
      x: 1,
      y: 1,
      sq: 1,
      lean: 2,
      belly: -0.6,
      hat: [1, 0.6],
      feet: [
        [25, 0],
        [47, 0],
      ],
      mouth: 'smug',
      near: { el: [-6, 6], ha: [-8, 2] },
      ladle: { a: -94, n: 18, up: -94 },
      far: { el: [5, 8], ha: [9.5, 7], hand: 'none' },
      tray: { rattle: 1 },
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Fırlatan kolun süpürme izi: şapkanın yanından ele inen, kalınlaşan yay (figürün arkasında). */
function whoosh(c: Cel) {
  c.light((x, y) => {
    const d = Math.hypot(x - 40, (y - 41) * 0.92),
      k = (Math.atan2(y - 41, x - 40) + 1.35) / 1.5;
    if (k < 0 || k > 1) return null;
    const e = (d - 27) / (0.6 + 3.2 * k);
    return Math.abs(e) > 1 ? null : e > 0.4 ? '#ffffff' : e > -0.4 ? BANG_HI : BANG;
  });
}

/** Porsiyon: pilavı havaya savurur, gözüyle izler, kepçeyi ters çevirip kaldırır, pilav inerken tepsiye vurur. */
function porsiyon(f: number): Cel {
  const base: Pose = {
    feet: [
      [25, 0],
      [46, 0],
    ],
    near: { el: [0, 0], ha: [0, 0] },
    far: { el: [6, 7], ha: [10.5, 5], hand: 'none' },
    tray: { load: 'bos' },
  };
  const slam: Partial<Pose> = {
    x: -1,
    y: 4,
    sq: 2.4,
    lean: 0,
    belly: 1.6,
    hat: [0, -1.6],
    hem: [0, 1],
    feet: [
      [20, 0],
      [50, 0],
    ],
    near: { el: [10, 3], ha: [25, 4] },
    ladle: { a: 4, n: 13, up: 90 },
    far: { el: [6, 7], ha: [12, 7.6], hand: 'none' },
    eyes: 'squint',
  };
  const P: Partial<Pose>[] = [
    // 0 pilav kepçeden havalanır
    {
      sq: -0.8,
      belly: -1,
      hat: [0, 1],
      hem: [0, -1],
      eyes: 'up',
      brow: -1,
      mouth: 'open',
      near: { el: [-7, -2], ha: [-6, -11] },
      ladle: { a: -88, n: 12, up: -90, food: 'none' },
      after: (c, at) => bits(c, RICE, [[at.bowl[0] + 0.5, at.bowl[1] - 10, 4.4]]),
    },
    // 1 gözüyle izler, tepsiyi altına uzatır
    {
      y: 1,
      sq: 0.6,
      belly: 1,
      hat: [0, -0.6],
      eyes: 'up',
      brow: -1,
      mouth: 'puff',
      near: { el: [-7, 2], ha: [-7, -8] },
      ladle: { a: -94, n: 15, up: -90, food: 'none' },
    },
    // 2–3 kepçe ters, en yüksekte; ayak ucunda bekler
    {
      sq: -1.2,
      lean: -1,
      belly: -0.6,
      hat: [0.6, 0.4],
      eyes: 'up',
      mouth: 'grit',
      near: { el: [-6, -8], ha: [-3, -18] },
      ladle: { a: -98, n: 13, up: 82, food: 'none' },
      far: { el: [7, 5], ha: [12.5, 1], hand: 'none' },
    },
    {
      sq: -0.8,
      lean: -2,
      belly: 0.6,
      hat: [-0.6, 0.4],
      eyes: 'glare',
      mouth: 'grit',
      near: { el: [-7, -7], ha: [-3, -17] },
      ladle: { a: -108, n: 13, up: 72, food: 'none' },
      far: { el: [7, 5], ha: [13, 2], hand: 'none' },
    },
    // 4 iniş
    {
      y: 1,
      sq: 1,
      lean: 1,
      belly: -1.2,
      hat: [-1, 1],
      eyes: 'wide',
      mouth: 'wide',
      near: { el: [10, -6], ha: [20, -14] },
      ladle: { a: -20, n: 13, up: 70, food: 'none' },
      far: { el: [6, 7], ha: [10.5, 6], hand: 'none' },
    },
    // 5 vuruş: TAK (yazısız), tepsi çöker, taneler uçar
    {
      ...slam,
      mouth: 'grit',
      under: (c) => bang(c, 57, 47, 1),
      after: (c, at) =>
        bits(c, RICE, [
          [at.bowl[0] - 9, at.bowl[1] - 3, 1.4],
          [at.bowl[0] + 5, at.bowl[1] - 12, 1.3],
          [at.bowl[0] - 5, at.bowl[1] - 11, 1.2],
        ]),
    },
    // 6 kepçe hâlâ kapalı: ciddiyet
    { ...slam, y: 3, sq: 2.2, belly: -0.6, hat: [0, 0.8], mouth: 'grit', eyes: 'glare' },
    // 7 kepçe kalkar: koca tepside minicik porsiyon
    {
      y: 1,
      sq: 0.6,
      lean: 1,
      belly: 0.8,
      brow: -1,
      eyes: 'glare',
      mouth: 'smug',
      near: { el: [-6, 3], ha: [-7, -6] },
      ladle: { a: -94, n: 16, up: -92, food: 'none' },
      far: { el: [6, 7], ha: [11, 4], hand: 'none' },
      tray: { load: 'porsiyon' },
    },
  ];
  return draw({ ...base, ...P[f] });
}
/** Çarpma yıldızı: 11 uçlu, içi beyaz, kenarı sarı (figürün arkasında, çizgisiz). */
function bang(c: Cel, x: number, y: number, k: number) {
  c.light((px, py) => {
    const d = Math.hypot(px - x, py - y),
      s = TAU / 11,
      u = (Math.atan2(py - y, px - x) + TAU + 0.35) % s,
      t = Math.abs(u / s - 0.5) * 2,
      r = (11 + 9 * (1 - t) ** 1.4) * k;
    return d > r ? null : d < r - 3 ? '#ffffff' : BANG;
  });
}

/** Çağrı: tepsiyi önden kaldırır, kepçeyle iki kısa bir uzun çalar; sıra toplanır. */
function cagri(f: number): Cel {
  const base: Pose = {
    feet: [
      [26, 0],
      [45, 0],
    ],
    near: { el: [-7, 0], ha: [-5, -10] },
    ladle: { a: -88, n: 13, up: -160, food: 'none' },
    far: { el: [8, 1], ha: [12, -4], hand: 'none' },
    eyes: 'glare',
    mouth: 'grit',
  };
  const P: Partial<Pose>[] = [
    { sq: -0.6, lean: -1, belly: -0.6, hat: [0.6, 0], gong: [0, 0, false] },
    {
      y: 1,
      sq: 1,
      lean: 1,
      belly: 1,
      hat: [-1, 0.6],
      eyes: 'squint',
      near: { el: [10, 0], ha: [20, -3] },
      ladle: { a: -32, n: 11, up: -165, food: 'none' },
      gong: [-1, 0, true],
    },
    {
      x: -1,
      sq: -1,
      lean: -3,
      belly: -1,
      hat: [-1, 0],
      feet: [
        [25, 0],
        [47, 3],
      ],
      eyes: 'wide',
      mouth: 'open',
      near: { el: [-7, -6], ha: [-1, -16] },
      ladle: { a: -128, n: 13, up: -150, food: 'none' },
      gong: [0, -1, false],
    },
    {
      x: 1,
      y: 2,
      sq: 1.6,
      lean: 2,
      belly: 1.4,
      hat: [-1.6, -1],
      eyes: 'wide',
      mouth: 'wide',
      near: { el: [10, 0], ha: [20, -4] },
      ladle: { a: -30, n: 11, up: -165, food: 'none' },
      under: (c) => bang(c, 56, 32, 1.05),
      gong: [-2, 1, true],
    },
    {
      y: 1,
      sq: 1,
      lean: 0,
      belly: -0.8,
      hat: [1, 0.6],
      eyes: 'glare',
      mouth: 'wide',
      near: { el: [2, 8], ha: [13, 4] },
      ladle: { a: -40, n: 12, up: -150, food: 'none' },
      gong: [-1, 0, false],
    },
  ];
  return draw({ ...base, ...P[f] });
}

/**
 * Saldırı zaman çizelgesi: `[başlangıç ms, kare]`. Uyarı süresi (`tele`) `data/boss-attacks.json` ile aynıdır (test);
 * `hit` karesi tam o anda gelir, sonrası toparlanma. Uyarı süresi değişirse çizelge de elle güncellenir (test kırmızı olur).
 */
export const HAYRO_ATK: Record<string, { tele: number; end: number; hit: string; keys: [number, string][] }> =
  {
    ladle: {
      tele: 600,
      end: 1080,
      hit: 'kuyrukA_5',
      keys: [
        [0, 'kuyrukA_0'],
        [90, 'kuyrukA_1'],
        [190, 'kuyrukA_2'],
        [310, 'kuyrukA_3'],
        [420, 'kuyrukA_2'],
        [470, 'kuyrukA_3'],
        [530, 'kuyrukA_4'],
        [600, 'kuyrukA_5'],
        [720, 'kuyrukA_6'],
        [880, 'kuyrukA_7'],
      ],
    },
    tray: {
      tele: 600,
      end: 960,
      hit: 'kuyrukT_5',
      keys: [
        [0, 'kuyrukT_0'],
        [110, 'kuyrukT_1'],
        [210, 'kuyrukT_2'],
        [320, 'kuyrukT_3'],
        [430, 'kuyrukT_2'],
        [520, 'kuyrukT_4'],
        [600, 'kuyrukT_5'],
        [780, 'kuyrukT_6'],
      ],
    },
    portion: {
      tele: 800,
      end: 1420,
      hit: 'kuyrukP_5',
      keys: [
        [0, 'kuyrukP_0'],
        [150, 'kuyrukP_1'],
        [320, 'kuyrukP_2'],
        [470, 'kuyrukP_3'],
        [600, 'kuyrukP_2'],
        [720, 'kuyrukP_4'],
        [800, 'kuyrukP_5'],
        [920, 'kuyrukP_6'],
        [1080, 'kuyrukP_7'],
      ],
    },
    lead: {
      tele: 600,
      end: 960,
      hit: 'kuyrukC_3',
      keys: [
        [0, 'kuyrukC_0'],
        [110, 'kuyrukC_1'],
        [190, 'kuyrukC_0'],
        [280, 'kuyrukC_1'],
        [360, 'kuyrukC_2'],
        [600, 'kuyrukC_3'],
        [740, 'kuyrukC_4'],
        [800, 'kuyrukC_3'],
        [860, 'kuyrukC_4'],
      ],
    },
  };

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface HayroPose {
  id: string;
  at: number;
}
/**
 * Hayro'nun o anki pozu (saf). `live`: uyarısı süren saldırılar (kimlik → geçen sn), `now`: oyun saati. Kepçe boss'u
 * durdurduğu ve öteki sayaçları beklettiği için hep öne geçer; bitince yarım kalan saldırı kendi kaldığı yerden sürer.
 * Ötekilerde süren poz uyarı + toparlanma boyunca kalır, yeni uyarı toparlanmayı keser, iki uyarıda önce vuracak olan
 * oynar. null → yürüyüş.
 */
export function hayroPose(
  cur: HayroPose | null,
  live: Record<string, number>,
  now: number,
): HayroPose | null {
  const left = (id: string) => HAYRO_ATK[id].tele / 1000 - live[id],
    ids = Object.keys(live).filter((id) => HAYRO_ATK[id]);
  if (!ids.length) return cur && (now - cur.at) * 1000 < HAYRO_ATK[cur.id].end ? cur : null;
  const id = ids.includes('ladle')
    ? 'ladle'
    : cur && live[cur.id] !== undefined
      ? cur.id
      : ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  return { id, at: now - live[id] };
}
/**
 * Boss'un saldırı durumundan (`Enemy.atk`, `Enemy.wind`) uyarısı süren saldırılar (saf): kepçe hazırlığın kalanından,
 * porsiyon alanın yaşından, tepsi ve çağrı geri sayan sayaçtan (`t < tele`). `lead`: lider çağrısı hâlâ olacak mı.
 */
export function hayroLive(
  atk: { t: Record<string, number>; busy?: string; zone: Record<string, { t: number }> },
  wind: number,
  lead: boolean,
): Record<string, number> {
  const live: Record<string, number> = {},
    T = (id: string) => HAYRO_ATK[id].tele / 1000;
  if (atk.busy === 'ladle' && wind > 0) live.ladle = T('ladle') - wind;
  if (atk.zone.portion) live.portion = atk.zone.portion.t;
  for (const id of lead ? ['tray', 'lead'] : ['tray']) {
    const t = atk.t[id];
    if (t > 0 && t < T(id)) live[id] = T(id) - t;
  }
  return live;
}
/** Pozun karesi (saf). */
export function hayroFrame(p: HayroPose, now: number): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = HAYRO_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  return f;
}

/** `kuyruk` ve `kuyrukA` adları eskisiyle aynı: poz seçici bağlanmasa da sahne onları oynatabilir. */
export const HAYRO_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => Cel; name: (i: number) => string }
> = {
  kuyruk: { n: 8, fps: 9, repeat: -1, f: walkF, name: (i) => `kuyruk_${i}` },
  kuyrukA: { n: 8, fps: 8, repeat: 0, f: kepce, name: (i) => `kuyrukA_${i}` },
  kuyrukT: { n: 7, fps: 8, repeat: 0, f: tepsi, name: (i) => `kuyrukT_${i}` },
  kuyrukP: { n: 8, fps: 8, repeat: 0, f: porsiyon, name: (i) => `kuyrukP_${i}` },
  kuyrukC: { n: 5, fps: 8, repeat: 0, f: cagri, name: (i) => `kuyrukC_${i}` },
};

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const HAYRO_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.values(HAYRO_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);

export const HAYRO_TEX = 'boss_kuyruk';
/**
 * Boot: kareleri bir kez üretip `boss_kuyruk` dokusuna diz, animasyonları kur. Atlasta (`sp`) eski `kuyruk_*` /
 * `kuyrukA_*` kareleri durur; aynı adlı animasyonların yerine bunlar geçer (atlas animasyonlarından sonra çağrılır).
 * Karenin pivotu ayak tabanı: atlastaki `anchor` ile aynı dünya yeri.
 */
export function buildHayro(scene: Phaser.Scene) {
  const tex = scene.textures,
    cols = 7,
    S = HAYRO_SIZE;
  if (tex.exists(HAYRO_TEX)) return;
  const names = Object.keys(HAYRO_FRAMES),
    cv = document.createElement('canvas');
  cv.width = S * cols;
  cv.height = S * Math.ceil(names.length / cols);
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(cv.width, cv.height);
  names.forEach((n, i) => {
    const d = HAYRO_FRAMES[n]().pixels(),
      ox = (i % cols) * S,
      oy = Math.floor(i / cols) * S;
    for (let y = 0; y < S; y++)
      img.data.set(d.subarray(y * S * 4, (y + 1) * S * 4), ((oy + y) * cv.width + ox) * 4);
  });
  cx.putImageData(img, 0, 0);
  const t = tex.addCanvas(HAYRO_TEX, cv)!;
  names.forEach((n, i) => {
    const fr = t.add(n, 0, (i % cols) * S, Math.floor(i / cols) * S, S, S)!;
    fr.customPivot = true;
    fr.pivotX = HAYRO_PIVOT.x;
    fr.pivotY = HAYRO_PIVOT.y;
  });
  for (const [key, d] of Object.entries(HAYRO_ANIMS)) {
    if (scene.anims.exists(key)) scene.anims.remove(key);
    scene.anims.create({
      key,
      frames: Array.from({ length: d.n }, (_, i) => ({ key: HAYRO_TEX, frame: d.name(i) })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
  }
}

/** Boss başına süren poz (Herkes Davetli kopyası olabilir). */
const POSES = new WeakMap<object, HayroPose>();
/**
 * Sahadaki Hayro'nun karesi: saldırırken saldırının kendi saatinden (`hayroPose`), yoksa yürüyüş. Yalnız çizim:
 * simülasyona, zamanlamaya ve RNG'ye dokunmaz.
 */
export function poseHayro(e: { spr: Phaser.GameObjects.Sprite }, live: Record<string, number>, now: number) {
  const { spr } = e,
    pose = hayroPose(POSES.get(e) ?? null, live, now);
  if (pose) {
    POSES.set(e, pose);
    const f = hayroFrame(pose, now);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.texture.key !== HAYRO_TEX) spr.setTexture(HAYRO_TEX, f);
    else if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  POSES.delete(e);
  if (spr.anims.isPlaying && spr.anims.currentAnim?.key === 'kuyruk' && spr.texture.key === HAYRO_TEX) return;
  spr.play('kuyruk');
}
