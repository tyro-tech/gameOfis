/**
 * T30b/T30g seçim bütçesi (docs/design/2026-12-12-parametric-progression.md §1): terfi eşiği hedef kart anlarından
 * geriye hesaplanır. Saf: sahne, RNG ya da kayıt bilmez; veri `balance.json` `xp.budget`, çağıran `data/index.ts`
 * `xpNeed`. Birim testi `xp-budget.test.ts`.
 *
 * - Kart anları τ_k (gerçek sn): ilk E kart `early` aralıklarıyla (yoksa `[t1]`), kalan N − E kartın aralıkları
 *   g₂'den `gLate`'e doğrusal, τ_N = T (g₂ = 2(T − ΣE)/(N − E) − gLate). N'den sonraki her kart `gLate` aralıkla.
 * - Gelir I(τ) = a + b·τ (puan/gerçek sn, maaş hariç; bot ölçer, belge §5).
 * - Eşik need(l) = round(∫[τ_{l−1}, τ_l] I dτ / max(0,35, 1 − s·g_l) × walls[l]); s = maaş (bar/sn), ilk kartta 0.
 */
import type { Budget } from './balance';

/** Paydanın tabanı: maaş aralığın çoğunu dolduruyorsa eşik en çok ~3 katına çıkar (belge §1). */
export const SALARY_FLOOR = 0.35;

/** Aralık dizisi: `gap(k)` k. kartın aralığı (k ≥ 1, gerçek sn). Bozuk veride sonlu ve pozitif kalır. */
export function budgetGaps(B: Budget): (k: number) => number {
  const early = B.early?.length ? B.early : [B.t1],
    N = Math.max(1, Math.floor(B.N)),
    E = Math.min(early.length, Math.max(0, N - 1)),
    sE = early.slice(0, E).reduce((a, b) => a + b, 0),
    M = Math.max(1, N - E),
    g2 = (2 * (B.T - sE)) / M - B.gLate,
    late = (k: number) => g2 + ((B.gLate - g2) * (k - E - 1)) / Math.max(1, M - 1);
  return (k) => {
    const g = k <= E ? early[k - 1] : k > N ? B.gLate : late(k);
    return Number.isFinite(g) && g > 0 ? g : 1;
  };
}

/** k. kartın anı τ_k (gerçek sn; τ_0 = 0). */
export function budgetTau(k: number, B: Budget): number {
  const gap = budgetGaps(B);
  let t = 0;
  for (let i = 1; i <= k; i++) t += gap(i);
  return t;
}

/**
 * l. terfinin eşiği (puan). `salary`: maaşın gerçek sn başına doldurduğu bar oranı (`xp.salary.frac / xp.salary.T`).
 * En az 1.
 */
export function budgetNeed(l: number, B: Budget, salary: number): number {
  const lv = Math.max(1, Math.floor(Number.isFinite(l) ? l : 1)),
    t0 = budgetTau(lv - 1, B),
    t = budgetTau(lv, B),
    g = t - t0,
    inc = B.inc.a * g + (B.inc.b * (t * t - t0 * t0)) / 2,
    sal = lv <= 1 ? 0 : salary * g;
  const v = Math.round((inc / Math.max(SALARY_FLOOR, 1 - sal)) * (B.walls?.[String(lv)] ?? 1));
  return Number.isFinite(v) ? Math.max(1, v) : 1;
}

/** T38: Fazla Mesai bütçesi `xp.budget.ot` (yalnız değişen alanlar; ana bütçenin üstüne yazılır). */
export type ModeBudget = Budget & { ot?: Partial<Budget> & { noSalary?: number } };

/** T38: Fazla Mesai'de maaşın kesik olduğu ilk gerçek sn (`xp.budget.ot.noSalary`; yoksa 0). */
export const otNoSalary = (xp: { budget: ModeBudget }): number => {
  const v = xp.budget?.ot?.noSalary ?? 0;
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/**
 * T38 Fazla Mesai eşiği (belge §6.1): `xp.budget.ot` alanları ana bütçeyi ezer (ör. `early`, `walls`: başlangıç
 * paketinden sonra ilk terfi ilk 60 sn'den sonra). Bütçe kapalıysa ya da `ot` yoksa `null` (çağıran `xpNeed`'e döner).
 * N ve T aynı kaldıkça N'den sonraki eşikler gün bütçesiyle aynıdır (mesai sonundan giriş etkilenmez).
 */
export function otNeed(
  l: number,
  xp: { budget: ModeBudget; salary: { frac: number; T: number } },
): number | null {
  const B = xp.budget;
  if (!B?.on || !B.ot) return null;
  return budgetNeed(l, { ...B, ...B.ot }, xp.salary.frac / xp.salary.T);
}
