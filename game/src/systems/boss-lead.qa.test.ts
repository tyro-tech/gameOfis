import { describe, expect, it } from 'vitest';
import { BOSS_LEAD } from '../data';
import raw from '../data/boss-lead.json';
import { LEAD_HOOK, LEAD_OFF, leadOn, retinueMul } from './boss-lead';

/**
 * BL1/BL2 kapı testi: veride varsayılan açık (F5F; önce BL2 ölçümü yüzünden kapalıydı, balance-spec §10); kapalıyken sahne
 * `lead` nesnesi kurmaz (`makeLead` → null), GameScene/UIScene kancaları `this.lead` / `e.lead` olmadan hiçbir şey
 * yapmaz. `?bosslead=1` açar, `?bosslead=0` (veri açılırsa da) kapatır.
 */
describe('BL1 boss lider kapısı', () => {
  it('veride varsayılan açık (F5F, Cenk 2026-12-09 "herşeyi canlıya alalım"); kapalı veride kanca yok → kapalı', () => {
    expect(BOSS_LEAD.enabled).toBe(true);
    for (const q of ['', '?test', '?test&seed=3']) expect(leadOn(q), q).toBe(true);
    for (const q of ['', '?test', '?test&seed=3']) expect(leadOn(q, { enabled: false }), q).toBe(false);
    expect(leadOn('', { enabled: true })).toBe(true);
  });
  it('?bosslead=0 kapatır (veri açıkken de)', () => {
    for (const q of ['?bosslead=0', '?test&bosslead=0', '?bosslead=0&seed=3']) {
      expect(LEAD_OFF(q), q).toBe(true);
      expect(leadOn(q), q).toBe(false);
      expect(leadOn(q, { enabled: true }), q).toBe(false);
    }
    for (const q of ['?bosslead=00', '?xbosslead=0', '?bossleadx=0']) expect(LEAD_OFF(q), q).toBe(false);
  });
  it('veri kapalıyken yalnız ?bosslead=1 açar', () => {
    const off = { enabled: false };
    for (const q of ['', '?test', '?bosslead', '?bosslead=0', '?bosslead=10', '?xbosslead=1', '?bossleadx=1'])
      expect(leadOn(q, off), q).toBe(false);
    for (const q of ['?bosslead=1', '?test&bosslead=1', '?bosslead=1&seed=3']) {
      expect(LEAD_HOOK(q), q).toBe(true);
      expect(leadOn(q, off), q).toBe(true);
    }
  });
  it('maiyet çarpanı (BL2): veriden; bozuk/eksik veride 1', () => {
    const m = retinueMul();
    expect(m.hp).toBeGreaterThan(0);
    expect(m.hp).toBeLessThanOrEqual(1);
    expect(m.dmg).toBeGreaterThanOrEqual(0);
    expect(m.dmg).toBeLessThanOrEqual(1);
    expect(m.boss).toBeGreaterThan(0);
    expect(m.boss).toBeLessThanOrEqual(1);
    expect(retinueMul({})).toEqual({ hp: 1, dmg: 1, boss: 1 });
    expect(retinueMul({ retinue: { hp: NaN, dmg: -1, boss: 0 } })).toEqual({ hp: 1, dmg: 1, boss: 1 });
  });
  it('satırlar: beş boss katılım havuzu + genel kaçış; onay/not alanı oyuna taşınmaz', () => {
    const L = BOSS_LEAD.lines;
    for (const b of ['bedo', 'kuyruk', 'can', 'm55', 'gm']) {
      expect(L[`bossLead.join.${b}`]?.length, b).toBeGreaterThan(0);
      expect(L[`bossLead.flee.${b}`]?.length ?? 0, b).toBeGreaterThan(0);
    }
    expect(L['bossLead.flee'].length).toBeGreaterThan(0);
    for (const k of Object.keys(L)) expect(k).toMatch(/^bossLead\.(join|flee)(\.(bedo|kuyruk|can|m55|gm))?$/);
    expect(Object.keys(raw)).not.toContain('approved');
    expect(Object.keys(L)).not.toContain('_note');
    // aynı satır iki havuzda yok
    const all = Object.values(L).flat();
    expect(new Set(all).size).toBe(all.length);
  });
});
