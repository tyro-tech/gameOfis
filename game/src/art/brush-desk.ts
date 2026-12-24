import { bitAt, bristle, hsh, star, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Bit } from './brush-fx';
import { ACC1, ACC2, ACC3, body, clean, cupRing, ribbon } from './brush-forms';

/**
 * Fırça efektlerinin malzeme şekilleri (grup 2): faks kâğıdı ve tarama ışığı (Mahmut), kod blokları ve geri sarma
 * (İbrahim), kesik gölge darbesi (Mehmet), gül ve saten kurdele (Nuri), çay buharı ve tepsi yayı (Murat). Saf dosya;
 * kare takımları `brush-table.ts`, ulti dönüşleri `brush-ulti.ts`. Hepsi özgün; piksel hep rampa indisi.
 */
const TAU = Math.PI * 2;
type P2 = readonly [number, number];

/** Dolu dikdörtgen. */
function rect(p: Pad, x: number, y: number, w: number, h: number, c: number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(Math.round(x) + i, Math.round(y) + j, c);
}

// ---------- Mahmut: faks kâğıdı
/** Kâğıt yüzü: ince koyu kontur, dalga gölgesi, enine baskı satırları (yazı değil, çizgi), kenarda tırtık delikleri. */
function paper(v: number, w: number, along: number, seed: number, hot: boolean, holes: boolean): number {
  if (v < 1 || v >= w - 1) return INK;
  const a = Math.floor(along),
    c = Math.floor(v),
    in2 = w - 1 - v;
  if (holes && w > 11 && (c === 2 || (in2 >= 1.4 && in2 < 2.4)) && a % 6 < 2) return INK;
  const m = holes ? 4 : 2,
    row = Math.floor(along / 4);
  if (
    !hot &&
    w > 6 &&
    c >= m &&
    in2 > m - 0.6 &&
    a % 4 === 0 &&
    hsh(seed, row) > 0.22 &&
    hsh(seed + 1, row, c >> 1) > 0.25
  )
    return hsh(seed + 2, row) > 0.82 ? ACC3 : DEEP;
  const fold = Math.sin(along / 8.5 + seed);
  return hot || fold > -0.15 ? HOT : fold > -0.75 || v < w * 0.4 ? LIT : MAIN;
}
/** Kâğıdın sarıldığı rulo: şeridin ucunda, içinde sarmal. */
function roll(p: Pad, x: number, y: number, r: number) {
  p.fill(
    (px, py) => {
      const dx = px - x,
        dy = py - y,
        q = Math.hypot(dx, dy);
      if (q > r) return 0;
      if (q > r - 1.2) return INK;
      const s = (q + ((Math.atan2(dy, dx) + Math.PI) / TAU) * 3) % 3;
      return s < 0.9 && q > 1.4 ? DEEP : dx + dy < 0 ? HOT : LIT;
    },
    x - r,
    y - r,
    x + r,
    y + r,
  );
}
/** Tarama ışığı: merkezden kenara ince kehribar çubuk, arkasında seyrelen iz. */
function beam(p: Pad, a: number, r0: number, r1: number, w: number, dir: number) {
  const c = Math.cos(a),
    s = Math.sin(a);
  p.fill((x, y) => {
    const u = x * c + y * s,
      v = (-x * s + y * c) * dir;
    if (u < r0 || u > r1 || u * u + v * v > r1 * r1) return 0;
    const k = Math.abs(v);
    if (k < w * 0.3) return HOT;
    if (k < w * 0.55) return ACC1;
    if (k < w * 0.8) return ACC2;
    // iz: yalnız geride, satır satır
    return v < 0 && k < w * 2.6 && Math.floor(u) % 3 === 0 && k < w * (0.8 + 1.8 * hsh(41, Math.floor(u / 3)))
      ? ACC2
      : 0;
  });
}
export interface FaxCut {
  R: number;
  w: number;
  from: number;
  dir: 1 | -1;
  tail: number;
  head: number;
  coil: number;
  seed: number;
  hot: boolean;
  /** yırtılma (0–1): şerit tek tek yapraklara ayrılır */
  tear: number;
  holes: boolean;
  /** tur başına yaprak */
  n: number;
}
export function faxStrip(p: Pad, o: FaxCut) {
  ribbon(
    p,
    {
      R: o.R,
      from: o.from,
      dir: o.dir,
      tail: o.tail,
      head: o.head,
      coil: o.coil,
      w: (s) => {
        // yaprak uçları kıvrılır: yırtılınca şerit yaprak ortasında kalın
        const u = s * o.n - Math.floor(s * o.n);
        return o.w * (o.tear > 0 ? 1 - o.tear * 0.5 * (0.6 + 0.8 * Math.abs(u - 0.5)) : 1);
      },
      edge: (s) => -(1 + Math.sin(s * 31 + o.seed)) * 0.9 - o.tear * 3 * hsh(o.seed + 8, Math.floor(s * o.n)),
    },
    (_, v, w, along) => {
      if (o.tear > 0) {
        const L = (TAU * o.R) / o.n,
          i = Math.floor(along / L),
          u = along - i * L,
          cut = o.tear * L * (0.28 + 0.24 * hsh(o.seed + 5, i)) + ((Math.floor(v) * 7) % 5) * 0.5;
        if (hsh(o.seed + 6, i) < o.tear - 0.46) return 0;
        if (u < cut || u > L - cut) return 0;
        if (u < cut + 1.1 || u > L - cut - 1.1) return INK;
      }
      return paper(v, w, along, o.seed, o.hot, o.holes);
    },
  );
}
/** Faks halkası: kâğıt elden çıkıp çevreye sarılır, tarama ışığı döner, yapraklara ayrılıp savrulur. Dış kenar `R`. */
export function fax(p: Pad, R: number, v: number, f: number, rich: boolean) {
  const dir = v % 2 ? -1 : 1,
    from = [-2.2, 0.5, 1.9][v % 3],
    w = Math.min(17, 5 + R * 0.17),
    size = [0.62, 1, 1, 1, 1, 1][f],
    head = [0.55, 0.96, 1.1, 1.14, 1.16, 1.16][f],
    tail = [0, 0, 0.06, 0.14, 0.2, 0.26][f],
    tear = [0, 0, 0, 0.3, 0.62, 0.9][f],
    seed = 3100 + v * 17,
    at = from + dir * (head * TAU + 0.02);
  if (rich && f > 0 && f < 5)
    faxStrip(p, {
      R: R * 0.62,
      w: w * 0.62,
      from: from + 2.4,
      dir: -dir as 1 | -1,
      tail: tail + 0.05,
      head: head * 0.86,
      coil: 0.1,
      seed: seed + 4,
      hot: f === 1,
      tear: Math.min(1, tear * 1.3),
      holes: false,
      n: 6,
    });
  if (f > 0 && f < 4) beam(p, at, R * 0.3, R - 0.5, f === 1 ? 6 : 4, dir);
  faxStrip(p, {
    R: R * size - 0.5,
    w,
    from,
    dir,
    tail,
    head,
    coil: 0.13,
    seed,
    hot: f === 1,
    tear,
    holes: rich,
    n: R < 50 ? 6 : 8,
  });
  if (f < 3) {
    const r = R * size - w * 0.52;
    roll(p, Math.cos(at) * r, Math.sin(at) * r, w * (f === 0 ? 0.62 : 0.52));
  }
}
/** Ulti: tam boy faks rulosu kahramanın çevresine sarılır, tarama ışığı döner, dilekçe yapraklarına ayrılır. */
export function faxSpin(
  p: Pad,
  R: number,
  f: number,
  k: { tail: number; head: number; wear: number; grow: number },
) {
  const from = -2.4,
    head = k.head,
    at = from + head * TAU,
    tear = k.wear;
  if (f < 9) {
    faxStrip(p, {
      R: R * 0.6 * k.grow,
      w: 12,
      from: 1.1,
      dir: -1,
      tail: k.tail,
      head: Math.min(head, k.tail + 0.92),
      coil: 0.08,
      seed: 3205,
      hot: f === 4,
      tear: Math.min(1, tear * 1.25),
      holes: false,
      n: 7,
    });
    if (f > 0 && f < 7) beam(p, at, R * 0.34, R * k.grow - 1, f < 6 ? 8 : 5, 1);
  }
  faxStrip(p, {
    R: R * k.grow - 0.5,
    w: 25,
    from,
    dir: 1,
    tail: k.tail,
    head,
    coil: 0.14,
    seed: 3201,
    hot: f === 4,
    tear,
    holes: true,
    n: 9,
  });
  if (f < 7) roll(p, Math.cos(at) * (R * k.grow - 13), Math.sin(at) * (R * k.grow - 13), 13);
}

// ---------- İbrahim: kod blokları
/** Bir kod parçasının rengi (söz dizimi boyası): turkuaz ağırlıklı, araya kehribar, mercan, mor. */
const tone = (h: number, hot: boolean) =>
  hot
    ? h < 0.5
      ? HOT
      : h < 0.75
        ? LIT
        : ACC1
    : h < 0.3
      ? MAIN
      : h < 0.46
        ? LIT
        : h < 0.68
          ? ACC1
          : h < 0.84
            ? ACC2
            : ACC3;
/** Tek blok: üstü açık, altı ve sağı koyu (kalın piksel). */
function token(p: Pad, x: number, y: number, w: number, h: number, c: number) {
  rect(p, x, y, w, h, INK);
  rect(p, x, y, w - 1, h - 1, c);
}
export interface CodeCut {
  /** dolu bant: iç ve dış pay (0–1) */
  a: number;
  b: number;
  keep: number;
  hot: boolean;
  /** satırların geriye kayması (px) */
  back: number;
}
/** Kod satırları: girintili bloklar basamaklı bir daire doldurur; dış basamaklar `R`'de biter. */
function lines(p: Pad, R: number, seed: number, u: number, h: number, o: CodeCut) {
  const rows = Math.floor(R / h);
  for (let j = -rows; j < rows; j++) {
    const y = j * h,
      far = Math.max(Math.abs(y), Math.abs(y + h - 1)),
      half = Math.sqrt(Math.max(0, R * R - far * far));
    let x = -Math.floor(half / u) * u + (hsh(seed + 2, j) < 0.4 ? u : 0);
    for (let i = 0; x < half; i++) {
      const n = 1 + Math.floor(hsh(seed + 3, j, i) * 3),
        w = Math.min(n * u, Math.floor((half - x) / u) * u),
        c = hsh(seed + 4, j, i),
        m = Math.hypot(x + w / 2, y + h / 2) / R;
      if (w > 0 && m >= o.a && m <= o.b && hsh(seed + 5, j, i) < o.keep) {
        const bx = x - o.back * (0.4 + hsh(seed + 6, j));
        if (Math.hypot(bx, far) <= R) token(p, bx, y, w - 1, h - 1, tone(c, o.hot));
      }
      x += Math.max(u, w) + (hsh(seed + 7, j, i) < 0.35 ? u : 0);
    }
  }
}
/** Geri sarma izi: çember boyunca saat yönünün tersine koşan kare tireler, başında ok. */
function rewind(
  p: Pad,
  R: number,
  at: number,
  sweep: number,
  s: number,
  c: number,
  seed: number,
  arrow: boolean,
) {
  const n = Math.round((TAU * R) / (s * 1.9));
  for (let i = 0; i < n * sweep; i++) {
    const a = at + (i / n) * TAU,
      z = Math.max(2, Math.round(s * (1 - (i / n / sweep) * 0.5)));
    if (i > n * sweep * 0.45 && hsh(seed, i) < 0.3) continue;
    const r = R - z * 0.72;
    token(p, Math.cos(a) * r - z / 2, Math.sin(a) * r - z / 2, z + 1, z + 1, i % 4 === 2 ? ACC1 : c);
  }
  if (!arrow) return;
  arrowhead(p, R - s * 1.15, at, s * 1.15);
}
/** Geri sarma işareti: `at` açısında, çembere teğet, saat yönünün tersine bakan iki kalın köşeli çengel. */
function arrowhead(p: Pad, r: number, at: number, z: number) {
  const t = at - Math.PI / 2,
    c = Math.cos(t),
    s = Math.sin(t),
    th = Math.max(2, Math.round(z * 0.34)),
    x0 = Math.cos(at) * r,
    y0 = Math.sin(at) * r;
  for (const [o, w] of [
    [1, th + 2],
    [0, th],
  ])
    for (const [i, k] of [0.75, -0.15].entries()) {
      const n = Math.ceil(z * 2.4);
      for (let j = -n; j <= n; j++) {
        const q = j / n,
          u = (k - Math.abs(q) * 0.85) * z,
          v = q * z * 0.95,
          x = Math.round(x0 + u * c - v * s - w / 2),
          y = Math.round(y0 + u * s + v * c - w / 2);
        rect(p, x, y, w, w, o ? INK : i ? ACC1 : q < 0 ? HOT : LIT);
      }
    }
}
export function code(p: Pad, R: number, v: number, f: number, rich: boolean) {
  const seed = 3300 + v * 19,
    u = rich ? 5 : R < 22 ? 4 : 5,
    h = rich ? 6 : 5;
  lines(
    p,
    R - 0.5,
    seed,
    u,
    h,
    [
      { a: 0, b: 0.55, keep: 1, hot: true, back: 0 },
      { a: 0, b: 0.97, keep: 0.95, hot: true, back: 0 },
      { a: 0.3, b: 1, keep: 0.9, hot: false, back: 0 },
      { a: 0.52, b: 1, keep: 0.75, hot: false, back: 1 },
      { a: 0.66, b: 1, keep: 0.5, hot: false, back: 2.5 },
      { a: 0.72, b: 1, keep: 0.22, hot: false, back: 4 },
    ][f],
  );
  if (f > 0)
    rewind(
      p,
      R,
      [0, 0.9, 0.1, -0.7, -1.4, -2][f] + v * 2.1,
      [0, 0.3, 0.42, 0.42, 0.34, 0.2][f],
      rich ? 5 : 4,
      f === 1 ? HOT : LIT,
      seed + 9,
      f < 5,
    );
}
/** Ulti: blok blok örülmüş geri sarma şeridi; iki büyük ok saat yönünün tersine döner, sonra parça parça silinir. */
export function rewindSpin(
  p: Pad,
  R: number,
  f: number,
  k: { tail: number; head: number; wear: number; grow: number },
) {
  const r = (R - 1) * k.grow,
    lane = 8,
    span = Math.min(k.head, 1.02) * 0.94;
  for (const [from, kr, W, seed, share] of [
    [0.4, 1, 30, 3401, 0.46],
    [0.4 + Math.PI, 1, 30, 3402, 0.46],
    [2.1, 0.58, 15, 3403, 0.8],
  ] as const) {
    const turn = -k.head * TAU * 0.8,
      head = Math.max(0.04, span * share),
      tail = Math.min(head - 0.02, k.tail * share * 0.85);
    ribbon(
      p,
      {
        R: r * kr,
        from: from + turn + head * TAU,
        dir: -1,
        tail,
        head,
        coil: 0,
        w: (_, q) => W * Math.min(1, 0.3 + q * 1.4),
      },
      (_, v, w, along) => {
        const l = Math.floor(v / lane),
          lv = v - l * lane;
        if (lv < 1 || v > w - 1) return 0;
        // bloklar: boyu 1–3 birim, arada boşluk
        const u = 7,
          a = along + hsh(seed, l) * 40,
          i = Math.floor(a / u),
          au = a - i * u,
          joined = hsh(seed + 1, l, i) < 0.5,
          c = hsh(seed + 2, l, hsh(seed + 1, l, i - 1) < 0.5 ? i - 1 : i);
        if (hsh(seed + 3, l, i >> 1) < k.wear * 1.25 - 0.05) return 0;
        if (!joined && au > u - 1.6) return 0;
        if (lv > lane - 1.6 || (!joined && au > u - 2.7)) return INK;
        return tone(c, f === 4 || f === 5);
      },
    );
    if (f < 9) arrowhead(p, r * kr - W * 0.5, from + turn, W * 0.52);
  }
}

// ---------- Mehmet: kesik gölge darbesi
export interface Slash {
  a: number;
  R: number;
  w: number;
  bow: number;
  /** merkezden yana kayma (px) */
  off: number;
  /** çizilen boy [0–1] */
  from: number;
  to: number;
  seed: number;
  /** kesik parçaların kayması (px) */
  slip: number;
  wear: number;
  hot: boolean;
}
/** İnce kesik: mercek biçimi, iki üç yerinden kopuk; kopan parça yana kayar. Işığın altında kalın gölgesi var. */
export function slash(p: Pad, o: Slash) {
  const c = Math.cos(o.a),
    s = Math.sin(o.a),
    L = Math.sqrt(Math.max(1, o.R * o.R - o.off * o.off)),
    cuts = [0.2 + 0.14 * hsh(o.seed, 1), 0.46 + 0.12 * hsh(o.seed, 2), 0.74 + 0.1 * hsh(o.seed, 3)];
  p.fill((x, y) => {
    const u = ((x * c + y * s) / L + 1) / 2;
    if (u < o.from || u > o.to) return 0;
    let k = 0;
    for (const q of cuts) {
      if (Math.abs(u - q) < 0.013 + o.wear * 0.09) return 0;
      if (u > q) k++;
    }
    const side = (k % 2 ? 1 : -1) * o.slip * (k ? 1 : 0.4),
      m = 1 - (2 * u - 1) ** 2,
      v = -x * s + y * c - o.off - o.bow * m - side,
      h = Math.max(0.55, o.w * m ** 0.8 * (1 - o.wear * 0.75));
    if (v < -h * 0.55 || v > h * 1.5) return 0;
    if (o.wear > 0.45 && hsh(o.seed + 9, Math.floor(u * 24)) < (o.wear - 0.45) * 1.5) return 0;
    if (v < h * 0.22) return o.hot || o.wear < 0.3 ? HOT : LIT;
    return v < h * 0.55 ? (o.hot ? LIT : MAIN) : v < h * 0.9 ? DEEP : INK;
  });
}
export function shade(p: Pad, R: number, v: number, f: number, rich: boolean) {
  const seed = 3500 + v * 23,
    wear = [0, 0, 0.12, 0.4, 0.66, 0.9][f],
    slip = [0, 0, 1.4, 2.4, 3.2, 4][f],
    w = (rich ? 3.3 : 2.7) * (0.7 + R / 90),
    // çapraz çift · uzun yatık + kısa dik · iç içe iki kavis
    set: [number, number, number, number][] = [
      [
        [-0.62, 3, 0, 1],
        [0.86, -3, 0, 0.92],
      ],
      [
        [0.2, -5, 1, 1],
        [-1.25, 3, -2, 0.7],
      ],
      [
        [-0.35, 15, -6, 1],
        [1.05, -4, 2, 0.74],
      ],
    ][v % 3] as [number, number, number, number][];
  if (rich)
    set.push(
      [
        [2.5, 9, 6, 0.9],
        [0.95, 8, -7, 0.9],
        [2.2, -6, -5, 0.94],
      ][v % 3] as [number, number, number, number],
    );
  set.forEach(([a, bow, off, k], i) => {
    if (f === 0 && i) return;
    slash(p, {
      a,
      R: R * k - 0.3,
      w: w * (i ? 0.8 : 1),
      bow: bow * (R / 30),
      off,
      from: 0,
      to: f === 0 ? 0.62 : 1,
      seed: seed + i * 5,
      slip,
      wear: Math.min(1, wear + i * 0.06),
      hot: f === 1,
    });
  });
  if (f === 1) star(p, R * 0.3, 5, 0.3 + v, seed, 0, 0.9);
  p.clip(R + 0.5);
}
/** Ulti: üç ince gölge bıçağı kahramanın çevresinde tek tur döner, kopuk kopuk dağılır. */
export function shadeSpin(
  p: Pad,
  R: number,
  f: number,
  k: { tail: number; head: number; wear: number; grow: number },
) {
  for (const [i, r, w] of [
    [0, 1, 15],
    [1, 0.98, 12],
    [2, 0.94, 14],
    [3, 0.56, 7],
    [4, 0.5, 6],
  ] as const) {
    const base = i < 3 ? (i / 3) * TAU : 1 + (i - 3) * Math.PI,
      len = i < 3 ? 0.36 : 0.4,
      head = Math.min(len, 0.1 + k.head * 0.34),
      b = { seed: 3601 + i, tail: 0.3, dry: 0.35, core: 0.2, wear: k.wear * 0.8, heat: f === 4 ? 0.5 : 0.05 };
    ribbon(
      p,
      {
        R: R * r * k.grow,
        from: base + k.head * TAU * 0.72 - head * TAU,
        dir: 1,
        tail: Math.min(head - 0.01, k.tail * len * 0.8),
        head,
        // baş dışarıda, kuyruk merkeze doğru: burgaç
        coil: 0.9,
        w: (_, q) => 1.4 + w * Math.sin(Math.min(1, q * 1.05) * Math.PI) ** 0.7 * (1 - k.wear * 0.6),
      },
      (q, v, ww, along) => {
        // kesikler: şerit iki yerinden kopuk
        for (const c of [0.34, 0.62, 0.84]) if (Math.abs(q - c - 0.03 * i) < 0.012 + k.wear * 0.05) return 0;
        if (v > ww * 0.62 && ww > 3) return v > ww * 0.8 ? INK : DEEP;
        if (v < Math.min(3, ww * 0.26) && k.wear < 0.5) return HOT;
        return bristle(q, v, ww * 0.68, along, b);
      },
    );
  }
}
/** Kopyanın dağılışı: ince uzun gölge ışınları tam `R`'ye iner, ortası boşalır. */
export function shadeBlast(p: Pad, R: number, f: number) {
  const wear = [0, 0, 0.15, 0.38, 0.6, 0.8, 0.95][f],
    n = 7;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5 * hsh(3701, i)) / n) * TAU,
      r = R * (i % 2 ? 0.8 : 1) * [0.6, 1, 1, 1, 1, 1, 1][f],
      gap = [0, 0.1, 0.36, 0.52, 0.66, 0.78, 0.88][f],
      c = Math.cos(a),
      s = Math.sin(a);
    p.fill((x, y) => {
      const u = (x * c + y * s) / r;
      if (u < gap || u > 1) return 0;
      if (Math.abs(u - 0.55 - 0.1 * hsh(3702, i)) < 0.02 + wear * 0.05) return 0;
      const v = -x * s + y * c + 9 * Math.sin(u * 2.2) * (i % 2 ? 1 : -1) * 0.5,
        h = (i % 2 ? 3 : 4.6) * (1 - u) ** 0.6 * (1 - wear * 0.6) + 0.5;
      if (v < -h * 0.6 || v > h) return 0;
      return v < h * 0.25 ? (wear < 0.45 ? HOT : LIT) : v < h * 0.6 ? MAIN : INK;
    });
  }
  if (f < 3) star(p, R * [0.45, 0.5, 0.42][f], 9, 0.2, 3703, f === 2 ? 0.55 : 0, 0.7);
  p.clip(R + 0.5);
}

// ---------- Nuri: gül ve saten kurdele
/** Tek yaprak: dibi `(x, y)`, `a` yönünde; ucu çentikli, ışık sol üstte, altı koyu. */
export function petal(
  p: Pad,
  x: number,
  y: number,
  a: number,
  L: number,
  W: number,
  hot: boolean,
  alt = false,
) {
  const c = Math.cos(a),
    s = Math.sin(a),
    m = L + W;
  p.fill(
    (px, py) => {
      const u = ((px - x) * c + (py - y) * s) / L,
        v = -(px - x) * s + (py - y) * c;
      if (u < 0 || u > 1) return 0;
      const h = W * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.86) ** 1.25) ** 0.7,
        q = Math.abs(v);
      if (q > h || (u > 0.86 && q < (u - 0.86) * L * 0.9)) return 0;
      if (q > h - 1 && (px - x) * 0.4 + (py - y) > 0) return u < 0.3 ? INK : DEEP;
      if (q > h - 1) return hot ? MAIN : u > 0.4 ? HOT : LIT;
      if (hot) return u > 0.4 ? HOT : u > 0.2 ? LIT : MAIN;
      const up = -(px - x) * 0.3 - (py - y) + v * 0.2 > -L * 0.1;
      if (alt) return u < 0.25 ? MAIN : up ? HOT : LIT;
      return u < 0.22 ? DEEP : u > 0.78 ? LIT : up ? LIT : MAIN;
    },
    x - m,
    y - m,
    x + m,
    y + m,
  );
}
/** Saten kurdele: `at(u)` boyunca dönen şerit; ön yüzü parlak, arkası koyu, dönüşte tel gibi incelir. */
export function satin(
  p: Pad,
  at: (u: number) => P2,
  W: number,
  turns: number,
  ph: number,
  o: { from?: number; to?: number; hot?: boolean; cols?: readonly [number, number, number]; n?: number } = {},
) {
  const { from = 0, to = 1, hot = false, cols = [HOT, LIT, MAIN], n = 90 } = o;
  for (let i = Math.floor(from * n); i <= to * n; i++) {
    const u = i / n,
      [x, y] = at(u),
      [x2, y2] = at(u + 0.01),
      D = Math.hypot(x2 - x, y2 - y) || 1,
      nx = -(y2 - y) / D,
      ny = (x2 - x) / D,
      k = Math.cos(ph + u * turns * TAU),
      end = Math.min(1, u * 7, (1 - u) * 7 + 0.35),
      h = (W / 2) * (0.24 + 0.76 * Math.abs(k)) * end,
      m = Math.ceil(h * 1.6);
    for (let j = -m; j <= m; j++) {
      const q = (j / m) * h,
        e = j / m;
      p.set(
        x + nx * q,
        y + ny * q,
        Math.abs(e) > 0.86 && h > 1.6
          ? e > 0
            ? INK
            : hot
              ? HOT
              : cols[1]
          : k > 0
            ? hot || Math.abs(e + 0.25) < 0.26
              ? cols[0]
              : e < 0.2
                ? cols[1]
                : cols[2]
            : e < 0
              ? DEEP
              : cols[2],
      );
    }
  }
}
/** Goncanın göbeği: iç içe sarılı üç kıvrım. */
function roseHeart(p: Pad, r: number, v: number) {
  p.fill((x, y) => {
    const q = Math.hypot(x, y);
    if (q > r + 1) return 0;
    if (q > r) return DEEP;
    const s = (q + ((Math.atan2(y, x) + Math.PI + v) / TAU) * 2.6) % 2.6;
    return s < 1 ? DEEP : x + y < 0 ? LIT : MAIN;
  });
}
/** İsabet: gonca açılır (çift sıra yaprak), yapraklar kopar; kurdele uçuş yönünde bir kez kıvrılır. */
export function rose(p: Pad, dir: number, v: number, f: number, rich: boolean) {
  const seed = 3800 + v * 13,
    z = rich ? 1.6 : 1.25,
    b = rich ? 1.3 : 1.25, // gonca: evrimde yaprak sayısı ve kurdele büyür, çiçek vurulan düşmanı kapatmaz
    c = Math.cos(dir),
    s = Math.sin(dir),
    side = v % 2 ? 1 : -1;
  if (f === 0) star(p, 12 * z, 7, dir, seed, 0, 0.8);
  // kurdele: çarpınca ileri savrulan S
  if (f > 0)
    satin(
      p,
      (u) => {
        const k = (-16 + 48 * u - 13 * Math.max(0, u - 0.6) * 5 * u) * z,
          w = (Math.sin(u * 5.6 - 0.6) * (5 + 7 * u) - 9 * Math.max(0, u - 0.7)) * side * z;
        return [c * k - s * w, s * k + c * w];
      },
      (rich ? 7.5 : 6.5) * [0, 1, 0.95, 0.7][f],
      1.1,
      0.4 + f * 0.5,
      {
        from: [0, 0, 0.2, 0.5][f],
        to: [0, 0.86, 1, 1][f],
        hot: f === 1,
        cols: rich ? [HOT, ACC3, ACC2] : undefined,
        n: 60,
      },
    );
  const n = rich ? 7 : 5,
    out = [0, 2, 5.5, 10][f] * b,
    L = [6, 12, 10.5, 7][f] * b;
  for (let i = 0; i < n; i++) {
    if (f === 3 && i % 3 === 1) continue;
    const a = dir + v + ((i + 0.3 * hsh(seed, i)) / n) * TAU + f * 0.22;
    petal(
      p,
      Math.cos(a) * out,
      Math.sin(a) * out,
      a,
      L,
      L * (rich ? 0.36 : 0.42),
      f === 1,
      rich && i % 2 > 0,
    );
  }
  if (f === 1 || f === 2) roseHeart(p, (f === 1 ? 5 : 3.6) * b, v);
}
/** Mermi izi: gülün sapına bağlı ince kurdele (baş çapada). */
export function roseTail(p: Pad, dir: number, k: number, rich: boolean) {
  const c = Math.cos(dir),
    s = Math.sin(dir),
    L = rich ? 27 : 21;
  satin(
    p,
    (u) => {
      const q = -L * (1 - u),
        w = Math.sin(u * 7 + k * 2.6) * 3 * (1 - u * 0.8);
      return [c * q - s * w, s * q + c * w];
    },
    rich ? 5 : 4,
    1.2,
    k * 1.6,
    { cols: rich ? [HOT, ACC3, ACC2] : undefined, n: 50 },
  );
}
/** Taraf değiştirenin üstünde açılan küçük kalp (yazı yok). */
export function heart(p: Pad, f: number) {
  const H = [
    ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
    ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'],
  ][f ? 1 : 0];
  for (const o of [1, 0])
    H.forEach((r, j) =>
      [...r].forEach((ch, i) => {
        if (ch !== 'x') return;
        const x = i - (r.length >> 1),
          y = j - (H.length >> 1);
        if (!o) p.set(x, y, f === 0 ? HOT : j === 1 && i === 1 ? HOT : f < 3 ? MAIN : DEEP);
        else for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) p.set(x + a, y + b, INK);
      }),
    );
}
/** Ulti: geniş saten kurdele tek tur döner; çevresinde gül yaprakları aynı yöne savrulur, süzülüp düşer. */
export function roseSpin(
  p: Pad,
  R: number,
  f: number,
  k: { tail: number; head: number; wear: number; grow: number },
) {
  const TW = 3.5;
  ribbon(
    p,
    {
      R: (R - 1) * k.grow,
      from: 2.5,
      dir: 1,
      tail: k.tail,
      head: k.head,
      coil: 0.2,
      w: (s, q) =>
        (4 + 20 * Math.abs(Math.cos(s * TW * Math.PI + 0.5))) *
        Math.min(1, 0.2 + q * 3, (1 - q) * 9 + 0.2) *
        (1 - k.wear * 0.75),
      edge: (s) => -10 * (1 - Math.abs(Math.cos(s * TW * Math.PI + 0.5))) * (1 - k.wear * 0.5),
    },
    (_, v, w, along) => {
      const s = along / (TAU * (R - 1) * k.grow),
        front = Math.cos(s * TW * Math.PI + 0.5) > 0,
        t = v / w;
      if (k.wear > 0.3 && hsh(3901, Math.floor(along / 14)) < (k.wear - 0.3) * 1.5) return 0;
      if (t > 0.9 || (v < 1 && !front)) return INK;
      if (f === 4 || f === 5) return front ? (t < 0.6 ? HOT : LIT) : t < 0.4 ? LIT : MAIN;
      // saten: tek parlak damar, koyulaşan etek
      return front
        ? t < 0.12
          ? LIT
          : t < 0.34
            ? HOT
            : t < 0.58
              ? LIT
              : t < 0.84
                ? MAIN
                : DEEP
        : t < 0.25
          ? MAIN
          : DEEP;
    },
  );
  if (!f) return;
  const n = 16;
  for (let i = 0; i < n; i++) {
    const lap = i / n,
      born = 0.06 + lap * 0.9;
    if (k.head < born || hsh(3904, i) < k.wear * 1.05 - 0.15) continue;
    const a = 2.5 + (lap + k.head * 0.16) * TAU,
      r = R * (0.44 + 0.38 * hsh(3902, i)) * k.grow,
      L = (17 + 8 * hsh(3903, i)) * (1 - k.wear * 0.45),
      spin = a + 1.9 + f * 0.3 * (i % 2 ? 1 : -1);
    petal(
      p,
      Math.cos(a) * r - Math.cos(spin) * L * 0.5,
      Math.sin(a) * r - Math.sin(spin) * L * 0.5 + 16 * k.wear * k.wear,
      spin,
      L,
      L * (0.24 + 0.16 * Math.abs(Math.cos(f * 0.7 + i))),
      f === 4,
      i % 3 === 0,
    );
  }
}

// ---------- Murat: çay buharı ve tepsi yayı
/** Buhar kıvrımı: `(x, y)`'den yükselen S, ucunda kanca; `cut` alttan kopma payı. */
export function steam(
  p: Pad,
  x: number,
  y: number,
  H: number,
  w: number,
  s: number,
  cut: number,
  ph: number,
  hot: boolean,
) {
  const n = Math.ceil(H * 1.7),
    at = (u: number): P2 =>
      u < 0.7
        ? [x + s * Math.sin(u * 6 + ph) * H * 0.15 * (0.35 + u), y - (u / 0.7) * H * 0.82]
        : (() => {
            // uç kendi üstüne döner
            const [bx, by] = at(0.6999),
              t = ((u - 0.7) / 0.3) * 4.4,
              r = H * 0.15 * (1 - ((u - 0.7) / 0.3) * 0.55);
            return [bx + s * (r - Math.cos(t) * r), by - Math.sin(t) * r];
          })();
  for (const o of [1, 0])
    for (let i = Math.floor(cut * n); i <= n; i++) {
      const u = i / n,
        [qx, qy] = at(u),
        k = Math.max(
          1,
          Math.round(w * Math.min(1, 0.45 + u * 2.4) * (1 - 0.55 * Math.max(0, (u - 0.55) / 0.45))),
        );
      for (let b = 0; b < k; b++)
        for (let a = 0; a < k; a++)
          if (o) p.set(qx + a + 1 - k / 2, qy + b + 1 - k / 2, k > 2 ? ACC3 : ACC2);
          else p.set(qx + a - k / 2, qy + b - k / 2, hot || a + b < k ? ACC1 : ACC2);
    }
}
/** İsabet: çay sıçrar, üstünden iki üç buhar kıvrımı yükselir. */
export function tea(p: Pad, dir: number, v: number, f: number, rich: boolean) {
  const seed = 4000 + v * 11,
    z = rich ? 1.6 : 1.3,
    s = v % 2 ? -1 : 1,
    H = [0, 12, 19, 23][f] * z,
    lift = [0, 0, 3, 9][f],
    w = [0, 4, 3.4, 2.2][f] * z,
    cut = [0, 0, 0.1, 0.36][f];
  // tepsi yayı: ince çelik hilal, darbe yönünde
  if (f < 3) {
    const r = 13 * z;
    p.fill((x, y) => {
      const q = Math.hypot(x, y),
        a = Math.atan2(y, x) - dir,
        d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
        h = (f === 2 ? 2.2 : 5) * (1 - (d / 1.35) ** 2);
      if (d > 1.35 || q > r || q < r - h) return 0;
      return q > r - 1.2 ? (f < 2 ? HOT : ACC2) : f < 2 ? LIT : ACC3;
    });
  }
  star(p, [10, 12, 9, 0][f] * z, 8, dir, seed, [0, 0.12, 0.6, 1][f], [0.8, 0.45, 0.1, 0][f], 0.6);
  if (!f) return;
  steam(p, (-11 - f * 1.5) * z, 2 - lift, H * 0.74, w * 0.8, s, cut, 0.6 + f * 0.4, f === 1);
  steam(p, 1, -4 - lift, H, w, s, cut, f * 0.4, f === 1);
  if (rich || f > 1)
    steam(p, (11 + f * 1.5) * z, 3 - lift, H * 0.68, w * 0.7, s, cut * 1.3, 1.4 + f * 0.4, f === 1);
}
/** Bardağın arkasındaki tepsi yayı (yörünge yatık: y × 0,8): bardak çapada, yay `sweep` rad geriye; `k` titreme. */
export function trayArc(p: Pad, a: number, R: number, k: number, rich: boolean) {
  const cx = -Math.cos(a) * R,
    cy = -Math.sin(a) * R * 0.8,
    S = rich ? 1.25 : 1.05;
  p.fill((x, y) => {
    const dx = x - cx,
      dy = (y - cy) / 0.8,
      q = Math.hypot(dx, dy),
      d = (((a - Math.atan2(dy, dx)) % TAU) + TAU) % TAU;
    if (d > S || d < 0.12) return 0;
    const t = 1 - (d - 0.12) / (S - 0.12),
      h = (rich ? 9 : 7) * t ** 0.8,
      v = R + 2.5 - q - 0.7 * Math.sin(d * 7 + k * 3);
    if (v < 0 || v > h) return 0;
    // kuyruk lif lif buhara karışır
    if (t < 0.55 && hsh(4100 + k, Math.floor(v), Math.floor((d * R) / 4)) < 0.62 - t) return 0;
    return v < 1 ? (t > 0.4 ? HOT : ACC2) : v < h * 0.5 ? (t > 0.5 ? LIT : ACC2) : v < h * 0.8 ? MAIN : DEEP;
  });
}
/** Düz uçan tepsinin ardı: üstte lif lif açılan buhar, altta bardaklardan savrulan çay şeridi ve damlalar. */
export function trayWake(p: Pad, dir: number, k: number, rich: boolean) {
  const c = Math.cos(dir),
    s = Math.sin(dir),
    L = rich ? 56 : 46,
    W = rich ? 17 : 14,
    up = c < 0 ? -1 : 1; // buhar hep yukarıda kalan yanda
  p.fill((x, y) => {
    const u = -(x * c + y * s) / L,
      v = (-x * s + y * c) * up;
    if (u < 0.1 || u > 1) return 0;
    // çay: dalgalı ince şerit
    const m = 5.5 + 2 * Math.sin(u * 9 + k * 2.6) * u,
      h = (rich ? 5 : 4) * (1 - u) ** 0.7,
      t = v - m + h / 2;
    if (u < 0.78 && t >= 0 && t <= h) return t < 1.2 ? HOT : t < h * 0.45 ? LIT : t < h * 0.8 ? MAIN : DEEP;
    const q = bristle(
      1 - u,
      W * 0.45 + 2.5 * Math.sin(u * 7 + k * 2.2) - v - 6,
      W * (0.45 + 0.55 * u),
      u * L,
      {
        seed: 4300 + k * 13,
        tail: 0.6,
        dry: 0.75,
        core: 0.4,
        wear: 0.1 + k * 0.1,
        heat: 0,
      },
    );
    return !q || q === INK ? 0 : q <= LIT ? ACC1 : q === MAIN ? ACC2 : ACC3;
  });
  // kopan damlalar
  for (let i = 0; i < 3; i++) {
    const u = 0.72 + i * 0.12 + (k & 1) * 0.05,
      v = (6 + 3 * hsh(4310 + k, i)) * up;
    p.set(-c * u * L - s * v, -s * u * L + c * v, i ? MAIN : LIT);
    p.set(-c * u * L - s * v + 1, -s * u * L + c * v, DEEP);
  }
}
/** Ulti: dönen tepsinin tırtıklı kenarı, üstünden dışarı kıvrılan buhar dilleri; sonunda buhar yükselip dağılır. */
export function teaSpin(
  p: Pad,
  R: number,
  f: number,
  k: { tail: number; head: number; wear: number; grow: number },
) {
  const from = -0.9,
    turn = k.head * TAU * 0.5,
    n = 7;
  // buhar dilleri: tepsi kenarından çıkar, dönüşün gerisine savrulup açılır, ucu tel tel dağılır
  const r0 = R * 0.6 * k.grow,
    T = Array.from({ length: n }, (_, i) => ({
      a: from + (i / n) * TAU + turn,
      len: (1.15 + 0.5 * hsh(4201, i)) * Math.min(1, 0.3 + k.head * 0.6),
      r1: R * [1, 0.86, 0.95, 0.82, 0.98, 0.88, 0.93][i] * k.grow - 2,
      W: 13 + 8 * hsh(4202, i),
      i,
      b: {
        seed: 4220 + i,
        tail: 0.75,
        dry: 0.85,
        core: 0.35,
        wear: k.wear * 0.95,
        heat: f === 4 ? 0.5 : 0.12,
      },
    })).filter((t) => t.i / n <= k.head);
  p.fill((x, y) => {
    const r = Math.hypot(x, y);
    if (r < r0 - 12 || r > R) return 0;
    const th = Math.atan2(y, x);
    for (const t of T) {
      const u = ((((t.a - th) % TAU) + TAU) % TAU) / t.len;
      if (u > 1) continue;
      const w = t.W * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.75))),
        c = r0 + (t.r1 - r0) * u ** 0.75 + R * 0.035 * Math.sin(u * 8 + f * 0.7 + t.i) * (1 - u * 0.5),
        q = bristle(1 - u, c - r, w, u * t.len * R, t.b);
      if (q && q !== INK) return u < 0.1 ? LIT : q <= LIT ? ACC1 : q === MAIN ? ACC2 : ACC3;
    }
    return 0;
  });
  // tepsi: tırtıklı çelik kenar, içinde çay kızılı tel
  ribbon(
    p,
    {
      R: R * 0.62 * k.grow,
      from: from + turn * 0.6,
      dir: 1,
      tail: k.tail,
      head: Math.min(k.head, k.tail + 0.98),
      coil: 0,
      w: (_, q) => 15 * body(q) * (1 - k.wear * 0.7),
      edge: (s) => -2.6 * Math.abs(Math.sin(s * 30 * Math.PI)),
    },
    (q, v, w, along) => {
      if (k.wear > 0.2 && hsh(4210, Math.floor(along / 9)) < k.wear * (1.25 - q)) return 0;
      if (v < 1.2) return INK;
      if (v < w * 0.34) return f === 4 || f === 5 ? HOT : Math.floor(along / 7) % 5 < 2 ? HOT : ACC2;
      if (v < w * 0.46) return ACC3;
      return v < w * 0.62 ? LIT : v < w * 0.84 ? MAIN : DEEP;
    },
  );
  clean(p, 5);
}

// ---------- uçan parçalar ve zemin izleri
export type DeskStuff = 'paper' | 'code' | 'shade' | 'petal' | 'tea';
/** Uçan parça; `u` ömür payı, `(x, y)` yeri. */
export function deskPiece(p: Pad, m: DeskStuff, b: Bit, t: number, g: number, i: number) {
  const u = t / b.life;
  if (u >= 1) return;
  if (m === 'code') {
    // geri sarma: yolun yarısında durur, aynı yoldan döner
    const w = u < 0.5 ? t : b.life - t,
      [x, y] = bitAt(b, w, 0),
      n = 3 + Math.floor(b.k * 3) * 2;
    if (u < 0.92)
      token(p, x - n / 2, y - 2, u > 0.7 ? 4 : n + 1, 4, u < 0.2 ? HOT : tone(hsh(4301, i, 3), false));
    return;
  }
  const [x, y] = bitAt(b, t, g);
  if (m === 'paper') {
    // yırtık faks şeridi: dönerek kıvrılır, üstünde iki satır baskı
    const a = b.k * 6 + u * 4 * (i % 2 ? 1 : -1),
      L = (9 + 5 * b.k) * (1 - u * 0.35),
      W = Math.max(2.4, 6 * Math.abs(Math.cos(u * 6 + b.k * 5))),
      c = Math.cos(a),
      s = Math.sin(a),
      sw = Math.sin(u * 8 + b.k * 6) * 3;
    p.fill(
      (px, py) => {
        const q = (px - x - sw) * c + (py - y) * s,
          v = -(px - x - sw) * s + (py - y) * c + 1.4 * Math.sin(q * 0.5);
        if (Math.abs(q) > L / 2 + 1 || Math.abs(v) > W / 2 + 1) return 0;
        if (Math.abs(q) > L / 2 || Math.abs(v) > W / 2) return INK;
        return Math.floor(q + 20) % 3 === 0 && Math.abs(v) < W / 2 - 1 ? DEEP : v < 0 ? HOT : LIT;
      },
      x - 12,
      y - 12,
      x + 12,
      y + 12,
    );
  } else if (m === 'shade') {
    const [x2, y2] = bitAt(b, Math.max(0, t - 0.03), g),
      D = Math.hypot(x - x2, y - y2) || 1,
      l = (5 + b.k * 6) * (1 - u * 0.7),
      c = ((x - x2) / D) * l,
      s = ((y - y2) / D) * l;
    p.line(x - c, y - s + 1, x + c, y + s + 1, INK);
    if (b.k > 0.4) p.line(x - c * 0.6, y - s * 0.6 + 2, x + c * 0.4, y + s * 0.4 + 2, INK);
    if (u < 0.75) p.line(x - c * 0.8, y - s * 0.8, x + c, y + s, u < 0.4 ? HOT : MAIN);
  } else if (m === 'petal') {
    const L = (8 + 3 * b.k) * (1 - u * 0.3),
      sw = Math.sin(u * 7 + b.k * 6);
    petal(
      p,
      x + sw * 4,
      y,
      b.k * 6 + sw * 1.1 + u * 2,
      L,
      L * (0.2 + 0.28 * Math.abs(Math.cos(u * 5 + b.k * 4))),
      u < 0.15,
      i % 3 === 0,
    );
  } else if (i === 0 && u < 0.8) {
    // küp şeker
    const q = Math.floor(u * 8) % 2;
    rect(p, x - 3, y - 3, 7, 7, INK);
    rect(p, x - 2, y - 2, 5, 5, ACC1);
    rect(p, x - 2 + q, y, 5 - q, 3, ACC2);
  } else {
    const r = u < 0.5 ? (b.k < 0.5 ? 2 : 1) : u < 0.8 ? 1 : 0;
    for (let j = -r - 1; j <= r + 1; j++)
      for (let k = -r - 1; k <= r + 1; k++) {
        const q = Math.hypot(j, k);
        if (q <= r + 0.3) p.set(x + k, y + j, k + j < 0 ? (u < 0.5 ? LIT : MAIN) : MAIN);
        else if (q <= r + 1 && k + j > 0) p.set(x + k, y + j, INK);
      }
  }
}
export type DeskGround = 'scrap' | 'blocks' | 'slit' | 'petals' | 'saucer';
/** Zeminde yatık iz, `eat` silinir. */
export function deskGround(p: Pad, g: DeskGround, seed: number, eat: number) {
  if (g === 'saucer') return cupRing(p, 10 + seed, 4400 + seed * 9, eat);
  if (g === 'scrap') {
    const k = seed % 2 ? 1 : -1;
    p.fill((x, y) => {
      const c = 2.4 * Math.sin((x + seed * 9) / 7),
        v = y - c - k * x * 0.18;
      if (Math.abs(x) > 15 || Math.abs(v) > 3.6) return 0;
      if (hsh(4410 + seed, (x + 40) >> 2) < eat * 1.05) return 0;
      if (Math.abs(v) > 2.6 || Math.abs(x) > 14) return INK;
      return (x + 40) % 3 === 0 && Math.abs(v) < 2 ? DEEP : v < 0 ? LIT : MAIN;
    });
  } else if (g === 'blocks') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        if (hsh(4420 + seed, j, i) < 0.2 + eat * 0.95) continue;
        const w = 4 + Math.floor(hsh(4421 + seed, j, i) * 4);
        rect(p, -16 + i * 8 + j * 3, -4 + j * 4, w, 3, INK);
        rect(p, -16 + i * 8 + j * 3, -4 + j * 4, w - 1, 2, hsh(4422 + seed, j, i) < 0.3 ? ACC2 : DEEP);
      }
  } else if (g === 'slit') {
    for (const [a, L, o] of [
      [0.16, 17, 0],
      [-0.3, 11, 4],
    ]) {
      const s = seed % 2 ? -1 : 1;
      p.fill((x, y) => {
        const u = x / L,
          v = y - o - x * a * s,
          h = 1.9 * (1 - u * u);
        if (Math.abs(u) > 1 - eat * 0.7 || hsh(4430 + seed, (x + 40) >> 2) < eat * 0.8) return 0;
        return v < -h * 0.5 || v > h + 0.8 ? 0 : v > h ? MAIN : INK;
      });
    }
  } else
    for (let i = 0; i < 5; i++) {
      if (hsh(4440 + seed, i) < eat * 0.95) continue;
      const a = hsh(4441 + seed, i) * TAU,
        x = Math.cos(a) * (6 + 10 * hsh(4442 + seed, i)),
        y = Math.sin(a) * 6;
      p.fill(
        (px, py) => {
          const u = (px - x) / 4.2,
            v = (py - y) / 2.1;
          return u * u + v * v > 1
            ? 0
            : v > 0.3
              ? INK
              : u + v < -0.3
                ? eat < 0.5
                  ? LIT
                  : MAIN
                : eat < 0.7
                  ? MAIN
                  : DEEP;
        },
        x - 5,
        y - 3,
        x + 5,
        y + 3,
      );
    }
}
