import type Phaser from 'phaser';
import type { RosterId } from '../data';
import { Pix, type Ramp } from './pixelkit';

/**
 * Açılacak personaların küçük büstleri (32×32, önden; ui/pixelkit.ts). Atlas sprite'ları gelene kadar başlık
 * kartında durur; kilitliyken siluet olarak (tint) gösterilir, bu yüzden her birinin dış hattı ayırt edici:
 * Erhan kapüşon + kumral saç,
 * Timur topuz + uzun sakal, Nuri kel + kıvrık bıyık + zincir,
 * Hale uzun sarı saç + renkli gözler. Doku adı `bust_<id>`.
 */
export const RBUST = 32;

const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const GRAY: Ramp = ['#3d3d44', '#6f717a', '#a3a5ad', '#d4d6dc'];
const WHITE: Ramp = ['#8f949f', '#c8ccd4', '#eceef2', '#ffffff'];
const BLONDE: Ramp = ['#7a5a1a', '#c09434', '#e8c25a', '#fbe39a'];
const KUMRAL: Ramp = ['#3b2616', '#6e4a2c', '#9a6c43', '#c29464'];
const LINEN: Ramp = ['#7a7058', '#b5aa8c', '#ddd3b6', '#f5eedb'];
const HOOD: Ramp = ['#1b2a24', '#2c4439', '#40604f', '#5d8270'];
const ROSE: Ramp = ['#5a2236', '#94405c', '#c86a86', '#ec9cb3'];
const MAUVE: Ramp = ['#2f2236', '#4f3a5a', '#6f5680', '#9479a6'];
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

function erhan() {
  const p = new Pix(RBUST, RBUST);
  // kapüşon başın arkasında, gövdeyle birleşik
  const hood = p.region(HOOD);
  p.ellipse(hood, 16, 12, 9.5, 10.5);
  torso(p, HOOD);
  head(p, SKIN_PALE);
  // kumral saç, kâkül
  const h = p.region(KUMRAL);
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
  // renkli gözler: ak + yeşil-mavi iris, üstte kirpik; göz kapağı yarı inik (göz devirme)
  p.dots('#f4f1e8', [
    [12, 13],
    [18, 13],
  ]);
  p.dots('#2fa8a0', [
    [13, 13],
    [19, 13],
  ]);
  p.line(INK, 12, 12, 14, 12).line(INK, 18, 12, 20, 12);
  // büyük kulaklık (saha çizimiyle aynı): başın üstünden bant, kulaklarda yastık
  p.line('#1d1a22', 9, 6, 23, 6);
  p.rect(p.region(['#0b0910', '#1d1a22', '#3a3646', '#5d5b6b'], { flat: true }), 7, 11, 3, 5).rect(
    p.region(['#0b0910', '#1d1a22', '#3a3646', '#5d5b6b'], { flat: true }),
    23,
    11,
    3,
    5,
  );
  p.dots('#c09434', [
    [12, 10],
    [13, 10],
    [19, 10],
    [20, 10],
  ]); // açık renk kaşlar
  p.line('#9c6b58', 15, 17, 17, 17); // düz çizgi ağız: göz devirme
  // termos kahve
  const t = p.region(GRAY);
  p.rect(t, 24, 25, 3, 6);
  return p;
}

type BustId = Exclude<RosterId, 'huseyin' | 'mehmet'>; // ikisi yalnız v2 figürüyle çizilir (art/hero-looks.ts)
const MAKERS: Record<BustId, () => Pix> = { hale, erhan, timur, nuri };
/** `bust_<id>` dokusunu (yoksa) üret ve adını döndür. */
export function rosterBust(scene: Phaser.Scene, id: BustId) {
  const key = `bust_${id}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MAKERS[id]().render());
  return key;
}
