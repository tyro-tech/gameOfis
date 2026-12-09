import { describe, expect, it } from 'vitest';
import { AGENDA, MORN, NEXTFX } from '../data';
import {
  CHIP_MAX,
  chipLead,
  chipRows,
  chipText,
  chipTone,
  chipsOf,
  fitChip,
  fxParts,
  splitEff,
} from './effect-chips';

describe('etki çipleri', () => {
  it('her gündem, lanet, dünkü twist ve sabah durumu için çip ≤ 47 karakter, parça ≤ 2', () => {
    const all = [
      ...AGENDA.agenda.map((a) => chipsOf({ agenda: a.id })),
      ...AGENDA.curse.map((c) => chipsOf({ curse: c.id })),
      ...Object.keys(NEXTFX).map((m) => chipsOf({ mod: m })),
      ...Object.keys(MORN).map((m) => chipsOf({ morn: m })),
    ].flat();
    expect(all.length).toBeGreaterThanOrEqual(9 + 5 + 15 + 10);
    for (const c of all) {
      expect(chipText(c).length, chipText(c)).toBeLessThanOrEqual(CHIP_MAX);
      expect(c.parts.length).toBeGreaterThan(0);
      expect(c.parts.length).toBeLessThanOrEqual(2);
      for (const p of c.parts) expect(p.s).not.toMatch(/-%|\.$/); // eksi işareti U+2212, sonda nokta yok
    }
  });

  it('etkisiz olan çizilmez (Sakin Gün, sakin sabah)', () => {
    expect(chipsOf({ agenda: 'sakin', morn: 'sakin' })).toEqual([]);
  });

  it('sıra LANET, GÜNDEM, DÜN, SABAH; dördü varsa 2 çip + "+2 etki"', () => {
    const cs = chipsOf({ agenda: 'denetim', curse: 'kamera', mod: 'uykusuzgece', morn: 'uyuyakaldin' });
    expect(cs.map((c) => c.tag)).toEqual(['LANET', 'GÜNDEM', 'DÜN', 'SABAH']);
    expect(chipRows(cs)).toEqual({ show: cs.slice(0, 2), more: 2 });
    expect(chipRows(cs.slice(0, 3)).more).toBe(0);
  });

  it('gündem/lanet etkisi fx sayılarından; lanette zarar önce', () => {
    const den = AGENDA.agenda.find((a) => a.id === 'denetim')!;
    expect(fxParts(den)).toEqual([
      { s: 'düşman hızı +%15', tone: 'bad' },
      { s: 'prim +%30', tone: 'good' },
    ]);
    const sprint = AGENDA.agenda.find((a) => a.id === 'sprint')!;
    expect(fxParts(sprint)[1]).toEqual({ s: 'düşman canı −%5', tone: 'good' });
    const cay = chipsOf({ curse: 'caysiz' })[0];
    expect(cay.parts[0]).toEqual({ s: 'can yenileme yok', tone: 'bad' });
    expect(cay.parts[1].tone).toBe('good');
  });

  it('düşman ağırlığı olan gündemde metnin ilk cümlesi', () => {
    const c = chipsOf({ agenda: 'sunucu' })[0];
    expect(c.parts[0].s).toBe('Mesaj ve mail yok, botlar iki kat');
  });

  it('SABAH/DÜN "Ad: etki." bölünür', () => {
    expect(splitEff('Uykusuz ama keskin: silahlar %15 sık, can -%10.')).toEqual({
      name: 'Uykusuz ama keskin',
      eff: 'silahlar %15 sık, can −%10',
    });
    const d = chipsOf({ mod: 'kpss' })[0];
    expect(d).toMatchObject({ tag: 'DÜN', name: 'Kamu Hayali', parts: [{ tone: 'good' }] });
  });

  it('uzun çip "…" ile biter, ad kalır', () => {
    const c = fitChip(
      { tag: 'GÜNDEM', name: 'Ad', parts: [{ s: 'x'.repeat(60), tone: 'bad' }], full: '' },
      20,
    );
    expect(chipText(c).length).toBeLessThanOrEqual(20);
    expect(c.parts[0].s.endsWith('…')).toBe(true);
  });

  it('F5L: önce lanetler (kötü), sonra iyiler; çipte tek etki, yönüyle aynı tonda', () => {
    const cs = chipsOf({ agenda: 'kopru', curse: 'caysiz', mod: 'kpss' });
    const tones = cs.map(chipTone);
    expect(tones).toEqual([...tones].sort((a, b) => (a === 'bad' ? 0 : 1) - (b === 'bad' ? 0 : 1)));
    const cay = cs.find((c) => c.tag === 'LANET')!;
    expect(chipTone(cay)).toBe('bad');
    // Çaysız Gün: zarar (can yenileme yok) + ödül (prim) iki parça; çipte yalnız zarar
    expect(chipLead(cay)).toEqual({ s: 'can yenileme yok', tone: 'bad' });
    const kp = cs.find((c) => c.tag === 'DÜN')!;
    expect(chipTone(kp)).toBe('good');
    expect(chipLead(kp)?.tone).toBe('good');
    expect(cs[0].tag).toBe('LANET');
  });
});
