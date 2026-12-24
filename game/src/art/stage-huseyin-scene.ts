import type { Pt } from './cel';
import { Plate, type StageView } from './stage-scenes';

/**
 * Kurumsal Hüseyin'in sahnesi: yönetim katı koridoru (kayıt: `stage-look.ts`). Tek kaçış noktası figürün göğsünün
 * arkasında; iki yanda bronz doğramalı cam odalar, tavanda iki ışık çizgisi, yerde cilalı taş ve bordo yolluk, dipte
 * kapalı çift kapı. Koyu ceviz ve kehribar: beyaz takım tek açık leke olarak öne çıkar. Yazı yok. Saf (DOM yok).
 */
const DARK = '#23110f',
  WOOD = '#6b3d29',
  LIGHT = '#ffd9a0',
  AMBER = '#ff9a3c';
/** koridorun yarı eni, göz hizasından zemine ve tavana uzaklık (figürün durduğu derinlikte, çizim pikseli) */
const W = 146,
  DOWN = 330,
  UP = 330,
  /** dipteki duvarın derinliği */
  END = 0.4;

export function huseyinStage(v: StageView): Plate {
  const { w, h, cx, floor } = v,
    g = new Plate(w, h),
    hz = floor - DOWN,
    /** koridor noktası → ekran; `s` derinlik (END dip, 1 figürün hizası, 1+ bize yakın) */
    q = (x: number, y: number, s: number): Pt => [cx + x * s, hz + y * s],
    quad = (a: Pt, b: Pt, c: Pt, d: Pt, col: string, al = 1) => g.poly([a, b, c, d], col, al),
    near = 5;
  // zemin: cilalı taş, dipte aydınlık
  g.ramp(hz + DOWN * END, h, [
    [hz + DOWN * END, '#b98258'],
    [floor - 60, '#855641'],
    [floor + 40, '#5d3a30'],
    [floor + 170, '#33201d'],
  ]);
  // tavan
  g.ramp(0, hz - UP * END, [
    [Math.min(-1, hz - UP * 1.2), '#1c0e0d'],
    [hz - UP * END, '#4f2c22'],
  ]);
  // taş derzleri ve yolluk
  const depth = [0.4, 0.46, 0.53, 0.62, 0.74, 0.9, 1.1, 1.36, 1.75, 2.3];
  for (const s of depth) {
    const [a, y] = q(-W, DOWN, s),
      [b] = q(W, DOWN, s);
    g.rect(a, y, b - a, 1, '#3f2620', 0.55).rect(a, y + 1, b - a, 1, '#dba676', 0.22);
  }
  for (const x of [-110, 110]) {
    const [a, b] = [q(x, DOWN, END), q(x, DOWN, near)];
    quad(a, [a[0] + 1, a[1]], [b[0] + 3, b[1]], b, '#3f2620', 0.5);
  }
  quad(q(-82, DOWN, END), q(82, DOWN, END), q(82, DOWN, near), q(-82, DOWN, near), '#7b2536');
  quad(q(-74, DOWN, END), q(74, DOWN, END), q(74, DOWN, near), q(-74, DOWN, near), '#8f3044');
  for (const x of [-80, 78])
    quad(q(x, DOWN, END), q(x + 3, DOWN, END), q(x + 3, DOWN, near), q(x, DOWN, near), '#e0a552');
  // yollukta tavan ışığının iki yumuşak izi
  for (const x of [-46, 30])
    quad(q(x, DOWN, END), q(x + 16, DOWN, END), q(x + 16, DOWN, near), q(x, DOWN, near), '#ffb98a', 0.16);
  // tavanda iki ışık çizgisi, yanlarında sıcak yayılma
  for (const [x, n, c, a] of [
    [-66, 34, AMBER, 0.16],
    [32, 34, AMBER, 0.16],
    [-56, 14, LIGHT, 1],
    [42, 14, LIGHT, 1],
    [-52, 6, '#fff6e0', 1],
    [46, 6, '#fff6e0', 1],
  ] as [number, number, string, number][])
    quad(q(x, -UP, END), q(x + n, -UP, END), q(x + n, -UP, near), q(x, -UP, near), c, a);
  for (const s of depth.slice(1)) {
    const [a, y] = q(-W, -UP, s),
      [b] = q(W, -UP, s);
    if (y > 0) g.rect(a, y, b - a, 1, DARK, 0.7);
  }

  // dipteki duvar: ceviz lambri ve kapalı çift kapı; kapının altından ışık sızar
  const [ex, ey] = q(-W, -UP, END),
    ew = 2 * W * END,
    eb = hz + DOWN * END;
  g.ramp(
    ey,
    eb,
    [
      [ey, '#8a5236'],
      [eb, '#a5653f'],
    ],
    4,
    Math.round(ex),
    Math.round(ex + ew),
  );
  for (let x = ex + 9; x < ex + ew; x += 12) g.rect(x, ey, 1, eb - ey, '#6f3f2a');
  const dw = 72,
    dy = ey + 52;
  g.rect(cx - dw / 2 - 4, dy - 4, dw + 8, eb - dy + 4, '#3a1d17').rect(
    cx - dw / 2 - 4,
    dy - 5,
    dw + 8,
    1,
    LIGHT,
  );
  g.rect(cx - dw / 2, dy, dw, eb - dy, WOOD).rect(cx - 1, dy, 2, eb - dy, DARK);
  for (const s of [-1, 1])
    g.rect(cx + (s < 0 ? -30 : 6), dy + 10, 24, 60, '#7d4a32')
      .rect(cx + (s < 0 ? -30 : 6), dy + 10, 24, 1, '#b57a52')
      .rect(cx + (s < 0 ? -30 : 6), dy + 80, 24, eb - dy - 90, '#7d4a32')
      .rect(cx + s * 5 - 1, dy + 86, 2, 16, '#ffcf7a');
  g.rect(cx - dw / 2, eb - 2, dw, 2, LIGHT);

  // yan duvarlar: camlı odalar. Işığı kapalı olanlar camın soğuk rengini, yanan tek oda kehribarı verir
  const stops = [0.4, 0.5, 0.64, 0.84, 1.14, 1.62, 2.5, 3.6, near];
  for (const s of [-1, 1]) {
    const X = W * s,
      wall = (a: number, b: number, y0: number, y1: number, c: string, al = 1) =>
        quad(q(X, y0, a), q(X, y0, b), q(X, y1, b), q(X, y1, a), c, al);
    wall(END, near, -UP, DOWN, s < 0 ? '#5c3427' : '#6d3f2c');
    for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i],
        b = stops[i + 1],
        m = a + (b - a) * 0.07,
        n = a + (b - a) * 0.93,
        at = (t: number) => m + (n - m) * t,
        lit = i % 4 === (s < 0 ? 2 : 0),
        C = lit
          ? ['#f0b869', '#d8924e', '#a4603a', '#54281c', '#7a4029']
          : ['#3f5d72', '#33495c', '#26343f', '#141c24', '#1c2831'];
      // odanın arka duvarı, lambri ve zemini
      wall(m, n, -270, -120, C[0]);
      wall(m, n, -120, 96, C[1]);
      wall(m, n, 96, 318, C[2]);
      wall(m, n, 94, 99, C[4]);
      // boş toplantı masası ve düzgün dizilmiş üç koltuk sırtı
      for (const t of [0.1, 0.4, 0.7]) wall(at(t), at(t + 0.2), 118, 190, C[4]);
      wall(at(0.02), at(0.98), 168, 182, C[3]);
      wall(at(0.02), at(0.98), 168, 170, lit ? '#ffd9a0' : '#5d7f95');
      wall(at(0.44), at(0.56), 182, 300, C[3]);
      // sarkıt lamba
      wall(at(0.47), at(0.49), -270, -196, C[3]);
      wall(at(0.24), at(0.76), -196, -184, C[3]);
      if (lit) wall(at(0.26), at(0.74), -184, -176, '#fff6e0');
      // cam: iki yatık yansıma, göz hizasında buzlu bant
      const G = lit ? '#fff0cf' : '#cfe6f2';
      quad(q(X, -270, at(0.1)), q(X, -270, at(0.36)), q(X, 318, at(0.8)), q(X, 318, at(0.54)), G, 0.16);
      quad(q(X, -270, at(0.46)), q(X, -270, at(0.54)), q(X, 318, at(0.98)), q(X, 318, at(0.9)), G, 0.12);
      wall(m, n, -38, 22, G, lit ? 0.3 : 0.2);
      wall(m, n, -38, -35.5, G, 0.75);
      wall(m, n, 19.5, 22, G, 0.75);
      // doğrama: koyu gövde, tavan ışığını alan ince kenar
      wall(a, m, -UP, DOWN, DARK);
      wall(n, b, -272, 320, '#3a1d17');
      wall(n, n + (b - n) * 0.45, -272, 320, s > 0 ? '#f0ac62' : '#b9794c');
    }
    // tavan ve taban profili
    wall(END, near, -UP, -272, '#3a1d17');
    wall(END, near, -276, -271, '#d99a5c');
    wall(END, near, 316, DOWN, DARK);
    wall(END, near, 315, 317, '#d99a5c', 0.8);
  }
  return g;
}
