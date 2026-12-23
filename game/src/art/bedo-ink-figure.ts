import {
  at,
  bossPad,
  finish,
  inkEntrance,
  INK,
  lerp,
  quadUv,
  reach,
  ribbon,
  taper,
  type Joint,
  type Node,
} from './boss-ink-kit';
import { BEDO_ENTRANCE } from './bedo-entrance';
import type { Pt } from './cel';
import { any, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * BEDO AI, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı android, aynı
 * hareket: iskelet ve kare sırası `bedo-entrance.ts` ile birebir, tuval iki katı (240×280; ayak 268).
 * Kimlik: insan bedeni, lacivert takım, mavi kravat, yakada konuşma balonu; kafa açıkça makine: saçsız metal kabuk, panel
 * ek yerleri, koyu göz bandında ışık yarıkları, delikli hoparlör ağız, kulak diskleri, halkalı boyun.
 * Yüz kuralı (Cenk 2026-12-22): öfkede de bant ve hoparlör aynı kalır; öfkeyi kırmızı ışık ve duruş anlatır, kaş plakaları
 * hep düz ve birlikte iner kalkar. Çatık göz, diş, kafatası ağzı yok; film ya da çizgi roman robotuna benzemez.
 * Sağ kenar ışığı bandın rengi. `S` 1: büst.
 */
export const BEDO_INK_PAL = {
  suit: '#2d448a',
  suitSh: '#192655',
  suitHi: '#6a8dd6',
  far: '#1f2f66',
  farSh: '#121b3f',
  lap: '#203268',
  lapSh: '#131d42',
  lapHi: '#7f9fd9',
  shoe: '#232a40',
  shoeSh: '#10131f',
  shoeHi: '#b3c2e6',
  shirt: '#fbfbf7',
  shirtSh: '#b3bfd8',
  tie: '#2b6bff',
  tieSh: '#133fae',
  tieHi: '#a4c6ff',
  mask: '#edf1f7',
  maskSh: '#a6b3cc',
  maskHi: '#ffffff',
  seam: '#66728f',
  shell: '#8b97b3',
  shellSh: '#535e7d',
  shellHi: '#d9e1ee',
  steel: '#b7c2d6',
  steelSh: '#66718f',
  steelHi: '#f6f9fc',
  dark: '#171c2d',
  darkHi: '#3d4966',
  hole: '#333c5c',
  navy: '#0b2a4a',
  white: '#ffffff',
} as const;
const P = BEDO_INK_PAL;
/** ışık: sakin camgöbeği, öfke kırmızı (saha setiyle aynı; `hi` çekirdek, `c` ana, `d` koyu) */
export const BEDO_INK_LIT = {
  calm: { hi: '#e8fcff', p: '#8fe8ff', c: '#2fd0ff', d: '#1386b8', k: '#0d3a52' },
  rage: { hi: '#fff0ea', p: '#ff9a9a', c: '#ff3b4e', d: '#b01636', k: '#4a0c1e' },
};
type Lit = (typeof BEDO_INK_LIT)['calm'];
const W = 120,
  H = 140;
/** Ölçüler (birim). Baş boyu tepe–çene 40 (makine); kollar her karede aynı; dört parmak birden 0,3 baş. */
export const BEDO_INK_BONES = { head: 40, upper: 20.5, fore: 20.5, palm: 9.6, shoulder: 17.6 };

/** göz bandı: `boot` yarıklar sırayla açılır, `on` sakin, `blaze` tam güç, `low` dinleme, `blink` */
type Eyes = { boot: number } | 'on' | 'blaze' | 'low' | 'blink';
type Hand = 'pinch' | 'grip' | 'palm' | 'fist' | 'none';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
  back?: boolean;
  /** ön kol izleyiciye dönük: dirsek verildiği yerde kalır */
  keep?: boolean;
}
export interface BedoRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  /** başın ölçeği: kameraya uzanınca büyür */
  k: number;
  /** boyun omurgası: yaka → … → kafatası */
  neck: Pt[];
  eyes: Eyes;
  /** ızgaranın ses seviyesi (0..1), çenenin inişi, kaş plakalarının kalkışı */
  say: number;
  jaw: number;
  brow: number;
  tie: Pt[];
  /** kravat ceketin önünde uçar */
  out?: boolean;
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  /** başın yanında "yazıyor…" balonu */
  bub?: { at: Pt; dot: number };
  dot: number;
  /** boyun halkalarında yürüyen ışık atımının evresi */
  pulse?: number;
  rage?: boolean;
  under?(pad: InkPad, L: Lit): void;
}
const fine = (pad: InkPad) => pad.k > 1;
/** ölçekli eklem çerçevesi (baş büyüyünce bütün ölçüleri birlikte büyür) */
function scaled(o: Pt, a: number, k: number): Joint {
  const j = at(o, a),
    s = ([u, v]: Pt): Pt => [u * k, v * k];
  return {
    o,
    a,
    p: (u, v) => j.p(u * k, v * k),
    m: (f) => j.m((x, y) => f(x / k, y / k)),
    poly: (...q) => j.poly(...q.map(s)),
    soft: (...q) => j.soft(...q.map(s)),
    limb: (...n) => j.limb(...n.map(([u, v, r]): Node => [u * k, v * k, r * k])),
  };
}
const box =
  (u0: number, u1: number, v0: number, v1: number): Mask =>
  (u, v) =>
    u > u0 && u < u1 && v > v0 && v < v1;

/** Catmull-Rom omurga: `step` aralıkla nokta ve yön. */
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

// ---------- boyun
/** Koyu körük + üstünde çelik bilezikler; atım sırası gelen boğumun altı yanar ve kareyle başa doğru kayar. */
function neckOf(pad: InkPad, p: Pt[], r0: number, r1: number, L: Lit, pulse?: number) {
  const s = spine(p, 1),
    n = s.length,
    R = (i: number) => r0 + ((r1 - r0) * i) / Math.max(1, n - 1);
  if (n < 2) return;
  pad.shape(taper(...s.map((q, i): Node => [...q.at, R(i) - 1.3])), P.dark);
  const every = 4;
  for (let i = 1, c = 0; i < n; i += every, c++) {
    const { at: o, dir } = s[i],
      r = R(i),
      j = at(o, Math.atan2(dir[1], dir[0]) + Math.PI / 2),
      ring = j.poly([-r + 0.5, -1.2], [r - 0.5, -1.2], [r, 0], [r - 0.5, 1.2], [-r + 0.5, 1.2], [-r, 0]),
      lit = pulse !== undefined && (((c - pulse * 2) % 6) + 6) % 6 < 2;
    // ışık sol üstten: bileziğin dünya sağı gölge
    pad.shape(
      ring,
      lit ? L.p : P.steel,
      [
        [lit ? L.c : P.steelSh, (x, y) => ring(x, y) && x - o[0] + (y - o[1]) * 0.6 > r * 0.34],
        [
          lit ? L.hi : P.steelHi,
          (x, y) => {
            const q = x - o[0] + (y - o[1]) * 0.6;
            return q > -r * 0.72 && q < -r * 0.3;
          },
        ],
      ],
      1,
    );
  }
}

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, L: Lit, far = false) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot,
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    shoe = inPoly(
      smooth([q(-5.6, -8.4), q(4, -8.4), q(10, -5.2), q(14, -2), q(13.4, 0), q(-5.6, 0), q(-6.6, -4)]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 1.3],
    [P.shoeHi, taper([...q(5.4, -5.6), 0.7], [...q(9.8, -3.4), 0.7])],
  ]);
  const m = taper(
      [...hip, 8.4],
      [...lerp(hip, knee, 0.55), 7.4],
      [...knee, 6.4],
      [...lerp(knee, ank, 0.55), 5.8],
      [...ank, 5.4],
    ),
    [base, sh] = far ? [P.far, P.farSh] : [P.suit, P.suitSh];
  pad.shape(m, base, [
    [sh, lee(m, 4, 1)],
    ...(far ? [[L.c, (a, b) => b < ank[1] - 3 && lee(m, 0.8, 0)(a, b)] as [string, Mask]] : []),
  ]);
  // ütü çizgisi kusursuz; altta tek paça kırığı (yeni alınmış takım)
  const pl = (c: string, ...n: Node[]) => pad.spot(taper(...n), c, [base]);
  if (!far)
    pl(
      P.suitHi,
      [hip[0] - 2.6, hip[1] + 6, 0.4],
      [knee[0] - 2, knee[1], 0.6],
      [ank[0] - 1.6, ank[1] - 3, 0.4],
    );
  pl(sh, [ank[0] - 5, ank[1] - 3.4, 0.3], [ank[0], ank[1] - 2, 0.9], [ank[0] + 4, ank[1] - 3, 0.4]);
}
const elbow = (s: Pt, l: Limb): Pt =>
  l.keep ? l.el : reach(s, l.ha, l.el, BEDO_INK_BONES.upper, BEDO_INK_BONES.fore);
/** Jilet gibi kol: tek dirsek kıvrımı, beyaz manşet, çelik düğme. */
function sleeve(pad: InkPad, s: Pt, l: Limb, el: Pt, right: boolean, L: Lit) {
  const cuff = taper([...lerp(el, l.ha, 0.56), 4.8], [...lerp(el, l.ha, 0.85), 4.5]);
  pad.shape(cuff, P.shirt, [[P.shirtSh, lee(cuff, 2.4, 1.4)]]);
  const m = taper(
    [...s, 8],
    [...lerp(s, el, 0.5), 7.2],
    [...el, 6.4],
    [...lerp(el, l.ha, 0.4), 5.9],
    [...lerp(el, l.ha, 0.64), 5.5],
  );
  pad.shape(m, P.suit, [
    [P.suitSh, lee(m, 4, 2)],
    [P.suitHi, (x, y) => !m(x - 2.8, y - 2) && m(x - 1, y - 0.6)],
    ...(right ? [[L.c, lee(m, 0.9, 0)] as [string, Mask]] : []),
  ]);
  const only = [P.suit, P.suitHi],
    d = lerp(s, el, 0.7),
    pl = (...n: Node[]) => pad.spot(taper(...n), P.suitSh, only);
  pl([d[0] - 5.6, d[1] - 1.6, 0.3], [d[0], d[1] + 1.2, 1], [d[0] + 5.6, d[1], 0.4]);
  pl([el[0] - 5, el[1] - 1.4, 0.3], [el[0], el[1] + 1, 1], [el[0] + 4.6, el[1] - 0.4, 0.3]);
  if (fine(pad)) {
    const b = lerp(el, l.ha, 0.54);
    pad.shape(inOval(b[0] + 1, b[1] + 1.6, 1.1, 1.1), P.steel, [], 1);
  }
}
/** Metal parmak: iki boğum, mafsalda koyu eklem. */
function finger(pad: InkPad, ...n: Node[]) {
  const m = taper(...n);
  pad.shape(m, P.steel, [[P.steelSh, lee(m, 0.8, 1)]], 0.5 * pad.k);
  if (fine(pad)) for (const [x, y, r] of n.slice(1, -1)) pad.spot(inOval(x, y, r * 0.55, r * 0.55), INK);
}
function hand(pad: InkPad, l: Limb, el: Pt, T: Joint) {
  if (l.hand === 'none') return;
  const [x, y] = l.ha,
    f = (...p: Node[]) => finger(pad, ...p.map(([a, b, r]): Node => [x + a, y + b, r])),
    j = at(l.ha, Math.atan2(l.ha[1] - el[1], l.ha[0] - el[0])),
    palm = (m: Mask) => {
      pad.shape(m, P.steel, [
        [P.steelSh, lee(m, 1.9, 1.7)],
        [P.steelHi, (a, b) => !m(a - 1.6, b - 1.4) && m(a - 0.5, b - 0.4)],
      ]);
    };
  if (l.hand === 'pinch') {
    // düğümü iki parmakla tutar; kalan üç parmak kibarca açık
    const [kx, ky] = T.p(-0.4, 6);
    f([1, 2.6, 1.7], [4.6, 4.8, 1.5], [7.8, 4, 1.2]);
    f([1, 1, 1.7], [5.2, 2, 1.5], [8.8, 0.8, 1.2]);
    palm(any(inOval(x - 1, y, 4.6, 4.3), j.limb([-7, 0, 3.4], [-1, 0, 3.8])));
    f([0.4, 0.6, 1.6], [3.6, 0.2, 1.5], [Math.min(7, kx - x), Math.max(-5, ky - y + 2.6), 1.2]);
    f([0, -2.2, 1.7], [3.4, -4.6, 1.5], [Math.min(6.8, kx - x), Math.max(-6.4, ky - y + 0.2), 1.25]);
    return;
  }
  if (l.hand === 'grip' || l.hand === 'fist') {
    palm(any(inOval(x, y, 5, 4.8), j.limb([-7, 0, 3.4], [-1, 0, 3.8])));
    for (let i = 0; i < 4; i++) f([1.4, -3.5 + i * 2.35, 1.35], [4.8, -3.3 + i * 2.35, 1.25]);
    if (l.hand === 'grip') f([-1, -3.6, 1.6], [2.4, -5.2, 1.4], [4.6, -4.8, 1.15]);
    return;
  }
  // avuç yukarı: "buyurun"
  f([-1, -1, 1.8], [-3, -4.4, 1.6], [-3.2, -7.6, 1.2]);
  f([3, 0.4, 1.7], [7, -1, 1.5], [10.4, -4, 1.15]);
  palm(any(inOval(x, y + 0.4, 5.2, 3.7), j.limb([-7, 0, 3.4], [-1, 0, 3.6])));
  f([2.4, 1.2, 1.7], [6.8, 1.2, 1.5], [11, -0.6, 1.15]);
  f([1.4, 2.6, 1.7], [5.4, 3.4, 1.5], [9.4, 2.6, 1.15]);
}

/** Konuşma balonu: kutu, kuyruk, üç nokta (`dot` yanan ve zıplayan; 3 hepsi). `pale`: saçılan balon. */
function bubble(
  pad: InkPad,
  x: number,
  y: number,
  w: number,
  h: number,
  dot: number,
  L: Lit,
  o: { tail?: number; pale?: boolean; lw?: number } = {},
) {
  const t = o.tail ?? -1,
    r = Math.min(2, h * 0.24),
    [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2],
    n = h * 0.4,
    tx = x + t * w * 0.2,
    m = any(
      inPoly([
        [x0 + r, y0],
        [x1 - r, y0],
        [x1, y0 + r],
        [x1, y1 - r],
        [x1 - r, y1],
        [x0 + r, y1],
        [x0, y1 - r],
        [x0, y0 + r],
      ]),
      inPoly([
        [tx - n * 0.7, y1 - 0.6],
        [tx + n * 0.7, y1 - 0.6],
        [tx + t * n * 0.9, y1 + n],
      ]),
    ),
    [base, sh, hi] = o.pale ? ['#e4f1fb', '#a9c9e8', P.white] : [L.c, L.d, L.p],
    e = Math.min(1, h * 0.14);
  pad.shape(
    m,
    base,
    [
      [sh, (a, b) => b > y1 - e || (a > x1 - e && b > y0 + r)],
      [hi, (a, b) => b < y0 + e && a < x1 - r],
    ],
    o.lw,
  );
  // noktalar tam piksel
  const k = pad.k,
    s = Math.max(1, Math.round((w * k) / 9.5)),
    gap = Math.max(s + 1, Math.round((w * k) / 4.6)),
    X = Math.round(x * k - (gap * 2 + s) / 2),
    Y = Math.round(y * k - s / 2);
  for (let i = 0; i < 3; i++) {
    const on = i === dot || dot === 3,
      c = on ? (o.pale ? BEDO_INK_LIT.calm.d : P.white) : o.pale ? P.navy : L.k,
      up = i === dot ? Math.max(1, s >> 1) : 0;
    for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) pad.px(c, X + i * gap + u, Y + v - up);
  }
}

// ---------- gövde
function torso(pad: InkPad, r: BedoRig, T: Joint, L: Lit) {
  const len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    big = fine(pad),
    pl = (c: string, on: string[] | undefined, ...n: Node[]) => pad.spot(T.limb(...n), c, on),
    body = T.poly(
      [-8, -4],
      [-18, -1.6],
      [-23.4, 3.4],
      [-23, 11],
      [-19.6, 20],
      [-17.8, len - 9],
      [-19.8, len + 8.4],
      [-8, len + 11],
      [0.6, len + 9.8],
      [9, len + 11],
      [19.8, len + 8.4],
      [17.8, len - 9],
      [19.6, 20],
      [23, 11],
      [23.4, 3.4],
      [18, -1.6],
      [8, -4],
    );
  pad.shape(body, P.suit, [
    [P.suitSh, T.m((u, v) => u > 11.6 - Math.sin(v * 0.16) * 1.8)],
    [P.suitHi, T.soft([-20.6, 2.4], [-15.6, -0.6], [-14.4, 3], [-17.4, 8], [-21, 8.4])],
    [P.suitHi, T.limb([-17.4, len - 7, 0.4], [-18.6, len + 5.6, 0.6])],
    [L.c, (x, y) => lee(body, 0.9, 0)(x, y) && T.m((u, v) => u > 12 && v > len - 5 && v < len + 5)(x, y)],
  ]);
  const on = [P.suit, P.suitHi];
  pl(P.suitSh, on, [-19, 14, 0.3], [-14.6, 18, 1], [-11.6, 18.4, 0.3]);
  pl(P.suitSh, on, [-17.6, len - 9.6, 0.3], [-12.6, len - 7.6, 0.9], [-8.6, len - 7.6, 0.3]);

  // ön kapanış, cep kapakları, tek düğme
  pl(INK, undefined, [1, 25, 0.5], [1.6, len, 0.5], [-1.4, len + 10, 0.5]);
  if (big)
    for (const [a, b] of [
      [-16, -7],
      [7.4, 16],
    ])
      pad.shape(T.poly([a, len + 0.2], [b, len + 0.8], [b, len + 2.6], [a, len + 2]), P.lap, [], 1);
  for (const v of [28.6, 35])
    if (v < len + 5)
      pad.shape(T.m(inOval(4, v, 1.2, 1.2)), P.steel, [[P.steelSh, T.m(box(4, 6, v, v + 2))]], big ? 1 : 0);
  // gömlek
  const sh = T.poly([-8, -5], [8, -5], [5, 12], [0.8, 26], [-4, 12]);
  pad.shape(sh, P.shirt, [[P.shirtSh, T.m((u, v) => u > 2.6 || v < 1)]], big ? 1 : 0);
  // yakanın içinde boynun ilk bilezikleri
  pad.shape(T.poly([-6.4, -9], [6.8, -9], [6, 3], [0.6, 7], [-5, 3]), P.dark, [], big ? 1 : 0);
  for (const v of [-6.4, -2.4, 1.6]) {
    const w = 6.6 - Math.max(0, v) * 0.5;
    pad.shape(
      T.poly([-w, v - 1.1], [w, v - 1.1], [w, v + 1.1], [-w, v + 1.1]),
      P.steel,
      [
        [P.steelSh, T.m((u) => u > 1.8)],
        [P.steelHi, T.m((u) => u > -4.4 && u < -2)],
      ],
      big ? 1 : 0,
    );
  }
  const tie = () => {
    const s = r.tie.map((p) => T.p(...p)),
      w = r.out ? [1.7, 3, 3.9, 4.3, 0.4] : [1.7, 2.8, 3.2, 1.2],
      t = inPoly(ribbon(s, w));
    pad.shape(t, P.tie, [
      [P.tieSh, lee(t, 1.8, 0.8)],
      [P.tieHi, (x, y) => !t(x - 1.5, y - 0.6) && t(x - 0.5, y)],
    ]);
  };
  if (!r.out) tie();
  // yakalar
  const lf = T.poly(
      [-7.4, -5],
      [-13, -2],
      [-16, 7.6],
      [-11.4, 8.4],
      [-13, 12],
      [0.8, 27],
      [-3.6, 13],
      [-6, 4],
    ),
    rt = T.poly([7.4, -5], [13, -2], [16, 7.6], [11.6, 8.4], [13.4, 12], [1.2, 27], [4.6, 13], [6.6, 4]);
  pad.shape(lf, P.lap, [
    [P.lapSh, lee(lf, 1.5, 1.3)],
    [P.lapHi, (x, y) => !lf(x - 1, y - 0.3)],
  ]);
  pad.shape(rt, P.lap, [[P.lapSh, T.m((u, v) => u + v * 0.34 > 12.6)]]);
  // gömlek yakası, düğüm
  const cl = T.poly([-8.6, -8], [-3.4, -3], [-1.8, 4], [-7.4, 7.6], [-10.6, 0]),
    cr = T.poly([8.4, -8], [3.6, -3], [2, 4], [7.6, 7.6], [11, 0]);
  pad.shape(cl, P.shirt, [[P.shirtSh, lee(cl, 0.4, 1.5)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2.2, 1.2)]]);
  if (r.out) tie();
  const kn = T.poly([-3.4, 2.2], [3.6, 2.2], [2.5, 8.2], [-1.9, 8.2]);
  pad.shape(kn, P.tie, [
    [P.tieSh, lee(kn, 1.6, 1)],
    [P.tieHi, T.poly([-3, 2.6], [-1, 2.6], [-1, 5.4], [-2, 5.4])],
  ]);
  // rozet: yakada konuşma balonu
  bubble(pad, ...T.p(14.6, 15.4), 11, 6.8, r.dot, L, { lw: big ? 1 : undefined });
}

// ---------- baş
/** Göz yarıkları (yerel): uzak (solda) ve yakın. */
const SLITS: [number, number][] = [
  [-15.4, -9.6],
  [-6.6, 3.4],
];
function eyesOf(pad: InkPad, h: Joint, e: Eyes, L: Lit) {
  const slit = ([a, b]: [number, number], v0: number, v1: number, hot: number) => {
    const m = h.poly(
        [a, v0 + 0.5],
        [a + 0.6, v0],
        [b - 0.6, v0],
        [b, v0 + 0.5],
        [b, v1 - 0.5],
        [b - 0.6, v1],
        [a + 0.6, v1],
        [a, v1 - 0.5],
      ),
      q = hot > 1 ? 0.8 : 1.1;
    pad.shape(
      m,
      hot ? L.c : L.d,
      hot
        ? [
            [L.p, h.m(box(a + q * 0.6, b - q * 0.6, v0 + q * 0.6, v1 - q * 0.6))],
            [L.hi, h.m(box(a + q * 1.4, b - q * (hot > 1 ? 1.4 : 3), v0 + q * 1.2, v1 - q * 1.2))],
          ]
        : [],
      0,
    );
  };
  if (typeof e === 'object') {
    // uyanış: ince çizgi → açık yarık; önce uzak göz, sonra yakın
    SLITS.forEach((s, i) => {
      const lv = Math.min(2, Math.max(0, e.boot - i));
      if (lv > 1) slit(s, -2.8, 2, 1);
      else {
        slit(s, -1, 0.6, 0);
        if (lv) pad.spot(h.m(box(s[0] + 0.5, s[1] - 0.5, -0.8, 0.4)), L.p, [L.d]);
      }
    });
    return;
  }
  for (const s of SLITS)
    if (e === 'blink') slit(s, 0.2, 1.6, 0);
    else if (e === 'low') slit(s, -1.4, 1.9, 1);
    else if (e === 'blaze') slit(s, -3.6, 2.6, 2);
    else slit(s, -2.8, 2, 1);
}
/** Hoparlör ağız: koyu panelde şaşırtmalı delikler; ses ortadan yana yanar. Bitişik beyaz sıra yok (diş gibi okunmaz). */
function speaker(pad: InkPad, h: Joint, r: BedoRig, L: Lit) {
  const [a, b, c, d] = [-12, 0.4, 9.8, 16.2 + r.jaw],
    big = fine(pad),
    e = 1;
  pad.shape(
    h.poly([a + e, c], [b - e, c], [b, c + e], [b, d - e], [b - e, d], [a + e, d], [a, d - e], [a, c + e]),
    P.dark,
    [[P.darkHi, h.m((_, v) => v > d - 0.7)]],
    big ? 1 : 0,
  );
  const uv = quadUv([h.p(a, c), h.p(b, c), h.p(b, d), h.p(a, d)]),
    k = pad.k,
    q = [h.p(a, c), h.p(b, c), h.p(b, d), h.p(a, d)],
    lo = [0, 1].map((i) => Math.floor(Math.min(...q.map((p) => p[i])) * k)),
    hi = [0, 1].map((i) => Math.ceil(Math.max(...q.map((p) => p[i])) * k)),
    ox = Math.round(h.p(-6, 13)[0] * k),
    oy = Math.round(h.p(-6, c)[1] * k),
    n = big ? 3 : 2,
    dot = big ? 2 : 1,
    pad2 = big ? 1.1 : 0.9;
  for (let y = lo[1]; y <= hi[1]; y++)
    for (let x = lo[0]; x <= hi[0]; x++) {
      const p = uv((x + 0.5) / k, (y + 0.5) / k);
      if (!p) continue;
      const u = a + p[0] * (b - a),
        v = c + p[1] * (d - c);
      if (u < a + pad2 || u > b - pad2 || v < c + pad2 || v > d - pad2) continue;
      const row = Math.floor((y - oy + 300 * n) / n),
        X = (((x - ox + (row % 2) * (n >> 1)) % n) + n) % n,
        Y = (((y - oy) % n) + n) % n;
      if (X >= dot || Y >= dot) continue;
      const m = Math.abs(u + 5.8),
        w = r.say * 6.8 * (1 - 0.28 * ((row + r.dot) % 3));
      pad.px(r.say <= 0 || m > w ? P.hole : m < w * 0.5 ? L.p : L.c, x, y);
    }
}
function headOf(pad: InkPad, r: BedoRig, L: Lit) {
  const h = scaled(r.head, r.nod, r.k),
    big = fine(pad),
    j = r.jaw,
    b = r.brow,
    ln = (c: string, on: string[] | undefined, ...n: Node[]) => pad.spot(h.limb(...n), c, on);
  // kafatası kabuğu: tepe + ense
  const sk = any(inOval(1, -3, 17, 17), inOval(6.6, 7, 11, 9.8));
  pad.shape(h.m(sk), P.shell, [
    [P.shellSh, h.m((u, v) => lee(sk, 6, 2.4)(u, v) || (v > 8 && u > 6))],
    [P.shellHi, h.soft([-3, -17.4], [4, -18.4], [9, -16.4], [11, -13.6], [5, -15.4])],
    [L.c, h.m((u, v) => u > 8 && lee(sk, 1, -0.1)(u, v))],
  ]);
  const sh = [P.shell, P.shellSh, P.shellHi];
  if (big) {
    // panel ek yerleri, vidalar, ense ızgarası
    ln(INK, sh, [5, -19, 0.4], [8, -13.4, 0.4], [17, -11.6, 0.4]);
    ln(INK, sh, [8, -13.4, 0.4], [9.6, -7, 0.4]);
    ln(INK, sh, [6, 13.8, 0.4], [12, 11.4, 0.4], [16, 8.6, 0.4]);
    for (const [u, v] of [
      [10.8, -15],
      [13.6, -9.4],
    ])
      ln(P.shellHi, sh, [u, v, 0.55], [u + 0.1, v, 0.55]);
  } else ln(INK, sh, [6, -17, 0.5], [9, -12, 0.5], [16, -11, 0.5]);

  // yüz plakası: alından çeneye tek parça açık maske
  const mp = inPoly([
      [-15.4, -6],
      [-13.6, -11.6],
      [-9, -15.6],
      [-3, -17.8],
      [2, -16.6],
      [4.6, -11],
      [5.6, -3],
      [6.8, 5],
      [6.4, 13],
      [4.6, 18 + j],
      [1.4, 20.2 + j],
      [-10.4, 20.2 + j],
      [-13.6, 18 + j],
      [-15, 12.4],
      [-16.2, 7.4],
      [-16, 3],
    ]),
    mk = [P.mask, P.maskSh, P.maskHi];
  pad.shape(h.m(mp), P.mask, [
    [
      P.maskSh,
      h.m((u, v) => (v < 6 ? u > 1.4 : u > 1.8 + (v > 17 + j ? -9 : 0)) || (v > 4 && v < 6) || v > 18.4 + j),
    ],
    [P.maskHi, h.soft([-12.6, -10.4], [-9, -14.2], [-6.6, -14.6], [-8.6, -10.8])],
    [P.maskHi, h.soft([-14.6, 7.4], [-12.6, 7], [-12.8, 14], [-13.8, 13])],
  ]);
  if (big) {
    ln(P.seam, mk, [-9.4, -16, 0.3], [-9.8, -10, 0.3]);
    ln(P.seam, mk, [6.4, 6.6, 0.35], [3, 9, 0.35], [2.8, 16 + j, 0.35], [4, 18.4 + j, 0.35]);
    ln(P.seam, mk, [-5.6, 17.8 + j, 0.3], [-5.6, 20 + j, 0.3]);
    for (const v of [10.4, 12.6, 14.8]) ln(INK, mk, [4.2, v + 0.2, 0.35], [5.8, v - 0.2, 0.35]);
    for (const [u, v] of [
      [-13.4, 16],
      [1.4, 8],
      [2.6, -9.6],
    ])
      ln(P.seam, mk, [u, v, 0.45], [u + 0.1, v, 0.45]);
  }
  // alın paneli: durum ışığı
  pad.shape(h.poly([-5.2, -14.6], [0.8, -14.6], [1.8, -11.8], [-5.8, -11.8]), P.dark, [], big ? 1 : 0);
  ln(L.c, undefined, [-3, -13.2, 0.8], [-1, -13.2, 0.8]);
  ln(L.hi, undefined, [-2.6, -13.4, 0.35], [-2, -13.4, 0.35]);

  // kaş plakaları: iki düz çubuk, birlikte iner kalkar (hiç çatılmaz)
  for (const [a, d] of [
    [-15, -9.8],
    [-6.4, 5.4],
  ])
    pad.shape(
      h.poly([a, -9.8 - b], [d, -9.8 - b], [d + 0.3, -7.8 - b], [a - 0.3, -7.8 - b]),
      P.dark,
      [[P.darkHi, h.m((_, v) => v < -9 - b)]],
      big ? 1 : 0,
    );

  // göz bandı: tek parça koyu cam, üst kenarda ışık, çapraz yansıma
  pad.shape(
    h.poly(
      [-17.6, -4.6],
      [-15.4, -5.6],
      [6.4, -5.6],
      [8.6, -3.8],
      [8.6, 2.4],
      [6.8, 4.2],
      [-16, 4.2],
      [-17.8, 2.8],
    ),
    P.dark,
    [
      [P.darkHi, h.m((u, v) => v < -4.7 && u < 5)],
      [P.darkHi, h.m((u, v) => v < 0 && (u + v * 0.9 + 40) % 13 < 1.3)],
    ],
  );
  eyesOf(pad, h, r.eyes, L);
  // tam güçte bandın ışığı maskeye vurur
  if (r.eyes === 'blaze') pad.spot(h.m(box(-15.4, 5.4, 4.6, 6)), L.p, [P.mask, P.maskSh, P.maskHi]);

  speaker(pad, h, r, L);

  // kulak diski: çelik kasa, ışık halkası, göbek
  const ring = (a: number, d: number) => h.m(inOval(12.4, 0.6, a, d)),
    out = h.m(inOval(12, 0.6, 7.4, 8));
  pad.shape(out, P.shell, [
    [P.shellSh, lee(out, 2.4 * r.k, 1.6 * r.k)],
    [P.shellHi, (x, y) => !out(x - 1.6 * r.k, y - 1.4 * r.k)],
  ]);
  pad.shape(
    ring(5.4, 6),
    P.dark,
    [
      [L.c, (x, y) => ring(4.8, 5.4)(x, y)],
      [
        r.eyes === 'blaze' ? L.hi : L.p,
        (x, y) => ring(4.8, 5.4)(x, y) && h.m((u, v) => u - 12.4 + (v - 0.6) < -1)(x, y),
      ],
      [P.dark, ring(3.4, 4)],
    ],
    big ? 1 : 0,
  );
  pad.shape(
    ring(2.5, 2.9),
    P.steel,
    [
      [P.steelSh, h.m((u, v) => u - 12.4 + (v - 0.6) > 1)],
      [P.steelHi, h.m(inOval(11.6, -0.6, 0.8, 0.8))],
    ],
    big ? 1 : 0,
  );
}

// ---------- figür
export function drawBedo(r: BedoRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S),
    L = r.rage ? BEDO_INK_LIT.rage : BEDO_INK_LIT.calm,
    T = at(r.chest, r.tilt),
    s = BEDO_INK_BONES.shoulder;
  r.under?.(pad, L);
  leg(pad, [r.hip[0] + 8, r.hip[1] + 3], r.legR[0], r.legR[1], 1, L, true);
  leg(pad, [r.hip[0] - 8, r.hip[1] + 3], r.legL[0], r.legL[1], -1, L);
  const arm = (o: Pt, l: Limb, right: boolean) => {
      const el = elbow(o, l);
      if (l.back) hand(pad, l, el, T);
      sleeve(pad, o, l, el, right, L);
      if (!l.back) hand(pad, l, el, T);
    },
    [oL, oR] = [T.p(-s, 5.6), T.p(s, 5.6)],
    over = r.k > 1.1;
  if (r.R.back) arm(oR, r.R, true);
  if (r.L.back) arm(oL, r.L, false);
  neckOf(pad, r.neck, 6.8, 6.2 * Math.sqrt(r.k), L, r.pulse);
  torso(pad, r, T, L);
  if (!r.R.back) arm(oR, r.R, true);
  // uzanan baş gövdenin ve düğümdeki elin önünde; dururken el başın altında, öndedir
  if (!over) headOf(pad, r, L);
  if (!r.L.back) arm(oL, r.L, false);
  if (over) headOf(pad, r, L);
  if (r.bub) bubble(pad, ...r.bub.at, 16, 10.6, r.bub.dot, L);
  return pad;
}

// ---------- pozlar (iskelet `bedo-entrance.ts` ile aynı)
const FOOT = 134;
/** Bekleyiş: dimdik, bir el düğümde, öbürü arkada. `boot`: bandın uyanışı. */
const prep = (f: number, boot: number): BedoRig => ({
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
    [51, FOOT],
  ],
  legR: [
    [73, 114],
    [76, FOOT],
  ],
  dot: f,
});
/** Baş yükselirken arkasında kalan ışık şeritleri. */
const rise = (xs: number[], top: number, bot: number) => (pad: InkPad, L: Lit) => {
  xs.forEach((x, i) => {
    const y0 = top + ((i * 5) % 7),
      y1 = bot - ((i * 11) % 13),
      m = taper([x, y0, 0.95], [x, y1, 0.4]);
    pad.shape(
      m,
      L.c,
      [
        [L.p, (_, y) => y < y0 + (y1 - y0) * 0.62],
        [L.hi, (_, y) => y < y0 + (y1 - y0) * 0.3],
      ],
      0,
    );
  });
};
const DRAW: BedoRig[] = [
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
    under: rise([39, 46, 76, 83], 34, 62),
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
      [51, FOOT],
    ],
    legR: [
      [76, 117],
      [76, FOOT],
    ],
    under: rise([44, 51, 81, 88], 26, 66),
  },
];
/** Donan poz: gövde yerinde, baş kameranın dibinde. `f` 1–2 rüzgâr, ses seviyesi, balon noktası. */
const hit = (f: number): BedoRig => ({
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
  R: { el: [92, 92], ha: [90, 76], hand: 'palm', keep: true },
  legL: [
    [52, 116],
    [47, FOOT],
  ],
  legR: [
    [75, 116],
    [80, FOOT],
  ],
  dot: f,
  pulse: f,
});
/** VS duruşu: el düğümde, "yazıyor…" balonu başın sağ üstünde. Sol yan ad plakasının. */
const vs = (say: number, jaw: number, eyes: Eyes, f: number): BedoRig => ({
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
/** Öfke: aynı yüz, kırmızı ışık; baş öne uzanır, omuzlar yükselir, el kravatı bırakıp yumruk olur. */
const mad = (say: number, jaw: number, f: number): BedoRig => ({
  ...vs(say, jaw, 'blaze', f),
  chest: [62, 62],
  tilt: 0.03,
  head: [50, 36],
  nod: -0.12,
  neck: [
    [62, 65],
    [60, 57],
    [55, 48],
  ],
  brow: -0.8,
  L: { el: [30, 84], ha: [36, 100], hand: 'fist' },
  rage: true,
  pulse: f,
});

const RIGS: Record<string, () => BedoRig> = {
  prep0: () => prep(0, 1),
  prep1: () => prep(1, 2),
  prep2: () => prep(2, 3),
  draw0: () => DRAW[0],
  draw1: () => DRAW[1],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  vs0: () => vs(0.6, 1, 'on', 0),
  vs1: () => vs(1, 3, 'on', 1),
  vs2: () => vs(0, 0, 'low', 2),
  vs3: () => vs(0, 0, 'blink', 0),
};
/** `BEDO_ENTRANCE.frames` ile aynı 12 anahtar, 240×280. */
export const BEDO_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawBedo(r()), 2)]),
);
/** Ek: öfkeli VS duruşu (kırmızı ışık, öne çöken gövde; bant ve hoparlör aynı). Bugünkü sette karşılığı yok. */
export const BEDO_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawBedo(mad(0, 0, 2)), 2),
  mad1: () => finish(drawBedo(mad(1, 3, 1)), 2),
};

/** Saçılan "yazıyor…" balonu (21×21 birim, 42×42 px): noktalar yürür, şişer, patlar, minik balonla yeniden başlar. */
const pop = (i: number) => (): InkFrame => {
  const pad = bossPad(21, 21, 2),
    L = BEDO_INK_LIT.calm,
    m = 10.5;
  if (i < 4)
    bubble(pad, m, 9, i === 3 ? 16 : 14, i === 3 ? 12 : 10, i, L, { tail: i & 1 ? 1 : -1, pale: true });
  else if (i === 4) {
    const star = (k: number) =>
      inPoly(
        Array.from({ length: 16 }, (_, n): Pt => {
          const t = (n / 16) * Math.PI * 2 + 0.2,
            q = (n & 1 ? 5.4 : 9) * k;
          return [m + Math.cos(t) * q, m + Math.sin(t) * q];
        }),
      );
    pad.shape(star(1), '#a9c9e8', [
      ['#e4f1fb', star(0.86)],
      [P.white, star(0.62)],
    ]);
    for (let n = 0; n < 3; n++)
      for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) pad.px(L.d, 13 + n * 7 + u, 20 + v);
  } else bubble(pad, m, 10, 9, 7, 3, L, { pale: true });
  return pad.frame(0, [0, 0]);
};
export const BEDO_INK_PROPS = Array.from({ length: 6 }, (_, i) => pop(i));
/** Motorun `ENTRANCES.bedo` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan balon `prop.px` 2. */
export const BEDO_INK_ENTRANCE = {
  ...inkEntrance(BEDO_ENTRANCE, BEDO_INK_FIGURE),
  prop: { ...BEDO_ENTRANCE.prop, frames: BEDO_INK_PROPS, px: 2 },
};
