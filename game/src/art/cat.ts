/**
 * Pınar'ın kedisi (T26, Cenk 2026-12-12: "yatakta üstünde kedisi olsun ... onla uyusun ve alarmla uyansın").
 * Adsız (ad gerekirse Cenk'e sorulur). Kanon: docs/narrative/story-bible.md → "Pınar'ın kedisi".
 *
 * D2 tekniği: kareler yalnız iç dolgu harfleriyle yazılır, lacivert dış kontur (#1b1e34) koddan eklenir;
 * 3 ton (L açık / M orta / D koyu), ışık sol üstten. Kareler sağa bakar (saate), `sit` sola (Pınar'a) bakar.
 * Harfler: L M D gövde tonları, S tekir çizgisi, W göğüs/ağız/pati, T kuyruk, P pembe (burun, kulak içi),
 * E göz, K göz bebeği, O iç çizgi (kapalı göz).
 */
export type CatCoat = 'tekir' | 'gri' | 'siyah';
export type CatPose = keyof typeof CAT_POSES;

export const CAT_POSES = {
  /** kıvrılmış uyuyor: kuyruk önden dolanıp burnunun dibinde biter */
  curl: [
    '......LLLLL...........',
    '...LLLLLSLLLL...L....M',
    '..LLLSLLLLSLLLL.LP..PM',
    '.LLLSLLLLSLLLLLLLLLLMD',
    'LLLSLMMMSMMMMLLLOOLOOD',
    'LMMSMMMMSMMMMMDLLWPWMD',
    'MMMSMMMMMSMMMMDLWWWWWT',
    'MMMMSMMMMMSMMMMDWWWWTT',
    'DDDDDDDDDDDDDDDDDTTTTT',
    '.TTTSTTTSTTTSTTTTTT...',
  ],
  /** aynı, nefes alırken: sırt 1 px yukarı (kafa ve kuyruk yerinde) */
  curlIn: [
    '......LLLLL...........',
    '...LLLLLSLLLL.........',
    '..LLLSLLLLSLLLL.L....M',
    '.LLLSLLLLSLLLLL.LP..PM',
    'LLLSLMMMSMMMMLLLLLLLMD',
    'LLLSLMMMSMMMMLLLOOLOOD',
    'LMMSMMMMSMMMMMDLLWPWMD',
    'MMMSMMMMMSMMMMDLWWWWWT',
    'MMMMSMMMMMSMMMMDWWWWTT',
    'DDDDDDDDDDDDDDDDDTTTTT',
    '.TTTSTTTSTTTSTTTTTT...',
  ],
  /** alarm: sağ kulak seğirir (yatık) */
  twitch: [
    '......LLLLL...........',
    '...LLLLLSLLLL...L.....',
    '..LLLSLLLLSLLLL.LP..MM',
    '.LLLSLLLLSLLLLLLLLLLMD',
    'LLLSLMMMSMMMMLLLOOLOOD',
    'LMMSMMMMSMMMMMDLLWPWMD',
    'MMMSMMMMMSMMMMDLWWWWWT',
    'MMMMSMMMMMSMMMMDWWWWTT',
    'DDDDDDDDDDDDDDDDDTTTTT',
    '.TTTSTTTSTTTSTTTTTT...',
  ],
  /** kafa kalkar, gözler açık saate bakar */
  alert: [
    '................L....M',
    '................LP..PM',
    '......LLLLL.....LLLLMD',
    '...LLLLLSLLLL..LLEKLEK',
    '..LLLSLLLLSLLLLLLWPWMD',
    '.LLLSLLLLSLLLLLMWWWWMD',
    'LLLSLMMMSMMMMLMWWWWWD.',
    'LMMSMMMMSMMMMMMWWWWMD.',
    'MMMSMMMMMSMMMMMWWWWWD.',
    'MMMMSMMMMMSMMMDWWWWWD.',
    'DDDDDDDDDDDDDDDDDTTTT.',
    '.TTTSTTTSTTTSTTTTT....',
  ],
  /** gerinir: arka yukarıda, ön patiler ileride, gözler kapalı */
  stretch: [
    '.T........................',
    '..T.......................',
    '..LLL.....................',
    '.LLLLLL...................',
    '.LLSLLLLLLLLL.............',
    '.MMMSMMLLLLLLLL......L...M',
    '.DMMMSMMMMMMMMLLL....LP.PM',
    '..DMMMMSMMMMMMMMLLLLLLLLMD',
    '..DD.DDDDDDDDMMMMMLOOLOOMD',
    '..DD..DD......DDDWWLWPWMD.',
    '..DD..DD.......WWWWWWWWWW.',
  ],
  /** atlayış: havada uzanmış */
  jump: [
    '.................L...M',
    '................LP.PM.',
    'T...LLLLLLLLL...LLLLMD',
    'TT.LLLSLLLLSLLLLLEKLEK',
    '.TLMMMSMMMMMSMMMMLWPWD',
    '..DMMDDDDDDDDDMMWWWWD.',
    '.DD...........DDWW....',
    'DD.............WW.....',
  ],
  /** yerde oturur, Pınar'a bakar */
  sit: [
    '..M......L.',
    '..MP....PL.',
    '..MLLLLLLL.',
    '..MKELKELM.',
    '..DLWPWLLM.',
    '...WWWWLLM.',
    '...WWWWLLLM',
    '...WWWWLMMD',
    '...WWWWMMMD',
    '...WWMMMSMD',
    '...WW..MMSD',
    '..WWWWWMMDD',
    'TTTTTTTTTD.',
  ],
  /** oturur, kuyruk ucu kalkık (kuyruk sallama) */
  sitTail: [
    '..M......L.',
    '..MP....PL.',
    '..MLLLLLLL.',
    '..MKELKELM.',
    '..DLWPWLLM.',
    '...WWWWLLM.',
    '...WWWWLLLM',
    '...WWWWLMMD',
    '...WWWWMMMD',
    'T..WWMMMSMD',
    'T..WW..MMSD',
    '.TWWWWWMMDD',
    '.TTTTTTTTD.',
  ],
} as const;

/** Tüyler. Hepsi Pınar'ın paletine yakın (pembe burun/kulak, lacivert kontur). */
export const CAT_COATS: Record<CatCoat, Record<string, string>> = {
  // sıcak kahve-gri tekir, krem göğüs; Pınar'ın kahverengi botu ve çantasıyla aynı aile
  tekir: {
    L: '#b59a76',
    M: '#8a7258',
    D: '#5c4a3a',
    S: '#4a3b2e',
    W: '#ece2ce',
    T: '#7a6450',
    P: '#f08aa0',
    E: '#c8da62',
  },
  // mavi-gri, açık göğüs; gömleğin açık mavisiyle uyumlu
  gri: {
    L: '#b8bfd2',
    M: '#8b92a9',
    D: '#60667d',
    S: '#8b92a9',
    W: '#e6eaf3',
    T: '#767d95',
    P: '#f4a0b4',
    E: '#efc85a',
  },
  // siyah-beyaz; kapalı göz siyah tüyde görünsün diye iç çizgi açık
  siyah: {
    L: '#5a5b75',
    M: '#3a3b52',
    D: '#2a2a3d',
    S: '#3a3b52',
    W: '#f2f0f8',
    T: '#34354b',
    P: '#f08aa0',
    E: '#b8e070',
    O: '#8a8ba8',
  },
};
export const CAT_DEFAULT: CatCoat = 'tekir';
const OUT = '#1b1e34';

const cache = new Map<string, HTMLCanvasElement>();
/** Pozun konturlu kanvası (iç dolgu + 1 px dış kontur), tüy başına önbellekli. */
export function catSprite(pose: CatPose, coat: CatCoat = CAT_DEFAULT): HTMLCanvasElement {
  const key = `${coat}:${pose}`,
    hit = cache.get(key);
  if (hit) return hit;
  const rows = CAT_POSES[pose],
    w = Math.max(...rows.map((r) => r.length)) + 2,
    h = rows.length + 2,
    pal = { O: OUT, K: OUT, ...CAT_COATS[coat] } as Record<string, string>,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!,
    on = (x: number, y: number) => {
      const r = rows[y - 1];
      return !!r && x >= 1 && r[x - 1] !== undefined && r[x - 1] !== '.';
    };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (on(x, y)) g.fillStyle = pal[rows[y - 1][x - 1]];
      else if (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1)) g.fillStyle = OUT;
      else continue;
      g.fillRect(x, y, 1, 1);
    }
  cache.set(key, cv);
  return cv;
}

/** Zaman çizelgesi (sn): alarm `ring` anında başlar, kedi tepki verir, sonra Pınar uyanır. */
export const CAT_T = {
  twitch: 0, // kulak seğirir
  alert: 0.55, // kafa kalkar
  stretch: 1.1, // gerinir
  jump: 1.65, // atlar
  land: 2.0, // yerde oturur
  eyes: 2.2, // Pınar gözlerini açar
  up: 2.75, // Pınar doğrulur
  quiet: 2.95, // alarm susar
} as const;

/** Uyurken kedinin küçük "z"si (4×4, iç ışık rengi). */
export function catZ(g: CanvasRenderingContext2D, x: number, y: number, c: string) {
  g.fillStyle = c;
  g.fillRect(x, y, 4, 1);
  g.fillRect(x + 2, y + 1, 1, 1);
  g.fillRect(x + 1, y + 2, 1, 1);
  g.fillRect(x, y + 3, 4, 1);
}
