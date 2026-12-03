import { describe, expect, it } from 'vitest';
import { CATCH_T, IN_MAX, updateNpcs, type Npc } from './npcs';
import type { GameScene } from '../scenes/GameScene';

/** updateNpcs'in kullandığı kadar sahne: kahraman, NPC listesi, görüş yarıçapı. Çaysız ziyaret: çay/konuşma yok. */
function world(spd: number, d = 334) {
  const n = { x: d, y: 0, st: 'in', t: 0, face: 1, dry: true, spr: { destroy() {} } } as unknown as Npc;
  const s = { p: { x: 0, y: 0, spd }, npcs: [n], viewR: () => 400 } as unknown as GameScene;
  return { s, n };
}
/** Murat'ın varış süresi (sn); kahraman `vx` px/sn ile Murat'tan uzaklaşır. */
function arrive(spd: number, vx: number, dt = 1 / 30) {
  const { s, n } = world(spd);
  for (let t = 0; t < 30; t += dt) {
    s.p.x -= vx * dt;
    updateNpcs(s, dt);
    if (n.st !== 'in') return t;
  }
  return Infinity;
}

describe('Murat Bey yetişme kuralı (QA B4)', () => {
  it('duran kahramana eskisi gibi yürür, IN_MAX içinde varır', () => {
    const t = arrive(60, 0);
    expect(t).toBeLessThanOrEqual(IN_MAX + 0.05);
    expect(t).toBeGreaterThan(CATCH_T); // ilk saniyeler sakin yürüyüş
  });
  it('tam hızla kaçan kahramana da IN_MAX içinde varır (eskiden hiç varamıyordu)', () => {
    for (const spd of [50, 66, 90]) expect(arrive(spd, spd)).toBeLessThanOrEqual(IN_MAX + 0.05);
  });
  it('kestirmeden gelişte kahramanın yanına konur, sonra durur', () => {
    const { s, n } = world(66);
    for (let t = 0; t <= IN_MAX + 0.1 && n.st === 'in'; t += 1 / 30) {
      s.p.x -= 66 / 30;
      updateNpcs(s, 1 / 30);
    }
    expect(n.st).not.toBe('in');
    expect(Math.hypot(n.x - s.p.x, n.y - s.p.y)).toBeLessThan(40);
  });
  it('bozuk hız (NaN) kuralı bozmaz', () => {
    expect(arrive(Number.NaN, 0)).toBeLessThanOrEqual(IN_MAX + 0.05);
  });
});
