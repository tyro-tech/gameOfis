import { describe, expect, it } from 'vitest';
import { FUNNEL_KEEP, FUNNEL_KEY, createFunnel, type KV } from './funnel';

const mem = (init?: string): KV & { m: Map<string, string> } => {
  const m = new Map<string, string>(init ? [[FUNNEL_KEY, init]] : []);
  return { m, get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};

describe('açılış hunisi (of_funnel)', () => {
  it('bir açılış: işaretler bir kez, denemeler, okutma biçimi; kayda yazılır', () => {
    let now = 0;
    const st = mem(),
      f = createFunnel(st, () => now);
    f.begin();
    now = 1500;
    f.mark('cover');
    now = 2100;
    f.mark('touch');
    f.attempt();
    now = 2600;
    f.mark('touch'); // ikinci dokunuş yok sayılır
    f.scanned('drag');
    f.scanned('auto'); // ikinci okutma yok sayılır
    now = 5200;
    f.mark('title');
    now = 9000;
    f.mark('game');
    expect(f.run).toMatchObject({
      cover: 1500,
      touch: 2100,
      scan: 2600,
      tries: 2,
      mode: 'drag',
      title: 5200,
      game: 9000,
    });
    const saved = JSON.parse(st.m.get(FUNNEL_KEY)!);
    expect(saved.opens).toBe(1);
    expect(saved.runs[0].game).toBe(9000);
  });
  it('atlama ve kendiliğinden okutma deneme saymaz; atla bayrağı', () => {
    const f = createFunnel(mem(), () => 1);
    f.begin();
    f.scanned('skip');
    expect(f.run).toMatchObject({ tries: 0, skip: true, mode: 'skip' });
  });
  it('özet: ilk tam açılış ve son kısa açılışın oyuna varışı; en çok 10 koşu; bozuk kayıt sıfırdan', () => {
    let now = 0;
    const st = mem('{bozuk');
    const f = createFunnel(st, () => now);
    f.begin();
    f.short(false);
    now = 1000;
    f.mark('cover');
    now = 20000;
    f.mark('game');
    for (let i = 0; i < 12; i++) {
      const g = createFunnel(st, () => now);
      g.begin();
      g.short(true);
      now = 1100;
      g.mark('cover');
      now = 4000 + i;
      g.mark('game');
      if (i === 11) {
        const s = g.summary();
        expect(s.opens).toBe(13);
        expect(s.repeatToGame).toBe(4011);
        expect(g.data().runs).toHaveLength(FUNNEL_KEEP);
      }
    }
    const first = createFunnel(mem(st.m.get(FUNNEL_KEY)!), () => 0);
    expect(first.summary().firstToGame).toBeUndefined(); // ilk (tam) koşu 10'un dışına düştü
    expect(f.summary().firstToGame).toBe(20000);
  });
});
