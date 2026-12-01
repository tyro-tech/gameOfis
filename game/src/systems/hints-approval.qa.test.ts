import { describe, expect, it } from 'vitest';
import raw from '../data/hints.json';
import { HINTS, HINT_IDS, faz1Text, hintText } from './hints';
import { plain } from './markup';

/**
 * KAPI TESTİ (R3): onaysız ipucu metni repoya sızmasın. Repo public. Metinler Cenk onaylı (2026-12-01,
 * docs/production/approvals/2026-12-01-faz1-lines.md): `approved: true`. `approved: false` yapılırsa JSON'da metin
 * alanı olmamalı (skipIf testleri yeniden devreye girer). Onaylıyken: her ipucu ≤ 40, düğme ≤ 18, şablon `{x}`'li.
 */
const BRAND =
  /LinkedIn|WhatsApp|Instagram|Notion|DocuSign|ChatGPT|Teams\b|Zoom\b|Slack|Outlook|Jira|Google|Twitter|TikTok|Facebook|YouTube|Starbucks|iPhone|Playboy/i;
describe('hints.json onay kapısı', () => {
  const approved = HINTS.approved === true;

  it.skipIf(approved)('approved:false iken yalnız `approved` alanı var (metin yok)', () => {
    expect(Object.keys(raw).filter((k) => k !== '_')).toEqual(['approved']);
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
  it.runIf(approved)('onaylıyken her ipucu var, ≤ 40 karakter, marka yok', () => {
    for (const id of HINT_IDS) {
      const t = hintText(id);
      expect(t, id).toBeTruthy();
      expect([...plain(t!)].length, `${id}: ${t}`).toBeLessThanOrEqual(40);
      expect(BRAND.test(t!), id).toBe(false);
    }
  });
  it.runIf(approved)(
    'onaylıyken Faz 1 metinleri: Sicil başlığı, kilitli satır, tekrar ≤ 18, hedef şablonları',
    () => {
      const f = faz1Text();
      expect(f.sicilTitle).toBe('Onaylı Prosedürler');
      expect(f.sicilLocked).toBeTruthy();
      expect([...f.retry].length).toBeLessThanOrEqual(18);
      for (const k of ['evo', 'unlock', 'evos', 'record'] as const) {
        const g = f.goal(k, 'X');
        expect(g, k).toContain('X');
        expect(g, k).not.toContain('{x}');
        expect([...g!.replace('X', '')].length, k).toBeLessThanOrEqual(40);
      }
    },
  );
  it('faz1Text onaysızken nötr: Evrimler, kilitli satır yok, şablon null', () => {
    const f = faz1Text({
      approved: false,
      retry: 'R',
      sicilEvo: { title: 'T', locked: 'L' },
      nextGoal: { evo: '{x}' },
    });
    expect(f.sicilTitle).toBe('Evrimler');
    expect(f.sicilLocked).toBeNull();
    expect(f.retry).toBe('Aynı gün tekrar');
    expect(f.goal('evo', 'X')).toBeNull();
  });
});
