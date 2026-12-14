// T15c lobi v2 yerleşimi (saf): tam sayı cihaz ölçeği, yatayda ortalı, dokunma ≥ 44 pt, ekranda, çakışmasız.
import { describe, expect, it } from 'vitest';
import { LOBBY_V2_LAYOUT, SPRITE_FOOT, SPRITE_H } from '../art/lobby-v2-art';
import { MIN_TAP } from '../systems/mode-menu';
import { PLATE_GAP, lobbyFits, lobbyPersonas, lobbyPlace, packPlates } from './lobby-place';
import type { Insets } from './menu-place';

const NO: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
const cases: [string, number, number, number, Insets][] = [
  ['iPhone 402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
  ['iPhone 390×844 çentik', 390, 844, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone 430×932', 430, 932, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone SE 375×667', 375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['iPhone SE güvenli alansız', 375, 667, 2, NO],
  ['Android 412×915 DPR 2,625', 412, 915, 2.625, NO],
  ['Android 412×892', 412, 892, 2.625, { top: 24, bottom: 16, left: 0, right: 0 }],
  ['PC 1280×800', 1280, 800, 1, NO],
  ['PC 1280×720', 1280, 720, 1, NO],
  ['PC 960×540 (s = 2)', 960, 540, 2, NO],
  ['PC 1366×768', 1366, 768, 1, NO],
  ['PC 1920×1080', 1920, 1080, 1, NO],
  ['PC 1024×600', 1024, 600, 1, NO],
  ['yatay telefon 844×390', 844, 390, 3, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['tablet 768×1024', 768, 1024, 2, { top: 24, bottom: 20, left: 0, right: 0 }],
];

describe('lobbyPlace', () => {
  for (const [name, W, H, k, sa] of cases)
    it(name, () => {
      const p = lobbyPlace(W, H, k, sa);
      // sanatın cihaz pikseli ölçeği tam sayı
      expect(Math.abs(p.u * k - Math.round(p.u * k))).toBeLessThan(1e-6);
      // yatayda ortalı (412 sola kayma hatası): iki yandaki pay eşit (±1 cihaz px)
      const left = p.art.x,
        right = W - p.art.x - p.art.w;
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1 / k + 1e-6);
      expect(lobbyFits(p, W, H)).toEqual([]);
      for (const l of p.lanes) expect(Math.min(l.tap.w, l.tap.h)).toBeGreaterThanOrEqual(MIN_TAP);
      expect(p.cta.h).toBeGreaterThanOrEqual(MIN_TAP);
      // kart ve CTA personaların ayaklarının altında, ekran (güvenli alan) içinde
      const feetBot = Math.max(...p.lanes.map((l) => l.feet.y)) + (SPRITE_H - SPRITE_FOOT.y) * p.u;
      expect(p.card.y).toBeGreaterThanOrEqual(feetBot - 1e-6);
      expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(H + 0.5);
      // telefon: üst küme çentiğin altında, sanat bandının içinde
      if (p.kind === 'phone') {
        expect(p.top.badge.box.y).toBeGreaterThanOrEqual(sa.top - 1e-6);
        expect(p.band).not.toBeNull();
        expect(p.artH).toBeGreaterThanOrEqual(LOBBY_V2_LAYOUT.phone.h);
        // tuval ekrandan uzunsa yalnız alttaki zemin kırpılır; CTA ev çubuğunun üstünde kalır
        expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(H - sa.bottom + 0.5);
      }
    });

  it('telefon tuvali ekran boyunca uzar (SE: alt uzatma yok, 402: uzatma var)', () => {
    const se = lobbyPlace(375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 });
    expect(se.kind).toBe('phone');
    const ph = lobbyPlace(402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 });
    expect(ph.artH).toBeGreaterThanOrEqual(282);
  });

  it('PC: üst küme sanatın sağ üstünde, kart ve CTA aynı satırda', () => {
    const p = lobbyPlace(1280, 800, 1, NO);
    expect(p.kind).toBe('pc');
    expect(p.band).toBeNull();
    expect(Math.abs(p.card.y - p.cta.y)).toBeLessThan(1e-6);
    expect(p.gearHit.x + p.gearHit.w).toBeLessThanOrEqual(p.art.x + p.art.w + 1e-6);
  });
});

describe('lobbyPersonas', () => {
  it('Hikâye Pınar; Survivor ve Fazla Mesai seçili persona', () => {
    expect(lobbyPersonas('timur', ['pinar', 'serkan', 'timur'])).toEqual({
      story: 'pinar',
      survivor: 'timur',
      overtime: 'timur',
    });
  });
  it('kilitli ya da boş seçim ilk açık personaya düşer', () => {
    expect(lobbyPersonas('nuri', ['pinar', 'serkan']).survivor).toBe('pinar');
    expect(lobbyPersonas(null, ['serkan']).overtime).toBe('serkan');
    expect(lobbyPersonas(undefined, []).survivor).toBe('pinar');
  });
});

describe('packPlates (plaka yazıları lentoda)', () => {
  const row = { x0: 100, x1: 280 };
  it('sığan yazılar plakanın ortasında kalır', () => {
    expect(packPlates([30, 30, 30], [130, 190, 250], row)).toEqual([115, 175, 235]);
  });
  it('komşuya binen dıştaki dışa itilir; yer varsa ortadaki ortada kalır', () => {
    expect(packPlates([40, 50, 60], [133.5, 187.5, 241.5], { x0: 100.5, x1: 290 })![1]).toBe(162.5);
    const l = packPlates([40, 50, 70], [133.5, 187.5, 241.5], { x0: 100.5, x1: 274.5 })!;
    expect(l[0]).toBeGreaterThanOrEqual(100.5);
    expect(l[2]).toBeGreaterThanOrEqual(l[1] + 50 + PLATE_GAP);
    expect(l[2] + 70).toBeLessThanOrEqual(274.5);
    expect(l[0] + 40).toBeLessThanOrEqual(l[1] - PLATE_GAP);
  });
  it('satır sınırını aşınca grup sola kayar; hiç sığmazsa null', () => {
    const l = packPlates([40, 50, 76], [130, 190, 250], row)!;
    expect(l[2] + 76).toBeLessThanOrEqual(280);
    expect(l[0]).toBeGreaterThanOrEqual(100);
    expect(packPlates([70, 70, 70], [130, 190, 250], row)).toBeNull();
  });
  it('bozuk girdi null', () => {
    expect(packPlates([], [], row)).toBeNull();
    expect(packPlates([NaN, 1, 1], [1, 2, 3], row)).toBeNull();
    expect(packPlates([1, 1], [1, 2, 3], row)).toBeNull();
  });
  it('her cihazda lento satırı plakaları kapsar', () => {
    for (const [, W, H, k, sa] of cases) {
      const p = lobbyPlace(W, H, k, sa);
      expect(p.plateRow.x0).toBeLessThan(p.lanes[0].plate.x);
      expect(p.plateRow.x1).toBeGreaterThan(p.lanes[2].plate.x + p.lanes[2].plate.w);
    }
  });
});
