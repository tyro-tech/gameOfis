import { describe, expect, it } from 'vitest';
import { VS_LINES, vsPair, vsSay, type VsLines } from './vs-lines';

const FB = { line: 'Menüyü ben yazarım. Sırayı da.', reply: 'Yedek cevap.' };
const DATA: VsLines = {
  kuyruk: { pinar: { boss: ' Boss lafı. ', hero: 'Karşı laf.' }, mahmut: { boss: 'Yalnız boss.' } },
  can: { pinar: { boss: '', hero: 'Boş boss.' } },
};

describe('vs-lines: boss × persona lafı, yoksa bugünkü satırlar (F5M)', () => {
  it('çift varsa ikisi birden çiftten gelir (kırpılmış)', () => {
    expect(vsPair('kuyruk', 'pinar', DATA)).toEqual({ boss: 'Boss lafı.', hero: 'Karşı laf.' });
    expect(vsSay('kuyruk', 'pinar', FB, DATA)).toEqual({
      line: 'Boss lafı.',
      reply: 'Karşı laf.',
      src: 'pair',
    });
  });
  it('eksik ya da yarım çift: karışık değil, tamamen yedek (bossQuote + answerIn)', () => {
    for (const [b, p] of [
      ['kuyruk', 'mahmut'], // hero yok
      ['can', 'pinar'], // boss boş
      ['kuyruk', 'serkan'], // persona yok
      ['yok', 'pinar'], // boss yok
    ])
      expect(vsSay(b, p, FB, DATA)).toEqual({ ...FB, src: 'fallback' });
  });
  it('onaylı veri: Hayro × Pınar çifti (kareler bu çiftle alınır)', () => {
    expect(vsPair('kuyruk', 'pinar', VS_LINES)).toEqual({
      boss: 'Yeni mezuna yarım porsiyon. Deneme süresi.',
      hero: 'Yarım porsiyon. Fotoğrafı tam çıkar.',
    });
  });
});
