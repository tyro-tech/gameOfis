import { describe, expect, it } from 'vitest';
import { ED, ULTI, type PersonaId, type UltiData } from '../data';
import ultiRaw from '../data/ulti.json';
import { ultiDesc, ultiText } from './ulti';
import { plain } from './markup';

/**
 * KAPI TESTİ (T6): onaysız mizah metni repoya sızmasın. Repo public. Metinler Cenk onaylı (2026-12-01,
 * docs/production/approvals/2026-12-01-ulti-and-choices.md): `approved: true`, her personada name/desc/say/ready.
 * `approved: false` yapılırsa persona girdilerinde HİÇBİR metin alanı olmamalı (yalnız sayılar): aşağıdaki
 * skipIf testleri o zaman yeniden devreye girer. Onaylıyken: sınırlar (ad ≤ 18, desc/balon ≤ 40, işaretler
 * sayılmaz), marka yok, her persona eksiksiz.
 */
const BRAND =
  /LinkedIn|WhatsApp|Instagram|Notion|DocuSign|ChatGPT|Teams\b|Zoom\b|Slack|Outlook|Jira|Google|Twitter|TikTok|Facebook|YouTube|Starbucks|iPhone|Playboy/i;
const ALL: PersonaId[] = [
  'pinar',
  'mahmut',
  'ibo',
  'serkan',
  'hale',
  'huseyin',
  'erhan',
  'mehmet',
  'timur',
  'nuri',
];

/** JSON'daki tüm metin yaprakları: yol → değer */
function strings(v: unknown, path = '', out: [string, string][] = []): [string, string][] {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) strings(x, path ? `${path}.${k}` : k, out);
  return out;
}

describe('ulti.json onay kapısı', () => {
  const approved = ULTI.approved === true;

  it.skipIf(approved)(
    'approved:false iken persona girdilerinde metin alanı yok (name/say/ready/başka ad)',
    () => {
      for (const [id, u] of Object.entries(ULTI.persona)) {
        for (const k of ['name', 'desc', 'say', 'ready']) expect(u, `${id}.${k}`).not.toHaveProperty(k);
        // başka bir ad altında da metin gizlenemez: sayı/bool dışı değer yok. İstisna: `ban` (geçirilemeyen düşman
        // TİPLERİ, ör. Nuri'de "kidemli"): her öğe ED'de gerçek bir düşman kimliği olmalı, serbest metin değil.
        for (const [k, v] of Object.entries(u)) {
          if (k === 'ban') {
            expect(Array.isArray(v), `${id}.ban`).toBe(true);
            for (const t of v as string[]) expect(Object.keys(ED), `${id}.ban: ${t}`).toContain(t);
          } else expect(['number', 'boolean'], `${id}.${k} (${typeof v})`).toContain(typeof v);
        }
      }
    },
  );
  it.skipIf(approved)("approved:false iken JSON'daki tek metinler: `_` notu ve nötr ULTİ / ULTİ!", () => {
    const paths = strings(ultiRaw)
      .map(([p]) => p)
      .filter((p) => !/^persona\.\w+\.ban\[\d+\]$/.test(p)); // düşman tipi kimlikleri yukarıda doğrulanır
    expect(paths.sort()).toEqual(['_', 'neutral.fire', 'neutral.name']);
    expect(ULTI.neutral.name).toMatch(/^ULTİ$/);
    expect(ULTI.neutral.fire).toMatch(/^ULTİ!$/);
  });
  it.skipIf(approved)(
    'approved:false iken persona başına approved:true da olamaz (tek bayrak kuralı)',
    () => {
      for (const [id, u] of Object.entries(ULTI.persona)) expect(u.approved, id).not.toBe(true);
    },
  );
  it('onaysız ya da metinsiz her persona için oyundaki metin nötr: ad "ULTİ", hazır balonu ve tetik repliği boş', () => {
    for (const id of ALL) {
      const t = ultiText(id);
      if (!approved) {
        expect(t, id).toEqual({ name: 'ULTİ', say: [], ready: [], approved: false });
      } else if (!t.approved) {
        expect(t.say, id).toEqual([]);
        expect(t.ready, id).toEqual([]);
      }
    }
  });
  it('onay mantığı: global false her şeyi kapatır; metin eksik / persona false / boş ad nötr kalır', () => {
    const def = { ...ULTI.persona.pinar!, name: 'Ad', say: ['a'], ready: ['b'] };
    const mk = (over: Partial<UltiData>, p: object = def): UltiData => ({
      ...ULTI,
      persona: { pinar: p as never },
      ...over,
    });
    const neutral = { name: 'ULTİ', say: [], ready: [], approved: false };
    expect(ultiText('pinar', mk({ approved: false }))).toEqual(neutral);
    expect(ultiText('pinar', mk({ approved: true }, { ...def, approved: false }))).toEqual(neutral);
    expect(ultiText('pinar', mk({ approved: true }, { ...def, name: '' }))).toEqual(neutral);
    expect(ultiText('pinar', mk({ approved: true }, { dur: 1 }))).toEqual(neutral);
    expect(ultiText('mahmut', mk({ approved: true }))).toEqual(neutral); // tanımı yok
    expect(ultiText('pinar', mk({ approved: true }))).toMatchObject({ name: 'Ad', approved: true });
    // onaylı ama say/ready yoksa dizi boş (undefined değil)
    expect(
      ultiText('pinar', mk({ approved: true }, { ...def, say: undefined, ready: undefined })),
    ).toMatchObject({
      say: [],
      ready: [],
    });
  });
  it('metin onaylanırsa sınırlar: ad ≤ 18, desc/balon ≤ 40 karakter (işaretler sayılmaz), boş satır yok', () => {
    for (const [id, u] of Object.entries(ULTI.persona)) {
      expect([...(u.name ?? '')].length, id).toBeLessThanOrEqual(18);
      const desc = typeof u.desc === 'string' ? u.desc : '';
      expect([...plain(desc)].length, `${id}.desc`).toBeLessThanOrEqual(40);
      for (const t of [...(u.say ?? []), ...(u.ready ?? [])]) {
        expect(plain(t).trim().length, id).toBeGreaterThan(0);
        expect([...plain(t)].length, `${id}: ${t}`).toBeLessThanOrEqual(40);
      }
    }
  });
  it.runIf(approved)(
    'onaylıyken her persona eksiksiz: ad, desc, ≥ 2 ulti repliği, ≥ 1 hazır balonu; marka yok',
    () => {
      for (const id of ALL) {
        const t = ultiText(id),
          d = ultiDesc(id);
        expect(t.approved, id).toBe(true);
        expect(t.name, id).not.toBe(ULTI.neutral.name);
        expect(d?.desc.trim().length, `${id}.desc`).toBeGreaterThan(0);
        expect(t.say.length, `${id}.say`).toBeGreaterThanOrEqual(2);
        expect(t.ready.length, `${id}.ready`).toBeGreaterThanOrEqual(1);
        for (const s of [t.name, d!.desc, ...t.say, ...t.ready])
          expect(BRAND.test(s), `${id}: ${s}`).toBe(false);
      }
    },
  );
  it('ultiDesc: onaysız, persona kapalı ya da desc boşsa null', () => {
    const def = { ...ULTI.persona.pinar!, name: 'Ad', desc: 'Ne yapar.' };
    const mk = (approved: boolean, p: object = def): UltiData => ({
      ...ULTI,
      approved,
      persona: { pinar: p as never },
    });
    expect(ultiDesc('pinar', mk(true))).toEqual({ name: 'Ad', desc: 'Ne yapar.' });
    expect(ultiDesc('pinar', mk(false))).toBeNull();
    expect(ultiDesc('pinar', mk(true, { ...def, approved: false }))).toBeNull();
    expect(ultiDesc('pinar', mk(true, { ...def, desc: ' ' }))).toBeNull();
    expect(ultiDesc('mahmut', mk(true))).toBeNull();
  });
});
