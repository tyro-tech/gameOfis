/**
 * Açılış sahnesinin tuval tarafı (veri: art/opening.ts). Katman boyama (palet t ile), bankta oturan Pınar (vitrin →
 * gri solgunlaşır ama okunur), OF!İŞ pixel logosu, vitrinde latte buharı, yağmur dokuları, şimşek kareleri ve #boot
 * kahraman şeridi (tools/make-icons.mjs → public/icons/boot-hero.png). Hepsi 1× sanat pikseli, yumuşatma kapalı.
 */
import {
  BOLT_COL,
  BOLT_H,
  BOLT_W,
  OP_BUST_H,
  OP_LAYERS,
  OP_SEAT_H,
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
import { heroBust, HERO_H, HERO_W, type PinarOpt } from './heroArt';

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

/** Kot (ışık sol üst) ve kahverengi kürklü bot (persona-looks ile aynı renkler). */
const JEANS = ['#27324a', '#3b4a6b', '#5a6c92'],
  BOOT = ['#5c3520', '#7a4a2a', '#9a6a44'],
  FUR = ['#cdb892', '#ecdcbc'],
  SOLE = '#3a2516';

/**
 * Oturan hâl: büstün (64×72) altına ceket eteği gölgesi, kucak (önden kısalmış uyluk), iki baldır ve kürk yakalı
 * botlar; 64×OP_SEAT_H. Bacaklar bankın ön tahtasının önünden sarkar. 1 px dış çizgi, ışık sol üst.
 */
function seatedLegs(g: CanvasRenderingContext2D) {
  const y0 = OP_BUST_H,
    H = OP_SEAT_H - y0,
    W = HERO_W,
    cell: (string | null)[] = new Array(W * H).fill(null);
  const set = (x: number, y: number, col: string) => {
    if (x >= 0 && x < W && y >= y0 && y < OP_SEAT_H) cell[(y - y0) * W + x] = col;
  };
  const rect = (col: string, x: number, y: number, w: number, h: number) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, col);
  };
  // ceket eteği gölgesi + kucak
  rect(OUT, 9, 72, 46, 1);
  rect(JEANS[1], 10, 73, 44, 4);
  rect(JEANS[2], 10, 73, 21, 1);
  rect(JEANS[2], 34, 73, 16, 1);
  rect(JEANS[0], 48, 74, 6, 3);
  rect(OUT, 32, 74, 1, 3); // dizler arası
  for (const [a, b] of [
    [15, 26],
    [38, 49],
  ]) {
    // baldır
    rect(JEANS[1], a, 77, b - a + 1, 8);
    rect(JEANS[2], a, 77, 2, 8);
    rect(JEANS[0], b - 2, 77, 3, 8);
    // kürk yaka
    rect(FUR[1], a - 1, 85, b - a + 3, 1);
    rect(FUR[0], a - 1, 86, b - a + 3, 1);
    rect(FUR[1], a, 86, 2, 1);
    // bot (burun dışa doğru 1 px taşar) + taban
    const toe = a < 32 ? a - 2 : a - 1;
    rect(BOOT[1], a - 1, 87, b - a + 3, 3);
    rect(BOOT[1], toe, 89, b - a + 4, 1);
    rect(BOOT[2], a, 87, 2, 2);
    rect(BOOT[0], b, 87, 2, 3);
    rect(SOLE, toe, 90, b - a + 4, 1);
  }
  // dış çizgi: boş hücrenin dolu komşusu varsa (büstün alt kenarı hariç)
  const at = (x: number, y: number) =>
    x >= 0 && x < W && y >= y0 && y < OP_SEAT_H ? cell[(y - y0) * W + x] : null;
  for (let y = y0; y < OP_SEAT_H; y++)
    for (let x = 0; x < W; x++)
      if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) {
        g.fillStyle = OUT;
        g.fillRect(x, y, 1, 1);
      }
  for (let y = y0; y < OP_SEAT_H; y++)
    for (let x = 0; x < W; x++) {
      const col = at(x, y);
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
}

/** Açılış: bankta oturan kulaklıklı Pınar (64×OP_SEAT_H), elinde latte (sip/level ile içme kareleri), t ile solgunlaşır. */
export function openingPinar(t: number, opt: PinarOpt = {}) {
  const { c, g } = canvas(HERO_W, OP_SEAT_H);
  g.drawImage(heroBust('pinar', { look: 'headphones', ...opt }).canvas, 0, 0);
  seatedLegs(g);
  return muteCanvas(c, t);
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
