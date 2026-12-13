import { describe, expect, it } from 'vitest';
import { xpNeed } from '../data';
import { BAL, type Budget } from './balance';
import { budgetGaps, budgetNeed, budgetTau, otNeed, otNoSalary, type ModeBudget } from './xp-budget';

const B = BAL.xp.budget,
  S = BAL.xp.salary.frac / BAL.xp.salary.T;

describe('T30g seçim bütçesi (parametric-progression §1)', () => {
  it('varsayılan veri: ilk 3 kart 16 / 34 / 56 sn, N. kart T anında, sonra gLate aralık', () => {
    expect([1, 2, 3].map((k) => budgetTau(k, B))).toEqual([16, 34, 56]);
    expect(budgetTau(B.N, B)).toBeCloseTo(B.T, 9);
    const gap = budgetGaps(B);
    expect(gap(B.N)).toBeCloseTo(B.gLate, 9);
    expect(gap(B.N + 1)).toBe(B.gLate);
    expect(gap(B.N + 20)).toBe(B.gLate);
  });
  it('ilk kartlardan sonra aralık açılır; g₂ → gLate doğrusal (varsayılan veride 48 → 40)', () => {
    const gap = budgetGaps(B),
      E = B.early!.length;
    expect(gap(E + 1)).toBeGreaterThan(gap(E));
    const g2 = gap(E + 1),
      step = (B.gLate - g2) / (B.N - E - 1);
    for (let k = E + 1; k <= B.N; k++) expect(gap(k)).toBeCloseTo(g2 + step * (k - E - 1), 9);
    expect(g2).toBeCloseTo(48, 9);
  });
  it('eşik artan, tam sayı, ≥ 1; xpNeed bütçeden okur', () => {
    let prev = 0;
    for (let l = 1; l <= 60; l++) {
      const n = budgetNeed(l, B, S);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThan(prev);
      expect(xpNeed(l)).toBe(n);
      prev = n;
    }
  });
  it('belge değerleri: ilk eşikler 36 / 75 / 130', () => {
    expect([1, 2, 3].map((l) => budgetNeed(l, B, S))).toEqual([36, 75, 130]);
  });
  it('ilk kartta maaş yok; maaş eşiği büyütür, payda tabanı 0,35', () => {
    expect(budgetNeed(1, B, 0)).toBe(budgetNeed(1, B, S));
    expect(budgetNeed(2, B, S)).toBeGreaterThan(budgetNeed(2, B, 0));
    // maaş tüm aralığı dolduruyor: eşik ∫I / 0,35
    const g = budgetTau(2, B) - budgetTau(1, B);
    expect(Math.abs(budgetNeed(2, B, 10) - budgetNeed(2, B, 0) / 0.35)).toBeLessThanOrEqual(2);
    expect(g).toBe(18);
  });
  it('duvar çarpanı yalnız o seviyede', () => {
    const W: Budget = { ...B, walls: { '3': 2 } };
    expect(Math.abs(budgetNeed(3, W, S) - 2 * budgetNeed(3, B, S))).toBeLessThanOrEqual(1);
    expect(budgetNeed(2, W, S)).toBe(budgetNeed(2, B, S));
    expect(budgetNeed(4, W, S)).toBe(budgetNeed(4, B, S));
  });
  it('early yoksa ilk aralık t1; bozuk girdide sonlu', () => {
    const { early: _e, ...rest } = B;
    const T1: Budget = { ...rest, t1: 35 };
    expect(budgetTau(1, T1)).toBe(35);
    expect(budgetTau(T1.N, T1)).toBeCloseTo(T1.T, 9);
    for (const l of [Number.NaN, -3, 0, 1e6]) expect(Number.isFinite(budgetNeed(l, B, S))).toBe(true);
    const bad: Budget = { ...B, early: [], t1: Number.NaN };
    for (let l = 1; l <= 12; l++) expect(budgetNeed(l, bad, S)).toBeGreaterThanOrEqual(1);
  });
});

describe('T38 Fazla Mesai bütçesi (xp.budget.ot, parametric-progression §6.1)', () => {
  const MB = BAL.xp.budget as ModeBudget,
    OT: Budget = { ...MB, ...MB.ot };
  it('veride ot var; başlangıç paketinden sonra ilk terfi ilk 60 sn dışında, 1. seviyede duvar', () => {
    expect(MB.ot?.early?.length).toBeGreaterThan(0);
    expect(budgetTau(1, OT)).toBeGreaterThanOrEqual(60);
    expect(otNeed(1, BAL.xp)).toBe(budgetNeed(1, OT, S));
    expect(otNeed(1, BAL.xp)!).toBeGreaterThan(1.5 * budgetNeed(1, { ...OT, walls: {} }, S));
    expect(otNeed(2, BAL.xp)).toBe(budgetNeed(2, { ...OT, walls: {} }, S));
  });
  it('gün bütçesi değişmez (pick60 3): xpNeed ot alanını okumaz', () => {
    expect([1, 2, 3].map((l) => xpNeed(l))).toEqual([36, 75, 130]);
  });
  it('N. kart yine T anında; N sonrası eşikler gün bütçesiyle aynı (mesai sonundan giriş etkilenmez)', () => {
    expect(budgetTau(OT.N, OT)).toBeCloseTo(OT.T, 9);
    for (let l = OT.N + 1; l <= OT.N + 10; l++) expect(otNeed(l, BAL.xp)).toBe(xpNeed(l));
  });
  it('ot yoksa ya da bütçe kapalıysa null (çağıran eski xpNeed)', () => {
    const { ot: _o, ...noOt } = MB;
    expect(otNeed(1, { ...BAL.xp, budget: noOt })).toBeNull();
    expect(otNeed(1, { ...BAL.xp, budget: { ...MB, on: 0 } })).toBeNull();
  });
  it("maaş Fazla Mesai'nin ilk dakikasında kesik; bozuk veride 0", () => {
    expect(otNoSalary(BAL.xp)).toBe(60);
    expect(otNoSalary({ budget: { ...MB, ot: { noSalary: Number.NaN } } })).toBe(0);
    expect(otNoSalary({ budget: { ...MB, ot: undefined } })).toBe(0);
  });
});
