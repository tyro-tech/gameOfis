import type { Cel, Pt } from './cel';
import {
  at,
  bossPad,
  finish,
  inkEntrance,
  INK,
  lerp,
  slash,
  stamp,
  taper,
  type Joint,
  type Node,
  type Spot,
} from './boss-ink-kit';
import { HAYRO_ENT_FOOT, HAYRO_ENT_H, HAYRO_ENT_W, HAYRO_ENTRANCE } from './hayro-entrance';
import { any, inLimb, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * Hayro Şef, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı şef, aynı
 * hareket: iskelet ve kare sırası `hayro-entrance.ts` ile birebir, tuval iki katı (288×292; ayak tabanı 280). Buharın
 * içinden tepsinin üstünden bakar, kepçeyi çevirir, tabldot tepsisini gong gibi çalar. Kimlik: pileli aşçı şapkası,
 * şapka gölgesinde yanan sarı gözler, iri burun, sarkık bıyık, çift sıra düğmeli ceket, lacivert önlük ve çorba lekesi;
 * bölge çağrışımı yok. Buhar, ses halkası ve sıçrayan çorba tuvalin kenarına değmez. `S` 1: büst (64×72).
 */
export const HAYRO_INK_PAL = {
  skin: '#e59d73',
  skinSh: '#b7624a',
  skinHi: '#ffd6ac',
  nose: '#84392f',
  shade: '#74403a',
  shadeSh: '#4f2727',
  lid: '#96574a',
  hair: '#372f42',
  hairSh: '#221c2a',
  hairHi: '#74678a',
  coat: '#e9e8e6',
  coatSh: '#a8aec2',
  coatLo: '#727993',
  coatHi: '#ffffff',
  farCoat: '#bcc1cf',
  farSh: '#858ca6',
  apron: '#456086',
  apronSh: '#2d4161',
  apronLo: '#1d2a44',
  apronHi: '#7c9dc6',
  button: '#5a648a',
  buttonHi: '#aab6d6',
  pants: '#31353f',
  pantsSh: '#1e2028',
  pantsHi: '#525866',
  shoe: '#36343f',
  shoeSh: '#1d1c23',
  shoeHi: '#8b8996',
  steel: '#b6bfd0',
  steelSh: '#6d7690',
  steelLo: '#8d97ae',
  steelHi: '#ffffff',
  soup: '#ee8a2c',
  soupSh: '#b0561a',
  soupHi: '#ffd08a',
  herb: '#7fae4a',
  mouth: '#4a0d18',
  tongue: '#d8606a',
  eye: '#ffd84d',
  eyeHi: '#fff1a6',
  eyeLo: '#ee9a22',
  steam: '#ffffff',
  steamSh: '#c3cce0',
  mist: '#97a2c1',
  mistSh: '#6c779b',
  ring: '#d9701f',
  ringSh: '#93430f',
  dish: '#f3f3f6',
  dishSh: '#a9afc9',
  tea: '#c8323e',
  teaSh: '#7c1724',
  teaHi: '#ff8b80',
} as const;
const P = HAYRO_INK_PAL;
const RAD = Math.PI / 180;

type Eyes = 'glare' | 'wide' | 'lazy' | 'blink';
type Mouth = 'grit' | 'smug' | 'open' | 'shout';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: 'fist' | 'none';
  back?: boolean;
}
interface Ladle {
  /** sapın yönü (derece, y aşağı), elden çanağa uzaklık, çanak ağzının baktığı yön */
  a: number;
  n: number;
  up: number;
  soup?: boolean;
  /** baştan ve gövdeden önce çizilir (büst) */
  back?: boolean;
}
interface Tray {
  at: Pt;
  a: number;
  /** yatay kısalma: 1 tam önden */
  k?: number;
  hit?: number;
  grip?: Pt[];
}
export interface HayroRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  hat: Pt;
  eyes: Eyes;
  mouth: Mouth;
  brow: number;
  whisk: number;
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  hem: [Pt, Pt];
  ladle?: Ladle;
  tray?: Tray;
  /** gövdenin arkasında (pervane izi, halka, buhar) */
  under?(pad: InkPad): void;
  /** en önde (sis, savuruş izi, damla) */
  over?(pad: InkPad): void;
  /** darbe yıldızı: tepsi ile kepçenin arasında */
  bang?: [number, number, number];
}
const fine = (pad: InkPad) => pad.k > 1;
const pleat = (pad: InkPad, c: string, only: string[], ...n: Node[]) => pad.spot(taper(...n), c, only);

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, far = false) {
  const [x, y] = foot,
    ank: Pt = [x, y - 8],
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    // burnu yuvarlak iş ayakkabısı, kalın taban
    shoe = inPoly(
      smooth([
        q(-7, -11),
        q(4, -11.4),
        q(10, -8.6),
        q(14, -5),
        q(14.6, -1.4),
        q(13.6, 0),
        q(-7.4, 0),
        q(-8, -5),
      ]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 4],
    [P.shoeHi, inLimb([q(6, -8), q(10, -6.4)], 0.8)],
    [INK, (_, b) => b > y - 1.2],
  ]);
  const m = taper([...hip, 11.4], [...lerp(hip, knee, 0.6), 10.5], [...knee, 9.3], [...ank, 7.4]),
    base = far ? P.pantsSh : P.pants,
    sh = far ? P.shoeSh : P.pantsSh,
    only = [base, P.pantsHi];
  pad.shape(m, base, [
    [sh, lee(m, 5, 1.4)],
    ...(far ? [] : [[P.pantsHi, (a, b) => !m(a - 3.6, b - 1.4) && m(a - 1.7, b) && b < knee[1] + 9] as Spot]),
  ]);
  pleat(
    pad,
    sh,
    only,
    [knee[0] - 8, knee[1] + 2, 0.3],
    [knee[0] - 1, knee[1] + 4.4, 1.3],
    [knee[0] + 6, knee[1] + 2.6, 0.6],
  );
  pleat(
    pad,
    sh,
    only,
    [ank[0] - 7, ank[1] - 5, 0.4],
    [ank[0], ank[1] - 2.6, 1.2],
    [ank[0] + 6, ank[1] - 4, 0.5],
  );
}

/** Omuz → dirsek kabarık ceket kolu, iki kat sıvama, kalın ön kol. */
function arm(pad: InkPad, s: Pt, l: Limb, far: boolean, rim: boolean) {
  const [c0, c1, c2] = far ? [P.farCoat, P.farSh, P.farCoat] : [P.coat, P.coatSh, P.coatHi],
    n = Math.hypot(l.ha[0] - l.el[0], l.ha[1] - l.el[1]) || 1,
    j = at(l.el, Math.atan2(l.ha[1] - l.el[1], l.ha[0] - l.el[0])),
    up = taper([...s, 10.8], [...lerp(s, l.el, 0.5), 10.3], [...l.el, 8.8]),
    m = lerp(s, l.el, 0.58);
  pad.shape(up, c0, [
    [c1, lee(up, 4.6, 2.4)],
    [c2, (x, y) => !up(x - 3.6, y - 2.8) && up(x - 1.2, y - 0.9)],
    ...(rim ? [[P.eye, (x, y) => !up(x + 1, y - 0.3) && x > s[0] + 2] as Spot] : []),
  ]);
  const only = [c0, c2];
  pleat(pad, c1, only, [m[0] - 9, m[1] - 2, 0.3], [m[0] - 1, m[1] + 2.4, 1.4], [m[0] + 6, m[1] + 1.4, 0.5]);
  pleat(
    pad,
    c1,
    only,
    [l.el[0] - 7, l.el[1] - 6, 0.3],
    [l.el[0], l.el[1] - 3.4, 1.1],
    [l.el[0] + 5, l.el[1] - 4, 0.3],
  );
  const w = Math.min(1, n / 16),
    fore = taper([...j.p(2, 0), 7], [...j.p(n * 0.45, 0), 6.9], [...l.ha, 4.8]),
    lift = Math.cos(j.a) >= 0 ? -1 : 1;
  pad.shape(fore, P.skin, [
    [P.skinSh, lee(fore, 2.6, 2.4)],
    [P.skinHi, j.limb([n * 0.46, 4.2 * lift, 0.5], [n * 0.62, 3.6 * lift, 0.8], [n * 0.76, 2.6 * lift, 0.4])],
  ]);
  if (fine(pad) && n > 12)
    pad.spot(
      j.limb([n * 0.46, 0.8 * lift, 0.3], [n * 0.62, 1.6 * lift, 0.6], [n * 0.78, 0.8 * lift, 0.3]),
      P.skinSh,
      [P.skin],
    );
  // sıvama: iki kat bant, üst kol önde kapanır
  for (const [d, r] of [
    [5.2 * w, 8.3],
    [1.4 * w, 9.2],
  ]) {
    const b = j.soft(
      [d - 3, -r],
      [d + 1.4, -r],
      [d + 2.6, -r * 0.55],
      [d + 2.9, 0],
      [d + 2.6, r * 0.55],
      [d + 1.4, r],
      [d - 3, r],
    );
    pad.shape(b, c2, [
      [c0, lee(b, 1.2, 4)],
      [c1, lee(b, 1, 2)],
    ]);
  }
  const cap = any(inOval(...l.el, 8.4, 8.4), taper([...lerp(s, l.el, 0.5), 9.6], [...l.el, 8]));
  pad.spot((x, y) => cap(x, y) && up(x, y) && j.m((u) => u < 0.7)(x, y), c0, [
    INK,
    c0,
    c1,
    c2,
    P.skin,
    P.skinSh,
    P.skinHi,
  ]);
  pad.spot((x, y) => cap(x, y) && up(x, y) && lee(up, 4.6, 2.4)(x, y) && j.m((u) => u < 0.7)(x, y), c1, [c0]);
}

/** Yumruk: sapı ya da kenarı kavrar; `a` parmak dizisinin yönü. */
function fist(pad: InkPad, o: Pt, a: number) {
  const j = at(o, a),
    back = j.soft([-6, -5], [5.4, -5.2], [6.6, -0.4], [5.6, 3.6], [-5.6, 3.6], [-6.8, -0.4]);
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 2, 1)]]);
  for (let i = 3; i >= 0; i--) {
    const u = -4.7 + i * 3.1,
      f = j.limb([u, 0.4, 1.75], [u, 4.6, 1.65]);
    pad.shape(
      f,
      P.skin,
      [[P.skinSh, lee(f, 0.5, 1.4)], ...(i < 2 ? [[P.skinHi, j.m(inOval(u - 0.4, 0, 0.8, 1))] as Spot] : [])],
      1,
    );
  }
  const th = j.limb([-5.6, -3.4, 2.1], [-2.4, -2, 1.95], [2, -1.8, 1.6]);
  pad.shape(th, P.skin, [[P.skinSh, lee(th, 0.5, 1.4)]], fine(pad) ? 1 : 0);
}

// ---------- kepçe, tepsi
/** Dev kepçe: halkalı sap ucu, perçinli sap, çelik çanak, içinde çorba. */
function ladle(pad: InkPad, h: Pt, o: Ladle) {
  const ax = Math.cos(o.a * RAD),
    ay = Math.sin(o.a * RAD),
    B: Pt = [h[0] + ax * o.n, h[1] + ay * o.n],
    // çanak çerçevesi: u ağız boyunca, v ağızdan dışarı (eksi: çanağın içi)
    c = at(B, (o.up + 90) * RAD),
    ux = Math.cos(o.up * RAD),
    uy = Math.sin(o.up * RAD),
    tail: Pt = [h[0] - ax * 11, h[1] - ay * 11],
    neck: Pt = [B[0] - ux * 6 - ax * 3, B[1] - uy * 6 - ay * 3],
    ring = inOval(...tail, 3.5, 3.5);
  pad.shape(ring, P.steel, [[P.steelSh, lee(ring, 1.4, 1.2)]]);
  pad.spot(inOval(...tail, 1.3, 1.3), INK);
  const bar = taper([...tail, 2], [...neck, 2.4]);
  // halkanın üstünden başlar: sap ucu görünür kalsın
  const rod = taper([...lerp(tail, neck, 0.09), 2], [...neck, 2.4]);
  pad.shape(rod, P.steel, [
    [P.steelSh, lee(rod, 1.1, 1.1)],
    [P.steelHi, (x, y) => !bar(x - 1.5, y - 1.5) && bar(x - 0.3, y - 0.3)],
  ]);
  const R = 10.4,
    D = 11,
    // yerel eksende ağız yönü −v; çanak +v yarısında
    bowl = c.m((u, v) => v > -0.6 && (u / R) ** 2 + (v / D) ** 2 <= 1);
  pad.shape(bowl, P.steel, [
    [P.steelSh, lee(bowl, 3.6, 2.6)],
    [P.steelHi, (x, y) => !bowl(x - 2.6, y - 2.2) && bowl(x - 0.9, y - 0.8)],
  ]);
  if (uy > 0.5) return;
  const lip = c.m(inOval(0, 0, R + 0.6, 4.3)),
    hole = c.m(inOval(0, 0, R - 1.7, 2.8));
  pad.shape(lip, P.steelHi, [[P.steelLo, lee(lip, 1.2, 1.2)]], 1);
  pad.shape(
    hole,
    o.soup ? P.soup : P.pantsSh,
    o.soup
      ? [
          [P.soupSh, lee(hole, 1, -1.2)],
          [P.soupHi, c.limb([-5.4, 0.4, 0.5], [-1.6, 1.1, 0.6])],
          [P.herb, any(c.m(inOval(2.4, 0.2, 0.9, 0.55)), c.m(inOval(-3.4, -1, 0.7, 0.45)))],
          [P.soupHi, c.m(inOval(5.4, -0.4, 0.7, 0.5))],
        ]
      : [[P.steelSh, lee(hole, -1.6, 1.2)]],
    fine(pad) ? 1 : 0,
  );
}

const WELLS: readonly (readonly [number, number, number, number])[] = [
  [-0.84, -0.8, 0.14, 0.12],
  [0.3, -0.8, 0.84, 0.12],
  [-0.84, 0.3, -0.24, 0.82],
  [-0.08, 0.3, 0.84, 0.82],
];
const TRAY_W = 21,
  TRAY_H = 16.5;
const round = (j: Joint, u0: number, v0: number, u1: number, v1: number, r: number) =>
  j.m((u, v) => {
    const a = Math.max(0, Math.abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + r),
      b = Math.max(0, Math.abs(v - (v0 + v1) / 2) - (v1 - v0) / 2 + r);
    return a * a + b * b <= r * r;
  });
/** Tabldot tepsisi önden: kalın kıvrık kenar, dört çukur göz. */
function tray(pad: InkPad, t: Tray) {
  const j = at(t.at, t.a * RAD),
    w = TRAY_W * (t.k ?? 1),
    h = TRAY_H,
    out = round(j, -w, -h, w, h, 5),
    inn = round(j, 1.7 - w, 1.7 - h, w - 1.7, h - 1.7, 3.6);
  pad.shape(out, P.steelHi, [
    [P.steelLo, lee(out, 1.1, 1.1)],
    [P.steelSh, (x, y) => inn(x, y) && !inn(x - 0.9, y - 0.9)],
    [P.steel, (x, y) => inn(x, y) && inn(x - 0.9, y - 0.9)],
  ]);
  const glare = j.m((u, v) => {
    const g = (((u - v * 0.9) % 15) + 15) % 15;
    return g < 2.6 || (g > 3.8 && g < 4.8);
  });
  for (const [a, b, d, f] of WELLS) {
    const m = round(j, a * w, b * h, d * w, f * h, 2);
    pad.shape(
      m,
      P.steelLo,
      [
        [P.steel, (x, y) => m(x - 1.3, y - 1.3)],
        [P.coat, (x, y) => m(x - 1.3, y - 1.3) && glare(x, y)],
        [P.steelHi, (x, y) => !m(x + 0.8, y + 0.8)],
      ],
      fine(pad) ? 1 : 0,
    );
  }
  // çınlama: iki kenarın dışında titreşim çizgisi (yüz tarafında tek: dişler okunur)
  if (t.hit)
    for (const s of [-1, 1])
      for (let i = 0; i < (s < 0 ? 2 : 1); i++) {
        const u = s * (w + 3 + i * 2.6 + t.hit * 0.5),
          v = h - 7 - i * 4;
        pad.shape(j.limb([u, -v, 0.55], [u + s * 0.9, 0, 0.7], [u, v, 0.55]), P.eyeHi, [], 1);
      }
}
function grips(pad: InkPad, t: Tray) {
  const j = at(t.at, t.a * RAD),
    w = TRAY_W * (t.k ?? 1);
  for (const [u, v] of t.grip ?? []) {
    const f = j.limb(
      [u, v, 2.4],
      [
        u + (Math.abs(u) > w - 5 ? -Math.sign(u) * 5 : 0),
        v + (Math.abs(v) > TRAY_H - 3 ? -Math.sign(v) * 5 : 0),
        2.1,
      ],
    );
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.6, 1.8)],
        [P.skinHi, (x, y) => !f(x - 1.2, y - 1.4) && f(x - 0.5, y - 0.6)],
      ],
      fine(pad) ? 1 : 0,
    );
  }
}

// ---------- gövde
function torso(pad: InkPad, r: HayroRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    by = len - 14;
  pad.shape(T.limb([0, -9, 9], [0, 0, 9]), P.skinSh);
  const body = T.soft(
    [-9, -5],
    [-20.6, -1.2],
    [-26.4, 7],
    [-28, 16],
    [-34.6, by - 2],
    [-35, by + 9],
    [-23, len + 3],
    [21, len + 3],
    [29, by + 9],
    [31, by - 2],
    [27, 16],
    [25.6, 6],
    [19.6, -1.2],
    [9, -5],
  );
  pad.shape(body, P.coat, [
    [P.coatSh, T.m((u, v) => u > 15 - Math.sin((v - 4) * 0.13) * 3)],
    // göğsün göbeğe düşen gölgesi
    [P.coatSh, T.m((u, v) => v > 15.6 - Math.cos((u + 4) * 0.11) * 2.6 && v < 17.4 && u < -12)],
    [P.coatHi, T.soft([-19.6, 1.8], [-12, -0.6], [-9.6, 3.4], [-15.6, 9.6], [-22, 11.4])],
    [P.coatHi, T.soft([-30, by - 5], [-24, by - 10], [-17, by - 11], [-18.6, by - 6], [-26, by - 1])],
  ]);
  const only = [P.coat, P.coatHi],
    pl = (c: string, on: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, on);
  pl(P.coatSh, only, [-26, 15, 0.3], [-19, 18, 1.3], [-13, 17, 0.3]);
  pl(P.coatSh, only, [-31, by - 4, 0.3], [-24, by - 1.4, 1], [-19, by - 2.4, 0.3]);
  pl(P.coatLo, [P.coatSh], [26, 14, 0.3], [20, 19, 1], [15, 19.4, 0.3]);
  pl(P.coatLo, [P.coatSh], [29, by - 5, 0.3], [23, by - 1.6, 0.9], [18, by - 1.4, 0.3]);
  // kapanma çizgisi: yakadan göbeğin yanına iner
  pad.spot(T.limb([3, 4, 0.4], [9, 12, 0.4], [10.6, by - 6, 0.4], [9, by + 3, 0.4]), P.coatLo);
  pad.spot(T.limb([2, 4.6, 0.35], [8, 12.4, 0.35], [9.6, by - 6, 0.35]), P.coatHi, only);
  for (const v of [13, 21, 29])
    if (v < by + 2)
      for (const u of [-14, 4]) {
        const m = T.m(inOval(u, v, 1.9, 1.9));
        pad.shape(m, P.button, [[P.buttonHi, T.m(inOval(u - 0.6, v - 0.6, 0.7, 0.7))]], fine(pad) ? 1 : 0.5);
      }
  // dik yaka
  const cl = T.poly([-13, -7], [-6, -4], [1, 3], [-3, 8.6], [-13.4, 2.4]),
    cr = T.poly([12, -7], [7, -4], [1, 3], [5, 8.2], [14.4, 1.4]);
  pad.shape(cl, P.coatHi, [[P.coatSh, lee(cl, 0.4, 2)]]);
  pad.shape(cr, P.coat, [[P.coatSh, lee(cr, 3, 1.4)]]);

  // önlük: göbeği sarar, eteği gövdeyi geriden izler
  const [hl, hr] = r.hem,
    H = (u: number, v: number): Pt => {
      const p = T.p(u, v),
        k = (u + 32) / 64;
      return [p[0] + hl[0] * (1 - k) + hr[0] * k, p[1] + hl[1] * (1 - k) + hr[1] * k];
    },
    ap = inPoly(
      smooth([
        T.p(-35.6, by - 1),
        T.p(-21, by + 4),
        T.p(-3, by + 6),
        T.p(14, by + 4),
        T.p(31.4, by - 1),
        T.p(32.4, by + 7),
        H(31.4, len + 8),
        H(27, len + 17),
        H(9, len + 21),
        H(-10, len + 21),
        H(-30, len + 17),
        H(-35, len + 8),
        T.p(-36.8, by + 7),
      ]),
    );
  pad.shape(ap, P.apron, [
    [P.apronSh, lee(ap, 13, 1)],
    [P.apronSh, lee(ap, 2, 3.4)],
    [P.apronHi, T.soft([-32, by + 8], [-27, by + 6.4], [-25, by + 9], [-28, len + 4], [-32, len + 5])],
  ]);
  const aon = [P.apron, P.apronHi];
  // kuşak, dikiş, etek kıvrımları
  const band = (v: number, q: number): Mask =>
    taper(
      ...([
        [-35.4, 0],
        [-20, 5],
        [-3, 7],
        [14, 5],
        [31, 0],
      ].map(([u, d]) => [...T.p(u, by + d + v), q]) as Node[]),
    );
  pad.spot((x, y) => ap(x, y) && band(1.2, 0.5)(x, y) && T.m((u) => u < 2)(x, y), P.apronHi, aon);
  pad.spot((x, y) => ap(x, y) && band(4.6, 0.45)(x, y), P.apronLo, [P.apron, P.apronSh, P.apronHi]);
  const fold = (a: Pt, b: Pt, q = 1) =>
    pad.spot(taper([...a, 0.3], [...lerp(a, b, 0.6), q], [...b, q * 1.5]), P.apronSh, aon);
  fold(H(-24, len + 3), H(-22, len + 19));
  fold(H(-8, len + 9), H(-9, len + 22), 0.8);
  pad.spot(taper([...H(20, len + 1), 0.3], [...H(19, len + 18), 1.1]), P.apronLo, [P.apronSh]);
  // cep
  const pk = (d: number) =>
    inPoly([
      T.p(-22 + d, by + 15 + d),
      T.p(-22 + d, len + 11 - d),
      T.p(-6 - d, len + 13 - d),
      T.p(-6 - d, by + 17 + d),
    ]);
  pad.spot((x, y) => pk(0)(x, y) && !pk(0.7)(x, y), P.apronLo, [P.apron, P.apronSh, P.apronHi]);
  pad.spot(T.limb([-21, by + 16.6, 0.4], [-7.4, by + 18.4, 0.4]), P.apronHi, aon);
  // çorba lekesi
  const [sx, sy] = [12.6, by + 18];
  const stain = any(
    T.m(inOval(sx, sy, 3.8, 2.6)),
    T.m(inOval(sx - 2.6, sy - 0.6, 1.8, 1.5)),
    T.limb([sx + 0.4, sy, 1.3], [sx, sy + 4.2, 0.8]),
    T.m(inOval(sx + 6.2, sy - 3.4, 1.2, 1.1)),
    T.m(inOval(sx - 5.2, sy + 3, 0.8, 0.8)),
  );
  pad.spot(stain, P.soupSh, [P.apron, P.apronSh, P.apronHi, P.apronLo]);
  pad.spot((x, y) => stain(x + 0.6, y + 0.6) && stain(x, y) && stain(x - 0.4, y - 0.4), P.soup, [P.soupSh]);
  pad.spot(T.m(inOval(sx - 1.6, sy - 0.9, 0.9, 0.6)), P.soupHi, [P.soup]);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  v: P.lid,
  Y: P.eye,
  H: P.eyeHi,
  O: P.eyeLo,
  E: INK,
  g: '#ffffff',
};
/** yakın ve uzak göz (şapka gölgesinde yanan sarı); bakış sola. `glare`: üst kapak burna doğru iner */
const EYE: Record<Eyes, [string[], string[]]> = {
  glare: [
    [
      '.................lllll',
      '............llllllHHHl',
      '.......lllllHHHHHHHHHl',
      '..lllllHHHHHHHYYYYYYYl',
      'lllHHHHHEEEEEYYYYYYYYl',
      'lHHHHHHEEggEEYYYYYYYYl',
      'lYYYYYYEEgEEEYYYYYYYl.',
      'lYYYYYYEEEEEEYYYYYYYl.',
      '.lYYYYYEEEEEEYYYYYYl..',
      '.lOOOOOEEEEEOOOOOOOl..',
      '..lOOOOOEEEOOOOOOOl...',
      '...llOOOOOOOOOOOll....',
      '.....lllllllllll......',
    ],
    [
      'lll........',
      'lHHlll.....',
      'lHHHHHlll..',
      'lHEEEEHHHll',
      'lYEggEEYYYl',
      'lYEgEEEYYYl',
      'lYEEEEEYYYl',
      '.lEEEEEYYl.',
      '.lOEEEOOOl.',
      '..lOOOOOl..',
      '...lllll...',
    ],
  ],
  wide: [
    [
      '......llllllllll......',
      '...lllHHHHHHHHHHlll...',
      '..lHHHHHHHHHHHHHHHHl..',
      '.lHHHHHHHHHHHHHHHHHHl.',
      '.lYYYYYYYYYYYYYYYYYYl.',
      'lYYYYYYEEEEYYYYYYYYYYl',
      'lYYYYYEEggEEYYYYYYYYYl',
      'lYYYYYEEgEEEYYYYYYYYYl',
      'lYYYYYEEEEEEYYYYYYYYYl',
      'lYYYYYYEEEEYYYYYYYYYYl',
      '.lYYYYYYYYYYYYYYYYYYl.',
      '.lOOOOOOOOOOOOOOOOOOl.',
      '..lOOOOOOOOOOOOOOOOl..',
      '...lllOOOOOOOOOOlll...',
      '......llllllllll......',
    ],
    [
      '...lllll...',
      '.llHHHHHll.',
      '.lHHHHHHHl.',
      'lHHHHHHHHHl',
      'lYYYYYYYYYl',
      'lYEEEEYYYYl',
      'lEEggEEYYYl',
      'lEEgEEEYYYl',
      'lEEEEEEYYYl',
      'lYEEEEYYYYl',
      'lYYYYYYYYYl',
      '.lOOOOOOOl.',
      '.lOOOOOOOl.',
      '..llOOOll..',
      '....lll....',
    ],
  ],
  lazy: [
    [
      '....vvvvvvvvvvvvvv....',
      '..vvvvvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvvvvv',
      'llllllllllllllllllllll',
      'lOOOOOEEEEEEOOOOOOOOOl',
      'lYYYYYEEggEEYYYYYYYYYl',
      'lYYYYYEEgEEEYYYYYYYYYl',
      '.lYYYYEEEEEEYYYYYYYYl.',
      '..lYYYYEEEEYYYYYYYYl..',
      '...lllOOOOOOOOOOlll...',
      '......llllllllll......',
    ],
    [
      '..vvvvvvv..',
      '.vvvvvvvvv.',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'lllllllllll',
      'lEEEEEEOOOl',
      'lEEggEEYYYl',
      'lEEgEEEYYYl',
      '.lEEEEEYYl.',
      '.lYEEEYYYl.',
      '..lllOlll..',
      '....lll....',
    ],
  ],
  blink: [
    [
      '....vvvvvvvvvvvvvv....',
      '..vvvvvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvvvvv',
      'vvvvvvvvvvvvvvvvvvvvvv',
      'vvvvvvvvvvvvvvvvvvvvvv',
      'lvvvvvvvvvvvvvvvvvvvvl',
      'lllvvvvvvvvvvvvvvvvlll',
      '.OlllllvvvvvvvvlllllO.',
      '...OOllllllllllllOO...',
      '......OOOOOOOOOO......',
    ],
    [
      '..vvvvvvv..',
      '.vvvvvvvvv.',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'lvvvvvvvvvl',
      'lllvvvvvlll',
      '.Olllllll..',
      '...OOOOO...',
    ],
  ],
};
/** büst boyu (1 px): göz haritaları elle */
const EYE_S: Record<Eyes, [string[], string[]]> = {
  glare: [
    ['.......llll', '...llllHHHl', 'lllHHHYYYYl', 'lYYEEEYYYYl', '.lYEEEYYYl.', '.lOEEEOOOl.', '..lllllll..'],
    ['llll..', 'lHHHl.', 'lEEHHl', 'lEEYYl', 'lOOOOl', '.llll.'],
  ],
  wide: [
    ['..lllllll..', '.lHHHHHHHl.', 'lHHHHHHHHHl', 'lYYEEYYYYYl', 'lYYEEYYYYYl', '.lOOOOOOOl.', '..lllllll..'],
    ['.llll.', 'lHHHHl', 'lHHHHl', 'lEEYYl', 'lEEYYl', '.lOOl.', '..ll..'],
  ],
  lazy: [
    ['.vvvvvvvvv.', 'vvvvvvvvvvv', 'lllllllllll', 'lYYEEEYYYYl', '.lYEEEYYYl.', '..lllllll..'],
    ['.vvvv.', 'vvvvvv', 'llllll', 'lEEYYl', '.EEYl.', '..ll..'],
  ],
  blink: [
    ['.vvvvvvvvv.', 'vvvvvvvvvvv', 'vvvvvvvvvvv', 'lvvvvvvvvvl', '.lllllllll.', '...OOOOO...'],
    ['.vvvv.', 'vvvvvv', 'vvvvvv', 'lvvvvl', '.llll.', '..OO..'],
  ],
};

function mouthOf(pad: InkPad, h: Joint, m: Mouth) {
  const lines = (us: number[], lo: number, hi: number): Spot[] =>
    us.map((q) => [P.coatSh, h.m((u, v) => Math.abs(u - q) < 0.3 && v > lo && v < hi)]);
  if (m === 'shout' || m === 'open') {
    const big = m === 'shout',
      w = big ? 10 : 7.4,
      y0 = 12,
      y1 = big ? 26 : 20.4,
      g = h.soft(
        [-8 - w, y0 + 1],
        [-8, y0 - 1],
        [-8 + w, y0],
        [-8 + w * 0.96, y0 + (y1 - y0) * 0.6],
        [-8 + w * 0.45, y1],
        [-8 - w * 0.5, y1],
        [-8 - w * 0.96, y0 + (y1 - y0) * 0.6],
      ),
      t = y0 + (big ? 5.8 : 4.2);
    pad.shape(g, P.mouth, [
      [P.tongue, h.m(inOval(-8.2, y1 + 0.6, big ? 6.4 : 4.4, big ? 5 : 2.8))],
      ['#ffffff', h.m((_, v) => v < t)],
      ...(big ? lines([-12.6, -8.4, -4.2], 0, t) : []),
    ]);
    if (big && fine(pad))
      pad.spot(h.limb([-8.2, y1 - 3.2, 0.35], [-8.2, y1 - 0.8, 0.35]), P.teaSh, [P.tongue]);
    return;
  }
  if (m === 'grit') {
    const g = h.soft(
      [-16.6, 13],
      [-8, 12.6],
      [1.6, 13],
      [2, 16],
      [0.4, 19.6],
      [-7, 20.8],
      [-15, 19.8],
      [-17, 16.4],
    );
    pad.shape(g, '#ffffff', [
      [P.coatSh, h.m((_, v) => v > 18.6)],
      ...lines([-13.4, -9.8, -6.2, -2.6], 0, 40),
      [P.coatSh, h.m((_, v) => Math.abs(v - 16.8) < 0.3)],
    ]);
    return;
  }
  // bıyık altından yarım gülüş: yakın köşe kalkar
  const g = h.soft([-13, 14], [-5, 14.4], [2.4, 12.6], [5, 10.6], [3.6, 15.6], [-3, 18.4], [-11, 17.4]);
  pad.shape(g, P.mouth, [
    ['#ffffff', h.m((u, v) => v < 16.2 - Math.max(0, u + 4) * 0.12)],
    ...(fine(pad) ? lines([-9, -5, -1], 0, 16) : []),
  ]);
  pad.spot(h.limb([5.8, 8.8, 0.4], [7, 10.6, 0.5], [6.6, 12.4, 0.3]), P.skinSh, [P.skin]);
}

function headOf(pad: InkPad, r: HayroRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    lw1 = big ? 1 : 0,
    jaw = r.mouth === 'shout' ? 5 : r.mouth === 'open' ? 2.5 : 0;
  // ense katı
  const nape = h.m(inOval(10, 13, 8.8, 7.8));
  pad.shape(nape, P.skinSh, [[P.skin, h.m(inOval(8.6, 11.4, 6, 4.4))]]);
  const skull = any(inOval(0, -1, 16.4, 16.4), inOval(-1.5, 9.5 + jaw * 0.5, 17.4, 12.4 + jaw * 0.5));
  const brim = (u: number, v: number) => v < 2.8 + u * 0.06;
  pad.shape(h.m(skull), P.skin, [
    [P.skinSh, h.m((u, v) => lee(skull, 5.4, 0)(u, v) && u > 2 && v < 10)],
    [P.skinSh, h.m((u, v) => v >= 10 && lee(skull, 5 + (v - 10) * 0.12, 2.6)(u, v))],
    // gıdı kıvrımı
    [
      P.skinSh,
      h.limb([-11, 18 + jaw, 0.4], [-5, 20.2 + jaw, 0.8], [4, 19.6 + jaw, 0.8], [9, 16.6 + jaw, 0.4]),
    ],
    [P.skinHi, h.soft([5, 6.6], [8.6, 5.6], [9.4, 8.4], [6.4, 10.4])],
    // şapka gölgesi: gözlerin altına kadar
    [P.shade, h.m(brim)],
    [P.shadeSh, h.m((u, v) => brim(u, v) && (v < -5.6 || u > 4.6))],
  ]);
  // ense saçı + favori
  pad.spot(
    h.m(
      (u, v) =>
        skull(u, v) &&
        v < 11 &&
        (u > 7.6 + Math.max(0, v - 4) * 0.7 || (u > 5 && v < 5 - Math.max(0, 6.6 - u) * 1.6)),
    ),
    P.hair,
    [P.skin, P.skinSh, P.skinHi, P.shade, P.shadeSh],
  );
  if (big)
    for (const v of [-5, -1.4, 7.6])
      pad.spot(h.limb([12.4, v, 0.3], [14.6, v + 1.6, 0.4]), P.hairHi, [P.hair]);
  // sağ kenarda sarı ışık
  pad.spot(
    h.m((u, v) => skull(u, v) && !skull(u + 1, v) && u > 9 && v > -8 && v < 9),
    P.eye,
    [P.hair, P.skinSh],
  );
  const ear = h.m(inOval(10.4, 4, 4.4, 5.8));
  pad.shape(ear, P.skin, [
    [P.skinSh, lee(ear, 1.6, 1.4)],
    [P.nose, h.limb([11.4, 0.8, 0.4], [9.2, 2.8, 0.45], [9.6, 5.4, 0.4], [10.8, 7, 0.4])],
  ]);

  // ---- gözler: gölgede yanan sarı
  const eye = (u0: number, u1: number, v0: number, v1: number, i: 0 | 1) => {
    const e = (big ? EYE : EYE_S)[r.eyes][i];
    pad.spot(h.m(inOval((u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2 + 2, (v1 - v0) / 2 + 2.4)), P.shadeSh, [
      P.shade,
      P.skin,
      P.skinSh,
    ]);
    stamp(
      pad,
      h,
      (u0 + u1 - e[0].length / pad.k) / 2,
      (v0 + v1 - e.length / pad.k) / 2 + (r.eyes === 'blink' ? 0.6 : 0),
      e,
      FK,
    );
  };
  eye(-7.4, 3.6, -5, 1.8, 0);
  eye(-16.2, -10.8, -4.8, 1.8, 1);

  mouthOf(pad, h, r.mouth);

  // ---- bıyık: ortadan iki yana sarkan kalın tutamlar
  const k = r.whisk,
    far = h.limb([-14, 8.6, 3.2], [-19, 11 - k * 0.5, 3], [-21.4, 15 - k, 1.9], [-21.6, 18.8 - k * 1.5, 0.7]),
    near = h.limb(
      [-12, 8.4, 3.6],
      [-6, 9, 4.8],
      [0.6, 11.6 - k * 0.3, 4.3],
      [4.8, 16 - k, 2.9],
      [6, 21.4 - k * 1.7, 0.8],
    );
  pad.shape(far, P.hair, [
    [P.hairSh, lee(far, 1.6, 0.6)],
    [P.hairHi, h.limb([-16.6, 8.2, 0.4], [-19.6, 10.4 - k * 0.5, 0.6], [-21.8, 14 - k, 0.35])],
  ]);
  pad.shape(near, P.hair, [
    [P.hairSh, lee(near, 1.4, 1.9)],
    [P.hairHi, h.limb([-9, 6, 0.4], [-4, 5.8, 0.65], [1, 8.2 - k * 0.2, 0.6], [4, 11.6 - k * 0.6, 0.35])],
  ]);
  if (big)
    for (const [u, v, a, b] of [
      [-8, 9, -4.6, 12],
      [-4, 9, -0.4, 12.8 - k * 0.3],
      [0.6, 10.6 - k * 0.3, 3, 15.6 - k],
    ])
      pad.spot(h.limb([u, v, 0.35], [a, b, 0.35]), P.hairHi, [P.hair]);

  // ---- iri burun
  const nose = any(
    // büstte bir piksel aşağıda: uzak göz açık kalır
    big ? h.limb([-9.4, -1, 1.9], [-12.4, 3.4, 4.3]) : h.limb([-9.2, 0.4, 1.6], [-12.4, 4.4, 3.9]),
    h.m(inOval(-8.4, 5, 2.7, 2.4)),
  );
  pad.shape(
    nose,
    P.skin,
    [
      [P.skinSh, lee(nose, 1.9, 1.2)],
      [P.skinHi, h.m(inOval(-13.8, 2.2, 1.6, 1.5))],
      ['#ffffff', h.m(inOval(-14.2, 1.8, 0.6, 0.6))],
    ],
    lw1,
  );
  if (big) {
    pad.spot(h.limb([-15, 6.8, 0.4], [-13.4, 7.1, 0.4]), P.nose, [P.skin, P.skinSh]);
    pad.spot(h.limb([-10.6, 6.6, 0.4], [-9.4, 6.6, 0.4]), P.nose, [P.skin, P.skinSh]);
  }

  // ---- kaş: kalın V
  const b = r.brow;
  for (const m of [
    h.poly(
      big ? [-17.4, -9.4 - b * 0.7] : [-15.4, -9 - b * 0.6],
      [-11, -8 + b * 1.4],
      [-10.6, -4.8 + b * 1.5],
      big ? [-17, -6.6 - b * 0.6] : [-15.2, -6.6 - b * 0.5],
    ),
    h.poly(
      [-9, -7.6 + b * 1.7],
      [-3, -9.6 + b * 0.5],
      [5.4, -10.4 - b * 0.8],
      [6.4, -7.2 - b * 0.8],
      [-2.6, -6 + b * 0.6],
      [-8.8, -4 + b * 1.8],
    ),
  ])
    pad.shape(m, P.hairSh, [[P.hairHi, (x, y) => !m(x, y - 1) && m(x, y)]], lw1);

  // ---- şapka: kabarık pileli tepe (gecikir) + dik bant
  const [sx, sy] = r.hat,
    q = (u: number, v: number): Pt => {
      const p = h.p(u, v);
      return [p[0] + sx, p[1] + sy];
    },
    ball = (u: number, v: number, a: number, c: number): Mask => {
      const o = q(u, v);
      return inOval(o[0], o[1], a, c);
    },
    crown = any(
      ball(13, -26, 8.6, 7.6),
      ball(-13, -26, 8.6, 7.6),
      ball(-4.6, -29, 9.4, 7.4),
      ball(6, -28.6, 9.2, 7.4),
      inPoly([q(-19, -26), q(19.4, -26), h.p(17, -14), h.p(0, -12), h.p(-17, -14)]),
    );
  pad.shape(crown, P.coat, [
    [P.coatSh, lee(crown, 6, 1)],
    [P.coatHi, any(ball(-14.6, -28, 5, 4), ball(-6, -32, 5.4, 3), ball(4.4, -32.4, 4.4, 2.4))],
    ...(big ? [[P.eye, (x, y) => !crown(x + 1, y - 0.2) && x > r.head[0] + 6] as Spot] : []),
  ]);
  const hon = [P.coat, P.coatHi];
  for (const [u, w, e] of [
    [-12.6, -14.6, -24],
    [-7.4, -8.6, -26],
    [-1.6, -1.8, -27],
    [4.6, 5.4, -26],
  ])
    pad.spot(
      taper([...h.p(u, -14.6), 1], [...lerp(h.p(u, -15), q(w, e), 0.5), 0.75], [...q(w, e), 0.3]),
      P.coatSh,
      hon,
    );
  pad.spot(taper([...h.p(10.4, -14.6), 0.7], [...q(12.4, -25), 0.35]), P.coatLo, [P.coatSh]);
  // topların arası: kısa mürekkep yay
  if (big)
    for (const [a, c] of [
      [
        [-9.6, -33],
        [-7.2, -28.6],
      ],
      [
        [0.4, -35],
        [1.2, -30.6],
      ],
      [
        [11.4, -31.6],
        [9.4, -28],
      ],
    ] as [Pt, Pt][])
      pad.spot(taper([...q(...a), 0.6], [...q(...c), 0.3]), a[0] > 6 ? P.coatLo : P.coatSh);
  const band = h.soft(
    [-17.6, -18],
    [-9, -16.8],
    [0, -16.4],
    [9, -16.8],
    [17.6, -18],
    [17.8, -11],
    [9, -8.6],
    [0, -7.8],
    [-9, -8.6],
    [-17.8, -11],
  );
  pad.shape(band, P.coat, [
    [P.coatHi, h.m((u) => u < -6)],
    [P.coatSh, h.m((u) => u > 8)],
    [P.coatSh, lee(band, 0, 1.4)],
    ...(big ? [[P.eye, (x, y) => !band(x + 1, y) && x > r.head[0] + 6] as Spot] : []),
  ]);
}

// ---------- buhar, iz, halka
type Puff = [number, number, number];
/** Buhar bulutu: topların önde olanına göre iki sert ton, mürekkep kontur; yer çizgisinde düz kesilir, kenara değmez. */
function cloud(pad: InkPad, puffs: Puff[], base: string, sh: string, floor = 142.6) {
  const p = puffs.map(([x, y, r]): Puff => [Math.max(r + 3.4, Math.min(HAYRO_ENT_W - 4.4 - r, x)), y, r]),
    tone = (x: number, y: number) => {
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
      return z ? n : null;
    };
  pad.shape((x, y) => y < floor && tone(x, y) !== null, base, [[sh, (x, y) => (tone(x, y) ?? 1) < 0.2]]);
}
/** Kepçe pervanesi: çanağın çizdiği tam tur, çanağa doğru kalınlaşan kuyruk. `a1`: çanağın açısı (derece). */
function propeller(pad: InkPad, cx: number, cy: number, ro: number, a1: number) {
  const e = (x: number, y: number) => {
    const a = (((a1 - Math.atan2(y - cy, x - cx) / RAD) % 360) + 360) % 360,
      w = 18 * (1 - a / 320);
    return w <= 0.6 ? -1 : (ro - Math.hypot(x - cx, y - cy)) / w;
  };
  pad.shape((x, y) => e(x, y) >= 0 && e(x, y) <= 1, P.steelLo, [
    [P.coat, (x, y) => e(x, y) < 0.66],
    ['#ffffff', (x, y) => e(x, y) < 0.3],
  ]);
}
/**
 * Ses halkaları: tepsiden açılan kırık çemberler. Tuvale sığmayan parça baştan çizilmez (uçları yuvarlak biter), PC'de
 * kenarda kesik görünmez.
 */
function rings(pad: InkPad, cx: number, cy: number, r: number[]) {
  r.forEach((R, i) => {
    const hw = 1.15 - i * 0.25,
      M = hw + 4;
    for (let s = 0; s < 6; s++) {
      const n: Node[] = [];
      for (let a = 5; a <= 55; a += 2.5) {
        const q = (s * 60 + a - i * 24) * RAD,
          x = cx + R * Math.cos(q),
          y = cy + R * Math.sin(q);
        if (x > M && y > M && x < HAYRO_ENT_W - M)
          n.push([x, y, hw * Math.min(1, 0.4 + Math.min(a - 5, 55 - a) / 16)]);
        else if (n.length) break;
      }
      if (n.length > 5) pad.shape(taper(...n), i ? P.ringSh : P.ring, [], 1);
    }
  });
}
/** Darbe yıldızı: dışı sarı, içi beyaz, sivri uçlu. */
function bang(pad: InkPad, [x, y, r]: [number, number, number]) {
  const star = (k: number) =>
    inPoly(
      Array.from({ length: 18 }, (_, i): Pt => {
        const a = (i / 18) * Math.PI * 2 + 0.2,
          q = (i % 2 ? 0.52 : i % 4 ? 0.82 : 1) * r * k;
        return [x + Math.cos(a) * q, y + Math.sin(a) * q];
      }),
    );
  pad.shape(star(1), P.eye, [
    [P.eyeHi, star(0.8)],
    ['#ffffff', star(0.6)],
  ]);
}
function drops(pad: InkPad, s: Puff[]) {
  for (const [x, y, r] of s) {
    const m = inOval(x, y, r, r);
    pad.shape(m, P.soup, [
      [P.soupSh, lee(m, r * 0.5, r * 0.5)],
      [P.soupHi, inOval(x - r * 0.35, y - r * 0.35, r * 0.34, r * 0.34)],
    ]);
  }
}

// ---------- figür
export function drawHayro(r: HayroRig, S: 1 | 2 = 2, w = HAYRO_ENT_W, h = HAYRO_ENT_H): InkPad {
  const pad = bossPad(w, h, S),
    T = at(r.chest, r.tilt),
    sL = T.p(-20.6, 8),
    sR = T.p(20, 8),
    right = (far: boolean) => {
      arm(pad, sR, r.R, far, true);
      if (r.ladle && !r.ladle.back) ladle(pad, r.R.ha, r.ladle);
      if (r.ladle && r.R.hand === 'fist') fist(pad, r.R.ha, (r.ladle.a + 90) * RAD);
    };
  r.under?.(pad);
  if (r.ladle?.back) ladle(pad, r.R.ha, r.ladle);
  if (r.R.back) right(true);
  if (r.L.back) arm(pad, sL, r.L, true, false);
  leg(pad, [r.hip[0] + 12, r.hip[1] + 4], r.legR[0], r.legR[1], 1, true);
  leg(pad, [r.hip[0] - 12, r.hip[1] + 4], r.legL[0], r.legL[1], -1);
  torso(pad, r);
  headOf(pad, r);
  if (!r.L.back) arm(pad, sL, r.L, false, false);
  if (r.L.hand === 'fist') fist(pad, r.L.ha, 0);
  if (r.tray) {
    tray(pad, r.tray);
    grips(pad, r.tray);
  }
  if (r.bang) bang(pad, r.bang);
  if (!r.R.back) right(false);
  r.over?.(pad);
  return pad;
}

// ---------- pozlar (iskelet `hayro-entrance.ts` ile aynı)
/** buhardan bakış: yüzün altı tepside; `f` 1'de tepsi iner, dişler görünür, buhar açılır */
const prep = (f: number): HayroRig => ({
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
      [-20, -5],
      [-20, 0.4],
      [-20, 5.8],
    ],
  },
  under: (pad) =>
    cloud(
      pad,
      f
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
      P.mist,
      P.mistSh,
    ),
  over: (pad) =>
    cloud(
      pad,
      f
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
      P.steam,
      P.steamSh,
    ),
});
const spin = (f: number): HayroRig => ({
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
      [-18, -5],
      [-18, 0.4],
      [-18, 5.8],
    ],
  },
  under: (pad) => propeller(pad, 102, 62 - f, 36, f ? 112 : -62),
  over: (pad) =>
    cloud(
      pad,
      f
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
      P.steam,
      P.steamSh,
    ),
});
const SWING: HayroRig[] = [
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
        [-17, -4],
        [-17, 1.4],
        [-17, 6.8],
      ],
    },
  },
  // savuruş: kepçe alttan dolanır, çorba izi önden geçer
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
        [-16, 6.4],
        [-16, 11.6],
      ],
    },
    over(pad) {
      slash(pad, [80, 76], 58, 24, -66, 122, 1.02, [P.soup, '#ffffff', P.steelLo]);
      drops(pad, [
        [28, 118, 2.4],
        [44, 126, 1.8],
      ]);
    },
  },
];
/** gong: kepçe tepsiye oturur; `f` 0..5 halkaların açılışı, yıldızın sönüşü, azalan titreme */
const hit = (f: number): HayroRig => ({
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
      [-15, 2.6],
      [-15, 8],
      [-10, 16],
    ],
  },
  under: (pad) => rings(pad, 43, 63, [30 + f * 5, 39 + f * 6]),
  over(pad) {
    cloud(
      pad,
      [
        [12 - f * 2, 140, 7 - f * 0.6],
        [22 - f * 2, 143, 5 - f * 0.6],
        [132 + f * 2, 140, 7 - f * 0.6],
        [122 + f * 2, 143, 5 - f * 0.6],
      ],
      P.steam,
      P.steamSh,
    );
    // çorba damlaları: sıçrar, düşer
    drops(
      pad,
      (
        [
          [62, 78, 3.2, 0.6, -3],
          [56, 96, 2.4, -1.6, 3],
          [70, 103, 2, -1.2, 3],
        ] as const
      ).map(([x, y, r, vx, vy]): Puff => [x + vx * f, y + vy * f + f * f * 0.9, r - f * 0.22]),
    );
  },
});
/** Çorbanın buharı: iki kıvrımlı tüy, `f` ile yükselir. */
const steam = (pad: InkPad, f: number) => {
  for (const [o, ph, l] of [
    [-4, 0, 13],
    [3, 2.2, 10],
  ])
    pad.shape(
      taper(
        ...Array.from({ length: 9 }, (_, i): Node => {
          const d = (i / 8) * l;
          return [90 + o + 1.8 * Math.sin((d + f * 1.6) * 0.62 + ph), 25 - d, 1.5 - (i / 8) * 1.1];
        }),
      ),
      '#ffffff',
      [[P.steamSh, (_, y) => y < 25 - l * 0.62]],
      1,
    );
};
/** VS: kepçe yüzün sağında dik, çorbası tüter */
const vs = (mouth: Mouth, eyes: Eyes, f: number, brow = eyes === 'wide' ? -0.4 : 0.9): HayroRig => ({
  hip: [68, 110],
  chest: [68, 69],
  tilt: 0.02,
  head: [66, 49],
  nod: mouth === 'open' ? -0.05 : 0,
  hat: [[0, 1, 0, 0][f], 4],
  eyes,
  mouth,
  brow,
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
  under: (pad) => steam(pad, f),
});
const RIGS: Record<string, () => HayroRig> = {
  prep0: () => prep(0),
  prep1: () => prep(1),
  spin0: () => spin(0),
  spin1: () => spin(1),
  swing0: () => SWING[0],
  swing1: () => SWING[1],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  hit3: () => hit(3),
  hit4: () => hit(4),
  hit5: () => hit(5),
  vs0: () => vs('open', 'wide', 0),
  vs1: () => vs('grit', 'glare', 1),
  vs2: () => vs('smug', 'lazy', 2),
  vs3: () => vs('smug', 'blink', 3),
};
/** `HAYRO_ENTRANCE.frames` ile aynı 16 anahtar, 288×292. */
export const HAYRO_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawHayro(r()), 2)]),
);

/** Havalanan tabak + çay bardağı: tabak yalpalar, bardak üstünde takla atar, çay sıçrar (26×30 birim, 52×60 px). */
const dish = (i: number) => (): InkFrame => {
  const pad = bossPad(26, 30, 2),
    ph = (i / 6) * Math.PI * 2,
    t = at([12.4, 22], Math.sin(ph) * 0.42),
    ry = 3.4 + Math.cos(ph) * 1.4,
    g = at([12.4 + Math.sin(ph) * 1.6, 11.4 - Math.cos(ph)], Math.sin(ph + 0.8) * 0.5),
    plate = t.m(inOval(0, 0, 10, ry)),
    pit = t.m(inOval(0, 0, 6.4, ry * 0.55));
  pad.shape(plate, P.dish, [
    [P.dishSh, lee(plate, 1.4, 1.2)],
    [P.dishSh, pit],
    [P.steelHi, (x, y) => pit(x, y) && pit(x - 0.6, y - 0.6)],
  ]);
  const glass = g.poly([-4.4, -6.4], [4.4, -6.4], [3.4, 6], [-3.4, 6]);
  pad.shape(glass, P.tea, [
    [P.teaSh, lee(glass, 2, 0.8)],
    [P.dish, g.m((_, v) => v < -3)],
    [P.dishSh, g.m((u, v) => v < -3 && u > 1.6)],
    [P.teaHi, g.limb([-2.4, -1.6, 0.6], [-2, 3.8, 0.5])],
  ]);
  const d = inOval(...g.p(-6.2 + (i % 3) * 0.4, -5.4 + (i % 2) * 1.4), 1.4, 1.4);
  pad.shape(d, P.tea, [[P.teaHi, (x, y) => !d(x - 0.9, y - 0.9)]], 1);
  return finish(pad, 2);
};
export const HAYRO_INK_PROP: (() => InkFrame)[] = Array.from({ length: 6 }, (_, i) => dish(i));
/** Motorun `ENTRANCES.kuyruk` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan nesne de ince pikselle. */
export const HAYRO_INK_ENTRANCE = {
  ...inkEntrance(HAYRO_ENTRANCE, HAYRO_INK_FIGURE),
  // kareler iki katı boyda: motor ölçeği `prop.px`'e böler
  prop: { frames: HAYRO_INK_PROP as unknown as (() => Cel)[], n: 9, px: 2 },
};
/** Ek: öfkeli VS duruşu; bugünkü sette karşılığı yok. */
export const HAYRO_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawHayro(vs('shout', 'glare', 0, 1.5)), 2),
  mad1: () => finish(drawHayro(vs('grit', 'wide', 1, 1.5)), 2),
};
export const HAYRO_INK_FOOT = HAYRO_ENT_FOOT * 2;
