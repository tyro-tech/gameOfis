import type { Pt } from './cel';
import { Plate, type StageView } from './stage-scenes';

/**
 * Murat Bey'in sahnesi: çay ocağı (kayıt: `stage-look.ts`). Sarkıt lambanın ışığı fayansa ve tezgâha düşer,
 * çaydanlıktan buhar kalkar. Işığın öbür yanı ayrı bir hikâye: gölgesi duvarda kendinden büyük, arkadaki aralık kapının
 * loşunda sırtı dönük yüksek bir koltuk seçilir, kapının üstünde katın bütün anahtarları asılı. Hiçbiri yazıyla
 * söylenmez. Saf (DOM yok).
 */
const DARK = '#14160f',
  WOOD = '#4a2f1e',
  WOOD_HI = '#8a5a34',
  WARM = '#ffd98c',
  CORAL = '#ff9a7a',
  STEEL = '#b9b8a4',
  STEEL_SH = '#6d6e5c';
const rng = (s: number) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};
/** ince belli bardak (7×11): boş ya da dolu */
function tea(g: Plate, x: number, y: number, full = false) {
  const W = [3, 3, 3, 2, 2, 2, 3, 3, 3, 3, 2];
  W.forEach((r, i) => {
    const v = y - 11 + i;
    g.rect(x - r, v, r * 2 + 1, 1, full && i > 1 ? '#c8421e' : '#c9d2bc', full ? 1 : 0.55);
    g.dot(x - r, v, '#ffffff', 0.7);
  });
  g.rect(x - 2, y - 1, 5, 1, '#e9e6cf');
}
/** çift katlı demlik; (x, y) altının ortası */
function pots(g: Plate, x: number, y: number, k = 1) {
  const q = (n: number) => Math.round(n * k),
    body = (cy: number, rx: number, ry: number, c: string, hi: string, sh: string) =>
      g
        .oval(x, cy, rx + 1, ry + 1, DARK)
        .oval(x, cy, rx, ry, c)
        .oval(x + rx * 0.4, cy + ry * 0.2, rx * 0.55, ry * 0.7, sh)
        .oval(x - rx * 0.45, cy - ry * 0.35, rx * 0.24, ry * 0.3, hi);
  // alt demlik: çelik; kulp sağda, ağız solda
  g.poly(
    [
      [x - q(20), y - q(18)],
      [x - q(36), y - q(30)],
      [x - q(32), y - q(32)],
      [x - q(16), y - q(24)],
    ],
    STEEL_SH,
  );
  g.oval(x + q(24), y - q(16), q(9), q(10), DARK).oval(x + q(24), y - q(16), q(5), q(6), '#8a7a48');
  body(y - q(15), q(24), q(15), STEEL, '#fff6d8', STEEL_SH);
  g.rect(x - q(14), y - q(31), q(28), q(3), DARK);
  // üst demlik: kırmızı emaye
  g.oval(x + q(18), y - q(43), q(7), q(8), DARK).oval(x + q(18), y - q(43), q(3), q(4), '#8a7a48');
  body(y - q(42), q(17), q(12), '#c23a30', '#ff9a7a', '#7d1d22');
  g.rect(x - q(9), y - q(56), q(18), q(3), DARK).oval(x, y - q(58), q(3), q(3), '#c23a30');
}
/** buhar: açık, yarı saydam, yukarı doğru genişleyip dağılır */
function vapor(g: Plate, x: number, y: number, len: number, s: number, r0 = 3) {
  for (let i = 0; i < len; i++) {
    const t = i / len,
      u = x + Math.sin(t * 6.2 + s) * (5 + t * 16) + t * 26,
      r = r0 + t * 9;
    for (let q = -r; q <= r; q++) g.dot(u + q, y - i, '#fff3d0', 0.2 * (1 - t) * (1 - Math.abs(q) / (r + 1)));
  }
}
export function muratStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    base = floor - 146,
    top = Math.max(0, floor - 640),
    /** lamba: panel ile baş arasındaki boşlukta, tezgâhın üstünde */
    lx = cx - 64,
    ly = Math.max(36, floor - 596);
  // duvar: zeytin fayans, üstte boya
  g.ramp(0, base, [
    [Math.min(-1, floor - 760), '#1b2017'],
    [floor - 520, '#4d5534'],
    [floor - 360, '#6d6f40'],
    [base, '#4a4e30'],
  ]);
  const TILE = 22,
    tl = floor - 436,
    r = rng(23);
  for (let y = tl, j = 0; y < base; y += TILE, j++)
    for (let x = cx - 900 + (j % 2) * 11; x < w; x += TILE * 2) {
      if (x + TILE * 2 < 0) continue;
      const q = r();
      if (q < 0.16) g.rect(x + 1, y + 1, TILE * 2 - 1, TILE - 1, q < 0.08 ? '#8b8a50' : '#3f4529', 0.35);
      g.rect(x, y, TILE * 2, 1, '#2f3420', 0.6)
        .rect(x, y, 1, TILE, '#2f3420', 0.6)
        .rect(x + 2, y + 2, 12, 1, '#c9bf7a', 0.4);
    }
  g.rect(0, tl - 6, w, 6, WOOD).rect(0, tl - 6, w, 1, WOOD_HI);
  // lambanın ışığı: ince basamaklı halkalar
  for (const n of [262, 226, 192, 160, 130, 102, 76, 52]) g.oval(lx, ly + 62, n, n * 0.94, '#ffc45e', 0.056);
  // gölgesi: ocağın alevi solda ve alçakta, gölge sağa ve yukarı büyür; tepsisiz, dimdik
  const S = 1.42,
    P = (u: number, y: number): Pt => [cx + 26 + u * S, floor - 146 - y * S],
    side: Pt[] = [
      [64, 0],
      [66, 150],
      [66, 204],
      [60, 224],
      [44, 236],
      [22, 244],
      [16, 252],
      [16, 266],
      [25, 276],
      [30, 290],
      [32, 308],
      [31, 326],
      [25, 342],
      [14, 351],
      [0, 354],
    ];
  g.poly(
    [
      ...side.map(([u, y]) => P(u, y)),
      ...side
        .slice(0, -1)
        .reverse()
        .map(([u, y]) => P(-u, y)),
    ],
    '#12160d',
    0.5,
  );

  // aralık kapı: içerisi loş; en dipte sırtı dönük yüksek koltuk, kenarında ince ışık
  const dx = cx + 36,
    dw = 116,
    dt = floor - 450,
    dh = base + 4 - dt;
  g.rect(dx - 8, dt - 9, dw + 16, dh + 9, DARK)
    .rect(dx - 7, dt - 8, dw + 14, dh + 8, WOOD)
    .rect(dx - 7, dt - 8, dw + 14, 1, WOOD_HI)
    .rect(dx - 7, dt - 8, 1, dh + 8, WOOD_HI);
  g.ramp(
    dt,
    dt + dh,
    [
      [dt, '#0d0b0b'],
      [dt + dh * 0.42, '#241213'],
      [dt + dh * 0.74, '#6b2a20'],
      [dt + dh, '#8a3a28'],
    ],
    7,
    dx,
    Math.min(w, dx + dw),
  );
  // içeride kapalı perdenin arasından tek dik ışık, yerde izi
  g.rect(dx + dw - 26, dt + 26, 5, dh * 0.56, '#a8472f', 0.8).rect(
    dx + dw - 24,
    dt + 26,
    1,
    dh * 0.56,
    CORAL,
    0.9,
  );
  g.rect(dx, base - 34, dw, 1, '#2a1212').rect(dx, base - 33, dw, 37, '#3a1712', 0.45);
  // koltuk: sırtı bize dönük, boş mu dolu mu belli değil
  const kx = dx + 32,
    ky = base - 128,
    K = '#0a0808';
  g.oval(kx + 21, base - 8, 30, 5, K, 0.5);
  g.poly(
    [
      [kx + 7, ky],
      [kx + 35, ky],
      [kx + 41, ky + 7],
      [kx + 43, ky + 74],
      [kx - 1, ky + 74],
      [kx + 1, ky + 7],
    ],
    K,
  );
  g.rect(kx - 7, ky + 50, 56, 30, K)
    .rect(kx + 18, ky + 80, 6, 34, K)
    .rect(kx + 1, ky + 112, 40, 4, K)
    .rect(kx, ky + 115, 4, 4, K)
    .rect(kx + 38, ky + 115, 4, 4, K);
  g.rect(kx + 8, ky, 27, 1, CORAL, 0.9)
    .rect(kx + 41, ky + 8, 1, 42, CORAL, 0.95)
    .rect(kx + 42, ky + 50, 7, 1, CORAL, 0.95)
    .rect(kx + 48, ky + 51, 1, 28, CORAL, 0.7);
  for (const [a, b] of [
    [13, 18],
    [28, 18],
    [20, 28],
    [13, 38],
    [28, 38],
  ])
    g.rect(kx + a, ky + b, 2, 2, '#4a1f1a');
  // kapı kanadı: içeri açık, sağ kenarda dar
  g.poly(
    [
      [dx + dw, dt],
      [dx + dw - 17, dt + 10],
      [dx + dw - 17, dt + dh - 12],
      [dx + dw, dt + dh],
    ],
    '#3a2416',
  );
  g.rect(dx + dw - 18, dt + 10, 1, dh - 22, WOOD_HI).rect(dx + dw - 15, dt + dh * 0.54, 3, 9, '#e0b45a');
  // kapının üstünde anahtar tablası: bütün katın anahtarları
  const bx = cx + 58,
    by = Math.max(60, floor - 556);
  g.rect(bx - 1, by - 1, 58, 58, DARK)
    .rect(bx, by, 56, 56, WOOD)
    .rect(bx, by, 56, 1, WOOD_HI);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++) {
      const x = bx + 5 + i * 9,
        y = by + 6 + j * 17;
      g.rect(x, y, 2, 1, '#e8d6a0');
      if ((i * 5 + j * 3) % 11 === 4) continue;
      const c = (i + j) % 3 ? '#e0b45a' : '#c9ccb4';
      g.rect(x - 1, y + 2, 4, 4, c)
        .rect(x, y + 3, 2, 1, WOOD)
        .rect(x, y + 6, 2, 5, c);
      g.rect(x + 2, y + 8, 1, 1, c).rect(x + 2, y + 10, 1, 1, c);
    }

  // raf: bardaklar dizili
  const shelf = (x: number, y: number, n: number, full = -1) => {
    g.rect(x, y, n * 13 + 8, 4, WOOD)
      .rect(x, y, n * 13 + 8, 1, WARM, 0.8)
      .rect(x, y + 4, n * 13 + 8, 3, DARK, 0.4);
    for (let i = 0; i < n; i++) tea(g, x + 10 + i * 13, y, i === full);
  };
  shelf(cx - 282, floor - 352, 12);
  shelf(cx - 282, floor - 312, 12, 4);
  // tezgâh: çelik üst, ahşap dolap
  const ct = floor - 236,
    ce = cx - 46;
  g.rect(-1, ct, ce + 1, base + 6 - ct, WOOD);
  for (let x = ce - 62; x > -70; x -= 62)
    g.rect(x + 4, ct + 18, 54, base - ct - 24, '#5d3b25')
      .rect(x + 4, ct + 18, 54, 1, WOOD_HI)
      .rect(x + 4, ct + 18, 1, base - ct - 24, WOOD_HI)
      .rect(x + 48, ct + 40, 3, 12, '#e0b45a');
  g.rect(-1, ct - 6, ce + 7, 8, STEEL)
    .rect(-1, ct - 6, ce + 7, 2, '#fff3cf')
    .rect(-1, ct + 2, ce + 7, 4, DARK, 0.6);
  g.rect(ce, ct + 2, 1, base - ct, WOOD_HI);
  // ocak: iki göz, mavi alev; demlikler ve tepside hazır bardaklar
  for (const [x, k] of [
    [cx - 138, 1],
    [cx - 218, 0.86],
  ]) {
    g.rect(x - 30, ct - 11, 60, 6, DARK);
    for (let i = -3; i <= 3; i++)
      g.rect(x + i * 6 - 1, ct - 13 - (i & 1), 2, 4, i & 1 ? '#8fd0ff' : '#4a8fe0');
    pots(g, x, ct - 13, k);
  }
  for (let i = 0; i < 2; i++) tea(g, cx - 84 + i * 13, ct - 7, true);
  vapor(g, cx - 172, ct - 44, 210, 0.4);
  vapor(g, cx - 136, ct - 74, 260, 2.2, 4);

  // sarkıt lamba
  g.rect(lx, 0, 1, ly, DARK);
  g.poly(
    [
      [lx - 6, ly - 12],
      [lx + 7, ly - 12],
      [lx + 27, ly + 8],
      [lx - 26, ly + 8],
    ],
    '#2b3a26',
  );
  g.poly(
    [
      [lx - 6, ly - 12],
      [lx - 1, ly - 12],
      [lx - 12, ly + 8],
      [lx - 26, ly + 8],
    ],
    '#6f8450',
  );
  g.rect(lx - 26, ly + 8, 53, 2, DARK)
    .oval(lx, ly + 11, 9, 5, '#fff6d8')
    .oval(lx, ly + 10, 14, 7, WARM, 0.4);

  // zemin: eskimiş karo, figüre doğru açılır
  g.ramp(base + 4, h, [
    [base + 4, '#6b6a42'],
    [floor, '#4e5034'],
    [floor + 150, '#23261a'],
  ]);
  const hz = floor - 300,
    fan = (u: number, y: number) => cx + (u * (y - hz)) / 300;
  let y0 = base + 4;
  for (let j = 0, d = 15; y0 < h; j++, y0 += d, d *= 1.24) {
    for (let i = -16; i < 16; i++)
      if ((i + j) & 1) {
        const a = i * 48 + 24,
          y1 = Math.min(h, y0 + d);
        g.poly(
          [
            [fan(a, y0), y0],
            [fan(a + 48, y0), y0],
            [fan(a + 48, y1), y1],
            [fan(a, y1), y1],
          ],
          '#b9a964',
          0.42,
        );
      }
    g.rect(0, y0, w, 1, '#23261a', 0.5);
  }
  // lambanın zemindeki lekesi ve kapıdan sızan kızıl
  g.oval(cx - 30, floor + 6, 190, 44, WARM, 0.12).oval(cx - 20, floor + 4, 120, 26, WARM, 0.12);
  g.poly(
    [
      [dx + 6, base + 4],
      [dx + dw - 20, base + 4],
      [dx + dw + 34, floor + 70],
      [dx + 34, floor + 70],
    ],
    '#ff7a52',
    0.2,
  );
  g.rect(0, base, dx - 8, 5, DARK)
    .rect(dx + dw + 8, base, w, 5, DARK)
    .rect(0, base, dx - 8, 1, WOOD_HI);

  // sağda yer varsa (PC): çay sandıkları ve üst üste tepsiler
  if (w - cx > 220) {
    const sx = dx + dw + 34;
    shelf(sx - 6, floor - 352, Math.max(4, Math.min(12, Math.floor((w - sx) / 13) - 1)));
    for (const [x, y, n, m, c] of [
      [sx, base + 6, 78, 58, '#7a4d2c'],
      [sx + 86, base + 6, 66, 44, '#8f5c34'],
      [sx + 10, base - 52, 60, 40, '#6a4227'],
    ] as [number, number, number, number, string][]) {
      g.rect(x - 1, y - m - 1, n + 2, m + 2, DARK)
        .rect(x, y - m, n, m, c)
        .rect(x, y - m, n, 2, '#c08a52');
      g.rect(x, y - m * 0.62, n, 2, '#4a2f1e')
        .rect(x, y - m * 0.3, n, 2, '#4a2f1e')
        .rect(x + 5, y - m, 4, m, '#4a2f1e');
      g.rect(x + n - 9, y - m, 4, m, '#4a2f1e');
    }
    for (let i = 0; i < 5; i++)
      g.oval(sx + 118, base - 42 - i * 5, 30, 4, DARK).oval(
        sx + 118,
        base - 43 - i * 5,
        29,
        3,
        i === 4 ? '#e9e6cf' : STEEL,
      );
  }
  g.rect(0, 0, w, top > 0 ? 3 : 0, DARK);
  return g;
}
