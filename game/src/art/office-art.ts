/**
 * F6N kat planı sprite seti (F6K plan A1 + A2): duvar/cam bölme/kapı/asansör/resepsiyon, bölge ikonları,
 * bölge mobilyaları ve döşenebilir zemin karoları. Kodla çizilir (elle PNG yok), tek doku `office`;
 * Phaser'da `addOfficeArtTexture(scene)`. Kare adı `<sprite>_<i>` (atlas kuralı).
 *
 * Kurallar (docs/art/pixel-artist-brief.md): ışık sol üst; nesneler 1 px `#15171c` dış çizgili; renkler OF!İŞ
 * paletinden (art/palette.json). Zemin karoları çizgisiz ve 16×16 döşenir. Cam yüzeyler yarı saydam
 * (`#rrggbbaa`, renk yine paletten). Açı: mevcut ofis eşyalarıyla (`pdesk`, `prack`…) aynı 3/4 kuşbakışı.
 *
 * Yerleşim (Engineer, F6M):
 * - Duvar ve cam: 16'lık ızgara. Kare 16×22, orijin (0,0) hücrenin sol üstü; üstte 6 px başlık (cap), altında
 *   16 px ön yüz (yalnız yatay kollar ve dikey uç), 6 px aşağıdaki hücreye taşar. Ad `wall_<kollar>_0`,
 *   `glass_<kollar>_0`; kollar `n e s w` alt kümesi bu sırayla: `ew` yatay, `ns` dikey, `es` köşe, `new` T, `nesw` artı.
 *   Derinlik: hücre alt kenarı (y + 16) ile sırala.
 * - Kapılar aynı ızgarada: `door_h_*` / `glassdoor_h_*` yatay duvarda (ew), `*_v_*` dikey duvarda (ns); `_0` kapalı, `_1` açık.
 * - Diğer eşyalar: orijin alt orta (0.5, 1), derinlik y; mevcut `officeProps` gibi.
 */

export type Px = string | null;
export interface Grid {
  w: number;
  h: number;
  px: Px[];
}

export const OUTLINE = '#15171c';
const O = OUTLINE;

// Palet (art/palette.json)
export const C = {
  white: '#f5f1ff',
  paper: '#f4f0e6',
  steelHi: '#eceef2',
  steel: '#c9d1de',
  steelLo: '#b4c0ce',
  gray: '#5c6270',
  slate: '#3a3646',
  char: '#2b2a2e',
  night: '#1d1a22',
  deep: '#26232c',
  plum: '#5a506e',
  plumHi: '#6b5684',
  lav: '#8f78a6',
  woodHi: '#e2b08c',
  woodLt: '#b08a62',
  wood: '#9a6c43',
  woodMd: '#8a6a48',
  woodDk: '#6a4a32',
  maroon: '#5a2f2a',
  umber: '#2a241f',
  tape: '#eadfc4',
  gold: '#e3bf55',
  goldHi: '#ffd84d',
  goldDk: '#8a6d00',
  green: '#3fa66b',
  mint: '#5be0a3',
  sage: '#9fbc87',
  moss: '#7b986a',
  teal: '#2c4439',
  navy: '#2c3e66',
  ink: '#1e1a2b',
  sky: '#8fb8ff',
  skyLo: '#86a9cf',
  skyHi: '#bcd6f0',
  cyan: '#4fd3ff',
  blue: '#5b8cff',
  red: '#ff5d73',
  tea: '#d48a2a',
  teaDk: '#5a1622',
  orange: '#ff9a3c',
  amber: '#ffa24d',
  mustard: '#e6a23c',
  pink: '#ffd6de',
  carpet: '#29233a',
} as const;
/** zemin tonları (palette.json floor; Cenk 2026-12-19 varyant 2: meşe parke + gri halıfleks koridor) */
const F = {
  oak: C.woodLt,
  oakAlt: '#a67f58',
  oakSeam: C.woodMd,
  oakHi: '#c49a70',
  oakGrain: '#9a7a56',
} as const;
const GLASS = C.skyLo + '88';
const GLASS_HI = C.skyHi + 'cc';
const STEAM = C.white + '99';

export const grid = (w: number, h: number): Grid => ({ w, h, px: Array<Px>(w * h).fill(null) });
const inside = (g: Grid, x: number, y: number) => x >= 0 && y >= 0 && x < g.w && y < g.h;
const get = (g: Grid, x: number, y: number): Px => (inside(g, x, y) ? g.px[y * g.w + x] : null);
export function put(g: Grid, x: number, y: number, c: Px) {
  if (inside(g, x, y)) g.px[y * g.w + x] = c;
}
export function rect(g: Grid, x: number, y: number, w: number, h: number, c: Px) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(g, i, j, c);
}
/** Gölgeli kutu: gövde, üst sıra + sol sütun ışık, sağ sütun + alt sıra gölge (ışık sol üst). */
export function slab(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  lo: string,
) {
  rect(g, x, y, w, h, base);
  rect(g, x, y, w, 1, hi);
  rect(g, x, y, 1, h, hi);
  rect(g, x + w - 1, y + 1, 1, h - 1, lo);
  rect(g, x + 1, y + h - 1, w - 1, 1, lo);
}
/** Köşeleri 1 px yuvarlar (köşe pikselini siler). */
export function round(g: Grid, x: number, y: number, w: number, h: number) {
  put(g, x, y, null);
  put(g, x + w - 1, y, null);
  put(g, x, y + h - 1, null);
  put(g, x + w - 1, y + h - 1, null);
}
/** Dolu bir piksele 4 komşu boş pikselleri dış çizgi yapar (kanvasta 1 px pay bırakılır). */
export function outline(g: Grid): Grid {
  const src = g.px.slice();
  const filled = (x: number, y: number) => inside(g, x, y) && src[y * g.w + x] !== null;
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++)
      if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)))
        g.px[y * g.w + x] = O;
  return g;
}
/** Harf haritasından ızgara (`.` boş), sonra dış çizgi. */
function fromMap(rows: string[], pal: Record<string, string>): Grid {
  const g = grid(rows[0].length + 2, rows.length + 2);
  rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && put(g, x + 1, y + 1, pal[ch])));
  return outline(g);
}

// ── A1 · Duvar ve cam bölme ──────────────────────────────────────────────────

interface Arms {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}
const ARM_SETS: string[] = [];
for (let m = 1; m < 16; m++)
  ARM_SETS.push(['n', 'e', 's', 'w'].filter((_, i) => m & (1 << (3 - i))).join(''));
export const arms = (s: string): Arms => ({
  n: s.includes('n'),
  e: s.includes('e'),
  s: s.includes('s'),
  w: s.includes('w'),
});

/**
 * Döşenebilir duvar parçası, 16×22. Başlık (cap) y 0–5: merkez x 5–10 + kollar; güney kolu x 5–10 hücre sonuna kadar.
 * Ön yüz y 6–21: yatay kolların altında ve (güney kolu yoksa) merkezin altında. Hücre kenarına değen kol uçları
 * çizgisiz (komşu parçaya bağlanır), diğer bütün kenarlar 1 px dış çizgi.
 */
export function wallPiece(a: Arms, glass: boolean): Grid {
  const g = grid(16, 22);
  const cap = (x: number, y: number) =>
    (y >= 0 && y <= 5 && ((x >= 5 && x <= 10) || (a.w && x >= 0 && x <= 4) || (a.e && x >= 11 && x <= 15))) ||
    (a.s && x >= 5 && x <= 10 && y >= 6 && y <= 15);
  const face = (x: number, y: number) =>
    y >= 6 &&
    y <= 21 &&
    ((a.w && x >= 0 && x <= 4) || (a.e && x >= 11 && x <= 15) || (!a.s && x >= 5 && x <= 10));
  // komşu parçaya açık kenar: bu yönde dış çizgi yok
  const open = (x: number, y: number) =>
    (y < 0 && a.n && x >= 5 && x <= 10) ||
    (x < 0 && a.w) ||
    (x > 15 && a.e) ||
    (y === 16 && a.s && x >= 5 && x <= 10);
  const edge = (
    x: number,
    y: number,
    self: (x: number, y: number) => boolean,
    ok?: (x: number, y: number) => boolean,
  ) =>
    [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ].some(([u, v]) => !open(u, v) && !self(u, v) && !(ok && ok(u, v)));
  for (let y = 0; y < 22; y++)
    for (let x = 0; x < 16; x++) {
      if (cap(x, y)) put(g, x, y, edge(x, y, cap) ? O : 'cap');
      else if (face(x, y)) put(g, x, y, edge(x, y, face, cap) ? O : 'face');
    }
  // boyama: başlık ışık sol üst; ön yüz düz duvar ya da cam
  for (let y = 0; y < 22; y++)
    for (let x = 0; x < 16; x++) {
      const p = get(g, x, y);
      if (p === 'cap') {
        const nearO = [get(g, x - 1, y), get(g, x, y - 1), get(g, x + 1, y), get(g, x, y + 1)].includes(O);
        const hi = get(g, x - 1, y) === O || get(g, x, y - 1) === O;
        if (glass) put(g, x, y, nearO ? (hi ? C.steelHi : C.steelLo) : GLASS);
        else
          put(
            g,
            x,
            y,
            hi ? C.steelHi : get(g, x + 1, y) === O || get(g, x, y + 1) === O ? C.steelLo : C.steel,
          );
      } else if (p === 'face') {
        let c: string;
        if (glass) {
          if (y === 6) c = C.gray;
          else if (y >= 19) c = C.gray;
          else if (x === 0 && a.w) c = C.steelLo;
          else if (((x - y + 64) % 16 === 3 || (x - y + 64) % 16 === 4) && y >= 8 && y <= 15) c = GLASS_HI;
          else c = GLASS;
        } else {
          if (y === 6) c = C.slate;
          else if (y >= 18) c = C.char;
          else c = C.gray;
        }
        put(g, x, y, c);
      }
    }
  return g;
}

/** Yatay duvarda kapı (ew), 16×22: başlık geçer, ön yüzde kapı kanadı; açıkta geçit + kenara açılmış kanat. */
function doorH(openDoor: boolean, glass: boolean): Grid {
  const g = wallPiece(arms('ew'), glass);
  rect(g, 2, 6, 12, 15, O); // kasa
  if (!openDoor) {
    if (glass) {
      rect(g, 3, 7, 10, 13, GLASS);
      rect(g, 3, 7, 10, 1, C.steelLo);
      rect(g, 7, 7, 2, 13, C.steelLo); // iki kanat birleşimi
      rect(g, 6, 11, 1, 4, C.steel);
      rect(g, 9, 11, 1, 4, C.steel);
      put(g, 4, 9, GLASS_HI);
      put(g, 5, 10, GLASS_HI);
      put(g, 4, 10, GLASS_HI);
    } else {
      slab(g, 3, 7, 10, 13, C.wood, C.woodLt, C.woodDk);
      rect(g, 5, 9, 6, 4, C.woodMd); // panel
      rect(g, 5, 9, 6, 1, C.woodDk);
      rect(g, 5, 14, 6, 4, C.woodMd);
      rect(g, 5, 14, 6, 1, C.woodDk);
      put(g, 11, 13, C.goldHi); // kol
      put(g, 10, 13, C.gold);
    }
  } else {
    rect(g, 3, 7, 10, 13, null); // geçit: zemin görünür
    if (glass) {
      // sürgülü cam: kanat sağa kaymış
      rect(g, 10, 7, 3, 13, GLASS);
      rect(g, 10, 7, 1, 13, C.steelLo);
    } else {
      rect(g, 11, 7, 2, 13, C.woodLt); // içe açılmış kanadın kenarı
      rect(g, 12, 7, 1, 13, C.woodDk);
    }
    rect(g, 3, 7, 8, 1, C.slate); // üst kasa gölgesi
  }
  return g;
}

/** Dikey duvarda kapı (ns), 16×22: kuşbakışı kanat; açıkta boşluk + menteşeden doğuya açılmış kanat. */
function doorV(openDoor: boolean, glass: boolean): Grid {
  const g = wallPiece(arms('ns'), glass);
  if (!openDoor) {
    rect(g, 6, 2, 4, 12, glass ? GLASS : C.wood);
    rect(g, 6, 2, 1, 12, glass ? C.steelLo : C.woodLt);
    rect(g, 6, 1, 4, 1, O);
    rect(g, 6, 14, 4, 1, O);
    put(g, 9, 8, glass ? C.steel : C.goldHi);
  } else {
    rect(g, 5, 2, 6, 12, null);
    rect(g, 5, 1, 6, 1, O);
    rect(g, 5, 14, 6, 1, O);
    // menteşe üstte (10,1); kanat doğuya açık
    rect(g, 10, 0, 6, 4, O);
    rect(g, 11, 1, 4, 2, glass ? GLASS : C.wood);
    rect(g, 11, 1, 4, 1, glass ? C.steelLo : C.woodLt);
  }
  return g;
}

// ── A1 · Asansör ve resepsiyon ───────────────────────────────────────────────

/** Asansör kapısı 32×40, 3 kare: 0 kapalı, 1 aralık, 2 açık. Kat göstergesi yalnız ok + nokta (yazı yok). */
function elevator(f: number): Grid {
  const g = grid(32, 40);
  slab(g, 1, 1, 30, 38, C.steelLo, C.steelHi, C.gray);
  // gösterge: ok (kapalıyken yukarı, açılırken yanar) + kat noktaları
  rect(g, 9, 3, 14, 5, C.night);
  const lit = f === 0 ? C.goldDk : C.goldHi;
  put(g, 12, 4, lit);
  rect(g, 11, 5, 3, 1, lit);
  [16, 18, 20].forEach((x, i) => put(g, x, 5, i === 2 ? C.goldHi : C.plum));
  // kapı boşluğu
  rect(g, 3, 9, 26, 1, C.gray);
  const gap = [0, 8, 20][f];
  rect(g, 4, 10, 24, 28, C.slate); // kabin içi
  if (gap) {
    rect(g, 4, 34, 24, 4, C.char); // kabin zemini
    rect(g, 4, 24, 24, 1, C.steelLo); // tutamak
    rect(g, 4, 10, 24, 1, C.night);
  }
  const pw = 12 - gap / 2;
  const panel = (x: number) => {
    rect(g, x, 10, pw, 28, C.steel);
    rect(g, x, 10, 1, 28, C.steelHi);
    if (pw > 6) rect(g, x + Math.floor(pw / 2), 11, 1, 26, C.steelLo);
  };
  panel(4);
  panel(28 - pw);
  if (!gap) rect(g, 15, 10, 1, 28, C.gray); // orta derz
  rect(g, 2, 38, 28, 1, C.gray); // eşik
  // çağırma düğmesi (sağ kasa)
  put(g, 29, 21, C.goldHi);
  put(g, 29, 23, C.gray);
  return outline(g);
}

/** Resepsiyon bankosu 56×34: arkada alçak masa + monitör arkası, önde mermer tezgâh, mor ön panel + altın şerit. */
function reception(): Grid {
  const g = grid(56, 34);
  // arka masa
  rect(g, 4, 7, 48, 5, C.plum);
  rect(g, 4, 7, 48, 1, C.plumHi);
  // monitör arkası + ayak
  slab(g, 30, 1, 12, 8, C.slate, C.plum, C.char);
  rect(g, 35, 9, 2, 2, C.gray);
  // saksı
  slab(g, 46, 6, 5, 5, C.steel, C.steelHi, C.steelLo);
  rect(g, 45, 2, 7, 4, C.green);
  put(g, 46, 1, C.moss);
  put(g, 49, 1, C.green);
  put(g, 47, 2, C.mint);
  put(g, 50, 3, C.teal);
  // ön tezgâh (mermer)
  rect(g, 1, 11, 54, 4, C.steelHi);
  rect(g, 1, 11, 54, 1, C.white);
  rect(g, 1, 14, 54, 1, C.steel);
  round(g, 1, 11, 54, 4);
  // zil + broşür
  rect(g, 12, 9, 3, 2, C.goldHi);
  rect(g, 11, 11, 5, 1, C.goldDk);
  rect(g, 20, 10, 5, 2, C.paper);
  put(g, 21, 10, C.sky);
  // ön panel: dikey çıtalar + altın şerit
  rect(g, 2, 15, 52, 15, C.plumHi);
  for (let x = 5; x < 54; x += 4) rect(g, x, 19, 1, 11, C.plum);
  rect(g, 2, 15, 1, 15, C.lav);
  rect(g, 2, 17, 52, 1, C.gold);
  rect(g, 2, 18, 52, 1, C.goldDk);
  rect(g, 2, 30, 52, 2, C.slate);
  return outline(g);
}

// ── A1 · Bölge ikonları (12×12, uyarı rozeti) ────────────────────────────────

const IP: Record<string, string> = {
  W: C.steelHi,
  w: C.paper,
  g: C.steel,
  G: C.steelLo,
  d: C.gray,
  k: C.char,
  K: C.slate,
  J: C.deep,
  Y: C.goldHi,
  R: C.red,
  T: C.teaDk,
  t: C.tea,
  B: C.navy,
  b: C.blue,
  e: C.mint,
  a: C.cyan,
  h: C.woodHi,
  n: C.woodLt,
  N: C.wood,
  q: C.tape,
};
const ICONS: Record<string, string[]> = {
  // asansör: yukarı ok + iki kanatlı kapı
  zone_elevator_0: [
    '....YY....', //
    '...YYYY...',
    '..........',
    'dddddddddd',
    'dWggkkWggd',
    'dWggkkWggd',
    'dWggkkWggd',
    'dWggkkWggd',
    'dWggkkWggd',
    'dddddddddd',
  ],
  // toplantı: takvim yaprağı, bir gün işaretli
  zone_meeting_0: [
    '..k....k..', //
    'RRkRRRRkRR',
    'RRRRRRRRRR',
    'wwwwwwwwww',
    'wkwkwkwkww',
    'wwwwwwwwww',
    'wkwkwRRwww',
    'wwwwwRRwww',
    'wkwkwwwkww',
    'GGGGGGGGGG',
  ],
  // mutfak: ince belli çay bardağı + tabak
  zone_kitchen_0: [
    '..WWWWWW..', //
    '..TttttT..',
    '..TttttT..',
    '...TttT...',
    '...TttT...',
    '..TttttT..',
    '..TttttT..',
    '..TTTTTT..',
    'WWWWWWWWWW',
    '.GGGGGGGG.',
  ],
  // yönetici: kravat
  zone_manager_0: [
    '..ww..ww..', //
    '...wBBw...',
    '....BB....',
    '...BbbB...',
    '...BbbB...',
    '...BbBB...',
    '..BbbbbB..',
    '..BbbbbB..',
    '...BbbB...',
    '....BB....',
  ],
  // print: kâğıt + yazıcı
  zone_print_0: [
    '..wwwwww..', //
    '..wdddww..',
    '..wwwwww..',
    '..wddddw..',
    'gggggggggg',
    'gWWWWWWWeg',
    'gggggggggg',
    'gddddddddg',
    'gggggggggg',
    'dddddddddd',
  ],
  // sunucu: üç birimli kabin, ışıklar
  zone_server_0: [
    '.KKKKKKKK.', //
    '.KJJJJJJK.',
    '.KJeJaJJK.',
    '.KKKKKKKK.',
    '.KJJJJJJK.',
    '.KJeJeJJK.',
    '.KKKKKKKK.',
    '.KJJJJJJK.',
    '.KJaJeJJK.',
    '.KKKKKKKK.',
  ],
  // depo: bantlı koli
  zone_storage_0: [
    'hhhhhhhhhh', //
    'hhhhqqhhhh',
    'hhhhqqhhhh',
    'nnnnqqnnnN',
    'nnnnqqnnnN',
    'nnnnnnnnnN',
    'nnwwwnnnnN',
    'nnwwwnnnnN',
    'nnnnnnnnnN',
    'NNNNNNNNNN',
  ],
  // metrobüs durağı: önden araç (tabela, geniş cam, farlar, teker)
  zone_bus_0: [
    '.dddddddd.', //
    'ddYYYYYYdd',
    'dbbbbbbbbd',
    'dbWbbbbbbd',
    'dbbbbbbbbd',
    'deeeeeeeed',
    'deeeeeeeed',
    'dYeeeeeeYd',
    'dddddddddd',
    '.kk....kk.',
  ],
  // merdiven: yükselen basamaklar
  zone_stairs_0: [
    '........WW', //
    '........Gd',
    '......WWGd',
    '......GGGd',
    '....WWGGGd',
    '....GGGGGd',
    '..WWGGGGGd',
    '..GGGGGGGd',
    'WWGGGGGGGd',
    'GGGGGGGGGd',
  ],
};

// ── A2 · Bölge mobilyaları ───────────────────────────────────────────────────

/** Uzun toplantı masası 64×28 (6–8 kişilik): ceviz üst, ön kenar, ayaklar; laptop, kâğıt, konferans telefonu. */
function meetingTable(): Grid {
  const g = grid(64, 28);
  rect(g, 6, 19, 3, 7, C.char);
  rect(g, 55, 19, 3, 7, C.char);
  rect(g, 1, 1, 62, 14, C.wood);
  rect(g, 2, 1, 60, 1, C.woodLt);
  rect(g, 1, 2, 1, 12, C.woodLt);
  round(g, 1, 1, 62, 14);
  [
    [10, 5, 10],
    [30, 9, 14],
    [48, 12, 10],
    [18, 12, 6],
  ].forEach(([x, y, w]) => rect(g, x, y, w, 1, C.woodMd));
  rect(g, 2, 15, 60, 3, C.woodDk);
  rect(g, 2, 18, 60, 1, C.umber);
  // laptoplar (uzak kenar, ekran bize dönük)
  for (const x of [8, 42]) {
    rect(g, x + 1, 2, 7, 5, C.navy);
    put(g, x + 2, 3, C.sky);
    rect(g, x, 7, 9, 2, C.steel);
    rect(g, x, 7, 9, 1, C.steelHi);
  }
  // kâğıtlar, konferans telefonu, fincan
  rect(g, 25, 9, 6, 4, C.paper);
  rect(g, 26, 10, 4, 1, C.steel);
  rect(g, 26, 12, 3, 1, C.steel);
  rect(g, 52, 4, 5, 3, C.paper);
  rect(g, 31, 4, 6, 3, C.char);
  put(g, 33, 5, C.mint);
  rect(g, 19, 9, 2, 2, C.steelHi);
  put(g, 21, 9, C.steelHi);
  return outline(g);
}

/** Yönetici masası 44×32: koyu ahşap, yeşil yazı altlığı, bankacı lambası, monitör; ön panelde kabartma. */
function execDesk(): Grid {
  const g = grid(44, 32);
  rect(g, 1, 9, 42, 10, C.woodDk);
  rect(g, 1, 9, 42, 1, C.wood);
  rect(g, 1, 10, 1, 9, C.wood);
  round(g, 1, 9, 42, 10);
  // ön panel
  rect(g, 2, 19, 40, 10, C.maroon);
  rect(g, 2, 19, 40, 1, C.woodDk);
  for (const x of [5, 17, 29]) {
    rect(g, x, 21, 10, 6, C.woodDk);
    rect(g, x, 21, 10, 1, C.umber);
    rect(g, x, 21, 1, 6, C.umber);
  }
  rect(g, 2, 29, 40, 1, C.umber);
  // monitör
  slab(g, 29, 1, 12, 9, C.char, C.slate, C.night);
  rect(g, 30, 2, 10, 6, C.navy);
  put(g, 31, 3, C.sky);
  rect(g, 34, 10, 3, 1, C.gray);
  // bankacı lambası
  rect(g, 4, 4, 9, 3, C.green);
  rect(g, 5, 4, 7, 1, C.mint);
  rect(g, 8, 7, 1, 4, C.goldDk);
  rect(g, 6, 11, 5, 1, C.gold);
  // yazı altlığı + kâğıt + kalemlik
  rect(g, 15, 11, 14, 5, C.teal);
  rect(g, 15, 11, 14, 1, C.green);
  rect(g, 18, 12, 6, 3, C.paper);
  rect(g, 31, 12, 2, 3, C.char);
  put(g, 31, 11, C.red);
  // isimlik (yazısız)
  rect(g, 17, 17, 9, 1, C.gold);
  return outline(g);
}

/** Deri yönetici koltuğu 20×26: kapitone yüksek sırt, kolçak, yıldız ayak. */
function execChair(): Grid {
  const g = grid(20, 26);
  rect(g, 3, 1, 14, 13, C.maroon);
  rect(g, 4, 1, 12, 1, C.woodMd);
  rect(g, 3, 2, 1, 11, C.woodMd);
  round(g, 3, 1, 14, 13);
  for (const [x, y] of [
    [6, 4],
    [10, 4],
    [14, 4],
    [8, 8],
    [12, 8],
  ])
    put(g, x, y, C.umber);
  rect(g, 1, 11, 2, 6, C.umber);
  rect(g, 17, 11, 2, 6, C.umber);
  rect(g, 2, 13, 16, 5, C.woodDk);
  rect(g, 2, 13, 16, 1, C.wood);
  rect(g, 2, 17, 16, 2, C.maroon);
  rect(g, 9, 19, 2, 3, C.gray);
  rect(g, 3, 22, 14, 1, C.char);
  for (const x of [3, 9, 10, 16]) put(g, x, 23, C.char);
  return outline(g);
}

function counterBase(g: Grid, w: number) {
  rect(g, 1, 1, w, 8, C.steel);
  rect(g, 1, 1, w, 1, C.steelHi);
  rect(g, 1, 1, 1, 8, C.steelHi);
  rect(g, 1, 9, w, 1, C.steelLo);
  rect(g, 1, 10, w, 15, C.woodLt);
  rect(g, 1, 10, w, 1, C.woodHi);
  for (let x = 1 + Math.floor(w / 3); x < w; x += Math.floor(w / 3)) rect(g, x, 11, 1, 14, C.woodMd);
  for (let x = 1 + Math.floor(w / 3); x < w; x += Math.floor(w / 3)) {
    rect(g, x - 2, 13, 1, 3, C.steel);
    rect(g, x + 2, 13, 1, 3, C.steel);
  }
  rect(g, 1, 25, w, 2, C.umber);
}

/** Mutfak tezgâhı + evye 32×28. */
function kitchenSink(): Grid {
  const g = grid(32, 28);
  counterBase(g, 30);
  rect(g, 14, 3, 11, 5, C.gray);
  rect(g, 15, 4, 9, 3, C.slate);
  rect(g, 18, 1, 2, 3, C.gray);
  put(g, 18, 1, C.steelHi);
  // bardaklar
  for (const x of [4, 8]) {
    rect(g, x, 4, 2, 3, C.paper);
    put(g, x + 2, 5, C.paper);
  }
  return outline(g);
}

/** Mutfak tezgâhı 32×28: mikrodalga + kesme tahtası. */
function kitchenCounter(): Grid {
  const g = grid(32, 28);
  counterBase(g, 30);
  slab(g, 16, 0, 13, 8, C.steelHi, C.white, C.steelLo);
  rect(g, 17, 1, 8, 5, C.char);
  put(g, 18, 2, C.gray);
  rect(g, 26, 2, 2, 1, C.mint);
  rect(g, 26, 4, 2, 1, C.gray);
  rect(g, 3, 4, 9, 4, C.woodHi);
  rect(g, 3, 7, 9, 1, C.wood);
  return outline(g);
}

/**
 * Çay ocağı 26×38, 3 kare (buhar döngüsü): Murat Bey'in landmark'ı. Dolap üstünde ocak, iki katlı çelik
 * çaydanlık (altta su, üstte demlik), yanında tepside üç ince belli bardak. Marka yok.
 */
function teaStove(f: number): Grid {
  const g = grid(26, 38);
  // dolap
  rect(g, 1, 20, 24, 15, C.woodMd);
  rect(g, 1, 20, 24, 1, C.wood);
  rect(g, 13, 21, 1, 14, C.woodDk);
  rect(g, 11, 25, 1, 3, C.steel);
  rect(g, 15, 25, 1, 3, C.steel);
  rect(g, 1, 35, 24, 2, C.umber);
  // çelik üst + ocak
  rect(g, 1, 16, 24, 4, C.steel);
  rect(g, 1, 16, 24, 1, C.steelHi);
  rect(g, 1, 19, 24, 1, C.steelLo);
  rect(g, 3, 17, 11, 2, C.char);
  put(g, 4, 18, C.orange);
  put(g, 12, 18, C.orange);
  // alt çaydanlık (su)
  rect(g, 3, 10, 11, 7, C.steel);
  rect(g, 3, 10, 11, 1, C.steelHi);
  rect(g, 3, 10, 1, 7, C.steelHi);
  rect(g, 13, 11, 1, 6, C.steelLo);
  round(g, 3, 10, 11, 7);
  rect(g, 14, 12, 1, 2, C.steelLo); // emzik
  put(g, 15, 11, C.steelLo);
  rect(g, 1, 12, 2, 1, C.char); // kulp
  rect(g, 1, 12, 1, 3, C.char);
  // üst demlik
  rect(g, 5, 5, 7, 5, C.steelHi);
  rect(g, 5, 5, 7, 1, C.white);
  rect(g, 11, 6, 1, 4, C.steelLo);
  round(g, 5, 5, 7, 5);
  rect(g, 12, 7, 2, 1, C.steelLo);
  put(g, 14, 6, C.steelLo);
  rect(g, 7, 4, 3, 1, C.steelLo); // kapak
  put(g, 8, 3, C.char);
  // tepsi + bardaklar
  rect(g, 15, 15, 9, 1, C.gold);
  rect(g, 15, 16, 9, 1, C.goldDk);
  for (const x of [16, 19, 22]) {
    put(g, x, 11, C.steelHi);
    put(g, x + 1, 11, C.steelHi);
    rect(g, x, 12, 2, 1, C.tea);
    put(g, x, 13, C.teaDk);
    put(g, x + 1, 13, C.tea);
    rect(g, x, 14, 2, 1, C.teaDk);
  }
  // buhar (çizgisiz, yarı saydam): dış çizgiden sonra
  outline(g);
  const steam = [
    [
      [9, 2],
      [8, 1],
      [9, 0],
    ],
    [
      [8, 2],
      [9, 1],
      [8, 0],
    ],
    [
      [9, 2],
      [10, 1],
      [10, 0],
    ],
  ][f];
  for (const [x, y] of steam) put(g, x, y, STEAM);
  put(g, f === 1 ? 20 : 19, 9, STEAM);
  if (f !== 0) put(g, 22, 8 + (f & 1), STEAM);
  return g;
}

/** Buzdolabı 16×32: buzluk çizgisi, kulplar, yapışkan not (yazısız) ve mıknatıs. */
function fridge(): Grid {
  const g = grid(16, 32);
  rect(g, 1, 1, 14, 29, C.steelHi);
  rect(g, 1, 1, 14, 1, C.white);
  rect(g, 1, 1, 1, 29, C.white);
  rect(g, 14, 2, 1, 28, C.steel);
  rect(g, 1, 10, 14, 1, C.steelLo);
  rect(g, 12, 4, 1, 4, C.gray);
  rect(g, 12, 13, 1, 7, C.gray);
  rect(g, 4, 14, 3, 3, C.pink);
  put(g, 5, 13, C.red);
  put(g, 8, 4, C.blue);
  rect(g, 1, 29, 14, 1, C.steelLo);
  rect(g, 2, 30, 12, 1, C.char);
  return outline(g);
}

function cbox(g: Grid, x: number, y: number, w: number, h: number, top = 3) {
  rect(g, x, y, w, top, C.woodHi);
  rect(g, x, y + top, w, h - top, C.woodLt);
  rect(g, x + w - 1, y + top, 1, h - top, C.wood);
  rect(g, x, y + h - 1, w, 1, C.wood);
  const t = x + Math.floor(w / 2) - 1;
  rect(g, t, y, 2, top + 1, C.tape);
  rect(g, x, y + top, w, 1, C.wood);
}

/** Depo rafı 34×36: metal dikme, üç raf; koliler, klasör sırtları, kâğıt topu. */
function shelf(): Grid {
  const g = grid(34, 36);
  rect(g, 3, 1, 28, 32, C.slate);
  for (const x of [1, 31]) {
    rect(g, x, 1, 2, 33, C.steelLo);
    rect(g, x, 1, 1, 33, C.steelHi);
  }
  // üst raf eşyaları
  cbox(g, 4, 3, 9, 7);
  [C.blue, C.red, C.green, C.goldHi, C.blue].forEach((c, i) => {
    rect(g, 15 + i * 2, 2, 2, 8, c);
    put(g, 15 + i * 2, 4, C.paper);
  });
  cbox(g, 25, 5, 6, 5, 2);
  // orta raf
  cbox(g, 4, 13, 12, 8);
  cbox(g, 18, 15, 8, 6, 2);
  cbox(g, 19, 12, 6, 3, 1);
  // alt raf: koli + kâğıt topları
  cbox(g, 4, 24, 14, 8);
  for (const y of [27, 29, 31]) {
    rect(g, 20, y, 9, 2, C.paper);
    rect(g, 20, y + 1, 9, 1, C.steel);
  }
  // raf tablaları
  for (const y of [10, 21, 32]) {
    rect(g, 1, y, 32, 1, C.steel);
    rect(g, 1, y + 1, 32, 1, C.gray);
  }
  rect(g, 1, 34, 2, 1, C.char);
  rect(g, 31, 34, 2, 1, C.char);
  return outline(g);
}

/** Tek koli 14×12. */
function box(): Grid {
  const g = grid(14, 12);
  cbox(g, 1, 1, 12, 10, 4);
  rect(g, 2, 7, 4, 2, C.paper);
  return outline(g);
}

/** Üst üste iki koli 16×20. */
function boxStack(): Grid {
  const g = grid(16, 20);
  cbox(g, 1, 8, 14, 11, 4);
  cbox(g, 3, 1, 10, 8, 3);
  rect(g, 3, 14, 4, 2, C.paper);
  return outline(g);
}

/** Büyük fotokopi 30×28, 2 kare: 0 bekler (yeşil), 1 çekiyor (tarama ışığı, sarı, çıkan kâğıt). */
function copier(f: number): Grid {
  const g = grid(30, 28);
  // çıkış tablası (sol)
  rect(g, 1, 13, 5, 2, C.steelLo);
  rect(g, 1, 12, 4, 1, C.paper);
  if (f) rect(g, 2, 11, 4, 1, C.paper);
  // gövde
  rect(g, 5, 7, 24, 18, C.steel);
  rect(g, 5, 7, 24, 1, C.steelHi);
  rect(g, 5, 7, 1, 18, C.steelHi);
  rect(g, 28, 8, 1, 17, C.steelLo);
  for (const y of [15, 20]) rect(g, 6, y, 22, 1, C.gray);
  rect(g, 14, 17, 6, 1, C.gray);
  rect(g, 14, 22, 6, 1, C.gray);
  // kapak + panel
  rect(g, 5, 3, 18, 5, C.steelHi);
  rect(g, 5, 3, 18, 1, C.white);
  rect(g, 12, 6, 5, 1, C.gray);
  slab(g, 23, 3, 6, 4, C.gray, C.steelLo, C.slate);
  rect(g, 24, 4, 3, 2, C.cyan);
  put(g, 27, 5, f ? C.goldHi : C.mint);
  if (f) rect(g, 6, 7, 17, 1, C.sky); // tarama ışığı
  rect(g, 5, 25, 24, 1, C.char);
  put(g, 6, 26, C.char);
  put(g, 27, 26, C.char);
  return outline(g);
}

/** Puf 16×13: hardal silindir, dikiş çizgisi. */
function pouf(): Grid {
  const g = grid(16, 13);
  rect(g, 1, 4, 14, 7, C.tea);
  rect(g, 1, 7, 14, 1, C.goldDk);
  rect(g, 2, 11, 12, 1, C.goldDk);
  rect(g, 2, 1, 12, 4, C.amber);
  rect(g, 3, 1, 8, 1, C.goldHi);
  rect(g, 2, 4, 12, 1, C.mustard);
  round(g, 2, 1, 12, 4);
  put(g, 1, 4, null);
  put(g, 14, 4, null);
  return outline(g);
}

/** Kolon 14×14 (modern kat): beton gövde, üstte açık kapak, sol üst ışık, altta süpürgelik. */
function column(): Grid {
  const g = grid(14, 14);
  rect(g, 1, 1, 12, 12, C.steel);
  rect(g, 1, 1, 12, 3, C.steelHi);
  rect(g, 1, 4, 2, 8, C.steelHi);
  rect(g, 11, 4, 2, 8, C.steelLo);
  rect(g, 1, 11, 12, 2, C.gray);
  rect(g, 3, 2, 6, 1, C.paper);
  return outline(g);
}

/** Kanepe 44×18 (lounge): lacivert gövde, sırt + iki kolçak, minder dikişi. */
function sofa(): Grid {
  const g = grid(44, 18);
  rect(g, 1, 1, 42, 7, C.navy);
  rect(g, 2, 1, 40, 1, C.blue);
  rect(g, 1, 6, 5, 10, C.navy);
  rect(g, 38, 6, 5, 10, C.navy);
  rect(g, 1, 6, 5, 1, C.blue);
  rect(g, 38, 6, 5, 1, C.blue);
  rect(g, 6, 8, 32, 7, C.ink);
  rect(g, 6, 8, 32, 1, C.blue);
  rect(g, 21, 9, 1, 6, C.navy);
  rect(g, 6, 15, 32, 1, C.night);
  rect(g, 3, 16, 2, 1, C.umber);
  rect(g, 39, 16, 2, 1, C.umber);
  return outline(g);
}

/** Saksı sırası 48×20 (geçilir): ahşap uzun kasa, üstte yeşil öbekler. */
function planter(): Grid {
  const g = grid(48, 20);
  rect(g, 1, 10, 46, 8, C.wood);
  rect(g, 1, 10, 46, 1, C.woodLt);
  rect(g, 1, 17, 46, 1, C.woodDk);
  for (const x of [12, 24, 36]) rect(g, x, 11, 1, 6, C.woodMd);
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 8;
    rect(g, x, 4, 6, 7, C.green);
    rect(g, x + 1, 2, 4, 3, C.moss);
    put(g, x + 1, 5, C.mint);
    put(g, x + 4, 7, C.sage);
  }
  return outline(g);
}

/** Langırt 44×28: ahşap kasa, yeşil saha, 6 çubuk (kırmızı / mavi takım), top. */
function foosball(): Grid {
  const g = grid(44, 28);
  rect(g, 4, 20, 3, 6, C.umber);
  rect(g, 37, 20, 3, 6, C.umber);
  rect(g, 1, 4, 42, 12, C.wood);
  rect(g, 1, 4, 42, 1, C.woodLt);
  rect(g, 1, 4, 1, 12, C.woodLt);
  rect(g, 1, 15, 42, 5, C.woodDk);
  rect(g, 1, 19, 42, 1, C.umber);
  rect(g, 4, 6, 36, 8, C.green);
  rect(g, 22, 6, 1, 8, C.sage);
  for (const [x, y] of [
    [21, 8],
    [23, 8],
    [21, 11],
    [23, 11],
  ])
    put(g, x, y, C.sage);
  rect(g, 3, 8, 1, 4, C.char);
  rect(g, 40, 8, 1, 4, C.char);
  [8, 13, 18, 26, 31, 36].forEach((x, i) => {
    const red = i % 2 === 0;
    rect(g, x, 2, 1, 16, C.steel);
    rect(g, x, red ? 1 : 16, 1, 3, C.char);
    for (const y of i === 0 || i === 5 ? [9] : [7, 11]) {
      rect(g, x, y, 1, 2, red ? C.red : C.blue);
      put(g, x - 1, y, red ? C.red : C.blue);
    }
  });
  put(g, 24, 10, C.paper);
  return outline(g);
}

/** Sunucu kabini 28×36, 3 kare: 0/1 ışık yanıp söner, 2 alarm (kırmızı; bot dalgası uyarısı). */
function serverRack(f: number): Grid {
  const g = grid(28, 36);
  slab(g, 1, 1, 26, 33, C.char, C.plum, C.night);
  for (let x = 4; x < 25; x += 2) put(g, x, 2, C.night);
  const on = f === 2 ? [C.red, C.red, C.orange] : [C.mint, C.cyan, C.goldHi];
  for (const bx of [3, 15]) {
    rect(g, bx, 4, 10, 28, C.night);
    for (let u = 0; u < 7; u++) {
      const y = 4 + u * 4;
      rect(g, bx, y, 10, 1, C.slate);
      for (let k = 0; k < 3; k++) {
        const lit = ((u * 7 + k * 3 + bx + f * 5) % 4 !== 0) !== (f === 1 && (u + k) % 2 === 0);
        put(g, bx + 2 + k * 2, y + 2, lit ? on[(u + k) % 3] : C.deep);
      }
      rect(g, bx + 8, y + 2, 1, 1, C.gray);
    }
  }
  rect(g, 2, 34, 3, 1, C.night);
  rect(g, 23, 34, 3, 1, C.night);
  return outline(g);
}

// ── A2 · Zemin karoları (16×16, döşenir, çizgisiz) ───────────────────────────

function tile(fn: (x: number, y: number) => string): Grid {
  const g = grid(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(g, x, y, fn(x, y));
  return g;
}
const speck = (x: number, y: number) => (x * 7 + y * 13 + ((x * y) % 5)) % 23;
const FLOORS: Record<string, () => Grid> = {
  // açık ofis halısı (bugünkü zeminle aynı ton, paletli)
  floor_office_0: () => tile((x, y) => (speck(x, y) === 0 ? C.slate : speck(x, y) === 9 ? C.ink : C.carpet)),
  // toplantı odası: camgöbeği halı
  floor_meeting_0: () =>
    tile((x, y) => (speck(x, y) === 0 ? C.moss : speck(x, y) === 9 || speck(x, y) === 16 ? C.deep : C.teal)),
  // yönetici odası: lacivert halı, ince çizgi deseni
  floor_exec_0: () => tile((x, y) => (y % 8 === 0 ? C.ink : speck(x, y) === 4 ? C.plum : C.navy)),
  // mutfak karosu: 8×8 karo, derz, sol üst parlama
  floor_kitchen_0: () =>
    tile((x, y) =>
      x % 8 === 0 || y % 8 === 0
        ? C.slate
        : x % 8 === 1 && y % 8 === 1
          ? C.steelLo
          : ((x >> 3) + (y >> 3)) % 2
            ? C.plum
            : C.gray,
    ),
  // sunucu odası: yükseltilmiş döşeme paneli, delikli orta, köşe vidaları
  floor_server_0: () =>
    tile((x, y) => {
      if (x === 0 || y === 0) return C.plum;
      if (x === 15 || y === 15) return C.night;
      if ((x === 2 || x === 13) && (y === 2 || y === 13)) return C.gray;
      if (x >= 4 && x <= 11 && y >= 4 && y <= 11 && x % 3 === 2 && y % 3 === 2) return C.deep;
      return C.slate;
    }),
  // lobi mermeri: bulutlu doku + döşenir damar + plaka derzi
  floor_lobby_0: () =>
    tile((x, y) => {
      if (x === 15 || y === 15) return C.slate;
      const vein = (y - Math.round(x / 2) + 32) % 16 === 3 || ((x + y * 3) % 16 === 0 && y % 4 < 2);
      if (vein) return C.lav;
      return (x * 5 + y * 3) % 11 < 2 ? C.plumHi : C.plum;
    }),
  // modern kat (Mülakat) açık ofis, atrium ve lobi: açık meşe parke; 4 px tahta sırası, kayan uç derzi,
  // sol üst ışıklı kenar, seyrek damar
  floor_oak_0: () =>
    tile((x, y) => {
      const row = y >> 2,
        off = [0, 10, 5, 13][row],
        yy = y & 3;
      if (yy === 3 || (x + 16 - off) % 16 === 0) return F.oakSeam;
      if (yy === 0 && speck(x, y) % 3 === 0) return F.oakHi;
      if (speck(x, y) === 5 || speck(x + 3, y) === 11) return F.oakGrain;
      return row & 1 ? F.oakAlt : F.oak;
    }),
};

// ── Kayıt ───────────────────────────────────────────────────────────────────

const BUILD: Record<string, () => Grid> = {};
for (const s of ARM_SETS) BUILD[`wall_${s}_0`] = () => wallPiece(arms(s), false);
for (const s of ARM_SETS) BUILD[`glass_${s}_0`] = () => wallPiece(arms(s), true);
Object.assign(BUILD, {
  door_h_0: () => doorH(false, false),
  door_h_1: () => doorH(true, false),
  door_v_0: () => doorV(false, false),
  door_v_1: () => doorV(true, false),
  glassdoor_h_0: () => doorH(false, true),
  glassdoor_h_1: () => doorH(true, true),
  glassdoor_v_0: () => doorV(false, true),
  glassdoor_v_1: () => doorV(true, true),
  elevator_0: () => elevator(0),
  elevator_1: () => elevator(1),
  elevator_2: () => elevator(2),
  reception_0: reception,
  meeting_table_0: meetingTable,
  exec_desk_0: execDesk,
  exec_chair_0: execChair,
  kitchen_sink_0: kitchenSink,
  kitchen_counter_0: kitchenCounter,
  tea_stove_0: () => teaStove(0),
  tea_stove_1: () => teaStove(1),
  tea_stove_2: () => teaStove(2),
  fridge_0: fridge,
  shelf_0: shelf,
  box_0: box,
  box_stack_0: boxStack,
  copier_0: () => copier(0),
  copier_1: () => copier(1),
  pouf_0: pouf,
  foosball_0: foosball,
  column_0: column,
  sofa_0: sofa,
  planter_0: planter,
  server_rack_0: () => serverRack(0),
  server_rack_1: () => serverRack(1),
  server_rack_2: () => serverRack(2),
  ...FLOORS,
});
for (const [k, rows] of Object.entries(ICONS)) BUILD[k] = () => fromMap(rows, IP);

/** Mekân ek kareleri (`parking-art.ts`, `canteen-art.ts`): ada göre çizilir, ama her run'ın `office` tuvaline girmez. */
const EXTRA: Record<string, () => Grid> = {};
export const registerOfficeArt = (b: Record<string, () => Grid>) => void Object.assign(EXTRA, b);

const CACHE = new Map<string, Grid>();
/** Kare pikselleri (`#rrggbb` ya da yarı saydam `#rrggbbaa`, boş = null). */
export function officeArtPixels(name: string): Grid | null {
  const make = BUILD[name] ?? EXTRA[name];
  if (!make) return null;
  let g = CACHE.get(name);
  if (!g) CACHE.set(name, (g = make()));
  return g;
}

/** Bütün kare adları (sıra: duvar, cam, kapı, asansör, resepsiyon, mobilya, zemin, ikon). */
export const OFFICE_ART_FRAMES: string[] = Object.keys(BUILD);
/** Döşenebilir zemin kareleri. */
export const OFFICE_FLOOR_FRAMES: string[] = Object.keys(FLOORS);
/** 12×12 bölge ikonları (uyarı rozeti). */
export const ZONE_ICON_FRAMES: string[] = Object.keys(ICONS);

export interface OfficeArtFrame {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tek kareyi (x, y)'ye `scale` tam sayı ölçekle çizer. */
export function drawOfficeArt(g: CanvasRenderingContext2D, name: string, x: number, y: number, scale = 1) {
  const f = officeArtPixels(name);
  if (!f) return;
  for (let j = 0; j < f.h; j++)
    for (let i = 0; i < f.w; i++) {
      const c = f.px[j * f.w + i];
      if (!c) continue;
      g.fillStyle = c;
      g.fillRect(x + i * scale, y + j * scale, scale, scale);
    }
}

/** Bütün kareler tek tuvalde, satırlara sarılı (1 px aralık, en fazla `maxW` geniş). */
export function officeArtSheet(
  doc: Document = document,
  maxW = 256,
  names: string[] = OFFICE_ART_FRAMES,
): { canvas: HTMLCanvasElement; frames: OfficeArtFrame[] } {
  const frames: OfficeArtFrame[] = [];
  let x = 0,
    y = 0,
    rowH = 0,
    W = 0;
  for (const name of names) {
    const f = officeArtPixels(name)!;
    if (x + f.w > maxW) {
      x = 0;
      y += rowH + 1;
      rowH = 0;
    }
    frames.push({ name, x, y, w: f.w, h: f.h });
    x += f.w + 1;
    rowH = Math.max(rowH, f.h);
    W = Math.max(W, x - 1);
  }
  const canvas = doc.createElement('canvas');
  canvas.width = W;
  canvas.height = y + rowH;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  for (const f of frames) drawOfficeArt(g, f.name, f.x, f.y);
  return { canvas, frames };
}

/** Phaser'a `office` dokusunu kurar (kare adları OFFICE_ART_FRAMES). Zaten varsa dokunmaz. */
export function addOfficeArtTexture(scene: {
  textures: {
    exists(k: string): boolean;
    addCanvas(
      k: string,
      c: HTMLCanvasElement,
    ): { add(n: string, s: number, x: number, y: number, w: number, h: number): unknown } | null;
  };
}) {
  if (scene.textures.exists('office')) return;
  const s = officeArtSheet();
  const t = scene.textures.addCanvas('office', s.canvas);
  if (t) for (const f of s.frames) t.add(f.name, 0, f.x, f.y, f.w, f.h);
}
