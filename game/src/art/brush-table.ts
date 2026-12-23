import { arc, bit, blot, dash, hsh, star, wave, wire, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Bit, Cell, Material, Ramp } from './brush-fx';

/**
 * Fırça efektlerinin kaydı: silah başına tek satır (`BRUSH`) ve o satırdan kare üreten şekiller. Yeni silah = tabloya
 * satır; yeni malzeme = `brush-fx.ts` `bit`'e biçim; yeni ana şerit = burada bir `*Jobs`.
 *
 * Kare adları: `blade` hilal + yıldız (yön, varyant, kare; yarıçapa bağlı) · `dash` avuç çıkışı (boy, yön, kavis,
 * kare) · `bits` parçacık (yön, tohum, kare) · `blot` leke · `mini` çarpma yıldızı · `ring` halka (varyant, kare; yarıçapa bağlı) · `mark`.
 */
export interface BrushSpec {
  ramp: Ramp;
  /** ana şerit: `palm` hedefe avuç darbesi (hat + hilal), `hush` kahramandan açılan ses halkası */
  shape: 'palm' | 'hush';
  /** şerit sönerken dönüştüğü malzeme */
  particle: Material;
  /** zemin izi: `blot` leke, `echo` halkanın soluk izi (şeklin son kareleri zemine iner) */
  ground: 'blot' | 'echo';
  /** art arda vuruşta sırayla dönen ayrı çizim sayısı */
  variants: number;
}

/** sumi mürekkebi: krem çekirdek, altın gövde, koyu mürekkep */
const SUMI: Ramp = ['#fff8e6', '#ffe39a', '#e0a63a', '#6b4a2a', '#1d1a22'];
/** ses: beyaza yakın lila, mor-pembe gövde, gece moru */
const HUSH: Ramp = ['#fbf5ff', '#f2a7ff', '#b48cff', '#5c35aa', '#2a1a4e'];

export const BRUSH: Partial<Record<string, BrushSpec>> = {
  avuc: { ramp: SUMI, shape: 'palm', particle: 'ink', ground: 'blot', variants: 3 },
  tekders: { ramp: SUMI, shape: 'palm', particle: 'ink', ground: 'blot', variants: 3 },
  sessiz: { ramp: HUSH, shape: 'hush', particle: 'sound', ground: 'echo', variants: 3 },
  dnd: { ramp: HUSH, shape: 'hush', particle: 'sound', ground: 'echo', variants: 3 },
};

// ---------- zaman: karelerin bittiği an (sn, simülasyon saati)
/** avuç: hazırlık → PATLAMA → renk → gövde incelir → çekirdek → teller */
export const PALM_T = [0.033, 0.083, 0.133, 0.183, 0.24, 0.3] as const;
/** halka: hazırlık → PATLAMA → renk → dikenler iner → sakin çizgi → zeminde iz (son üç kare) */
export const HUSH_T = [0.035, 0.085, 0.135, 0.19, 0.25, 0.32, 0.42, 0.54] as const;
/** halkanın zemine indiği kare */
export const HUSH_LOW = 5;
/** parçacık kareleri patlamayla başlar, `BITS_DT` arayla */
export const BITS_T0 = PALM_T[0],
  BITS_DT = 0.05,
  BITS_N = 9;
/** leke: iner, kurur */
export const BLOT_T = [0.2, 0.36, 0.5, 0.62] as const;
export const MARK_T = [0.09, 0.16, 0.23, 0.5] as const;

/** `t` anındaki kare; bittiyse −1. */
export const frameAt = (T: readonly number[], t: number): number => {
  for (let i = 0; i < T.length; i++) if (t < T[i]) return i;
  return -1;
};

/** Yön adımı: 15° (yalnız sağ yarı üretilir, sol yarı aynalanır; dönen doku yok, piksel ızgarası bozulmaz). */
export const DIRS = 13;
const STEP = Math.PI / 12;
/** Açı → sağ yarıdaki yön indisi (0 yukarı … 12 aşağı) ve aynalama. */
export function dirOf(a: number): { i: number; flip: boolean } {
  const flip = Math.cos(a) < 0,
    b = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)));
  return { i: Math.max(0, Math.min(DIRS - 1, Math.round(b / STEP) + 6)), flip };
}
export const dirAng = (i: number) => (i - 6) * STEP;
/** Çıkış darbesinin boyları (px); hedef yakınsa hiç çizilmez. */
export const DASH_L = [34, 74] as const;
export const dashLen = (d: number): number => (d < 26 ? -1 : d < 66 ? 0 : 1);

export type Job = readonly [name: string, make: () => Cell];

/** Hilal + yıldız: hedefin çevresinde, dış kenarı `R` (sıçrama yarıçapı). */
export function bladeCell(R: number, dir: number, v: number, f: number): Cell {
  const p = new Pad(Math.ceil(R) + 2),
    a = dirAng(dir),
    seed = 11 + v * 31 + dir,
    w = Math.min(18, 3.5 + R * 0.46),
    b = { seed, tail: 0.55, dry: 0.6, core: 0.27 };
  if (f === 0) {
    star(p, R * 0.5, 7, a, seed, 0, 0.9);
    return p.cell();
  }
  const wear = [0, 0, 0.04, 0.3, 0.56, 0.8][f],
    heat = [0, 0.5, 0.06, -0.06, -0.12, -0.2][f],
    r = f === 1 ? R * 0.94 : R - 2;
  if (v === 2) {
    // yukarıdan: üst üste iki hilal, içteki önce söner
    arc(
      p,
      {
        ...b,
        tail: 0.25,
        R: r * 0.6,
        w: w * 0.62,
        from: a - 1.15,
        sweep: 2.3,
        wear: Math.min(1, wear * 1.5),
        heat: heat - 0.1,
      },
      true,
    );
    arc(
      p,
      { ...b, tail: 0.3, seed: seed + 5, R: r, w: w * 0.95, from: a - 1.45, sweep: 2.9, wear, heat },
      true,
    );
  } else {
    const s = v ? -1 : 1;
    arc(p, { ...b, R: r, w, from: a - s * 2.35, sweep: s * 3.75, wear, heat });
  }
  if (f >= 2) wire(p, R, a - 1.75, 3.5, f < 4 ? LIT : MAIN, [0, 0, 0.95, 0.72, 0.42, 0.18][f], seed + 2);
  if (f <= 3)
    star(
      p,
      R * (f === 1 ? 1 : f === 2 ? 0.92 : 0.8),
      11,
      a,
      seed,
      f === 1 ? 0 : f === 2 ? 0.5 : 0.8,
      f === 1 ? 0.75 : 0.4,
    );
  return p.cell();
}
/** Avuçtan hedefe fırça darbesi (baş çapada). */
export function dashCell(li: number, dir: number, bow: number, f: number): Cell {
  const L = DASH_L[li],
    p = new Pad(L + 8);
  dash(p, {
    L,
    w: li ? 18 : 13,
    dir: dirAng(dir),
    bow: (bow ? -1 : 1) * L * 0.07,
    seed: 101 + dir * 3 + bow * 17 + li,
    tail: 0.8,
    dry: 0.8,
    core: 0.4,
    a: [0, 0, 0.12, 0.34, 0.5][f],
    b: [0.62, 1, 1, 1, 1][f],
    wear: [0, 0, 0.08, 0.38, 0.7][f],
    heat: [0.2, 0.5, 0, -0.08, -0.15][f],
  });
  return p.cell();
}
export const DASH_N = 5;

/** Vuruş parçacıkları: yöne savrulan damla ve kopuk fırça telleri. */
export function bitsCell(m: Material, dir: number, seed: number, f: number): Cell {
  const p = new Pad(66),
    a0 = dirAng(dir * 3),
    t = f * BITS_DT + 0.012;
  for (let i = 0; i < 11; i++) {
    const s = 400 + seed * 50 + dir,
      a = a0 + (hsh(s, i) - 0.5) * 1.9,
      v = 110 + 230 * hsh(s + 1, i),
      b: Bit = {
        x: Math.cos(a) * 5,
        y: Math.sin(a) * 5,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 25,
        life: 0.24 + 0.24 * hsh(s + 2, i),
        k: hsh(s + 3, i),
      };
    bit(p, m, b, t, 170);
  }
  return p.cell();
}
/** Çarpma yıldızı (uçan düşman birine değince): küçük, üç kare. */
export const MINI_T = [0.05, 0.1, 0.16] as const;
export function miniCell(v: number, f: number): Cell {
  const p = new Pad(12);
  star(p, 11, 9, v * 0.9, 300 + v * 13, [0, 0.45, 0.75][f], [0.8, 0.4, 0.2][f]);
  return p.cell();
}
export const blotCell = (seed: number, f: number): Cell => {
  const p = new Pad(26);
  blot(p, 19 + seed * 2, 8, 700 + seed * 9, [0, 0.35, 0.62, 0.86][f]);
  return p.cell();
};

/**
 * Halka: dış kenarı tam `R`, iç halka önce söner. Malzeme `sound`: kenarda dikenli ses dalgası sakin çizgiye iner,
 * kırılan çubuklar düşer; `ink`: tek fırçada çekilmiş mürekkep halkası, kenarda düz tel.
 */
export function ringCell(R: number, v: number, f: number, m: Material = 'sound'): Cell {
  const p = new Pad(Math.ceil(R) + 1),
    s = v % 2 ? -1 : 1,
    seed = 900 + v * 41,
    a0 = 0.6 + v * 2.1,
    W = Math.min(24, 7 + R * 0.15),
    wear = [0, 0, 0.1, 0.32, 0.56, 0.8, 1, 1][f],
    heat = [0.1, 0.5, 0, -0.05, -0.1, -0.2, 0, 0][f],
    b = { seed, tail: 0.55, dry: 0.75, core: 0.24 },
    k1 = [0.58, 0.88, 0.89, 0.91, 0.93, 0.95, 1, 1][f],
    k2 = [0, 0.58, 0.64, 0.69, 0.73, 0, 0, 0][f];
  // iç halka: dıştakinin tersine döner, önce o susar
  if (k2)
    arc(p, {
      ...b,
      seed: seed + 3,
      R: R * k2,
      w: W * 0.62,
      from: a0 + 2.6,
      sweep: -s * 4.3,
      wear: Math.min(1, wear * 1.6),
      heat: heat - 0.08,
    });
  if (wear < 1) arc(p, { ...b, R: R * k1, w: W, from: a0, sweep: s * 5.5, wear, heat });
  const amp = [0, 0.3, 0.26, 0.14, 0.055, 0, 0, 0][f] * R;
  if (m === 'ink') {
    if (f >= 2)
      wire(
        p,
        R - 0.5,
        0,
        Math.PI * 2,
        f < 4 ? LIT : f < 6 ? MAIN : DEEP,
        [1, 1, 0.95, 0.75, 0.5, 0.35, 0.2, 0.1][f],
        seed + f,
      );
  } else if (f === 0) wave(p, R * 0.66, R * 0.16, LIT, HOT, seed);
  else if (f <= 4) wave(p, R, Math.min(24, amp), f < 3 ? HOT : LIT, f < 3 ? LIT : MAIN, seed);
  else
    wire(p, R - 0.5, 0, Math.PI * 2, f === 5 ? LIT : f === 6 ? MAIN : DEEP, [1, 0.62, 0.3][f - 5], seed + f);
  // kırılıp düşen ses çubukları
  if (f >= 3 && m === 'sound') {
    const n = Math.round(R * 0.3),
      t = HUSH_T[f - 1] - HUSH_T[1] + 0.02;
    for (let i = 0; i < n; i++) {
      const a = ((i + hsh(seed + 50, i)) / n) * Math.PI * 2,
        r = R * (0.74 + 0.16 * hsh(seed + 51, i)),
        x = Math.cos(a) * r,
        y = Math.sin(a) * r,
        q: Bit = {
          x,
          y,
          vx: Math.cos(a) * 26,
          vy: Math.sin(a) * 18 - 34,
          life: 0.32 + 0.26 * hsh(seed + 52, i),
          k: hsh(seed + 53, i),
        };
      if (Math.hypot(x, y) < R - 6) bit(p, 'sound', q, t, 210);
    }
  }
  // sınır tam R: düşen çubuk ya da yuvarlama dışarı taşmasın
  p.clip(R + 0.5);
  return p.cell();
}
/** Yakalanan düşmanın üstünde: üç ses çubuğu düz çizgiye iner (yazı yok). */
export function markCell(f: number): Cell {
  const p = new Pad(9),
    H = [
      [2, 4, 3],
      [1, 2, 1],
    ][f];
  const put = (c: (x: number, y: number) => void) => {
    if (H) H.forEach((h, i) => [0, 1].forEach((k) => range(h * 2).forEach((y) => c(i * 3 - 4 + k, y - h))));
    else range(9 - (f - 2) * 4).forEach((x) => c(x - 4 + (f - 2) * 2, -1));
  };
  put((x, y) => [-1, 0, 1].forEach((a) => [-1, 0, 1].forEach((b) => p.set(x + a, y + b, INK))));
  put((x, y) => p.set(x, y, f === 0 ? HOT : f < 3 ? LIT : MAIN));
  return p.cell();
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Yarıçapa bağlı kare takımı: `blade` hilal, `ring` halka. */
export type Radial = 'blade' | 'ring';
export const radialOf = (s: BrushSpec): Radial => (s.shape === 'hush' ? 'ring' : 'blade');
export function radialJobs(s: BrushSpec, kind: Radial, R: number): Job[] {
  if (kind === 'ring')
    return range(ringVariants(R)).flatMap((v) =>
      HUSH_T.map((_, f): Job => [`ring_${v}_${f}`, () => ringCell(R, v, f, s.particle)]),
    );
  return range(DIRS).flatMap((d) =>
    range(s.variants).flatMap((v) =>
      PALM_T.map((_, f): Job => [`blade_${d}_${v}_${f}`, () => bladeCell(R, d, v, f)]),
    ),
  );
}
/** Büyük halkada (evrim, alan kartları) çizim sayısı azalır: doku büyümesin; aynalama yine iki katına çıkarır. */
export const ringVariants = (R: number) => (R > 84 ? 1 : 2);

/** Yarıçaptan bağımsız kareler (run başında bir kez). */
export function fixedJobs(s: BrushSpec): Job[] {
  if (s.shape === 'hush') return MARK_T.map((_, f): Job => [`mark_${f}`, () => markCell(f)]);
  return [
    ...range(DASH_L.length).flatMap((l) =>
      range(DIRS).flatMap((d) =>
        range(2).flatMap((b) =>
          range(DASH_N).map((f): Job => [`dash_${l}_${d}_${b}_${f}`, () => dashCell(l, d, b, f)]),
        ),
      ),
    ),
    ...range(5).flatMap((d) =>
      range(2).flatMap((k) =>
        range(BITS_N).map((f): Job => [`bits_${d}_${k}_${f}`, () => bitsCell(s.particle, d, k, f)]),
      ),
    ),
    ...range(2).flatMap((v) => MINI_T.map((_, f): Job => [`mini_${v}_${f}`, () => miniCell(v, f)])),
    ...range(3).flatMap((k) => BLOT_T.map((_, f): Job => [`blot_${k}_${f}`, () => blotCell(k, f)])),
  ];
}
