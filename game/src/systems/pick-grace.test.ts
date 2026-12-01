import { describe, expect, it } from 'vitest';
import { PICK_SLOW, PICK_SLOW_MIN, pickSlowMul } from './pick-grace';

describe('terfi sonrası yavaşlama', () => {
  it('×0,35 başlar, doğrusal ×1e döner; süre yok/NaN ise etkisiz', () => {
    expect(pickSlowMul(PICK_SLOW)).toBeCloseTo(PICK_SLOW_MIN);
    expect(pickSlowMul(PICK_SLOW / 2)).toBeCloseTo((1 + PICK_SLOW_MIN) / 2);
    expect(pickSlowMul(0)).toBe(1);
    expect(pickSlowMul(-1)).toBe(1);
    expect(pickSlowMul(NaN)).toBe(1);
    expect(pickSlowMul(99)).toBeCloseTo(PICK_SLOW_MIN);
  });
});
