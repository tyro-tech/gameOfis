import { OFIS, oklab } from './palette';
import { HERO_COL } from '../ui/heroArt';

/**
 * Faz C vuruş görselleri (FC VFX): atlasta karesi olmayan beş silahın görsel kimliği, kritik vuruş yıldızı ve
 * ulti hazır alevi. Kodla çizilir (elle PNG yok), tek doku `vfx`; Phaser'da `addVfxTexture(scene)`.
 * Kare adı `vfx_<silah>_<tür>_<i>`; her silahın 4 karelik vuruş kıvılcımı `vfx_<silah>_hit_0..3`.
 *
 * Kimlik tablosu (renk + biçim, birbirinden ve düşmandan ayrışsın diye):
 * - Kaşe: mor ıstampa mürekkebi. Damga aleti + yere basılan dikdörtgen iz (3 kare: ıslak → kuruyan) + mürekkep sıçraması.
 * - Excel: yeşil hücre ızgarası. Zincir halkası hücre bloğu (düz / seçili hücre) + ızgara patlaması.
 * - Faks: termal kâğıt. Satır çizgili dalgalanan kâğıt şeridi (3 kare döngü) + yırtılan kâğıt parçaları.
 * - Legacy: eski kehribar terminal. Koyu kod blokları `;` `{` `{}` + kehribar karakter kırıntıları.
 * - Sunum Lazeri: kırmızı nokta. Yanık noktası (3 kare nabız) + yerde yanık izi + kor kıvılcım.
 * - Kritik: beyaz-sarı dört köşeli yıldız (4 kare).
 * - Ulti hazır: 6×10 alev, persona renginde, ucu beyaz, altta tutuşmuş "deadline" kâğıt köşesi (4 kare döngü).
 *
 * Kurallar (docs/art/pixel-artist-brief.md): ışık sol üst, nesneler (damga, kâğıt, kod bloğu) 1 px `#15171c` dış
 * çizgili; mürekkep ve ışık efektleri çizgisiz. Renkler OF!İŞ paletinden (art/palette.json); alev rampası persona
 * renginden türetilip palete indirilir. Harita harfleri: `.` boş, `o` dış çizgi, diğerleri PAL.
 */
const PAL: Record<string, string> = {
  o: '#15171c',
  // beyazlar, griler
  W: '#ffffff',
  w: '#eceef2',
  g: '#c9d1de',
  G: '#b4c0ce',
  d: '#5c6270',
  k: '#2b2a2e',
  // kaşe: mor ıstampa (ıslak parlama → ana → kuruyan)
  u: '#b48cff',
  V: '#7b4bd6',
  v: '#5c35aa',
  // damga sapı: ahşap
  h: '#b08a62',
  n: '#8a6a48',
  H: '#6a4a32',
  // excel: hücre yeşili
  e: '#5be0a3',
  E: '#3fa66b',
  F: '#2c4439',
  // faks: termal kâğıt + baskı satırı
  P: '#f4f0e6',
  p: '#e8d8a8',
  q: '#d6c8a6',
  L: '#5c6270',
  // legacy: koyu kod bloğu + kehribar karakter
  J: '#3a3646',
  K: '#26232c',
  N: '#1d1a22',
  A: '#ffd84d',
  a: '#e3bf55',
  m: '#8a6d00',
  // lazer: kırmızı nokta, kor, yanık
  R: '#ff0f00',
  r: '#ff5d73',
  x: '#5a1622',
  O: '#ff9a3c',
  // kritik
  y: '#ffd84d',
  Y: '#ffa24d',
  // ulti alevi (persona rampası flameRows içinde: c ana, l açık, D koyu) + kâğıt
  Q: '#eadfc4',
};

/** Boşluğa 4 komşulu dolu piksel değiyorsa `o`; her yandan 1 px büyür. */
function outlined(rows: string[]): string[] {
  const w = rows[0].length + 2,
    h = rows.length + 2,
    at = (x: number, y: number) => (x < 1 || y < 1 || x > w - 2 || y > h - 2 ? '.' : rows[y - 1][x - 1]);
  const out: string[] = [];
  for (let y = 0; y < h; y++) {
    let s = '';
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c !== '.') s += c;
      else s += [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((q) => q !== '.') ? 'o' : '.';
    }
    out.push(s);
  }
  return out;
}

/** Kod bloğu: 5×5 (ya da geniş) karakter → üst/sol J ışık, alt/sağ N gölge, K gövde, dış çizgi. */
function codeBlock(glyph: string[]): string[] {
  const gw = glyph[0].length,
    W = gw + 2,
    H = glyph.length + 2;
  const rows: string[] = [];
  for (let y = 0; y < H; y++) {
    let s = '';
    for (let x = 0; x < W; x++) {
      const gch = y > 0 && x > 0 && y < H - 1 && x < W - 1 ? glyph[y - 1][x - 1] : '.';
      s += gch !== '.' ? gch : y === 0 || x === 0 ? 'J' : y === H - 1 || x === W - 1 ? 'N' : 'K';
    }
    rows.push(s);
  }
  return outlined(rows);
}

/** Faks kâğıt şeridi: sinüs dalgası, 4 sıra (P ışık, satırlı p, satırlı p, q gölge), dış çizgi. */
function faxStrip(phase: number): string[] {
  const W = 18,
    T = 4,
    A = 1,
    H = T + 3;
  const g: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  for (let x = 0; x < W; x++) {
    const top = Math.round(A + A * Math.sin(((x + phase * 6) / W) * Math.PI * 2));
    for (let t = 0; t < T; t++) {
      // baskı satırları: kesik çizgi, iki sıra kaydırmalı; kâğıt ucunda boşluk
      const line =
        (t === 1 && x % 6 < 4 && x > 1 && x < W - 2) || (t === 2 && x % 6 > 1 && x % 6 < 5 && x < W - 5);
      g[top + t][x] = t === 0 ? 'P' : t === T - 1 ? 'q' : line ? 'L' : 'p';
    }
  }
  return outlined(g.map((r) => r.join('')));
}

/** Ulti alevi şablonu (6×10). c ana, l açık, D koyu (persona rampası), W uç/çekirdek, k kömür, O kor, Q/q kâğıt. */
const FLAME: string[][] = [
  ['...W..', '..Wl..', '..lc..', '.lccl.', '.lccD.', 'lcWcD.', 'lcllcD', '.DccD.', 'kkDOkk', 'QQQQqk'],
  ['....W.', '...Wl.', '..lcl.', '.lccD.', '.lcccD', 'lclWcD', 'lcllcD', '.DccD.', 'kOkkDk', 'QQQQqk'],
  ['..W...', '..W...', '..lW..', '.lcl..', '.lccD.', 'lclcD.', 'lcWlcD', '.DccD.', 'kkDkOk', 'QQQQqk'],
  ['.W....', '.Wl...', '.lcl..', 'lccD..', 'lccD..', 'lcWcD.', 'lcllcD', '.DccD.', 'kDkkOk', 'QQQQqk'],
];

/** Palet içinde en yakın renk; ton (a, b) ağırlıklı: alevin koyu tonu kahveye kaymasın, kendi renginde kalsın. */
const PAL_LAB = OFIS.map((h) => {
  const n = parseInt(h, 16);
  return { h: '#' + h, lab: oklab(n >> 16, (n >> 8) & 255, n & 255) };
});
function nearestHue(r: number, g: number, b: number): string {
  const [L, A, B] = oklab(r, g, b);
  let best = PAL_LAB[0].h,
    bd = Infinity;
  for (const p of PAL_LAB) {
    const d = 0.6 * (p.lab[0] - L) ** 2 + 2 * ((p.lab[1] - A) ** 2 + (p.lab[2] - B) ** 2);
    if (d < bd) {
      bd = d;
      best = p.h;
    }
  }
  return best;
}
const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16),
    B = parseInt(b.slice(1), 16),
    ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return [ch(16), ch(8), ch(0)] as const;
};
/** Elle seçilmiş alev rampaları (palet içi): açık ton, persona rengi, koyu kenar. */
const FLAME_RAMP: Record<string, { l: string; D: string }> = {
  pinar: { l: '#ffd6de', D: '#c86a86' },
  serkan: { l: '#8fb8ff', D: '#2c3e66' },
  mahmut: { l: '#ffd84d', D: '#d48a2a' },
  ibo: { l: '#eceef2', D: '#3fa66b' },
  hale: { l: '#f2a7ff', D: '#7b4bd6' },
  huseyin: { l: '#ffd84d', D: '#d48a2a' },
  erhan: { l: '#bcd6f0', D: '#86a9cf' },
  mehmet: { l: '#eceef2', D: '#a79fbd' },
  timur: { l: '#f4f0e6', D: '#b08a62' },
  nuri: { l: '#f09aab', D: '#94405c' },
};
/** Persona alev rampası: tablodan; tabloda yoksa persona renginden türetilip palete indirgenir. */
export function flameRamp(col: string, id?: string): { c: string; l: string; D: string } {
  const fixed = id ? FLAME_RAMP[id] : undefined;
  if (fixed) return { c: nearestHue(...mix(col, col, 0)), ...fixed };
  const q = (t: readonly [number, number, number]) => nearestHue(t[0], t[1], t[2]);
  return { c: q(mix(col, col, 0)), l: q(mix(col, '#ffffff', 0.5)), D: q(mix(col, '#15171c', 0.4)) };
}

/** Kare adı → satırlar. Persona alevleri ayrı (FLAME_KEYS), çünkü rengi pal içinde değil. */
export const VFX: Record<string, string[]> = {
  // ── Kaşe ──────────────────────────────────────────────────────────────
  // damga aleti (düşerken/inerken): ahşap topuz + sap, metal taban, altta mürekkep
  vfx_kase_tool_0: outlined([
    '..hhnH..', //
    '.hhnnHH.',
    '..hnnH..',
    '...nH...',
    '...nH...',
    'gggggGGd',
    'GGGGGGGd',
    'vVVVVVVv',
  ]),
  // yerde kalan ıslak iz → kuruyan → silik (yazı yok: şerit çizgiler)
  vfx_kase_stamp_0: [
    '......v.........', //
    '.VuuuVVVVVVVVVV.',
    '.Vu...........V.',
    '.Vu.VVVVV.VVV.V.',
    '.V............Vv',
    '.V.VVV.VVVVVV.V.',
    '.V............V.',
    '.V.VVVVV.VVV..V.',
    'vV............V.',
    '.VVVVVVVVVVVVVV.',
    '...v.......v....',
    '................',
  ],
  vfx_kase_stamp_1: [
    '......v.........', //
    '.VVVVVvVVVVVVvV.',
    '.V............V.',
    '.V..VVvVV.VVv.v.',
    '.v............Vv',
    '.V.VvV.VVVvVV.V.',
    '.V............v.',
    '.V.VVvVV.VvV..V.',
    'vv............V.',
    '.VVVvVVVVVvVVVV.',
    '...v.......v....',
    '................',
  ],
  vfx_kase_stamp_2: [
    '................', //
    '.vvv.vv.vvvv.vv.',
    '.v............v.',
    '....vv.vv..vv...',
    '.v.............v',
    '.v.v.v..vv.vv.v.',
    '..............v.',
    '.v..v.vv..v.....',
    '.v............v.',
    '.vv.vvv.v.vvv.v.',
    '................',
    '................',
  ],
  vfx_kase_hit_0: [
    '..........', //
    '..........',
    '..........',
    '....uV....',
    '...uVVV...',
    '...VVVv...',
    '....Vv....',
    '..........',
    '..........',
    '..........',
  ],
  vfx_kase_hit_1: [
    '..........', //
    '....u.....',
    '.u..V..V..',
    '...uVVV...',
    '..uVVVVVv.',
    '..VVVVVv..',
    '...VVvv...',
    '..v..v..v.',
    '....v.....',
    '..........',
  ],
  vfx_kase_hit_2: [
    '....u.....', //
    '.u........',
    '........V.',
    '...V..V...',
    'V...VV...v',
    '...V.v....',
    '..........',
    '.v.....v..',
    '....v.....',
    '..........',
  ],
  vfx_kase_hit_3: [
    '..........', //
    'u.........',
    '.........v',
    '..........',
    '....vv....',
    '..........',
    'v.........',
    '..........',
    '....v...v.',
    '..........',
  ],

  // ── Excel ─────────────────────────────────────────────────────────────
  // zincir halkası: 2×2 hücre bloğu; _1 sol üst hücre seçili (beyaz çerçeve + sağ altta doldurma tutamacı)
  vfx_excel_cell_0: [
    'FFFFFFFFF', //
    'FeeeFeeeF',
    'FeEEFeEEF',
    'FeEEFeEEF',
    'FFFFFFFFF',
    'FeEEFeEEF',
    'FeEEFEEEF',
    'FEEEFEEEF',
    'FFFFFFFFF',
  ],
  // _1 parlama karesi (zincir ilerlerken iki kare dönüşümlü): hücreler açılır, her hücrenin sol üstü beyaz
  vfx_excel_cell_1: [
    'FFFFFFFFF', //
    'FWeeFWeeF',
    'FeeeFeeeF',
    'FeeEFeeEF',
    'FFFFFFFFF',
    'FWeeFWeeF',
    'FeeeFeeeF',
    'FeeEFeeEF',
    'FFFFFFFFF',
  ],
  vfx_excel_hit_0: [
    '...........', //
    '...........',
    '...........',
    '...........',
    '....WWW....',
    '....WeW....',
    '....WWW....',
    '...........',
    '...........',
    '...........',
    '...........',
  ],
  vfx_excel_hit_1: [
    '...........', //
    '...........',
    '..eeeeeee..',
    '..e..e..e..',
    '..e..e..e..',
    '..eeeWeee..',
    '..e..e..e..',
    '..e..e..e..',
    '..eeeeeee..',
    '...........',
    '...........',
  ],
  vfx_excel_hit_2: [
    'E.EEE.EEE.E', //
    '...........',
    'E....E....E',
    'E....E....E',
    '...........',
    'E.EE.e.EE.E',
    '...........',
    'E....E....E',
    'E....E....E',
    '...........',
    'E.EEE.EEE.E',
  ],
  vfx_excel_hit_3: [
    'F.........F', //
    '...........',
    '...........',
    '...........',
    '...........',
    '.F...F...F.',
    '...........',
    '...........',
    '...........',
    '...........',
    'F.........F',
  ],

  // ── Faks ──────────────────────────────────────────────────────────────
  // dalga şeridi (halka boyunca döndürülerek dizilir), 3 karelik döngü
  vfx_faks_wave_0: faxStrip(0),
  vfx_faks_wave_1: faxStrip(1),
  vfx_faks_wave_2: faxStrip(2),
  vfx_faks_hit_0: outlined([
    '.........', //
    '.........',
    '..PPPPP..',
    '..pLLLp..',
    '..ppppp..',
    '..pLLpp..',
    '..qqqqq..',
    '.........',
    '.........',
  ]),
  vfx_faks_hit_1: outlined([
    'PPp......', //
    'pLL......',
    '.........',
    '....PPPp.',
    '....pLLq.',
    '.........',
    '.Ppq.....',
    '.qLL.....',
    '.........',
  ]),
  vfx_faks_hit_2: outlined([
    'Pp.......', //
    'Lq.......',
    '.........',
    '.......Pp',
    '.......Lq',
    '.........',
    '.........',
    'Pq.......',
    '.........',
  ]),
  vfx_faks_hit_3: outlined([
    'p........', //
    '.........',
    '.........',
    '.........',
    '........p',
    '.........',
    '.........',
    '.........',
    'q........',
  ]),

  // ── Legacy ────────────────────────────────────────────────────────────
  // düşen kod blokları: `;` `{` `{}`
  vfx_legacy_block_0: codeBlock(['.....', '..A..', '..A..', '.....', '..A..', '..A..', '.a...']),
  vfx_legacy_block_1: codeBlock(['..AA.', '..A..', '..A..', '.A...', '..A..', '..A..', '..aa.']),
  vfx_legacy_block_2: codeBlock([
    '.AA...AA.',
    '.A.....A.',
    '.A.....A.',
    'A.......A',
    '.A.....A.',
    '.A.....A.',
    '.aa...aa.',
  ]),
  vfx_legacy_hit_0: [
    '...........', //
    '...........',
    '...........',
    '.....A.....',
    '....AWA....',
    '...AWWWA...',
    '....AWA....',
    '.....A.....',
    '...........',
    '...........',
    '...........',
  ],
  vfx_legacy_hit_1: [
    '...........', //
    '.AA.....A..',
    '.A......A..',
    '..a....JK..',
    '.....a.....',
    '..KJ.A.a...',
    '..........A',
    '....a....aa',
    '.A.....JK..',
    'aa.........',
    '...........',
  ],
  vfx_legacy_hit_2: [
    'a........a.', //
    'a..........',
    '...........',
    '.........K.',
    '...........',
    'J..........',
    '...........',
    '...........',
    '..........m',
    '.....J.....',
    'm..........',
  ],
  vfx_legacy_hit_3: [
    'm..........', //
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '..........m',
    '...........',
  ],

  // ── Sunum Lazeri ──────────────────────────────────────────────────────
  // yanık noktası (ışının ucunda, 3 karelik nabız) + yerde kalan yanık izi
  vfx_lazer_dot_0: [
    '.......', //
    '...r...',
    '..rRr..',
    '.rRWRr.',
    '..rRr..',
    '...r...',
    '.......',
  ],
  vfx_lazer_dot_1: [
    '...r...', //
    '..rRr..',
    '.rRWRr.',
    'rRWWWRr',
    '.rRWRr.',
    '..rRr..',
    '...r...',
  ],
  vfx_lazer_dot_2: [
    '.......', //
    '.......',
    '...R...',
    '..RWR..',
    '...R...',
    '.......',
    '.......',
  ],
  vfx_lazer_scorch_0: [
    '..d.d..', //
    '.dkkkd.',
    'dkxxxkd',
    '.dkkkd.',
    '..d.d..',
  ],
  vfx_lazer_hit_0: [
    '.........', //
    '.........',
    '....r....',
    '...rWr...',
    '..rWWWr..',
    '...rWr...',
    '....r....',
    '.........',
    '.........',
  ],
  vfx_lazer_hit_1: [
    '.........', //
    '.r.....r.',
    '..R...R..',
    '...rWr...',
    '...WWW...',
    '...rWr...',
    '..R...R..',
    '.r.....O.',
    '.........',
  ],
  vfx_lazer_hit_2: [
    'O.......r', //
    '.........',
    '.........',
    '....O....',
    '...O.R...',
    '....x....',
    '.........',
    '.........',
    'r.......O',
  ],
  vfx_lazer_hit_3: [
    '.........', //
    '....d....',
    '.........',
    '...d.....',
    '.....d...',
    '....d....',
    '.........',
    '.........',
    '.........',
  ],

  // ── Kritik vuruş yıldızı ──────────────────────────────────────────────
  vfx_crit_0: [
    '.............', //
    '.............',
    '.............',
    '.............',
    '......y......',
    '.....yWy.....',
    '....yWWWy....',
    '.....yWy.....',
    '......y......',
    '.............',
    '.............',
    '.............',
    '.............',
  ],
  vfx_crit_1: [
    '......Y......', //
    '......y......',
    '..Y...y...Y..',
    '...y..y..y...',
    '....y.W.y....',
    '.....yWy.....',
    'YyyyWWWWWyyyY',
    '.....yWy.....',
    '....y.W.y....',
    '...y..y..y...',
    '..Y...y...Y..',
    '......y......',
    '......Y......',
  ],
  vfx_crit_2: [
    '.............', //
    '.Y.........Y.',
    '..y.......y..',
    '...y..y..y...',
    '....y.y.y....',
    '......W......',
    '...yyWWWyy...',
    '......W......',
    '....y.y.y....',
    '...y..y..y...',
    '..y.......y..',
    '.Y.........Y.',
    '.............',
  ],
  vfx_crit_3: [
    'Y...........Y', //
    '.............',
    '.............',
    '.............',
    '.............',
    '......y......',
    '.....yWy.....',
    '......y......',
    '.............',
    '.............',
    '.............',
    '.............',
    'Y...........Y',
  ],
};

/** Ulti alevi kare adları: `vfx_ulti_flame_<persona>_<0..3>`. */
export const FLAME_KEYS = Object.keys(HERO_COL).flatMap((id) =>
  FLAME.map((_, i) => `vfx_ulti_flame_${id}_${i}`),
);

/** Bir karenin piksellerini (renk ya da null) döndürür; DOM gerektirmez (testler, önizleme). */
export function vfxPixels(name: string): { w: number; h: number; px: (string | null)[] } | null {
  let rows = VFX[name],
    pal: Record<string, string> = PAL;
  const m = /^vfx_ulti_flame_([a-z]+)_(\d)$/.exec(name);
  if (m) {
    const col = (HERO_COL as Record<string, string>)[m[1]];
    if (!col || !FLAME[+m[2]]) return null;
    rows = FLAME[+m[2]];
    pal = { ...PAL, ...flameRamp(col, m[1]) };
  }
  if (!rows) return null;
  const w = rows[0].length,
    h = rows.length,
    px: (string | null)[] = [];
  for (const r of rows) for (let i = 0; i < w; i++) px.push(r[i] === '.' ? null : (pal[r[i]] ?? null));
  return { w, h, px };
}

/** Bütün kare adları (sabit + persona alevleri). */
export const VFX_FRAMES: string[] = [...Object.keys(VFX), ...FLAME_KEYS];

export interface VfxFrame {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tek kareyi (x, y)'ye `scale` tam sayı ölçekle çizer. */
export function drawVfx(g: CanvasRenderingContext2D, name: string, x: number, y: number, scale = 1) {
  const f = vfxPixels(name);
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
export function vfxSheet(
  doc: Document = document,
  maxW = 256,
): { canvas: HTMLCanvasElement; frames: VfxFrame[] } {
  const frames: VfxFrame[] = [];
  let x = 0,
    y = 0,
    rowH = 0,
    W = 0;
  for (const name of VFX_FRAMES) {
    const f = vfxPixels(name)!;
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
  for (const f of frames) drawVfx(g, f.name, f.x, f.y);
  return { canvas, frames };
}

/** Phaser'a `vfx` dokusunu kurar (kare adları VFX_FRAMES). Zaten varsa dokunmaz. */
export function addVfxTexture(scene: {
  textures: {
    exists(k: string): boolean;
    addCanvas(
      k: string,
      c: HTMLCanvasElement,
    ): { add(n: string, s: number, x: number, y: number, w: number, h: number): unknown } | null;
  };
}) {
  if (scene.textures.exists('vfx')) return;
  const s = vfxSheet();
  const t = scene.textures.addCanvas('vfx', s.canvas);
  if (t) for (const f of s.frames) t.add(f.name, 0, f.x, f.y, f.w, f.h);
}
