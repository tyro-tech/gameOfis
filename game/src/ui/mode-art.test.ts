// F5H mod kartı sahneleri (saf): sınır içinde, deterministik, boş/bozuk boyda güvenli.
import { describe, expect, it } from 'vitest';
import { hash01, modeArt, type ArtMode } from './mode-art';

const MODES: ArtMode[] = ['story', 'survivor', 'overtime'];
const COLOR = /^(#[0-9a-f]{6}|rgba\(\d+,\d+,\d+,(0|1|0?\.\d+)\))$/;

describe('mode-art', () => {
  for (const m of MODES)
    for (const [C, R, side] of [
      [185, 79, 'left'],
      [150, 108, 'bottom'],
      [144, 62, 'left'],
      [12, 6, 'left'],
      [3, 2, 'bottom'],
    ] as const)
      it(`${m} ${C}×${R} ${side}: piksel sınır içinde, tam sayı, geçerli renk`, () => {
        const px = modeArt(m, C, R, side);
        expect(px.length).toBeGreaterThan(C >= 12 ? 20 : 0);
        for (const p of px) {
          expect(
            Number.isInteger(p.x) && Number.isInteger(p.y) && Number.isInteger(p.w) && Number.isInteger(p.h),
          ).toBe(true);
          expect(p.w).toBeGreaterThan(0);
          expect(p.h).toBeGreaterThan(0);
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.x + p.w).toBeLessThanOrEqual(C);
          expect(p.y + p.h).toBeLessThanOrEqual(R);
          expect(p.c).toMatch(COLOR);
        }
      });
  it('deterministik (aynı boy → aynı kare); modlar birbirinden farklı', () => {
    for (const m of MODES) expect(modeArt(m, 185, 79, 'left')).toEqual(modeArt(m, 185, 79, 'left'));
    expect(modeArt('story', 100, 60, 'left')).not.toEqual(modeArt('overtime', 100, 60, 'left'));
  });
  it('vurgu renkleri: Hikâye sıcak, Survivor sarı, Fazla Mesai kırmızı', () => {
    const has = (m: ArtMode, c: string) => modeArt(m, 185, 79, 'left').some((p) => p.c === c);
    expect(has('story', '#fff1c4')).toBe(true); // güneş
    expect(has('survivor', '#ffd84d')).toBe(true);
    expect(has('overtime', '#e0364f')).toBe(true);
  });
  it('F5N Hikâye = plaza lobisi: "24" kat göstergesi var, çay ocağı (çay kırmızısı, çaydanlık buharı) yok', () => {
    for (const [C, R, side] of [
      [185, 79, 'left'],
      [150, 108, 'bottom'],
    ] as const) {
      const px = modeArt('story', C, R, side);
      expect(px.some((p) => p.c === '#ffb04a')).toBe(true);
      expect(px.some((p) => ['#c13a1c', '#a02c16', '#f3e3cc', '#d6a84a'].includes(p.c))).toBe(false);
    }
  });
  it('boş/bozuk boy: boş liste, hata yok', () => {
    for (const m of MODES) {
      expect(modeArt(m, 0, 40, 'left')).toEqual([]);
      expect(modeArt(m, NaN, 40, 'left')).toEqual([]);
      expect(modeArt(m, -5, -5, 'bottom')).toEqual([]);
    }
  });
  it('hash01 [0, 1)', () => {
    for (let i = -50; i < 500; i++) {
      const h = hash01(i);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(1);
    }
  });
});
