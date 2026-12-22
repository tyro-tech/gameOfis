import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * İK'nın boss giriş sahnesi (iç id `can`; Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): dev kırmızı
 * kalemi parmaklarında çevirir, durdurur, havaya yukarıdan aşağı tek çizgi çeker; havadaki performans formları
 * çizgiden ikiye ayrılır (sahadaki kırmızı bandın kendisi). Gövde dimdik, nazik gülümseme hiç bozulmaz.
 * Kimlik ve palet saha çizimiyle aynı (art/ik-art.ts), 120×140 karede yeniden çizilmiş tam figür, sola bakan 3/4 ön.
 *
 * Kareler: `spin0..3` kalem çevirme, `prep` kalem havada durur (cam parlar), `draw0..1` çizgi, `hit0..3` donan poz
 * (form yarıları ayrılır, zincir ve etek savrulur), `vs0..3` VS duruşu (kalem yüzün sağında dik). Poz = eklem (`Rig`).
 */
const SUIT = tones('#180d2c', '#2b1a4c', '#43296f', '#5f4099', '#8463c4', '#b79aea');
const LAPEL = tones('#12091f', '#1f1238', '#301c54', '#412771', '#5f4099', '#8463c4');
const SHIRT = tones('#6f5a5e', '#a08a84', '#c9b7a4', '#e9dcc4', '#f8f0de', '#fffdf4');
const PANTS = tones('#0b0916', '#151126', '#211a38', '#30274d', '#463a68', '#655688');
const PANTS_FAR = tones('#090712', '#100c1e', '#19132c', '#251d3d', '#352b52', '#4a3e6b');
const SHOE = tones('#14060c', '#2c0c18', '#4f1626', '#782436', '#a83e4c', '#e08a86');
const SKIN = tones('#6b3230', '#9c5346', '#c98062', '#eaab84', '#f8cfa6', '#ffeccd');
const HAIR = tones('#150a07', '#28150d', '#432617', '#643b22', '#8c5733', '#c08a55');
const PEN = tones('#4a0716', '#8a122c', '#bf2440', '#e83a54', '#ff7a80', '#ffd3c8');
const CAP = tones('#0c0a12', '#1c1826', '#2e2a3c', '#454056', '#6a647e', '#a49fb6');
const GOLD = tones('#4a2a08', '#8a5a12', '#bd8a1e', '#e6b422', '#ffe27a', '#fff6c8');
const WOOD = tones('#2c180c', '#4e2e18', '#74481f', '#9a6a3a', '#c4935a', '#e8c48c');
const STEEL = tones('#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff');
const FRAME = tones('#0c0a14', '#15121f', '#221d31', '#352d4a', '#51466c', '#8a7cb0');
const INK = '#15171c',
  RED = '#e83a54',
  RED_LO = '#bf2440',
  RED_MID = '#ff5d6c',
  RED_HI = '#ffc2b8',
  SOLE = '#0b0709';

export const IK_ENT_W = 120,
  IK_ENT_H = 140,
  IK_ENT_FOOT = 134;
/** kalemin boyu; el sapa bu kadar uzak */
const PEN_L = 58;

type Eyes = 'calm' | 'wide' | 'glare' | 'blink';
type Mouth = 'smile' | 'talk' | 'wide' | 'grin';
interface Limb {
  el: Pt;
  ha: Pt;
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Rig {
  hip: Pt;
  /** boyun dibi, gövde açısı (radyan; + sağa yatar) */
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  /** kaşların kalkması (px) */
  brow: number;
  /** rüzgâr: ceket eteği, zincir ve ense teli sağa savrulur (0..1) */
  wind: number;
  /** izleyicinin solundaki (L) ve sağındaki (R) kol; bacak: diz, ayak */
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  /** kalem: tutan el, ucun açısı (derece; 0 sağ, −90 yukarı), elin sapa uzaklığı; `twirl` parmak ucunda döner */
  pen: { by: 'L' | 'R'; a: number; grip: number; twirl?: boolean };
  /** klasör: ortası, açısı (radyan) */
  board: { at: Pt; tilt: number; back?: boolean };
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
const dirOf = (deg: number): Pt => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

// ---------- performans formu ----------
/** Form yüzü (u, v ∈ [0,1]): 5 yıldızın 3'ü dolu, çan eğrisi, üstü çizilmiş satır. Yazı yok. */
function formAt(u: number, v: number, w: number, h: number): string {
  const x = u * w,
    y = v * h,
    cu = (u - 0.5) / 0.17;
  // yıldız: 3×3 artı, 4 px aralık
  const sx = Math.floor(x - (w - 19) / 2),
    sy = Math.floor(y - h * 0.11),
    k = Math.floor(sx / 4);
  if (sx >= 0 && k < 5 && sy >= 0 && sy < 3 && sx % 4 < 3 && (sx % 4 === 1 || sy === 1))
    return k < 3 ? (sy === 0 ? '#ffe27a' : '#e6b422') : '#c3b8bd';
  // çan eğrisi: dolgu + çizgi
  const top = 0.56 - 0.22 * Math.exp(-cu * cu * 0.9);
  if (u > 0.1 && u < 0.9 && v < 0.57 && v > top - 0.6 / h)
    return Math.abs(v - top) * h < 0.8 ? '#5f4099' : '#cdbcf2';
  for (const [r, e] of [
    [0.68, 0.88],
    [0.79, 0.74],
    [0.9, 0.82],
  ])
    if (Math.abs(y - r * h) < 0.55 && u > 0.12 && u < e) return '#aaa0a6';
  if (Math.abs(y - (0.71 - (u - 0.5) * 0.12) * h) < 0.7 && u > 0.08 && u < 0.94) return RED;
  return x > w - 1.4 || y > h - 1.4 ? '#d2c9c0' : v < 0.06 || u < 0.05 ? '#ffffff' : '#fbf7ec';
}
/** Havada uçan form; `gap` ≥ 0 ise çizgiden ikiye ayrılmış (yarılar `gap` px açılır, kesik kenar kırmızı). */
function sheet(c: Cel, at: Pt, a: number, w: number, h: number, gap: number) {
  const S = rot(at, a),
    R = Math.ceil(Math.hypot(w, h) / 2) + 1,
    halves: [number, Pt, number][] =
      gap < 0
        ? [[0, [0, 0], 0]]
        : [
            [-1, [-gap * 0.6, gap * 0.6], -0.045 * gap],
            [1, [gap * 0.75, -gap * 0.35], 0.03 * gap],
          ];
  for (const [side, off, tw] of halves) {
    const T = rot([at[0] + off[0], at[1] + off[1]], a + tw);
    for (let y = Math.floor(at[1] + off[1] - R); y <= at[1] + off[1] + R; y++)
      for (let x = Math.floor(at[0] + off[0] - R); x <= at[0] + off[0] + R; x++) {
        const [u, v] = T.from(x + 0.5, y + 0.5);
        if (Math.abs(u) > w / 2 || Math.abs(v) > h / 2) continue;
        if (side) {
          const [sx, sy] = S.to(u, v),
            e = offLine(sx, sy) * side;
          if (e < 0) continue;
          if (e < 1.6) {
            c.px(e < 0.8 ? RED_LO : RED_MID, x, y);
            continue;
          }
        }
        c.px(formAt(u / w + 0.5, v / h + 0.5, w, h), x, y);
      }
  }
}

// ---------- parçalar ----------
function leg(c: Cel, ramp: Tones, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot;
  c.poly(
    SHOE,
    [
      [x - 5 * dir, y - 8],
      [x + 4 * dir, y - 8],
      [x + 12 * dir, y - 4.4],
      [x + 13 * dir, y - 1],
      [x + 12 * dir, y],
      [x - 5 * dir, y],
      [x - 6 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.6 ? 1 : b > y - 4 ? 3 : b > y - 6 ? 4 : 3),
  );
  c.line('#e08a86', [
    [x + 5 * dir, y - 5],
    [x + 8 * dir, y - 4],
  ]).line(SOLE, [
    [x - 5 * dir, y - 1],
    [x + 11 * dir, y - 1],
  ]);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 8.4],
    [...lerp(hip, knee, 0.55), 7.8],
    [...knee, 6.6],
    [...lerp(knee, ank, 0.6), 5.8],
    [...ank, 5.6],
  ]);
  // ütü çizgisi, diz ve paça kıvrımı
  c.crease(id, 1, [
    [hip[0] - 1, hip[1] + 8],
    [knee[0] - 1, knee[1]],
    [ank[0] - 1, ank[1]],
  ]);
  c.crease(id, -1, [
    [knee[0] - 5, knee[1] + 1],
    [knee[0] + 1, knee[1] + 3],
    [knee[0] + 5, knee[1] + 1],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 1],
    [ank[0] + 4, ank[1] - 3],
  ]);
}

/** Ceket kolu: omuz vatkası, dirsek kıvrımları, bej manşet + altın düğme. */
function sleeve(c: Cel, s: Pt, l: Limb) {
  const m = lerp(l.el, l.ha, 0.62),
    w = lerp(l.el, l.ha, 0.78);
  c.limb(SHIRT, [
    [...m, 4.4],
    [...w, 4.4],
  ]);
  const id = c.limb(
    SUIT,
    [
      [...s, 7.4],
      [...lerp(s, l.el, 0.5), 6.6],
      [...l.el, 5.9],
      [...lerp(l.el, l.ha, 0.58), 5.3],
    ],
    { cast: [1, 2] },
  );
  const d = lerp(s, l.el, 0.7);
  c.crease(id, -1, [
    [d[0] - 5, d[1] - 2],
    [d[0] + 1, d[1] + 2],
    [d[0] + 6, d[1] + 1],
  ]);
  c.crease(id, 1, [
    [d[0] - 5, d[1] - 4],
    [d[0] + 1, d[1] - 1],
  ]);
  c.crease(id, -1, [
    [l.el[0] - 5, l.el[1] + 1],
    [l.el[0], l.el[1] + 3],
  ]);
  const b = lerp(l.el, l.ha, 0.5);
  c.px('#ffe27a', b[0] + 2, b[1]).px('#bd8a1e', b[0] + 3, b[1] + 1);
}

/** Kalemi kavrayan el: boğumlar kalem ekseni boyunca, başparmak önde. `twirl`: kalem parmak ucunda, el açık. */
function gripHand(c: Cel, h: Pt, deg: number, from: Pt, twirl = false) {
  const d = dirOf(deg),
    k = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
    // elin geldiği yön (bilek)
    b: Pt = [(from[0] - h[0]) / k, (from[1] - h[1]) / k];
  if (twirl) {
    const p: Pt = [h[0] + b[0] * 5, h[1] + b[1] * 5];
    c.ball(SKIN, ...p, 5, 4.8);
    for (const [a, l] of [
      [-0.75, 6.4],
      [-0.25, 7.8],
      [0.25, 7.6],
      [0.75, 6],
    ]) {
      const ca = Math.cos(a),
        sa = Math.sin(a),
        x = -b[0] * ca + b[1] * sa,
        y = -b[0] * sa - b[1] * ca;
      c.limb(
        SKIN,
        [
          [p[0] + x * 2, p[1] + y * 2, 1.9],
          [p[0] + x * l, p[1] + y * l, 1.6],
        ],
        { edge: 'all' },
      );
    }
    return;
  }
  c.ball(SKIN, h[0] + b[0] * 1.6, h[1] + b[1] * 1.6, 5, 4.8);
  for (let i = 0; i < 4; i++)
    c.ball(
      SKIN,
      h[0] - b[0] * 1.2 + d[0] * (i - 1.5) * 2.7,
      h[1] - b[1] * 1.2 + d[1] * (i - 1.5) * 2.7,
      2.2,
      2,
    );
  c.limb(
    SKIN,
    [
      [h[0] + b[0] * 2.6 + d[0] * 1.5, h[1] + b[1] * 2.6 + d[1] * 1.5, 1.8],
      [h[0] + d[0] * 5.4, h[1] + d[1] * 5.4, 1.5],
    ],
    { edge: 'shade' },
  );
}

/** Dev kırmızı kalem: koyu başlık, altın halkalar ve klips, dolgun kırmızı gövde, koyu koni, kırmızı uç. */
function pen(c: Cel, h: Pt, deg: number, grip: number) {
  const d = dirOf(deg),
    n: Pt = [d[1], -d[0]],
    lit = n[0] * -0.5 + n[1] * -0.65 > 0 ? 1 : -1,
    at = (s: number, o = 0): Pt => [
      h[0] + d[0] * (s - grip) + n[0] * o * lit,
      h[1] + d[1] * (s - grip) + n[1] * o * lit,
    ],
    seg = (ramp: Tones, a: number, b: number, r0: number, r1: number, first = false) =>
      c.limb(
        ramp,
        [
          [...at(a), r0],
          [...at(b), r1],
        ],
        first ? { cast: [2, 3] } : { edge: 'none' },
      ),
    L = PEN_L;
  const id = seg(PEN, 8, L - 16, 4.8, 4.8, true);
  seg(CAP, 3, 6, 3.8, 4.2);
  seg(PEN, L - 3, L - 1.4, 1.7, 1.3);
  const cone = seg(CAP, L - 13, L - 5, 4.4, 2.2);
  c.crease(cone, 1, [at(L - 14, 2), at(L - 6, 1)]);
  c.crease(id, 1, [at(9, 2.4), at(L - 18, 2.4)]);
  c.crease(id, -1, [at(9, -3), at(L - 17, -3)]);
  c.line('#ffd3c8', [at(12, 2), at(22, 2)], id).line('#ffd3c8', [at(26, 2), at(28, 2)], id);
  // altın halkalar + klips
  for (const s of [8, 9, L - 16, L - 15])
    for (let o = -4; o <= 4; o++) c.px(o > 1 ? '#fff6c8' : o > -2 ? '#e6b422' : '#8a5a12', ...at(s, o));
  c.line('#e6b422', [at(10, -0.6), at(24, -0.6)]).line('#8a5a12', [at(10, -1.6), at(24, -1.6)]);
  c.px('#fff6c8', ...at(24, -0.6));
}

/** Klasör: ahşap pano, çelik mandal, performans formu; alt kenardan tutan parmaklar. */
function board(c: Cel, b: Rig['board']) {
  const T = rot(b.at, b.tilt),
    P = T.to,
    W = 25,
    H = 32;
  c.poly(
    WOOD,
    [P(-W / 2, -H / 2), P(W / 2, -H / 2), P(W / 2, H / 2), P(-W / 2, H / 2)],
    (x, y) => {
      const [u, v] = T.from(x, y);
      return u < -W / 2 + 1.3 || v < -H / 2 + 1.3 ? 5 : u > W / 2 - 1.3 || v > H / 2 - 1.3 ? 2 : 3;
    },
    { cast: [2, 3] },
  );
  const w = W - 4,
    h = H - 6;
  for (let y = Math.floor(b.at[1] - 24); y < b.at[1] + 24; y++)
    for (let x = Math.floor(b.at[0] - 24); x < b.at[0] + 24; x++) {
      const [u, v] = T.from(x + 0.5, y + 0.5),
        s = u / w + 0.5,
        t = (v - 1) / h + 0.5;
      if (s > 0 && s < 1 && t > 0 && t < 1) c.px(formAt(s, t, w, h), x, y);
    }
  c.poly(STEEL, [P(-6, -H / 2 - 2), P(6, -H / 2 - 2), P(6, -H / 2 + 3), P(-6, -H / 2 + 3)], (x, y) => {
    const v = T.from(x, y)[1] + H / 2;
    return v < -0.6 ? 5 : v < 1.4 ? 4 : 2;
  });
  c.poly(CAP, [P(-2, -H / 2 - 0.6), P(2, -H / 2 - 0.6), P(2, -H / 2 + 1), P(-2, -H / 2 + 1)], flat(2), {
    edge: 'none',
  });
}
function boardHand(c: Cel, b: Rig['board']) {
  const P = rot(b.at, b.tilt).to;
  for (let i = 0; i < 4; i++) {
    const p = P(-6 + i * 3.6, 17),
      q = P(-6.2 + i * 3.6, 13);
    c.limb(SKIN, [
      [...p, 2.2],
      [...q, 1.8],
    ]);
  }
}

function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    w = r.wind;
  // rüzgârda arkaya uçan etek ucu (gövdenin arkasında)
  if (w > 0)
    c.poly(
      LAPEL,
      [
        P(10, len - 6),
        P(18 + 6 * w, len + 1),
        P(20 + 13 * w, len + 5 - 3 * w),
        P(17 + 8 * w, len + 10),
        P(8, len + 10),
      ],
      flat(2),
      {},
      true,
    );
  const id = c.poly(
    SUIT,
    [
      P(-7, -4),
      P(-17, -1.6),
      P(-21, 4),
      P(-18, 14),
      P(-14.6, len * 0.62),
      P(-17.4, len + 1),
      P(-18.4, len + 9),
      P(-4, len + 11),
      P(2, len + 9.4),
      P(17.6 + 2 * w, len + 9),
      P(16.6, len + 1),
      P(14.2, len * 0.62),
      P(17.6, 14),
      P(21, 4),
      P(17, -1.6),
      P(8, -4),
    ],
    (x, y) => {
      const [u, v] = T.from(x, y),
        k = v / len,
        // göğüs ve etek iki tümsek, bel arada çöker
        half = k < 0.62 ? 20.5 : 18.5,
        bump = k < 0.62 ? (k - 0.26) * 1.05 : (k - 1.02) * 0.8 - 0.05;
      return toneOf(Math.max(-0.97, Math.min(0.97, u / half)), bump);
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
  // bel kıvrımları, koltuk altı, etek dikişi
  cr(-1, [-14, 20], [-8, 23], [-3, 22]);
  cr(1, [-14, 18], [-8, 21]);
  cr(-1, [15, 19], [10, 22], [6, 22]);
  cr(-1, [15, 23], [11, 25]);
  cr(-1, [-17, 11], [-11, 14]);
  cr(-1, [17, 11], [12, 15]);
  cr(-1, [-11, len + 1], [-12, len + 9]);
  cr(1, [-9.6, len], [-10.6, len + 8]);
  cr(-1, [12, len + 1], [13.6, len + 8]);
  // ön kapama: koyu kenar + açık sırt
  cr(-2, [-1, 21], [0.6, len], [1.6, len + 9]);
  cr(1, [0.6, 22], [2, len], [3.2, len + 8]);
  // gömlek V'si + düğmeler, boyun
  const v = c.poly(SHIRT, [P(-8, -6), P(8, -6), P(-1, 21)], (x, y) => (T.from(x, y)[0] < 0 ? 4 : 3), {
    edge: 'none',
  });
  c.crease(v, -1, [P(-1, 4), P(-1, 19)]);
  for (const q of [8, 13, 18]) c.px('#a08a84', ...P(-2, q), v);
  c.limb(SKIN, [
    [...P(0, -9), 5.4],
    [...P(-0.4, 0), 5.2],
  ]);
  c.poly(SKIN, [P(-4, -1), P(4, -1), P(-1, 7)], flat(2), { edge: 'none' });
  // gömlek yakası
  c.poly(SHIRT, [P(-7.4, -6), P(-3.4, -3.4), P(-1.4, 5), P(-7, 7.6), P(-10.6, 0)], flat(4), { cast: [0, 1] });
  c.poly(SHIRT, [P(7.4, -6), P(3.4, -3.4), P(-0.6, 5), P(6, 8), P(10.6, 0)], flat(3), { cast: [0, 1] });
  // çentikli yakalar
  const lap = (s: number) =>
    c.poly(
      LAPEL,
      [
        P(8.6 * s, -5.6),
        P(13 * s, -2.6),
        P(15.4 * s, 7),
        P(11.4 * s, 8.6),
        P(14 * s, 12),
        P(-1 + 1.6 * s, 25),
        P(-1 - 0.6 * s, 21),
        P(6.4 * s, 9),
      ],
      (x, y) => {
        const u = T.from(x, y)[0] * s;
        return s < 0 ? (u > 11 ? 4 : 3) : u > 11 ? 3 : 2;
      },
      { cast: [s, 1] },
    );
  lap(1);
  lap(-1);
  c.line('#8463c4', [P(-9.6, -3.6), P(-13, 6)]);
  // yaka iğnesi, altın düğmeler, cep
  c.box('#e6b422', ...(P(10, 3).map(Math.round) as Pt), 2, 2).px('#fff6c8', ...P(10, 3));
  for (const q of [26.5, len + 1]) {
    const [x, y] = P(4.6, q).map(Math.round) as Pt;
    c.ball(GOLD, x + 0.5, y + 0.5, 2.2, 2.2);
    c.px('#fff6c8', x, y);
  }
  c.line('#2b1a4c', [P(-15, len - 1), P(-7, len + 0.4)], id).line(
    '#8463c4',
    [P(-15, len), P(-7, len + 1.4)],
    id,
  );
}

const SK = { lid: '#e79d78', lidLo: '#c98062' };
function headOf(c: Cel, r: Rig) {
  const H = rot(r.head, r.nod),
    P = H.to,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 21, hy - 21, hx + 21, hy + 24],
    w = r.wind;
  // topuz: sarma çizgileri + tokası
  const bun = c.ball(HAIR, ...P(5, -18.6), 9.8, 8.2);
  const bc = (d: number, ...p: Pt[]) =>
    c.crease(
      bun,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  bc(-1, [-3, -17], [0, -22], [6, -23], [11, -20]);
  bc(1, [-2, -20], [2, -24.4], [6, -25]);
  bc(-1, [0, -13], [3, -18], [8, -19], [11, -16]);
  bc(1, [3, -20], [8, -21]);
  bc(-1, [5, -12], [8, -15], [12, -14]);
  // ense teli (rüzgârda uçar)
  if (w > 0)
    c.limb(HAIR, [
      [...P(11, 9), 1.8],
      [...P(15 + 3 * w, 11 + 2 * (1 - w)), 1.5],
      [...P(17 + 8 * w, 10 - 1 * w), 0.8],
    ]);
  const skull = (x: number, y: number) => {
    const [u, v] = H.from(x, y),
      ax = u / 14.4,
      ay = (v + 1) / 14.8,
      bx = (u + 2.4) / 11.2,
      by = (v - 7) / 11.6,
      q = ax * ax + ay * ay,
      j = bx * bx + by * by;
    if (q > 1 && j > 1) return 0;
    return q <= 1 && (j > 1 || v < 4) ? toneOf(ax * 0.95, ay * 0.84) : toneOf(bx * 0.95, by * 0.6 + 0.04);
  };
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  // elmacık parıltısı, yanak ve çene gölgesi
  c.crease(id, 1, [P(2.4, 6.4), P(6, 6.6)]);
  c.crease(id, -1, [P(5.4, 9), P(4.6, 12), P(2.6, 15)]);
  c.crease(id, -1, [P(-8, 17), P(-4, 18), P(0, 17)]);
  // saç: geriye taranmış; alın çizgisi önden şakağa iner
  const hair = c.fill(
    HAIR,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y),
        ax = (u - 0.3) / 15.4,
        ay = (v + 1.2) / 15.6;
      if (ax * ax + ay * ay > 1) return 0;
      const line = u < -1 ? -12.2 + (-1 - u) * 0.2 : -12.2 + (u + 1) ** 1.6 * 0.28;
      return v < line || (u > 10 && v < 11 - (u - 10) * 0.6) ? toneOf(ax * 0.94, ay * 0.9) : 0;
    },
    { edge: 'shade' },
  );
  const hc = (d: number, ...p: Pt[]) =>
    c.crease(
      hair,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  hc(-1, [-12, -8], [-7, -12], [0, -14]);
  hc(1, [-10, -10.6], [-5, -13.4], [1, -15]);
  hc(-1, [-3, -9.6], [2, -12], [6, -14]);
  hc(1, [1, -9.4], [5, -11.6], [8, -12.6]);
  hc(-1, [4.6, -5], [9, -9], [10.6, -11.6]);
  hc(-1, [13, 6], [13.6, 0], [11.6, -7]);
  hc(1, [11.6, 5], [12, 0]);
  // kulak + küçük küpe
  c.ball(SKIN, ...P(9.2, 2.6), 2.9, 4.2);
  c.line('#9c5346', [P(9, 1), P(10, 2.4), P(9, 4)]);
  c.box('#e6b422', ...(P(8.8, 7).map(Math.round) as Pt), 2, 2).px('#fff6c8', ...P(8.8, 7));

  // gözlük: koyu ince çerçeve, içinde göz
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const m = (u0 + u1) / 2;
    c.poly(
      FRAME,
      [
        P(u0 + 1, v0),
        P(u1 - 1, v0),
        P(u1, v0 + 1.2),
        P(u1, v1 - 1.6),
        P(u1 - 1.6, v1),
        P(u0 + 1.6, v1),
        P(u0, v1 - 1.6),
        P(u0, v0 + 1.2),
      ],
      flat(1),
      { edge: 'none' },
    );
    const a = u0 + 1,
      b = u1 - 1,
      d = v0 + 1.1,
      e = v1 - 1,
      ew = b - a,
      eh = e - d,
      lid = r.eyes === 'calm' ? 0.32 : r.eyes === 'glare' ? 0.26 : r.eyes === 'blink' ? 0.62 : 0.16,
      // bakış hep sola: kahramana
      cu = a + ew * (near ? 0.36 : 0.4),
      cv = d + eh * (lid + (1 - lid) * 0.5),
      ir = near ? 2.5 : 2.1,
      R = Math.ceil(Math.max(ew, eh));
    const [ox, oy] = P(m, (d + e) / 2);
    for (let y = Math.floor(oy - R); y <= oy + R; y++)
      for (let x = Math.floor(ox - R); x <= ox + R; x++) {
        const [u, v] = H.from(x + 0.5, y + 0.5);
        if (u < a || u > b || v < d || v > e) continue;
        const s = (u - a) / ew,
          t = (v - d) / eh,
          // üst kapak yayı: ortada yüksek
          lt = lid - (r.eyes === 'blink' ? -0.12 : 0.1) * (1 - ((s - 0.45) / 0.55) ** 2) + 0.06;
        let col: string;
        if (t < lt) col = t < lt - 0.3 ? SK.lid : SK.lidLo;
        else if (t < lt + 1.25 / eh) col = '#1b0f1e';
        else if (r.eyes === 'blink') col = SK.lid;
        else if (t > 0.9) col = s < 0.12 || s > 0.88 ? SK.lidLo : '#cdbcf2';
        else {
          const q = Math.hypot(u - cu, (v - cv) * 0.92);
          col = q < ir - 1 ? '#160c1c' : q < ir ? '#6e3a24' : t < lt + 2.5 / eh ? '#cdbcf2' : '#fffdf8';
        }
        // cam parlaması: çapraz beyaz ışık; altından bebek yine seçilir
        if (r.eyes === 'glare') {
          const g = s * 0.9 + t * 0.7;
          if (g < 0.66) col = '#ffffff';
          else if (g < 0.78) col = '#dccbff';
          else if (g > 1.26) col = '#e9deff';
        }
        c.px(col, x, y);
      }
    if (r.eyes !== 'glare' && r.eyes !== 'blink') c.px('#ffffff', ...P(cu - 1, cv - 1));
    // çerçevede ışık
    c.line('#51466c', [P(u0 + 1.6, v0 + 0.4), P(m, v0 + 0.4)]);
  };
  c.limb(
    FRAME,
    [
      [...P(7, -2), 1],
      [...P(10, -0.6), 1],
    ],
    { edge: 'none' },
  );
  lens(-14.4, -6.6, -5.2, 4.8, false);
  lens(-4.4, 7.6, -5.2, 5.2, true);
  c.line(INK, [P(-6.6, -2), P(-5.4, -2.8), P(-4.4, -2)]);
  // burun
  c.limb(
    SKIN,
    [
      [...P(-6.4, 0.4), 1.2],
      [...P(-8, 4), 1.8],
      [...P(-8.6, 6.2), 2.3],
    ],
    { edge: 'shade' },
  );
  c.line('#ffeccd', [P(-8, 2), P(-9, 5)])
    .px('#6b3230', ...P(-7.4, 8))
    .px('#6b3230', ...P(-10, 7.8));
  // kaşlar: ince, yay; hafif kalkık (kibar ilgi)
  const b = r.brow;
  for (const [d, col] of [
    [1, '#a0663c'],
    [0, '#432617'],
  ] as [number, string][]) {
    const k = d - b * 0.8;
    c.line(col, [P(-3.4, -7 + k), P(-1, -8 + k), P(2.6, -8 + k), P(5.4, -6.8 + k)], id);
    c.line(col, [P(-12.6, -6.8 + k), P(-11, -7.6 + k), P(-8.6, -7.6 + k), P(-7, -7 + k)], id);
  }

  // ağız: köşeleri hep yukarıda
  const M = (p: Pt[]) => p.map(([u, v]) => P(u, v)),
    LIP = '#c4485a',
    DK = '#5e1226';
  if (r.mouth === 'smile') {
    c.line(
      DK,
      M([
        [-10.4, 10.6],
        [-8, 12.4],
        [-4, 13.4],
        [0, 12.6],
        [3, 10.4],
      ]),
    );
    c.line(
      LIP,
      M([
        [-7.6, 14],
        [-4, 15],
        [-1, 14.2],
      ]),
      id,
    );
    c.crease(
      id,
      -1,
      M([
        [-6, 16.6],
        [-2, 16.6],
      ]),
    );
  } else {
    const wd = r.mouth === 'wide' ? 6.6 : r.mouth === 'grin' ? 7 : 5.4,
      dp = r.mouth === 'wide' ? 6.4 : r.mouth === 'grin' ? 4 : 3.8,
      m0 = -3.8,
      y0 = 10.4;
    c.poly(
      tones(DK, DK, '#4a0d18', '#7a1a2c', '#7a1a2c', '#7a1a2c'),
      M([
        [m0 - wd, y0 - 0.4],
        [m0 - wd * 0.4, y0 + 1.2],
        [m0 + wd * 0.4, y0 + 1.2],
        [m0 + wd, y0 - 0.6],
        [m0 + wd * 0.72, y0 + dp * 0.7],
        [m0 + wd * 0.2, y0 + dp + 1],
        [m0 - wd * 0.3, y0 + dp + 1],
        [m0 - wd * 0.78, y0 + dp * 0.7],
      ]),
      flat(3),
      {},
      true,
    );
    c.poly(
      STEEL,
      M([
        [m0 - wd * 0.7, y0 + 1],
        [m0 + wd * 0.7, y0 + 1],
        [m0 + wd * 0.56, y0 + (r.mouth === 'grin' ? 3.6 : 3)],
        [m0 - wd * 0.56, y0 + (r.mouth === 'grin' ? 3.6 : 3)],
      ]),
      flat(5),
      { edge: 'none' },
    );
    if (r.mouth !== 'grin')
      c.line(
        '#d8606a',
        M([
          [m0 - 2, y0 + dp - 0.6],
          [m0 + 2, y0 + dp - 0.6],
        ]),
      );
    c.line(
      LIP,
      M([
        [m0 - wd * 0.4, y0 + dp + 2.4],
        [m0 + wd * 0.4, y0 + dp + 2.4],
      ]),
      id,
    );
  }
  c.px('#9c5346', ...P(4.4, 9.6)).px('#c98062', ...P(5, 10.8));

  // zincir: gözlük sapından boyna sarkan altın boncuklar, enseye döner; rüzgârda savrulur
  const Q: Pt[] = [P(8.6, 0.4), P(7.6 + 2 * w, 11), P(9 + 9 * w, 20 - 5 * w), P(14 + 5 * w, 13 - 3 * w)];
  let i = 0,
    last = '';
  for (let k = 0; k < 90; k++) {
    const t = k / 90,
      ab = lerp(Q[0], Q[1], t),
      bd = lerp(Q[1], Q[2], t),
      de = lerp(Q[2], Q[3], t),
      p = lerp(lerp(ab, bd, t), lerp(bd, de, t), t),
      x = Math.round(p[0]),
      y = Math.round(p[1]);
    if (`${x},${y}` === last) continue;
    last = `${x},${y}`;
    c.px(['#fff6c8', '#e6b422', '#8a5a12'][i++ % 3], x, y);
  }
}

function draw(r: Rig): Cel {
  const c = new Cel(IK_ENT_W, IK_ENT_H);
  r.under?.(c);
  const T = rot(r.chest, r.tilt).to,
    s = { L: T(-15.6, 5), R: T(15.6, 5) },
    hL: Pt = [r.hip[0] - 7.6, r.hip[1] + 3],
    hR: Pt = [r.hip[0] + 7.6, r.hip[1] + 3],
    by = r.pen.by,
    other = by === 'L' ? 'R' : 'L';
  leg(c, PANTS_FAR, hR, r.legR[0], r.legR[1], 1);
  leg(c, PANTS, hL, r.legL[0], r.legL[1], -1);
  const penArm = () => {
      const l = r[by];
      sleeve(c, s[by], l);
      if (r.pen.twirl) gripHand(c, l.ha, r.pen.a, l.el, true);
      pen(c, l.ha, r.pen.a, r.pen.grip);
      if (!r.pen.twirl) gripHand(c, l.ha, r.pen.a, l.el);
      else
        c.limb(SKIN, [
          [l.ha[0] - 2, l.ha[1] + 1, 1.7],
          [l.ha[0] + 3, l.ha[1] - 0.6, 1.6],
        ]);
    },
    boardArm = () => {
      sleeve(c, s[other], r[other]);
      board(c, r.board);
      boardHand(c, r.board);
    };
  if (r[other].back) boardArm();
  if (r[by].back) penArm();
  torso(c, r);
  headOf(c, r);
  if (!r[other].back) boardArm();
  if (!r[by].back) penArm();
  r.over?.(c);
  return c;
}

// ---------- çizgi ----------
/** Havadaki tek çizgi: yukarıdan aşağı kavisli fırça darbesi. Alt ucu kalemin ucudur. */
const L0: Pt = [57, 2],
  LC: Pt = [16, 40],
  L1: Pt = [20, 131];
/** eğride t (0 üst, 1 alt) ve x; y'ye göre */
const tOf = (y: number) => {
  // y(t) = (1−t)²·y0 + 2t(1−t)·yc + t²·y1
  const a = L0[1] - 2 * LC[1] + L1[1],
    b = 2 * (LC[1] - L0[1]),
    q = b * b - 4 * a * (L0[1] - y);
  return q < 0 ? -1 : (-b + Math.sqrt(q)) / (2 * a);
};
const xOf = (t: number) => (1 - t) ** 2 * L0[0] + 2 * t * (1 - t) * LC[0] + t * t * L1[0];
/** noktanın çizgiye işaretli dik uzaklığı (+ sağ) */
function offLine(x: number, y: number) {
  const t = Math.max(0, Math.min(1, tOf(y))),
    dx = 2 * (1 - t) * (LC[0] - L0[0]) + 2 * t * (L1[0] - LC[0]),
    dy = 2 * (1 - t) * (LC[1] - L0[1]) + 2 * t * (L1[1] - LC[1]);
  return ((x - xOf(t)) * dy) / Math.hypot(dx, dy);
}
/**
 * Fırça darbesi `to`'ya kadar çekilmiş (0..1), `w` yarı kalınlık: üst ucu ince ve tel tel, ortası dolgun, kenarı koyu.
 * Mürekkep: beyaz çekirdek ya da parıltı yok (ışın gibi okunmasın).
 */
const stroke = (to: number, w: number, own?: Rig) => (x: number, y: number) => {
  const t = tOf(y);
  if (t < 0.025 || t > to) return null;
  // önden geçen darbe kalemin ve elin üstünü örtmez
  if (own) {
    const d = dirOf(own.pen.a),
      [hx, hy] = own.L.ha,
      s = (x - hx) * d[0] + (y - hy) * d[1],
      n = Math.abs((x - hx) * d[1] - (y - hy) * d[0]);
    if (s > -own.pen.grip - 2 && n < (s > PEN_L - own.pen.grip - 14 ? 4.4 : 6.2)) return null;
  }
  const e = offLine(x, y),
    h = w * Math.min(1, 0.2 + t * 2.6) * (t > 0.6 ? 1 - (t - 0.6) * 1.5 : 1),
    k = e / h;
  if (Math.abs(k) > 1) return null;
  const strand = Math.floor((k + 1) * 3.5);
  // kuru fırça: üstte teller ayrılır, ortada bir iki uzun kuru iz
  if (t < 0.1 + 0.05 * (strand % 3) && strand % 2) return null;
  if (strand === 1 && t > 0.34 && t < 0.62) return RED_HI;
  if (strand === 4 && t > 0.2 && t < 0.5) return '#ff7a80';
  return k > 0.62 || k < -0.86 ? RED_LO : k < 0.1 ? RED_MID : RED;
};
/** havadaki iki form: ortasının yüksekliği, çizgiden kayması, açısı */
const SHEETS: { y: number; dx: number; a: number }[] = [
  { y: 20, dx: -1, a: -0.26 },
  { y: 60, dx: 3, a: 0.1 },
];
/** `gap` < 0: henüz kesilmemiş */
const forms =
  (gap: number, lift = 0) =>
  (c: Cel) =>
    SHEETS.forEach((s, i) => {
      const at: Pt = [xOf(tOf(s.y)) + s.dx, s.y + lift * (i ? 1 : -0.4)];
      sheet(c, at, s.a + lift * 0.012, 23, 28, gap);
    });
/** mürekkep damlaları: vuruşta uçtan sıçrar */
const drops = (k: number) => (x: number, y: number) => {
  for (const [dx, dy, r] of [
    [-8, -9, 2],
    [9, -5, 1.8],
    [-5, -17, 1.3],
    [15, -11, 1.3],
    [-11, -2, 1.4],
    [20, -4, 1],
  ])
    if (Math.hypot(x - L1[0] - dx * k, y - L1[1] - dy * k) < r) return RED;
  return null;
};

// ---------- pozlar ----------
const STAND: Pick<Rig, 'hip' | 'legL' | 'legR'> = {
  hip: [67, 97],
  legL: [
    [57, 115],
    [52, 134],
  ],
  legR: [
    [77, 115],
    [82, 134],
  ],
};
/** Kalem çevirme: gövde kıpırdamaz, yalnız kalem ve çevresinde dönen kırmızı iz. */
const SPIN = [-95, -140, -184, -275];
const spin = (f: number): Rig => ({
  ...STAND,
  chest: [66, 65],
  tilt: 0.02,
  head: [61, 39],
  nod: 0.03,
  eyes: 'calm',
  mouth: 'smile',
  brow: 1,
  wind: 0,
  L: { el: [40, 86], ha: [33, 66] },
  R: { el: [90, 82], ha: [89, 98] },
  pen: { by: 'L', a: SPIN[f], grip: PEN_L / 2, twirl: true },
  board: { at: [89, 82], tilt: 0.12 },
  under: (c) =>
    c.light((x, y) => {
      // dönüş izi: kalemin iki ucundan geriye kalan yaylar
      const d = Math.hypot(x - 33, y - 66),
        a = (Math.atan2(y - 66, x - 33) * 180) / Math.PI;
      if (f === 0 || d > 30 || d < 20) return null;
      for (const o of [0, 180]) {
        const t = ((((a - SPIN[f] - o) % 360) + 360) % 360) / 105;
        if (t < 1 && d > 29.6 - 6 * (1 - t) && d < 29.6)
          return t < 0.3 ? RED_HI : t < 0.65 ? RED_MID : RED_LO;
      }
      return null;
    }),
});

/** Kalem durur: kol havada, uç çizginin başında; camlar parlar. */
const prep: Rig = {
  ...STAND,
  hip: [68, 98],
  chest: [68, 67],
  tilt: 0.06,
  head: [65, 41],
  nod: 0.02,
  eyes: 'glare',
  mouth: 'smile',
  brow: 1.6,
  wind: 0.15,
  L: { el: [35, 69], ha: [30, 53] },
  R: { el: [92, 84], ha: [90, 100] },
  pen: { by: 'L', a: -78, grip: 16 },
  board: { at: [90, 84], tilt: 0.14 },
  under: (c) => c.light((x, y) => (Math.hypot(x - 39, y - 12) < 3.4 ? RED_MID : null)),
};

const DRAW: Rig[] = [
  // çizgi yarı yolda: el yüz hizasından iner, uç çizginin üstünde; formlar havaya kalkmış
  {
    ...STAND,
    hip: [69, 98],
    chest: [66, 67],
    tilt: -0.06,
    head: [64, 42],
    nod: -0.05,
    eyes: 'glare',
    mouth: 'smile',
    brow: 1.2,
    wind: 0.6,
    legL: [
      [55, 116],
      [49, 134],
    ],
    L: { el: [38, 68], ha: [37, 43] },
    R: { el: [92, 80], ha: [92, 97], back: true },
    pen: { by: 'L', a: 111, grip: 12 },
    board: { at: [92, 80], tilt: 0.26 },
    under: forms(-1, -3),
  },
  // çizgi tamam: formların üstünden geçti, henüz ayrılmadılar
  {
    ...STAND,
    hip: [68, 98],
    chest: [65, 67],
    tilt: -0.1,
    head: [61, 41],
    nod: -0.05,
    eyes: 'calm',
    mouth: 'smile',
    brow: 1.2,
    wind: 1,
    legL: [
      [53, 116],
      [47, 134],
    ],
    L: { el: [38, 78], ha: [40.5, 91] },
    R: { el: [93, 78], ha: [92, 95], back: true },
    pen: { by: 'L', a: 117, grip: 13 },
    board: { at: [93, 74], tilt: 0.32 },
    under: forms(-1, -1),
  },
];
const drawAt = (i: number) => {
  const r = DRAW[i];
  return draw({ ...r, over: (c) => c.flare(stroke([0.72, 1][i], [5, 5.6][i], r)) });
};

/** Donan poz: dimdik, kalem çizginin sonunda, form yarıları ayrılır; `f` rüzgâr ve açılma. */
const hit = (f: number): Rig => ({
  hip: [70, 98],
  chest: [66, 66],
  tilt: -0.12,
  head: [62, 41],
  nod: [-0.05, -0.02, 0, 0][f],
  eyes: 'calm',
  mouth: 'smile',
  brow: 1.4,
  wind: [1, 0.86, 0.7, 0.86][f],
  legL: [
    [54, 115],
    [47, 134],
  ],
  legR: [
    [83, 116],
    [92, 134],
  ],
  L: { el: [38, 78], ha: [40.5, 91] },
  R: { el: [96, 83], ha: [85, 76], back: true },
  pen: { by: 'L', a: 117, grip: 13 },
  board: { at: [87.5, 59], tilt: [0.24, 0.2, 0.16, 0.18][f] },
  under: (c) => {
    c.light(stroke(1, [4.8, 4.4, 4, 4][f]));
    c.light(drops([0.7, 1, 1.15, 1.2][f]));
    forms([2.4, 3.8, 4.6, 5][f], [0, 0.6, 1, 1.4][f])(c);
  },
});

/** VS duruşu: üst gövde görünür; kalem yüzün sağında dik (ekranda ve damganın dışında), sol yan ad plakasının. */
const vs = (mouth: Mouth, eyes: Eyes, f: number): Rig => ({
  hip: [61, 97],
  chest: [60, 64],
  tilt: 0,
  head: [57, 38 + (f === 1 ? 1 : 0)],
  nod: f === 1 ? -0.04 : f === 2 ? 0.03 : 0,
  eyes,
  mouth,
  brow: eyes === 'wide' ? 2 : 1,
  wind: 0,
  L: { el: [38, 86], ha: [46, 100] },
  R: { el: [87, 77], ha: [81, 58] },
  legL: [
    [52, 115],
    [48, 134],
  ],
  legR: [
    [70, 115],
    [75, 134],
  ],
  pen: { by: 'R', a: [-90, -87, -92, -90][f], grip: 8.4 },
  board: { at: [47, 98], tilt: -0.1 },
});

/** Kesilmiş form yarısı (saçılan nesne, 22×22): ön, yan, kenar, ters yüz, kenar, yan. */
const scrap = (f: number) => () => {
  const c = new Cel(22, 22),
    k = [1, 0.62, 0.2, 0.9, 0.2, 0.62][f],
    T = rot([11, 11], [-0.3, -0.12, 0, 0.2, 0.05, -0.2][f]);
  for (let y = 1; y < 21; y++)
    for (let x = 1; x < 21; x++) {
      const [u, v] = T.from(x + 0.5, y + 0.5),
        s = u / (15 * k) + 0.5,
        t = v / 17 + 0.5,
        // çapraz kesik: alt sağ yarı yok
        e = 1.12 - t - s * 0.42;
      if (s < 0 || s > 1 || t < 0 || e < 0) continue;
      c.px(e < 0.1 ? (e < 0.05 ? RED_LO : RED_MID) : formAt(f === 3 ? 1 - s : s, t, 19, 17), x, y);
    }
  return c;
};

const FRAMES: Record<string, () => Cel> = {
  spin0: () => draw(spin(0)),
  spin1: () => draw(spin(1)),
  spin2: () => draw(spin(2)),
  spin3: () => draw(spin(3)),
  prep: () => draw(prep),
  draw0: () => drawAt(0),
  draw1: () => drawAt(1),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  hit3: () => draw(hit(3)),
  vs0: () => draw(vs('talk', 'calm', 0)),
  vs1: () => draw(vs('wide', 'wide', 1)),
  vs2: () => draw(vs('smile', 'calm', 2)),
  vs3: () => draw(vs('smile', 'blink', 3)),
};

export const IK_ENTRANCE: EntranceArt = {
  w: IK_ENT_W,
  h: IK_ENT_H,
  foot: IK_ENT_FOOT,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'spin0' },
    { ms: 70, f: 'spin1' },
    { ms: 125, f: 'spin2' },
    { ms: 180, f: 'spin3' },
    { ms: 240, f: 'prep' },
    { ms: 440, f: 'draw0' },
    { ms: 505, f: 'draw1' },
  ],
  hitAt: 575,
  // yarılar bir kez açılır, sonra dalgalanır (kesite kadar başa dönmez)
  hold: ['hit0', 'hit1', 'hit2', 'hit3', 'hit2', 'hit3'],
  holdMs: 95,
  glint: { ms: 250, at: [67, 39], f: 'prep', eye: [41, 31, 48, 18] },
  burst: [27, 66],
  main: [12, 12, 88, 90],
  // kalem yüzle ekranın sağ kenarı arasında dik durur; VS damgası ondan kaçar (`keep`)
  vs: {
    at: [25, 8],
    talk: ['vs1', 'vs0', 'vs2', 'vs0'],
    rest: 'vs2',
    blink: 'vs3',
    keep: [73, 6, 17, 60],
  },
  quick: 'draw1',
  // keçeli kalem gıcırtısı → tek kâğıt yırtılması
  sound: {
    draw: [
      { type: 'noise', f: 3000, f2: 3900, q: 9, d: 0.13, v: 0.1, in: 0.02 },
      { type: 'triangle', f: 1450, f2: 1880, d: 0.12, v: 0.01, in: 0.02 },
    ],
    hit: [
      { type: 'noise', f: 2400, f2: 5200, q: 0.8, d: 0.26, v: 0.12, in: 0.012 },
      { type: 'noise', f: 4000, q: 2, d: 0.03, v: 0.07, at: 0.05 },
      { type: 'noise', f: 4400, q: 2, d: 0.03, v: 0.06, at: 0.1 },
      { type: 'noise', f: 4900, q: 2, d: 0.03, v: 0.05, at: 0.15 },
    ],
  },
  prop: { frames: Array.from({ length: 6 }, (_, i) => scrap(i)), n: 11 },
};
