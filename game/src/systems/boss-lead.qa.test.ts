import { describe, expect, it } from 'vitest';
import { BOSS_LEAD } from '../data';
import raw from '../data/boss-lead.json';
import { LEAD_HOOK, leadOn } from './boss-lead';

/**
 * BL1 kapı testi: bayrak kapalıyken (veri `enabled: false`, kanca yok) özellik kapalı; sahne `lead` nesnesi kurmaz
 * (`makeLead` → null), GameScene/UIScene kancaları `this.lead` / `e.lead` olmadan hiçbir şey yapmaz.
 */
describe('BL1 boss lider kapısı', () => {
  it('veride varsayılan kapalı', () => {
    expect(BOSS_LEAD.enabled).toBe(false);
  });
  it('yalnız ?bosslead=1 açar', () => {
    for (const q of ['', '?test', '?bosslead', '?bosslead=0', '?bosslead=10', '?xbosslead=1', '?bossleadx=1'])
      expect(leadOn(q), q).toBe(false);
    for (const q of ['?bosslead=1', '?test&bosslead=1', '?bosslead=1&seed=3']) {
      expect(LEAD_HOOK(q), q).toBe(true);
      expect(leadOn(q), q).toBe(true);
    }
    expect(leadOn('', { enabled: true })).toBe(true);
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
