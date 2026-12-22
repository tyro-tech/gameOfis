/**
 * Açılış parkındaki Pınar (Cenk 2026-12-22, v2 tasarım): bankta oturan (72×128) ve ayakta/koşan (72×158) büyük figür.
 * Yüz, topuz, kulaklık, gömlek ve bardak kahraman girişindeki figürle aynı dil ve palet (`art/pinar-art.ts`): küçük
 * topuz, hafif saç, ince gövde, uzun bacak, yeşil-pembe pipet. Pozlar, el ve latte noktaları `opening-v3.ts`'in
 * `PinarPose`'undan; sahne zamanlaması orada. Saf (DOM yok); fırtına tonunu ve dış çizgiyi `opening-v3.ts` verir.
 */
import { Cel, toneOf, type Pt } from './cel';
import type { PinarPose, PinarStandFrame } from './opening-v3';
import {
  BAG,
  BOOT,
  EYE_KEY,
  FUR,
  F_CUSH,
  F_HAND,
  F_PINK,
  F_SKIN,
  HAIR,
  JEANS,
  JEANS_FAR,
  MOUTH_KEY,
  SHIRT,
  TEE,
} from './pinar-art';

const CX = 32,
  SOLE = '#24130c',
  WELT = '#6e4a2c',
  NAIL = '#ff6f9f';
/** büyük figürün başı bu ölçekte (yüz 22 px) */
const K = 0.72;

// ---------- yüz ifadeleri (göz 7×8, kaş tek sıra)
type Look = PinarPose['look'];
/** iris 3 px; `look` bir piksel kayar. Satır 0 kapak kıvrımı. */
function eye(kind: PinarPose['eyes'], look: Look): string[] {
  const row = (white: string, iris: string, at: number) => {
      const r = [...white];
      [...iris].forEach((q, i) => (r[at + i] = q));
      return r.join('');
    },
    at = 2 + look,
    L = 'lllllll',
    rows: Record<PinarPose['eyes'], string[]> = {
      open: [
        '.ccccc.',
        '.vvvvv.',
        L,
        row('.Wwwww.', 'EEE', at),
        row('.wwwww.', 'gEI', at),
        row('.vwwwv.', 'EIi', at),
        '..uuu..',
        '.......',
      ],
      half: [
        '.ccccc.',
        '.vvvvv.',
        '.vvvvv.',
        L,
        row('.Wwwww.', 'EEI', at),
        row('.vwwwv.', 'EIi', at),
        '..uuu..',
        '.......',
      ],
      up: [
        '.ccccc.',
        L,
        row('.Wwwww.', 'gEE', at),
        row('.wwwww.', 'EEI', at),
        row('.wwwww.', 'EIi', at),
        '.vwwwv.',
        '..uuu..',
        '.......',
      ],
      wide: [
        '.lllll.',
        'lWwwwwl',
        '.Wwwww.',
        row('.wwwww.', 'EE', at),
        row('.wwwww.', 'EI', at),
        '.wwwww.',
        '..www..',
        '..uuu..',
      ],
      squint: [
        '.......',
        '.ccccc.',
        '.vvvvv.',
        L,
        row('.lwwwl.', 'EEI', at),
        '.uuuuu.',
        '..vvv..',
        '.......',
      ],
      closed: ['.......', '.ccccc.', '.vvvvv.', '.vvvvv.', 'l.....l', '.lllll.', '..uuu..', '.......'],
    };
  return rows[kind];
}
const MOUTH: Record<PinarPose['mouth'], string[]> = {
  flat: ['.....', '....d', 'dddd.', '.rp..'],
  o: ['.ddd.', '.mmm.', '.mtm.', '.ddd.'],
  tight: ['.....', '.....', 'ddddd', 'uuuuu'],
  sigh: ['.....', '.....', 'ddddd', '.dmd.'],
};

/** Baş, kulaklık, öne inen iki ince tutam; `(cx, hy)` alın ortası, `sw` saç uçlarının rüzgâr kayması. */
function head(c: Cel, hy: number, p: PinarPose, sw: number) {
  const H = (u: number, v: number): Pt => [CX + u * K, hy + v * K];
  // topuz: küçük, sarılmış, solda kaçan tek uç
  c.poly(HAIR, [H(-2.6, -28), H(-6.6, -29), H(-9.4, -27.6), H(-6, -25), H(-3, -23.4)], () => 3);
  {
    const id = c.ball(HAIR, ...H(0, -24.6), 4.6, 3.5);
    c.crease(id, -1, [H(-5, -22.4), H(-1.6, -26), H(3, -26), H(3.6, -23.4)]);
    c.crease(id, 1, [H(-4.4, -25), H(-1.4, -27.6), H(1.4, -28)]);
  }
  c.ball(HAIR, ...H(0, -3.2), 16.8 * K, 16.8 * K);
  // yüz
  const face = c.poly(
    F_SKIN,
    [
      H(-14.6, -6),
      H(-15, 3),
      H(-13.8, 10),
      H(-9.4, 15.6),
      H(-2.6, 19.2),
      H(3.6, 19.4),
      H(9.4, 15.8),
      H(13.8, 10),
      H(15.2, 3),
      H(14.8, -6),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = (x - CX) / K,
        v = (y - hy) / K;
      return u > 12 - Math.max(0, v - 6) * 0.7 || v > 17 || (v > 13 && u > 7)
        ? 2
        : ((u + 4) / 7) ** 2 + ((v + 7) / 4) ** 2 < 1 || ((u + 9) / 4) ** 2 + ((v - 9) / 3) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 2] },
    true,
  );
  // perçem: ortadan ayrık iki perde
  const cu = (q: Pt[], top: number, dx: number) =>
    c.poly(HAIR, q, (x, y) => Math.min(top, toneOf(((x - CX) / 14.4) * 0.95, (y - hy + 1) / 17)), {
      cast: [dx, 1],
    });
  const A = cu(
      [
        H(3, -19.4),
        H(-6.6, -19),
        H(-13.4, -13.8),
        H(-16.6, -3),
        H(-17, 12),
        H(-15.4, 22),
        H(-13.8, 13),
        H(-14.2, 3),
        H(-11, -5),
        H(-4.6, -11),
        H(3, -15.4),
      ],
      4,
      0,
    ),
    B = cu(
      [
        H(3, -19.4),
        H(10, -18.4),
        H(15.4, -11.4),
        H(16.8, 1),
        H(16.8, 13),
        H(15.6, 21),
        H(14.2, 13),
        H(14.4, 3),
        H(12.8, -5),
        H(8.4, -11),
        H(3, -15.4),
      ],
      3,
      0,
    );
  c.crease(A, 1, [H(-3, -18), H(-10, -13), H(-15, -4)]).crease(A, -1, [H(0, -17), H(-8, -11), H(-14, -1)]);
  c.crease(B, 1, [H(7, -17), H(13, -11)]).crease(B, -1, [H(6, -16), H(11, -10), H(15, -1)]);
  // göz, kaş, burun, ağız, allık (tam piksel)
  const Q = Math.round(hy);
  c.stamp(CX - 9, Q - 1, eye(p.eyes, p.look), EYE_KEY);
  c.stamp(CX + 3, Q - 1, eye(p.eyes, p.look), EYE_KEY);
  const lashY = Q + (p.eyes === 'wide' ? 0 : p.eyes === 'up' ? 0 : p.eyes === 'open' ? 1 : 2);
  if (p.eyes !== 'closed') c.px('#1a0f1c', CX - 10, lashY - 1, face).px('#1a0f1c', CX + 10, lashY - 1, face);
  for (const side of [-1, 1]) {
    const x = side < 0 ? CX - 8 : CX + 4,
      inn = side < 0 ? x + 5 : x,
      out = side < 0 ? x - 1 : x + 6,
      up = p.brows === 2 ? 2 : p.brows === 1 ? 1 : p.brows === 3 && side > 0 ? 2 : 0,
      y = Q - 3 - up;
    if (p.brows === -1) {
      // çatık: iç uç iner
      c.line('#1a121c', [
        [out, Q - 4],
        [side < 0 ? inn - 2 : inn + 2, Q - 3],
      ]).line('#1a121c', [
        [side < 0 ? inn - 2 : inn + 2, Q - 2],
        [inn, Q - 2],
      ]);
      continue;
    }
    c.line('#1a121c', [
      [x, y],
      [x + 5, y],
    ])
      .px('#1a121c', out, y + 1)
      .line('#4a2c30', [
        [x, y + 1],
        [x + 5, y + 1],
      ]);
  }
  c.px('#ffe8c8', CX, Q + 5)
    .px('#d58d64', CX + 2, Q + 5)
    .px('#8c4a3a', CX - 1, Q + 7)
    .px('#d58d64', CX, Q + 7)
    .px('#8c4a3a', CX + 1, Q + 7);
  for (const bx of [CX - 10, CX + 6])
    c.line(
      '#f09a86',
      [
        [bx, Q + 6],
        [bx + 3, Q + 6],
      ],
      face,
    )
      .line(
        '#f09a86',
        [
          [bx, Q + 7],
          [bx + 3, Q + 7],
        ],
        face,
      )
      .line(
        '#e06f70',
        [
          [bx, Q + 7],
          [bx + 1, Q + 6],
        ],
        face,
      )
      .line(
        '#e06f70',
        [
          [bx + 2, Q + 7],
          [bx + 3, Q + 6],
        ],
        face,
      );
  c.stamp(CX - 2, Q + 8, MOUTH[p.mouth], MOUTH_KEY);
  // kulaklık
  c.limb(
    F_PINK,
    (
      [
        [-16.6, 1, 1.25],
        [-17.2, -6, 1.3],
        [-13.6, -15, 1.4],
        [-6, -19.8, 1.45],
        [1.4, -20.8, 1.45],
        [9, -19, 1.4],
        [14.8, -13, 1.3],
        [17.8, -5, 1.25],
        [18, 0, 1.2],
      ] as [number, number, number][]
    ).map(([u, v, r]) => [...H(u, v), r]),
  );
  c.ball(F_CUSH, ...H(15.2, 5.4), 1.7, 5);
  c.ball(F_PINK, ...H(18, 5.4), 2.8, 5.4);
  c.ball(F_CUSH, ...H(-14.8, 5.4), 2.2, 5.3);
  c.ball(F_PINK, ...H(-17.6, 5.4), 3.1, 5.7);
  // öne inen iki ince tutam: uçları rüzgârda kayar
  const lock = (q: Pt[], cx: number) =>
      c.poly(HAIR, q, (x, y) => toneOf(((x - CX - cx * K) / 4) * 0.9, (y - hy) / 60 - 0.3), { cast: [1, 1] }),
    tip = ([x, y]: Pt, k: number): Pt => [x + sw * k, y],
    a = lock(
      [
        H(-18.4, 12),
        H(-13.4, 13),
        tip(H(-13.6, 26), 0.2),
        tip(H(-13.4, 36), 0.5),
        tip(H(-15.4, 46), 0.8),
        tip(H(-17.4, 54), 1),
        tip(H(-18.6, 44), 0.7),
        tip(H(-19.2, 28), 0.3),
      ],
      -16.4,
    ),
    b = lock(
      [
        H(13.8, 13),
        H(17.8, 12),
        tip(H(18.6, 26), 0.3),
        tip(H(17.8, 40), 0.7),
        tip(H(16.6, 47), 1),
        tip(H(14.8, 38), 0.6),
        tip(H(14, 25), 0.2),
      ],
      16,
    );
  c.crease(a, 1, [H(-17, 15), tip(H(-17.4, 28), 0.3), tip(H(-17, 44), 0.8)]);
  c.crease(a, -1, [H(-14.6, 17), tip(H(-14.8, 30), 0.3), tip(H(-15.4, 42), 0.7)]);
  c.crease(b, 1, [H(15.8, 16), tip(H(16.4, 30), 0.4)]);
}
/** arkaya dökülen saç: boynun iki yanında, omuzların ardında kalır */
function backHair(c: Cel, hy: number, sw: number) {
  const H = (u: number, v: number): Pt => [CX + u * K, hy + v * K];
  const id = c.poly(
    HAIR,
    [
      H(-14.6, -8),
      H(-16.8, 10),
      [CX - 13 + sw * 0.3, hy + 26],
      [CX - 12.4 + sw * 0.6, hy + 40],
      [CX + 12 + sw * 0.6, hy + 40],
      [CX + 13 + sw * 0.4, hy + 26],
      H(16.6, 10),
      H(15.4, -8),
    ],
    (x) => (x < CX - 7 ? 3 : 2),
  );
  c.crease(id, 1, [H(-15.4, 12), [CX - 12, hy + 24]]);
}

// ---------- gövde
/** Kol: omuz → dirsek → bilek, çizgili gömlek; sıvama kenarı koyu. */
function sleeve(c: Cel, s: Pt, el: Pt, w: Pt, r = 4.2) {
  const id = c.limb(SHIRT, [
    [...s, r],
    [...el, r * 0.92],
    [...w, r * 0.78],
  ]);
  const off = (a: Pt, b: Pt, q: number): Pt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * r * q, ((b[0] - a[0]) / l) * r * q];
  };
  for (const q of [-0.5, 0.2, 0.75]) {
    const o1 = off(s, el, q),
      o2 = off(el, w, q);
    c.crease(id, -1, [
      [s[0] + o1[0], s[1] + o1[1]],
      [el[0] + o1[0], el[1] + o1[1]],
      [el[0] + o2[0], el[1] + o2[1]],
      [w[0] + o2[0], w[1] + o2[1]],
    ]);
  }
  return id;
}
/** Önü açık çizgili gömlek + beyaz tişört; bel oturur. `long`: ayakta etek kalçaya iner. `strap`: çapraz kayış. */
function torso(c: Cel, long: boolean, hem: number) {
  const B = long ? 82 : 75,
    body = (x: number, y: number) => toneOf((x - CX + 1) / 19, (y - 56) / 44);
  c.poly(
    TEE,
    [
      [27, 38],
      [37, 38],
      [38.6, 58],
      [39.4, 74],
      [24.6, 74],
      [25.6, 58],
    ],
    (x, y) => (x > 36.4 ? 2 : y < 43 ? 3 : 4),
  );
  c.line('#d3d6e4', [
    [28, 66],
    [32, 68],
    [36, 67],
  ]).line('#d3d6e4', [
    [33, 57],
    [36, 56],
  ]);
  const L = c.poly(
      SHIRT,
      [
        [28, 38],
        [21, 41],
        [16.6, 45],
        [16, 54],
        [17.4, 64],
        [15.6 + hem * 0.4, B - 1],
        [26 + hem * 0.3, B],
        [27.4, 64],
        [28.4, 50],
      ],
      body,
      { cast: [1, 1] },
    ),
    R = c.poly(
      SHIRT,
      [
        [36, 38],
        [43, 41],
        [47.6, 45],
        [48, 54],
        [46.8, 64],
        [49 + hem, B - 1],
        [38.6 + hem * 0.5, B],
        [37, 64],
        [35.8, 50],
      ],
      body,
    );
  for (const x of [18, 21, 24])
    c.crease(L, -1, [
      [x + 1.6, 40],
      [x + 0.6, 64],
      [x, B],
    ]);
  for (const x of [40, 43, 46])
    c.crease(R, -1, [
      [x - 1.6, 40],
      [x - 1, 64],
      [x + hem * 0.5, B],
    ]);
  c.crease(L, -1, [
    [17, 66],
    [22, 68],
    [26, 67],
  ]);
  c.px('#ffffff', 39, 54).px('#ffffff', 39, 63);
}
/** Boyun ve yaka (gövdenin üstünde, çenenin altında). */
function neck(c: Cel) {
  const id = c.poly(
    F_SKIN,
    [
      [28.6, 32],
      [36, 32],
      [36.4, 38],
      [32.4, 41.4],
      [28, 38],
    ],
    () => 3,
    { edge: 'none' },
  );
  for (let y = 32; y < 38; y++)
    c.crease(id, -1, [
      [27, y],
      [38, y],
    ]);
  c.poly(
    SHIRT,
    [
      [28.4, 36.4],
      [24, 39.4],
      [24.6, 46.6],
      [30.4, 42],
    ],
    () => 4,
    { cast: [1, 1] },
  );
  c.poly(
    SHIRT,
    [
      [36, 36.4],
      [40.2, 39.4],
      [39.8, 46],
      [34.6, 42],
    ],
    () => 3,
    { cast: [0, 1] },
  );
}
/** Çapraz kayış + mini çanta sol kalçada: yalnız ayakta (otururken çanta bankta). */
function crossBag(c: Cel) {
  const id = c.limb(BAG, [
    [42, 41, 1.3],
    [31, 56, 1.3],
    [19, 70, 1.3],
  ]);
  c.crease(id, 1, [
    [41, 42],
    [31, 55],
    [20, 69],
  ]);
  c.poly(
    BAG,
    [
      [11, 68],
      [22, 68],
      [22.6, 78],
      [10.6, 78],
    ],
    (x, y) => (y < 70 ? 4 : x > 19 ? 2 : 3),
  );
  c.box('#6b3b20', 11, 72, 11, 1).box('#f2c14e', 15, 72, 3, 3).px('#fff0b0', 15, 72);
}

// ---------- kollar, latte
const LATTE: Record<PinarPose['latte'], Pt> = { rest: [0, 0], mid: [1, -5], sip: [3, -10], chest: [3, -4] };
/** Bardak 14×18: beyaz kapak, buz, kahveden kremaya dört katman (büyük figürün bardağının küçüğü). */
const CUP = [
  '..aaaaaaaaab..',
  '.aaaaaaaaabbk.',
  'aaaaaaaaaaabbk',
  'kbbbbbbbbbbbkk',
  '.aw11111111sk.',
  '.awii111ii1sk.',
  '.awij111ij1sk.',
  '.aw112ii111sk.',
  '.aw222ij222sk.',
  '..a22222222s..',
  '..a33333333s..',
  '..a33333333s..',
  '..a34343434s..',
  '..a44444444s..',
  '..a44444444s..',
  '..a44444444s..',
  '...s444444s...',
  '...kssssssk...',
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
/** latte kolu; bardağı `cup` ayrıca, saçın önüne çizer */
function latteArm(c: Cel, l: PinarPose['latte'], pump = 0) {
  const dx = LATTE[l][0],
    dy = LATTE[l][1] + pump;
  sleeve(c, [18.4, 46], [15.6, 61], [19.6 + dx * 0.6, 67 + dy * 0.7]);
}
function latte(c: Cel, l: PinarPose['latte'], pump = 0) {
  const dx = LATTE[l][0],
    dy = LATTE[l][1] + pump,
    x = 26 + dx,
    y = 60 + dy;
  // pipet: yeşil-pembe halkalı, tepede dik kırık (2 px kalın); yudumda ağza uzanır
  const ring = (i: number) => (Math.floor(i / 3) % 2 ? ['#ff8db5', '#c43574'] : ['#3fc47c', '#1c7a4a']);
  if (l === 'sip')
    for (let i = 0; i < 9; i++) {
      const [a, b] = ring(i),
        X = x + 3 - Math.round(i / 6);
      c.px(a, X, y - 10 - i).px(b, X + 1, y - 10 - i);
    }
  else {
    for (let i = 0; i < 6; i++) {
      const [a, b] = ring(i);
      c.px(a, x + 1, y - 10 - i).px(b, x + 2, y - 10 - i);
    }
    for (let i = 0; i < 5; i++) {
      const [a, b] = ring(i + 6);
      c.px(a, x + 2 - i, y - 17).px(b, x + 2 - i, y - 16);
    }
  }
  c.stamp(x - 7, y - 10, CUP, CUP_KEY);
  // el soldan sarar: bilek + dört parmak, uçta oje
  c.ball(F_SKIN, x - 6.4, y + 5, 2.4, 3.2);
  [0, 1, 1, 0].forEach((d, i) => {
    const Y = y + 1 + i * 2;
    c.box('#fbd0a3', x - 6, Y, 7 + d, 1)
      .box('#d58d64', x - 6, Y + 1, 7 + d, 1)
      .box(NAIL, x + d, Y, 2, 1);
  });
}
/** Serbest el: dizde | alında siper | başın üstünde. */
function freeArm(c: Cel, hand: PinarPose['hand']) {
  if (hand === 'knee') {
    sleeve(c, [45.6, 46], [48.4, 60], [43.4, 69]);
    // el dizde: sırtı ışıkta, dört parmak öne
    c.poly(
      F_SKIN,
      [
        [38, 71],
        [44, 69.6],
        [45, 73],
        [43.6, 76.4],
        [37.4, 76.4],
      ],
      (_, y) => (y < 72.6 ? 4 : 3),
      { edge: 'shade' },
    );
    for (const x of [37, 39, 41, 43])
      c.px('#ecb083', x, 76)
        .px('#d58d64', x + 1, 76)
        .px(NAIL, x, 77);
    return;
  }
  if (hand === 'visor') {
    sleeve(c, [46, 46], [55, 36], [47, 21]);
    c.limb(F_SKIN, [
      [46.4, 20, 2.3],
      [42, 17.6, 2.2],
    ]);
    c.limb(F_HAND, [
      [42.6, 17, 2],
      [36, 16.6, 1.6],
      [32.6, 16.8, 1.1],
    ]);
    c.box('#d58d64', 34, 17, 7, 1).px(NAIL, 32, 16).px(NAIL, 33, 16);
    return;
  }
  sleeve(c, [46, 46], [55, 31], [44.4, 11]);
  c.limb(F_SKIN, [
    [43.4, 9, 2.4],
    [39.6, 6, 2.6],
  ]);
  for (const [x, y] of [
    [29.4, 6.4],
    [30, 4],
    [32.6, 2.4],
    [36, 2.2],
  ])
    c.limb(F_HAND, [
      [39, 5.6, 1.6],
      [x, y, 1.2],
    ]);
  c.px(NAIL, 28, 6).px(NAIL, 29, 3).px(NAIL, 32, 1).px(NAIL, 35, 1);
}

// ---------- bacaklar
/** Kürk yaka: kabarık şerit, alt kenarı püsküllü. */
function furCuff(c: Cel, x0: number, x1: number, y: number) {
  const id = c.limb(FUR, [
    [x0 + 2.2, y, 2.5],
    [x1 - 2.2, y, 2.5],
  ]);
  for (let x = x0; x <= x1; x += 2) c.px('#f4e3c4', x, y + 2);
  for (let x = x0 + 1; x < x1; x += 3)
    c.crease(id, -1, [
      [x, y - 1],
      [x + 1, y + 1],
    ]);
}
/** Yerdeki bot (3/4 sağa); `x` kayma. */
function groundBoot(c: Cel, x: number) {
  const id = c.poly(
    BOOT,
    [
      [44 + x, 104],
      [53 + x, 104],
      [53 + x, 114],
      [57 + x, 117.6],
      [58.6 + x, 121],
      [58.4 + x, 124.4],
      [43.6 + x, 124.4],
    ],
    (a, b) => (b > 122.6 ? 2 : a < 47 + x ? 4 : a > 51 + x && b < 116 ? 2 : b < 119 && a > 53 + x ? 4 : 3),
  );
  c.crease(id, -1, [
    [47 + x, 110],
    [51 + x, 111],
  ]).crease(id, -1, [
    [48 + x, 115],
    [52 + x, 114],
  ]);
  c.box(WELT, 44 + x, 123, 15, 1).box(SOLE, 43 + x, 124, 16, 2);
  furCuff(c, 43 + x, 54 + x, 103);
}
function seatLegs(c: Cel, open: boolean) {
  // alttaki bacak: uyluk oturakta, baldır dik, bot yerde
  c.limb(JEANS_FAR, [
    [28, 79, 5],
    [48.6, 82.4, 4.5],
    [48.4, 101, 3.5],
  ]);
  groundBoot(c, 0);
  if (open) {
    const id = c.limb(JEANS, [
      [27, 76.6, 5.2],
      [57.4, 78, 4.8],
      [57.6, 102, 3.6],
    ]);
    c.crease(id, -1, [
      [34, 77],
      [41, 79],
    ]).crease(id, 1, [
      [55, 75],
      [59, 76],
    ]);
    groundBoot(c, 9);
    return;
  }
  // üstteki bacak: dizden öne sarkar, bot havada
  const id = c.limb(
    JEANS,
    [
      [27, 76.6, 5.2],
      [57.4, 77.6, 4.8],
      [58.4, 97, 3.4],
    ],
    { cast: [0, 2] },
  );
  c.crease(id, -1, [
    [33, 76],
    [40, 78],
  ])
    .crease(id, -1, [
      [46, 78],
      [51, 79],
    ])
    .crease(id, 1, [
      [55, 74],
      [59, 75],
    ])
    .crease(id, -1, [
      [56, 88],
      [60, 89],
    ]);
  const b = c.poly(
    BOOT,
    [
      [54, 99],
      [62.6, 99],
      [64, 104],
      [65, 109],
      [64, 113],
      [57, 113.4],
      [54, 109],
    ],
    (x, y) => (y > 111.6 ? 2 : x < 57 ? 4 : x > 62 && y < 106 ? 2 : 3),
    undefined,
    true,
  );
  c.crease(b, -1, [
    [57, 104],
    [61, 105],
  ]);
  c.line(SOLE, [
    [56, 113],
    [62, 113],
    [64, 111],
  ]);
  furCuff(c, 53, 63, 98);
}
/** Ayakta bacak (önden): kalçadan bota ince ve uzun; `lift` ayak kalkar, diz öne gelir. */
function standLeg(c: Cel, x: number, top: number, lift: number) {
  const ank = 120 - lift,
    kn = top + (ank - top) * 0.46,
    d = x < CX ? -1 : 1,
    id = c.limb(JEANS, [
      [x, top + 2, 5.4],
      [x + d * 0.4, kn, 4.6],
      [x + d * 0.6, ank, 3.6],
    ]);
  c.crease(id, -1, [
    [x - 2, kn + 6],
    [x + 2, kn + 7],
  ]);
  if (lift > 4) {
    const k = c.ball(JEANS, x + d * 0.4, kn + 1, 4.6, 4.2, { edge: 'none' });
    c.crease(k, -1, [
      [x - 3, kn + 4],
      [x + 3, kn + 4],
    ]);
  } else
    c.crease(id, -1, [
      [x - 2, kn + 1],
      [x + 2, kn + 2],
    ]);
  const b = c.poly(
    BOOT,
    [
      [x - 4.6, ank + 1],
      [x + 4.6, ank + 1],
      [x + 4.8, ank + 11],
      [x + 6, ank + 15],
      [x + 5.8, ank + 20],
      [x - 5.8, ank + 20],
      [x - 6, ank + 15],
      [x - 4.8, ank + 11],
    ],
    (a, y) => (y > ank + 18 ? 2 : a < x - 1.6 ? 4 : a > x + 3 ? 2 : 3),
  );
  c.crease(b, -1, [
    [x - 3, ank + 7],
    [x + 2, ank + 7],
  ]).crease(b, -1, [
    [x - 4, ank + 12],
    [x + 4, ank + 12],
  ]);
  c.box(WELT, x - 6, ank + 19, 12, 1).box(SOLE, x - 6, ank + 20, 12, lift > 6 ? 3 : 2);
  furCuff(c, x - 6, x + 6, ank - 1);
}

/** Bankta oturan kare (72×128). */
export function parkSeat(p: PinarPose, wind: number): Cel {
  const c = new Cel(72, 128),
    hy = 22 + p.head,
    sw = wind > 0.9 ? 2 : wind > 0.35 ? 1 : 0;
  backHair(c, hy, sw);
  seatLegs(c, p.legs === 'open');
  torso(c, false, wind > 0.6 ? 1 : 0);
  if (p.hand === 'knee') freeArm(c, 'knee');
  latteArm(c, p.latte);
  neck(c);
  head(c, hy, p, sw);
  latte(c, p.latte);
  if (p.hand !== 'knee') freeArm(c, p.hand);
  return c;
}

/** Ayakta/koşan kare: gövde tuvali (72×158), bacaklar kendi yerinde, gövde `body` kadar kayar. */
export function parkStand(f: PinarStandFrame, wind: number): { legs: Cel; body: Cel; dy: number } {
  const up = f === 'run1' || f === 'run3' ? -2 : 0,
    dy = (f === 'bend' ? 10 : 0) + up,
    lift: Record<PinarStandFrame, [number, number]> = {
      bend: [0, 0],
      up: [0, 0],
      run0: [0, 11],
      run1: [3, 5],
      run2: [11, 0],
      run3: [5, 3],
    },
    [ll, rl] = lift[f],
    sw = wind > 0.9 ? 2 : wind > 0.35 ? 1 : 0,
    p: PinarPose = {
      legs: 'open',
      look: 0,
      head: 0,
      rim: 0,
      eyes: f === 'bend' || f === 'up' ? 'half' : 'squint',
      brows: -1,
      mouth: 'tight',
      latte: 'chest',
      hand: f === 'bend' ? 'knee' : 'head',
    };
  const legs = new Cel(72, 146),
    hip = 75 + dy;
  // leğen: gömleğin açıklığından görünen kot + kemer gölgesi
  legs.poly(
    JEANS,
    [
      [22.6, hip - 5],
      [41.4, hip - 5],
      [42.6, hip + 7],
      [21.4, hip + 7],
    ],
    (x, y) => (y < hip - 1 ? 1 : x > 37 ? 2 : 3),
  );
  const L = () => standLeg(legs, 25.5, hip, ll),
    R = () => standLeg(legs, 38.5, hip, rl);
  if (ll >= rl) {
    R();
    L();
  } else {
    L();
    R();
  }
  const c = new Cel(72, 100);
  backHair(c, 22, sw);
  torso(c, true, wind > 0.6 ? 1 : 0);
  crossBag(c);
  if (p.hand === 'knee') {
    // kalkarken el uyluktan iter
    sleeve(c, [45.6, 46], [48.6, 57], [47, 67]);
    c.ball(F_SKIN, 46.6, 70, 2.6, 2.8);
  }
  // latte kolu koşarken 1 px pompalar
  const pump = f === 'run0' ? 1 : f === 'run2' ? -1 : 0;
  latteArm(c, 'chest', pump);
  neck(c);
  head(c, 22, p, sw);
  latte(c, 'chest', pump);
  if (p.hand !== 'knee') freeArm(c, p.hand);
  return { legs, body: c, dy };
}
