/**
 * Pınar v2 (Cenk 2026-12-22), sahneye özel çizimler: kovulma anındaki şok yüzü ve elinden kayan latte (2× çizilir),
 * sabah/akşam yatağındaki Pınar (1×). Palet, baş ve bardak `art/pinar-art.ts`'ten: tasarım orada değişir, burası izler.
 * Yalnız kod, DOM yok; `Art.pixels()` bir kez hesaplanır.
 */
import { Cel, tones, toneOf, type Pt } from './cel';
import {
  BUN,
  EYES,
  EYE_KEY,
  F_CUSH,
  F_HAND,
  F_PINK,
  F_SKIN,
  HAIR,
  HEAD,
  KEY,
  SHIRT,
  SKIN,
  TEE,
  bigCup,
  type Eyes,
} from './pinar-art';

export interface Art {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
const art = (w: number, h: number, draw: (c: Cel) => void): Art => {
  let d: Uint8ClampedArray | undefined;
  return {
    w,
    h,
    pixels: () => {
      if (!d) {
        const c = new Cel(w, h);
        draw(c);
        d = c.pixels();
      }
      return d;
    },
  };
};

// ================================================================ 1) KOVULMA ANI (2×)
/** Büyük figürün başı bu ölçekte: topuzdan omza kadar alt bölgeye sığar. */
const K = 0.86;
export const SHOCK_W = 56,
  SHOCK_H = 54;
/** baş ortası (alın çizgisi, topuz ve ter bunun etrafında) */
export const SHOCK_AT: Pt = [27, 27];
/** Şok gözü: akı büyük, bebeği nokta; kapak kalkık, kirpik dışa. [yakın 11 px, uzak 10 px] */
const SHOCK_EYES = [
  [
    'l..lllll...',
    '.llwwwwwll.',
    '.lwwwwwwwl.',
    'lWwwwwwwwwl',
    'lWwwwEEEwwl',
    'lWwwwgEiwwl',
    'lWwwwEiiwwl',
    '.lWwwwwwwl.',
    '.uWWwwwwwu.',
    '..uuWwwuu..',
    '....uuu....',
  ],
  [
    '..llllll..l',
    '.lwwwwwwll.',
    'lwwwwwwwwl.',
    'lWwwwwwwwl.',
    'lWwwEEEwwl.',
    'lWwwgEiwwl.',
    'lWwwEiiwwl.',
    '.lWwwwwwl..',
    '.uWWwwwwu..',
    '..uuWwuu...',
    '....uu.....',
  ],
];
/** çene düşmüş, çığlık: üst dişler, dil */
const SHOCK_MOUTH = [
  '..ddddddd..',
  '.dwwwwwwwd.',
  '.dwwwwwwwd.',
  'dmmmmmmmmmd',
  'dmmmmmmmmmd',
  'dmmttttmmmd',
  '.dttttttmd.',
  '.udttttddu.',
  '..uddddu...',
];
const SHOCK_MOUTH_KEY = { d: '#7a2a38', w: '#fffaf0', m: '#6a1420', t: '#d8606a', u: '#d58d64' };

export const PINAR_SHOCK = art(SHOCK_W, SHOCK_H, (c) => {
  const [hx, hy] = SHOCK_AT,
    H = (u: number, v: number): Pt => [hx + u * K, hy + v * K],
    hair = (p: Pt[], cx: number, rx: number) =>
      c.poly(HAIR, p, (x, y) => toneOf(((x - hx - cx * K) / (rx * K)) * 0.95, (y - hy) / 60 - 0.25), {
        cast: [1, 1],
      });
  // arka saç: omuzda dışa savrulur (irkilme)
  c.poly(
    HAIR,
    [
      H(-15, -8),
      H(-17, 8),
      H(-18.4, 20),
      H(-22, 30),
      H(-19, 32),
      H(16, 32),
      H(22, 30),
      H(18.4, 20),
      H(16.4, 8),
      H(15, -8),
    ],
    (x, y) => (x < hx - 11 ? toneOf((x - hx + 15) / 9, (y - hy) / 60 - 0.2) : 2),
  );
  // topuz: küçük, sarılmış; solda kaçan uç (figürdeki gibi), tepede irkilen iki tel
  c.poly(HAIR, [H(-2.6, -28.4), H(-7, -29.4), H(-10, -28), H(-6.6, -25.4), H(-3.4, -23.6)], () => 3);
  {
    const id = c.ball(HAIR, ...H(0, -25), 6.2 * K, 4.9 * K);
    c.crease(id, -1, [H(-5.2, -22.8), H(-2, -26.4), H(2.6, -26.8), H(4.6, -24.6), H(2.4, -23)]);
    c.crease(id, 1, [H(-5, -25), H(-2, -28), H(2, -28.4)]);
  }
  c.ball(HAIR, ...H(0, -3.2), 16.8 * K, 16.8 * K);
  // omuz: tişört, gömlek kanatları, yaka
  c.poly(TEE, [H(-9, 23), H(10, 23), H(11, 33), H(-10, 33)], (x) => (x > hx + 5 ? 2 : 4));
  const L = c.poly(SHIRT, [H(-6, 21.6), H(-17, 24.6), H(-25, 28), H(-29, 33), H(-7, 33), H(-5, 26)], (x) =>
      x < hx - 17 ? 4 : 3,
    ),
    R = c.poly(SHIRT, [H(8, 21.6), H(18, 24.6), H(26, 28), H(30, 33), H(9, 33), H(7, 26)], (x) =>
      x > hx + 17 ? 2 : 3,
    );
  for (const q of [-24, -19, -14, -9]) c.crease(L, -1, [H(q + 2, 20), H(q, 33)]);
  for (const q of [12, 17, 22, 27]) c.crease(R, -1, [H(q - 2, 20), H(q, 33)]);
  {
    const id = c.poly(F_SKIN, [H(-5, 15), H(7, 15), H(7.4, 24), H(1.4, 28), H(-5, 24)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 7; k++) c.crease(id, -1, [H(-7, 17 + k), H(9, 17 + k)]);
  }
  c.poly(SHIRT, [H(-6, 20.6), H(-11.4, 23.4), H(-10, 31), H(-2.4, 27)], () => 4, { cast: [1, 1] });
  c.poly(SHIRT, [H(8, 20.6), H(13.4, 23.4), H(12, 31), H(4.4, 27)], () => 3, { cast: [0, 1] });
  // yüz: çene bir tık uzun (ağız açık)
  const face = c.poly(
    F_SKIN,
    [
      H(-14.6, -6),
      H(-15, 3),
      H(-13.8, 10.4),
      H(-9.6, 17),
      H(-3, 21.4),
      H(3.8, 21.6),
      H(9.6, 17.2),
      H(13.8, 10.4),
      H(15.2, 3),
      H(14.8, -6),
      H(9, -15.4),
      H(0, -17.4),
      H(-9, -15.4),
    ],
    (x, y) => {
      const u = (x - hx) / K,
        v = (y - hy) / K;
      return u > 12.4 - Math.max(0, v - 6) * 0.6 || v > 19.4 || (v > 14 && u > 7)
        ? 2
        : ((u + 4) / 8) ** 2 + ((v + 9) / 4) ** 2 < 1 || ((u + 9) / 3.6) ** 2 + ((v - 10) / 3) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 2] },
    true,
  );
  // perçem: iki ince perde, irkilmeyle geriye kaçmış (alın açık: kararma çizgileri okunur)
  const cu = (p: Pt[], top: number) =>
    c.poly(HAIR, p, (x, y) => Math.min(top, toneOf(((x - hx) / 17) * 0.95, (y - hy + 1) / 20)), {
      cast: [0, 1],
    });
  const A = cu(
      [
        H(2, -20),
        H(-7, -19),
        H(-13.6, -13.6),
        H(-16.6, -3),
        H(-17, 10),
        H(-15.2, 17),
        H(-14.2, 9),
        H(-14, -1),
        H(-11.6, -9),
        H(-5, -14.6),
        H(2, -16.8),
      ],
      4,
    ),
    B = cu(
      [
        H(2, -20),
        H(10, -18.6),
        H(15.4, -11.4),
        H(16.8, 1),
        H(16.6, 11),
        H(15.2, 17),
        H(14.6, 9),
        H(14.6, -1),
        H(12.6, -9),
        H(7.6, -14.4),
        H(2, -16.8),
      ],
      3,
    );
  c.crease(A, 1, [H(-3, -18), H(-10, -13.6), H(-15, -5)]).crease(B, 1, [H(7, -17.4), H(13, -11)]);
  // gözler, kalkık kaş, burun, ağız, allık
  c.stamp(hx - 13, hy - 5, SHOCK_EYES[0], EYE_KEY).stamp(hx + 2, hy - 5, SHOCK_EYES[1], EYE_KEY);
  for (const [p, q, d] of [
    [[-11, -8], [-4, -10], 0],
    [[-11, -7], [-4, -9], 1],
    [[4, -10], [10, -8], 0],
    [[4, -9], [10, -7], 1],
  ] as [Pt, Pt, number][])
    c.line(d ? '#2b1c26' : '#1a121c', [
      [hx + p[0], hy + p[1]],
      [hx + q[0], hy + q[1]],
    ]);
  c.px('#ffe8c8', hx, hy + 4)
    .px('#ffe8c8', hx, hy + 5)
    .px('#d58d64', hx + 2, hy + 5)
    .px('#8c4a3a', hx - 1, hy + 7)
    .px('#b5694c', hx, hy + 7)
    .px('#8c4a3a', hx + 2, hy + 7);
  for (const bx of [hx - 12, hx + 8]) {
    for (const v of [6, 7])
      c.line(
        '#f09a86',
        [
          [bx, hy + v],
          [bx + 3, hy + v],
        ],
        face,
      );
    c.line(
      '#e06f70',
      [
        [bx, hy + 7],
        [bx + 1, hy + 6],
      ],
      face,
    );
    c.line(
      '#e06f70',
      [
        [bx + 2, hy + 7],
        [bx + 3, hy + 6],
      ],
      face,
    );
  }
  c.stamp(hx - 5, hy + 9, SHOCK_MOUTH, SHOCK_MOUTH_KEY);
  // kulaklık
  c.limb(
    F_PINK,
    (
      [
        [-16.6, 1, 1.5],
        [-17.2, -6, 1.6],
        [-13.6, -15, 1.7],
        [-6, -19.8, 1.8],
        [1.4, -20.8, 1.8],
        [9, -19, 1.7],
        [14.8, -13, 1.6],
        [17.8, -5, 1.5],
        [18, 0, 1.4],
      ] as [number, number, number][]
    ).map(([u, v, r]) => [...H(u, v), r]),
  );
  c.ball(F_CUSH, ...H(15.4, 5), 2 * K, 7 * K);
  c.ball(F_PINK, ...H(18, 5), 3.7 * K, 7.6 * K);
  c.ball(F_CUSH, ...H(-14.8, 5), 2.8 * K, 7.4 * K);
  c.ball(F_PINK, ...H(-17.8, 5), 4.2 * K, 8 * K);
  // önden inen iki ince tutam, uçları havada
  const l1 = hair(
      [H(-19, 12), H(-13.4, 13), H(-13.4, 22), H(-15.6, 30), H(-22.6, 33), H(-20, 26), H(-19.4, 20)],
      -16,
      5,
    ),
    l2 = hair([H(13.8, 12), H(18.4, 11.6), H(18.8, 20), H(20, 26), H(23, 32), H(16, 30), H(14, 21)], 16, 5);
  c.crease(l1, 1, [H(-17, 14), H(-17, 22), H(-20, 28)]).crease(l2, 1, [H(16, 14), H(16.4, 22)]);
});

// ---- latte: kol + el + bardak (2×). Tutarken tek parça; mühürle el açılır, bardak ayrı düşer.
export const LATTE_W = 40,
  LATTE_H = 68;
/** bardağın ortası (tuval pikseli); düşen bardak karesi aynı noktadan oturur */
export const LATTE_AT: Pt = [17, 27];
const CUP_K = 0.68;
const sleeve = (c: Cel) => {
  const id = c.limb(SHIRT, [
    [27, 48, 4.6],
    [28.4, 74, 5.4],
  ]);
  for (const u of [-2.6, 0, 2.6])
    c.crease(id, -1, [
      [27 + u, 44],
      [28.4 + u, 72],
    ]);
  // sıvama kenarı
  c.limb(SHIRT, [
    [23, 47, 1.7],
    [31, 46.4, 1.7],
  ]);
};
/** Bardak bu boyda: pipetin yeşil-pembe halkaları elle (2 px'lik adımlar), gerisi büyük figürün bardağı. */
const cup = (c: Cel, at: Pt, a: number, level = 1) => {
  const [ca, sa] = [Math.cos(a) * CUP_K, Math.sin(a) * CUP_K],
    T = (x: number, y: number): Pt => [at[0] + x * ca - y * sa, at[1] + x * sa + y * ca],
    st = [T(2, -15), T(4.4, -26), T(-3.4, -29.6)];
  bigCup(c, { at, k: CUP_K, a, level, straw: st });
  let run = 0;
  for (let i = 0; i < 2; i++) {
    const [p, q] = [st[i], st[i + 1]],
      n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2);
    for (let j = 0; j <= n; j++, run += 0.5) {
      const x = p[0] + ((q[0] - p[0]) * j) / n - 0.5,
        y = p[1] + ((q[1] - p[1]) * j) / n - 0.5,
        g = Math.floor(run / 2) % 2 === 1,
        [u, v] = i ? [0, 1] : [1, 0];
      if (!i && j < 2) continue;
      c.px(g ? '#37c07a' : '#ff6fa6', x, y).px(g ? '#7be0a6' : '#ffb7d3', x - u * 0.6, y - v * 0.6);
    }
  }
};
/** Dört parmak: ikişer piksellik boğumlar, aralarda tek koyu çizgi, uçta oje. */
const grip = (c: Cel, x: number, y: number) => {
  c.limb(F_SKIN, [
    [x + 11, y + 6, 3],
    [x + 9.6, y + 14, 2.7],
  ]);
  [2, 0, 1, 3].forEach((d, i) => {
    const X = x + d,
      Y = y + i * 3;
    c.box('#fbd0a3', X + 2, Y, 9 - d, 1)
      .box('#efb488', X + 2, Y + 1, 10 - d, 1)
      .box('#b5694c', X + 1, Y + 2, 10 - d, 1)
      .box('#ff8db5', X, Y, 2, 2)
      .px('#ffd2e2', X, Y);
  });
};
export const PINAR_LATTE_HELD = art(LATTE_W, LATTE_H, (c) => {
  sleeve(c);
  cup(c, LATTE_AT, 0.04);
  grip(c, LATTE_AT[0] - 1, LATTE_AT[1] - 1);
});
/** El boşta: avuç yukarı, parmaklar açık (oje uçta). */
export const PINAR_LATTE_HAND = art(LATTE_W, LATTE_H, (c) => {
  c.limb(F_SKIN, [
    [25, 38, 2.8],
    [27, 47, 3],
  ]);
  sleeve(c);
  for (const [p, q, r] of [
    [
      [21.6, 34],
      [15.6, 27],
      [13.6, 22],
    ],
    [
      [24, 32.6],
      [21, 24],
      [20.4, 18],
    ],
    [
      [26.4, 32.6],
      [27, 24],
      [27.8, 18.4],
    ],
    [
      [28.6, 34.4],
      [32, 28],
      [34.2, 24],
    ],
    [
      [22, 37],
      [16.6, 36],
      [12.6, 33],
    ],
  ] as [Pt, Pt, Pt][]) {
    c.limb(F_HAND, [
      [...p, 1.7],
      [...q, 1.5],
      [...r, 1.3],
    ]);
    c.limb(
      F_PINK,
      [
        [r[0], r[1] + 0.6, 0.95],
        [r[0] + (r[0] - q[0]) * 0.2, r[1] + (r[1] - q[1]) * 0.2, 0.95],
      ],
      { edge: 'none' },
    );
  }
  const id = c.ball(F_SKIN, 25, 36.6, 4.6, 4.2, { edge: 'shade' });
  c.crease(id, -1, [
    [22.6, 37.6],
    [25, 38.6],
    [27.6, 37.4],
  ]);
});
/** Düşen bardak: elden kayar, devrilir, ağız aşağı döner. */
export const PINAR_LATTE_FALL = [0.04, 0.7, 1.5].map((a, i) =>
  art(48, 48, (c) => cup(c, [24, 27 - i * 2], a, i ? 0.8 : 1)),
);
export const LATTE_FALL_AT: Pt[] = [0, 1, 2].map((i) => [24, 27 - i * 2]);

// ================================================================ 2) YATAK (1×, sahne 160×90)
/** Sahadaki Pınar'ın başı (13×12) yastıkta: harita köşegenden aynalanır (tepe solda, ışık alan yanak üstte). */
const PJ = tones('#7c3456', '#b85a82', '#e086a8', '#f6aec8', '#ffd3e2', '#fff0f6');
const lay = (rows: readonly string[]) => {
  const w = Math.max(...rows.map((r) => r.length));
  return Array.from({ length: w }, (_, x) => rows.map((r) => r[x] ?? '.').join(''));
};
const stamp = (c: Cel, rows: readonly string[], x: number, y: number) => c.stamp(x, y, [...rows], KEY);
/** Çizimin sahnedeki köşesi. */
export const BED_AT: Pt = [8, 31];
const bedHead = (eyes: Eyes, phone = false) =>
  art(38, 27, (c) => {
    // yastığa dökülen saç: iki ince tutam, arada yastık görünür; topuz tepede ayrı durur
    for (const p of [
      [
        [9, 17],
        [8, 20],
        [4.6, 22],
        [2, 22.6],
        [6, 24],
        [11, 22.6],
        [13.6, 19],
      ],
      [
        [12, 18],
        [13, 21],
        [11.6, 24.6],
        [16.6, 23],
        [18.6, 18.6],
      ],
    ] as Pt[][])
      c.crease(
        c.poly(HAIR, p, (_, y) => (y < 20.5 ? 3 : 2)),
        1,
        [p[1], p[2]],
      );
    // boyun + pijama omzu (yorganın üstünde kalan)
    c.limb(SKIN, [
      [18, 14.6, 2.2],
      [21, 16, 2.2],
    ]);
    const sh = c.limb(PJ, [
      [22.4, 17.4, 3.2],
      [30, 19.6, 3],
    ]);
    for (const x of [23, 26, 29])
      c.crease(sh, -1, [
        [x, 12],
        [x - 0.6, 23],
      ]);
    stamp(c, lay(BUN), 3, 10);
    stamp(c, lay(HEAD), 7, 7);
    stamp(c, lay(EYES[eyes].map((q) => q.padEnd(8, '.'))), 10, 11);
    if (!phone) return;
    // akşam: telefon yüzüne dönük; kol yorgandan çıkar, ekran ışığı yanağa vurur
    c.limb(PJ, [
      [29, 19, 2],
      [32, 14.6, 1.8],
    ]);
    c.box('#c43574', 27, 4, 7, 9)
      .box('#ff6fa6', 28, 4, 6, 8)
      .box('#ffb7d3', 28, 4, 6, 1)
      .box('#7a2850', 31, 6, 2, 2)
      .box('#8fd4ff', 26, 5, 1, 7);
    c.ball(SKIN, 32.6, 12.4, 1.9, 1.6);
    c.px('#ff8db5', 30, 12).px('#ff8db5', 30, 11);
  });
/** Ekran ışığı: telefona yakın ten pikselleri soğuk karşılığına döner (yarı saydam kutu yok). */
const COOL: Record<number, number> = {
  0xfdd2a6: 0xe2e6f6,
  0xeeb287: 0xb9c3e4,
  0xd08a63: 0x8a92c4,
  0xf08a88: 0xc79ad0,
};
const glow = (a: Art): Art => ({
  ...a,
  pixels: () => {
    const d = new Uint8ClampedArray(a.pixels());
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % a.w,
        c = COOL[(d[i] << 16) | (d[i + 1] << 8) | d[i + 2]];
      if (!d[i + 3] || c === undefined || x < 15 || x > 21) continue;
      d[i] = c >> 16;
      d[i + 1] = (c >> 8) & 255;
      d[i + 2] = c & 255;
    }
    return d;
  },
});
export const PINAR_BED = {
  asleep: bedHead('blink'),
  awake: bedHead('half'),
  phone: glow(bedHead('half', true)),
};
/** Doğrulmuş: pembe çizgili pijama, dağılmış saç; `blink` göz kırpma karesi. */
export const SIT_AT: Pt = [9, 29];
const sit = (eyes: Eyes) =>
  art(24, 28, (c) => {
    const [x, y] = [5, 6];
    const b = c.poly(
      HAIR,
      [
        [x + 1, y + 6],
        [x - 0.4, y + 14],
        [x - 1.4, y + 20],
        [x + 1, y + 23],
        [x + 4, y + 20],
        [x + 10, y + 20],
        [x + 13, y + 22],
        [x + 13.6, y + 17],
        [x + 12, y + 6],
      ],
      (a) => (a < x + 3 ? 3 : 2),
    );
    c.crease(b, 1, [
      [x + 1.4, y + 9],
      [x + 0.6, y + 18],
    ]);
    // gövde: ince, omuz düşük; kollar yorgana iner
    const t = c.poly(
      PJ,
      [
        [x + 3.4, y + 12.6],
        [x + 9.6, y + 12.6],
        [x + 12, y + 14],
        [x + 12.4, y + 24],
        [x + 1.4, y + 24],
        [x + 1.6, y + 14],
      ],
      (a) => (a < x + 5 ? 4 : a > x + 9.4 ? 2 : 3),
    );
    for (const q of [3, 6, 9, 11])
      c.crease(t, -1, [
        [x + q, y + 12],
        [x + q, y + 24],
      ]);
    const A = c.limb(PJ, [
      [x + 2.4, y + 15, 1.9],
      [x + 1.2, y + 19, 1.8],
      [x + 3.4, y + 23, 1.7],
    ]);
    c.crease(A, 1, [
      [x + 1.4, y + 15],
      [x + 0.4, y + 19],
    ]);
    c.limb(PJ, [
      [x + 11.4, y + 15, 1.8],
      [x + 12.6, y + 19, 1.7],
      [x + 10.6, y + 23, 1.6],
    ]);
    // yaka
    c.box('#f0b88e', x + 5, y + 11, 3, 2).box('#d98f69', x + 5, y + 11, 3, 1);
    c.line('#fff0f6', [
      [x + 4, y + 13],
      [x + 6, y + 15],
    ]).line('#ffd3e2', [
      [x + 9, y + 13],
      [x + 7, y + 15],
    ]);
    stamp(c, BUN, x + 2, y - 3);
    stamp(c, HEAD, x, y);
    stamp(c, EYES[eyes], x + 4, y + 3);
    // yataktan kalkmış saç: kulak hizasında tek kalkık uç
    c.px('#2b283b', x - 1, y + 9).px('#423e61', x - 2, y + 10);
  });
export const PINAR_SIT = { open: sit('half'), blink: sit('blink') };
