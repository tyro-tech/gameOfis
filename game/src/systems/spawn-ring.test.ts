import { describe, expect, it } from 'vitest';
import { EDGE_PAD, spawnDist } from './spawn-ring';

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
