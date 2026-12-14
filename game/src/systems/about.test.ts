import { describe, expect, it } from 'vitest';
import { ABOUT_CREDITS, aboutSections, aboutVersion } from './about';

describe('about', () => {
  it('sürüm: kısa sha + gün; dev derlemede "geliştirme"', () => {
    expect(aboutVersion({ id: 'x', sha: 'abcdef123456', time: '2026-12-14T03:00:00Z' })).toBe(
      'abcdef1 · 2026-12-14',
    );
    expect(aboutVersion({ id: 'x', sha: 'dev', time: '' })).toBe('geliştirme');
    expect(aboutVersion(null)).toBe('geliştirme');
  });
  it('dört bölüm: ad, krediler, gizlilik, destek', () => {
    const s = aboutSections(null);
    expect(s.map((x) => x.head)).toEqual(['OF!İŞ: Survivors', 'Krediler', 'Gizlilik', 'Destek']);
    expect(s[1].body).toEqual([ABOUT_CREDITS]);
    for (const x of s) for (const l of x.body) expect(l.length).toBeLessThanOrEqual(80);
  });
});
