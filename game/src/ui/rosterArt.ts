import type Phaser from 'phaser';
import type { RosterId } from '../data';
import { Pix, type Ramp } from './pixelkit';

/**
 * Açılacak personaların küçük büstleri (32×32, önden; ui/pixelkit.ts). Atlas sprite'ları gelene kadar başlık
 * kartında durur; kilitliyken siluet olarak (tint) gösterilir, bu yüzden her birinin dış hattı ayırt edici:
 * Hüseyin yaka kartı + kravat, Erhan kapüşon, Timur topuz + uzun sakal, Mehmet gözlük + kulaklık kablosu,
 * Nuri kel + kıvrık bıyık + zincir, Hale uzun sarı saç + iri gözlük. Doku adı `bust_<id>`.
 */
export const RBUST = 32;

const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const DARKHAIR: Ramp = ['#100d12', '#241d26', '#3a2f3a', '#55465a'];
const GRAY: Ramp = ['#3d3d44', '#6f717a', '#a3a5ad', '#d4d6dc'];
const WHITE: Ramp = ['#8f949f', '#c8ccd4', '#eceef2', '#ffffff'];
const BLONDE: Ramp = ['#7a5a1a', '#c09434', '#e8c25a', '#fbe39a'];
const SUIT: Ramp = ['#0d0e14', '#1b1d28', '#2b2e3d', '#454a5e'];
const BROWN: Ramp = ['#2e1d12', '#5a3a22', '#7e5433', '#a87850'];
const SHIRT: Ramp = ['#7d8394', '#bfc5d1', '#e9ecf2', '#ffffff'];
const LINEN: Ramp = ['#7a7058', '#b5aa8c', '#ddd3b6', '#f5eedb'];
const HOOD: Ramp = ['#1b2a24', '#2c4439', '#40604f', '#5d8270'];
const ROSE: Ramp = ['#5a2236', '#94405c', '#c86a86', '#ec9cb3'];
const MAUVE: Ramp = ['#2f2236', '#4f3a5a', '#6f5680', '#9479a6'];
const RED: Ramp = ['#4a0f1a', '#8e1f33', '#d63a52', '#ff7d8e'];
const INK = '#15171c';

/** omuz + gövde */
function torso(p: Pix, ramp: Ramp) {
  const t = p.region(ramp);
  p.poly(t, [
    [1, 32],
    [2, 27],
    [7, 23],
    [12, 22],
    [20, 22],
    [25, 23],
    [30, 27],
    [31, 32],
  ]);
  return t;
}
function head(p: Pix, skin: Ramp) {
  const n = p.region(skin);
  p.rect(n, 14, 18, 5, 5);
  const ears = p.region(skin);
  p.ellipse(ears, 9.5, 13, 1.6, 2).ellipse(ears, 22.5, 13, 1.6, 2);
  const f = p.region(skin);
  p.ellipse(f, 16, 12.5, 6, 7);
  return f;
}
function eyes(p: Pix, brow = INK) {
  p.dots(INK, [
    [13, 13],
    [19, 13],
  ]);
  p.line(brow, 12, 11, 14, 11).line(brow, 18, 11, 20, 11);
}
function mouth(p: Pix, c = '#7a3b32') {
  p.line(c, 15, 17, 17, 17);
}
/** gömlek V'si + kravat */
function shirtTie(p: Pix, tie: Ramp | null) {
  const s = p.region(SHIRT);
  p.poly(s, [
    [12, 22],
    [20, 22],
    [16, 29],
  ]);
  if (tie) {
    const t = p.region(tie, { flat: true });
    p.poly(t, [
      [15, 23],
      [17, 23],
      [17.6, 29],
      [16, 31],
      [14.4, 29],
    ]);
  }
}

function huseyin() {
  const p = new Pix(RBUST, RBUST);
  torso(p, BROWN);
  shirtTie(p, RED);
  head(p, SKIN);
  // yana taranmış seyrek gri saç (perçem)
  const h = p.region(GRAY);
  p.poly(h, [
    [10, 11],
    [11, 6],
    [16, 5],
    [22, 7],
    [22.5, 10],
    [17, 7.5],
    [12, 9],
  ]);
  eyes(p, '#4a4a52');
  mouth(p);
  // şirket birleşmelerinden kalma yaka kartı: kordon + kart, dört logo
  p.line('#c9a227', 12, 22, 21, 26).line('#c9a227', 20, 22, 21, 26);
  const card = p.region(SHIRT, { flat: true });
  p.rect(card, 19, 26, 5, 5);
  p.dots('#d63a52', [[20, 27]])
    .dots('#3a6fb0', [[22, 27]])
    .dots('#1f7a45', [[20, 29]])
    .dots('#e6b422', [[22, 29]]);
  return p;
}

function erhan() {
  const p = new Pix(RBUST, RBUST);
  // kapüşon başın arkasında, gövdeyle birleşik
  const hood = p.region(HOOD);
  p.ellipse(hood, 16, 12, 9.5, 10.5);
  torso(p, HOOD);
  head(p, SKIN_PALE);
  // kâkül
  const h = p.region(DARKHAIR);
  p.poly(h, [
    [10, 10],
    [12, 6],
    [20, 6],
    [22, 10],
    [18, 8],
    [14, 9],
  ]);
  eyes(p);
  mouth(p);
  // kapüşon ipleri + göğüste radar ekranı ışığı
  p.line('#d4d6dc', 13, 22, 13, 27).line('#d4d6dc', 19, 22, 19, 27);
  p.dots('#5be0a3', [
    [23, 27],
    [24, 27],
    [24, 28],
  ]);
  return p;
}

function timur() {
  const p = new Pix(RBUST, RBUST);
  torso(p, LINEN);
  head(p, SKIN);
  // beyaz saç + tepede topuz
  const h = p.region(WHITE);
  p.ellipse(h, 16, 3, 2.6, 2.2);
  p.poly(h, [
    [10, 12],
    [10.5, 7],
    [14, 4.5],
    [18, 4.5],
    [21.5, 7],
    [22, 12],
    [20, 8],
    [12, 8],
  ]);
  // uzun beyaz sakal göğse iner
  const b = p.region(WHITE);
  p.poly(b, [
    [10.5, 14],
    [21.5, 14],
    [21, 20],
    [18.5, 27],
    [16, 29],
    [13.5, 27],
    [11, 20],
  ]);
  eyes(p, '#c8ccd4');
  p.line('#8f949f', 14, 17, 18, 17); // bıyık hattı
  return p;
}

function mehmet() {
  const p = new Pix(RBUST, RBUST);
  torso(p, SUIT);
  shirtTie(p, SUIT);
  head(p, SKIN);
  // kısa, düz saç
  const h = p.region(DARKHAIR);
  p.poly(h, [
    [10, 10],
    [10.5, 6.5],
    [16, 5],
    [21.5, 6.5],
    [22, 10],
    [16, 7.5],
  ]);
  // içeride bile güneş gözlüğü (parıltı sol üstte)
  p.line(INK, 11, 12, 21, 12);
  p.dots(INK, [
    [12, 13],
    [13, 13],
    [14, 13],
    [18, 13],
    [19, 13],
    [20, 13],
    [13, 14],
    [19, 14],
  ]);
  p.dots('#8fb8ff', [
    [12, 12],
    [18, 12],
  ]);
  p.line('#5a2f2a', 15, 17, 17, 17);
  // kulaklık kablosu: sağ kulaktan yakaya
  p.line('#c6ccd6', 23, 14, 23, 19).line('#c6ccd6', 23, 19, 21, 23);
  return p;
}

function nuri() {
  const p = new Pix(RBUST, RBUST);
  torso(p, ROSE);
  // düğmeleri açık gömlek: boyunda ten V'si + altın zincir
  const v = p.region(SKIN);
  p.poly(v, [
    [12.5, 22],
    [19.5, 22],
    [16, 28],
  ]);
  head(p, SKIN);
  p.dots('#e6b422', [
    [13, 23],
    [14, 24],
    [15, 25],
    [16, 25],
    [17, 25],
    [18, 24],
    [19, 23],
  ]);
  p.dot(16, 26, '#ffe27a');
  // kel kafa parıltısı
  p.dots('#fbe0c4', [
    [13, 7],
    [14, 6],
  ]);
  eyes(p);
  // ince, uçları kıvrık bıyık
  p.line(INK, 13, 16, 19, 16);
  p.dots(INK, [
    [12, 15],
    [20, 15],
  ]);
  mouth(p, '#9c4a3a');
  return p;
}

function hale() {
  const p = new Pix(RBUST, RBUST);
  // uzun sarı saç omuzlara iner (arkada)
  const back = p.region(BLONDE);
  p.poly(back, [
    [8, 12],
    [9, 5],
    [16, 3],
    [23, 5],
    [24, 12],
    [25, 25],
    [7, 25],
  ]);
  torso(p, MAUVE); // oversize ceket
  head(p, SKIN_PALE);
  const fringe = p.region(BLONDE);
  p.poly(fringe, [
    [10, 11],
    [10.5, 6],
    [16, 4.5],
    [21.5, 6],
    [22, 9],
    [16, 7.5],
    [12, 9],
  ]);
  // iri güneş gözlüğü
  const g = p.region(['#0b0910', '#15111c', '#1f1a29', '#3a3352'], { flat: true });
  p.ellipse(g, 13, 13, 2.6, 2).ellipse(g, 19, 13, 2.6, 2);
  p.dots('#ec9cb3', [
    [12, 12],
    [18, 12],
  ]);
  p.line('#9c6b58', 15, 17, 17, 17); // düz çizgi ağız: göz devirme
  // termos kahve
  const t = p.region(GRAY);
  p.rect(t, 24, 25, 3, 6);
  return p;
}

const MAKERS: Record<RosterId, () => Pix> = { hale, huseyin, erhan, mehmet, timur, nuri };

/** `bust_<id>` dokusunu (yoksa) üret ve adını döndür. */
export function rosterBust(scene: Phaser.Scene, id: RosterId) {
  const key = `bust_${id}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MAKERS[id]().render());
  return key;
}
