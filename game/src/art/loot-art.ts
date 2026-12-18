import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * C — kırılabilir dekor ve zemin eşyası GEÇİCİ çizimleri (Engineer yer tutucusu; Artist değiştirecek).
 * pixelkit: 1 px `#15171c` dış çizgi, ışık sol üst, tam sayı ölçek. Kare adları `<sprite>_<i>`: kırılabilirde `_0`
 * sağlam, `_1` kırık; eşyada `_0`. Artist aynı adla `sp` atlasına çizerse oyun onunkini kullanır
 * (`loot-fx.ts texOf`, `pickups.ts addPick`). Kırılabilirler ofis dekorundaki sebil/yazıcıdan ayrılsın diye
 * gövdede sarı-siyah "arıza" bandı taşır ve yerde soğuk mavi bir parıltıyla çizilir.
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

/** sarı-siyah arıza bandı (yatay, `w` piksel) */
function band(p: Pix, x: number, y: number, w: number) {
  for (let i = 0; i < w; i++) p.dot(x + i, y, (i + y) % 2 ? INK : YEL);
}

function sebil(broken: boolean) {
  const p = new Pix(16, 28);
  const body = p.region(PLASTIC);
  p.rect(body, 4, 11, 8, 15);
  if (!broken) {
    const w = p.region(WATER, { soft: true });
    p.rect(w, 5, 2, 6, 8).rect(w, 6, 1, 4, 1).rect(w, 7, 10, 2, 1);
    p.dots('#ffffff', [
      [6, 3],
      [6, 4],
    ]);
  } else {
    const pud = p.region(WATER, { flat: true });
    p.ellipse(pud, 8, 25, 6.5, 1.5);
    p.rect(body, 4, 11, 8, 14);
    p.dots('#a8dcff', [
      [3, 25],
      [12, 24],
    ]);
    p.line(INK, 6, 12, 8, 15);
  }
  p.dots(INK, [
    [6, 14],
    [9, 14],
  ]); // musluklar
  p.dots('#d64545', [[9, 13]]);
  p.dots('#3a7bd5', [[6, 13]]);
  band(p, 4, 18, 8);
  band(p, 4, 19, 8);
  return p;
}

function yazici(broken: boolean) {
  const p = new Pix(22, 19);
  const body = p.region(GREY);
  p.rect(body, 2, 6, 18, 11);
  const paper = p.region(PAPER);
  if (!broken) {
    p.rect(paper, 6, 2, 10, 4);
    p.line('#8a93a3', 7, 3, 14, 3);
  } else {
    p.poly(paper, [
      [3, 16],
      [9, 15],
      [10, 18],
      [4, 18],
    ]);
    p.poly(paper, [
      [13, 16],
      [19, 15],
      [20, 18],
      [14, 18],
    ]);
    p.dots('#8a93a3', [
      [9, 2],
      [11, 1],
      [12, 3],
    ]); // duman
  }
  p.line(INK, 5, 11, 16, 11); // kâğıt ağzı
  p.dots(broken ? '#5c6372' : '#ff4d4d', [[17, 8]]); // çevrimdışı ışığı
  band(p, 3, 14, 16);
  return p;
}

function koli(broken: boolean) {
  const p = new Pix(18, 15);
  const c = p.region(CARD);
  p.rect(c, 3, 5, 12, 8);
  if (!broken) {
    p.rect(c, 3, 3, 12, 2);
    p.line('#e8d4a8', 9, 3, 9, 12); // bant
  } else {
    p.poly(c, [
      [3, 5],
      [1, 2],
      [6, 3],
      [8, 5],
    ]);
    p.poly(c, [
      [10, 5],
      [12, 2],
      [16, 3],
      [15, 5],
    ]);
    const pp = p.region(PAPER);
    p.rect(pp, 6, 4, 5, 2);
  }
  p.line(INK, 4, 9, 13, 9);
  return p;
}

function sil() {
  const p = new Pix(14, 14);
  const r = p.region(RED);
  p.rect(r, 4, 4, 6, 8).rect(r, 3, 3, 8, 1);
  p.dots(INK, [
    [6, 2],
    [7, 2],
  ]);
  p.dots('#ffffff', [
    [5, 6],
    [8, 6],
    [6, 7],
    [7, 7],
    [6, 8],
    [7, 8],
    [5, 9],
    [8, 9],
  ]); // çarpı
  return p;
}

function klasor() {
  const p = new Pix(14, 14);
  const f = p.region(FOLDER);
  p.rect(f, 2, 3, 4, 2).rect(f, 2, 4, 10, 7);
  p.line('#b8821e', 2, 5, 11, 5);
  p.dots('#3a7bd5', [
    [7, 7],
    [8, 7],
    [9, 7],
    [8, 6],
    [8, 8],
    [5, 8],
    [6, 8],
  ]); // paylaşım oku
  return p;
}

function bakim() {
  const p = new Pix(14, 14);
  const b = p.region(BLUE);
  p.rect(b, 2, 2, 10, 10);
  const g = '#e8f4ff';
  p.dots(g, [
    [6, 4],
    [7, 4],
    [5, 5],
    [8, 5],
    [4, 6],
    [9, 6],
    [4, 7],
    [9, 7],
    [5, 8],
    [8, 8],
    [6, 9],
    [7, 9],
  ]);
  p.dots(g, [
    [6, 3],
    [7, 3],
    [3, 6],
    [10, 7],
    [6, 10],
    [7, 10],
  ]); // dişler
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
