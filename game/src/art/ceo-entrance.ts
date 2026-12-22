import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * CEO'nun boss giriş sahnesi (`gm`; Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): bir eli kravatında,
 * gözü telefonda; bildirim gelince telefonu tepeye savurur, ceketi iki yana açılır (kırmızı astar), telefon havada
 * patlar, öbür eliyle gözlüğünü indirip gülümser. Saha sprite'ının büyütülmüşü değil: aynı kimlik ve palet
 * (art/ceo-art.ts), 120×140 karede yeniden çizilmiş tam figür, sola (kahramana) bakan 3/4 ön.
 *
 * Kareler: `prep0..1` vitrin duruşu (rozet şişer, camda kırmızı göz), `toss0..1` savuruş (iz ışığı, havada telefon),
 * `hit0..2` donan poz (astar, kravat, bildirim halkaları), `vs0..3` VS duruşu. Poz = eklem noktaları (`Rig`).
 */
const SUIT = tones('#050507', '#0d0d13', '#181920', '#262831', '#424554', '#7c8299');
const LEG_FAR = tones('#040406', '#0a0a0f', '#111218', '#1a1b22', '#2a2c36', '#424554');
const LAPEL = tones('#030304', '#101117', '#1e1f28', '#33353f', '#545869', '#8b91a6');
const LINING = tones('#2c0510', '#4c0a1c', '#741428', '#a02238', '#c83a4c', '#ea6a70');
const SHIRT = tones('#4a5078', '#8088a8', '#b0b9d0', '#dfe4ee', '#f8f8f6', '#ffffff');
const SKIN = tones('#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6');
const SHOE = tones('#050509', '#0c0c13', '#171822', '#282a3a', '#50566e', '#c3cbdd');
const BELT = tones('#07070b', '#101018', '#1b1c28', '#2c2e40', '#474b62', '#8890a8');
const METAL = tones('#2f3142', '#555a70', '#7f869c', '#abb2c3', '#d3d8e3', '#ffffff');
const TIE = tones('#4e2c08', '#8a5410', '#c4861a', '#eeb92c', '#ffdf66', '#fff6c0');
const HAIR = tones('#2f3142', '#555a70', '#7f869c', '#abb2c3', '#d3d8e3', '#ffffff');
const RED = tones('#4c0a1a', '#8a1730', '#c02a42', '#ea4257', '#ff7b81', '#ffc2b8');
const CASE = tones('#05070c', '#0b0e18', '#161a28', '#262c3e', '#4a536c', '#98a4bf');
const MOUTH = tones('#33090f', '#33090f', '#4a0d18', '#6a1420', '#6a1420', '#6a1420');
const TEETH = tones('#8c97bb', '#9aa3bd', '#c8cfdd', '#e9edf4', '#ffffff', '#ffffff');
const TONGUE = tones('#8a2a3a', '#b8404f', '#d8606a', '#e87a80', '#f4a0a0', '#ffc2b8');
const PAPER = tones('#4a5078', '#9aa3bd', '#c8cfdd', '#f4f1ea', '#ffffff', '#ffffff');
const K = '#07080e',
  GLOW = '#ff2d3d',
  GLOW_HI = '#ff9a94',
  GLOW_LO = '#7a0f22';

const W = 120,
  H = 140,
  FOOT = 134;

type Eyes = 'cool' | 'glare' | 'over' | 'off';
type Mouth = 'smirk' | 'grin' | 'talk' | 'laugh';
type Hand = 'fist' | 'open' | 'pinch' | 'hold';
type Quad = [Pt, Pt, Pt, Pt];
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
  /** `pinch`: parmak uçlarının değdiği nokta */
  to?: Pt;
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Phone {
  at: Pt;
  /** açı (radyan), yarı en, yarı boy */
  a: number;
  w: number;
  h: number;
  screen: 'mail' | 'alarm' | 'flash';
  badge: number;
  /** eldeyse parmaklar kenarı sarar; havadaysa yok */
  held: boolean;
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
  /** kaş: iç ucun inişi (çatık +) */
  brow: number;
  /** ensede uçuşan tutam boyu (0 = yapışık) */
  blow: number;
  /** kravatın orta ve uç noktası (boyun dibine göre) */
  tie: [Pt, Pt];
  /** izleyicinin solundaki (L) ve sağındaki (R) kol, bacak: diz, ayak */
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  phone: Phone;
  /** ceket: önü kavuşmuş, açık, ya da savrulup astarını gösteren iki kanat (kenar noktaları) */
  coat: 'shut' | 'open' | 'wing';
  wings?: [Pt[], Pt[]];
  /** arkadan geçen ışık: çalan telefonun halkaları */
  glow?: (x: number, y: number) => string | null;
  /** önden geçen savuruş izi */
  slash?: (x: number, y: number) => string | null;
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

/** Paralelkenarın içini (s, t) ∈ [0,1]² ile boyar (telefon ekranı, camlar). */
function pane(c: Cel, [A, B, , D]: Quad, f: (s: number, t: number) => string | null) {
  const ex = B[0] - A[0],
    ey = B[1] - A[1],
    fx = D[0] - A[0],
    fy = D[1] - A[1],
    det = ex * fy - ey * fx,
    xs = [A[0], B[0], D[0], B[0] + fx],
    ys = [A[1], B[1], D[1], B[1] + fy];
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      const hx = x + 0.5 - A[0],
        hy = y + 0.5 - A[1],
        s = (hx * fy - hy * fx) / det,
        t = (ex * hy - ey * hx) / det;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      const col = f(s, t);
      if (col) c.px(col, x, y);
    }
}

// ---------- parçalar ----------
/** Ütülü pantolon paçası + sivri, cilalı ayakkabı. */
function leg(c: Cel, ramp: Tones, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot;
  c.poly(
    SHOE,
    [
      [x - 6 * dir, y - 9],
      [x + 5 * dir, y - 9],
      [x + 12 * dir, y - 5],
      [x + 17 * dir, y - 1.6],
      [x + 16 * dir, y],
      [x - 6 * dir, y],
      [x - 7 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.6 ? 1 : b > y - 4 ? 3 : b > y - 7 ? 4 : 3),
  );
  c.line('#ffffff', [
    [x + 7 * dir, y - 5.4],
    [x + 10 * dir, y - 4.4],
  ]).px('#8f99b4', x + 12 * dir, y - 3.4);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 9],
    [...lerp(hip, knee, 0.55), 8.2],
    [...knee, 6.9],
    [...lerp(knee, ank, 0.55), 6.1],
    [...ank, 5.8],
  ]);
  // ütü çizgisi: kalçadan paçaya tek parıltı
  c.crease(id, 1, [
    [hip[0] - 1, hip[1] + 8],
    [knee[0] - 1, knee[1]],
    [ank[0] - 0.5, ank[1] + 3],
  ]);
  c.crease(id, -1, [
    [knee[0] - 5, knee[1] + 2],
    [knee[0], knee[1] + 3.4],
    [knee[0] + 5, knee[1] + 1.6],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] + 1],
    [ank[0] + 5, ank[1] - 1],
  ]);
}

/** Ceket kolu (vatkalı omuz), manşet, altın kol düğmesi. */
function arm(c: Cel, s: Pt, l: Limb) {
  const d = Math.hypot(l.ha[0] - l.el[0], l.ha[1] - l.el[1]) || 1,
    at = (n: number) => lerp(l.el, l.ha, Math.max(0.2, 1 - n / d));
  c.limb(SHIRT, [
    [...at(8), 5.4],
    [...at(4.2), 5.5],
  ]);
  const id = c.limb(
    SUIT,
    [
      [...s, 9.2],
      [...lerp(s, l.el, 0.5), 8],
      [...l.el, 7],
      [...at(8.6), 6.3],
    ],
    { cast: [1, 2] },
  );
  // dirsek ve üst kol kıvrımları
  const nx = -(l.ha[1] - l.el[1]) / d,
    ny = (l.ha[0] - l.el[0]) / d,
    m = lerp(s, l.el, 0.6);
  c.crease(id, -1, [
    [l.el[0] - nx * 6, l.el[1] - ny * 6],
    [l.el[0] + nx * 2, l.el[1] + ny * 2],
  ]);
  c.crease(id, 1, [
    [l.el[0] - nx * 5 + 1, l.el[1] - ny * 5 - 2],
    [l.el[0] + nx * 1 + 1, l.el[1] + ny * 1 - 2],
  ]);
  c.crease(id, -1, [
    [m[0] - 5, m[1] - 1],
    [m[0] + 1, m[1] + 2],
    [m[0] + 6, m[1] + 1],
  ]);
  const [bx, by] = at(5.4);
  c.box('#eeb92c', Math.round(bx), Math.round(by), 2, 2).px('#fff6c0', bx, by);
}

function hand(c: Cel, l: Limb) {
  const [x, y] = l.ha,
    d = Math.hypot(x - l.el[0], y - l.el[1]) || 1,
    ux = (x - l.el[0]) / d,
    uy = (y - l.el[1]) / d;
  if (l.hand === 'open') {
    for (const [a, n, r] of [
      [-0.66, 10, 1.9],
      [-0.24, 12, 2],
      [0.16, 12, 2],
      [0.56, 10, 1.8],
      [1.4, 8.4, 2.1],
    ]) {
      const fx = ux * Math.cos(a) - uy * Math.sin(a),
        fy = ux * Math.sin(a) + uy * Math.cos(a);
      c.limb(SKIN, [
        [x + fx * 3, y + fy * 3, r + 0.3],
        [x + fx * n, y + fy * n, r],
      ]);
    }
    c.ball(SKIN, x, y, 5.6, 5.4, { edge: 'none' });
    return;
  }
  if (l.hand === 'pinch') {
    const [tx, ty] = l.to ?? [x - 8, y - 4];
    // üç parmak kapalı, işaret ve başparmak çerçeveyi tutar
    c.ball(SKIN, x, y, 5.4, 5.2);
    for (const [a, b] of [
      [-2.4, 3.4],
      [-3.2, 0.8],
    ] as Pt[])
      c.ball(SKIN, x + a, y + b, 3, 1.9);
    c.limb(SKIN, [
      [x - 1, y + 2.4, 2],
      [tx + 2, ty + 2.6, 1.7],
    ]);
    c.limb(SKIN, [
      [x - 1, y - 3, 2.2],
      [(x + tx) / 2, Math.min(y, ty) - 3.6, 2],
      [tx, ty - 1.4, 1.7],
    ]);
    c.px('#ffe7c6', tx, ty - 2);
    return;
  }
  c.ball(SKIN, x, y, 5.6, 5.2);
  if (l.hand === 'hold') return;
  for (let i = 0; i < 4; i++) c.ball(SKIN, x - 4 + i * 2.7, y + 1.6, 1.8, 2.7);
  c.limb(SKIN, [
    [x - 3.5, y - 2.4, 1.8],
    [x + 1.8, y - 2, 1.7],
  ]);
}

/** Bükülen kravat: omurga + yarı genişlikler; ton eksene uzaklıktan. */
function necktie(c: Cel, k: Pt, m: Pt, e: Pt) {
  const p: Pt[] = [k, lerp(k, m, 0.55), m, lerp(m, e, 0.72), e],
    w = [1.7, 2.8, 3.9, 4.8, 0.5],
    a: Pt[] = [],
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
  const id = c.poly(
    TIE,
    [...a, ...b],
    (x, y) => {
      // en yakın omurga parçasına dik uzaklık; ışık sol üst
      let best = 1e9,
        side = 0;
      for (let i = 0; i < p.length - 1; i++) {
        const dx = p[i + 1][0] - p[i][0],
          dy = p[i + 1][1] - p[i][1],
          l = Math.hypot(dx, dy) || 1,
          t = Math.max(0, Math.min(1, ((x - p[i][0]) * dx + (y - p[i][1]) * dy) / (l * l))),
          ex = x - p[i][0] - dx * t,
          ey = y - p[i][1] - dy * t,
          q = Math.hypot(ex, ey);
        if (q < best) {
          best = q;
          side = (ex * 0.61 + ey * 0.79) / w[2];
        }
      }
      return side < -0.45 ? 5 : side < 0.05 ? 4 : side < 0.55 ? 3 : 2;
    },
    { cast: [2, 2] },
  );
  // ince ipek şeritler
  for (const t of [0.35, 0.8, 1.25, 1.65]) {
    const q = t < 1 ? lerp(k, m, t) : lerp(m, e, t - 1);
    c.crease(id, -1, [
      [q[0] - 4, q[1] + 2],
      [q[0] + 4, q[1] - 1],
    ]);
  }
}

/** Savrulan ceket kanadı: dışı takım kumaşı, içi kırmızı astar; kıvrımlar omuzdan (`o`) dağılır. */
function wing(c: Cel, o: Pt, pts: Pt[], ph: number) {
  c.poly(SUIT, [o, ...pts], flat(3), {}, true);
  c.poly(
    LINING,
    [o, ...pts.map((p, i): Pt => [lerp(p, o, 0.07)[0], lerp(p, o, 0.07)[1] + (i < 2 ? 1.6 : 0)])],
    (x, y) => {
      const w = Math.sin(Math.atan2(y - o[1], x - o[0]) * 13 + ph) + (x < o[0] ? 0.25 : -0.1);
      return w > 0.85 ? 5 : w > 0.3 ? 4 : w > -0.35 ? 3 : w > -0.8 ? 2 : 1;
    },
    {},
    true,
  );
}

function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    open = r.coat !== 'shut',
    wide = r.coat === 'wing',
    M = (...p: Pt[]) => p.map(([u, v]) => P(u, v));
  // pantolonun üstü
  c.poly(
    SUIT,
    M([-14, len - 6], [15, len - 6], [16, len + 7], [4, len + 11], [-4, len + 11], [-16, len + 7]),
    (x, y) => toneOf(T.from(x, y)[0] / 19, 0.15),
    {},
    false,
  );
  // gömlek
  const sh = c.poly(
    SHIRT,
    M(
      [-7, -5],
      [-18, 0],
      [-20, 8],
      [-14, len - 10],
      [-13.4, len + 1],
      [13.6, len + 1],
      [14, len - 10],
      [20, 8],
      [18, 0],
      [7, -5],
    ),
    (x, y) => {
      const [u, v] = T.from(x, y),
        k = v / len;
      return toneOf((u + 2) / 21, (k - 0.4) * 0.8 - Math.sin(Math.min(1, Math.max(0, k)) * 4.6) * 0.18);
    },
    { cast: [1, 2] },
  );
  const cr = (id: number, d: number, ...p: Pt[]) => c.crease(id, d, M(...p));
  cr(sh, -1, [-13, len - 6], [-7, len - 4], [-4, len - 5]);
  cr(sh, -1, [12, len - 9], [6, len - 5], [3, len - 6]);
  cr(sh, -1, [-14, 14], [-9, 18]);
  cr(sh, -1, [13, 13], [8, 18]);
  c.line('#8088a8', M([-0.4, 8], [-0.4, len - 1]), sh);
  for (const v of [len - 6, len - 13]) c.px('#4a5078', ...P(1.6, v), sh);
  // kemer + toka
  c.poly(BELT, M([-14, len - 1], [14.4, len - 1], [14.4, len + 3.6], [-14, len + 3.6]), (x, y) =>
    toneOf(T.from(x, y)[0] / 18, -0.1),
  );
  c.poly(METAL, M([-4.6, len - 1.6], [3, len - 1.6], [3, len + 4], [-4.6, len + 4]), flat(4));
  c.poly(BELT, M([-2.4, len], [1, len], [1, len + 2.4], [-2.4, len + 2.4]), flat(2), { edge: 'none' });
  // boyun, yaka, kravat
  c.limb(SKIN, [
    [...P(-0.6, -9), 6.6],
    [...P(-0.4, 0), 6.4],
  ]);
  c.poly(SKIN, M([-5, -2], [4.4, -2], [1, 6], [-2, 6]), flat(2), { edge: 'none' });
  const knot = P(-0.4, 6),
    tie = () => necktie(c, knot, P(...r.tie[0]), P(...r.tie[1]));
  if (!wide) tie();
  const near = (x: number, y: number) => {
    const [u, v] = T.from(x, y);
    return toneOf((u - 1) / 25, (v - 12) / 34);
  };
  if (!wide) {
    // ön paneller: vatkalı omuz, dar bel, etek
    const gap = open ? 0 : 1,
      far = c.poly(
        SUIT,
        M(
          [-8, -4.6],
          [-20, -2.4],
          [-25, 3],
          [-24, 12],
          [-18.6, 22],
          [-17.6, 28],
          [-20.6, len + 9],
          [-14, len + 11],
          [gap ? -1 : -8.6, len + 10],
          [gap ? 0 : -9, 26],
          [gap ? -2 : -10.4, 14],
        ),
        near,
        { cast: [1, 2] },
        true,
      ),
      nr = c.poly(
        SUIT,
        M(
          [7, -4.8],
          [20, -2.6],
          [26, 3],
          [25, 13],
          [19.4, 22],
          [18.6, 28],
          [22, len + 9],
          [13, len + 11.6],
          [gap ? -3 : 5.4, len + 10.4],
          [gap ? -3.6 : 5.4, 26],
          [gap ? 1 : 6.4, 14],
        ),
        near,
        { cast: [-1, 2] },
        true,
      );
    cr(far, -1, [-19, 19], [-14, 23], [-10, 23.6]);
    cr(far, 1, [-19, 17], [-14, 21]);
    cr(far, -1, [-16, 28], [-16.6, len + 7]);
    cr(nr, -1, [19, 19], [13, 24], [8, 24.4]);
    cr(nr, 1, [19, 17], [13, 21.6]);
    cr(nr, -1, [15, 27], [16, len + 8]);
    cr(nr, -1, [9.6, 28], [10, len + 9]);
    cr(nr, 1, [8, 28], [8.4, len + 8]);
    if (gap) {
      // düğme + kavuşma kenarı
      const [bx, by] = P(-0.6, 25.4).map(Math.round) as Pt;
      c.box('#5f6478', bx, by, 2, 2).px('#c3cbdd', bx, by);
      c.line('#050507', M([-3.6, 27], [-3.2, len + 9]));
    }
    lapels(c, P, gap ? 24 : 27, gap ? 1 : 0);
  } else {
    // omuz parçaları + dışa devrilen yakalar
    c.poly(SUIT, M([-6, -5], [-20, -3], [-26, 3], [-25, 13], [-19, 16], [-14, 12], [-9, 3]), near, {}, true);
    c.poly(SUIT, M([6, -5], [20, -3], [27, 3], [26, 13], [20, 16], [15, 12], [9, 3]), near, {}, true);
    c.poly(LAPEL, M([-6, -5], [-12, -4], [-18, 5], [-22, 18], [-16.6, 20], [-12, 9], [-8, 2]), (x, y) =>
      T.from(x, y)[0] < -13 ? 5 : 4,
    );
    c.poly(LAPEL, M([6, -5], [12, -4], [19, 5], [24, 18], [18, 21], [13, 9], [8, 2]), (x, y) =>
      T.from(x, y)[0] < 14 ? 4 : 3,
    );
    tie();
  }
  // gömlek yakası düğümün iki yanında
  c.poly(SHIRT, M([-8.6, -7], [-4, -3.6], [-1.4, 4.2], [-8, 8.4], [-12, -1]), flat(4), { cast: [0, 1] });
  c.poly(SHIRT, M([7.6, -7], [3.4, -3.6], [0.6, 4.2], [7.6, 8], [12, -1]), flat(3), { cast: [0, 1] });
  c.poly(TIE, M([-3.6, 2.6], [2.8, 2.6], [1.8, 8.6], [-2.4, 8.6]), (x) =>
    x < knot[0] - 1 ? 5 : x < knot[0] + 1 ? 4 : 2,
  );
}

/** Sivri saten yakalar + yaka rozeti + cep mendili. */
function lapels(c: Cel, P: (u: number, v: number) => Pt, end: number, shut: number) {
  const M = (...p: Pt[]) => p.map(([u, v]) => P(u, v)),
    f = c.poly(
      LAPEL,
      M(
        [-7, -5],
        [-12.6, -4],
        [-15.4, 3.4],
        [-19.4, 3.4],
        [-15.6, 11],
        [shut ? -2.6 : -8.4, end],
        [shut ? -3 : -9.4, 13],
        [-8.6, 3],
      ),
      (x, y) => (x + y * 0.3 < P(-13, 5)[0] + P(-13, 5)[1] * 0.3 ? 5 : 4),
      { cast: [1, 1] },
    ),
    n = c.poly(
      LAPEL,
      M(
        [6.4, -5],
        [12.6, -4],
        [16, 3.4],
        [20.6, 3.2],
        [16.4, 11.4],
        [shut ? -1.4 : 5.4, end],
        [shut ? 3.4 : 6.4, 13],
        [8, 3],
      ),
      (x) => (x < P(11, 5)[0] ? 4 : 3),
      { cast: [-1, 1] },
    );
  c.crease(f, -2, M([-15.4, 4.6], [-11.4, 6]));
  c.crease(n, -2, M([16, 4.6], [12, 6]));
  const [px, py] = P(-13.4, 9).map(Math.round) as Pt;
  c.box('#ea4257', px, py, 3, 3)
    .px('#ffc2b8', px, py)
    .px('#8a1730', px + 2, py + 2);
  const [mx, my] = P(12, 17).map(Math.round) as Pt;
  c.stamp(mx, my, ['..P...', '.PpP..', 'PppppP', 'dddddd'], { p: '#ea4257', P: '#ff9a96', d: '#05050a' });
}

// ---------- baş ----------
function headOf(c: Cel, r: Rig) {
  const R = rot(r.head, r.nod),
    P = R.to,
    [hx, hy] = r.head,
    M = (...p: Pt[]) => p.map(([u, v]) => P(u, v)),
    box: [number, number, number, number] = [hx - 24, hy - 24, hx + 26, hy + 26];
  const jaw = { smirk: 0, grin: 0, talk: 0.8, laugh: 2 }[r.mouth];
  const skull = (x: number, y: number) => {
    const [u, v] = R.from(x, y),
      ax = u / 14.2,
      ay = (v + 1) / 15.4,
      bx = (u + 1.8) / 12.2,
      by = (v - 7.4 - jaw / 2) / (12 + jaw / 2),
      q = ax * ax + ay * ay,
      j = Math.abs(bx) ** 3 + Math.abs(by) ** 3;
    if (q > 1 && j > 1) return 0;
    return q <= 1 && (j > 1 || v < 4)
      ? toneOf(ax * 0.95, ay * 0.88)
      : toneOf(bx * 0.93, Math.max(-0.6, by * 0.62 + 0.04));
  };
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  // alın çizgileri, elmacık, çene
  c.crease(id, -1, M([-10, -9.4], [-4, -10], [4, -9]));
  c.crease(id, 1, M([2.4, 4.6], [7, 4]));
  c.crease(id, -1, M([6, 7], [4.6, 11], [3.4, 15]));
  if (!jaw) c.crease(id, -1, M([-6.6, 17], [-2.4, 17.4]));
  c.crease(id, 1, M([-7, 15.8], [-3, 16]));
  // kulak
  const ear = c.ball(SKIN, ...P(11, 2.4), 3.4, 4.8);
  c.crease(ear, -2, M([10.4, 0], [12.4, 1], [11, 4.4]));

  // saç: alından enseye geriye taranmış hacim, enseden tutamlar
  const b = r.blow;
  if (b)
    for (const [u, v, n, w] of [
      [12, -13, 1, 2.6],
      [16, -6, 1.25, 3],
      [16.6, 1, 1.1, 2.8],
      [15, 8, 0.8, 2.4],
    ])
      c.limb(HAIR, [
        [...P(u, v), w + 1.4],
        [...P(u + b * n * 0.6, v - b * 0.12 * n + 0.6), w],
        [...P(u + b * n, v - b * 0.3 * n), 0.9],
      ]);
  const hr = c.poly(
    HAIR,
    M(
      [-11.8, -9.6],
      [-11.8, -13.6],
      [-8, -18.4],
      [0, -20.4],
      [8, -18.6],
      [14, -13.4],
      [17, -6],
      [17.2, 1],
      [15.8, 6],
      [19.4, 8.4],
      [15, 9.6],
      [16.2, 12.6],
      [11.6, 10.4],
      [13.4, 5],
      [13.6, 0],
      [11.2, -3.4],
      [9.2, 1],
      [7.4, 3.4],
      [7, -4.4],
      [4.6, -10.4],
      [-3.4, -10],
      [-7.8, -12.2],
    ),
    (x, y) => {
      const [u, v] = R.from(x, y);
      return Math.min(4, toneOf((u + 1) / 19, (v + 1) / 20));
    },
    { cast: [0, 1] },
    true,
  );
  // tarak izleri: her biri alın çizgisinden çıkar, tepeden geriye açılır (koyu oluk + yanında parıltı)
  for (const q of [
    [
      [-9.6, -11.6],
      [-6.4, -16],
      [0.6, -17.8],
      [8, -15.4],
      [13, -9.6],
      [15, -2],
      [14.6, 5],
    ],
    [
      [-5.4, -11.8],
      [-1.4, -15],
      [4.6, -14.6],
      [9.8, -10.6],
      [12.8, -4],
    ],
    [
      [-0.6, -11],
      [3, -12.6],
      [7.2, -8.8],
      [9.8, -3.4],
    ],
  ] as Pt[][]) {
    c.crease(hr, -2, M(...q));
    c.crease(hr, 1, M(...q.slice(0, -1).map(([u, v]): Pt => [u + 0.4, v - 1.3])));
  }
  c.crease(hr, -1, M([-10.4, -14], [-6.6, -18], [0, -19.4]));

  glasses(c, r, P);

  // burun: köprüden uca, sola
  c.limb(
    SKIN,
    [
      [...P(-6.2, 0.6), 1.4],
      [...P(-8, 4), 2.1],
      [...P(-9.2, 6.4), 2.8],
    ],
    { edge: 'shade' },
  );
  c.line('#ffe7c6', M([-8, 2], [-9.8, 5.4]))
    .px('#5e2a30', ...P(-7.6, 8.4))
    .px('#5e2a30', ...P(-10.6, 8.2));
  if (r.eyes === 'over') frameOver(c, P);
  mouth(c, r.mouth, P, id);
  // kaşlar: kalın, gümüş; iç uç aşağı
  const w = r.brow;
  for (const [d, col] of [
    [-1, '#d3d8e3'],
    [0, '#8d93a8'],
    [1, '#3c3f52'],
  ] as [number, string][]) {
    c.line(
      col,
      M([-4, -6 + w * 1.7 + d], [1, -7.6 + w * 0.4 + d], [6, -8.6 + d], [9.4, -7.4 + d - (d < 0 ? -1 : 0)]),
    );
    c.line(col, M([-13, -8 + d], [-10.4, -7.8 + w * 0.3 + d], [-7.6, -6 + w * 1.7 + d]));
  }
}

/** Camın arkasında yanan göz: içe eğik yarık; `hot` patlamadan önce büyür. `n` = iç uç hangi yanda (0 sol, 1 sağ). */
function lens(c: Cel, q: Quad, inner: 0 | 1, hot: number) {
  pane(c, q, (s, t) => {
    const e = inner ? 1 - s : s,
      k = (e - 0.1) / 0.76,
      gloss = s + t * 0.45;
    if (hot && k > 0 && k < 1) {
      const mid = 0.72 - 0.42 * k,
        th = (hot > 1 ? 0.34 : 0.21) * Math.sqrt(Math.sin(k * Math.PI)),
        d = Math.abs(t - mid);
      if (d < th * 0.42) return hot > 1 ? '#ffffff' : GLOW_HI;
      if (d < th) return GLOW;
      if (d < th * 1.7) return GLOW_LO;
    }
    if (gloss > 1.02 && gloss < 1.14) return '#c3cbdd';
    if (gloss > 0.16 && gloss < 0.25) return '#5f6b8c';
    return t < 0.16 ? '#2a2f42' : K;
  });
}
function glasses(c: Cel, r: Rig, P: (u: number, v: number) => Pt) {
  const Q = (a: number, b: number, d: number, e: number): Quad => [P(a, d), P(b, d), P(b, e), P(a, e)];
  if (r.eyes === 'over') {
    // gözlük burnun ucuna inmiş: üstünden bakan kızıl gözler
    for (const [a, b, inner] of [
      [-14, -7.4, 1],
      [-4.2, 7.4, 0],
    ] as [number, number, 0 | 1][]) {
      const w = b - a;
      pane(c, Q(a, b, -5, 2), (s, t) => {
        const e = inner ? 1 - s : s,
          lid = 0.42 - 0.34 * e;
        if (t < lid - 0.12) return null;
        if (t < lid + 0.04) return '#1d1723';
        const ix = (e - (inner ? 0.46 : 0.4)) * w,
          iy = (t - 0.62) * 7,
          q = Math.hypot(ix, iy);
        if (q < 0.95) return '#2a040c';
        if (q < 2) return GLOW;
        if (q < 2.7) return '#8a1730';
        return t > 0.9 ? '#c67458' : e > 0.95 ? '#c8cfdd' : '#ffffff';
      });
    }
    c.px('#ffffff', ...P(-1.2, -1.8)).px('#ffffff', ...P(-11.8, -1.8));
    return;
  }
  const hot = r.eyes === 'glare' ? 2 : r.eyes === 'cool' ? 1 : 0;
  // sap, cam çerçevesi, köprü
  for (const d of [0, 1]) c.line(K, [P(8, -3.6 + d), P(12, -2.4 + d)]);
  c.poly(CASE, Q(-15.4, -6.4, -5.2, 2.2), flat(1), { edge: 'none' });
  c.poly(CASE, Q(-5, 9.4, -5.2, 2.6), flat(1), { edge: 'none' });
  c.line(K, [P(-7, -3.8), P(-4, -3.8)]).line('#5f6b8c', [P(-7, -4.8), P(-4, -4.8)]);
  lens(c, Q(-14.6, -7, -4.4, 1.6), 1, hot);
  lens(c, Q(-4.2, 8.6, -4.4, 1.9), 0, hot);
}
/** İndirilmiş gözlük (burnun ve elmacığın önünde). */
function frameOver(c: Cel, P: (u: number, v: number) => Pt) {
  const Q = (a: number, b: number, d: number, e: number): Quad => [P(a, d), P(b, d), P(b, e), P(a, e)];
  for (const d of [0, 1]) c.line(K, [P(8.6, 4.4 + d), P(13, 1 + d)]);
  c.line(K, [P(-8, 5), P(-4, 5)]);
  lens(c, Q(-15.6, -7.6, 3.8, 8), 1, 0);
  lens(c, Q(-4.6, 9, 3.8, 8.6), 0, 0);
}

/** Ağız: diş dolu gülüş, konuşma, kahkaha, tek köşeli sırıtış. Köşeler hep yukarı. */
function mouth(c: Cel, m: Mouth, P: (u: number, v: number) => Pt, face: number) {
  const M = (...p: Pt[]) => p.map(([u, v]) => P(u, v));
  // yanak kıvrımı
  if (m !== 'smirk') c.line('#96493f', M([-2.6 + 9, 7], [8, 9.4], [7.6, 12]), face);
  c.line('#c67458', M([-13, 8.4], [-13.4, 11]), face);
  if (m === 'smirk') {
    c.line('#33090f', M([-11, 12.6], [-6, 13.4], [-0.4, 12.4], [4, 9.8]));
    c.line('#fffdf6', M([-2, 12], [2, 10.4])).px('#33090f', ...P(4.6, 8.8));
    c.line('#96493f', M([-8, 15.4], [-3, 15.2]), face);
    return;
  }
  const big = m === 'laugh',
    y1 = m === 'grin' ? 15.6 : big ? 18.6 : 16.6;
  c.poly(
    MOUTH,
    M(
      [-13.4, 9.6],
      [-9, 10.8],
      [-4, 11],
      [1.6, 10],
      [6.6, 7.4],
      [6, 12],
      [2.4, y1 - 1.6],
      [-3, y1],
      [-8.4, y1 - 0.4],
      [-12, 13.4],
    ),
    flat(3),
    {},
    true,
  );
  const lo = m === 'grin' ? 14.6 : 13.6,
    th = c.poly(
      TEETH,
      M(
        [-12, 10.8],
        [-9, 11.8],
        [-4, 12],
        [1.6, 11],
        [5.4, 9],
        [4.4, lo - 1.6],
        [0.6, lo],
        [-4, lo + 0.4],
        [-9, lo],
      ),
      (_, y) => (y < P(0, 12.8)[1] ? 4 : 3),
      { edge: 'none' },
    );
  for (const u of [-9.4, -6.4, -3.2, 0, 3]) c.line('#9aa3bd', M([u, 9], [u + 0.3, 16]), th);
  if (m === 'grin') {
    c.line('#9aa3bd', M([-11, 12.6], [-4, 13.4], [1.6, 12.6], [5, 10.8]), th);
    c.px('#ffffff', ...P(-7.6, 12)).px('#ffffff', ...P(-1.4, 12));
  } else c.ball(TONGUE, ...P(-3.6, y1 - 1.8), big ? 5 : 4, big ? 2.6 : 1.8, { edge: 'none' });
}

// ---------- telefon ----------
/** Telefon: çerçeve, zarflı ekran, köşesinden taşan bildirim rozeti; eldeyse parmaklar iki kenarı sarar. */
function phone(c: Cel, p: Phone) {
  const R = rot(p.at, p.a).to,
    { w, h } = p,
    M = (...q: Pt[]) => q.map(([u, v]) => R(u, v));
  c.poly(
    CASE,
    M(
      [-w + 1.4, -h],
      [w - 1.4, -h],
      [w, -h + 1.4],
      [w, h - 1.4],
      [w - 1.4, h],
      [-w + 1.4, h],
      [-w, h - 1.4],
      [-w, -h + 1.4],
    ),
    (x, y) => {
      const q = rot(p.at, p.a).from(x, y);
      return q[0] < -w + 1.5 || q[1] < -h + 1.5 ? 5 : 3;
    },
    { cast: [2, 3] },
  );
  const al = p.screen === 'alarm',
    [bg, bar, ink, sh] = al
      ? [GLOW, '#8a1730', '#8a1730', '#c02a42']
      : ['#cfe6f8', '#7fa9c9', '#4a6282', '#93b7d3'];
  pane(
    c,
    M([-w + 1.7, -h + 1.7], [w - 1.7, -h + 1.7], [w - 1.7, h - 1.7], [-w + 1.7, h - 1.7]) as Quad,
    (s, t) => {
      if (p.screen === 'flash') return s + t > 1.7 ? '#ffd9d4' : '#ffffff';
      if (t < 0.1) return bar;
      // zarf
      const u = (s - 0.1) / 0.8,
        v = (t - 0.26) / 0.42;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
        const px = 1 / (w * 1.45),
          f = Math.min(u, 1 - u) * 1.25;
        if (Math.hypot((u - 0.5) * 1.5, v - 0.6) < 0.17) return al ? '#8a1730' : GLOW;
        if (Math.abs(v - f) < px * 1.1) return ink;
        if (v > 0.9) return sh;
        return '#ffffff';
      }
      if ((t > 0.77 && t < 0.82 && s > 0.12 && s < 0.88) || (t > 0.88 && t < 0.93 && s > 0.12 && s < 0.6))
        return al ? '#ffc2b8' : sh;
      return s + t < 0.5 ? (al ? '#ff7b81' : '#f4fbff') : bg;
    },
  );
  if (p.held) {
    c.limb(SKIN, [
      [...R(-w - 0.4, h + 0.6), 2.6],
      [...R(-w + 0.8, h - 7), 2.1],
      [...R(-w + 2.6, h - 10), 1.8],
    ]);
    for (const v of [2.4, 6, 9.4])
      c.limb(SKIN, [
        [...R(w + 0.6, h - v), 2],
        [...R(w - 1.6, h - v - 0.4), 1.8],
      ]);
  }
  const b = p.badge;
  if (b > 0) {
    const [x, y] = R(w - 0.6, -h + 1.2);
    c.ball(RED, x, y, b, b);
    const X = Math.round(x) - (b > 5 ? 1 : 0),
      t = b > 5 ? 2 : 1,
      n = Math.max(2, Math.round(b * 0.75)),
      Y = Math.round(y - b * 0.6);
    c.box('#ffffff', X, Y, t, n).box('#ffffff', X, Y + n + 1, t, t);
  }
}

// ---------- kompozisyon ----------
function draw(r: Rig): Cel {
  const c = new Cel(W, H);
  if (r.glow) c.light(r.glow);
  const T = rot(r.chest, r.tilt).to,
    sL = T(-20, 5.4),
    sR = T(20.6, 5.6),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    hL: Pt = [r.hip[0] - 7, r.hip[1] + 2],
    hR: Pt = [r.hip[0] + 7, r.hip[1] + 2];
  if (r.wings) {
    wing(c, T(-12, 2), r.wings[0], 0.4);
    wing(c, T(12, 2), r.wings[1], 1.9);
  } else {
    // arka etek: bacakların arasından astar
    c.poly(LINING, [T(-17, len - 4), T(18, len - 4), T(19, len + 9), T(0, len + 7), T(-18, len + 9)], (x) =>
      x < r.hip[0] - 6 ? 3 : 2,
    );
  }
  const arms: [Pt, Limb][] = [
    [sR, r.R],
    [sL, r.L],
  ];
  leg(c, LEG_FAR, hR, r.legR[0], r.legR[1], 1);
  leg(c, SUIT, hL, r.legL[0], r.legL[1], -1);
  const limb = (s: Pt, l: Limb) => {
    hand(c, l);
    arm(c, s, l);
    if (l.hand === 'hold') phone(c, r.phone);
  };
  for (const [s, l] of arms) if (l.back) limb(s, l);
  torso(c, r);
  headOf(c, r);
  if (!r.phone.held) phone(c, r.phone);
  for (const [s, l] of arms) if (!l.back) limb(s, l);
  if (r.slash) c.flare(r.slash);
  return c;
}

/** Savuruş izi: uçta kalınlaşan hilal; `a0 → a1` açı (derece, saat yönü artı). */
function arc(cx: number, cy: number, ro: number, th: number, a0: number, a1: number) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy);
    let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    while (a < a0) a += 360;
    if (a > a1) return null;
    const w = (th * (a - a0)) / (a1 - a0);
    if (d > ro || d < ro - w) return null;
    const e = (ro - d) / Math.max(1, w);
    return e < 0.22 ? '#ffffff' : e < 0.5 ? '#ffc2b8' : e < 0.8 ? '#ff7b81' : GLOW;
  };
}
/** Çalan telefon: iki yanında `n` kat yay, `grow` ile dışa açılır. */
function ring(cx: number, cy: number, n: number, grow: number) {
  return (x: number, y: number) => {
    const u = Math.abs(x - cx),
      v = Math.abs(y - cy),
      i = Math.round((Math.hypot(u, v) - 17.2 - grow) / 5.4);
    return i >= 0 && i < n && Math.abs(Math.hypot(u, v) - 17.2 - grow - i * 5.4) < 1.4 && v < u * 0.66
      ? '#ffffff'
      : null;
  };
}

// ---------- pozlar ----------
const prep = (f: number): Rig => ({
  hip: [63, 93],
  chest: [62, 55 + f],
  tilt: 0.02,
  head: [58, 36 + f - f],
  nod: f ? -0.04 : -0.16,
  eyes: f ? 'glare' : 'cool',
  mouth: f ? 'grin' : 'smirk',
  brow: f ? 1.3 : 0.7,
  blow: 0,
  tie: [
    [-1.2, 18],
    [-1.6, 34],
  ],
  L: { el: [27, 82], ha: [34, 80], hand: 'hold' },
  R: { el: [93, 81], ha: [67, 70], hand: 'fist' },
  legL: [
    [54, 113],
    [50, FOOT],
  ],
  legR: [
    [74, 113],
    [78, FOOT],
  ],
  phone: {
    at: [33, 69 - f],
    a: 0.14,
    w: 9,
    h: 14,
    screen: f ? 'alarm' : 'mail',
    badge: f ? 6.4 : 3.6,
    held: true,
  },
  coat: 'shut',
});

const TOSS: Rig[] = [
  // savuruş: telefon aşağıdan yukarı, öbür el ceketin önünü dışa açar
  {
    hip: [64, 94],
    chest: [64, 57],
    tilt: 0.05,
    head: [58, 37],
    nod: -0.1,
    eyes: 'glare',
    mouth: 'grin',
    brow: 1.3,
    blow: 7,
    tie: [
      [4, 17],
      [12, 28],
    ],
    L: { el: [33, 72], ha: [27, 58], hand: 'hold' },
    R: { el: [99, 78], ha: [108, 94], hand: 'fist' },
    legL: [
      [47, 113],
      [38, FOOT],
    ],
    legR: [
      [82, 113],
      [90, FOOT],
    ],
    phone: { at: [27, 46], a: -0.2, w: 8.4, h: 13, screen: 'flash', badge: 6, held: true },
    coat: 'wing',
    wings: [
      [
        [36, 74],
        [30, 90],
        [33, 108],
        [46, 106],
        [54, 96],
      ],
      [
        [92, 66],
        [106, 84],
        [111, 100],
        [100, 112],
        [84, 108],
        [74, 96],
      ],
    ],
    slash: arc(71, 60, 52, 18, 92, 183),
  },
  // telefon havada patlar, ceket iki yana sonuna kadar açık
  {
    hip: [63, 95],
    chest: [65, 58],
    tilt: 0.09,
    head: [62, 37],
    nod: 0.08,
    eyes: 'glare',
    mouth: 'laugh',
    brow: 1.1,
    blow: 11,
    tie: [
      [6, 14],
      [20, 12],
    ],
    L: { el: [30, 62], ha: [27, 48], hand: 'open', back: true },
    R: { el: [100, 72], ha: [106, 60], hand: 'open' },
    legL: [
      [43, 113],
      [32, FOOT],
    ],
    legR: [
      [86, 113],
      [95, FOOT],
    ],
    phone: { at: [30, 20], a: 0.4, w: 8.6, h: 13, screen: 'flash', badge: 7, held: false },
    coat: 'wing',
    wings: [
      [
        [30, 66],
        [12, 84],
        [7, 101],
        [22, 104],
        [34, 114],
        [46, 106],
        [54, 96],
      ],
      [
        [98, 66],
        [111, 80],
        [116, 100],
        [104, 106],
        [94, 116],
        [82, 107],
        [74, 96],
      ],
    ],
    glow: ring(30, 20, 1, 1.8),
  },
];

/** donan poz; `f` 0 vuruş, 1–2 rüzgâr (astar, kravat, halka) */
const hit = (f: number): Rig => ({
  hip: [64, 95],
  chest: [67, 58],
  tilt: 0.07,
  head: [67, 37],
  nod: -0.08,
  eyes: 'over',
  mouth: 'grin',
  brow: 1.4,
  blow: 9 + (f % 2) * 2,
  tie: [
    [4 + f, 16 - f],
    [17 + (f % 2) * 2, 24 - f * 2],
  ],
  L: { el: [33, 58], ha: [28, 38], hand: 'hold', back: true },
  R: { el: [104, 70], ha: [87, 48], hand: 'pinch', to: [77, 43] },
  legL: [
    [42, 113],
    [30, FOOT],
  ],
  legR: [
    [86, 113],
    [94, FOOT],
  ],
  phone: { at: [27, 24], a: -0.1, w: 10, h: 15, screen: 'alarm', badge: [8.4, 7.4, 8][f], held: true },
  coat: 'wing',
  wings: [
    [
      [36, 70],
      [18 - f, 84 + f],
      [9 - (f % 2), 99 + f],
      [20, 104 - f],
      [30, 114 - (f % 2) * 2],
      [44, 107],
      [54, 96],
    ],
    [
      [98, 72],
      [110 + (f % 2), 84],
      [116, 102 - f],
      [105, 107 + (f % 2)],
      [95, 116 - f],
      [83, 108],
      [74, 96],
    ],
  ],
  glow: ring(27, 24, 2, f),
});

/** VS duruşu: telefon yüzün sağında, yanak hizasında; sol yan ad plakasının. */
const vs = (m: Mouth, eyes: Eyes, f: number): Rig => ({
  hip: [60, 96],
  chest: [60, 58],
  tilt: 0.02,
  head: [54, 38],
  nod: m === 'laugh' ? -0.07 : 0,
  eyes,
  mouth: m,
  brow: m === 'laugh' ? 0.4 : 0.9,
  blow: 0,
  tie: [
    [-1, 18],
    [-1.6, 35],
  ],
  L: { el: [31, 82], ha: [33, 99], hand: 'fist', back: true },
  R: { el: [93, 83], ha: [81, 66], hand: 'hold' },
  legL: [
    [50, 114],
    [46, FOOT],
  ],
  legR: [
    [72, 114],
    [77, FOOT],
  ],
  phone: {
    at: [79, 53],
    a: 0.12,
    w: 7.6,
    h: 12,
    screen: f % 2 ? 'alarm' : 'mail',
    badge: [3.8, 4.6, 3.3, 3.8][f],
    held: true,
  },
  coat: 'open',
});

/** Saçılan bildirim: kırmızı mühürlü zarf, köşesinde rozet; dikey eksende döner (6 kare). */
function envelope(i: number): Cel {
  const c = new Cel(26, 20),
    w = [9, 6.4, 3.4, 6.4, 9, 6.4][i],
    back = i === 3 || i === 4,
    x = 13,
    y = 11.4,
    h = 6;
  c.poly(
    PAPER,
    [
      [x - w, y - h],
      [x + w, y - h],
      [x + w, y + h],
      [x - w, y + h],
    ],
    (a, b) => (b > y + h - 1.6 ? 2 : a < x - w + 1.4 ? 4 : i === 2 ? 2 : 3),
  );
  const d = back ? 1 : -1;
  if (back)
    c.line('#9aa3bd', [
      [x - w * 0.6, y - 1],
      [x + w * 0.2, y - 1],
    ]).line('#9aa3bd', [
      [x - w * 0.6, y + 1.6],
      [x + w * 0.5, y + 1.6],
    ]);
  else if (i !== 2) {
    c.line('#6d7596', [
      [x - w + 1, y - h + 1],
      [x - 0.5, y + 0.6],
      [x + w - 2, y - h + 1],
    ]);
    c.box('#ea4257', Math.round(x) - 1, Math.round(y) - 1, 3, 3).px('#ffc2b8', x - 1, y - 1);
  }
  const bx = x - d * (w - 0.6);
  c.ball(RED, bx, y - h + 0.6, 3.1, 3.1);
  c.px('#ffffff', bx - 0.5, y - h - 0.8)
    .px('#ffffff', bx - 0.5, y - h + 0.4)
    .px('#ffc2b8', bx - 0.5, y - h + 2);
  return c;
}

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0)),
  prep1: () => draw(prep(1)),
  toss0: () => draw(TOSS[0]),
  toss1: () => draw(TOSS[1]),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  vs0: () => draw(vs('talk', 'cool', 0)),
  vs1: () => draw(vs('laugh', 'glare', 1)),
  vs2: () => draw(vs('grin', 'cool', 2)),
  vs3: () => draw(vs('grin', 'off', 3)),
};

export const CEO_ENTRANCE: EntranceArt = {
  w: W,
  h: H,
  foot: FOOT,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 240, f: 'prep1' },
    { ms: 440, f: 'toss0' },
    { ms: 505, f: 'toss1' },
  ],
  hitAt: 575,
  hold: ['hit0', 'hit1', 'hit2'],
  holdMs: 95,
  glint: { ms: 250, at: [62, 34], f: 'prep1', eye: [34, 26, 48, 19] },
  burst: [27, 24],
  main: [8, 0, 88, 60],
  // telefon yanakla ekranın sağ kenarı arasına sığar; VS damgası ondan kaçar (`keep`)
  vs: {
    at: [28, 8],
    talk: ['vs1', 'vs0', 'vs2', 'vs0'],
    rest: 'vs2',
    blink: 'vs3',
    keep: [69, 38, 23, 28],
  },
  quick: 'toss1',
  // tek "tın" → kumaş hışırtısı → üst üste binen üç bildirim (ezgi değil) + tok vuruş
  sound: {
    glint: [
      { f: 1870, d: 0.16, v: 0.015 },
      { f: 2990, d: 0.09, v: 0.006 },
    ],
    draw: [{ type: 'noise', f: 700, f2: 1900, q: 0.9, d: 0.15, v: 0.075, in: 0.07 }],
    hit: [
      { type: 'noise', f: 900, q: 0.8, d: 0.035, v: 0.06 },
      { type: 'triangle', f: 142, f2: 50, d: 0.2, v: 0.055 },
      { f: 1560, d: 0.15, v: 0.02, at: 0.02 },
      { f: 1475, d: 0.15, v: 0.02, at: 0.07 },
      { f: 1655, d: 0.15, v: 0.02, at: 0.12 },
    ],
  },
  prop: { frames: Array.from({ length: 6 }, (_, i) => () => envelope(i)), n: 11 },
};
