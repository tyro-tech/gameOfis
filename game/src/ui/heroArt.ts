import { Pix, type Ramp } from './pixelkit';
import type { PersonaId } from '../data';

/**
 * Oynanabilir kahramanların önden büstleri (64×72, ui/pixelkit.ts) — mesai başı cut-in'i (HeroIntroScene) için,
 * boss büstleriyle (ui/bossArt.ts) aynı dil: ışık sol üstten, bölge içi hacim, 1 px dış çizgi, isteğe bağlı kenar
 * ışığı. Her kahramanın imza eşyası büyük ve kıyafetten ayrı okunur:
 * Pınar ice latte + pembe telefon + topuz, Serkan kalın çerçeveli gözlük + kartvizit, Mahmut bıyık + yelek +
 * gazete + tespih, İbo mavi gömlek + gözlük + boyunda kulaklık + laptop. Pixel artist portresi gelirse atlas'taki
 * `hero_<id>` öncelikli (HeroIntroScene).
 */
export const HERO_W = 64,
  HERO_H = 72;

/** Kahraman rengi: cut-in şeridi, kenar ışığı. */
export const HERO_COL: Record<PersonaId, string> = {
  pinar: '#ff8fb1',
  serkan: '#5b8cff',
  mahmut: '#e6a23c',
  ibo: '#5be0a3',
};

const INK = '#15171c';
const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_W: Ramp = ['#6a3a2c', '#c27a5c', '#f0b48e', '#ffd9bd'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const HAIR: Ramp = ['#0c0a10', '#1d1a22', '#2e2a36', '#4a4458'];
const GEL: Ramp = ['#100c08', '#1a1612', '#3a3128', '#5e4f44'];
const IHAIR: Ramp = ['#120e0c', '#2a241f', '#4a4038', '#625448'];
const BLAZER: Ramp = ['#6b5a3e', '#b49e7c', '#d8c6a4', '#efe2c6'];
const TOP: Ramp = ['#a8a29a', '#d8d2c8', '#f6f2ea', '#ffffff'];
const NAVY: Ramp = ['#0f1830', '#1f2d4d', '#2c3e66', '#45598a'];
const VEST: Ramp = ['#3e2516', '#6b4328', '#8a5a3a', '#a8744e'];
const LSHIRT: Ramp = ['#2c4a6e', '#86a6cc', '#a9c6e8', '#d4e4f5'];
const BSHIRT: Ramp = ['#2c4f80', '#5b82b0', '#7fa6d4', '#a9c6e8'];
const PLASTIC: Ramp = ['#7f9bb3', '#b5d3ea', '#d7ebf9', '#ffffff'];
const PINK: Ramp = ['#8e3a5a', '#d26a90', '#ff9cc0', '#ffd0e2'];
const PAPER: Ramp = ['#8a8270', '#c9c0a8', '#efe8d6', '#fffbef'];
const CARD: Ramp = ['#9c978a', '#d9d4c6', '#f7f4ea', '#ffffff'];
const LAP: Ramp = ['#4f5662', '#7d8594', '#aeb6c2', '#d8dde5'];
const STEEL: Ramp = ['#5d6270', '#a3a7b2', '#d6d8de', '#f2f3f6'];

/** boyun, kulaklar, yüz (çene hattıyla) */
function head(p: Pix, skin: Ramp) {
  const neck = p.region(skin);
  p.rect(neck, 27, 40, 10, 12);
  const ears = p.region(skin);
  p.ellipse(ears, 19, 29, 3, 4).ellipse(ears, 45, 29, 3, 4);
  const face = p.region(skin);
  p.ellipse(face, 32, 26, 13, 15);
  p.poly(face, [
    [19, 26],
    [45, 26],
    [43, 38],
    [37, 44],
    [27, 44],
    [21, 38],
  ]);
  return face;
}
/** omuzlar + gövde */
function torso(p: Pix, ramp: Ramp) {
  const t = p.region(ramp);
  p.poly(t, [
    [4, 72],
    [6, 60],
    [14, 52],
    [26, 49],
    [38, 49],
    [50, 52],
    [58, 60],
    [60, 72],
  ]);
  return t;
}
/** dost gözler: ak, iris + parıltı, üst kirpik; kaşlar düz. Döner: parıltı pikselleri */
function eyes(p: Pix, iris: string, brow: string, lid = false, thick = false) {
  const W = '#f4f1e8';
  for (const ox of [24, 37]) {
    p.dots(W, [
      [ox, 28],
      [ox + 1, 28],
      [ox + 2, 28],
      [ox + 3, 28],
      [ox, 29],
      [ox + 1, 29],
      [ox + 2, 29],
      [ox + 3, 29],
    ]);
    p.dots(iris, [
      [ox + 1, 28],
      [ox + 2, 28],
      [ox + 1, 29],
      [ox + 2, 29],
    ]);
    p.dot(ox + 1, 28, '#ffffff');
    p.line(INK, ox - 1, 27, ox + 4, 27); // kirpik / üst kapak
    if (lid) p.line(INK, ox, 28, ox + 3, 28); // yarı inik kapak
    p.line(brow, ox - 1, 24, ox + 4, 24);
    if (thick) p.line(brow, ox, 25, ox + 3, 25);
  }
  return [
    [25, 28],
    [38, 28],
  ] as [number, number][];
}
function nose(p: Pix, dark: string) {
  p.dots(dark, [
    [33, 31],
    [33, 32],
    [33, 33],
    [31, 34],
  ]);
}

function pinar() {
  const p = new Pix(HERO_W, HERO_H);
  // uzun siyah saç arkada (omuzlara)
  const back = p.region(HAIR);
  p.ellipse(back, 32, 25, 16, 18);
  p.rect(back, 16, 26, 6, 22);
  p.rect(back, 42, 26, 6, 18);
  torso(p, BLAZER);
  const top = p.region(TOP);
  p.poly(top, [
    [26, 49],
    [38, 49],
    [32, 61],
  ]);
  // omuz çantası kayışı: sağ omuzdan sol kalçaya
  p.line('#8a6a44', 44, 50, 14, 70).line('#8a6a44', 45, 51, 15, 71);
  head(p, SKIN_W);
  // kâkül + topuz + pembe toka
  const bangs = p.region(HAIR);
  p.poly(bangs, [
    [18, 26],
    [19, 15],
    [25, 9],
    [33, 8],
    [41, 10],
    [46, 16],
    [46, 26],
    [43, 19],
    [35, 15],
    [27, 18],
    [22, 23],
  ]);
  p.ellipse(bangs, 32, 5, 6, 5);
  p.dots('#ff5d8f', [
    [28, 9],
    [29, 9],
    [30, 10],
    [34, 10],
    [35, 9],
    [36, 9],
  ]);
  const glint = eyes(p, '#3a2a24', '#1d1a22');
  nose(p, '#c27a5c');
  p.dots('#f2908a', [
    [23, 34],
    [24, 34],
    [40, 34],
    [41, 34],
  ]);
  p.line('#c0645a', 30, 39, 34, 39).dot(35, 38, '#c0645a'); // hafif gülümseme
  p.dots('#ffffff', [
    [17, 31],
    [17, 32],
  ]); // kulakta kulaklık
  // pembe telefon yüzün yanında (sağ el)
  const hand = p.region(SKIN_W);
  p.ellipse(hand, 51, 41, 4, 4.5);
  const phone = p.region(PINK);
  p.rect(phone, 48, 25, 7, 14);
  p.dots(INK, [
    [50, 27],
    [52, 27],
  ]);
  // ice latte (sol el, önde): şeffaf plastik bardak, kapak, yeşil pipet, espresso / buz / süt
  const straw = p.region(['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'], { flat: true });
  p.poly(straw, [
    [12, 50],
    [14, 50],
    [10, 39],
    [8, 39],
  ]);
  p.rect(straw, 5, 38, 4, 2);
  const cup = p.region(PLASTIC);
  p.poly(cup, [
    [7, 52],
    [21, 52],
    [20, 71],
    [8, 71],
  ]);
  const lid = p.region(['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff']);
  p.ellipse(lid, 14, 51, 8, 2.5);
  for (let y = 54; y < 70; y++)
    for (let x = 9; x < 19; x++) {
      const c = y < 58 ? '#7e4a2a' : y < 62 ? '#b8835a' : '#f1e6d0';
      p.dot(x + (y > 66 ? 0 : 0), y, c);
    }
  p.dots('#e6f6ff', [
    [11, 59],
    [12, 59],
    [11, 60],
    [12, 60],
    [16, 61],
    [17, 61],
    [16, 62],
    [17, 62],
    [13, 64],
    [14, 64],
  ]); // buz
  p.dots('#ffffff', [
    [8, 54],
    [8, 55],
    [8, 56],
    [8, 57],
  ]); // plastik parıltısı (sol üst)
  const lhand = p.region(SKIN_W);
  p.ellipse(lhand, 21, 62, 3.5, 4);
  return { pix: p, glint };
}

function serkan() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, NAVY);
  const tee = p.region(TOP);
  p.poly(tee, [
    [25, 49],
    [39, 49],
    [37, 72],
    [27, 72],
  ]);
  p.line('#0f1830', 25, 50, 28, 72).line('#0f1830', 39, 50, 36, 72); // açık ceket yakası
  head(p, SKIN);
  // jöleli kabarık saç (öne kalkık)
  const hair = p.region(GEL);
  p.poly(hair, [
    [18, 26],
    [18, 15],
    [23, 8],
    [29, 4],
    [38, 2],
    [45, 5],
    [47, 12],
    [46, 24],
    [43, 16],
    [36, 13],
    [27, 15],
    [21, 21],
  ]);
  // kalın çerçeveli gözlük
  const frame = p.region(['#0b0910', '#15111c', '#1f1c24', '#3a3646'], { flat: true });
  p.rect(frame, 21, 25, 10, 7).rect(frame, 34, 25, 10, 7).rect(frame, 30, 27, 5, 2);
  p.line('#1f1c24', 21, 27, 18, 28).line('#1f1c24', 43, 27, 46, 28);
  const lens = p.region(['#8fb0c8', '#bfe3ff', '#d9efff', '#ffffff'], { flat: true });
  p.rect(lens, 23, 27, 6, 3).rect(lens, 36, 27, 6, 3);
  p.dots(INK, [
    [26, 28],
    [26, 29],
    [39, 28],
    [39, 29],
  ]);
  p.dots('#ffffff', [
    [23, 27],
    [36, 27],
  ]);
  p.line('#1a1612', 22, 23, 29, 23).line('#1a1612', 35, 23, 42, 22); // kaş (biri kalkık)
  nose(p, '#a8604a');
  // kirli sakal + yan gülüş
  for (let x = 24; x <= 40; x += 2) p.dot(x, 41 + ((x / 2) % 2), '#a07a62');
  p.line('#7a3b32', 29, 38, 34, 38).dot(35, 37, '#7a3b32').dot(36, 36, '#7a3b32');
  // kartvizit havada (sağ el) + akıllı saat
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 53, 4, 4.5);
  const card = p.region(CARD);
  p.rect(card, 45, 41, 12, 7);
  p.line('#5a5a64', 47, 43, 53, 43).line('#9a9aa4', 47, 45, 51, 45);
  p.dots('#5be0a3', [
    [49, 57],
    [50, 57],
    [51, 57],
  ]);
  return {
    pix: p,
    glint: [
      [26, 28],
      [39, 28],
    ] as [number, number][],
  };
}

function mahmut() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, LSHIRT);
  // yelek (gömlek ortada görünür), düğmeler
  const vest = p.region(VEST);
  p.poly(vest, [
    [4, 72],
    [6, 60],
    [14, 52],
    [26, 49],
    [29, 72],
  ]);
  p.poly(vest, [
    [35, 72],
    [38, 49],
    [50, 52],
    [58, 60],
    [60, 72],
  ]);
  p.dots('#e6c48a', [
    [34, 58],
    [34, 63],
    [34, 68],
  ]);
  head(p, SKIN);
  // geriye taranmış siyah saç (yaşlı görünmez)
  const hair = p.region(HAIR);
  p.poly(hair, [
    [19, 24],
    [19, 14],
    [25, 8],
    [32, 7],
    [39, 8],
    [45, 14],
    [45, 24],
    [42, 16],
    [32, 12],
    [22, 16],
  ]);
  const glint = eyes(p, '#2a1d14', '#1d1a22', true, true);
  nose(p, '#a8604a');
  // gür bıyık
  const must = p.region(HAIR, { flat: true });
  p.poly(must, [
    [24, 37],
    [27, 35],
    [32, 36],
    [37, 35],
    [40, 37],
    [37, 38],
    [32, 37.5],
    [27, 38],
  ]);
  // koltuk altında katlı gazete (sol)
  const paper = p.region(PAPER);
  p.poly(paper, [
    [3, 56],
    [17, 52],
    [20, 70],
    [6, 72],
  ]);
  p.line('#7c7a80', 7, 57, 15, 55).line('#7c7a80', 8, 60, 16, 58).line('#7c7a80', 8, 63, 17, 61);
  p.line('#7c7a80', 9, 66, 14, 65);
  // elde tespih (sağ)
  const hand = p.region(SKIN);
  p.ellipse(hand, 52, 58, 4, 4.5);
  p.dots('#e08a1e', [
    [49, 62],
    [48, 64],
    [48, 66],
    [49, 68],
    [51, 69],
    [53, 68],
    [54, 66],
    [54, 64],
  ]);
  p.dots('#ffbf5a', [
    [49, 62],
    [48, 66],
    [51, 69],
  ]);
  return { pix: p, glint };
}

function ibo() {
  const p = new Pix(HERO_W, HERO_H);
  torso(p, BSHIRT);
  // gömlek yakası + düğme hattı
  const collar = p.region(['#5b82b0', '#a9c6e8', '#d4e4f5', '#eef4fb']);
  p.poly(collar, [
    [25, 49],
    [31, 49],
    [29, 55],
  ]);
  p.poly(collar, [
    [33, 49],
    [39, 49],
    [35, 55],
  ]);
  p.dots('#2c4f80', [
    [32, 57],
    [32, 61],
    [32, 65],
    [32, 69],
  ]);
  head(p, SKIN_PALE);
  // boyunda kulaklık: kafa bandı boynun arkasından dolanır, kırmızı kulaklıklar köprücük kemiğinde
  const hp = p.region(STEEL);
  p.poly(hp, [
    [19, 47],
    [27, 43],
    [27, 45],
    [21, 49],
  ]);
  p.poly(hp, [
    [45, 47],
    [37, 43],
    [37, 45],
    [43, 49],
  ]);
  const cups = p.region(['#6a1a26', '#b8344a', '#ff5d73', '#ff9aa8']);
  p.ellipse(cups, 18, 51, 4.5, 4).ellipse(cups, 46, 51, 4.5, 4);
  p.dots('#d6d8de', [
    [18, 51],
    [46, 51],
  ]);
  // kısa saç
  const hair = p.region(IHAIR);
  p.poly(hair, [
    [19, 22],
    [19, 14],
    [24, 9],
    [32, 8],
    [40, 9],
    [45, 14],
    [45, 22],
    [43, 16],
    [32, 14],
    [21, 16],
  ]);
  // ince çerçeveli gözlük
  const glint = eyes(p, '#2a241f', '#2a241f');
  p.line('#3b3646', 22, 26, 29, 26)
    .line('#3b3646', 22, 31, 29, 31)
    .line('#3b3646', 22, 26, 22, 31)
    .line('#3b3646', 29, 26, 29, 31);
  p.line('#3b3646', 35, 26, 42, 26)
    .line('#3b3646', 35, 31, 42, 31)
    .line('#3b3646', 35, 26, 35, 31)
    .line('#3b3646', 42, 26, 42, 31);
  p.line('#3b3646', 30, 28, 34, 28);
  nose(p, '#9c6b58');
  p.line('#8a5048', 30, 39, 34, 39); // traşlı, düz ağız
  // koltuk altında laptop (sol), yeşil ışık
  const lap = p.region(LAP);
  p.poly(lap, [
    [2, 60],
    [22, 57],
    [23, 63],
    [3, 66],
  ]);
  p.dots('#5be0a3', [
    [18, 60],
    [19, 60],
  ]);
  const hand = p.region(SKIN_PALE);
  p.ellipse(hand, 21, 66, 3.5, 3.5);
  return { pix: p, glint };
}

const MAKERS: Record<PersonaId, () => { pix: Pix; glint: [number, number][] }> = {
  pinar,
  serkan,
  mahmut,
  ibo,
};

/** Kahraman büstü: tuval + göz parıltı pikselleri. */
export function heroBust(id: PersonaId) {
  const m = MAKERS[id]();
  return { canvas: m.pix.render(HERO_COL[id]), eyes: m.glint };
}
