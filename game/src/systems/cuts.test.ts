import { describe, expect, it } from 'vitest';
import { FINAL, MID } from '../data';
import { cutQuote, cutText, hitap, midFor } from './cuts';
import { Save } from './save';
import { emptyLineSave } from './lines/memory';

describe('hikâye: gün içi sahne sürümleri (midFor)', () => {
  it('1. hafta: ilk karşılaşma, sonra kısa tekrar; 2. ve 3. hafta haftaya özel', () => {
    Save.data.day = 0;
    Save.data.lines = emptyLineSave();
    expect(midFor('bedo')).toBe(MID.bedo);
    expect(midFor('bedo')).toBe(MID.bedo_again);
    Save.data.day = 5; // 2. hafta
    expect(midFor('bedo')).toBe(MID.bedo_w2);
    expect(midFor('murat')).toBe(MID.murat_w2);
    Save.data.day = 12; // 3. hafta
    expect(midFor('bedo')).toBe(MID.bedo_w3);
    Save.data.day = 20; // 5. hafta: 3. haftanın sürümü kalır
    expect(midFor('murat')).toBe(MID.murat_w3);
    Save.data.day = 0;
  });
  it("Murat'ın hitabı karaktere göre ({HITAP})", () => {
    expect(hitap('pinar')).toBe('ablacım');
    expect(hitap('hale')).toBe('ablacım');
    expect(hitap('timur')).toBe('hocam');
    expect(hitap('serkan')).toBe('abim');
    expect(cutText(MID.murat_w3[0], 'timur')).toContain('hocam');
    expect(cutText(FINAL.intro[2], 'pinar')).toContain('ablacım');
    expect(cutQuote(FINAL.intro[2], 'serkan')).not.toContain('{HITAP}');
  });
  it("Cuma'da panelin Cuma alıntısı (qFri), diğer günler q; persona alıntısı yoksa Pınar'ınki", () => {
    const gm = MID.gm[1];
    expect(cutQuote(gm, 'ibo', 0, 2)).toBe(gm.q);
    expect(cutQuote(gm, 'ibo', 4, 4)).toBe(gm.qFri);
    const q = MID.kuyruk[1].q as Record<string, string>;
    expect(cutQuote(MID.kuyruk[1], 'timur', 0, 0)).toBe(q.timur);
  });
  it('finalde 10 karakterin hepsine istifa kapanışı var', () => {
    for (const p of [
      'pinar',
      'mahmut',
      'ibo',
      'serkan',
      'hale',
      'huseyin',
      'erhan',
      'mehmet',
      'timur',
      'nuri',
    ])
      expect(FINAL.istifa[p]?.t.length).toBeGreaterThan(10);
  });
});
