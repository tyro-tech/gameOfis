import { describe, expect, it } from 'vitest';
import { DEATH_FX, mix32, pickDeath } from './death-fx';

/** T3 zombi ölümü seçimi: %40 pixels / %60 poof, toplu/kalabalıkta poof, havuz doluysa eski pop. */
describe('ölüm efekti seçimi (T3)', () => {
  const base = { live: 0, burst: 1, crowd: 10, seq: 1 };

  it('tek ölümde ~%40 pixels, kalanı poof; aynı sayaç aynı sonuç (RNG yok)', () => {
    let px = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      const k = pickDeath({ ...base, seq: i });
      expect(['pixels', 'poof']).toContain(k);
      if (k === 'pixels') px++;
      expect(pickDeath({ ...base, seq: i })).toBe(k);
    }
    expect(px / N).toBeGreaterThan(0.36);
    expect(px / N).toBeLessThan(0.44);
  });

  it('art arda devirmeler tek tip değil (karma sırayı dağıtır)', () => {
    const ks = Array.from({ length: 20 }, (_, i) => pickDeath({ ...base, seq: 100 + i }));
    expect(new Set(ks).size).toBe(2);
  });

  it('aynı adımda ≥ 4 ölüm ya da > 60 düşman: ucuz poof', () => {
    for (let i = 0; i < 200; i++) {
      expect(pickDeath({ ...base, seq: i, burst: DEATH_FX.burst })).toBe('poof');
      expect(pickDeath({ ...base, seq: i, crowd: DEATH_FX.crowd + 1 })).toBe('poof');
    }
  });

  it('havuz dolu (≥ 12 oynayan) ya da bozuk sayı: eski pop', () => {
    expect(pickDeath({ ...base, live: DEATH_FX.cap })).toBe('pop');
    expect(pickDeath({ ...base, live: NaN })).toBe('pop');
    expect(pickDeath({ ...base, live: DEATH_FX.cap - 1 })).not.toBe('pop');
  });

  it('karma 32 bit işaretsiz', () => {
    for (const n of [0, 1, -1, 2 ** 31, NaN]) {
      const h = mix32(n);
      expect(Number.isInteger(h) && h >= 0 && h < 2 ** 32).toBe(true);
    }
  });
});
