import { describe, expect, it } from 'vitest';
import { camZoom, snapDev, snapScroll } from './pixel-cam';

/**
 * Phaser'ın WebGL dörtgen hesabı (Camera.preRender + MultiPipeline.batchSprite + TransformMatrix.setQuad,
 * renderRoundPixels açık): sol kenarın cihaz pikseli.
 */
function quadLeft(gx: number, localX: number, scroll: number, zoom: number, camW: number) {
  const originX = camW * 0.5,
    e = Math.floor(originX + 0.5) - originX * zoom;
  return Math.floor(zoom * (gx - scroll + localX) + e + 0.5);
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

  it('camZoom: kamerasız (test) sahnede 0, snapDev konumu değiştirmez', () => {
    expect(camZoom({ cameras: { main: { zoom: 4 } } })).toBe(4);
    expect(camZoom({})).toBe(0);
    expect(snapDev(12.34, camZoom({}))).toBe(12.34);
  });
});
