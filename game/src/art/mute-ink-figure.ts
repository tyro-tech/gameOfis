import type { Pt } from './cel';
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
import { MUTE_ENTRANCE } from './mute-entrance';
import { any, inLimb, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * Mute Bey, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı adam, aynı
 * hareket: iskelet ve kare sırası `mute-entrance.ts` ile birebir, tuval iki katı (240×280; ayak tabanı 268). Çizgi dili
 * kahramanlarınki: 2 px mürekkep, iki ton + tek sert leke, sağ alta sert gölge, sağ kenarda canlı yayın yeşili.
 * Kimlik: kel tepe, kalın siyah çerçeve, düşük kapaklar, mikrofonlu kulaklık, gevşek bordo kravat, kayıt noktası,
 * katılımcı kutulu dizüstü. `S` 1 ile aynı iskeletten büst (64×72) çıkar.
 */
export const MUTE_INK_PAL = {
  skin: '#e79d76',
  skinSh: '#bf6c52',
  skinHi: '#ffd3a6',
  nose: '#8f4637',
  lid: '#f3b48c',
  stub: '#c48877',
  stubSh: '#96594f',
  dot: '#6e3a3c',
  hair: '#2a2430',
  hairHi: '#5d5168',
  shirt: '#dde3ef',
  shirtSh: '#a5b0cd',
  shirtLo: '#7681a6',
  shirtHi: '#ffffff',
  pants: '#3a3f63',
  pantsSh: '#262a45',
  pantsHi: '#5d6690',
  far: '#262a45',
  farSh: '#1b1d33',
  shoe: '#8a4b3b',
  shoeSh: '#532b2a',
  shoeHi: '#c88462',
  tie: '#a32440',
  tieSh: '#6b142a',
  tieHi: '#dd6a6c',
  set: '#30354d',
  setSh: '#1f2234',
  setHi: '#7c86ab',
  metal: '#d3dae6',
  metalSh: '#8b95ae',
  belt: '#5e3324',
  beltHi: '#96603f',
  mouth: '#4a0d18',
  tongue: '#d8606a',
  live: '#5be37d',
  liveHi: '#d4ffdb',
  liveLo: '#2f9f5c',
  rec: '#ff3b4a',
  recOff: '#7a1c28',
  screen: '#101728',
  iris: '#7a4426',
  irisHi: '#c88462',
} as const;
const P = MUTE_INK_PAL;
/** birim (eski kare pikseli) boyu ve ayak tabanı */
const W = 120,
  H = 140;
/** Ölçüler (birim). Baş boyu tepe–çene 35,5; kollar her karede aynı: üst kol 19,5, ön kol 18; el eni 0,33 baş. */
export const MUTE_INK_BONES = { head: 35.5, upper: 19.5, fore: 18, palm: 11.6, shoulder: 17.5 };

type Eyes = 'glare' | 'wide' | 'smug' | 'blink';
type Mouth = 'grit' | 'smirk' | 'open' | 'shout';
type Hand = 'fist' | 'up' | 'none';
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
  back?: boolean;
  /** yumruğun açısı (radyan); yoksa ön kolun yönü */
  turn?: number;
  /** ön kol izleyiciye dönük: dirsek verildiği yerde kalır */
  keep?: boolean;
}
export interface MuteRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  /** kaşın iç ucunun inişi (çatık +) */
  brow: number;
  tie: [Pt, Pt];
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  rec: boolean;
  lap?: { scr: Quad; lip: [Pt, Pt]; speak: number; grip: Pt[]; cols?: number };
  shut?: [Pt, Pt];
  under?(pad: InkPad): void;
  /** gövdenin önünde, öndeki kolun ve dizüstünün arkasında */
  mid?(pad: InkPad): void;
}

/** sert kenarlı gölge payı: figürde 1 px'e kadar ince ayrıntı, büstte atlanır */
const fine = (pad: InkPad) => pad.k > 1;
const pleat = (pad: InkPad, c: string, only: string[], ...n: Node[]) => pad.spot(taper(...n), c, only);

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, far = false) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot,
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    shoe = inPoly(
      smooth([q(-6, -10), q(3, -10), q(8, -7), q(13, -4.6), q(14, -1), q(13, 0), q(-6.4, 0), q(-7, -4)]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 3.4],
    [P.shoeHi, inLimb([q(5, -7), q(9, -5.2)], 0.7)],
    [INK, (_, b) => b > y - 0.9],
  ]);
  const m = taper(
      [...hip, 9],
      [...lerp(hip, knee, 0.55), 8.6],
      [...knee, 7.6],
      [...lerp(knee, ank, 0.55), 6.8],
      [...ank, 6.5],
    ),
    base = far ? P.far : P.pants,
    sh = far ? P.farSh : P.pantsSh;
  pad.shape(m, base, [
    [sh, lee(m, 4.6, 1.4)],
    ...(far
      ? []
      : [[P.pantsHi, (a, b) => !m(a - 3.4, b - 1.6) && m(a - 1.6, b) && b < knee[1] + 8] as [string, Mask]]),
  ]);
  // ütü çizgisi, diz ve paça kıvrımları
  const only = [base, P.pantsHi];
  pleat(
    pad,
    sh,
    only,
    [...lerp(hip, knee, 0.35), 0.5],
    [knee[0] + dir, knee[1], 0.6],
    [ank[0] + 2 * dir, ank[1], 0.5],
  );
  pleat(
    pad,
    sh,
    only,
    [knee[0] - 7, knee[1] + 1, 0.3],
    [knee[0] - 1, knee[1] + 3.4, 1.3],
    [knee[0] + 5, knee[1] + 2, 0.6],
  );
  pleat(
    pad,
    sh,
    only,
    [ank[0] - 6, ank[1] - 5, 0.4],
    [ank[0], ank[1] - 3, 1.1],
    [ank[0] + 5, ank[1] - 4, 0.5],
  );
}

/** Kol: kısa katlı kol, kıvrık manşet, çıplak ön kol. Dirsek `reach` ile: iki kol aynı boy. */
function arm(pad: InkPad, s: Pt, l: Limb) {
  const el = l.keep ? l.el : reach(s, l.ha, l.el, MUTE_INK_BONES.upper, MUTE_INK_BONES.fore),
    fore = taper([...lerp(el, l.ha, 0.1), 5], [...lerp(el, l.ha, 0.55), 4.7], [...l.ha, 3.6]);
  // sıvanmış manşet: iki kat bant, üst kolun altından çıkar
  const c = at(el, Math.atan2(l.ha[1] - el[1], l.ha[0] - el[0])),
    cuff = any(
      inOval(...el, 6.9, 6.9),
      c.soft([-1, -6.7], [3.4, -6.7], [5, -5.6], [5.2, 0], [5, 5.6], [3.4, 6.7], [-1, 6.7]),
    );
  const up = taper([...s, 7.8], [...lerp(s, el, 0.45), 7.2], [...lerp(s, el, 0.76), 6.7]);
  const skin = () =>
    void pad.shape(fore, P.skin, [
      [P.skinSh, lee(fore, 2.6, 1)],
      [
        P.skinHi,
        inLimb(
          [lerp(el, l.ha, 0.5), lerp(el, l.ha, 0.72)].map(([x, y]): Pt => [x - 2, y - 1]),
          0.6,
        ),
      ],
    ]);
  const sleeve = () => {
    pad.shape(up, P.shirt, [
      [P.shirtSh, lee(up, 4, 1.6)],
      [P.shirtHi, (x, y) => !up(x - 3, y - 2) && up(x - 1, y - 0.6)],
    ]);
    const d = lerp(s, el, 0.55),
      only = [P.shirt, P.shirtHi];
    pleat(pad, P.shirtSh, only, [d[0] - 6, d[1] - 3, 0.3], [d[0], d[1] + 0.6, 1.2], [d[0] + 5, d[1], 0.6]);
    pleat(
      pad,
      P.shirtSh,
      only,
      [d[0] - 5, d[1] + 3, 0.3],
      [d[0] + 1, d[1] + 5, 1],
      [d[0] + 5, d[1] + 4, 0.5],
    );
  };
  const band = () =>
    void pad.shape(cuff, P.shirtHi, [
      [P.shirt, lee(cuff, 5, 1.4)],
      [P.shirtSh, lee(cuff, 2.4, 0.8)],
      ...(fine(pad)
        ? [[P.shirtLo, c.limb([1.6, -7, 0.32], [2.6, 0, 0.32], [1.6, 7, 0.32])] as [string, Mask]]
        : []),
    ]);
  // katlı kolda üst kol manşeti örter; ön kol izleyiciye dönükse o öndedir
  for (const f of l.keep ? [sleeve, skin, band] : [skin, band, sleeve]) f();
  return el;
}

/** Kapalı yumruk: el sırtı, dört boğum, önden dolanan başparmak. */
function fist(pad: InkPad, o: Pt, a: number, s: 1 | -1) {
  const j = at(o, a),
    back = j.soft([-5.4 * s, -4.4], [5 * s, -4.6], [5.8 * s, 0], [5 * s, 3.4], [-5 * s, 3.4], [-6 * s, 0]);
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 2, 0.8)]]);
  for (let i = 3; i >= 0; i--) {
    const u = (-4.1 + i * 2.75) * s,
      f = j.limb([u, 0.4, 1.5], [u, 3.8, 1.45]);
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.4, 1.2)],
        ...(i < 2 ? [[P.skinHi, j.m(inOval(u - 0.4, 0, 0.7, 0.9))] as [string, Mask]] : []),
      ],
      0.5 * pad.k,
    );
  }
  const th = j.limb([-5.4 * s, -2.6, 1.8], [-2.6 * s, -0.4, 1.7], [0.8 * s, 0, 1.4]);
  pad.shape(th, P.skin, [[P.skinSh, lee(th, 0.5, 1.2)]], 0.5 * pad.k);
}

/** "bir şey daha": işaret parmağı dik, üç parmak avuçta, başparmak önlerinden geçer */
function pointUp(pad: InkPad, o: Pt) {
  const j = at(o, 0.03),
    idx = j.limb([-3.2, 0, 2.3], [-3.3, -8, 2.15], [-2.7, -16, 1.75]),
    palm = j.soft([-5.6, -3], [5.6, -3], [6, 1.6], [4, 5.6], [-3.6, 5.6], [-6, 1.6]);
  pad.shape(idx, P.skin, [
    [P.skinSh, lee(idx, 1.5, 0.2)],
    [P.skinHi, j.m(inOval(-3.6, -15, 0.8, 1.2))],
  ]);
  if (fine(pad))
    for (const v of [-6, -11]) pad.spot(j.limb([-4.8, v, 0.3], [-2.4, v + 0.3, 0.3]), P.skinSh, [P.skin]);
  pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 2, 1)]]);
  for (let i = 2; i >= 0; i--) {
    const f = j.limb([0 + i * 2.7, -3.2, 1.55], [0.1 + i * 2.6, 0.8, 1.45]);
    pad.shape(f, P.skin, [[P.skinSh, lee(f, 0.4, 1.2)]], 0.5 * pad.k);
  }
  const th = j.limb([-5.6, 3.2, 1.9], [-2, 1.6, 1.7], [2.2, 1.4, 1.4]);
  pad.shape(th, P.skin, [[P.skinSh, lee(th, 0.4, 1.2)]], 0.5 * pad.k);
}

// ---------- gövde
function torso(pad: InkPad, r: MuteRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]);
  pad.shape(
    T.poly([-16, len - 6], [17, len - 6], [17.4, len + 7], [4, len + 11], [-5, len + 11], [-17, len + 7]),
    P.pants,
    [
      [P.pantsSh, T.m((u) => u > 6)],
      [
        P.pantsSh,
        T.m(
          inLimb(
            [
              [0, len + 4],
              [-0.6, len + 12],
            ],
            0.6,
          ),
        ),
      ],
    ],
  );
  const body = T.soft(
    [-7, -5],
    [-18, -1.4],
    [-21.6, 7],
    [-19, 16],
    [-19.8, len - 12],
    [-17.6, len],
    [0, len + 1],
    [17.6, len],
    [20.8, len - 12],
    [19, 16],
    [21.6, 7],
    [18, -1.4],
    [8, -5],
  );
  pad.shape(body, P.shirt, [
    // sağ yan ve kemerin üstündeki torba gölgede
    [P.shirtSh, T.m((u, v) => u > 11.5 - Math.sin(v * 0.22) * 2.6)],
    [P.shirtSh, T.m((u, v) => v > len - 4.4 - Math.cos(u * 0.28) * 1.4 && u > -14)],
    [P.shirtHi, T.soft([-16.6, 1.6], [-10, -0.6], [-8.4, 3], [-13.6, 8], [-17.6, 9.4])],
  ]);
  const only = [P.shirt, P.shirtHi],
    pl = (c: string, on: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, on);
  pl(P.shirtSh, only, [-18, 13, 0.3], [-12, 15.6, 1.3], [-6, 15, 0.3]);
  pl(P.shirtSh, only, [-19, 18, 0.3], [-14, 20.4, 0.9], [-10, 20.4, 0.2]);
  pl(P.shirtSh, only, [-19, len - 10, 0.4], [-11, len - 7, 1.2], [-5, len - 8.6, 0.2]);
  pl(P.shirtLo, [P.shirtSh], [19, 12, 0.3], [14.6, 16.6, 0.9], [11, 17.6, 0.2]);
  pl(P.shirtLo, [P.shirtSh], [20, len - 13, 0.3], [14, len - 9, 0.9], [9, len - 7.6, 0.2]);
  if (fine(pad)) {
    // düğme patı
    pl(P.shirtSh, only, [3.4, 8, 0.3], [3.2, len - 2, 0.3]);
    for (const v of [17, 25, 32]) if (v < len - 4) pad.spot(T.m(inOval(5, v, 0.8, 0.8)), P.shirtLo);
  }
  // cep + kayıt noktası
  pad.spot(T.poly([7.6, 10.4], [17, 10.4], [17, 12], [7.6, 12]), P.shirtHi);
  pad.spot(
    any(
      T.limb([7.6, 12.4, 0.3], [17, 12.4, 0.3]),
      T.limb([7.6, 12.4, 0.3], [7.8, 19, 0.3], [12.4, 21.2, 0.3], [17, 19, 0.3], [17, 12.4, 0.3]),
    ),
    P.shirtLo,
  );
  const dot = T.m(inOval(12.5, 15.4, 2, 2));
  pad.shape(dot, r.rec ? P.rec : P.recOff, r.rec ? [['#ffb0a4', T.m(inOval(11.9, 14.8, 0.7, 0.7))]] : []);
  // kemer + toka
  const belt = T.poly([-17.4, len - 0.6], [17.4, len - 0.6], [17.4, len + 3.6], [-17.4, len + 3.6]);
  pad.shape(belt, P.belt, [[P.beltHi, T.m((u, v) => v < len + 0.8 && u < 2 && u > -15)]]);
  pad.shape(T.poly([-2.4, len - 1.4], [6, len - 1.4], [6, len + 4.2], [-2.4, len + 4.2]), P.metal, [
    [P.metalSh, T.m((u) => u > 4.2)],
    [P.belt, T.m((u, v) => u > -0.6 && u < 4 && v > len + 0.4 && v < len + 2.6)],
  ]);
  // boyun, açık yaka
  const neck = T.limb([0, -9, 6.6], [0, 0, 6.6]);
  pad.shape(any(neck, T.poly([-6, -1], [6, -1], [0.4, 9])), P.skinSh, [
    [P.skin, T.poly([-7, -2], [-2.6, -2], [0, 8], [-3, 6])],
  ]);
  // gevşek kravat
  const k0 = T.p(0.4, 7),
    mid = T.p(...r.tie[0]),
    end = T.p(...r.tie[1]),
    band = inPoly(smooth(ribbon([k0, mid, lerp(mid, end, 0.74), end], [1.8, 3.6, 4.5, 0.4]), 4));
  pad.shape(band, P.tie, [
    ...[0.24, 0.6, 0.96, 1.32, 1.68].map((t): [string, Mask] => {
      const q = t < 1 ? lerp(k0, mid, t) : lerp(mid, end, t - 1);
      return [
        P.tieHi,
        inLimb(
          [
            [q[0] - 6, q[1] + 1.8],
            [q[0] + 6, q[1] - 2.2],
          ],
          0.55,
        ),
      ];
    }),
    [P.tieSh, lee(band, 1.6, 1)],
  ]);
  const cl = T.poly([-8.4, -7], [-3, -3], [-0.4, 5], [-8.4, 9], [-13, -1.4]),
    cr = T.poly([8.4, -7], [4, -3], [1.4, 5], [9, 9], [13.6, -1.4]);
  pad.shape(cl, P.shirtHi, [[P.shirtSh, lee(cl, 0.2, 1.8)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2.4, 1.2)]]);
  const knot = T.soft([-3, 3], [3.6, 3], [2.8, 9], [-1.8, 9]);
  pad.shape(knot, P.tie, [
    [P.tieSh, lee(knot, 2, 0.6)],
    [P.tieHi, T.limb([-1.4, 4.6, 0.6], [-0.8, 7, 0.4])],
  ]);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  d: P.skinSh,
  w: '#ffffff',
  q: P.shirt,
  E: INK,
  I: P.iris,
  i: P.irisHi,
  g: '#ffffff',
};
/** yakın ve uzak göz; bakış sola (kahramana). `smug`: kapak irisin üstünü keser, bezgin */
const EYE: Record<'smug' | 'wide' | 'blink', [string[], string[]]> = {
  smug: [
    [
      '...ccccccccccccc...',
      '.vvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvv',
      'lllllllllllllllllll',
      'llqqqIEEEEEIqqqqqll',
      '.wwwwIEEgEEIwwwwww.',
      '.wwwwIEEEEEIwwwwww.',
      '.wwwwIEEEEEIwwwwww.',
      '..wwwwIiiiIwwwwww..',
      '...wwwwwwwwwwwww...',
      '....ddddddddddd....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      'vvvvvvvvvvv',
      'lllllllllll',
      'lIEEEEIqqql',
      '.IEgEEIwww.',
      '.IEEEEIwww.',
      '.IEEEEIwww.',
      '..IiiIwww..',
      '..wwwwwww..',
      '...ddddd...',
    ],
  ],
  wide: [
    [
      '.....lllllllll.....',
      '...llqqqqqqqqqll...',
      '..lwwwwwwwwwwwwwl..',
      '.lwwwwwwwwwwwwwwwl.',
      '.wwwwwIIIIwwwwwwww.',
      'wwwwwIEEEEIwwwwwwww',
      'wwwwwIEgEEIwwwwwwww',
      'wwwwwIEEEEIwwwwwwww',
      '.wwwwwIiiIwwwwwwww.',
      '.wwwwwwwwwwwwwwwww.',
      '..wwwwwwwwwwwwwww..',
      '...qwwwwwwwwwwwq...',
      '.....ddddddddd.....',
    ],
    [
      '...lllll...',
      '.llqqqqqll.',
      '.lwwwwwwwl.',
      'lwwwwwwwwwl',
      'wwIIIwwwwww',
      'wIEEEIwwwww',
      'wIEgEIwwwww',
      'wIEEEIwwwww',
      'wwIiIwwwwww',
      'wwwwwwwwwww',
      '.wwwwwwwww.',
      '..qwwwwwq..',
      '...ddddd...',
    ],
  ],
  blink: [
    [
      '...ccccccccccccc...',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvv',
      'vvvvvvvvvvvvvvvvvvv',
      'lvvvvvvvvvvvvvvvvvl',
      '.lllvvvvvvvvvvvlll.',
      '...lllllllllllll...',
      '.....ccccccccc.....',
    ],
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'vvvvvvvvvvv',
      'lvvvvvvvvvl',
      '.llvvvvvll.',
      '...lllll...',
      '...ccccc...',
    ],
  ],
};
/** büst boyu (1 px): göz haritaları elle */
const EYE_S: Record<'smug' | 'wide' | 'blink', [string[], string[]]> = {
  smug: [
    ['.ccccccc.', 'vvvvvvvvv', 'lllllllll', 'wwIEEIwww', '.wIEEIww.'],
    ['.ccc.', 'vvvvv', 'lllll', 'IEEww', 'IEEw.'],
  ],
  wide: [
    ['..lllll..', '.wwwwwww.', 'wwIEEIwww', 'wwIEEIwww', '.wwwwwww.', '..ddddd..'],
    ['.lll.', 'wwwww', 'IEEww', 'IEEww', 'wwwww', '.ddd.'],
  ],
  blink: [
    ['.ccccccc.', 'vvvvvvvvv', 'vvvvvvvvv', 'lvvvvvvvl', '.lllllll.'],
    ['.ccc.', 'vvvvv', 'vvvvv', 'lvvvl', '.lll.'],
  ],
};

function mouthOf(pad: InkPad, h: Joint, m: Mouth) {
  if (m === 'smirk') {
    // düz, bezgin; tek ucu hafif kalkık
    pad.spot(h.limb([-11.4, 13, 0.45], [-4, 13.4, 0.55], [0.4, 12.7, 0.55], [2.4, 11.7, 0.4]), INK);
    pad.spot(h.limb([-8, 15.4, 0.4], [-4.6, 15.9, 0.7], [-1.6, 15.3, 0.4]), P.stubSh, [P.stub]);
    return;
  }
  if (m === 'grit') {
    const g = h.soft(
      [-11.6, 10.6],
      [-4, 10],
      [2.2, 9.6],
      [2.6, 12.6],
      [1.6, 15.4],
      [-5, 16],
      [-11.2, 15.6],
      [-12, 13],
    );
    pad.shape(g, '#ffffff', [
      [P.shirtSh, h.m((_, v) => v > 13.8)],
      ...[-8.8, -5.8, -2.8, 0].map((u): [string, Mask] => [P.shirtLo, h.m((x) => Math.abs(x - u) < 0.28)]),
      [P.shirtLo, h.m((_, v) => Math.abs(v - 12.9) < 0.3)],
    ]);
    return;
  }
  const big = m === 'shout',
    w = big ? 7.6 : 5.6,
    y0 = big ? 9.4 : 10.6,
    y1 = big ? 19 : 16.2,
    g = h.soft(
      [-5 - w, y0 + 0.6],
      [-5, y0 - 0.8],
      [-5 + w, y0 - 0.2],
      [-5 + w * 0.94, y0 + (y1 - y0) * 0.55],
      [-5 + w * 0.45, y1],
      [-5 - w * 0.5, y1],
      [-5 - w * 0.96, y0 + (y1 - y0) * 0.55],
    );
  pad.shape(g, P.mouth, [
    [P.tongue, h.m(inOval(-5.4, y1 + 0.4, big ? 5 : 3.4, big ? 4 : 2.4))],
    ['#ffffff', h.m((_, v) => v < y0 + (big ? 3 : 2.2))],
    ...(big
      ? [
          [P.shirtLo, h.m((u, v) => v < y0 + 3 && [-8.4, -5, -1.6].some((q) => Math.abs(u - q) < 0.26))] as [
            string,
            Mask,
          ],
        ]
      : []),
  ]);
  if (big && fine(pad)) pad.spot(h.limb([-5.4, y1 - 2.6, 0.3], [-5.4, y1 - 0.4, 0.3]), P.tie, [P.tongue]);
}

function headOf(pad: InkPad, r: MuteRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    skull = any(inOval(0, -1, 15, 15.2), inOval(-2.2, 7.5, 12.6, 11.8));
  // uzak kulak yastığı
  const pf = h.m(inOval(-14.4, 2, 3.8, 6.8));
  pad.shape(pf, P.set, [[P.setHi, h.m(inOval(-16.4, 0, 1, 3.4))]]);
  const stub: Mask = (u, v) =>
      v > 8.4 - Math.max(0, u - 3) * 0.75 && v > 7.8 - Math.max(0, -8 - u) * 0.4 && u < 11,
    side: Mask = (u, v) => u > 8.6 - (v < 0 ? v * 0.16 : -v * 0.1) && v < 14;
  pad.shape(h.m(skull), P.skin, [
    [P.skinSh, h.m((u, v) => side(u, v) && lee(skull, 5.4, 0)(u, v))],
    [P.stub, h.m(stub)],
    [
      P.stubSh,
      h.m((u, v) => stub(u, v) && v > 9.4 - (u - 6) * 0.9 && lee(skull, 3.4 + (v - 8) * 0.16, 2.4)(u, v)),
    ],
    // tepe parıltısı
    [P.skinHi, h.soft([-10.4, -8.6], [-7.4, -12.6], [-2.6, -14], [-1.6, -12.4], [-5.4, -10.6], [-8, -7.6])],
    // yan saç: kulaklığın çevresinde kısa
    [P.hair, h.m((u, v) => u > 9.4 + Math.max(0, -3 - v) * 0.7 && v < 11)],
    [P.hairHi, h.m((u, v) => u > 10.4 && u < 11.4 && v > -7 && v < -4)],
  ]);
  const sk = [P.skin, P.skinHi];
  if (big) {
    // alın kırışıkları, yanak çizgisi, kirli sakal noktaları
    pad.spot(h.limb([-8, -9.8, 0.3], [-2.6, -10.5, 0.35], [4, -9.8, 0.3]), P.skinSh, sk);
    if (r.brow <= 0) pad.spot(h.limb([-7, -12.3, 0.3], [-1.6, -12.9, 0.35], [3.6, -12.3, 0.3]), P.skinSh, sk);
    pad.spot(h.limb([3, 8.6, 0.3], [3.8, 10.4, 0.45], [3.8, 12.4, 0.3]), P.stubSh, [...sk, P.stub]);
    for (const [u, v] of [
      [-12, 10.6],
      [-10.4, 16],
      [-7, 17.4],
      [1.4, 17.6],
      [5.6, 11.6],
      [6.8, 14],
      [4.6, 15.4],
      [8, 9.6],
      [-12.6, 13.4],
    ] as Pt[])
      pad.spot(
        h.m((x, y) => Math.abs(x - u) < 0.3 && Math.abs(y - v) < 0.3),
        P.dot,
        [P.stub, P.stubSh],
      );
  }

  // ---- kulaklık bandı: tepeyi aşar, uzak ucu gözlüğün arkasında kalır
  const e = (u: number, v: number) =>
      Math.hypot((u - (u < 0 ? -0.6 : 0)) / (u < 0 ? 15.6 : 16.8), (v + 1.2) / 18.4),
    ring = (a: number, b: number, u0: number, u1: number) =>
      h.m((u, v) => u > u0 && u < u1 && v < -1.6 && e(u, v) > a && e(u, v) < b);
  pad.shape(ring(0.76, 1, -20, 20), P.set, [
    [P.setSh, ring(0, 0.83, -20, 20)],
    [P.setHi, ring(0.9, 0.955, -13, 3.4)],
    [P.live, ring(0.94, 2, 7.4, 20)],
  ]);

  // ---- gözlük: kalın çerçeve, camın içinde göz
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const t = near ? 1.9 : 1.6,
      out = h.poly(
        [u0 + 0.6, v0],
        [u1 - 0.6, v0],
        [u1, v0 + 0.6],
        [u1, v1 - 1],
        [u1 - 1, v1],
        [u0 + 1, v1],
        [u0, v1 - 1],
        [u0, v0 + 0.6],
      ),
      inn = h.poly([u0 + t, v0 + t + 0.4], [u1 - t, v0 + t + 0.4], [u1 - t, v1 - t], [u0 + t, v1 - t]);
    pad.shape(
      out,
      P.setSh,
      [
        [P.setHi, h.m((u, v) => v > v0 + 0.5 && v < v0 + 1.1 && u > u0 + 1.4 && u < u1 - 3)],
        [P.skinSh, inn],
      ],
      0,
    );
    if (r.eyes === 'glare') {
      const k = (u: number, v: number) => (u - u0) / (u1 - u0) + ((v - v0) / (v1 - v0)) * 0.6;
      pad.spot((x, y) => inn(x, y), P.live);
      pad.spot((x, y) => inn(x, y) && h.m((u, v) => k(u, v) < 1.16)(x, y), P.liveHi);
      pad.spot(
        (x, y) => inn(x, y) && h.m((u, v) => k(u, v) < 0.62 || (k(u, v) > 0.84 && k(u, v) < 1.04))(x, y),
        '#ffffff',
      );
      return;
    }
    pad.spot(inn, P.skin);
    const e = (big ? EYE : EYE_S)[r.eyes][near ? 0 : 1],
      wpx = e[0].length / pad.k,
      hpx = e.length / pad.k;
    stamp(
      pad,
      h,
      (u0 + u1 - wpx) / 2,
      (v0 + v1 + 0.6 - hpx) / 2 + (r.eyes === 'smug' && big ? 0.3 : 0),
      e,
      FK,
    );
    // cam yansıması: üst dış köşede sert çizgi
    if (big && r.eyes !== 'wide')
      pad.spot(
        (x, y) =>
          inn(x, y) &&
          h.m((u, v) => {
            const q = u1 - u - (v - v0);
            return v < v0 + 5.4 && q > -1.4 && q < -0.3;
          })(x, y),
        '#bfe9f5',
      );
  };
  // sap kulağa gider
  pad.shape(h.limb([8, -2, 1.1], [12, -1.8, 1.1]), P.setSh, [], 0);
  lens(-15.8, -6.6, -6.2, 5.4, false);
  lens(-4.4, 9.6, -6.2, 5.8, true);
  pad.shape(h.poly([-7.4, -3.2], [-3.6, -3.2], [-3.6, -1], [-7.4, -1]), P.setSh, [], 0);

  // ---- burun: köprüden iner, ucu iri; altında mürekkep çizgi
  const nose = any(
    h.limb([-5.6, -0.4, 1.2], [-7.2, 3.6, 2], [-8.4, 6, 3.1]),
    h.limb([-6, 7.2, 1.9], [-5.6, 7.4, 1.9]),
  );
  pad.spot(nose, P.skin);
  pad.spot((x, y) => nose(x, y) && lee(nose, 1.5, 0.5)(x, y), P.skinSh);
  pad.spot(h.limb([-7.4, 1.6, 0.4], [-9.2, 5, 0.8]), P.skinHi);
  pad.spot(h.limb([-4.6, 0.6, 0.35], [-4.5, 4, 0.4], [-4, 7, 0.45]), P.nose);
  pad.spot(
    h.limb([-10.8, 7.6, 0.35], [-9.4, 9, 0.4], [-6.6, 9.3, 0.4], [-4.4, 8.9, 0.4], [-3.9, 7.4, 0.35]),
    INK,
  );

  // ---- kaş: kalın, düz; çatılınca iç ucu gözlüğe iner
  const b = r.brow,
    o2 = Math.max(0, b);
  for (const m of [
    h.poly(
      [-3.6, -9.3 + b * 1.6],
      [1, -10.4 + b * 0.4],
      [7, -10.6 - o2 * 1.1],
      [9.2, -9.2 - o2 * 1.2],
      [3, -7.6 + b * 0.2],
      [-3.4, -6.4 + b * 1.3],
    ),
    h.poly(
      [-13.6, -9.5 - o2 * 0.8],
      [-10.4, -10.5],
      [-7.2, -9.3 + b * 1.6],
      [-7.4, -6.5 + b * 1.3],
      [-10.6, -7.8],
      [-13.2, -7.6 - o2 * 0.6],
    ),
  ])
    pad.spot(m, P.hair, [P.skin, P.skinSh, P.skinHi, P.setSh, P.setHi]);
  if (big)
    pad.spot(h.limb([-1.4, -9 + b, 0.3], [2.4, -9.7 + b * 0.3, 0.3], [6, -9.8 - o2, 0.3]), P.hairHi, [
      P.hair,
    ]);

  mouthOf(pad, h, r.mouth);

  // ---- yakın kulak yastığı iki kat, canlı ışığı, mikrofon
  const boom = h.limb([12.8, 8, 1.3], [10.8, 15, 1.2], [6, 19.2, 1.1], [3, 18.6, 1.1]);
  pad.shape(boom, P.set, [[P.setHi, h.limb([11.4, 10, 0.3], [9.8, 14.6, 0.3])]]);
  const mic = h.m(inOval(1.4, 17.2, 3.7, 3.2));
  pad.shape(mic, P.set, [
    [P.setSh, lee(mic, 1.6, 1.2)],
    [P.setHi, h.m(inOval(0.2, 15.8, 1.3, 0.8))],
  ]);
  if (big)
    for (const [u, v] of [
      [-0.6, 17.8],
      [1.2, 18],
      [2.6, 16.6],
    ] as Pt[])
      pad.spot(
        h.m((x, y) => Math.abs(x - u) < 0.3 && Math.abs(y - v) < 0.3),
        INK,
        [P.set, P.setSh],
      );
  const cup = h.m(inOval(13.4, 2, 5.7, 8.8));
  pad.shape(
    cup,
    P.set,
    [
      [P.setSh, lee(cup, 2.4, 1.6)],
      [P.setHi, h.limb([9.6, 0, 0.6], [10.8, -4.4, 0.7], [12.6, -5.6, 0.4])],
      [P.live, h.m((u) => u > 15) as Mask],
    ].map(([c, m], i) => [
      c,
      i === 2 ? (x: number, y: number) => (m as Mask)(x, y) && lee(cup, 1, 0)(x, y) : m,
    ]) as [string, Mask][],
  );
  const plate = h.m(inOval(14, 1.9, 3.4, 5.9));
  pad.shape(plate, '#454c6b', [[P.set, lee(plate, 1.4, 1)]], 0.5 * pad.k);
  pad.shape(
    h.poly([12.6, 0], [15.4, 0], [15.4, 2.8], [12.6, 2.8]),
    r.rec ? P.live : P.liveLo,
    r.rec ? [[P.liveHi, h.poly([12, -0.6], [14, -0.6], [14, 1.2], [12, 1.2])]] : [],
    0.5 * pad.k,
  );
}

// ---------- dizüstü
/** Kutular: jenerik katılımcı silueti (yüz yok, uygulama arayüzü yok); saç biçimi kutudan kutuya değişir. */
const TILE: [string, string][] = [
  ['#2b6f8c', '#8fd3e8'],
  ['#7a3f77', '#e5a3d6'],
  ['#99622d', '#ffcf87'],
  ['#3c4f99', '#a9b9ff'],
  ['#2f7a55', '#a4eabb'],
  ['#8c3a45', '#ffb0a4'],
];
const HAIRS: Mask[] = [
  (u, v) => v < 0.36 && u < 0.62,
  (u, v) => (v < 0.4 || Math.abs(u - 0.5) > 0.15) && v < 0.62,
  (_, v) => v < 0.33,
  (u, v) => v < 0.38 && u > 0.4,
  (u, v) => v < 0.34 || (Math.abs(u - 0.5) < 0.09 && v < 0.24),
  (u, v) => (v < 0.36 || u > 0.63) && v < 0.6,
];
function laptop(pad: InkPad, l: NonNullable<MuteRig['lap']>) {
  const [a, b, d, e] = l.scr,
    [lb, la] = l.lip,
    cols = l.cols ?? 3,
    rows = 2,
    grow = (p: Pt, q: Pt, k: number): Pt => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k],
    lid = inPoly([grow(a, d, 0.055), grow(b, e, 0.055), grow(d, a, 0.055), grow(e, b, 0.055)]),
    deck = inPoly([grow(e, b, 0.055), grow(d, a, 0.055), lb, la]);
  pad.shape(deck, P.metal, [[P.metalSh, lee(deck, 0, 2)]]);
  fillQuad(pad, [lerp(e, la, 0.26), lerp(d, lb, 0.26), lerp(d, lb, 0.74), lerp(e, la, 0.74)], (s, t) =>
    s < 0.06 || s > 0.94 || (s * 13) % 1 < 0.26 || (t * 3) % 1 < 0.22 ? null : P.set,
  );
  pad.shape(lid, P.metal, [
    [P.metalSh, lee(lid, 1.2, 0.8)],
    [P.shirtHi, (x, y) => !lid(x - 0.9, y - 0.9)],
  ]);
  const x = pad.k * Math.hypot(b[0] - a[0], b[1] - a[1]),
    y = pad.k * Math.hypot(e[0] - a[0], e[1] - a[1]),
    // piksel → kutu payı
    gx = (1.4 * cols) / x,
    gy = (1.4 * rows) / y;
  fillQuad(pad, l.scr, (s, t) => {
    const p = 2 / x,
      q = 2 / y;
    if (s < p || s > 1 - p || t < q || t > 1 - q) return INK;
    const A = ((s - p) / (1 - 2 * p)) * cols,
      B = ((t - q) / (1 - 2 * q)) * rows,
      i = Math.min(cols - 1, Math.floor(A)),
      j = Math.min(rows - 1, Math.floor(B)),
      u = A - i,
      v = B - j,
      n = j * cols + i,
      [bg, fg] = TILE[n % TILE.length],
      m = Math.min(Math.min(u, 1 - u) / gx, Math.min(v, 1 - v) / gy);
    if (n === l.speak ? m < 0.6 : m < 1) return P.screen;
    if (n === l.speak && m < 2.4) return P.live;
    const hd = Math.hypot((u - 0.5) * 1.15, v - 0.42) < 0.2,
      hr = Math.hypot((u - 0.5) * 1.08, v - 0.4) < 0.25 && HAIRS[n % HAIRS.length](u, v);
    if (hr && pad.k > 1) return P.screen;
    if (hd || Math.hypot((u - 0.5) * 0.95, (v - 1.04) * 1.1) < 0.38) return fg;
    return bg;
  });
  // kamera
  const cam = lerp(grow(a, d, 0.03), grow(b, e, 0.03), 0.5);
  pad.spot(inOval(...cam, 0.5, 0.5), INK);
}
const grips = (pad: InkPad, g: Pt[]) =>
  g.forEach(([x, y], i) => {
    const f = taper([x, y, 2.1], [x + 0.7, y + 5, 2]);
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.8, 1.6)],
        ...(i < 2 ? [[P.skinHi, inOval(x - 0.4, y - 0.4, 0.8, 0.9)] as [string, Mask]] : []),
      ],
      0.5 * pad.k,
    );
  });

/** Kapalı dizüstü: iki kat metal, arada ışık sızan yarık. */
function shut(pad: InkPad, [a, b]: [Pt, Pt], leak: boolean) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    j = at(a, Math.atan2(b[1] - a[1], b[0] - a[0])),
    top = j.poly([0, -4.4], [d - 0.8, -4.4], [d, -3.4], [d, 0], [0, 0]),
    low = j.poly([0, 0], [d, 0], [d, 3.4], [d - 1, 4.4], [0, 4.4]);
  // keskin yüzey ışıkta: sol/üst kat açık, alt kat gölgede
  pad.shape(low, P.metalSh, [[P.set, j.m((u, v) => v > 3 && u > 3 && u < d - 3)]]);
  pad.shape(top, P.metal, [
    [P.shirtHi, j.m((_, v) => v < -2.8)],
    [P.metalSh, j.m((u) => u > d - 5 && u < d - 4.2)],
  ]);
  if (leak)
    pad
      .spot(j.limb([1, 0.2, 0.5], [d - 1, 0.2, 0.5]), P.live)
      .spot(j.limb([1, 0.2, 0.5], [d * 0.5, 0.2, 0.5]), P.liveHi, [P.live]);
}

// ---------- figür
export function drawMute(r: MuteRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S),
    T = at(r.chest, r.tilt),
    sL = T.p(-MUTE_INK_BONES.shoulder, 5),
    sR = T.p(MUTE_INK_BONES.shoulder, 5),
    limb = (s: Pt, l: Limb, side: 1 | -1) => {
      const el = arm(pad, s, l);
      if (l.hand === 'up') pointUp(pad, l.ha);
      else if (l.hand === 'fist')
        fist(pad, l.ha, l.turn ?? Math.atan2(l.ha[1] - el[1], l.ha[0] - el[0]) - Math.PI / 2, side);
    };
  r.under?.(pad);
  leg(pad, [r.hip[0] + 9, r.hip[1] + 2], r.legR[0], r.legR[1], 1, true);
  leg(pad, [r.hip[0] - 9, r.hip[1] + 2], r.legL[0], r.legL[1], -1);
  if (r.R.back) limb(sR, r.R, 1);
  if (r.L.back) limb(sL, r.L, -1);
  torso(pad, r);
  headOf(pad, r);
  r.mid?.(pad);
  if (r.shut) shut(pad, r.shut, r.rec);
  if (!r.R.back) limb(sR, r.R, 1);
  if (!r.L.back) limb(sL, r.L, -1);
  if (r.lap) {
    laptop(pad, r.lap);
    grips(pad, r.lap.grip);
  }
  return pad;
}

// ---------- pozlar (iskelet `mute-entrance.ts` ile aynı)
const GLOW: [string, string, string] = ['#ffffff', P.live, P.liveLo];
const prep = (f: number): MuteRig => ({
  hip: [66, 98 + f * 2],
  chest: [57, 66 + f * 3],
  tilt: -0.24,
  head: [47, 46 + f * 4],
  nod: -0.2,
  eyes: 'glare',
  mouth: 'grit',
  brow: 1.4,
  tie: [
    [-3 - f, 18],
    [-9 - f * 2, 34],
  ],
  L: { el: [31, 84 + f * 3], ha: [52.5, 94 + f * 2], hand: 'fist', turn: 0.34 },
  R: { el: [92, 82 + f * 2], ha: [78, 100.5 + f * 2], hand: 'fist', turn: 0.34 },
  legL: [
    [37, 110 + f],
    [27, 134],
  ],
  legR: [
    [91, 113 + f],
    [97, 134],
  ],
  rec: f === 1,
  shut: [
    [46, 89 + f * 2],
    [103, 110 + f * 2],
  ],
});
const DRAW: MuteRig[] = [
  // çekiş: gövde açılır, dizüstü sola doğru yatay savrulur
  {
    hip: [63, 95],
    chest: [60, 63],
    tilt: -0.1,
    head: [51, 40],
    nod: -0.12,
    eyes: 'glare',
    mouth: 'grit',
    brow: 1.4,
    tie: [
      [5, 17],
      [18, 27],
    ],
    L: { el: [30, 76], ha: [28, 91], hand: 'fist', turn: 0.65 },
    R: { el: [96, 78], ha: [101, 95], hand: 'fist', back: true },
    legL: [
      [35, 111],
      [27, 134],
    ],
    legR: [
      [90, 113],
      [97, 134],
    ],
    rec: true,
    shut: [
      [34, 96],
      [4, 74],
    ],
    mid: (pad) => slash(pad, [61, 84], 57, 24, -24, 178, 2.3, GLOW),
  },
  // yukarı savuruş: tam uzama, dizüstü tepede açılmaya başlar
  {
    hip: [62, 92],
    chest: [62, 58],
    tilt: 0.06,
    head: [58, 35],
    nod: -0.04,
    eyes: 'wide',
    mouth: 'open',
    brow: 1,
    tie: [
      [7, 13],
      [20, 13],
    ],
    L: { el: [32, 44], ha: [32, 25], hand: 'fist', back: true, turn: -0.45 },
    R: { el: [96, 74], ha: [102, 90], hand: 'fist', back: true },
    legL: [
      [38, 110],
      [28, 134],
    ],
    legR: [
      [88, 111],
      [96, 134],
    ],
    rec: true,
    under(pad) {
      slash(pad, [64, 66], 57, 24, 130, 262, 1, GLOW);
      shut(
        pad,
        [
          [37, 29],
          [25, 4],
        ],
        true,
      );
    },
  },
];
/** donan poz; `f` 0 vuruş, 1–2 rüzgâr (kravat, konuşan kutu, kayıt noktası) */
const hit = (f: number): MuteRig => ({
  hip: [64, 96],
  chest: [66, 64],
  tilt: 0.1,
  head: [62, 39],
  nod: -0.1,
  eyes: 'wide',
  mouth: 'shout',
  brow: 1.2,
  tie: [
    [6 + f, 15 - f],
    [21 + (f % 2) * 2, 21 - f * 3],
  ],
  L: { el: [35, 84], ha: [38, 102], hand: 'none' },
  R: { el: [99, 58], ha: [96.5, 36], hand: 'up', back: true },
  legL: [
    [39, 113],
    [27, 134],
  ],
  legR: [
    [92, 112],
    [99, 134],
  ],
  rec: f !== 1,
  lap: {
    scr: [
      [15, 67.5],
      [57, 61.5],
      [61, 92],
      [19, 101.5],
    ],
    lip: [
      [68, 98],
      [22, 110.5],
    ],
    speak: [0, 4, 2][f],
    grip: [
      [32, 104.6],
      [36.6, 103.6],
      [41.2, 102.4],
      [45.8, 101.2],
    ],
  },
});
/** VS duruşu: dizüstü yüzün sağında yan dönük; sol yan boş (ad plakası ve ipucu sütunu oraya gelir). */
const vs = (mouth: Mouth, eyes: Eyes, f: number, brow = eyes === 'wide' ? -0.6 : 0.3): MuteRig => ({
  hip: [60, 98],
  chest: [60, 64],
  tilt: 0.02,
  head: [58, 38],
  nod: mouth === 'shout' ? -0.05 : 0,
  eyes,
  mouth,
  brow,
  tie: [
    [-1, 18],
    [-2, 33],
  ],
  L: { el: [32, 86], ha: [39.5, 103], hand: 'fist', turn: -0.1 },
  R: { el: [93, 84], ha: [82, 71], hand: 'none', keep: true },
  legL: [
    [46, 114],
    [42, 134],
  ],
  legR: [
    [74, 114],
    [78, 134],
  ],
  rec: f % 2 === 0,
  lap: {
    scr: [
      [72.5, 45.5],
      [88, 38.5],
      [88.6, 60.5],
      [73, 61.5],
    ],
    lip: [
      [89.6, 65],
      [71, 66],
    ],
    speak: [0, 3, 1, 2][f],
    cols: 2,
    grip: [
      [76.6, 63.6],
      [80.8, 63.4],
      [85, 63],
    ],
  },
});
const RIGS: Record<string, () => MuteRig> = {
  prep0: () => prep(0),
  prep1: () => prep(1),
  draw0: () => DRAW[0],
  draw1: () => DRAW[1],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  vs0: () => vs('open', 'smug', 0),
  vs1: () => vs('shout', 'wide', 1),
  vs2: () => vs('smirk', 'smug', 2),
  vs3: () => vs('smirk', 'blink', 3),
};
/** `MUTE_ENTRANCE.frames` ile aynı 11 anahtar, 240×280. */
export const MUTE_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawMute(r()), 2)]),
);
/** Saçılan davet (20×20 birim, 40×40 px): spiralli takvim yaprağı, öğle arası işaretli; dikey eksende döner. */
const invite = (i: number) => (): InkFrame => {
  const pad = bossPad(20, 20, 2),
    w = [6.5, 4.5, 1.5, 4.5, 1.5, 4.5][i],
    y = 10.5 + [0, 0, -1, -1, 0, 1][i],
    [x0, x1, y0, y1] = [10 - w, 10 + w, y - 6.5, y + 6.5],
    box =
      (a: number, b: number, c: number, d: number): Mask =>
      (u, v) =>
        u > a && u < b && v > c && v < d;
  pad.shape(box(x0, x1, y0, y1), '#fffaf0', [
    ['#c9c5d2', any(box(x0, x1, y1 - 1, y1), box(x1 - 1, x1, y0, y1))],
  ]);
  if (i === 3) {
    // arka yüz: zarf kapağı
    pad.spot(taper([x0, y0, 0.45], [10, y + 0.6, 0.45], [x1, y0, 0.45]), '#9d9db0', ['#fffaf0', '#c9c5d2']);
    return pad.frame(0, [0, 0]);
  }
  pad.shape(
    box(x0, x1, y0, y0 + 4),
    '#ea4257',
    [
      ['#a81f3b', any(box(x1 - 1, x1, y0, y0 + 4), box(x0, x1, y0 + 3, y0 + 4))],
      ['#ff9a96', box(x0, x1 - 1, y0, y0 + 0.9)],
    ],
    1,
  );
  if (w < 2) return pad.frame(0, [0, 0]);
  // günler tam piksel ızgarada (3×2 px); işaretli kutu öğle arası
  const n = w > 5 ? 5 : 3,
    [X, Y] = [Math.round(x0 * 2) + 3, Math.round(y0 * 2) + 11],
    fill = (c: string, a: number, b: number, d: number, e: number) => {
      for (let q = b; q < b + e; q++) for (let r = a; r < a + d; r++) pad.px(c, r, q);
    };
  for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) fill('#a9a6ba', X + c * 4, Y + r * 4, 3, 2);
  const [u, v] = [X + (n - 2) * 4, Y + 4];
  fill(P.rec, u - 2, v - 2, 7, 6);
  fill('#ffffff', u, v, 3, 2);
  for (const a of [x0 + 1.75, x1 - 2.75]) {
    pad.shape(
      box(a, a + 1, y0 - 1.5, y0 + 1.5),
      P.metal,
      [[P.metalSh, box(a, a + 1, y0 + 0.5, y0 + 1.5)]],
      1,
    );
  }
  return pad.frame(0, [0, 0]);
};
export const MUTE_INK_PROPS = Array.from({ length: 6 }, (_, i) => invite(i));
/** Motorun `ENTRANCES.mute` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan davet `prop.px` 2. */
export const MUTE_INK_ENTRANCE = {
  ...inkEntrance(MUTE_ENTRANCE, MUTE_INK_FIGURE),
  prop: { ...MUTE_ENTRANCE.prop, frames: MUTE_INK_PROPS, px: 2 },
};
/** Ek: öfkeli VS duruşu (camlar parlar, dişler sıkılı); bugünkü sette karşılığı yok. */
export const MUTE_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawMute(vs('grit', 'glare', 0, 1.4)), 2),
  mad1: () => finish(drawMute(vs('shout', 'smug', 1, 1.4)), 2),
};
