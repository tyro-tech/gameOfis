import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));
vi.mock('./theme', () => ({ COL: {}, FONT_BODY: '', FONT_PIX: '', button: () => null }));
vi.mock('./frames', () => ({ frame: () => null }));
vi.mock('./keys', () => ({ markModal: () => {} }));
vi.mock('./tap-guard', () => ({ TapGuard: class {} }));
const { PLAZA_LABELS, PLAZA_MENU, PLAZA_ORDER, plazaMenuPlace } = await import('./plaza-menu');

const NO = { top: 0, bottom: 0, left: 0, right: 0 };

describe('plaza menüsü yerleşimi (T6)', () => {
  it('Türkçe üç düğme, BAŞLA önde', () => {
    expect(PLAZA_ORDER.map((k) => PLAZA_LABELS[k])).toEqual(['BAŞLA', 'AYARLAR', 'ÇIKIŞ']);
  });

  it('telefon dikey: alt üçte birde, safe-area içinde, dokunma ≥ 44, tam sayı, üst üste binmez', () => {
    const sa = { top: 59, bottom: 34, left: 0, right: 0 },
      P = plazaMenuPlace(402, 874, sa, { x: 60, y: 420, w: 300, h: 460 });
    expect(P.x).toBe(201);
    expect(P.top).toBeGreaterThanOrEqual((874 * 2) / 3);
    expect(P.bottom).toBeLessThanOrEqual(874 - sa.bottom);
    P.hs.forEach((h) => expect(h).toBeGreaterThanOrEqual(44));
    [P.x, P.w, ...P.ys, ...P.hs].forEach((v) => expect(Number.isInteger(v)).toBe(true));
    for (let i = 1; i < P.ys.length; i++)
      expect(P.ys[i] - P.hs[i] / 2).toBeGreaterThanOrEqual(P.ys[i - 1] + P.hs[i - 1] / 2);
    expect(P.x - P.w / 2).toBeGreaterThanOrEqual(PLAZA_MENU.side);
  });

  it('PC yatay: Pınar’ın solunda yer varsa yığın o boşlukta, figürle çakışmaz', () => {
    const fig = { x: 480, y: 220, w: 340, h: 580 },
      P = plazaMenuPlace(1280, 800, NO, fig);
    expect(P.x + P.w / 2).toBeLessThanOrEqual(fig.x);
    expect(P.x - P.w / 2).toBeGreaterThanOrEqual(PLAZA_MENU.side);
    expect(P.top).toBeGreaterThanOrEqual(800 / 2);
  });

  it('yer yoksa ya da figür yoksa ortada', () => {
    expect(plazaMenuPlace(1280, 800, NO, { x: 100, y: 0, w: 900, h: 800 }).x).toBe(640);
    expect(plazaMenuPlace(1280, 800, NO, null).x).toBe(640);
    expect(plazaMenuPlace(1280, 800, NO, { x: NaN, y: 0, w: 0, h: 0 }).x).toBe(640);
  });

  it('çok dar ekranda düğme ekrana sığar (iPhone SE 320)', () => {
    const P = plazaMenuPlace(320, 568, NO);
    expect(P.w).toBeLessThanOrEqual(320 - 2 * PLAZA_MENU.side);
    expect(P.top).toBeGreaterThan(568 / 2);
  });
});
