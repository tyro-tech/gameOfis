/**
 * Yemekhane (kat −1) çizimleri: Survivor'ın ikinci yeni mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir.
 *
 * - Eşya kareleri (`cn_*`): uzun masa (bitişik iki masa + bank, tek küme), servis bankosu, kasa, tepsi iade arabası, süsler.
 *   Kural `office-art.ts` ile aynı: 1 px `#15171c`, ışık sol üst, alt orta çapa. Yazı, marka yok; çöp kovası ve sebil
 *   bilerek yok (kırılabilirle karışır, `loot.json`).
 * - Zemin: `block-floor.ts` motoru. Krem karo, yatay soluk yeşil tepsi yolu, dama bordür; üstüne varyantın `pads`
 *   işaretleri (sıra, ayak izi, sarı şerit, mutfak karosu, lamba havuzu). Renk `palette.json canteen` rampaları.
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız yemekhane haritasında).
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
import {
  PK,
  add,
  arrow,
  blob,
  blockFloor,
  glyphs,
  h2,
  idx,
  inB,
  layFloor,
  noise,
  pool,
  rampRgb,
  stain,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
  type Side,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.canteen;

// ── Masa üstü ───────────────────────────────────────────────────────────────

/** Tepsi 13×8: çelik kenar, tabak, bardak; `food` yoksa boşalmış tabak. */
function tray(g: Grid, x: number, y: number, food?: string) {
  slab(g, x, y, 13, 8, C.gray, C.steelLo, C.slate);
  rect(g, x + 2, y + 2, 6, 4, C.paper);
  round(g, x + 2, y + 2, 6, 4);
  for (const [a, b] of [
    [2, 2],
    [7, 2],
    [2, 5],
    [7, 5],
  ])
    put(g, x + a, y + b, C.steelLo);
  if (food) rect(g, x + 3, y + 3, 4, 2, food);
  else rect(g, x + 4, y + 4, 2, 1, C.tape);
  rect(g, x + 9, y + 2, 2, 2, C.steelHi);
  rect(g, x + 9, y + 5, 3, 1, C.steel);
}
/** Peçetelik 6×6. */
function napkins(g: Grid, x: number, y: number) {
  rect(g, x, y + 2, 6, 4, C.gray);
  rect(g, x, y + 2, 6, 1, C.steelLo);
  rect(g, x + 1, y, 4, 2, C.paper);
}
/** Tuzluk + biberlik 5×4. */
function shakers(g: Grid, x: number, y: number) {
  rect(g, x, y, 2, 4, C.steelHi);
  rect(g, x, y, 2, 1, C.gray);
  rect(g, x + 3, y, 2, 4, C.steelLo);
  rect(g, x + 3, y, 2, 1, C.char);
}
const WOOD_HI = C.woodHi;

/** Uzun masa, yatay (80×32): arkada bank, bitişik iki masa, önde bank. `set` masa üstünü değiştirir. */
function tableH(set: 'a' | 'b' | 'c'): Grid {
  const g = grid(80, 32);
  // arka bank (masanın arkasından taşan oturak)
  for (const x of [4, 43]) {
    rect(g, x, 1, 33, 6, C.moss);
    rect(g, x, 1, 33, 1, C.sage);
    rect(g, x, 5, 33, 2, C.teal);
  }
  rect(g, 37, 3, 6, 4, C.night);
  // tablalar: iki masa, ortada ek yeri
  rect(g, 1, 7, 78, 13, C.woodLt);
  rect(g, 1, 7, 78, 1, WOOD_HI);
  rect(g, 1, 7, 1, 13, WOOD_HI);
  rect(g, 78, 8, 1, 12, C.woodMd);
  for (const [x, y, w] of [
    [6, 10, 11],
    [22, 17, 12],
    [45, 12, 9],
    [61, 17, 12],
  ])
    rect(g, x, y, w, 1, C.wood); // damar
  rect(g, 39, 7, 1, 13, C.woodDk);
  rect(g, 40, 7, 1, 13, WOOD_HI);
  // tabla kenarı + altında gölge
  rect(g, 1, 20, 78, 2, C.woodMd);
  rect(g, 1, 21, 78, 1, C.woodDk);
  rect(g, 2, 22, 76, 2, C.night);
  // ön bank
  for (const x of [4, 43]) {
    rect(g, x, 23, 33, 4, C.moss);
    rect(g, x, 23, 33, 1, C.sage);
    rect(g, x + 32, 24, 1, 3, C.teal);
    rect(g, x, 27, 33, 2, C.teal);
    for (const k of [2, 27]) rect(g, x + k, 29, 4, 2, C.char);
    rect(g, x + 6, 29, 21, 1, C.night);
  }
  rect(g, 37, 24, 6, 4, C.night);
  if (set === 'a') {
    tray(g, 6, 9, C.sage);
    tray(g, 23, 10, C.tea);
    napkins(g, 46, 10);
    tray(g, 61, 9, C.woodMd);
  } else if (set === 'b') {
    napkins(g, 10, 9);
    tray(g, 22, 10);
    shakers(g, 48, 11);
    tray(g, 60, 10, C.sage);
  } else {
    tray(g, 7, 10, C.woodMd);
    shakers(g, 28, 11);
    tray(g, 44, 9, C.tea);
    tray(g, 61, 10);
  }
  return outline(g);
}

/** Uzun masa, dikey (32×80): iki yanda bank, uç yüzü bize dönük. */
function tableV(): Grid {
  const g = grid(32, 80);
  for (const x of [1, 26]) {
    for (const y of [4, 40]) {
      rect(g, x, y, 5, 32, C.moss);
      rect(g, x, y, 5, 1, C.sage);
      rect(g, x, y, 1, 32, C.sage);
      rect(g, x + 4, y + 1, 1, 31, C.teal);
    }
    rect(g, x, 72, 5, 3, C.teal);
    rect(g, x + 1, 75, 3, 2, C.char);
  }
  rect(g, 6, 5, 20, 70, C.night);
  rect(g, 7, 1, 18, 71, C.woodLt);
  rect(g, 7, 1, 18, 1, WOOD_HI);
  rect(g, 7, 1, 1, 71, WOOD_HI);
  rect(g, 24, 2, 1, 70, C.woodMd);
  for (const [x, y, h] of [
    [11, 6, 13],
    [20, 24, 15],
    [13, 46, 11],
    [21, 56, 12],
  ])
    rect(g, x, y, 1, h, C.wood);
  rect(g, 7, 36, 18, 1, C.woodDk);
  rect(g, 7, 37, 18, 1, WOOD_HI);
  rect(g, 7, 72, 18, 3, C.woodMd);
  rect(g, 7, 74, 18, 1, C.woodDk);
  rect(g, 8, 75, 3, 4, C.char);
  rect(g, 21, 75, 3, 4, C.char);
  rect(g, 11, 75, 10, 2, C.night);
  tray(g, 9, 8, C.tea);
  tray(g, 10, 24);
  napkins(g, 13, 41);
  tray(g, 9, 58, C.sage);
  return outline(g);
}

/** Servis bankosu (96×32): arkada ısıtma lambaları, dört küvet (buhar `n` ile oynar), tepsi rayı, çelik ön yüz. */
function counter(n: number): Grid {
  const g = grid(96, 32);
  // ısıtma kirişi + lambalar
  rect(g, 1, 1, 94, 3, C.steelLo);
  rect(g, 1, 1, 94, 1, C.steelHi);
  rect(g, 1, 4, 94, 13, C.gray);
  rect(g, 1, 4, 94, 2, C.slate);
  for (let k = 0; k < 4; k++) {
    rect(g, 7 + k * 23, 3, 13, 2, C.amber);
    rect(g, 9 + k * 23, 5, 9, 1, C.goldDk);
  }
  // küvetler
  const food = [C.tea, C.moss, C.tape, C.woodMd],
    top = [C.amber, C.sage, C.paper, C.woodLt];
  for (let k = 0; k < 4; k++) {
    const x = 3 + k * 23;
    rect(g, x, 6, 21, 10, C.steelHi);
    rect(g, x + 1, 7, 20, 9, C.steelLo);
    rect(g, x + 2, 8, 17, 7, food[k]);
    rect(g, x + 2, 8, 17, 1, C.char);
    // tepede açık yığın, kenarda ışık
    rect(g, x + 4, 10, 6, 2, top[k]);
    rect(g, x + 5, 9, 3, 1, top[k]);
    rect(g, x + 12, 12, 4, 1, top[k]);
  }
  rect(g, 71, 5, 2, 7, C.char); // kepçe sapı
  rect(g, 70, 11, 4, 2, C.steelHi);
  // ön tezgâh + ön yüz
  rect(g, 1, 16, 94, 3, C.steel);
  rect(g, 1, 16, 94, 1, C.white);
  rect(g, 1, 19, 94, 10, C.steelLo);
  rect(g, 1, 19, 94, 1, C.gray);
  // tepsi rayı: iki boru
  rect(g, 1, 21, 94, 1, C.steelHi);
  rect(g, 1, 22, 94, 1, C.gray);
  rect(g, 1, 24, 94, 1, C.steelHi);
  rect(g, 1, 25, 94, 1, C.gray);
  for (const x of [24, 47, 70]) rect(g, x, 26, 1, 3, C.gray);
  rect(g, 1, 19, 1, 10, C.steelHi);
  rect(g, 94, 20, 1, 9, C.gray);
  rect(g, 1, 29, 94, 2, C.char);
  // buhar: küvet başına yükselip küçülen iki bulut, dış çizgisiz ve yarı saydam
  outline(g);
  for (let k = 0; k < 4; k++)
    for (const at of [0, 1.5]) {
      const rise = (n + at + k * 0.8) % 3, // 0 küvetin üstünde, 3 lambada kaybolur
        w = 6 - Math.floor(rise * 1.4),
        x = 9 + k * 23 + (at ? 7 : 0) + Math.round(Math.sin(rise * 2 + k)),
        y = 11 - Math.round(rise * 3);
      rect(g, x, y, w, 2, C.white + (rise < 1.6 ? 'bb' : '77'));
      rect(g, x + 1, y - 1, Math.max(1, w - 3), 1, C.white + '77');
    }
  return g;
}

/** Kasa (48×32): ahşap tablalı küçük banko, sırtı dönük ekran, çekmece, ön panel. */
function till(): Grid {
  const g = grid(48, 32);
  rect(g, 1, 9, 46, 9, C.woodLt);
  rect(g, 1, 9, 46, 1, WOOD_HI);
  rect(g, 1, 9, 1, 9, WOOD_HI);
  rect(g, 1, 16, 46, 2, C.woodMd);
  // gövde: çelik çerçeve, yeşil panel
  rect(g, 1, 18, 46, 11, C.moss);
  rect(g, 1, 18, 46, 1, C.night);
  rect(g, 3, 20, 42, 7, C.teal);
  rect(g, 3, 20, 42, 1, C.night);
  rect(g, 4, 26, 41, 1, C.sage);
  for (const x of [16, 31]) rect(g, x, 20, 1, 7, C.moss);
  rect(g, 1, 19, 1, 10, C.sage);
  rect(g, 1, 29, 46, 2, C.char);
  // ekran + ayak + çekmece
  slab(g, 13, 1, 17, 10, C.gray, C.steelLo, C.slate);
  rect(g, 15, 3, 13, 6, C.deep);
  rect(g, 16, 4, 6, 1, C.mint);
  rect(g, 16, 6, 9, 1, C.steelLo);
  rect(g, 19, 11, 5, 2, C.char);
  rect(g, 11, 13, 21, 3, C.slate);
  rect(g, 11, 13, 21, 1, C.gray);
  // fiş + kaşıklık
  rect(g, 34, 10, 5, 6, C.paper);
  rect(g, 34, 12, 4, 1, C.steelLo);
  rect(g, 34, 14, 3, 1, C.steelLo);
  tray(g, 1 + 1, 9, undefined);
  return outline(g);
}

/** Tepsi iade arabası (32×48): çelik çerçeve, dört raf, kirli tabaklar ve tepsiler, tekerlek. */
function rack(): Grid {
  const g = grid(32, 48);
  // çerçeve + üst tabla
  rect(g, 3, 6, 26, 38, C.night);
  rect(g, 1, 5, 30, 4, C.steel);
  rect(g, 1, 5, 30, 1, C.white);
  rect(g, 1, 8, 30, 1, C.gray);
  for (const x of [1, 28]) {
    rect(g, x, 9, 3, 35, C.steelLo);
    rect(g, x, 9, 1, 35, C.steelHi);
    rect(g, x + 2, 9, 1, 35, C.gray);
  }
  // üstte kirli kâse yığını ve bardak
  rect(g, 6, 1, 9, 5, C.paper);
  rect(g, 6, 3, 9, 1, C.steelLo);
  rect(g, 7, 1, 7, 1, C.tea);
  rect(g, 19, 2, 3, 4, C.skyLo);
  rect(g, 19, 2, 1, 4, C.skyHi);
  rect(g, 24, 3, 3, 3, C.skyLo);
  // yuvalara sürülmüş tepsiler: kenarı görünür, üstünde artık tabak/bardak
  for (let k = 0; k < 5; k++) {
    const y = 14 + k * 6,
      c = [C.sage, C.tape, C.sage, C.steelLo, C.tape][k],
      d = [C.moss, C.woodLt, C.moss, C.gray, C.woodLt][k];
    rect(g, 4, y, 24, 1, c);
    rect(g, 4, y + 1, 24, 1, d);
    const at = [6, 15, 9, 5, 17][k];
    rect(g, at, y - 2, 8, 2, C.paper);
    rect(g, at + 1, y - 3, 4, 1, [C.tea, C.moss, C.woodMd, C.tea, C.moss][k]);
    if (k !== 1) rect(g, at > 14 ? 7 : 21, y - 3, 3, 3, C.skyLo);
  }
  rect(g, 1, 42, 30, 2, C.gray);
  for (const x of [3, 24]) {
    rect(g, x, 44, 5, 3, C.night);
    put(g, x + 2, 45, C.steelLo);
  }
  return outline(g);
}

// ── Süsler ──────────────────────────────────────────────────────────────────

/** Tepsi yığını (22×26): tekerlekli alçak altlıkta kahverengi tepsiler, en üstteki yüzü görünür. */
function trays(): Grid {
  const g = grid(22, 26);
  // en üst tepsinin yüzü: kalkık kenar, çukur orta
  rect(g, 1, 1, 20, 8, C.wood);
  rect(g, 1, 1, 20, 1, WOOD_HI);
  rect(g, 1, 1, 1, 8, WOOD_HI);
  rect(g, 3, 3, 16, 4, C.woodDk);
  rect(g, 4, 4, 15, 3, C.woodMd);
  // altındaki tepsilerin kenarları
  for (let k = 0; k < 4; k++) {
    rect(g, 1, 9 + k * 2, 20, 1, C.woodDk);
    rect(g, 1, 10 + k * 2, 20, 1, k % 2 ? C.wood : C.woodLt);
  }
  // alçak çelik altlık
  rect(g, 1, 17, 20, 5, C.steelLo);
  rect(g, 1, 17, 20, 1, C.steelHi);
  rect(g, 1, 21, 20, 1, C.gray);
  rect(g, 20, 18, 1, 4, C.gray);
  for (const x of [2, 17]) rect(g, x, 22, 3, 3, C.char);
  return outline(g);
}

/** Islak zemin levhası (16×21): sarı A levha, kayan figür; yazı yok. */
function wetSign(): Grid {
  const g = grid(16, 21);
  for (let y = 1; y < 20; y++) {
    const k = Math.floor((19 - y) / 6);
    rect(g, 1 + k, y, 14 - 2 * k, 1, C.gold);
    put(g, 1 + k, y, C.goldHi);
    put(g, 14 - k, y, C.goldDk);
  }
  rect(g, 5, 1, 6, 1, C.goldHi);
  // figür: baş, kayan gövde, bacaklar
  rect(g, 6, 4, 2, 2, C.char);
  for (const [x, y, w] of [
    [7, 6, 2],
    [6, 7, 4],
    [7, 8, 2],
    [8, 9, 2],
    [7, 10, 4],
    [6, 11, 2],
    [10, 11, 2],
    [5, 12, 2],
  ])
    rect(g, x, y, w, 1, C.char);
  rect(g, 4, 14, 8, 1, C.char);
  rect(g, 5, 17, 6, 2, C.goldDk); // ayak arası gölge
  return outline(g);
}

/** Kaşık-çatal standı (26×28): çelik sehpa, üç göz, saplar yukarıda. */
function cutlery(): Grid {
  const g = grid(26, 28);
  // üç göz: çatal, kaşık, çatal (baş yukarıda, sap gözün içinde)
  for (let k = 0; k < 3; k++) {
    const x = 3 + k * 8;
    if (k === 1) {
      rect(g, x, 1, 5, 6, C.steelLo);
      round(g, x, 1, 5, 6);
      rect(g, x + 1, 2, 2, 3, C.steelHi);
    } else {
      for (const d of [0, 2, 4]) rect(g, x + d, 1, 1, 4, C.steelHi);
      for (const d of [1, 3]) rect(g, x + d, 2, 1, 2, C.slate);
      rect(g, x, 4, 5, 2, C.steelLo);
      rect(g, x + 1, 6, 3, 1, C.steelLo);
    }
    rect(g, x + 1, 7, 3, 4, C.steelLo);
    rect(g, x + 1, 7, 1, 4, C.steelHi);
    rect(g, x - 1, 10, 7, 4, C.gray);
    rect(g, x - 1, 10, 7, 1, C.steel);
  }
  rect(g, 1, 13, 24, 4, C.steel);
  rect(g, 1, 13, 24, 1, C.white);
  rect(g, 1, 17, 24, 7, C.moss);
  rect(g, 1, 17, 24, 1, C.teal);
  rect(g, 1, 18, 1, 6, C.sage);
  rect(g, 4, 19, 18, 3, C.teal);
  rect(g, 2, 24, 3, 3, C.char);
  rect(g, 21, 24, 3, 3, C.char);
  return outline(g);
}

/** Saksı (22×30): krem saksıda geniş yapraklı bitki. */
function plant(): Grid {
  const g = grid(22, 30);
  // taç: üç yaprak kümesi (koyu alt, orta, sol üstten ışık alan uçlar)
  const clump = (cx: number, cy: number, r: number, c: string) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y * 1.3 <= r * r + 1 && (Math.abs(x) + Math.abs(y) < r || (x * 3 + y * 5 + 64) % 3))
          put(g, cx + x, cy + y, c);
  };
  clump(11, 12, 7, C.teal);
  clump(6, 11, 4, C.moss);
  clump(15, 10, 4, C.moss);
  clump(10, 6, 5, C.moss);
  for (const [x, y] of [
    [8, 3],
    [9, 5],
    [6, 4],
    [4, 9],
    [5, 11],
    [3, 11],
    [14, 8],
    [13, 10],
    [16, 9],
    [11, 8],
    [10, 12],
  ]) {
    rect(g, x, y, 2, 1, C.sage);
    put(g, x + 1, y + 1, C.teal);
  }
  rect(g, 10, 17, 2, 3, C.woodDk);
  rect(g, 5, 19, 12, 9, C.tape);
  rect(g, 5, 19, 12, 2, C.paper);
  rect(g, 5, 21, 12, 1, C.woodLt);
  rect(g, 15, 22, 2, 6, C.woodLt);
  rect(g, 6, 27, 10, 1, C.woodMd);
  return outline(g);
}

/** Sıra direkleri (54×20): iki çelik direk, sarkan bordo şerit. */
function rope(): Grid {
  const g = grid(54, 20);
  for (let x = 6; x < 48; x++) {
    const t = (x - 6) / 41,
      y = 5 + Math.round(Math.sin(t * Math.PI) * 5);
    rect(g, x, y, 1, 2, C.maroon);
  }
  for (const x of [3, 47]) {
    rect(g, x, 2, 4, 14, C.steelLo);
    rect(g, x, 2, 1, 14, C.steelHi);
    rect(g, x + 3, 3, 1, 13, C.gray);
    rect(g, x - 1, 1, 6, 2, C.steel);
    rect(g, x - 2, 16, 8, 3, C.gray);
    rect(g, x - 2, 16, 8, 1, C.steelLo);
  }
  return outline(g);
}

/** Mutfak ocağı (50×34): çelik ocak, iki tencere, davlumbaz ışığı yok; yazısız. */
function stove(): Grid {
  const g = grid(50, 34);
  rect(g, 1, 9, 48, 8, C.gray);
  rect(g, 1, 9, 48, 1, C.steelHi);
  rect(g, 1, 17, 48, 14, C.steelLo);
  rect(g, 1, 17, 48, 1, C.steelHi);
  rect(g, 48, 18, 1, 13, C.gray);
  rect(g, 4, 22, 19, 7, C.slate);
  rect(g, 27, 22, 19, 7, C.slate);
  rect(g, 5, 23, 17, 1, C.char);
  rect(g, 28, 23, 17, 1, C.char);
  for (let x = 5; x < 46; x += 6) rect(g, x, 19, 2, 2, C.char);
  rect(g, 1, 31, 48, 2, C.char);
  // tencereler
  for (const [x, w, top] of [
    [4, 18, C.tea],
    [28, 16, C.sage],
  ] as const) {
    rect(g, x, 4, w, 10, C.steelLo);
    rect(g, x, 4, 2, 10, C.steelHi);
    rect(g, x + w - 2, 5, 2, 9, C.gray);
    rect(g, x, 1, w, 4, C.steel);
    round(g, x, 1, w, 4);
    rect(g, x + 2, 2, w - 4, 2, top);
    rect(g, x - 2, 7, 2, 2, C.char);
    rect(g, x + w, 7, 2, 2, C.char);
  }
  return outline(g);
}

/** Buzdolabı (28×44): iki kapılı çelik dolap. */
function fridge(): Grid {
  const g = grid(28, 44);
  rect(g, 1, 1, 26, 6, C.steel);
  rect(g, 1, 1, 26, 1, C.white);
  rect(g, 1, 7, 26, 33, C.steelLo);
  rect(g, 1, 7, 26, 1, C.gray);
  rect(g, 1, 8, 1, 32, C.steelHi);
  rect(g, 26, 8, 1, 32, C.gray);
  rect(g, 13, 8, 1, 32, C.gray);
  rect(g, 14, 8, 1, 32, C.steelHi);
  for (const x of [11, 16]) rect(g, x, 18, 1, 9, C.char);
  rect(g, 4, 11, 6, 3, C.deep);
  rect(g, 5, 12, 3, 1, C.mint);
  rect(g, 1, 40, 26, 3, C.char);
  return outline(g);
}

/** Hazırlık tezgâhı (44×28): kesme tahtası, kova. */
function prep(): Grid {
  const g = grid(44, 28);
  rect(g, 1, 3, 42, 11, C.steel);
  rect(g, 1, 3, 42, 1, C.white);
  rect(g, 1, 14, 42, 2, C.gray);
  rect(g, 1, 16, 42, 9, C.slate);
  rect(g, 3, 20, 38, 2, C.steelLo);
  for (const x of [1, 40]) rect(g, x, 16, 3, 11, C.steelLo);
  rect(g, 6, 5, 16, 7, C.woodLt);
  rect(g, 6, 5, 16, 1, WOOD_HI);
  rect(g, 9, 7, 5, 3, C.moss);
  rect(g, 16, 7, 1, 4, C.steelHi);
  rect(g, 28, 1, 10, 9, C.steelLo);
  rect(g, 28, 1, 10, 3, C.gray);
  rect(g, 29, 2, 8, 1, C.tape);
  return outline(g);
}

/** Kat tabelası (40×30): iki ayaklı yeşil levha, yalnız kat numarası. */
function floorSign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.teal, C.sage, C.night);
  rect(g, 1, 20, 38, 2, C.tape);
  glyphs('-1', 2, (x, y) => put(g, 9 + x, 4 + y, C.paper));
  return outline(g);
}

// ── Mutfak çarpma kapısı ────────────────────────────────────────────────────

/** Çarpma kapı, yatay duvarda (ew) 16×22: çelik kanat, yuvarlak cam, altta tekmelik. Ölçü `door_h` ile aynı. */
function swingH(open: boolean): Grid {
  const g = wallPiece(arms('ew'), false);
  rect(g, 2, 6, 12, 15, OUTLINE);
  if (open) {
    rect(g, 3, 7, 10, 13, null);
    rect(g, 11, 7, 2, 13, C.steelHi);
    rect(g, 12, 7, 1, 13, C.gray);
    rect(g, 3, 7, 8, 1, C.slate);
    return g;
  }
  slab(g, 3, 7, 10, 13, C.steelLo, C.steelHi, C.gray);
  rect(g, 6, 8, 4, 5, C.gray);
  rect(g, 6, 9, 4, 3, C.skyLo);
  rect(g, 7, 8, 2, 5, C.skyLo);
  put(g, 7, 9, C.skyHi);
  rect(g, 4, 16, 8, 3, C.gray);
  rect(g, 4, 16, 8, 1, C.steel);
  return g;
}
/** Çarpma kapı, dikey duvarda (ns) 16×22. */
function swingV(open: boolean): Grid {
  const g = wallPiece(arms('ns'), false);
  if (!open) {
    rect(g, 6, 2, 4, 12, C.steelLo);
    rect(g, 6, 2, 1, 12, C.steelHi);
    rect(g, 9, 2, 1, 12, C.gray);
    for (const y of [1, 14]) rect(g, 6, y, 4, 1, OUTLINE);
    rect(g, 7, 5, 2, 3, C.skyLo);
    return g;
  }
  rect(g, 5, 2, 6, 12, null);
  for (const y of [1, 14]) rect(g, 5, y, 6, 1, OUTLINE);
  rect(g, 10, 0, 6, 4, OUTLINE);
  rect(g, 11, 1, 4, 2, C.steelLo);
  rect(g, 11, 1, 4, 1, C.steelHi);
  return g;
}

const FRAMES: Record<string, () => Grid> = {
  cn_table_a_0: () => tableH('a'),
  cn_table_b_0: () => tableH('b'),
  cn_table_c_0: () => tableH('c'),
  cn_table_v_0: tableV,
  cn_counter_0: () => counter(0),
  cn_counter_1: () => counter(1),
  cn_counter_2: () => counter(2),
  cn_till_0: till,
  cn_rack_0: rack,
  cn_trays_0: trays,
  cn_wet_0: wetSign,
  cn_cutlery_0: cutlery,
  cn_plant_0: plant,
  cn_rope_0: rope,
  cn_stove_0: stove,
  cn_fridge_0: fridge,
  cn_prep_0: prep,
  cn_sign_0: floorSign,
};
/** Mutfak kapısı kareleri (`maps.yemekhane.walls` → `cn_door`): `_0` kapalı, `_1` açık. */
const DOORS: Record<string, () => Grid> = {
  cn_door_h_0: () => swingH(false),
  cn_door_h_1: () => swingH(true),
  cn_door_v_0: () => swingV(false),
  cn_door_v_1: () => swingV(true),
};
registerOfficeArt({ ...FRAMES, ...DOORS });
export const CANTEEN_DOORS: string[] = Object.keys(DOORS);
/** Yemekhane eşya kareleri. */
export const CANTEEN_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** karo kenarı; derz ızgarası tepsi yolunun kenarına oturur (yol yarısı 30 = 1,5 karo) */
const TILE = 20,
  LANE = 30;
const enum M {
  cream,
  sage,
  steel,
  line,
  yellow,
  dark,
  wet,
}
const RGB = rampRgb([T.cream, T.sage, T.steel, T.line, T.yellow, T.dark, T.wet]);

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: krem karo, dama bordürlü yeşil tepsi yolu, yol ortasında kesik sıra çizgisi. */
function base(): Floor {
  if (BASE) return BASE;
  const f = layFloor(M.line, (x, y, r) => {
    const ey = Math.min(y, PK - 1 - y),
      lane = ey < LANE,
      gx = (x + 10) % TILE,
      gy = (y + 10) % TILE,
      tx = Math.floor((x + 10) / TILE) % (PK / TILE),
      ty = Math.floor((y + 10) / TILE) % (PK / TILE),
      // dama bordür: yolun iki kıyısında 10'luk kareler
      edge = ey >= LANE && ey < LANE + 10,
      check = edge && ((x + 10) / 10) % 2 < 1 === y < PK / 2;
    let l = 3 + (noise(x, y, 80, 1) - 0.5) * 0.45;
    l += (h2(tx, ty, 9) - 0.5) * 1.1; // karo tonu
    if (gx === 0 || gy === 0) l -= 1.35;
    else if (gx === 1 || gy === 1) l += 0.55;
    if (edge && (x + 10) % 10 === 0) l -= 0.8;
    if (r < 0.0016) l -= 0.9;
    return [lane || check ? M.sage : M.cream, l];
  });
  // sıra çizgisi: blok sınırında, iki bloğa birer piksel
  for (let x = 0; x < PK; x++)
    if (x % 20 >= 4 && x % 20 < 16)
      for (const y of [0, PK - 1]) {
        f.mat[idx(x, y)] = M.line;
        f.lvl[idx(x, y)] = 3;
      }
  return (BASE = f);
}

/** Bir çift ayak izi: `along` yürüyüş boyunca, `side` sağ/sol. */
const FOOT = ['.##.', '####', '####', '.##.', '....', '.##.', '.##.'];
const steps =
  (dir: Side): Painter =>
  (f, p) => {
    const vert = dir === 'n' || dir === 's',
      L = vert ? p.h : p.w,
      W = vert ? p.w : p.h,
      n = Math.floor(L / 11);
    for (let k = 0; k < n; k++)
      FOOT.forEach((row, d) =>
        [...row].forEach((c, s) => {
          if (c !== '#') return;
          const a = k * 11 + d,
            b = (k % 2 ? W - 5 : 1) + s;
          if (dir === 'n') stain(f, p.x + b, p.y + a, M.line, 0.82);
          else if (dir === 's') stain(f, p.x + b, p.y + p.h - 1 - a, M.line, 0.82);
          else if (dir === 'w') stain(f, p.x + a, p.y + b, M.line, 0.82);
          else stain(f, p.x + p.w - 1 - a, p.y + b, M.line, 0.82);
        }),
      );
  };
/** Sıra yolu: iki yanda çizgi, içinde ayak izleri. */
const queue =
  (dir: Side): Painter =>
  (f, p) => {
    const vert = dir === 'n' || dir === 's';
    for (let a = 0; a < (vert ? p.h : p.w); a++)
      for (const o of [0, 1, (vert ? p.w : p.h) - 2, (vert ? p.w : p.h) - 1])
        if (vert) stain(f, p.x + o, p.y + a, M.line, 0.86);
        else stain(f, p.x + a, p.y + o, M.line, 0.86);
    steps(dir)(
      f,
      vert ? { ...p, x: p.x + 4, w: p.w - 8, y: p.y + 4, h: p.h - 8 } : { ...p, x: p.x + 4, w: p.w - 8, y: p.y + 4, h: p.h - 8 }, // prettier-ignore
    );
  };
const fill = (f: Floor, p: FloorMark, m: M, lvl: (x: number, y: number, i: number) => number) => {
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (!inB(p.x + x, p.y + y)) continue;
      const i = idx(p.x + x, p.y + y);
      f.mat[i] = m;
      f.lvl[i] = lvl(x, y, i);
    }
};
/** Çatal + kaşık (17×26), yer karosu kakması. */
const FORK = [
  '#.#.#......###...',
  '#.#.#.....#####..',
  '#.#.#.....#####..',
  '#.#.#.....#####..',
  '#.#.#.....#####..',
  '#####.....#####..',
  '#####......###...',
  '.###.......###...',
  '.###........#....',
  ...Array.from({ length: 9 }, () => '..#.........#....'),
  ...Array.from({ length: 8 }, () => '.###.......###...'),
];

const PAINTERS: Record<string, Painter> = {
  lamp: pool(3.4),
  'steps-n': steps('n'),
  'steps-s': steps('s'),
  'steps-e': steps('e'),
  'steps-w': steps('w'),
  'queue-n': queue('n'),
  'queue-s': queue('s'),
  'queue-e': queue('e'),
  'queue-w': queue('w'),
  'arrow-n': arrow('n', M.line),
  'arrow-s': arrow('s', M.line),
  'arrow-e': arrow('e', M.line),
  'arrow-w': arrow('w', M.line),
  // sarı kaygan zemin şeridi: sarı-koyu 45° bant
  strip: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) stain(f, p.x + x, p.y + y, (x + y) % 10 < 6 ? M.yellow : M.dark, 0.86);
  },
  // mutfak zemini: 10'luk çelik gri karo, koyu derz
  steel: (f, p) =>
    fill(f, p, M.steel, (x, y, i) => {
      const gx = (p.x + x) % 10,
        gy = (p.y + y) % 10,
        d = gx === 0 || gy === 0 ? -2.6 : gx === 1 || gy === 1 ? 0.6 : 0;
      return (
        3.6 + d + (h2(Math.floor((p.x + x) / 10), Math.floor((p.y + y) / 10), 12) - 0.5) + (f.rough[i] - 0.5)
      );
    }),
  // kauçuk paspas: koyu, tırtıklı, açık kenar
  mat: (f, p) =>
    fill(f, p, M.dark, (x, y) =>
      x === 0 || y === 0 ? 5.5 : x === p.w - 1 || y === p.h - 1 ? 0.6 : y % 4 === 1 ? 1.4 : 3,
    ),
  // yer süzgeci
  drain: (f, p) =>
    fill(f, p, M.dark, (x, y) =>
      x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1 ? 5 : x % 3 === 0 ? 4 : 0,
    ),
  // ıslak zemin: parlak kenarlı su izi
  wet: (f, p) => {
    const cx = p.x + p.w / 2,
      cy = p.y + p.h / 2;
    for (let y = p.y; y < p.y + p.h; y++)
      for (let x = p.x; x < p.x + p.w; x++) {
        if (!inB(x, y)) continue;
        const i = idx(x, y),
          q = Math.hypot((x - cx) / (p.w / 2), (y - cy) / (p.h / 2)) + (f.rough[i] - 0.5) * 0.8;
        if (q >= 0.9) continue;
        f.mat[i] = M.wet;
        f.lvl[i] += q > 0.78 ? -1.6 : (x + y * 2) % 37 < 4 && q < 0.6 ? 2.6 : 0.2;
      }
  },
  // çorba damlası
  spill: (f, p) => blob(f, p.x + p.w / 2, p.y + p.h / 2, p.w / 2, -1.4),
  // çatal-kaşık kakması (2×), lobi ve açık alan
  cutlery: (f, p) =>
    FORK.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '#') return;
        for (let k = 0; k < 4; k++) stain(f, p.x + x * 2 + (k & 1), p.y + y * 2 + (k >> 1), M.line, 0.88);
      }),
    ),
  // masa altı ayak izi: sık oturulan yerde hafif koyuluk
  worn: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const e = Math.min(x, y, p.w - 1 - x, p.h - 1 - y);
        add(f, p.x + x, p.y + y, -0.5 * Math.min(1, e / 8));
      }
  },
};
/** `office-rooms.json maps.yemekhane` içinde geçerli işaret adları. */
export const CANTEEN_MARKS: string[] = Object.keys(PAINTERS);
/** Aynalı blokta doğu/batı yönlü işaret döner (sıra hep bankoya, kasaya yürür). */
export const canteenMark = (style: string, mirror: boolean) =>
  mirror ? style.replace(/-([ew])$/, (_, d) => (d === 'e' ? '-w' : '-e')) : style;

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json canteen` tonlarındadır. */
export const canteenFloor = (marks: FloorMark[], bodies: FloorBody[], mirror: boolean): Uint8ClampedArray =>
  blockFloor(base(), RGB, marks, bodies, (s) => PAINTERS[canteenMark(s, mirror)]);
