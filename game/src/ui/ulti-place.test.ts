import { describe, expect, it } from 'vitest';
import { computeLayout, type InputMode } from './layout';
import { ULTI_SIDE_DEFAULT, joySide, sideLabel, sideSetting, ultiPlace } from './ulti-place';
import { padPlace } from './play-zones';

const L = (w: number, h: number, dpr: number, input: InputMode, sa = { t: 0, b: 0, l: 0, r: 0 }) =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: sa });

describe('ulti düğmesi yeri', () => {
  it('telefon: varsayılan sol alt (merkez kenardan 16 + 32), sağ ayna', () => {
    expect(ULTI_SIDE_DEFAULT).toBe('L');
    const l = L(402, 874, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 });
    const a = ultiPlace(l, 'L'),
      b = ultiPlace(l, 'R');
    expect([a.cx, a.cy, a.d, a.hit]).toEqual([48, 874 - 34 - 20 - 32, 64, 80]);
    expect([b.cx, b.cy]).toEqual([402 - 48, a.cy]);
    expect(sideLabel('L')).toBe('Sol');
    expect(sideLabel('R')).toBe('Sağ');
  });
  it('yatay çentik: güvenli alan içinde', () => {
    const l = L(402, 874, 3, 'touch', { t: 0, b: 0, l: 47, r: 20 });
    expect(ultiPlace(l, 'L').cx).toBe(47 + 48);
    expect(ultiPlace(l, 'R').cx).toBe(402 - 20 - 48);
  });
  it('PC fare: sol orta Ø80, E kapağı; sağ ayna sağ orta', () => {
    const l = L(1920, 1080, 1, 'mouse');
    const a = ultiPlace(l, 'L'),
      b = ultiPlace(l, 'R');
    expect([a.cx, a.cy, a.d, a.key, a.at]).toEqual([24 + 40, 270, 80, true, 'middle']);
    expect([b.cx, b.cy]).toEqual([960 - 64, 270]);
  });
  it('iPad yatay (dokunmatik masaüstü): sol alt Ø72, kapak yok', () => {
    const a = ultiPlace(L(1180, 820, 2, 'touch'), 'L');
    expect([a.d, a.hit, a.key, a.at]).toEqual([72, 88, false, 'bottom']);
  });
});

describe('F6B joystick tarafı (Ayarlar "Joystick: Sağ / Sol", yalnız dokunmatik)', () => {
  it("joystick ulti'nin karşı köşesi; varsayılan joystick Sağ", () => {
    expect(joySide('L')).toBe('R');
    expect(joySide('R')).toBe('L');
    expect(sideLabel(joySide(ULTI_SIDE_DEFAULT))).toBe('Sağ');
  });
  it('Ayarlar satırı: dokunmatikte Joystick (ulti tersi), fareyle Ulti düğmesi', () => {
    const t = sideSetting(true),
      m = sideSetting(false);
    expect([t.label, t.show('L'), t.show('R')]).toEqual(['Joystick yeri', 'Sağ', 'Sol']);
    expect(t.hint).toBeTruthy();
    expect([m.label, m.show('L'), m.show('R')]).toEqual(['Ulti düğmesi', 'Sol', 'Sağ']);
  });
  it('Joystick Sol seçilince taban solda, ulti sağ altta (aynı kayıt, ters okunur)', () => {
    const l = L(402, 874, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 }),
      ulti = 'R' as const, // Joystick: Sol
      pad = padPlace(l.W, l.H, l.safe, ulti),
      u = ultiPlace(l, ulti);
    expect(joySide(ulti)).toBe('L');
    expect(pad.cx).toBeLessThan(l.W / 2);
    expect(u.cx).toBeGreaterThan(l.W / 2);
    const def = padPlace(l.W, l.H, l.safe, ULTI_SIDE_DEFAULT);
    expect(def.cx).toBeGreaterThan(l.W / 2);
    expect(ultiPlace(l, ULTI_SIDE_DEFAULT).cx).toBeLessThan(l.W / 2);
  });
});
