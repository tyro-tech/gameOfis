/**
 * Açılış parkındaki Pınar (Cenk 2026-12-22): bankta oturan (88×128), ayakta ve kameraya koşan kareler, mürekkep dilinde
 * (kapaktaki kızın piksel çevirisi; `pinar-ink.ts` `inkSit()`'ten başladı). Önce iskelet ölçülür, sonra giydirilir:
 * baş 22 px, omuz 1,5, çene–kasık 2,3, baldır 1,4 baş; iki kol ve iki bacak eşit. Baş ve yüz tek yerde (`park-ink.ts`).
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
    [34.6, 73],
    [18.8, 70.2],
  ],
  mid: [
    [35.4, 65],
    [18.4, 68.6],
  ],
  // yudumda kapak çenenin hemen altında: kısa pipet, boyun gölgesi pipete karışmaz
  sip: [
    [37.4, 47.4],
    [18.8, 63],
  ],
  chest: [
    [37.8, 65],
    [18.8, 69.2],
  ],
};
export function seatBones(p: PinarPose): SeatBones {
  const scare = p.hand === 'head',
    lean = scare ? -5 : p.hand === 'visor' ? 1 : 0,
    // gövde kalçadan yaslanır: yukarı çıktıkça kayma büyür
    T = (x: number, y: number, d = p.head): Pt => [
      x + (lean * Math.max(0, 84 - y)) / 47,
      y + (y < 80 ? d : 0),
    ],
    [cup, el] = CUP_AT[p.latte],
    c = T(...cup),
    open = p.legs === 'open';
  return {
    chin: T(38.5, 37),
    neck: T(38.5, 43),
    shoulder: [T(25.4, 52), T(51.6, 52)],
    elbow: [T(...el), scare ? T(65, 57) : p.hand === 'visor' ? T(65.4, 47) : T(57, 70.4)],
    wrist: [[c[0] - 7, c[1] + 4.4], scare ? T(58.6, 38) : p.hand === 'visor' ? T(53.6, 27.4) : [64, 79]],
    cup: c,
    hip: [
      [34.4, 84.4],
      [42.8, 84],
    ],
    // dizler bitişik, baldırlar aynı yöne hafif yatık; `open`: kalkmadan önce ayaklar dizin altına çekilir
    knee: open
      ? [
          [54, 89.6],
          [62, 87.6],
        ]
      : [
          [55.4, 88.6],
          [63, 86.8],
        ],
    ankle: open
      ? [
          [47.8, 119.6],
          [61.6, 117.6],
        ]
      : [
          [51.6, 119.6],
          [66.6, 117.8],
        ],
  };
}

/** Kürk yakalı kısa bot, 3/4 sağa; `(x, y)` bilek. İki ayak aynı kalıptan: aynı boy, aynı perspektif. */
function inkBoot(pad: ParkPad, [x, y]: Pt) {
  const b = curve(
    [x - 3.2, y - 5],
    [x + 3.2, y - 5],
    [x + 3.4, y - 0.6],
    [x + 6.6, y + 0.8],
    [x + 9, y + 3.2],
    [x + 9, y + 6.4],
    [x - 3.4, y + 6.4],
    [x - 3.6, y + 1],
  );
  pad.shape(b, P.boot, [
    [P.bootSh, any(lee(b, 1.6, 0.6), (u, v) => u < x + 3.4 && u > x + 1.6 && v < y + 2)],
    ['#c98a55', poly([x - 2.2, y - 1], [x - 0.8, y - 1], [x - 0.8, y + 4], [x - 2.2, y + 4])],
    [INK, (_, v) => v > y + 5.4],
  ]);
  const f = limb([x - 2.5, y - 5.8, 2.2], [x + 2.5, y - 5.8, 2.2]);
  pad.shape(f, P.fur, [
    [P.furSh, any(lee(f, 1.8, 0.8), (u, v) => v > y - 5.2 && Math.floor((u - x) / 1.5) % 2 === 0)],
  ]);
}
/** Pantolon bacağı: iki ton, baldırda tek parlama. */
function inkLeg(pad: ParkPad, h: Pt, k: Pt, a: Pt, far: boolean) {
  const shin = limb(
      [k[0], k[1], 4],
      [(k[0] + a[0]) / 2 - 0.4, (k[1] + a[1]) / 2 - 2, 3.6],
      [a[0], a[1] - 5, 2.5],
    ),
    thigh = limb([h[0], h[1], 5.8], [k[0] - 1, k[1] + 0.2, 4.1]);
  pad.shape(
    shin,
    far ? P.jeansSh : P.jeans,
    far
      ? [[P.jeans, (u, v) => !lee(shin, 4.4)(u, v) && v > k[1] + 8]]
      : [[P.jeansSh, any(lee(shin, 2.4), (_, v) => v < k[1] + 7)]],
  );
  pad.shape(thigh, P.jeans, [
    [P.jeansSh, lee(thigh, 0.6, far ? 4 : 3)],
    [P.jeansHi, both(limb([h[0] + 10, h[1] - 2.2, 0.7], [k[0] - 3, k[1] - 2.4, 0.7]), () => !far)],
  ]);
  // diz: uyluk baldırın üstüne kapanır, arada mürekkep yok
  pad.spot(
    both(limb([k[0], k[1] + 2, 3.2], [k[0] + (a[0] - k[0]) * 0.2, k[1] + 7, 3]), (_, v) => v > k[1]),
    far ? P.jeansSh : P.jeans,
    [INK],
  );
}
/** Kol: omuz → dirsek → bilek; iki kol aynı kalınlıkta. */
function inkArm(pad: ParkPad, s: Pt, e: Pt, w: Pt, rim: boolean) {
  const arm = limb([...s, 3.3], [...e, 2.8], [...w, 2.1]),
    stripe = (d: number) => limb([s[0] + d, s[1], 0.45], [e[0] + d, e[1], 0.45], [w[0], w[1] + d, 0.45]);
  pad.shape(arm, P.shirt, [
    [P.stripe, any(stripe(-1.5), stripe(1.1))],
    [P.shirtSh, lee(arm, 1.2, 1)],
    // büyük planda beyaz manşet
    ...(pad.k > 1.5
      ? ([
          [
            P.stripe,
            both(arm, (u, v) => {
              const d = (u - w[0]) * (e[0] - w[0]) + (v - w[1]) * (e[1] - w[1]);
              return Math.hypot(u - w[0], v - w[1]) < 4 && d < 1.4 * Math.hypot(e[0] - w[0], e[1] - w[1]);
            }),
          ],
        ] as [string, Mask][])
      : []),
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
  // ince el (kapaktaki): dört parmağın toplamı bardak boyunun %42'sini geçmez, uçlara doğru incelir
  if (pad.k < 1.5) {
    const m = p(
        [-6.4, -0.4],
        [-5.4, -1.2],
        [-1.8, -1.2],
        [-1.4, 1],
        [-1.8, 3.4],
        [-3.4, 4.6],
        [-6, 4.2],
        [-6.8, 2],
      ),
      row = (v: number) => ((Math.floor(v - y + 1.2 + 1e-6) % 2) + 2) % 2 === 1;
    pad.shape(m, P.skin, [
      [P.skinSh, (u, v) => u > x - 5 && row(v)],
      [P.nail, (u, v) => u > x - 2.6 && !row(v) && v < y + 3],
    ]);
    return;
  }
  // büyük planda onaylı büyük figürün eli (`pinar-ink-figure.ts` ölçüsü): dört parmak bardak boyunun ~%35'i, araları
  // 1 px, uçta incelir; ince bilek manşetin önünde görünür
  const fine = Math.min(1, pad.lw),
    step = Math.max(1.32 * z, 3 / pad.k),
    r = step / 2 - fine / pad.k / 2 + 0.06,
    wrist = limb([x - 4.4 * z, y + 1.8 * z, 2.3 * z], [x - 7.4 * z, y + 6.4 * z, 1.55 * z]);
  pad.shape(wrist, P.skin, [[P.skinSh, lee(wrist, 0.9 * z, 0.7 * z)]]);
  const fingers = [-1.3, -0.6, -1, -2].map((t, q) => {
    const v = y - 0.9 * z + q * step,
      tip = x + t * z;
    return {
      tip,
      v,
      m: limb([x - 5.6 * z, v - 0.1 * z, r], [x - 3 * z, v - 0.12 * z, r], [tip, v + 0.12 * z, r * 0.76]),
    };
  });
  pad.shape(any(...fingers.map((f) => f.m)), P.skin);
  for (const { tip, v, m } of fingers) {
    pad.shape(m, P.skin, [[P.skinSh, (_, q) => q > v + r * 0.34]], fine);
    pad.spot(both(oval(tip, v, 0.62 * z, r * 0.6), m), P.nail, [P.skin, P.skinSh]);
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
    dy = cy - 37,
    B = (x: number, y: number): Pt => [x + (dx * (84 - y)) / 47, y + (y < 80 ? dy : 0)];
  headBack(pad, cx, cy, f);
  // önce uzaktaki bacak, sonra öndeki
  inkLeg(pad, b.hip[1], b.knee[1], b.ankle[1], true);
  inkBoot(pad, b.ankle[1]);
  inkLeg(pad, b.hip[0], b.knee[0], b.ankle[0], false);
  inkBoot(pad, b.ankle[0]);
  // ince boyun, tişört: bel içeri girer, kalça belden geniş
  pad.shape(poly(B(36.2, 34), B(40.8, 34), B(41, 44), B(38.6, 46.6), B(36, 44)), P.skinSh, [
    [P.skin, poly(B(35.6, 39), B(37.6, 39), B(38, 46), B(35.6, 46))],
  ]);
  pad.shape(
    poly(
      B(34.8, 41.8),
      B(36.4, 43.4),
      B(38.5, 44),
      B(40.6, 43.4),
      B(42.2, 41.8),
      B(46, 48),
      B(45.8, 57),
      B(43.8, 67),
      B(46.4, 83),
      B(30.6, 83),
      B(33.2, 67),
      B(31.2, 57),
      B(31, 48),
    ),
    P.tee,
    [
      [
        P.teeSh,
        any(
          poly(B(43.4, 42), B(48, 42), B(48, 84), B(43.4, 84), B(41.6, 67)),
          poly(B(35, 77), B(41, 79.4), B(41, 80.4), B(35, 78)),
          poly(B(34.4, 41.4), B(38.5, 44.9), B(42.6, 41.4), B(42.6, 43.6), B(38.5, 46.4), B(34.4, 43.6)),
        ),
      ],
    ],
  );
  // açık gömlek: yumuşak, düşük omuz; belde daralır, eteği kalçada biter
  const gl = poly(
      B(35, 43.8),
      B(30.8, 46.4),
      B(25.6, 50.4),
      B(26.2, 56),
      B(29.8, 67),
      B(28, 76),
      [26.4, 83.6],
      [32.8 + h, 85.4],
      B(34.6, 76),
      B(35.4, 67),
      B(33.8, 57),
    ),
    gr = poly(
      B(42, 43.8),
      B(46.2, 46.4),
      B(51.4, 50.4),
      B(50.8, 56),
      B(47.4, 67),
      B(49.4, 76),
      [51.4 + h, 82],
      [45 + h, 83.8],
      B(43, 76),
      B(41.8, 67),
      B(43.2, 57),
    ),
    line: Mask = (x) => (((x - 38.5) % 3) + 3) % 3 < 1;
  pad.shape(gl, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(B(22, 52), B(26.6, 54), B(31.2, 67), B(28.6, 80), B(22, 80))],
  ]);
  pad.shape(gr, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(B(49.4, 49), B(55, 49), B(55, 88), B(48, 86), B(45.6, 67), B(48.4, 56))],
  ]);
  // yaka
  pad.shape(poly(B(35.4, 43), B(32.4, 44.4), B(32.6, 50), B(37, 47.4)), P.shirt, [
    [P.stripe, poly(B(32.6, 44), B(35.4, 44), B(33.6, 48))],
  ]);
  pad.shape(poly(B(41.6, 43), B(44.6, 44.4), B(44.4, 50), B(40, 47.4)), P.shirt, [
    [P.shirtSh, poly(B(43.4, 44), B(45.4, 44), B(45.4, 51), B(42.6, 49.4))],
  ]);
  // çapraz kayış
  const st = limb([...B(45.6, 47.6), 1], [...B(38.4, 63), 1], [...B(29.4, 79), 1]);
  pad.shape(st, P.strap, [[P.strapSh, lee(st, 0.8, 0.8)]]);
  // serbest kol
  if (p.hand === 'knee') {
    const [w, e] = [b.wrist[1], b.elbow[1]];
    const hd = limb([w[0], w[1], 1.6], [w[0] + 3.4, w[1] + 1.8, 1.8], [w[0] + 6, w[1] + 5.6, 1]);
    pad.shape(hd, P.skin, [
      [
        P.skinSh,
        any(
          lee(hd, 0.9, 0.8),
          poly(
            [w[0] + 3.4, w[1] + 2.4],
            [w[0] + 4.4, w[1] + 2.4],
            [w[0] + 5.6, w[1] + 7],
            [w[0] + 4.6, w[1] + 7],
          ),
        ),
      ],
      [P.nail, (_, v) => v > w[1] + 5.8],
    ]);
    inkArm(pad, sr, e, w, true);
  }
  headFront(pad, cx, cy, f);
  if (p.hand !== 'knee') {
    const [w, e] = [b.wrist[1], b.elbow[1]];
    if (p.hand === 'visor') {
      const hd = limb([w[0], w[1], 1.6], [w[0] - 5, w[1] - 2.4, 1.6], [w[0] - 12, w[1] - 2.6, 0.9]);
      pad.shape(hd, P.skin, [
        [P.skinSh, lee(hd, 0, 1)],
        [P.nail, (u) => u < w[0] - 11.6],
      ]);
    } else {
      const hd = any(
        oval(w[0] - 0.6, w[1] - 2.4, 2, 2.4),
        ...[-0.7, -0.28, 0.12, 0.52].map((a) =>
          limb(
            [w[0] - 0.6, w[1] - 3.2, 0.8],
            [w[0] - 0.6 + Math.sin(a) * 8, w[1] - 2.8 - Math.cos(a) * 8, 0.55],
          ),
        ),
        limb([w[0] - 1, w[1] - 1.4, 0.8], [w[0] - 5, w[1] - 3.4, 0.6]),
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
const RUN_CHIN = 122.4;
/** koşan figürün topuz tepesi (ayak tabanından yukarı, birim) */
export const RUN_TOP = RUN_CHIN + 30;
/** Önden bot: kürk yaka, yuvarlak burun; `(x, y)` bilek. */
function bootFront(pad: ParkPad, x: number, y: number, z: number, dark: boolean) {
  const q = (...p: Pt[]): Pt[] => p.map(([u, v]) => [x + u * z, y + v * z]),
    b = curve(
      ...q([-3.3, -5], [3.3, -5], [3.5, 1], [4.3, 4.6], [3.9, 7.6], [-3.9, 7.6], [-4.3, 4.6], [-3.5, 1]),
    );
  pad.shape(b, dark ? P.bootSh : P.boot, [
    [P.bootSh, lee(b, 2 * z, 0.4)],
    ['#c98a55', dark ? () => false : poly(...q([-2.8, -1], [-1.2, -1], [-1.2, 4], [-2.8, 4]))],
    [INK, (_, v) => v > y + 6.6 * z],
  ]);
  const f = limb([x - 2.6 * z, y - 6 * z, 2.2 * z], [x + 2.6 * z, y - 6 * z, 2.2 * z]);
  pad.shape(f, P.fur, [
    [
      P.furSh,
      any(lee(f, 2 * z, 0.8), (u, v) => v > y - 5.4 * z && Math.floor((u - x) / (1.5 * z)) % 2 === 0),
    ],
  ]);
}
/** Önden bacak; kalça ve ayak birimi: taban 0, yukarı eksi. İki bacak aynı boy, yalnız öne/arkaya kısalır. */
function runLeg(pad: ParkPad, s: -1 | 1, kind: LegKind, hip: Pt, air: number) {
  const x = s * 5,
    jeans = (m: Mask, dark = false): [string, Mask][] => [
      [P.jeansSh, lee(m, 2.4, 0.4)],
      [P.jeansHi, dark ? () => false : both(lee(m, -1.6), (_, v) => Math.abs(((v * 0.2) % 2) + 1) < 0.9)],
    ];
  if (kind === 'back') {
    // arkada kalan bacak: baldır geriye katlanır, taban görünür
    const kn: Pt = [x * 1.02, -43 + air],
      an: Pt = [x * 1.5, -33 + air];
    bootFront(pad, an[0], an[1] + 4, 0.86, true);
    const sh = limb([...kn, 3.8], [...an, 2.7]);
    pad.shape(sh, P.jeansSh);
    const th = limb([...hip, 5.6], [...kn, 4]);
    pad.shape(th, P.jeansSh, [[P.jeans, both(lee(th, -3), (u) => u < x)]]);
    return;
  }
  if (kind === 'drive') {
    // öne gelen diz: uyluk kameraya kısalır, baldır altından sarkar
    const kn: Pt = [x * 1.2, -57 + air],
      an: Pt = [x * 1.02, -33 + air];
    bootFront(pad, an[0], an[1] + 5, 1.02, false);
    const sh = limb([...kn, 3.9], [an[0], an[1], 2.8]);
    pad.shape(sh, P.jeansSh, [[P.jeans, (u, v) => u < kn[0] - 1.4 && v > kn[1] + 8]]);
    const th = limb([...hip, 5.6], [...kn, 5]);
    pad.shape(th, P.jeans, [
      [P.jeansSh, any(lee(th, 2.2, 0), lee(th, 0, 2.4))],
      [P.jeansHi, oval(kn[0] - 1.6, kn[1] - 1.6, 1.8, 1.1)],
    ]);
    return;
  }
  const reach = kind === 'reach',
    kn: Pt = kind === 'bend' ? [x + s * 2 + 2, -41] : reach ? [x * 1.4, -44 + air] : [x, -42],
    an: Pt = reach ? [x * 1.3, -13] : [x * 0.96, -7.6],
    m = limb([...hip, 5.6], [...kn, 3.9], [an[0], an[1] - 8, 2.7]);
  bootFront(pad, an[0], an[1], reach ? 1.08 : 1, false);
  pad.shape(m, P.jeans, jeans(m));
  // diz kıvrımı
  pad.spot(limb([kn[0] - 2.4, kn[1] + 2, 0.5], [kn[0] + 2, kn[1] + 3, 0.5]), P.jeansSh, [P.jeans]);
  const [ax, ay] = an,
    z = reach ? 1.08 : 1,
    f = limb([ax - 2.6 * z, ay - 6 * z, 2.2 * z], [ax + 2.6 * z, ay - 6 * z, 2.2 * z]);
  pad.shape(f, P.fur, [
    [P.furSh, any(lee(f, 2, 0.8), (u, v) => v > ay - 5.4 * z && Math.floor((u - ax) / 1.5) % 2 === 0)],
  ]);
}

/**
 * Ayakta / kameraya koşan Pınar; birim oturuşla aynı (baş 22, omuz 1,4 baş, çene–kasık 2,3). `i` kare; `rise` kalkış.
 * `bust`: yakın plan, yalnız göğüs üstü, latte kameraya daha yakın.
 */
function body(pad: ParkPad, i: number, rise: boolean, wind: number, bust: boolean) {
  const run = !rise,
    odd = i & 1,
    air = run && !bust && odd ? -4 : 0,
    low = rise && i === 0 ? 12 : 0,
    // koşarken öne ve sola yaslanır; kalkarken baş dizlerin önünde
    // gövde kalçadan yukarı kısa (çene–kasık 2,3 baş): ölçüler kalça = -74 etrafında daralır
    U = (x: number, y0: number, y = y0 < -74 ? -74 + (y0 + 74) * 0.9 : y0): Pt => [
      x + (run ? (y + 74) * -0.03 : low ? 5 * Math.min(1, (y + 74) / -40) : 0),
      y + air + low,
    ],
    [cx, cy] = U(0, run ? -127.8 : -129.6),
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
    pad.shape(poly(U(5, -100), U(10.6, -100), U(14 + fl, -72), U(10 + fl, -68), U(4, -74)), P.shirtSh, [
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
    for (const s of [-front, front] as (-1 | 1)[]) runLeg(pad, s, seq[s < 0 ? 0 : 1], U(s * 4.6, -75), air);
  }
  // boyun, tişört, açık gömlek
  pad.shape(poly(U(-2.4, -133), U(2.4, -133), U(2.6, -121), U(0, -118.4), U(-2.6, -121)), P.skinSh, [
    [P.skin, poly(U(-4, -127), U(-1, -127), U(-0.6, -117), U(-4, -117))],
  ]);
  pad.shape(
    poly(
      U(-4.2, -125.4),
      U(-2.4, -123.4),
      U(0, -122.6),
      U(2.4, -123.4),
      U(4.2, -125.4),
      U(7.4, -118),
      U(7, -108),
      U(5.4, -96),
      U(7.4, -75),
      U(-7.4, -75),
      U(-5.4, -96),
      U(-7, -108),
      U(-7.4, -118),
    ),
    P.tee,
    [
      [
        P.teeSh,
        any(
          poly(U(4.6, -124), U(10, -124), U(10, -70), U(4.6, -70), U(3, -96)),
          poly(U(-4.6, -126), U(0, -121.8), U(4.6, -126), U(4.6, -123), U(0, -120.2), U(-4.6, -123)),
          limb([...U(-3, -86), 0.4], [...U(3, -83.6), 0.4]),
        ),
      ],
    ],
  );
  const line: Mask = (u, v) => (((u - cx + (v - cy) * 0.03) % 3) + 3) % 3 < 1,
    gl = poly(
      U(-4, -122.8),
      U(-8, -119.8),
      U(-13.4, -116.4),
      U(-12.2, -108),
      U(-8.8, -96),
      U(-10.8 + fl * 0.2, -84),
      U(-12 + fl * 0.3, -73),
      U(-4.4 + fl * 0.5, -72),
      U(-4, -86),
      U(-3.4, -96),
      U(-5, -108),
    ),
    gr = poly(
      U(4, -122.8),
      U(8, -119.8),
      U(13.4, -116.4),
      U(12.2, -108),
      U(8.8, -96),
      U(10.8 + fl * 0.4, -84),
      U(12 + fl, -73),
      U(5 + fl * 0.9, -72),
      U(4.6 + fl * 0.3, -86),
      U(3.6, -96),
      U(5, -108),
    );
  pad.shape(gl, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(U(-16, -112), U(-11.6, -109), U(-7.4, -96), U(-9.6, -80), U(-16, -78))],
  ]);
  pad.shape(gr, P.shirt, [
    [P.stripe, line],
    [P.shirtSh, poly(U(10.4, -117), U(16, -117), U(24, -66), U(9 + fl, -66), U(7, -96), U(9.6, -108))],
  ]);
  pad.shape(poly(U(-3.2, -124), U(-6.2, -122.2), U(-6, -115.8), U(-1.4, -118.8)), P.shirt, [
    [P.stripe, poly(U(-6, -124), U(-3.4, -123), U(-5.6, -118))],
  ]);
  pad.shape(poly(U(3.2, -124), U(6.2, -122.2), U(6, -115.8), U(1.4, -118.8)), P.shirt, [
    [P.shirtSh, poly(U(5.4, -123), U(8, -123), U(8, -114), U(4.4, -117))],
  ]);
  // çapraz kayış + mini çanta (koşarken savrulur)
  const st = limb([...U(7.6, -119), 1.1], [...U(-1, -102), 1.1], [...U(-10.6, -82), 1.1]);
  pad.shape(st, P.strap, [
    [P.strapSh, lee(st, 0.9, 0.9)],
    ...(pad.k > 1.5
      ? ([
          [
            P.stitch,
            both(
              limb([...U(7.6, -119), 0.28], [...U(-1, -102), 0.28], [...U(-10.6, -82), 0.28]),
              (_, v) => Math.floor(v / 1.7) % 2 === 0,
            ),
          ],
        ] as [string, Mask][])
      : []),
  ]);
  if (!bust) {
    const [bx, by] = U(run ? -13.6 - odd * 2 : -11.4, run ? -80 - odd * 3 : -78),
      bag = poly([bx - 4.4, by], [bx + 4.4, by], [bx + 4.8, by + 8], [bx - 4.8, by + 8]);
    pad.shape(bag, P.strap, [
      [P.boot, (_, v) => v < by + 3.6],
      [P.strapSh, lee(bag, 1.6, 0.8)],
      ['#ffcf4a', poly([bx - 1, by + 2.6], [bx + 1.2, by + 2.6], [bx + 1.2, by + 5], [bx - 1, by + 5])],
    ]);
  }
  // serbest kol: koşarken pompalar, kalkarken dizden destek alır ya da alna siper
  const sr = U(11.8, -113.8),
    sl = U(-11.8, -113.8),
    fist = (x: number, y: number) => {
      // küçük yumruk: kapaktaki elin ölçüsü
      const h = curve(
          [x - 2, y - 1.6],
          [x - 0.4, y - 2.5],
          [x + 1.7, y - 1.9],
          [x + 2.2, y + 0.6],
          [x + 0.8, y + 2.5],
          [x - 1.5, y + 2.1],
        ),
        line = Math.max(0.16, 0.5 / pad.k),
        big = pad.k > 1.5;
      pad.shape(h, P.skin, [
        [P.skinSh, any(lee(h, 0.9, 0.8), (u, v) => !big && u < x + 0.4 && Math.round(v - y + 8) % 2 === 0)],
      ]);
      if (big)
        for (const [v, u] of [
          [-1, 0.5],
          [0.15, 0.7],
          [1.25, 0.3],
        ])
          pad.spot(limb([x - 2.2, y + v, line], [x + u, y + v + 0.1, line]), pad.k > 2.4 ? INK : P.skinSh, [
            P.skin,
            P.skinSh,
          ]);
    };
  const free = () => {
    if (run) {
      const fwd = i === 0 || i === 3,
        el = fwd ? U(19.4, -94) : U(17.8, -94.6),
        wr = fwd ? U(12.8, -101) : U(20.4, -81.6);
      if (!fwd) fist(...U(20.9, -78));
      inkArm(pad, sr, el, wr, true);
      if (fwd) fist(...U(11, -103.8));
    } else if (!i) {
      const w: Pt = [15, -62];
      fist(w[0] - 0.4, w[1] + 2.4);
      inkArm(pad, sr, [20, -79], w, true);
    } else {
      const w = U(15.2, -140);
      const hd = limb([w[0], w[1], 1.6], [w[0] - 5, w[1] - 2.4, 1.6], [w[0] - 12, w[1] - 2.6, 0.9]);
      pad.shape(hd, P.skin, [[P.skinSh, lee(hd, 0, 1)]]);
      inkArm(pad, sr, U(24.6, -119), w, true);
    }
  };
  if (!(rise && i)) free();
  headFront(pad, cx, cy, f);
  if (rise && i) free();
  // latte kolu: bardak önde, kapaktan damlalar rüzgâra kaçar
  const bob = run ? [0, -2, 1, -2][i] * (bust ? 0.4 : 1) : 0,
    z = bust ? 1.25 : 1,
    cup: Pt = bust ? [cx - 14.6, cy + 20.4 + bob] : U(run ? -8.4 : -4, -98 + bob);
  inkArm(
    pad,
    sl,
    bust ? [cx - 22.6, cy + 38] : U(run ? -18.6 : -18, -94.4),
    [cup[0] - 7.6 * z, cup[1] + 6.4 * z],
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
    pad = new ParkPad(Math.ceil(92 * k), Math.ceil(171 * k), k, [ox + (k === 1 ? 0.5 : 0), oy]);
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
    // yüzün ortası: çeneden 9,4 birim yukarı; koşu yaslanması başı 1,45 birim kaydırır
    pad = new ParkPad(w, Math.ceil((21 + low) * k), k, [ox - 1.45 * k, oy + (RUN_CHIN + 9.4) * k], 2);
  body(pad, i, false, 1, true);
  return { c: pad.frame(1, [2, 2]), ox, oy };
}
