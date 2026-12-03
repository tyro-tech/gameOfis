import { describe, expect, it } from 'vitest';
import {
  PT_FLAG,
  PT_KIND,
  PT_RUNS,
  PtRecorder,
  exportText,
  loadRuns,
  modeOf,
  ptEnabled,
  pushRun,
  summaryRows,
  type KV,
  type PtEntry,
  type PtGame,
} from './playtest-log';
import { measure } from './playtest-metrics';

class Mem implements KV {
  m = new Map<string, string>();
  quota = Infinity;
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (v.length > this.quota) throw new Error('QuotaExceeded');
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

type Boss = PtGame['bosses'][number];
const fakeGame = () => {
  const bar = { ready: false, used: 0 };
  const g = {
    t: 0,
    rt: 0,
    persona: 'pinar',
    quick: true,
    choosing: false,
    pendingLv: 0,
    lvlReady: 0,
    p: { hp: 100, maxHp: 100, level: 1, kills: 0 },
    en: [{}, { dead: true }, { boss: true }] as PtGame['en'],
    bosses: [] as Boss[],
    bossLog: [] as { type: string; sec: number }[],
    ultiBar: bar as PtGame['ultiBar'],
    ot: null as PtGame['ot'],
  };
  return { g, bar };
};
const meta = { day: 0, week: 1, dayIdx: 0 };

describe('playtest-log açma/kapama', () => {
  it('varsayılan kapalı; ?log açar ve kayda yazar, sonra kayıttan açık; ?log=0 kapatır', () => {
    const kv = new Mem();
    expect(ptEnabled('', kv)).toBe(false);
    expect(ptEnabled('?log', kv)).toBe(true);
    expect(kv.getItem(PT_FLAG)).toBe('1');
    expect(ptEnabled('', kv)).toBe(true);
    expect(ptEnabled('?log=0', kv)).toBe(false);
    expect(ptEnabled('', kv)).toBe(false);
  });
  it('test modunda (?test / ?silent) hep kapalı ve kayda dokunmaz', () => {
    const kv = new Mem();
    kv.setItem(PT_FLAG, '1');
    expect(ptEnabled('?test', kv)).toBe(false);
    expect(ptEnabled('?silent', kv)).toBe(false);
    expect(ptEnabled('?test&log=0', kv)).toBe(false);
    expect(kv.getItem(PT_FLAG)).toBe('1');
    const kv2 = new Mem();
    expect(ptEnabled('?log&test', kv2)).toBe(false);
    expect(kv2.getItem(PT_FLAG)).toBeNull();
  });
  it('kayıt erişilemezse (null) kapalı', () => {
    expect(ptEnabled('', null)).toBe(false);
  });
});

describe('PtRecorder', () => {
  it('sayaçlar → bot DUMP biçiminde koşu; ölçüler ortak koddan', () => {
    const { g, bar } = fakeGame();
    const rec = new PtRecorder(meta, g);
    const dt = 1 / 60;
    const run = (secs: number, f?: () => void) => {
      for (let i = 0; i < secs * 60; i++) {
        f?.();
        rec.tick(g, dt);
        g.rt += dt;
      }
    };
    // 09:00: 10 sn, sonra terfi (taban beklemeden)
    run(10);
    g.p.level = 2;
    rec.promoted(g);
    rec.pick(g, { kind: 'w', id: 'kartvizit', lv: 2 } as never);
    // 15:00'e atla: tabanda bekleyen terfi, hasar, ulti dolumu
    g.t = 620;
    g.pendingLv = 1;
    g.lvlReady = g.rt + 5;
    run(3);
    g.pendingLv = 0;
    g.p.level = 3;
    rec.promoted(g);
    rec.pick(g, { kind: 'evo', id: 'gizli_cc', from: 'cc' } as never);
    rec.pick(g, { kind: 'heal', amt: 30 } as never);
    g.p.hp = 40;
    rec.hurt('bedo', 60, 100);
    rec.absorbed(20); // kalkan 20 can emdi (gelen 80, işleyen 60)
    rec.absorbed(-3); // geçersiz: yok sayılır
    run(1);
    bar.ready = true;
    run(1);
    bar.ready = false;
    bar.used = 1;
    // boss doğar ve 4 sn sonra devrilir
    const b: Boss = { type: 'bedo', hp: 10, maxhp: 100 };
    g.bosses.push(b);
    run(4);
    (b as { dead?: boolean }).dead = true;
    g.bossLog.push({ type: 'bedo', sec: 4.04 });
    run(1);
    // ikinci boss: kalır
    g.t = 720;
    g.bosses.push({ type: 'kuyruk', hp: 50, maxhp: 100 });
    run(1);
    g.t = 900;
    g.p.level = 3;
    const e = rec.finish(g, 'win', new Date(2026, 11, 3, 10, 20, 30))!;
    expect(e).toBeTruthy();
    expect(rec.finish(g, 'win', new Date())).toBeNull(); // bir kez
    expect(e.at).toBe('2026-12-03T10:20');
    expect(e.mode).toBe('kisa');
    expect(e.result).toBe('win');
    expect(e.sv).toBe(3);
    expect(e.week).toBe(1);
    expect(e.cards.map((c) => `${c.kind}:${c.id}`)).toEqual(['w:kartvizit', 'evo:gizli_cc', 'heal:30']);
    expect(e.evoAt).toBe(620);
    expect(e.ulti).toEqual({ used: 1, fills: [14] }); // mesai başından hazır olana (10 + 3 + 1 sn)
    const r = e.run;
    expect(r.promo).toEqual([
      { rt: 10, h: 9, lv: 2, w: false },
      { rt: 13, h: 15, lv: 3, w: true },
    ]);
    expect(r.ttk).toEqual([{ type: 'bedo', sec: 4, h: 15, t: 620 }]);
    expect(r.bossLeft).toEqual([{ type: 'kuyruk', h: 16 }]);
    expect(r.src).toEqual({ bedo: 0.6 });
    expect(r.hurt).toBe(60);
    expect(r.absorbed).toBe(20);
    expect(e.m.absorb).toBe(0.25);
    expect(r.hr![15].minHp).toBe(0.4);
    expect(r.hr![15].hurt).toBe(60);
    expect(r.hr![9].n).toBe(10); // 1 sn'de bir örnek
    expect(r.hr![9].en).toBe(10); // canlı sıradan düşman: 1
    expect(e.m.minHp).toBe(0.4);
    expect(e.m).toMatchObject(measure([r], 'quick'));
    expect(e.m.bossPmMed).toBe(4);
    expect(e.m.floorPm).toBe(1);
    expect(e.secs).toBe(21);
  });

  it('mod: Fazla Mesai / Vaka / tam / kısa; Fazla Mesai başlangıcı sayaçları sıfırlar', () => {
    expect(modeOf({ ot: null, quick: true })).toBe('kisa');
    expect(modeOf({ ot: null, quick: false })).toBe('tam');
    expect(modeOf({ ot: null, quick: true, daily: {} })).toBe('vaka');
    const { g } = fakeGame();
    const rec = new PtRecorder(meta, g);
    for (let i = 0; i < 120; i++) rec.tick(g, 1 / 60);
    expect(rec.finish(g, 'win', new Date())?.mode).toBe('kisa');
    g.ot = { run: { hour: 2, clockMin: () => 130 }, entry: 'stay' };
    rec.begin(g, 'stay');
    expect(rec.secs).toBe(0);
    for (let i = 0; i < 60; i++) rec.tick(g, 1 / 60);
    const e = rec.finish(g, 'dead', new Date())!;
    expect(e.mode).toBe('ot');
    expect(e.entry).toBe('stay');
    expect(e.run.ot).toEqual({ min: 130 });
    expect(Object.keys(e.run.hr!)).toEqual(['19']);
    expect(e.run.win).toBe(false);
  });
});

describe('halka tampon ve dışa aktarma', () => {
  const entry = (i: number) => ({ at: `2026-12-0${(i % 9) + 1}T09:00`, sv: i }) as unknown as PtEntry;
  it('en çok 50: en eskiler düşer, sıra korunur', () => {
    const kv = new Mem();
    for (let i = 0; i < 55; i++) pushRun(kv, entry(i));
    const runs = loadRuns(kv);
    expect(runs.length).toBe(50);
    expect(runs[0].sv).toBe(5);
    expect(runs[49].sv).toBe(54);
  });
  it('kota dolunca en eskileri atarak yazar; bozuk kayıt boş liste', () => {
    const kv = new Mem();
    for (let i = 0; i < 8; i++) pushRun(kv, entry(i));
    kv.quota = JSON.stringify(loadRuns(kv)).length - 10;
    const runs = pushRun(kv, entry(99));
    expect(runs.length).toBeLessThan(9);
    expect(runs[runs.length - 1].sv).toBe(99);
    expect(loadRuns(kv)).toEqual(runs);
    kv.m.set(PT_RUNS, '{bozuk');
    expect(loadRuns(kv)).toEqual([]);
  });
  it('dışa aktarma sürümlü zarf; özet son 10, yeniden eskiye', () => {
    const kv = new Mem();
    for (let i = 0; i < 12; i++) pushRun(kv, entry(i));
    const ex = JSON.parse(exportText(kv, new Date('2026-12-03T00:00:00Z')));
    expect(ex.kind).toBe(PT_KIND);
    expect(ex.v).toBe(1);
    expect(ex.runs.length).toBe(12);
    const rows = summaryRows(loadRuns(kv));
    expect(rows.length).toBe(10);
    expect(rows[0][5]).toBe('11');
    expect(rows[9][5]).toBe('2');
  });
});
