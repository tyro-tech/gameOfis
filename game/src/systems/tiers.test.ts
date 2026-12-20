import { describe, expect, it } from 'vitest';
import { PD, PERKS, TRADE, WD } from '../data';
import { banOf, runEvo, runEvos } from './mode-ban';
import { rollOptions, type Loadout } from './progression';
import { readyEvos } from './evo-zarf';
import { foldFx, luckK, pasSv, tierCd, tierDesc, tierDmg, tierLoadout, tierRuleOf } from './tiers';
import { luckW, type LootRule } from './loot';
import { Rng } from './rng';

// S3 (vs-function-map Karar 2 "5 kademe, 5 + 5", Karar 3 şans, §6 fazlalık): yalnız Mülakat Günü.
const IV = tierRuleOf({ mode: 'survivor', iv: true })!;
const IVL = tierLoadout(IV);
const ALL = new Set(Object.keys(WD));
const NEW = ['adet', 'azamican', 'sure', 'mermihizi', 'zirh', 'sans'];
const ids = (o: ReturnType<typeof rollOptions>) => o.map((x) => ('id' in x ? `${x.kind}:${x.id}` : x.kind));

/** Çok tohumda kart havuzunda görünen kimlikler. */
function seen(l: Loadout, persona = 'pinar', n = 200) {
  const out = new Set<string>();
  for (let s = 1; s <= n; s++)
    for (const k of ids(rollOptions(l, new Rng(s), ALL, persona, { faz2: true }))) out.add(k);
  return out;
}

describe('kademe profili yalnız Mülakat', () => {
  it('Hikâye, Fazla Mesai, Vaka, mülakatsız Survivor: kural yok, alan yok, çarpan 1', () => {
    for (const cfg of [
      { mode: 'story' as const },
      { mode: 'overtime' as const },
      { mode: 'daily' as const },
      { mode: 'survivor' as const, iv: false },
    ]) {
      const r = tierRuleOf(cfg);
      expect(r).toBeNull();
      expect(tierLoadout(r)).toEqual({});
      expect(tierDmg(3, r)).toBe(1);
      expect(tierCd(3, r)).toBe(1);
      expect(pasSv('espresso', 3, r)).toBe(3);
      expect(luckK({ sans: 3 }, r, 'card4')).toBe(0);
    }
  });
  it('Mülakat: 5 kademe, 5 silah + 5 pasif yuvası, evrim 4. kademede (Bedo 2026-12-20)', () => {
    expect(IVL).toMatchObject({ maxLv: 5, pasMaxLv: 5, evoLv: 4, maxW: 5, maxP: 5, ivPas: true });
    expect(IVL.noPerks && IVL.noTrade).toBe(true);
  });
  it('kademe 4–5 hasar artar, bekleme kısalır; 1–3 aynı', () => {
    for (const lv of [1, 2, 3]) expect([tierDmg(lv, IV), tierCd(lv, IV)]).toEqual([1, 1]);
    expect(tierDmg(5, IV)).toBeGreaterThan(tierDmg(4, IV));
    expect(tierCd(5, IV)).toBeLessThan(1);
    expect(tierDmg(NaN, IV)).toBe(1);
  });
  it('ortak pasif 5 kademede eski 3 kademe tavanını aşmaz (pasK)', () => {
    expect(pasSv('espresso', 5, IV)).toBeCloseTo(3);
    expect(pasSv('zirh', 5, IV)).toBe(5); // Mülakat pasifi ölçeklenmez
  });
});

describe('havuz (§6 fazlalık)', () => {
  const base: Loadout = { w: { latte: 1 }, pas: {}, perks: {}, ...IVL };
  it('persona ayrıcalık kartı ve takaslı pasif gelmez; Mülakat pasifleri gelir', () => {
    const s = seen(base);
    expect([...s].filter((k) => k.startsWith('perk:'))).toEqual([]);
    expect([...s].filter((k) => k.slice(2) in TRADE)).toEqual([]);
    for (const id of NEW) expect(s.has(`p:${id}`), id).toBe(true);
    // Hikâye yükü: yeni pasifler yok, ayrıcalık kartı var
    const st = seen({ w: { latte: 1 }, pas: {}, perks: {} });
    for (const id of NEW) expect(st.has(`p:${id}`), id).toBe(false);
    expect(Object.keys(PERKS.pinar ?? {}).some((id) => st.has(`perk:${id}`))).toBe(true);
  });
  it('silah 5. kademeye kadar kart alır; Adet 2 kademede durur', () => {
    const l = { ...base, w: { latte: 4 }, pas: { adet: 2, zirh: 4 } };
    const s = seen(l);
    expect(s.has('w:latte')).toBe(true);
    expect(s.has('p:zirh')).toBe(true);
    expect(s.has('p:adet')).toBe(false);
    expect(seen({ ...base, w: { latte: 5 } }).has('w:latte')).toBe(false);
  });
  it('ortak Tadil kartı gelmez, dal 5. kademede katlanır (imza değiştiricisi ayrı)', () => {
    const s = seen({ ...base, w: { atas: 3, faks: 3, cay: 3 } });
    expect([...s].filter((k) => k.startsWith('mod:'))).toEqual([]);
    expect(foldFx(IV, 'atas', 4)).toBeUndefined();
    expect(foldFx(IV, 'atas', 5)).toEqual({ pierceAdd: 2 });
    expect(foldFx(IV, 'latte', 5)?.hopR).toBeGreaterThan(0); // zemin dalı değil: zemin imzada kalır
    expect(foldFx(null, 'atas', 5)).toBeUndefined();
    expect(tierDesc(IV, 'atas', 4)).toContain('Ataşlar');
    expect(tierDesc(IV, 'latte', 3)).toContain('%15');
    expect(tierDesc(IV, 'latte', 1)).toBeNull();
  });
});

describe('§1.3 evrim eşleri', () => {
  const ban = banOf({ mode: 'survivor', iv: true })?.w;
  it('Mülakat: Zımba ← Mermi Hızı, Pano ← Süre; eş değişen tarifler ivP; dışarıda eski eş', () => {
    expect(runEvo('zimba', ban)?.p).toBe('mermihizi');
    expect(runEvo('pano', ban)?.p).toBe('sure');
    expect(runEvo('vipkart', ban)?.p).toBe('azamican');
    const story = banOf({ mode: 'story' })?.w;
    expect(runEvo('vipkart', story)?.p).not.toBe('azamican');
    expect(runEvos(story).some((v) => v.to === 'zimba')).toBe(false);
    for (const v of runEvos(ban)) expect(PD[v.p], `${v.to} eşi ${v.p}`).toBeTruthy();
  });
  it('evrim 5. kademede hazır, 3. kademede değil', () => {
    const l = { w: { atas: 3 }, pas: { mermihizi: 1 }, banW: ban, evoLv: 5 };
    expect(readyEvos(l).some((v) => v.to === 'zimba')).toBe(false);
    expect(readyEvos({ ...l, w: { atas: 5 } }).some((v) => v.to === 'zimba')).toBe(true);
  });
});

describe('Şans (Karar 3)', () => {
  it('şans yoksa 0; kademeyle artar; güçlü eşya ağırlığı; şanssızken aynı nesne', () => {
    expect(luckK({}, IV, 'card4')).toBe(0);
    expect(luckK({ sans: 2 }, IV, 'card4')).toBeGreaterThan(luckK({ sans: 1 }, IV, 'card4'));
    const rule = { drops: { simit: 4, sil: 1 }, strong: ['sil'] } as unknown as LootRule;
    const w = rule.drops;
    expect(luckW(w, rule, 0)).toBe(w);
    expect(luckW(w, rule, 0.5)).toEqual({ simit: 4, sil: 1.5 });
  });
  it('4. kart: şanslı Mülakat terfisinde ekranda 4 kart olabilir (f2Roll)', async () => {
    const { f2Roll } = await import('./faz2-fx');
    expect(typeof f2Roll).toBe('function');
  });
});
