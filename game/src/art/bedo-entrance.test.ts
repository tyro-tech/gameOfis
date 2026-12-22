import { describe, expect, it } from 'vitest';
import { BEDO_ENTRANCE as A } from './bedo-entrance';
import { moveFrame, vsFrameOf } from './entrance-art';

const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f().pixels()]));
const at = (n: string, x: number, y: number) => {
  const i = (y * A.w + x) * 4,
    d = px[n];
  return d[i + 3]
    ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    : null;
};
/** ekranın orta sütunları: telefonda görünen pay (sahne) ve VS'te büstün sağ sınırı */
const cols = (n: string, y0 = 0, y1 = A.h) => {
  let lo = A.w,
    hi = 0;
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < A.w; x++) if (at(n, x, y)) [lo, hi] = [Math.min(lo, x), Math.max(hi, x)];
  return [lo, hi];
};

describe('BEDO AI giriş kareleri (art/bedo-entrance.ts)', () => {
  it('her kare 120×140, ayak tabanı 134, yarı saydam piksel yok; ayaklar kıpırdamaz', () => {
    for (const [n, d] of Object.entries(px)) {
      expect(d.length, n).toBe(A.w * A.h * 4);
      for (let i = 3; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) throw new Error(`${n} alfa`);
      const sole = Array.from({ length: A.w }, (_, x) => at(n, x, A.foot - 1));
      expect(sole, n).toContain('#0b0d16');
      expect(
        Array.from({ length: A.w }, (_, x) => at(n, x, A.foot + 2)).every((c) => c === null),
        n,
      ).toBe(true);
    }
  });

  it('verinin andığı her kare var; imza hareketi sıralı, vuruştan önce, ≤ 1,2 sn', () => {
    for (const n of [
      ...A.move.map((m) => m.f),
      ...A.hold,
      ...A.vs.talk,
      A.vs.rest,
      A.vs.blink,
      A.quick,
      A.glint.f,
    ])
      expect(A.frames[n], n).toBeTypeOf('function');
    const ms = A.move.map((m) => m.ms);
    expect([...ms].sort((a, b) => a - b)).toEqual(ms);
    expect(ms[ms.length - 1]).toBeLessThan(A.hitAt);
    expect(A.hitAt).toBeLessThan(1200);
    expect([0, 150, 300, 450, 520, 580].map((t) => moveFrame(A, t))).toEqual([
      'prep0',
      'prep1',
      'prep2',
      'draw0',
      'draw1',
      'hit0',
    ]);
    // hareketi azalt: yalnız duruş ve donan poz
    expect(new Set(Array.from({ length: 90 }, (_, i) => moveFrame(A, i * 10, true)))).toEqual(
      new Set(['prep0', 'hit0']),
    );
  });

  it('göz bandı yarık yarık yanar: her hazırlık karesinde daha çok ışık, vuruşta en çok', () => {
    const lit = (n: string, [x, y, w, h]: readonly [number, number, number, number]) => {
      let k = 0;
      for (let b = y; b < y + h; b++)
        for (let a = x; a < x + w - 14; a++)
          if (['#e8fcff', '#8fe8ff', '#2fd0ff'].includes(at(n, a, b) ?? '')) k++;
      return k;
    };
    const [a, b, c] = ['prep0', 'prep1', 'prep2'].map((n) => lit(n, A.glint.eye));
    expect(a).toBeGreaterThan(4);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(lit('hit0', [5, 30, 62, 24])).toBeGreaterThan(c);
  });

  it('konuşurken ızgara yanar, dinlerken söner; ağız karesi değişir', () => {
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
    // ızgara bandın 10–18 satır altında
    const grill = (n: string) => {
      let k = 0;
      for (let y = 46; y < 57; y++) for (let x = 44; x < 58; x++) if (at(n, x, y) === '#8fe8ff') k++;
      return k;
    };
    expect(grill('vs1')).toBeGreaterThan(5);
    expect(grill('vs2')).toBe(0);
  });

  it('donan poz telefonda sığar: motorun ilk kaymasıyla (+5) görünen 6–103. sütunlar', () => {
    for (const n of A.hold) {
      const [lo, hi] = cols(n);
      expect(lo, n).toBeGreaterThanOrEqual(6);
      expect(hi, n).toBeLessThanOrEqual(103);
    }
  });

  it('VS yerleşimi: baş ve balon ekranın içinde (telefonda sağ sınır ~91. sütun), sol yan boş', () => {
    for (const n of ['vs0', 'vs1', 'vs2', 'vs3']) {
      const [lo, hi] = cols(n, 0, 56);
      expect(hi, n).toBeLessThanOrEqual(91);
      expect(lo, n).toBeGreaterThanOrEqual(36);
      // damganın kaçındığı kutu balonu bütünüyle kapsar
      const [x, y, w, h] = A.vs.keep!;
      for (let b = 0; b < 30; b++)
        for (let a = 76; a < A.w; a++)
          if (at(n, a, b)) expect(a >= x && a < x + w && b >= y && b < y + h, `${n} ${a},${b}`).toBe(true);
    }
  });
});
