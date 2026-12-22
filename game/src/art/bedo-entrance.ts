import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * BEDO AI'ın boss giriş sahnesi (Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): kıpırtısız durur, sakin
 * sakin kravatını düzeltir; göz bandı yarık yarık yanar, kravatı bir kez çekince boyun halkaları kat kat açılır ve baş
 * gövdeyi yerinde bırakıp kameraya uzanır. El hâlâ düğümde. "yazıyor…" balonları patlayıp saçılır. Mute Bey'in açık
 * hamlesinin tersi: gövde heykel, hareket yalnız boyunda.
 * Kimlik ve palet saha çiziminden (art/bedo-art.ts); kare 120×140'ta yeniden çizildi. Yüz kuralı aynı: tek parça koyu
 * göz bandı, delikli hoparlör ağız, düz kaş; çatık göz ve diş yok (özgün tasarım, film robotuna benzemez).
 *
 * Kareler: `prep0..2` düğümde el (bant kapalı → yarıklar sırayla → tam), `draw0..1` çekiş ve boyun, `hit0..2` donan poz,
 * `vs0..3` VS duruşu (ağız geniş, dar, kapalı, göz kırpma; konuşma balonu başın yanında).
 */
const SUIT = tones('#080b1c', '#111a38', '#1c2957', '#2c4180', '#4b6ab0', '#8fb0e6');
const SUIT_FAR = tones('#070916', '#0d142c', '#162044', '#223263', '#37508c', '#5674b4');
const LAPEL = tones('#060815', '#0f1733', '#17224a', '#22346a', '#3f5b9e', '#7f9fd9');
const PANTS = tones('#060815', '#0d132b', '#151e42', '#203060', '#354c88', '#5a79ba');
const PANTS_FAR = tones('#050712', '#0a0f22', '#101733', '#18244b', '#263a6c', '#3f5b9e');
const SHOE = tones('#05060b', '#0b0d16', '#151927', '#252c42', '#4a5680', '#b3c2e6');
const SHIRT = tones('#5a6488', '#8e9abb', '#bcc8de', '#e6ecf5', '#fbfbf7', '#ffffff');
const TIE = tones('#071a52', '#0d2f8f', '#1546c4', '#2b6bff', '#6f9dff', '#c8dcff');
const MASK = tones('#3b4461', '#7480a0', '#a3afc9', '#d0d9e6', '#f0f3f7', '#ffffff');
const SHELL = tones('#1f2438', '#30374f', '#4c5672', '#717d9b', '#a0adc6', '#e0e7f0');
const STEEL = tones('#1d2133', '#434b66', '#6f7996', '#a0abc3', '#d2d9e6', '#ffffff');
const DARK = tones('#07080f', '#0c0e19', '#141826', '#20263a', '#35405c', '#6a779a');
const CYAN = tones('#0a4562', '#1386b8', '#1fa9dc', '#2fd0ff', '#8fe8ff', '#e8fcff');
/** saçılan balon: boss renginin zemininde okunsun diye açık */
const PALE = tones('#5f7ea6', '#8fb0d4', '#b9d3ec', '#e4f1fb', '#ffffff', '#ffffff');
const L = { hi: '#e8fcff', p: '#8fe8ff', c: '#2fd0ff', d: '#1386b8', k: '#0d3a52' };
const NAVY = '#0b2a4a';

export const ENT_W = 120,
  ENT_H = 140;

/** göz bandı: `boot` yarıklar sırayla açılır (0 bekleme, 2 uzak göz, 3 ikisi), `on` sakin, `blaze` tam güç, `low` dinleme, `blink` */
type Eyes = { boot: number } | 'on' | 'blaze' | 'low' | 'blink';
type Hand = 'pinch' | 'grip' | 'palm' | 'none';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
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
  /** başın ölçeği: kameraya uzanınca büyür */
  k: number;
  /** boyun omurgası: yaka → … → kafatası (baş önünde çizilir) */
  neck: Pt[];
  eyes: Eyes;
  /** ızgaranın ses seviyesi (0..1), çenenin inişi, kaş plakasının kalkışı */
  say: number;
  jaw: number;
  brow: number;
  /** kravat: gövde uzayında omurga; `out` ceketin önünde uçar */
  tie: Pt[];
  out?: boolean;
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  /** başın yanında "yazıyor…" balonu: merkez, yanan nokta */
  bub?: { at: Pt; dot: number };
  dot: number;
  /** boyun halkalarında yürüyen ışık atımının evresi */
  pulse?: number;
  glow?: (x: number, y: number) => string | null;
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const flat = (n: number) => () => n;
/** yerel eksen: dönme + ölçek */
const frame = (o: Pt, a: number, k = 1) => {
  const s = Math.sin(a),
    q = Math.cos(a);
  return {
    to: (u: number, v: number): Pt => [o[0] + (u * q - v * s) * k, o[1] + (u * s + v * q) * k],
    from: (x: number, y: number): Pt => [
      ((x - o[0]) * q + (y - o[1]) * s) / k,
      (-(x - o[0]) * s + (y - o[1]) * q) / k,
    ],
  };
};
type Axes = ReturnType<typeof frame>;

/** Yerel dikdörtgeni pikselden geri sorarak boya (ölçek ve açıyla delik kalmaz). */
function paint(
  c: Cel,
  H: Axes,
  [u0, u1, v0, v1]: [number, number, number, number],
  f: (u: number, v: number, x: number, y: number) => string | null,
) {
  const q = [H.to(u0, v0), H.to(u1, v0), H.to(u1, v1), H.to(u0, v1)],
    xs = q.map((p) => p[0]),
    ys = q.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      const [u, v] = H.from(x + 0.5, y + 0.5);
      if (u < u0 || u > u1 || v < v0 || v > v1) continue;
      const col = f(u, v, x, y);
      if (col) c.px(col, x, y);
    }
}

/** Catmull-Rom omurga: `n` eşit adım, her noktada konum ve yön. */
function spine(p: Pt[], step: number): { at: Pt; dir: Pt }[] {
  const pts: Pt[] = [],
    g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++)
    for (let j = 0; j < 24; j++) {
      const t = j / 24,
        [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)],
        f = (k: 0 | 1) =>
          0.5 *
          (2 * b[k] +
            (d[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t +
            (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      pts.push([f(0), f(1)]);
    }
  pts.push(p[p.length - 1]);
  const out: { at: Pt; dir: Pt }[] = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0],
      dy = pts[i][1] - pts[i - 1][1],
      d = Math.hypot(dx, dy) || 1e-6;
    acc += d;
    if (acc >= step) {
      acc -= step;
      out.push({ at: pts[i], dir: [dx / d, dy / d] });
    }
  }
  return out;
}

// ---------- parçalar ----------
/** Halkalı boyun: koyu körük + üstünde çelik bilezikler; bileziğin ışığı silindir gibi yandan yana döner. */
function neck(c: Cel, p: Pt[], r0: number, r1: number, pulse?: number) {
  const s = spine(p, 1.2),
    R = (i: number) => r0 + ((r1 - r0) * i) / Math.max(1, s.length - 1);
  if (s.length < 2) return;
  c.limb(
    DARK,
    s.map((q, i) => [q.at[0], q.at[1], R(i) - 1.4]),
  );
  for (let i = 1; i < s.length; i += 3) {
    const { at, dir } = s[i],
      r = R(i),
      nx = -dir[1],
      ny = dir[0],
      q = (a: number, b: number): Pt => [at[0] + nx * a + dir[0] * b, at[1] + ny * a + dir[1] * b];
    c.poly(
      STEEL,
      [q(-r, -1.1), q(r, -1.1), q(r, 1.1), q(-r, 1.1)],
      (x, y) => {
        const a = ((x - at[0]) * nx + (y - at[1]) * ny) / r;
        return toneOf(nx * a * 0.95, ny * a * 0.95);
      },
      { edge: 'shade' },
    );
    // atım: her dokuz halkanın üçünde boğumun altı yanar, kareyle başa doğru kayar
    const n = (i - 1) / 3;
    if (pulse !== undefined && (((n - pulse * 3) % 9) + 9) % 9 < 3)
      c.line(L.p, [q(-r * 0.7, 1.9), q(r * 0.7, 1.9)]).line(L.hi, [q(-r * 0.3, 1.9), q(r * 0.3, 1.9)]);
  }
}

function leg(c: Cel, ramp: Tones, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const ank: Pt = [foot[0], foot[1] - 8],
    [x, y] = foot;
  c.poly(
    SHOE,
    [
      [x - 6 * dir, y - 8],
      [x + 4 * dir, y - 8],
      [x + 11 * dir, y - 4.6],
      [x + 14 * dir, y - 2],
      [x + 13.6 * dir, y],
      [x - 6 * dir, y],
      [x - 6.6 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.6 ? 1 : b > y - 4 ? 3 : b > y - 6 ? 4 : 3),
  );
  c.line('#b3c2e6', [
    [x + 6 * dir, y - 5],
    [x + 9 * dir, y - 4],
  ]);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 8.2],
    [...lerp(hip, knee, 0.55), 7.2],
    [...knee, 6.2],
    [...lerp(knee, ank, 0.55), 5.6],
    [...ank, 5.2],
  ]);
  // ütü çizgisi: kusursuz, tek çizgi; altında yalnız bir paça kırığı
  c.crease(id, 1, [
    [hip[0] - 1, hip[1] + 6],
    [knee[0] - 1, knee[1]],
    [ank[0] - 1, ank[1] - 2],
  ]);
  c.crease(id, -1, [
    [hip[0] + 1, hip[1] + 6],
    [knee[0] + 1, knee[1]],
    [ank[0] + 1, ank[1] - 2],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 2],
    [ank[0] + 5, ank[1] - 4],
  ]);
}

function arm(c: Cel, s: Pt, l: Limb, far: boolean) {
  const S = far ? SUIT_FAR : SUIT,
    w = lerp(l.el, l.ha, 0.74),
    id = c.limb(
      S,
      [
        [...s, 8],
        [...lerp(s, l.el, 0.5), 7.2],
        [...l.el, 6.4],
      ],
      { cast: [1, 2] },
    ),
    d = lerp(s, l.el, 0.7);
  c.crease(id, -1, [
    [d[0] - 6, d[1] - 2],
    [d[0], d[1] + 1],
    [d[0] + 6, d[1]],
  ]);
  c.limb(SHIRT, [
    [...lerp(l.el, l.ha, 0.62), 5],
    [...lerp(l.el, l.ha, 0.84), 4.7],
  ]);
  const f = c.limb(
    S,
    [
      [...l.el, 6.4],
      [...lerp(l.el, w, 0.5), 6],
      [...w, 5.4],
    ],
    { cast: [1, 2] },
  );
  c.crease(f, -1, [
    [l.el[0] - 5, l.el[1] - 3],
    [l.el[0], l.el[1]],
    [l.el[0] + 4, l.el[1] - 1],
  ]);
  // kol düğmesi
  const b = lerp(l.el, l.ha, 0.62);
  c.px('#8fb0e6', b[0] + 1, b[1] + 2);
}

/** Metal el: parmaklar iki boğumlu, boğumda koyu mafsal. */
function hand(c: Cel, l: Limb, T: Axes) {
  const [x, y] = l.ha,
    finger = (...p: [number, number][]) => {
      c.limb(
        STEEL,
        p.map(([a, b], i) => [x + a, y + b, 1.9 - i * 0.22]),
        { edge: 'all' },
      );
      for (const [a, b] of p.slice(1, -1)) c.px('#434b66', x + a, y + b);
    };
  if (l.hand === 'none') return;
  if (l.hand === 'pinch') {
    // düğümü iki parmakla tutar; kalan üç parmak kibarca açık
    const [kx, ky] = T.to(-0.4, 6);
    finger([1, 2], [4.4, 3.4], [7.4, 2.2]);
    finger([1, 0], [5, 0.4], [8.4, -1]);
    c.ball(STEEL, x - 1, y, 4.6, 4.4);
    finger([0, -2], [3.4, -4.4], [Math.min(6.6, kx - x), Math.max(-6, ky - y + 1)]);
    c.px('#434b66', x - 3, y - 1).px('#434b66', x - 2, y + 2);
    return;
  }
  if (l.hand === 'grip') {
    c.ball(STEEL, x, y, 5, 4.8);
    for (let i = 0; i < 4; i++)
      c.limb(STEEL, [
        [x + 1, y - 3.4 + i * 2.3, 1.5],
        [x + 4.4, y - 3.2 + i * 2.3, 1.4],
      ]);
    for (let i = 0; i < 4; i++) c.px('#434b66', x + 2, y - 3 + i * 2.3);
    return;
  }
  // avuç yukarı: "buyurun"
  finger([-1, -1], [-3, -4], [-3.4, -7]);
  c.ball(STEEL, x, y, 5.4, 3.6);
  finger([3, 0.6], [7, -0.6], [10, -3.4]);
  finger([2, 1.4], [6.4, 1.4], [10.4, -0.4]);
  finger([1, 2.4], [5, 3], [8.6, 2.2]);
}

/** Konuşma balonu: kutu, kuyruk, üç nokta (`dot` yanan ve bir piksel zıplayan; 3 hepsi). */
function bubble(c: Cel, x: number, y: number, w: number, h: number, dot: number, tail = -1, ramp = CYAN) {
  const X = Math.round(x - w / 2),
    Y = Math.round(y - h / 2),
    r = w > 11 ? 2 : 1;
  c.fill(ramp, [X, Y, X + w, Y + h + 5], (a, b) => {
    const cx = Math.min(a - X, X + w - a),
      cy = Math.min(b - Y, Y + h - b);
    if (cx > 0 && cy > 0) {
      if (cx + cy < r) return 0;
      return b < Y + 1 ? 5 : a < X + 1 || b < Y + 2 ? 4 : b > Y + h - 1 || a > X + w - 1 ? 2 : 3;
    }
    const t = b - (Y + h),
      n = w > 11 ? 4 : 2,
      tx = X + w / 2 + tail * w * 0.18;
    return t > 0 && t < n && (tail < 0 ? a > tx - 1 && a < tx + n - t : a < tx + 1 && a > tx - n + t) ? 2 : 0;
  });
  const s = w > 11 ? 2 : 1,
    gap = w > 11 ? 4 : 2,
    x0 = X + Math.round((w - (gap * 2 + s)) / 2),
    y0 = Y + Math.round((h - s) / 2);
  for (let i = 0; i < 3; i++) {
    const on = i === dot || dot === 3;
    c.box(on ? (ramp === PALE ? L.d : '#ffffff') : NAVY, x0 + i * gap, y0 - (i === dot ? 1 : 0), s, s);
  }
}

function torso(c: Cel, r: Rig, T: Axes) {
  const P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    body = c.poly(
      SUIT,
      [
        P(-8, -4),
        P(-19, -0.5),
        P(-24, 6),
        P(-21.5, 17),
        P(-17.6, len - 9),
        P(-19.6, len + 8),
        P(-8, len + 11),
        P(1, len + 9.4),
        P(9, len + 11),
        P(19.6, len + 8),
        P(17.6, len - 9),
        P(21.5, 17),
        P(24, 6),
        P(19, -0.5),
        P(8, -4),
      ],
      (x, y) => {
        const [u, v] = T.from(x, y),
          k = v / len;
        return toneOf(u / 25 + (u > 1 ? 0.12 : -0.06), (k - 0.45) * 0.85 + (k > 0.72 && k < 0.9 ? 0.16 : 0));
      },
      { cast: [1, 2] },
      true,
    ),
    cr = (d: number, ...p: Pt[]) =>
      c.crease(
        body,
        d,
        p.map(([u, v]) => P(u, v)),
      );
  // ceketin dikişleri: ön kapanış, pens, cep kapakları; kumaş az kırışır (yeni ütülü)
  c.line('#080b1c', [P(1, 25), P(1.6, len), P(-1, len + 9)], body);
  cr(1, [0, 26], [0.4, len], [-2, len + 8]);
  cr(-1, [-12, 20], [-11, len - 4]);
  cr(-1, [13, 22], [12, len - 4]);
  cr(-1, [-19, 14], [-14, 18]);
  cr(-1, [18, 14], [14, 19]);
  cr(1, [-17.4, len - 9], [-12, len - 7.6]);
  for (const [a, b] of [
    [-16, -7],
    [7, 16],
  ])
    c.line('#080b1c', [P(a, len + 1), P(b, len + 1.6)], body).line(
      a < 0 ? '#4b6ab0' : '#2c4180',
      [P(a, len), P(b, len + 0.6)],
      body,
    );
  for (const v of [27.5, 34])
    if (v < len + 4) c.px('#8fb0e6', ...P(3, v), body).px('#080b1c', ...P(3, v + 1), body);
  // gömlek V'si
  c.poly(
    SHIRT,
    [P(-7, -4), P(7, -4), P(4, 12), P(0.6, 25), P(-3.4, 12)],
    (x, y) => {
      const [u, v] = T.from(x, y);
      return v < 1 ? 2 : u > 2.4 ? 2 : u > 0 ? 3 : 4;
    },
    { edge: 'none' },
  );
  const tie = () => {
    const s = r.tie.map((p) => P(...p)),
      n = s.length - 1,
      w = r.out ? [1.8, 3.2, 4, 4.2, 0.4] : [1.8, 3, 3.2, 1],
      a: Pt[] = [],
      b: Pt[] = [];
    s.forEach((q, i) => {
      const u = s[Math.max(0, i - 1)],
        v = s[Math.min(n, i + 1)],
        d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1,
        nx = -(v[1] - u[1]) / d,
        ny = (v[0] - u[0]) / d,
        k = w[Math.min(i, w.length - 1)];
      a.push([q[0] + nx * k, q[1] + ny * k]);
      b.unshift([q[0] - nx * k, q[1] - ny * k]);
    });
    const id = c.poly(
      TIE,
      [...a, ...b],
      (x, y) => {
        const [u, v] = T.from(x, y);
        return toneOf((u - 0.4) / 8, (v - 16) / 40);
      },
      r.out ? { cast: [2, 2] } : {},
    );
    c.crease(
      id,
      1,
      s.map((q) => [q[0] - 1, q[1]]),
    );
  };
  if (!r.out) tie();
  // klapalar: dişli yaka, sol açık sağ gölgede
  c.poly(
    LAPEL,
    [P(-7, -5), P(-13, -1), P(-15, 8), P(-10.6, 8.6), P(-12, 12), P(0.4, 26), P(-3.4, 13), P(-5.4, 4)],
    (x, y) => (T.from(x, y)[0] < -9 ? 4 : 3),
    { cast: [1, 1] },
  );
  c.poly(
    LAPEL,
    [P(7, -5), P(13, -1), P(15, 8), P(11, 8.6), P(12.4, 12), P(0.8, 26), P(4.2, 13), P(6, 4)],
    (x, y) => (T.from(x, y)[0] > 9 ? 2 : 3),
    { cast: [1, 1] },
  );
  // gömlek yakası ve düğüm
  c.poly(SHIRT, [P(-8, -7), P(-3, -2), P(-1.6, 4), P(-7, 7), P(-9.6, 0)], flat(4), { cast: [0, 1] });
  c.poly(SHIRT, [P(8, -7), P(3.4, -2), P(2, 4), P(7.4, 7), P(10, 0)], flat(3), { cast: [0, 1] });
  if (r.out) tie();
  c.poly(TIE, [P(-3, 2.4), P(3.4, 2.4), P(2.4, 8), P(-1.8, 8)], (x, y) =>
    T.from(x, y)[0] < -0.6 ? 4 : T.from(x, y)[0] < 1.6 ? 3 : 2,
  );
  // rozet: yakada konuşma balonu
  const [bx, by] = P(14.4, 15);
  bubble(c, bx, by, 11, 7, r.dot, -1);
}

/** Göz yarıkları (yerel): uzak (solda) ve yakın. */
const SLITS: [number, number][] = [
  [-15.6, -9.6],
  [-6.2, 5],
];

function headOf(c: Cel, r: Rig) {
  const H = frame(r.head, r.nod, r.k),
    P = H.to,
    M = (p: Pt[]) => p.map(([u, v]) => P(u, v)),
    k = r.k,
    j = r.jaw,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 24 * k, hy - 24 * k, hx + 24 * k, hy + 27 * k];
  // kafatası kabuğu: yumurta tepe + ense
  const shell = c.fill(
    SHELL,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y),
        a = (u - 1) / 17,
        b = (v + 3) / 17,
        d = (u - 6.4) / 11,
        e = (v - 7) / 9.6;
      if (a * a + b * b <= 1) return toneOf(a * 0.97, b * 0.92);
      return d * d + e * e <= 1 ? toneOf(d * 0.95, 0.35 + e * 0.5) : 0;
    },
    { cast: [1, 3] },
  );
  for (const [d, p] of [
    [
      -1,
      [
        [5, -17],
        [8, -12],
        [16, -10],
      ],
    ],
    [
      1,
      [
        [4, -17],
        [7, -12],
        [8, -11],
      ],
    ],
    [
      -1,
      [
        [8, -12],
        [10, -7],
      ],
    ],
    [
      -1,
      [
        [17, -2],
        [18, -4],
      ],
    ],
    [
      -1,
      [
        [8, 13],
        [13, 11],
        [16, 7],
      ],
    ],
  ] as [number, Pt[]][])
    c.crease(shell, d, M(p));
  c.px('#e0e7f0', ...P(11, -14), shell).px('#1f2438', ...P(12, -13), shell);
  // yüz plakası: açık maske, alından çeneye tek parça; burun çıkıntısı bandın hemen altında
  const mask = c.poly(
    MASK,
    M([
      [-15.2, -6],
      [-13.4, -11.4],
      [-9, -15.4],
      [-3, -17.6],
      [2, -16.4],
      [4.4, -11],
      [5.4, -3],
      [6.4, 5],
      [6, 13],
      [4, 18.4 + j],
      [0.4, 20.4 + j],
      [-10.6, 20.4 + j],
      [-13.4, 18.4 + j],
      [-14.6, 13],
      [-15.6, 9.4],
      [-16.4, 7.4],
      [-15.8, 3],
    ]),
    (x, y) => {
      const [u, v] = H.from(x, y);
      // düz paneller: ön (sola bakan) aydınlık, yan ara ton, çene altı ve bandın altı gölge
      if (v > 18.6 + j) return u < -8 ? 3 : 2;
      if (v > 3 && v < 5.4) return 2;
      if (v < -13) return u < -6 ? 5 : u < -1 ? 4 : 3;
      return u < -12 ? (v < 9 ? 5 : 4) : u < -5 ? 4 : u < 3 ? 3 : 2;
    },
  );
  // plaka dikişleri: alın ortası, şakak, çene menteşesi
  c.crease(
    mask,
    -1,
    M([
      [-9.4, -15],
      [-9.8, -10],
    ]),
  );
  c.crease(
    mask,
    -2,
    M([
      [5, 7],
      [2.6, 9],
      [2.4, 16 + j],
    ]),
  );
  c.crease(
    mask,
    -1,
    M([
      [-9.2, 7],
      [-9.4, 8.4],
    ]),
  );
  c.crease(
    mask,
    -1,
    M([
      [-5.4, 17.4 + j],
      [-5.4, 20 + j],
    ]),
  );
  // yanak havalandırması
  for (const v of [10, 12, 14])
    c.line(
      '#4c5672',
      M([
        [3.6, v],
        [5.2, v - 0.4],
      ]),
      mask,
    );
  // alın paneli: durum ışığı
  c.poly(
    DARK,
    M([
      [-5.4, -14.4],
      [0.8, -14.4],
      [1.8, -11.4],
      [-5.8, -11.4],
    ]),
    flat(4),
    { edge: 'none' },
  );
  c.box(L.c, ...(P(-2.6, -13.4).map(Math.round) as Pt), 2, 2).px(L.hi, ...P(-2.4, -13.2));

  // göz bandı: tek parça koyu cam, üst kenarında ışık, çapraz yansıma
  c.poly(
    DARK,
    M([
      [-17.4, -4.8],
      [-15, -5.6],
      [6.4, -5.6],
      [8.4, -3.6],
      [8.4, 2],
      [6.6, 4],
      [-16, 4],
      [-17.6, 2.4],
    ]),
    (x, y) => {
      const [u, v] = H.from(x, y);
      return v < -4.6 ? 4 : v > 2.9 ? 1 : (u + v * 0.9 + 40) % 13 < 1.4 && v < 0 ? 3 : 2;
    },
    { cast: [0, 2] },
  );
  eyes(c, H, r.eyes);
  // tam güçte bandın ışığı maskeye vurur
  if (r.eyes === 'blaze') paint(c, H, [-15, 5, 4.6, 5.8], (u) => (u > -9 && u < -7 ? null : L.p));
  // panel vidaları
  for (const q of [
    [-13.2, 10.6],
    [1.8, 10.6],
  ] as Pt[])
    c.px('#7480a0', ...P(...q), mask);
  // kaş plakaları: iki düz çubuk, birlikte kalkar (hiç çatılmaz)
  const b = r.brow;
  for (const [a, d] of [
    [-15, -10],
    [-6.4, 5.4],
  ])
    c.poly(
      DARK,
      M([
        [a, -10 - b],
        [d, -10.2 - b],
        [d + 0.4, -8 - b],
        [a - 0.4, -8 - b],
      ]),
      (x, y) => (H.from(x, y)[1] < -9.2 - b ? 5 : 3),
      { cast: [0, 1] },
    );

  // ağız: köşeli panelde petek delikli hoparlör; seviye ortadan yana yanar
  const V: [number, number, number, number] = [-12, 0, 9.6, 16 + j];
  c.poly(
    DARK,
    M([
      [V[0], V[2]],
      [V[1], V[2]],
      [V[1], V[3]],
      [V[0] + 0.2, V[3]],
    ]),
    flat(2),
    { edge: 'none' },
  );
  c.line(
    '#7480a0',
    M([
      [V[0], V[3] + 0.8],
      [V[1], V[3] + 0.8],
    ]),
    mask,
  );
  const ox = Math.round(P(-6, 12)[0]),
    oy = Math.round(P(-6, V[2])[1]);
  paint(c, H, [V[0] + 0.6, V[1] - 0.4, V[2] + 0.6, V[3] - 0.5], (u, _v, x, y) => {
    // dama: bitişik sıra ve sütun yok, beyaz yok (düz beyaz sıra metal yüzde diş gibi okunur)
    if ((x - ox + y - oy) & 1) return null;
    const m = Math.abs(u + 6),
      w = r.say * 6.6 * (1 - 0.3 * ((((y - oy) >> 1) + r.dot) % 3));
    return r.say <= 0 || m > w ? '#2c3350' : m < w * 0.5 ? L.p : L.c;
  });

  // kulak diski: çelik kasa, ışık halkası, göbek
  c.ball(SHELL, ...P(12, 0.6), 7.4 * k, 8 * k, { cast: [-1, 1] });
  c.ball(DARK, ...P(12.4, 0.6), 5.8 * k, 6.4 * k);
  paint(c, H, [5, 20, -7, 9], (u, v) => {
    const d = Math.hypot((u - 12.4) / 5.8, (v - 0.6) / 6.4);
    if (d < 0.58 || d > 0.84) return null;
    const q = u - 12.4 + (v - 0.6);
    return r.eyes === 'blaze' ? (q < 2 ? L.hi : L.p) : q < -3 ? L.p : q < 3 ? L.c : L.d;
  });
  c.ball(STEEL, ...P(12.4, 0.6), 2.7 * k, 3 * k);
  c.px('#434b66', ...P(12.4, 0.6));
}

function eyes(c: Cel, H: Axes, e: Eyes) {
  const slit = ([a, b]: [number, number], v0: number, v1: number, core: number) =>
    paint(c, H, [a, b, v0, v1], (u, v) => {
      const m = Math.min(u - a, b - u, (v - v0) * 1.2, (v1 - v) * 1.2);
      return m < 0.45 && core < 2
        ? v > (v0 + v1) / 2
          ? L.d
          : L.c
        : m < 1.2
          ? core > 1
            ? L.p
            : L.c
          : m < 1.7
            ? L.p
            : L.hi;
    });
  if (typeof e === 'object') {
    // uyanış: ince çizgi → açık yarık; önce uzak göz, sonra yakın
    SLITS.forEach((q, i) => {
      const lv = Math.min(2, Math.max(0, e.boot - i));
      if (lv > 1) slit(q, -2.8, 2, 1);
      else paint(c, H, [q[0], q[1], -0.9, 0.5], () => (lv ? L.p : L.d));
    });
    return;
  }
  if (e === 'blink') for (const s of SLITS) paint(c, H, [s[0], s[1], 0.4, 1.6], () => L.d);
  else if (e === 'low')
    for (const s of SLITS)
      paint(c, H, [s[0], s[1], -2, 1.8], (_u, v) => (v < -0.8 ? L.c : v < 0.6 ? L.hi : v < 1.2 ? L.p : L.d));
  else
    for (const s of SLITS)
      slit(s, e === 'blaze' ? -3.6 : -2.8, e === 'blaze' ? 2.4 : 2, e === 'blaze' ? 2 : 1);
}

function draw(r: Rig): Cel {
  const c = new Cel(ENT_W, ENT_H),
    T = frame(r.chest, r.tilt),
    sL = T.to(-17.6, 5.4),
    sR = T.to(17.6, 5.4);
  if (r.glow) c.light(r.glow);
  leg(c, PANTS_FAR, [r.hip[0] + 8, r.hip[1] + 3], r.legR[0], r.legR[1], 1);
  leg(c, PANTS, [r.hip[0] - 8, r.hip[1] + 3], r.legL[0], r.legL[1], -1);
  for (const [s, l, far] of [
    [sR, r.R, true],
    [sL, r.L, false],
  ] as [Pt, Limb, boolean][])
    if (l.back) {
      hand(c, l, T);
      arm(c, s, l, far);
    }
  neck(c, r.neck, 6.8, 6.2 * Math.sqrt(r.k), r.pulse);
  torso(c, r, T);
  if (!r.R.back) {
    arm(c, sR, r.R, false);
    hand(c, r.R, T);
  }
  const over = r.k > 1.1;
  // uzanan baş gövdenin ve düğümdeki elin önünde; dururken el başın altında, öndedir
  if (!over) headOf(c, r);
  if (!r.L.back) {
    arm(c, sL, r.L, false);
    hand(c, r.L, T);
  }
  if (over) headOf(c, r);
  if (r.bub) bubble(c, ...r.bub.at, 16, 11, r.bub.dot, -1);
  return c;
}

// ---------- pozlar ----------
/** Bekleyiş: dimdik, ayaklar bitişik, bir el düğümde, öbürü arkada. `boot`: bandın uyanışı. */
const prep = (f: number, boot: number): Rig => ({
  hip: [63, 95],
  chest: [62, 63],
  tilt: 0,
  head: [58, 38 - (f === 2 ? 1 : 0)],
  nod: f === 0 ? 0 : -0.05,
  k: 1,
  neck: [
    [63, 66],
    [62.6, 58],
    [62, 48],
  ],
  eyes: { boot },
  say: 0,
  jaw: 0,
  brow: 0,
  tie: [
    [0.4, 6],
    [0.6, 12],
    [0.6, 19],
    [0.6, 26],
  ],
  L: { el: [35, 86], ha: [52 + (f === 2 ? 1 : 0), 73 - (f === 2 ? 1 : 0)], hand: 'pinch' },
  R: { el: [92, 85], ha: [80, 98], hand: 'none', back: true },
  legL: [
    [54, 114],
    [51, 134],
  ],
  legR: [
    [73, 114],
    [76, 134],
  ],
  dot: f,
});

/** baş yükselirken arkasında kalan ışık şeritleri */
const rise = (x0: number, x1: number, top: number, bot: number) => (x: number, y: number) => {
  if (x < x0 || x > x1 || y < top || y > bot) return null;
  const i = Math.floor((x - x0) / 2),
    k = ((i * 37) % 11) / 11;
  if (i % 2 || y > top + (bot - top) * (0.45 + 0.55 * k)) return null;
  return y < top + (bot - top) * 0.3 ? L.hi : y < top + (bot - top) * 0.6 ? L.p : L.c;
};

const DRAW: Rig[] = [
  // çekiş: kravat bir kez aşağı, boyun ilk kademe
  {
    ...prep(1, 3),
    chest: [62, 65],
    head: [59, 29],
    nod: 0.04,
    neck: [
      [63, 68],
      [63.4, 56],
      [62.4, 40],
    ],
    eyes: 'blaze',
    say: 0.5,
    brow: 1,
    tie: [
      [0.4, 6],
      [-1, 14],
      [-3.4, 22],
      [-4.6, 28],
      [-5, 33],
    ],
    out: true,
    L: { el: [33, 86], ha: [55, 90], hand: 'grip' },
    glow: rise(40, 82, 34, 66),
  },
  // boyun sonuna kadar: baş karenin tepesinde, geriye yaylanır
  {
    ...prep(2, 3),
    chest: [63, 71],
    hip: [63, 101],
    head: [68, 21],
    nod: 0.16,
    neck: [
      [64, 74],
      [61, 60],
      [64, 46],
      [71, 30],
    ],
    eyes: 'blaze',
    say: 1,
    jaw: 2,
    brow: 2,
    tie: [
      [0.4, 6],
      [-1.4, 14],
      [-4, 22],
      [-5.6, 29],
      [-6, 34],
    ],
    out: true,
    L: { el: [33, 93], ha: [55, 99], hand: 'grip' },
    legL: [
      [51, 117],
      [51, 134],
    ],
    legR: [
      [76, 117],
      [76, 134],
    ],
    glow: rise(46, 92, 24, 70),
  },
];

/** donan poz: gövde yerinde, baş kameranın dibinde. `f` 1–2 rüzgâr, ses seviyesi, balon noktası */
const hit = (f: number): Rig => ({
  ...prep(0, 3),
  hip: [63, 97],
  chest: [64, 66],
  tilt: 0.04,
  head: [33, 43 + (f === 1 ? 1 : 0)],
  nod: -0.1,
  k: 1.36,
  neck: [
    [65, 69],
    [81, 57],
    [87, 38],
    [75, 20],
    [55, 23],
    [41, 38],
  ],
  eyes: 'blaze',
  say: [1, 0.75, 0.9][f],
  jaw: [3, 2, 2.6][f],
  brow: 1,
  tie: [
    [0.4, 6],
    [1.6 + f * 0.4, 14],
    [4 + f, 22],
    [6.4 + f * 1.6, 29 - f * 0.6],
    [8 + f * 2.2, 35 - f],
  ],
  out: true,
  L: { el: [36, 90], ha: [54, 80], hand: 'pinch' },
  R: { el: [92, 92], ha: [90, 76], hand: 'palm' },
  legL: [
    [52, 116],
    [47, 134],
  ],
  legR: [
    [75, 116],
    [80, 134],
  ],
  dot: f,
  pulse: f,
});

/** VS duruşu: üst gövde görünür; el düğümde, "yazıyor…" balonu başın sağ üstünde. Sol yan ad plakasının. */
const vs = (say: number, jaw: number, eyes: Eyes, f: number): Rig => ({
  ...prep(0, 3),
  head: [57, 37],
  nod: say > 0.6 ? 0.04 : 0,
  neck: [
    [63, 66],
    [62, 57],
    [61, 48],
  ],
  eyes,
  say,
  jaw,
  brow: say > 0.6 ? 1.4 : 0,
  bub: { at: [80, 15], dot: f % 3 },
  dot: f % 3,
});

/** Saçılan "yazıyor…" balonu: noktalar yürür, şişer, patlar (yıldız), minik balonla yeniden başlar. */
const popFrame = (i: number) => () => {
  const c = new Cel(21, 21),
    m = 10.5;
  if (i < 4) bubble(c, m, 9, i === 3 ? 16 : 14, i === 3 ? 12 : 10, i, i & 1 ? 1 : -1, PALE);
  else if (i === 4) {
    c.poly(
      PALE,
      Array.from({ length: 16 }, (_, k): Pt => {
        const t = (k / 16) * Math.PI * 2 + 0.2,
          q = k & 1 ? 5.4 : 9.6;
        return [m + Math.cos(t) * q, m + Math.sin(t) * q];
      }),
      (x, y) => (Math.hypot(x - m, y - m) < 5 ? 5 : 4),
    );
    for (let n = 0; n < 3; n++) c.box(L.d, 6 + n * 4, 10, 2, 2);
  } else bubble(c, m, 10, 9, 7, 3, -1, PALE);
  return c;
};

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0, 1)),
  prep1: () => draw(prep(1, 2)),
  prep2: () => draw(prep(2, 3)),
  draw0: () => draw(DRAW[0]),
  draw1: () => draw(DRAW[1]),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  vs0: () => draw(vs(0.6, 1, 'on', 0)),
  vs1: () => draw(vs(1, 3, 'on', 1)),
  vs2: () => draw(vs(0, 0, 'low', 2)),
  vs3: () => draw(vs(0, 0, 'blink', 0)),
};

export const BEDO_ENTRANCE: EntranceArt = {
  w: ENT_W,
  h: ENT_H,
  foot: 134,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 130, f: 'prep1' },
    { ms: 230, f: 'prep2' },
    { ms: 430, f: 'draw0' },
    { ms: 495, f: 'draw1' },
  ],
  hitAt: 575,
  hold: ['hit0', 'hit1', 'hit2'],
  holdMs: 95,
  glint: { ms: 240, at: [57, 37], f: 'prep2', eye: [34, 27, 48, 19] },
  burst: [33, 44],
  main: [7, 10, 88, 68],
  // "yazıyor…" balonu başın sağ üstünde; VS damgası ondan kaçar
  vs: { at: [26, 8], talk: ['vs1', 'vs0', 'vs2', 'vs0'], rest: 'vs2', blink: 'vs3', keep: [70, 7, 21, 21] },
  quick: 'draw1',
  // kravat çekilirken mekanik cırcır → baş gelince kısa, alçak hoparlör cızırtısı
  sound: {
    draw: Array.from({ length: 6 }, (_, i) => ({
      type: 'noise' as const,
      f: 2200 + i * 160,
      q: 4,
      d: 0.014,
      v: 0.19,
      at: i * 0.023,
    })),
    hit: [
      { type: 'sawtooth', f: 92, f2: 68, d: 0.18, v: 0.036 },
      { type: 'noise', f: 340, q: 1.4, d: 0.11, v: 0.13 },
      { type: 'noise', f: 1100, q: 2, d: 0.03, v: 0.12, at: 0.06 },
      { type: 'noise', f: 900, q: 2, d: 0.022, v: 0.1, at: 0.12 },
      { type: 'noise', f: 1300, q: 2, d: 0.026, v: 0.08, at: 0.17 },
    ],
  },
  prop: { frames: Array.from({ length: 6 }, (_, i) => popFrame(i)), n: 11 },
};
