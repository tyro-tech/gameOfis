import type { Pt } from './cel';
import {
  at,
  fingers,
  fist,
  grip,
  limb,
  loc,
  openHand,
  out,
  poly,
  slab,
  sleeve,
  type CoatTone,
  type Loc,
} from './ibo-ink-figure';
import { steam } from './murat-ink-figure';
import {
  any,
  flip,
  INK,
  InkPad,
  inOval,
  inPoly,
  lee,
  MID,
  smooth,
  type InkFrame,
  type Mask,
} from './pinar-ink';
import { gaze, INK_H } from './pinar-ink-figure';

/**
 * Kurumsal Hüseyin, mürekkep dili: büyük figür 240×184. Kare anahtarları ve sırası bugünkü `huseyin-art.ts` ile aynı
 * (`huseyinf_0..8`: bekleyiş, not alır ×2, ajanda kapanır, tek tuş, herkese iletildi, ceket iliklenir, laf ×2).
 * Araçlar `pinar-ink.ts`'ten, eller ve kol `ibo-ink-figure.ts`'ten.
 *
 * Kim: 40, birim müdürü. Kusursuzluk duruşta: omuz çizgisi cetvelle çekilmiş, baş dik, iki kaş eşit kalkık, ağızda
 * göze ulaşmayan aynı kibar gülümseme. Kahve dalgalı saç, temiz kesilmiş kirli sakal, ağız köşesinde tütün çubuğu; kırık
 * beyaz takım, açık mavi gömlek, bordo kravat ve ajanda, altın kordonlu kart (yazı yok). Onay = tırtıllı mühür içinde tek
 * tik; ekranlarda okunur yazı, marka, bilinen arayüz yok. Gövde koordinatı: u = x − yüz ortası.
 */
export const HUSEYIN_PAL = {
  skin: '#f1bd96',
  skinSh: '#c98663',
  skinHi: '#fde0bf',
  lid: '#dfa580',
  stub: '#d5a084',
  stubSh: '#ab7058',
  lip: '#bd6a60',
  hair: '#5b3a26',
  hairLo: '#2f1c13',
  hairMid: '#83583a',
  hairHi: '#b98a5d',
  gray: '#b3a596',
  rim: '#ff9a3c',
  suit: '#dde2ea',
  suitSh: '#9ca8bd',
  suitHi: '#ffffff',
  shirt: '#a9caf0',
  shirtSh: '#6f98d0',
  shirtHi: '#e4f2ff',
  wine: '#8f2239',
  wineSh: '#561122',
  wineHi: '#cb4d61',
  gold: '#e3ae3a',
  goldSh: '#97681c',
  blue: '#3e67a9',
  page: '#fff6e3',
  pageSh: '#cfc1a3',
  dark: '#252a38',
  darkHi: '#626c8c',
  line: '#b7b2b8',
  amber: '#ff9a3c',
  amberSh: '#c75d1a',
  amberHi: '#ffd28e',
} as const;
const P = HUSEYIN_PAL,
  COAT: CoatTone = {
    coat: P.suit,
    coatSh: P.suitSh,
    coatHi: P.suitHi,
    shirtHi: P.shirtHi,
    shirtSh: P.shirtSh,
    rim: P.rim,
  };

/** Ağızdaki buharlı çubuk: `false` figürden ve sahadan (buharı, vurulunca uçanı dahil) kaldırır; avatarda çubuk yok. */
export const STICK: boolean = true;
/** İskelet (kaynak birimi). Test bu sayıları ölçer. */
export const HUSEYIN_INK_BONES = {
  /** ceket dahil omuz genişliği */
  shoulder: 1.64 * INK_H,
  joint: [436, 1190] as Pt,
  upper: 1.3 * INK_H,
  fore: 1.05 * INK_H,
  hand: 0.7 * INK_H,
  palm: 0.33 * INK_H,
};
const neg = (p: Pt[]): Pt[] => p.map(([u, y]) => [-u, y]),
  curve = (...p: Pt[]): Mask => inPoly(at(smooth(p, 5)));

// ---------- baş
/** uzunca oval: elmacık yüksek, çeneye düzgün incelir (İbrahim köşeli, Murat geniş, Mahmut yuvarlak) */
const JAW: Pt[] = [
    [120, 330],
    [200, 410],
    [216, 520],
    [216, 630],
    [206, 730],
    [182, 816],
    [136, 888],
    [74, 930],
  ],
  FACE = curve(...JAW, ...neg(JAW).reverse()),
  EAR: Pt[] = [
    [204, 636],
    [236, 616],
    [254, 640],
    [248, 700],
    [230, 748],
    [204, 756],
  ],
  /** dalgalı, hacimli: kulağın üstünü örter, iki kâkül alna düşer */
  HAIR: Pt[] = [
    [-212, 690],
    [-240, 640],
    [-252, 580],
    [-242, 530],
    [-260, 470],
    [-250, 410],
    [-258, 356],
    [-226, 306],
    [-190, 280],
    [-168, 244],
    [-112, 242],
    [-76, 216],
    [-16, 230],
    [36, 212],
    [92, 234],
    [146, 232],
    [180, 266],
    [226, 292],
    [240, 344],
    [264, 390],
    [252, 444],
    [266, 500],
    [250, 552],
    [256, 606],
    [240, 650],
    [212, 690],
    [200, 640],
    [206, 570],
    [190, 510],
    [192, 452],
    [170, 414],
    [152, 402],
    [124, 442],
    [78, 462],
    [90, 422],
    [46, 402],
    [14, 446],
    [-36, 488],
    [-92, 498],
    [-64, 452],
    [-62, 416],
    [-108, 414],
    [-152, 462],
    [-180, 504],
    [-192, 552],
    [-206, 600],
    [-200, 650],
  ],
  crop = curve(...HAIR),
  /** avatar boyu: tepedeki dalga 1 px'lik tüy bırakmasın */
  cropSmall = curve(...HAIR.map(([u, y]): Pt => [u, Math.max(y, 250)]));
/** `rim`: sağ kenardaki turuncu ışığın eni; `fine` kapalı: avatar boyu */
export function huseyinHead(
  pad: InkPad,
  face: (X: number, row: (y: number) => number) => void,
  rim = 1,
  fine = true,
) {
  for (const s of [-1, 1]) {
    const m = poly(...EAR.map(([u, y]): Pt => [u * s * (fine ? 1 : 1.1), y]));
    pad.shape(m, s < 0 ? P.skin : P.skinSh, [
      [P.skinSh, poly([s * 218, 650], [s * 238, 644], [s * 236, 700], [s * 218, 716])],
      ...(s > 0 && fine ? ([[P.rim, lee(m, 15 * rim)]] as [string, Mask][]) : []),
    ]);
  }
  pad.shape(FACE, P.skin, [
    [P.skinSh, lee(FACE, 24, -10)],
    [P.skinSh, poly([226, 690], [170, 732], [150, 800], [164, 880], [130, 940], [226, 940])],
    // kirli sakal: çene hattını temiz bir şerit gibi izler, dudak üstünde ince bant
    [
      P.stub,
      (x, y) => FACE(x, y) && y > 752 && ((x - MID) / 150) ** 2 + ((y - 772) / 118) ** 2 > 1 && x < MID + 158,
    ],
    [P.stub, poly([-74, 804], [74, 804], [104, 838], [-104, 838])],
    [
      P.stubSh,
      (x, y) =>
        FACE(x, y) && y > 752 && ((x - MID) / 150) ** 2 + ((y - 772) / 118) ** 2 > 1 && x >= MID + 150,
    ],
    [
      P.skinHi,
      any(
        poly([-146, 520], [-86, 506], [-84, 536], [-140, 548]),
        curve([-196, 700], [-150, 694], [-126, 716], [-150, 742], [-190, 738]),
      ),
    ],
  ]);
  face(Math.round(pad.at[0] + pad.shift[0]), (y) => Math.round((y - 44) * pad.k + pad.at[1] + pad.shift[1]));
  const hair = fine ? crop : cropSmall;
  pad.shape(hair, P.hair, [
    // dalgalar: hepsi soldan sağa kalkıp kâküle dökülür
    [
      P.hairMid,
      curve([-234, 450], [-230, 360], [-184, 304], [-140, 296], [-168, 346], [-166, 400], [-206, 476]),
    ],
    [
      P.hairMid,
      curve(
        [-74, 474],
        [-10, 424],
        [24, 356],
        [14, 300],
        [64, 256],
        [0, 256],
        [-70, 280],
        [-34, 336],
        [-44, 400],
      ),
    ],
    [
      P.hairMid,
      curve([92, 444], [122, 372], [104, 310], [150, 264], [196, 300], [160, 340], [160, 392], [124, 432]),
    ],
    [P.hairMid, curve([204, 460], [184, 390], [208, 322], [238, 380], [234, 450], [216, 490])],
    [P.hairHi, curve([-36, 420], [-6, 366], [-10, 312], [18, 278], [-24, 292], [-20, 340])],
    [P.hairHi, curve([126, 372], [122, 318], [152, 284], [172, 300], [142, 330])],
    [P.hairHi, curve([-212, 400], [-198, 346], [-162, 316], [-182, 356], [-196, 410])],
    ...(fine
      ? ([
          [P.hairLo, limb(6, [-84, 480], [-56, 400], [-72, 330], [-104, 262])],
          [P.hairLo, limb(6, [44, 404], [68, 350], [54, 300], [92, 246])],
          [P.hairLo, limb(6, [182, 420], [172, 360], [198, 296])],
          [P.hairLo, limb(6, [-226, 540], [-200, 480], [-160, 430], [-140, 370])],
          [P.hairLo, limb(6, [234, 540], [214, 490], [204, 440])],
        ] as [string, Mask][])
      : []),
    // şakakta hafif kır
    [
      P.gray,
      (x, y) =>
        Math.abs(x - MID) > (fine ? 206 : 226) &&
        y > 560 &&
        y < 680 &&
        (fine ? (y + Math.abs(x - MID)) % 40 < 17 : true),
    ],
    [P.rim, (x, y) => lee(hair, 17 * rim)(x, y) && x > MID + 150 && y > 280 && y < 560],
  ]);
}

/** yüz haritalarının harfleri */
export const HKEY: Record<string, string> = {
  l: INK,
  c: P.skinSh,
  v: P.lid,
  w: '#fffaf0',
  W: '#d8cdd0',
  E: '#22130c',
  I: '#5a3a1e',
  i: '#96683a',
  g: '#ffffff',
  b: P.hairLo,
  B: P.hair,
  s: P.stubSh,
  S: P.skinSh,
  h: P.skinHi,
  r: P.lip,
  M: '#5a1a22',
  t: '#fffaf0',
  a: P.suitHi,
  A: '#a9aebb',
};
/** ölçülü bakış: kapak düz iner, dış köşe hafif yukarı; gülümseme buraya ulaşmaz (dış köşe solda) */
const EYES: Record<'calm' | 'down' | 'shut' | 'proud', string[]> = {
    calm: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      'll.vvvvvvvvvvvvvv..',
      '.llllllllllllllll..',
      '..llllllllllllllll.',
      '...wwwEEEEEEWWWll..',
      '....wwEggEEIwwww...',
      '....wwEggEIIwww....',
      '.....wwIIiiww......',
      '......cccccccc.....',
    ],
    down: [
      '...................',
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      'lvvvvvvvvvvvvvvvvv.',
      '.llvvvvvvvvvvvvvll.',
      '..lllllllllllllll..',
      '....lWEEEEWlll.....',
      '......cccccccc.....',
    ],
    shut: [
      '...................',
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      'l.vvvvvvvvvvvvvvv.l',
      'llvvvvvvvvvvvvvvvll',
      '.lllvvvvvvvvvvlll..',
      '...llllllllllll....',
      '.....cccccccc......',
    ],
    proud: [
      '...................',
      '....ccccccccccc....',
      '..vvvvvvvvvvvvvvv..',
      '.vvvvvvvvvvvvvvvvv.',
      'l.vvvvvvvvvvvvvvv..',
      '.lllllllllllllllll.',
      '..llWWEEEEEEWWWll..',
      '....wwEEEEIIwww....',
      '......cccccccc.....',
    ],
  },
  /** taranmış gibi ince, yüksek kemerli; ikisi hep eşit */
  BROW = [
    '........bbbbbbb.....',
    '....bbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbbbbb',
    'bbbbbbb....bbbbbbbbb',
    'bb............bbbbb.',
  ],
  MOUTHS = {
    /** köşeler cetvelle ölçülmüş gibi eşit kalkık */
    smile: [
      'll...................ll',
      '.ll.................ll.',
      '..lll.............lll..',
      '....lllllllllllllll....',
      '......rrrrrrrrrrr......',
      '.......................',
      '........sssssss........',
    ],
    hum: [
      '.....................',
      '..l...............l..',
      '...lllllllllllllll...',
      '.....rrrrrrrrrrr.....',
      '.....................',
      '.......sssssss.......',
    ],
    pleased: [
      'll.....................ll',
      '.ll...................ll.',
      '..lll...............lll..',
      '....llll.........llll....',
      '.......lllllllllll.......',
      '........rrrrrrrrr........',
      '.........................',
      '.........sssssss.........',
    ],
    talk: [
      'll...................ll',
      '.lllllllllllllllllllll.',
      '..ltttttttttttttttttl..',
      '..ltttttttttttttttttl..',
      '...ltttttttttttttttl...',
      '....lMMMMMMMMMMMMMl....',
      '.....lllllllllllll.....',
      '.......rrrrrrrrr.......',
      '........sssssss........',
    ],
    talk2: [
      'll...................ll',
      '.lllllllllllllllllllll.',
      '..ltttttttttttttttttl..',
      '...ltttttttttttttttl...',
      '....lllllllllllllll....',
      '......rrrrrrrrrrr......',
      '.......................',
      '........sssssss........',
    ],
  };
interface Face {
  look?: number;
  eyes?: keyof typeof EYES;
  mouth?: keyof typeof MOUTHS;
  /** iki kaşın ortak satır kayması (− yukarı) */
  brow?: number;
  /** tütün çubuğunun eğimi */
  stick?: number;
  vapor?: boolean;
}
function face(pad: InkPad, X: number, row: (y: number) => number, o: Face) {
  const e = row(645) - 5,
    kind = o.eyes ?? 'calm',
    open = kind === 'calm' || kind === 'proud',
    g = (q: string[]) => (open ? gaze(q, o.look ?? 0) : q),
    b = row(556) - 3 + (o.brow ?? 0);
  pad.stamp(X - 25, e, g(EYES[kind]), HKEY).stamp(X + 6, e, g(flip(EYES[kind])), HKEY);
  pad.stamp(X - 25, b, BROW, HKEY).stamp(X + 5, b, flip(BROW), HKEY);
  // burun: dar ve düz
  pad.spot(poly([-18, 620], [-5, 620], [-3, 750], [-20, 750]), P.skinHi);
  pad.spot(poly([12, 600], [20, 650], [38, 750], [32, 776], [14, 770], [8, 740]), P.skinSh);
  pad.stamp(X - 5, row(774), ['l.........l', '.lll.s.lll.'], HKEY);
  // burun kanadından gülümsemenin köşesine
  for (const s of [-1, 1]) pad.spot(limb(4, [s * 62, 772], [s * 98, 800], [s * 106, 822]), P.skinSh);
  const m = MOUTHS[o.mouth ?? 'smile'];
  pad.stamp(X - (m[0].length - 1) / 2, row(842) - 3, m, HKEY);
}
/** tütün çubuğu: ağız köşesinden dışarı, ucu gri; buhar yüzün dışında yükselir */
function stick(pad: InkPad, a = -0.12, vapor = false) {
  if (!STICK) return;
  const f: Loc = { o: [84, 846], a },
    m = loc(f, slab(0, -13, 178, 13, 5));
  pad.shape(m, P.suitHi, [
    ['#a9aebb', loc(f, (x) => x > 126)],
    [P.suitSh, loc(f, (x, y) => y > 4 && x < 126)],
  ]);
  if (vapor) {
    const [u, y] = out(f, [200, -30]);
    steam(pad, [u + 14, y], 190, 1, 11);
  }
}

// ---------- giysi
/** `shut`: ceket ilikli (iç kenar düğmede birleşir) */
const coat = (shut: boolean): Pt[] => [
    [92, 1004],
    [150, 994],
    [290, 1026],
    [440, 1056],
    [528, 1100],
    [550, 1184],
    [558, 1480],
    ...(shut
      ? ([
          [-16, 1480],
          [-16, 1400],
        ] as Pt[])
      : ([[92, 1480]] as Pt[])),
  ],
  lapel = (shut: boolean): Pt[] => [
    [132, 996],
    [182, 1000],
    [252, 1068],
    [214, 1100],
    [294, 1126],
    ...(shut
      ? ([
          [20, 1412],
          [-8, 1396],
          [74, 1230],
        ] as Pt[])
      : ([
          [140, 1480],
          [84, 1480],
          [92, 1290],
        ] as Pt[])),
  ];
/** `fine` kapalı: avatar boyu (kart, düğme ve kol dikişi basılmaz) */
export function huseyinTorso(pad: InkPad, rim = 1, fine = true, shut = false) {
  pad.shape(poly([-94, 850], [94, 850], [100, 1050], [-100, 1050]), P.skinSh, [
    [P.skin, poly([-104, 936], [-40, 936], [-46, 1060], [-110, 1060])],
  ]);
  pad.shape(poly([-150, 1000], [150, 1000], [150, 1480], [-150, 1480]), P.shirt, [
    [P.shirtSh, poly([52, 1000], [160, 1000], [160, 1490], [52, 1490])],
    [P.shirtHi, poly([-104, 1120], [-74, 1120], [-74, 1480], [-100, 1480])],
  ]);
  // kravat: düğüm + dümdüz inen yüz
  pad.shape(poly([-26, 1120], [26, 1120], [54, 1420], [50, 1490], [-50, 1490], [-54, 1420]), P.wine, [
    [P.wineSh, poly([14, 1120], [60, 1120], [60, 1490], [22, 1490])],
    [P.wineHi, poly([-20, 1136], [-8, 1136], [-20, 1300], [-34, 1300])],
    ...(fine ? ([[P.wineSh, (x, y) => (x - MID + y) % 78 < 16 && x < MID + 14]] as [string, Mask][]) : []),
  ]);
  pad.shape(poly([-34, 1046], [34, 1046], [46, 1070], [26, 1130], [-26, 1130], [-46, 1070]), P.wine, [
    [P.wineSh, poly([10, 1040], [50, 1040], [50, 1140], [14, 1140])],
    [P.wineHi, poly([-32, 1062], [-12, 1062], [-16, 1084], [-28, 1084])],
  ]);
  for (const s of [-1, 1]) {
    const by = (p: Pt[]): Pt[] => p.map(([u, y]) => [u * s, y]),
      m = poly(...by(coat(shut))),
      l = poly(...by(lapel(shut)));
    pad.shape(m, P.suit, [
      [
        P.suitSh,
        s > 0
          ? poly([398, 1000], [600, 1000], [600, 1490], [406, 1490])
          : poly([-600, 1310], [-440, 1270], [-406, 1490], [-600, 1490]),
      ],
      ...(s < 0
        ? ([[P.suitHi, poly([-452, 1078], [-310, 1046], [-262, 1056], [-300, 1088], [-470, 1130])]] as [
            string,
            Mask,
          ][])
        : [[P.rim, (x: number, y: number) => lee(m, 20 * rim, -8)(x, y) && x > MID + 380] as [string, Mask]]),
    ]);
    if (fine) pad.shape(poly([s * 392, 1180], [s * 412, 1160], [s * 412, 1480], [s * 392, 1480]), INK, [], 0);
    pad.shape(l, s > 0 ? P.suit : P.suitHi, [
      [P.suitSh, s > 0 ? lee(l, 40, -6) : lee(l, 20, 8)],
      ...(s < 0 ? ([[P.suit, lee(l, 52, 0)]] as [string, Mask][]) : []),
    ]);
  }
  // yaka: iki sivri uç, kravat düğümünün iki yanında aynı açı
  const flap: Pt[] = [
    [104, 962],
    [142, 996],
    [118, 1120],
    [40, 1064],
    [24, 1040],
  ];
  pad.shape(poly(...neg(flap)), P.shirtHi, [
    [P.shirt, poly([-160, 1080], [-20, 1036], [-30, 1076], [-118, 1140])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([34, 1048], [112, 992], [116, 1016], [46, 1070])]]);
  if (shut && fine) pad.shape(inOval(MID + 4, 1420, 17, 17), P.dark, [[P.darkHi, inOval(MID, 1414, 7, 7)]]);
  if (!fine) return;
  // altın kordon ve yaka kartı (foto lekesi + çizgi, yazı yok)
  const cord = any(
    limb(7, [-128, 1016], [-40, 1190], [168, 1306]),
    limb(7, [146, 1010], [212, 1150], [208, 1306]),
  );
  pad.shape(cord, P.gold, [[P.goldSh, lee(cord, 4, 8)]], 1);
  const card: Loc = { o: [192, 1382], a: 0.04 },
    box = loc(card, slab(-74, -78, 74, 92, 10));
  pad.shape(box, P.page, [
    [P.pageSh, lee(box, 12, 12)],
    [P.blue, loc(card, (_, y) => y < -44)],
    [P.skinSh, loc(card, slab(-54, -26, -8, 40, 4))],
    [P.hair, loc(card, slab(-54, -26, -8, -4, 4))],
    [P.line, any(loc(card, slab(10, -22, 54, -10, 0)), loc(card, slab(10, 6, 44, 18, 0)))],
    [P.amber, loc(card, slab(10, 30, 54, 44, 0))],
  ]);
}

// ---------- telefon, ajanda, mühür, balon
type Screen = 'list' | 'button' | 'sent';
const tick = (r: number): Pt[] => [
  [-0.44 * r, 0.02 * r],
  [-0.12 * r, 0.34 * r],
  [0.48 * r, -0.36 * r],
];
/** `k` ölçek; ekran bize dönük, içindekiler soyut */
function phone(pad: InkPad, f: Loc, k: number, screen: Screen) {
  const W = 112 * k,
    H = 210 * k,
    body = loc(f, slab(-W, -H, W, H, 34 * k)),
    glass = loc(f, slab(-W + 18 * k, -H + 34 * k, W - 18 * k, H - 34 * k, 10 * k)),
    row = (y: number, x1: number, x0 = -64): Mask => loc(f, slab(x0 * k, y * k - 9, x1 * k, y * k + 9, 4));
  pad.shape(body, P.dark, [
    [P.darkHi, loc(f, (x) => x < -W + 11 * k)],
    [P.rim, (x, y) => lee(body, 9)(x, y) && loc(f, (u) => u > 0)(x, y)],
  ]);
  if (screen === 'sent')
    pad.shape(
      glass,
      P.amber,
      [
        [P.amberHi, loc(f, (x, y) => x + y * 0.8 < -70 * k)],
        ['#ffffff', loc(f, inLimb2(tick(96 * k), 17 * k))],
      ],
      1,
    );
  else
    pad.shape(
      glass,
      P.page,
      [
        [P.pageSh, loc(f, (_, y) => y > H - 48 * k)],
        [P.line, any(row(-126, 34), row(-84, 60), row(-42, 14))],
        ...(screen === 'list'
          ? ([
              [P.line, row(44, 60)],
              [P.amber, row(96, 40)],
            ] as [string, Mask][])
          : []),
      ],
      1,
    );
  if (screen === 'button') {
    pad.shape(
      loc(f, inOval(-10 * k, 44 * k, 58 * k, 58 * k)),
      P.amber,
      [
        [P.amberSh, loc(f, (x, y) => (x + 14 * k) ** 2 + (y - 38 * k) ** 2 > (52 * k) ** 2)],
        // düz ok: ileri
        [
          '#ffffff',
          loc(
            f,
            any(
              inLimb2(
                [
                  [-36 * k, 44 * k],
                  [14 * k, 44 * k],
                ],
                8 * k,
              ),
              inLimb2(
                [
                  [-6 * k, 22 * k],
                  [16 * k, 44 * k],
                  [-6 * k, 66 * k],
                ],
                8 * k,
              ),
            ),
          ),
        ],
      ],
      1,
    );
  }
}
const inLimb2 =
  (p: Pt[], r: number): Mask =>
  (x, y) =>
    p.slice(1).some((b, i) => {
      const a = p[i],
        ex = b[0] - a[0],
        ey = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey)));
      return (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 <= r * r;
    });
/** telefonu tutan el: avuç arkada, dört parmak sağ kenarı sarar, başparmak solda (`press`: düğmede) */
function phoneHand(pad: InkPad, f: Loc, k: number, screen: Screen, press = false, rim = 1) {
  const W = 112 * k;
  sleeve(pad, [f.o[0] - 40, 1800], out(f, [16, 210 * k + 168]), 112, 88, rim, COAT);
  const palm = loc(
    f,
    inPoly([
      [-W + 6, 60],
      [W + 26, 40],
      [W + 14, 210 * k + 40],
      [92, 210 * k + 132],
      [-62, 210 * k + 132],
      [-W - 20, 210 * k - 10],
    ]),
  );
  pad.shape(palm, P.skin, [[P.skinSh, lee(palm, 26, 30)]]);
  phone(pad, f, k, screen);
  fingers(
    pad,
    f,
    [34, 46, 42, 28].map((tip, i): Pt[] => {
      const y = 22 + i * 54;
      return [
        [W + 22, y + 8],
        [W - 6, y],
        [W - tip, y + 3],
      ];
    }),
    false,
    P,
  );
  fingers(
    pad,
    f,
    [
      press
        ? [
            [-W - 18, 210 * k + 10],
            [-W + 14, 210 * k - 70],
            [-32 * k, 66 * k],
          ]
        : [
            [-W - 16, 210 * k + 10],
            [-W - 20, 210 * k - 90],
            [-W + 18, 210 * k - 160],
          ],
    ],
    true,
    P,
  );
}
/** kapalı ajanda: bordo kapak, sırt koyu, altın plaka, lastik */
function book(pad: InkPad, f: Loc, w = 150, h = 210) {
  const page = loc(f, slab(-w + 10, -h + 14, w + 38, h - 8, 10)),
    m = loc(f, slab(-w, -h, w, h, 20));
  pad.shape(page, P.page, [[P.pageSh, loc(f, (x, y) => (y + 4000) % 34 < 12 && x > w)]]);
  pad.shape(m, P.wine, [
    [P.wineSh, loc(f, (x) => x < -w + 46)],
    [
      P.wineHi,
      loc(f, (x, y) => (y < -h + 16 && x > -w + 46) || (x + y * 0.5 > -20 && x + y * 0.5 < 22 && y < 40)),
    ],
    [P.wineSh, lee(m, 14, 18)],
  ]);
  pad.shape(
    loc(f, slab(-30, -h + 62, 66, -h + 100, 4)),
    P.gold,
    [[P.goldSh, loc(f, (_, y) => y > -h + 88)]],
    1,
  );
  pad.shape(loc(f, slab(w - 52, -h, w - 32, h, 0)), P.wineSh, [], 1);
}
/** açık ajanda göğüste: `n` yazılmış satır (soyut çizgi) */
function notes(pad: InkPad, n: number) {
  pad.shape(poly([-356, 1226], [0, 1258], [356, 1226], [384, 1500], [-384, 1500]), P.wine, [
    [P.wineSh, poly([0, 1250], [400, 1200], [400, 1500], [0, 1500])],
  ]);
  for (const s of [-1, 1]) {
    const m = poly([0, 1276], [s * 120, 1236], [s * 330, 1232], [s * 352, 1500], [0, 1500]),
      q = (y: number, a: number, b: number) =>
        limb(
          6,
          [s > 0 ? a : -b - 20, y - (s > 0 ? a : b) * 0.05],
          [s > 0 ? b : -a - 20, y - (s > 0 ? b : a) * 0.05],
        );
    pad.shape(m, P.page, [
      [
        P.pageSh,
        s > 0
          ? poly([0, 1200], [44, 1200], [36, 1500], [0, 1500])
          : poly([-26, 1200], [0, 1200], [0, 1500], [-26, 1500]),
      ],
      s < 0
        ? [P.line, any(q(1310, 60, 270), q(1354, 60, 290), q(1398, 60, 240), q(1442, 60, 290))]
        : [
            P.blue,
            any(
              ...[
                [1310, 270],
                [1354, 230],
                [1398, 170],
                [1442, 120],
              ]
                .slice(0, n)
                .map(([y, b]) => q(y, 66, b)),
            ),
          ],
    ]);
  }
  sleeve(pad, [-560, 1640], [-452, 1456], 114, 88, 0, COAT);
  grip(pad, { o: [-10, 1330], a: 0.05 }, 336, -26, 1, false, P);
}
/** kalem tutan el, sağ alttan gelir; `o` kalemin ucu */
function writing(pad: InkPad, o: Pt, a = 0) {
  const f: Loc = { o, a };
  sleeve(pad, [600, 1700], out(f, [252, 132]), 112, 86, 1, COAT);
  const back = loc(
    f,
    inPoly([
      [70, -56],
      [150, -72],
      [214, -10],
      [222, 80],
      [170, 128],
      [84, 110],
      [58, 30],
    ]),
  );
  pad.shape(back, P.skin, [[P.skinSh, lee(back, 14, 34)]]);
  fingers(
    pad,
    f,
    [
      [
        [150, 86],
        [96, 100],
        [52, 92],
      ],
      [
        [140, 38],
        [86, 48],
        [42, 42],
      ],
    ],
    false,
    P,
  );
  const pen = loc(
    f,
    inLimb2(
      [
        [0, 0],
        [132, -196],
      ],
      13,
    ),
  );
  pad.shape(pen, P.wine, [
    [
      P.wineHi,
      loc(
        f,
        inLimb2(
          [
            [20, -44],
            [120, -194],
          ],
          4,
        ),
      ),
    ],
    [P.gold, loc(f, (_, y) => y > -30 || (y < -106 && y > -124))],
  ]);
  fingers(
    pad,
    f,
    [
      [
        [150, -26],
        [100, -58],
        [44, -28],
      ],
    ],
    true,
    P,
  );
}
/** onay mührü: tırtıllı turuncu daire, tek tik; `alt` bordo; `w` < 1 yan döner */
function seal(pad: InkPad, [u, y]: Pt, r: number, a = 0, alt = false, w = 1) {
  const f: Loc = { o: [u, y], a },
    n = r > 54 ? 12 : 9,
    star = loc(f, (x, v) => Math.hypot(x / w, v) < r * (0.98 + 0.055 * Math.cos(n * Math.atan2(v, x / w)))),
    [c, sh, hi] = alt ? [P.wine, P.wineSh, P.wineHi] : [P.amber, P.amberSh, P.amberHi];
  pad.shape(star, c, [
    [sh, lee(star, r * 0.22, r * 0.24)],
    [hi, loc(f, (x, v) => (x / w) ** 2 + v * v < (r * 0.86) ** 2 && x / w + v < -r * 0.62)],
    ['#ffffff', loc(f, (x, v) => inLimb2(tick(r), Math.max(9, r * 0.17))(x / w, v))],
  ]);
}
/** mesaj balonu: iki gri çizgi (yazı yok) */
function bubble(pad: InkPad, [u, y]: Pt, w: number, h: number, s: 1 | -1 = 1) {
  const f: Loc = { o: [u, y], a: 0 },
    m = loc(
      f,
      any(
        slab(-w, -h, w, h, h * 0.6),
        inPoly([
          [-s * w * 0.62, h * 0.6],
          [-s * w * 0.1, h * 0.6],
          [-s * w * 0.66, h * 1.7],
        ]),
      ),
    );
  pad.shape(m, P.suitHi, [
    [P.pageSh, lee(m, 9, 13)],
    [
      P.line,
      loc(
        f,
        any(
          slab(-w * 0.62, -h * 0.42, w * 0.6, -h * 0.42 + 14, 0),
          slab(-w * 0.62, h * 0.14, w * 0.2, h * 0.14 + 14, 0),
        ),
      ),
    ],
  ]);
}
/** kısa vurgu çizgisi */
const ray = (pad: InkPad, [u, y]: Pt, a: number, r0: number, r1: number) => {
  const c = Math.cos(a),
    q = Math.sin(a);
  pad.shape(limb(8, [u + c * r0, y + q * r0], [u + c * r1, y + q * r1]), P.suitHi, [], 1);
};

// ---------- pozlar
interface Pose extends Face {
  head?: Pt;
  rim?: number;
  shut?: boolean;
  back?(pad: InkPad): void;
  front(pad: InkPad): void;
}
const BOOK: Loc = { o: [-352, 1338], a: -0.1 },
  /** ajanda koltuk altında: kapağı dışarıdan saran el */
  hug = (pad: InkPad) => {
    book(pad, BOOK);
    grip(pad, BOOK, 150, -50, 1, false, P);
  },
  PHONE: Loc = { o: [586, 1030], a: 0.06 },
  /** yakada kalan küçük mühür */
  pin = (pad: InkPad) => seal(pad, [-196, 1204], 44, -0.1);
const talk = (mouth: 'talk' | 'talk2', lift: number): Pose => ({
  mouth,
  brow: lift ? -1 : -2,
  stick: lift ? -0.04 : -0.2,
  shut: true,
  front(pad) {
    pin(pad);
    const h: Loc = { o: [-446, 1204 + lift], a: -0.5, m: -1 };
    sleeve(pad, [-400, 1740], out(h, [-6, 156]), 112, 86, 0, COAT);
    openHand(pad, h, P);
    phoneHand(pad, PHONE, 1, 'sent');
  },
});
export const HUSEYIN_INK_POSES: Pose[] = [
  // 0 bekleyiş
  {
    vapor: true,
    front(pad) {
      hug(pad);
      phoneHand(pad, PHONE, 1, 'list');
    },
  },
  // 1–2 boss'u dinler, not alır
  {
    look: 2,
    mouth: 'hum',
    brow: -2,
    head: [0, -1],
    vapor: true,
    front(pad) {
      notes(pad, 2);
      writing(pad, [214, 1360]);
    },
  },
  {
    eyes: 'down',
    head: [0, 2],
    front(pad) {
      notes(pad, 4);
      writing(pad, [150, 1430], -0.08);
    },
  },
  // 3 ajanda tak diye kapanır, telefon kalkar
  {
    brow: -1,
    rim: 1.4,
    front(pad) {
      const f: Loc = { o: [-436, 1030], a: -0.22 };
      sleeve(pad, [-440, 1740], out(f, [-120, 300]), 114, 88, 0, COAT);
      book(pad, f);
      grip(pad, f, 150, 10, 1, false, P);
      for (const a of [-2.2, -1.85, -1.5]) ray(pad, [-446, 1030], a, 288, 344);
      phoneHand(pad, { o: [580, 1020], a: 0.02 }, 1.06, 'button', false, 1.4);
    },
  },
  // 4 imza: tek tuş
  {
    eyes: 'down',
    mouth: 'pleased',
    rim: 2,
    front(pad) {
      hug(pad);
      const f: Loc = { o: [452, 1120], a: -0.04 };
      for (const a of [-1.86, -1.6, -1.34]) ray(pad, [450, 1110], a, 306, 356);
      phoneHand(pad, f, 1.22, 'button', true, 2);
      bubble(pad, [404, 622], 84, 50);
      seal(pad, [570, 652], 76, 0.2);
      bubble(pad, [548, 476], 68, 40, -1);
      seal(pad, [396, 480], 48, -0.2);
    },
  },
  // 5 herkese iletildi: her yer mühür, kendisi kıpırdamaz
  {
    eyes: 'shut',
    mouth: 'pleased',
    brow: -2,
    head: [0, -1],
    rim: 1.6,
    front(pad) {
      hug(pad);
      phoneHand(pad, { o: [530, 1130], a: 0.05 }, 1, 'sent', false, 1.6);
      for (const [x, y, r, a, alt] of [
        [-480, 936, 88, -0.3, 0],
        [-388, 700, 62, 0.15, 1],
        [-556, 690, 50, 0.3, 0],
        [-446, 486, 80, -0.12, 0],
        [-576, 340, 46, 0, 1],
        [-392, 286, 54, 0.2, 0],
        [384, 424, 64, 0.2, 0],
        [572, 520, 82, -0.16, 0],
        [396, 610, 50, -0.2, 1],
        [590, 736, 58, 0.25, 1],
        [416, 800, 72, 0, 0],
      ])
        seal(pad, [x, y], r, a, !!alt);
    },
  },
  // 6 ceketini tek elle ilikler; mühürler iner, biri yakada kalır
  {
    eyes: 'proud',
    brow: -2,
    head: [0, -2],
    shut: true,
    vapor: true,
    front(pad) {
      pin(pad);
      const f: Loc = { o: [-186, 1410], a: -0.04 };
      sleeve(pad, [-500, 1560], out(f, [-196, 6]), 112, 86, 0, COAT);
      fist(
        pad,
        f,
        [
          [30, -76],
          [110, -60],
          [172, -12],
        ],
        P,
      );
      seal(pad, [-500, 820], 66, 0.5, false, 0.5);
      seal(pad, [-400, 560], 48, 0.2, true);
      seal(pad, [620, 700], 78, -0.3);
      seal(pad, [470, 900], 52, 0.4, true);
      seal(pad, [600, 460], 46, 0, false, 0.5);
    },
  },
  talk('talk', 0),
  talk('talk2', 14),
];

/** Tek kare. */
export function huseyinInk(o: Pose): InkFrame {
  const pad = new InkPad(240, 184, 0.1286, [MID, 44], [104, 1], 2, 3),
    rim = o.rim ?? 1;
  o.back?.(pad);
  huseyinTorso(pad, rim, true, o.shut);
  pad.shift = o.head ?? [0, 0];
  huseyinHead(pad, (X, row) => face(pad, X, row, o), rim);
  stick(pad, o.stick, o.vapor);
  pad.shift = [0, 0];
  o.front(pad);
  return pad.frame(1, [2, 2]);
}
/** Bugünkü `HUSEYIN_FIGURE_FRAMES` ile aynı anahtarlar. */
export const HUSEYIN_INK_FIGURE: Record<string, () => InkFrame> = Object.fromEntries(
  HUSEYIN_INK_POSES.map((o, i) => [`huseyinf_${i}`, () => huseyinInk(o)]),
);
/** Yüz merkezi (kare pikseli) */
export const HUSEYIN_INK_FACE: Pt[] = HUSEYIN_INK_POSES.map(({ head = [0, 0] }) => [
  104 + head[0],
  78 + head[1],
]);
