import { describe, expect, it } from 'vitest';
import { moveFrame, vsFrameOf } from './entrance-art';
import { CEO_ENTRANCE as A } from './ceo-entrance';
import { stageFit } from '../ui/entrance-layout';

describe('CEO giriş kareleri', () => {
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
          foot = Math.max(foot, Math.floor(i / 4 / c.w));
        }
      expect(n, k).toBeGreaterThan(3500);
      expect(Math.abs(foot - A.foot), k).toBeLessThanOrEqual(1);
    }
  });

  it('dış çizgi #15171c: ışıksız karede saydam komşusu olan her piksel çizgidir', () => {
    for (const k of ['prep0', 'vs2']) {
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

  it('VS duruşunda baş ve telefon büst kutusunda kalır (telefon ekrandan taşmaz)', () => {
    const [x0, y0] = A.vs.at;
    for (const k of [...A.vs.talk, A.vs.rest, A.vs.blink]) {
      const c = px[k],
        d = c.pixels();
      // omuz hizasına kadar (kol dirseği ve sol omuz daha aşağıda, kesit orayı örter)
      for (let y = 0; y < y0 + 48; y++)
        for (let x = 0; x < c.w; x++)
          if (d[(y * c.w + x) * 4 + 3]) {
            expect(x, `${k} ${x},${y}`).toBeGreaterThanOrEqual(x0);
            expect(x, `${k} ${x},${y}`).toBeLessThanOrEqual(x0 + 65);
            expect(y, k).toBeGreaterThanOrEqual(y0);
          }
    }
  });

  it('VS damgasının kaçacağı kutu telefonu sarar ve şimşeğin üstünde biter', () => {
    const [x, y, w, h] = A.vs.keep!,
      d = px.vs2.pixels(),
      col = (a: number, b: number) => [...d.slice((b * A.w + a) * 4, (b * A.w + a) * 4 + 3)];
    // ekran rengi yalnız bu kutunun içinde
    for (let b = 0; b < A.h; b++)
      for (let a = 0; a < A.w; a++)
        if (col(a, b).join() === '207,230,248') {
          expect(a >= x && a < x + w, `${a},${b}`).toBe(true);
          expect(b >= y && b < y + h, `${a},${b}`).toBe(true);
        }
    expect(y + h).toBeLessThanOrEqual(66);
    expect(x + w - A.vs.at[0]).toBeLessThanOrEqual(65);
  });

  it('donan pozda telefon ve patlama noktası dar telefonda da ekranda', () => {
    for (const [W, H] of [
      [390, 844],
      [320, 568],
    ]) {
      const F = stageFit(A, { W, H, s: 1, dpr: 3, safe: { top: 0, bottom: 0, left: 0, right: 0 } }),
        x = F.x + (A.burst[0] - 11 - A.w / 2) * F.sc;
      expect(x, `${W}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('verinin andığı her kare var; imza hareketi sıralı, vuruştan önce ve ≤ 1,2 sn', () => {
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

  it('hareketi azaltta yalnız iki poz; konuşurken ağız oynar, sonra dinler', () => {
    const calm = new Set(Array.from({ length: 120 }, (_, i) => moveFrame(A, i * 10, true)));
    expect([...calm]).toEqual(['prep0', 'hit0']);
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBe(3);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });

  it('saçılan bildirim dönerken boyunu korur', () => {
    const s = A.prop!.frames.map((f) => f());
    expect(new Set(s.map((c) => `${c.w}×${c.h}`)).size).toBe(1);
    expect(s.every((c) => c.pixels().some((v) => v > 0))).toBe(true);
  });
});
