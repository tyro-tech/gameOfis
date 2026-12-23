import { describe, expect, it } from 'vitest';
import { FUNNEL_KEEP, FUNNEL_KEY, createFunnel, type KV } from './funnel';

const mem = (init?: string): KV & { m: Map<string, string> } => {
  const m = new Map<string, string>(init ? [[FUNNEL_KEY, init]] : []);
  return { m, get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};

describe('açılış hunisi (of_funnel)', () => {
  it('bir açılış: işaretler bir kez; kayda yazılır', () => {
    let now = 0;
    const st = mem(),
      f = createFunnel(st, () => now);
    f.begin();
    now = 1500;
    f.mark('menu');
    now = 2100;
    f.mark('touch');
    now = 2600;
    f.mark('touch'); // ikinci dokunuş yok sayılır
    now = 5200;
    f.mark('title');
    now = 9000;
    f.mark('game');
    expect(f.run).toMatchObject({
      menu: 1500,
      touch: 2100,
      title: 5200,
      game: 9000,
    });
    const saved = JSON.parse(st.m.get(FUNNEL_KEY)!);
    expect(saved.opens).toBe(1);
    expect(saved.runs[0].game).toBe(9000);
  });
  it('eski kayıt (açılış parkı dönemi, `cover` + `skip`) özete girer', () => {
    const st = mem(
        JSON.stringify({ opens: 4, runs: [{ cover: 5100, touch: 5900, skip: true, game: 14000 }] }),
      ),
      f = createFunnel(st, () => 9000);
    f.begin();
    f.mark('menu');
    f.mark('game');
    expect(f.summary()).toMatchObject({ opens: 5, firstToGame: 14000, repeatToGame: 9000 });
  });
  it('özet: tutulan en eski ve son açılışın oyuna varışı; en çok 10 koşu; bozuk kayıt sıfırdan', () => {
    let now = 0;
    const st = mem('{bozuk');
    const f = createFunnel(st, () => now);
    f.begin();
    now = 1000;
    f.mark('menu');
    now = 20000;
    f.mark('game');
    for (let i = 0; i < 12; i++) {
      const g = createFunnel(st, () => now);
      g.begin();
      now = 1100;
      g.mark('menu');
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
    expect(first.summary().firstToGame).toBe(4002); // ilk koşu 10'un dışına düştü: en eski tutulan
    expect(f.summary().firstToGame).toBe(20000);
  });
});
