import type { Pt } from './cel';
import { cone, glow, seeded, skyline } from './stage-mehmet-scene';
import { Plate, type StageView } from './stage-scenes';

/**
 * Don Juan Nuri'nin sahnesi: gün batımında plazanın önü, kendi kendine düzenlediği gala. Kırmızı halı, kadife kordon,
 * tepeden inen spot, arkada çaprazlayan iki ışık demeti ve gül yaprakları; başka kimse yok. Pembe ceket altın göğün,
 * krem pantolon koyu meydanın önünde okunur. Yazı yok.
 */
export const NURI_SHADE = '#2a0c20';
/** gül yaprağı: kalkık ucu açık, kıvrımı koyu; havadakiler iri, halıdakiler küçük */
const PETALS = [
    ['......hh.', '...rrhhr.', '..rrrrrrr', '.rrrrrrR.', 'RrrrrRR..', '.RRRR....'],
    ['.hh......', 'hhrrr....', 'rrrrrrr..', '.RrrrrrrR', '...RRrrR.', '.....RR..'],
    ['..hr.', '.hrrr', 'hrrrR', 'rrrRR', 'rrrR.', '.rR..'],
  ],
  SMALL = [
    ['..hh.', 'rrrrr', '.RRR.'],
    ['.hr..', 'rrrrR', '..RR.'],
  ],
  PETAL_KEY: Record<string, string> = { r: '#e2263f', R: '#93112d', h: '#ff8a90' };
const petal = (g: Plate, x: number, y: number, m: string[]) =>
  m.forEach((row, v) => [...row].forEach((c, u) => PETAL_KEY[c] && g.dot(x + u, y + v, PETAL_KEY[c])));
/** kordon ayağı; (x, y) tabanın ortası */
function post(g: Plate, x: number, y: number, k: number) {
  const r = (u: number, v: number, w: number, h: number, c: string) =>
    g.rect(x + u * k, y + v * k, w * k, h * k, c);
  g.oval(x, y + 1, 15 * k, 4 * k, NURI_SHADE, 0.5);
  g.oval(x, y - 2 * k, 11 * k, 3.4 * k, '#8a5414').oval(x, y - 3.4 * k, 11 * k, 3 * k, '#f0b92c');
  r(-2.5, -66, 5, 64, '#c98a1e');
  r(-2.5, -66, 1.6, 64, '#fff0a0');
  r(-4.5, -60, 9, 4, '#f0b92c');
  g.oval(x, y - 69 * k, 5 * k, 5 * k, '#f0b92c').oval(x - 1.6 * k, y - 70.6 * k, 1.8 * k, 1.8 * k, '#fff6cc');
}
/** iki ayağın arasında sarkan kadife */
function rope(g: Plate, [ax, ay]: Pt, [bx, by]: Pt, sag: number, r0: number, r1: number) {
  for (let q = 0; q <= 90; q++) {
    const t = q / 90,
      x = ax + (bx - ax) * t,
      y = ay + (by - ay) * t + sag * 4 * t * (1 - t),
      r = r0 + (r1 - r0) * t;
    g.oval(x, y, r, r, '#7d1136');
  }
  for (let q = 0; q <= 90; q++) {
    const t = q / 90;
    g.rect(ax + (bx - ax) * t, ay + (by - ay) * t + sag * 4 * t * (1 - t) - r0 * 0.5, 1, 1, '#d8456c');
  }
}
export function nuriStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 196;
  g.ramp(0, hz + 4, [
    [hz - 470, '#2c0f2e'],
    [hz - 350, '#5e1a42'],
    [hz - 250, '#a42f47'],
    [hz - 160, '#dd6238'],
    [hz - 80, '#f9a340'],
    [hz, '#ffdc82'],
  ]);
  // güneş ceketin arkasında batar
  glow(g, cx - 6, hz - 108, 190, 170, '#ffd873', 0.62, 6);
  g.oval(cx - 6, hz - 104, 84, 84, '#ffeeb2', 0.92);
  for (const [y, t] of [
    [-66, 3],
    [-52, 4],
    [-37, 5],
  ])
    g.rect(cx - 92, hz + y, 172, t, '#f9a340', 0.8);
  // gala ışıkları: ufuktan göğe iki demet
  for (const s of [-1, 1]) cone(g, [cx + s * 210, -40, 62], [cx + s * 40, hz + 10, 8], '#ffe6b0', 0.24, 4);
  for (const [x, y, n] of [
    [cx - 230, hz - 228, 118],
    [cx + 66, hz - 196, 96],
    [cx - 170, hz - 150, 70],
  ])
    g.rect(x, y, n, 3, '#ff9a5e', 0.5).rect(x + 16, y + 3, n - 38, 2, '#ff9a5e', 0.35);
  skyline(g, {
    seed: 43,
    base: hz + 8,
    lo: 22,
    hi: 92,
    wide: [14, 32],
    c: '#c4573f',
    edge: '#f2934e',
    cx,
    gap: 84,
    dip: 0.7,
  });
  skyline(g, {
    seed: 12,
    base: hz + 10,
    lo: 46,
    hi: 196,
    wide: [28, 54],
    c: '#6a2348',
    edge: '#c2503f',
    lit: '#ffd873',
    p: 0.1,
    cx,
    gap: 108,
    dip: 0.24,
  });
  // meydan: üç basamak, taş zemin
  g.ramp(hz + 10, h, [
    [hz + 10, '#8d3a52'],
    [hz + 70, '#64294a'],
    [floor, '#4a1f42'],
    [floor + 150, '#241029'],
  ]);
  for (let i = 0; i < 3; i++)
    g.rect(0, hz + 10 + i * 9, w, 2, '#e07a52', 0.75 - i * 0.15).rect(
      0,
      hz + 12 + i * 9,
      w,
      3,
      '#4a1b3a',
      0.6,
    );
  for (let y = hz + 48, d = 13; y < h; y += d, d *= 1.34)
    g.rect(0, y, w, 1, '#3a1636', 0.7).rect(0, y + 1, w, 1, '#a04a5c', 0.3);
  // halı: basamaklardan bize doğru açılır
  const wide = (y: number) => 34 + (y - hz - 10) * 0.42;
  for (let y = hz + 10; y < h; y++) {
    const q = wide(y),
      step = y < hz + 37 && (y - hz - 10) % 9 > 1 && (y - hz - 10) % 9 < 5,
      far = Math.min(1, (y - hz) / 330);
    g.rect(cx - q, y, q * 2, 1, step ? '#6d0f2c' : '#a3183a');
    g.rect(cx - q, y, q * 2, 1, '#5a0c2a', Math.max(0, far - 0.5) * 1.3);
    const e = 1 + q * 0.022;
    for (const s of [-1, 1]) g.rect(cx + s * (q - e * 2.6) - e / 2, y, e, 1, '#f0b92c');
  }
  // tepeden inen spot ve halıdaki lekesi
  cone(g, [cx - 26, -30, 16], [cx + 14, floor + 2, 118], '#fff3cc', 0.24, 5);
  glow(g, cx + 20, floor + 2, 168, 40, '#ffe7a8', 0.72, 6);
  // kordon: iki yanda ikişer ayak
  for (const s of [-1, 1]) {
    const a: Pt = [cx + s * 74, hz + 52],
      b: Pt = [cx + s * 103, floor - 52],
      c: Pt = [cx + s * 190, floor + 60];
    rope(g, [a[0], a[1] - 34], [b[0], b[1] - 56], 12, 1.4, 2.6);
    rope(g, [b[0], b[1] - 56], [c[0], c[1] - 84], 22, 2.6, 4);
    post(g, ...a, 0.6);
    post(g, ...b, 0.94);
    post(g, ...c, 1.4);
  }
  // yapraklar: halıya düşmüş olanlar, havada üç beş tane
  const r = seeded(9);
  for (let i = 0; i < 30; i++) {
    const y = floor - 90 + r() * 150,
      x = cx + (r() * 2 - 1) * wide(y) * 0.9,
      m = y > floor - 30 ? PETALS[Math.floor(r() * 2)] : SMALL[Math.floor(r() * 2)];
    if (y > h - 8) continue;
    g.oval(x + m[0].length / 2 + 1, y + m.length, m[0].length / 2, 1.4, NURI_SHADE, 0.45);
    petal(g, x, y, m);
  }
  for (const [x, y, t] of [
    [-62, -478, 1],
    [60, -500, 0],
    [94, -404, 2],
    [96, -286, 1],
    [-88, -262, 0],
    [88, -196, 2],
    [-150, -430, 0],
    [170, -350, 1],
    [236, -260, 2],
    [-206, -300, 1],
  ])
    petal(g, cx + x, floor + y, PETALS[t]);
  return g;
}
