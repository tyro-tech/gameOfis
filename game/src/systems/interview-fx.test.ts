import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameScene } from '../scenes/GameScene';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { SURVIVOR } from '../data';
import { ivEvent, ivFinaleStart, ivTick, newIvRun, rebootNow, type IvRun } from './interview-fx';
import { Save } from './save';
import { venueData } from './venue';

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

describe('yeniden başlatma (venues.sunucu.restart)', () => {
  const R = SURVIVOR.venues.sunucu.restart!,
    foe = (o: object = {}) => ({ dead: false, stun: 0, ...o });
  const scene = (en: object[]) =>
    ({
      en,
      p: { durMul: 1.5 },
      rt: 0,
      t: 400,
      ot: null,
      ivS: venueData('sunucu'),
      full: () => true,
      banner: vi.fn(),
    }) as unknown as Parameters<typeof ivTick>[0];
  /** sahnenin düşman adımı: sersemlik erir (GameScene.updEnemies) */
  const step = (g: ReturnType<typeof scene>, iv: IvRun, n: number) => {
    for (let i = 0; i < n; i++) {
      ivTick(g, iv, 1 / 60, 1 / 60);
      for (const e of g.en) if (e.stun > 0) e.stun -= 1 / 60 / g.p.durMul!;
    }
  };

  it('boss dışında herkes (elit ve sonradan doğan dahil) donar; Süre pasifi uzatmaz; sonra hızlanır, sonra biter', () => {
    const boss = foe({ boss: true }),
      elite = foe({ elite: true }),
      plain = foe(),
      g = scene([boss, elite, plain]),
      iv = newIvRun(1);
    ivEvent(g, iv, { t: 0, do: 'iv', id: 'r0' });
    expect(g.banner).toHaveBeenCalledWith(R.title, R.sub);
    step(g, iv, 60);
    const late = foe();
    g.en.push(late as never);
    step(g, iv, 60);
    expect(rebootNow(iv)).toMatchObject({ frozen: true, mul: 1 });
    for (const e of [elite, plain, late]) expect(e.stun).toBeGreaterThan(0);
    expect(boss.stun).toBe(0);
    step(g, iv, (R.freeze - 2) * 60 + 2);
    for (const e of [elite, plain, late]) expect(e.stun).toBeLessThanOrEqual(0);
    expect(rebootNow(iv)).toMatchObject({ frozen: false, mul: R.boost });
    step(g, iv, R.boostSec * 60 + 2);
    expect(iv.boot).toBeNull();
    expect(rebootNow(iv)).toEqual({ frozen: false, mul: 1, tint: 0 });
  });
});
