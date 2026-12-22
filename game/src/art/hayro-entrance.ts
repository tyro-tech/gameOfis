import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * Hayro Şef'in boss giriş sahnesi (Cenk 2026-12-22): buharın içinden, tepsinin üstünden bakan iki sarı gözle belirir;
 * kepçeyi parmağında çevirir, alttan savurup tabldot tepsisini gong gibi çalar. Ses halkaları tepsiden açılır, tabak ve
 * bardaklar havalanır. Saha sprite'ının büyütülmüşü değil: aynı kimlik ve palet (art/hayro-art.ts), 144×146 karede
 * yeniden çizilmiş tam figür, sola (kahramana) bakan 3/4 ön.
 *
 * Kareler: `prep0..1` buhar ve tepsi arkasından bakış, `spin0..1` kepçe pervanesi, `swing0..1` geriliş ve savuruş
 * (çorba izli), `hit0..5` gong (halkalar açılır, titreme azalır), `vs0..3` VS duruşu. Motor: ui/boss-entrance.ts.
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
const TEA = tones('#4d0d18', '#7c1724', '#a52230', '#c8323e', '#f0716a', '#ffb3a4');
const BANG = tones('#ee9a22', '#ffb45a', '#ffd84d', '#ffe98a', '#fff6cf', '#ffffff');
const DISH = tones('#7a80a0', '#a3a9c4', '#cbd0e0', '#e9ebf2', '#fbfaf6', '#ffffff');
const MOUTH = tones('#33090f', '#33090f', '#4a0d18', '#6a1420', '#6a1420', '#6a1420');
const TONGUE = tones('#8a2a3a', '#b8404f', '#d8606a', '#e87a80', '#f4a0a0', '#ffc2b8');
const TEETH = tones('#8a7f6c', '#b9a994', '#ddd0b2', '#f4ecd6', '#fffaf0', '#ffffff');

export const HAYRO_ENT_W = 144,
  HAYRO_ENT_H = 146,
  HAYRO_ENT_FOOT = 140;

type Eyes = 'glare' | 'wide' | 'lazy' | 'blink';
type Mouth = 'grit' | 'smug' | 'open' | 'shout';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: 'fist' | 'none';
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Ladle {
  /** sapın yönü (derece, y aşağı), elden çanağa uzaklık, çanak ağzının baktığı yön */
  a: number;
  n: number;
  up: number;
  soup?: boolean;
  /** baştan ve gövdeden önce çizilir */
  back?: boolean;
}
interface Tray {
  at: Pt;
  a: number;
  /** yatay kısalma (dönüş): 1 tam önden */
  k?: number;
  hit?: number;
  /** tutan parmaklar: tepsi yerelinde (u, v) */
  grip?: Pt[];
}
interface Rig {
  hip: Pt;
  /** boyun dibi ve gövde açısı (radyan; + sağa yatar) */
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  /** şapka tepesinin gecikmesi */
  hat: Pt;
  eyes: Eyes;
  mouth: Mouth;
  /** kaş: + çatık */
  brow: number;
  /** bıyık uçlarının kalkışı */
  whisk: number;
  /** izleyicinin solundaki (L) ve sağındaki (R) kol; bacaklar: diz, ayak */
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  /** önlük eteğinin sol ve sağ ucunun savruluşu */
  hem: [Pt, Pt];
  ladle: Ladle;
  tray?: Tray;
  glow?: (x: number, y: number) => string | null;
  slash?: (x: number, y: number) => string | null;
  /** buhar topları (x, y, r): arkada ve önde */
  mist?: [number, number, number][];
  fog?: [number, number, number][];
  splash?: [number, number, number][];
  /** darbe yıldızı: yer ve boy (tepsi ile kepçenin arasında) */
  bang?: [number, number, number];
}

const RAD = Math.PI / 180;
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
const unit = (nx: number, ny: number, lim = 0.98) => {
  const m = Math.hypot(nx, ny);
  return m > lim ? toneOf((nx * lim) / m, (ny * lim) / m) : toneOf(nx, ny);
};

// ---------- parçalar ----------
function leg(c: Cel, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const [x, y] = foot,
    ank: Pt = [x, y - 8],
    // burnu yuvarlak iş ayakkabısı, kalın taban
    s = c.poly(
      SHOE,
      [
        [x - 7 * dir, y - 10],
        [x + 4 * dir, y - 11],
        [x + 11 * dir, y - 8],
        [x + 14 * dir, y - 4],
        [x + 14 * dir, y],
        [x - 7 * dir, y],
        [x - 8 * dir, y - 5],
      ],
      (a, b) => (b > y - 2 ? 1 : unit((a - x - 3 * dir) / 12, (b - y + 3) / 8)),
    );
  c.line(
    '#8b8996',
    [
      [x + 6 * dir, y - 7],
      [x + 10 * dir, y - 5.4],
    ],
    s,
  );
  const id = c.limb(PANTS, [
    [hip[0], hip[1], 11.5],
    [...lerp(hip, knee, 0.6), 10.6],
    [...knee, 9.4],
    [...ank, 7.4],
  ]);
  c.crease(id, -1, [
    [knee[0] - 7, knee[1] + 2],
    [knee[0], knee[1] + 4],
    [knee[0] + 6, knee[1] + 2],
  ]);
  c.crease(id, -1, [
    [ank[0] - 6, ank[1] - 3],
    [ank[0] + 4, ank[1] - 5],
  ]);
  c.crease(id, 1, [
    [knee[0] - 5, knee[1] - 3],
    [knee[0] + 2, knee[1] - 2],
  ]);
}

/** Omuz → dirsek kabarık ceket kolu, iki kat sıvama, kalın ön kol. */
function arm(c: Cel, s: Pt, l: Limb, far = false) {
  const J = far ? JACKET_FAR : JACKET,
    L = Math.hypot(l.ha[0] - l.el[0], l.ha[1] - l.el[1]) || 1,
    at = (d: number) => lerp(l.el, l.ha, Math.min(0.7, d / L)),
    id = c.limb(
      J,
      [
        [...s, 11],
        [...lerp(s, l.el, 0.5), 10.4],
        [...l.el, 8.8],
      ],
      { cast: [1, 3] },
    ),
    m = lerp(s, l.el, 0.58);
  c.crease(id, -1, [
    [m[0] - 8, m[1] - 1],
    [m[0] - 1, m[1] + 3],
    [m[0] + 7, m[1] + 1],
  ]);
  c.crease(id, 1, [
    [m[0] - 7, m[1] - 3],
    [m[0], m[1] + 1],
  ]);
  c.crease(id, -1, [
    [l.el[0] - 6, l.el[1] - 5],
    [l.el[0] + 1, l.el[1] - 3],
  ]);
  const f = c.limb(SKIN, [
    [...at(3), 7.2],
    [...at(L * 0.45), 7],
    [...l.ha, 4.8],
  ]);
  // ön kol kası
  c.crease(f, -1, [at(L * 0.4), lerp(l.el, l.ha, 0.68)]);
  c.limb(far ? JACKET : HAT, [
    [...at(1), 9.2],
    [...at(3.4), 8.8],
  ]);
  c.limb(far ? JACKET : HAT, [
    [...at(4.6), 8.3],
    [...at(5.8), 8],
  ]);
}

/** Yumruk: sapı ya da kenarı kavrar; `a` parmak dizisinin yönü. */
function fist(c: Cel, h: Pt, a = 0) {
  const T = rot(h, a).to;
  c.ball(SKIN, h[0], h[1], 6.4, 6);
  for (let i = 0; i < 4; i++) c.ball(SKIN, ...T(-4.8 + i * 3.2, 2), 2.2, 3.4);
  c.limb(SKIN, [
    [...T(-4.4, -3), 2.3],
    [...T(1.8, -2.4), 2.1],
  ]);
  c.px('#ffe4c0', ...T(-4, -4.2)).px('#ffe4c0', ...T(-3, -4.2));
}

const bowlAt = (h: Pt, o: Ladle): Pt => [h[0] + Math.cos(o.a * RAD) * o.n, h[1] + Math.sin(o.a * RAD) * o.n];

/** Dev kepçe: halkalı sap ucu, perçinli sap, çelik çanak, içinde çorba. */
function ladle(c: Cel, h: Pt, o: Ladle) {
  const ax = Math.cos(o.a * RAD),
    ay = Math.sin(o.a * RAD),
    ux = Math.cos(o.up * RAD),
    uy = Math.sin(o.up * RAD),
    vx = -uy,
    vy = ux,
    R = 10.4,
    D = 11,
    B = bowlAt(h, o),
    tail: Pt = [h[0] - ax * 11, h[1] - ay * 11],
    neck: Pt = [B[0] - ux * 5 - ax * 4, B[1] - uy * 5 - ay * 4];
  c.ball(STEEL, tail[0], tail[1], 3.4, 3.4);
  c.px('#15171c', tail[0], tail[1]).px('#15171c', tail[0] - 1, tail[1]);
  const s = c.limb(STEEL, [
    [...tail, 2],
    [...neck, 2.4],
  ]);
  c.line(
    '#ffffff',
    [lerp(tail, neck, 0.1), lerp(tail, neck, 0.9)].map(([x, y]) => [x - 1, y - 1]) as Pt[],
    s,
  );
  const lip = (r: number, q: number) => (x: number, y: number) => {
      const dx = x - B[0],
        dy = y - B[1],
        u = (dx * vx + dy * vy) / r,
        v = (dx * ux + dy * uy) / q;
      return u * u + v * v <= 1 ? (dx + dy < -4 ? 5 : dx + dy < 5 ? 4 : 3) : 0;
    },
    box: [number, number, number, number] = [B[0] - 13, B[1] - 13, B[0] + 13, B[1] + 13];
  // çanak: ağız düzleminin arkasında yarım küre
  const bid = c.fill(STEEL, box, (x, y) => {
    const dx = x - B[0],
      dy = y - B[1],
      u = (dx * vx + dy * vy) / R,
      v = -(dx * ux + dy * uy) / D;
    if (v < 0 || u * u + v * v > 1) return 0;
    return toneOf((u * vx - v * ux) * 0.98, (u * vy - v * uy) * 0.98);
  });
  c.crease(bid, -1, [
    [B[0] - vx * 8 - ux * 3, B[1] - vy * 8 - uy * 3],
    [B[0] - ux * 5, B[1] - uy * 5],
    [B[0] + vx * 8 - ux * 3, B[1] + vy * 8 - uy * 3],
  ]);
  if (uy > 0.5) return;
  c.fill(STEEL, box, lip(R + 0.6, 4.2), { edge: 'none' });
  c.fill(o.soup ? SOUP : PANTS, box, lip(R - 1.6, 2.7), { edge: 'none' });
  if (o.soup) {
    const q = (u: number, v: number): Pt => [B[0] + vx * u + ux * v, B[1] + vy * u + uy * v];
    c.line('#ffe0a0', [q(-5, 0.6), q(-2, 1.2)])
      .px('#7fae4a', ...q(2, 0))
      .px('#7fae4a', ...q(3, 0))
      .px('#fff1c8', ...q(5.4, -0.8))
      .px('#c9641a', ...q(-0.5, -1.2));
  }
}

/** Tabldot tepsisi önden: kalın kıvrık kenar, dört çukur göz. `hit`: vurulan nokta parlar, kenar titrer. */
const WELLS: readonly (readonly [number, number, number, number])[] = [
  [-0.84, -0.8, 0.14, 0.12],
  [0.28, -0.8, 0.84, 0.12],
  [-0.84, 0.3, -0.24, 0.82],
  [-0.1, 0.3, 0.84, 0.82],
];
const TRAY_W = 21,
  TRAY_H = 16.5;
function tray(c: Cel, t: Tray) {
  const T = rot(t.at, t.a * RAD),
    w = TRAY_W * (t.k ?? 1),
    h = TRAY_H,
    rr = 5,
    // yuvarlak köşeli dikdörtgenin kenarına uzaklık (içeride +)
    edge = (u: number, v: number) => {
      const qx = Math.max(0, Math.abs(u) - w + rr),
        qy = Math.max(0, Math.abs(v) - h + rr);
      return Math.min(rr - Math.hypot(qx, qy), w - Math.abs(u), h - Math.abs(v));
    };
  c.fill(
    STEEL,
    [t.at[0] - 30, t.at[1] - 30, t.at[0] + 30, t.at[1] + 30],
    (x, y) => {
      const [u, v] = T.from(x, y),
        e = edge(u, v);
      if (e < 0) return 0;
      const lit = u / w + v / h;
      if (e < 1.4) return lit < 0.5 ? 5 : 3;
      if (e < 2.6) return lit < 0 ? 3 : 2;
      const s = u / w,
        m = v / h;
      for (const [a, b, d, f] of WELLS) {
        if (s < a || s > d || m < b || m > f) continue;
        // çukur: sol/üst kenar gölgede, sağ/alt kenar ışıkta, tabanda çapraz parıltı
        if ((s - a) * w < 1.2 || (m - b) * h < 1.2) return 1;
        if ((d - s) * w < 1.1 || (f - m) * h < 1.1) return 5;
        const g = (((u - v * 0.9) % 13) + 13) % 13;
        return g < 2 ? 4 : g < 3.2 ? 4 : 3;
      }
      return 4;
    },
    { cast: [2, 3] },
  );
  if (t.hit) {
    // çınlama: iki kenarda titreşim çizgisi
    const n = t.hit;
    for (const s of [-1, 1])
      c.line('#ffffff', [
        T.to(s * (w - 4 - n), -h + 5),
        T.to(s * (w - 5 - n), 0),
        T.to(s * (w - 4 - n), h - 5),
      ]);
  }
}
function grips(c: Cel, t: Tray) {
  const T = rot(t.at, t.a * RAD);
  for (const [u, v] of t.grip ?? []) {
    const p = T.to(u, v),
      q = T.to(
        u + (Math.abs(u) > TRAY_W * (t.k ?? 1) - 5 ? -Math.sign(u) * 4.4 : 0),
        v + (Math.abs(v) > TRAY_H - 3 ? -Math.sign(v) * 4.4 : 0),
      );
    c.limb(SKIN, [
      [...p, 2.4],
      [...q, 2.1],
    ]);
  }
}

/** Gövde: göğüs + koca göbek, çift sıra düğmeli ceket, dik yaka, belden bağlı önlük (cep, çorba lekesi). */
function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    by = len - 14;
  const vol = (x: number, y: number) => {
    const [u, v] = T.from(x, y),
      ax = u / 28,
      ay = (v - 11) / 17,
      bx = (u + 2.5) / 34,
      bb = (v - by) / 20,
      q = ax * ax + ay * ay,
      s = bx * bx + bb * bb,
      za = 15 * Math.sqrt(Math.max(0, 1 - q)),
      zb = 22 * Math.sqrt(Math.max(0, 1 - s)) - 4;
    return za > zb || (s > 1 && q < s) ? unit(ax, ay) : unit(bx, bb);
  };
  // yaka altı boyun
  c.limb(SKIN, [
    [...P(0, -9), 9],
    [...P(0, 0), 9],
  ]);
  const id = c.poly(
    JACKET,
    [
      P(-9, -5),
      P(-21, -1),
      P(-27, 7),
      P(-28, 16),
      P(-35, by - 2),
      P(-35, by + 9),
      P(-23, len + 3),
      P(21, len + 3),
      P(29, by + 9),
      P(31, by - 2),
      P(27, 16),
      P(26, 6),
      P(20, -1),
      P(9, -5),
    ],
    vol,
    { cast: [1, 2] },
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  // koltuk altı çekmeleri, göbek gerginliği
  cr(-1, [-26, 15], [-19, 18], [-13, 17]);
  cr(1, [-25, 13], [-18, 16]);
  cr(-1, [26, 14], [19, 19], [14, 19]);
  cr(-1, [27, 19], [20, 23]);
  cr(1, [25, 17], [19, 21]);
  cr(-1, [-31, by - 4], [-24, by - 1], [-19, by - 2]);
  cr(-1, [29, by - 5], [22, by - 1]);
  // kapanma çizgisi: yakadan göbeğin yanına iner
  c.line('#757c98', [P(3, 4), P(9, 12), P(10.5, by - 6), P(9, by + 3)], id);
  c.line('#ffffff', [P(1.6, 5), P(7.6, 12.6), P(9, by - 6)], id);
  for (const v of [13, 21, 29])
    if (v < by + 2)
      for (const u of [-14, 4]) {
        const [x, y] = P(u, v).map(Math.round) as Pt;
        c.box('#2c3350', x - 1, y - 1, 4, 4)
          .box('#5a648a', x - 1, y - 1, 3, 3)
          .box('#a4b0d0', x - 1, y - 1, 1, 2);
        c.px('#a4b0d0', x, y - 1);
      }
  // dik yaka: iki kanat
  c.poly(HAT, [P(-13, -7), P(-6, -4), P(1, 3), P(-3, 8.6), P(-13, 2)], flat(4), { cast: [0, 2] });
  c.poly(HAT, [P(12, -7), P(7, -4), P(1, 3), P(5, 8), P(14, 1)], (x, y) => (T.from(x, y)[0] > 9 ? 2 : 3), {
    cast: [0, 2],
  });

  // önlük: göbeği sarar, eteği gövdeyi geriden izler
  const [hl, hr] = r.hem,
    H = (u: number, v: number): Pt => {
      const p = P(u, v),
        k = (u + 32) / 64;
      return [p[0] + hl[0] * (1 - k) + hr[0] * k, p[1] + hl[1] * (1 - k) + hr[1] * k];
    },
    ap = c.poly(
      APRON,
      [
        P(-35.6, by - 1),
        P(-21, by + 4),
        P(-3, by + 6),
        P(14, by + 4),
        P(31.4, by - 1),
        P(32, by + 7),
        H(31, len + 8),
        H(27, len + 17),
        H(9, len + 21),
        H(-10, len + 21),
        H(-30, len + 17),
        H(-35, len + 8),
        P(-36.6, by + 7),
      ],
      (x, y) => {
        const [u, v] = T.from(x, y),
          fold = Math.sin(u * 0.36 + 0.6) * 0.34 * Math.max(0, Math.min(1, (v - len + 6) / 18));
        return unit((u + 3) / 35 + fold, (v - by - 3) / 29);
      },
      { cast: [0, 2] },
    );
  const ac = (d: number, ...p: Pt[]) => c.crease(ap, d, p);
  // kuşak + dikiş
  const belt = (v: number): Pt[] => [
    P(-35.4, by + v),
    P(-20, by + 5 + v),
    P(-3, by + 7 + v),
    P(14, by + 5 + v),
    P(31, by + v),
  ];
  c.line('#a4c0dc', belt(1).slice(0, 3), ap).line('#24344f', belt(4), ap).line('#24344f', belt(5), ap);
  // etek kıvrımları
  ac(-1, H(-24, len + 2), H(-22, len + 18));
  ac(-1, H(-8, len + 9), H(-9, len + 21));
  ac(1, H(-10, len + 9), H(-11, len + 21));
  ac(-1, H(22, len), H(20, len + 18));
  ac(-1, H(23, len), H(21, len + 18));
  ac(1, H(20, len + 2), H(18, len + 17));
  // cep
  const pk: Pt[] = [P(-22, by + 15), P(-22, len + 11), P(-6, len + 13), P(-6, by + 17)];
  c.line('#1a2740', [...pk, pk[0]], ap).line('#7191b8', [P(-21, by + 16), P(-7, by + 18)], ap);
  // çorba lekesi
  const [sx, sy] = P(9, by + 15).map(Math.round) as Pt;
  c.stamp(sx, sy, ['..oooo..', '.oOOOOo.', 'oOLOOOoo', 'oOOOOOo.', '.ooOOo..', '...oo...', '...o....'], {
    o: '#b0561a',
    O: '#ee8a2c',
    L: '#ffd08a',
  });
  c.box('#ee8a2c', sx + 10, sy - 2, 2, 2)
    .px('#b0561a', sx + 11, sy - 1)
    .px('#b0561a', sx - 2, sy + 6);
}

/** Baş: gıdılı kafa, şapka gölgesinde yanan gözler, kalın kaş, iri burun, sarkık bıyık, pileli şapka. */
function headOf(c: Cel, r: Rig) {
  const H = rot(r.head, r.nod),
    P = H.to,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 26, hy - 24, hx + 26, hy + 34],
    jaw = r.mouth === 'shout' ? 5 : r.mouth === 'open' ? 2.5 : 0;
  // ense katı
  c.ball(SKIN, ...P(10, 13), 8.6, 7.6);
  const skull = (x: number, y: number) => {
    const [u, v] = H.from(x, y),
      ax = u / 16.4,
      ay = (v + 1) / 16.4,
      bx = (u + 1.5) / 17.4,
      bb = (v - 9.5 - jaw * 0.5) / (12.4 + jaw * 0.5),
      q = ax * ax + ay * ay,
      j = bx * bx + bb * bb;
    if (q > 1 && j > 1) return 0;
    return q <= 1 && (j > 1 || v < 4) ? toneOf(ax * 0.97, ay * 0.7) : toneOf(bx * 0.97, bb * 0.7 + 0.04);
  };
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  // gıdı kıvrımı
  c.crease(id, -1, [P(-12, 17 + jaw), P(-5, 20 + jaw), P(4, 19.4 + jaw), P(10, 16 + jaw)]);
  c.crease(id, 1, [P(5, 7), P(10, 9)]);
  // şapka gölgesi: gözlerin altına kadar
  c.fill(
    SHADE,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y);
      return v < 2.6 + u * 0.05 ? (skull(x, y) ? Math.max(1, skull(x, y) - (v < -3 ? 1 : 0)) : 0) : 0;
    },
    { edge: 'none' },
  );
  // ense saçı + favori
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y),
        ax = u / 17,
        ay = (v + 1) / 17;
      return ax * ax + ay * ay <= 1 && u > 7 + Math.max(0, v - 4) * 0.7 && v < 11
        ? toneOf(ax * 0.7, ay * 0.7)
        : 0;
    },
    { edge: 'none' },
  );
  c.poly(HAIR, [P(4.6, -9), P(9, -9), P(9, 6), P(6.4, 9), P(4.4, 4)], (x) => (x < P(6, 0)[0] ? 4 : 3), {
    edge: 'none',
  });
  // kulak
  c.ball(SKIN, ...P(10.4, 4), 4.4, 5.8);
  c.line('#96493f', [P(11.6, 1.4), P(9.4, 2.6), P(9.6, 5.4), P(11, 7)]).px('#5e2a30', ...P(10.6, 4.4));

  // gözler: gölgede yanan sarı
  const eye = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const m = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      w = (u1 - u0) / 2,
      h = (v1 - v0) / 2;
    // çukur
    c.poly(
      SHADE,
      [
        P(u0 - 1.6, v0),
        P(m, v0 - 1.8),
        P(u1 + 1.4, v0 - 0.6),
        P(u1 + 1.6, v1),
        P(m, v1 + 2),
        P(u0 - 1, v1 + 1),
      ],
      flat(1),
      {
        edge: 'none',
      },
    );
    if (r.eyes === 'blink') {
      c.line('#c98a1e', [P(u0, cv + 0.6), P(m, cv + 1.8), P(u1, cv + 0.6)]).line('#17131c', [
        P(u0, cv + 1.6),
        P(m, cv + 2.8),
        P(u1, cv + 1.6),
      ]);
      return;
    }
    const lid = r.eyes === 'lazy' ? 0.34 : r.eyes === 'glare' ? 0.2 : 0,
      hot = r.eyes === 'glare';
    for (let y = Math.floor(hy + v0 - 8); y < hy + v1 + 8; y++)
      for (let x = Math.floor(hx + u0 - 8); x < hx + u1 + 8; x++) {
        const [u, v] = H.from(x + 0.5, y + 0.5),
          a = (u - m) / w,
          b = (v - cv) / h;
        if (Math.abs(a) > 1 || Math.abs(b) > 1 || a * a * 0.55 + b * b > 1.05) continue;
        // çatık üst kapak: burna doğru iner
        const top = -1 + lid * 2 + (hot ? 0.45 * -a : 0);
        if (b < top) continue;
        c.px(b > 0.5 ? '#ee9a22' : hot && b < top + 0.6 ? '#fff6cf' : b < -0.2 ? '#ffe98a' : '#ffd84d', x, y);
      }
    const small = r.eyes === 'wide',
      [px, py] = P(m - w * 0.28, cv + (lid ? 1 : 0)).map(Math.round) as Pt,
      n = small ? 2 : near ? 3 : 2;
    c.box('#17131c', px, py - 1, n, small ? 3 : 4);
    c.px('#ffffff', px - (near ? 1 : 0), py - 1);
    // alt kapak
    c.line('#2c1218', [P(u0 + 1, v1 + 1), P(m, v1 + 1.8), P(u1 - 1, v1 + 1)]);
  };
  const open = r.eyes === 'wide' ? 1.2 : 0;
  eye(-7.4, 3.4, -5.4 - open, 1.6 + open, true);
  eye(-16, -11.2, -5 - open, 1.4 + open, false);

  // kaşlar: kalın V
  const b = r.brow;
  for (const [d, col] of [
    [-1, '#575066'],
    [0, '#17141f'],
    [1, '#17141f'],
    [2, '#0d0b12'],
  ] as [number, string][]) {
    c.line(col, [P(-9, -6.6 + b * 1.7 + d), P(-3, -8 + b * 0.5 + d), P(d < 0 ? 4 : 5.4, -8.6 - b * 0.8 + d)]);
    c.line(col, [P(-16.4, -8 - b * 0.7 + d), P(-11.4, -6.6 + b * 1.5 + d)]);
  }

  // ağız: bıyığın altında
  const M = (p: Pt[]) => p.map(([u, v]) => P(u, v));
  if (r.mouth === 'shout' || r.mouth === 'open') {
    const big = r.mouth === 'shout',
      w = big ? 10 : 7.4,
      y0 = 12,
      y1 = big ? 26 : 20;
    c.poly(
      MOUTH,
      M([
        [-8 - w, y0 + 1],
        [-8, y0 - 1],
        [-8 + w, y0],
        [-8 + w * 0.94, y0 + (y1 - y0) * 0.6],
        [-8 + w * 0.45, y1],
        [-8 - w * 0.5, y1],
        [-8 - w * 0.95, y0 + (y1 - y0) * 0.6],
      ]),
      flat(3),
      {},
      true,
    );
    c.poly(
      TEETH,
      M([
        [-8 - w + 2, y0 + 1],
        [-8 + w - 2, y0 + 1],
        [-8 + w - 2.6, y0 + (big ? 5.4 : 4)],
        [-8 - w + 2.6, y0 + (big ? 5.4 : 4)],
      ]),
      flat(4),
      { edge: 'none' },
    );
    const g = c.ball(TONGUE, ...P(-8.4, y1 - (big ? 2.2 : 1)), big ? 6 : 4.4, big ? 3.6 : 2, {
      edge: 'none',
    });
    c.crease(g, -1, [P(-8.4, y1 - 5), P(-8.4, y1)]);
    if (big)
      c.poly(
        TEETH,
        M([
          [-13, y1 - 1.6],
          [-3.6, y1 - 1.6],
          [-5, y1 - 0.2],
          [-12, y1 - 0.2],
        ]),
        flat(3),
        { edge: 'none' },
      );
  } else if (r.mouth === 'grit') {
    c.poly(
      MOUTH,
      M([
        [-17, 13],
        [2, 13],
        [1, 19.4],
        [-4, 20.4],
        [-13, 20.4],
        [-16.4, 19],
      ]),
      flat(1),
      { edge: 'none' },
    );
    const q = c.poly(
      TEETH,
      M([
        [-15.6, 13.6],
        [0.4, 13.6],
        [-0.4, 18.2],
        [-14.6, 18.6],
      ]),
      (_, y) => (y > P(-8, 16.6)[1] ? 3 : 4),
      {
        edge: 'none',
      },
    );
    for (const u of [-12, -8, -4]) c.line('#b9a994', [P(u, 13), P(u, 19)], q);
    c.line('#b9a994', [P(-15, 16), P(0, 16)], q);
  } else {
    // bıyık altından yarım gülüş
    c.poly(
      MOUTH,
      M([
        [-13, 14],
        [2, 13],
        [4.4, 10.8],
        [3, 16],
        [-3, 18.4],
        [-11, 17.6],
      ]),
      flat(1),
      { edge: 'none' },
    );
    c.poly(
      TEETH,
      M([
        [-11, 14.4],
        [2.4, 13],
        [1, 15.4],
        [-10.4, 16.2],
      ]),
      flat(4),
      { edge: 'none' },
    );
    c.line('#96493f', [P(5.4, 9.4), P(6.6, 11.6)]);
  }

  // bıyık: ortadan iki yana sarkan kalın tutamlar
  const k = r.whisk;
  c.limb(HAIR, [
    [...P(-14, 8.6), 3.2],
    [...P(-19, 11 - k * 0.5), 3],
    [...P(-21.4, 15 - k), 1.8],
    [...P(-21.6, 18.4 - k * 1.5), 0.8],
  ]);
  const st = c.limb(HAIR, [
    [...P(-12, 8.4), 3.6],
    [...P(-6, 9), 4.8],
    [...P(0.6, 11.6 - k * 0.3), 4.3],
    [...P(4.6, 16 - k), 2.9],
    [...P(5.6, 21 - k * 1.7), 1],
  ]);
  c.line('#837b94', [P(-9, 5.6), P(-4, 5), P(1, 7.6)], st);
  c.crease(st, -1, [P(-8, 11), P(-2, 12), P(2, 16 - k)]);
  c.crease(st, 1, [P(-6, 8), P(0, 9.6), P(3.4, 13.6 - k * 0.6)]);
  // iri burun
  c.limb(
    SKIN,
    [
      [...P(-9.4, -1), 2],
      [...P(-12.4, 3.6), 4.4],
    ],
    { edge: 'shade' },
  );
  c.ball(SKIN, ...P(-8.4, 5), 2.6, 2.4, { edge: 'shade' });
  c.box('#ffe4c0', ...(P(-14.4, 1.4).map(Math.round) as Pt), 2, 2).px('#ffffff', ...P(-14, 1.6));
  c.px('#5e2a30', ...P(-10.4, 6.8)).px('#5e2a30', ...P(-14, 7.2));

  // şapka: kabarık pileli tepe (gecikir) + dik bant
  const [sx, sy] = r.hat,
    Q = (u: number, v: number, m = 1): Pt => {
      const p = P(u, v);
      return [p[0] + sx * m, p[1] + sy * m];
    };
  c.ball(HAT, ...Q(13, -26), 8.6, 7.6);
  c.ball(HAT, ...Q(-13, -26), 8.6, 7.6);
  c.ball(HAT, ...Q(-4.6, -29), 9.4, 7.4, { edge: 'shade' });
  c.ball(HAT, ...Q(6, -28.6), 9.2, 7.4, { edge: 'shade' });
  const cap = c.poly(
    HAT,
    [Q(-19, -26), Q(-10, -29), Q(1, -30), Q(12, -29), Q(19.4, -26), P(17, -15), P(0, -13), P(-17, -15)],
    (x, y) => {
      const [u, v] = H.from(x - sx * 0.6, y - sy * 0.6);
      return toneOf((u / 20.5) * 0.96, ((v + 23) / 24) * 0.62);
    },
    { edge: 'none' },
  );
  for (const [u, w] of [
    [-12.6, -14.6],
    [-7.4, -8.4],
    [-1.6, -1.8],
    [4.6, 5.4],
    [10.4, 12.4],
  ]) {
    c.crease(cap, -1, [P(u, -15), Q(w, -27)]);
    c.crease(cap, 1, [P(u + 1.4, -15), Q(w + 1.4, -25)]);
  }
  const band = c.poly(
    HAT,
    [
      P(-17.6, -18),
      P(0, -16.4),
      P(17.6, -18),
      P(17.8, -11),
      P(9, -8.6),
      P(0, -7.8),
      P(-9, -8.6),
      P(-17.8, -11),
    ],
    (x, y) => toneOf((H.from(x, y)[0] / 18.4) * 0.97, -0.06),
    { cast: [0, 2] },
  );
  c.crease(band, -1, [P(-17, -11), P(-9, -9.4), P(0, -8.6), P(9, -9.4), P(17, -11)]);
  c.crease(band, -1, [P(-17, -16.4), P(0, -14.8), P(17, -16.4)]);
}

/** Darbe yıldızı: dışı sarı, içi beyaz, sivri uçlu. */
function bang(c: Cel, [x, y, r]: [number, number, number]) {
  const star = (k: number, ph: number): Pt[] =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + ph,
        q = i % 2 ? 0.52 : i % 4 ? 0.82 : 1;
      return [x + Math.cos(a) * r * k * q, y + Math.sin(a) * r * k * q];
    });
  c.poly(BANG, star(1, 0.2), flat(2), { edge: 'none' });
  c.poly(BANG, star(0.66, 0.2), flat(5), { edge: 'none' });
}

/** Buhar bulutu: en öndeki topun yüzeyine göre üç düz ton. */
function cloud(p: [number, number, number][], tone = ['#ffffff', '#dfe5f1', '#aeb8d2']) {
  return (x: number, y: number) => {
    let z = 0,
      n = 0;
    for (const [a, b, r] of p) {
      const dx = (x - a) / r,
        dy = (y - b) / r,
        q = dx * dx + dy * dy;
      if (q >= 1) continue;
      const k = r * Math.sqrt(1 - q);
      if (k > z) {
        z = k;
        n = -0.5 * dx - 0.65 * dy + 0.57 * Math.sqrt(1 - q);
      }
    }
    return z ? (n > 0.66 ? tone[0] : n > 0.12 ? tone[1] : tone[2]) : null;
  };
}

function draw(r: Rig): Cel {
  const c = new Cel(HAYRO_ENT_W, HAYRO_ENT_H),
    T = rot(r.chest, r.tilt).to,
    sL = T(-21, 8),
    sR = T(20, 8),
    mist = r.mist && cloud(r.mist, ['#c5cde0', '#929dbd', '#6a7599']);
  if (r.glow || mist) c.light((x, y) => mist?.(x, y) ?? r.glow?.(x, y) ?? null);
  const right = (far: boolean) => {
    arm(c, sR, r.R, far);
    if (!r.ladle.back) ladle(c, r.R.ha, r.ladle);
    fist(c, r.R.ha, (r.ladle.a + 90) * RAD);
  };
  if (r.ladle.back) ladle(c, r.R.ha, r.ladle);
  if (r.R.back) right(true);
  if (r.L.back) arm(c, sL, r.L, true);
  leg(c, [r.hip[0] + 12, r.hip[1] + 4], r.legR[0], r.legR[1], 1);
  leg(c, [r.hip[0] - 12, r.hip[1] + 4], r.legL[0], r.legL[1], -1);
  torso(c, r);
  headOf(c, r);
  if (!r.L.back) arm(c, sL, r.L);
  if (r.L.hand === 'fist') fist(c, r.L.ha, 0);
  if (r.tray) {
    tray(c, r.tray);
    grips(c, r.tray);
  }
  if (r.bang) bang(c, r.bang);
  if (!r.R.back) right(false);
  for (const [x, y, s] of r.splash ?? []) {
    c.ball(SOUP, x, y, s, s);
    c.px('#ffe0a0', x - s * 0.4, y - s * 0.4);
  }
  const fog = r.fog && cloud(r.fog);
  if (r.slash || fog) c.flare((x, y) => fog?.(x, y) ?? r.slash?.(x, y) ?? null);
  return c;
}

/** Savuruş izi: `a0 → a1` (derece, saat yönü +) boyunca kalınlaşan hilal; dışı çorba, içi çelik parıltısı. */
function comet(cx: number, cy: number, ro: number, th: number, a0: number, a1: number, fy = 1) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, (y - cy) * fy);
    let a = Math.atan2((y - cy) * fy, x - cx) / RAD;
    while (a < a0) a += 360;
    if (a > a1) return null;
    const k = (a - a0) / (a1 - a0),
      w = th * k;
    if (d > ro || d < ro - w) return null;
    const e = (ro - d) / Math.max(1, w);
    return e < 0.16
      ? '#c9641a'
      : e < 0.34
        ? '#ffb45a'
        : e < 0.62
          ? '#ffffff'
          : e < 0.82
            ? '#e0e7ef'
            : '#93a0c0';
  };
}
/** Kepçe pervanesi: çanağın çizdiği tam tur, çanağa doğru kalınlaşan kuyruk. `a1`: çanağın açısı (derece). */
function propeller(cx: number, cy: number, ro: number, a1: number) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d > ro) return null;
    const a = (((a1 - Math.atan2(y - cy, x - cx) / RAD) % 360) + 360) % 360,
      w = 18 * (1 - a / 340);
    if (d < ro - w) return null;
    const e = (ro - d) / w;
    return e < 0.22 ? '#ffffff' : e < 0.5 ? '#e0e7ef' : e < 0.78 ? '#a9b5d0' : '#6f7da3';
  };
}
/** Ses halkaları: tepsiden açılan kırık çemberler (gövdenin arkasında); sarı ışınların üstünde koyu turuncu
 * okunur. Kareden taşacak yay hiç çizilmez: PC'de kenarda dikey kesik görünmesin. */
function rings(cx: number, cy: number, r: number[]) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy),
      a = Math.atan2(y - cy, x - cx) / RAD;
    for (let i = 0; i < r.length; i++)
      if (
        Math.abs(d - r[i]) < 2.1 - i * 0.6 &&
        (((a + i * 24) % 60) + 60) % 60 > 9 &&
        cx + r[i] * Math.cos(a * RAD) > 5 &&
        cy + r[i] * Math.sin(a * RAD) > 5
      )
        return i ? '#8a3c10' : '#c9641a';
    return null;
  };
}

// ---------- pozlar ----------
/** buhardan bakış: yüzün altı tepside; `f` 1'de tepsi iner, dişler görünür, buhar açılır */
const prep = (f: number): Rig => ({
  hip: [74, 110 + f],
  chest: [73, 73 + f * 2],
  tilt: -0.06 - f * 0.04,
  head: [68 - f, 55 + f * 2],
  nod: -0.06 - f * 0.05,
  hat: [f ? 1 : 0, f ? 1 : 0],
  eyes: 'glare',
  mouth: 'grit',
  brow: 1.4,
  whisk: 1,
  L: { el: [38, 98 + f * 2], ha: [38 - f * 2, 86 + f * 14], hand: 'none' },
  R: { el: [104, 93 + f], ha: [99, 72 + f], hand: 'fist' },
  legL: [
    [50, 122],
    [44, 140],
  ],
  legR: [
    [98, 122],
    [102, 140],
  ],
  hem: [
    [-1, 0],
    [1, 0],
  ],
  ladle: { a: -78 + f * 6, n: 36, up: -84 + f * 6, soup: true },
  tray: {
    at: [56 - f * 3, 80 + f * 14],
    a: -6 - f * 4,
    grip: [
      [-20, -4],
      [-20, 1],
      [-20, 6],
    ],
  },
  mist: f
    ? [
        [16, 128, 12],
        [30, 118, 11],
        [116, 116, 13],
        [130, 128, 11],
      ]
    : [
        [18, 118, 14],
        [32, 100, 13],
        [24, 84, 9],
        [112, 100, 15],
        [126, 116, 14],
        [122, 86, 9],
      ],
  fog: f
    ? [
        [16, 138, 9],
        [28, 134, 10],
        [42, 140, 8],
        [112, 138, 10],
        [126, 135, 9],
        [100, 142, 7],
      ]
    : [
        [14, 134, 12],
        [30, 128, 13],
        [46, 132, 13],
        [62, 128, 11],
        [78, 133, 13],
        [94, 127, 12],
        [110, 131, 14],
        [128, 135, 11],
        [22, 141, 11],
        [70, 142, 12],
        [104, 143, 12],
      ],
});

const spin = (f: number): Rig => ({
  ...prep(1),
  hip: [74, 109],
  chest: [74, 71 - f],
  tilt: 0,
  head: [70, 52 - f],
  nod: -0.02,
  hat: [-1, 1],
  R: { el: [111, 88], ha: [102, 62 - f], hand: 'fist' },
  L: { el: [38, 90], ha: [33, 86 - f * 2], hand: 'none' },
  ladle: { a: f ? 112 : -62, n: 24, up: f ? 205 : 30 },
  tray: {
    at: [44, 82 - f * 3],
    a: -8 - f * 2,
    k: 0.84,
    grip: [
      [-18, -4],
      [-18, 1],
      [-18, 6],
    ],
  },
  glow: propeller(102, 62 - f, 36, f ? 112 : -62),
  mist: undefined,
  fog: f
    ? [
        [12, 140, 7],
        [130, 140, 8],
      ]
    : [
        [14, 137, 8],
        [28, 141, 7],
        [116, 141, 8],
        [130, 137, 9],
      ],
});

const SWING: Rig[] = [
  // geriliş: gövde sağa döner, kepçe başın üstünde arkada, tepsi ileri uzanır
  {
    hip: [77, 108],
    chest: [80, 68],
    tilt: 0.1,
    head: [78, 48],
    nod: 0.04,
    hat: [-2, 1],
    eyes: 'glare',
    mouth: 'grit',
    brow: 1.6,
    whisk: 2,
    L: { el: [45, 86], ha: [33, 80], hand: 'none' },
    R: { el: [112, 67], ha: [103, 47], hand: 'fist', back: true },
    legL: [
      [48, 120],
      [38, 140],
    ],
    legR: [
      [102, 121],
      [106, 140],
    ],
    hem: [
      [3, -1],
      [4, 0],
    ],
    ladle: { a: -72, n: 28, up: -150, soup: true },
    tray: {
      at: [43, 74],
      a: -10,
      k: 0.78,
      grip: [
        [-19, -3],
        [-19, 2],
        [-19, 7],
      ],
    },
  },
  // savuruş: kepçe alttan dolanır, çorba izi önden geçer; tepsi yüzün önünden çekilmiş, darbeyi bekler
  {
    hip: [74, 107],
    chest: [78, 67],
    tilt: 0.02,
    head: [76, 47],
    nod: -0.06,
    hat: [6, 1],
    eyes: 'wide',
    mouth: 'open',
    brow: 1.6,
    whisk: 4,
    L: { el: [47, 88], ha: [32, 80], hand: 'none', back: true },
    R: { el: [98, 98], ha: [72, 104], hand: 'fist' },
    legL: [
      [46, 120],
      [36, 140],
    ],
    legR: [
      [102, 121],
      [108, 140],
    ],
    hem: [
      [2, 0],
      [9, -4],
    ],
    ladle: { a: 188, n: 30, up: 300, soup: true },
    tray: {
      at: [41, 66],
      a: -14,
      k: 0.78,
      grip: [
        [-16, 1],
        [-16, 6],
        [-16, 11],
      ],
    },
    slash: comet(80, 76, 58, 24, -66, 122, 1.02),
    splash: [
      [28, 118, 2.4],
      [44, 126, 1.8],
    ],
  },
];

/** gong: kepçe tepsiye oturur; `f` 0..5 halkaların açılışı, yıldızın sönüşü, tepsi ve şapkanın azalan titremesi */
const hit = (f: number): Rig => ({
  hip: [77, 108],
  chest: [83, 67],
  tilt: 0.12,
  head: [84, 46],
  nod: -0.02,
  hat: [[5, 2, 3, 1, 2, 1][f], [-1, 0, -1, 0, 0, 0][f]],
  eyes: 'wide',
  mouth: 'shout',
  brow: 1.3,
  whisk: Math.max(2, 5 - f),
  L: { el: [48, 94], ha: [32 + (f % 2), 84], hand: 'none', back: true },
  R: { el: [104, 99], ha: [80, 94], hand: 'fist' },
  legL: [
    [47, 121],
    [38, 140],
  ],
  legR: [
    [104, 121],
    [109, 140],
  ],
  hem: [
    [2 + Math.min(f, 2), -1],
    [Math.max(2, 9 - f * 2), Math.min(0, -4 + f)],
  ],
  ladle: { a: 209, n: 36, up: -44 },
  bang: f < 4 ? [49, 73, [25, 20, 14, 8][f]] : undefined,
  tray: {
    at: [43 + [0, 2, -1, 1, -1, 0][f], 63 + [0, -1, 1, 0, 0, 0][f]],
    a: -16 + [0, 4, -3, 2, -1, 0][f],
    k: 0.8,
    hit: f < 5 ? 1 + (f % 3) : 0,
    grip: [
      [-15, 3],
      [-15, 8],
      [-10, 16],
    ],
  },
  glow: rings(43, 63, [30 + f * 5, 39 + f * 6]),
  fog: [
    [12 - f * 2, 140, 7 - f * 0.6],
    [22 - f * 2, 143, 5 - f * 0.6],
    [132 + f * 2, 140, 7 - f * 0.6],
    [122 + f * 2, 143, 5 - f * 0.6],
  ],
  // çorba damlaları: sıçrar, düşer
  splash: (
    [
      [62, 78, 3.2, 0.6, -3],
      [56, 96, 2.4, -1.6, 3],
      [70, 103, 2, -1.2, 3],
    ] as const
  ).map(([x, y, r, vx, vy]) => [x + vx * f, y + vy * f + f * f * 0.9, r - f * 0.22]),
});

/** VS: kepçe yüzün sağında dik, çorbası tüter; tepsi koltuk altında (telefonda kesitin altında kalır) */
const vs = (mouth: Mouth, eyes: Eyes, f: number): Rig => ({
  hip: [68, 110],
  chest: [68, 69],
  tilt: 0.02,
  head: [66, 49],
  nod: mouth === 'open' ? -0.05 : 0,
  hat: [[0, 1, 0, 0][f], 4],
  eyes,
  mouth,
  brow: eyes === 'wide' ? -0.4 : 0.9,
  whisk: mouth === 'smug' ? 2.5 : mouth === 'open' ? 2 : 0,
  L: { el: [38, 100], ha: [56, 112], hand: 'fist' },
  R: { el: [102, 90], ha: [91, 66], hand: 'fist' },
  legL: [
    [54, 124],
    [50, 140],
  ],
  legR: [
    [84, 124],
    [88, 140],
  ],
  hem: [
    [0, 0],
    [0, 0],
  ],
  ladle: { a: -92, n: 34, up: -90, soup: true },
  glow: (x, y) => {
    // çorbanın buharı: iki kıvrımlı tüy
    const d = 26 - y;
    if (d < 0 || d > 13) return null;
    for (const [o, ph, l] of [
      [-4, 0, 13],
      [3, 2.2, 10],
    ]) {
      const w = 90 + o + 1.8 * Math.sin((d + f * 1.6) * 0.62 + ph);
      if (d < l && Math.abs(x - w) < (d < l * 0.55 ? 1.6 : 0.9)) return d < l * 0.55 ? '#ffffff' : '#c9cfdc';
    }
    return null;
  },
});

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0)),
  prep1: () => draw(prep(1)),
  spin0: () => draw(spin(0)),
  spin1: () => draw(spin(1)),
  swing0: () => draw(SWING[0]),
  swing1: () => draw(SWING[1]),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  hit3: () => draw(hit(3)),
  hit4: () => draw(hit(4)),
  hit5: () => draw(hit(5)),
  vs0: () => draw(vs('open', 'wide', 0)),
  vs1: () => draw(vs('grit', 'glare', 1)),
  vs2: () => draw(vs('smug', 'lazy', 2)),
  vs3: () => draw(vs('smug', 'blink', 3)),
};

/** Havalanan tabak + çay bardağı: tabak yalpalar, bardak üstünde takla atar, çay sıçrar. */
function dish(i: number): Cel {
  const c = new Cel(26, 30),
    ph = (i / 6) * Math.PI * 2,
    T = rot([13, 23], Math.sin(ph) * 0.42),
    ry = 3.4 + Math.cos(ph) * 1.4,
    G = rot([13 + Math.sin(ph) * 1.6, 10 - Math.cos(ph)], Math.sin(ph + 0.8) * 0.5),
    g = (p: Pt[]) => p.map(([u, v]) => G.to(u, v));
  c.fill(DISH, [0, 12, 26, 30], (x, y) => {
    const [u, v] = T.from(x, y),
      q = (u / 11) ** 2 + (v / ry) ** 2;
    if (q > 1) return 0;
    const m = (u / 7) ** 2 + (v / (ry * 0.55)) ** 2;
    return m < 0.62 ? 3 : m < 1 ? 2 : u + v * 2 < 2 ? 5 : 4;
  });
  c.poly(
    TEA as Tones,
    g([
      [-4, -3],
      [4, -3],
      [3.6, 6],
      [-3.6, 6],
    ]),
    (x, y) => {
      const u = G.from(x, y)[0];
      return u < -2 ? 4 : u < 1.6 ? 3 : 2;
    },
  );
  c.poly(
    DISH,
    g([
      [-4.6, -6.6],
      [4.6, -6.6],
      [4, -2.6],
      [-4, -2.6],
    ]),
    (x, y) => (G.from(x, y)[0] < 0 ? 5 : 3),
    {
      edge: 'none',
    },
  );
  c.line(
    '#ffffff',
    g([
      [-3, -2],
      [-2.8, 4],
    ]),
  );
  c.ball(TEA, ...G.to(-3 - (i % 3), -10 + (i % 2)), 1.7, 1.7);
  return c;
}

export const HAYRO_ENTRANCE: EntranceArt = {
  w: HAYRO_ENT_W,
  h: HAYRO_ENT_H,
  foot: HAYRO_ENT_FOOT,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 200, f: 'prep1' },
    { ms: 390, f: 'spin0' },
    { ms: 430, f: 'spin1' },
    { ms: 470, f: 'swing0' },
    { ms: 530, f: 'swing1' },
  ],
  hitAt: 580,
  // döngü şimşek kesitinden (1050 ms) önce başa sarmaz: gong bir kez çalar
  hold: ['hit0', 'hit1', 'hit2', 'hit3', 'hit4', 'hit5'],
  holdMs: 90,
  glint: { ms: 215, at: [64, 55], f: 'prep1', eye: [42, 45, 50, 19] },
  burst: [48, 68],
  main: [22, 8, 90, 100],
  // kepçe yüz ile telefonun sağ kenarı (kare sütunu 102) arasına sığar; VS damgası ondan kaçar (`keep`)
  vs: {
    at: [37, 17],
    talk: ['vs0', 'vs1', 'vs2', 'vs1'],
    rest: 'vs2',
    blink: 'vs3',
    keep: [78, 24, 24, 50],
  },
  quick: 'swing0',
  // kısa hışırtı → ince metal tepsinin tok "donk"u, sönen çınlama → üç bardak şıngırtısı
  sound: {
    draw: [{ type: 'noise', f: 900, f2: 3200, q: 1.8, d: 0.2, v: 0.07, in: 0.1 }],
    hit: [
      { type: 'noise', f: 1400, q: 1, d: 0.03, v: 0.055 },
      { type: 'triangle', f: 196, f2: 148, d: 0.22, v: 0.05 },
      { f: 392, d: 0.55, v: 0.022 },
      { f: 611, d: 0.44, v: 0.016 },
      { f: 978, d: 0.32, v: 0.011 },
      { f: 1490, d: 0.2, v: 0.007 },
      { f: 3350, d: 0.07, v: 0.014, at: 0.17 },
      { f: 4120, d: 0.06, v: 0.012, at: 0.24 },
      { f: 2890, d: 0.08, v: 0.012, at: 0.33 },
    ],
  },
  prop: { frames: Array.from({ length: 6 }, (_, i) => () => dish(i)), n: 9 },
};
