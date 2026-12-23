import {
  at,
  bossPad,
  fillQuad,
  finish,
  inkEntrance,
  INK,
  lerp,
  reach,
  stamp,
  taper,
  type Joint,
  type Node,
  type Quad,
} from './boss-ink-kit';
import type { Pt } from './cel';

import { IK_ENTRANCE } from './ik-entrance';
import { any, inLimb, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * İK, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı kişi, aynı hareket:
 * iskelet ve kare sırası `ik-entrance.ts` ile birebir, tuval iki katı (240×280; ayak tabanı 268). Kimlik: yüksek topuz,
 * koyu ince çerçeve + altın gözlük zinciri, hiç bozulmayan nazik gülümseme, mor ceket + bej gömlek, dev kırmızı kalem,
 * performans formu (3/5 yıldız, çan eğrisi; yazı yok). Sağ kenar ışığı boss'un moru. `S` 1 ile aynı iskeletten büst çıkar.
 */
export const IK_INK_PAL = {
  skin: '#eaab84',
  skinSh: '#c07a5c',
  skinHi: '#ffd9b4',
  lid: '#f3bd98',
  nose: '#8f4b3c',
  hair: '#6a4026',
  hairSh: '#3d2214',
  hairHi: '#a86e42',
  suit: '#6243a0',
  suitSh: '#3e2670',
  suitHi: '#9474d2',
  lap: '#432873',
  lapSh: '#2b194d',
  lapHi: '#7352b4',
  shirt: '#f8f0de',
  shirtSh: '#cbb8a4',
  pants: '#332a52',
  pantsSh: '#211a38',
  pantsHi: '#52467a',
  farSh: '#17122a',
  shoe: '#8f2b40',
  shoeSh: '#561828',
  shoeHi: '#dc7c80',
  pen: '#e83a54',
  penSh: '#ab1f3a',
  penHi: '#ff8a90',
  cap: '#383346',
  capSh: '#221e2e',
  capHi: '#7a7392',
  gold: '#e6b422',
  goldSh: '#8f5f14',
  goldHi: '#ffe99a',
  wood: '#a06f3e',
  woodSh: '#6a4322',
  woodHi: '#d8a86c',
  steel: '#d6dde8',
  steelSh: '#8a94ab',
  paper: '#fbf7ec',
  paperSh: '#d2c9c0',
  text: '#aaa0a6',
  bell: '#cdbcf2',
  frame: '#1f1a2e',
  frameHi: '#6a5c92',
  lip: '#c4485a',
  mouth: '#4a0d18',
  tongue: '#d8606a',
  rim: '#b98cff',
  iris: '#7a4426',
  white: '#ffffff',
} as const;
const P = IK_INK_PAL;
const W = 120,
  H = 140,
  PEN_L = 58;
/** Ölçüler (birim). Baş boyu tepe–çene 33; kollar her karede aynı; dört parmak birden 0,23 baş. */
export const IK_INK_BONES = { head: 33, upper: 18.5, fore: 17.5, palm: 7.6, shoulder: 15 };

type Eyes = 'calm' | 'wide' | 'glare' | 'blink';
type Mouth = 'smile' | 'talk' | 'wide' | 'grin';
interface Limb {
  el: Pt;
  ha: Pt;
  back?: boolean;
  /** ön kol izleyiciye dönük: dirsek verildiği yerde kalır */
  keep?: boolean;
}
export interface IkRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  brow: number;
  /** rüzgâr: etek, zincir ve ense teli sağa savrulur (0..1) */
  wind: number;
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  pen: { by: 'L' | 'R'; a: number; grip: number; twirl?: boolean };
  board: { at: Pt; tilt: number };
  /** yalın büst: kalem ve klasör yok */
  items?: boolean;
  under?(pad: InkPad): void;
  /** başın önünde, kalemin ve elin arkasında (çizgi) */
  mid?(pad: InkPad): void;
}

const fine = (pad: InkPad) => pad.k > 1;
const dirOf = (deg: number): Pt => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
/** `m` içindeki her pikseli `f` rengine boyar */
function paint(pad: InkPad, m: Mask, f: (x: number, y: number) => string | null) {
  for (let y = 0; y < pad.h; y++)
    for (let x = 0; x < pad.w; x++) {
      const u = (x + 0.5) / pad.k,
        v = (y + 0.5) / pad.k,
        c = m(u, v) && f(u, v);
      if (c) pad.px(c, x, y);
    }
}

// ---------- performans formu
const STAR = ['..x..', 'xxxxx', '.xxx.', '.x.x.'];
/** Form yüzü (u, v ∈ [0,1]; w, h birim): 5 yıldızın 3'ü dolu, çan eğrisi, üstü kırmızıyla çizilmiş satır. Yazı yok. */
function formAt(u: number, v: number, w: number, h: number): string {
  const x = u * w,
    y = v * h,
    px = Math.floor((x - (w - 18.5) / 2) * 2),
    py = Math.floor((y - h * 0.09) * 2),
    k = Math.floor(px / 8);
  if (k >= 0 && k < 5 && STAR[py]?.[px - k * 8] === 'x')
    return k < 3 ? (py < 1 ? P.goldHi : P.gold) : P.paperSh;
  const cu = (u - 0.5) / 0.17,
    top = 0.55 - 0.24 * Math.exp(-cu * cu * 0.9);
  if (u > 0.1 && u < 0.9 && v < 0.57 && v > top - 0.5 / h)
    return v < top + 0.5 / h || v > 0.57 - 0.5 / h ? P.suit : P.bell;
  if (Math.abs(y - (0.72 - (u - 0.5) * 0.1) * h) < 0.55 && u > 0.08 && u < 0.94) return P.pen;
  for (const [r, e] of [
    [0.67, 0.88],
    [0.77, 0.74],
    [0.87, 0.82],
  ])
    if (Math.abs(y - r * h) < 0.5 && u > 0.12 && u < e) return P.text;
  return x > w - 1 || y > h - 1 ? P.paperSh : P.paper;
}

// ---------- çizgi: eğri `ik-entrance.ts` ile aynı
const L0: Pt = [57, 2],
  LC: Pt = [16, 40],
  L1: Pt = [20, 131];
const tOf = (y: number) => {
  const a = L0[1] - 2 * LC[1] + L1[1],
    b = 2 * (LC[1] - L0[1]),
    q = b * b - 4 * a * (L0[1] - y);
  return q < 0 ? -1 : (-b + Math.sqrt(q)) / (2 * a);
};
const xOf = (t: number) => (1 - t) ** 2 * L0[0] + 2 * t * (1 - t) * LC[0] + t * t * L1[0];
/** çizgiye işaretli dik uzaklık (+ sağ) */
function offLine(x: number, y: number) {
  const t = Math.max(0, Math.min(1, tOf(y))),
    dx = 2 * (1 - t) * (LC[0] - L0[0]) + 2 * t * (L1[0] - LC[0]),
    dy = 2 * (1 - t) * (LC[1] - L0[1]) + 2 * t * (L1[1] - LC[1]);
  return ((x - xOf(t)) * dy) / Math.hypot(dx, dy);
}
/** Kırmızı mürekkep darbesi: üst ucu üç tel, ortası dolgun, sağ kenarı koyu, içinde iki kuru fırça izi. */
function stroke(pad: InkPad, to: number, w: number) {
  const k = (x: number, y: number) => {
      const t = tOf(y);
      if (t < 0.02 || t > to) return 9;
      return offLine(x, y) / (w * Math.min(1, 0.24 + t * 2.4) * (t > 0.6 ? 1 - (t - 0.6) * 1.5 : 1));
    },
    m: Mask = (x, y) => {
      const e = k(x, y),
        t = tOf(y);
      if (Math.abs(e) > 1) return false;
      return !((Math.abs(e + 0.42) < 0.13 && t < 0.16) || (Math.abs(e - 0.36) < 0.13 && t < 0.11));
    };
  pad.shape(m, P.pen, [
    [P.penSh, (x, y) => k(x, y) > 0.45],
    [P.penHi, (x, y) => Math.abs(k(x, y) + 0.5) < 0.16 && tOf(y) > 0.3 && tOf(y) < 0.66],
    [P.penHi, (x, y) => Math.abs(k(x, y) + 0.02) < 0.09 && tOf(y) > 0.24 && tOf(y) < 0.44],
  ]);
}
/** Havada uçan form; `gap` ≥ 0 ise çizgiden ikiye ayrılmış (kesik kenar kırmızı). */
function sheet(pad: InkPad, o: Pt, a: number, w: number, h: number, gap: number) {
  const S = at(o, a),
    halves: [number, Pt, number][] =
      gap < 0
        ? [[0, [0, 0], 0]]
        : [
            [-1, [-gap * 0.6, gap * 0.6], -0.045 * gap],
            [1, [gap * 0.75, -gap * 0.35], 0.03 * gap],
          ];
  for (const [side, off, tw] of halves) {
    const p: Pt = [o[0] + off[0], o[1] + off[1]],
      s = Math.sin(a + tw),
      c = Math.cos(a + tw),
      from = (x: number, y: number): Pt => [
        (x - p[0]) * c + (y - p[1]) * s,
        -(x - p[0]) * s + (y - p[1]) * c,
      ],
      cut = (x: number, y: number) => {
        const [u, v] = from(x, y);
        return side ? offLine(...S.p(u, v)) * side : 9;
      },
      m: Mask = (x, y) => {
        const [u, v] = from(x, y);
        return Math.abs(u) < w / 2 && Math.abs(v) < h / 2 && cut(x, y) > 0;
      };
    pad.shape(m, P.paper);
    paint(pad, m, (x, y) => {
      const [u, v] = from(x, y),
        e = cut(x, y);
      return e < 0.8 ? P.penSh : e < 1.7 ? P.pen : formAt(u / w + 0.5, v / h + 0.5, w, h);
    });
  }
}
const SHEETS: { y: number; dx: number; a: number }[] = [
  { y: 20, dx: -1, a: -0.26 },
  { y: 60, dx: 3, a: 0.1 },
];
const forms = (pad: InkPad, gap: number, lift = 0) =>
  SHEETS.forEach((s, i) =>
    sheet(pad, [xOf(tOf(s.y)) + s.dx, s.y + lift * (i ? 1 : -0.4)], s.a + lift * 0.012, 23, 28, gap),
  );
const drops = (pad: InkPad, k: number) => {
  for (const [dx, dy, r] of [
    [-8, -9, 2],
    [9, -5, 1.8],
    [-5, -17, 1.3],
    [15, -11, 1.3],
    [-11, -2, 1.4],
    [20, -4, 1.1],
  ]) {
    const x = L1[0] + dx * k,
      y = L1[1] + dy * k;
    pad.shape(inOval(x, y, r, r), P.pen, [[P.penHi, inOval(x - r * 0.4, y - r * 0.4, r * 0.4, r * 0.4)]], 1);
  }
};

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, far = false) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot,
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    shoe = inPoly(
      smooth([
        q(-5, -8),
        q(2, -8),
        q(6.4, -5.6),
        q(11.4, -3.6),
        q(12.6, -1),
        q(11.6, 0),
        q(-5, 0),
        q(-5.6, -3),
      ]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 2.6],
    [P.shoeHi, inLimb([q(4.4, -5), q(8, -3.7)], 0.6)],
  ]);
  const m = taper(
      [...hip, 8.4],
      [...lerp(hip, knee, 0.55), 7.6],
      [...knee, 6.4],
      [...lerp(knee, ank, 0.55), 5.6],
      [...ank, 5.3],
    ),
    base = far ? P.pantsSh : P.pants,
    sh = far ? P.farSh : P.pantsSh;
  pad.shape(m, base, [
    [sh, lee(m, 3.8, 1.2)],
    ...(far
      ? []
      : [[P.pantsHi, (a, b) => !m(a - 3, b - 1.4) && m(a - 1.4, b) && b < knee[1] + 8] as [string, Mask]]),
  ]);
  // ütü çizgisi + diz, paça kıvrımı
  const only = [base, P.pantsHi],
    pl = (...n: Node[]) => pad.spot(taper(...n), sh, only);
  pl([...lerp(hip, knee, 0.3), 0.4], [knee[0] + dir, knee[1], 0.5], [ank[0] + 1.6 * dir, ank[1], 0.4]);
  pl([knee[0] - 6, knee[1] + 1, 0.3], [knee[0] - 1, knee[1] + 3, 1.1], [knee[0] + 4, knee[1] + 1.8, 0.4]);
  pl([ank[0] - 5, ank[1] - 4, 0.3], [ank[0], ank[1] - 2.6, 0.9], [ank[0] + 4, ank[1] - 3.6, 0.4]);
}

/** Ceket kolu: iki yanda aynı boy (`reach`), dirsek kıvrımı, altın düğme, bej manşet. Dirseği döndürür. */
function sleeve(pad: InkPad, s: Pt, l: Limb, right: boolean): Pt {
  const el = l.keep ? l.el : reach(s, l.ha, l.el, IK_INK_BONES.upper, IK_INK_BONES.fore),
    cuff = taper([...lerp(el, l.ha, 0.6), 3.7], [...lerp(el, l.ha, 0.8), 3.5]);
  pad.shape(cuff, P.shirt, [[P.shirtSh, lee(cuff, 2, 1)]]);
  const m = taper(
    [...s, 6.6],
    [...lerp(s, el, 0.5), 5.9],
    [...el, 5.2],
    [...lerp(el, l.ha, 0.4), 4.7],
    [...lerp(el, l.ha, 0.66), 4.5],
  );
  pad.shape(m, P.suit, [
    [P.suitSh, lee(m, 3.4, 1.8)],
    [P.suitHi, (x, y) => !m(x - 2.6, y - 1.8) && m(x - 1, y - 0.6)],
    ...(right ? [[P.rim, lee(m, 1, 0)] as [string, Mask]] : []),
  ]);
  const only = [P.suit, P.suitHi],
    d = lerp(s, el, 0.68),
    pl = (...n: Node[]) => pad.spot(taper(...n), P.suitSh, only);
  pl([d[0] - 5, d[1] - 2, 0.3], [d[0], d[1] + 1, 1], [d[0] + 5, d[1], 0.4]);
  pl([el[0] - 5, el[1] - 0.4, 0.3], [el[0], el[1] + 1.6, 0.9], [el[0] + 4, el[1] + 0.6, 0.3]);
  if (fine(pad)) {
    const b = lerp(el, l.ha, 0.55);
    pad.shape(inOval(b[0] + 1.4, b[1] + 1, 0.9, 0.9), P.gold, [], 0);
  }
  return el;
}
const finger = (pad: InkPad, m: Mask, nail?: Mask) =>
  pad.shape(
    m,
    P.skin,
    [[P.skinSh, lee(m, 0.5, 0.9)], ...(nail ? [[P.lip, nail] as [string, Mask]] : [])],
    0.5 * pad.k,
  );

/** Kalem ekseninde kavrama: `palm` kalemin arkasında, `wrap` parmaklar önünden dolanır. */
function gripOf(h: Pt, deg: number, from: Pt) {
  const d = dirOf(deg),
    k = Math.hypot(h[0] - from[0], h[1] - from[1]) || 1,
    b: Pt = [(from[0] - h[0]) / k, (from[1] - h[1]) / k];
  let c: Pt = [d[1], -d[0]];
  if (c[0] * b[0] + c[1] * b[1] < 0) c = [-c[0], -c[1]];
  // bilek kalemle hizalıysa avuç kalemin sağ altında durur
  const q = (u: number, v: number): Pt => [h[0] + d[0] * u + c[0] * v, h[1] + d[1] * u + c[1] * v];
  return { q, b };
}
function palmBehind(pad: InkPad, h: Pt, deg: number, from: Pt) {
  const { q, b } = gripOf(h, deg, from),
    m = any(
      inPoly(smooth([q(-4, 1), q(4, 1), q(4.2, 5.6), q(2, 7.4), q(-2.4, 7.4), q(-4.2, 5.4)])),
      taper([...h, 3.2], [h[0] + b[0] * 7, h[1] + b[1] * 7, 2.9]),
    );
  pad.shape(m, P.skin, [[P.skinSh, lee(m, 1.8, 1)]]);
}
function fingersOver(pad: InkPad, h: Pt, deg: number, from: Pt) {
  const { q } = gripOf(h, deg, from);
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 2.05;
    finger(
      pad,
      taper([...q(u - 0.2, 5.6), 1], [...q(u, 1), 1.05], [...q(u + 0.2, -4), 0.85]),
      fine(pad) ? inOval(...q(u + 0.2, -4), 0.8, 0.8) : undefined,
    );
  }
  const th = taper([...q(3.6, 5.4), 1.5], [...q(5.4, 2.4), 1.25], [...q(6.2, -1), 0.95]);
  finger(pad, th, fine(pad) ? inOval(...q(6.2, -1), 0.8, 0.8) : undefined);
}
/** Kalem parmak ucunda döner: el açık, dört ince parmak yelpaze. */
function openHand(pad: InkPad, h: Pt, from: Pt) {
  const j = at(h, Math.atan2(h[1] - from[1], h[0] - from[0])),
    palm = any(
      j.soft([-10, -3.4], [-4, -4.2], [-2.6, 0], [-4, 4.2], [-10, 3.4]),
      j.limb([-14, 0, 2.9], [-8, 0, 3.4]),
    );
  pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 1.6, 1.2)]]);
  for (const [v, a, l] of [
    [-3.2, -0.42, 7],
    [-1.1, -0.12, 8.4],
    [1.1, 0.14, 8],
    [3.1, 0.42, 6.2],
  ])
    finger(
      pad,
      j.limb([-5, v, 1.2], [-5 + Math.cos(a) * l, v + Math.sin(a) * l, 0.95]),
      fine(pad) ? j.m(inOval(-5 + Math.cos(a) * l, v + Math.sin(a) * l, 0.8, 0.8)) : undefined,
    );
}
/** Dev kırmızı kalem: koyu başlık, altın halkalar ve klips, dolgun gövde, koyu koni, kırmızı uç. */
function pen(pad: InkPad, h: Pt, deg: number, grip: number) {
  const d = dirOf(deg),
    lit = d[1] * -0.5 - d[0] * -0.65 > 0 ? 1 : -1,
    // (s boy, o ışıklı yana)
    q = (s: number, o = 0): Pt => [
      h[0] + d[0] * (s - grip) + d[1] * o * lit,
      h[1] + d[1] * (s - grip) - d[0] * o * lit,
    ],
    o = (x: number, y: number) => ((x - h[0]) * d[1] - (y - h[1]) * d[0]) * lit,
    L = PEN_L,
    seg = (c: [string, string, string], ...p: Pt[]) =>
      pad.shape(inPoly(p.map(([s, v]) => q(s, v))), c[1], [
        [c[0], (x, y) => o(x, y) < -1.5],
        [c[2], (x, y) => o(x, y) > 1.7 && o(x, y) < 3],
      ]);
  seg([P.penSh, P.pen, P.penHi], [L - 5, 1.7], [L - 1.6, 1.2], [L - 0.8, 0], [L - 1.6, -1.2], [L - 5, -1.7]);
  seg([P.capSh, P.cap, P.capHi], [L - 14, 4.4], [L - 5, 2], [L - 5, -2], [L - 14, -4.4]);
  seg([P.capSh, P.cap, P.capHi], [2.4, 3], [3.4, 4], [8, 4.4], [8, -4.4], [3.4, -4], [2.4, -3]);
  seg([P.penSh, P.pen, P.penHi], [8, 4.8], [L - 14.6, 4.8], [L - 14.6, -4.8], [8, -4.8]);
  // parlama kırığı
  pad.spot(inLimb([q(14, 2.3), q(22, 2.3)], 0.5), P.white, [P.penHi]);
  // halkalar + klips
  for (const s of [8.8, L - 15.4])
    pad.shape(
      inPoly([q(s - 0.9, 5), q(s + 0.9, 5), q(s + 0.9, -5), q(s - 0.9, -5)]),
      P.gold,
      [
        [P.goldSh, (x, y) => o(x, y) < -1.8],
        [P.goldHi, (x, y) => o(x, y) > 1.6],
      ],
      0.5 * pad.k,
    );
  pad.shape(
    any(inLimb([q(10, -0.6), q(24, -0.6)], 0.8), inOval(...q(24, -0.6), 1.2, 1.2)),
    P.gold,
    [[P.goldHi, (x, y) => o(x, y) > -0.4]],
    0.5 * pad.k,
  );
}

const BW = 25,
  BH = 32;
/** Klasör: ahşap pano, çelik mandal, performans formu. */
function board(pad: InkPad, b: IkRig['board']) {
  const j = at(b.at, b.tilt),
    m = j.poly([-BW / 2, -BH / 2], [BW / 2, -BH / 2], [BW / 2, BH / 2], [-BW / 2, BH / 2]),
    w = BW - 4,
    h = BH - 6,
    paper: Quad = [
      j.p(-w / 2, 1 - h / 2),
      j.p(w / 2, 1 - h / 2),
      j.p(w / 2, 1 + h / 2),
      j.p(-w / 2, 1 + h / 2),
    ];
  pad.shape(m, P.wood, [
    [P.woodSh, lee(m, 1.2, 1.2)],
    [P.woodHi, (x, y) => !m(x - 0.8, y - 0.8)],
  ]);
  pad.shape(inPoly(paper), P.paper, [], 0.5 * pad.k);
  if (fine(pad)) fillQuad(pad, paper, (s, t) => formAt(s, t, w, h));
  else {
    // büst boyu: üç yıldız, tepe, kırmızı çizgi
    for (const u of [-6.5, -3.5, -0.5]) pad.spot(j.m(inOval(u, -7.5, 1, 1)), P.gold, [P.paper]);
    pad.spot(j.poly([-8, 3], [-3, 1], [0, -4], [3, 1], [8, 3]), P.bell, [P.paper]);
    pad.spot(j.limb([-8, 7.6, 0.6], [8, 6, 0.6]), P.pen, [P.paper]);
  }
  const clip = j.soft(
    [-6, -BH / 2 + 2.6],
    [-6, -BH / 2 - 0.8],
    [-2.6, -BH / 2 - 2.6],
    [2.6, -BH / 2 - 2.6],
    [6, -BH / 2 - 0.8],
    [6, -BH / 2 + 2.6],
  );
  pad.shape(clip, P.steel, [
    [P.steelSh, lee(clip, 1.2, 1.4)],
    [P.white, j.limb([-3.4, -BH / 2 - 1, 0.4], [1, -BH / 2 - 1.4, 0.4])],
    [INK, j.m(inOval(0, -BH / 2 + 0.4, 1, 0.8))],
  ]);
}
/** Alt kenardan tutan dört ince parmak. */
function boardHand(pad: InkPad, b: IkRig['board']) {
  const j = at(b.at, b.tilt),
    back = j.soft([-6, 16.4], [4, 16.4], [4.4, 19.4], [1, 21.4], [-4, 21.2], [-6.4, 19]);
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 1.4, 1.4)]]);
  for (let i = 0; i < 4; i++) {
    const u = -4.4 + i * 2.15;
    finger(
      pad,
      j.limb([u, 18, 1.1], [u - 0.2, 11.4 + (i === 0 || i === 3 ? 1.2 : 0), 0.9]),
      fine(pad) ? j.m(inOval(u - 0.2, 11.6 + (i === 0 || i === 3 ? 1.2 : 0), 0.7, 0.9)) : undefined,
    );
  }
}

// ---------- gövde
function torso(pad: InkPad, r: IkRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    w = r.wind,
    big = fine(pad);
  if (w > 0) {
    const tail = T.soft(
      [9, len - 6],
      [17 + 6 * w, len + 1],
      [20 + 13 * w, len + 5 - 3 * w],
      [17 + 8 * w, len + 10],
      [8, len + 10],
    );
    pad.shape(tail, P.lap, [
      [P.lapSh, lee(tail, 2, 3)],
      [P.rim, lee(tail, 0.8, -0.8)],
    ]);
  }
  // ceket: vatkalı ama dar omuz, belli bel, kalçada açılan etek
  const body = T.soft(
    [-7, -4.6],
    [-16, -2],
    [-19.6, 3.4],
    [-17, 13],
    [-12.8, len * 0.62],
    [-15.6, len],
    [-17.6, len + 9],
    [-3, len + 11],
    [1, len + 9.6],
    [16.6 + 2 * w, len + 9],
    [15.2, len],
    [12.4, len * 0.62],
    [16.6, 13],
    [19.6, 3.4],
    [16, -2],
    [8, -4.6],
  );
  pad.shape(body, P.suit, [
    [P.suitSh, T.m((u, v) => u > 8.4 - Math.sin(v * 0.2) * 1.8)],
    [P.suitHi, T.soft([-15.4, 0.6], [-10.6, -1.4], [-10.4, 5], [-13.6, 9], [-16.6, 7])],
    [P.suitHi, T.limb([-15.4, len + 2, 0.5], [-16.2, len + 7, 0.7])],
    [P.rim, (x, y) => lee(body, 1, 0)(x, y) && T.m((u) => u > 6)(x, y)],
  ]);
  const only = [P.suit, P.suitHi],
    pl = (c: string, on: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, on);
  // bel ve koltuk altı kıvrımları, cep kapağı, pens
  pl(P.suitSh, only, [-15, 19, 0.3], [-9, 22.4, 1.1], [-4, 21.6, 0.3]);
  pl(P.suitSh, only, [-13, 25.4, 0.3], [-8, 25.8, 0.8], [-4, 24.4, 0.2]);
  pl(P.suitSh, only, [-17, 10, 0.3], [-12.4, 13, 0.9], [-9.4, 13, 0.2]);
  pl(P.lap, [P.suitSh], [16, 10, 0.3], [12.6, 14, 0.8], [10, 15, 0.2]);
  pl(P.lap, [P.suitSh], [13, len * 0.62, 0.3], [9, len * 0.62 + 2.6, 0.8], [6, len * 0.62 + 2.6, 0.2]);
  if (big) {
    pad.shape(T.poly([-13.6, len - 0.4], [-6, len + 0.8], [-6, len + 2.6], [-13.8, len + 1.4]), P.lap, [], 1);
    pad.spot(T.limb([-0.4, 22, 0.35], [0.8, len, 0.35], [1.8, len + 9.4, 0.35]), INK);
    pad.spot(T.limb([0.8, 23, 0.3], [2, len, 0.3], [3, len + 9, 0.3]), P.suitHi, [P.suit, P.suitSh]);
  }
  // gömlek V'si, düğmeler
  const vee = T.poly([-8, -5.4], [8, -5.4], [-0.8, 21]);
  pad.shape(vee, P.shirt, [[P.shirtSh, T.m((u, v) => u > 1.8 - v * 0.06)]], 0.5 * pad.k);
  if (big) for (const q of [9, 13.4, 17.6]) pad.spot(T.m(inOval(-1.4, q, 0.6, 0.6)), P.steelSh);
  // boyun
  const neck = any(T.limb([-0.4, -10, 4.9], [-0.4, 0, 5]), T.poly([-4.6, -1], [4.4, -1], [-0.8, 9.6]));
  pad.shape(neck, P.skin, [
    [
      P.skinSh,
      any(
        T.m((u, v) => v < -3.6 + u * 0.2),
        T.m((u) => u > 2),
      ),
    ],
  ]);
  if (big) pad.spot(T.limb([-3.4, 1.4, 0.3], [-1.6, 4.4, 0.35]), P.skinSh, [P.skin]);
  // gömlek yakası
  const cl = T.poly([-6.8, -7], [-3.8, -3.4], [-2.4, 5.6], [-7.4, 7.6], [-10.4, -1]),
    cr = T.poly([6.8, -7], [3.8, -3.4], [1, 5.6], [6.4, 7.8], [10.4, -1]);
  pad.shape(cl, P.shirt, [[P.shirtSh, lee(cl, 0.2, 1.4)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2, 1)]]);
  // çentikli yakalar
  for (const s of [1, -1]) {
    const lap = T.poly(
      [8.4 * s, -6],
      [12 * s, -3],
      [13.2 * s, 6.6],
      [10.8 * s, 8],
      [12.4 * s, 11.6],
      [-0.6 + 1.4 * s, 25],
      [-0.6 - 0.6 * s, 21],
      [6.2 * s, 8.6],
    );
    pad.shape(lap, P.lap, [
      [P.lapSh, lee(lap, 1.6, 1.6)],
      [P.lapHi, (x, y) => !lap(x - 1, y - 0.4) && s < 0],
    ]);
  }
  // yaka iğnesi, altın düğmeler
  pad.shape(
    T.m(inOval(10.6, 3, 1.3, 1.3)),
    P.gold,
    [[P.goldHi, T.m(inOval(10.2, 2.6, 0.5, 0.5))]],
    0.5 * pad.k,
  );
  for (const q of [27, len + 1.4])
    pad.shape(T.m(inOval(4.8, q, 1.9, 1.9)), P.gold, [
      [P.goldSh, T.m((u, v) => u + v > 5.6 + q)],
      [P.goldHi, T.m(inOval(4.2, q - 0.7, 0.7, 0.7))],
    ]);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  d: P.skinSh,
  w: P.white,
  q: P.bell,
  E: INK,
  I: P.iris,
  i: P.hairHi,
  g: P.white,
};
/** yakın ve uzak göz; bakış sola (kahramana). Alt kapak gülümsemeyle hafif kalkık, dış kirpik kalkık */
const EYE: Record<'calm' | 'wide' | 'blink', [string[], string[]]> = {
  calm: [
    [
      '....cccccccccc...',
      '..vvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvl',
      'vlllllllllllllll.',
      'llqqIEEEEIqqqqll.',
      '.wwwIEgEEIwwwwl..',
      '.wwwIEEEEIwwwww..',
      '..wwwIiiIwwwww...',
      '...wwwwwwwwww....',
      '....dddddddd.....',
    ],
    [
      '..ccccc...',
      '.vvvvvvvv.',
      'vvvvvvvvvv',
      'llllllllll',
      'lIEEEIqqql',
      '.IEgEIwww.',
      '.IEEEIwww.',
      '..IiIwww..',
      '...wwww...',
      '...ddd....',
    ],
  ],
  wide: [
    [
      '...cccccccccc....',
      '....lllllllll...l',
      '..lllllllllllllll',
      '.llqqqqqqqqqqqll.',
      '.lwwIIIIIwwwwwl..',
      '.wwIEEEEEIwwwww..',
      '.wwIEEgEEIwwwww..',
      '.wwIEEEEEIwwwww..',
      '.wwwIEEEIwwwwww..',
      '..wwwIiIwwwwww...',
      '...wwwwwwwwww....',
      '....dddddddd.....',
    ],
    [
      '...cccc...',
      '..lllllll.',
      '.lllllllll',
      'llqqqqqqll',
      'lIIIIwwwwl',
      'IEEEEIwww.',
      'IEEgEIwww.',
      'IEEEEIwww.',
      '.IEEIwwww.',
      '..IIwwww..',
      '...wwww...',
      '...ddd....',
    ],
  ],
  blink: [
    [
      '....cccccccccc...',
      '..vvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvv',
      'vvvvvvvvvvvvvvvvv',
      'lvvvvvvvvvvvvvvll',
      '.llvvvvvvvvvvlll.',
      '...llllllllll.l..',
      '....ccccccc......',
    ],
    [
      '..ccccc...',
      '.vvvvvvvv.',
      'vvvvvvvvvv',
      'vvvvvvvvvv',
      'vvvvvvvvvv',
      'lvvvvvvvvl',
      '.lvvvvvll.',
      '..lllll...',
      '...ccc....',
    ],
  ],
};
/** büst boyu (1 px): göz haritaları elle */
const EYE_S: Record<'calm' | 'wide' | 'blink', [string[], string[]]> = {
  calm: [
    ['.vvvvvvvv', 'vvvvvvvvl', 'llllllll.', 'wIEEIwwl.', '.IEEIww..'],
    ['.vvvv', 'vvvvv', 'lllll', 'IEEww', 'IEEw.'],
  ],
  wide: [
    ['..lllllll', '.lqqqqql.', 'wIEEIwww.', 'wIEEIwww.', '.wIIwww..', '..dddd...'],
    ['.llll', 'lqqql', 'IEEww', 'IEEww', '.IIw.', '.ddd.'],
  ],
  blink: [
    ['.vvvvvvvv', 'vvvvvvvvv', 'vvvvvvvvv', 'lvvvvvvll', '.llllll..'],
    ['.vvvv', 'vvvvv', 'vvvvv', 'lvvvl', '.lll.'],
  ],
};

function mouthOf(pad: InkPad, h: Joint, m: Mouth) {
  const big = fine(pad);
  if (m === 'smile') {
    // iki ucu da kalkık: hiç bozulmayan nezaket
    if (big) {
      pad.spot(
        h.limb([-7.4, 11.6, 0.3], [-5.4, 11.5, 0.7], [-4, 11.9, 0.5], [-2.6, 11.4, 0.7], [0, 11.2, 0.3]),
        P.lip,
      );
      pad.spot(h.limb([-7, 13.4, 0.4], [-3.8, 14.3, 1], [-0.8, 13.1, 0.4]), P.lip);
    } else pad.spot(h.limb([-6, 13.8, 0.6], [-1.4, 13.8, 0.6]), P.lip);
    pad.spot(
      h.limb(
        ...(big
          ? ([
              [-9.4, 10.6, 0.3],
              [-7.6, 12.1, 0.35],
              [-4, 12.7, 0.35],
              [-0.4, 12.1, 0.35],
              [2, 10, 0.4],
            ] as Node[])
          : ([
              [-9, 11, 0.55],
              [-7, 12.6, 0.55],
              [-0.6, 12.6, 0.55],
              [1.6, 10.6, 0.55],
            ] as Node[])),
      ),
      INK,
    );
    if (big) {
      pad.spot(h.limb([2.8, 8.8, 0.3], [3.3, 10, 0.4], [2.7, 11.2, 0.3]), P.skinSh);
      pad.spot(h.limb([-5.6, 16, 0.3], [-2.4, 16, 0.3]), P.skinSh);
    }
    return;
  }
  const w = m === 'wide' ? 5.8 : m === 'grin' ? 6.2 : 5,
    d = m === 'wide' ? 5.8 : m === 'grin' ? 4 : 4.2,
    m0 = -3.8,
    y0 = m === 'wide' ? 9.4 : 10.4,
    g = (k: number) =>
      h.soft(
        [m0 - w * k, y0 - 0.4 - (k - 1) * 2],
        [m0 - w * 0.4, y0 + 0.8 - (k - 1) * 4],
        [m0 + w * 0.4, y0 + 0.8 - (k - 1) * 4],
        [m0 + w * k, y0 - 0.6 - (k - 1) * 2],
        [m0 + w * 0.76 * k, y0 + d * 0.66 * k],
        [m0 + w * 0.26, y0 + d * k + (k - 1) * 3],
        [m0 - w * 0.34, y0 + d * k + (k - 1) * 3],
        [m0 - w * 0.8 * k, y0 + d * 0.66 * k],
      );
  pad.shape(g(1.16), P.lip, [], 0);
  pad.shape(
    g(1),
    P.mouth,
    [
      [P.tongue, h.m(inOval(m0, y0 + d + 1, w * 0.56, d * 0.42))],
      [P.white, h.m((_, v) => v < y0 + (m === 'grin' ? 2.6 : m === 'wide' ? 2.2 : 1.9))],
    ],
    0.5 * pad.k,
  );
  if (big) pad.spot(h.limb([3.6, 7.6, 0.3], [4.4, 9.4, 0.4], [3.8, 11.2, 0.3]), P.skinSh);
}

function headOf(pad: InkPad, r: IkRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    w = r.wind;
  // ense teli (rüzgârda uçar)
  if (w > 0) {
    const t = h.limb([10, 9, 1.8], [15 + 3 * w, 11 + 2 * (1 - w), 1.5], [18 + 8 * w, 10 - w, 0.5]);
    pad.shape(t, P.hair, [[P.hairSh, lee(t, 0.4, 0.9)]]);
  }
  // topuz: sarma çizgileri
  const bun = h.m(inOval(4.6, -18.4, 9.2, 7.8));
  pad.shape(bun, P.hair, [
    [P.hairSh, lee(bun, 3.4, 2.4)],
    [P.hairHi, h.soft([-1.8, -20.4], [1.6, -24], [6, -24.8], [5, -22.8], [1, -20.6], [-0.6, -18.6])],
    [P.rim, lee(bun, 1, -0.4)],
  ]);
  const hl = (c: string, on: string[], ...n: Node[]) => pad.spot(h.limb(...n), c, on);
  if (big) {
    hl(P.hairSh, [P.hair, P.hairHi], [-3.4, -16, 0.4], [1, -20.4, 0.5], [7, -21.6, 0.5], [12, -19, 0.4]);
    hl(P.hairSh, [P.hair, P.hairHi], [-0.6, -12.6, 0.4], [4, -17, 0.5], [9, -17.4, 0.4]);
    hl(P.hairHi, [P.hairSh], [6.4, -13.4, 0.3], [10, -15.4, 0.5], [11.8, -17.6, 0.3]);
  }
  const skull = any(inOval(0, -1, 14, 14.6), inOval(-2, 5.4, 10.8, 10.4), inOval(-3.6, 12.2, 5.8, 5.4));
  pad.shape(h.m(skull), P.skin, [
    [P.skinSh, h.m((u, v) => v > -2 && lee(skull, 3.6 + Math.max(0, v) * 0.1, 0.6)(u, v))],
    [P.skinHi, h.soft([-10.6, -7.4], [-7, -11], [-2.4, -11.4], [-4, -9.4], [-8, -7])],
    [P.skinHi, h.soft([0, 6.4], [4, 5.8], [4.6, 7], [1.4, 8])],
  ]);
  // saç: geriye taranmış; alın çizgisi önden şakağa iner, kulağın önünde ince favori
  const cap = inOval(0.4, -1.4, 15, 15.6),
    line = (u: number) => (u < -1 ? -12.7 + (-1 - u) * 0.2 : -12.7 + (u + 1) ** 1.6 * 0.3),
    hair: Mask = (u, v) => cap(u, v) && (v < line(u) || (u > 10 && v < 10.6 - (u - 10) * 0.7));
  pad.shape(h.m(hair), P.hair, [
    [P.hairSh, h.m((u, v) => u > 8.6 && lee(cap, 4.6, 0)(u, v))],
    [P.hairSh, h.m((u, v) => v > line(u) - 1.2 && u > -3 && u < 9.6)],
    [P.hairHi, h.soft([-9.6, -11], [-5, -14.6], [0.6, -15.4], [-0.4, -13.8], [-4.4, -12.6])],
    [P.hairHi, h.soft([5.4, -8], [8.6, -11.6], [9.8, -10], [8, -6.4], [7.4, -5])],
    [P.rim, h.m((u, v) => u > 6 && lee(cap, 1, 0)(u, v))],
  ]);
  if (big) {
    const on = [P.hair, P.hairHi];
    hl(P.hairSh, on, [-6.6, -11, 0.3], [-1, -13.6, 0.45], [4, -14.6, 0.4]);
    hl(P.hairSh, on, [-0.4, -11, 0.3], [4.4, -12.4, 0.45], [7.6, -14, 0.4]);
    hl(P.hairSh, on, [4.4, -7.4, 0.3], [8.4, -10.4, 0.45], [10.4, -12.6, 0.4]);
  }
  // kulak + küpe
  const ear = h.m(inOval(9.4, 2.6, 2.7, 4));
  pad.shape(ear, P.skin, [[P.skinSh, any(lee(ear, 1.2, 1), h.m(inOval(9.8, 2.8, 1, 2)))]], 0.5 * pad.k);
  pad.shape(
    h.m(inOval(9, 7.8, 1.2, 1.2)),
    P.gold,
    [[P.goldHi, h.m(inOval(8.6, 7.4, 0.5, 0.5))]],
    0.5 * pad.k,
  );

  // ---- gözlük
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const t = near ? 1.05 : 0.95,
      ring = (d: number) =>
        h.poly(
          [u0 + d + 0.8, v0 + d],
          [u1 - d - 0.8, v0 + d],
          [u1 - d, v0 + d + 0.8],
          [u1 - d, v1 - d - 1.6],
          [u1 - d - 1.6, v1 - d],
          [u0 + d + 1.6, v1 - d],
          [u0 + d, v1 - d - 1.6],
          [u0 + d, v0 + d + 0.8],
        ),
      inn = ring(t);
    pad.shape(ring(0), P.frame, [[P.frameHi, h.m((u, v) => v < v0 + 0.6 && u > u0 + 1.6 && u < u1 - 4)]], 0);
    if (r.eyes === 'glare') {
      const k = (u: number, v: number) => (u - u0) / (u1 - u0) + ((v - v0) / (v1 - v0)) * 0.6;
      const lay = (c: string, f: (q: number) => boolean) =>
        pad.spot((x, y) => inn(x, y) && h.m((u, v) => f(k(u, v)))(x, y), c);
      lay(P.rim, () => true);
      lay(P.bell, (q) => q < 1.16);
      lay(P.white, (q) => q < 0.62 || (q > 0.84 && q < 1.04));
      return;
    }
    pad.spot(inn, P.skin);
    const e = (big ? EYE : EYE_S)[r.eyes][near ? 0 : 1];
    stamp(
      pad,
      h,
      (u0 + u1 - e[0].length / pad.k) / 2,
      (v0 + v1 + 0.4 - e.length / pad.k) / 2 + (big && r.eyes === 'calm' ? 0.2 : 0),
      e,
      FK,
    );
    // cam yansıması
    if (big && r.eyes !== 'wide')
      pad.spot(
        (x, y) => inn(x, y) && h.m((u, v) => v < v0 + 4.6 && Math.abs(u1 - u - (v - v0) + 0.6) < 0.5)(x, y),
        P.bell,
      );
  };
  pad.shape(h.limb([7, -2.4, 0.9], [10.4, -1, 0.9]), P.frame, [], 0);
  lens(-14.2, -6.4, -5.4, 5, false);
  lens(-4.2, 8, -5.4, 5.4, true);
  pad.spot(h.limb([-6.8, -2.2, 0.5], [-5.3, -3, 0.5], [-3.8, -2.2, 0.5]), P.frame);

  // ---- burun: ince köprü, ucu hafif kalkık
  if (big) {
    pad.spot(h.limb([-6.4, 0.6, 0.5], [-8, 4.4, 0.8]), P.skinHi);
    pad.spot(h.limb([-5.2, 0.4, 0.35], [-5, 3.4, 0.45], [-4.8, 5.8, 0.7]), P.skinSh);
    pad.spot(h.limb([-9.2, 6.6, 0.35], [-8, 7.6, 0.4], [-6.2, 7.6, 0.4], [-5, 6.8, 0.35]), P.nose);
  } else {
    pad.spot(h.limb([-5.4, 1, 0.5], [-5.4, 5, 0.5]), P.skinSh);
    pad.spot(h.limb([-8.4, 7, 0.5], [-6, 7, 0.5]), P.nose);
  }

  // ---- kaş: ince yay, hafif kalkık (kibar ilgi)
  const b = -r.brow * 0.8;
  for (const n of [
    [
      [-3.8, -7.7 + b, 0.65],
      [-0.6, -8.7 + b, 0.75],
      [3.2, -8.5 + b, 0.6],
      [6.6, -6.9 + b, 0.35],
    ],
    [
      [-12.6, -6.8 + b, 0.35],
      [-10.8, -8 + b, 0.6],
      [-8.4, -7.9 + b, 0.7],
      [-6.8, -7.6 + b, 0.6],
    ],
  ] as Node[][])
    pad.spot(h.limb(...n), P.hairSh, [P.skin, P.skinHi, P.skinSh, P.frame, P.frameHi]);

  mouthOf(pad, h, r.mouth);

  // ---- altın gözlük zinciri: saptan sarkar, enseye döner
  const Q: Pt[] = [h.p(8.8, 0), h.p(6.8 + 2 * w, 12), h.p(8.6 + 9 * w, 19 - 5 * w), h.p(12 + 5 * w, 9.6 - w)],
    bez = (t: number) => {
      const c = lerp(Q[1], Q[2], t);
      return lerp(lerp(lerp(Q[0], Q[1], t), c, t), lerp(c, lerp(Q[2], Q[3], t), t), t);
    },
    path = Array.from({ length: 13 }, (_, i): Node => [...bez(i / 12), big ? 0.55 : 0.5]);
  pad.shape(taper(...path), P.gold, [], big ? 1 : 0);
  if (big)
    for (let i = 0; i <= 18; i++)
      pad.spot(inOval(...bez(i / 18), 0.55, 0.55), i % 2 ? P.goldHi : P.goldSh, [P.gold]);
}

// ---------- figür
export function drawIk(r: IkRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S),
    T = at(r.chest, r.tilt),
    s = { L: T.p(-IK_INK_BONES.shoulder, 5), R: T.p(IK_INK_BONES.shoulder, 5) },
    by = r.pen.by,
    other = by === 'L' ? 'R' : 'L';
  r.under?.(pad);
  leg(pad, [r.hip[0] + 7.4, r.hip[1] + 3], r.legR[0], r.legR[1], 1, true);
  leg(pad, [r.hip[0] - 7.4, r.hip[1] + 3], r.legL[0], r.legL[1], -1);
  const penArm = () => {
      const l = r[by],
        { a, grip } = r.pen,
        el = sleeve(pad, s[by], l, by === 'R');
      if (r.items === false) return;
      if (r.pen.twirl) {
        openHand(pad, l.ha, el);
        pen(pad, l.ha, a, grip);
        // başparmak kalemi önden destekler
        const j = at(l.ha, Math.atan2(l.ha[1] - el[1], l.ha[0] - el[0]));
        finger(pad, j.limb([-7, 3.6, 1.5], [-2.6, 2.8, 1.25], [1.2, 0.6, 0.95]));
        return;
      }
      palmBehind(pad, l.ha, a, el);
      pen(pad, l.ha, a, grip);
      fingersOver(pad, l.ha, a, el);
    },
    boardArm = () => {
      sleeve(pad, s[other], r[other], other === 'R');
      if (r.items === false) return;
      board(pad, r.board);
      boardHand(pad, r.board);
    };
  if (r[other].back) boardArm();
  torso(pad, r);
  headOf(pad, r);
  if (!r[other].back) boardArm();
  r.mid?.(pad);
  penArm();
  return pad;
}

// ---------- pozlar (iskelet `ik-entrance.ts` ile aynı)
const STAND: Pick<IkRig, 'hip' | 'legL' | 'legR'> = {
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
const SPIN = [-95, -140, -184, -275];
/** Kalem çevirme: gövde kıpırdamaz, yalnız kalem ve iki ucundan kalan kırmızı yay. */
const spin = (f: number): IkRig => ({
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
  under(pad) {
    if (!f) return;
    for (const o of [0, 180]) {
      const t = (x: number, y: number) =>
          (((((Math.atan2(y - 66, x - 33) * 180) / Math.PI - SPIN[f] - o) % 360) + 360) % 360) / 105,
        m: Mask = (x, y) => {
          const d = Math.hypot(x - 33, y - 66),
            q = t(x, y);
          return q < 1 && d > 29 - 5.6 * (1 - q) && d < 29;
        };
      pad.shape(m, P.penSh, [
        [P.pen, (x, y) => t(x, y) < 0.62],
        [P.penHi, (x, y) => t(x, y) < 0.3],
      ]);
    }
  },
});
/** Kalem durur: kol havada, uç çizginin başında; camlar parlar. */
const prep: IkRig = {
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
  under: (pad) => void pad.shape(inOval(39, 11.6, 3, 3), P.pen, [[P.penHi, inOval(38, 10.6, 1, 1)]]),
};
const DRAW: IkRig[] = [
  // çizgi yarı yolda: el yüz hizasından iner, formlar havaya kalkmış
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
    under: (pad) => forms(pad, -1, -3),
    mid: (pad) => stroke(pad, 0.72, 5),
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
    under: (pad) => forms(pad, -1, -1),
    mid: (pad) => stroke(pad, 1, 5.6),
  },
];
/** Donan poz: dimdik, kalem çizginin sonunda, form yarıları ayrılır; `f` rüzgâr ve açılma. */
const hit = (f: number): IkRig => ({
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
  under(pad) {
    stroke(pad, 1, [4.8, 4.4, 4, 4][f]);
    drops(pad, [0.7, 1, 1.15, 1.2][f]);
    forms(pad, [2.4, 3.8, 4.6, 5][f], [0, 0.6, 1, 1.4][f]);
  },
});
/** VS duruşu: kalem yüzün sağında dik; sol yan ad plakasının. */
const vs = (mouth: Mouth, eyes: Eyes, f: number): IkRig => ({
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
  R: { el: [87, 77], ha: [81, 58], keep: true },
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
const RIGS: Record<string, () => IkRig> = {
  spin0: () => spin(0),
  spin1: () => spin(1),
  spin2: () => spin(2),
  spin3: () => spin(3),
  prep: () => prep,
  draw0: () => DRAW[0],
  draw1: () => DRAW[1],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  hit3: () => hit(3),
  vs0: () => vs('talk', 'calm', 0),
  vs1: () => vs('wide', 'wide', 1),
  vs2: () => vs('smile', 'calm', 2),
  vs3: () => vs('smile', 'blink', 3),
};
/** `IK_ENTRANCE.frames` ile aynı 15 anahtar, 240×280. */
export const IK_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawIk(r()), 2)]),
);
/** Ek: camı parlayan VS duruşu (öfke hâli; gülümseme yine bozulmaz). Bugünkü sette karşılığı yok. */
export const IK_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawIk(vs('smile', 'glare', 2)), 2),
  mad1: () => finish(drawIk(vs('grin', 'glare', 1)), 2),
};

/** Kesilmiş form yarısı (saçılan nesne; 22×22 birim, 44×44 px): ön, yan, kenar, ters yüz, kenar, yan. */
const scrap = (f: number) => (): InkFrame => {
  const pad = bossPad(22, 22, 2),
    k = [1, 0.62, 0.2, 0.9, 0.2, 0.62][f],
    a = [-0.3, -0.12, 0, 0.2, 0.05, -0.2][f],
    uv = (x: number, y: number): [number, number, number] => {
      const s = ((x - 11) * Math.cos(a) + (y - 11) * Math.sin(a)) / (15 * k) + 0.5,
        t = (-(x - 11) * Math.sin(a) + (y - 11) * Math.cos(a)) / 17 + 0.5;
      // çapraz kesik: alt sağ yarı yok
      return [s, t, 1.12 - t - s * 0.42];
    },
    m: Mask = (x, y) => {
      const [s, t, e] = uv(x, y);
      return s > 0 && s < 1 && t > 0 && e > 0;
    };
  pad.shape(m, P.paper, [], 1);
  paint(pad, m, (x, y) => {
    const [s, t, e] = uv(x, y);
    return e < 0.05 ? P.penSh : e < 0.1 ? P.pen : formAt(f === 3 ? 1 - s : s, t, 19, 17);
  });
  return pad.frame(0, [0, 0]);
};
export const IK_INK_PROPS = Array.from({ length: 6 }, (_, i) => scrap(i));
/** Motorun `ENTRANCES.can` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan nesne `prop.px` 2. */
export const IK_INK_ENTRANCE = {
  ...inkEntrance(IK_ENTRANCE, IK_INK_FIGURE),
  prop: { ...IK_ENTRANCE.prop, frames: IK_INK_PROPS, px: 2 },
};
