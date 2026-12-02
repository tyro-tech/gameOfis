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
import { BLAZER, HAIR, PINK, PLASTIC, SKIN_W, TOP, heroBust, HERO_H, HERO_W, type PinarOpt } from './heroArt';
import { Pix, type Ramp } from './pixelkit';

const OUT = '#15171c';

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
  /** kucak (uyluk üstü ışığa bakar): bir ton açık */
  LAP: Ramp = ['#2f3c5c', '#435684', '#5f74a6', '#8094c4'],
  BOOT: Ramp = ['#3e2414', '#5c3520', '#7a4a2a', '#9a6a44'],
  FUR: Ramp = ['#a8946e', '#cdb892', '#ecdcbc', '#fff4dc'],
  STRAP = '#7a5a38',
  STRAW: Ramp = ['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'];

/**
 * Bankta oturan Pınar, tam beden, önden (OP_FIG_W×OP_FIG_H; dikey eksen x = 23,5). Oran ~7 baş: baş 15 px (topuz
 * hariç), omuz 22, bel 12; kalça oturakta (y 53), uyluklar öne kısalır, dizler bankın ön tahtası hizasında (y 59–63), baldırlar dik, kürklü botlar
 * yere basar (son satır). Sol el (izleyiciye göre) ice latte'yi kucağa yakın tutar, öbür el dizinde pembe telefonla.
 * Kafaüstü pembe kulaklık, siyah topuz, bej ceket + beyaz üst, çapraz çanta askısı, kot. 1 px dış çizgi, ışık sol üst.
 */
function seatedPinar() {
  const p = new Pix(OP_FIG_W, OP_FIG_H);
  // uzun saç arkada (omuzların arkasına iner)
  const back = p.region(HAIR);
  p.poly(back, [
    [17, 8],
    [30, 8],
    [32, 30],
    [15, 30],
  ]);
  // kollar (üst kol) gövdenin arkasında kalmasın diye önce: omuz başları dahil
  const armL = p.region(BLAZER),
    armR = p.region(BLAZER);
  p.poly(armL, [
    [14, 21],
    [17, 23],
    [15, 39],
    [12, 39],
    [12, 24],
  ]);
  p.poly(armR, [
    [30, 23],
    [33, 21],
    [35, 24],
    [35, 39],
    [32, 39],
  ]);
  // gövde: dar omuz, belli bel, kalça
  const body = p.region(BLAZER);
  p.poly(body, [
    [16, 20],
    [31, 20],
    [32, 24],
    [30, 32],
    [29, 41],
    [32, 54],
    [15, 54],
    [18, 41],
    [17, 32],
    [15, 24],
  ]);
  const top = p.region(TOP);
  // açık ceketin arasında beyaz üst: bele doğru daralır, kemerle kota girer (bel belli)
  p.poly(top, [
    [20, 20],
    [27, 20],
    [27.5, 30],
    [26, 43],
    [21, 43],
    [19.5, 30],
  ]);
  p.rect(p.region(['#2a1e16', '#3e2c1e', '#5a4028', '#7a5a38'], { flat: true }), 21, 43, 5, 1); // kemer
  p.dots('#d8b45a', [[23, 43]]);
  // boyun + baş
  const neck = p.region(SKIN_W);
  p.rect(neck, 21, 16, 6, 6);
  const face = p.region(SKIN_W);
  p.ellipse(face, 23.5, 11, 5.6, 6.6);
  const hair = p.region(HAIR);
  p.shape(
    hair,
    (x, y) => ((x - 23.5) / 7) ** 2 + ((y - 10) / 7.2) ** 2 <= 1 && (y < 7.6 || x < 18.3 || x > 28.7),
  );
  p.ellipse(hair, 23.5, 2.6, 3.2, 2.6); // topuz
  // kafaüstü pembe kulaklık: bant + iki kap (simetrik)
  const band = p.region(PINK);
  p.shape(band, (x, y) => {
    const d = ((x - 23.5) / 8.2) ** 2 + ((y - 10) / 8.6) ** 2;
    return d <= 1 && d >= 0.78 && y < 9;
  });
  for (const cx of [16, 31]) {
    const cup = p.region(PINK);
    p.ellipse(cup, cx, 11.5, 1.8, 2.8);
  }
  // yüz: kaşlar, gözler, burun gölgesi, ağız, allık (eksen x 23,5'e simetrik)
  p.dots('#1d1a22', [
    [20, 9],
    [21, 9],
    [26, 9],
    [27, 9],
  ]);
  p.dots('#2a2028', [
    [20, 11],
    [21, 11],
    [26, 11],
    [27, 11],
  ]);
  p.dots('#ffffff', [
    [21, 11],
    [27, 11],
  ]);
  p.dots('#c27a5c', [[24, 13]]);
  p.dots('#c0645a', [
    [23, 15],
    [24, 15],
  ]);
  p.dots('#d98a78', [
    [22, 15],
    [25, 15],
  ]);
  p.dots('#f2908a', [
    [19, 13],
    [28, 13],
  ]);
  // kot ve botlar (kamera hafif yukarıdan): önce dik baldırlar, sonra kucak ve öne uzanan uyluklar (üstleri ışıkta,
  // dizlere doğru hafif açılır). Dizler bankın ön tahtası hizasında; diz kapağı baldırın üstüne biner.
  for (const [a, b] of [
    [16, 21],
    [26, 31],
  ]) {
    const shin = p.region(JEANS);
    p.rect(shin, a, 61, b - a + 1, 16);
    const fur = p.region(FUR, { soft: true });
    p.rect(fur, a - 1, 76, b - a + 3, 2);
    const boot = p.region(BOOT);
    p.rect(boot, a - 1, 78, b - a + 3, 9);
    p.rect(boot, a < 23 ? a - 2 : a - 1, 84, b - a + 4, 3); // burun
    p.line('#2a1810', a < 23 ? a - 2 : a - 1, 87, a < 23 ? b + 1 : b + 2, 87); // taban
  }
  const lap = p.region(LAP);
  p.rect(lap, 15, 50, 18, 4);
  for (const [a, b] of [
    [14, 22],
    [25, 33],
  ]) {
    const thigh = p.region(LAP);
    p.poly(thigh, [
      [a + 1, 51],
      [b, 51],
      [b + 1, 54],
      [b + 1, 61],
      [b - 1, 63],
      [a + 2, 63],
      [a, 61],
      [a, 54],
    ]);
    // diz kapağı ışığı (sol üst)
    p.dots('#a4b4dc', [
      [a + 2, 59],
      [a + 3, 59],
      [a + 2, 60],
    ]);
  }
  // çapraz çanta askısı (sağ omuzdan sol kalçaya) + küçük çanta
  p.line(STRAP, 31, 22, 17, 47);
  const bag = p.region(['#4a3420', '#6a4a2c', '#8a6a44', '#a88a60']);
  p.rect(bag, 11, 46, 6, 6);
  // öbür kol: dirsekten dizine, elde pembe telefon
  const foreR = p.region(BLAZER);
  p.poly(foreR, [
    [32, 38],
    [36, 38],
    [33, 57],
    [29, 57],
  ]);
  const handR = p.region(SKIN_W);
  p.ellipse(handR, 30.5, 58.5, 2.2, 1.8);
  p.dots('#ff5d8f', [
    [30, 56],
    [31, 56],
    [30, 57],
  ]);
  // ice latte: kucağa yakın; ön kol bardağı tutar
  const foreL = p.region(BLAZER);
  p.poly(foreL, [
    [11, 37],
    [15, 37],
    [19, 46],
    [15, 47],
  ]);
  const straw = p.region(STRAW, { flat: true });
  p.rect(straw, 19, 33, 1, 4);
  p.rect(straw, 20, 32, 2, 1);
  const cup = p.region(PLASTIC);
  p.poly(cup, [
    [16, 38],
    [23, 38],
    [22, 47],
    [17, 47],
  ]);
  const lid = p.region(['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff']);
  p.rect(lid, 16, 37, 8, 1);
  p.rect(lid, 17, 36, 6, 1);
  for (let y = 39; y < 47; y++)
    for (let x = 18; x < 22; x++) p.dot(x, y, y < 41 ? '#7e4a2a' : y < 44 ? '#b8835a' : '#f1e6d0');
  p.dots('#e6f6ff', [
    [19, 42],
    [20, 44],
  ]); // buz
  p.dots('#ffffff', [
    [17, 39],
    [17, 40],
    [17, 41],
  ]);
  const handL = p.region(SKIN_W);
  p.ellipse(handL, 16.5, 44, 1.8, 2);
  return p.render();
}

/** Açılış: bankta oturan Pınar (OP_FIG_W×OP_FIG_H), t ile solgunlaşır (0 vitrin → 1 gri). */
export function openingPinar(t: number) {
  return muteCanvas(seatedPinar(), t);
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
