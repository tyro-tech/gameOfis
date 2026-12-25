import { HALE_SIGN_FRAMES } from './hale-art';

/**
 * Yere konan imza silahlarının görselleri (Mülakat Günü; Cenk 2026-12-25): Serkan'ın gecikmeli sözü, Hale'nin levhası
 * ve levhalar arası sessizlik hattı. Saf dosya (Phaser yok); çizim `systems/sig-place.ts drawPlaced`, patlama
 * `systems/brush-view.ts brushSeal` (kareleri `brush-table.ts sealCell`).
 *
 * - `vow_0..5` söz balonu 24×20, `mini_0..5` evrimin küçüğü 15×13: 0–3 geri sayım (onay yeşili alttan dolar), 4–5
 *   patlamak üzere (altına döner, şişer, çevresinde kısa ışın). Yazı ve uygulama arayüzü yok, yalnız onay işareti. Çapa
 *   kuyruğun ucu.
 * - `drop_0..2` tutulmayan söz: grileşip çöker, buruşur, kâğıt topu olur.
 * - `sign_in|on|hit|out_*` levha 24×32 (`hale-art.ts`).
 * - `hush_<yön>_<k>` hattın 8 px'lik döşemesi: ince tel + ona dik ses çubuğu, dört boy. Yön başına ayrı piksel; doku
 *   döndürülmez.
 * - `stain` alan izi: diskler tek leke olarak birleşir, üst üste binince koyulaşmaz.
 */
export interface SigFrame {
  name: string;
  w: number;
  h: number;
  /** çapa pikseli (karenin içinde) */
  ax: number;
  ay: number;
  /** 0xRRGGBB, −1 boş */
  px: Int32Array;
}
const hex = (c: string) => parseInt(c.slice(1), 16);
const OUT = 0x15171c;

/** söz: beyaz kâğıt, sağ altta serin gölge; dolan onay yeşili */
const PAPER = { hi: '#ffffff', base: '#eef6f3', lo: '#c3d6d2', ghost: '#a3bbb8' },
  GO = { hi: '#a6f0cb', base: '#45c795', lo: '#2b9a77', tick: '#ffffff' },
  /** patlamak üzere: altın (Hallettik'in tiki); boş kâğıtla karışmaz */
  HOT = [
    { hi: '#ffe89a', base: '#ffc93a', lo: '#d98f1f' },
    { hi: '#ffffff', base: '#fff0b0', lo: '#ffc93a' },
  ],
  BRONZE = '#7a4310',
  ASH = { hi: '#dfe2e6', base: '#c3c8d1', lo: '#8b919e', line: '#6a707d' };

class Grid {
  readonly px: Int32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Int32Array(w * h).fill(-1);
  }
  set(x: number, y: number, c: number | string) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px[y * this.w + x] = typeof c === 'string' ? hex(c) : c;
  }
  at(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : this.px[y * this.w + x];
  }
}

const TICK_L = [
    '........##',
    '.......###',
    '##....###.',
    '###..###..',
    '.######...',
    '..####....',
    '...##.....',
  ],
  TICK_S = ['.....##', '##..##.', '.####..', '..##...'];

interface Balloon {
  /** tuval */
  W: number;
  H: number;
  /** balon gövdesi (kuyruksuz, kontur dahil) */
  w: number;
  h: number;
  tail: number;
  tick: readonly string[];
}
const BIG: Balloon = { W: 34, H: 25, w: 24, h: 16, tail: 4, tick: TICK_L },
  MINI: Balloon = { W: 23, H: 17, w: 15, h: 10, tail: 3, tick: TICK_S };

/**
 * Köşesi yuvarlak gövde + alt ortada kuyruk. `k` 0–3 geri sayım (sıvı çeyrek çeyrek yükselir), 4–5 patlamak üzere,
 * 6 tutulmadı (gri, çökmüş).
 */
function balloon(name: string, b: Balloon, k: number): SigFrame {
  const g = new Grid(b.W, b.H),
    big = b === BIG,
    hot = k === 4 || k === 5 ? HOT[k - 4] : null,
    ash = k === 6,
    grow = k === 5 ? 1 : 0,
    w = b.w + grow * 2,
    h = b.h + grow * 2 - (ash ? 4 : 0),
    cx = b.W >> 1,
    x0 = cx - (w >> 1),
    foot = b.H - 1,
    tail = ash ? b.tail - 1 : b.tail,
    y0 = foot - tail - h + 1,
    inset = big ? [4, 2, 1, 1] : [2, 1],
    inBody = (x: number, y: number) => {
      const i = x - x0,
        j = y - y0;
      if (i < 0 || j < 0 || i >= w || j >= h) return false;
      const e = inset[Math.min(j, h - 1 - j)] ?? 0;
      return i >= e && i < w - e;
    },
    inTail = (x: number, y: number) => {
      const t = y - (y0 + h - 1);
      return t >= 1 && t <= tail && x <= cx + (big ? 1 : 0) && x > cx - (tail - t) - 1;
    },
    inside = (x: number, y: number) => inBody(x, y) || inTail(x, y),
    top = y0 + 1,
    bot = y0 + h - 2,
    line = bot + 1 - Math.round(((bot - top + 1) * (k + 1)) / 4),
    wet = (y: number) => !hot && !ash && y >= line,
    face = (x: number, y: number) => {
      const c = hot ?? (ash ? ASH : wet(y) ? GO : PAPER);
      if (wet(y) && y === line) return GO.hi; // sıvının üst çizgisi
      if (!inside(x + 2, y) || !inside(x, y + 2)) return c.lo;
      return !wet(y) && (!inside(x - 2, y) || !inside(x, y - 2)) ? c.hi : c.base;
    };
  for (let y = 0; y < b.H; y++)
    for (let x = 0; x < b.W; x++)
      if (inside(x, y))
        g.set(
          x,
          y,
          inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1) ? face(x, y) : OUT,
        );
  // onay işareti: boş kâğıtta soluk, yeşile girince beyaz, patlarken koyu
  const tx = cx - (b.tick[0].length >> 1),
    ty = y0 + ((h - b.tick.length) >> 1);
  b.tick.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch === '#')
        g.set(tx + i, ty + j, hot ? BRONZE : ash ? ASH.lo : wet(ty + j) ? GO.tick : PAPER.ghost);
    }),
  );
  // son an: üst köşelerden kısa ışınlar
  if (k === 5)
    for (const s of [-1, 1])
      for (let i = 0; i < (big ? 3 : 2); i++) {
        const x = cx + s * ((w >> 1) + i) - (s > 0 ? 1 : 0),
          y = y0 + 1 - i;
        g.set(x, y, HOT[0].hi);
        g.set(x, y + 1, OUT);
      }
  return { name, w: b.W, h: b.H, ax: cx, ay: foot, px: g.px };
}

/** Buruşan söz: 1 ezilmiş kâğıt, 2 kâğıt topu (0 çökmüş gri balon, `balloon` 6). */
const DROP = [
  [
    '....kkk....kkk....',
    '..kkhhakkkkhhakk..',
    '.khhhalahhhhalaak.',
    '.khhalahhalhhalask',
    'khhhahhallahhhaask',
    'kahalhhhalahhalask',
    '.kaalahhhhhaalassk',
    '.kkasalaahaalasskk',
    '...kksssaaassskk..',
    '.....kkkkkkkkk....',
  ],
  ['...kkkk...', '..khhakk..', '.khalahak.', '.kahhalsk.', '.kalaassk.', '..kksskk..', '....kk....'],
];
const DROP_KEY: Record<string, string> = { h: ASH.hi, a: ASH.base, s: ASH.lo, l: ASH.line, k: '#15171c' };
function drop(k: number): SigFrame {
  if (!k) return balloon('drop_0', BIG, 6);
  const art = DROP[k - 1],
    w = art[0].length,
    h = art.length,
    g = new Grid(w, h);
  art.forEach((r, y) => [...r].forEach((ch, x) => DROP_KEY[ch] && g.set(x, y, DROP_KEY[ch])));
  return { name: `drop_${k}`, w, h, ax: w >> 1, ay: h - 1, px: g.px };
}

/** Levha karesi (`hale-art.ts`): RGBA → ortak biçim. */
const SIGN = [
  ['sign_on', 'hale_dnd', 2],
  ['sign_in', 'hale_dndin', 3],
  ['sign_hit', 'hale_dndhit', 3],
  ['sign_out', 'hale_dndout', 3],
] as const;
function sign(name: string, src: string): SigFrame {
  const c = HALE_SIGN_FRAMES[src](),
    d = c.pixels(),
    px = new Int32Array(c.w * c.h).fill(-1);
  for (let i = 0; i < px.length; i++)
    if (d[i * 4 + 3]) px[i] = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
  return { name, w: c.w, h: c.h, ax: 12, ay: 30, px };
}

// ---------- sessizlik hattı
/** hattın yön sayısı (0–180°, 11,25° adım) ve döngü karesi */
export const HUSH_DIRS = 16,
  HUSH_K = 4,
  /** döşeme adımı (px) */
  HUSH_STEP = 8;
/** çubuğun yarı boyu (px): yüksek ses düz çizgiye iner */
const HUSH_H = [3.6, 2.4, 1.4];
/** Hattın yön indisi. */
export const hushDir = (dx: number, dy: number) =>
  ((Math.round(Math.atan2(dy, dx) / (Math.PI / HUSH_DIRS)) % HUSH_DIRS) + HUSH_DIRS) % HUSH_DIRS;
/** Döşeme: hat boyunca 1 px tel + ortasında tele dik ses çubuğu; sağ altta koyu gölge (açık ve koyu zemin). */
function hush(dir: number, k: number): SigFrame {
  const N = 13,
    m = N >> 1,
    g = new Grid(N, N),
    a = (dir * Math.PI) / HUSH_DIRS,
    ux = Math.cos(a),
    uy = Math.sin(a),
    flat = Math.abs(ux) >= Math.abs(uy),
    lit: [number, number, string][] = [];
  for (let y = -m; y <= m; y++)
    for (let x = -m; x <= m; x++) {
      const u = x * ux + y * uy,
        v = -x * uy + y * ux,
        // tel: ana eksende her adımda tam bir piksel
        wire = flat ? y === Math.round((x * uy) / ux) : x === Math.round((y * ux) / uy);
      if (k < 3 && Math.abs(u) <= 1 && Math.abs(v) <= HUSH_H[k])
        lit.push([x, y, x + y < 0 ? '#f6e6ff' : '#d3a8ff']);
      else if (wire && Math.abs(u) <= HUSH_STEP / 2) lit.push([x, y, '#b48cff']);
    }
  for (const [x, y] of lit) g.set(x + m + 1, y + m + 1, '#2a1a4e');
  for (const [x, y] of lit) if (g.at(x + m, y + m + 1) < 0) g.set(x + m, y + m + 1, '#2a1a4e');
  for (const [x, y, c] of lit) g.set(x + m, y + m, c);
  return { name: `hush_${dir}_${k}`, w: N, h: N, ax: m, ay: m, px: g.px };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Bütün kareler (oyun başına bir kez dokuya). */
export const sigFrames = (): SigFrame[] => [
  ...range(6).map((k) => balloon(`vow_${k}`, BIG, k)),
  ...range(6).map((k) => balloon(`mini_${k}`, MINI, k)),
  ...range(3).map(drop),
  ...SIGN.flatMap(([n, src, c]) => range(c).map((i) => sign(`${n}_${i}`, `${src}_${i}`))),
  ...range(HUSH_DIRS).flatMap((d) => range(HUSH_K).map((k) => hush(d, k))),
];

// ---------- alan izi
export interface Disc {
  x: number;
  y: number;
  r: number;
}
/** Kenar deseni: disk çevresinde `n` parça, her birinin `duty` payı dolu; `off` ilk parçanın kayması (parça payı). */
export interface Rim {
  n: (r: number) => number;
  duty: number;
  off: number;
}
/** dört yanda kısa köşebent; sık kesik */
export const BRACKET: Rim = { n: () => 4, duty: 0.34, off: 0.5 },
  DASH: Rim = { n: (r) => Math.max(8, Math.round((2 * Math.PI * r) / 11)), duty: 0.45, off: 0.5 };

/**
 * Diskleri tek leke olarak birleştirir: iç dolgu ve yalnız dış sınır, yatay piksel parçaları halinde. Üst üste binen
 * alan bir kez boyanır (saydam iz koyulaşmaz), içeride kalan kenar hiç çizilmez. Yalnız disk listesi değişince çağrılır.
 */
export function stain(
  D: readonly Disc[],
  rim: Rim,
  fill: (x: number, y: number, w: number, h: number) => void,
  edge: (x: number, y: number, w: number) => void,
) {
  if (!D.length) return;
  let y0 = Infinity,
    y1 = -Infinity;
  for (const d of D) {
    y0 = Math.min(y0, Math.round(d.y - d.r));
    y1 = Math.max(y1, Math.round(d.y + d.r));
  }
  /** satırın birleşik aralıkları: [baş, son) çiftleri */
  const spans = (y: number): number[] => {
    const q: [number, number][] = [];
    for (const d of D) {
      const k = d.r * d.r - (y + 0.5 - d.y) ** 2;
      if (k <= 0) continue;
      const h = Math.sqrt(k),
        a = Math.round(d.x - h),
        b = Math.round(d.x + h);
      if (b > a) q.push([a, b]);
    }
    q.sort((a, b) => a[0] - b[0]);
    const o: number[] = [];
    for (const [a, b] of q)
      if (o.length && a <= o[o.length - 1]) o[o.length - 1] = Math.max(o[o.length - 1], b);
      else o.push(a, b);
    return o;
  };
  const cover = (s: number[], x: number) => {
    for (let i = 0; i < s.length; i += 2) if (x >= s[i] && x < s[i + 1]) return s[i + 1];
    return 0;
  };
  /** sınır pikselinin sahibi disk: kesik onun açısıyla sayılır */
  const on = (x: number, y: number) => {
    let best = Infinity,
      o = D[0];
    for (const d of D) {
      const e = Math.abs(Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) - d.r);
      if (e < best) {
        best = e;
        o = d;
      }
    }
    const t = (Math.atan2(y + 0.5 - o.y, x + 0.5 - o.x) / (2 * Math.PI) + 1) * rim.n(o.r) + rim.off,
      f = t - Math.floor(t);
    return Math.abs(f - 0.5) < rim.duty / 2 + 1e-9;
  };
  let up: number[] = [],
    row = spans(y0),
    from = y0;
  for (let y = y0; y <= y1; y++) {
    const down = spans(y + 1);
    for (let i = 0; i < row.length; i += 2) {
      const a = row[i],
        b = row[i + 1];
      let run = -1;
      for (let x = a; x < b;) {
        const cu = cover(up, x),
          cd = cover(down, x),
          inner = cu && cd && x > a && x < b - 1,
          lit = !inner && on(x, y);
        if (lit && run < 0) run = x;
        if (!lit && run >= 0) {
          edge(run, y, x - run);
          run = -1;
        }
        x = inner ? Math.max(x + 1, Math.min(cu, cd, b - 1)) : x + 1;
      }
      if (run >= 0) edge(run, y, b - run);
    }
    // aynı aralıklı komşu satırlar tek dikdörtgen
    if (down.length !== row.length || down.some((v, i) => v !== row[i])) {
      for (let i = 0; i < row.length; i += 2) fill(row[i], from, row[i + 1] - row[i], y + 1 - from);
      from = y + 1;
    }
    up = row;
    row = down;
  }
}
