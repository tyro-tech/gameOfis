import type { Pt } from './cel';
import { MEHMET_INK_PAL as P, mehmetHead, mehmetPose, mehmetTorso, SuitPad } from './mehmet-ink-figure';
import {
  any,
  INK,
  InkPad,
  inLimb,
  inOval,
  inPoly,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { CANVAS, stageFrame } from './stage-kit';

/**
 * Ajan Mehmet, boydan (kayıt: `stage-look.ts`). Baş, gözlük, kablo, yaka ve kravat onaylı büyük figürden
 * (`mehmet-ink-figure.ts`) piksel piksel alınır; ceketin gövdesi, kollar, eller, pantolon ve ayakkabı burada. Duruş:
 * dimdik ve simetrik (iki ayağa eşit basan tek persona), eller önde, sağ el sol bileği tutar. Boy 6,3 baş: en uzunu.
 *
 * Dosyanın ilk yarısı Erhan ve Nuri'nin de kullandığı piksel koordinatlı araçlardır: u = x − yüz ortası, y = büyük
 * figürün satırı (1 birim = 1 çizim pikseli).
 */
export type Spot = [string, Mask];
const src =
  (m: Mask): Mask =>
  (x, y) =>
    m((x - MID) * CANVAS.k, (y - 44) * CANVAS.k + 1);
export const ink = (pad: InkPad, m: Mask, base: string, spots: Spot[] = [], lw?: number) =>
  void pad.shape(
    src(m),
    base,
    spots.map(([c, f]): Spot => [c, src(f)]),
    lw,
  );
export const dab = (pad: InkPad, m: Mask, c: string, only?: string[]) => void pad.spot(src(m), c, only);
export const poly = (...p: Pt[]) => inPoly(p),
  soft = (...p: Pt[]) => inPoly(smooth(p, 6)),
  limb = (r: number, ...p: Pt[]) => inLimb(p, r),
  both =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.every((f) => f(x, y)),
  mir = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]);
/** düğüm başına kalınlıklı yol: [u, y, yarıçap] */
export type Path = [number, number, number][];
export const taper = (...p: Path): Mask =>
  any(
    ...p.slice(1).map(([bx, by, br], i): Mask => {
      const [ax, ay, ar] = p[i],
        ex = bx - ax,
        ey = by - ay,
        q = ex * ex + ey * ey;
      return (x, y) => {
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / q));
        return Math.hypot(x - ax - ex * t, y - ay - ey * t) <= ar + (br - ar) * t;
      };
    }),
  );
/** yerel çerçeve: `o` merkez, `a` radyan; `s` −1 yerel y aynalı */
export interface Loc {
  o: Pt;
  a: number;
  s?: 1 | -1;
}
export const loc =
    ({ o, a, s = 1 }: Loc, m: Mask): Mask =>
    (x, y) => {
      const dx = x - o[0],
        dy = y - o[1],
        c = Math.cos(a),
        n = Math.sin(a);
      return m(dx * c + dy * n, (dy * c - dx * n) * s);
    },
  out = ({ o, a, s = 1 }: Loc, [x, y]: Pt): Pt => [
    o[0] + x * Math.cos(a) - y * s * Math.sin(a),
    o[1] + x * Math.sin(a) + y * s * Math.cos(a),
  ];
/** boydan tuval: `row` büyük figürün 0. satırının tuvaldeki yeri */
export const tallPad = (row: number) => new SuitPad(CANVAS.w, CANVAS.h, 1, [CANVAS.at[0], row + 1]);
/**
 * Onaylı büyük figürden katman: 240×184 (yüz ortası 104) ya da boydan tuval; maskenin içindeki dolu pikseller olduğu
 * gibi geçer. `row` hedefin 0. satırı.
 */
export function lift(pad: InkPad, from: InkPad, row: number, keep: Mask = () => true) {
  const x0 = from.at[0],
    y0 = from.at[1] - 1;
  from.d.forEach((c, i) => {
    if (!c) return;
    const u = (i % from.w) - x0,
      y = Math.floor(i / from.w) - y0;
    if (keep(u + 0.5, y + 0.5)) pad.px(c, u + CANVAS.at[0] + pad.shift[0], y + row + pad.shift[1]);
  });
}
/** parmaklar yan yana: dış kontur 2 px, aralar 1 px; ucu ve altı gölgede */
export function digits(pad: InkPad, list: Mask[], c: { skin: string; skinSh: string }, dx = 1.2, dy = 1.8) {
  ink(pad, any(...list), c.skin);
  for (const m of list) ink(pad, m, c.skin, [[c.skinSh, lee(m, dx, dy)]], 1);
}

// ---------- Mehmet
const ROW = -14,
  PANT = { base: '#2a3042', sh: '#1c202c', hi: '#4a5470' },
  SHOE = { base: '#2b2f3f', sh: '#1a1c27', hi: '#93a2c6' };
/** yaka açıklığı, gömlek, kravat ve kablo: büyük figürden aynen */
const VEE = any(
  poly(
    [-24, 98],
    [24, 98],
    [26, 122],
    [42, 149],
    [31, 153],
    [38, 159],
    [3, 208],
    [-3, 208],
    [-38, 159],
    [-31, 153],
    [-42, 149],
    [-26, 122],
  ),
);
function shoe(pad: InkPad, s: 1 | -1) {
  const S = (...p: Pt[]) => (s < 0 ? p : mir(p)),
    m = soft(
      ...S(
        [-22, 564],
        [-20, 582],
        [-21, 593],
        [-38, 596],
        [-58, 596.4],
        [-71, 594],
        [-73.6, 588],
        [-68, 581],
        [-61, 574],
        [-56, 564],
      ),
    );
  ink(pad, m, SHOE.base, [
    [SHOE.sh, lee(m, s > 0 ? 9 : 7, 4)],
    // cilalı burun: tek sert parlama, dikiş
    [SHOE.hi, soft(...S([-68, 586], [-62, 580], [-54, 580.6], [-57, 584], [-64, 587.6]))],
    [SHOE.sh, limb(0.7, ...S([-52, 578], [-45, 585], [-44, 592]))],
    [P.edge, both(lee(m, 1.8, 0), (_, y) => y < 591)],
    [INK, (_, y) => y > 593],
  ]);
}
function trouser(pad: InkPad, s: 1 | -1) {
  const S = (...p: Pt[]) => (s < 0 ? p : mir(p)),
    m = soft(
      ...S(
        [-50, 306],
        [-53, 340],
        [-54, 390],
        [-54, 440],
        [-55, 500],
        [-57.6, 545],
        [-60, 573],
        [-42, 578],
        [-21.6, 575],
        [-19.6, 545],
        [-16, 500],
        [-11, 440],
        [-6, 390],
        [-1.4, 340],
        [-1, 306],
      ),
    );
  ink(pad, m, PANT.base, [
    [PANT.sh, lee(m, 10, 0)],
    // jilet gibi ütü
    [PANT.hi, limb(0.95, ...S([-28, 345], [-31, 440], [-37, 530], [-40.6, 574]))],
    // dizde ve ayakkabının üstünde tek kırılma
    [PANT.sh, limb(0.9, ...S([-14, 446], [-24, 452], [-34, 452]))],
    [PANT.sh, soft(...S([-52, 557], [-41, 563], [-26, 557], [-25, 561], [-41, 568], [-53, 561]))],
    s > 0
      ? [P.edge, both(lee(m, 1.9, 0), (u) => u > 40)]
      : [PANT.hi, both(m, (u, y) => !m(u - 1.1, y) && u < -40 && y < 570)],
  ]);
}
/** `flare`: etek uçları yana açılır (px) */
function jacket(pad: InkPad, flare = 0) {
  // önce arkada kalan sol ön, üstüne sağ ön (tek düğme kapalı)
  for (const s of [-1, 1] as const) {
    const S = (...p: Pt[]) => (s < 0 ? p : mir(p)),
      m = soft(
        ...S(
          [-12, 127],
          [-30, 131],
          [-47, 134],
          [-55, 142],
          [-53, 170],
          [-51.6, 205],
          [-47.4, 246],
          [-50 - flare * 0.3, 286],
          [-56 - flare, 326 - flare * 0.6],
          [-54 - flare * 0.8, 331 - flare * 0.4],
          [-30, 334],
        ),
        ...(s < 0
          ? ([
              [4, 334],
              [5, 290],
              [3, 206],
            ] as Pt[])
          : ([
              [10, 334],
              [1, 326],
              [-3.4, 296],
              [-4, 250],
              [-3, 206],
            ] as Pt[])),
      );
    ink(pad, m, P.suit, [
      [
        P.suitSh,
        s > 0
          ? soft([32, 140], [60, 140], [60, 336], [36, 336], [30, 290], [26, 246], [32, 200])
          : soft([-58, 160], [-46, 186], [-40, 246], [-44, 290], [-44, 336], [-60, 336]),
      ],
      // belde oturan kumaşın tek ışığı
      ...(s < 0
        ? ([[P.suitHi, soft([-31, 178], [-27, 178], [-24, 226], [-27, 262], [-30, 226])]] as Spot[])
        : []),
      [P.suitSh, limb(0.9, ...S([-6, 240], [-18, 236], [-28, 238]))],
      [
        P.edge,
        s > 0
          ? both(lee(m, 1.9, 0), (_, y) => y > 262 && y < 327)
          : both(m, (u, y) => !m(u - 1.1, y) && y > 262 && y < 326),
      ],
    ]);
    // cep kapağı
    const f = poly(...S([-46, 276], [-24, 272], [-23.4, 280], [-46.4, 284]));
    ink(pad, f, P.suit, [[s < 0 ? P.suitHi : P.suitSh, (_, y) => y < 276.4 && s < 0]], 1);
  }
  // göğüs cebinde mendil: tek beyaz çizgi
  ink(pad, poly([22, 186], [38, 183], [38, 187], [22, 190]), P.shirt, [[P.shirtSh, (u) => u > 32]], 1);
  for (const y of [222, 246])
    ink(pad, inOval(1, y, 2.5, 2.5), '#11131b', [[P.suitHi, inOval(0.4, y - 0.8, 1.1, 1)]], 1);
}
const ELBOW: Pt = [73, 254];
/** omuzdan dirseğe */
function upper(pad: InkPad, s: 1 | -1) {
  const S = (...p: Pt[]) => (s < 0 ? p : mir(p)),
    m = soft(
      ...S(
        [-44, 134],
        [-56, 135],
        [-67, 140.6],
        [-72.6, 152],
        [-76, 180],
        [-81, 215],
        [-86, 248],
        [-84, 264],
        [-74, 270],
        [-62, 262],
        [-57, 236],
        [-55, 205],
        [-52, 172],
        [-50, 150],
      ),
    );
  ink(pad, m, P.suit, [
    [P.suitSh, lee(m, s > 0 ? 9 : 6, 2)],
    [P.suitHi, limb(1, ...S([-64, 156], [-67, 190], [-72, 236]))],
    [
      P.edge,
      both(
        m,
        limb(s > 0 ? 1.6 : 1.2, ...S([-45, 136.4], [-56, 138], [-65.4, 143], [-70.4, 153], [-73.8, 180])),
      ),
    ],
    ...(s > 0 ? ([[P.edge, both(lee(m, 2, 0), (_, y) => y > 150)]] as Spot[]) : []),
    [P.suitSh, limb(0.9, ...S([-78, 240], [-70, 244], [-62, 242]))],
  ]);
}
/** kalkan kolun üstü: omuz yerinde, dirsek `e`'de */
function lifted(pad: InkPad, e: Pt) {
  const m = taper([57, 149.4, 15.2], [(57 + e[0]) / 2 + 3, (149 + e[1]) / 2 - 2, 14.8], [...e, 14]);
  ink(pad, m, P.suit, [
    [P.suitSh, lee(m, 9, 2)],
    [P.suitHi, limb(1, [62, 160], [(66 + e[0]) / 2, (158 + e[1]) / 2], [e[0] - 3, e[1] - 6])],
    [P.edge, both(m, limb(1.4, [45, 136.4], [56, 136.6], [64, 139.4], [69, 144]))],
    [P.edge, both(lee(m, 2, 0), (_, y) => y > 150)],
  ]);
}
/** dirsekten bileğe; ucunda bir parmak beyaz manşet. `f` bilek (+x parmaklara), `e` dirsek */
function fore(pad: InkPad, s: 1 | -1, f: Loc, e: Pt = [ELBOW[0] * s, ELBOW[1]]) {
  const up = e[1] !== ELBOW[1],
    w = out(f, [-15, 0]),
    m = taper([e[0], e[1], 13.6], [(e[0] + w[0]) / 2 + s * 1.4, (e[1] + w[1]) / 2 + 1.6, 12.6], [...w, 10.2]),
    end = both(
      m,
      loc(f, (x) => x < -11),
    ),
    cuff = loc(f, poly([-13, -8.8], [-6.6, -8], [-6.6, 8], [-13, 8.8]));
  ink(pad, cuff, P.shirt, [[P.shirtSh, loc(f, (_, y) => y > 2.4)]]);
  ink(pad, end, P.suit, [
    [P.suitSh, lee(m, s > 0 ? 3 : 2, 7)],
    [P.suitHi, limb(0.9, [e[0] - s * 2, e[1] - 3], [w[0] + s * 2, w[1] - 3.4])],
    [
      P.edge,
      both(
        m,
        (x, y) => !m(x, y - 1.7),
        (x) => Math.abs(x) < 62,
      ),
    ],
    ...(s > 0 ? ([[P.edge, both(lee(m, 1.8, 0), (x) => x > (up ? 60 : 74))]] as Spot[]) : []),
  ]);
  // dirsek: ön kol üst kolun devamı
  if (up) dab(pad, limb(6, [e[0] + 1, e[1] + 2], [e[0] - 2, e[1] - 5]), P.suitSh, [INK]);
  else dab(pad, limb(6, [s * 74, 256], [s * 70, 250]), s > 0 ? P.suitSh : P.suit, [INK]);
}
/** Gevşek el: sırtı bize, dört parmak içe kıvrık. */
function loose(pad: InkPad, f: Loc, s: 1 | -1, e?: Pt) {
  digits(
    pad,
    [
      taper([18, -8.6, 3.4], [30, -8.8, 3.3], [38, -5.6, 2.8]),
      taper([18, -2.6, 3.5], [32, -2.8, 3.4], [41, 0.4, 2.8]),
      taper([18, 3.6, 3.4], [31, 3.6, 3.3], [39, 6, 2.7]),
      taper([18, 9.4, 3.1], [28, 9.6, 2.9], [34, 11, 2.5]),
    ].map((m) => loc(f, m)),
    P,
  );
  const b = loc(f, soft([-8, -7], [6, -9], [20, -12], [25, -4], [24, 10], [18, 13], [6, 9], [-8, 7]));
  ink(pad, b, P.skin, [[P.skinSh, lee(b, 2, 5)]]);
  dab(pad, loc(f, poly([14, -10], [24, -10], [24, 11], [14, 11])), P.skin, [INK]);
  fore(pad, s, f, e);
}
/** Gözlüğe giden el, avuç tarafı bize: işaret ve orta parmak bitişik uzanır, öbür ikisi başparmağın altında bükük. */
function twoUp(pad: InkPad, f: Loc, e: Pt) {
  digits(
    pad,
    [
      taper([22, -9, 3.4], [38, -9, 3.2], [52, -7.6, 2.6]),
      taper([22, -2.6, 3.4], [40, -2.8, 3.2], [55, -2.4, 2.6]),
    ].map((m) => loc(f, m)),
    P,
  );
  const palm = loc(
    f,
    soft(
      [-8, -7],
      [6, -10.4],
      [18, -13],
      [27, -12],
      [29, -4],
      [28, 7],
      [24, 13],
      [13, 12.6],
      [4, 9],
      [-8, 7],
    ),
  );
  ink(pad, palm, P.skin, [
    [P.skinSh, lee(palm, 3, 3)],
    [P.skinSh, loc(f, limb(0.7, [3, 4], [10, 2], [15, -4]))],
  ]);
  // uzanan iki parmak avuca çizgisiz bağlanır
  dab(pad, loc(f, poly([18, -11], [31, -11], [31, 0], [18, 0])), P.skin, [INK]);
  dab(pad, loc(f, limb(0.6, [26, -5.8], [36, -5.8])), INK, [P.skin, P.skinSh]);
  digits(
    pad,
    [3.8, 9.8].map((y) => loc(f, taper([27, y, 3.5], [20, y + 0.4, 3.4], [13, y - 0.4, 2.9]))),
    P,
    1.2,
    1.4,
  );
  const th = loc(f, taper([5, -8.6, 4], [15, -8.4, 3.6], [21, -1, 3], [21.6, 3.4, 2.6]));
  ink(pad, th, P.skin, [[P.skinSh, lee(th, 1.4, 1.6)]]);
  dab(pad, loc(f, inOval(5, -7, 4.2, 4)), P.skin, [INK]);
  fore(pad, 1, f, e);
}
/** Sağ el sol bileği tutar: tutanın sırtı bize bakar, dört parmak bileği dolanır. */
function hands(pad: InkPad, tap: boolean) {
  const L: Loc = { o: [13, 308], a: 2.36, s: -1 },
    R: Loc = { o: [-18, 299], a: 0.3 };
  // tutulan sol el altta
  loose(pad, L, 1);
  // tutan elin başparmağı bileğin üstünden arkaya geçer
  const th = loc(R, taper([6, -6, 4], [17, -13, 3.6], [28, -14.6, 2.8]));
  ink(pad, th, P.skin, [[P.skinSh, lee(th, 1, 2.6)]]);
  digits(
    pad,
    [0, 1, 2, 3].map((i) => {
      const y = -8.6 + i * 6,
        up = tap && !i ? -4 : 0;
      return loc(
        R,
        taper(
          [20, y, 3.6],
          [33 - Math.abs(i - 1) * 1.2, y + up, 3.4],
          [42 - Math.abs(i - 1.2) * 2.4, y + 2.4 + up, 2.9],
        ),
      );
    }),
    P,
    1.6,
    1.6,
  );
  const rb = loc(R, soft([-8, -7], [6, -9.6], [18, -12.6], [27, -11], [28, 8], [22, 14], [8, 11], [-8, 8]));
  ink(pad, rb, P.skin, [
    [P.skinSh, lee(rb, 1, 5)],
    [P.skinHi, loc(R, soft([4, -6], [14, -8], [20, -7], [12, -4]))],
  ]);
  // parmak kökleri el sırtına çizgisiz bağlanır
  dab(pad, loc(R, poly([17, -11], [30, -9], [30, 9], [18, 11])), P.skin, [INK]);
  for (let i = 0; i < 3; i++)
    dab(pad, loc(R, limb(0.6, [25, -5.6 + i * 6], [31, -5.6 + i * 6])), INK, [P.skin, P.skinSh]);
  fore(pad, -1, R);
}
/** büyük figürün gövdesi, boydan tuvalde (yaka açıklığı buradan alınır); bütün karelerde aynı, bir kez çizilir */
let bust: SuitPad | null = null,
  bare: SuitPad | null = null;
/** baş + yüz hatları: hatlar büyük figürün pozundan, hatsız halinin farkı olarak alınır */
function head(pad: SuitPad, look: { brow?: number; glint?: boolean }) {
  mehmetHead(pad);
  if (!bare) {
    const b = new SuitPad();
    mehmetTorso(b);
    mehmetHead(b);
    bare = b;
  }
  const base = bare.d;
  mehmetPose({
    ...look,
    front(p) {
      p.d.forEach((c, i) => c === base[i] && (p.d[i] = null));
      lift(pad, p, ROW);
    },
  });
}
/** kravatın ucu yana savrulur: yerinde gömlek kalır. `k` 0…1 */
function tie(pad: InkPad, k: number) {
  dab(pad, poly([-8, 147], [8, 147], [9, 190], [0, 206], [-9, 190]), P.shirt, [P.tie, P.tieHi, P.pin, INK]);
  // `q` boyunca konum, `v` yarım en: düğümden sarkar, sonra yana kalkar; yassı kumaş, ucu sivri
  const way = (q: number): Pt => [
      -(30 + 24 * k) * q ** 1.7,
      146 + 44 * q - 40 * k * q * q - 7 * k * Math.sin(q * 4.6) * q,
    ],
    at = (q: number, v: number): Pt => {
      const [x, y] = way(q),
        [a, b] = way(q + 0.02),
        L = Math.hypot(a - x, b - y);
      return [x + ((b - y) / L) * v, y - ((a - x) / L) * v];
    },
    m = soft(
      at(0, -3.4),
      at(0.3, -4.2),
      at(0.62, -5.4),
      at(0.88, -6.8),
      at(1.04, 0),
      at(0.88, 6.4),
      at(0.62, 5),
      at(0.3, 4),
      at(0, 3.4),
    );
  ink(pad, m, P.tieHi, [
    [P.tie, lee(m, 2, 4)],
    [P.edge, limb(0.7, at(0.36, -2.6), at(0.62, -3.6), at(0.86, -4.6))],
    [P.pin, limb(0.9, at(0.24, -4), at(0.24, 4))],
  ]);
}
/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet ve ayaklar hep aynı. */
export interface MehmetPose {
  /** gövdenin inişi; başın ayrıca kayması (px) */
  dip?: number;
  nod?: Pt;
  /** işaret parmağı kalkar */
  tap?: boolean;
  brow?: number;
  glint?: boolean;
  /** sol kol (ekranın sağı) kalkar: `f` bilek, `e` dirsek; `two` iki parmak uzanır. Öbür el önde gevşek kalır */
  arm?: { f: Loc; e: Pt; two?: boolean };
  /** kravatın savrulması 0…1, ceket eteğinin açılması (px) */
  tie?: number;
  flare?: number;
}
/** Tek kare. */
export function mehmetStand(o: MehmetPose = {}): InkFrame {
  const pad = tallPad(ROW),
    up: Pt = [0, o.dip ?? 0];
  for (const s of [-1, 1] as const) shoe(pad, s);
  for (const s of [-1, 1] as const) trouser(pad, s);
  pad.shift = up;
  jacket(pad, o.flare);
  if (!bust) mehmetTorso((bust = tallPad(0)));
  lift(pad, bust, ROW, VEE);
  if (o.tie) tie(pad, o.tie);
  upper(pad, -1);
  if (o.arm) lifted(pad, o.arm.e);
  else upper(pad, 1);
  if (o.nod) pad.shift = [up[0] + o.nod[0], up[1] + o.nod[1]];
  head(pad, o);
  if (o.arm) {
    pad.shift = up;
    loose(pad, { o: [-15, 304], a: 0.74 }, -1);
    const { f, e, two } = o.arm;
    if (two) twoUp(pad, f, e);
    else loose(pad, f, 1, e);
  } else hands(pad, !!o.tap);
  return stageFrame(pad);
}
export interface MehmetIdle extends Pick<MehmetPose, 'tap' | 'brow' | 'glint'> {
  /** nefes: üst gövde 1 px iner */
  t?: 0 | 1;
}
export const stageMehmet = ({ t = 0, ...o }: MehmetIdle = {}): InkFrame => mehmetStand({ ...o, dip: t });
export const MEHMET_IDLE: readonly (() => InkFrame)[] = [
  () => stageMehmet(),
  () => stageMehmet({ tap: true }),
  () => stageMehmet({ t: 1 }),
  () => stageMehmet({ t: 1, brow: 4 }),
  () => stageMehmet({ glint: true }),
];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const MEHMET_FEET: [number, number, number][] = [
  [-45, 0, 24],
  [45, 0, 24],
];
/** taban satırı (tuvalde) */
export const MEHMET_SOLE = 596 + ROW;
