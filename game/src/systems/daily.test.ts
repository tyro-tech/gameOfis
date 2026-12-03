import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { F3_DAILY, PERSONA, type DailyData } from '../data';
import { agendaOf, curseOf } from './agenda';
import {
  applyDailyEnd,
  dailyBegin,
  dailyOn,
  dailyPlan,
  dailyRow,
  dailyScore,
  dailySeed,
  dailyText,
  dailyVisible,
  dateKey,
  dateLabel,
  prevKey,
  todayKey,
  validKey,
  weekdayOf,
} from './daily';
import { dailyAbort, dailyEnter } from './daily-fx';
import { F3_ITEMS } from './faz3-items';
import { f2Loadout, f2Roll, type CardScene } from './faz2-fx';
import { newRun } from './faz2';
import { remember, streamRng } from './gen';
import { applyDayEnd, payout, type Pay } from './meta';
import { applyChoice, cardKey } from './progression';
import { emptyStats, Save, type SaveData } from './save';
import { defaults } from './save-migrate';

const HOUR = 3600000;
const pay = (total: number): Pay => ({ base: total, mult: 1, total, why: [] });
const fresh = (o: Partial<SaveData> = {}): SaveData => ({
  ...defaults(),
  seenTut: true,
  day: 7,
  gold: 100,
  earned: 900,
  up: { kidem: 2 },
  runs: 9,
  wins: 6,
  fesih: 3,
  kills: 4000,
  seenProlog: true,
  next: 'mudur',
  lastTwist: 'fatura',
  seenUnlock: ['mahmut'],
  bestKills: 600,
  bestPay: 210,
  fullWins: 1,
  friWins: 1,
  ...o,
});

/** Plandan ilk 3 terfinin kartları (her terfide ilk kart seçilir); sahnedeki `f2Roll` + `cardRng` bağlantısı. */
function firstThree(key: string) {
  const plan = dailyPlan(key),
    P = PERSONA[plan.persona],
    g: CardScene = {
      w: P.start2 ? { [P.start]: 1, [P.start2]: 1 } : { [P.start]: 1 },
      pas: {},
      perks: {},
      f2: newRun(true),
      persona: plan.persona,
      cardRng: streamRng(plan.seed, 'card'),
    },
    seq: string[][] = [];
  for (let k = 0; k < 3; k++) {
    const o = f2Roll(g, true);
    seq.push(o.map(cardKey));
    applyChoice(f2Loadout(g), o[0]);
  }
  return seq;
}

describe('R21 Günün Vakası: tarih anahtarı (yerel tarih, gece yarısı, saat dilimi)', () => {
  it('yerel tarih: aynı an İstanbul (UTC+3) ve UTC/New York için farklı gün olabilir', () => {
    const t = Date.parse('2026-12-02T21:30:00Z');
    expect(dateKey(t, -180)).toBe('2026-12-03'); // İstanbul 00:30
    expect(dateKey(t, 0)).toBe('2026-12-02');
    expect(dateKey(t, 300)).toBe('2026-12-02'); // New York 16:30
    expect(dateKey(Date.parse('2026-12-03T04:59:59Z'), 300)).toBe('2026-12-02');
    expect(dateKey(Date.parse('2026-12-03T05:00:00Z'), 300)).toBe('2026-12-03');
  });
  it('gece yarısı sınırı: 23:59:59 ve 00:00:00 ayrı günler (cihaz saat diliminde)', () => {
    expect(todayKey(new Date(2026, 11, 2, 23, 59, 59))).toBe('2026-12-02');
    expect(todayKey(new Date(2026, 11, 3, 0, 0, 0))).toBe('2026-12-03');
    expect(todayKey(new Date(2026, 11, 31, 23, 59, 59, 999))).toBe('2026-12-31');
    expect(todayKey(new Date(2027, 0, 1))).toBe('2027-01-01');
    // İstanbul gece yarısı: UTC 20:59:59 → 2 Ara, 21:00 → 3 Ara
    expect(dateKey(Date.parse('2026-12-02T20:59:59Z'), -180)).toBe('2026-12-02');
    expect(dateKey(Date.parse('2026-12-02T20:59:59Z') + 1000, -180)).toBe('2026-12-03');
  });
  it('önceki gün ay, yıl, artık yıl ve yaz saati geçişinde doğru; bozuk anahtar geçersiz', () => {
    expect(prevKey('2027-01-01')).toBe('2026-12-31');
    expect(prevKey('2028-03-01')).toBe('2028-02-29');
    expect(prevKey('2026-03-30')).toBe('2026-03-29'); // AB yaz saati Pazar
    expect(prevKey('2026-11-02')).toBe('2026-11-01');
    for (const k of ['2026-12-02', '2028-02-29']) expect(validKey(k), k).toBe(true);
    for (const k of ['2026-02-30', '2026-13-01', '26-12-02', '', null, 5])
      expect(validKey(k), String(k)).toBe(false);
    expect(weekdayOf('2026-12-02')).toBe(3); // Çarşamba
    expect(dateLabel('2026-12-02')).toBe('2 Ara');
    expect(dateLabel('2027-01-14')).toBe('14 Oca');
  });
});

describe('R21 plan: aynı tarih → aynı vaka', () => {
  const KEYS = Array.from({ length: 60 }, (_, i) => dateKey(Date.UTC(2026, 11, 1) + i * 24 * HOUR, 0));
  it('aynı tarih → aynı persona, gün kuralı, gündem, lanet, tohum; farklı tarihler farklı tohum', () => {
    for (const k of KEYS) expect(dailyPlan(k), k).toEqual(dailyPlan(k));
    expect(new Set(KEYS.map(dailySeed)).size).toBe(KEYS.length);
    const a = dailyPlan('2026-12-02');
    expect(a.key).toBe('2026-12-02');
    expect(agendaOf(a.agenda)).toBeTruthy();
    if (a.curse) expect(curseOf(a.curse)).toBeTruthy();
  });
  it('persona 4 ana personadan, hepsi zamanla gelir; hafta içi gerçek gün kuralı, hafta sonu tohumdan', () => {
    const seen = new Set(KEYS.map((k) => dailyPlan(k).persona));
    expect([...seen].sort()).toEqual(['ibo', 'mahmut', 'pinar', 'serkan']);
    for (const k of KEYS) {
      const p = dailyPlan(k),
        wd = weekdayOf(k);
      if (wd >= 1 && wd <= 5) expect(p.dayIdx, k).toBe(wd - 1);
      expect(p.dayIdx).toBeGreaterThanOrEqual(0);
      expect(p.dayIdx).toBeLessThan(5);
      expect(p.week).toBe(F3_DAILY.tune.week);
      expect(p.day).toBe((p.week - 1) * 5 + p.dayIdx);
    }
  });
  it('aynı tarih → ilk 3 terfinin kartları aynı (kart akışı tarihten tohumlu); tarihler arasında değişir', () => {
    for (const k of KEYS.slice(0, 20)) expect(firstThree(k), k).toEqual(firstThree(k));
    const distinct = new Set(KEYS.slice(0, 20).map((k) => JSON.stringify(firstThree(k))));
    expect(distinct.size).toBeGreaterThan(10);
  });
  it('gündem ve lanet geçmişten bağımsız (oyuncunun hist / dayPick kaydı vakayı değiştirmez)', () => {
    // plan kayıt okumaz: imza yalnız tarih + veri
    const d: DailyData = { ...F3_DAILY, tune: { ...F3_DAILY.tune, personas: ['mahmut'] } };
    for (const k of KEYS.slice(0, 10)) expect(dailyPlan(k, d).persona).toBe('mahmut');
  });
});

describe('R21 puan ve kayıt: yalnız stats.daily + ilk deneme primi', () => {
  it('puan: devir + oyun saati + terfi + kazanma; NaN ve taşma korumalı', () => {
    const s = F3_DAILY.tune.score;
    expect(dailyScore({ kills: 300, t: 900, level: 11, win: true })).toBe(
      300 * s.kill + 900 * s.sec + 10 * s.level + s.win,
    );
    expect(dailyScore({ kills: 10, t: 2000, level: 1, win: false })).toBe(10 * s.kill + 900 * s.sec);
    expect(dailyScore({ kills: NaN, t: NaN, level: NaN, win: false })).toBe(0);
  });
  it('prim yalnız günün ilk denemesi (×0,5); ikinci deneme 0, ertesi gün yine ilk', () => {
    const sv = fresh();
    expect(dailyBegin(sv, '2026-12-02').first).toBe(true);
    let e = applyDailyEnd(sv, { key: '2026-12-02', score: 900, kills: 100, pay: pay(200), first: true });
    expect(e.prim).toBe(Math.round(200 * F3_DAILY.tune.pay));
    expect(sv.gold).toBe(100 + 100);
    expect(sv.stats?.daily).toEqual({ last: '2026-12-02', streak: 1, best: 900 });
    // aynı gün ikinci deneme: prim yok, en iyi güncellenir
    const b = dailyBegin(sv, '2026-12-02');
    expect(b.first).toBe(false);
    e = applyDailyEnd(sv, { key: '2026-12-02', score: 1200, kills: 150, pay: pay(300), first: b.first });
    expect(e).toMatchObject({ prim: 0, best: 1200, newBest: true, streak: 1 });
    expect(sv.gold).toBe(200);
    e = applyDailyEnd(sv, { key: '2026-12-02', score: 500, kills: 50, pay: pay(300), first: false });
    expect(e).toMatchObject({ prim: 0, best: 1200, newBest: false });
    // ertesi gün: ilk deneme, seri 2, en iyi sıfırdan
    expect(dailyBegin(sv, '2026-12-03').first).toBe(true);
    expect(sv.stats?.daily).toEqual({ last: '2026-12-03', streak: 2, best: 0 });
    // bir gün atlandı: seri 1
    dailyBegin(sv, '2026-12-05');
    expect(sv.stats?.daily?.streak).toBe(1);
    // saat geri alındı: kayıt değişmez, prim yok
    const before = JSON.stringify(sv);
    expect(dailyBegin(sv, '2026-12-04').first).toBe(false);
    expect(JSON.stringify(sv)).toBe(before);
  });
  it('başlık satırı durumu: oynanmadı / bugün N puan; seri dün ya da bugün oynandıysa', () => {
    const sv = fresh({ stats: { ...emptyStats(), daily: { last: '2026-12-02', streak: 3, best: 1240 } } });
    expect(dailyRow(sv, '2026-12-02')).toEqual({ played: true, best: 1240, streak: 3 });
    expect(dailyRow(sv, '2026-12-03')).toEqual({ played: false, best: 0, streak: 3 });
    expect(dailyRow(sv, '2026-12-05')).toEqual({ played: false, best: 0, streak: 0 });
    expect(dailyRow(fresh(), '2026-12-05')).toEqual({ played: false, best: 0, streak: 0 });
    // bozuk alan: yok sayılır
    const bad = fresh({ stats: { ...emptyStats(), daily: { last: 'dün', streak: NaN, best: -4 } } });
    expect(dailyRow(bad, '2026-12-02')).toEqual({ played: false, best: 0, streak: 0 });
    expect(dailyText('daily.today', { n: 1240 })).toContain('1.240');
    expect(dailyText('daily.rule')).toContain('0,5');
  });
  it('Vaka sonu asıl günden geçmez: applyDailyEnd gün, gündem, seri, hist, secim, hedef, Not alanlarına dokunmaz', () => {
    const base = fresh({
      agenda: 'sakin',
      curse: 'cay',
      dayPick: { key: '7:9:pinar', agenda: 'sakin', curses: ['cay'] },
      hist: { 'agenda:pinar': ['sakin'] },
      secim: { murat: 'a' } as unknown as SaveData['secim'],
      goals: { v: 1, c: { maxW: 3 }, done: ['g1'], seen: ['g1'] },
      grade: { open: 2, pick: 1 } as unknown as SaveData['grade'],
      stats: { ...emptyStats(), streak: 4, bestStreak: 5, secs: 1000 },
    });
    const sv = structuredClone(base);
    dailyBegin(sv, '2026-12-02');
    applyDailyEnd(sv, { key: '2026-12-02', score: 800, kills: 90, pay: pay(120), first: true });
    const { gold, stats, ...rest } = sv;
    const { gold: g0, stats: s0, ...rest0 } = base;
    expect(rest).toEqual(rest0);
    expect(gold).toBe(g0 + 60);
    expect({ ...stats, daily: undefined }).toEqual({ ...s0, daily: undefined });
    // karşılaştırma: asıl gün sonu bu alanları değiştirir (test duyarlı)
    const day = structuredClone(base);
    applyDayEnd(
      day,
      { win: true, kills: 90, level: 5, t: 900, rule: 'car', quick: true },
      payout({ win: true, kills: 90, level: 5, t: 900, rule: 'car', quick: true }),
      null,
    );
    expect(day.day).toBe(base.day + 1);
    expect(day.agenda).toBeNull();
    expect(day.runs).toBe(base.runs + 1);
  });
});

describe('R21 sahne kaydı: Save.hold run boyunca diske yazmaz, bitince yalnız izinli alanlar kalır', () => {
  const store = new Map<string, string>();
  const KEY = 'of_save_phaser_v1';
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    Save.load(
      fresh({
        agenda: 'sakin',
        curse: null,
        dayPick: { key: '7:9:pinar', agenda: 'sakin', curses: [] },
        hist: { 'mood:pinar': ['a'] },
        stats: { ...emptyStats(), streak: 2 },
      }) as unknown as Record<string, unknown>,
    );
  });
  afterEach(() => {
    if (Save.held) Save.release();
    vi.unstubAllGlobals();
  });
  /** run içinde oyunun yaptığı tipik yazımlar (ruh hali/replik geçmişi, seçim, görülen boss, hedef sayacı) */
  const playRun = () => {
    const sv = Save.data;
    sv.hist = remember(sv.hist ?? {}, 'mood', 'pinar', 'yorgun');
    sv.secim = { murat: 'cut' } as unknown as SaveData['secim'];
    (sv.seenBoss ??= []).push('hayro');
    sv.goals = { v: 9, c: { maxW: 4 }, done: [], seen: [] };
    sv.lastMood = 'yorgun';
    Save.write();
  };
  it('tam Vaka: run içi yazımlar diske gitmez, bitişte kayıt = önceki + stats.daily + prim', () => {
    const before = structuredClone(Save.data),
      plan = dailyPlan('2026-12-02');
    const { first } = dailyEnter(plan);
    expect(first).toBe(true);
    const onDisk = store.get(KEY);
    // run boyunca bellekte günün değerleri, diskte değil
    expect(Save.data.day).toBe(plan.day);
    expect(Save.data.agenda).toBe(plan.agenda);
    expect(Save.data.dayPick).toBeNull();
    playRun();
    expect(store.get(KEY)).toBe(onDisk);
    expect(JSON.parse(onDisk!).stats.daily).toEqual({ last: '2026-12-02', streak: 1, best: 0 });
    Save.release((sv) => applyDailyEnd(sv, { key: plan.key, score: 700, kills: 80, pay: pay(90), first }));
    const after = Save.data,
      { gold, stats, ...rest } = after,
      { gold: g0, stats: s0, ...rest0 } = before;
    expect(rest).toEqual(rest0); // gün, gündem, lanet, dayPick, hist, secim, hedef, seenBoss…
    expect(gold).toBe(g0 + 45);
    expect(stats?.streak).toBe(s0?.streak);
    expect(stats?.daily).toEqual({ last: '2026-12-02', streak: 1, best: 700 });
    expect(JSON.parse(store.get(KEY)!)).toEqual(JSON.parse(JSON.stringify(after)));
    // ikinci deneme: prim yok
    const again = dailyEnter(plan);
    expect(again.first).toBe(false);
    playRun();
    Save.release((sv) =>
      applyDailyEnd(sv, { key: plan.key, score: 300, kills: 30, pay: pay(90), first: again.first }),
    );
    expect(Save.data.gold).toBe(g0 + 45);
    expect(Save.data.stats?.daily?.best).toBe(700);
  });
  it('yarıda bırakılan Vaka (Ana menü / sahne kapandı): kayıt Vaka öncesi, yalnız deneme işaretli', () => {
    const before = structuredClone(Save.data);
    dailyEnter(dailyPlan('2026-12-02'));
    playRun();
    dailyAbort();
    expect(Save.held).toBe(false);
    const { stats, ...rest } = Save.data,
      { stats: s0, ...rest0 } = before;
    expect(rest).toEqual(rest0);
    expect(stats?.daily).toEqual({ last: '2026-12-02', streak: 1, best: 0 });
    expect({ ...stats, daily: undefined }).toEqual({ ...s0, daily: undefined });
    dailyAbort(); // ikinci kez zararsız
    expect(Save.data.gold).toBe(before.gold);
  });
  it('run içinde kayıt içe aktarılırsa tutma düşer (geri alma içe aktarılanı ezmez)', () => {
    dailyEnter(dailyPlan('2026-12-02'));
    Save.load(fresh({ gold: 5 }) as unknown as Record<string, unknown>);
    expect(Save.held).toBe(false);
    dailyAbort();
    expect(Save.data.gold).toBe(5);
  });
});

/** Test içinde kapalı R21 (JSON'daki onay ne olursa olsun); diğer maddeler sevkiyattaki gibi */
const SHUT = { ...F3_ITEMS, daily: { approved: false } };

describe('R21 kapı: kapalıyken oyun bugünkü gibi', () => {
  it('sevkiyatta açık (Cenk onayı 2026-12-03): başlık satırı kancasız, ilk mesaiden sonra', () => {
    // KAPI: approved true yalnız ölçüm + Cenk kararıyla; R21 açıldı
    expect(F3_DAILY.approved).toBe(true);
    for (const s of ['', '?test', '?faz3', '?f3=goals']) {
      expect(dailyOn(s), s).toBe(true);
      expect(dailyVisible({ runs: 1 }, s), s).toBe(true);
      expect(dailyVisible({ runs: 0 }, s), s).toBe(false);
    }
  });
  it('daily onaysız: başlık satırı yok; ?f3=daily yerel kanca açar, ilk mesaiden önce yine yok', () => {
    for (const s of ['', '?test', '?faz3', '?f3=goals']) {
      expect(dailyOn(s, SHUT), s).toBe(false);
      expect(dailyVisible({ runs: 50 }, s, SHUT), s).toBe(false);
    }
    expect(dailyOn('?test&f3=daily', SHUT)).toBe(true);
    expect(dailyVisible({ runs: 1 }, '?f3=daily', SHUT)).toBe(true);
    expect(dailyVisible({ runs: 0 }, '?f3=daily', SHUT)).toBe(false);
  });
  it('Vaka çağrılmadıkça kayıt hiç tutulmaz, write diske yazar (bugünkü akış)', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    expect(Save.held).toBe(false);
    Save.data.gold = 77;
    Save.write();
    expect(JSON.parse(store.get('of_save_phaser_v1')!).gold).toBe(77);
    vi.unstubAllGlobals();
  });
});
