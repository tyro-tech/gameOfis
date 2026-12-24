import { rng } from './stage-mahmut-scene';
import { Plate, type StageView } from './stage-scenes';

/**
 * Hallederiz Serkan'ın sahnesi: gündüz, konferans fuayesi (kayıt: `stage-look.ts`). Cam cephe ve şehir pusta (lacivert
 * blazerin arkası açık), sağda mavi tanıtım panosu (beyaz kartvizitin arkası koyu), figürün altında mavi halı (beyaz
 * ayakkabı okunur). Solda, panelin altında yalnız cam ve zemin. Panolarda yazı ve marka yok. Saf (DOM yok).
 */
const C = {
  steel: '#7d97c4',
  steelHi: '#f4f9ff',
  steelSh: '#51699c',
  white: '#f7fbff',
  mist: '#dcebfb',
  blue: '#4672cf',
  blueSh: '#2f4f9e',
  blueHi: '#86b0f7',
  navy: '#25386e',
  sun: '#ffd27a',
};
/** cam cephenin dışı: kuleler, basamak basamak pusa karışır */
function city(
  g: Plate,
  base: number,
  cx: number,
  lo: number,
  hi: number,
  wide: number,
  c: [string, string, string],
  seed: number,
) {
  const q = rng(seed);
  for (let x = -8; x < g.w;) {
    const w = wide * (0.7 + q() * 0.8),
      k = Math.abs(x + w / 2 - cx) < 74 ? 0.55 : 1,
      h = (lo + q() ** 1.4 * (hi - lo)) * k;
    g.rect(x, base - h, w, h, c[0]).rect(x + w - 3, base - h, 3, h, c[1]);
    for (let v = base - h + 6; v < base - 8; v += 8) g.rect(x + 4, v, w - 10, 2, c[2]);
    x += w + (q() < 0.4 ? 5 : 0);
  }
}
/** tavandan sarkan halka lamba */
function ring(g: Plate, x: number, y: number, r: number, top: number) {
  for (const u of [-0.7, 0.7]) g.rect(x + u * r, top, 1, y - top, C.steelSh);
  g.oval(x, y + 5, r + 16, r * 0.34 + 14, C.white, 0.16);
  const n = Math.ceil(r * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      u = x + Math.cos(a) * r,
      v = y + Math.sin(a) * r * 0.27;
    g.rect(u - 1, v - 3, 3, 4, C.steelSh).rect(u - 1, v + 1, 3, 3, '#fffdf0');
  }
}
/** ayaklı tanıtım panosu: soyut yükselen çubuklar ve daire; (x, y) sol alt */
type Tone = [base: string, sh: string, hi: string];
const BLUE: Tone = [C.blue, C.blueSh, C.blueHi],
  /** kolun ve kartın arkası: lacivertten ayrılan tek sıcak yüzey */
  CORAL: Tone = ['#dd7a62', '#b4544a', '#f4a98a'];
function banner(g: Plate, x: number, y: number, w: number, h: number, [base, sh, hi]: Tone) {
  g.oval(x + w / 2, y + 2, w * 0.62, 6, C.navy, 0.3);
  g.rect(x - 4, y - 6, w + 8, 7, C.steelSh).rect(x - 4, y - 6, w + 8, 1, C.steelHi);
  g.rect(x, y - h, w, h - 6, base);
  g.rect(x, y - h, 5, h - 6, sh).rect(x + w - 3, y - h, 3, h - 6, hi);
  g.rect(x - 2, y - h - 4, w + 4, 5, C.steel).rect(x - 2, y - h - 4, w + 4, 1, C.steelHi);
  // üstte iki halka, ortada yükselen çubuklar, altta dalga
  const r = w * 0.3;
  g.oval(x + w * 0.48, y - h * 0.8, r, r, sh).oval(x + w * 0.48, y - h * 0.8, r * 0.62, r * 0.62, base);
  g.oval(x + w * 0.72, y - h * 0.74, r * 0.42, r * 0.42, C.sun);
  for (let i = 0; i < 4; i++) {
    const b = w * 0.13,
      t = h * (0.12 + i * 0.065);
    g.rect(
      x + w * 0.16 + i * w * 0.185,
      y - h * 0.26 - t,
      b,
      t,
      i === 3 ? C.white : hi,
      i === 3 ? 0.95 : 0.75,
    );
  }
  for (let u = 0; u < w; u++) {
    const v = Math.sin((u / w) * 5 + 0.6) * h * 0.022;
    g.rect(x + u, y - h * 0.2 + v, 1, h * 0.2 - 6 - v, sh).rect(
      x + u,
      y - h * 0.13 + v * 0.8,
      1,
      h * 0.13 - 6 - v * 0.8,
      C.navy,
    );
  }
}
/** ayakta masa: beyaz streç örtü, üstünde iki fincan */
function bistro(g: Plate, x: number, y: number, k: number) {
  const R = 34 * k,
    H = 118 * k;
  g.oval(x, y, R * 0.9, 6 * k, C.navy, 0.35);
  for (let i = 0; i <= H; i++) {
    const t = i / H,
      r = R * (1 - 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.06)) ** 0.8) * (1 - t * 0.12);
    g.rect(x - r, y - H + i, r * 2, 1, '#e6eefb')
      .rect(x + r * 0.35, y - H + i, r * 0.65, 1, '#b3c5e6')
      .rect(x - r * 0.7, y - H + i, r * 0.24, 1, C.white)
      .rect(x + r - 1, y - H + i, 1, 1, C.blueHi);
  }
  g.oval(x, y - H, R, 7 * k, '#b3c5e6').oval(x, y - H - 1, R, 6 * k, C.white);
  for (const u of [-0.4, 0.3]) {
    const a = x + u * R,
      b = y - H - 2 * k;
    g.oval(a, b, 8 * k, 2.4 * k, '#9fb4da').rect(a - 5 * k, b - 7 * k, 10 * k, 7 * k, C.white);
    g.rect(a + 2 * k, b - 7 * k, 3 * k, 7 * k, '#c3d2ec').rect(a - 5 * k, b - 7 * k, 10 * k, 1, '#7a4a30');
  }
}
/** saksıda ince ağaç: yumuşak top yaprak */
function tree(g: Plate, x: number, y: number, k: number) {
  const q = rng(9);
  g.oval(x, y, 20 * k, 4 * k, C.navy, 0.3);
  g.rect(x - 1.5 * k, y - 96 * k, 3 * k, 80 * k, '#6b6f86');
  g.poly(
    [
      [x - 14 * k, y - 24 * k],
      [x + 14 * k, y - 24 * k],
      [x + 11 * k, y],
      [x - 11 * k, y],
    ],
    C.white,
  );
  g.poly(
    [
      [x + 4 * k, y - 24 * k],
      [x + 14 * k, y - 24 * k],
      [x + 11 * k, y],
      [x + 3 * k, y],
    ],
    '#b3c5e6',
  );
  for (const [n, r, c] of [
    [26, 11, '#2f7f80'],
    [18, 8, '#4fa58f'],
    [12, 4, '#a5d8a8'],
  ] as [number, number, string][])
    for (let i = 0; i < n; i++) {
      const a = q() * 6.28,
        d = Math.sqrt(q()) * 26 * k,
        o = r === 11 ? 0 : 5 * k;
      g.oval(
        x + Math.cos(a) * d + o,
        y - 112 * k + Math.sin(a) * d * 0.9 - o,
        r * k * (0.7 + q() * 0.5),
        r * k * (0.6 + q() * 0.4),
        c,
      );
    }
}
export function serkanStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    far = floor - 158,
    top = Math.max(8, floor - 640),
    vy = floor - 430;
  // camın dışı: gündüz göğü, ince bulut, şehir
  g.ramp(0, far, [
    [far - 520, '#6aa6ea'],
    [far - 330, '#9ccaf6'],
    [far - 150, '#d2e9fc'],
    [far, '#f3faff'],
  ]);
  for (const [x, y, n] of [
    [cx - 60, vy - 40, 120],
    [cx - 250, vy - 90, 150],
    [cx + 40, vy + 34, 96],
    [cx + 230, vy - 60, 140],
    [cx - 420, vy - 10, 130],
  ])
    g.oval(x, y, n * 0.5, 7, C.white, 0.6)
      .oval(x + n * 0.14, y - 6, n * 0.28, 8, C.white, 0.6)
      .oval(x - n * 0.2, y + 3, n * 0.3, 5, C.white, 0.45);
  city(g, far, cx, 60, 210, 30, ['#bcd8f4', '#e6f3ff', '#aecdef'], 21);
  city(g, far, cx, 30, 130, 44, ['#97bce8', '#cfe6fc', '#86aede'], 33);
  const q = rng(4);
  for (let x = -6; x < w; x += 15)
    g.oval(x, far - 5, 12, 10 + q() * 8, '#7fb0b8').oval(x + 3, far - 10, 7, 5, '#a9d0c4');
  // cam cephe: doğramalar figürün arkasına gelmez
  const step = 164,
    x0 = cx - step / 2;
  for (const x of [x0 - step * 1.35, x0 + step * 0.42, x0 + step * 1.7])
    g.poly(
      [
        [x + 90, top],
        [x + 124, top],
        [x + 124 - (far - top) * 0.36, far],
        [x + 90 - (far - top) * 0.36, far],
      ],
      C.white,
      0.2,
    );
  for (let x = x0 - step * 5; x < w + 10; x += step) {
    g.rect(x - 5, top, 10, far - top, C.steel)
      .rect(x - 5, top, 2, far - top, C.steelSh)
      .rect(x + 3, top, 2, far - top, C.steelHi);
    g.rect(x + step / 2 - 1, top, 2, far - 118 - top, C.steel, Math.abs(x + step / 2 - cx) < 4 ? 0 : 0.6);
  }
  for (const y of [far - 118, far - 376])
    g.rect(0, y, w, 4, C.steel)
      .rect(0, y, w, 1, C.steelHi)
      .rect(0, y + 4, w, 1, C.steelSh, 0.6);
  g.rect(0, far - 7, w, 9, C.steelSh).rect(0, far - 7, w, 2, C.steelHi);
  // tavan: beyaz paneller, gömme ışıklar
  g.ramp(0, top + 1, [
    [0, '#8fa9d6'],
    [top, '#c9dcf5'],
  ]);
  g.rect(0, top, w, 7, C.steelSh)
    .rect(0, top, w, 1, C.steelHi)
    .rect(0, top + 6, w, 1, C.navy, 0.5);
  for (let x = cx - 60 - 120 * 6; x < w; x += 120)
    g.oval(x, top - 16, 24, 5, C.white).oval(x, top - 16, 17, 3, '#fffbe6');
  // cilalı zemin
  g.ramp(far + 2, h, [
    [far + 2, '#eaf3fd'],
    [far + 80, '#bcd0ee'],
    [floor + 20, '#7d97c8'],
    [floor + 150, '#33477c'],
  ]);
  const ray = (u: number, y: number) => cx + ((u * (y - vy)) / (floor - vy)) * 1;
  // camın yansıması, ince derzler
  for (let x = x0 - step * 4; x < w + step * 2; x += step) {
    const a = ((x + 14 - cx) * (floor - vy)) / (far - vy),
      b = ((x + step - 14 - cx) * (floor - vy)) / (far - vy);
    g.poly(
      [
        [ray(a, far + 2), far + 2],
        [ray(b, far + 2), far + 2],
        [ray(b, h), h],
        [ray(a, h), h],
      ],
      C.white,
      0.16,
    );
  }
  for (let k = 0.66; k < 2.4; k *= 1.16) {
    const y = vy + (floor - vy) * k;
    if (y > far + 6 && y < h) g.rect(0, y, w, 1, '#6d87bb', 0.5).rect(0, y + 1, w, 1, C.white, 0.3);
  }
  // halı: kapıdan bize, beyaz ayakkabının altı koyu kalır
  const rug = (e: number, c: string, a = 1) =>
    g.poly(
      [
        [ray(-e, far + 4), far + 4],
        [ray(e, far + 4), far + 4],
        [ray(e, h), h],
        [ray(-e, h), h],
      ],
      c,
      a,
    );
  rug(138, C.navy);
  rug(133, C.blueHi);
  rug(128, C.blueSh);
  for (let y = far + 5; y < h; y++) {
    const t = Math.max(0, Math.min(1, (y - far) / 210)),
      e = (118 * (y - vy)) / (floor - vy);
    g.rect(cx - e, y, e * 2, 1, C.blue, 0.75 * (1 - t));
    if (y > floor) g.rect(cx - e * 1.17, y, e * 2.34, 1, '#1b2a57', Math.min(0.6, (y - floor) / 200));
  }
  // solda uzak pano ve masa (panelin altında), sağda yakın pano: kartın arkası
  tree(g, cx - 306, far + 40, 1);
  banner(g, cx - 262, far + 34, 60, 214, BLUE);
  bistro(g, cx - 158, far + 74, 0.9);
  banner(g, Math.min(cx + 66, w - 52), far + 46, 92, 356, CORAL);
  if (w - cx > 230) {
    bistro(g, cx + 226, far + 92, 1.1);
    tree(g, cx + 306, far + 46, 1.2);
  }
  ring(g, cx - 80, top + 40, 38, top);
  ring(g, cx + 78, top + 30, 25, top);
  if (w > 700) ring(g, cx - 290, top + 40, 40, top);
  return g;
}
