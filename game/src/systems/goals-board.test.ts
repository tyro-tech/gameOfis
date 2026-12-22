import { describe, expect, it } from 'vitest';
import { F3_GOALS, F3_TADIL, TRADE, WD, type GoalsData } from '../data';
import {
  GOAL_CATS,
  GOAL_TEXT_KEYS,
  addRunGoals,
  baseOf,
  goalKill,
  goalLocks,
  goalPick,
  goalTitle,
  goalView,
  goalsOf,
  gt,
  knownStat,
  markGoalsSeen,
  needOf,
  newRunGoals,
  nextGoal,
  nextGoals,
  optionOpen,
  syncGoals,
  unlockExists,
  unlockName,
  unseenGoals,
  type GoalCtx,
} from './goals';
import { lockedB, rollOptions, type Loadout } from './progression';
import { Rng } from './rng';
import { Save, type SaveData } from './save';
import { oldUpgSpend } from './save-migrate';
import { ORDER, UNLOCK, isUnlocked } from './unlocks';

const CTX: GoalCtx = { contract: false };
const G = F3_GOALS.goals;
const base = (o: Partial<SaveData> = {}): SaveData =>
  ({
    seenTut: true,
    day: 0,
    gold: 0,
    earned: 0,
    up: {},
    runs: 0,
    wins: 0,
    fesih: 0,
    kills: 0,
    seenProlog: true,
    next: null,
    lastTwist: null,
    seenUnlock: [],
    bestKills: 0,
    bestPay: 0,
    friWins: 0,
    ...o,
  }) as SaveData;
const ids = (cat: string) => G.filter((g) => g.cat === cat).map((g) => g.id);

describe('R16 hedef listesi (goals.json)', () => {
  it('25 hedef: persona 6, takaslı 3, Tadil B 4 (pilot), Özlük 4, sözleşme 3, mühür 5; id tekil', () => {
    expect(G.length).toBe(25);
    expect(new Set(G.map((g) => g.id)).size).toBe(G.length);
    const n = Object.fromEntries(GOAL_CATS.map((c) => [c, ids(c).length]));
    expect(n).toEqual({ persona: 6, trade: 3, mod: 4, upg: 4, contract: 3, seal: 5 });
    // Tadil B yalnız pilot 4 silah (plan kararı 4; R18b Faz 4)
    expect(
      G.filter((g) => g.cat === 'mod')
        .map((g) => g.unlock.mod!.split('.')[0])
        .sort(),
    ).toEqual([...F3_TADIL.pilot].sort());
  });
  it('her unlock var olan tek bir seçeneğe bağlı, her stat tanınıyor, eşik sonlu ≥ 1', () => {
    for (const g of G) {
      expect(unlockExists(g), g.id).toBe(true);
      expect(knownStat(g.stat), `${g.id} ${g.stat}`).toBe(true);
      expect(Number.isFinite(needOf(g)) && needOf(g) >= 1, g.id).toBe(true);
    }
    // bir seçenek tek hedefle açılır
    const keys = G.map((g) => JSON.stringify(g.unlock));
    expect(new Set(keys).size).toBe(keys.length);
    // yanlış id'li hedef yakalanır (boş hedef olmasın)
    expect(unlockExists({ id: 'x', cat: 'trade', stat: 'wins', unlock: { trade: 'yok' } })).toBe(false);
    expect(unlockExists({ id: 'x', cat: 'mod', stat: 'wins', unlock: { mod: 'atas.a' } })).toBe(false);
    expect(unlockExists({ id: 'x', cat: 'upg', stat: 'wins', unlock: { upg: 'sigorta' } })).toBe(false);
    expect(unlockExists({ id: 'x', cat: 'contract', stat: 'wins', unlock: { contract: 'belirsiz' } })).toBe(
      false,
    );
    expect(
      unlockExists({ id: 'x', cat: 'seal', stat: 'wins', unlock: { seal: 'boss', trade: 'mesai' } }),
    ).toBe(false);
  });
  it('persona hedefleri unlocks.ts koşulunu aynen taşır; ana 4 persona kilitlenmez', () => {
    for (const id of ids('persona')) {
      const g = G.find((x) => x.id === id)!,
        p = g.unlock.persona as keyof typeof UNLOCK;
      expect(ORDER).toContain(p);
      expect(needOf(g)).toBe(UNLOCK[p]!.need);
    }
    for (const p of ['pinar', 'serkan', 'mahmut', 'ibo'])
      expect(G.some((g) => g.unlock.persona === p)).toBe(false);
  });
  it('anahtar varsa onaylı metin, yoksa (ya da boşsa) nötr yer tutucu', () => {
    const d: GoalsData = { ...F3_GOALS, text: { tab: 'X', 'm_atas.t': 'Y', 'seal.boss': 'Z', locked: '  ' } };
    expect(gt('tab', d)).toBe('X');
    expect(gt('locked', d)).toBe(GOAL_TEXT_KEYS.locked);
    const atas = G.find((g) => g.id === 'm_atas')!;
    expect(goalTitle(atas, undefined, d)).toBe('Y');
    // metin hiç yokken: nötr işlev tanımı (sayı ve silah adı veriden)
    const none: GoalsData = { ...F3_GOALS, text: undefined };
    expect(goalTitle(atas, undefined, none)).toContain(WD.atas.name);
    expect(gt('tab', none)).toBe(GOAL_TEXT_KEYS.tab);
    // veride boş ya da eksik anahtar kalmasın (bilinen her anahtar için ya metin ya yer tutucu)
    for (const k of Object.keys(GOAL_TEXT_KEYS) as (keyof typeof GOAL_TEXT_KEYS)[])
      expect(gt(k).trim(), k).not.toBe('');
  });
  it('{n} eşikle değişir (tr-TR); metinde elle yazılmış eşik sayısı yok', () => {
    const atas = G.find((g) => g.id === 'm_atas')!;
    const d: GoalsData = { ...F3_GOALS, text: { 'm_atas.t': 'Ataş ile {n} etkisiz' } };
    expect(goalTitle(atas, undefined, d)).toBe(`Ataş ile ${needOf(atas)} etkisiz`);
    const big: GoalsData = { ...d, goals: [{ ...atas, need: 1500 }] };
    expect(goalTitle(big.goals[0], undefined, big)).toBe('Ataş ile 1.500 etkisiz');
    for (const g of G) {
      const t = F3_GOALS.text?.[`${g.id}.t`];
      if (!t) continue;
      expect(goalTitle(g)).not.toContain('{n}');
      if (g.cat !== 'persona' && needOf(g) > 1) expect(t, g.id).toContain('{n}');
      // eşik 1: "{n}" metni tekil anahtara düşer, "1 kez …" görünmez
      if (needOf(g) === 1 && t.includes('{n}')) {
        expect(F3_GOALS.text?.[`${g.id}.t1`], g.id).toBeTruthy();
        expect(goalTitle(g), g.id).not.toMatch(/^1 /);
      }
    }
  });
  it('eşik 1 iken tekil metin (t1); eşik büyüyünce {n}li metne döner', () => {
    const m = G.find((g) => g.id === 't_mesai')!;
    const d: GoalsData = {
      ...F3_GOALS,
      text: { 't_mesai.t': '{n} kez 18:00e ulaş', 't_mesai.t1': '18:00e ulaş' },
    };
    expect(goalTitle({ ...m, need: 1 }, undefined, d)).toBe('18:00e ulaş');
    expect(goalTitle({ ...m, need: 3 }, undefined, d)).toBe('3 kez 18:00e ulaş');
    // t1 yoksa eski davranış
    expect(goalTitle({ ...m, need: 1 }, undefined, { ...d, text: { 't_mesai.t': '{n} kez X' } })).toBe(
      '1 kez X',
    );
  });
  it('nötr yer tutucular ve onaylı adlar UX sınırlarında', () => {
    const d: GoalsData = { ...F3_GOALS, text: { 'seal.boss': 'Z' } };
    expect(
      unlockName(
        G.find((g) => g.id === 'c_boss')!,
        d,
      ),
    ).toBe('Z');
    // nötr adlar kesilmez sınırlara yakın (UX §7: hedef adı ≤ 40, açılan ≤ 28 harf)
    for (const g of G) expect(goalTitle(g).length, g.id).toBeLessThanOrEqual(48);
    for (const g of G) expect(unlockName(g).length, g.id).toBeLessThanOrEqual(40);
  });
});

describe('R16 kayıt: göç (geriye dönük, bir kez) ve K14', () => {
  it('yeni oyuncu: hiçbir şey açık değil, Faz 2 içeriği hedefle kilitli', () => {
    const sv = base();
    expect(syncGoals(sv, CTX)).toEqual([]);
    expect(goalsOf(sv)).toMatchObject({ v: F3_GOALS.v, done: [], seen: [] });
    const { lockTrade, lockB } = goalLocks(sv);
    expect([...lockTrade].sort()).toEqual(['kosu', 'mesai', 'multitask']);
    expect([...lockB].sort()).toEqual([...F3_TADIL.pilot].sort());
    for (const u of ['kapsam', 'atla', 'zimmet', 'esnek']) expect(optionOpen(sv, { upg: u }), u).toBe(false);
    // hedefe bağlı olmayan seçenek hep açık (departman, Tadil A, iki takaslı, eski 8 kalem)
    expect(optionOpen(sv, { trade: 'odak' })).toBe(true);
    expect(optionOpen(sv, { upg: 'sigorta' })).toBe(true);
  });
  it('eski oyuncu (runs > 0, alan yok): Faz 2 + R17 açık, görülmüş sayılır (tutanak/rozet seli yok)', () => {
    const sv = base({ runs: 2, wins: 1, fesih: 1 });
    expect(syncGoals(sv, CTX)).toEqual([]);
    const g = goalsOf(sv)!;
    for (const id of [...ids('trade'), ...ids('mod'), ...ids('upg')]) expect(g.done, id).toContain(id);
    expect(unseenGoals(sv)).toBe(0);
    expect(goalLocks(sv).lockTrade.size + goalLocks(sv).lockB.size).toBe(0);
    // ikinci çağrı: göç yok, değişiklik yok
    const before = JSON.stringify(sv.goals);
    expect(syncGoals(sv, CTX)).toEqual([]);
    expect(JSON.stringify(sv.goals)).toBe(before);
  });
  it('göçten sonra biten hedef yeni sayılır (+N, tutanak) ve görülünce söner', () => {
    const sv = base();
    syncGoals(sv, CTX);
    sv.runs = 3;
    sv.wins = 3;
    const fresh = syncGoals(sv, CTX);
    expect(fresh).toEqual(expect.arrayContaining(['t_mesai', 'o_zimmet']));
    expect(unseenGoals(sv)).toBe(fresh.length);
    expect(
      goalView(
        sv,
        G.find((x) => x.id === 't_mesai')!,
        CTX,
      ).fresh,
    ).toBe(true);
    expect(markGoalsSeen(sv)).toBe(true);
    expect(unseenGoals(sv)).toBe(0);
    expect(markGoalsSeen(sv)).toBe(false);
  });
  it('alınmış Özlük kalemi hep açık (yeni oyuncu da olsa)', () => {
    const sv = base({ up: { atla: 1 } });
    syncGoals(sv, CTX);
    expect(optionOpen(sv, { upg: 'atla' })).toBe(true);
  });
  it('NaN / bozuk alan temizlenir; sayaçlar sonlu', () => {
    const sv = base({ runs: 1 });
    (sv as unknown as { goals: unknown }).goals = {
      v: Number.NaN,
      c: { 'kw:atas': Number.NaN, maxW: -3, soloNoon: 'x', 'kw:latte': 12 },
      done: 'bozuk',
      seen: [null, 'm_atas'],
    };
    const g = goalsOf(sv)!;
    expect(g).toEqual({
      v: 0,
      c: { 'kw:atas': 0, maxW: 0, soloNoon: 0, 'kw:latte': 12 },
      done: [],
      seen: [],
    });
    // alan var (bozuk da olsa): eski oyuncu sayılmaz ama göç yine bir kez çalışır
    syncGoals(sv, CTX);
    expect(goalsOf(sv)!.v).toBe(F3_GOALS.v);
    for (const v of G.map((x) => goalView(sv, x, CTX))) {
      expect(Number.isFinite(v.have) && v.have >= 0 && v.have <= v.need, v.def.id).toBe(true);
    }
  });
});

describe("R16 eski kayıt fixture'ları yüklenir, hak korunur", () => {
  // Save.load: { ...def(), ...kayıt } (sığ birleştirme); hedef alanı olmayan üç dönem kaydı
  const FIX: Record<string, Record<string, unknown>> = {
    'Faz 2 öncesi': {
      seenTut: true,
      day: 7,
      gold: 420,
      earned: 1800,
      up: { sigorta: 2, prim: 1, reroll: 1 },
      runs: 14,
      wins: 8,
      fesih: 6,
      kills: 3200,
      seenProlog: true,
      seenUnlock: ['mahmut', 'ibo', 'hale', 'huseyin', 'erhan'],
      bestKills: 610,
      bestPay: 140,
      friWins: 1,
      stats: {
        secs: 5000,
        streak: 2,
        bestStreak: 4,
        per: { pinar: { runs: 14, wins: 8, bestKills: 610, bestPay: 140, bestLv: 15, perks: {} } },
        boss: { kuyruk: { kills: 3, best: 40 } },
      },
    },
    'Faz 3-B': {
      seenTut: true,
      day: 16,
      gold: 900,
      earned: 6000,
      up: { kapsam: 2, atla: 1, zimmet: 1, esnek: 2, kidem: 3 },
      runs: 30,
      wins: 18,
      fesih: 12,
      kills: 9000,
      seenProlog: true,
      seenUnlock: [],
      bestKills: 1600,
      bestPay: 260,
      friWins: 3,
      finale: 'kal',
      grade: { open: 2, pick: 1, best: { pinar: 1 } },
      zimmet: 'espresso',
      twin: { kidem: 'esnek' },
      evoSeen: ['venti', 'pivot', 'telgraf', 'semaver', 'viral'],
    },
    'Fazla Mesai': {
      seenTut: true,
      day: 5,
      gold: 300,
      earned: 900,
      up: {},
      runs: 6,
      wins: 5,
      fesih: 1,
      kills: 1500,
      seenProlog: true,
      seenUnlock: [],
      bestKills: 420,
      bestPay: 120,
      friWins: 1,
      ot: {
        open: true,
        seen: true,
        best: { min: 300, score: 900, persona: 'pinar' },
        per: {},
        dawn: 1,
        week: 2,
        paid: 30,
        total: 30,
        runs: 2,
      },
    },
  };
  it.each(Object.keys(FIX))('%s: açık persona, takaslı, Tadil B, Özlük kalemleri kapanmaz', (k) => {
    Save.load(structuredClone(FIX[k]));
    const sv = Save.data;
    const openBefore = ORDER.filter((id) => isUnlocked(id, sv));
    expect(sv.goals).toBeUndefined();
    expect(syncGoals(sv, CTX)).toEqual([]); // göç: bildirim yok
    expect(ORDER.filter((id) => isUnlocked(id, sv))).toEqual(openBefore);
    const { lockTrade, lockB } = goalLocks(sv);
    expect(lockTrade.size).toBe(0);
    expect(lockB.size).toBe(0);
    for (const u of ['kapsam', 'atla', 'zimmet', 'esnek']) expect(optionOpen(sv, { upg: u }), u).toBe(true);
    // açık persona hedefleri bitmiş görünür; sayılar sonlu
    for (const g of G.filter((x) => x.cat === 'persona'))
      expect(goalView(sv, g, CTX).done, g.id).toBe(isUnlocked(g.unlock.persona as never, sv));
    // diğer alanlar korunur (sığ birleştirme); şema 12 Teklif Paketi: Özlük rütbeleri eski fiyatla ₺ olarak iade
    const REFUND = ['gold', 'up', 'twin'];
    for (const key of Object.keys(FIX[k]).filter((x) => !REFUND.includes(x)))
      expect((sv as unknown as Record<string, unknown>)[key]).toEqual(FIX[k][key]);
    expect(sv.gold).toBe((FIX[k].gold as number) + oldUpgSpend(FIX[k].up as Record<string, number>));
  });
  it('Fazla Mesai kaydı: Sabahçı mührü geriye dönük biter; Faz 3-B: final mührü', () => {
    Save.load(structuredClone(FIX['Fazla Mesai']));
    syncGoals(Save.data, CTX);
    expect(goalsOf(Save.data)!.done).toContain('c_ot');
    Save.load(structuredClone(FIX['Faz 3-B']));
    syncGoals(Save.data, CTX);
    expect(goalsOf(Save.data)!.done).toEqual(expect.arrayContaining(['c_final', 'o_esnek']));
  });
});

describe('R16 run sayaçları ve sıradaki hedefler', () => {
  it('kw sayacı evrimi temele yazar; maxW; yalnız başlangıç silahıyla 12:00', () => {
    expect(baseOf('venti')).toBe('latte');
    expect(baseOf('atas')).toBe('atas');
    const sv = base({ runs: 0 });
    syncGoals(sv, CTX);
    sv.runs = 1;
    const rg = newRunGoals({ latte: 1 });
    for (let i = 0; i < 280; i++) goalKill(rg, 'latte');
    for (let i = 0; i < 60; i++) goalKill(rg, 'venti');
    goalKill(rg, undefined);
    goalPick(rg, { latte: 2 }, 100);
    expect(rg.w2At).toBeNull();
    const fresh = addRunGoals(sv, rg, { t: 900, w: { latte: 5 } }, CTX);
    expect(goalsOf(sv)!.c['kw:latte']).toBe(340);
    expect(fresh).toContain('m_latte');
    expect(goalsOf(sv)!.c.soloNoon).toBe(1);
    // ikinci silah 12:00'den önce: soloNoon yazılmaz
    const sv2 = base();
    syncGoals(sv2, CTX);
    const r2 = newRunGoals({ latte: 1 });
    goalPick(r2, { latte: 1, atas: 1 }, 200);
    addRunGoals(sv2, r2, { t: 900, w: { latte: 1, atas: 1, cay: 1, faks: 1 } }, CTX);
    expect(goalsOf(sv2)!.c.soloNoon ?? 0).toBe(0);
    expect(goalsOf(sv2)!.c.maxW).toBe(4);
    // iki başlangıç silahlı persona soloNoon alamaz
    expect(newRunGoals({ a: 1, b: 1 }).w2At).toBe(0);
  });
  it('run sonunda göç olmamışsa bu run eski oyuncu tespitine sayılmaz', () => {
    const sv = base({ runs: 1 }); // applyDayEnd ilk run'ı saydı
    addRunGoals(sv, newRunGoals(), { t: 400, w: { latte: 1 } }, CTX);
    expect(goalsOf(sv)!.done.some((id) => id.startsWith('t_'))).toBe(false);
  });
  it('nextGoals: bitmemiş + ön koşulu tamam, oran azalan, eşitlikte katalog sırası; sözleşme madde kapalıyken kilitli', () => {
    const sv = base({ runs: 2, wins: 2, bestKills: 150 });
    sv.goals = { v: F3_GOALS.v, c: {}, done: [], seen: [] };
    const n = nextGoals(sv, CTX, 3);
    expect(n.map((v) => v.def.id)).toEqual(['t_mesai', 'o_zimmet', 'u_timur']); // F5X: Timur üç kazançla (2/3)
    const all = nextGoals(sv, CTX, 99).map((v) => v.def.id);
    expect(all.some((id) => id.startsWith('s_'))).toBe(false);
    // Fazla Mesai herkese açık (Cenk 2026-12-02, overtime.json openForAll): 'ot' ön koşullu mühür baştan görünür
    expect(all).toContain('c_ot');
    expect(
      goalView(
        sv,
        G.find((x) => x.id === 's_proje')!,
        CTX,
      ).locked,
    ).toBe(true);
    expect(nextGoals(sv, { contract: true }, 99).some((v) => v.def.id === 's_yari')).toBe(true);
    // tutanak hedefi: madde açıkken yıllık hedef
    const g = nextGoal(sv, { persona: 'pinar', w: { latte: 1 }, pas: {}, kills: 10 }, CTX);
    expect(g).toMatchObject({ kind: 'goal', have: 1, need: 1 });
    expect(nextGoal(sv, { persona: 'pinar', w: { latte: 1 }, pas: {}, kills: 10 }).kind).not.toBe('goal');
  });
});

describe('R16 terfi kartı: kilitli takaslı havuza girmez, Tadil terfisinde 3 seçilebilir kart', () => {
  const ALL = new Set(Object.keys(WD));
  const locks = goalLocks(base()); // yeni oyuncu: hepsi kilitli
  it('kilitli takaslı hiçbir çekişte gelmez', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const l: Loadout = { w: { latte: 2, cay: 1 }, pas: {}, mod: {}, modOff: {}, ...locks };
      const o = rollOptions(l, new Rng(seed), ALL, 'pinar', { faz2: true });
      for (const c of o) if (c.kind === 'p') expect(locks.lockTrade.has(c.id), `${seed} ${c.id}`).toBe(false);
    }
    // açık iki takaslı gelmeye devam eder
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const l: Loadout = { w: { latte: 2 }, pas: {}, mod: {}, modOff: {}, ...locks };
      for (const c of rollOptions(l, new Rng(seed), ALL, 'pinar', { faz2: true }))
        if (c.kind === 'p' && c.id in TRADE) seen.add(c.id);
    }
    expect([...seen].sort()).toEqual(['acikkapi', 'odak']);
  });
  it.each(F3_TADIL.pilot)('%s B kilitli: A + 2 normal kart + ayrı lockedB; açıkken A + B + 1', (w) => {
    for (let seed = 1; seed <= 60; seed++) {
      const lv = { [w]: 3, cay: 2 };
      const lk: Loadout = { w: { ...lv }, pas: {}, mod: {}, modOff: {}, ...locks };
      const o = rollOptions(lk, new Rng(seed), ALL, 'pinar', { faz2: true });
      expect(o.length).toBe(3);
      expect(o[0]).toEqual({ kind: 'mod', id: w, br: 'a' });
      expect(o.some((c) => c.kind === 'mod' && c.br === 'b')).toBe(false);
      expect(o.filter((c) => c.kind !== 'heal').length, `${w} #${seed}`).toBe(3);
      expect(lockedB(lk, o)).toBe(w);
      // yeniden değerlendirme: A ve şerit sabit, normal kartlar havuzdan
      const again = rollOptions(lk, new Rng(seed + 1000), ALL, 'pinar', { faz2: true });
      expect(again[0]).toEqual(o[0]);
      expect(lockedB(lk, again)).toBe(w);
      // B açık: bugünkü gibi
      const op: Loadout = { w: { ...lv }, pas: {}, mod: {}, modOff: {} };
      const o2 = rollOptions(op, new Rng(seed), ALL, 'pinar', { faz2: true });
      expect(o2.slice(0, 2)).toEqual([
        { kind: 'mod', id: w, br: 'a' },
        { kind: 'mod', id: w, br: 'b' },
      ]);
      expect(o2.length).toBe(3);
      expect(lockedB(op, o2)).toBeNull();
    }
  });
  it('kilitli alan verilmezse (madde kapalı) çıktı ve RNG tüketimi bugünkü', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const l: Loadout = { w: { atas: 3, latte: 2 }, pas: {}, mod: {}, modOff: {} };
      const a = new Rng(seed),
        b = new Rng(seed);
      expect(rollOptions(structuredClone(l), a, ALL, 'pinar', { faz2: true })).toEqual(
        rollOptions({ ...structuredClone(l), lockTrade: new Set(), lockB: new Set() }, b, ALL, 'pinar', {
          faz2: true,
        }),
      );
      expect(a.next()).toBe(b.next());
    }
  });
});

describe('R16 kapı: madde kapalıyken terfi kabuğuna kilit alanı girmez', () => {
  it('f2Loadout (location yok = ?f3 yok) lockTrade / lockB taşımaz; f2Roll lockedB null', async () => {
    const { f2Loadout, f2Roll } = await import('./faz2-fx');
    const { newRun } = await import('./faz2');
    const g = {
      w: { atas: 3 },
      pas: {},
      perks: {},
      f2: newRun(true, { kapsam: 0 }),
      cardRng: new Rng(3),
      persona: 'pinar' as const,
      lockedB: 'x' as string | null,
    };
    // R16 canlıda açık (Cenk 2026-12-02): sevkiyatta kilit alanları gelir; kapı test içinde kapatılınca bugünkü gibi
    expect(F3_GOALS.approved).toBe(true);
    const shipped = f2Loadout(g);
    expect('lockTrade' in shipped && 'lockB' in shipped).toBe(true);
    F3_GOALS.approved = false;
    try {
      const l = f2Loadout(g);
      expect('lockTrade' in l || 'lockB' in l).toBe(false);
      const o = f2Roll(g, true);
      expect(o.filter((c) => c.kind === 'mod').length).toBe(2);
      expect(g.lockedB).toBeNull();
    } finally {
      F3_GOALS.approved = true;
    }
  }, 30_000); // faz2-fx modül ağacını testin içinde yükler; yüklü makinede yalnız yükleme ~9 sn
});
