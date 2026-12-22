import { describe, expect, it } from 'vitest';
import { ENEMY_LOOK } from '../data';
import { corpseAt, corpseLife, Corpses, type DeathAnim } from './corpses';

const R = ENEMY_LOOK.corpse,
  A: DeathAnim = { frames: ['z_death_0', 'z_death_1', 'z_death_2', 'z_death_3'], fps: 12, org: [0.5, 1] },
  at = (t0: number, a = A) => ({ x: 1, y: 2, t0, a, sc: 1, flip: false });

describe('düşman ölüm kareleri (systems/corpses.ts)', () => {
  it('kareler sırayla, son karede bekler, söner; toplam ≤ 0,9 sn', () => {
    expect(R.max).toBeLessThanOrEqual(0.9);
    const L = corpseLife(A, R);
    expect(L).toBeLessThanOrEqual(0.9);
    expect(L).toBeGreaterThan(A.frames.length / A.fps + R.fade); // bekleme kesilmiyor
    expect([0, 0.09, 0.17, 0.26, 0.4].map((t) => corpseAt(A, R, t)?.frame)).toEqual([
      ...A.frames,
      'z_death_3',
    ]);
    expect(corpseAt(A, R, 0.4)?.alpha).toBe(1);
    expect(corpseAt(A, R, L - R.fade / 2)?.alpha).toBeCloseTo(0.5);
    expect(corpseAt(A, R, L)).toBeNull();
    expect(corpseAt(A, R, NaN)).toBeNull();
  });
  it('en çok `cap` ceset; doluysa false, süresi dolanın yeri açılır', () => {
    expect(R.cap).toBe(12);
    const c = new Corpses(R);
    for (let i = 0; i < R.cap; i++) expect(c.add(at(1))).toBe(true);
    expect(c.add(at(1.1))).toBe(false);
    expect(c.list.length).toBe(R.cap);
    expect(c.add(at(2))).toBe(true);
    expect(c.list.length).toBe(1);
  });
  it('kare yoksa ya da konum bozuksa bırakmaz', () => {
    const c = new Corpses(R);
    expect(c.add(at(0, { ...A, frames: [] }))).toBe(false);
    expect(c.add({ ...at(0), x: NaN })).toBe(false);
  });
});
