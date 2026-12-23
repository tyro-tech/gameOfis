import {
  at,
  bossPad,
  fillQuad,
  finish,
  inkEntrance,
  INK,
  lerp,
  reach,
  ribbon,
  slash,
  stamp,
  taper,
  type Joint,
  type Node,
  type Quad,
} from './boss-ink-kit';
import type { Pt } from './cel';
import { CEO_ENTRANCE } from './ceo-entrance';
import { any, inLimb, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * CEO, ince piksel (sahadaki vitrin CEO; Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri").
 * Aynı kişi, aynı hareket: iskelet ve kare sırası `ceo-entrance.ts` ile birebir, tuval iki katı (240×280; ayak 268).
 * Kimlik: geriye taranmış gümüş saç, siyah camda kırmızı göz, diş dolu gülüş, siyah takım + kırmızı astar, altın kravat,
 * rozeti hiç inmeyen telefon. Özgün yüz, gerçek kişiye benzemez. Sağ kenar ışığı boss'un kırmızısı. `S` 1: büst.
 */
export const CEO_INK_PAL = {
  skin: '#e39a73',
  skinSh: '#ad5f4a',
  skinHi: '#ffd0a0',
  line: '#7c3a34',
  hair: '#b9bfce',
  hairSh: '#7a8198',
  hairHi: '#eef0f6',
  suit: '#323644',
  suitSh: '#1f212b',
  suitHi: '#616880',
  farSh: '#1a1c24',
  lap: '#484e62',
  lapSh: '#2a2d3a',
  lapHi: '#8b93aa',
  lining: '#b52a42',
  liningSh: '#701429',
  liningHi: '#ec6470',
  shirt: '#f1f2f6',
  shirtSh: '#b3bbd0',
  tie: '#eeb92c',
  tieSh: '#a4680f',
  tieHi: '#ffe98a',
  shoe: '#2a2c3a',
  shoeHi: '#a4acc4',
  metal: '#d3d8e3',
  metalSh: '#7f869c',
  lens: '#0c0e17',
  gloss: '#8f98b4',
  shell: '#2b3247',
  shellHi: '#98a4bf',
  sky: '#cfe6f8',
  skySh: '#86aecb',
  ink2: '#4a6282',
  glow: '#ff2d3d',
  glowHi: '#ffa49e',
  glowSh: '#8a1730',
  badge: '#ea4257',
  badgeHi: '#ff9a96',
  mouth: '#4a0d18',
  tongue: '#d8606a',
  white: '#ffffff',
  rim: '#ff5d73',
} as const;
const P = CEO_INK_PAL;
const W = 120,
  H = 140;
/** Ölçüler (birim). Baş boyu tepe–çene 36; kollar her karede aynı; dört parmak birden 0,33 baş. */
export const CEO_INK_BONES = { head: 36, upper: 21, fore: 19.5, palm: 10.4, shoulder: 20 };

type Eyes = 'cool' | 'glare' | 'over' | 'off';
type Mouth = 'smirk' | 'grin' | 'talk' | 'laugh';
type Hand = 'fist' | 'open' | 'pinch' | 'hold' | 'none';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
  /** `pinch`: parmak uçlarının değdiği nokta */
  to?: Pt;
  back?: boolean;
  /** ön kol izleyiciye dönük: dirsek verildiği yerde kalır */
  keep?: boolean;
}
interface Phone {
  at: Pt;
  a: number;
  w: number;
  h: number;
  screen: 'mail' | 'alarm' | 'flash';
  badge: number;
  held: boolean;
}
export interface CeoRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  brow: number;
  /** ensede uçuşan tutam boyu */
  blow: number;
  /** kravatın orta ve uç noktası (boyun dibine göre) */
  tie: [Pt, Pt];
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  /** null: yalın büst */
  phone: Phone | null;
  coat: 'shut' | 'open' | 'wing';
  wings?: [Pt[], Pt[]];
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const fine = (pad: InkPad) => pad.k > 1;

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, far = false) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot,
    q = (u: number, v: number): Pt => [x + u * dir, y + v];
  // sivri, cilalı ayakkabı
  const shoe = inPoly(
    smooth([q(-5.4, -8.6), q(4, -8.6), q(10, -5.4), q(16, -2), q(15, 0), q(-5.6, 0), q(-6.4, -4)]),
  );
  pad.shape(shoe, P.shoe, [
    [P.farSh, (_, b) => b > y - 1.2],
    [P.shoeHi, inLimb([q(5.6, -5.8), q(11.6, -3)], 0.8)],
    [P.suitHi, inLimb([q(-3.6, -3.4), q(3, -3.2)], 0.5)],
  ]);
  const m = taper(
      [...hip, 8.8],
      [...lerp(hip, knee, 0.55), 8],
      [...knee, 6.8],
      [...lerp(knee, ank, 0.55), 6],
      [...ank, 5.6],
    ),
    base = far ? P.suitSh : P.suit,
    sh = far ? P.farSh : P.suitSh;
  pad.shape(m, base, [
    [sh, lee(m, 4.2, 1.2)],
    ...(far ? [[P.rim, (a, b) => b < ank[1] - 3 && lee(m, 0.8, 0)(a, b)] as [string, Mask]] : []),
  ]);
  // ütü çizgisi + diz ve paça kıvrımı
  const only = [base],
    pl = (c: string, ...n: Node[]) => pad.spot(taper(...n), c, only);
  if (!far)
    pl(
      P.suitHi,
      [hip[0] - 3, hip[1] + 6, 0.4],
      [knee[0] - 2.4, knee[1], 0.7],
      [ank[0] - 1.8, ank[1] - 1, 0.4],
    );
  pl(
    sh,
    [knee[0] - 6, knee[1] + 1.6, 0.3],
    [knee[0] - 1, knee[1] + 3.6, 1.1],
    [knee[0] + 4, knee[1] + 2, 0.4],
  );
  pl(sh, [ank[0] - 5, ank[1] - 4, 0.3], [ank[0], ank[1] - 2.4, 0.9], [ank[0] + 4, ank[1] - 3.4, 0.4]);
}
/** Vatkalı ceket kolu, beyaz manşet, altın kol düğmesi. Dirseği döndürür. */
function sleeve(pad: InkPad, s: Pt, l: Limb, right: boolean): Pt {
  const el = l.keep ? l.el : reach(s, l.ha, l.el, CEO_INK_BONES.upper, CEO_INK_BONES.fore),
    cuff = taper([...lerp(el, l.ha, 0.5), 4.9], [...lerp(el, l.ha, 0.84), 4.7]);
  pad.shape(cuff, P.shirt, [[P.shirtSh, lee(cuff, 2.6, 1.4)]]);
  const m = taper(
    [...s, 8.6],
    [...lerp(s, el, 0.5), 7.6],
    [...el, 6.6],
    [...lerp(el, l.ha, 0.36), 6],
    [...lerp(el, l.ha, 0.52), 5.8],
  );
  pad.shape(m, P.suit, [
    [P.suitSh, lee(m, 4.4, 2.2)],
    [P.suitHi, (x, y) => !m(x - 2.8, y - 2) && m(x - 1, y - 0.6)],
    ...(right ? [[P.rim, lee(m, 1, 0)] as [string, Mask]] : []),
  ]);
  const only = [P.suit, P.suitHi],
    d = lerp(s, el, 0.66),
    pl = (...n: Node[]) => pad.spot(taper(...n), P.suitSh, only);
  pl([d[0] - 6, d[1] - 2, 0.3], [d[0], d[1] + 1.4, 1.1], [d[0] + 6, d[1], 0.4]);
  pl([el[0] - 6, el[1] - 0.4, 0.3], [el[0], el[1] + 2, 1], [el[0] + 5, el[1] + 0.8, 0.3]);
  if (fine(pad)) {
    const b = lerp(el, l.ha, 0.6);
    pad.shape(
      inOval(b[0] + 1, b[1] + 0.6, 1.2, 1.2),
      P.tie,
      [[P.tieHi, inOval(b[0] + 0.6, b[1] + 0.2, 0.5, 0.5)]],
      1,
    );
  }
  return el;
}
const finger = (pad: InkPad, m: Mask) => pad.shape(m, P.skin, [[P.skinSh, lee(m, 0.7, 1)]], 0.5 * pad.k);
/** `el`: bileğin geldiği yön (dirsek). Telefon tutan elin parmakları `phoneOf`'ta. */
function hand(pad: InkPad, l: Limb, el: Pt) {
  if (l.hand === 'none') return;
  const j = at(l.ha, Math.atan2(l.ha[1] - el[1], l.ha[0] - el[0]));
  if (l.hand === 'open') {
    const palm = any(
      j.soft([-7, -3.6], [-1, -4.8], [4, -4.4], [5.2, 0], [4, 4.4], [-1, 4.8], [-7, 3.6]),
      j.limb([-9, 0, 3.7], [-4, 0, 4]),
    );
    for (const [v, a, n] of [
      [-3.5, -0.36, 7.6],
      [-1.2, -0.1, 9],
      [1.3, 0.14, 8.8],
      [3.6, 0.4, 7],
    ])
      finger(pad, j.limb([3, v, 1.6], [3.4 + Math.cos(a) * n, v + Math.sin(a) * n, 1.3]));
    finger(pad, j.limb([-3, 3.4, 1.9], [0.6, 7.4, 1.7], [2.6, 10, 1.3]));
    pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 1.8, 1.6)]], 0);
    if (fine(pad)) pad.spot(j.limb([-3, 2.6, 0.3], [0.6, 1.4, 0.45], [2, -2.4, 0.3]), P.skinSh, [P.skin]);
    return;
  }
  if (l.hand === 'pinch') {
    const [x, y] = l.ha,
      [tx, ty] = l.to ?? [x - 8, y - 4],
      palm = any(inOval(x, y, 5.2, 5), j.limb([-8, 0, 3.8], [0, 0, 4.2]));
    pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 2, 1.6)]]);
    for (const [a, b] of [
      [-3, 4],
      [-3.6, 1.2],
    ])
      finger(pad, taper([x + 1, y + b - 0.4, 1.6], [x + a - 1, y + b, 1.5]));
    // işaret ve başparmak çerçeveyi tutar
    finger(pad, taper([x - 1, y + 1.6, 1.8], [tx + 1.4, ty + 2.4, 1.4]));
    finger(pad, taper([x - 0.6, y - 3, 1.8], [(x + tx) / 2, Math.min(y, ty) - 3.4, 1.7], [tx, ty - 1, 1.35]));
    return;
  }
  const f = any(
    j.soft([-5, -4], [0, -5.4], [4.4, -4.8], [6, -1], [5.6, 3.4], [2.4, 5.4], [-3, 5], [-5.6, 3.6]),
    j.limb([-9, 0, 3.8], [-3, 0, 4.2]),
  );
  pad.shape(f, P.skin, [[P.skinSh, lee(f, 2, 1.8)]]);
  if (l.hand === 'hold') return;
  for (const v of [-2.5, 0.1, 2.7])
    pad.spot(j.limb([1.6, v, 0.4], [5.8, v - 0.1, 0.4]), INK, [P.skin, P.skinSh]);
  finger(pad, j.limb([-3.4, -3.8, 1.7], [1, -4, 1.6], [3.4, -2.2, 1.3]));
}

// ---------- telefon
/** Telefon: zarflı ekran, köşesinden taşan bildirim rozeti (ünlem); eldeyse parmaklar iki kenarı sarar. */
function phoneOf(pad: InkPad, p: Phone) {
  const j = at(p.at, p.a),
    { w, h } = p,
    big = fine(pad),
    r = 1.6,
    body = j.poly(
      [-w + r, -h],
      [w - r, -h],
      [w, -h + r],
      [w, h - r],
      [w - r, h],
      [-w + r, h],
      [-w, h - r],
      [-w, -h + r],
    );
  pad.shape(body, P.shell, [[P.shellHi, (x, y) => !body(x - 0.9, y - 0.7)]]);
  const al = p.screen === 'alarm',
    q: Quad = [j.p(1.6 - w, 1.6 - h), j.p(w - 1.6, 1.6 - h), j.p(w - 1.6, h - 1.6), j.p(1.6 - w, h - 1.6)],
    [bg, bar, ink, sh] = al ? [P.glow, P.glowSh, P.glowSh, P.lining] : [P.sky, P.skySh, P.ink2, P.skySh];
  fillQuad(pad, q, (s, t) => {
    if (p.screen === 'flash') return s + t > 1.72 ? P.badgeHi : P.white;
    if (t < 0.09) return bar;
    const u = (s - 0.1) / 0.8,
      v = (t - 0.24) / 0.42;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      const f = Math.min(u, 1 - u) * 1.25,
        e = big ? 0.055 : 0.09;
      if (Math.hypot((u - 0.5) * 1.5, v - 0.62) < 0.17) return al ? P.glowSh : P.glow;
      if (Math.abs(v - f) < e || v > 0.94 || u < e * 0.5 || u > 1 - e * 0.5)
        return v > 0.94 ? sh : v - f > -e && Math.abs(v - f) < e ? ink : sh;
      return P.white;
    }
    if (
      (Math.abs(t - 0.79) < 0.024 && s > 0.12 && s < 0.88) ||
      (Math.abs(t - 0.89) < 0.024 && s > 0.12 && s < 0.6)
    )
      return al ? P.badgeHi : sh;
    return bg;
  });
  if (p.held) {
    for (const v of [2.6, 6.2, 9.8]) finger(pad, j.limb([w + 1, h - v, 1.7], [w - 2.4, h - v - 0.4, 1.5]));
    finger(pad, j.limb([-w - 0.6, h + 1.4, 2.3], [-w + 0.8, h - 6, 1.9], [-w + 3, h - 9.6, 1.4]));
  }
  const b = p.badge;
  if (b > 0) {
    const [x, y] = j.p(w - 0.6, -h + 2.2),
      m = inOval(x, y, b, b);
    pad.shape(m, P.badge, [
      [P.glowSh, lee(m, b * 0.24, b * 0.28)],
      [P.badgeHi, inOval(x - b * 0.42, y - b * 0.46, b * 0.24, b * 0.2)],
    ]);
    const z = Math.max(0.55, b * 0.15);
    pad.spot(
      any(taper([x, y - b * 0.5, z], [x, y + b * 0.08, z * 0.8]), inOval(x, y + b * 0.5, z * 1.05, z * 1.05)),
      P.white,
    );
  }
}

// ---------- gövde
/** Savrulan ceket kanadı: dışı takım, içi kırmızı astar; kıvrımlar omuzdan dağılır. */
function wing(pad: InkPad, o: Pt, pts: Pt[], ph: number) {
  const out = inPoly(smooth([o, ...pts])),
    inn = inPoly(
      smooth([o, ...pts.map((p, i): Pt => [lerp(p, o, 0.07)[0], lerp(p, o, 0.07)[1] + (i < 2 ? 1.4 : 0)])]),
    ),
    f = (x: number, y: number) =>
      Math.sin(Math.atan2(y - o[1], x - o[0]) * 13 + ph) + (x < o[0] ? 0.2 : -0.15);
  pad.shape(out, P.suit, [[P.rim, lee(out, 0.9, -0.4)]]);
  pad.shape(inn, P.lining, [
    [P.liningSh, (x, y) => f(x, y) < -0.3],
    [P.liningHi, (x, y) => f(x, y) > 0.72],
  ]);
}
/** Kravat: omurga boyunca bükülen şerit, çapraz ipek çizgiler. */
function necktie(pad: InkPad, k: Pt, m: Pt, e: Pt) {
  const p: Pt[] = [k, lerp(k, m, 0.55), m, lerp(m, e, 0.74), e],
    t = inPoly(ribbon(p, [1.6, 2.7, 3.8, 4.6, 0.4]));
  pad.shape(t, P.tie, [
    [P.tieSh, lee(t, 1.8, 0.9)],
    [P.tieHi, (x, y) => !t(x - 1.5, y - 0.8) && t(x - 0.5, y)],
  ]);
  for (const s of [0.4, 0.85, 1.3, 1.68]) {
    const q = s < 1 ? lerp(k, m, s) : lerp(m, e, s - 1);
    pad.spot(taper([q[0] - 4, q[1] + 1.8, 0.5], [q[0] + 4, q[1] - 1.6, 0.5]), P.tieSh, [P.tie, P.tieHi]);
  }
}
function torso(pad: InkPad, r: CeoRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    wide = r.coat === 'wing',
    gap = r.coat === 'shut',
    big = fine(pad),
    pl = (c: string, on: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, on);
  // pantolonun üstü
  const top = T.poly(
    [-14, len - 6],
    [15, len - 6],
    [16, len + 7],
    [4, len + 11],
    [-4, len + 11],
    [-16, len + 7],
  );
  pad.shape(top, P.suit, [[P.suitSh, T.m((u) => u > 5)]]);
  // gömlek
  const sh = T.poly(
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
  );
  pad.shape(sh, P.shirt, [[P.shirtSh, T.m((u, v) => u > 6.6 + Math.sin(v * 0.28) * 1.6 || (wide && v < 9))]]);
  if (r.coat !== 'shut') {
    const s = [P.shirt];
    pl(P.shirtSh, s, [-13, len - 7, 0.3], [-7, len - 4.4, 1], [-3, len - 5.4, 0.3]);
    pl(P.shirtSh, s, [-15, 14, 0.3], [-9, 18, 0.9], [-5, 18, 0.2]);
    pl(P.shirtSh, s, [-13.6, len - 14, 0.3], [-9, len - 12, 0.8], [-6, len - 12.4, 0.2]);
    pl(P.shirtSh, [P.shirt], [0, 8, 0.35], [0, len, 0.35]);
    for (const v of [len - 5, len - 12]) pad.spot(T.m(inOval(1.8, v, 0.7, 0.7)), P.metalSh);
  }
  // kemer + toka
  pad.shape(T.poly([-14, len - 1], [14.4, len - 1], [14.4, len + 3.4], [-14, len + 3.4]), P.shoe, [
    [P.suitHi, T.m((u, v) => v < len - 0.2 && u < -4)],
  ]);
  pad.shape(T.poly([-4.4, len - 1.6], [2.8, len - 1.6], [2.8, len + 4], [-4.4, len + 4]), P.metal, [
    [P.metalSh, T.m((u, v) => v > len + 2.8 || u > 1.8)],
    [P.shoe, T.poly([-2.6, len + 0.2], [1, len + 0.2], [1, len + 2.2], [-2.6, len + 2.2])],
  ]);
  // boyun
  const neck = any(T.limb([-0.6, -9, 6.6], [-0.4, 0, 6.4]), T.poly([-5, -2], [4.4, -2], [1, 6], [-2, 6]));
  pad.shape(neck, P.skin, [
    [
      P.skinSh,
      any(
        T.m((u, v) => v < -3 + u * 0.2),
        T.m((u) => u > 2),
      ),
    ],
  ]);
  const knot = T.p(-0.4, 6),
    tie = () => necktie(pad, knot, T.p(...r.tie[0]), T.p(...r.tie[1]));
  if (!wide) {
    tie();
    // ön paneller: vatkalı omuz, dar bel, etek
    const far = T.poly(
        [-8, -4.6],
        [-19, -2.8],
        [-24.6, 2],
        [-24, 12],
        [-18.8, 22],
        [-17.8, 28],
        [-20.4, len + 9],
        [-14, len + 11],
        [gap ? -1 : -8.6, len + 10],
        [gap ? 0 : -9, 26],
        [gap ? -2 : -10.4, 14],
      ),
      nr = T.poly(
        [7, -4.8],
        [19, -3],
        [25.6, 2],
        [25, 13],
        [19.6, 22],
        [18.8, 28],
        [21.8, len + 9],
        [13, len + 11.6],
        [gap ? -3 : 5.4, len + 10.4],
        [gap ? -3.6 : 5.4, 26],
        [gap ? 1 : 6.4, 14],
      );
    pad.shape(far, P.suit, [
      [P.suitSh, lee(far, 2.2, 1.6)],
      [P.suitHi, T.soft([-21.6, 1.4], [-15.6, -1.6], [-14.6, 3], [-18, 8], [-22, 8])],
      [P.suitHi, T.limb([-18.6, len + 1, 0.4], [-19.4, len + 7, 0.6])],
    ]);
    pad.shape(nr, P.suit, [
      [P.suitSh, T.m((u, v) => u > 12.6 - Math.sin(v * 0.2) * 1.8)],
      [P.rim, (x, y) => lee(nr, 1, 0)(x, y) && T.m((u, v) => u > 12 && v < len + 8)(x, y)],
    ]);
    pl(P.suitSh, [P.suit, P.suitHi], [-20, 19, 0.3], [-14.6, 22.6, 1.1], [-10, 22.4, 0.3]);
    pl(P.suitSh, [P.suit, P.suitHi], [-18, 26, 0.3], [-13.4, 27, 0.8], [-10, 26, 0.2]);
    pl(P.suitSh, [P.suit], [18, 20, 0.3], [11, 24, 1], [7, 23.6, 0.2]);
    if (big) {
      pad.shape(T.poly([-17.6, len - 1], [-11, len], [-11, len + 1.8], [-17.8, len + 0.8]), P.suitSh, [], 1);
      pad.shape(T.poly([9, len], [16.6, len - 1], [16.8, len + 0.8], [9, len + 1.8]), P.suitSh, [], 1);
    }
    if (gap) {
      pad.shape(T.m(inOval(0.2, 26, 1.5, 1.5)), P.metalSh, [[P.metal, T.m(inOval(-0.2, 25.6, 0.7, 0.7))]], 1);
    }
    lapels(pad, T, gap ? 24 : 27, gap);
  } else {
    // omuz parçaları + dışa devrilen yakalar
    const sl = T.poly([-6, -5], [-19, -3.4], [-25.6, 2], [-25, 13], [-19, 16], [-14, 12], [-9, 3]),
      sr = T.poly([6, -5], [19, -3.4], [26.6, 2], [26, 13], [20, 16], [15, 12], [9, 3]);
    pad.shape(sl, P.suit, [[P.suitHi, T.soft([-21, 1], [-15, -1.6], [-14, 2], [-18, 6], [-22, 6])]]);
    pad.shape(sr, P.suit, [
      [P.suitSh, T.m((u) => u > 16)],
      [P.rim, lee(sr, 1, 0)],
    ]);
    for (const s of [-1, 1]) {
      const la = T.poly(
        [6 * s, -5],
        [12 * s, -4],
        [18.4 * s, 5],
        [23 * s, 18],
        [17 * s, 20.6],
        [12.4 * s, 9],
        [8 * s, 2],
      );
      pad.shape(la, P.lap, [
        [P.lapSh, lee(la, 2, 1.4)],
        ...(s < 0 ? [[P.lapHi, (x: number, y: number) => !la(x - 1, y - 0.4)] as [string, Mask]] : []),
      ]);
    }
    tie();
  }
  // gömlek yakası düğümün iki yanında
  const cl = T.poly([-8.6, -7], [-4, -3.6], [-1.6, 4.4], [-8, 8.6], [-12, -1]),
    cr = T.poly([7.6, -7], [3.4, -3.6], [0.8, 4.4], [7.6, 8.4], [12, -1]);
  pad.shape(cl, P.shirt, [[P.shirtSh, lee(cl, 0.4, 1.6)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2.4, 1.2)]]);
  const kn = T.poly([-3.6, 2.4], [2.8, 2.4], [1.8, 8.6], [-2.4, 8.6]);
  pad.shape(kn, P.tie, [
    [P.tieSh, lee(kn, 1.6, 1)],
    [P.tieHi, T.poly([-3.2, 2.8], [-1.2, 2.8], [-1.4, 5.6], [-2.4, 5.6])],
  ]);
}
/** Sivri saten yakalar + kırmızı yaka rozeti + cep mendili. */
function lapels(pad: InkPad, T: Joint, end: number, shut: boolean) {
  const f = T.poly(
      [-7, -5],
      [-12.2, -4],
      [-14.8, 3.4],
      [-18.6, 2.6],
      [-15.4, 11],
      [shut ? -2.6 : -8.4, end],
      [shut ? -3 : -9.4, 13],
      [-8.6, 3],
    ),
    n = T.poly(
      [6.4, -5],
      [12.2, -4],
      [15.4, 3.4],
      [19.8, 2.4],
      [16.2, 11.4],
      [shut ? -1.4 : 5.4, end],
      [shut ? 3.4 : 6.4, 13],
      [8, 3],
    );
  pad.shape(f, P.lap, [
    [P.lapSh, lee(f, 1.6, 1.4)],
    [P.lapHi, (x, y) => !f(x - 1, y - 0.4)],
  ]);
  pad.shape(n, P.lap, [[P.lapSh, T.m((u, v) => u + v * 0.4 > 15)]]);
  for (const [m, a, b] of [
    [f, [-14.6, 4.4], [-10.6, 5.8]],
    [n, [15.2, 4.4], [11.4, 5.8]],
  ] as [Mask, Pt, Pt][])
    pad.spot((x, y) => m(x, y) && T.limb([...a, 0.45], [...b, 0.45])(x, y), INK);
  // rozet + mendil
  pad.shape(
    T.m(inOval(-12.4, 9.4, 1.9, 1.9)),
    P.badge,
    [[P.badgeHi, T.m(inOval(-13, 8.8, 0.7, 0.7))]],
    0.5 * pad.k,
  );
  const hk = T.poly([11.6, 19.6], [13.2, 16.4], [14.8, 18], [16.4, 15.6], [18.2, 19.6]);
  pad.shape(
    hk,
    P.badge,
    [[P.badgeHi, T.poly([13.2, 16.4], [14.8, 18], [13.6, 19.6], [12.4, 19.6])]],
    0.5 * pad.k,
  );
  pad.spot(T.limb([10.8, 20.2, 0.5], [18.8, 20, 0.5]), INK);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  w: P.white,
  q: P.hairHi,
  R: P.glow,
  D: P.glowSh,
  E: '#2a040c',
  g: P.white,
  s: P.skinSh,
};
/** İnen gözlüğün üstünden bakan kızıl göz; bakış sola (kahramana). Kapak düz ve ağır. */
const OVER: [string[], string[]] = [
  [
    'll...................',
    'lllllllll............',
    '.wwllllllllllll......',
    '.wwRRRRlllllllllll...',
    '..wRREERRwwwwllllll..',
    '..wRgEERRwwwwwwwll...',
    '..wDRRRRDwwwwwww.....',
    '...wDRRDwwwwwww......',
    '....wwwwwwwww........',
    '.....sssssss.........',
  ].map((q) => q.slice(0, 19)),
  [
    '..........ll',
    '.....lllllll',
    '..lllllllll.',
    '.lRRRRlllww.',
    'lRREERRwwww.',
    'lRgEERRwww..',
    '.DRRRRDwww..',
    '..DRRDwww...',
    '...wwwww....',
    '...ssss.....',
  ],
];
const OVER_S: [string[], string[]] = [
  ['lll.......', '.wllllll..', '.wRERwlll.', '.wRRRwww..', '..www.....'],
  ['....ll', 'llllll', 'RERww.', 'RRRww.', '.ww...'],
];
/** Cam: içe eğik yarıkta yanan göz. `hot` 0 sönük, 1 kısık, 2 alev alır. */
function lens(pad: InkPad, q: Quad, inner: 0 | 1, hot: number) {
  const big = fine(pad);
  fillQuad(pad, q, (s, t) => {
    const e = inner ? 1 - s : s,
      k = (e - 0.1) / 0.76,
      g = s + t * 0.4;
    if (hot && k > 0 && k < 1) {
      const th = (hot > 1 ? 0.3 : 0.2) * Math.sqrt(Math.sin(k * Math.PI)),
        d = Math.abs(t - (0.74 - 0.44 * k));
      if (d < th * 0.42) return hot > 1 ? P.white : P.glowHi;
      if (d < th) return P.glow;
      if (d < th * 1.6) return P.glowSh;
    }
    if (big && ((g > 1.08 && g < 1.16) || (g > 1.21 && g < 1.25))) return P.gloss;
    return t < 0.14 ? P.shell : P.lens;
  });
}
function mouthOf(pad: InkPad, h: Joint, m: Mouth) {
  const big = fine(pad);
  if (m === 'smirk') {
    pad.spot(h.limb([-11.4, 13, 0.5], [-6, 13.6, 0.5], [-0.4, 12.6, 0.55], [4.6, 9.4, 0.5]), INK);
    pad.spot(h.limb([-3, 12.4, 0.5], [1.8, 10.4, 0.5]), P.white);
    pad.spot(h.limb([4.8, 7.6, 0.3], [5.8, 9, 0.45], [5.4, 10.6, 0.3]), P.skinSh);
    pad.spot(h.limb([-8, 16, 0.4], [-3, 15.8, 0.4]), P.skinSh);
    return;
  }
  const y1 = m === 'grin' ? 15.4 : m === 'laugh' ? 18.2 : 16.4,
    lo = m === 'grin' ? 14.6 : 13.4,
    all = h.soft(
      [-13, 10],
      [-9, 10.8],
      [-4, 11],
      [1.6, 10],
      [6.4, 7.8],
      [5.8, 12],
      [2.4, y1 - 1.4],
      [-3, y1],
      [-8.4, y1 - 0.4],
      [-12, 13.4],
    ),
    teeth = h.m((u, v) => v < lo - Math.max(0, u + 2) * 0.16);
  pad.shape(all, P.mouth, [[P.tongue, h.m(inOval(-3.6, y1 + 0.4, 5.4, 2.6))]]);
  pad.spot((x, y) => all(x, y) && teeth(x, y), P.white, [P.mouth, P.tongue]);
  if (big) {
    for (const u of [-10, -7.2, -4, -0.8, 2.2])
      pad.spot(h.limb([u, 10, 0.25], [u + 0.2, 16, 0.25]), P.shirtSh, [P.white]);
    if (m === 'grin')
      pad.spot(h.limb([-12, 12.6, 0.3], [-4, 13.2, 0.3], [1.6, 12.4, 0.3], [6, 10, 0.3]), P.shirtSh, [
        P.white,
      ]);
    // yanak kıvrımı, alt dudak gölgesi
    pad.spot(h.limb([6.4, 5.4, 0.35], [8.6, 8.4, 0.6], [8, 11.6, 0.35]), P.skinSh);
    pad.spot(h.limb([-7, y1 + 1.6, 0.35], [-1.6, y1 + 1.4, 0.35]), P.skinSh);
  } else if (m === 'grin')
    pad.spot(h.limb([-12, 12.9, 0.45], [-1, 12.9, 0.45], [5.6, 10.4, 0.45]), P.shirtSh, [P.white]);
}
function headOf(pad: InkPad, r: CeoRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    jaw = r.mouth === 'laugh' ? 1.6 : r.mouth === 'talk' ? 0.6 : 0,
    b = r.blow;
  // ensede uçuşan tutamlar
  if (b)
    for (const [u, v, n, w] of [
      [12, -13, 1, 3.4],
      [15, -6, 1.25, 3.8],
      [15.4, 1, 1.1, 3.6],
      [14, 7.6, 0.8, 3],
    ]) {
      const t = h.limb(
        [u, v, w],
        [u + b * n * 0.6, v - b * 0.12 * n + 0.6, w * 0.66],
        [u + b * n, v - b * 0.3 * n, 0.5],
      );
      pad.shape(t, P.hair, [
        [P.hairSh, lee(t, 0.4, 1.5)],
        [P.rim, lee(t, 0.8, -0.2)],
      ]);
    }
  const skull = any(
    inOval(0, -1, 14, 15),
    inPoly(
      smooth([
        [-13, -4],
        [-13.8, 4],
        [-13, 12],
        [-9.6, 17.4 + jaw],
        [-4, 19.2 + jaw],
        [1.6, 18.4 + jaw],
        [7, 14.4 + jaw],
        [10.4, 8],
        [11.4, 0],
        [4, -6],
      ]),
    ),
  );
  pad.shape(h.m(skull), P.skin, [
    [P.skinSh, h.m((u, v) => v > -4 && lee(skull, 4 + Math.max(0, v) * 0.12, 1)(u, v))],
    [P.skinHi, h.soft([-10.4, -8.4], [-6, -10.6], [-1, -10.4], [-3, -8.6], [-8, -7.4])],
    [P.skinHi, h.soft([1.6, 5], [6, 4], [6.8, 5.4], [3, 7])],
  ]);
  if (big) {
    pad.spot(h.limb([-9.6, -9.6, 0.3], [-3, -10.2, 0.35], [3, -9.4, 0.3]), P.skinSh);
    pad.spot(h.limb([-5.4, 17.6 + jaw, 0.4], [-2.6, 17.6 + jaw, 0.4]), P.skinSh);
  }
  // kulak
  const ear = h.m(inOval(10.8, 2.6, 3, 4.6));
  pad.shape(ear, P.skin, [[P.skinSh, any(lee(ear, 1.2, 1.2), h.m(inOval(11.2, 2.8, 1.2, 2.4)))]]);

  // saç: alından enseye geriye taranmış hacim
  const hp: Pt[] = [
      [-11.6, -9.4],
      [-11.8, -13.6],
      [-8, -18.2],
      [0, -20.2],
      [8, -18.4],
      [14, -13.2],
      [16.8, -6],
      [17, 1],
      [15.6, 6],
      [17.4, 9.6],
      [13.4, 10.6],
      [12.8, 6],
      [13.2, 0],
      [11, -3.4],
      [9.4, 1.6],
      [7.6, 3],
      [7, -4.4],
      [4.6, -10.2],
      [-3.4, -10],
      [-7.8, -12],
    ],
    hair = inPoly(smooth(hp));
  pad.shape(h.m(hair), P.hair, [
    [P.hairSh, h.m((u, v) => u > 9.6 + Math.max(0, -v - 8) * 0.3 && hair(u, v))],
    [P.hairSh, h.m((u, v) => hair(u, v) && !hair(u - 0.4, v + 2) && u < 8 && v > -14)],
    [P.hairHi, h.soft([-9.6, -14.4], [-5, -17.4], [2, -18.4], [7.4, -16.4], [1.6, -16.6], [-5, -15])],
    [P.rim, h.m((u, v) => u > 8 && lee(hair, 1, -0.2)(u, v))],
  ]);
  const on = [P.hair, P.hairHi, P.hairSh],
    st = (c: string, ...n: Node[]) => pad.spot(h.limb(...n), c, on);
  if (big) {
    // tarak izleri: alın çizgisinden çıkar, tepeden geriye açılır
    st(P.hairSh, [-9.4, -11.8, 0.3], [-5.6, -15.4, 0.5], [1, -16.8, 0.5], [8, -14.6, 0.5], [12.6, -9, 0.4]);
    st(P.hairSh, [-5.2, -11.8, 0.3], [-0.6, -14.2, 0.5], [5, -13.4, 0.5], [9.8, -9.6, 0.4]);
    st(P.hairSh, [-0.6, -11, 0.3], [3.4, -11.8, 0.5], [7.4, -8.4, 0.5], [9.6, -3.4, 0.35]);
    st(P.hair, [11.4, -8, 0.3], [13.8, -3, 0.5], [14.2, 3, 0.3]);
  } else {
    st(P.hairSh, [-6, -12, 0.5], [0, -15, 0.5], [7, -13, 0.5]);
    st(P.hairSh, [0, -11, 0.5], [5, -11, 0.5]);
  }

  // ---- burun: güçlü köprü, ucu sola
  if (big) {
    pad.spot(h.limb([-6.6, 1, 0.7], [-8.6, 4, 0.9], [-10, 6, 1]), P.skinHi);
    pad.spot(h.limb([-4.4, 1, 0.5], [-4.8, 4, 0.9], [-5.6, 6.6, 1.1]), P.skinSh);
    pad.spot(h.limb([-11.8, 6.4, 0.35], [-11, 8, 0.45], [-7.6, 8.4, 0.5], [-5.4, 7.6, 0.4]), P.line);
  } else {
    pad.spot(h.limb([-5, 2, 0.5], [-5.4, 6, 0.6]), P.skinSh);
    pad.spot(h.limb([-9.6, 8, 0.5], [-6, 8, 0.5]), P.line);
  }

  // ---- gözlük
  const Q = (a: number, c: number, d: number, e: number): Quad => [
      h.p(a, d),
      h.p(c, d),
      h.p(c, e),
      h.p(a, e),
    ],
    slab = (a: number, c: number, d: number, e: number) => inPoly(Q(a, c, d, e)),
    frame = (m: Mask) => pad.shape(m, P.lens, [], 0);
  if (r.eyes === 'over') {
    const E = big ? OVER : OVER_S;
    // far altı: bakışın ağırlığı
    stamp(pad, h, -4.4, -5, E[0], FK);
    stamp(pad, h, big ? -13.4 : -13, -5, E[1], FK);
    frame(h.limb([8.6, 5, 0.7], [13, 1.4, 0.7]));
    frame(slab(-16.2, -7, 3.6, 8.6));
    frame(slab(-5.2, 9.6, 3.6, 9.2));
    frame(h.limb([-8, 4.8, 0.7], [-4, 4.8, 0.7]));
    lens(pad, Q(-15.4, -7.8, 4.2, 7.8), 1, 0);
    lens(pad, Q(-4.4, 8.8, 4.2, 8.4), 0, 0);
  } else {
    const hot = r.eyes === 'glare' ? 2 : r.eyes === 'cool' ? 1 : 0;
    frame(h.limb([8, -3, 0.9], [12.4, -1.6, 0.9]));
    pad.shape(
      slab(-15.8, -6.2, -5.2, 2.4),
      P.lens,
      [[P.shellHi, h.m((u, v) => v < -4.6 && u > -14 && u < -9)]],
      0,
    );
    pad.shape(slab(-5, 9.6, -5.2, 2.8), P.lens, [[P.shellHi, h.m((u, v) => v < -4.6 && u > -3 && u < 4)]], 0);
    frame(h.limb([-7, -3.6, 0.8], [-4, -3.6, 0.8]));
    lens(pad, Q(-15, -7, -4.4, 1.6), 1, hot);
    lens(pad, Q(-4.2, 8.8, -4.4, 2), 0, hot);
  }

  // ---- kaş: gümüş, kalın; iç uç aşağı
  const w = r.brow,
    brow = (n: Node[]) => {
      const m = h.limb(...n);
      pad.spot((x, y) => m(x, y) || m(x, y - 0.8), P.line, [P.skin, P.skinHi, P.skinSh, P.lens, P.shellHi]);
      pad.spot(m, P.hair);
      pad.spot((x, y) => m(x, y) && !m(x, y - 0.8), P.hairHi);
    };
  brow([
    [-3.8, -6.4 + w * 1.4, 0.95],
    [1, -7.9 + w * 0.4, 1.05],
    [6, -8.8, 0.85],
    [9, -7.6, 0.4],
  ]);
  brow([
    [-13.2, -7.8, 0.4],
    [-10.6, -8 + w * 0.3, 0.85],
    [-7.6, -6.4 + w * 1.4, 0.95],
  ]);
  mouthOf(pad, h, r.mouth);
}

// ---------- figür
export function drawCeo(r: CeoRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S),
    T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]);
  r.under?.(pad);
  if (r.wings) {
    wing(pad, T.p(-12, 2), r.wings[0], 0.4);
    wing(pad, T.p(12, 2), r.wings[1], 1.9);
  } else {
    // arka etek: bacakların arasından astar
    pad.shape(
      T.poly([-17, len - 4], [18, len - 4], [19, len + 9], [0, len + 7], [-18, len + 9]),
      P.liningSh,
      [[P.lining, T.m((u) => u < -8)]],
    );
  }
  leg(pad, [r.hip[0] + 7, r.hip[1] + 2], r.legR[0], r.legR[1], 1, true);
  leg(pad, [r.hip[0] - 7, r.hip[1] + 2], r.legL[0], r.legL[1], -1);
  const arm = (s: Pt, l: Limb, right: boolean) => {
      const el = l.keep ? l.el : reach(s, l.ha, l.el, CEO_INK_BONES.upper, CEO_INK_BONES.fore);
      hand(pad, l, el);
      sleeve(pad, s, l, right);
      if (l.hand === 'hold' && r.phone) phoneOf(pad, r.phone);
    },
    arms: [Pt, Limb, boolean][] = [
      [T.p(CEO_INK_BONES.shoulder, 5.6), r.R, true],
      [T.p(-CEO_INK_BONES.shoulder, 5.6), r.L, false],
    ];
  for (const a of arms) if (a[1].back) arm(...a);
  torso(pad, r);
  headOf(pad, r);
  if (r.phone && !r.phone.held) phoneOf(pad, r.phone);
  for (const a of arms) if (!a[1].back) arm(...a);
  r.over?.(pad);
  return pad;
}
/** Çalan telefon: iki yanında `n` kat beyaz yay, `grow` ile dışa açılır. */
const ring = (cx: number, cy: number, n: number, grow: number) => (pad: InkPad) => {
  for (let i = 0; i < n; i++) {
    const ro = 17 + grow + i * 4.9;
    pad.shape((x, y) => {
      const u = Math.abs(x - cx),
        v = Math.abs(y - cy);
      return Math.abs(Math.hypot(u, v) - ro) < 1.05 && v < u * 0.66;
    }, P.white);
  }
};

// ---------- pozlar (iskelet `ceo-entrance.ts` ile aynı)
const FOOT = 134;
const prep = (f: number): CeoRig => ({
  hip: [63, 93],
  chest: [62, 55 + f],
  tilt: 0.02,
  head: [58, 36],
  nod: f ? -0.04 : -0.16,
  eyes: f ? 'glare' : 'cool',
  mouth: f ? 'grin' : 'smirk',
  brow: f ? 1.3 : 0.7,
  blow: 0,
  tie: [
    [-1.2, 18],
    [-1.6, 34],
  ],
  L: { el: [27, 82], ha: [34, 80], hand: 'hold', keep: true },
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
const TOSS: CeoRig[] = [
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
    L: { el: [33, 72], ha: [27, 58], hand: 'hold', keep: true },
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
    over: (pad) => slash(pad, [71, 60], 52, 16, 92, 178, 1, [P.white, P.glowHi, P.glow]),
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
    L: { el: [30, 62], ha: [27, 46], hand: 'open', back: true, keep: true },
    R: { el: [100, 74], ha: [106, 58], hand: 'open', keep: true },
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
    under: ring(30, 20, 1, 1.8),
  },
];
/** donan poz; `f` 0 vuruş, 1–2 rüzgâr (astar, kravat, halka) */
const hit = (f: number): CeoRig => ({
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
  L: { el: [33, 58], ha: [28, 38], hand: 'hold', back: true, keep: true },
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
      [115, 102 - f],
      [105, 107 + (f % 2)],
      [95, 116 - f],
      [83, 108],
      [74, 96],
    ],
  ],
  under: ring(27, 24, 2, f),
});
/** VS duruşu: telefon yüzün sağında, yanak hizasında; sol yan ad plakasının. */
const vs = (m: Mouth, eyes: Eyes, f: number): CeoRig => ({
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
  R: { el: [93, 83], ha: [81, 66], hand: 'hold', keep: true },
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
const RIGS: Record<string, () => CeoRig> = {
  prep0: () => prep(0),
  prep1: () => prep(1),
  toss0: () => TOSS[0],
  toss1: () => TOSS[1],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  vs0: () => vs('talk', 'cool', 0),
  vs1: () => vs('laugh', 'glare', 1),
  vs2: () => vs('grin', 'cool', 2),
  vs3: () => vs('grin', 'off', 3),
};
/** `CEO_ENTRANCE.frames` ile aynı 11 anahtar, 240×280. */
export const CEO_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawCeo(r()), 2)]),
);
/** Ek: gözlüğün üstünden bakan VS duruşu (öfke hâli). Bugünkü sette karşılığı yok. */
export const CEO_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawCeo(vs('smirk', 'over', 2)), 2),
  mad1: () => finish(drawCeo(vs('grin', 'over', 1)), 2),
};

/** Saçılan bildirim (26×20 birim, 52×40 px): mühürlü zarf + rozet; dikey eksende döner. */
const envelope = (i: number) => (): InkFrame => {
  const pad = bossPad(26, 20, 2),
    w = [9, 6.4, 3.4, 6.4, 9, 6.4][i],
    back = i === 3 || i === 4,
    x = 13,
    y = 11.6,
    h = 6,
    box = inPoly([
      [x - w, y - h],
      [x + w, y - h],
      [x + w, y + h],
      [x - w, y + h],
    ]),
    ln = (...n: Node[]) => pad.spot(taper(...n), P.gloss, [P.white]);
  pad.shape(box, P.white, [[P.shirtSh, (_, b) => b > y + h - 1.4]]);
  if (back) {
    ln([x - w * 0.6, y - 1.4, 0.4], [x + w * 0.2, y - 1.4, 0.4]);
    ln([x - w * 0.6, y + 1.4, 0.4], [x + w * 0.5, y + 1.4, 0.4]);
  } else if (i !== 2) {
    ln([x - w, y - h, 0.4], [x, y + 0.6, 0.4], [x + w, y - h, 0.4]);
    pad.shape(inOval(x, y, 1.8, 1.8), P.badge, [[P.badgeHi, inOval(x - 0.6, y - 0.6, 0.6, 0.6)]], 1);
  }
  const bx = x - (back ? 1 : -1) * (w - 0.6),
    by = y - h + 0.8;
  pad.shape(inOval(bx, by, 3.1, 3.1), P.badge, [[P.badgeHi, inOval(bx - 1.3, by - 1.3, 0.8, 0.7)]]);
  pad.spot(any(taper([bx, by - 1.7, 0.55], [bx, by + 0.2, 0.45]), inOval(bx, by + 1.6, 0.55, 0.55)), P.white);
  return pad.frame(0, [0, 0]);
};
export const CEO_INK_PROPS = Array.from({ length: 6 }, (_, i) => envelope(i));
/** Motorun `ENTRANCES.gm` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan nesne `prop.px` 2. */
export const CEO_INK_ENTRANCE = {
  ...inkEntrance(CEO_ENTRANCE, CEO_INK_FIGURE),
  prop: { ...CEO_ENTRANCE.prop, frames: CEO_INK_PROPS, px: 2 },
};
