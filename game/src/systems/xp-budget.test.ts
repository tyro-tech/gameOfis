import { describe, expect, it } from 'vitest';
import { xpNeed } from '../data';
import { BAL, type Budget } from './balance';
import { budgetGaps, budgetNeed, budgetTau } from './xp-budget';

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
