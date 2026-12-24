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
function jacket(pad: InkPad) {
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
          [-50, 286],
          [-56, 326],
          [-54, 331],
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
/** dirsekten bileğe; ucunda bir parmak beyaz manşet. `f` bilek (+x parmaklara) */
function fore(pad: InkPad, s: 1 | -1, f: Loc) {
  const e: Pt = [ELBOW[0] * s, ELBOW[1]],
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
    ...(s > 0 ? ([[P.edge, both(lee(m, 1.8, 0), (x) => x > 74)]] as Spot[]) : []),
  ]);
  // dirsek: ön kol üst kolun devamı
  dab(pad, limb(6, [s * 74, 256], [s * 70, 250]), s > 0 ? P.suitSh : P.suit, [INK]);
}
/** Sağ el sol bileği tutar: tutulan el gevşek, altta; tutanın sırtı bize bakar, dört parmak bileği dolanır. */
function hands(pad: InkPad, tap: boolean) {
  const L: Loc = { o: [13, 308], a: 2.36, s: -1 },
    R: Loc = { o: [-18, 299], a: 0.3 };
  // tutulan sol el: el sırtı + içe kıvrık dört parmak
  digits(
    pad,
    [
      taper([18, -8.6, 3.4], [30, -8.8, 3.3], [38, -5.6, 2.8]),
      taper([18, -2.6, 3.5], [32, -2.8, 3.4], [41, 0.4, 2.8]),
      taper([18, 3.6, 3.4], [31, 3.6, 3.3], [39, 6, 2.7]),
      taper([18, 9.4, 3.1], [28, 9.6, 2.9], [34, 11, 2.5]),
    ].map((m) => loc(L, m)),
    P,
  );
  const lb = loc(L, soft([-8, -7], [6, -9], [20, -12], [25, -4], [24, 10], [18, 13], [6, 9], [-8, 7]));
  ink(pad, lb, P.skin, [[P.skinSh, lee(lb, 2, 5)]]);
  dab(pad, loc(L, poly([14, -10], [24, -10], [24, 11], [14, 11])), P.skin, [INK]);
  fore(pad, 1, L);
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
export interface MehmetIdle {
  /** nefes: üst gövde 1 px iner */
  t?: 0 | 1;
  /** işaret parmağı kalkar */
  tap?: boolean;
  brow?: number;
  glint?: boolean;
}
export function stageMehmet(o: MehmetIdle = {}): InkFrame {
  const pad = tallPad(ROW),
    up: Pt = [0, o.t ?? 0];
  for (const s of [-1, 1] as const) shoe(pad, s);
  for (const s of [-1, 1] as const) trouser(pad, s);
  pad.shift = up;
  jacket(pad);
  if (!bust) mehmetTorso((bust = tallPad(0)));
  lift(pad, bust, ROW, VEE);
  for (const s of [-1, 1] as const) upper(pad, s);
  head(pad, o);
  hands(pad, !!o.tap);
  return stageFrame(pad);
}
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
