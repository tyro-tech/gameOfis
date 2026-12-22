import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Access,
  BUBBLE_LABEL,
  BUBBLE_MUL,
  BUBBLE_STEPS,
  parseBubbleLen,
  stepBubble,
  SHAKE_LABEL,
  SHAKE_MUL,
  SHAKE_STEPS,
  parseShakeLevel,
  stepShake,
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

describe('ekran sarsıntısı şiddeti (T33)', () => {
  const store = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
    return m;
  };
  afterEach(() => vi.unstubAllGlobals());

  it('eski kayıt değerleri korunur: yok/1 Tam, 0 Kapalı; Hafif h', () => {
    expect(parseShakeLevel(null)).toBe('full');
    expect(parseShakeLevel('1')).toBe('full');
    expect(parseShakeLevel('0')).toBe('off');
    expect(parseShakeLevel('h')).toBe('half');
    expect(parseShakeLevel('x')).toBe('full');
  });
  it('çarpan 0 / 0,5 / 1; basamaklar uçlarda durur; etiketler kısa Türkçe', () => {
    expect(SHAKE_STEPS.map((l) => SHAKE_MUL[l])).toEqual([0, 0.5, 1]);
    expect(stepShake('full', 1)).toBe('full');
    expect(stepShake('full', -1)).toBe('half');
    expect(stepShake('half', -1)).toBe('off');
    expect(stepShake('off', -1)).toBe('off');
    expect(SHAKE_STEPS.map((l) => SHAKE_LABEL[l])).toEqual(['Kapalı', 'Hafif', 'Tam']);
  });
  it('Access.shake açık/kapalı geçişi eski anahtarla uyumlu, Hafif açık sayılır', () => {
    const m = store();
    expect(Access.shake).toBe(true);
    expect(Access.shakeMul).toBe(1);
    Access.shakeLevel = 'half';
    expect(m.get('of_shake')).toBe('h');
    expect(Access.shake).toBe(true);
    expect(Access.shakeMul).toBe(0.5);
    Access.shake = false;
    expect(m.get('of_shake')).toBe('0');
    expect(Access.shakeMul).toBe(0);
    Access.shake = true;
    expect(m.get('of_shake')).toBe('1');
    expect(Access.shakeLevel).toBe('full');
  });
});

describe('balon süresi (T34A)', () => {
  const store = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
    return m;
  };
  afterEach(() => vi.unstubAllGlobals());

  it('Normal ×1, Uzun ×1,5, Çok uzun ×2; kısa düz Türkçe etiketler', () => {
    expect(BUBBLE_STEPS.map((l) => BUBBLE_MUL[l])).toEqual([1, 1.5, 2]);
    expect(BUBBLE_STEPS.map((l) => BUBBLE_LABEL[l])).toEqual(['Normal', 'Uzun', 'Çok uzun']);
  });
  it('yok ya da bozuk değer Normal (bugünkü süre); basamaklar uçlarda durur', () => {
    expect(parseBubbleLen(null)).toBe('n');
    expect(parseBubbleLen('x')).toBe('n');
    expect(parseBubbleLen('l')).toBe('l');
    expect(parseBubbleLen('xl')).toBe('xl');
    expect(stepBubble('n', -1)).toBe('n');
    expect(stepBubble('n', 1)).toBe('l');
    expect(stepBubble('l', 1)).toBe('xl');
    expect(stepBubble('xl', 1)).toBe('xl');
  });
  it('ayar kaydedilir ve çarpan okunur', () => {
    const m = store();
    expect(Access.bubbleMul).toBe(1);
    Access.bubbleLen = 'xl';
    expect(m.get('of_bubble')).toBe('xl');
    expect(Access.bubbleMul).toBe(2);
    Access.bubbleLen = 'l';
    expect(Access.bubbleMul).toBe(1.5);
    Access.bubbleLen = 'n';
  });
  it('Büyük yazı fs: 12 tabanı ve ×1,25', () => {
    store({ of_bigtext: '0' });
    expect(Access.fs(10)).toBe('12px');
    expect(Access.fs(14)).toBe('14px');
    store({ of_bigtext: '1' });
    expect(Access.fs(12)).toBe('15px');
    expect(Access.pfs(16)).toBe('24px');
  });
});
