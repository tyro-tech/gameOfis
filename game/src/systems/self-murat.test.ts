import { describe, expect, it } from 'vitest';
import { CHOICES, EVENTS, MID, PERSONA, TWISTS, WD, type DayEvent } from '../data';
import { commonLead, isSelfMurat, selfMod, selfMuratEvents, selfTwistOk } from './self-murat';
import { cutText, eveningList, morningShort } from './cuts';
import { pickTwist } from './meta';
import { Rng } from './rng';
import { Save, migrate, type SaveData } from './save';
import { activeGifts, catchUpGifts, forPersona } from './rel';
import { HIDDEN, MURAT_HOOK, UNLOCK, isHidden, isUnlocked, freshUnlocks } from './unlocks';
import { nextGoal } from './goals';
import { rollOptions, type Loadout } from './progression';
import { kitOf } from './kits';
import { IMPLEMENTED } from './weapons';
import { effects } from '../ui/persona-info';

const V2 = CHOICES.v2!;
const sv = (o: Partial<SaveData> = {}) =>
  ({
    runs: 0,
    wins: 0,
    fesih: 0,
    kills: 0,
    earned: 0,
    bestKills: 0,
    bestPay: 0,
    fullWins: 0,
    friWins: 0,
    seenUnlock: [],
    ...o,
  }) as SaveData;

describe('FK2 Murat Bey: gizli persona açılışı', () => {
  it('oynanabilir: imza Tepsi Turu (uygulanmış), çay ×2, kahraman kareleri takma adla', () => {
    const P = PERSONA.murat;
    expect(P.lakap).toBe('Murat Bey');
    expect(P.start).toBe('tepsitur');
    expect(IMPLEMENTED.has('tepsitur')).toBe(true);
    expect(IMPLEMENTED.has('cayocagi')).toBe(true);
    expect(WD.tepsitur.only).toBe('murat');
    expect(P.teaMul).toBe(2);
    expect(effects(P)).toContain('çay ×2');
  });
  it('kilitli ve gizli: murat10 hediyesi yoksa açılmaz, "???"; hediye gelince açılır, tören bir kez', () => {
    expect(isUnlocked('murat', sv())).toBe(false);
    expect(isHidden('murat', sv())).toBe(true);
    expect(UNLOCK.murat?.hint).toBe(HIDDEN);
    const s = sv({ gifts: ['murat10'] });
    expect(isUnlocked('murat', s)).toBe(true);
    expect(isHidden('murat', s)).toBe(false);
    expect(freshUnlocks(s)).toContain('murat');
    expect(freshUnlocks({ ...s, seenUnlock: ['murat'] })).not.toContain('murat');
  });
  it('gizli persona "sonraki hedef" olarak gösterilmez', () => {
    const all = sv({ runs: 99, wins: 9, fesih: 9, friWins: 1, fullWins: 1, bestKills: 9999, bestPay: 9999 });
    expect(nextGoal(all, { w: {}, pas: {}, lv: 1 } as never).kind).not.toBe('unlock');
  });
  it('test kancası ?murat (mevcut ?faz2 düzeni)', () => {
    expect(MURAT_HOOK('?test&murat')).toBe(true);
    expect(MURAT_HOOK('?muratx')).toBe(false);
    expect(MURAT_HOOK('')).toBe(false);
  });
  it('kayıt göçü: eski kayıtta Murat +10 (hediye kapalıyken birikti) → murat10 + YENİ kartı', () => {
    const old = sv({ rel: { murat: 10, mudur: 0, bedo: 0 }, gifts: ['murat3', 'murat6'] });
    const m = migrate(old);
    expect(m.gifts).toEqual(['murat3', 'murat6', 'murat10']);
    expect(m.giftsNew).toEqual(['murat10']);
    expect(isUnlocked('murat', m)).toBe(true);
    // ikinci yüklemede tekrar eklemez; +9 açmaz; bozuk kayıt (NaN, eksik) çökmez
    expect(catchUpGifts(m)).toEqual([]);
    expect(migrate(sv({ rel: { murat: 9 } })).gifts).not.toContain('murat10');
    expect(() => migrate(sv({ rel: { murat: NaN } as never, gifts: 'x' as never }))).not.toThrow();
    expect(migrate(sv()).gifts).toBeUndefined();
    // Faz E onaysızken dokunmaz
    expect(catchUpGifts(sv({ rel: { murat: 10 } }), { ...V2, approved: false })).toEqual([]);
  });
});

describe('FK2 Murat Bey oynanırken kendine çay getiremez', () => {
  it('10:30 ziyareti → onaylı sistem satırlı tek banner; ikinci ziyaret düşer; başka personada aynen', () => {
    const line = V2.selfTea!;
    expect(line).toBe('Ocak bugün boş. Çay kendinden.');
    const ev = selfMuratEvents(EVENTS, 'murat', line);
    expect(ev.some((e) => e.do === 'murat')).toBe(false);
    const b = ev.filter((e) => e.sub === line);
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ do: 'banner', t: EVENTS.find((e) => e.do === 'murat')!.t });
    expect(ev.length).toBe(EVENTS.length - EVENTS.filter((e) => e.do === 'murat').length + 1);
    expect(selfMuratEvents(EVENTS, 'pinar', line)).toEqual([...EVENTS]);
    expect(selfMuratEvents([{ t: 1, do: 'murat' } as DayEvent], 'murat', undefined)).toEqual([]);
  });
  it('Murat ekseni hediyeleri (Demlik, Kulak, Soğuk Çay) Murat oynanırken etkisiz; diğer eksenler kalır', () => {
    const act = activeGifts({ murat: -3, mudur: 3, bedo: 0 }, ['murat3', 'mudur3']);
    expect(forPersona(act, 'murat').map((g) => g.axis)).toEqual(['mudur']);
    expect(forPersona(act, 'pinar')).toHaveLength(act.length);
  });
  it('"Murat döndü / küs" ertesi gün etkisi kendisine işlemez; adı geçen twist gelmez', () => {
    expect(selfMod('murat', 'murat')).toBeNull();
    expect(selfMod('murat', 'muratkus')).toBeNull();
    expect(selfMod('murat', 'zam')).toBe('zam');
    expect(selfMod('pinar', 'murat')).toBe('murat');
    expect(TWISTS.some((t) => !selfTwistOk(t, 'murat'))).toBe(true);
    for (let i = 0; i < 60; i++) {
      const t = pickTwist('murat', null, new Rng(i));
      expect(selfTwistOk(t, 'murat'), t.id).toBe(true);
    }
  });
  it('sabah: varış paneli yok (çay ocağı muhabbeti); akşam: çay ocağı yerine turnike', () => {
    const d0 = Save.data.day;
    Save.data.day = 0; // Pazartesi: başkasında akşam çay ocağı
    const m = morningShort('murat');
    expect(m).toHaveLength(2);
    expect(JSON.stringify(m)).not.toMatch(/Murat Bey/);
    expect(eveningList(false, null, 'murat').some((p) => p.sc === 'cay')).toBe(false);
    expect(eveningList(false, null, 'pinar').some((p) => p.sc === 'cay')).toBe(true);
    Save.data.day = d0;
  });
  it("persona sürümü yoksa Pınar'ınki değil ortak baş cümle (Hayro ara sahnesi)", () => {
    const panel = Object.values(MID)
      .flat()
      .find(
        (p) => typeof p.t === 'object' && Object.values(p.t).every((x) => x.startsWith('Hayro Şef kepçeyi')),
      )!;
    expect(panel).toBeTruthy();
    const t = cutText(panel, 'murat');
    expect(t).toBe('Hayro Şef kepçeyi kaldırdı, kuyruk canlandı.');
    expect(cutText(panel, 'pinar')).toMatch(/Pınar/);
    expect(commonLead({ a: 'Bir. İki.', b: 'Bir. Üç.' })).toBe('Bir.');
    expect(commonLead({ a: 'X.', b: 'Y.' })).toBe('');
    expect(commonLead({})).toBe('');
  });
  it("terfi havuzu: kendi adını taşıyan 'Murat Bey'in Tepsisi' pasifi ve Kariyer Postu gelmez", () => {
    const l: Loadout = {
      w: { tepsitur: 1 },
      pas: {},
      perks: {},
      mod: {},
      modOff: {},
      dept: {},
      kit: kitOf('murat'),
      kmod: {},
      kTaken: {},
    };
    for (let s = 0; s < 300; s++)
      for (const o of rollOptions(l, new Rng(s), IMPLEMENTED, 'murat', { faz2: true, banned: new Set() })) {
        expect(o.kind === 'p' && o.id === 'tepsi', `tohum ${s}`).toBe(false);
        expect(o.kind === 'w' && o.id === 'post', `tohum ${s}`).toBe(false);
      }
    expect(isSelfMurat('murat')).toBe(true);
  });
});
