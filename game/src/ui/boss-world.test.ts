import { describe, expect, it } from 'vitest';
import { BOSS_WORLD_GAP, BOSS_WORLD_W, bossWorldRect, bossWorldW } from './boss-world';

const base = { w: BOSS_WORLD_W, h: 42, W: 1366, edgeL: 16, edgeR: 16, minY: 120 };

describe('F6I boss çubuğu dünyada', () => {
  it('sprite üstünde ortalı, aradaki boşluk sabit', () => {
    const r = bossWorldRect({ ...base, cx: 700, top: 300 });
    expect(r.pinned).toBe(false);
    expect(r.x + r.w / 2).toBeCloseTo(700, 0);
    expect(r.y + r.h + BOSS_WORLD_GAP).toBe(300);
  });
  it('üst banda yaklaşınca bandın altına kıstırılır (ayakların altına inip oyuncuyu örtmez)', () => {
    const r = bossWorldRect({ ...base, cx: 700, top: 130 });
    expect(r.pinned).toBe(true);
    expect(r.y).toBe(base.minY);
    expect(r.y).toBeLessThan(130);
  });
  it('yatayda ekranda kalır (kenar payı içinde)', () => {
    expect(bossWorldRect({ ...base, cx: 10, top: 400 }).x).toBe(16);
    const r = bossWorldRect({ ...base, cx: 1360, top: 400 });
    expect(r.x + r.w).toBe(1366 - 16);
  });
  it('bozuk girdide (NaN) ekranda bir kutu döner', () => {
    const r = bossWorldRect({ ...base, cx: NaN, top: NaN });
    for (const v of [r.x, r.y, r.w, r.h]) expect(Number.isFinite(v)).toBe(true);
    expect(r.y).toBeGreaterThanOrEqual(base.minY);
  });
  it('genişlik: PC sabit kompakt, dikeyde ekran payında; geniş bant değil', () => {
    expect(bossWorldW(false, 1920, 16, 16)).toBe(BOSS_WORLD_W);
    expect(bossWorldW(true, 402, 8, 8)).toBeLessThanOrEqual(200);
    expect(bossWorldW(true, 300, 8, 8)).toBeLessThanOrEqual(284);
    expect(BOSS_WORLD_W).toBeLessThan(240);
  });
});
