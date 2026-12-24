import { bristle, hsh, star, wave, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Cell } from './brush-fx';
import { body, clean, drawCard, piece, ribbon } from './brush-forms';
import { faxSpin, rewindSpin, roseSpin, shadeBlast, shadeSpin, teaSpin } from './brush-desk';
import { fat, galeCell } from './brush-line';
import type { Runs } from './brush-line';
import { DIRS, dirAng, tailCell } from './brush-table';
import type { Job } from './brush-table';

/**
 * Ulti efektleri (Cenk'in koordinatörü 2026-12-24: "ekranı dolduran büyük tam dönüş, bir kez"): karakterin silahıyla
 * aynı malzeme, büyük hâli. Hızlı tam dönüş (~0,35 sn), sonra kuyruktan başa dağılma, toplam ~1,1 sn.
 *
 * Etki gerçek alanı ve anı gösterir: bütün sahneyi tutan ultide (Pınar, Timur, Hale) dönüşten dışarı ince bir halka
 * görüşün kenarına yürür (`wide`); Hüseyin'de şimşek yalnız vurulanlara gider; Erhan'da kancalı şeritler rüzgârın ön
 * çizgisinde koşar; Serkan'da kartlar çekim yarıçapından noktaya döner, patlama tam `blastR`. Saf dosya.
 */
export type UltiForm =
  'swirl' | 'enso' | 'hush' | 'bolt' | 'gale' | 'cards' | 'fax' | 'rewind' | 'shade' | 'rose' | 'tea';
export interface UltiBrush {
  /** malzeme ve rampa: `BRUSH`'taki silah */
  of: string;
  form: UltiForm;
  /** etkisi bütün görüşte: halka kenara kadar yürür */
  wide?: boolean;
  /** dönüşün merkezi ayaktan bu kadar yukarıda (px); alanı olan ultide alanın merkezi */
  up?: number;
}
export const ULTI_BRUSH: Partial<Record<string, UltiBrush>> = {
  pinar: { of: 'latte', form: 'swirl', wide: true },
  timur: { of: 'avuc', form: 'enso', wide: true },
  hale: { of: 'sessiz', form: 'hush', wide: true },
  huseyin: { of: 'grup', form: 'bolt' },
  erhan: { of: 'lodos', form: 'gale' },
  serkan: { of: 'altinkv', form: 'cards' },
  mahmut: { of: 'faks', form: 'fax', up: 8 },
  ibo: { of: 'legacy', form: 'rewind', up: 8 },
  mehmet: { of: 'kopya', form: 'shade', wide: true },
  nuri: { of: 'gul', form: 'rose', up: 8 },
  murat: { of: 'tepsitur', form: 'tea', wide: true },
};
/** kahramanın çevresindeki dönüşün yarıçapı (px): telefonda görüş eni ~390 px, çember onun dörtte üçü */
export const SPIN_R = 140,
  /** büyük kare bu kadar yatay şeritte üretilir (kare başına bütçe) */
  BANDS = 6,
  /** Hüseyin ve Erhan: dönüş küçük, asıl etki şimşek / cephe */
  CAST_R = 46;
/** Kare biten an (sn): altı kare dönüş, altı kare dağılma. */
export const SPIN_T = [0.05, 0.1, 0.16, 0.22, 0.28, 0.36, 0.46, 0.58, 0.7, 0.83, 0.96, 1.1] as const;
/** baş ve kuyruk (tur), aşınma, büyüme: kare kare */
const HEAD = [0.2, 0.46, 0.72, 0.94, 1.08, 1.16, 1.2, 1.22, 1.23, 1.24, 1.24, 1.24],
  TAIL = [0, 0, 0.02, 0.05, 0.1, 0.18, 0.32, 0.5, 0.68, 0.83, 0.96, 1.06],
  WEAR = [0, 0, 0, 0, 0, 0.05, 0.16, 0.3, 0.44, 0.58, 0.72, 0.84],
  GROW = [0.66, 0.8, 0.9, 0.96, 1, 1, 1, 1, 1, 1, 1, 1];
const pose = (f: number) => ({ tail: TAIL[f], head: HEAD[f], wear: WEAR[f], grow: GROW[f] });
/** Serkan'ın patlaması, Mehmet'in kopyalarının dağılışı */
export const BLAST_T = [0.04, 0.09, 0.15, 0.22, 0.31, 0.42, 0.55] as const;
const TAU = Math.PI * 2;

/** Pınar: bardakta karışan soğuk latte; damlalar ve buz havada asılı kalır (zaman yavaşladı). */
function latteSwirl(p: Pad, R: number, f: number) {
  const wear = WEAR[f],
    // sıvı kopmaz, incelir: şerit boğumlanıp yuvarlak damlalara ayrılır
    neck = (s: number, q: number) =>
      Math.max(
        0,
        Math.min(1, 1 - wear * (1.2 - 0.4 * q) + wear * 0.8 * Math.sin(s * 58 + 3 * Math.sin(s * 13))),
      ),
    // baş yuvarlak: sıvı köşe yapmaz
    wide = (s: number, q: number) =>
      Math.min(1, 0.12 + q * 1.5) *
      Math.sqrt(Math.min(1, (1 - q) * 9)) *
      (1 - wear * 0.45) *
      (36 + 8 * Math.sin(s * 17 + 1 - f * 0.25) + 5 * Math.sin(s * 41 + f * 0.4)),
    thin = (s: number, q: number) => body(q) * (11 + 3.2 * Math.sin(s * 29));
  ribbon(
    p,
    {
      R: (R - 7) * GROW[f],
      from: -1.9,
      dir: 1,
      tail: TAIL[f],
      head: HEAD[f],
      coil: 0.26,
      w: (s, q) => wide(s, q) * neck(s, q),
      edge: (s, q) =>
        3.2 * Math.sin(s * 37 + f * 0.35) +
        3.4 * Math.sin(s * 15) -
        (wide(s, q) * (1 - neck(s, q))) / 2 -
        9 * (1 - Math.sqrt(Math.min(1, (1 - q) * 9))),
    },
    (_, v, w, along) => {
      const st = hsh(77, Math.floor(along / 11), Math.floor(v / 3)) - 0.5,
        t = v / w + st * 0.16;
      if (f === 5 || f === 4) return t < 0.3 ? HOT : t < 0.5 ? LIT : t < 0.76 ? MAIN : t < 0.92 ? DEEP : INK;
      return t < 0.13 ? HOT : t < 0.32 ? LIT : t < 0.62 ? MAIN : t < 0.88 ? DEEP : INK;
    },
  );
  // bardağın içinde ikinci, ince süt damarı
  ribbon(
    p,
    {
      R: R * 0.56 * GROW[f],
      from: 1.2,
      dir: 1,
      tail: TAIL[f],
      head: Math.min(HEAD[f], TAIL[f] + 0.95) * 0.94,
      coil: 0.4,
      w: (s, q) => thin(s, q) * neck(s * 0.6, q),
      edge: (s, q) => 2 * Math.sin(s * 25 + f * 0.4) - (thin(s, q) * (1 - neck(s * 0.6, q))) / 2,
    },
    (_, v, w) => (v < w * 0.4 ? HOT : v < w * 0.72 ? LIT : MAIN),
  );
  clean(p, 14);
  // buz ve süt damlaları: hızlı çıkar, havada asılı kalır, en son düşer
  if (f < 2) return;
  const age = SPIN_T[f - 1] - SPIN_T[1];
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.6 * hsh(90, i)) / 24) * TAU,
      r = R * (0.5 + 0.44 * hsh(91, i)) * (1 - Math.exp(-age * 9)),
      late = Math.max(0, age - 0.62),
      life = 0.72 + 0.3 * hsh(92, i);
    if (age > life) continue;
    piece(
      p,
      'latte',
      { x: Math.cos(a) * r, y: Math.sin(a) * r + 150 * late * late, vx: 0, vy: 0, life, k: hsh(93, i) },
      age * 0.62,
      0,
      i % 5 < 2 ? 0 : 5,
    );
  }
}
/** Timur: tek hamlede çekilen mürekkep çemberi; ucu açık, kuyruğu kurur. */
function enso(p: Pad, R: number, f: number) {
  const b = {
    seed: 1601,
    tail: 0.42,
    dry: 0.72,
    core: 0.3,
    wear: WEAR[f] * 0.85,
    heat: f === 4 || f === 5 ? 0.3 : f < 4 ? 0.08 : -0.1,
  };
  ribbon(
    p,
    {
      R: (R - 1) * GROW[f],
      from: 1.95,
      dir: 1,
      tail: Math.max(0, TAIL[f] - 0.06),
      head: HEAD[f] * 0.76,
      coil: 0.05,
      w: (_, q) =>
        (13 + 30 * Math.sin(Math.min(1, 0.12 + q) * Math.PI * 0.62)) * Math.min(1, 0.4 + (1 - q) * 7),
    },
    (q, v, w, along) => bristle(q, v, w, along, b),
  );
  // fırçanın bastığı yer: sıçrayan mürekkep
  for (let i = 0; i < 26 && f > 0 && f < 10; i++) {
    const a = 1.95 + HEAD[Math.min(f, 5)] * 0.76 * TAU * hsh(95, i),
      r = R * (0.62 + 0.4 * hsh(96, i)) * GROW[f];
    piece(
      p,
      'ink',
      {
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: Math.cos(a) * 60,
        vy: Math.sin(a) * 60,
        life: 0.9,
        k: hsh(97, i) * 0.6,
      },
      SPIN_T[f - 1] * 0.8,
      40,
      0,
    );
  }
}
/** Hale: iki ters dönen ses fırçası; dikenler düz çizgiye iner. */
function hushSpin(p: Pad, R: number, f: number) {
  const b = {
    seed: 1701,
    tail: 0.5,
    dry: 0.7,
    core: 0.24,
    wear: WEAR[f],
    heat: f === 4 || f === 5 ? 0.35 : 0,
  };
  for (const [k, dir, w, from] of [
    [0.6, -1, 21, 2.4],
    [0.93, 1, 32, -0.7],
  ] as const)
    ribbon(
      p,
      {
        R: R * k * GROW[f],
        from,
        dir,
        tail: TAIL[f],
        head: Math.min(HEAD[f], TAIL[f] + 0.92),
        coil: 0.08,
        w: (_, q) => w * body(q),
      },
      (q, v, ww, along) => bristle(q, v, ww, along, { ...b, seed: b.seed + dir }),
    );
  const amp = [26, 30, 32, 30, 26, 21, 14, 8, 3, 0, 0, 0][f];
  if (f < 10) wave(p, R * GROW[f], amp, f < 6 ? HOT : LIT, LIT, 1720);
}
/** Hüseyin: çevresinde dönen kesik şimşek halkası, dışa çatallı. */
function boltSpin(p: Pad, R: number, f: number) {
  const n = 22,
    P: [number, number][] = [];
  for (let i = Math.floor(TAIL[f] * n); i <= Math.ceil(HEAD[f] * n); i++) {
    const a = -Math.PI / 2 + (i / n) * TAU,
      r = (R - 12) * GROW[f] + (hsh(1800 + (hsh(5, i) < 0.4 ? f : 0), i) - 0.5) * 13 - (HEAD[f] - i / n) * 7;
    P.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  if (P.length < 2) return;
  const forks = P.filter((_, i) => hsh(1810 + f, i) < 0.5 && f < 9).map(([x, y], i) => {
      // çatal halkaya teğet sıyrılır, sonra dışa kırılır
      const a = Math.atan2(y, x) + 0.9 + (hsh(1811 + f, i) - 0.5) * 0.7,
        b = a - 0.9 - 0.5 * hsh(1813, i),
        l = 6 + 7 * hsh(1812, i);
      return [
        [x, y],
        [x + Math.cos(a) * l, y + Math.sin(a) * l],
        [x + Math.cos(a) * l + Math.cos(b) * l, y + Math.sin(a) * l + Math.sin(b) * l],
      ] as [number, number][];
    }),
    keep = 1 - WEAR[f] * 0.9,
    w = f < 6 ? 3 : 2;
  forks.forEach((q) => fat(p, q, 3, f < 5 ? MAIN : INK));
  fat(p, P, w + 4, f === 4 || f === 5 ? MAIN : INK, keep, 1820);
  forks.forEach((q) => fat(p, q, 1, HOT));
  fat(p, P, w + 2, f < 6 ? LIT : MAIN, keep, 1820);
  fat(p, P, w, HOT, keep, 1820);
}
/** Erhan: kahramanın çevresinde dönen eşmerkezli rüzgâr telleri. */
function galeSpin(p: Pad, R: number, f: number) {
  [
    [1, 6, 0, HOT, LIT],
    [0.82, 2, 0.16, LIT, MAIN],
    [0.68, 4, 0.34, HOT, LIT],
    [0.5, 2, 0.5, MAIN, MAIN],
  ].forEach(([k, w, lag, core, rim], i) =>
    ribbon(
      p,
      {
        R: R * k * GROW[f],
        from: -2.2 - i * 0.9,
        dir: 1,
        tail: TAIL[f],
        head: Math.max(TAIL[f] + 0.02, HEAD[f] - lag * 0.6),
        coil: 0.16,
        w: (_, q) => 1 + (w + 1.4) * body(q) * (1 - WEAR[f] * 0.5),
      },
      (q, v, ww, along) => {
        if (WEAR[f] > 0.1 && hsh(1900 + i, Math.floor(along / 10)) < WEAR[f] * (1.3 - q)) return 0;
        return ww > 3 && v > ww - 1.3 ? DEEP : v < ww * 0.45 ? core : rim;
      },
    ),
  );
}
/** Serkan'ın çekimi: üç kollu yaldız sarmal, dış kenarı çekim yarıçapından noktaya iner. */
export const PULL_N = 14;
export function pullCell(R: number, f: number, band: number): Cell {
  const r = Math.ceil(R) + 2,
    h = Math.ceil((2 * r + 1) / BANDS),
    y0 = band * h - r,
    p = new Pad(r, y0, Math.min(r, y0 + h - 1)),
    u = f / (PULL_N - 1),
    S = R * (1 - 0.8 * u ** 1.6),
    grow = Math.min(1, 0.35 + f * 0.22);
  for (let i = 0; i < 3; i++) {
    const b = {
      seed: 2101 + i,
      tail: 0.6,
      dry: 0.8,
      core: 0.3,
      wear: f > 11 ? 0.25 : 0.06,
      heat: f < 2 ? 0.4 : 0,
    };
    ribbon(
      p,
      {
        R: S * [1, 0.9, 0.96][i],
        from: (i / 3 + 0.1 * f + 0.9 * u * u) * TAU,
        dir: 1,
        // baş içeride: şerit dışarıdan noktaya akar
        tail: 0,
        head: 0.62 * grow,
        coil: -0.62,
        w: (_, q) => ([15, 8, 11][i] * body(q) + 1) * (0.5 + 0.5 * (S / R)),
        edge: () => -S * 0.62 * 0.62 * grow,
      },
      (q, v, w, along) => bristle(q, v, w, along, b),
    );
  }
  p.clip(R + 0.5);
  return p.cell();
}
/** Serkan'ın patlaması: dış ışınlar tam `R` (hasar), savrulan kartlar onun içinde. */
export function blastCell(R: number, f: number, half: number): Cell {
  const p = new Pad(Math.ceil(R) + 2, half ? 0 : -Math.ceil(R) - 2, half ? Math.ceil(R) + 2 : -1);
  if (f < 5)
    star(
      p,
      R * [0.7, 1.05, 1.05, 1, 0.95][f],
      17,
      0.35,
      2001,
      [0, 0, 0.42, 0.68, 0.86][f],
      [0.95, 0.7, 0.35, 0.2, 0][f],
    );
  if (f > 0)
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.6 * hsh(2010, i)) / 11) * TAU,
        z = (0.75 + 0.5 * hsh(2012, i)) * [0, 1, 1, 0.95, 0.85, 0.65, 0.4][f],
        r = (R - 9) * (0.35 + 0.65 * (1 - (1 - f / 6) ** 2.2)) * (0.72 + 0.28 * hsh(2011, i));
      drawCard(
        p,
        Math.cos(a) * r,
        Math.sin(a) * r,
        a + f * (hsh(2013, i) - 0.5) * 2.2,
        14 * z,
        (9 * Math.abs(Math.cos(f * 0.8 + i)) + 2) * z,
        f < 3,
      );
    }
  p.clip(R + 0.5);
  return p.cell();
}
/** Mehmet'in kopyasının dağılışı: ışınlar tam `R`. */
export function shadeBlastCell(R: number, f: number, half: number): Cell {
  const p = new Pad(Math.ceil(R) + 2, half ? 0 : -Math.ceil(R) - 2, half ? Math.ceil(R) + 2 : -1);
  shadeBlast(p, R, f);
  return p.cell();
}
/** Dönen tek kart (yarım turda 8 duruş). */
export const CARD_POSES = 8;
export function cardCell(k: number): Cell {
  const p = new Pad(13);
  drawCard(p, 0, 0, (k / CARD_POSES) * Math.PI, 15, k % 2 ? 9 : 6.5, false);
  return p.cell();
}
/** Rüzgâr cephesinin kancalı şeridi: ucu çapada, `dir` 15° adım. */
export const GUST_L = 104,
  GUST_W = 34,
  GUST_F = [2, 1, 3] as const;
/** Dönüşün yarıçapı: etkisi bir alanla sınırlı ultide o alanın yarıçapı (data/ulti.json `r`), yoksa `SPIN_R`. */
export const FORM_R: Partial<Record<UltiForm, number>> = {
  bolt: CAST_R,
  gale: CAST_R,
  fax: 90,
  rewind: 110,
  shade: 128,
  rose: 100,
};
export function spinCell(form: UltiForm, f: number, band: number): Cell {
  const R = FORM_R[form] ?? SPIN_R,
    r = R + 12,
    h = Math.ceil((2 * r + 1) / BANDS),
    y0 = band * h - r,
    y1 = y0 + h - 1,
    p = new Pad(r, Math.max(-r, y0 - 14), Math.min(r, y1 + 14)); // komşu payı: kopuk küme temizliği dikişte bozulmasın
  if (form === 'swirl') latteSwirl(p, R, f);
  else if (form === 'enso') enso(p, R, f);
  else if (form === 'hush') hushSpin(p, R, f);
  else if (form === 'bolt') boltSpin(p, R, f);
  else if (form === 'fax') faxSpin(p, R, f, pose(f));
  else if (form === 'rewind') rewindSpin(p, R, f, pose(f));
  else if (form === 'shade') shadeSpin(p, R, f, pose(f));
  else if (form === 'rose') roseSpin(p, R, f, pose(f));
  else if (form === 'tea') teaSpin(p, R, f, pose(f));
  else galeSpin(p, R, f);
  return p.rows(y0, y1).cell();
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Bir ultinin bütün kareleri; büyük kare iki yarımda üretilir (kare başına bütçe). */
export function ultiJobs(form: UltiForm, blastR: number, pullR = 110): Job[] {
  const spin = SPIN_T.flatMap((_, f) =>
    range(BANDS).map((h): Job => [`spin_${f}_${h}`, () => spinCell(form, f, h)]),
  );
  if (form === 'gale')
    return [
      ...spin,
      ...range(DIRS).flatMap((d) =>
        [0, 1, 2].flatMap((v) =>
          GUST_F.map((g, f): Job => [`gust_${d}_${v}_${f}`, () => galeCell(dirAng(d), GUST_L, GUST_W, v, g)]),
        ),
      ),
    ];
  if (form === 'shade')
    return [
      ...spin,
      ...BLAST_T.flatMap((_, f) =>
        [0, 1].map((h): Job => [`blast_${f}_${h}`, () => shadeBlastCell(blastR, f, h)]),
      ),
    ];
  if (form === 'cards')
    return [
      ...range(DIRS).map((d): Job => [`tail_${d}`, () => tailCell(d, 0, true)]),
      ...range(CARD_POSES).map((k): Job => [`card_${k}`, () => cardCell(k)]),
      ...range(PULL_N).flatMap((f) =>
        range(BANDS).map((h): Job => [`pull_${f}_${h}`, () => pullCell(pullR, f, h)]),
      ),
      ...BLAST_T.flatMap((_, f) =>
        [0, 1].map((h): Job => [`blast_${f}_${h}`, () => blastCell(blastR, f, h)]),
      ),
    ];
  return spin;
}
/** Dışarı yürüyen ince halka: `(x, y)` merkezli, `y0`–`y1` ve `x0`–`x1` görüşüyle sınırlı satırlar. */
export function ringRuns(
  x: number,
  y: number,
  R: number,
  w: number,
  c: readonly [number, number],
  v: readonly [x0: number, y0: number, x1: number, y1: number],
): Runs {
  const o: number[] = [];
  for (const [col, r1, r0] of [
    [c[0], R, R - w - 1],
    [c[1], R - 1, R - w],
  ]) {
    const at = o.push(col, 0) - 1;
    for (let j = Math.max(Math.ceil(-r1), Math.floor(v[1] - y)); j <= Math.min(r1, v[3] - y); j++) {
      const a = Math.round(Math.sqrt(Math.max(0, r1 * r1 - j * j))),
        b = Math.abs(j) < r0 ? Math.round(Math.sqrt(r0 * r0 - j * j)) : 0;
      if (a <= b) continue;
      for (const q of b ? [-a, b] : [-a]) {
        const l = b ? a - b : a * 2;
        if (x + q > v[2] || x + q + l < v[0]) continue;
        o.push(Math.round(x + q), Math.round(y + j), l);
        o[at]++;
      }
    }
    if (!o[at]) o.length -= 2;
  }
  return Int16Array.from(o);
}
