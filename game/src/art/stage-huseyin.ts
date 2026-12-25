import type { Pt } from './cel';
import { HKEY, HUSEYIN_INK_POSES, HUSEYIN_PAL as P, huseyinHead } from './huseyin-ink-figure';
import { grip, hook, limb, loc, out, poly, slab, sleeve, type CoatTone, type Loc } from './ibo-ink-figure';
import { any, flip, INK, InkPad, inOval, MID, type InkFrame, type Mask } from './pinar-ink';
import { C, edge, G, L, px, R, T, U } from './stage-hale';
import { CANVAS, leg, stageFrame, stagePad, type ClothTone } from './stage-kit';

/**
 * Kurumsal Hüseyin, boydan (kayıt: `stage-look.ts`). Baş onaylı büyük figürden (`huseyin-ink-figure.ts`), telefonu
 * tutan el o figürün karesinden; tek düğme ilikli takımın eteği, pantolon, ayakkabı ve ajandayı üst kenarından tutan
 * el burada. Duruş: omuz çizgisi cetvelle çekilmiş, ağırlık sol bacakta, öbür ayak yarım adım dışarıda. Ağız ve eller
 * boş: çubuk yok (mağaza yaş sınırı kararı). Boy 6,25 baş. Ölçüler [eksene uzaklık, satır] pikseli (`stage-hale.ts`).
 */
const COAT: CoatTone = {
    coat: P.suit,
    coatSh: P.suitSh,
    coatHi: P.suitHi,
    shirtHi: P.shirtHi,
    shirtSh: P.shirtSh,
    rim: P.rim,
  },
  PANT = { base: '#d0d7e3', sh: '#93a0b8', hi: '#f4f7fc' },
  TROUSER: ClothTone = { ...PANT, rim: P.rim },
  SHOE = { base: '#33354c', sh: '#1d1f2e', hi: '#727a9c', sole: '#0f1018' };
type Spots = [string, Mask][];

// ---------- yüz: sahnedeki iki göz hâli ve ölçülü gülümseme (büyük figürdeki haritalar)
const EYES = {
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
    /** telefona bakar */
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
  },
  BROW = [
    '........bbbbbbb.....',
    '....bbbbbbbbbbbbbb..',
    '..bbbbbbbbbbbbbbbbbb',
    'bbbbbbb....bbbbbbbbb',
    'bb............bbbbb.',
  ],
  SMILE = [
    'll...................ll',
    '.ll.................ll.',
    '..lll.............lll..',
    '....lllllllllllllll....',
    '......rrrrrrrrrrr......',
    '.......................',
    '........sssssss........',
  ],
  /** iletildi: köşeler bir satır daha kalkar */
  PLEASED = [
    'll.....................ll',
    '.ll...................ll.',
    '..lll...............lll..',
    '....llll.........llll....',
    '.......lllllllllll.......',
    '........rrrrrrrrr........',
    '.........................',
    '.........sssssss.........',
  ];
type Eyes = keyof typeof EYES;
function face(pad: InkPad, X: number, row: (y: number) => number, eyes: Eyes, brow: number, glad: boolean) {
  const e = row(645) - 5,
    b = row(556) - 3 + brow,
    m = EYES[eyes],
    lip = glad ? PLEASED : SMILE;
  pad.stamp(X - 25, e, m, HKEY).stamp(X + 6, e, flip(m), HKEY);
  pad.stamp(X - 25, b, BROW, HKEY).stamp(X + 5, b, flip(BROW), HKEY);
  pad.spot(poly([-18, 620], [-5, 620], [-3, 750], [-20, 750]), P.skinHi);
  pad.spot(poly([12, 600], [20, 650], [38, 750], [32, 776], [14, 770], [8, 740]), P.skinSh);
  pad.stamp(X - 5, row(774), ['l.........l', '.lll.s.lll.'], HKEY);
  for (const s of [-1, 1]) pad.spot(limb(4, [s * 62, 772], [s * 98, 800], [s * 106, 822]), P.skinSh);
  pad.stamp(X - (lip[0].length - 1) / 2, row(842) - 3, lip, HKEY);
}

// ---------- ayakkabı, pantolon
function shoes(pad: InkPad) {
  const b = C(
    [30, 548],
    [29, 559],
    [28, 568],
    [31, 572],
    [66, 573],
    [81, 571],
    [83, 565],
    [74, 559],
    [62, 551],
    [55, 544],
  );
  pad.shape(b, SHOE.base, [
    [SHOE.sh, edge(b, 5, 4)],
    [SHOE.hi, C([54, 553], [62, 555], [72, 561], [69, 563], [59, 559])],
    [SHOE.sh, L(0.8, [58, 556], [54, 564], [55, 569])],
    [SHOE.sole, (_, y) => R(y) > 569.6],
    [P.rim, (x, y) => edge(b, 2)(x, y) && R(y) < 569],
  ]);
  const a = C(
    [-37, 546],
    [-41, 557],
    [-46, 565],
    [-46, 572],
    [-38, 575],
    [-15, 575],
    [-8, 572],
    [-8, 562],
    [-11, 546],
  );
  pad.shape(a, SHOE.base, [
    [SHOE.sh, edge(a, 8, 3)],
    [SHOE.hi, C([-36, 558], [-31, 556], [-33, 564], [-39, 568], [-41, 565])],
    [SHOE.sh, L(0.8, [-42, 563], [-27, 559], [-10, 563])],
    [SHOE.sole, (_, y) => R(y) > 571.6],
  ]);
}
function trousers(pad: InkPad) {
  // gevşek bacak: hafif dışa
  leg(
    pad,
    px([
      [-2, 300],
      [0, 326],
      [6, 366],
      [13, 410],
      [18, 440],
      [23, 484],
      [27, 526],
      [29, 548],
      [32, 555],
    ]),
    px([
      [47, 300],
      [48.4, 326],
      [48, 366],
      [47, 410],
      [47, 440],
      [51, 484],
      [56, 526],
      [59, 546],
      [57, 551],
    ]),
    TROUSER,
    [
      [PANT.hi, L(1, [25, 330], [30, 400], [33, 440], [39, 500], [44, 546])],
      [PANT.sh, L(1, [45, 424], [37, 432], [27, 434])],
      [PANT.sh, L(0.9, [46, 436], [40, 441], [33, 442])],
      [PANT.sh, C([32, 530], [44, 537], [57, 531], [58, 536], [45, 543], [33, 537])],
    ],
  );
  // basan bacak: ütü çizgisi cetvel gibi
  leg(
    pad,
    px([
      [-47, 300],
      [-49, 326],
      [-48, 366],
      [-45, 410],
      [-43.6, 440],
      [-43, 484],
      [-41.6, 526],
      [-41, 548],
      [-38, 554],
    ]),
    px([
      [3, 300],
      [1, 326],
      [-2, 366],
      [-6, 410],
      [-8, 440],
      [-9, 484],
      [-10, 526],
      [-9.6, 548],
      [-12, 554],
    ]),
    TROUSER,
    [
      [PANT.hi, L(1, [-26, 330], [-27, 420], [-27, 500], [-27, 547])],
      [PANT.sh, L(1, [-10, 422], [-18, 431], [-28, 433])],
      [PANT.sh, L(0.9, [-10, 436], [-17, 441], [-23, 441])],
      [PANT.sh, C([-40, 531], [-26, 537], [-11, 531], [-11, 536], [-26, 543], [-40, 536])],
    ],
    0,
  );
}

// ---------- ceket
const FRONT: Pt[] = [
    [12, 130],
    [19, 128],
    [37, 132],
    [54, 137],
    [59, 150],
    [57, 184],
    [51, 222],
    [51, 250],
    [55, 284],
    [59, 316],
    [58, 326],
    [38, 329],
    [20, 328],
    [9, 320],
    [2, 292],
    [-3, 262],
    [-5, 240],
    [2, 214],
    [10, 160],
  ],
  LAPEL: Pt[] = [
    [17, 129],
    [23.4, 129.6],
    [32, 138],
    [26.6, 142.4],
    [38, 146],
    [33, 178],
    [16, 216],
    [-1, 240],
    [-5, 235],
    [5, 196],
    [9.4, 160],
  ];
/** `tie`: savrulan kravatın ucu [yana, yukarı] (px); `swing`: kartın sola savrulması (px) */
function coat(pad: InkPad, tie: Pt | null = null, swing = 0) {
  pad.shape(poly([-94, 850], [94, 850], [100, 1050], [-100, 1050]), P.skinSh, [
    [P.skin, poly([-104, 936], [-40, 936], [-46, 1060], [-110, 1060])],
  ]);
  pad.shape(G([-19, 129], [19, 129], [19, 244], [-19, 244]), P.shirt, [
    [P.shirtSh, G([7, 129], [21, 129], [21, 246], [7, 246])],
    [P.shirtHi, G([-13, 146], [-9.4, 146], [-9.4, 230], [-13, 230])],
  ]);
  pad.shape(G([-3.4, 144], [3.4, 144], [7.4, 184], [6.4, 244], [-6.4, 244], [-7.4, 184]), P.wine, [
    [P.wineSh, G([1.8, 144], [8, 144], [8, 244], [2.8, 244])],
    [P.wineHi, G([-2.6, 146], [-1, 146], [-3, 176], [-4.6, 176])],
    [P.wineSh, (x, y) => (U(x) + R(y)) % 10 < 2 && U(x) < 2],
  ]);
  pad.shape(poly([-34, 1046], [34, 1046], [46, 1070], [26, 1130], [-26, 1130], [-46, 1070]), P.wine, [
    [P.wineSh, poly([10, 1040], [50, 1040], [50, 1140], [14, 1140])],
    [P.wineHi, poly([-32, 1062], [-12, 1062], [-16, 1084], [-28, 1084])],
  ]);
  // sol ön, sonra üstüne binen sağ ön (kapanış tek düğmede)
  for (const s of [-1, 1] as const) {
    const by = (p: Pt[]): Pt[] => p.map(([u, r]) => [u * s, r]),
      m = C(...by(FRONT)),
      l = G(...by(LAPEL));
    pad.shape(m, P.suit, [
      ...((s < 0
        ? [
            // kolun altından eteğe inen gölge, belde iki kıvrım
            [P.suitSh, C([-61, 160], [-51, 186], [-46, 222], [-46, 250], [-50, 290], [-53, 330], [-64, 330])],
            [P.suitHi, C([-38, 196], [-34, 196], [-32, 240], [-35, 262], [-38, 240])],
            [P.suitSh, L(1, [-50, 236], [-38, 232], [-22, 235])],
            [P.suitSh, L(0.9, [-49, 246], [-40, 243], [-31, 244])],
          ]
        : [
            [P.suitSh, C([64, 134], [46, 142], [43, 190], [39, 226], [42, 260], [47, 330], [66, 330])],
            [P.suitSh, L(1, [8, 246], [22, 238], [36, 236])],
            [P.rim, (x: number, y: number) => edge(m, 2.6)(x, y) && R(y) > 262],
          ]) as Spots),
    ]);
    // cep kapağı
    const flap = G(
      ...by([
        [29, 268],
        [51, 264],
        [52.4, 274],
        [30, 278],
      ]),
    );
    pad.shape(flap, s < 0 ? P.suit : P.suitSh, [[s < 0 ? P.suitHi : P.suit, (_, y) => R(y) < 269]], 1);
    pad.shape(l, s > 0 ? P.suit : P.suitHi, [
      [P.suitSh, s > 0 ? edge(l, 5, -1) : edge(l, 2.6, 1)],
      ...(s < 0 ? ([[P.suit, edge(l, 6.6, 0)]] as Spots) : []),
    ]);
  }
  // göğüs cebinde mendil
  pad.shape(G([30, 187], [43, 184], [43.6, 188], [30.6, 191]), P.suitHi, [], 1);
  pad.shape(
    G([31.4, 183.4], [41.6, 181], [42.4, 185], [31.6, 187.4]),
    P.wine,
    [[P.wineHi, (_, y) => R(y) < 183]],
    1,
  );
  // gömlek yakası
  const flap: Pt[] = [
    [104, 962],
    [142, 996],
    [118, 1120],
    [40, 1064],
    [24, 1040],
  ];
  pad.shape(poly(...flap.map(([u, y]): Pt => [-u, y])), P.shirtHi, [
    [P.shirt, poly([-160, 1080], [-20, 1036], [-30, 1076], [-118, 1140])],
  ]);
  pad.shape(poly(...flap), P.shirt, [[P.shirtHi, poly([34, 1048], [112, 992], [116, 1016], [46, 1070])]]);
  // tek düğme; kol dikişinin üstünde ikincisi açık
  const [bx, by] = px([[-1, 247]])[0];
  pad.shape(inOval(MID + bx, by, 19, 19), P.dark, [[P.darkHi, inOval(MID + bx - 5, by - 6, 8, 8)]], 1);
  // altın kordon ve yaka kartı (foto lekesi + çizgi, yazı yok)
  const cord = any(
    L(0.9, [-16, 131], [-24 - swing * 0.4, 160], [-21 - swing, 190 - swing * 0.3]),
    L(0.9, [18, 131], [8 - swing * 0.4, 158], [-17 - swing, 190 - swing * 0.3]),
  );
  pad.shape(cord, P.gold, [[P.goldSh, edge(cord, 0.6, 1)]], 1);
  const card: Loc = { o: px([[-19 - swing * 1.4, 204 - swing * 0.4]])[0], a: 0.05 + swing * 0.04 },
    box = loc(card, slab(-78, -96, 78, 104, 10));
  pad.shape(box, P.page, [
    [P.pageSh, edge(box, 1.6, 1.6)],
    [P.blue, loc(card, (_, y) => y < -58)],
    [P.skinSh, loc(card, slab(-58, -38, -8, 34, 4))],
    [P.hair, loc(card, slab(-58, -38, -8, -14, 4))],
    [P.line, any(loc(card, slab(12, -32, 58, -18, 0)), loc(card, slab(12, -2, 46, 12, 0)))],
    [P.amber, loc(card, slab(-58, 56, 58, 74, 0))],
  ]);
  if (!tie) return;
  // kravatın ucu ceketin dışında: düğümden çıkar, dalgalanır, sivri biter
  const [u, r] = tie,
    q = (t: number, w: number): Pt => [u * t, 150 - r * t + 7 * Math.sin(t * 7) * t + w],
    m = C(
      q(0, -4),
      q(0.3, -5),
      q(0.6, -6),
      q(0.86, -7),
      q(1, 0),
      q(0.84, 8),
      q(0.56, 6),
      q(0.28, 5),
      q(0, 5),
    );
  pad.shape(m, P.wine, [
    [P.wineSh, edge(m, 0, 3.4)],
    [P.wineSh, (x, y) => (U(x) * 0.8 + R(y)) % 11 < 2.2],
    [P.wineHi, L(1, q(0.12, -2), q(0.4, -3), q(0.7, -3))],
  ]);
}
/** ceket kolunun üst yarısı: omuzdan aşağı tek parça */
function upperArm(pad: InkPad, s: 1 | -1, ...p: Pt[]) {
  const m = T(14.4, 13.6, ...p);
  pad.shape(m, P.suit, [
    ...((s < 0
      ? [
          [
            P.suitHi,
            (x: number, y: number) => m(x - 7 / CANVAS.k, y) && !m(x - 3 / CANVAS.k, y - 2 / CANVAS.k),
          ],
          [P.suitSh, edge(m, 7, 1)],
        ]
      : [
          [P.suitSh, edge(m, 12, 1)],
          [P.rim, edge(m, 2.6)],
        ]) as Spots),
  ]);
}

// ---------- ajanda: kapağı bize dönük, üst kenarından tutulur
const BOOK: Loc = { o: px([[-74, 337]])[0], a: 0.05 },
  HALF = { w: 146, h: 212 };
function agenda(pad: InkPad) {
  const { w, h } = HALF,
    page = loc(BOOK, slab(-w + 14, -h + 16, w + 30, h - 10, 10)),
    m = loc(BOOK, slab(-w, -h, w, h, 20));
  pad.shape(page, P.page, [[P.pageSh, loc(BOOK, (x, y) => (y + 4000) % 34 < 12 && x > w)]]);
  pad.shape(m, P.wine, [
    [P.wineSh, loc(BOOK, (x) => x < -w + 44)],
    [P.wineHi, loc(BOOK, (x, y) => x + y * 0.5 > -40 && x + y * 0.5 < 0 && y > -60 && y < 120)],
    [P.wineSh, edge(m, 1.8, 2.4)],
  ]);
  pad.shape(loc(BOOK, slab(-34, 74, 74, 112, 4)), P.gold, [[P.goldSh, loc(BOOK, (_, y) => y > 98)]], 1);
  pad.shape(loc(BOOK, slab(w - 50, -h, w - 30, h, 0)), P.wineSh, [], 1);
}
/** aşağı sarkan kol: el üst kenarı yukarıdan kavrar; dört parmak kapakta, başparmak arkada */
function bookArm(pad: InkPad, t: number) {
  // yerel çerçeve çeyrek tur döner: kitabın üst kenarı elin "sol kenarı" olur
  const f: Loc = { o: BOOK.o, a: BOOK.a + Math.PI / 2 },
    y0 = -96,
    skin = { skin: P.skin, skinSh: P.skinSh, skinHi: P.skinHi };
  hook(pad, f, HALF.h, y0, 1, skin);
  agenda(pad);
  const palm = loc(f, slab(-HALF.h - 96, y0 - 14, -HALF.h + 34, y0 + 204, 40));
  pad.shape(palm, P.skin, [[P.skinSh, loc(f, (x, y) => x > -HALF.h - 6 || y < y0 + 26)]]);
  grip(pad, f, HALF.h, y0, 1, false, skin);
  // parmak kökleri el sırtına çizgisiz bağlanır
  pad.spot(loc(f, slab(-HALF.h - 70, y0 + 6, -HALF.h + 10, y0 + 186, 24)), P.skin, [INK, P.skinSh]);
  const wrist = out(f, [-HALF.h - 104, y0 + 92]);
  pad.shift = [0, t];
  sleeve(pad, px([[-71, 214]])[0], wrist, 106, 82, 0, COAT);
  upperArm(pad, -1, [-55, 151], [-62, 178], [-71, 216]);
  pad.spot(L(13, [-69, 208], [-72, 236]), P.suit, [INK]);
  pad.shift = [0, 0];
}
/** kaldırılan telefon: `o` telefonun ortası [eksene uzaklık, satır], `a` eğimi, `k` büyüklüğü (yaklaştıkça büyür) */
export interface HuseyinPhone {
  o: Pt;
  a: number;
  k: number;
  screen: 'list' | 'button' | 'sent';
  elbow: Pt;
}
/** onaylı karelerdeki telefon: kare sırası, ortası, eğimi, ölçeği */
const SHOT: Record<HuseyinPhone['screen'], [number, Pt, number, number]> = {
  list: [0, [586, 1030], 0.06, 1],
  button: [4, [452, 1120], -0.04, 1.22],
  sent: [7, [586, 1030], 0.06, 1],
};
/** kol omuzdan kalkar; telefon ve onu saran el onaylı kareden, yeni yerine döndürülüp büyütülerek alınır */
function raisedPhone(pad: InkPad, { o, a, k, screen, elbow }: HuseyinPhone) {
  const [i, so, sa, sk] = SHOT[screen],
    c = px([o])[0],
    z = k / sk,
    foot = 210 * sk;
  sleeve(pad, px([elbow])[0], out({ o: c, a, k: z }, [16, foot + 168]), 112, 88 * Math.sqrt(z), 1, COAT);
  pad.warp = (x, y) => {
    const dx = (x - MID - c[0]) / z,
      dy = (y - c[1]) / z,
      u = dx * Math.cos(a) + dy * Math.sin(a),
      v = dy * Math.cos(a) - dx * Math.sin(a);
    // yalnız telefon ve el: kolun kendisi yukarıda çizildi
    if (v > foot + 128 || v < -foot - 30 || Math.abs(u) > 112 * sk + 90) return [1e6, 1e6];
    return [MID + so[0] + u * Math.cos(sa) - v * Math.sin(sa), so[1] + u * Math.sin(sa) + v * Math.cos(sa)];
  };
  HUSEYIN_INK_POSES[i].front(pad);
  pad.warp = null;
}
/** telefonlu ön kol ve el: onaylı figürün karesinden (sağ yarı) */
const SW = 240;
function phoneArm(pad: InkPad, sent: boolean, dy: number) {
  const q = new InkPad(SW, 250, CANVAS.k, [MID, 44], [104, 1], 2, 3);
  HUSEYIN_INK_POSES[sent ? 7 : 0].front(q);
  q.d.forEach((c, i) => {
    const x = i % SW;
    if (c && x > 104 + 34) pad.px(c, x + CANVAS.at[0] - 104, (i - x) / SW + CANVAS.at[1] - 1 + dy);
  });
}

interface Mood {
  blink?: boolean;
  /** telefonda onay işareti */
  sent?: boolean;
  brow?: number;
}
/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet, ajanda ve ayaklar hep aynı kalır. */
export interface HuseyinPose extends Omit<Mood, 'blink'> {
  /** gövde ve başın inişi (px) */
  dip?: number;
  /** başın gövdeye göre kayması (px) */
  nod?: Pt;
  eyes?: Eyes;
  glad?: boolean;
  /** saçın tepesi (px, + sağa), ceketin eteği iki yana (px) */
  hair?: number;
  flare?: number;
  /** savrulan kravatın ucu [yana, yukarı] ve yaka kartı (px, sola) */
  tie?: Pt;
  swing?: number;
  phone?: HuseyinPhone;
  /** baştan sonra, telefonlu elden önce: göğsün önünden geçen iz */
  under?(pad: InkPad): void;
}
/** Tek kare. */
export function huseyinPose(o: HuseyinPose = {}): InkFrame {
  const pad = stagePad(),
    dip = o.dip ?? 0,
    [nx, ny] = o.nod ?? [0, 0],
    { flare = 0, hair = 0, phone } = o;
  shoes(pad);
  trousers(pad);
  pad.shift = [0, dip];
  if (flare)
    pad.warp = (x, y) => {
      const t = Math.max(0, Math.min(1, (R(y) - 255) / 70)),
        u = U(x);
      return [x - (flare * t * t * Math.max(-1, Math.min(1, u / 40))) / CANVAS.k, y];
    };
  coat(pad, o.tie, o.swing);
  pad.warp = null;
  pad.shift = [0, 0];
  bookArm(pad, dip);
  pad.shift = [0, dip];
  if (phone)
    upperArm(pad, 1, [55, 151], [(55 + phone.elbow[0]) / 2 + 3, (151 + phone.elbow[1]) / 2 - 4], phone.elbow);
  else upperArm(pad, 1, [55, 151], [63, 184], [71, 236]);
  pad.shift = [nx, dip + ny];
  // saçın tepesi kayar, kâkül ve yüz yerinde
  if (hair) pad.warp = (x, y) => [x - (hair * Math.max(0, Math.min(1, (480 - y) / 250))) / CANVAS.k, y];
  huseyinHead(pad, (X, row) => face(pad, X, row, o.eyes ?? 'calm', o.brow ?? 0, !!o.glad));
  pad.warp = null;
  pad.shift = [0, 0];
  o.under?.(pad);
  pad.shift = [0, dip];
  if (phone) raisedPhone(pad, phone);
  else phoneArm(pad, !!o.sent, 9 + dip);
  return stageFrame(pad);
}
/** Bekleyiş: `t` 1 nefes (üst gövde 1 px iner) */
export const stageHuseyin = (t: 0 | 1 = 0, { blink, ...o }: Mood = {}): InkFrame =>
  huseyinPose({ ...o, dip: t, eyes: blink ? 'shut' : 'calm' });
/** kayıt: eksen sütunu (figür 5 px sağa oturur, ajanda panele değmez) ve taban satırı */
export const HUSEYIN_FOOT: Pt = [CANVAS.at[0] - 5, 575];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const HUSEYIN_FEET: [number, number, number][] = [
  [-22, 0, 20],
  [60, -2, 27],
];
export const HUSEYIN_SHADE = '#1c0f12';
/** bekleyiş: nefes, kaş, telefonda onay; sonuncusu kırpma */
export const HUSEYIN_IDLE: readonly (() => InkFrame)[] = [
  () => stageHuseyin(),
  () => stageHuseyin(0, { sent: true }),
  () => stageHuseyin(1, { sent: true, brow: -1 }),
  () => stageHuseyin(1),
  () => stageHuseyin(0, { blink: true }),
];
