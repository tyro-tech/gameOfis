import { describe, expect, it } from 'vitest';
import { TAGS } from '../systems/tags';
import { PICTO } from './tag-picto';

describe('departman piktogramları (T29)', () => {
  it('her etiketin 7×7 piktogramı var', () => {
    for (const id of Object.keys(TAGS)) {
      const p = PICTO[id];
      expect(p, id).toBeDefined();
      expect(p).toHaveLength(7);
      for (const r of p) expect(r).toMatch(/^[#.]{7}$/);
    }
  });
  it('Ağ artık çarpı değil (iki köşegen değil)', () => {
    const x = PICTO.ag.every((r, j) => r[j] === '#' && r[6 - j] === '#');
    expect(x).toBe(false);
  });
});
