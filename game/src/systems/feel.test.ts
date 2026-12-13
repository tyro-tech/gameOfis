import { describe, expect, it } from 'vitest';
import {
  GEM_POP_MS,
  Gate,
  HURT_FLASH_FRAMES,
  HURT_GAP_MS,
  HeroFeel,
  HurtFlash,
  PICK_CHAIN_MS,
  PICK_STEP_MAX,
  POP_MAX,
  gemPop,
  pickStep,
  type PopObj,
} from './feel';

describe('hasar flaşı (T7)', () => {
  it('2 çizim karesi kırmızı, sonra normal', () => {
    const h = new HurtFlash();
    h.hit(0);
    const fr = Array.from({ length: 4 }, () => h.frame());
    expect(fr).toEqual([true, true, false, false]);
    expect(HURT_FLASH_FRAMES).toBe(2);
  });
  it('sürekli temas hasarında saniyede ≤ 3 flaş (WCAG 2.3.1)', () => {
    const h = new HurtFlash();
    let flashes = 0;
    for (let t = 0; t < 1000; t += 1000 / 60) {
      h.hit(t); // her adımda temas
      if (h.frame()) flashes++;
    }
    expect(flashes / HURT_FLASH_FRAMES).toBeLessThanOrEqual(3);
    expect(HURT_GAP_MS).toBeGreaterThanOrEqual(334);
  });
  it('kapı NaN zamanı reddeder', () => {
    const g = new Gate(100);
    expect(g.fire(NaN)).toBe(false);
    expect(g.fire(0)).toBe(true);
    expect(g.fire(50)).toBe(false);
    expect(g.fire(100)).toBe(true);
  });
});

describe('gem pop', () => {
  it('80 ms, tam sayı ölçek, sonra yok', () => {
    expect(gemPop(0)).toEqual({ scale: 2, alpha: 1 });
    expect(gemPop(GEM_POP_MS - 1)!.scale).toBe(1);
    expect(gemPop(GEM_POP_MS)).toBeNull();
    expect(gemPop(NaN)).toEqual({ scale: 2, alpha: 1 });
    for (let t = 0; t < GEM_POP_MS; t += 5) expect(Number.isInteger(gemPop(t)!.scale)).toBe(true);
  });
  const fake = () => {
    const o = { active: true, scale: 1, alpha: 1, destroyed: 0 } as PopObj & {
      scale: number;
      alpha: number;
      destroyed: number;
    };
    o.setScale = (s: number) => (o.scale = s);
    o.setAlpha = (a: number) => (o.alpha = a);
    o.destroy = () => {
      o.destroyed++;
      o.active = false;
    };
    return o;
  };
  it('pop biter ve nesne bir kez yok edilir; tavan dolunca en eski silinir; ölü nesne atlanır', () => {
    const f = new HeroFeel(),
      a = fake();
    f.pop(a, 0);
    expect(a.scale).toBe(2);
    f.tickPops(50);
    expect(a.alpha).toBe(0.5);
    f.tickPops(100);
    expect(a.destroyed).toBe(1);
    expect(f.popCount).toBe(0);
    const many = Array.from({ length: POP_MAX + 5 }, fake);
    for (const o of many) f.pop(o, 0);
    expect(f.popCount).toBe(POP_MAX);
    expect(many.slice(0, 5).every((o) => o.destroyed === 1)).toBe(true);
    const dead = fake();
    dead.active = false;
    f.pop(dead, 0);
    expect(f.popCount).toBe(POP_MAX);
    many[10].destroy();
    f.tickPops(10); // başkası yok ettiyse (sahne kapanışı) ikinci kez yok edilmez
    expect(many[10].destroyed).toBe(1);
    f.tickPops(1000);
    expect(many.every((o) => o.destroyed === 1)).toBe(true);
  });
});

describe('toplama perdesi', () => {
  it('art arda yükselir, tavanda kalır, ara verince baştan', () => {
    let s = 0;
    for (let i = 0; i < 20; i++) s = pickStep(s, 100);
    expect(s).toBe(PICK_STEP_MAX);
    expect(pickStep(5, PICK_CHAIN_MS + 1)).toBe(0);
    expect(pickStep(5, Infinity)).toBe(0);
    expect(pickStep(5, NaN)).toBe(0);
    expect(pickStep(0, 50)).toBe(1);
  });
});
