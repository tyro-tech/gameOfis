/**
 * Açılış sahnesinin tuval tarafı (veri: art/opening.ts). Katman boyama (palet t ile), Pınar büstü (vitrin → gri
 * solgunlaşır ama okunur), OF!İŞ pixel logosu, vitrinde latte buharı, yağmur dokuları, şimşek kareleri ve #boot
 * kahraman şeridi (tools/make-icons.mjs → public/icons/boot-hero.png). Hepsi 1× sanat pikseli, yumuşatma kapalı.
 */
import {
  BOLT_COL,
  BOLT_H,
  BOLT_W,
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

/** Açılış büstü: kulaklıklı Pınar, elinde latte (sip/level ile içme kareleri), t ile solgunlaşır. */
export function openingPinar(t: number, opt: PinarOpt = {}) {
  return muteCanvas(heroBust('pinar', { look: 'headphones', ...opt }).canvas, t);
}

/** OF!İŞ pixel logosu (72×38): 4× harf, 1 px dış çizgi, 3 px koyu gölge, her harf pikselinin üst satırı ışık. */
export const LOGO_W = 72,
  LOGO_H = 38;
export function openingLogo(t = 0) {
  const { c, g } = canvas(LOGO_W, LOGO_H),
    s = 4,
    x = 3,
    y = 9;
  const fill = t > 0.5 ? '#ecc84e' : '#ffd84d',
    hi = t > 0.5 ? '#f6e6a0' : '#fff1a8';
  // gölge + dış çizgi: metni çizgi renginde kaydırarak bas
  for (let dy = -1; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) ptext(g, 'OF!İŞ', x + dx, y + dy, OUT, s);
  ptext(g, 'OF!İŞ', x, y, fill, s);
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
export const BOOT_W = 200,
  BOOT_H = 140,
  BOOT_FRAMES = 6;
/** tezgâhtaki boş yuva: CSS dolgu çubuğu buraya (sanat pikseli, kare içi) */
export const BOOT_BAR = { x: 34, y: 128, w: 132, h: 4 };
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
  // fazla parlak güneş: disk + iki halka (iç dolu, dış damalı)
  const sx = 44,
    sy = 34;
  for (let y = -22; y <= 22; y++)
    for (let x = -22; x <= 22; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= 12) px('#fffbe6', sx + x, sy + y);
      else if (d <= 16) px('#fff3a0', sx + x, sy + y);
      else if (d <= 22 && bayer(x, y) < (22 - d) / 7) px('#fff3a0', sx + x, sy + y);
    }
  // uzak siluet: kenarlara doğru damalı söner (sarı fona karışır)
  const fade = (x: number, y: number) => {
    const e = Math.min(x - 14, BOOT_W - 15 - x) / 26;
    return e >= 1 || (e > 0 && bayer(x, y) < e);
  };
  let s = 977;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let x = 14; x < BOOT_W - 14;) {
    const bw = 7 + Math.floor(r() * 9),
      top = 86 + Math.floor(r() * 24);
    for (let xx = x; xx < Math.min(x + bw, BOOT_W - 14); xx++)
      for (let y = top; y < 124; y++)
        if (fade(xx, y)) px(xx === x || y === top ? '#f7c94a' : '#f2b93a', xx, y);
    x += bw + 1 + Math.floor(r() * 3);
  }
  // kardeş kule (sol) ve Kartal Yuvası (sağ): ön yüz turuncu, sol kenar ışık, yan yüz gölge, dış çizgi
  const tower = (x0: number, fx: number, x1: number, top: number, eagle: boolean) => {
    px(OUT, x0 - 1, top - 1, x1 - x0 + 3, 125 - top);
    px('#e6a23c', x0, top, fx - x0 + 1, 124 - top);
    px('#c97f24', fx + 1, top, x1 - fx, 124 - top);
    px('#ffd06a', x0, top, 1, 124 - top);
    px('#ffd06a', x0, top, fx - x0 + 1, 1);
    for (let y = top + 5; y < 118; y += 4) {
      px('#c97f24', x0 + 1, y, fx - x0, 1);
      for (let x = x0 + 2; x + 2 <= fx; x += 4) px('#ffe98a', x, y + 1, 3, 2);
    }
    // broşür parıltısı: çapraz şerit
    for (let x = x0 + 1; x <= fx; x++)
      for (let y = top + 1; y < 122; y++) {
        const d = x - x0 + (y - top) * 0.5;
        if (d > 14 && d < 17) px('#fff6d0', x, y);
      }
    if (eagle) {
      ['100010001', '110111011', '011111110', '001111100', '000101000'].forEach((row, j) => {
        for (let k = 0; k < 9; k++)
          if (row[k] === '1') px(j ? '#fff1a8' : '#ffffff', x0 + 8 + k, top + 4 + j);
      });
      px(OUT, x0 + 5, top - 9, 3, 9);
      px('#ffd06a', x0 + 6, top - 8, 1, 8);
      px('#ff5d73', x0 + 6, top - 9, 1, 1);
    }
  };
  tower(48, 70, 76, 62, false);
  tower(122, 150, 158, 24, true);
  // Pınar (latte içer), alt kesimi tezgâhın arkasında
  const bust = heroBust('pinar', { look: 'headphones', ...BOOT_SIP[i % BOOT_FRAMES] }).canvas;
  g.drawImage(bust, Math.round((BOOT_W - HERO_W) / 2), 126 - HERO_H);
  // tezgâh = yükleme çubuğu yuvası: koyu levha, üstte 1 px ışık, içte boş kanal
  px(OUT, 26, 124, 148, 12);
  px('#3c3020', 27, 125, 146, 1);
  px('#2a2216', BOOT_BAR.x, BOOT_BAR.y, BOOT_BAR.w, BOOT_BAR.h);
  px('#5a4a20', 26, 136, 148, 1);
  return c;
}
/** 6 kare yan yana (1200×140). */
export function bootHeroSheet() {
  const { c, g } = canvas(BOOT_W * BOOT_FRAMES, BOOT_H);
  for (let i = 0; i < BOOT_FRAMES; i++) g.drawImage(bootHeroFrame(i), i * BOOT_W, 0);
  return c;
}
