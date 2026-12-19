import { describe, expect, it } from 'vitest';
import { EVOS, WD } from '../data';
import { EVO_LV } from './progression';
import { markEvoSeen, nextGoal, recipes, seenEvos } from './goals';
import { NON_IV_BAN } from './mode-ban';
import type { SaveData } from './save';

const sv = (o: Partial<SaveData> = {}) =>
  ({
    runs: 0,
    wins: 0,
    fesih: 0,
    kills: 0,
    earned: 0,
    bestKills: 0,
    bestPay: 0,
    friWins: 0,
    seenUnlock: [],
    ...o,
  }) as SaveData;
const all = () => sv({ runs: 10, fesih: 3, wins: 3, friWins: 1, bestKills: 2000, bestPay: 300 });
const run = (w: Record<string, number> = {}, pas: Record<string, number> = {}, kills = 40) => ({
  persona: 'pinar' as const,
  w,
  pas,
  kills,
});

describe('evrim keşfi (evoSeen)', () => {
  it('eski kayıtta liste yok: ilk işaret listeyi kurar, ikinci kez false', () => {
    const s = sv();
    expect(s.evoSeen).toBeUndefined();
    expect(markEvoSeen(s, 'vipkart')).toBe(true);
    expect(markEvoSeen(s, 'vipkart')).toBe(false);
    expect(s.evoSeen).toEqual(['vipkart']);
    expect(seenEvos(s).map((v) => v.to)).toEqual(['vipkart']);
  });
});

describe('reçeteler', () => {
  it('yalnız tarifi olan, evrimleşmemiş silahlar; evrime en yakın üstte', () => {
    // Mülakat dışı run (S2: Mülakat tarifleri yasak listede) ataşın tarifi yok; Mülakat'ta Zımba Teli var
    expect(recipes({ atas: 3 }, {}, sv()).map((x) => x.to)).toEqual(['zimba']);
    const r = recipes({ atas: 3, cay: 1, kart: 3, excel: 2 }, { terfi: 1 }, sv(), NON_IV_BAN!.w);
    expect(r.map((x) => x.w)).toEqual(['kart', 'excel', 'cay']);
    expect(r[0]).toMatchObject({ w: 'kart', p: 'terfi', to: 'vipkart', hasP: true, seen: false });
    expect(r.some((x) => x.w === 'atas')).toBe(false); // ataşın tarifi yok
  });
  it('evrimleşmiş silahın reçetesi yok; sonuç keşfedilince görünür', () => {
    expect(recipes({ kart: 2, vipkart: 1 }, {}, sv())).toEqual([]);
    expect(recipes({ cay: 1 }, {}, sv({ evoSeen: ['semaver'] }))[0].seen).toBe(true);
  });
});

describe('sonraki hedef', () => {
  it('evrim yakın: SV ≥ 2 silah, sonuç keşfedilmeden "?"', () => {
    const g = nextGoal(sv(), run({ kart: 3 }));
    expect(g.kind).toBe('evo');
    expect(g.label).toBe(`${WD.kart.name} + Terfi Hırsı → ?`);
    expect([g.have, g.need, g.count]).toEqual([3, EVO_LV + 1, `3/${EVO_LV + 1}`]);
    expect(nextGoal(sv({ evoSeen: ['vipkart'] }), run({ kart: 3 })).label).toContain(WD.vipkart.name);
  });
  it('SV 1 silah hedef değil: en yakın kilit (oran, eşitlikte sıra)', () => {
    const g = nextGoal(sv(), run({ cay: 1 }));
    expect(g.kind).toBe('unlock');
    expect(g.label).toMatch(/^EYT Mahmut · /);
    expect(g.count).toBe('0/3 mesai');
    const h = nextGoal(sv({ fesih: 1, runs: 1 }), run());
    expect(h.label).toMatch(/^Neyse Hale · /);
    expect(h.count).toBe('1/3 · 1/6');
  });
  it('hepsi açıksa evrim keşfi, o da bitince Sicil rekoru', () => {
    const g = nextGoal(all(), run());
    expect(g).toMatchObject({ kind: 'evos', have: 0, need: EVOS.length });
    const s = all();
    s.evoSeen = EVOS.map((v) => v.to);
    s.stats = { secs: 0, streak: 0, bestStreak: 0, per: { pinar: { bestKills: 90 } as never }, boss: {} };
    expect(nextGoal(s, run({}, {}, 40))).toMatchObject({
      kind: 'record',
      have: 40,
      need: 90,
      count: '40/90',
    });
    expect(nextGoal(s, run({}, {}, 120))).toMatchObject({ kind: 'record', have: 120, need: 120 });
  });
  it('etiket nötr veri: espri yok, en çok bir satır', () => {
    for (const g of [nextGoal(sv(), run({ kart: 3 })), nextGoal(sv(), run()), nextGoal(all(), run())])
      expect(g.label).not.toMatch(/\n/);
  });
});
