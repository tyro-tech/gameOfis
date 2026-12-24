/**
 * Fırça vuruşları (Cenk 2026-12-23: "karakterlerin silahlarında vfx pixel efekt… daha üst seviyeye"): silah efektinin
 * piksellerini kodla üretir. Saf dosya: Phaser yok, oyun RNG'si yok (tohumlu ayrı karma `hsh`), aynı girdi aynı piksel.
 *
 * Dört katman: ana şerit (uzunlamasına lif, yanında ince ikinci tel) · malzeme parçacığı (en uzun yaşayan) · zemin
 * izi (karakterlerin altında) · vuruş anı yıldızı. Bir silahın malzemesi, rampası ve varyantları `brush-table.ts`'te
 * tek satır; doku ve çizim `systems/brush-view.ts`.
 *
 * Kurallar: hücre içeriği yalnız rampa indisi (0 boş, 1 sıcak çekirdek … 5 mürekkep), yarı saydam piksel yok; şerit ve
 * tel hasar yarıçapı `R`'nin dışına taşmaz (`brush-fx.test.ts`), yalnız parçacıklar taşabilir.
 */

/** Rampa: sıcak çekirdek → açık → ana renk → koyu → mürekkep (sert basamak). */
export type Ramp = readonly [hot: string, lit: string, main: string, deep: string, ink: string];
export const HOT = 1,
  LIT = 2,
  MAIN = 3,
  DEEP = 4,
  INK = 5;

/** Bir kare: rampa indisleri ve çapa (karenin içinde, efektin dünya noktası). */
export interface Cell {
  w: number;
  h: number;
  ax: number;
  ay: number;
  d: Uint8Array;
}

/** Tohumlu karma, [0, 1). */
export function hsh(s: number, a: number, b = 0): number {
  let h =
    Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) ^
    Math.imul((a + 0x7f4a7c15) | 0, 0xc2b2ae35) ^
    Math.imul((b + 0x165667b1) | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Çapası ortada kare tuval; koordinat çapaya göre tam sayı piksel. Dolu kutuyu izler: kırpma bütün tuvali taramaz. */
export class Pad {
  readonly n: number;
  readonly d: Uint8Array;
  private x0 = 1e9;
  private y0 = 1e9;
  private x1 = -1;
  private y1 = -1;
  /** `top`–`bot`: yalnız bu satırlar çizilir (büyük kare şerit şerit üretilir) */
  constructor(
    readonly r: number,
    private top = -r,
    private bot = r,
  ) {
    this.n = r * 2 + 1;
    this.d = new Uint8Array(this.n * this.n);
  }
  private grow(x: number, y: number) {
    if (x < this.x0) this.x0 = x;
    if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
  }
  set(x: number, y: number, c: number) {
    x = Math.round(x) + this.r;
    y = Math.round(y) + this.r;
    if (x < 0 || x >= this.n || y < this.top + this.r || y > this.bot + this.r) return;
    this.d[y * this.n + x] = c;
    this.grow(x, y);
  }
  get(x: number, y: number) {
    x += this.r;
    y += this.r;
    return x >= 0 && y >= 0 && x < this.n && y < this.n ? this.d[y * this.n + x] : 0;
  }
  /** Kutudaki (çapaya göre, varsayılan bütün tuval) her piksele `f(x, y)`; 0 değilse yazar. */
  fill(f: (x: number, y: number) => number, ax = -this.r, ay = -this.r, bx = this.r, by = this.r) {
    const { n, r, d } = this,
      x0 = Math.max(-r, Math.floor(ax)),
      x1 = Math.min(r, Math.ceil(bx)),
      y1 = Math.min(this.bot, Math.ceil(by));
    for (let y = Math.max(this.top, Math.floor(ay)); y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const c = f(x, y);
        if (!c) continue;
        d[(y + r) * n + x + r] = c;
        this.grow(x + r, y + r);
      }
    return this;
  }
  /** Yarıçapın dışındakini sil. */
  clip(R: number) {
    const { n, r, d } = this;
    for (let y = -r, i = 0; y <= r; y++)
      for (let x = -r; x < n - r; x++, i++) if (x * x + y * y > R * R) d[i] = 0;
    return this;
  }
  /** Yalnız bu satırlar kalır (şerit üretiminde komşu payını at). */
  rows(top: number, bot: number) {
    const { n, r, d } = this,
      a = Math.max(0, top + r),
      b = Math.min(n - 1, bot + r);
    d.fill(0, 0, a * n);
    d.fill(0, (b + 1) * n);
    this.y0 = Math.max(this.y0, a);
    this.y1 = Math.min(this.y1, b);
    if (this.y0 > this.y1) this.x1 = -1;
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  /** Dolu kutuya kırpılmış hücre (boşsa 1×1). */
  cell(): Cell {
    const { n, r, d, x0, y0, x1, y1 } = this;
    if (x1 < 0) return { w: 1, h: 1, ax: 0, ay: 0, d: new Uint8Array(1) };
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1,
      o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) o.set(d.subarray((y + y0) * n + x0, (y + y0) * n + x0 + w), y * w);
    return { w, h, ax: r - x0, ay: r - y0, d: o };
  }
}

/** Fırçanın o anki hâli. */
export interface Bristle {
  seed: number;
  /** kuyruğun tellere ayrılan payı (0–1) */
  tail: number;
  /** kuruluk: kuyrukta lif arası boşluk (0–1) */
  dry: number;
  /** aşınma: 0 taze, 1 bitti (önce gövde, sonra çekirdek; kuyruk başa doğru çekilir) */
  wear: number;
  /** ısı: patlama karesinde +, soğurken − */
  heat: number;
  /** sıcak çekirdeğin genişlikteki yeri (0 ön kenar) */
  core: number;
}

/**
 * Tek fırça pikseli. `t` boyuna konum (0 kuyruk, 1 baş), `d` ön kenardan derinlik (px), `w` o noktadaki genişlik,
 * `along` boyuna piksel (kuru lif boşlukları). Lif = 1 px derinlik şeridi; her lifin kendi başı, sonu, tonu var.
 */
export function bristle(t: number, d: number, w: number, along: number, b: Bristle): number {
  if (d < 0 || d >= w || t < 0 || t > 1) return 0;
  const lane = Math.floor(d),
    r1 = hsh(b.seed, lane),
    r2 = hsh(b.seed + 7, lane),
    far = Math.abs((d + 0.5) / w - b.core); // çekirdekten uzaklık
  if (t < b.tail * (0.15 * r2 + r1 * (0.55 + far)) + b.wear * b.wear * (0.25 + 0.7 * far + 0.35 * r2))
    return 0;
  if (t > 1 - r2 * 0.07 - b.wear * 0.1 * r1) return 0;
  const gap = hsh(b.seed + 13, lane, Math.floor(along / (3 + r1 * 6)));
  if (gap < b.dry * (1 - t) ** 1.6 + b.wear * (0.1 + 1.55 * far) - 0.06) return 0;
  // ton: çekirdekten uzaklık + life özel sapma (lif lif) + boyunca kısa sürtme
  const v =
    1.06 -
    far * 1.8 +
    (t - 0.7) * 0.5 +
    (r1 - 0.5) * 0.62 +
    (hsh(b.seed + 17, lane, Math.floor(along / 9)) - 0.5) * 0.3 +
    b.heat -
    b.wear * 0.4;
  return v > 0.9 ? HOT : v > 0.7 ? LIT : v > 0.36 ? MAIN : v > 0.08 ? DEEP : INK;
}

const TAU = Math.PI * 2;
/** açıyı [0, 2π) */
const pos = (a: number) => ((a % TAU) + TAU) % TAU;

export interface Arc extends Bristle {
  /** dış kenar yarıçapı (px) */
  R: number;
  /** en geniş yeri (px) */
  w: number;
  /** kuyruğun açısı (rad, ekran: y aşağı) ve süpürme (işaret = yön) */
  from: number;
  sweep: number;
  /** merkezin kayması (hilalin içi daha dolu olsun diye) */
  squash?: number;
}
/** Baskı: kuyrukta tel gibi, başa doğru dolar, uçta küt biter. */
const press = (t: number, lo = 0.14) =>
  t < 0.72
    ? lo + (1 - lo) * Math.sin(((t / 0.72) * Math.PI) / 2) ** 1.3
    : 1 - ((t - 0.72) / 0.28) ** 2 * 0.62;
/** İki ucu da ince: hilal. */
const moon = (t: number) => Math.max(0.1, Math.sin(Math.min(1, t * 1.06) * Math.PI) ** 0.75);

/** Yay boyunca fırça darbesi (halka, hilal). `sym` hilal baskısı. */
export function arc(p: Pad, a: Arc, sym = false) {
  const s = Math.sign(a.sweep) || 1,
    S = Math.abs(a.sweep),
    lo = Math.max(0, a.R - a.w - 1),
    lo2 = lo * lo,
    hi2 = a.R * a.R;
  p.fill((x, y) => {
    const r2 = x * x + y * y;
    if (r2 > hi2 || r2 < lo2) return 0;
    const r = Math.sqrt(r2),
      t = pos((Math.atan2(y, x) - a.from) * s) / S;
    if (t > 1) return 0;
    return bristle(t, a.R - r, a.w * (sym ? moon(t) : press(t)), t * S * a.R, a);
  });
}
/** Şeridin yanındaki ince ikinci tel: `keep` parçalılık (1 dolu). */
export function wire(p: Pad, R: number, from: number, sweep: number, c: number, keep: number, seed: number) {
  const n = Math.ceil(Math.abs(sweep) * R * 1.2);
  for (let i = 0; i <= n; i++) {
    if (hsh(seed, i >> 2) > keep) continue;
    const a = from + (sweep * i) / n;
    // R'nin dışına yuvarlanmasın: kesirli konum içeri kırpılır
    p.set(Math.trunc(Math.cos(a) * R), Math.trunc(Math.sin(a) * R), c);
  }
}

export interface Dash extends Bristle {
  /** boy ve en (px); baş çapada, kuyruk `dir`'in tersinde */
  L: number;
  w: number;
  dir: number;
  /** kavis (px, yana) */
  bow: number;
  /** çizilen kısım: [kuyruk, baş] 0–1 */
  a: number;
  b: number;
}
/** Düz fırça darbesi (avuç çıkışı, uçan düşmanın izi). */
export function dash(p: Pad, k: Dash) {
  const c = Math.cos(k.dir),
    s = Math.sin(k.dir),
    m = k.w + Math.abs(k.bow) + 1; // kutu: kuyruk ucu ile çapa arası + en
  p.fill(
    (x, y) => {
      const u = x * c + y * s + k.L; // 0 kuyruk … L baş
      if (u < 0 || u > k.L) return 0;
      const t = (u / k.L - k.a) / (k.b - k.a);
      if (t < 0 || t > 1) return 0;
      const w = k.w * press(t, 0.56), // kuyrukta geniş kalır: orada seyrelen lifler ayrı tellere bölünür
        v = -x * s + y * c + k.bow * Math.sin((u / k.L) * Math.PI) + w / 2;
      return bristle(t, v, w, u, k);
    },
    Math.min(0, -c * k.L) - m,
    Math.min(0, -s * k.L) - m,
    Math.max(0, -c * k.L) + m,
    Math.max(0, -s * k.L) + m,
  );
}

/** Düzensiz uzun-kısa ışınlı yıldız. `gap` içi boşalma (ışınlar uçlarına çekilir). */
export function star(
  p: Pad,
  len: number,
  rays: number,
  dir: number,
  seed: number,
  gap: number,
  hot: number,
  /** yukarı bakan ışınların boyu (hasar sayısı üstte okunsun) */
  up = 1,
) {
  const A: { c: number; s: number; l: number; w: number }[] = [];
  for (let i = 0; i < rays; i++) {
    const a = dir + ((i + (hsh(seed, i) - 0.5) * 0.7) / rays) * TAU,
      fwd = 0.72 + 0.28 * Math.cos(a - dir); // gidiş yönünde uzar
    A.push({
      c: Math.cos(a),
      s: Math.sin(a),
      l:
        len *
        (i % 2 ? 0.42 + 0.2 * hsh(seed + 3, i) : 0.75 + 0.25 * hsh(seed + 5, i)) *
        fwd *
        (Math.sin(a) < -0.5 ? up : 1),
      w: 1.5 + hsh(seed + 9, i) * 1.1,
    });
  }
  const R0 = len * 0.24;
  p.fill((x, y) => {
    const r2 = x * x + y * y;
    if (r2 > len * len) return 0;
    const r = Math.sqrt(r2);
    let best = 0;
    if (r < R0 && gap <= 0) best = r < R0 * 0.7 ? HOT : LIT;
    for (const { c, s, l, w } of A) {
      if (r > l || r < l * gap || x * c + y * s <= 0) continue;
      const v = Math.abs(y * c - x * s),
        half = w * (1 - r / l) + 0.35;
      if (v > half) continue;
      const t = r / l < hot && v < half * 0.7 ? HOT : r / l < hot + 0.25 ? LIT : MAIN;
      if (!best || t < best) best = t;
    }
    return best;
  });
}

/**
 * Ses dalgası halkası: `R` çevresinde dikenli tel; `amp` en yüksek diken (px), 0 = sakin düz çizgi. Dikenler öbek
 * öbek ve içe bakar; tel tam `R`'de durur (hasar sınırı). `lean` iki diken arası px.
 */
export function wave(p: Pad, R: number, amp: number, c: number, lit: number, seed: number, lean = 4.4) {
  const n = Math.max(12, Math.round((TAU * R) / lean / 2) * 2),
    knots = 7 + (seed % 3); // ses öbekleri: yüksek laf, arası sus
  let px = 0,
    py = 0;
  for (let i = 0; i <= n; i++) {
    const k = i % n,
      u = (k / n) * knots,
      q = Math.floor(u),
      hill = Math.sin((u - q) * Math.PI) ** 1.6 * (0.35 + 0.65 * hsh(seed + 61, q)),
      loud = 0.04 + hill * (0.55 + 0.45 * hsh(seed, k)),
      a = ((k + (k % 2 ? 0 : (hsh(seed + 3, k) - 0.5) * 0.7)) / n) * TAU,
      r = R - 0.5 - (k % 2 ? 0 : amp * loud),
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    if (i) p.line(px, py, x, y, amp * loud > 3 ? lit : c);
    px = x;
    py = y;
  }
}

/** Parçacık: başlangıç, hız (px/sn), biçim. */
export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** ömür (sn) */
  life: number;
  k: number;
}
const DRAG = 5.5;
/** `t` sn sonra yeri: havada yavaşlar, düşer. */
export const bitAt = (b: Bit, t: number, g: number): [number, number] => {
  const e = (1 - Math.exp(-DRAG * t)) / DRAG;
  return [b.x + b.vx * e, b.y + b.vy * e + 0.5 * g * t * t];
};

export type Material = 'ink' | 'sound';
/** Tek parçacık: malzemeye özel biçim, ömrüyle küçülür. */
export function bit(p: Pad, m: Material, b: Bit, t: number, g: number) {
  const u = t / b.life;
  if (u >= 1) return;
  const [x, y] = bitAt(b, t, g),
    [x2, y2] = bitAt(b, Math.max(0, t - 0.035), g),
    r = b.k;
  if (m === 'ink') {
    if (r < 0.66) {
      // mürekkep damlası: yuvarlak baş, geldiği yöne incelen kısa kuyruk (gözyaşı); hızı düşünce yuvarlanır
      const big = r < 0.3 ? 2 : r < 0.5 ? 1 : 0,
        s = u > 0.8 ? 0 : u > 0.55 ? Math.max(0, big - 1) : big,
        L = Math.hypot(x - x2, y - y2) || 1,
        tail = Math.min(2 + big * 2, L),
        tx = ((x - x2) / L) * tail,
        ty = ((y - y2) / L) * tail,
        dot = (px: number, py: number, n: number) => {
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) p.set(px + i, py + j, INK);
        };
      p.line(x - tx * 1.6, y - ty * 1.6, x, y, INK);
      dot(x - tx * 0.7, y - ty * 0.7, s ? 2 : 1);
      if (s === 2) {
        for (let j = -1; j <= 2; j++)
          for (let i = -1; i <= 2; i++) if ((i > -1 && i < 2) || (j > -1 && j < 2)) p.set(x + i, y + j, INK);
        p.set(x, y, r < 0.18 ? HOT : MAIN);
      } else dot(x, y, s + 1);
    } else {
      // kopuk fırça teli: hafif kıvrık, dönerek düşer
      const a = r * 40 + u * 3.2,
        l = 2.4 + (1 - u) * 4,
        c = u < 0.3 ? HOT : u < 0.65 ? MAIN : DEEP;
      p.line(x - Math.cos(a) * l, y - Math.sin(a) * l, x, y, c);
      p.line(x, y, x + Math.cos(a + 0.6) * l, y + Math.sin(a + 0.6) * l, u < 0.3 ? LIT : c);
    }
  } else {
    // kırılan ses çubuğu: 2 px en, kısalarak düşer; sağ altında koyu kenar
    const h = Math.max(1, Math.round((3 + r * 6.5) * (1 - u))),
      c = u < 0.25 ? HOT : u < 0.5 ? LIT : MAIN;
    for (let i = 0; i < h; i++) {
      p.set(x, y - i, c);
      if (u < 0.75) p.set(x + 1, y - i, i ? c : MAIN);
      p.set(x + (u < 0.75 ? 2 : 1), y - i + 1, INK);
    }
  }
}

/**
 * Zeminde dişli kenarlı mürekkep lekesi: yatık, kısa-uzun dilli. `eat` kuruma (0–1): kenardan içe doğru öbek öbek
 * delinir, ortası en son gider.
 */
export function blot(p: Pad, rx: number, ry: number, seed: number, eat: number) {
  const N = 22,
    edge = Array.from(
      { length: N },
      (_, i) => 0.52 + 0.16 * hsh(seed + 1, i) + (i % 2 ? 0.34 * hsh(seed, i) ** 1.5 : 0),
    );
  p.fill((x, y) => {
    const a = (pos(Math.atan2(y / ry, x / rx)) / TAU) * N,
      i = Math.floor(a),
      f = a - i,
      e = edge[i % N] * (1 - f) + edge[(i + 1) % N] * f,
      r = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2) / e;
    if (r > 1) return 0;
    if (
      0.6 * hsh(seed + 4, (x + 64) >> 1, y) + 0.4 * hsh(seed + 5, (x + 64) >> 2, (y + 64) >> 1) <
      eat * (0.3 + r * 0.95) - 0.08
    )
      return 0;
    return r < 0.62 && hsh(seed + 6, (x + 64) >> 2, y) > 0.35 ? DEEP : INK;
  });
  // kopan damlalar
  for (let i = 0; i < 7; i++) {
    const a = hsh(seed + 30, i) * TAU,
      d = 0.86 + 0.3 * hsh(seed + 31, i),
      x = Math.cos(a) * rx * d,
      y = Math.sin(a) * ry * d;
    if (hsh(seed + 32, i) < eat * 1.3) continue;
    p.set(x, y, INK);
    if (i % 2) p.set(x + 1, y, INK);
  }
}
