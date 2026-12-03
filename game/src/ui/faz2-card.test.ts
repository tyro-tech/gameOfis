import { describe, expect, it } from 'vitest';
import { WD } from '../data';
import { deptChips, deptHolders, lunchChips, modChips, tatliChip, tradeChips } from './faz2-card';

/** 0.7 → "0,7" (çip sayı biçimi) */
const tr = (v: number) => v.toLocaleString('tr-TR');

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
  it('R18 Tadil (Kartvizit, Legacy): yeni dalların çipleri veriden, kazanç önce, ≤ 18 harf', () => {
    const K = WD.kartvizit.mods!,
      L = WD.legacy.mods!;
    expect(modChips('kartvizit', 'a')).toEqual([
      { t: `Delme +${K.a.fx.pierceAdd}`, good: true },
      { t: 'Hedefe atar', good: true },
    ]);
    expect(modChips('kartvizit', 'b')).toEqual([
      { t: `Kart ×${K.b.fx.nMul}`, good: true },
      { t: `Hasar ×${tr(K.b.fx.dmgMul!)}`, good: false },
    ]);
    expect(modChips('legacy', 'a')).toEqual([
      { t: `İz ömrü ×${tr(L.a.fx.lifeMul!)}`, good: true },
      { t: `Hasar ×${tr(L.a.fx.dmgMul!)}`, good: false },
      { t: `Alan ×${tr(L.a.fx.rMul!)}`, good: false },
    ]);
    expect(modChips('legacy', 'b')).toEqual([
      { t: `Hasar ×${tr(L.b.fx.dmgMul!)}`, good: true },
      { t: `Alan ×${tr(L.b.fx.rMul!)}`, good: true },
      { t: `Patlama / ${tr(L.b.fx.burst!)} sn`, good: true },
      { t: 'İz yok', good: false },
    ]);
    // her dalın en az bir kazancı ve (A/B seçimi bedelsiz olmasın diye) kartta okunur kısa metin
    for (const id of ['kartvizit', 'legacy'])
      for (const br of ['a', 'b'] as const) {
        const c = modChips(id, br);
        expect(
          c.some((x) => x.good),
          `${id} ${br}`,
        ).toBe(true);
        for (const x of c) {
          expect(x.t.length, x.t).toBeLessThanOrEqual(18);
          expect(x.t[0]).toBe(x.t[0].toLocaleUpperCase('tr'));
        }
      }
    // ondalık virgülle (1,2 sn), nokta değil
    expect(
      modChips('legacy', 'b')
        .map((c) => c.t)
        .join(' '),
    ).not.toMatch(/\d\.\d/);
  });
  it('R18 Tadil dilim 2 (Kaşe, Çay, Yaka Kartı): çipler veriden, kazanç önce, ≤ 18 harf, ondalık virgül', () => {
    const K = WD.kase.mods!,
      C = WD.cay.mods!,
      Y = WD.kart.mods!;
    expect(modChips('kase', 'a')).toEqual([
      { t: `Hasar ×${tr(K.a.fx.dmgMul!)}`, good: true },
      { t: `Alan ×${tr(K.a.fx.rMul!)}`, good: true },
      { t: `+${tr(K.a.fx.stunAdd!)} sn sersemlik`, good: true },
      { t: 'Tek damga', good: false },
      ...(K.a.fx.cdMul !== 1
        ? [{ t: `Bekleme +%${Math.round((K.a.fx.cdMul! - 1) * 100)}`, good: false }]
        : []),
    ]);
    expect(modChips('kase', 'b')).toEqual([
      { t: 'Damgalı +%30 hasar', good: true },
      { t: `Damga ${K.b.fx.markT} sn sürer`, good: true },
    ]);
    expect(modChips('cay', 'a')).toEqual([
      { t: `Dalga / ${tr(C.a.fx.pulse!)} sn`, good: true },
      { t: `Dalga hasarı ×${tr(C.a.fx.pulseMul!)}`, good: true },
      { t: `Hasar ×${tr(C.a.fx.dmgMul!)}`, good: false },
    ]);
    expect(modChips('cay', 'b')).toEqual([
      { t: `Hasar ×${tr(C.b.fx.dmgMul!)}`, good: true },
      { t: `%${Math.round(C.b.fx.slow! * 100)} yavaşlatır`, good: true },
      ...(C.b.fx.rMul !== 1 ? [{ t: `Alan ×${tr(C.b.fx.rMul!)}`, good: C.b.fx.rMul! > 1 }] : []),
    ]);
    expect(modChips('kart', 'a')).toEqual(
      [
        { t: `Alan ×${tr(Y.a.fx.rMul!)}`, good: Y.a.fx.rMul! > 1 },
        { t: '360° savuruş', good: true },
        { t: `Hasar ×${tr(Y.a.fx.dmgMul!)}`, good: false },
        { t: 'Bekleme +%10', good: false },
      ].sort((x, y) => +y.good - +x.good),
    );
    expect(modChips('kart', 'b')).toEqual([
      { t: `Menzil ×${tr(Y.b.fx.rMul!)}`, good: true },
      { t: `İlki ${Y.b.fx.stunFirst} sn sersem`, good: true },
      { t: 'Bekleme +%15', good: false },
    ]);
    // Ataş'ın "Tek mermi" çipi değişmedi
    expect(modChips('atas', 'a').map((c) => c.t)).toContain('Tek mermi');
    for (const id of ['kase', 'cay', 'kart'])
      for (const br of ['a', 'b'] as const) {
        const c = modChips(id, br);
        expect(
          c.some((x) => x.good),
          `${id} ${br}`,
        ).toBe(true);
        for (const x of c) {
          expect(x.t.length, x.t).toBeLessThanOrEqual(18);
          expect(x.t[0]).toBe(x.t[0].toLocaleUpperCase('tr'));
          expect(x.t).not.toMatch(/\d\.\d/);
        }
      }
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

describe('Faz D "ŞU AN → SONRA" satırları (card-model deltaRows) çiplerle aynı kaynak', () => {
  it('Tadil, takaslı ve departman satırları çip metni ve rengiyle bire bir', async () => {
    const { deltaRows } = await import('../systems/card-model');
    const { modChips, tradeChips, deptChips } = await import('./faz2-card');
    const same = (rows: { b: string; good: boolean }[], chips: { t: string; good: boolean }[]) =>
      expect(rows.map((r) => [r.b, r.good])).toEqual(chips.map((c) => [c.t, c.good]));
    same(deltaRows({ kind: 'mod', id: 'latte', br: 'a' }), modChips('latte', 'a'));
    same(deltaRows({ kind: 'mod', id: 'excel', br: 'b' }), modChips('excel', 'b'));
    same(deltaRows({ kind: 'p', id: 'mesai', lv: 0 }), tradeChips('mesai', 0));
    same(deltaRows({ kind: 'dept', id: 'kirtasiye' }), deptChips('kirtasiye'));
  });
});
