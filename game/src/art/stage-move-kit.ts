import { bristle, DEEP, HOT, hsh, INK, LIT, MAIN, Pad, type Bristle, type Ramp } from './brush-fx';
import type { Pt } from './cel';
import type { InkFrame, InkPad } from './pinar-ink';

/**
 * İmza hareketi (karakter seçimi, kayıt: `stage-look.ts move`): boydan figürlerin ortak parçaları. Üç iş yapar:
 *
 *   move(...)     hazırlık → vuruş → savrulma → oturma karelerini kayda çevirir (kareler, ms, vuruş karesinin sırası)
 *   dress(...)    fırça efektini (`Pad`) figürün arkasına ve önüne koyar; figürün konturu ve pikselleri değişmez
 *   lay(...)      aynı efekti çizimin ORTASINDA figüre yedirir (gövdenin önünde, kolun arkasında kalan iz)
 *   trail / pour  yol boyunca hareket izi: kuru fırça (kol, avuç, kumaş) ve sıvı (latte, çay)
 *
 * Koordinat: efekt `at` pikselinde (292×592 tuval, eksen x = 146) duran, ortası (0, 0) olan `Pad`'dir. Saf dosya, DOM yok.
 * Poz figürün kendi dosyasındadır (`stage-pinar.ts PinarPose` örnek): yeni poz = parametre, baştan çizim değil.
 */
export interface StageMove {
  frames: readonly (() => InkFrame)[];
  ms: readonly number[];
  hit: number;
}
/**
 * Adım adları; süreleri (ms) ilk iki karakterde oturan aralıktır:
 *   wind   1–2 kare, 90–170: vuruşun tersine çekilir, son hazırlık karesi en uzun (göz orada okur)
 *   hit    1 kare, 45–60: gövde en gergin, efekt en sıcak; `hit` bu karedir
 *   swing  2–3 kare, 70–130, gittikçe uzar: gövde geçer, saç/kumaş geriden gelir, efekt soğur ve parçalanır
 *   settle 1–2 kare, 130–200: poza oturur, 2–4 px taşar; son kare bekleyişin 0. karesine ≤ 2 px uzak
 */
export type Beat = 'wind' | 'hit' | 'swing' | 'settle';
export function move(...steps: [Beat, number, () => InkFrame][]): StageMove {
  return {
    frames: steps.map((s) => s[2]),
    ms: steps.map((s) => s[1]),
    hit: steps.findIndex((s) => s[0] === 'hit'),
  };
}

/** tuvale konacak efekt: ortası `at` pikselinde; renkler rampa + varsa malzemenin ek üç rengi (`ACC1`–`ACC3`) */
export interface Fx {
  p: Pad;
  at: Pt;
  ramp: Ramp;
  accent?: readonly string[];
}
const ink = ({ ramp, accent = [] }: Fx, c: number): string | undefined => [...ramp, ...accent][c - 1];
function each(q: Fx, w: number, h: number, put: (i: number, c: string) => void) {
  const { n, r, d } = q.p,
    x0 = Math.round(q.at[0]) - r,
    y0 = Math.round(q.at[1]) - r;
  for (let v = Math.max(0, -y0); v < n && v + y0 < h; v++)
    for (let u = Math.max(0, -x0); u < n && u + x0 < w; u++) {
      const c = d[v * n + u] && ink(q, d[v * n + u]);
      if (c) put((v + y0) * w + u + x0, c);
    }
}
/**
 * Bitmiş figürün arkasına (yalnız boş piksellere) ve önüne efekt. Listeler çizim sırasıyla: sonraki üstte.
 * `lay` ile gövdeye de yedirilen efekt `back`'e de verilirse iz siluetten kesilmeden çıkar: aradaki kontur pikseli örtülür.
 */
export function dress(fig: InkFrame, back: Fx[], front: Fx[] = []): InkFrame {
  const { w, h } = fig,
    src = fig.pixels(),
    o = src.slice(),
    rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
    seen = new Map<number, string>();
  for (const q of back) each(q, w, h, (i, c) => seen.set(i, c));
  const same = (i: number) => {
      const c = seen.get(i);
      return !!c && src[i * 4 + 3] > 0 && rgb(c).every((v, k) => v === src[i * 4 + k]);
    },
    // kontur pikseli: bir yanı boş, öbür yanı izin gövdedeki devamı
    seam = (i: number) =>
      [1, -1, w, -w].some((d) => !src[(i + d) * 4 + 3]) &&
      [1, -1, w, -w].some((d) => same(i + d) && same(i + 2 * d));
  for (const [i, c] of seen) if (!src[i * 4 + 3] || seam(i)) o.set([...rgb(c), 255], i * 4);
  for (const q of front) each(q, w, h, (i, c) => o.set([...rgb(c), 255], i * 4));
  return { w, h, pixels: () => o };
}
/**
 * Çizim sürerken figürün içine: sonraki şekiller (el, bardak) üstüne biner. `solid` boş piksele de yazar: efekt siluete
 * katılır ve figürle aynı konturu alır (dolu sıvı, eşya). Kuru fırça telleri `solid` olmaz, her tel kontur alır.
 */
export function lay(pad: InkPad, q: Fx, solid = false) {
  each(q, pad.w, pad.h, (i, c) => (solid || pad.d[i] !== null) && (pad.d[i] = c));
}

/** Yol: elips yayı. `a0`→`a1` açı (rad, y aşağı: 0 sağ, π/2 ön, π sol, −π/2 arka), `rot` elipsin eğimi, `rise` boyunca yükselme */
export function orbit(
  c: Pt,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  { rot = 0, rise = 0, n = 48 } = {},
): Pt[] {
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = a0 + ((a1 - a0) * i) / n,
      x = rx * Math.cos(a),
      y = ry * Math.sin(a);
    return [
      c[0] + x * Math.cos(rot) - y * Math.sin(rot),
      c[1] + x * Math.sin(rot) + y * Math.cos(rot) - (rise * i) / n,
    ];
  });
}
/** En yakın yol noktası: [boyuna konum 0–1, yana uzaklık (+ gidişin sağı), boyuna px]; `reach`ten uzaksa null */
function onPath(P: readonly Pt[], reach: number) {
  const S = P.slice(1).map((b, i) => {
      const a = P[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
      return { a, L, x: (b[0] - a[0]) / L, y: (b[1] - a[1]) / L };
    }),
    T = S.reduce((q, s) => q + s.L, 0);
  return (x: number, y: number): [number, number, number] | null => {
    let best = reach,
      run = 0,
      out: [number, number, number] | null = null;
    for (const s of S) {
      const dx = x - s.a[0],
        dy = y - s.a[1],
        u = Math.max(0, Math.min(s.L, dx * s.x + dy * s.y)),
        d = Math.hypot(dx - s.x * u, dy - s.y * u);
      if (d < best) {
        best = d;
        out = [(run + u) / T, dy * s.x - dx * s.y >= 0 ? d : -d, run + u];
      }
      run += s.L;
    }
    return out;
  };
}
const span = (P: readonly Pt[], m: number): [number, number, number, number] => {
  const xs = P.map((q) => q[0]),
    ys = P.map((q) => q[1]);
  return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
};

/**
 * Kuru fırça izi (kol, avuç, kumaş, mürekkep): yolun başı (son nokta) dolu, kuyruğu tellere ayrılır. `w` en geniş yeri;
 * `moon`: iki ucu da ince hilal. Aşınma ve ısı `Bristle`'daki gibi (`wear` 0 taze … 1 bitti; vuruş karesinde `heat` +0,4).
 */
export function trail(p: Pad, P: readonly Pt[], w: number, b: Bristle, moon = false) {
  const near = onPath(P, w + 1);
  p.fill(
    (x, y) => {
      const q = near(x, y);
      if (!q) return 0;
      const [t, v, along] = q,
        k = moon
          ? Math.sin(Math.min(1, t * 1.04) * Math.PI) ** 0.7
          : t < 0.75
            ? 0.18 + 0.82 * Math.sin(((t / 0.75) * Math.PI) / 2)
            : 1 - ((t - 0.75) / 0.25) ** 2 * 0.55,
        half = (w * k) / 2;
      return bristle(t, v + half, half * 2, along, b);
    },
    ...span(P, w + 1),
  );
}

export interface Pour {
  seed: number;
  /** en geniş yeri (px) */
  w: number;
  /** boyuna en payı (0–1 konumda 0–1); yoksa damla gibi: kuyruk ince, baş dolgun */
  form?: (t: number) => number;
  /** dış kenardan (gidişin solu) kopan parmak sayısı ve boyu (px) */
  fingers?: number;
  reach?: number;
  /** vuruşta + (köpük beyazı), sonra 0 */
  heat?: number;
  /** kuyruktan kopma payı (0–1): şerit damla damla ayrılır */
  tear?: number;
  /** dış kenar: 1 gidişin solu (varsayılan), −1 sağı */
  side?: 1 | -1;
}
/**
 * Sıvı şerit (latte, çay): tek kütle, kendi konturu, içinde akış boyunca krem bantlar; dış kenarında geriye yatık topuzlu
 * parmaklar. Dış kenar gidişin SOLUDUR (soldan sağa giden önde dalgada yukarısı).
 */
export function pour(p: Pad, P: readonly Pt[], o: Pour) {
  const { seed, w, fingers = 0, reach = 14, heat = 0, tear = 0, side = 1 } = o,
    form = o.form ?? ((t: number) => Math.min(1, 0.12 + t * 1.5) * Math.min(1, 0.3 + (1 - t) * 6)),
    near = onPath(P, w + 2),
    m = p.n,
    v0 = new Float32Array(m * m).fill(99),
    t0 = new Float32Array(m * m),
    edge = (t: number, along: number) =>
      (w / 2) *
      form(t) *
      (1 + 0.16 * Math.sin(along * 0.16 + seed) + 0.1 * Math.sin(along * 0.37 + seed * 3)),
    on = new Uint8Array(m * m),
    put = (x: number, y: number) => (y + p.r) * m + x + p.r,
    [ax, ay, bx, by] = span(P, w + reach + 4).map((q) => Math.max(-p.r, Math.min(p.r, Math.round(q))));
  for (let y = ay; y <= by; y++)
    for (let x = ax; x <= bx; x++) {
      const q = near(x, y);
      if (!q) continue;
      const [t, v, along] = q,
        // kopma: kuyruktan başa doğru boğum boğum incelir, ayrılan parça yuvarlak kalır
        neck = tear && tear * (1.3 - t) * 1.5 * (0.5 + 0.5 * Math.sin(along * 0.2 + seed * 2)),
        h = edge(t, along) * Math.sqrt(Math.max(0, 1 - neck)),
        i = put(x, y);
      if (Math.abs(v) > h || h < 1) continue;
      on[i] = 1;
      v0[i] = (v / h) * side;
      t0[i] = along;
    }
  // parmaklar: dış kenardan çıkar, geriye yatar, ucunda topuz
  const at = (t: number): [Pt, Pt] => {
    const i = Math.min(P.length - 2, Math.max(0, Math.floor(t * (P.length - 1)))),
      a = P[i],
      b = P[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a, [(b[0] - a[0]) / L, (b[1] - a[1]) / L]];
  };
  for (let k = 0; k < fingers; k++) {
    const t = 0.24 + (0.7 * (k + 0.2 + 0.6 * hsh(seed, k))) / fingers,
      [[cx, cy], [dx, dy]] = at(t),
      h = (w / 2) * form(t) * 0.7,
      L = reach * (0.45 + 0.55 * hsh(seed + 1, k)),
      nx = dy * side,
      ny = -dx * side,
      R = 1.7 + 1.5 * hsh(seed + 2, k);
    for (let s = 0; s <= 1; s += 0.5 / L) {
      const lag = s * s * L * 0.75,
        x = cx + nx * (h + L * s) - dx * lag,
        y = cy + ny * (h + L * s) - dy * lag,
        r = s > 0.82 ? R : Math.max(1, (w * 0.2 * (1 - s)) ** 0.9);
      for (let v = -4; v <= 4; v++)
        for (let u = -4; u <= 4; u++) {
          const X = Math.round(x) + u,
            Y = Math.round(y) + v;
          if (u * u + v * v > r * r || Math.abs(X) > p.r || Math.abs(Y) > p.r) continue;
          const i = put(X, Y);
          if (!on[i]) v0[i] = -0.9 + (u + v > 1 ? 0.7 : 0);
          on[i] = 1;
        }
    }
  }
  for (let y = ay; y <= by; y++)
    for (let x = ax; x <= bx; x++) {
      const i = put(x, y);
      if (on[i]) {
        const v = v0[i],
          // krem bantlar akışla dalgalanır
          s = Math.sin(v * 5.2 + Math.sin(t0[i] * 0.07 + seed) * 1.5 + seed),
          q = 0.44 - v * 0.42 + s * 0.24 + heat;
        p.set(x, y, q > 0.92 ? HOT : q > 0.6 ? LIT : q > 0.2 ? MAIN : DEEP);
      } else if (
        (x > -p.r && on[i - 1]) ||
        (x < p.r && on[i + 1]) ||
        (y > -p.r && on[i - m]) ||
        (y < p.r && on[i + m])
      )
        p.set(x, y, INK);
    }
}
/** Yuvarlak damla: konturlu, sol üstü parlak. */
export function drop(p: Pad, x: number, y: number, r: number) {
  const c = Math.ceil(r) + 1;
  p.fill(
    (a, b) => {
      const q = Math.hypot(a - x, b - y);
      return q > r + 1
        ? 0
        : q > r
          ? INK
          : a - x + b - y < -r * 0.4
            ? HOT
            : a - x + b - y < r * 0.6
              ? LIT
              : MAIN;
    },
    x - c,
    y - c,
    x + c,
    y + c,
  );
}
