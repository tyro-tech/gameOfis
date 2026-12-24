import { hsh, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Cell } from './brush-fx';

/**
 * Gerçek açıda ve boyda çizilen fırça efektleri: Gruba Yaz şimşeği (düşmandan düşmana tam uç uca) ve Lodos kurdelesi
 * (ucu tam hasar boyu `L`, eni tam `W`). 15° adımlı hazır doku burada hedefi ya da menzili kaçırırdı; şekil ateşte bir
 * kez piksele çevrilir, kare değişmedikçe aynı satır listesi (`Runs`) çizilir. Saf dosya, tohumlu.
 *
 * slashfx tariflerinden uyarlandı (kod alınmadı): köşeleri zıplayan ama hattı sabit kanal, çatallar ve eşlik eden ince
 * kanal (`bolt.rs`); bir kahraman çizgi + iki yakın eşlikçi + seyrek saç teli, kuyruktan başa toplanma (`body.rs`
 * strands/lines). slashfx, Copyright (c) 2026 KanghyuckMoon, MIT (THIRD_PARTY_NOTICES.md).
 */

/** Renk başına yatay satırlar: `[renk, adet, x, y, en, …]`, konumlar dünya pikseli; çizim sırası koyudan parlağa. */
export type Runs = Int16Array;
export function runsOf(p: Pad, ox: number, oy: number): Runs {
  const { n, r, d } = p,
    out: number[] = [];
  // koyudan parlağa boyanır: koyu satır üstündeki parlağı da kaplar, şekil daha az satırla çizilir
  for (let c = INK; c >= HOT; c--) {
    const at = out.push(c, 0) - 1;
    for (let y = 0; y < n; y++) {
      const o = y * n;
      for (let x = 0; x < n; x++) {
        if (!d[o + x] || d[o + x] > c) continue;
        const x0 = x;
        let own = false;
        for (; x < n && d[o + x] && d[o + x] <= c; x++) if (d[o + x] === c) own = true;
        if (!own) continue;
        out.push(x0 - r + ox, y - r + oy, x - x0);
        out[at]++;
      }
    }
    if (!out[at]) out.length -= 2;
  }
  return Int16Array.from(out);
}

/** Kare uçlu kalın kırık çizgi: `w` px; `keep` parça parça kalma payı. */
export function fat(
  p: Pad,
  P: readonly (readonly [number, number])[],
  w: number,
  c: number,
  keep = 1,
  seed = 0,
) {
  const k = Math.max(1, Math.round(w)),
    o = (k - 1) / 2;
  let run = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      [bx, by] = P[i],
      n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let q = 0; q <= n; q++, run++) {
      if (keep < 1 && hsh(seed, Math.floor(run / 5)) > keep) continue;
      const x = Math.round(ax + ((bx - ax) * q) / n - o),
        y = Math.round(ay + ((by - ay) * q) / n - o);
      for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) p.set(x + l, y + j, c);
    }
  }
}
/** İki nokta arasında köşeli hat: uçlar sabit, köşelerin üçte biri kareden kareye zıplar. */
export function course(dx: number, dy: number, amp: number, seed: number, tick: number): [number, number][] {
  const D = Math.hypot(dx, dy) || 1,
    n = Math.max(2, Math.round(D / 11)),
    nx = -dy / D,
    ny = dx / D;
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    if (!i || i === n) return i ? [dx, dy] : [0, 0];
    const s = hsh(seed + 1, i) < 0.35 ? seed + 40 + tick * 7 : seed,
      v = (hsh(s, i) - 0.5) * 2 * amp * (i % 2 ? 1 : -0.7),
      u = (i + (hsh(seed + 2, i) - 0.5) * 0.5) / n;
    return [dx * u + nx * v, dy * u + ny * v];
  });
}
/** Halkanın aşamaları (sn, kendi çıkışından): patlama → gövde → ince → kalan teller. */
export const BOLT_T = [0.05, 0.11, 0.18, 0.27] as const;
/** Mesaj bir sonraki düşmana bu kadar sonra "iletilir" (yalnız çizim; hasar anında). */
export const HOP_DT = 0.022;
/** `j`. sıçramanın kalınlığı (px): hasarla büyür. */
export const boltW = (j: number, grow: boolean, rich: boolean) =>
  Math.min(rich ? 5 : 4, 1 + (grow ? j * 0.5 : 0.8) + (rich ? 0.6 : 0));

/** Tek sıçrama: `(x0, y0)` → `(x1, y1)`, `k` aşama (0–3). `plain` sade kip: çatal yok. */
export function bolt(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  seed: number,
  k: number,
  plain = false,
): Runs {
  const dx = Math.round(x1) - Math.round(x0),
    dy = Math.round(y1) - Math.round(y0),
    D = Math.hypot(dx, dy),
    p = new Pad(Math.ceil(D / 2) + 24),
    mx = dx >> 1,
    my = dy >> 1,
    at = (P: [number, number][]) => P.map(([x, y]): [number, number] => [x - mx, y - my]),
    amp = Math.min(8, 2.5 + D * 0.1),
    A = at(course(dx, dy, amp, seed, k)),
    B = at(course(dx, dy, amp * 1.7, seed + 9, k));
  // eşlik eden ince kanal: gelir gider
  if (k < 3) {
    fat(p, B, 2, DEEP, 0.62, seed + 3 + k);
    fat(p, B, 1, k ? MAIN : LIT, 0.55, seed + 3 + k);
  }
  const forks: [number, number][][] = [];
  if (!plain && k < 3)
    for (let i = 1; i < A.length - 1; i++) {
      if (hsh(seed + 4, i) > 0.62) continue;
      const s = hsh(seed + 5, i) > 0.5 ? 1 : -1,
        a = Math.atan2(dy, dx) + s * (0.5 + 0.7 * hsh(seed + 6, i)),
        L = (8 + 12 * hsh(seed + 7, i) + w * 1.5) * [1, 0.95, 0.55][k],
        [rx, ry] = A[i],
        b = a + s * (hsh(seed + 8, i) - 0.3) * 1.6;
      forks.push([
        [rx, ry],
        [rx + Math.cos(a) * L * 0.5, ry + Math.sin(a) * L * 0.5],
        [
          rx + Math.cos(a) * L * 0.5 + Math.cos(b) * L * 0.5,
          ry + Math.sin(a) * L * 0.5 + Math.sin(b) * L * 0.5,
        ],
      ]);
    }
  const F = (t: number, c: number) => forks.forEach((f) => fat(p, f, t, c));
  if (k === 0) {
    F(3, MAIN);
    fat(p, A, w + 4, MAIN);
    F(1, HOT);
    fat(p, A, w + 2, LIT);
    fat(p, A, w + 1, HOT);
  } else if (k === 1) {
    F(3, INK);
    fat(p, A, w + 4, INK);
    F(1, LIT);
    fat(p, A, w + 2, MAIN);
    fat(p, A, w, LIT);
    fat(p, A, Math.max(1, w - 1), HOT);
  } else if (k === 2) {
    F(1, DEEP);
    fat(p, A, w + 2, INK, 0.86, seed + 11);
    fat(p, A, Math.max(1, w), MAIN, 0.86, seed + 11);
    fat(p, A, Math.max(1, w - 2), LIT, 0.7, seed + 11);
  } else {
    fat(p, A, Math.max(2, w - 1), DEEP, 0.42, seed + 12);
    fat(p, A, Math.max(1, w - 2), MAIN, 0.4, seed + 12);
  }
  return runsOf(p, Math.round(x0) + mx, Math.round(y0) + my);
}

/** Rüzgâr kareleri (biten an, sn): çıkar → PATLAMA (tam boy) → renk → kuyruk başa toplanır → teller */
export const GALE_T = [0.033, 0.083, 0.133, 0.19, 0.25, 0.32, 0.4] as const;
interface Strand {
  /** eksendeki yeri (yarı enin payı) ve uca doğru kayması */
  v: number;
  to: number;
  /** en (px) */
  w: number;
  /** boy (menzilin payı) */
  a: number;
  b: number;
  /** uçta kıvrım (yarıçap, yarı enin payı; işaret yön) */
  hook: number;
  amp: number;
  c: readonly [core: number, edge: number, dark: number];
}
const HERO = [HOT, LIT, DEEP] as const,
  NEAR = [LIT, MAIN, DEEP] as const,
  HAIR = [MAIN, MAIN, 0] as const;
/** Bir kahraman şerit, iki yakın eşlikçi, ikinci kısa şerit, iki kenar teli (tam `±W/2`), seyrek saçlar. */
const strands = (v: number, rich: boolean): Strand[] => {
  const s = v % 2 ? -1 : 1,
    j = v === 2 ? 0.12 : 0;
  return [
    { v: 0.98, to: 0.98, w: 1, a: 0.12, b: 0.9, hook: 0, amp: 0, c: NEAR },
    { v: -0.98, to: -0.98, w: 1, a: 0.2, b: 0.84, hook: 0, amp: 0, c: NEAR },
    { v: 0.62, to: 0.8, w: 1, a: 0.3, b: 0.95, hook: 0, amp: 0.05, c: HAIR },
    { v: -0.7, to: -0.55, w: 1, a: 0.05, b: 0.7, hook: 0, amp: 0.05, c: HAIR },
    { v: 0.5 * s, to: (0.45 + j) * s, w: 3, a: 0.02, b: 0.8, hook: 0.3 * s, amp: 0.1, c: NEAR },
    ...(rich
      ? [
          {
            v: -0.62 * s,
            to: -0.66 * s,
            w: 4,
            a: 0.1,
            b: 0.88,
            hook: -0.26 * s,
            amp: 0.09,
            c: HERO,
          } as Strand,
          { v: 0.8 * s, to: 0.6 * s, w: 2, a: 0.25, b: 0.97, hook: 0, amp: 0.08, c: NEAR } as Strand,
        ]
      : []),
    { v: 0.02 * s, to: -0.36 * s, w: 2, a: 0.06, b: 0.9, hook: 0, amp: 0.13, c: NEAR },
    { v: -0.42 * s, to: -0.02 * s, w: 2, a: 0.12, b: 0.93, hook: 0, amp: 0.13, c: NEAR },
    { v: -0.2 * s, to: (-0.2 + j) * s, w: 6, a: 0, b: 1, hook: -0.46 * s, amp: 0.14, c: HERO },
  ];
};
/**
 * Rüzgâr kurdelesi: `(x, y)`'den birim `(ux, uy)` yönünde, ucu tam `L`, eni tam `W` (hasar şeridi). `near` kahramanın
 * önünden başlama payı (px). Kare `f` (`GALE_T`).
 */
function galePad(
  x: number,
  y: number,
  ux: number,
  uy: number,
  L: number,
  W: number,
  near: number,
  v: number,
  f: number,
  rich: boolean,
): readonly [p: Pad, cx: number, cy: number] {
  const p = new Pad(Math.ceil(Math.hypot(L / 2, W / 2)) + 3),
    cx = Math.round(x + (ux * L) / 2),
    cy = Math.round(y + (uy * L) / 2),
    ox = x - cx,
    oy = y - cy,
    head = [0.6, 1, 1, 1, 1, 1, 1][f],
    reel = [0, 0, 0.06, 0.26, 0.48, 0.68, 0.84][f],
    keep = [1, 1, 1, 0.9, 0.78, 0.6, 0.42][f],
    slim = [1, 1.15, 1, 0.8, 0.6, 0.42, 0.3][f],
    H = W / 2,
    seed = 60 + v * 23,
    // sınırın dışına piksel yok: uç `L`, yan `W/2`
    put = (u: number, q: number, c: number) => {
      if (!c || u > L - 0.5 || u < near || Math.abs(q) > H - 0.4) return;
      p.set(ox + u * ux - q * uy, oy + u * uy + q * ux, c);
    };
  strands(v, rich).forEach((s, id) => {
    const rc = Math.abs(s.hook) * H,
      end = near + (L - near) * s.b * head - (rc ? rc + s.w * 0.4 : 0),
      from = near + (L - near) * (s.a + (s.b - s.a) * reel),
      ph = hsh(seed, id) * 6.28 + f * 0.5,
      vAt = (u: number) => {
        const t = (u - near) / (L - near);
        return H * (s.v + (s.to - s.v) * t * t + s.amp * Math.sin(t * 5.5 + ph) * (0.4 + 0.6 * t));
      },
      w = Math.max(1, s.w * slim),
      len = end - from + (rc ? rc * 4.4 : 0);
    if (len <= 4) return;
    const P: [number, number][] = [];
    for (let u = from; u <= end; u += 0.7) P.push([u, vAt(u)]);
    if (rc && P.length) {
      // uçta kıvrım: sarmal, içe doğru küçülür
      const q0 = vAt(end),
        sg = Math.sign(s.hook);
      for (let a = 0; a < 4.9; a += 0.7 / Math.max(2, rc)) {
        const r = rc * (1 - (a / 4.9) * 0.55);
        P.push([end + Math.sin(a) * r, q0 + sg * (rc - Math.cos(a) * r)]);
      }
    }
    const n = P.length,
      pass = (dark: boolean) => {
        for (let i = 0; i < n; i++) {
          const t = i / n;
          if (keep < 1 && hsh(seed + 7 + id, Math.floor(i / 11)) > keep * (0.5 + 0.7 * t)) continue;
          const [u, q] = P[i],
            [a, b] = P[Math.min(n - 1, i + 1)],
            [a0, b0] = P[Math.max(0, i - 1)],
            D = Math.hypot(a - a0, b - b0) || 1,
            nx = -(b - b0) / D,
            ny = (a - a0) / D,
            // tel gibi başlar, başa doğru dolar, uçta incelir
            h = Math.max(0.5, (w / 2) * Math.min(1, 0.2 + t * 1.7) * Math.min(1, 0.45 + (1 - t) * 3));
          if (dark) {
            if (s.c[2] && s.w > 1) for (const e of [h + 0.6, h + 1.2]) put(u + nx * e, q + ny * e, s.c[2]);
          } else
            for (let e = -h; e <= h; e += 0.6)
              put(
                u + nx * e,
                q + ny * e,
                f === 1 && s.w > 1 ? HOT : Math.abs(e) < h * 0.45 || h < 0.8 ? s.c[0] : s.c[1],
              );
        }
      };
    pass(true);
    pass(false);
  });
  return [p, cx, cy];
}
export const gale = (...a: Parameters<typeof galePad>): Runs => runsOf(...galePad(...a));
/** Aynı kurdele, ucu çapada (ulti cephesi: dokuya alınır, ön çizgide koşar). */
export function galeCell(ang: number, L: number, W: number, v: number, f: number): Cell {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    [p, cx, cy] = galePad(-c * L, -s * L, c, s, L, W, 2, v, f, false),
    o = p.cell();
  return { ...o, ax: o.ax - cx, ay: o.ay - cy };
}
