import type { Pt } from './cel';
import { limb, loc, poly, slab, type Loc } from './ibo-ink-figure';
import {
  any,
  headBack,
  headFront,
  INK_PAL as P,
  inOval,
  inPoly,
  lee,
  MID,
  type InkFrame,
  type InkPad,
  type Mask,
} from './pinar-ink';
import { cup, face, grip, palm, sleeve, STRAW } from './pinar-ink-figure';
import { curve, leg, rowOf, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Ice Latte Pınar, boydan (TASLAK, oyuna bağlı değil). Yüz, saç, kulaklık, bardak ve el onaylı büyük figürden
 * (`pinar-ink-figure.ts`); gömleğin eteği, çanta, kot, bot burada. Duruş: ağırlık sol bacakta, öbür diz gevşek; bir elde
 * latte, öbür elde pembe telefon. Boy 6,15 baş.
 */
/** kot koyu (kanon): saha tonunun bir kademe altı */
const DENIM = { base: '#364d84', sh: '#22305a', hi: '#5d78b4' },
  JEANS: ClothTone = { ...DENIM, rim: P.rim },
  /** etek açıldıkça çizgi de açılır */
  band: Mask = (x, y) => {
    const u = (x - 5 - MID) / (1 + Math.max(0, y - 1400) * 0.00009) + MID;
    return ((u % 47) + 47) % 47 < 17;
  };

/** kürk bileklik: dişli kenar, iki ton */
function fur(pad: InkPad, a: Pt, b: Pt, r: number) {
  const n = 5,
    p = Array.from({ length: n }, (_, i): Pt => [
      a[0] + ((b[0] - a[0]) * i) / (n - 1),
      a[1] + ((b[1] - a[1]) * i) / (n - 1) + Math.sin((i / (n - 1)) * Math.PI) * 26,
    ]),
    m = any(...p.map(([u, y], i) => inOval(u + MID, y, r * 0.78, r * (i % 2 ? 1.06 : 0.92))));
  pad.shape(m, P.fur, [
    [P.furSh, lee(m, 26, 34)],
    [P.rim, lee(m, 13)],
  ]);
  for (const [i, [u, y]] of p.entries())
    if (i % 2) pad.spot(limb(5, [u - 6, y - r * 0.2], [u + 4, y + r * 0.7]), P.furSh);
}
function boots(pad: InkPad) {
  pad.warp = LOOSE;
  // gevşek ayak: dışa dönük
  const b = curve(
    [262, 3900],
    [256, 4110],
    [244, 4260],
    [246, 4360],
    [300, 4392],
    [560, 4394],
    [640, 4372],
    [634, 4306],
    [560, 4236],
    [486, 4170],
    [462, 4060],
    [456, 3900],
  );
  pad.shape(b, P.boot, [
    [P.bootSh, lee(b, 60, 40)],
    ['#c58a52', curve([300, 4080], [326, 4080], [340, 4200], [400, 4250], [372, 4266], [312, 4220])],
    [P.rim, (x, y) => lee(b, 16)(x, y) && y < 4350],
    ['#3a2214', (_, y) => y > 4356],
  ]);
  pad.spot(limb(5, [470, 4218], [440, 4276], [444, 4350]), P.bootSh);
  fur(pad, [272, 3910], [446, 3890], 66);
  // basan ayak: bize ve hafif sola bakar
  pad.warp = STAND;
  const a = curve(
    [-272, 3930],
    [-276, 4110],
    [-306, 4230],
    [-352, 4320],
    [-352, 4400],
    [-300, 4424],
    [-90, 4424],
    [-40, 4400],
    [-34, 4290],
    [-44, 4120],
    [-48, 3930],
  );
  pad.shape(a, P.boot, [
    [P.bootSh, lee(a, 70, 24)],
    ['#c58a52', curve([-246, 4060], [-214, 4060], [-222, 4200], [-276, 4330], [-304, 4330], [-262, 4220])],
    [P.rim, (x, y) => lee(a, 15)(x, y) && y < 4370],
    ['#3a2214', (_, y) => y > 4386],
  ]);
  pad.spot(limb(5, [-330, 4300], [-210, 4262], [-60, 4296]), P.bootSh);
  fur(pad, [-262, 3930], [-58, 3930], 68);
  pad.warp = null;
}
function jeans(pad: InkPad) {
  pad.warp = BODY;
  pad.shape(poly([-300, 2150], [300, 2150], [300, 2380], [-300, 2380]), DENIM.base);
  pad.warp = LOOSE;
  leg(
    pad,
    [
      [4, 2240],
      [6, 2440],
      [28, 2700],
      [72, 2980],
      [122, 3230],
      [140, 3380],
      [164, 3560],
      [208, 3780],
      [258, 3980],
    ],
    [
      [372, 2240],
      [388, 2450],
      [392, 2700],
      [394, 2980],
      [388, 3230],
      [386, 3380],
      [416, 3560],
      [440, 3780],
      [450, 3980],
    ],
    JEANS,
    [
      [DENIM.hi, curve([150, 2660], [186, 2660], [210, 2950], [226, 3150], [204, 3150], [170, 2950])],
      [DENIM.hi, curve([238, 3420], [262, 3420], [290, 3620], [310, 3740], [288, 3740], [258, 3610])],
      [DENIM.sh, limb(7, [330, 3180], [270, 3236], [196, 3250])],
      [DENIM.sh, limb(6, [350, 3300], [300, 3344], [250, 3350])],
      [DENIM.sh, curve([210, 3800], [330, 3846], [446, 3790], [446, 3826], [330, 3880], [220, 3840])],
    ],
  );
  pad.warp = STAND;
  leg(
    pad,
    [
      [-376, 2240],
      [-398, 2450],
      [-392, 2700],
      [-352, 2980],
      [-304, 3230],
      [-292, 3380],
      [-300, 3560],
      [-280, 3780],
      [-248, 3980],
    ],
    [
      [8, 2240],
      [6, 2440],
      [-10, 2700],
      [-34, 2980],
      [-58, 3230],
      [-62, 3380],
      [-48, 3560],
      [-50, 3780],
      [-58, 3980],
    ],
    JEANS,
    [
      [DENIM.hi, curve([-318, 2660], [-276, 2660], [-256, 2950], [-238, 3170], [-262, 3170], [-296, 2950])],
      [DENIM.hi, curve([-246, 3440], [-220, 3440], [-216, 3640], [-212, 3760], [-232, 3760], [-246, 3620])],
      [DENIM.sh, limb(7, [-90, 3190], [-150, 3240], [-216, 3252])],
      [DENIM.sh, limb(6, [-90, 3316], [-140, 3350], [-190, 3356])],
      [DENIM.sh, curve([-280, 3800], [-170, 3850], [-52, 3800], [-52, 3836], [-170, 3884], [-274, 3840])],
    ],
    0,
  );
  pad.warp = BODY;
  // bel gölgesi ve fermuar dikişi: iki paçanın üstüne, çizgisiz
  pad.spot(poly([-300, 2230], [300, 2230], [300, 2300], [160, 2322], [-140, 2312], [-300, 2290]), DENIM.sh);
  pad.spot(limb(5, [52, 2300], [48, 2390], [14, 2450]), P.stitch);
  pad.warp = null;
}

function torso(pad: InkPad) {
  // boyun, tişört
  pad.shape(poly([-93, 860], [84, 860], [84, 1010], [39, 1050], [-46, 1050], [-93, 1010]), P.skinSh, [
    [P.skin, (x, y) => x < 396 + (y - 900) * 0.05],
  ]);
  const tee = curve(
    [-114, 962],
    [-90, 1010],
    [-41, 1052],
    [34, 1052],
    [79, 1010],
    [107, 962],
    [200, 1300],
    [210, 1900],
    [190, 2230],
    [60, 2262],
    [-60, 2250],
    [-190, 2226],
    [-210, 1900],
    [-200, 1300],
  );
  pad.shape(tee, P.tee, [
    [P.teeSh, poly([44, 1040], [240, 1040], [240, 2300], [70, 2300], [30, 1700])],
    [P.teeSh, poly([-121, 955], [114, 955], [101, 1058], [44, 1094], [-51, 1094], [-103, 1064])],
    [P.tee, poly([-71, 1066], [49, 1066], [29, 1080], [-45, 1080])],
    [P.teeSh, curve([-104, 2240], [-70, 2110], [-20, 2010], [-30, 2100], [-56, 2250])],
    [P.teeSh, curve([-10, 2250], [4, 2150], [40, 2070], [34, 2160], [20, 2250])],
  ]);
  // gömleğin iki önü: oversize, etek kuyruklu, sağ ön hafif savrulur
  const l = curve(
      [-104, 1030],
      [-144, 1005],
      [-249, 1025],
      [-399, 1102],
      [-440, 1240],
      [-430, 1600],
      [-440, 2000],
      [-470, 2330],
      [-452, 2460],
      [-360, 2560],
      [-230, 2580],
      [-140, 2510],
      [-112, 2380],
      [-96, 2000],
      [-104, 1500],
    ),
    r = curve(
      [104, 1030],
      [144, 1005],
      [249, 1025],
      [399, 1102],
      [440, 1240],
      [432, 1600],
      [446, 2000],
      [500, 2320],
      [510, 2430],
      [440, 2540],
      [320, 2590],
      [220, 2530],
      [168, 2380],
      [122, 2000],
      [104, 1500],
    );
  pad.shape(l, P.shirt, [
    [P.stripe, band],
    [P.shirtSh, curve([-480, 1500], [-400, 1600], [-360, 1900], [-300, 2200], [-330, 2600], [-520, 2600])],
    [P.shirtSh, curve([-240, 2140], [-190, 2300], [-180, 2580], [-230, 2590], [-226, 2330])],
  ]);
  pad.shape(r, P.shirt, [
    [P.stripe, band],
    [
      P.shirtSh,
      (x, y) =>
        poly([330, 1240], [560, 1240], [560, 2640], [400, 2640], [360, 2100], [300, 1700])(x, y) &&
        (!band(x, y) || x > MID + 420),
    ],
    [P.shirtSh, curve([176, 2060], [230, 2240], [260, 2570], [220, 2560], [206, 2300])],
    [P.rim, (x, y) => lee(r, 22)(x, y) && y > 2050],
  ]);
  // göğüs cebi
  pad.shape(poly([231, 1260], [357, 1252], [363, 1386], [301, 1422], [237, 1392]), P.shirt, [
    [P.stripe, band],
    [P.shirtSh, poly([325, 1245], [369, 1245], [369, 1430], [329, 1430])],
  ]);
  const flap: Pt[] = [
      [154, 1002],
      [183, 1075],
      [71, 1184],
      [45, 1112],
    ],
    neg = flap.map(([u, y]): Pt => [-u, y]);
  pad.shape(poly(...neg), P.stripe, [[P.shirt, poly([-191, 1052], [-171, 1052], [-63, 1162], [-81, 1200])]]);
  pad.shape(poly(...flap), P.shirt, [[P.stripe, limb(8, [151, 1040], [77, 1125])]]);
  for (const v of [1330, 1560, 1790, 2020, 2250])
    pad.shape(inOval(MID + 136 + Math.max(0, v - 1900) * 0.1, v, 17, 17), P.tee, [], 1);
  // çapraz askı ve mini çanta
  const strap = curve(
    [179, 1058],
    [239, 1130],
    [40, 1360],
    [-150, 1640],
    [-310, 1980],
    [-372, 1970],
    [-224, 1610],
    [-30, 1290],
  );
  pad.shape(strap, P.strap, [
    [P.strapSh, (x, y) => !strap(x + 24, y + 24)],
    [
      P.stitch,
      (x, y) => strap(x, y) && !strap(x - 20, y - 18) && strap(x - 11, y - 9) && (x - y + 6000) % 74 < 42,
    ],
  ]);
  const f: Loc = { o: [-352, 2110], a: 0.08 },
    bag = loc(f, slab(-168, -130, 168, 134, 52));
  pad.shape(bag, P.strap, [
    [P.strapSh, lee(bag, 34, 34)],
    [P.rim, lee(bag, 12)],
  ]);
  const lid = loc(f, slab(-168, -130, 168, 34, 46));
  pad.shape(lid, '#8d5a34', [
    [P.strap, lee(lid, 40, 40)],
    ['#b57a48', loc(f, slab(-138, -108, -20, -88, 8))],
    [P.stitch, loc(f, (x, y) => y > 4 && y < 16 && Math.abs(x) < 140 && (x + 1000) % 46 < 26)],
  ]);
  pad.shape(loc(f, slab(-24, 14, 24, 62, 10)), '#e6b422', [['#a87a12', loc(f, (x, y) => x > 8 || y > 44)]]);
}
/** kolun üst yarısı: omuzdan dirseğe tek parça (`s` −1 solda) */
function upperArm(pad: InkPad, s: 1 | -1) {
  const S = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
    m = curve(
      ...S([
        [392, 1130],
        [420, 1112],
        [484, 1206],
        [552, 1340],
        [620, 1560],
        [700, 1800],
        [736, 1960],
        [690, 2064],
        [596, 2060],
        [536, 1960],
        [470, 1720],
        [420, 1500],
        [396, 1300],
      ]),
    ),
    str: Mask = (x, y) => band(x - s * Math.max(0, y - 1200) * 0.3, 1400);
  pad.shape(m, P.shirt, [
    [P.stripe, str],
    [
      P.shirtSh,
      s > 0
        ? lee(m, 96, 10)
        : any(lee(m, 60, 20), poly([-640, 1760], [-520, 1700], [-500, 1730], [-560, 1800], [-700, 1830])),
    ],
    ...(s > 0 ? ([[P.rim, lee(m, 22)]] as [string, Mask][]) : []),
  ]);
}
function phone(pad: InkPad, f: Loc) {
  const m = loc(f, slab(-104, -206, 104, 206, 34));
  pad.shape(m, P.pink, [
    [P.pinkSh, lee(m, 26, 16)],
    [
      P.pinkHi,
      loc(
        f,
        inPoly([
          [-80, 150],
          [-80, -40],
          [-62, -60],
          [-62, 120],
        ]),
      ),
    ],
    [P.rim, lee(m, 12)],
  ]);
  pad.shape(loc(f, slab(-80, -184, 10, -92, 22)), P.pinkSh, []);
  for (const y of [-160, -116]) pad.shape(loc(f, inOval(-35, y, 14, 14)), P.metalSh, [], 1);
}

// ---------- duruş (kontrapost): kalça basan bacağa kayar, omuz ve kalça ters yöne eğilir. Şekiller düz çizilir, eğim
// tuvalden kaynağa ters bükümle verilir; baş ve yüz haritası düz kalır
const ease = (y: number, y0: number, y1: number) => {
    const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    return t * t * (3 - 2 * t);
  },
  HIP = -58,
  SHOULDER = -0.034,
  PELVIS = 0.05,
  bend =
    (dx: (y: number) => number, tilt: (y: number) => number) =>
    (x: number, y: number): Pt => {
      const u = x - MID - dx(y);
      return [u + MID, y - tilt(y) * u];
    },
  BODY = bend(
    (y) => HIP * ease(y, 1100, 2300),
    (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 1300, 2300),
  ),
  /** basan ayak başın altına gelir */
  STAND = bend(
    (y) => HIP + (HIP * -1 + 62) * ease(y, 2350, 4300),
    (y) => PELVIS * (1 - ease(y, 2500, 3400)),
  ),
  /** gevşek bacak dışa açılır, diz öne düşer */
  LOOSE = bend(
    (y) => HIP + (HIP * -1 - 6) * ease(y, 2300, 4000) + 26 * Math.sin(Math.PI * ease(y, 2500, 4000)),
    (y) => PELVIS * (1 - ease(y, 2500, 3400)),
  ),
  ARM = bend(
    (y) => HIP * 0.35 * ease(y, 1400, 2300),
    () => SHOULDER,
  );

/** tutamların ucu yana kayar (kaynak birimi, uca doğru artarak): başın bükümleri buradan geçer, yüz oynamaz */
function sway(pad: InkPad, by: number) {
  let own: InkPad['warp'] = null;
  Object.defineProperty(pad, 'warp', {
    get: () => own,
    set: (f: InkPad['warp']) => (own = f && ((x, y) => f(x - by * Math.max(0, (y - 860) / 380) ** 1.6, y))),
  });
}
/** Bekleyiş: `t` 1 nefes (gövde ve baş 1 px iner), `blink` kapak iner, `hair` tutam uçlarının kayması */
export function stagePinar(t: 0 | 1 = 0, blink = false, hair = 0): InkFrame {
  const pad = stagePad();
  if (hair) sway(pad, hair);
  pad.slim = true;
  pad.shift = [0, t];
  headBack(pad);
  pad.shift = [0, 0];
  jeans(pad);
  boots(pad);
  pad.shift = [0, t];
  pad.warp = BODY;
  torso(pad);
  pad.warp = ARM;
  // telefonlu kol gövdenin yanında
  upperArm(pad, 1);
  const f: Loc = { o: [566, 2640], a: Math.PI - 0.12 };
  sleeve(pad, [640, 1980], [650, 2370], 98, 66, true);
  palm(pad, f, 104, 0);
  phone(pad, f);
  grip(pad, f, 104, 0, 1, 0.8);
  pad.warp = null;
  headFront(pad, 2, (X, row) => face(pad, X, row, { lids: blink }));
  // latteli kol en önde
  pad.warp = ARM;
  upperArm(pad, -1);
  const c: Loc = { o: [-520, 1290], a: -0.03 };
  palm(pad, c, 116, 112);
  sleeve(pad, [-640, 1985], [-664, 1640], 100, 60);
  cup(pad, c, { straw: STRAW });
  grip(pad, c, 116, 112);
  return stageFrame(pad);
}
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const PINAR_FEET: [number, number, number][] = [
  [-18, 0, 20],
  [57, -4, 25],
];
/** taban satırı (tuvalde) */
export const PINAR_SOLE = rowOf(4424);
