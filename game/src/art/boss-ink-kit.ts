import type { Pt } from './cel';
import type { EntranceArt } from './entrance-art';
import { INK, InkPad, inPoly, smooth, type InkFrame, type Mask } from './pinar-ink';

/**
 * Mürekkep dilinde boss araçları (ince piksel; Cenk 2026-12-23). Boss'un eski iskeleti (120×140 birim) aynen kullanılır:
 * `bossPad(w, h, S)` birim başına `S` piksel açar (2: giriş ve VS figürü, 1: büst), şekiller birimle yazılır, yüz
 * haritaları pikselle basılır. Örnek: `mute-ink-figure.ts`.
 *
 * 1. `at(o, a)` eklem çerçevesi: `.p(u, v)` nokta, `.m(maske)` yerel maskeyi tuvale taşır, `.poly(...)` yerel çokgen.
 * 2. `taper` (kol, bacak, parmak), `ribbon` (kravat), `quadUv` (ekran, kâğıt), `reach` (iki kolu aynı boyda tutan dirsek).
 * 3. `stamp` göz/ağız haritasını başın eğimine göre kaydırır: harita dönmez, satır ve sütun kayar, delik açılmaz.
 * 4. `inkEntrance` bugünkü giriş verisine ince kareleri takar: süre, ses, ölçü birimi ve kare sırası aynı.
 */
export type Spot = [string, Mask];
export type Node = [number, number, number];
export type Quad = [Pt, Pt, Pt, Pt];

export const bossPad = (w: number, h: number, S: number) => new InkPad(w * S, h * S, S, [0, 0], [0, 0], S);

export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** eklem çerçevesi: `o` merkezli, `a` radyan (artı sağa yatar) */
export interface Joint {
  o: Pt;
  a: number;
  p(u: number, v: number): Pt;
  m(f: Mask): Mask;
  poly(...p: Pt[]): Mask;
  soft(...p: Pt[]): Mask;
  limb(...n: Node[]): Mask;
}
export function at(o: Pt, a: number): Joint {
  const s = Math.sin(a),
    k = Math.cos(a),
    p = (u: number, v: number): Pt => [o[0] + u * k - v * s, o[1] + u * s + v * k],
    all = (q: Pt[]) => q.map((c) => p(...c));
  return {
    o,
    a,
    p,
    m: (f) => (x, y) => f((x - o[0]) * k + (y - o[1]) * s, -(x - o[0]) * s + (y - o[1]) * k),
    poly: (...q) => inPoly(all(q)),
    soft: (...q) => inPoly(smooth(all(q))),
    limb: (...n) => taper(...n.map(([u, v, r]): Node => [...p(u, v), r])),
  };
}

/** Yarıçapı yol boyunca değişen parça. */
export function taper(...n: Node[]): Mask {
  const x0 = Math.min(...n.map((q) => q[0] - q[2])),
    x1 = Math.max(...n.map((q) => q[0] + q[2])),
    y0 = Math.min(...n.map((q) => q[1] - q[2])),
    y1 = Math.max(...n.map((q) => q[1] + q[2]));
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    for (let i = 1; i < n.length; i++) {
      const [ax, ay, ar] = n[i - 1],
        [bx, by, br] = n[i],
        ex = bx - ax,
        ey = by - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      if ((x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2 <= (ar + (br - ar) * t) ** 2) return true;
    }
    return false;
  };
}

/** Şerit (kravat): omurga noktaları ve yarı genişlikler. */
export function ribbon(p: Pt[], w: number[]): Pt[] {
  const a: Pt[] = [],
    b: Pt[] = [];
  p.forEach((q, i) => {
    const u = p[Math.max(0, i - 1)],
      v = p[Math.min(p.length - 1, i + 1)],
      d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1,
      nx = -(v[1] - u[1]) / d,
      ny = (v[0] - u[0]) / d;
    a.push([q[0] + nx * w[i], q[1] + ny * w[i]]);
    b.unshift([q[0] - nx * w[i], q[1] - ny * w[i]]);
  });
  return [...a, ...b];
}

/** Dörtgenin (sü, sağü, sağa, sola) içini [0,1]² koordinatına çevirir; dışı null. */
export function quadUv([A, B, C, D]: Quad): (x: number, y: number) => Pt | null {
  const e: Pt = [B[0] - A[0], B[1] - A[1]],
    f: Pt = [D[0] - A[0], D[1] - A[1]],
    g: Pt = [A[0] - B[0] + C[0] - D[0], A[1] - B[1] + C[1] - D[1]],
    k2 = g[0] * f[1] - g[1] * f[0];
  return (x, y) => {
    const hx = x - A[0],
      hy = y - A[1],
      k1 = e[0] * f[1] - e[1] * f[0] + hx * g[1] - hy * g[0],
      k0 = hx * e[1] - hy * e[0];
    let t: number;
    if (Math.abs(k2) < 1e-4) t = -k0 / k1;
    else {
      const w = k1 * k1 - 4 * k0 * k2;
      if (w < 0) return null;
      const r = Math.sqrt(w);
      t = (-k1 - r) / (2 * k2);
      if (t < 0 || t > 1) t = (-k1 + r) / (2 * k2);
    }
    const dx = e[0] + g[0] * t,
      dy = e[1] + g[1] * t,
      s = Math.abs(dx) > Math.abs(dy) ? (hx - f[0] * t) / dx : (hy - f[1] * t) / dy;
    return s < 0 || s > 1 || t < 0 || t > 1 ? null : [s, t];
  };
}

/** Omuz ve ele göre dirsek: üst kol `u`, ön kol `f` sabit; `hint` hangi yana büküldüğünü söyler. Uzakta kol orantılı uzar. */
export function reach(s: Pt, h: Pt, hint: Pt, u: number, f: number): Pt {
  const d = Math.hypot(h[0] - s[0], h[1] - s[1]) || 1,
    k = Math.max(1, d / (u + f - 0.4)),
    a = u * k,
    b = f * k,
    c = Math.max(-a, Math.min(a, (a * a - b * b + d * d) / (2 * d))),
    n = Math.sqrt(Math.max(0, a * a - c * c)),
    ex = (h[0] - s[0]) / d,
    ey = (h[1] - s[1]) / d,
    side = Math.sign(ex * (hint[1] - s[1]) - ey * (hint[0] - s[0])) || 1;
  return [s[0] + ex * c - ey * n * side, s[1] + ey * c + ex * n * side];
}

/** Piksel haritası; sol üstü çerçevenin (u, v) noktasında, eğim kadar satır/sütun kayar. */
export function stamp(
  pad: InkPad,
  j: Joint,
  u: number,
  v: number,
  rows: string[],
  key: Record<string, string>,
) {
  const [x, y] = j.p(u, v).map((q) => Math.round(q * pad.k)),
    s = Math.sin(j.a),
    w = rows[0].length,
    m = Math.ceil(Math.max(w, rows.length) * Math.abs(s)) + 1;
  for (let Y = -m; Y < rows.length + m; Y++)
    for (let X = -m; X < w + m; X++) {
      const r = Y - Math.round(X * s),
        c = X + Math.round(r * s),
        q = rows[r]?.[c];
      if (q && key[q]) pad.px(key[q], x + X, y + Y);
    }
}

/** Dolu piksellerin üstüne, dörtgenin içini (s, t)'ye göre boyar (ekran, tuş takımı). */
export function fillQuad(pad: InkPad, q: Quad, f: (s: number, t: number) => string | null) {
  const uv = quadUv(q),
    { w, h, k } = pad;
  const lo = [0, 1].map((i) => Math.floor(Math.min(...q.map((p) => p[i])) * k)),
    hi = [0, 1].map((i) => Math.ceil(Math.max(...q.map((p) => p[i])) * k));
  for (let y = Math.max(0, lo[1]); y < Math.min(h, hi[1]); y++)
    for (let x = Math.max(0, lo[0]); x < Math.min(w, hi[0]); x++) {
      const p = uv((x + 0.5) / k, (y + 0.5) / k),
        c = p && f(...p);
      if (c) pad.px(c, x, y);
    }
}

/** Savuruş izi: hilal, dışı beyaz, içe doğru iki sert ton; `a0 → a1` derece (saat yönü artı), kalınlık uca doğru açılır. */
export function slash(
  pad: InkPad,
  [cx, cy]: Pt,
  ro: number,
  th: number,
  a0: number,
  a1: number,
  flat: number,
  [hi, mid, lo]: [string, string, string],
) {
  const at2 = (x: number, y: number) => {
    let a = (Math.atan2((y - cy) * flat, x - cx) * 180) / Math.PI;
    while (a < a0) a += 360;
    const q = (a - a0) / (a1 - a0),
      // önde yuvarlanır: kesik uç kalmaz
      w = th * q * Math.sqrt(1 - Math.max(0, (q - 0.86) / 0.14) ** 2);
    return a > a1 || w <= 0 ? -1 : (ro - Math.hypot(x - cx, (y - cy) * flat)) / Math.max(1, w);
  };
  pad.shape((x, y) => at2(x, y) >= 0 && at2(x, y) <= 1, lo, [
    [mid, (x, y) => at2(x, y) < 0.68],
    [hi, (x, y) => at2(x, y) < 0.3],
  ]);
}

/**
 * Boss'un bugünkü giriş verisi + ince piksel kareleri. Ölçüler (ayak, `main`, parıltı, `vs`) bugünkü biriminde kalır;
 * kare birim başına `px` piksel taşır (tuval `w·px × h·px`), motor figürü `ölçek / px` ile basar. Süre ve ses aynı.
 */
export type InkEntrance = EntranceArt & { px: number };
export const inkEntrance = (a: EntranceArt, frames: Record<string, () => InkFrame>, px = 2): InkEntrance => ({
  ...a,
  frames: frames as EntranceArt['frames'],
  px,
});

/** Eski altı tonlu rampa (`cel.ts` `tones`: çizgi, iki gölge, taban, iki ışık) → yeni gölge, taban, ışık. */
export type InkRamp = [old: string[], ink: [shade: string, base: string, hi: string]];
/**
 * Saha karesini mürekkep diline indirir; çizim, silüet ve kare boyu değişmez. Rampanın çizgisi mürekkep olur, iki gölge
 * tek gölgeye, ilk ışık tabana iner, en parlak ton tek leke kalır. Verilmeyen renkler (uyarı, ışık, ekran, kâğıt) aynen
 * durur. Figürün altındaki dış çizgi 1 px kalınlaşır (kahramanların saha setindeki sert gölge); `foot` satırından
 * aşağısı (yer gölgesi) dokunulmaz.
 */
export function toInk(
  f: InkFrame,
  ramps: InkRamp[],
  foot: number,
  /** rampa dışı tek renkler: eski → yeni */
  swap: Record<string, string> = {},
): InkFrame {
  const { w, h } = f,
    s = f.pixels(),
    o = new Uint8ClampedArray(s),
    n = (c: string) => parseInt(c.slice(1), 16),
    map = new Map(
      ramps.flatMap(([old, [shade, base, hi]]) =>
        [INK, shade, shade, base, base, hi].map((c, i): [number, number] => [n(old[i]), n(c)]),
      ),
    ),
    rgb = (i: number) => (s[i] << 16) | (s[i + 1] << 8) | s[i + 2],
    put = (i: number, c: number) => o.set([c >> 16, (c >> 8) & 255, c & 255, 255], i);
  for (const [a, b] of Object.entries(swap)) map.set(n(a), n(b));
  for (let i = 0; i < s.length; i += 4) {
    if (s[i + 3]) {
      const c = map.get(rgb(i));
      if (c !== undefined) put(i, c);
    } else if (i >= w * 4 && i < foot * w * 4) {
      const u = i - w * 4;
      if (s[u + 3] && rgb(u) === n(INK)) put(i, n(INK));
    }
  }
  return { w, h, pixels: () => o };
}

/** Son kat: figür (S 2) 1 px kalın kontur + (2, 2) gölge, büst (S 1) yalnız (1, 1) gölge. */
export const finish = (pad: InkPad, S: number): InkFrame =>
  S > 1 ? pad.frame(1, [2, 2]) : pad.frame(0, [1, 1]);
export { INK };
