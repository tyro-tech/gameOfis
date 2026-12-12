/**
 * Pınar'ın kedisi (T26, Cenk 2026-12-12; tombul tekir, "daha tatlı ... hafif kilolu"; "yatakta üstünde kedisi olsun ... onla uyusun ve alarmla uyansın").
 * Adsız (ad gerekirse Cenk'e sorulur). Kanon: docs/narrative/story-bible.md → "Pınar'ın kedisi".
 *
 * D2 tekniği: kareler yalnız iç dolgu harfleriyle yazılır, lacivert dış kontur (#1b1e34) koddan eklenir;
 * 3 ton (L açık / M orta / D koyu), ışık sol üstten. Kareler sağa bakar (saate), `sit` sola (Pınar'a) bakar.
 * Harfler: L M D gövde tonları, S tekir çizgisi (sırt halkaları, alında M), W krem göğüs/ağız/pati, w pati gölgesi,
 * C pençe ve göz ışığı, B yanak allığı, H bıyık (konturu yok), P pembe (burun, kulak içi), E göz, K göz bebeği, O iç çizgi (kapalı göz, ağız).
 */
export type CatCoat = 'tekir' | 'gri' | 'siyah';
export type CatPose = keyof typeof CAT_POSES;

export const CAT_POSES = {
  /** kıvrılmış uyuyor (somun, ~20 px): kuyruk önden dolanır, gözler yay (‿ ‿), bıyık dışarıda */
  curl: [
    '....LLSLLL...........',
    '..LSLLSLLLLL.....M...',
    '.LLSLLSLLLLPM...PM...',
    '.LLSLLSLOLLSLSSLSMD..',
    'LLLSLLSMOLLLLLLLLMD..',
    'LLLSLMSMOLOLOLLOLOD..',
    'LLLSMMSMOMLOLWWLOMD.H',
    'DDDDDDDDOMMWWPPWWSD..',
    '..MMSSMMSSMWWWWWWM...',
  ],
  /** aynı, nefes alırken: sırt 1 px yukarı (kafa ve kuyruk yerinde) */
  curlIn: [
    '....LLSLLL...........',
    '...SLLSLLLL..........',
    '..LSLLSLLLLM.........',
    '.LLSLLSLLLLMM....M...',
    'LLLSLLSLMMLPMM..PM...',
    'LLLSLLSMOLLSLSSLSMD..',
    'LLLSLMSMOLLLLLLLLMD..',
    'LLLSMMSMOLOLOLLOLOD..',
    'LLMSMMSMOMLOLWWLOMD.H',
    'DDDDDDDDOMMWWPPWWSD..',
    '..MMSSMMSSMWWWWWWM...',
  ],
  /** alarm: sağ kulak seğirir (yatık) */
  twitch: [
    '....LLSLLL...........',
    '..LSLLSLLLLL.........',
    '.LLSLLSLLLLPM..MM....',
    '.LLSLLSLOLLSLSSLSMD..',
    'LLLSLLSMOLLLLLLLLMD..',
    'LLLSLMSMOLOLOLLOLOD..',
    'LLLSMMSMOMLOLWWLOMD.H',
    'DDDDDDDDOMMWWPPWWSD..',
    '..MMSSMMSSMWWWWWWM...',
  ],
  /** kafa kalkar: iri parlak gözler (ışık noktası), yanakta allık, krem göğüs */
  alert: [
    '..........L......M...',
    '..........LP....PM...',
    '.........LLSLSSLSMD..',
    '.........LLLLLLLLMD..',
    '....LLSLOLLCKLLCKMD..',
    '..LSLLSLOLLKKWWKKMD.H',
    '.LLSLLSLOMBWWPPWWBD..',
    '.LLSLLSLLMDWWWWWWD...',
    'LLLSLLSMMMMWWWWD.....',
    'LLLSLMSMMMMWWWWD.....',
    'LLLSMMSMMMMMMM.......',
    'DDDDDDDDDDDDDD.......',
    '..MMSSMMSSMWW.WW.....',
  ],
  /** gerinir: tombul gövde uzar, arka yukarıda, ön patiler ileride, pençeler açık */
  stretch: [
    'SM...........................',
    '.SLSLLLL.....................',
    '.MLSLLLMM....................',
    'LLLSLMMMMM...................',
    'LLLSMMLLLSL......L......M....',
    'LMMSMLLLLSLLSL...LP....PM....',
    'MMMSLLLLLSLLSLLOLLSLSSLSMD...',
    '.MMMMMMMMSMMSMMOLLLLLLLLMD...',
    '..MDDMMMDSMMSMMOLOLOLLOLOD...',
    '..MD..MMDMMMSMMOMLOLWWLOMD.H.',
    '..MD...MDWWWDDDOMMWWPPWWMD...',
    '..MD...MD..WWWDMMDWWWWWWDWC.C',
    '..WW..WW.......DDDDDDDDDWW.C.',
  ],
  /** atlayış: havada uzanmış, göbek sarkık */
  jump: [
    '................L......M...',
    '......SLLSLL....LP....PM...',
    'S..LLLSLLSLLLMOLLSLSSLSMD..',
    'MSLLLLSLLSMMMMOLLLLLLLLMD..',
    '.LLLLLSMMSMMMMOLLCKLLCKMD..',
    '.LMMMMSMMSMMMMOLLKKWWKKMD.H',
    '.MMMMMSMMSMMDDOMBWWPPWWBD..',
    'MM.MWWWWWWWWWWO.DWWWWWWD...',
    'DMM...WWWWWW......MW.......',
    '.WW..............CW........',
  ],
  /** yere "pof" diye iner: basık oturuş (kısa an, toz koddan) */
  plop: [
    '...M......L......',
    '...MP....PL......',
    '..DMSLSSLSLL.....',
    '..DMLLLLLLLL.....',
    '..DMKCLLKCLL.....',
    'H.DMKKWWKKLL.....',
    '..DBWWPPWWBMS....',
    '..LDWWWWWWDMSM...',
    '..LLWWWMMSMMSM...',
    '..LMMMMMMSMMSD...',
    '..MMMMMMMSDDDD...',
    '...MWWWWWWWWD....',
    '...WWWWWWWW.MSSMS',
  ],
  /** yerde oturur, Pınar'a bakar */
  sit: [
    '...M......L......',
    '...MP....PL......',
    '..DMSLSSLSLL.....',
    '..DMLLLLLLLL.....',
    '..DMKCLLKCLL.....',
    'H.DMKKWWKKLL.....',
    '..DBWWPPWWBM.....',
    '...DWWWWWWDMS....',
    '...LWWWLMSMMS....',
    '...LLLMMMSMMS....',
    '...LMMMMMSMMD....',
    '...MMMMMMSMDD....',
    '...MMMMMMDDDD....',
    '....MWWWWWWD.....',
    '...WW.WWWW..MSSMS',
  ],
  /** oturur, kuyruk ucu kalkık (kuyruk sallama) */
  sitTail: [
    '...M......L.....',
    '...MP....PL.....',
    '..DMSLSSLSLL....',
    '..DMLLLLLLLL....',
    '..DMKCLLKCLL....',
    'H.DMKKWWKKLL....',
    '..DBWWPPWWBM....',
    '...DWWWWWWDMS...',
    '...LWWWLMSMMS...',
    '...LLLMMMSMMS...',
    '...LMMMMMSMMD...',
    '...MMMMMMSMDD..S',
    '...MMMMMMDDDD..M',
    '....MWWWWWWD...S',
    '...WW.WWWW..MSS.',
  ],
} as const;

/** Tüyler. Hepsi Pınar'ın paletine yakın (pembe burun/kulak, lacivert kontur). */
export const CAT_COATS: Record<CatCoat, Record<string, string>> = {
  // sıcak kahve-gri tekir, krem göğüs; Pınar'ın kahverengi botu ve çantasıyla aynı aile
  tekir: {
    L: '#cbad84',
    M: '#a28463',
    D: '#705843',
    S: '#8b6d50',
    W: '#f2e9d8',
    w: '#d4c5aa',
    C: '#ffffff',
    H: '#ddd0b7',
    P: '#f28ca4',
    B: '#eba39b',
    E: '#bcd65c',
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
    w: '#c4c9d8',
    C: '#fbfbff',
    H: '#e6eaf3',
    B: '#e9a9b8',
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
    w: '#c9c6da',
    C: '#fbfbff',
    H: '#d8d6e6',
    B: '#d98ea4',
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
      const ch = r?.[x - 1];
      return x >= 1 && ch !== undefined && ch !== '.' && ch !== 'H';
    };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = x >= 1 ? rows[y - 1]?.[x - 1] : undefined;
      if (ch !== undefined && ch !== '.') g.fillStyle = pal[ch];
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
  land: 2.0, // yere "pof" diye iner (toz)
  settle: 2.18, // oturur, kuyruk sallar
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
