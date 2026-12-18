import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * C — kırılabilir dekor ve zemin eşyası (Artist çizimi, Hale 2026-12-18; Engineer yer tutucusunun yerine).
 * pixelkit: 1 px `#15171c` dış çizgi, ışık sol üst, tam sayı ölçek. Kare adları `<sprite>_<i>`: kırılabilirde `_0`
 * sağlam, `_1` kırık; eşyada `_0`. Atlas `sp`'de aynı adla kare varsa oyun onu kullanır (`loot-fx.ts texOf`,
 * `pickups.ts addPick`). Kırılabilir dili: normal dekordan ayrılsın diye her biri sarı-siyah arıza bandı + görünür
 * hasar (çatlak, sıkışmış kâğıt, kırmızı ışık) taşır; yerde soğuk mavi parıltı (kod). Zemin eşyaları 18×18, kalın
 * siluet + tek beyaz simge (PC'de de okunur); boyut karenin kendisinden okunur, kod sabit boy tutmaz.
 */
export const LOOT_TEX = 'loot';

const PLASTIC: Ramp = ['#5f6a7a', '#9aa6b6', '#d4dbe4', '#f4f7fa'];
const WATER: Ramp = ['#1f4f86', '#2f7cc0', '#5fb0e8', '#a8dcff'];
const GREY: Ramp = ['#3a3f4a', '#5c6372', '#8a93a3', '#b9c1cd'];
const PAPER: Ramp = ['#9aa0aa', '#c9ced6', '#eef1f5', '#ffffff'];
const CARD: Ramp = ['#5a3a1c', '#8a5a2c', '#b98547', '#dcae6e'];
const RED: Ramp = ['#6e1420', '#a82434', '#e04654', '#ff8a92'];
const FOLDER: Ramp = ['#7a5310', '#b8821e', '#e8b443', '#ffd97a'];
const BLUE: Ramp = ['#163a66', '#2a64a8', '#4c95d8', '#9fd0ff'];
const INK = '#15171c',
  YEL = '#ffd23f';

/** sarı-siyah arıza bandı (yatay, `w` piksel; iki satır = şerit bant) */
function band(p: Pix, x: number, y: number, w: number, rows = 1) {
  for (let r = 0; r < rows; r++) for (let i = 0; i < w; i++) p.dot(x + i, y + r, (i + y + r) % 3 ? YEL : INK);
}

const WHITE = '#ffffff',
  CRACK = '#15171c';

/**
 * Su Sebili (22×30): ters damacana + beyaz dolap, kırmızı/mavi musluk, damlalık; gövdede çapraz arıza bandı ve
 * damacanada çatlak (sağlamken de "kırılacak" okunur). Kırık: damacana yarılmış, üstü kopuk, su yere yayılmış.
 */
function sebil(broken: boolean) {
  const p = new Pix(22, 30);
  const body = p.region(PLASTIC);
  p.rect(body, 6, 13, 10, 14);
  p.rect(p.region(GREY), 6, 26, 10, 2); // taban
  const bottle = p.region(WATER, { soft: true });
  if (!broken) {
    p.rect(bottle, 7, 3, 8, 8).rect(bottle, 8, 2, 6, 1).rect(bottle, 9, 11, 4, 2);
    p.dots('#ffffff', [
      [8, 4],
      [8, 5],
      [8, 6],
    ]);
    p.line(CRACK, 12, 3, 13, 5).dot(14, 6, CRACK); // çatlak
  } else {
    // yarılmış damacana: alt yarı yerinde, kırık kenar zikzak
    p.poly(bottle, [
      [7, 9],
      [8, 7.5],
      [9.5, 9],
      [11, 7],
      [12.5, 9],
      [14, 7.5],
      [15, 9],
      [15, 11],
      [7, 11],
    ]);
    p.rect(bottle, 9, 11, 4, 2);
    p.dots('#ffffff', [[8, 9]]);
    const pud = p.region(WATER, { flat: true });
    p.ellipse(pud, 11, 27.4, 10, 1.4);
    p.rect(body, 6, 13, 10, 14);
    p.rect(p.region(GREY), 6, 26, 10, 2);
    p.dots('#a8dcff', [
      [4, 4],
      [18, 3],
      [3, 8],
      [19, 9],
    ]); // sıçrayan damlalar
    p.line('#5fb0e8', 16, 16, 16, 25); // yandan sızan su
  }
  // musluk girintisi: sıcak (kırmızı) / soğuk (mavi) musluk üstte, altta damlalık ızgarası
  p.rect(p.region(['#2c3240', '#3a4252', '#4a5262', '#5c6372'], { flat: true }), 8, 15, 6, 5);
  p.rect(p.region(RED, { flat: true, soft: true }), 8, 15, 2, 2);
  p.rect(p.region(BLUE, { flat: true, soft: true }), 12, 15, 2, 2);
  p.line('#8a93a3', 8, 19, 13, 19);
  band(p, 6, 22, 10, 2);
  if (broken) p.line(CRACK, 7, 13, 10, 16).line(CRACK, 15, 24, 13, 26);
  return p;
}

/**
 * Yazıcı (26×22): 3/4 önden; açık üst yüz, gri ön yüz, arkada kâğıt kasedi, ağzında sıkışmış buruşuk kâğıt,
 * kırmızı arıza ışığı, ön yüzde arıza bandı. Kırık: kapak açılmış, duman, kâğıt yere saçılmış, ön yüz çatlak.
 */
function yazici(broken: boolean) {
  const p = new Pix(26, 22);
  const paper = p.region(PAPER);
  if (!broken) p.rect(paper, 8, 2, 10, 4);
  const top = p.region(['#8a93a3', '#b9c1cd', '#dfe4ea', '#f4f7fa']);
  if (!broken) p.rect(top, 3, 6, 20, 4);
  else
    p.poly(top, [
      [3, 6],
      [22, 2],
      [23, 5],
      [3, 10],
    ]); // açılmış kapak
  const front = p.region(GREY);
  p.rect(front, 3, 10, 20, 9);
  p.line(INK, 6, 12, 16, 12); // çıkış ağzı
  const jam = p.region(PAPER, { flat: true, soft: true });
  if (!broken) {
    // ağızdan sarkan buruşuk kâğıt (gövdenin önüne taşar)
    p.poly(jam, [
      [7, 12],
      [15, 12],
      [14, 16],
      [11, 15],
      [8, 16],
    ]);
    p.line('#9aa0aa', 9, 13, 10, 14).line('#9aa0aa', 12, 13, 13, 14);
  }
  // panel + arıza ışığı
  p.rect(p.region(['#15171c', '#1f2430', '#2c3240', '#3a4252'], { flat: true }), 18, 11, 4, 2);
  p.dot(21, 11, broken ? '#5c6372' : '#ff4d4d').dot(19, 11, '#5fd08a');
  band(p, 4, 17, 18);
  if (broken) {
    p.dots('#8a93a3', [
      [9, 3],
      [10, 2],
      [12, 1],
      [13, 3],
      [15, 2],
    ]); // duman
    p.dots('#5c6372', [
      [11, 3],
      [14, 1],
    ]);
    p.poly(p.region(PAPER), [
      [1, 19],
      [6, 18],
      [7, 20],
      [2, 20],
    ]);
    p.poly(p.region(PAPER), [
      [18, 19],
      [24, 18],
      [24, 20],
      [19, 20],
    ]);
    p.line(CRACK, 8, 13, 11, 16).line(CRACK, 11, 16, 10, 18);
  }
  return p;
}

/** Arşiv Kolisi (20×17): kapaklı karton, tutma deliği, boş etiket, arıza bandı. Kırık: kapak yırtık, evrak taşar. */
function koli(broken: boolean) {
  const p = new Pix(20, 17);
  const c = p.region(CARD);
  p.rect(c, 3, 7, 14, 8);
  if (!broken) {
    p.rect(p.region(['#7a5530', '#a57a44', '#c99a5c', '#e6bd82']), 2, 4, 16, 3); // kapak
    p.rect(p.region(PAPER, { flat: true }), 5, 10, 5, 3); // boş etiket
    p.line(INK, 12, 9, 14, 9); // tutma deliği
  } else {
    const flap = p.region(['#7a5530', '#a57a44', '#c99a5c', '#e6bd82']);
    p.poly(flap, [
      [3, 7],
      [1, 3],
      [6, 4],
      [8, 7],
    ]);
    p.poly(flap, [
      [11, 7],
      [14, 2],
      [18, 4],
      [16, 7],
    ]);
    const pp = p.region(PAPER);
    p.poly(pp, [
      [6, 7],
      [7, 3],
      [12, 4],
      [11, 7],
    ]);
    p.line('#9aa0aa', 8, 5, 10, 5);
    p.line(CRACK, 9, 8, 7, 12).line(CRACK, 7, 12, 8, 14);
  }
  band(p, 3, 13, 14);
  return p;
}

/** Tümünü Sil (18×18): kırmızı klavye tuşu (3/4: üst yüz + koyu etek), üstünde beyaz kalın çarpı. */
function sil() {
  const p = new Pix(18, 18);
  p.rect(p.region(['#4a0c14', '#6e1420', '#8e1c2a', '#a82434'], { flat: true }), 2, 5, 14, 11);
  const top = p.region(RED);
  p.rect(top, 3, 2, 12, 11);
  for (let i = 0; i < 6; i++) {
    p.dot(6 + i, 4 + i, WHITE).dot(7 + i, 4 + i, WHITE);
    p.dot(11 - i, 4 + i, WHITE).dot(12 - i, 4 + i, WHITE);
  }
  return p;
}

/** Ortak Klasör (18×18): sarı klasör (sekme + önde açık kapak), kapakta beyaz paylaşım düğümü (üç nokta). */
function klasor() {
  const p = new Pix(18, 18);
  const back = p.region(['#5e3f0c', '#7a5310', '#9a6a14', '#b8821e']);
  p.rect(back, 1, 3, 7, 3).rect(back, 1, 5, 16, 10);
  const front = p.region(FOLDER);
  p.poly(front, [
    [1, 7],
    [17, 7],
    [16, 15],
    [1, 15],
  ]);
  // paylaşım düğümü: üç beyaz düğüm (2×2) + koyu mavi bağlar
  const n = '#163a66';
  p.line(n, 7, 11, 12, 8).line(n, 7, 11, 12, 13);
  p.line(n, 8, 11, 12, 9).line(n, 8, 11, 12, 12);
  for (const [x, y] of [
    [5, 10],
    [12, 7],
    [12, 12],
  ] as const)
    p.dots(WHITE, [
      [x, y],
      [x + 1, y],
      [x, y + 1],
      [x + 1, y + 1],
    ]);
  return p;
}

/** Sistem Bakımda (18×18): ayaklı uyarı levhası; mavi pano üstünde beyaz anahtar, altta sarı-siyah bant. */
function bakim() {
  const p = new Pix(18, 18);
  p.line('#8a93a3', 4, 14, 3, 16).line('#5c6372', 13, 14, 14, 16); // ayaklar
  const b = p.region(['#163a66', '#24578f', '#2f6fb0', '#4c8ccc']); // simge seçilsin diye açık ton kısık
  p.rect(b, 3, 1, 12, 11);
  band(p, 3, 12, 12, 2);
  // anahtar: sağ üstte açık ağızlı baş, sol alta kalın sap
  p.dots(WHITE, [
    [9, 2],
    [13, 2],
    [9, 3],
    [13, 3],
    [9, 4],
    [10, 4],
    [11, 4],
    [12, 4],
    [13, 4],
    [10, 5],
    [11, 5],
    [12, 5],
  ]);
  for (let i = 0; i < 5; i++) p.dot(10 - i, 6 + i, WHITE).dot(11 - i, 6 + i, WHITE);
  p.dot(5, 10, '#9fd0ff');
  return p;
}

/** Kare adı → çizim (saf; DOM yok, `pixels()` testte okunur). */
export const LOOT_FRAMES: Record<string, () => Pix> = {
  sebil_0: () => sebil(false),
  sebil_1: () => sebil(true),
  yazici_0: () => yazici(false),
  yazici_1: () => yazici(true),
  koli_0: () => koli(false),
  koli_1: () => koli(true),
  sil_0: sil,
  klasor_0: klasor,
  bakim_0: bakim,
};

/** Boot: geçici kareleri tek CanvasTexture'a diz (Artist karesi `sp`'de varsa o kullanılır; doku yine kurulur). */
export function buildLoot(scene: Phaser.Scene) {
  if (scene.textures.exists(LOOT_TEX)) return;
  const pix = Object.entries(LOOT_FRAMES).map(([k, f]) => [k, f()] as const);
  const cv = document.createElement('canvas');
  cv.width = pix.reduce((a, [, p]) => a + p.w + 1, 0);
  cv.height = Math.max(...pix.map(([, p]) => p.h));
  const cx = cv.getContext('2d')!;
  const at: [string, number, number, number][] = [];
  let x = 0;
  for (const [k, p] of pix) {
    cx.drawImage(p.render(), x, 0);
    at.push([k, x, p.w, p.h]);
    x += p.w + 1;
  }
  const t = scene.textures.addCanvas(LOOT_TEX, cv)!;
  for (const [k, fx, w, h] of at) t.add(k, 0, fx, 0, w, h);
}
