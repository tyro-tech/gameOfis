/**
 * OF!İŞ balon logosu ve eski #boot kahraman şeridi (tools/make-icons.mjs → public/icons/boot-hero.png, boot-logo.png).
 * Hepsi 1× sanat pikseli, yumuşatma kapalı. Oyun paketine girmez (açılış parkı 2026-12-23'te kaldırıldı).
 */
import { logoArt } from '../art/logo-art';
import { heroBust, HERO_H, HERO_W, type PinarOpt } from './heroArt';

const OUT = '#15171c';
/** 2×2 Bayer eşiği (0..1) */
const BAYER = [
  [0, 2],
  [3, 1],
];
const bayer = (x: number, y: number) => (BAYER[y & 1][x & 1] + 0.5) / 4;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}

/** OF!İŞ balon logosu (88×50, Cenk 2026-12-23 L1; piksel haritası `art/logo-art.ts`). */
export const LOGO_W = 88,
  LOGO_H = 50;
/** ROLE sırası: boş, çizgi, kalın kenar, iç, iç kenar, ünlem bölmesi, yüz, ışık, gölge, ünlem, bölme kenarı */
const LOGO_COL = [
  '',
  OUT,
  OUT,
  '#fffdf6',
  '#fff1c9',
  '#fffdf6',
  '#e3233d',
  '#ff6a6f',
  '#8f1027',
  OUT,
  '#fff1c9',
] as const;
export function openingLogo(text: 'OF!İŞ' | 'OF!' = 'OF!İŞ') {
  const a = logoArt('park', text),
    { c, g } = canvas(LOGO_W, LOGO_H);
  for (let y = 0; y < a.h; y++)
    for (let x = 0; x < a.w; x++) {
      const r = a.role[y * a.w + x];
      if (!r) continue;
      g.fillStyle = LOGO_COL[r];
      g.fillRect(x, y, 1, 1);
    }
  return c;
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
  g.drawImage(openingLogo('OF!'), 0, 0);
  g.drawImage(openingLogo(), LOGO_W, 0);
  return c;
}
