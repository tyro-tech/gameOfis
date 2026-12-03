import { describe, expect, it } from 'vitest';
import { F3_GOALS } from '../data';
import { GOAL_CATS } from '../systems/goals';
import { ICON_N, INK_DARK, INK_RED, OUTLINE, SEAL_IDS, SEAL_N, goalIconPx, sealPx } from './goals-art';

describe('Yıllık Hedefler görselleri', () => {
  it('her kategorinin 12×12 simgesi var; dış kenar yalnız boş ya da #15171c', () => {
    for (const cat of GOAL_CATS) {
      const g = goalIconPx(cat);
      expect(g.length, cat).toBe(ICON_N);
      for (const r of g) expect(r.length, cat).toBe(ICON_N);
      // dolu her pikselin boş komşusu yok: dış çizgi kapalı
      for (let y = 0; y < ICON_N; y++)
        for (let x = 0; x < ICON_N; x++) {
          const c = g[y][x];
          if (!c || c === OUTLINE) continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            expect(g[y + dy]?.[x + dx] ?? null, `${cat} ${x},${y}`).not.toBeNull();
        }
    }
  });
  it('her mührün 15×15 damgası var, yalnız kırmızı mürekkep', () => {
    expect([...SEAL_IDS].sort()).toEqual([...F3_GOALS.seals].sort());
    for (const id of SEAL_IDS) {
      const g = sealPx(id),
        cols = new Set(g.flat().filter(Boolean));
      expect(g.length).toBe(SEAL_N);
      expect(
        [...cols].every((c) => c === INK_RED || c === INK_DARK),
        id,
      ).toBe(true);
      expect(sealPx(id)).toEqual(g); // deterministik
    }
  });
});
