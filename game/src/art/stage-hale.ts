import type { Pt } from './cel';
import { HALE_INK_POSES, HALE_PAL as P, haleInkPose } from './hale-ink-figure';
import { limb, loc, poly, taper } from './ibo-ink-figure';
import { INK, InkPad, lee, MID, type InkFrame, type Mask } from './pinar-ink';
import { CANVAS, curve, leg, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Neyse Hale, boydan (kayıt: `stage-look.ts`). Baş, saç, kulaklık, kupa ve onu saran el onaylı büyük figürün kendisinden
 * alınır (`hale-ink-figure.ts` kareleri, tek kaynak); gövde, dize inen hırka, yüksek bel pantolon ve spor ayakkabı
 * burada. Duruş: ağırlık sağ bacakta, kalça o yana düşmüş, el hırkanın cebinde; öbür elde soğumuş kahve. Boy 5,85 baş.
 */
const K = CANVAS.k;
/** çizim pikseli ↔ kaynak birimi: noktalar [eksene uzaklık, tuval satırı] yazılır */
export const px = (p: Pt[]): Pt[] => p.map(([u, r]) => [u / K, (r - 6) / K + 44]),
  U = (x: number) => (x - MID) * K,
  R = (y: number) => (y - 44) * K + 6,
  C = (...p: Pt[]): Mask => curve(...px(p)),
  G = (...p: Pt[]): Mask => poly(...px(p)),
  L = (r: number, ...p: Pt[]): Mask => limb(r / K, ...px(p)),
  /** uca doğru incelen kırık çizgi (kutusunun dışı hemen elenir: çizim süresi) */
  T = (r0: number, r1: number, ...p: Pt[]): Mask => {
    const m = loc({ o: [0, 0], a: 0 }, taper(px(p), r0 / K, r1 / K)),
      w = Math.max(r0, r1) + 1,
      [us, rs] = [0, 1].map((k) => p.map((q) => q[k])),
      [a, b, c, d] = [Math.min(...us) - w, Math.max(...us) + w, Math.min(...rs) - w, Math.max(...rs) + w];
    return (x, y) => U(x) >= a && U(x) <= b && R(y) >= c && R(y) <= d && m(x, y);
  },
  /** şeklin sağ (dx) ve alt (dy) kenarındaki bant */
  edge = (m: Mask, dx: number, dy = 0): Mask => lee(m, dx / K, dy / K);
type Spots = [string, Mask][];

const PANT = { base: '#4b4767', sh: '#302c47', hi: '#747099' },
  TROUSER: ClothTone = { ...PANT, rim: P.rim },
  /** hırkanın içi (arka parça) */
  LINING = '#5a4485',
  SHOE = { base: '#f6f3fb', sh: '#b9b3cf', sole: '#d8d3e6', lace: '#8f88ad' };

// ---------- duruş (kontrapost): kalça basan bacağa (sağ) kayar, omuz ve kalça ters yöne eğilir; şekiller düz çizilir
const ease = (y: number, a: number, b: number) => {
    const t = Math.max(0, Math.min(1, (R(y) - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  HIP = 7 / K,
  SHOULDER = 0.03,
  PELVIS = -0.06,
  bend =
    (dx: (y: number) => number, tilt: (y: number) => number) =>
    (x: number, y: number): Pt => {
      const u = x - MID - dx(y);
      return [u + MID, y - tilt(y) * u];
    },
  BODY = bend(
    (y) => HIP * ease(y, 140, 262),
    (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 160, 250),
  ),
  /** hırka: kalçadan sonra dökülür, etekte eğim söner */
  KNIT = bend(
    (y) => HIP * ease(y, 140, 262) * (1 - 0.35 * ease(y, 290, 390)),
    (y) => SHOULDER + (PELVIS - SHOULDER) * ease(y, 160, 250) * (1 - 0.7 * ease(y, 270, 380)),
  ),
  /** basan ayak başın altına gelir */
  STAND = bend(
    (y) => HIP - (HIP + 5 / K) * ease(y, 270, 520),
    (y) => PELVIS * (1 - ease(y, 290, 390)),
  ),
  /** gevşek bacak dışa açılır, diz öne düşer */
  LOOSE = bend(
    (y) => HIP - (HIP + 15 / K) * ease(y, 270, 510) - (4 / K) * Math.sin(Math.PI * ease(y, 300, 500)),
    (y) => PELVIS * (1 - ease(y, 290, 390)),
  );

// ---------- ayakkabı, pantolon
function shoes(pad: InkPad) {
  // gevşek ayak: dışa (sola) dönük
  pad.warp = LOOSE;
  pad.shape(G([-31, 500], [-13, 500], [-13, 524], [-31, 524]), P.skin, [
    [P.skinSh, (x, y) => U(x) > -20 || R(y) < 511],
  ]);
  const a = C(
    [-33, 517],
    [-24, 521],
    [-12, 517],
    [-9, 524],
    [-9, 534],
    [-12, 538],
    [-40, 538],
    [-56, 537],
    [-58, 531],
    [-50, 525],
    [-40, 521],
  );
  pad.shape(a, SHOE.base, [
    [SHOE.sh, edge(a, 5, 4)],
    [SHOE.sh, L(0.8, [-49, 526], [-46, 533])],
    [P.led, G([-17, 519], [-10, 517], [-10, 525], [-17, 526])],
    [SHOE.sole, (_, y) => R(y) > 533],
    [SHOE.sh, (_, y) => R(y) > 536],
  ]);
  for (const [u, r] of [
    [-36, 521],
    [-40, 523.4],
    [-44, 525.8],
  ])
    pad.spot(L(0.7, [u - 1, r - 1], [u + 5, r + 3]), SHOE.lace);
  // basan ayak: bize bakar
  pad.warp = STAND;
  pad.shape(G([9, 500], [28, 500], [28, 526], [9, 526]), P.skin, [
    [P.skinSh, (x, y) => U(x) > 21 || R(y) < 512],
  ]);
  const b = C(
    [8, 519],
    [18, 523],
    [29, 519],
    [32, 527],
    [36, 535],
    [35, 541],
    [30, 543],
    [8, 543],
    [3, 541],
    [2, 535],
    [6, 527],
  );
  pad.shape(b, SHOE.base, [
    [SHOE.sh, edge(b, 6, 3)],
    [SHOE.sh, L(0.8, [6, 533], [18, 530], [31, 533])],
    [SHOE.sole, (_, y) => R(y) > 537.6],
    [SHOE.sh, (_, y) => R(y) > 540.6],
    [P.rim, (x, y) => edge(b, 1.8)(x, y) && R(y) < 537],
  ]);
  for (const r of [522.6, 525.4, 528.2]) pad.spot(L(0.7, [14 - (r - 522) * 0.2, r], [23, r]), SHOE.lace);
  pad.warp = null;
}
function trousers(pad: InkPad) {
  pad.warp = BODY;
  pad.shape(C([-25, 244], [25, 244], [34, 262], [38, 286], [0, 306], [-38, 286], [-34, 262]), PANT.base);
  // basan bacak
  pad.warp = STAND;
  leg(
    pad,
    px([
      [-1, 262],
      [0, 300],
      [2, 322],
      [4, 350],
      [6, 384],
      [7, 402],
      [6, 430],
      [7, 470],
      [8, 512],
    ]),
    px([
      [34, 262],
      [38.4, 284],
      [38, 310],
      [35, 344],
      [31.4, 384],
      [30.4, 402],
      [31.6, 430],
      [30.6, 470],
      [29.6, 512],
    ]),
    TROUSER,
    [
      [PANT.hi, C([13, 396], [16, 396], [17.4, 440], [17, 490], [14.6, 490], [14, 440])],
      [PANT.sh, L(0.9, [28, 398], [20, 403], [12, 404])],
      [PANT.sh, L(0.8, [28, 410], [22, 414], [15, 414])],
      [PANT.sh, C([9, 500], [18, 505], [29, 499], [29, 503], [18, 509], [9, 504])],
    ],
  );
  // gevşek bacak: diz bize döner, ışığı alır
  pad.warp = LOOSE;
  leg(
    pad,
    px([
      [-34, 262],
      [-38.4, 284],
      [-38, 310],
      [-35, 344],
      [-32, 384],
      [-31, 402],
      [-32.4, 430],
      [-32, 470],
      [-31.4, 509],
    ]),
    px([
      [1, 262],
      [0, 300],
      [-2, 322],
      [-4, 350],
      [-7, 384],
      [-8, 402],
      [-7.6, 430],
      [-9.6, 470],
      [-11, 509],
    ]),
    TROUSER,
    [
      [PANT.hi, C([-27, 392], [-23, 390], [-22, 404], [-24, 410], [-27, 406])],
      [PANT.hi, C([-26, 420], [-23, 420], [-23.4, 454], [-24.4, 488], [-26.6, 488], [-26.8, 454])],
      [PANT.sh, L(0.9, [-10, 400], [-17, 409], [-26, 412])],
      [PANT.sh, L(0.8, [-10, 412], [-16, 418], [-22, 420])],
      [PANT.sh, C([-31, 496], [-21, 502], [-11, 496], [-11, 500], [-21, 506], [-31, 501])],
    ],
    0,
  );
  // kalça iki paçanın üstünde çizgisiz; fermuar, cep ağzı, kasıktaki iki kıvrım
  pad.warp = BODY;
  pad.spot(
    G([-25, 244], [25, 244], [33, 262], [36, 280], [4, 296], [-3, 300], [-12, 280], [-36, 280], [-33, 262]),
    PANT.base,
    [INK, PANT.sh, P.rim],
  );
  pad.spot(C([12, 246], [30, 250], [37, 280], [36, 300], [26, 290], [20, 268]), PANT.sh, [PANT.base]);
  pad.spot(L(0.7, [2, 252], [2, 276], [-2, 292]), PANT.sh);
  pad.spot(L(0.8, [-4, 296], [-14, 290], [-26, 288]), PANT.sh, [PANT.base]);
  pad.spot(L(0.8, [5, 296], [15, 290], [25, 289]), INK, [PANT.sh]);
  pad.warp = null;
}

// ---------- örgü
/** seyrek kısa ilmekler */
const stitch: Mask = (x, y) => {
  const r = Math.floor((R(y) + 395) / 9),
    q = (((U(x) + (r % 2) * 7) % 14) + 14) % 14;
  return q < 1.6 && (R(y) + 395) % 9 < 4.4;
};
/** ön bant ve etek lastiği: enine kısa çizgiler */
const rib: Mask = (_, y) => (R(y) + 60) % 6 < 1.8;
/** hırkanın bir önü: omuzdan dize; belde hafif çekilir, kalçadan dökülür. `s` −1 sol, 1 sağ */
const FRONT: Pt[] = [
    [14, 131],
    [22, 129],
    [34, 135],
    [46, 142],
    [51, 154],
    [49, 176],
    [44, 206],
    [42, 234],
    [47, 264],
    [53, 296],
    [55, 336],
    [56, 372],
    [55, 383],
    [33, 384.4],
    [31, 372],
    [30, 330],
    [29, 280],
    [29, 240],
    [29, 208],
    [28, 180],
    [23, 154],
    [17, 138],
  ],
  BAND: Pt[] = [
    [13, 130],
    [20, 131],
    [28, 151],
    [34, 178],
    [35, 208],
    [35, 280],
    [36.6, 330],
    [37, 383.4],
    [31.6, 383.8],
    [30, 330],
    [28.6, 280],
    [28.4, 208],
    [27.4, 181],
    [21.4, 154],
  ];
function front(pad: InkPad, s: 1 | -1) {
  const by = (p: Pt[]): Pt[] => p.map(([u, r]) => [u * s, r]),
    m = C(...by(FRONT)),
    b = C(...by(BAND));
  pad.shape(m, P.knit, [
    [P.knitLo, stitch],
    ...((s < 0
      ? [
          [P.knitHi, C([-46, 154], [-40, 141], [-30, 137], [-34, 144], [-40, 152], [-43, 166])],
          [P.knitHi, C([-47, 296], [-44, 296], [-44, 330], [-46, 366], [-49, 366], [-48.6, 330])],
          [P.knitSh, C([-52, 200], [-41, 196], [-37, 226], [-39, 250], [-46, 262], [-54, 240])],
          [P.knitSh, C([-38, 262], [-35, 280], [-37, 330], [-39, 372], [-42, 372], [-41, 320])],
        ]
      : [
          [
            P.knitSh,
            C([60, 150], [44, 150], [41, 190], [38, 232], [43, 262], [47, 300], [48, 392], [62, 392]),
          ],
          [P.rim, (x: number, y: number) => edge(m, 2.4)(x, y) && R(y) > 214 && R(y) < 372],
        ]) as Spots),
  ]);
  // etek lastiği
  const hem: Mask = (x, y) => m(x, y) && R(y) > 374;
  pad.shape(
    hem,
    s < 0 ? P.knitHi : P.knit,
    [
      [s < 0 ? P.knit : P.knitSh, (x) => (((U(x) + 200) % 4) + 4) % 4 < 1.7],
      ...(s > 0 ? ([[P.knitSh, (x) => U(x) > 50]] as Spots) : []),
    ],
    1,
  );
  pad.shape(
    b,
    s < 0 ? P.knitHi : P.knit,
    [[s < 0 ? P.knit : P.knitSh, rib], ...(s > 0 ? ([[P.knitSh, edge(b, 2)]] as Spots) : [])],
    1,
  );
}

/** boğaz: katlanmış lastikli balıkçı yaka */
function collar(pad: InkPad) {
  pad.shape(
    C([-13, 105], [13, 105], [15, 121], [17.6, 131], [10, 136], [-10, 136], [-17.6, 131], [-15, 121]),
    P.neck,
    [
      [P.neckSh, (x, y) => U(x) > 7 || R(y) < 122],
      [P.neckHi, G([-15, 125], [-9, 126], [-9, 131], [-15, 130])],
    ],
  );
  for (const u of [-10, -5, 0, 5, 10])
    pad.spot(L(0.6, [u, 123], [u * 1.05, 136]), P.neckSh, [P.neck, P.neckHi]);
}
/** ince örgü balıkçı yaka: beden kumaşın çizgilerinden ve yumuşak alt gölgeden okunur, belde kemere girer */
function jumper(pad: InkPad) {
  const m = C(
    [-15, 126],
    [15, 126],
    [27, 140],
    [31, 160],
    [33, 178],
    [30.6, 193],
    [25.6, 209],
    [23, 228],
    [25.6, 249],
    [0, 252],
    [-25.6, 249],
    [-23, 228],
    [-25.6, 209],
    [-30.6, 193],
    [-33, 178],
    [-31, 160],
    [-27, 140],
  );
  pad.shape(m, P.neck, [
    // ışığa uzak yan
    [P.neckSh, C([36, 150], [28, 160], [29, 178], [24, 194], [17, 210], [14, 230], [15, 253], [36, 253])],
    // göğsün altı: iki yumuşak kavis, ortada birleşmez
    [
      P.neckSh,
      C([-31, 182], [-22, 190], [-12, 191], [-3, 187], [-5, 193], [-12, 199], [-21, 199], [-28, 195]),
    ],
    [P.neckSh, C([3, 187], [12, 191], [21, 190], [31, 181], [29, 197], [18, 201], [8, 197])],
    // üstte tek yumuşak ışık
    [P.neckHi, C([-27, 172], [-24, 164], [-17, 161], [-12, 163], [-19, 166], [-23, 171], [-26, 179])],
    [P.neckHi, C([6, 170], [9, 164], [15, 162], [12, 166], [9, 171], [7, 177])],
    [P.neckHi, C([-17, 212], [-14.6, 212], [-13.6, 230], [-15, 246], [-17, 246], [-16.4, 230])],
  ]);
  for (const [a, b, c, d] of [
    [-13, -18, -11, -12],
    [-4, -5, -3.6, -4],
    [5, 6, 4, 4.6],
  ])
    pad.spot(L(0.6, [a, 137], [b, 176], [c, 214], [d, 250]), P.neckSh, [P.neck]);
}
function belt(pad: InkPad) {
  const m = C([-25.4, 243], [0, 246], [25.4, 243], [26.8, 251], [0, 254.4], [-26.8, 251]);
  pad.shape(m, P.can, [[P.canHi, (x, y) => !m(x, y - 1.8 / K) && U(x) < 10]]);
  pad.shape(G([-4.6, 244], [4.6, 244], [4.6, 255], [-4.6, 255]), '#d9d6e6', [
    ['#8f88ad', edge(G([-4.6, 244], [4.6, 244], [4.6, 255], [-4.6, 255]), 1.6, 1.6)],
    [P.can, G([-2, 247.4], [2.2, 247.4], [2.2, 252], [-2, 252])],
  ]);
}

/** bol örgü kol: omuz → dirsek → (bilek), gölge sağ altta */
function arm(pad: InkPad, r0: number, r1: number, rim: boolean, ...p: Pt[]) {
  const m = T(r0, r1, ...p);
  pad.shape(m, P.knit, [
    [P.knitLo, stitch],
    [P.knitHi, (x, y) => m(x - 6 / K, y - 3 / K) && !m(x - 3.4 / K, y - 2 / K) && U(x) < 0],
    [P.knitSh, edge(m, 5.4, 2.4)],
    ...(rim ? ([[P.rim, edge(m, 2.6)]] as Spots) : []),
  ]);
  return m;
}
/** dikişli cep; `full`: içinde el var (bilek arkada, kabarık) */
function pocket(pad: InkPad, full = true) {
  // bilek ve el sırtı
  const wrist = T(6.4, 8.6, [57, 276], [51, 304]);
  if (full) pad.shape(wrist, P.skin, [[P.skinSh, edge(wrist, 4, 0)]]);
  // elin üstünü örter
  const bag = C([33, 294], [57, 291], [59, 300], [58, 334], [54, 339], [38, 340], [34, 335]);
  pad.shape(bag, P.knit, [
    [P.knitLo, stitch],
    // elin cepteki kabarıklığı
    ...(full ? ([[P.knitHi, C([39, 306], [47, 304], [50, 312], [46, 324], [40, 320])]] as Spots) : []),
    [P.knitSh, edge(bag, 6, 5)],
    [P.rim, edge(bag, 1.6)],
  ]);
  const lip = G([32.6, 293], [57.6, 290], [58.6, 297], [33.4, 300]);
  pad.shape(
    lip,
    P.knitHi,
    [
      [P.knit, (x) => (((U(x) + 200) % 4) + 4) % 4 < 1.7],
      [P.knitSh, (x) => U(x) > 52],
    ],
    1,
  );
}
/** cepteki el: bilek manşetten çıkar, dört parmak cebin içinde, başparmak ağzın dışında kalır */
function pocketArm(pad: InkPad, up: number) {
  const S: Pt = [49, 155 - up],
    W: Pt = [58, 280];
  pocket(pad);
  const thumb = T(3, 2.2, [49, 288], [43, 293], [40, 303]);
  pad.shape(thumb, P.skin, [[P.skinSh, edge(thumb, 1.8, 0.6)]]);
  pad.spot(L(1.2, [40.2, 302], [39.8, 304]), P.nail, [P.skin, P.skinSh]);
  // kol: üst kol + ön kol tek parça, dirsekte kıvrım
  arm(pad, 12.6, 10, true, S, [66, 198], [74, 226], [74.6, 242], W);
  pad.spot(L(0.9, [64, 233], [70, 238], [77, 239]), P.knitSh, [P.knit, P.knitLo]);
  pad.spot(L(0.8, [66, 243], [72, 246]), P.knitSh, [P.knit, P.knitLo]);
  const cuff = G([47.4, 276], [66, 282.6], [62.6, 292], [45, 285.4]);
  pad.shape(cuff, P.knitHi, [
    [P.knit, (x, y) => (((U(x) + R(y) * 0.36 + 200) % 4) + 4) % 4 < 1.7],
    [P.knitSh, edge(cuff, 5, 1)],
    [P.rim, edge(cuff, 1.8)],
  ]);
}

/** kulaklığa kalkan kol: `o` parmak kökleri, `a` elin eğimi (rad, 0 = parmaklar yukarı) */
export interface HaleTouch {
  o: Pt;
  a: number;
  elbow: Pt;
}
const turn =
  ({ o, a }: HaleTouch) =>
  ([x, y]: Pt): Pt => [o[0] + x * Math.cos(a) - y * Math.sin(a), o[1] + x * Math.sin(a) + y * Math.cos(a)];
/** üst kol: saç tutamının arkasında kalır */
const raisedArm = (pad: InkPad, q: HaleTouch, up: number) =>
  void arm(pad, 12.6, 12, true, [49, 155 - up], q.elbow);
/** ön kol ve el: işaret ve orta parmak uzanır, yüzük ve serçe kıvrık, başparmak onların önünde (avuç bize yarım dönük) */
function touchHand(pad: InkPad, q: HaleTouch) {
  const at = turn(q),
    W = at([0.4, 25]),
    F = (r0: number, r1: number, ...p: Pt[]) => T(r0, r1, ...p.map(at));
  const base = F(7.2, 5.4, [0.6, 3], [0.4, 27]);
  pad.shape(base, P.skin, [[P.skinSh, edge(base, 3, 1)]]);
  const two = [
    F(2.5, 1.6, [-4.6, 1], [-5.6, -12], [-4.4, -23]),
    F(2.5, 1.6, [-0.2, 0], [-0.8, -13], [0.4, -25.4]),
  ];
  pad.shape((x, y) => two.some((m) => m(x, y)), P.skin);
  for (const m of two) pad.shape(m, P.skin, [[P.skinSh, edge(m, 1.5, 0.4)]], 1);
  const curl = [0, 1].map((i) => F(2.4, 1.9, [4.2 + i * 3.4, -3.4 + i * 1.8], [3.8 + i * 3.3, 5 + i * 0.6]));
  pad.shape((x, y) => curl.some((m) => m(x, y)), P.skin);
  for (const m of curl) pad.shape(m, P.skin, [[P.skinSh, edge(m, 1.4, 1.2)]], 1);
  const thumb = F(2.5, 1.8, [-6.4, 10], [-1.4, 7.6], [4, 7]);
  pad.shape(thumb, P.skin, [[P.skinSh, edge(thumb, 0.4, 1.6)]], 1);
  // avuç, parmak köklerine çizgisiz bağlanır
  pad.spot(F(3, 3, [-3.4, 1.4], [1, 2]), P.skin, [INK]);
  for (const p of [
    [-4.4, -22.8],
    [0.4, -25.2],
  ] as Pt[])
    pad.spot(F(1.5, 1.2, p, [p[0], p[1] + 1.8]), P.nail, [P.skin, P.skinSh]);
  // ön kol: dirsekten bileğe; manşet elin kökünü örter
  const e = q.elbow,
    d = Math.hypot(W[0] - e[0], W[1] - e[1]),
    n: Pt = [(W[0] - e[0]) / d, (W[1] - e[1]) / d],
    w = (s: number, v: number): Pt => [W[0] + n[0] * s - n[1] * v, W[1] + n[1] * s + n[0] * v];
  arm(pad, 12.4, 9.6, true, e, w(-4, 0));
  // dirseğin alt yarısı tek parça, iç kıvrım kalır
  pad.spot(L(7, [e[0] - 11, e[1] - 6], [e[0] - 9, e[1] + 4]), P.knit, [INK]);
  const cuff = G(w(-8, 10.4), w(2.4, 9), w(2.4, -9), w(-8, -10.4));
  pad.shape(cuff, P.knitHi, [
    [
      P.knit,
      (x, y) => {
        const v = (R(y) - W[1]) * n[0] - (U(x) - W[0]) * n[1];
        return (((v + 200) % 4) + 4) % 4 < 1.7;
      },
    ],
    [P.knitSh, edge(cuff, 4, 1)],
    [P.rim, edge(cuff, 1.8)],
  ]);
}

// ---------- onaylı figürden alınan parçalar
type Px = (string | null)[];
const SW = 240,
  AT: Pt = [CANVAS.at[0] - 104, CANVAS.at[1] - 1];
/** yakalanan parça tuvale: `keep` parçanın kendi [u, satır]ı */
function paste(pad: InkPad, d: Px, dx = 0, dy = 0, keep: (u: number, r: number) => boolean = () => true) {
  d.forEach((c, i) => {
    const x = i % SW,
      y = (i - x) / SW;
    if (c && keep(x - 104, y)) pad.px(c, x + AT[0] + dx, y + AT[1] + dy);
  });
}
type Ink = Parameters<typeof haleInkPose>[0];
interface Mood extends Pick<Ink, 'eyes' | 'mouth' | 'brow' | 'look'> {
  blink?: boolean;
  /** kulaklığın ışığı açık */
  lit?: boolean;
  /** saç uçlarının kayması (px) */
  sway?: number;
  roll?: boolean;
  /** iki tutam da dışa açılır (px, uçta) */
  blow?: number;
}
/** yalnız baş: gövde kadrajın dışına itilir, ensedeki koyu kütle silinir (boynu örtmesin) */
function head({ blink, lit, sway = 0, roll, blow = 0, ...f }: Mood): Px {
  let d: Px = [];
  haleInkPose({
    body: [1000, 0],
    head: [-1000, 0],
    look: f.look ?? (roll ? 3 : 2),
    lit,
    eyes: f.eyes ?? (blink ? 'shut' : roll ? 'roll' : 'half'),
    mouth: f.mouth ?? (roll ? 'twist' : 'flat'),
    brow: f.brow,
    under(pad) {
      // tutam uçları: göğsün üstünden dışa kavislenir, aşağı doğru incelir
      pad.warp = (x, y) => {
        const v = Math.max(0, (y - 44) * K + 1 - 118),
          s = Math.sign(U(x)) || 1,
          a =
            Math.abs(U(x)) -
            (sway * s + blow) * (v / 60) ** 1.5 -
            2.4 * Math.sin(Math.min(1, v / 60) * Math.PI),
          n = 1 + 1.15 * Math.max(0, (v - 22) / 44) ** 2;
        return v ? [(Math.max(0, 33.4 + (a - 33.4) * n) * s) / K + MID, y - (v * 0.1) / K] : [x, y];
      };
    },
    front(pad) {
      d = pad.d.slice();
    },
  });
  const seed = 130 * SW + 104,
    todo = [seed];
  while (todo.length) {
    const i = todo.pop() as number;
    if (d[i] !== P.hairLo) continue;
    d[i] = null;
    todo.push(i - 1, i + 1, i - SW, i + SW);
  }
  // o kütlenin alt çizgisi
  for (let y = 134; y < 150; y++) for (let x = 104 - 19; x <= 104 + 19; x++) d[y * SW + x] = null;
  // tutamın dışına taşan kenarı: her satırda tutamın son renkli pikseli + 2 px kontur kalır
  for (let y = 107; y < 172; y++)
    for (const s of [-1, 1]) {
      let x = 104 + 60 * s;
      while (x !== 104 && [null, INK, P.hairLo as string].includes(d[y * SW + x])) x -= s;
      for (let q = x + 3 * s; Math.abs(q - 104) < 66; q += s) d[y * SW + q] = null;
    }
  return d;
}
/** kupa, saran el ve ön kol: onaylı 1. kare (sol yarı) */
function mugArm(): Px {
  const pad = new InkPad(SW, 240, K, [MID, 44], [104, 1], 2, 3);
  HALE_INK_POSES[1].front(pad);
  return pad.d;
}

/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet ve ayaklar hep aynı kalır. */
export interface HalePose extends Mood {
  /** gövde ve başın inişi (px); `mug` kupanınki: harekette 0, kupa yerinden oynamaz */
  dip?: number;
  mug?: number;
  /** başın gövdeye göre kayması (px) */
  nod?: Pt;
  /** omuz silkme (px, yukarı) */
  shrug?: number;
  /** hırkanın eteği iki yana açılır (px) */
  flare?: number;
  /** cepteki el kulaklığa kalkar */
  touch?: HaleTouch;
  /** baştan sonra, kupa ve elden önce: göğsün önünden geçen iz */
  under?(pad: InkPad): void;
}
/** Tek kare. */
export function halePose(o: HalePose = {}): InkFrame {
  const pad = stagePad(),
    dip = o.dip ?? 0,
    up = o.shrug ?? 0,
    [nx, ny] = o.nod ?? [0, 0],
    /** omuz kalkar, belde söner; etek açılır */
    live = (w: (x: number, y: number) => Pt) =>
      up || o.flare
        ? (x: number, y: number): Pt => {
            const u = x - MID,
              side = Math.min(1, Math.abs(u * K) / 30);
            return w(
              x - (Math.sign(u) * side * (o.flare ?? 0) * ease(y, 250, 380)) / K,
              y + (up * side * (1 - ease(y, 160, 240))) / K,
            );
          }
        : w;
  pad.shift = [0, dip];
  // ensedeki saç, sonra hırkanın arkası
  const back = C([-38, 60], [38, 60], [38, 110], [37, 150], [32, 158], [-32, 158], [-37, 150], [-38, 110]);
  pad.shape(back, P.hairLo);
  pad.warp = live(KNIT);
  pad.shape(
    C(
      [-36, 140],
      [36, 140],
      [40, 230],
      [48, 300],
      [52, 366],
      [44, 376],
      [0, 379],
      [-44, 376],
      [-52, 366],
      [-48, 300],
      [-40, 230],
    ),
    LINING,
    [[P.knitSh, (_, y) => R(y) > 371 && Math.floor(R(y)) % 2 === 0]],
  );
  pad.shift = [0, 0];
  shoes(pad);
  trousers(pad);
  pad.shift = [0, dip];
  pad.warp = live(BODY);
  jumper(pad);
  belt(pad);
  pad.warp = live(KNIT);
  front(pad, -1);
  front(pad, 1);
  pad.warp = null;
  collar(pad);
  if (o.touch) {
    pocket(pad, false);
    raisedArm(pad, o.touch, up);
  } else pocketArm(pad, up);
  // omuz: kolun kökü hırkaya çizgisiz bağlanır
  const el: Pt = [-66, 233];
  arm(pad, 12.6, 13, false, [-49, 152 - up], [-60, 196], el);
  paste(pad, head(o), nx, dip + ny);
  pad.shift = [0, 0];
  o.under?.(pad);
  paste(pad, mugArm(), 0, 14 + (o.mug ?? 0), (u) => u < 0);
  pad.shift = [0, dip];
  if (o.touch) touchHand(pad, o.touch);
  return stageFrame(pad);
}
/** Bekleyiş: `t` 1 nefes (üst gövde 1 px iner) */
export const stageHale = (t: 0 | 1 = 0, o: Mood = {}): InkFrame => halePose({ ...o, dip: t, mug: t });
/** kayıt: eksen sütunu (figür 5 px sağa oturur, kupa panele değmez) ve taban satırı */
export const HALE_FOOT: Pt = [CANVAS.at[0] - 5, 543];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const HALE_FEET: [number, number, number][] = [
  [-43, -5, 25],
  [20, 0, 18],
];
export const HALE_SHADE = '#10102a';
/** bekleyiş: nefes, saç ucu, kulaklık ışığı; sonuncusu kırpma */
export const HALE_IDLE: readonly (() => InkFrame)[] = [
  () => stageHale(),
  () => stageHale(0, { sway: 1.6, lit: true }),
  () => stageHale(1, { sway: 2, lit: true }),
  () => stageHale(1, { sway: 0.8 }),
  () => stageHale(0, { blink: true }),
];
