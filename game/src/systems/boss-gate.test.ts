import { describe, expect, it } from 'vitest';
import { BOSSGATE, gateAge, gateDmg, gateOn } from './boss-gate';

const cfg = { t: 6, keep: 0.5, k: 0.1 };

describe('boss giriş kalkanı (F5b)', () => {
  it('veri: sayılar sonlu ve aralıkta', () => {
    expect(BOSSGATE.t).toBeGreaterThan(0);
    expect(BOSSGATE.keep).toBeGreaterThan(0);
    expect(BOSSGATE.keep).toBeLessThan(1);
    expect(BOSSGATE.k).toBeGreaterThanOrEqual(0);
    expect(BOSSGATE.k).toBeLessThanOrEqual(1);
  });
  it('eşiğin üstündeki hasar tam işler (zayıf oyuncu etkilenmez)', () => {
    expect(gateDmg(1000, 1000, 100, 1, cfg)).toBe(100);
    expect(gateDmg(600, 1000, 100, 5.9, cfg)).toBe(100);
  });
  it('eşiği aşan kısım × k', () => {
    expect(gateDmg(600, 1000, 300, 2, cfg)).toBeCloseTo(100 + 200 * 0.1);
    expect(gateDmg(400, 1000, 100, 2, cfg)).toBeCloseTo(10);
  });
  it('6 sn içinde tek vuruşla ölüm yok', () => {
    const d = gateDmg(1000, 1000, 5000, 0.5, cfg);
    expect(1000 - d).toBeGreaterThan(0);
  });
  it('6 sn sonra davranış aynı', () => {
    expect(gateDmg(1000, 1000, 5000, 6, cfg)).toBe(5000);
    expect(gateDmg(300, 1000, 77, 10, cfg)).toBe(77);
  });
  it('sınır durumları: NaN yaş, sıfır can, negatif hasar', () => {
    expect(gateDmg(500, 1000, 100, NaN, cfg)).toBe(100);
    expect(gateDmg(0, 0, 100, 1, cfg)).toBe(100);
    expect(gateDmg(500, 1000, -5, 1, cfg)).toBe(-5);
    expect(gateOn(-1, cfg)).toBe(false);
  });
  it('yalnız asıl boss: segment, kopya (boss=false), ölü hariç', () => {
    expect(gateAge({ boss: 1, born: 10 }, 12)).toBe(2);
    expect(gateAge({ boss: 1, seg: true, born: 10 }, 12)).toBeNaN();
    expect(gateAge({ boss: false, born: 10 }, 12)).toBeNaN();
    expect(gateAge({ boss: 1, dead: true, born: 10 }, 12)).toBeNaN();
  });
});
