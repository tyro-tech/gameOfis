import { describe, expect, it } from 'vitest';
import { BACK_H, BACK_MIN_W, backBottom, backBox, backClear, backLabel } from './back-box';

describe('Geri düğmesi yerleşimi (saf)', () => {
  it('sol üst: güvenli alan + 12 / 8, 44 yüksek, ≥ 96 geniş', () => {
    for (const sa of [
      { top: 0, left: 0 },
      { top: 59, left: 0 },
      { top: 20, left: 47 },
    ]) {
      const b = backBox(backLabel('Geri'), sa);
      expect(b.x).toBe(sa.left + 12);
      expect(b.y).toBe(sa.top + 8);
      expect(b.h).toBe(BACK_H);
      expect(b.h).toBeGreaterThanOrEqual(44);
      expect(b.w).toBeGreaterThanOrEqual(BACK_MIN_W);
    }
  });
  it('uzun ad genişler, "Geri" en dar', () => {
    const sa = { top: 0, left: 0 };
    expect(backBox(backLabel('Geri'), sa).w).toBe(BACK_MIN_W);
    expect(backBox(backLabel('Ana menü'), sa).w).toBeGreaterThan(BACK_MIN_W);
    expect(backBox(backLabel('Modlar'), sa).w).toBeGreaterThanOrEqual(BACK_MIN_W);
  });
  it('içerik aşağıdan başlar ya da yatayda çakışmıyorsa yanında kalır', () => {
    const b = backBox(backLabel('Geri'), { top: 0, left: 0 });
    expect(backBottom(b)).toBe(60);
    expect(backClear(b, 280)).toBe(true); // 1280 masaüstü sayfa (x 280)
    expect(backClear(b, 40)).toBe(false); // dar masaüstü: aşağı it
    expect(backClear(b, 12)).toBe(false); // telefon: tam genişlik, aşağı it
  });
});
