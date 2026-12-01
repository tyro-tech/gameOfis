import { describe, expect, it } from 'vitest';
import { pickSize, sizeChanged } from './viewport';

describe('pickSize', () => {
  it('#game kutusu geçerliyse pencere ölçüsü yerine onu alır (iOS PWA: innerHeight kısa)', () => {
    expect(pickSize({ w: 390, h: 844 }, { w: 390, h: 770 })).toEqual({ w: 390, h: 844 });
  });
  it('kutu yok, boş ya da NaN ise pencereye düşer', () => {
    expect(pickSize(null, { w: 390, h: 770 })).toEqual({ w: 390, h: 770 });
    expect(pickSize({ w: 0, h: 844 }, { w: 390, h: 770 })).toEqual({ w: 390, h: 770 });
    expect(pickSize({ w: NaN, h: 844 }, { w: 390, h: 770 })).toEqual({ w: 390, h: 770 });
  });
  it('tam sayı CSS px döner', () => {
    expect(pickSize({ w: 390.4, h: 843.6 }, { w: 1, h: 1 })).toEqual({ w: 390, h: 844 });
  });
});

describe('sizeChanged', () => {
  it('aynı boyutta resize tetiklenmez', () => {
    expect(sizeChanged({ w: 390, h: 844 }, { w: 390, h: 844 })).toBe(false);
    expect(sizeChanged({ w: 390, h: 770 }, { w: 390, h: 844 })).toBe(true);
    expect(sizeChanged(null, { w: 390, h: 844 })).toBe(true);
  });
});
