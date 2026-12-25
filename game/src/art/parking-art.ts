/**
 * Otopark (kat −3) çizimleri: Survivor'ın ilk yeni mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir, dış dosya yok.
 *
 * - Eşya kareleri (`pk_*`): araç (3 gövde), sütun, kulübe, süsler. Kural `office-art.ts` ile aynı: 1 px `#15171c`,
 *   ışık sol üst, alt orta çapa. Araçlar özgün: marka, amblem, tanınır model yok; plaka boş.
 * - Zemin: varyant başına tek 320×320 blok resmi (`parkingFloor`), oda + araç yolu birlikte. Bütün bloklar aynı
 *   periyodik tabanı (beton lekesi, derz, asfalt, şerit) paylaşır → blok kenarında dikiş yok; üstüne varyantın
 *   `pads` işaretleri (park çizgisi, ok, kod, ışık, far, rampa) boyanır. Renk `palette.json parking` rampaları.
 *
 * Dokuya `office.ts addMapArt` ile girer (yalnız otopark haritasında): diğer katların `office` tuvali değişmez.
 */
import {
  C,
  OUTLINE,
  arms,
  grid,
  outline,
  put,
  rect,
  registerOfficeArt,
  round,
  slab,
  wallPiece,
  type Grid,
} from './office-art';
import PALETTE from './palette.json';

const T = PALETTE.parking;
const tone = (r: string[], i: number) => '#' + r[i];

// ── Araçlar ─────────────────────────────────────────────────────────────────

interface Paint {
  base: string;
  hi: string;
  lo: string;
  /** en koyu yüz (tampon altı, kapı derzi) */
  dk: string;
}
/** araç boyaları: hepsi doygunluğu düşük, düşman ve XP renklerinden uzak */
const PAINT: Record<string, Paint> = {
  a: { base: C.steelLo, hi: C.steelHi, lo: tone(T.white, 5), dk: C.gray }, // gümüş
  b: { base: C.navy, hi: C.skyLo, lo: C.ink, dk: C.night }, // lacivert
  c: { base: '#d6c8a6', hi: C.paper, lo: C.woodMd, dk: C.woodDk }, // bej
  d: { base: C.maroon, hi: tone(T.white, 2), lo: C.umber, dk: C.night }, // bordo
};
const GLASS = C.deep;

/** Dolu satır listesiyle gövde: her satır [y, x0, x1]. */
function body(g: Grid, rows: [y: number, x0: number, x1: number][], c: string) {
  for (const [y, a, b] of rows) rect(g, a, y, b - a + 1, 1, c);
}
const span = (y0: number, y1: number, a: number, b: number): [number, number, number][] =>
  Array.from({ length: y1 - y0 + 1 }, (_, i) => [y0 + i, a, b]);

/** Tekerlekler gövdenin iki yanından 1 px taşar (kuşbakışı okunurluk). */
function wheels(g: Grid, ...ys: number[]) {
  for (const y of ys) for (const x of [1, 30]) rect(g, x, y, 1, 8, C.night);
}
/** Kabin: gövdeden dar; yan camlar iki yanda, ortada tavan plakası (y0..y1). */
function cabin(g: Grid, p: Paint, y0: number, y1: number) {
  for (const x of [4, 26]) {
    rect(g, x, y0, 2, y1 - y0 + 1, GLASS);
    rect(g, x, (y0 + y1) >> 1, 2, 2, p.base); // orta direk
  }
  rect(g, 6, y0, 20, y1 - y0 + 1, p.base);
  rect(g, 6, y0, 20, 1, p.hi);
  rect(g, 6, y0, 1, y1 - y0 + 1, p.hi);
  rect(g, 25, y0 + 1, 1, y1 - y0, p.lo);
  rect(g, 7, y1, 19, 1, p.lo);
}
/** Yamuk cam: y0'dan aşağı iki satırda bir 1 px genişler; sol üstte yansıma. */
function screen(g: Grid, y0: number, h: number, inset: number, dir = 1) {
  for (let i = 0; i < h; i++) {
    const k = inset - dir * (i >> 1);
    rect(g, k, y0 + i, 32 - 2 * k, 1, GLASS);
  }
  for (let i = 1; i < Math.min(h, 6); i++) rect(g, 12 - i, y0 + i, 2, 1, C.gray);
  put(g, 20, y0 + 1, C.slate);
  put(g, 19, y0 + 2, C.slate);
}

/** Küçük araç, burnu bize dönük (32×50): arka cam, tavan, ön cam, kaput, ön yüz. `lit` → farlar yanık. */
function carFront(p: Paint, lit = false): Grid {
  const g = grid(32, 50);
  wheels(g, 6, 35);
  body(
    g,
    [[1, 9, 22], [2, 6, 25], [3, 4, 27], [4, 3, 28], ...span(5, 44, 2, 29), [45, 3, 28], [46, 4, 27], [47, 6, 25], [48, 9, 22]], // prettier-ignore
    p.base,
  );
  // omuz ışığı sol, gölge sağ
  rect(g, 2, 6, 1, 36, p.hi);
  rect(g, 29, 6, 1, 38, p.lo);
  rect(g, 9, 1, 13, 1, p.hi);
  // arka cam, kabin, ön cam
  screen(g, 6, 4, 8, -1);
  rect(g, 7, 6, 18, 1, p.lo);
  cabin(g, p, 10, 21);
  screen(g, 22, 8, 6);
  rect(g, 3, 30, 26, 1, p.lo);
  // kaput: düz panel, tek kıvrım
  rect(g, 5, 31, 20, 1, p.hi);
  rect(g, 7, 33, 1, 7, p.lo);
  rect(g, 24, 33, 1, 7, p.lo);
  rect(g, 4, 41, 24, 1, p.hi);
  // ön yüz: ince far, ince ızgara, boş plaka
  rect(g, 3, 42, 26, 3, p.lo);
  for (const x of [3, 22]) {
    rect(g, x, 42, 7, 2, lit ? C.white : C.steel);
    rect(g, x, 44, 7, 1, lit ? C.goldHi : p.dk);
  }
  rect(g, 11, 43, 10, 2, C.night);
  rect(g, 4, 45, 24, 1, p.dk);
  rect(g, 5, 46, 22, 1, C.char);
  rect(g, 12, 45, 8, 2, C.steel);
  rect(g, 7, 47, 18, 1, C.night);
  rect(g, 9, 48, 14, 1, C.night);
  return outline(g);
}

/** Uzun araç, arkası bize dönük (32×54): kaput uzakta, ön cam, tavan, arka cam, bagaj, stoplar. */
function carBack(p: Paint): Grid {
  const g = grid(32, 54);
  wheels(g, 7, 38);
  body(
    g,
    [[1, 9, 22], [2, 6, 25], [3, 4, 27], [4, 3, 28], ...span(5, 48, 2, 29), [49, 3, 28], [50, 4, 27], [51, 6, 25], [52, 8, 23]], // prettier-ignore
    p.base,
  );
  rect(g, 2, 6, 1, 40, p.hi);
  rect(g, 29, 6, 1, 42, p.lo);
  rect(g, 9, 1, 13, 1, p.hi);
  // kaput
  rect(g, 8, 4, 1, 7, p.lo);
  rect(g, 23, 4, 1, 7, p.lo);
  rect(g, 6, 12, 20, 1, p.lo);
  // ön cam (uzakta), kabin, arka cam
  screen(g, 13, 5, 4, -1);
  cabin(g, p, 18, 29);
  screen(g, 30, 6, 6);
  // bagaj kapağı
  rect(g, 4, 36, 24, 1, p.lo);
  rect(g, 5, 37, 21, 1, p.hi);
  rect(g, 4, 44, 24, 1, p.hi);
  // arka yüz: stop, boş plaka, tampon
  rect(g, 3, 45, 26, 4, p.lo);
  for (const x of [3, 22]) {
    rect(g, x, 45, 7, 3, C.teaDk);
    rect(g, x, 45, 7, 1, '#94405c');
    put(g, x + 1, 46, C.red);
    put(g, x + 5, 46, C.red);
  }
  rect(g, 12, 46, 8, 2, C.steel);
  rect(g, 4, 49, 24, 1, p.dk);
  rect(g, 5, 50, 22, 1, C.char);
  rect(g, 7, 51, 18, 2, C.night);
  rect(g, 21, 51, 2, 1, C.gray); // egzoz
  return outline(g);
}

/** Panelvan, yandan, burnu sağda (62×42): tavan düzlemi + yan yüz; camsız kasa, yazısız. */
function van(p: Paint): Grid {
  const g = grid(62, 42);
  for (const x of [10, 44]) {
    rect(g, x, 32, 9, 9, C.night);
    round(g, x, 32, 9, 9);
  }
  // tavan
  rect(g, 2, 2, 46, 11, p.base);
  rect(g, 3, 1, 44, 1, p.hi);
  rect(g, 1, 3, 1, 10, p.hi);
  rect(g, 1, 12, 48, 1, p.lo); // tavan kenarı
  // yan yüz
  rect(g, 1, 13, 48, 21, p.base);
  rect(g, 1, 13, 48, 1, p.hi);
  rect(g, 1, 24, 48, 1, p.lo); // çıta
  rect(g, 1, 30, 48, 4, p.lo);
  for (const x of [21, 36]) rect(g, x, 14, 1, 17, p.lo); // kapı derzleri
  rect(g, 33, 22, 2, 1, p.dk);
  // ön cam eğimi + kaput
  for (let k = 0; k < 9; k++) rect(g, 48, 4 + k, 2 + k, 1, GLASS);
  rect(g, 49, 13, 10, 1, GLASS);
  rect(g, 49, 14, 12, 20, p.base);
  rect(g, 56, 14, 4, 1, p.hi);
  rect(g, 49, 30, 12, 4, p.lo);
  put(g, 60, 14, null);
  // sürücü camı
  rect(g, 38, 15, 13, 8, GLASS);
  rect(g, 51, 17, 2, 6, GLASS);
  for (let k = 0; k < 5; k++) put(g, 43 - k, 16 + k, C.gray);
  rect(g, 53, 20, 2, 3, p.dk); // ayna
  // far, stop, tampon
  rect(g, 58, 20, 3, 4, C.steel);
  rect(g, 1, 19, 2, 5, C.teaDk);
  rect(g, 1, 34, 60, 1, C.char);
  // teker davlumbazı + jant
  for (const x of [10, 44]) {
    rect(g, x - 1, 31, 11, 3, C.night);
    rect(g, x + 3, 35, 3, 3, C.gray);
    put(g, x + 4, 36, C.steelLo);
  }
  return outline(g);
}

// ── Sütun, kulübe, süsler ────────────────────────────────────────────────────

/** Beton sütun 20×32: üstte açık kapak, sarı-siyah bant, altta sürtünme izi. */
function column(): Grid {
  const g = grid(20, 32);
  const c = T.white;
  rect(g, 1, 1, 18, 8, tone(c, 6));
  rect(g, 1, 1, 18, 1, C.steel);
  rect(g, 1, 1, 1, 8, C.steel);
  rect(g, 1, 9, 18, 22, tone(c, 2));
  rect(g, 1, 9, 18, 1, tone(c, 0));
  rect(g, 1, 10, 2, 21, tone(c, 5));
  rect(g, 15, 10, 4, 21, tone(c, 0));
  put(g, 6, 12, tone(c, 0));
  put(g, 11, 13, tone(c, 4));
  // bant: 45° sarı-siyah
  for (let y = 15; y < 25; y++)
    for (let x = 1; x < 19; x++) {
      const y1 = (x + y) % 8 < 4;
      put(g, x, y, y1 ? (x < 3 ? C.goldHi : x > 14 ? C.goldDk : C.gold) : x > 14 ? C.night : C.char);
    }
  rect(g, 1, 28, 18, 3, tone(c, 0));
  rect(g, 3, 29, 9, 1, tone(c, 1));
  return outline(g);
}

/** Vale / güvenlik kulübesi 36×44: açık saçak, üç yanı cam, içeride loş ışık; yazı yok. */
function booth(): Grid {
  const g = grid(36, 44);
  // çatı
  slab(g, 1, 1, 34, 11, C.gray, C.steelLo, C.slate);
  rect(g, 1, 11, 34, 2, C.gold);
  for (let x = 1; x < 35; x++) if ((x >> 2) & 1) rect(g, x, 11, 1, 2, C.char);
  // gövde + cam
  rect(g, 3, 13, 30, 30, tone(T.white, 4));
  rect(g, 3, 13, 1, 30, C.steelLo);
  rect(g, 31, 13, 2, 30, tone(T.white, 1));
  rect(g, 5, 14, 26, 14, C.char);
  rect(g, 6, 15, 24, 12, C.navy);
  rect(g, 6, 15, 24, 3, C.gold); // iç lamba
  rect(g, 6, 18, 24, 1, C.goldDk);
  rect(g, 17, 14, 2, 14, C.char);
  for (let k = 0; k < 6; k++) put(g, 14 - k, 19 + k, C.skyLo);
  rect(g, 21, 23, 5, 4, C.night); // ekran arkası
  rect(g, 4, 28, 28, 2, C.steelLo); // tezgâh
  rect(g, 5, 32, 26, 9, tone(T.white, 2));
  rect(g, 5, 32, 26, 1, tone(T.white, 0));
  rect(g, 3, 41, 30, 2, C.char);
  return outline(g);
}

/** Bariyer 52×22: kutu + kalkık olmayan kırmızı-beyaz kol (içinden geçilir). */
function barrier(): Grid {
  const g = grid(52, 22);
  slab(g, 1, 6, 9, 14, C.gold, C.goldHi, C.goldDk);
  rect(g, 3, 9, 4, 3, C.char);
  rect(g, 1, 19, 9, 2, C.char);
  for (let x = 6; x < 51; x++) rect(g, x, 3, 1, 3, (x >> 3) & 1 ? '#94405c' : C.steelHi);
  rect(g, 48, 6, 1, 14, C.gray);
  rect(g, 47, 19, 3, 2, C.char);
  return outline(g);
}

/** Duba 12×15. */
function cone(): Grid {
  const g = grid(12, 15);
  rect(g, 5, 1, 2, 3, C.orange);
  rect(g, 4, 4, 4, 3, C.steelHi);
  rect(g, 3, 7, 6, 4, C.orange);
  rect(g, 3, 7, 1, 4, C.amber);
  rect(g, 8, 8, 1, 3, C.tea);
  rect(g, 1, 11, 10, 3, C.tea);
  rect(g, 1, 11, 10, 1, C.orange);
  return outline(g);
}

/** Alışveriş arabası 24×24: tel sepet, kulp solda, boş. */
function cart(): Grid {
  const g = grid(24, 24);
  rect(g, 1, 3, 3, 2, '#94405c'); // kulp
  rect(g, 3, 5, 1, 13, C.steelLo);
  for (let y = 5; y < 14; y++) {
    const x1 = 22 - ((y - 5) >> 2);
    for (let x = 4; x <= x1; x++)
      put(g, x, y, y === 5 || y === 13 || x % 3 === 1 ? (y === 5 ? C.steelHi : C.steelLo) : C.slate);
  }
  rect(g, 4, 18, 16, 1, C.steelLo);
  rect(g, 18, 14, 1, 4, C.gray);
  for (const x of [5, 17]) {
    rect(g, x, 20, 3, 3, C.char);
    put(g, x + 1, 21, C.gray);
  }
  return outline(g);
}

/** Yangın tüpü 14×24: ayaklı kırmızı tüp, siyah hortum, manometre. */
function hose(): Grid {
  const g = grid(14, 24);
  const red = '#94405c';
  rect(g, 4, 7, 7, 13, red);
  round(g, 4, 7, 7, 13);
  rect(g, 5, 8, 1, 10, '#c86a86');
  rect(g, 9, 9, 1, 10, C.teaDk);
  rect(g, 5, 12, 5, 3, C.tape); // boş etiket
  rect(g, 6, 4, 3, 3, C.gray);
  rect(g, 4, 2, 7, 2, C.char); // tetik
  put(g, 10, 5, C.goldHi);
  rect(g, 2, 3, 2, 1, C.char);
  rect(g, 1, 4, 1, 9, C.char);
  rect(g, 1, 13, 2, 2, C.gray);
  rect(g, 2, 20, 11, 2, C.gray);
  return outline(g);
}

/** Elektrik panosu 22×32: gri dolap, üçgen uyarı, birkaç ışık. */
function panel(): Grid {
  const g = grid(22, 32);
  slab(g, 1, 1, 20, 28, tone(T.white, 5), C.steelLo, tone(T.white, 1));
  rect(g, 11, 3, 1, 25, tone(T.white, 1));
  for (let k = 0; k < 6; k++) rect(g, 6 - (k >> 1), 6 + k, 1 + (k >> 1) * 2, 1, C.gold);
  rect(g, 6, 8, 1, 2, C.char);
  for (const [x, c] of [
    [14, C.mint],
    [16, C.gold],
    [18, C.red],
  ] as const)
    put(g, x, 6, c);
  for (let y = 18; y < 26; y += 2) {
    rect(g, 3, y, 6, 1, tone(T.white, 1));
    rect(g, 14, y, 5, 1, tone(T.white, 1));
  }
  rect(g, 9, 14, 1, 3, C.char);
  rect(g, 2, 29, 18, 2, C.char);
  return outline(g);
}

/** Vale bankosu 34×32: ayaklı kürsü, üstte anahtar panosu. */
function valet(): Grid {
  const g = grid(34, 32);
  // anahtar panosu
  rect(g, 5, 1, 24, 13, C.woodDk);
  rect(g, 5, 1, 24, 1, C.woodLt);
  rect(g, 6, 2, 22, 11, C.umber);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++) {
      if ((i * 3 + j * 2) % 5 === 4) continue; // boş çengel
      put(g, 8 + i * 4, 3 + j * 5, C.steel);
      rect(g, 8 + i * 4, 4 + j * 5, 1, 2, (i + j) % 2 ? C.gold : C.steelLo);
    }
  // tezgâh + gövde
  rect(g, 1, 14, 32, 4, C.wood);
  rect(g, 1, 14, 32, 1, C.woodLt);
  rect(g, 3, 18, 28, 11, C.woodDk);
  rect(g, 3, 18, 28, 1, C.umber);
  rect(g, 6, 20, 22, 7, C.maroon);
  rect(g, 6, 20, 22, 1, C.umber);
  rect(g, 3, 29, 28, 2, C.umber);
  rect(g, 24, 12, 5, 3, C.paper); // fiş bloğu
  return outline(g);
}

// ── Harf / rakam (5×7) ───────────────────────────────────────────────────────

const GLYPH: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['####.', '....#', '....#', '.###.', '#....', '#....', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['#...#', '#...#', '#...#', '#####', '....#', '....#', '....#'],
  '5': ['#####', '#....', '#....', '####.', '....#', '....#', '####.'],
  '6': ['.####', '#....', '#....', '####.', '#...#', '#...#', '####.'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
};
/** Kod metni (`B3`, `-3`): dolu piksellerin sol üstü, `s` tam sayı ölçek; genişlik (6n − 1)·s. */
function glyphs(t: string, s: number, dot: (x: number, y: number) => void) {
  [...t].forEach((ch, i) =>
    (GLYPH[ch] ?? []).forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '#') return;
        for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) dot((i * 6 + x) * s + a, y * s + b);
      }),
    ),
  );
}

/** Kat tabelası 40×30: iki ayaklı levha, yalnız kat numarası. */
function floorSign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.navy, C.skyLo, C.ink);
  rect(g, 1, 20, 38, 2, C.gold);
  glyphs('-3', 2, (x, y) => put(g, 9 + x, 4 + y, C.goldHi));
  return outline(g);
}

// ── Teknik oda kapısı ───────────────────────────────────────────────────────

/** Metal kapı, yatay duvarda (ew) 16×22: gri çelik kanat, üstte havalandırma, altta tekmelik. Ölçü `door_h` ile aynı. */
function steelDoorH(open: boolean): Grid {
  const g = wallPiece(arms('ew'), false);
  rect(g, 2, 6, 12, 15, OUTLINE); // kasa
  if (open) {
    rect(g, 3, 7, 10, 13, null); // geçit: zemin görünür
    rect(g, 11, 7, 2, 13, C.steelLo); // içe açılmış kanadın kenarı
    rect(g, 12, 7, 1, 13, C.gray);
    rect(g, 3, 7, 8, 1, C.slate); // üst kasa gölgesi
    return g;
  }
  slab(g, 3, 7, 10, 13, tone(T.white, 3), C.steelLo, C.gray);
  for (const y of [9, 11]) rect(g, 5, y, 6, 1, C.slate); // havalandırma yarıkları
  rect(g, 4, 16, 8, 3, C.gray); // tekmelik
  rect(g, 4, 16, 8, 1, tone(T.white, 6));
  rect(g, 10, 13, 2, 1, C.steelHi); // kol
  put(g, 11, 14, C.slate);
  return g;
}
/** Metal kapı, dikey duvarda (ns) 16×22: kuşbakışı kanat; açıkta boşluk + doğuya açılmış kanat. */
function steelDoorV(open: boolean): Grid {
  const g = wallPiece(arms('ns'), false);
  if (!open) {
    rect(g, 6, 2, 4, 12, tone(T.white, 3));
    rect(g, 6, 2, 1, 12, C.steelLo);
    rect(g, 9, 2, 1, 12, C.gray);
    for (const y of [1, 14]) rect(g, 6, y, 4, 1, OUTLINE);
    rect(g, 8, 7, 1, 2, C.steelHi); // kol
    return g;
  }
  rect(g, 5, 2, 6, 12, null);
  for (const y of [1, 14]) rect(g, 5, y, 6, 1, OUTLINE);
  rect(g, 10, 0, 6, 4, OUTLINE);
  rect(g, 11, 1, 4, 2, tone(T.white, 3));
  rect(g, 11, 1, 4, 1, C.steelLo);
  return g;
}

const FRAMES: Record<string, () => Grid> = {
  pk_hatch_a_0: () => carFront(PAINT.a),
  pk_hatch_b_0: () => carFront(PAINT.b),
  pk_hatch_c_0: () => carFront(PAINT.c),
  pk_lit_a_0: () => carFront(PAINT.a, true),
  pk_lit_d_0: () => carFront(PAINT.d, true),
  pk_sedan_a_0: () => carBack(PAINT.a),
  pk_sedan_b_0: () => carBack(PAINT.b),
  pk_sedan_d_0: () => carBack(PAINT.d),
  pk_van_a_0: () => van(PAINT.a),
  pk_van_c_0: () => van(PAINT.c),
  pk_column_0: column,
  pk_booth_0: booth,
  pk_barrier_0: barrier,
  pk_cone_0: cone,
  pk_cart_0: cart,
  pk_hose_0: hose,
  pk_panel_0: panel,
  pk_valet_0: valet,
  pk_sign_0: floorSign,
};
/** Metal kapı kareleri (`maps.otopark.walls` → `pk_door`): `_0` kapalı, `_1` açık; ofis kapıları gibi hücre hizalı. */
const DOORS: Record<string, () => Grid> = {
  pk_door_h_0: () => steelDoorH(false),
  pk_door_h_1: () => steelDoorH(true),
  pk_door_v_0: () => steelDoorV(false),
  pk_door_v_1: () => steelDoorV(true),
};
registerOfficeArt({ ...FRAMES, ...DOORS });
/** Otopark kapı kareleri. */
export const PARKING_DOORS: string[] = Object.keys(DOORS);
/** Otopark eşya kareleri (`office` dokusuna `office.ts` ekler). */
export const PARKING_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** blok resmi kenarı (`office-rooms.json block`) */
export const PK = 320;
/** araç yolu yarısı: yatay asfalt yol 56 birim (blok kenarının iki yanında); dikey ara geçiş beton, yalnız teker izi ve ok */
const LANE_H = 28;

const enum M {
  concrete,
  asphalt,
  white,
  yellow,
  warm,
}
const RAMP: string[][] = [T.concrete, T.asphalt, T.white, T.yellow, T.warm];
const RGB = RAMP.map((r) => r.map((h) => parseInt(h, 16)));

const h2 = (x: number, y: number, s: number) => {
  let h = Math.imul(x + 71, 374761393) + Math.imul(y - 13, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Periyodik değer gürültüsü (0..1): kafes `c` birim, PK'da tekrar eder (blok kenarı dikişsiz). */
function noise(x: number, y: number, c: number, s: number) {
  const n = PK / c,
    gx = Math.floor(x / c),
    gy = Math.floor(y / c),
    fx = x / c - gx,
    fy = y / c - gy,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    at = (i: number, j: number) => h2(((i % n) + n) % n, ((j % n) + n) % n, s);
  return (
    (at(gx, gy) * (1 - u) + at(gx + 1, gy) * u) * (1 - v) +
    (at(gx, gy + 1) * (1 - u) + at(gx + 1, gy + 1) * u) * v
  );
}

interface Floor {
  /** malzeme (rampa) */
  mat: Uint8Array;
  /** rampadaki yer (kesirli; sonda yuvarlanır) */
  lvl: Float32Array;
  /** ince aşınma gürültüsü (boya çapağı) */
  wear: Float32Array;
  /** iri pürüz (leke ve ışık kenarı) */
  rough: Float32Array;
}
const idx = (x: number, y: number) => y * PK + x;
const inB = (x: number, y: number) => x >= 0 && y >= 0 && x < PK && y < PK;
/** Boya: aşınan yerde zemin görünür; `keep` 0..1 (büyük = daha dolu). */
function stain(f: Floor, x: number, y: number, m: M, keep = 0.78) {
  if (!inB(x, y)) return;
  const i = idx(x, y);
  if (f.wear[i] > keep) return;
  if (f.mat[i] === M.concrete || f.mat[i] === M.asphalt) f.mat[i] = m;
}
const bar = (f: Floor, x: number, y: number, w: number, h: number, m: M, keep?: number) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) stain(f, x + i, y + j, m, keep);
};
const add = (f: Floor, x: number, y: number, d: number) => {
  if (inB(x, y)) f.lvl[idx(x, y)] += d;
};

let BASE: Floor | null = null;
/** Bütün blokların ortak, PK periyotlu tabanı: beton, derz, asfalt yol, orta şerit, kavşak ışığı. */
function base(): Floor {
  if (BASE) return BASE;
  const f: Floor = {
    mat: new Uint8Array(PK * PK),
    lvl: new Float32Array(PK * PK),
    wear: new Float32Array(PK * PK),
    rough: new Float32Array(PK * PK),
  };
  for (let y = 0; y < PK; y++)
    for (let x = 0; x < PK; x++) {
      const i = idx(x, y),
        ey = Math.min(y, PK - 1 - y),
        ex = Math.min(x, PK - 1 - x),
        road = ey < LANE_H,
        big = noise(x, y, 64, 1) - 0.5,
        mid = noise(x, y, 20, 2) - 0.5,
        fine = noise(x, y, 5, 3) - 0.5,
        r = h2(x, y, 4);
      f.wear[i] = noise(x, y, 2, 5) * 0.7 + noise(x, y, 10, 6) * 0.3;
      f.rough[i] = noise(x, y, 4, 7) * 0.55 + noise(x, y, 16, 8) * 0.45;
      f.mat[i] = road ? M.asphalt : M.concrete;
      f.lvl[i] = 2.75 + big * 1.5 + mid * 1.1 + fine * 0.5;
      if (road) {
        if (r < 0.03) f.lvl[i] -= 0.9;
        else if (r > 0.965) f.lvl[i] += 0.9;
        // tekerlek izi: yol boyunca iki koyu bant
        if ((ey >= 7 && ey < 11) || (ey >= 18 && ey < 22)) f.lvl[i] -= 0.45;
      } else {
        if ((ex >= 3 && ex < 7) || (ex >= 13 && ex < 17)) f.lvl[i] -= 0.5;
        if (r < 0.007) f.lvl[i] -= 1.3;
        // döküm derzi 80'de bir: koyu çizgi + ışık alan alt kenar
        const jx = x % 80,
          jy = (y + 40) % 80;
        if (jx === 0 || jy === 0) f.lvl[i] -= 1.25;
        else if (jx === 1 || jy === 1) f.lvl[i] += 0.55;
        // döküm plakası tonu hafif farklı
        f.lvl[i] += (h2(Math.floor(x / 80), Math.floor((y + 40) / 80) % 4, 9) - 0.5) * 0.5;
      }
    }
  for (let x = 0; x < PK; x++) {
    // yol kenarı: 1 px koyu dikiş, betonda ışık alan kenar
    for (const [y, d] of [
      [LANE_H - 1, -1],
      [LANE_H, 0.7],
      [PK - LANE_H, -1],
      [PK - 1 - LANE_H, 0.7],
    ])
      f.lvl[idx(x, y)] += d;
    // orta şerit (blok sınırında, iki bloğa yarım yarım): 16 dolu 16 boş; dikey geçişte kesilir
    if (x % 32 < 16 && x >= 32 && x < PK - 32) {
      stain(f, x, 0, M.white, 0.74);
      stain(f, x, PK - 1, M.white, 0.74);
    }
  }
  return (BASE = f);
}

/** Zemin işareti (`office-rooms.json maps.otopark` pads), blok koordinatı. */
export interface FloorMark {
  x: number;
  y: number;
  w: number;
  h: number;
  style: string;
  /** kısa kod (`code`: veriden, `spot`: blok koordinatından) */
  t?: string;
}
const STALL = 36;
type Painter = (f: Floor, p: FloorMark) => void;

/** Park çizgileri: `w` × `h` alanda 36'lık bölmeler, `head` tarafı kapalı (takoz orada). */
const stalls =
  (head: 'n' | 's' | 'e' | 'w'): Painter =>
  (f, p) => {
    const vert = head === 'n' || head === 's',
      len = vert ? p.w : p.h,
      depth = vert ? p.h : p.w,
      pitch = vert ? STALL : 48,
      n = Math.round(len / pitch);
    // (a: sıra boyunca, d: baştan derinlik) → blok pikseli
    const at = (a: number, d: number): [number, number] =>
      vert
        ? [p.x + a, head === 'n' ? p.y + d : p.y + p.h - 1 - d]
        : [head === 'w' ? p.x + d : p.x + p.w - 1 - d, p.y + a];
    const line = (a: number, d: number, m: M, keep: number) => {
      const [x, y] = at(a, d);
      stain(f, x, y, m, keep);
    };
    for (let k = 0; k <= n; k++)
      for (let d = 0; d < depth; d++)
        for (const o of [-1, 0]) line(k * pitch + o, d, M.white, 0.9 - (d / depth) * 0.12);
    for (let k = 0; k < n; k++) {
      // takoz: açık bar, sarı bant, altında gölge
      for (let a = 8; a < pitch - 8; a++)
        for (let d = 4; d < 8; d++) {
          const [x, y] = at(k * pitch + a, d);
          if (!inB(x, y)) continue;
          f.mat[idx(x, y)] = (a >> 2) % 3 === 1 ? M.yellow : M.white;
          f.lvl[idx(x, y)] = d === 7 ? 1.4 : 3.2;
        }
      // bölme ortasında yağ izi (bazılarında)
      if (h2(p.x + k, p.y, 21) < 0.45) {
        const [x, y] = at(k * pitch + pitch / 2, depth * 0.62);
        blob(f, x, y, 6 + h2(k, p.x, 22) * 4, -1.3);
      }
    }
  };
/** Pürüzlü kenarlı leke (yağ, nem) ya da aydınlık. */
function blob(f: Floor, cx: number, cy: number, r: number, d: number) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!inB(x, y)) continue;
      const q = Math.hypot(x - cx, (y - cy) * 1.25) / r + (f.rough[idx(x, y)] - 0.5) * 0.9;
      if (q < 0.55) f.lvl[idx(x, y)] += d;
      else if (q < 0.9) f.lvl[idx(x, y)] += d * 0.5;
    }
}
/** Kutuya sığan en büyük tam sayı ölçekle ortalanmış kod: sol üst + ölçek. */
function codeBox(p: FloorMark, n: number) {
  const s = Math.max(1, Math.floor(Math.min(p.w / (n * 6 - 1), p.h / 7)));
  return { s, x: Math.round(p.x + (p.w - (n * 6 - 1) * s) / 2), y: Math.round(p.y + (p.h - 7 * s) / 2) };
}
/** Yön oku (gövde + uç), `p` kutusuna oturur. */
const arrow =
  (dir: 'n' | 's' | 'e' | 'w'): Painter =>
  (f, p) => {
    const vert = dir === 'n' || dir === 's',
      L = vert ? p.h : p.w,
      W = vert ? p.w : p.h,
      head = Math.min(Math.ceil(W / 2) + 1, L);
    for (let a = 0; a < L; a++) {
      const half = a < head ? (a * (W / 2)) / head : W / 8 + 0.5;
      for (let b = -Math.floor(half); b <= Math.floor(half); b++) {
        const c = Math.floor((vert ? p.x : p.y) + W / 2) + b;
        if (dir === 'n') stain(f, c, p.y + a, M.white, 0.78);
        else if (dir === 's') stain(f, c, p.y + p.h - 1 - a, M.white, 0.78);
        else if (dir === 'w') stain(f, p.x + a, c, M.white, 0.78);
        else stain(f, p.x + p.w - 1 - a, c, M.white, 0.78);
      }
    }
  };
const PAINTERS: Record<string, Painter> = {
  'stalls-n': stalls('n'),
  'stalls-s': stalls('s'),
  'stalls-e': stalls('e'),
  'stalls-w': stalls('w'),
  'arrow-n': arrow('n'),
  'arrow-s': arrow('s'),
  'arrow-e': arrow('e'),
  'arrow-w': arrow('w'),
  up: arrow('n'),
  // sabit yazı (yalnız lobi, kat numarası)
  code: (f, p) => {
    const t = p.t ?? '',
      b = codeBox(p, t.length);
    glyphs(t, b.s, (x, y) => stain(f, b.x + x, b.y + y, M.yellow, 0.84));
  },
  // blok kodunun yeri: resme boyanmaz (resim varyant başına ortak), `office.ts` codeSpots kareleriyle koyar
  spot: () => {},
  // park yasağı taraması: sarı çerçeve + 45° çizgiler
  hatch: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const edge = x < 2 || y < 2 || x >= p.w - 2 || y >= p.h - 2;
        if (edge || (x + y) % 14 < 3) stain(f, p.x + x, p.y + y, M.yellow, 0.74);
      }
  },
  // yaya geçidi: dikey şeritler
  zebra: (f, p) => {
    for (let x = 0; x < p.w; x += 14) bar(f, p.x + x, p.y, 7, p.h, M.white, 0.76);
  },
  // floresan havuzu: kademeli aydınlık elips
  light: (f, p) => {
    const cx = p.x + p.w / 2,
      cy = p.y + p.h / 2;
    for (let y = Math.max(0, p.y); y < Math.min(PK, p.y + p.h); y++)
      for (let x = Math.max(0, p.x); x < Math.min(PK, p.x + p.w); x++) {
        const q = Math.hypot((x - cx) / (p.w / 2), (y - cy) / (p.h / 2));
        if (q >= 1) continue;
        f.lvl[idx(x, y)] += 2.9 * (1 - q * q) * (1 - q * 0.3);
      }
  },
  // far ışığı: güneye açılan sıcak koni (iki far birleşik)
  beam: (f, p) => {
    for (let y = 0; y < p.h; y++) {
      const k = y / p.h,
        half = 13 + k * (p.w / 2 - 13),
        cx = p.x + p.w / 2;
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        if (!inB(x, p.y + y)) continue;
        const i = idx(x, p.y + y),
          side = Math.abs(x + 0.5 - cx) / half,
          v = (1 - k) * (1 - side ** 3) + (f.rough[i] - 0.5) * 0.12;
        if (v < 0.12) continue;
        f.lvl[i] += v * 2.4;
        if (v > (((x + y) & 1) === 0 ? 0.16 : 0.34) && (f.mat[i] === M.concrete || f.mat[i] === M.asphalt))
          f.mat[i] = M.warm;
      }
    }
  },
  // çıkış rampası: yukarı doğru kararan eğim, ok yönü çentikler, sarı bordür
  ramp: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        if (!inB(p.x + x, p.y + y)) continue;
        const i = idx(p.x + x, p.y + y),
          k = y / p.h;
        f.mat[i] = M.asphalt;
        f.lvl[i] = 0.2 + k * 3.4 + (f.rough[i] - 0.5) * 1.1 - (y % 6 === 0 ? 0.5 : 0);
        if (x < 6 || x >= p.w - 6) {
          f.mat[i] = (y >> 3) & 1 ? M.yellow : M.asphalt;
          f.lvl[i] = 0.6 + k * 3.2 + (x === 0 || x === p.w - 6 ? 0.8 : 0);
        }
      }
    for (let cy = 34; cy < p.h - 8; cy += 26)
      for (let a = 0; a < 17; a++)
        for (let b = 0; b < 4; b++) {
          const y = p.y + cy + Math.floor(a * 0.6) + b,
            cx = p.x + p.w / 2;
          stain(f, Math.floor(cx - 1 - a), y, M.white, 0.78);
          stain(f, Math.floor(cx + a), y, M.white, 0.78);
        }
  },
  // tavan borusu gölgesi: yumuşak koyu şerit + kelepçe
  pipe: (f, p) => {
    const vert = p.h > p.w;
    for (let y = Math.max(0, p.y); y < Math.min(PK, p.y + p.h); y++)
      for (let x = Math.max(0, p.x); x < Math.min(PK, p.x + p.w); x++) {
        const a = vert ? x - p.x : y - p.y,
          l = vert ? y - p.y : x - p.x,
          n = vert ? p.w : p.h,
          len = vert ? p.h : p.w,
          soft = a === 0 || a === n - 1 ? 0.5 : 1,
          end = Math.min(1, l / 14, (len - 1 - l) / 14);
        f.lvl[idx(x, y)] -= (l % 40 < 4 ? 1.35 : 0.95) * soft * end;
      }
  },
  // yer süzgeci
  drain: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        if (!inB(p.x + x, p.y + y)) continue;
        const i = idx(p.x + x, p.y + y),
          edge = x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1;
        f.mat[i] = M.asphalt;
        f.lvl[i] = edge ? 4.6 : x % 3 === 0 ? 3.4 : 0;
      }
  },
  // yağ / su lekesi
  oil: (f, p) => {
    blob(f, p.x + p.w / 2, p.y + p.h / 2, p.w / 2, -1.5);
    blob(f, p.x + p.w * 0.8, p.y + p.h * 0.75, p.w / 5, -1.1);
  },
  // fren izi: iki koyu kavis
  skid: (f, p) => {
    for (let k = 0; k <= p.w * 2; k++) {
      const t = k / (p.w * 2),
        x = p.x + t * p.w,
        y = p.y + p.h * t * t,
        fade = Math.min(1, t * 4, (1 - t) * 3);
      for (const o of [0, 15])
        for (let b = 0; b < 3; b++) add(f, Math.round(x), Math.round(y + o + b), -0.55 * fade);
    }
  },
};

/** blok kodu karelerinin ölçekleri (kare `pk_code_<harf>_<sıra>`): normal ve açık alandaki büyük yazı */
export const CODE_SCALES = [5, 10];
const CODES: Record<string, () => Grid> = {};
for (const ch of 'ABCDEF123456')
  CODE_SCALES.forEach((s, n) => {
    CODES[`pk_code_${ch.toLowerCase()}_${n}`] = () => {
      const g = grid(5 * s, 7 * s),
        k = ch.charCodeAt(0) * 7; // aşınma her harfte başka yerde
      glyphs(ch, s, (x, y) => {
        const wear = noise(x + k, y + k, 2, 5) * 0.7 + noise(x + k, y + k, 10, 6) * 0.3;
        if (wear <= 0.84 - 0.06 * n) put(g, x, y, tone(T.white, 7) + '8a'); // yarı saydam: zeminin tonu alttan gelir
      });
      return g;
    };
  });
registerOfficeArt(CODES);
/** Zemin kodu kareleri (`office` dokusuna `office.ts` ekler): 6 harf + 6 rakam × 2 boy. */
export const PARKING_CODES: string[] = Object.keys(CODES);
/** `spot` işaretinin (kodu `t`) kareleri: ad + sol üst köşe, `p` ile aynı koordinatta. */
export function codeSpots(p: FloorMark): { key: string; x: number; y: number }[] {
  const t = p.t ?? '',
    b = codeBox(p, t.length);
  return [...t].map((ch, i) => ({
    key: `pk_code_${ch.toLowerCase()}_${CODE_SCALES.indexOf(b.s)}`,
    x: b.x + i * 6 * b.s,
    y: b.y,
  }));
}
/** `office-rooms.json maps.otopark` içinde geçerli işaret adları. */
export const PARKING_MARKS: string[] = Object.keys(PAINTERS);
/** Aynalı blokta dönen işaretler: sıra yönü, dikey oklar (trafik hep sağdan; yatay ok ve rampa oku `up` dönmez). */
const FLIP: Record<string, string> = {
  'stalls-e': 'stalls-w',
  'stalls-w': 'stalls-e',
  'arrow-n': 'arrow-s',
  'arrow-s': 'arrow-n',
};
/** İşaretin çizilen hâli (aynalı blokta yön döner). */
export const markStyle = (style: string, mirror: boolean) => (mirror && FLIP[style]) || style;

/** Eşya kutusu (blok koordinatı): katı olanların altına zemin gölgesi boyanır. */
export interface FloorBody {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Bir varyantın 320×320 blok zemini (RGBA; saf, tohumsuz: aynı varyant + ayna = aynı resim). Işık ve gölge rampada
 * kademe kaydırır, yeni renk üretmez: bütün pikseller `palette.json parking` tonlarındadır.
 */
export function parkingFloor(marks: FloorMark[], bodies: FloorBody[], mirror: boolean): Uint8ClampedArray {
  const b = base(),
    f: Floor = { mat: b.mat.slice(), lvl: b.lvl.slice(), wear: b.wear, rough: b.rough };
  for (const m of marks) PAINTERS[markStyle(m.style, mirror)]?.(f, m);
  // katı eşya gölgesi: ışık sol üst → sağ alta düşer
  for (const o of bodies)
    for (let y = o.y + o.h - 14; y < o.y + o.h + 5; y++)
      for (let x = o.x + 1; x < o.x + o.w + 6; x++) {
        const out = x >= o.x + o.w + 3 || y >= o.y + o.h + 2 || x < o.x + 3;
        add(f, Math.round(x), Math.round(y), out ? -0.9 : -1.9);
      }
  const px = new Uint8ClampedArray(PK * PK * 4);
  for (let i = 0; i < PK * PK; i++) {
    const r = RGB[f.mat[i]],
      c = r[Math.max(0, Math.min(r.length - 1, Math.round(f.lvl[i])))];
    px[i * 4] = c >> 16;
    px[i * 4 + 1] = (c >> 8) & 255;
    px[i * 4 + 2] = c & 255;
    px[i * 4 + 3] = 255;
  }
  return px;
}
