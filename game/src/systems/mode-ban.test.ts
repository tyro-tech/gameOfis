import { describe, expect, it } from 'vitest';
import MODES_ from '../data/modes.json';
import { EVOS, PERSONA, WD } from '../data';
import { EVO_RULES, karneHint, readyEvos, recipeRows, zarfItems } from './evo-zarf';
import { handbookView } from './handbook';
import { kitOf } from './kits';
import { MODE_IDS, MODES, validateModes } from './mode';
import {
  BAN_RULES,
  NON_IV_BAN,
  banCd,
  banDesc,
  banDmg,
  banEvos,
  banKit,
  banLoadout,
  banOf,
  banRange,
  banSwap,
} from './mode-ban';
import { catalogView } from './catalog';
import { nextGoal } from './goals';
import { rollOptions, type Loadout } from './progression';
import { Rng } from './rng';
import { hm } from './interview';
import { IMPLEMENTED } from './weapons';
import type { SaveData } from './save';

// Cenk 2026-12-18: Mülakat Günü'nde Sunum Lazeri ve evrimi PROJEKSİYON yok. Kanıt yasak listesine bağlı:
// listedeki her silah ve evrimi için aynı denetimler (liste değişirse test kendiliğinden genişler).
const IV = banOf({ mode: 'survivor', iv: true })!;
const RULE = BAN_RULES[MODES.survivor.ban]!;
const EVO_BANNED = EVOS.filter((v) => IV.w.has(v.w) || IV.w.has(v.to));
const NOON = hm(EVO_RULES.zarf.after!);

describe('mode-ban: kural moddan (modes.json ban)', () => {
  it('Mülakat run’ı yasak listesi: lazer + PROJEKSİYON; veri doğrulanır', () => {
    expect(RULE.w).toContain('lazer');
    expect(IV.w.has('lazer')).toBe(true);
    expect(IV.w.has('projeksiyon')).toBe(true);
    for (const v of EVO_BANNED) expect(IV.w.has(v.to)).toBe(true);
    expect(validateModes(MODES_, Object.keys(PERSONA))).toEqual([]);
    const bad = structuredClone(MODES_) as { modes: { ban: string }[] };
    bad.modes[0].ban = 'yok';
    expect(validateModes(bad, Object.keys(PERSONA)).join()).toMatch(/ban/);
  });
  it('takvimli Survivor (?iv=0) ve diğer bütün modlar: yalnız Mülakat tarifleri (S2) yasak, başka kural yok', () => {
    const ivEvos = EVOS.filter((v) => v.iv).map((v) => v.to);
    expect(ivEvos.sort()).toEqual(['pano', 'zimba', 'zincirkase']);
    expect(NON_IV_BAN).not.toBeNull();
    expect([...NON_IV_BAN!.w].sort()).toEqual(ivEvos);
    for (const k of ['swap', 'dmg', 'cd', 'desc', 'range'] as const) expect(NON_IV_BAN![k]).toEqual({});
    expect(banOf({ mode: 'survivor', iv: false })).toBe(NON_IV_BAN);
    for (const m of MODE_IDS.filter((x) => x !== 'survivor')) {
      expect(banOf({ mode: m, iv: true })).toBe(NON_IV_BAN);
      expect(banOf({ mode: m, iv: false })).toBe(NON_IV_BAN);
    }
    // Mülakat run'ında Mülakat tarifleri serbest
    for (const id of ivEvos) expect(IV.w.has(id)).toBe(false);
    // Mülakat dışında silah/pasif/kit/hasar/bekleme aynı (yalnız evrim kimlikleri listede)
    expect(banDmg('latte', NON_IV_BAN)).toBe(1);
    expect(banCd('latte', NON_IV_BAN)).toBe(1);
    expect(banRange('latte', NON_IV_BAN, 140)).toBe(140);
    for (const p of Object.keys(PERSONA))
      expect(banKit(kitOf(p as never), NON_IV_BAN)).toBe(kitOf(p as never));
    expect(banOf(null)).toBeNull();
    expect(banLoadout(null)).toEqual({});
    expect(banEvos(null)).toBe(EVOS);
  });
  it('yerine geçen silah var, yasak değil, uygulanmış ve tek kimlik', () => {
    for (const id of RULE.w) {
      const s = banSwap(id, IV);
      expect(s).not.toBe(id);
      expect(IV.w.has(s)).toBe(false);
      expect(WD[s]).toBeTruthy();
      expect(IMPLEMENTED.has(s)).toBe(true);
    }
    expect(banSwap('latte', IV)).toBe('latte');
    expect(banSwap('lazer', null)).toBe('lazer');
  });
});

describe('mode-ban: persona ve kit', () => {
  it('hiçbir persona Mülakat’ta yasak silahla başlamaz (swap sonrası)', () => {
    for (const [id, p] of Object.entries(PERSONA)) {
      for (const w of [p.start, p.start2].filter(Boolean) as string[])
        expect(IV.w.has(banSwap(w, IV)), id).toBe(false);
    }
  });
  it('kit yakın listesinde yasak silah kalmaz; Erhan’ın lazer yakını excel olur', () => {
    for (const id of Object.keys(PERSONA)) {
      const k = banKit(kitOf(id), IV);
      if (!k) continue;
      for (const w of k.yakin) expect(IV.w.has(w), `${id} ${w}`).toBe(false);
      expect(new Set(k.yakin).size).toBe(k.yakin.length);
    }
    const erhan = kitOf('erhan')!;
    expect(erhan.yakin).toContain('lazer');
    expect(banKit(erhan, IV)!.yakin).toContain('excel');
    expect(banKit(erhan, null)).toBe(erhan);
  });
});

describe('mode-ban: terfi kartı, zarf, karne ipucu, El Kitabı, hedef', () => {
  it('terfi kartında yasak silah/evrim hiç çıkmaz (500 tohum × birkaç kadro, Erhan kiti dahil)', () => {
    const kits = [undefined, banKit(kitOf('erhan'), IV)];
    for (let s = 1; s <= 500; s++) {
      const l: Loadout = {
        w: s % 3 ? { latte: 1 } : { latte: 3, excel: 2 },
        pas: s % 2 ? {} : { monitor: 1 },
        kit: kits[s % 2],
        ...banLoadout(IV),
      };
      for (const o of rollOptions(l, new Rng(s), IMPLEMENTED, 'erhan', { faz2: true }))
        if ('id' in o) expect(IV.w.has(o.id), `tohum ${s}: ${o.id}`).toBe(false);
    }
  });
  it('yasaksız kadroda lazer terfi kartında çıkabilir (kontrol: test gerçekten süzgeci ölçüyor)', () => {
    let seen = false;
    for (let s = 1; s <= 500 && !seen; s++)
      for (const o of rollOptions({ w: { latte: 1 }, pas: {} }, new Rng(s), IMPLEMENTED, 'pinar', {
        faz2: true,
      }))
        if ('id' in o && o.id === 'lazer') seen = true;
    expect(seen).toBe(true);
  });
  it('zarf ve karne ipucu yasak evrimi vermez; tarif satırı ve El Kitabı göstermez', () => {
    for (const v of EVO_BANNED) {
      const l: Loadout = { w: { [v.w]: 3 }, pas: { [v.p]: 1 }, ...banLoadout(IV) };
      expect(readyEvos(l).some((x) => x.to === v.to)).toBe(false);
      const z = zarfItems(l, EVO_RULES.zarf, 'boss', NOON + 100, true);
      expect(z.items.some((i) => i.kind === 'evo' && i.id === v.to)).toBe(false);
      expect(karneHint({ w: { [v.w]: 3 } }, {}, IV.w)).toBeNull();
      // kontrol: yasaksız aynı kadro evrimi verir
      expect(readyEvos({ w: { [v.w]: 3 }, pas: { [v.p]: 1 } }).some((x) => x.to === v.to)).toBe(true);
    }
    const rows = recipeRows({}, IV.w);
    expect(rows.length).toBe(EVOS.length - EVO_BANNED.length);
    for (const r of rows) expect(IV.w.has(r.v.to) || IV.w.has(r.v.w)).toBe(false);
    expect(recipeRows({}).length).toBe(EVOS.length);
    const hb = handbookView({ unlocked: [], seen: 'all', recipes: {}, ban: IV.w });
    const hbAll = handbookView({ unlocked: [], seen: 'all', recipes: {} });
    // silah satırından da düşer (El Kitabı Silahlar: Sunum Lazeri ve PROJEKSİYON yok)
    const wBanned = catalogView('all').weapons.filter((w) => IV.w.has(w.id)).length;
    expect(wBanned).toBeGreaterThan(0);
    expect(hbAll.tabs.weapons.length - hb.tabs.weapons.length).toBe(EVO_BANNED.length + wBanned);
    expect(hb.tabs.weapons.some((r) => 'name' in r && r.name === WD.lazer.name)).toBe(false);
    expect(hb.count.weapons.total).toBe(hbAll.count.weapons.total - wBanned);
  });
  it('"Evrimler" hedefi Mülakat’ta yasak evrimi saymaz', () => {
    // goals.test.ts `all()`: bütün personalar açık → hedef "Evrimler"
    const sv = {
      ...{ runs: 10, fesih: 3, wins: 3, friWins: 1, bestKills: 2000, bestPay: 300, earned: 0, kills: 0 },
      seenUnlock: [],
    } as unknown as SaveData;
    const run = { persona: 'pinar' as const, w: {}, pas: {}, kills: 0 };
    expect(nextGoal(sv, { ...run, ban: IV.w })).toMatchObject({
      kind: 'evos',
      need: EVOS.length - EVO_BANNED.length,
    });
    expect(nextGoal(sv, run)).toMatchObject({ kind: 'evos', need: EVOS.length });
  });
});

describe('mode-ban dmg/cd/range: Mülakat (S2 Karar 1: Latte cezası ve menzil tavanı kalktı)', () => {
  it('Latte/Venti Mülakat’ta çarpansız, menzil 140 → veri; diğer modlarda bugünkü 140', () => {
    expect(RULE.dmg?.latte).toBeUndefined();
    expect(RULE.cd?.latte).toBeUndefined();
    expect(banDmg('latte', IV)).toBe(1);
    expect(banDmg('venti', IV)).toBe(1);
    expect(banCd('latte', IV)).toBe(1);
    expect(banCd('venti', IV)).toBe(1);
    expect(RULE.range?.latte).toBeGreaterThan(140);
    expect(banRange('latte', IV, 140)).toBe(RULE.range!.latte);
    expect(banRange('venti', IV, 140)).toBe(RULE.range!.venti);
    expect(banRange('atas', IV, 140)).toBe(140);
    for (const m of ['story', 'overtime'] as const)
      expect(banRange('latte', banOf({ mode: m }), 140)).toBe(140);
    expect(banRange('latte', banOf({ mode: 'survivor', iv: false }), 140)).toBe(140);
    expect(banRange('latte', null, 140)).toBe(140);
    expect(banDmg('atas', IV)).toBe(1);
    // İbrahim (Bedo 2026-12-18): Legacy Kod ve evrimi MONOLİT Mülakat'ta hafif zayıf
    expect(banDmg('legacy', IV)).toBeLessThan(1);
    expect(banDmg('monolit', IV)).toBe(banDmg('legacy', IV));
    expect(banDmg('legacy', banOf({ mode: 'story' }))).toBe(1);
    expect(banDmg('latte', null)).toBe(1);
    expect(banCd('latte', null)).toBe(1);
  });
});

describe('mode-ban desc: modda değişen mekaniğin kart açıklaması (Lodos konisi)', () => {
  it('Mülakat run’ında Lodos 1. seviye açıklaması moddan, diğer seviye ve modlarda wd.json', () => {
    expect(RULE.desc?.lodos?.[0]).toBeTruthy();
    expect(banDesc('lodos', 0, IV, 'wd')).toBe(RULE.desc!.lodos[0]);
    expect(banDesc('lodos', 1, IV, 'wd')).toBe('wd');
    expect(banDesc('atas', 0, IV, 'wd')).toBe('wd');
    expect(banDesc('lodos', 0, banOf({ mode: 'story' }), 'wd')).toBe('wd');
    expect(banDesc('lodos', 0, null, 'wd')).toBe('wd');
  });
});
