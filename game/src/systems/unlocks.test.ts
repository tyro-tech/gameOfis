import { describe, expect, it } from 'vitest';
import { PERSONA } from '../data';
import { bars, effects, roleLine } from '../ui/persona-card';
import { freshUnlocks, isUnlocked, progress } from './unlocks';
import type { SaveData } from './save';

const sv = (o: Partial<SaveData> = {}) =>
  ({ runs: 0, wins: 0, fesih: 0, kills: 0, earned: 0, seenUnlock: [], ...o }) as SaveData;

describe('persona kilitleri', () => {
  it('Pınar ve Serkan baştan açık, Mahmut ve İbo kilitli', () => {
    const s = sv();
    expect(['pinar', 'serkan'].every((id) => isUnlocked(id as 'pinar', s))).toBe(true);
    expect(isUnlocked('mahmut', s)).toBe(false);
    expect(isUnlocked('ibo', s)).toBe(false);
  });
  it('Mahmut ilk Fesih Bildirimi ile, İbo ilk 18:00 ile açılır', () => {
    expect(isUnlocked('mahmut', sv({ fesih: 1 }))).toBe(true);
    expect(isUnlocked('ibo', sv({ wins: 1 }))).toBe(true);
    expect(isUnlocked('ibo', sv({ fesih: 3 }))).toBe(false);
  });
  it('açılış töreni bir kez', () => {
    expect(freshUnlocks(sv({ fesih: 1 }))).toEqual(['mahmut']);
    expect(freshUnlocks(sv({ fesih: 1, seenUnlock: ['mahmut'] }))).toEqual([]);
  });
  it('tek adımlık koşulda ilerleme yazılmaz', () => {
    expect(progress('mahmut', sv())).toBe('');
  });
});

describe('persona kartı', () => {
  it('rol satırı: "yeni mezun · 23"', () => {
    expect(roleLine(PERSONA.pinar)).toBe('yeni mezun · 23');
  });
  it('etkiler veriden üretilir', () => {
    expect(effects(PERSONA.pinar)).toEqual(['+%20 XP', '−%10 hasar']);
    expect(effects(PERSONA.mahmut)).toContain('1 kez ölmez');
    expect(effects(PERSONA.serkan)).toContain('+%40 toplama menzili');
  });
  it('can ve hız çubukları 2–5, en sağlam Mahmut, en hızlı Serkan', () => {
    for (const P of Object.values(PERSONA)) {
      const b = bars(P);
      expect(b.hp).toBeGreaterThanOrEqual(2);
      expect(b.spd).toBeLessThanOrEqual(5);
    }
    expect(bars(PERSONA.mahmut).hp).toBe(5);
    expect(bars(PERSONA.serkan).spd).toBe(5);
  });
});
