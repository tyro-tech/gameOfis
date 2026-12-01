import { describe, expect, it } from 'vitest';
import { PERSONA, type PersonaId } from '../data';
import { introLine, introPool, motto } from './intro-line';

const IDS = Object.keys(PERSONA) as PersonaId[];

describe('günün giriş cümlesi', () => {
  it('ilk mesai mottoyla açılır', () => {
    for (const id of IDS) expect(introLine(id, 0, 0)).toBe(motto(id));
  });
  it('art arda iki mesai aynı cümleyle başlamaz', () => {
    for (const id of IDS)
      for (let runs = 1; runs < 30; runs++) {
        const day = runs; // her mesai bir gün ilerlesin
        expect(introLine(id, day, runs), `${id} gün ${day}`).not.toBe(introLine(id, day - 1, runs - 1));
      }
  });
  it('havuz çeşitli: her personada en az 3 cümle, 10 günde en az 3 farklı cümle', () => {
    for (const id of IDS) {
      expect(introPool(id, 1).length, id).toBeGreaterThanOrEqual(3);
      const seen = new Set(Array.from({ length: 10 }, (_, d) => introLine(id, d + 1, d + 1)));
      expect(seen.size, id).toBeGreaterThanOrEqual(3);
    }
  });
  it('aynı kayıt aynı cümle (tohumlu)', () => {
    expect(introLine('pinar', 7, 9)).toBe(introLine('pinar', 7, 9));
  });
  it('güne özel satır yalnız o gün (start@pzt Pazartesi dışında yok)', () => {
    const pzt = introPool('pinar', 0),
      sal = introPool('pinar', 1);
    expect(pzt.length).toBeGreaterThan(sal.length);
  });
});
