import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DIGIT_GLYPHS, buildDigitFont, contours } from './digit-font';

/** iki glifin farklı piksel sayısı */
const diff = (a: readonly string[], b: readonly string[]) =>
  a.reduce((n, row, r) => n + [...row].filter((ch, c) => ch !== b[r][c]).length, 0);
const DIG = '0123456789'.split('');

describe('OF Rakam rakamları (UX 2026-12-02 P1: 8/9/3 karışıyordu)', () => {
  it('her rakam 4×5, ":" 1×5', () => {
    for (const d of DIG) {
      expect(DIGIT_GLYPHS[d]).toHaveLength(5);
      for (const row of DIGIT_GLYPHS[d]) expect(row).toMatch(/^[.#]{4}$/);
    }
    expect(DIGIT_GLYPHS[':'].join('')).toBe('.#.#.');
  });
  it('her rakam çifti en az 2 pikselle ayrılır; 3/8/9 ve 0/8 belirgin', () => {
    for (const a of DIG)
      for (const b of DIG)
        if (a < b) expect(diff(DIGIT_GLYPHS[a], DIGIT_GLYPHS[b]), `${a}–${b}`).toBeGreaterThanOrEqual(2);
    expect(diff(DIGIT_GLYPHS['3'], DIGIT_GLYPHS['9'])).toBeGreaterThanOrEqual(4);
    expect(diff(DIGIT_GLYPHS['3'], DIGIT_GLYPHS['8'])).toBeGreaterThanOrEqual(4);
    // 3'ün sol kenarı ortada açık (8 ve 9'da kapalı üst göz)
    expect(DIGIT_GLYPHS['3'][1][0]).toBe('.');
    expect(DIGIT_GLYPHS['9'][1][0]).toBe('#');
    expect(DIGIT_GLYPHS['8'][3][0]).toBe('#');
    expect(DIGIT_GLYPHS['9'][3][0]).toBe('.');
  });
  it('dış hat: 0 delikli (iç kontur), 1 tek kontur; köşe dışı nokta yok', () => {
    expect(contours(DIGIT_GLYPHS['0'])).toHaveLength(2);
    expect(contours(DIGIT_GLYPHS['1'])).toHaveLength(1);
    for (const c of contours(DIGIT_GLYPHS['8'])) expect(c.length % 2).toBe(0);
  });
  it('TrueType: 10 tablo, cmap 0x30–0x3A, depodaki dosya kurucunun çıktısıyla aynı (npm run game:digits)', () => {
    const b = buildDigitFont(),
      v = new DataView(b.buffer);
    expect(v.getUint32(0)).toBe(0x00010000);
    expect(v.getUint16(4)).toBe(10);
    const tags = Array.from({ length: 10 }, (_, i) =>
      String.fromCharCode(...b.slice(12 + i * 16, 16 + i * 16)),
    );
    expect(tags).toEqual(['OS/2', 'cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post']);
    const cmapOff = v.getUint32(12 + 16 * 1 + 8),
      sub = cmapOff + v.getUint32(cmapOff + 8);
    expect(v.getUint16(sub)).toBe(4);
    expect(v.getUint16(sub + 14)).toBe(0x3a); // endCode[0]
    expect(v.getUint16(sub + 20)).toBe(0x30); // startCode[0]
    const file = readFileSync(new URL('../assets/fonts/of-digits.ttf', import.meta.url));
    expect(Buffer.from(b).equals(file)).toBe(true);
  });
});
