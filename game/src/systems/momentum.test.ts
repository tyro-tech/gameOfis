import { describe, expect, it } from 'vitest';
import { MOM, Momentum, dayBias } from './momentum';

const run = (m: Momentum, secs: number, hp: (t: number) => number, crowd: number, boss = false, t0 = 0) => {
  const dt = 1 / 30;
  for (let t = 0; t < secs; t += dt) m.update(dt, hp(t0 + t), crowd, boss);
};

describe('momentum (gerilim yönetmeni)', () => {
  it("sakin oyunda birikir: çarpan yavaşça 1,12'ye tırmanır, doruk yok", () => {
    const m = new Momentum();
    expect(m.spawnMul).toBeCloseTo(MOM.buildFrom);
    run(m, 25, () => 1, 0.1);
    expect(m.phase).toBe('build');
    expect(m.spawnMul).toBeCloseTo(MOM.buildTo, 2);
  });
  it('baskı altında doruk → nefes → birikme', () => {
    const m = new Momentum();
    let hp = 1;
    // hızlı can kaybı + kalabalık: ısı yükselir, doruk gelir
    run(m, 4, () => (hp = Math.max(0.3, hp - 0.003)), 0.9);
    expect(m.peaks).toBe(1);
    run(m, MOM.peakMax + 0.5, () => hp, 0.9);
    expect(m.phase).toBe('relief');
    expect(m.spawnMul).toBeCloseTo(MOM.reliefMul);
    run(m, MOM.relief + 0.5, () => hp, 0.1);
    expect(m.phase).toBe('build');
  });
  it("boss varken çarpan 1'i geçmez", () => {
    const m = new Momentum(0.09);
    run(m, 30, () => 1, 0.1, true);
    expect(m.spawnMul).toBeLessThanOrEqual(1);
  });
  it('bant: her durumda 0,85–1,2', () => {
    const m = new Momentum(0.09);
    let hp = 1;
    for (let i = 0; i < 3000; i++) {
      hp = Math.max(0.05, Math.min(1, hp + Math.sin(i / 40) * 0.004));
      m.update(1 / 30, hp, (Math.sin(i / 90) + 1) / 2, i % 900 > 700);
      expect(m.spawnMul).toBeGreaterThanOrEqual(MOM.min);
      expect(m.spawnMul).toBeLessThanOrEqual(MOM.max);
    }
  });
  it('günlük eğilim: ilk gün 0, üst üste kazandıkça en çok +%9', () => {
    expect(dayBias(0)).toBe(0);
    expect(dayBias(1)).toBe(0);
    expect(dayBias(2)).toBeCloseTo(0.03);
    expect(dayBias(10)).toBeCloseTo(0.09);
  });
});
