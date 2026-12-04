import { describe, expect, it } from 'vitest';
import { intersectBox, worldRectToBox } from './clip-box';

describe('kırpma kutusu (Phaser 4 makas)', () => {
  it('kesişim: üst üste binen kısım, ayrıksa 0 boyut', () => {
    expect(intersectBox({ x: 0, y: 0, w: 100, h: 50 }, { x: 20, y: 10, w: 200, h: 20 })).toEqual({
      x: 20,
      y: 10,
      w: 80,
      h: 20,
    });
    const none = intersectBox({ x: 0, y: 0, w: 10, h: 10 }, { x: 50, y: 50, w: 5, h: 5 });
    expect(none.w).toBe(0);
    expect(none.h).toBe(0);
  });

  it('arayüz kamerası (zoom 3, sol üst orijin): mantıksal dikdörtgen cihaz pikseline', () => {
    const m = { a: 3, b: 0, c: 0, d: 3, e: 0, f: 0 };
    expect(worldRectToBox(m, { x: 10, y: 120, w: 300, h: 400 })).toEqual({ x: 30, y: 360, w: 900, h: 1200 });
  });

  it('kaydırılmış ve kesirli ölçek: kenarlar en yakın piksele, boyut negatif olmaz', () => {
    const m = { a: 2.5, b: 0, c: 0, d: 2.5, e: -7, f: 4 };
    const b = worldRectToBox(m, { x: 1, y: 1, w: 3.3, h: 2 });
    expect(b).toEqual({ x: -4, y: 7, w: 8, h: 5 }); // -4,5 → -4 (Math.round), 3,75 → 4
    // ters çevrilmiş eksen (flip) de pozitif kutu verir
    const f = worldRectToBox({ a: -2, b: 0, c: 0, d: 2, e: 100, f: 0 }, { x: 0, y: 0, w: 10, h: 10 });
    expect(f).toEqual({ x: 80, y: 0, w: 20, h: 20 });
  });
});
