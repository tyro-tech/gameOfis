import { describe, expect, it } from 'vitest';
import { CHOICES } from '../data';
import raw from '../data/choices.json';
import type { ChoiceText } from '../data';
import { PLACEHOLDER, choiceLines, choicesOn } from './choices';
import { hitap } from './cuts';
import { plain } from './markup';

/**
 * KAPI TESTİ (T10): onaysız diyalog satırı repoya sızmasın. Repo public. Metinler Cenk onaylı (2026-12-01,
 * docs/production/approvals/2026-12-01-ulti-and-choices.md): `approved: true`, her sahnede `text`. `approved: false`
 * yapılırsa JSON'daki tek metinler `_` notu ve MID kimlikleri olmalı (skipIf testleri yeniden devreye girer).
 * Onaylıyken: düğmeler ≤ 28, panel satırları ≤ 90 karakter (işaretler sayılmaz, {HITAP} en uzun hitapla), marka yok.
 */
const BRAND =
  /LinkedIn|WhatsApp|Instagram|Notion|DocuSign|ChatGPT|Teams\b|Zoom\b|Slack|Outlook|Jira|Google|Twitter|TikTok|Facebook|YouTube|Starbucks|iPhone|Playboy/i;
/** sahnenin metin(ler)i: murat/mudur tek, boss tipe göre */
const textsOf = (t: ChoiceText | Record<string, ChoiceText> | undefined): [string, ChoiceText][] =>
  !t ? [] : 'open' in t ? [['', t as ChoiceText]] : Object.entries(t as Record<string, ChoiceText>);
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
      for (const [k, t] of textsOf(s.text)) {
        expect(t.opts.map((o) => o.id).sort(), `${id}${k}`).toEqual(['a', 'b']);
        for (const lab of [...t.opts.map((o) => o.label), t.interrupt.label])
          expect([...plain(lab)].length, `${id}: ${lab}`).toBeLessThanOrEqual(28);
      }
    }
  });
  it.runIf(approved)('onaylıysa panel satırları ≤ 90 (en uzun hitapla), boş değil; marka yok', () => {
    const long = Math.max(...['pinar', 'timur', 'mahmut'].map((p) => hitap(p).length));
    for (const [id, s] of Object.entries(CHOICES.scenes))
      for (const [k, t] of textsOf(s.text)) {
        const lines = [
          t.open,
          t.cut ?? '',
          t.listen.react,
          t.interrupt.react,
          ...t.opts.map((o) => o.react),
          ...Object.values(t.hint ?? {}),
        ].filter((x) => x !== '');
        for (const l of lines) {
          const n = [...plain(l).replace('{HITAP}', 'x'.repeat(long))].length;
          expect(n, `${id}${k}: ${l}`).toBeLessThanOrEqual(90);
          expect(plain(l).trim().length, `${id}${k}`).toBeGreaterThan(0);
          expect(BRAND.test(l), `${id}${k}: ${l}`).toBe(false);
        }
        for (const o of t.opts) expect(BRAND.test(o.label), o.label).toBe(false);
      }
  });
  it.runIf(approved)(
    'onaylıyken özellik açık ve ekrandaki metin gerçek (yer tutucu değil); boss tipine göre, Murat fısıltısı',
    () => {
      expect(choicesOn('')).toBe(true);
      const bedo = choiceLines('boss', 'bedo', null),
        gm = choiceLines('boss', 'gm', null),
        other = choiceLines('boss', 'yok', null);
      expect(bedo.open).not.toBe(PLACEHOLDER.npc);
      expect(bedo.open).not.toBe(gm.open);
      expect(other.open).toBe((CHOICES.scenes.boss.text as Record<string, ChoiceText>).default.open);
      const m = choiceLines('murat', null, 'kuyruk'),
        m0 = choiceLines('murat', null, null);
      expect(m.react.listen).not.toBe(m0.react.listen); // dinleyen günün ilk boss'una göre fısıltıyı duyar
      expect(m.open).toContain('{HITAP}'); // çağıran (CutScene → cutText) çözer
    },
  );
});
