import { describe, expect, it } from 'vitest';
import { BOOT_MIN_MS, bootFill, bootShown } from './boot-progress';

describe('#boot dolgusu', () => {
  it('gerçek ilerlemeye bağlı ama en az 1,2 sn', () => {
    expect(bootShown(1, 0)).toBe(0);
    expect(bootShown(1, BOOT_MIN_MS / 2)).toBeCloseTo(0.5);
    expect(bootShown(1, BOOT_MIN_MS)).toBe(1);
    expect(bootShown(0.4, 5000)).toBe(0.4); // yavaş yükleme: gerçek kadar
    expect(bootShown(NaN, 5000)).toBe(0);
    expect(bootShown(2, 9999)).toBe(1);
  });
  it('dolgu tam sanat pikseli adımlarla (100 px yuva)', () => {
    expect(bootFill(0)).toBe(0);
    expect(bootFill(0.555)).toBe(55);
    expect(bootFill(1)).toBe(100);
    expect(Number.isInteger(bootFill(0.333))).toBe(true);
  });
});
