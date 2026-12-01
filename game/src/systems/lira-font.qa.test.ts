import { describe, expect, it } from 'vitest';
import mainSrc from '../main.ts?raw';
import bootSrc from '../scenes/BootScene.ts?raw';
import themeSrc from '../ui/theme.ts?raw';
import tinyRanges from '../../../node_modules/@fontsource/tiny5/unicode.json';

/**
 * QA regresyon (T6, his paketi): ₺ (U+20BA) "OF Rakam" ailesinin unicode-range'inde olmalı. Pixelify Sans'ta ₺ yok;
 * sistem fontuna düşüp "+₺520" yamuk çiziliyordu. main.ts'te FontFace tanımları string olarak okunur (Phaser/DOM
 * gerekmez): ₺ aralığı Tiny5 latin-ext dosyasına bağlı, rakam aralığına karışmamış, FONT_PIX'in ilk ailesi ve
 * BootScene bekleme listesinde.
 */
const LIRA = 0x20ba;

/** "U+0030-003A, U+20BA" → [lo, hi][] */
function ranges(s: string): [number, number][] {
  return s
    .split(',')
    .map((x) => x.trim().replace(/^U\+/i, ''))
    .filter(Boolean)
    .map((x) => {
      const [a, b] = x.split('-');
      return [parseInt(a, 16), parseInt(b ?? a, 16)] as [number, number];
    });
}
const has = (rs: [number, number][], cp: number) => rs.some(([a, b]) => cp >= a && cp <= b);
/** `const NAME = 'U+…'` (virgüllü const zincirinde de) */
const constOf = (name: string) => new RegExp(`\\b${name}\\s*=\\s*'([^']+)'`).exec(mainSrc)?.[1];

describe('₺ ve OF Rakam', () => {
  const faces = [
    ...mainSrc.matchAll(/new FontFace\(\s*'OF Rakam',\s*`url\(\$\{(\w+)\}\)`,\s*\{([^}]*)\}\s*\)/g),
  ].map((m) => ({ url: m[1], opts: m[2] }));
  const rangeOf = (opts: string) => {
    const m = /unicodeRange:\s*(?:'([^']+)'|(\w+))/.exec(opts);
    return m?.[1] ?? (m?.[2] ? constOf(m[2]) : undefined);
  };

  it('main.ts: OF Rakam için FontFace tanımları var', () => {
    expect(faces.length).toBeGreaterThanOrEqual(4);
  });
  it('₺ aralığı tanımlı, U+20BA içerir ve Tiny5 latin-ext dosyasından yüklenir (normal + kalın)', () => {
    const tl = faces.filter((f) => has(ranges(rangeOf(f.opts) ?? ''), LIRA));
    expect(tl.length, '₺ içeren FontFace').toBeGreaterThanOrEqual(2);
    for (const f of tl) expect(f.url).toBe('rakamExtUrl');
    expect(tl.some((f) => /weight:\s*'400'/.test(f.opts))).toBe(true);
    expect(tl.some((f) => /weight:\s*'700'/.test(f.opts))).toBe(true);
  });
  it('rakamExtUrl gerçekten latin-ext dosyası; latin-ext aralığı ₺ içerir, latin içermez (yanlış dosya yakalanır)', () => {
    expect(mainSrc).toMatch(/import rakamExtUrl from '[^']*tiny5-latin-ext-400-normal\.woff2\?url'/);
    expect(has(ranges(tinyRanges['latin-ext']), LIRA)).toBe(true);
    expect(has(ranges(tinyRanges['latin']), LIRA)).toBe(false);
  });
  it('rakam aralığı (0–9, ":") ₺\'yi içermez ve yalnız latin dosyasına bağlı; aralıklar çakışmaz', () => {
    const digits = faces.filter((f) => rangeOf(f.opts) === constOf('RAKAM'));
    expect(digits.length).toBeGreaterThanOrEqual(2);
    for (const f of digits) expect(f.url).toBe('rakamUrl');
    const dr = ranges(constOf('RAKAM') ?? '');
    expect(has(dr, LIRA)).toBe(false);
    for (const cp of '0123456789:'.split('').map((c) => c.codePointAt(0)!)) expect(has(dr, cp)).toBe(true);
  });
  it('FONT_PIX ailesi "OF Rakam" ile başlar, ardından Pixelify Sans (harfler)', () => {
    expect(themeSrc).toMatch(/FONT_PIX\s*=\s*'"OF Rakam", "Pixelify Sans"/);
  });
  it('BootScene açılışta "OF Rakam"ı ₺ ile önyükler (400 ve 700)', () => {
    const loads = [...bootSrc.matchAll(/fonts\.load\('(\d+) 16px "OF Rakam"',\s*'([^']*)'/g)];
    expect(loads.map((m) => m[1]).sort()).toEqual(['400', '700']);
    for (const m of loads) expect(m[2]).toContain('₺');
  });
});
