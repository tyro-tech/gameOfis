import { describe, expect, it } from 'vitest';
import { HOLD_S, NEAR_KEEP, pickBossTarget, type BossLike } from './boss-target';

const b = (x: number, y = 0, o: Partial<BossLike> = {}): BossLike => ({ x, y, hp: 100, ...o });

describe('pickBossTarget', () => {
  it('boss yoksa boş, tek boss her zaman o (eski davranış)', () => {
    expect(pickBossTarget([], undefined, undefined, 0, 0, 0)).toBeUndefined();
    const a = b(500);
    expect(pickBossTarget([a], undefined, undefined, 0, 0, 0)).toBe(a);
    // tek boss: başka bir boss'a vurulmuş olsa da (ölmüş) yine o
    const dead = b(10, 0, { dead: true, hitAt: 5 });
    expect(pickBossTarget([a, dead], dead, dead, 5, 0, 0)).toBe(a);
  });

  it('son vurulan boss gösterilir', () => {
    const a = b(50),
      c = b(400, 0, { hitAt: 3 });
    expect(pickBossTarget([a, c], c, undefined, 3, 0, 0)).toBe(c);
    expect(pickBossTarget([a, c], c, a, 3, 0, 0)).toBe(c); // a hiç vurulmadı: hemen geçer
  });

  it('hiç vurulmadıysa en yakın yaşayan', () => {
    const a = b(300),
      c = b(-100),
      d = b(0, 250);
    expect(pickBossTarget([a, c, d], undefined, undefined, 0, 0, 0)).toBe(c);
  });

  it('son vurulan öldüyse en yakın yaşayan', () => {
    const killed = b(10, 0, { hp: 0, dead: true, hitAt: 9 }),
      far = b(600, 0, { hitAt: 2 }),
      near = b(120);
    expect(pickBossTarget([killed, far, near], killed, killed, 9, 0, 0)).toBe(near);
    // hp ≤ 0 ama dead bayrağı henüz yok: yine ölü sayılır
    const dying = b(5, 0, { hp: -3, hitAt: 9 });
    expect(pickBossTarget([dying, far, near], dying, dying, 9, 0, 0)).toBe(near);
  });

  it('zıplamaz: gösterilen boss yakında vurulduysa yeni isabet hemen çalmaz', () => {
    const a = b(50, 0, { hitAt: 10 }),
      c = b(80, 0, { hitAt: 10.1 });
    // alan silahı iki boss'a birden: çubuk a'da kalır
    expect(pickBossTarget([a, c], c, a, 10.1, 0, 0)).toBe(a);
    // a artık vurulmuyor, c vurulmaya devam ediyor: HOLD_S sonra c'ye geçer
    c.hitAt = 10 + HOLD_S + 0.05;
    expect(pickBossTarget([a, c], c, a, c.hitAt, 0, 0)).toBe(c);
  });

  it('en yakına göre seçimde histerezis: yakınlık farkı küçükse yerinde kalır', () => {
    const a = b(100),
      c = b(-95);
    expect(pickBossTarget([a, c], undefined, a, 0, 0, 0)).toBe(a); // 95 vs 100: kal
    const far = b(100 * NEAR_KEEP + 30);
    expect(pickBossTarget([far, c], undefined, far, 0, 0, 0)).toBe(c); // belirgin yakın: geç
  });

  it('NaN konumlu ya da ölü önceki hedef güvenle atlanır', () => {
    const bad = b(NaN),
      a = b(40);
    expect(pickBossTarget([bad, a], bad, bad, 1, 0, 0)).toBe(a);
    expect(pickBossTarget([bad], undefined, undefined, 1, 0, 0)).toBeUndefined();
  });
});
