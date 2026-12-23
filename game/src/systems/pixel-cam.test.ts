import { describe, expect, it } from 'vitest';
import { camZoom, isRotated, roundsVertices, snapDev, snapScroll, stepUp, upScale } from './pixel-cam';

/**
 * Phaser 4.2.1'in WebGL dörtgen hesabı (Camera.preRender görünüm matrisi `translate(o)·scale(z)·translate(-s-o)` +
 * TransformerImage, köşe yuvarlama `Math.round`; installPixelRounding açık): sol kenarın cihaz pikseli.
 */
function quadLeft(gx: number, localX: number, scroll: number, zoom: number, camW: number) {
  const originX = camW * 0.5;
  return Math.round(originX + zoom * (gx + localX - scroll - originX));
}

describe('cihaz pikseli kamera', () => {
  it('snapDev 1/zoom ızgarasına yuvarlar, geçersizde dokunmaz', () => {
    expect(snapDev(10.3, 4)).toBe(10.25);
    expect(snapDev(10.3, 3)).toBeCloseTo(10 + 1 / 3);
    expect(snapDev(NaN, 4)).toBeNaN();
    expect(snapDev(7.7, 0)).toBe(7.7);
  });

  for (const [zoom, camW] of [
    [4, 1206], // iPhone 17 (402 × 3), dokunmatik zoom 4
    [3, 1125], // iPhone SE sınıfı, tek zoom + tek genişlik
    [5, 1179],
    [2, 801],
  ])
    it(`zoom ${zoom}, genişlik ${camW}: kahraman ekranda sabit, dünya 1 cihaz pikseli adımla kayar`, () => {
      const localX = -20.5; // tek genişlikli karenin yarısı: en kötü .5 durumu
      let center: number | null = null;
      let prevDesk: number | null = null;
      let maxStep = 0,
        minStep = Infinity;
      // 37 birim/sn yavaş yürüyüş, 60 kare/sn, 10 sn
      for (let i = 0; i < 600; i++) {
        const px = 1000.37 + (37 * i) / 60;
        const ps = snapDev(px, zoom);
        const scroll = snapScroll(ps - camW * 0.5, camW * 0.5, zoom);
        const c = quadLeft(ps, localX, scroll, zoom, camW);
        if (center === null) center = c;
        expect(c).toBe(center); // titreme yok
        const desk = quadLeft(1100, localX, scroll, zoom, camW); // tam sayı konumlu sabit masa
        if (prevDesk !== null) {
          maxStep = Math.max(maxStep, Math.abs(desk - prevDesk));
          minStep = Math.min(minStep, Math.abs(desk - prevDesk));
        }
        prevDesk = desk;
      }
      // eskiden kare başına 0 ya da zoom cihaz pikseli (tıkırtı); şimdi her kare 37/60 × zoom'a en yakın tam piksel
      expect(maxStep).toBeLessThanOrEqual(Math.ceil((37 / 60) * zoom));
      expect(minStep).toBeGreaterThanOrEqual(Math.floor((37 / 60) * zoom));
      expect(minStep).toBeGreaterThan(0);
    });

  it('snapScroll kendi çıktısına uygulanınca değişmez (takipsiz kamera kaymaz)', () => {
    for (const [o, z] of [
      [602.5, 3],
      [589.5, 5],
      [603, 4],
    ]) {
      let s = snapScroll(123.456, o, z);
      const s0 = s;
      for (let i = 0; i < 100; i++) s = snapScroll(s, o, z);
      expect(s).toBeCloseTo(s0, 9);
    }
  });

  it('köşe yuvarlama (v4): roundPixels + tam sayı zoom; dönen nesne yuvarlanmaz', () => {
    expect(roundsVertices(true, 4, 4, false, false)).toBe(true); // zoom'lu dünya/arayüz: v4 safeAuto burada false
    expect(roundsVertices(true, 3, 3, false, true)).toBe(false); // dönen mermi/damga
    expect(roundsVertices(true, 1, 1, true, true)).toBe(true); // yalnız öteleme: Phaser'ın kendi kuralı
    expect(roundsVertices(true, 2.5, 2.5, false, false)).toBe(false); // tam sayı olmayan arayüz ölçeği
    expect(roundsVertices(true, 2.5, 2.5, false, false, true)).toBe(true); // dünya kamerası: yarım basamak ızgarada
    expect(roundsVertices(true, 2.3, 2.3, false, false, true)).toBe(false);
    expect(roundsVertices(true, 4, 3, false, false)).toBe(false);
    expect(roundsVertices(false, 4, 4, true, false)).toBe(false);
    expect(isRotated({ vertexRoundMode: 'safeAuto', rotation: 0 })).toBe(false);
    expect(isRotated({ vertexRoundMode: 'safeAuto', rotation: 0.1 })).toBe(true);
    expect(
      isRotated({
        vertexRoundMode: 'safeAuto',
        rotation: 0,
        parentContainer: { parentContainer: { rotation: -0.2 } },
      }),
    ).toBe(true);
  });

  it('camZoom: kamerasız (test) sahnede 0, snapDev konumu değiştirmez', () => {
    expect(camZoom({ cameras: { main: { zoom: 4 } } })).toBe(4);
    expect(camZoom({})).toBe(0);
    expect(snapDev(12.34, camZoom({}))).toBe(12.34);
  });
});

describe('FB7 bir basamak iri (stepUp, upScale)', () => {
  it('stepUp: bir sonraki tam sayı adım, en az +1, büyük ızgarada ~%25', () => {
    expect([1, 2, 3, 4, 5, 6, 8].map(stepUp)).toEqual([2, 3, 4, 5, 6, 8, 10]);
    expect(stepUp(NaN)).toBe(1);
    expect(stepUp(0)).toBe(1);
  });
  it('upScale: büyümüş sanat pikseli bütün cihaz pikseli; zoom 1 değişmez, en çok 1,5', () => {
    for (const z of [2, 3, 4, 5, 6, 8]) {
      const s = upScale(z);
      expect(Number.isInteger(s * z)).toBe(true);
      expect(s).toBeGreaterThan(1);
      expect(s).toBeLessThanOrEqual(1.5);
      // tam sayı sprite ölçeği (kıvılcım sc 1–3) de tam cihaz pikseline düşer
      for (const sc of [1, 2, 3]) expect(Number.isInteger(sc * s * z)).toBe(true);
    }
    expect(upScale(4)).toBe(1.25); // telefon
    expect(upScale(1)).toBe(1);
    expect(upScale(2.5)).toBe(1.2); // yarım basamak: vurgu bir üst tam piksele (3)
    expect(upScale(2.3)).toBe(1.25);
    expect(upScale(0)).toBe(1);
    expect(upScale(NaN)).toBe(1);
  });
});
