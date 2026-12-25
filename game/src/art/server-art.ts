/**
 * Sunucu Odası (kat 23) çizimleri: Survivor'ın üçüncü yeni mekânı (`docs/design/survivor-mode.md` §5). Kodla çizilir.
 *
 * - Eşya kareleri (`sv_*`): dikey raf sırası (tepeden kabinler, ucunda bize dönük ağ kabini; 3 kare yavaş ışık), yan yana
 *   iki kabin, klima ünitesi, UPS dolabı; süsler ve izleme odasının ekran duvarı. Kural `office-art.ts` ile aynı: 1 px
 *   `#15171c`, ışık sol üst, alt orta çapa. Yazı, marka, işletim sistemi ekranı yok (ekranlarda yalnız soyut grafik).
 * - Zemin: `block-floor.ts` motoru. 32'lik yükseltilmiş karo; blok ortasında delikli soğuk koridor, raf hattının altında
 *   kablo kanalı: ikisi de yukarı-aşağı kesintisiz sürer (mekânın dikey ekseni). Üstüne varyantın `pads` işaretleri (raf
 *   ışığı, soğuk hava, boş raf yeri, yatay kanal…). Renk `palette.json server` rampaları.
 *
 * Oyuna `venue-paint.ts` kaydıyla girer (yalnız sunucu haritasında).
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
  pool,
  rampRgb,
  stain,
  type Floor,
  type FloorBody,
  type FloorMark,
  type Painter,
} from './block-floor';
import PALETTE from './palette.json';

const T = PALETTE.server;

// ── Raflar ──────────────────────────────────────────────────────────────────

/** Işık çiftleri [yanık, kısık]: kare değişiminde ışık sönmez, bir kademe kısılır (yanıp sönme hafif kalsın). */
const LED: [string, string][] = [
  [C.mint, C.green],
  [C.cyan, C.blue],
  [C.mint, C.green],
  [C.amber, C.goldDk],
];
/** `n`. ışığın `f` karesindeki rengi: ışıkların yarısı sabit, diğerleri üç karede bir kısılır. */
const led = (n: number, f: number) => {
  const h = Math.floor(h2(n, 3, 21) * 97),
    p = LED[h % LED.length];
  return p[h % 2 && h % 3 === f ? 1 : 0];
};

/** Kabin ön yüzü (bize dönük): çerçeve, cam kapı ardında raf birimleri ve ışıklar, kulp, süpürgelik. */
function face(g: Grid, x: number, y: number, w: number, h: number, seed: number, f: number) {
  slab(g, x, y, w, h, C.slate, C.gray, C.night);
  rect(g, x + 2, y + 3, w - 4, h - 7, C.night);
  rect(g, x + 2, y + 1, w - 4, 1, C.skyLo); // üst ışık çubuğu
  const units = Math.floor((h - 8) / 3);
  for (let u = 0; u < units; u++) {
    const Y = y + 4 + u * 3,
      kind = Math.floor(h2(u, seed, 5) * 4);
    rect(g, x + 3, Y, w - 6, 2, kind === 3 ? C.deep : C.char);
    if (kind === 3) continue; // boş göz
    rect(g, x + 3, Y, w - 6, 1, C.slate);
    // solda disk yuvası çizgileri, sağda ışıklar
    for (let k = 0; k < Math.floor((w - 16) / 2); k++) put(g, x + 5 + k * 2, Y + 1, kind ? C.gray : C.plum);
    for (let k = 0; k < 3; k++)
      if (k !== kind) put(g, x + w - 5 - k * 2, Y + 1, led(seed * 40 + u * 7 + k, f));
  }
  rect(g, x + w - 2, y + Math.floor(h / 2) - 3, 1, 6, C.steelLo); // kulp
  rect(g, x, y + h - 3, w, 3, C.char);
  rect(g, x + 1, y + h - 3, w - 2, 1, C.night);
}

/** Yandan görülen kabinin tepesi (30×h): solda ön yüzün ışık şeridi, ortada havalandırma, sağda arka kablolar. */
function top(g: Grid, y: number, h: number, seed: number, f: number) {
  rect(g, 1, y, 30, h, C.slate);
  rect(g, 6, y, 20, h, C.gray);
  rect(g, 6, y, 20, 1, C.steelLo);
  rect(g, 6, y, 1, h, C.steelLo);
  rect(g, 25, y + 1, 1, h - 1, C.slate);
  rect(g, 6, y + h - 1, 20, 1, C.slate);
  // havalandırma: ya ızgara ya iki fan
  if (seed % 2)
    for (let j = y + 3; j < y + h - 3; j += 3) {
      rect(g, 9, j, 14, 1, C.night);
      rect(g, 9, j + 1, 14, 1, C.plum);
    }
  else
    for (const cx of [9, 17]) {
      const cy = y + Math.floor((h - 7) / 2);
      rect(g, cx, cy + 1, 7, 5, C.night);
      rect(g, cx + 1, cy, 5, 7, C.night);
      rect(g, cx + 3, cy + 1, 1, 5, C.plum);
      rect(g, cx + 1, cy + 3, 5, 1, C.plum);
      put(g, cx + 3, cy + 3, C.steelLo);
    }
  // ön şerit: ışıklar koridora bakar
  rect(g, 1, y, 5, h, C.night);
  rect(g, 1, y, 1, h, C.plum);
  for (let j = 0; j < Math.floor((h - 2) / 3); j++)
    for (let k = 0; k < 2; k++)
      if (h2(j, seed + k, 8) > 0.24) put(g, 2 + k * 2, y + 2 + j * 3, led(seed * 31 + j * 5 + k, f));
  // arka şerit: demetlenmiş kablo
  rect(g, 26, y, 5, h, C.night);
  rect(g, 27, y, 1, h, C.blue);
  rect(g, 28, y, 1, h, C.tea);
  rect(g, 29, y, 1, h, C.green);
  for (let j = y + 4; j < y + h; j += 7) rect(g, 26, j, 5, 1, C.gray);
  // kabin eki
  rect(g, 1, y + h - 1, 5, 1, C.char);
}

/** Dikey raf sırası (32×h): tepeden `racks` kabin, en önde bize dönük ağ kabini. */
function row(h: number, racks: number[], seed: number, f: number): Grid {
  const g = grid(32, h),
    FH = 32,
    each = (h - 2 - FH) / racks.length;
  racks.forEach((s, k) => {
    const y0 = 1 + Math.round(k * each),
      y1 = 1 + Math.round((k + 1) * each);
    top(g, y0, y1 - y0, s, f);
  });
  face(g, 1, h - 1 - FH, 30, FH, seed, f);
  return outline(g);
}

/** Yan yana iki kabin (48×48), ikisi de bize dönük; sağdakinin kapısı aralık. */
function pair(f: number): Grid {
  const g = grid(48, 48);
  for (const [x, s] of [
    [1, 4],
    [24, 9],
  ]) {
    rect(g, x, 1, 23, 11, C.gray);
    rect(g, x, 1, 23, 1, C.steelLo);
    rect(g, x, 1, 1, 11, C.steelLo);
    rect(g, x + 22, 2, 1, 10, C.slate);
    for (let j = 4; j < 10; j += 3) {
      rect(g, x + 4, j, 14, 1, C.night);
      rect(g, x + 4, j + 1, 14, 1, C.plum);
    }
    face(g, x, 12, 23, 35, s, f);
  }
  return outline(g);
}

/** Klima ünitesi (32×48): açık çelik dolap; tepede fan, önde ekran ve ızgara, altta soğuk hava ağzı. */
function crac(): Grid {
  const g = grid(32, 48);
  rect(g, 1, 1, 30, 17, C.steel);
  rect(g, 1, 1, 30, 1, C.white);
  rect(g, 1, 1, 1, 17, C.white);
  rect(g, 30, 2, 1, 16, C.steelLo);
  // fan: yuvarlak kafes, dört kanat
  for (let y = -7; y <= 7; y++)
    for (let x = -9; x <= 9; x++) {
      const q = Math.hypot(x / 9.4, y / 7.2);
      if (q > 1) continue;
      const blade = Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * 8 + q * 1.5) % 2;
      put(g, 16 + x, 9 + y, q > 0.86 ? C.gray : q < 0.2 ? C.steelHi : blade ? C.gray : C.slate);
    }
  rect(g, 1, 18, 30, 26, C.steelLo);
  rect(g, 1, 18, 30, 1, C.gray);
  rect(g, 1, 19, 1, 25, C.steelHi);
  rect(g, 30, 19, 1, 25, C.gray);
  // ekran: kademe çubuğu
  slab(g, 4, 21, 12, 7, C.deep, C.gray, C.steelHi);
  for (let k = 0; k < 4; k++) rect(g, 6 + k * 2, 26 - k, 1, k + 1, C.cyan);
  rect(g, 20, 22, 2, 2, C.mint);
  rect(g, 24, 22, 2, 2, C.gray);
  rect(g, 20, 26, 7, 1, C.gray);
  // hava ağzı
  rect(g, 3, 31, 26, 11, C.gray);
  for (let y = 32; y < 41; y += 3) {
    rect(g, 4, y, 24, 2, C.night);
    rect(g, 4, y + 1, 24, 1, y > 36 ? C.skyLo : C.slate);
  }
  rect(g, 1, 44, 30, 3, C.char);
  return outline(g);
}

/** UPS / pil dolabı (48×32): iki alçak kabin, pil göstergesi ve şimşek işareti. */
function ups(): Grid {
  const g = grid(48, 32);
  rect(g, 1, 1, 46, 9, C.gray);
  rect(g, 1, 1, 46, 1, C.steelLo);
  rect(g, 1, 1, 1, 9, C.steelLo);
  for (const x of [5, 28]) for (let y = 4; y < 8; y += 2) rect(g, x, y, 15, 1, C.night);
  for (const x of [1, 24]) {
    slab(g, x, 10, 23, 18, C.slate, C.plum, C.night);
    rect(g, x, 10, 23, 1, C.night);
  }
  // sol: pil simgesi, dört dolu dilim
  rect(g, 5, 14, 14, 8, C.steelLo);
  rect(g, 6, 15, 12, 6, C.deep);
  rect(g, 19, 16, 1, 4, C.steelLo);
  for (let k = 0; k < 4; k++) rect(g, 7 + k * 3, 16, 2, 4, k < 3 ? C.mint : C.green);
  // sağ: sarı üçgende şimşek
  for (let y = 0; y < 9; y++)
    rect(g, 35 - Math.floor(y / 1.6), 13 + y, 1 + 2 * Math.floor(y / 1.6), 1, C.goldHi);
  for (const [x, y] of [
    [35, 15],
    [35, 16],
    [34, 17],
    [35, 17],
    [36, 17],
    [35, 18],
    [35, 19],
    [34, 20],
  ])
    put(g, x, y, C.night);
  for (const x of [4, 28])
    for (let k = 0; k < 7; k++) rect(g, x + k * 2 + (x > 20 ? 0 : 1), 25, 1, 2, C.night);
  rect(g, 1, 28, 46, 3, C.char);
  return outline(g);
}

// ── Süsler ──────────────────────────────────────────────────────────────────

/** Kablo makarası (28×26): iki ahşap yanak arasında sarılı kablo. */
function reel(): Grid {
  const g = grid(28, 26);
  // üst/alt yanak: basık elips (tepe yüzü görünür), kalınlığı altta koyu
  const disc = (y0: number) => {
    const W = [16, 22, 24, 26, 26, 24, 22, 16];
    W.forEach((w, k) => rect(g, 14 - w / 2, y0 + k + 2, w, 1, C.woodDk));
    W.forEach((w, k) => rect(g, 14 - w / 2, y0 + k, w, 1, k ? C.woodLt : C.woodHi));
  };
  disc(15);
  for (let k = 0; k < 8; k++) {
    rect(g, 4, 9 + k, 20, 1, k % 3 === 2 ? C.navy : C.blue);
    put(g, 5, 9 + k, k % 3 === 2 ? C.blue : C.sky);
    rect(g, 21, 9 + k, 3, 1, C.navy);
  }
  disc(1);
  rect(g, 10, 4, 8, 2, C.woodMd);
  rect(g, 12, 4, 4, 2, C.night);
  rect(g, 6, 5, 3, 1, C.wood);
  rect(g, 19, 3, 3, 1, C.wood);
  return outline(g);
}

/** Takım çantası (24×18): bordo kasa, çelik mandal, kulp, yanında tornavida. */
function tools(): Grid {
  const g = grid(24, 18);
  rect(g, 7, 1, 10, 2, C.gray);
  rect(g, 7, 3, 2, 2, C.gray);
  rect(g, 15, 3, 2, 2, C.gray);
  slab(g, 1, 5, 22, 5, C.maroon, C.tea, C.teaDk);
  slab(g, 1, 10, 22, 7, C.maroon, C.maroon, C.teaDk);
  rect(g, 1, 10, 22, 1, C.night);
  for (const x of [5, 16]) rect(g, x, 9, 3, 3, C.steelLo);
  rect(g, 10, 12, 4, 2, C.teaDk);
  return outline(g);
}

/** Uyarı dubası (16×20): turuncu koni, iki açık bant, kare taban. */
function cone(): Grid {
  const g = grid(16, 20);
  for (let y = 1; y < 16; y++) {
    const half = 1 + Math.floor((y * 4.2) / 15),
      c = (y > 5 && y < 8) || (y > 10 && y < 13) ? C.paper : C.orange;
    rect(g, 8 - half, y, half * 2, 1, c);
    put(g, 8 - half, y, c === C.paper ? C.white : C.goldHi);
    put(g, 7 + half, y, c === C.paper ? C.steelLo : C.tea);
  }
  rect(g, 1, 15, 14, 3, C.tea);
  rect(g, 1, 15, 14, 1, C.orange);
  rect(g, 2, 18, 12, 1, C.char);
  return outline(g);
}

/** Yer kapağı açık karo (50×34): kare boşlukta kablolar, yana konmuş kapak ve iki vantuz. */
function openTile(): Grid {
  const g = grid(50, 34);
  // boşluk: kenar profili, karanlık, dipte kablolar
  rect(g, 1, 3, 28, 28, C.gray);
  rect(g, 1, 3, 28, 1, C.steelLo);
  rect(g, 1, 3, 1, 28, C.steelLo);
  rect(g, 3, 5, 24, 24, C.ink);
  rect(g, 3, 5, 24, 5, C.night);
  for (let x = 3; x < 27; x++) {
    const w = Math.round(Math.sin(x / 4) * 2);
    rect(g, x, 14 + w, 1, 2, C.blue);
    rect(g, x, 19 - w, 1, 2, C.tea);
    rect(g, x, 24 + Math.round(w / 2), 1, 2, C.green);
  }
  rect(g, 9, 11, 2, 18, C.slate);
  rect(g, 20, 11, 2, 18, C.slate);
  // kapak: boşluğun sağına yaslanmış karo
  slab(g, 31, 6, 18, 24, C.gray, C.steelLo, C.slate);
  rect(g, 31, 28, 18, 3, C.slate);
  for (let y = 10; y < 26; y += 4) for (let x = 35; x < 46; x += 4) rect(g, x, y, 2, 2, C.slate);
  for (const y of [11, 21]) {
    rect(g, 37, y, 6, 4, C.char);
    rect(g, 38, y, 4, 1, C.steelLo);
  }
  return outline(g);
}

/** Merdiven (24×40): açık A merdiven, sarı basamak. */
function ladder(): Grid {
  const g = grid(24, 40);
  for (let y = 2; y < 38; y++) {
    const s = Math.floor(y / 6);
    rect(g, 7 - s, y, 2, 1, C.steelHi);
    rect(g, 15 + s, y, 2, 1, C.steelLo);
    if (y > 5) rect(g, 9 - Math.floor(y / 14), y, 1, 1, C.gray);
    if (y > 5) rect(g, 14 + Math.floor(y / 14), y, 1, 1, C.gray);
  }
  for (let y = 7; y < 37; y += 6) {
    const s = Math.floor(y / 6);
    rect(g, 9 - s, y, 6 + 2 * s, 2, C.gold);
    rect(g, 9 - s, y + 1, 6 + 2 * s, 1, C.goldDk);
  }
  rect(g, 6, 1, 12, 3, C.gold);
  rect(g, 6, 1, 12, 1, C.goldHi);
  rect(g, 1, 37, 3, 2, C.char);
  rect(g, 20, 37, 3, 2, C.char);
  return outline(g);
}

/** Gazlı söndürme tüpleri (26×36): iki bordo tüp, vana ve ortak boru. */
function gas(): Grid {
  const g = grid(26, 36);
  rect(g, 4, 1, 18, 2, C.steelLo);
  rect(g, 4, 1, 18, 1, C.steelHi);
  for (const x of [2, 14]) {
    rect(g, x + 3, 3, 4, 4, C.gray);
    rect(g, x + 4, 3, 1, 4, C.steelLo);
    rect(g, x, 7, 10, 25, C.maroon);
    round(g, x, 7, 10, 25);
    rect(g, x + 1, 8, 2, 22, C.red);
    rect(g, x + 8, 9, 2, 22, C.teaDk);
    rect(g, x, 14, 10, 4, C.paper);
    rect(g, x + 8, 14, 2, 4, C.steelLo);
    rect(g, x + 3, 15, 4, 2, C.goldDk);
  }
  rect(g, 1, 24, 24, 2, C.gray);
  rect(g, 1, 32, 24, 3, C.char);
  return outline(g);
}

/** Bakım arabası (30×32): tekerlekli sehpa, üstünde açık dizüstü (yazısız çubuk grafik). */
function cart(): Grid {
  const g = grid(30, 32);
  slab(g, 7, 1, 17, 11, C.slate, C.gray, C.night);
  rect(g, 9, 3, 13, 7, C.deep);
  for (const [x, h, c] of [
    [10, 2, C.cyan],
    [13, 4, C.cyan],
    [16, 3, C.mint],
    [19, 5, C.cyan],
  ] as const)
    rect(g, x, 10 - h, 2, h, c);
  rect(g, 5, 12, 21, 3, C.steelLo);
  rect(g, 6, 13, 18, 1, C.gray);
  rect(g, 1, 15, 28, 3, C.steel);
  rect(g, 1, 15, 28, 1, C.white);
  rect(g, 1, 18, 28, 1, C.gray);
  for (const x of [2, 25]) {
    rect(g, x, 19, 3, 9, C.steelLo);
    rect(g, x + 2, 19, 1, 9, C.gray);
    rect(g, x, 28, 3, 3, C.char);
  }
  rect(g, 5, 24, 20, 2, C.gray);
  rect(g, 8, 20, 9, 4, C.navy);
  rect(g, 8, 20, 9, 1, C.blue);
  return outline(g);
}

/** İzleme duvarı (96×36), 3 kare: ortada düğüm haritası, solda çizgi, sağda çubuk grafik. Yazı yok. */
function screens(f: number): Grid {
  const g = grid(96, 36);
  rect(g, 1, 1, 94, 30, C.char);
  rect(g, 1, 1, 94, 1, C.gray);
  const pane = (x: number, y: number, w: number, h: number) => {
    slab(g, x, y, w, h, C.night, C.slate, C.slate);
    rect(g, x + 1, y + 1, w - 2, h - 2, C.deep);
  };
  // sol iki ekran: üstteki çizgi yavaşça akar, alttaki sabit
  for (const [y, c, s] of [
    [3, C.cyan, f * 2],
    [17, C.mint, 5],
  ] as const) {
    pane(3, y, 26, 13);
    rect(g, 5, y + 10, 22, 1, C.slate);
    for (let x = 0; x < 22; x++)
      put(g, 5 + x, y + 6 + Math.round(Math.sin((x + s) / 2.6) * 2 + Math.sin((x + s) / 1.3)), c);
  }
  // orta büyük ekran: düğümler ve bağlar
  pane(31, 3, 34, 27);
  const N = [
    [37, 9],
    [48, 7],
    [59, 10],
    [41, 18],
    [54, 19],
    [36, 25],
    [48, 25],
    [60, 25],
  ];
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 3],
    [1, 4],
    [2, 4],
    [3, 5],
    [3, 6],
    [4, 6],
    [4, 7],
  ])
    for (let k = 0; k <= 12; k++)
      put(
        g,
        Math.round(N[a][0] + ((N[b][0] - N[a][0]) * k) / 12),
        Math.round(N[a][1] + ((N[b][1] - N[a][1]) * k) / 12),
        C.navy,
      );
  N.forEach(([x, y], k) => {
    rect(g, x - 1, y - 1, 3, 3, k === 4 ? C.amber : k % 3 === f ? C.skyHi : C.sky);
  });
  // sağ iki ekran: çubuklar ve doluluk
  pane(67, 3, 26, 13);
  for (let k = 0; k < 7; k++) {
    const h = 3 + Math.round(h2(k, 2, 3) * 5) + ((k + f) % 3 === 0 ? 1 : 0);
    rect(g, 70 + k * 3, 14 - h, 2, h, k === 5 ? C.amber : C.blue);
  }
  pane(67, 17, 26, 13);
  for (let k = 0; k < 3; k++) {
    rect(g, 70, 20 + k * 3, 20, 2, C.slate);
    rect(g, 70, 20 + k * 3, [14, 9, 17][k] + ((f + k) % 3), 2, [C.mint, C.cyan, C.mint][k]);
  }
  rect(g, 1, 31, 94, 2, C.night);
  for (const x of [14, 78]) rect(g, x, 33, 4, 2, C.gray);
  return outline(g);
}

/** Operatör masası (72×36): üç ekranlı uzun masa, önünde iki koltuk. */
function desk(): Grid {
  const g = grid(72, 36);
  rect(g, 1, 12, 70, 9, C.steelLo);
  rect(g, 1, 12, 70, 1, C.steelHi);
  rect(g, 1, 20, 70, 1, C.gray);
  rect(g, 1, 21, 70, 6, C.slate);
  rect(g, 1, 21, 70, 1, C.night);
  for (const x of [1, 68]) rect(g, x, 21, 3, 9, C.gray);
  for (const [x, c] of [
    [6, C.cyan],
    [27, C.mint],
    [48, C.cyan],
  ] as const) {
    slab(g, x, 1, 18, 11, C.char, C.gray, C.night);
    rect(g, x + 2, 3, 14, 7, C.deep);
    for (let k = 0; k < 12; k++) put(g, x + 3 + k, 7 - Math.round(Math.sin((k + x) / 2) * 2), c);
    rect(g, x + 7, 12, 4, 2, C.gray);
    rect(g, x + 3, 15, 11, 3, C.gray);
    rect(g, x + 3, 15, 11, 1, C.steel);
  }
  for (const x of [15, 42]) {
    rect(g, x, 19, 15, 11, C.navy);
    round(g, x, 19, 15, 11);
    rect(g, x + 1, 20, 13, 1, C.blue);
    rect(g, x + 1, 20, 1, 8, C.blue);
    rect(g, x + 6, 30, 3, 2, C.gray);
    rect(g, x + 2, 32, 11, 2, C.char);
  }
  return outline(g);
}

/** Kat tabelası (40×30): iki ayaklı lacivert levha, yalnız kat numarası. */
function floorSign(): Grid {
  const g = grid(40, 30);
  for (const x of [8, 30]) rect(g, x, 22, 2, 7, C.gray);
  slab(g, 1, 1, 38, 22, C.navy, C.blue, C.ink);
  rect(g, 1, 20, 38, 2, C.cyan);
  glyphs('23', 2, (x, y) => put(g, 9 + x, 4 + y, C.paper));
  return outline(g);
}

const three = (k: string, fn: (f: number) => Grid): Record<string, () => Grid> =>
  Object.fromEntries([0, 1, 2].map((f) => [`${k}_${f}`, () => fn(f)]));
const FRAMES: Record<string, () => Grid> = {
  ...three('sv_row_a', (f) => row(80, [1, 2], 1, f)),
  ...three('sv_row_b', (f) => row(64, [3], 2, f)),
  ...three('sv_row_c', (f) => row(80, [4, 5], 3, f)),
  ...three('sv_pair', pair),
  sv_crac_0: crac,
  sv_ups_0: ups,
  sv_reel_0: reel,
  sv_tools_0: tools,
  sv_cone_0: cone,
  sv_tile_0: openTile,
  sv_ladder_0: ladder,
  sv_gas_0: gas,
  sv_cart_0: cart,
  ...three('sv_screens', screens),
  sv_desk_0: desk,
  sv_sign_0: floorSign,
};
registerOfficeArt(FRAMES);
/** Sunucu Odası eşya kareleri (kapı ofisin cam kapısı). */
export const SERVER_FRAMES: string[] = Object.keys(FRAMES);

// ── Zemin ────────────────────────────────────────────────────────────────────

/** yükseltilmiş karo kenarı: raf sırası (32) tam bir karo sütununa oturur */
const TILE = 32,
  /** raf hattının ortası (blok koordinatı; ayna altında aynı) ve kanalın yarı genişliği */
  RAILS = [80, 240],
  DUCT = 7;
const enum M {
  plate,
  perf,
  ice,
  mint,
  mist,
  duct,
  rubber,
  line,
  blue,
  amber,
  green,
}
const RGB = rampRgb([
  T.plate,
  T.perf,
  T.ice,
  T.mint,
  T.mist,
  T.duct,
  T.rubber,
  T.line,
  T.blue,
  T.amber,
  T.green,
]);

/** Kanal kesiti (merkezden `d` piksel, boyuna `a`): kenar profili, dipte üç kablo, seyrek köprü çubuğu. */
function channel(d: number, a: number): [M, number] {
  const e = Math.abs(d + 0.5);
  if (e > DUCT - 1) return [M.duct, d < 0 ? 6.4 : 1];
  if (a % 32 >= 30) return [M.duct, a % 32 === 30 ? 6 : 1.6];
  if (d === -4 || d === -3) return [M.blue, d === -4 ? 3.4 : 1.6];
  if (d === 0 || d === 1) return [M.amber, d === 0 ? 3 : 1.2];
  if (d === 3 || d === 4) return [M.green, d === 3 ? 2.6 : 1];
  return [M.duct, 0.4];
}

let BASE: Floor | null = null;
/** Bütün blokların ortak tabanı: karo ızgarası, ortada delikli soğuk koridor, iki raf hattında kablo kanalı. */
function base(): Floor {
  if (BASE) return BASE;
  return (BASE = layFloor(M.duct, (x, y, r) => {
    for (const c of RAILS) if (x >= c - DUCT && x < c + DUCT) return channel(x - c, y);
    const gx = x % TILE,
      gy = y % TILE,
      tx = Math.floor(x / TILE),
      ty = Math.floor(y / TILE),
      cold = tx === 4 || tx === 5;
    // ton karo başına tek: kademe sınırı karonun içinden geçmez (düzenli ızgara)
    let l = 3 + (h2(tx, ty, 9) - 0.5) * 0.98;
    if (gx === 0 || gy === 0) l -= 1.7;
    else if (gx === 1 || gy === 1) l += 0.8;
    else if (gx === TILE - 1 || gy === TILE - 1) l -= 0.6;
    if (cold) {
      // delikli karo: 2×2 delik, 6 px aralık
      const hx = gx - 6,
        hy = gy - 6;
      if (hx >= 0 && hy >= 0 && hx < 20 && hy < 20 && hx % 6 < 2 && hy % 6 < 2) l -= 1.9;
    } else if ((gx === 4 || gx === 27) && (gy === 4 || gy === 27)) l -= 1.3; // köşe vidası
    if (r < 0.0012) l -= 0.8;
    return [cold ? M.perf : M.plate, l];
  }));
}

/** raf ışığının dışa yayılması: `glow` işareti raf kutusundan bu kadar taşar */
const SPILL = 18;
/** Raf ışığı: rafın iki yanına ve önüne vurur, arkasına vurmaz (çepeçevre halka seçim/alan işareti sanılır). */
const glow =
  (m: M): Painter =>
  (f, p) => {
    for (let y = Math.max(1, p.y); y < Math.min(PK - 1, p.y + p.h); y++)
      for (let x = Math.max(1, p.x); x < Math.min(PK - 1, p.x + p.w); x++) {
        const i = idx(x, y),
          dx = Math.max(p.x + SPILL - x, x - (p.x + p.w - 1 - SPILL), 0),
          dy = Math.max((p.y + SPILL + 10 - y) * 1.6, y - (p.y + p.h - 1 - SPILL), 0),
          q = 1 - Math.hypot(dx, dy) / SPILL;
        if (q <= 0 || f.mat[i] >= M.duct) continue;
        f.lvl[i] += q > 0.66 ? 0.9 : q > 0.33 ? 0.4 : 0;
        f.mat[i] = m;
      }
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
  lamp: pool(1.9),
  'glow-b': glow(M.ice),
  'glow-g': glow(M.mint),
  // soğuk hava: delikli karodan süzülen, üst üste ince yatay buğu çizgileri (uçları sivri, konumdan belirli)
  mist: (f, p) => {
    for (let k = 0, y0 = p.y + 5; y0 < p.y + p.h - 5; k++, y0 += 9) {
      const t = (2 * (y0 - p.y)) / p.h - 1,
        L = Math.round((p.w / 2) * Math.sqrt(1 - t * t) * (0.45 + h2(k, p.y, 31) * 0.5)),
        cx = Math.round(p.x + p.w / 2 + (h2(k, p.x, 32) - 0.5) * (p.w - 2 * L) * 0.8),
        y1 = y0 + Math.round(h2(k, p.w, 33) * 3);
      for (let x = cx - L; x <= cx + L; x++) {
        const e = 1 - Math.abs(x - cx) / L,
          up = 1 + Math.round(e * 1.6 + noise(x, y1, 10, 34) * 1.2),
          dn = Math.round(e * 1.5);
        for (let y = y1 - up; y <= y1 + dn; y++) {
          if (x < 1 || y < 1 || x >= PK - 1 || y >= PK - 1) continue;
          const i = idx(x, y);
          if (f.mat[i] >= M.duct)
            f.lvl[i] += 1.2; // kanalın üstünde yalnız açar
          else if (f.mat[i] !== M.mist) {
            f.mat[i] = M.mist;
            f.lvl[i] += y === y1 - up || e < 0.3 ? -0.5 : 0.3;
          }
        }
      }
    }
  },
  // boş raf yeri: karonun köşelerinde L işareti
  bay: (f, p) => {
    for (const [x, y, sx, sy] of [
      [p.x, p.y, 1, 1],
      [p.x + p.w - 1, p.y, -1, 1],
      [p.x, p.y + p.h - 1, 1, -1],
      [p.x + p.w - 1, p.y + p.h - 1, -1, -1],
    ])
      for (let k = 0; k < 9; k++)
        for (const t of [0, 1]) {
          stain(f, x + sx * k, y + sy * t, M.line, 0.9);
          stain(f, x + sx * t, y + sy * k, M.line, 0.9);
        }
  },
  // yatay kablo kanalı: raf hattındaki kanala bağlanır
  duct: (f, p) => {
    for (let y = 0; y < p.h; y++)
      for (let x = p.x; x < p.x + p.w; x++) {
        if (!inB(x, p.y + y)) continue;
        const i = idx(x, p.y + y);
        [f.mat[i], f.lvl[i]] = channel(y - p.h / 2, x);
      }
  },
  // klima önü yer ızgarası
  vent: (f, p) =>
    fill(f, p, M.duct, (x, y) =>
      x < 2 || y < 2 || x >= p.w - 2 || y >= p.h - 2 ? 6 : x % 4 < 2 ? 4.4 : 0.6,
    ),
  // antistatik paspas: koyu, tırtıklı, açık kenar
  mat: (f, p) =>
    fill(f, p, M.rubber, (x, y) =>
      x === 0 || y === 0 ? 5.6 : x === p.w - 1 || y === p.h - 1 ? 0.6 : y % 4 === 1 ? 1.6 : 3,
    ),
  // izleme odasının halısı
  noc: (f, p) =>
    fill(f, p, M.rubber, (x, y, i) => {
      const gx = (p.x + x) % 16,
        gy = (p.y + y) % 16,
        t = (((p.x + x) >> 4) + ((p.y + y) >> 4)) & 1;
      return 3.4 + (t ? 0.6 : -0.3) - (gx === 0 || gy === 0 ? 1.2 : 0) + (f.rough[i] - 0.5) * 0.8;
    }),
};
/** `office-rooms.json maps.sunucu` içinde geçerli işaret adları. */
export const SERVER_MARKS: string[] = Object.keys(PAINTERS);

/** Bir varyantın 320×320 blok zemini: bütün pikseller `palette.json server` tonlarındadır. Yönlü işaret yok (ayna aynı). */
export const serverFloor = (marks: FloorMark[], bodies: FloorBody[]): Uint8ClampedArray =>
  blockFloor(base(), RGB, marks, bodies, (s) => PAINTERS[s]);
