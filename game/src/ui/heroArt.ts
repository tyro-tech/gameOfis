import { Pix, type Ramp } from './pixelkit';
import type { PersonaId } from '../data';

/**
 * Oynanabilir kahramanların önden büstleri (64×72, ui/pixelkit.ts) — mesai başı cut-in'i (HeroIntroScene) için,
 * boss büstleriyle (ui/bossArt.ts) aynı dil: ışık sol üstten, bölge içi hacim, 1 px dış çizgi, isteğe bağlı kenar
 * ışığı. Her kahramanın imza eşyası büyük ve kıyafetten ayrı okunur:
 * Pınar ice latte + pembe telefon + topuz, Serkan siyah saç + hafif sakal + ince metal gözlük + kartvizit,
 * Mahmut uzun kollu gömlek + göbek + kirli sakal + gazete + tespih, İbrahim açık kahve ceket + açık mavi gömlek +
 * kısa saç (şakakta kır) + laptop. Açılan karakterler (saha sprite'ı tools/persona-looks.mjs ve kart büstü
 * ui/rosterArt.ts ile aynı renk/aksesuar): Hale sarı saç + kulaklık + mor hırka + soğuk kahve kupası, Hüseyin kahve
 * saç + beyaz takım + bordo kravat + yaka kartı + grup mesajlı telefon, Erhan kapüşon + savrulan kumral saç + radar
 * tablet, Mehmet siyah takım + köşeli güneş gözlüğü + kıvrık kablolu kulaklık, Timur keten kruvaze + topuz + beyaz
 * sakal + açık avuç, Nuri tam kel + kıvrık bıyık + açık pembe gömlek + altın zincir + gül. Pixel artist portresi
 * gelirse atlas'taki
 * `hero_<id>` öncelikli (HeroIntroScene).
 */
export const HERO_W = 64,
  HERO_H = 72;

/** Kahraman rengi: cut-in şeridi, kenar ışığı. */
export const HERO_COL: Record<PersonaId, string> = {
  pinar: '#ff8fb1',
  serkan: '#5b8cff',
  mahmut: '#e6a23c',
  ibo: '#5be0a3',
  hale: '#b48cff',
  huseyin: '#ff9a3c',
  erhan: '#4fd3ff',
  mehmet: '#c9d1de',
  timur: '#e8d8a8',
  nuri: '#ff5d8f',
  murat: '#ff9a7a',
};

const INK = '#15171c';
const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
export const SKIN_W: Ramp = ['#6a3a2c', '#c27a5c', '#f0b48e', '#ffd9bd'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
/** Pınar'ın teni: boyalı kapak görselinin tonu (sıcak buğday) */
export const SKIN_P: Ramp = ['#b5744e', '#d79c72', '#ecb68a', '#f8d0a8'];
export const HAIR: Ramp = ['#0c0a10', '#1d1a22', '#2e2a36', '#4a4458'];
const GEL: Ramp = ['#0a090d', '#17151c', '#2a2630', '#46404f']; // siyah, jöleli
const IHAIR: Ramp = ['#120e0c', '#2a241f', '#4a4038', '#625448'];
export const BLAZER: Ramp = ['#6b5a3e', '#b49e7c', '#d8c6a4', '#efe2c6'];
export const TOP: Ramp = ['#a8a29a', '#d8d2c8', '#f6f2ea', '#ffffff'];
const NAVY: Ramp = ['#0f1830', '#1f2d4d', '#2c3e66', '#45598a'];
export const PLASTIC: Ramp = ['#7f9bb3', '#b5d3ea', '#d7ebf9', '#ffffff'];
export const PINK: Ramp = ['#8e3a5a', '#d26a90', '#ff9cc0', '#ffd0e2'];
const PAPER: Ramp = ['#8a8270', '#c9c0a8', '#efe8d6', '#fffbef'];
const CARD: Ramp = ['#9c978a', '#d9d4c6', '#f7f4ea', '#ffffff'];
const LAP: Ramp = ['#4f5662', '#7d8594', '#aeb6c2', '#d8dde5'];
const SAND: Ramp = ['#7a6c50', '#b2a383', '#d6c8a6', '#e8ddc2'];
const LBROWN: Ramp = ['#5a4028', '#8a6a48', '#b08a62', '#c9a47a'];
const LBLUE: Ramp = ['#7f9fc6', '#a9c6e8', '#bcd6f0', '#dbe8f6'];
/** Pınar: oversize açık mavi çizgili gömlek (uygulama ikonu, T27); çizgi `Pix.stripes` ile bir ton koyu */
export const SHIRT_B: Ramp = ['#6f8fba', '#a2bfe2', '#c6dcf3', '#e6f1fc'];
/** Pınar: pembe oje (latte tutan elde) */
export const NAIL = '#ff5d8f';

/** Gömlek yakası: tişörtün iki yanında açık yaka kanatları (ışık sol üst: sol kanat açık, sağ kanat gölgede). */
function shirtCollar(p: Pix) {
  const l = p.region(SHIRT_B);
  p.poly(l, [
    [21, 51],
    [27, 49],
    [29, 57],
    [25, 58],
  ]);
  const r = p.region(SHIRT_B);
  p.poly(r, [
    [43, 51],
    [37, 49],
    [35, 57],
    [39, 58],
  ]);
}

/** boyun, kulaklar, yüz (çene hattıyla) */
function head(p: Pix, skin: Ramp) {
  const neck = p.region(skin);
  p.rect(neck, 27, 40, 10, 12);
  const ears = p.region(skin);
  p.ellipse(ears, 19, 29, 3, 4).ellipse(ears, 45, 29, 3, 4);
  const face = p.region(skin);
  p.ellipse(face, 32, 26, 13, 15);
  p.poly(face, [
    [19, 26],
    [45, 26],
    [43, 38],
    [37, 44],
    [27, 44],
    [21, 38],
  ]);
  return face;
}
/** omuzlar + gövde */
function torso(p: Pix, ramp: Ramp) {
  const t = p.region(ramp);
  p.poly(t, [
    [4, 72],
    [6, 60],
    [14, 52],
    [26, 49],
    [38, 49],
    [50, 52],
    [58, 60],
    [60, 72],
  ]);
  return t;
}
/** dost gözler: ak, iris + parıltı, üst kirpik; kaşlar düz. Döner: parıltı pikselleri */
function eyes(p: Pix, iris: string, brow: string, lid = false, thick = false) {
  const W = '#f4f1e8';
  for (const ox of [24, 37]) {
    p.dots(W, [
      [ox, 28],
      [ox + 1, 28],
      [ox + 2, 28],
      [ox + 3, 28],
      [ox, 29],
      [ox + 1, 29],
      [ox + 2, 29],
      [ox + 3, 29],
    ]);
    p.dots(iris, [
      [ox + 1, 28],
      [ox + 2, 28],
      [ox + 1, 29],
      [ox + 2, 29],
    ]);
    p.dot(ox + 1, 28, '#ffffff');
    p.line(INK, ox - 1, 27, ox + 4, 27); // kirpik / üst kapak
    if (lid) p.line(INK, ox, 28, ox + 3, 28); // yarı inik kapak
    p.line(brow, ox - 1, 24, ox + 4, 24);
    if (thick) p.line(brow, ox, 25, ox + 3, 25);
  }
  return [
    [25, 28],
    [38, 28],
  ] as [number, number][];
}
function nose(p: Pix, dark: string) {
  p.dots(dark, [
    [33, 31],
    [33, 32],
    [33, 33],
    [31, 34],
  ]);
}

/** Pınar'ın kapak görünümü: kulakta pembe telefon (varsayılan), pembe kafaüstü kulaklık, ekrana bakan telefon. */
export type PinarLook = 'phone' | 'headphones' | 'screen';
export interface PinarOpt {
  /** yüz varyantı (önizleme); verilmezse `PINAR_FACE` */
  face?: PinarFace;
  sip?: boolean;
  level?: number;
  look?: PinarLook;
}

/**
 * Sağ kol kalkık: omuzdan dirseğe (kadraj dışı, sağ alt), oradan bileğe; ceketle aynı ton, yumuşak bölge (iç çizgi
 * yok). (dx, dy): bilek ucunun kayması (dirsek yerinde kalır).
 */
function raisedArm(p: Pix, dx = 0, dy = 0) {
  const arm = p.region(SHIRT_B, { soft: true });
  p.poly(arm, [
    [50, 52],
    [58, 56],
    [64, 60],
    [64, 72],
    [60, 72],
    [58, 62],
  ]); // üst kol (omuz → dirsek)
  p.poly(arm, [
    [50 + dx, 40 + dy],
    [57 + dx, 38 + dy],
    [64, 54],
    [64, 64],
    [57, 61],
  ]); // ön kol (dirsek → bilek)
  p.line(SHIRT_B[1], 51 + dx, 42 + dy, 56, 58); // ön kolun iç gölgesi
  p.poly(p.region(TOP, { flat: true }), [
    [50 + dx, 38 + dy],
    [56 + dx, 36 + dy],
    [57 + dx, 38 + dy],
    [50 + dx, 40 + dy],
  ]); // gömlek manşeti
}
/** Kulak hizasında el: dört parmak dışta (boğumlar sağda), el sırtı, bilek; (dx, dy) kayma. */
function earHand(p: Pix, dx = 0, dy = 0) {
  const hand = p.region(SKIN_W, { flat: true });
  const R = (x: number, y: number, w: number, h: number) => p.rect(hand, x + dx, y + dy, w, h);
  R(50, 23, 4, 3);
  R(50, 26, 5, 3);
  R(50, 29, 5, 3);
  R(50, 32, 4, 2);
  R(51, 32, 6, 5); // el sırtı
  R(51, 36, 5, 2); // bilek
  const L = (x0: number, y: number, x1: number) => p.line('#c27a5c', x0 + dx, y + dy, x1 + dx, y + dy);
  L(51, 26, 53);
  L(51, 29, 54);
  L(51, 32, 53); // parmak araları
  p.dots('#ffd9bd', [
    [51 + dx, 23 + dy],
    [51 + dx, 24 + dy],
  ]); // ışık (sol üst)
  p.dots('#c27a5c', [
    [55 + dx, 33 + dy],
    [55 + dx, 34 + dy],
    [55 + dx, 35 + dy],
  ]); // gölge
}
/**
 * Kulakta pembe telefon, sağ elde (Cenk 2026-12-02): hoparlör kulakta (üst uç kulağın biraz üstünde), alt uç
 * ağız-çene hizasına iner; parmaklar telefonun dışını sarar, başparmak önde, el yanak/çene yanında.
 */
function phoneAtEar(p: Pix) {
  const dx = -2,
    dy = 6;
  raisedArm(p, dx, dy);
  const phone = p.region(PINK);
  p.poly(phone, [
    [46, 22],
    [51, 23],
    [46, 42],
    [41, 41],
  ]); // eğik: üstü kulakta, altı ağza doğru
  p.line('#ffd0e2', 46, 24, 44, 32); // kenar parıltısı (sol üst ışık)
  earHand(p, dx, dy);
  // başparmak telefonun önünde, ucu yukarı (düz pikseller: pembe üstünde temiz okunur)
  const T = (pts: [number, number][]) => pts.map(([x, y]) => [x + dx, y + dy] as [number, number]);
  p.dots(
    '#ffd9bd',
    T([
      [46, 28],
      [46, 29],
    ]),
  )
    .dots(
      '#f0b48e',
      T([
        [47, 28],
        [47, 29],
        [46, 30],
        [47, 30],
        [46, 31],
        [47, 31],
      ]),
    )
    .dots(
      '#c27a5c',
      T([
        [48, 29],
        [48, 30],
        [48, 31],
        [46, 32],
        [47, 32],
      ]),
    );
}
/** Pembe kafaüstü kulaklık: bant topuzun önünden geçer, iki büyük yastık; sağ el yastığa dokunur. */
function headphones(p: Pix) {
  // eller serbest: kulaklık takılıyken ele gerek yok (Cenk 2026-12-02); bant kalın
  const band = p.region(PINK);
  p.shape(band, (x, y) => {
    const d = ((x - 32) / 15.5) ** 2 + ((y - 25) / 17.5) ** 2;
    return d <= 1 && d >= 0.7 && y < 27;
  });
  p.line('#ffd0e2', 22, 11, 27, 9); // bant parıltısı (sol üst)
  for (const cx of [17, 47]) {
    const cup = p.region(PINK);
    p.ellipse(cup, cx, 29, 4, 6);
    const pad = p.region(['#5a2a3e', '#8e3a5a', '#b04a72', '#d26a90'], { flat: true });
    p.rect(pad, cx + (cx < 32 ? 2 : -3), 25, 1, 9); // yastığın yüze bakan kenarı
  }
  p.dots('#ffd0e2', [
    [15, 25],
    [15, 26],
    [45, 25],
    [45, 26],
  ]); // yastık parıltısı
}
/** Telefona bakıyor: göğüs hizasında, ekran ona dönük; ekran ışığı çeneye vurur. */
function phoneScreen(p: Pix) {
  const arm = p.region(SHIRT_B, { soft: true });
  p.poly(arm, [
    [50, 52],
    [58, 56],
    [64, 60],
    [64, 72],
    [56, 72],
  ]); // üst kol
  p.poly(arm, [
    [43, 60],
    [48, 53],
    [64, 57],
    [64, 70],
    [55, 66],
  ]); // ön kol (dirsekten göğse, kalın)
  p.line(SHIRT_B[1], 47, 61, 60, 66); // ön kolun alt gölgesi
  p.poly(p.region(TOP, { flat: true }), [
    [42, 58],
    [47, 52],
    [49, 53],
    [44, 60],
  ]); // manşet
  const phone = p.region(PINK);
  p.poly(phone, [
    [31, 46],
    [46, 44],
    [47, 55],
    [32, 57],
  ]); // arkası bize dönük, hafif eğik
  p.dots(INK, [
    [43, 47],
    [44, 47],
  ]); // arka kamera
  p.line('#8ff4ff', 31, 45, 46, 43).line('#e8fdff', 33, 44, 44, 43); // ekranın üst kenarından taşan ışık
  const hand = p.region(SKIN_W, { flat: true });
  p.rect(hand, 38, 54, 9, 4).rect(hand, 44, 52, 4, 3); // avuç telefonun altını taşır
  p.line('#c27a5c', 40, 56, 45, 56);
  p.dots('#ffd9bd', [
    [38, 54],
    [39, 54],
  ]);
  p.dots('#f0b48e', [
    [46, 44],
    [46, 45],
    [47, 45],
  ]); // başparmak ucu üst kenarda
  // ekran ışığı çeneye ve burnun altına
  p.dots('#d8f4f0', [
    [28, 42],
    [29, 43],
    [30, 44],
    [31, 44],
    [32, 44],
    [33, 44],
    [34, 44],
    [35, 43],
    [36, 42],
  ]);
}

/** FO1 ilk tur yüzü (Cenk beğenmedi: geniş/kare, kalın düz kaş); yalnız karşılaştırma için durur. */
function faceV3(p: Pix, o: PinarOpt, look: PinarLook) {
  // yüz boyalı kapak görseline göre (kart FO1, Cenk 2026-12-03): geniş yüz + yumuşak çene, ortadan ayrık saç,
  // ağır yarı inik üst kapak, düz kısa kalın kaş, küçük burun, küçük düz ağız, iri pembe yanak, büyük topuz
  const neck = p.region(SKIN_P);
  p.rect(neck, 27, 40, 10, 12);
  const ears = p.region(SKIN_P);
  p.ellipse(ears, 19, 29, 3, 4).ellipse(ears, 45, 29, 3, 4);
  const face = p.region(SKIN_P, { flat: true }); // düz ton: gölge elle (boyalı yüz gibi sade)
  p.ellipse(face, 32, 26, 13.5, 15);
  p.poly(face, [
    [18.5, 26],
    [45.5, 26],
    [44.6, 36],
    [39, 44.6],
    [25, 44.6],
    [19.4, 36],
  ]);
  // ortadan ayrık saç: iki perde şakaklara iner, alın ters V açık kalır; büyük topuz + kaçak teller
  const bangs = p.region(HAIR);
  for (const m of [-1, 1]) {
    const X = (x: number) => 32 + m * (x - 32);
    p.poly(bangs, [
      [X(32.5), 8],
      [X(25), 9],
      [X(19), 14],
      [X(17.5), 28],
      [X(20), 28],
      [X(20.6), 20],
      [X(24.5), 14.5],
      [X(32.5), 10.6],
    ]);
  }
  p.ellipse(bangs, 32, 4.6, 7, 5);
  p.line('#4a4580', 25, 10, 19, 17).line('#4a4580', 26, 10, 20, 16).line('#2c2a44', 27, 10, 21, 15); // mor-lacivert saç parıltısı (sol üst)
  p.line('#4a4580', 28, 3, 31, 1).dot(27, 5, '#2c2a44');
  p.dots('#1d1a22', [
    [24, 1],
    [40, 1],
    [41, 0],
  ]);
  if (look !== 'headphones')
    p.dots('#ff5d8f', [
      [28, 9],
      [29, 9],
      [35, 9],
      [36, 9],
    ]);
  // yüz hacmi (elle): sağ yanak ve çene altı gölge, saç dibi gölge, sol şakak ışık
  for (let y = 18; y < 42; y++) p.dot(y < 36 ? 44 : 44 - Math.round((y - 36) * 0.7), y, SKIN_P[1]);
  for (let y = 22; y < 38; y++) p.dot(43, y, SKIN_P[1]);
  p.line(SKIN_P[1], 27, 43, 37, 43).line(SKIN_P[1], 26, 13, 38, 13).line(SKIN_P[1], 30, 12, 34, 12);
  p.line(SKIN_P[3], 21, 24, 21, 31);
  // kaşlar: düz, kısa, kalın; dış uç hafif aşağı
  for (const [x0, x1, tail] of [
    [22, 28, 21],
    [36, 42, 43],
  ] as const) {
    p.line('#1d1a22', x0, 22, x1, 22).line(
      '#1d1a22',
      x0 + (tail < x0 ? 1 : 0),
      21,
      x1 - (tail > x1 ? 1 : 0),
      21,
    );
    p.dot(tail, 23, '#1d1a22');
  }
  // gözler: ağır üst kapak (iki sıra ten gölgesi) + kalın kirpik çizgisi; iri iris kapağın altında yarım
  const lidDown = look === 'screen' && !o.sip; // ekrana bakarken kapak iyice iner
  for (const ox of [22, 36]) {
    p.line(SKIN_P[1], ox + 1, 25, ox + 5, 25);
    p.line(SKIN_P[1], ox, 26, ox + 6, 26);
    p.line(INK, ox, 27, ox + 6, 27);
    p.dots('#f4f1e8', [
      [ox + 1, 28],
      [ox + 5, 28],
      [ox + 1, 29],
      [ox + 5, 29],
    ]);
    p.dots('#4a2816', [
      [ox + 2, 28],
      [ox + 3, 28],
      [ox + 4, 28],
      [ox + 2, 29],
      [ox + 3, 29],
      [ox + 4, 29],
    ]);
    p.dot(ox + 3, 28, '#1c0e08').dot(ox + 4, 28, '#1c0e08');
    p.dot(ox + 2, 28, '#ffffff');
    p.dot(ox + 2, 30, '#6a3c20')
      .dot(ox + 3, 30, '#6a3c20')
      .dot(ox + 4, 30, '#6a3c20'); // irisin altı alt kapağa değer
    p.dot(ox + 1, 30, SKIN_P[1]).dot(ox + 5, 30, SKIN_P[1]);
    if (lidDown) p.line(INK, ox + 1, 28, ox + 5, 28);
  }
  p.dot(21, 27, INK).dot(43, 27, INK); // dışa uzayan kirpik
  const glint: [number, number][] = [
    [24, 28],
    [38, 28],
  ];
  // burun: sağ kenar gölgesi + burun delikleri
  p.dots(SKIN_P[1], [
    [33, 32],
    [33, 33],
    [32, 35],
  ]);
  p.dots(SKIN_P[0], [
    [31, 35],
    [33, 35],
  ]);
  // yanak
  for (const bx of [20, 40]) {
    p.dots('#f2a094', [
      [bx, 33],
      [bx + 1, 33],
      [bx + 2, 33],
      [bx + 3, 33],
      [bx, 34],
      [bx + 1, 34],
      [bx + 2, 34],
      [bx + 3, 34],
    ]);
    p.dot(bx + 1, 33, '#f7b8aa').dot(bx + 2, 34, '#f7b8aa');
  }
  if (o.sip)
    p.dots('#9a4452', [
      [30, 39],
      [31, 39],
    ]); // pipeti çeken dudak
  else {
    // ağız: küçük, düz; üst dudak koyu çizgi, alt dudak pembe
    p.line('#9a4452', 30, 38, 34, 38);
    p.line('#e58a96', 31, 39, 33, 39);
    p.dots(SKIN_P[1], [
      [31, 40],
      [32, 40],
      [33, 40],
    ]);
  }
  return glint;
}

/**
 * Pınar yüz varyantları (FO1 revizyon, Cenk 2026-12-03: "daha güzel yap"). Seçim gelene kadar üçü de durur;
 * oyunda `PINAR_FACE` çizilir (önizleme araçları `globalThis.__pinarFace` ile değiştirir).
 *  - a: yumuşak oval, badem göz (iki sıra), ışık noktası, yukarı kıvrık kirpik, ince kavisli kaş
 *  - b: daha iri ve açık göz (üç sıra), kısa çene, küçük ağız: en "sevimli"
 *  - c: dar yüz, ağır yarı inik kapak, uzun kirpik, dolgun dudak: boyalı kapağa en yakın ifade
 */
export type PinarFace = 'v3' | 'a' | 'b' | 'c';
export const PINAR_FACE: PinarFace = 'a';
function faceV2(p: Pix, v: 'a' | 'b' | 'c', o: PinarOpt, look: PinarLook) {
  const S = SKIN_P,
    rx = v === 'c' ? 11.6 : 12.4,
    chin = v === 'b' ? 43 : 44.4;
  const neck = p.region(S);
  p.rect(neck, 28, 40, 8, 12);
  const ears = p.region(S);
  p.ellipse(ears, 19.5, 29, 2.5, 3.5).ellipse(ears, 44.5, 29, 2.5, 3.5);
  // oval yüz, V'ye yakın yumuşak çene
  const face = p.region(S, { flat: true });
  p.ellipse(face, 32, 25.5, rx, 14);
  p.poly(face, [
    [32 - rx, 25.5],
    [32 + rx, 25.5],
    [32 + rx - 1.2, 34],
    [32 + rx - 3.4, 38.8],
    [37.9, chin - 1.8],
    [34.6, chin],
    [29.4, chin],
    [26.1, chin - 1.8],
    [32 - rx + 3.4, 38.8],
    [32 - rx + 1.2, 34],
  ]);
  // ten: sol üst ışık, sağ yanak ve çene altı yumuşak gölge (3 ton); kenar pikseline dokunma (iç çizgi kalsın)
  const at = (x: number, y: number) => p.reg[y * p.w + x];
  for (let y = 10; y < 46; y++)
    for (let x = 18; x < 46; x++) {
      if (at(x, y) !== face || at(x - 1, y) !== face || at(x + 1, y) !== face || at(x, y + 1) !== face)
        continue;
      const dx = (x + 0.5 - 32) / rx,
        dy = (y + 0.5 - 27) / 17;
      if (dx > 0.72 - dy * 0.3 || dy > 0.9) p.dot(x, y, S[1]);
      else if (((dx + 0.22) / 0.36) ** 2 + ((dy + 0.6) / 0.13) ** 2 < 1) p.dot(x, y, S[3]); // alında sol üst ışık
    }
  p.line(S[3], 31, 29, 31, 32); // burun sırtı ışığı
  // saç: ortadan ayrık, iki perde şakaktan iner, yanak kenarında ince tutam yüzü çerçeveler; topuz
  const bangs = p.region(HAIR);
  for (const m of [-1, 1]) {
    const X = (x: number) => 32 + m * (x - 32);
    p.poly(bangs, [
      [X(32.5), 8],
      [X(25), 9],
      [X(19.5), 13.5],
      [X(17.6), 24],
      [X(17.2), 40],
      [X(19.4), 47],
      [X(21), 38],
      [X(20.8), 27],
      [X(22.6), 19.5],
      [X(26.5), 14.4],
      [X(32.5), 10.8],
    ]);
  }
  p.ellipse(bangs, 32, 4.6, 6.6, 4.8);
  for (let y = 11; y < 22; y++)
    for (let x = 21; x < 44; x++) if (at(x, y) === face && at(x, y - 1) === bangs) p.dot(x, y, S[1]); // saç dibi gölgesi
  p.line('#4a4580', 25, 10, 20, 17).line('#4a4580', 26, 10, 21, 16).line('#2c2a44', 39, 11, 43, 17);
  p.line('#4a4580', 18, 37, 19, 44).line('#4a4580', 28, 3, 31, 1).dot(27, 5, '#2c2a44');
  p.dots('#1d1a22', [
    [25, 0],
    [39, 1],
    [40, 0],
  ]);
  if (look !== 'headphones')
    p.dots('#ff5d8f', [
      [28, 9],
      [29, 9],
      [35, 9],
      [36, 9],
    ]);
  const BROW = '#2a2430',
    SCL = '#efe6dc',
    IR = '#5a3220',
    IR2 = '#8a5630',
    PUP = '#1c0e08',
    lidDown = look === 'screen' && !o.sip;
  const glint: [number, number][] = [];
  // sol göz ox'tan sağa, sağ göz ayna; `q(i)`: gözün iç köşesinden dışa doğru i. sütun
  for (const m of [-1, 1]) {
    const X = (x: number) => (m < 0 ? x : 64 - x);
    if (v === 'a') {
      // ince, hafif kavisli kaş (dış uç bir piksel aşağı)
      p.dot(X(23), 23, BROW);
      for (let x = 24; x <= 28; x++) p.dot(X(x), 22, BROW);
      for (let x = 24; x <= 27; x++) p.dot(X(x), 25, S[1]); // kapak kıvrımı
      for (let x = 23; x <= 28; x++) p.dot(X(x), 27, INK); // üst kirpik çizgisi
      p.dot(X(22), 26, INK); // dışa, yukarı kıvrık kirpik
      p.dot(X(24), 28, SCL).dot(X(28), 28, SCL).dot(X(24), 29, SCL).dot(X(28), 29, SCL);
      p.dot(X(25), 28, IR).dot(X(26), 28, PUP).dot(X(27), 28, IR);
      p.dot(X(25), 29, IR2).dot(X(26), 29, IR).dot(X(27), 29, IR2);
      p.dot(X(23), 28, S[1]);
      for (let x = 25; x <= 27; x++) p.dot(X(x), 30, S[1]);
      p.dot(m < 0 ? 25 : 37, 28, '#ffffff'); // ışık noktası (iki gözde de sol üstte)
      glint.push([m < 0 ? 25 : 37, 28]);
      if (lidDown) for (let x = 24; x <= 28; x++) p.dot(X(x), 28, INK);
    } else if (v === 'b') {
      p.dot(X(23), 22, BROW);
      for (let x = 24; x <= 27; x++) p.dot(X(x), 21, BROW);
      for (let x = 24; x <= 27; x++) p.dot(X(x), 24, S[1]);
      for (let x = 23; x <= 28; x++) p.dot(X(x), 26, INK);
      p.dot(X(22), 25, INK).dot(X(23), 27, INK);
      for (const y of [27, 28]) p.dot(X(24), y, SCL).dot(X(28), y, SCL);
      p.dot(X(25), 27, IR).dot(X(26), 27, PUP).dot(X(27), 27, PUP);
      p.dot(X(25), 28, IR).dot(X(26), 28, PUP).dot(X(27), 28, IR);
      p.dot(X(25), 29, IR2).dot(X(26), 29, IR2).dot(X(27), 29, IR2);
      p.dot(X(24), 29, S[1]).dot(X(28), 29, S[1]);
      for (let x = 25; x <= 27; x++) p.dot(X(x), 30, S[1]);
      p.dot(m < 0 ? 25 : 37, 27, '#ffffff');
      glint.push([m < 0 ? 25 : 37, 27]);
      if (lidDown) for (let x = 24; x <= 28; x++) p.dot(X(x), 27, INK);
    } else {
      for (let x = 24; x <= 28; x++) p.dot(X(x), 22, BROW); // ince, düz, kısa kaş
      p.dot(X(23), 23, BROW);
      for (let x = 24; x <= 28; x++) p.dot(X(x), 25, S[1]).dot(X(x), 26, S[1]); // ağır kapak
      for (let x = 22; x <= 28; x++) p.dot(X(x), 27, INK); // uzun kirpik çizgisi
      p.dot(X(21), 28, INK); // dışa sarkan kirpik ucu
      p.dot(X(24), 28, SCL).dot(X(28), 28, SCL);
      p.dot(X(25), 28, IR).dot(X(26), 28, PUP).dot(X(27), 28, IR);
      p.dot(X(25), 29, IR2).dot(X(26), 29, IR).dot(X(27), 29, IR2);
      p.dot(X(24), 29, S[1]).dot(X(28), 29, S[1]);
      p.dot(m < 0 ? 25 : 37, 28, '#ffffff');
      glint.push([m < 0 ? 25 : 37, 28]);
      if (lidDown) for (let x = 24; x <= 28; x++) p.dot(X(x), 28, INK);
    }
  }
  // burun: küçük, 1–2 px gölge
  const ny = v === 'b' ? 33 : 34;
  p.dot(33, ny - 1, S[1])
    .dot(33, ny, S[1])
    .dot(32, ny + 1, '#c68a62');
  if (v === 'c')
    p.dot(31, ny + 1, '#c68a62')
      .dot(33, ny + 1, '#c68a62')
      .dot(32, ny + 1, S[1]);
  // yanak: hafif
  const by = v === 'b' ? 32 : 33;
  for (const bx of [22, 40]) {
    p.dot(bx, by, '#f4a6a0')
      .dot(bx + 1, by, '#f7b8aa')
      .dot(bx + 2, by, '#f4a6a0');
    if (v !== 'c')
      p.dot(bx, by + 1, '#f4a6a0')
        .dot(bx + 1, by + 1, '#f4a6a0')
        .dot(bx + 2, by + 1, '#f7b8aa');
  }
  // dudak: üst koyu gül, alt açık pembe + parıltı
  const my = v === 'b' ? 37 : 38;
  if (o.sip)
    p.dots('#9a4452', [
      [30, 39],
      [31, 39],
    ]);
  else {
    const x0 = v === 'c' ? 30 : 31,
      x1 = v === 'c' ? 34 : 33;
    p.line('#b8506a', x0, my, x1, my);
    p.line('#ee8aa2', 31, my + 1, 33, my + 1).dot(32, my + 1, '#f9b4c2');
    if (v === 'b') p.dot(30, my - 1, S[1]).dot(34, my - 1, S[1]); // hafif gülümseme köşesi
    p.line(S[1], 31, my + 2, 33, my + 2);
  }
  return glint;
}
/**
 * Pınar. `sip`: latte ağzında (açılış ekranı animasyonu, tools/make-icons.mjs), `level`: bardaktaki kahve (0–1),
 * `look`: görünüm (varsayılan kafaüstü pembe kulaklık, Cenk 2026-12-02; 'phone' / 'screen' alternatif).
 */
function pinar(o: PinarOpt = {}) {
  const look = o.look ?? 'headphones';
  const p = new Pix(HERO_W, HERO_H);
  // uzun siyah saç arkada (omuzlara)
  const back = p.region(HAIR);
  p.ellipse(back, 32, 25, 16, 18);
  p.rect(back, 16, 26, 6, 22);
  p.rect(back, 42, 26, 6, 32); // sağ da omzun arkasına iner, gövdenin altında kaybolur (Cenk: "vücudun arkasına gitmeli")
  // oversize açık mavi çizgili gömlek, önü açık; altında beyaz tişört (uygulama ikonuyla aynı kıyafet, T27)
  const shirt = torso(p, SHIRT_B);
  p.stripes(shirt, SHIRT_B, 3, 1);
  const tee = p.region(TOP);
  p.poly(tee, [
    [26, 49],
    [38, 49],
    [37, 72],
    [27, 72],
  ]);
  shirtCollar(p);
  p.dot(39, 68, '#ffffff'); // gömlek düğmesi
  // mini çapraz çanta kayışı: sağ omuzdan sol kalçaya
  p.line('#7a5636', 44, 50, 14, 70).line('#7a5636', 45, 51, 15, 71);
  const fv = o.face ?? (globalThis as { __pinarFace?: PinarFace }).__pinarFace ?? PINAR_FACE;
  const glint = fv === 'v3' ? faceV3(p, o, look) : faceV2(p, fv, o, look);
  if (look !== 'headphones')
    p.dots('#ffffff', [
      [17, 31],
      [17, 32],
    ]); // kulakta kulaklık
  if (look === 'headphones') headphones(p);
  else if (look === 'screen') phoneScreen(p);
  else phoneAtEar(p);
  // ice latte (sol el, önde): şeffaf plastik bardak, kapak, yeşil pipet, espresso / buz / süt.
  // İçerken bardak ağız hizasına kalkar (dx, dy), pipet dudağa uzanır; kahve seviyesi üstten azalır.
  const dx = o.sip ? 6 : 0,
    dy = o.sip ? -10 : 0,
    lv = Math.max(0, Math.min(1, o.level ?? 1));
  const straw = p.region(['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'], { flat: true });
  if (o.sip) {
    p.poly(straw, [
      [18, 41],
      [19, 39],
      [29, 38],
      [29, 40],
    ]);
  } else {
    p.poly(straw, [
      [12, 50],
      [14, 50],
      [10, 39],
      [8, 39],
    ]);
    p.rect(straw, 5, 38, 4, 2);
  }
  const cup = p.region(PLASTIC);
  p.poly(cup, [
    [7 + dx, 52 + dy],
    [21 + dx, 52 + dy],
    [20 + dx, 71 + dy],
    [8 + dx, 71 + dy],
  ]);
  const lid = p.region(['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff']);
  p.ellipse(lid, 14 + dx, 51 + dy, 8, 2.5);
  const empty = 54 + Math.round((1 - lv) * 16); // bu satırın üstü boş (içildi)
  for (let y = 54; y < 70; y++)
    for (let x = 9; x < 19; x++) {
      if (y < empty) continue;
      const c = y < 58 ? '#7e4a2a' : y < 62 ? '#b8835a' : '#f1e6d0';
      p.dot(x + dx, y + dy, c);
    }
  const ice: [number, number][] = [
    [11, 59],
    [12, 59],
    [11, 60],
    [12, 60],
    [16, 61],
    [17, 61],
    [16, 62],
    [17, 62],
    [13, 64],
    [14, 64],
  ];
  p.dots(
    '#e6f6ff',
    ice.filter(([, y]) => y >= empty).map(([x, y]) => [x + dx, y + dy]),
  ); // buz
  p.dots(
    '#ffffff',
    [
      [8, 54],
      [8, 55],
      [8, 56],
      [8, 57],
    ].map(([x, y]) => [x + dx, y + dy] as [number, number]),
  ); // plastik parıltısı (sol üst)
  const lhand = p.region(SKIN_P);
  p.ellipse(lhand, 21 + dx, 62 + dy, 3.5, 4);
  p.dots(NAIL, [
    [18 + dx, 61 + dy],
    [18 + dx, 63 + dy],
  ]); // pembe oje: bardağı saran parmak uçları
  return { pix: p, glint };
}

function serkan() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, NAVY);
  const tee = p.region(TOP);
  p.poly(tee, [
    [25, 49],
    [39, 49],
    [37, 72],
    [27, 72],
  ]);
  p.line('#0f1830', 25, 50, 28, 72).line('#0f1830', 39, 50, 36, 72); // açık ceket yakası
  head(p, SKIN);
  // jöleli kabarık saç (öne kalkık)
  const hair = p.region(GEL);
  p.poly(hair, [
    [18, 26],
    [18, 15],
    [23, 8],
    [29, 4],
    [38, 2],
    [45, 5],
    [47, 12],
    [46, 24],
    [43, 16],
    [36, 13],
    [27, 15],
    [21, 21],
  ]);
  // ince metal çerçeveli gözlük (Cenk 2026-11-30: "ince gözlük"): 1 px çerçeve, dolgusuz cam, köşede parlama
  const W = '#5d5b6b';
  for (const x0 of [21, 34]) {
    p.line(W, x0 + 1, 25, x0 + 8, 25)
      .line(W, x0 + 1, 31, x0 + 8, 31)
      .line(W, x0, 26, x0, 30)
      .line(W, x0 + 9, 26, x0 + 9, 30);
  }
  p.line(W, 31, 27, 33, 27);
  p.line(W, 21, 27, 18, 28).line(W, 43, 27, 46, 28);
  p.dots(INK, [
    [26, 28],
    [26, 29],
    [39, 28],
    [39, 29],
  ]);
  p.dots('#d6ecff', [
    [23, 26],
    [24, 27],
    [36, 26],
    [37, 27],
  ]);
  p.line('#1a1612', 22, 23, 29, 23).line('#1a1612', 35, 23, 42, 22); // kaş (biri kalkık)
  nose(p, '#a8604a');
  // hafif sakal: çene hattını izleyen seyrek kirli sakal (dama, tenin koyu tonları), ince bıyık gölgesi
  for (let y = 34; y <= 44; y++)
    for (let x = 20; x <= 44; x++) {
      const inFace =
        ((x - 32) / 13) ** 2 + ((y - 26) / 15) ** 2 <= 1 &&
        (y < 38 || Math.abs(x - 32) <= 11 - (y - 38) * 0.9);
      const zone = y >= 41 || Math.abs(x - 32) >= 8;
      if (inFace && zone && (x + y) % 2 === 0) p.dot(x, y, (x * 7 + y * 3) % 5 < 2 ? '#7a5444' : '#9a6c58');
    }
  for (let x = 29; x <= 35; x += 2) p.dot(x, 36, '#9a6c58');
  p.line('#7a3b32', 29, 38, 34, 38).dot(35, 37, '#7a3b32').dot(36, 36, '#7a3b32');
  // kartvizit havada (sağ el) + akıllı saat
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 53, 4, 4.5);
  const card = p.region(CARD);
  p.rect(card, 45, 41, 12, 7);
  p.line('#5a5a64', 47, 43, 53, 43).line('#9a9aa4', 47, 45, 51, 45);
  p.dots('#5be0a3', [
    [49, 57],
    [50, 57],
    [51, 57],
  ]);
  return {
    pix: p,
    glint: [
      [26, 28],
      [39, 28],
    ] as [number, number][],
  };
}

function mahmut() {
  const p = new Pix(HERO_W, HERO_H);
  // uzun kollu kum rengi gömlek (ceket/yelek yok), kilolu: geniş omuz + göbek
  const sh = p.region(SAND);
  p.poly(sh, [
    [2, 72],
    [3, 60],
    [12, 51],
    [26, 48],
    [38, 48],
    [52, 51],
    [61, 60],
    [62, 72],
  ]);
  p.ellipse(sh, 34, 70, 22, 10); // göbek
  const collar = p.region(['#b2a383', '#e8ddc2', '#f4ecd8', '#ffffff']);
  p.poly(collar, [
    [25, 48],
    [31, 48],
    [29, 54],
  ]);
  p.poly(collar, [
    [33, 48],
    [39, 48],
    [35, 54],
  ]);
  p.dots('#8a7c60', [
    [32, 57],
    [33, 61],
    [33, 65],
    [34, 69],
  ]); // gerili düğmeler
  p.rect(p.region(['#8a7c60', '#b2a383', '#c4b693', '#d6c8a6'], { flat: true }), 40, 55, 7, 6); // cep
  p.dots('#3a6fb0', [
    [42, 53],
    [42, 54],
    [42, 55],
  ]); // kalem
  head(p, SKIN);
  // saç çizgisi önde: alçak, düz kesim, geriye taranmış
  const hair = p.region(HAIR);
  p.poly(hair, [
    [19, 24],
    [19, 13],
    [25, 8],
    [32, 7],
    [39, 8],
    [45, 13],
    [45, 24],
    [43, 18],
    [32, 17],
    [21, 18],
  ]);
  const glint = eyes(p, '#2a1d14', '#1d1a22', true, true);
  nose(p, '#a8604a');
  // kirli sakal (bıyık yok): yanak altı + çene, seyrek
  for (let y = 33; y <= 46; y++)
    for (let x = 18; x <= 46; x++) {
      const inFace = ((x - 32) / 13.5) ** 2 + ((y - 30) / 16) ** 2 <= 1;
      const zone = y >= 40 || Math.abs(x - 32) >= 7;
      if (inFace && zone && (x + y) % 2 === 0) p.dot(x, y, (x * 7 + y * 3) % 5 < 2 ? '#a2705a' : '#b8846a');
    }
  p.line('#7a3b32', 29, 39, 35, 39); // ağız
  // koltuk altında katlı gazete (sol)
  const paper = p.region(PAPER);
  p.poly(paper, [
    [1, 56],
    [15, 52],
    [18, 70],
    [4, 72],
  ]);
  p.line('#7c7a80', 5, 57, 13, 55).line('#7c7a80', 6, 60, 14, 58).line('#7c7a80', 6, 63, 15, 61);
  p.line('#7c7a80', 7, 66, 12, 65);
  // elde tespih (sağ)
  const hand = p.region(SKIN);
  p.ellipse(hand, 54, 60, 4, 4.5);
  p.dots('#e08a1e', [
    [51, 64],
    [50, 66],
    [50, 68],
    [51, 70],
    [53, 71],
    [55, 70],
    [56, 68],
    [56, 66],
  ]);
  p.dots('#ffbf5a', [
    [51, 64],
    [50, 68],
    [53, 71],
  ]);
  return { pix: p, glint };
}

function ibo() {
  const p = new Pix(HERO_W, HERO_H);
  // açık kahve ceket (önü açık) + açık mavi gömlek, yaka, düğmeler
  torso(p, LBROWN);
  const shirt = p.region(LBLUE);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [36, 72],
    [28, 72],
  ]);
  const collar = p.region(['#8fb0d4', '#dbe8f6', '#eef4fb', '#ffffff']);
  p.poly(collar, [
    [25, 49],
    [31, 49],
    [29, 55],
  ]);
  p.poly(collar, [
    [33, 49],
    [39, 49],
    [35, 55],
  ]);
  p.dots('#6f93bf', [
    [32, 58],
    [32, 62],
    [32, 66],
    [32, 70],
  ]);
  p.line('#7a5a3c', 26, 50, 28, 72).line('#7a5a3c', 38, 50, 36, 72); // revers
  head(p, SKIN_PALE);
  // kısa saç, şakaklarda hafif kır (~40)
  const hair = p.region(IHAIR);
  p.poly(hair, [
    [19, 22],
    [19, 14],
    [24, 9],
    [32, 8],
    [40, 9],
    [45, 14],
    [45, 22],
    [43, 16],
    [32, 14],
    [21, 16],
  ]);
  p.dots('#9a948f', [
    [19, 19],
    [20, 20],
    [19, 21],
    [45, 19],
    [44, 20],
    [45, 21],
  ]);
  const glint = eyes(p, '#2a241f', '#2a241f');
  nose(p, '#9c6b58');
  p.line('#8a5048', 30, 39, 34, 39); // traşlı, düz ağız
  // koltuk altında laptop (sol), yeşil ışık
  const lap = p.region(LAP);
  p.poly(lap, [
    [2, 60],
    [22, 57],
    [23, 63],
    [3, 66],
  ]);
  p.dots('#5be0a3', [
    [18, 60],
    [19, 60],
  ]);
  const hand = p.region(SKIN_PALE);
  p.ellipse(hand, 21, 66, 3.5, 3.5);
  return { pix: p, glint };
}

// --- açılan karakterler (2026-12-01): saha sprite'ı (tools/persona-looks.mjs) ve kart büstüyle (ui/rosterArt.ts)
//     aynı renk ve aksesuarlar ---
const BLONDE: Ramp = ['#8a6418', '#c49a34', '#e3bf55', '#fbe08a'];
const MAUVE: Ramp = ['#4f3a64', '#6b5684', '#8f78a6', '#ab96c0'];
const TURTLE: Ramp = ['#1c1624', '#2a2234', '#3a2f48', '#4d4060'];
const PHONES: Ramp = ['#0b0910', '#1d1a22', '#3a3646', '#5d5b6b'];
const MUG: Ramp = ['#8f8a7c', '#b9b3a3', '#e9e4d6', '#ffffff'];
const WSUIT: Ramp = ['#8a96a6', '#b4c0ce', '#dfe6ee', '#f6f8fb'];
const BORDO: Ramp = ['#2e0a12', '#5a1622', '#7a2433', '#9a3a4a'];
const HBROWN: Ramp = ['#2e1e14', '#4a3222', '#6a4a32', '#8a6a4a'];
const PHONE: Ramp = ['#0b0d12', '#15181f', '#23262e', '#3a3f4a'];
const HOOD: Ramp = ['#1b2a24', '#2c4439', '#40604f', '#5d8270'];
const KUMRAL: Ramp = ['#3b2616', '#6e4a2c', '#9a6c43', '#c29464'];
const RADAR: Ramp = ['#0c1a13', '#1f3a2c', '#2a4a38', '#3a5e48'];
const MSUIT: Ramp = ['#08080c', '#101016', '#1b1b22', '#2e2e3a'];
const SHADES: Ramp = ['#050407', '#0b0910', '#1d1a22', '#3a3646'];
const BUZZ: Ramp = ['#1a1618', '#2c2629', '#3e363a', '#57494f'];
const LINEN: Ramp = ['#7a7058', '#b5aa8c', '#ddd3b6', '#f5eedb'];
const WHITE: Ramp = ['#9aa0ab', '#c8ccd4', '#eceef2', '#ffffff'];
const ROSE: Ramp = ['#5a2236', '#94405c', '#c86a86', '#ec9cb3'];
const RED: Ramp = ['#4a0f1a', '#8e1f33', '#d63a52', '#ff7d8e'];
const SHIRT_W: Ramp = ['#9aa0ab', '#d8dce4', '#f4f6f9', '#ffffff'];

/** önü açık ceket/hırka: ortada iç giysi, iki yanda revers çizgisi */
function inner(p: Pix, ramp: Ramp, x0 = 26, x1 = 38, bottom = 72) {
  const r = p.region(ramp);
  p.poly(r, [
    [x0, 49],
    [x1, 49],
    [x1 - 2, bottom],
    [x0 + 2, bottom],
  ]);
  return r;
}

/** Neyse Hale: uzun düz sarı saç, büyük siyah kulaklık (dünya sessizde), mor hırka + siyah balıkçı yaka, yorgun
 *  bakış, elde soğumuş kahve kupası. */
function hale() {
  const p = new Pix(HERO_W, HERO_H);
  // uzun saç arkada, omuzların altına iner
  const back = p.region(BLONDE);
  p.ellipse(back, 32, 25, 16, 18);
  p.rect(back, 16, 26, 32, 28);
  torso(p, MAUVE);
  inner(p, TURTLE);
  p.line('#4f3a64', 26, 50, 29, 72).line('#4f3a64', 38, 50, 35, 72); // hırka önü
  head(p, SKIN_PALE);
  const roll = p.region(TURTLE); // balıkçı yaka
  p.ellipse(roll, 32, 48, 7, 3);
  p.line('#1c1624', 27, 48, 37, 48);
  // saç önde: omuzlara dökülen iki tutam + ortadan ayrık düz kâkül
  const hair = p.region(BLONDE);
  p.poly(hair, [
    [17, 34],
    [18, 15],
    [24, 9],
    [32, 8],
    [40, 9],
    [46, 15],
    [47, 34],
    [44, 22],
    [41, 16],
    [33, 14],
    [32, 12],
    [31, 14],
    [23, 16],
    [20, 22],
  ]);
  p.poly(hair, [
    [16, 32],
    [21, 32],
    [22, 46],
    [20, 58],
    [14, 58],
    [15, 44],
  ]);
  p.poly(hair, [
    [43, 32],
    [48, 32],
    [49, 44],
    [50, 58],
    [44, 58],
    [42, 46],
  ]);
  p.line('#c49a34', 18, 40, 19, 54).line('#c49a34', 46, 40, 47, 54); // tutam çizgisi
  // kulaklık: başın üstünden bant, kulakta büyük yastık, morda "sessiz" ışığı
  const ph = p.region(PHONES);
  for (let a = Math.PI * 1.08; a <= Math.PI * 1.92; a += 0.02) {
    const x = 32 + Math.cos(a) * 17,
      y = 26 + Math.sin(a) * 19;
    p.rect(ph, x - 1, y - 1, 2, 2);
  }
  p.rect(ph, 13, 24, 6, 12).rect(ph, 45, 24, 6, 12);
  p.dots('#b48cff', [
    [15, 29],
    [15, 30],
  ]);
  const glint = eyes(p, '#2fa8a0', '#c49a34', true);
  p.dots('#b89482', [
    [24, 31],
    [25, 31],
    [26, 31],
    [38, 31],
    [39, 31],
    [40, 31],
  ]); // göz altı
  nose(p, '#9c6b58');
  p.line('#9c6b58', 30, 39, 34, 39); // "neyse"
  // soğumuş kahve kupası (sol el, önde)
  const mug = p.region(MUG);
  p.rect(mug, 6, 54, 14, 15);
  p.ellipse(mug, 5, 61, 3.5, 4.5);
  p.dots(INK, [
    [5, 60],
    [5, 61],
    [5, 62],
  ]); // kulp deliği
  p.line('#5a3a26', 7, 55, 18, 55).line('#3a2418', 8, 56, 17, 56); // kahve, çoktan soğumuş
  p.dots('#ffffff', [
    [7, 58],
    [7, 59],
    [7, 60],
  ]);
  const hand = p.region(SKIN_PALE);
  p.ellipse(hand, 20, 63, 3.5, 4);
  return { pix: p, glint };
}

/** Kurumsal Hüseyin: kahve dalgalı saç, açık renk (beyaz) takım + açık mavi gömlek + bordo kravat, yaka kartı,
 *  çene hattında kirli sakal, ağızda ısıtılmış tütün çubuğu (marka yok), elde grup mesajlı telefon. */
function huseyin() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, WSUIT);
  const shirt = p.region(LBLUE);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [32, 64],
  ]);
  const tie = p.region(BORDO);
  p.poly(tie, [
    [30, 49],
    [34, 49],
    [33, 53],
    [35, 70],
    [32, 72],
    [29, 70],
    [31, 53],
  ]);
  p.line('#8a96a6', 26, 50, 31, 66).line('#8a96a6', 38, 50, 33, 66); // revers
  p.dots('#8a96a6', [
    [32, 68],
    [32, 71],
  ]); // ceket düğmesi
  head(p, SKIN);
  // dalgalı kahve saç: alna düşen kâkül, kulakların üstü
  const hair = p.region(HBROWN);
  p.poly(hair, [
    [18, 27],
    [17, 16],
    [21, 10],
    [27, 6],
    [35, 5],
    [42, 8],
    [47, 15],
    [46, 27],
    [44, 20],
    [40, 17],
    [36, 19],
    [32, 16],
    [28, 19],
    [24, 17],
    [21, 21],
  ]);
  p.dots('#8a6a4a', [
    [24, 10],
    [25, 10],
    [31, 8],
    [32, 8],
    [38, 9],
    [39, 10],
    [22, 14],
    [43, 13],
  ]); // dalga parıltısı
  p.dots('#a89a8a', [
    [18, 22],
    [18, 24],
    [46, 22],
    [46, 24],
  ]); // şakakta hafif kır
  const glint = eyes(p, '#3a2a1c', '#4a3222');
  nose(p, '#a8604a');
  // kirli sakal: çene hattı
  for (let y = 36; y <= 44; y++)
    for (let x = 20; x <= 44; x++) {
      const inFace =
        ((x - 32) / 13) ** 2 + ((y - 26) / 15) ** 2 <= 1 &&
        (y < 38 || Math.abs(x - 32) <= 11 - (y - 38) * 0.9);
      const zone = y >= 42 || Math.abs(x - 32) >= 9;
      if (inFace && zone && (x + y) % 2 === 0) p.dot(x, y, (x * 5 + y) % 4 < 2 ? '#7a5444' : '#9a6c58');
    }
  // kendinden emin yarım gülüş + dudakta ısıtılmış tütün çubuğu, buhar
  p.line('#7a3b32', 28, 39, 31, 39).dot(27, 38, '#7a3b32');
  p.line('#e9eef7', 32, 39, 38, 38).dot(39, 38, '#9aa6b8');
  p.dots('#d4d6dc', [
    [41, 36],
    [42, 34],
    [41, 32],
  ]);
  // yaka kartı (birleşmelerden kalma dört logo), altın kordon
  p.line('#c9a227', 27, 50, 18, 59).line('#c9a227', 37, 50, 22, 59);
  const card = p.region(SHIRT_W, { flat: true });
  p.rect(card, 14, 59, 10, 9);
  p.dots('#d63a52', [
    [16, 61],
    [17, 61],
  ])
    .dots('#3a6fb0', [
      [20, 61],
      [21, 61],
    ])
    .dots('#1f7a45', [
      [16, 64],
      [17, 64],
    ])
    .dots('#e6b422', [
      [20, 64],
      [21, 64],
    ]);
  // telefon sağ elde: gruba yazıyor (yeşil / gri balonlar)
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 56, 4, 4.5);
  const phone = p.region(PHONE, { flat: true });
  p.rect(phone, 47, 39, 10, 16);
  p.rect(p.region(['#c9d3dc', '#dfe7ee', '#eef3f7', '#ffffff'], { flat: true }), 48, 41, 8, 12);
  p.line('#4fc46e', 51, 42, 55, 42)
    .line('#4fc46e', 52, 43, 55, 43)
    .line('#a3a5ad', 49, 45, 53, 45)
    .line('#4fc46e', 50, 48, 55, 48)
    .line('#4fc46e', 51, 49, 55, 49)
    .line('#a3a5ad', 49, 51, 52, 51);
  return { pix: p, glint };
}

/** Lodos Erhan: koyu yeşil kapüşonlu (kapüşon ensede), rüzgârda savrulan kumral saç, elde yeşil ekranlı radar
 *  tablet; havayı koklar, sağdan lodos eser. */
function erhan() {
  const p = new Pix(HERO_W, HERO_H);
  const hood = p.region(HOOD);
  p.ellipse(hood, 32, 30, 18, 19);
  torso(p, HOOD);
  const pocket = p.region(HOOD);
  p.poly(pocket, [
    [20, 72],
    [23, 64],
    [41, 64],
    [44, 72],
  ]);
  head(p, SKIN_PALE);
  // kapüşon ağzı boynun iki yanında
  const rim = p.region(HOOD);
  p.poly(rim, [
    [17, 40],
    [24, 46],
    [27, 52],
    [20, 52],
    [15, 46],
  ]);
  p.poly(rim, [
    [47, 40],
    [40, 46],
    [37, 52],
    [44, 52],
    [49, 46],
  ]);
  p.line('#e8e6df', 28, 50, 27, 60).line('#e8e6df', 36, 50, 37, 60); // ipler
  p.dots('#c8ccd4', [
    [27, 61],
    [37, 61],
  ]);
  // kumral dağınık saç: sağdan esen rüzgârla sola savrulmuş
  const hair = p.region(KUMRAL);
  p.poly(hair, [
    [19, 25],
    [16, 19],
    [10, 17],
    [15, 14],
    [11, 10],
    [18, 9],
    [22, 5],
    [30, 3],
    [38, 4],
    [44, 7],
    [47, 13],
    [46, 23],
    [43, 17],
    [37, 15],
    [33, 17],
    [28, 15],
    [23, 18],
    [21, 22],
  ]);
  p.dots('#c29464', [
    [24, 7],
    [25, 7],
    [26, 6],
    [33, 5],
    [34, 5],
    [16, 15],
  ]);
  // rüzgâr çizgileri (lodos): sağdan gelir
  p.line('#bfe9ff', 53, 10, 61, 9).line('#bfe9ff', 55, 15, 63, 15).line('#bfe9ff', 52, 20, 59, 21);
  const glint = eyes(p, '#3b2a1c', '#6e4a2c');
  nose(p, '#9c6b58');
  p.line('#8a5048', 30, 39, 33, 39).dot(34, 38, '#8a5048'); // yarım gülüş: "hava dönecek"
  // radar tablet (sağ el): koyu yeşil gövde, halka ekran, tarama çizgisi, boss sinyali
  const tab = p.region(RADAR, { flat: true });
  p.rect(tab, 43, 44, 16, 14);
  p.rect(p.region(['#0c1a13', '#10261b', '#163222', '#1f3a2c'], { flat: true }), 45, 46, 12, 10);
  const G = '#5be0a3';
  p.dots(G, [
    [49, 46],
    [50, 46],
    [51, 46],
    [52, 46],
    [47, 47],
    [48, 47],
    [53, 47],
    [54, 47],
    [46, 48],
    [55, 48],
    [46, 49],
    [55, 49],
    [46, 50],
    [55, 50],
    [46, 51],
    [55, 51],
    [46, 52],
    [55, 52],
    [47, 53],
    [54, 53],
    [48, 54],
    [49, 54],
    [52, 54],
    [53, 54],
  ]);
  p.line('#9af0bd', 51, 50, 54, 47);
  p.dots('#ff5d6e', [
    [48, 52],
    [49, 52],
  ]);
  const hand = p.region(SKIN_PALE);
  p.ellipse(hand, 50, 60, 4, 3.5);
  return { pix: p, glint };
}

/** Ajan Mehmet (iç denetim): siyah takım, beyaz gömlek, ince siyah kravat, içeride bile köşeli güneş gözlüğü,
 *  kazınmış saç, kıvrık kablolu kulaklık; parmak kulakta ("merkez, duyuyor musunuz"). */
function mehmet() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, MSUIT);
  const shirt = p.region(SHIRT_W);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [32, 63],
  ]);
  const tie = p.region(SHADES, { flat: true });
  p.poly(tie, [
    [31, 49],
    [33, 49],
    [33, 53],
    [34, 69],
    [32, 72],
    [30, 69],
    [31, 53],
  ]);
  p.line('#2e2e3a', 26, 50, 31, 64).line('#2e2e3a', 38, 50, 33, 64); // revers
  head(p, SKIN);
  // 3 numara: kafatasını saran ince koyu katman, tenden seçilen nokta doku
  const hair = p.region(BUZZ);
  p.poly(hair, [
    [19, 22],
    [19, 15],
    [23, 10],
    [32, 9],
    [41, 10],
    [45, 15],
    [45, 22],
    [43, 17],
    [32, 15],
    [21, 17],
  ]);
  for (let y = 11; y <= 19; y++)
    for (let x = 20; x <= 44; x++) if ((x * 3 + y * 5) % 7 === 0) p.dot(x, y, '#6b5a60');
  // köşeli güneş gözlüğü (hacimli cam, sol üstte parlama), kollar kulağa
  const sh = p.region(SHADES);
  p.poly(sh, [
    [20, 26],
    [31, 26],
    [31, 30],
    [29, 32],
    [22, 32],
    [20, 29],
  ]);
  p.poly(sh, [
    [33, 26],
    [44, 26],
    [44, 29],
    [42, 32],
    [35, 32],
    [33, 30],
  ]);
  p.line(INK, 31, 26, 33, 26).line(INK, 19, 26, 18, 27).line(INK, 45, 26, 46, 27);
  p.dots('#5d6a82', [
    [22, 27],
    [23, 27],
    [22, 28],
    [35, 27],
    [36, 27],
    [35, 28],
  ]);
  p.line('#1a1618', 21, 24, 30, 24).line('#1a1618', 34, 24, 43, 24); // düz, kalın kaş
  nose(p, '#a8604a');
  p.line('#7a3b32', 29, 39, 35, 39); // ifadesiz
  p.line('#c27a5c', 27, 43, 37, 43); // keskin çene
  // kulaklık + kıvrık kablo yakaya iner
  p.dots('#c6ccd6', [
    [45, 30],
    [46, 31],
  ]);
  for (let y = 33; y <= 47; y++) p.dot(y % 2 ? 46 : 47, y, '#8a8f9a');
  p.line('#8a8f9a', 46, 48, 41, 51);
  // sağ el kulakta: kol yukarı kalkık
  const sleeve = p.region(MSUIT);
  p.poly(sleeve, [
    [48, 62],
    [60, 62],
    [57, 44],
    [50, 42],
  ]);
  const cuff = p.region(SHIRT_W, { flat: true });
  p.rect(cuff, 50, 40, 7, 3);
  const hand = p.region(SKIN);
  p.ellipse(hand, 53, 36, 4, 4.5);
  p.line('#f2c09a', 49, 33, 47, 31); // işaret parmağı kulaklıkta
  return {
    pix: p,
    glint: [
      [22, 27],
      [35, 27],
    ] as [number, number][],
  };
}

/** Sensei Timur: krem keten kruvaze ceket + kuşak, beyaz saç tepede topuz, göğse inen beyaz sakal, yarı kapalı
 *  sakin gözler; avuç açık, altın kıvılcım (dururken güçlenir). Yaşlı değil: dolgun saç çizgisi, pürüzsüz yüz. */
function timur() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, LINEN);
  p.line('#b5aa8c', 22, 50, 40, 66).line('#b5aa8c', 42, 51, 40, 66); // kruvaze kat
  p.dots('#7a7058', [
    [36, 60],
    [42, 58],
    [36, 66],
  ]); // düğmeler
  const belt = p.region(['#4a4230', '#5e5440', '#7a7058', '#948a70'], { flat: true });
  p.rect(belt, 5, 68, 55, 3);
  head(p, SKIN);
  // beyaz saç geriye taranmış, tepede topuz
  const hair = p.region(WHITE);
  p.ellipse(hair, 32, 5, 5, 4);
  p.poly(hair, [
    [19, 25],
    [19, 14],
    [24, 9],
    [32, 8],
    [40, 9],
    [45, 14],
    [45, 25],
    [43, 17],
    [32, 15],
    [21, 17],
  ]);
  p.line('#7a7058', 29, 9, 35, 9); // topuz bağı
  p.line('#c8ccd4', 24, 11, 31, 10).line('#c8ccd4', 34, 10, 40, 11); // tarak izi
  // sakin, yarı kapalı gözler (dinginlik), açık gri kaş
  const glint = eyes(p, '#2a1d14', '#c8ccd4', true);
  nose(p, '#a8604a');
  // bakımlı, sivri uzun beyaz sakal: çene hattından göğse (bıyıkla birleşik)
  const beard = p.region(WHITE);
  p.poly(beard, [
    [22, 36],
    [27, 36],
    [32, 35],
    [37, 36],
    [42, 36],
    [41, 42],
    [37, 49],
    [34, 57],
    [32, 61],
    [30, 57],
    [27, 49],
    [23, 42],
  ]);
  p.line('#9aa0ab', 30, 39, 34, 39); // ağız, sakalın içinde
  p.line('#c8ccd4', 29, 45, 31, 54).line('#c8ccd4', 35, 45, 33, 54); // sakal teli
  // açık avuç (sağ), altın kıvılcım
  const sleeve = p.region(LINEN);
  p.poly(sleeve, [
    [46, 66],
    [58, 66],
    [56, 52],
    [48, 52],
  ]);
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 47, 5, 6);
  p.rect(hand, 48, 39, 8, 4);
  p.line('#a8604a', 50, 39, 50, 43).line('#a8604a', 52, 39, 52, 43).line('#a8604a', 54, 39, 54, 43); // parmaklar
  p.line('#c27a5c', 50, 50, 54, 50); // avuç çizgisi
  p.dots('#e6b422', [
    [59, 40],
    [60, 46],
    [59, 52],
    [57, 37],
  ]);
  p.dots('#ffe27a', [
    [60, 40],
    [61, 46],
  ]);
  return { pix: p, glint };
}

/** Don Juan Nuri: tam kel (30 yaşında), tepede parıltı, uçları kıvrık ince bıyık, göz kırpma; pembe gömlek
 *  düğmeleri açık, boyunda altın zincir; elde kırmızı gül. */
function nuri() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, ROSE);
  const v = p.region(SKIN);
  p.poly(v, [
    [26, 49],
    [38, 49],
    [32, 63],
  ]);
  const collar = p.region(['#94405c', '#c86a86', '#ec9cb3', '#ffd0dd']);
  p.poly(collar, [
    [22, 49],
    [27, 48],
    [30, 57],
    [25, 55],
  ]);
  p.poly(collar, [
    [42, 49],
    [37, 48],
    [34, 57],
    [39, 55],
  ]);
  p.line('#94405c', 32, 64, 32, 72);
  p.dots('#ffd0dd', [
    [33, 67],
    [33, 71],
  ]); // düğmeler (açılmamış olanlar)
  const face = head(p, SKIN);
  p.ellipse(face, 32, 23, 13.5, 14.5); // kel: kafatası saçla örtülmez, tam yuvarlak
  p.dots('#ffe2c8', [
    [25, 13],
    [26, 12],
    [27, 12],
    [28, 11],
    [24, 15],
  ]); // kel parıltısı
  // zincir: boynun altında sarkan altın, ortada madalyon
  p.dots('#e6b422', [
    [27, 50],
    [28, 52],
    [29, 53],
    [30, 54],
    [31, 55],
    [33, 55],
    [34, 54],
    [35, 53],
    [36, 52],
    [37, 50],
  ]);
  p.dots('#ffe27a', [
    [32, 56],
    [32, 57],
  ]);
  // sol göz açık, sağ göz kırpık; sağ kaş kalkık
  const W = '#f4f1e8';
  p.dots(W, [
    [24, 28],
    [25, 28],
    [26, 28],
    [27, 28],
    [24, 29],
    [25, 29],
    [26, 29],
    [27, 29],
  ]);
  p.dots('#2a1d14', [
    [25, 28],
    [26, 28],
    [25, 29],
    [26, 29],
  ]);
  p.dot(25, 28, '#ffffff');
  p.line(INK, 23, 27, 28, 27);
  p.dots(INK, [
    [37, 29],
    [38, 28],
    [39, 28],
    [40, 29],
  ]);
  p.line('#3b2616', 23, 24, 28, 24).line('#3b2616', 36, 23, 41, 22);
  nose(p, '#a8604a');
  // ince, uçları kıvrık bıyık + sırıtış
  p.line('#3b2616', 28, 36, 36, 36);
  p.dots('#3b2616', [
    [27, 35],
    [26, 34],
    [37, 35],
    [38, 34],
  ]);
  p.line('#9c4a3a', 29, 39, 34, 39).dot(35, 38, '#9c4a3a');
  // kırmızı gül (sağ el)
  const stem = p.region(['#1f5a35', '#2e8a55', '#3aa865', '#6fd08f'], { flat: true });
  p.rect(stem, 52, 44, 2, 12);
  p.poly(stem, [
    [54, 48],
    [58, 46],
    [56, 50],
  ]);
  const rose = p.region(RED);
  p.ellipse(rose, 53, 40, 4.5, 4);
  p.dots('#8e1f33', [
    [52, 39],
    [53, 40],
    [54, 39],
    [53, 38],
  ]);
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 56, 4, 4.5);
  return { pix: p, glint: [[25, 28]] as [number, number][] };
}

/**
 * Murat Bey (gizli persona, FK2; Artist büstü FK4): saha sprite'ı `murat_0..5` ile aynı dil: lacivert kazak, beyaz
 * önlük (cepli, boyun askılı), kısa siyah saç yana taranmış, şakaklarda kır (45), gür kaş, dolgun siyah bıyık, göz
 * kenarında tek kırışık; bilmiş, yarım gülümseme. İmza eşya: sağ avuçta yuvarlak gümüş tepsi, üstünde tabaklı iki
 * ince belli çay (biri buharlı).
 */
function murat() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, NAVY);
  // kazak yakası (ribanalı, açık lacivert)
  p.line('#45598a', 25, 50, 39, 50).line('#2c3e66', 26, 51, 38, 51);
  // beyaz önlük: göğüsten aşağı, boyun askısı, cep
  const apron = p.region(TOP);
  p.poly(apron, [
    [22, 56],
    [42, 56],
    [44, 72],
    [20, 72],
  ]);
  p.line('#d8d2c8', 23, 55, 25, 50).line('#d8d2c8', 41, 55, 39, 50); // boyun askısı
  p.line('#a8a29a', 26, 64, 33, 64).line('#a8a29a', 26, 64, 26, 68).line('#a8a29a', 33, 64, 33, 68); // cep
  p.dots('#c0442a', [
    [28, 63],
    [28, 62],
  ]); // cepteki kırmızı kalem (sipariş defteri)
  const face = head(p, SKIN);
  void face;
  // kısa siyah saç, soldan yana ayrık; şakaklar kır
  const hair = p.region(HAIR);
  p.poly(hair, [
    [19, 23],
    [19, 13],
    [23, 9],
    [30, 7],
    [38, 8],
    [44, 11],
    [46, 16],
    [45, 23],
    [43, 17],
    [36, 15],
    [27, 14],
    [21, 17],
  ]);
  p.line('#4a4458', 25, 10, 30, 9); // ayrık çizgisi ışığı
  p.line('#0c0a10', 27, 11, 26, 14); // ayrık
  const KIR = '#a6a2ac';
  p.dots(KIR, [
    [19, 18],
    [19, 19],
    [19, 20],
    [20, 19],
    [19, 21],
    [20, 20],
    [20, 21],
    [45, 18],
    [45, 19],
    [45, 20],
    [44, 19],
    [45, 21],
    [44, 20],
    [44, 21],
  ]);
  p.dots('#d6d2da', [
    [19, 17],
    [45, 17],
    [32, 8],
  ]);
  // gözler: sıcak kahve, gür kaş; göz kenarı kırışığı (45)
  const glint = eyes(p, '#3a2216', '#1d1a22', false, true);
  p.dots('#c27a5c', [
    [42, 30],
    [21, 30],
  ]);
  nose(p, '#a8604a');
  p.dot(34, 34, '#a8604a');
  // dolgun bıyık: üstte ışık, uçlar aşağı
  p.line('#1d1a22', 27, 36, 37, 36).line('#1d1a22', 27, 37, 37, 37);
  p.dots('#1d1a22', [
    [26, 38],
    [38, 38],
  ]);
  p.line('#4a4458', 28, 36, 31, 36); // sol üst ışık
  p.dots('#8a8690', [
    [35, 36],
    [36, 37],
  ]); // bıyıkta tek tük kır
  // yarım gülümseme (sağa kalkık)
  p.line('#8a4a3e', 30, 40, 34, 40).dot(35, 39, '#8a4a3e');
  // sağ kol: dirsekten avuca, tepsiyi omuz hizasında taşır
  const sleeve = p.region(NAVY);
  p.poly(sleeve, [
    [46, 72],
    [60, 72],
    [58, 58],
    [50, 56],
  ]);
  const hand = p.region(SKIN);
  p.ellipse(hand, 54, 55, 5, 2.5);
  // yuvarlak gümüş tepsi (yandan elips), ince kenar
  const tray = p.region(['#5c6270', '#9aa0ab', '#c8ccd4', '#eceef2']);
  p.ellipse(tray, 50, 51, 13, 3);
  p.line('#eceef2', 40, 50, 52, 49); // kenar parıltısı
  p.line('#6a6e78', 39, 53, 61, 53); // alt kenar gölgesi
  // tabaklı iki ince belli çay bardağı
  const TEA: Ramp = ['#5a1a12', '#8e2a1a', '#b23a22', '#d8582f'];
  for (const x of [41, 51]) {
    const saucer = p.region(['#9aa0ab', '#d8d2c8', '#f6f2ea', '#ffffff'], { flat: true });
    p.rect(saucer, x - 1, 48, 9, 2);
    const g = p.region(TEA);
    p.poly(g, [
      [x, 37],
      [x + 6, 37],
      [x + 5, 42],
      [x + 6, 47],
      [x, 47],
      [x + 1, 42],
    ]);
    p.line('#f6f2ea', x, 37, x + 6, 37); // bardak ağzı (cam)
    p.line('#ffd3b8', x + 1, 39, x + 1, 40).line('#ffd3b8', x + 1, 44, x + 1, 45); // cam parıltısı (sol üst)
    p.line('#5a1a12', x + 5, 44, x + 5, 46); // sağ alt gölge
  }
  // ikinci bardaktan buhar (yüzün dışında okunsun)
  p.dots('#d8dde5', [
    [54, 35],
    [55, 34],
    [54, 33],
    [55, 32],
    [54, 30],
  ]);
  return { pix: p, glint };
}

const MAKERS: Record<PersonaId, () => { pix: Pix; glint: [number, number][] }> = {
  pinar,
  serkan,
  mahmut,
  ibo,
  hale,
  huseyin,
  erhan,
  mehmet,
  timur,
  nuri,
  murat,
};

/** Kahraman büstü: tuval + göz parıltı pikselleri. `opt` yalnız Pınar'da (latte içme kareleri, kapak görünümü). */
export function heroBust(id: PersonaId, opt?: PinarOpt) {
  const b = id === 'pinar' ? pinar(opt) : MAKERS[id]();
  return { canvas: b.pix.render(HERO_COL[id]), eyes: b.glint };
}
