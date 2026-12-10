import { describe, expect, it } from 'vitest';
import { TIP_GAP, tipMode, tipPlace } from './tip-place';

const W = 1366,
  H = 768;

describe('F6I bilgi balonu yeri (tipPlace)', () => {
  it('altta ortalı; ekrana sığmazsa üstte', () => {
    const a = { x: 600, y: 16, w: 80, h: 56 };
    const p = tipPlace(a, 200, 60, W, H);
    expect(p.y).toBe(16 + 56 + TIP_GAP);
    expect(p.x + 100).toBe(640);
    const low = tipPlace({ x: 600, y: 700, w: 80, h: 56 }, 200, 60, W, H);
    expect(low.y + 60).toBeLessThanOrEqual(700);
  });
  it('sağda; sığmazsa altta; her durumda ekranda', () => {
    const r = tipPlace({ x: 16, y: 120, w: 200, h: 22 }, 260, 50, W, H, 'right');
    expect(r.x).toBe(16 + 200 + TIP_GAP);
    expect(r.y).toBe(120);
    const edge = tipPlace({ x: 1300, y: 16, w: 60, h: 56 }, 260, 50, W, H, 'right');
    expect(edge.x + 260).toBeLessThanOrEqual(W - 4);
    for (const s of ['below', 'right', 'above'] as const) {
      const q = tipPlace({ x: -50, y: -50, w: 10, h: 10 }, 260, 80, 375, 667, s);
      expect(q.x).toBeGreaterThanOrEqual(4);
      expect(q.y).toBeGreaterThanOrEqual(4);
      expect(q.x + 260).toBeLessThanOrEqual(375 - 4);
    }
  });
});

describe('F6I tetik (tipMode)', () => {
  it('fareli cihazda üstüne gelince; dokunmada basılı tutunca', () => {
    expect(tipMode('mouse', false, true)).toBe('hover');
    expect(tipMode('touch', true, false)).toBe('hold');
    expect(tipMode('mouse', true, true)).toBe('hold');
  });
  it('hover medyası yoksa ya da girdi dokunmaysa fare olayı balon açmaz', () => {
    expect(tipMode('mouse', false, false)).toBeNull();
    expect(tipMode('touch', false, true)).toBeNull();
  });
});
