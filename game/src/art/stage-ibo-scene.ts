import type { Pt } from './cel';
import { rng } from './stage-mahmut-scene';
import { Plate, type StageView } from './stage-scenes';

/**
 * Demirbaş İbrahim'in sahnesi: sunucu odası (kayıt: `stage-look.ts`). Ortada uzaklaşan koridor ve dibinde soğuk ışık
 * (figürün arkası sakin), iki yanda dolaplar; ışıklar nane yeşili, tek sıcak renk kehribar kablolar. Solda, panelin
 * altında yalnız koyu dolap yüzleri. Yazı ve marka yok. Saf (DOM yok).
 */
const C = {
  dark: '#0c1118',
  wall: '#141c28',
  door: '#1c2736',
  edge: '#33455c',
  slot: '#0f1620',
  unit: '#26344a',
  unitHi: '#3f5470',
  led: '#5be0a3',
  ledLo: '#23775a',
  amber: '#ffb347',
  cable: '#e0862a',
  cableSh: '#9a531c',
  blue: '#4aa3c8',
  mist: '#8fd8d0',
};
/** bize dönük dolap: çerçeve, raf sıraları, ışıklar, havalandırma */
function rack(g: Plate, x: number, y: number, w: number, h: number, seed: number, dim = 0) {
  const q = rng(seed),
    lit = (p: number) => q() < p * (1 - dim);
  g.rect(x, y, w, h, C.dark)
    .rect(x + 2, y + 2, w - 4, h - 4, C.door)
    .rect(x + 2, y + 2, 1, h - 4, C.edge)
    .rect(x + 6, y + 6, w - 12, h - 16, C.slot);
  for (let v = y + 9; v < y + h - 24;) {
    const n = [10, 10, 16, 22][Math.floor(q() * 4)];
    g.rect(x + 8, v, w - 16, n - 2, C.unit).rect(x + 8, v, w - 16, 1, C.unitHi);
    if (n === 10) {
      // ince sunucu: solda delikli yüz, sağda ışık sırası
      for (let u = x + 12; u < x + w * 0.55; u += 4) g.rect(u, v + 4, 2, 2, C.slot);
      for (let u = x + w - 13, i = 0; i < 4 && u > x + w * 0.6; u -= 6, i++)
        g.rect(u, v + 4, 3, 2, lit(0.75) ? C.led : lit(0.2) ? C.amber : C.ledLo);
    } else if (n === 16) {
      // disk yuvaları
      for (let u = x + 11; u < x + w - 16; u += 10) {
        g.rect(u, v + 3, 8, 9, C.slot).rect(u + 1, v + 4, 6, 1, C.unitHi);
        g.rect(u + 5, v + 9, 2, 2, lit(0.7) ? C.led : C.ledLo);
      }
    } else {
      // bağlantı paneli: iki sıra giriş, birkaç kısa kablo
      for (const r of [4, 12]) for (let u = x + 12; u < x + w - 14; u += 7) g.rect(u, v + r, 5, 4, C.slot);
      for (let i = 0; i < 4; i++) {
        const u = x + 13 + Math.floor(q() * ((w - 30) / 7)) * 7,
          c = i % 2 ? C.blue : C.cable,
          L = 7 + q() * 8;
        g.rect(u, v + 5, 3, 3, c).rect(u + 1, v + 8, 2, L, c);
      }
    }
    v += n;
  }
  g.rect(x + 2, y + h - 12, w - 4, 1, C.edge);
}
/** koridor duvarı: bakış noktasına kaçan dolap yüzleri. `s` = −1 sol, 1 sağ */
function aisle(g: Plate, s: 1 | -1, vp: Pt, near: number, far: number, top: number, floor: number) {
  // u: bakış noktasından uzaklık; duvarın üstü ve altı oraya kaçar
  const yT = (u: number) => vp[1] - ((vp[1] - top) * u) / near,
    yB = (u: number) => vp[1] + ((floor - vp[1]) * u) / near,
    cut: number[] = [];
  for (let u = near; u > far; u *= 0.76) cut.push(u);
  cut.push(far);
  cut.slice(1).forEach((b, i) => {
    const a = cut[i],
      f = 0.12 + (0.5 * i) / cut.length;
    for (let u = b; u < a; u++) {
      const x = vp[0] + s * u,
        t = (u - b) / (a - b),
        y0 = yT(u),
        y1 = yB(u),
        n = y1 - y0,
        post = t < 0.1 || t > 0.92;
      g.rect(x, y0, 1, n, post ? C.dark : C.door);
      if (post) {
        if (t > 0.92 && t < 0.97) g.rect(x, y0, 1, n, C.mist, 0.35 + f * 0.6);
        continue;
      }
      const q = rng(300 + i * 17 + (s > 0 ? 5 : 0));
      for (let k = 0; k < 22; k++) {
        const v = y0 + (n * (k + 0.6)) / 22.6,
          on = q(),
          at = 0.2 + q() * 0.5;
        g.rect(x, v, 1, Math.max(1, (n / 22) * 0.62), C.unit);
        g.rect(x, v, 1, 1, C.unitHi, 0.8);
        if (Math.abs(t - at) < 0.1 && n > 60)
          g.rect(
            x,
            v + (n / 22) * 0.25,
            1,
            Math.max(1, n / 200),
            on < 0.7 ? C.led : on < 0.8 ? C.amber : C.ledLo,
          );
      }
      // uzaklaştıkça ışığa karışır
      g.rect(x, y0, 1, n, C.mist, f * 0.42);
    }
  });
}
/** sarkan kablo: kontur, gövde, sağ altta gölge, solda tek parlama (sırayla, boğum olmasın) */
function cable(g: Plate, p: Pt[], r: number, [c, sh, hi]: [string, string, string]) {
  const q: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, d, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]],
      n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (m: 0 | 1) =>
          0.5 *
          (2 * b[m] +
            (d[m] - a[m]) * t +
            (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t * t +
            (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t ** 3);
      q.push([f(0), f(1)]);
    }
  }
  const run = (o: number, w: number, k: string) => {
    for (const [x, y] of q) g.rect(x + o - w / 2, y + o - w / 2, w, w, k);
  };
  run(0, r * 2 + 2, C.dark);
  run(0, r * 2, c);
  run(r * 0.55, Math.max(1, r * 0.8), sh);
  run(-r * 0.5, 1, hi);
}
export function iboStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    // ufuk göz hizasında: koridorun ışığı başın arkasına düşer
    vp: Pt = [cx + 4, floor - 436],
    base = floor - 96,
    half = 108;
  // tavan ve arka ışık
  g.ramp(0, base + 4, [
    [vp[1] - 260, '#0a0f16'],
    [vp[1] - 130, '#1a2a38'],
    [vp[1] + 20, '#3d6a72'],
    [base, '#1a2a34'],
  ]);
  // zemin: yükseltilmiş döşeme, koridorun ışığı ortada
  g.ramp(vp[1] + 20, h, [
    [vp[1] + 20, '#bfeee2'],
    [vp[1] + 130, '#5f9a9a'],
    [base, '#3a5866'],
    [floor + 20, '#22323f'],
    [floor + 150, '#0e151d'],
  ]);
  // döşeme derzleri bakış noktasına kaçar
  const ray = (u: number, y: number) => vp[0] + (u * (y - vp[1])) / (floor - vp[1]);
  for (let u = -14; u <= 14; u++)
    for (let y = vp[1] + 24; y < h; y++) {
      const x0 = ray(u * 62 + 31, y),
        x1 = ray(u * 62 + 31, y + 1);
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) g.dot(x, y, '#101922', 0.75);
    }
  for (let k = 0.16; k < 3; k *= 1.36) {
    const y = vp[1] + (floor - vp[1]) * k;
    if (y < h) g.rect(0, y, w, 1, '#101922', 0.75).rect(0, y + 1, w, 1, '#9fd6cf', 0.16);
  }
  // koridorun dibi: buzlu cam kapı, ışık
  g.rect(vp[0] - 26, vp[1] - 34, 52, 60, C.dark)
    .rect(vp[0] - 23, vp[1] - 31, 46, 56, '#c9f5e6')
    .rect(vp[0] - 1, vp[1] - 31, 2, 56, '#6fb5ac');
  // tavanda iki sıra ışık
  for (let i = 0, k = 1.06; i < 6; i++, k *= 0.68) {
    const y = vp[1] - 236 * k,
      e = 34 * k;
    if (y > -20)
      g.poly(
        [
          [vp[0] - e, y],
          [vp[0] + e, y],
          [vp[0] + e * 0.86, y + 15 * k],
          [vp[0] - e * 0.86, y + 15 * k],
        ],
        '#dffcf2',
      );
  }
  aisle(g, -1, vp, half, 27, floor - 640, base + 2);
  aisle(g, 1, vp, half, 27, floor - 640, base + 2);
  // koridorun ışığı başın ve omzun çevresinde hâle: koyu saç ve kahve ceket öne çıkar
  g.oval(vp[0], vp[1] + 16, 96, 124, '#8fd8d0', 0.14).oval(vp[0], vp[1] + 6, 66, 88, '#c9f5e6', 0.2);
  // öndeki dolaplar bize dönük; solda panelin altında koyu ve sakin
  const top = floor - 640;
  const front = (x: number, seed: number, dim: number) => {
    if (x > w || x < -92) return;
    rack(g, x, top, 92, base - top + 10, seed, dim);
    g.rect(x, top, 92, base - top + 10, C.dark, dim);
  };
  for (let i = 0; i < 9; i++) {
    front(vp[0] - half - 92 * (i + 1), 11 + i * 7, Math.min(0.42, 0.22 + i * 0.08));
    front(vp[0] + half + 92 * i, 81 + i * 7, Math.min(0.42, 0.1 + i * 0.12));
  }
  g.rect(0, 0, w, Math.max(0, top), '#0a0f16');
  // tavandaki kablo kanalı ve oradan inen demet
  const tray = Math.max(12, floor - 600);
  g.rect(0, tray, w, 9, C.dark)
    .rect(0, tray, w, 1, C.edge)
    .rect(0, tray + 8, w, 1, C.edge);
  for (let x = 6; x < w; x += 16) g.rect(x, tray, 2, 9, C.edge);
  for (let i = 0; i < 3; i++) g.rect(0, tray - 4 + i * 2, w, 2, i === 1 ? C.cable : i ? C.blue : C.cableSh);
  const kx = vp[0] + half - 8;
  cable(
    g,
    [
      [kx + 4, tray],
      [kx - 2, tray + 120],
      [kx + 6, tray + 260],
      [kx, base - 40],
      [kx + 14, base + 34],
      [w + 30, base + 52],
    ],
    3,
    [C.cable, C.cableSh, '#ffc97a'],
  );
  cable(
    g,
    [
      [kx + 12, tray],
      [kx + 8, tray + 150],
      [kx + 13, tray + 300],
      [kx + 9, base - 30],
      [kx + 26, base + 22],
      [w + 30, base + 34],
    ],
    2.4,
    [C.blue, '#2b6480', '#a6e2f2'],
  );
  // yerde sarmal kablo, solda (panelin altında), PC'de açıkta
  for (let i = 0; i < 3; i++) {
    const y = floor - 52 - i * 6;
    g.oval(cx - 178, y, 42, 11, C.dark)
      .oval(cx - 178, y - 1, 41, 10, i % 2 ? C.cableSh : C.cable)
      .oval(cx - 178, y - 1, 30, 6, C.dark);
  }
  return g;
}
