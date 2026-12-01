import { describe, expect, it } from 'vitest';
import { ALPHA, Debris, MAX, type Painter } from './debris';

const painter = () => {
  let calls = 0;
  const p: Painter = {
    fillStyle: () => p,
    fillRect: () => (calls++, p),
  };
  return { p, calls: () => calls };
};

describe('Debris (yerde kalan kâğıt/leke)', () => {
  it('üst sınır: en çok MAX parça, en eskisi gider', () => {
    const d = new Debris();
    for (let i = 0; i < MAX + 15; i++) d.drop(i, 0);
    expect(d.bits.length).toBe(MAX);
    expect(d.bits[0].x).toBeGreaterThanOrEqual(10); // ilk 15 düştü
  });
  it('boss 3 parça bırakır', () => {
    const d = new Debris();
    d.drop(0, 0, true);
    expect(d.bits.length).toBe(3);
  });
  it('düşük alfa, sonda söner, ömrü bitince çizilmez ve silinir', () => {
    const d = new Debris(),
      { p, calls } = painter();
    d.drop(0, 0);
    const b = d.bits[0];
    expect(Debris.alpha(b)).toBeCloseTo(ALPHA);
    d.draw(p, b.T * 0.8);
    expect(Debris.alpha(b)).toBeLessThan(ALPHA);
    expect(Debris.alpha(b)).toBeGreaterThan(0);
    expect(calls()).toBeGreaterThan(0);
    d.draw(p, b.T);
    expect(d.bits.length).toBe(0);
  });
});
