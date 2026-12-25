import type { Pt } from './cel';
import { taper } from './ibo-ink-figure';
import { MAHMUT_PAL as P, mahmutInkPose } from './mahmut-ink-figure';
import {
  any,
  INK,
  inLimb,
  inOval,
  inPoly,
  lee,
  MID,
  smooth,
  type InkFrame,
  type InkPad,
  type Mask,
} from './pinar-ink';
import { CANVAS, stageFrame, stagePad } from './stage-kit';

/**
 * EYT Mahmut, boydan (kayıt: `stage-look.ts`). Baş onaylı büyük figürden (`mahmut-ink-figure.ts`) aynen gelir; gövde,
 * bacak ve ayak burada. Duruş: ağırlık sol bacakta, tek kaş havada; bir elde katlı gazete, öbür elde kehribar tespih.
 * Kilo yalnız gövde eninde, kemer göbeğin altında; baş, el ve kol boyu öbür personalarla aynı. Boy 5,75 baş (en kısa).
 *
 * Çizim piksel koordinatıyla: u = eksene göre sütun, y = tuval satırı. İlk bölümdeki araçları `stage-ibo.ts` ve
 * `stage-serkan.ts` de kullanır.
 */
// ---------- ortak: piksel koordinatlı tuval
const { k: K } = CANVAS,
  TOP = CANVAS.at[1];
export type Spot = [string, Mask];
const src =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * K, (y - 44) * K + TOP);
export const poly = (...p: Pt[]) => inPoly(p),
  soft = (...p: Pt[]) => inPoly(smooth(p)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  both =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.every((f) => f(x, y));
/** yerel çerçeve: `o` merkezli, `a` radyan dönük */
export interface Local {
  o: Pt;
  a: number;
}
export const loc =
    ({ o, a }: Local, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        s = Math.sin(a);
      return m(dx * c + dy * s, dy * c - dx * s);
    },
  out = ({ o, a }: Local, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * Math.sin(a),
    o[1] + x * Math.sin(a) + y * Math.cos(a),
  ];
/** duruş bükümü: `dx(y)` yana kayma, `tilt(y)` eğim (artı: sağ yan iner) */
export const sway =
  (dx: (y: number) => number, tilt: (y: number) => number) =>
  (x: number, y: number): Pt => {
    const u = x - dx(y);
    return [u, y - tilt(y) * u];
  };
export const ease = (y: number, y0: number, y1: number) => {
  const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  return t * t * (3 - 2 * t);
};
export class Fig {
  /** sonraki şekillerin duruşu (kontrapost); baş ve eller düz kalır */
  bend: ((x: number, y: number) => Pt) | null = null;
  constructor(readonly pad: InkPad = stagePad()) {}
  private to(m: Mask): Mask {
    const f = this.bend;
    return src(f ? (x, y) => m(...f(x, y)) : m);
  }
  shape(m: Mask, base: string, spots: Spot[] = [], lw?: number) {
    this.pad.shape(
      this.to(m),
      base,
      spots.map(([c, f]): Spot => [c, this.to(f)]),
      lw,
    );
    return this;
  }
  spot(m: Mask, c: string, only?: string[]) {
    this.pad.spot(this.to(m), c, only);
    return this;
  }
  /** küçük parça: piksel haritası (sol üst köşe u, y) */
  stamp(u: number, y: number, rows: string[], key: Record<string, string>) {
    const [sx, sy] = this.pad.shift;
    this.pad.stamp(Math.round(CANVAS.at[0] + u + sx), Math.round(y + sy), rows, key);
    return this;
  }
  /** `draw` nefesle oynamadan, yerinde çizilir */
  still(draw: () => void) {
    const s = this.pad.shift;
    this.pad.shift = [0, 0];
    draw();
    this.pad.shift = s;
    return this;
  }
  /** Taban düz basar: `u0`–`u1` arasında dolgu tam `row` satırında biter, altı 2 px mürekkep (el titremesi silinir). */
  plant(u0: number, u1: number, row: number) {
    const { d, w } = this.pad,
      solid = (c: string | null) => c !== null && c !== INK;
    for (let x = CANVAS.at[0] + u0; x <= CANVAS.at[0] + u1; x++) {
      const at = (y: number) => y * w + x,
        c = d[at(row - 3)];
      for (let y = row + 1; y < row + 5; y++) if (at(y) < d.length) d[at(y)] = null;
      if (solid(c)) {
        for (let y = row - 2; y <= row; y++) if (!solid(d[at(y)])) d[at(y)] = d[at(y - 1)];
        d[at(row + 1)] = d[at(row + 2)] = INK;
      } else if (d[at(row)] !== null) d[at(row + 1)] = INK;
    }
    return this;
  }
  /** iç mürekkep çizgi (dikiş, kıvrım) */
  cut(r: number, ...p: Pt[]) {
    return this.shape(limb(r, ...p), INK, [], 0);
  }
}
export interface Cloth {
  base: string;
  sh: string;
  hi: string;
  rim: string;
}
/** paça: iki kenarı yukarıdan aşağı; sağ altta gölge, solda tek uzun parlama, sağ kenarda (varsa) arka ışık */
export function trouser(g: Fig, left: Pt[], right: Pt[], c: Cloth, more: Spot[] = [], rim = 0) {
  const m = soft(...left, ...[...right].reverse());
  g.shape(m, c.base, [[c.sh, lee(m, 9, 1)], ...more, ...(rim ? ([[c.rim, lee(m, rim, -1)]] as Spot[]) : [])]);
}
export interface Arm {
  /** omuz, dirsek, bilek */
  p: [Pt, Pt, Pt];
  r: [number, number, number];
  /** üst kolun dış çizgisi (omuz eğimi gövdeye bağlansın); yoksa konik */
  upper?: Pt[];
  /** manşet [taban, gölge]; yoksa kol ağzı çıplak biter */
  cuff?: [string, string];
  rim?: number;
  /** ön kol gövdenin arkasında / üst kol çizilmesin */
  only?: 'upper' | 'fore';
}
/** Kol: üst kol, üstüne binen ön kol; dirsekte ek yeri yok, içte tek kıvrım. Bilek el parçasının üstüne biner. */
export function arm(g: Fig, { p: [S, E, W], r: [rs, re, rw], upper, cuff, rim = 0, only }: Arm, c: Cloth) {
  const tone = (m: Mask, a: Pt, b: Pt): Spot[] => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ex = (b[0] - a[0]) / L,
      ey = (b[1] - a[1]) / L;
    return [
      [c.sh, lee(m, 7, 3)],
      [
        c.hi,
        (x, y) => {
          const t = (x - a[0]) * ex + (y - a[1]) * ey;
          return t > L * 0.16 && t < L * 0.74 && m(x - 6, y - 1.6) && !m(x - 3.6, y - 1);
        },
      ],
      ...(rim
        ? // sola uzanan ön kolda ışık yalnız dirsekte
          ([[c.rim, both(lee(m, rim, -0.6), (x) => b[0] > a[0] - 8 || x > a[0] + 6)]] as Spot[])
        : []),
    ];
  };
  if (only !== 'fore') {
    const m = upper ? soft(...upper) : taper([S, E], rs, re);
    g.shape(m, c.base, tone(m, S, E));
  }
  if (only === 'upper') return;
  const L = Math.hypot(W[0] - E[0], W[1] - E[1]),
    ex = (W[0] - E[0]) / L,
    ey = (W[1] - E[1]) / L,
    at = (t: number, v: number): Pt => [W[0] + ex * t - ey * v, W[1] + ey * t + ex * v],
    f = taper([E, W], re, rw),
    cutoff: Mask = (x, y) => f(x, y) && (x - W[0]) * ex + (y - W[1]) * ey < 1;
  if (cuff) {
    const m = poly(at(-1, rw + 0.4), at(5.4, rw - 0.4), at(5.4, 0.4 - rw), at(-1, -rw - 0.4));
    g.shape(m, cuff[0], [[cuff[1], lee(m, 5, 3)]]);
  }
  g.shape(cutoff, c.base, tone(f, E, W));
  // dirsek: dış yarıda çizgi yok, içteki kıvrım kalır
  g.spot(inOval(E[0], E[1], re - 2.6, re - 2.6), c.sh, [INK]);
}
/**
 * Yeni pozda üst kolun dış çizgisi: dirsek `E`den `E2`ye gidince noktalar omuz `S` çevresinde döner ve uzar; omuz
 * başındakiler yerinde kalır (gövdeyle ek yeri bozulmaz).
 */
export function hinge(upper: Pt[], S: Pt, E: Pt, E2: Pt): Pt[] {
  const L = Math.hypot(E[0] - S[0], E[1] - S[1]),
    d = Math.atan2(E2[1] - S[1], E2[0] - S[0]) - Math.atan2(E[1] - S[1], E[0] - S[0]),
    a = Math.atan2(Math.sin(d), Math.cos(d)),
    k = Math.hypot(E2[0] - S[0], E2[1] - S[1]) / L,
    ux = (E[0] - S[0]) / L,
    uy = (E[1] - S[1]) / L;
  return upper.map(([x, y]): Pt => {
    const t = (x - S[0]) * ux + (y - S[1]) * uy,
      v = (y - S[1]) * ux - (x - S[0]) * uy,
      q = Math.max(0, Math.min(1, (t + 12) / (L * 0.5))),
      w = a * q,
      along = t > 0 ? t * k : t,
      dx = along * ux - v * uy,
      dy = along * uy + v * ux;
    return [S[0] + dx * Math.cos(w) - dy * Math.sin(w), S[1] + dx * Math.sin(w) + dy * Math.cos(w)];
  });
}
/** Belden yukarısı satır satır `n` px sağa (eksi: sola) yatar; `foot` satırının altı oynamaz, başta tam pay. */
export function tilt({ d, w }: InkPad, n: number, foot = 290) {
  if (!n) return;
  for (let y = 0; y < foot; y++) {
    const q = Math.round(n * Math.min(1, (foot - y) / 165)),
      row = d.slice(y * w, (y + 1) * w);
    for (let x = 0; x < w; x++) d[y * w + x] = row[x - q] ?? null;
  }
}
/** `o` çevresinde `k` kat büyütme (`Fig.bend`): bize uzanan el */
export const zoom =
  ([ox, oy]: Pt, k: number) =>
  (x: number, y: number): Pt => [ox + (x - ox) / k, oy + (y - oy) / k];
/** bir tuvalin (`at` = [104, 1]) dolu piksellerini boydan tuvale taşır; `keep` hangi pikselin geleceği */
export function lay(
  g: Fig,
  d: readonly (string | null)[],
  w: number,
  [sx, sy]: Pt = [0, 0],
  keep: (u: number, y: number) => boolean = () => true,
) {
  const dx = CANVAS.at[0] - 104,
    dy = TOP - 1;
  d.forEach((c, i) => {
    const x = i % w,
      y = (i - x) / w;
    if (c && keep(x - 104, y + dy)) g.pad.px(c, x + dx + sx, y + dy + sy);
  });
}

// ---------- Mahmut
const PANT: Cloth = { base: '#434c63', sh: '#2b3145', hi: '#66718f', rim: P.rim },
  SHIRT: Cloth = { base: P.shirt, sh: P.shirtSh, hi: P.shirtHi, rim: P.rim },
  SHOE = { base: '#8f5429', sh: '#5c3216', hi: '#c68346', sole: '#2c1a12' },
  BELT = { base: '#5d3a22', sh: '#3b2414', hi: '#8f5f38' };
/** taban satırı (tuvalde) */
export const MAHMUT_SOLE = 532;
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const MAHMUT_FEET: [number, number, number][] = [
  [-29, 0, 20],
  [52, -3, 25],
];

// ---------- duruş: ağırlık sol bacakta; kalça sola kayar ve o yanda yükselir, omuz ters yöne eğilir
const HIP = -5,
  PELVIS = 0.035,
  SHOULDER = -0.02,
  BODY = sway(
    (y) => HIP * ease(y, 160, 262),
    (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 170, 270),
  ),
  STAND = sway(
    (y) => HIP + 9 * ease(y, 300, 500),
    (y) => PELVIS * (1 - ease(y, 290, 380)),
  ),
  LOOSE = sway(
    (y) => HIP + 7 * ease(y, 300, 500) + 3 * Math.sin(Math.PI * ease(y, 300, 510)),
    (y) => PELVIS * (1 - ease(y, 290, 380)),
  );

function shoe(g: Fig, foot: 'stand' | 'loose') {
  if (foot === 'stand') return standShoe(g);
  const b = soft(
    [28, 500],
    [27, 512],
    [27, 522],
    [32, 529],
    [68, 529],
    [79, 527],
    [79, 519],
    [70, 512],
    [62, 506],
    [56, 498],
  );
  g.shape(b, SHOE.base, [
    [SHOE.sh, lee(b, 5, 5)],
    [SHOE.hi, soft([50, 507], [59, 509], [69, 515], [66, 517], [55, 512])],
    [P.rim, both(lee(b, 2), (_, y) => y < 523)],
    [SHOE.sole, (_, y) => y > 526],
  ]);
  g.spot(limb(0.8, [46, 510], [50, 515], [51, 524]), SHOE.sh);
}
function standShoe(g: Fig) {
  const a = soft(
    [-43, 500],
    [-45, 510],
    [-50, 519],
    [-50, 529],
    [-43, 532],
    [-17, 532],
    [-10, 529],
    [-9, 517],
    [-12, 500],
  );
  g.shape(a, SHOE.base, [
    [SHOE.sh, lee(a, 7, 4)],
    [SHOE.hi, soft([-41, 514], [-34, 512], [-36, 519], [-44, 523], [-45, 519])],
    [SHOE.sole, (_, y) => y > 528.6],
  ]);
  g.spot(limb(0.8, [-45, 518], [-30, 514], [-13, 518]), SHOE.sh);
}
function trousers(g: Fig) {
  g.bend = LOOSE;
  trouser(
    g,
    [
      [2, 282],
      [4, 312],
      [8, 350],
      [14, 396],
      [20, 440],
      [25, 482],
      [27, 506],
      [30, 512],
    ],
    [
      [56, 276],
      [62, 300],
      [63, 330],
      [61, 366],
      [60, 402],
      [61, 440],
      [63, 480],
      [63, 502],
      [58, 508],
    ],
    PANT,
    [
      [PANT.hi, limb(0.9, [30, 316], [35, 372], [40, 430], [43, 494])],
      [PANT.sh, limb(1, [58, 396], [46, 404], [33, 406])],
      [PANT.sh, limb(0.9, [59, 410], [50, 415], [42, 416])],
      [PANT.sh, soft([28, 488], [42, 495], [62, 489], [62, 493], [43, 501], [28, 493])],
      [PANT.sh, limb(0.9, [8, 318], [20, 312], [30, 303])],
    ],
    2.4,
  );
  g.bend = STAND;
  trouser(
    g,
    [
      [-60, 276],
      [-65, 300],
      [-64, 330],
      [-59, 366],
      [-53, 402],
      [-49, 440],
      [-47, 480],
      [-47, 504],
      [-44, 512],
    ],
    [
      [2, 282],
      [3, 312],
      [-1, 350],
      [-7, 396],
      [-10, 440],
      [-10, 480],
      [-9, 506],
      [-12, 513],
    ],
    PANT,
    [
      [PANT.hi, limb(0.9, [-36, 316], [-34, 372], [-31, 430], [-29, 497])],
      [PANT.sh, limb(1, [-9, 396], [-19, 404], [-31, 406])],
      [PANT.sh, limb(0.9, [-11, 411], [-19, 416], [-27, 416])],
      [PANT.sh, soft([-46, 490], [-28, 498], [-10, 491], [-10, 495], [-28, 503], [-46, 495])],
      [PANT.sh, limb(0.9, [-4, 316], [-16, 311], [-26, 302])],
    ],
  );
  // cep ağızları ve fermuar payı
  g.cut(0.6, [-59, 296], [-51, 284]);
  g.cut(0.6, [56, 294], [47, 283]);
  g.spot(limb(0.9, [2, 286], [4, 300], [1, 310]), PANT.sh);
}
/** gömlek: omuzdan göbeğe tek kütle, kemerin içine girer; açık yaka, patlet, cep ve kalem */
function shirt(g: Fig) {
  g.shape(poly([-24, 103], [24, 103], [25, 127], [0, 157], [-25, 127]), P.skinSh, [
    [P.skin, poly([-28, 124], [-14, 126], [-4, 157], [-28, 157])],
    [P.skin, poly([5, 132], [17, 127], [2, 157], [-4, 157])],
  ]);
  // kemer önce: göbek üstüne iner
  const belt = soft([-60, 272], [0, 279], [57, 272], [58, 283], [0, 291], [-61, 283]);
  g.shape(belt, BELT.base, [
    [BELT.sh, lee(belt, 0, 4)],
    [BELT.sh, (u) => u > 34],
    [BELT.hi, both((u) => u < -20 && u > -52, limb(0.8, [-58, 279], [0, 286]))],
  ]);
  g.shape(poly([-10, 278], [8, 278], [8, 292], [-10, 292]), '#d9b45a', [
    ['#96722c', poly([-10, 289], [5, 289], [5, 276], [9, 276], [9, 294], [-10, 294])],
    [BELT.sh, poly([-6, 282], [3, 282], [3, 288], [-6, 288])],
  ]);
  const m = soft(
    [-16, 146],
    [-27, 124],
    [-40, 128],
    [-58, 136],
    [-66, 150],
    [-62, 176],
    [-63, 200],
    [-69, 222],
    [-71, 242],
    [-68, 260],
    [-60, 273],
    [-34, 281],
    [-2, 283],
    [30, 281],
    [55, 273],
    [64, 260],
    [68, 242],
    [67, 222],
    [61, 200],
    [60, 176],
    [66, 150],
    [58, 136],
    [40, 128],
    [27, 124],
    [16, 146],
    [0, 155],
  );
  g.shape(m, P.shirt, [
    // hacim: ışık sol üstte, gölge sağda ve göbeğin altında tek yay
    [
      P.shirtSh,
      soft(
        [48, 150],
        [80, 150],
        [80, 290],
        [-30, 290],
        [-4, 277],
        [26, 268],
        [46, 248],
        [52, 222],
        [48, 190],
      ),
    ],
    [P.shirtSh, soft([-80, 250], [-62, 262], [-40, 273], [-6, 277], [-6, 292], [-80, 292])],
    // göğüs altı, kolun altındaki gölge
    [P.shirtSh, soft([-66, 170], [-54, 176], [-48, 196], [-54, 206], [-66, 200])],
    [P.shirtHi, soft([-13, 204], [-8, 206], [-9, 222], [-11, 240], [-15, 238], [-15, 220])],
    [P.shirtHi, soft([-50, 141], [-36, 134], [-30, 138], [-40, 146], [-50, 152])],
    [P.rim, both(lee(m, 2.4, -0.6), (u, y) => u > 40 && y > 200)],
  ]);
  // patlet göbeğin üstünden hafif kavisle iner
  const lane = soft(
    [-5, 154],
    [1, 151],
    [7, 154],
    [9, 190],
    [10, 226],
    [8, 256],
    [5, 282],
    [-6, 282],
    [-4, 256],
    [-2, 226],
    [-3, 190],
  );
  g.shape(
    lane,
    P.shirt,
    [
      [P.shirtHi, both(lane, lee(lane, -2.6))],
      [P.shirtSh, both(lane, (_, y) => y > 268)],
    ],
    1,
  );
  for (const [x, y] of [
    [2, 172],
    [3.6, 198],
    [4.4, 224],
    [3.4, 250],
  ]) {
    g.shape(inOval(x, y, 2.1, 2.1), P.collar, [], 1);
    // iliğin iki yanında kısa gergin kıvrım
    if (y > 190) {
      g.spot(limb(0.8, [x - 8, y + 1], [x - 19, y - 2]), P.shirtSh, [P.shirt, P.shirtHi]);
      g.spot(limb(0.8, [x + 9, y + 1], [x + 19, y - 2]), P.shirtSh, [P.shirt, P.shirtHi]);
    }
  }
  // cep ve kalem
  g.shape(poly([32, 156], [37, 156], [37, 172], [32, 172]), P.pen, [[P.penSh, (u) => u > 34.6]], 1);
  g.shape(
    poly([22, 166], [45, 165], [46, 184], [34, 190], [23, 185]),
    P.shirt,
    [
      [P.shirtSh, poly([40, 160], [50, 160], [50, 196], [40, 196])],
      [P.shirtHi, poly([20, 164], [40, 164], [40, 169], [20, 169])],
    ],
    1,
  );
  const flap: Pt[] = [
    [23, 117],
    [35, 127],
    [30, 149],
    [4, 154],
    [16, 137],
  ];
  g.shape(poly(...flap.map(([u, y]): Pt => [-u, y])), P.collar, [
    [P.collarSh, poly([-34, 157], [-34, 141], [-24, 144], [-6, 149], [-2, 157])],
  ]);
  g.shape(poly(...flap), P.collarSh, [
    [P.collar, poly([22, 115], [28, 120], [21, 139], [10, 152], [2, 156], [16, 137])],
  ]);
}

/** Katlı gazete (yazı yok: bant, manşet çizgisi, grafik, sütun); `f` orta noktası. `back`: açılınca görünen arka sayfa */
const PAGE = { w: 46, h: 68 };
function page(g: Fig, f: Local, back = false) {
  const { w, h } = PAGE,
    box = (x0: number, y0: number, x1: number, y1: number) =>
      loc(f, (x, y) => x + w / 2 >= x0 && x + w / 2 < x1 && y + h / 2 >= y0 && y + h / 2 < y1);
  if (back) {
    // bant yok: üstte büyük fotoğraf (gri dağ çizgisi), altta iki sütun
    g.shape(box(0, 0, w, h), P.paper, [
      [P.paperSh, any(box(w - 9, 0, w, h), box(0, h - 2.4, w, h))],
      [P.head, box(4, 5, w - 11, 27)],
      [P.paperSh, box(5.4, 6.4, w - 12.4, 25.6)],
      [
        P.line,
        loc(f, (x, y) => y + h / 2 < 25.6 && y + h / 2 > 12 + Math.abs(((x + 60) % 17) - 8.5) && x < 11),
      ],
      [P.head, any(box(4, 31, w - 11, 34), box(4, 36, w * 0.5, 38.6))],
      [
        P.line,
        any(
          ...[43, 48, 53, 58, 63].flatMap((y, i) => [
            box(4, y, 18 - (i % 2) * 3, y + 1.8),
            box(21, y, w - 12 - (i % 3) * 3, y + 1.8),
          ]),
        ),
      ],
    ]);
    return;
  }
  // katın arka yaprağı
  g.shape(box(3, -3, w + 2.6, h - 3), P.paperSh);
  g.shape(box(0, 0, w, h), P.paper, [
    [P.paperSh, any(box(w - 4, 0, w, h), box(0, h - 2.4, w, h))],
    [P.banner, box(5, 5, w - 6, 11)],
    [P.head, any(box(5, 14, w - 9, 17.6), box(5, 20, w * 0.62, 23))],
    [
      P.line,
      any(
        ...[28, 33, 38, 43, 48, 53, 58, 63].map((y, i) =>
          box(5, y, y < 48 ? 19 : w - (i % 3 ? 7 : 14), y + 1.8),
        ),
      ),
    ],
    [P.head, box(22, 27, w - 6, 45)],
    [P.paperSh, box(23.4, 28.4, w - 7.4, 43.6)],
    [P.head, any(...[0, 1, 2].map((i) => box(25.4 + i * 4.4, 31 + i * 3.4, 28 + i * 4.4, 43.6)))],
  ]);
}

// ---------- eller (px): dört parmak birden 28 px, öbür erkek personalarla aynı boy
export interface Skin {
  skin: string;
  skinSh: string;
  skinHi: string;
}
/** parmak: ucun x'i, kökün ve ucun y'si, kök ve uç yarıçapı */
const DIGITS = [
  [13, 0, 1.2, 3.3, 2.6],
  [16.4, 7.4, 7.8, 3.3, 2.6],
  [15.2, 14.8, 14.6, 3.2, 2.5],
  [11, 21.8, 21, 2.9, 2.3],
];
/**
 * Kenarı ya da ipi saran el: aya dışarıda, bilek altta (`wrist`), dört parmak önde üst üste; dış kontur kalın, araları
 * 1 px. `s` = 1 soldan, −1 sağdan sarar; `tap` işaret parmağının kalkması (0–1).
 */
export function clasp(g: Fig, f: Local, s: 1 | -1, c: Skin, reach = 1, tap = 0) {
  const S = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * s, y]);
  const palm = loc(
    f,
    soft(
      ...S([
        [-5, 1],
        [2, 1],
        [6, 24],
        [4, 31],
        [2, 42],
        [-15, 42],
        [-14, 31],
        [-13.4, 18],
        [-10, 4],
      ]),
    ),
  );
  g.shape(palm, c.skin, [
    [c.skinSh, loc(f, (x, y) => y > 27 + x * s * 0.3 || (s < 0 && x > 9))],
    [c.skinHi, loc(f, inOval(-9 * s, 14, 1.4, 5))],
  ]);
  const all = DIGITS.map(([x, y, low, ra, rb], i) => ({ x, y, v: i ? low : low - 6 * tap, ra, rb })).map(
    ({ x, y, v, ra, rb }) => ({
      x: x * reach * s,
      v,
      m: loc(
        f,
        taper(
          [
            [-4 * s, y],
            [x * 0.5 * reach * s, y - 0.5 + (v < -2 ? v * 0.7 : 0)],
            [x * reach * s, v],
          ],
          ra,
          rb,
        ),
      ),
    }),
  );
  g.shape(any(...all.map((q) => q.m)), c.skin);
  for (const { x, v, m } of all)
    g.shape(
      m,
      c.skin,
      [
        [c.skinSh, loc(f, (u, q) => q > v + 1 || (u - x) * s > 1.4)],
        [c.skinHi, loc(f, inOval(x * 0.42, v - 1.4, 2.4, 0.9))],
      ],
      1,
    );
}
/** bileğin ucu: kol ağzı buraya oturur */
export const wrist = (f: Local, s: 1 | -1): Pt => out(f, [-6 * s, 37]);
/** ipi üstten tutan başparmak: ayadan çıkar, işaret parmağının üstüne kapanır */
export function thumb(g: Fig, f: Local, s: 1 | -1, c: Skin) {
  const m = loc(
    f,
    taper(
      [
        [-8.4 * s, 10],
        [-5 * s, -2],
        [1 * s, -5],
        [8 * s, -4.6],
      ],
      4.2,
      2.7,
    ),
  );
  g.shape(m, c.skin, [
    [c.skinSh, lee(m, 0.8, 2)],
    [c.skinHi, loc(f, inOval(6.4 * s, -5.4, 2, 1))],
  ]);
  // kök ayayla birleşir
  g.spot(loc(f, inOval(-8 * s, 12, 3.4, 5)), c.skin, [INK]);
}

const BEAD = ['..lll..', '.lhbbl.', 'lhhbbdl', 'lbbbbdl', 'lbbbddl', '.lbddl.', '..lll..'],
  BKEY = { l: INK, h: P.beadHi, b: P.bead, d: '#a85a12' };
/** Tespihin bir kolu: ip boyunca eşit aralıklı taneler. `by`: alt ucun yana salınması (px) */
function strand(g: Fig, path: Pt[], by: number, y1: number, from = 0) {
  const p: Pt[] = [];
  let rest = from;
  path.slice(1).forEach(([bx, y], i) => {
    const [ax, ay] = path[i],
      L = Math.hypot(bx - ax, y - ay);
    for (; rest <= L; rest += 5.6) p.push([ax + ((bx - ax) * rest) / L, ay + ((y - ay) * rest) / L]);
    rest -= L;
  });
  for (const [x, y] of p)
    g.stamp(x - 3 + by * Math.max(0, (y - path[0][1]) / (y1 - path[0][1])) ** 1.5, y - 3, BEAD, BKEY);
}

/** gazeteyi ve tespihi tutan eller, sonra kollar */
const NEWS: Local = { o: [89, 152], a: 0.1 },
  BEADS: Local = { o: [-42, 168], a: 0.1 },
  CUFF: [string, string] = [P.collar, P.collarSh],
  L: Arm = {
    p: [[-62, 158], [-81, 245], wrist(BEADS, 1)],
    r: [15, 14.5, 11],
    upper: [
      [-50, 146],
      [-60, 142],
      [-70, 147],
      [-77, 161],
      [-83, 190],
      [-91, 221],
      [-95.5, 243],
      [-90, 257],
      [-76, 258],
      [-66, 244],
      [-60, 216],
      [-54, 186],
      [-50, 164],
    ],
    cuff: CUFF,
  },
  R: Arm = {
    p: [[62, 155], [83, 242], wrist(NEWS, -1)],
    r: [15, 14.5, 11],
    upper: [
      [50, 142],
      [60, 138],
      [70, 143],
      [77, 157],
      [83, 186],
      [92, 218],
      [97.5, 240],
      [92, 255],
      [78, 256],
      [67, 242],
      [60, 212],
      [54, 182],
      [50, 160],
    ],
    cuff: CUFF,
    rim: 2.4,
  };

/** Duruş parametreleri; hepsi boşken bekleyişin 0. karesi. İmza hareketi (`stage-mahmut-move.ts`) bunlarla kurulur. */
export interface MahmutStance {
  /** üst gövde aşağı (px) */
  dip?: number;
  /** eğilme: artı sağa, eksi sola (px, başta) */
  lean?: number;
  head?: Pt;
  /** saçın tepesi (px): artı sağa yatar */
  hair?: number;
  face?: Pick<Parameters<typeof mahmutInkPose>[0], 'shut' | 'look' | 'mouth' | 'brow'>;
  /** gazete eli: `k` bize uzanınca büyüme, `open` arka sayfanın açılma payı (0–1), `curl` ucunun kıvrımı (px) */
  news?: { f: Local; elbow: Pt; k?: number; open?: number; curl?: number };
  /** tespih eli; `spin` verilirse tespih parmağın çevresinde o açıda döner (rad), yoksa sarkar */
  beads?: { f?: Local; elbow?: Pt; by?: number; pull?: number; spin?: number };
  /** en arkada (figürden önce) · gövdenin önünde, kolların ve başın arkasında · en önde */
  behind?(g: Fig): void;
  under?(g: Fig): void;
  over?(g: Fig): void;
}
/** Dönen tespih: parmaktan `a` yönüne gergin, iki kolu hafif açık; püskül en uçta. `front` öndeki kol */
function whirl(g: Fig, [x, y]: Pt, a: number, front: boolean) {
  const c = Math.cos(a),
    n = Math.sin(a),
    at = (t: number, v: number): Pt => [x + t * c - v * n, y + t * n + v * c],
    s = front ? 1 : -1;
  strand(
    g,
    [
      [2, 0],
      [14, 5.4],
      [30, 7.6],
      [44, 5.6],
      [55, 1.6],
    ].map(([t, v]) => at(t, v * s)),
    0,
    y + 1,
    front ? 0 : 2.8,
  );
  if (!front) return;
  const e: Local = { o: at(58, 0), a: a - Math.PI / 2 };
  g.shape(
    loc(e, poly([-1.6, 0], [1.6, 0], [1.6, 7], [-1.6, 7])),
    P.beadHi,
    [[P.bead, loc(e, (u) => u > 0)]],
    1,
  );
  g.shape(
    loc(e, poly([-1.6, 8.4], [1.6, 8.4], [4, 18], [-4, 18])),
    P.red,
    [[P.redSh, loc(e, (u) => u > 0.8)]],
    1,
  );
}
export function mahmutStance(o: MahmutStance = {}): InkFrame {
  const g = new Fig(),
    dip = o.dip ?? 0,
    { by = 0, pull = 0, spin } = o.beads ?? {},
    bead = o.beads?.f ?? BEADS,
    near: Arm = {
      ...L,
      p: [L.p[0], o.beads?.elbow ?? L.p[1], wrist(bead, 1)],
      upper: o.beads?.elbow ? hinge(L.upper!, L.p[0], L.p[1], o.beads.elbow) : L.upper,
    },
    { f: news, elbow, k = 1, open = 0, curl = 0 } = o.news ?? { f: NEWS, elbow: R.p[1] },
    w = wrist(news, -1),
    far: Arm = {
      ...R,
      p: [R.p[0], elbow, [news.o[0] + (w[0] - news.o[0]) * k, news.o[1] + (w[1] - news.o[1]) * k]],
      r: [R.r[0], R.r[1] * (1 + (k - 1) * 0.35), R.r[2] * (1 + (k - 1) * 0.7)],
      upper: elbow === R.p[1] ? R.upper : hinge(R.upper!, R.p[0], R.p[1], elbow),
    };
  o.behind?.(g);
  g.bend = STAND;
  shoe(g, 'stand');
  g.plant(-60, 0, MAHMUT_SOLE);
  g.bend = LOOSE;
  shoe(g, 'loose');
  g.plant(14, 92, MAHMUT_SOLE - 3);
  trousers(g);
  g.pad.shift = [0, dip];
  g.bend = BODY;
  shirt(g);
  g.bend = null;
  o.under?.(g);
  arm(g, { ...far, only: 'upper' }, SHIRT);
  arm(g, { ...near, only: 'upper' }, SHIRT);
  // baş: onaylı figürün başı, gövdesiz
  let head: (string | null)[] = [];
  mahmutInkPose({
    ...o.face,
    mid: (p) => void p.d.fill(null),
    front: (p) => void (head = p.d.slice()),
  });
  if (o.hair)
    // kısa saç: yalnız tepe satırları kayar, alın çizgisi yerinde
    for (let y = 0; y < 50; y++) {
      const q = Math.round(o.hair * ((50 - y) / 24) ** 1.6),
        row = head.slice(y * 240, (y + 1) * 240);
      for (let x = 0; x < 240; x++) head[y * 240 + x] = row[x - q] ?? null;
    }
  const [hx, hy] = o.head ?? [0, 0];
  lay(g, head, 240, [hx, dip + hy]);
  // gazete sağ kenarından tutulur, başparmak arkada
  const leaf: Local = o.news ? { o: out(news, [-17.3, 7.8]), a: news.a } : { o: [71, 158], a: 0.1 },
    near2far = zoom(news.o, k);
  if (open > 0) {
    // arka sayfa katın kenarından açılır; ucu kıvrık
    const c = Math.cos(leaf.a),
      n = Math.sin(leaf.a);
    g.bend = (x0, y0) => {
      const [x, y] = near2far(x0, y0),
        dx = x - leaf.o[0],
        dy = y - leaf.o[1],
        u = dx * c + dy * n,
        q = (-PAGE.w / 2 - u) / open;
      return [PAGE.w / 2 - q, dy * c - dx * n - curl * (q / PAGE.w) ** 2];
    };
    page(g, { o: [0, 0], a: 0 }, true);
    g.bend = null;
  }
  if (k !== 1) g.bend = near2far;
  page(g, leaf);
  clasp(g, news, -1, P);
  g.bend = null;
  arm(g, { ...far, only: 'fore' }, SHIRT);
  // tespih işaret parmağından asılı: bir kolu elin arkasında, öbürü parmakların ve manşetin önünden iner
  const [x, y] = bead.o,
    low = y + 73,
    path = (...p: Pt[]) => p.map(([u, v]): Pt => [x + u, y + v]);
  if (spin !== undefined) {
    const pin = out(bead, [13, -5]);
    whirl(g, pin, spin, false);
    clasp(g, bead, 1, P, 1, 1);
    arm(g, { ...near, only: 'fore' }, SHIRT);
    whirl(g, pin, spin, true);
  } else {
    strand(g, path([13, 24], [16, 40], [15, 56], [9, 69]), by, low, 5.6 * (1 - pull));
    clasp(g, bead, 1, P);
    arm(g, { ...near, only: 'fore' }, SHIRT);
    strand(g, path([5, -1], [4, 24], [2, 46], [3, 60], [6, 72]), by, low, 5.6 * pull);
    // imame ve püskül
    const e = x + 7 + by;
    g.shape(
      poly([e - 1.6, low], [e + 1.6, low], [e + 1.6, low + 7], [e - 1.6, low + 7]),
      P.beadHi,
      [[P.bead, (u) => u > e]],
      1,
    );
    g.shape(
      poly(
        [e - 1.6, low + 9],
        [e + 1.6, low + 9],
        [e + 3.4 + by * 0.4, low + 19],
        [e - 3.4 + by * 0.4, low + 19],
      ),
      P.red,
      [[P.redSh, (u) => u > e + 0.6 + by * 0.2]],
      1,
    );
  }
  thumb(g, bead, 1, P);
  o.over?.(g);
  tilt(g.pad, o.lean ?? 0);
  return stageFrame(g.pad);
}
/**
 * Bekleyiş: `t` 1 nefes (üst gövde 1 px iner), `shut` göz kapalı, `by` tespihin yana salınması (px), `pull` tespihten
 * çekilen pay (0–1 tane)
 */
export const stageMahmut = (t: 0 | 1 = 0, shut = false, by = 0, pull = 0): InkFrame =>
  mahmutStance({ dip: t, face: { shut }, beads: { by, pull } });
/** bekleyiş: nefes, tespihten bir tane çekilir ve ucu salınır, göz kırpma */
export const MAHMUT_IDLE: readonly (() => InkFrame)[] = [
  () => stageMahmut(),
  () => stageMahmut(0, false, 1.4, 0.5),
  () => stageMahmut(1, false, 2.4, 0),
  () => stageMahmut(1, false, -1.4, 0.5),
  () => stageMahmut(0, true),
];
