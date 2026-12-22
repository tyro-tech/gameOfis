/**
 * Prolog sahnelerinin tuvali (Cenk 2026-12-22, "boss girişlerindeki gibi"): 288×162 düz renk tamponu, sahne ışığı ve
 * figür yerleştirme. Figürler `heroFigure`'den iki kat ayrıntıyla gelir (`art/cel-fine.ts`), sahnenin tek ışığı `relight`
 * ile üstlerine düşer: ortam rengi çarpan, ışık kaynağı kademeli (3 basamak), silüetin ışığa bakan kenarı çizgi alır.
 * Saf (DOM yok); tuvale `ui`/`scenes` tarafı koyar.
 */
import { Cel, record, type Pt, type Tones } from './cel';
import { fine, repaint, type Bitmap, type Ink } from './cel-fine';
import { heroFigure } from './hero-look';
import { INK_PAL } from './pinar-ink';
import type { PersonaId } from '../data';
import type { SceneOpts } from './cutscenes';

export type { Bitmap } from './cel-fine';
export const PW = 288,
  PH = 162;
export type RGB = readonly [number, number, number];
export const INK = 0x15171c;
export const hx = (c: string) => parseInt(c.slice(1), 16);
const ch = (c: number, s: number) => (c >> s) & 255;
/** a → b karışım (k 0..1) */
export function mix(a: number, b: number, k: number) {
  const q = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * k);
  return (q(16) << 16) | (q(8) << 8) | q(0);
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** yumuşak geçiş (0..1) */
export const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
/** `t` anında [a, b] aralığının ilerlemesi */
export const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

/** Bir kez hesapla (`warm` listesindeki işler de bunu çağırır). */
export function lazy<T>(f: () => T): () => T {
  let v: { x: T } | undefined;
  return () => (v ??= { x: f() }).x;
}

/** Sahne: `draw` her karede; `warm` ağır karelerin üretimi, sahne sürerken birer birer çağrılır. */
export interface PrologScene {
  draw(s: Stage, t: number, o: SceneOpts): void;
  warm: readonly ((o: SceneOpts) => unknown)[];
}

// ---------------------------------------------------------------- bit eşlem işleri
export function bitmap(w: number, h: number, f?: (x: number, y: number) => number): Bitmap {
  const px = new Int32Array(w * h).fill(-1);
  if (f) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = f(x, y);
  return { w, h, px };
}
/** Hacimli çizim, tuval çözünürlüğünde (1:1), mürekkep dilinde (`Ink`: 1 arka plan, 2 ön plan). */
export function cel(w: number, h: number, draw: (c: Cel) => void, ink: Ink = 1): Bitmap {
  let c!: Cel;
  const tape = record(() => {
    c = new Cel(w, h);
    draw(c);
  });
  return repaint(tape.get(c)!, w, h, 1, ink);
}
/** Ön plan parçası: iç çizgiler de mürekkep. */
export const celInk = (w: number, h: number, draw: (c: Cel) => void) => cel(w, h, draw, 2);
/** Dış kontur `out` px kalınlaşır, mürekkep gölge `[sx, sy]` px sağ alta kayar (ön plan; ışıktan SONRA). */
export function inked(b: Bitmap, out = 1, sx = 2, sy = 2): Bitmap {
  const { w, h, px } = b,
    at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] >= 0;
  return bitmap(w, h, (x, y) => {
    if (px[y * w + x] >= 0) return px[y * w + x];
    for (let v = -out; v <= out; v++)
      for (let u = -out; u <= out; u++)
        if (u * u + v * v <= out * out + 0.3 && (at(x + u, y + v) || at(x + u - sx, y + v - sy))) return INK;
    return -1;
  });
}
/** Kutuyu kes; `keep` (x, y kaynak pikseli) false dönerse piksel boşalır. */
export function crop(
  b: Bitmap,
  x0: number,
  y0: number,
  w: number,
  h: number,
  keep?: (x: number, y: number) => boolean,
) {
  return bitmap(w, h, (x, y) => {
    const X = x + x0,
      Y = y + y0;
    return X < 0 || Y < 0 || X >= b.w || Y >= b.h || (keep && !keep(X, Y)) ? -1 : b.px[Y * b.w + X];
  });
}
/** 90° saat yönünde çevir (kayıpsız): baş tepesi sağa bakar, yüz yan yatar. */
export const turnCW = (b: Bitmap) => bitmap(b.h, b.w, (x, y) => b.px[(b.h - 1 - x) * b.w + y]);
export const mirror = (b: Bitmap) => bitmap(b.w, b.h, (x, y) => b.px[y * b.w + b.w - 1 - x]);

export interface Light {
  /** ortam: renk çarpanı */
  amb: RGB;
  /** ışık kaynağı (bit eşlem pikseli): yarıçap içinde 3 basamak; `col` çarpan, `k` en yakın basamağın gücü */
  key?: { x: number; y: number; r: number; col: RGB; k: number };
  /** silüetin ışığa bakan kenarı: yön (piksel), renk, güç */
  rim?: { dx: number; dy: number; col: string; k: number; n?: number };
  /** çizimde hazır duran arka ışığın (`INK_PAL.rim`) bu sahnedeki rengi; verilmezse `rim.col` */
  back?: string;
}
/** Figürü sahnenin ışığına al. Dış çizgi mürekkep kalır. */
export function relight(b: Bitmap, l: Light): Bitmap {
  const { w, h, px } = b,
    out = bitmap(w, h),
    rim = l.rim && { ...l.rim, c: hx(l.rim.col) },
    back = l.back ?? l.rim?.col,
    BACK = hx(INK_PAL.rim),
    solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] >= 0;
  const memo = new Map<number, number>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = px[y * w + x];
      if (c < 0) continue;
      let step = 0;
      if (l.key) {
        const d = Math.hypot(x - l.key.x, y - l.key.y) / l.key.r;
        step = d < 0.45 ? 3 : d < 0.72 ? 2 : d < 1 ? 1 : 0;
      }
      const id = c * 4 + step;
      let v = memo.get(id);
      if (v === undefined) {
        const a = l.amb,
          k = step && l.key ? (l.key.k * step) / 3 : 0,
          q = (s: number, i: number) => {
            const e = ch(c, s),
              m = a[i] * (1 - k) + (l.key ? l.key.col[i] * k : 0);
            return Math.round(clamp(e * m, 0, 255));
          };
        // mürekkep çizgi ortamla kaybolmaz
        v = c === INK ? INK : c === BACK && back ? hx(back) : (q(16, 0) << 16) | (q(8, 1) << 8) | q(0, 2);
        memo.set(id, v);
      }
      if (rim && c !== INK) {
        const n = rim.n ?? 2;
        for (let j = 1; j <= n; j++)
          if (
            !solid(
              x + Math.round(rim.dx * j) + Math.sign(rim.dx),
              y + Math.round(rim.dy * j) + Math.sign(rim.dy),
            )
          ) {
            v = mix(v, rim.c, rim.k * (j === 1 ? 1 : 0.55));
            break;
          }
      }
      out.px[y * w + x] = v;
    }
  return out;
}

// ---------------------------------------------------------------- tuval
export class Stage {
  readonly px = new Int32Array(PW * PH);
  copy(from: Int32Array) {
    this.px.set(from);
    return this;
  }
  rect(c: number, x: number, y: number, w: number, h: number, k = 1) {
    const x0 = Math.max(0, Math.round(x)),
      y0 = Math.max(0, Math.round(y)),
      x1 = Math.min(PW, Math.round(x) + Math.round(w)),
      y1 = Math.min(PH, Math.round(y) + Math.round(h));
    for (let Y = y0; Y < y1; Y++)
      for (let X = x0; X < x1; X++) {
        const i = Y * PW + X;
        this.px[i] = k < 1 ? mix(this.px[i], c, k) : c;
      }
    return this;
  }
  /** Düşey geçiş, sert basamaklarla: [y, renk] durakları */
  bands(stops: readonly (readonly [number, string])[], step = 5, x = 0, w = PW) {
    for (let y = stops[0][0]; y < stops[stops.length - 1][0]; y++) {
      const q = Math.floor(y / step) * step;
      let i = 0;
      while (i < stops.length - 2 && q >= stops[i + 1][0]) i++;
      const [a, ca] = stops[i],
        [b, cb] = stops[i + 1];
      this.rect(mix(hx(ca), hx(cb), clamp((q - a) / (b - a))), x, y, w, 1);
    }
    return this;
  }
  poly(c: number, p: readonly Pt[], k = 1) {
    const ys = p.map((q) => q[1]),
      y0 = Math.max(0, Math.floor(Math.min(...ys))),
      y1 = Math.min(PH - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) {
      const cut: number[] = [],
        Y = y + 0.5;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (p[i][1] > Y !== p[j][1] > Y)
          cut.push(((p[j][0] - p[i][0]) * (Y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]);
      cut.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) {
        const a = Math.round(cut[i]);
        this.rect(c, a, y, Math.round(cut[i + 1]) - a, 1, k);
      }
    }
    return this;
  }
  line(c: number, a: Pt, b: Pt, k = 1) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let i = 0; i <= n; i++)
      this.rect(c, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 1, 1, k);
    return this;
  }
  blit(b: Bitmap, x: number, y: number, k = 1) {
    const X0 = Math.round(x),
      Y0 = Math.round(y),
      x0 = Math.max(0, -X0),
      x1 = Math.min(b.w, PW - X0),
      y1 = Math.min(b.h, PH - Y0);
    for (let v = Math.max(0, -Y0); v < y1; v++)
      for (let u = x0; u < x1; u++) {
        const c = b.px[v * b.w + u];
        if (c < 0) continue;
        const i = (v + Y0) * PW + u + X0;
        this.px[i] = k < 1 ? mix(this.px[i], c, k) : c;
      }
    return this;
  }
  /** Işık havuzu: elips içinde sert basamaklarla renge doğru karışım (0 = kaynak, 1 = kenar) */
  glow(c: number, cx: number, cy: number, rx: number, ry: number, k: number, steps = 4) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(PH, cy + ry); y++)
      for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(PW, cx + rx); x++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d >= 1) continue;
        const i = y * PW + x;
        this.px[i] = mix(this.px[i], c, (k * Math.ceil((1 - d) * steps)) / steps);
      }
    return this;
  }
  /** Kenar karartması: köşelerde birikir (süper elips), üç yumuşak basamak */
  vignette(c: number, k = 0.35) {
    for (let y = 0; y < PH; y++) {
      const v = Math.abs((y + 0.5 - PH / 2) / (PH / 2)) ** 3;
      for (let x = 0; x < PW; x++) {
        const d = v + Math.abs((x + 0.5 - PW / 2) / (PW / 2)) ** 3;
        if (d < 0.9) continue;
        const i = y * PW + x;
        this.px[i] = mix(this.px[i], c, k * (d < 1.15 ? 0.3 : d < 1.45 ? 0.62 : 1));
      }
    }
    return this;
  }
}

// ---------------------------------------------------------------- kahraman
/** `<ad>-art.ts` figürü 164×116 tuvale çizip [13, 6]'dan keser; iki kat ayrıntıda bu pay iki katıdır. */
export const FIG_CROP: Pt = [13, 6];
const FINE = new Map<string, Bitmap>();
/**
 * Figürün karesi, giriş figürüyle aynı köşeden: `k` 2 (yakın plan, iki kat ayrıntı) ya da 1; (x, y) → (kx, ky).
 * `shut`: gözler kapalı.
 */
export function heroFine(id: PersonaId, frame: number, k: 1 | 2 = 2, shut = false): Bitmap {
  const key = `${id}:${frame}:${k}:${shut}`,
    hit = FINE.get(key);
  if (hit) return hit;
  const f = heroFigure(id)!,
    b = crop(
      fine(f.frames[frame], { k, ink: 2, shut: shut ? '#d9a27c' : undefined }),
      FIG_CROP[0] * k,
      FIG_CROP[1] * k,
      f.w * k,
      f.h * k,
    );
  // yalnız oynanan personanın kareleri tutulur (kare başına ~0,17 MB)
  for (const q of FINE.keys()) if (!q.startsWith(`${id}:`)) FINE.delete(q);
  FINE.set(key, b);
  return b;
}

/** Yüzün ortası, iki kat karede. */
export const faceAt = (id: PersonaId): Pt => {
  const [x, y] = heroFigure(id)!.face;
  return [x * 2, y * 2];
};

/** Figürün ten rampası: yanaktaki en üst parçanın tonları (çizim değişirse kendiliğinden izler). */
export function skinOf(id: PersonaId): Tones {
  const f = heroFigure(id)!,
    x = f.face[0] + FIG_CROP[0] - 5.5,
    y = f.face[1] + FIG_CROP[1] + 5.5;
  let out: Tones | undefined;
  for (const [, strokes] of record(() => f.frames[f.idle]()))
    for (const s of strokes) if (s[0] === 'fill' && s[3](x, y) > 0) out = s[1];
  return out!;
}

/** Omuzdaki en üst kumaş rampası: kol kendi giysisinden. */
export function sleeveOf(id: PersonaId): Tones {
  const f = heroFigure(id)!,
    x = f.face[0] + FIG_CROP[0] - 27.5,
    y = 100.5;
  let out: Tones | undefined;
  for (const [, strokes] of record(() => f.frames[f.idle]()))
    for (const s of strokes) if (s[0] === 'fill' && s[3](x, y) > 0) out = s[1];
  return out ?? skinOf(id);
}

/** 7 parçalı saat rakamı: uçları pahlı, `w`×`h`, kalınlık `th`; `off` verilirse sönük parçalar da görünür. */
const SEG: Record<string, string> = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};
export function clockText(
  s: Stage,
  str: string,
  x: number,
  y: number,
  w: number,
  h: number,
  th: number,
  c: number,
) {
  const mid = Math.round((h - th) / 2),
    H = (X: number, Y: number) => {
      for (let j = 0; j < th; j++) {
        const q = Math.abs(j - (th - 1) / 2);
        s.rect(c, X + 1 + q, Y + j, w - 2 - 2 * q, 1);
      }
    },
    V = (X: number, Y: number, l: number) => {
      for (let j = 0; j < th; j++) {
        const q = Math.abs(j - (th - 1) / 2);
        s.rect(c, X + j, Y + 1 + q, 1, l - 2 - 2 * q);
      }
    };
  for (const g of str) {
    if (g === ':') {
      s.rect(c, x, y + Math.round(h * 0.28), th, th).rect(c, x, y + Math.round(h * 0.62), th, th);
      x += th + 4;
      continue;
    }
    for (const k of SEG[g] ?? '') {
      if (k === 'a') H(x, y);
      if (k === 'g') H(x, y + mid);
      if (k === 'd') H(x, y + h - th);
      if (k === 'f') V(x, y, mid + th);
      if (k === 'b') V(x + w - th, y, mid + th);
      if (k === 'e') V(x, y + mid, h - mid);
      if (k === 'c') V(x + w - th, y + mid, h - mid);
    }
    x += w + 4;
  }
}
