import { describe, expect, it } from 'vitest';
import { EDGE_PAD, edgeDist, openDist, spawnDist } from './spawn-ring';
import { BAL } from './balance';

describe('doğuş uzaklığı (FB4)', () => {
  it('dikey görüş: eski halka (köşegen/2 + 24), açıdan bağımsız', () => {
    const r = Math.hypot(301.5, 655.5) / 2 + 24;
    for (const a of [0, 0.7, Math.PI / 2, 2, Math.PI, 4.5])
      expect(spawnDist(301.5, 655.5, a)).toBeCloseTo(r, 9);
  });
  it('yatay görüş: her açıda görüş kutusunun dışında, kenara EDGE_PAD', () => {
    const w = 960,
      h = 540;
    for (let i = 0; i < 360; i++) {
      const a = (i / 360) * Math.PI * 2,
        d = spawnDist(w, h, a),
        x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      // her açıda görüş kutusunun tam EDGE_PAD dışında (köşede de)
      const out = Math.max(Math.abs(x) - w / 2, Math.abs(y) - h / 2);
      expect(out).toBeCloseTo(EDGE_PAD, 6);
    }
    expect(spawnDist(w, h, 0)).toBe(w / 2 + EDGE_PAD);
    expect(spawnDist(w, h, Math.PI / 2)).toBeCloseTo(h / 2 + EDGE_PAD, 9);
  });
  it('1080p (960×540) ortalama uzaklık telefona yakın (±%25), köşegen halkasından belirgin kısa', () => {
    const N = 3600;
    let pc = 0,
      ph = 0;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      pc += spawnDist(960, 540, a) / N;
      ph += spawnDist(301.5, 655.5, a) / N;
    }
    expect(pc / ph).toBeGreaterThan(0.95);
    expect(pc / ph).toBeLessThan(1.25);
    expect(pc).toBeLessThan(Math.hypot(960, 540) / 2 + 24 - 80);
  });
});

describe('açılış seyreği (H3)', () => {
  const O = BAL.enemy.opening;
  it('telefon (268×583) ve PC (960×540): her açıda görüş kutusunun içinde, oyuncuya yakın değil', () => {
    for (const [w, h] of [
      [268, 583],
      [960, 540],
    ]) {
      for (let i = 0; i < 360; i++) {
        const a = (i / 360) * Math.PI * 2,
          d = openDist(w, h, a, O.inset, O.vy),
          x = Math.abs(Math.cos(a) * d),
          y = Math.abs(Math.sin(a) * d);
        expect(x).toBeLessThanOrEqual(w / 2 - O.inset + 1e-6);
        expect(y).toBeLessThanOrEqual((h / 2) * O.vy + 1e-6);
        expect(d).toBeGreaterThanOrEqual(100); // en az ~6 sn yürüme (zombi ~17 birim/sn × spd)
      }
    }
  });
  it('açık ve erken: ilk zombi mesainin ilk 2 sn içinde', () => {
    expect(O.n).toBeGreaterThan(0);
    expect(O.at).toBeLessThan(2);
  });
});

describe('T7 edgeDist (görüş kenarı doğuşu)', () => {
  it('telefonda yanda kutunun yarı genişliği + pay, dikeyde yarı yükseklik + pay; halkadan yakın', () => {
    const w = 196,
      h = 426;
    expect(edgeDist(w, h, 0, 20)).toBeCloseTo(118, 6);
    expect(edgeDist(w, h, Math.PI / 2, 20)).toBeCloseTo(233, 6);
    expect(edgeDist(w, h, 0, 20)).toBeLessThan(spawnDist(w, h, 0));
    // köşede kutu dışında kalır
    const a = Math.atan2(h, w),
      d = edgeDist(w, h, a, 20);
    expect(
      Math.abs(Math.cos(a) * d) >= w / 2 + 20 - 1e-6 || Math.abs(Math.sin(a) * d) >= h / 2 + 20 - 1e-6,
    ).toBe(true);
    expect(Number.isFinite(edgeDist(NaN, h, 0, 20))).toBe(true);
  });
});
