import { describe, expect, it } from 'vitest';
import raw from '../data/hints.json';
import { HINTS, HINT_IDS, hintText } from './hints';

/**
 * KAPI TESTİ (R3): onaysız ipucu metni repoya sızmasın. Repo public; taslaklar gitignore'daki onay dosyasında
 * (docs/production/approvals/faz1-lines.json). `data/hints.json` `approved: false` iken JSON'da metin alanı yok;
 * metin eklenecekse aynı değişiklikte Cenk onayıyla `approved: true` yapılır.
 */
describe('hints.json onay kapısı', () => {
  const approved = HINTS.approved === true;

  it.skipIf(approved)('approved:false iken yalnız `approved` alanı var (metin yok)', () => {
    expect(Object.keys(raw)).toEqual(['approved']);
    expect(raw).not.toHaveProperty('text');
  });
  it.skipIf(approved)('approved:false iken hiçbir ipucu gösterilmez', () => {
    for (const id of HINT_IDS) expect(hintText(id), id).toBeNull();
  });
  it('approved:true olsa bile boş/eksik metin gösterilmez', () => {
    expect(hintText('curse', { approved: true, text: { curse: '  ' } })).toBeNull();
    expect(hintText('agenda', { approved: true, text: {} })).toBeNull();
    expect(hintText('agenda', { approved: true, text: { agenda: 'x' } })).toBe('x');
    expect(hintText('agenda', { approved: false, text: { agenda: 'x' } })).toBeNull();
  });
});
