import type { Pt } from './cel';
import {
  any,
  flip,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  KEY,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { gaze } from './pinar-ink-figure';

/**
 * Neyse Hale, mürekkep dili (Cenk 2026-12-22: "bunun üzerinden devam edelim", "vücut ve uzuvları doğru altın oran,
 * simetrik"; Pınar notu Hale'de de geçerli: narin el, feminen yüz ve gövde): büyük figür 240×184, kare anahtarları ve
 * sırası bugünkü figürle aynı (`halef_0..6`). Çizim piksel koordinatıyla yazılır (u = x − yüz ortası, y = kare satırı).
 *
 * Kimlik: ortadan ayrık uzun düz sarı saç, büyük siyah kulaklık (mor "sessiz" ışığı), önü açık mor örgü hırka, koyu
 * balıkçı yaka, soğumuş kahve kupası, turkuaz göz, mor oje. Pınar'dan ayrılan yanları: geniş yumuşak yanak ve küçük
 * çene, ağır kapak, ince uzun kaş, allık yok, burun mürekkeple değil tenle çizilir. Enerjisi sıfır: çökük değil, umursamaz.
 */
export const HALE_PAL = {
  skin: '#f4cba8',
  skinSh: '#d59c7e',
  skinHi: '#ffe8cf',
  hair: '#e6bb4d',
  hairLo: '#a87526',
  hairMid: '#c7963a',
  hairHi: '#fbe08c',
  /** arka ışık: persona rengi */
  rim: '#b48cff',
  knit: '#a88dd1',
  knitSh: '#7a5fa8',
  /** ilmek */
  knitLo: '#9779c4',
  knitHi: '#cfbdee',
  neck: '#41374f',
  neckSh: '#2a2335',
  neckHi: '#6a5d80',
  can: '#312c3b',
  canSh: '#25202e',
  canHi: '#6c6581',
  led: '#b48cff',
  ledHi: '#f0e6ff',
  mug: '#fdf8ec',
  mugSh: '#cdc3b0',
  band: '#9474d4',
  coffee: '#4b2a18',
  film: '#83573a',
  nail: '#8a5be0',
  sign: '#5b34b8',
  signSh: '#41218c',
  signHi: '#8a63e0',
  white: '#ffffff',
  slash: '#ff5d7e',
} as const;
const P = HALE_PAL;

/** kaynak birimi başına piksel ve baş boyu (tepe 27 → çene 114), öbür personalarla aynı */
const K = 0.1286;
export const HALE_INK_H = 87;
/** İskelet (px): test bu sayıları ölçer. */
export const HALE_INK_BONES = {
  /** hırka dahil omuz genişliği */
  shoulder: 1.5 * HALE_INK_H,
  waist: 0.86 * HALE_INK_H,
  hip: 1.2 * HALE_INK_H,
  joint: [51, 144] as Pt,
  upper: 1.3 * HALE_INK_H,
  fore: 1.05 * HALE_INK_H,
  hand: 0.7 * HALE_INK_H,
  /** dört parmak (elin eni): narin kadın eli */
  palm: 0.22 * HALE_INK_H,
};

// ---------- piksel koordinatlı çizim
const src =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K, (y - 44) * K + 1);
type Spot = [string, Mask];
const draw = (pad: InkPad, m: Mask, base: string, spots: Spot[] = [], lw = 2) =>
  void pad.shape(
    src(m),
    base,
    spots.map(([c, f]): Spot => [c, src(f)]),
    lw,
  );
const tint = (pad: InkPad, m: Mask, c: string, only?: string[]) => void pad.spot(src(m), c, only);
const poly = (...p: Pt[]) => inPoly(p),
  soft = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  flipU = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  mirror =
    (m: Mask): Mask =>
    (u, y) =>
      m(-u, y);
const pen = (pad: InkPad, r: number, ...p: Pt[]) => draw(pad, limb(r, ...p), INK, [], 0);

/** yerel çerçeve: `o` merkezli, `a` radyan dönük */
interface Loc {
  o: Pt;
  a: number;
}
const loc =
    ({ o, a }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(dx * c + dy * s, dy * c - dx * s);
    },
  out = ({ o, a }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * Math.sin(a),
    o[1] + x * Math.sin(a) + y * Math.cos(a),
  ];
/** uca doğru incelen parça */
const cone = (a: Pt, b: Pt, ra: number, rb: number): Mask => {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = ex * ex + ey * ey;
  return (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L)),
      r = ra + (rb - ra) * t;
    return (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r;
  };
};

// ---------- yüz
/** kısa, yumuşak oval: en geniş yer elmacık değil yanak, çene küçük ve yuvarlak */
const JAW: Pt[] = [
  [0, 41],
  [17, 43],
  [27, 53],
  [30.8, 66],
  [31.2, 78],
  [29.8, 88],
  [25.6, 97],
  [18.4, 105.6],
  [9.4, 111.8],
  [3.4, 113.9],
  [0, 114],
];
const FACE = inPoly(smooth([...JAW, ...flipU(JAW.slice(1, -1)).reverse()]));
const MKEY: Record<string, string> = {
  ...KEY,
  c: '#b9786a',
  v: '#e6b093',
  /** kapakta uçuk mor gölge */
  V: '#c993a4',
  W: '#ddd6df',
  E: '#0e3438',
  I: '#1c827d',
  i: '#4fd0c0',
  b: '#8f6424',
  n: '#b06f57',
  s: P.skinSh,
  m: '#7c3040',
  R: '#c4626d',
  r: '#e08e90',
  M: '#5a1a28',
  t: '#e0707c',
};
/** göz 18 px: kapak ağır (açıklık 4 satır), kirpik dış köşede iki tel; dış köşe solda, iris ortada (`look` kaydırır) */
const EYES = {
    half: [
      '.....ccccccccccc....',
      '...ccvvvvvvvvvvvcc..',
      '..cvvvvvvvvvvvvvvvc.',
      '..vvvvvvvvvvvvvvvvv.',
      'l.VVVVVVVVVVVVVVVVV.',
      'lllllllllllllllllll.',
      '.lllllllllllllllllll',
      'l.lWWWEEEEEEEEWWWWl.',
      '..lwwwEIggIIIEwwww..',
      '...wwwEIggIiiEwww...',
      '....wwwIIiiiIwww....',
      '......ssssssss......',
    ],
    /** iris yukarı kaçar, altı bembeyaz */
    roll: [
      '...ccccccccccccccc..',
      '..cvvvvvvvvvvvvvvvc.',
      'l.VVVVVVVVVVVVVVVVV.',
      'llllllllllllllllllll',
      '.lllllllllllllllllll',
      'l.lWWWEIggIIIEWWWWl.',
      '..lwwwEIggIiiEwwwwl.',
      '...wwwwIIiiiIwwwww..',
      '...wwwwwwwwwwwwwww..',
      '....wwwwwwwwwwwww...',
      '.....WWwwwwwwwWW....',
      '.......ssssss.......',
    ],
    /** elindeki ojeye bakar: kapak neredeyse iner */
    down: [
      '....................',
      '....cccccccccccc....',
      '..ccvvvvvvvvvvvvcc..',
      '..vvvvvvvvvvvvvvvvv.',
      '..vvvvvvvvvvvvvvvvv.',
      'l.VVVVVVVVVVVVVVVVV.',
      'llVVVVVVVVVVVVVVVVVl',
      '.lllllllllllllllllll',
      'l.llllllllllllllllll',
      '..lwwwEIggIiiEwwwl..',
      '....wwwIIiiiIwww....',
      '......ssssssss......',
    ],
    /** huzur: kapalı, kirpikler aşağı */
    shut: [
      '....................',
      '.....cccccccccc.....',
      '...ccvvvvvvvvvvcc...',
      '..vvvvvvvvvvvvvvvv..',
      '..vvvvvvvvvvvvvvvv..',
      '..vvvvvvvvvvvvvvvv..',
      'l.VVVVVVVVVVVVVVVV.l',
      'llVVVVVVVVVVVVVVVVll',
      '.lllVVVVVVVVVVVVlll.',
      'l..lllllllllllll....',
      '.l..l.llllllll......',
      '...l...l...l........',
    ],
  },
  /** ince, uzun, düz: iç ucu dolgun, kuyruğu aşağı */
  BROWS = {
    rest: ['.......bbbbbbbb..', '...bbbbbbbbbbbbbb', '.bbbbbbb.....bbbb', 'bbb..............'],
    up: ['.....bbbbbbb.....', '...bbbbbbbbbbbb..', '.bbbbbb...bbbbbbb', 'bbb..........bbbb'],
  },
  NOSE = ['s.....s', 'n.sss.n', '..nnn..'],
  MOUTHS = {
    /** düz çizgi: "neyse" */
    flat: [
      '....RR.RR....',
      '..RRRRRRRRR..',
      'mmmmmmmmmmmmm',
      '..rrrrrrrrr..',
      '....rrrrr....',
      '.............',
      '.....sss.....',
    ],
    /** bir köşesi aşağı: göz devirirken */
    twist: [
      '.....RR.RR...',
      '...RRRRRRRRmm',
      '..mmmmmmmmmm.',
      'mmm.rrrrrrr..',
      'm....rrrrr...',
      '.............',
      '......sss....',
    ],
    smile: [
      'm...RR.RR...m',
      'mmRRRRRRRRRmm',
      '..mmmmmmmmm..',
      '...rrrrrrr...',
      '....rrrrr....',
      '.............',
      '.....sss.....',
    ],
    talk: [
      '....RR.RR....',
      '..RRRRRRRRR..',
      '.mmwwwwwwwmm.',
      '..mwwwwwwwm..',
      '..mMMtttMMm..',
      '...mmtttmm...',
      '....mmmmm....',
      '....rrrrr....',
      '.............',
      '.....sss.....',
    ],
  };
interface Face {
  look?: number;
  eyes?: keyof typeof EYES;
  /** [biçim, dikey kayma]: sol, sağ */
  brow?: [[keyof typeof BROWS, number], [keyof typeof BROWS, number]];
  mouth?: keyof typeof MOUTHS;
}
/** sağ göz: aynası; iris ve parıltısı aynalanmaz */
const right = (m: string[]) => flip(m).map((r) => r.replace(/[EIig]+/, (q) => [...q].reverse().join('')));
function faceMaps(pad: InkPad, o: Face) {
  const X = Math.round(pad.at[0] + pad.shift[0]),
    R = (y: number) => y + Math.round(pad.shift[1]),
    m = EYES[o.eyes ?? 'half'],
    dx = o.look ?? 0,
    [bl, br] = o.brow ?? [
      ['rest', 0],
      ['rest', 0],
    ];
  pad.stamp(X - 27, R(72), gaze(m, dx), MKEY).stamp(X + 7, R(72), gaze(right(m), dx), MKEY);
  pad.stamp(X - 26, R(63) + bl[1], BROWS[bl[0]], MKEY).stamp(X + 9, R(63) + br[1], flip(BROWS[br[0]]), MKEY);
  tint(pad, poly([-2.4, 81], [-0.4, 81], [-0.4, 89], [-2.4, 89]), P.skinHi, [P.skin]);
  tint(pad, poly([2.4, 85], [4.2, 89], [4.2, 92], [2.4, 91]), P.skinSh, [P.skin]);
  pad.stamp(X - 4, R(91), NOSE, MKEY);
  pad.stamp(X - 7, R(98), MOUTHS[o.mouth ?? 'flat'], MKEY);
}

// ---------- saç ve kulaklık
/** arkada kalan kütle (boynun iki yanı) */
function hairBack(pad: InkPad) {
  draw(pad, soft([-38, 50], [38, 50], [41, 100], [38, 140], [-38, 140], [-41, 100]), P.hairLo);
}
/** önde inen düz tutam; `end` uç satırı, `sway` uçların savrulması (px) */
function lock(pad: InkPad, s: 1 | -1, end: number, sway = 0) {
  const w = (y: number) => (sway * Math.max(0, y - 100)) / (end - 100),
    Q = (u: number, y: number): Pt => [s * u + w(y), y],
    m = poly(
      Q(39, 84),
      Q(41.4, 110),
      Q(42.4, 140),
      Q(42, end - 2),
      Q(21.6, end),
      Q(22.6, 140),
      Q(25.6, 114),
      Q(28.4, 100),
      Q(30, 84),
    ),
    str = (r: number, u: number, y0: number, y1: number, d = 0) =>
      limb(r, Q(u, y0), Q(u + d, (y0 + y1) / 2), Q(u + d, y1));
  draw(pad, m, P.hair, [
    [P.hairMid, any(str(1.5, s < 0 ? 26 : 38, 90, end + 4, s < 0 ? -1 : 1), str(1.1, 33, 116, end + 4))],
    [
      P.hairHi,
      s < 0
        ? any(str(2.2, 37.6, 100, end - 12, 0.6), str(0.9, 30, 122, end - 20))
        : str(1.2, 28.4, 104, end - 14, -1),
    ],
    [P.hairLo, poly(Q(20, 92), Q(44, 92), Q(44, 103), Q(20, 107))],
    ...(s > 0 ? ([[P.rim, (u: number, y: number) => lee(m, 3)(u, y) && y > 106]] as Spot[]) : []),
  ]);
}
const HAIRLINE: Pt[] = [
  [1, 45.5],
  [8, 48.6],
  [16.6, 55.4],
  [23.6, 64],
  [28, 75],
  [30, 92],
];
/** tepe: ortadan ayrık iki perde */
function crown(pad: InkPad) {
  const outer: Pt[] = [
      [38.6, 92],
      [39, 72],
      [37.4, 55],
      [32, 41.6],
      [22, 32],
      [10, 27.6],
      [0, 27],
    ],
    m = poly(...HAIRLINE, ...outer, ...flipU(outer).reverse(), ...flipU(HAIRLINE).reverse());
  draw(pad, m, P.hair, [
    [
      P.hairMid,
      any(
        poly(
          [-3, 31],
          [-16, 38],
          [-27, 52],
          [-33, 72],
          [-34, 92],
          [-30, 92],
          [-29, 72],
          [-22, 55],
          [-12, 44],
          [-3, 38],
        ),
        poly([4, 30], [18, 36], [29, 50], [33, 68], [30, 68], [25, 54], [15, 42], [4, 36]),
      ),
    ],
    [P.hairHi, poly([-31, 60], [-27, 48], [-17, 37], [-8, 33], [-14, 42], [-22, 52], [-27, 66])],
    [P.hairHi, poly([8, 41], [15, 47], [21, 56], [18, 56], [12, 49], [7, 45])],
    [P.rim, (u, y) => u > 16 && y < 74 && !m(u + 3, y - 1.6)],
    [P.hairLo, poly([-1.2, 26], [1.4, 26], [1.4, 47], [-1.2, 47])],
  ]);
  // tepe ile tutam tek saç: aralarındaki çizgi silinir
  tint(pad, (u, y) => Math.abs(u) > 31 && Math.abs(u) < 38 && y > 80 && y < 97, P.hair, [INK]);
}
/** Büyük siyah kulaklık: kalın bant, köşeli hazneler, dik mor ışık. `lit`: sessizlik açık. */
function headphones(pad: InkPad, lit = false) {
  const arc: Pt[] = [
      [-43.4, 66],
      [-43, 52],
      [-37, 37],
      [-26, 26],
      [-13, 20.4],
      [0, 19],
      [13, 20.4],
      [26, 26],
      [37, 37],
      [43, 52],
      [43.4, 66],
    ],
    band = limb(4.4, ...arc);
  draw(pad, band, P.can, [
    [P.canSh, (u, y) => u > 0 || limb(1.6, ...arc.map(([a, b]): Pt => [a * 0.93, b + 3]))(u, y)],
    [P.canHi, limb(1.3, [-41, 48], [-35, 36], [-24, 26], [-12, 21], [-4, 19.6])],
    [P.rim, limb(1.5, [16, 19], [28, 24.4], [38.6, 35], [45, 50], [45.6, 60])],
  ]);
  for (const s of [-1, 1]) {
    // yastık başa oturur, hazne dışarıda
    const cush = soft(
      [s * 30.6, 66],
      [s * 39, 63],
      [s * 41, 82],
      [s * 39, 102],
      [s * 31.4, 99],
      [s * 29.4, 82],
    );
    draw(pad, cush, P.canSh, [[P.can, s < 0 ? lee(cush, -3) : lee(cush, 40)]]);
    const cup = soft(
      [s * 38, 61.4],
      [s * 46, 60.8],
      [s * 52, 66],
      [s * 54, 76],
      [s * 54, 88],
      [s * 52, 98],
      [s * 46, 103.4],
      [s * 38, 103],
      [s * 37.4, 82],
    );
    draw(pad, cup, P.can, [
      [P.canSh, (u, y) => lee(cup, 0, 5)(u, y) || (s > 0 && u < 42)],
      ...(s < 0
        ? ([[P.canHi, poly([-50, 71], [-47, 66], [-42, 64], [-43, 67], [-47, 70], [-49, 76])]] as Spot[])
        : ([[P.rim, lee(cup, 3)]] as Spot[])),
    ]);
    const u = s * 45.4;
    draw(
      pad,
      limb(lit ? 2.4 : 1.7, [u, 74], [u, 90]),
      P.led,
      [[P.ledHi, limb(lit ? 1.4 : 0.7, [u - 0.3, lit ? 74 : 75], [u - 0.3, lit ? 90 : 82])]],
      lit ? 1 : 0,
    );
  }
}

// ---------- gövde
const SIDE: Pt[] = [
  [15, 119],
  [28, 124.6],
  [43, 130.4],
  [54.6, 139],
  [61.4, 152],
  [64.4, 168],
  [65.2, 190],
];
/** omuzdan inen hırka yanı (sağ); iç kenarı `inner` */
const flank = (inner: Pt[]) => inPoly([...smooth(SIDE, 4).slice(0, -3), [65.2, 190], ...inner]);
/** örgü dokusu: seyrek kısa ilmekler */
const stitch: Mask = (u, y) => {
  const r = Math.floor((y + 400) / 9),
    q = (((u + (r % 2) * 7) % 14) + 14) % 14;
  return q < 1.6 && (y + 400) % 9 < 4.4;
};
function cardigan(pad: InkPad, r: Mask) {
  draw(pad, mirror(r), P.knit, [
    [P.knitHi, poly([-58, 150], [-52, 139], [-41, 133], [-32, 130], [-38, 137], [-48, 144], [-53, 156])],
    [P.knitSh, poly([-70, 166], [-54, 158], [-49, 190], [-70, 190])],
  ]);
  draw(pad, r, P.knit, [
    [P.knitSh, (u, y) => u > 55 - (y - 130) * 0.05],
    [P.rim, (u, y) => lee(r, 3, -1.4)(u, y) && u > 38],
  ]);
  tint(pad, (u, y) => stitch(u, y) && y > 140, P.knitLo, [P.knit]);
}
/** boğaz: katlanmış lastikli balıkçı yaka */
function collar(pad: InkPad) {
  draw(
    pad,
    soft([-13, 100], [13, 100], [15, 116], [17.6, 126], [10, 131], [-10, 131], [-17.6, 126], [-15, 116]),
    P.neck,
    [
      [P.neckSh, (u, y) => u > 7 || y < 117],
      [P.neckHi, poly([-15, 120], [-9, 121], [-9, 126], [-15, 125])],
    ],
  );
  for (const u of [-10, -5, 0, 5, 10])
    tint(pad, limb(0.6, [u, 118], [u * 1.05, 131]), P.neckSh, [P.neck, P.neckHi]);
}
/** önden: koyu balıkçı yaka, önü açık hırka; bele doğru daralır */
function torso(pad: InkPad) {
  const under = poly([-27, 128], [27, 128], [24, 160], [21, 190], [-21, 190], [-24, 160]);
  draw(pad, under, P.neck, [
    [P.neckSh, (u, y) => u > 12 - (y - 130) * 0.05],
    [P.neckHi, poly([-15, 134], [-10, 133], [-9, 172], [-13, 172])],
  ]);
  for (const u of [-6, 1, 8]) tint(pad, limb(0.7, [u, 134], [u * 0.8, 190]), P.neckSh, [P.neck]);
  const r = flank([
    [15, 190],
    [17.4, 160],
    [19, 138],
    [13, 126],
  ]);
  cardigan(pad, r);
  // yakanın lastik şeridi
  for (const s of [-1, 1]) {
    const b = poly(
      [s * 13, 122],
      [s * 20, 124],
      [s * 26, 139],
      [s * 24.4, 160],
      [s * 22.4, 190],
      [s * 15.4, 190],
      [s * 17.6, 160],
      [s * 18.6, 139],
    );
    draw(pad, b, s < 0 ? P.knitHi : P.knit, [
      [s < 0 ? P.knit : P.knitSh, (u, y) => (y + 60) % 6 < 1.8 && u * s > 18],
      ...(s > 0 ? ([[P.knitSh, (u: number) => u > 22]] as Spot[]) : []),
    ]);
  }
  // kol ayrımı
  for (const s of [-1, 1]) pen(pad, 0.9, [s * 47, 150], [s * 49.4, 164], [s * 50, 190]);
  collar(pad);
}
/** arkadan: hırka bütün */
function torsoBack(pad: InkPad) {
  const h = smooth(SIDE, 4).slice(0, -3),
    m = inPoly([[0, 120], ...h, [65.2, 190], [-65.2, 190], ...flipU(h).reverse()]);
  draw(pad, m, P.knit, [
    [P.knitHi, poly([-58, 150], [-52, 139], [-41, 133], [-32, 130], [-38, 137], [-48, 144], [-53, 156])],
    [P.knitSh, poly([-70, 166], [-54, 158], [-49, 190], [-70, 190])],
    [P.knitSh, (u, y) => u > 55 - (y - 130) * 0.05],
    [P.rim, (u, y) => lee(m, 3, -1.4)(u, y) && u > 38],
  ]);
  tint(pad, (u, y) => stitch(u, y) && y > 140, P.knitLo, [P.knit]);
  collar(pad);
}

/** Bol örgü kol: ucunda lastikli manşet, elin yarısını örter. */
function sleeve(pad: InkPad, a: Pt, b: Pt, ra = 13, rb = 9.6, o: { rim?: boolean; cuff?: boolean } = {}) {
  const ex = b[0] - a[0],
    ey = b[1] - a[1],
    L = Math.hypot(ex, ey),
    m: Mask = (x, y) => {
      const q = (x - a[0]) * ex + (y - a[1]) * ey,
        t = Math.max(0, Math.min(1, q / (L * L))),
        r = ra + (rb - ra) * t;
      return (o.cuff === false || q <= L * L) && (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r;
    },
    n = [ex / L, ey / L],
    q = (along: number, across: number): Pt => [
      b[0] + n[0] * along - n[1] * across,
      b[1] + n[1] * along + n[0] * across,
    ];
  draw(pad, m, P.knit, [
    [P.knitHi, (x, y) => m(x - 6, y - 3) && !m(x - 3.4, y - 2) && m(x - 2, y - 1)],
    [P.knitSh, lee(m, 5, 3)],
    [P.knitLo, (x, y) => stitch(x, y) && !lee(m, 5, 3)(x, y)],
    ...(o.rim ? ([[P.rim, lee(m, 2.6)]] as Spot[]) : []),
  ]);
  if (o.cuff === false) return;
  const w = rb + 0.6,
    cuff = poly(q(-7, w), q(3, w - 1.2), q(3, 1.2 - w), q(-7, -w));
  // lastik: boyuna çizgi
  draw(pad, cuff, P.knitHi, [
    [
      P.knit,
      (x, y) => {
        const v = -(x - b[0]) * n[1] + (y - b[1]) * n[0];
        return (((v + 40) % 4) + 4) % 4 < 1.6;
      },
    ],
    [P.knitSh, lee(cuff, 4, 2)],
  ]);
}

// ---------- eller
/** dört parmak: ucun x'i (kenardan içeri), kökün ve ucun y'si, kök ve uç yarıçapı; toplam en 0,22 H */
const FINGERS = [
  [13, 2.1, 2.7, 2, 1.5],
  [14.8, 7.1, 7.5, 2, 1.5],
  [13.6, 12.1, 12.2, 2, 1.5],
  [10.4, 16.7, 16.5, 1.7, 1.3],
];
/** elin sırtı ve ince bilek: eşyanın ve manşetin arkasında; `s` = 1 soldan, −1 sağdan sarar, kenar x = 0 */
function palm(pad: InkPad, f: Loc, s: 1 | -1) {
  const m = loc(f, cone([3 * s, 9.4], [-4.4 * s, 27], 7.7, 5.4));
  draw(pad, m, P.skin, [[P.skinSh, lee(m, 2.6, 1.8)]]);
}
const wrist = (f: Loc, s: 1 | -1): Pt => out(f, [-4.4 * s, 27.4]);
function nail(pad: InkPad, f: Loc, [x, y]: Pt, a = 0) {
  const r = loc({ o: [x, y], a }, inOval(0, 0, 1.9, 1.2));
  tint(pad, loc(f, r), P.nail, [P.skin, P.skinSh, P.skinHi]);
}
function grip(pad: InkPad, f: Loc, s: 1 | -1, reach = 1) {
  const all = FINGERS.map(([x, y, v, ra, rb]) => ({
    x: x * reach * s,
    v,
    m: loc(f, cone([-1.6 * s, y], [x * reach * s, v], ra, rb)),
  }));
  draw(pad, any(...all.map((q) => q.m)), P.skin);
  for (const { x, v, m } of all) {
    draw(pad, m, P.skin, [[P.skinSh, loc(f, (_, q) => q > v + 0.7)]], 1);
    nail(pad, f, [x - 0.2 * s, v - 0.3]);
  }
}
/** Tek parmak: yerel çerçevede yukarı bakar; üçü gevşek kıvrık, başparmak önde. */
function press(pad: InkPad, f: Loc) {
  const base = loc(f, cone([0.4, 4], [0.4, 21], 7.6, 5.2));
  draw(pad, base, P.skin, [[P.skinSh, lee(base, 3, 1)]]);
  const index = loc(f, any(cone([-4.8, 1], [-5.6, -11], 2.4, 2.1), cone([-5.6, -11], [-5, -23], 2.1, 1.5)));
  draw(pad, index, P.skin, [[P.skinSh, loc(f, (u) => u > -4.4)]]);
  const curl = [-0.2, 3.9, 7.4].map((x, i): [number, Mask] => [
    x,
    loc(f, cone([x, -4 + i * 1.6], [x - 0.4, 4.4 + i * 0.4], 2.15, 1.7)),
  ]);
  draw(pad, any(...curl.map((q) => q[1])), P.skin);
  for (const [x, m] of curl) draw(pad, m, P.skin, [[P.skinSh, loc(f, (u, v) => u > x + 0.7 || v > 4)]], 1);
  draw(pad, loc(f, cone([-6.6, 9], [1.6, 7.2], 2.3, 1.7)), P.skin, [[P.skinSh, loc(f, (_, v) => v > 9)]], 1);
  nail(pad, f, [-5, -23.2], Math.PI / 2);
}
/**
 * Açık gevşek el: parmaklar yerel çerçevede yukarı bakar, `bend` uçların yana kıvrılması (radyan), `nails` ojeler
 * görünür mü. Bilek (0, 22).
 */
function open(pad: InkPad, f: Loc, bend: number, nails = true) {
  const base = loc(
    f,
    soft([-7, -1], [0, -3], [7, -1], [7.8, 7], [5.4, 15], [5, 24], [-4.6, 24], [-5.2, 15], [-7.6, 7]),
  );
  const thumb = loc(f, any(cone([-5, 11], [-11, 3], 2.6, 2), cone([-11, 3], [-12.6, -5], 2, 1.4)));
  draw(pad, any(thumb, base), P.skin, [
    [
      P.skinSh,
      any(
        lee(base, 2.6, 1),
        loc(f, (u, v) => v > 18 && u > -4),
      ),
    ],
  ]);
  const all = [
    [-5.6, -0.13, 19],
    [-1.9, -0.03, 22],
    [1.9, 0.07, 21],
    [5.4, 0.19, 16],
  ].map(([x, a, l]): { tip: Pt; m: Mask; a: number } => {
    const k: Pt = [x + Math.sin(a) * l * 0.52, -1 - Math.cos(a) * l * 0.52],
      b = a + bend,
      tip: Pt = [k[0] + Math.sin(b) * l * 0.48, k[1] - Math.cos(b) * l * 0.48];
    return { tip, a: b, m: loc(f, any(cone([x, 2], k, 2.2, 2), cone(k, tip, 2, 1.45))) };
  });
  draw(pad, any(...all.map((q) => q.m)), P.skin);
  for (const { m, tip, a } of all) {
    draw(pad, m, P.skin, [[P.skinSh, lee(m, 1.3, 0.4)]], 1);
    if (nails) nail(pad, f, tip, a + Math.PI / 2);
  }
  // avuç içi parmak köklerini örter
  tint(pad, loc(f, inOval(0, 4, 6, 3.6)), P.skin, [INK]);
}

// ---------- kupa
/** `f`: kupanın üst ağzının ortası; boy 46, yarı en 20. Kulp sağda, bedene dönük (el soldan sarar). */
function mug(pad: InkPad, f: Loc) {
  const ring = loc(f, limb(3, [19, 11], [24, 11], [27, 17], [26, 27], [21, 33], [17, 33]));
  draw(pad, ring, P.mug, [[P.mugSh, loc(f, (x, y) => y > 24 || x > 26)]]);
  const m = loc(
    f,
    inPoly([
      [-20, 0],
      [20, 0],
      [19.4, 36],
      [16, 45],
      [-16, 45],
      [-19.4, 36],
    ]),
  );
  draw(pad, m, P.mug, [
    [
      P.mugSh,
      any(
        lee(m, 7, 2),
        loc(f, (_, y) => y > 40),
      ),
    ],
    [P.band, loc(f, (_, y) => y > 25 && y < 31)],
    [P.signHi, loc(f, (x, y) => x < -8 && x > -15 && y > 25 && y < 31)],
  ]);
  draw(pad, loc(f, inOval(0, 0, 20.4, 5.6)), P.mug, [
    [P.mugSh, loc(f, (x, y) => x > 8 && y > 0)],
    [P.coffee, loc(f, inOval(0, 0.6, 16.6, 3.6))],
    // soğumuş kahvenin zarı
    [P.film, loc(f, any(inOval(-5, 0, 6, 1), inOval(7, 1.4, 4, 0.9)))],
  ]);
}
/**
 * kupa + saran el + kol; `y0`: parmakların kupadaki yüksekliği. Sağ el kupayı dış yandan sarar: dört parmak önde,
 * başparmak arkada.
 */
function armMug(pad: InkPad, { o: [x, y], a }: Loc, elbow: Pt, y0 = 13) {
  const f: Loc = { o: [x + 9, y], a: -a },
    h: Loc = { o: out(f, [-19.4, y0]), a: f.a };
  palm(pad, h, 1);
  sleeve(pad, elbow, wrist(h, 1), 13, 9.6);
  mug(pad, f);
  grip(pad, h, 1);
}

// ---------- sessizlik
/** başın iki yanında açılan yaylar: üst kenara ve şimşeğe değmez */
function hush(pad: InkPad) {
  // yalnız solda: sağda el ve rozet var
  for (const [r, w, a] of [
    [62, 3, 0.6],
    [75, 2.4, 0.5],
    [87, 1.8, 0.4],
  ]) {
    const arc: Mask = (u, y) => {
      const v = y - 82;
      return u < 0 && Math.abs(Math.hypot(u, v) - r) <= w && Math.abs(Math.atan2(v, -u)) < a;
    };
    draw(pad, arc, P.led, [[P.ledHi, (u, y) => Math.abs(Math.hypot(u, y - 82) - r + w * 0.3) < w * 0.42]], 1);
  }
}
/** çizili hoparlör rozeti (yazı yok); `x, y` sol üst köşe, 40×34 */
function badge(pad: InkPad, x: number, y: number) {
  const p = (...q: Pt[]) => poly(...q.map(([a, b]): Pt => [x + a, y + b])),
    L = (r: number, ...q: Pt[]) => limb(r, ...q.map(([a, b]): Pt => [x + a, y + b]));
  draw(pad, p([4, 0], [36, 0], [40, 4], [40, 30], [36, 34], [4, 34], [0, 30], [0, 4]), P.sign, [
    [P.signSh, any(p([0, 28], [40, 28], [40, 34], [0, 34]), p([35, 0], [40, 0], [40, 34], [35, 34]))],
    [P.signHi, p([4, 0], [34, 0], [32, 3], [3, 3], [3, 24], [0, 26], [0, 4])],
  ]);
  tint(pad, p([7, 12.6], [13, 12.6], [21, 5.6], [21, 27.4], [13, 20.6], [7, 20.6]), P.white);
  for (const [r, a] of [
    [6, 0.8],
    [10.4, 0.7],
  ])
    tint(
      pad,
      (u, v) => {
        const X = u - x - 21,
          Y = v - y - 16.6;
        return Math.abs(Math.hypot(X, Y) - r) < 1 && Math.abs(Math.atan2(Y, X)) < a;
      },
      P.ledHi,
      [P.sign, P.signSh],
    );
  draw(pad, L(1.8, [9, 28], [31, 6]), P.slash, [], 1);
}

// ---------- pozlar
interface Pose extends Face {
  body?: Pt;
  head?: Pt;
  view?: 'front' | 'back' | 'over';
  lit?: boolean;
  sway?: number;
  /** her şeyin arkasında */
  under?(pad: InkPad): void;
  /** baştan sonra (öne) */
  front(pad: InkPad): void;
}
/** boştaki kol omuzdan dirseğe */
const upperArm = (pad: InkPad, el: Pt) => {
  sleeve(pad, [58, 153], el, 12.8, 12.2, { cuff: false, rim: true });
  tint(pad, poly([44.7, 137], [57, 143], [60, 152], [57, 162], [44.7, 172]), P.knit, [
    INK,
    P.knitHi,
    P.knitSh,
    P.rim,
  ]);
};
/** laf: sırtı dönük, omzunun üstünden */
const say = (mouth: Face['mouth']): Pose => ({
  view: 'over',
  body: [-2, 0],
  look: 4,
  mouth,
  brow: [
    ['rest', 0],
    ['up', -3],
  ],
  front(pad) {
    // öne gelen omuz çenenin hizasına kalkar
    const m = soft(
      [-2, 196],
      [2, 160],
      [12, 138],
      [26, 123],
      [42, 118],
      [57, 124],
      [66, 140],
      [71, 164],
      [72, 196],
    );
    draw(pad, m, P.knit, [
      [
        P.knitHi,
        soft([13, 146], [22, 131], [35, 123.6], [44, 122], [36, 130], [24, 144], [17, 160], [11, 164]),
      ],
      [P.knitSh, (u, y) => u > 60 - (y - 130) * 0.06],
      [P.knitLo, (u, y) => stitch(u, y) && y > 134 && u < 58],
      [P.rim, (u, y) => lee(m, 3, -1.4)(u, y) && u > 46],
    ]);
    pen(pad, 0.9, [44, 152], [48, 168], [49, 192]);
    armMug(pad, { o: [-69, 126], a: -0.08 }, [-60, 214]);
  },
});
export const HALE_INK_POSES: Pose[] = [
  // bekleyiş: bir kol öbür dirseğin altında, kupa omuz hizasında
  {
    look: 2,
    front(pad) {
      armMug(pad, { o: [-70, 118], a: -0.05 }, [-62, 206]);
      // kucaklayan ön kol: bilek manşetten çıkar, el sırtı öbür dirseğin üstüne kapanır
      const h: Loc = { o: [-14, 163], a: -0.05 },
        back = loc(h, cone([16, 11], [-3, 9.6], 7.4, 9.4));
      draw(pad, back, P.skin, [[P.skinSh, lee(back, 1.4, 3)]]);
      const all = FINGERS.map(([x, y, , ra, rb]) => {
        const tip = -3 - x * 1.5;
        return {
          tip,
          v: y + 1.6,
          m: loc(
            h,
            any(
              cone([-2, y], [tip * 0.55, y - 0.6], ra + 0.2, ra),
              cone([tip * 0.55, y - 0.6], [tip, y + 1.6], ra, rb),
            ),
          ),
        };
      });
      draw(pad, any(...all.map((q) => q.m)), P.skin);
      for (const { tip, v, m } of all) {
        draw(pad, m, P.skin, [[P.skinSh, lee(m, 0.4, 1.3)]], 1);
        nail(pad, h, [tip + 0.4, v - 0.2]);
      }
      // parmak kökleri el sırtına çizgisiz bağlanır
      tint(pad, loc(h, any(inOval(0, 9.6, 5, 8), inOval(-7, 4, 5, 1.9))), P.skin, [INK]);
      sleeve(pad, [60, 178], out(h, [13, 11]), 12.6, 10.4, { rim: false });
    },
  },
  // dinler: tırnağına bakar
  {
    head: [2, 1],
    eyes: 'down',
    brow: [
      ['rest', 0],
      ['up', -3],
    ],
    front(pad) {
      armMug(pad, { o: [-71, 134], a: -0.12 }, [-66, 214]);
      const f: Loc = { o: [72, 130], a: -0.5 };
      open(pad, f, -0.42);
      sleeve(pad, [90, 194], out(f, [0, 21]), 13, 9.6, { rim: true });
    },
  },
  // gözünü devirir; boş el cepte
  {
    body: [-1, 0],
    head: [-2, -1],
    eyes: 'roll',
    look: 3,
    mouth: 'twist',
    sway: 2,
    brow: [
      ['rest', -4],
      ['rest', -5],
    ],
    front(pad) {
      upperArm(pad, [66, 200]);
      armMug(pad, { o: [-70, 132], a: -0.1 }, [-62, 214]);
    },
  },
  // tek parmakla kulaklığa dokunur, gözü karşıda
  {
    lit: true,
    look: 4,
    brow: [
      ['rest', 0],
      ['up', -3],
    ],
    front(pad) {
      armMug(pad, { o: [-70, 132], a: -0.08 }, [-62, 214]);
      const f: Loc = { o: [77, 98], a: -0.8 };
      upperArm(pad, [95, 180]);
      press(pad, f);
      sleeve(pad, [95, 180], out(f, [0.4, 20]), 12.6, 9.6, { rim: true });
    },
  },
  // sessizlik: gözler kapalı, yüzünün güldüğü tek an
  {
    lit: true,
    eyes: 'shut',
    mouth: 'smile',
    head: [0, -1],
    sway: -5,
    brow: [
      ['rest', -3],
      ['rest', -3],
    ],
    under: hush,
    front(pad) {
      armMug(pad, { o: [-70, 132], a: -0.08 }, [-62, 214]);
      const f: Loc = { o: [74, 114], a: -0.62 };
      upperArm(pad, [94, 184]);
      press(pad, f);
      sleeve(pad, [94, 184], out(f, [0.4, 20]), 12.6, 9.6, { rim: true });
      badge(pad, 65, 52);
    },
  },
  // arkasını döner, eliyle savar
  {
    view: 'back',
    head: [-1, 0],
    sway: 2,
    front(pad) {
      armMug(pad, { o: [-70, 132], a: -0.1 }, [-64, 214]);
      const f: Loc = { o: [82, 98], a: 0.3 };
      upperArm(pad, [90, 182]);
      open(pad, f, 0.95, false);
      sleeve(pad, [90, 182], out(f, [0, 21]), 12.6, 9.6, { rim: true });
    },
  },
  say('talk'),
];

function headFront(pad: InkPad, o: Pose) {
  const over = o.view === 'over';
  draw(pad, FACE, P.skin, [
    [P.skinSh, lee(FACE, 3.4, -1.6)],
    [P.skinHi, poly([-12, 54], [-4, 50], [-5, 57], [-11, 60])],
    [P.skinHi, poly([-27, 86], [-22, 89], [-22, 94], [-26, 94])],
  ]);
  lock(pad, -1, 172, o.sway);
  if (!over) lock(pad, 1, 172, o.sway);
  faceMaps(pad, o);
  crown(pad);
  headphones(pad, o.lit);
}
/** ense: saç tepeden uca tek kütle */
function headBackView(pad: InkPad, sway = 0) {
  const m = poly(
    [0, 27],
    [12, 28],
    [24, 33],
    [33, 43],
    [38, 57],
    [39.6, 80],
    [41, 120],
    [42 + sway, 170],
    [22 + sway, 173],
    [0 + sway, 172],
    [-22 + sway, 173],
    [-42 + sway, 170],
    [-41, 120],
    [-39.6, 80],
    [-38, 57],
    [-33, 43],
    [-24, 33],
    [-12, 28],
  );
  draw(pad, m, P.hair, [
    [P.hairHi, poly([-26, 58], [-18, 42], [-9, 36], [-12, 52], [-17, 74], [-25, 78])],
    [P.hairHi, any(limb(1.6, [-33, 108], [-34 + sway, 160]), limb(1, [-12, 96], [-13 + sway, 150]))],
    [
      P.hairMid,
      any(
        ...[-24, -5, 6, 18, 29].map((u) => limb(u > 20 ? 2.4 : 1.4, [u * 0.4, 36], [u, 70], [u + sway, 176])),
      ),
    ],
    [P.hairLo, limb(0.9, [0, 28], [1, 60], [1 + sway, 176])],
    [P.rim, (u, y) => lee(m, 3)(u, y) && y > 34],
  ]);
}

export function haleInkPose(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, K, [MID, 44], [104, 1], 2, 3),
    body = o.body ?? [0, 0],
    head: Pt = [body[0] + (o.head?.[0] ?? 0), body[1] + (o.head?.[1] ?? 0)];
  pad.shift = head;
  o.under?.(pad);
  if (o.view !== 'back') hairBack(pad);
  pad.shift = body;
  if (o.view === 'back' || o.view === 'over') torsoBack(pad);
  else torso(pad);
  pad.shift = head;
  if (o.view === 'back') {
    headBackView(pad, o.sway);
    headphones(pad, true);
  } else headFront(pad, o);
  pad.shift = body;
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `HALE_FIGURE_FRAMES` ile aynı anahtarlar. */
export const HALE_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  HALE_INK_POSES.map((o, i) => [`halef_${i}`, () => haleInkPose(o)]),
);
/** Sıraya bağlı olmayan ek kare: lafının sonunda ağzı kapanır. */
export const HALE_INK_EXTRA: Record<string, () => InkFrame> = {
  halef_said: () => haleInkPose(say('flat')),
};
/** Yüz merkezi (kare pikseli); 5. karede yüz değil ense. */
export const HALE_INK_FACE: Pt[] = HALE_INK_POSES.map(({ body = [0, 0], head: h = [0, 0] }) => [
  104 + body[0] + h[0],
  78 + body[1] + h[1],
]);
