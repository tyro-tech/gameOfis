/**
 * Açılış parkındaki Pınar (Cenk 2026-12-22, "park sahnesini tekrardan çizelim"): bankta oturan (88×128), ayakta ve
 * kameraya koşan kareler. Baş ve yüz tek yerde (`park-face.ts`), gövde paleti `art/pinar-art.ts`. Oran: ince gövde,
 * uzun bacak, küçük topuz. Oturuş hafif 3/4: bacak bacak üstüne, latte elinde, serbest kol sırtlığın üstünde.
 * Koşu anime gibi üç plan: uzak ve orta plan aynı iskeletten her boyda yeniden çizilir, yakın plan ayrı kare; piksel
 * büyütme yok. Pozlar `opening-v3.ts`'in `PinarPose`'undan; zamanlama orada. Saf (DOM yok).
 */
import { Cel, toneOf, type Node, type Pt } from './cel';
import type { PinarPose } from './opening-v3';
import { hairBack, head, type FaceOpt as CelFace } from './park-face';
import {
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
  ParkPad,
} from './park-ink';
import { INK, INK_PAL as P, type InkFrame } from './pinar-ink';
import { BAG, BOOT, F_HAND, F_SKIN, FUR, JEANS, JEANS_FAR, SHIRT, TEE, bigCup } from './pinar-art';
import { tones } from './cel';

export const SEAT_W = 88,
  SEAT_H = 128;
const SOLE = '#24130c',
  WELT = '#6e4a2c',
  NAIL = '#ff6f9f',
  COFFEE = tones('#2e150a', '#4a2412', '#74401f', '#a9683a', '#d9ae78', '#fff6e4');
/** küçük planda baş ölçeği (yüz ≈ 21 px) */
const K = 0.7;

/** Bardak 12×16: beyaz kapak, buz, kahveden kremaya katmanlar. */
const CUP = [
  '.aaaaaaaabb.',
  'aaaaaaaaaabk',
  'kbbbbbbbbbkk',
  '.w11111111k.',
  '.wii11ii11k.',
  '.wij11ij11k.',
  '.w11ii111sk.',
  '.w22ij222sk.',
  '.w22222222k.',
  '..w333333s..',
  '..w333333s..',
  '..w343434s..',
  '..w444444s..',
  '..w444444s..',
  '..w444444s..',
  '...ssssss...',
];
const CUP_KEY: Record<string, string> = {
  a: '#ffffff',
  b: '#d5dcea',
  k: '#8d98b4',
  w: '#e8f6fd',
  s: '#a9cfe4',
  i: '#dff3fc',
  j: '#8fb6d0',
  '1': '#4a2412',
  '2': '#74401f',
  '3': '#b97b46',
  '4': '#f1dcb8',
};
const ring = (i: number) => (Math.floor(i / 3) % 2 ? ['#ff8db5', '#c43574'] : ['#3fc47c', '#1c7a4a']);
/** Bardak + pipet + soldan saran el; `(x, y)` bardağın ortası. `mouth`: pipet ağza uzanır. */
function latte(c: Cel, x: number, y: number, mouth?: Pt) {
  x = Math.round(x);
  y = Math.round(y);
  const top = y - 8;
  if (mouth) {
    const n = Math.max(1, Math.round(top - mouth[1]));
    for (let i = 0; i <= n; i++) {
      const [a, b] = ring(i),
        X = Math.round(x + 1 + ((mouth[0] - x - 1) * i) / n);
      c.px(a, X, top - i).px(b, X + 1, top - i);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const [a, b] = ring(i);
      c.px(a, x + 1, top - 1 - i).px(b, x + 2, top - 1 - i);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = ring(i + 6);
      c.px(a, x + 2 - i, top - 8).px(b, x + 2 - i, top - 7);
    }
  }
  c.stamp(x - 6, top, CUP, CUP_KEY);
  c.ball(F_SKIN, x - 6, y + 3.4, 2.2, 3);
  [0, 1, 1, 0].forEach((d, i) => {
    const Y = y + i * 2;
    c.box('#fbd0a3', x - 6, Y, 6 + d, 1)
      .box('#d58d64', x - 6, Y + 1, 6 + d, 1)
      .box(NAIL, x - 1 + d, Y, 2, 1);
  });
}

/** Kol: omuz → dirsek → bilek; çizgiler kol boyunca. */
function sleeve(c: Cel, s: Pt, el: Pt, w: Pt, r: number, ramp = SHIRT) {
  const id = c.limb(ramp, [
    [...s, r],
    [...el, r * 0.88],
    [...w, r * 0.72],
  ]);
  const off = (a: Pt, b: Pt, q: number): Pt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * r * q, ((b[0] - a[0]) / l) * r * q];
  };
  for (const q of r > 7 ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.45, 0.35]) {
    const o1 = off(s, el, q),
      o2 = off(el, w, q);
    c.crease(id, -1, [
      [s[0] + o1[0], s[1] + o1[1]],
      [el[0] + o1[0], el[1] + o1[1]],
    ]).crease(id, -1, [
      [el[0] + o2[0], el[1] + o2[1]],
      [w[0] + o2[0], w[1] + o2[1]],
    ]);
  }
  return id;
}
/** el: avuç + parmaklar; `tips` uçlarında oje */
function hand(c: Cel, palm: Pt, tips: Pt[], k = 1) {
  c.ball(F_SKIN, ...palm, 2.3 * k, 2.3 * k);
  for (const t of tips)
    c.limb(
      F_HAND,
      [
        [palm[0], palm[1], 1.4 * k],
        [...t, 1 * k],
      ],
      { edge: 'shade' },
    );
  for (const [x, y] of tips) c.px(NAIL, x - 0.5, y - 0.5);
}
function fur(c: Cel, a: Pt, b: Pt, r: number) {
  const id = c.limb(FUR, [
      [...a, r],
      [...b, r],
    ]),
    n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      y = a[1] + ((b[1] - a[1]) * i) / n;
    c.crease(id, -1, [
      [x, y - r * 0.3],
      [x + 0.6, y + r * 0.8],
    ]);
  }
}
/** Bot: `ank` bilek, `toe` burun ucu; taban çizgisi `sole` yönünde. 3/4 yandan. */
function boot(c: Cel, ank: Pt, heel: Pt, toe: Pt, k = 1, ramp = BOOT) {
  const id = c.limb(ramp, [
    [ank[0], ank[1], 3.7 * k],
    [heel[0], heel[1], 3.6 * k],
    [toe[0], toe[1], 2.7 * k],
  ]);
  const dx = toe[0] - heel[0],
    dy = toe[1] - heel[1],
    l = Math.hypot(dx, dy) || 1,
    nx = -dy / l,
    ny = dx / l,
    q = 3.3 * k;
  c.line(WELT, [
    [heel[0] + nx * (q - 1) - dx * 0.2, heel[1] + ny * (q - 1) - dy * 0.2],
    [toe[0] + nx * (q - 1.4), toe[1] + ny * (q - 1.4)],
  ]).line(SOLE, [
    [heel[0] + nx * q - dx * 0.25, heel[1] + ny * q - dy * 0.25],
    [toe[0] + nx * (q - 0.5) + dx * 0.1, toe[1] + ny * (q - 0.5) + dy * 0.1],
  ]);
  c.crease(id, -1, [
    [ank[0] - 1.5, ank[1] + 6 * k],
    [ank[0] + 3, ank[1] + 6 * k],
  ]).crease(id, 1, [
    [ank[0] - 2.4 * k, ank[1] + 2],
    [heel[0] - 2 * k, heel[1] - 1],
  ]);
  fur(c, [ank[0] - 3.2 * k, ank[1] - 1.6 * k], [ank[0] + 3.2 * k, ank[1] - 1.6 * k], 2.1 * k);
}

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
/** Bardak 10×14, pipet; ince el soldan sarar: dört parmak bardağın üçte birini geçmez. */
function inkLatte(pad: ParkPad, [x, y]: Pt, mouth?: Pt) {
  const top = y - 6.6;
  const straw: Joint[] = mouth
    ? [
        [x + 1, top, 0.75],
        [mouth[0], mouth[1], 0.75],
      ]
    : [
        [x + 1.4, top, 0.75],
        [x + 0.4, top - 5.4, 0.75],
        [x - 3, top - 7, 0.75],
      ];
  pad.shape(limb(...straw), P.green, [
    [P.pink, (u, v) => Math.floor((v - top + (u - x) * 0.4) / 1.6) % 2 === 0],
  ]);
  const cup = poly([x - 4.4, top + 1], [x + 4.6, top + 1], [x + 3.6, y + 7], [x - 3.4, y + 7]);
  pad.shape(cup, P.coffee, [
    [P.latte, (_, v) => v > y + 0.6],
    [P.cream, (_, v) => v > y + 3.6],
    [
      P.ice,
      any(
        poly([x - 1.4, y - 4], [x + 0.8, y - 4], [x + 0.8, y - 1.8], [x - 1.4, y - 1.8]),
        poly([x + 1.6, y - 2.6], [x + 3.4, y - 2.6], [x + 3.4, y - 0.4], [x + 1.6, y - 0.4]),
      ),
    ],
    [P.rim, lee(cup, 1)],
  ]);
  pad.shape(poly([x - 5.4, top - 1], [x + 5.4, top - 1], [x + 5.4, top + 1.4], [x - 5.4, top + 1.4]), P.tee, [
    [P.teeSh, (u, v) => v > top + 0.4 || u > x + 4],
  ]);
  // el: avuç bardağın solunda, parmak uçları önde
  const h = curve(
    [x - 7.4, y - 1.4],
    [x - 4.6, y - 1.8],
    [x - 2.4, y - 1.4],
    [x - 1.8, y + 2],
    [x - 2.4, y + 5.4],
    [x - 5, y + 5.8],
    [x - 7.6, y + 4],
  );
  pad.shape(h, P.skin, [
    [
      P.skinSh,
      any(
        (u, v) => u > x - 5.4 && (Math.round((v - y) * 1) + 8) % 2 === 0,
        (_, v) => v > y + 4.6,
      ),
    ],
    [P.nail, (u, v) => u > x - 3 && Math.round(v - y + 8) % 2 === 1 && v < y + 5],
  ]);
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
/** plan ölçekleri ve kare sayısı: her boy kendi pikselinde çizilir */
export const PARK_PLANS: Record<ParkPlan, { k: number; n: number }> = {
  rise: { k: 1, n: 2 },
  far: { k: 1, n: 4 },
  near: { k: 1.3, n: 4 },
  mid: { k: 1.72, n: 4 },
  close: { k: 2.7, n: 4 },
};
export interface ParkFrame {
  c: Cel;
  /** ayak tabanının (yakın planda yüzün) tuvaldeki yeri */
  ox: number;
  oy: number;
}

type LegKind = 'plant' | 'drive' | 'back' | 'reach' | 'stand' | 'bend';
/** Kameraya koşan / ayakta tam boy. Birim: ayak tabanı 0, yukarı eksi; `k` birim başına piksel. */
function fullBody(k: number, i: number, rise: boolean, wind: number): ParkFrame {
  const w = Math.ceil(100 * k),
    h = Math.ceil(164 * k),
    ox = Math.round(42 * k),
    oy = Math.round(160 * k),
    c = new Cel(w, h),
    run = !rise,
    // geçiş karelerinde gövde havada
    air = run && i & 1 ? -4 : 0,
    low = rise && i === 0 ? 13 : 0,
    P = (x: number, y: number): Pt => [ox + x * k, oy + y * k],
    U = (x: number, y: number): Pt =>
      P(x + (run ? (y + 74) * -0.03 : low ? 5 * Math.min(1, (y + 74) / -40) : 0), y + air + low),
    N = (q: Pt, r: number): Node => [q[0], q[1], r * k];
  const f: CelFace = {
      eyes: run ? 'fierce' : i ? 'fierce' : 'half',
      look: 0,
      brows: -1,
      mouth: 'tight',
      flow: run ? 1 : 0,
      phase: i,
      sw: wind > 0.9 ? 2 : 1,
    },
    HK = K * k * (run ? 1.05 : 1),
    [hx, hy] = U(run ? -1 : 0, run ? -129 : -131);
  hairBack(c, hx, hy, HK, f);
  const leg = (s: -1 | 1, kind: LegKind) => {
    const x = s * 6.4,
      hip = U(s * 5.4, -72),
      far = kind === 'back',
      J = far ? JEANS_FAR : JEANS;
    if (kind === 'plant' || kind === 'stand' || kind === 'reach' || kind === 'bend') {
      const kn =
          kind === 'bend'
            ? P(x + s * 3 + 3, -42)
            : P(kind === 'reach' ? x * 1.5 : x * 1.02, -42 + (kind === 'reach' ? air - 3 : 0)),
        an = P(kind === 'reach' ? x * 1.45 : x * 0.96, kind === 'reach' ? -17 : -14),
        id = c.limb(J, [N(hip, 5.6), N(kn, 4.3), N(an, 3)]);
      c.crease(id, -1, [
        [kn[0] - 3 * k, kn[1] + 2 * k],
        [kn[0] + 2 * k, kn[1] + 3 * k],
      ]).crease(id, 1, [
        [hip[0] - 2.6 * k, hip[1] + 6 * k],
        [kn[0] - 2 * k, kn[1] - 5 * k],
      ]);
      const [ax, ay] = an,
        up = kind === 'reach' ? 1.18 : 1,
        b = c.poly(
          BOOT,
          (
            [
              [-4, 0],
              [4, 0],
              [4.2, 7],
              [5.4, 10.4],
              [5.2, 14],
              [-5.2, 14],
              [-5.4, 10.4],
              [-4.2, 7],
            ] as Pt[]
          ).map(([a, q]) => [ax + a * k * up, ay + q * k * up] as Pt),
          (X, Y) => (Y > ay + 12 * k * up ? 2 : X < ax - 1.6 * k ? 4 : X > ax + 2.8 * k ? 2 : 3),
          undefined,
          k > 1.2,
        );
      c.crease(b, -1, [
        [ax - 3 * k, ay + 6 * k],
        [ax + 2 * k, ay + 6 * k],
      ]).crease(b, -1, [
        [ax - 4 * k, ay + 9.6 * k],
        [ax + 4 * k, ay + 9.6 * k],
      ]);
      for (let q = 0; q < Math.max(1, Math.round(1.6 * k)); q++)
        c.line(SOLE, [
          [ax - 5 * k * up, ay + 14 * k * up - q],
          [ax + 5 * k * up, ay + 14 * k * up - q],
        ]);
      fur(c, [ax - 3.6 * k, ay - 0.6 * k], [ax + 3.6 * k, ay - 0.6 * k], 2.3 * k);
      return;
    }
    if (kind === 'back') {
      // arkada kalan bacak: baldır geriye katlanır, bot dizin arkasında
      const kn = P(x * 1.05, -43 + air),
        an = P(x * 1.5, -30 + air);
      boot(c, an, [an[0] + s * 1.5 * k, an[1] + 5 * k], [an[0] + s * 2.4 * k, an[1] + 11 * k], k * 0.92);
      c.limb(J, [N(hip, 5.4), N(kn, 4.4), N(an, 3.2)]);
      return;
    }
    // öne gelen diz: kameraya doğru, uyluk kısalır; baldır altından sarkar
    const kn = P(x * 1.25, -57 + air),
      an = P(x * 1.0, -34 + air);
    boot(c, an, [an[0] - s * 0.4 * k, an[1] + 6 * k], [an[0] + s * 0.6 * k, an[1] + 12.6 * k], k * 1.02);
    const id = c.limb(J, [N(kn, 4.8), N(an, 3.2)]);
    c.crease(id, -1, [
      [kn[0] - 2 * k, kn[1] + 8 * k],
      [kn[0] + 2 * k, kn[1] + 9 * k],
    ]);
    const th = c.limb(J, [N(hip, 5.8), N(kn, 6.2)], { cast: [0, Math.round(2 * k)] });
    c.crease(th, -1, [
      [kn[0] - 3 * k, kn[1] + 3.4 * k],
      [kn[0] + 3 * k, kn[1] + 3.4 * k],
    ]);
  };
  // leğen
  c.poly(JEANS, [U(-9.4, -80), U(9.4, -80), U(10, -68), U(0, -65), U(-10, -68)], (X) =>
    X > ox + 4 * k ? 2 : 3,
  );
  const seq: [LegKind, LegKind] = rise
    ? i
      ? ['stand', 'stand']
      : ['bend', 'bend']
    : (
        [
          ['plant', 'drive'],
          ['back', 'reach'],
          ['drive', 'plant'],
          ['reach', 'back'],
        ] as [LegKind, LegKind][]
      )[i];
  // önde olan bacak sonra çizilir
  const order: (-1 | 1)[] = seq[0] === 'drive' || seq[0] === 'reach' ? [1, -1] : [-1, 1];
  for (const s of order) leg(s, seq[s < 0 ? 0 : 1]);

  // gövde: tişört + açık gömlek, etekler rüzgârda sağa uçar
  const fl = run ? 7 + (i & 1) * 3 : sw(wind),
    B = -66;
  const shirtBack = c.poly(
    SHIRT,
    [U(9, -108), U(13, -90), U(14 + fl, B + 4), U(4, B + 2), U(5, -90)],
    () => 2,
  );
  c.crease(shirtBack, -1, [U(11, -96), U(13 + fl * 0.6, B + 4)]);
  c.poly(TEE, [U(-5, -114), U(5, -114), U(7, -100), U(6.8, -75), U(-6.8, -75), U(-7, -100)], (X, Y) =>
    X > U(5, 0)[0] ? 2 : Y < U(0, -109)[1] ? 3 : 4,
  );
  c.line('#c3c7da', [U(-3, -84), U(1, -81.6), U(5, -83)]).line('#c3c7da', [U(1, -96), U(5, -98)]);
  const body = (X: number, Y: number) => toneOf((X - ox + 1) / (20 * k), (Y - U(0, -96)[1]) / (44 * k)),
    L = c.poly(
      SHIRT,
      [
        U(-3, -115),
        U(-10, -112.6),
        U(-14, -108),
        U(-14.6, -96),
        U(-12.6, -84),
        U(-13 + fl * 0.35, B),
        U(-3 + fl * 0.5, B - 1),
        U(-5, -84),
        U(-4.4, -100),
      ],
      body,
      { cast: [Math.round(k), Math.round(k)] },
    ),
    R = c.poly(
      SHIRT,
      [
        U(3, -115),
        U(10, -112.6),
        U(14, -108),
        U(14.4, -96),
        U(12.6, -84),
        U(15 + fl, B + 1),
        U(6 + fl * 0.9, B),
        U(5.4, -84),
        U(4.4, -100),
      ],
      body,
    );
  for (const x of k > 1.2 ? [-12.6, -10.4, -8.2, -6] : [-12, -9, -6])
    c.crease(L, -1, [U(x + 1.4, -112), U(x, -90), U(x + fl * 0.4, B)]);
  for (const x of k > 1.2 ? [6, 8.2, 10.4, 12.6] : [6.4, 9.4, 12.4])
    c.crease(R, -1, [U(x - 1.4, -112), U(x - 0.6, -90), U(x + 1 + fl * 0.9, B)]);
  // çapraz kayış + mini çanta
  {
    const id = c.limb(BAG, [N(U(9, -112), 1.3), N(U(-1, -96), 1.3), N(U(-12, -80), 1.3)]),
      bx = run ? -17 - (i & 1) * 2 : -14,
      by = run ? -79 - (i & 1) * 3 : -78;
    c.crease(id, 1, [U(8, -111), U(-2, -96), U(-12, -81)]);
    c.poly(BAG, [U(bx - 5, by), U(bx + 6, by), U(bx + 6.6, by + 10), U(bx - 5.4, by + 10)], (X, Y) =>
      Y < U(0, by + 2)[1] ? 4 : X > U(bx + 3, 0)[0] ? 2 : 3,
    );
    const [gx, gy] = U(bx, by + 3.6);
    c.box('#f2c14e', Math.round(gx) - 1, Math.round(gy), 3, 3).px(
      '#fff0b0',
      Math.round(gx) - 1,
      Math.round(gy),
    );
  }
  // serbest kol (sağda): koşarken pompalar; ayakta alna siper
  const arm = 3.9 * k;
  if (run) {
    const fwd = i === 0 || i === 3,
      el = fwd ? U(20, -95) : U(21, -99),
      wr = fwd ? U(12.4, -105) : U(24, -86);
    sleeve(c, U(12, -109), el, wr, arm);
    hand(
      c,
      fwd ? U(10.6, -108) : U(24.6, -82.6),
      fwd ? [U(8, -110), U(8, -107.4), U(9, -105)] : [U(22.6, -80.6), U(24.6, -79.6)],
      k * 1.05,
    );
  } else if (i === 0) {
    sleeve(c, U(12, -109), P(20, -76), P(15, -62), arm);
    hand(c, P(14.4, -59), [P(12, -57), P(15, -56)], k);
  }
  // boyun, yaka
  const nk = c.poly(
    F_SKIN,
    [U(-3.4, -121), U(3.4, -121), U(3.8, -114), U(0, -110.6), U(-3.8, -114)],
    () => 3,
    { edge: 'none' },
  );
  c.crease(nk, -1, [U(-4, -119), U(4, -119)]).crease(nk, -1, [U(-4, -118), U(4, -118)]);
  c.poly(SHIRT, [U(-3.6, -116), U(-8, -113.4), U(-7.4, -106), U(-1.4, -110.6)], () => 4, { cast: [1, 1] });
  c.poly(SHIRT, [U(3.6, -116), U(8, -113.4), U(7.4, -106), U(1.4, -110.6)], () => 3, { cast: [0, 1] });
  // latte kolu: bardak göğüste önde, kapaktan damlalar rüzgâra kaçar
  const bob = run ? [0, -2, 1, -2][i] : 0,
    cup = U(run ? -10 : -5, -95 + bob);
  sleeve(c, U(-12, -109), U(run ? -21 : -19, -95), U(run ? -17 : -13, -91 + bob), arm);
  head(c, hx, hy, HK, f);
  if (k < 1.2) latte(c, cup[0], cup[1]);
  else {
    bigCup(c, { at: cup, k: 0.52 * k, a: -0.12 + (i & 1) * 0.16 });
    grip(c, cup, 0.52 * k);
  }
  if (run)
    for (let q = 0; q < 5; q++) {
      const a = (q * 0.37 + i * 0.25) % 1,
        [X, Y] = U(-8 + a * 22 + q, -108 + bob - Math.sin(a * 3) * 9 + q * 1.5);
      if (X < hx - 10 * HK || q > 2) c.ball(COFFEE, X, Y, (1.5 - a) * k * 0.9, (1.5 - a) * k * 0.9);
    }
  if (rise && i) {
    sleeve(c, U(12, -109), U(23, -118), U(17, -134), arm);
    c.limb(F_SKIN, [N(U(16.4, -136.6), 2.2), N(U(12, -139.6), 2.1)]);
    const id = c.limb(F_HAND, [N(U(12.4, -140), 1.9), N(U(5, -140.6), 1.5), N(U(0, -140.2), 1)]);
    c.crease(id, -1, [U(10, -139), U(2, -139)]);
    const [nx, ny] = U(-1, -140.4);
    c.px(NAIL, nx, ny).px(NAIL, nx + 1, ny);
  }
  return { c, ox, oy };
}
const sw = (wind: number) => (wind > 0.9 ? 3 : wind > 0.35 ? 1.5 : 0);
/** bardağı soldan saran el */
function grip(c: Cel, [x, y]: Pt, k: number) {
  c.ball(F_SKIN, x - 10 * k, y + 4 * k, 4 * k, 6 * k);
  for (const [v, tip] of [
    [-1.6, -0.6],
    [2, 1],
    [5.6, 0.6],
    [9, -1.4],
  ]) {
    c.limb(F_HAND, [
      [x - 10 * k, y + v * k, 2.1 * k],
      [x + tip * k, y + v * k, 1.8 * k],
    ]);
    c.box(
      NAIL,
      Math.round(x + (tip - 0.6) * k),
      Math.round(y + (v - 0.8) * k),
      Math.max(2, Math.round(2.2 * k)),
      Math.max(1, Math.round(1.5 * k)),
    );
  }
}

/**
 * Yakın plan: yüz, savrulan saç, öne uzanan latte ve kapağından fışkıran damlalar. `q`: ekrana göre ölçek (telefon 1);
 * `i` 0–1 yaklaşırken (küçük), 2–3 son kare (saç dalgası değişir). Tuvalin `ox, oy` noktası yüzün ortası.
 */
export function parkClose(i: number, q: number): ParkFrame {
  const HK = PARK_PLANS.close.k * q * (i === 0 ? 0.76 : i === 1 ? 0.9 : 1),
    // gövde ekranın altına kadar iner: küçük karede daha uzun
    B = [96, 80, 66, 66][i],
    w = Math.ceil(98 * HK),
    h = Math.ceil((B + 32) * HK),
    ox = Math.round(42 * HK),
    oy = Math.round(32 * HK),
    c = new Cel(w, h),
    H = (u: number, v: number): Pt => [ox + u * HK, oy + v * HK],
    f: CelFace = { eyes: 'fierce', look: 0, brows: -1, mouth: 'tight', flow: 1, phase: i * 1.1 };
  hairBack(c, ox, oy, HK, f);
  // omuzlar: sol omuz öne gelir
  const body = (X: number, Y: number) =>
    toneOf((X - ox + 4 * HK) / (42 * HK), (Y - oy - 34 * HK) / (52 * HK) - 0.1);
  c.poly(TEE, [H(-10, 22), H(9, 22), H(12, 40), H(13, B + 4), H(-14, B + 4), H(-12, 40)], (X, Y) =>
    X > ox + 7 * HK ? 2 : Y < oy + 27 * HK ? 2 : 4,
  );
  c.line('#c3c7da', [H(-4, 46), H(2, 50), H(9, 48)]).line('#c3c7da', [H(1, 36), H(8, 33)]);
  const L = c.poly(
      SHIRT,
      [H(-7, 20), H(-19, 24), H(-28, 31), H(-31, 44), H(-30, B + 4), H(-9, B + 4), H(-9, 50), H(-7.4, 34)],
      body,
      { cast: [2, 2] },
      false,
    ),
    fl = [0, 2, 4, 1][i],
    R = c.poly(
      SHIRT,
      [H(7, 20), H(17, 23), H(24, 29), H(27, 42), H(30 + fl, B + 4), H(12 + fl, B + 4), H(10, 50), H(8, 34)],
      body,
    );
  for (const x of [-28, -25, -22, -19, -16, -13]) c.crease(L, -1, [H(x + 6, 20), H(x + 1, 40), H(x, B + 4)]);
  for (const x of [12, 15, 18, 21, 24, 27]) c.crease(R, -1, [H(x - 5, 20), H(x - 1.5, 40), H(x + fl, B + 4)]);
  // kayış
  const st = c.limb(
    BAG,
    [
      [...H(12.6, 28), 2 * HK],
      [...H(0, 42), 2 * HK],
      [...H(-16, 62), 2 * HK],
      [...H(-42, 94), 2 * HK],
    ],
    { cast: [1, 3] },
  );
  c.crease(st, 1, [H(11.6, 27.4), H(-1.4, 41.4), H(-17, 61)]);
  for (let k = 0; k < 14; k++) c.px('#e2a86c', ...H(10 - k * 2.6, 31 + k * 3.1));
  // boyun, yaka
  const nk = c.poly(F_SKIN, [H(-6, 14), H(6, 14), H(6.8, 24), H(0, 30), H(-6.8, 24)], () => 3, {
    edge: 'none',
  });
  for (let v = 14; v < 23; v += 0.3) c.crease(nk, v < 21 ? -1 : 0, [H(-8, v), H(8, v)]);
  c.poly(SHIRT, [H(-6.6, 18.6), H(-14, 23), H(-13, 36), H(-2, 29)], (X) => (X < ox - 9 * HK ? 4 : 3), {
    cast: [2, 2],
  });
  c.poly(SHIRT, [H(6.6, 18.6), H(14, 23), H(13, 36), H(2, 29)], () => 3, { cast: [0, 2] });
  head(c, ox, oy, HK, f);
  // latte öne uzanır: dirsek dışarıda, bardak kameraya yakın
  const cup = H(-20, 41 + [2, 0, 0, 1.4][i]),
    a = [-0.1, -0.22, -0.34, -0.28][i],
    ck = 0.74 * HK;
  sleeve(c, H(-25, 33), H(-37, 56), H(-29, 52), 7 * HK);
  // damlalar: kapaktan yay çizer, uçta incelir; saçla aynı yöne kaçar
  const drops: [number, number, number][] = [
    [-15, 25, 2],
    [-19, 21.4, 1.5],
    [-24, 24, 1.7],
    [-29, 20, 1.2],
    [-25, 15.6, 1],
    [-33, 27, 1.3],
    [-20.6, 14, 1],
    [-36, 18, 1],
    [-30.5, 12, 0.9],
    [-34, 33, 1.1],
    [-12.4, 19, 1.1],
  ];
  bigCup(c, { at: cup, k: ck, a });
  drops.forEach(([u, v, r], k) => {
    const ph = ((i * 0.33 + k * 0.21) % 1) * 5,
      [X, Y] = H(u - ph * 0.5, v - ph);
    c.limb(COFFEE, [
      [X, Y, r * HK * 0.74],
      [X + r * HK * 0.5, Y + r * HK * 1.1, r * HK * 0.34],
    ]);
  });
  grip(c, cup, ck);
  return { c, ox, oy };
}

/** Plan + kare → çizim. `q`: yakın planın ekrana göre ölçeği. */
export const parkFrame = (plan: ParkPlan, i: number, wind: number, q = 1): ParkFrame =>
  plan === 'close' ? parkClose(i, q) : fullBody(PARK_PLANS[plan].k, i, plan === 'rise', wind);
