import type { Pt } from './cel';
import { limb, loc, out, poly, slab, taper, type Loc } from './ibo-ink-figure';
import {
  any,
  headBack,
  headFront,
  INK,
  INK_PAL as P,
  inOval,
  inPoly,
  lee,
  MID,
  type InkFrame,
  type InkPad,
  type Mask,
} from './pinar-ink';
import { cup, face, grip, palm, sleeve, STRAW, type CupLook, type Face } from './pinar-ink-figure';
import { CANVAS, curve, leg, rowOf, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Ice Latte Pınar, boydan (kayıt: `stage-look.ts`). Yüz, saç, kulaklık, bardak ve el onaylı büyük figürden
 * (`pinar-ink-figure.ts`); gömleğin eteği, çanta, kot, bot burada. Duruş: ağırlık sol bacakta, öbür diz gevşek; bir elde
 * latte, öbür elde pembe telefon. Boy 5,7 baş: Timur'dan ~%10 kısa.
 */
/** kot koyu (kanon): saha tonunun bir kademe altı */
const DENIM = { base: '#364d84', sh: '#22305a', hi: '#5d78b4' },
  JEANS: ClothTone = { ...DENIM, rim: P.rim },
  /** açık gömleğin içi */
  SHADE = '#6f8cbc',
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
      a[1] + ((b[1] - a[1]) * i) / (n - 1) + Math.sin((i / (n - 1)) * Math.PI) * 22,
    ]),
    m = any(...p.map(([u, y], i) => inOval(u + MID, y, r * 0.78, r * (i % 2 ? 1.06 : 0.92))));
  pad.shape(m, P.fur, [
    [P.furSh, lee(m, 24, 30)],
    [P.rim, lee(m, 12)],
  ]);
  for (const [i, [u, y]] of p.entries())
    if (i % 2) pad.spot(limb(5, [u - 6, y - r * 0.2], [u + 4, y + r * 0.7]), P.furSh);
}
function boots(pad: InkPad, { LOOSE, STAND }: Stance) {
  const at =
    (x0: number, x1: number) =>
    (...p: Pt[]): Pt[] =>
      p.map(([u, y]) => [x1 + (u - x0) * 0.86, 3650 + (y - 3930) * (467 / 494)]);
  // gevşek ayak: dışa dönük
  pad.warp = LOOSE;
  const q = at(359, 178),
    b = curve(
      ...q(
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
      ),
    );
  pad.shape(b, P.boot, [
    [P.bootSh, lee(b, 54, 36)],
    ['#c58a52', curve(...q([300, 4080], [326, 4080], [340, 4200], [400, 4250], [372, 4266], [312, 4220]))],
    [P.rim, (x, y) => lee(b, 15)(x, y) && y < 4046],
    ['#3a2214', (_, y) => y > 4054],
  ]);
  pad.spot(limb(5, ...q([470, 4218], [440, 4276], [444, 4350])), P.bootSh);
  fur(pad, [104, 3632], [254, 3616], 58);
  // basan ayak: bize ve hafif sola bakar
  pad.warp = STAND;
  const w = at(-162, -140),
    a = curve(
      ...w(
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
      ),
    );
  pad.shape(a, P.boot, [
    [P.bootSh, lee(a, 60, 22)],
    [
      '#c58a52',
      curve(...w([-246, 4060], [-214, 4060], [-222, 4200], [-276, 4330], [-304, 4330], [-262, 4220])),
    ],
    [P.rim, (x, y) => lee(a, 14)(x, y) && y < 4066],
    ['#3a2214', (_, y) => y > 4081],
  ]);
  pad.spot(limb(5, ...w([-330, 4300], [-210, 4262], [-60, 4296])), P.bootSh);
  fur(pad, [-226, 3648], [-54, 3648], 60);
  pad.warp = null;
}
function jeans(pad: InkPad, { BODY, LOOSE, STAND }: Stance) {
  pad.warp = BODY;
  pad.shape(
    curve([-196, 1880], [196, 1880], [268, 2060], [286, 2240], [0, 2360], [-286, 2240], [-268, 2060]),
    DENIM.base,
  );
  pad.warp = LOOSE;
  leg(
    pad,
    [
      [0, 2060],
      [0, 2330],
      [20, 2480],
      [42, 2700],
      [62, 2930],
      [68, 3070],
      [78, 3240],
      [92, 3450],
      [96, 3680],
    ],
    [
      [262, 2060],
      [292, 2230],
      [292, 2420],
      [276, 2680],
      [260, 2930],
      [254, 3070],
      [266, 3240],
      [264, 3450],
      [258, 3680],
    ],
    JEANS,
    [
      [DENIM.hi, curve([96, 2460], [128, 2460], [146, 2700], [156, 2880], [136, 2880], [112, 2700])],
      [DENIM.hi, curve([126, 3130], [148, 3130], [160, 3300], [168, 3430], [150, 3430], [132, 3300])],
      [DENIM.sh, limb(7, [236, 2990], [180, 3034], [112, 3044])],
      [DENIM.sh, limb(6, [240, 3090], [196, 3126], [146, 3130])],
      [DENIM.sh, curve([96, 3500], [176, 3540], [262, 3490], [262, 3522], [176, 3572], [98, 3536])],
    ],
  );
  pad.warp = STAND;
  leg(
    pad,
    [
      [-262, 2060],
      [-292, 2230],
      [-290, 2420],
      [-264, 2680],
      [-238, 2930],
      [-230, 3070],
      [-240, 3240],
      [-230, 3450],
      [-222, 3680],
    ],
    [
      [4, 2060],
      [2, 2330],
      [-10, 2480],
      [-26, 2700],
      [-44, 2930],
      [-48, 3070],
      [-42, 3240],
      [-50, 3450],
      [-56, 3680],
    ],
    JEANS,
    [
      [DENIM.hi, curve([-236, 2440], [-204, 2440], [-186, 2700], [-176, 2880], [-196, 2880], [-218, 2700])],
      [DENIM.hi, curve([-190, 3130], [-168, 3130], [-164, 3300], [-162, 3430], [-180, 3430], [-190, 3300])],
      [DENIM.sh, limb(7, [-66, 2990], [-116, 3034], [-172, 3044])],
      [DENIM.sh, limb(6, [-66, 3096], [-108, 3126], [-150, 3130])],
      [DENIM.sh, curve([-226, 3500], [-140, 3544], [-54, 3500], [-54, 3532], [-140, 3576], [-224, 3536])],
    ],
    0,
  );
  pad.warp = BODY;
  // kalça ve fermuar: iki paçanın üstünde, çizgisiz
  pad.spot(poly([-300, 1880], [300, 1880], [300, 1990], [150, 2004], [-150, 2000], [-300, 1990]), DENIM.sh);
  pad.spot(poly([-100, 1980], [262, 1980], [262, 2110], [-100, 2110]), DENIM.sh, [P.rim]);
  pad.spot(limb(5, [44, 1990], [42, 2160], [10, 2280]), P.stitch);
  pad.spot(limb(5, [96, 2010], [150, 2066], [226, 2080]), P.stitch, [DENIM.base, DENIM.sh]);
  pad.spot(limb(5, [-96, 2010], [-150, 2066], [-226, 2080]), P.stitch, [DENIM.base, DENIM.sh]);
  pad.warp = null;
}

/** ince deri kemer ve küçük toka: tişört bunun içine girer */
function belt(pad: InkPad) {
  const m = curve([-206, 1882], [0, 1902], [206, 1882], [214, 1954], [0, 1976], [-214, 1954]);
  pad.shape(m, P.strap, [
    [P.strapSh, (x, y) => !m(x, y + 34) || x > MID + 120],
    ['#8d5a34', (x, y) => !m(x, y - 14) && x < MID + 90],
  ]);
  for (const u of [-138, 138])
    pad.shape(poly([u - 15, 1874], [u + 15, 1874], [u + 15, 1976], [u - 15, 1976]), DENIM.base, [], 1);
  pad.shape(poly([-34, 1886], [34, 1886], [34, 1980], [-34, 1980]), '#e6b422', [
    ['#a87a12', poly([-34, 1964], [18, 1964], [18, 1886], [34, 1886], [34, 1980], [-34, 1980])],
  ]);
  pad.spot(poly([-16, 1908], [16, 1908], [16, 1958], [-16, 1958]), P.strapSh);
  pad.spot(poly([-2, 1926], [16, 1926], [16, 1942], [-2, 1942]), '#fff0b8');
}

function torso(pad: InkPad, q: Stance) {
  // açık gömleğin içi: belin iki yanındaki boşluk koyu kalır, bel çizgisi okunur
  pad.shape(
    curve(
      [-300, 1080],
      [300, 1080],
      [350, 1500],
      [330, 1900],
      [340, 2270],
      [-340, 2270],
      [-330, 1900],
      [-350, 1500],
    ),
    P.shirtSh,
    [[SHADE, () => true]],
  );
  jeans(pad, q);
  pad.warp = q.BODY;
  // boyun
  pad.shape(poly([-80, 860], [74, 860], [76, 1010], [39, 1050], [-46, 1050], [-82, 1010]), P.skinSh, [
    [P.skin, (x, y) => x < 396 + (y - 900) * 0.05],
  ]);
  // tişört: göğüs hacmi dış çizgide ve yumuşak alt gölgede, belde incelir, kemerin içine girer
  const tee = curve(
    [-104, 962],
    [-84, 1010],
    [-41, 1052],
    [34, 1052],
    [74, 1010],
    [98, 962],
    [196, 1110],
    [224, 1240],
    [240, 1350],
    [218, 1470],
    [184, 1620],
    [176, 1740],
    [204, 1900],
    [100, 1920],
    [0, 1926],
    [-100, 1920],
    [-204, 1900],
    [-176, 1740],
    [-184, 1620],
    [-218, 1470],
    [-240, 1350],
    [-224, 1240],
    [-196, 1110],
  );
  pad.shape(tee, P.tee, [
    // boyunda yaka gölgesi
    [P.teeSh, poly([-121, 955], [114, 955], [101, 1058], [44, 1094], [-51, 1094], [-103, 1064])],
    [P.tee, poly([-71, 1066], [49, 1066], [29, 1080], [-45, 1080])],
    // ışığa uzak yan
    [
      P.teeSh,
      curve(
        [206, 1200],
        [260, 1200],
        [260, 1920],
        [104, 1920],
        [124, 1760],
        [136, 1620],
        [180, 1470],
        [214, 1350],
      ),
    ],
    // göğsün altı: iki yumuşak kavis, ortada birleşmez
    [
      P.teeSh,
      curve(
        [-226, 1370],
        [-170, 1424],
        [-96, 1438],
        [-22, 1412],
        [-34, 1452],
        [-84, 1496],
        [-150, 1500],
        [-206, 1476],
      ),
    ],
    [P.teeSh, curve([16, 1410], [84, 1438], [150, 1428], [228, 1350], [216, 1510], [128, 1518], [58, 1484])],
    // bele inen kırışıklar, kemerin üstünde toplanan kumaş
    [P.teeSh, curve([-118, 1640], [-104, 1640], [-76, 1790], [-66, 1910], [-90, 1910], [-98, 1790])],
    [P.teeSh, curve([-10, 1700], [6, 1700], [12, 1820], [28, 1916], [2, 1916], [-8, 1820])],
    [P.teeSh, curve([-196, 1850], [-120, 1884], [0, 1894], [0, 1930], [-206, 1930])],
  ]);
  belt(pad);
  // gömleğin iki önü: oversize ama kutu değil; göğsün üstünden dökülür, bel açıkta kalır
  const l = curve(
      [-94, 1030],
      [-134, 1005],
      [-232, 1026],
      [-338, 1078],
      [-376, 1180],
      [-384, 1420],
      [-362, 1660],
      [-376, 1900],
      [-416, 2160],
      [-420, 2280],
      [-360, 2356],
      [-284, 2352],
      [-276, 2240],
      [-262, 2020],
      [-246, 1820],
      [-236, 1620],
      [-222, 1440],
      [-196, 1300],
      [-144, 1160],
    ),
    r = curve(
      [94, 1030],
      [134, 1005],
      [232, 1026],
      [338, 1078],
      [376, 1180],
      [386, 1420],
      [368, 1660],
      [388, 1900],
      [440, 2150],
      [456, 2270],
      [404, 2362],
      [316, 2372],
      [290, 2262],
      [270, 2020],
      [250, 1820],
      [238, 1620],
      [224, 1440],
      [196, 1300],
      [144, 1160],
    );
  pad.shape(l, P.shirt, [
    [P.stripe, band],
    [
      P.shirtSh,
      (x, y) =>
        !band(x, y) &&
        curve([-420, 1500], [-350, 1560], [-318, 1800], [-300, 2100], [-330, 2400], [-470, 2400])(x, y),
    ],
    [P.shirtSh, curve([-284, 1960], [-272, 2100], [-290, 2360], [-314, 2360], [-300, 2160])],
  ]);
  pad.shape(r, P.shirt, [
    [P.stripe, band],
    [
      P.shirtSh,
      (x, y) =>
        poly([310, 1200], [500, 1200], [500, 2420], [360, 2420], [330, 2000], [286, 1640])(x, y) &&
        !band(x, y),
    ],
    [P.shirtSh, curve([290, 1960], [320, 2120], [330, 2380], [306, 2370], [292, 2180])],
    [P.rim, (x, y) => lee(r, 20)(x, y) && y > 1690],
  ]);
  const flap: Pt[] = [
      [140, 1002],
      [170, 1070],
      [68, 1176],
      [42, 1108],
    ],
    neg = flap.map(([u, y]): Pt => [-u, y]);
  pad.shape(poly(...neg), P.stripe, [[P.shirt, poly([-178, 1050], [-158, 1050], [-58, 1156], [-76, 1194])]]);
  pad.shape(poly(...flap), P.shirt, [[P.stripe, limb(8, [138, 1040], [72, 1118])]]);
  for (const [u, v] of [
    [184, 1220],
    [250, 1430],
    [262, 1650],
    [280, 1870],
    [304, 2090],
  ])
    pad.shape(inOval(MID + u, v, 15, 15), P.tee, [], 1);
  // çapraz askı ve mini çanta: kemerin dışında, yan kalçada
  const strap = curve(
    [170, 1040],
    [226, 1104],
    [40, 1330],
    [-140, 1560],
    [-316, 1880],
    [-372, 1866],
    [-210, 1530],
    [-22, 1270],
  );
  pad.shape(strap, P.strap, [
    [P.strapSh, (x, y) => !strap(x + 22, y + 22)],
    [
      P.stitch,
      (x, y) => strap(x, y) && !strap(x - 19, y - 17) && strap(x - 10, y - 8) && (x - y + 6000) % 74 < 42,
    ],
  ]);
  const f: Loc = { o: [-366, 1996], a: 0.08 },
    bag = loc(f, slab(-138, -116, 138, 118, 46));
  pad.shape(bag, P.strap, [
    [P.strapSh, lee(bag, 30, 30)],
    [P.rim, lee(bag, 11)],
  ]);
  const lid = loc(f, slab(-138, -116, 138, 30, 42));
  pad.shape(lid, '#8d5a34', [
    [P.strap, lee(lid, 34, 34)],
    ['#b57a48', loc(f, slab(-112, -96, -16, -78, 8))],
    [P.stitch, loc(f, (x, y) => y > 2 && y < 14 && Math.abs(x) < 114 && (x + 1000) % 46 < 26)],
  ]);
  pad.shape(loc(f, slab(-20, 12, 20, 54, 9)), '#e6b422', [['#a87a12', loc(f, (x, y) => x > 7 || y > 38)]]);
}
/** kolun üst yarısı: omuzdan dirseğe tek parça */
function upperArm(pad: InkPad, a: Pt, b: Pt) {
  const s = a[0] < 0 ? -1 : 1,
    mid: Pt = [(a[0] + b[0]) / 2 + s * 16, (a[1] + b[1]) / 2 - 10],
    m = loc({ o: [0, 0], a: 0 }, taper([a, mid, b], 86, 94)),
    tilt = (b[0] - a[0]) / (b[1] - a[1]),
    str: Mask = (x, y) => band(x - Math.max(0, y - a[1]) * tilt, 1400);
  pad.shape(m, P.shirt, [
    [P.stripe, str],
    [P.shirtSh, s > 0 ? lee(m, 84, 10) : lee(m, 56, 24)],
    // dirsek içi kırışığı
    [
      P.shirtSh,
      limb(9, [b[0] - 70 * s, b[1] - 130], [b[0] - 10 * s, b[1] - 104], [b[0] + 50 * s, b[1] - 120]),
    ],
    ...(s > 0 ? ([[P.rim, lee(m, 21)]] as [string, Mask][]) : []),
  ]);
}

// ---------- telefonlu el: ekran Pınar'a dönük, biz arkasını görürüz (kamera üst köşede). Avuç telefonun arkasında, yani
// el sırtı bize bakar: dört parmak alt yarıda sola uzanıp kenarı döner, başparmak sağ kenarı sarıp ekrana geçer.
const CELL = { w: 96, h: 196 };
function phone(pad: InkPad, f: Loc) {
  const { w, h } = CELL,
    m = loc(f, slab(-w, -h, w, h, 34));
  pad.shape(m, P.pink, [
    [P.pinkSh, lee(m, 24, 16)],
    [P.pinkHi, loc(f, poly0([-20, -178], [6, -178], [-60, 20], [-80, 20]))],
    [P.rim, lee(m, 12)],
  ]);
  pad.shape(loc(f, slab(-w + 26, -h + 22, -w + 98, -h + 104, 20)), P.pinkSh, []);
  for (const y of [-h + 40, -h + 82]) pad.shape(loc(f, inOval(-w + 62, y, 13, 13)), P.metalSh, [], 1);
}
const poly0 = (...p: Pt[]) => inPoly(p);
function phoneHand(pad: InkPad, f: Loc, elbow: Pt) {
  const { w } = CELL,
    thumb = loc(
      f,
      taper(
        [
          [w + 10, 150],
          [w + 30, 60],
          [w + 18, -30],
          [w - 22, -78],
        ],
        25,
        17,
      ),
    );
  pad.shape(thumb, P.skin, [[P.skinSh, lee(thumb, 14, 6)]]);
  phone(pad, f);
  // el sırtı ve bilek
  const back = loc(
    f,
    any(
      poly0(
        [w + 28, 90],
        [w + 6, 14],
        [40, -6],
        [4, 40],
        [-14, 100],
        [-10, 152],
        [36, 196],
        [70, 250],
        [w + 60, 226],
      ),
      taper(
        [
          [w - 4, 200],
          [w + 34, 300],
        ],
        48,
        42,
      ),
    ),
  );
  pad.shape(back, P.skin, [
    [
      P.skinSh,
      any(
        lee(back, 24, 8),
        loc(f, (_, y) => y > 214),
      ),
    ],
  ]);
  const digits = [
    [
      [62, 16],
      [-8, -14],
      [-w - 12, -4],
    ],
    [
      [48, 56],
      [-16, 30],
      [-w - 16, 38],
    ],
    [
      [34, 96],
      [-22, 74],
      [-w - 14, 80],
    ],
    [
      [22, 134],
      [-26, 116],
      [-w - 6, 119],
    ],
  ].map((p, i) => ({ p: p as Pt[], m: loc(f, taper(p as Pt[], i === 3 ? 18 : 20, i === 3 ? 13 : 15)) }));
  pad.shape(any(...digits.map((q) => q.m)), P.skin);
  for (const { p, m } of digits)
    pad.shape(
      m,
      P.skin,
      [
        [
          P.skinSh,
          any(
            lee(m, 2, 10),
            loc(f, (x) => x < -w + 4),
          ),
        ],
        [P.skinHi, loc(f, inOval(p[1][0] + 4, p[1][1] - 5, 9, 6))],
      ],
      1,
    );
  // parmak kökleri el sırtına çizgisiz bağlanır
  pad.spot(loc(f, poly0([84, 6], [48, 8], [22, 78], [6, 130], [30, 170], [90, 150])), P.skin, [INK]);
  sleeve(pad, elbow, out(f, [w + 30, 286]), 96, 62, true);
}

// ---------- duruş (kontrapost): kalça basan bacağa kayar, omuz ve kalça ters yöne eğilir. Şekiller düz çizilir, eğim
// tuvalden kaynağa ters bükümle verilir; baş ve yüz haritası düz kalır
const ease = (y: number, y0: number, y1: number) => {
    const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    return t * t * (3 - 2 * t);
  },
  HIP = -46,
  SHOULDER = -0.03,
  PELVIS = 0.05,
  bend =
    (dx: (y: number) => number, tilt: (y: number) => number) =>
    (x: number, y: number): Pt => {
      const u = x - MID - dx(y);
      return [u + MID, y - tilt(y) * u];
    },
  /** gövdenin dört bükümü; `lean` omuzun yana kayması, `knee` dizlerin açılması (kaynak birimi). 0, 0 = bekleyiş */
  stance = (lean = 0, knee = 0) => {
    const bow = (y: number) => knee * Math.sin(Math.PI * ease(y, 2300, 3700));
    return {
      BODY: bend(
        (y) => HIP * ease(y, 1080, 2000) + lean * (1 - ease(y, 1080, 2000)),
        (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 1250, 1950),
      ),
      /** basan ayak başın altına gelir */
      STAND: bend(
        (y) => HIP + (HIP * -1 + 40) * ease(y, 2100, 3900) - bow(y),
        (y) => PELVIS * (1 - ease(y, 2200, 3000)),
      ),
      /** gevşek bacak dışa açılır, diz öne düşer */
      LOOSE: bend(
        (y) =>
          HIP + (HIP * -1 + 96) * ease(y, 2100, 3800) + 22 * Math.sin(Math.PI * ease(y, 2300, 3700)) + bow(y),
        (y) => PELVIS * (1 - ease(y, 2200, 3000)),
      ),
      ARM: bend(
        (y) => HIP * 0.35 * ease(y, 1300, 2000) + lean * (1 - ease(y, 1150, 1750)),
        () => SHOULDER,
      ),
    };
  };
type Stance = ReturnType<typeof stance>;

/**
 * Uzun saç: başın ortak tutamları (`headFront`, `headBack`) çene altında aşağı uzar, ucu göğsün altına iner; `by` uçların
 * yana kayması (kaynak birimi). Yüz ve kulaklık oynamaz.
 */
function locks(pad: InkPad, by: number, LONG = 0.44) {
  let own: InkPad['warp'] = null;
  Object.defineProperty(pad, 'warp', {
    get: () => own,
    set: (f: InkPad['warp']) =>
      (own =
        f &&
        ((x, y) => {
          const v = Math.max(0, y - 960),
            // göğsün üstünden dışa kavislenir, ucu içe döner
            c = 20 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 1040) / 560))) * Math.sign(x - MID),
            u = x - c - by * Math.max(0, (y - 860) / 700) ** 1.6;
          return f(u, y - v * (1 - LONG));
        })),
  });
}
/** omuzların arkasına dökülen saç: boynun iki yanından taşar */
function mane(pad: InkPad) {
  const m = curve(
    [-262, 700],
    [262, 700],
    [306, 880],
    [346, 980],
    [372, 1080],
    [330, 1220],
    [-330, 1220],
    [-372, 1080],
    [-346, 980],
    [-306, 880],
  );
  pad.shape(m, P.hair, [
    [P.hairMid, curve([-284, 870], [-268, 870], [-300, 990], [-330, 1070], [-338, 1040], [-312, 970])],
    [P.rim, (x, y) => lee(m, 16)(x, y) && y > 900],
  ]);
}
/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet ve ayaklar hep aynı kalır. */
export interface PinarPose {
  /** gövde ve başın inişi (px): nefes 1, çömelme 3–5, gerilip yükselme −2 */
  dip?: number;
  /** omuzun yana kayması ve dizlerin açılması (kaynak birimi); kalça ve ayaklar yerinde */
  lean?: number;
  knee?: number;
  /** başın gövdeye göre ek kayması (px) */
  head?: Pt;
  face?: Face;
  /** tutam uçlarının yana kayması; `lift` 0,44 dökülür, büyüdükçe uç kalkar */
  hair?: number;
  lift?: number;
  /** latte: bardağın çerçevesi, dirsek, görünüşü (kapak, içecek, pipet) */
  cup?: { f: Loc; elbow: Pt; look?: CupLook };
  phone?: { f: Loc; elbow: Pt };
  /** başın önünde, ellerin arkasında: bardaktan ya da kolun izinden kalan şey */
  under?(pad: InkPad): void;
  /** figürün arkasında ve her şeyin önünde */
  behind?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const CUP_ARM = {
    f: { o: [-474, 1170], a: -0.03 } as Loc,
    elbow: [-590, 1850] as Pt,
    look: { straw: STRAW },
  },
  PHONE_ARM = { f: { o: [388, 1470], a: -0.16 } as Loc, elbow: [650, 1880] as Pt };
/** Tek kare. */
export function pinarPose(o: PinarPose = {}): InkFrame {
  const pad = stagePad(),
    q = stance(o.lean, o.knee),
    dip = o.dip ?? 0,
    [hx, hy] = o.head ?? [0, 0],
    body: Pt = [0, dip],
    head: Pt = [Math.round((o.lean ?? 0) * CANVAS.k) + hx, dip + hy],
    cupArm: NonNullable<PinarPose['cup']> = o.cup ?? CUP_ARM,
    phoneArm = o.phone ?? PHONE_ARM;
  o.behind?.(pad);
  pad.slim = true;
  pad.shift = head;
  headBack(pad);
  mane(pad);
  pad.shift = body;
  pad.warp = q.BODY;
  torso(pad, q);
  pad.shift = [0, 0];
  boots(pad, q);
  pad.shift = body;
  pad.warp = q.ARM;
  upperArm(pad, [346, 1176], phoneArm.elbow);
  upperArm(pad, [-346, 1176], cupArm.elbow);
  pad.warp = null;
  locks(pad, o.hair ?? 0, o.lift);
  pad.shift = head;
  headFront(pad, 2, (X, row) => face(pad, X, row, o.face ?? {}));
  // iki el de gövdenin ve saçın önünde
  pad.warp = null;
  pad.shift = body;
  o.under?.(pad);
  phoneHand(pad, phoneArm.f, phoneArm.elbow);
  const c = cupArm.f;
  palm(pad, c, 116, 112);
  sleeve(pad, cupArm.elbow, out(c, [-150, 326]), 106, 58);
  cup(pad, c, cupArm.look);
  grip(pad, c, 116, 112);
  pad.shift = [0, 0];
  o.over?.(pad);
  return stageFrame(pad);
}
/** Bekleyiş: `t` 1 nefes (gövde ve baş 1 px iner), `blink` kapak iner, `hair` tutam uçlarının kayması */
export const stagePinar = (t: 0 | 1 = 0, blink = false, hair = 0): InkFrame =>
  pinarPose({ dip: t, face: { lids: blink }, hair });
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const PINAR_FEET: [number, number, number][] = [
  [-13, 0, 18],
  [40, -4, 22],
];
/** taban satırı (tuvalde) */
export const PINAR_SOLE = rowOf(4117);
