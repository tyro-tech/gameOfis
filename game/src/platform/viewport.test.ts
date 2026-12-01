import { describe, expect, it } from 'vitest';
import { fillScreen, MAX_GAP, pickSize, sizeChanged } from './viewport';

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

describe('fillScreen (iOS ana ekran uygulaması: yerleşim alanı durum çubuğu kadar kısa)', () => {
  const IPHONE17 = { w: 402, h: 874 };
  it('iPhone 17 standalone: 402×812 kutu → 402×874 (alt şerit kapanır)', () => {
    expect(fillScreen({ w: 402, h: 812 }, IPHONE17, true)).toEqual({ w: 402, h: 874 });
  });
  it('47 px durum çubuğu (çentikli iPhone) da tamamlanır', () => {
    expect(fillScreen({ w: 390, h: 797 }, { w: 390, h: 844 }, true)).toEqual({ w: 390, h: 844 });
  });
  it('kutu zaten tam ekransa aynen döner', () => {
    expect(fillScreen({ w: 402, h: 874 }, IPHONE17, true)).toEqual({ w: 402, h: 874 });
  });
  it('Safari sekmesi / Android / masaüstü (iosApp=false): dokunulmaz', () => {
    expect(fillScreen({ w: 402, h: 750 }, IPHONE17, false)).toEqual({ w: 402, h: 750 });
  });
  it('fark çok büyükse (klavye, bölünmüş ekran) dokunulmaz', () => {
    expect(fillScreen({ w: 402, h: 500 }, IPHONE17, true)).toEqual({ w: 402, h: 500 });
  });
  it('genişlik ekrandan farklıysa (iPad Split View / Stage Manager) dokunulmaz', () => {
    expect(fillScreen({ w: 507, h: 1300 }, { w: 1024, h: 1366 }, true)).toEqual({ w: 507, h: 1300 });
  });
  it('yatayda ekranın kısa kenarı yükseklik sayılır (screen yönle değişmez)', () => {
    expect(fillScreen({ w: 874, h: 380 }, IPHONE17, true)).toEqual({ w: 874, h: 402 });
  });
  it('boş/NaN ekran ya da 0 kutu: dokunulmaz, çökmez', () => {
    expect(fillScreen({ w: 402, h: 812 }, { w: 0, h: 0 }, true)).toEqual({ w: 402, h: 812 });
    expect(fillScreen({ w: 402, h: 812 }, { w: NaN, h: NaN }, true)).toEqual({ w: 402, h: 812 });
    expect(fillScreen({ w: 0, h: 0 }, IPHONE17, true)).toEqual({ w: 0, h: 0 });
  });
  it('MAX_GAP sınırı: tam sınırda uzatır, bir fazlasında uzatmaz', () => {
    expect(fillScreen({ w: 402, h: 874 - MAX_GAP }, IPHONE17, true).h).toBe(874);
    expect(fillScreen({ w: 402, h: 874 - MAX_GAP - 1 }, IPHONE17, true).h).toBe(874 - MAX_GAP - 1);
  });
});
