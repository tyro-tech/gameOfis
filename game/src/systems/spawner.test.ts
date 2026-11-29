import { describe, expect, it } from 'vitest';
import { Rng } from './rng';
import { pickType } from './spawner';

const share = (mod: string | null) => {
  const r = new Rng(3);
  let y = 0;
  for (let i = 0; i < 4000; i++) if (pickType(100, 'pzt', r, mod) === 'yalaka') y++;
  return y / 4000;
};

describe('pickType', () => {
  it('"Müdür seni tanıyor" (mudur) yalaka payını belirgin artırır', () => {
    expect(share('mudur')).toBeGreaterThan(share(null) * 1.5);
  });
  it("Perşembe (İK eğitimi) toplantı davetleri 90 sn'den sonra gelir", () => {
    const r = new Rng(5);
    const seen = new Set(Array.from({ length: 2000 }, () => pickType(100, 'per', r)));
    expect(seen.has('cal')).toBe(true);
    const r2 = new Rng(5);
    expect(new Set(Array.from({ length: 2000 }, () => pickType(100, 'pzt', r2))).has('cal')).toBe(false);
  });
});
