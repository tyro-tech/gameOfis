import type { Pt } from './cel';
import {
  any,
  BROW_L2,
  EYE_L2,
  EYE_R2,
  flip,
  headBack,
  headFront,
  INK,
  INK_PAL as P,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  KEY,
  lee,
  MID,
  MOUTH2,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';

/**
 * Büyük figür, mürekkep dili, 240×184 (Cenk 2026-12-22: "bunun üzerinden devam edelim" + "vücut ve uzuvları doğru altın
 * oran, simetrik, yeni mezun genç kız fitliği"). Kare anahtarları ve sırası bugünkü figürle aynı (`pinarf_0..4`: bekleyiş,
 * yudum, gerilme, fırlatma, story). Kod PNG atlasının kaynağıdır (`game/tools/hero-atlas.mjs`).
 *
 * Ölçü birimi H = baş boyu (saçın tepesi y 252 → çene y 930, kaynak birimi). Gövde koordinatı: u = x − yüz ortası.
 */
export const INK_H = 678;
/** İskelet (kaynak birimi, u = yüz ortasına göre). Test bu sayıları ölçer: `pinar-ink-set.test.ts`. */
export const INK_BONES = {
  /** gömlek dahil omuz genişliği */
  shoulder: 1.61 * INK_H,
  /** omuz başı (eklem) */
  joint: [430, 1190] as Pt,
  upper: 1.3 * INK_H,
  fore: 1.05 * INK_H,
  hand: 0.7 * INK_H,
  /** bardağı saran dört parmak (elin eni); narin kadın eli, kapaktaki ölçü (Cenk 2026-12-22) */
  palm: 0.22 * INK_H,
};
const at = (p: Pt[]): Pt[] => p.map(([u, y]) => [u + MID, y]),
  neg = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  poly = (...p: Pt[]) => inPoly(at(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(at(p), r);

/** yerel çerçeve: `o` (u, y) merkezli, `a` radyan dönmüş, `k` ölçekli parça */
export interface Loc {
  o: Pt;
  a: number;
}
const loc =
    ({ o, a }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - MID - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(dx * c + dy * s, dy * c - dx * s);
    },
  /** uca doğru incelen parça */
  cone = ([ax, ay]: Pt, [bx, by]: Pt, ra: number, rb: number): Mask => {
    const ex = bx - ax,
      ey = by - ay,
      q = ex * ex + ey * ey;
    return (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / q)),
        r = ra + (rb - ra) * t;
      return (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2 <= r * r;
    };
  },
  out = ({ o, a }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * Math.sin(a),
    o[1] + x * Math.sin(a) + y * Math.cos(a),
  ];

// ---------- giysi
/** omuzdan inen kumaş: sağ yan; sol yan aynası */
const SIDE: Pt[] = [
    [44, 1110],
    [144, 1005],
    [249, 1025],
    [399, 1102],
    [474, 1200],
    [524, 1310],
    [559, 1480],
    [84, 1480],
  ],
  band: Mask = (x) => (((x - 5) % 47) + 47) % 47 < 17;

/** kol: konik kumaş, boyuna çizgili; gölge sağ altta */
export function sleeve(pad: InkPad, a: Pt, b: Pt, ra: number, rb: number, rim = false, cuff = true) {
  const [A, B] = at([a, b]),
    ex = B[0] - A[0],
    ey = B[1] - A[1],
    L = Math.hypot(ex, ey),
    m: Mask = (x, y) => {
      const q = ((x - A[0]) * ex + (y - A[1]) * ey) / (L * L),
        t = Math.max(0, Math.min(1, q)),
        r = ra + (rb - ra) * t;
      // manşetli uç düz biter: önünden ince bilek görünür
      if (cuff && q > 1) return false;
      return (x - A[0] - ex * t) ** 2 + (y - A[1] - ey * t) ** 2 <= r * r;
    },
    side = (x: number, y: number) => ((x - A[0]) * ey - (y - A[1]) * ex) / L;
  pad.shape(m, P.shirt, [
    [P.stripe, (x, y) => (((side(x, y) + 9) % 42) + 42) % 42 < 15],
    [P.shirtSh, lee(m, 46, 22)],
    ...(rim ? ([[P.rim, lee(m, 20)]] as [string, Mask][]) : []),
  ]);
  if (!cuff) return;
  const n = [ex / L, ey / L],
    q = (along: number, across: number): Pt => [
      B[0] - MID + n[0] * along - n[1] * across,
      B[1] + n[1] * along + n[0] * across,
    ];
  pad.shape(poly(q(-26, rb + 8), q(22, rb + 6), q(22, -rb - 6), q(-26, -rb - 8)), P.stripe, [
    [P.shirtSh, poly(q(-30, -rb * 0.2), q(30, -rb * 0.2), q(30, -rb * 2), q(-30, -rb * 2))],
  ]);
}

function torso(pad: InkPad, phone: boolean) {
  pad.shape(poly([-93, 860], [84, 860], [84, 1010], [39, 1050], [-46, 1050], [-93, 1010]), P.skinSh, [
    [P.skin, (x, y) => x < 396 + (y - 900) * 0.05],
  ]);
  pad.shape(
    poly(
      [-114, 962],
      [-93, 962],
      [-86, 1025],
      [-41, 1052],
      [34, 1052],
      [79, 1025],
      [87, 962],
      [107, 962],
      [104, 1480],
      [-106, 1480],
    ),
    P.tee,
    [
      [P.teeSh, poly([44, 1040], [109, 1040], [109, 1480], [39, 1480])],
      [P.teeSh, poly([-121, 955], [114, 955], [101, 1058], [44, 1094], [-51, 1094], [-103, 1064])],
      [P.tee, poly([-71, 1066], [49, 1066], [29, 1080], [-45, 1080])],
    ],
  );
  const l = poly(...neg(SIDE)),
    r = poly(...SIDE);
  pad.shape(l, P.shirt, [
    [P.stripe, band],
    [P.shirtSh, poly([-600, 1290], [-420, 1250], [-404, 1480], [-600, 1480])],
  ]);
  pad.shape(r, P.shirt, [
    [P.stripe, band],
    [P.shirtSh, (x, y) => x > 862 && (!band(x, y) || x > 940)],
    [P.rim, (x, y) => lee(r, 24, -10)(x, y) && x > 850],
  ]);
  for (const s of [-1, 1]) pad.shape(limb(5, [s * 395, 1150], [s * 401, 1280], [s * 404, 1480]), INK, [], 0);
  if (phone)
    pad.shape(poly([257, 1162], [335, 1156], [341, 1280], [263, 1284]), P.pink, [
      [P.pinkSh, poly([315, 1150], [349, 1150], [349, 1290], [319, 1290])],
    ]);
  pad.shape(poly([231, 1260], [357, 1252], [363, 1356], [301, 1392], [237, 1362]), P.shirt, [
    [P.stripe, band],
    [P.shirtSh, poly([325, 1245], [369, 1245], [369, 1400], [329, 1400])],
  ]);
  // yaka iki yanda aynı
  const flap: Pt[] = [
    [154, 1002],
    [183, 1075],
    [71, 1184],
    [45, 1112],
  ];
  pad.shape(poly(...neg(flap)), P.stripe, [
    [P.shirt, poly([-191, 1052], [-171, 1052], [-63, 1162], [-81, 1200])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.stripe, limb(8, [151, 1040], [77, 1125])]]);
  const strap = poly([179, 1058], [239, 1130], [-111, 1480], [-239, 1480]);
  pad.shape(strap, P.strap, [
    [P.strapSh, (x, y) => !strap(x + 26, y + 26)],
    [
      P.stitch,
      (x, y) => strap(x, y) && !strap(x - 22, y - 20) && strap(x - 12, y - 10) && (x - y + 4000) % 74 < 42,
    ],
  ]);
  for (const v of [1302, 1424]) pad.shape(inOval(565 + (v - 1302) * 0.08, v, 13, 13), P.tee, []);
}

// ---------- latte: yerel çerçevede kapağın altı y = 0, boy 372
const CUP: Pt[] = [
  [-127, 0],
  [127, 0],
  [103, 352],
  [88, 372],
  [-88, 372],
  [-103, 352],
];
export interface CupLook {
  /** içeceğin üst sınırı (0 dolu, 1 boş) */
  level?: number;
  /** kapak yok, içi görünür */
  open?: boolean;
  /** pipet (yerel) */
  straw?: Pt[];
}
function drawLid(pad: InkPad, f: Loc) {
  pad.shape(
    loc(
      f,
      inPoly([
        [-153, -48],
        [-129, -60],
        [131, -60],
        [153, -48],
        [153, -12],
        [137, 0],
        [-133, 0],
        [-153, -12],
      ]),
    ),
    P.tee,
    [[P.teeSh, loc(f, (_, y) => y > -26)]],
  );
}
function drawStraw(pad: InkPad, f: Loc, p: Pt[]) {
  // bantlar çizgi boyunca dönüşümlü
  let run = 0;
  const seg = p.slice(1).map((b, i) => {
      const a = p[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        o = { a, L, ex: (b[0] - a[0]) / L, ey: (b[1] - a[1]) / L, run };
      run += L;
      return o;
    }),
    m = loc(f, inLimb(p, 16));
  pad.shape(m, P.green, [
    [
      P.pink,
      loc(f, (x, y) => {
        let d = Infinity,
          t = 0;
        for (const s of seg) {
          const q = Math.max(0, Math.min(s.L, (x - s.a[0]) * s.ex + (y - s.a[1]) * s.ey)),
            e = Math.hypot(x - s.a[0] - s.ex * q, y - s.a[1] - s.ey * q);
          if (e < d) [d, t] = [e, s.run + q];
        }
        return t % 58 < 27;
      }),
    ],
  ]);
}
export function cup(pad: InkPad, f: Loc, o: CupLook = {}) {
  const { level = 0, open, straw } = o,
    m = loc(f, inPoly(CUP)),
    top = 44 + level * 320,
    wave = (y: number, q: number) => (x: number, v: number) => v > y - Math.sin(x * 0.03 + q) * 10;
  if (straw) drawStraw(pad, f, straw);
  pad.shape(m, level > 0.5 ? P.ice : P.coffee, [
    [P.iceSh, loc(f, (_, y) => y < top)],
    [P.ice, loc(f, (x, y) => level > 0.2 && y < top && x < 40 && y > 20)],
    [P.latte, loc(f, wave(Math.max(170, top + 30), 0))],
    [P.cream, loc(f, wave(Math.max(248, top + 70), 1))],
    [P.ice, loc(f, (x) => x < -95)],
    [P.rim, lee(m, 20)],
  ]);
  if (level < 0.6)
    for (const [x, y] of [
      [-55, 62],
      [48, 80],
    ] as Pt[]) {
      const g = loc(
        f,
        inPoly([
          [x - 34, y],
          [x + 30, y - 8],
          [x + 36, y + 50],
          [x - 26, y + 58],
        ]),
      );
      pad.shape(g, P.ice, [[P.iceSh, lee(g, 18, 6)]]);
    }
  if (open)
    pad.shape(loc(f, inOval(0, 4, 128, 30)), P.tee, [
      [P.coffee, loc(f, inOval(0, 6, 104, 18))],
      [P.latte, loc(f, inOval(20, 10, 70, 10))],
    ]);
  else drawLid(pad, f);
}
/**
 * Parmaklar, eşyanın kenarından içeri: [uç, kök y, uç y, kök yarıçapı, uç yarıçapı]. Dördü birden 0,22 H (~19 px),
 * bardak boyunun ~%38'i; her parmak 4 px'ten uca 3 px'e iner, araları tek px çizgi.
 */
const FINGERS = [
    [102, 16, 21, 15.5, 11.5],
    [116, 55, 58, 15.5, 11.5],
    [107, 94, 95, 15.5, 11.5],
    [82, 130, 129, 13, 10],
  ],
  /** bileğin dünya yeri (manşet buraya iner) */
  wrist = (f: Loc, half: number, y0: number, s: 1 | -1 = 1): Pt => out(f, [(-half - 34) * s, y0 + 214]);
/** Elin sırtı ve ince bilek: eşyanın ve manşetin arkasında. `s` = −1: sağdan sarar. */
export function palm(pad: InkPad, f: Loc, half: number, y0: number, s: 1 | -1 = 1) {
  const m = loc(f, cone([(-half + 22) * s, y0 + 72], [(-half - 34) * s, y0 + 214], 60, 44));
  pad.shape(m, P.skin, [[P.skinSh, lee(m, 20, 14)]]);
}
/** Dört parmak eşyanın önünde; dış kontur kalın, parmak araları ince. */
export function grip(pad: InkPad, f: Loc, half: number, y0: number, s: 1 | -1 = 1, reach = 1) {
  const all = FINGERS.map(([tip, y, v, ra, rb]) => {
    const x = -half + tip * reach;
    return { x, v: y0 + v, m: loc(f, cone([(-half - 12) * s, y0 + y], [x * s, y0 + v], ra, rb)) };
  });
  pad.shape(any(...all.map((q) => q.m)), P.skin);
  for (const { x, v, m } of all)
    pad.shape(
      m,
      P.skin,
      [
        [P.skinSh, loc(f, (_, q) => q > v + 5)],
        [P.nail, loc(f, inOval((x - 3) * s, v - 3, 13, 8))],
      ],
      1,
    );
}

function phoneBack(pad: InkPad, f: Loc) {
  const box = (x0: number, y0: number, x1: number, y1: number, r: number) =>
      loc(f, (x, y) => {
        const dx = Math.max(x0 + r - x, 0, x - x1 + r),
          dy = Math.max(y0 + r - y, 0, y - y1 + r);
        return x >= x0 && x <= x1 && y >= y0 && y <= y1 && dx * dx + dy * dy <= r * r;
      }),
    m = box(-112, -226, 112, 226, 34);
  pad.shape(m, P.pink, [
    [P.pinkSh, lee(m, 26, 16)],
    [
      P.pinkHi,
      loc(
        f,
        inPoly([
          [-88, 150],
          [-88, -40],
          [-70, -60],
          [-70, 120],
        ]),
      ),
    ],
    [P.rim, lee(m, 12)],
  ]);
  pad.shape(box(-88, -202, 10, -104, 22), P.pinkSh, []);
  for (const y of [-176, -130]) pad.shape(loc(f, inOval(-39, y, 15, 15)), P.metalSh, [], 1);
}

// ---------- yüz
/** İris `dx` piksel kayar (akın içinde kalır). */
export const gaze = (map: string[], dx: number) =>
  map.map((r) => {
    const a = r.search(/[wWEgIi]/);
    if (a < 0) return r;
    const q = [...r],
      b = r.length - 1 - [...q].reverse().findIndex((c) => /[wWEgIi]/.test(c)),
      iris = q.flatMap((c, i): [number, string][] => (/[EgIi]/.test(c) ? [[i + dx, c]] : [])),
      white = q[a] === 'W' ? 'W' : 'w';
    for (let i = a; i <= b; i++) q[i] = white;
    for (const [i, c] of iris) if (i >= a && i <= b) q[i] = c;
    return q.join('');
  });
/** kapak bir satır daha iner */
const lower = (m: string[]) => [m[0], ...m.slice(0, 4), m[4], ...m.slice(6, 7), ...m.slice(8)];
const MKEY = { ...KEY, M: '#5a1a22', t: '#d9566b' },
  BROWS = {
    rest: BROW_L2,
    up: [
      '.....bbbbbbb.....',
      '..bbbbbbbbbbbbb..',
      '.bbbbbbbbbbbbbbb.',
      'bbbbbb......bbbbb',
      'bbb..............',
    ],
    mad: ['bbbbbbb..........', '.bbbbbbbbbbb.....', '...bbbbbbbbbbbbb.', '........bbbbbbbbb'],
  },
  MOUTHS = {
    rest: MOUTH2,
    smirk: [
      '.............ll.',
      '.....RRRR.RRll..',
      '..RRRRRRRRlll...',
      'lllllllllll.....',
      '...rrrrrrr......',
      '....rrrrr.......',
      '................',
      '....sssss.......',
    ],
    sip: [
      '................',
      '.....RRRRR......',
      '....RllllRR.....',
      '....RllllRR.....',
      '.....rrrrr......',
      '................',
      '.....sssss......',
    ],
    grit: [
      '..RRRRR..RRRRR..',
      '.llllllllllllll.',
      'llwwlwwwlwwwlwll',
      '.lwwWwwwWwwwWwl.',
      '.llllllllllllll.',
      '...rrrrrrrrrr...',
      '................',
      '....ssssssss....',
    ],
    shout: [
      '...RRRRR.RRRR...',
      '..llllllllllll..',
      '.llwwwwwwwwwwll.',
      '.lwwwwwwwwwwwwl.',
      '.lMMMMMMMMMMMMl.',
      '.lMMMMMMMMMMMMl.',
      '.llMMttttttMMll.',
      '..lMttttttttMl..',
      '..lltttttttttl..',
      '...llllllllll...',
      '....rrrrrrrr....',
    ],
    talk: [
      '.....RRRRRR.....',
      '...RRllllllRR...',
      '..llwwwwwwwwll..',
      '...lMMMMMMMMl...',
      '...llMttttMll...',
      '....llllllll....',
      '.....rrrrrr.....',
      '................',
      '.....ssssss.....',
    ],
  };
export interface Face {
  look?: number;
  lids?: boolean;
  brow?: [keyof typeof BROWS, number][];
  mouth?: keyof typeof MOUTHS;
}
export function face(pad: InkPad, X: number, row: (y: number) => number, o: Face) {
  const eye = (m: string[]) => gaze(o.lids ? lower(m) : m, o.look ?? 0),
    e = row(645) - 4,
    [bl, br] = o.brow ?? [
      ['rest', 0],
      ['rest', 0],
    ];
  pad.stamp(X - 28, e, eye(EYE_L2), KEY).stamp(X + 5, e, eye(EYE_R2), KEY);
  pad
    .stamp(X - 25, row(553) + bl[1], BROWS[bl[0]], KEY)
    .stamp(X + 7, row(553) + br[1], flip(BROWS[br[0]]), KEY);
  pad.spot(any(inOval(288, 780, 54, 26), inOval(626, 780, 52, 26)), P.blush, [P.skin, P.skinHi, P.skinSh]);
  pad.spot(poly([-15, 704], [-3, 760], [-19, 760]), P.skinHi);
  pad.spot(poly([13, 700], [37, 768], [17, 784], [9, 762]), P.skinSh);
  pad.stamp(X - 4, row(780), ['ll.....ll', '..lllll..'], KEY);
  pad.stamp(X - 8, row(828), MOUTHS[o.mouth ?? 'rest'], MKEY);
}

// ---------- pozlar
interface Pose extends Face {
  /** gövde ve başın kayması (px) */
  body?: Pt;
  head?: Pt;
  /** telefon cepte mi */
  pocket?: boolean;
  /** baştan sonra (öne) çizilenler */
  front(pad: InkPad): void;
}
/** bardak + el + kol: önce elin sırtı ve kol, sonra bardak, sonra parmaklar */
function armCup(pad: InkPad, f: Loc, elbow: Pt, o: CupLook = {}, y0 = 112) {
  palm(pad, f, 116, y0);
  sleeve(pad, elbow, wrist(f, 116, y0), 100, 58);
  cup(pad, f, o);
  grip(pad, f, 116, y0);
}
export const STRAW: Pt[] = [
    [-127, -180],
    [-47, -154],
    [-5, -48],
  ],
  sparkle = (pad: InkPad, x: number, y: number, n: number) => {
    for (let i = -n; i <= n; i++) pad.px('#ffffff', x + i, y).px('#ffffff', x, y + i);
  };
/** story: telefon omuz hizasında, bardak karnında; `mouth` konuşma karesinde açılır */
const story = (mouth: Face['mouth']): Pose => ({
  look: 3,
  brow: [
    ['rest', 0],
    ['up', -2],
  ],
  mouth,
  pocket: false,
  front(pad) {
    armCup(pad, { o: [-432, 1130], a: -0.04 }, [-560, 1560], { level: 0.62, straw: STRAW });
    const f: Loc = { o: [622, 1060], a: 0.12 };
    palm(pad, f, 104, 10, -1);
    sleeve(pad, [560, 1580], wrist(f, 104, 10, -1), 100, 58, true);
    phoneBack(pad, f);
    grip(pad, f, 104, 10, -1, 0.72);
    // merceğin parıltısı
    sparkle(pad, pad.at[0] + 78, 109, 4);
  },
});
const REST_CUP: Loc = { o: [-432, 1108], a: 0 };
export const INK_POSES: Pose[] = [
  { front: (pad) => armCup(pad, REST_CUP, [-560, 1560], { straw: STRAW }) },
  {
    look: 4,
    mouth: 'sip',
    brow: [
      ['rest', 0],
      ['up', -2],
    ],
    front: (pad) =>
      armCup(pad, { o: [-250, 1062], a: 0.05 }, [-480, 1560], {
        level: 0.12,
        straw: [
          [196, -204],
          [96, -198],
          [22, -48],
        ],
      }),
  },
  {
    body: [6, 1],
    head: [-2, 1],
    look: 4,
    lids: true,
    mouth: 'grit',
    brow: [
      ['mad', 3],
      ['mad', 3],
    ],
    front(pad) {
      const f: Loc = { o: [-640, 700], a: -0.34 };
      sleeve(pad, [-440, 1250], [-600, 1500], 116, 104, false, false);
      armCup(pad, f, [-600, 1500], { level: 0.12, straw: STRAW });
    },
  },
  {
    body: [-18, 2],
    head: [3, 1],
    look: 4,
    lids: true,
    mouth: 'shout',
    brow: [
      ['mad', 3],
      ['mad', 3],
    ],
    front(pad) {
      const f: Loc = { o: [560, 1130], a: 0.95 };
      splash(pad);
      armCup(pad, f, [-330, 1420], { level: 0.3, open: true });
    },
  },
  story('smirk'),
];
/** Ağızdan sağ üste fışkıran latte: tek kütle, içinde krema bandı; kopan damla, buz ve uçan kapak. */
function splash(pad: InkPad) {
  const wave = inPoly(
    smooth(
      at([
        [640, 1190],
        [830, 1060],
        [970, 900],
        [1040, 760],
        [1130, 690],
        [1050, 600],
        [1110, 470],
        [990, 520],
        [950, 370],
        [880, 500],
        [790, 420],
        [815, 590],
        [700, 570],
        [785, 720],
        [735, 870],
        [640, 980],
        [520, 1070],
      ]),
    ),
  );
  pad.shape(wave, P.latte, [
    [P.coffee, lee(wave, 44, 30)],
    [
      P.cream,
      inPoly(
        smooth(
          at([
            [600, 1100],
            [730, 960],
            [820, 820],
            [850, 690],
            [900, 560],
            [930, 680],
            [900, 840],
            [800, 990],
            [660, 1130],
          ]),
        ),
      ),
    ],
    [P.ice, poly([838, 800], [862, 700], [876, 704], [860, 810], [800, 900])],
  ]);
  for (const [x, y, r] of [
    [640, 470, 28],
    [1080, 330, 30],
    [1130, 860, 24],
    [790, 230, 20],
    [1060, 1010, 20],
  ])
    pad.shape(inOval(x + MID, y, r, r), P.latte, [[P.cream, inOval(x + MID - 8, y - 8, r * 0.45, r * 0.45)]]);
  for (const [x, y, a] of [
    [700, 350, 0.4],
    [1120, 570, 0.8],
  ]) {
    const g = loc({ o: [x, y], a }, (u, v) => Math.abs(u) < 36 && Math.abs(v) < 36);
    pad.shape(g, P.ice, [[P.iceSh, lee(g, 20, 12)]]);
  }
  const lid: Loc = { o: [960, 290], a: 0.55 };
  drawStraw(pad, lid, STRAW);
  drawLid(pad, lid);
}

/** Tek kare. */
export function inkPose(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, 0.1286, [MID, 44], [104, 1], 2, 3),
    body = o.body ?? [0, 0],
    head: Pt = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  pad.slim = true;
  pad.shift = head;
  headBack(pad);
  pad.shift = body;
  torso(pad, o.pocket ?? true);
  pad.shift = head;
  headFront(pad, 2, (X, row) => face(pad, X, row, o));
  pad.shift = body;
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `PINAR_FIGURE_FRAMES` ile aynı anahtarlar. */
export const PINAR_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  INK_POSES.map((o, i) => [`pinarf_${i}`, () => inkPose(o)]),
);
/** Sıraya bağlı olmayan ek kareler (kayıt bugün tek dinleme, tek söz karesi okur): bakışla dinleme, açık ağızla söz. */
export const PINAR_INK_EXTRA: Record<string, () => InkFrame> = {
  pinarf_listen: () =>
    inkPose({
      ...INK_POSES[0],
      look: 4,
      brow: [
        ['rest', 0],
        ['up', -2],
      ],
    }),
  pinarf_talk: () => inkPose(story('talk')),
};
/** Yüz merkezi (kare pikseli) */
export const PINAR_INK_FACE: Pt[] = INK_POSES.map(({ body = [0, 0], head = [0, 0] }) => [
  104 + body[0] + head[0],
  78 + body[1] + head[1],
]);
