/**
 * Metrobüs (hat) çizimleri: Survivor'ın gizli mekânı (`docs/design/survivor-mode.md` §5). Bitmeyen aktarma durağı: uzun
 * peron, yanaşmış araçlar, ofise hiç varılmaz. Kodla çizilir.
 *
 * - Araç yürünebilir odadır (`maps.metrobus` `bus` bölgesi): duvar hücrelerinin karesi yoktur (`skin: mb_hull`),
 *   gövdeyi tek parça `mb_bus_a/b` çizer (`shell`: çarpışması yok, solmaz); ön yüz `mb_nose` katıdır. Koyu yeşil gövde,
 *   krem şerit: kendi rengimiz. Hat yazısı yerine ∞. Araç hep durur; yol yüzeyi görünmez.
 * - Kapı iki kanat (iki hücre; `leaves`: `_a` üst, `_b` alt kanat), üç hâl: `_0` günlük (kanatlar toplanmış, yeşil
 *   ışık: geçilir), `_1` sonuna kadar açık (durak dalgası inerken), `_2` kapalı (buzlu cam, kırmızı ışık).
 * - Eşya kareleri (`mb_*`): cam çatılı bekleme sundurması, turnike sırası, simit tezgâhı, üst geçit merdiveni (lobi);
 *   süs: koltuklar, tutunma direği, dolum kutusu, durak direği, bank. Kural `office-art.ts` ile aynı: 1 px `#15171c`,
 *   ışık sol üst, alt orta çapa. Marka, hat numarası, okunur yazı yok.
 * - Zemin: `block-floor.ts` motoru. 40'lık beton karo, tek sütunlarda boydan boya iki sıra noktalı soluk sarı
 *   kabartma şerit. Renk `palette.json metrobus` rampaları.
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız metrobüs haritasında).
 */
import {
  C,
  OUTLINE,
  grid,
  outline,
  put,
  rect,
  registerOfficeArt,
  round,
  slab,
  type Grid,
} from './office-art';
import {
  PK,
  add,
  blockFloor,
  h2,
  idx,
  inB,
  layFloor,
  rampRgb,
  stain,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.metrobus;

// ── Araç ─────────────────────────────────────────────────────────────────────

/** Oda 144×272 (9×17 hücre); gövde karesi iki yanda 8'er pay bırakır (aynalar). */
const HULL = { w: 144, h: 272, pad: 8 } as const;

/** Yan gövdenin kesiti, dıştan içe 16 piksel: dış çizgi, yeşil sac, krem şerit, cam, iç kenar. */
const SECTION = ['O', 'e', 'g', 'g', 'g', 'c', 'c', 'g', 'o', 'w', 'w', 'w', 'w', 'r', 'r', 'O'] as const;
function sideRow(g: Grid, y: number, pillar: boolean) {
  for (const right of [false, true])
    SECTION.forEach((k, i) => {
      const x = right ? HULL.pad + HULL.w - 1 - i : HULL.pad + i,
        glint = (y + i) % 34;
      let c: string = OUTLINE;
      if (k === 'e') c = right ? C.deep : C.moss;
      else if (k === 'g') c = C.teal;
      else if (k === 'c') c = i === 5 ? (right ? '#d6c8a6' : C.tape) : right ? C.tape : '#d6c8a6';
      else if (k === 'o') c = C.char;
      else if (k === 'w') c = pillar ? C.teal : glint < 3 ? C.skyHi : glint < 4 ? C.steelHi : C.skyLo;
      else if (k === 'r') c = i === 13 ? C.gray : right ? C.steelHi : C.steelLo;
      put(g, x, y, c);
    });
}
/** Körüklü birleşim: iki yanda gövdeden 2 px içeride akordeon. */
function bellows(g: Grid, y: number, h: number) {
  for (const x0 of [HULL.pad, HULL.pad + HULL.w - 16]) {
    rect(g, x0, y, 16, h, null);
    for (let j = 0; j < h; j++) {
      const k = j % 4,
        inset = k === 0 ? 3 : 2;
      rect(g, x0 + inset, y + j, 16 - 2 * inset, 1, [OUTLINE, C.gray, C.slate, C.char][k]);
      if (k) {
        put(g, x0 + inset, y + j, OUTLINE);
        put(g, x0 + 15 - inset, y + j, OUTLINE);
      }
    }
    // birleşim çemberleri
    for (const q of [y - 2, y + h]) {
      rect(g, x0, q, 16, 2, OUTLINE);
      rect(g, x0 + 1, q, 14, 1, C.steelLo);
    }
  }
}

/** Gövde (160×272): çatısı açık, üstten görünüş. `door` ve `joint` oda içi y; kapı ağzı 32 birim boş kalır. */
function bus(door: number, joint: number): Grid {
  const g = grid(HULL.w + 2 * HULL.pad, HULL.h),
    L = HULL.pad,
    R = L + HULL.w;
  for (let y = 6; y < HULL.h; y++) sideRow(g, y, (y - 24) % 32 < 4 || y < 24 || y > 236);
  bellows(g, joint, 24);
  // arka duvar: üstte yeşil kenar ve krem şerit, içeride geniş arka cam
  rect(g, L, 0, HULL.w, 22, OUTLINE);
  rect(g, L + 1, 1, HULL.w - 2, 5, C.teal);
  rect(g, L + 2, 1, HULL.w - 4, 1, C.moss);
  rect(g, L + 5, 3, HULL.w - 10, 2, C.tape);
  rect(g, L + 5, 4, HULL.w - 10, 1, '#d6c8a6');
  for (const [x, w] of [
    [L, 3],
    [R - 3, 3],
  ])
    rect(g, x, 0, w, 1, null); // yuvarlak köşe
  for (const x of [L, R - 1]) rect(g, x, 0, 1, 3, null);
  for (const x of [L + 1, R - 2]) put(g, x, 1, OUTLINE);
  rect(g, L + 1, 6, 14, 16, C.teal);
  rect(g, R - 15, 6, 14, 16, C.teal);
  rect(g, L + 1, 6, 1, 16, C.moss);
  rect(g, L + 15, 6, HULL.w - 30, 1, C.char);
  rect(g, L + 16, 7, HULL.w - 32, 14, C.steelLo);
  rect(g, L + 16, 18, HULL.w - 32, 3, C.gray);
  rect(g, L + 22, 8, HULL.w - 44, 9, OUTLINE);
  rect(g, L + 23, 9, HULL.w - 46, 7, C.skyLo);
  for (let j = 0; j < 7; j++)
    for (const x of [44, 52, 104]) rect(g, L + x - j, 9 + j, x === 52 ? 2 : 5, 1, C.skyHi);
  rect(g, L + HULL.w / 2 - 1, 9, 2, 7, C.gray);
  // kapı ağzı: iki yanda boşluk, uçlarda çelik dikme
  for (const x of [L, R - 16]) {
    rect(g, x, door, 16, 32, null);
    for (const y of [door - 2, door + 32]) {
      rect(g, x, y, 16, 2, OUTLINE);
      rect(g, x + 1, y + (y < door ? 0 : 1), 14, 1, C.steel);
    }
  }
  // ön: sürücü yeri (boş koltuk, direksiyon, göğüs paneli)
  rect(g, L + 16, 246, HULL.w - 32, 10, C.char);
  rect(g, L + 16, 246, HULL.w - 32, 1, C.gray);
  rect(g, L + 16, 245, HULL.w - 32, 1, OUTLINE);
  for (const [x, c] of [
    [L + 78, C.amber],
    [L + 82, C.mint],
    [L + 86, C.gray],
  ] as const)
    rect(g, x, 250, 2, 2, c);
  const sx = L + 100;
  rect(g, sx, 222, 18, 18, OUTLINE); // sürücü koltuğu
  round(g, sx, 222, 18, 18);
  rect(g, sx + 1, 223, 16, 8, C.slate);
  rect(g, sx + 1, 223, 16, 1, C.plum);
  rect(g, sx + 1, 231, 16, 8, C.gray);
  rect(g, sx + 1, 231, 16, 1, C.steelLo);
  rect(g, sx + 1, 241, 16, 7, OUTLINE); // direksiyon
  round(g, sx + 1, 241, 16, 7);
  rect(g, sx + 3, 243, 12, 3, C.char);
  rect(g, sx + 3, 242, 12, 1, C.steelLo);
  rect(g, sx + 8, 243, 2, 4, C.steelLo);
  // dış aynalar
  for (const [x, a] of [
    [0, L - 2],
    [R + 2, R],
  ]) {
    rect(g, a, 248, 2, 2, OUTLINE);
    rect(g, x, 246, 6, 14, OUTLINE);
    rect(g, x + 1, 247, 4, 12, C.teal);
    rect(g, x + 1, 247, 1, 12, C.moss);
    rect(g, x + 2, 249, 2, 8, C.skyHi);
  }
  return g;
}

/** Yatay ∞ (15×7): araç tabelası ve durak levhaları. */
const LOOP = [
  '..###.....###..',
  '.#...#...#...#.',
  '#.....#.#.....#',
  '#......#......#',
  '#.....#.#.....#',
  '.#...#...#...#.',
  '..###.....###..',
];
const loop = (g: Grid, x: number, y: number, c: string) =>
  LOOP.forEach((r, j) => [...r].forEach((q, i) => q === '#' && put(g, x + i, y + j, c)));
/** Uçlu ok (sağ `s = 1`, sol `−1`), 5×7. */
const chev = (g: Grid, x: number, y: number, s: 1 | -1, c: string) => {
  for (let j = 0; j < 7; j++) {
    const d = 3 - Math.abs(3 - j);
    rect(g, s > 0 ? x + d : x + 3 - d, y + j, 2, 1, c);
  }
};

/** Ön yüz (144×40): tabela (∞ ve iki yön oku), geniş ön cam, krem şerit, farlar, tampon. Plaka boş. */
function nose(): Grid {
  const g = grid(144, 40),
    W = 144;
  rect(g, 1, 1, W - 2, 38, C.teal);
  rect(g, 1, 1, 1, 30, C.moss);
  rect(g, 1, 1, W - 2, 1, C.moss);
  // ön cam: iki yaprak
  rect(g, 5, 3, W - 10, 16, OUTLINE);
  rect(g, 6, 4, W - 12, 14, C.navy);
  rect(g, 6, 12, W - 12, 6, '#5c6270');
  for (let j = 0; j < 14; j++)
    for (const [x, w] of [
      [30, 9],
      [42, 3],
      [128, 7],
    ])
      rect(g, x - Math.floor(j * 0.8), 4 + j, w, 1, j < 8 ? C.skyLo : C.skyHi);
  rect(g, 6, 17, W - 12, 1, C.skyLo);
  rect(g, W / 2 - 1, 4, 2, 14, OUTLINE);
  // silecekler
  for (let k = 0; k < 16; k++) {
    put(g, 40 + k, 17 - Math.floor(k / 5), OUTLINE);
    put(g, 88 + k, 17 - Math.floor(k / 5), OUTLINE);
  }
  // tabela
  rect(g, 47, 0, 50, 12, OUTLINE);
  rect(g, 48, 1, 48, 10, C.night);
  rect(g, 48, 1, 48, 1, C.slate);
  loop(g, 65, 3, C.amber);
  chev(g, 53, 3, -1, C.tea);
  chev(g, 87, 3, 1, C.tea);
  // krem şerit ve panel
  rect(g, 1, 21, W - 2, 3, C.tape);
  rect(g, 1, 23, W - 2, 1, '#d6c8a6');
  rect(g, 1, 24, W - 2, 1, C.char);
  // ızgara
  rect(g, 50, 26, 44, 6, OUTLINE);
  for (let k = 0; k < 11; k++) rect(g, 52 + k * 4, 27, 2, 4, C.gray);
  // farlar
  for (const x of [6, 114]) {
    rect(g, x, 25, 24, 7, OUTLINE);
    rect(g, x + 1, 26, 22, 5, C.steelLo);
    for (const a of [2, 9]) {
      rect(g, x + a, 26, 5, 5, C.white);
      rect(g, x + a, 30, 5, 1, C.goldHi);
      put(g, x + a, 26, C.steelLo);
      put(g, x + a + 4, 26, C.steelLo);
    }
    rect(g, x + 17, 26, 4, 5, C.amber);
    rect(g, x + 17, 30, 4, 1, C.tea);
  }
  // tampon ve boş plaka
  rect(g, 1, 33, W - 2, 5, C.char);
  rect(g, 1, 33, W - 2, 1, C.gray);
  rect(g, 1, 38, W - 2, 1, C.night);
  rect(g, 63, 34, 18, 4, C.paper);
  rect(g, 63, 34, 2, 4, C.steelLo);
  for (const x of [34, 104]) rect(g, x, 35, 6, 2, C.steelLo);
  round(g, 1, 1, W - 2, 38);
  for (const x of [1, W - 2]) rect(g, x, 37, 1, 2, null);
  return outline(g);
}

// ── Araç içi ─────────────────────────────────────────────────────────────────

/** Yolcu koltuğu (16×21), bize dönük: krem başlık, yeşil sırt, açık minder. */
function seat(g: Grid, x: number, y: number) {
  rect(g, x + 2, y + 17, 12, 3, C.char);
  rect(g, x + 1, y, 14, 11, C.teal);
  round(g, x + 1, y, 14, 11);
  rect(g, x + 2, y, 12, 1, C.moss);
  rect(g, x + 1, y + 1, 1, 9, C.moss);
  rect(g, x + 4, y + 1, 8, 3, C.tape);
  rect(g, x + 4, y + 3, 8, 1, '#d6c8a6');
  rect(g, x + 4, y + 6, 8, 1, C.moss);
  rect(g, x + 1, y + 10, 14, 6, C.sage);
  rect(g, x + 1, y + 10, 14, 1, C.moss);
  rect(g, x + 1, y + 15, 14, 2, C.moss);
}
/** İki yanda birer koltuk sütunu, ortası boş geçit (112 geniş; `n` sıra, 26 aralık). `news`: bir koltukta gazete. */
function seats(n: number, news = false): Grid {
  const g = grid(112, n * 26 - 4);
  for (let k = 0; k < n; k++) for (const x of [1, 95]) seat(g, x, 1 + k * 26);
  if (news) {
    rect(g, 97, 10, 13, 6, C.paper); // katlanmış gazete
    rect(g, 97, 15, 13, 1, C.steelLo);
    rect(g, 98, 11, 5, 3, C.gray);
    for (const y of [11, 13]) rect(g, 104, y, 5, 1, C.steelLo);
  }
  return outline(g);
}
/** Arka beşli: bitişik sıra (112×23). */
function backRow(): Grid {
  const g = grid(112, 23);
  for (let k = 0; k < 5; k++) seat(g, 8 + k * 20, 1);
  return outline(g);
}
/** Tutunma direği (10×40): çelik boru, sarı kavrama halkaları, zemin pulu. */
function pole(): Grid {
  const g = grid(10, 40);
  rect(g, 1, 36, 8, 3, C.gray);
  rect(g, 1, 36, 8, 1, C.steelLo);
  rect(g, 4, 1, 3, 36, C.steelLo);
  rect(g, 4, 1, 1, 36, C.steelHi);
  rect(g, 6, 1, 1, 36, C.gray);
  for (const y of [7, 17]) {
    rect(g, 3, y, 5, 5, C.gold);
    rect(g, 3, y, 5, 1, C.goldHi);
    rect(g, 7, y + 1, 1, 4, C.goldDk);
  }
  return outline(g);
}

// ── Peron ────────────────────────────────────────────────────────────────────

/**
 * Bekleme sundurması (112×48): cam çatı, yeşil alınlık, arkada cam pano; solda hat haritası (okunmaz: hatlar başladığı
 * yere döner), ortada ahşap bank. `left`: bankta unutulan (şemsiye ya da katlanmış gazete).
 */
function shelter(left: 'umbrella' | 'news'): Grid {
  const g = grid(112, 48);
  // çatı: üç cam levha, çelik kuşaklar
  rect(g, 1, 1, 110, 13, C.steelLo);
  rect(g, 1, 1, 110, 1, C.steelHi);
  for (let k = 0; k < 3; k++) {
    const x = 3 + k * 36;
    rect(g, x, 3, 34, 9, C.skyLo);
    for (let j = 0; j < 9; j++) {
      rect(g, x + 14 - j, 3 + j, 6, 1, C.skyHi);
      rect(g, x + 23 - j, 3 + j, 2, 1, C.skyHi);
    }
    rect(g, x, 3, 34, 1, C.gray);
  }
  // alınlık: gövdeyle aynı renk
  rect(g, 1, 14, 110, 6, C.teal);
  rect(g, 1, 14, 110, 1, C.moss);
  rect(g, 1, 16, 110, 2, C.tape);
  rect(g, 1, 20, 110, 1, OUTLINE);
  // arka cam, dikmeler
  rect(g, 4, 21, 104, 20, C.steelLo);
  rect(g, 6, 21, 100, 18, C.skyLo);
  rect(g, 6, 21, 100, 3, C.gray); // çatının gölgesi
  for (let j = 0; j < 15; j++) {
    rect(g, 74 - j, 24 + j, 4, 1, C.skyHi);
    rect(g, 104 - j, 24 + j, 3, 1, C.skyHi);
  }
  rect(g, 4, 39, 104, 2, C.gray);
  for (const x of [1, 107]) {
    rect(g, x, 20, 4, 27, C.gray);
    rect(g, x, 20, 1, 27, C.steelLo);
  }
  // hat haritası
  rect(g, 8, 23, 34, 17, OUTLINE);
  rect(g, 9, 24, 32, 15, C.paper);
  const line = (pts: [number, number][], c: string) => {
    for (let k = 1; k < pts.length; k++) {
      const [a, b] = pts[k - 1],
        [x, y] = pts[k],
        n = Math.max(Math.abs(x - a), Math.abs(y - b));
      for (let q = 0; q <= n; q++)
        put(g, Math.round(a + ((x - a) * q) / n), Math.round(b + ((y - b) * q) / n), c);
    }
  };
  line(
    [
      [12, 28],
      [22, 28],
      [27, 33],
      [37, 33],
      [37, 27],
      [28, 27],
      [22, 33],
      [12, 33],
      [12, 28],
    ],
    C.green,
  );
  line(
    [
      [11, 36],
      [24, 36],
      [31, 30],
      [31, 25],
    ],
    C.red,
  );
  line(
    [
      [16, 25],
      [16, 37],
    ],
    C.blue,
  );
  for (const [x, y] of [
    [16, 28],
    [16, 33],
    [31, 33],
    [37, 30],
    [24, 36],
  ])
    rect(g, x, y, 2, 2, C.night);
  // bank
  for (const x of [50, 97]) rect(g, x, 40, 3, 7, C.gray);
  rect(g, 47, 32, 56, 4, C.wood);
  rect(g, 47, 32, 56, 1, C.woodLt);
  rect(g, 47, 36, 56, 1, OUTLINE);
  rect(g, 47, 37, 56, 6, C.woodLt);
  rect(g, 47, 37, 56, 1, C.woodHi);
  rect(g, 47, 40, 56, 1, C.woodMd);
  rect(g, 47, 42, 56, 1, C.woodDk);
  if (left === 'umbrella') {
    // kapalı şemsiye: banka çapraz yaslanmış
    for (let k = 0; k < 17; k++) {
      const w = k < 3 ? 1 : k < 6 ? 3 : 4;
      rect(g, 90 - Math.floor(k / 3), 27 + k, w, 1, k < 3 ? C.gray : C.maroon);
      if (k > 3) put(g, 90 - Math.floor(k / 3), 27 + k, C.red);
    }
    rect(g, 91, 25, 4, 1, C.woodDk);
    rect(g, 94, 26, 1, 2, C.woodDk);
  } else {
    rect(g, 78, 35, 18, 5, C.paper);
    rect(g, 78, 39, 18, 1, C.steelLo);
    rect(g, 80, 36, 6, 2, C.gray);
    for (const y of [36, 38]) rect(g, 88, y, 6, 1, C.steelLo);
  }
  return outline(g);
}

/** Turnike sırası (112×32): beş kabin, dört kollu geçit; tek bitişik parça. Üçü yeşil, biri kırmızı. */
function gates(): Grid {
  const g = grid(112, 32);
  for (let k = 0; k < 4; k++) {
    const x = 15 + k * 24,
      red = k === 2;
    // geçitteki kollar
    rect(g, x, 12, 10, 2, C.steelHi);
    rect(g, x, 14, 10, 1, C.gray);
    for (let j = 0; j < 9; j++)
      rect(g, x + Math.floor(j * 0.7), 15 + j, 3, 1, j % 4 === 3 ? C.gray : C.steelLo);
    rect(g, x, 27, 10, 3, red ? C.maroon : C.teal);
    rect(g, x + 2, 28, 6, 1, red ? C.red : C.mint);
  }
  for (let k = 0; k < 5; k++) {
    const x = 1 + k * 24;
    slab(g, x, 1, 14, 30, C.steelLo, C.steelHi, C.gray);
    rect(g, x + 1, 2, 12, 9, C.steel);
    rect(g, x, 11, 14, 1, C.gray);
    rect(g, x + 1, 12, 12, 17, C.teal);
    rect(g, x + 1, 12, 1, 17, C.moss);
    rect(g, x + 1, 16, 12, 2, C.tape);
    rect(g, x + 1, 29, 12, 2, C.char);
    if (k === 4) continue;
    // kart gözü ve ışık
    rect(g, x + 3, 3, 8, 6, C.night);
    rect(g, x + 4, 4, 6, 4, k === 2 ? C.maroon : C.teal);
    rect(g, x + 5, 5, 4, 2, k === 2 ? C.red : C.mint);
    rect(g, x + 4, 21, 6, 4, C.night);
    rect(g, x + 5, 22, 4, 1, C.cyan);
  }
  return outline(g);
}

/** Simit tezgâhı (48×48): krem-yeşil çizgili tente, camlı vitrin, tepsi tepsi simit, iki teker. */
function simit(): Grid {
  const g = grid(48, 48);
  for (const x of [5, 40]) rect(g, x, 12, 3, 18, C.steelLo);
  // vitrin
  rect(g, 3, 20, 42, 14, C.gray);
  rect(g, 4, 20, 40, 12, C.umber);
  for (const [y, n] of [
    [21, 5],
    [27, 5],
  ])
    for (let k = 0; k < n; k++) {
      const x = 5 + k * 8;
      rect(g, x, y, 7, 5, C.tea);
      round(g, x, y, 7, 5);
      rect(g, x + 1, y, 5, 1, C.woodHi);
      rect(g, x + 2, y + 2, 3, 1, C.umber);
      rect(g, x + 1, y + 4, 5, 1, C.wood);
      put(g, x + 2, y + 1, C.tape);
      put(g, x + 5, y + 2, C.tape);
    }
  rect(g, 4, 26, 40, 1, C.steelLo);
  for (let j = 0; j < 12; j++) put(g, 38 - j, 20 + j, C.skyHi);
  // gövde
  rect(g, 2, 32, 44, 10, C.wood);
  rect(g, 2, 32, 44, 2, C.woodLt);
  rect(g, 2, 41, 44, 1, C.woodDk);
  for (const x of [13, 24, 35]) rect(g, x, 34, 1, 7, C.woodMd);
  for (const x of [8, 32]) {
    rect(g, x, 38, 8, 9, C.char);
    round(g, x, 38, 8, 9);
    rect(g, x + 2, 40, 4, 5, C.steelLo);
    rect(g, x + 3, 41, 2, 3, C.gray);
  }
  // tente
  for (let k = 0; k < 8; k++) {
    const x = 1 + Math.round(k * 5.75),
      w = Math.round((k + 1) * 5.75) + 1 - x,
      c = k % 2 ? C.tape : C.teal;
    rect(g, x, 3, w, 12, c);
    rect(g, x, 3, w, 1, k % 2 ? C.white : C.moss);
    rect(g, x, 11, w, 1, k % 2 ? '#d6c8a6' : C.deep);
    rect(g, x + 1, 15, w - 2, 2, c);
  }
  return outline(g);
}

/** Üst geçit merdiveni başı (128×64): yukarı giden geniş basamaklar, sarı burunlar, yeşil korkuluk, üstte kiriş. */
function stairs(): Grid {
  const g = grid(128, 64),
    n = 8;
  rect(g, 1, 6, 126, 57, C.char);
  for (let k = 0; k < n; k++) {
    // k = 0 en üst basamak: yukarı çıktıkça daralır ve gölgeye girer
    const y = 13 + k * 6 + Math.floor(k / 4),
      inset = 20 - k,
      tread = k < 2 ? C.gray : k < 4 ? C.steelLo : C.steel;
    rect(g, inset, y, 128 - 2 * inset, 4, tread);
    rect(g, inset, y, 128 - 2 * inset, 1, k < 2 ? C.steelLo : C.steelHi);
    rect(g, inset, y + 3, 128 - 2 * inset, 1, k < 2 ? C.goldDk : C.gold);
    rect(g, inset, y + 4, 128 - 2 * inset, 3, k < 4 ? C.slate : C.gray);
  }
  rect(g, 63, 13, 2, 48, C.gray); // orta tırabzan
  rect(g, 63, 13, 1, 48, C.steelHi);
  // yan duvarlar
  for (let y = 10; y < 63; y++) {
    const w = 18 - Math.floor((y - 10) / 7);
    for (const s of [0, 1]) {
      const at = (x: number) => (s ? 127 - x : x);
      for (let i = 1; i <= w - 1; i++)
        put(g, at(i), y, i === w - 1 ? C.steelLo : i > w - 4 ? C.gray : i === 1 && !s ? C.moss : C.teal);
      for (const i of [4, 5]) put(g, at(i), y, i === 4 ? C.tape : '#d6c8a6');
    }
  }
  // üst kiriş
  rect(g, 1, 1, 126, 11, C.teal);
  rect(g, 1, 1, 126, 1, C.moss);
  rect(g, 1, 9, 126, 2, C.tape);
  rect(g, 1, 11, 126, 1, OUTLINE);
  rect(g, 1, 12, 126, 1, OUTLINE);
  for (const x of [16, 101]) {
    // aşağı ok: buradan inilir
    rect(g, x, 2, 11, 6, C.night);
    for (let j = 0; j < 4; j++) rect(g, x + 2 + j, 3 + j, 7 - 2 * j, 1, C.paper);
  }
  return outline(g);
}

/** Yandan körüklü araç simgesi (18×10): levhalarda yazı yerine. */
const BUS = [
  '.################.',
  '##################',
  '#...#...##...#...#',
  '#...#...##...#...#',
  '##################',
  '########..########',
  '##################',
  '##....######....##',
  '...##........##...',
  '...##........##...',
];
const busIcon = (g: Grid, x: number, y: number, c: string) =>
  BUS.forEach((r, j) => [...r].forEach((q, i) => q === '#' && put(g, x + i, y + j, c)));
/** Lobi tabelası (40×30): araç simgesi, iki yöne ok, altta ∞. */
function sign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.teal, C.moss, C.deep);
  rect(g, 1, 20, 38, 2, C.tape);
  busIcon(g, 11, 6, C.paper);
  chev(g, 4, 7, -1, C.goldHi);
  chev(g, 31, 7, 1, C.goldHi);
  return outline(g);
}
/** Durak direği (24×52): yuvarlak araç levhası, altında ∞ plakası, ince direk, beton ayak. */
function stop(): Grid {
  const g = grid(24, 52);
  rect(g, 11, 20, 3, 28, C.steelLo);
  rect(g, 13, 20, 1, 28, C.gray);
  rect(g, 6, 46, 13, 5, C.gray);
  rect(g, 6, 46, 13, 1, C.steelLo);
  rect(g, 2, 1, 20, 20, C.teal);
  rect(g, 2, 1, 20, 1, C.moss);
  rect(g, 2, 1, 1, 20, C.moss);
  busIcon(g, 3, 6, C.paper);
  rect(g, 2, 21, 20, 1, OUTLINE);
  rect(g, 2, 22, 20, 11, C.paper);
  rect(g, 2, 32, 20, 1, C.steelLo);
  loop(g, 4, 24, C.night);
  return outline(g);
}
/** Dolum kutusu (26×40): eğik ekran, kart gözü, para ağzı; yazı yok. */
function topup(): Grid {
  const g = grid(26, 40);
  slab(g, 1, 1, 24, 37, C.steelLo, C.steelHi, C.gray);
  rect(g, 1, 1, 24, 5, C.teal);
  rect(g, 1, 1, 24, 1, C.moss);
  rect(g, 1, 4, 24, 1, C.tape);
  rect(g, 4, 8, 13, 10, OUTLINE);
  rect(g, 5, 9, 11, 8, C.navy);
  rect(g, 6, 11, 6, 3, C.skyHi); // kart çizimi ve ok
  rect(g, 13, 12, 2, 1, C.mint);
  rect(g, 19, 9, 4, 6, C.night);
  rect(g, 20, 10, 2, 2, C.mint);
  rect(g, 19, 17, 4, 1, C.night);
  rect(g, 4, 21, 18, 6, C.gray);
  rect(g, 5, 22, 16, 3, C.night);
  rect(g, 6, 22, 6, 2, C.tape); // gözde unutulmuş kart
  rect(g, 4, 30, 18, 1, C.gray);
  rect(g, 1, 36, 24, 3, C.char);
  return outline(g);
}
/** Peron bankı (50×20): ahşap lata, çelik ayak. */
function bench(): Grid {
  const g = grid(50, 20);
  for (const x of [6, 41]) rect(g, x, 12, 3, 7, C.gray);
  rect(g, 1, 1, 48, 5, C.wood);
  rect(g, 1, 1, 48, 1, C.woodLt);
  rect(g, 1, 6, 48, 1, OUTLINE);
  rect(g, 1, 7, 48, 6, C.woodLt);
  rect(g, 1, 7, 48, 1, C.woodHi);
  rect(g, 1, 10, 48, 1, C.woodMd);
  rect(g, 1, 12, 48, 1, C.woodDk);
  return outline(g);
}

// ── Kapı ─────────────────────────────────────────────────────────────────────

/**
 * Araç kapısının bir kanadı (dikey gövde, 16×22; hücre 16×16, alttaki 6 satır boş). `top`: ağzın üst hücresi. 0 günlük:
 * kanat kendi ucuna toplanmış, dikmede yeşil ışık. 1 sonuna kadar açık: kanat yok, ışık geniş. 2 kapalı: buzlu cam, kırmızı.
 */
function door(state: 0 | 1 | 2, top: boolean): Grid {
  const g = grid(16, 22),
    row = (j: number) => (top ? j : 15 - j), // j: dikmeden ortaya uzaklık
    bar = (j: number, h: number, x: number, w: number, c: string | null) => {
      for (let k = j; k < j + h; k++) rect(g, x, row(k), w, 1, c);
    };
  if (state === 2) {
    rect(g, 0, 0, 16, 16, OUTLINE);
    rect(g, 1, top ? 0 : 1, 14, 15, C.steelLo);
    rect(g, 1, top ? 0 : 1, 1, 15, C.steelHi);
    rect(g, 4, 2, 8, 12, C.gray);
    rect(g, 5, 3, 6, 10, C.steel);
    for (let y = 4; y < 13; y += 3) rect(g, 5, y, 6, 1, C.white);
    bar(11, 4, 5, 6, OUTLINE); // ortadaki kilit ışığı
    bar(12, 2, 6, 4, C.red);
    put(g, 6, top ? 12 : 2, C.pink);
    return g;
  }
  // eşiğin iki kenarı: noktalı sarı basamak burnu
  for (let y = 0; y < 16; y++) if (y % 4 < 2) for (const x of [0, 15]) put(g, x, y, C.gold);
  const n = state ? 1 : 5;
  bar(0, 2, 1, 14, C.mint);
  bar(0, 1, 1, 14, C.char);
  if (!state) {
    bar(2, n, 2, 12, OUTLINE);
    bar(2, n - 1, 3, 10, C.steelLo);
    bar(3, n - 3, 4, 8, C.skyLo);
    bar(3, n - 3, 4, 2, C.skyHi);
  } else bar(2, 1, 1, 14, C.mint);
  return g;
}

const FRAMES: Record<string, () => Grid> = {
  mb_bus_a_0: () => bus(144, 72),
  mb_bus_b_0: () => bus(80, 168),
  mb_nose_0: nose,
  mb_shelter_a_0: () => shelter('umbrella'),
  mb_shelter_b_0: () => shelter('news'),
  mb_gates_0: gates,
  mb_simit_0: simit,
  mb_stairs_0: stairs,
  mb_seats_a_0: () => seats(1),
  mb_seats_b_0: () => seats(2),
  mb_seats_c_0: () => seats(1, true),
  mb_backrow_0: backRow,
  mb_pole_0: pole,
  mb_stop_0: stop,
  mb_topup_0: topup,
  mb_bench_0: bench,
  mb_sign_0: sign,
};
/** Araç kapısı kareleri (`maps.metrobus.walls` → `mb_door`; `leaves`: üst `_a`, alt `_b` kanat; yalnız dikey gövdede). */
const DOORS: Record<string, () => Grid> = Object.fromEntries(
  ([0, 1, 2] as const).flatMap((s) =>
    (['a', 'b'] as const).map((p) => [`mb_door_v_${p}_${s}`, () => door(s, p === 'a')]),
  ),
);
registerOfficeArt({ ...FRAMES, ...DOORS });
export const METROBUS_DOORS: string[] = Object.keys(DOORS);
/** Metrobüs eşya kareleri. */
export const METROBUS_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** beton karo; kabartma şeridin eni */
const TILE = 40;
const enum M {
  slab,
  paint,
  strip,
  deck,
  step,
}
const RGB = rampRgb([T.slab, T.paint, T.strip, T.deck, T.step]);

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: 40'lık aşınmış beton karo, seyrek kılcal çatlak ve sakız lekesi. */
function base(): Floor {
  if (BASE) return BASE;
  BASE = layFloor(M.paint, (x, y, r) => {
    const gx = x % TILE,
      gy = y % TILE,
      tx = Math.floor(x / TILE),
      ty = Math.floor(y / TILE);
    let l = 3.1 + (h2(tx, ty, 31) - 0.5) * 0.9;
    if (gx === 0 || gy === 0) l -= 1.1;
    else if (gx === 1 || gy === 1) l += 0.5; // karonun ışık alan pahı
    if (r < 0.03) l -= 0.7;
    else if (r > 0.985) l += 0.8;
    return [M.slab, l];
  });
  // aşınma: periyodik gürültü, kenarı nokta nokta dağılır (kamuflaj lekesi gibi durmasın)
  for (let i = 0; i < PK * PK; i++)
    BASE.lvl[i] += (BASE.rough[i] - 0.5) * 0.9 + (h2(i % PK, Math.floor(i / PK), 34) - 0.5) * 0.55;
  // kılcal çatlaklar
  for (const [x0, y0, n, s] of [
    [86, 47, 26, 1],
    [203, 246, 30, 2],
    [290, 130, 22, 3],
  ])
    for (let k = 0, y = y0; k < n; k++) {
      y += h2(k, s, 33) > 0.55 ? 1 : 0;
      add(BASE, x0 + k, y, -1.2);
    }
  return BASE;
}

const each = (p: FloorMark, fn: (x: number, y: number, i: number, X: number, Y: number) => void) => {
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (inB(p.x + x, p.y + y)) fn(x, y, idx(p.x + x, p.y + y), p.x + x, p.y + y);
};

const PAINTERS: Record<string, Painter> = {
  // kabartma uyarı şeridi: soluk sarı bant, iki sıra nokta (8 birimde bir); yer yer aşınmış
  strip: (f, p) =>
    each(p, (x, _y, i, _X, Y) => {
      const b = Y % 8,
        dot = x === 2 || x === 3 || x === 8 || x === 9;
      if (f.wear[i] > 0.86 && !dot) return;
      f.mat[i] = M.strip;
      f.lvl[i] = 3.5 + (f.rough[i] - 0.5) * 0.8;
      if (x === 0 || x === p.w - 1) f.lvl[i] -= 0.8;
      if (dot && b >= 2 && b <= 4) f.lvl[i] = x === 2 || x === 8 ? 6.2 : 5.3;
      if (b === 5 && x >= 2 && x <= 10 && x % 6 >= 2 && x % 6 <= 4) f.lvl[i] = 1.8; // noktanın gölgesi
      if (Y % TILE === 0) f.lvl[i] -= 1;
    }),
  // sabah ışığı karo karo açar: yuvarlak kademe çizgisi (halka) yok
  lamp: (f, p) => {
    const lo = (v: number) => Math.max(1, Math.floor(v / TILE) * TILE),
      hi = (v: number) => Math.min(PK - 1, Math.ceil(v / TILE) * TILE);
    for (let y = lo(p.y); y < hi(p.y + p.h); y++)
      for (let x = lo(p.x); x < hi(p.x + p.w); x++) {
        const cx = (Math.floor(x / TILE) + 0.5) * TILE,
          cy = (Math.floor(y / TILE) + 0.5) * TILE,
          q = Math.hypot((cx - p.x - p.w / 2) / (p.w / 2), (cy - p.y - p.h / 2) / (p.h / 2));
        if (q < 1) f.lvl[idx(x, y)] += 1.3 * (1 - q * q);
      }
  },
  // peron boyasında ∞: hat levhası yerine; çok aşınmış
  loop: (f, p) => {
    const a = p.w / 2 - 4,
      cx = p.x + p.w / 2,
      cy = p.y + p.h / 2,
      on = new Set<number>();
    for (let k = 0; k < 900; k++) {
      const t = (k / 900) * Math.PI * 2,
        d = 1 + Math.sin(t) ** 2,
        x = cx + (a * Math.cos(t)) / d,
        y = cy + (a * 1.15 * Math.sin(t) * Math.cos(t)) / d;
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++)
          if (i * i + j * j <= 9 && inB(Math.floor(x + i), Math.floor(y + j)))
            on.add(idx(Math.floor(x + i), Math.floor(y + j)));
    }
    for (const i of on) stain(f, i % PK, Math.floor(i / PK), M.paint, 0.66);
  },
  // eski su izi: kuru, açık kenarlı leke
  water: (f, p) =>
    each(p, (x, y, i) => {
      const q = Math.hypot((x - p.w / 2) / (p.w / 2), (y - p.h / 2) / (p.h / 2)) + (f.rough[i] - 0.5) * 0.7;
      if (q < 0.7) f.lvl[i] -= 0.8;
      else if (q < 0.8) f.lvl[i] += 0.6;
    }),
  // araç (oda dikdörtgeni): içeride açık gri-yeşil muşamba, orta geçitte iki ince çizgi; dışarıda sağa düşen gölge
  bus: (f, p) => {
    each({ ...p, x: p.x + 16, y: p.y + 16, w: p.w - 32, h: p.h - 32 }, (x, y, i, X, Y) => {
      f.mat[i] = M.deck;
      f.lvl[i] = 3.3 + (h2(X >> 1, Y >> 1, 35) > 0.9 ? 0.8 : 0) - (h2(X, Y, 36) > 0.95 ? 0.8 : 0);
      if (x === 28 || x === p.w - 33 - 28) f.lvl[i] = 5;
      if (y % 48 === 40) f.lvl[i] -= 0.8;
      if (y < 8) f.lvl[i] -= 1.2; // arka duvarın dibi
      if (x < 3) f.lvl[i] -= 0.9;
    });
    for (let y = p.y + 8; y < p.y + p.h; y++)
      for (let x = p.x + p.w; x < p.x + p.w + 6; x++) add(f, x, y, x < p.x + p.w + 4 ? -1.9 : -0.9);
  },
  // körüğün döner tablası: enine oluklar
  joint: (f, p) =>
    each(p, (x, y, i) => {
      f.mat[i] = M.step;
      f.lvl[i] = y === 0 || y === p.h - 1 ? 1 : [3.6, 4.4, 3.2, 1.8][y % 4];
      if (x < 2) f.lvl[i] -= 0.8;
    }),
  // kapı eşiği: oluklu basamak
  step: (f, p) =>
    each(p, (x, y, i) => {
      f.mat[i] = M.step;
      f.lvl[i] = y === 0 || y === p.h - 1 ? 2.2 : x % 3 === 0 ? 3 : 4.4;
    }),
  // düşmüş kart: boya tonunda, dış çizgisiz (eşya sanılmasın)
  card: (f, p) =>
    each(p, (x, y, i) => {
      const e = x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1;
      f.mat[i] = y > 1 && y < 4 ? M.strip : M.paint;
      f.lvl[i] = e && (x === p.w - 1 || y === p.h - 1) ? 0 : y > 1 && y < 4 ? 1 : 5;
    }),
};
/** `office-rooms.json maps.metrobus` içinde geçerli işaret adları. */
export const METROBUS_MARKS: string[] = Object.keys(PAINTERS);

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json metrobus` tonlarındadır. Yönlü işaret yok (ayna aynı). */
export const metrobusFloor = (marks: FloorMark[], bodies: FloorBody[]): Uint8ClampedArray =>
  blockFloor(base(), RGB, marks, bodies, (s) => PAINTERS[s]);
