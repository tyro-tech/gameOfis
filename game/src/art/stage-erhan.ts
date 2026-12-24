import type { Pt } from './cel';
import { ERHAN_INK_POSES, ERHAN_PAL as P, erhanInkPose } from './erhan-ink-figure';
import { any, INK, InkPad, lee, MID, type InkFrame } from './pinar-ink';
import { CANVAS, stageFrame } from './stage-kit';
import {
  both,
  dab,
  ink,
  lift,
  limb,
  loc,
  out,
  poly,
  soft,
  tallPad,
  taper,
  type Loc,
  type Spot,
} from './stage-mehmet';

/**
 * Lodos Erhan, boydan (kayıt: `stage-look.ts`). Baş, kapüşon, ipler ve radar tutan el onaylı büyük figürden
 * (`erhan-ink-figure.ts`) piksel piksel alınır; önü yarı açık mont, kazak, kot ve spor ayakkabı burada. Duruş: ağırlık
 * sağdaki bacakta, öbürü rüzgâra karşı yana açık; bir elde radar, öbür el kotun cebinde (başparmak dışarıda). Rüzgâr
 * sağdan eser: saç, ipler ve montun eteği hep sola gider. Boy 6,2 baş.
 */
const ROW = 5,
  WIND = -0.75,
  JEAN = { base: '#456aa3', sh: '#2c4674', hi: '#7b9ed2', roll: '#9dbbe4', stitch: '#d9a55c' },
  KNIT = { base: '#efe7d3', sh: '#bfb499' },
  SHOE = { base: '#66708c', sh: '#454d68', hi: '#a3aecb', sole: '#f4f6fb', soleSh: '#b9c0d2' };

// ---------- bacaklar
function shoes(pad: InkPad) {
  const one = (m: ReturnType<typeof soft>, soleY: number, cap: ReturnType<typeof soft>, rim: boolean) =>
    ink(pad, m, SHOE.base, [
      [SHOE.sh, lee(m, 7, 3)],
      [SHOE.sole, both(m, cap)],
      ...(rim ? ([[P.rim, both(lee(m, 1.9, 0), (_, y) => y < soleY)]] as Spot[]) : []),
      [SHOE.sole, (_, y) => y > soleY],
      [
        SHOE.soleSh,
        both(
          (_, y) => y > soleY,
          any((_, y) => y > soleY + 3.4, lee(m, 8, 0)),
        ),
      ],
    ]);
  one(
    soft(
      [-32, 538],
      [-29, 552],
      [-31, 563],
      [-50, 565],
      [-74, 565],
      [-85, 562],
      [-87, 555],
      [-80, 549],
      [-70, 543],
      [-64, 536],
    ),
    558,
    soft([-92, 546], [-76, 548], [-73, 558], [-92, 566]),
    false,
  );
  one(
    soft(
      [9, 540],
      [7, 554],
      [9, 566],
      [30, 568.4],
      [50, 568],
      [58, 564],
      [58, 557],
      [53, 551],
      [47, 545],
      [44, 538],
    ),
    561,
    soft([62, 548], [49, 551], [46, 561], [62, 570]),
    true,
  );
}
function jeans(pad: InkPad) {
  // basan bacak
  const r = soft(
    [-4, 256],
    [42, 256],
    [49, 296],
    [51, 336],
    [47, 388],
    [42, 430],
    [42, 474],
    [45, 516],
    [47, 546],
    [27, 549],
    [7, 546],
    [6, 516],
    [4, 474],
    [3, 430],
    [3, 388],
    [2, 336],
    [-2, 304],
  );
  ink(pad, r, JEAN.base, [
    [JEAN.sh, lee(r, 11, 0)],
    [JEAN.hi, soft([17, 330], [22, 328], [24, 384], [21, 418], [17, 380])],
    [JEAN.hi, soft([18, 452], [21, 452], [23, 500], [20, 526], [17, 500])],
    [JEAN.sh, limb(1, [38, 428], [27, 434], [16, 433])],
    [JEAN.sh, limb(0.9, [36, 440], [28, 443])],
    [JEAN.sh, soft([10, 520], [26, 528], [43, 520], [42, 526], [26, 534], [11, 527])],
    [P.rim, both(lee(r, 1.9, 0), (_, y) => y > 330)],
  ]);
  // yana açık bacak: rüzgâr kumaşı arkaya iter
  const l = soft(
    [-40, 256],
    [4, 256],
    [1, 304],
    [-6, 338],
    [-14, 388],
    [-20, 430],
    [-25, 474],
    [-29, 516],
    [-32, 544],
    [-50, 548],
    [-71, 543],
    [-70, 516],
    [-65, 490],
    [-64, 466],
    [-58, 430],
    [-56, 388],
    [-51, 338],
    [-46, 296],
  );
  ink(pad, l, JEAN.base, [
    [JEAN.sh, lee(l, 10, 1)],
    [JEAN.hi, soft([-34, 326], [-29, 328], [-32, 384], [-38, 420], [-37, 380])],
    [JEAN.hi, soft([-43, 452], [-39, 452], [-43, 500], [-48, 526], [-48, 500])],
    [JEAN.sh, limb(1, [-22, 432], [-34, 438], [-46, 436])],
    [JEAN.sh, limb(0.9, [-58, 470], [-50, 476], [-42, 476])],
    [JEAN.sh, soft([-67, 516], [-50, 526], [-33, 518], [-33, 524], [-50, 532], [-67, 522])],
  ]);
  // kıvrık paça: denimin açık içi
  for (const m of [
    soft([-73, 534], [-50, 540], [-29, 535], [-30, 546], [-50, 551], [-74, 545]),
    soft([5, 536], [26, 541], [48, 536], [49, 547], [27, 552], [5, 548]),
  ])
    ink(pad, m, JEAN.roll, [[JEAN.hi, lee(m, 9, 2)]]);
}
function knit(pad: InkPad) {
  const m = soft([-38, 196], [38, 196], [41, 232], [42, 262], [0, 268], [-41, 262], [-40, 232]);
  ink(pad, m, KNIT.base, [
    [KNIT.sh, (u) => u > 4],
    [KNIT.sh, limb(0.9, [-26, 238], [-16, 243], [-6, 242])],
    // lastikli etek
    [
      KNIT.sh,
      both(
        (_, y) => y > 257,
        (u) => (Math.floor(u) & 3) < 2,
      ),
    ],
    [KNIT.sh, limb(0.6, [-42, 255.6], [0, 260], [42, 255.6])],
  ]);
}

// ---------- mont
/** eteğin arkası: bacakların gerisinde uçuşan iç yüz. `g` 0…1 rüzgârın dalgası */
function tail(pad: InkPad, g: number) {
  const m = soft(
    [-46, 236],
    [-60, 270],
    [-78 - g * 3, 298],
    [-88 - g * 4, 318 - g * 4],
    [-87 - g * 4, 321 - g * 4],
    [-72, 327 - g * 2],
    [-52, 336],
    [-24, 334],
    [10, 330],
    [38, 332],
    [48, 300],
    [46, 236],
  );
  ink(pad, m, P.hoodIn, [
    [P.hoodSh, limb(1.4, [-52, 268], [-68, 296], [-74, 316])],
    [P.hoodSh, limb(1.2, [-10, 300], [-14, 326])],
  ]);
}
function coat(pad: InkPad, g: number) {
  // sağ ön: rüzgâr bedene yapıştırır, kenarı sola döner
  const r = soft(
    [10, 122],
    [36, 122],
    [52, 128],
    [62, 137],
    [57, 168],
    [53, 205],
    [51, 246],
    [55, 288],
    [58, 322],
    [44, 330],
    [24, 326],
    [6 - g * 4, 331],
    [2 - g * 3, 318],
    [11, 290],
    [12, 258],
    [3, 216],
    [0, 196],
    [0, 140],
  );
  ink(pad, r, P.hood, [
    [P.hoodSh, soft([36, 150], [64, 140], [64, 336], [42, 336], [38, 290], [32, 244], [40, 200])],
    [P.hoodSh, soft([10, 246], [22, 238], [38, 236], [24, 244], [15, 254])],
    [P.hoodSh, limb(1.2, [20, 326], [26, 304], [25, 280])],
    [P.hoodHi, soft([15, 262], [18, 262], [20, 292], [14, 314], [16, 290])],
    [P.rim, both(lee(r, 2.2, 0), (u, y) => y > 210 && u > 40)],
  ]);
  // sol ön: önü açılır, eteği uçar
  const l = soft(
    [-8, 122],
    [-36, 122],
    [-52, 128],
    [-62, 137],
    [-57, 168],
    [-53, 204],
    [-52, 238],
    [-60, 262],
    [-72 - g, 280 - g * 2],
    [-86 - g * 3, 290 - g * 5],
    [-95 - g * 2, 292 - g * 8],
    [-96 - g * 2, 294 - g * 8],
    [-90 - g * 2, 306 - g * 5],
    [-82 - g, 308 - g],
    [-74, 318 - g * 2],
    [-62, 330],
    [-52, 323],
    [-44, 292],
    [-33, 262],
    [-15, 234],
    [0, 212],
    [2, 190],
    [2, 140],
  );
  ink(pad, l, P.hood, [
    [P.hoodHi, soft([-46, 140], [-38, 134], [-34, 138], [-40, 150], [-46, 166])],
    [P.hoodHi, soft([-36, 168], [-26, 162], [-16, 163], [-27, 169], [-34, 182])],
    [P.hoodSh, soft([-66, 172], [-50, 190], [-42, 226], [-50, 252], [-60, 262], [-66, 230])],
    [P.hoodSh, soft([-8, 214], [-24, 226], [-40, 250], [-34, 236], [-22, 218], [-10, 206])],
    // eteğin dalgası: iki kıvrım
    [P.hoodSh, soft([-54, 262], [-66, 284], [-90, 299 - g * 6], [-82, 306 - g], [-68, 294], [-58, 274])],
    [P.hoodHi, soft([-50, 268], [-53, 292], [-64, 316], [-61, 294], [-54, 274])],
    [P.hoodHi, soft([-66, 274], [-78 - g, 288 - g * 2], [-92 - g, 294 - g * 7], [-80, 291 - g * 2])],
  ]);
  // açılan kenarın dönen iç yüzü
  const f = soft(
    [0, 208],
    [-12, 226],
    [-31, 254],
    [-43, 288],
    [-52, 321],
    [-45, 316],
    [-35, 288],
    [-23, 256],
    [-6, 232],
    [3, 216],
  );
  ink(pad, f, P.hoodIn, [[P.hoodSh, limb(0.9, [-4, 218], [-25, 252], [-39, 288])]], 1);
  // fermuar: göğse kadar kapalı
  dab(pad, limb(0.9, [0.6, 146], [0.6, 212]), INK);
  dab(pad, limb(0.6, [3, 154], [3, 208]), P.hoodSh, [P.hood]);
  ink(pad, poly([-1.6, 208], [3.4, 208], [4, 219], [-2.2, 219]), P.cord, [[P.cordSh, (u) => u > 1.4]], 1);
}

// ---------- kollar
function upper(pad: InkPad, s: 1 | -1) {
  const S = (...p: Pt[]) => p.map(([u, y]): Pt => [-u * s, y]),
    m = soft(
      ...S(
        [-44, 126],
        [-55, 129],
        [-65, 137],
        [-71, 150],
        [-76, 180],
        [-84, 210],
        [-94, 234],
        [-93, 250],
        [-82, 255],
        [-69, 248],
        [-60, 222],
        [-55, 194],
        [-51, 168],
        [-49, 146],
      ),
    );
  ink(pad, m, P.hood, [
    [P.hoodSh, lee(m, s > 0 ? 10 : 7, 2)],
    [P.hoodHi, both(m, limb(s < 0 ? 2.2 : 1.3, ...S([-51, 131], [-61, 138], [-66, 150], [-70, 174])))],
    [P.hoodSh, limb(1, ...S([-84, 226], [-74, 230], [-66, 228]))],
    ...(s > 0 ? ([[P.rim, lee(m, 2.2, 0)]] as Spot[]) : []),
  ]);
}
/** Cepteki el: sırtı ve başparmağı görünür, dört parmak kotun içinde. */
function pocket(pad: InkPad) {
  const f: Loc = { o: [-37, 262], a: 0.86 },
    b = loc(f, soft([-8, -7], [5, -9], [16, -11.6], [28, -10], [30, 10], [16, 11], [5, 9], [-8, 7]));
  ink(pad, b, P.skin, [[P.skinSh, lee(b, -1, 5)]]);
  // cebin ağzı parmakları örter
  const denim = loc(f, poly([15, -16], [40, -16], [40, 15], [13, 13.6]));
  dab(pad, denim, JEAN.base, [P.skin, P.skinSh, INK]);
  dab(pad, loc(f, limb(1.1, [15.4, -15], [14.4, 0], [13, 12.6])), INK);
  dab(pad, loc(f, limb(0.6, [18, -14], [17, 0], [15.6, 11])), JEAN.stitch, [JEAN.base, JEAN.sh]);
  // başparmak dışarıda, kotun üstünde
  const th = loc(f, taper([4, -5.6, 4.2], [14, -12, 3.6], [24, -12.6, 2.8]));
  ink(pad, th, P.skin, [[P.skinSh, lee(th, 0.6, 2.4)]]);
  dab(pad, loc(f, limb(2.6, [3, -3.6], [7, -5])), P.skin, [INK]);
  // ön kol
  const e: Pt = [-80, 240],
    w = out(f, [-14, 0]),
    m = taper([...e, 14.8], [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2 + 2, 13.6], [...w, 11]),
    body = both(
      m,
      loc(f, (x) => x < -9),
    ),
    cuff = loc(f, poly([-15, -10.4], [-7, -9.4], [-7, 9.4], [-15, 10.4]));
  ink(pad, body, P.hood, [
    [P.hoodSh, lee(m, 2, 7)],
    [P.hoodHi, both(m, (x, y) => m(x - 1, y - 4) && !m(x - 1.6, y - 6.4))],
    [P.hoodSh, limb(0.9, [-70, 234], [-68, 242], [-72, 248])],
  ]);
  ink(pad, cuff, P.hood, [[P.hoodSh, lee(cuff, 0, 5)]]);
  for (const y of [-6, -2, 2, 6]) dab(pad, loc(f, limb(0.6, [-14, y], [-8, y])), P.hoodSh, [P.hood]);
  dab(pad, limb(6.4, [-81, 241], [-79, 234]), P.hood, [INK]);
}

/** kapüşon, boyun, ipler: büyük figürün gövdesinden aynen */
const HOOD = any(
  soft(
    [-55, 90],
    [55, 90],
    [55, 122],
    [40, 137],
    [24, 146],
    [6, 153],
    [-6, 153],
    [-24, 146],
    [-40, 137],
    [-55, 122],
  ),
  limb(3.7, [-13, 140], [-15, 156], [-26, 164]),
  limb(3.7, [13, 140], [11, 154], [0, 161]),
);
/** radar tutan kolun büyük figürdeki yerinden kayması (px) */
const HELD: Pt = [-1, 36];
export interface ErhanIdle {
  /** nefes: üst gövde 1 px iner */
  t?: 0 | 1;
  blink?: boolean;
  /** saç tutamlarının dalgası */
  wave?: number;
  /** eteğin dalgası 0…1 */
  gust?: number;
  /** radarın tarama adımı 0–4: beşi bir tam tur */
  sweep?: 0 | 1 | 2 | 3 | 4;
}
export function stageErhan({
  t = 0,
  blink = false,
  wave = 0,
  gust = 0,
  sweep = 0,
}: ErhanIdle = {}): InkFrame {
  const pad = tallPad(ROW),
    look = { wind: WIND, wave, look: 2, eyes: blink ? ('shut' as const) : ('calm' as const) };
  pad.shift = [0, t];
  tail(pad, gust);
  pad.shift = [0, 0];
  shoes(pad);
  jeans(pad);
  pad.shift = [0, t];
  knit(pad);
  coat(pad, gust);
  // gövde ve baş ayrı alınır: istenmeyen yarı tuvalin dışına kayar
  erhanInkPose({ ...look, head: [900, 0], front: (p) => lift(pad, p, ROW, HOOD) });
  for (const s of [-1, 1] as const) upper(pad, s);
  pocket(pad);
  erhanInkPose({ ...look, body: [900, 0], head: [-900, 0], front: (p) => lift(pad, p, ROW) });
  const arm = new InkPad(CANVAS.w, 290, CANVAS.k, [MID, 44], [CANVAS.at[0], 1], 2, 3);
  ERHAN_INK_POSES[sweep].front(arm);
  pad.shift = [HELD[0], HELD[1] + t];
  lift(pad, arm, ROW, (u) => u > 44);
  return stageFrame(pad);
}
export const ERHAN_IDLE: readonly (() => InkFrame)[] = [
  () => stageErhan(),
  () => stageErhan({ wave: 1, gust: 0.5, sweep: 1 }),
  () => stageErhan({ t: 1, wave: 2, gust: 1, sweep: 2 }),
  () => stageErhan({ t: 1, wave: 3, gust: 0.6, sweep: 3 }),
  () => stageErhan({ blink: true, wave: 4, gust: 0.2, sweep: 4 }),
];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const ERHAN_FEET: [number, number, number][] = [
  [-58, -3, 27],
  [33, 0, 25],
];
/** taban satırı (tuvalde) */
export const ERHAN_SOLE = 568 + ROW;
