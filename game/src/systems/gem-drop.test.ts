import { describe, expect, it } from 'vitest';
import { BAL, type DropCfg } from './balance';
import { GEM_COLOR, dropChance, emptyDrop, gemTier, rollGem } from './gem-drop';
import { Rng } from './rng';

const D = BAL.drop;

describe('T30g gem düşme şansı (parametric-progression §3)', () => {
  it('şans: p0 + pXp·(xp − 1), [0, 1] içinde; bozuk xp 1 sayılır', () => {
    expect(dropChance(1, D)).toBeCloseTo(D.p0, 12);
    expect(dropChance(2, D)).toBeCloseTo(D.p0 + D.pXp, 12);
    expect(dropChance(99, D)).toBe(1);
    expect(dropChance(0, D)).toBeCloseTo(D.p0, 12);
    expect(dropChance(Number.NaN, D)).toBeCloseTo(D.p0, 12);
  });
  it('10 000 sahte ölüm: toplanan + kasa = devrilenlerin toplamı (puan kaybolmaz)', () => {
    const rng = new Rng(7),
      st = emptyDrop();
    let total = 0,
      onGround = 0,
      gems = 0,
      bigs = 0;
    for (let i = 0; i < 10_000; i++) {
      const xp = 1 + (i % 3),
        v = +(xp * (1 + (i % 7) * 0.13)).toFixed(3);
      total += v;
      const carry0 = st.carry,
        g = rollGem(st, v, xp, rng.next(), D);
      if (g) {
        gems++;
        onGround += g.v;
        if (g.big) {
          bigs++;
          expect(carry0).toBeGreaterThanOrEqual(D.bigAt * v); // büyük gem yalnız kasa bigAt·v'yi geçince
          expect(st.carry).toBe(0);
        } else expect(g.v - v).toBeLessThanOrEqual(D.take * v + 1e-9); // normal gem kasadan en çok take·v alır
      }
    }
    expect(onGround + st.carry).toBeCloseTo(total, 6);
    // T30g (Cenk 'Evet, %30 olsun'): bu karışımda (xp 1/2/3 eşit) beklenen düşüş ≈ ortalama şans
    const pMean = (dropChance(1, D) + dropChance(2, D) + dropChance(3, D)) / 3;
    expect(gems / 10_000).toBeCloseTo(pMean, 1);
    expect(bigs).toBeGreaterThan(0); // kasa ara sıra büyük gem olur
    expect(bigs / gems).toBeLessThan(0.05);
  });
  it('düşme şansı ekrandaki gem payının kalanını verir (Cenk 2026-12-13: toplam ~%30; tempo ~%16 + şans ~%17)', () => {
    expect(1 - dropChance(1, D)).toBeGreaterThanOrEqual(0.12);
    expect(1 - dropChance(1, D)).toBeLessThanOrEqual(0.3);
  });
  it('renk kademesi: küçük mavi, orta yeşil, büyük ve kasa gem altın', () => {
    expect(gemTier(1, false, D)).toBe('small');
    expect(gemTier(D.tier.mid, false, D)).toBe('mid');
    expect(gemTier(D.tier.big, false, D)).toBe('big');
    expect(gemTier(1, true, D)).toBe('big');
    expect(gemTier(Number.NaN, false, D)).toBe('small');
    expect(new Set(Object.values(GEM_COLOR)).size).toBe(3);
  });
  it('aynı tohum → aynı düşüş dizisi (seed’li)', () => {
    const run = () => {
      const rng = new Rng(42),
        st = emptyDrop();
      return Array.from({ length: 200 }, () => rollGem(st, 2, 1, rng.next(), D)?.v ?? 0);
    };
    expect(run()).toEqual(run());
  });
  it('kapalıyken (on 0) her ölüm kendi değeriyle düşer, kasa değişmez', () => {
    const off: DropCfg = { ...D, on: 0 },
      st = emptyDrop();
    for (const r of [0, 0.5, 0.99]) expect(rollGem(st, 3, 1, r, off)).toEqual({ v: 3, big: false });
    expect(st.carry).toBe(0);
  });
  it('sınır durumları: zar şansın altındaysa düşer, üstündeyse kasaya; bozuk kasa sıfırlanır', () => {
    const st = emptyDrop();
    expect(rollGem(st, 2, 1, 0.99, D)).toBeNull();
    expect(st.carry).toBe(2);
    expect(rollGem(st, 2, 1, 0, D)).toEqual({ v: 2 + Math.min(2, D.take * 2), big: false });
    st.carry = Number.NaN;
    expect(rollGem(st, 2, 1, 0, D)).toEqual({ v: 2, big: false });
    expect(rollGem(st, 0, 1, 0.99, D)).toEqual({ v: 0, big: false }); // değersiz ölüm kasaya yazılmaz
  });
});
