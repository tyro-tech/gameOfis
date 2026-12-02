import { describe, expect, it } from 'vitest';
import { deptChips, deptHolders, lunchChips, modChips, tatliChip, tradeChips } from './faz2-card';

describe('Faz 2 kart çipleri (UX R8–R12)', () => {
  it('takaslı: artı yeşil önce, eksi kırmızı; toplam SV lv+1', () => {
    expect(tradeChips('mesai', 0)).toEqual([
      { t: '+%15 Hasar', good: true },
      { t: '−%8 Can', good: false },
    ]);
    expect(tradeChips('mesai', 1)).toEqual([
      { t: '+%30 Hasar', good: true },
      { t: '−%16 Can', good: false },
    ]);
    // Multitasking: bekleme eksi ama kazanç (yeşil)
    const m = tradeChips('multitask', 0);
    expect(m[0]).toEqual({ t: '−%9 Bekleme', good: true });
    expect(m[1].good).toBe(false);
    expect(tradeChips('terfi', 0)).toEqual([]);
  });
  it('her takaslı çip ≤ 104 px sığacak kadar kısa (≤ 17 harf)', () => {
    for (const id of ['mesai', 'acikkapi', 'multitask', 'odak', 'kosu'])
      for (const c of tradeChips(id, 2)) expect(c.t.length).toBeLessThanOrEqual(17);
  });
  it('Tadil: kazanç ve bedel, bedel asla düşmez', () => {
    expect(modChips('atas', 'a')).toEqual([
      { t: 'Hasar ×2,6', good: true },
      { t: 'Delme +2', good: true },
      { t: 'Tek mermi', good: false },
    ]);
    const xb = modChips('excel', 'b');
    expect(xb.filter((c) => !c.good).map((c) => c.t)).toEqual(['Zincir yok', 'Bekleme +%15']);
    expect(modChips('latte', 'a').every((c) => c.good)).toBe(true);
    // ekip onaylı kalıplar (approvals/2026-12-02-faz2-hints.md §3): büyük harf, tek terim "sersemletme", "Sana çeker"
    const all = ['atas', 'latte', 'faks', 'excel'].flatMap((id) =>
      (['a', 'b'] as const).flatMap((br) => modChips(id, br).map((c) => c.t)),
    );
    expect(all).toContain('Sana çeker');
    expect(all).toContain('1,2 sn sersemletme');
    expect(all.some((t) => /kilit|Merkeze|sersemlet$/.test(t))).toBe(false);
    for (const t of all) expect(t[0], t).toBe(t[0].toLocaleUpperCase('tr'));
    for (const id of ['atas', 'latte', 'faks', 'excel'])
      for (const br of ['a', 'b'] as const) expect(modChips(id, br).length).toBeGreaterThan(0);
  });
  it('departman: tek yeşil çip ≤ 28 harf; eldeki silahlar en çok 2 + "+n"', () => {
    expect(deptChips('kirtasiye')).toEqual([{ t: 'Hasar +%20 · %10 sersemletme', good: true }]);
    expect(deptChips('idari')[0].t).toBe('Hasar +%15 · Boss +%25');
    for (const t of ['kirtasiye', 'dijital', 'ikram', 'ag', 'idari'] as const)
      expect(deptChips(t)[0].t.length).toBeLessThanOrEqual(28);
    expect(deptHolders('kirtasiye', { atas: 1, postit: 1, latte: 1 })).toBe(
      'Ataş Tabancası · Post-it Yörüngesi',
    );
  });
  it('Öğle ve Tatlı sayacı', () => {
    expect(lunchChips('tabldot')[0].t).toBe('Can tam · maks +%10');
    expect(lunchChips('tatli')[0].t).toBe('60 sn XP ×1,4');
    expect(tatliChip(100, 58)).toBe('×1,4 · 42');
    expect(tatliChip(100, 100)).toBeNull();
  });
});
