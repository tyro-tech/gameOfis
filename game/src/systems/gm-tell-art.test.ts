import { describe, expect, it } from 'vitest';
import { PXFX } from '../art/pxfx';
import { GM_TELL_OFS, GM_TELL_OUTLINE, pulseAlpha, tellFrame, tellOrigin } from './gm-tell-art';

/** T3 GM mail uyarısı: yalnız görsel kurallar (tele süresi boss-attacks.json'da, burada okunmaz). */
describe('GM uyarısı görseli (T3)', () => {
  it('tele boyunca 6 kare, son karede kalır', () => {
    expect(tellFrame(0)).toBe(0);
    expect(tellFrame(0.5)).toBe(3);
    expect(tellFrame(0.999)).toBe(PXFX.gm_tell.frames - 1);
    expect(tellFrame(1.5)).toBe(PXFX.gm_tell.frames - 1);
    expect(tellFrame(NaN)).toBe(0);
  });

  it('origin boss ayak noktasına oturur (GM 56×56, pivot 28,53 → 64×68 karede 28,65)', () => {
    const [ox, oy] = tellOrigin(28, 53);
    expect(ox * PXFX.gm_tell.w).toBeCloseTo(28 + GM_TELL_OFS.x);
    expect(oy * PXFX.gm_tell.h).toBeCloseTo(65);
  });

  it('kırmızı dış çizgi #ff0f00, 0,15 sn periyot nabız', () => {
    expect(GM_TELL_OUTLINE.color).toBe('#ff0f00');
    const P = GM_TELL_OUTLINE.period;
    for (const t of [0, 0.03, 0.07, 0.11]) {
      expect(pulseAlpha(t + P)).toBeCloseTo(pulseAlpha(t));
      expect(pulseAlpha(t)).toBeGreaterThanOrEqual(0.35);
      expect(pulseAlpha(t)).toBeLessThanOrEqual(1);
    }
    expect(pulseAlpha(P / 4)).toBeCloseTo(1);
    expect(pulseAlpha(NaN)).toBeGreaterThan(0);
  });
});
