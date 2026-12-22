import { describe, expect, it } from 'vitest';
import { moveFrame, vsFrameOf } from './entrance-art';
import { MUTE_ENTRANCE as A } from './mute-entrance';

describe('Mute Bey giriş kareleri', () => {
  const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f()]));

  it('her kare 120×140, dolu ve ayakları aynı tabanda', () => {
    for (const [k, c] of Object.entries(px)) {
      expect([c.w, c.h], k).toEqual([A.w, A.h]);
      const d = c.pixels();
      let n = 0,
        foot = 0;
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3]) {
          n++;
          // savuruş izi figürün önünde tabana inebilir; taban koyu ayakkabı/dış çizgi satırından okunur
          if (d[i] < 0x30 && d[i + 1] < 0x20) foot = Math.max(foot, Math.floor(i / 4 / c.w));
        }
      expect(n, k).toBeGreaterThan(3500);
      expect(Math.abs(foot - A.foot), k).toBeLessThanOrEqual(2);
    }
  });

  it('dış çizgi #15171c: figürün saydam komşusu olan pikseli çizgidir (ışık izi hariç)', () => {
    const c = px.hit0,
      d = c.pixels(),
      at = (x: number, y: number) => (y * c.w + x) * 4;
    for (let y = 1; y < c.h - 1; y++)
      for (let x = 1; x < c.w - 1; x++) {
        const i = at(x, y);
        if (!d[i + 3]) continue;
        const open = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((j) => !d[j + 3]);
        if (open) expect([d[i], d[i + 1], d[i + 2]], `${x},${y}`).toEqual([0x15, 0x17, 0x1c]);
      }
  });

  it('verinin andığı her kare var; imza hareketi sıralı ve vuruştan önce', () => {
    const names = [
      ...A.move.map((m) => m.f),
      ...A.hold,
      ...A.vs.talk,
      A.vs.rest,
      A.vs.blink,
      A.quick,
      A.glint.f,
    ];
    for (const n of names) expect(A.frames[n], n).toBeTypeOf('function');
    const ms = A.move.map((m) => m.ms);
    expect([...ms].sort((a, b) => a - b)).toEqual(ms);
    expect(ms[ms.length - 1]).toBeLessThan(A.hitAt);
  });

  it('kare seçimi: hazırlık → çekiş → donan poz; hareketi azaltta yalnız iki poz', () => {
    expect([0, 300, 460, 520, 580].map((t) => moveFrame(A, t))).toEqual([
      'prep0',
      'prep1',
      'draw0',
      'draw1',
      'hit0',
    ]);
    const calm = new Set(Array.from({ length: 120 }, (_, i) => moveFrame(A, i * 10, true)));
    expect([...calm]).toEqual(['prep0', 'hit0']);
    // konuşurken ağız oynar, sonra dinler
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });
});
