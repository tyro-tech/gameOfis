import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MIN_READ_PX, PIX_GRID, clockPx, hudPixPx, pixPx, readPx } from './access';
import { ultiLabel } from './hud-v2';

/**
 * T34A okunurluk tabanı: oyuncunun okuması gereken metin en az MIN_READ_PX (12) mantıksal px (telefonda CSS px).
 * Kaynak taraması: sabit yazı boyları (`fontSize: '10px'`, `Access.fs(10)`, `setFontSize(10)`) tabanın altında olmaz.
 * Hariç (oyuncuya dönük değil): `ui/playtest-panel.ts` (gizli anahtarlı playtest kayıt paneli, T23).
 */
const SRC = fileURLToPath(new URL('..', import.meta.url));
const EXEMPT = new Set(['ui/playtest-panel.ts']);
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.ts$/.test(n) && !/\.test\.ts$/.test(n) ? [p] : [];
  });

describe('yazı boyu tabanı (T34A)', () => {
  it('kaynakta sabit yazı boyu 12 px altında değil (süs/geliştirici paneli hariç)', () => {
    const bad: string[] = [];
    const pats = [
      /fontSize:\s*'(\d+)px'/g,
      /fontSize:\s*(\d+)\b/g,
      /Access\.fs\((\d+)\)/g,
      /setFontSize\((\d+)\)/g,
      /setFontSize\('(\d+)px'\)/g,
    ];
    for (const f of files(SRC)) {
      const rel = relative(SRC, f).split('\\').join('/');
      if (EXEMPT.has(rel)) continue;
      const lines = readFileSync(f, 'utf8').split('\n');
      lines.forEach((ln, i) => {
        for (const re of pats)
          for (const m of ln.matchAll(re))
            if (Number(m[1]) < MIN_READ_PX) bad.push(`${rel}:${i + 1} ${m[0]}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it('gövde yazısı: Büyük yazı ×1,25, hiçbir zaman 12 altı', () => {
    expect(readPx(8, false)).toBe(12);
    expect(readPx(11, false)).toBe(12);
    expect(readPx(12, false)).toBe(12);
    expect(readPx(12, true)).toBe(15);
    expect(readPx(16, true)).toBe(20);
    for (let p = 1; p <= 40; p++)
      for (const b of [false, true]) expect(readPx(p, b)).toBeGreaterThanOrEqual(12);
  });
  it('pixel yazı: hep 8 katı (tam sayı ölçek), en az 16, Büyük yazıda bir basamak', () => {
    expect(pixPx(8, false)).toBe(16);
    expect(pixPx(16, false)).toBe(16);
    expect(pixPx(16, true)).toBe(24);
    expect(pixPx(32, true)).toBe(40);
    for (let p = 1; p <= 48; p++)
      for (const b of [false, true]) {
        expect(pixPx(p, b) % PIX_GRID).toBe(0);
        expect(pixPx(p, b)).toBeGreaterThanOrEqual(16);
      }
  });
  it('HUD pixel yazısı kutuya sığmazsa büyümez', () => {
    expect(hudPixPx(16, false, 40, 18)).toBe('16px');
    expect(hudPixPx(16, true, 22, 18)).toBe('24px');
    expect(hudPixPx(16, true, 16, 18)).toBe('16px');
  });
  it('saat: Büyük yazıda yalnız hücreye sığarsa bir basamak; normalde bugünkü boy', () => {
    expect(clockPx({ w: 88, h: 48 }, false)).toBe('24px');
    expect(clockPx({ w: 120, h: 60 }, false)).toBe('32px');
    expect(clockPx({ w: 120, h: 60 }, true)).toBe('40px');
    // dar hücre: "88:88" 40 px'te 110 px, sığmaz
    expect(clockPx({ w: 100, h: 60 }, true)).toBe('32px');
    // kısa hücre: gün · kat satırıyla birlikte yüksekliğe sığmalı
    expect(clockPx({ w: 120, h: 40 }, true)).toBe('24px');
  });
  it('ulti adı her çapta en az 12 px', () => {
    for (const d of [48, 56, 64, 80]) expect(ultiLabel(d).font).toBeGreaterThanOrEqual(12);
  });
});
