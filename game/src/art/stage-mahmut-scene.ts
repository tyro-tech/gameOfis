import type { Pt } from './cel';
import { Plate, type StageView } from './stage-scenes';

/**
 * EYT Mahmut'un sahnesi: sabah güneşinde çay bahçesi (kayıt: `stage-look.ts`). Üç katman: pusun içinde şehir, çınar ve
 * çit (gömleğin arkasında koyu yeşil), güneşli taş zemin (pantolonun arkasında açık). Işık sağ arkadan; solda, panelin
 * altında yalnız çit ve zemin. Renk yeşil + kehribar. Yazı ve marka yok. Saf (DOM yok).
 */
export const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** yaprak kütlesi: koyu gövde, üstte ve sağda açılan kümeler, en üstte tek tek yaprak */
export function foliage(
  g: Plate,
  [cx, cy]: Pt,
  [rx, ry]: Pt,
  c: [string, string, string],
  seed: number,
  n: number,
  r = 9,
) {
  const q = rng(seed),
    at = (): Pt => {
      const a = q() * Math.PI * 2,
        d = Math.sqrt(q());
      return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry];
    };
  g.oval(cx, cy, rx * 0.92, ry * 0.9, c[0]);
  for (let i = 0; i < n; i++) {
    const [x, y] = at();
    g.oval(x, y, r * (0.8 + q() * 0.7), r * (0.7 + q() * 0.5), c[0]);
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = at();
    if ((x - cx) / rx - (y - cy) / ry > -0.5)
      g.oval(x + 2, y - 4, r * (0.5 + q() * 0.5), r * (0.35 + q() * 0.35), c[1]);
  }
  for (let i = 0; i < n * 1.6; i++) {
    const [x, y] = at();
    if ((x - cx) / rx - (y - cy) / ry > 0.1)
      g.rect(x, y - 5, 3 + q() * 3, 2, c[2]).rect(x + 1, y - 6, 2, 1, c[2]);
  }
}
/** uzak kuleler, pusta */
function skyline(g: Plate, base: number, cx: number) {
  const q = rng(17);
  for (let x = -6; x < g.w;) {
    const w = 14 + q() * 22,
      near = Math.abs(x + w / 2 - cx) < 66 ? 0.5 : 1,
      h = (30 + q() ** 1.5 * 92) * near;
    g.rect(x, base - h, w, h, '#b9c58f').rect(x + w - 2, base - h, 2, h, '#e8dc9c');
    x += w + (q() < 0.3 ? 6 : 0);
  }
}
/** ince belli bardak, tabağıyla: (x, y) tabağın ortası */
function tea(g: Plate, x: number, y: number) {
  g.oval(x, y, 10, 3, '#8a4a30')
    .oval(x, y - 1, 10, 3, '#f7f1df')
    .oval(x, y - 1, 6, 1.6, '#c95040');
  const W = [5, 5, 4.4, 4, 3.4, 3.2, 3.2, 3.6, 4.2, 4.6, 4.8, 4.6, 4];
  W.forEach((r, i) => {
    const v = y - 15 + i;
    g.rect(x - r, v, r * 2, 1, i < 2 ? '#f3efe0' : '#c2461c');
    if (i > 1) g.rect(x - r + 1, v, 2, 1, '#f08a3a').rect(x + r - 1, v, 1, 1, '#ffd27a');
  });
}
/** kareli örtülü masa: (x, y) örtünün ön üst kenarının ortası */
function table(g: Plate, x: number, y: number, w: number) {
  const h = w * 0.34;
  g.oval(x, y + 62, w * 0.5, 7, '#33421f', 0.45);
  for (const u of [-0.31, 0.28])
    g.rect(x + w * u, y + 18, 5, 44, '#5d3c22').rect(x + w * u + 4, y + 18, 1, 44, '#d59a4a');
  const top = (u: number, v: number): Pt => [
    x + (u - 0.5) * w * (0.86 + v * 0.14),
    y - h * 0.5 + v * h * 0.5,
  ];
  g.poly([top(0, 0), top(1, 0), top(1, 1), top(0, 1)], '#f4ead0');
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 3; j++)
      if ((i + j) % 2)
        g.poly(
          [
            top(i / 8, j / 3),
            top((i + 1) / 8, j / 3),
            top((i + 1) / 8, (j + 1) / 3),
            top(i / 8, (j + 1) / 3),
          ],
          '#c8503f',
        );
  // sarkan etek
  g.rect(x - w / 2, y, w, 18, '#d9c9a4');
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++)
      if ((i + j) % 2) g.rect(x - w / 2 + (i * w) / 8, y + j * 9, w / 8, 9, '#9a3a34');
  g.rect(x - w / 2, y, w, 1, '#fffbe8').rect(x + w / 2 - 1, y, 1, 18, '#ffd27a');
  tea(g, x - w * 0.16, y - h * 0.2);
}
/** ahşap iskemle, yandan ve arkadan: (x, y) ön ayağın dibi */
function chair(g: Plate, x: number, y: number, s: 1 | -1) {
  const D = '#6b4425',
    E = '#d59a4a',
    b = (u: number, v: number, w: number, h: number) => g.rect(s > 0 ? x + u : x - u - w, y + v, w, h, D);
  g.oval(x + 13 * s, y, 20, 4, '#33421f', 0.4);
  b(0, -30, 4, 30);
  b(24, -30, 4, 30);
  b(24, -66, 4, 38);
  b(-2, -34, 31, 5);
  for (const v of [-64, -54, -44]) b(10, v, 16, 4);
  b(9, -66, 3, 34);
  b(2, -16, 24, 3);
  g.rect(s > 0 ? x - 2 : x - 29, y - 35, 31, 1, E).rect(s > 0 ? x + 27 : x - 25, y - 66, 1, 66, E);
}
/** ampul dizisi: iki ucun arası sarkar */
function bulbs(g: Plate, a: Pt, b: Pt, sag: number) {
  const n = Math.round((b[0] - a[0]) / 34),
    at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * sag * t * (1 - t)];
  for (let x = a[0]; x < b[0]; x++) g.dot(...at((x - a[0]) / (b[0] - a[0])), '#22331f');
  for (let i = 1; i < n; i++) {
    const [x, y] = at(i / n);
    g.rect(x - 1, y, 3, 3, '#22331f')
      .oval(x + 0.5, y + 7, 9, 9, '#ffe9a0', 0.16)
      .oval(x + 0.5, y + 6, 4, 4.4, '#ffd978')
      .rect(x - 1, y + 4, 2, 2, '#fffbe0');
  }
}
export function mahmutStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - 236,
    yard = floor - 178;
  // gök: sabah pusu, güneş sağ arkada
  g.ramp(0, hz + 10, [
    [hz - 440, '#5f9a86'],
    [hz - 300, '#9cc08c'],
    [hz - 170, '#e2d692'],
    [hz - 60, '#ffe9ae'],
    [hz + 10, '#fff3c8'],
  ]);
  const sun: Pt = [cx + 78, hz - 214];
  g.oval(...sun, 96, 96, '#fff0b0', 0.35).oval(...sun, 62, 62, '#fff8d4', 0.6);
  skyline(g, hz - 36, cx);
  // arkadaki ağaçlar, sonra gövdenin arkasına gelen koyu çit
  for (const [x, y, rx, ry, s] of [
    [cx - 250, hz - 60, 86, 74, 3],
    [cx - 122, hz - 44, 74, 62, 5],
    [cx + 158, hz - 52, 84, 70, 7],
    [cx + 300, hz - 66, 92, 80, 9],
  ])
    if (x - rx < w && x + rx > 0) foliage(g, [x, y], [rx, ry], ['#6f9a55', '#93b65f', '#d8dc84'], s, 34, 11);
  for (let x = cx - 88 - 150 * 3, i = 0; x < w + 90; x += 74, i++)
    foliage(g, [x, hz - 4 - (i % 3) * 9], [66, 62], ['#2f5f42', '#457a48', '#8fb35a'], 40 + i, 26, 10);
  g.rect(0, hz + 10, w, yard - hz - 10, '#264c38');
  const dash = rng(12);
  for (let x = 0; x < w; x += 6)
    g.rect(x, hz + 6 + dash() * 26, 3 + dash() * 4, 2, dash() < 0.7 ? '#356340' : '#4d7d45');
  // zemin: güneşli taş, öne doğru gölgeye iner
  g.ramp(yard, h, [
    [yard, '#f1d693'],
    [yard + 70, '#cfae6e'],
    [floor + 20, '#8f8450'],
    [floor + 150, '#3d4d30'],
  ]);
  g.rect(0, yard, w, 2, '#fff0bd')
    .rect(0, yard - 5, w, 5, '#6d5c37')
    .rect(0, yard - 6, w, 1, '#e9c777');
  for (let y = yard + 16, d = 13, i = 0; y < h; i++, y += d, d *= 1.34) {
    g.rect(0, y, w, 1, '#7d6a3c', 0.6).rect(0, y + 1, w, 1, '#ffe9ae', 0.28);
    for (let u = -9; u < 10; u++) {
      const s = 1 + (y - yard) * 0.006,
        x = cx + (u + (i % 2) * 0.5) * 52 * s;
      for (let q = 0; q < d; q++) g.dot(x + ((x - cx) * 0.006 * q) / s, y + q, '#7d6a3c', 0.6);
    }
  }
  // yaprakların arasından düşen ışık: gölge ve ışık lekeleri, figürün ayağına doğru seyrek
  const q = rng(88);
  for (let i = 0; i < 46; i++) {
    const y = yard + 14 + q() ** 1.3 * (h - yard - 20),
      k = 1 + (y - yard) * 0.007,
      x = q() * w;
    // öne geldikçe ışık söner: başlama düğmesinin altı sakin kalır
    const far = Math.max(0, 1 - Math.max(0, y - floor + 10) / 70);
    g.oval(
      x,
      y,
      (8 + q() * 11) * k,
      (2.2 + q() * 1.6) * k,
      i % 3 ? '#4d5a30' : '#fff0b4',
      i % 3 ? 0.24 : 0.36 * far,
    );
  }
  // solda uzak masa (panelin altında kalır, PC'de açıkta), sağda yakın masa ve iskemle
  chair(g, cx - 206, floor - 74, -1);
  table(g, cx - 160, floor - 124, 78);
  const tx = Math.min(cx + 122, w - 30);
  // çınarın gövdesi: masanın arkasında, kabuk lekeli
  const px = Math.min(cx + 104, w - 44),
    pw = 52;
  g.oval(px + pw / 2, floor - 130, 46, 8, '#33421f', 0.45);
  for (let y = 0; y < floor - 130; y++) {
    const t = y / (floor - 130),
      e = 9 * Math.max(0, t - 0.86) * 7 + 5 * Math.max(0, 0.3 - t),
      s = Math.sin(y * 0.021) * 3;
    g.rect(px - e + s, y, pw + e * 2, 1, '#6d6242')
      .rect(px - e + s, y, 13, 1, '#4d4a34')
      .rect(px + pw + e + s - 5, y, 3, 1, '#a88f58')
      .rect(px + pw + e + s - 2, y, 2, 1, '#ffc970');
  }
  // kabuk: dökülen pullar, dikine uzun lekeler ve ince çatlaklar
  const b = rng(5);
  for (let i = 0; i < 34; i++) {
    const y = b() * (floor - 180),
      x = px + 14 + b() * (pw - 26),
      n = 8 + b() * 16,
      c = i % 3 === 0 ? '#a3945f' : i % 3 === 1 ? '#847850' : '#5a543b';
    g.poly(
      [
        [x, y],
        [x + 4 + b() * 4, y - n * 0.6],
        [x + 8 + b() * 4, y + 2],
        [x + 5, y + n],
        [x + 1, y + n * 0.7],
      ],
      c,
    );
    if (i % 3 === 2) g.rect(x + 2, y + n * 0.4, 1, n, '#474330');
  }
  table(g, tx + 16, floor - 78, 96);
  if (w - cx > 220) chair(g, tx + 74, floor - 26, 1);
  // üstte çınarın dalları
  const c: [string, string, string] = ['#2b5a3e', '#4c8248', '#b9cc62'];
  for (const [x, y, rx, ry, s] of [
    [cx + 120, 6, 132, 58, 61],
    [cx - 40, -14, 108, 48, 62],
    [cx - 196, -4, 116, 56, 63],
    [cx + 300, 18, 130, 74, 64],
    [cx - 380, 10, 120, 70, 65],
  ])
    if (x - rx < w && x + rx > 0) foliage(g, [x, y], [rx, ry], c, s, 44, 10);
  bulbs(g, [Math.max(-20, cx - 420), 92], [px + 8, 104], 26);
  // sağ arkadan inen iki ışık huzmesi
  for (const [x, n] of [
    [cx + 40, 34],
    [cx - 70, 22],
  ])
    g.poly(
      [
        [x + 90, 0],
        [x + 90 + n, 0],
        [x + 90 + n - yard * 0.46, yard],
        [x + 90 - yard * 0.46, yard],
      ],
      '#fff3c0',
      0.1,
    );
  return g;
}
