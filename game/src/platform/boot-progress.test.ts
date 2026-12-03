import { describe, expect, it } from 'vitest';
import { BOOT_MIN_MS, bootFill, bootShown } from './boot-progress';

describe('#boot dolgusu', () => {
  it('gerçek ilerlemeye bağlı ama en az BOOT_MIN_MS', () => {
    expect(bootShown(1, 0)).toBe(0);
    expect(bootShown(1, BOOT_MIN_MS / 2)).toBeCloseTo(0.5);
    expect(bootShown(1, BOOT_MIN_MS)).toBe(1);
    expect(bootShown(0.4, 9000)).toBe(0.4); // yavaş yükleme: gerçek kadar
    expect(bootShown(NaN, 9000)).toBe(0);
    expect(bootShown(2, 9999)).toBe(1);
  });
  it('çubuk yüzdesi tam sayı adımlarla (--p, 0..100)', () => {
    expect(bootFill(0)).toBe(0);
    expect(bootFill(0.555)).toBe(55);
    expect(bootFill(1)).toBe(100);
    expect(Number.isInteger(bootFill(0.333))).toBe(true);
  });
  it('her açılış en az 5 sn (kart FO4, FO8: kayda göre kısaltma yok)', () => {
    expect(BOOT_MIN_MS).toBe(5000);
    // oyun 300 ms'de yüklense de çubuk 5 sn'ye yayılır
    expect(bootShown(1, 1200)).toBeCloseTo(0.24);
    expect(bootShown(1, 4999)).toBeLessThan(1);
    expect(bootShown(1, 5000)).toBe(1);
  });
});
