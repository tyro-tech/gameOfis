/**
 * Mekân zemini motoru (survivor-mode.md §5): varyant başına tek 320×320 blok resmi. `parking-art.ts`, `canteen-art.ts` ve
 * sonraki mekânlar aynı parçaları kullanır; mekân yalnız kendi rampasını, tabanını (`lay`) ve işaretlerini yazar,
 * `venue-paint.ts` kaydına girer.
 *
 * Kurallar: bütün bloklar PK periyotlu aynı tabanı paylaşır (blok kenarında dikiş yok; işaret en dış piksele değmez). Işık ve
 * gölge rampada kademe kaydırır, yeni renk üretmez: her piksel `palette.json` rampasındadır. Saf modül (Phaser yok).
 */
export const PK = 320;

export const h2 = (x: number, y: number, s: number) => {
  let h = Math.imul(x + 71, 374761393) + Math.imul(y - 13, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Periyodik değer gürültüsü (0..1): kafes `c` birim, PK'da tekrar eder (blok kenarı dikişsiz). */
export function noise(x: number, y: number, c: number, s: number) {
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

export interface Floor {
  /** malzeme (rampa sırası) */
  mat: Uint8Array;
  /** rampadaki yer (kesirli; sonda yuvarlanır) */
  lvl: Float32Array;
  /** ince aşınma gürültüsü (boya çapağı) */
  wear: Float32Array;
  /** iri pürüz (leke ve ışık kenarı) */
  rough: Float32Array;
  /** çıplak zemin malzemesi sayısı: `mat < bare` olan piksele işaret boyanır */
  bare: number;
}
export const idx = (x: number, y: number) => y * PK + x;
export const inB = (x: number, y: number) => x >= 0 && y >= 0 && x < PK && y < PK;

/** Ortak taban: gürültü alanları motordan, malzeme ve kademe mekândan (`lay`, piksel başına `[malzeme, kademe]`). */
export function layFloor(bare: number, lay: (x: number, y: number, r: number) => [number, number]): Floor {
  const n = PK * PK,
    f: Floor = {
      mat: new Uint8Array(n),
      lvl: new Float32Array(n),
      wear: new Float32Array(n),
      rough: new Float32Array(n),
      bare,
    };
  for (let y = 0; y < PK; y++)
    for (let x = 0; x < PK; x++) {
      const i = idx(x, y);
      f.wear[i] = noise(x, y, 2, 5) * 0.7 + noise(x, y, 10, 6) * 0.3;
      f.rough[i] = noise(x, y, 4, 7) * 0.55 + noise(x, y, 16, 8) * 0.45;
      [f.mat[i], f.lvl[i]] = lay(x, y, h2(x, y, 4));
    }
  return f;
}

/** Boya: aşınan yerde zemin görünür; `keep` 0..1 (büyük = daha dolu). */
export function stain(f: Floor, x: number, y: number, m: number, keep = 0.78) {
  if (!inB(x, y)) return;
  const i = idx(x, y);
  if (f.wear[i] > keep) return;
  if (f.mat[i] < f.bare) f.mat[i] = m;
}
export const bar = (f: Floor, x: number, y: number, w: number, h: number, m: number, keep?: number): void => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) stain(f, x + i, y + j, m, keep);
};
export const add = (f: Floor, x: number, y: number, d: number) => {
  if (inB(x, y)) f.lvl[idx(x, y)] += d;
};
/** Pürüzlü kenarlı leke (yağ, nem) ya da aydınlık. */
export function blob(f: Floor, cx: number, cy: number, r: number, d: number) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!inB(x, y)) continue;
      const q = Math.hypot(x - cx, (y - cy) * 1.25) / r + (f.rough[idx(x, y)] - 0.5) * 0.9;
      if (q < 0.55) f.lvl[idx(x, y)] += d;
      else if (q < 0.9) f.lvl[idx(x, y)] += d * 0.5;
    }
}

/** Zemin işareti (`office-rooms.json maps.<harita>` pads), blok koordinatı. */
export interface FloorMark {
  x: number;
  y: number;
  w: number;
  h: number;
  style: string;
  /** kısa kod (`code`: veriden, `spot`: blok koordinatından) */
  t?: string;
}
export type Painter = (f: Floor, p: FloorMark) => void;
export type Side = 'n' | 's' | 'e' | 'w';

/** Yön oku (gövde + uç), `p` kutusuna oturur. */
export const arrow =
  (dir: Side, m: number): Painter =>
  (f, p) => {
    const vert = dir === 'n' || dir === 's',
      L = vert ? p.h : p.w,
      W = vert ? p.w : p.h,
      head = Math.min(Math.ceil(W / 2) + 1, L);
    for (let a = 0; a < L; a++) {
      const half = a < head ? (a * (W / 2)) / head : W / 8 + 0.5;
      for (let b = -Math.floor(half); b <= Math.floor(half); b++) {
        const c = Math.floor((vert ? p.x : p.y) + W / 2) + b;
        if (dir === 'n') stain(f, c, p.y + a, m, 0.78);
        else if (dir === 's') stain(f, c, p.y + p.h - 1 - a, m, 0.78);
        else if (dir === 'w') stain(f, p.x + a, c, m, 0.78);
        else stain(f, p.x + p.w - 1 - a, c, m, 0.78);
      }
    }
  };
/** Tavan ışığı havuzu: kademeli aydınlık elips. */
export const pool =
  (gain: number): Painter =>
  (f, p) => {
    const cx = p.x + p.w / 2,
      cy = p.y + p.h / 2;
    for (let y = Math.max(0, p.y); y < Math.min(PK, p.y + p.h); y++)
      for (let x = Math.max(0, p.x); x < Math.min(PK, p.x + p.w); x++) {
        const q = Math.hypot((x - cx) / (p.w / 2), (y - cy) / (p.h / 2));
        if (q >= 1) continue;
        f.lvl[idx(x, y)] += gain * (1 - q * q) * (1 - q * 0.3);
      }
  };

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
/** Kod metni (`B3`, `-3`; 5×7): dolu piksellerin sol üstü, `s` tam sayı ölçek; genişlik (6n − 1)·s. */
export function glyphs(t: string, s: number, dot: (x: number, y: number) => void) {
  [...t].forEach((ch, i) =>
    (GLYPH[ch] ?? []).forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '#') return;
        for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) dot((i * 6 + x) * s + a, y * s + b);
      }),
    ),
  );
}
/** Kutuya sığan en büyük tam sayı ölçekle ortalanmış kod: sol üst + ölçek. */
export function codeBox(p: FloorMark, n: number) {
  const s = Math.max(1, Math.floor(Math.min(p.w / (n * 6 - 1), p.h / 7)));
  return { s, x: Math.round(p.x + (p.w - (n * 6 - 1) * s) / 2), y: Math.round(p.y + (p.h - 7 * s) / 2) };
}

/** Eşya kutusu (blok koordinatı): katı olanların altına zemin gölgesi boyanır. */
export interface FloorBody {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Bir varyantın blok zemini (RGBA; tohumsuz: aynı girdi = aynı resim): taban kopyası + işaretler + katı eşya gölgesi. */
export function blockFloor(
  base: Floor,
  rgb: number[][],
  marks: FloorMark[],
  bodies: FloorBody[],
  painter: (style: string) => Painter | undefined,
): Uint8ClampedArray {
  const f: Floor = { ...base, mat: base.mat.slice(), lvl: base.lvl.slice() };
  for (const m of marks) painter(m.style)?.(f, m);
  // katı eşya gölgesi: ışık sol üst → sağ alta düşer
  for (const o of bodies)
    for (let y = o.y + o.h - 14; y < o.y + o.h + 5; y++)
      for (let x = o.x + 1; x < o.x + o.w + 6; x++) {
        const out = x >= o.x + o.w + 3 || y >= o.y + o.h + 2 || x < o.x + 3;
        add(f, Math.round(x), Math.round(y), out ? -0.9 : -1.9);
      }
  const px = new Uint8ClampedArray(PK * PK * 4);
  for (let i = 0; i < PK * PK; i++) {
    const r = rgb[f.mat[i]],
      c = r[Math.max(0, Math.min(r.length - 1, Math.round(f.lvl[i])))];
    px[i * 4] = c >> 16;
    px[i * 4 + 1] = (c >> 8) & 255;
    px[i * 4 + 2] = c & 255;
    px[i * 4 + 3] = 255;
  }
  return px;
}
/** Palet rampaları (`rrggbb`) → sayı. */
export const rampRgb = (ramps: string[][]) => ramps.map((r) => r.map((h) => parseInt(h, 16)));
