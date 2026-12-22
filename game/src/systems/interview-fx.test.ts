import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameScene } from '../scenes/GameScene';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { ivFinaleStart, type IvRun } from './interview-fx';
import { Save } from './save';

/** 18:00 finalini başlatmaya yeten sahte sahne; RNG'ye dokunulursa patlar. */
function finale(mode: string, manual = false) {
  const emit = vi.fn(),
    rng = new Proxy({}, { get: () => () => expect.unreachable('RNG akışı kaydı') }),
    g = {
      t: 899,
      cfg: { mode },
      manual,
      en: [],
      ebul: [],
      bands: [],
      gems: [],
      rng,
      banner: () => {},
      events: { emit },
    } as unknown as GameScene,
    iv = { rng, warns: [], marks: [], pend: [] } as unknown as IvRun;
  ivFinaleStart(g, iv);
  return { g, iv, card: emit.mock.calls.find((c) => c[0] === 'bossintro')![1] };
}

afterEach(() => void (Save.data.bossMet = {}));

describe('Sizi Ararız girişi (18:00 finali)', () => {
  it('ilk iki karşılaşmada tam sahne, sonra kısa; sayaç mod başına', () => {
    Save.data.bossMet = {};
    expect([0, 1, 2, 3].map(() => finale('survivor').card.short)).toEqual([false, false, true, true]);
    expect(finale('daily').card.short).toBe(false);
    expect(Save.data.bossMet['survivor:sizi']).toBe(4);
  });

  it('kart boyu finali değiştirmez: sayaç 0’dan, RNG’ye dokunulmaz; elle adımlı kipte kayıt yazılmaz', () => {
    Save.data.bossMet = {};
    const long = finale('survivor'),
      a = structuredClone(long.iv.finale);
    Save.data.bossMet = { 'survivor:sizi': 9 };
    const quick = finale('survivor');
    expect([long.card.short, quick.card.short]).toEqual([false, true]);
    expect(quick.iv.finale).toEqual(a);
    expect(a).toMatchObject({ T: 0, n: 0 });
    expect(quick.g.slowmo).toBe(long.g.slowmo);
    Save.data.bossMet = {};
    finale('survivor', true);
    expect(Save.data.bossMet).toEqual({});
  });
});
