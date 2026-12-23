import { describe, expect, it } from 'vitest';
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
  let [x0, y0, x1, y1] = [a.w, a.h, -1, -1],
    half = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    if (d[i * 4 + 3] % 255) half++;
    if (!d[i * 4 + 3]) continue;
    const x = i % a.w,
      y = (i - x) / a.w;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    colors.add((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]);
  }
  expect(half).toBe(0);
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
});
