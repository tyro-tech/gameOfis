import type { Drawable } from './cutscenes.js';
import { PFONT, ptext, seeded } from './cutscenes.js';

/**
 * Kovulma (T25b, Cenk 2026-12-12: "kovulma ilk anını anime gibi çizebiliriz boss giriş sahnesinden ilham alarak.
 * sonra cutscene girer ve tutanak çıkar"). Ölümden sonra iki vuruş, ikisi de ara sahne dilinde (SceneFn gibi
 * `fn(g, t, env)`, tam sayı piksel, yumuşatma yok):
 *
 * 1. `firedSlam` (SLAM_W×SLAM_H, ~1,2 sn): boss VS girişinin kovulma hâli. Ekran zigzag şimşekle çapraz bölünür;
 *    üstte kovanın yakın planı sağdan iz bırakarak girer (boss büstü varsa o, yoksa sprite'ın üst yarısı tam sayı
 *    ölçekle), altta kahramanın şok yüzü soldan (Pınar: elle çizilmiş D2 yakın plan, lacivert kontur; diğerleri:
 *    idle karesinin başı büyütülür). Hız çizgileri, kısa flaş; 0,64 sn'de "KOVULDUN" mührü eğik çarpar (sarsıntı,
 *    toz, Pınar'ın ice latte'si düşer); sonda çapraz siyah perde.
 * 2. `firedElevator` (ELEV_W×ELEV_H, ~2,5 sn): 24. kat asansör holü. Kahraman koliyle (pembe pipetli latte, bitki,
 *    kupa) asansöre girer, döner; kovan dışarıda (Bedo el sallar). Göstergede KART GEÇERSİZ yanıp söner, kapılar
 *    kapanır, sonra 24 ▼ → 23 ▼. Pencere ve zemin ışığı saate göre (sabah / öğle / akşam). Kovanın sözü balonda,
 *    fesih gerekçesi alttaki şeritte; ikisi de parametre (onaylı metin: approvals/2026-12-12-kovulma-karti.json).
 *
 * Hareketi azalt (`env.reduce`): flaş ve sarsıntı yok, iz yok. Flaş sayısı 1,2 sn'de 2 (WCAG 2.3.1 sınırı içinde).
 */

export const SLAM_W = 160,
  SLAM_H = 240,
  SLAM_DUR = 1.2;
export const ELEV_W = 160,
  ELEV_H = 160,
  ELEV_DUR = 2.5;

export interface FiredEnv {
  /** kovanın kareleri (atlas `n` tuvalleri; sağa bakan 3/4 önden): insan idle, boss ya da ikon kareleri */
  killer: Drawable[];
  /** boss büstü (ui/bossArt.ts `bossBust(type, true).canvas`); yoksa slam'de killer[0]'ın üstü büyütülür */
  bust?: Drawable | null;
  /** kovanın adı (kart `w`, onaylı); slam'de ad plakası. Boşsa plaka yok */
  name?: string;
  /** kahraman kareleri (40×34, sağa bakar) */
  hero: { idle: Drawable[]; walk: Drawable[] };
  /** 'pinar' → elle çizilmiş D2 şok yüzü; başka persona → idle karesinin başı büyütülür */
  heroId?: string;
  /** kovanın sözü (kart `s`) */
  line: string;
  /** fesih gerekçesi (kart `g`); "Fesih gerekçesi:" etiketi şeritte sabit */
  reason: string;
  /** oyun içi saat (9..18): sabah < 11, öğle < 15, sonra akşam */
  hour: number;
  /** hareketi azalt: flaş, sarsıntı, iz yok */
  reduce?: boolean;
}

type G = CanvasRenderingContext2D;
const OL = '#15171c',
  NAVY = '#1b1e34';
const px = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const outCubic = (v: number) => 1 - (1 - clamp01(v)) ** 3;
const inOut = (v: number) => {
  v = clamp01(v);
  return v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2;
};
/** Bayer 4×4 eşik: saydamlık yerine düzenli tarama (pixel art'ta ara renk üretmez) */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** Kare çizimi: tam sayı konum ve ölçek; `flip` yatay aynalar. Kaynak dikdörtgeni isteğe bağlı. */
function blit(
  g: G,
  im: Drawable,
  x: number,
  y: number,
  s = 1,
  flip = false,
  src?: [number, number, number, number],
) {
  const [sx, sy, sw, sh] = src ?? [0, 0, im.width, im.height];
  x = Math.round(x);
  y = Math.round(y);
  if (!flip) {
    g.drawImage(im, sx, sy, sw, sh, x, y, sw * s, sh * s);
    return;
  }
  g.save();
  g.translate(x + sw * s, y);
  g.scale(-1, 1);
  g.drawImage(im, sx, sy, sw, sh, 0, 0, sw * s, sh * s);
  g.restore();
}

/** Piksel rengi fonksiyonundan satır koşuları (aynı renkli komşular tek fillRect). '' boş. */
function fillPixels(
  g: G,
  x0: number,
  y0: number,
  w: number,
  h: number,
  at: (x: number, y: number) => string,
) {
  for (let y = y0; y < y0 + h; y++) {
    let x = x0;
    while (x < x0 + w) {
      const c = at(x, y);
      let e = x + 1;
      while (e < x0 + w && at(e, y) === c) e++;
      if (c) px(g, x, y, e - x, 1, c);
      x = e;
    }
  }
}
/**
 * Durağan katman önbelleği: tarayıcıda bir kez ayrı tuvale çizilir, sonra tek drawImage (her karede binlerce
 * piksel yerine). DOM yoksa (birim testi) doğrudan çizer.
 */
const layers = new Map<string, HTMLCanvasElement>();
function layer(g: G, key: string, x: number, y: number, w: number, h: number, draw: (l: G) => void) {
  if (typeof document === 'undefined') {
    g.save();
    g.translate(x, y);
    draw(g);
    g.restore();
    return;
  }
  let c = layers.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const l = c.getContext('2d')!;
    l.imageSmoothingEnabled = false;
    draw(l);
    layers.set(key, c);
  }
  g.drawImage(c, x, y);
}

/** Karenin dolu piksel kutusu [x, y, w, h] (tuval değilse tüm kare). Önbellekli. */
const boxes = new WeakMap<object, [number, number, number, number]>();
function bbox(im: Drawable): [number, number, number, number] {
  const hit = boxes.get(im);
  if (hit) return hit;
  let out: [number, number, number, number] = [0, 0, im.width, im.height];
  const cx = (im as Partial<HTMLCanvasElement>).getContext?.call(im, '2d') as CanvasRenderingContext2D | null;
  if (cx?.getImageData) {
    const d = cx.getImageData(0, 0, im.width, im.height).data;
    let x0 = im.width,
      y0 = im.height,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < im.height; y++)
      for (let x = 0; x < im.width; x++)
        if (d[(y * im.width + x) * 4 + 3] > 0) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 >= 0) out = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }
  boxes.set(im, out);
  return out;
}

/** Harf haritası çizimi: satır satır aynı renkli koşular tek fillRect. */
function drawMap(g: G, rows: readonly string[], pal: Record<string, string>, x: number, y: number, s = 1) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    let i = 0;
    while (i < r.length) {
      const c = r[i];
      let k = i + 1;
      while (k < r.length && r[k] === c) k++;
      if (pal[c]) px(g, x + i * s, y + j * s, (k - i) * s, s, pal[c]);
      i = k;
    }
  }
}

// ---------------------------------------------------------------- metin (3×5 PFONT, ptext ile aynı ilerleme)
/** PFONT'ta olmayan işaretler: üç nokta, şapkalı harfler, tırnaklar */
export function firedText(s: string) {
  return String(s)
    .replace(/…/g, '...')
    .replace(/[âÂ]/g, 'a')
    .replace(/[îÎ]/g, 'i')
    .replace(/[ûÛ]/g, 'u')
    .replace(/[‘’`]/g, "'")
    .replace(/[“”"]/g, "'")
    .replace(/[;]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}
const NARROW = new Set(['·', '.', ',', "'", '!']);
export function textW(s: string) {
  let w = 0;
  for (const ch of firedText(s).toLocaleUpperCase('tr')) w += ch === ' ' ? 2 : NARROW.has(ch) ? 2 : 4;
  return Math.max(0, w - 1);
}
/** Kelime kaydırma (genişlik piksel). Tek kelime sığmazsa olduğu gibi kalır. */
export function wrapText(s: string, maxW: number) {
  const out: string[] = [];
  let cur = '';
  for (const word of firedText(s).split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (cur && textW(next) > maxW) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}
const LINE_H = 8; // 5 px harf + Ö/Ü/İ noktası (−2) + 1 boşluk

// ---------------------------------------------------------------- Pınar şok yüzü (D2, 44×48, 2× çizilir)
const SHOCK_PAL: Record<string, string> = {
  o: NAVY,
  h: '#1c1c22',
  H: '#3a3d48',
  k: '#121216',
  s: '#f6cea8',
  S: '#e0aa80',
  d: '#b27054',
  w: '#fcfdff',
  v: '#c6cde0',
  e: '#583420',
  p: '#121216',
  m: '#6a1e2e',
  T: '#fcfdff',
  t: '#f4808c',
  c: '#f4808c',
  b: '#aacef0',
  B: '#628ac8',
  u: '#40588c',
  W: '#e0f0fd',
  V: '#c6cde0',
  P: '#f67cae',
  Q: '#c44278',
};
/** Pınar, yakın plan şok: siyah saç + topuz, kocaman gözler (minik bebek, kovana, sağ üste bakar), açık ağız,
 * boyunda pembe kulaklık (büst kanonu), açık mavi çizgili gömlek + beyaz tişört. Işık sol üst, 3 ton. */
export const SHOCK_PINAR: readonly string[] = [
  '...................oooooo...................',
  '.................ooHHhhhhoo.................',
  '................oHHhhhhhhhko................',
  '................oHhhhhhhhhko................',
  '................ohhhhhhhhkko................',
  '...............ooohhhhhkkoooo...............',
  '.............oohhhooooooohhhhoo.............',
  '...........oohHHhhhhhhhhhhhhhhhoo...........',
  '..........ohHHhhhhhhhhhhhhhhhhhhko..........',
  '.........ohHhhhhhhhhhhhhhhhhhhhhkko.........',
  '........ohHHhhhhhhhhhhhhhhhhhhhhhkko........',
  '.......ohHHhhhhhhhhhhhhhhhhhhhhhhhkko.......',
  '.......ohHhhhhhhhhhhhhhhhhhhhhhhhhkko.......',
  '......ohhHhhhhhhhhhhhhshhhhhhhhhhhhkko......',
  '......ohHhhhhhhhhhhhhsssShhhhhhhhhhkko......',
  '......ohHhhhhhhhhhhhhssssshhhhhhhhhkko......',
  '.....ohhHhhhhhhhhhhhssssssshhhhhhhhhkko.....',
  '.....ohhHhhhhhhhhhsssssssssShhhhhhhhkko.....',
  '.....ohhHhhhsssooosssssssssooossshhhkko.....',
  '.....ohhhhhhssosssosssssssosssosshhhkko.....',
  '.....ohhhhhosssssssssssssssssssssohhkko.....',
  '.....ohhhhhhoooooooosssssooooooooShhkko.....',
  '.....ohhhhhhsovvvvvosssssovvvvvoSShhkko.....',
  '.....ohhhhhhsvwwwwwvsssssvwwwwwvSShhkko.....',
  '.....ohhhhhhsvwwwwwvsssssvwwwwwvSShhkko.....',
  '.....ohhhhhhsvwwwpwvsssssvwwwpwvSShhkko.....',
  '.....ohhhhhhsvwwwewvsssssvwwwewvSShhkko.....',
  '.....ohhhhhhsvwwwwwvsssssvwwwwwvSShhkko.....',
  '.....ohhhhhhssvwwwvsssssssvwwwvSSShhkko.....',
  '.....ohhhhhhsssSSSsssssssssSSSsSSShhkko.....',
  '.....ohhhhhhsssssssssssSsssssssSSShhkko.....',
  '.....ohhhhhhsccsssssssSdssssccSSSShhkko.....',
  '.....ohhhhhhhssssssssSdsssssssSSShhhkko.....',
  '.....ohhhhhhhssssssssssssssssSSShhhkko......',
  '.....ohhhhhhhhssssssoooooosssSSShhhkko......',
  '.....ohhhhhhhhsssssoTTTTTTosSSShhhhkko......',
  '.....ohhhhhhhhhssssommmmmmosSShhhhhkko......',
  '.....ohhhhhhhhhhsssommmmmmoSSShhhhhkko......',
  '.....ohhhhhhhhhhhssommttmmoSShhhhhhkko......',
  '.....ohhhhhhhhhhhhSSottttoSShhhhhhhkko......',
  '.....ohhhhhhhhhhhhhdSooooSdhhhhhhhhkko......',
  '....ohhhhhhhhhhkkhhdSSSSSSdhhkkhhhhhkko.....',
  '....ohhhhhhhhhkkoPQdddSSddQPokkhhhhhhko.....',
  '...ohhhhhhhhhkkoPPQQPPPPPPQQPPokkhhhhhko....',
  '..ohhhhhhhhhkobbPPbWWWWWWWbPPbbokhhhhhhko...',
  '.obbBbbBhhhkobbBbbWWWWWWWWWbbBbbokhhhBbbbo..',
  'obbBbbBbbBbbbbbBbbWWWWVVWWWbbBbbBbbBbbBbbuo.',
  'obbBbbBbbBbbBbbBbWWWWWVVWWWWbbBbbBbbBbbBbuo.',
];

const SWEAT = ['..o..', '.obo.', 'obwbo', 'obwbo', 'obbbo', 'oBbBo', '.oBo.', '..o..'];
const SWEAT_PAL: Record<string, string> = { o: NAVY, b: '#aacef0', w: '#f5f1ff', B: '#628ac8' };
/** Ice latte (pembe pipet), düşerken iki poz. 7×11 */
const LATTE: readonly string[][] = [
  [
    '....pP.',
    '....p..',
    '...p...',
    'oooooo.',
    'ollwcco',
    'olwccco',
    'olcccco',
    'ommmmmo',
    'ommmmmo',
    'ommmmmo',
    '.ooooo.',
  ],
  [
    '.......',
    'pp.....',
    '.Ppp...',
    '..oooo.',
    '.olwcco',
    'olwccco',
    'olccmmo',
    'occmmmo',
    'ommmmo.',
    'ommmo..',
    '.ooo...',
  ],
];
/** el (7 geniş, bardağın altını kavrar) ve gömlek kolu; 2× çizilir */
const HAND = ['oPoPoPo', 'osssSso', 'osssSdo', '.osSdo.'];
const HAND_OPEN = ['P.P.P..', 'sos.sP.', 'osssSso', '.osSdo.'];
const SLEEVE = ['.obBbo.'];
// (kolun üstünde manşet: HAND'in son satırı bileği kapatır)
const LATTE_PAL: Record<string, string> = {
  o: NAVY,
  l: '#f4f0e6',
  w: '#e0f0fd',
  c: '#e8d8a8',
  m: '#9a6c43',
  p: '#ff8fb1',
  P: '#e07aa8',
  s: '#f6cea8',
  S: '#e0aa80',
  d: '#b27054',
  b: '#aacef0',
  B: '#628ac8',
};

// ---------------------------------------------------------------- KOVULDUN mührü
/** Mühür maskesi: 0 boş, 1 mürekkep, 2 lacivert kontur, 3 kâğıt (tutanak fişi). */
interface Mask {
  w: number;
  h: number;
  a: Uint8Array;
}
let stampMask: Mask | null = null;
function makeStamp(): Mask {
  const word = 'KOVULDUN',
    S = 3, // harf pikseli 3×3 (3×5 → 9×15)
    adv = 4 * S + 1,
    tw = word.length * adv - 1 - S,
    pad = 6,
    w = tw + pad * 2,
    h = 5 * S + pad * 2,
    a = new Uint8Array(w * h).fill(3);
  const set = (x: number, y: number, v: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] = v;
  };
  // kontur, sonra çift çerçeve
  for (let x = 0; x < w; x++) {
    set(x, 0, 2);
    set(x, h - 1, 2);
  }
  for (let y = 0; y < h; y++) {
    set(0, y, 2);
    set(w - 1, y, 2);
  }
  for (let x = 2; x < w - 2; x++) for (const y of [2, 3, h - 4, h - 3]) set(x, y, 1);
  for (let y = 2; y < h - 2; y++) for (const x of [2, 3, w - 4, w - 3]) set(x, y, 1);
  // harfler
  let x0 = pad;
  for (const ch of word) {
    const m = PFONT[ch];
    for (let i = 0; i < 15; i++)
      if (m[i] === '1')
        for (let dy = 0; dy < S; dy++)
          for (let dx = 0; dx < S; dx++) set(x0 + (i % 3) * S + dx, pad + Math.floor(i / 3) * S + dy, 1);
    x0 += adv;
  }
  // lastik mühür dokusu: mürekkepte seyrek boşluk (kâğıt görünür)
  const r = seeded(71);
  for (let i = 0; i < a.length; i++) if (a[i] === 1 && r() < 0.05) a[i] = 3;
  return { w, h, a };
}
/**
 * Mührü (cx, cy) merkezli çizer. Eğim döndürme yerine sütun kaydırmayla (dikey kesme): her sütun bütün kalır,
 * harfler piksel piksel temiz okunur. `sc` tam sayı ölçek; altta koyu gölge.
 */
function drawStamp(g: G, cx: number, cy: number, slope: number, sc: number) {
  const m = (stampMask ??= makeStamp()),
    col = ['', '#ff5d73', NAVY, '#f4f0e6'],
    left = Math.round(cx - (m.w * sc) / 2),
    top = Math.round(cy - (m.h * sc) / 2);
  for (const pass of [0, 1])
    for (let u = 0; u < m.w; u++) {
      const sh = Math.round((u - m.w / 2) * slope) * sc,
        x = left + u * sc + (pass ? 0 : sc * 2),
        y0 = top + sh + (pass ? 0 : sc * 2);
      let v = 0;
      while (v < m.h) {
        const k = m.a[v * m.w + u];
        let e = v + 1;
        while (e < m.h && m.a[e * m.w + u] === k) e++;
        if (k) px(g, x, y0 + v * sc, sc, (e - v) * sc, pass ? col[k] : '#0b0910');
        v = e;
      }
    }
}

// ---------------------------------------------------------------- çizgi yardımcıları
/** Tam sayı adımlı çizgi; `ok(x,y)` kırpar (bölge maskesi). */
function line(
  g: G,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: string,
  ok?: (x: number, y: number) => boolean,
) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n),
      y = Math.round(y0 + ((y1 - y0) * i) / n);
    if (!ok || ok(x, y)) px(g, x, y, 1, 1, c);
  }
}

// ================================================================ 1) KOVULMA ANI
/** Zigzag bölme çizgisinin y'si (x'te): sol 150 → sağ 96, 8 px'lik dişler */
function splitY(x: number) {
  const base = 150 - (x * 54) / 160,
    k = ((x % 16) + 16) % 16;
  return Math.round(base + (k < 8 ? k : 16 - k) - 4);
}

/** Kovulma anı: t 0..SLAM_DUR. Tuval SLAM_W×SLAM_H. */
export function firedSlam(g: G, t: number, env: FiredEnv) {
  const red = !!env.reduce,
    T_STAMP = 0.64,
    hit = t - T_STAMP,
    f = Math.floor(t * 24); // titreşim karesi (24 fps)
  // sarsıntı: mühür çarpınca, sönümlü (tam sayı)
  let sx = 0,
    sy = 0;
  if (!red && hit >= 0 && hit < 0.22) {
    const a = Math.round(4 * (1 - hit / 0.22));
    sx = f % 2 ? a : -a;
    sy = f % 3 === 0 ? a : f % 3 === 1 ? -a : 0;
  }
  g.save();
  g.translate(sx, sy);
  // ---- arka planlar: üst kovan (koyu kızıl), alt kahraman (lacivert)
  const top = (x: number, y: number) => y < splitY(x) - 1,
    bot = (x: number, y: number) => y > splitY(x) + 1;
  // üst: kızıl, kovanın arkasında (sağ üst) açılan hale; alt: lacivert, aşağı koyulaşır. Geçişler taramalı.
  layer(g, 'slam-bg', -8, -8, SLAM_W + 16, SLAM_H + 16, (l) =>
    fillPixels(l, 0, 0, SLAM_W + 16, SLAM_H + 16, (X, Y) => {
      const x = X - 8,
        y = Y - 8,
        sy0 = splitY(x),
        b = bayer(x, y);
      if (y < sy0) {
        const d = Math.hypot((x - 130) * 0.8, y - 40) / 110;
        return b < d - 0.35 ? '#5a1622' : b < d + 0.1 ? '#94405c' : '#c86a86';
      }
      return b < (y - sy0) / 90 - 0.2 ? '#1e1a2b' : '#2c3e66';
    }),
  );
  // üst: sağdan sola akan hız çizgileri (kovan hücumda)
  const r1 = seeded(17);
  for (let i = 0; i < 26; i++) {
    const y = Math.floor(r1() * 150),
      len = 14 + Math.floor(r1() * 40),
      sp = 260 + r1() * 260,
      x = Math.round(SLAM_W + 40 - ((r1() * 400 + t * sp) % (SLAM_W + 120))),
      c = r1() < 0.3 ? '#ff5d73' : '#c86a86';
    for (let k = 0; k < len; k++) if (top(x + k, y)) px(g, x + k, y, 1, 1, c);
  }
  // alt: yüze odaklanan manga şok çizgileri (merkeze ulaşmaz), her karede yeniden dizilir
  const fcx = 50,
    fcy = 190,
    r2 = seeded(31 + (red ? 0 : f % 6));
  for (let i = 0; i < 40; i++) {
    const a = r2() * Math.PI * 2,
      r0 = 62 + r2() * 20,
      r1b = 140,
      c = r2() < 0.35 ? '#bcd6f0' : '#86a9cf';
    line(
      g,
      Math.round(fcx + Math.cos(a) * r0),
      Math.round(fcy + Math.sin(a) * r0),
      Math.round(fcx + Math.cos(a) * r1b),
      Math.round(fcy + Math.sin(a) * r1b),
      c,
      bot,
    );
  }
  // ---- kovan (üst sağ): sağdan girer, iz bırakır
  const kin = outCubic(t / 0.24),
    kx = Math.round((1 - kin) * 90);
  drawKiller(g, env, kx, red ? 0 : kin < 1 ? 1 : 0);
  // ---- kahraman şoku (alt sol): soldan girer, mühürde sarsılır
  const hin = outCubic((t - 0.1) / 0.24),
    hx = Math.round(-100 * (1 - hin)),
    jit = !red && hit >= 0 && hit < 0.3 && f % 2 ? 1 : 0;
  if (t >= 0.1) drawShock(g, env, 8 + hx + jit, 144, t);
  // ---- bölme şimşeği: beyaz çekirdek, sarı hale; çakarken kalın
  for (let x = -8; x < SLAM_W + 8; x++) {
    const y = splitY(x),
      wide = t < 0.14 || (hit >= 0 && hit < 0.1);
    px(g, x, y - 2, 1, 5, '#15171c');
    px(g, x, y - (wide ? 2 : 1), 1, wide ? 5 : 3, '#ffd84d');
    px(g, x, y, 1, 1, '#f5f1ff');
  }
  // ---- ad plakası (kovanın adı, onaylı `w`): üst solda, eğik bant
  if (env.name && t > 0.2) {
    const nm = firedText(env.name),
      w = textW(nm) + 8,
      sl = Math.round(outCubic((t - 0.2) / 0.12) * (w + 10)) - w - 10;
    px(g, sl + 2, 10, w + 2, 11, OL);
    px(g, sl + 3, 11, w, 9, '#f4f0e6');
    px(g, sl + 3, 18, w, 2, '#c9d1de');
    ptext(g, nm, sl + 7, 13, NAVY);
  }
  // ---- ice latte (Pınar): alttan kalkan elinde; mühürle birlikte elden kayar, el açık kalır
  if ((env.heroId ?? 'pinar') === 'pinar' && t > 0.1) {
    const fall = Math.max(0, hit),
      up = Math.round((1 - outCubic((t - 0.1) / 0.24)) * 60),
      hx0 = 102,
      hy0 = 176 + up,
      lx = hx0 + Math.round(fall * 30),
      ly = hy0 + Math.round(fall * fall * 260),
      pose = fall > 0.06 ? 1 : 0;
    // kol (gömlek kolu, açık mavi çizgili) ve el (pembe oje), 3×
    for (let y = hy0 + 39; y < SLAM_H + 8; y += 3) drawMap(g, SLEEVE, LATTE_PAL, hx0, y, 3);
    if (fall > 0) drawMap(g, HAND_OPEN, LATTE_PAL, hx0, hy0 + 27, 3);
    if (ly < SLAM_H) drawMap(g, LATTE[pose], LATTE_PAL, lx, ly, 3);
    if (fall <= 0) drawMap(g, HAND, LATTE_PAL, hx0, hy0 + 27, 3);
    if (fall > 0.12 && fall < 0.5) {
      // dökülen damlalar
      const dr = seeded(5);
      for (let i = 0; i < 6; i++)
        px(g, lx + 3 + Math.round(dr() * 18), ly - 4 - Math.round(dr() * 18 * (1 + fall)), 2, 2, '#e8d8a8');
    }
  }
  // ---- mühür: 0,54'te 3×, 0,6'ta 2×, 0,64'te 1× çarpar (tam sayı ölçek adımları), çarpınca 1 px basılır
  if (t >= 0.54) {
    const sc = hit < -0.04 ? 3 : hit < 0 ? 2 : 1;
    drawStamp(g, 80, 124 + (hit >= 0 && hit < 0.05 ? 1 : 0), -0.2, sc);
    // çarpma tozu ve kıvılcımlar
    if (hit >= 0 && hit < 0.3 && !red) {
      const dr = seeded(9);
      for (let i = 0; i < 18; i++) {
        const a = dr() * Math.PI * 2,
          d = 40 + hit * 160 * (0.6 + dr() * 0.6);
        const x = 80 + Math.round(Math.cos(a) * d * 1.3),
          y = 124 + Math.round(Math.sin(a) * d * 0.6),
          s = hit < 0.15 ? 2 : 1;
        px(g, x, y, s, s, i % 3 ? '#f5f1ff' : '#ffd84d');
      }
    }
  }
  g.restore();
  // ---- flaş: giriş (0..0,06) ve çarpma (0,64..0,7); hareketi azaltta yalnız ince renk taraması
  const fl = t < 0.06 ? 1 - t / 0.06 : hit >= 0 && hit < 0.07 ? 1 - hit / 0.07 : 0;
  if (fl > 0) {
    if (red) dither(g, 0, 0, SLAM_W, SLAM_H, '#f5f1ff', fl * 0.25);
    else dither(g, 0, 0, SLAM_W, SLAM_H, '#f5f1ff', 0.35 + fl * 0.65);
  }
  // ---- çıkış: çapraz siyah perde (sol alttan sağ üste), asansör sahnesi siyahtan açılır
  if (t > SLAM_DUR - 0.14) {
    const k = clamp01((t - (SLAM_DUR - 0.14)) / 0.12),
      edge = Math.round(k * (SLAM_W + SLAM_H + 40));
    for (let y = 0; y < SLAM_H; y++) {
      const w = edge - (SLAM_H - y);
      if (w > 0) px(g, 0, y, Math.min(SLAM_W, w), 1, '#0b0910');
    }
  }
}

/** Bayer taramalı örtü: `k` 0..1 kapsama */
function dither(g: G, x0: number, y0: number, w: number, h: number, c: string, k: number) {
  if (k >= 1) return px(g, x0, y0, w, h, c);
  const q = Math.round(k * 16) / 16;
  if (q <= 0) return;
  layer(g, `d${c}${w}x${h}@${q}`, x0, y0, w, h, (l) =>
    fillPixels(l, 0, 0, w, h, (x, y) => (bayer(x, y) < q ? c : '')),
  );
}

/** büstü olmayan kovanın (sprite) slam'deki en büyük tam sayı ölçeği */
export const SPRITE_MAX = 3;

/** Kovanın yakın planı üst bölgede; `trail` > 0 ise iki iz kopyası (giriş hareketi). Bölge kırpması satır satır. */
function drawKiller(g: G, env: FiredEnv, dx: number, trail: number) {
  let im: Drawable | undefined = env.bust ?? undefined,
    src: [number, number, number, number],
    s: number,
    flip = false;
  if (im) {
    src = [0, 0, im.width, im.height];
    s = Math.max(1, Math.floor(150 / Math.max(im.width, im.height)));
  } else {
    im = env.killer[0];
    if (!im) return;
    // büst yok: sprite'ın dolu kutusunun üst kısmı (baş + gövde), kahramana (sola) dönük. En çok 3× (T25c: 4–5×'te
    // 40×34 sprite blok blok görünüyordu, Güvenlik örneği); üst bölgenin ortasına, alt kenarı şimşeğin arkasına girer
    const [bx, by, bw, bh] = bbox(im),
      ch = bh < 20 ? bh : Math.ceil(bh * 0.72);
    src = [bx, by, bw, ch];
    s = Math.max(2, Math.min(SPRITE_MAX, Math.floor(Math.min(110 / ch, 130 / bw))));
    flip = true;
  }
  const w = src[2] * s,
    h = src[3] * s,
    cx = Math.round(SLAM_W * 0.62),
    x = env.bust ? SLAM_W - w + Math.round(w * 0.1) + dx : cx - Math.round(w / 2) + dx,
    y = env.bust ? 2 : Math.max(26, splitY(cx) - h + 6);
  // bölge kırpması: kesen çizginin altındaki kısım görünmez (satır satır klip yerine dikdörtgen klip + çizgi üstü)
  g.save();
  g.beginPath();
  g.moveTo(-8, -8);
  g.lineTo(SLAM_W + 8, -8);
  for (let xx = SLAM_W + 8; xx >= -8; xx -= 2) g.lineTo(xx, splitY(xx) - 1);
  g.closePath();
  g.clip();
  if (trail) {
    g.globalAlpha = 0.25;
    blit(g, im, x + 36, y, s, flip, src);
    g.globalAlpha = 0.45;
    blit(g, im, x + 18, y, s, flip, src);
    g.globalAlpha = 1;
  }
  blit(g, im, x, y, s, flip, src);
  g.restore();
}

/** Kahramanın şok yüzü (alt bölge). Pınar: SHOCK_PINAR 2×; diğerleri: idle başı büyütülür. */
function drawShock(g: G, env: FiredEnv, x: number, y: number, t: number) {
  g.save();
  g.beginPath();
  g.moveTo(-8, SLAM_H + 8);
  g.lineTo(SLAM_W + 8, SLAM_H + 8);
  for (let xx = SLAM_W + 8; xx >= -8; xx -= 2) g.lineTo(xx, splitY(xx) + 2);
  g.closePath();
  g.clip();
  const pinar = (env.heroId ?? 'pinar') === 'pinar';
  if (pinar) {
    drawMap(g, SHOCK_PINAR, SHOCK_PAL, x, y, 2);
    // alında anime "kararma" çizgileri (mühürden önce iner)
    const gl = clamp01((t - 0.3) / 0.2);
    for (let i = 0; i < 6; i++) {
      const lx = x + 30 + i * 4,
        len = Math.round(gl * (6 + (i % 2) * 3));
      if (len > 0) px(g, lx, y + 30, 2, len * 2, '#628ac8');
    }
    // ter damlası: şakaktan süzülür (anime, büyük)
    if (t > 0.42) {
      const sw = clamp01((t - 0.42) / 0.7);
      drawMap(g, SWEAT, SWEAT_PAL, x + 70, y + 22 + Math.round(sw * 16), 2);
    }
  } else {
    const im = env.hero.idle[0];
    if (im) {
      // baş + omuz: dolu kutunun üst 20 satırı, 5×
      const [bx, by, bw] = bbox(im);
      blit(g, im, x, y - 4, 5, false, [bx, by, Math.min(bw, 24), 20]);
    }
  }
  g.restore();
}

// ================================================================ 2) ASANSÖR
type Hour = 'sabah' | 'ogle' | 'aksam';
export const hourKey = (h: number): Hour => (h < 11 ? 'sabah' : h < 15 ? 'ogle' : 'aksam');
const SKY: Record<Hour, { sky: string[]; light: string; city: string; lit: boolean; wall: string }> = {
  sabah: {
    sky: ['#8fb8ff', '#bcd6f0', '#ffd6de', '#f4f0e6'],
    light: '#ffd6de',
    city: '#6b5684',
    lit: false,
    wall: '#4a4458',
  },
  ogle: {
    sky: ['#5b8cff', '#8fb8ff', '#bcd6f0', '#eceef2'],
    light: '#f4f0e6',
    city: '#5c6270',
    lit: false,
    wall: '#504a5e',
  },
  aksam: {
    sky: ['#5c35aa', '#c86a86', '#ff9a3c', '#ffd84d'],
    light: '#ffa24d',
    city: '#29233a',
    lit: true,
    wall: '#433d51',
  },
};
// asansör geometrisi (sahne 160×130, altında 30 px şerit)
const FLOOR = 104,
  DX = 100,
  DW = 36,
  DY = 60,
  DH = FLOOR - DY,
  SCENE_H = 130;

/** Koli 21×14 (kutu + üstten taşanlar): bitki (sol), kupa (orta), pembe pipetli ice latte (sağ). */
const KOLI: readonly string[] = [
  '.................pP..',
  '..g.g............p...',
  '.gGggGg.......ooopoo.',
  'gGgGggG.owwwo.ollllo.',
  '.ggGgGg.owwWoooccccoo',
  '..gGg..oowwWo.ommmmo.',
  'ooooooooowwwooommmmoo',
  'okkkkkkkkkkkkkkkkkkko',
  'oKKKKKKKKKKKKKKKKKKKo',
  'oKKKKKKKKcccKKKKKKKKo',
  'oKKKKKKKKKKKKKKKKKKKo',
  'oKKKKKKKKKKKKKKKKKKKo',
  'odddddddddddddddddddo',
  'ooooooooooooooooooooo',
];
const KOLI_FLIP = KOLI.map((r) => [...r].reverse().join(''));
const KOLI_PAL: Record<string, string> = {
  o: NAVY,
  g: '#3fa66b',
  G: '#9fbc87',
  w: '#eceef2',
  W: '#b4c0ce',
  p: '#ff8fb1',
  P: '#e07aa8',
  c: '#e8d8a8',
  l: '#e0f0fd',
  m: '#9a6c43',
  k: '#8a6a48',
  K: '#b08a62',
  d: '#6a4a32',
};

/** Kahraman + koli: koli ellerin önünde (D2 karesinde eller ~x 20..34, y 16..24). `flip`: sola bakar. */
function heroWithBox(g: G, im: Drawable | undefined, x: number, y: number, flip: boolean) {
  if (im) blit(g, im, x, y, 1, flip);
  // koli, elindeki latte'nin yerini örter (D2 karesinde bardak ~x 28..33, y 13..22): koli 21×14, y 12..25
  const bx = flip ? x + 40 - 21 - 13 : x + 13;
  drawMap(g, flip ? KOLI_FLIP : KOLI, KOLI_PAL, bx, y + 12);
}

/** Asansör holünün durağan katmanı (saate göre): duvar, spotlar, pencere, zemin ışığı, kasa, kabin içi, kat plakası. */
function elevStatic(g: G, H: Hour) {
  const P = SKY[H],
    FX = DX - 5,
    FW = DW + 10;
  // ---- duvar, tavan
  px(g, 0, 0, ELEV_W, SCENE_H, P.wall);
  for (let x = 0; x < ELEV_W; x += 20) {
    px(g, x, 8, 1, FLOOR - 8, '#3a3646');
    px(g, x + 1, 8, 1, FLOOR - 8, '#5a506e');
  }
  px(g, 0, 0, ELEV_W, 8, '#1e1a2b');
  px(g, 0, 8, ELEV_W, 1, '#15171c');
  // gömme spotlar ve duvardaki ışık konileri (taramalı)
  for (const lx of [16, 118]) {
    px(g, lx - 3, 6, 7, 2, '#f4f0e6');
    for (let y = 9; y < 40; y++) {
      const half = Math.floor((y - 9) / 2) + 2;
      for (let x = lx - half; x <= lx + half; x++)
        if (bayer(x, y) < 0.32 * (1 - (y - 9) / 31)) px(g, x, y, 1, 1, '#5a506e');
    }
  }
  // lambri (alt duvar) ve süpürgelik
  px(g, 0, 88, ELEV_W, FLOOR - 88, '#3a3646');
  px(g, 0, 88, ELEV_W, 1, '#5a506e');
  px(g, 0, FLOOR - 2, ELEV_W, 2, '#26232c');
  // ---- pencere (boydan): saate göre gökyüzü, şehir silueti
  const WX = 38,
    WY = 14,
    WW = 46,
    WH = 74;
  fillPixels(g, WX, WY, WW, WH, (x, y) => {
    const band = ((y - WY) / WH) * (P.sky.length - 1),
      i = Math.floor(band);
    return bayer(x - WX, y - WY) < band - i ? P.sky[Math.min(i + 1, P.sky.length - 1)] : P.sky[i];
  });
  if (H === 'aksam') {
    // batan güneş
    px(g, WX + 30, WY + 50, 8, 3, '#fff19a');
    px(g, WX + 29, WY + 51, 10, 2, '#ffd84d');
  }
  const cr = seeded(H === 'aksam' ? 11 : 12);
  for (let x = 0; x < WW;) {
    const bw = 4 + Math.floor(cr() * 7),
      bh = 10 + Math.floor(cr() * 30);
    px(g, WX + x, WY + WH - bh, Math.min(bw, WW - x), bh, P.city);
    if (P.lit)
      for (let yy = WY + WH - bh + 2; yy < WY + WH - 1; yy += 3)
        for (let xx = WX + x + 1; xx < WX + Math.min(x + bw, WW) - 1; xx += 2)
          if (cr() < 0.35) px(g, xx, yy, 1, 1, '#ffd84d');
    x += bw + (cr() < 0.3 ? 1 : 0);
  }
  // kasa ve kayıtlar
  px(g, WX - 2, WY - 2, WW + 4, 2, '#26232c');
  px(g, WX - 2, WY + WH, WW + 4, 2, '#26232c');
  px(g, WX - 2, WY, 2, WH, '#26232c');
  px(g, WX + WW, WY, 2, WH, '#26232c');
  px(g, WX + WW / 2 - 1, WY, 2, WH, '#26232c');
  px(g, WX, WY + 30, WW, 1, '#26232c');
  // cam parlaması (sol üst ışık)
  for (let k = 0; k < 10; k++) px(g, WX + 4 + k, WY + 16 - k, 1, 1, '#f5f1ff');
  for (let k = 0; k < 6; k++) px(g, WX + 4 + k, WY + 22 - k, 1, 1, '#f5f1ff');
  // ---- zemin: parlak karo, pencere ışığı süzülür
  for (let y = FLOOR; y < SCENE_H; y++) {
    const row = Math.floor((y - FLOOR) / 6);
    for (let x = 0; x < ELEV_W; x += 16) {
      const col = Math.floor((x + (row % 2) * 8) / 16);
      px(g, x - (row % 2) * 8, y, 16, 1, (row + col) % 2 ? '#2b2a2e' : '#26232c');
    }
  }
  for (let y = FLOOR + 6; y < SCENE_H; y += 6) px(g, 0, y, ELEV_W, 1, '#1d1a22');
  // pencere ışığı: paralelkenar, sağa uzar
  fillPixels(g, 0, FLOOR, ELEV_W, SCENE_H - FLOOR, (x, y) => {
    const d = y - FLOOR;
    return x >= WX + 4 + Math.round(d * 1.4) &&
      x < WX + WW - 2 + Math.round(d * 2.2) &&
      bayer(x, y) < 0.22 - d * 0.007
      ? P.light
      : '';
  });
  // ---- asansör: dudaklı paslanmaz kasa
  px(g, FX - 1, DY - 6, FW + 2, FLOOR - DY + 6, OL);
  px(g, FX, DY - 5, FW, FLOOR - DY + 5, '#b4c0ce');
  px(g, FX, DY - 5, FW, 1, '#eceef2');
  px(g, FX, DY - 5, 1, FLOOR - DY + 5, '#eceef2');
  px(g, FX + FW - 1, DY - 5, 1, FLOOR - DY + 5, '#5c6270');
  // dudak: iç pervaz (bir ton koyu basamak + gölge)
  px(g, DX - 2, DY - 2, DW + 4, DH + 2, '#5c6270');
  px(g, DX - 2, DY - 2, DW + 4, 1, '#c9d1de');
  px(g, DX - 1, DY - 1, DW + 2, DH + 1, '#1d1a22');
  // kabin içi: sıcak ışık, ahşap panel, ayna, tutamak
  px(g, DX, DY, DW, DH, '#8a6a48');
  px(g, DX, DY, DW, 2, '#f4f0e6');
  px(g, DX, DY + 2, DW, 1, '#e8d8a8');
  px(g, DX + 3, DY + 5, DW - 6, 20, '#b08a62');
  px(g, DX + 3, DY + 5, DW - 6, 1, '#e8d8a8');
  for (let x = DX + 3 + 9; x < DX + DW - 3; x += 10) px(g, x, DY + 5, 1, 20, '#8a6a48');
  px(g, DX + 3, DY + 27, DW - 6, 1, '#c9d1de');
  px(g, DX, DY + DH - 5, DW, 5, '#6a4a32');
  px(g, DX, DY, 2, DH, '#6a4a32');
  px(g, DX + DW - 2, DY, 2, DH, '#6a4a32');
  // kat plakası (yalnız numara)
  px(g, FX - 14, 64, 11, 9, OL);
  px(g, FX - 13, 65, 9, 7, '#b4c0ce');
  px(g, FX - 13, 65, 9, 1, '#eceef2');
  ptext(g, '24', FX - 12, 66, NAVY);
}

/** Asansör sahnesi: t 0..ELEV_DUR. Tuval ELEV_W×ELEV_H (sahne 160×130 + gerekçe şeridi). */
export function firedElevator(g: G, t: number, env: FiredEnv) {
  const H = hourKey(env.hour),
    blink = Math.floor(t * 4) % 2 === 0,
    invalid = t < 1.7,
    closeK = inOut((t - 0.9) / 0.7);
  layer(g, 'elev-' + H, 0, 0, ELEV_W, SCENE_H, (l) => elevStatic(l, H));
  const FX = DX - 5,
    FW = DW + 10;
  // ---- kovan dışarıda (sol): Bedo el sallar, diğerleri idle döngüsü; küçükler 2× ve süzülür
  const kf = env.killer.length ? env.killer[Math.floor(t * 6) % env.killer.length] : undefined;
  let headX = 22,
    headY = 50;
  if (kf) {
    const small = kf.height < 24,
      s = small ? 2 : 1,
      kw = kf.width * s,
      kh = kf.height * s,
      bob = small ? Math.round(Math.sin(t * 5) * 2) : 0,
      kx = Math.max(2, 22 - Math.floor(kw / 2)),
      ky = small ? FLOOR - 30 - kh + bob : FLOOR - kh + 1;
    // gölge
    px(g, kx + Math.floor(kw * 0.15), FLOOR - 1, Math.ceil(kw * 0.7), 2, '#1d1a22');
    // zemin yansıması (ters, sönük)
    g.save();
    g.globalAlpha = 0.18;
    g.translate(0, FLOOR * 2);
    g.scale(1, -1);
    blit(g, kf, kx, small ? FLOOR - kh : ky, s);
    g.restore();
    blit(g, kf, kx, ky, s);
    headX = kx + Math.floor(kw / 2);
    headY = ky;
  }
  // ---- kahraman: koliyle yürür, kabine girer, döner
  const walk = env.hero.walk,
    idle = env.hero.idle;
  let hx: number, him: Drawable | undefined, flip: boolean;
  if (t < 0.7) {
    hx = 60 + Math.round((t / 0.7) * 38);
    him = walk[Math.floor(t * 10) % Math.max(1, walk.length)];
    flip = false;
  } else {
    hx = 98;
    him = idle[Math.floor(t * 5) % Math.max(1, idle.length)];
    flip = t >= 0.78;
  }
  const hy = FLOOR - 34;
  if (t < 0.7) {
    // dışarıda: yansıma + tam boy
    g.save();
    g.globalAlpha = 0.18;
    g.translate(0, FLOOR * 2);
    g.scale(1, -1);
    heroWithBox(g, him, hx, hy, flip);
    g.restore();
    heroWithBox(g, him, hx, hy, flip);
  } else {
    g.save();
    g.beginPath();
    g.rect(DX, DY, DW, DH);
    g.clip();
    heroWithBox(g, him, hx, hy - 1, flip);
    g.restore();
  }
  // ---- kapılar: iki kanat ortaya kayar (fırçalanmış çelik, ön kenarında dudak)
  if (closeK > 0) {
    const half = DW / 2,
      dw = Math.round(half * closeK);
    for (const side of [0, 1]) {
      const x0 = side ? DX + DW - dw : DX;
      px(g, x0, DY, dw, DH, '#b4c0ce');
      for (let x = x0 + 1; x < x0 + dw; x += 3) px(g, x, DY, 1, DH, '#c9d1de');
      px(g, x0, DY, dw, 1, '#eceef2');
      // kabin ışığının kanattaki sıcak yansıması
      for (let y = DY + 2; y < DY + DH; y += 2)
        if (bayer(x0, y) < 0.5) px(g, x0 + (side ? 1 : dw - 2), y, 1, 1, '#e8d8a8');
      // ön kenar dudağı
      const ex = side ? x0 : x0 + dw - 1;
      px(g, ex, DY, 1, DH, side ? '#eceef2' : '#5c6270');
    }
    if (dw >= half) px(g, DX + half, DY, 1, DH, OL);
  }
  // kapı altı eşik
  px(g, DX - 2, FLOOR - 1, DW + 4, 1, '#c9d1de');
  // ---- gösterge: KART GEÇERSİZ (yanıp söner), sonra 24 ▼ → 23 ▼
  const IX = 86,
    IY = 40,
    IW = 64,
    IH = 12;
  px(g, IX - 1, IY - 1, IW + 2, IH + 2, OL);
  px(g, IX, IY, IW, IH, '#5c6270');
  px(g, IX, IY, IW, 1, '#c9d1de');
  px(g, IX + 1, IY + 1, IW - 2, IH - 2, '#0b0910');
  if (invalid) {
    const on = blink || t < 0.9,
      msg = 'KART GEÇERSİZ',
      mw = textW(msg);
    if (on) {
      ptext(g, msg, IX + Math.floor((IW - mw) / 2), IY + 4, '#ff5d73');
      // duvara düşen kırmızı parıltı
      for (let x = IX; x < IX + IW; x++) if (bayer(x, IY - 2) < 0.5) px(g, x, IY - 3, 1, 1, '#94405c');
    } else ptext(g, msg, IX + Math.floor((IW - mw) / 2), IY + 4, '#5a1622');
  } else {
    const fl = t < 2.1 ? '24' : '23',
      cx = IX + Math.floor(IW / 2) - 12;
    ptext(g, fl, cx, IY + 1, '#ff5d73', 2);
    // ▼ ok: aşağı kayar (döngü)
    const ay = IY + 2 + (Math.floor(t * 8) % 3);
    for (let k = 0; k < 4; k++) px(g, cx + 20 + k, ay + k, 7 - k * 2, 1, '#ff5d73');
  }
  // ---- çağırma paneli: kart okuyucu
  const CX = FX + FW + 3;
  px(g, CX - 1, 70, 7, 14, OL);
  px(g, CX, 71, 5, 12, '#b4c0ce');
  px(g, CX, 71, 5, 1, '#eceef2');
  px(g, CX + 1, 73, 3, 3, '#1d1a22');
  px(g, CX + 2, 74, 1, 1, invalid ? (blink || t < 0.9 ? '#ff5d73' : '#5a1622') : '#3fa66b');
  px(g, CX + 1, 78, 3, 3, '#5c6270');
  px(g, CX + 2, 79, 1, 1, t > 1.7 ? '#ffd84d' : '#eceef2');
  // kasanın zemindeki yansıması (taramalı)
  for (let y = FLOOR; y < FLOOR + 18; y++)
    for (let x = FX; x < FX + FW; x++)
      if (bayer(x, y) < 0.22 - (y - FLOOR) * 0.012) px(g, x, y, 1, 1, closeK >= 1 ? '#5c6270' : '#8a6a48');
  // ---- balon: kovanın sözü
  if (t >= 0.12) drawBalloon(g, env.line, headX, headY, t);
  // ---- açılış: siyahtan taramalı açılma
  if (t < 0.16) dither(g, 0, 0, ELEV_W, SCENE_H, '#0b0910', 1 - t / 0.16);
  // ---- fesih gerekçesi şeridi
  drawStrip(g, env.reason);
}

function drawBalloon(g: G, text: string, hx: number, hy: number, t: number) {
  const lines = wrapText(text, 84).slice(0, 4),
    w = Math.max(...lines.map(textW)) + 8,
    h = lines.length * LINE_H + 5,
    x = 3,
    pop = t < 0.18 ? 1 : 0,
    y = Math.max(3, Math.min(hy - h - 10, 40 - h)) - pop;
  px(g, x - 1, y - 1, w + 2, h + 2, OL);
  px(g, x, y, w, h, '#f5f1ff');
  px(g, x, y + h - 1, w, 1, '#c9d1de');
  // kuyruk: kovanın başına doğru
  const tx = Math.max(x + 6, Math.min(x + w - 8, hx - 3)),
    ty = y + h;
  for (let k = 0; k < 4; k++) {
    px(g, tx + k - 1, ty + k, 1, 1, OL);
    px(g, tx + k, ty + k, Math.max(1, 3 - k), 1, '#f5f1ff');
    px(g, tx + k + Math.max(1, 3 - k), ty + k, 1, 1, OL);
  }
  lines.forEach((l, i) => ptext(g, l, x + 4, y + 4 + i * LINE_H, NAVY));
}

function drawStrip(g: G, reason: string) {
  const y0 = SCENE_H,
    h = ELEV_H - SCENE_H;
  px(g, 0, y0, ELEV_W, h, '#f4f0e6');
  px(g, 0, y0, ELEV_W, 1, OL);
  px(g, 0, y0 + 1, ELEV_W, 1, '#ff5d73');
  px(g, 0, y0 + h - 1, ELEV_W, 1, '#ff5d73');
  const label = 'FESİH GEREKÇESİ:',
    body = wrapText(reason, ELEV_W - 12),
    lines = body.length <= 2 ? [label, ...body] : [label + ' ' + body[0], ...body.slice(1)].slice(0, 3);
  // tek satırlık etiket + metin sığarsa birleştir; değilse etiket ayrı satır
  const top = y0 + 4 + Math.floor((h - 5 - lines.length * LINE_H) / 2);
  lines.forEach((l, i) => {
    const w = textW(l),
      x = Math.floor((ELEV_W - w) / 2);
    if (i === 0 && l.startsWith(label)) {
      const after = ptext(g, label, x, top, '#94405c');
      if (l.length > label.length) ptext(g, l.slice(label.length + 1), after + 2, top, NAVY);
    } else ptext(g, l, x, top + i * LINE_H, NAVY);
  });
}
