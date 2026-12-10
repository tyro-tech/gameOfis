import { describe, expect, it } from 'vitest';
import { hudV2 } from './hud-v2';
import {
  BOSS_WORLD_GAP,
  BOSS_WORLD_W,
  BOSS_WORLD_W_ROW,
  bossWorldRect,
  bossWorldSize,
  bossWorldW,
} from './boss-world';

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
    expect(bossWorldW(true, 402, 8, 8)).toBe(BOSS_WORLD_W_ROW);
    expect(bossWorldW(true, 140, 8, 8)).toBe(124);
    expect(bossWorldW(true, 100, 8, 8)).toBe(120);
  });
});

/** F6O (Cenk 2026-12-10 "bossun can cubuğu çok büyük boss üstünde bir tık küçült"): F6I ölçüsünün ~%15–20 altı */
describe('F6O kompakt boss çubuğu', () => {
  const Z = { l: 0, r: 0, t: 0, b: 0 },
    E16 = { l: 16, r: 16, t: 16, b: 16 };
  const F6I = { pc: { w: 208, h: 42 }, pcBig: { h: 46 }, row: { w: 200 } };
  it('PC: genişlik ≤ 176, yükseklik ve yazı ~%15–20 küçük; Büyük yazıda F6I genişliğini aşmaz', () => {
    for (const big of [false, true]) {
      const v = hudV2({
          W: 1366,
          H: 768,
          edge: E16,
          safe: Z,
          profile: 'DESKTOP',
          compact: false,
          input: 'mouse',
          big,
        }).v2,
        s = bossWorldSize(v, 1366, 16, 16),
        old = big ? F6I.pcBig.h : F6I.pc.h;
      expect(s.w).toBeLessThanOrEqual(big ? F6I.pc.w : 176);
      expect(s.h).toBeLessThanOrEqual(Math.round(old * 0.85));
      expect(s.h).toBeGreaterThanOrEqual(Math.round(old * 0.78));
      expect(s.font).toBeLessThan(v.bossFont);
      expect(s.h).toBe(s.pad + s.font + 4 + s.barH + s.pad);
    }
  });
  it('dikey tek satır: genişlik ≤ 160 (Büyük yazıda ≤ 184), yükseklik ve yazı ×0,82', () => {
    for (const big of [false, true]) {
      const v = hudV2({
          W: 402,
          H: 874,
          edge: { l: 12, r: 12, t: 59, b: 34 },
          safe: Z,
          profile: 'PHONE',
          compact: false,
          input: 'touch',
          big,
        }).v2,
        s = bossWorldSize(v, 402, 12, 12);
      expect(s.w).toBeLessThanOrEqual(big ? 184 : 160);
      expect(s.w).toBeLessThan(F6I.row.w);
      expect(s.h).toBe(Math.round(v.boss.h * 0.82));
      expect(s.h).toBeLessThan(v.boss.h);
      expect(s.font).toBe(Math.round(v.bossFont * 0.82));
      expect(s.barH).toBe(s.h);
    }
  });
});
