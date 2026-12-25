import type { Pt } from './cel';
import { fingers, limb, loc, openHand, poly, type Loc, type SkinTone } from './ibo-ink-figure';
import { glass, MKEY, MURAT_PAL as P, muratHead, saucer, steam, tray } from './murat-ink-figure';
import { any, flip, INK, inPoly, type InkFrame, type InkPad, type Mask } from './pinar-ink';
import { gaze } from './pinar-ink-figure';
import { C, edge, G, L, px, R, T, U } from './stage-hale';
import { CANVAS, leg, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Murat Bey, boydan (kayıt: `stage-look.ts`). Baş, tepsi, ince belli bardak ve avuç onaylı büyük figürün parçaları
 * (`murat-ink-figure.ts`, `ibo-ink-figure.ts`); kazak, dize inen önlük, pantolon ve beldeki el burada. Duruş: iki ayak
 * yere tam basar, ağırlık sağ bacakta, sol el belde: ev sahibi gibi. Boy 6,05 baş, omuz en genişi. Ölçüler
 * [eksene uzaklık, satır] pikseli (`stage-hale.ts`).
 */
const PANT = { base: '#4a5269', sh: '#2c3245', hi: '#76809c' },
  TROUSER: ClothTone = { ...PANT, rim: P.rim },
  SHOE = { base: '#2f3140', sh: '#1b1c27', hi: '#747b94', sole: '#0f1016' },
  HAND: SkinTone = { skin: P.skin, skinSh: P.skinSh, skinHi: P.skinHi };
type Spots = [string, Mask][];

// ---------- yüz: sıcak, acelesiz; bir kaş yarım satır yukarıda (büyük figürdeki haritalar)
const EYES = {
    warm: [
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '...lllllllllllll...',
      '.lllllllllllllllll.',
      'lllWWEEEEEEEWWWWll.',
      '..lwwEggEEEIwwww...',
      '...wwEggEEIIwww....',
      '....wwEIIiiww......',
      '.....ccccccccc.....',
      '...................',
      '....cccccccc.......',
    ],
    shut: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      '.vvvvvvvvvvvvvvvvv.',
      'llvvvvvvvvvvvvvvvl.',
      '.lllvvvvvvvvvvlll..',
      '...llllllllllll....',
      '.....ccccccccc.....',
      '...................',
      '....cccccccc.......',
    ],
    /** gözünün içi güler */
    joy: [
      '...................',
      '...................',
      '.....vvvvvvvvv.....',
      '......lllllll......',
      '....lllllllllll....',
      '..lllll.....lllll..',
      '.lll...........lll.',
      '.l...............l.',
      '....ccccccccccc....',
    ],
  },
  BROW = [
    '.......bbbbbbbb......',
    '....bbbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbbbbb.',
    '.bbbbbbbbbbbbbbbbbbbb',
    'bbbbbbbb..bbbbbbbbbbb',
    'bbb...........bbbbbb.',
  ],
  SMILE = ['l.............l', '.lllllllllllll.', '...rrrrrrrrr...', '...............', '.....sssss.....'],
  GRIN = ['.lttttttttttl.', '.lttttttttttl.', '..llllllllll..', '...rrrrrrrr...', '.....ssss.....'];
interface Mood {
  blink?: boolean;
  /** yandan bakış (px) */
  look?: number;
  brow?: [number, number];
  /** buharın kıvrımı */
  curl?: 1 | -1;
}
function face(pad: InkPad, X: number, row: (y: number) => number, o: MuratPose) {
  const e = row(645) - 5,
    kind = o.blink ? 'shut' : o.joy ? 'joy' : 'warm',
    m = (q: string[]) => (kind === 'warm' ? gaze(q, o.look ?? 1) : q),
    q = EYES[kind],
    [bl, br] = o.brow ?? [0, -1];
  pad.stamp(X - 26, e, m(q), MKEY).stamp(X + 7, e, m(flip(q)), MKEY);
  pad.stamp(X - 27, row(556) - 2 + bl, BROW, MKEY).stamp(X + 6, row(556) - 2 + br, flip(BROW), MKEY);
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of [
      [168, 694, 200, 702],
      [158, 706, 184, 720],
    ])
      pad.spot(limb(4, [s * a, b], [s * c, d]), P.skinSh);
    pad.spot(limb(4, [s * 66, 748], [s * 112, 772], [s * 164, 806]), P.skinSh);
  }
  pad.spot(poly([-20, 640], [-6, 640], [-4, 748], [-24, 748]), P.skinHi);
  pad.spot(poly([14, 610], [22, 660], [48, 736], [54, 770], [20, 782], [12, 740]), P.skinSh);
  pad.stamp(X - 7, row(766), ['l.............l', 'll...sssss...ll', '.lllll...lllll.'], MKEY);
  pad.stamp(X - 7, row(872), o.joy ? GRIN : SMILE, MKEY);
}

// ---------- ayakkabı, pantolon
function shoes(pad: InkPad) {
  // gevşek ayak: hafif sola dönük
  const a = C(
    [-46, 528],
    [-50, 538],
    [-62, 545],
    [-68, 551],
    [-65, 555],
    [-40, 556],
    [-19, 555],
    [-16, 550],
    [-17, 528],
  );
  pad.shape(a, SHOE.base, [
    [SHOE.sh, edge(a, 6, 4)],
    [SHOE.hi, C([-50, 541], [-44, 539], [-48, 545], [-58, 549], [-60, 547])],
    [SHOE.sh, L(0.8, [-44, 540], [-41, 547], [-42, 552])],
    [SHOE.sole, (_, y) => R(y) > 552.4],
  ]);
  const b = C([11, 528], [8, 542], [6, 550], [8, 557], [22, 558], [44, 557], [48, 551], [45, 543], [41, 528]);
  pad.shape(b, SHOE.base, [
    [SHOE.sh, edge(b, 8, 3)],
    [SHOE.hi, C([15, 541], [20, 539], [18, 547], [12, 551], [11, 548])],
    [SHOE.sh, L(0.8, [10, 546], [25, 542], [43, 546])],
    [SHOE.sole, (_, y) => R(y) > 554.4],
    [P.rim, (x, y) => edge(b, 2)(x, y) && R(y) < 554],
  ]);
}
function trousers(pad: InkPad) {
  leg(
    pad,
    px([
      [2, 300],
      [3, 350],
      [6, 400],
      [8, 430],
      [9, 470],
      [10, 510],
      [10, 532],
      [12, 537],
    ]),
    px([
      [48, 300],
      [48, 350],
      [45, 400],
      [43, 430],
      [43.6, 470],
      [44, 510],
      [44.6, 532],
      [42, 538],
    ]),
    TROUSER,
    [
      [PANT.hi, L(1.2, [21, 404], [23, 460], [24, 531])],
      [PANT.sh, L(1, [42, 418], [32, 426], [20, 428])],
      [PANT.sh, L(0.9, [42, 430], [35, 436], [27, 436])],
      [PANT.sh, C([11, 516], [27, 523], [44, 515], [44, 520], [28, 529], [11, 522])],
    ],
  );
  leg(
    pad,
    px([
      [-48, 300],
      [-49, 350],
      [-49, 400],
      [-50, 430],
      [-50, 470],
      [-49, 510],
      [-48.6, 531],
      [-46, 536],
    ]),
    px([
      [2, 300],
      [0, 350],
      [-7, 400],
      [-12, 430],
      [-14, 470],
      [-15, 510],
      [-15.4, 531],
      [-18, 537],
    ]),
    TROUSER,
    [
      [PANT.hi, L(1.2, [-32, 404], [-35, 430], [-34, 480], [-33, 530])],
      [PANT.sh, L(1, [-12, 416], [-22, 425], [-34, 427])],
      [PANT.sh, L(0.9, [-14, 430], [-21, 436], [-29, 436])],
      [PANT.sh, C([-48, 515], [-32, 522], [-16, 515], [-16, 520], [-32, 528], [-48, 520])],
    ],
    0,
  );
}

// ---------- kazak ve önlük
const mirror = (p: Pt[]): Pt[] => p.map(([u, r]) => [-u, r]);
/** örgü lastik: dik çizgiler */
const rib =
  (step = 6): Mask =>
  (x) =>
    ((U(x) % step) + step) % step < step * 0.42;
function sweater(pad: InkPad) {
  pad.shape(poly([-112, 850], [112, 850], [118, 1010], [-118, 1010]), P.skinSh, [
    [P.skin, poly([-118, 936], [-44, 936], [-50, 1010], [-126, 1010])],
  ]);
  const side: Pt[] = [
      [14, 129],
      [24, 131],
      [40, 135],
      [54, 141],
      [60, 154],
      [59, 188],
      [56, 226],
      [57, 262],
      [56, 280],
      [30, 283],
    ],
    m = C(...side, ...mirror(side).reverse());
  pad.shape(m, P.navy, [
    [P.navySh, C([64, 150], [48, 154], [44, 200], [40, 240], [42, 286], [64, 286])],
    [P.navySh, C([-64, 176], [-51, 184], [-47, 220], [-46, 250], [-49, 286], [-64, 286])],
    [P.navyHi, C([-54, 146], [-44, 139], [-31, 135], [-33, 139], [-44, 144], [-52, 153])],
    [P.navySh, (x, y) => R(y) > 268 && rib()(x, y)],
    [P.navySh, L(1, [-54, 232], [-44, 229], [-34, 231])],
    [P.rim, (x, y) => edge(m, 2.6)(x, y) && R(y) > 200],
  ]);
}
/** beyaz önlük: göğüslük, belde bağ, dize inen etek; cepte kırmızı kalem ve küçük defter */
function apron(pad: InkPad) {
  for (const s of [-1, 1]) {
    const strap = G([s * 18, 131], [s * 24.6, 132], [s * 28, 160], [s * 21.4, 160]);
    pad.shape(
      strap,
      s > 0 ? P.apronSh : P.apron,
      s > 0 ? [[P.apron, G([17, 130], [22, 130], [25.4, 161], [19.6, 161])]] : [],
    );
  }
  const skirt = C(
    [-50, 243],
    [0, 247],
    [50, 243],
    [54, 262],
    [55, 300],
    [55, 350],
    [54, 398],
    [28, 402],
    [0, 400],
    [-28, 403],
    [-55, 399],
    [-56, 350],
    [-56, 300],
    [-54, 262],
  );
  pad.shape(skirt, P.apron, [
    [P.apronSh, C([58, 244], [40, 250], [39, 300], [36, 350], [38, 404], [58, 404])],
    // belden inen üç yumuşak pli
    [P.apronSh, C([-30, 254], [-27, 254], [-24, 310], [-27, 402], [-34, 402], [-29, 320])],
    [P.apronSh, C([2, 306], [4, 306], [6, 350], [4, 402], [-3, 402], [2, 350])],
    [P.apronSh, C([18, 312], [20, 312], [23, 360], [21, 402], [16, 402], [20, 360])],
    [P.apronHi, C([-50, 256], [-44, 254], [-42, 310], [-46, 394], [-51, 394], [-51, 310])],
    [P.apronHi, C([-18, 312], [-14, 312], [-12, 350], [-15, 396], [-19, 396], [-17, 350])],
    [P.apronSh, L(0.7, [-55, 393], [-28, 397], [0, 394], [28, 396], [54, 392])],
    [P.rim, edge(skirt, 2.4)],
  ]);
  const bib = G([-29, 155], [29, 155], [33, 200], [38, 244], [-38, 244], [-33, 200]);
  pad.shape(bib, P.apron, [
    [P.apronSh, G([20, 155], [30, 155], [40, 246], [24, 246], [23, 200])],
    [P.apronHi, G([-26.6, 158.6], [-21, 158.6], [-25, 200], [-28, 238], [-34, 238], [-31, 200])],
    [P.apronSh, L(0.7, [-28, 160], [28, 160])],
    [P.apronSh, L(0.9, [-32, 236], [-20, 230], [-8, 232])],
    [P.apronSh, L(0.9, [30, 232], [20, 226], [10, 229])],
  ]);
  // bel bağı ve önde küçük düğüm
  const tie = C([-54, 240], [0, 244.6], [54, 240], [54.6, 247], [0, 252], [-54.6, 247]);
  pad.shape(tie, P.apronHi, [
    [P.apronSh, (x, y) => !tie(x, y + 2.6 / CANVAS.k) || U(x) > 34],
    [P.rim, (x, y) => edge(tie, 2)(x, y) && U(x) > 50],
  ]);
  for (const [a, b, c] of [
    [-12, 268, 1],
    [-4, 272, 0],
  ]) {
    const m = T(2.6, 3, [-9, 249], [a - 1, 258], [a, b]);
    pad.shape(m, c ? P.apronHi : P.apron, [[P.apronSh, edge(m, 1.6, 0.6)]], 1);
  }
  pad.shape(
    G([-12.6, 245], [-5, 245], [-4.4, 253], [-13, 253]),
    P.apronHi,
    [[P.apronSh, (x) => U(x) > -8]],
    1,
  );
  // cep: defterin sırtı ve kırmızı kalem dışarıda
  pad.shape(G([13, 268], [32, 266], [33, 290], [14, 290]), '#3a2723', [
    ['#6b4438', G([13, 268], [16, 268], [17, 290], [14, 290])],
    [P.apronSh, G([30, 266], [32, 266], [33, 290], [31, 290])],
  ]);
  pad.shape(G([25, 260], [28.6, 260], [29.4, 290], [25.8, 290]), P.red, [
    [P.redHi, G([25, 260], [26.6, 260], [27, 290], [25.6, 290])],
    [P.redSh, (_, y) => R(y) > 266 && R(y) < 268.4],
  ]);
  const bag = C([8, 281], [37, 278], [38.6, 284], [38, 312], [33, 316], [14, 317], [9, 313]);
  pad.shape(bag, P.apron, [
    [P.apronHi, C([12, 288], [17, 288], [17, 306], [13, 308])],
    [P.apronSh, any((_, y) => R(y) < 283.4, edge(bag, 5, 3))],
  ]);
}
function collar(pad: InkPad) {
  const m = C(
    [-18, 124],
    [-8, 128],
    [0, 128.6],
    [8, 128],
    [18, 124],
    [20.2, 130.4],
    [17.2, 137.4],
    [8, 141],
    [0, 141.8],
    [-8, 141],
    [-17.2, 137.4],
    [-20.2, 130.4],
  );
  pad.shape(m, P.navy, [
    [P.navySh, rib()],
    [P.navyHi, G([-18, 125.6], [-9, 129.4], [-9.8, 131.6], [-18.8, 128])],
    [P.navySh, edge(m, 3.8, 2)],
  ]);
}

// ---------- kollar
/** kazak kolu, uçta lastik manşet; `s` −1 ışık yanı, 1 gölge yanı */
function sleeve(pad: InkPad, s: 1 | -1, r0: number, r1: number, p: Pt[], cuff = true) {
  const [a, b] = p.slice(-2),
    len = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len],
    /** bileğe göre [kol boyunca, enine] */
    w = (x: number, y: number): Pt => {
      const du = U(x) - b[0],
        dr = R(y) - b[1];
      return [du * n[0] + dr * n[1], dr * n[0] - du * n[1]];
    },
    t = T(r0, r1, ...p),
    m: Mask = (x, y) => t(x, y) && (!cuff || w(x, y)[0] < 0 || Math.hypot(w(x, y)[0], w(x, y)[1]) > r1 + 1);
  pad.shape(m, P.navy, [
    ...(s < 0
      ? ([
          [
            P.navyHi,
            (x, y) => m(x - 7 / CANVAS.k, y - 3 / CANVAS.k) && !m(x - 3.6 / CANVAS.k, y - 2 / CANVAS.k),
          ],
        ] as Spots)
      : []),
    [P.navySh, edge(m, s < 0 ? 6 : 10, 3)],
    ...(s > 0 ? ([[P.rim, edge(m, 2.6)]] as Spots) : []),
  ]);
  if (!cuff) return;
  const at = (d: number, e: number): Pt => [b[0] + n[0] * d - n[1] * e, b[1] + n[1] * d + n[0] * e],
    r = r1 + 0.9,
    band = G(at(-7, r), at(1.4, r - 1), at(1.4, 1 - r), at(-7, -r));
  pad.shape(band, P.navy, [
    [P.navySh, (x, y) => ((w(x, y)[1] % 5) + 5) % 5 < 2.2],
    ...(s > 0 ? ([[P.rim, (x, y) => w(x, y)[1] < 2.6 - r]] as Spots) : []),
  ]);
}
/** beldeki el: dört parmak öne doğru önlüğün belinde, başparmak arkada */
function hipArm(pad: InkPad) {
  const back = T(9, 10.6, [-61, 251], [-49, 261]);
  pad.shape(back, P.skin, [[P.skinSh, edge(back, 0.6, 4)]]);
  const f = [0, 1, 2, 3].map((i) =>
    T(
      3.1,
      2.3,
      [-50 - i * 1.4, 254.4 + i * 6.2],
      [-39 - i * 1.6, 256 + i * 6.6],
      [-29 - Math.abs(i - 1.2) * 2.6 - i, 259.6 + i * 6.8],
    ),
  );
  pad.shape(any(...f), P.skin);
  for (const m of f) pad.shape(m, P.skin, [[P.skinSh, edge(m, 0.4, 1.7)]], 1);
  // parmak kökleri el sırtına çizgisiz bağlanır
  pad.spot(C([-60, 250], [-48, 253], [-45, 262], [-47, 274], [-56, 272], [-62, 260]), P.skin, [INK]);
  sleeve(pad, -1, 15, 10.4, [
    [-54, 154],
    [-70, 186],
    [-83, 216],
    [-82, 226],
    [-64, 248],
  ]);
  pad.spot(L(1, [-72, 212], [-78, 221], [-86, 226]), P.navySh, [P.navy, P.navyHi]);
  pad.spot(L(0.9, [-70, 220], [-74, 228]), P.navySh, [P.navy, P.navyHi]);
}
/** tepsiyi taşıyan kol; boş kayıt bekleyişteki yeri */
export interface MuratTray {
  /** tepsinin ortası ve dirsek [eksene uzaklık, satır] */
  o: Pt;
  elbow: Pt;
  /** tepsi tek parmağın ucunda (yoksa açık avuçta); avucun eğimi */
  finger?: boolean;
  a?: number;
  /** tepsinin eğimi ve parıltısının açısı (dönüş) */
  tilt?: number;
  spin?: number;
}
const TRAY: MuratTray = { o: [68, 180], elbow: [78, 250] };
/** tek parmak yukarı, ötekiler kıvrık, başparmak onların önünde: tepsi bunun ucunda döner */
function pivot(pad: InkPad, f: Loc) {
  fingers(
    pad,
    f,
    [
      [
        [-70, 20],
        [-72, -90],
        [-66, -196],
      ],
    ],
    true,
    HAND,
  );
  const back = loc(
    f,
    inPoly([
      [-104, 0],
      [-70, -24],
      [92, -10],
      [108, 70],
      [84, 190],
      [-60, 190],
      [-104, 90],
    ]),
  );
  pad.shape(back, P.skin, [[P.skinSh, edge(back, 4.4, 1.8)]]);
  const curl = [-16, 38, 88].map((x, i): Pt[] => [
    [x, 74 + i * 8],
    [x - 2, 10 + i * 12],
    [x + 1, -34 + i * 16],
  ]);
  fingers(pad, f, curl, false, HAND);
  fingers(
    pad,
    f,
    [
      [
        [-86, 110],
        [-30, 96],
        [34, 74],
      ],
    ],
    false,
    HAND,
  );
}
function trayArm(
  pad: InkPad,
  curl: 1 | -1,
  { o: [u, r], elbow, finger, a = 0, tilt = 0, spin = 0.4 }: MuratTray,
) {
  const q = (x: number, y: number) => px([[x, y]])[0],
    [eu, er] = elbow;
  sleeve(
    pad,
    1,
    15,
    14,
    finger
      ? [[54, 154], elbow]
      : [
          [54, 154],
          [66, 196],
          [eu, er - 2],
        ],
    false,
  );
  if (finger) {
    sleeve(pad, 1, 14, 10.6, [elbow, [u + 9, r + 52]]);
    pivot(pad, { o: q(u + 8.5, r + 26), a: 0 });
  } else {
    sleeve(pad, 1, 14, 10.6, [elbow, [u + 1, r + 41]]);
    openHand(pad, { o: q(u, r + 29), a }, HAND);
  }
  tray(pad, q(u, r), 268, finger ? 56 : 44, tilt, spin);
  for (const [d, s] of [
    [-15, 1],
    [16, -1],
  ] as [number, 1 | -1][]) {
    const [x, y] = q(u + d, r - 1 + d * Math.sin(tilt));
    steam(pad, [x, y - 322], 170, (s * curl) as 1 | -1);
    saucer(pad, [x, y], 98);
    glass(pad, [x, y - 8], 292);
  }
}

/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet, beldeki el ve ayaklar hep aynı kalır. */
export interface MuratPose extends Mood {
  /** gövde ve başın inişi (px) */
  dip?: number;
  nod?: Pt;
  joy?: boolean;
  /** saçın tepesi (px, + sağa), önlüğün eteği iki yana (px) */
  hair?: number;
  flare?: number;
  tray?: MuratTray;
  /** baştan sonra, tepsili koldan önce: göğsün önünden geçen iz */
  under?(pad: InkPad): void;
}
/** Tek kare. */
export function muratPose(o: MuratPose = {}): InkFrame {
  const pad = stagePad(),
    dip = o.dip ?? 0,
    [nx, ny] = o.nod ?? [0, 0],
    { flare = 0, hair = 0 } = o;
  shoes(pad);
  trousers(pad);
  pad.shift = [0, dip];
  sweater(pad);
  if (flare)
    pad.warp = (x, y) => {
      const t = Math.max(0, Math.min(1, (R(y) - 262) / 130));
      return [x - (flare * t * t * Math.max(-1, Math.min(1, U(x) / 46))) / CANVAS.k, y];
    };
  apron(pad);
  pad.warp = null;
  collar(pad);
  hipArm(pad);
  pad.shift = [nx, dip + ny];
  // saçın tepesi kayar, alın çizgisi ve yüz yerinde
  if (hair) pad.warp = (x, y) => [x - (hair * Math.max(0, Math.min(1, (480 - y) / 230))) / CANVAS.k, y];
  muratHead(pad, (X, row) => face(pad, X, row, o));
  pad.warp = null;
  pad.shift = [0, 0];
  o.under?.(pad);
  pad.shift = [0, dip];
  trayArm(pad, o.curl ?? 1, o.tray ?? TRAY);
  return stageFrame(pad);
}
/** Bekleyiş: `t` 1 nefes (üst gövde 1 px iner) */
export const stageMurat = (t: 0 | 1 = 0, o: Mood = {}): InkFrame => muratPose({ ...o, dip: t });
/** kayıt: eksen sütunu (figür 3 px sağa oturur, dirsek panele girmez) ve taban satırı */
export const MURAT_FOOT: Pt = [CANVAS.at[0] - 3, 557];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const MURAT_FEET: [number, number, number][] = [
  [-39, -2, 27],
  [30, 0, 22],
];
export const MURAT_SHADE = '#12140c';
/** bekleyiş: nefes, buhar, yandan tek bakış; sonuncusu kırpma */
export const MURAT_IDLE: readonly (() => InkFrame)[] = [
  () => stageMurat(),
  () => stageMurat(0, { curl: -1 }),
  () => stageMurat(1, { curl: -1, look: 3, brow: [1, -3] }),
  () => stageMurat(1, { look: 3, brow: [1, -3] }),
  () => stageMurat(0, { blink: true }),
];
