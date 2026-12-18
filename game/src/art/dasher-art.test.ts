import { describe, expect, it } from 'vitest';
import { DASHER_ANIMS, DASHER_FRAMES } from './dasher-art';
import { ED } from '../data';

describe('Deadline Koşucusu kareleri (art/dasher-art.ts)', () => {
  it('walk 6, tele 2, dash 2, tired 2; ed.json spr dasher', () => {
    expect(Object.fromEntries(Object.entries(DASHER_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      walk: 6,
      tele: 2,
      dash: 2,
      tired: 2,
    });
    expect(Object.keys(DASHER_FRAMES)).toContain('dasher_tired_1');
    expect(ED.dasher.spr).toBe('dasher');
  });
  it('40×34, dış çizgi #15171c, kenar satır/sütunda yalnız dış çizgi, ayak tabanı y=32', () => {
    for (const [name, f] of Object.entries(DASHER_FRAMES)) {
      const p = f(),
        d = p.pixels();
      expect([p.w, p.h], name).toEqual([40, 34]);
      const at = (x: number, y: number) => {
        const i = (y * p.w + x) * 4;
        return d[i + 3]
          ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
          : null;
      };
      for (let x = 0; x < p.w; x++)
        for (const y of [0, p.h - 1]) expect([null, '#15171c'], name).toContain(at(x, y));
      for (let y = 0; y < p.h; y++)
        for (const x of [0, p.w - 1]) expect([null, '#15171c'], name).toContain(at(x, y));
      let foot = false;
      for (let x = 0; x < p.w; x++) if (at(x, 32) && at(x, 32) !== '#15171c') foot = true;
      expect(foot, name).toBe(true);
    }
  });
});
