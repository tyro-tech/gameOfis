import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MODES } from './mode';
import { loadSave } from './save-migrate';
import {
  SNAP_V,
  cancelSnap,
  clearSnap,
  hasSnap,
  hourOf,
  leaveHp,
  putSnap,
  readSnap,
  resumeOn,
  snapHour,
  STAY_T,
  validSnap,
  type RunSnap,
  type SnapHost,
} from './run-snap';

const snap = (o: Partial<RunSnap> = {}): RunSnap => ({
  v: SNAP_V,
  persona: 'pinar',
  seed: 7,
  k: 2,
  venue: 'acik',
  t: 150,
  hp: 40,
  pay: 123.4,
  g: { w: { latte: 2 }, pas: { kahve: 1 } },
  pl: { level: 5, xp: 3, xpNext: 20, kills: 88, revive: 0 },
  rng: { rng: 123, card: 456 },
  f2: { banned: ['perk:x'] },
  iv: { first: false, met: false, hidden: false, log: [], trk: [0] },
  loot: null,
  ulti: 40,
  ...o,
});

describe('run-snap: mod verisi', () => {
  it('resume yalnız Survivor; Hikâye, Fazla Mesai, Vaka, eğitim kapalı', () => {
    const on = Object.values(MODES)
      .filter((m) => m.resume)
      .map((m) => m.id);
    expect(on).toEqual(['survivor']);
  });
  it('resumeOn: Mülakat açık Survivor; mülakatsız Survivor ve Vaka hariç', () => {
    expect(resumeOn({ mode: 'survivor', iv: true, daily: null })).toBe(true);
    expect(resumeOn({ mode: 'survivor', iv: false, daily: null })).toBe(false);
    expect(resumeOn({ mode: 'survivor', iv: true, daily: {} as never })).toBe(false);
    for (const m of ['story', 'overtime', 'daily', 'tutorial'] as const)
      expect(resumeOn({ mode: m, iv: true, daily: null })).toBe(false);
  });
});

describe('run-snap: yaz / oku / sil', () => {
  it('tek slot: yazılan okunur, ikinci yazım ezer, silinince yok', () => {
    const sv: SnapHost = {};
    expect(readSnap(sv)).toEqual({ kind: 'none' });
    putSnap(sv, snap());
    putSnap(sv, snap({ t: 250 }));
    const r = readSnap(sv);
    expect(r.kind).toBe('ok');
    expect(r.kind === 'ok' && r.snap.t).toBe(250);
    expect(hasSnap(sv)).toBe(true);
    clearSnap(sv);
    expect(hasSnap(sv)).toBe(false);
  });
  it('bozuk görüntü yok sayılır (NaN, eksik alan, 18:00 ve sonrası, can 0)', () => {
    for (const bad of [
      'x',
      [],
      { v: SNAP_V },
      snap({ t: NaN }),
      snap({ t: 900 }),
      snap({ hp: 0 }),
      snap({ pay: -1 }),
      { ...snap(), g: null },
    ])
      expect(readSnap({ run: bad }).kind, JSON.stringify(bad)).toBe('none');
    expect(validSnap(snap())).toBe(true);
  });
  it('eski sürüm: stale + birikmiş ₺; iptal öder ve siler', () => {
    const sv: SnapHost = { gold: 10, earned: 100, run: snap({ v: SNAP_V + 1, pay: 50.6 }) };
    expect(readSnap(sv)).toEqual({ kind: 'stale', pay: 51 });
    expect(cancelSnap(sv)).toBe(51);
    expect(sv).toEqual({ gold: 61, earned: 151 });
  });
  it('Vazgeç: geçerli görüntünün primi ödenir; bozuk görüntüde 0, kayıt yine temizlenir', () => {
    const sv: SnapHost = { gold: 0, earned: 0, run: snap({ pay: 99.5 }) };
    expect(cancelSnap(sv)).toBe(100);
    expect(sv.gold).toBe(100);
    expect(sv.run).toBeUndefined();
    const bad: SnapHost = { gold: 5, run: { v: SNAP_V, t: 'x' } };
    expect(cancelSnap(bad)).toBe(0);
    expect(bad).toEqual({ gold: 5 });
  });
});

describe('run-snap: saat ve can', () => {
  it('hourOf: 09:00 = 0, 10:30 = 150 → 10, sınırlar', () => {
    expect(hourOf(0)).toBe(9);
    expect(hourOf(150)).toBe(10);
    expect(hourOf(899)).toBe(17);
    expect(hourOf(NaN)).toBe(9);
    expect(hourOf(-5)).toBe(9);
  });
  it('"Kal" checkpoint (STAY_T): geçerli görüntü (t < 18:00), etiketi 18:00; diğerleri hourOf', () => {
    expect(STAY_T).toBeLessThan(900);
    expect(validSnap(snap({ t: STAY_T }))).toBe(true);
    expect(snapHour(STAY_T)).toBe(18);
    expect(snapHour(899)).toBe(17);
    expect(snapHour(150)).toBe(10);
    expect(snapHour(NaN)).toBe(9);
  });
  it('leaveHp: checkpoint ile bırakılan anın küçüğü, en az 1', () => {
    expect(leaveHp(40, 25)).toBe(25);
    expect(leaveHp(40, 60)).toBe(40);
    expect(leaveHp(40, NaN)).toBe(40);
    expect(leaveHp(40, -3)).toBe(1);
  });
});

describe('run-snap: kayıt şeması', () => {
  it('güncel fixture + run alanı yüklenir, alan korunur (şema artmaz: isteğe bağlı ek alan)', () => {
    const raw = JSON.parse(
      readFileSync(new URL('../../tests/fixtures/saves/v13-form-open.json', import.meta.url), 'utf8'),
    ) as Record<string, unknown>;
    const r = loadSave(JSON.stringify({ ...raw, run: snap() }), null);
    expect(readSnap(r.data).kind).toBe('ok');
    const none = loadSave(JSON.stringify(raw), null);
    expect(readSnap(none.data).kind).toBe('none');
  });
});
