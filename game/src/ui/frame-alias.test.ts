import { describe, expect, it } from 'vitest';
import atlas from '../../public/assets/sprites.json';
import { FRAME_ALIAS, aliasPlan } from './frame-alias';

const names = new Set(Object.keys((atlas as { frames: Record<string, unknown> }).frames));

describe('atlas takma adları (FK2 Murat Bey)', () => {
  it('kaynak karelerin hepsi atlasta', () => {
    for (const L of Object.values(FRAME_ALIAS)) for (const s of L) expect(names.has(s), s).toBe(true);
  });
  it('kahraman yolu için idle/walk/attack kareleri üretilir', () => {
    const plan = new Map(aliasPlan((n) => names.has(n)));
    for (const a of ['idle', 'walk', 'attack']) expect(plan.has(`murat_${a}_0`), a).toBe(true);
    expect(plan.get('murat_walk_5')).toBe('murat_5');
  });
  it('var olan kare ezilmez, kaynağı olmayan atlanır', () => {
    const plan = aliasPlan((n) => n === 'x_0' || n === 'y_0', { y: ['x_0'], z: ['yok_0'] });
    expect(plan).toEqual([]);
    expect(aliasPlan((n) => n === 'x_0', { y: ['x_0'] })).toEqual([['y_0', 'x_0']]);
  });
});
