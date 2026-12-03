/**
 * Açılış sahnesinin tuval tarafı (veri: art/opening.ts). Katman boyama (palet t ile), bankta oturan Pınar (vitrin →
 * gri solgunlaşır ama okunur), OF!İŞ pixel logosu, vitrinde latte buharı, yağmur dokuları, şimşek kareleri ve #boot
 * kahraman şeridi (tools/make-icons.mjs → public/icons/boot-hero.png). Hepsi 1× sanat pikseli, yumuşatma kapalı.
 */
import {
  BOLT_COL,
  BOLT_H,
  BOLT_W,
  OP_FIG_H,
  OP_FIG_W,
  OP_RD,
  OP_LAYERS,
  RAIN_COL,
  RAIN_SIZE,
  bayer,
  boltMap,
  drawOpening,
  openingPalette,
  rainMap,
  type OpLayer,
  type OpeningLayout,
  type OpeningMaps,
  type Rgba,
} from '../art/opening';
import { ptext } from '../art/cutscenes.js';
import {
  HAIR,
  NAIL,
  PINK,
  PLASTIC,
  SHIRT_B,
  SKIN_W,
  TOP,
  heroBust,
  HERO_H,
  HERO_W,
  type PinarOpt,
} from './heroArt';
import { Pix, type Ramp } from './pixelkit';

const OUT = '#15171c',
  INK = '#15171c';

function canvas(w: number, h: number, into?: HTMLCanvasElement) {
  const c = into ?? document.createElement('canvas');
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}

/** İndeks haritasını paletle boya (`into` verilirse aynı tuvale; CanvasTexture yeniden kullanımı için). */
export function paintMap(map: Uint8Array, w: number, h: number, pal: Rgba[], into?: HTMLCanvasElement) {
  const { c, g } = canvas(w, h, into),
    img = g.createImageData(w, h),
    d = img.data;
  for (let i = 0; i < map.length; i++) {
    const p = pal[map[i]];
    d[i * 4] = p[0];
    d[i * 4 + 1] = p[1];
    d[i * 4 + 2] = p[2];
    d[i * 4 + 3] = p[3];
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Bütün katmanlar t paletinde (0 vitrin → 1 gri). Haritalar bir kez üretilip geçişte yeniden boyanabilir. */
export function paintOpening(L: OpeningLayout, t: number, maps: OpeningMaps = drawOpening(L)) {
  const pal = openingPalette(t);
  return Object.fromEntries(OP_LAYERS.map((k) => [k, paintMap(maps[k], L.w, L.h, pal)])) as Record<
    OpLayer,
    HTMLCanvasElement
  >;
}

/**
 * Gri hâlde büst: renk %50'ye kadar soğuk griye çekilir, açıklık korunur (yüz ve latte okunur), dış çizgi aynen.
 * t 0 → değişmez.
 */
export function muteCanvas(src: HTMLCanvasElement, t: number) {
  const { c, g } = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  if (t <= 0) return c;
  const img = g.getImageData(0, 0, c.width, c.height),
    d = img.data,
    k = 0.5 * Math.min(1, t),
    dark = 1 - 0.08 * Math.min(1, t);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i],
      gg = d[i + 1],
      b = d[i + 2];
    if (r === 0x15 && gg === 0x17 && b === 0x1c) continue;
    const y = 0.299 * r + 0.587 * gg + 0.114 * b;
    d[i] = Math.round((r + (y - 6 - r) * k) * dark);
    d[i + 1] = Math.round((gg + (y - gg) * k) * dark);
    d[i + 2] = Math.round(Math.min(255, (b + (y + 10 - b) * k) * dark));
  }
  g.putImageData(img, 0, 0);
  return c;
}

const JEANS: Ramp = ['#1f2840', '#2f3c5c', '#435684', '#5f74a6'],
  /** kucak (uyluk üstü ışığa bakar): bir ton açık; açık mavi gömlekten ayrışsın diye koyu kot (T27) */
  LAP: Ramp = ['#26304c', '#3e4f7c', '#56699a', '#7489bc'],
  BOOT: Ramp = ['#3e2414', '#5c3520', '#7a4a2a', '#9a6a44'],
  FUR: Ramp = ['#a8946e', '#cdb892', '#ecdcbc', '#fff4dc'],
  BAG: Ramp = ['#4a3420', '#6a4a2c', '#8a6a44', '#a88a60'],
  LID: Ramp = ['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff'],
  STRAP = '#7a5636',
  STRAW: Ramp = ['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'];

/** Figür ekseni (sürekli koordinat): piksel 27 ↔ 28 aynalanır. */
const AX = 28;
/** sol yarı çokgeni aynala (sürekli koordinat) */
const mir = (pts: [number, number][]) => pts.map(([x, y]) => [2 * AX - x, y] as [number, number]);
/** piksel aynası */
const mx = (x: number) => 2 * AX - 1 - x;
/** Kapak büstünün (heroArt, 64×72) başını figüre taşı: aynı tasarım, ölçek HF, eksen AX. */
const HF = 0.62;
const hb = (x: number, y: number): [number, number] => [AX + (x - 32) * HF, y * HF];
/** baş büyüdükçe beden aşağı kayar (oturuş ve oranlar aynı): gövdeden aşağısı bu kadar aşağıda çizilir */
const BODY_DY = 4;

/** Pix'e y kaydırmalı çizim (beden kısmı): aynı bölgeler, aynı dış çizgi. */
function shifted(p: Pix, dy: number) {
  const sh = (pts: [number, number][]) => pts.map(([x, y]) => [x, y + dy] as [number, number]);
  return {
    region: (r: Ramp, o?: { soft?: boolean; flat?: boolean }) => p.region(r, o),
    poly: (r: number, pts: [number, number][]) => p.poly(r, sh(pts)),
    rect: (r: number, x: number, y: number, w: number, h: number) => p.rect(r, x, y + dy, w, h),
    ellipse: (r: number, cx: number, cy: number, rx: number, ry: number) => p.ellipse(r, cx, cy + dy, rx, ry),
    shape: (r: number, f: (x: number, y: number) => boolean) => p.shape(r, (x, y) => f(x, y - dy)),
    dot: (x: number, y: number, c: string) => p.dot(x, y + dy, c),
    dots: (c: string, pts: [number, number][]) => p.dots(c, sh(pts)),
    line: (c: string, x0: number, y0: number, x1: number, y1: number) => p.line(c, x0, y0 + dy, x1, y1 + dy),
  };
}

/**
 * Bankta oturan Pınar, önden, kamera hafif yukarıda (OP_FIG_W×OP_FIG_H, eksen x 28). Baş kapaktaki büstün aynısı,
 * ölçek 0,62 (tepe y 5, çene 27; ~22 px): uzun düz siyah saç yüzü iki yandan çerçeveler ve göğse iner, tepede topuz +
 * pembe toka, ortadan ayrılmış perçem, ağır kapaklı sıkılmış gözler, pembe allık, küçük nötr ağız, aynı kulaklık.
 * Oturuş: tepe → oturak (`OP_SEAT`) ~3,2 baş; omuzlar arkalığın üst çıtasının üstünde. Kucak: uyluklar öne kısalır
 * (yatay açık yüzey, dizler hafif yana döner), dizler oturağın ön kenarında, baldırlar dik, kürklü botlar yerde.
 * Sol el ice latte'yi kucağın hemen üstünde tutar; sağ el sağ dizde. Pembe telefon ekranı kapalı, yanında bankta.
 * Bej ceket, beyaz V yaka, çapraz çanta askısı, kot. 1 px dış çizgi, ışık sol üst; yüz ve beden eksene simetrik.
 */
function seatedPinar() {
  const p = new Pix(OP_FIG_W, OP_FIG_H),
    b = shifted(p, BODY_DY);
  const both = (pts: [number, number][]) => [...pts, ...pts.map(([x, y]) => [mx(x), y] as [number, number])];
  // --- uzun siyah saç arkada (kapak büstündeki gibi başı çevreler)
  const back = p.region(HAIR);
  p.ellipse(back, ...hb(32, 25), 16 * HF, 18 * HF);
  // --- çanta: sol kalçanın yanında, oturağın üstünde (gövde ve kol onu kısmen örter)
  const bag = b.region(BAG);
  b.poly(bag, [
    [8.6, 61],
    [15.6, 61],
    [16.2, 70],
    [8, 70],
  ]);
  b.dots(BAG[0], [
    [9, 64],
    [10, 64],
    [11, 64],
    [12, 64],
    [13, 64],
    [14, 64],
  ]); // kapak
  b.dot(11, 65, '#d8b45a');
  // --- ekranı kapalı pembe telefon: sağ kalçanın yanında, oturakta yatar
  const phone = b.region(PINK, { flat: true });
  b.rect(phone, 43, 68, 6, 2);
  b.dots('#2a2030', [
    [44, 68],
    [45, 68],
    [46, 68],
    [47, 68],
  ]);
  // --- kollar (üst kol) gövdenin yanında, dirsek bel hizasında
  for (const side of [0, 1]) {
    const arm = b.region(SHIRT_B);
    const pts: [number, number][] = [
      [19, 27.5],
      [15, 29.5],
      [13.6, 35],
      [13.2, 50],
      [14, 54],
      [18.8, 54],
      [19.2, 37],
    ];
    b.poly(arm, side ? mir(pts) : pts);
    p.stripes(arm, SHIRT_B, 3, side ? 2 : 0);
  }
  // --- gövde (ceket): dar omuz, belli bel, kalça; etek ucu oturağa yayılır
  const half: [number, number][] = [
    [AX, 26.5],
    [21, 26.5],
    [17.5, 29],
    [18.6, 40],
    [20, 50],
    [18.6, 58],
    [16.4, 66],
    [15.6, 70.5],
    [AX, 70.5],
  ];
  const body = b.region(SHIRT_B);
  b.poly(body, [...half, ...mir(half).reverse()]);
  p.stripes(body, SHIRT_B, 3, 1);
  // önü açık gömlek: ortada beyaz tişört (yuvarlak yaka) kemere kadar; iki yanda yaka kanatları (ikondaki gibi)
  const top = b.region(TOP);
  b.poly(top, [
    [23.4, 26.5],
    [32.6, 26.5],
    [31.6, 56],
    [24.4, 56],
  ]);
  for (const side of [0, 1]) {
    const collar = b.region(SHIRT_B);
    const pts: [number, number][] = [
      [19.6, 27],
      [23.6, 26.5],
      [25.4, 33],
      [22.4, 34],
    ];
    b.poly(collar, side ? mir(pts) : pts);
  }
  b.dot(33, 50, '#ffffff'); // gömlek düğmesi
  const hips = b.region(JEANS);
  b.poly(hips, [
    [23.6, 56],
    [32.4, 56],
    [34.4, 64],
    [21.6, 64],
  ]);
  b.rect(b.region(['#2a1e16', '#3e2c1e', '#5a4028', '#7a5a38'], { flat: true }), 24, 56, 8, 1); // kemer
  b.dot(27, 56, '#d8b45a');
  // çapraz çanta askısı (kapaktaki renk, 2 px): sağ omuzdan sol kalçadaki çantaya
  b.line(STRAP, 36, 28, 14, 61).line(STRAP, 37, 28, 15, 61);
  // --- boyun, uzun saçın önden inen iki tutamı (göğse kadar), baş
  const neck = p.region(SKIN_W);
  p.rect(neck, 25, 24, 6, 9);
  for (const side of [0, 1]) {
    const lock = p.region(HAIR);
    const pts: [number, number][] = [
      [18, 17],
      [22.2, 17],
      [22.4, 30],
      [22.8, 42],
      [21, 46],
      [18.6, 43],
      [18, 31],
    ];
    p.poly(lock, side ? mir(pts) : pts);
  }
  const face = p.region(SKIN_W);
  p.ellipse(face, ...hb(32, 26), 13 * HF, 15 * HF);
  p.poly(face, [hb(19, 26), hb(45, 26), hb(43, 38), hb(37, 44), hb(27, 44), hb(21, 38)]);
  // perçem + topuz (kapaktaki biçim): ortadan ayrılıp alna iner
  const bangs = p.region(HAIR);
  p.poly(bangs, [
    hb(18, 26),
    hb(19, 15),
    hb(25, 9),
    hb(33, 8),
    hb(41, 10),
    hb(46, 16),
    hb(46, 26),
    hb(43, 19),
    hb(35, 15),
    hb(27, 18),
    hb(22, 23),
  ]);
  p.ellipse(bangs, ...hb(32, 5), 6.6 * HF, 5.4 * HF);
  p.dots(
    '#ff5d8f',
    both([
      [25, 6],
      [26, 6],
    ]),
  ); // pembe toka
  // yüz: düz kaşlar, ağır kapaklı gözler (kalın üst kirpik, tek sıra ak + iris), burun, allık, küçük nötr ağız
  p.dots(
    '#1d1a22',
    both([
      [22, 15],
      [23, 15],
      [24, 15],
      [25, 15],
    ]),
  );
  p.dots(
    INK,
    both([
      [22, 17],
      [23, 17],
      [24, 17],
      [25, 17],
    ]),
  );
  p.dots(
    '#f4f1e8',
    both([
      [22, 18],
      [25, 18],
    ]),
  );
  p.dots(
    '#3a2a24',
    both([
      [23, 18],
      [24, 18],
    ]),
  );
  p.dots('#c27a5c', [
    [28, 20],
    [28, 21],
    [27, 22],
  ]);
  p.dots(
    '#f2908a',
    both([
      [22, 22],
      [23, 22],
    ]),
  );
  p.dots('#c0645a', [
    [27, 24],
    [28, 24],
  ]);
  // kafaüstü pembe kulaklık (kapaktaki bant ve kap oranı)
  const band = p.region(PINK);
  p.shape(band, (x, y) => {
    const d = ((x - AX) / (15.5 * HF)) ** 2 + ((y - 25 * HF) / (17.5 * HF)) ** 2;
    return d <= 1 && d >= 0.66 && y < 27 * HF;
  });
  p.line('#ffd0e2', 21, 7, 24, 5); // bant parıltısı
  for (const cx of [17, 47]) {
    const cup = p.region(PINK);
    p.ellipse(cup, ...hb(cx, 29), 4 * HF, 6 * HF);
    const pad = p.region(['#5a2a3e', '#8e3a5a', '#b04a72', '#d26a90'], { flat: true });
    p.rect(pad, cx < 32 ? 20 : 35, 15, 1, 6);
  }
  p.dots(
    '#ffd0e2',
    both([
      [17, 15],
      [17, 16],
    ]),
  ); // yastık parıltısı
  // --- kucak: uyluklar öne kısalır ama dolgun: kalçada (oturakta) geniş, dize doğru daralır; üstleri silindir gibi
  // ışıktan gölgeye. Dizler birlikte hafifçe sağa döner (SH): uyluklar çapraz iner, "oturuyor" der; baldırlar dik.
  const SH = 5,
    y0 = 61,
    y1 = 79,
    seam = (y: number) => Math.round(AX - 0.5 + (SH * (y - y0)) / (y1 - y0));
  for (const [i, cx] of [22 + SH, 2 * AX - 22 + SH].entries()) {
    const k = Math.round(cx);
    const leg = b.region(JEANS, { flat: true });
    const hw = (y: number) => {
      if (y < 83) return 5.2 - (y - 78) * 0.22; // diz altı: uyluk genişliğinden baldıra
      const t = (y - 83) / 18;
      return 4.1 + 0.4 * Math.sin(Math.min(1, t * 2.2) * Math.PI) - 0.6 * t;
    };
    b.shape(leg, (x, y) => y >= 78 && y <= 101 && Math.abs(x - cx) <= hw(y));
    const L = (y: number) => Math.round(cx - hw(y + 0.5) + 0.5),
      R = (y: number) => Math.round(cx + hw(y + 0.5) - 0.5);
    for (let y = 81; y < 101; y++) {
      b.dot(L(y), y, JEANS[3]);
      b.dot(R(y), y, JEANS[1]);
    }
    // dizin altında bir iki piksellik kumaş kırışığı
    b.dots(JEANS[1], [
      [k, 83],
      [k + 1, 83],
      [k - 1, 85],
    ]);
    // bot: tek parça; konç bileğe doğru hafif daralır, ayak öne ve dizlerin dönüklüğüyle sağa açılır (sağ ayak
    // biraz daha). İnce kürk şerit, bilekte hafif kıvrım, burunda ışık, açık renk taban zemine oturur.
    const toe = 0.6 + i * 0.8;
    const bl = (y: number) =>
        y < 108 ? cx - 4.1 + (y - 100) * 0.05 : cx - 3.7 - 0.9 * Math.min(1, (y - 108) / 5),
      br = (y: number) =>
        y < 108 ? cx + 4.1 - (y - 100) * 0.05 : cx + 3.7 + (1.1 + toe) * Math.min(1, (y - 108) / 5);
    const boot = b.region(BOOT);
    b.shape(boot, (x, y) => {
      if (y < 100 || y > 116.5) return false;
      const cut = y > 115.4 ? 0.8 : 0;
      return x >= bl(y) + cut && x <= br(y) - cut;
    });
    const fur = b.region(FUR, { soft: true });
    b.shape(fur, (x, y) => y >= 99 && y < 101 && Math.abs(x - cx) <= 4.6);
    b.dots(FUR[1], [
      [k - 3, 101],
      [k + 1, 101],
    ]); // kürkün tüylü alt kenarı
    b.dots(BOOT[1], [
      [k - 1, 109],
      [k, 109],
    ]); // bilek kıvrımı
    b.dots(BOOT[3], [
      [k - 2, 112],
      [k - 1, 112],
      [k, 112],
      [k - 2, 113],
    ]); // burun ışığı
    const sl = Math.round(bl(116) + 0.8 + 0.5),
      sr = Math.round(br(116) - 0.8 - 0.5);
    for (let x = sl; x <= sr; x++) b.dot(x, 116, '#c9b08a');
    b.line('#2a1810', sl, 117, sr, 117);
  }
  for (const [a, bb, a2, b2] of [
    [15.4, AX, 17.2 + SH, AX + SH],
    [AX, 2 * AX - 15.4, AX + SH, 2 * AX - 17.2 + SH],
  ]) {
    const thigh = b.region(LAP, { flat: true, soft: true });
    b.poly(thigh, [
      [a, y0],
      [bb, y0],
      [b2, y1],
      [a2, y1],
    ]);
    // dizin önü uyluğun devamı: aynı kumaş, alt kenarı hafif yuvarlak (ayrı top değil)
    b.ellipse(thigh, (a2 + b2) / 2, y1 - 0.4, (b2 - a2) / 2 - 0.3, 2.4);
    // silindir gölgesi: sırt çizgisi (ışık sol üstten, sırt hafif solda) açık, iç ve dış yanlar koyu; kalça
    // tarafı ceketin altında bir ton koyu
    for (let y = y0; y < y1; y++) {
      const u = (y - y0) / (y1 - y0),
        l = a + (a2 - a) * u,
        r = bb + (b2 - bb) * u,
        ridge = l + (r - l) * 0.38,
        hw = (r - l) / 2;
      for (let x = Math.ceil(l - 0.5); x <= Math.floor(r - 0.5); x++) {
        const d = (x + 0.5 - ridge) / hw;
        let tone = d < -0.55 ? 2 : d < 0.2 ? 3 : d < 0.75 ? 2 : 1;
        if (u < 0.12) tone = Math.max(1, tone - 1);
        b.dot(x, y, LAP[tone]);
      }
    }
  }
  for (let x = 17; x < 39; x++) b.dot(x, y0, LAP[1]); // kalça kıvrımı: ceketin gölgesinde
  for (let y = y0 + 1; y < y1; y++) b.dot(seam(y), y, LAP[0]); // iki uyluk arası
  for (const cx of [22 + SH, 2 * AX - 22 + SH]) {
    // diz: üstünde hafif ışık; kumaş dizin altında baldıra kıvrılır (sağ altta bir sıra gölge)
    const k = Math.round(cx);
    b.dots(LAP[3], [
      [k - 2, 77],
      [k - 1, 77],
      [k, 77],
    ]);
    b.dots(JEANS[1], [
      [k + 1, 81],
      [k + 2, 81],
      [k + 3, 80],
    ]);
  }
  // --- sağ kol: dirsekten sağ dizine iner, el dizin üstünde
  const foreR = b.region(SHIRT_B);
  b.poly(foreR, [
    [42.8, 50],
    [37.6, 50],
    [36, 74],
    [41, 75],
  ]);
  p.stripes(foreR, SHIRT_B, 3, 2);
  const handR = b.region(SKIN_W);
  b.ellipse(handR, 38.8, 76.4, 2.7, 2.2);
  // --- ice latte: sol el kucağın hemen üstünde tutar (pipet, kapak, buz, katmanlı kahve)
  const foreL = b.region(SHIRT_B);
  b.poly(foreL, [
    [13.4, 50],
    [18.6, 50],
    [21, 58],
    [16.4, 61],
  ]);
  const straw = b.region(STRAW, { flat: true });
  b.rect(straw, 24, 37, 1, 9);
  b.rect(straw, 25, 36, 2, 1);
  const cup = b.region(PLASTIC);
  b.poly(cup, [
    [17, 46],
    [28, 46],
    [27, 61],
    [18, 61],
  ]);
  const lid = b.region(LID);
  b.rect(lid, 16, 45, 13, 1);
  b.rect(lid, 17, 44, 11, 1);
  b.rect(lid, 19, 43, 7, 1);
  for (let y = 47; y < 60; y++)
    for (let x = 19; x < 26 + (y < 54 ? 1 : 0); x++)
      b.dot(x, y, y < 49 ? '#6e3e22' : y < 52 ? '#8a5432' : y < 55 ? '#c08a5e' : '#f1e6d0');
  b.dots('#e6f6ff', [
    [21, 50],
    [22, 50],
    [24, 53],
    [20, 56],
  ]); // buz
  b.dots('#ffffff', [
    [18, 47],
    [18, 48],
    [18, 49],
    [18, 50],
  ]); // camda ışık
  const handL = b.region(SKIN_W);
  b.ellipse(handL, 18.2, 57.6, 2.6, 2.6);
  b.dots(SKIN_W[2], [
    [20, 56],
    [21, 56],
    [20, 58],
    [21, 58],
  ]); // parmaklar bardağın önünde
  b.dot(22, 56, NAIL); // pembe oje
  return p.render();
}

/** Açılış: bankta oturan Pınar (OP_FIG_W×OP_FIG_H), t ile solgunlaşır (0 vitrin → 1 gri). */
export function openingPinar(t: number) {
  return muteCanvas(seatedPinar(), t);
}

export type ReaderState = 'red' | 'amber' | 'green';
const STEEL: Ramp = ['#5d6478', '#7d879c', '#aeb7c8', '#dde3ec'];
/**
 * Okuyuculu turnike (OP_RD.w×OP_RD.h): üstte iri okuyucu kafası (paslanmaz çerçeve, koyu cam, temassız dalga işareti),
 * altında boydan boya LED şeridi, paslanmaz dolap, banka doğru uzanan kol, taban plakası. `red` bekler, `amber` kart
 * yaklaştı, `green` okundu: LED yeşil, kol aşağı iner (geçiş açık). Işık sol üst, 1 px dış çizgi.
 */
export function readerSprite(state: ReaderState) {
  const { w, h, head } = OP_RD,
    p = new Pix(w, h);
  const cab = p.region(STEEL);
  p.rect(cab, 4, head, 8, h - head - 2);
  const base = p.region(STEEL);
  p.rect(base, 3, h - 2, 10, 2);
  const arm = p.region(STEEL, { flat: true });
  if (state === 'green') p.rect(arm, 2, head + 9, 2, 12);
  else p.rect(arm, 0, head + 9, 4, 2);
  // okuyucu kafası: izleyiciye eğik plaka
  const hd = p.region(STEEL);
  p.rect(hd, 1, 0, 14, head);
  for (let y = 2; y < head - 2; y++) for (let x = 3; x <= 12; x++) p.dot(x, y, '#1b1d26');
  p.dots('#cfd6e4', [
    [4, 4],
    [4, 5],
    [6, 3],
    [6, 4],
    [6, 5],
    [6, 6],
    [8, 2],
    [9, 3],
    [9, 4],
    [9, 5],
    [9, 6],
    [8, 7],
    [11, 3],
    [11, 4],
    [11, 5],
    [11, 6],
  ]); // · ) ) )
  // LED şeridi: dolabın tepesinde, boydan boya (durumun rengi)
  const led = { red: '#ff5d73', amber: '#ffb347', green: '#5be0a3' }[state];
  for (let x = 4; x <= 11; x++) {
    p.dot(x, head, led);
    p.dot(x, head + 1, led);
  }
  p.line('#dde3ec', 5, head + 3, 5, h - 4); // dolabın ışıklı kenarı
  return p.render();
}
/** Okuyucunun üstünde yazısız aşağı ok (9×8, sarı, dış çizgili): hedef ilk bakışta belli olsun; sahne zıplatır. */
export function readerArrow() {
  const p = new Pix(9, 8);
  const r = p.region(['#c99a1e', '#f0bf2a', '#ffd84d', '#fff1a8'], { flat: true });
  p.rect(r, 3, 0, 3, 3);
  p.poly(r, [
    [1, 3],
    [8, 3],
    [4.5, 7],
  ]);
  p.dots('#fff1a8', [
    [3, 0],
    [3, 1],
    [2, 3],
  ]);
  return p.render();
}

/** OF!İŞ pixel logosu (72×38): 4× harf, 1 px dış çizgi, 3 px koyu gölge, her harf pikselinin üst satırı ışık. */
export const LOGO_W = 72,
  LOGO_H = 38;
export function openingLogo(t = 0, text = 'OF!İŞ') {
  const { c, g } = canvas(LOGO_W, LOGO_H),
    s = 4,
    x = 3,
    y = 9;
  const fill = t > 0.5 ? '#ecc84e' : '#ffd84d',
    hi = t > 0.5 ? '#f6e6a0' : '#fff1a8';
  // gölge + dış çizgi: metni çizgi renginde kaydırarak bas
  for (let dy = -1; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) ptext(g, text, x + dx, y + dy, OUT, s);
  ptext(g, text, x, y, fill, s);
  // ışık: her dolu bloğun en üst satırı (sol üstten)
  const img = g.getImageData(0, 0, LOGO_W, LOGO_H),
    d = img.data,
    at = (xx: number, yy: number) => (yy * LOGO_W + xx) * 4;
  const isFill = (xx: number, yy: number) =>
    yy >= 0 && d[at(xx, yy)] === parseInt(fill.slice(1, 3), 16) && d[at(xx, yy) + 3] > 0;
  const hiRgb = [1, 3, 5].map((o) => parseInt(hi.slice(o, o + 2), 16));
  const mark: number[] = [];
  for (let yy = 0; yy < LOGO_H; yy++)
    for (let xx = 0; xx < LOGO_W; xx++) if (isFill(xx, yy) && !isFill(xx, yy - 1)) mark.push(at(xx, yy));
  for (const k of mark) [d[k], d[k + 1], d[k + 2]] = hiRgb;
  g.putImageData(img, 0, 0);
  return c;
}

/** Vitrinde ice latte buharı (broşür yalanı: buzlu kahve tütmez). 3 kare, 7×10; büstte `L.steam` noktasına. */
export function steamFrames() {
  const PTS: [number, number][][] = [
    [
      [3, 9],
      [2, 8],
      [2, 7],
      [3, 6],
      [4, 5],
      [4, 4],
      [3, 3],
      [2, 1],
    ],
    [
      [3, 9],
      [4, 8],
      [4, 7],
      [3, 6],
      [2, 5],
      [2, 4],
      [3, 3],
      [4, 2],
      [4, 0],
    ],
    [
      [2, 9],
      [2, 8],
      [3, 7],
      [4, 6],
      [4, 5],
      [3, 4],
      [2, 3],
      [2, 2],
    ],
  ];
  return PTS.map((pts) => {
    const { c, g } = canvas(7, 10);
    pts.forEach(([x, y], i) => {
      g.fillStyle = i < 3 ? '#ffffff' : '#e4f6ff';
      g.fillRect(x, y, 1, 1);
    });
    return c;
  });
}

const hex = (h: string): Rgba => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
  255,
];
/** Döşenebilir 64×64 yağmur (TileSprite): `near` ön, `far` arka; ikisi farklı hızda kayar. */
export function rainTexture(kind: 'near' | 'far') {
  const [head, body] = RAIN_COL[kind];
  return paintMap(rainMap(kind), RAIN_SIZE, RAIN_SIZE, [[0, 0, 0, 0], hex(head), hex(body)]);
}
/** Şimşek karesi (0 öncü, 1 tam, 2 iz), 28×96. Sonra tek kare tam ekran OP_FLASH. */
export function boltTexture(frame: 0 | 1 | 2) {
  return paintMap(boltMap(frame), BOLT_W, BOLT_H, [[0, 0, 0, 0], ...BOLT_COL.map(hex)]);
}

// --- #boot kahraman şeridi: çerçevesiz, sarı fonla kaynaşır; metinsiz yükleme çubuğu sahnenin tezgâhında ---
/**
 * 112×132 kare: telefonda 3 CSS px ölçekte genişliğin ~%84'ü (402 → 336). Logo ayrı şerit (`bootLogoSheet`,
 * "OF!" → "OF!İŞ"), aynı ölçekte kahramanın hemen üstüne.
 */
export const BOOT_W = 112,
  BOOT_H = 132,
  BOOT_FRAMES = 6;
/** tezgâhtaki boş yuva: CSS dolgu çubuğu buraya (sanat pikseli, kare içi) */
export const BOOT_BAR = { x: 6, y: 119, w: 100, h: 4 };
const BOOT_SIP: PinarOpt[] = [
  {},
  { sip: true, level: 0.9 },
  { sip: true, level: 0.65 },
  { sip: true, level: 0.4 },
  { sip: true, level: 0.15 },
  { level: 0.15 },
];

/** Tek kare (i: 0..5), saydam zemin. Broşür baskısı gibi tek renk ailesi: sarı-turuncu siluet, fazla parlak güneş. */
export function bootHeroFrame(i: number) {
  const { c, g } = canvas(BOOT_W, BOOT_H);
  const px = (col: string, x: number, y: number, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const base = 116; // kule ve siluet tabanı (tezgâhın üst kenarı)
  // fazla parlak güneş: disk + iç halka dolu, dış halka damalı
  const sx = 19,
    sy = 19;
  for (let y = -17; y <= 17; y++)
    for (let x = -17; x <= 17; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= 9) px('#fffbe6', sx + x, sy + y);
      else if (d <= 12) px('#fff3a0', sx + x, sy + y);
      else if (d <= 17 && bayer(x, y) < (17 - d) / 6) px('#fff3a0', sx + x, sy + y);
    }
  // uzak siluet: kenarlara doğru damalı söner (sarı fona karışır)
  const fade = (x: number, y: number) => {
    const e = Math.min(x, BOOT_W - 1 - x) / 14;
    return e >= 1 || (e > 0 && bayer(x, y) < e);
  };
  let s = 977;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let x = 0; x < BOOT_W;) {
    const bw = 6 + Math.floor(r() * 8),
      top = 78 + Math.floor(r() * 22);
    for (let xx = x; xx < Math.min(x + bw, BOOT_W); xx++)
      for (let y = top; y < base; y++)
        if (fade(xx, y)) px(xx === x || y === top ? '#f7c94a' : '#f2b93a', xx, y);
    x += bw + 1 + Math.floor(r() * 3);
  }
  // kardeş kule (sol) ve Kartal Yuvası (sağ): ön yüz turuncu, sol kenar ışık, yan yüz gölge, dış çizgi
  const tower = (x0: number, fx: number, x1: number, top: number, eagle: boolean) => {
    px(OUT, x0 - 1, top - 1, x1 - x0 + 3, base + 1 - top);
    px('#e6a23c', x0, top, fx - x0 + 1, base - top);
    px('#c97f24', fx + 1, top, x1 - fx, base - top);
    px('#ffd06a', x0, top, 1, base - top);
    px('#ffd06a', x0, top, fx - x0 + 1, 1);
    for (let y = top + 5; y < base - 4; y += 4) {
      px('#c97f24', x0 + 1, y, fx - x0, 1);
      for (let x = x0 + 2; x + 2 <= fx; x += 4) px('#ffe98a', x, y + 1, 3, 2);
    }
    // broşür parıltısı: çapraz şerit
    for (let x = x0 + 1; x <= fx; x++)
      for (let y = top + 1; y < base; y++) {
        const d = x - x0 + (y - top) * 0.5;
        if (d > 10 && d < 13) px('#fff6d0', x, y);
      }
    if (eagle) {
      ['100010001', '110111011', '011111110', '001111100', '000101000'].forEach((row, j) => {
        for (let k = 0; k < 9; k++)
          if (row[k] === '1') px(j ? '#fff1a8' : '#ffffff', x0 + 6 + k, top + 4 + j);
      });
      px(OUT, x0 + 3, top - 9, 3, 9);
      px('#ffd06a', x0 + 4, top - 8, 1, 8);
      px('#ff5d73', x0 + 4, top - 9, 1, 1);
    }
  };
  tower(8, 24, 28, 58, false);
  tower(80, 100, 105, 16, true);
  // Pınar (latte içer), alt kesimi tezgâhın arkasında
  const bust = heroBust('pinar', { look: 'headphones', ...BOOT_SIP[i % BOOT_FRAMES] }).canvas;
  g.drawImage(bust, Math.round((BOOT_W - HERO_W) / 2), base + 3 - HERO_H);
  // tezgâh = yükleme çubuğu yuvası: koyu levha, üstte 1 px ışık, içte boş kanal
  px(OUT, 2, base, BOOT_W - 4, 12);
  px('#3c3020', 3, base + 1, BOOT_W - 6, 1);
  px('#2a2216', BOOT_BAR.x, BOOT_BAR.y, BOOT_BAR.w, BOOT_BAR.h);
  px('#5a4a20', 2, base + 12, BOOT_W - 4, 1);
  return c;
}
/** 6 kare yan yana (672×132). */
export function bootHeroSheet() {
  const { c, g } = canvas(BOOT_W * BOOT_FRAMES, BOOT_H);
  for (let i = 0; i < BOOT_FRAMES; i++) g.drawImage(bootHeroFrame(i), i * BOOT_W, 0);
  return c;
}
/** Logo şeridi: kare 0 "OF!", kare 1 "OF!İŞ" (LOGO_W×LOGO_H, aynı başlangıç: İŞ sağa çakılır). */
export function bootLogoSheet() {
  const { c, g } = canvas(LOGO_W * 2, LOGO_H);
  g.drawImage(openingLogo(0, 'OF!'), 0, 0);
  g.drawImage(openingLogo(0), LOGO_W, 0);
  return c;
}
