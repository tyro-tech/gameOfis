import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * Kilitçioğlu'nun boss giriş sahnesi (Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): dev kronometreyi
 * kelepçesinden tutup omzunun üstünden savurur, yere çakar; asma kilit kapanır, saat 17:59'da donar, evrak ve dizüstü
 * havada asılı kalır. Yalnız saniye kolu titrer: ilerlemek ister, ilerleyemez. Kimlik ve palet saha çiziminden
 * (art/kilitcioglu-art.ts); figür 120×140 karede yeniden çizildi, sola (kahramana) bakan 3/4 ön.
 *
 * Kareler: `prep0..1` saat omuz arkasında (kilit açık), `swing0..2` tepe, sol, iniş (iz ışığı), `hit0..2` donan poz,
 * `vs0..3` VS duruşu (ağız açık, geniş, kapalı, göz kırpma). Kadranda yalnız rakam var.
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
const STONE = tones('#2a2024', '#4a3a3a', '#6e5850', '#96796a', '#c0a08a', '#ecd2b4');
const MOUTH = tones('#2c0810', '#2c0810', '#45101a', '#6a1420', '#6a1420', '#6a1420');
const TONGUE = tones('#8a2a3a', '#b8404f', '#d8606a', '#e87a80', '#f4a0a0', '#ffc2b8');
const INK = '#15171c',
  RIM = '#241c22',
  SEC = '#e0262e',
  AMBER = '#ff9a3c',
  AMBER_HI = '#ffd27a',
  AMBER_LO = '#c8601c',
  HOT = '#fff6d8';

const W = 120,
  H = 140,
  FOOT = 134;

type Eyes = 'glare' | 'wide' | 'mean' | 'blink';
type Mouth = 'shut' | 'grit' | 'open' | 'shout';
interface Arm {
  el: Pt;
  ha: Pt;
  /** parmakların açısı (radyan, 0 aşağı) */
  g?: number;
  /** ön kol üst kolun önünden geçer (dirsek dışa açık) */
  front?: boolean;
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Clock {
  at: Pt;
  r: number;
  /** kelepçenin yönü (radyan, 0 yukarı, saat yönü artı) */
  a: number;
  /** kilit açıklığı (px); 0 kapalı */
  open: number;
  /** saniye kolu (tur) */
  sec: number;
  /** ekrandaki rakamlar; dönen saatte yazılmaz */
  num?: string;
  /** çarpma ışığı: kadran kehribar parlar */
  lit?: boolean;
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Rig {
  hip: Pt;
  /** boyun dibi ve gövde açısı (radyan; + sağa yatar) */
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  /** kaşın çatıklığı ve bıyık uçlarının kalkması (px) */
  brow: number;
  lift: number;
  /** kravat omurgası (boyun dibine göre) */
  tie: Pt[];
  /** izleyicinin solundaki (L) ve sağındaki (R) kol; bacak: diz, ayak */
  L: Arm;
  R: Arm;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  clock: Clock;
  /** savuruş izi: arkadan */
  trail?: (x: number, y: number) => string | null;
  /** figürden önce ve sonra çizilenler (dizüstü, taş kırıkları, eller) */
  under?: (c: Cel) => void;
  over?: (c: Cel) => void;
}

const rot = (o: Pt, a: number) => {
  const s = Math.sin(a),
    k = Math.cos(a);
  return {
    to: (u: number, v: number): Pt => [o[0] + u * k - v * s, o[1] + u * s + v * k],
    from: (x: number, y: number): Pt => [(x - o[0]) * k + (y - o[1]) * s, -(x - o[0]) * s + (y - o[1]) * k],
  };
};
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const flat = (n: number) => () => n;

/** Şerit (kravat): omurga noktaları ve yarı genişlikler. */
function ribbon(p: Pt[], w: number[]): Pt[] {
  const a: Pt[] = [],
    b: Pt[] = [];
  p.forEach((q, i) => {
    const u = p[Math.max(0, i - 1)],
      v = p[Math.min(p.length - 1, i + 1)],
      d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1,
      nx = -(v[1] - u[1]) / d,
      ny = (v[0] - u[0]) / d;
    a.push([q[0] + nx * w[i], q[1] + ny * w[i]]);
    b.unshift([q[0] - nx * w[i], q[1] - ny * w[i]]);
  });
  return [...a, ...b];
}

// ---------- gövde ----------
function leg(c: Cel, ramp: Tones, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot;
  c.poly(
    SHOE,
    [
      [x - 6 * dir, y - 9],
      [x + 5 * dir, y - 9],
      [x + 13 * dir, y - 5.4],
      [x + 15 * dir, y - 2],
      [x + 14 * dir, y],
      [x - 6 * dir, y],
      [x - 7 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.6 ? 1 : b > y - 4 ? 3 : b > y - 7 ? 4 : 3),
  );
  c.line('#a6acba', [
    [x + 7 * dir, y - 6],
    [x + 10 * dir, y - 5],
  ]);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 9.6],
    [...lerp(hip, knee, 0.55), 9.2],
    [...knee, 8],
    [...lerp(knee, ank, 0.55), 6.8],
    [...ank, 6.2],
  ]);
  c.crease(id, -1, [
    [knee[0] - 6, knee[1] + 1],
    [knee[0], knee[1] + 3],
    [knee[0] + 5, knee[1] + 1],
  ]);
  c.crease(id, 1, [
    [knee[0] - 5, knee[1] - 3],
    [knee[0] + 1, knee[1] - 3],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 1],
    [ank[0] + 4, ank[1] - 3],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 6],
    [ank[0] + 1, ank[1] - 5],
  ]);
}

/** Kısa kollu gömlek: kol üstü kumaş, dirsekten sonrası çıplak kalın ön kol. */
function arm(c: Cel, s: Pt, l: Arm) {
  const fore = () => {
    const f = c.limb(
        SKIN,
        [
          [...lerp(s, l.el, l.front ? 0.86 : 0.5), 5.6],
          [...l.el, 5.6],
          [...lerp(l.el, l.ha, 0.34), 6.2],
          [...lerp(l.el, l.ha, 0.8), 4.4],
          [...l.ha, 4],
        ],
        { cast: [1, 2] },
      ),
      q = lerp(l.el, l.ha, 0.5);
    c.crease(f, -1, [
      [q[0] - 2, q[1] + 1],
      [q[0] + 2, q[1] + 2],
    ]);
  };
  if (!l.front) fore();
  const id = c.limb(
    SHIRT,
    [
      [...s, 8.6],
      [...lerp(s, l.el, 0.34), 8.8],
      [...lerp(s, l.el, 0.6), 8],
    ],
    { cast: [1, 2] },
  );
  // kol ağzı kıvrımı + omuz dikişi
  const d = Math.hypot(l.el[0] - s[0], l.el[1] - s[1]) || 1,
    ux = (l.el[0] - s[0]) / d,
    uy = (l.el[1] - s[1]) / d,
    at = (t: number, k: number): Pt => [s[0] + ux * d * t - uy * k, s[1] + uy * d * t + ux * k];
  c.crease(id, -1, [at(0.68, -7), at(0.76, 0), at(0.68, 7)]);
  c.crease(id, 1, [at(0.56, -7), at(0.62, -1)]);
  c.crease(id, -1, [at(0.28, 6), at(0.38, 1), at(0.32, -3)]);
  c.crease(id, -1, [at(0.46, 7), at(0.54, 3)]);
  if (l.front) fore();
}

/** Yumruk: `a` parmakların baktığı yön (radyan, 0 aşağı). Kelepçeyi kavrar. */
function fist(c: Cel, [x, y]: Pt, a = 0) {
  const T = rot([x, y], a).to;
  c.ball(SKIN, x, y, 6, 5.4, { cast: [0, 1] });
  for (let i = 0; i < 4; i++) {
    const [u, v] = T(-4.6 + i * 3, 1.8);
    c.ball(SKIN, u, v, 2, 3);
  }
  const p = T(-4, -2.4),
    q = T(2, -2.2);
  c.limb(SKIN, [
    [...p, 1.9],
    [...q, 1.8],
  ]);
}

function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]);
  c.poly(
    PANTS,
    [P(-17, len - 6), P(18, len - 6), P(18, len + 7), P(4, len + 11), P(-5, len + 11), P(-18, len + 7)],
    (x, y) => toneOf(T.from(x, y)[0] / 20, 0.15),
    {},
    false,
  );
  const id = c.poly(
    SHIRT,
    [
      P(-7, -5),
      P(-19, -1),
      P(-23, 7),
      P(-20, 16),
      P(-21, len - 12),
      P(-18.5, len),
      P(18.5, len),
      P(21.5, len - 12),
      P(20, 16),
      P(23, 7),
      P(19, -1),
      P(8, -5),
    ],
    (x, y) => {
      const [u, v] = T.from(x, y),
        k = v / len,
        bump = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI * 1.7) * 0.28;
      return toneOf(u / 24 + (u > 0 ? 0.05 : -0.05), (k - 0.42) * 0.95 - bump * 0.6);
    },
    { cast: [1, 2] },
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  cr(-1, [-19, 12], [-12, 16], [-6, 14]);
  cr(1, [-18, 10], [-11, 13]);
  cr(-1, [19, 12], [12, 18], [7, 18]);
  cr(-1, [19, 17], [13, 22]);
  cr(-1, [-19, len - 10], [-11, len - 6], [-5, len - 8]);
  cr(1, [-18, len - 12], [-10, len - 8]);
  cr(-1, [19, len - 8], [11, len - 4], [6, len - 5]);
  cr(-1, [20, len - 14], [13, len - 11]);
  cr(1, [17, len - 11], [10, len - 7]);
  // düğme patı ve cep
  c.line(
    '#bab4c0',
    [3, 14, 26, len - 3].map((v) => P(2.4, v)),
    id,
  );
  for (const v of [18, 27]) if (v < len - 4) c.px('#857d92', ...P(4.4, v), id);
  c.line('#857d92', [P(8, 12), P(17, 12)], id).line(
    '#bab4c0',
    [P(8, 13), P(8, 20), P(12.5, 22), P(17, 20), P(17, 13)],
    id,
  );
  // kemer + toka
  c.poly(BELT, [P(-18.5, len - 1), P(18.5, len - 1), P(18.5, len + 3.6), P(-18.5, len + 3.6)], (x, y) =>
    toneOf(T.from(x, y)[0] / 21, -0.1),
  );
  c.poly(STEEL, [P(-2, len - 1.6), P(6, len - 1.6), P(6, len + 4), P(-2, len + 4)], flat(4));
  c.poly(BELT, [P(0, len), P(4, len), P(4, len + 2.4), P(0, len + 2.4)], flat(2), { edge: 'none' });
  // boyun ve yaka
  c.limb(SKIN, [
    [...P(-0.6, -8), 7.2],
    [...P(0, 0), 6.8],
  ]);
  c.poly(SKIN, [P(-4.6, -1), P(4.6, -1), P(1, 7), P(-1, 7)], flat(2), { edge: 'none' });
  c.poly(COLLAR, [P(-8.6, -7), P(-3, -3), P(-0.6, 4.6), P(-8.6, 8.4), P(-13, -1)], flat(4), { cast: [0, 1] });
  c.poly(COLLAR, [P(8.6, -7), P(4, -3), P(1.6, 4.6), P(8.8, 8.4), P(13.6, -1)], flat(3), { cast: [0, 1] });
}

/** Düz kırmızı kravat: kanat ucu geniş, omurga boyunca kıvrılır; kelepçenin ve kolların önünden uçar. */
function tieOf(c: Cel, r: Rig) {
  const P = rot(r.chest, r.tilt).to,
    b = r.tie.map(([u, v]) => P(u, v)),
    n = b.length,
    w = b.map((_, i) => (i === n - 1 ? 0.5 : i === n - 2 ? 5 : 2 + (3 * i) / n)),
    mid = b[Math.floor(n / 2)],
    id = c.poly(TIE, ribbon(b, w), (x, y) => toneOf((x - mid[0]) / 18, (y - mid[1]) / 14 - 0.2), {
      cast: [1, 3],
    });
  for (let i = 1; i < n - 1; i++)
    c.crease(id, i % 2 ? -1 : 1, [
      [b[i][0] - 2, b[i][1] + 2],
      [b[i][0] + 3, b[i][1] - 1],
    ]);
  c.poly(TIE, [P(-3, 2.6), P(3.8, 2.6), P(2.6, 9), P(-1.6, 9)], (x) =>
    x < P(-0.6, 0)[0] ? 4 : x < P(1.6, 0)[0] ? 3 : 2,
  );
}

// ---------- kafa ----------
function headOf(c: Cel, r: Rig) {
  const T = rot(r.head, r.nod),
    P = T.to,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 24, hy - 26, hx + 24, hy + 26],
    shout = r.mouth === 'shout' ? 1 : r.mouth === 'open' ? 0.5 : 0;
  // kabarık yan saç: uzak yanda ince, yakın yanda (sağ) üç lüle dışarı taşar
  for (const [u, v, a, b] of [
    [-14, -1, 4, 4.6],
    [-14.4, 4, 3.6, 4],
    [14.4, -5, 5, 5],
    [16.4, 1.6, 5.4, 5.2],
    [14.6, 8, 5.4, 4.8],
    [11, 12.6, 4.6, 3.6],
  ])
    c.ball(HAIR, ...P(u, v), a, b);
  const skull = (x: number, y: number) => {
    const [u, v] = T.from(x, y),
      ax = u / 15.4,
      ay = (v + 3.4) / 17,
      bx = (u + 2) / 13.4,
      by = (v - 8) / 12,
      q = ax * ax + ay * ay,
      j = bx * bx + by * by;
    if (q > 1 && j > 1) return 0;
    return q <= 1 && (j > 1 || v < 5) ? toneOf(ax * 0.97, ay * 0.9) : toneOf(bx * 0.97, by * 0.62 + 0.06);
  };
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  // şakaktan enseye saç; ön kenarı tırtıklı
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const [u, v] = T.from(x, y),
        ax = u / 15.8,
        ay = (v + 3.4) / 17.4;
      return (ax * ax + ay * ay <= 1 || v > 6) &&
        u < 16 &&
        u > 8.6 + Math.max(0, -5 - v) * 0.9 + (Math.floor(v) & 1 ? 0.9 : 0) &&
        v < 13 &&
        v > -11
        ? toneOf(ax * 0.7, (v - 1) / 13)
        : 0;
    },
    { edge: 'none' },
  );
  // kulak
  const ear = c.ball(SKIN, ...P(10.4, 2.6), 3.8, 5.4);
  c.crease(ear, -1, [P(10, 0), P(9, 2.4), P(10, 5)]).crease(ear, -1, [P(11.4, 1), P(11, 3)]);
  // tepe parıltısı, alın çizgileri, şakak damarı
  c.line('#ffffff', [P(-9, -13), P(-5.6, -15.6)], id)
    .line('#fff8ea', [P(-9.6, -11.4), P(-8, -13)], id)
    .px('#ffffff', ...P(-3, -16.6), id);
  c.crease(id, -1, [P(-10, -9.8), P(-3, -11), P(4, -10.2)]);
  c.crease(id, -1, [P(-7, -12.8), P(-2, -13.6), P(3, -13)]);
  if (r.brow > 1) c.line('#bd7c5e', [P(6.4, -13), P(7.6, -10.8), P(6.6, -9.2), P(8, -7.4)], id);
  c.crease(id, -1, [P(4, 7), P(4.6, 10), P(3.6, 13)]);
  c.crease(id, 1, [P(3, 5.8), P(7, 5.4)]);

  // ağız: bıyığın altında
  const M = (p: Pt[]) => p.map(([u, v]) => P(u, v));
  if (shout) {
    const w = shout === 1 ? 7.6 : 5.4,
      y0 = 9.4,
      y1 = shout === 1 ? 20.6 : 16.8;
    c.poly(
      MOUTH,
      M([
        [-5.4 - w, y0],
        [-5.4 + w, y0],
        [-5.4 + w, y0 + (y1 - y0) * 0.55],
        [-5.4 + w * 0.5, y1],
        [-5.4 - w * 0.5, y1],
        [-5.4 - w, y0 + (y1 - y0) * 0.55],
      ]),
      flat(3),
      {},
      true,
    );
    if (shout === 1) {
      c.ball(TONGUE, ...P(-5.4, y1 - 2.2), 4.6, 2.4, { edge: 'none' });
      // alt dişler
      c.line('#fffaf0', [P(-9.4, y1 - 3.4), P(-8.6, y1 - 2.2)]).line('#fffaf0', [
        P(-2, y1 - 2.2),
        P(-1.2, y1 - 3.4),
      ]);
    } else c.line('#d8606a', [P(-7.6, y1 - 1.8), P(-3.4, y1 - 1.8)]);
    c.line('#8b4f3f', [P(-8, y1 + 1.6), P(-3, y1 + 1.6)], id);
  } else if (r.mouth === 'grit') {
    c.poly(
      MOUTH,
      M([
        [-12, 11],
        [1.4, 11],
        [0.4, 17],
        [-11, 17],
      ]),
      flat(3),
      {},
      false,
    );
    for (let i = 0; i < 6; i++)
      c.line('#fffaf0', [P(-10.4 + i * 2, 13), P(-10.4 + i * 2, 15.6)]).line('#dccaa4', [
        P(-9.4 + i * 2, 13),
        P(-9.4 + i * 2, 15),
      ]);
  } else {
    c.line('#542b2a', [P(-9, 15.4), P(-5, 16), P(-1, 15.4)]).line('#bd7c5e', [P(-7, 18), P(-3, 18)], id);
  }

  // pala bıyık: iki kalın kanat, uçlar aşağı; bağırınca kanatlar kalkar
  const k = r.lift;
  c.limb(HAIR, [
    [...P(-8, 8.4 - shout), 2.8],
    [...P(-13, 9 - shout - k * 0.4), 3.6],
    [...P(-18, 10.6 - k), 2.6],
    [...P(-21, 13.4 - k * 1.7), 1.3],
  ]);
  const st = c.limb(
    HAIR,
    [
      [...P(-7.6, 8.2 - shout), 3.2],
      [...P(-1.4, 9 - shout - k * 0.3), 4.2],
      [...P(5, 11.4 - k * 0.8), 3.4],
      [...P(9, 15 - k * 1.7), 1.5],
    ],
    { cast: [0, 2] },
  );
  for (const [u, v] of [
    [-5, 6.6],
    [-1.6, 6.2],
    [2, 7.6],
  ] as Pt[])
    c.crease(st, 1, [P(u, v - shout), P(u + 2.4, v + 2.4 - shout)]);
  for (const u of [-4, 0, 3.4]) c.crease(st, -1, [P(u, 9.4 - shout), P(u + 1.6, 12 - shout - k * 0.4)]);

  // ince çerçeveli kehribar cam
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const cu = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      a = (u1 - u0) / 2,
      b = (v1 - v0) / 2,
      // yuvarlatılmış dikdörtgen
      inside = (u: number, v: number, g: number) =>
        Math.pow(Math.abs(u - cu) / (a - g), 4) + Math.pow(Math.abs(v - cv) / (b - g), 4) <= 1,
      lid = r.eyes === 'mean' ? 0.36 : 0,
      pu = near ? cu - a * 0.3 : cu - a * 0.16,
      pv = r.eyes === 'mean' ? cv + 1.2 : cv + 0.2;
    for (let y = Math.floor(hy - 14); y < hy + 14; y++)
      for (let x = Math.floor(hx - 24); x < hx + 16; x++) {
        const [u, v] = T.from(x + 0.5, y + 0.5);
        if (!inside(u, v, 0)) continue;
        if (!inside(u, v, 1.05)) {
          c.px(v < cv - b * 0.55 ? '#5b515f' : RIM, x, y);
          continue;
        }
        const s = (u - u0) / (u1 - u0),
          t = (v - v0) / (v1 - v0),
          d = s + t * 0.6;
        if (r.eyes === 'glare')
          c.px(
            d < 0.42 ? '#ffffff' : d < 0.62 ? AMBER_HI : d < 0.82 ? '#ffffff' : d < 1.2 ? AMBER_HI : AMBER,
            x,
            y,
          );
        else if (r.eyes === 'blink') c.px(t < 0.62 ? '#f0b878' : '#d98e50', x, y);
        else if (t < lid) c.px(t > lid - 0.12 ? RIM : '#d98e50', x, y);
        else {
          // cam rengi: akın üstü kehribar gölge, altı sıcak beyaz
          const g = Math.hypot((u - cu) / (a - 1), (v - cv) / (b - 0.6));
          c.px(g > 0.96 ? AMBER : t < lid + 0.22 ? AMBER_HI : HOT, x, y);
        }
      }
    if (r.eyes === 'blink') {
      c.line(INK, [P(u0 + 2, cv + 0.4), P(cu, cv + 1.6), P(u1 - 2, cv + 0.4)]);
      return;
    }
    if (r.eyes === 'glare') return;
    const [px, py] = P(pu, pv).map(Math.round) as Pt,
      n = r.eyes === 'wide' ? 2 : 3;
    c.box(AMBER_LO, px - 1, py - 1, n + 1, n + (r.eyes === 'wide' ? 1 : 0))
      .box('#1a0c0a', px - 1, py - 1, n, n)
      .px('#ffffff', px - 1, py - 1);
    c.line('#ffffff', [P(u1 - 2.4, v0 + 2), P(u1 - 3.6, v0 + 3.4)]);
  };
  c.line(RIM, [P(7.6, -2), P(11, -0.6)]).line('#5b515f', [P(7.6, -3), P(10, -2)]);
  lens(-16.6, -7.4, -6, 5, false);
  lens(-5, 8.4, -6.4, 5.6, true);
  c.line(RIM, [P(-7.8, -2.4), P(-5, -2.4)]).line(RIM, [P(-7.4, -1.4), P(-5.4, -1.4)]);

  // iri burun camların önünde
  c.limb(
    SKIN,
    [
      [...P(-6.6, 0), 1.6],
      [...P(-8.2, 3.4), 2.6],
      [...P(-9.2, 5.8), 3.8],
    ],
    { edge: 'shade', cast: [0, 1] },
  );
  c.line('#ffecd0', [P(-8.4, 1.6), P(-10.6, 4.8)])
    .px('#ffffff', ...P(-10.6, 4))
    .px('#542b2a', ...P(-7.4, 8.2))
    .px('#542b2a', ...P(-11, 8.2));

  // gür, çatık kaşlar: iç uç cama iner, dış uç kabarır
  const b = r.brow,
    br = c.limb(
      HAIR,
      [
        [...P(-4.6, -6.4 + b * 1.1), 2],
        [...P(1, -8 + b * 0.2), 2.7],
        [...P(6.4, -9 - b * 0.7), 2.2],
        [...P(9.4, -9.6 - b), 1.1],
      ],
      { edge: 'shade', cast: [0, 1] },
    );
  c.crease(br, 1, [P(-2, -8 + b * 0.4), P(4, -10)]);
  c.limb(
    HAIR,
    [
      [...P(-8.6, -6.2 + b * 1.1), 1.8],
      [...P(-12.4, -7.8), 2.3],
      [...P(-16, -8.8 - b * 0.6), 1.2],
    ],
    { edge: 'shade' },
  );
}

// ---------- kronometre ----------
/** 3×5 rakamlar; kadranda harf yok */
const NUM: Record<string, string[]> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '5': ['###', '#..', '###', '..#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  ':': ['.', '#', '.', '#', '.'],
};

/** Altın kasalı kronometre: üstünde asma kilit kelepçesi, iki basma düğmesi, kadranda ekran. */
function clockOf(c: Cel, k: Clock) {
  const { r } = k,
    T = rot(k.at, k.a),
    P = T.to,
    w = r * 0.5,
    top = -r - r * 0.52 - k.open,
    th = r > 20 ? 3 : 2.4,
    bend = w * 0.55;
  // vuruşta kapanan kelepçe parlar
  c.limb(k.lit ? tones('#5b6378', '#b2bccc', '#d6dde8', '#ffffff', '#ffffff', '#ffffff') : STEEL, [
    [...P(-w, -r * 0.7), th],
    [...P(-w, top + bend), th],
    [...P(-w * 0.72, top + bend * 0.32), th],
    [...P(-w * 0.28, top), th],
    [...P(w * 0.28, top), th],
    [...P(w * 0.72, top + bend * 0.32), th],
    [...P(w, top + bend), th],
    [...P(w, k.open ? top + bend + r * 0.3 : -r * 0.7), th],
  ]);
  // basma düğmeleri
  for (const s of [-1, 1])
    c.limb(GOLD, [
      [...P(s * r * 0.72, -r * 0.7), th * 0.7],
      [...P(s * r * 0.8, -r * 0.8), th * 0.95],
    ]);
  const [x, y] = k.at;
  c.ball(GOLD, x, y, r, r, { cast: [2, 3] });
  // kasa: iç pah
  const g = r - (r > 20 ? 3 : 2.2),
    f = r - (r > 20 ? 5 : 3.6);
  c.fill(
    GOLD,
    [x - g, y - g, x + g, y + g],
    (a, b) => {
      const nx = (a - x) / g,
        ny = (b - y) / g;
      return nx * nx + ny * ny <= 1
        ? nx * 0.6 + ny * 0.8 > 0.35
          ? 4
          : nx * 0.6 + ny * 0.8 < -0.35
            ? 1
            : 2
        : 0;
    },
    { edge: 'none' },
  );
  const dial = k.lit ? tones(AMBER_LO, AMBER, AMBER, AMBER_HI, HOT, '#ffffff') : FACE;
  c.fill(dial, [x - f, y - f, x + f, y + f], (a, b) => {
    const nx = (a - x) / f,
      ny = (b - y) / f;
    return nx * nx + ny * ny <= 1 ? (nx * 0.6 + ny * 0.8 < -0.7 ? 2 : nx + ny > 0.86 ? 4 : 3) : 0;
  });
  const D = (t: number, d: number): Pt => {
    const q = t * Math.PI * 2,
      [a, b] = P(Math.sin(q) * d, -Math.cos(q) * d);
    return [a - 0.5, b - 0.5];
  };
  // son beş dakika: kırmızı dilim
  for (let t = 11 / 12; t < 0.999; t += 0.008)
    for (let d = f - (r > 20 ? 4 : 3); d < f - 0.6; d += 0.7) c.px(t < 0.955 ? AMBER : SEC, ...D(t, d));
  for (let i = 0; i < 12; i++) {
    const q = i % 3 === 0;
    c.line(q ? INK : '#a8885c', [D(i / 12, f - 1), D(i / 12, f - (q ? (r > 20 ? 4 : 3) : 2))]);
    if (q && r > 20) {
      const [a, b] = D(i / 12, f - 2);
      c.px(INK, a + (i % 6 ? 0 : 1), b + (i % 6 ? 1 : 0));
    }
  }
  // kollar: 17:59
  const m = 59 / 60,
    h = 0.4986,
    bar = (t: number, d: number, col: string, wide: boolean) => {
      c.line(col, [D(t, 0), D(t, d)]);
      if (wide) {
        const [ox, oy] = [Math.round(Math.cos(k.a)), Math.round(Math.sin(k.a))],
          p = D(t, 0),
          q = D(t, d * 0.86);
        c.line(col, [
          [p[0] + ox, p[1] + oy],
          [q[0] + ox, q[1] + oy],
        ]);
      }
    };
  bar(h, f * 0.6, INK, true);
  bar(m, f - (r > 20 ? 5 : 3.6), INK, true);
  // ekran: dik saatte rakam, dönerken ışık çizgisi
  const v0 = f * 0.24;
  if (k.num) {
    const [a, b] = [Math.round(x) - 10, Math.round(y + v0)];
    c.box('#3a2a28', a - 1, b, 22, 9)
      .box('#1c1014', a, b + 1, 20, 7)
      .px('#3a2a28', a, b + 1)
      .px('#3a2a28', a + 19, b + 1);
    let n = a + 2;
    for (const ch of k.num) {
      c.stamp(n, b + 2, NUM[ch], { '#': ch === ':' ? AMBER : k.lit ? '#ffffff' : AMBER_HI });
      n += ch === ':' ? 2 : 4;
    }
  } else {
    const q = f * 0.52;
    c.poly(LID, [P(-q, v0), P(q, v0), P(q, v0 + f * 0.36), P(-q, v0 + f * 0.36)], flat(1), { edge: 'none' });
    c.line(AMBER, [P(-q * 0.7, v0 + f * 0.18), P(q * 0.7, v0 + f * 0.18)]);
  }
  // saniye kolu + göbek
  c.line(SEC, [D(k.sec + 0.5, f * 0.2), D(k.sec, f - 2.4)]);
  const [cx, cy] = [Math.round(x - 0.5), Math.round(y - 0.5)];
  c.box('#7a1016', cx - 1, cy - 1, 3, 3).px('#ff8a80', cx - 1, cy - 1);
  // cam yansıması
  c.line('#ffffff', [
    [x - f * 0.72, y - f * 0.28],
    [x - f * 0.4, y - f * 0.66],
  ]);
}

/** Elinden fırlayan açık dizüstü: ekran kehribar yanar, yazı yok; altından iki evrak taşar. */
function laptop(c: Cel, at: Pt, a: number) {
  const Q = rot(at, a).to,
    P = (u: number, v: number) => Q(u * 0.86, v * 0.86);
  c.poly(PAPER, [P(-14, 9), P(-4, 5), P(1, 15), P(-9, 18)], flat(4));
  c.poly(PAPER, [P(0, 8), P(11, 7), P(12, 16), P(2, 18)], flat(3));
  // ekran
  c.poly(LID, [P(-10, -13), P(12, -13), P(11, 3), P(-11, 3)], flat(2));
  c.poly(
    tones(AMBER_LO, AMBER_LO, AMBER, AMBER_HI, HOT, '#ffffff'),
    [P(-8, -11), P(10, -11), P(9, 1), P(-9, 1)],
    (x, y) => {
      const [u, v] = rot(at, a).from(x, y);
      return u + v < -9 ? 4 : v > -2 ? 2 : 3;
    },
  );
  // klavye
  c.poly(LID, [P(-11, 3), P(11, 3), P(15, 11), P(-14, 11)], flat(4));
  for (const v of [5.4, 7.4]) for (let u = -8; u < 9; u += 3) c.line('#434a5b', [P(u, v), P(u + 1, v)]);
  c.line('#d3dae4', [P(-14, 11), P(14, 11)]);
}

/** Çakılan saatin çevresinde kalkan zemin kırıkları. */
function rubble(c: Cel, f: number) {
  for (const [x, y, s, a] of [
    [26, 128, 5, 0.3],
    [33, 131, 4, -0.4],
    [87, 129, 5, -0.3],
    [80, 131.6, 3.6, 0.5],
    [15, 106 - f, 2.8, 0.8],
    [107, 101 - f, 3.2, 0.2],
  ]) {
    const P = rot([x, y], a).to;
    c.poly(
      STONE,
      [P(-s, s * 0.7), P(-s * 0.7, -s * 0.5), P(s * 0.2, -s), P(s, -s * 0.1), P(s * 0.8, s * 0.7)],
      (u, v) => (u + v < x + y - s * 0.4 ? 5 : u + v < x + y + s * 0.5 ? 4 : 2),
    );
  }
}

function draw(r: Rig): Cel {
  const c = new Cel(W, H);
  if (r.trail) c.light(r.trail);
  r.under?.(c);
  const T = rot(r.chest, r.tilt).to,
    sL = T(-18, 6),
    sR = T(18, 6),
    hL: Pt = [r.hip[0] - 9, r.hip[1] + 2],
    hR: Pt = [r.hip[0] + 9, r.hip[1] + 2];
  leg(c, PANTS_FAR, hR, r.legR[0], r.legR[1], 1);
  leg(c, PANTS, hL, r.legL[0], r.legL[1], -1);
  if (r.clock.back) clockOf(c, r.clock);
  for (const [s, l] of [
    [sR, r.R],
    [sL, r.L],
  ] as [Pt, Arm][])
    if (l.back) {
      arm(c, s, l);
      fist(c, l.ha, l.g);
    }
  torso(c, r);
  const high = r.tie[r.tie.length - 1][1] < 0;
  if (!high) tieOf(c, r);
  headOf(c, r);
  if (high) tieOf(c, r);
  if (!r.clock.back) clockOf(c, r.clock);
  for (const [s, l] of [
    [sR, r.R],
    [sL, r.L],
  ] as [Pt, Arm][])
    if (!l.back) {
      arm(c, s, l);
      fist(c, l.ha, l.g);
    }
  r.over?.(c);
  return c;
}

/** Savuruş izi: merkez çevresinde hilal, uçta incelir; açı derece, `a0` kuyruk → `a1` baş (azalan = saat tersi). */
function arc(cx: number, cy: number, ro: number, th: number, a0: number, a1: number) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy);
    let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    while (a > a0) a -= 360;
    if (a < a1) return null;
    const k = (a0 - a) / (a0 - a1),
      w = th * k;
    if (d > ro || d < ro - w) return null;
    const e = (ro - d) / Math.max(1, w);
    return e < 0.2 ? '#ffffff' : e < 0.46 ? HOT : e < 0.76 ? AMBER_HI : AMBER;
  };
}

/** Eller kelepçenin tepesinde: saatin merkezi elden `d` yönünde (derece, 0 yukarı, + sağ). */
const swung = (h: Pt, r: number, d: number, open: number): Clock => {
  const a = (d * Math.PI) / 180,
    l = r * 1.52 + open;
  return { at: [h[0] + Math.sin(a) * l, h[1] - Math.cos(a) * l], r, a: a + Math.PI, open, sec: 0.9 };
};

// ---------- pozlar ----------
const prep = (f: number): Rig => {
  const h: Pt = [71 + f, 64 + f * 2];
  return {
    hip: [63, 100 + f * 2],
    chest: [57, 70 + f * 3],
    tilt: -0.16,
    head: [43, 52 + f * 4],
    nod: -0.12,
    eyes: 'glare',
    mouth: 'grit',
    brow: 1.6,
    lift: f,
    tie: [
      [0.4, 7],
      [-1 - f, 16],
      [-3 - f, 26],
      [-6 - f * 2, 33],
    ],
    L: { el: [46, 93 + f * 2], ha: [h[0] - 5, h[1] + 4], g: 0.5 },
    R: { el: [94, 90 + f * 2], ha: [h[0] + 7, h[1]], g: 0.5 },
    legL: [
      [35, 112 + f],
      [25, FOOT],
    ],
    legR: [
      [92, 113 + f],
      [98, FOOT],
    ],
    clock: { ...swung([h[0] + 1, h[1]], 23, 26 + f * 6, 5), sec: 0.86 + f * 0.05, back: true },
  };
};

const SWING: Rig[] = [
  // tepe: dizler kırık, saat başın üstünde
  {
    hip: [62, 106],
    chest: [60, 80],
    tilt: -0.04,
    head: [50, 64],
    nod: 0.06,
    eyes: 'wide',
    mouth: 'open',
    brow: 1.4,
    lift: 1,
    tie: [
      [0.4, 7],
      [4, 14],
      [12, 18],
      [20, 16],
    ],
    L: { el: [32, 64], ha: [58, 47], back: true, g: Math.PI },
    R: { el: [88, 66], ha: [71, 46], back: true, g: Math.PI },
    legL: [
      [33, 116],
      [25, FOOT],
    ],
    legR: [
      [93, 116],
      [99, FOOT],
    ],
    clock: { ...swung([64, 47], 18, 14, 0), back: true },
    trail: arc(60, 62, 57, 24, 66, -66),
  },
  // sola devriliş: gövde öne yatar
  {
    hip: [66, 102],
    chest: [64, 72],
    tilt: -0.06,
    head: [62, 49],
    nod: -0.04,
    eyes: 'wide',
    mouth: 'shout',
    brow: 1.6,
    lift: 2,
    tie: [
      [0.4, 7],
      [7, 10],
      [17, 8],
      [27, 2],
    ],
    L: { el: [30, 86], ha: [54, 75], g: 0.9 },
    R: { el: [92, 90], ha: [63, 80], g: 0.9 },
    legL: [
      [34, 114],
      [25, FOOT],
    ],
    legR: [
      [93, 113],
      [99, FOOT],
    ],
    clock: swung([57, 76], 19, -66, 4),
    trail: arc(60, 66, 57, 32, 30, -160),
  },
  // iniş
  {
    hip: [66, 100],
    chest: [62, 66],
    tilt: -0.1,
    head: [58, 45],
    nod: -0.1,
    eyes: 'wide',
    mouth: 'shout',
    brow: 1.8,
    lift: 3,
    tie: [
      [0.4, 7],
      [9, 4],
      [20, -3],
      [28, -14],
    ],
    L: { el: [26, 84], ha: [45, 73], g: 0.3, front: true },
    R: { el: [99, 84], ha: [57, 72], g: 0.3, front: true },
    legL: [
      [32, 113],
      [23, FOOT],
    ],
    legR: [
      [95, 112],
      [99, FOOT],
    ],
    clock: swung([50, 70], 24, -158, 4),
    trail: arc(60, 70, 57, 38, -30, -206),
  },
];

/** donan poz; `f` 0 vuruş ve kilit kapanışı (ışık), 1–2 yalnız saniye kolu titrer: gerisi donuk */
const hit = (f: number): Rig => ({
  hip: [64, 100],
  chest: [62, 64],
  tilt: -0.05,
  head: [60, 40],
  nod: -0.06,
  eyes: 'wide',
  mouth: 'shout',
  brow: 1.8,
  lift: 3,
  tie: [
    [0.4, 7],
    [10, 3],
    [21, -4],
    [27, -14],
    [25, -27],
  ],
  L: { el: [23, 84], ha: [48, 73], front: true },
  R: { el: [102, 84], ha: [68, 73], front: true },
  legL: [
    [31, 112],
    [23, FOOT],
  ],
  legR: [
    [97, 111],
    [99, FOOT],
  ],
  clock: {
    at: [58, 110],
    r: 25,
    a: 0,
    open: 0,
    sec: [0.983, 0.967, 0.983][f],
    num: '17:59',
    lit: f === 0,
  },
  under: (c) => laptop(c, [26, 19], -0.42),
  over: (c) => {
    rubble(c, Math.min(1, f));
  },
});

/**
 * VS duruşu: üst gövde görünür (alt yarıyı şimşek keser). Saat yüzün sağında, avucun üstünde; sol yan boş kalır, ad
 * plakası ve ipucu sütunu oraya gelir.
 */
const vs = (mouth: Mouth, eyes: Eyes, f: number): Rig => ({
  hip: [56, 102],
  chest: [54, 68],
  tilt: 0.02,
  head: [49, 42 - (mouth === 'shout' ? 1 : 0)],
  nod: mouth === 'shout' ? -0.05 : 0,
  eyes,
  mouth,
  brow: eyes === 'wide' ? 1.7 : 1.1,
  lift: mouth === 'shout' ? 2 : mouth === 'open' ? 1 : 0,
  tie: [
    [0.4, 7],
    [0, 17],
    [-1, 27],
    [-1, 34],
  ],
  L: { el: [30, 92], ha: [40, 106] },
  R: { el: [92, 82], ha: [78, 59] },
  legL: [
    [44, 116],
    [40, FOOT],
  ],
  legR: [
    [70, 116],
    [74, FOOT],
  ],
  clock: { at: [76, 39], r: 17, a: 0, open: 0, sec: [0.983, 0.967, 0.983, 0.967][f], num: '17:59' },
});

const SHEET = tones('#6d6a80', '#9d9db0', '#c6c8d2', '#eceae6', '#fbf9f2', '#ffffff');
/** Havada asılı evrak: komşu kareler 15° arayla, motor yavaş çevirince ağır çekim okunur. */
const sheet = (i: number) => () => {
  const c = new Cel(22, 22),
    a = (i * Math.PI) / 12,
    P = rot([11, 11], a).to,
    w = 5 + 1.6 * Math.abs(Math.cos(a * 2)),
    id = c.poly(SHEET, [P(-w, -7.6), P(w - 2.6, -7.6), P(w, -5), P(w, 7.6), P(-w, 7.6)], (x, y) =>
      x + y < 20 ? 4 : x + y > 27 ? 2 : 3,
    );
  for (const [v, e] of [
    [-3.6, 0.6],
    [-1, 0.7],
    [1.6, 0.7],
  ])
    c.line('#9d9db0', [P(-w + 2, v), P(w * e, v)], id);
  c.line(SEC, [P(0.6, 5), P(w - 2, 5)], id);
  return c;
};

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0)),
  prep1: () => draw(prep(1)),
  swing0: () => draw(SWING[0]),
  swing1: () => draw(SWING[1]),
  swing2: () => draw(SWING[2]),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  vs0: () => draw(vs('open', 'mean', 0)),
  vs1: () => draw(vs('shout', 'wide', 1)),
  vs2: () => draw(vs('shut', 'mean', 2)),
  vs3: () => draw(vs('shut', 'blink', 3)),
};

export const KILIT_ENTRANCE: EntranceArt = {
  w: W,
  h: H,
  foot: FOOT,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 230, f: 'prep1' },
    { ms: 425, f: 'swing0' },
    { ms: 480, f: 'swing1' },
    { ms: 530, f: 'swing2' },
  ],
  hitAt: 575,
  // vuruş bir kez; sonra zaman donar, yalnız saniye kolu titrer
  hold: ['hit0', 'hit1', 'hit2', 'hit1', 'hit2', 'hit1', 'hit2', 'hit1', 'hit2'],
  holdMs: 80,
  glint: { ms: 245, at: [40, 54], f: 'prep1', eye: [18, 45, 48, 19] },
  burst: [58, 108],
  main: [29, 18, 58, 118],
  // saat telefonda ekranın sağ kenarı (kare sütunu 96) ile yüz arasında; VS damgası ondan kaçar (`keep`)
  vs: {
    at: [31, 9],
    talk: ['vs1', 'vs0', 'vs2', 'vs0'],
    rest: 'vs2',
    blink: 'vs3',
    keep: [57, 9, 39, 51],
  },
  quick: 'swing2',
  // kalınlaşan hava hışırtısı → tok metal vuruş + kilit "şak"ı → yarıda kesilen tek tik
  sound: {
    draw: [{ type: 'noise', f: 2600, f2: 520, q: 1.6, d: 0.16, v: 0.08, in: 0.07 }],
    hit: [
      { type: 'noise', f: 1200, q: 0.8, d: 0.04, v: 0.06 },
      { type: 'triangle', f: 125, f2: 48, d: 0.24, v: 0.055 },
      { f: 634, d: 0.22, v: 0.018 },
      { f: 1013, d: 0.16, v: 0.012 },
      { f: 1727, d: 0.1, v: 0.008 },
      { type: 'noise', f: 3800, q: 3, d: 0.022, v: 0.05, at: 0.09 },
      { type: 'triangle', f: 840, f2: 600, d: 0.04, v: 0.026, at: 0.09 },
      { type: 'triangle', f: 2150, d: 0.014, v: 0.022, at: 0.43, flat: true },
    ],
  },
  prop: { frames: Array.from({ length: 12 }, (_, i) => sheet(i)), n: 12 },
};
