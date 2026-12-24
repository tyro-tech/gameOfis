import type { Pt } from './cel';
import { Plate, type StageView } from './stage-scenes';

/**
 * Ajan Mehmet'in sahnesi: gece, plazanın açık otoparkı. Tek sokak lambası sisi arkasından aydınlatır (koyu takım açık
 * zeminde okunur), direkteki kamera ona bakar, park yerlerinde birbirinin aynı araçlar durur. Yazı yok.
 */
export const MEHMET_SHADE = '#0a0f1e';
export const seeded = (s: number) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 0…1 yoğunluğu `step` basamağa indirir; basamak arası 4×4 tarama (gökyüzü geçişiyle aynı doku) */
export const dither = (t: number, x: number, y: number, step: number) =>
  Math.min(step, Math.floor(Math.max(0, t) * step + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)) / step;
/** kenarı taranarak sönen ışık lekesi */
export function glow(
  g: Plate,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  c: string,
  a: number,
  step = 5,
) {
  for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(g.h, cy + ry); y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(g.w, cx + rx); x++) {
      const q = dither(1 - Math.hypot((x - cx) / rx, (y - cy) / ry), x, y, step);
      if (q > 0) g.dot(x, y, c, a * q);
    }
}
/** yukarıdan inen ışık konisi: (x0, y0) yarı en r0 → (x1, y1) yarı en r1; kenarlar taranarak söner */
export function cone(
  g: Plate,
  [x0, y0, r0]: number[],
  [x1, y1, r1]: number[],
  c: string,
  a: number,
  step = 4,
) {
  for (let y = Math.max(0, Math.round(y0)); y < Math.min(g.h, y1); y++) {
    const t = (y - y0) / (y1 - y0),
      m = x0 + (x1 - x0) * t,
      r = r0 + (r1 - r0) * t;
    for (let x = Math.max(0, Math.floor(m - r)); x < Math.min(g.w, m + r); x++) {
      const q = dither((1 - Math.abs(x + 0.5 - m) / r) * 1.7, x, y, step);
      if (q > 0) g.dot(x, y, c, a * q);
    }
  }
}
/** uzak kuleler; `cx` çevresinde (`gap` yarı en) alçalır */
export function skyline(
  g: Plate,
  o: {
    seed: number;
    base: number;
    lo: number;
    hi: number;
    wide: [number, number];
    c: string;
    edge: string;
    lit?: string;
    p?: number;
    cx: number;
    gap: number;
    dip: number;
  },
) {
  const r = seeded(o.seed);
  for (let x = -Math.floor(r() * 20); x < g.w;) {
    const w = Math.round(o.wide[0] + r() * (o.wide[1] - o.wide[0])),
      k = Math.abs(x + w / 2 - o.cx) < o.gap ? o.dip : 1,
      y = o.base - Math.round((o.lo + r() ** 1.6 * (o.hi - o.lo)) * k);
    g.rect(x, y, w, o.base - y, o.c).rect(x + w - 2, y, 2, o.base - y, o.edge);
    if (r() < 0.35) g.rect(x + Math.floor(w * 0.4), y - 8, 2, 8, o.c);
    if (o.lit)
      for (let v = y + 6; v < o.base - 4; v += 7)
        for (let u = x + 4; u < x + w - 6; u += 6) if (r() < (o.p ?? 0.1)) g.rect(u, v, 3, 3, o.lit);
    x += w + (r() < 0.3 ? 4 : 0);
  }
}
/** önden araç; (x, y) tekerlerin ortası. Hepsi aynı. */
function sedan(g: Plate, x: number, y: number, k: number) {
  const p = (...q: Pt[]) => q.map(([u, v]): Pt => [x + u * k, y + v * k]),
    r = (u: number, v: number, w: number, h: number, c: string, a = 1) =>
      g.rect(x + u * k, y + v * k, w * k, h * k, c, a);
  g.oval(x, y + 1, 48 * k, 5 * k, MEHMET_SHADE, 0.6);
  r(-36, -9, 12, 10, '#0b0f1a');
  r(24, -9, 12, 10, '#0b0f1a');
  g.poly(p([-25, -46], [25, -46], [34, -27], [-34, -27]), '#141a2b');
  g.poly(p([-22, -43], [22, -43], [28, -28], [-28, -28]), '#33456a');
  g.poly(p([-14, -43], [-4, -43], [-14, -28], [-24, -28]), '#6f88b8');
  g.poly(p([-39, -26], [39, -26], [42, -18], [41, -5], [-41, -5], [-42, -18]), '#1a2136');
  r(-25, -46, 50, 2, '#8ba3d0');
  r(-37, -27, 74, 2, '#5a719e');
  r(-39, -20, 13, 6, '#a9bde0');
  r(26, -20, 13, 6, '#a9bde0');
  r(-20, -19, 40, 6, '#0e1322');
  r(-9, -10, 18, 4, '#4a5d85');
}
export function mehmetStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 176,
    ly = Math.max(14, floor - 582),
    lx = cx + 58;
  g.ramp(0, hz + 4, [
    [hz - 480, '#0d1326'],
    [hz - 330, '#182341'],
    [hz - 190, '#2c3f69'],
    [hz - 80, '#4f6a9b'],
    [hz, '#8ba4cc'],
  ]);
  // sis: lambanın ışığı figürün arkasında birikir
  glow(g, cx + 6, floor - 300, 210, 340, '#b4c8ea', 0.62, 7);
  skyline(g, {
    seed: 17,
    base: hz + 6,
    lo: 20,
    hi: 96,
    wide: [16, 34],
    c: '#5f7aa8',
    edge: '#86a0c9',
    cx,
    gap: 90,
    dip: 0.6,
  });
  skyline(g, {
    seed: 71,
    base: hz + 8,
    lo: 44,
    hi: 210,
    wide: [30, 56],
    c: '#2b3c62',
    edge: '#4b6391',
    lit: '#ffe0a0',
    p: 0.07,
    cx,
    gap: 116,
    dip: 0.14,
  });
  // tel çit
  g.rect(0, hz - 26, w, 2, '#22304f').rect(0, hz + 2, w, 3, '#22304f');
  for (let x = (cx % 34) - 34; x < w; x += 34) g.rect(x, hz - 30, 3, 34, '#22304f');
  for (let x = 0; x < w; x++)
    for (const d of [x % 7, 6 - (x % 7)])
      for (let y = hz - 24 + d; y < hz + 2; y += 7) g.dot(x, y, '#22304f', 0.42);
  // asfalt
  g.ramp(hz + 5, h, [
    [hz + 5, '#5a72a0'],
    [hz + 60, '#3d5078'],
    [floor, '#2c3a5c'],
    [floor + 150, '#121930'],
  ]);
  // park çizgileri: kaçış noktası figürün arkasında
  const line = (k: number, y0: number, y1: number, wd: number, a: number) => {
    const at = (y: number) => cx + k * (y - hz + 34);
    g.poly(
      [
        [at(y0) - wd * 0.5, y0],
        [at(y0) + wd * 0.5, y0],
        [at(y1) + wd, y1],
        [at(y1) - wd, y1],
      ],
      '#dfe8fa',
      a,
    );
  };
  for (let k = -9; k < 10; k++) line((k + 0.5) * 0.92, hz + 40, hz + 104, 2.4, 0.62);
  g.rect(0, hz + 38, w, 3, '#dfe8fa', 0.62);
  for (const s of [-1, 1]) line(s * 0.74, floor + 34, h, 7, 0.34);
  // aynı araçtan sıra sıra: figürün arkası boş yer
  for (const u of [-3, -2, -1, 1, 2, 3, 4]) sedan(g, cx + u * 100, hz + 74, 1);
  // ışık konisi ve yerdeki lekesi
  cone(g, [lx, ly + 9, 14], [cx + 6, floor + 4, 164], '#eaf1ff', 0.26);
  glow(g, cx + 4, floor + 6, 190, 44, '#dfe9fd', 0.7, 6);
  // direk, lamba, kamera
  const px = cx + 102,
    D = '#141b2d',
    E = '#9db3dc';
  g.oval(px + 3, floor - 70, 16, 4, MEHMET_SHADE, 0.5);
  g.rect(px, ly, 7, floor - 70 - ly, D).rect(px, ly, 1, floor - 70 - ly, E, 0.8);
  g.rect(px - 4, floor - 84, 15, 14, D).rect(px - 4, floor - 84, 15, 1, E, 0.8);
  g.rect(lx + 8, ly - 1, px - lx - 6, 4, D);
  g.rect(lx - 18, ly - 4, 36, 9, D).rect(lx - 18, ly - 4, 36, 1, E, 0.7);
  glow(g, lx, ly + 8, 46, 26, '#fff3cf', 0.6);
  g.rect(lx - 15, ly + 5, 30, 4, '#fff3cf').rect(lx - 10, ly + 9, 20, 2, '#ffffff');
  const ky = floor - 508;
  g.rect(px - 6, ky + 4, 8, 4, D);
  g.poly(
    [
      [px - 36, ky + 4],
      [px - 8, ky - 5],
      [px - 4, ky + 6],
      [px - 32, ky + 16],
    ],
    '#dbe5f7',
  );
  g.poly(
    [
      [px - 34, ky + 10],
      [px - 6, ky + 1],
      [px - 4, ky + 6],
      [px - 32, ky + 16],
    ],
    '#8b9dc2',
  );
  g.poly(
    [
      [px - 39, ky + 4],
      [px - 35, ky + 3],
      [px - 31, ky + 16],
      [px - 35, ky + 18],
    ],
    D,
  );
  g.rect(px - 12, ky + 2, 3, 3, '#ff4d5e');
  return g;
}
