/**
 * Aynı çizim, iki kat ayrıntı: `art/cel.ts` figürü biçimle (küre, kapsül, çokgen) anlatır; bant (`record`) bu adımları
 * iki kat sık örneklemeyle yeniden boyar. Piksel büyütülmez: eğriler gerçek çözünürlükte çıkar, dış ve iç çizgi yine
 * 1 px kalır, harf haritaları (göz, ağız) köşe yumuşatmasıyla (Scale2x kuralı) incelir. Prologdaki yakın planlar içindir:
 * yüz tek yerden gelir (`<ad>-art.ts` değişince burası da değişir). Saf, DOM yok.
 */
import { Cel, record, walk, type Pt, type Stroke, type Tones } from './cel';

const INK = 0x15171c;
const hex = (c: string) => parseInt(c.slice(1), 16);
const blend = (a: number, b: number, k: number) =>
  [16, 8, 0].reduce((v, s) => v | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);

export interface Bitmap {
  w: number;
  h: number;
  /** 0xRRGGBB, boş = -1 */
  px: Int32Array;
  /** sol üst pikselin sahne koordinatı (sahne boyu katmanlarda eksi) */
  x0?: number;
  y0?: number;
}

/** Harf haritasını iki kat incelt: köşe, iki komşusu aynı ve kendisinden farklıysa o komşuyu alır. */
function scale2x(rows: readonly string[]): string[] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? ' ',
    w = Math.max(...rows.map((r) => r.length)),
    out: string[] = [];
  for (let y = 0; y < rows.length; y++) {
    let a = '',
      b = '';
    for (let x = 0; x < w; x++) {
      const e = at(x, y),
        u = at(x, y - 1),
        l = at(x - 1, y),
        r = at(x + 1, y),
        d = at(x, y + 1),
        ok = u !== d && l !== r;
      a += (ok && l === u ? l : e) + (ok && u === r ? r : e);
      b += (ok && l === d ? l : e) + (ok && d === r ? r : e);
    }
    out.push(a, b);
  }
  return out;
}

/**
 * Mürekkep dili (`art/pinar-ink.ts` ile aynı): 0 kapalı · 1 sakin (arka plan): iki ton + parlama, ince iç çizgi ·
 * 2 ön plan: iç çizgiler de mürekkep, gölge yanında 2 px.
 */
export type Ink = 0 | 1 | 2;

/** Banttaki adımları `K` kat sık tuvale boya; kenardan taşan kırpılır. */
export function repaint(
  strokes: readonly Stroke[],
  w0: number,
  h0: number,
  K: 1 | 2 = 2,
  ink: Ink = 0,
  /** çizim koordinatı (0, 0) tuvalin bu pikseline düşer */
  ox = 0,
  oy = 0,
): Bitmap {
  const w = w0 * K,
    h = h0 * K,
    part = new Int16Array(w * h).fill(-1),
    tone = new Uint8Array(w * h),
    over = new Int32Array(w * h).fill(-1),
    glow = new Int32Array(w * h).fill(-1),
    front = new Int32Array(w * h).fill(-1),
    ramps: Tones[] = [];
  const block = (U: number, V: number, f: (i: number) => void) => {
    const X = U + ox * K,
      Y = V + oy * K;
    for (let b = 0; b < K; b++)
      for (let a = 0; a < K; a++)
        if (X + a >= 0 && Y + b >= 0 && X + a < w && Y + b < h) f((Y + b) * w + X + a);
  };
  const dot = (c: number, X: number, Y: number, id?: number) =>
    block(X, Y, (i) => {
      if (id === undefined || part[i] === id) over[i] = c;
    });
  const fine = (p: Pt): Pt => [p[0] * K, p[1] * K];
  for (const s of strokes) {
    switch (s[0]) {
      case 'fill': {
        const [, ramp, box, f, o] = s,
          id = ramps.push(ramp) - 1,
          x0 = Math.max(0, (Math.floor(box[0]) + ox) * K),
          y0 = Math.max(0, (Math.floor(box[1]) + oy) * K),
          x1 = Math.min(w - 1, (Math.ceil(box[2]) + ox) * K + K - 1),
          y1 = Math.min(h - 1, (Math.ceil(box[3]) + oy) * K + K - 1),
          hit: number[] = [];
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const t = f((x + 0.5) / K - ox, (y + 0.5) / K - oy);
            if (t > 0) hit.push(y * w + x, t);
          }
        if (o.cast) {
          const own = new Uint8Array(w * h);
          for (let i = 0; i < hit.length; i += 2) own[hit[i]] = 1;
          for (let i = 0; i < hit.length; i += 2) {
            const cx: number = (hit[i] % w) + o.cast[0] * K,
              cy: number = Math.floor(hit[i] / w) + o.cast[1] * K,
              j = cy * w + cx;
            if (cx < 0 || cy < 0 || cx >= w || cy >= h || own[j] || part[j] < 0) continue;
            own[j] = 1;
            if (tone[j] > 1) tone[j] = Math.max(1, Math.min(tone[j] - 1, 3));
          }
        }
        for (let i = 0; i < hit.length; i += 2) {
          part[hit[i]] = id;
          tone[hit[i]] = hit[i + 1];
          over[hit[i]] = -1;
        }
        const edge = o.edge ?? 'all';
        if (edge !== 'none')
          for (let i = 0; i < hit.length; i += 2) {
            const j = hit[i],
              x = j % w,
              lo = (k: number, ok: boolean) => ok && part[k] >= 0 && part[k] < id,
              lit = lo(j - 1, x > 0) || lo(j - w, j >= w),
              shade =
                lo(j + 1, x < w - 1) ||
                lo(j + w, j + w < w * h) ||
                (ink === 2 && hit.length > 160 && (lo(j + 2, x < w - 2) || lo(j + 2 * w, j + 2 * w < w * h)));
            if (shade || (lit && edge === 'all')) tone[j] = 0;
          }
        break;
      }
      case 'crease': {
        const [, id, d, pts] = s,
          seen = new Set<number>();
        for (let k = 0; k < pts.length - 1; k++)
          walk(fine(pts[k]), fine(pts[k + 1]), (x, y) =>
            block(x, y, (i) => {
              if (part[i] !== id || seen.has(i)) return;
              seen.add(i);
              if (tone[i] > 0) tone[i] = Math.max(1, Math.min(5, tone[i] + d));
            }),
          );
        break;
      }
      case 'px':
        dot(hex(s[1]), Math.round(s[2]) * K, Math.round(s[3]) * K, s[4]);
        break;
      case 'line': {
        const [, c, pts, id] = s,
          v = hex(c);
        if (pts.length === 1) dot(v, Math.round(pts[0][0]) * K, Math.round(pts[0][1]) * K, id);
        for (let k = 0; k < pts.length - 1; k++)
          walk(fine(pts[k]), fine(pts[k + 1]), (x, y) => dot(v, x, y, id));
        break;
      }
      case 'box': {
        const [, c, x, y, bw, bh] = s;
        for (let b = 0; b < bh; b++)
          for (let a = 0; a < bw; a++) dot(hex(c), Math.round(x + a) * K, Math.round(y + b) * K);
        break;
      }
      case 'stamp': {
        const [, x, y, rows, key] = s;
        (K === 2 ? scale2x(rows) : rows).forEach((r, b) => {
          for (let a = 0; a < r.length; a++) {
            const X = (Math.round(x) + ox) * K + a,
              Y = (Math.round(y) + oy) * K + b;
            if (key[r[a]] && X >= 0 && Y >= 0 && X < w && Y < h) over[Y * w + X] = hex(key[r[a]]);
          }
        });
        break;
      }
      default: {
        const t = s[0] === 'light' ? glow : front;
        for (let y = K; y < h - K; y++)
          for (let x = K; x < w - K; x++) {
            const c = s[1]((x + 0.5) / K - ox, (y + 0.5) / K - oy);
            if (c) t[y * w + x] = hex(c);
          }
      }
    }
  }
  const flat: readonly (readonly number[])[] = ink
    ? ramps.map((r) => {
        const c = r,
          sh = blend(c[1], c[2], ink === 2 ? 0.55 : 0.75);
        return [ink === 2 ? INK : c[0], sh, sh, c[3], ink === 2 ? c[4] : c[3], c[4]];
      })
    : ramps;
  const px = new Int32Array(w * h).fill(-1),
    on = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < w && y < h && (part[y * w + x] >= 0 || over[y * w + x] >= 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      px[i] =
        front[i] >= 0
          ? front[i]
          : over[i] >= 0
            ? over[i]
            : part[i] >= 0
              ? flat[part[i]][tone[i]]
              : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)
                ? INK
                : glow[i];
    }
  return { w, h, px };
}

/** Göz haritasını kapat: açıklık kapak rengini alır, kirpik alt kenara iner. Göz = içinde iris (`E`) olan harita. */
function shutEye(rows: readonly string[], key: Record<string, string>, lid: string) {
  const open = (c: string | undefined) => !!c && 'wWEIig'.includes(c),
    k = { ...key, '~': key.v ?? lid };
  return {
    key: k,
    rows: rows.map((r, y) =>
      [...r]
        .map((c, x) => {
          if (open(c)) return open(rows[y + 1]?.[x]) ? '~' : 'l';
          return c === 'l' && open(rows[y + 1]?.[x]) ? '~' : c;
        })
        .join(''),
    ),
  };
}

export interface FineOpt {
  /** örnekleme sıklığı (1: figürün kendi boyu) */
  k?: 1 | 2;
  /** gözler kapalı (uyku) */
  shut?: string;
  ink?: Ink;
}
/** Figürün çizim adımları: kurulan son tuval. Bazı figürler (Mehmet) tuvali `pixels()` sırasında kurar. */
export function tapeOf(draw: () => unknown): [Cel, Stroke[]] {
  let last: [Cel, Stroke[]] | undefined;
  for (const e of record(() => {
    const r = draw() as { pixels?: () => unknown } | undefined;
    if (!(r instanceof Cel)) r?.pixels?.();
  }))
    last = e;
  return last!;
}
/** `draw`un kurduğu son tuval; figürün kendi ışığı (iz, halka) çizilmez, ışığı sahne verir. */
export function fine(draw: () => unknown, o: FineOpt = {}): Bitmap {
  const [cv, tape] = tapeOf(draw),
    strokes = tape
      .filter((s) => s[0] !== 'light')
      .map((s): Stroke => {
        if (!o.shut || s[0] !== 'stamp' || !s[4].E || !s[3].some((r) => r.includes('E'))) return s;
        const e = shutEye(s[3], s[4], o.shut);
        return ['stamp', s[1], s[2], e.rows, e.key];
      });
  return repaint(strokes, cv.w, cv.h, o.k ?? 2, o.ink);
}
