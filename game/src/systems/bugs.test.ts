import { describe, expect, it } from 'vitest';
import { DIALOG, LOSE, SAY } from '../data';
import { BED, BUG_IDS, BUGTXT } from './bug-data';

/** dialog.json böcek ekleri: laf yiyince kahramanın cevabı (persona → satırlar; motorda bark `fitne`) */
const REPLY_FITNE = (DIALOG as unknown as { reply_fitne: Record<string, string[]> }).reply_fitne;
import { BugTalk } from './bugs';
import { Rng } from './rng';
import { pickType } from './spawner';
import { plain } from './markup';

const seen = (t: number, rule: string, week: number, bossOn = false, n = 3000) => {
  const r = new Rng(11),
    s = new Set<string>();
  for (let i = 0; i < n; i++) s.add(pickType(t, rule, r, null, week, undefined, undefined, bossOn));
  return s;
};

describe('ofis böcekleri: doğuş takvimi (office-bugs.md §3)', () => {
  it('hafta 1 günlere yayılır: Pazartesi böcek yok, Salı kene, Çarşamba Fitne, Perşembe hamam', () => {
    const late = 800;
    const pzt = seen(late, 'pzt', 1),
      sal = seen(late, 'sal', 1),
      car = seen(late, 'car', 1),
      per = seen(late, 'per', 1);
    for (const b of BUG_IDS) expect(pzt.has(b), `pzt ${b}`).toBe(false);
    expect(sal.has('kene')).toBe(true);
    expect(sal.has('fitne')).toBe(false);
    expect(car.has('fitne')).toBe(true);
    expect(car.has('hamam')).toBe(false);
    expect(per.has('hamam')).toBe(true);
    for (const d of [pzt, sal, car, per]) {
      expect(d.has('salyangoz')).toBe(false);
      expect(d.has('sinek')).toBe(false);
    }
  });
  it('hafta 2+: Onay Salih Salı/Perşembe 15:00 sonrası, CC Sinanlar Pazartesi/Cuma 10:00 sonrası', () => {
    expect(seen(650, 'sal', 2).has('salyangoz')).toBe(true);
    expect(seen(550, 'sal', 2).has('salyangoz')).toBe(false);
    expect(seen(650, 'car', 2).has('salyangoz')).toBe(false);
    expect(seen(150, 'pzt', 2).has('sinek')).toBe(true);
    expect(seen(150, 'sal', 2).has('sinek')).toBe(false);
    expect(seen(800, 'pzt', 2).has('kene')).toBe(true); // hafta 2: diğerleri her gün
  });
  it('boss sahnedeyken yeni böcek doğmaz', () => {
    const s = seen(800, 'per', 2, true);
    for (const b of BUG_IDS) expect(s.has(b), b).toBe(false);
  });
});

describe('ofis böcekleri: konuşma kapısı (§4)', () => {
  const T = { shared: 6, chance: { near: 0.25, laf: 1, death: 0.25 }, cd: { near: 15, laf: 8, death: 8 } };
  it('ekranda en çok bir böcek balonu: balon sürerken zorunlu satır da bekler', () => {
    const k = new BugTalk(T);
    expect(k.can(0, 'fitne', 'laf', 0, false)).toBe(true);
    k.did(0, 'fitne', 'laf', 3);
    expect(k.can(2, 'kene', 'laf', 0, false)).toBe(false);
    expect(k.can(3.1, 'kene', 'laf', 0, false)).toBe(true);
  });
  it('böcekler arası 6 sn ortak bekleme; mekanik satır (laf) aşar', () => {
    const k = new BugTalk(T);
    k.did(0, 'hamam', 'near', 2);
    expect(k.can(4, 'kene', 'near', 0, false)).toBe(false);
    expect(k.can(4, 'fitne', 'laf', 0, false)).toBe(true);
    expect(k.can(6.1, 'kene', 'near', 0, false)).toBe(true);
  });
  it('tip × tetik beklemesi ve şans; boss konuşurken susar', () => {
    const k = new BugTalk(T);
    k.did(0, 'kene', 'near', 1);
    expect(k.can(10, 'kene', 'near', 0, false)).toBe(false);
    expect(k.can(15.1, 'kene', 'near', 0, false)).toBe(true);
    expect(k.can(15.1, 'kene', 'near', 0.3, false)).toBe(false); // %25
    expect(k.can(100, 'kene', 'near', 0, true)).toBe(false);
  });
});

describe('ofis böcekleri: veri ve metin', () => {
  it('her böceğin sayıları ed.json, adı ve künyesi bugs.json’da', () => {
    expect(BUG_IDS.sort()).toEqual(['fitne', 'hamam', 'kene', 'salyangoz', 'sinek']);
    for (const b of BUG_IDS) {
      expect(BED[b].spawn, b).toBeTruthy();
      expect(BUGTXT.names[b], b).toBeTruthy();
      expect(BUGTXT.codex[b]?.line.length, b).toBeLessThanOrEqual(90);
      expect(LOSE[b], b).toBeTruthy();
    }
    expect(
      BED.fitne.fitneT && BED.fitne.lafCd && BED.kene.eskT && BED.salyangoz.sealT && BED.sinek.swarm,
    ).toBeTruthy();
  });
  it('tetik havuzları dolu, balon ≤ 40', () => {
    for (const k of [
      'hamam_spawn',
      'hamam_revive',
      'hamam_death',
      'fitne_laf',
      'fitne_whisper',
      'kene_latch',
      'kene_escalate',
      'salyangoz',
      'salyangoz_seal',
      'sinek_replyall',
      'sinek_death',
    ]) {
      expect(SAY[k]?.length, k).toBeGreaterThan(0);
      for (const l of SAY[k]) expect([...plain(l)].length, l).toBeLessThanOrEqual(40);
    }
    for (const L of Object.values(REPLY_FITNE))
      for (const l of L) expect([...l].length, l).toBeLessThanOrEqual(40);
    expect(Object.keys(REPLY_FITNE).length).toBe(10);
    for (const f of Object.values(BUGTXT.float)) expect(f.length).toBeLessThanOrEqual(16);
  });
  it('kapanış satırları: her persona yeni iki böceğe bir satır', () => {
    for (const p of Object.keys(REPLY_FITNE)) {
      expect(DIALOG.callback[p]?.salyangoz?.length, p).toBe(1);
      expect(DIALOG.callback[p]?.sinek?.length, p).toBe(1);
    }
  });
});
