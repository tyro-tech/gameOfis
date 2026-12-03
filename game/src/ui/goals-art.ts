import type Phaser from 'phaser';

/**
 * R16 Yıllık Hedefler görselleri (Artist): 6 kategori simgesi (12×12, 1 px `#15171c` dış çizgi, ışık sol üst) ve
 * 5 mühür damgası (15×15, kırmızı mürekkep, dış çizgisiz: kâğıda basılmış damga). Saf piksel ızgarası + doku kurucu;
 * kullanım `goals-ui.ts` (kategori kutusu, biten mühür satırı) ve Sicil Karne başlığı. Doku adları `gi_<cat>`,
 * `gs_<seal>`; her zaman tam sayı ölçek (`setScale(2)` vb.).
 */
export const OUTLINE = '#15171c';
export const ICON_N = 12;
export const SEAL_N = 15;
/** damga mürekkebi: Sicil "GİZLİ" damgasıyla aynı kırmızı; koyu ton mürekkebin yoğun bastığı yer */
export const INK_RED = '#d63a52',
  INK_DARK = '#94405c';

type Grid = (string | null)[][];

/** simge rampası: ışık sol üstten (üst/sol kenar açık, alt/sağ kenar gölge) */
const HI = '#ffffff',
  MID = '#eceef2',
  SH = '#b4c0ce';
/** düz (gölgesiz) ayrıntı renkleri */
const FLAT: Record<string, string> = {
  a: '#5c6270', // çizgi, kilit, dikiş
  n: '#2c3e66', // lacivert kravat
  r: '#ff5d73', // kırmızı (imza, damga lastiği)
  b: '#5b8cff', // seçili dal (B)
  y: '#e3bf55', // pirinç kilit
  s: SH, // zorunlu gölge (kıvrık köşe)
};

/** 10×10 dolgu haritası ('#' gölgeli dolgu, harf düz ayrıntı); dış çizgi kurulurken eklenir → 12×12 */
const MASK: Record<string, string[]> = {
  // kravatlı büst
  persona: [
    '...####...',
    '..######..',
    '..######..',
    '..######..',
    '...####...',
    '..........',
    '.###nn###.',
    '####nn####',
    '####nn####',
    '##########',
  ],
  // iki yönlü takas: üstte sağa, altta sola ok
  trade: [
    '.....#....',
    '.....###..',
    '##########',
    '.....###..',
    '.....#....',
    '....#.....',
    '..###.....',
    '##########',
    '..###.....',
    '....#.....',
  ],
  // Tadil: tek gövde iki dala ayrılır (A sol, B sağ seçili)
  mod: [
    '###....bbb',
    '###....bbb',
    '###....bbb',
    '.##....##.',
    '..##..##..',
    '...####...',
    '....##....',
    '...####...',
    '...####...',
    '...####...',
  ],
  // Özlük: evrak çantası
  upg: [
    '..........',
    '...####...',
    '...#..#...',
    '##########',
    '##########',
    'aaaayyaaaa',
    '####yy####',
    '##########',
    '##########',
    '..........',
  ],
  // sözleşme: köşesi kıvrık belge, satırlar, kırmızı imza
  contract: [
    '.######...',
    '.######s..',
    '.######ss.',
    '.#aaaa###.',
    '.########.',
    '.#aaaaaa#.',
    '.########.',
    '.#aaaaa##.',
    '.####rr##.',
    '.########.',
  ],
  // mühür aleti: tutamak, boyun, gövde, kırmızı lastik
  seal: [
    '...####...',
    '...####...',
    '...####...',
    '....##....',
    '....##....',
    '.########.',
    '.########.',
    '##########',
    'rrrrrrrrrr',
    '..........',
  ],
};
export const GOAL_ICON_IDS = Object.keys(MASK);

/** 12×12 kategori simgesi (renk ızgarası, boş = null) */
export function goalIconPx(cat: string): Grid {
  const m = MASK[cat] ?? MASK.seal,
    N = ICON_N,
    at = (x: number, y: number) => (y >= 1 && y <= 10 && x >= 1 && x <= 10 ? m[y - 1][x - 1] : '.'),
    solid = (x: number, y: number) => at(x, y) !== '.',
    fill = (x: number, y: number) => at(x, y) === '#';
  const g: Grid = [];
  for (let y = 0; y < N; y++) {
    const row: (string | null)[] = [];
    for (let x = 0; x < N; x++) {
      const ch = at(x, y);
      if (ch === '.') {
        row.push(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1) ? OUTLINE : null);
      } else if (ch !== '#') row.push(FLAT[ch] ?? OUTLINE);
      else {
        // kenar sayımı: üst/sol açık → ışık, alt/sağ açık → gölge; eşitse ana ton (ince çizgiler düz kalır)
        const lit = +!fill(x, y - 1) + +!fill(x - 1, y),
          dark = +!fill(x, y + 1) + +!fill(x + 1, y);
        row.push(lit > dark ? HI : dark > lit ? SH : MID);
      }
    }
    g.push(row);
  }
  return g;
}

/** 9×9 damga ortası (mürekkep) */
const SEAL_SYM: Record<string, string[]> = {
  // Herkesle Görüştü: dolu toplantı takvimi (her gün bir görüşme)
  boss: [
    '.#.....#.',
    '#########',
    '#.......#',
    '#.#.#.#.#',
    '#.......#',
    '#.#.#.#.#',
    '#.......#',
    '#.#.#.#.#',
    '#########',
  ],
  // Fazla İstikrarlı: beşli çetele
  seri: [
    '........#',
    '.#.#.#.#.',
    '.#.#.###.',
    '.#.#.#.#.',
    '.#.###.#.',
    '.#.#.#.#.',
    '.###.#.#.',
    '.#.#.#.#.',
    '##.#.#.#.',
  ],
  // Aşırı Nitelikli: kep
  evo: [
    '.........',
    '....#....',
    '..#####..',
    '#########',
    '..#####.#',
    '..#...#.#',
    '..#####.#',
    '........#',
    '.......##',
  ],
  // Opsiyonel Değil: ünlem
  final: [
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '....#....',
    '.........',
    '...###...',
    '...###...',
    '.........',
  ],
  // 7/24 Ulaşılabilir: hilal + yıldız
  ot: [
    '..####...',
    '.##....#.',
    '##....###',
    '##.....#.',
    '##.......',
    '##.......',
    '.##......',
    '..####...',
    '.........',
  ],
};
export const SEAL_IDS = Object.keys(SEAL_SYM);

/** küçük deterministik karışım (mürekkep boşlukları her çizimde aynı) */
const hash = (x: number, y: number, k: number) => {
  let h = (x * 374761393 + y * 668265263 + k * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** 15×15 mühür damgası: halka (mürekkep boşluklu), ortada sembol; resmî kırmızı mürekkep */
export function sealPx(id: string): Grid {
  const sym = SEAL_SYM[id] ?? SEAL_SYM.final,
    N = SEAL_N,
    k = SEAL_IDS.indexOf(id) + 1,
    c = (N - 1) / 2;
  const g: Grid = [];
  for (let y = 0; y < N; y++) {
    const row: (string | null)[] = [];
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - c, y - c);
      let px: string | null = null;
      if (d >= 6.0 && d <= 7.3) {
        // halka: alt sağ daha yoğun basar (damga elle bastırılmış), arada mürekkep boşluğu
        const r = hash(x, y, k);
        px = r < 0.07 ? null : r < 0.07 + (x + y > N ? 0.3 : 0.06) ? INK_DARK : INK_RED;
      } else {
        const sx = x - 3,
          sy = y - 3;
        if (sx >= 0 && sy >= 0 && sx < 9 && sy < 9 && sym[sy][sx] === '#')
          px = hash(x, y, k + 9) < 0.06 ? INK_DARK : INK_RED;
      }
      row.push(px);
    }
    g.push(row);
  }
  return g;
}

function canvasOf(g: Grid) {
  const cv = document.createElement('canvas');
  cv.width = g[0].length;
  cv.height = g.length;
  const ctx = cv.getContext('2d')!;
  g.forEach((row, y) =>
    row.forEach((c, x) => {
      if (!c) return;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return cv;
}
function tex(scene: Phaser.Scene, key: string, make: () => Grid) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvasOf(make()));
  return key;
}
/** kategori simgesi dokusu (`gi_<cat>`, 12×12) */
export const goalIconKey = (scene: Phaser.Scene, cat: string) =>
  tex(scene, `gi_${cat}`, () => goalIconPx(cat));
/** mühür damgası dokusu (`gs_<id>`, 15×15) */
export const sealKey = (scene: Phaser.Scene, id: string) => tex(scene, `gs_${id}`, () => sealPx(id));
