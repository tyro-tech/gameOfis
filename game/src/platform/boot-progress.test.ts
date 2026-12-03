import { describe, expect, it } from 'vitest';
import { BOOT_FIRST_MS, BOOT_MIN_MS, bootAutoFor, bootFill, bootMinFor, bootShown } from './boot-progress';

describe('#boot dolgusu', () => {
  it('gerçek ilerlemeye bağlı ama en az 1,2 sn', () => {
    expect(bootShown(1, 0)).toBe(0);
    expect(bootShown(1, BOOT_MIN_MS / 2)).toBeCloseTo(0.5);
    expect(bootShown(1, BOOT_MIN_MS)).toBe(1);
    expect(bootShown(0.4, 5000)).toBe(0.4); // yavaş yükleme: gerçek kadar
    expect(bootShown(NaN, 5000)).toBe(0);
    expect(bootShown(2, 9999)).toBe(1);
  });
  it('çubuk yüzdesi tam sayı adımlarla (--p, 0..100)', () => {
    expect(bootFill(0)).toBe(0);
    expect(bootFill(0.555)).toBe(55);
    expect(bootFill(1)).toBe(100);
    expect(Number.isInteger(bootFill(0.333))).toBe(true);
  });
  it('ilk açılış en az 5 sn, kendiliğinden geçer; sonrakiler 1,2 sn + dokunuş (kart FO4)', () => {
    expect(BOOT_FIRST_MS).toBe(5000);
    expect(bootMinFor(false)).toBe(BOOT_FIRST_MS);
    expect(bootMinFor(true)).toBe(BOOT_MIN_MS);
    expect(bootAutoFor(false)).toBe(true);
    expect(bootAutoFor(true)).toBe(false);
    // oyun 300 ms'de yüklense de ilk açılışta çubuk 5 sn'ye yayılır
    expect(bootShown(1, 1200, bootMinFor(false))).toBeCloseTo(0.24);
    expect(bootShown(1, 4999, bootMinFor(false))).toBeLessThan(1);
    expect(bootShown(1, 5000, bootMinFor(false))).toBe(1);
  });
});
