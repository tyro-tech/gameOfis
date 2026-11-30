import type Phaser from 'phaser';
import type { RosterId } from '../data';
import { Pix, type Ramp } from './pixelkit';

/**
 * Açılacak personaların küçük büstleri (32×32, önden; ui/pixelkit.ts). Atlas sprite'ları gelene kadar başlık
 * kartında durur; kilitliyken siluet olarak (tint) gösterilir, bu yüzden her birinin dış hattı ayırt edici:
 * Hüseyin kâküllü koyu kumral saç (kulakları örter) + gömlek-kravat + yaka kartı + ısıtmalı tütün çubuğu + elde grup mesajlı telefon, Erhan kapüşon + kumral saç,
 * Timur topuz + uzun sakal, Mehmet 3 numara saç + gözlük + kulaklık kablosu, Nuri kel + kıvrık bıyık + zincir,
 * Hale uzun sarı saç + renkli gözler. Doku adı `bust_<id>`.
 */
export const RBUST = 32;

const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const GRAY: Ramp = ['#3d3d44', '#6f717a', '#a3a5ad', '#d4d6dc'];
const WHITE: Ramp = ['#8f949f', '#c8ccd4', '#eceef2', '#ffffff'];
const BLONDE: Ramp = ['#7a5a1a', '#c09434', '#e8c25a', '#fbe39a'];
const KUMRAL: Ramp = ['#3b2616', '#6e4a2c', '#9a6c43', '#c29464'];
const DARKASH: Ramp = ['#22180f', '#3f2e1f', '#5c4430', '#7d6046']; // koyu kumral
const PALEBLUE: Ramp = ['#5a6f8a', '#9fb6d2', '#cddcee', '#eef4fb'];
const SUIT: Ramp = ['#0d0e14', '#1b1d28', '#2b2e3d', '#454a5e'];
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
  // ceketsiz: açık mavi gömlek + kravat, sinek kaydı traş
  torso(p, PALEBLUE);
  const collar = p.region(WHITE);
  p.poly(collar, [
    [12, 22],
    [15, 22],
    [16, 25],
    [17, 22],
    [20, 22],
    [18, 25.5],
    [16, 26.5],
    [14, 25.5],
  ]);
  const tie = p.region(RED, { flat: true });
  p.poly(tie, [
    [15.2, 25],
    [16.8, 25],
    [17.4, 30],
    [16, 31.5],
    [14.6, 30],
  ]);
  p.dots('#8fa6c4', [
    [21, 27],
    [21, 30],
  ]); // gömlek düğmesi hattı
  head(p, SKIN);
  // koyu kumral saç: alna düşen kâkül, yanlarda kulakları örter
  const h = p.region(DARKASH);
  p.poly(h, [
    [8.4, 16],
    [8.5, 8],
    [11, 5],
    [16, 4],
    [21, 5],
    [23.5, 8],
    [23.6, 16],
    [21.6, 16],
    [21.3, 10.5],
    [18.5, 10],
    [15.5, 9.5],
    [12.5, 10.8],
    [10.7, 16],
  ]);
  eyes(p, '#3f2e1f');
  mouth(p);
  // ısıtmalı tütün çubuğu: dudakta ince beyaz çubuk, ucunda gri, buhar
  p.line('#f4f1e8', 18, 17, 22, 16).dot(23, 16, '#9aa0aa');
  p.dots('#d4d6dc', [
    [24, 14],
    [25, 12],
    [24, 11],
  ]);
  // telefonda grup: her şeyi gruba yazar (yeşil/gri mesaj balonları, marka yok)
  const ph = p.region(['#0b0d12', '#15181f', '#23262e', '#3a3f4a'], { flat: true });
  p.rect(ph, 22, 23, 5, 8);
  p.rect(p.region(['#c9d3dc', '#dfe7ee', '#eef3f7', '#ffffff'], { flat: true }), 23, 24, 3, 6);
  p.dots('#4fc46e', [
    [24, 25],
    [25, 25],
    [24, 28],
    [25, 28],
  ]).dots('#a3a5ad', [
    [23, 26],
    [24, 26],
    [23, 29],
  ]);
  const ph2 = p.region(SKIN);
  p.ellipse(ph2, 24.5, 31, 2.5, 1.6);
  // şirket birleşmelerinden kalma yaka kartı: kordon + kart, dört logo
  p.line('#c9a227', 12, 22, 9, 27).line('#c9a227', 20, 22, 10, 27);
  const card = p.region(SHIRT, { flat: true });
  p.rect(card, 7, 27, 5, 5);
  p.dots('#d63a52', [[8, 28]])
    .dots('#3a6fb0', [[10, 28]])
    .dots('#1f7a45', [[8, 30]])
    .dots('#e6b422', [[10, 30]]);
  return p;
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

function mehmet() {
  const p = new Pix(RBUST, RBUST);
  torso(p, SUIT);
  shirtTie(p, SUIT);
  head(p, SKIN);
  // 3 numara: kafatasını saran ince koyu katman (ten altından seçilir)
  const h = p.region(['#1a1618', '#2c2629', '#3e363a', '#57494f']);
  p.shape(h, (x, y) => {
    const d = ((x - 16) / 6.2) ** 2 + ((y - 12.5) / 7.2) ** 2;
    return d <= 1 && d > 0.62 && y < 11;
  });
  p.dots('#6b5a60', [
    [14, 6],
    [17, 6],
    [12, 7],
    [20, 7],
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

const MAKERS: Record<RosterId, () => Pix> = { hale, huseyin, erhan, mehmet, timur, nuri };
/** Büstün tuvali (32×32); oynanabilir olan açılacak karakterlerin mesai başı portresi bunu büyütür (heroArt). */
export const rosterCanvas = (id: RosterId) => MAKERS[id]().render();

/** `bust_<id>` dokusunu (yoksa) üret ve adını döndür. */
export function rosterBust(scene: Phaser.Scene, id: RosterId) {
  const key = `bust_${id}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MAKERS[id]().render());
  return key;
}
