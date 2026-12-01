import { describe, expect, it } from 'vitest';
import { BUST_TOP, bustWindow } from './bust-face';
import { HERO_H, HERO_W } from './heroArt';

describe('büst portre penceresi', () => {
  it('HUD 36×36: kafa, ortada, tam sayı ölçek 1', () => {
    expect(bustWindow(36, 36)).toEqual({ x: 14, y: BUST_TOP, w: 36, h: 36, s: 1 });
  });

  it('Sicil 44×52: kafa + omuz (pencere büstün altına taşmaz)', () => {
    const b = bustWindow(44, 52);
    expect(b).toEqual({ x: 10, y: BUST_TOP, w: 44, h: 52, s: 1 });
    expect(b.y + b.h).toBeLessThanOrEqual(HERO_H);
  });

  it('büyük yuva büstle sınırlanır, ölçek tam sayıya yuvarlanır', () => {
    expect(bustWindow(400, 400, 2.7)).toEqual({ x: 0, y: 0, w: HERO_W, h: HERO_H, s: 2 });
    expect(bustWindow(72, 72, 2)).toEqual({ x: 14, y: BUST_TOP, w: 36, h: 36, s: 2 });
  });

  it('bozuk girdi çökmez', () => {
    const b = bustWindow(0, -5, NaN);
    expect(b.s).toBe(1);
    expect(b.w).toBeGreaterThanOrEqual(1);
    expect(b.h).toBeGreaterThanOrEqual(1);
  });
});
