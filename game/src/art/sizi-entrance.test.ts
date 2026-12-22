import { describe, expect, it } from 'vitest';
import { moveFrame, vsFrameOf } from './entrance-art';
import { SIZI_ENTRANCE as A } from './sizi-entrance';
import { clearStamp } from '../ui/entrance-layout';
import { vsLayout } from '../ui/vs-layout';

describe('Sizi Ararız giriş kareleri', () => {
  const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f()]));

  it('her kare 120×140, dolu; ayakları hiç oynamaz (yalnız kol, göz ve kablo hareket eder)', () => {
    const feet = new Set<string>();
    for (const [k, c] of Object.entries(px)) {
      expect([c.w, c.h], k).toEqual([A.w, A.h]);
      const d = c.pixels();
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      expect(n, k).toBeGreaterThan(3500);
      // ayakkabı satırı (kablo solda kalır): gövdenin altındaki sütunlarda taban
      let row = '';
      for (let x = 44; x < 92; x++) row += d[((A.foot - 1) * c.w + x) * 4 + 3] ? '1' : '0';
      expect(row, k).toContain('1');
      if (!k.startsWith('vs')) feet.add(row);
    }
    expect(feet.size).toBe(1);
  });

  it('dış çizgi #15171c: figürün saydam komşusu olan pikseli çizgidir (ışık izi hariç)', () => {
    for (const k of ['prep0', 'cut0', 'vs2']) {
      const c = px[k],
        d = c.pixels(),
        at = (x: number, y: number) => (y * c.w + x) * 4;
      for (let y = 1; y < c.h - 1; y++)
        for (let x = 1; x < c.w - 1; x++) {
          const i = at(x, y);
          if (!d[i + 3]) continue;
          const open = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((j) => !d[j + 3]);
          if (open) expect([d[i], d[i + 1], d[i + 2]], `${k} ${x},${y}`).toEqual([0x15, 0x17, 0x1c]);
        }
    }
  });

  it('verinin andığı her kare var; hareket sıralı, vuruştan önce ve 1,2 sn altında', () => {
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
    expect(A.hitAt).toBeLessThan(1200);
  });

  it('hazırlık → kapanış → donan poz; konuşurken ağız oynar, susunca bakış açılır', () => {
    expect([0, 300, 480, 540, 580].map((t) => moveFrame(A, t))).toEqual([
      'prep0',
      'prep1',
      'snap0',
      'snap1',
      'cut0',
    ]);
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });

  it.each([
    [390, 844, 3],
    [402, 874, 3],
    [375, 667, 2],
    [320, 568, 2],
    [1280, 720, 1],
    [1920, 1080, 1],
  ])('%i×%i: ahize ve kesik uç sağdan taşmaz, VS damgası onları örtmez', (W, H, dpr) => {
    const L = vsLayout({ W, H, s: 1, dpr, safe: { top: 0, bottom: 0, left: 0, right: 0 } }, 60, 60),
      [x, y, w, h] = A.vs.keep!,
      px = (u: number) => L.boss.x + (u - A.vs.at[0]) * L.sc,
      py = (v: number) => L.boss.y + (v - A.vs.at[1]) * L.sc,
      s = clearStamp(A, L);
    expect(px(x + w)).toBeLessThanOrEqual(W);
    expect(
      s.x - s.size * 0.75 < px(x + w) &&
        s.x + s.size * 0.75 > px(x) &&
        s.y - s.size * 0.55 < py(y + h) &&
        s.y + s.size * 0.55 > py(y),
    ).toBe(false);
  });
});
