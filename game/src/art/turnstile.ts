import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * Plaza girişi turnikesi + kart okuyucu (kapak ekranı, docs/ux/opening-and-character-select.md §3.2). 48×30 sanat pikseli,
 * ui/pixelkit ile: iki paslanmaz kabin, ortada cam kanatlar (kapalı / açık), sol kabinin üstünde okuyucu ve LED.
 * Işık sol üstten, 1 px dış çizgi. Kapak resmiyle aynı tam sayı ölçekte çizilir.
 */
export const TS_W = 48,
  TS_H = 30;
/** okuyucunun ortası (kart buraya okutulur) ve LED (sanat pikseli) */
export const TS_READER = { x: 8, y: 4 };
export const TS_LED = { x: 11, y: 3 };

const STEEL: Ramp = ['#4a5266', '#7d879c', '#aeb7c8', '#dde3ec'];
const TOP: Ramp = ['#2a2f3d', '#3c4356', '#566079', '#6e7a94'];
const GLASS: Ramp = ['#3f6a8c', '#6fa3c8', '#9cc9e6', '#cfe8f6'];
const READER: Ramp = ['#0e0f14', '#1b1d26', '#2b2e3b', '#3d4152'];

export function turnstile(open: boolean, led: 'red' | 'green'): HTMLCanvasElement {
  const p = new Pix(TS_W, TS_H);
  // kanatlar önce (kabinlerin arkasında kalır)
  const glass = p.region(GLASS, { soft: true });
  if (open) {
    p.rect(glass, 14, 11, 3, 10);
    p.rect(glass, 31, 11, 3, 10);
  } else {
    p.rect(glass, 14, 11, 10, 10);
    p.rect(glass, 24, 11, 10, 10);
  }
  // kabinler
  const cab = p.region(STEEL);
  p.rect(cab, 1, 6, 13, 23);
  p.rect(cab, 34, 6, 13, 23);
  const top = p.region(TOP, { flat: true });
  p.rect(top, 1, 2, 13, 4);
  p.rect(top, 34, 2, 13, 4);
  // okuyucu paneli
  const rd = p.region(READER, { flat: true });
  p.rect(rd, 4, 3, 6, 3);
  // ayrıntı: okuyucu dalga işareti, LED, kabin şeritleri, camda parıltı
  p.dots('#5d6478', [
    [6, 4],
    [7, 4],
  ]);
  const ledC = led === 'green' ? '#5be0a3' : '#ff5d73';
  p.dots(ledC, [
    [TS_LED.x, TS_LED.y],
    [TS_LED.x + 1, TS_LED.y],
  ]);
  p.line('#5b6377', 3, 14, 11, 14);
  p.line('#5b6377', 36, 14, 44, 14);
  p.dots(led === 'green' ? '#5be0a3' : '#ff5d73', [
    [40, 4],
    [41, 4],
  ]);
  if (!open)
    p.dots('#eef8ff', [
      [16, 13],
      [17, 14],
      [26, 13],
      [27, 14],
    ]);
  return p.render();
}

/**
 * Yaka kartı (kapakta iple sarkar, "KARTINI OKUT"): 24×34 sanat pikseli. Üstte ip klipsi, lacivert başlık şeridinde
 * altın kartal, fotoğraf yerinde soru işaretli siluet (bugün kimsin?), isim çizgileri, barkod.
 */
export const BADGE_W = 24,
  BADGE_H = 34;
const CARDW: Ramp = ['#9c978a', '#d9d4c6', '#f7f4ea', '#ffffff'];
const NAVYB: Ramp = ['#0f1830', '#1f2d4d', '#2c3e66', '#45598a'];
const CLIP: Ramp = ['#4a5266', '#7d879c', '#aeb7c8', '#dde3ec'];
const PHOTO: Ramp = ['#2b2440', '#3a3352', '#4a4262', '#5c5478'];

export function badge(): HTMLCanvasElement {
  const p = new Pix(BADGE_W, BADGE_H);
  const clip = p.region(CLIP);
  p.rect(clip, 10, 0, 4, 5);
  const card = p.region(CARDW);
  p.rect(card, 1, 5, 22, 28);
  const band = p.region(NAVYB, { flat: true });
  p.rect(band, 2, 6, 20, 6);
  const photo = p.region(PHOTO, { flat: true });
  p.rect(photo, 4, 14, 8, 10);
  // altın kartal (başlık şeridinde): kanatlar + gövde
  p.dots('#ffd84d', [
    [9, 8],
    [10, 9],
    [11, 9],
    [12, 9],
    [13, 9],
    [14, 8],
    [11, 10],
    [12, 10],
    [11, 8],
    [12, 8],
  ]);
  p.dots('#e6b422', [
    [8, 7],
    [15, 7],
  ]);
  // fotoğrafta siluet + soru işareti
  p.dots('#1a1626', [
    [7, 16],
    [8, 16],
    [6, 17],
    [7, 17],
    [8, 17],
    [9, 17],
    [7, 18],
    [8, 18],
    [5, 21],
    [6, 20],
    [7, 20],
    [8, 20],
    [9, 20],
    [10, 21],
    [5, 22],
    [6, 22],
    [7, 22],
    [8, 22],
    [9, 22],
    [10, 22],
    [5, 23],
    [10, 23],
  ]);
  p.dots('#ffd84d', [
    [7, 15],
    [8, 15],
  ]);
  // isim ve unvan çizgileri
  p.line('#3c3650', 14, 15, 20, 15);
  p.line('#9a94a8', 14, 17, 19, 17);
  p.line('#9a94a8', 14, 19, 20, 19);
  p.line('#9a94a8', 14, 21, 18, 21);
  // barkod
  for (const x of [4, 5, 7, 9, 10, 12, 14, 15, 17, 19, 20]) p.line('#15171c', x, 27, x, 30);
  return p.render();
}
