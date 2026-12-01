import { describe, expect, it } from 'vitest';
import { varyCents } from './audio';

describe('Audio.varyCents (vuruş perdesi)', () => {
  it('± vary sent aralığında, uçlar dahil', () => {
    expect(varyCents(150, 0)).toBe(-150);
    expect(varyCents(150, 0.5)).toBe(0);
    expect(varyCents(150, 0.999999)).toBe(150);
    for (let i = 0; i < 50; i++) {
      const c = varyCents(150, i / 50);
      expect(Math.abs(c)).toBeLessThanOrEqual(150);
    }
  });
});
