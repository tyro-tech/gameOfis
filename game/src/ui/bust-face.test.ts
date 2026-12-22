import { describe, expect, it } from 'vitest';
import { avatarTop, HEAD_PAD, PORTRAIT_NEED, focusTop, headTopOf, portraitFrame } from './bust-face';
import { HERO_H, HERO_W } from './heroArt';

// FB4 portre kuralı (Cenk 2026-12-03 "yüzlere bu kadar zoom yapma"): kafa + omuz, tam sayı fiziksel ölçek
describe('portre çerçevesi', () => {
  const cases: [string, number, number, number][] = [
    ['telefon HUD 40×40 @3', 40, 40, 3],
    ['telefon başlık şeridi 32 @3', 32, 32, 3],
    ['PC HUD 60 @2 (1080p)', 60, 60, 2],
    ['PC HUD 60 @3 (Retina)', 60, 60, 3],
    ['PC başlık şeridi 32 @2', 32, 32, 2],
    ['Sicil 44×52 @3', 44, 52, 3],
    ['terfi özel kart ikonu 32 @2', 32, 32, 2],
  ];
  for (const [name, w, h, k0] of cases)
    it(`${name}: kafanın tepesi + ${HEAD_PAD} px boşluk görünür, en az ${PORTRAIT_NEED} satır, ölçek tam sayı`, () => {
      for (const top of [0, 4, 8]) {
        const f = portraitFrame(w, h, k0, top);
        expect(Number.isInteger(f.k) && f.k >= 1).toBe(true);
        // yuva yüksekliği (büst pikseli) ≥ PORTRAIT_NEED ya da büstün tamamı
        expect(Math.floor((h * k0) / f.k)).toBeGreaterThanOrEqual(
          Math.min(PORTRAIT_NEED, HERO_H - top + HEAD_PAD),
        );
        // kafa kesilmez: tepe satırı pencerede ve üstünde HEAD_PAD px yuva içi boşluk
        expect(f.cy).toBeLessThanOrEqual(top);
        expect(f.oy * k0 + top * f.k).toBe(HEAD_PAD * f.k);
        // tuval dışına taşmaz, cihaz pikseline oturur
        expect(f.cx).toBeGreaterThanOrEqual(0);
        expect(f.cx + f.cw).toBeLessThanOrEqual(HERO_W);
        expect(f.cy + f.ch).toBeLessThanOrEqual(HERO_H);
        expect(Number.isInteger(f.ox * k0) && Number.isInteger(f.oy * k0)).toBe(true);
        // görünen büst yuvadan taşmaz
        expect(f.ox * k0 + (f.cx + f.cw) * f.k).toBeLessThanOrEqual(w * k0);
        expect(f.oy * k0 + (f.cy + f.ch) * f.k).toBeLessThanOrEqual(h * k0 + 1e-9);
      }
    });

  it('aynı yuvada her persona aynı ölçek (şerit tutarlı)', () => {
    const ks = [0, 2, 5, 8].map((t) => portraitFrame(32, 32, 3, t).k);
    expect(new Set(ks).size).toBe(1);
  });

  it('eskisi gibi yüze yakınlaşmaz: telefon HUD ve PC HUD en çok 2–3 fiziksel px / büst pikseli', () => {
    expect(portraitFrame(40, 40, 3, 0).k).toBe(2);
    expect(portraitFrame(60, 60, 2, 0).k).toBe(2);
    expect(portraitFrame(60, 60, 3, 0).k).toBe(3);
  });

  // F5P (Cenk 2026-12-09 PC: "avatar tam çıkmalı"): PC kimlik kartı yuvası 80 (iç 76), her masaüstü ölçeğinde büstün
  // tamamı (64 genişlik, tepe payından alt satıra) kırpılmadan, tam sayı ölçekte, yuvanın içinde
  it('tam büst kipi: 76×76 yuvada büst kırpılmaz (k0 1, 2, 3, 4)', () => {
    for (const k0 of [1, 2, 3, 4])
      for (const top of [0, 1, 2]) {
        const f = portraitFrame(76, 76, k0, top, true);
        expect(Number.isInteger(f.k) && f.k >= k0).toBe(true);
        expect(f.cx).toBe(0);
        expect(f.cw).toBe(HERO_W);
        expect(f.cy).toBeLessThanOrEqual(top);
        expect(f.cy + f.ch).toBe(HERO_H);
        expect(f.ox * k0).toBeGreaterThanOrEqual(0);
        expect(f.oy * k0 + top * f.k).toBeGreaterThanOrEqual(HEAD_PAD * f.k);
        expect(f.ox * k0 + HERO_W * f.k).toBeLessThanOrEqual(76 * k0);
        expect(f.oy * k0 + HERO_H * f.k).toBeLessThanOrEqual(76 * k0);
        expect(Number.isInteger(f.ox * k0) && Number.isInteger(f.oy * k0)).toBe(true);
      }
  });
  it('tam büst kipi: büst hiç sığmayan yuvada yüz kuralına düşer (PC kısa pencere 36 @1)', () => {
    expect(portraitFrame(36, 36, 1, 0, true)).toEqual(portraitFrame(36, 36, 1, 0));
    expect(portraitFrame(44, 44, 1, 2, true)).toEqual(portraitFrame(44, 44, 1, 2));
  });

  it('bozuk girdi çökmez', () => {
    const f = portraitFrame(NaN, -5, 0, NaN);
    expect(f.k).toBe(1);
    expect(f.cw).toBeGreaterThanOrEqual(1);
    expect(f.ch).toBeGreaterThanOrEqual(1);
  });

  it('headTopOf: ilk dolu satır, boşsa 0', () => {
    const w = 2,
      h = 3,
      a = new Uint8ClampedArray(w * h * 4);
    expect(headTopOf(a, w, h)).toBe(0);
    a[(2 * w + 1) * 4 + 3] = 255;
    expect(headTopOf(a, w, h)).toBe(2);
  });
});

// 2026-12-22: yeni Pınar'ın topuzu telefon HUD'ında kesiliyordu
describe('figür ikonu penceresi', () => {
  it('baş ve çene birlikte sığıyorsa baştan başlar (telefon HUD, PC)', () => {
    expect(focusTop(8, 40, 40, 3)).toBe(0);
    expect(focusTop(8, 36, 36, 2)).toBe(0);
  });
  it('dar pencerede çene görünecek kadar iner, yüz odağını geçmez', () => {
    expect(focusTop(8, 32, 32, 3)).toBe(7);
    expect(focusTop(8, 36, 36, 1)).toBe(8);
    expect(focusTop(0, 32, 32, 3)).toBe(0);
  });
  it('avatar: HUD yuvasında baştan başlar, kadro şeridinde yalnız çene görünecek kadar yukarı kayar', () => {
    for (const [w, k0] of [
      [40, 3],
      [40, 2],
      [76, 1],
    ])
      expect(avatarTop(0, w, w, k0)).toBe(0);
    const top = avatarTop(0, 32, 32, 3),
      f = portraitFrame(32, 32, 3, top);
    expect(f.k).toBe(portraitFrame(32, 32, 3, 0).k);
    expect(f.cy).toBeLessThanOrEqual(4);
    expect(f.cy + f.ch).toBeGreaterThanOrEqual(48); // çene satırı 46 + kontur
    // kısa PC penceresi (36 satır): saçın tepesinden (11) çeneye (46)
    const n = portraitFrame(36, 36, 1, avatarTop(0, 36, 36, 1));
    expect([n.cy, n.cy + n.ch]).toEqual([11, 47]);
  });
});
