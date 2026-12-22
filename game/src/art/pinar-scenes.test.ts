import { describe, expect, it } from 'vitest';
import type { PinarPose } from './opening-v3';
import { parkSeat, parkStand } from './pinar-park';
import {
  LATTE_FALL_AT,
  PINAR_BED,
  PINAR_LATTE_FALL,
  PINAR_LATTE_HAND,
  PINAR_LATTE_HELD,
  PINAR_SHOCK,
  PINAR_SIT,
  type Art,
} from './pinar-scenes';

/** dolu piksellerin kutusu ve renkleri; yarı saydam piksel yok */
function scan(a: Art) {
  const d = a.pixels(),
    colors = new Set<number>();
  expect(d.length).toBe(a.w * a.h * 4);
  let [x0, y0, x1, y1] = [a.w, a.h, -1, -1];
  for (let i = 0; i < a.w * a.h; i++) {
    expect([0, 255]).toContain(d[i * 4 + 3]);
    if (!d[i * 4 + 3]) continue;
    const x = i % a.w,
      y = (i - x) / a.w;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    colors.add((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]);
  }
  return { x0, y0, x1, y1, colors };
}
const INK = 0x15171c;

describe('Pınar v2 sahne çizimleri', () => {
  it('kovulma: şok yüzü, latte (elde, el açık, düşen) dolu, dış çizgili, üstten kesilmez', () => {
    for (const a of [PINAR_SHOCK, PINAR_LATTE_HELD, PINAR_LATTE_HAND, ...PINAR_LATTE_FALL]) {
      const s = scan(a);
      expect(s.colors.has(INK)).toBe(true);
      expect(s.y0).toBeGreaterThanOrEqual(0);
      expect(s.colors.size).toBeLessThan(90);
    }
    // yüz, bardak ve düşen bardak kendi tuvalinin kenarında kesilmez (yalnız omuz ve kol alttan taşar)
    expect(scan(PINAR_SHOCK).x0).toBeGreaterThan(0);
    for (const a of PINAR_LATTE_FALL) {
      const s = scan(a);
      expect(Math.min(s.x0, s.y0, a.w - 1 - s.x1, a.h - 1 - s.y1)).toBeGreaterThanOrEqual(1);
    }
    expect(LATTE_FALL_AT).toHaveLength(PINAR_LATTE_FALL.length);
  });
  it('yatak: göz kapalı / açık / telefonlu ve doğrulmuş kareler farklı; aynı çağrı aynı tampon', () => {
    const key = (a: Art) => a.pixels().join();
    const all = [PINAR_BED.asleep, PINAR_BED.awake, PINAR_BED.phone, PINAR_SIT.open, PINAR_SIT.blink].map(
      key,
    );
    expect(new Set(all).size).toBe(5);
    expect(PINAR_BED.asleep.pixels()).toBe(PINAR_BED.asleep.pixels());
    // telefon kediye (x ≥ 46) değmez: çizim x 8'den başlar
    expect(8 + scan(PINAR_BED.phone).x1).toBeLessThan(46);
  });
  it('park: her poz tuvale sığar, ayak tabanı yerinde; göz ve ağız ifadesi kareyi değiştirir', () => {
    const rest: PinarPose = {
      legs: 'cross',
      eyes: 'open',
      look: 0,
      brows: 0,
      mouth: 'flat',
      latte: 'rest',
      hand: 'knee',
      head: 0,
      rim: 0,
    };
    const seen = new Set<string>(),
      put = (p: Partial<PinarPose>) => {
        const c = parkSeat({ ...rest, ...p }, 1),
          s = scan(c);
        expect(s.x0, JSON.stringify(p)).toBeGreaterThanOrEqual(1);
        expect(s.x1, JSON.stringify(p)).toBeLessThanOrEqual(c.w - 2);
        expect(s.y1).toBeGreaterThanOrEqual(125);
        expect(s.y1).toBeLessThanOrEqual(127);
        seen.add(c.pixels().join());
      };
    for (const eyes of ['open', 'up', 'wide', 'half', 'squint', 'closed'] as const) put({ eyes });
    for (const mouth of ['o', 'tight', 'sigh'] as const) put({ mouth });
    for (const latte of ['mid', 'sip', 'chest'] as const) put({ latte });
    for (const hand of ['visor', 'head'] as const) put({ hand, head: 1 });
    for (const brows of [-1, 1, 2, 3] as const) put({ brows });
    put({ legs: 'open' });
    expect(seen.size).toBe(6 + 3 + 3 + 2 + 4 + 1);
    for (const f of ['bend', 'up', 'run0', 'run1', 'run2', 'run3'] as const) {
      const a = parkStand(f, 1),
        l = scan(a.legs),
        b = scan(a.body);
      // geçiş karelerinde (run1, run3) iki ayak da birkaç piksel havada
      expect(l.y1, f).toBeGreaterThanOrEqual(138);
      expect(12 + l.y1, f).toBeLessThanOrEqual(157);
      expect(12 + a.dy + b.y0, f).toBeGreaterThanOrEqual(0);
      expect(b.y1 + a.dy, f).toBeGreaterThan(l.y0); // gövde bacağın üstüne biner, arada boşluk yok
    }
  });
});
