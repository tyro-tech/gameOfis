import type Phaser from 'phaser';
import { BUST_PAGE, pageCanvas } from '../art/boss-pages';
import { Pix, type Ramp } from './pixelkit';

/**
 * Boss büstleri (geliş cut-in'i için): 64×72, önden bakan, elle tasarlanmış pixel art (ui/pixelkit.ts).
 * Pixel artist çizimi gelince atlas'taki `portrait_<boss>` kullanılır (UIScene), bunlar yer tutucu değil
 * "ev yapımı" sürüm. `eyes`: parlama animasyonu için göz/cam pikselleri.
 */
export const BUST_W = 64,
  BUST_H = 72;

const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const SUIT: Ramp = ['#0d0e14', '#1b1d28', '#2b2e3d', '#454a5e'];
const SHIRT: Ramp = ['#7d8394', '#bfc5d1', '#e9ecf2', '#ffffff'];
const GOLD: Ramp = ['#6b4a10', '#b8860b', '#e6b422', '#ffe27a'];
const SILVER: Ramp = ['#3f424c', '#7a7e8a', '#b2b6c1', '#e4e7ee'];
const RED: Ramp = ['#4a0f1a', '#8e1f33', '#d63a52', '#ff7d8e'];
const DARKHAIR: Ramp = ['#100d12', '#241d26', '#3a2f3a', '#55465a'];
const BLUESHIRT: Ramp = ['#2c4a6e', '#4f78a8', '#7fa6d4', '#b5d0ee'];
const ORANGE: Ramp = ['#5e2a08', '#a8500f', '#e07a22', '#ffb060'];
const WHITE: Ramp = ['#8f949f', '#c8ccd4', '#eceef2', '#ffffff'];
const STEEL: Ramp = ['#2a2e36', '#555b66', '#8a919d', '#c6ccd6'];
const SHADOWPPL: Ramp = ['#0b0910', '#15111c', '#1f1a29', '#2b2438'];
const PAPER: Ramp = ['#8a8270', '#c9c0a8', '#efe8d6', '#fffbef'];

export interface Bust {
  canvas: HTMLCanvasElement;
  eyes: [number, number][];
}

/** ortak: boyun, kulaklar, baş (yüz) — bölge kimliklerini döner */
function head(p: Pix, skin: Ramp, jaw = true) {
  const neck = p.region(skin);
  p.rect(neck, 27, 40, 10, 12);
  const ears = p.region(skin);
  p.ellipse(ears, 19, 29, 3, 4).ellipse(ears, 45, 29, 3, 4);
  const face = p.region(skin);
  p.ellipse(face, 32, 26, 13, 15);
  if (jaw)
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
/** kızgın gözler (önden): akı, göz bebeği, aşağı çatık kaşlar */
function angryEyes(p: Pix, brow: string, iris = '#15171c') {
  const W = '#f4f1e8';
  p.dots(W, [
    [24, 28],
    [25, 28],
    [26, 28],
    [27, 28],
    [37, 28],
    [38, 28],
    [39, 28],
    [40, 28],
    [25, 29],
    [26, 29],
    [38, 29],
    [39, 29],
  ]);
  p.dots(iris, [
    [26, 28],
    [26, 29],
    [38, 28],
    [38, 29],
  ]);
  // kaşlar: dıştan içe aşağı (öfke)
  p.line(brow, 22, 24, 28, 26).line(brow, 22, 25, 28, 27);
  p.line(brow, 42, 24, 36, 26).line(brow, 42, 25, 36, 27);
  return [
    [25, 28],
    [39, 28],
  ] as [number, number][];
}
function nose(p: Pix, dark: string) {
  p.dots(dark, [
    [33, 31],
    [33, 32],
    [33, 33],
    [30, 35],
    [34, 35],
  ]);
}
/** omuzlar + ceket */
function torso(p: Pix, suit: Ramp) {
  const t = p.region(suit);
  p.poly(t, [
    [0, 72],
    [0, 59],
    [8, 51],
    [24, 48],
    [40, 48],
    [56, 51],
    [64, 59],
    [64, 72],
  ]);
  return t;
}
/**
 * Tehdit dili (docs/art/boss-menace.md): alnın üst yarısına düşen gölge + göz çukurları. head()'den sonra,
 * saç/gözlükten önce çağrılır; yumuşak bölge (iç çizgi yok).
 */
function browShade(p: Pix, shade: Ramp, y1 = 25, y0 = 0) {
  const r = p.region(shade, { soft: true });
  p.shape(r, (x, y) => ((x - 32) / 13) ** 2 + ((y - 26) / 15) ** 2 <= 1 && y < y1 && y >= y0);
  p.ellipse(r, 25, 28, 4, 2).ellipse(r, 39, 28, 4, 2);
  return r;
}
const SHADE_SK: Ramp = ['#3a1c18', '#5e3026', '#7e4634', '#94563f'];

/** CEO varyantı (Yönetim Kurulu, docs/design/overtime-mode.md A): renk + yaka aksesuarı. */
interface GmVar {
  suit?: Ramp;
  tie?: Ramp;
  bow?: string;
  scarf?: Ramp;
  pin?: boolean;
  hair?: Ramp;
  pocket?: Ramp;
}
/**
 * CEO: kır saç, güneş gözlüğü, altın kravat, telefonda hafta sonu maili. Tehdit dili: aşağıdan bakış (geniş
 * omuz), alnın gölgesi, gözlüğün ardında kırmızı parlayan gözler, çatık kaş, telefon ışığı çeneye vurur, kırmızı
 * arka ışık. `v`: Yönetim Kurulu varyantı.
 */
function gm(v: GmVar = {}): Bust {
  const p = new Pix(BUST_W, BUST_H);
  torso(p, v.suit ?? SUIT);
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [32, 64],
  ]);
  if (!v.scarf && !v.bow) {
    const tie = p.region(v.tie ?? GOLD);
    p.poly(tie, [
      [30, 51],
      [34, 51],
      [33, 54],
      [35, 66],
      [32, 70],
      [29, 66],
      [31, 54],
    ]);
  }
  const lapel = p.region(['#07080c', '#12131b', '#1d1f2a', '#2b2e3d']);
  p.poly(lapel, [
    [24, 50],
    [30, 62],
    [26, 66],
    [18, 54],
  ]).poly(lapel, [
    [40, 50],
    [34, 62],
    [38, 66],
    [46, 54],
  ]);
  // kurul aksesuarı (yakaların üstünde)
  if (v.scarf) {
    // fular: boyundan göğse iki uç
    const sc = p.region(v.scarf);
    p.rect(sc, 24, 52, 16, 3);
    p.poly(sc, [
      [26, 54],
      [31, 54],
      [30, 68],
      [26, 66],
    ]);
    p.poly(sc, [
      [33, 54],
      [37, 54],
      [37, 62],
      [33, 63],
    ]);
  } else if (v.bow) {
    // papyon
    p.dots(v.bow, [
      [28, 53],
      [29, 53],
      [28, 54],
      [29, 54],
      [30, 54],
      [28, 55],
      [29, 55],
      [31, 54],
      [32, 54],
      [33, 54],
      [34, 54],
      [35, 53],
      [36, 53],
      [35, 54],
      [36, 54],
      [35, 55],
      [36, 55],
    ]);
  }
  const pocket = p.region(v.pocket ?? RED, { flat: true });
  p.poly(pocket, [
    [44, 60],
    [50, 60],
    [48, 63],
    [46, 62],
  ]);
  if (v.pin)
    p.dots('#e6b422', [
      [19, 56],
      [20, 56],
      [19, 57],
      [20, 57],
    ]).dot(19, 56, '#ffe27a');
  head(p, SKIN);
  browShade(p, SHADE_SK);
  const hair = p.region(v.hair ?? SILVER);
  // geriye taranmış kır saç + favoriler
  p.shape(
    hair,
    (x, y) => ((x - 32) / 14.5) ** 2 + ((y - 22) / 12) ** 2 <= 1 && y < 20 - Math.abs(x - 32) * 0.05,
  );
  p.rect(hair, 18, 18, 3, 9).rect(hair, 43, 18, 3, 9);
  // tarak izleri
  p.line('#7a7e8a', 24, 13, 28, 18).line('#7a7e8a', 31, 12, 33, 18).line('#7a7e8a', 38, 13, 37, 18);
  // güneş gözlüğü: iki cam + köprü
  const glass = p.region(['#05060a', '#0b0c12', '#15171f', '#2a2d3a'], { flat: true });
  p.rect(glass, 21, 26, 9, 5).rect(glass, 34, 26, 9, 5).rect(glass, 30, 27, 4, 1);
  // çatık V kaşlar gözlüğün üstünde
  p.line('#4a4a54', 20, 22, 29, 25).line('#4a4a54', 21, 23, 29, 26);
  p.line('#4a4a54', 44, 22, 35, 25).line('#4a4a54', 43, 23, 35, 26);
  // camın ardında kırmızı parlayan gözler
  p.dots('#ff2d3d', [
    [25, 28],
    [26, 28],
    [38, 28],
    [39, 28],
  ]);
  p.dots('#ff9a9a', [
    [26, 28],
    [39, 28],
  ]);
  // cam parıltısı (çapraz)
  p.dots('#ffffff', [
    [23, 27],
    [24, 28],
    [36, 27],
    [37, 28],
  ]);
  p.dots('#8fa2c8', [
    [25, 29],
    [38, 29],
  ]);
  nose(p, '#a8604a');
  // kendinden emin sırıtış: sağ köşe yukarı, dişler
  p.line('#5a2f2a', 26, 38, 37, 38).dot(38, 37, '#5a2f2a').dot(25, 37, '#5a2f2a');
  p.dots('#f4f1e8', [
    [30, 39],
    [31, 39],
    [32, 39],
    [33, 39],
    [34, 39],
  ]);
  p.line('#5a2f2a', 29, 40, 35, 40);
  // çene gölgesi + telefon ışığı alttan
  p.line('#a8604a', 27, 43, 37, 43);
  p.dots('#d8ecfa', [
    [38, 42],
    [39, 41],
    [40, 40],
    [41, 38],
  ]);
  // imza eşyası: elde telefon, ekranda hafta sonu maili (zarf + kırmızı rozet); takımdan ayrı, parlak ekran
  const hand = p.region(SKIN);
  p.ellipse(hand, 53, 63, 4, 4.5);
  const phone = p.region(['#05070c', '#0b1018', '#15181f', '#2a2f3a'], { flat: true });
  p.rect(phone, 48, 47, 9, 14);
  const scr = p.region(['#8fb0c8', '#cfe3f5', '#e8f3fc', '#ffffff'], { flat: true });
  p.rect(scr, 49, 48, 7, 11);
  p.rect(p.region(['#9a948a', '#d8d2c4', '#f4f1ea', '#ffffff'], { flat: true }), 50, 51, 5, 4);
  p.line('#9aa0aa', 50, 51, 52, 53).line('#9aa0aa', 54, 51, 52, 53);
  p.dots('#ff4d5e', [
    [55, 49],
    [55, 50],
    [56, 49],
    [56, 50],
  ]);
  p.dot(49, 48, '#ffffff');
  return {
    canvas: p.render('#ff5d73'),
    eyes: [
      [25, 28],
      [38, 28],
    ],
  };
}
/** Yönetim Kurulu (Fazla Mesai finali): 1 bordo + gümüş kravat + yaka iğnesi · 2 füme + papyon · 3 lacivert + fular */
const KURUL: GmVar[] = [
  {
    suit: ['#1e060c', '#3a0e1a', '#5a1a2c', '#7e2a40'],
    tie: SILVER,
    pin: true,
    pocket: GOLD,
  },
  {
    suit: ['#16171c', '#2a2c33', '#3f424c', '#5a5e6a'],
    bow: '#0b0c10',
    hair: ['#9a9aa4', '#d4d4da', '#f0f0f4', '#ffffff'],
    pocket: ['#1b86a8', '#2fd0ff', '#9be8ff', '#d8f7ff'],
  },
  {
    suit: ['#080c1a', '#121a32', '#1e2a4c', '#2e3e6a'],
    scarf: RED,
    hair: ['#2a2a30', '#4a4a54', '#6a6a74', '#8a8a94'],
    pocket: WHITE,
  },
];

function m55(): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const t = torso(p, BLUESHIRT);
  void t;
  // kısa kol kenarları
  p.line('#2c4a6e', 10, 64, 14, 56).line('#2c4a6e', 54, 64, 50, 56);
  const collar = p.region(WHITE);
  p.poly(collar, [
    [25, 49],
    [31, 53],
    [28, 56],
  ]).poly(collar, [
    [39, 49],
    [33, 53],
    [36, 56],
  ]);
  const tie = p.region(ORANGE);
  // gevşetilmiş kravat (yana kaymış)
  p.poly(tie, [
    [31, 52],
    [35, 52],
    [35, 55],
    [37, 66],
    [34, 69],
    [32, 65],
    [33, 55],
  ]);
  head(p, SKIN_PALE);
  browShade(p, ['#3e2620', '#5e3a30', '#7a4e40', '#8e5e4c'], 25, 21);
  // kel tepe parlaması + yan saçlar
  p.dots('#fff1dd', [
    [27, 14],
    [28, 13],
    [29, 13],
    [30, 13],
  ]);
  const side = p.region(DARKHAIR);
  p.rect(side, 18, 22, 3, 8).rect(side, 43, 22, 3, 8);
  angryEyes(p, '#241d26'); // kaşlar (gözler camın ardında)
  // ince gözlük çerçevesi
  p.line('#15171c', 22, 27, 29, 27)
    .line('#15171c', 22, 31, 29, 31)
    .line('#15171c', 22, 27, 22, 31)
    .line('#15171c', 29, 27, 29, 31);
  p.line('#15171c', 35, 27, 42, 27)
    .line('#15171c', 35, 31, 42, 31)
    .line('#15171c', 35, 27, 35, 31)
    .line('#15171c', 42, 27, 42, 31);
  p.line('#15171c', 30, 28, 34, 28);
  // camlar dizüstünün turuncu ışığıyla parlar: gözler görünmez
  const lens = p.region(['#c0601a', '#ffb060', '#ffc870', '#fff3c0'], { flat: true });
  p.rect(lens, 23, 28, 6, 3).rect(lens, 36, 28, 6, 3);
  p.dots('#fff3c0', [
    [24, 28],
    [25, 28],
    [37, 28],
    [38, 28],
  ]);
  nose(p, '#9c6b58');
  // gür bıyık
  const stache = p.region(DARKHAIR);
  p.poly(stache, [
    [24, 36],
    [32, 34],
    [40, 36],
    [41, 39],
    [36, 38],
    [32, 37],
    [28, 38],
    [23, 39],
  ]);
  p.line('#5a3a34', 29, 41, 35, 41);
  // alttan turuncu ışık (dizüstü ekranı): çene, burun altı, bıyık kenarı
  p.dots('#f0a868', [
    [27, 43],
    [28, 44],
    [29, 44],
    [30, 44],
    [31, 44],
    [32, 44],
    [33, 44],
    [34, 44],
    [35, 44],
    [36, 44],
    [37, 43],
    [31, 36],
    [33, 36],
  ]);
  // önde laptop: kapak arkası + ekranın turuncu ışığı yüze
  const lap = p.region(STEEL);
  p.poly(lap, [
    [12, 64],
    [52, 64],
    [56, 72],
    [8, 72],
  ]);
  p.line('#ffb060', 14, 63, 50, 63);
  return {
    canvas: p.render('#ff9a3c'),
    eyes: [
      [25, 29],
      [38, 29],
    ],
  };
}

/** Hayro'nun arkasındaki tepsili kuyruk (siluetler, korkmuş gözler, tepsiler) */
function backQueue(p: Pix, TRAY: Ramp) {
  const ppl = p.region(SHADOWPPL);
  for (const [x, y, r] of [
    [5, 38, 6],
    [59, 40, 6],
    [10, 28, 5],
    [56, 31, 5],
  ] as [number, number, number][]) {
    p.ellipse(ppl, x, y, r, r + 1);
    p.rect(ppl, x - r - 1, y + r, r * 2 + 2, 30);
  }
  p.dots('#cfd6e6', [
    [6, 38],
    [8, 38],
    [11, 28],
    [13, 28],
    [56, 40],
    [58, 40],
    [54, 31],
  ]);
  const tray = p.region(TRAY, { flat: true });
  p.rect(tray, 0, 52, 11, 2).rect(tray, 54, 54, 10, 2);
}

/**
 * Yemekhane Kuyruğu'nun başı: Hayro Şef (Cenk 2026-12-01; docs/design/boss-hayro.md). Şirket yemekhanesinin
 * aşçıbaşısı: uzun pliseli şef şapkası, çift düğmeli beyaz aşçı ceketi, gri-mavi önlük, iri ve göbekli, kalın kaşlar,
 * gür bıyık, kısa siyah saç; büyük kepçe (içinde çorba). Yöresel giysi yok.
 * Tehdit dili (docs/art/boss-menace.md): aşağıdan bakış (geniş omuz/gıdı, burun delikleri görünür, şapka yukarıda
 * daralır), şapka siperinin gölgesinde göz çukuru + parlayan göz, çatık V kaş, sıkılı dişler, kepçe göğüs önünde
 * çapraz, iki elle silah gibi; çanaktan çorba damlar. Arkada tepsili sıra ona korkuyla bakar.
 */
/** `bare`: arka plandaki kuyruk figürleri ve tepsiler yok (VS girişi: büst serbest durur, rim kontur kutu çizmez) */
function kuyruk(bare = false): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const APRON: Ramp = ['#1a2638', '#2c3f5a', '#3f5878', '#5a7498'];
  const TRAY: Ramp = ['#3a2818', '#5a432c', '#76593c', '#96754f'];
  const COAT: Ramp = ['#545866', '#8f949f', '#c9ccd4', '#eceef2'];
  const HAT: Ramp = ['#7a7f8a', '#b2b6c1', '#e4e6eb', '#ffffff'];
  const SHADE: Ramp = ['#2a1214', '#4a2220', '#6a3428', '#7e4232'];
  // arkada kuyruk: tepsili çalışan siluetleri (şefe bakan küçük, korkmuş gözler)
  if (!bare) backQueue(p, TRAY);
  // gövde: aşağıdan bakış, omuzlar kenara taşar, göbek önde
  const coat = p.region(COAT);
  p.poly(coat, [
    [0, 72],
    [0, 57],
    [7, 49],
    [22, 45],
    [42, 45],
    [57, 49],
    [64, 57],
    [64, 72],
  ]);
  p.ellipse(coat, 32, 70, 28, 11); // göbek
  const collar = p.region(['#6a6e7a', '#9a9fab', '#c4c8d0', '#e0e3e8']);
  p.poly(collar, [
    [22, 44],
    [42, 44],
    [40, 49],
    [24, 49],
  ]);
  p.dots('#6a6e7a', [
    [24, 55],
    [40, 55],
    [23, 61],
    [41, 61],
  ]);
  // göğüste çorba lekesi (iş kazası değil, uyarı)
  p.dots('#c0601a', [
    [18, 56],
    [19, 56],
    [19, 57],
    [16, 59],
  ]);
  const apron = p.region(APRON);
  p.poly(apron, [
    [8, 72],
    [10, 66],
    [54, 66],
    [56, 72],
  ]);
  p.line('#1a2638', 6, 65, 58, 65);
  // boyun: kalın, kısa (baş omuzlara gömülü)
  const neck = p.region(SKIN);
  p.rect(neck, 24, 40, 16, 6);
  const ears = p.region(SKIN);
  p.ellipse(ears, 17, 29, 3, 4).ellipse(ears, 47, 29, 3, 4);
  // yüz: aşağıdan bakış: çene ve gıdı geniş, alın dar
  const face = p.region(SKIN);
  p.ellipse(face, 32, 28, 15, 14);
  p.poly(face, [
    [17, 28],
    [47, 28],
    [46, 38],
    [40, 44],
    [24, 44],
    [18, 38],
  ]);
  p.ellipse(face, 32, 43, 12, 3); // gıdı
  // şapka siperinin gölgesi: alnın üstü + göz çukurları
  const shade = p.region(SHADE, { soft: true });
  p.shape(
    shade,
    (x, y) => ((x - 32) / 15) ** 2 + ((y - 28) / 14) ** 2 <= 1 && y < 24 + Math.abs(x - 32) * 0.08,
  );
  p.ellipse(shade, 25, 26, 5, 2).ellipse(shade, 39, 26, 5, 2);
  // kısa siyah saç: şakaklarda
  const hair = p.region(DARKHAIR);
  p.rect(hair, 17, 18, 3, 9).rect(hair, 44, 18, 3, 9);
  // uzun şef şapkası: alçak bant (kaşa iner), yukarı daralan kabarık tepe
  const band = p.region(HAT);
  p.rect(band, 16, 14, 32, 6);
  const puff = p.region(HAT);
  p.poly(puff, [
    [17, 14],
    [47, 14],
    [44, 4],
    [20, 4],
  ]);
  p.ellipse(puff, 32, 4, 13, 4);
  p.ellipse(puff, 24, 3, 5, 3).ellipse(puff, 40, 3, 5, 3);
  for (const x of [24, 29, 35, 40]) p.line('#9a9fab', x, 3, x + (x < 32 ? -1 : 1), 13);
  p.line('#7a7f8a', 16, 19, 47, 19);
  // öfke damarı (şakakta)
  p.dots('#d63a52', [
    [46, 21],
    [48, 21],
    [47, 22],
    [46, 23],
    [48, 23],
  ]);
  // çatık V kaşlar: kalın, ortada birleşmeye yakın
  p.line('#100d12', 19, 21, 29, 25).line('#100d12', 19, 22, 29, 26).line('#100d12', 20, 23, 28, 26);
  p.line('#100d12', 45, 21, 35, 25).line('#100d12', 45, 22, 35, 26).line('#100d12', 44, 23, 36, 26);
  p.dots('#100d12', [
    [30, 26],
    [34, 26],
  ]);
  // gözler: gölgede ince, açık yarık; bebek içe-aşağı (oyuncuya), parıltı
  p.dots('#f4e6c8', [
    [23, 27],
    [24, 27],
    [25, 27],
    [26, 27],
    [38, 27],
    [39, 27],
    [40, 27],
    [41, 27],
  ]);
  p.dots('#15171c', [
    [26, 27],
    [38, 27],
  ]);
  p.dots('#ffffff', [
    [24, 27],
    [40, 27],
  ]);
  const eyes: [number, number][] = [
    [25, 27],
    [39, 27],
  ];
  // iri burun, aşağıdan: delikler görünür
  const nz = p.region(SKIN);
  p.ellipse(nz, 32, 32, 4, 3);
  p.dots('#5a2f2a', [
    [30, 34],
    [31, 34],
    [33, 34],
    [34, 34],
  ]);
  // gür bıyık: uçları aşağı (somurtma)
  const must = p.region(DARKHAIR);
  p.ellipse(must, 32, 37, 10, 2);
  p.rect(must, 21, 37, 3, 4).rect(must, 40, 37, 3, 4);
  p.rect(must, 22, 41, 2, 1).rect(must, 40, 41, 2, 1);
  // sıkılı dişler
  p.line('#4a0f1a', 27, 40, 37, 40).line('#4a0f1a', 27, 42, 37, 42);
  p.line('#e9e4d6', 28, 41, 36, 41);
  p.dots('#8f8a7e', [
    [30, 41],
    [32, 41],
    [34, 41],
  ]);
  p.dots('#4a0f1a', [
    [27, 41],
    [37, 41],
  ]);
  // kepçe: göğüs önünde çapraz, iki elle (silah gibi); çanak sağ üstte, çorba damlar
  const handle = p.region(STEEL);
  p.poly(handle, [
    [27, 72],
    [30, 72],
    [58, 21],
    [55, 20],
  ]);
  const bowl = p.region(SILVER);
  p.ellipse(bowl, 56, 15, 7, 6);
  const soup = p.region(ORANGE, { flat: true, soft: true });
  p.ellipse(soup, 56, 11, 5, 1);
  p.dots('#ffb060', [
    [53, 11],
    [54, 11],
  ]);
  p.line('#ffffff', 51, 14, 51, 16); // çanak parıltısı
  p.dots('#e07a22', [
    [61, 20],
    [61, 22],
    [62, 25],
    [60, 18],
  ]);
  // eller: aşağıda göbek önünde, yukarıda çenenin yanında yumruk
  const hand = p.region(SKIN);
  p.ellipse(hand, 31, 64, 5, 4);
  p.ellipse(hand, 46, 46, 5, 4);
  p.dots('#a8604a', [
    [29, 63],
    [31, 63],
    [33, 63],
    [44, 45],
    [46, 45],
    [48, 45],
  ]);
  return { canvas: p.render('#ffd84d'), eyes };
}

/** İK (eski Çan Eğrisi): İK, topuz, zincirli gözlük, mor blazer, 3 yıldızlı form + kırmızı kalem */
function can(): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const PURPLE: Ramp = ['#1f1236', '#35205c', '#5b3f9a', '#8a6cc8'];
  const HAIR: Ramp = ['#1a0f08', '#2e1c10', '#4a2e1a', '#6e4a2c'];
  const SKIN_W: Ramp = ['#6b3a2c', '#b8785a', '#e6a882', '#f6cda8'];
  torso(p, PURPLE);
  const blouse = p.region(SHIRT);
  p.poly(blouse, [
    [27, 49],
    [37, 49],
    [32, 60],
  ]);
  const lapel = p.region(['#140b24', '#241640', '#35205c', '#4a3080']);
  p.poly(lapel, [
    [25, 50],
    [31, 60],
    [27, 64],
    [19, 54],
  ]).poly(lapel, [
    [39, 50],
    [33, 60],
    [37, 64],
    [45, 54],
  ]);
  // küt saçın arkası (yüzün iki yanından omza)
  const hairBack = p.region(HAIR);
  p.ellipse(hairBack, 32, 26, 16, 17);
  p.rect(hairBack, 16, 26, 6, 18).rect(hairBack, 42, 26, 6, 18);
  head(p, SKIN_W);
  browShade(p, ['#3e2018', '#62342a', '#7e4838', '#945a46']);
  // topuz + kâkül
  const hair = p.region(HAIR);
  p.ellipse(hair, 32, 6, 6, 5);
  p.shape(
    hair,
    (x, y) => ((x - 32) / 14.5) ** 2 + ((y - 20) / 10) ** 2 <= 1 && y < 19 + Math.abs(x - 32) * 0.35,
  );
  p.line('#6e4a2c', 27, 3, 30, 2).line('#6e4a2c', 22, 12, 27, 10);
  // gözler: sol kaş çatık, sağ kaş şüpheyle kalkık
  const W = '#f4f1e8';
  p.dots(W, [
    [24, 28],
    [25, 28],
    [26, 28],
    [27, 28],
    [37, 28],
    [38, 28],
    [39, 28],
    [40, 28],
  ]);
  p.dots('#2a1a40', [
    [26, 28],
    [27, 28],
    [38, 28],
    [39, 28],
  ]);
  p.line('#2e1c10', 22, 25, 28, 26).line('#2e1c10', 36, 23, 42, 22);
  // ince çerçeveli gözlük + zincir (şakaktan boyuna)
  const F = '#15171c';
  p.line(F, 22, 26, 29, 26).line(F, 22, 30, 29, 30).line(F, 22, 26, 22, 30).line(F, 29, 26, 29, 30);
  p.line(F, 35, 26, 42, 26).line(F, 35, 30, 42, 30).line(F, 35, 26, 35, 30).line(F, 42, 26, 42, 30);
  p.line(F, 30, 27, 34, 27);
  // camlar beyaz-mor parlar: bakışı okunmaz
  const lens = p.region(['#8a6cc8', '#d8ccff', '#efeaff', '#ffffff'], { flat: true });
  p.rect(lens, 23, 27, 6, 3).rect(lens, 36, 27, 6, 3);
  p.dots('#ffffff', [
    [23, 27],
    [24, 27],
    [36, 27],
    [37, 27],
  ]);
  p.dots('#b98cff', [
    [28, 29],
    [41, 29],
  ]);
  for (let k = 0; k < 9; k++) {
    p.dot(21 - (k > 5 ? 1 : 0), 31 + k * 2, '#e6b422');
    p.dot(43 + (k > 5 ? 1 : 0), 31 + k * 2, '#e6b422');
  }
  // küpeler
  p.dot(19, 33, '#ffe27a').dot(45, 33, '#ffe27a');
  nose(p, '#b8785a');
  // kırmızı rujlu dar sırıtış (sağ köşe yukarı)
  p.line('#b8304a', 28, 38, 36, 38).dot(37, 37, '#b8304a').dot(29, 39, '#8e1f33').dot(35, 39, '#8e1f33');
  // değerlendirme formu (sağ altta, klipbord) + 3/5 yıldız + kırmızı kalem
  const board = p.region(['#3b2412', '#6b4422', '#9a6a3a', '#c99a62']);
  p.rect(board, 42, 50, 17, 21);
  const paper = p.region(PAPER, { flat: true });
  p.rect(paper, 44, 53, 13, 17);
  p.rect(p.region(STEEL, { flat: true }), 47, 49, 7, 2);
  for (let k = 0; k < 5; k++) {
    const sx = 45 + k * 2.5,
      c = k < 3 ? '#e6b422' : '#b2b6c1';
    p.dot(sx, 56, c).dot(sx + 1, 56, c);
  }
  for (let y = 59; y < 69; y += 3) p.line('#8a8270', 45, y, 55, y);
  p.line('#d63a52', 46, 61, 53, 61).line('#d63a52', 46, 62, 53, 62); // kırmızıyla çizilmiş satır
  // kırmızı kalem: hançer gibi yukarı kaldırılmış (sol el)
  const pen = p.region(RED);
  p.poly(pen, [
    [8, 58],
    [12, 58],
    [12, 38],
    [10, 35],
    [8, 38],
  ]);
  p.dots('#15171c', [
    [10, 34],
    [10, 35],
  ]);
  p.line('#ff7d8e', 9, 39, 9, 50);
  const hand = p.region(SKIN_W);
  p.ellipse(hand, 10, 57, 4, 3);
  return {
    canvas: p.render('#b98cff'),
    eyes: [
      [24, 28],
      [37, 28],
    ],
  };
}

/**
 * Bedo: insansı android (Cenk 2026-12-01: "insana benzeyen robot", "kafası robota benzesin"). İnsan bedeni ve yüz
 * oranları, ama kafa açıkça makine: saçsız porselen-gümüş kafatası, alında/yanakta panel ek yerleri, tepede dikiş,
 * insan gözü yerine parlayan camgöbeği ışık yarıkları, ağız yerine ince hoparlör ızgarası, kulak diskleri, halkalı
 * metal boyun. Kurumsal takım + mavi kravat, yakada konuşma balonu rozeti (kimliği). Özgün tasarım: belirli bir
 * film/çizgi roman karakterine benzetilmez. Saha sprite'ıyla aynı tasarım (tools/persona-looks.mjs).
 */
function bedo(): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const PLATE: Ramp = ['#4e5466', '#8f97ab', '#cdd3e0', '#f3f5fa'];
  const NAVY: Ramp = ['#0b1020', '#16203a', '#243256', '#3a4a78'];
  // gövde: takım elbise
  const suit = p.region(NAVY);
  p.poly(suit, [
    [4, 72],
    [6, 58],
    [14, 49],
    [26, 46],
    [38, 46],
    [50, 49],
    [58, 58],
    [60, 72],
  ]);
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [26, 46],
    [38, 46],
    [32, 62],
  ]);
  const tie = p.region(['#0f1a3a', '#1f4fc7', '#2f6bff', '#6f9bff'], { flat: true });
  p.poly(tie, [
    [30.5, 47],
    [33.5, 47],
    [34.5, 60],
    [32, 64],
    [29.5, 60],
  ]);
  p.line('#3a4a78', 26, 46, 30, 60).line('#3a4a78', 38, 46, 34, 60);
  // yakada konuşma balonu rozeti (Bedo'nun kimliği)
  const badge = p.region(['#1b86a8', '#2fd0ff', '#9be8ff', '#d8f7ff'], { flat: true });
  p.rect(badge, 42, 53, 7, 5);
  p.poly(badge, [
    [43, 58],
    [45, 58],
    [43, 60],
  ]);
  // "yazıyor…" noktaları
  p.dots('#16203a', [
    [43, 55],
    [47, 55],
  ]);
  p.dot(45, 55, '#ffffff');
  // halkalı metal boyun (iç mekanizma görünür)
  const neck = p.region(STEEL);
  p.rect(neck, 27, 36, 10, 11);
  for (const y of [38, 41, 44]) p.line('#2a2e36', 27, y, 36, y);
  p.dots('#2fd0ff', [[32, 40]]);
  // kulak diskleri (dış halka + ışık)
  const ears = p.region(SILVER);
  p.ellipse(ears, 18, 25, 3, 5).ellipse(ears, 46, 25, 3, 5);
  p.dots('#2fd0ff', [
    [18, 24],
    [18, 25],
    [18, 26],
    [46, 24],
    [46, 25],
    [46, 26],
  ]);
  // kafa: saçsız metal kafatası, insansı yüz oranı, düzgün çene
  const skull = p.region(PLATE);
  p.ellipse(skull, 32, 22, 13, 15);
  p.poly(skull, [
    [19, 24],
    [45, 24],
    [43, 34],
    [37, 39],
    [27, 39],
    [21, 34],
  ]);
  // alnın gölgesi: üst plaka göz bandına eğik iner
  const brow = p.region(['#2e3240', '#4e5466', '#6a7186', '#7e8698'], { soft: true });
  p.shape(
    brow,
    (x, y) =>
      ((x - 32) / 13) ** 2 + ((y - 22) / 15) ** 2 <= 1 && y >= 17 && y < 21 + Math.abs(x - 32) * -0.1 + 1,
  );
  // panel ek yerleri: tepede orta dikiş, alın plakası, yanak plakaları
  p.line('#6a7186', 32, 7, 32, 15);
  p.line('#6a7186', 22, 16, 42, 16);
  p.line('#6a7186', 22, 16, 21, 22).line('#6a7186', 42, 16, 43, 22);
  p.line('#6a7186', 22, 29, 26, 37).line('#6a7186', 42, 29, 38, 37);
  // perçinler
  p.dots('#4e5466', [
    [24, 18],
    [40, 18],
    [23, 31],
    [41, 31],
  ]);
  // alın ışığı (durum LED'i, küçük)
  p.dots('#2fd0ff', [
    [31, 12],
    [32, 12],
    [33, 12],
  ]);
  // gözler: koyu yuva içinde parlayan ışık yarıkları
  const sock = p.region(['#0b0d14', '#141824', '#1c2232', '#262d40'], { flat: true });
  p.rect(sock, 23, 21, 8, 4).rect(sock, 34, 21, 8, 4);
  // tek satıra incelmiş ışık yarığı (tarama), ortası beyaz
  const slit: [number, number][] = [];
  for (let x = 24; x <= 29; x++) slit.push([x, 23]);
  for (let x = 35; x <= 40; x++) slit.push([x, 23]);
  p.dots('#2fd0ff', slit);
  p.dots('#d8f7ff', [
    [26, 23],
    [27, 23],
    [37, 23],
    [38, 23],
  ]);
  const eyes: [number, number][] = [
    [26, 23],
    [37, 23],
  ];
  // burun köprüsü (tek plaka)
  p.line('#8f97ab', 32, 25, 32, 29);
  p.dots('#6a7186', [
    [31, 30],
    [33, 30],
  ]);
  // ağız: hoparlör ızgarası
  const grill = p.region(['#0b0d14', '#141824', '#1c2232', '#262d40'], { flat: true });
  p.rect(grill, 27, 33, 11, 3);
  for (let x = 28; x <= 36; x += 2) p.dots('#4e5466', [[x, 34]]);
  return { canvas: p.render('#2fd0ff'), eyes };
}

/** Sizi Ararız'ın arkasındaki aday dosyası yığınları (havuz): iki yanda sırtı sekmeli, karanlıkta dosyalar */
function filePiles(p: Pix) {
  const pile = p.region(['#0e1024', '#181c3a', '#232850', '#2e3566']);
  const paper = p.region(['#2a2c38', '#3a3d4c', '#4a4e60', '#5a5f74'], { flat: true });
  for (const [x, y0, n] of [
    [0, 34, 6],
    [53, 38, 5],
  ] as [number, number, number][])
    for (let k = 0; k < n; k++) {
      const y = y0 + k * 5,
        dx = k % 2;
      p.rect(pile, x + dx, y, 11, 4);
      p.rect(paper, x + dx + 1, y + 1, 9, 1);
    }
  // sekmeler: sönük renkli
  p.dots('#6a5a2a', [
    [11, 36],
    [11, 46],
  ])
    .dots('#2a5a48', [
      [12, 41],
      [52, 45],
    ])
    .dots('#6a3040', [
      [52, 55],
      [11, 56],
    ]);
}

/**
 * Sizi Ararız (Survivor 18:00 finali, ADR 0022; CEO 2026-12-17): kibar, kusursuz işe alım görüşmecisi. Tehdit
 * nezaketten ve fazla düzgünlükten: simetrik, yan ayrımlı, tek tel kıpırdamayan saç; gözler gülümsemeden kısık
 * (bakış okunmaz, yayın altında mavi parıltı), ağızda sabit, dişleri görünen geniş gülümseme; kaşlar kibarca
 * yukarıda (V değil). Mavi-gri takım, beyaz gömlek, koyu mavi kravat, boyun askısında boş yaka kartı (yazı yok),
 * iki eliyle göğüs hizasında açık tuttuğu mavi aday dosyası (sekmeli; içte fotoğraflı özgeçmiş sayfası, satırlar
 * çizgi, köşede boş mavi damga halkası). İK'dan (mor blazer, topuz, zincirli gözlük, klipbord + kırmızı kalem) renk, eşya ve
 * duruşla ayrılır. `bare`: arkadaki dosya yığınları yok (VS girişi). Saha sprite'ı tools/persona-looks.mjs `sizi`.
 */
function sizi(bare = false): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const SUITB: Ramp = ['#2e3352', '#4c5478', '#6b7296', '#8f97ba'];
  const LAPEL: Ramp = ['#23283f', '#3a4060', '#555c80', '#737ba0'];
  const BLUE: Ramp = ['#2a3070', '#3e48a8', '#7a8cff', '#b8c2ff'];
  const TIE: Ramp = ['#161a40', '#2a3070', '#3e48a8', '#5a66c8'];
  const HAIR: Ramp = ['#0e0f16', '#1a1b26', '#262836', '#4b5068'];
  const SK: Ramp = ['#6b3c2c', '#b47c60', '#e2ad88', '#f6cfae'];
  if (!bare) filePiles(p);
  torso(p, SUITB);
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [32, 63],
  ]);
  const tie = p.region(TIE);
  p.poly(tie, [
    [30, 51],
    [34, 51],
    [33, 54],
    [34, 63],
    [32, 66],
    [30, 63],
    [31, 54],
  ]);
  const lapel = p.region(LAPEL);
  p.poly(lapel, [
    [24, 50],
    [30, 62],
    [26, 66],
    [18, 54],
  ]).poly(lapel, [
    [40, 50],
    [34, 62],
    [38, 66],
    [46, 54],
  ]);
  // yaka kartı (sol göğüste, mavi askı + klips): fotoğraf karesi + iki çizgi, yazı yok
  p.line('#7a8cff', 27, 48, 21, 52);
  const card = p.region(['#9aa1b6', '#d8dce8', '#f4f6fb', '#ffffff'], { flat: true });
  p.rect(card, 13, 52, 9, 7);
  p.rect(p.region(BLUE, { flat: true }), 13, 52, 9, 1);
  p.rect(p.region(BLUE, { flat: true }), 16, 51, 3, 1);
  p.rect(p.region(['#6b7296', '#8f97ba', '#aab1cc', '#c4c9d6'], { flat: true }), 14, 54, 3, 4);
  p.line('#9aa1b6', 18, 54, 20, 54).line('#9aa1b6', 18, 56, 20, 56);
  // aday dosyası: açık, göğüs hizasında kaldırılmış, sayfa izleyiciye dönük (VS kartı büstü göğüs altından kestiği
  // için yüksekte). Mavi kapak, içte özgeçmiş sayfası: fotoğraf karesi + satır çizgileri (yazı yok), köşede boş
  // mavi damga halkası; üstte renkli sekmeler. İki el dosyanın alt köşelerinde.
  const folder = p.region(BLUE);
  p.rect(folder, 34, 45, 25, 19);
  const page = p.region(PAPER, { flat: true });
  p.rect(page, 36, 47, 21, 15);
  p.dots('#ffd84d', [
    [38, 44],
    [39, 44],
  ])
    .dots('#5be0a3', [
      [43, 44],
      [44, 44],
    ])
    .dots('#ff7d8e', [
      [48, 44],
      [49, 44],
    ]);
  p.rect(p.region(['#6b7296', '#8f97ba', '#aab1cc', '#c4c9d6'], { flat: true }), 38, 49, 5, 6);
  for (const [y, x1] of [
    [50, 54],
    [52, 52],
    [54, 54],
  ] as [number, number][])
    p.line('#9a927e', 45, y, x1, y);
  for (const [y, x1] of [
    [57, 54],
    [59, 49],
  ] as [number, number][])
    p.line('#9a927e', 38, y, x1, y);
  // boş damga halkası (sağ alt köşe)
  p.dots('#7a8cff', [
    [52, 57],
    [53, 57],
    [51, 58],
    [54, 58],
    [51, 59],
    [54, 59],
    [52, 60],
    [53, 60],
  ]);
  const hands = p.region(SK);
  p.ellipse(hands, 35, 62, 3.5, 3).ellipse(hands, 58, 61, 3.5, 3);
  // baş
  head(p, SK);
  // kusursuz saç: yan ayrım (sol), tek parça, parlak tarama
  const hair = p.region(HAIR);
  p.shape(hair, (x, y) => ((x - 32) / 14.5) ** 2 + ((y - 21) / 11) ** 2 <= 1 && y < 19 + (x < 27 ? 2 : 0));
  p.rect(hair, 18, 17, 3, 9).rect(hair, 43, 17, 3, 9);
  p.line('#15171c', 26, 11, 27, 19); // ayrım çizgisi
  p.line('#4b5068', 29, 12, 40, 14).line('#4b5068', 21, 15, 24, 13); // parlak tarama
  p.line('#3a3d50', 30, 16, 42, 17);
  // kaşlar: kibarca yukarı kavisli (çatık değil)
  p.line('#262836', 22, 24, 24, 23).line('#262836', 25, 23, 28, 24);
  p.line('#262836', 36, 24, 39, 23).line('#262836', 40, 23, 42, 24);
  // gözler: gülümsemeden kısık yaylar; altında ince mavi parıltı (bakış okunmaz ama izliyor)
  const D = '#15171c';
  for (const cx of [25, 39]) {
    p.dots(D, [
      [cx - 2, 29],
      [cx - 1, 28],
      [cx, 27],
      [cx + 1, 27],
      [cx + 2, 28],
      [cx + 3, 29],
    ]);
    p.dots('#7a8cff', [
      [cx, 28],
      [cx + 1, 28],
    ]);
  }
  p.dot(26, 28, '#d8dfff').dot(40, 28, '#d8dfff');
  nose(p, '#b47c60');
  // sabit, geniş, dişleri görünen nazik gülümseme (köşeler yukarı, simetrik)
  p.dots('#b47c60', [
    [22, 35],
    [42, 35],
  ]);
  p.line('#5a2f2a', 24, 37, 40, 37).dot(23, 36, '#5a2f2a').dot(41, 36, '#5a2f2a');
  p.line('#ffffff', 25, 38, 39, 38);
  p.dots('#c8ccd4', [
    [28, 38],
    [32, 38],
    [36, 38],
  ]);
  p.line('#5a2f2a', 25, 39, 39, 39).line('#8a4a44', 27, 40, 37, 40);
  p.line('#b47c60', 28, 43, 36, 43);
  return {
    canvas: p.render('#7a8cff'),
    eyes: [
      [25, 28],
      [39, 28],
    ],
  };
}

/**
 * Mute Bey (T31a, Survivor öğle boss'u; iç id `mute`): öğle arasına online toplantı koyan, susmayan müdür. Özgün
 * çizim, marka/arayüz taklidi yok. Kel tepe + kısa yan saç, başta bant + iki kulaklık + ağzın önüne uzanan
 * mikrofon, kalın siyah gözlük (camlarda ekran ışığı), açık gri gömlek kolları sıvalı, gevşek bordo kravat, göğüs
 * cebinde kırmızı kayıt noktası, önde dışa dönük dizüstü (jenerik 2×2 katılımcı kutusu, yüz/logo yok). Ağız açık:
 * konuşuyor. `bare` değilse arkada sönük katılımcı kutuları. Saha kareleri `art/mute-art.ts`.
 */
function mute(bare = false): Bust {
  const p = new Pix(BUST_W, BUST_H);
  const GREY: Ramp = ['#5d6370', '#9aa1ad', '#c9ced6', '#e6e9ee'];
  const BORDO: Ramp = ['#3a0c12', '#6e1a24', '#9a2a34', '#c4505a'];
  const SET: Ramp = ['#0f1116', '#1d2029', '#2c303c', '#454a5a'];
  const LIVE = '#5be37d';
  if (!bare) {
    // arkada sönük katılımcı kutuları (toplantı ızgarası), biri konuşan yeşil kenarlı
    const tile = p.region(SHADOWPPL, { flat: true });
    for (const [x, y] of [
      [1, 4],
      [1, 18],
      [51, 4],
      [51, 18],
    ] as [number, number][])
      p.rect(tile, x, y, 12, 11);
    p.line(LIVE, 51, 4, 62, 4).line(LIVE, 51, 14, 62, 14).line(LIVE, 51, 4, 51, 14).line(LIVE, 62, 4, 62, 14);
  }
  torso(p, GREY);
  // sıvalı kol kıvrımları (omuz altı, iki yanda)
  const cuff = p.region(WHITE);
  p.rect(cuff, 1, 64, 7, 3).rect(cuff, 56, 64, 7, 3);
  // açık yaka: boyunda ten, iki yaka ucu
  const vneck = p.region(['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'], { soft: true });
  p.poly(vneck, [
    [26, 48],
    [38, 48],
    [32, 57],
  ]);
  const collar = p.region(WHITE);
  p.poly(collar, [
    [24, 48],
    [30, 53],
    [27, 57],
  ]).poly(collar, [
    [40, 48],
    [34, 53],
    [37, 57],
  ]);
  // gevşek bordo kravat: düğüm yakadan aşağıda, gövde sağa kaymış
  const tie = p.region(BORDO);
  p.poly(tie, [
    [31, 55],
    [35, 55],
    [35, 58],
    [37, 66],
    [34, 69],
    [32, 66],
    [33, 58],
  ]);
  // göğüs cebi + kayıt noktası (parlar)
  p.line('#9aa1ad', 41, 57, 48, 57).line('#9aa1ad', 48, 57, 48, 61);
  p.dots('#ff3b4a', [
    [44, 59],
    [45, 59],
  ]).dots('#ff9aa2', [[44, 58]]);
  head(p, SKIN);
  browShade(p, SHADE_SK, 25, 19);
  // kel tepe parlaması + kısa yan saç (kulaklığın üstünde)
  p.dots('#fff1dd', [
    [26, 15],
    [27, 14],
    [28, 14],
  ]);
  const side = p.region(DARKHAIR);
  p.rect(side, 18, 20, 3, 5).rect(side, 43, 20, 3, 5);
  // gözler: camın ardında sıkılmış, yarı kapalı, kaş düz ve çatık
  const lens = p.region(['#6f9ab4', '#9fc3d6', '#9fc3d6', '#e8f4ff'], { flat: true });
  p.rect(lens, 22, 26, 7, 5).rect(lens, 35, 26, 7, 5);
  p.dots('#f4f1e8', [
    [24, 29],
    [25, 29],
    [26, 29],
    [37, 29],
    [38, 29],
    [39, 29],
  ]);
  p.dots('#15171c', [
    [26, 29],
    [39, 29],
  ]);
  p.line('#4a3a3a', 23, 28, 28, 28).line('#4a3a3a', 36, 28, 41, 28); // ağır göz kapağı
  p.dots('#e8f4ff', [
    [23, 27],
    [24, 27],
    [36, 27],
    [37, 27],
  ]);
  // kalın siyah çerçeve (2 px üst)
  for (const x0 of [21, 34]) {
    p.line('#15171c', x0, 25, x0 + 8, 25).line('#15171c', x0, 26, x0 + 8, 26);
    p.line('#15171c', x0, 31, x0 + 8, 31)
      .line('#15171c', x0, 25, x0, 31)
      .line('#15171c', x0 + 8, 25, x0 + 8, 31);
  }
  p.line('#15171c', 30, 27, 33, 27);
  p.line('#241d26', 21, 23, 28, 24).line('#241d26', 43, 23, 36, 24);
  nose(p, '#a8604a');
  // ağız: açık, konuşuyor (susmaz)
  const mouth = p.region(['#2a0c10', '#4a1a1a', '#4a1a1a', '#6e2a2a'], { flat: true });
  p.rect(mouth, 30, 39, 7, 3);
  p.line('#f4f1e8', 30, 39, 36, 39);
  // kulaklık: kafa bandı + iki kulak yastığı + mikrofon kolu
  const set = p.region(SET);
  p.shape(set, (x, y) => {
    const d = ((x - 32) / 14.6) ** 2 + ((y - 26) / 16) ** 2;
    return d >= 0.74 && d <= 1.16 && y < 24;
  });
  p.ellipse(set, 18, 29, 3.6, 5).ellipse(set, 46, 29, 3.6, 5);
  p.dots(LIVE, [
    [17, 28],
    [17, 29],
  ]);
  p.line('#2c303c', 19, 34, 23, 38).line('#2c303c', 23, 38, 26, 40).line('#454a5a', 20, 34, 24, 38);
  const mic = p.region(SET);
  p.rect(mic, 25, 39, 4, 3);
  p.dot(26, 40, '#454a5a');
  // önde dışa dönük dizüstü: kapakta 2×2 katılımcı kutusu, biri konuşan
  const lap = p.region(STEEL, { flat: true });
  p.rect(lap, 14, 63, 36, 9);
  const scr = p.region(['#0b0d14', '#141824', '#141824', '#262d40'], { flat: true });
  p.rect(scr, 16, 65, 32, 7);
  const T = ['#3d6a8a', '#6a5a8a', '#4a7a5a', '#8a6a4a'];
  T.forEach((c, i) => {
    const tx = 17 + (i % 2) * 15,
      ty = 66 + Math.floor(i / 2) * 4;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 14; x++) p.dot(tx + x, ty + y, c);
  });
  p.line(LIVE, 32, 66, 45, 66).line(LIVE, 32, 66, 32, 68).line(LIVE, 45, 66, 45, 68);
  return {
    canvas: p.render(LIVE),
    eyes: [
      [25, 29],
      [38, 29],
    ],
  };
}

const ART: Record<string, (bare: boolean) => Bust> = {
  gm: () => gm(),
  m55,
  kuyruk: (bare) => kuyruk(bare),
  can,
  bedo,
  // Yönetim Kurulu (Fazla Mesai finali): GM varyantları; bağlantı Engineer'da
  gmk1: () => gm(KURUL[0]),
  gmk2: () => gm(KURUL[1]),
  gmk3: () => gm(KURUL[2]),
  // Sizi Ararız (Survivor 18:00 finali, ADR 0022): VS kartı `bossBust('sizi', true)`
  sizi: (bare) => sizi(bare),
  // Mute Bey (T31a, Survivor öğle boss'u): VS kartı `bossBust('mute', true)`; bağlantı Engineer'da
  mute: (bare) => mute(bare),
};

/** Boss büstü (yoksa null → UIScene eski portreye düşer). `bare`: arka plan figürleri olmadan (VS girişi). */
export function bossBust(type: string, bare = false): Bust | null {
  return ART[type]?.(bare) ?? null;
}

/** Büstün tuvali: ince piksel sayfadan (`boss_bust`, art/boss-pages.ts); sayfada yoksa (kurul üyeleri) kodla çizilen. */
export const bossBustCanvas = (scene: Pick<Phaser.Scene, 'textures'>, type: string, bare = false) =>
  pageCanvas(scene, BUST_PAGE, bare ? `${type}_bare` : type) ?? bossBust(type, bare)?.canvas ?? null;
