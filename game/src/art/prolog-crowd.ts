/**
 * Prolog kalabalığı: isimsiz beyaz yakalılar ve kapı görevlisi, büyük figürlerle aynı ölçü ve ışıkta (baş ortası
 * (68, 41), 164×116 çizim tuvali). Tek kalıp, veriyle değişir: saç, palto, kravat, başın eğimi. Hepsi yorgun, kimse
 * karikatür değil; espri kalabalığın kendisinde (kök CLAUDE.md §5).
 */
import { Cel, toneOf, tones, type Pt } from './cel';

export const CROWD_W = 164,
  CROWD_H = 116;
const SK = tones('#6e4638', '#c78d6e', '#dfae8b', '#efc39e', '#fbdcbc', '#fff0dc'),
  SK2 = tones('#5a3326', '#a86f50', '#c48a66', '#dba27c', '#efbf9a', '#fbdcbc'),
  WHITE = tones('#5f6f8c', '#9fb0c8', '#c3cfdf', '#e6ecf4', '#f7fafd', '#ffffff');
export const COATS = {
  navy: tones('#141a30', '#1f2947', '#2a375e', '#374876', '#4a5f94', '#6f86ba'),
  camel: tones('#5a3b22', '#8a6238', '#a87c4a', '#c4975f', '#dbb27c', '#efcf9f'),
  grey: tones('#23262f', '#3a3f4c', '#4d5464', '#646d80', '#828c9f', '#a5afc0'),
  olive: tones('#23291d', '#3a4530', '#4c5a3e', '#62724f', '#7e8f67', '#9fb086'),
  wine: tones('#33101c', '#571e30', '#742a40', '#913a52', '#b0546b', '#cf7d90'),
  black: tones('#0f1016', '#1c1e28', '#292c39', '#383c4c', '#4d5266', '#6b7189'),
} as const;
const HAIRS = {
  black: tones('#0e0d14', '#1a1924', '#262534', '#353449', '#4c4b66', '#6e6c8c'),
  brown: tones('#24150e', '#3b241a', '#513325', '#6b4632', '#8a6047', '#ad8262'),
  grey: tones('#3a3d46', '#5d616d', '#7c818e', '#9da2ae', '#bfc3cc', '#dfe2e8'),
  blond: tones('#5a3c14', '#8f6826', '#b58a38', '#d3aa50', '#e8c878', '#f8e4aa'),
} as const;

export interface Commuter {
  skin?: 1 | 2;
  hair: keyof typeof HAIRS;
  cut: 'side' | 'bob' | 'bun' | 'balding' | 'beanie';
  coat: keyof typeof COATS;
  /** kravat ya da atkı rengi */
  tie?: string;
  scarf?: keyof typeof COATS;
  glasses?: boolean;
  beard?: boolean;
  eyes?: 'shut' | 'half';
  mouth?: 'flat' | 'open' | 'drool';
  /** başın eğimi (radyan) ve kayması */
  tilt?: number;
  head?: Pt;
  /** tutamağa uzanan kol: bu yana (-1 sol, 1 sağ) */
  arm?: -1 | 1;
}

const LASH = '#2a1a16';
/** Yorgun yolcu. */
export function commuter(o: Commuter): Cel {
  const c = new Cel(CROWD_W, CROWD_H),
    skin = o.skin === 2 ? SK2 : SK,
    hair = HAIRS[o.hair],
    coat = COATS[o.coat],
    a = o.tilt ?? 0,
    [ca, sa] = [Math.cos(a), Math.sin(a)],
    [dx, dy] = o.head ?? [0, 0],
    // boyun dibinden döner
    H = (u: number, v: number): Pt => {
      const V = v - 18;
      return [68 + dx + u * ca - V * sa, 59 + dy + u * sa + V * ca];
    },
    /** tuval → baş koordinatı (gölge için) */
    U = (x: number, y: number): Pt => {
      const X = x - 68 - dx,
        Y = y - 59 - dy;
      return [X * ca + Y * sa, -X * sa + Y * ca + 18];
    };
  const torso = (x: number, y: number) => toneOf((x - 66) / 40, (y - 88) / 60);
  if (o.arm) {
    const s = o.arm;
    const id = c.limb(coat, [
      [68 + s * 33, 82, 10],
      [68 + s * 43, 52, 8.6],
      [68 + s * 37, 12, 7],
      [68 + s * 36, -4, 6.6],
    ]);
    c.crease(id, -1, [
      [68 + s * 38, 50],
      [68 + s * 45, 56],
    ]).crease(id, -1, [
      [68 + s * 36, 60],
      [68 + s * 43, 66],
    ]);
  }
  // gömlek, kravat
  c.poly(
    WHITE,
    [
      [56, 64],
      [80, 64],
      [82, 116],
      [54, 116],
    ],
    (x) => (x < 62 ? 2 : x > 74 ? 2 : 4),
  );
  if (o.tie) {
    const T = tones('#1b0f14', o.tie, o.tie, o.tie, o.tie, '#ffffff');
    c.poly(
      T,
      [
        [65, 74],
        [71, 74],
        [73, 116],
        [62, 116],
      ],
      () => 3,
    );
    c.poly(
      T,
      [
        [64, 69],
        [72, 69],
        [70.6, 75],
        [65.4, 75],
      ],
      () => 3,
    );
  }
  // palto: geniş omuz, iki kanat, yaka
  const L = c.poly(
      coat,
      [
        [59, 64],
        [49, 68],
        [37, 73],
        [30, 84],
        [26, 118],
        [60, 118],
        [62, 92],
        [62, 70],
      ],
      torso,
      { cast: [2, 1] },
      true,
    ),
    R = c.poly(
      coat,
      [
        [77, 64],
        [87, 68],
        [99, 73],
        [106, 84],
        [110, 118],
        [76, 118],
        [74, 92],
        [74, 70],
      ],
      torso,
      {},
      true,
    );
  for (const [id, s] of [
    [L, -1],
    [R, 1],
  ] as const) {
    c.crease(id, -1, [
      [68 + s * 27, 84],
      [68 + s * 24, 100],
      [68 + s * 25, 116],
    ]).crease(id, 1, [
      [68 + s * 34, 82],
      [68 + s * 36, 98],
    ]);
    c.poly(
      coat,
      [
        [68 + s * 9, 62],
        [68 + s * 17, 65],
        [68 + s * 21, 79],
        [68 + s * 15, 83],
        [68 + s * 17, 87],
        [68 + s * 7, 104],
        [68 + s * 6, 78],
      ],
      () => (s < 0 ? 4 : 3),
      { cast: [1, 2] },
    );
  }
  if (o.cut === 'bob') {
    const id = c.poly(
      hair,
      [
        H(-15, -10),
        H(-18.4, 2),
        H(-19.4, 14),
        H(-17, 23),
        H(-8, 21),
        H(8, 21),
        H(17, 23),
        H(19.4, 14),
        H(18.4, 2),
        H(15, -10),
      ],
      (x, y) => (U(x, y)[0] < -8 ? 3 : 2),
    );
    for (const u of [-17, -14.6, 14.6, 17]) c.crease(id, u < 0 ? 1 : -1, [H(u, -4), H(u * 1.06, 21)]);
  }
  // boyun
  const neck = c.poly(skin, [H(-7, 13), H(8, 13), [80, 70], [68, 77], [56, 70]], () => 2, { edge: 'none' });
  c.crease(neck, -1, [H(-7, 20), H(0, 22), H(8, 20)]);
  if (o.scarf) {
    const S = COATS[o.scarf],
      id = c.limb(S, [
        [54, 68, 6],
        [62, 74, 7],
        [74, 74, 7],
        [83, 68, 6],
      ]);
    c.limb(S, [
      [76, 78, 5.6],
      [79, 100, 6],
    ]);
    for (const x of [58, 66, 74])
      c.crease(id, -1, [
        [x, 67],
        [x + 3, 80],
      ]);
  } else {
    c.poly(
      WHITE,
      [
        [57, 62],
        [53, 66],
        [58, 77],
        [67, 71],
      ],
      () => 4,
      { cast: [1, 1] },
    );
    c.poly(
      WHITE,
      [
        [79, 62],
        [83, 66],
        [79, 77],
        [69, 71],
      ],
      () => 3,
      { cast: [0, 1] },
    );
  }
  if (o.cut === 'bun') c.ball(hair, ...H(4, -26), 7.4, 6.4);
  // kulak, yüz
  if (o.cut !== 'bob' && o.cut !== 'beanie') {
    c.ball(skin, ...H(-15.6, 4.6), 2.8, 4.8);
    c.ball(skin, ...H(15.8, 4.6), 2.2, 4.4);
  }
  const face = c.poly(
    skin,
    [
      H(-14.4, -8),
      H(-14.8, 3),
      H(-13.6, 10.6),
      H(-10.4, 16.4),
      H(-5, 20),
      H(1, 20.6),
      H(7, 19.8),
      H(11.6, 16),
      H(14.2, 10.6),
      H(15, 3),
      H(14.6, -8),
      H(8, -17),
      H(-8, -17),
    ],
    (x, y) => {
      const [u, v] = U(x, y);
      return u > 12.2 - Math.max(0, v - 8) * 0.55 || v > 18.2 || (v > 14.6 && u > 7)
        ? 2
        : ((u + 4) / 8) ** 2 + ((v + 6.5) / 3.4) ** 2 < 1 || ((u + 8) / 4) ** 2 + ((v - 8.6) / 2.6) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  if (o.beard) {
    for (let k = 0; k < 5; k++)
      c.crease(face, -1, [
        H(-13 + k * 0.8, 11 + k * 1.6),
        H(-6, 15.4 + k),
        H(6, 15.4 + k),
        H(13 - k * 0.8, 11 + k * 1.6),
      ]);
  }
  // saç
  const shade = (x: number, y: number) => {
    const [u, v] = U(x, y);
    return toneOf(((u + 1) / 19) * 0.95, (v + 6) / 19);
  };
  if (o.cut === 'beanie') {
    const id = c.poly(
      COATS[o.scarf ?? 'grey'],
      [
        H(-16.6, -4),
        H(-16.6, -14),
        H(-10, -23),
        H(0, -25.6),
        H(10, -23),
        H(16.6, -14),
        H(16.8, -4),
        H(0, -7),
      ],
      shade,
      { cast: [1, 2] },
      true,
    );
    for (const u of [-11, -6, -1, 4, 9]) c.crease(id, -1, [H(u, -8), H(u * 0.7, -22)]);
    c.crease(id, -1, [H(-16, -9.6), H(0, -12.4), H(16, -9.6)]);
  } else if (o.cut === 'balding') {
    for (const s of [-1, 1])
      c.poly(hair, [H(s * 14, 2), H(s * 16.6, -2), H(s * 16.4, -9), H(s * 13.4, -13.6), H(s * 13, -7)], () =>
        s < 0 ? 4 : 2,
      );
    c.crease(face, 1, [H(-7, -14), H(-1, -15.4), H(4, -14.6)]);
  } else {
    const id = c.poly(
      hair,
      o.cut === 'side'
        ? [
            H(-15.4, 1),
            H(-16.4, -6),
            H(-15.4, -14),
            H(-11, -20),
            H(-3, -23),
            H(6, -22.6),
            H(12.6, -19),
            H(16, -12.6),
            H(16.4, -5),
            H(15.2, 1),
            H(14, -5),
            H(9.4, -10),
            H(4, -8.4),
            H(-1, -11.4),
            H(-6, -10),
            H(-11.4, -10),
            H(-13.8, -2),
          ]
        : [
            H(-15.4, 10),
            H(-17, -4),
            H(-15.4, -14),
            H(-10, -20.6),
            H(0, -23),
            H(10, -20.6),
            H(15.6, -14),
            H(17, -4),
            H(15.6, 10),
            H(13.4, -2),
            H(8, -10),
            H(0, -14),
            H(-8, -9),
            H(-13, -1),
          ],
      shade,
      { cast: [1, 2] },
    );
    c.crease(id, 1, [H(-10, -16), H(-2, -20), H(7, -19)]).crease(id, -1, [
      H(-4, -13.6),
      H(4, -17),
      H(12, -12),
    ]);
  }
  // kaş, göz, burun, ağız: eğimle dönen çizgiler
  for (const [s, w] of [
    [-1, 0],
    [1, 1],
  ] as const) {
    const x0 = s < 0 ? -12.4 : 4,
      x1 = s < 0 ? -3 : 12.4;
    c.line(o.hair === 'grey' ? '#7c818e' : '#33241d', [H(x0, -5.6 + w * 0.2), H(x1, -5.6)], face);
    c.line('#c08a6c', [H(x0 + 1, -1.6), H(x1 - 1, -1.6)], face);
    if (o.eyes === 'half') {
      c.line(LASH, [H(x0, 1.4), H(x1, 1.4)], face);
      c.line('#fffaf0', [H(x0 + 1.4, 2.6), H(x1 - 1.4, 2.6)], face);
      c.line('#2a1a16', [H((x0 + x1) / 2, 2.4), H((x0 + x1) / 2 + 2, 2.4)], face);
      c.line('#2a1a16', [H((x0 + x1) / 2, 3.4), H((x0 + x1) / 2 + 1.6, 3.4)], face);
    } else c.line(LASH, [H(x0 + 0.4, 2.2), H(x0 + 2.6, 3.8), H(x1 - 2.6, 3.8), H(x1 - 0.4, 2.2)], face);
    // göz altı: uykusuzluk
    c.line('#b0745a', [H(x0 + 2, 6), H(x1 - 2, 6)], face);
  }
  c.line('#b0745a', [H(3, 3), H(4, 9), H(-0.6, 10)], face);
  if (o.mouth === 'open') {
    c.ball(tones('#3a1216', '#5a1c1c', '#5a1c1c', '#6e2426', '#6e2426', '#6e2426'), ...H(1, 15.2), 3, 2.6);
  } else {
    c.line('#8a4a40', [H(-3.6, 14.6), H(5.6, 14.6)], face);
    c.line('#c78d6e', [H(-1, 16.8), H(3.6, 16.8)], face);
    if (o.mouth === 'drool') c.line('#bfe4ff', [H(5.4, 15.4), H(5.8, 19)]);
  }
  if (o.glasses)
    for (const u of [-8, 8]) {
      const p = [H(u - 6, -2.4), H(u + 6, -2.4), H(u + 5.4, 6.4), H(u - 5.4, 6.4), H(u - 6, -2.4)];
      c.line('#20222c', p);
      c.line('#dff0ff', [H(u - 3.6, 0), H(u - 1.6, -1.2)]);
    }
  if (o.glasses) c.line('#20222c', [H(-2, 0), H(2, 0)]);
  return c;
}

/**
 * Kapı görevlisi, kulübesinde: lacivert üniforma, kasketi önünde değil başında, gözü telefonunda.
 * 0 telefona bakar · 1 öbür eli düğmeye uzanır · 2 basar (baş hiç kalkmaz).
 */
export function guard(p: 0 | 1 | 2): Cel {
  const c = new Cel(CROWD_W, CROWD_H),
    H = (u: number, v: number): Pt => [68 + u, 45 + v],
    U = COATS.navy,
    GOLD = tones('#6a4a10', '#a87a1c', '#d09a2c', '#eabb4c', '#ffe08a', '#fff6cc');
  c.poly(
    WHITE,
    [
      [56, 66],
      [80, 66],
      [82, 116],
      [54, 116],
    ],
    () => 3,
  );
  c.poly(
    tones('#0f1016', '#1c1e28', '#1c1e28', '#292c39', '#383c4c', '#4d5266'),
    [
      [65, 74],
      [71, 74],
      [73, 116],
      [62, 116],
    ],
    () => 3,
  );
  const L = c.poly(
      U,
      [
        [59, 66],
        [47, 70],
        [36, 76],
        [30, 88],
        [27, 118],
        [61, 118],
        [63, 94],
      ],
      (x, y) => toneOf((x - 66) / 40, (y - 88) / 60),
      {},
      true,
    ),
    R = c.poly(
      U,
      [
        [77, 66],
        [89, 70],
        [100, 76],
        [106, 88],
        [109, 118],
        [75, 118],
        [73, 94],
      ],
      (x, y) => toneOf((x - 66) / 40, (y - 88) / 60),
      {},
      true,
    );
  c.crease(L, -1, [
    [42, 88],
    [44, 114],
  ]).crease(R, -1, [
    [94, 88],
    [92, 114],
  ]);
  c.poly(
    GOLD,
    [
      [38, 72],
      [50, 67],
      [53, 71],
      [40, 77],
    ],
    () => 3,
  );
  c.poly(
    GOLD,
    [
      [98, 72],
      [86, 67],
      [83, 71],
      [96, 77],
    ],
    () => 3,
  );
  c.ball(GOLD, 86, 88, 3.6, 4.2);
  c.poly(
    WHITE,
    [
      [57, 64],
      [53, 68],
      [58, 79],
      [67, 73],
    ],
    () => 4,
    { cast: [1, 1] },
  );
  c.poly(
    WHITE,
    [
      [79, 64],
      [83, 68],
      [79, 79],
      [69, 73],
    ],
    () => 3,
    { cast: [0, 1] },
  );
  c.poly(SK2, [H(-7, 13), H(8, 13), [78, 70], [68, 76], [58, 70]], () => 2, { edge: 'none' });
  c.ball(SK2, ...H(-15.4, 4), 2.8, 4.6);
  c.ball(SK2, ...H(15.4, 4), 2.2, 4.2);
  const face = c.poly(
    SK2,
    [
      H(-14.4, -8),
      H(-14.6, 4),
      H(-12.6, 12),
      H(-7, 18),
      H(0, 19.6),
      H(7, 18),
      H(12.6, 12),
      H(14.8, 4),
      H(14.6, -8),
      H(0, -14),
    ],
    (x, y) => (x > 80 || y > 61 ? 2 : (x - 62) ** 2 / 50 + (y - 48) ** 2 / 14 < 1 ? 4 : 3),
    { cast: [0, 3] },
    true,
  );
  // kasket: siperlik gözün üstüne iner
  c.poly(
    U,
    [H(-17, -7), H(-19, -16), H(-9, -23), H(3, -24), H(15, -21), H(19, -14), H(17, -7)],
    (x, y) => toneOf((x - 66) / 20, (y - 30) / 14),
    {},
    true,
  );
  c.poly(
    tones('#0b0c12', '#15171f', '#1f222d', '#2c303e', '#474d60', '#7a829a'),
    [H(-16, -7.6), H(16.4, -7.6), H(18, -1), H(4, 1.4), H(-14, -0.6)],
    (_, y) => (y < 40 ? 4 : 2),
    { cast: [0, 2] },
  );
  c.ball(GOLD, ...H(0, -13), 3, 3);
  // aşağı bakan göz kapakları, bıyık yok, düz ağız
  for (const s of [-1, 1]) {
    c.line(LASH, [H(s * 8 - 4, 5), H(s * 8 + 4, 5)], face);
    c.line('#a86f50', [H(s * 8 - 3, 8), H(s * 8 + 3, 8)], face);
  }
  c.line('#8a553c', [H(2, 4), H(3, 9), H(-1, 10)], face).line('#7a3c30', [H(-3, 14), H(5, 14)], face);
  // telefon elde, ışığı çeneye vurur
  const arm = c.limb(U, [
    [36, 88, 9],
    [40, 108, 8.4],
    [54, 104, 7],
  ]);
  c.crease(arm, -1, [
    [34, 100],
    [44, 104],
  ]);
  c.limb(SK2, [
    [56, 103, 5],
    [62, 98, 5],
  ]);
  c.poly(
    COATS.black,
    [
      [56, 82],
      [70, 80],
      [73, 101],
      [59, 103],
    ],
    () => 3,
  );
  c.line('#9fd8ff', [
    [57, 82],
    [69, 80],
  ]);
  for (const v of [90, 94.6, 99])
    c.limb(SK2, [
      [55, v + 1, 2.4],
      [62, v, 2.1],
    ]);
  // öbür kol: masadaki düğme
  if (p) {
    const y = p === 2 ? 92 : 86;
    c.limb(U, [
      [102, 88, 9],
      [104, 106, 8.6],
      [92, y + 5, 7],
    ]);
    c.ball(SK2, 86, y + 2, 5.6, 5);
    c.limb(SK2, [
      [84, y + 2, 2.6],
      [78, y + 3, 2.3],
      [76.6, y + 8, 2],
    ]);
  }
  return c;
}
