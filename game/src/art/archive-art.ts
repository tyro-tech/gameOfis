/**
 * Arşiv Bodrumu (kat −2) çizimleri: Survivor'ın dördüncü yeni mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir.
 *
 * - Eşya kareleri (`ar_*`): uzun metal dosya rafı (yatay: dört göz, ön yüzü bize dönük; dikey: sırt sırta, iki sokağa
 *   bakar), kollu kompakt raf, okuma masası (yeşil abajur), camlı evrak bankosu, mühür masası; süsler. Kural
 *   `office-art.ts` ile aynı: 1 px `#15171c`, ışık sol üst, alt orta çapa. Kâğıtta okunur yazı yok (çizgi ve mühür lekesi).
 * - Zemin: `block-floor.ts` motoru. Karosuz, şerit dikişli eski linolyum; blokların arasından geçen, yürünmekten açılmış
 *   yol tabanda kesintisiz sürer. Üstüne varyantın `pads` işaretleri (ampul lekesi, su izi, raf önü aşınması, ray…).
 *   Renk `palette.json archive` rampaları.
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız arşiv haritasında).
 */
import { C, grid, outline, put, rect, registerOfficeArt, round, slab, type Grid } from './office-art';
import {
  PK,
  blockFloor,
  glyphs,
  h2,
  idx,
  inB,
  layFloor,
  noise,
  rampRgb,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.archive;
const GLASS = C.skyLo + '88',
  GLASS_HI = C.skyHi + 'cc';

// ── Klasör, koli, kâğıt ─────────────────────────────────────────────────────

/** Klasör sırtı [ışık, renk, gölge]. */
type Tone = readonly [string, string, string];
const RED: Tone = [C.tea, C.maroon, C.teaDk],
  BLUE: Tone = [C.blue, C.navy, C.ink],
  GREEN: Tone = [C.sage, C.moss, C.teal],
  GOLD: Tone = [C.goldHi, C.mustard, C.goldDk],
  PLUM: Tone = [C.lav, C.plum, C.slate],
  KRAFT: Tone = [C.woodHi, C.woodLt, C.woodDk],
  GRAY: Tone = [C.steelHi, C.steelLo, C.gray];
const TONES: Tone[] = [RED, BLUE, GREEN, GOLD, PLUM, KRAFT, GRAY];
/** Klasörler takım takım durur: renk `n` yerine 2–3'lük grubundan gelir. */
const toneAt = (n: number, seed: number) =>
  TONES[Math.floor(h2(Math.floor(n / 2.6), seed, 41) * TONES.length)];

/** Dik klasör (4×h): sırt, açık etiket, altta halka deliği. */
function binder(g: Grid, x: number, y: number, h: number, t: Tone) {
  rect(g, x, y, 4, h, t[1]);
  rect(g, x, y, 1, h, t[0]);
  rect(g, x + 3, y, 1, h, t[2]);
  rect(g, x + 1, y + 2, 2, 3, C.paper);
  put(g, x + 1, y + h - 2, t[2]);
}
/** Yatık klasör (w×4), üstten bakış: rafın yan yüzü. */
function flat(g: Grid, x: number, y: number, w: number, t: Tone, tag: number) {
  rect(g, x, y, w, 4, t[1]);
  rect(g, x, y, w, 1, t[0]);
  rect(g, x, y + 3, w, 1, t[2]);
  rect(g, x + tag, y + 1, 3, 2, C.paper);
}
/** Kapaklı arşiv kolisi: kraft gövde, kapak, etiket. */
function box(g: Grid, x: number, y: number, w: number, h: number, tag = true) {
  slab(g, x, y, w, h, C.woodLt, C.woodHi, C.woodMd);
  const lid = Math.max(2, Math.round(h * 0.3));
  rect(g, x, y, w, lid, C.woodHi);
  rect(g, x, y + lid, w, 1, C.woodMd);
  if (tag && w > 8) {
    const lw = Math.min(8, w - 6);
    rect(g, x + Math.floor((w - lw) / 2), y + lid + 2, lw, Math.max(2, h - lid - 4), C.paper);
    if (h - lid > 7) rect(g, x + Math.floor((w - lw) / 2) + 1, y + lid + 4, lw - 3, 1, C.gray);
  }
}
/** Yatık kâğıt destesi: sırayla kayan yapraklar. */
function pile(g: Grid, x: number, y: number, w: number, h: number, seed: number) {
  for (let j = 0; j < h; j++) {
    const d = Math.floor(h2(j, seed, 43) * 2);
    rect(g, x + d, y + j, w - 1, 1, j % 2 ? C.steelLo : j ? C.tape : C.white);
  }
}
/** Tek yaprak: iki üç çizgi, istenirse mühür lekesi. Dış çizgi `outline` ile gelir. */
function sheet(g: Grid, x: number, y: number, w: number, h: number, seal = false) {
  rect(g, x, y, w, h, C.paper);
  rect(g, x + w - 1, y + 1, 1, h - 1, C.tape);
  for (let j = 2; j < h - 1; j += 2) rect(g, x + 1, y + j, j % 4 ? w - 3 : w - 5, 1, C.steelLo);
  if (seal) rect(g, x + w - 4, y + h - 3, 2, 2, C.red);
}

/** Raf gözü (21×9 iç boşluk): klasör dizisi, arada boşluk, yatık deste, koli ya da devrilmiş klasör. */
function cell(g: Grid, x: number, y: number, seed: number) {
  rect(g, x, y, 21, 9, C.night);
  rect(g, x, y, 21, 1, C.ink);
  const kind = Math.floor(h2(seed, 7, 45) * 6);
  let cx = x;
  const end = x + 21,
    put4 = (n: number, k0: number) => {
      for (let k = 0; k < n && cx + 4 <= end; k++, cx += 4) {
        const h = h2(k + k0, seed, 46) > 0.7 ? 7 : 8;
        binder(g, cx, y + 9 - h, h, toneAt(k + k0 + seed * 3, seed));
      }
    };
  if (kind === 0) {
    // koli + iki klasör
    box(g, x, y + 2, 12, 7);
    cx = x + 13;
    put4(2, 0);
  } else if (kind === 1) {
    // üç klasör, sonuncusuna yaslanmış eğik klasör
    put4(3, 1);
    const t = toneAt(9 + seed, seed);
    for (let j = 0; j < 8; j++) {
      const X = cx + 1 + Math.floor((7 - j) / 2.4);
      rect(g, X, y + 1 + j, 4, 1, t[1]);
      put(g, X, y + 1 + j, t[0]);
      put(g, X + 3, y + 1 + j, t[2]);
    }
  } else if (kind === 2) {
    // deste + klasörler
    pile(g, x, y + 3, 9, 6, seed);
    cx = x + 9;
    put4(3, 2);
  } else put4(5, seed % 5);
}

/** Rafın tepesi: taşan koliler, desteler, yatık klasörler (`w` boyunca). */
function crown(g: Grid, x: number, y: number, w: number, seed: number) {
  let cx = x + 2,
    k = 0;
  while (cx < x + w - 10) {
    const r = h2(k, seed, 47);
    if (r < 0.4) {
      const bw = 13 + Math.floor(h2(k, seed, 48) * 5),
        bh = 8 + Math.floor(h2(k, seed, 49) * 2);
      if (cx + bw > x + w - 1) break;
      box(g, cx, y + 9 - bh, bw, bh);
      cx += bw + 2;
    } else if (r < 0.75) {
      pile(g, cx, y + 4, 11, 5, seed + k);
      if (r > 0.6) rect(g, cx, y + 3, 11, 1, C.maroon);
      cx += 14;
    } else cx += 9;
    k++;
  }
}

// ── Raflar ──────────────────────────────────────────────────────────────────

/** Gözün kenarından sarkan yaprak; ucu `f` karesinde bir piksel oynar (bodrum esintisi, tek hareket). */
function dangle(g: Grid, x: number, y: number, f: number) {
  rect(g, x, y, 6, 5, C.paper);
  rect(g, x + 1, y + 2, 4, 1, C.steelLo);
  const d = f === 1 ? 1 : 0;
  rect(g, x, y + 5, 6, 1, C.char);
  rect(g, x + d, y + 5, 5, 1, f === 2 ? C.tape : C.paper);
}

/** Uzun raf, yatay (96×48): bitişik dört göz, üç kat klasör; tepede taşan koli ve desteler. */
function shelfH(seed: number, f: number): Grid {
  const g = grid(96, 48);
  // tepe sacı
  rect(g, 1, 6, 94, 5, C.steelLo);
  rect(g, 1, 6, 94, 1, C.steelHi);
  crown(g, 1, 1, 94, seed);
  rect(g, 1, 10, 94, 1, C.steel);
  rect(g, 1, 11, 94, 1, C.gray);
  // katlar
  for (let r = 0; r < 3; r++) {
    const y = 12 + r * 11;
    for (let b = 0; b < 4; b++) cell(g, 3 + b * 23, y, seed * 17 + r * 4 + b);
    rect(g, 1, y + 9, 94, 1, C.steel);
    rect(g, 1, y + 10, 94, 1, C.gray);
  }
  // dikmeler: delikli çelik
  for (let k = 0; k < 5; k++) {
    const x = 1 + k * 23;
    rect(g, x, 11, 2, 34, C.steelLo);
    rect(g, x, 11, 1, 34, C.steelHi);
    for (let y = 14; y < 44; y += 4) put(g, x + 1, y, C.gray);
  }
  rect(g, 1, 45, 94, 2, C.char);
  dangle(g, 10 + (seed % 3) * 23, 21, f);
  dangle(g, 60 - (seed % 2) * 20, 32, (f + 1) % 3);
  return outline(g);
}

/** Uzun raf, dikey (32×96): sırt sırta üç göz, klasörler iki sokağa bakar; önde koridor levhası gibi yan sac. */
function shelfV(seed: number, f: number): Grid {
  const g = grid(32, 96);
  for (let b = 0; b < 3; b++) {
    const y0 = 1 + b * 22;
    rect(g, 1, y0, 30, 22, C.night);
    for (const side of [0, 1])
      for (let k = 0; k < 5; k++) {
        const n = k + b * 5 + side * 20;
        if (h2(n, seed, 51) > 0.9) continue; // boş yer
        const short = h2(n, seed, 52) > 0.7 ? 1 : 0;
        if (side) flat(g, 21, y0 + 2 + k * 4, 10 - short, toneAt(n, seed), 5 - short);
        else flat(g, 1 + short, y0 + 2 + k * 4, 10 - short, toneAt(n, seed), 2);
      }
    // göz arası dikme
    rect(g, 1, y0, 30, 2, C.steelLo);
    rect(g, 1, y0, 30, 1, C.steelHi);
    rect(g, 1, y0 + 1, 30, 1, C.gray);
  }
  // tepe sacı ve üstündekiler
  rect(g, 11, 1, 10, 66, C.steelLo);
  rect(g, 11, 1, 1, 66, C.steelHi);
  rect(g, 20, 1, 1, 66, C.gray);
  rect(g, 11, 1, 10, 1, C.white);
  for (let k = 0; k < 4; k++) {
    const y = 4 + k * 16,
      r = h2(k, seed, 53);
    if (r < 0.45) box(g, 11, y, 10, 11, false);
    else if (r < 0.8) pile(g, 12, y + 2, 8, 6, seed + k);
  }
  // yan sac: iki dikme, kart yuvası, renk sekmesi
  rect(g, 1, 67, 30, 28, C.steelLo);
  rect(g, 1, 67, 30, 1, C.steelHi);
  rect(g, 1, 68, 1, 27, C.steelHi);
  rect(g, 30, 68, 1, 27, C.gray);
  rect(g, 4, 69, 24, 23, C.steel);
  rect(g, 4, 69, 24, 1, C.gray);
  rect(g, 4, 70, 1, 22, C.gray);
  slab(g, 9, 73, 14, 11, C.paper, C.white, C.tape);
  rect(g, 9, 73, 14, 2, seed % 2 ? C.maroon : C.navy);
  rect(g, 11, 77, 10, 1, C.gray);
  rect(g, 11, 79, 7, 1, C.steelLo);
  rect(g, 11, 81, 9, 1, C.steelLo);
  rect(g, 4, 87, 24, 1, C.steelLo);
  rect(g, 1, 92, 30, 3, C.char);
  // yandan sarkan yaprak
  const y = 12 + (seed % 3) * 22;
  rect(g, 24, y, 6, 7, C.paper);
  rect(g, 25, y + 2, 4, 1, C.steelLo);
  rect(g, 25, y + 4, 3, 1, C.steelLo);
  rect(g, 24, y + 6, 6, 1, f === 1 ? C.tape : f === 2 ? C.steelLo : C.paper);
  return outline(g);
}

/** Kompakt raf (80×48): rayda bitişik dört vagon, her birinde kart ve çevirme kolu. */
function compact(): Grid {
  const g = grid(80, 48);
  for (let k = 0; k < 4; k++) {
    const x = 1 + k * 20,
      w = k === 3 ? 18 : 19;
    // tepe: vagonun içindeki dosyalar görünür
    rect(g, x, 1, w, 10, C.moss);
    rect(g, x, 1, w, 1, C.sage);
    rect(g, x, 1, 1, 10, C.sage);
    rect(g, x + 3, 3, w - 6, 6, C.night);
    for (let j = 0; j < 3; j++) rect(g, x + 3, 3 + j * 2, w - 6, 1, toneAt(j * 3 + k * 7, 5)[1]);
    // ön yüz: emaye sac
    slab(g, x, 11, w, 33, C.moss, C.sage, C.teal);
    rect(g, x, 11, w, 1, C.teal);
    rect(g, x + 3, 14, w - 6, 7, C.paper);
    rect(g, x + 3, 14, w - 6, 2, [C.maroon, C.mustard, C.navy, C.maroon][k]);
    rect(g, x + 5, 18, w - 11, 1, C.gray);
    // kol: üç kollu çelik çark
    const cx = x + 9,
      cy = 31;
    for (let y = -7; y <= 7; y++)
      for (let X = -7; X <= 7; X++) {
        const q = Math.hypot(X, y);
        if (q > 7.3) continue;
        const a = ((Math.atan2(y, X) + Math.PI * 2 + 0.5 + k * 0.7) % ((Math.PI * 2) / 3)) - 0.5;
        if (q > 6.4) put(g, cx + X, cy + y, X + y > 3 ? C.teal : C.moss);
        else if (q > 5.2) put(g, cx + X, cy + y, X + y < 1 ? C.steelHi : C.steelLo);
        else if (q < 1.6) put(g, cx + X, cy + y, C.steelHi);
        else if (Math.abs(a) * q < 0.8) put(g, cx + X, cy + y, C.steel);
      }
    rect(g, cx + 4, cy - 6, 3, 3, C.maroon); // kolun topuzu
    put(g, cx + 4, cy - 6, C.tea);
    if (k < 3) rect(g, x + w, 1, 1, 43, C.night); // vagon arası
  }
  rect(g, 1, 44, 78, 1, C.night);
  rect(g, 1, 45, 78, 2, C.char);
  return outline(g);
}

/** Evrak kabul bankosu (80×48): ahşap banko, üç camlı gişe, konuşma deliği, sağda numaratör kutusu. */
function desk(): Grid {
  const g = grid(80, 48);
  // üst kiriş
  rect(g, 1, 1, 78, 4, C.woodMd);
  rect(g, 1, 1, 78, 1, C.woodHi);
  rect(g, 1, 4, 78, 1, C.woodDk);
  // camlar
  for (let k = 0; k < 3; k++) {
    const x = 3 + k * 26;
    rect(g, x, 5, 23, 18, GLASS);
    for (let j = 0; j < 9; j++) {
      put(g, x + 13 - j, 7 + j, GLASS_HI);
      put(g, x + 14 - j, 7 + j, GLASS_HI);
    }
    if (k < 2) {
      // konuşma deliği ve evrak yuvası
      for (let y = -3; y <= 3; y++)
        for (let X = -3; X <= 3; X++) {
          const q = Math.hypot(X, y);
          if (q < 3.5) put(g, x + 11 + X, 12 + y, q > 2.4 ? C.steelHi : (X + y) % 2 ? C.gray : C.steelLo);
        }
      rect(g, x + 5, 20, 13, 3, C.night);
      rect(g, x + 5, 19, 13, 1, C.steelLo);
    }
  }
  for (const x of [1, 26, 52, 76]) {
    rect(g, x, 5, 3, 19, C.woodMd);
    rect(g, x, 5, 1, 19, C.woodHi);
    rect(g, x + 2, 5, 1, 19, C.woodDk);
  }
  // tabla
  rect(g, 1, 23, 78, 5, C.woodLt);
  rect(g, 1, 23, 78, 1, C.woodHi);
  rect(g, 1, 27, 78, 1, C.woodDk);
  sheet(g, 8, 21, 9, 6, true);
  // damga ve ıstampa
  rect(g, 35, 24, 7, 3, C.night);
  rect(g, 36, 24, 5, 1, C.red);
  rect(g, 45, 20, 3, 3, C.maroon);
  rect(g, 44, 23, 5, 3, C.char);
  // numaratör: bordo kutu, dilinden sarkan fiş
  slab(g, 59, 12, 13, 14, C.maroon, C.tea, C.teaDk);
  rect(g, 61, 14, 9, 4, C.night);
  rect(g, 62, 15, 5, 2, C.mint);
  rect(g, 62, 20, 7, 2, C.night);
  rect(g, 63, 21, 5, 6, C.paper);
  rect(g, 64, 23, 3, 1, C.gray);
  // ön yüz: üç tabla göbek
  rect(g, 1, 28, 78, 17, C.wood);
  rect(g, 1, 28, 78, 1, C.night);
  for (let k = 0; k < 3; k++) {
    const x = 4 + k * 25;
    rect(g, x, 31, 22, 11, C.woodMd);
    rect(g, x, 31, 22, 1, C.woodDk);
    rect(g, x, 31, 1, 11, C.woodDk);
    rect(g, x + 1, 41, 21, 1, C.woodLt);
  }
  rect(g, 1, 29, 1, 16, C.woodLt);
  rect(g, 78, 29, 1, 16, C.woodDk);
  rect(g, 1, 45, 78, 2, C.char);
  return outline(g);
}

/** Okuma masası (64×32): ahşap masa, yeşil abajur ve altındaki ışık, açık dosya, klasör destesi. */
function table(): Grid {
  const g = grid(64, 32);
  rect(g, 1, 11, 62, 12, C.woodLt);
  rect(g, 1, 11, 62, 1, C.woodHi);
  rect(g, 1, 11, 1, 12, C.woodHi);
  for (const [x, y, w] of [
    [4, 20, 12],
    [42, 13, 10],
    [30, 21, 14],
  ])
    rect(g, x, y, w, 1, C.wood);
  // abajurun ışığı masada
  for (let y = 0; y < 8; y++) {
    const w = [16, 22, 26, 28, 28, 26, 22, 16][y];
    rect(g, 24 - w / 2, 14 + y, w, 1, y > 0 && y < 7 ? C.tape : C.woodHi);
  }
  // açık dosya
  rect(g, 16, 15, 17, 7, C.maroon);
  rect(g, 17, 14, 7, 7, C.paper);
  rect(g, 25, 14, 7, 7, C.paper);
  rect(g, 24, 14, 1, 7, C.steelLo);
  for (const y of [16, 18]) {
    rect(g, 18, y, 5, 1, C.steelLo);
    rect(g, 26, y, 4, 1, C.steelLo);
  }
  rect(g, 29, 19, 2, 2, C.red);
  // abajur: pirinç ayak, yeşil cam
  rect(g, 11, 6, 2, 10, C.goldDk);
  rect(g, 11, 6, 1, 10, C.gold);
  rect(g, 8, 16, 8, 2, C.goldDk);
  rect(g, 8, 16, 8, 1, C.gold);
  rect(g, 6, 1, 14, 6, C.green);
  round(g, 6, 1, 14, 6);
  put(g, 7, 1, null);
  put(g, 18, 1, null);
  rect(g, 8, 2, 8, 1, C.mint);
  rect(g, 6, 5, 14, 1, C.teal);
  rect(g, 7, 6, 12, 1, C.goldHi);
  // klasör destesi
  for (const [k, t] of [RED, GOLD, BLUE].entries()) {
    rect(g, 43 + (k % 2), 15 - k * 3, 15, 3, t[1]);
    rect(g, 43 + (k % 2), 15 - k * 3, 15, 1, t[0]);
    rect(g, 46 + (k % 2), 16 - k * 3, 4, 1, C.paper);
  }
  rect(g, 43, 18, 16, 1, C.woodDk);
  // kasnak ve ayaklar
  rect(g, 1, 23, 62, 4, C.woodMd);
  rect(g, 1, 23, 62, 1, C.woodDk);
  rect(g, 27, 24, 10, 2, C.wood);
  rect(g, 31, 24, 2, 1, C.gold);
  for (const x of [1, 59]) rect(g, x, 27, 4, 4, C.woodDk);
  rect(g, 5, 27, 54, 2, C.night);
  return outline(g);
}

/** Mühür masası (48×32): koyu ahşap, ortada büyük mühür, ıstampa, sırada bekleyen evrak. */
function seal(): Grid {
  const g = grid(48, 32);
  rect(g, 1, 8, 46, 13, C.wood);
  rect(g, 1, 8, 46, 1, C.woodHi);
  rect(g, 1, 8, 1, 13, C.woodHi);
  // yeşil sümen
  rect(g, 13, 10, 20, 10, C.teal);
  rect(g, 13, 10, 20, 1, C.moss);
  sheet(g, 15, 11, 9, 8);
  rect(g, 19, 14, 4, 4, C.red);
  round(g, 19, 14, 4, 4);
  // mühür: topuz sap, pirinç bilezik, kauçuk
  rect(g, 27, 2, 5, 5, C.maroon);
  round(g, 27, 2, 5, 5);
  put(g, 28, 3, C.tea);
  rect(g, 28, 7, 3, 4, C.maroon);
  put(g, 28, 7, C.tea);
  rect(g, 26, 11, 7, 2, C.gold);
  rect(g, 26, 11, 7, 1, C.goldHi);
  rect(g, 25, 13, 9, 4, C.char);
  rect(g, 25, 16, 9, 1, C.red);
  // evrak yığını ve ıstampa
  pile(g, 3, 5, 9, 12, 9);
  rect(g, 36, 11, 9, 6, C.char);
  rect(g, 37, 12, 7, 3, C.red);
  rect(g, 37, 12, 7, 1, C.maroon);
  // ön yüz: çekmeceler
  rect(g, 1, 21, 46, 8, C.woodMd);
  rect(g, 1, 21, 46, 1, C.night);
  for (const x of [3, 18, 33]) {
    rect(g, x, 23, 12, 5, C.wood);
    rect(g, x, 23, 12, 1, C.woodLt);
    rect(g, x + 5, 25, 2, 1, C.goldHi);
  }
  rect(g, 1, 29, 46, 2, C.char);
  return outline(g);
}

// ── Süsler ──────────────────────────────────────────────────────────────────

/** Devrik klasör (32×20): yan yatmış açık klasör, içinden kayan yapraklar. */
function spill(): Grid {
  const g = grid(32, 20);
  // sırt ve kapaklar
  rect(g, 1, 3, 13, 14, C.navy);
  rect(g, 1, 3, 13, 1, C.blue);
  rect(g, 1, 3, 1, 14, C.blue);
  rect(g, 5, 3, 1, 14, C.ink);
  rect(g, 2, 7, 2, 5, C.paper);
  for (const y of [6, 13]) rect(g, 4, y, 4, 1, C.steelHi);
  // kayan yapraklar
  sheet(g, 9, 5, 10, 11);
  sheet(g, 15, 2, 9, 9, true);
  sheet(g, 20, 9, 10, 9);
  return outline(g);
}

/** Koli yığını (38×34): altta iki, üstte bir arşiv kolisi; üsttekinin kapağı aralık. */
function stack(): Grid {
  const g = grid(38, 34);
  box(g, 1, 17, 18, 16);
  box(g, 19, 18, 18, 15);
  rect(g, 18, 18, 1, 15, C.woodDk);
  // üst koli: kapak kaymış, klasör sırtları çıkıyor
  slab(g, 8, 6, 20, 12, C.woodLt, C.woodHi, C.woodMd);
  for (const [k, t] of [RED, GREEN, GOLD].entries()) {
    rect(g, 11 + k * 5, 1 + (k % 2), 4, 6, t[1]);
    rect(g, 11 + k * 5, 1 + (k % 2), 1, 6, t[0]);
  }
  rect(g, 8, 7, 20, 1, C.woodDk);
  rect(g, 12, 10, 11, 5, C.paper);
  rect(g, 13, 12, 7, 1, C.gray);
  return outline(g);
}

/** Dosya el arabası (34×34): iki katlı çelik araba, üstünde klasörler, tek tutamak. */
function cart(): Grid {
  const g = grid(34, 34);
  rect(g, 30, 3, 3, 2, C.maroon);
  rect(g, 30, 5, 1, 24, C.steelLo);
  rect(g, 31, 5, 1, 24, C.gray);
  rect(g, 1, 10, 2, 19, C.steelLo);
  rect(g, 1, 10, 1, 19, C.steelHi);
  rect(g, 3, 13, 27, 14, C.night);
  // üst kat
  for (let k = 0; k < 6; k++) binder(g, 4 + k * 4, 3 + (k === 3 ? 1 : 0), k === 3 ? 8 : 9, toneAt(k + 3, 8));
  rect(g, 1, 12, 30, 2, C.steelLo);
  rect(g, 1, 12, 30, 1, C.steelHi);
  // alt kat
  box(g, 5, 17, 13, 9);
  pile(g, 19, 20, 9, 6, 3);
  rect(g, 1, 26, 30, 2, C.steelLo);
  rect(g, 1, 26, 30, 1, C.steelHi);
  rect(g, 1, 28, 30, 1, C.gray);
  for (const x of [3, 25]) {
    rect(g, x, 29, 4, 4, C.char);
    put(g, x + 1, 30, C.steelLo);
  }
  return outline(g);
}

/** Alçak merdiven (24×30): üç basamaklı ahşap raf merdiveni. */
function steps(): Grid {
  const g = grid(24, 30);
  // yan kirişler aşağı doğru açılır
  for (let y = 2; y < 29; y++) {
    const s = Math.floor(y / 7);
    rect(g, 5 - s, y, 3, 1, C.woodMd);
    put(g, 5 - s, y, C.woodLt);
    rect(g, 16 + s, y, 3, 1, C.woodDk);
    put(g, 16 + s, y, C.woodMd);
  }
  // basamaklar: açık tabla, altında gölge
  for (let k = 0; k < 3; k++) {
    const y = 3 + k * 8,
      x = 5 - k;
    rect(g, x + 2, y + 4, 10 + k * 2, 4, C.night);
    rect(g, x, y, 14 + k * 2, 4, C.woodLt);
    rect(g, x, y, 14 + k * 2, 1, C.woodHi);
    rect(g, x, y + 3, 14 + k * 2, 1, C.wood);
  }
  rect(g, 7, 1, 10, 2, C.woodMd);
  rect(g, 7, 1, 10, 1, C.woodHi);
  return outline(g);
}

/** Tabure (16×18): ahşap oturak, dört ayak. */
function stool(): Grid {
  const g = grid(16, 18);
  rect(g, 2, 1, 12, 7, C.woodLt);
  round(g, 2, 1, 12, 7);
  rect(g, 3, 1, 10, 1, C.woodHi);
  rect(g, 2, 7, 12, 2, C.woodMd);
  for (const x of [3, 11]) {
    rect(g, x, 9, 2, 8, C.wood);
    rect(g, x + 1, 9, 1, 8, C.woodDk);
  }
  rect(g, 5, 12, 6, 1, C.woodDk);
  return outline(g);
}

/** Dosya dolabı (34×38): iki çekmeceli dolap yan yana; biri açık, içinden dosya sekmeleri görünür. */
function drawer(): Grid {
  const g = grid(34, 38);
  for (const x of [1, 17]) {
    rect(g, x, 6, 16, 5, C.steelLo);
    rect(g, x, 6, 16, 1, C.steelHi);
    slab(g, x, 11, 16, 23, C.gray, C.steelLo, C.slate);
    for (let k = 0; k < 3; k++) {
      rect(g, x + 2, 13 + k * 7, 12, 5, C.steelLo);
      rect(g, x + 2, 13 + k * 7, 12, 1, C.steelHi);
      rect(g, x + 5, 14 + k * 7, 6, 2, C.paper);
      rect(g, x + 6, 17 + k * 7, 4, 1, C.char);
    }
  }
  // açık çekmece: öne çıkmış, içi dosya dolu
  rect(g, 18, 19, 14, 6, C.night);
  for (let k = 0; k < 6; k++) rect(g, 19 + k * 2, 18 + (k % 2), 1, 5, [C.paper, C.mustard, C.moss][k % 3]);
  slab(g, 18, 24, 14, 7, C.steelLo, C.steelHi, C.gray);
  rect(g, 21, 26, 8, 2, C.paper);
  // tepede koli
  box(g, 4, 1, 14, 8);
  rect(g, 1, 34, 32, 3, C.char);
  return outline(g);
}

/** Kat tabelası (40×30): iki ayaklı koyu ahşap levha, yalnız kat numarası. */
function floorSign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.maroon, C.tea, C.teaDk);
  rect(g, 1, 20, 38, 2, C.mustard);
  glyphs('-2', 2, (x, y) => put(g, 9 + x, 4 + y, C.paper));
  return outline(g);
}

const three = (k: string, fn: (f: number) => Grid): Record<string, () => Grid> =>
  Object.fromEntries([0, 1, 2].map((f) => [`${k}_${f}`, () => fn(f)]));
const FRAMES: Record<string, () => Grid> = {
  ...three('ar_shelf_a', (f) => shelfH(1, f)),
  ...three('ar_shelf_b', (f) => shelfH(4, f)),
  ...three('ar_side_a', (f) => shelfV(2, f)),
  ...three('ar_side_b', (f) => shelfV(7, f)),
  ar_compact_0: compact,
  ar_desk_0: desk,
  ar_table_0: table,
  ar_seal_0: seal,
  ar_spill_0: spill,
  ar_stack_0: stack,
  ar_cart_0: cart,
  ar_steps_0: steps,
  ar_stool_0: stool,
  ar_drawer_0: drawer,
  ar_sign_0: floorSign,
};
registerOfficeArt(FRAMES);
/** Arşiv Bodrumu eşya kareleri (kapı ofisin ahşap kapısı). */
export const ARCHIVE_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** linolyum şeridi eni; dikişler 40, 120, 200, 280'de (blok kenarında dikiş yok) */
const STRIP = 80;
const enum M {
  lino,
  path,
  warm,
  stain,
  rug,
  sheet,
  ink,
  metal,
  rubber,
}
const RGB = rampRgb([T.lino, T.path, T.warm, T.stain, T.rug, T.sheet, T.ink, T.metal, T.rubber]);

/** Yürünmüş yolun merkezden uzaklığı (0 orta, 1 kenar): blok kenarındaki koridor boyunca çok hafif kıvrılır. */
function lane(x: number, y: number) {
  const w = (Math.PI * 2) / PK,
    c = Math.sin(y * w) * 5 + Math.sin(y * w * 2 + 1.3) * 2,
    d = Math.abs(((x - c + PK * 1.5) % PK) - PK / 2);
  return d / 34;
}
/** Linolyumun beneği: 2×1 piksellik seyrek açık ve koyu kırıntılar (yönsüz: ahşap damarı sanılmasın). */
function fleck(x: number, y: number) {
  const n = h2((x + (y % 2)) >> 1, y, 62);
  return n > 0.965 ? 1 : n < 0.03 ? -1 : 0;
}
/** Yumuşak kenar: `q` 0.4'e kadar dolu, sonra 2 px'lik dama, dörtte bir ve sekizde bir benek, 1'de biter. */
function soft(x: number, y: number, q: number) {
  if (q >= 1) return false;
  const cx = x >> 1,
    cy = y >> 1;
  if (q > 0.84) return cx % 4 === (cy % 2) * 2 && cy % 2 === 0;
  if (q > 0.68) return cx % 2 === 0 && cy % 2 === 0;
  if (q > 0.52) return (cx + cy) % 2 === 0;
  return q < 0.4 || cx % 2 === 0 || cy % 2 === 0;
}

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: 80'lik şeritler hâlinde eski linolyum ve koridordan geçen aşınmış açık yol. */
function base(): Floor {
  if (BASE) return BASE;
  return (BASE = layFloor(M.metal, (x, y) => {
    const s = Math.floor(((x + STRIP / 2) % PK) / STRIP),
      sx = (x + STRIP / 2) % STRIP,
      cut = s % 2 ? s * 90 - 20 : -9, // iki şeritte bir ek yeri
      worn = soft(x, y, lane(x, y));
    // ton şerit başına tek (kademe sınırı şeridin içinden geçmez); aşınan yer bir kademe açık
    let l = 3 + [0.3, -0.45, 0.45, -0.2][s] + fleck(x, y);
    if (sx === 0 || y === cut) l -= worn ? 1 : 2;
    else if (sx === 1 || y === cut + 1) l += 0.8;
    return [worn ? M.path : M.lino, l];
  }));
}

const bare = (f: Floor, i: number) => f.mat[i] < M.stain;
const each = (p: FloorMark, fn: (x: number, y: number, i: number) => void) => {
  // en dış piksele değmez: blok kenarı bütün varyantlarda aynı kalır
  for (let y = Math.max(1, p.y); y < Math.min(PK - 1, p.y + p.h); y++)
    for (let x = Math.max(1, p.x); x < Math.min(PK - 1, p.x + p.w); x++) fn(x, y, idx(x, y));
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

const PAINTERS: Record<string, Painter> = {
  // tavandaki çıplak ampul: ortası sıcak, kenarı benek benek erir (kademe halkası yok)
  bulb: (f, p) =>
    each(p, (x, y, i) => {
      if (!bare(f, i)) return;
      const q = Math.hypot((x - p.x - p.w / 2) / (p.w / 2), (y - p.y - p.h / 2) / (p.h / 2));
      if (!soft(x, y, q)) return;
      f.lvl[i] = Math.round(f.lvl[i]); // şerit tonu ışığı ikiye bölmesin
      f.mat[i] = M.warm;
    }),
  // eski su izi: dağınık kenarlı soluk leke, kurumuş sınırı kesik kesik koyu
  water: (f, p) =>
    each(p, (x, y, i) => {
      if (!bare(f, i)) return;
      const q =
        Math.hypot((x - p.x - p.w / 2) / (p.w / 2), (y - p.y - p.h / 2) / (p.h / 2)) * 1.4 +
        (noise(x, y, 40, 83) - 0.5) * 0.7 +
        (noise(x, y, 8, 74) - 0.5) * 0.2;
      if (q >= 0.78) return;
      f.mat[i] = M.stain;
      f.lvl[i] = Math.round(f.lvl[i]) + (q > 0.72 && noise(x, y, 16, 75) > 0.4 ? -1 : 0);
    }),
  // raf önünde ya da geçitte aşınmış yol: kenarı ve iki ucu erir, tabandaki yola karışır
  worn: (f, p) => {
    const wide = p.w >= p.h,
      L = wide ? p.w : p.h;
    each(p, (x, y, i) => {
      if (f.mat[i] !== M.lino) return;
      const a = wide ? x - p.x : y - p.y,
        b = wide ? (y - p.y) / p.h : (x - p.x) / p.w,
        end = 1 - Math.min(a, L - a) / 44, // uçta daralmaz, benek benek seyrelir
        rim = Math.abs(b - 0.5 - Math.sin(a / 60) * 0.06) * 2.2;
      if (soft(x, y, Math.max(rim, end))) f.mat[i] = M.path;
    });
  },
  // yere saçılmış yapraklar: düz, dış çizgisiz (mermi ya da eşya sanılmasın); birinde mühür lekesi
  paper: (f, p) => {
    const n = Math.max(2, Math.round((p.w * p.h) / 420));
    for (let k = 0; k < n; k++) {
      const lie = k % 2,
        w = lie ? 11 : 8,
        h = lie ? 8 : 10,
        X = Math.round(p.x + ((k + 0.2 + h2(k, p.x, 77) * 0.6) / n) * (p.w - w)),
        Y = Math.round(p.y + h2(k, p.y, 78) * (p.h - h)),
        tilt = h2(k, p.x + p.y, 79) > 0.5 ? 1 : -1;
      each({ ...p, x: X - 2, y: Y, w: w + 5, h: h + 1 }, (x, y, i) => {
        const j = y - Y,
          u = x - X - Math.round((tilt * (j - h / 2)) / 4); // hafif çarpık durur
        if (u < 0 || j < 0 || u > w || j > h) return;
        if (u === w || j === h) {
          f.lvl[i] -= 1.2; // yaprağın gölgesi
          return;
        }
        f.mat[i] = M.sheet;
        f.lvl[i] = j > 1 && j < h - 1 && j % 2 === 0 && u > 0 && u < w - (j % 4 ? 3 : 1) ? 1 : 4;
        if (k === 1 && u > w - 5 && u < w - 1 && j > h - 5 && j < h - 1) [f.mat[i], f.lvl[i]] = [M.ink, 3];
      });
    }
  },
  // kompakt rafın yere gömülü iki rayı
  rail: (f, p) =>
    each(p, (x, y, i) => {
      const k = y - p.y;
      if (k > 3 && k < p.h - 4) return;
      const j = k > 3 ? k - (p.h - 4) : k;
      f.mat[i] = M.metal;
      f.lvl[i] = [1, 6.4, 4, 1.4][j] - (x % 24 === 0 ? 1.4 : 0);
    }),
  // kapı paspası: tırtıklı lastik
  mat: (f, p) =>
    fill(f, p, M.rubber, (x, y) =>
      x === 0 || y === 0 ? 5.6 : x === p.w - 1 || y === p.h - 1 ? 0.6 : y % 4 === 1 ? 1.6 : 3,
    ),
  // imza odasının solmuş halısı: duvar dibinden içeride iki ince su bordürü
  rug: (f, p) =>
    fill(f, p, M.rug, (x, y, i) => {
      const e = Math.min(x - 10, p.w - 11 - x, y - 18, p.h - 22 - y); // duvar kalınlığı düşülmüş iç kenar
      return 3 + (f.rough[i] - 0.5) * 2 + ((x + y) % 4 === 0 ? 0.5 : 0) - (e === 5 || e === 7 ? 1.4 : 0);
    }),
};
/** `office-rooms.json maps.arsiv` içinde geçerli işaret adları. */
export const ARCHIVE_MARKS: string[] = Object.keys(PAINTERS);

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json archive` tonlarındadır. Yönlü işaret yok (ayna aynı). */
export const archiveFloor = (marks: FloorMark[], bodies: FloorBody[]): Uint8ClampedArray =>
  blockFloor(base(), RGB, marks, bodies, (s) => PAINTERS[s]);
