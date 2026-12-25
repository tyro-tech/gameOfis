import { OUTLINE, Pix, type Ramp } from '../ui/pixelkit';

/**
 * Yere düşen eşyalar (Hale 2026-12-18, Cenk "düşen parçaların tasarımını daha güzel yap"): ₺ sikke, simit, Tümünü
 * Sil (silgi), Ortak Klasör, Sistem Bakımda ve XP gem'leri. pixelkit: 1 px `#15171c` dış çizgi, ışık sol üst, tam
 * sayı ölçek. Canlılık ucuz: kare değişimi (sikke 4 karelik dönüş; diğerleri `_0` durgun + `_1.._3` sol üstten sağ
 * alta geçen parlama şeridi). Kareleri `loot-art.ts LOOT_FRAMES` aynı `loot` dokusuna dizer; gem dokusu `gemCanvas`
 * (GameScene, renk + boy başına bir kez).
 */

/** Saf kare: boyut + RGBA (DOM yok; `render` yalnız tarayıcıda). */
export interface Frame {
  readonly w: number;
  readonly h: number;
  pixels(): Uint8ClampedArray;
  render(): HTMLCanvasElement;
}

function canvasOf(w: number, h: number, px: Uint8ClampedArray) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(w, h);
  img.data.set(px);
  cx.putImageData(img, 0, 0);
  return cv;
}

const frameOf = (w: number, h: number, px: Uint8ClampedArray): Frame => ({
  w,
  h,
  pixels: () => px,
  render: () => canvasOf(w, h, px),
});

const OL = parseInt(OUTLINE.slice(1), 16);
const isOutline = (d: Uint8ClampedArray, i: number) =>
  ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) === OL && d[i + 3] === 255;

/**
 * Parlama şeridi: `k` (1..n) adımında köşegen bant (x + y) üstündeki dolu, dış çizgi olmayan pikseller beyaza
 * doğru açılır. Siluet ve dış çizgi aynı kalır (kare değişince eşya titremez).
 */
export function sweep(base: Frame, k: number, n = 3): Frame {
  const src = base.pixels(),
    d = new Uint8ClampedArray(src),
    { w, h } = base,
    span = w + h,
    c = Math.round(((k - 0.5) / n) * span);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        s = x + y;
      if (d[i + 3] === 0 || isOutline(d, i)) continue;
      const a = s === c || s === c + 1 ? 0.7 : s === c - 1 || s === c + 2 ? 0.3 : 0;
      if (a) for (let j = 0; j < 3; j++) d[i + j] = Math.round(d[i + j] + (255 - d[i + j]) * a);
    }
  return frameOf(w, h, d);
}

const pixFrame = (p: Pix): Frame => frameOf(p.w, p.h, p.pixels());

/** Kare + 3 parlama karesi, ad `<ad>_0..3`. */
function shiny(name: string, p: Pix): Record<string, () => Frame> {
  const base = pixFrame(p);
  return {
    [`${name}_0`]: () => base,
    [`${name}_1`]: () => sweep(base, 1),
    [`${name}_2`]: () => sweep(base, 2),
    [`${name}_3`]: () => sweep(base, 3),
  };
}

const COIN = { W: '#fff3b0', A: '#ffd84d', a: '#e3bf55', m: '#a07c1c', k: '#6e5410' } as const;
/** Sikke maskeleri (dış çizgisiz; Pix ekler): yüz 11, yarım 7, kenar 3 piksel genişlik, hepsi 11 yükseklik. */
const COIN_MASK: Record<0 | 1 | 2, string[]> = {
  0: [
    '...#####...', //
    '..#######..',
    '.#########.',
    '###########',
    '###########',
    '###########',
    '###########',
    '###########',
    '.#########.',
    '..#######..',
    '...#####...',
  ],
  1: [
    '..###..',
    '.#####.',
    '#######',
    '#######',
    '#######',
    '#######',
    '#######',
    '#######',
    '#######',
    '.#####.',
    '..###..',
  ],
  2: Array.from({ length: 11 }, () => '###'),
};
/** ₺ (5×7): dikey sap, sağa yükselen iki çentik, sağa kıvrılan kuyruk. */
const LIRA_GLYPH = [
  '.#...', //
  '.#..#',
  '####.',
  '.#..#',
  '####.',
  '.#..#',
  '.###.',
];

/**
 * ₺ sikke (13×13 kare): kenarı sol üstte açık, sağ altta koyu; yüz düz altın, ortada koyu kabartma ₺. Dönüş:
 * yüz → yarım → kenar → yarım (yarım ve kenarda simge yok; ayna yok).
 */
function coin(phase: 0 | 1 | 2): Frame {
  const p = new Pix(13, 13),
    m = COIN_MASK[phase],
    w = m[0].length,
    ox = 1 + (11 - w) / 2,
    on = (x: number, y: number) => m[y]?.[x] === '#';
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      const rim = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
      let c: string = COIN.A;
      if (phase === 2) c = x === 0 ? COIN.W : x === 1 ? COIN.a : COIN.m;
      else if (rim) c = x / w + y / 11 < 0.95 ? COIN.W : COIN.m;
      else if (phase === 1 && x === Math.floor(w / 2)) c = COIN.a;
      p.dot(ox + x, 1 + y, c);
    }
  if (phase === 0) {
    LIRA_GLYPH.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '#') p.dot(1 + 3 + x, 1 + 2 + y, COIN.k);
      }),
    );
    p.dots(COIN.W, [
      [3, 4],
      [4, 3],
    ]);
  }
  return pixFrame(p);
}

const CRUST: Ramp = ['#7a4416', '#a8642a', '#cf8a42', '#e9b46e'];
const SESAME = '#f6e8c4';

/**
 * Simit (16×13 kare): 3/4 üstten halka, delik yukarıda (uzak iç duvar koyu), kıvrım izleri ve dağınık susam;
 * pekmez kabuğu sıcak kahve. Gerçek simit oranı: kalın halka, küçük delik.
 */
function simit(): Pix {
  const p = new Pix(16, 13);
  const r = p.region(CRUST);
  p.ellipse(r, 8, 6.6, 7.4, 5.4);
  // delik (boş): dış çizgiyi Pix kendisi çizer
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 16; x++)
      if (((x + 0.5 - 8) / 3.4) ** 2 + ((y + 0.5 - 5.8) / 2.1) ** 2 <= 1) p.reg[y * 16 + x] = -1;
  // uzak iç duvar: deliğin üst kenarı koyu (3/4 bakışta görünen iç yüz)
  p.dots('#7a4416', [
    [6, 4],
    [7, 4],
    [8, 4],
    [9, 4],
    [10, 4],
  ]);
  // kıvrım: halka boyunca kısa koyu çentikler
  p.dots('#a8642a', [
    [3, 4],
    [4, 3],
    [11, 2],
    [12, 3],
    [2, 8],
    [3, 9],
    [13, 8],
    [12, 9],
    [7, 10],
    [8, 11],
  ]);
  // susam
  p.dots(SESAME, [
    [4, 5],
    [6, 2],
    [9, 2],
    [12, 5],
    [5, 9],
    [10, 10],
    [13, 7],
    [2, 6],
    [8, 9],
  ]);
  p.dots('#fff6dc', [
    [5, 3],
    [3, 6],
  ]);
  return p;
}

const RUB: Ramp = ['#a83a52', '#d85a72', '#f08aa0', '#ffc2cf'];
const SLEEVE: Ramp = ['#163a66', '#2a64a8', '#4c95d8', '#9fd0ff'];

/**
 * Tümünü Sil (18×12 kare): yatay okul silgisi, 3/4 önden (açık üst yüz + koyu ön yüz): solda pembe kauçuk uç
 * (kullanılmış, sol üst köşesi aşınmış yuvarlak), sağda mavi karton kılıf, kılıfta iki ince beyaz şerit (metin yok).
 */
function sil(): Pix {
  const p = new Pix(18, 12);
  const rubTop = p.region(RUB, { flat: true }),
    rubFront = p.region(['#7a2238', '#a83a52', '#c44d66', '#d85a72'], { flat: true }),
    slTop = p.region(SLEEVE, { flat: true }),
    slFront = p.region(['#0f2848', '#163a66', '#1f4f86', '#2a64a8'], { flat: true });
  // üst yüz y 1..4, ön yüz y 5..9; kauçuk x 1..6, kılıf x 7..16
  p.rect(rubTop, 2, 1, 5, 4).rect(rubTop, 1, 2, 1, 3);
  p.rect(rubFront, 1, 5, 6, 5);
  p.rect(slTop, 7, 1, 10, 4);
  p.rect(slFront, 7, 5, 10, 5);
  // kılıf ağzı: kauçukla sınırda koyu çizgi; şeritler
  p.line('#0f2848', 7, 1, 7, 9);
  p.line('#ffffff', 9, 2, 15, 2).line('#ffffff', 9, 6, 15, 6).line('#9fd0ff', 9, 7, 15, 7);
  p.line('#4c95d8', 8, 4, 16, 4);
  // kauçuk: üst yüz açık kenar + parlama, ön yüzde silinme izi
  p.line('#ffc2cf', 2, 1, 6, 1).dot(1, 2, '#ffc2cf');
  p.dots('#ffffff', [
    [3, 2],
    [4, 2],
  ]);
  p.line('#f08aa0', 1, 5, 6, 5);
  return p;
}

const FOLDER: Ramp = ['#7a5310', '#b8821e', '#e8b443', '#ffd97a'];
const FOLDER_BACK: Ramp = ['#5e3f0c', '#7a5310', '#9a6a14', '#b8821e'];
const PAPER: Ramp = ['#9aa0aa', '#c9ced6', '#eef1f5', '#ffffff'];

/** Ortak Klasör (18×16 kare): sekmeli sarı klasör, arasından iki kâğıt, önde beyaz paylaşım düğümü (3 nokta). */
function klasor(): Pix {
  const p = new Pix(18, 16);
  const back = p.region(FOLDER_BACK);
  p.rect(back, 1, 2, 7, 2).rect(back, 1, 3, 16, 11);
  const paper = p.region(PAPER, { flat: true, soft: true });
  p.rect(paper, 3, 5, 7, 3);
  const paper2 = p.region(PAPER, { soft: true });
  p.rect(paper2, 9, 4, 6, 4);
  p.line('#9aa0aa', 10, 5, 13, 5);
  const front = p.region(FOLDER);
  p.poly(front, [
    [1, 7],
    [17, 7],
    [16, 14],
    [1, 14],
  ]);
  const n = '#7a5310';
  p.line(n, 6, 10, 11, 8.6).line(n, 6, 10, 11, 12);
  for (const [x, y] of [
    [5, 9],
    [11, 8],
    [11, 11],
  ] as const)
    p.dots('#ffffff', [
      [x, y],
      [x + 1, y],
      [x, y + 1],
      [x + 1, y + 1],
    ]);
  return p;
}

const SIGN: Ramp = ['#163a66', '#24578f', '#2f6fb0', '#4c8ccc'];
const YEL = '#ffd23f';

/**
 * Sistem Bakımda (18×18 kare): ayaklı mavi uyarı levhası, üstte büyük beyaz İngiliz anahtarı (sol alttan sağ üste,
 * sağ üstte açık ağızlı baş, sol altta halka uç), altta sarı-siyah arıza bandı.
 */
function bakim(): Pix {
  const p = new Pix(18, 18);
  p.line('#8a93a3', 4, 13, 2, 16).line('#5c6372', 13, 13, 15, 16);
  p.rect(p.region(SIGN), 2, 1, 14, 12);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 14; i++) p.dot(2 + i, 11 + r, (i + r) % 4 < 2 ? YEL : OUTLINE);
  const W = '#ffffff',
    S = '#c9d7ea';
  // baş: sağ üstte disk, ağzı sağ üste açık çentik; sap: 2 px köşegen; uç: sol altta küçük disk
  for (let y = 1; y < 11; y++)
    for (let x = 2; x < 16; x++) {
      const head = Math.hypot(x + 0.5 - 12, y + 0.5 - 4.5) <= 2.4,
        tail = Math.hypot(x + 0.5 - 4.5, y + 0.5 - 9.5) <= 1.1;
      if (head || tail) p.dot(x, y, head && x + 0.5 > 12 && y + 0.5 < 4.5 ? S : W);
    }
  for (let i = 0; i < 6; i++) p.dot(6 + i, 9 - i, W).dot(6 + i, 10 - i, S);
  // çentik: başın ortasından sağ üste açık ağız (levha renginde)
  p.dots('#2f6fb0', [
    [12, 4],
    [13, 3],
    [14, 2],
    [13, 2],
    [12, 3],
  ]);
  return p;
}

/** ₺ dönüş kareleri: yüz, yarım, kenar, yarım. */
const LIRA = [coin(0), coin(1), coin(2), coin(1)];

/** Kare adı → çizim. `loot-art.ts LOOT_FRAMES`'e katılır. */
const DOSSIER: Ramp = ['#4a1420', '#7a2434', '#a23a48', '#c8606a'];

/** Islak imza dosyası (16×18 kare): dik bordo dosya, solda sekme, sağda taşan beyaz kâğıt, kapakta etiket ve ıslak mavi imza. */
function dosya(): Pix {
  const p = new Pix(16, 18),
    paper = p.region(PAPER, { flat: true, soft: true });
  p.rect(paper, 6, 1, 8, 6);
  p.line('#9aa0aa', 8, 3, 12, 3);
  const cover = p.region(DOSSIER);
  p.rect(cover, 1, 3, 5, 3).rect(cover, 1, 5, 14, 12); // sol üstte sekme
  const label = p.region(PAPER, { flat: true, soft: true });
  p.rect(label, 3, 7, 10, 7);
  p.dots('#2a64a8', [
    [4, 11],
    [5, 10],
    [5, 9],
    [6, 10],
    [6, 11],
    [7, 11],
    [8, 10],
    [9, 11],
    [10, 10],
    [11, 10],
  ]);
  p.line('#9aa0aa', 4, 12, 11, 12);
  return p;
}

export const PICK_FRAMES: Record<string, () => Frame> = {
  lira_0: () => LIRA[0],
  lira_1: () => LIRA[1],
  lira_2: () => LIRA[2],
  lira_3: () => LIRA[3],
  ...shiny('simit', simit()),
  ...shiny('sil', sil()),
  ...shiny('klasor', klasor()),
  ...shiny('bakim', bakim()),
  ...shiny('dosya', dosya()),
};

/** Eşya başına zemin parıltısı rengi (yerdeki elips; eşyayı zeminden ayırır, ne olduğunu renkle de söyler). */
export const PICK_GLOW: Record<string, number> = {
  lira: 0xffd84d,
  simit: 0xffb86b,
  sil: 0xff8fb1,
  klasor: 0xffd97a,
  bakim: 0x8fd8ff,
  dosya: 0x8ce99a,
};

/**
 * Eşyanın o anki karesi (yaş `a` sn, yer `x` faz kayması): ₺ 1,4 sn'de bir döner (kare başına 80 ms), diğerleri
 * 1,8 sn'de bir parlama şeridi (kare başına 70 ms), kalan sürede `_0`. Saf.
 */
export function pickFrameAt(k: string, a: number, x = 0): number {
  if (!Number.isFinite(a)) return 0;
  const lira = k === 'lira',
    per = lira ? 1.4 : 1.8,
    step = lira ? 0.08 : 0.07,
    t = (((a + (x % 7) * 0.13) % per) + per) % per,
    i = Math.floor(t / step);
  return lira ? (i < 4 ? i : 0) : i >= 1 && i <= 3 ? i : 0;
}

const GEM: Record<string, Ramp> = {
  '5aa9ff': ['#1f4f86', '#2f7cc0', '#5aa9ff', '#a8dcff'],
  '5be0a3': ['#1d6e4c', '#2fa874', '#5be0a3', '#b8f5d8'],
  ffc93c: ['#8a5a10', '#d48a2a', '#ffc93c', '#fff3b0'],
};

/** Gem boy kademesi (iç kristal yarı genişlik × yarı yükseklik): küçük, orta, büyük, kırılabilir büyük. */
const GEM_SIZE: Record<number, [number, number]> = { 0: [2, 3], 1: [3, 4], 2: [4, 5], 3: [5, 6] };

/**
 * XP gem'i: dik eşkenar dörtgen kristal (kenarlı, sol üst yüz açık, sağ alt yüz koyu, tepe beyaz parıltı), dış çizgi.
 * `size` 0..3 (küçük mavi 7×9, orta yeşil 9×11, büyük altın 11×13, kırılabilir büyük 13×15). Renk bilinmiyorsa mavi.
 */
export function gemPix(color: number, size: number): Pix {
  const ramp = GEM[color.toString(16)] ?? GEM['5aa9ff'];
  const [hx, hy] = GEM_SIZE[Math.max(0, Math.min(3, size | 0))];
  const w = 2 * hx + 3,
    h = 2 * hy + 3,
    cx = w / 2,
    cy = h / 2;
  const p = new Pix(w, h);
  const r = p.region(ramp);
  p.poly(r, [
    [cx, cy - hy - 0.5],
    [cx + hx + 0.5, cy],
    [cx, cy + hy + 0.5],
    [cx - hx - 0.5, cy],
  ]);
  // orta kesit: yatay faset çizgisi (kristal okunur), sol yarı açık, sağ yarı koyu
  const my = Math.floor(cy);
  for (let x = Math.ceil(cx - hx + 1); x < cx + hx - 1; x++) p.dot(x, my, x < cx ? ramp[3] : ramp[1]);
  p.dot(Math.floor(cx) - 1, Math.floor(cy - hy + 1), '#ffffff');
  if (size >= 2) p.dot(Math.floor(cx) - 2, Math.floor(cy - hy + 2), '#ffffff');
  return p;
}

export function gemCanvas(color: number, size: number) {
  return gemPix(color, size).render();
}

/** Taşma gem'i rengi (eflatun; küçük mavi / orta yeşil / büyük altın gem'den ayrışır) */
const OVF_RAMP: Ramp = ['#4f1a63', '#8f37ad', '#d06cf0', '#f6c8ff'];
/**
 * Taşma gem'i (Cenk 2026-12-20, `systems/gem-cap.ts`): üç kristallik eflatun küme, arkada iki küçük, önde büyük
 * kristal (21×17). Mekanik VS'den, görünüş bizim: tek kristal değil, yığılmış kâğıt gibi küme. Dış çizgi, ışık sol üst.
 */
export function ovfGemPix(): Pix {
  const p = new Pix(21, 17);
  const diamond = (cx: number, cy: number, hx: number, hy: number) =>
    p.poly(p.region(OVF_RAMP), [
      [cx, cy - hy - 0.5],
      [cx + hx + 0.5, cy],
      [cx, cy + hy + 0.5],
      [cx - hx - 0.5, cy],
    ]);
  diamond(5.5, 9.5, 3, 4); // arka sol
  diamond(15.5, 9.5, 3, 4); // arka sağ
  diamond(10.5, 8.5, 5, 7); // ön büyük
  for (let x = 7; x < 14; x++) p.dot(x, 8, x < 10.5 ? OVF_RAMP[3] : OVF_RAMP[1]);
  p.dot(9, 3, '#ffffff');
  p.dot(8, 4, '#ffffff');
  p.dot(4, 7, '#ffffff');
  return p;
}
export const ovfGemCanvas = () => ovfGemPix().render();
