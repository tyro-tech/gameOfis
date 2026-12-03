import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { PERSONA, type PersonaId } from '../data';
import { introLine, introPool, motto } from './intro-line';
import { recentOf, remember, type Hist } from './gen';

const IDS = contentPersonas(Object.keys(PERSONA) as PersonaId[]); // Murat: 2 onaylı giriş cümlesi (FK2)

describe('günün giriş cümlesi', () => {
  it('ilk mesai mottoyla açılır', () => {
    for (const id of IDS) expect(introLine(id, 0, 0)).toBe(motto(id));
  });
  it('art arda iki mesai aynı cümleyle başlamaz; 6 mesailik pencerede tekrar az', () => {
    for (const id of IDS) {
      const hist: Hist = {},
        seq: string[] = [];
      for (let runs = 1; runs < 40; runs++) {
        const t = introLine(id, runs, runs, recentOf(hist, 'intro', id));
        if (seq.length) expect(t, `${id} mesai ${runs}`).not.toBe(seq[seq.length - 1]);
        seq.push(t);
        remember(hist, 'intro', id, t);
      }
      // havuz büyükse 4 mesailik pencerede çoğunlukla hepsi farklı
      const n = introPool(id, 1).length;
      if (n >= 6) {
        let dup = 0;
        for (let i = 3; i < seq.length; i++) if (new Set(seq.slice(i - 3, i + 1)).size < 4) dup++;
        expect(dup, id).toBeLessThan(seq.length / 2);
      }
    }
  });
  it('havuz çeşitli: her personada en az 3 cümle, 10 mesaide en az 3 farklı cümle', () => {
    for (const id of IDS) {
      expect(introPool(id, 1).length, id).toBeGreaterThanOrEqual(3);
      const hist: Hist = {},
        seen = new Set<string>();
      for (let d = 1; d <= 10; d++) {
        const t = introLine(id, d, d, recentOf(hist, 'intro', id));
        remember(hist, 'intro', id, t);
        seen.add(t);
      }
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
