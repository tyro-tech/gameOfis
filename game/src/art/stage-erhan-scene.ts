import type { Pt } from './cel';
import { glow, seeded, skyline } from './stage-mehmet-scene';
import { Plate, type StageView } from './stage-scenes';

/**
 * Lodos Erhan'ın sahnesi: fırtına öncesi, plazanın çatısı. Kat kat alçalan bulutların altından son ışık sızar, uzakta
 * yağmur başlamış; rüzgâr tulumu, kâğıtlar ve esinti hep sola gider (figürün saçı ve eteği gibi). Yazı yok.
 */
export const ERHAN_SHADE = '#1b2030';
/** alçak bulut tavanı: altı yumrulu, alt kenarı ufkun ışığını alır */
function bank(g: Plate, y: number, seed: number, c: string, mid: string, lit: string, k: number) {
  const r = seeded(seed),
    puffs: number[][] = [];
  for (let x = -40; x < g.w + 60;) {
    const rx = (34 + r() * 46) * k;
    puffs.push([x, y - r() * 16 * k, rx, (13 + r() * 15) * k]);
    x += rx * (0.7 + r() * 0.5);
  }
  const pass = (dx: number, dy: number, q: string, a = 1) => {
    for (const [x, v, rx, ry] of puffs) g.oval(x + dx * k, v + dy * k, rx, ry, q, a);
  };
  pass(2, 5, lit, 0.22);
  pass(0, 0, lit);
  pass(-2, -3, mid);
  pass(-6, -9, c);
}
/** A4, bir köşesi rüzgârla kıvrık; satırlar gri iz */
function sheet(g: Plate, x: number, y: number, a: number, k: number) {
  const c = Math.cos(a),
    s = Math.sin(a),
    p = (u: number, v: number): Pt => [x + (u * c - v * s) * k, y + (u * s + v * c) * k],
    page: Pt[] = [
      p(-8, -11),
      p(0, -9.4),
      p(8, -11.6),
      p(9.4, 0),
      p(8, 10),
      p(-1, 11.6),
      p(-8.6, 10),
      p(-9.4, 0),
    ],
    grow = page.map(([u, v]): Pt => [x + (u - x) * 1.16, y + (v - y) * 1.13]);
  g.poly(grow, '#2a3044').poly(page, '#fbf6ea');
  g.poly([p(8, -11.6), p(9.4, 0), p(8, 10), p(3, 10.8), p(6, 0), p(4.6, -10.6)], '#cdd5e4');
  g.poly([p(-8.6, 10), p(-9, 4), p(-3, 11)], '#aab4c8');
  for (const v of [-6.4, -2.6, 1.2, 5])
    g.poly(
      [p(-5.4, v), p(v === 1.2 ? 0 : 3.4, v), p(v === 1.2 ? 0 : 3.4, v + 1.2), p(-5.4, v + 1.2)],
      '#9aa6c0',
    );
}
/** esinti: sola incelen, ucunda kıvrılan şerit */
function gust(g: Plate, x: number, y: number, n: number, up: number, a: number) {
  for (let q = 0; q <= n * 2; q++) {
    const t = q / (n * 2),
      v = y + Math.sin(t * 5.2) * 5 * up,
      th = t < 0.12 || t > 0.86 ? 1 : 2;
    g.rect(x - t * n, v, 1, th, '#e9f3f6', a);
  }
  const cx = x - n,
    cy = y + Math.sin(5.2) * 5 * up - 7 * up;
  for (let q = 0; q < 40; q++) {
    const b = Math.PI / 2 + (q / 40) * 4.3,
      rr = 7 - q * 0.09;
    g.dot(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr * up, '#e9f3f6', a);
  }
}
export function erhanStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 214,
    wall = floor - 104;
  g.ramp(0, hz + 40, [
    [hz - 470, '#262c3e'],
    [hz - 300, '#3c445a'],
    [hz - 170, '#6f7380'],
    [hz - 80, '#b79a72'],
    [hz - 20, '#f0bf6a'],
    [hz + 10, '#ffe0a0'],
    [hz + 40, '#c9a878'],
  ]);
  glow(g, cx + 20, hz - 34, 220, 120, '#ffe9b4', 0.6, 6);
  // uzakta yağmur: buluttan ufka inen eğik perde
  for (const [x, n, a] of [
    [cx - 214, 96, 0.34],
    [cx + 178, 120, 0.3],
  ])
    g.poly(
      [
        [x, hz - 190],
        [x + n, hz - 190],
        [x + n - 46, hz + 30],
        [x - 46, hz + 30],
      ],
      '#5b6478',
      a,
    );
  // bulut tavanı: yakın olan üstte ve koyu
  bank(g, hz - 128, 5, '#8b8582', '#a8957f', '#e8bd7c', 0.72);
  g.rect(0, hz - 186, w, 48, '#8b8582');
  bank(g, hz - 176, 23, '#6a6d7a', '#837d80', '#c9a27a', 0.95);
  g.rect(0, hz - 232, w, 46, '#6a6d7a');
  bank(g, hz - 240, 41, '#4c5367', '#5d6274', '#8f8584', 1.2);
  g.rect(0, hz - 320, w, 70, '#4c5367');
  bank(g, hz - 330, 67, '#363d51', '#434a5f', '#5f6476', 1.4);
  g.ramp(0, hz - 344, [
    [hz - 520, '#1f2435'],
    [hz - 344, '#363d51'],
  ]);
  bank(g, hz - 440, 88, '#272d3f', '#303749', '#3f465a', 1.5);
  g.ramp(0, hz - 452, [
    [hz - 640, '#171b2a'],
    [hz - 452, '#272d3f'],
  ]);
  // aşağıda şehir: çatılar ufkun altında, birkaç kule üstünde
  g.rect(0, hz + 38, w, wall - hz - 30, '#6a6570');
  skyline(g, {
    seed: 15,
    base: hz + 40,
    lo: 26,
    hi: 70,
    wide: [12, 28],
    c: '#b08f70',
    edge: '#e6b878',
    cx,
    gap: 80,
    dip: 0.9,
  });
  skyline(g, {
    seed: 37,
    base: hz + 84,
    lo: 46,
    hi: 132,
    wide: [20, 42],
    c: '#7b7272',
    edge: '#c39c70',
    lit: '#ffe6a8',
    p: 0.06,
    cx,
    gap: 96,
    dip: 0.66,
  });
  skyline(g, {
    seed: 62,
    base: wall + 6,
    lo: 40,
    hi: 170,
    wide: [34, 60],
    c: '#4b5062',
    edge: '#8a7f78',
    lit: '#ffd98a',
    p: 0.07,
    cx,
    gap: 112,
    dip: 0.5,
  });
  // çatının parapeti: beton, metal başlık
  g.rect(0, wall, w, 34, '#7d8290')
    .rect(0, wall, w, 3, '#d9bd8c')
    .rect(0, wall + 3, w, 5, '#5b6072')
    .rect(0, wall + 30, w, 6, '#3c4256');
  for (let x = (cx + 44) % 88; x < w; x += 88)
    g.rect(x, wall + 8, 2, 24, '#5b6072').rect(x + 2, wall + 8, 1, 24, '#a3a4a8');
  g.ramp(wall + 36, h, [
    [wall + 36, '#8a8b94'],
    [floor + 4, '#666b7c'],
    [floor + 160, '#2f3548'],
  ]);
  // karo derzleri: kaçış noktası figürün arkasında
  for (let y = wall + 52, d = 14; y < h; y += d, d *= 1.36)
    g.rect(0, y, w, 1, '#4b5164').rect(0, y + 1, w, 1, '#a6a6ac', 0.35);
  for (let k = -12; k < 13; k++) {
    const at = (y: number) => cx + 26 + k * 0.42 * (y - hz + 20);
    for (let y = wall + 36; y < h; y++) {
      const a = Math.round(at(y)),
        b = Math.round(at(y + 1));
      for (let x = Math.min(a, b); x <= Math.max(a, b - 1); x++) g.dot(x, y, '#4b5164');
    }
  }
  // havalandırma kutusu (solda, sakin) ve rüzgâr tulumu
  const D = '#2a3044',
    E = '#d9bd8c',
    bx = cx - 250;
  g.oval(bx + 58, floor - 30, 74, 7, ERHAN_SHADE, 0.45);
  g.rect(bx, floor - 100, 116, 70, '#6b7182')
    .rect(bx, floor - 100, 116, 3, E)
    .rect(bx + 113, floor - 100, 3, 70, '#c0a884');
  for (let y = floor - 88; y < floor - 40; y += 7) g.rect(bx + 10, y, 94, 3, '#474d60');
  // geniş ekranda sağ üstte düğmeler var: direk açığa çıkar, alçalır
  const wide = w > h,
    mx = cx + (wide ? 152 : 103),
    my = Math.max(10, floor - (wide ? 516 : 588));
  g.oval(mx + 2, floor - 72, 15, 4, ERHAN_SHADE, 0.5);
  g.rect(mx, my, 5, floor - 72 - my, D).rect(mx + 4, my, 1, floor - 72 - my, E, 0.8);
  g.rect(mx - 6, floor - 80, 17, 9, D).rect(mx - 6, floor - 80, 17, 1, E, 0.8);
  g.rect(mx - 1, my - 5, 7, 5, D);
  // tulum: beş halka, ucu hafif düşük
  const N = 5,
    at = (t: number): [number, number, number] => [
      mx - 4 - t * 58,
      my + 14 + Math.sin(t * 4.4) * 2.4 + t * t * 7,
      11 - t * 5,
    ];
  for (let i = 0; i < N; i++) {
    const [ax, ay, ar] = at(i / N),
      [ex, ey, er] = at((i + 1) / N),
      red = i % 2 === 0;
    g.poly(
      [
        [ax, ay - ar - 1.4],
        [ex, ey - er - 1.4],
        [ex, ey + er + 1.4],
        [ax, ay + ar + 1.4],
      ],
      D,
    );
    g.poly(
      [
        [ax, ay - ar],
        [ex, ey - er],
        [ex, ey + er],
        [ax, ay + ar],
      ],
      red ? '#e0523f' : '#f6efe0',
    );
    g.poly(
      [
        [ax, ay + ar * 0.3],
        [ex, ey + er * 0.3],
        [ex, ey + er],
        [ax, ay + ar],
      ],
      red ? '#a5322f' : '#c6bfb4',
    );
  }
  g.rect(mx - 5, my + 2, 2, 25, D);
  for (const y of [my + 3, my + 24]) g.rect(mx - 3, y, 4, 1, D);
  // esinti ve kâğıtlar
  gust(g, cx + 116, floor - 452, 84, 1, 0.5);
  gust(g, cx - 52, floor - 350, 96, -1, 0.42);
  gust(g, cx + 128, floor - 214, 92, 1, 0.5);
  gust(g, cx - 66, floor - 520, 110, 1, 0.34);
  for (const [x, y, a, k] of [
    [-72, -472, 0.5, 1],
    [92, -418, -0.5, 0.82],
    [96, -252, 0.9, 1],
    [-84, -196, -0.7, 0.9],
    [86, -120, 0.25, 0.8],
    [-160, -400, 0.3, 0.9],
    [180, -330, 0.6, 1.1],
    [262, -470, -0.4, 0.9],
    [300, -210, 0.4, 1.2],
  ])
    sheet(g, cx + x, floor + y, a, k);
  // yere düşmüş, birazdan kalkacak bir sayfa
  g.oval(cx + 84, floor + 15, 13, 2.4, ERHAN_SHADE, 0.4);
  g.poly(
    [
      [cx + 70, floor + 8],
      [cx + 90, floor + 5],
      [cx + 99, floor + 12],
      [cx + 77, floor + 15],
    ],
    '#fbf6ea',
  );
  g.poly(
    [
      [cx + 90, floor + 5],
      [cx + 99, floor + 12],
      [cx + 95, floor + 4],
    ],
    '#aab4c8',
  );
  return g;
}
