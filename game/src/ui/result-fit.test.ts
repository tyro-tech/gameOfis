import { describe, expect, it } from 'vitest';
import { RESULT_FOOT, resultFit } from './result-fit';

// En uzun tutanak (Cuma kazancı, hafta sonu, prim gerekçesi + 3 ilişki satırı, 3 yeni hedef → 2 satır + "+1 daha",
// Sicil bağlantısı, sonraki hedef): headless ölçümde içerik ≈ 546 px (PC 960×540'ta düğme alt kenarı 674'e itiliyordu).
const LONGEST = 546;

describe('resultFit (tutanak yerleşimi)', () => {
  it('kısa yatay PC 960×540, en uzun hedef listesi: düğmeler ekran içinde, içerik kayar', () => {
    const f = resultFit(540, 0, 0, LONGEST);
    expect(f.bottom).toBeLessThanOrEqual(540);
    expect(f.mainY - 26).toBeGreaterThanOrEqual(f.top + f.view); // birincil düğme içerik penceresinin altında
    expect(f.top).toBeGreaterThanOrEqual(0);
    expect(f.scroll).toBeGreaterThan(0);
    expect(f.view + f.scroll).toBe(LONGEST); // kaydırınca içeriğin sonu görünür
  });

  it('telefon 402×874 (çentik + ev çubuğu), en uzun liste: düğme alt güvenli alanın üstünde', () => {
    const f = resultFit(874, 59, 34, LONGEST);
    expect(f.top).toBeGreaterThanOrEqual(59);
    expect(f.bottom).toBeLessThanOrEqual(874 - 34);
    expect(f.scroll).toBe(0); // telefonda sığar
  });

  it('sığan içerik eskisi gibi ortalanır, kaydırma yok', () => {
    const f = resultFit(874, 0, 0, 300);
    expect(f.bh).toBe(300 + RESULT_FOOT);
    expect(f.top).toBe(Math.round((874 - f.bh) / 2));
    expect(f.scroll).toBe(0);
  });

  it('aşırı uzun içerik ve çok kısa ekranda bile birincil düğme üst güvenli alanın altında', () => {
    for (const H of [320, 400, 540, 600]) {
      const f = resultFit(H, 20, 20, 2000);
      expect(f.mainY - 26).toBeGreaterThanOrEqual(f.top);
      expect(f.view).toBeGreaterThan(0);
      expect(Number.isNaN(f.top)).toBe(false);
    }
  });
  it('F4E: uzun düğme bloğu (Hikâye finali şartları) içerik penceresinden düşülür', () => {
    const f = resultFit(540, 0, 0, 900, RESULT_FOOT + 96);
    expect(f.view).toBe(f.bh - RESULT_FOOT - 96);
    expect(f.scroll).toBe(900 - f.view);
    expect(resultFit(540, 0, 0, 900)).toEqual(resultFit(540, 0, 0, 900, RESULT_FOOT));
  });
});
