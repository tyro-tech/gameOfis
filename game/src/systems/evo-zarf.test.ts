import { describe, expect, it } from 'vitest';
import ENV from '../data/envelope.json';
import { EVOS, PD, WD } from '../data';
import { hm } from './interview';
import { MODES, MODE_IDS } from './mode';
import { Rng } from './rng';
import { IMPLEMENTED } from './weapons';
import { rollOptions, type Loadout } from './progression';
import {
  EVO_RULES,
  cardEvoHint,
  envText,
  fullSwap,
  evoLoadout,
  evoRuleOf,
  karneHint,
  knownRecipes,
  markEvoHint,
  readyEvos,
  recipeRows,
  zarfEvoOk,
  zarfEvoRolls,
  zarfItems,
  zarfLira,
  zarfTriple,
  type EvoRule,
} from './evo-zarf';

const RULE = EVO_RULES.zarf;
const NOON = hm(RULE.after!);
const lo = (w: Record<string, number>, pas: Record<string, number> = {}): Loadout => ({ w, pas });

describe('evo-zarf: kural moddan (modes.json evo)', () => {
  it('yalnız Mülakat Günü Survivor run’ı zarf kuralında; diğer her mod ve takvimli Survivor bugünkü (null)', () => {
    expect(evoRuleOf({ mode: 'survivor', iv: true })).toBe(RULE);
    expect(evoRuleOf({ mode: 'survivor', iv: false })).toBeNull(); // takvimli gün = Hikâye motoru (kapı gün satırları)
    for (const m of MODE_IDS.filter((x) => x !== 'survivor')) {
      expect(evoRuleOf({ mode: m, iv: true })).toBeNull();
      expect(MODES[m].evo).toBe('card');
    }
    expect(evoRuleOf(null)).toBeNull();
  });
  it('kural yokken loadout’a alan eklenmez (rollOptions bayt bayt bugünkü)', () => {
    expect(evoLoadout(null)).toEqual({});
    expect(evoLoadout(RULE)).toEqual({ evoCard: false, ownW: RULE.ownW, evoOwnW: RULE.evoOwnW });
  });
});

describe('evo-zarf: terfi kartında evrim yok, kademe pahalı', () => {
  const ready = lo({ latte: 3 }, { espresso: 1 });
  it('hazır evrim kart ekranında çıkmaz; kuralsız aynı loadout’ta ilk kart evrim', () => {
    const base = rollOptions(ready, new Rng(7), IMPLEMENTED, 'pinar');
    expect(base[0]).toMatchObject({ kind: 'evo', id: 'venti' });
    for (let s = 1; s < 60; s++) {
      const o = rollOptions({ ...ready, ...evoLoadout(RULE) }, new Rng(s), IMPLEMENTED, 'pinar');
      expect(o.some((x) => x.kind === 'evo')).toBe(false);
    }
  });
  it('sahip olunan silahın kademe kartı daha seyrek (ownW, evoOwnW)', () => {
    const l = lo({ latte: 1, atas: 1 }, { espresso: 1 }),
      count = (x: Loadout) => {
        let n = 0;
        const r = new Rng(11);
        for (let i = 0; i < 1500; i++)
          n += rollOptions(x, r, IMPLEMENTED, 'pinar').filter((o) => o.kind === 'w' && x.w[o.id]).length;
        return n;
      };
    // 2026-12-18 (Bedo): ownW 0,7 → 1, evoOwnW 1 → 3 (orta ~1 evrim hedefi); kart kuralına göre (evoOwnW 8) yine seyrek
    expect(count({ ...l, ...evoLoadout(RULE) })).toBeLessThan(count(l) * 0.9);
  });
});

describe('evo-zarf: zarf içeriği', () => {
  it('saat ve kaynak: 12:00 öncesi ya da onay zinciri zarfı evrim vermez', () => {
    expect(zarfEvoOk(RULE, 'elite', NOON - 1)).toBe(false);
    expect(zarfEvoOk(RULE, 'elite', NOON)).toBe(true);
    expect(zarfEvoOk(RULE, 'boss', NOON + 100)).toBe(true);
    expect(zarfEvoOk(RULE, 'chain', NOON + 100)).toBe(false);
    expect(zarfEvoOk(RULE, 'boss', NaN)).toBe(false);
  });
  it('evoP: elit zarfı olasılıkla evrim verir (zar < p), boss zarfı hep; zar yalnız p < 1 kaynakta', () => {
    const p = RULE.evoP?.elite ?? 1;
    expect(p).toBeLessThan(1);
    expect(zarfEvoRolls(RULE, 'elite')).toBe(true);
    expect(zarfEvoRolls(RULE, 'boss')).toBe(false);
    expect(zarfEvoRolls(RULE, 'chain')).toBe(false);
    expect(zarfEvoOk(RULE, 'elite', NOON, p - 0.01)).toBe(true);
    expect(zarfEvoOk(RULE, 'elite', NOON, p)).toBe(false);
    expect(zarfEvoOk(RULE, 'boss', NOON, 0.99)).toBe(true);
    const l = lo({ latte: 3 }, { espresso: 1 });
    expect(zarfItems(l, RULE, 'elite', NOON, false, 0.999).items).toEqual([{ kind: 'pick' }]);
    expect(zarfItems(l, RULE, 'elite', NOON, false, 0).items[0]).toMatchObject({ kind: 'evo', id: 'venti' });
    // kural evoP taşımıyorsa zar yok, hep verir (bugünkü)
    const R0 = { ...RULE, evoP: undefined };
    expect(zarfEvoRolls(R0, 'elite')).toBe(false);
    expect(zarfEvoOk(R0, 'elite', NOON, 0.999)).toBe(true);
  });
  it('koşul tutarsa evrim, tutmazsa bugünkü ödül (+1 seçim); girdi loadout değişmez', () => {
    const l = lo({ latte: 3 }, { espresso: 1 });
    expect(zarfItems(l, RULE, 'boss', NOON, false).items).toEqual([
      { kind: 'evo', id: 'venti', from: 'latte' },
    ]);
    expect(l.w).toEqual({ latte: 3 });
    expect(zarfItems(l, RULE, 'boss', NOON - 1, false).items).toEqual([{ kind: 'pick' }]);
    expect(zarfItems(lo({ latte: 2 }, { espresso: 1 }), RULE, 'boss', NOON, false).items).toEqual([
      { kind: 'pick' },
    ]);
    expect(zarfItems(lo({ latte: 3 }), RULE, 'elite', NOON, false).items).toEqual([{ kind: 'pick' }]);
  });
  it('birden çok uygun evrim: kadro sırası (ilk alınan silah önce)', () => {
    const l = lo({ excel: 3, latte: 3 }, { espresso: 1 });
    expect(readyEvos(l).map((v) => v.to)).toEqual(['pivot', 'venti']);
    expect(zarfItems(l, RULE, 'boss', NOON, false).items[0]).toMatchObject({ id: 'pivot' });
  });
  it('3’lü: evrim + en düşük kademeli silah + en düşük kademeli pasif; eksik öğe +1 seçim', () => {
    const l = lo({ latte: 3, atas: 2, excel: 1 }, { espresso: 1, monitor: 2 });
    expect(zarfItems(l, RULE, 'boss', NOON, true).items).toEqual([
      { kind: 'evo', id: 'venti', from: 'latte' },
      { kind: 'w', id: 'excel', lv: 1 },
      { kind: 'p', id: 'espresso', lv: 1 },
    ]);
    // evrim yok, pasif yok: silah + iki seçim
    expect(zarfItems(lo({ atas: 1 }), RULE, 'elite', NOON - 50, true).items).toEqual([
      { kind: 'w', id: 'atas', lv: 1 },
      { kind: 'pick' },
      { kind: 'pick' },
    ]);
  });
  it('3’lü zar: oran veriden, yalnız elit/boss; bozuk sayı hayır', () => {
    expect(zarfTriple(RULE, 'boss', 0)).toBe(true);
    expect(zarfTriple(RULE, 'boss', RULE.triple!.boss!)).toBe(false);
    expect(zarfTriple(RULE, 'chain', 0)).toBe(false);
    expect(zarfTriple(RULE, 'elite', NaN)).toBe(false);
    const none: EvoRule = { src: 'zarf', from: ['boss'] };
    expect(zarfTriple(none, 'boss', 0)).toBe(false);
  });
});

describe('evo-zarf: gizli tarif + karne + metin', () => {
  it('karne: son kademeye çıkmış, açılmamış çift; açıldıysa ya da yoksa null', () => {
    expect(karneHint({ w: { atas: 3, latte: 3 } }, {})?.to).toBe('zimba'); // S2: Mülakat'ta ataşın tarifi var
    expect(karneHint({ w: { latte: 3 } }, {})?.to).toBe('venti');
    expect(karneHint({ w: { latte: 3 } }, { evoSeen: ['venti'] })).toBeNull();
    expect(karneHint({ w: { latte: 2 } }, {})).toBeNull();
    expect(karneHint({ w: { venti: 1 } }, {})).toBeNull();
  });
  it('ipucu kaydı tekrar yazmaz, bilinmeyen evrimi ve bozuk kaydı yok sayar', () => {
    const sv: { evoSeen?: string[]; evoHint?: string[] } = {};
    expect(markEvoHint(sv, 'venti')).toBe(true);
    expect(markEvoHint(sv, 'venti')).toBe(false);
    expect(markEvoHint(sv, 'yok')).toBe(false);
    expect([...knownRecipes({ evoSeen: 'bozuk' as never, evoHint: [1, 'pivot'] as never })]).toEqual([
      'pivot',
    ]);
  });
  it('kart çipi: tarif bilinmiyorsa yok, karnede görüldüyse ya da açıldıysa var; kuralsız bugünkü', () => {
    const l = lo({ latte: 2 }, { espresso: 1 }),
      o = { kind: 'w' as const, id: 'latte', lv: 2 };
    expect(cardEvoHint(l, o, null, {})).toBe(true);
    expect(cardEvoHint(l, o, RULE, {})).toBe(false);
    expect(cardEvoHint(l, o, RULE, { evoHint: ['venti'] })).toBe(true);
    expect(cardEvoHint(l, o, RULE, { evoSeen: ['venti'] })).toBe(true);
  });
  it('Kat Rehberi: kilitli / görülen / açık; açıkta evos.json txt', () => {
    const rows = recipeRows({ evoSeen: ['venti'], evoHint: ['pivot'] });
    expect(rows).toHaveLength(EVOS.length);
    expect(rows.slice(0, 2).map((r) => r.st)).toEqual(['open', 'seen']); // açılan üstte, kilitliler sonda
    const by = (to: string) => rows.find((r) => r.v.to === to)!;
    expect(by('venti')).toMatchObject({
      st: 'open',
      name: `${WD.latte.name} + ${PD.espresso.name} → ${WD.venti.name}`,
    });
    expect(by('venti').body).toBe(EVOS.find((v) => v.to === 'venti')!.txt);
    expect(by('pivot')).toMatchObject({ st: 'seen', body: null });
    expect(by('pivot').name).toBe(`${WD.excel.name} + ${PD.espresso.name} → ? · Kaşe bekliyor.`);
    expect(by('semaver')).toMatchObject({ st: 'locked', name: ENV.text.locked });
  });
  it('onaylı metin kelimesi kelimesine; approved false → nötr sistem metni; yer tutucu ek almaz', () => {
    expect(ENV.approved).toBe(true);
    expect(envText('stamp')).toBe('GELEN EVRAK');
    expect(envText('hint', { a: 'Excel', b: 'Çift Espresso' })).toBe(
      'Excel ile Çift Espresso henüz tanışmadı.',
    );
    const off = { ...ENV, approved: false };
    for (const k of Object.keys(ENV.text) as (keyof typeof ENV.text)[]) {
      expect(envText(k, {}, off)).toBe(ENV.sys[k]);
      expect(ENV.sys[k]).toBeTruthy();
    }
  });
});

describe('zarfa ₺ ve dolu build (loot paketi)', () => {
  it("tekli küçük, 3'lü büyük; kural yoksa 0", () => {
    expect(zarfLira(RULE, false)).toBeGreaterThan(0);
    expect(zarfLira(RULE, true)).toBeGreaterThan(zarfLira(RULE, false));
    expect(zarfLira({ ...RULE, lira: undefined }, true)).toBe(0);
  });
  it('build doluysa +1 seçim ₺ olur; can yarının altındaysa simit; dolu değilse bugünkü', () => {
    expect(fullSwap(RULE, false, 1)).toBeNull();
    expect(fullSwap(RULE, true, 1)).toEqual({ kind: 'lira', n: RULE.lira!.full });
    expect(fullSwap(RULE, true, 0.4)).toEqual({ kind: 'simit' });
    expect(fullSwap({ ...RULE, lira: undefined }, true, 1)).toBeNull();
  });
});
