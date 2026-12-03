import { describe, expect, it } from 'vitest';
import { CHOICES } from '../data';
import raw from '../data/choices.json';
import type { ChoiceData, ChoiceText } from '../data';
import { PICKS, PLACEHOLDER, SCENES, choiceLines, choicesOn, live } from './choices';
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
      // T10 kuralları (Faz E kapalı veriyle): boss tipine göre metin, bilinmeyen tip `default`, Murat fısıltısı
      const V1 = live({ ...CHOICES, v2: { ...CHOICES.v2!, approved: false } } as ChoiceData);
      const bedo = choiceLines('boss', 'bedo', null, V1),
        gm = choiceLines('boss', 'gm', null, V1),
        other = choiceLines('boss', 'yok', null, V1);
      expect(bedo.open).not.toBe(PLACEHOLDER.npc);
      expect(bedo.open).not.toBe(gm.open);
      expect(other.open).toBe((CHOICES.scenes.boss.text as Record<string, ChoiceText>).default.open);
      const m = choiceLines('murat', null, 'kuyruk', V1),
        m0 = choiceLines('murat', null, null, V1);
      expect(m.react.listen).not.toBe(m0.react.listen); // dinleyen günün ilk boss'una göre fısıltıyı duyar
      expect(m.open).toContain('{HITAP}'); // çağıran (CutScene → cutText) çözer
    },
  );

  // --- Faz E (approvals/2026-12-03-faz-e-choices.md, CEO onaylı): yalnız onaylı satırlar; sınırlar ---
  const V = CHOICES.v2;
  it.runIf(!!V?.approved)(
    'Faz E: düğmeler ≤ 34, tepki ≤ 90, dedikodu ≤ 75 (en uzun hitapla), marka yok',
    () => {
      const long = Math.max(...['pinar', 'timur', 'mahmut'].map((p) => hitap(p).length)),
        n = (l: string) => [...plain(l).replace('{HITAP}', 'x'.repeat(long))].length;
      for (const sc of SCENES)
        for (const [k, t] of textsOf(V!.scenes[sc].text)) {
          for (const lab of [t.listen.label ?? '', ...t.opts.map((o) => o.label), t.interrupt.label]) {
            expect(lab.length, `${sc}${k}: Dinle düğmesi`).toBeGreaterThan(0);
            expect(n(lab), `${sc}${k}: ${lab}`).toBeLessThanOrEqual(34);
            expect(BRAND.test(lab), lab).toBe(false);
          }
          for (const l of [t.open, t.listen.react, t.interrupt.react, ...t.opts.map((o) => o.react)]) {
            expect(n(l), `${sc}${k}: ${l}`).toBeLessThanOrEqual(90);
            expect(BRAND.test(l), l).toBe(false);
          }
        }
      for (const [b, l] of Object.entries(V!.gossip)) {
        expect(n(l), `gossip.${b}`).toBeLessThanOrEqual(75);
        expect(BRAND.test(l), l).toBe(false);
      }
      expect(Object.keys(V!.gossip).sort()).toEqual(['bedo', 'can', 'gm', 'kuyruk', 'm55']);
      for (const l of Object.values(V!.angryLine)) expect(n(l)).toBeLessThanOrEqual(40);
    },
  );
  it.runIf(!!V?.approved)(
    'Faz E: her seçenekte etki satırı + kural kartı; hediye adı ≤ 18, açıklama ≤ 40',
    () => {
      for (const sc of SCENES)
        for (const ch of PICKS) {
          const sh = (V!.scenes[sc].show as Record<string, { fx: string; title: string; line: string }>)[ch];
          expect(sh, `${sc}.${ch}`).toBeTruthy();
          expect(sh.fx.length * sh.title.length * sh.line.length, `${sc}.${ch}`).toBeGreaterThan(0);
          expect([...sh.line].length, `${sc}.${ch}`).toBeLessThanOrEqual(56);
        }
      for (const [id, g] of Object.entries(V!.gifts)) {
        if (g.off) continue;
        expect([...(g.name ?? '')].length, id).toBeGreaterThan(0);
        expect([...(g.name ?? '')].length, id).toBeLessThanOrEqual(18);
        expect([...(g.desc ?? '')].length, id).toBeLessThanOrEqual(40);
        expect(BRAND.test(`${g.name} ${g.desc} ${g.toast}`), id).toBe(false);
      }
    },
  );
  it('Faz E: Murat +10 açık (FK2, Cenk 2026-12-03): onaylı metin, Murat Bey personasını açar', () => {
    const g = V?.gifts.murat10;
    expect(g?.off).toBeUndefined();
    expect(g?.fx.unlock).toBe('murat');
    expect(g?.name).toBe('Murat Bey Sahada');
    expect([...(g?.desc ?? '')].length).toBeLessThanOrEqual(40);
    expect(BRAND.test(`${g?.name} ${g?.desc} ${g?.toast}`)).toBe(false);
    expect(V?.unlock?.murat?.title).toBeTruthy();
    expect(V?.selfTea).toBeTruthy();
  });
});
