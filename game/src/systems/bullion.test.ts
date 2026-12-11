import { describe, expect, it } from 'vitest';
import { GOLD, type GoldData } from '../data';
import { GOLD_ART, GOLD_FRAMES, goldPixels } from '../art/gold-art';
import {
  addBag,
  bagCount,
  dropGold,
  emptyBag,
  goldFlag,
  goldLine,
  goldOn,
  goldSrc,
  liraOf,
  rollGold,
  stepGold,
  toastBody,
  toastQ,
  type GoldItem,
} from './bullion';
import { applyDayEnd, payout, type RunResult } from './meta';
import { Rng } from './rng';
import { streamRng } from './gen';
import { defaults } from './save-migrate';
import type { SaveData } from './save';
const defaultSave = () => defaults() as SaveData;

const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};
const D = GOLD;
const gramP = D.chance.norm,
  ceyP = D.kinds.ceyrek.chance!,
  tamP = D.kinds.tam.chance!;

describe('F6W gram altın: veri', () => {
  it('şans ve değer: CEO oranları (norm 6 : grup 10 : çeyrek 1 : tam 0,2) korunur, ölçek bot günüyle ÷5', () => {
    // CEO taslağı %0,6 / %1 / %0,1 / %0,02; bot günü ~1.400 devirmede primin yarısını aşıyordu (gold.json _chance)
    expect(D.chance.group / D.chance.norm).toBeCloseTo(10 / 6);
    expect(ceyP / D.chance.norm).toBeCloseTo(1 / 6);
    expect(tamP / D.chance.norm).toBeCloseTo(0.2 / 6);
    expect(D.chance.norm).toBeLessThanOrEqual(0.006);
    expect(D.kinds.ceyrek.mul).toBe(4);
    expect(D.kinds.tam.mul).toBe(10);
    expect(D.boss.n).toBe(3);
    expect(D.mini.n).toBe(1);
    expect(D.lira).toBeGreaterThan(0);
    expect(D.maxGround).toBeGreaterThan(0);
  });
  it('espri havuzları dolu (N1 onaylı), satırlar ≤ 32 karakter (toplama yazısı)', () => {
    expect(D.kinds.gram.q).toHaveLength(12);
    expect(D.kinds.ceyrek.q).toHaveLength(4);
    expect(D.kinds.tam.q).toHaveLength(2);
    for (const k of Object.values(D.kinds))
      for (const s of k.q) expect([...s].length, s).toBeLessThanOrEqual(32);
  });
});

describe('F6W gram altın: zar', () => {
  it('sıradan düşman: bantlar tam → çeyrek → gram, üstü boş', () => {
    expect(rollGold('norm', seq(0)).tam).toBe(1);
    expect(rollGold('norm', seq(tamP + 1e-6)).ceyrek).toBe(1);
    expect(rollGold('norm', seq(tamP + ceyP + 1e-6)).gram).toBe(1);
    expect(bagCount(rollGold('norm', seq(tamP + ceyP + gramP + 1e-6)))).toBe(0);
  });
  it('grup ana tipi sıradandan şanslı', () => {
    const x = tamP + ceyP + (gramP + D.chance.group) / 2; // norm'da boş, grupta gram
    expect(bagCount(rollGold('norm', seq(x)))).toBe(0);
    expect(rollGold('group', seq(x)).gram).toBe(1);
  });
  it('mini boss 1, boss 3 parça kesin; her parça nadir şansıyla terfi eder', () => {
    expect(rollGold('mini', seq(0.99))).toEqual({ gram: D.mini.n, ceyrek: 0, tam: 0 });
    expect(rollGold('boss', seq(0.99))).toEqual({ gram: 3, ceyrek: 0, tam: 0 });
    expect(rollGold('boss', seq(0.99, tamP + 1e-6, 0))).toEqual({ gram: 1, ceyrek: 1, tam: 1 });
  });
  it('istatistik: 1 milyon sıradan devirmede oranlar veriye yakın (tohumlu)', () => {
    const r = streamRng(42, 'gold'),
      t = emptyBag(),
      N = 1_000_000;
    for (let i = 0; i < N; i++)
      addBag(
        t,
        rollGold('norm', () => r.next()),
      );
    expect(t.gram / N).toBeGreaterThan(gramP * 0.85);
    expect(t.gram / N).toBeLessThan(gramP * 1.15);
    expect(t.ceyrek / N).toBeGreaterThan(ceyP * 0.7);
    expect(t.ceyrek / N).toBeLessThan(ceyP * 1.3);
    expect(t.tam).toBeGreaterThan(0);
  });
  it('kaynak: segment ve ödülsüz boss düşürmez; mini tipler ve grup işareti', () => {
    expect(goldSrc({ type: 'kseg', seg: true }, false)).toBeNull();
    expect(goldSrc({ type: 'can', boss: true }, false)).toBeNull();
    expect(goldSrc({ type: 'can', boss: true }, true)).toBe('boss');
    expect(goldSrc({ type: 'mudur' }, false, { ...D, mini: { types: ['mudur'], n: 1 } })).toBe('mini');
    // oyunda henüz mini boss yok: ağır sıradan düşmanlar kesin düşürmez (ekonomi taşıyordu)
    expect(D.mini.types).not.toContain('kidemli');
    expect(goldSrc({ type: 'kidemli' }, false)).toBe('norm');
    expect(goldSrc({ type: 'zombie', grp: true }, false)).toBe('group');
    expect(goldSrc({ type: 'zombie' }, false)).toBe('norm');
  });
});

describe('F6W gram altın: değer', () => {
  it('gram × lira, çeyrek ×4, tam ×10; bozuk/boş girdi 0', () => {
    expect(liraOf({ gram: 1, ceyrek: 0, tam: 0 })).toBe(D.lira);
    expect(liraOf({ gram: 0, ceyrek: 1, tam: 0 })).toBe(D.lira * 4);
    expect(liraOf({ gram: 0, ceyrek: 0, tam: 1 })).toBe(D.lira * 10);
    expect(liraOf(null)).toBe(0);
    expect(liraOf({ gram: NaN, ceyrek: -2 })).toBe(0);
  });
  it('toplama yazısı: gövde çeşidin adı + ₺; espri havuzdan, art arda aynı satır yok, boş havuzda null', () => {
    expect(toastBody({ gram: 1, ceyrek: 0, tam: 0 })).toBe(`GRAM ALTIN +₺${D.lira}`);
    expect(toastBody({ gram: 0, ceyrek: 1, tam: 0 })).toBe(`ÇEYREK ALTIN +₺${D.lira * 4}`);
    expect(toastBody({ gram: 0, ceyrek: 0, tam: 1 })).toBe(`TAM ALTIN +₺${D.lira * 10}`);
    const b = { gram: 1, ceyrek: 0, tam: 0 },
      a = toastQ(b, 0, null)!;
    expect(D.kinds.gram.q).toContain(a);
    for (let i = 0; i < 20; i++) expect(toastQ(b, i / 20, a)).not.toBe(a);
    const empty: GoldData = { ...D, kinds: { ...D.kinds, gram: { ...D.kinds.gram, q: [] } } };
    expect(toastQ(b, 0.3, null, empty)).toBeNull();
  });
  it('tutanak satırı: "Gram altın: N", nadir çeşitler ayrı, hiç yoksa null', () => {
    expect(goldLine({ gram: 2, ceyrek: 0, tam: 0 })).toBe(`Gram altın: 2 (+₺${D.lira * 2})`);
    expect(goldLine({ gram: 1, ceyrek: 1, tam: 0 })).toBe(`Gram altın: 1 · Çeyrek: 1 (+₺${D.lira * 5})`);
    expect(goldLine(emptyBag())).toBeNull();
    expect(goldLine(undefined)).toBeNull();
  });
});

describe('F6W gram altın: kapalı modlar', () => {
  const day = { rule: 'day', tutorial: false };
  it('Survivor gününde açık; eğitim, Fazla Mesai, Vaka kapalı', () => {
    expect(goldOn('', day)).toBe(true);
    expect(goldOn('', { rule: 'day', tutorial: true })).toBe(false);
    expect(goldOn('', { rule: 'overtime', tutorial: false })).toBe(false);
    expect(goldOn('', { rule: 'daily', tutorial: false })).toBe(false);
  });
  it('?gold=0 kapatır, ?gold=1 veri kapalıyken açar', () => {
    expect(goldOn('?test&gold=0', day)).toBe(false);
    expect(goldFlag('?gold=1', { on: false })).toBe(true);
    expect(goldFlag('', { on: false })).toBe(false);
  });
});

describe('F6W gram altın: yer ve çekim', () => {
  it('yer bütçesi: dolunca yeni nesne yok, en yakına eklenir (değer kaybolmaz)', () => {
    const items: GoldItem[] = [],
      one = { gram: 1, ceyrek: 0, tam: 0 };
    for (let i = 0; i < D.maxGround; i++) expect(dropGold(items, one, i * 100, 0)).not.toBeNull();
    expect(dropGold(items, { gram: 0, ceyrek: 1, tam: 0 }, 101, 0)).toBeNull();
    expect(items).toHaveLength(D.maxGround);
    expect(items[1].bag).toEqual({ gram: 1, ceyrek: 1, tam: 0 });
    expect(dropGold(items, emptyBag(), 0, 0)).toBeNull();
    expect(dropGold([], one, NaN, 0)).toBeNull();
  });
  it('mıknatıs alanında çekilir ve toplanır; alan dışında kalır', () => {
    const near: GoldItem = { x: 30, y: -8, bag: { gram: 1, ceyrek: 0, tam: 0 }, a: 0 },
      far: GoldItem = { x: 500, y: 0, bag: { gram: 1, ceyrek: 0, tam: 0 }, a: 0 },
      items = [near, far];
    let got: GoldItem[] = [];
    for (let i = 0; i < 120 && !got.length; i++) got = stepGold(items, 0, 0, 60, 1 / 60);
    expect(got).toEqual([near]);
    expect(near.got).toBe(true);
    expect(far.got).toBeFalsy();
    expect(far.x).toBe(500);
    expect(stepGold(items, NaN, 0, 60, 1 / 60)).toEqual([]);
  });
});

describe('F6W gram altın: ekonomi', () => {
  const run = (bullion?: RunResult['bullion']): RunResult => ({
    win: true,
    kills: 240,
    level: 10,
    t: 900,
    rule: 'pzt',
    bullion,
  });
  it('gün sonu: altın çarpansız prime eklenir, kasaya girer, tutanakta satır', () => {
    const a = defaultSave(),
      b = defaultSave(),
      p0 = payout(run()),
      p1 = payout(run({ gram: 2, ceyrek: 1, tam: 0 }));
    applyDayEnd(a, run(), p0, null);
    applyDayEnd(b, run({ gram: 2, ceyrek: 1, tam: 0 }), p1, null);
    const add = D.lira * 6;
    expect(p1.total - p0.total).toBe(add);
    expect(b.gold - a.gold).toBe(add);
    expect(b.earned - a.earned).toBe(add);
    expect(p1.log).toContain(`Gram altın: 2 · Çeyrek: 1 (+₺${add})`);
    expect(p0.log?.some((l) => l.startsWith('Gram altın')) ?? false).toBe(false);
  });
  it('kayıpta da toplanan altın kasaya girer', () => {
    const sv = defaultSave(),
      r = { ...run({ gram: 1, ceyrek: 0, tam: 0 }), win: false },
      p = payout(r),
      before = p.total;
    applyDayEnd(sv, r, p, null);
    expect(p.total).toBe(before + D.lira);
  });
  // bot günü (hızlı kapı, F6W): orta/güçlü ~1.400 devirme, sv 16, kazanılmış Pazartesi
  const bot = (): RunResult => ({ win: true, kills: 1400, level: 16, t: 900, rule: 'pzt' });
  it('değer: bir gram bot günü priminin ~%3ü', () => {
    const base = payout(bot()).total;
    expect(D.lira / base).toBeGreaterThan(0.02);
    expect(D.lira / base).toBeLessThan(0.05);
  });
  it('beklenen günlük altın primi "biraz" artırır: ödüllü 1 boss dahil ≤ %25, boss olmadan ≥ %5', () => {
    const base = payout(bot()).total,
      k = bot().kills,
      perKill = D.chance.norm + ceyP * D.kinds.ceyrek.mul + tamP * D.kinds.tam.mul, // ayrı bantlar
      norm = k * perKill * D.lira,
      boss = D.boss.n * D.lira;
    expect(norm / base).toBeGreaterThan(0.05);
    expect((norm + boss) / base).toBeLessThan(0.25);
  });
});

describe('F6W gram altın: görsel', () => {
  it('kareler: dikdörtgen ızgara, bilinen renkler, dış çizgi #15171c, gram 8×6', () => {
    for (const n of GOLD_FRAMES) {
      const rows = GOLD_ART[n];
      for (const r of rows) expect(r.length, n).toBe(rows[0].length);
      const f = goldPixels(n)!;
      expect(
        f.px.every((c) => c === null || /^#[0-9a-f]{6}$/.test(c)),
        n,
      ).toBe(true);
    }
    const g = goldPixels('gold_gram_0')!;
    expect([g.w, g.h]).toEqual([8, 6]);
    expect(g.px[1]).toBe('#15171c');
    expect(goldPixels('gold_ceyrek_0')!.w).toBeLessThan(goldPixels('gold_tam_0')!.w);
    expect(goldPixels('yok')).toBeNull();
  });
  it('rastgele akış: altın zarı ana RNG ile aynı diziyi üretmez (ayrı akış)', () => {
    expect(streamRng(7, 'gold').next()).not.toBe(new Rng(7).next());
  });
});
