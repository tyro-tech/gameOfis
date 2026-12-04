import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { PERSONA, type PersonaId } from '../data';
import { introCtx, introLine, introPick, motto, noteIntro } from './intro-line';
import { BOOK } from './lines/book';
import { LineMemory } from './lines/memory';
import { eligible } from './lines/pick';

const IDS = contentPersonas(Object.keys(PERSONA) as PersonaId[]); // Murat: 2 onaylı giriş cümlesi (FK2)
const pool = (id: PersonaId, day: number) => eligible(BOOK, introCtx(id, day));
/** n mesai: her mesai başı günün cümlesi seçilir ve hafızaya yazılır (GameScene gibi). */
function seq(id: PersonaId, from: number, to: number, mem = new LineMemory()) {
  const out: string[] = [];
  for (let runs = from; runs < to; runs++) {
    const l = introPick(id, runs, runs, mem)!;
    noteIntro(id, l, mem);
    out.push(l.text);
  }
  return out;
}

describe('günün giriş cümlesi', () => {
  it('ilk mesai mottoyla açılır', () => {
    for (const id of IDS) expect(introLine(id, 0, 0, new LineMemory())).toBe(motto(id));
    expect(motto('pinar')).toBe(PERSONA.pinar.q.replace(/^"|"$/g, ''));
  });
  it('art arda iki mesai aynı cümleyle başlamaz; 6 mesailik pencerede tekrar az', () => {
    for (const id of IDS) {
      const s = seq(id, 1, 40);
      for (let i = 1; i < s.length; i++) expect(s[i], `${id} mesai ${i + 1}`).not.toBe(s[i - 1]);
      // havuz büyükse 4 mesailik pencerede çoğunlukla hepsi farklı
      if (pool(id, 1).length >= 6) {
        let dup = 0;
        for (let i = 3; i < s.length; i++) if (new Set(s.slice(i - 3, i + 1)).size < 4) dup++;
        expect(dup, id).toBeLessThan(s.length / 2);
      }
    }
  });
  it('havuz çeşitli: her personada en az 3 cümle, 10 mesaide en az 3 farklı cümle', () => {
    for (const id of IDS) {
      expect(pool(id, 1).length, id).toBeGreaterThanOrEqual(3);
      expect(new Set(seq(id, 1, 11)).size, id).toBeGreaterThanOrEqual(3);
    }
  });
  it('aynı kayıt aynı cümle (tohumlu); seçim hafızaya yazmaz', () => {
    const mem = new LineMemory();
    expect(introLine('pinar', 7, 9, mem)).toBe(introLine('pinar', 7, 9, mem));
  });
  it('güne özel satır yalnız o gün (start@pzt Pazartesi dışında yok); bant yok: hepsi eşit', () => {
    const pzt = pool('pinar', 0),
      sal = pool('pinar', 1);
    expect(pzt.length).toBeGreaterThan(sal.length);
    // Pazartesi satırı (pri 1) düz havuzda: payı havuzdaki payı kadar (eski düz seçim), %75 bant tercihi yok
    let n = 0;
    for (let runs = 1; runs <= 400; runs++) if (introPick('pinar', 0, runs, new LineMemory())?.pri) n++;
    const share = pzt.filter((l) => l.pri).length / pzt.length;
    expect(n / 400).toBeGreaterThan(share * 0.6);
    expect(n / 400).toBeLessThan(share * 1.6);
  });
});
