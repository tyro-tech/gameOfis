import { describe, expect, it } from 'vitest';
import type { Cel } from './cel';
import { moveFrame, vsFrameOf } from './entrance-art';
import { KILIT_ENTRANCE as A } from './kilitcioglu-entrance';

const at = (c: Cel, d: Uint8ClampedArray, x: number, y: number) => {
  const i = (y * c.w + x) * 4;
  return d[i + 3] ? (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] : -1;
};

describe('Kilitçioğlu giriş kareleri', () => {
  const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f()]));

  it('her kare 120×140, dolu, ayakları aynı tabanda ve kenardan kesilmez', () => {
    for (const [k, c] of Object.entries(px)) {
      expect([c.w, c.h], k).toEqual([A.w, A.h]);
      const d = c.pixels();
      let n = 0,
        foot = 0;
      for (let y = 0; y < c.h; y++)
        for (let x = 0; x < c.w; x++) {
          const v = at(c, d, x, y);
          if (v < 0) continue;
          n++;
          if (v === 0x15171c) foot = Math.max(foot, y);
          // kenar sütununda yalnız dış çizgi durabilir: dolgu varsa parça kesilmiştir
          if (!x || !y || x === c.w - 1 || y === c.h - 1) expect(v, `${k} ${x},${y}`).toBe(0x15171c);
        }
      expect(n, k).toBeGreaterThan(3500);
      expect(Math.abs(foot - A.foot), k).toBeLessThanOrEqual(2);
    }
  });

  it('donan pozda saat 17:59 yazar ve kimse kıpırdamaz: kareler arası fark yalnız saat ve yerdeki kırıklarda', () => {
    const [a, b] = [px.hit1, px.hit2].map((c) => c.pixels());
    let diff = 0;
    for (let y = 0; y < A.h; y++)
      for (let x = 0; x < A.w; x++)
        if (at(px.hit1, a, x, y) !== at(px.hit2, b, x, y)) {
          diff++;
          expect(y, `${x},${y}`).toBeGreaterThan(78);
        }
    expect(diff).toBeGreaterThan(5);
    expect(diff).toBeLessThan(400);
  });

  it('VS duruşunda saat 64×72 büst kutusunun içinde kalır (telefonda ekrandan taşmaz)', () => {
    const [bx, by] = A.vs.at,
      [kx, ky, kw, kh] = A.vs.keep!;
    // telefonda ekranın sağ kenarı büst kutusunun 65. sütunu
    expect(kx + kw).toBeLessThanOrEqual(bx + 65);
    for (const f of [...A.vs.talk, A.vs.rest, A.vs.blink]) {
      const c = px[f],
        d = c.pixels();
      let gold = 0;
      for (let y = 0; y < c.h; y++)
        for (let x = 0; x < c.w; x++)
          if (at(c, d, x, y) === 0xeab02e) {
            gold++;
            expect(x, f).toBeLessThan(bx + 64);
            expect(y, f).toBeLessThan(by + 56);
            // damganın kaçtığı kutu saati tümüyle kapsar
            expect(x >= kx && x < kx + kw && y >= ky && y < ky + kh, `${f} ${x},${y}`).toBe(true);
          }
      expect(gold, f).toBeGreaterThan(30);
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
    expect(new Set(A.prop!.frames.map((f) => `${f().w}×${f().h}`)).size).toBe(1);
  });

  it('kare seçimi: hazırlık → savuruş → donan poz; vuruş karesi bir kez; hareketi azaltta iki poz', () => {
    expect([0, 300, 440, 500, 550, 580].map((t) => moveFrame(A, t))).toEqual([
      'prep0',
      'prep1',
      'swing0',
      'swing1',
      'swing2',
      'hit0',
    ]);
    // sahne 1050 ms'de bölünür; o ana dek vuruş karesi geri gelmez
    for (let t = A.hitAt + A.holdMs; t < 1200; t += 20) expect(moveFrame(A, t), `${t}`).not.toBe('hit0');
    const calm = new Set(Array.from({ length: 120 }, (_, i) => moveFrame(A, i * 10, true)));
    expect([...calm]).toEqual(['prep0', 'hit0']);
    // konuşurken ağız oynar, sonra dinler
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });
});
