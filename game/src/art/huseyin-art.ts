import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Kurumsal Hüseyin v2 (Cenk 2026-12-22: "tüm karakterleri böyle çizelim"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: kahve dalgalı saç (alna düşen kâkül, kulakları örter, şakakta hafif kır), kırık beyaz takım, açık mavi
 * gömlek, bordo kravat, altın kordonlu yaka kartı, çene hattında kirli sakal, ağızda ısıtılmış tütün çubuğu, siyah
 * ayakkabı, elde telefon. Yeni: bordo ajanda (not alır, tutanak tutar). CEO bossundan (siyah takım, kır saç, altın
 * kravat) renk ve siluetle ayrılır.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`huseyin_idle_0`…). Duruşu: dimdik, telefon göz
 * hizasında, ajanda yanda; beden sallanır, telefon sallanmaz. Saldırı (Gruba Yaz) = tek başparmak: beyaz mesaj balonu
 * nane yeşili zincirle telefondan çıkar, kopyaları peşinden; sonra kravat düzeltilir. Vurulunca darbeyi ajandaya
 * yazar. Yığılınca yatmaz, oturur; bilgilendirme yine de gider.
 *
 * Büyük figür 120×92 (`huseyinf_0..8`): bekleyiş, boss'u dinleme (baş sallar, not alır; iki kare), imza hareketi
 * (ajanda kapanır, tek tuş, her yer onay mührü, ceket iliklenir), söz (iki ağız karesi). Onay = turuncu tırtıllı
 * mühür içinde tek tik (persona rengi); ekranlarda okunur yazı, marka, bilinen arayüz yok.
 */

const SUIT = tones('#5b687e', '#8593a8', '#abb8ca', '#d3dce7', '#edf1f6', '#ffffff');
const PANTS = tones('#525f74', '#78869c', '#9dabbd', '#c3cdda', '#e0e7ef', '#f4f7fb');
const PANTS_FAR = tones('#475267', '#647188', '#808ea4', '#9dabbf', '#b8c4d3', '#d3dce7');
const SHIRT = tones('#5f80ae', '#86a7d2', '#a5c4e6', '#c2dbf4', '#e0effc', '#ffffff');
const SHOE = tones('#08080c', '#121118', '#1d1b25', '#2c2a38', '#4b4860', '#8f8ca8');
const SKIN = tones('#7f4130', '#aa6549', '#cf8c67', '#efb68f', '#ffd8b4', '#ffecd4');
const BOOK = tones('#2a0810', '#45101b', '#641a29', '#8a2638', '#ad3a4c', '#d56a78');
const DARK = tones('#0b0c12', '#14161f', '#1f2230', '#2f3447', '#4c5470', '#8f9ab8');
const TIE = '#7a1f30',
  TIE_D = '#4d1220',
  GOLD = '#d8a838',
  AMBER = '#ff9a3c',
  MINT = '#5be0a3',
  VAPOR = '#e6e9ef';

/** harf → renk (baş, yüz, küçük eşya haritaları) */
const KEY: Record<string, string> = {
  k: '#2a1a12',
  n: '#3f2a1d',
  h: '#5a3d29',
  H: '#75533a',
  s: '#a07a56',
  g: '#a99a8a',
  L: '#f8cba5',
  S: '#e4a880',
  d: '#c4835f',
  D: '#98583f',
  u: '#c1896a',
  U: '#9a664c',
  B: '#5a3a28',
  l: '#24150f',
  w: '#fffdf8',
  e: '#22120f',
  i: '#6b4226',
  m: '#8a3a38',
  r: '#c9625f',
  t: '#ffffff',
  c: '#f6f4ee',
  C: '#9aa0ac',
  // mesaj balonu, mühür
  '1': '#fffaf0',
  '2': '#d9d2c4',
  '3': '#a3a0a8',
  o: AMBER,
  O: '#c9641c',
  y: '#ffd08a',
  G: MINT,
};

type Eyes = 'calm' | 'down' | 'shut' | 'side' | 'grit' | 'out';
type Mouth = 'stick' | 'smirk' | 'flat' | 'oh' | 'grit';
/** Baş 13×14: dalgalı tepe, alna düşen kâkül, kulağı örten yan saç, şakakta kır. Köşe çene altı ortasına göre. */
const HEAD = [
  '...hHHhhHhh..',
  '.hHsHnhHshhn.',
  'hHsHnhHsHnhhn',
  'hHHnhhHHnhHhn',
  'hHhnhHhnhHhnn',
  'hhnhhLnhLLnhn',
  'hnnLLLLnLLLnn',
  'nnLLLLLLLLSnn',
  'gnLLLLLLLLSS.',
  '.gnLLLLLLSSS.',
  '.nSLLLLLdSSS.',
  '..uLLLLLSSSU.',
  '..uULLLLSSUU.',
  '...uUuUuUuU..',
];
const HEAD_AT: Pt = [-7, -13];
/** kaş, kapak, göz: köşe baş haritasında (4, 6) */
const EYES: Record<Eyes, string[]> = {
  calm: ['BBB..BB', 'llll.lll', 'wee..we.', 'wii..wi.', 'dd...d..'],
  down: ['BBB..BB', '........', 'llll.lll', '.ee...e.', 'dd...d..'],
  shut: ['BBB..BB', '........', '........', 'llll.lll', 'dd...d..'],
  side: ['.....BBB', 'BBBB.lll', 'llll.we.', 'wwe..wi.', 'dd...d..'],
  grit: ['BB....BB', '.BBB.BB.', 'wee..we.', 'wei..wi.', '........'],
  out: ['BBB..BB', '........', 'l.l..l.l', '.l....l.', 'l.l..l.l'],
};
const EYES_AT: Pt = [4, 6];
/** köşe baş haritasında (5, 11); çubuk ağız köşesinden dışarı uzanır */
const MOUTH: Record<Mouth, string[]> = {
  stick: ['..mmcccC'],
  smirk: ['....m....', '.mmm.....'],
  flat: ['.mmmm....'],
  oh: ['..mm.....', '..rm.....'],
  grit: ['.wwww....', '.mmmm....'],
};
const MOUTH_AT: Pt = [5, 11];

const ITEMS = {
  /** mesaj balonu: düz beyaz, iki gri çizgi (yazı yok) */
  msg: ['.1111111.', '113333111', '111111112', '113331112', '.2222222.', '..12.....', '..1......'],
  mid: ['.11111.', '1133112', '1111112', '.22222.', '.12....'],
  mini: ['.111.', '11112', '.222.', '.1...'],
  /** onay mührü: tırtıllı turuncu daire, tek tik */
  seal: ['..yyy..', '.yooot.', 'yooottO', 'ytottoO', 'ottttoO', '.ottOO.', '..OOO..'],
  spark: ['..o..', '.....', 'o...o'],
  pen: ['...n', '..n.', '.o..', 'k...'],
  stick: ['.cC', 'cc.'],
};
const stampAt = (c: Cel, rows: string[], x: number, y: number) =>
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
/** eşya haritasını ortasından yerleştir */
const item = (c: Cel, k: keyof typeof ITEMS, x: number, y: number) =>
  stampAt(c, ITEMS[k], x - ITEMS[k][0].length / 2, y - ITEMS[k].length / 2);

const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};
const back = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) / k,
    sa = Math.sin(a) / k;
  return (x: number, y: number): Pt => [
    (x - o[0]) * ca + (y - o[1]) * sa,
    -(x - o[0]) * sa + (y - o[1]) * ca,
  ];
};

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface HuseyinPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: Mouth;
  hem?: Pt;
  tie?: Pt;
  near: Arm;
  far: Arm;
  /** telefon: ekranı yana, düşmana dönük (gönderirken), yok */
  phone?: 'side' | 'send' | 'none';
  /** ajanda: koltuk altında (varsayılan), elde sallanan (açı), açık not, yok */
  book?: 'hug' | number | 'open' | 'none';
  /** ceket ilikli */
  shut?: boolean;
  /** çubuğun buharı (0..3) */
  vapor?: number;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const HUSEYIN_W = 64,
  HUSEYIN_H = 60,
  HUSEYIN_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const HUSEYIN_ANCHOR = { x: 0.5, y: 44 / HUSEYIN_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -13,
  NECK = -22;

function shoe(c: Cel, fx: number, y: number) {
  const id = c.fill(SHOE, [fx - 3, y - 3, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.8) / 3.3,
      ny = (py - y + 0.1) / 2.5;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.7, ny * 0.8) : 0;
  });
  c.px('#8f8ca8', fx + 1.4, y - 2, id);
}

/** İki kemikli bacak: dik, ütü çizgili dar pantolon, siyah ayakkabı. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = HUSEYIN_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 3,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 5 * 5 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  shoe(c, fx, y);
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.4],
    [kn[0], kn[1], 1.95],
    [ax, ay, 1.75],
  ]);
}

function sleeve(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * 1.8, ha[1] - ((ha[1] - el[1]) / d) * 1.8],
    r = far ? 1.8 : 1.95;
  c.ball(SKIN, ha[0], ha[1], 1.6, 1.6);
  c.limb(
    SUIT,
    [
      [s[0], s[1], r + 0.1],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.15],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

/** Kapalı ajanda: alt kenarından tutulur, kolun arkasında dirseğe kadar çıkar; ön kenarı sayfa, bordo ayraç. */
function agenda(c: Cel, at: Pt, a: number) {
  const T = turn(at, a);
  const id = c.poly(BOOK, [T(-3.4, -7), T(3.4, -7), T(3.4, 1.6), T(-3.4, 1.6)], (x, y) =>
    toneOf((x - at[0]) / 7, (y - at[1] + 2.6) / 9),
  );
  c.line('#efe6d2', [T(3, -6), T(3, 0.8)], id).line('#cfc4ab', [T(2, 1), T(-2, 1)], id);
}

export function huseyinFigure(o: HuseyinPose): Cel {
  const c = new Cel(HUSEYIN_W, HUSEYIN_H),
    X = CX + (o.x ?? 0),
    Y = HUSEYIN_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  leg(c, true, T(1.7, HIP), o.feet[1]);
  leg(c, false, T(-1.3, HIP), o.feet[0]);
  const fs = T(3.8, NECK + 2.8),
    fh = sleeve(c, fs, o.far, true);
  torso(c, T, o);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0));
  head(c, hd, o.eyes ?? 'calm', o.mouth ?? 'stick', o.vapor);
  // telefon elde: yan (ekran ona dönük, ışığı görünür) ya da düşmana uzatılmış
  const px = Math.round(fh[0]),
    py = Math.round(fh[1]);
  if (o.phone !== 'none') phone(c, px, py, o.phone === 'send');
  if (o.book === 'open') {
    // açık ajanda karnın önünde, kalem uzak elde
    const [bx, by] = T(1, HIP - 2.4);
    c.poly(BOOK, [
      [bx - 4.6, by - 2.4],
      [bx + 5.4, by - 2.4],
      [bx + 6.4, by + 2.2],
      [bx - 5.6, by + 2.2],
    ]);
    c.poly(
      tones('#a89c84', '#cfc4ab', '#e6ddc8', '#fbf6e8', '#ffffff', '#ffffff'),
      [
        [bx - 3.8, by - 2.6],
        [bx + 4.6, by - 2.6],
        [bx + 5.4, by + 1.2],
        [bx - 4.6, by + 1.2],
      ],
      (x) => (Math.abs(x - bx - 0.4) < 0.6 ? 1 : 3),
      { edge: 'none' },
    );
    c.line('#a3a0a8', [
      [bx - 3, by - 1],
      [bx - 1, by - 1],
    ]);
  }
  const ns = T(-3.9, NECK + 2.9);
  if (typeof o.book === 'number') agenda(c, [ns[0] + o.near.ha[0], ns[1] + o.near.ha[1]], o.book);
  else if ((o.book ?? 'hug') === 'hug') {
    // koltuk altında: kolun önünde ve arkasında görünür, sayfa kenarı öne bakar
    const P = turn([ns[0] - 0.4, ns[1] + 6], -0.22),
      id = c.poly(BOOK, [P(-5, -3), P(3, -3), P(3, 4.4), P(-5, 4.4)], (x, y) =>
        toneOf((x - ns[0] + 1) / 7, (y - ns[1] - 5) / 8),
      );
    c.line('#fbf6e8', [P(2.5, -2), P(2.5, 3.6)], id).line('#cfc4ab', [P(2, 3.4), P(-4.2, 3.4)], id);
  }
  sleeve(c, ns, o.near, false);
  o.after?.(c);
  return c;
}

function phone(c: Cel, px: number, py: number, send: boolean) {
  if (send) {
    c.box('#14161f', px - 1, py - 6, 5, 7)
      .box(MINT, px, py - 5, 3, 5)
      .box('#d2f8e6', px, py - 5, 3, 2);
    c.px(KEY.L, px - 1, py - 1)
      .px(KEY.L, px, py - 2)
      .px(KEY.S, px, py)
      .px(KEY.S, px + 1, py);
    return;
  }
  c.box('#14161f', px - 1, py - 5, 4, 7)
    .box('#fff1d8', px - 1, py - 4, 2, 4)
    .px(AMBER, px, py - 3)
    .px(AMBER, px - 1, py - 1);
  c.px('#4c5470', px + 2, py - 5)
    .px(KEY.L, px - 1, py)
    .px(KEY.L, px, py)
    .px(KEY.S, px + 1, py)
    .px(KEY.d, px + 2, py);
}

/** Gövde: gömlek + kravat, kordon + yaka kartı, önü açık (ya da ilikli) ceket. */
function torso(c: Cel, T: (x: number, y: number) => Pt, o: HuseyinPose) {
  const [hx, hy] = o.hem ?? [0, 0],
    [tx, ty] = o.tie ?? [0, 0],
    HEM = HIP + 1.4,
    X = T(0, HIP)[0],
    Y = T(0, 0)[1];
  c.poly(SHIRT, [T(-1.8, NECK), T(3.4, NECK), T(3.4, HIP + 0.4), T(-1.6, HIP + 0.4)], (x) =>
    x > T(2.6, 0)[0] ? 2 : 3,
  );
  // kravat: bağ + inen dil (öne savrulur)
  c.line(TIE_D, [T(0.4, NECK + 1), T(1.4, NECK + 1)]);
  c.line(TIE, [T(1, NECK + 1), T(1 + tx * 0.4, NECK + 4 + ty * 0.4), T(1 + tx, NECK + 7.4 + ty)]);
  c.line(TIE_D, [T(2, NECK + 3), T(2 + tx, NECK + 6.6 + ty)]);
  const light = (x: number, y: number) => toneOf((x - X + 0.3) / 8.6, (y - Y + 18) / 15),
    s = o.shut ? 1 : 0;
  const R = c.poly(
      SUIT,
      [
        T(2.9, NECK),
        T(4.3, NECK + 0.4),
        T(5.1, NECK + 2.2),
        T(4.7, NECK + 6),
        T(4.8 + hx * 0.5, HEM + hy * 0.6),
        T(3 - s * 2 + hx * 0.3, HEM + 0.3),
        T(2.8 - s * 1.6, NECK + 6),
        T(2.6, NECK + 3),
      ],
      light,
    ),
    L = c.poly(
      SUIT,
      [
        T(-1.4, NECK),
        T(-3.9, NECK + 0.4),
        T(-5.2, NECK + 2.2),
        T(-4.7, NECK + 6),
        T(-4.6 + hx, HEM + hy),
        T(-1.4 + s * 2.6 + hx * 0.5, HEM + 0.4 + hy * 0.5),
        T(-0.6 + s * 2, NECK + 6),
        T(-0.2, NECK + 3),
      ],
      light,
      { cast: [1, 0] },
    );
  c.crease(L, 1, [T(-1.6, NECK + 0.6), T(-0.8, NECK + 3.6)]);
  c.crease(L, -1, [T(-3.2, NECK + 5), T(-3.2 + hx * 0.5, HEM)]);
  c.crease(R, -1, [T(3.4, NECK + 1), T(3.2, NECK + 4)]);
  if (o.shut) c.px('#66748a', ...T(1, NECK + 7));
  // altın kordon + yaka kartı (uzak göğüste)
  c.px(GOLD, ...T(3, NECK + 0.6))
    .px(GOLD, ...T(3.4, NECK + 2))
    .px(GOLD, ...T(3.6, NECK + 3));
  const [kx, ky] = T(3.2, NECK + 4);
  c.box('#ffffff', Math.round(kx), Math.round(ky), 2, 3).box('#3f5f98', Math.round(kx), Math.round(ky), 2, 1);
}

function head(c: Cel, hd: Pt, eyes: Eyes, mouth: Mouth, vapor?: number) {
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.9],
    [hd[0], hd[1] + 1, 1.8],
  ]);
  const x = Math.round(hd[0]) + HEAD_AT[0],
    y = Math.round(hd[1]) + HEAD_AT[1];
  stampAt(c, HEAD, x, y);
  stampAt(c, EYES[eyes], x + EYES_AT[0], y + EYES_AT[1]);
  stampAt(c, MOUTH[mouth], x + MOUTH_AT[0], y + MOUTH_AT[1]);
  if (vapor !== undefined) puff(c, [x + 14, y + 8], vapor);
}

/** Çubuğun buharı: yükselip dağılan iki üç piksel (figürün arkasında, çizgisiz). */
function puff(c: Cel, [x, y]: Pt, i: number) {
  const P: Pt[][] = [
    [[0, 1]],
    [
      [0, 0],
      [1, -1],
    ],
    [
      [1, -2],
      [0, -3],
      [1, -3],
    ],
    [
      [1, -5],
      [2, -6],
    ],
  ];
  c.light((a, b) =>
    P[i % 4].some(([u, v]) => Math.floor(a) === x + u && Math.floor(b) === y + v) ? VAPOR : null,
  );
}

// ---------- pozlar ----------
const NEAR: Arm = { el: [-2.2, 3.8], ha: [1.4, 6.6] },
  FAR: Arm = { el: [1.6, 4], ha: [5.6, 1.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

/** Bekleyiş: dimdik, topuklar bitişik; göz telefonda, arada karşıya bakar; buhar yükselir. */
const idleF = (i: number) =>
  huseyinFigure({
    feet: [
      [-2, 0],
      [2.8, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    lean: -0.4,
    near: NEAR,
    far: { el: FAR.el, ha: [5.6, pick(i, 1.4, 1.4, 0.4, 0.4)] },
    vapor: i,
  });

/** Yürüyüş: uzun, düz adım; beden iner kalkar, telefon hiç oynamaz (hiçbir şey onu yavaşlatmaz). */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.8, 0], [1.6, 0], [-2, 0], [-4.6, 0.6], [-1.6, 2.6], [2.8, 2]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i),
    sw = pick(i, -2.6, -1.4, 0.6, 2.4, 1, -1.4);
  return huseyinFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 0.6,
    hem: [pick(i, -1.4, -1, -0.4, -1.2, -1.4, -0.6), lag * 0.4],
    tie: [pick(i, -1, -0.6, 0, -1, -0.6, 0), 0],
    near: { el: [-2.2 + sw * 0.3, 3.8], ha: [1.4, 6.6] },
    far: { el: FAR.el, ha: [5.6, 1 - y(i)] },
    vapor: i,
  });
}

/** Zincir: gruba giden mesajın hattı (Gruba Yaz efektiyle aynı nane yeşili), düğümlerde kare. */
const chain = (c: Cel, P: Pt[]) =>
  c.light((a, b) => {
    for (const [x, y] of P) if (Math.abs(a - x) < 1.5 && Math.abs(b - y) < 1.5) return '#d2f8e6';
    for (let k = 0; k < P.length - 1; k++) {
      const [p, q] = [P[k], P[k + 1]],
        d = Math.hypot(q[0] - p[0], q[1] - p[1]),
        u = ((a - p[0]) * (q[0] - p[0]) + (b - p[1]) * (q[1] - p[1])) / (d * d);
      if (u < 0 || u > 1) continue;
      if (Math.abs(((a - p[0]) * (q[1] - p[1]) - (b - p[1]) * (q[0] - p[0])) / d) < 0.72) return MINT;
    }
    return null;
  });

/** Gruba Yaz: okur, telefonu kaldırır, tek başparmakla gönderir; balon çıkar, kopyaları çoğalır; kravat düzelir. */
function attackF(i: number) {
  const P: HuseyinPose[] = [
    {
      feet: [
        [-2.6, 0],
        [3, 0],
      ],
      y: 1,
      lean: -0.6,
      head: [0.4, 0.4],
      eyes: 'down',
      near: NEAR,
      far: { el: [2, 4.4], ha: [4.6, 1.8] },
    },
    {
      feet: [
        [-3.4, 0],
        [4, 1.2],
      ],
      x: -1,
      lean: -2.4,
      eyes: 'side',
      hem: [0.6, 0],
      near: { el: [-2.4, 3], ha: [-4, 6] },
      far: { el: [2.4, 2.2], ha: [5.4, -2.4] },
      book: 0.5,
    },
    {
      feet: [
        [-6, 0.4],
        [6, 0],
      ],
      x: -3,
      y: 1,
      lean: 3,
      eyes: 'calm',
      hem: [-2.4, -0.8],
      tie: [2, -2],
      near: { el: [-3.4, 1.8], ha: [-6.4, 4] },
      far: { el: [4, 1], ha: [8.4, 0.6] },
      phone: 'send',
      book: 0.9,
      under: (c) =>
        chain(c, [
          [46, 23],
          [54, 15],
        ]),
      after: (c) => item(c, 'msg', 55, 14),
    },
    {
      feet: [
        [-6, 0.6],
        [6, 0],
      ],
      x: -3,
      y: 1,
      lean: 2.6,
      eyes: 'shut',
      hem: [-1, -0.3],
      tie: [1, -1],
      near: { el: [-3, 2.4], ha: [-5.6, 5] },
      far: { el: [4, 1.6], ha: [8, 1.6] },
      phone: 'send',
      book: 0.7,
      under: (c) =>
        chain(c, [
          [46, 23],
          [57, 21],
          [48, 9],
          [57, 21],
          [57, 34],
        ]),
      after: (c) => {
        item(c, 'msg', 57, 21);
        item(c, 'mid', 48, 8);
        item(c, 'mid', 57, 34);
      },
    },
    {
      // kravat düzeltme: telefon iner, uzak el bağda
      feet: [
        [-3, 0],
        [3.6, 0],
      ],
      lean: -0.8,
      head: [0, -0.6],
      eyes: 'shut',
      shut: true,
      near: NEAR,
      far: { el: [1.6, 3.4], ha: [-1.4, 0.4] },
      phone: 'none',
    },
    {
      feet: [
        [-2.4, 0],
        [3, 0],
      ],
      y: -1,
      lean: -0.4,
      near: NEAR,
      far: { el: FAR.el, ha: [5.4, 2] },
      vapor: 1,
    },
  ];
  return huseyinFigure(P[i]);
}

export interface HuseyinFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): HuseyinFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]) {
        const ink = d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c;
        d[i] = ink ? 0xec : 255;
        d[i + 1] = ink ? 0xe4 : 255;
        d[i + 2] = ink ? 0xf8 : 255;
      }
    return d;
  },
});

/** Vurulma: çubuk ağzından fırlar; hemen sonra darbeyi ajandaya yazar (tutanak). */
function hitF(i: number): HuseyinFrame {
  const recoil = (o: Partial<HuseyinPose> = {}) =>
    huseyinFigure({
      feet: [
        [-5, 0],
        [4, 1],
      ],
      x: -1.5,
      lean: -3,
      eyes: 'grit',
      mouth: 'oh',
      hem: [1, -0.6],
      tie: [2, -2],
      near: { el: [-2.8, 2.4], ha: [-5, 5] },
      far: { el: [2.6, 3], ha: [6.4, -0.6] },
      book: 0.7,
      ...o,
    });
  if (i === 0) return flash(recoil());
  if (i === 1) return recoil({ after: (c) => item(c, 'stick', 45, 15) });
  return huseyinFigure({
    feet: [
      [-2.8, 0],
      [3, 0],
    ],
    lean: -0.6,
    head: [0.6, 0.6],
    eyes: 'down',
    mouth: 'flat',
    near: { el: [-2.4, 3.8], ha: [0.6, 7.2] },
    far: { el: [2.2, 3.8], ha: [0.4, 4.4] },
    phone: 'none',
    book: 'open',
    after: (c) =>
      c
        .box(KEY.L, 35, 28, 2, 2)
        .px(KEY.d, 36, 29)
        .line(AMBER, [
          [34, 31],
          [38, 25],
        ])
        .px('#22120f', 33, 32),
  });
}

/** Yerde oturuş: sırt dik, bacaklar uzanmış, çene göğüste; telefon hâlâ avuçta. */
function seated(o: {
  y?: number;
  head?: Pt;
  eyes: Eyes;
  mouth?: Mouth;
  lean?: number;
  knee?: number;
  arm?: Pt;
  lit?: boolean;
  after?: (c: Cel) => void;
}) {
  const c = new Cel(HUSEYIN_W, HUSEYIN_H),
    G = HUSEYIN_FOOT + 1 - (o.y ?? 0),
    k = o.knee ?? 0,
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalça yerde
    T = (x: number, y: number): Pt => [25 + x + (ln * (HIP - y)) / 9, G + 9.6 + y];
  const boot = (x: number, y: number) => {
    const id = c.fill(SHOE, [x - 2, y - 5, x + 3, y + 2], (px, py) => {
      const nx = (px - x - 0.4) / 2.4,
        ny = (py - y + 1.2) / 3.4;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
    c.px('#8f8ca8', x, y - 3, id);
  };
  boot(48.4, G - 3);
  c.limb(PANTS_FAR, [
    [27, G - 4, 2.4],
    [37, G - 4.4 - k, 2.1],
    [46, G - 3, 1.8],
  ]);
  const fs = T(3.8, NECK + 2.8),
    a = o.arm ?? [8, 5],
    fh = sleeve(c, fs, { el: [2.6, 4.2], ha: a }, true);
  torso(c, T, {
    feet: [
      [0, 0],
      [0, 0],
    ],
    near: NEAR,
    far: FAR,
    tie: [1, 0],
  });
  boot(46.4, G - 2);
  c.limb(PANTS, [
    [25, G - 2.6, 2.6],
    [35, G - 3 - k * 0.8, 2.2],
    [44, G - 2.2, 1.85],
  ]);
  phone(c, Math.round(fh[0]), Math.round(fh[1]), !!o.lit);
  head(c, T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)), o.eyes, o.mouth ?? 'flat');
  sleeve(c, T(-3.9, NECK + 2.9), { el: [-2.4, 3.4], ha: [-3.6, 7.4] }, false);
  o.after?.(c);
  return c;
}

/** Yerde duran açık ajanda. */
const fallen = (c: Cel, x: number, y: number) => {
  c.poly(BOOK, [
    [x - 5, y - 2.4],
    [x + 5, y - 2.4],
    [x + 6, y],
    [x - 6, y],
  ]);
  c.box('#fbf6e8', x - 4, y - 3, 4, 2)
    .box('#fbf6e8', x + 1, y - 3, 4, 2)
    .px('#a3a0a8', x - 3, y - 3)
    .px('#a3a0a8', x - 2, y - 3)
    .px('#a3a0a8', x + 2, y - 2);
};

/** Yığılma: ajanda uçar, dizler çözülür, oturduğu yerde kalır; başı düşer ama bilgilendirme gider (mühür). */
function deathF(i: number): HuseyinFrame {
  if (i === 0)
    return huseyinFigure({
      feet: [
        [-3, 0],
        [3.4, 0],
      ],
      x: -1,
      lean: -2.4,
      eyes: 'out',
      mouth: 'oh',
      tie: [1, -1],
      near: { el: [-3, 1.6], ha: [-6, 1] },
      far: { el: [2.6, 2.4], ha: [6.4, -1] },
      book: 1.2,
    });
  if (i === 1)
    return huseyinFigure({
      feet: [
        [-1, 0],
        [5, 1.4],
      ],
      x: -2.4,
      y: 1,
      lean: -2.4,
      eyes: 'out',
      mouth: 'oh',
      hem: [1, -1],
      tie: [1, -2],
      near: { el: [-3.2, 0.4], ha: [-6, -2.6] },
      far: { el: [3, 1], ha: [6.4, -2.4] },
      book: 'none',
      after: (c) => {
        agenda(c, [14, 9], 0.7);
        item(c, 'stick', 46, 11);
      },
    });
  if (i === 2)
    return huseyinFigure({
      feet: [
        [2, 0],
        [6.4, 0],
      ],
      x: -4,
      y: 6,
      lean: -1,
      eyes: 'out',
      mouth: 'flat',
      hem: [0, -1.6],
      tie: [0, -2],
      near: { el: [-3, 1.6], ha: [-5.4, -0.6] },
      far: { el: [3, 2], ha: [6.4, -0.4] },
      book: 'none',
      after: (c) => {
        agenda(c, [10, 16], 2);
        item(c, 'stick', 50, 18);
      },
    });
  if (i === 3)
    return seated({
      y: 1,
      knee: 5,
      lean: -1.4,
      eyes: 'out',
      arm: [7.6, 1],
      after: (c) => {
        agenda(c, [10, 30], 2.8);
        item(c, 'stick', 53, 32);
      },
    });
  return seated({
    knee: pick(i - 4, 1, 0, 0),
    head: pick<Pt>(i - 4, [0.6, 0], [1.6, 1.6], [1.6, 1.6]),
    eyes: 'shut',
    arm: pick<Pt>(i - 4, [8, 4], [8.6, 5], [8.6, 4.4]),
    lit: i === 6,
    after: (c) => {
      fallen(c, 12, HUSEYIN_FOOT + 1);
      item(c, 'stick', 56, 44);
      if (i === 6) item(c, 'seal', 43, 18);
      if (i === 5) item(c, 'spark', 41, 23);
    },
  });
}

export const HUSEYIN_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => HuseyinFrame }
> = {
  huseyin_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  huseyin_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  huseyin_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  huseyin_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  huseyin_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const HUSEYIN_FRAMES: Record<string, () => HuseyinFrame> = Object.fromEntries(
  Object.entries(HUSEYIN_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#803f2e', '#ab654b', '#d08d68', '#efb990', '#fdd6b0', '#ffecd4');
const F_HAND = tones('#a86247', '#c07d5a', '#d8996f', '#f2be96', '#fdd6b0', '#ffecd4');
const F_SUIT = tones('#56637a', '#8391a7', '#a9b6c8', '#ccd6e2', '#e6ecf3', '#f8fafd');
const F_SHIRT = tones('#6c8dbb', '#8eaed8', '#a9c6e8', '#c6ddf5', '#e2f0fd', '#ffffff');
const F_TIE = tones('#2e0a12', '#4a121e', '#641b2a', '#842a3b', '#a8404f', '#d06a74');
const F_HAIR = tones('#22140d', '#38241a', '#4d3323', '#6a4a32', '#8a6646', '#b8926a');
const F_PAGE = tones('#a89c84', '#cfc4ab', '#e6ddc8', '#fbf6e8', '#ffffff', '#ffffff');
const F_STICK = tones('#8f96a6', '#b4b9c4', '#d6d9e0', '#f4f3ee', '#ffffff', '#ffffff');
const F_SEAL = tones('#8f3f12', '#b85418', '#de7424', '#ff9a3c', '#ffbd6e', '#ffe0ac');
const F_SEAL2 = tones('#2e0a12', '#54162a', '#741f34', '#9a3044', '#c25060', '#ec8c92');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const HUSEYIN_FIGURE_W = 120,
  HUSEYIN_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#22140f',
  c: '#b8704f',
  v: '#dba077',
  w: '#fffaf0',
  W: '#d8ccd0',
  E: '#20100b',
  I: '#54301c',
  i: '#8c5a34',
  g: '#ffffff',
  u: '#cf8f6a',
};
type FEyes = 'calm' | 'side' | 'down' | 'shut' | 'proud';
/** [yakın göz 11 px, uzak göz 10 px]: ağır kapak, göz altı çizgisi (her şeyi gördü) */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  calm: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.wwEgEEwwl.',
      '..wEEIiww..',
      '...........',
      '..uuuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.wEgEEwwl.',
      '..EEIiww..',
      '..........',
      '...uuuuu..',
    ],
  ],
  side: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.lllllllll.',
      'lWwwwEEEEll',
      '.wwwwEgEEw.',
      '..wwwEIiw..',
      '...........',
      '..uuuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.llllllll.',
      'lWwwEEEEll',
      '.wwwEgEEw.',
      '..wwEIiw..',
      '..........',
      '...uuuuu..',
    ],
  ],
  down: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '..wEEEIw...',
      '..uuuuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '..wEEEIw..',
      '...uuuuu..',
    ],
  ],
  shut: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'l.........l',
      '.lll...lll.',
      '...lllll...',
      '..uuuuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'l........l',
      '.ll....ll.',
      '...llll...',
      '...uuuuu..',
    ],
  ],
  proud: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.wwEgEEwwl.',
      '...........',
      '..uuuuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.wEgEEwwl.',
      '..........',
      '...uuuuu..',
    ],
  ],
};
type FMouth = 'half' | 'pleased' | 'hum' | 'talk' | 'talk2';
/** köşe: yüz merkezinin 5 px solu, 13 px altı */
const F_MOUTH: Record<FMouth, string[]> = {
  half: ['............', '.d......ddd.', '..dddddd....', '...rrrpp....', '....uuu.....'],
  pleased: ['.d........d.', '..d......dd.', '...dddddd...', '....rrpp....', '....uuuu....'],
  hum: ['............', '...dddddddd.', '..d.........', '...rrppp....', '....uuu.....'],
  talk: ['............', '.dddddddddd.', '.dwwwwwwwWd.', '..dmmmmmmd..', '..dmttttd...', '...ddddd....'],
  talk2: ['............', '..dddddddd..', '..dwwwwwWd..', '...dddddd...', '....uuu.....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#73302a',
  r: '#c27262',
  p: '#e09a86',
  u: '#d08d68',
  w: '#fffaf0',
  W: '#d8cfd2',
  m: '#5a141a',
  t: '#d05f62',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el biçimi: telefon kavrayışı (başparmak havada/basılı), kitap kenarı, kalem, düğme çimdiği, açık avuç */
type HandKind = 'grip' | 'press' | 'hold' | 'pen' | 'pinch' | 'palm';
interface FigHand {
  kind: HandKind;
  /** parmak yönü (0 = yukarı, rad) */
  a?: number;
  k?: number;
  /** −1: aynalı (yakın el) */
  flip?: 1 | -1;
}
type Screen = 'list' | 'button' | 'sent';
interface FigPose {
  head?: Pt;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: [dış, iç] uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  far: FigArm;
  near: FigArm;
  farHand: FigHand;
  nearHand: FigHand;
  phone?: { at: Pt; a: number; k?: number; screen: Screen };
  /** kapalı ajanda (yakın elde) */
  book?: { at: Pt; a: number };
  /** açık ajanda: ortası ve sayfadaki satır sayısı */
  notes?: { at: Pt; n: number };
  /** ceket ilikli; yakasında onay mührü */
  shut?: boolean;
  /** çubuğun eğimi, buhar evresi */
  stick?: number;
  vapor?: number;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

/** Parçanın yerel dikdörtgenini boya (dönmüş ekranın bandı, sayfa çizgisi). */
function decal(c: Cel, id: number, col: string, at: Pt, a: number, k: number, [u0, v0, u1, v1]: number[]) {
  const B = back(at, a, k),
    R = Math.hypot(Math.max(Math.abs(u0), Math.abs(u1)), Math.max(Math.abs(v0), Math.abs(v1))) * k + 1;
  for (let y = Math.floor(at[1] - R); y <= at[1] + R; y++)
    for (let x = Math.floor(at[0] - R); x <= at[0] + R; x++) {
      const [u, v] = B(x + 0.5, y + 0.5);
      if (u >= u0 && u <= u1 && v >= v0 && v <= v1) c.px(col, x, y, id);
    }
}

/** kalın tik: iki çizgi, `r` yarıçaplı daireye oturur */
function tick(c: Cel, id: number, col: string, [x, y]: Pt, r: number, a = 0) {
  const w = Math.max(0.85, r * 0.17),
    T = back([x, y], a, r),
    A: Pt = [-0.52, 0.02],
    B: Pt = [-0.14, 0.42],
    C: Pt = [0.54, -0.4],
    seg = (u: number, v: number, p: Pt, q: Pt) => {
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        t = Math.max(0, Math.min(1, ((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(u - p[0] - dx * t, v - p[1] - dy * t);
    };
  for (let j = Math.floor(y - r); j <= y + r; j++)
    for (let i = Math.floor(x - r); i <= x + r; i++) {
      const [u, v] = T(i + 0.5, j + 0.5);
      if (Math.min(seg(u, v, A, B), seg(u, v, B, C)) * r <= w) c.px(col, i, j, id);
    }
}

/** Onay mührü: tırtıllı kenar, iç halka, tek tik; `q` yatay daralma (dönerken), `alt` bordo mürekkep. */
function seal(c: Cel, at: Pt, r: number, a = 0, alt = false, q = 1) {
  const n = r < 6 ? 8 : 12,
    ramp = alt ? F_SEAL2 : F_SEAL;
  const id = c.fill(ramp, [at[0] - r - 1, at[1] - r - 1, at[0] + r + 1, at[1] + r + 1], (x, y) => {
    const dx = (x - at[0]) / q,
      dy = y - at[1],
      d = Math.hypot(dx, dy),
      e = r < 4.4 ? r : r * (0.93 + 0.08 * Math.cos(n * (Math.atan2(dy, dx) - a)));
    if (d > e) return 0;
    if (r > 6 && Math.abs(d - r * 0.74) < 0.52) return 1;
    return toneOf((dx / r) * 0.75, (dy / r) * 0.75);
  });
  if (q > 0.6) tick(c, id, '#fffaf0', at, r * (r < 6 ? 1.02 : 0.82), a);
  else
    c.line(
      '#fffaf0',
      [
        [at[0], at[1] - r * 0.4],
        [at[0], at[1] + r * 0.4],
      ],
      id,
    );
}

/** Büyük mesaj balonu: krem, iki gri çizgi, köşesinde kuyruk; yazı yok. */
function bubble(c: Cel, at: Pt, w: number, h: number, dir: 1 | -1 = 1) {
  const [x, y] = at,
    e = Math.min(4, h * 0.4);
  const id = c.poly(
    F_PAGE,
    [
      [x - w + e, y - h],
      [x + w - e, y - h],
      [x + w, y - h + e],
      [x + w, y + h - e],
      [x + w - e, y + h],
      [x - dir * w * 0.1, y + h],
      [x - dir * w * 0.62, y + h + e * 1.1],
      [x - dir * w * 0.52, y + h],
      [x - w + e, y + h],
      [x - w, y + h - e],
      [x - w, y - h + e],
    ],
    (a, b) => (b > y + h - 2 ? 2 : a > x + w - 2 ? 2 : 3),
    { cast: [1, 1] },
  );
  const L = (v: number, u: number) =>
    c.line(
      '#a3a0a8',
      [
        [Math.round(x - w + e), Math.round(y + v)],
        [Math.round(x - w + e + u), Math.round(y + v)],
      ],
      id,
    );
  L(-h * 0.35, w * 1.1);
  L(h * 0.3, w * 0.7);
}

/** Telefon: arayüz yok; `list` gri satırlar, `button` tek büyük düğme, `sent` bütün ekran tik. */
function bigPhone(c: Cel, { at, a, k = 1, screen }: NonNullable<FigPose['phone']>) {
  const P = turn(at, a, k),
    B = back(at, a, k);
  c.poly(DARK, [P(-8, -14), P(8, -14), P(8, 14), P(-8, 14)], (x, y) => (B(x, y)[0] < -6.4 ? 4 : 2), {
    cast: [2, 2],
  });
  const lit = screen === 'sent',
    id = c.poly(
      lit ? F_SEAL : tones('#a89c84', '#e0d2b8', '#f3e6cd', '#fff6e4', '#ffffff', '#ffffff'),
      [P(-6.4, -11.6), P(6.4, -11.6), P(6.4, 11.6), P(-6.4, 11.6)],
      (x, y) => (B(x, y)[0] + B(x, y)[1] < -9 ? 4 : 3),
      { edge: 'none' },
    );
  if (lit) {
    tick(c, id, '#fffaf0', P(0, -2), 8 * k, a);
    return;
  }
  for (const [v, u] of [
    [-8.6, 3.4],
    [-5.4, 1],
    [-2.2, 4],
  ])
    decal(c, id, '#b9ae9a', at, a, k, [-4.6, v, u, v + 1.2]);
  if (screen === 'button') {
    const q = P(0, 5),
      r = 4.4 * k,
      b = c.fill(F_SEAL, [q[0] - r, q[1] - r, q[0] + r, q[1] + r], (x, y) =>
        Math.hypot(x - q[0], y - q[1]) > r ? 0 : y < q[1] - r * 0.4 ? 4 : 3,
      ),
      [x, y] = [Math.round(q[0]), Math.round(q[1])];
    c.line(
      '#fffaf0',
      [
        [x - 2, y],
        [x + 2, y],
      ],
      b,
    ).line(
      '#fffaf0',
      [
        [x, y - 2],
        [x + 2, y],
        [x, y + 2],
      ],
      b,
    );
  } else decal(c, id, AMBER, at, a, k, [-4.6, 2.6, 4.6, 4.6]);
}

/** Büyük el; yerel eksende parmaklar yukarı, başparmak solda (`flip` ile sağda). */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand, stage: 'back' | 'front' = 'front') {
  const k = h.k ?? 1,
    f = h.flip ?? 1,
    T0 = turn(at, h.a ?? 0, k),
    T = (x: number, y: number): Pt => T0(x * f, y),
    N = (x: number, y: number, r: number): Node => [...T(x, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p),
    grip = h.kind === 'grip' || h.kind === 'press';
  if (grip === (stage === 'back')) c.limb(F_SKIN, [[...wrist, 3.7 * k], N(0, 3, 4 * k)]);
  if (stage === 'back') {
    if (grip) c.limb(F_HAND, [N(-5, 3, 4.6), N(4.6, 2.6, 4.8)]);
    return;
  }
  const palm = () => c.limb(F_HAND, [N(-0.6, 3, 4.7), N(0.6, -1, 5)]);
  switch (h.kind) {
    case 'grip':
    case 'press': {
      // telefon avuçta: dört parmak uzak kenardan sarar, başparmak ekranın kenarında ya da tuşta
      for (const y of [-9.4, -5.8, -2.2, 1.2]) L(N(9.6, y, 1.9), N(6.4, y + 0.6, 1.7));
      if (h.kind === 'press') L(N(-8.4, 4, 2.6), N(-6, -0.6, 2.3), N(-1.6, -3, 2.1));
      else L(N(-8.4, 3.4, 2.5), N(-8.8, -2.4, 2.1), N(-7.4, -7.4, 1.8));
      break;
    }
    case 'hold':
      palm();
      for (const [y, q] of [
        [-4, 2],
        [-0.8, 2.1],
        [2.4, 2],
        [5.2, 1.8],
      ])
        L(N(5, y, q), N(-1.6, y + 0.4, q - 0.2));
      break;
    case 'pen': {
      // kalem üç parmak ucunda, aşağı bakar
      palm();
      const p0 = T(-7.6, -9.6),
        p1 = T(3, 3.4);
      c.limb(F_SEAL2, [
        [...p0, 0.7],
        [...T(-5.8, -7.4), 1.4],
        [...p1, 1.5],
      ]);
      c.px(GOLD, ...T(-1, -1.6));
      L(N(4.8, 0.6, 1.9), N(0, 2.6, 1.8));
      L(N(3.6, -2.6, 2), N(-1.6, -1.4, 1.8), N(-3.4, -4, 1.6));
      L(N(1.6, -4.4, 2), N(-2.6, -5.6, 1.6));
      break;
    }
    case 'pinch':
      // işaret + başparmak düğmede buluşur, ötekiler avuca kıvrık
      palm();
      L(N(-4.6, 2, 2.2), N(-5.4, -4, 2), N(-4.4, -9.8, 1.6));
      L(N(5.4, -1.4, 1.8), N(4.4, 2.6, 1.7));
      L(N(3, -3.4, 2), N(2.4, 1.4, 1.8));
      L(N(0, -3.4, 2.1), N(1.6, -8.4, 1.9), N(0.6, -12.4, 1.6));
      break;
    case 'palm':
      L(N(2.6, 0.6, 2), N(9, 1.6, 1.8), N(13, 0.2, 1.5));
      L(N(2.6, -1.6, 2.1), N(10, -1.4, 1.9), N(14.6, -3.4, 1.5));
      c.limb(F_HAND, [N(-3, 2, 4), N(2.4, -0.6, 3.8)]);
      L(N(2, -3.2, 2), N(8.6, -4.4, 1.8), N(12.8, -7, 1.5));
      L(N(-3, -0.6, 2.2), N(-1.6, -6, 2), N(0.6, -9.4, 1.6));
  }
}

/** Büyük kapalı ajanda: bordo deri, sayfa kenarı, lastik bant; yazı yok. */
function bigBook(c: Cel, { at, a }: NonNullable<FigPose['book']>) {
  const P = turn(at, a),
    B = back(at, a);
  c.poly(F_PAGE, [P(-9, -13), P(12.6, -13), P(12.6, 14), P(-9, 14)], () => 2, { cast: [2, 2] });
  const id = c.poly(BOOK, [P(-11, -14.4), P(10.6, -14.4), P(10.6, 14.4), P(-11, 14.4)], (x, y) => {
    const [u, v] = B(x, y);
    return u < -8 ? 2 : u - v < -2 - 14 ? 4 : u + v < -12 ? 4 : 3;
  });
  decal(c, id, '#45101b', at, a, 1, [6, -13.6, 7.4, 13.6]);
  decal(c, id, GOLD, at, a, 1, [-4.4, -9.6, 1.6, -7]);
}

/** Açık ajanda, yatık: iki sayfa, bordo kapak, `n` satır karalama (gri çizgi, yazı değil). */
function bigNotes(c: Cel, { at: [x, y], n }: NonNullable<FigPose['notes']>) {
  c.poly(
    BOOK,
    [
      [x - 21, y - 9],
      [x + 21, y - 9],
      [x + 26, y + 9],
      [x - 26, y + 9],
    ],
    (_, b) => (b > y + 7 ? 2 : 3),
    { cast: [1, 3] },
  );
  for (const d of [-1, 1]) {
    const id = c.poly(
      F_PAGE,
      [
        [x, y - 8.4],
        [x + d * 9, y - 10.4],
        [x + d * 19.4, y - 9.4],
        [x + d * 23.6, y + 6.6],
        [x + d * 11, y + 5.4],
        [x, y + 7.4],
      ],
      (a) => (Math.abs(a - x) < 2.4 ? 2 : d > 0 && a > x + 17 ? 2 : 3),
    );
    for (let i = 0; i < 4; i++) {
      const v = y - 6 + i * 3.1,
        w = d < 0 ? 12 - ((i * 5) % 4) : i < n ? 11 - ((i * 7) % 5) : 0;
      if (w)
        c.line(
          d < 0 ? '#a3a0a8' : '#5a6b8c',
          [
            [x + (d < 0 ? -16.5 - i * 0.7 : 4.6), v],
            [x + (d < 0 ? -16.5 - i * 0.7 : 4.6) + w, v + (d < 0 ? 0.4 : -0.4)],
          ],
          id,
        );
    }
  }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola ve mühürlere yer): pozlar 112 px'lik gövde ızgarasında yazılır. */
const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    arm = (a: FigArm): FigArm => ({ s: m(a.s), el: m(a.el), ha: m(a.ha) });
  return {
    ...o,
    far: arm(o.far),
    near: arm(o.near),
    phone: o.phone && { ...o.phone, at: m(o.phone.at) },
    book: o.book && { ...o.book, at: m(o.book.at) },
    notes: o.notes && { ...o.notes, at: m(o.notes.at) },
  };
};

function huseyinBig(pose: FigPose): Cel {
  const o = slide(pose),
    c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  o.under?.(c);
  const sleeveBig = (A: FigArm, r: number) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      ux = (A.ha[0] - A.el[0]) / d,
      uy = (A.ha[1] - A.el[1]) / d,
      w: Pt = [A.ha[0] - ux * 9, A.ha[1] - uy * 9];
    // gömlek manşeti ceketin altından bir parmak görünür
    c.limb(F_SHIRT, [
      [...w, r * 0.62],
      [w[0] + ux * 2.6, w[1] + uy * 2.6, r * 0.6],
    ]);
    const id = c.limb(
      F_SUIT,
      [
        [...A.s, r],
        [...A.el, r * 0.94],
        [w[0] - ux, w[1] - uy, r * 0.78],
      ],
      { cast: [1, 2] },
    );
    const mx = A.el[0] - (A.el[0] - A.s[0]) * 0.18,
      my = A.el[1] - (A.el[1] - A.s[1]) * 0.18;
    c.crease(id, -1, [
      [mx - r * 0.7, my - 2],
      [mx + r * 0.5, my + 1],
    ]);
    c.crease(id, -1, [
      [A.el[0] - r * 0.5, A.el[1] + 1],
      [A.el[0] + r * 0.6, A.el[1] - 2],
    ]);
    return w;
  };
  const shirt = c.poly(F_SHIRT, [T(43, 65), T(63, 65), T(64, 116), T(41, 116)], (x, y) =>
    x > T(59, y)[0] ? 2 : x < T(46, y)[0] ? 2 : y < T(0, 73)[1] ? 2 : 3,
  );
  c.crease(shirt, -1, [T(46, 90), T(49, 93)]).crease(shirt, -1, [T(60, 88), T(57, 92)]);
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-6.4, 14), H(8.4, 14), T(60.4, 66), T(53, 73), T(45.4, 66)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-8, 15 + k), H(10, 15 + k)]);
  }
  // kravat: dil, üstünde bağ
  {
    const id = c.poly(
      F_TIE,
      [T(50.8, 75), T(55.2, 75), T(57.8, 104), T(53, 110), T(48.2, 104)],
      (x, y) => (x > T(54.6, y)[0] ? 2 : 3),
      { cast: [2, 0] },
    );
    for (let i = 0; i < 6; i++) c.crease(id, 1, [T(47, 82 + i * 6), T(59, 77 + i * 6)]);
    c.poly(F_TIE, [T(49, 68.6), T(57, 68.6), T(55.4, 75.6), T(50.8, 75.6)], (x) => (x < T(52, 0)[0] ? 4 : 3));
  }
  // gömlek yakası: bağın iki yanında iki kanat
  c.poly(F_SHIRT, [T(45.4, 62.4), T(53, 70), T(48.6, 77.4), T(42.4, 68)], () => 4);
  c.poly(F_SHIRT, [T(60.8, 62.4), T(53.4, 70), T(58, 77.4), T(64, 68)], () => 3);
  // uzak kol gövdenin arkasında başlar
  const fw = sleeveBig(o.far, 7.8);
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 36, (y - 86 - Y) / 60),
    s = o.shut ? 1 : 0;
  const R = c.poly(
      F_SUIT,
      [
        T(61, 63),
        T(69, 65.6),
        T(75.8, 69),
        T(79, 80),
        T(77.6, 117),
        T(59 - s * 3, 117),
        T(58.6 - s * 4.4, 98 - s * 8),
        T(60 - s * 1.4, 84 - s * 2),
        T(61, 72),
      ],
      body,
    ),
    L = c.poly(
      F_SUIT,
      [
        T(45, 63),
        T(35, 65.6),
        T(27.2, 69),
        T(23.4, 80),
        T(25.4, 117),
        T(45 + s * 9, 117),
        T(47.6 + s * 8, 98 - s * 8),
        T(46.6 + s * 1.6, 84 - s * 2),
        T(45.4, 72),
      ],
      body,
      { cast: [2, 1] },
    );
  c.crease(L, -1, [T(31, 88), T(34, 100), T(33, 117)]).crease(L, 1, [T(27, 78), T(28, 92)]);
  c.crease(R, -1, [T(73, 90), T(71, 104), T(72, 117)]);
  // ince çizgili kumaş (takım, önlük değil)
  for (let x = 27; x < 80; x += 4)
    for (const q of [L, R]) c.crease(q, -1, [T(x + (x < 53 ? 1.4 : -1.4), 66), T(x, 117)]);
  if (o.shut) {
    // ilikli: düğme + çekilen kumaş kıvrımları
    c.crease(L, -1, [T(51, 91), T(45, 88), T(39, 87.6)]).crease(L, -1, [T(51, 95), T(45, 97), T(39, 100)]);
    c.crease(R, -1, [T(58, 93), T(64, 90), T(69, 90)]);
  }
  const lapel = (p: Pt[], t: number) => c.poly(F_SUIT, p, () => t, { cast: [1, 2] });
  const LR = lapel(
      [
        T(60.6, 61.6),
        T(66, 65),
        T(70, 77),
        T(66, 79.4),
        T(68, 83),
        T(58.6 - s * 3.6, 99 - s * 9),
        T(59, 86),
        T(60, 74),
      ],
      3,
    ),
    LL = lapel(
      [
        T(45.4, 61.6),
        T(40, 65),
        T(35.4, 78),
        T(39.8, 80),
        T(37.4, 83.6),
        T(47.6 + s * 5.4, 100 - s * 9),
        T(47.4 + s, 86),
        T(46, 74),
      ],
      4,
    );
  c.crease(LL, 1, [T(40.6, 66), T(36.6, 77)]).crease(LR, 1, [T(65.4, 66), T(69, 76)]);
  if (o.shut) {
    const b = c.ball(DARK, ...T(54, 93.4), 2.2, 2.2);
    c.px('#8f9ab8', ...T(53.4, 92.6), b);
  }
  // altın kordon + yaka kartı (uzak göğüste): portre silueti, birleşmelerden kalma dört renkli nokta
  for (const [d, q] of [
    [1, '#8a6420'],
    [0, GOLD],
  ] as [number, string][]) {
    c.line(q, [T(44, 65 + d), T(48, 73 + d), T(57, 80 + d), T(67, 84.6 + d)]);
    c.line(q, [T(63 + d, 64), T(66.6 + d, 74), T(68 + d, 85)]);
  }
  {
    const at = T(68.6, 91),
      a = 0.07,
      id = c.poly(
        F_PAGE,
        [turn(at, a)(-6, -6), turn(at, a)(6, -6), turn(at, a)(6, 7), turn(at, a)(-6, 7)],
        () => 3,
        {
          cast: [1, 2],
        },
      );
    decal(c, id, '#3f5f98', at, a, 1, [-5, -5, 5, -3]);
    decal(c, id, '#d8996f', at, a, 1, [-4, -1.4, -0.6, 2.2]);
    decal(c, id, '#6a4a32', at, a, 1, [-4, -1.4, -0.6, -0.2]);
    decal(c, id, '#94a2b5', at, a, 1, [-4.4, 2.4, -0.2, 4.6]);
    ['#c25060', AMBER, '#7a5fb0', '#4aa79a'].forEach((q, i) =>
      decal(c, id, q, at, a, 1, [1, -1.6 + i * 1.7, 4.2, -0.7 + i * 1.7]),
    );
  }
  // yüz: kulak memeleri saçın altından, çene geniş
  c.ball(F_SKIN, ...H(-14.8, 4.6), 2.7, 4.2);
  c.ball(F_SKIN, ...H(15, 4.6), 2.1, 3.8);
  const face = c.poly(
    F_SKIN,
    [
      H(-14.2, -6),
      H(-14.6, 3),
      H(-14, 10.4),
      H(-11.4, 16.6),
      H(-5.6, 20.8),
      H(2, 21.6),
      H(8.6, 19.8),
      H(13, 14.8),
      H(14.6, 8),
      H(14.8, 1),
      H(14.4, -7),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.6 - Math.max(0, v - 6) * 0.7 || v > 19.6 || (v > 14.6 && u > 7)
        ? 2
        : ((u + 5) / 8) ** 2 + ((v + 8) / 3.4) ** 2 < 1 || ((u + 8) / 4) ** 2 + ((v - 9.4) / 2) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  // kirli sakal: çene hattında dama, dudak üstünde ince gölge
  for (let y = 5; y <= 22; y++)
    for (let x = -15; x <= 16; x++) {
      const e = Math.abs(x - 0.2) - (14.2 - Math.max(0, y - 10) ** 2 * 0.075),
        jaw = y > 6 && e > -5 && e < 1,
        chin = y > 18,
        lip = y === 11 && x > -5 && x < 8;
      if (!(jaw || chin || lip) || (x + y) & 1) continue;
      c.px(x > 9 || y > 20 ? '#a26c50' : '#c98f6c', X + x, Q + y, face);
    }
  hair(c, H, hx, hy);
  // kaş, göz
  const [en, ef] = F_EYES[o.eyes ?? 'calm'];
  c.stamp(X - 12, Q - 3, en, EYE_KEY).stamp(X + 4, Q - 3, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [1, 0],
    [0, -1],
  ];
  // kaş: dıştan içe tek kavis, 2 px kalın, dış ucu ince
  const brow = (x0: number, n: number, out: number, inn: number, dir: 1 | -1) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        y = Math.round(Q - 7 + out + (inn - out) * t - Math.sin(t * Math.PI) * 0.45),
        x = X + x0 + dir * i;
      c.px('#38241a', x, y);
      if (i) c.px('#4d3323', x, y + 1);
    }
  };
  brow(-13, 10, bn[0], bn[1], 1);
  brow(13, 9, bf[0], bf[1], -1);
  // burun
  c.line('#d08d68', [
    [X + 3, Q + 4],
    [X + 5, Q + 9],
  ]).line('#ffecd4', [
    [X + 1, Q + 4],
    [X + 1, Q + 8],
  ]);
  c.px('#ab654b', X - 1, Q + 10)
    .px('#c07d5a', X, Q + 10)
    .px('#d08d68', X + 1, Q + 11)
    .px('#c07d5a', X + 2, Q + 10)
    .px('#ab654b', X + 3, Q + 10)
    .px('#c07d5a', X + 5, Q + 9);
  c.stamp(X - 5, Q + 12, F_MOUTH[o.mouth ?? 'half'], MOUTH_KEY);
  // ısıtılmış tütün çubuğu: ağız köşesinde, marka yok; buhar arkada
  {
    const m: Pt = [X + 4.5, Q + 14],
      a = o.stick ?? -0.12,
      P = turn(m, a);
    c.poly(F_STICK, [P(0, -1.5), P(12, -1.5), P(12, 1.4), P(0, 1.4)], (x) => (x > P(9, 0)[0] ? 1 : 3), {
      edge: 'shade',
    });
    if (o.vapor !== undefined) bigPuff(c, P(16.4, -3), o.vapor);
  }
  // mühür yakada kalır (ilikledikten sonra)
  if (o.shut) seal(c, T(43, 78.6), 4.4, -0.1);
  if (o.notes) bigNotes(c, o.notes);
  bigHand(c, o.far.ha, fw, o.farHand, 'back');
  if (o.phone) bigPhone(c, o.phone);
  bigHand(c, o.far.ha, fw, o.farHand);
  if (o.book) bigBook(c, o.book);
  const nw = sleeveBig(o.near, 8);
  bigHand(c, o.near.ha, nw, { flip: -1, ...o.nearHand });
  o.after?.(c);
  return c;
}

/** Dalgalı saç: soldan ayrık, tepeyi aşan üç dalga, alna düşen kâkül, kulak üstünü örten yanlar, şakakta kır. */
function hair(c: Cel, H: (u: number, v: number) => Pt, hx: number, hy: number) {
  const side = c.poly(
    F_HAIR,
    [
      H(-15, -13),
      H(-11.6, -13),
      H(-11.8, -5),
      H(-13, 1),
      H(-13.6, 3.4),
      H(-15.6, 3),
      H(-17, -1),
      H(-16.6, -7),
    ],
    (x) => (x < hx - 14.6 ? 3 : 2),
  );
  c.crease(side, -1, [H(-14, -8), H(-14.6, -2), H(-14, 3)]);
  c.poly(F_HAIR, [H(15.6, -13), H(12.4, -13), H(13, -6), H(13.8, 2.6), H(15.8, 2), H(16.8, -4)], () => 1);
  const top = c.poly(
    F_HAIR,
    [
      H(-16.4, -6),
      H(-17.4, -12),
      H(-15, -18.6),
      H(-10, -22.8),
      H(-4, -24.6),
      H(2, -24),
      H(8, -25),
      H(13.6, -21.6),
      H(16.8, -16),
      H(17, -9),
      H(15.6, -4.4),
      H(13.6, -9.4),
      H(11.6, -13),
      H(9.4, -11.4),
      H(6.4, -10.2),
      H(5, -13),
      H(2.6, -14.6),
      H(0.4, -12),
      H(-3, -10.6),
      H(-4.4, -13.4),
      H(-6.6, -14.4),
      H(-9, -11.4),
      H(-12.4, -9.4),
      H(-13.6, -5),
    ],
    (x, y) => toneOf(((x - hx + 1) / 19) * 0.95, (y - hy + 17) / 13),
    { cast: [1, 2] },
    true,
  );
  // dalgalar: S biçimli tutamlar
  for (const [d, p] of [
    [-1, [H(-9.4, -22.4), H(-11.6, -18), H(-9.4, -14.4), H(-11.4, -9)]],
    [1, [H(-8, -22), H(-10, -18), H(-7.6, -14.6), H(-9.6, -10)]],
    [1, [H(-13.4, -18), H(-14.6, -13.4), H(-13, -9.6)]],
    [-1, [H(-3.4, -24), H(-5.4, -19.4), H(-2, -16), H(-3.4, -10)]],
    [1, [H(-1.6, -23.6), H(-3.6, -19.6), H(-0.4, -16), H(-1.4, -11)]],
    [-1, [H(3, -23.6), H(1.4, -19.6), H(5.4, -16), H(5.8, -9)]],
    [1, [H(4.8, -24), H(3.2, -20), H(7.2, -16.4), H(7.6, -10)]],
    [-1, [H(10, -23.4), H(8.6, -19), H(12.4, -15), H(13, -10)]],
    [1, [H(11.4, -21), H(10.6, -18), H(14, -14)]],
  ] as [number, Pt[]][])
    c.crease(top, d, p);
  // şakakta kır
  for (const [u, v] of [
    [-15, -4],
    [-15, -2],
    [-14, -3],
    [-15, 0],
    [-14, 1],
    [15, -3],
    [15, -1],
  ])
    c.px('#a89a8a', ...H(u, v));
}

/** Buhar: çubuğun ucundan kıvrılıp incelen tek iz (figürün arkasında). */
function bigPuff(c: Cel, [x, y]: Pt, i: number) {
  c.light((a, b) => {
    const v = y - b;
    if (v < 0 || v > 20) return null;
    const m = x + Math.sin(v * 0.36 + i * 1.5) * (0.6 + v * 0.13) + v * 0.1,
      w = v < 3 ? 0.6 : v < 15 ? 1.1 : 0.6;
    return Math.abs(a - m) > w ? null : v > 14 ? '#6f6b80' : v > 7 ? '#9b9aac' : '#d4d6e0';
  });
}

/** sağ kenarda turuncu kenar ışığı (persona rengi) */
const rim = (c: Cel): HuseyinFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        // çizgi olmayan son piksel: sağında dış çizgi, onun sağında boşluk
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        const dark = s[i] + s[i + 1] + s[i + 2] < 330;
        [0xff, 0x9a, 0x3c].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] + v) / 2));
      }
    return d;
  },
});

/** Basış ışını: telefonun çevresinde kısa, uzun çizgiler (figürün arkasında). */
const ring = (c: Cel, [x, y]: Pt, r: number) =>
  c.light((a, b) => {
    const d = Math.hypot(a - x, b - y) - r,
      q = Math.atan2(b - y, a - x),
      n = Math.round((q / Math.PI) * 9);
    return Math.abs(q) < 2.2 &&
      d > 0 &&
      d < (n & 1 ? 3 : 4.6) &&
      Math.abs(q - (n * Math.PI) / 9) * (r + d) < 0.9
      ? d < 2
        ? '#ffe0ac'
        : AMBER
      : null;
  });

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe: yüzler aynı yerde durur). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): HuseyinFrame => {
  const c = rim(huseyinBig(o));
  return {
    w: HUSEYIN_FIGURE_W,
    h: HUSEYIN_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(HUSEYIN_FIGURE_W * HUSEYIN_FIGURE_H * 4);
      for (let y = 0; y < HUSEYIN_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + HUSEYIN_FIGURE_W * 4), y * HUSEYIN_FIGURE_W * 4);
      }
      return d;
    },
  };
};

const FAR_PHONE: FigArm = { s: [73, 77], el: [88, 100], ha: [91, 80] };
const NEAR_BOOK: FigArm = { s: [30, 77], el: [17, 101], ha: [33, 96] };
const FIG_POSES: FigPose[] = [
  // 0 bekleyiş: telefon göz hizasında, ajanda koltuk altında, buhar
  {
    near: NEAR_BOOK,
    nearHand: { kind: 'hold', a: 0.15 },
    book: { at: [29, 88], a: -0.16 },
    far: FAR_PHONE,
    farHand: { kind: 'grip', a: 0.1 },
    phone: { at: [91, 72], a: 0.1, screen: 'list' },
    vapor: 0,
  },
  // 1–2 boss'u dinler: baş yukarı, göz boss'ta / baş aşağı, yazar (not alarak onaylar)
  {
    head: [0, -2],
    eyes: 'side',
    mouth: 'hum',
    brows: [
      [0, -1],
      [-1, -3],
    ],
    near: { s: [30, 77], el: [15, 98], ha: [28, 95] },
    nearHand: { kind: 'hold', a: 0.5 },
    notes: { at: [51, 91], n: 2 },
    far: { s: [73, 77], el: [87, 97], ha: [70, 86] },
    farHand: { kind: 'pen', a: -0.2 },
    vapor: 1,
  },
  {
    lean: 1,
    head: [1, 3],
    eyes: 'down',
    mouth: 'half',
    brows: [
      [1, 1],
      [0, 0],
    ],
    near: { s: [30, 77], el: [15, 98], ha: [28, 95] },
    nearHand: { kind: 'hold', a: 0.5 },
    notes: { at: [51, 91], n: 4 },
    far: { s: [73, 77], el: [87, 99], ha: [75, 92] },
    farHand: { kind: 'pen', a: -0.35 },
    vapor: 2,
  },
  // 3 imza: ajanda tak diye kapanır, telefon kalkar, başparmak havada
  {
    lean: -2,
    eyes: 'calm',
    mouth: 'half',
    brows: [
      [0, 0],
      [-3, -3],
    ],
    near: { s: [29, 78], el: [14, 97], ha: [24, 84] },
    nearHand: { kind: 'hold', a: 0.3 },
    book: { at: [21, 72], a: -0.3 },
    far: FAR_PHONE,
    farHand: { kind: 'grip', a: 0.02, k: 1.05 },
    phone: { at: [90, 70], a: 0.02, k: 1.1, screen: 'button' },
    under: (c) => {
      // kapanışın sesi: üç kısa çizgi
      c.light((x, y) => {
        const u = x - 21 - OX,
          v = y - 72,
          d = Math.hypot(u, v),
          q = Math.atan2(v, u);
        return d > 22 && d < 27 && [-2.6, -2.1, -1.6].some((k) => Math.abs(q - k) * d < 1.1)
          ? '#ffe0ac'
          : null;
      });
    },
  },
  // 4 tek tuş: telefon karşıya, başparmak basar, ilk mühür fırlar
  {
    lean: 2,
    y: 1,
    head: [-1, 0],
    eyes: 'down',
    mouth: 'pleased',
    brows: [
      [0, 1],
      [-1, 0],
    ],
    near: NEAR_BOOK,
    nearHand: { kind: 'hold', a: 0.15 },
    book: { at: [29, 89], a: -0.16 },
    far: { s: [75, 78], el: [90, 102], ha: [90, 78] },
    farHand: { kind: 'press', a: -0.04, k: 1.2 },
    phone: { at: [89, 67], a: -0.04, k: 1.28, screen: 'button' },
    under: (c) => ring(c, [89 + OX, 68], 21.4),
    after: (c) => {
      bubble(c, [82 + OX, 28], 9, 6);
      seal(c, [105 + OX, 30], 6.4, 0.2);
      bubble(c, [100 + OX, 14], 7, 4.4, -1);
      seal(c, [82 + OX, 13], 4.2, -0.2);
    },
  },
  // 5 herkese iletildi: her yer mühür, kendisi kıpırdamaz, gözü kapalı bir nefes
  {
    y: 0,
    head: [0, -1],
    eyes: 'shut',
    mouth: 'pleased',
    brows: [
      [-1, -2],
      [-1, -2],
    ],
    near: NEAR_BOOK,
    nearHand: { kind: 'hold', a: 0.15 },
    book: { at: [29, 88], a: -0.16 },
    far: { s: [73, 77], el: [89, 101], ha: [90, 88] },
    farHand: { kind: 'press', a: 0.06 },
    phone: { at: [90, 80], a: 0.06, screen: 'sent' },
    after: (c) => {
      for (const [x, y, r, a, alt] of [
        [14, 60, 8.4, -0.3, 0],
        [23, 38, 6.4, 0.15, 1],
        [8, 32, 5, 0.3, 0],
        [22, 18, 7.4, -0.12, 0],
        [6, 14, 4.2, 0, 1],
        [38, 12, 4.2, 0.2, 0],
        [80, 14, 6.4, 0.2, 0],
        [97, 24, 8.4, -0.16, 0],
        [82, 34, 5, -0.2, 1],
        [101, 45, 6.4, 0.25, 1],
        [86, 53, 7.4, 0, 0],
        [110, 13, 4.2, 0.2, 0],
        [109, 61, 5, 0.1, 0],
        [4, 47, 4.2, 0.2, 0],
        [8, 80, 5, 0.1, 1],
      ])
        seal(c, [x + OX, y], r, a, !!alt);
      seal(c, [43 + OX, 78.6], 4.4, -0.1);
    },
  },
  // 6 ceketini tek elle ilikler: çene yukarı; mühürler iner, biri yakada kalır
  {
    lean: 0,
    y: -1,
    head: [0, -2],
    eyes: 'proud',
    mouth: 'half',
    brows: [
      [-1, -2],
      [-2, -3],
    ],
    shut: true,
    near: { s: [30, 77], el: [17, 100], ha: [38.8, 90.4] },
    nearHand: { kind: 'pinch', a: 1.56 },
    far: { s: [73, 77], el: [84, 98], ha: [82, 118] },
    farHand: { kind: 'hold' },
    vapor: 3,
    after: (c) => {
      seal(c, [10 + OX, 66], 6.4, 0.6, false, 0.5);
      seal(c, [98 + OX, 58], 7.4, -0.3);
      seal(c, [104 + OX, 80], 5, 0.4, true);
      seal(c, [5 + OX, 86], 5, 0.2, true);
      seal(c, [90 + OX, 38], 4.2, 0, false, 0.5);
    },
  },
  // 7–8 söz: telefonu belge gibi gösterir, öteki el "buyurun"; çubuk ağız köşesinde, iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): FigPose => ({
    y: i ? 1 : 0,
    head: [0, i ? 0 : -1],
    eyes: 'calm',
    mouth,
    stick: i ? 0.06 : -0.2,
    brows: [[0, -1], i ? [-1, -1] : [-2, -3]],
    shut: true,
    near: { s: [30, 77], el: [21, 101], ha: [14, i ? 85 : 82] },
    nearHand: { kind: 'palm', a: 0.1 },
    far: { s: [73, 77], el: [87, 101], ha: [90, 79] },
    farHand: { kind: 'grip', a: 0.04 },
    phone: { at: [90, 71], a: 0.04, screen: 'sent' },
  })),
];

export const HUSEYIN_FIGURE_FRAMES: Record<string, () => HuseyinFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`huseyinf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (iki kare dönüşümlü: baş sallama), imza hareketi, söz (iki ağız karesi). */
export const HUSEYIN_FIGURE_USE = { idle: [0], listen: [1, 2], move: [3, 4, 5, 6], talk: [7, 8] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const HUSEYIN_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
