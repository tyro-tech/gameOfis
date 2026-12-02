import { describe, expect, it } from 'vitest';
import { F2_HINT_IDS, F2_NEUTRAL, HINT, HintQueue, f2Hint, flagOf, hintMs, hintSeen } from './hints';

describe('hintMs', () => {
  it('3,2 sn + (harf − 30) × 40 ms, 2,8–4,5 sn', () => {
    expect(hintMs('x'.repeat(30))).toBe(3200);
    expect(hintMs('x'.repeat(40))).toBe(3600);
    expect(hintMs('x')).toBe(2800);
    expect(hintMs('x'.repeat(200))).toBe(4500);
  });
});

describe('bayraklar', () => {
  it('ultiReady eski "ulti" bayrağını kullanır', () => {
    expect(flagOf('ultiReady')).toBe('ulti');
    expect(hintSeen(['ulti'], 'ultiReady')).toBe(true);
    expect(hintSeen(undefined, 'curse')).toBe(false);
  });
});

describe('HintQueue', () => {
  const run = (q: HintQueue, ms: number, blocked = false, step = 50) => {
    const flags: string[] = [];
    let last = q.tick(0, blocked);
    for (let t = 0; t < ms; t += step) {
      last = q.tick(step, blocked);
      if (last.flag) flags.push(last.flag);
    }
    return { last, flags };
  };

  it('tek kimlik bir kez, en çok 3 bekleyen', () => {
    const q = new HintQueue();
    expect(q.push('curse', 'a')).toBe(true);
    expect(q.push('curse', 'a')).toBe(false);
    expect(q.push('agenda', 'b')).toBe(true);
    expect(q.push('bossRing', 'c')).toBe(true);
    expect(q.push('choice', 'd')).toBe(false);
    expect(q.push('evoCandidate', '')).toBe(false);
  });

  it('FIFO, arada 800 ms boşluk, bayrak 1 sn görününce', () => {
    const q = new HintQueue();
    q.push('curse', 'x'.repeat(30));
    q.push('agenda', 'y'.repeat(30));
    const a = run(q, 1100);
    expect(a.last.text).toBe('x'.repeat(30));
    expect(a.flags).toEqual(['curse']);
    run(q, 3200 - 1100); // ilk biter
    expect(q.current).toBeNull();
    expect(run(q, HINT.gap - 100).last.text).toBeNull(); // boşluk
    expect(run(q, 200).last.text).toBe('y'.repeat(30));
  });

  it('engel varken gizli ve süre işlemez; kesilen ipucu kaybolmaz', () => {
    const q = new HintQueue();
    q.push('bossRing', 'x'.repeat(30));
    run(q, 500);
    const b = run(q, 10000, true);
    expect(b.last.text).toBeNull();
    expect(b.flags).toEqual([]);
    expect(q.current).toBe('bossRing');
    const c = run(q, 600);
    expect(c.flags).toEqual(['bossRing']);
    expect(c.last.text).toBe('x'.repeat(30));
  });

  it('gecikme yalnız engelsizken işler (boss halkası: kart kapandıktan 1,2 sn sonra)', () => {
    const q = new HintQueue();
    q.push('bossRing', 'r', 1200);
    run(q, 5000, true);
    expect(run(q, 1000).last.text).toBeNull();
    expect(run(q, 400).last.text).toBe('r');
  });

  it('drop: görünen ipucu söner, bekleyen atılır', () => {
    const q = new HintQueue();
    q.push('ultiReady', 'u');
    q.push('curse', 'c');
    run(q, 300);
    expect(q.current).toBe('ultiReady');
    q.drop('ultiReady');
    expect(q.current).toBeNull();
    q.drop('curse');
    expect(q.size).toBe(0);
  });

  it('alfa: 150 ms girer, 250 ms söner', () => {
    const q = new HintQueue();
    q.push('curse', 'x'.repeat(30));
    q.tick(0, false);
    expect(q.tick(75, false).alpha).toBeCloseTo(0.5);
    expect(q.tick(200, false).alpha).toBe(1);
  });
});

describe('Faz 2 ipuçları (ekip onaylı, approvals/2026-12-02-faz2-hints.md)', () => {
  it('veriden okunur (nötr yedek değil), ≤ 40 harf; Öğle ≤ 38 (önüne saat eklenir)', () => {
    for (const id of F2_HINT_IDS) {
      const t = f2Hint(id);
      expect(t, id).not.toBe(F2_NEUTRAL[id]);
      expect([...t].length, `${id}: ${t}`).toBeLessThanOrEqual(id === 'ogle' ? 38 : 40);
    }
    expect(f2Hint('trade')).toBe('Takaslı kart: yeşili al, kırmızıyı öde.');
  });
  it('onaysız veride nötr yedeğe düşer', () => {
    expect(f2Hint('tadil', { approved: false, text: { tadil: 'x' } })).toBe(F2_NEUTRAL.tadil);
  });
});
