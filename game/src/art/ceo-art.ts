import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Pt, type Tones } from './cel';

/**
 * CEO v2 (`gm`; Cenk 2026-12-22: "diğer bossları da çiz"): vitrin yöneticisi. Özgün çizim, gerçek kişi/marka yok.
 * Okuma anahtarı: geniş vatkalı omuz + dar bel, önü açık siyah ceket (kırmızı astar), uzun sarı kravat, geriye taranmış
 * gümüş saç, ardında kırmızı göz parlayan ince koyu gözlük, diş dolu gülüş, elinde bildirimi hiç bitmeyen telefon.
 * Sağa bakan 3/4 önden; sol kol bize yakın, sağ kol uzak (telefonu taşır).
 *
 * Kareler 72×72, ayak tabanı y=65 (`CEO_FOOT`); kare çapası oradadır (`customPivot`, bugünkü atlas karesiyle aynı:
 * ayak = düşmanın yeri), üstte kalkan kola yer kalır. Çizim `art/cel.ts`, poz = iskelet. Son ek = anlam:
 * - `` yürüyüş (8), `A` konuşarak yürüyüş (8);
 * - `M` hafta sonu maili (`mail`): yazar, gerer, telefonu havaya kaldırıp iki yana gönderir;
 * - `R` toplu bildirim (`ring`): içine kapanır, kollarını açıp patlatır;
 * - `D` atılma (`dash`): ceketini toplar, çöker, omuzla dalar, sonunda fren yapıp saçını düzeltir;
 *   `G` atılmanın kırmızı dama artgörüntüsü;
 * - `L` toplanma (`lead`): parmağı havada döner, yere basar ("buraya"); `Y` çağrı (`minions`): telefon kulakta, el çağırır.
 * Kıyafetler (`CEO_SKINS`): `gm` ve Fazla Mesai finalindeki Yönetim Kurulu `gmk1..3`; aynı pozlar, ayrı renk + yaka.
 */
const SHIRT = tones('#4a5078', '#8088a8', '#b0b9d0', '#dfe4ee', '#f8f8f6', '#ffffff');
const SKIN = tones('#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6');
const SHOE = tones('#050509', '#0c0c13', '#171822', '#282a3a', '#50566e', '#c3cbdd');
const BELT = tones('#07070b', '#101018', '#1b1c28', '#2c2e40', '#474b62', '#8890a8');
const RED = tones('#4c0a1a', '#8a1730', '#c02a42', '#ea4257', '#ff7b81', '#ffc2b8');
const GOLD = tones('#4e2c08', '#8a5410', '#c4861a', '#eeb92c', '#ffdf66', '#fff6c0');
const SILVER = tones('#2f3142', '#555a70', '#7f869c', '#abb2c3', '#d3d8e3', '#ffffff');
const CASE = tones('#05070c', '#0b0e18', '#161a28', '#262c3e', '#4a536c', '#98a4bf');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
const GLOW = '#ff2d3d',
  SCREEN = '#cfe6f8';

/** Kıyafet: aynı iskelet, ayrı renk + yaka aksesuarı (eski `gmLook` varyantlarının karşılığı). */
interface Skin {
  suit: Tones;
  /** uzak bacak (bir basamak koyu) */
  leg: Tones;
  lapel: Tones;
  lining: Tones;
  hair: Tones;
  neck: 'tie' | 'bow' | 'scarf';
  wear: Tones;
  pocket: [string, string];
  pin: [string, string];
}
export const CEO_SKINS: Record<string, Skin> = {
  // CEO: siyah takım + sarı kravat
  gm: {
    suit: tones('#050507', '#0d0d13', '#181920', '#262831', '#424554', '#7c8299'),
    leg: tones('#040406', '#0a0a0f', '#111218', '#1a1b22', '#2a2c36', '#424554'),
    lapel: tones('#030304', '#08080c', '#0f1015', '#191a21', '#30323e', '#5f6478'),
    lining: tones('#2c0510', '#4c0a1c', '#741428', '#a02238', '#c83a4c', '#ea6a70'),
    hair: SILVER,
    neck: 'tie',
    wear: GOLD,
    pocket: ['#ea4257', '#ff9a96'],
    pin: ['#ea4257', '#ffc2b8'],
  },
  // Kurul 1: bordo + gümüş kravat + altın iğne
  gmk1: {
    suit: tones('#17040b', '#2a0812', '#430f1e', '#61182c', '#8a2c42', '#c46676'),
    leg: tones('#120308', '#1f060d', '#320b17', '#481222', '#61182c', '#8a2c42'),
    lapel: tones('#0f0207', '#1f050d', '#320a17', '#4a1122', '#6e2034', '#a04a5c'),
    lining: tones('#4e2c08', '#6e420c', '#966012', '#c4861a', '#eeb92c', '#ffdf66'),
    hair: SILVER,
    neck: 'tie',
    wear: tones('#1f212c', '#3f4353', '#626779', '#858b9f', '#b4bac9', '#eceef4'),
    pocket: ['#eeb92c', '#fff0a8'],
    pin: ['#eeb92c', '#fff6c0'],
  },
  // Kurul 2: gri smokin + papyon, bembeyaz saç
  gmk2: {
    suit: tones('#17191f', '#282b34', '#3b3f4b', '#535866', '#767d8e', '#b0b8c8'),
    leg: tones('#111318', '#1e2028', '#2c2f39', '#3e424e', '#535866', '#767d8e'),
    lapel: tones('#050609', '#0d0e13', '#17191f', '#24262e', '#3f434f', '#767d8e'),
    lining: tones('#06303f', '#0b4a60', '#126c88', '#1c93b4', '#2fd0ff', '#9be8ff'),
    hair: tones('#4b4f63', '#8086a0', '#b4bacb', '#dde1ea', '#f4f5f9', '#ffffff'),
    neck: 'bow',
    wear: tones('#050609', '#0d0e14', '#191b24', '#2b2e3a', '#4d5264', '#8890a8'),
    pocket: ['#2fd0ff', '#c4f2ff'],
    pin: ['#2fd0ff', '#d8f7ff'],
  },
  // Kurul 3: lacivert + kırmızı atkı, koyu kır saç
  gmk3: {
    suit: tones('#070b1a', '#0f1730', '#1a2648', '#293a66', '#415a92', '#7e9acb'),
    leg: tones('#050814', '#0b1124', '#131c36', '#1e2b4e', '#293a66', '#415a92'),
    lapel: tones('#040713', '#0a1024', '#121a36', '#1c294c', '#30437a', '#5f79ae'),
    lining: tones('#4a5078', '#6d7596', '#9aa3bd', '#c8cfdd', '#eceef2', '#ffffff'),
    hair: tones('#1e1f2a', '#373946', '#565967', '#7a7e8d', '#a5a9b8', '#d6dae4'),
    neck: 'scarf',
    wear: tones('#3a0810', '#6a1420', '#96202e', '#bf343c', '#de5550', '#ff9a8c'),
    pocket: ['#f4f1ea', '#ffffff'],
    pin: ['#f4f1ea', '#ffffff'],
  },
};

/** Kare boyu, ayak tabanı satırı ve kare çapası (0..1): ayak = `e.y`, bugünkü atlas karesindeki gibi. */
export const CEO_SIZE = 72,
  CEO_FOOT = 65,
  CEO_PIVOT: Pt = [0.5, CEO_FOOT / CEO_SIZE];

type Eyes = 'cool' | 'flare' | 'squint' | 'slip';
type Mouth = 'grin' | 'smirk' | 'talk' | 'laugh' | 'grit' | 'oh';
type Hand = 'fist' | 'open' | 'point' | 'none';
type Screen = 'mail' | 'flash' | 'alarm' | 'back';
interface Arm {
  /** omza göre dirsek ve el */
  el: Pt;
  ha: Pt;
  hand?: Hand;
}
interface Phone {
  /** telefonu tutan el ve ele göre orta noktası */
  by: 'near' | 'far';
  at?: Pt;
  screen?: Screen;
  /** bildirim rozetinin yarıçapı */
  badge?: number;
  /** yatay tutuş */
  land?: boolean;
}
interface Pose {
  /** gövde kayması, omuzların öne eğimi, omuz çökmesi (+ ezilme, − uzama) */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  /** topuk üstünde fren: ayak ucu kalkık */
  heel?: boolean;
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  /** saç arkaya yapışmış (hız) ya da bir tutam önde (dağınık) */
  hair?: 'flat' | 'loose';
  /** kravat ucunun savrulması; `tieTop`: ceketin üstünden uçar */
  tie?: Pt;
  tieTop?: boolean;
  /** ceket eteğinin savrulması (yakın, uzak panel) */
  hem?: [Pt, Pt];
  near: Arm;
  far: Arm;
  nearBack?: boolean;
  farFront?: boolean;
  phone?: Phone;
  under?: (c: Cel) => unknown;
  after?: (c: Cel, at: { near: Pt; far: Pt; head: Pt }) => void;
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------- parçalar ----------
/** Bacak (ütü çizgili pantolon) + sivri, cilalı ayakkabı; `lift` ayağı kaldırır, diz öne kırılır. */
function leg(c: Cel, ramp: Tones, hip: Pt, foot: Pt, heel = false) {
  const [fx, lift] = foot,
    y = CEO_FOOT - lift,
    kn: Pt = [(hip[0] + fx) / 2 + 1 + lift * 0.7, (hip[1] + y - 4) / 2 - lift * 0.2];
  const id = c.limb(ramp, [
    [hip[0], hip[1], 5.2],
    [kn[0], kn[1], 4.3],
    [fx, y - 4, 3.5],
  ]);
  c.crease(id, 1, [
    [hip[0], hip[1] + 4],
    [kn[0], kn[1]],
    [fx + 0.5, y - 5],
  ]);
  c.fill(SHOE, [fx - 5, y - 5, fx + 10, y], (px, py) => {
    const t = heel ? (px - fx) * 0.35 : 0,
      nx = (px - fx - 2) / 6.6,
      ny = (py + t - y - 0.3) / (px > fx + 3 ? 3.1 : 3.9);
    return nx * nx + ny * ny <= 1 && py + t < y + 1 ? toneOf(nx * 0.7, ny * 0.95 + 0.05) : 0;
  });
  if (!heel) {
    c.line('#030305', [
      [fx - 3, y],
      [fx + 7, y],
    ]);
    // cila parıltısı
    c.px('#ffffff', fx + 3, y - 2).px('#8f99b4', fx + 4, y - 2);
  }
}

/** Ceket kolu (vatkalı omuz), gömlek manşeti + düğme, el. */
function arm(c: Cel, k: Skin, s: Pt, a: Arm, far = false) {
  const el = add(s, a.el),
    ha = add(s, a.ha),
    q = far ? 0.88 : 1,
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    at = (t: number) => mix(el, ha, Math.max(0.2, 1 - t / d));
  // manşet kolun ucunda; kol onun üstüne biner
  c.limb(SHIRT, [
    [...at(4.6), 3.4 * q],
    [...at(2.6), 3.5 * q],
  ]);
  const id = c.limb(
    k.suit,
    [
      [s[0], s[1], 6.1 * q],
      [el[0], el[1], 4.7 * q],
      [...at(5), 4.1 * q],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  // dirsek kıvrımı
  const nx = -(ha[1] - el[1]) / d,
    ny = (ha[0] - el[0]) / d;
  c.crease(id, -1, [
    [el[0] - nx * 3, el[1] - ny * 3],
    [el[0] + nx * 1, el[1] + ny * 1],
  ]);
  c.px(far ? '#c4861a' : '#ffdf66', ...at(3));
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
    c.ball(SKIN, h[0], h[1], 3.2, 3.2, { edge: 'none' });
    return;
  }
  c.ball(SKIN, h[0], h[1], 3.3, 3.2);
  if (kind === 'point')
    c.limb(SKIN, [
      [h[0] + ux * 2, h[1] + uy * 2, 1.5],
      [h[0] + ux * 8, h[1] + uy * 8, 1.25],
    ]);
  c.px('#96493f', h[0] + 1, h[1]).px('#96493f', h[0] + 1, h[1] + 2);
}

/** Gövde: astar, gömlek + kemer, yaka aksesuarı, iki ceket paneli + sivri yakalar, cep mendili, rozet. */
function torso(c: Cel, k: Skin, o: Pose, T: (x: number, y: number) => Pt) {
  const [hn, hf] = o.hem ?? [
      [0, 0],
      [0, 0],
    ],
    // etek: belden aşağısı savrulur
    N = (x: number, y: number): Pt =>
      add(T(x, y), y > 44 ? mix([0, 0], hn, Math.min(1, (y - 44) / 9)) : [0, 0]),
    F = (x: number, y: number): Pt =>
      add(T(x, y), y > 44 ? mix([0, 0], hf, Math.min(1, (y - 44) / 9)) : [0, 0]);
  // astar: panellerin arkasında, yalnız etek açılınca görünür
  c.poly(k.lining, [N(22, 42), T(46, 42), F(49.6, 53.4), T(38, 50), N(20.8, 53.4)], (x, y) =>
    toneOf((x - T(36, 0)[0]) / 17, (y - T(0, 47)[1]) / 12),
  );
  // gömlek
  const chest = T(35, 38),
    sh = c.poly(
      SHIRT,
      [T(29, 29), T(46, 29), T(47, 40), T(46, 49), T(29, 49), T(28, 40)],
      (x, y) => toneOf((x - chest[0] + 2) / 17, (y - chest[1]) / 24),
      { edge: 'none' },
    );
  c.crease(sh, -1, [T(36, 40), T(34, 44), T(35, 48)]);
  c.crease(sh, -1, [T(43, 38), T(42, 43), T(43, 48)]);
  // kemer + toka
  c.poly(BELT, [T(28, 48), T(47, 48), T(47, 51), T(28, 51)], (x) => (x < T(36, 0)[0] ? 4 : 3), {
    edge: 'none',
  });
  const bk = T(37, 48).map(Math.round) as Pt;
  c.box('#abb2c3', bk[0], bk[1], 4, 3)
    .box('#2f3142', bk[0] + 1, bk[1] + 1, 2, 1)
    .px('#ffffff', bk[0], bk[1]);
  // boyun
  const nk = c.poly(SKIN, [T(32.5, 25), T(45, 25), T(43, 32), T(39.5, 34), T(34.5, 32)], () => 2, {
    edge: 'none',
  });
  c.crease(nk, -1, [T(33, 28.5), T(40, 30), T(45, 28.5)]);
  // yaka uçları
  const collar = () => {
    c.poly(SHIRT, [T(31, 28), T(34.5, 28.4), T(39.4, 32.8), T(35.6, 36.4), T(31, 32)], () => 4, {
      cast: [0, 1],
    });
    c.poly(SHIRT, [T(46, 27.6), T(47.4, 30), T(44.8, 35.6), T(40.6, 32.8)], () => 3, { cast: [0, 1] });
  };
  if (k.neck === 'tie') {
    if (o.tieTop) collar();
    else necktie(c, k.wear, o, T, collar);
  } else {
    collar();
    // gömlek düğmeleri
    for (const y of [38, 41.5, 45]) c.px('#5d668f', ...T(39.6, y));
  }
  // ceket panelleri: ton bütün göğüs + etek hacminden
  const low = T(35, 50),
    body = (x: number, y: number) => {
      const ax = (x - chest[0] + 1) / 20,
        ay = (y - chest[1] + 0.5) / 11.5,
        bx = (x - low[0]) / 18,
        by = (y - low[1]) / 10,
        qa = ax * ax + ay * ay,
        qb = bx * bx + by * by,
        za = 13 * Math.sqrt(Math.max(0, 1 - qa)),
        zb = 9.5 * Math.sqrt(Math.max(0, 1 - qb)),
        [nx, ny, m] = za > zb || (qb > 1 && qa < qb) ? [ax, ay, qa] : [bx, by, qb],
        s = m > 0.98 ? 0.99 / Math.sqrt(m) : 1;
      return toneOf(nx * s, ny * s);
    };
  const far = c.poly(
    k.suit,
    [
      T(45, 28.6),
      T(50.5, 30),
      T(55, 33.2),
      T(53, 39),
      T(49.4, 45),
      F(50.4, 50),
      F(51.6, 54.6),
      F(45.4, 55.4),
      F(44.2, 50),
      T(44, 44),
      T(45.4, 37),
    ],
    body,
    { cast: [-1, 1] },
    true,
  );
  c.crease(far, -1, [T(52, 39), T(48.5, 42), T(46, 42.6)]);
  c.crease(far, -1, [T(48, 45), F(48.4, 50), F(49, 54)]);
  const near = c.poly(
    k.suit,
    [
      T(33, 28.4),
      T(25, 29.2),
      T(15.6, 31.6),
      T(17.4, 39),
      T(21.6, 45),
      N(20, 50),
      N(18.6, 54.8),
      N(26, 56),
      N(32.6, 55.6),
      N(34.4, 50),
      T(35, 44),
      T(33.4, 36),
    ],
    body,
    { cast: [1, 1] },
    true,
  );
  // bel kıvrımları + eteğin düşüşü
  c.crease(near, -1, [T(22.5, 43), T(27, 45.4), T(32, 45.6)]);
  c.crease(near, 1, [T(23, 42), T(27.5, 44.2), T(32, 44.4)]);
  c.crease(near, -1, [T(25, 46), N(24, 50), N(23.4, 55)]);
  c.crease(near, 1, [T(23.6, 46), N(22.4, 50), N(21.8, 54.5)]);
  c.crease(near, -1, [N(30.4, 49), N(29.8, 55)]);
  // sivri yakalar (saten): çentik yukarı bakar
  c.poly(
    k.lapel,
    [T(43.8, 28), T(47.6, 28.6), T(49.4, 32.4), T(52, 32.8), T(48.6, 38.6), T(45, 45.4), T(44.4, 38)],
    (x) => (x < T(46.6, 0)[0] ? 4 : 3),
    { cast: [0, 1] },
  );
  const lp = c.poly(
    k.lapel,
    [T(34, 28), T(29, 28.4), T(26, 32.4), T(21.8, 32), T(25.6, 38.4), T(34.2, 46), T(34.6, 38), T(33, 32)],
    (x, y) => (x + y * 0.4 < T(28.6, 34)[0] + T(0, 34)[1] * 0.4 ? 5 : 4),
    { cast: [1, 1] },
  );
  c.crease(lp, -2, [T(27, 33.4), T(30.6, 33.4)]);
  // rozet yakada, mendil cepte
  const [px, py] = T(28.4, 36).map(Math.round);
  c.box(k.pin[0], px, py, 2, 2).px(k.pin[1], px, py);
  const [mx, my] = T(22, 39.6).map(Math.round);
  c.stamp(mx, my, ['..P.', '.pPp', 'dddd'], { p: k.pocket[0], P: k.pocket[1], d: '#05050a' });
  // hızda etek içi döner, astar görünür
  flap(c, k, hn, [N(35, 43), N(34.6, 50), N(32.8, 55.4)], -1);
  flap(c, k, hf, [F(44, 43), F(44, 50), F(45.2, 55.2)], 1);
  if (k.neck === 'tie' && o.tieTop) necktie(c, k.wear, o, T);
  if (k.neck === 'bow') bowtie(c, k.wear, T);
  if (k.neck === 'scarf') scarf(c, k.wear, o, T);
}

/** Savrulan panelin ön kenarından içeri kıvrılan astar şeridi; savrulma küçükse yok. */
function flap(c: Cel, k: Skin, h: Pt, [a, b, d]: [Pt, Pt, Pt], s: number) {
  const w = Math.min(6, Math.hypot(h[0], h[1]) * 0.55);
  if (w < 2.4) return;
  c.poly(k.lining, [a, b, d, [d[0] + s * w, d[1] - 0.4], [b[0] + s * w * 0.8, b[1]]], (x) =>
    Math.abs(x - b[0]) < w * 0.4 ? 4 : 3,
  );
}

/** Bükülen kumaş şerit a → b → e: genişlik yarıları `w`, `tip` uç sivriliği; yana savrulunca da eni korunur. */
function ribbon(c: Cel, ramp: Tones, a: Pt, b: Pt, e: Pt, w: [number, number, number], tip: number) {
  const n = (p: Pt, q: Pt): Pt => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    },
    p1 = n(a, b),
    p2 = n(b, e),
    pm = n(a, e),
    side = (q: Pt, d: Pt, k: number): Pt => [q[0] + d[0] * k, q[1] + d[1] * k],
    end: Pt = [e[0] - p2[1] * tip, e[1] + p2[0] * tip];
  c.poly(
    ramp,
    [
      side(a, p1, w[0]),
      side(b, pm, w[1]),
      side(e, p2, w[2]),
      end,
      side(e, p2, -w[2]),
      side(b, pm, -w[1]),
      side(a, p1, -w[0]),
    ],
    (x, y) => {
      // şeridin ekseninden uzaklık (yakın parça), ışık sol üst
      const near = Math.hypot(x - a[0], y - a[1]) < Math.hypot(b[0] - a[0], b[1] - a[1]),
        d = near ? p1 : p2,
        u = (x - b[0]) * d[0] + (y - b[1]) * d[1];
      return u < -1 ? 5 : u < 0.4 ? 4 : u < 1.8 ? 3 : 2;
    },
    { cast: [1, 1] },
  );
  return end;
}

/** Uzun kravat: düğüm yakada, gövde + uç gövdeyi geriden izler (hızda omuza savrulur). */
function necktie(c: Cel, ramp: Tones, o: Pose, T: (x: number, y: number) => Pt, collar?: () => void) {
  const [tx, ty] = o.tie ?? [0, 0],
    K = T(39.6, 34),
    M = add(T(39.8, 40), [tx * 0.42, ty * 0.35]),
    E = add(T(40, 44.2), [tx, ty]);
  ribbon(c, ramp, K, M, E, [1.4, 2.5, 3.2], 3);
  collar?.();
  c.poly(
    ramp,
    [
      [K[0] - 2.6, K[1] - 3],
      [K[0] + 2.8, K[1] - 3],
      [K[0] + 1.5, K[1] + 1.2],
      [K[0] - 1.3, K[1] + 1.2],
    ],
    (x) => (x < K[0] - 0.6 ? 5 : x < K[0] + 1 ? 4 : 2),
  );
}
function bowtie(c: Cel, ramp: Tones, T: (x: number, y: number) => Pt) {
  const [x, y] = T(39.8, 34.6);
  for (const s of [-1, 1])
    c.poly(
      ramp,
      [
        [x, y - 0.8],
        [x + s * 5.4, y - 3.4],
        [x + s * 6, y + 0.4],
        [x + s * 5.2, y + 3.6],
        [x, y + 1.2],
      ],
      (_, b) => (b < y - 0.6 ? 5 : b < y + 1 ? 4 : 3),
    );
  c.ball(ramp, x, y, 1.9, 2.2);
}
/** Atkı: boyna dolanır, iki ucu yakaların üstünden iner; uçlar kravat gibi savrulur. */
function scarf(c: Cel, ramp: Tones, o: Pose, T: (x: number, y: number) => Pt) {
  const [tx, ty] = o.tie ?? [0, 0];
  for (const [x0, x1, y1, f] of [
    [44.4, 45.2, 45.5, 0.8],
    [33.6, 32.2, 49.5, 1],
  ]) {
    const a = T(x0, 31),
      b = add(T((x0 + x1) / 2, 40), [tx * 0.4 * f, ty * 0.35 * f]),
      e = add(T(x1, y1), [tx * f, ty * f]);
    ribbon(c, ramp, a, b, e, [2.5, 2.8, 3.1], 0);
    // saçak
    const l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1,
      ux = (e[0] - b[0]) / l,
      uy = (e[1] - b[1]) / l;
    for (const d of [-2, 0, 2]) c.px('#de5550', e[0] + ux * 1.2 - uy * d, e[1] + uy * 1.2 + ux * d);
  }
  c.limb(ramp, [
    [...T(31.4, 29.6), 2.4],
    [...T(38, 32.6), 2.9],
    [...T(46, 29.6), 2.3],
  ]);
}

/** Baş: köşeli çene, geriye taranmış saç, ince koyu gözlük (ardında kırmızı göz), burun, gülüş. */
function headOf(c: Cel, k: Skin, hx: number, hy: number, o: Pose) {
  const U = (u: number, v: number): Pt => [hx + u, hy + v],
    R = (u: number, v: number): Pt => [Math.round(hx) + u, Math.round(hy) + v];
  const skull = (x: number, y: number) => {
    const ax = (x - hx) / 9.8,
      ay = (y - hy + 1) / 10.4,
      bx = (x - hx - 1.4) / 8.6,
      bb = (y - hy - 4.6) / 8,
      q = ax * ax + ay * ay,
      r = Math.abs(bx) ** 3 + Math.abs(bb) ** 3;
    if (q > 1 && r > 1) return 0;
    return q <= 1 && (r > 1 || y < hy + 3)
      ? toneOf(ax * 0.94, ay * 0.88)
      : toneOf(bx * 0.9, Math.max(-0.7, bb * 0.6 + 0.05));
  };
  const box: [number, number, number, number] = [hx - 12, hy - 13, hx + 13, hy + 14];
  const id = c.fill(SKIN, box, skull, { cast: [0, 2] });
  // alnın gölgesi (kaşın üstü) ve çökük yanak
  c.crease(id, -1, [U(0, -5), U(9, -5)]);
  c.crease(id, -1, [U(-3, 6), U(-1, 9), U(1, 11)]);
  c.crease(id, -1, [U(4, 11), U(5, 12)]);
  // kulak
  c.ball(SKIN, ...U(-4.8, 2), 2.3, 3.2);
  c.px('#96493f', ...R(-5, 2)).px('#96493f', ...R(-5, 3));
  // saç: alından enseye geriye taranmış; hızda arkaya yapışır
  const flat = o.hair === 'flat',
    hr = c.poly(
      k.hair,
      flat
        ? [
            U(7.4, -6.6),
            U(5, -9.8),
            U(-1, -11.4),
            U(-8, -10.6),
            U(-16.6, -10),
            U(-11, -7),
            U(-17, -4.4),
            U(-11, -3),
            U(-14.4, 1.6),
            U(-9.6, 1.6),
            U(-10.4, 5.4),
            U(-6.8, 3),
            U(-6.4, -0.8),
            U(-3.8, -0.4),
            U(-3.4, -4),
            U(1, -6.6),
          ]
        : [
            U(7.8, -6.4),
            U(7, -10.6),
            U(1.4, -13),
            U(-4.8, -12.2),
            U(-9.4, -9),
            U(-11.6, -4),
            U(-11.6, 1.4),
            U(-11.4, 5),
            U(-13.2, 8.6),
            U(-8.4, 7.2),
            U(-6.6, 3.4),
            U(-6.6, -0.6),
            U(-3.8, 0.2),
            U(-3.4, -3.8),
            U(1, -6.4),
          ],
      (x, y) => Math.min(4, toneOf((x - hx + 1) / 12.5, (y - hy + 1) / 13)),
      { cast: [0, 1] },
      true,
    );
  // tarak izleri: alından enseye kesintisiz yaylar, aralarında tek parıltı şeridi
  for (const [d, r] of [
    [-1, 1],
    [1, 2.2],
    [1, 3],
    [-2, 4.2],
    [-2, 7.2],
  ])
    c.crease(hr, d, [
      U(6.4 - r * 0.5, -9.4 + r * 0.5),
      U(1, -11.8 + r),
      U(-4.6 + r * 0.1, -10.8 + r),
      U(-8.4 + r * 0.3, -7.4 + r),
      U(-10.2 + r * 0.42, -2 + r * 0.6),
      ...(d < 0 ? [U(-9.6 + r * 0.35, 4)] : []),
    ]);
  if (o.hair === 'loose')
    c.limb(
      k.hair,
      [
        [...U(5, -9.6), 1.3],
        [...U(9.6, -9), 1.1],
        [...U(11, -5), 0.9],
      ],
      { edge: 'all' },
    );
  glasses(c, R, o.eyes ?? 'cool', id);
  // burun
  const [ox, oy] = R(0, 0);
  c.limb(
    SKIN,
    [
      [ox + 8.2, oy + 1.4, 1.1],
      [ox + 10.6, oy + 3.8, 1.8],
    ],
    { edge: 'shade' },
  );
  c.px('#5e2a30', ox + 10, oy + 5)
    .px('#ffe7c6', ox + 9, oy + 2)
    .px('#ffe7c6', ox + 10, oy + 3);
  mouth(c, R, o.mouth ?? 'grin');
}

/** camlar: k cam, h yansıma, r/R kırmızı göz (içe eğik), W akkor */
const LENS: Record<Exclude<Eyes, 'slip'>, [string[], string[]]> = {
  cool: [
    ['kkkkkkkk', 'khkrrkkk', 'kkhkrRkk', '.kkkkkk.'],
    ['kkk', 'kkr', 'kRk', 'kkk'],
  ],
  squint: [
    ['kkkkkkkk', 'khkkkkkk', 'kkrrrRkk', '.kkkkkk.'],
    ['kkk', 'kkk', 'Rrr', 'kkk'],
  ],
  flare: [
    ['kkkkkkkk', 'krRWWRrk', 'kkrRWWRk', '.kkrrrk.'],
    ['kkk', 'RWR', 'WRr', 'rrk'],
  ],
};
function glasses(c: Cel, R: (u: number, v: number) => Pt, e: Eyes, face: number) {
  const [ox, oy] = R(0, 0),
    K = '#07080e',
    slip = e === 'slip',
    key = { k: K, h: '#8d9bbd', r: GLOW, R: '#ff7a78', W: '#ffffff' };
  if (slip) {
    // gözlük burnun ucuna kaymış: üstünden bakan şaşkın gözler
    c.stamp(ox, oy - 4, ['.WWWW.', 'WWKKWW', 'WWKKWW'], { W: '#ffffff', K: '#17131c' });
    c.stamp(ox + 8, oy - 4, ['WW', 'KK', 'KK'], { W: '#ffffff', K: '#17131c' });
    c.line(K, [R(-1, 0), R(-4, -1)]);
    c.stamp(ox - 1, oy - 1, ['kkkkkkkk', 'khkkkkkk', '.kkkkkk.'], key).stamp(
      ox + 8,
      oy - 1,
      ['kkk', 'hkk', 'kk.'],
      key,
    );
    c.px(K, ox + 7, oy - 1);
  } else {
    c.line(K, [R(-2, -3), R(-4, -2)]);
    c.stamp(ox - 1, oy - 3, LENS[e][0], key).stamp(ox + 8, oy - 3, LENS[e][1], key);
    c.px(K, ox + 7, oy - 3);
  }
  // kaş: kalın, iç uç aşağı; şaşkınken yukarı
  const b = slip ? -1 : 1;
  for (const [v, col] of [
    [0, '#8d93a8'],
    [1, '#3c3f52'],
  ] as [number, string][])
    c.line(col, [R(-1, -6 - b - (slip ? 1 : 0) + v), R(6, -6 + b - (slip ? 2 : 0) + v)]);
  c.line('#3c3f52', slip ? [R(8, -7), R(10, -6)] : [R(8, -4), R(10, -5)], face);
}

const MOUTHS: Record<Mouth, string[]> = {
  // geniş gülüş: iki uç yukarı, diş sıraları
  grin: ['d.........d', 'ddwwtwwtwdd', '.dwwtwwtwd.', '..ddddddd..'],
  smirk: ['..........d', 'd.......dd.', '.ddddddd...'],
  talk: ['.dddddddd..', '.dwwtwwtwd.', '.drrrrrrrd.', '..dppppdd..'],
  laugh: ['dddddddddd', 'dwwtwwtwwd', 'drrrrrrrrd', 'drrpppprrd', '.dppppppd.', '..dddddd..'],
  grit: ['ddddddddddd', 'dwtwtwtwtwd', 'dtwtwtwtwtd', '.ddddddddd.'],
  oh: ['...dddd....', '..drrrrd...', '..drrrrd...', '...dddd....'],
};
function mouth(c: Cel, R: (u: number, v: number) => Pt, m: Mouth) {
  const [x, y] = R(-1, 6);
  c.stamp(x, y, MOUTHS[m], { d: '#33090f', w: '#fffdf6', t: '#c3cfdc', r: '#6a1420', p: '#d8606a' });
  // yanak kıvrımı
  if (m !== 'oh') c.line('#c67458', [R(-2, 4), R(-3, 6), R(-3, 8)]);
}

/** Telefon 11×17 (yatayda 17×11): çerçeve, parlak ekran, zarf, köşesinden taşan kırmızı bildirim rozeti. */
function phone(c: Cel, x: number, y: number, p: Phone) {
  const w = p.land ? 17 : 11,
    h = p.land ? 11 : 17,
    x0 = Math.round(x - w / 2),
    y0 = Math.round(y - h / 2);
  c.fill(
    CASE,
    [x0, y0, x0 + w - 1, y0 + h - 1],
    (a, b) => {
      const ex = a < x0 + 1 || a > x0 + w - 1,
        ey = b < y0 + 1 || b > y0 + h - 1;
      return a > x0 && a < x0 + w && b > y0 && b < y0 + h && !(ex && ey)
        ? b < y0 + 1 || a < x0 + 1
          ? 5
          : 3
        : 0;
    },
    { cast: [-1, 2] },
  );
  const sx = x0 + 1,
    sy = y0 + 1,
    sw = w - 2,
    sh = h - 2,
    m = p.screen ?? 'mail';
  if (m === 'back') {
    // kulakta: arka kapak + kamera
    c.box('#3a4258', x0 + 2, y0 + 2, 4, 4)
      .box('#0b0e18', x0 + 2, y0 + 2, 2, 2)
      .px('#98a4bf', x0 + 2, y0 + 2);
    c.px('#0b0e18', x0 + 5, y0 + 5).px('#cfe6f8', x0 + 5, y0 + 2);
  } else c.box(m === 'flash' ? '#ffffff' : m === 'alarm' ? '#ea4257' : SCREEN, sx, sy, sw, sh);
  if (m !== 'flash' && m !== 'back') {
    const al = m === 'alarm';
    c.box(al ? '#8a1730' : '#7fa9c9', sx, sy, sw, 2).box(al ? '#ff9a96' : '#f4fbff', sx, sy + 2, 1, sh - 2);
    // zarf (hafta sonu maili)
    const ex = sx + (sw >> 1) - 3,
      ey = sy + (sh >> 1) - (p.land ? 1 : 2);
    c.stamp(ex, ey, ['ewwwwwe', 'wewwwew', 'wweweww', 'wwwrwww', 'wwwwwww', 'sssssss'], {
      w: '#ffffff',
      e: al ? '#8a1730' : '#4a6282',
      r: GLOW,
      s: al ? '#8a1730' : '#7fa9c9',
    });
    if (!p.land)
      c.line(al ? '#ff9a96' : '#93b7d3', [
        [sx + 1, sy + sh - 3],
        [sx + sw - 2, sy + sh - 3],
      ]);
  }
  const r = p.badge ?? 2.6;
  if (r > 0) {
    const bx = x0 + w - 0.5,
      by = y0 + 1.5;
    c.ball(RED, bx, by, r, r);
    c.line('#ffffff', [
      [bx - 0.5, by - r * 0.45],
      [bx - 0.5, by + r * 0.45],
    ]);
  }
  return [x0, y0, w, h] as const;
}
/** Telefonu kavrayan parmaklar: solda başparmak, sağda üç uç. */
function grip(c: Cel, [x0, y0, w, h]: readonly [number, number, number, number], p: Phone) {
  if (p.screen === 'back') {
    // kulakta: parmaklar arka kapağı sarar
    for (const v of [9.4, 6.8, 4.2, 1.8])
      c.limb(SKIN, [
        [x0 - 0.4, y0 + h - v, 1.45],
        [x0 + 5.6 - (v < 3 ? 1.4 : 0), y0 + h - v - 0.6, 1.3],
      ]);
    return;
  }
  if (p.land) {
    c.limb(SKIN, [
      [x0 + 1, y0 + h - 3, 1.9],
      [x0 + 1, y0 + h - 0.5, 2.1],
    ]);
    return;
  }
  c.limb(SKIN, [
    [x0 + 0.5, y0 + h - 1, 2],
    [x0 + 1.5, y0 + h - 6, 1.4],
  ]);
  for (const v of [2, 4.4, 6.8])
    c.limb(
      SKIN,
      [
        [x0 + w - 0.6, y0 + h - v, 1.35],
        [x0 + w + 0.4, y0 + h - v, 1.35],
      ],
      { edge: 'all' },
    );
}

// ---------- kompozisyon ----------
function draw(k: Skin, o: Pose): Cel {
  const c = new Cel(CEO_SIZE, CEO_SIZE),
    X = o.x ?? 0,
    Y = o.y ?? 0,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0;
  const T = (x: number, y: number): Pt => {
    const q = Math.max(0, (51 - y) / 20);
    return [x + X + ln * q, y + Y + sq * q];
  };
  const [nf, ff] = o.feet,
    mid = (nf[0] + ff[0]) / 2 + 1,
    half = Math.min(33 - Math.abs(mid - 36), Math.max(17, Math.abs(ff[0] - nf[0]) / 2 + 10));
  c.ball(SHADOW, mid, CEO_FOOT + 2.6, half, 2.6);
  o.under?.(c);
  const sn = T(18.8, 35.2),
    sf = T(51, 35.6),
    hd = o.head ?? [0, 0],
    // baş tam piksele oturur (titreme yok)
    H: Pt = [Math.round(38 + X + ln * 1.22 + hd[0]), Math.round(17.5 + Y + sq * 1.15 + hd[1])];
  const nearHa = add(sn, o.near.ha),
    farHa = add(sf, o.far.ha),
    ph = o.phone,
    tel = () => {
      if (!ph) return;
      const h = ph.by === 'near' ? nearHa : farHa,
        [dx, dy] = ph.at ?? [0.5, -6.5];
      grip(c, phone(c, h[0] + dx, h[1] + dy, ph), ph);
    };
  if (!o.farFront) arm(c, k, sf, o.far, true);
  leg(c, k.leg, [41.5 + X, 50 + Y], ff, o.heel);
  leg(c, k.suit, [30 + X, 50 + Y], nf, o.heel);
  torso(c, k, o, T);
  if (o.nearBack) arm(c, k, sn, o.near);
  headOf(c, k, H[0], H[1], o);
  if (o.farFront) arm(c, k, sf, o.far, true);
  if (ph?.by === 'far') tel();
  if (!o.nearBack) arm(c, k, sn, o.near);
  if (ph?.by === 'near') tel();
  o.after?.(c, { near: nearHa, far: farHa, head: H });
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş iskeleti (`f`/8): uzun adım, omuz devirir; ceket eteği, kravat, baş ve telefon gövdeyi bir kare geriden izler. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    bob = (n: number) => [0, 1, 0, -1][(n + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  return {
    x: Math.round(-1.2 * sw),
    y: b,
    sq: b > 0 ? 1 : b < 0 ? -0.6 : 0,
    lean: 1,
    feet: [
      [32 + 8 * co, co < 0.95 && sw < -0.1 ? Math.round(-4 * sw) : 0],
      [40.5 - 8 * co, sw > 0.1 ? Math.round(4 * sw) : 0],
    ],
    head: [sw * 0.5, lag * 0.6 - b * 0.4],
    tie: [-1.6 * co - 0.8, -lag],
    hem: [
      [-1.6 * co - 1, -lag * 0.9],
      [1.4 * co, -lag * 0.7],
    ],
    near: { el: [-4 - 2.2 * co, 9], ha: [-1.5 - 7 * co, 18 - 1.6 * Math.abs(co)] },
    far: { el: [6.4, 8.6], ha: [9, -1.5 + lag * 0.8], hand: 'fist' },
    phone: { by: 'far', badge: f % 4 < 2 ? 3.2 : 2.5 },
    eyes: 'cool',
    mouth: 'grin',
  };
}
const walkF = (k: Skin, f: number) => draw(k, stride(f));

/** Konuşarak yürüyüş: aynı adım, yakın el vizyon anlatır (açık avuç), ağız durmaz. */
function talkF(k: Skin, f: number): Cel {
  const s = stride(f),
    u = Math.sin((f / 8) * TAU * 2);
  return draw(k, {
    ...s,
    near: { el: [-7, 5 + u * 0.6], ha: [-10 + u * 1.5, -5 - u * 2.4], hand: 'open' },
    mouth: (['talk', 'grin', 'laugh', 'talk'] as const)[f % 4],
  });
}

const FEET: [Pt, Pt] = [
  [28, 0],
  [45, 0],
];
/** Yürürken yapılan saldırılarda ayak: `f` karesinin adımı (kayarak durmasın diye). */
const step = (f: number): Pose['feet'] => stride(f).feet;

/** Hafta sonu maili: yazar, telefonu geri çeker, iki yana gönderir (mermiler sol ve sağ üste çıkar). */
function mailF(k: Skin, f: number): Cel {
  // telefon göğüs önünde, yakın elin parmağı ekranda
  const type = (dy: number, badge: number): Partial<Pose> => ({
    farFront: true,
    far: { el: [3, 9], ha: [-1, 7] },
    phone: { by: 'far', badge },
    near: { el: [1, 9], ha: [20, 3 + dy], hand: 'point' },
    head: [1, 1.5],
  });
  const P: (Partial<Pose> & { feet: Pose['feet'] })[] = [
    { y: 1, sq: 0.8, lean: 1, feet: step(0), mouth: 'smirk', ...type(0, 2.6) },
    { y: 1, sq: 1, lean: 1.5, feet: step(1), mouth: 'grin', eyes: 'squint', ...type(-2, 3.4) },
    { y: 1, sq: 1, lean: 1.5, feet: step(2), mouth: 'grin', eyes: 'squint', ...type(0.5, 4.2) },
    // gerilir: çöker, telefonu göğsüne çeker, yakın kol geride
    {
      x: -1,
      y: 4,
      sq: 2.6,
      lean: -1,
      feet: [
        [25, 0],
        [48, 0],
      ],
      tie: [-1, 1],
      hem: [
        [-2, 0],
        [2, 0],
      ],
      farFront: true,
      far: { el: [4, 10], ha: [-3, 11] },
      phone: { by: 'far', badge: 5 },
      near: { el: [-9, 6], ha: [-10, 15] },
      eyes: 'flare',
      mouth: 'grit',
    },
    // vuruş: telefon tepede, ekran patlar, iki iz
    {
      x: -3,
      y: -1,
      sq: -2,
      lean: 1,
      feet: [
        [26, 1],
        [44, 0],
      ],
      tie: [-7, -5],
      hem: [
        [-5, -5],
        [4, -4],
      ],
      far: { el: [8, -4], ha: [10, -13] },
      phone: { by: 'far', at: [0.5, -5], screen: 'flash', badge: 0 },
      near: { el: [-8, 6], ha: [-9.5, 13.5], hand: 'open' },
      eyes: 'flare',
      mouth: 'laugh',
      under: (c) => sendFlash(c, 59, 17, true),
    },
    {
      x: -3,
      y: 0,
      sq: -1,
      lean: 1,
      feet: FEET,
      tie: [-4, -2],
      hem: [
        [-3, -2],
        [3, -2],
      ],
      far: { el: [8, -3], ha: [10, -12] },
      phone: { by: 'far', at: [0.5, -5], badge: 0 },
      near: { el: [-8, 7], ha: [-9.5, 15], hand: 'open' },
      mouth: 'laugh',
      under: (c) => sendFlash(c, 59, 18, false),
    },
    {
      y: 1,
      sq: 0.8,
      lean: 1,
      feet: step(3),
      tie: [2, 0],
      far: { el: [6, 6], ha: [9, -5] },
      phone: { by: 'far', badge: 1.6 },
      near: { el: [-6, 8], ha: [-7, 17] },
      mouth: 'grin',
    },
  ];
  return draw(k, { near: { el: [0, 0], ha: [0, 0] }, far: { el: [0, 0], ha: [0, 0] }, ...P[f] });
}
/** Gönderme patlaması: telefonun çevresinde 8 kısa ışın; ikinci karede uçları dağılır. */
function sendFlash(c: Cel, x: number, y: number, full: boolean) {
  c.light((px, py) => {
    const dx = Math.abs(px - x) - 2,
      dy = Math.abs(py - y) - 5,
      d = Math.hypot(Math.max(0, dx), Math.max(0, dy)),
      a = (Math.atan2(py - y, px - x) / TAU) * 12 + 12.5,
      e = Math.abs(a - Math.floor(a) - 0.5) * Math.hypot(px - x, py - y) * 0.52;
    if (d < (full ? 6 : 10) || d > (full ? 13 : 14) || e > (full ? 1.3 : 0.8)) return null;
    return e < 0.7 && full ? '#ffffff' : '#ff7b81';
  });
}

/** Toplu bildirim: içine kapanır, telefon göğsünde titrer; kollarını açınca ceketi açılır, ışın halkası patlar. */
function ringF(k: Skin, f: number): Cel {
  const hug = (dx: number, badge: number): Partial<Pose> => ({
    farFront: true,
    far: { el: [3, 10], ha: [-14 + dx, 7] },
    phone: { by: 'far', at: [1, 1], screen: 'alarm', badge },
    near: { el: [-4, 10], ha: [13 + dx, 14] },
    hem: [
      [2, 0],
      [-2, 0],
    ],
  });
  const P: (Partial<Pose> & { feet: Pose['feet'] })[] = [
    { y: 2, sq: 1.6, lean: 1, head: [0, 1], feet: step(0), mouth: 'smirk', eyes: 'squint', ...hug(0, 3) },
    {
      y: 4,
      sq: 2.6,
      lean: 2,
      head: [0, 1],
      feet: [
        [26, 0],
        [47, 0],
      ],
      mouth: 'grit',
      eyes: 'squint',
      ...hug(-1, 3.8),
    },
    {
      y: 5,
      sq: 3,
      lean: 2,
      head: [0, 1],
      feet: [
        [26, 0],
        [47, 0],
      ],
      mouth: 'grit',
      eyes: 'flare',
      ...hug(1, 4.6),
    },
    // patlama
    {
      y: -1,
      sq: -1.4,
      lean: -1,
      head: [-1, 0],
      feet: [
        [23, 0],
        [50, 0],
      ],
      tie: [5, -6],
      hem: [
        [-9, -7],
        [9, -7],
      ],
      near: { el: [-6, -7], ha: [-10, -17], hand: 'open' },
      far: { el: [8, -3], ha: [9.5, -10] },
      phone: { by: 'far', at: [0, -6], screen: 'alarm', badge: 4.4 },
      eyes: 'flare',
      mouth: 'laugh',
      under: (c) => burst(c, 35, 36, true),
    },
    {
      y: 1,
      sq: -0.4,
      lean: -1,
      head: [-1, 0],
      feet: [
        [23, 0],
        [50, 0],
      ],
      tie: [2, -2],
      hem: [
        [-6, -3],
        [6, -3],
      ],
      near: { el: [-7, -5], ha: [-11, -14], hand: 'open' },
      far: { el: [8, -2], ha: [10, -8] },
      phone: { by: 'far', at: [0, -6], screen: 'alarm', badge: 3.8 },
      eyes: 'flare',
      mouth: 'laugh',
      under: (c) => burst(c, 35, 37, false),
    },
    {
      y: 2,
      sq: 1,
      lean: 1,
      feet: step(3),
      tie: [-1, 1],
      hem: [
        [-1, 1],
        [1, 1],
      ],
      near: { el: [-5, 9], ha: [6, 12], hand: 'open' },
      far: { el: [6, 8], ha: [9, 0] },
      phone: { by: 'far', badge: 2 },
      mouth: 'grin',
    },
  ];
  return draw(k, { near: { el: [0, 0], ha: [0, 0] }, far: { el: [0, 0], ha: [0, 0] }, ...P[f] });
}
/** 12 yöne ışın (mermi sayısı kadar), figürün arkasında; dışa incelen kamalar, uçta kesik. */
function burst(c: Cel, x: number, y: number, full: boolean) {
  c.light((px, py) => {
    const d = Math.hypot(px - x, py - y),
      a = (Math.atan2(py - y, px - x) / TAU) * 12 + 12,
      e = Math.abs(a - Math.floor(a) - 0.5) * d * 0.52,
      w = full ? 2.9 - d * 0.03 : 1.2;
    // dik ışın yok: bacak arasında çubuk, başın üstünde boynuz gibi okunuyordu
    if (Math.abs(px - x) < Math.abs(py - y) * 0.6) return null;
    if (d < (full ? 16 : 27) || d > (full ? 35 : 33) || e > w) return null;
    return e < w * 0.45 ? '#ffffff' : d < 27 ? '#ffc2b8' : '#ff5d6c';
  });
}

/** Atılma: ceketini toplar, çöker, omuzla dalar (4–7 koşu), fren yapar, saçını düzeltir. */
function dashF(k: Skin, f: number): Cel {
  // telefon koltuk altında (düşürmez)
  const tuck: Partial<Pose> = {
    farFront: true,
    far: { el: [2, 9], ha: [-9, 10] },
    phone: { by: 'far', at: [-1, -2], land: true, badge: 2.6 },
  };
  const run = (i: number): Partial<Pose> & { feet: Pose['feet'] } => ({
    ...tuck,
    x: -7,
    y: 2 + [1, 0, 1, 0][i],
    lean: 12,
    sq: 2,
    head: [1, 2],
    hair: 'flat',
    eyes: 'flare',
    mouth: 'grit',
    feet: (
      [
        [
          [10, 7],
          [49, 0],
        ],
        [
          [22, 7],
          [38, 0],
        ],
        [
          [46, 0],
          [14, 7],
        ],
        [
          [33, 0],
          [26, 7],
        ],
      ] as Pose['feet'][]
    )[i],
    tieTop: true,
    tie: [
      [-20, -9],
      [-21, -6],
      [-20, -10],
      [-21, -7],
    ][i] as Pt,
    hem: [
      [
        [-8, -4],
        [-4, -3],
      ],
      [
        [-9, -2],
        [-4, -2],
      ],
    ][i % 2] as [Pt, Pt],
    near: { el: [-1, 10], ha: [12, 9] },
    under: (c) => speed(c, i),
  });
  const P: (Partial<Pose> & { feet: Pose['feet'] })[] = [
    // 0 ceketini çekiştirir, telefonu indirir
    {
      y: 1,
      sq: 0.6,
      lean: 0,
      feet: FEET,
      mouth: 'smirk',
      ...tuck,
      near: { el: [-3, 10], ha: [13, 12] },
    },
    // 1 geri yaslanır, ön ayak kalkar
    {
      ...tuck,
      x: -2,
      y: 1,
      lean: -4,
      feet: [
        [24, 0],
        [47, 5],
      ],
      tie: [3, 0],
      eyes: 'squint',
      mouth: 'grit',
      near: { el: [-8, 6], ha: [-9, 15] },
    },
    // 2–3 çöker: omuz önde, arka ayak yeri eşeler
    {
      ...tuck,
      x: -4,
      y: 5,
      lean: 5,
      sq: 3.4,
      head: [0, 2],
      feet: [
        [15, 0],
        [46, 0],
      ],
      tie: [-3, 1],
      hem: [
        [-4, -1],
        [-1, 0],
      ],
      eyes: 'squint',
      mouth: 'grit',
      near: { el: [-9, 4], ha: [-13, 11] },
      under: (c) => dust(c, 9, 0),
    },
    {
      ...tuck,
      x: -6,
      y: 6,
      lean: 6,
      sq: 4,
      head: [0, 3],
      feet: [
        [13, 0],
        [46, 0],
      ],
      tie: [-4, 1],
      hem: [
        [-5, -2],
        [-1, 0],
      ],
      eyes: 'flare',
      mouth: 'grit',
      near: { el: [-8, 2], ha: [-12, 8.5] },
      under: (c) => dust(c, 7, 1),
    },
    run(0),
    run(1),
    run(2),
    run(3),
    // 8 fren: topuklar yerde, gövde geride, gözlük kaymış, saç dağınık
    {
      x: 0,
      y: 3,
      lean: -6,
      sq: 1,
      head: [2, 1],
      feet: [
        [40, 0],
        [55, 0],
      ],
      tieTop: true,
      heel: true,
      tie: [14, -9],
      hem: [
        [7, -4],
        [9, -5],
      ],
      hair: 'loose',
      eyes: 'slip',
      mouth: 'oh',
      near: { el: [-6, -5], ha: [-7, -14], hand: 'open' },
      far: { el: [9, -2], ha: [13, -11] },
      phone: { by: 'far', at: [0, -6], badge: 3 },
      under: (c) => dust(c, 58, 2),
    },
    // 9 saçını geriye tarar
    {
      x: 0,
      y: 1,
      lean: 0,
      sq: 0.6,
      feet: FEET,
      tie: [-2, 0],
      eyes: 'cool',
      mouth: 'smirk',
      near: { el: [-6, -10], ha: [9, -25], hand: 'none' },
      far: { el: [6.4, 8.6], ha: [9, -0.5] },
      phone: { by: 'far', badge: 2.6 },
      after: (c, { head: [hx, hy] }) => {
        // saçı arkaya tarayan el: avuç arkada, parmaklar tepede
        c.ball(SKIN, hx - 9, hy - 8.5, 3.2, 3.2);
        for (const [u, v] of [
          [-2.4, -12.4],
          [-1, -9.8],
          [-2.6, -7.2],
        ])
          c.limb(SKIN, [
            [hx - 7.6, hy - 9.4, 1.5],
            [hx + u, hy + v, 1.35],
          ]);
      },
    },
  ];
  return draw(k, { near: { el: [0, 0], ha: [0, 0] }, far: { el: [0, 0], ha: [0, 0] }, ...P[f] });
}
/** Atılma artgörüntüsü: koşu karesinin kırmızı dama silueti, üç karede seyrelir (yarı saydamlık yok). */
function ghostF(k: Skin, f: number): Cel {
  const d = dashF(k, 5).pixels(),
    c = new Cel(CEO_SIZE, CEO_SIZE),
    solid = (x: number, y: number) =>
      y <= CEO_FOOT && d[(y * CEO_SIZE + x) * 4 + 3] > 0 && !(x < 22 && d[(y * CEO_SIZE + x) * 4] > 200);
  return c.light((px, py) => {
    const x = Math.floor(px),
      y = Math.floor(py);
    if (!solid(x, y) || (x + y) % 2 || (f > 0 && y % 2) || (f > 1 && x % 4)) return null;
    return f ? '#c02a42' : '#ea4257';
  });
}
/** Hız çizgileri: gövdenin arkasında yatay, kareden kareye kayar. */
function speed(c: Cel, i: number) {
  const L: [number, number, number][] = [
    [22, 1, 20],
    [30, 3, 15],
    [38, 1, 18],
    [46, 4, 13],
    [54, 1, 14],
  ];
  c.light((x, y) => {
    for (const [ly, x0, w] of L) {
      const s = ((ly * 7 + i * 5) % 9) - 2,
        e = Math.abs(y - ly - 0.5);
      if (x > x0 + s && x < x0 + s + w && e < 1) return e < 0.6 && x > x0 + s + 3 ? '#ffffff' : '#ff7b81';
    }
    return null;
  });
}
/** Toz bulutu (ayak dibinde, figürün arkasında): `lv` büyür. */
function dust(c: Cel, x: number, lv: number) {
  const B: [number, number, number][] = [
    [x, CEO_FOOT - 1, 2.4 + lv * 0.6],
    [x - 3 - lv, CEO_FOOT - 3 - lv, 1.6 + lv * 0.5],
    [x + 4, CEO_FOOT - 2, 1.4 + lv * 0.5],
  ];
  c.light((px, py) => {
    for (const [bx, by, r] of B) {
      const d = Math.hypot(px - bx, py - by);
      if (d < r && py < CEO_FOOT + 1) return px + py < bx + by - r * 0.4 ? '#fff3dc' : '#d9c0a4';
    }
    return null;
  });
}

/** Toplanma (boss lider): parmak havada döner, sonra yeri gösterir. */
function leadF(k: Skin, f: number): Cel {
  const up = (dx: number, arc: number, extra: Partial<Pose> = {}): Partial<Pose> => ({
    nearBack: true,
    near: { el: [-6, -8], ha: [-3 + dx, -17.5], hand: 'point' },
    far: { el: [6.4, 8.6], ha: [9, -0.5] },
    phone: { by: 'far', badge: 3 },
    under: (c) => whirl(c, 14 + dx, 9.5, arc),
    ...extra,
  });
  const P: (Partial<Pose> & { feet: Pose['feet'] })[] = [
    {
      y: 1,
      sq: 0.8,
      feet: step(0),
      near: { el: [-8, 1], ha: [-10, -9], hand: 'point' },
      far: { el: [6.4, 8.6], ha: [9, -0.5] },
      phone: { by: 'far', badge: 3 },
      mouth: 'smirk',
    },
    { sq: -0.6, lean: -1, feet: step(1), mouth: 'grin', ...up(-1, 0) },
    { sq: -1, lean: -1, feet: step(2), mouth: 'talk', eyes: 'squint', ...up(2, 1) },
    { sq: -1, y: 1, lean: -2, feet: step(3), mouth: 'talk', eyes: 'flare', tie: [2, 0], ...up(-1, 2) },
    // vuruş: bütün gövdeyle yere basar
    {
      x: -2,
      y: 4,
      sq: 2.6,
      lean: 6,
      feet: [
        [20, 2],
        [48, 0],
      ],
      tie: [-6, -4],
      hem: [
        [-6, -4],
        [-1, -1],
      ],
      near: { el: [11, 6], ha: [22, 11.5], hand: 'point' },
      far: { el: [6, 3], ha: [6, -7] },
      phone: { by: 'far', at: [0.5, -5], badge: 3.4 },
      eyes: 'flare',
      mouth: 'laugh',
      under: (c) => stamp(c, 57, CEO_FOOT - 1, true),
    },
    {
      x: -2,
      y: 3,
      sq: 2,
      lean: 5,
      feet: [
        [21, 0],
        [48, 0],
      ],
      tie: [-2, -1],
      hem: [
        [-3, -1],
        [0, 0],
      ],
      near: { el: [11, 6], ha: [22, 10.5], hand: 'point' },
      far: { el: [6, 4], ha: [6.5, -6] },
      phone: { by: 'far', at: [0.5, -5], badge: 3 },
      eyes: 'cool',
      mouth: 'grin',
      under: (c) => stamp(c, 57, CEO_FOOT - 1, false),
    },
    {
      y: 1,
      sq: 1,
      lean: 2,
      feet: step(4),
      near: { el: [-2, 10], ha: [6, 17] },
      far: { el: [6.4, 8.6], ha: [9, -0.5] },
      phone: { by: 'far', badge: 2.6 },
      mouth: 'grin',
    },
  ];
  return draw(k, { near: { el: [0, 0], ha: [0, 0] }, far: { el: [0, 0], ha: [0, 0] }, ...P[f] });
}
/** Dönen parmağın izi: elips yay, `arc` başlangıcı kaydırır. */
function whirl(c: Cel, x: number, y: number, arc: number) {
  c.light((px, py) => {
    const dx = (px - x) / 10,
      dy = (py - y) / 5,
      d = Math.hypot(dx, dy),
      a = (((Math.atan2(dy, dx) / TAU) * 3 + arc + 9) % 3) / 3;
    return d > 0.78 && d < 1.12 && a > 0.12 && a < 0.8 ? (a > 0.5 ? '#ffffff' : '#ff7b81') : null;
  });
}
/** Parmağın gösterdiği yerde yassı şok halkası + kıvılcımlar. */
function stamp(c: Cel, x: number, y: number, full: boolean) {
  c.light((px, py) => {
    const dx = (px - x) / (full ? 11 : 13),
      dy = (py - y) / (full ? 4 : 4.6),
      d = Math.hypot(dx, dy);
    if (d > (full ? 0.7 : 0.86) && d < 1.05) return full && d < 0.9 ? '#ffffff' : '#ff7b81';
    return null;
  });
}

/** Çağrı (yalaka maiyeti): telefonu yakın kulağına alır, uzak el "gel" yapar, sonunda parmak şıklatır. */
function callF(k: Skin, f: number): Cel {
  const ear = (o: Partial<Pose>, u = 0): Partial<Pose> => ({
    near: { el: [-7, 4], ha: [7, -9 + u] },
    phone: { by: 'near', at: [0.5, -4], screen: 'back', badge: 0 },
    ...o,
  });
  const P: (Partial<Pose> & { feet: Pose['feet'] })[] = [
    // 0 telefon elden ele
    {
      y: 1,
      sq: 0.8,
      feet: step(0),
      farFront: true,
      far: { el: [3, 9], ha: [-9, 6] },
      near: { el: [-3, 10], ha: [16, 6] },
      phone: { by: 'far', badge: 3 },
      mouth: 'smirk',
    },
    { feet: step(1), mouth: 'talk', ...ear({ far: { el: [8, 4], ha: [13, -4], hand: 'open' } }) },
    { feet: step(2), y: 1, mouth: 'grin', ...ear({ far: { el: [8, 5], ha: [9, -6], hand: 'fist' } }, 1) },
    { feet: step(3), mouth: 'talk', ...ear({ far: { el: [8, 4], ha: [13, -4], hand: 'open' } }) },
    {
      feet: step(4),
      y: 1,
      sq: 1,
      lean: -1,
      mouth: 'smirk',
      eyes: 'squint',
      ...ear({ far: { el: [8, 4], ha: [8, -7], hand: 'fist' } }, 1),
    },
    // 5 vuruş: şık
    {
      feet: [
        [26, 0],
        [47, 0],
      ],
      sq: -1,
      lean: 1,
      tie: [-3, -2],
      hem: [
        [-3, -1],
        [2, -1],
      ],
      mouth: 'laugh',
      eyes: 'flare',
      ...ear({
        far: { el: [8, -4], ha: [11, -15], hand: 'point' },
        under: (c) => snap(c, 63, 13, true),
      }),
    },
    {
      feet: [
        [26, 0],
        [47, 0],
      ],
      y: 1,
      lean: 1,
      mouth: 'grin',
      ...ear({ far: { el: [8, -3], ha: [11, -14], hand: 'point' }, under: (c) => snap(c, 63, 14, false) }),
    },
    // 7 telefonu geri alır
    {
      y: 1,
      sq: 0.8,
      feet: step(5),
      farFront: true,
      far: { el: [4, 9], ha: [0, 5] },
      near: { el: [-4, 10], ha: [8, 12] },
      phone: { by: 'far', badge: 2 },
      mouth: 'grin',
    },
  ];
  return draw(k, { near: { el: [0, 0], ha: [0, 0] }, far: { el: [0, 0], ha: [0, 0] }, ...P[f] });
}
/** Parmak şıklatma: kısa kıvılcım kolları. */
function snap(c: Cel, x: number, y: number, full: boolean) {
  c.light((px, py) => {
    const d = Math.hypot(px - x, py - y),
      a = (Math.atan2(py - y, px - x) / TAU) * 8 + 8.5,
      e = Math.abs(a - Math.floor(a) - 0.5) * d;
    return d > (full ? 5.5 : 8) && d < 11 && e < 1.1 ? (full ? '#ffffff' : '#ffdf66') : null;
  });
}

/**
 * Saldırı zaman çizelgesi: `[başlangıç ms, kare son eki]`. `tele` `data/boss-attacks.json` ile (maiyet: `minions.gm`)
 * aynıdır (test); `hit` karesi tam o anda gelir. `dash`: uyarıdan sonra `dash` ms koşu, sonra fren (`end`).
 */
export const CEO_ATK: Record<
  string,
  { tele: number; dash?: number; end: number; hit: string; keys: [number, string][] }
> = {
  mail: {
    tele: 600,
    end: 1010,
    hit: 'M_4',
    keys: [
      [0, 'M_0'],
      [110, 'M_1'],
      [240, 'M_2'],
      [370, 'M_3'],
      [600, 'M_4'],
      [740, 'M_5'],
      [870, 'M_6'],
    ],
  },
  ring: {
    tele: 600,
    end: 1060,
    hit: 'R_3',
    keys: [
      [0, 'R_0'],
      [140, 'R_1'],
      [260, 'R_2'],
      [350, 'R_1'],
      [440, 'R_2'],
      [600, 'R_3'],
      [750, 'R_4'],
      [910, 'R_5'],
    ],
  },
  dash: {
    tele: 800,
    dash: 600,
    end: 1880,
    hit: 'D_4',
    keys: [
      [0, 'D_0'],
      [170, 'D_1'],
      [350, 'D_2'],
      [560, 'D_3'],
      [800, 'D_4'],
      [890, 'D_5'],
      [980, 'D_6'],
      [1070, 'D_7'],
      [1160, 'D_4'],
      [1250, 'D_5'],
      [1330, 'D_6'],
      [1400, 'D_8'],
      [1630, 'D_9'],
    ],
  },
  lead: {
    tele: 600,
    end: 1080,
    hit: 'L_4',
    keys: [
      [0, 'L_0'],
      [120, 'L_1'],
      [250, 'L_2'],
      [400, 'L_3'],
      [600, 'L_4'],
      [740, 'L_5'],
      [930, 'L_6'],
    ],
  },
  minions: {
    tele: 800,
    end: 1220,
    hit: 'Y_5',
    keys: [
      [0, 'Y_0'],
      [140, 'Y_1'],
      [300, 'Y_2'],
      [460, 'Y_3'],
      [620, 'Y_4'],
      [800, 'Y_5'],
      [940, 'Y_6'],
      [1080, 'Y_7'],
    ],
  },
};

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface CeoPose {
  id: string;
  at: number;
}
/** Boss'un saldırı durumundan (Enemy.atk.t, wind, dash) uyarısı süren saldırılar: kimlik → geçen sn (saf). */
export function ceoLive(
  e: { atk?: { t: Record<string, number>; busy?: string }; wind?: number; dash?: number },
  on: (id: string) => boolean = () => true,
): Record<string, number> {
  const out: Record<string, number> = {},
    D = CEO_ATK.dash;
  if (!e.atk) return out;
  for (const [id, a] of Object.entries(CEO_ATK)) {
    if (id === 'dash') continue;
    const t = e.atk.t[id];
    if (t !== undefined && t > 0 && t < a.tele / 1000 && on(id)) out[id] = a.tele / 1000 - t;
  }
  if (e.atk.busy === 'dash')
    out.dash = (e.dash ?? 0) > 0 ? (D.tele + D.dash!) / 1000 - e.dash! : D.tele / 1000 - (e.wind ?? 0);
  return out;
}
/**
 * CEO'nun o anki pozu (saf; `mutePose` ile aynı sözleşme). Atılma her pozu keser (gövde gerçekten durur ve fırlar);
 * ötekilerde süren poz kalır, birden çok uyarıda önce vuracak olan oynar. null → yürüyüş.
 */
export function ceoPose(cur: CeoPose | null, live: Record<string, number>, now: number): CeoPose | null {
  const ids = Object.keys(live).filter((id) => CEO_ATK[id]),
    left = (id: string) => CEO_ATK[id].tele / 1000 - live[id];
  if (!ids.length) return cur && (now - cur.at) * 1000 < CEO_ATK[cur.id].end ? cur : null;
  const id =
    live.dash !== undefined
      ? 'dash'
      : cur && live[cur.id] !== undefined
        ? cur.id
        : ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  return { id, at: now - live[id] };
}
/** Pozun kare son eki (saf): `CEO_ATK` çizelgesinden; tam ad = kıyafet + son ek. */
export function ceoFrame(p: CeoPose, now: number, skin = 'gm'): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = CEO_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  return skin + f;
}

/** Son ek → kare sayısı, hız, çizim (kıyafetten bağımsız). */
const SETS: Record<string, { n: number; fps: number; repeat: number; f: (k: Skin, i: number) => Cel }> = {
  '': { n: 8, fps: 10, repeat: -1, f: walkF },
  A: { n: 8, fps: 10, repeat: -1, f: talkF },
  M: { n: 7, fps: 8, repeat: 0, f: mailF },
  R: { n: 6, fps: 8, repeat: 0, f: ringF },
  D: { n: 10, fps: 10, repeat: 0, f: dashF },
  G: { n: 3, fps: 12, repeat: 0, f: ghostF },
  L: { n: 7, fps: 8, repeat: 0, f: leadF },
  Y: { n: 8, fps: 8, repeat: 0, f: callF },
};

export const CEO_ANIMS: Record<
  string,
  { skin: string; n: number; fps: number; repeat: number; f: (i: number) => Cel; name: (i: number) => string }
> = Object.fromEntries(
  Object.entries(CEO_SKINS).flatMap(([skin, k]) =>
    Object.entries(SETS).map(([s, d]) => [
      skin + s,
      {
        skin,
        n: d.n,
        fps: d.fps,
        repeat: d.repeat,
        f: (i: number) => d.f(k, i),
        name: (i: number) => `${skin}${s}_${i}`,
      },
    ]),
  ),
);

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const CEO_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.values(CEO_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);

/**
 * Kareleri bir kez üretip `boss_<kıyafet>` dokusuna dizer, animasyonları kurar. Atlasta eski `gm`/`gmk1..3` kareleri ve
 * aynı adlı yürüyüş animasyonları vardır: BootScene'de atlas animasyonlarından SONRA çağrılır, aynı anahtarı yenisiyle
 * değiştirir (`spr.play('gm')` / `play('gmk1')` çağıran kod değişmeden yeni çizimi oynar). Kare çapası ayakta.
 */
export function buildCeo(scene: Phaser.Scene, skins: string[] = ['gm']) {
  const tex = scene.textures,
    S = CEO_SIZE,
    cols = 9;
  for (const skin of skins) {
    const key = `boss_${skin}`;
    if (!CEO_SKINS[skin] || tex.exists(key)) continue;
    const anims = Object.entries(CEO_ANIMS).filter(([, a]) => a.skin === skin),
      names = anims.flatMap(([, a]) => Array.from({ length: a.n }, (_, i) => a.name(i))),
      cv = document.createElement('canvas');
    cv.width = S * cols;
    cv.height = S * Math.ceil(names.length / cols);
    const cx = cv.getContext('2d')!,
      img = cx.createImageData(cv.width, cv.height);
    names.forEach((n, i) => {
      const d = CEO_FRAMES[n]().pixels(),
        ox = (i % cols) * S,
        oy = Math.floor(i / cols) * S;
      for (let y = 0; y < S; y++)
        img.data.set(d.subarray(y * S * 4, (y + 1) * S * 4), ((oy + y) * cv.width + ox) * 4);
    });
    cx.putImageData(img, 0, 0);
    const t = tex.addCanvas(key, cv)!;
    names.forEach((n, i) => {
      const f = t.add(n, 0, (i % cols) * S, Math.floor(i / cols) * S, S, S)!;
      f.customPivot = true;
      [f.pivotX, f.pivotY] = CEO_PIVOT;
    });
    for (const [a, d] of anims) {
      if (scene.anims.exists(a)) scene.anims.remove(a);
      scene.anims.create({
        key: a,
        frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: d.name(i) })),
        frameRate: d.fps,
        repeat: d.repeat,
      });
    }
  }
}

/** Boss başına süren poz (Yönetim Kurulu'nda üç üye birden). */
const POSES = new WeakMap<object, CeoPose>();
/**
 * Sahadaki CEO'nun karesi: saldırırken saldırının kendi saatinden, balonu açıkken konuşarak yürüyüş, yoksa yürüyüş.
 * Kıyafet oynayan dokudan okunur (`boss_gmk2` → `gmk2`). Yalnız çizim: simülasyona ve RNG'ye dokunmaz.
 */
export function poseCeo(
  e: { spr: Phaser.GameObjects.Sprite },
  live: Record<string, number>,
  now: number,
  talking: boolean,
) {
  const { spr } = e,
    key = spr.texture.key;
  if (!key.startsWith('boss_')) return; // yeni doku kurulmadıysa bugünkü atlas yürüyüşü
  const skin = key.slice(5),
    pose = ceoPose(POSES.get(e) ?? null, live, now);
  if (pose) {
    POSES.set(e, pose);
    const f = ceoFrame(pose, now, skin);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  POSES.delete(e);
  const want = skin + (talking ? 'A' : ''),
    a = spr.anims;
  if (a.isPlaying && a.currentAnim?.key === want) return;
  // iki yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i % CEO_ANIMS[want].n });
}
