import type { Cel, Pt } from './cel';
import {
  at,
  bossPad,
  fillQuad,
  finish,
  inkEntrance,
  INK,
  lerp,
  ribbon,
  stamp,
  taper,
  type Joint,
  type Node,
  type Quad,
} from './boss-ink-kit';
import { KILIT_ENTRANCE } from './kilitcioglu-entrance';
import { any, inLimb, inOval, inPoly, lee, smooth, type InkFrame, type InkPad, type Mask } from './pinar-ink';

/**
 * Kilitçioğlu, ince piksel (Cenk 2026-12-23: "tamam ince pixel yapalım diğer bossları ve karakterleri"). Aynı adam, aynı
 * hareket: iskelet ve kare sırası `kilitcioglu-entrance.ts` ile birebir, tuval iki katı (240×280; ayak tabanı 268).
 * Kelepçesinden savurduğu dev kronometre yere çakılır, asma kilit kapanır, zaman 17:59'da donar. Kimlik: kel tepe, üç
 * lüle yan saç, iri burun, ince çerçeveli kehribar cam, çatık kaş, pala bıyık, kısa kollu beyaz gömlek, düz kırmızı
 * kravat. Çizgi dili kahramanlarınki; sağ kenarda kehribar ışık. `S` 1 ile aynı iskeletten büst (64×72) çıkar.
 */
export const KILIT_INK_PAL = {
  skin: '#e8b08a',
  skinSh: '#bd7a5d',
  skinHi: '#ffe2c0',
  nose: '#8b4a39',
  hair: '#3b3344',
  hairSh: '#251f2c',
  hairHi: '#75678a',
  shirt: '#ebe7ec',
  shirtSh: '#b5acc0',
  shirtLo: '#857b93',
  shirtHi: '#ffffff',
  pants: '#363c48',
  pantsSh: '#22262f',
  pantsHi: '#596374',
  far: '#242932',
  farSh: '#191c23',
  shoe: '#3a3c48',
  shoeSh: '#20212a',
  shoeHi: '#9298a8',
  tie: '#d63629',
  tieSh: '#8c1a1c',
  tieHi: '#ff8465',
  gold: '#f0b531',
  goldSh: '#b0701c',
  goldLo: '#74420f',
  goldHi: '#fff3b4',
  dial: '#fbf2da',
  dialSh: '#dbc69b',
  steel: '#8e98ad',
  steelSh: '#545d73',
  steelHi: '#e9eef5',
  belt: '#4e2f26',
  beltHi: '#83553c',
  mouth: '#4a0d18',
  tongue: '#d8606a',
  sec: '#e0262e',
  secSh: '#7a1016',
  amber: '#ff9a3c',
  amberHi: '#ffd27a',
  amberLo: '#c8601c',
  hot: '#fff6d8',
  lens: '#f2aa58',
  lid: '#d88742',
  lidSh: '#a55a28',
  iris: '#7c3a12',
  paper: '#fbf9f2',
  paperSh: '#b9bbc9',
  stone: '#d3b298',
  stoneSh: '#8f6d59',
  stoneHi: '#f7dfc8',
  dark: '#1c1014',
} as const;
const P = KILIT_INK_PAL;
const W = 120,
  H = 140,
  FOOT = 134;
/** Ölçüler (birim): baş boyu tepe–çene 40; omuz genişliği yarısı 18. */
export const KILIT_INK_BONES = { head: 40, shoulder: 18, palm: 11.8 };

type Eyes = 'glare' | 'wide' | 'mean' | 'blink';
type Mouth = 'shut' | 'grit' | 'open' | 'shout';
interface Arm {
  el: Pt;
  ha: Pt;
  /** parmakların baktığı yön (radyan, 0 aşağı) */
  g?: number;
  /** ön kol üst kolun önünden geçer */
  front?: boolean;
  back?: boolean;
  /** el çizilmez (büst) */
  bare?: boolean;
}
interface Clock {
  at: Pt;
  r: number;
  /** kelepçenin yönü (radyan, 0 yukarı) */
  a: number;
  /** kilit açıklığı; 0 kapalı */
  open: number;
  /** saniye kolu (tur) */
  sec: number;
  num?: boolean;
  /** çarpma ışığı: kadran kehribar, kelepçe beyaz */
  lit?: boolean;
  back?: boolean;
}
export interface KilitRig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  brow: number;
  lift: number;
  tie: Pt[];
  L: Arm;
  R: Arm;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  clock?: Clock;
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const fine = (pad: InkPad) => pad.k > 1;
const pleat = (pad: InkPad, c: string, only: string[], ...n: Node[]) => pad.spot(taper(...n), c, only);

// ---------- bacak, kol, el
function leg(pad: InkPad, hip: Pt, knee: Pt, foot: Pt, dir: number, far = false) {
  const ank: Pt = [foot[0], foot[1] - 7],
    [x, y] = foot,
    q = (u: number, v: number): Pt => [x + u * dir, y + v],
    shoe = inPoly(
      smooth([
        q(-6, -10),
        q(3, -10),
        q(8, -7.4),
        q(13, -5),
        q(14.4, -1.4),
        q(13.4, 0),
        q(-6.4, 0),
        q(-7, -4),
      ]),
    );
  pad.shape(shoe, P.shoe, [
    [P.shoeSh, (_, b) => b > y - 3.4],
    [P.shoeHi, inLimb([q(6, -7), q(10, -5.4)], 0.7)],
    [INK, (_, b) => b > y - 0.9],
  ]);
  const m = taper(
      [...hip, 9.4],
      [...lerp(hip, knee, 0.55), 9],
      [...knee, 7.9],
      [...lerp(knee, ank, 0.55), 6.8],
      [...ank, 6.3],
    ),
    base = far ? P.far : P.pants,
    sh = far ? P.farSh : P.pantsSh;
  pad.shape(m, base, [
    [sh, lee(m, 4.6, 1.4)],
    ...(far
      ? []
      : [[P.pantsHi, (a, b) => !m(a - 3.4, b - 1.6) && m(a - 1.6, b) && b < knee[1] + 8] as [string, Mask]]),
  ]);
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

/** Kısa kollu gömlek: kumaş üst kolun üçte ikisinde biter, dirsekten sonrası çıplak kalın ön kol. */
function arm(pad: InkPad, s: Pt, l: Arm, rim: boolean) {
  const skin = () => {
    const f = taper(
        [...lerp(s, l.el, l.front ? 0.82 : 0.5), 5.7],
        [...l.el, 5.7],
        [...lerp(l.el, l.ha, 0.34), 6.1],
        [...lerp(l.el, l.ha, 0.78), 4.5],
        [...l.ha, 4],
      ),
      j = at(l.el, Math.atan2(l.ha[1] - l.el[1], l.ha[0] - l.el[0])),
      d = Math.hypot(l.ha[0] - l.el[0], l.ha[1] - l.el[1]),
      // ışık hep sol üstten: kolun üst kenarı
      up = Math.cos(j.a) >= 0 ? -1 : 1;
    pad.shape(f, P.skin, [
      [P.skinSh, lee(f, 2.2, 2.2)],
      [P.skinHi, j.limb([d * 0.2, 3.6 * up, 0.5], [d * 0.42, 3.4 * up, 0.8], [d * 0.6, 2.4 * up, 0.4])],
    ]);
    if (fine(pad)) {
      // kas çizgisi ve dirsek kıvrımı
      const only = [P.skin, P.skinHi];
      pad.spot(
        j.limb([d * 0.3, 0.6 * up, 0.3], [d * 0.5, 1.2 * up, 0.6], [d * 0.7, 0.4 * up, 0.3]),
        P.skinSh,
        only,
      );
      pad.spot(j.limb([-1.4, -2.6, 0.3], [0.4, 0, 0.5], [-1, 2.6, 0.3]), P.skinSh, only);
    }
  };
  const sleeve = () => {
    const c = at(s, Math.atan2(l.el[1] - s[1], l.el[0] - s[0])),
      n = Math.hypot(l.el[0] - s[0], l.el[1] - s[1]),
      m = any(
        c.limb([0, 0, 8.3], [n * 0.36, 0, 8.6]),
        c.poly([n * 0.3, -8.6], [n * 0.66, -8.8], [n * 0.72, 0], [n * 0.66, 8.8], [n * 0.3, 8.6]),
      );
    pad.shape(m, P.shirt, [
      [P.shirtSh, lee(m, 3.8, 2)],
      [P.shirtHi, (x, y) => !m(x - 3, y - 2.4) && m(x - 1, y - 0.8)],
      ...(rim ? [[P.amber, (x, y) => !m(x + 1, y - 0.4) && x > s[0] + 1] as [string, Mask]] : []),
    ]);
    const only = [P.shirt, P.shirtHi];
    // kol ağzı: katlı bant; omuzdan inen iki kıvrım
    pad.spot(c.limb([n * 0.56, -9, 0.34], [n * 0.61, 0, 0.34], [n * 0.56, 9, 0.34]), P.shirtLo, [
      ...only,
      P.shirtSh,
    ]);
    pleat(
      pad,
      P.shirtSh,
      only,
      [...c.p(n * 0.2, 6.4), 0.3],
      [...c.p(n * 0.34, 1.4), 1.1],
      [...c.p(n * 0.28, -3.4), 0.3],
    );
    pleat(
      pad,
      P.shirtSh,
      only,
      [...c.p(n * 0.42, 7.4), 0.4],
      [...c.p(n * 0.48, 3), 0.9],
      [...c.p(n * 0.46, -1), 0.2],
    );
  };
  for (const f of l.front ? [sleeve, skin] : [skin, sleeve]) f();
}

/** Kelepçeyi kavrayan yumruk: el sırtı, dört parmak, üstten kapanan başparmak. */
function fist(pad: InkPad, o: Pt, a: number, s: 1 | -1) {
  const j = at(o, a),
    back = j.soft(
      [-5.4 * s, -4.6],
      [4.8 * s, -4.8],
      [5.9 * s, -0.4],
      [5 * s, 3.2],
      [-5 * s, 3.2],
      [-6 * s, -0.4],
    );
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 2, 0.8)]]);
  for (let i = 3; i >= 0; i--) {
    const u = (-4.2 + i * 2.8) * s,
      f = j.limb([u, 0.2, 1.55], [u, 4, 1.5]);
    pad.shape(
      f,
      P.skin,
      [
        [P.skinSh, lee(f, 0.4, 1.3)],
        ...(i < 2 ? [[P.skinHi, j.m(inOval(u - 0.4, -0.2, 0.7, 0.9))] as [string, Mask]] : []),
      ],
      0.5 * pad.k,
    );
  }
  const th = j.limb([-5.2 * s, -3, 1.8], [-2.4 * s, -1.6, 1.7], [1.4 * s, -1.4, 1.4]);
  pad.shape(th, P.skin, [[P.skinSh, lee(th, 0.5, 1.2)]], 0.5 * pad.k);
}

// ---------- gövde
function torso(pad: InkPad, r: KilitRig) {
  const T = at(r.chest, r.tilt),
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]);
  pad.shape(
    T.poly(
      [-16.4, len - 6],
      [17.4, len - 6],
      [17.8, len + 7],
      [4, len + 11],
      [-5, len + 11],
      [-17.4, len + 7],
    ),
    P.pants,
    [
      [P.pantsSh, T.m((u) => u > 6)],
      [P.pantsSh, T.limb([0, len + 4, 0.6], [-0.6, len + 12, 0.6])],
    ],
  );
  const body = T.soft(
    [-7, -5],
    [-18.4, -1.2],
    [-22.2, 7],
    [-19.6, 16],
    [-20.6, len - 12],
    [-18.2, len],
    [0, len + 1],
    [18.2, len],
    [21.2, len - 12],
    [19.6, 16],
    [22.2, 7],
    [18.4, -1.2],
    [8, -5],
  );
  pad.shape(body, P.shirt, [
    [P.shirtSh, T.m((u, v) => u > 11.8 - Math.sin(v * 0.22) * 2.6)],
    [P.shirtSh, T.m((u, v) => v > len - 4.4 - Math.cos(u * 0.28) * 1.4 && u > -14)],
    [P.shirtHi, T.soft([-17, 1.6], [-10.4, -0.6], [-8.6, 3], [-14, 8.4], [-18.2, 9.6])],
  ]);
  const only = [P.shirt, P.shirtHi],
    pl = (c: string, on: string[], ...n: Node[]) => pad.spot(T.limb(...n), c, on);
  pl(P.shirtSh, only, [-18.6, 13, 0.3], [-12, 16, 1.3], [-6, 15, 0.3]);
  pl(P.shirtSh, only, [-19.4, 18, 0.3], [-14, 20.8, 0.9], [-10, 20.6, 0.2]);
  pl(P.shirtSh, only, [-19.4, len - 10, 0.4], [-11, len - 6.6, 1.2], [-5, len - 8.4, 0.2]);
  pl(P.shirtLo, [P.shirtSh], [19.4, 12, 0.3], [14.6, 17, 0.9], [11, 18, 0.2]);
  pl(P.shirtLo, [P.shirtSh], [20.4, len - 13, 0.3], [14, len - 9, 0.9], [9, len - 7.6, 0.2]);
  if (fine(pad)) {
    pl(P.shirtSh, only, [3.4, 8, 0.3], [3.2, len - 2, 0.3]);
    for (const v of [17, 25, 32]) if (v < len - 4) pad.spot(T.m(inOval(5.2, v, 0.8, 0.8)), P.shirtLo);
  }
  // cep
  pad.spot(T.poly([8, 10.6], [17.4, 10.6], [17.4, 12.4], [8, 12.4]), P.shirtHi);
  pad.spot(
    any(
      T.limb([8, 12.8, 0.3], [17.4, 12.8, 0.3]),
      T.limb([8, 12.8, 0.3], [8.2, 19.6, 0.3], [12.8, 21.8, 0.3], [17.4, 19.6, 0.3], [17.4, 12.8, 0.3]),
    ),
    P.shirtLo,
  );
  // kemer + toka
  const belt = T.poly([-18, len - 0.8], [18, len - 0.8], [18, len + 3.6], [-18, len + 3.6]);
  pad.shape(belt, P.belt, [[P.beltHi, T.m((u, v) => v < len + 0.7 && u < 2 && u > -15.4)]]);
  pad.shape(T.poly([-2.2, len - 1.6], [6.2, len - 1.6], [6.2, len + 4.2], [-2.2, len + 4.2]), P.steelHi, [
    [P.steel, T.m((u) => u > 4.4)],
    [P.belt, T.m((u, v) => u > -0.4 && u < 4.2 && v > len + 0.2 && v < len + 2.6)],
  ]);
  // boyun, açık yaka
  pad.shape(any(T.limb([-0.4, -9, 7], [0, 0, 6.8]), T.poly([-6, -1], [6, -1], [0.4, 9])), P.skinSh, [
    [P.skin, T.poly([-7.4, -4], [-2.6, -2], [0, 8], [-3, 6])],
  ]);
  const cl = T.poly([-8.8, -7], [-3, -3], [-0.4, 5], [-8.8, 9], [-13.4, -1.2]),
    cr = T.poly([8.8, -7], [4, -3], [1.4, 5], [9.2, 9], [14, -1.2]);
  pad.shape(cl, P.shirtHi, [[P.shirtSh, lee(cl, 0.2, 1.8)]]);
  pad.shape(cr, P.shirt, [[P.shirtSh, lee(cr, 2.4, 1.2)]]);
}

/** Düz kırmızı kravat: kanat ucu geniş, omurga boyunca kıvrılır; kelepçenin ve kolların önünden uçar. */
function tieOf(pad: InkPad, r: KilitRig) {
  const T = at(r.chest, r.tilt),
    b = r.tie.map(([u, v]) => T.p(u, v)),
    n = b.length,
    m = inPoly(
      ribbon(
        b,
        b.map((_, i) => (i === n - 1 ? 0.4 : i === n - 2 ? 4.9 : 2 + (3 * i) / n)),
      ),
    );
  pad.shape(m, P.tie, [
    [P.tieHi, (x, y) => !m(x - 1.7, y - 1) && m(x - 0.6, y - 0.4)],
    [P.tieSh, lee(m, 1.9, 1.1)],
  ]);
  if (fine(pad))
    for (let i = 1; i < n - 1; i++)
      pad.spot(taper([b[i][0] - 2.6, b[i][1] + 1.8, 0.3], [b[i][0] + 2.8, b[i][1] - 1.2, 0.7]), P.tieSh, [
        P.tie,
        P.tieHi,
      ]);
  const knot = T.soft([-3.2, 2.6], [3.8, 2.6], [2.8, 9], [-1.8, 9]);
  pad.shape(knot, P.tie, [
    [P.tieSh, lee(knot, 2, 0.6)],
    [P.tieHi, T.limb([-1.5, 4.4, 0.6], [-0.9, 7, 0.4])],
  ]);
}

// ---------- baş
const FK: Record<string, string> = {
  l: INK,
  c: P.lidSh,
  v: P.lid,
  d: P.lidSh,
  w: P.hot,
  q: P.amberHi,
  E: INK,
  I: P.iris,
  i: P.amberLo,
  g: '#ffffff',
};
/** yakın ve uzak göz; bakış sola (kahramana). `mean`: kapağın iç ucu iner, kaşla birlikte çatılır */
const EYE: Record<'mean' | 'wide' | 'blink', [string[], string[]]> = {
  mean: [
    [
      '......ccccccccccccc.',
      '...vvvvvvvvvvvllllll',
      '.vvvvvvvllllllllllll',
      'vvvllllllllllqqqqqll',
      'llllllqqqqqqqqwwwwwl',
      'lqqIEEEEEIwwwwwwwww.',
      '.wwIEggEEIwwwwwwwww.',
      '.wwIEgEEEIwwwwwwww..',
      '..wIEEEEEIwwwwwww...',
      '...wIiiiIwwwwwww....',
      '....ddddddddddd.....',
    ],
    [
      '.ccccccc.....',
      'llllllvvvvv..',
      'lllllllllvvvv',
      'lqqqqlllllllv',
      'lwwqqqqqqllll',
      'wIEEEEIwwqqll',
      'wIEggEIwwwww.',
      'wIEgEEIwwwww.',
      '.IEEEEIwwww..',
      '..IiiIwwww...',
      '...dddddd....',
    ],
  ],
  wide: [
    [
      '......llllllll......',
      '...lllqqqqqqqqlll...',
      '..lqqqwwwwwwwwqqql..',
      '.lwwwwwwwwwwwwwwwwl.',
      '.wwwwwwwwwwwwwwwwww.',
      'wwwwwwIIIIwwwwwwwwww',
      'wwwwwIEEEEIwwwwwwwww',
      'wwwwwIEggEIwwwwwwwww',
      'wwwwwIEgEEIwwwwwwwww',
      'wwwwwwIiiIwwwwwwwwww',
      '.wwwwwwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwwwwwww.',
      '..wwwwwwwwwwwwwwww..',
      '...qwwwwwwwwwwwwq...',
      '.....dddddddddd.....',
    ],
    [
      '...llllll....',
      '.llqqqqqqll..',
      'lqwwwwwwwwql.',
      'wwwwwwwwwwwl.',
      'wwwwwwwwwwwww',
      'wwIIIIwwwwwww',
      'wIEEEEIwwwwww',
      'wIEggEIwwwwww',
      'wIEgEEIwwwwww',
      'wwIiiIwwwwwww',
      '.wwwwwwwwwwww',
      '.wwwwwwwwwww.',
      '..wwwwwwwww..',
      '...qwwwwwq...',
      '....ddddd....',
    ],
  ],
  blink: [
    [
      '....cccccccccccc....',
      '..vvvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvvv.',
      'vvvvvvvvvvvvvvvvvvvv',
      'vvvvvvvvvvvvvvvvvvvv',
      'lvvvvvvvvvvvvvvvvvvl',
      'lllvvvvvvvvvvvvvvlll',
      '..llllvvvvvvvvllll..',
      '.....llllllllll.....',
      '......dddddddd......',
    ],
    [
      '...ccccccc...',
      '.vvvvvvvvvvv.',
      'vvvvvvvvvvvvv',
      'vvvvvvvvvvvvv',
      'vvvvvvvvvvvvv',
      'lvvvvvvvvvvvl',
      'lllvvvvvvvlll',
      '..lllllllll..',
      '....ddddd....',
    ],
  ],
};
/** büst boyu (1 px): göz haritaları elle */
const EYE_S: Record<'mean' | 'wide' | 'blink', [string[], string[]]> = {
  mean: [
    ['..ccccllll', 'vvlllllqql', 'lllqqqwwww', 'wIEEIwwww.', '.IEEIwww..', '..dddddd..'],
    ['lllvv.', 'qqlllv', 'wwqqll', 'IEEwww', 'IEEww.', '.ddd..'],
  ],
  wide: [
    ['..llllll..', '.qwwwwwwq.', 'wwwwwwwwww', 'wwIEEIwwww', 'wwIEEIwwww', '.wwwwwwww.', '..dddddd..'],
    ['.llll.', 'qwwwwq', 'wwwwww', 'IEEwww', 'IEEwww', 'wwwww.', '.ddd..'],
  ],
  blink: [
    ['..cccccc..', 'vvvvvvvvvv', 'vvvvvvvvvv', 'lvvvvvvvvl', '.llllllll.', '..dddddd..'],
    ['.cccc.', 'vvvvvv', 'vvvvvv', 'lvvvvl', '.llll.', '.dddd.'],
  ],
};

function mouthOf(pad: InkPad, h: Joint, m: Mouth) {
  if (m === 'shut') {
    pad.spot(h.limb([-9.4, 15, 0.4], [-5, 15.9, 0.6], [-0.6, 15, 0.4]), INK);
    pad.spot(h.limb([-7.4, 18, 0.4], [-5, 18.4, 0.7], [-2.6, 18, 0.4]), P.skinSh, [P.skin]);
    return;
  }
  if (m === 'grit') {
    const g = h.soft([-12.4, 11], [1.6, 11], [2, 14], [0.4, 17.4], [-5, 18], [-11.4, 17.4], [-13, 14]);
    pad.shape(g, '#ffffff', [
      [P.shirtSh, h.m((_, v) => v > 15.8)],
      ...[-10, -7.2, -4.4, -1.6].map((u): [string, Mask] => [P.shirtLo, h.m((x) => Math.abs(x - u) < 0.28)]),
      [P.shirtLo, h.m((_, v) => Math.abs(v - 14.8) < 0.3)],
    ]);
    return;
  }
  const big = m === 'shout',
    w = big ? 7.8 : 5.6,
    y0 = 9.4,
    y1 = big ? 20.8 : 17,
    g = h.soft(
      [-5.4 - w, y0],
      [-5.4 + w, y0],
      [-5.4 + w * 0.96, y0 + (y1 - y0) * 0.55],
      [-5.4 + w * 0.5, y1],
      [-5.4 - w * 0.5, y1],
      [-5.4 - w * 0.96, y0 + (y1 - y0) * 0.55],
    );
  pad.shape(g, P.mouth, [
    [P.tongue, h.m(inOval(-5.2, y1 + 0.2, big ? 5 : 3.4, big ? 3.8 : 2.4))],
    // üst dişler bıyığın altında
    ...(big ? [['#ffffff', h.m((_, v) => v < y0 + 4.6)] as [string, Mask]] : []),
    ...(big
      ? ([
          [P.shirtLo, h.m((u, v) => v < y0 + 4.6 && [-8.6, -5.2, -1.8].some((q) => Math.abs(u - q) < 0.26))],
        ] as [string, Mask][])
      : []),
  ]);
  if (big && fine(pad)) pad.spot(h.limb([-5.2, y1 - 2.6, 0.3], [-5.2, y1 - 0.6, 0.3]), P.tieSh, [P.tongue]);
}

function headOf(pad: InkPad, r: KilitRig) {
  const h = at(r.head, r.nod),
    big = fine(pad),
    shout = r.mouth === 'shout' ? 1 : r.mouth === 'open' ? 0.5 : 0;
  // kabarık yan saç: uzak yanda ince, yakın yanda üç lüle dışarı taşar
  const puff = (q: Node[], e = 0.96) => q.map(([u, v, a]) => h.m(inOval(u, v, a, a * e))),
    far = any(
      ...puff([
        [-14, -1, 4.2],
        [-14.4, 4, 3.8],
      ]),
    ),
    curls: Node[] = [
      [14, -5.4, 5],
      [16.4, 1.4, 5.5],
      [14.8, 8, 5.2],
      [11, 12.4, 4.4],
    ],
    near = any(...puff(curls));
  pad.shape(far, P.hair, [[P.hairHi, h.limb([-17, -1.6, 0.4], [-16, -3.6, 0.5])]]);
  pad.shape(near, P.hair, [
    [P.hairSh, lee(near, 2, 1.8)],
    [P.amber, (x, y) => !near(x + 0.9, y)],
  ]);
  const skull = any(inOval(0, -3.4, 15.4, 17), inOval(-2, 8, 13.4, 12));
  pad.shape(h.m(skull), P.skin, [
    [P.skinSh, h.m((u, v) => u > 3 && lee(skull, 5.2, 0)(u, v) && v < 6)],
    [P.skinSh, h.m((u, v) => v >= 5 && lee(skull, 5.6 + (v - 6) * 0.1, 2.4)(u, v))],
    // tepe parıltısı
    [P.skinHi, h.soft([-11, -10], [-8.6, -14.6], [-3.4, -17.6], [-1.4, -16.4], [-5.6, -13.6], [-8.6, -9.6])],
  ]);
  // şakaktan enseye saç; ön kenarı tırtıklı
  const tooth = (v: number) => (((v + 40) % 3) / 3) * 1.6;
  pad.spot(
    h.m((u, v) => skull(u, v) && v > -11.4 && v < 12.6 && u > 9 + Math.max(0, -5 - v) * 0.9 + tooth(v)),
    P.hair,
    [P.skin, P.skinSh, P.skinHi],
  );
  // lüle çizgileri: iki kısa parlak yay
  if (big)
    for (const [u, v, a] of curls.slice(0, 3)) {
      pad.spot(
        h.limb(
          [u - a * 0.5, v - a * 0.1, 0.4],
          [u - a * 0.1, v - a * 0.62, 0.55],
          [u + a * 0.4, v - a * 0.5, 0.35],
        ),
        P.hairHi,
        [P.hair],
      );
      pad.spot(
        h.limb([u - a * 0.7, v + a * 0.62, 0.35], [u, v + a * 0.92, 0.45], [u + a * 0.7, v + a * 0.5, 0.35]),
        INK,
        [P.hair, P.hairSh],
      );
    }
  // kulak
  const ear = h.m(inOval(10.4, 2.6, 3.9, 5.5));
  pad.shape(ear, P.skin, [
    [P.skinSh, lee(ear, 1.4, 1.2)],
    [P.nose, h.limb([10.4, -0.4, 0.35], [9, 2.4, 0.4], [10.2, 5, 0.5])],
  ]);
  const sk = [P.skin, P.skinHi];
  if (big) {
    // alın çizgileri, yanak, şakak damarı
    pad.spot(h.limb([-9.6, -9.9, 0.3], [-3, -11, 0.5], [4.4, -10.2, 0.3]), P.skinSh, sk);
    pad.spot(h.limb([-7, -13.2, 0.3], [-2, -14, 0.45], [3.4, -13.2, 0.3]), P.skinSh, [P.skin]);
    if (r.brow > 1)
      pad.spot(h.limb([6.4, -14, 0.4], [7.6, -11.6, 0.4], [6.4, -10, 0.4], [7.8, -8, 0.4]), P.nose, [
        ...sk,
        P.skinSh,
      ]);
    pad.spot(h.limb([4.4, 7.4, 0.3], [5.2, 10, 0.45], [4.6, 13, 0.3]), P.skinSh, sk);
  }

  mouthOf(pad, h, r.mouth);

  // ---- pala bıyık: iki kalın kanat, uçlar aşağı; bağırınca kanatlar kalkar
  const k = r.lift,
    wingF = h.limb(
      [-8, 8.2 - shout, 2.9],
      [-13, 8.8 - shout - k * 0.4, 3.6],
      [-18, 10.6 - k, 2.5],
      [-21.4, 13.6 - k * 1.8, 0.9],
    ),
    wingN = h.limb(
      [-7.6, 8 - shout, 3.2],
      [-1.4, 8.8 - shout - k * 0.3, 4.2],
      [5, 11.2 - k * 0.8, 3.3],
      [9.8, 15.2 - k * 1.8, 1],
    ),
    hair = [P.hair];
  pad.shape(wingF, P.hair, [
    [P.hairSh, lee(wingF, 0.6, 1.8)],
    [P.hairHi, h.limb([-10.6, 6.8 - shout, 0.35], [-14, 7 - shout - k * 0.4, 0.55], [-17.4, 9 - k, 0.35])],
  ]);
  pad.shape(wingN, P.hair, [
    [P.hairSh, lee(wingN, 0.8, 2)],
    [P.hairHi, h.limb([-4.4, 6.4 - shout, 0.4], [-0.6, 6.6 - shout - k * 0.3, 0.6], [4, 9 - k * 0.8, 0.4])],
  ]);
  if (big)
    for (const [u, v] of [
      [-6, 8.4],
      [-2.4, 9],
      [1.4, 10.2],
      [4.6, 11.8],
    ] as Pt[])
      pad.spot(
        h.limb([u, v - shout - k * 0.5, 0.3], [u + 2.6, v + 2.6 - shout - k * 0.7, 0.3]),
        P.hairHi,
        u > -3 && u < 3 ? [...hair, P.hairSh] : hair,
      );

  // ---- ince çerçeveli kehribar cam
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const cu = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      a = (u1 - u0) / 2,
      b = (v1 - v0) / 2,
      box = (g: number) =>
        h.m((u, v) => (Math.abs(u - cu) / (a - g)) ** 4 + (Math.abs(v - cv) / (b - g)) ** 4 <= 1),
      inn = box(big ? 0.9 : 0.5);
    pad.shape(inn, P.lens, [], big ? 2 : 1);
    if (big) pad.spot(h.limb([u0 + 2.4, v0 + 0.2, 0.28], [u1 - 3, v0 + 0.2, 0.28]), P.hairHi, [INK]);
    const d = (u: number, v: number) => (u - u0) / (u1 - u0) + ((v - v0) / (v1 - v0)) * 0.6;
    if (r.eyes === 'glare') {
      pad.spot(inn, P.amberHi);
      const beam = (lo: number, hi: number, c: string) =>
        pad.spot((x, y) => inn(x, y) && h.m((u, v) => d(u, v) > lo && d(u, v) < hi)(x, y), c);
      beam(1.2, 9, P.amber);
      beam(-9, 0.44, '#ffffff');
      beam(0.64, 0.84, '#ffffff');
      return;
    }
    const e = (big ? EYE : EYE_S)[r.eyes][near ? 0 : 1],
      wpx = e[0].length / pad.k,
      hpx = e.length / pad.k;
    // harita camın dışına taşmaz
    const keep = pad.d.slice();
    stamp(pad, h, cu - wpx / 2, cv - hpx / 2 + (r.eyes === 'mean' ? 0.7 : 0.1), e, FK);
    const [ox, oy] = [0.5 / pad.k, 0.5 / pad.k];
    for (let i = 0; i < keep.length; i++)
      if (pad.d[i] !== keep[i] && !inn((i % pad.w) / pad.k + ox, Math.floor(i / pad.w) / pad.k + oy))
        pad.d[i] = keep[i];
    // cam yansıması: üst dış köşede tek sert çizgi
    if (big)
      pad.spot(
        (x, y) =>
          inn(x, y) &&
          h.m((u, v) => {
            const q = u1 - u - (v - v0);
            return v < v0 + 5 && q > -0.2 && q < 1.1;
          })(x, y),
        '#ffffff',
      );
  };
  pad.shape(h.limb([7.8, -2.4, 0.5], [11, -0.8, 0.5]), P.hairSh, [], big ? 1 : 0);
  lens(-16.6, -7.4, -6, 5, false);
  lens(-5, 8.4, -6.4, 5.6, true);
  pad.shape(h.limb([-7.6, -2.2, 0.5], [-5, -2.2, 0.5]), P.hairHi, [], big ? 1 : 0);

  // ---- iri burun camların önünde
  const nose = any(
    h.limb([-6.6, 0, 1.5], [-8.2, 3.2, 2.6], [-9.2, 5.6, 3.7]),
    h.m(inOval(-6.2, 6.6, 2.2, 2.1)),
  );
  pad.shape(
    nose,
    P.skin,
    [
      [P.skinSh, lee(nose, 1.7, 0.9)],
      [P.skinHi, h.limb([-8.6, 1.8, 0.45], [-11, 5, 1])],
    ],
    big ? 1 : 0,
  );
  if (big) {
    pad.spot(h.limb([-10.9, 8, 0.4], [-9.7, 8.3, 0.4]), P.nose, [P.skin, P.skinSh, P.skinHi]);
    pad.spot(h.limb([-7, 7.6, 0.4], [-6, 7.6, 0.4]), P.nose, [P.skin, P.skinSh, P.skinHi]);
  }

  // ---- gür, çatık kaşlar: iç uç cama iner, dış uç kabarır
  const b = r.brow,
    brN = h.poly(
      [-5.2, -7.6 + b],
      [0.4, -10.4 + b * 0.2],
      [6, -11.6 - b * 0.6],
      [10.6, -10.4 - b * 0.9],
      [7, -8 - b * 0.5],
      [1.6, -5.8 + b * 0.2],
      [-4.4, -4 + b * 1.1],
    ),
    brF = h.poly(
      [big ? -17 : -13.8, -9.6 - b * 0.6],
      [-12.8, -10.4],
      [-8.2, -7.8 + b],
      [-8, -4.2 + b * 1.1],
      [-12, -5.9],
      [big ? -16.4 : -13.6, -7.4 - b * 0.4],
    );
  for (const m of [brF, brN]) pad.shape(m, P.hair, [[P.hairSh, lee(m, 0.4, 1.4)]], big ? 1 : 0);
  if (big) {
    pad.spot(
      h.limb([-1.8, -7.8 + b * 0.6, 0.3], [3, -9.8, 0.4], [6.6, -10.2 - b * 0.6, 0.3]),
      P.hairHi,
      hair,
    );
    pad.spot(h.limb([-14.6, -9 - b * 0.3, 0.3], [-11.4, -8.4, 0.35]), P.hairHi, hair);
  }
}

// ---------- kronometre
/** yedi parçalı rakamlar (6×10 px); kadranda harf yok */
const SEG: Record<string, string[]> = {
  '1': ['..##', '.###', '####', '..##', '..##', '..##', '..##', '..##', '..##', '..##'],
  '5': ['######', '######', '##....', '##....', '#####.', '######', '....##', '....##', '######', '#####.'],
  '7': ['######', '######', '....##', '....##', '...##.', '...##.', '..##..', '..##..', '..##..', '..##..'],
  '9': ['.####.', '######', '##..##', '##..##', '######', '.#####', '....##', '....##', '#####.', '####..'],
  ':': ['..', '..', '##', '##', '..', '..', '##', '##', '..', '..'],
};

/** Altın kasalı kronometre: üstünde asma kilit kelepçesi, iki basma düğmesi, kadranda ekran. */
function clockOf(pad: InkPad, k: Clock) {
  const { r } = k,
    c = at(k.at, k.a),
    big = r > 20,
    lw = pad.k > 1 ? 1 : 0,
    w = r * 0.5,
    top = -r - r * 0.52 - k.open,
    th = big ? 2.9 : r > 12 ? 2.4 : 1.7,
    bend = w * 0.55,
    path: Pt[] = [
      [-w, -r * 0.7],
      [-w, top + bend],
      [-w * 0.72, top + bend * 0.32],
      [-w * 0.28, top],
      [w * 0.28, top],
      [w * 0.72, top + bend * 0.32],
      [w, top + bend],
      [w, k.open ? top + bend + r * 0.3 : -r * 0.7],
    ],
    sh = c.limb(...path.map(([u, v]): Node => [u, v, th])),
    // ışık hep sol üstten: kelepçe dönse de parlak kenar yerinde
    glow = (x: number, y: number) => !sh(x - th * 0.75, y - th * 0.75) && sh(x - 0.5, y - 0.5);
  pad.shape(sh, k.lit ? P.steelHi : P.steel, [
    [k.lit ? P.amberHi : P.steelSh, lee(sh, th * 0.7, th * 0.6)],
    [k.lit ? '#ffffff' : P.steelHi, glow],
  ]);
  for (const s of [-1, 1]) {
    const m = c.limb([s * r * 0.72, -r * 0.72, th * 0.75], [s * r * 0.82, -r * 0.82, th]);
    pad.shape(m, P.gold, [
      [P.goldSh, lee(m, 1.2, 1)],
      [P.goldHi, (x, y) => !m(x - 1.2, y - 1.2) && m(x - 0.4, y - 0.4)],
    ]);
  }
  const [x, y] = k.at,
    ring = (q: number): Mask => inOval(x, y, q, q),
    f = r - (big ? 4.6 : r > 12 ? 3.5 : 2.4),
    a2 = (a: number, b: number) => (Math.atan2(b - y, a - x) * 180) / Math.PI;
  pad.shape(ring(r), P.gold, [
    [P.goldSh, lee(ring(r), 1.6, 2)],
    // iki sert parlama: sol üstte uzun, sağ üstte kısa
    [
      P.goldHi,
      (a, b) => {
        const d = Math.hypot(a - x, b - y),
          q = a2(a, b);
        return d > r - 1.7 && d < r - 0.7 && ((q > -172 && q < -112) || (q > -104 && q < -96));
      },
    ],
    [P.goldLo, (a, b) => ring(f + (big ? 1.6 : 1.1))(a, b) && (a - x) * 0.6 + (b - y) * 0.8 < 0],
    [P.goldSh, (a, b) => ring(f + (big ? 1.6 : 1.1))(a, b) && (a - x) * 0.6 + (b - y) * 0.8 >= 0],
  ]);
  const face = ring(f);
  pad.shape(
    face,
    k.lit ? P.amberHi : P.dial,
    [
      [k.lit ? P.amber : P.dialSh, (a, b) => !ring(f)(a - 1.7, b - 2.2)],
      [k.lit ? P.hot : '#ffffff', (a, b) => (a - x + (b - y)) / f > 0.92 && ring(f - 0.6)(a, b)],
    ],
    lw,
  );
  const D = (t: number, d: number): Pt => c.p(Math.sin(t * Math.PI * 2) * d, -Math.cos(t * Math.PI * 2) * d),
    bar = (t: number, d0: number, d1: number, q: number, col: string) =>
      pad.spot(taper([...D(t, d0), q], [...D(t, d1), q * 0.8]), col);
  // son beş dakika: turuncudan kırmızıya dilim
  const turn = (a: number, b: number) => {
    const [u, v] = [
      (a - x) * Math.cos(k.a) + (b - y) * Math.sin(k.a),
      -(a - x) * Math.sin(k.a) + (b - y) * Math.cos(k.a),
    ];
    return (Math.atan2(u, -v) / Math.PI / 2 + 1) % 1;
  };
  const band = big ? 4.4 : r > 12 ? 3.2 : 2.2;
  pad.spot((a, b) => ring(f - 0.5)(a, b) && !ring(f - band)(a, b) && turn(a, b) > 11 / 12, P.sec);
  pad.spot(
    (a, b) => ring(f - 0.5)(a, b) && !ring(f - band)(a, b) && turn(a, b) > 11 / 12 && turn(a, b) < 0.952,
    P.amber,
  );
  if (pad.k > 1)
    for (let i = 0; i < 60; i++) {
      const q = i % 15 === 0;
      if (i % 5) {
        if (big) bar(i / 60, f - 0.9, f - 1.5, 0.28, P.dialSh);
      } else bar(i / 60, f - 1, f - (q ? band : band * 0.62), q ? 0.75 : 0.35, q ? INK : P.goldLo);
    }
  // büst boyu: dört çeyrek işareti, tek akrep–yelkovan çizgisi; ekran ve göbek sığmaz
  if (pad.k === 1) {
    for (const [u, v] of [
      [f - 1, 0],
      [0, f - 1],
      [1 - f, 0],
    ] as Pt[])
      pad.px(INK, Math.floor(x + u), Math.floor(y + v));
    for (let v = 1 - Math.floor(f); v < Math.floor(f) - 1; v++)
      pad.px(v < 0 ? P.sec : INK, Math.floor(x), Math.floor(y) + v);
    return;
  }
  // 17:59
  const hand = big ? 0.95 : 0.75;
  bar(0.4986, 0, f * 0.58, hand * 1.15, INK);
  bar(59 / 60, 0, f - band - 0.6, hand, INK);
  const v0 = f * 0.26;
  if (k.num) {
    const X = Math.round(x * 2) - 21,
      Y = Math.round((y + v0) * 2);
    for (let b = 0; b < 17; b++)
      for (let a = 0; a < 43; a++) {
        const edge = a < 2 || a > 40 || b < 2 || b > 14,
          cut = (a === 0 || a === 42) && (b === 0 || b === 16);
        if (!cut) pad.px(edge ? INK : P.dark, X + a, Y + b);
      }
    let n = X + 5;
    for (const ch of '17:59') {
      SEG[ch].forEach((row, b) =>
        [...row].forEach(
          (q, a) =>
            q === '#' && pad.px(ch === ':' ? P.amber : k.lit ? '#ffffff' : P.amberHi, n + a, Y + 4 + b),
        ),
      );
      n += SEG[ch][0].length + 2;
    }
  } else {
    const q = f * 0.54;
    pad.shape(c.poly([-q, v0], [q, v0], [q, v0 + f * 0.38], [-q, v0 + f * 0.38]), P.dark, [], lw);
    pad.spot(c.limb([-q * 0.7, v0 + f * 0.19, 0.5], [q * 0.7, v0 + f * 0.19, 0.5]), P.amber, [P.dark]);
  }
  // saniye kolu + göbek
  bar(k.sec + 0.5, 0, f * 0.24, hand * 0.8, P.sec);
  bar(k.sec, 0, f - 1.8, hand * 0.62, P.sec);
  pad.shape(ring(big ? 1.9 : 1.4), P.sec, [[P.secSh, lee(ring(big ? 1.9 : 1.4), 0.8, 0.8)]], lw);
  // cam yansıması: iki eğik sert şerit
  for (const [o, q] of [
    [0, 0.75],
    [2.4, 0.4],
  ])
    pad.spot(
      inLimb(
        [
          [x - f * 0.74 + o, y - f * 0.2 + o * 0.6],
          [x - f * 0.34 + o, y - f * 0.66 + o * 0.6],
        ],
        q,
      ),
      '#ffffff',
      [P.dial, P.dialSh, P.amber, P.amberHi],
    );
}

/** Elinden fırlayan açık dizüstü: ekran kehribar yanar, yazı yok; altından iki evrak taşar. */
function laptop(pad: InkPad, o: Pt, a: number) {
  const j = at(o, a),
    q = (u: number, v: number): Pt => j.p(u * 0.86, v * 0.86),
    poly = (...p: Pt[]) => inPoly(p.map(([u, v]) => q(u, v)));
  const s1 = poly([-14, 9], [-4, 5], [1, 15], [-9, 18.4]),
    s2 = poly([0, 8], [11, 7], [12, 16], [2, 18.4]);
  pad.shape(s1, P.paper, [[P.paperSh, lee(s1, 1.2, 1.2)]]);
  pad.shape(s2, P.paper, [[P.paperSh, lee(s2, 1.6, 1.2)]]);
  const lid = poly([-10.6, -13.4], [12.4, -13.4], [11.4, 3], [-11.4, 3]);
  pad.shape(lid, P.steelSh, [[P.steel, (x, y) => !lid(x - 0.8, y - 0.8)]]);
  const scr = poly([-8.6, -11.4], [10.4, -11.4], [9.6, 0.8], [-9.4, 0.8]);
  pad.shape(
    scr,
    P.amber,
    [
      [P.amberHi, j.m((u, v) => u - v * 0.4 < 5)],
      ['#ffffff', j.m((u, v) => u + v > -9.6 && u + v < -6.6)],
      [P.amberLo, lee(scr, 0, 1.4)],
    ],
    1,
  );
  const deck: Quad = [q(-11.4, 3), q(11.4, 3), q(15.4, 11.4), q(-14.4, 11.4)],
    dm = inPoly(deck);
  pad.shape(dm, P.steel, [[P.steelHi, (x, y) => !dm(x, y + 1)]]);
  fillQuad(pad, deck, (s, t) =>
    s < 0.08 || s > 0.92 || t < 0.14 || t > 0.72 || (s * 11) % 1 < 0.28 || ((t - 0.14) * 5.2) % 1 < 0.3
      ? null
      : P.steelSh,
  );
}

/** Çakılan saatin çevresinde kalkan zemin kırıkları. */
function rubble(pad: InkPad, f: number) {
  for (const [x, y, s, a] of [
    [26, 128, 5, 0.3],
    [33, 131, 4, -0.4],
    [87, 129, 5, -0.3],
    [80, 131.6, 3.6, 0.5],
    [15, 106 - f, 2.8, 0.8],
    [107, 101 - f, 3.2, 0.2],
  ]) {
    const m = at([x, y], a).poly(
      [-s, s * 0.7],
      [-s * 0.7, -s * 0.5],
      [s * 0.2, -s],
      [s, -s * 0.1],
      [s * 0.8, s * 0.7],
    );
    pad.shape(m, P.stone, [
      [P.stoneHi, (u, v) => u + v < x + y - s * 0.5],
      [P.stoneSh, (u, v) => u + v > x + y + s * 0.35],
    ]);
  }
}

/** Savuruş izi, saat tersi: `a0` kuyruk → `a1` baş (azalan derece); dışı beyaz, içe doğru iki sert ton. */
function sweep(pad: InkPad, [cx, cy]: Pt, ro: number, th: number, a0: number, a1: number) {
  const e = (x: number, y: number) => {
    let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    while (a > a0) a -= 360;
    const q = (a0 - a) / (a0 - a1),
      w = th * q * Math.sqrt(1 - Math.max(0, (q - 0.86) / 0.14) ** 2);
    return a < a1 || !(w > 0) ? -1 : (ro - Math.hypot(x - cx, y - cy)) / Math.max(1, w);
  };
  pad.shape((x, y) => e(x, y) >= 0 && e(x, y) <= 1, P.amber, [
    [P.amberHi, (x, y) => e(x, y) < 0.7],
    ['#ffffff', (x, y) => e(x, y) < 0.32],
  ]);
}

// ---------- figür
export function drawKilit(r: KilitRig, S: 1 | 2 = 2, w = W, h = H): InkPad {
  const pad = bossPad(w, h, S);
  r.under?.(pad);
  const T = at(r.chest, r.tilt),
    n = KILIT_INK_BONES.shoulder,
    limbs = (back: boolean) => {
      for (const [s, l, d] of [
        [T.p(n, 6), r.R, 1],
        [T.p(-n, 6), r.L, -1],
      ] as [Pt, Arm, 1 | -1][])
        if (!!l.back === back) {
          arm(pad, s, l, d > 0);
          if (!l.bare) fist(pad, l.ha, l.g ?? 0, d);
        }
    };
  leg(pad, [r.hip[0] + 9, r.hip[1] + 2], r.legR[0], r.legR[1], 1, true);
  leg(pad, [r.hip[0] - 9, r.hip[1] + 2], r.legL[0], r.legL[1], -1);
  if (r.clock?.back) clockOf(pad, r.clock);
  limbs(true);
  torso(pad, r);
  const high = r.tie[r.tie.length - 1][1] < 0;
  if (!high) tieOf(pad, r);
  headOf(pad, r);
  if (high) tieOf(pad, r);
  if (r.clock && !r.clock.back) clockOf(pad, r.clock);
  limbs(false);
  r.over?.(pad);
  return pad;
}

/** Eller kelepçenin tepesinde: saatin merkezi elden `d` yönünde (derece, 0 yukarı, + sağ). */
const swung = (h: Pt, r: number, d: number, open: number): Clock => {
  const a = (d * Math.PI) / 180,
    l = r * 1.52 + open;
  return { at: [h[0] + Math.sin(a) * l, h[1] - Math.cos(a) * l], r, a: a + Math.PI, open, sec: 0.9 };
};

// ---------- pozlar (iskelet `kilitcioglu-entrance.ts` ile aynı)
const prep = (f: number): KilitRig => {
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
    R: { el: [94, 88 + f * 2], ha: [h[0] + 7, h[1]], g: 0.5 },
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
const SWING: KilitRig[] = [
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
    R: { el: [90, 65], ha: [71, 46], back: true, g: Math.PI },
    legL: [
      [33, 116],
      [25, FOOT],
    ],
    legR: [
      [93, 116],
      [99, FOOT],
    ],
    clock: { ...swung([64, 47], 18, 14, 0), back: true },
    under: (pad) => sweep(pad, [60, 62], 57, 24, 66, -66),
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
      [24, 4],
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
    under: (pad) => sweep(pad, [60, 66], 57, 32, 30, -160),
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
    R: { el: [97, 84], ha: [58, 72], g: 0.3, front: true },
    legL: [
      [32, 113],
      [23, FOOT],
    ],
    legR: [
      [95, 112],
      [99, FOOT],
    ],
    clock: swung([50, 70], 24, -158, 4),
    under: (pad) => sweep(pad, [60, 70], 57, 38, -30, -206),
  },
];
/** donan poz; `f` 0 vuruş ve kilit kapanışı (ışık), 1–2 yalnız saniye kolu titrer: gerisi donuk */
const hit = (f: number): KilitRig => ({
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
  L: { el: [22, 84], ha: [47, 73], front: true },
  R: { el: [101, 83], ha: [70, 73], front: true },
  legL: [
    [31, 112],
    [23, FOOT],
  ],
  legR: [
    [97, 111],
    [99, FOOT],
  ],
  clock: { at: [58, 110], r: 25, a: 0, open: 0, sec: [0.983, 0.967, 0.983][f], num: true, lit: f === 0 },
  under: (pad) => laptop(pad, [26, 19], -0.42),
  over: (pad) => rubble(pad, Math.min(1, f)),
});
/** VS duruşu: saat yüzün sağında, avucun üstünde; sol yan boş (ad plakası ve ipucu sütunu oraya gelir). */
const vs = (mouth: Mouth, eyes: Eyes, f: number, brow = eyes === 'wide' ? 1.7 : 1.1): KilitRig => ({
  hip: [56, 102],
  chest: [54, 68],
  tilt: 0.02,
  head: [49, 42 - (mouth === 'shout' ? 1 : 0)],
  nod: mouth === 'shout' ? -0.05 : 0,
  eyes,
  mouth,
  brow,
  lift: mouth === 'shout' ? 2 : mouth === 'open' ? 1 : 0,
  tie: [
    [0.4, 7],
    [0, 17],
    [-1, 27],
    [-1, 34],
  ],
  L: { el: [28.4, 92], ha: [40, 107] },
  R: { el: [91, 81], ha: [78, 60] },
  legL: [
    [44, 116],
    [40, FOOT],
  ],
  legR: [
    [70, 116],
    [74, FOOT],
  ],
  clock: { at: [76, 39], r: 17, a: 0, open: 0, sec: [0.983, 0.967, 0.983, 0.967][f], num: true },
});
const RIGS: Record<string, () => KilitRig> = {
  prep0: () => prep(0),
  prep1: () => prep(1),
  swing0: () => SWING[0],
  swing1: () => SWING[1],
  swing2: () => SWING[2],
  hit0: () => hit(0),
  hit1: () => hit(1),
  hit2: () => hit(2),
  vs0: () => vs('open', 'mean', 0),
  vs1: () => vs('shout', 'wide', 1),
  vs2: () => vs('shut', 'mean', 2),
  vs3: () => vs('shut', 'blink', 3),
};
/** `KILIT_ENTRANCE.frames` ile aynı 12 anahtar, 240×280. */
export const KILIT_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  Object.entries(RIGS).map(([k, r]) => [k, () => finish(drawKilit(r()), 2)]),
);

/** Havada asılı evrak: 12 kare, 15° arayla (22×22 birim, 44×44 px). */
const sheet = (i: number) => (): InkFrame => {
  const pad = bossPad(22, 22, 2),
    a = (i * Math.PI) / 12,
    j = at([10.6, 10.6], a),
    w = 5 + 1.6 * Math.abs(Math.cos(a * 2)),
    m = j.poly([-w, -7.6], [w - 2.8, -7.6], [w, -4.8], [w, 7.6], [-w, 7.6]);
  pad.shape(m, P.paper, [[P.paperSh, lee(m, 1.2, 1)]]);
  pad.shape(j.poly([w - 2.8, -7.6], [w, -4.8], [w - 2.8, -4.8]), P.paperSh, [], 0);
  for (const [v, e] of [
    [-3.8, 0.35],
    [-1.4, 0.7],
    [1, 0.7],
    [3.4, 0.5],
  ])
    pad.spot(j.limb([-w + 1.8, v, 0.34], [w * e, v, 0.34]), P.steel, [P.paper, P.paperSh]);
  pad.spot(j.limb([0.6, 5.6, 0.45], [w - 1.8, 5.6, 0.45]), P.sec, [P.paper, P.paperSh]);
  return finish(pad, 2);
};
export const KILIT_INK_PROP: (() => InkFrame)[] = Array.from({ length: 12 }, (_, i) => sheet(i));
/** Motorun `ENTRANCES.m55` satırına konacak veri: ölçüler bugünkü birimde, `px` 2; saçılan evrak da ince pikselle. */
export const KILIT_INK_ENTRANCE = {
  ...inkEntrance(KILIT_ENTRANCE, KILIT_INK_FIGURE),
  // kareler iki katı boyda: motor ölçeği `prop.px`'e böler
  prop: { frames: KILIT_INK_PROP as unknown as (() => Cel)[], n: 12, px: 2 },
};
/** Ek: öfkeli VS duruşu (camlar parlar, dişler sıkılı); bugünkü sette karşılığı yok. */
export const KILIT_INK_EXTRA: Record<string, () => InkFrame> = {
  mad0: () => finish(drawKilit(vs('grit', 'glare', 0, 1.8)), 2),
  mad1: () => finish(drawKilit(vs('shout', 'mean', 1, 1.8)), 2),
};
