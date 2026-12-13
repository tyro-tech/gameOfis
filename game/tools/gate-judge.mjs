// Denge kapısı yargısı (balance-gate.mjs; balance-spec.md §7, §11): ölçü değeri + hedef aralık → OK / UYARI / KIRMIZI.
// Saf, bağımlılıksız; birim testi gate-judge.test.mjs.

/**
 * Nöbetçinin hariç tuttuğu ölçüler (uzun kapıda yargılanmaya devam eder):
 * - floorPm: 8 koşuda tohum çifti başına %9–25 oynadı (bant ≤ %20, × 2 eşik %26).
 * - bossNoonMed (T30h, Cenk 2026-12-13 onayı): 12:00 Hayro süresi persona başına iki tepeli (Pınar/Serkan 9–10 sn,
 *   Mahmut/İbo 20–140 sn); 8 değerin medyanı yazı-tura. N 16 kapıda 10,5–12 sn.
 */
export const SENTINEL_SKIP = ['floorPm', 'bossNoonMed'];

/**
 * Nöbetçi (G2; satırlar ve eşik Bedo'nun §11 önerisi): kısa mesai Pzt h1 orta + güçlü, N=2 × 4 persona, KIRMIZI yalnız
 * tolerans × 2 dışında. Ölçüler `targets.hard` eksi `SENTINEL_SKIP` (gerekçe ve ölçüm balance-spec.md §7).
 * @param {{ hard: string[] }} tg balance.json `targets`
 */
export const sentinelOf = (tg) => ({
  rows: [
    ['orta', 'pzt1'],
    ['guclu', 'pzt1'],
  ],
  n: 2,
  s0: 1,
  tolMul: 2,
  metrics: tg.hard.filter((id) => !SENTINEL_SKIP.includes(id)),
});

/**
 * @param {number | null | undefined} v ölçü değeri
 * @param {[number | null, number | null]} rg hedef [alt, üst], null = sınırsız
 * @param {{ tol: number, red: boolean }} o tol: aralık dışı ama bu oran içinde → UYARI; red: bu ölçü KIRMIZI verebilir mi
 * @returns {'OK' | 'UYARI' | 'KIRMIZI' | 'VERİ YOK'}
 */
export function judge(v, [lo, hi], { tol, red }) {
  if (v == null || Number.isNaN(v)) return 'VERİ YOK';
  if ((lo == null || v >= lo) && (hi == null || v <= hi)) return 'OK';
  const near =
    (lo != null && v < lo && (lo - v) / Math.max(Math.abs(lo), 1e-9) <= tol) ||
    (hi != null && v > hi && (v - hi) / Math.max(Math.abs(hi), 1e-9) <= tol);
  return !near && red ? 'KIRMIZI' : 'UYARI';
}
