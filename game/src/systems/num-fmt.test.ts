import { describe, expect, it } from 'vitest';
import { mulText, trNum } from './num-fmt';
import { xs } from './choices';

describe('num-fmt (FB5: çarpan yazısında float artığı)', () => {
  it('gün sonu prim çarpanı: 1,5 × 1,2 float artığı ×1,8 olur', () => {
    expect(1.5 * 1.2).not.toBe(1.8); // JS: 1.7999999999999998
    expect(mulText(1.5 * 1.2)).toBe('×1,8');
  });
  it('virgül, en çok 2 ondalık, gereksiz sıfır yok', () => {
    expect(mulText(2)).toBe('×2');
    expect(mulText(1.25)).toBe('×1,25');
    expect(mulText(1.105)).toBe('×1,11');
    expect(mulText(0.5)).toBe('×0,5');
    expect(trNum(1.10000000002)).toBe('1,1');
    expect(trNum(-0.001)).toBe('0');
  });
  it('sonlu olmayan değer ekrana NaN yazmaz', () => {
    expect(mulText(NaN)).toBe('×?');
    expect(trNum(Infinity)).toBe('?');
  });
  it('tutanak biçimleyicisi (choices.xs) aynı kuralı kullanır', () => {
    expect(xs(1.5 * 1.2)).toBe('×1,8');
  });
});
