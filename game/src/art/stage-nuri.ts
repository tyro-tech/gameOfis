import type { Pt } from './cel';
import type { SuitPad } from './mehmet-ink-figure';
import { NURI_INK_PAL as P, nuriPose, nuriTorso, type NuriLook } from './nuri-ink-figure';
import { any, INK, inOval, lee, type InkFrame, type InkPad, type Mask } from './pinar-ink';
import { CANVAS, stageFrame } from './stage-kit';
import {
  both,
  dab,
  digits,
  ink,
  lift,
  limb,
  loc as locOf,
  out,
  poly,
  soft,
  tallPad,
  taper,
  type Loc,
  type Spot,
} from './stage-mehmet';

/**
 * Don Juan Nuri, boydan (kayıt: `stage-look.ts`). Kel baş, bıyık, gömleğin yakası ve zincir onaylı büyük figürden
 * (`nuri-ink-figure.ts`) piksel piksel alınır; pembe ceket, krem pantolon, iki tonlu ayakkabı, kollar, eller ve gül
 * burada. Duruş: ağırlık sol bacakta, öbürü sahnedeymiş gibi yana açık; gül bir elde, öbür el göğsünde. Boy 6,1 baş.
 */
const ROW = 5,
  PANT = { base: '#f3ecd9', sh: '#c9bc9d', hi: '#fffdf4', fold: '#a89a7c' },
  SHOE = { base: '#8f5530', sh: '#5a3018', hi: '#d39a66', toe: '#f3ecd9', toeSh: '#c9bc9d' };
/** yaka, açık göğüs ve zincir: büyük figürden aynen */
const VEE = poly(
  [-21, 98],
  [21, 98],
  [21, 114],
  [31, 121],
  [46, 147],
  [25, 163],
  [4, 193],
  [-4, 193],
  [-25, 163],
  [-46, 147],
  [-31, 121],
  [-21, 114],
);

// ---------- bacaklar
function shoes(pad: InkPad) {
  // açık bacağın ayağı: burnu yana, sahneye dönük
  const b = soft(
    [48, 528],
    [47, 545],
    [50, 552],
    [70, 554],
    [90, 554.6],
    [101, 552],
    [102, 546],
    [94, 540],
    [84, 535],
    [78, 526],
  );
  ink(pad, b, SHOE.base, [
    [SHOE.sh, lee(b, 5, 6)],
    [SHOE.toe, both(b, soft([86, 536], [81, 546], [83, 556], [110, 556], [110, 538]))],
    [SHOE.toeSh, both(b, soft([88, 548], [106, 546], [108, 556], [84, 556]))],
    [SHOE.hi, limb(1, [62, 540], [74, 540], [80, 543])],
    [P.rim, both(lee(b, 1.8, -1), (_, y) => y < 549)],
    ['#2a160c', (_, y) => y > 551.6],
  ]);
  const a = soft(
    [-6, 528],
    [-3, 545],
    [-4, 555],
    [-22, 558],
    [-42, 558],
    [-54, 556],
    [-56.6, 550],
    [-52, 543],
    [-46, 536],
    [-42, 526],
  );
  ink(pad, a, SHOE.base, [
    [SHOE.sh, lee(a, 8, 4)],
    [SHOE.toe, both(a, soft([-60, 538], [-44, 540], [-37, 548], [-38, 560], [-62, 560]))],
    [SHOE.toeSh, both(a, soft([-46, 552], [-38, 546], [-36, 560], [-56, 560]))],
    [SHOE.hi, limb(1, [-34, 540], [-28, 543], [-27, 548])],
    [P.rim, both(lee(a, 1.8, 0), (_, y) => y < 553)],
    ['#2a160c', (_, y) => y > 555.4],
  ]);
}
function trousers(pad: InkPad) {
  const r = soft(
    [-4, 246],
    [36, 246],
    [46, 280],
    [55, 325],
    [59, 375],
    [62, 420],
    [67, 465],
    [76, 512],
    [83, 535],
    [66, 541],
    [45, 540],
    [41, 512],
    [33, 465],
    [25, 420],
    [15, 375],
    [5, 330],
    [-2, 300],
  );
  ink(pad, r, PANT.base, [
    [PANT.sh, lee(r, 12, 0)],
    [PANT.hi, limb(1.2, [27, 320], [38, 400], [47, 460], [59, 530])],
    [PANT.sh, soft([4, 304], [20, 316], [40, 318], [20, 324], [8, 332])],
    [PANT.fold, limb(0.8, [60, 424], [50, 430], [40, 430])],
    [PANT.sh, soft([42, 516], [58, 526], [76, 519], [78, 524], [58, 533], [43, 523])],
    [P.rim, both(lee(r, 2, 0), (u, y) => u > 40 && y > 306)],
  ]);
  const l = soft(
    [-36, 246],
    [4, 246],
    [2, 300],
    [-3, 335],
    [-7, 380],
    [-10, 425],
    [-8, 470],
    [-4, 515],
    [-1.4, 540],
    [-24, 546],
    [-49, 541],
    [-47, 515],
    [-45, 470],
    [-47, 425],
    [-51, 380],
    [-53, 335],
    [-46, 285],
  );
  ink(pad, l, PANT.base, [
    [PANT.sh, lee(l, 9, 0)],
    [PANT.hi, limb(1.2, [-29, 316], [-31, 400], [-29, 460], [-27, 536])],
    [PANT.fold, limb(0.8, [-12, 428], [-22, 434], [-32, 434])],
    [PANT.sh, soft([-42, 520], [-24, 530], [-7, 521], [-6, 526], [-24, 537], [-43, 526])],
  ]);
  // kemer: ince, altın tokalı
  const belt = soft([-37, 241], [0, 243], [37, 241], [37, 250], [0, 252], [-37, 250]);
  ink(pad, belt, SHOE.base, [[SHOE.sh, (u, y) => y > 247 || u > 24]]);
  ink(pad, poly([-6, 240], [7, 240], [7, 253], [-6, 253]), P.gold, [
    [SHOE.sh, poly([-3, 243], [4, 243], [4, 250], [-3, 250])],
    [P.goldHi, (u, y) => u < -3.6 && y < 246],
  ]);
}

// ---------- ceket
/** `flare`: önü açık eteğin uçları yana savrulur (px) */
function jacket(pad: InkPad, flare = 0) {
  // gömleğin yakadan aşağısı
  ink(pad, poly([-22, 150], [22, 150], [16, 244], [-16, 244]), P.collar, [
    [P.collarSh, (u) => u > 5],
    [P.collarSh, limb(0.7, [0, 186], [0, 244])],
  ]);
  for (const s of [-1, 1] as const) {
    const S = (...p: Pt[]) => p.map(([u, y]): Pt => [-u * s, y]),
      m = soft(
        ...S(
          [-14, 124],
          [-30, 130],
          [-47, 134],
          [-56, 141],
          [-54, 170],
          [-51, 200],
          [-44, 232],
          [-47 - flare * 0.3, 262],
          [-55 - flare, 296 - flare * 0.7],
          [-54 - flare, 304 - flare * 0.6],
          [-36 - flare * 0.9, 310 - flare * 0.1],
          [-23 - flare * 0.7, 304],
          [-14 - flare * 0.2, 270],
          [-3, 234],
          [-2, 218],
          [-10, 180],
        ),
      );
    ink(pad, m, P.pink, [
      [
        P.pinkSh,
        s > 0
          ? soft([34, 140], [62, 140], [62, 320], [38, 320], [32, 280], [26, 234], [34, 196])
          : soft([-60, 160], [-49, 180], [-40, 230], [-43, 270], [-44, 312], [-64, 312]),
      ],
      ...(s < 0
        ? ([[P.pinkHi, soft([-33, 184], [-29, 184], [-25, 220], [-28, 250], [-32, 220])]] as Spot[])
        : []),
      // düğmenin çektiği iki kırışık
      [P.pinkSh, limb(0.9, ...S([-8, 230], [-20, 224], [-30, 225]))],
      [P.pinkSh, limb(0.9, ...S([-9, 236], [-20, 240], [-28, 247]))],
      ...(s > 0 ? ([[P.rim, both(lee(m, 2.2, 0), (u, y) => u > 40 && y > 236)]] as Spot[]) : []),
    ]);
    // cep kapağı
    ink(
      pad,
      poly(...S([-46, 266], [-25, 262], [-24, 270], [-47, 275])),
      s < 0 ? P.pink : P.pinkSh,
      [[P.pinkHi, (_, y) => s < 0 && y < 267]],
      1,
    );
    // geniş yaka
    const l = poly(
      ...S([-30, 128], [-47, 158], [-36, 165], [-41, 172], [-2, 226], [-3, 208], [-12, 180], [-20, 150]),
    );
    ink(pad, l, s < 0 ? P.pinkHi : P.pink, [
      [s < 0 ? P.pink : P.pinkSh, lee(l, s < 0 ? 3 : 5, s < 0 ? -2 : 3)],
    ]);
  }
  ink(pad, inOval(0, 231, 3, 3), P.gold, [[P.goldHi, inOval(-0.8, 230, 1.2, 1.1)]], 1);
}

// ---------- kollar
const loc = locOf;
/** yerel şekil `k` kat büyür (bize yaklaşan el ve gül) */
const near = (k: number, m: Mask): Mask => (k === 1 ? m : (x, y) => m(x / k, y / k));
function upper(pad: InkPad, m: Mask, s: 1 | -1, ...hi: Pt[]) {
  ink(pad, m, P.pink, [
    [P.pinkSh, lee(m, s > 0 ? 10 : 7, 2)],
    [P.pinkHi, both(m, limb(s < 0 ? 2.4 : 1.4, ...hi))],
    ...(s > 0 ? ([[P.rim, lee(m, 2.2, 0)]] as Spot[]) : []),
  ]);
}
/** `k`: bize yaklaşan elin büyümesi */
function fore(pad: InkPad, e: Pt, f: Loc, re: number, rim: boolean, k = 1) {
  const w = out(f, [-15 * k, 0]),
    m = taper(
      [e[0], e[1], re],
      [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2, re - 1 + (k - 1) * 4],
      [...w, 10.6 * k],
    ),
    end = both(
      m,
      loc(f, (x) => x < -11 * k),
    ),
    cuff = loc(f, near(k, poly([-13, -9.2], [-5.6, -8.4], [-5.6, 8.4], [-13, 9.2])));
  ink(pad, cuff, P.collar, [[P.collarSh, rim ? lee(cuff, 1, 5) : lee(cuff, 5, 1)]]);
  ink(pad, end, P.pink, [
    [P.pinkSh, lee(m, 6, 5)],
    [P.pinkHi, (x, y) => m(x - 2.4, y - 2) && !m(x - 4.8, y - 4)],
    ...(rim ? ([[P.rim, both(lee(m, 2.2, 0), (x) => x > 78)]] as Spot[]) : []),
  ]);
}
/** Göğsündeki el: sırtı bize, dört parmak bitişik ve gevşek, başparmak üstte açık. */
function heart(pad: InkPad, lifted: number, lean = 0) {
  const f: Loc = { o: [45, 211], a: -2.66, s: -1 };
  const th = loc(f, taper([4, -5, 4.2], [16, -15, 3.7], [26, -21, 2.9]));
  ink(pad, th, P.skin, [[P.skinSh, lee(th, 1, 2.4)]]);
  digits(
    pad,
    [
      [-9.2, 45, -11],
      [-3, 50, -3.4 - lifted],
      [3.2, 49, 3.6],
      [9, 43, 10.4],
    ].map(([y, tip, ty]) => loc(f, taper([20, y, 3.6], [34, y * 1.04, 3.4], [tip, ty, 2.7]))),
    P,
    0.8,
    2,
  );
  const b = loc(
    f,
    soft([-9, -7.4], [6, -9.4], [18, -12.8], [26, -11], [27, 9], [20, 13], [6, 10], [-9, 7.6]),
  );
  ink(pad, b, P.skin, [
    [P.skinSh, lee(b, 0, 5)],
    [P.skinHi, loc(f, soft([5, -5], [14, -7.6], [20, -6.6], [12, -3]))],
  ]);
  dab(pad, loc(f, poly([17, -11.4], [30, -10], [30, 10], [18, 11.4])), P.skin, [INK]);
  for (const y of [-6.2, 0, 6.2]) dab(pad, loc(f, limb(0.6, [25, y], [32, y])), INK, [P.skin, P.skinSh]);
  const u = 87 - lean * 0.85;
  fore(pad, [u, 238], f, 14.4, true);
  dab(pad, limb(6, [u + 1, 238], [u - 2, 230]), P.pinkSh, [INK]);
}
/** Gül: `at` goncanın ortası, `end` sapın ucu (büyük figürdeki gülün aynısı). */
function rose(pad: InkPad, at: Pt, end: Pt, k = 1) {
  const f: Loc = { o: at, a: -Math.atan2(end[0] - at[0], end[1] - at[1]) },
    n = Math.hypot(end[0] - at[0], end[1] - at[1]) / k,
    loc = (q: Loc, m: Mask) => locOf(q, near(k, m)),
    stem = loc(f, limb(1.6, [0, 9], [1.4, n * 0.55], [0, n])),
    leaf = loc(
      f,
      soft([1, n * 0.42], [6, n * 0.33], [13, n * 0.29], [18, n * 0.24], [15, n * 0.38], [8, n * 0.44]),
    ),
    bloom = loc(
      f,
      any(
        inOval(0, -1, 13, 12),
        inOval(-8, -4, 7.6, 8.6),
        inOval(8, -4, 7.6, 8.6),
        inOval(-5, 6, 8.4, 7),
        inOval(5.4, 6, 8.4, 7),
        inOval(0, -9.6, 8, 5.4),
      ),
    ),
    fold = (...p: Pt[]) => dab(pad, both(bloom, loc(f, limb(0.62, ...p))), INK);
  ink(pad, stem, P.stem, [[P.stemSh, lee(stem, 1.4, 0.4)]]);
  ink(pad, leaf, P.stem, [[P.stemSh, loc(f, (x, y) => y > n * 0.36 - (x - 8) * 0.8)]]);
  ink(
    pad,
    loc(f, poly([-10, 10], [0, 7], [10, 10], [7, 15], [3, 13.4], [0, 18], [-3, 13.4], [-7, 15])),
    P.stem,
  );
  ink(pad, bloom, P.rose, [
    [
      P.roseSh,
      any(
        lee(bloom, 4.4, 3.6),
        loc(
          f,
          both(inOval(0, -4.4, 6.4, 5.4), (x, y) => y > -6 || x > 1),
        ),
      ),
    ],
    [
      P.roseHi,
      loc(
        f,
        any(
          soft([-14, -6], [-11, -11], [-6, -10.6], [-9, -6], [-12, -1]),
          soft([-10, 5], [-6, 3.6], [-3, 6], [-7, 8.6]),
        ),
      ),
    ],
  ]);
  fold(
    [-3, -4],
    [0, -6],
    [3, -4.4],
    [2, -1.6],
    [-2.6, -1.4],
    [-6, -4],
    [-4.6, -8.4],
    [1, -10],
    [6.4, -7.4],
    [6.6, -1.6],
    [2, 1.8],
  );
  fold([-15, -1], [-9, 0.6], [-4, 4.6], [-1, 10]);
  fold([15, -2], [9.4, 0], [4, 4], [-3, 5]);
}
/**
 * Gülü tutan el, avuç tarafı sahneye: sap işaret parmağının önünden, başparmağın altından geçer ve avuçta biter; öbür üç
 * parmak gevşekçe kapanır. `tilt` gülün başını yatırır (px); `g` başka tutuş.
 */
export interface RoseGrip {
  /** bilek (+x parmaklara) ve dirsek */
  f: Loc;
  e: Pt;
  /** goncanın ortası; yoksa sap parmakların arasında `spin` radyan döner (0 yukarı) */
  at?: Pt;
  spin?: number;
  /** bize yaklaşır: el ve gül büyür */
  k?: number;
}
function roseHand(pad: InkPad, tilt: number, g?: RoseGrip) {
  // yerel: bilek (0, 0), +x parmaklara (yukarı), +y yüz tarafı
  const f: Loc = g?.f ?? { o: [-63, 176], a: -Math.PI / 2 - 0.04 },
    k = g?.k ?? 1,
    pinch = out(f, [31 * k, 8.6 * k]),
    loc = (q: Loc, m: Mask) => locOf(q, near(k, m)),
    s = g?.spin ?? 0,
    arm = (d: number): Pt => [pinch[0] + Math.sin(s) * d * k, pinch[1] - Math.cos(s) * d * k],
    bud: Pt = g ? (g.at ?? arm(50)) : [-64 + tilt, 88],
    tail = g && !g.at ? arm(-26) : out(f, [9 * k, 4.6 * k]);
  // işaret parmağı sapın arkasında, ucu sapa dayanır
  const idx = loc(f, taper([18, -2, 3.8], [33, -4.6, 3.6], [43, -1.4, 2.9]));
  ink(pad, idx, P.skin, [[P.skinSh, lee(idx, 1.4, 0.6)]]);
  const palm = loc(
    f,
    soft([-8, -7], [6, -9.6], [18, -13], [27, -11], [27, 9], [20, 13], [6, 10.6], [-8, 7.4]),
  );
  ink(pad, palm, P.skin, [
    [P.skinSh, lee(palm, 4, 3)],
    [P.skinSh, loc(f, limb(0.7, [4, 3], [13, 5], [19, 3]))],
  ]);
  dab(pad, loc(f, limb(3, [19, 9], [24, 9.6])), P.skin, [INK]);
  rose(pad, bud, tail, k);
  digits(
    pad,
    [-10.2, -4, 2].map((y, i) =>
      loc(f, taper([26 - i * 0.4, y, 3.5], [21, y + 0.6, 3.4], [12 + Math.abs(i - 1), y + 0.8, 2.9])),
    ),
    P,
    1.2,
    1.4,
  );
  // başparmak sapın üstünden işaret parmağına basar
  const th = loc(f, taper([4, 9, 4.4], [16, 13.4, 3.8], [27, 10.4, 3.2], [31, 8.6, 2.5]));
  ink(pad, th, P.skin, [
    [P.skinSh, lee(th, 1.8, 1)],
    [P.skinHi, inOval(pinch[0] - 0.4, pinch[1] + 0.4, 1.5, 1.8)],
  ]);
  dab(pad, loc(f, inOval(4, 6.4, 4.4, 4)), P.skin, [INK]);
  const e: Pt = g?.e ?? [-81, 240];
  fore(pad, e, f, 14.6, false, k);
  dab(pad, limb(6, [e[0] - 1, e[1] + 1], [e[0] + 1, e[1] - 6]), P.pink, [INK]);
}

/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet, göğsündeki el ve ayaklar hep aynı. */
export interface NuriPose extends NuriLook {
  /** gövdenin inişi, omuzun yana kayması; başın ayrıca kayması (px) */
  dip?: number;
  lean?: number;
  nod?: Pt;
  /** gülün başı yana yatar (px) */
  tilt?: number;
  /** göğsündeki orta parmak kalkar (px) */
  tap?: number;
  /** gülü tutan elin başka yeri */
  grip?: RoseGrip;
  /** ceket eteğinin savrulması (px) */
  flare?: number;
  /** gülü tutan elden hemen önce (tuvalde sabit): parlama ve iz gövdenin önünde, gülün arkasında */
  under?(pad: InkPad): void;
}
let bust: SuitPad | null = null;
/** Tek kare. */
export function nuriStand({
  dip = 0,
  lean = 0,
  nod = [0, 0],
  tilt = 0,
  tap = 0,
  grip,
  flare,
  under,
  ...look
}: NuriPose = {}): InkFrame {
  const pad = tallPad(ROW),
    body: Pt = [0, dip],
    top: Pt = [lean, dip],
    // omuz tam, kalça hiç: gövde belden yatar
    warp = lean
      ? (x: number, y: number): Pt => {
          const q = Math.max(0, Math.min(1, (y - 1100) / 1000));
          return [x - (lean / CANVAS.k) * (1 - q * q * (3 - 2 * q)), y];
        }
      : null;
  shoes(pad);
  trousers(pad);
  pad.shift = body;
  pad.warp = warp;
  jacket(pad, flare);
  if (!bust) nuriTorso((bust = tallPad(0)));
  pad.shift = top;
  lift(pad, bust, ROW, VEE);
  pad.shift = body;
  upper(
    pad,
    soft(
      [44, 134],
      [56, 135],
      [67, 141],
      [73, 153],
      [78, 180],
      [88, 210],
      [99, 234],
      [96, 248],
      [84, 251],
      [72, 242],
      [61, 216],
      [55, 190],
      [51, 168],
      [49, 150],
    ),
    1,
    [53, 141],
    [63, 146],
    [66, 156],
  );
  upper(
    pad,
    soft(
      [-44, 134],
      [-56, 135],
      [-67, 141],
      [-73, 153],
      [-78, 180],
      [-86, 210],
      [-95, 236],
      [-93, 250],
      [-81, 255],
      [-69, 246],
      [-59, 216],
      [-55, 190],
      [-51, 168],
      [-49, 150],
    ),
    -1,
    [-50, 139],
    [-61, 143],
    [-67, 154],
    [-71, 176],
  );
  // baş gövdeden ayrı alınır: gövde tuvalin dışına kayar, baş yerinde kalır
  pad.warp = null;
  pad.shift = [top[0] + nod[0], top[1] + nod[1]];
  nuriPose({ body: [900, 0], head: [-900, 0], ...look, front: (p) => lift(pad, p, ROW) });
  pad.shift = top;
  heart(pad, tap, lean);
  pad.shift = [0, 0];
  under?.(pad);
  pad.shift = top;
  roseHand(pad, tilt, grip && { ...grip, e: [grip.e[0] - lean * 0.85, grip.e[1]] });
  return stageFrame(pad);
}
export interface NuriIdle extends NuriLook, Pick<NuriPose, 'tilt' | 'tap'> {
  /** nefes: üst gövde 1 px iner */
  t?: 0 | 1;
}
export const stageNuri = ({ t = 0, ...o }: NuriIdle = {}): InkFrame => nuriStand({ ...o, dip: t });
export const NURI_IDLE: readonly (() => InkFrame)[] = [
  () => stageNuri(),
  () => stageNuri({ tilt: 2 }),
  () => stageNuri({ t: 1, tilt: 3, look: -2 }),
  () => stageNuri({ t: 1, tilt: 1, brow: [2, 7], tap: 2 }),
  () => stageNuri({ eyes: ['shut', 'shut'] }),
];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const NURI_FEET: [number, number, number][] = [
  [-29, 0, 26],
  [75, -4, 27],
];
/** taban satırı (tuvalde) */
export const NURI_SOLE = 558 + ROW;
