import { describe, expect, it } from 'vitest';
import MODES_ from '../data/modes.json';
import { ED, WD } from '../data';
import { MODE_IDS } from './mode';
import { dmgRows, dmgStr, exitCause, karneReport, karneRuleOf, killerName, shareStr } from './karne-report';

describe('karne profili (mod verisi)', () => {
  it("yalnız Mülakat Günü run'ında açık; diğer modlar ve takvimli Survivor null", () => {
    expect(karneRuleOf({ mode: 'survivor', iv: true })).not.toBeNull();
    expect(karneRuleOf({ mode: 'survivor', iv: false })).toBeNull();
    expect(karneRuleOf({ mode: 'survivor' })).toBeNull();
    for (const m of MODE_IDS.filter((x) => x !== 'survivor')) {
      expect(karneRuleOf({ mode: m, iv: true })).toBeNull();
      expect(karneRuleOf({ mode: m })).toBeNull();
    }
    expect(karneRuleOf(null)).toBeNull();
  });
  it('her mod geçerli bir profil seçer; etiketler dolu, quip onaylı (CEO 2026-12-18) ve ≤ 40', () => {
    const rules = MODES_.karneRules as Record<string, unknown>;
    for (const m of MODES_.modes) expect(Object.keys(rules)).toContain(m.karne);
    const r = karneRuleOf({ mode: 'survivor', iv: true })!;
    expect(r.top).toBeGreaterThanOrEqual(1);
    for (const v of Object.values(r.text)) expect(v.trim().length).toBeGreaterThan(0);
    expect(r.quip?.approved).toBe(true);
    expect([...r.quip!.text].length).toBeLessThanOrEqual(40);
  });
});

describe('dmgRows', () => {
  const wd = {
    latte: { name: 'Ice Latte', icon: 'L' },
    venti: { name: 'VENTİ', icon: 'V', evo: 1, base: 'latte' },
    atas: { name: 'Ataş', icon: 'A' },
    faks: { name: 'Faks', icon: 'F' },
    excel: { name: 'Excel', icon: 'E' },
  };
  it('hasara göre azalan, en çok top; pay tüm kaynakların toplamına göre (ulti dahil)', () => {
    const r = dmgRows(
      { latte: 500, atas: 300, faks: 100, excel: 50, ulti: 50 },
      { latte: 3, atas: 2 },
      3,
      wd,
    );
    expect(r.total).toBe(1000);
    expect(r.rows.map((x) => x.id)).toEqual(['latte', 'atas', 'faks']);
    expect(r.rows[0]).toMatchObject({ name: 'Ice Latte', icon: 'L', dmg: 500, share: 0.5 });
  });
  it('evrim eldeyse taban silahın hasarı evrimin satırına eklenir', () => {
    const r = dmgRows({ latte: 400, venti: 300, atas: 600 }, { venti: 1, atas: 3 }, 3, wd);
    expect(r.rows[0]).toMatchObject({ id: 'venti', dmg: 700 });
    expect(r.rows.map((x) => x.id)).not.toContain('latte');
  });
  it('evrim elde değilse taban ayrı kalır (bırakılmış silah da listede)', () => {
    const r = dmgRows({ latte: 400, atas: 100 }, { atas: 1 }, 3, wd);
    expect(r.rows.map((x) => x.id)).toEqual(['latte', 'atas']);
  });
  it('boş, NaN, negatif ve silah olmayan kaynak güvenli', () => {
    expect(dmgRows({}, {}, 3, wd)).toEqual({ rows: [], total: 0 });
    expect(dmgRows(null, null, 3, wd)).toEqual({ rows: [], total: 0 });
    const r = dmgRows({ latte: NaN, atas: -5, faks: Infinity, ulti: 10 }, {}, 3, wd);
    expect(r.rows).toEqual([]);
    expect(r.total).toBe(10);
    expect(dmgRows({ latte: 5 }, {}, 0, wd).rows).toEqual([]);
    expect(dmgRows({ latte: 5 }, {}, NaN, wd).rows).toEqual([]);
  });
  it('eşitlikte id sırası (belirlenimci)', () => {
    const r = dmgRows({ faks: 10, atas: 10 }, {}, 3, wd);
    expect(r.rows.map((x) => x.id)).toEqual(['atas', 'faks']);
  });
  it("gerçek veride her evrimin tabanı WD'de", () => {
    for (const [id, w] of Object.entries(WD)) if (w.evo) expect(WD[w.base as string], id).toBeTruthy();
  });
});

describe('Çıkış sebebi', () => {
  it("18:00'e ulaşıldıysa yok", () => {
    expect(exitCause(true, 'zombie', 900, '?')).toBeNull();
  });
  it('öldüren + oyun saati', () => {
    expect(exitCause(false, 'zombie', 450, '?')).toEqual({
      id: 'zombie',
      name: 'Plaza Zombisi',
      clock: '13:30',
    });
  });
  it("boss saldırısı boss'a bağlanır; boss adı ed.json'dan", () => {
    expect(exitCause(false, 'gradeD', 0, '?')).toMatchObject({
      id: 'can',
      name: ED.can.name,
      clock: '09:00',
    });
    expect(killerName('prompt')).toBe(ED.bedo.name);
    expect(killerName('kuyruk')).toBe(ED.kuyruk.name);
    expect(killerName('dasher')).toBe(ED.dasher.name);
  });
  it('bilinmeyen öldüren → nötr; boş öldüren → zombi; NaN saat → 09:00', () => {
    expect(exitCause(false, 'yokboyle', 100, 'Belirsiz')?.name).toBe('Belirsiz');
    expect(exitCause(false, '', 100, '?')?.id).toBe('zombie');
    expect(exitCause(false, 'zombie', NaN, '?')?.clock).toBe('09:00');
  });
});

describe('sade karne yerleşimi (mod verisi)', () => {
  it('Mülakat compact; Hikâye / Fazla Mesai / takvimli Survivor bugünkü uzun kart (kural yok)', () => {
    const rule = karneRuleOf({ mode: 'survivor', iv: true })!;
    expect(rule.layout).toBe('compact');
    expect(rule.text.details).toBeTruthy();
    expect(rule.text.summary).toBeTruthy();
    expect(karneReport(rule, { stats: {}, w: {}, killer: 'zombie', t: 1, done: false }).layout).toBe(
      'compact',
    );
    expect(karneRuleOf({ mode: 'story' })).toBeNull();
    expect(karneRuleOf({ mode: 'overtime' })).toBeNull();
    expect(karneRuleOf({ mode: 'survivor', iv: false })).toBeNull();
  });
});

describe('karneReport', () => {
  const rule = karneRuleOf({ mode: 'survivor', iv: true })!;
  it('kazanınca Çıkış sebebi ve quip yok; ölünce var, quip onaysızken null', () => {
    const run = { stats: { latte: 120, atas: 80 }, w: { latte: 2, atas: 1 }, killer: 'zombie', t: 300 };
    const win = karneReport(rule, { ...run, done: true });
    expect(win.cause).toBeNull();
    expect(win.quip).toBeNull();
    expect(win.rows[0].id).toBe('latte');
    const lose = karneReport(rule, { ...run, done: false });
    expect(lose.cause?.clock).toBe('12:00');
    expect(lose.quip).toBe(rule.quip!.text);
    const off = karneReport({ ...rule, quip: { text: 'X', approved: false } }, { ...run, done: false });
    expect(off.quip).toBeNull();
    const ok = karneReport({ ...rule, quip: { text: 'X', approved: true } }, { ...run, done: false });
    expect(ok.quip).toBe('X');
  });
  it('girdiyi değiştirmez (saf)', () => {
    const stats = { latte: 1 },
      w = { latte: 1 };
    karneReport(rule, { stats, w, killer: 'zombie', t: 1, done: false });
    expect(stats).toEqual({ latte: 1 });
    expect(w).toEqual({ latte: 1 });
  });
});

describe('biçim', () => {
  it('binlik nokta, pay yüzdesi', () => {
    expect(dmgStr(1234567.4)).toBe('1.234.567');
    expect(dmgStr(999)).toBe('999');
    expect(dmgStr(NaN)).toBe('0');
    expect(shareStr(0.624)).toBe('%62');
    expect(shareStr(0.001)).toBe('%1');
    expect(shareStr(0)).toBe('%0');
    expect(shareStr(NaN)).toBe('%0');
  });
});
