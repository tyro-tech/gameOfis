/**
 * Lobinin figürleri ve yumuşak eşyası (v3, 2026-12-22), `cel.ts` diliyle: danışman Açık Rıza (belden yukarısı, kendi
 * döngüsü), turnike sırasında bekleyen dört ziyaretçi (iki mesaiye gelen, iki iş görüşmesine gelen), deri koltuk, saksı.
 * Saf: Phaser ve DOM yok. Ziyaretçiler saha figürü ölçüsünde (64×60, taban y = 46, çapa 44/60), adları `VISITORS`.
 */
import type { MenuMode } from '../systems/mode-menu';
import { Cel, toneOf, tones, type Pt, type Tones } from './cel';
import { INK, InkCanvas, any, limb, oval, poly, thicken, trio, type Img } from './lobby-ink';

/** `cel` rampası mürekkep diline: iki ton + tek parlama (iç çizgi verilen koyu, varsayılan mürekkep) */
const duo = (sh: string, base: string, hi: string, line = '#15171c'): Tones =>
  tones(line, sh, sh, base, base, hi);
const pick = <T>(i: number, ...v: T[]): T => v[((i % v.length) + v.length) % v.length];
const once = <T>(f: () => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};

// ---------------------------------------------------------------- Açık Rıza
export const CLERK_W = 52,
  CLERK_H = 50,
  /** tezgâhın arka kenarı bu satırda (`LobbyLayout.clerk.y`) */
  CLERK_WAIST = 40;
/** danışmanın kare hızı ve döngü boyu */
export const CLERK_FPS = 6;
const LOOP = 14;
const FLESH = trio('#c07a52', '#e2a878', '#f8d2a6');
const CURL = trio('#241a20', '#40313a', '#8a717d');
const KNIT = trio('#1d5a3e', '#2f8459', '#6fc094');
const SHIRT = trio('#c3c6d6', '#fbf6ea', '#ffffff');
const WOOD = trio('#6b3f22', '#a8683a', '#e3ac6c');
const RED = trio('#a02438', '#e0364a', '#ff8d86');

/** damganın yolu (tabanının ortası): kalkar, iner, tezgâhta kalır, kenara konur */
const STAMP: readonly Pt[] = [
  [37, 44],
  [37, 38],
  [36.4, 31],
  [35, 28],
  [26.4, 44],
  [26.4, 44],
  [29, 40],
  [34, 42],
  [37, 44],
  [37, 44],
  [37, 44],
  [37, 44],
  [37, 44],
  [37, 44],
];
/** kâğıt tutan elin yatay itişi */
const PUSH = [0, 0, 0, 0, 0, 0, 0, -3, -7, -10, -5, 0, 0, 0];
/** form nerede: tezgâhta (x kayması, damgalı mı) ya da kutuya düşüyor (`fall` adım) */
export function clerkForm(n: number): { x: number; mark: boolean; fall: number } | null {
  const k = n % LOOP;
  if (k < 5) return { x: 0, mark: false, fall: 0 };
  if (k < 7) return { x: 0, mark: true, fall: 0 };
  if (k < 10) return { x: PUSH[k], mark: true, fall: 0 };
  if (k < 12) return { x: 0, mark: true, fall: k - 9 };
  return k === 12 ? null : { x: 0, mark: false, fall: 0 };
}

/**
 * Gövde: baş 19 px, omuz 34 px (~1,8 baş), iki yan simetrik (orta x = 26). Işık sol üst: gölge her parçada sağda, tek
 * parlama solda.
 */
function clerkBody(k: number): InkCanvas {
  const c = new InkCanvas(CLERK_W, CLERK_H),
    d = k === 4 || k === 5 ? 1 : 0,
    at = (...p: Pt[]) => poly(...p.map(([x, y]): Pt => [x, y + d]));
  const torso = at(
    [22, 22.6],
    [30, 22.6],
    [34, 24.6],
    [38.8, 26.4],
    [41.4, 29],
    [41.8, 34],
    [40, 50],
    [12, 50],
    [10.2, 34],
    [10.6, 29],
    [13.2, 26.4],
    [18, 24.6],
  );
  c.shape(
    torso,
    KNIT,
    (x, y) => x > 36.5 || (x > 29 && x < 31.4) || y > 47,
    (x, y) => x > 12.6 && x < 17 && y > 26.6 + d && y < 28.4 + d,
  );
  // hırkanın açıklığı: gömlek, V yaka
  c.shape(at([21.4, 22], [30.6, 22], [29.4, 34], [29, 50], [23, 50], [22.6, 34]), SHIRT, (x) => x > 27.4);
  for (const y of [40, 45]) c.px(WOOD[2], 21, y + d);
  // boyun: çenenin altı sert gölge
  c.shape(at([23, 17], [29, 17], [29, 23], [26, 25.4], [23, 23]), FLESH, (x, y) => y < 22 + d || x > 27.6);
  c.shape(at([22, 21.6], [25.4, 25], [23, 28.4], [20.6, 24]), SHIRT, () => false);
  c.shape(at([30, 21.6], [26.6, 25], [29, 28.4], [31.4, 24]), SHIRT, () => true);
  // üç kart, üç şerit: aynı bina, üç ayrı kapı
  for (const [x, y, a, b, from] of [
    [30, 29, 0xf0b23c, 0x9c6516, 30],
    [17, 29, 0x4f86d8, 0x2c549c, 22],
    [23, 31, 0xfbf6ea, 0x2f5fb0, 26],
  ]) {
    c.line(b, [from, 26 + d], [x + 2, y - 1 + d]);
    c.shape(at([x, y], [x + 5, y], [x + 5, y + 6], [x, y + 6]), [b, a, a], (_x, q) => q < y + 1 + d);
  }
  c.px(FLESH[0], 24, 33 + d)
    .px(FLESH[0], 25, 33 + d)
    .px(FLESH[0], 24, 34 + d)
    .px(FLESH[0], 25, 34 + d);
  c.row(0xa7abc0, 24, 26, 36 + d);
  // kulak, yüz
  for (const x of [18.8, 33.2]) c.shape(oval(x, 13.6 + d, 1.5, 2.1), FLESH, () => x > 26);
  c.shape(
    at([19.6, 8], [32.4, 8], [32.6, 13.4], [31.6, 17], [28.6, 19.9], [23.4, 19.9], [20.4, 17], [19.4, 13.4]),
    FLESH,
    (x, y) => x > 31 || (x > 29.6 && y > 15 + d) || y > 19 + d,
    (x, y) => x > 20.6 && x < 23.4 && y > 9 + d && y < 10.6 + d,
  );
  // kıvırcık kısa saç: tek küme, tırtıklı kenar
  const curls: [number, number, number][] = [
    [19.4, 8.8, 1.4],
    [18.9, 5.8, 1.9],
    [21, 3.5, 2],
    [24.4, 1.9, 2],
    [28, 1.9, 2],
    [31.2, 3.6, 2],
    [33.2, 6, 1.9],
    [32.6, 8.9, 1.4],
    [21.8, 7.4, 1.8],
    [24.8, 8.7, 1.7],
    [28, 7, 1.8],
    [30.6, 8.2, 1.6],
  ];
  c.shape(
    any(oval(26, 5 + d, 6.6, 2.7), ...curls.map(([x, y, r]) => oval(x, y + d, r))),
    CURL,
    (x, y) => x > 31.4 || y > 9 + d,
    (x, y) => oval(21.2, 3.6 + d, 1.4, 1)(x, y),
  );
  // bukleler: ters C'ler
  for (const [x, y] of [
    [20, 6],
    [24, 4],
    [24, 7],
    [28, 5],
    [31, 4],
    [28, 8],
  ])
    c.stamp(x, y + d, ['.cc', 'c..', '.k.'], { c: 0x6b5662, k: CURL[0] });
  // yüz: ilgili görünür, forma hiç bakmaz
  const K: Record<string, number> = {
      b: 0x1c1419,
      l: INK,
      w: 0xfffaf0,
      E: 0x23110d,
      I: 0x6b3519,
      v: 0xcf9164,
      n: 0x8a4a34,
      s: FLESH[0],
      p: 0xec8f80,
      m: 0x9c3f48,
    },
    away = k > 6 && k < 11,
    shut = k === 3 || k === 12,
    eye = shut ? ['vvv.', 'lll.'] : away ? ['llll', 'Ewww', 'Iww.'] : ['llll', 'wEEw', '.II.'];
  c.stamp(20, 10 + d, ['.bbb', 'b...'], K).stamp(28, 10 + d, ['bbb.', '...b'], K);
  c.stamp(20, 12 + d, eye, K).stamp(28, 12 + d, shut ? ['.vvv', '.lll'] : eye, K);
  c.stamp(25, 13 + d, ['.s', '.s', 'ns'], K).stamp(23, 17 + d, ['m....m', '.mmmm.'], K);
  c.row(K.p, 20, 21, 16 + d).row(K.p, 30, 30, 16 + d);
  return c;
}
/** kollar tezgâhın üstünde: sol el formu tutar, sağ el damgalar; iki kol aynı kalınlıkta, el ~0,7 baş boyunda */
function clerkHands(k: number): InkCanvas {
  const c = new InkCanvas(CLERK_W, CLERK_H),
    d = k === 4 || k === 5 ? 1 : 0,
    [sx, sy] = STAMP[k],
    q = PUSH[k];
  const arm = (sh: Pt, el: Pt, ha: Pt, right: boolean) => {
    const n = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
      ux = (ha[0] - el[0]) / n,
      uy = (ha[1] - el[1]) / n,
      cuff: Pt = [ha[0] - ux * 4.4, ha[1] - uy * 4.4],
      m = limb([sh[0], sh[1], 2.9], [el[0], el[1], 2.95], [cuff[0] - ux, cuff[1] - uy, 2.4]);
    c.shape(limb([cuff[0], cuff[1], 2.1], [cuff[0] + ux * 1.4, cuff[1] + uy * 1.4, 2.1]), SHIRT, () => right);
    c.shape(
      m,
      KNIT,
      (x, y) => !m(x + (right ? 2.2 : 1.4), y + 1.4),
      right ? undefined : (x, y) => Math.abs(x - sh[0] + 1.4) < 0.8 && Math.abs(y - sh[1] - 3) < 2.4,
    );
  };
  // sol el düz: parmaklar formun üstünde
  const L: Pt = [17.6 + q, 43.6];
  c.shape(limb([L[0] - 2, L[1], 2.2], [L[0] + 3, L[1] + 0.8, 1.9]), FLESH, (_x, y) => y > L[1] + 1.6);
  c.line(INK, [L[0] + 1.4, L[1] + 0.8], [L[0] + 4, L[1] + 1]);
  arm([13.4, 29.6 + d], [11.2 + q * 0.4, 38.4], [L[0] - 0.4, L[1]], false);
  // damga: topuz, gövde, kırmızı taban
  c.shape(poly([sx - 4, sy - 2.6], [sx + 4, sy - 2.6], [sx + 4, sy], [sx - 4, sy]), WOOD, (x) => x > sx + 2);
  c.row(RED[1], sx - 4, sx + 3, sy - 0.6);
  c.shape(oval(sx, sy - 9.4, 2.4, 2), WOOD, undefined, oval(sx - 0.8, sy - 10, 0.9, 0.7));
  // sağ el yumruk
  const R: Pt = [sx + 0.6, sy - 5.4],
    fist = oval(R[0], R[1], 3.5, 2.7);
  arm(
    [38.6, 29.6 + d],
    [k > 0 && k < 4 ? 42.4 : k === 4 || k === 5 ? 40 : 41.6, k > 0 && k < 4 ? 37 : 38.4],
    R,
    true,
  );
  c.shape(fist, FLESH, (x, y) => x > R[0] + 1.8 || y > R[1] + 1.4);
  for (const v of [-1, 1]) c.row(FLESH[0], R[0] - 3, R[0] - 1, R[1] + v - 0.4);
  return c;
}
const CLERK = new Map<number, { body: Uint8ClampedArray; hands: Uint8ClampedArray }>();
/** danışman karesi: gövde (bankonun arkası) ve eller (tezgâhın üstü); ikisi aynı kutuda */
export function clerkFrame(n: number) {
  const k = n % LOOP;
  let f = CLERK.get(k);
  if (!f) CLERK.set(k, (f = { body: clerkBody(k).pixels(), hands: clerkHands(k).pixels() }));
  return f;
}

// ---------------------------------------------------------------- koltuk ve saksı
export const SOFA_H = 24;
const HIDE = duo('#8e4326', '#c8743f', '#ffc48a');
const LEG = duo('#6b7488', '#b8c1d0', '#ffffff');
const SOFAS = new Map<number, Img>();
/** alçak deri koltuk: iki minder, kapitone sırt, çelik ayak; üstünde unutulmuş bir dosya */
export function sofa(w: number): Img {
  const hit = SOFAS.get(w);
  if (hit) return hit;
  const c = new Cel(w, SOFA_H),
    m = w / 2;
  for (const x of [5, w - 6])
    c.limb(LEG, [
      [x, 18, 1.2],
      [x + (x < m ? -1 : 1), 22, 1],
    ]);
  const pad = (x: number, y: number, a: number, b: number, k = 2.6) =>
    c.fill(HIDE, [x, y, x + a, y + b], (px, py) => {
      const dx = Math.max(x + k - px, px - x - a + k, 0),
        dy = Math.max(y + k - py, py - y - b + k, 0);
      if (px < x || px > x + a || py < y || py > y + b || Math.hypot(dx, dy) > k) return 0;
      const nx = (px - x - a / 2) / (a / 2),
        ny = (py - y - b / 2) / (b / 2);
      return toneOf(nx * 0.62, ny * 0.9);
    });
  // sırt
  const back = pad(3, 2, w - 6, 12, 3.2);
  for (let x = 9; x < w - 8; x += 7)
    c.crease(back, -1, [
      [x, 4],
      [x, 12],
    ]).crease(back, 1, [
      [x + 1, 4],
      [x + 1, 9],
    ]);
  // minderler, kollar
  pad(5, 11, m - 5.4, 6.6, 2);
  pad(m + 0.4, 11, m - 5.4, 6.6, 2);
  pad(3, 16, w - 6, 4, 1.4);
  pad(1, 7, 6, 12.6, 2.4);
  pad(w - 7, 7, 6, 12.6, 2.4);
  const img = thicken({ w, h: SOFA_H, px: c.pixels() });
  SOFAS.set(w, img);
  return img;
}

export const PLANT_W = 34,
  PLANT_H = 48;
const LEAF_A = duo('#1f6a42', '#3f9a52', '#a6d877');
const LEAF_B = duo('#123f30', '#20603f', '#4a9352');
const POT = duo('#b3aeba', '#f3eee6', '#ffffff');
const TRUNK = duo('#4f3224', '#8e6248', '#b28361');
/** uzun beyaz saksıda geniş yapraklı bitki: her yaprak ayrı, orta damarı açık */
export const PLANT = once(() => {
  const c = new Cel(PLANT_W, PLANT_H),
    X = 17;
  const leaf = (bx: number, by: number, tx: number, ty: number, w: number, near: boolean) => {
    const dx = tx - bx,
      dy = ty - by,
      n = Math.hypot(dx, dy),
      ux = dx / n,
      uy = dy / n,
      at = (t: number, s: number): Pt => [bx + dx * t - uy * s, by + dy * t + ux * s + t * t * 1.4];
    const id = c.poly(
      near ? LEAF_A : LEAF_B,
      [
        at(0, 0),
        at(0.25, w * 0.72),
        at(0.6, w),
        at(0.88, w * 0.55),
        at(1, 0),
        at(0.88, -w * 0.55),
        at(0.6, -w),
        at(0.25, -w * 0.72),
      ],
      (x, y) => {
        const s = -(x - bx) * uy + (y - by) * ux;
        return toneOf((s / w) * 0.5 - 0.05, near ? (s > 0 ? 0.35 : -0.5) : s > 0 ? 0.5 : -0.1);
      },
    );
    c.line(near ? '#b5dc82' : '#4a9352', [at(0.12, 0), at(0.86, 0)], id);
  };
  c.limb(TRUNK, [
    [X, 36, 1.3],
    [X - 1, 26, 1.2],
    [X + 1, 15, 1],
  ]);
  c.limb(TRUNK, [
    [X, 32, 1],
    [X + 5, 24, 0.9],
  ]);
  for (const [bx, by, tx, ty, w] of [
    [X + 1, 16, X + 1, 3, 3.4],
    [X, 20, X - 11, 11, 3.6],
    [X + 1, 19, X + 12, 9, 3.6],
    [X + 5, 25, X + 15, 21, 3.4],
    [X - 1, 27, X - 13, 24, 3.4],
  ])
    leaf(bx, by, tx, ty, w, false);
  for (const [bx, by, tx, ty, w] of [
    [X, 17, X - 6, 5, 3.6],
    [X + 1, 18, X + 8, 6, 3.4],
    [X, 23, X - 10, 18, 3.8],
    [X + 3, 24, X + 11, 15, 3.8],
    [X, 29, X - 8, 32, 3.4],
    [X + 4, 27, X + 11, 30, 3.4],
    [X + 1, 24, X + 1, 13, 3.8],
  ])
    leaf(bx, by, tx, ty, w, true);
  c.poly(
    POT,
    [
      [X - 6.5, 33],
      [X + 6.5, 33],
      [X + 5, 47],
      [X - 5, 47],
    ],
    (x) => toneOf((x - X) / 7, 0),
  );
  c.rect(POT, X - 7, 32, 14, 3, (x) => toneOf((x - X) / 8, -0.3));
  return thicken({ w: PLANT_W, h: PLANT_H, px: c.pixels() });
});

// ---------------------------------------------------------------- ziyaretçiler
export const VISITOR_W = 64,
  VISITOR_H = 60,
  /** saha figürleriyle aynı çapa: taban çizgisinin 2 px üstü */
  VISITOR_ANCHOR = { x: 0.5, y: 44 / 60 },
  VISITOR_FRAMES = 4,
  VISITOR_FPS = 3;
/** kare sırası: çoğu zaman bekler, arada esner / kâğıdı indirir / göz kırpar (~6 sn döngü) */
export const VISITOR_SEQ: readonly number[] = [0, 0, 0, 0, 1, 1, 0, 0, 2, 2, 2, 0, 0, 0, 0, 3, 0, 0];
const FOOT = 45,
  CX = 31.5,
  HIP = -14.2,
  NECK = -24;
const SKIN_A = duo('#d3966f', '#efbf97', '#fff0da', '#7d4636');
const SHOE_D = duo('#292c38', '#434858', '#a3abbd', '#0c0d13');
const SHOE_W = duo('#c9cfdc', '#f3f5f9', '#ffffff', '#6b7288');
type Look = 'half' | 'blink' | 'open' | 'side';
const EYES: Record<Look, string[]> = {
  half: ['.BBBB.BBB', '.........', '.llll.lll', '..wee..we', '.........', '.........', '...mmm...'],
  blink: ['.BBBB.BBB', '.........', '.........', '.llll.lll', '.........', '.........', '...mmm...'],
  open: ['.BBBB.BBB', '.........', '..wee..we', '..wee..we', '.........', '.........', '...mmm...'],
  side: ['.BBBB.BBB', '.........', '..eew..ew', '..eew..ew', '.........', '.........', '...mmm...'],
};
const YAWN = ['...rrr...', '..rrrrr..', '..rrrrr..'];
const FACE = {
  L: '#fddcb8',
  S: '#efbf97',
  d: '#d3966f',
  w: '#fffdf6',
  e: '#1c1210',
  l: '#6e3f33',
  m: '#8f4a40',
  r: '#6a1c26',
};

interface Head {
  map: string[];
  key: Record<string, string>;
}
const SHORT: Head = {
  map: [
    '....aabbaa...',
    '..abbccbbbaa.',
    '.abccccbbbbaa',
    '.abbbbbaabbba',
    '.abaaaLLLLLba',
    '.aabLLLLLLLSS',
    '.abLLLLLLLLSS',
    '.SLLLLLLLLLSS',
    '.SdLLLLLLSLSd',
    '..dLLLLLLSSSd',
    '..SSLLLLSSSS.',
    '..dSSSSSSSSd.',
    '...dSSSSSSd..',
  ],
  key: { a: '#2a1a14', b: '#4a2f22', c: '#7a5238', B: '#3a241a' },
};
const BEANIE: Head = {
  map: [
    '....mnnnn....',
    '..mnnNNnnnm..',
    '.mnNNNnnnnmm.',
    '.mnNnnnnnnmm.',
    '.pPpPpPpPpPp.',
    '.pPpPpPpPpPp.',
    '.aLLLLLLLLSS.',
    '.aLLLLLLLLSS.',
    '.SdLLLLLLSSd.',
    '.abaLLLLLSSa.',
    '..abbbaaabba.',
    '..abbbSSbbba.',
    '...abbbbbba..',
  ],
  key: {
    m: '#7c4a12',
    n: '#c4801f',
    N: '#f0b548',
    p: '#a5661a',
    P: '#dc9a33',
    a: '#231713',
    b: '#3d2a22',
    B: '#231713',
  },
};
const BOB: Head = {
  map: [
    '....aabbaa...',
    '..abbccccbba.',
    '.abccccbbbbba',
    'abbccbbaabbba',
    'abbbbaLLLLaba',
    'abbbaLLLLLLab',
    'abbbLLLLLLLSa',
    'abbaLLLLLLLSa',
    'abbdLLLLLLSSa',
    'abbbdLLLLSSa.',
    'abbbaLLSSSSa.',
    'aabbadSSSda..',
    '.aabba.......',
  ],
  key: { a: '#5a1f14', b: '#96391f', c: '#cf6a38', B: '#5a1f14' },
};
const BUN: Head = {
  map: [
    '.aaa..aaaaa..',
    'abcba.bcccba.',
    'abbbabccbbbba',
    'abbbabbbbbbLa',
    '.aaabbaLLLLLL',
    '...abaLLLLLLS',
    '...baLLLLLLLS',
    '...SLLLLLLLSS',
    '...dLLLLLSLSd',
    '...YdLLLLSSd.',
    '....SLLLSSSS.',
    '....dSSSSSSd.',
    '.....dSSSSd..',
  ],
  key: { a: '#17121b', b: '#2b2333', c: '#574a66', B: '#17121b', Y: '#ffd84d' },
};

interface Guest {
  head: Head;
  coat: Tones;
  shirt: Tones;
  legs: [Tones, Tones];
  shoe: Tones;
  tie?: string;
  /** etek boyu: ceket kalçadan ne kadar iner */
  long?: number;
  pose(i: number): {
    y?: number;
    head?: Pt;
    eyes: Look;
    yawn?: boolean;
    /** yakın ve uzak ayak (x, kalkma) */
    feet: [Pt, Pt];
    near: [Pt, Pt];
    far: [Pt, Pt];
    back?(c: Cel, X: number, Y: number): void;
    mid?(c: Cel, X: number, Y: number): void;
    front?(c: Cel, X: number, Y: number): void;
  };
}
const GREY = duo('#585f78', '#7a829b', '#d5dae4', '#24283a');
const GREY_FAR = duo('#434a61', '#5c637c', '#a3abbf', '#1b1f2e');
const BLACK = duo('#222633', '#333949', '#8b94a9', '#0b0c12');
const BLACK_FAR = duo('#1a1d28', '#282d3a', '#525a6f', '#090a0f');
const DENIM = duo('#35507f', '#4d6da3', '#a5bfe4', '#141d33');
const DENIM_FAR = duo('#294066', '#3b5785', '#7393c6', '#111829');
const PETROL = duo('#2a6470', '#3f8590', '#a3d3d6', '#12303a');
const PETROL_FAR = duo('#214f5a', '#316b76', '#66a9b0', '#0e252d');
const OLIVE = duo('#54683a', '#71884e', '#c8d69e', '#26301c');
const PLUM = duo('#823f6c', '#a95b8c', '#eeb8d2', '#3b1a34');
const WHITE = duo('#dbe0ec', '#f7f8fb', '#ffffff', '#7f869e');
const FOLDER = duo('#2a72cc', '#4794ea', '#c6e2ff', '#123a72');
const STEELY = duo('#77839a', '#a7b2c4', '#ffffff', '#2c3442');
const PACK = duo('#267c78', '#3a9f95', '#b2ebdd', '#113b3c');

/** özgeçmiş: fotoğraf kutusu ve soyut satırlar (okunur yazı yok) */
const sheet = (c: Cel, x: number, y: number) => {
  c.rect(WHITE, x, y, 9, 11, () => 4);
  c.box('#8a93aa', x + 2, y + 2, 2, 3)
    .box('#b9c0d2', x + 5, y + 2, 3, 1)
    .box('#b9c0d2', x + 5, y + 4, 2, 1)
    .box('#cdd3e0', x + 2, y + 6, 5, 1)
    .box('#cdd3e0', x + 2, y + 8, 4, 1);
};

const GUESTS: Record<string, Guest> = {
  // mesaiye gelen: sırt çantası, termos; esner
  commuter_a: {
    head: BOB,
    coat: OLIVE,
    shirt: WHITE,
    legs: [DENIM, DENIM_FAR],
    shoe: SHOE_W,
    long: 2,
    pose: (i) => ({
      y: pick(i, 0, 0, 1, 0),
      head: pick<Pt>(i, [0, 0], [0, 0], [-0.8, 0], [0, 0]),
      eyes: pick<Look>(i, 'half', 'blink', 'blink', 'half'),
      yawn: i === 2,
      feet: [
        [-3.4, 0],
        [3.2, 0],
      ],
      near: [
        [-2.4, 4.6],
        [-0.6, 9.2],
      ],
      far: [
        [2.4, 4.6],
        [6, pick(i, 4.4, 4.2, 5.4, 4.6)],
      ],
      back: (c, X, Y) => {
        c.ball(PACK, X - 6.4, Y - 18, 4.6, 6.4);
        c.line('#113b3c', [
          [X - 10, Y - 16],
          [X - 5, Y - 15],
        ]);
      },
      front: (c, X, Y) => {
        const x = Math.round(X + 11),
          y = Math.round(Y - 20 + pick(i, 0, 0, 1, 0));
        c.rect(STEELY, x - 1, y - 6, 5, 9, (a) => toneOf((a - x - 1.5) / 3, 0));
        c.box('#e0503c', x - 1, y - 7, 5, 2).box('#ff8d6e', x - 1, y - 7, 2, 1);
        c.ball(SKIN_A, X + 10.4, Y - 17 + pick(i, 0, 0, 1, 0), 1.7, 1.6);
      },
    }),
  },
  // mesaiye gelen: bere, sakal; kahvaltısı ağzında değil elinde, telefona bakar
  commuter_b: {
    head: BEANIE,
    coat: PLUM,
    shirt: BLACK,
    legs: [BLACK, BLACK_FAR],
    shoe: SHOE_D,
    long: 1,
    pose: (i) => ({
      y: pick(i, 0, 1, 0, 0),
      head: [0.8, 1],
      eyes: pick<Look>(i, 'half', 'half', 'half', 'blink'),
      feet: [
        [-3, 0],
        [3.4, 0],
      ],
      near: [
        [-2, 4.8],
        [4.8, 6.6],
      ],
      far: [
        [2, 4.8],
        [3.4, 8],
      ],
      front: (c, X, Y) => {
        const x = Math.round(X + 1),
          y = Math.round(Y - 19);
        c.box('#15171c', x, y - 3, 5, 7)
          .box('#9fe8ff', x + 1, y - 2, 3, 5)
          .box('#ffffff', x + 1, y - 2 + (i % 4), 3, 1);
        c.ball(SKIN_A, X + 0.6, Y - 14.6, 1.8, 1.5);
      },
    }),
  },
  // iş görüşmesine gelen: dosyasına iki eliyle sarılır, ayağı durmaz
  applicant_a: {
    head: BUN,
    coat: GREY,
    shirt: WHITE,
    legs: [GREY, GREY_FAR],
    shoe: SHOE_D,
    pose: (i) => ({
      eyes: pick<Look>(i, 'open', 'side', 'open', 'blink'),
      feet: [
        [-2.6, 0],
        [3, pick(i, 0, 1.4, 0, 1.4)],
      ],
      near: [
        [-2.6, 5],
        [4.4, 6.4],
      ],
      far: [
        [2.2, 5],
        [-1.6, 8.6],
      ],
      mid: (c, X, Y) => {
        const x = Math.round(X - 2),
          y = Math.round(Y - 22);
        c.rect(WHITE, x + 1, y - 1, 9, 10, () => 4);
        c.rect(FOLDER, x, y, 9, 11, (a, b) => (b < y + 2 ? 5 : a < x + 2.4 ? 4 : 3), { cast: [1, 1] });
        c.box('#ffffff', x + 3, y + 3, 4, 2);
      },
    }),
  },
  // iş görüşmesine gelen: bir beden büyük takım, elinde özgeçmişi, yutkunur
  applicant_b: {
    head: SHORT,
    coat: PETROL,
    shirt: WHITE,
    legs: [PETROL, PETROL_FAR],
    shoe: SHOE_D,
    tie: '#d8384a',
    long: 2,
    pose: (i) => ({
      y: pick(i, 0, 0, 0, 1),
      eyes: pick<Look>(i, 'side', 'open', 'open', 'blink'),
      feet: [
        [-3, 0],
        [3, 0],
      ],
      near: [
        [-3, 5],
        [3.4, 8.2],
      ],
      far: [
        [2.8, 5],
        [5.4, 7.4],
      ],
      front: (c, X, Y) => {
        const x = Math.round(X + 3),
          y = Math.round(Y - 22 + (i === 1 || i === 2 ? 1 : 0));
        sheet(c, x, y);
        c.ball(SKIN_A, X + 3, Y - 13.6, 1.6, 1.5);
        // ter damlası
        if (i !== 3) c.px('#dff4ff', X - 4, Y - 30 + i).px('#6fc2ee', X - 4, Y - 29 + i);
      },
    }),
  },
};

function guest(g: Guest, i: number): Cel {
  const c = new Cel(VISITOR_W, VISITOR_H),
    o = g.pose(i),
    X = CX,
    Y = FOOT + 1 + (o.y ?? 0),
    T = (x: number, y: number): Pt => [X + x, Y + y];
  o.back?.(c, X, Y);
  const leg = (far: boolean, hx: number, [fx, up]: Pt) => {
    const y = FOOT + 1 - up,
      ay = y - 2.6;
    c.limb(g.legs[far ? 1 : 0], [
      [X + hx, Y + HIP, 2.6],
      [X + (hx + fx) / 2 + 0.7, (Y + HIP + ay) / 2, 2.2],
      [X + fx, ay, 2],
    ]);
    c.fill(g.shoe, [X + fx - 4, y - 4, X + fx + 5, y - 1], (px, py) => {
      const nx = (px - X - fx - 0.6) / 3.3,
        ny = (py - y + 0.2) / 3;
      return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.8, ny * 0.85) : 0;
    });
  };
  leg(true, 2, o.feet[1]);
  leg(false, -1.6, o.feet[0]);
  const arm = (s: Pt, [el, ha]: [Pt, Pt], far: boolean) => {
    const a: Pt = [s[0] + el[0], s[1] + el[1]],
      h: Pt = [s[0] + ha[0], s[1] + ha[1]],
      d = Math.hypot(h[0] - a[0], h[1] - a[1]) || 1,
      r = far ? 2 : 2.2;
    c.ball(SKIN_A, h[0], h[1], 1.6, 1.6);
    c.limb(
      g.coat,
      [
        [...s, r],
        [...a, r],
        [h[0] - ((h[0] - a[0]) / d) * 2, h[1] - ((h[1] - a[1]) / d) * 2, r * 0.95],
      ],
      { cast: far ? undefined : [1, 0] },
    );
  };
  arm(T(4, NECK + 3), o.far, true);
  const HEM = HIP + 1 + (g.long ?? 0),
    light = (x: number, y: number) => toneOf((x - X + 0.4) / 9, (y - Y + 19) / 17);
  c.poly(g.shirt, [T(-2.4, NECK), T(3.4, NECK), T(3.4, HEM - 1), T(-2.2, HEM - 1)], () => 3);
  if (g.tie)
    c.box(g.tie, Math.round(X + 0.5), Math.round(Y + NECK + 2), 2, 7).px('#ff7b80', X + 0.5, Y + NECK + 3);
  const L = c.poly(
    g.coat,
    [
      T(-1.4, NECK),
      T(-4, NECK + 0.5),
      T(-5.8, NECK + 2.6),
      T(-5.6, NECK + 7),
      T(-5.8, HEM + 0.4),
      T(-1, HEM + 0.3),
      T(-0.4, NECK + 5),
    ],
    light,
    { cast: [1, 0] },
  );
  const R = c.poly(
    g.coat,
    [
      T(2.8, NECK),
      T(4.6, NECK + 0.5),
      T(5.8, NECK + 2.6),
      T(5.6, NECK + 7),
      T(5.8, HEM + 0.2),
      T(2.6, HEM + 0.3),
      T(2.2, NECK + 5),
    ],
    light,
  );
  c.crease(L, 1, [T(-2.4, NECK + 0.6), T(-1.4, NECK + 5)]).crease(R, -1, [T(4, NECK + 1), T(3.2, NECK + 5)]);
  o.mid?.(c, X, Y);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0));
  c.limb(SKIN_A, [
    [hd[0], hd[1] - 1, 1.9],
    [X + 0.6, Y + NECK + 0.8, 1.9],
  ]);
  const key = { ...FACE, ...g.head.key },
    x0 = Math.round(hd[0]) - 7,
    y0 = Math.round(hd[1]) - 12;
  c.stamp(x0, y0, g.head.map, key);
  // bere kaşı örter
  const eyes = g.head === BEANIE ? EYES[o.eyes].map((r, k) => (k ? r : '.........')) : EYES[o.eyes];
  c.stamp(x0 + 3, y0 + 5, o.yawn ? eyes.slice(0, 5) : eyes, { ...key, B: g.head.key.B });
  if (o.yawn) c.stamp(x0 + 3, y0 + 10, YAWN, key);
  arm(T(-4.4, NECK + 3.2), o.near, false);
  o.front?.(c, X, Y);
  return c;
}

/** Şeritte kim bekler: Hikâye mesaiye gelenler, Survivor iş görüşmesine gelenler; [kahramanın yeri boşsa, yanındaki] */
export const LANE_VISITORS: Readonly<Record<MenuMode, readonly [string, string]>> = {
  story: ['commuter_a', 'commuter_b'],
  survivor: ['applicant_a', 'applicant_b'],
  overtime: ['commuter_b', 'commuter_a'],
};
export const VISITORS = Object.keys(GUESTS);
const VISIT = new Map<string, Uint8ClampedArray>();
/** ziyaretçi karesi (`i` 0…`VISITOR_FRAMES` − 1); bilinmeyen ad → null */
export function visitor(name: string, i: number): Uint8ClampedArray | null {
  const g = GUESTS[name];
  if (!g) return null;
  const k = `${name}:${i % VISITOR_FRAMES}`;
  let px = VISIT.get(k);
  if (!px) VISIT.set(k, (px = guest(g, i % VISITOR_FRAMES).pixels()));
  return px;
}
