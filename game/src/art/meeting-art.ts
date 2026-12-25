/**
 * Toplantı Katı (kat 22) çizimleri: Survivor'ın dördüncü yeni mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir.
 *
 * - Eşya kareleri (`mt_*`): oval toplantı masaları (tek katı parça), masanın koltuk sıraları (süs), boş sunum ekranı
 *   (3 kare bekleme noktaları), alçak kanepe adası, yüksek masa, kayıt masası (dizili yaka kartları), tekerlekli beyaz
 *   tahta (kutular ve oklar; yazı yok). Kural `office-art.ts` ile aynı: 1 px `#15171c`, ışık sol üst, alt orta çapa. Marka, yazı yok.
 * - Salon kapısı üç hâl: `_0` günlük (kanat aralık, yeşil ışık: geçilir), `_1` sonuna kadar açık (grup çıkarken,
 *   `office.ts openDoors`), `_2` kapalı (buzlu cam, kırmızı ışık; kapı kuralını yazan kod kullanır).
 * - Zemin: `block-floor.ts` motoru. Mürdüm-gri 32'lik halı karosu, seyrek üçgen kakma; omurga bloklarında ortadan
 *   geçen açık renkli koşu yolu halısı (`runner` işareti; yalnız lobinin altındaki salonda kesilir). Renk `palette.json meeting` rampaları.
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız toplantı haritasında).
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
  blockFloor,
  glyphs,
  h2,
  idx,
  inB,
  layFloor,
  rampRgb,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.meeting;

// ── Salon ───────────────────────────────────────────────────────────────────

/** Ucu elips (yarıçap `rx`) uzun oval: satır satır dolgu. */
function oval(g: Grid, x: number, y: number, w: number, h: number, rx: number, c: string) {
  for (let j = 0; j < h; j++) {
    const q = (j + 0.5 - h / 2) / (h / 2),
      inset = Math.round(rx * (1 - Math.sqrt(1 - q * q)));
    rect(g, x + inset, y + j, w - 2 * inset, 1, c);
  }
}

/** Masa üstündekiler: `sheet` önündeki kâğıt, `glass` su bardağı, `phone` ortadaki konferans telefonu. */
const sheet = (g: Grid, x: number, y: number) => {
  rect(g, x, y, 7, 4, C.paper);
  rect(g, x + 1, y + 1, 4, 1, C.steelLo);
  rect(g, x, y + 4, 7, 1, C.woodDk);
};
const glass = (g: Grid, x: number, y: number) => {
  rect(g, x, y, 2, 3, C.skyHi);
  put(g, x, y, C.white);
  put(g, x + 1, y + 2, C.skyLo);
};
const phone = (g: Grid, x: number, y: number) => {
  rect(g, x - 4, y - 1, 9, 3, C.night);
  rect(g, x - 1, y - 3, 3, 7, C.night);
  rect(g, x - 1, y - 1, 3, 2, C.gray);
  put(g, x, y - 1, C.mint);
};

/** Oval masa üstü: kenar kalınlığı, ceviz tabla, sol üstte ışık, ortada koyu kakma. */
function top(g: Grid, w: number, h: number, rx: number) {
  oval(g, 1, 5, w - 2, h, rx, C.umber);
  oval(g, 1, 4, w - 2, h, rx, C.woodDk);
  oval(g, 1, 1, w - 2, h, rx, C.woodLt);
  oval(g, 2, 2, w - 3, h - 1, rx, C.woodMd);
  oval(g, 2, 2, w - 4, h - 2, rx - 0.5, C.wood);
}

/** Uzun oval toplantı masası, yatay (w×32): tek katı parça; iki ayak, kâğıtlar, konferans telefonu. */
function tableH(w: number): Grid {
  const g = grid(w, 32),
    c = w / 2;
  for (const x of w > 70 ? [c - 24, c + 24] : [c]) {
    rect(g, x - 4, 24, 8, 4, C.char);
    rect(g, x - 8, 28, 16, 3, C.char);
    rect(g, x - 8, 28, 16, 1, C.gray);
  }
  top(g, w, 21, 13);
  oval(g, 14, 8, w - 28, 7, 6, C.woodDk);
  oval(g, 14, 9, w - 28, 6, 6, C.umber);
  phone(g, c, 11);
  // cam üstte ince parlama
  for (let k = 0; k < 5; k++) rect(g, 15 + k, 6 - k, 3, 1, C.woodHi);
  const n = w > 70 ? 4 : 2;
  for (let k = 0; k < n; k++) {
    const x = c + (k - (n - 1) / 2) * 22;
    if (k % 3 !== 1) sheet(g, Math.round(x) - 3, 16);
    if (k % 3 !== 0) sheet(g, Math.round(x) - 3, 2);
    glass(g, Math.round(x) + 6, k % 2 ? 16 : 3);
  }
  return outline(g);
}

/** Uzun oval masa, dikey (32×96): karşıya uzanır; ön ucu bize bakar. */
function tableV(): Grid {
  const g = grid(32, 96);
  rect(g, 12, 88, 8, 4, C.char);
  rect(g, 7, 92, 18, 3, C.char);
  rect(g, 7, 92, 18, 1, C.gray);
  // tabla: uçları yuvarlak dikey oval
  const cap = (y0: number, h: number, x: number, w: number, c: string) => {
    for (let j = 0; j < h; j++) {
      const e = Math.min(j, h - 1 - j),
        inset = e < 9 ? Math.round((w / 2) * (1 - Math.sqrt(1 - ((9 - e) / 9.6) ** 2)) * 0.9) : 0;
      rect(g, x + inset, y0 + j, w - 2 * inset, 1, c);
    }
  };
  cap(5, 86, 1, 30, C.umber);
  cap(4, 86, 1, 30, C.woodDk);
  cap(1, 86, 1, 30, C.woodLt);
  cap(2, 85, 2, 29, C.woodMd);
  cap(2, 84, 2, 28, C.wood);
  cap(14, 58, 12, 8, C.woodDk);
  cap(15, 57, 12, 8, C.umber);
  phone(g, 16, 43);
  for (const [x, y] of [
    [4, 20],
    [21, 32],
    [4, 56],
    [21, 68],
  ])
    sheet(g, x, y);
  for (const [x, y] of [
    [24, 22],
    [5, 45],
    [24, 58],
    [5, 70],
  ])
    glass(g, x, y);
  return outline(g);
}

/** Toplantı koltuğu, bize dönük (masanın arkasında): yüksek mürdüm sırt, kolçaklar. */
function seatFront(g: Grid, x: number, y: number) {
  rect(g, x + 2, y, 10, 14, C.plum);
  round(g, x + 2, y, 10, 14);
  rect(g, x + 3, y, 8, 1, C.lav);
  rect(g, x + 2, y + 1, 1, 11, C.plumHi);
  rect(g, x + 4, y + 3, 6, 9, C.plumHi);
  rect(g, x + 4, y + 7, 6, 1, C.plum);
  for (const a of [0, 12]) rect(g, x + a, y + 7, 2, 7, C.char);
}
/** Koltuk, sırtı bize dönük (masanın önünde): sırt kabuğu, çelik ayak. */
function seatBack(g: Grid, x: number, y: number) {
  rect(g, x + 6, y + 13, 2, 3, C.gray);
  rect(g, x + 2, y + 16, 10, 2, C.char);
  for (const a of [0, 12]) rect(g, x + a, y + 4, 2, 6, C.char);
  rect(g, x + 2, y, 10, 13, C.plum);
  round(g, x + 2, y, 10, 13);
  rect(g, x + 3, y, 8, 1, C.lav);
  rect(g, x + 2, y + 1, 1, 10, C.plumHi);
  rect(g, x + 11, y + 2, 1, 10, C.slate);
  rect(g, x + 3, y + 12, 8, 1, C.slate);
}
/** Koltuk sırası (`n` koltuk, 22 aralık): masanın arkası ya da önü. */
function seats(n: number, back: boolean): Grid {
  const g = grid(n * 22 - 6, back ? 20 : 16);
  for (let k = 0; k < n; k++) (back ? seatBack : seatFront)(g, 1 + k * 22, 1);
  return outline(g);
}
/** Dikey masanın iki yanındaki koltuklar tek karede (60×84): ayna blokta da doğru yana bakar; ortası boş. */
function seatsV(): Grid {
  const g = grid(60, 84);
  for (let k = 0; k < 4; k++) {
    const y = 1 + k * 22;
    for (const s of [0, 1]) {
      const at = (x: number, w: number) => (s ? 60 - x - w : x);
      rect(g, at(1, 12), y + 2, 12, 11, C.plumHi); // oturak
      rect(g, at(1, 12), y + 13, 12, 2, C.char);
      rect(g, at(1, 4), y, 4, 13, C.plum); // sırt: dış yanda
      rect(g, at(1, 4), y, 4, 1, C.lav);
      rect(g, s ? 55 : 1, y + 1, 1, 11, s ? C.slate : C.lav);
      rect(g, at(6, 7), y + 1, 7, 2, C.char); // kolçak
    }
  }
  return outline(g);
}

/** Boş sunum ekranı (76×30), 3 kare: soluk mavi yüzey, ortada üç bekleme noktası (biri yanık). Yazı yok. */
function screen(f: number): Grid {
  const g = grid(76, 30);
  slab(g, 1, 1, 74, 26, C.char, C.gray, C.night);
  rect(g, 3, 3, 70, 21, C.skyHi);
  rect(g, 3, 23, 70, 1, C.skyLo);
  for (let y = 3; y < 23; y++) {
    rect(g, 24 - y, y, 9, 1, C.steelHi); // köşeden çapraz parlama
    rect(g, 37 - y, y, 3, 1, C.steelHi);
  }
  for (let k = 0; k < 3; k++) rect(g, 32 + k * 6, 12, 3, 3, k === f ? C.navy : C.skyLo);
  rect(g, 36, 25, 4, 1, C.mint);
  for (const x of [12, 60]) rect(g, x, 27, 4, 2, C.gray);
  return outline(g);
}

// ── Fuaye ve köşeler ────────────────────────────────────────────────────────

/** Alçak kanepe adası (96×32): iki yüzlü oval oturma; ortada sırt, dört minder, pirinç ayak bandı. */
function sofa(): Grid {
  const g = grid(96, 32);
  oval(g, 1, 10, 94, 21, 14, C.char);
  oval(g, 1, 8, 94, 21, 14, C.goldDk);
  oval(g, 1, 7, 94, 20, 14, C.gold);
  oval(g, 1, 6, 94, 20, 14, C.slate);
  oval(g, 1, 3, 94, 21, 14, C.plum);
  oval(g, 1, 1, 94, 21, 14, C.lav);
  oval(g, 2, 2, 93, 20, 14, C.plumHi);
  // minder dikişleri: arkada, önde ve ön yüzde
  for (const x of [25, 48, 71]) {
    rect(g, x, 2, 1, 5, C.plum);
    rect(g, x, 16, 1, 6, C.plum);
    rect(g, x, 22, 1, 4, C.char);
  }
  // ortadaki alçak sırt: iki yana oturulur
  oval(g, 12, 8, 72, 10, 7, C.slate);
  oval(g, 12, 6, 72, 9, 7, C.lav);
  oval(g, 13, 7, 71, 8, 7, C.plum);
  // iki yastık
  for (const [x, a, b] of [
    [19, C.sage, C.moss],
    [67, C.steel, C.steelLo],
  ] as const) {
    rect(g, x, 12, 10, 8, a);
    round(g, x, 12, 10, 8);
    rect(g, x + 1, 19, 8, 1, b);
    rect(g, x + 9, 13, 1, 6, b);
  }
  return outline(g);
}

/** Sehpa (34×20): alçak oval cam tabla, dergi ve fincan. */
function low(): Grid {
  const g = grid(34, 20);
  for (const x of [7, 24]) rect(g, x, 12, 3, 7, C.gray);
  oval(g, 1, 4, 32, 11, 8, C.gray);
  oval(g, 1, 1, 32, 11, 8, C.steelHi);
  oval(g, 2, 2, 31, 10, 8, C.steelLo);
  oval(g, 3, 2, 28, 9, 8, C.steel);
  rect(g, 10, 4, 8, 5, C.navy);
  rect(g, 10, 4, 8, 1, C.sky);
  rect(g, 22, 5, 4, 3, C.paper);
  rect(g, 23, 5, 2, 1, C.woodDk);
  return outline(g);
}

/** Yüksek görüşme masası (32×32): mermer tabla, ince direk, ağır taban; üstünde iki fincan. */
function bar(): Grid {
  const g = grid(32, 32);
  oval(g, 6, 25, 20, 6, 8, C.char);
  oval(g, 6, 24, 20, 5, 8, C.gray);
  rect(g, 14, 14, 4, 13, C.gray);
  rect(g, 14, 14, 1, 13, C.steelLo);
  oval(g, 1, 5, 30, 13, 11, C.goldDk);
  oval(g, 1, 3, 30, 13, 11, C.gold);
  oval(g, 1, 1, 30, 13, 11, C.white);
  oval(g, 2, 2, 29, 12, 11, C.steelLo);
  oval(g, 2, 2, 28, 11, 11, C.steel);
  for (let k = 0; k < 6; k++) put(g, 11 + k * 2, 11 - Math.floor(k / 2), C.steelLo); // mermer damarı
  for (const [x, y] of [
    [8, 4],
    [19, 7],
  ]) {
    rect(g, x, y, 4, 4, C.paper);
    rect(g, x, y, 4, 1, C.woodDk);
    put(g, x + 4, y + 2, C.paper);
    rect(g, x, y + 4, 5, 1, C.gray);
  }
  return outline(g);
}

/**
 * Katılımcı kayıt masası (96×32): örtülü uzun alçak masa; üstünde iki sıra yaka kartı, sıra numaratörü ve çiçek; ön
 * kenardan boyun ipleri sarkar. Kartlarda yazı yok (renk şeridi + yüz lekesi).
 */
function checkin(): Grid {
  const g = grid(96, 32);
  // örtü: üst yüz ve pilili ön etek
  rect(g, 1, 7, 94, 14, C.plumHi);
  rect(g, 1, 7, 94, 1, C.lav);
  rect(g, 1, 7, 1, 13, C.lav);
  rect(g, 1, 20, 94, 11, C.plum);
  rect(g, 1, 20, 94, 1, C.lav);
  rect(g, 1, 21, 94, 1, C.slate);
  for (let x = 6; x < 94; x += 8) {
    rect(g, x, 22, 1, 8, C.slate);
    rect(g, x + 1, 23, 1, 7, C.plumHi);
  }
  rect(g, 1, 28, 94, 1, C.gold);
  rect(g, 1, 30, 94, 1, C.char);
  // yaka kartları: iki sıra, sağ öndeki ikisi alınmış
  const STRIP = [C.blue, C.blue, C.green, C.red];
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 8; k++) {
      if (r && k > 5) continue;
      const x = 5 + k * 7,
        y = 9 + r * 6;
      rect(g, x, y, 5, 4, C.paper);
      rect(g, x, y, 5, 1, STRIP[(k + r * 3) % 4]);
      put(g, x + 1, y + 2, C.gray);
      rect(g, x + 2, y + 2, 2, 1, C.steelLo);
      rect(g, x, y + 4, 5, 1, C.slate);
    }
  // boyun ipleri: kenardan sarkan iki ilmek
  for (const [x, c] of [
    [12, C.blue],
    [40, C.red],
  ] as const) {
    rect(g, x, 20, 1, 5, c);
    rect(g, x + 4, 20, 1, 5, c);
    rect(g, x + 1, 25, 3, 1, c);
  }
  // numaratör: kırmızı gövde, ağzında kâğıt sıra fişi
  rect(g, 65, 6, 10, 11, C.maroon);
  round(g, 65, 6, 10, 11);
  rect(g, 66, 6, 8, 9, C.red);
  rect(g, 67, 7, 3, 1, C.pink);
  rect(g, 67, 11, 6, 1, C.night);
  rect(g, 68, 12, 4, 6, C.paper);
  rect(g, 68, 17, 4, 1, C.steelLo);
  // vazo ve çiçek
  rect(g, 82, 11, 7, 7, C.steel);
  rect(g, 82, 11, 2, 7, C.white);
  rect(g, 88, 12, 1, 6, C.steelLo);
  for (const [x, y] of [
    [81, 7],
    [85, 5],
    [89, 7],
  ])
    rect(g, x, y, 1, 5, C.moss);
  for (const [x, y, c] of [
    [79, 4, C.pink],
    [83, 1, C.paper],
    [88, 3, C.pink],
  ] as const) {
    rect(g, x, y + 1, 5, 2, c);
    rect(g, x + 1, y, 3, 4, c);
    rect(g, x + 2, y + 1, 1, 2, C.goldHi);
  }
  return outline(g);
}

/** Kutu ve ok çizen kalem yardımcıları (tahta ve flipchart; yazı yok). */
const box = (g: Grid, x: number, y: number, w: number, h: number, c: string) => {
  rect(g, x, y, w, 1, c);
  rect(g, x, y + h - 1, w, 1, c);
  rect(g, x, y, 1, h, c);
  rect(g, x + w - 1, y, 1, h, c);
};
const arrowE = (g: Grid, x: number, y: number, w: number, c: string) => {
  rect(g, x, y, w, 1, c);
  for (const d of [1, 2]) for (const s of [-d, d]) put(g, x + w - 1 - d, y + s, c);
};

/** Tekerlekli beyaz tahta (64×48): dört kutu, okları başladığı yere döner. */
function board(): Grid {
  const g = grid(64, 48);
  for (const x of [8, 53]) {
    rect(g, x, 32, 3, 12, C.gray);
    rect(g, x, 32, 1, 12, C.steelLo);
    rect(g, x - 5, 42, 13, 2, C.gray);
    for (const a of [-5, 5]) rect(g, x + a, 44, 3, 3, C.char);
  }
  slab(g, 1, 1, 62, 33, C.steelLo, C.steelHi, C.gray);
  rect(g, 3, 3, 58, 28, C.steel);
  rect(g, 3, 3, 58, 1, C.steelLo);
  for (let y = 4; y < 31; y++) rect(g, 56 - y, y, 5, 1, C.steelHi); // parlama
  box(g, 7, 7, 14, 8, C.blue);
  arrowE(g, 22, 11, 9, C.night);
  box(g, 32, 7, 14, 8, C.blue);
  rect(g, 47, 10, 7, 1, C.night); // sağdan aşağı
  rect(g, 53, 10, 1, 13, C.night);
  for (const d of [1, 2]) rect(g, 47 + d, 23 - d, 1, 2 * d + 1, C.night);
  rect(g, 47, 23, 7, 1, C.night);
  box(g, 32, 19, 14, 8, C.red);
  rect(g, 22, 23, 9, 1, C.night); // sola
  for (const d of [1, 2]) rect(g, 22 + d, 23 - d, 1, 2 * d + 1, C.night);
  box(g, 7, 19, 14, 8, C.green);
  rect(g, 13, 16, 1, 3, C.night); // yukarı: döngü kapanır
  rect(g, 12, 16, 3, 1, C.night);
  // kalemlik
  rect(g, 18, 31, 28, 3, C.gray);
  rect(g, 18, 31, 28, 1, C.steel);
  for (const [x, c] of [
    [21, C.blue],
    [27, C.red],
    [33, C.green],
  ] as const)
    rect(g, x, 30, 4, 1, c);
  return outline(g);
}

/** Puf (20×17): alçak yuvarlak, üstte dikiş. */
function pouf(): Grid {
  const g = grid(20, 17);
  oval(g, 1, 5, 18, 11, 7, C.slate);
  rect(g, 1, 6, 18, 5, C.plum);
  oval(g, 1, 1, 18, 10, 7, C.lav);
  oval(g, 2, 2, 17, 9, 7, C.plumHi);
  rect(g, 6, 3, 6, 1, C.lav);
  rect(g, 9, 5, 2, 1, C.plum);
  rect(g, 1, 11, 1, 1, C.plumHi);
  return outline(g);
}

/** Uzun saksı (26×38): kılıç yapraklı bitki, açık kare saksı. */
function plant(): Grid {
  const g = grid(26, 38);
  // yapraklar: dipten açılan sivri şeritler
  for (const [dx, h, c, hi] of [
    [-8, 17, C.teal, C.green],
    [8, 16, C.teal, C.moss],
    [-5, 22, C.green, C.sage],
    [5, 21, C.green, C.sage],
    [0, 25, C.moss, C.sage],
  ] as const)
    for (let k = 0; k <= h; k++) {
      const q = k / h,
        w = q > 0.85 ? 1 : q > 0.55 ? 2 : 3,
        x = 13 + Math.round(dx * q * q * 1.25) - Math.floor(w / 2),
        y = 27 - k;
      rect(g, x, y, w, 1, c);
      put(g, x, y, hi);
    }
  slab(g, 6, 25, 14, 12, C.steel, C.white, C.steelLo);
  rect(g, 6, 25, 14, 2, C.steelHi);
  rect(g, 8, 26, 10, 1, C.umber);
  rect(g, 17, 28, 3, 8, C.steelLo);
  return outline(g);
}

/** Flipchart (28×40): üçayak, kıvrık sayfa; bir kutu, bir ok, bir kutu. */
function flip(): Grid {
  const g = grid(28, 40);
  for (let y = 26; y < 39; y++) {
    const s = Math.floor((y - 26) / 3);
    rect(g, 7 - s, y, 2, 1, C.gray);
    rect(g, 19 + s, y, 2, 1, C.gray);
  }
  rect(g, 13, 26, 2, 11, C.slate);
  rect(g, 3, 1, 22, 3, C.gray);
  rect(g, 3, 1, 22, 1, C.steelLo);
  rect(g, 4, 4, 20, 23, C.paper);
  rect(g, 23, 4, 1, 23, C.tape);
  rect(g, 4, 26, 20, 1, C.tape);
  for (let k = 0; k < 4; k++) rect(g, 20 + k, 26 - k, 4 - k, 1, C.steelLo); // kıvrık köşe
  box(g, 7, 7, 8, 5, C.navy);
  rect(g, 15, 9, 5, 1, C.red);
  rect(g, 19, 9, 1, 6, C.red);
  for (const d of [1, 2]) rect(g, 19 - d, 15 - d, 2 * d + 1, 1, C.red);
  box(g, 13, 17, 9, 5, C.navy);
  return outline(g);
}

/** Projeksiyon sehpası (30×30): tekerlekli sehpa, üstünde projeksiyon. */
function proj(): Grid {
  const g = grid(30, 30);
  slab(g, 5, 2, 20, 8, C.steel, C.white, C.steelLo);
  rect(g, 5, 9, 20, 2, C.gray);
  rect(g, 8, 4, 6, 5, C.night);
  rect(g, 9, 5, 4, 3, C.cyan);
  put(g, 9, 5, C.white);
  for (let k = 0; k < 3; k++) rect(g, 17 + k * 2, 5, 1, 3, C.gray);
  rect(g, 1, 11, 28, 3, C.woodMd);
  rect(g, 1, 11, 28, 1, C.woodLt);
  rect(g, 1, 14, 28, 1, C.woodDk);
  for (const x of [2, 25]) {
    rect(g, x, 15, 3, 11, C.steelLo);
    rect(g, x + 2, 15, 1, 11, C.gray);
    rect(g, x, 26, 3, 3, C.char);
  }
  rect(g, 5, 22, 20, 2, C.gray);
  rect(g, 9, 18, 10, 4, C.slate); // alt rafta toplanmış kablo
  rect(g, 10, 19, 8, 1, C.gray);
  return outline(g);
}

/** Kat tabelası (40×30): iki ayaklı mürdüm levha, yalnız kat numarası. */
function floorSign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.slate, C.lav, C.ink);
  rect(g, 1, 20, 38, 2, C.gold);
  glyphs('22', 2, (x, y) => put(g, 9 + x, 4 + y, C.paper));
  return outline(g);
}

// ── Salon kapısı ─────────────────────────────────────────────────────────────

/**
 * Sürgülü cam kapı (yatay duvar, 16×22). 0 günlük: geçit açık, cam kanat sağa çekili, yeşil ışık. 1 sonuna kadar açık:
 * kanat yok. 2 kapalı: iki kanat buzlu (arkası görünmez), lentoda ve kolda kırmızı ışık.
 */
function door(state: 0 | 1 | 2): Grid {
  const g = wallPiece(arms('ew'), true),
    lit = state === 2 ? C.red : C.mint;
  rect(g, 0, 5, 16, 17, OUTLINE);
  // çelik kasa ve ışıklı lento
  rect(g, 0, 6, 1, 15, C.steelLo);
  rect(g, 15, 6, 1, 15, C.gray);
  rect(g, 1, 6, 14, 3, C.char);
  rect(g, 2, 6, 12, 2, lit);
  if (state === 2) {
    rect(g, 2, 9, 12, 12, C.steel);
    for (const x of [2, 9]) rect(g, x, 9, 2, 12, C.steelHi);
    for (let y = 11; y < 20; y += 3) rect(g, 2, y, 12, 1, C.white);
    rect(g, 7, 9, 2, 12, C.gray); // kanatların birleştiği yer
    rect(g, 5, 12, 6, 5, OUTLINE);
    rect(g, 6, 13, 4, 3, C.red);
    put(g, 6, 13, C.pink);
    return g;
  }
  rect(g, 2, 9, 12, 13, null);
  if (!state) {
    rect(g, 12, 9, 2, 12, C.skyLo + '99');
    rect(g, 11, 9, 1, 12, C.steelHi);
    rect(g, 10, 13, 1, 3, C.mint);
  }
  return g;
}

const three = (k: string, fn: (f: number) => Grid): Record<string, () => Grid> =>
  Object.fromEntries([0, 1, 2].map((f) => [`${k}_${f}`, () => fn(f)]));
const FRAMES: Record<string, () => Grid> = {
  mt_table_a_0: () => tableH(96),
  mt_table_b_0: () => tableH(64),
  mt_table_v_0: tableV,
  mt_seats_an_0: () => seats(4, false),
  mt_seats_as_0: () => seats(4, true),
  mt_seats_bn_0: () => seats(2, false),
  mt_seats_bs_0: () => seats(2, true),
  mt_seats_v_0: seatsV,
  ...three('mt_screen', screen),
  mt_sofa_0: sofa,
  mt_low_0: low,
  mt_bar_0: bar,
  mt_checkin_0: checkin,
  mt_board_0: board,
  mt_pouf_0: pouf,
  mt_plant_0: plant,
  mt_flip_0: flip,
  mt_proj_0: proj,
  mt_sign_0: floorSign,
};
/** Salon kapısı kareleri (`maps.toplanti.walls` → `mt_door`; salon kapıları hep yatay duvarda). */
const DOORS: Record<string, () => Grid> = {
  mt_door_h_0: () => door(0),
  mt_door_h_1: () => door(1),
  mt_door_h_2: () => door(2),
};
registerOfficeArt({ ...FRAMES, ...DOORS });
export const MEETING_DOORS: string[] = Object.keys(DOORS);
/** Toplantı Katı eşya kareleri. */
export const MEETING_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** halı karosu ve koşu yolunun yarı genişliği (blok ortasında; ayna altında aynı) */
const TILE = 32,
  RUN = 22;
const enum M {
  carpet,
  runner,
  hall,
  rug,
}
const RGB = rampRgb([T.carpet, T.runner, T.hall, T.rug]);

/** Seyrek üçgen kakma: karo (tx, ty) → köşe yönü (0–3). Üçer karoluk testere dişi sıra, blok başına iki sıra. */
const INLAY = new Map<string, number>([
  ['1,2', 3],
  ['2,2', 3],
  ['3,2', 3],
  ['6,7', 1],
  ['7,7', 1],
  ['8,7', 1],
]);
const inTri = (d: number, x: number, y: number) =>
  d === 0 ? x + y < TILE : d === 1 ? x > y : d === 2 ? x + y >= TILE : x <= y;

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: dönüşümlü dokunmuş halı karosu, silik derz, seyrek üçgen kakma. */
function base(): Floor {
  if (BASE) return BASE;
  return (BASE = layFloor(M.rug, (x, y, r) => {
    const gx = x % TILE,
      gy = y % TILE,
      tx = Math.floor(x / TILE),
      ty = Math.floor(y / TILE),
      turn = (tx + ty) % 2 === 1,
      tri = INLAY.get(`${tx},${ty}`);
    let l = 3 + (h2(tx, ty, 9) - 0.5) * 0.7;
    // dokuma: karo başına dönen kısa ilmek
    const a = turn ? x : y,
      b = turn ? y : x;
    if (a % 4 === 0 && h2(b >> 2, a, 15) > 0.72) l -= 0.75;
    if (gx === 0 || gy === 0) l -= 0.8;
    if (r < 0.002) l += 0.9;
    // kakma yalnız renk değiştirir (serin gri, aynı açıklık): gölge sanılmaz
    return [tri !== undefined && inTri(tri, gx, gy) ? M.hall : M.carpet, l];
  }));
}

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
  // koşu yolu: blok ortasında boydan boya (yalnız omurga blokları; komşusu da omurga, dikiş yok). Lobide salonun önünde
  // kısa biter: uç şeridi
  runner: (f, p) => {
    const end = Math.min(PK, p.y + p.h);
    for (let y = Math.max(0, p.y); y < end; y++)
      for (let x = PK / 2 - RUN; x < PK / 2 + RUN; x++) {
        const i = idx(x, y),
          d = Math.abs(x + 0.5 - PK / 2),
          // kenara (ve kısa biten uca) uzaklık
          e = Math.min(RUN - d, end < PK ? end - y - 0.5 : RUN),
          // seyrek baklava dokuma: 40 birimde bir, tek ton
          v = Math.abs(((y + 20) % 40) - 20) + d;
        f.mat[i] = M.runner;
        f.lvl[i] =
          e < 1 ? 1.6 : e < 4 ? 3 : 4.3 - (v > 13 && v < 16 ? 1 : 0) - (h2(x, y >> 1, 16) > 0.93 ? 0.9 : 0);
      }
  },
  // tavan ışığı karo karo açar: yuvarlak kademe çizgisi (halka) yok
  lamp: (f, p) => {
    const lo = (v: number) => Math.max(1, Math.floor(v / TILE) * TILE),
      hi = (v: number) => Math.min(PK - 1, Math.ceil(v / TILE) * TILE);
    for (let y = lo(p.y); y < hi(p.y + p.h); y++)
      for (let x = lo(p.x); x < hi(p.x + p.w); x++) {
        const cx = (Math.floor(x / TILE) + 0.5) * TILE,
          cy = (Math.floor(y / TILE) + 0.5) * TILE,
          q = Math.hypot((cx - p.x - p.w / 2) / (p.w / 2), (cy - p.y - p.h / 2) / (p.h / 2));
        if (q < 1) f.lvl[idx(x, y)] += 1.4 * (1 - q * q);
      }
  },
  // salon halısı: serin gri, ince boyuna çizgi
  hall: (f, p) =>
    fill(f, p, M.hall, (x, y) => 3.2 + (x % 8 === 0 ? -0.9 : 0) + (h2(x >> 1, y, 17) > 0.95 ? 0.8 : 0)),
  // kapı eşiği: koşu yoluyla aynı açık halı
  step: (f, p) =>
    fill(f, p, M.runner, (x, y) => (y === 0 || y === p.h - 1 ? 2.6 : 4.2 - (x % 4 === 0 ? 0.9 : 0))),
  // köşe halısı: kanepe, yüksek masa ve sunum alanının altı; ucu yuvarlak, çizgisiz
  rug: (f, p) => {
    const R = 14;
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const ex = Math.max(R - x - 0.5, x + 0.5 - (p.w - R), 0),
          ey = Math.max(R - y - 0.5, y + 0.5 - (p.h - R), 0);
        if (Math.hypot(ex, ey) > R || !inB(p.x + x, p.y + y)) continue;
        const i = idx(p.x + x, p.y + y);
        f.mat[i] = M.rug;
        f.lvl[i] = 3.1 - ((x + y) % 12 < 1 ? 1 : 0) + (h2(p.x + x, p.y + y, 18) > 0.95 ? 0.8 : 0);
      }
  },
};
/** `office-rooms.json maps.toplanti` içinde geçerli işaret adları. */
export const MEETING_MARKS: string[] = Object.keys(PAINTERS);

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json meeting` tonlarındadır. Yönlü işaret yok (ayna aynı). */
export const meetingFloor = (marks: FloorMark[], bodies: FloorBody[]): Uint8ClampedArray =>
  blockFloor(base(), RGB, marks, bodies, (s) => PAINTERS[s]);
