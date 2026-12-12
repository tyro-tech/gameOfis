import { describe, expect, it } from 'vitest';
import { DEATH, deathFrame, deathLen, deathStart, deathStep } from './hero-death';

describe('kahraman ölüm anı (T24)', () => {
  it('kare yoksa animasyon atlanır (idle’a düşmez, tutanak hemen)', () => {
    expect(deathStart(0)).toBeNull();
    expect(deathStart(NaN)).toBeNull();
    expect(deathStart(-3)).toBeNull();
  });

  it('7 kare: ~0,6 sn oynar, son karede ~0,4 sn durur, sonra bir kez biter', () => {
    const d = deathStart(7)!;
    expect(deathLen(d)).toBeCloseTo(7 / DEATH.fps + DEATH.hold, 6);
    expect(deathLen(d)).toBeGreaterThan(0.9);
    expect(deathLen(d)).toBeLessThan(1.1);
    const seen: number[] = [];
    let ends = 0,
      steps = 0;
    for (let i = 0; i < 200; i++) {
      if (deathStep(d, 1 / 60)) ends++;
      if (!d.done) steps++;
      seen.push(deathFrame(d));
    }
    expect(ends).toBe(1);
    expect(steps / 60).toBeCloseTo(deathLen(d), 1);
    expect(new Set(seen)).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]));
    expect(seen[seen.length - 1]).toBe(6); // son karede kalır
    // kareler geri sarmaz
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
  });

  it('bozuk dt sayılmaz, büyük dt tek adımda bitirir', () => {
    const d = deathStart(7)!;
    expect(deathStep(d, NaN)).toBe(false);
    expect(deathStep(d, -1)).toBe(false);
    expect(d.t).toBe(0);
    expect(deathStep(d, 5)).toBe(true);
    expect(deathStep(d, 5)).toBe(false);
    expect(deathFrame(d)).toBe(6);
  });
});
