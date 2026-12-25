import type { Pt } from './cel';
import { any, INK, inOval, lee, MID, type InkFrame, type Mask } from './pinar-ink';
import { SERKAN_INK_PAL as P, serkanHead, serkanPose, Sheet } from './serkan-ink-figure';
import { CANVAS, stageFrame } from './stage-kit';
import {
  arm,
  both,
  ease,
  Fig,
  hinge,
  lay,
  limb,
  loc,
  out,
  poly,
  soft,
  sway,
  tilt,
  trouser,
  zoom,
  type Arm,
  type Cloth,
  type Local,
  type Spot,
} from './stage-mahmut';

/**
 * Hallederiz Serkan, boydan (kayıt: `stage-look.ts`). Baş, gözlük ve yüz onaylı büyük figürden
 * (`serkan-ink-figure.ts`); blazer, pantolon, spor ayakkabı ve eller burada. Duruş: öne (sağa) eğilir, ağırlık öndeki
 * sağ ayakta; bir el cepte, başparmak dışarıda; öbür elde kartvizit işaret ve orta parmağın arasında. İnce uzun: 6,4
 * baş. Koordinat: u = eksene göre px, y = tuval satırı.
 */
const PANT: Cloth = { base: '#2b3355', sh: '#1b2039', hi: '#4a5587', rim: P.rim },
  NAVY: Cloth = { base: P.navy, sh: P.navySh, hi: P.navyHi, rim: P.rim },
  SHOE = { base: '#f3f6fd', sh: '#b4c1dc', hi: '#ffffff', sole: '#dfe6f4', soleSh: '#97a5c4' };
/** taban satırı (tuvalde) */
export const SERKAN_SOLE = 588;
/** tabanların [x, y, yarı en]i */
export const SERKAN_FEET: [number, number, number][] = [
  [-51, -10, 19],
  [49, 0, 27],
];

// ---------- duruş: kalça geride (solda), omuz ve baş önde; ağırlık sağ bacakta
const HIP = -11,
  PELVIS = -0.03,
  SHOULDER = 0.035,
  BODY = sway(
    (y) => 1 + (HIP - 1) * ease(y, 150, 285),
    (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 170, 280),
  ),
  FRONT = sway(
    (y) => HIP + 14 * ease(y, 300, 540) + 4 * Math.sin(Math.PI * ease(y, 300, 556)),
    (y) => PELVIS * (1 - ease(y, 300, 390)),
  ),
  BACK = sway(
    (y) => HIP - 9 * ease(y, 300, 540),
    (y) => PELVIS * (1 - ease(y, 300, 390)),
  );

function feet(g: Fig) {
  // arkadaki ayak: bize bakar, hafif sola
  g.bend = BACK;
  g.shape(poly([-39, 528], [-23, 528], [-22, 556], [-40, 556]), P.skin, [
    [
      P.skinSh,
      any(
        (u) => u > -29,
        (_, y) => y < 542,
      ),
    ],
  ]);
  const b = soft(
    [-42, 549],
    [-44, 560],
    [-49, 567],
    [-49, 576],
    [-42, 579],
    [-20, 579],
    [-14, 575],
    [-15, 564],
    [-19, 549],
    [-30, 552],
  );
  g.shape(b, SHOE.base, [
    [SHOE.sh, lee(b, 8, 3)],
    [SHOE.sole, (_, y) => y > 573],
    [SHOE.soleSh, (u, y) => y > 576.6 || (y > 573 && u > -24)],
  ]);
  for (const q of [0, 4.4, 8.8])
    g.spot(limb(0.8, [-37 - q * 0.2, 556 + q], [-26 - q * 0.1, 556 + q]), SHOE.soleSh);
  g.spot(limb(0.7, [-49, 572.6], [-14, 572.6]), INK, [SHOE.base, SHOE.sh, SHOE.sole, SHOE.soleSh]);
  // öndeki ayak: burun sağa
  g.bend = FRONT;
  g.shape(poly([22, 536], [40, 536], [41, 566], [22, 566]), P.skin, [
    [
      P.skinSh,
      any(
        (u) => u > 34,
        (_, y) => y < 551,
      ),
    ],
  ]);
  const a = soft(
    [20, 558],
    [17, 570],
    [17, 584],
    [22, 588],
    [64, 588],
    [73, 586],
    [74, 578],
    [66, 571],
    [54, 566],
    [44, 556],
    [32, 561],
  );
  g.shape(a, SHOE.base, [
    [SHOE.sh, lee(a, 5, 6)],
    [P.band, soft([17, 562], [23, 562], [24, 572], [17, 572])],
    [SHOE.sole, (_, y) => y > 580],
    [SHOE.soleSh, (u, y) => y > 584.4 || (y > 580 && u > 60)],
    [P.rim, both(lee(a, 2), (_, y) => y < 580)],
  ]);
  for (const q of [0, 5, 10])
    g.spot(limb(0.8, [41 + q, 562 + q * 0.5], [36 + q, 568 + q * 0.5]), SHOE.soleSh);
  g.spot(limb(0.7, [17, 579.6], [74, 579.6]), INK, [SHOE.base, SHOE.sh, SHOE.sole, SHOE.soleSh, P.rim]);
}
function trousers(g: Fig) {
  g.bend = BACK;
  trouser(
    g,
    [
      [-42, 274],
      [-48, 300],
      [-51, 336],
      [-51, 376],
      [-48, 416],
      [-48, 450],
      [-47, 490],
      [-44, 526],
      [-43, 536],
      [-40, 540],
    ],
    [
      [4, 280],
      [3, 316],
      [-3, 350],
      [-10, 396],
      [-14, 436],
      [-17, 480],
      [-19, 526],
      [-19, 536],
      [-22, 540],
    ],
    PANT,
    [
      [PANT.hi, limb(0.9, [-34, 322], [-32, 372], [-31, 430], [-31, 520])],
      [PANT.sh, limb(1, [-13, 412], [-24, 420], [-36, 421])],
      [PANT.sh, limb(0.9, [-15, 428], [-24, 433], [-32, 432])],
      [PANT.sh, limb(1, [-1, 322], [-14, 316], [-24, 306])],
      [PANT.sh, soft([-46, 520], [-32, 526], [-18, 520], [-18, 524], [-32, 531], [-46, 525])],
    ],
  );
  g.bend = FRONT;
  trouser(
    g,
    [
      [-3, 280],
      [-1, 316],
      [3, 350],
      [8, 396],
      [11, 436],
      [14, 480],
      [18, 530],
      [18, 544],
      [22, 549],
    ],
    [
      [42, 274],
      [47, 300],
      [49, 336],
      [48, 376],
      [45, 416],
      [45, 450],
      [46, 490],
      [45, 530],
      [45, 543],
      [41, 549],
    ],
    PANT,
    [
      [PANT.hi, limb(0.9, [24, 322], [27, 372], [28, 430], [32, 526])],
      [PANT.sh, limb(1, [44, 412], [33, 420], [21, 421])],
      [PANT.sh, limb(0.9, [44, 428], [36, 433], [28, 432])],
      [PANT.sh, limb(1, [3, 320], [15, 314], [25, 304])],
      [PANT.sh, soft([18, 528], [32, 535], [45, 529], [45, 533], [32, 540], [18, 533])],
    ],
    2.2,
  );
  g.bend = BODY;
  g.spot(limb(0.8, [2, 286], [3, 300], [0, 312]), PANT.sh, [PANT.base]);
}
/** altın yüz: `brush-table.ts altinkv` rampası */
const GOLD = { base: '#ffdf70', sh: '#f0ac2c', hi: '#fffbe0', band: '#95581a' };
/** kartvizit: üstte mavi bant, altta silik iki çizgi (yazı ve logo yok); `gold` arka yüzü altın */
function card(g: Fig, f: Local, w: number, h: number, lw?: number, gold = false) {
  const box = (x0: number, y0: number, x1: number, y1: number) =>
      loc(f, (x, y) => x >= x0 * w && x <= x1 * w && y >= y0 * h && y <= y1 * h),
    m = box(-0.5, -0.5, 0.5, 0.5);
  if (gold) {
    const cut = (a: number, b: number) =>
      both(
        m,
        loc(f, (x, y) => x / w + y / h > a && x / w + y / h < b),
      );
    g.shape(
      m,
      GOLD.base,
      [
        [GOLD.sh, cut(0.12, 9)],
        [GOLD.hi, any(cut(-0.42, -0.24), lee(m, -1.6, -1.6))],
        [GOLD.band, box(-0.34, 0.1, 0.1, 0.2)],
      ],
      lw,
    );
    return;
  }
  g.shape(
    m,
    P.card,
    [
      [P.cardSh, lee(m, 2.6, 2.2)],
      [P.band, box(-0.5, -0.4, 0.5, -0.16)],
      [P.line, any(box(-0.38, 0.02, 0.2, 0.1), box(-0.38, 0.22, -0.02, 0.3))],
    ],
    lw,
  );
}
function torso(g: Fig, flare = 0) {
  g.bend = BODY;
  // ceketin eteği savrulur: göğüste 0, etek ucunda `flare` px
  const cloth: typeof BODY = (x, y) => BODY(x - flare * ease(y, 190, 319) ** 1.5, y);
  // geride kalan etek: cepteki elin arkasında
  const tail = soft([-40, 236], [-54, 244], [-62, 280], [-64, 306], [-56, 316], [-34, 318], [-30, 280]);
  if (flare) g.bend = cloth;
  g.shape(tail, P.navySh, [[P.navy, both(tail, (u, y) => u < -50 && y > 250)]]);
  g.bend = BODY;
  g.still(() => trousers(g));
  g.shape(poly([-13, 105], [15, 105], [15, 133], [20, 141], [2, 151], [-18, 141], [-13, 133]), P.skin, [
    [
      P.skinSh,
      any(
        poly([-16, 105], [18, 105], [18, 123], [8, 129], [-6, 127], [-16, 119]),
        poly([9, 105], [26, 105], [26, 151], [6, 151]),
      ),
    ],
  ]);
  const tee = soft(
    [-18, 137],
    [-7, 145],
    [3, 147],
    [13, 144],
    [19, 137],
    [30, 180],
    [36, 230],
    [40, 276],
    [0, 282],
    [-40, 276],
    [-36, 230],
    [-29, 180],
  );
  g.shape(tee, P.tee, [
    [P.teeSh, poly([13, 134], [50, 134], [50, 290], [20, 290], [17, 220])],
    [
      P.teeSh,
      poly(
        [-20, 131],
        [-7, 144],
        [3, 147],
        [13, 144],
        [24, 133],
        [24, 143],
        [13, 151],
        [3, 154],
        [-8, 151],
        [-20, 141],
      ),
    ],
    [
      P.tee,
      poly([-11, 145], [-6, 148], [3, 151], [9, 150], [8, 148.4], [3, 149.4], [-5, 146.6], [-10, 143.6]),
    ],
    // bele toplanan kumaş
    [P.teeSh, soft([-22, 236], [-19, 236], [-13, 258], [-10, 278], [-15, 278], [-18, 258])],
    [P.teeSh, soft([0, 226], [3, 226], [4, 252], [7, 278], [2, 278], [0, 252])],
    [P.teeSh, soft([-40, 266], [-20, 272], [6, 273], [6, 284], [-42, 284])],
  ]);
  const belt = soft([-42, 273], [0, 279], [42, 273], [43, 281], [0, 288], [-43, 281]);
  g.shape(belt, '#23263a', [['#3d4362', both((u) => u < 14, limb(0.8, [-42, 276], [0, 282]))]]);
  g.shape(poly([-7, 277], [6, 277], [6, 289], [-7, 289]), '#d5dbe8', [
    [
      '#8b95b0',
      any(
        (_, y) => y > 286.4,
        (u) => u > 3.4,
      ),
    ],
    ['#23263a', poly([-4, 281], [2.6, 281], [2.6, 285.4], [-4, 285.4])],
  ]);
  if (flare) g.bend = cloth;
  // blazer: dar bel, önü açık; yakın yan elle geriye itilmiş
  const l = soft(
      [-14, 131],
      [-26, 135],
      [-44, 140],
      [-59, 147],
      [-62, 160],
      [-58, 184],
      [-51, 212],
      [-47, 238],
      [-48, 262],
      [-54, 288],
      [-46, 290],
      [-38, 270],
      [-28, 250],
      [-17, 230],
      [-7, 206],
      [-6, 180],
      [-10, 155],
    ),
    r = soft(
      [17, 131],
      [28, 135],
      [46, 140],
      [61, 147],
      [64, 160],
      [60, 184],
      [52, 212],
      [47, 238],
      [48, 262],
      [52, 290],
      [53, 312],
      [51.6, 317],
      [46, 319],
      [28, 319],
      [21, 317],
      [17, 306],
      [13, 270],
      [11, 240],
      [9, 206],
      [10, 180],
      [14, 155],
    );
  g.shape(l, P.navy, [
    [P.navySh, soft([-66, 172], [-52, 178], [-46, 204], [-42, 234], [-40, 262], [-60, 300], [-66, 230])],
    [P.navyHi, soft([-56, 151], [-48, 147], [-36, 144], [-46, 150], [-54, 157])],
  ]);
  g.shape(r, P.navy, [
    [P.navySh, soft([52, 146], [72, 150], [70, 200], [58, 324], [34, 324], [40, 280], [36, 240], [44, 196])],
    [P.navyHi, soft([20, 250], [23, 250], [27, 292], [28, 306], [24, 300])],
    [P.rim, both(lee(r, 2.4), (_, y) => y > 240)],
  ]);
  g.shape(
    poly([26, 278], [46, 274], [48, 284], [27, 289]),
    P.navy,
    [
      [P.navyHi, (_, y) => y < 279],
      [P.navySh, (u) => u > 40],
    ],
    1,
  );
  // kapanmayan düğmeler
  for (const y of [226, 250])
    g.stamp(6 + (y > 240 ? -4 : 0), y, ['.ll.', 'lhnl', 'lnnl', '.ll.'], {
      l: INK,
      h: P.navyHi,
      n: P.navySh,
    });
  g.bend = BODY;
  // göğüs cebinde yedek kartlar
  for (const [x, y, a] of [
    [44, 164, 0.2],
    [38, 165, -0.1],
  ]) {
    const c: Local = { o: [x, y], a };
    g.shape(
      loc(c, poly([-6, -8], [6, -8], [6, 10], [-6, 10])),
      P.card,
      [[P.band, loc(c, poly([-6, -6], [6, -6], [6, -3.6], [-6, -3.6]))]],
      1,
    );
  }
  g.shape(
    poly([30, 172], [50, 169], [50, 184], [31, 188]),
    P.navy,
    [
      [P.navyHi, poly([30, 172], [50, 169], [50, 171], [30, 174])],
      [P.navySh, (u) => u > 45],
    ],
    1,
  );
  const near = poly(
      [-14, 127],
      [-22, 133],
      [-34, 156],
      [-25, 159],
      [-31, 166],
      [-6, 212],
      [-3, 196],
      [-9, 155],
    ),
    far = poly([17, 127], [24, 133], [32, 154], [25, 157], [29, 164], [10, 212], [9, 194], [14, 155]);
  g.shape(near, P.navy, [[P.navyHi, both(near, lee(near, -2.4), (_, y) => y < 158)]]);
  g.shape(far, P.navySh, [[P.navy, both(far, lee(far, -3))]]);
}

// ---------- eller
/** cepteki el: el sırtı ve dört parmağın kökü görünür, uçlar cepte; başparmak cebin dışında */
const POCKET: Pt[] = [
  [-66, 300],
  [-48, 303],
  [-31, 297],
];
function pocketHand(g: Fig) {
  const m = soft(
    [-69, 276],
    [-57, 271],
    [-47, 279],
    [-40, 290],
    [-38, 304],
    [-48, 314],
    [-60, 310],
    [-67, 296],
  );
  g.shape(m, P.skin, [
    [P.skinSh, any(lee(m, 4, 1), (_, y) => y < 281)],
    [P.skinHi, inOval(-58, 290, 2.6, 4)],
  ]);
  // boğum araları
  for (const [x, y] of [
    [-59, 297],
    [-53, 298],
    [-47, 297],
  ])
    g.spot(limb(0.6, [x, y], [x + 1, y + 8]), INK, [P.skin, P.skinHi, P.skinSh]);
  // cebin ön yüzü parmakların üstüne kapanır (pantolonla yerinde durur)
  const [a, b, c] = POCKET,
    flap = poly(a, b, c, [-30, 322], [-66, 322]);
  g.still(() => {
    g.shape(
      flap,
      PANT.base,
      [
        [PANT.hi, both(flap, (x, y) => !flap(x, y - 1.8))],
        [PANT.sh, soft([-60, 312], [-46, 317], [-36, 311], [-38, 320], [-58, 321])],
      ],
      0,
    );
    g.cut(0.9, ...POCKET);
    g.cut(0.9, [-66, 300], [-65.6, 311], [-61, 324]);
  });
  const t = limb(3, [-46, 285], [-37, 293], [-34, 304]);
  g.shape(
    t,
    P.skin,
    [
      [P.skinSh, lee(t, 1.2, 0.8)],
      [P.skinHi, inOval(-34.6, 303, 1, 2)],
    ],
    1,
  );
  g.spot(inOval(-48, 285, 4, 4), P.skin, [INK, P.skinSh]);
}
type Digit = [number, number, number][];
/** düğüm başına kalınlıklı kırık çizgi */
const tube = (p: Digit): Mask =>
    any(
      ...p.slice(1).map(([bx, by, br], i): Mask => {
        const [ax, ay, ar] = p[i],
          ex = bx - ax,
          ey = by - ay,
          q = ex * ex + ey * ey;
        return (x, y) => {
          const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / q));
          return Math.hypot(x - ax - ex * t, y - ay - ey * t) <= ar + (br - ar) * t;
        };
      }),
    ),
  INDEX: Digit = [
    [-9, -22, 3.2],
    [-7.6, -38, 2.9],
    [-4, -51, 2.4],
  ],
  MIDDLE: Digit = [
    [-2, -22, 3.2],
    [0.6, -39, 2.9],
    [4, -51, 2.4],
  ],
  CURLED: Digit[] = [
    [
      [4.4, -24.4, 3.2],
      [3.8, -13.6, 2.8],
    ],
    [
      [10.4, -23.6, 3],
      [9.8, -13.4, 2.6],
    ],
  ],
  THUMB: Digit = [
    [-10.4, -9, 3.4],
    [-6, -17.4, 3.1],
    [4, -18, 2.6],
  ],
  PALM = any(
    soft(
      [-7.6, 3],
      [-11.6, -8],
      [-13, -18],
      [-12, -27],
      [-4, -29],
      [6, -29],
      [12.6, -25],
      [12.6, -14],
      [8.6, -4],
      [7.6, 3],
    ),
    limb(6.8, [0, 16], [0, -2]),
  );
/** kartın parmak arasında dönüşü: `roll` düzlemde (rad), `face` görünen en payı (1 yüz, 0,15 yan), `gold` arka yüz */
export interface CardTurn {
  roll?: number;
  face?: number;
  gold?: boolean;
}
/** Kart eli: bilek (0, 0), parmaklar yukarı. Kart işaret parmağının arkasında, orta parmağın önünde sıkışır. */
function cardHand(g: Fig, f: Local, { roll = 0, face = 1, gold = false }: CardTurn = {}) {
  const tone = (m: Mask): Spot[] => [[P.skinSh, lee(m, 1.6, 1.2)]],
    body = loc(f, any(PALM, tube(INDEX), tube(MIDDLE), ...CURLED.map(tube), tube(THUMB)));
  g.shape(body, P.skin, [...tone(body), [P.skinSh, loc(f, (x, y) => y > 4 || (x > 4 && y > -12))]]);
  card(g, { o: out(f, [4.4, -53]), a: f.a + 0.3 + roll }, 40 * face, 25, undefined, gold);
  const i = tube(INDEX);
  g.shape(
    loc(
      f,
      both(i, (_, y) => y < -27),
    ),
    P.skin,
    [...tone(loc(f, i)), [P.skinHi, loc(f, inOval(-5, -50, 1.1, 1.8))]],
    1,
  );
  g.spot(
    loc(
      f,
      both(i, (_, y) => y >= -29 && y < -24),
    ),
    P.skin,
    [INK],
  );
  for (const d of [...CURLED, THUMB]) {
    const m = loc(f, tube(d));
    g.shape(m, P.skin, tone(m), 1);
  }
  g.spot(loc(f, inOval(-9.6, -7.4, 3.4, 3.4)), P.skin, [INK]);
  watch(g, f);
}
/**
 * Altın deste elde yelpaze: `open` açıklık (rad), `lift` kartların avuçtan çıkma payı; dört parmak önde, başparmak
 * arkada. Kart sayısı tek: ortadaki en önde değil, sağdan sola üst üste biner.
 */
function fanHand(g: Fig, f: Local, open: number, lift = 1) {
  const tone = (m: Mask): Spot[] => [[P.skinSh, lee(m, 1.6, 1.2)]],
    palm = loc(f, any(PALM, limb(6.8, [0, 16], [0, -2])));
  g.shape(palm, P.skin, [...tone(palm), [P.skinSh, loc(f, (_, y) => y > 4)]]);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = f.a + (i / (n - 1) - 0.5) * open,
      o = out({ o: out(f, [0, -12]), a }, [0, -34 * lift]);
    card(g, { o, a: a + Math.PI / 2 }, 42, 21, 1, true);
  }
  const tips: [number, number][] = [
    [-7, -30],
    [-9, -23.6],
    [-8, -17.2],
    [-5, -11],
  ];
  const ds = tips.map(([x, y]) =>
    loc(
      f,
      tube([
        [11, y + 1, 3.4],
        [2, y, 3.3],
        [x, y + 0.6, 2.6],
      ]),
    ),
  );
  g.shape(any(...ds), P.skin);
  for (const m of ds) g.shape(m, P.skin, tone(m), 1);
  g.spot(
    loc(
      f,
      both(PALM, (x, y) => x > 6 && y > -27 && y < -8),
    ),
    P.skin,
    [INK],
  );
  watch(g, f);
}
/** akıllı saat */
function watch(g: Fig, f: Local) {
  g.shape(
    loc(f, poly([-8, 4], [8, 4], [8, 10], [-8, 10])),
    P.strap,
    [[P.strapHi, loc(f, poly([-8, 4], [-4, 4], [-4, 10], [-8, 10]))]],
    1,
  );
  g.shape(loc(f, poly([-5, 2], [5, 2], [5, 12], [-5, 12])), P.strap, [], 1);
  g.spot(
    loc(
      f,
      any(poly([-3, 4.4], [3, 4.4], [3, 6.4], [-3, 6.4]), poly([-3, 8], [0.4, 8], [0.4, 9.6], [-3, 9.6])),
    ),
    P.led,
  );
}

/** kapalı gözler: açık göz haritasının (19 ve 14 px) üstüne aynı yere basar; büyük figürde yalnız tek göz kapanır */
const SHUT_N = [
    'kkvvvvvvvvvvvvvvvkk',
    'kkvvvvvvvvvvvvvvvkk',
    'kkvvvvvvvvvvvvvvvkk',
    'lkvvvvvvvvvvvvvvvkl',
    '.lllvvvvvvvvvvvlll.',
    '...lllllllllllll...',
    '......kkkkkkk......',
  ],
  SHUT_F = [
    'kvvvvvvvvvvvkk',
    'kvvvvvvvvvvvkk',
    '.vvvvvvvvvvvk.',
    'lvvvvvvvvvvvkl',
    '.lllvvvvvvlll.',
    '...llllllll...',
    '....kkkkkk....',
  ],
  SHUT = { l: INK, v: P.lid, k: P.skin };
const L: Arm = {
  p: [
    [-60, 158],
    [-86, 238],
    [-66, 277],
  ],
  r: [13.6, 12.4, 10.4],
  upper: [
    [-46, 144],
    [-56, 141],
    [-66, 146],
    [-73, 160],
    [-80, 188],
    [-91, 216],
    [-98.6, 236],
    [-95, 250],
    [-82, 251],
    [-71, 238],
    [-62, 212],
    [-54, 186],
    [-48, 164],
  ],
};

/** öne eğilme: basamak ~33 satırda 1 px, çizgide görünmez */
const LEAN = 5;
const R: Arm = {
  p: [
    [62, 160],
    [81, 246],
    [0, 0],
  ],
  r: [13.6, 12.6, 10.6],
  upper: [
    [48, 149],
    [58, 145],
    [68, 150],
    [75, 164],
    [80, 190],
    [89, 220],
    [95.6, 244],
    [91, 258],
    [78, 259],
    [68, 246],
    [61, 218],
    [55, 190],
    [50, 168],
  ],
  rim: 2.2,
};
/** Duruş parametreleri; hepsi boşken bekleyişin 0. karesi. İmza hareketi (`stage-serkan-move.ts`) bunlarla kurulur. */
export interface SerkanStance {
  /** üst gövde aşağı (px) */
  dip?: number;
  /** eğilme payı: artı öne (sağa), eksi geriye (px, başta) */
  lean?: number;
  /** başın ek kayması */
  head?: Pt;
  /** saçın ucu (px): artı sağa savrulur */
  hair?: number;
  /** ceketin eteği (px): artı sağa savrulur */
  flare?: number;
  shut?: boolean;
  /** kaş, bakış, ağız, camda parıltı (onaylı büyük figürün haritaları) */
  face?: Pick<Parameters<typeof serkanPose>[0], 'look' | 'mouth' | 'brow' | 'flash' | 'wink'>;
  /** kartlı el: `f` bilek, `k` bize uzanınca büyüme, `fan` açıksa altın yelpaze [açıklık, çıkma payı] */
  hand?: { f: Local; elbow: Pt; k?: number; turn?: CardTurn; fan?: [number, number] };
  /** gövdenin önünde, kolun ve başın arkasında */
  under?(g: Fig): void;
  /** en önde */
  over?(g: Fig): void;
}
export function serkanStance(o: SerkanStance): InkFrame {
  const pad = new Sheet(CANVAS.w, CANVAS.h, 1, CANVAS.at),
    g = new Fig(pad),
    dip = o.dip ?? 0,
    { f, elbow, k = 1, turn, fan } = o.hand ?? { f: { o: [75, 176], a: 0.07 } as Local, elbow: R.p[1] },
    // büyüyen elin bileği de ona göre
    wr = out(f, [-0.6 * k, (k > 1 ? 10 : 13) * k]),
    far: Arm = {
      ...R,
      p: [R.p[0], elbow, wr],
      r: [R.r[0], R.r[1] * (1 + (k - 1) * 0.35), R.r[2] * (1 + (k - 1) * 0.7)],
      upper: elbow === R.p[1] ? R.upper : hinge(R.upper!, R.p[0], R.p[1], elbow),
    };
  feet(g);
  g.plant(-84, -20, SERKAN_SOLE - 9).plant(10, 90, SERKAN_SOLE);
  pad.shift = [0, dip];
  torso(g, o.flare);
  g.bend = null;
  o.under?.(g);
  arm(g, { ...far, only: 'upper' }, NAVY);
  arm(g, { ...L, only: 'upper' }, NAVY);
  pocketHand(g);
  arm(g, { ...L, only: 'fore' }, NAVY);
  // baş: saç ve yüz onaylı figürden, gözlük ve ağız aynı haritalar
  let cap: (string | null)[] = [];
  serkanPose({ ...o.face, front: (p) => void (cap = p.d.slice()) });
  const [hx, hy] = o.head ?? [0, 0];
  pad.shift = [2 + hx, dip + hy];
  if (o.hair) {
    // saç alın çizgisinden yukarı doğru savrulur; yüz oynamaz
    const by = o.hair / CANVAS.k,
      root = 44 + 50 / CANVAS.k;
    pad.warp = (x, y) => {
      const q = Math.max(0, Math.min(1, ((root - y) * CANVAS.k) / 40)),
        far = Math.max(0.4, Math.min(1.25, 0.7 + ((x - MID) * CANVAS.k) / 90));
      return [x - by * far * q ** 1.4, y];
    };
  }
  serkanHead(pad);
  pad.warp = null;
  lay(
    g,
    cap,
    240,
    [2 + hx, dip + hy],
    (u, y) => y > 64 && y < 116 && u > -29 && u < 26 && (y < 104 || Math.abs(u - 4) < 13),
  );
  if (o.shut) g.stamp(-19, 83, SHUT_N, SHUT).stamp(8, 83, SHUT_F, SHUT);
  pad.shift = [0, dip];
  if (k !== 1) g.bend = zoom(f.o, k);
  if (fan) fanHand(g, f, ...fan);
  else cardHand(g, f, turn);
  g.bend = null;
  arm(g, { ...far, only: 'fore' }, NAVY);
  o.over?.(g);
  tilt(pad, LEAN + (o.lean ?? 0));
  return stageFrame(pad);
}
/**
 * Bekleyiş: `t` 1 nefes (üst gövde 1 px iner), `shut` gözler kapalı, `tip` kartın bilekten dönmesi (radyan)
 */
export const stageSerkan = (t: 0 | 1 = 0, shut = false, tip = 0): InkFrame =>
  serkanStance({ dip: t, shut, hand: { f: { o: [75, 176], a: 0.07 + tip }, elbow: R.p[1] } });
/** bekleyiş: nefes, kart bilekten oynar, göz kırpar */
export const SERKAN_IDLE: readonly (() => InkFrame)[] = [
  () => stageSerkan(),
  () => stageSerkan(0, false, 0.05),
  () => stageSerkan(1, false, 0.09),
  () => stageSerkan(1, false, 0.03),
  () => stageSerkan(0, true),
];
