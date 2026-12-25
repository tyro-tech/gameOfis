/**
 * Çatı terası çizimleri: Survivor'ın tek açık hava, tek gündüz mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir.
 *
 * Kırmızı çizgi (Cenk 2026-12-17): çatının kenarı hiç görünmez. Korkuluk, boşluk, şehir, şaft, sarkan nesne yok; zemin
 * her yerde sağlam, dünya sonsuz bir teknik teras.
 *
 * - Eşya kareleri (`ct_*`): asansör makine dairesi, ikili ve üçlü klima (pervane 3 kare), güneş paneli, jeneratör ve
 *   boru hattı, dar anten direği, mola şemsiyesi (altında çay masası) ve bank, elektrik panosu; süsler. Kural
 *   `office-art.ts` ile aynı: 1 px `#15171c`, ışık sol üst, alt orta çapa. Yazı yok, tabelada yalnız yukarı ok.
 * - `ct_sicak`, `ct_soguk`: klima kuralının yarı saydam zemin lekeleri (128×104, 3 kare); haritada durmaz, kural koyar.
 * - Zemin: `block-floor.ts` motoru. 64'lük şeritli, güneşte solmuş kaplama; üstüne `pads` işaretleri (çakıl, ahşap deck,
 *   beton servis yolu…). Gündüz hissi sıcak ışık + serin gölge karşıtlığından gelir: kum rengi kaplamada karo karo güneş
 *   lekesi (`sunPatches`); katı eşya ve süs sağ alta tek, net kenarlı, mavi gölge atar (`sunMask`). Renk `palette.json
 *   roof` rampaları; oyunun sabah katmanı hesaba katılmıştır (oradaki not).
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız çatı haritasında).
 */
import { C, grid, outline, put, rect, registerOfficeArt, round, slab, type Grid } from './office-art';
import {
  PK,
  blockFloor,
  h2,
  idx,
  layFloor,
  noise,
  rampRgb,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.roof;
const hex = (r: string[]) => r.map((h) => '#' + h);
/** panel camı (koyu petrol) ve jeneratör sacı (solmuş hardal) */
const P = hex(T.petrol),
  Y = hex(T.ochre);

// ── Klima ───────────────────────────────────────────────────────────────────

/** Üstteki pervane: koyu yuva, üç kanat, göbek; `f` karesi 40° döner (üç karede kendine kapanır). */
function fan(g: Grid, cx: number, cy: number, f: number, a0: number) {
  const third = (Math.PI * 2) / 3;
  for (let y = -11; y <= 11; y++)
    for (let x = -12; x <= 12; x++) {
      const q = Math.hypot(x / 12.2, y / 11.2);
      if (q > 1) continue;
      let c: string = C.char;
      if (q > 0.9)
        c = x + y < 0 ? C.gray : C.steelHi; // yuvanın ağzı: sol üst gölgede, sağ alt ışıkta
      else if (q < 0.2) c = x + y < 0 ? C.white : C.steelLo;
      else {
        const a = Math.atan2(y / 11, x / 12) - (f * third) / 3 - a0 + q * 0.9,
          m = ((a % third) + third) % third;
        if (m < 1.12) c = m < 0.3 ? C.steelLo : C.gray;
      }
      put(g, cx + x, cy + y, c);
    }
}
/** Tek klima modülü (w×48 içinde): üst sac + pervane, önde yatay petekler. */
function acUnit(g: Grid, x: number, w: number, f: number, k: number) {
  slab(g, x, 1, w, 27, C.steel, C.white, C.steelLo);
  fan(g, x + Math.floor(w / 2), 14, f, k * 0.7);
  for (const [a, b] of [
    [2, 3],
    [w - 3, 3],
    [2, 25],
    [w - 3, 25],
  ])
    put(g, x + a, b, C.gray);
  // ön yüz: petek, servis kapağı
  rect(g, x, 28, w, 17, C.steelLo);
  rect(g, x, 28, w, 1, C.steelHi);
  rect(g, x, 28, 1, 17, C.steel);
  rect(g, x + w - 1, 28, 1, 17, C.gray);
  rect(g, x + 3, 31, w - 6, 11, C.slate);
  for (let y = 31; y < 42; y += 2) rect(g, x + 3, y, w - 6, 1, C.steel);
  rect(g, x + 3, 42, w - 6, 1, C.gray);
}
/** Klima grubu (n × 32 en, 48 boy): bitişik `n` modül, ortak ayak; en sağdakinde küçük durum ışığı. */
function ac(n: number, f: number): Grid {
  const W = n * 32,
    g = grid(W, 48);
  for (let k = 0; k < n; k++) {
    const x = k * 32 + (k ? 0 : 1),
      w = 32 - (k ? 0 : 1) - (k === n - 1 ? 1 : 0);
    acUnit(g, x, w, f, k);
    if (k) rect(g, x, 1, 1, 44, C.gray); // modül arası derz
  }
  // servis kapağı ve durum ışığı
  slab(g, W - 12, 31, 8, 11, C.steel, C.steelHi, C.gray);
  rect(g, W - 10, 33, 2, 2, C.mint);
  rect(g, W - 10, 38, 4, 1, C.gray);
  for (let k = 0; k < n * 2; k++) rect(g, 5 + k * 16, 45, 6, 2, C.char);
  return outline(g);
}

// ── Güneş paneli ────────────────────────────────────────────────────────────

/** Güneş paneli sırası (96×32): öne yatık üç modül, koyu petrol hücreler, gök yansıması; altta çelik ayak. */
function solar(): Grid {
  const g = grid(96, 32);
  rect(g, 1, 1, 94, 25, C.steelLo);
  rect(g, 1, 1, 94, 1, C.white);
  rect(g, 1, 25, 94, 1, C.gray);
  for (let m = 0; m < 3; m++) {
    const x0 = 2 + m * 31;
    for (let y = 0; y < 22; y++)
      for (let x = 0; x < 30; x++) {
        // üst kenar göğe yakın: bir ton açık; hücre çizgisi 7×6
        let l = y < 6 ? 4 : y < 14 ? 3 : 2;
        const s = x + y * 1.1 + m * 31; // panelden panele süren yansıma bandı
        if (s > 46 && s < 56) l += 2;
        else if (s > 59 && s < 62) l += 1;
        if (x % 6 === 5 || y % 7 === 6) l -= 1;
        put(g, x0 + x, 3 + y, P[l]);
      }
    if (m) rect(g, x0 - 1, 2, 1, 23, C.steelHi);
  }
  // taşıyıcı: arkada gölge, önde ayaklar
  rect(g, 4, 26, 88, 3, C.char);
  for (const x of [8, 32, 61, 85]) {
    rect(g, x, 26, 3, 4, C.steelLo);
    rect(g, x, 26, 1, 4, C.steelHi);
    rect(g, x - 1, 30, 5, 1, C.gray);
  }
  return outline(g);
}

// ── Jeneratör, boru, anten ──────────────────────────────────────────────────

/** Jeneratör (96×48): hardal kabin, solda radyatör, ortada çift kapak, sağda göstergeli pano; üstte egzoz. */
function generator(): Grid {
  const g = grid(96, 48);
  // tavan sacı
  slab(g, 1, 8, 94, 15, Y[5], Y[7], Y[3]);
  for (const x of [32, 66]) {
    rect(g, x, 9, 1, 13, Y[3]);
    rect(g, x + 1, 9, 1, 13, Y[6]);
  }
  // egzoz bacası: yatık susturucu + kapaklı ağız
  slab(g, 40, 11, 20, 7, C.steelLo, C.steelHi, C.gray);
  round(g, 40, 11, 20, 7);
  rect(g, 40, 11, 1, 1, Y[5]);
  rect(g, 59, 11, 1, 1, Y[5]);
  rect(g, 40, 17, 1, 1, Y[5]);
  rect(g, 59, 17, 1, 1, Y[5]);
  rect(g, 41, 18, 19, 1, Y[3]);
  slab(g, 45, 2, 6, 10, C.gray, C.steelLo, C.slate);
  rect(g, 44, 1, 8, 2, C.steelLo);
  rect(g, 44, 1, 8, 1, C.steelHi);
  // kaldırma halkaları ve soluk leke
  for (const x of [8, 84]) {
    rect(g, x, 13, 4, 3, C.char);
    rect(g, x + 1, 14, 2, 1, Y[5]);
  }
  // ön yüz
  rect(g, 1, 23, 94, 21, Y[4]);
  rect(g, 1, 23, 94, 1, Y[2]);
  rect(g, 1, 24, 1, 20, Y[6]);
  rect(g, 94, 24, 1, 20, Y[2]);
  rect(g, 1, 42, 94, 2, Y[3]);
  // radyatör
  slab(g, 5, 26, 25, 15, C.char, C.slate, C.gray);
  for (let x = 7; x < 28; x += 3) {
    rect(g, x, 28, 1, 11, C.steelLo);
    rect(g, x + 1, 28, 1, 11, C.gray);
  }
  // çift kapak: menteşe ve kol
  for (const x of [34, 50]) {
    slab(g, x, 26, 15, 15, Y[4], Y[6], Y[2]);
    rect(g, x + 3, 29, 9, 1, Y[3]);
    rect(g, x + 3, 31, 9, 1, Y[3]);
    rect(g, x + 3, 33, 9, 1, Y[3]);
  }
  rect(g, 46, 36, 2, 3, C.char);
  rect(g, 51, 36, 2, 3, C.char);
  // pano: iki kadran, düğme, ışık
  slab(g, 69, 26, 22, 15, C.steelLo, C.steelHi, C.gray);
  for (const x of [72, 80]) {
    rect(g, x, 28, 6, 6, C.paper);
    round(g, x, 28, 6, 6);
    put(g, x + 2, 31, C.char);
    put(g, x + 3, 30, C.char);
    put(g, x + 4, 29, C.red);
  }
  rect(g, 72, 37, 2, 2, C.mint);
  rect(g, 76, 37, 2, 2, C.goldHi);
  rect(g, 82, 36, 4, 4, C.maroon);
  rect(g, 83, 36, 2, 2, C.red);
  // kızak
  rect(g, 3, 44, 90, 3, C.char);
  rect(g, 3, 44, 90, 1, C.night);
  return outline(g);
}

/** Boru hattı (64×16): yan yana iki kalın boru, bilezikler, ortada vana çarkı; iki alçak ayak. */
function pipes(): Grid {
  const g = grid(64, 16);
  for (const y of [1, 8]) {
    rect(g, 1, y, 62, 5, C.steelLo);
    rect(g, 1, y, 62, 1, C.steelHi);
    rect(g, 1, y + 1, 62, 1, C.white);
    rect(g, 1, y + 4, 62, 1, C.gray);
    for (const x of [6, 42, 57]) {
      rect(g, x, y, 3, 5, C.steel);
      rect(g, x, y, 1, 5, C.white);
      rect(g, x + 2, y, 1, 5, C.gray);
      rect(g, x, y + 4, 3, 1, C.slate);
    }
  }
  rect(g, 1, 6, 62, 2, C.slate);
  // vana: açık çark, dört kol, pirinç göbek
  for (let y = -5; y <= 5; y++)
    for (let x = -5; x <= 5; x++) {
      const q = Math.hypot(x, y);
      if (q > 5.4) continue;
      if (q > 3.9) put(g, 27 + x, 7 + y, x + y < -2 ? C.tea : C.maroon);
      else if (q < 1.5) put(g, 27 + x, 7 + y, C.goldHi);
      else if (x === 0 || y === 0) put(g, 27 + x, 7 + y, C.maroon);
    }
  for (const x of [12, 48]) rect(g, x, 13, 6, 2, C.char);
  return outline(g);
}

/**
 * Anten direği (16×80): turuncu ve beyaz kuşaklı kafes gövde, iki katta kısa sektör panelleri, yanda küçük çanak, altta
 * beton kaide. Ayakta durur, sarkan parça yok.
 */
function mast(): Grid {
  const g = grid(16, 80);
  // kafes: iki dikme, zikzak bağ; kuşak rengi 11 pikselde bir değişir
  for (let y = 4; y < 70; y++) {
    const band = Math.floor((y - 4) / 11) % 2 === 0,
      hi = band ? C.orange : C.white,
      lo = band ? C.tea : C.steelLo,
      k = (y - 4) % 6;
    put(g, 5, y, hi);
    put(g, 6, y, lo);
    put(g, 9, y, lo);
    put(g, 10, y, band ? C.woodDk : C.gray);
    for (const x of [7, 8]) put(g, x, y, C.slate);
    if (k < 2) put(g, 7, y, lo);
    else if (k < 3) rect(g, 7, y, 2, 1, lo);
    else if (k < 5) put(g, 8, y, lo);
  }
  rect(g, 7, 1, 2, 3, C.red); // tepe ışığı (sabit)
  put(g, 7, 1, C.pink);
  // sektör panelleri: kollarla gövdeye bağlı
  for (const [y, h] of [
    [9, 13],
    [27, 10],
  ]) {
    rect(g, 1, y + 3, 14, 1, C.gray);
    rect(g, 1, y + h - 3, 14, 1, C.gray);
    for (const x of [1, 12]) {
      rect(g, x, y, 3, h, C.steelHi);
      rect(g, x, y, 1, h, C.white);
      rect(g, x + 2, y, 1, h, C.steelLo);
      rect(g, x, y + h - 1, 3, 1, C.gray);
    }
    for (let j = y + 3; j < y + h; j += h - 6) {
      put(g, 5, j, C.gray);
      put(g, 6, j, C.gray);
      put(g, 9, j, C.gray);
      put(g, 10, j, C.gray);
    }
  }
  // küçük çanak
  for (let y = -4; y <= 4; y++)
    for (let x = -4; x <= 4; x++) {
      const q = Math.hypot(x, y);
      if (q <= 4.3)
        put(g, 10 + x, 48 + y, q > 3.3 ? (x + y < 0 ? C.white : C.steelLo) : q < 1.2 ? C.gray : C.steel);
    }
  // kaide
  slab(g, 1, 69, 14, 4, C.steel, C.white, C.steelLo);
  rect(g, 1, 73, 14, 6, C.steelLo);
  rect(g, 1, 73, 1, 6, C.steel);
  rect(g, 1, 78, 14, 1, C.gray);
  put(g, 3, 71, C.gray);
  put(g, 12, 71, C.gray);
  return outline(g);
}

// ── Mola alanı ──────────────────────────────────────────────────────────────

/** İnce belli çay bardağı (7×8): beli dar, demli çay, beyaz tabak. */
function tea(g: Grid, x: number, y: number) {
  // ince belli: geniş ağız, dar bel, dolgun alt; iki yanı cam parıltısı
  const row = (dy: number, w: number) => {
    const x0 = x + (7 - w) / 2;
    rect(g, x0, y + dy, w, 1, C.teaDk);
    put(g, x0, y + dy, C.white);
    put(g, x0 + w - 1, y + dy, C.steelHi);
  };
  rect(g, x + 1, y, 5, 1, C.white);
  row(1, 5);
  row(2, 3);
  row(3, 5);
  row(4, 5);
  rect(g, x + 2, y + 5, 3, 1, C.steelHi);
  rect(g, x, y + 6, 7, 1, C.white);
  rect(g, x + 1, y + 7, 5, 1, C.steelLo);
}
/** Üçgen doldurur (tam sayı piksel, kenar dahil). */
function tri(g: Grid, a: number[], b: number[], c: number[], col: string) {
  const e = (p: number[], q: number[], x: number, y: number) =>
    (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  const lo = (k: number) => Math.floor(Math.min(a[k], b[k], c[k])),
    hi = (k: number) => Math.ceil(Math.max(a[k], b[k], c[k]));
  for (let y = lo(1); y <= hi(1); y++)
    for (let x = lo(0); x <= hi(0); x++) {
      const s = [e(a, b, x, y), e(b, c, x, y), e(c, a, x, y)];
      if (s.every((v) => v >= -0.5) || s.every((v) => v <= 0.5)) put(g, x, y, col);
    }
}
/** Şemsiye (64×64): sekiz dilimli krem ve adaçayı tente; altında alçak ahşap masa, üstünde iki çay. */
function umbrella(): Grid {
  const g = grid(64, 64);
  // alçak masa: tabla, ön kasnak, kısa ayaklar
  rect(g, 9, 41, 46, 14, C.woodLt);
  rect(g, 9, 41, 46, 4, C.woodMd); // tentenin gölgesi
  rect(g, 9, 41, 1, 14, C.woodHi);
  rect(g, 10, 48, 44, 1, C.wood);
  rect(g, 10, 52, 44, 1, C.wood);
  rect(g, 9, 55, 46, 3, C.woodMd);
  rect(g, 9, 55, 46, 1, C.woodDk);
  rect(g, 12, 58, 40, 3, C.umber);
  for (const x of [10, 50]) {
    rect(g, x, 58, 4, 5, C.woodMd);
    rect(g, x + 3, 58, 1, 5, C.woodDk);
  }
  // direk ve ayağı
  rect(g, 31, 30, 2, 17, C.steelHi);
  rect(g, 33, 30, 1, 17, C.gray);
  rect(g, 30, 46, 5, 2, C.gray);
  slab(g, 25, 59, 14, 4, C.steelLo, C.steelHi, C.gray);
  tea(g, 16, 45);
  tea(g, 41, 45);
  // tente: tepe noktası arkada, ön dilimler geniş; ışık sol üst
  const top = [32, 9],
    rim = Array.from({ length: 8 }, (_, k) => {
      const a = ((k + 0.5) * Math.PI) / 4;
      return [32 + Math.cos(a) * 32, 18 + Math.sin(a) * 15];
    }),
    // dilim sırası: sağ alttan saat yönünde; açık / orta / gölge
    lit = [1, 1, 1, 0, 0, 0, 1, 2];
  rim.forEach((p, k) => {
    const q = rim[(k + 1) % 8],
      cream = k % 2 === 0;
    if (p[1] > 18 || q[1] > 18) {
      // ön etek: tentenin sarkan 4 pikseli, bir ton koyu
      for (let d = 1; d <= 4; d++)
        tri(g, top, [p[0], p[1] + d], [q[0], q[1] + d], cream ? '#d6c8a6' : C.moss);
    }
  });
  rim.forEach((p, k) => {
    const q = rim[(k + 1) % 8];
    tri(g, top, p, q, k % 2 === 0 ? [C.white, C.paper, C.tape][lit[k]] : [C.sage, C.sage, C.moss][lit[k]]);
  });
  // dikiş çizgileri ve tepe topuzu
  rim.forEach((p) => {
    for (let s = 0; s <= 24; s++)
      put(
        g,
        Math.round(top[0] + ((p[0] - top[0]) * s) / 25),
        Math.round(top[1] + ((p[1] - top[1]) * s) / 25),
        C.moss,
      );
  });
  rect(g, 30, 7, 4, 3, C.goldDk);
  rect(g, 30, 7, 3, 1, C.gold);
  return outline(g);
}

/** Bank (48×16): üç çıtalı ahşap oturak, iki çelik ayak. */
function bench(): Grid {
  const g = grid(48, 16);
  rect(g, 1, 1, 46, 9, C.umber);
  for (let k = 0; k < 3; k++) {
    rect(g, 1, 1 + k * 3, 46, 2, k === 1 ? C.woodLt : C.wood);
    rect(g, 1, 1 + k * 3, 46, 1, C.woodHi);
  }
  rect(g, 46, 1, 1, 9, C.woodMd);
  rect(g, 1, 9, 46, 2, C.woodMd);
  for (const x of [5, 39]) {
    rect(g, x, 11, 4, 4, C.gray);
    rect(g, x, 11, 1, 4, C.steelLo);
  }
  return outline(g);
}

// ── Makine dairesi ve pano ──────────────────────────────────────────────────

/**
 * Asansör makine dairesi (192×64): düz çatılı sıvalı kulübe, iki yanda menfez, üstte iki havalandırma. Üç asansör ayrı
 * eşya (her lobide aynı yerde), cephedeki üç nişe oturur.
 */
function liftHouse(): Grid {
  const g = grid(192, 64),
    dark = '#d6c8a6';
  // çatısı
  slab(g, 1, 6, 190, 15, C.steel, C.white, C.steelLo);
  rect(g, 3, 8, 186, 11, C.steelLo);
  rect(g, 3, 8, 186, 1, C.gray);
  rect(g, 3, 8, 1, 11, C.gray);
  for (let x = 6; x < 186; x += 3)
    if (h2(x, 3, 91) > 0.45) put(g, x, 10 + Math.floor(h2(x, 5, 92) * 8), C.steel);
  for (const x of [24, 154]) {
    // mantar başlıklı havalandırma
    rect(g, x + 3, 9, 8, 6, C.gray);
    rect(g, x + 3, 9, 2, 6, C.steelLo);
    slab(g, x, 2, 14, 7, C.steelHi, C.white, C.steelLo);
    round(g, x, 2, 14, 7);
    rect(g, x + 1, 9, 12, 1, C.gray);
    put(g, x, 2, C.steel);
    put(g, x + 13, 2, C.steelLo);
    put(g, x, 8, C.steelLo);
    put(g, x + 13, 8, C.gray);
  }
  // makine kapağı: iki makara kutusu
  slab(g, 82, 9, 28, 7, C.steel, C.white, C.gray);
  rect(g, 95, 10, 2, 5, C.gray);
  rect(g, 86, 12, 6, 1, C.gray);
  rect(g, 100, 12, 6, 1, C.gray);
  // cephe
  rect(g, 1, 21, 190, 42, C.tape);
  rect(g, 1, 21, 190, 2, dark);
  rect(g, 1, 23, 1, 40, C.paper);
  rect(g, 189, 21, 2, 42, dark);
  rect(g, 1, 58, 190, 5, C.steelLo);
  rect(g, 1, 58, 190, 1, C.gray);
  // yan menfezler
  for (const x of [9, 169]) {
    slab(g, x, 28, 14, 16, C.gray, C.slate, C.steelHi);
    for (let y = 30; y < 43; y += 3) {
      rect(g, x + 1, y, 12, 1, C.steelLo);
      rect(g, x + 1, y + 1, 12, 1, C.slate);
    }
  }
  // asansör nişleri
  for (const x of [32, 80, 128]) rect(g, x, 23, 32, 40, C.slate);
  return outline(g);
}

/** Elektrik panosu (48×32): duvar dibinde üç kapaklı dolap; gösterge, sigorta sırası, uyarı üçgeni. */
function board(): Grid {
  const g = grid(48, 32);
  rect(g, 1, 1, 46, 4, C.steel);
  rect(g, 1, 1, 46, 1, C.white);
  for (let k = 0; k < 3; k++) {
    const x = 1 + k * 15 + (k ? 1 : 0),
      w = k ? 15 : 16;
    slab(g, x, 5, w, 23, C.steelLo, C.steelHi, C.gray);
    if (k === 0) {
      rect(g, x + 4, 8, 8, 8, C.paper);
      round(g, x + 4, 8, 8, 8);
      for (let j = 0; j < 4; j++) put(g, x + 7 + (j >> 1), 13 - j, C.char);
      rect(g, x + 4, 19, 2, 2, C.mint);
      rect(g, x + 8, 19, 2, 2, C.goldHi);
    } else if (k === 1) {
      rect(g, x + 2, 8, 11, 12, C.char);
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 4; c++)
          rect(g, x + 3 + c * 3 - (c > 2 ? 1 : 0), 10 + r * 5, 1, 3, c === 2 && r ? C.red : C.steelHi);
    } else {
      // uyarı üçgeni: tek şimşek, yazı yok
      for (let j = 0; j < 8; j++) rect(g, x + 7 - (j >> 1), 9 + j, 1 + (j >> 1) * 2, 1, C.goldHi);
      put(g, x + 7, 12, C.char);
      put(g, x + 7, 13, C.char);
      put(g, x + 6, 14, C.char);
      put(g, x + 7, 15, C.char);
      rect(g, x + 2, 21, 2, 4, C.char);
    }
  }
  rect(g, 1, 28, 46, 3, C.char);
  return outline(g);
}

// ── Süsler ──────────────────────────────────────────────────────────────────

/** Saksı (24×34): pişmiş toprak saksıda küçük, yuvarlak zeytin fidanı. */
function plant(): Grid {
  const g = grid(24, 34);
  rect(g, 11, 14, 2, 9, C.woodDk);
  for (let y = -8; y <= 8; y++)
    for (let x = -10; x <= 10; x++) {
      const q = Math.hypot(x / 10.4, y / 8.6) + (h2(x >> 1, y >> 1, 93) - 0.5) * 0.24;
      if (q > 1) continue;
      const l = x + y * 1.3 + (h2(x >> 1, y >> 1, 94) - 0.5) * 9;
      put(g, 12 + x, 10 + y, l < -5 ? C.sage : l < 6 ? C.moss : C.teal);
    }
  slab(g, 5, 21, 14, 4, '#d99b74', C.woodHi, C.wood);
  for (let y = 25; y < 33; y++) {
    const s = y > 29 ? 2 : 1;
    rect(g, 5 + s, y, 14 - 2 * s, 1, '#d99b74');
    put(g, 5 + s, y, C.woodHi);
    rect(g, 16 - s, y, 3, 1, C.wood);
  }
  rect(g, 6, 25, 12, 1, C.wood);
  return outline(g);
}

/** Katlanır sandalye (22×28): iki çıtalı sırt, oturak, çapraz çelik ayaklar. */
function chair(): Grid {
  const g = grid(22, 28);
  for (const x of [3, 17]) {
    rect(g, x, 1, 2, 15, C.steelHi);
    rect(g, x + 1, 1, 1, 15, C.gray);
  }
  for (const y of [2, 7]) {
    rect(g, 4, y, 14, 4, C.woodLt);
    rect(g, 4, y, 14, 1, C.woodHi);
    rect(g, 4, y + 3, 14, 1, C.wood);
  }
  // çapraz ayaklar
  for (let k = 0; k < 11; k++) {
    rect(g, 4 + Math.round(k * 1.2), 16 + k, 2, 1, C.gray);
    rect(g, 16 - Math.round(k * 1.2), 16 + k, 2, 1, C.steelHi);
  }
  rect(g, 2, 13, 18, 4, C.woodLt);
  rect(g, 2, 13, 18, 1, C.woodHi);
  rect(g, 2, 16, 18, 1, C.woodMd);
  rect(g, 10, 14, 1, 2, C.woodMd);
  return outline(g);
}

/** Kablo kanalı (64×12): yerde yatan açık metal tava, içinde üç kablo. */
function tray(): Grid {
  const g = grid(64, 12);
  rect(g, 1, 1, 62, 10, C.steelLo);
  rect(g, 1, 1, 62, 1, C.steelHi);
  rect(g, 1, 3, 62, 6, C.slate);
  for (const [y, c, d] of [
    [3, C.moss, C.teal],
    [5, C.woodLt, C.woodDk],
    [7, C.steel, C.gray],
  ] as const) {
    rect(g, 1, y, 62, 1, c);
    rect(g, 1, y + 1, 62, 1, d);
  }
  for (let x = 9; x < 62; x += 15) {
    rect(g, x, 1, 2, 9, C.steelLo);
    rect(g, x, 1, 1, 9, C.steelHi);
  }
  rect(g, 1, 10, 62, 1, C.gray);
  return outline(g);
}

/** Kablo makarası (28×26): yan yatmış ahşap makara, sarılı koyu kablo. */
function reel(): Grid {
  const g = grid(28, 26);
  const disc = (cx: number, cy: number, r: number, c: string, hi: string) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (Math.hypot(x, y) <= r + 0.3)
          put(g, cx + x, cy + y, Math.hypot(x, y) > r - 0.8 && x + y < 0 ? hi : c);
  };
  disc(17, 13, 9, C.woodMd, C.woodLt);
  rect(g, 11, 5, 7, 17, C.char);
  for (let y = 6; y < 21; y += 2) rect(g, 11, y, 7, 1, C.gray);
  disc(10, 13, 9, C.woodLt, C.woodHi);
  for (const y of [9, 13, 17]) rect(g, 3, y, 14, 1, C.wood);
  disc(10, 13, 2, C.char, C.gray);
  return outline(g);
}

/** Leş kargası (18×15): gri gövde, siyah baş, kanat ve kuyruk; yerde durur, kımıldamaz. */
function crow(): Grid {
  const g = grid(18, 15);
  const M = [
    '..........kkk...',
    '.........kkwkk..',
    '.........kkkkbbb',
    '........gkkkk...',
    '......gggkkk....',
    '....hgggggk.....',
    '..kkkkggggg.....',
    '.kkkskkkggg.....',
    'kkkkkskkgg......',
    'kkk..kkgg.......',
    'k.....b.b.......',
    '......b.b.......',
    '.....bb.bb......',
  ];
  const pal: Record<string, string> = {
    k: C.char,
    w: C.white,
    b: C.gray,
    g: C.steelLo,
    h: C.steelHi,
    s: C.slate,
  };
  M.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && put(g, x + 1, y + 1, pal[c])));
  return outline(g);
}

/** Tabela (40×30): iki ayaklı petrol levha; kat numarası yerine yukarı ok. */
function sign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, P[3], P[5], P[1]);
  rect(g, 1, 20, 38, 2, C.mustard);
  for (let k = 0; k < 7; k++) rect(g, 19 - k, 4 + k, 2 + 2 * k, 1, C.paper);
  rect(g, 17, 11, 6, 7, C.paper);
  return outline(g);
}

// ── Klima bölgesi lekeleri (kural çizer) ─────────────────────────────────────

/** leke boyu: yerde yatan geniş elips */
const ZW = 128,
  ZH = 104;
/** Lekenin merkezinden uzaklık (0 orta, 1 kenar), kenarı gürültüyle dalgalı. */
const reach = (x: number, y: number, s: number) =>
  Math.hypot((x - ZW / 2 + 0.5) / (ZW / 2 - 7), (y - ZH / 2 + 0.5) / (ZH / 2 - 7)) +
  // dalga kare kenarına doğru söner: leke büyük kalır ama karede kesilmez
  (noise(x, y, 20, s) - 0.5) * 0.36 * Math.min(1, Math.min(x, y, ZW - 1 - x, ZH - 1 - y) / 10);
/** Dağınık kenarlı leke: 0 dışarı … 4 merkez. Kademe 2×2 hücrede gürültüyle karışır: halka ya da sınır çizgisi yok. */
const haze = (x: number, y: number, s: number) =>
  Math.max(0, Math.min(4, Math.floor((1 - reach(x, y, s)) * 6 + h2(x >> 1, y >> 1, s) * 1.6 - 0.3)));
// kum rengi zemin de sıcak: örtü onun üstünde okunacak kadar dolu
const VEIL = ['', '22', '38', '4c', '5c'];
/** Sıcak bölge: soluk kızıl-turuncu leke, içinde yatay dalgalanan hava çizgileri (`f` karesinde yavaş yükselir). */
function hot(f: number): Grid {
  const g = grid(ZW, ZH);
  for (let y = 0; y < ZH; y++)
    for (let x = 0; x < ZW; x++) {
      const m = haze(x, y, 95);
      if (m) put(g, x, y, C.orange + VEIL[m]);
    }
  for (let k = 0; k < 8; k++) {
    const L = 16 + Math.floor(h2(k, 1, 96) * 10),
      x0 = Math.round(ZW / 2 - L / 2 + (k % 2 ? 1 : -1) * (6 + h2(k, 2, 96) * 20)),
      y0 = 20 + k * 9 - f * 3;
    for (let i = 0; i < L; i++) {
      const y = Math.round(y0 + Math.sin((i + k * 3) / 2.8) * 1.5),
        thin = i < 3 || i > L - 4;
      if (reach(x0 + i, y, 95) > 0.8) continue;
      put(g, x0 + i, y, C.red + (thin ? '5a' : '8c'));
      if (!thin) put(g, x0 + i, y + 1, C.red + '5a');
    }
  }
  return g;
}
/** Soğuk bölge: soluk buz mavisi leke, birkaç kırağı kristali (`f` karesinde sırayla parlar). */
function cold(f: number): Grid {
  const g = grid(ZW, ZH);
  for (let y = 0; y < ZH; y++)
    for (let x = 0; x < ZW; x++) {
      const m = haze(x, y, 97);
      if (m) put(g, x, y, C.sky + ['', '20', '34', '46', '54'][m]);
    }
  [
    [40, 32],
    [84, 28],
    [62, 50],
    [32, 58],
    [94, 58],
    [48, 76],
    [78, 78],
  ].forEach(([cx, cy], k) => {
    const c = C.white + (k % 3 === f ? 'b0' : '78'),
      r = k % 2 ? 3 : 4;
    for (let d = -r; d <= r; d++) {
      put(g, cx + d, cy, c);
      if (Math.abs(d) < r) {
        put(g, cx + Math.round(d * 0.5), cy + d, c);
        put(g, cx - Math.round(d * 0.5), cy + d, c);
      }
    }
  });
  return g;
}

const three = (k: string, fn: (f: number) => Grid): Record<string, () => Grid> =>
  Object.fromEntries([0, 1, 2].map((f) => [`${k}_${f}`, () => fn(f)]));
const FRAMES: Record<string, () => Grid> = {
  ...three('ct_ac_b', (f) => ac(2, f)),
  ...three('ct_ac_c', (f) => ac(3, f)),
  ct_solar_0: solar,
  ct_gen_0: generator,
  ct_pipe_0: pipes,
  ct_mast_0: mast,
  ct_parasol_0: umbrella,
  ct_bench_0: bench,
  ct_lift_0: liftHouse,
  ct_board_0: board,
  ct_plant_0: plant,
  ct_chair_0: chair,
  ct_tray_0: tray,
  ct_reel_0: reel,
  ct_crow_0: crow,
  ct_sign_0: sign,
};
const ZONES: Record<string, () => Grid> = { ...three('ct_sicak', hot), ...three('ct_soguk', cold) };
registerOfficeArt({ ...FRAMES, ...ZONES });
/** Çatı eşya kareleri (kapı otoparkın metal kapısı, `PARKING_DOORS`). */
export const ROOF_FRAMES: string[] = Object.keys(FRAMES);
/** Klima kuralının zemin lekeleri: `ct_sicak_0..2`, `ct_soguk_0..2` (128×104, yarı saydam, dış çizgisiz). */
export const ROOF_ZONES: string[] = Object.keys(ZONES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** kaplama şeridi eni; dikişler 32, 96, 160, 224, 288'de (blok kenarında dikiş yok) */
const STRIP = 64;
const enum M {
  skin,
  gravel,
  deck,
  paver,
  slab,
}
const RGB = rampRgb([T.skin, T.gravel, T.deck, T.paver, T.slab]);

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: 64'lük şeritler hâlinde solmuş kaplama; bindirme dikişi ve seyrek mineral tane. */
function base(): Floor {
  if (BASE) return BASE;
  return (BASE = layFloor(M.slab + 1, (x, y) => {
    const s = Math.floor(((x + STRIP / 2) % PK) / STRIP),
      sx = (x + STRIP / 2) % STRIP,
      cut = [96, 232, 40, 184, 136][s], // şerit başına bir ek yeri
      n = h2(x, y, 98);
    // ton şerit başına tek: kademe sınırı şeridin içinden geçmez
    let l = 3 + [0.2, -0.3, 0.35, -0.1, 0.1][s] + (n > 0.985 ? 1 : n < 0.014 ? -1 : 0);
    if (sx === 0 || y === cut) l = 2;
    else if (sx === 1 || y === cut + 1) l += 1;
    return [M.skin, l];
  }));
}

/** güneş gölgesindeki en açık ton (malzeme sırasıyla): gölge güneş lekesinin üstünde de serin kalır */
const COOL = [1, 2, 2, 2, 2];
/** güneş lekesi hücresi */
const TILE = 8;
/**
 * Karo karo güneş lekesi: kaplama yer yer bir, ortasında iki yarım ton açık; kenarı hücre hücre seyrelir, halka yok.
 * Desen varyanta göre değişir (`seed`), blok kenarına doğru ortak desene döner: dikiş ve her blokta aynı leke olmaz.
 */
function sunPatches(f: Floor, seed: number) {
  const v = (x: number, y: number, s: number) => noise(x, y, 80, s) * 0.7 + noise(x, y, 40, s + 1) * 0.3;
  for (let cy = 0; cy < PK; cy += TILE)
    for (let cx = 0; cx < PK; cx += TILE) {
      const d = Math.min(cx, cy, PK - TILE - cx, PK - TILE - cy),
        w = Math.max(0, Math.min(1, (d - TILE) / 48)),
        q = v(cx, cy, 120) * (1 - w) + v(cx, cy, seed) * w + (h2(cx, cy, 122) - 0.5) * 0.16;
      if (q < 0.54) continue;
      for (let y = cy; y < cy + TILE; y++)
        for (let x = cx; x < cx + TILE; x++)
          if (f.mat[idx(x, y)] === M.skin) f.lvl[idx(x, y)] += q > 0.64 ? 2 : 1;
    }
}

const each = (p: FloorMark, fn: (x: number, y: number, i: number) => void) => {
  // en dış piksele değmez: blok kenarı bütün varyantlarda aynı kalır
  for (let y = Math.max(1, p.y); y < Math.min(PK - 1, p.y + p.h); y++)
    for (let x = Math.max(1, p.x); x < Math.min(PK - 1, p.x + p.w); x++) fn(x, y, idx(x, y));
};

const PAINTERS: Record<string, Painter> = {
  // ince çakıl alanı: şaşırtmalı 5×4 hücrede tek tek taneler (üstü ışıkta, altı gölgede); kenarda tane tane seyrelir
  gravel: (f, p) =>
    each(p, (x, y, i) => {
      if (f.mat[i] !== M.skin) return;
      const cy = Math.floor(y / 4),
        u = x + (cy % 2 ? 2 : 0) + Math.floor(h2(cy, 1, 108) * 3),
        cx = Math.floor(u / 5),
        a = u - cx * 5,
        b = y - cy * 4,
        r = h2(cx, cy, 99),
        q =
          Math.hypot((cx * 5 - p.x - p.w / 2) / (p.w / 2), (cy * 4 - p.y - p.h / 2) / (p.h / 2)) +
          (noise(cx * 5, cy * 4, 32, 100) - 0.5) * 0.5;
      if (q > 0.98 || r < (q - 0.35) * 1.5) return;
      const w = r > 0.55 ? 4 : 3,
        h = h2(cx, cy, 109) > 0.45 ? 3 : 2;
      if (a >= w || b >= h) {
        if (a < w && b === h) f.lvl[i] = 2; // tanenin dibi
        return;
      }
      f.mat[i] = M.gravel;
      f.lvl[i] = 3 + (h2(cx, cy, 107) - 0.4) * 3 + (b === 0 ? 0.8 : a === w - 1 ? -0.6 : 0);
    }),
  // ahşap teras: yatay tahtalar, şaşırtmalı ek yerleri, çevrede tek sıra kenar tahtası; önde alın tahtası (6 cm yükselti)
  deck: (f, p) =>
    each(p, (x, y, i) => {
      const u = x - p.x,
        v = y - p.y,
        face = p.h - 5;
      f.mat[i] = M.deck;
      if (v >= face) {
        f.lvl[i] = v === face ? 0 : 1.6; // alın
        return;
      }
      const e = Math.min(u, p.w - 1 - u, v, face - 1 - v);
      if (e < 7) {
        f.lvl[i] = e === 6 ? 2 : u < 1 || v < 1 ? 6 : 4.5;
        return;
      }
      const row = Math.floor((v - 7) / 9),
        b = (v - 7) % 9,
        off = Math.floor(h2(row, 3, 101) * 56),
        n = Math.floor((u + off) / 56),
        j = (u + off) % 56;
      let l = 4 + (h2(row, n, 102) - 0.5) * 1.5;
      if (b === 8 || j === 0) l -= 2;
      else if (b === 0) l += 0.7;
      else if ((j === 3 || j === 53) && (b === 2 || b === 6))
        l -= 1.4; // vida
      else if (h2(x >> 3, y, 103) > 0.93) l -= 0.8; // damar
      f.lvl[i] = l;
    }),
  // servis yolu: aralıklı beton plaklar (32'lik adım), arada kaplama görünür
  path: (f, p) =>
    each(p, (x, y, i) => {
      const u = (x - p.x) % 32,
        v = (y - p.y) % 32;
      if (u < 2 || v < 2 || u > 29 || v > 29) {
        if (u === 30 || v === 30) f.lvl[i] -= 0.8;
        return;
      }
      const t = h2((x - p.x) >> 5, (y - p.y) >> 5, 104);
      f.mat[i] = M.paver;
      f.lvl[i] =
        3 +
        (t - 0.5) * 0.9 +
        (u === 2 || v === 2 ? 1.2 : u === 29 || v === 29 ? -1.4 : 0) +
        (h2(x, y, 105) > 0.97 ? -0.9 : 0);
    }),
  // teknik oda: serin beton şap
  slab: (f, p) =>
    each(p, (x, y, i) => {
      f.mat[i] = M.slab;
      f.lvl[i] = 3 + (f.rough[i] - 0.5) * 1.1 - ((x - p.x) % 48 === 0 || (y - p.y) % 48 === 0 ? 1.2 : 0);
    }),
  // süs gölgesi: genişlik `w`, boy `h`; `sunMask` işler (burada ikinci kez koyulaşmaz)
  shade: () => {},
};
/** `office-rooms.json maps.cati` içinde geçerli işaret adları. */
export const ROOF_MARKS: string[] = Object.keys(PAINTERS);

/**
 * Güneş gölgesi (blok koordinatı, piksel başına kaç kademe koyu): ışık sol üstten, gölge 2:1 eğimle sağ alta. Katı eşyanın taban kutusu boyuna göre
 * süpürülür; üst üste binen gölgeler tek kat. Direk (16 en) ince uzun, şemsiye (64×64) elips. Aynalı blokta da sağ alt.
 */
export function sunMask(marks: FloorMark[], bodies: FloorBody[]): Uint8Array {
  const m = new Uint8Array(PK * PK),
    dot = (x: number, y: number) => {
      if (x > 0 && y > 0 && x < PK - 1 && y < PK - 1) m[idx(x, y)] = 2;
    },
    sweep = (x: number, y: number, w: number, d: number, L: number) => {
      for (let s = 0; s <= L; s++)
        for (let b = 0; b < d; b++)
          for (let a = 0; a < w; a++) dot(Math.round(x + a + s), Math.round(y + b + s / 2));
    };
  // teknik oda: duvar dışarı sağ alta, içeride sol ve kuzey duvarın dibine gölge verir (şap = iç kutu)
  for (const p of marks) {
    if (p.style !== 'slab') continue;
    sweep(p.x, p.y + 14, p.w, p.h - 13, 18);
    for (let y = 27; y < p.h; y++) for (let x = 11; x < p.w; x++) m[idx(p.x + x, p.y + y)] = 0;
  }
  for (const o of bodies) {
    if (o.w === 64 && o.h === 64) {
      // şemsiye: tentenin elips gölgesi, direğin dibinden sağ alta kaymış
      for (let y = -16; y <= 16; y++)
        for (let x = -31; x <= 31; x++)
          if (Math.hypot((x + 0.5) / 31, (y + 0.5) / 16) <= 1) dot(o.x + 50 + x, o.y + 62 + y);
      continue;
    }
    if (o.w === 16 && o.h > 48) sweep(o.x + 6, o.y + o.h - 8, 5, 4, 60);
    else if (o.h <= 16) sweep(o.x + 1, o.y + o.h - 9, o.w - 2, 8, 7);
    else
      sweep(
        o.x + 1,
        o.y + o.h - Math.round(o.h * 0.5),
        o.w - 2,
        Math.round(o.h * 0.5),
        Math.round(o.h * 0.4),
      );
  }
  for (const p of marks) if (p.style === 'shade') sweep(p.x, p.y, p.w, 4, p.h);
  // temas: eşyanın dibindeki iki sıra bir ton daha koyu
  for (const o of bodies)
    if (o.w !== 16 && !(o.w === 64 && o.h === 64))
      for (let y = o.y + o.h - 1; y < o.y + o.h + 2; y++)
        for (let x = o.x + 2; x < o.x + o.w - 1; x++) if (m[idx(x, y)]) m[idx(x, y)] = 3;
  return m;
}

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json roof` tonlarındadır. Yönlü işaret yok (ayna aynı). */
export function roofFloor(marks: FloorMark[], bodies: FloorBody[]): Uint8ClampedArray {
  const sun = sunMask(marks, bodies),
    full = { x: 0, y: 0, w: PK, h: PK },
    all = [{ ...full, style: '_gunes' }, ...marks, { ...full, style: '_golge' }],
    seed = [...marks, ...bodies].reduce((s, o) => (s * 31 + o.x * 7 + o.y * 13 + o.w) % 9973, 7) + 200;
  // gövde kutusu motora verilmez: iç mekânın yumuşak dip gölgesi yerine güneş gölgesi (dipte 2 piksel bir ton koyu)
  return blockFloor(base(), RGB, all, [], (s) =>
    s === '_gunes'
      ? (f) => sunPatches(f, seed)
      : s === '_golge'
        ? (f) => {
            for (let i = 0; i < sun.length; i++)
              if (sun[i])
                f.lvl[i] = Math.max(0, Math.min(COOL[f.mat[i]] + 2 - sun[i], Math.round(f.lvl[i]) - sun[i]));
          }
        : PAINTERS[s],
  );
}
