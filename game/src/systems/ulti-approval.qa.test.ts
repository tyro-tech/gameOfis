import { describe, expect, it } from 'vitest';
import { ED, ULTI, type PersonaId, type UltiData } from '../data';
import ultiRaw from '../data/ulti.json';
import { ultiText } from './ulti';

/**
 * KAPI TESTİ (T6): onaysız mizah metni repoya sızmasın. Repo public; ulti ad/balon taslakları gitignore'daki onay
 * dosyasında durur (docs/production/approvals/). `data/ulti.json` `approved: false` iken persona girdilerinde
 * HİÇBİR metin alanı olmamalı (yalnız sayılar); metin eklenecekse aynı değişiklikte Cenk onayıyla `approved: true`
 * yapılır. Bu test taslak sızarsa kırılır: onay gelmeden `name/say/ready` (ya da başka adla metin) eklenemez.
 */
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
        for (const k of ['name', 'say', 'ready']) expect(u, `${id}.${k}`).not.toHaveProperty(k);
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
  it('metin onaylanırsa sınırlar: ad ≤ 18, balon ≤ 40 karakter, boş satır yok', () => {
    for (const [id, u] of Object.entries(ULTI.persona)) {
      expect((u.name ?? '').length, id).toBeLessThanOrEqual(18);
      for (const t of [...(u.say ?? []), ...(u.ready ?? [])]) {
        expect(t.trim().length, id).toBeGreaterThan(0);
        expect(t.length, id).toBeLessThanOrEqual(40);
      }
    }
  });
});
