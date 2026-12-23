import type { Pt } from './cel';
import type { InkFrame } from './pinar-ink';

/**
 * Sahneli karakter seçiminin arka planları (TASLAK, 2026-12-23; oyuna bağlı değil). Figürle aynı piksel ızgarası; ekran
 * boyuna göre yeniden çizilir, gerilmez. Üç katman: uzak şehir (puslu), orta (durak / cam), ön zemin. Figürün arkası
 * (`cx` çevresi) boş ve sakin kalır; ışık arkadan, uzun gölge bize düşer. Saf (DOM yok).
 */
export interface StageView {
  w: number;
  h: number;
  /** figürün ekseni ve tabanların satırı */
  cx: number;
  floor: number;
}
const rgb = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class Plate implements InkFrame {
  readonly d: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  pixels() {
    return this.d;
  }
  dot(x: number, y: number, c: string, a = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      q = rgb(c);
    for (let k = 0; k < 3; k++) this.d[i + k] = this.d[i + k] * (1 - a) + q[k] * a;
    this.d[i + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, c: string, a = 1) {
    const x1 = Math.round(x + w),
      y1 = Math.round(y + h);
    for (let v = Math.round(y); v < y1; v++) for (let u = Math.round(x); u < x1; u++) this.dot(u, v, c, a);
    return this;
  }
  poly(p: Pt[], c: string, a = 1) {
    const ys = p.map((q) => q[1]),
      y1 = Math.min(this.h, Math.ceil(Math.max(...ys)));
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < y1; y++) {
      const xs: number[] = [],
        v = y + 0.5;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [ax, ay] = p[i],
          [bx, by] = p[j];
        if (ay > v !== by > v) xs.push(((bx - ax) * (v - ay)) / (by - ay) + ax);
      }
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(this.w, Math.round(xs[i + 1])); x++)
          this.dot(x, y, c, a);
    }
    return this;
  }
  oval(cx: number, cy: number, rx: number, ry: number, c: string, a = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.dot(x, y, c, a);
    return this;
  }
  /** dikey geçiş: duraklar [satır, renk]; aradaki tonlar `step` basamağa iner, basamak arası 4×4 tarama */
  ramp(y0: number, y1: number, stops: [number, string][], step = 5, x0 = 0, x1 = this.w) {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.h, y1); y++) {
      let i = 0;
      while (i < stops.length - 2 && y >= stops[i + 1][0]) i++;
      const [ya, a] = stops[i],
        [yb, b] = stops[i + 1],
        t = Math.max(0, Math.min(1, (y - ya) / (yb - ya))) * step,
        A = rgb(a),
        B = rgb(b);
      for (let x = x0; x < x1; x++) {
        const n = Math.min(step, Math.floor(t + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)) / step,
          o = (y * this.w + x) * 4;
        for (let k = 0; k < 3; k++) this.d[o + k] = A[k] + (B[k] - A[k]) * n;
        this.d[o + 3] = 255;
      }
    }
    return this;
  }
}
const rng = (s: number) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

/** kule dizisi: `gap` figürün arkasında alçak bırakılan yarı en */
function towers(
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
    litP?: number;
    cx: number;
    gap: number;
    dip: number;
  },
) {
  const r = rng(o.seed);
  for (let x = -Math.floor(r() * 20); x < g.w;) {
    const w = Math.round(o.wide[0] + r() * (o.wide[1] - o.wide[0])),
      mid = Math.abs(x + w / 2 - o.cx),
      k = mid < o.gap ? o.dip : 1,
      h = Math.round((o.lo + r() ** 1.6 * (o.hi - o.lo)) * k),
      y = o.base - h;
    g.rect(x, y, w, h, o.c);
    // ışık arkadan ve sağdan: sağ yüz ince açık
    g.rect(x + w - 2, y, 2, h, o.edge);
    if (r() < 0.4) g.rect(x + Math.floor(w * 0.35), y - 7, 2, 7, o.c);
    if (o.lit)
      for (let v = y + 6; v < o.base - 4; v += 7)
        for (let u = x + 4; u < x + w - 6; u += 6) if (r() < (o.litP ?? 0.1)) g.rect(u, v, 3, 3, o.lit);
    x += w + (r() < 0.3 ? 5 : 0);
  }
}

// ---------- 1: sabahın durağı, plazanın önü
const LED: Record<string, string[]> = {
  P: ['111', '101', '111', '100', '100'],
  L: ['100', '100', '100', '100', '111'],
  A: ['111', '101', '111', '101', '101'],
  Z: ['111', '001', '010', '100', '111'],
};
function led(g: Plate, x: number, y: number, s: string, c: string, k = 1) {
  [...s].forEach((ch, i) =>
    LED[ch].forEach((row, v) =>
      [...row].forEach((q, u) => q === '1' && g.rect(x + (i * 4 + u) * k, y + v * k, k, k, c)),
    ),
  );
}
/** plazanın otobüsü, yandan; (x, y) sol alt teker hizası; pus içinde */
function bus(g: Plate, x: number, y: number, w: number) {
  const h = Math.round(w * 0.3),
    t = y - h;
  g.rect(x + 4, y - 3, w - 8, 7, '#3c2b4e', 0.55);
  g.rect(x, t, w, h - 5, '#5c74b8');
  g.rect(x, t, w, 3, '#8fa4d8');
  g.rect(x, y - 16, w, 11, '#46589a');
  g.rect(x, t + Math.round(h * 0.62), w, 3, '#e8edf8');
  // camlar: içerisi yanık, başlar koyu
  const n = Math.max(4, Math.floor((w - 40) / 34)),
    cw = (w - 44) / n,
    r = rng(5);
  for (let i = 0; i < n; i++) {
    const wx = x + 8 + i * cw;
    g.rect(wx, t + 10, cw - 5, h * 0.4, '#ffd9a0');
    g.rect(wx, t + 10, cw - 5, 4, '#fff0cf');
    if (r() < 0.75) g.oval(wx + cw * 0.4, t + 10 + h * 0.4 - 5, 5, 7, '#5b4468');
    if (r() < 0.45) g.oval(wx + cw * 0.72, t + 10 + h * 0.4 - 4, 4, 6, '#74557a');
  }
  // tabela ön tarafta (sağda), far
  g.rect(x + w - 34, t + 9, 28, h * 0.5, '#33284c');
  g.rect(x + w - 32, t + 11, 24, 9, '#17121f');
  led(g, x + w - 30, t + 13, 'PLAZA', '#ffc94d');
  g.rect(x + w - 32, t + 23, 24, h * 0.5 - 16, '#ffe3b0');
  g.rect(x + w - 4, y - 17, 5, 6, '#fff6d8');
  for (const q of [0.18, 0.76]) {
    g.oval(x + w * q, y - 3, 10, 10, '#241b33');
    g.oval(x + w * q, y - 3, 4, 4, '#8d86a8');
  }
}
/** plaza kulesi: ekranın üstünden taşar, giydirme cephe; 24. katta tek geniş ışık */
function plaza(g: Plate, x: number, w: number, base: number) {
  g.rect(x, 0, w, base, '#4b3568');
  g.rect(x, 0, 4, base, '#e08a78');
  g.rect(x + 4, 0, 3, base, '#8d5679');
  const r = rng(24);
  for (let v = 6; v < base - 40; v += 13)
    for (let u = x + 12; u < x + w; u += 15) {
      const q = r();
      g.rect(u, v, 11, 9, q < 0.12 ? '#ffd08a' : q < 0.5 ? '#6d4a80' : '#5b4075');
      if (q >= 0.5) g.rect(u, v, 11, 2, '#7d5589');
    }
  // giriş: sıcak ışıklı cam ve saçak
  g.rect(x - 8, base - 44, w + 8, 6, '#2f2347');
  g.rect(x - 8, base - 45, w + 8, 1, '#ffb27a');
  for (let u = x + 4; u < x + w; u += 22) {
    g.rect(u, base - 38, 18, 38, '#ffcf8f');
    g.rect(u, base - 38, 18, 5, '#fff0cf');
    g.rect(u + 2, base - 14, 14, 14, '#e79a6c');
  }
}
/** durak: çatı, cam, bank; (x, y) sol alt */
function shelter(g: Plate, x: number, y: number, w: number, h: number) {
  const D = '#241c38',
    E = '#ff9f76';
  g.rect(x + 6, y - h + 10, w - 12, h - 34, '#ffdcae', 0.2);
  g.poly(
    [
      [x + 14, y - 30],
      [x + 14 + w * 0.3, y - h + 12],
      [x + 26 + w * 0.3, y - h + 12],
      [x + 26, y - 30],
    ],
    '#fff3dc',
    0.22,
  );
  g.rect(x - 6, y - h, w + 12, 10, D).rect(x - 6, y - h, w + 12, 2, E);
  for (const u of [x, x + w - 6]) g.rect(u, y - h + 8, 6, h - 8, D).rect(u + 5, y - h + 10, 1, h - 10, E);
  g.rect(x + 6, y - 27, w - 12, 5, D).rect(x + 6, y - 27, w - 12, 1, E);
  g.rect(x + 16, y - 22, 4, 20, D).rect(x + w - 22, y - 22, 4, 20, D);
}
/** durak levhası: yalnız otobüs simgesi */
function sign(g: Plate, x: number, y: number, h: number) {
  const D = '#241c38';
  g.rect(x, y - h, 4, h, D).rect(x + 3, y - h, 1, h, '#ff9f76');
  g.rect(x - 13, y - h - 6, 30, 32, D).rect(x - 11, y - h - 4, 26, 28, '#3f66c9');
  g.rect(x - 6, y - h + 1, 16, 15, '#ffffff').rect(x - 4, y - h + 4, 12, 5, '#3f66c9');
  g.rect(x - 4, y - h + 16, 3, 3, '#ffffff').rect(x + 5, y - h + 16, 3, 3, '#ffffff');
  g.rect(x - 4, y - h + 12, 2, 2, '#3f66c9').rect(x + 6, y - h + 12, 2, 2, '#3f66c9');
}
/** plaza güvercini (18×13) */
const PIGEON = [
  '..........aaa.....',
  '.........aaka.....',
  '.........aaaayy...',
  '.........gga......',
  '........gggb......',
  '...bbbbbbbbbb.....',
  '.bbbbccccbbbbb....',
  'cccccccccbbbbb....',
  '..ddcccccbbbb.....',
  '.....bbbbbbb......',
  '.......r..r.......',
  '.......r..r.......',
  '......rr.rr.......',
];
function pigeon(g: Plate, x: number, y: number, back = false) {
  const K: Record<string, string> = {
    a: '#5d5a86',
    k: '#ffd08a',
    y: '#e8b04a',
    g: '#4f9a86',
    b: '#a59ac0',
    c: '#7d74a4',
    d: '#4b4470',
    r: '#e0726a',
  };
  g.oval(x + 9, y, 9, 2, '#1d1433', 0.45);
  PIGEON.forEach((row, v) =>
    [...row].forEach((q, u) => K[q] && g.dot(x + (back ? 17 - u : u), y - 13 + v, K[q])),
  );
}
export function pinarStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 208,
    walk = floor - 92;
  g.ramp(0, hz + 4, [
    [hz - 460, '#33275c'],
    [hz - 330, '#71467f'],
    [hz - 220, '#b75f7c'],
    [hz - 120, '#e8866a'],
    [hz - 40, '#ffbd83'],
    [hz, '#ffe2b2'],
  ]);
  // güneş figürün arkasında, ufka oturur
  g.oval(cx, hz - 74, 128, 128, '#ffd59a', 0.28);
  g.oval(cx, hz - 74, 98, 98, '#ffe6b8', 0.5);
  // ince bulut bantları
  for (const [x, y, n] of [
    [cx - 190, hz - 262, 120],
    [cx + 70, hz - 300, 150],
    [cx - 250, hz - 176, 96],
    [cx + 120, hz - 196, 110],
  ])
    g.rect(x, y, n, 3, '#ffb0a0', 0.35).rect(x + 18, y + 3, n - 40, 2, '#ffb0a0', 0.25);
  towers(g, {
    seed: 11,
    base: hz + 6,
    lo: 24,
    hi: 104,
    wide: [14, 34],
    c: '#d98c80',
    edge: '#f2ac8c',
    cx,
    gap: 70,
    dip: 0.55,
  });
  towers(g, {
    seed: 29,
    base: hz + 8,
    lo: 40,
    hi: 190,
    wide: [26, 52],
    c: '#925a80',
    edge: '#c97a80',
    lit: '#ffd08a',
    litP: 0.08,
    cx,
    gap: 104,
    dip: 0.2,
  });
  const px = Math.min(cx + 128, w - 52);
  plaza(g, px, w - px, hz + 10);
  // yol
  g.ramp(hz + 4, walk, [
    [hz + 4, '#e39a7c'],
    [hz + 26, '#96648a'],
    [walk, '#5d4672'],
  ]);
  for (let x = -20; x < w; x += 58)
    g.poly(
      [
        [x + 8, hz + 62],
        [x + 36, hz + 62],
        [x + 32, hz + 66],
        [x + 2, hz + 66],
      ],
      '#ffd9ae',
      0.7,
    );
  // tabelası figürün bacağına girmesin: burnu eksenin 52 px solunda
  bus(g, cx - 288, hz + 48, 236);
  // kaldırım: bordür, sarı kılavuz şerit, taşlar
  g.rect(0, walk, w, 3, '#ffbf8e')
    .rect(0, walk + 3, w, 9, '#8a688c')
    .rect(0, walk + 12, w, 2, '#33264c');
  g.ramp(walk + 14, h, [
    [walk + 14, '#8b6a8c'],
    [floor + 10, '#6a5078'],
    [floor + 150, '#3b2d54'],
  ]);
  g.rect(0, walk + 24, w, 11, '#e0a45a')
    .rect(0, walk + 24, w, 1, '#ffd890')
    .rect(0, walk + 34, w, 1, '#8a5f58');
  for (let x = 2; x < w; x += 7)
    g.rect(x, walk + 27, 3, 2, '#f6c679').rect(x + 3, walk + 31, 3, 2, '#c58b52');
  let y = walk + 46;
  for (let i = 0, d = 15; y < h; i++, y += d, d *= 1.32) {
    g.rect(0, y, w, 1, '#4c3965').rect(0, y + 1, w, 1, '#9a7698', 0.45);
    for (let u = -9; u < 10; u++) {
      const a = cx + (u + (i % 2) * 0.5) * 46 * (1 + (y - walk) * 0.012),
        b = cx + (u + (i % 2) * 0.5) * 46 * (1 + (y + d - walk) * 0.012);
      // yatık derzde satır başına birden çok piksel: kopuk nokta kalmasın
      for (let q = 0; q < d; q++) {
        const x0 = Math.round(a + ((b - a) * q) / d),
          x1 = Math.round(a + ((b - a) * (q + 1)) / d);
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1 - 1); x++) g.dot(x, y + q, '#4c3965');
      }
    }
  }
  shelter(g, cx - 226, walk + 30, 118, 214);
  sign(g, cx + 128, walk + 34, 226);
  // sağda yer varsa (PC): iki güvercin ve en önde bir baba, derinlik için
  if (w - cx > 240) {
    pigeon(g, cx + 176, floor - 34);
    pigeon(g, cx + 208, floor - 22, true);
    const bx = Math.min(cx + 262, w - 60);
    g.oval(bx + 15, h - 2, 34, 7, '#1d1433', 0.5);
    g.rect(bx, h - 96, 30, 96, '#241c38')
      .rect(bx + 4, h - 101, 22, 5, '#241c38')
      .rect(bx + 26, h - 94, 3, 94, '#ff9f76');
    g.rect(bx, h - 76, 30, 14, '#e8b04a')
      .rect(bx, h - 76, 20, 14, '#ffd36a')
      .rect(bx, h - 62, 30, 2, '#15101f');
  }
  return g;
}

// ---------- 2: 24. kat, sessiz sabah
function plant(g: Plate, x: number, y: number, k: number, c: [string, string, string]) {
  const leaf = (a: number, len: number, wd: number, q: string) => {
    const dx = Math.cos(a),
      dy = Math.sin(a),
      p = (t: number, s: number): Pt => [
        x + (dx * t * len - dy * s * wd) * k,
        y + (dy * t * len + dx * s * wd + t * t * len * 0.3) * k,
      ];
    g.poly([p(0, 0), p(0.3, 0.8), p(0.62, 1), p(1, 0), p(0.62, -1), p(0.3, -0.8)], q);
    for (let t = 0.1; t < 0.95; t += 0.02) g.dot(...p(t, 0), c[2]);
  };
  for (const [a, l, wd, i] of [
    [-2.7, 62, 13, 0],
    [-0.5, 64, 13, 0],
    [-2.2, 84, 15, 1],
    [-0.95, 82, 15, 1],
    [-1.6, 96, 14, 0],
    [-1.25, 66, 13, 1],
    [-1.95, 60, 13, 0],
  ])
    leaf(a, l, wd, c[i]);
}
export function timurStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 268,
    sill = floor - 104;
  g.ramp(0, sill, [
    [hz - 330, '#12303f'],
    [hz - 210, '#1f4d5e'],
    [hz - 110, '#38707c'],
    [hz - 44, '#77a49c'],
    [hz, '#f0d9a6'],
    [hz + 30, '#c8c5a0'],
    [hz + 120, '#4f7f86'],
  ]);
  g.oval(cx + 150, hz - 14, 58, 58, '#fff0c4', 0.24).oval(cx + 150, hz - 14, 30, 30, '#fff8dc', 0.75);
  // yukarıdan şehir: alçak çatılar pusun içinde, birkaç kule ufku geçer
  towers(g, {
    seed: 7,
    base: hz + 34,
    lo: 18,
    hi: 62,
    wide: [12, 26],
    c: '#8fae9f',
    edge: '#d8cfa2',
    cx,
    gap: 80,
    dip: 0.8,
  });
  towers(g, {
    seed: 31,
    base: hz + 82,
    lo: 34,
    hi: 122,
    wide: [18, 40],
    c: '#4d7f85',
    edge: '#a9b796',
    lit: '#ffe2a0',
    litP: 0.05,
    cx,
    gap: 96,
    dip: 0.55,
  });
  towers(g, {
    seed: 53,
    base: sill,
    lo: 46,
    hi: 176,
    wide: [34, 62],
    c: '#24505d',
    edge: '#5f8c88',
    lit: '#ffd88a',
    litP: 0.06,
    cx,
    gap: 112,
    dip: 0.5,
  });
  // camın sakin yansıması
  for (const x of [cx - 210, cx + 26, cx + 214])
    g.poly(
      [
        [x + 70, 0],
        [x + 104, 0],
        [x + 104 - sill * 0.42, sill],
        [x + 70 - sill * 0.42, sill],
      ],
      '#d8f0ea',
      0.07,
    );
  // doğramalar: figürün arkasına gelmez
  const D = '#0d222d',
    E = '#e9cf98',
    step = 206;
  for (let x = cx - 103 - step * 4; x < w + 20; x += step) {
    g.rect(x - 5, 0, 10, sill, D)
      .rect(x + 4, 0, 1, sill, E, 0.8)
      .rect(x - 5, 0, 1, sill, '#2c5462');
  }
  g.rect(0, sill - 58, w, 4, D).rect(0, sill - 58, w, 1, E, 0.6);
  // tavan
  const top = Math.max(6, Math.min(34, floor - 588));
  g.rect(0, 0, w, top, '#0a1a23').rect(0, top - 1, w, 1, E, 0.5);
  // parapet
  g.rect(0, sill - 8, w, 14, D)
    .rect(0, sill - 8, w, 2, E)
    .rect(0, sill + 6, w, 4, '#081720');
  // cilalı zemin
  g.ramp(sill + 10, h, [
    [sill + 10, '#4b6f70'],
    [floor, '#2b4c56'],
    [floor + 120, '#132c38'],
  ]);
  // camdan düşen ışık: doğramaların arası, bize doğru açılır
  for (let i = -4; i < 6; i++) {
    const a = cx - 103 + i * step + 12,
      b = a + step - 24,
      f = (x: number, y: number) => cx + (x - cx) * (1 + (y - sill) * 0.0042) - (y - sill) * 0.28;
    g.poly(
      [
        [f(a, sill + 10), sill + 10],
        [f(b, sill + 10), sill + 10],
        [f(b, h), h],
        [f(a, h), h],
      ],
      '#ffdf9c',
      0.2,
    );
    g.poly(
      [
        [f(a + 30, sill + 10), sill + 10],
        [f(a + 62, sill + 10), sill + 10],
        [f(a + 62, h), h],
        [f(a + 30, h), h],
      ],
      '#fff0c4',
      0.14,
    );
  }
  for (let y = sill + 26, d = 15; y < h; y += d, d *= 1.4) g.rect(0, y, w, 1, '#1b3a45', 0.6);
  // kenarda saksı: tek canlı şey
  const px = Math.min(cx + 172, w - 26);
  g.oval(px, sill + 62, 40, 7, '#0a1a23', 0.5);
  plant(g, px, sill + 16, 1.15, ['#2f7a62', '#1f5a4e', '#8fc79a']);
  g.poly(
    [
      [px - 25, sill + 12],
      [px + 25, sill + 12],
      [px + 18, sill + 62],
      [px - 18, sill + 62],
    ],
    '#d9d2bd',
  );
  g.poly(
    [
      [px + 6, sill + 12],
      [px + 25, sill + 12],
      [px + 18, sill + 62],
      [px + 4, sill + 62],
    ],
    '#9c977f',
  );
  g.rect(px - 27, sill + 9, 54, 6, '#f3edd8');
  // solda alçak dolap: üstünde kapalı dosyalar
  const lx = cx - 262;
  g.rect(lx, sill + 2, 132, 58, '#16303b')
    .rect(lx, sill + 2, 132, 3, '#8fa694')
    .rect(lx + 64, sill + 8, 2, 46, '#0a1a23');
  g.rect(lx + 18, sill - 8, 44, 10, '#24666e')
    .rect(lx + 22, sill - 16, 38, 8, '#d9c79a')
    .rect(lx + 20, sill - 23, 42, 7, '#b4685a');
  // sağda yer varsa (PC) en önde boş bir koltuğun sırtı, ışık arkadan
  if (w - cx > 260) {
    const x = Math.min(cx + 262, w - 96),
      S = '#0b1f2a',
      R = '#e9cf98',
      y = h - 128;
    g.poly(
      [
        [x + 8, y],
        [x + 78, y],
        [x + 86, y + 10],
        [x + 80, y + 92],
        [x + 6, y + 92],
        [x, y + 10],
      ],
      S,
    );
    g.poly(
      [
        [x + 78, y],
        [x + 86, y + 10],
        [x + 80, y + 92],
        [x + 77, y + 92],
        [x + 82, y + 11],
        [x + 76, y + 2],
      ],
      R,
    );
    g.rect(x + 8, y, 70, 1, R, 0.7);
    for (let v = y + 14; v < y + 82; v += 8) g.rect(x + 12, v, 60, 1, '#16343f');
    g.rect(x + 38, y + 92, 10, 36, S)
      .rect(x - 14, h - 26, 114, 26, S)
      .rect(x - 14, h - 26, 114, 1, R, 0.6);
    g.rect(x - 16, y + 58, 10, 46, S)
      .rect(x - 22, y + 54, 22, 6, S)
      .rect(x + 88, y + 58, 10, 46, S);
    g.rect(x + 84, y + 54, 24, 6, S)
      .rect(x + 84, y + 54, 24, 1, R)
      .rect(x + 97, y + 60, 1, 44, R);
  }
  return g;
}

/** Yerdeki temas ve uzun gölge: figürden önce, sahnenin üstüne. `feet`: tabanların [x, y, yarı en]i (ekran pikseli) */
export function ground(g: Plate, feet: [number, number, number][], c: string, lean = -0.18) {
  for (const [x, y, r] of feet) {
    const L = Math.min(g.h - y, 170);
    for (let q = 0; q < L; q++) {
      const a = 0.46 * (1 - q / L),
        s = r * (0.92 + q * 0.004);
      for (let u = -s; u <= s; u++) g.dot(x + u + q * lean, y + q, c, a);
    }
  }
  for (const [x, y, r] of feet) g.oval(x, y - 1, r + 9, 6, c, 0.45).oval(x, y, r + 2, 4, c, 0.75);
}
