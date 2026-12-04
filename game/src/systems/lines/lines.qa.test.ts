// Tek ortak onay kapısı testi (ADR 0017 §4): satır okuyan her kaynakta `approved: false` iken oyuna o kaynaktan hiçbir
// satır çıkmaz; seçici susar (null) ve çağıran kendi nötr metnini kullanır. Yeni onaylı kaynak = adaptörde `gate(...)`,
// burada ayrı test yazılmaz. Bugünkü eski seçiciler de aynı kapıyı uygular (otLine, muhabbet `sources`).
import { describe, expect, it } from 'vitest';
import { otLine } from '../overtime';
import { sources } from '../muhabbet';
import { Rng } from '../rng';
import { LEGACY, adaptLines, type LegacySrc } from './adapt';
import { indexLines, pickLine } from './pick';

/** kaynak dosyası → adaptör girdisindeki alanı */
const FIELD: Record<string, keyof LegacySrc> = { 'muhabbet.json': 'muhabbet', 'overtime.json': 'overtime' };
const withApproved = (file: string, approved: boolean): LegacySrc => {
  const f = FIELD[file];
  return { ...LEGACY, [f]: { ...(LEGACY[f] as object), approved } };
};
const { gates } = adaptLines(LEGACY, true);

describe('onay kapısı (tek test, her kaynak)', () => {
  it('satır okuyan ve approved alanı olan her kaynak kapı olarak kayıtlı', () => {
    const withFlag = Object.entries(LEGACY)
      .filter(([, v]) => v && typeof v === 'object' && 'approved' in v)
      .map(([k]) => k);
    expect(gates.map((g) => FIELD[g.src]).sort()).toEqual(withFlag.sort());
  });

  it.each(gates.map((g) => g.src))('%s: kapalıyken yalnız susar, açıkken satır var', (file) => {
    const groups = new Set(gates.find((g) => g.src === file)!.groups);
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

  it('eski seçiciler de aynı kapıda: otLine null, Murat yalnız temel havuz', () => {
    const ot = { ...LEGACY.overtime, approved: false } as Parameters<typeof otLine>[3];
    for (const key of Object.keys(LEGACY.overtime.lines)) expect(otLine(key, new Rng(1), {}, ot)).toBeNull();
    expect(sources({ ...LEGACY.muhabbet, approved: false })).toHaveLength(1);
  });
});
