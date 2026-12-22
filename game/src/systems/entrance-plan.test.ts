import { describe, expect, it } from 'vitest';
import { MUTE_ENTRANCE } from '../art/mute-entrance';
import VS_LINES from '../data/vs-lines.json';
import { VS, vsPlan } from './encounter';
import { ENT, withEntrance, entrancesAhead } from './entrance-plan';

describe('boss giriş sahnesi zaman çizelgesi', () => {
  const lines = Object.values(
    (VS_LINES as unknown as Record<string, Record<string, { boss: string; hero: string }>>).mute,
  );

  it('imza hareketi ≤ 1,2 sn ve sahne bölünmeden donan poz + ad okunur', () => {
    expect(ENT.cutAt).toBeLessThanOrEqual(1200);
    expect(ENT.cutAt - (MUTE_ENTRANCE.hitAt + ENT.titleAfter)).toBeGreaterThanOrEqual(300);
    expect(ENT.boltAt).toBeLessThan(ENT.cutAt);
  });

  it.each(lines.map((l) => [l.boss, l.hero]))(
    'kart en çok 0,4 sn uzar, okuma payları aynı: %s',
    (boss, hero) => {
      const a = vsPlan(boss, hero),
        b = withEntrance(a),
        lead = b.sayAt - a.sayAt;
      expect(lead).toBeLessThanOrEqual(400);
      expect(b.holdMs - a.holdMs).toBe(lead);
      // boss lafı → kahraman → cevap → damga aralıkları değişmez
      for (const k of ['sayEnd', 'heroAt', 'moveAt', 'replyAt', 'replyRead', 'stampAt'] as const)
        expect(b[k]! - b.sayAt, k).toBe(a[k]! - a.sayAt);
      expect(b.sayAt).toBeGreaterThan(b.bossAt);
    },
  );

  it('T30 geçişi aynı anda açılır; kısa sürüm hiç değişmez; lafsız kart bozulmaz', () => {
    const b = withEntrance(vsPlan('Laf.', 'Cevap.'));
    expect([b.arm, b.keyArm]).toEqual([VS.skipLock, VS.skipLock]);
    const s = vsPlan('Laf.', 'Cevap.', true);
    expect(withEntrance(s)).toEqual(s);
    const n = withEntrance(vsPlan('', ''));
    expect([n.replyAt, n.replyRead]).toEqual([0, 0]);
  });
});

describe('giriş kareleri: yaklaşan boss (açılışta iş yok)', () => {
  const o = { near: [], interview: false, finalNear: false };
  it('yakında boss yoksa boş; boss olayları sırayla', () => {
    expect(entrancesAhead(o)).toEqual([]);
    expect(
      entrancesAhead({
        ...o,
        near: [{ do: 'ring' }, { do: 'boss', type: 'can' }, { do: 'boss', type: 'gm' }],
      }),
    ).toEqual(['can', 'gm']);
  });
  it('18:00 yalnız Mülakat Günü’nde Sizi Ararız; Yönetim Kurulu CEO girişiyle', () => {
    expect(entrancesAhead({ ...o, near: [{ do: 'end' }] })).toEqual([]);
    expect(entrancesAhead({ ...o, near: [{ do: 'end' }], interview: true })).toEqual(['sizi']);
    expect(entrancesAhead({ ...o, otBoss: 'board', finalNear: true })).toEqual(['gm', 'sizi']);
  });
});
