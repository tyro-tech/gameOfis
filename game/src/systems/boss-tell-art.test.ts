import { describe, expect, it } from 'vitest';
import { BOSS_ATK } from '../data';
import { pxDef, pxDur, PXFX } from '../art/pxfx';
import { attacksOf, ringAngles, teleS, TAU } from './boss-attacks';
import {
  aimDashes,
  BAND_AFTER,
  bandFrame,
  bandTiles,
  dirFrame,
  laneArrows,
  leadTellOf,
  ringRot,
  ringTellOf,
  spritePoint,
  summonMarkOf,
  tellIdx,
  zoneArt,
} from './boss-tell-art';

/** T8b boss saldırı görselleri: saf kurallar (yalnız görsel; zamanlama/alan bosses.ts + boss-attacks.json). */
describe('boss-tell-art (T8b)', () => {
  it('uyarı şeridi uyarı süresince oynar: u 0 → ilk kare, u → 1 son kare, NaN 0', () => {
    for (const px of ['lead_tell', 'm55_rush_tell', 'kuyruk_portion_tell', 'summon_mark_gold'] as const) {
      const n = pxDef(px).frames;
      expect(tellIdx(px, 0)).toBe(0);
      expect(tellIdx(px, 0.999)).toBe(n - 1);
      expect(tellIdx(px, 1)).toBe(n - 1);
      expect(tellIdx(px, 5)).toBe(n - 1);
      expect(tellIdx(px, NaN)).toBe(0);
      expect(tellIdx(px, -1)).toBe(0);
    }
  });

  it('her boss saldırısının uyarısı veri tele süresiyle aynı uzunlukta şeride bağlı (fps ±1 kare)', () => {
    const near = (px: keyof typeof PXFX, tele: number) =>
      expect(Math.abs(pxDur(px) - tele), `${px} ${pxDur(px)} ↔ ${tele}`).toBeLessThanOrEqual(
        1 / pxDef(px).fps + 1e-9,
      );
    for (const type of ['kuyruk', 'can', 'bedo', 'gm', 'm55']) {
      for (const d of attacksOf(BOSS_ATK, type, true, true)) {
        if (d.shape === 'retinue') near(leadTellOf(type), teleS(d));
        if (d.shape === 'summon') near(summonMarkOf(type), teleS(d));
        if (d.shape === 'ring') near(ringTellOf(type)!, teleS(d));
        if (d.shape === 'zone') near(zoneArt(type, d.id)!.tell, teleS(d));
      }
    }
  });

  it('boss başına renk: öncü halka ve çağırma yarığı', () => {
    expect(leadTellOf('kuyruk')).toBe('lead_tell_kuyruk');
    expect(leadTellOf('can')).toBe('lead_tell_can');
    expect(leadTellOf('board')).toBe('lead_tell');
    expect(summonMarkOf('bedo')).toBe('summon_mark_cyan');
    expect(summonMarkOf('m55')).toBe('summon_mark_orange');
    expect(summonMarkOf('gm')).toBe('summon_mark_gold');
    expect(ringTellOf('kuyruk')).toBeNull();
    expect(zoneArt('kuyruk', 'portion')?.ground).toBe(false);
    expect(zoneArt('m55', 'rush')?.ground).toBe(true);
    expect(zoneArt('can', 'x')).toBeNull();
  });

  it('halka şeridi mermi açılarıyla örtüşür (düğüm 0 doğu, döndürme = faz mod adım)', () => {
    for (const [n, ph] of [
      [10, 0],
      [10, 3.7],
      [12, 0],
      [10, -2.2],
    ] as const) {
      const r = ringRot(ph, n),
        want = ringAngles(n, ph);
      expect(r >= 0 && r < TAU / n).toBe(true);
      // şeridin düğümleri k × adım + r: her mermi açısı bir düğüme denk
      for (const a of want) {
        const k = (a - r) / (TAU / n);
        expect(Math.abs(k - Math.round(k)), `${n} ${ph}`).toBeLessThan(1e-9);
      }
    }
    expect(ringRot(NaN, 10)).toBe(0);
  });

  it('8 yön karesi: 0 doğu, saat yönünde (ekran y aşağı)', () => {
    expect(dirFrame(1, 0)).toBe(0);
    expect(dirFrame(1, 1)).toBe(1);
    expect(dirFrame(0, 1)).toBe(2);
    expect(dirFrame(-1, 0)).toBe(4);
    expect(dirFrame(0, -1)).toBe(6);
    expect(dirFrame(0.7, -0.7)).toBe(7);
    expect(dirFrame(NaN, 0)).toBe(0);
  });

  it('atılma okları: 12 px aralık, şerit içinde, tele boyunca uca kayar', () => {
    const a0 = laneArrows(100, 0),
      a1 = laneArrows(100, 0.25);
    expect(a0.length).toBeGreaterThan(5);
    for (const d of [...a0, ...a1]) expect(d > 0 && d <= 100).toBe(true);
    for (let i = 1; i < a0.length; i++) expect(a0[i] - a0[i - 1]).toBeCloseTo(12);
    expect(a1[0]).toBeGreaterThan(a0[0]); // kayar
    expect(laneArrows(0, 0.5)).toEqual([]);
    expect(laneArrows(NaN, 0.5)).toEqual([]);
  });

  it('bant: erken seyrek, son %40 ve vuruşta sık dama; vuruştan sonra iki kare', () => {
    expect(bandFrame(0, 0)).toBe(0);
    expect(bandFrame(0, 0.59)).toBeLessThan(4);
    expect(bandFrame(0, 0.6)).toBeGreaterThanOrEqual(4);
    expect(bandFrame(0, 0.1, true)).toBeGreaterThanOrEqual(4);
    expect(bandFrame(NaN, 0)).toBe(0);
    expect(BAND_AFTER).toBeCloseTo(2 / 12);
    const ts = bandTiles(-37, 220);
    expect(ts[0]).toBeLessThanOrEqual(-37);
    expect(ts[ts.length - 1] + 16).toBeGreaterThanOrEqual(-37 + 220);
    for (const y of ts) expect(Math.abs(y % 16)).toBe(0); // dünyaya sabit ızgara
    expect(bandTiles(NaN, 100)).toEqual([]);
  });

  it('sprite noktası: aynalama çizim orijini etrafında', () => {
    expect(spritePoint(100, 200, 10, 20, 2, false, 45, 3)).toEqual([100 + 35.5 * 2, 200 - 16.5 * 2]);
    expect(spritePoint(100, 200, 10, 20, 2, true, 45, 3)).toEqual([100 - 35.5 * 2, 200 - 16.5 * 2]);
  });

  it('nişan kesikleri: dışa dolar, çizgi boyunu aşmaz', () => {
    const a = aimDashes(70, 0.3),
      b = aimDashes(70, 1);
    expect(b.length).toBeGreaterThan(a.length);
    for (const [d0, d1] of b) expect(d0 < d1 && d1 <= 70).toBe(true);
    expect(aimDashes(0, 1)).toEqual([]);
  });
});
