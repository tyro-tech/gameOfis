import { describe, expect, it } from 'vitest';
import { CHOICES } from '../data';
import raw from '../data/choices.json';
import { PLACEHOLDER, choiceLines } from './choices';

/**
 * KAPI TESTİ (T10): onaysız diyalog satırı repoya sızmasın. Repo public; taslaklar gitignore'daki onay dosyasında
 * (docs/production/approvals/ulti-lines.json `choices`). `data/choices.json` `approved: false` iken JSON'daki tek
 * metinler: `_` notu ve sahneyi açan MID kimlikleri (gerçek ara sahne anahtarı). Metin eklenecekse aynı değişiklikte
 * Cenk onayıyla `approved: true` yapılır.
 */
function strings(v: unknown, path = '', out: [string, string][] = []): [string, string][] {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) strings(x, path ? `${path}.${k}` : k, out);
  return out;
}

describe('choices.json onay kapısı', () => {
  const approved = CHOICES.approved === true;

  it.skipIf(approved)('approved:false iken sahnelerde `text` yok', () => {
    for (const [id, s] of Object.entries(CHOICES.scenes)) expect(s, id).not.toHaveProperty('text');
  });
  it.skipIf(approved)('approved:false iken tek metinler `_` ve MID kimlikleri (serbest metin yok)', () => {
    const mids = new Set(['murat', 'can', 'bedo', 'gm', 'kuyruk']);
    for (const [p, v] of strings(raw)) {
      if (p === '_') continue;
      expect(p, p).toMatch(/^scenes\.\w+\.(mids|friMids)\[\d+\]$/);
      expect(mids.has(v), `${p}: ${v}`).toBe(true);
    }
  });
  it.skipIf(approved)('approved:false iken etki değerleri yalnız sayı/bool', () => {
    for (const [id, s] of Object.entries(CHOICES.scenes))
      for (const [ch, f] of Object.entries(s.fx))
        for (const [k, v] of Object.entries(f))
          expect(['number', 'boolean'], `${id}.${ch}.${k}`).toContain(typeof v);
  });
  it('oyundaki metin onaysızken nötr yer tutucu', () => {
    if (approved) return;
    const l = choiceLines('boss', 'bedo', null);
    expect(l.open).toBe(PLACEHOLDER.npc);
    expect([l.a, l.b, l.cut]).toEqual([PLACEHOLDER.a, PLACEHOLDER.b, PLACEHOLDER.cut]);
  });
  it.runIf(approved)('onaylıysa her sahnede metin; düğmeler tek satır ≤ 28 karakter', () => {
    for (const [id, s] of Object.entries(CHOICES.scenes)) {
      expect(s.text, id).toBeTruthy();
      const list = s.text && 'open' in s.text ? [s.text] : Object.values(s.text ?? {});
      for (const t of list as { opts: { label: string }[]; interrupt: { label: string } }[])
        for (const lab of [...t.opts.map((o) => o.label), t.interrupt.label])
          expect(lab.length, `${id}: ${lab}`).toBeLessThanOrEqual(28);
    }
  });
});
