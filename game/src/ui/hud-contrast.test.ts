import { describe, expect, it, vi } from 'vitest';
import { TONE } from './agenda-art';
import { NOTICE_BG, NOTICE_BG_RED, NOTICE_BG_SYS, NOTICE_INK, NOTICE_SYS } from './notice-strip';
import { COL } from './theme';

// renk sabitleri Phaser'sız okunur (modüllerin Phaser kullanımı yalnız çizimde)
vi.mock('phaser', () => ({ default: {} }));

/**
 * F5L okunurluk (Cenk 2026-12-09 PC ekranı): çip ve bildirim yazıları yarı saydam koyu zeminde ≥ 4,5:1 (WCAG AA).
 * En kötü durum: zeminin arkasında beyaz (ofis masası, kâğıt) var.
 */
const rgb = (c: number | string) => {
  const n = typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** zemin rengi `alpha` ile arkadaki `under` üstünde */
const over = (bg: number, alpha: number, under: number) =>
  rgb(bg).map((v, i) => Math.round(v * alpha + rgb(under)[i] * (1 - alpha)));

describe('HUD okunurluk (F5L)', () => {
  // çip zemini 0x0e0c16 · 0,88, arkada beyaz (en kötü); bildirim kâğıdı opak (arayüz v3)
  const chipBg = over(0x0e0c16, 0.88, 0xffffff);
  it('çip yazıları ≥ 4,5:1', () => {
    for (const c of [COL.ink, COL.muted, TONE.bad.hex, TONE.good.hex, TONE.none.hex])
      expect(ratio(rgb(c), chipBg), c).toBeGreaterThanOrEqual(4.5);
  });
  it('bildirim yazıları ≥ 4,5:1 (krem, tehlike, sistem)', () => {
    for (const bg of [NOTICE_BG, NOTICE_BG_RED])
      for (const c of Object.values(NOTICE_INK))
        expect(ratio(rgb(c), rgb(bg)), c).toBeGreaterThanOrEqual(4.5);
    for (const c of Object.values(NOTICE_SYS))
      expect(ratio(rgb(c), rgb(NOTICE_BG_SYS)), c).toBeGreaterThanOrEqual(4.5);
  });
});
