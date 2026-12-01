import { describe, expect, it } from 'vitest';
import { rubber, snapTarget, startIndex, velocity } from './carousel';

describe('carousel', () => {
  it('kısa sürükleme yerine oturur, %18 üstü geçer', () => {
    expect(snapTarget(3, 10, -40, 0, 330)).toBe(3);
    expect(snapTarget(3, 10, -70, 0, 330)).toBe(4);
    expect(snapTarget(3, 10, 70, 0, 330)).toBe(2);
  });
  it('hızlı fiske kısa mesafede de geçer', () => {
    expect(snapTarget(3, 10, -10, -0.6, 330)).toBe(4);
    expect(snapTarget(3, 10, 10, 0.6, 330)).toBe(2);
  });
  it('uçlarda sınırda kalır', () => {
    expect(snapTarget(0, 10, 200, 1, 330)).toBe(0);
    expect(snapTarget(9, 10, -200, -1, 330)).toBe(9);
  });
  it('lastik yalnız uçta', () => {
    expect(rubber(100, 0, 10)).toBeCloseTo(35);
    expect(rubber(-100, 0, 10)).toBe(-100);
    expect(rubber(-100, 9, 10)).toBeCloseTo(-35);
    expect(rubber(100, 5, 10)).toBe(100);
  });
  it('hız son pencereden', () => {
    expect(velocity([[0, 0]])).toBe(0);
    expect(
      velocity([
        [0, 0],
        [10, 100],
        [40, 150],
        [100, 200],
      ]),
    ).toBeCloseTo(1.2);
  });
  it('son seçim açıksa o, değilse ilk açık', () => {
    const ids = ['pinar', 'serkan', 'mahmut'];
    expect(startIndex(ids, 'serkan', () => true)).toBe(1);
    expect(startIndex(ids, 'mahmut', (id) => id !== 'mahmut')).toBe(0);
    expect(startIndex(ids, null, (id) => id === 'serkan')).toBe(1);
  });
});
