import { describe, expect, it } from 'vitest';
import {
  EDGE_CALM,
  EDGE_MAX,
  HP_TRAIL_MS,
  LOW_HP,
  LVL_FADE_MS,
  LVL_MOMENT_MS,
  TICK_MS,
  XP_EASE_MS,
  approach,
  lowEdge,
  lvlPlan,
  lvlPulse,
  lvlRing,
  newTrail,
  tickAlpha,
  trailStep,
} from './hud-juice';

describe('terfi anı (T7)', () => {
  it('yalnız gerçek oyunda ve ekranda kart yokken: 180 ms an + 120 ms giriş', () => {
    expect(lvlPlan(true, true)).toEqual({ wait: LVL_MOMENT_MS, fade: LVL_FADE_MS });
    expect(LVL_MOMENT_MS).toBe(180);
    expect(LVL_FADE_MS).toBe(120);
    // elle adımlı kip (test/bot) ve kart zaten açıkken (yeniden çekim, Danışman) zincir yok: hemen
    expect(lvlPlan(false, true)).toEqual({ wait: 0, fade: 0 });
    expect(lvlPlan(true, false)).toEqual({ wait: 0, fade: 0 });
  });
  it('halka büyür, tam sayı yarıçap, söner; an bitince yok', () => {
    let last = 0;
    for (let t = 0; t < LVL_MOMENT_MS; t += 16) {
      const r = lvlRing(t)!;
      expect(Number.isInteger(r.r)).toBe(true);
      expect(r.r).toBeGreaterThanOrEqual(last);
      expect(r.alpha).toBeGreaterThan(0);
      expect(r.alpha).toBeLessThanOrEqual(1);
      last = r.r;
    }
    expect(lvlRing(LVL_MOMENT_MS)).toBeNull();
    expect(lvlRing(NaN)).not.toBeNull(); // NaN = ilk kare
    // T20: an hiç başlamadı (now − (−∞) = +∞): halka yok (eskiden sol üst köşede (0, 0) sürekli çiziliyordu)
    expect(lvlRing(Infinity)).toBeNull();
    expect(lvlRing(0 - -Infinity)).toBeNull();
  });
  it('XP nabzı 0 → 1 → 0, an dışında 0', () => {
    expect(lvlPulse(0)).toBe(0);
    expect(lvlPulse(LVL_MOMENT_MS * 0.25)).toBeCloseTo(1);
    expect(lvlPulse(LVL_MOMENT_MS - 1)).toBeLessThan(0.05);
    expect(lvlPulse(LVL_MOMENT_MS)).toBe(0);
    expect(lvlPulse(-Infinity)).toBe(0);
    expect(lvlPulse(Infinity)).toBe(0);
  });
});

describe('XP çubuğu yumuşatma', () => {
  it('~100 ms içinde hedefe oturur (60 fps), aşmaz', () => {
    let v = 0.2;
    for (let t = 0; t < XP_EASE_MS + 40; t += 1000 / 60) {
      const n = approach(v, 0.6, 1000 / 60);
      expect(n).toBeGreaterThanOrEqual(v);
      expect(n).toBeLessThanOrEqual(0.6);
      v = n;
    }
    expect(v).toBe(0.6);
  });
  it('yavaş makinede (tek büyük adım) de aşmaz; düşüşte hemen iner; NaN güvenli', () => {
    expect(approach(0.1, 0.5, 500)).toBeLessThanOrEqual(0.5);
    expect(approach(0.1, 0.5, 500)).toBeGreaterThan(0.49);
    expect(approach(0.9, 0.05, 16)).toBe(0.05);
    expect(approach(NaN, 0.3, 16)).toBeGreaterThan(0);
    expect(approach(0.3, NaN, 16)).toBe(0);
    expect(approach(0.3, 2, 1e6)).toBe(1);
  });
  it('uç parlaması 120 ms söner', () => {
    expect(tickAlpha(0)).toBe(1);
    expect(tickAlpha(TICK_MS / 2)).toBeCloseTo(0.5);
    expect(tickAlpha(TICK_MS)).toBe(0);
    expect(tickAlpha(Infinity)).toBe(0);
    expect(tickAlpha(NaN)).toBe(0);
    expect(tickAlpha(-5)).toBe(0);
  });
});

describe('can kayıp şeridi', () => {
  it('darbede eski boyda kalır, 300 ms sonra cana oturur', () => {
    const s = newTrail(1);
    expect(trailStep(s, 0.6, 16)).toBeGreaterThan(0.6);
    let t = 16,
      prev = 1;
    while (t < HP_TRAIL_MS) {
      const v = trailStep(s, 0.6, 16);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
      t += 16;
    }
    expect(trailStep(s, 0.6, 16)).toBe(0.6);
  });
  it('yeni darbe süreyi baştan kurar; iyileşmede hemen; NaN güvenli', () => {
    const s = newTrail(1);
    trailStep(s, 0.8, 16);
    trailStep(s, 0.8, 200);
    trailStep(s, 0.5, 16); // ikinci darbe
    expect(s.left).toBeGreaterThan(HP_TRAIL_MS - 20);
    expect(trailStep(s, 0.9, 16)).toBe(0.9);
    const v = trailStep(s, NaN, 16); // NaN can = 0: şerit iner, NaN olmaz
    expect(s.hp).toBe(0);
    expect(Number.isFinite(v)).toBe(true);
  });
});

describe('az can kenarı', () => {
  it('eşik altında nabız ≤ 0,35, üstünde ve ölüde 0', () => {
    for (let t = 0; t < 2000; t += 7) {
      const a = lowEdge(0.2, t, false);
      expect(a).toBeGreaterThan(0);
      expect(a).toBeLessThanOrEqual(EDGE_MAX);
    }
    expect(lowEdge(LOW_HP, 0, false)).toBe(0);
    expect(lowEdge(0.9, 0, false)).toBe(0);
    expect(lowEdge(0, 0, false)).toBe(0);
    expect(lowEdge(NaN, 0, false)).toBe(0);
  });
  it('hareketi azalt: sabit kenar, nabız yok', () => {
    expect(lowEdge(0.1, 0, true)).toBe(EDGE_CALM);
    expect(lowEdge(0.1, 450, true)).toBe(EDGE_CALM);
    expect(EDGE_CALM).toBeLessThanOrEqual(EDGE_MAX);
  });
});
