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

function gm(): Bust {
  const p = new Pix(BUST_W, BUST_H);
  torso(p, SUIT);
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [32, 64],
  ]);
  const tie = p.region(GOLD);
  p.poly(tie, [
    [30, 51],
    [34, 51],
    [33, 54],
    [35, 66],
    [32, 70],
    [29, 66],
    [31, 54],
  ]);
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
  const pocket = p.region(RED, { flat: true });
  p.poly(pocket, [
    [44, 60],
    [50, 60],
    [48, 63],
    [46, 62],
  ]);
  head(p, SKIN);
  const hair = p.region(SILVER);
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
  // çene gölgesi
  p.line('#a8604a', 27, 43, 37, 43);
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
    canvas: p.render(),
    eyes: [
      [23, 27],
      [36, 27],
    ],
  };
}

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
  // kel tepe parlaması + yan saçlar
  p.dots('#fff1dd', [
    [27, 14],
    [28, 13],
    [29, 13],
    [30, 13],
  ]);
  const side = p.region(DARKHAIR);
  p.rect(side, 18, 22, 3, 8).rect(side, 43, 22, 3, 8);
  const eyes = angryEyes(p, '#241d26');
  // ince gözlük çerçevesi (camlar boş)
  p.line('#15171c', 22, 27, 29, 27)
    .line('#15171c', 22, 31, 29, 31)
    .line('#15171c', 22, 27, 22, 31)
    .line('#15171c', 29, 27, 29, 31);
  p.line('#15171c', 35, 27, 42, 27)
    .line('#15171c', 35, 31, 42, 31)
    .line('#15171c', 35, 27, 35, 31)
    .line('#15171c', 42, 27, 42, 31);
  p.line('#15171c', 30, 28, 34, 28);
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
  // ter damlası
  p.dots('#bfe8ff', [
    [46, 21],
    [46, 22],
    [45, 23],
    [46, 23],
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
  return { canvas: p.render(), eyes };
}

/**
 * Yemekhane Kuyruğu'nun başı: kebapçı usta (Cenk 2026-11-30: "şişko, pos bıyıklı, tam bir amca; elinde döner
 * bıçağı"). Beyaz aşçı ceketi ve kep, kırmızı boyun mendili, göbek, gür pos bıyık, al yanaklar, havada uzun
 * döner bıçağı; arkada sıra bekleyen kuyruk.
 */
function kuyruk(): Bust {
  const p = new Pix(BUST_W, BUST_H);
  // arkada kuyruk: koyu baş siluetleri
  const ppl = p.region(SHADOWPPL);
  for (const [x, y, r] of [
    [5, 34, 6],
    [59, 36, 6],
    [10, 25, 5],
    [56, 27, 5],
  ] as [number, number, number][]) {
    p.ellipse(ppl, x, y, r, r + 1);
    p.rect(ppl, x - r - 1, y + r, r * 2 + 2, 30);
  }
  // gövde: geniş omuzlar + göbek (beyaz aşçı ceketi)
  const coat = p.region(WHITE);
  p.poly(coat, [
    [0, 72],
    [2, 58],
    [10, 50],
    [24, 47],
    [40, 47],
    [54, 50],
    [62, 58],
    [64, 72],
  ]);
  p.ellipse(coat, 32, 68, 25, 11); // göbek
  // ceket düğmeleri (çift sıra)
  p.dots('#9aa0ab', [
    [27, 55],
    [37, 55],
    [27, 61],
    [37, 61],
    [27, 67],
    [37, 67],
  ]);
  // boyun: kalın, iki katlı çene
  const neck = p.region(SKIN);
  p.rect(neck, 25, 40, 14, 9);
  // kırmızı boyun mendili (düğüm önde)
  const scarf = p.region(RED);
  p.poly(scarf, [
    [22, 47],
    [42, 47],
    [38, 52],
    [26, 52],
  ]);
  p.ellipse(scarf, 32, 53, 3, 3);
  // geniş, yuvarlak yüz + gıdı
  const ears = p.region(SKIN);
  p.ellipse(ears, 17, 29, 3, 4).ellipse(ears, 47, 29, 3, 4);
  const face = p.region(SKIN);
  p.ellipse(face, 32, 28, 15, 15);
  p.ellipse(face, 32, 41, 11, 5); // gıdı
  // beyaz kep (kısa, düz üstlü)
  const cap = p.region(WHITE);
  p.rect(cap, 18, 8, 28, 8).ellipse(cap, 32, 9, 14, 4);
  p.line('#c8ccd4', 18, 15, 45, 15);
  const eyes = angryEyes(p, '#2a1d18');
  // iri burun
  const nz = p.region(SKIN);
  p.ellipse(nz, 32, 31, 3, 3);
  nose(p, '#a8604a');
  // al yanaklar
  p.dots('#e8846a', [
    [22, 33],
    [23, 33],
    [41, 33],
    [42, 33],
    [22, 34],
    [42, 34],
  ]);
  // gür pos bıyık: kalın, uçları aşağı sarkık
  const must = p.region(DARKHAIR);
  p.ellipse(must, 32, 36, 10, 3);
  p.rect(must, 21, 36, 3, 5).rect(must, 40, 36, 3, 5);
  // bıyığın altında bağıran ağız
  const mouth = p.region(['#2a0a10', '#4a0f1a', '#6e1a26', '#8e2433'], { flat: true });
  p.ellipse(mouth, 32, 41, 4, 2);
  p.dots('#f4f1e8', [
    [30, 40],
    [34, 40],
  ]);
  // havaya kalkmış uzun döner bıçağı (sağ elde): geniş çelik, parlak ağız, ahşap sap
  const blade = p.region(SILVER);
  p.poly(blade, [
    [49, 4],
    [55, 7],
    [55, 40],
    [49, 40],
  ]);
  p.line('#ffffff', 49, 6, 49, 39); // keskin ağız parıltısı
  const handle = p.region(['#2a1608', '#4a2a12', '#6e4220', '#8e5a30']);
  p.rect(handle, 50, 40, 4, 8);
  p.dots('#d4b060', [
    [51, 42],
    [51, 45],
  ]); // perçin
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 49, 5, 4);
  return { canvas: p.render(), eyes };
}

/** Performans Müdürü (eski Çan Eğrisi): İK, topuz, zincirli gözlük, mor blazer, 3 yıldızlı form + kırmızı kalem */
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
  p.dots('#ffffff', [
    [23, 27],
    [36, 27],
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
  // kırmızı kalem (sol el, çapraz)
  const pen = p.region(RED);
  p.poly(pen, [
    [10, 66],
    [12, 68],
    [22, 54],
    [20, 52],
  ]);
  p.dots('#15171c', [
    [21, 52],
    [22, 52],
  ]);
  const hand = p.region(SKIN_W);
  p.ellipse(hand, 13, 64, 3, 3);
  return {
    canvas: p.render(),
    eyes: [
      [23, 27],
      [36, 27],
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
  p.dots('#16203a', [
    [44, 55],
    [46, 55],
  ]);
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
  const eyes: [number, number][] = [];
  for (let x = 24; x <= 29; x++) eyes.push([x, 22], [x, 23]);
  for (let x = 35; x <= 40; x++) eyes.push([x, 22], [x, 23]);
  p.dots('#2fd0ff', eyes);
  p.dots('#d8f7ff', [
    [25, 22],
    [26, 22],
    [36, 22],
    [37, 22],
  ]);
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
  return { canvas: p.render(), eyes };
}

const ART: Record<string, () => Bust> = { gm, m55, kuyruk, can, bedo };

/** Boss büstü (yoksa null → UIScene eski portreye düşer). */
export function bossBust(type: string): Bust | null {
  return ART[type]?.() ?? null;
}
