import { describe, expect, it } from 'vitest';
import { computeLayout, type InputMode } from './layout';
import { BUBBLE_FS, PLATE_FS, WT_MIN_CSS, bossPlate, bubbleBox, worldFont, worldTextK } from './world-text';

const NO = { t: 0, b: 0, l: 0, r: 0 };
// FB5 kabul cihazları: PC 1366/1512@2/1920/2560, telefon 402@3 ve 375@2
const DEVICES: [string, number, number, number, InputMode][] = [
  ['pc1366', 1366, 768, 1, 'mouse'],
  ['mac1512', 1512, 892, 2, 'mouse'],
  ['pc1920', 1920, 1080, 1, 'mouse'],
  ['pc2560', 2560, 1440, 1, 'mouse'],
  ['win125', 1536, 864, 1.25, 'mouse'],
  ['phone402', 402, 874, 3, 'touch'],
  ['se375', 375, 667, 2, 'touch'],
];
const metrics = (w: number, h: number, dpr: number, input: InputMode) => {
  const L = computeLayout({ cssW: w, cssH: h, dpr, safe: NO, input }),
    k = dpr * L.s,
    z = L.world.zoom / k; // dünya birimi → mantıksal px
  return { L, k, z, s: L.s };
};

describe('world-text: dünya üstü yazı dünyayla ölçeklenir (FB5)', () => {
  it('katsayı telefon referansında 1, masaüstü tek piksel kuralında 3/4; bozuk girdi 1', () => {
    expect(worldTextK(4 / 3)).toBe(1);
    expect(worldTextK(1)).toBeCloseTo(0.75);
    expect(worldTextK(3)).toBe(1); // büyümez
    expect(worldTextK(NaN)).toBe(1);
    expect(worldTextK(0)).toBe(1);
  });

  it.each(DEVICES)(
    '%s: balon ve boss adı okunur (≥ 12 CSS px), telefondaki boydan büyük değil',
    (_n, w, h, dpr, inp) => {
      const { z, s, k } = metrics(w, h, dpr, inp);
      for (const base of [BUBBLE_FS, PLATE_FS, 15]) {
        const f = worldFont(base, z, s, k);
        expect(f * s).toBeGreaterThanOrEqual(WT_MIN_CSS - 1e-6);
        expect(f).toBeLessThanOrEqual(base);
        expect(Math.abs(f * k - Math.round(f * k))).toBeLessThan(1e-6); // tam cihaz pikseli
      }
    },
  );

  it('PC 1080p ve MacBook: balon karaktere göre telefondaki oranda (eskiden 4/3 kat büyük)', () => {
    const ph = metrics(402, 874, 3, 'touch'),
      fPh = worldFont(BUBBLE_FS, ph.z, ph.s, ph.k);
    for (const [w, h, dpr] of [
      [1920, 1080, 1],
      [1512, 892, 2],
    ]) {
      const pc = metrics(w, h, dpr, 'mouse'),
        fPc = worldFont(BUBBLE_FS, pc.z, pc.s, pc.k);
      // yazı / dünya birimi (karakter boyu) oranı telefonla aynı
      expect(fPc / pc.z).toBeCloseTo(fPh / ph.z, 1);
      expect(fPc).toBeLessThan(13 * 0.75); // eski 13 px'in 3/4'ünden küçük
    }
  });

  it('telefonda balon bir tık küçük: yazı 13 → 12, kutu 20 → ≤ 17 yüksek, yatay pay 7 → 5', () => {
    const b = bubbleBox(worldFont(BUBBLE_FS, 4 / 3, 1, 3));
    expect(BUBBLE_FS).toBe(12);
    expect(b.h).toBeLessThanOrEqual(17);
    expect(b.padX).toBeLessThanOrEqual(5);
  });

  it("boss plakası sprite'ın üstünde: kutunun altı kafanın üstünde, çubuk sprite genişliğiyle orantılı", () => {
    const P = bossPlate({ cx: 200, top: 300, sprW: 53, nameW: 90, nameH: 15, tagW: 0, f: 12, minY: 100 });
    expect(P.y + P.h).toBeLessThanOrEqual(300 - 2);
    expect(P.barW).toBe(Math.round(53 * 0.9));
    expect(P.w).toBeGreaterThanOrEqual(90);
    expect(P.h).toBeLessThan(26); // eski plaka 24 + ad konturu sprite'a biniyordu
    // küçük sprite: çubuk en az 2,5 yazı boyu
    expect(
      bossPlate({ cx: 0, top: 0, sprW: 10, nameW: 40, nameH: 15, tagW: 0, f: 12, minY: -999 }).barW,
    ).toBe(30);
  });

  it('durum etiketi adın yanında, aynı satırda; HUD sınırında kutu HUD altına iner', () => {
    const P = bossPlate({ cx: 200, top: 300, sprW: 53, nameW: 90, nameH: 15, tagW: 60, f: 12, minY: 100 });
    expect(P.tagX).toBeGreaterThanOrEqual(P.nameX + 90);
    expect(P.tagX + 60).toBeLessThanOrEqual(P.x + P.w);
    const Q = bossPlate({ cx: 200, top: 110, sprW: 53, nameW: 90, nameH: 15, tagW: 0, f: 12, minY: 100 });
    expect(Q.y).toBe(100);
  });
});
