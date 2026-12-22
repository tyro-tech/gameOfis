import { describe, expect, it } from 'vitest';
import { moveFrame, vsFrameOf } from './entrance-art';
import { IK_ENTRANCE as A } from './ik-entrance';

describe('İK giriş kareleri', () => {
  const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f()]));
  const opaque = (d: Uint8ClampedArray, w: number, x: number, y: number) => !!d[(y * w + x) * 4 + 3];

  it('her kare 120×140, dolu ve ayakları aynı tabanda', () => {
    for (const [k, c] of Object.entries(px)) {
      expect([c.w, c.h], k).toEqual([A.w, A.h]);
      const d = c.pixels();
      let n = 0,
        foot = 0;
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3]) {
          n++;
          foot = Math.max(foot, Math.floor(i / 4 / c.w));
        }
      expect(n, k).toBeGreaterThan(3500);
      expect(Math.abs(foot - A.foot), k).toBeLessThanOrEqual(2);
    }
  });

  it('dış çizgi #15171c: ışık izi olmayan karede saydam komşulu her piksel çizgidir', () => {
    const c = px.vs2,
      d = c.pixels();
    for (let y = 1; y < c.h - 1; y++)
      for (let x = 1; x < c.w - 1; x++) {
        if (!opaque(d, c.w, x, y)) continue;
        const open = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1],
          ].some(([a, b]) => !opaque(d, c.w, a, b)),
          i = (y * c.w + x) * 4;
        if (open) expect([d[i], d[i + 1], d[i + 2]], `${x},${y}`).toEqual([0x15, 0x17, 0x1c]);
      }
  });

  it('verinin andığı her kare var; imza hareketi sıralı, vuruştan önce, en çok 1,2 sn', () => {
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
  });

  it('kare seçimi: kalem çevirme → duruş → çizgi → donan poz; hareketi azaltta yalnız iki poz', () => {
    expect([0, 80, 130, 200, 300, 460, 520, 580].map((t) => moveFrame(A, t))).toEqual([
      'spin0',
      'spin1',
      'spin2',
      'spin3',
      'prep',
      'draw0',
      'draw1',
      'hit0',
    ]);
    const calm = new Set(Array.from({ length: 120 }, (_, i) => moveFrame(A, i * 10, true)));
    expect([...calm]).toEqual(['spin0', 'hit0']);
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });

  /** `y1`'in üstünde ve `x0`'ın sağında kalan dolu piksellerin sınırı */
  const bounds = (k: string, x0: number, y1: number) => {
    const d = px[k].pixels(),
      b = { l: A.w, r: 0, t: A.h, b: 0 };
    for (let y = 0; y < y1; y++)
      for (let x = x0; x < A.w; x++)
        if (opaque(d, A.w, x, y))
          Object.assign(b, {
            l: Math.min(b.l, x),
            r: Math.max(b.r, x),
            t: Math.min(b.t, y),
            b: Math.max(b.b, y),
          });
    return b;
  };

  it('VS duruşunda kalem bildirilen `keep` kutusunun içinde; kutu telefonda ekrandan taşmaz', () => {
    const [x0, y0, w] = A.vs.keep!;
    // büst kutusu (64 px) telefonda ekranın sağ kenarında biter; 1 px pay
    expect(x0 + w - A.vs.at[0]).toBeLessThanOrEqual(65);
    // kolun üstünde, yüzün sağında yalnız kalem ve el var
    for (const k of ['vs0', 'vs1', 'vs2', 'vs3']) {
      const b = bounds(k, 78, 60);
      expect(b.r, k).toBeLessThan(x0 + w);
      expect(b.t, k).toBeGreaterThanOrEqual(y0);
    }
  });

  it('donan pozda formlar ve klasör kare sütunu 12–103 arasında: telefonda kesilmez', () => {
    for (const k of A.hold) {
      const b = bounds(k, 0, 75);
      expect(b.l, k).toBeGreaterThanOrEqual(12);
      expect(b.r, k).toBeLessThanOrEqual(103);
    }
  });

  it('saçılan form yarısı 22×22, her karesi dolu', () => {
    for (const f of A.prop!.frames) {
      const c = f(),
        d = c.pixels();
      expect([c.w, c.h]).toEqual([22, 22]);
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      expect(n).toBeGreaterThan(30);
    }
  });
});
