import { describe, expect, it } from 'vitest';
import { liveGems, routeGem } from './gem-cap';

describe('gem tavanı (taşma gemi)', () => {
  it('tavan yoksa her gem yere düşer (Hikâye, FM)', () => {
    expect(routeGem(500, undefined, false)).toBe('floor');
    expect(routeGem(500, null, true)).toBe('floor');
    expect(routeGem(500, 0, false)).toBe('floor');
    expect(routeGem(500, NaN, false)).toBe('floor');
  });
  it('tavanın altında yere, tavanda taşma gemi doğar, varsa ona eklenir', () => {
    expect(routeGem(11, 12, false)).toBe('floor');
    expect(routeGem(12, 12, false)).toBe('spawn');
    expect(routeGem(12, 12, true)).toBe('add');
    expect(routeGem(30, 12, true)).toBe('add');
  });
  it('bozuk sayı yere düşer', () => {
    expect(routeGem(NaN, 12, false)).toBe('floor');
    expect(routeGem(-1, 12, false)).toBe('floor');
  });
  it('liveGems toplanmışı ve taşma gemini saymaz', () => {
    expect(liveGems([{}, { got: true }, { ovf: true }, {}])).toBe(2);
    expect(liveGems([])).toBe(0);
  });
  it('değer korunur: 100 ölüm, tavan 12 → yer + taşma = toplam', () => {
    const floor: { v: number; got?: boolean; ovf?: boolean }[] = [];
    let ovf: { v: number; got?: boolean; ovf?: boolean } | null = null,
      paid = 0,
      dropped = 0;
    for (let i = 0; i < 100; i++) {
      const v = 1 + (i % 3);
      dropped += v;
      const all = ovf ? [...floor, ovf] : floor;
      const r = routeGem(liveGems(all), 12, !!ovf && !ovf.got);
      if (r === 'floor') floor.push({ v });
      else if (r === 'spawn') ovf = { v, ovf: true };
      else ovf!.v += v;
      // her 7 ölümde oyuncu iki gem toplar, her 25'te taşma gemini
      if (i % 7 === 6)
        for (const g of floor.filter((g) => !g.got).slice(0, 2)) {
          g.got = true;
          paid += g.v;
        }
      if (i % 25 === 24 && ovf) {
        paid += ovf.v;
        ovf = null;
      }
    }
    const left = floor.filter((g) => !g.got).reduce((a, g) => a + g.v, 0) + (ovf?.v ?? 0);
    expect(paid + left).toBe(dropped);
    expect(liveGems(floor)).toBeLessThanOrEqual(12);
  });
});
