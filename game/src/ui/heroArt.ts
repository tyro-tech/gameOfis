import { Pix, type Ramp } from './pixelkit';
import type { PersonaId, RosterId } from '../data';
import { rosterCanvas } from './rosterArt';

/**
 * Oynanabilir kahramanların önden büstleri (64×72, ui/pixelkit.ts) — mesai başı cut-in'i (HeroIntroScene) için,
 * boss büstleriyle (ui/bossArt.ts) aynı dil: ışık sol üstten, bölge içi hacim, 1 px dış çizgi, isteğe bağlı kenar
 * ışığı. Her kahramanın imza eşyası büyük ve kıyafetten ayrı okunur:
 * Pınar ice latte + pembe telefon + topuz, Serkan siyah saç + hafif sakal + ince metal gözlük + kartvizit,
 * Mahmut uzun kollu gömlek + göbek + kirli sakal + gazete + tespih, İbrahim açık kahve ceket + açık mavi gömlek +
 * kısa saç (şakakta kır) + laptop. Pixel artist portresi gelirse atlas'taki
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
  hale: '#b48cff',
  huseyin: '#ff9a3c',
  erhan: '#4fd3ff',
  mehmet: '#c9d1de',
  timur: '#e8d8a8',
  nuri: '#ff5d8f',
};

const INK = '#15171c';
const SKIN: Ramp = ['#5a2f2a', '#a8604a', '#d9906a', '#f2c09a'];
const SKIN_W: Ramp = ['#6a3a2c', '#c27a5c', '#f0b48e', '#ffd9bd'];
const SKIN_PALE: Ramp = ['#5a3a34', '#9c6b58', '#cf9a7d', '#ecc6a6'];
const HAIR: Ramp = ['#0c0a10', '#1d1a22', '#2e2a36', '#4a4458'];
const GEL: Ramp = ['#0a090d', '#17151c', '#2a2630', '#46404f']; // siyah, jöleli
const IHAIR: Ramp = ['#120e0c', '#2a241f', '#4a4038', '#625448'];
const BLAZER: Ramp = ['#6b5a3e', '#b49e7c', '#d8c6a4', '#efe2c6'];
const TOP: Ramp = ['#a8a29a', '#d8d2c8', '#f6f2ea', '#ffffff'];
const NAVY: Ramp = ['#0f1830', '#1f2d4d', '#2c3e66', '#45598a'];
const PLASTIC: Ramp = ['#7f9bb3', '#b5d3ea', '#d7ebf9', '#ffffff'];
const PINK: Ramp = ['#8e3a5a', '#d26a90', '#ff9cc0', '#ffd0e2'];
const PAPER: Ramp = ['#8a8270', '#c9c0a8', '#efe8d6', '#fffbef'];
const CARD: Ramp = ['#9c978a', '#d9d4c6', '#f7f4ea', '#ffffff'];
const LAP: Ramp = ['#4f5662', '#7d8594', '#aeb6c2', '#d8dde5'];
const SAND: Ramp = ['#7a6c50', '#b2a383', '#d6c8a6', '#e8ddc2'];
const LBROWN: Ramp = ['#5a4028', '#8a6a48', '#b08a62', '#c9a47a'];
const LBLUE: Ramp = ['#7f9fc6', '#a9c6e8', '#bcd6f0', '#dbe8f6'];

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

/**
 * Pınar. `sip`: latte ağzında (açılış ekranı animasyonu, tools/make-icons.mjs), `level`: bardaktaki kahve (0–1).
 */
function pinar(o: { sip?: boolean; level?: number } = {}) {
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
  if (o.sip)
    p.dots('#9a4a44', [
      [30, 39],
      [31, 39],
    ]); // pipeti çeken dudak
  else p.line('#c0645a', 30, 39, 34, 39).dot(35, 38, '#c0645a'); // hafif gülümseme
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
  // ice latte (sol el, önde): şeffaf plastik bardak, kapak, yeşil pipet, espresso / buz / süt.
  // İçerken bardak ağız hizasına kalkar (dx, dy), pipet dudağa uzanır; kahve seviyesi üstten azalır.
  const dx = o.sip ? 6 : 0,
    dy = o.sip ? -10 : 0,
    lv = Math.max(0, Math.min(1, o.level ?? 1));
  const straw = p.region(['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'], { flat: true });
  if (o.sip) {
    p.poly(straw, [
      [18, 41],
      [19, 39],
      [29, 38],
      [29, 40],
    ]);
  } else {
    p.poly(straw, [
      [12, 50],
      [14, 50],
      [10, 39],
      [8, 39],
    ]);
    p.rect(straw, 5, 38, 4, 2);
  }
  const cup = p.region(PLASTIC);
  p.poly(cup, [
    [7 + dx, 52 + dy],
    [21 + dx, 52 + dy],
    [20 + dx, 71 + dy],
    [8 + dx, 71 + dy],
  ]);
  const lid = p.region(['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff']);
  p.ellipse(lid, 14 + dx, 51 + dy, 8, 2.5);
  const empty = 54 + Math.round((1 - lv) * 16); // bu satırın üstü boş (içildi)
  for (let y = 54; y < 70; y++)
    for (let x = 9; x < 19; x++) {
      if (y < empty) continue;
      const c = y < 58 ? '#7e4a2a' : y < 62 ? '#b8835a' : '#f1e6d0';
      p.dot(x + dx, y + dy, c);
    }
  const ice: [number, number][] = [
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
  ];
  p.dots(
    '#e6f6ff',
    ice.filter(([, y]) => y >= empty).map(([x, y]) => [x + dx, y + dy]),
  ); // buz
  p.dots(
    '#ffffff',
    [
      [8, 54],
      [8, 55],
      [8, 56],
      [8, 57],
    ].map(([x, y]) => [x + dx, y + dy] as [number, number]),
  ); // plastik parıltısı (sol üst)
  const lhand = p.region(SKIN_W);
  p.ellipse(lhand, 21 + dx, 62 + dy, 3.5, 4);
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
  // ince metal çerçeveli gözlük (Cenk 2026-11-30: "ince gözlük"): 1 px çerçeve, dolgusuz cam, köşede parlama
  const W = '#5d5b6b';
  for (const x0 of [21, 34]) {
    p.line(W, x0 + 1, 25, x0 + 8, 25)
      .line(W, x0 + 1, 31, x0 + 8, 31)
      .line(W, x0, 26, x0, 30)
      .line(W, x0 + 9, 26, x0 + 9, 30);
  }
  p.line(W, 31, 27, 33, 27);
  p.line(W, 21, 27, 18, 28).line(W, 43, 27, 46, 28);
  p.dots(INK, [
    [26, 28],
    [26, 29],
    [39, 28],
    [39, 29],
  ]);
  p.dots('#d6ecff', [
    [23, 26],
    [24, 27],
    [36, 26],
    [37, 27],
  ]);
  p.line('#1a1612', 22, 23, 29, 23).line('#1a1612', 35, 23, 42, 22); // kaş (biri kalkık)
  nose(p, '#a8604a');
  // hafif sakal: çene hattını izleyen seyrek kirli sakal (dama, tenin koyu tonları), ince bıyık gölgesi
  for (let y = 34; y <= 44; y++)
    for (let x = 20; x <= 44; x++) {
      const inFace =
        ((x - 32) / 13) ** 2 + ((y - 26) / 15) ** 2 <= 1 &&
        (y < 38 || Math.abs(x - 32) <= 11 - (y - 38) * 0.9);
      const zone = y >= 41 || Math.abs(x - 32) >= 8;
      if (inFace && zone && (x + y) % 2 === 0) p.dot(x, y, (x * 7 + y * 3) % 5 < 2 ? '#7a5444' : '#9a6c58');
    }
  for (let x = 29; x <= 35; x += 2) p.dot(x, 36, '#9a6c58');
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
  // uzun kollu kum rengi gömlek (ceket/yelek yok), kilolu: geniş omuz + göbek
  const sh = p.region(SAND);
  p.poly(sh, [
    [2, 72],
    [3, 60],
    [12, 51],
    [26, 48],
    [38, 48],
    [52, 51],
    [61, 60],
    [62, 72],
  ]);
  p.ellipse(sh, 34, 70, 22, 10); // göbek
  const collar = p.region(['#b2a383', '#e8ddc2', '#f4ecd8', '#ffffff']);
  p.poly(collar, [
    [25, 48],
    [31, 48],
    [29, 54],
  ]);
  p.poly(collar, [
    [33, 48],
    [39, 48],
    [35, 54],
  ]);
  p.dots('#8a7c60', [
    [32, 57],
    [33, 61],
    [33, 65],
    [34, 69],
  ]); // gerili düğmeler
  p.rect(p.region(['#8a7c60', '#b2a383', '#c4b693', '#d6c8a6'], { flat: true }), 40, 55, 7, 6); // cep
  p.dots('#3a6fb0', [
    [42, 53],
    [42, 54],
    [42, 55],
  ]); // kalem
  head(p, SKIN);
  // saç çizgisi önde: alçak, düz kesim, geriye taranmış
  const hair = p.region(HAIR);
  p.poly(hair, [
    [19, 24],
    [19, 13],
    [25, 8],
    [32, 7],
    [39, 8],
    [45, 13],
    [45, 24],
    [43, 18],
    [32, 17],
    [21, 18],
  ]);
  const glint = eyes(p, '#2a1d14', '#1d1a22', true, true);
  nose(p, '#a8604a');
  // kirli sakal (bıyık yok): yanak altı + çene, seyrek
  for (let y = 33; y <= 46; y++)
    for (let x = 18; x <= 46; x++) {
      const inFace = ((x - 32) / 13.5) ** 2 + ((y - 30) / 16) ** 2 <= 1;
      const zone = y >= 40 || Math.abs(x - 32) >= 7;
      if (inFace && zone && (x + y) % 2 === 0) p.dot(x, y, (x * 7 + y * 3) % 5 < 2 ? '#a2705a' : '#b8846a');
    }
  p.line('#7a3b32', 29, 39, 35, 39); // ağız
  // koltuk altında katlı gazete (sol)
  const paper = p.region(PAPER);
  p.poly(paper, [
    [1, 56],
    [15, 52],
    [18, 70],
    [4, 72],
  ]);
  p.line('#7c7a80', 5, 57, 13, 55).line('#7c7a80', 6, 60, 14, 58).line('#7c7a80', 6, 63, 15, 61);
  p.line('#7c7a80', 7, 66, 12, 65);
  // elde tespih (sağ)
  const hand = p.region(SKIN);
  p.ellipse(hand, 54, 60, 4, 4.5);
  p.dots('#e08a1e', [
    [51, 64],
    [50, 66],
    [50, 68],
    [51, 70],
    [53, 71],
    [55, 70],
    [56, 68],
    [56, 66],
  ]);
  p.dots('#ffbf5a', [
    [51, 64],
    [50, 68],
    [53, 71],
  ]);
  return { pix: p, glint };
}

function ibo() {
  const p = new Pix(HERO_W, HERO_H);
  // açık kahve ceket (önü açık) + açık mavi gömlek, yaka, düğmeler
  torso(p, LBROWN);
  const shirt = p.region(LBLUE);
  p.poly(shirt, [
    [26, 49],
    [38, 49],
    [36, 72],
    [28, 72],
  ]);
  const collar = p.region(['#8fb0d4', '#dbe8f6', '#eef4fb', '#ffffff']);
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
  p.dots('#6f93bf', [
    [32, 58],
    [32, 62],
    [32, 66],
    [32, 70],
  ]);
  p.line('#7a5a3c', 26, 50, 28, 72).line('#7a5a3c', 38, 50, 36, 72); // revers
  head(p, SKIN_PALE);
  // kısa saç, şakaklarda hafif kır (~40)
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
  p.dots('#9a948f', [
    [19, 19],
    [20, 20],
    [19, 21],
    [45, 19],
    [44, 20],
    [45, 21],
  ]);
  const glint = eyes(p, '#2a241f', '#2a241f');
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

const MAKERS: Partial<Record<PersonaId, () => { pix: Pix; glint: [number, number][] }>> = {
  pinar,
  serkan,
  mahmut,
  ibo,
};

/** Kahraman büstü: tuval + göz parıltı pikselleri. `opt` yalnız Pınar'da (latte içme kareleri). */
export function heroBust(id: PersonaId, opt?: { sip?: boolean; level?: number }) {
  const m = MAKERS[id];
  if (m) {
    const b = id === 'pinar' ? pinar(opt) : m();
    return { canvas: b.pix.render(HERO_COL[id]), eyes: b.glint };
  }
  // açılan karakterler (Hale, Hüseyin…): kendi 64 px büstü çizilene kadar 32 px kart büstü ×2, tabana oturtulmuş
  const src = rosterCanvas(id as RosterId),
    c = document.createElement('canvas');
  c.width = HERO_W;
  c.height = HERO_H;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, HERO_H - src.height * 2, src.width * 2, src.height * 2);
  return { canvas: c, eyes: [] as [number, number][] };
}
