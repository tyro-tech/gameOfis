/**
 * Açılış parkındaki Pınar (Cenk 2026-12-22): bankta oturan (88×128), ayakta ve kameraya koşan kareler, mürekkep dilinde
 * (kapaktaki kızın piksel çevirisi; `pinar-ink.ts` `inkSit()`'ten başladı). Önce iskelet ölçülür, sonra giydirilir:
 * baş 22 px, omuz 1,7, çene–kasık 2,6, baldır 1,4 baş; iki kol ve iki bacak eşit. Baş ve yüz tek yerde (`park-ink.ts`).
 * Koşu dört plan: aynı iskelet her boyda kendi pikselinde yeniden çizilir, büyütme yok. Pozlar `opening-v3.ts`'in
 * `PinarPose`'undan; zamanlama orada. Saf (DOM yok).
 */
import type { Pt } from './cel';
import type { PinarPose } from './opening-v3';
import {
  ParkPad,
  any,
  both,
  curve,
  headBack,
  headFront,
  lee,
  limb,
  oval,
  poly,
  type FaceOpt,
  type Joint,
  type Mask,
} from './park-ink';
import { INK, INK_PAL as P, type InkFrame } from './pinar-ink';

export const SEAT_W = 88,
  SEAT_H = 128;
/** Oturuşun iskeleti (Cenk 2026-12-22: "vücut ve uzuvlarını doğru oran, simetrik; yeni mezun genç kız fitliğinde"). */
export interface SeatBones {
  /** çene ucu; tepe `HEAD` yukarıda */
  chin: Pt;
  neck: Pt;
  /** sol = izleyicinin solu (latte kolu, öndeki bacak) */
  shoulder: [Pt, Pt];
  elbow: [Pt, Pt];
  wrist: [Pt, Pt];
  cup: Pt;
  hip: [Pt, Pt];
  knee: [Pt, Pt];
  ankle: [Pt, Pt];
}
const CUP_AT: Record<PinarPose['latte'], [Pt, Pt]> = {
  // [bardak ortası, dirsek]
  rest: [
    [34, 71],
    [16.6, 68],
  ],
  mid: [
    [35, 62],
    [16.4, 66],
  ],
  sip: [
    [37.6, 45.5],
    [16.6, 62],
  ],
  chest: [
    [37.6, 62],
    [17, 66.6],
  ],
};
export function seatBones(p: PinarPose): SeatBones {
  const scare = p.hand === 'head',
    lean = scare ? -5 : p.hand === 'visor' ? 1 : 0,
    // gövde kalçadan yaslanır: yukarı çıktıkça kayma büyür
    T = (x: number, y: number, d = p.head): Pt => [
      x + (lean * Math.max(0, 84 - y)) / 52,
      y + (y < 80 ? d : 0),
    ],
    [cup, el] = CUP_AT[p.latte],
    c = T(...cup),
    open = p.legs === 'open';
  return {
    chin: T(38.5, 31),
    neck: T(38.5, 38),
    shoulder: [T(24, 45.6), T(53, 45.6)],
    elbow: [T(...el), scare ? T(67, 52) : p.hand === 'visor' ? T(67.4, 41.6) : T(58.4, 67.6)],
    wrist: [[c[0] - 7.4, c[1] + 2.6], scare ? T(60, 32) : p.hand === 'visor' ? T(54, 20.6) : [65.4, 78]],
    cup: c,
    hip: [
      [33.4, 85],
      [43.6, 84],
    ],
    // iki ayak yerde, öndeki hafif ileride; `open`: kalkmadan önce ayaklar dizin altına çekilir
    knee: open
      ? [
          [53, 90],
          [64, 88],
        ]
      : [
          [54.4, 88.8],
          [66.6, 86],
        ],
    ankle: open
      ? [
          [47.6, 119],
          [61.6, 117],
        ]
      : [
          [49.6, 119.4],
          [69.4, 117.4],
        ],
  };
}

/** Kürk yakalı kısa bot, 3/4 sağa; `(x, y)` bilek. İki ayak aynı kalıptan: aynı boy, aynı perspektif. */
function inkBoot(pad: ParkPad, [x, y]: Pt) {
  const b = curve(
    [x - 3.8, y - 5],
    [x + 3.8, y - 5],
    [x + 4, y - 0.6],
    [x + 7.6, y + 0.6],
    [x + 10, y + 3],
    [x + 10, y + 6.6],
    [x - 3.8, y + 6.6],
    [x - 4.2, y + 1],
  );
  pad.shape(b, P.boot, [
    [P.bootSh, any(lee(b, 1.8, 0.6), (u, v) => u < x + 4 && u > x + 1.8 && v < y + 2)],
    ['#c98a55', poly([x - 2.6, y - 1], [x - 0.8, y - 1], [x - 0.8, y + 4], [x - 2.6, y + 4])],
    [INK, (_, v) => v > y + 5.6],
  ]);
  const f = limb([x - 3, y - 6, 2.5], [x + 3, y - 6, 2.5]);
  pad.shape(f, P.fur, [
    [P.furSh, any(lee(f, 2, 0.8), (u, v) => v > y - 5.4 && Math.floor((u - x) / 1.5) % 2 === 0)],
  ]);
}
/** Pantolon bacağı: iki ton, baldırda tek parlama. */
function inkLeg(pad: ParkPad, h: Pt, k: Pt, a: Pt, far: boolean) {
  const shin = limb([k[0], k[1], 4.6], [(k[0] + a[0]) / 2, (k[1] + a[1]) / 2, 4], [a[0], a[1] - 5, 3.2]),
    thigh = limb([h[0], h[1], 6.2], [k[0] - 1, k[1] + 0.2, 4.7]);
  pad.shape(
    shin,
    far ? P.jeansSh : P.jeans,
    far
      ? [[P.jeans, (u, v) => !lee(shin, 4.4)(u, v) && v > k[1] + 8]]
      : [[P.jeansSh, any(lee(shin, 2.4), (_, v) => v < k[1] + 7)]],
  );
  pad.shape(thigh, P.jeans, [
    [P.jeansSh, lee(thigh, 0.6, far ? 4 : 3)],
    [P.jeansHi, both(limb([h[0] + 10, h[1] - 2.4, 0.8], [k[0] - 3, k[1] - 2.8, 0.8]), () => !far)],
  ]);
  // diz: uyluk baldırın üstüne kapanır, arada mürekkep yok
  pad.spot(
    both(limb([k[0], k[1] + 2, 3.8], [k[0] + (a[0] - k[0]) * 0.2, k[1] + 8, 3.6]), (_, v) => v > k[1]),
    far ? P.jeansSh : P.jeans,
    [INK],
  );
}
/** Kol: omuz → dirsek → bilek; iki kol aynı kalınlıkta. */
function inkArm(pad: ParkPad, s: Pt, e: Pt, w: Pt, rim: boolean) {
  const arm = limb([...s, 3.9], [...e, 3.6], [...w, 2.8]),
    stripe = (d: number) => limb([s[0] + d, s[1], 0.45], [e[0] + d, e[1], 0.45], [w[0], w[1] + d, 0.45]);
  pad.shape(arm, P.shirt, [
    [P.stripe, any(stripe(-1.8), stripe(1.2))],
    [P.shirtSh, lee(arm, 1.5, 1.2)],
    ...(rim ? ([[P.rim, both(lee(arm, 0.9), (u, v) => v < e[1] - 3 && u > s[0])]] as [string, Mask][]) : []),
  ]);
}
/**
 * Bardak 10×14, pipet; ince el soldan sarar: dört parmak bardağın üçte birini geçmez. `z`: kameraya yakınlık. Büyük
 * planda parmaklar tek tek mürekkeplidir.
 */
function inkLatte(pad: ParkPad, [x, y]: Pt, mouth?: Pt, z = 1) {
  const p = (...q: Pt[]) => poly(...q.map(([u, v]): Pt => [x + u * z, y + v * z])),
    straw: Joint[] = mouth
      ? [
          [x + 1, y - 6.6, 0.75],
          [mouth[0], mouth[1], 0.75],
        ]
      : [
          [x + 1.4 * z, y - 6.6 * z, 0.75 * z],
          [x + 0.4 * z, y - 12 * z, 0.75 * z],
          [x - 3 * z, y - 13.6 * z, 0.75 * z],
        ];
  pad.shape(limb(...straw), P.green, [
    [P.pink, (u, v) => Math.floor((v - y + (u - x) * 0.4) / (1.6 * z)) % 2 === 0],
  ]);
  const cup = p([-4.4, -5.6], [4.6, -5.6], [3.6, 7], [-3.4, 7]);
  pad.shape(cup, P.coffee, [
    [P.latte, (_, v) => v > y + 0.6 * z],
    [P.cream, (_, v) => v > y + 3.6 * z],
    [
      P.ice,
      any(
        p([-1.4, -4], [0.8, -4], [0.8, -1.8], [-1.4, -1.8]),
        p([1.6, -2.6], [3.4, -2.6], [3.4, -0.4], [1.6, -0.4]),
      ),
    ],
    [P.rim, lee(cup, 1 * z)],
  ]);
  const lid = p([-5.4, -7.6], [5.4, -7.6], [5.4, -5.2], [-5.4, -5.2]);
  pad.shape(lid, P.tee, [[P.teeSh, (u, v) => v > y - 6.2 * z || u > x + 4 * z]]);
  const palm = curve(
    ...(
      [
        [-7.4, -1.4],
        [-4.6, -1.8],
        [-2.4, -1.4],
        [-1.8, 2],
        [-2.4, 5.4],
        [-5, 5.8],
        [-7.6, 4],
      ] as Pt[]
    ).map(([u, v]): Pt => [x + u * z, y + v * z]),
  );
  if (pad.k < 1.5) {
    pad.shape(palm, P.skin, [
      [
        P.skinSh,
        any(
          (u, v) => u > x - 5.4 && Math.round(v - y + 8) % 2 === 0,
          (_, v) => v > y + 4.6,
        ),
      ],
      [P.nail, (u, v) => u > x - 3 && Math.round(v - y + 8) % 2 === 1 && v < y + 5],
    ]);
    return;
  }
  pad.shape(palm, P.skin, [[P.skinSh, (_, v) => v > y + 4 * z]]);
  for (const [v, t] of [
    [5, -2.6],
    [3, -1.4],
    [0.9, -1],
    [-1.2, -1.8],
  ]) {
    const fin = limb([x - 6.4 * z, y + v * z, 0.95 * z], [x + t * z, y + v * z, 0.85 * z]);
    pad.shape(fin, P.skin, [
      [P.skinSh, lee(fin, 0, 0.7 * z)],
      [P.nail, (u) => u > x + (t - 0.7) * z],
    ]);
  }
}

/** Bankta oturan kare (88×128; oturak üstü y 87, sırtlık üstü y 54, ayak tabanı y 126). */
export function parkSeat(p: PinarPose, wind: number): InkFrame {
  const pad = new ParkPad(SEAT_W, SEAT_H),
    b = seatBones(p),
    [cx, cy] = b.chin,
    [sl, sr] = b.shoulder,
    f: FaceOpt = {
      eyes: p.eyes,
      look: p.look,
      brows: p.brows,
      mouth: p.mouth,
      sw: wind > 0.9 ? 2 : wind > 0.35 ? 1 : 0,
    },
    h = (f.sw ?? 0) * 0.8,
    /** gövde noktası: kalçada 0, omuzda 1 oranında yaslanmayı izler */
    dx = cx - 38.5,
    dy = cy - 31,
    B = (x: number, y: number): Pt => [x + (dx * (84 - y)) / 53, y + (y < 80 ? dy : 0)];
  headBack(pad, cx, cy, f);
  // önce uzaktaki bacak, sonra öndeki
  inkLeg(pad, b.hip[1], b.knee[1], b.ankle[1], true);
  inkBoot(pad, b.ankle[1]);
  inkLeg(pad, b.hip[0], b.knee[0], b.ankle[0], false);
  inkBoot(pad, b.ankle[0]);
  // boyun, tişört: bel ince
  pad.shape(poly(B(35.6, 28), B(41.4, 28), B(41.6, 39), B(38.6, 41.6), B(35.4, 39)), P.skinSh, [
    [P.skin, poly(B(35, 33), B(36.8, 33), B(37.6, 41), B(35, 41))],
  ]);
  pad.shape(
    poly(
      B(34.4, 35.4),
      B(36, 37.2),
      B(38.5, 37.9),
      B(41, 37.2),
      B(42.6, 35.4),
      B(47, 42),
      B(46.4, 62),
      B(46.6, 83),
      B(30.6, 83),
      B(31, 62),
      B(30.4, 42),
    ),
    P.tee,
    [
      [
        P.teeSh,
        any(
          poly(B(43, 36), B(48, 36), B(48, 84), B(43.4, 84)),
          poly(B(36, 74), B(42, 77), B(42, 78), B(36, 75)),
          poly(B(34, 35), B(38.5, 38.8), B(43, 35), B(43, 37.4), B(38.5, 40.4), B(34, 37.4)),
        ),
      ],
    ],
  );
  // açık gömlek: omuzdan düşer, belde daralır, eteği uyluğa dökülür
  const gl = poly(
      B(34.6, 37.8),
      B(28.6, 39.4),
      B(21.8, 43),
      B(24.6, 52),
      B(28.4, 64),
      B(26.4, 74),
      [23.6, 85],
      [32.4 + h, 87],
      B(33.6, 74),
      B(33.4, 56),
    ),
    gr = poly(
      B(42.4, 37.8),
      B(48.4, 39.4),
      B(55.2, 43),
      B(53.6, 52),
      B(51.4, 64),
      B(52, 74),
      [54 + h, 82.6],
      [45.6 + h, 84.6],
      B(44.4, 74),
      B(44, 56),
    ),
    line: Mask = (x) => (((x - 38.5) % 3) + 3) % 3 < 1;
  pad.shape(gl, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(B(20, 47), B(26, 50), B(28, 64), B(27, 76), B(20, 76))],
  ]);
  pad.shape(gr, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(B(51, 44), B(57, 44), B(57, 90), B(49.6, 86), B(49, 64))],
  ]);
  // yaka
  pad.shape(poly(B(35, 37), B(31.6, 38.4), B(31.8, 45), B(37, 42)), P.shirt, [
    [P.stripe, poly(B(32, 38), B(35, 38), B(33, 42))],
  ]);
  pad.shape(poly(B(42, 37), B(45.4, 38.4), B(45.2, 45), B(40, 42)), P.shirt, [
    [P.shirtSh, poly(B(44, 38), B(46, 38), B(46, 46), B(43, 44))],
  ]);
  // çapraz kayış
  const st = limb([...B(47, 41), 1.2], [...B(38, 58), 1.2], [...B(26.4, 78), 1.2]);
  pad.shape(st, P.strap, [[P.strapSh, lee(st, 0.9, 0.9)]]);
  // serbest kol
  if (p.hand === 'knee') {
    const [w, e] = [b.wrist[1], b.elbow[1]];
    const hd = limb([w[0], w[1], 2.2], [w[0] + 4.4, w[1] + 2.4, 2.1], [w[0] + 7, w[1] + 7.4, 1.4]);
    pad.shape(hd, P.skin, [
      [
        P.skinSh,
        any(
          lee(hd, 1.2, 0.8),
          poly([w[0] + 4, w[1] + 3], [w[0] + 5, w[1] + 3], [w[0] + 6, w[1] + 8], [w[0] + 5, w[1] + 8]),
        ),
      ],
      [P.nail, (_, v) => v > w[1] + 8],
    ]);
    inkArm(pad, sr, e, w, true);
  }
  headFront(pad, cx, cy, f);
  if (p.hand !== 'knee') {
    const [w, e] = [b.wrist[1], b.elbow[1]];
    if (p.hand === 'visor') {
      const hd = limb([w[0], w[1], 2.2], [w[0] - 6, w[1] - 3, 2], [w[0] - 14, w[1] - 3.4, 1.2]);
      pad.shape(hd, P.skin, [
        [P.skinSh, lee(hd, 0, 1.2)],
        [P.nail, (u) => u < w[0] - 13.6],
      ]);
    } else {
      const hd = any(
        oval(w[0] - 0.6, w[1] - 3, 2.6, 3),
        ...[-0.75, -0.3, 0.12, 0.55].map((a) =>
          limb(
            [w[0] - 0.6, w[1] - 4, 1],
            [w[0] - 0.6 + Math.sin(a) * 9.4, w[1] - 3.4 - Math.cos(a) * 9.4, 0.8],
          ),
        ),
        limb([w[0] - 1, w[1] - 1.6, 1], [w[0] - 6, w[1] - 4, 0.9]),
      );
      pad.shape(hd, P.skin, [[P.skinSh, lee(hd, 1, 0.6)]]);
    }
    inkArm(pad, sr, e, w, true);
  }
  inkArm(pad, sl, b.elbow[0], b.wrist[0], false);
  inkLatte(pad, b.cup, p.latte === 'sip' ? [cx - 0.5, cy - 1.6] : undefined);
  return pad.frame(1, [1, 1]);
}

// ---------------------------------------------------------------- ayakta ve koşu
export type ParkPlan = 'rise' | 'far' | 'near' | 'mid' | 'close';
/** plan ölçekleri ve kare sayısı: aynı iskelet her boyda kendi pikselinde yeniden çizilir, büyütme yok */
export const PARK_PLANS: Record<ParkPlan, { k: number; n: number }> = {
  rise: { k: 1, n: 2 },
  far: { k: 1, n: 4 },
  near: { k: 1.33, n: 4 },
  mid: { k: 1.79, n: 4 },
  close: { k: 3.85, n: 4 },
};
/** yakın plan kare kare yaklaşır: bu oranlar, sonuncular tam boy */
export const CLOSE_IN = [0.74, 0.88, 1, 1];
export interface ParkFrame {
  c: InkFrame;
  /** ayak tabanının (yakın planda yüzün) tuvaldeki yeri */
  ox: number;
  oy: number;
}

type LegKind = 'plant' | 'drive' | 'back' | 'reach' | 'bend';
/** koşarken baş öne eğik: çene biraz alçak */
const RUN_CHIN = 127.8;
/** Önden bot: kürk yaka, yuvarlak burun; `(x, y)` bilek. */
function bootFront(pad: ParkPad, x: number, y: number, z: number, dark: boolean) {
  const q = (...p: Pt[]): Pt[] => p.map(([u, v]) => [x + u * z, y + v * z]),
    b = curve(...q([-3.8, -5], [3.8, -5], [4, 1], [4.8, 4.6], [4.4, 7.6], [-4.4, 7.6], [-4.8, 4.6], [-4, 1]));
  pad.shape(b, dark ? P.bootSh : P.boot, [
    [P.bootSh, lee(b, 2 * z, 0.4)],
    ['#c98a55', dark ? () => false : poly(...q([-2.8, -1], [-1.2, -1], [-1.2, 4], [-2.8, 4]))],
    [INK, (_, v) => v > y + 6.6 * z],
  ]);
  const f = limb([x - 3 * z, y - 6 * z, 2.5 * z], [x + 3 * z, y - 6 * z, 2.5 * z]);
  pad.shape(f, P.fur, [
    [
      P.furSh,
      any(lee(f, 2 * z, 0.8), (u, v) => v > y - 5.4 * z && Math.floor((u - x) / (1.5 * z)) % 2 === 0),
    ],
  ]);
}
/** Önden bacak; kalça ve ayak birimi: taban 0, yukarı eksi. İki bacak aynı boy, yalnız öne/arkaya kısalır. */
function runLeg(pad: ParkPad, s: -1 | 1, kind: LegKind, hip: Pt, air: number) {
  const x = s * 5.6,
    jeans = (m: Mask, dark = false): [string, Mask][] => [
      [P.jeansSh, lee(m, 2.4, 0.4)],
      [P.jeansHi, dark ? () => false : both(lee(m, -1.6), (_, v) => Math.abs(((v * 0.2) % 2) + 1) < 0.9)],
    ];
  if (kind === 'back') {
    // arkada kalan bacak: baldır geriye katlanır, taban görünür
    const kn: Pt = [x * 1.02, -43 + air],
      an: Pt = [x * 1.5, -33 + air];
    bootFront(pad, an[0], an[1] + 4, 0.86, true);
    const sh = limb([...kn, 4.4], [...an, 3.2]);
    pad.shape(sh, P.jeansSh);
    const th = limb([...hip, 6], [...kn, 4.6]);
    pad.shape(th, P.jeansSh, [[P.jeans, both(lee(th, -3), (u) => u < x)]]);
    return;
  }
  if (kind === 'drive') {
    // öne gelen diz: uyluk kameraya kısalır, baldır altından sarkar
    const kn: Pt = [x * 1.2, -57 + air],
      an: Pt = [x * 1.02, -33 + air];
    bootFront(pad, an[0], an[1] + 5, 1.02, false);
    const sh = limb([...kn, 4.4], [an[0], an[1], 3.4]);
    pad.shape(sh, P.jeansSh, [[P.jeans, (u, v) => u < kn[0] - 1.4 && v > kn[1] + 8]]);
    const th = limb([...hip, 6], [...kn, 5.8]);
    pad.shape(th, P.jeans, [
      [P.jeansSh, any(lee(th, 2.2, 0), lee(th, 0, 2.4))],
      [P.jeansHi, oval(kn[0] - 1.6, kn[1] - 1.6, 1.8, 1.1)],
    ]);
    return;
  }
  const reach = kind === 'reach',
    kn: Pt = kind === 'bend' ? [x + s * 2 + 2, -41] : reach ? [x * 1.4, -44 + air] : [x, -42],
    an: Pt = reach ? [x * 1.3, -13] : [x * 0.96, -7.6],
    m = limb([...hip, 6], [...kn, 4.5], [an[0], an[1] - 8, 3.2]);
  bootFront(pad, an[0], an[1], reach ? 1.08 : 1, false);
  pad.shape(m, P.jeans, jeans(m));
  // diz kıvrımı
  pad.spot(limb([kn[0] - 2.4, kn[1] + 2, 0.5], [kn[0] + 2, kn[1] + 3, 0.5]), P.jeansSh, [P.jeans]);
  const [ax, ay] = an,
    z = reach ? 1.08 : 1,
    f = limb([ax - 3 * z, ay - 6 * z, 2.5 * z], [ax + 3 * z, ay - 6 * z, 2.5 * z]);
  pad.shape(f, P.fur, [
    [P.furSh, any(lee(f, 2, 0.8), (u, v) => v > ay - 5.4 * z && Math.floor((u - ax) / 1.5) % 2 === 0)],
  ]);
}

/**
 * Ayakta / kameraya koşan Pınar; birim oturuşla aynı (baş 22, omuz 1,7 baş, boy ≈ 6,9 baş). `i` kare; `rise` kalkış.
 * `bust`: yakın plan, yalnız göğüs üstü, latte kameraya daha yakın.
 */
function body(pad: ParkPad, i: number, rise: boolean, wind: number, bust: boolean) {
  const run = !rise,
    odd = i & 1,
    air = run && !bust && odd ? -4 : 0,
    low = rise && i === 0 ? 12 : 0,
    // koşarken öne ve sola yaslanır; kalkarken baş dizlerin önünde
    U = (x: number, y: number): Pt => [
      x + (run ? (y + 74) * -0.03 : low ? 5 * Math.min(1, (y + 74) / -40) : 0),
      y + air + low,
    ],
    [cx, cy] = U(0, run ? -RUN_CHIN : -129.6),
    f: FaceOpt = {
      eyes: rise && !i ? 'half' : 'fierce',
      look: 0,
      brows: -1,
      mouth: 'tight',
      sw: wind > 0.9 ? 2 : 1,
      flow: run ? 1 : 0,
      phase: i,
    };
  headBack(pad, cx, cy, f);
  const fl = run ? 6 + odd * 3 : 1.5;
  // rüzgârda arkaya uçan gömlek eteği
  if (run)
    pad.shape(poly(U(6, -100), U(14, -100), U(17 + fl, -70), U(12 + fl, -66), U(4, -72)), P.shirtSh, [
      [P.stripe, (u, v) => (((u - v * 0.18) % 3) + 3) % 3 < 0.8],
    ]);
  if (!bust) {
    const seq: [LegKind, LegKind] = rise
        ? i
          ? ['plant', 'plant']
          : ['bend', 'bend']
        : (
            [
              ['plant', 'drive'],
              ['back', 'reach'],
              ['drive', 'plant'],
              ['reach', 'back'],
            ] as [LegKind, LegKind][]
          )[i],
      front: -1 | 1 = seq[0] === 'drive' || seq[0] === 'reach' ? -1 : 1;
    // önde olan bacak sonra çizilir
    for (const s of [-front, front] as (-1 | 1)[]) runLeg(pad, s, seq[s < 0 ? 0 : 1], U(s * 5, -75), air);
  }
  // boyun, tişört, açık gömlek
  pad.shape(poly(U(-3, -133), U(3, -133), U(3.2, -121), U(0, -119), U(-3.2, -121)), P.skinSh, [
    [P.skin, poly(U(-4, -127), U(-1.6, -127), U(-1, -118), U(-4, -118))],
  ]);
  pad.shape(
    poly(
      U(-4.2, -125.4),
      U(-2.4, -123.4),
      U(0, -122.6),
      U(2.4, -123.4),
      U(4.2, -125.4),
      U(8.4, -118),
      U(7, -99),
      U(7.6, -74),
      U(-7.6, -74),
      U(-7, -99),
      U(-8.4, -118),
    ),
    P.tee,
    [
      [
        P.teeSh,
        any(
          poly(U(4.4, -124), U(10, -124), U(10, -70), U(4.6, -70)),
          poly(U(-4.6, -126), U(0, -121.8), U(4.6, -126), U(4.6, -123), U(0, -120.2), U(-4.6, -123)),
          limb([...U(-3, -86), 0.4], [...U(3, -83.6), 0.4]),
        ),
      ],
    ],
  );
  const line: Mask = (u, v) => (((u - cx + (v - cy) * 0.03) % 3) + 3) % 3 < 1,
    gl = poly(
      U(-4, -122.8),
      U(-9.6, -121.4),
      U(-16.4, -117.6),
      U(-14, -108),
      U(-11, -97),
      U(-13 + fl * 0.3, -70),
      U(-3.6 + fl * 0.5, -69),
      U(-5, -88),
      U(-5, -104),
    ),
    gr = poly(
      U(4, -122.8),
      U(9.6, -121.4),
      U(16.4, -117.6),
      U(14, -108),
      U(11.4, -97),
      U(14 + fl, -70),
      U(6 + fl * 0.9, -69),
      U(6, -88),
      U(5.4, -104),
    );
  pad.shape(gl, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(U(-18, -113), U(-13, -110), U(-9.6, -96), U(-11, -80), U(-18, -80))],
  ]);
  pad.shape(gr, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(U(12, -118), U(18, -118), U(26, -66), U(11 + fl, -66), U(9, -96))],
  ]);
  pad.shape(poly(U(-3.6, -123.8), U(-7, -122.2), U(-6.8, -115.6), U(-1.6, -118.6)), P.shirt, [
    [P.stripe, poly(U(-6, -124), U(-3.4, -123), U(-5.6, -118))],
  ]);
  pad.shape(poly(U(3.6, -123.8), U(7, -122.2), U(6.8, -115.6), U(1.6, -118.6)), P.shirt, [
    [P.shirtSh, poly(U(5.4, -123), U(8, -123), U(8, -114), U(4.4, -117))],
  ]);
  // çapraz kayış + mini çanta (koşarken savrulur)
  const st = limb([...U(9, -119.6), 1.3], [...U(-1, -102), 1.3], [...U(-13, -81), 1.3]);
  pad.shape(st, P.strap, [
    [P.strapSh, lee(st, 0.9, 0.9)],
    ...(pad.k > 1.5
      ? ([
          [
            P.stitch,
            both(
              limb([...U(9, -119.6), 0.3], [...U(-1, -102), 0.3], [...U(-13, -81), 0.3]),
              (_, v) => Math.floor(v / 1.7) % 2 === 0,
            ),
          ],
        ] as [string, Mask][])
      : []),
  ]);
  if (!bust) {
    const [bx, by] = U(run ? -16 - odd * 2 : -13, run ? -80 - odd * 3 : -78),
      bag = poly([bx - 5.4, by], [bx + 5.4, by], [bx + 5.8, by + 9.6], [bx - 5.8, by + 9.6]);
    pad.shape(bag, P.strap, [
      [P.boot, (_, v) => v < by + 3.6],
      [P.strapSh, lee(bag, 1.6, 0.8)],
      ['#ffcf4a', poly([bx - 1, by + 2.6], [bx + 1.2, by + 2.6], [bx + 1.2, by + 5], [bx - 1, by + 5])],
    ]);
  }
  // serbest kol: koşarken pompalar, kalkarken dizden destek alır ya da alna siper
  const sr = U(14.4, -115),
    sl = U(-14.4, -115),
    fist = (x: number, y: number) => {
      const h = oval(x, y, 3, 3.4);
      pad.shape(h, P.skin, [
        [P.skinSh, any(lee(h, 1.2, 1), (u, v) => u < x + 0.6 && Math.round(v - y + 8) % 2 === 0)],
      ]);
    };
  const free = () => {
    if (run) {
      const fwd = i === 0 || i === 3,
        el = fwd ? U(23, -95) : U(21.4, -96),
        wr = fwd ? U(14.6, -103) : U(23.6, -84);
      if (!fwd) fist(...U(24, -80.4));
      inkArm(pad, sr, el, wr, true);
      if (fwd) fist(...U(12.2, -105.6));
    } else if (!i) {
      const w: Pt = [16, -62];
      fist(w[0] - 0.4, w[1] + 2.6);
      inkArm(pad, sr, [22, -80], w, true);
    } else {
      const w = U(17, -139);
      const hd = limb([w[0], w[1], 2.2], [w[0] - 6, w[1] - 3, 2], [w[0] - 14, w[1] - 3.4, 1.2]);
      pad.shape(hd, P.skin, [[P.skinSh, lee(hd, 0, 1.2)]]);
      inkArm(pad, sr, U(26, -122), w, true);
    }
  };
  if (!(rise && i)) free();
  headFront(pad, cx, cy, f);
  if (rise && i) free();
  // latte kolu: bardak önde, kapaktan damlalar rüzgâra kaçar
  const bob = run ? [0, -2, 1, -2][i] * (bust ? 0.4 : 1) : 0,
    z = bust ? 1.25 : 1,
    cup: Pt = bust ? [cx - 14.6, cy + 20.4 + bob] : U(run ? -9 : -4, -98 + bob);
  inkArm(
    pad,
    sl,
    bust ? [cx - 24, cy + 37] : U(run ? -22 : -20.6, -97),
    [cup[0] - 7.4 * z, cup[1] + 2.6 * z],
    false,
  );
  inkLatte(pad, cup, undefined, z);
  // kapaktan fışkıran damlalar: pipetin soluna, yukarı doğru yay
  if (run)
    [
      [-6.4, -11.4, 1],
      [-10.6, -13.4, 0.8],
      [-8, -17.4, 0.62],
      [-14, -10.6, 0.6],
      [4.6, -11, 0.7],
    ].forEach(([u, v, r], q) => {
      const a = ((i + q) % 4) * 0.7,
        x = cup[0] + (u - a) * (bust ? 1 : 0.9),
        y = cup[1] + (v * z) / 1.1 - a * 0.8;
      pad.shape(
        limb([x, y, r], [x + 0.7, y - 1.4 * r, r * 0.4]),
        q & 1 ? P.latte : P.coffee,
        [],
        bust ? 1 : 0,
      );
    });
  return [cx, cy] as Pt;
}

/** Plan + kare → tuval. `q`: yakın planın ekrana göre ölçeği (telefon 1). */
export function parkFrame(plan: ParkPlan, i: number, wind: number, q = 1): ParkFrame {
  if (plan === 'close') return parkClose(i, q);
  const { k } = PARK_PLANS[plan],
    ox = Math.round(42 * k),
    oy = Math.round(166 * k),
    pad = new ParkPad(Math.ceil(92 * k), Math.ceil(171 * k), k, [ox, oy]);
  body(pad, i, plan === 'rise', wind, false);
  return { c: pad.frame(1, [1, 1]), ox, oy };
}
/**
 * Yakın plan: kapaktaki kızın piksel hâli, savrulan saç, öne uzanan latte. `i` 0–1 yaklaşırken (küçük), 2–3 son kare
 * (saç dalgası değişir). `ox, oy`: yüzün ortası.
 */
export function parkClose(i: number, q: number): ParkFrame {
  const k = PARK_PLANS.close.k * q * CLOSE_IN[i],
    // gövde ekranın altına kadar iner: küçük karede daha uzun
    low = [62, 52, 46, 46][i],
    w = Math.ceil(74 * k),
    ox = Math.round(33 * k),
    oy = Math.round(21 * k),
    // yüzün ortası: çeneden 9,4 birim yukarı; koşu yaslanması başı 1,7 birim sola alır
    pad = new ParkPad(w, Math.ceil((21 + low) * k), k, [ox - 1.61 * k, oy + (RUN_CHIN + 9.4) * k], 2);
  body(pad, i, false, 1, true);
  return { c: pad.frame(1, [2, 2]), ox, oy };
}
