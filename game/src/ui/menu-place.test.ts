// T33d ana menü yerleşimi (saf): tam sayı cihaz ölçeği, dokunma ≥ 44 pt, ekranda, çakışmasız; güvenli alan.
import { describe, expect, it } from 'vitest';
import { MIN_TAP } from '../systems/mode-menu';
import { MENU_LAYOUT } from './menu-art';
import { PANEL_MIN, PANEL_WANT, menuPlace, placeFits, type Insets } from './menu-place';

const NO: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
const cases: [string, number, number, number, Insets][] = [
  ['iPhone 390×844 DPR3', 390, 844, 3, NO],
  ['iPhone 390×844 çentik + ev çubuğu', 390, 844, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone 402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
  ['iPhone SE 375×667', 375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['Android 412×915 DPR 2,625', 412, 915, 2.625, NO],
  ['PC 1280×720', 1280, 720, 1, NO],
  ['PC 960×540', 960, 540, 1, NO],
  ['PC 1920×1080 (s = 2)', 960, 540, 2, NO],
  ['PC 1366×768', 1366, 768, 1, NO],
  ['yatay telefon 844×390', 844, 390, 3, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['tablet 768×1024', 768, 1024, 2, { top: 24, bottom: 20, left: 0, right: 0 }],
];

describe('menuPlace', () => {
  for (const [n, W, H, k, sa] of cases)
    it(`${n}: hedefler ekranda, ≥ 44 pt, çakışmaz; cihaz ölçeği tam sayı`, () => {
      const p = menuPlace(W, H, k, sa);
      expect(placeFits(p, W, H)).toEqual([]);
      const dev = p.u * k;
      expect(Math.abs(dev - Math.round(dev))).toBeLessThan(1e-9);
      expect(dev).toBeGreaterThanOrEqual(1);
      // sanat kutusu cihaz pikseline oturur
      expect(Math.abs(p.art.x * k - Math.round(p.art.x * k))).toBeLessThan(1e-9);
      expect(p.cta.h).toBeGreaterThanOrEqual(MIN_TAP);
      expect(p.panel.h).toBeGreaterThanOrEqual(PANEL_MIN);
    });

  it('telefon: tuval 130×282 ×3 (iPhone), PC: 320×180 ×4 (1280×720)', () => {
    const ph = menuPlace(390, 844, 3);
    expect(ph.kind).toBe('phone');
    expect(ph.u).toBe(3);
    expect(ph.art).toEqual({ x: 0, y: 0, w: 390, h: 846 });
    const pc = menuPlace(1280, 720, 1);
    expect(pc.kind).toBe('pc');
    expect(pc.u).toBe(4);
    expect(pc.art).toEqual({ x: 0, y: 0, w: 1280, h: 720 });
    // sanattaki kutular birebir (CTA sanatta ≥ 44: 12 × 4 = 48)
    expect(pc.cta).toEqual({ x: 640, y: 668, w: 624, h: 48 });
    expect(pc.panel).toEqual({ x: 640, y: 608, w: 624, h: 60 });
  });

  it('SE (u = 2): panel kısa kalmaz, CTA tuvalin altındaki boş yere iner; iPhone ×3 değişmez', () => {
    const se = menuPlace(375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 });
    expect(se.u).toBe(2);
    expect(se.panel.h).toBeGreaterThanOrEqual(PANEL_WANT);
    expect(se.cta.y + se.cta.h).toBeLessThanOrEqual(667 - 8);
    expect(se.panel.y + se.panel.h).toBeLessThanOrEqual(se.cta.y);
    const ip = menuPlace(390, 844, 3),
      A = MENU_LAYOUT.phone;
    expect(ip.cta.y).toBe(A.cta.y * 3);
    expect(ip.panel).toEqual({ x: A.panel.x * 3, y: A.panel.y * 3, w: A.panel.w * 3, h: A.panel.h * 3 });
  });

  it('PC ×3: CTA 36 → 44, panelden pay alır (bölge aynı)', () => {
    const p = menuPlace(960, 540, 1),
      A = MENU_LAYOUT.pc;
    expect(p.u).toBe(3);
    expect(p.cta.h).toBe(44);
    expect(p.cta.y + p.cta.h).toBe((A.cta.y + A.cta.h) * 3);
    expect(p.panel.y).toBe(A.panel.y * 3);
    expect(p.panel.y + p.panel.h).toBe(p.cta.y);
  });

  it('çentik: rozet ve dişli güvenli alanın altında; ev çubuğu: CTA yukarı kayar, ayaklara değmez', () => {
    const sa = { top: 59, bottom: 34, left: 0, right: 0 },
      p = menuPlace(390, 844, 3, sa);
    expect(p.badge.y).toBeGreaterThanOrEqual(sa.top);
    expect(p.gear.y).toBeGreaterThanOrEqual(sa.top);
    expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(844 - sa.bottom);
    expect(p.panel.y).toBeGreaterThan(Math.max(...p.feet.map((f) => f.y)));
    // güvenli alan yokken sanattaki yerinde
    const q = menuPlace(390, 844, 3);
    expect(q.cta.y).toBe(MENU_LAYOUT.phone.cta.y * 3);
  });

  it('dişlinin dokunma alanı görselden büyük, ekranda', () => {
    const p = menuPlace(960, 540, 1);
    expect(p.gear.w).toBeLessThan(MIN_TAP);
    expect(p.gearHit.w).toBe(MIN_TAP);
    expect(p.gearHit.x + p.gearHit.w).toBeLessThanOrEqual(960);
    expect(p.gearHit.y).toBeGreaterThanOrEqual(0);
  });

  it('şerit sırası sanattaki gibi (soldan sağa Hikâye, Survivor, Fazla Mesai)', () => {
    for (const [W, H] of [
      [390, 844],
      [1280, 720],
    ]) {
      const p = menuPlace(W, H, 1);
      expect(p.lanes[0].x).toBeLessThan(p.lanes[1].x);
      expect(p.lanes[1].x).toBeLessThan(p.lanes[2].x);
    }
  });
});
