import { describe, expect, it } from 'vitest';
import {
  Access,
  VFX_ALPHA_STEPS,
  exportSave,
  importSave,
  parseVfxAlpha,
  stepVfxAlpha,
  vfxAlphaLabel,
} from './access';

describe('kayıt yedeği', () => {
  it('kod gidip gelir (Türkçe karakterler dahil), bozuk kod reddedilir', () => {
    const sv = { day: 7, gold: 120, seenUnlock: ['hale'], note: 'çay ğ ş İ ı ö ü' };
    const code = exportSave(sv);
    expect(code.startsWith('OFIS1:')).toBe(true);
    expect(importSave(code)).toEqual(sv);
    expect(importSave('OFIS1:bozuk!!')).toBeNull();
    expect(importSave(exportSave({ foo: 1 }))).toBeNull();
  });
});

describe('görüntü ayarları (Ekran sekmesi)', () => {
  it('efekt saydamlığı: yalnız 100/70/40, bozuk ya da yok değer bugünkü görünüm', () => {
    expect(parseVfxAlpha(null)).toBe(1);
    expect(parseVfxAlpha('100')).toBe(1);
    expect(parseVfxAlpha('70')).toBe(0.7);
    expect(parseVfxAlpha('40')).toBe(0.4);
    expect(parseVfxAlpha('55')).toBe(1);
    expect(parseVfxAlpha('x')).toBe(1);
  });
  it('basamaklar uçlarda durur, etiket yüzdelidir', () => {
    expect(stepVfxAlpha(1, -1)).toBe(1);
    expect(stepVfxAlpha(1, 1)).toBe(0.7);
    expect(stepVfxAlpha(0.7, 1)).toBe(0.4);
    expect(stepVfxAlpha(0.4, 1)).toBe(0.4);
    expect(stepVfxAlpha(0.4, -1)).toBe(0.7);
    expect(VFX_ALPHA_STEPS.map(vfxAlphaLabel)).toEqual(['%100', '%70', '%40']);
  });
  it('varsayılanlar bugünkü görünüm: sayılar açık, azaltma kapalı, saydamlık 1, kahraman sıralı', () => {
    // Node'da localStorage yok: okuma null döner, getter varsayılanı verir
    expect(Access.dmgNums).toBe(true);
    expect(Access.noFlash).toBe(false);
    expect(Access.vfxAlpha).toBe(1);
    expect(Access.heroTop).toBe(false);
  });
});
