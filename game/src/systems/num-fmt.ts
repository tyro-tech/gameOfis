/**
 * Türkçe sayı biçimi (FB5, Cenk 2026-12-03 gün sonu "Öfkeli boss ×1,5 (×1.7999999999999998)"): virgül, en çok 2
 * ondalık, gereksiz sıfır yok. Saf; prim/çarpan yazılarının tek biçimleyicisi.
 */

/** 1.7999999999999998 → "1,8", 2 → "2", 0.125 → "0,13". Sonlu değilse "?" (NaN ekrana çıkmasın). */
export function trNum(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '?';
  const m = 10 ** digits,
    r = Math.round(v * m) / m;
  return String(Object.is(r, -0) ? 0 : r).replace('.', ',');
}

/** Çarpan yazısı: 1.5 → "×1,5". */
export const mulText = (v: number) => `×${trNum(v)}`;
