// Tek ortak onay kapısı testi (ADR 0017 §4): satır okuyan her kaynakta `approved: false` iken oyuna o kaynaktan hiçbir
// satır çıkmaz; seçici susar (null) ve çağıran kendi nötr metnini kullanır. Yeni onaylı kaynak = adaptörde `gate(...)`,
// burada ayrı test yazılmaz. Fazla Mesai metni motordan okunur (D2): kapı yalnız burada.
import { describe, expect, it } from 'vitest';
import { sources } from '../muhabbet';
import { LEGACY, adaptLines, type LegacySrc } from './adapt';
import { indexLines, pickLine } from './pick';

/** kaynak dosyası → adaptör girdisindeki alanı */
const FIELD: Record<string, keyof LegacySrc> = {
  'muhabbet.json': 'muhabbet',
  'overtime.json': 'overtime',
  'choices.json': 'choices', // seçim sahnesi havuzu (ADR 0021 A3)
  'lines/variants.json': 'variants', // satır kapısı varyantları (Mülakat motto, Murat varış)
};
const withApproved = (file: string, approved: boolean): LegacySrc => {
  if (file in LEGACY.packs)
    return { ...LEGACY, packs: { ...LEGACY.packs, [file]: { ...LEGACY.packs[file], approved } } };
  const f = FIELD[file];
  return { ...LEGACY, [f]: { ...(LEGACY[f] as object), approved } };
};
/** kapının adı: eski kaynakta alan, yeni biçim pakette dosya (`lines/…json`) */
const gateKey = (src: string) => FIELD[src] ?? src;
const { gates } = adaptLines(LEGACY, true);

describe('onay kapısı (tek test, her kaynak)', () => {
  it('satır okuyan ve approved alanı olan her kaynak kapı olarak kayıtlı', () => {
    const withFlag = [
      ...Object.entries(LEGACY)
        .filter(([, v]) => v && typeof v === 'object' && 'approved' in v)
        .map(([k]) => k),
      ...Object.keys(LEGACY.packs),
    ];
    expect(gates.map((g) => gateKey(g.src)).sort()).toEqual(withFlag.sort());
  });

  it.each(gates.map((g) => g.src))('%s: kapalıyken yalnız susar, açıkken satır var', (file) => {
    const groups = new Set(gates.find((g) => g.src === file)!.groups);
    if (file in LEGACY.packs && !LEGACY.packs[file].lines.length) return; // boş paket: kapı kayıtlı, satır yok
    expect(groups.size).toBeGreaterThan(0);
    const on = adaptLines(withApproved(file, true)).lines.filter((l) => groups.has(l.group)),
      off = adaptLines(withApproved(file, false)).lines,
      offIx = indexLines(off);
    expect(on.length).toBeGreaterThan(0);
    expect(off.filter((l) => groups.has(l.group))).toEqual([]);
    // açıkken konuşan her (kanal, konuşmacı, tetik) kapalıyken susar ya da başka (onaylı) kaynaktan konuşur
    for (const l of on) {
      const got = pickLine(offIx, { ch: l.ch, who: l.who, on: l.on, persona: l.when?.persona?.[0] }, {}, 0.5);
      if (got) expect(groups.has(got.group), l.id).toBe(false);
    }
  });

  it('eski seçiciler de aynı kapıda: Murat yalnız temel havuz', () => {
    expect(sources({ ...LEGACY.muhabbet, approved: false })).toHaveLength(1);
  });
});

// Kanon (kök CLAUDE.md §6, Cenk 2026-12-12): Murat Bey "ablacım" yalnız Pınar'a der; diğerlerine "abim" (genel metinde {HITAP}).
const DATA = import.meta.glob<unknown>('../../data/**/*.json', { eager: true, import: 'default' });
describe('Murat hitabı', () => {
  it('"ablacım" yalnız Pınar bağlamında (anahtar pinar / persona:pinar / when.persona [pinar])', () => {
    const bad: string[] = [];
    const isPinar = (k: string) => k === 'pinar' || /persona:pinar(\+|$)/.test(k);
    const walk = (v: unknown, path: string[], pinar: boolean): void => {
      if (typeof v === 'string') {
        if (!pinar && /ablacım/i.test(v)) bad.push(`${path.join('.')}: ${v}`);
      } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, String(i)], pinar));
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        const when = o.when as { persona?: string[] } | undefined;
        const here = pinar || (when?.persona?.length === 1 && when.persona[0] === 'pinar');
        for (const [k, x] of Object.entries(o)) walk(x, [...path, k], here || isPinar(k));
      }
    };
    for (const [file, json] of Object.entries(DATA)) walk(json, [file.replace('../../data/', '')], false);
    expect(bad).toEqual([]);
  });
});
