import { describe, expect, it } from 'vitest';
import BOSSC from '../data/bossc.json';
import { bossHex } from '../data';
import { BB_FX, GhostTrail, INK, barPx, mix, notchXs, rageLit, tagText } from './boss-bar-fx';

const F = 1000 / 60;
/** n kare ilerlet (her kare aynı can) */
const run = (t: GhostTrail, k: number, n: number, calm = false) => {
  let v = t.step(k, F, calm);
  for (let i = 1; i < n; i++) v = t.step(k, F, calm);
  return v;
};

describe('F5V boss çubuğu kayıp can izi', () => {
  it('hasarda önce beyaz parlama, iz bekler, sonra erir; dolgu hemen düşer', () => {
    const t = new GhostTrail();
    t.reset(1);
    let v = t.step(0.8, F, false);
    expect(v.fill).toBe(0.8);
    expect(v.ghost).toBe(1);
    expect(v.flash).toBe(1); // kaybedilen dilim beyaz
    v = run(t, 0.8, Math.ceil(BB_FX.flashMs / F) + 1);
    expect(v.flash).toBe(0.8); // parlama bitti
    expect(v.ghost).toBe(1); // iz hâlâ bekliyor (kırmızımsı)
    v = run(t, 0.8, Math.ceil((BB_FX.holdMs - BB_FX.flashMs) / F) + 2);
    expect(v.ghost).toBeLessThan(1);
    expect(v.ghost).toBeGreaterThan(0.8);
    v = run(t, 0.8, 120); // 2 sn
    expect(v.ghost).toBe(0.8);
  });
  it('sürekli isabette iz bekleyip donmaz: erir ama dolgunun gerisinde kalır', () => {
    const t = new GhostTrail();
    t.reset(1);
    let k = 1,
      v = t.step(k, F, false);
    for (let i = 0; i < 180; i++) {
      k -= 0.002;
      v = t.step(k, F, false);
    }
    expect(v.ghost).toBeGreaterThan(v.fill);
    expect(v.ghost).toBeLessThan(1 - 0.1);
    expect(v.flash).toBeGreaterThanOrEqual(v.fill);
    expect(v.flash).toBeLessThanOrEqual(v.ghost);
  });
  it('iyileşmede iz dolguyla birlikte; yeni boss izsiz başlar', () => {
    const t = new GhostTrail();
    t.reset(0.5);
    const v = t.step(0.7, F, false);
    expect(v).toEqual({ fill: 0.7, ghost: 0.7, flash: 0.7 });
    t.step(0.2, F, false);
    t.reset(1);
    expect(t.step(1, F, false)).toEqual({ fill: 1, ghost: 1, flash: 1 });
  });
  it('azaltılmış harekette iz ve parlama yok; nabız yok', () => {
    const t = new GhostTrail();
    t.reset(1);
    expect(t.step(0.6, F, true)).toEqual({ fill: 0.6, ghost: 0.6, flash: 0.6 });
    for (let ms = 0; ms < 2000; ms += 50) expect(rageLit(ms, true)).toBe(false);
  });
  it('sınır durumları: NaN, negatif, büyük dt, 0 can', () => {
    const t = new GhostTrail();
    t.reset(1);
    for (const v of [t.step(NaN, F, false), t.step(0.5, 1e9, false), t.step(-1, NaN, false)]) {
      for (const x of [v.fill, v.ghost, v.flash]) {
        expect(Number.isFinite(x)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
      }
    }
    expect(barPx(200, 0)).toBe(0);
    expect(barPx(200, 0.001)).toBe(1);
    expect(barPx(200, 1)).toBe(200);
  });
  it('öfke nabzı iki kademe, ≤ 3 yanıp sönme/sn (WCAG 2.3.1)', () => {
    const seen = new Set<boolean>();
    let flips = 0,
      prev = rageLit(0, false);
    for (let ms = 0; ms < 1000; ms += 5) {
      const l = rageLit(ms, false);
      seen.add(l);
      if (l !== prev) flips++;
      prev = l;
    }
    expect(seen.size).toBe(2);
    expect(flips / 2).toBeLessThanOrEqual(3);
  });
  it('çentikler %50 ve %25, tam sayı; süre etiketi ayrışır', () => {
    expect(notchXs(201)).toEqual([101, 50]);
    expect(notchXs(300)).toEqual([150, 75]);
    expect(tagText(' · 1:15')).toBe('1:15');
    expect(tagText('')).toBe('');
  });
  it('plaka yazısı (mürekkep) her boss renginde ≥ 4,5:1; karışım tam sayı', () => {
    const lum = (n: number) => {
      const [r, g, b] = [16, 8, 0].map((s) => {
        const c = ((n >> s) & 255) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: number, b: number) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    // Sizi Ararız (ADR 0022) boss listesinde değil ama aynı çubukta, aynı okunurluk
    for (const [id, hex] of [...Object.entries(BOSSC as Record<string, string>), ['sizi', bossHex('sizi')]]) {
      const c = parseInt(hex.slice(1), 16);
      expect(ratio(c, INK), id).toBeGreaterThanOrEqual(4.5);
      // öfke nabzının açık kademesi de
      expect(ratio(mix(c, 0xffffff, 0.45), INK), `${id} nabız`).toBeGreaterThanOrEqual(4.5);
    }
    expect(mix(0x000000, 0xffffff, 0.5)).toBe(0x808080);
  });
});
