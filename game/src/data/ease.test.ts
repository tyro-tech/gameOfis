import { describe, expect, it } from 'vitest';
import { EASE, ease } from './index';

describe('işe alışma dönemi', () => {
  it("09:00'da EASE.from, EASE.t sonunda ve sonrasında 1", () => {
    expect(ease(0)).toBeCloseTo(EASE.from);
    expect(ease(EASE.t)).toBe(1);
    expect(ease(900)).toBe(1);
  });
  it('doğrusal artar', () => {
    expect(ease(EASE.t / 2)).toBeCloseTo((EASE.from + 1) / 2);
  });
});
