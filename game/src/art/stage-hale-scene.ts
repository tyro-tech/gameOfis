import type { Pt } from './cel';
import { Plate, type StageView } from './stage-scenes';

/**
 * Neyse Hale'nin sahnesi: mesai bitmiş, açık ofis boş (kayıt: `stage-look.ts`). Mavi saat: camda son ışık, tavan
 * lambaları kapalı, masalarda ekranlar sessize alınmış (çizili hoparlör, yazı yok). Aydınlık yalnız iki yerden gelir:
 * camdan halıya düşen uzun ışık ve ekranların mor ışığı. Saf (DOM yok).
 */
const INKY = '#14142b',
  WALL = '#2c3260',
  EDGE = '#a9b4ea',
  GLOW = '#b48cff';
const rng = (s: number) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};
/** uzak kuleler: `dip` figürün arkasında alçalır */
function skyline(
  g: Plate,
  cx: number,
  base: number,
  o: { seed: number; lo: number; hi: number; wide: [number, number]; c: string; edge: string; lit?: string },
) {
  const r = rng(o.seed);
  for (let x = -Math.floor(r() * 16); x < g.w;) {
    const w = Math.round(o.wide[0] + r() * (o.wide[1] - o.wide[0])),
      near = Math.abs(x + w / 2 - cx) < 84,
      h = Math.round((o.lo + r() ** 1.5 * (o.hi - o.lo)) * (near ? 0.5 : 1)),
      y = base - h;
    g.rect(x, y, w, h, o.c).rect(x + w - 2, y, 2, h, o.edge);
    if (r() < 0.35) g.rect(x + Math.floor(w * 0.4), y - 8, 2, 8, o.c);
    if (o.lit)
      for (let v = y + 6; v < base - 5; v += 8)
        for (let u = x + 4; u < x + w - 6; u += 7) if (r() < 0.12) g.rect(u, v, 3, 3, o.lit);
    x += w + (r() < 0.3 ? 4 : 0);
  }
}
/** sessize alınmış hoparlör (15×13): gövde beyaz-mor, üstünden geçen çizgi kırmızı */
const MUTE = [
  's......#.......',
  '.ss...##.......',
  '..ss.###.......',
  '...ss###...#...',
  '#####ss#....#..',
  '######ss..#..#.',
  '#######ss.#..#.',
  '########ss#..#.',
  '#####.##.ss.#..',
  '.....###..ss...',
  '......##...ss..',
  '.......#....ss.',
  '.............s.',
];
/** ekran bize dönük; (x, y) sol üst. `k` 1 uzak, 2 yakın sıra */
function screen(g: Plate, x: number, y: number, w: number, h: number, bright: boolean) {
  g.rect(x - 2, y - 2, w + 4, h + 4, INKY).rect(x, y, w, h, bright ? '#3a2f6e' : '#25224a');
  g.rect(x, y, w, 1, bright ? '#6f5bb8' : '#3f3b74');
  g.poly(
    [
      [x + w * 0.62, y],
      [x + w * 0.86, y],
      [x + w * 0.5, y + h],
      [x + w * 0.26, y + h],
    ],
    '#ffffff',
    0.05,
  );
  const u0 = Math.round(x + w / 2 - 7),
    v0 = Math.round(y + h / 2 - 6);
  MUTE.forEach((r, v) =>
    [...r].forEach(
      (c, u) => c !== '.' && g.dot(u0 + u, v0 + v, c === 's' ? '#ff5d7e' : bright ? '#f0e6ff' : GLOW),
    ),
  );
  // ayak
  g.rect(x + w / 2 - 3, y + h + 2, 6, 7, INKY).rect(x + w / 2 - 10, y + h + 8, 20, 2, INKY);
}
/** boş koltuğun sırtı, masaya itilmiş */
function chair(g: Plate, x: number, y: number, k = 1) {
  const C = '#1d2147',
    q = (n: number) => Math.round(n * k);
  g.poly(
    [
      [x + q(4), y],
      [x + q(30), y],
      [x + q(34), y + q(5)],
      [x + q(32), y + q(36)],
      [x + q(2), y + q(36)],
      [x, y + q(5)],
    ],
    C,
  );
  g.rect(x + q(4), y, q(26), 1, EDGE, 0.75).rect(x + q(32), y + q(5), 1, q(30), EDGE, 0.5);
  for (let v = q(8); v < q(32); v += 5) g.rect(x + q(5), y + v, q(24), 1, '#2c3366');
  g.rect(x + q(14), y + q(36), q(6), q(16), C)
    .rect(x + q(2), y + q(52), q(30), q(3), C)
    .rect(x + q(1), y + q(55), 3, 3, INKY)
    .rect(x + q(30), y + q(55), 3, 3, INKY);
}
/** uzun ortak masa: üstünde ekranlar, altında karanlık; (x, y) masa tablasının sol üstü */
function bench(g: Plate, x: number, y: number, w: number, on: number) {
  g.rect(x + 6, y + 6, w - 12, 46, '#171a38', 0.72);
  g.rect(x, y, w, 6, '#525c9c')
    .rect(x, y, w, 1, EDGE)
    .rect(x, y + 6, w, 2, INKY);
  for (const u of [x + 5, x + w - 9]) g.rect(u, y + 8, 4, 46, INKY).rect(u + 3, y + 8, 1, 46, '#5a66ac');
  const n = Math.floor((w - 8) / 58),
    gap = (w - n * 50) / (n + 1);
  for (let i = 0; i < n; i++) {
    const u = Math.round(x + gap + i * (50 + gap));
    // ekranın masaya düşen ışığı
    g.rect(u - 2, y + 1, 54, 4, GLOW, i === on ? 0.55 : 0.28);
    screen(g, u, y - 42, 50, 32, i === on);
  }
  for (let i = 0; i < n; i++) chair(g, Math.round(x + gap + i * (50 + gap)) + 8, y - 4);
}

export function haleStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    top = Math.max(18, floor - 566),
    hz = floor - 262,
    sill = floor - 212,
    base = floor - 172;
  // gök: mavi saat, ufukta ince gül kurusu
  g.ramp(top, sill, [
    [top, '#28336b'],
    [hz - 190, '#3f4f96'],
    [hz - 96, '#6f80c4'],
    [hz - 34, '#a9a6dc'],
    [hz - 4, '#e6bcd6'],
    [hz + 14, '#ffd9cf'],
  ]);
  g.oval(cx, hz - 76, 112, 112, '#c9cbff', 0.1).oval(cx, hz - 76, 84, 84, '#e6dcff', 0.14);
  for (const [x, y, n] of [
    [cx - 180, hz - 150, 90],
    [cx + 46, hz - 176, 120],
    [cx - 96, hz - 96, 70],
  ])
    g.rect(x, y, n, 2, '#c9cdf4', 0.35).rect(x + 14, y + 2, n - 30, 2, '#c9cdf4', 0.22);
  skyline(g, cx, sill, {
    seed: 17,
    lo: 40,
    hi: 118,
    wide: [14, 30],
    c: '#8a90cc',
    edge: '#d3b8dc',
  });
  skyline(g, cx, sill, {
    seed: 41,
    lo: 22,
    hi: 112,
    wide: [26, 50],
    c: '#4d589f',
    edge: '#8f97d6',
    lit: '#ffe2b8',
  });
  // doğramalar: figürün iki yanında, arkasında değil
  const step = 148;
  for (let x = cx - 74 - step * 5; x < w + 20; x += step)
    g.rect(x - 4, top, 8, sill - top, '#1b1f45')
      .rect(x + 3, top, 1, sill - top, EDGE, 0.8)
      .rect(x - 4, top, 1, sill - top, '#3b4486');
  g.rect(0, top + 64, w, 3, '#1b1f45').rect(0, top + 64, w, 1, EDGE, 0.55);
  // tavan: kapalı lambalar, kaçış figürün ardına
  g.ramp(0, top, [
    [0, '#10112a'],
    [Math.max(1, top), '#232850'],
  ]);
  const flee = (x: number, y: number) => cx + (x - cx) * (1 + (top - y) * 0.012);
  for (let i = -8; i <= 8; i++) {
    const a = cx + i * 74 + 14,
      b = a + 40;
    for (const [p, q] of [
      [0.12, 0.42],
      [0.62, 1.2],
    ]) {
      const y0 = top - top * p - 2,
        y1 = Math.max(-2, top - top * q);
      g.poly(
        [
          [flee(a, y0), y0],
          [flee(b, y0), y0],
          [flee(b, y1), y1],
          [flee(a, y1), y1],
        ],
        '#373f7c',
        0.75,
      );
      g.poly(
        [
          [flee(a, y0), y0 - 1],
          [flee(b, y0), y0 - 1],
          [flee(b, y0), y0],
          [flee(a, y0), y0],
        ],
        EDGE,
        0.6,
      );
    }
  }
  g.rect(0, top - 3, w, 5, INKY).rect(0, top + 1, w, 1, EDGE, 0.6);
  // pervaz ve cam altı
  g.rect(0, sill, w, base - sill, WALL)
    .rect(0, sill - 3, w, 5, '#5a66ac')
    .rect(0, sill - 3, w, 1, '#e8d6ee')
    .rect(0, base - 6, w, 6, '#1d2147');
  for (let x = cx - 74 - step * 5; x < w; x += step / 4) g.rect(x, sill + 8, 1, base - sill - 16, '#232850');
  // halı: karo derzleri, camdan düşen uzun ışık
  g.ramp(base, h, [
    [base, '#4b559a'],
    [floor, '#39427f'],
    [floor + 130, '#1e2350'],
  ]);
  const fan = (x: number, y: number) => cx + (x - cx) * (1 + (y - base) * 0.0056) - (y - base) * 0.2;
  for (let x = cx - 74 - step * 5; x < w + step * 3; x += step) {
    const q: Pt[] = [
      [fan(x + 12, base), base],
      [fan(x + step - 14, base), base],
      [fan(x + step - 14, h), h],
      [fan(x + 12, h), h],
    ];
    g.poly(q, '#a9b0ec', 0.3);
    g.poly(
      [
        [fan(x + 44, base), base],
        [fan(x + 92, base), base],
        [fan(x + 92, h), h],
        [fan(x + 44, h), h],
      ],
      '#ffd9e4',
      0.13,
    );
  }
  for (let y = base + 18, d = 14; y < h; y += d, d *= 1.36) g.rect(0, y, w, 1, '#2a316a', 0.6);
  // masa sıraları: solda (panelin arkasında sakin) ve sağda; figürün arkası boş
  bench(g, cx - 74 - 192, base + 30, 186, 1);
  const right = Math.max(132, Math.min(250, w - cx - 60));
  bench(g, cx + 62, base + 30, right, 0);
  // geniş ekranda sağ önde bir masa daha, kenarı ışık alır
  if (w - cx > 300) {
    const x = cx + 236,
      y = floor + 18 > h - 60 ? h - 74 : floor - 40;
    bench(g, x, y, w - x + 40, 1);
  }
  return g;
}
