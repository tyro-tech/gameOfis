import { describe, expect, it } from 'vitest';
import { CHOICES, type ChoiceData } from '../data';
import {
  CH,
  PICKS,
  SCENES,
  angryOf,
  choiceLines,
  choicePay,
  fxOf,
  live,
  record,
  recordQuiet,
  relOfFx,
  sceneDone,
  sceneOfMid,
  showOf,
  v2On,
  type DaySecim,
} from './choices';
import { applyDayEnd, type Pay, type RunResult } from './meta';
import { activeGifts, addRel, giftFx, giftsOf, nextAt, relLine, relOf, unlockGifts, type Rel } from './rel';
import { emptyStats, type SaveData } from './save';
import { choiceChips, chipsOf } from '../ui/effect-chips';

/** Faz E (docs/design/choices-v2.md): seçim günün kuralını değiştirir, ilişki sayacı kalıcı hediye açar. */
const OFF = { ...CHOICES, v2: { ...CHOICES.v2!, approved: false } } as ChoiceData;
const ON = { ...CHOICES, v2: { ...CHOICES.v2!, approved: true } } as ChoiceData;
const V1 = live(OFF),
  V2 = live(ON);

describe('kapı: Faz E kapalıyken oyun bugünkü gibi', () => {
  it('veri aynen (aynı nesne): etkiler, cevap penceresi, sahne günleri, metin', () => {
    expect(V1).toBe(OFF);
    expect(v2On(OFF)).toBe(false);
    expect(V1.timing.answerMs).toBe(3500);
    expect(V1.scenes.murat.fx.listen).toEqual({ hint: 10 });
    // T10: müdür sahnesi her gün, boss sahnesi her gün (Cuma GM)
    for (let d = 0; d < 4; d++) {
      expect(sceneOfMid('can', d, V1)).toBe('mudur');
      expect(sceneOfMid('bedo', d, V1)).toBe('boss');
    }
  });
  it('düğmede etki satırı yok, Dinle yer tutucu; tutanakta yeni satır yok; öfke yok', () => {
    const l = choiceLines('boss', 'bedo', null, V1);
    expect(l.show).toBeUndefined();
    expect(l.listen).toBe('Dinle');
    expect(choicePay({ boss: 'b', bossType: 'bedo', quiet: ['murat'] }, V1).log).toEqual([]);
    expect(angryOf({ boss: 'b', bossType: 'bedo' }, 'bedo', [], V1)).toBeNull();
    expect(relOfFx(fxOf('murat', 'listen', V1), null, V1)).toEqual({});
    expect(choiceChips({ murat: 'a' })).toEqual(CHOICES.v2?.approved ? choiceChips({ murat: 'a' }) : []);
  });
});

describe('Faz E sahneler', () => {
  it('günde ≤ 2 seçim: Murat her gün; öğleden sonra Pzt/Çar/Cum boss, Sal/Per müdür', () => {
    for (let d = 0; d < 5; d++) {
      expect(sceneOfMid('murat', d, V2)).toBe('murat');
      const mud = sceneOfMid('can', d, V2),
        boss = sceneOfMid(d === 4 ? 'gm' : 'bedo', d, V2);
      expect([mud, boss].filter(Boolean).length, `gün ${d}`).toBe(1);
      expect(mud === 'mudur').toBe(d === 1 || d === 3);
    }
    expect(sceneOfMid('bedo', 4, V2)).toBeNull(); // Cuma Bedo seçimsiz
    expect(sceneOfMid('can', 6, V2)).toBe('mudur'); // 2. hafta Salı
  });
  it('cevap 5 sn; dört seçeneğin hepsinde etki satırı, kural kartı', () => {
    expect(V2.timing.answerMs).toBe(5000);
    for (const s of SCENES)
      for (const ch of PICKS) {
        const sh = showOf(s, ch, s === 'boss' ? 'bedo' : 'can', V2);
        expect(sh?.fx, `${s}.${ch}`).toBeTruthy();
        expect(sh?.title, `${s}.${ch}`).toBeTruthy();
      }
    const l = choiceLines('boss', 'gm', null, V2);
    expect(l.listen).toBe('Dinliyorum efendim.');
    expect(l.show?.b.rel).toEqual({ s: 'Müdürler −1', up: false }); // GM'de Müdürler
    expect(choiceLines('boss', 'bedo', null, V2).show?.listen.rel).toEqual({ s: 'Bedo +1', up: true });
    expect(choiceLines('murat', null, null, V2).show?.b.rel).toBeNull(); // İş Günü: ilişki yok
  });
  it('"görünür ama ezici değil" bandı: oyun ekseni ×0,8–×1,3, prim ×0,9–×1,5, ulti 0–30', () => {
    for (const s of SCENES)
      for (const ch of PICKS) {
        const f = fxOf(s, ch, V2);
        for (const k of [
          'espd',
          'ehp',
          'spawn',
          'heal',
          'xp',
          'tea',
          'spd',
          'bossHp',
          'bossDmg',
          'bossSpd',
        ] as const)
          if (f[k] != null) {
            expect(f[k]!, `${s}.${ch}.${k}`).toBeGreaterThanOrEqual(0.8);
            expect(f[k]!, `${s}.${ch}.${k}`).toBeLessThanOrEqual(1.3);
          }
        if (f.pay != null) {
          expect(f.pay).toBeGreaterThanOrEqual(0.9);
          expect(f.pay).toBeLessThanOrEqual(1.5);
        }
        expect(f.bar ?? 0).toBeLessThanOrEqual(30);
      }
    expect(ON.v2!.angry).toEqual({ hp: 1.3, dmg: 1.2, pay: 1.5 });
  });
  it('ilişki ekseni: boss sahnesinde Bedo → Bedo, GM → Müdürler', () => {
    expect(relOfFx(fxOf('boss', 'listen', V2), 'bedo', V2)).toEqual({ bedo: 1 });
    expect(relOfFx(fxOf('boss', 'cut', V2), 'gm', V2)).toEqual({ mudur: -1 });
    expect(relOfFx(fxOf('murat', 'b', V2), null, V2)).toEqual({});
  });
  it('süre doldu = nötr: kayıt sahneyi kapatır, seçim yazılmaz; sonra seçilemez', () => {
    const sv: { secim?: DaySecim | null } = {};
    expect(recordQuiet(sv, 'murat')).toBe(true);
    expect(recordQuiet(sv, 'murat')).toBe(false);
    expect(sceneDone(sv.secim, 'murat')).toBe(true);
    expect(record(sv, 'murat', 'a')).toBe(false);
    expect(sv.secim).toEqual({ quiet: ['murat'] });
    expect(choicePay(sv.secim, V2).log).toEqual(['Cevap vermedin.']);
    expect(choicePay(sv.secim, V2).mul).toBe(1);
  });
  it('öfkeli boss: seçim (sahnenin boss tipi) ya da soğukluk; prim yalnız devirince', () => {
    const s: DaySecim = { boss: 'b', bossType: 'bedo' };
    expect(angryOf(s, 'bedo', [], V2)).toEqual({ hp: 1.3, dmg: 1.2, pay: 1.5 });
    expect(angryOf(s, 'gm', [], V2)).toBeNull();
    expect(angryOf({ mudur: 'b', mudurType: 'can' }, 'can', [], V2)?.pay).toBe(1.5);
    expect(angryOf(null, 'can', [{ type: 'can', hp: 1.15, dmg: 1, pay: 1.2 }], V2)).toEqual({
      hp: 1.15,
      dmg: 1,
      pay: 1.2,
      zarf: undefined,
    });
    let p = choicePay(s, V2);
    expect(p.mul).toBe(1);
    expect(p.log[0]).toMatch(/öfkeli → devrilmedi, prim yok$/);
    p = choicePay({ ...s, angryDown: [{ type: 'bedo', pay: 1.5 }] }, V2);
    expect(p.mul).toBeCloseTo(1.5);
    expect(p.angryMul).toBeCloseTo(1.5);
    expect(p.log[0]).toMatch(/AI AJAN BEDO öfkeli → devrildi, prim ×1,5$/);
  });
  it('SEÇİM çipi: kural adı + etki parçaları, zarar tonunda', () => {
    if (!v2On()) return;
    const c = choiceChips({ mudur: 'b', mudurType: 'can' });
    expect(c).toHaveLength(1);
    expect(c[0].name).toBe('Hesap Sorulur');
    expect(c[0].parts.map((p) => p.tone)).toEqual(['good', 'bad']);
    expect(chipsOf({}, { murat: 'a' })[0].tag).toBe('SEÇİM');
    expect(chipsOf({}, null)).toEqual([]);
  });
});

describe('ilişki sayacı (rel.ts)', () => {
  const G = CHOICES.v2!.gifts;
  it('eski kayıt: yok → 0; bozuk değer (NaN, metin, sonsuz) → 0; sınır −5…+10 kırpılır', () => {
    expect(relOf(undefined)).toEqual({ murat: 0, mudur: 0, bedo: 0 });
    expect(relOf({ murat: NaN, mudur: 'x', bedo: Infinity })).toEqual({ murat: 0, mudur: 0, bedo: 0 });
    expect(relOf({ murat: 99, mudur: -40, bedo: 2.6 })).toEqual({ murat: 10, mudur: -5, bedo: 3 });
    expect(addRel({ murat: 10, mudur: -5, bedo: 0 }, { murat: 1, mudur: -1, bedo: NaN })).toEqual({
      murat: 10,
      mudur: -5,
      bedo: 0,
    });
    expect(giftsOf(['murat3', 'murat3', 'yok', 7])).toEqual(['murat3']);
    expect(giftsOf('murat3')).toEqual([]);
  });
  it('eşikte hediye açılır, eşik altına düşse de kalır; Murat +10 Murat Bey personasını açar (FK2)', () => {
    const r: Rel = { murat: 10, mudur: 3, bedo: 0 };
    expect(unlockGifts(r, [], G)).toEqual(['murat3', 'mudur3', 'murat6', 'murat10']);
    expect(unlockGifts(r, ['murat3', 'murat6', 'mudur3', 'murat10'], G)).toEqual([]);
    expect(unlockGifts({ ...r, murat: 9 }, [], G)).not.toContain('murat10');
    const act = activeGifts({ murat: 0, mudur: 0, bedo: 0 }, ['murat3'], G).map((g) => g.id);
    expect(act).toEqual(['murat3']);
  });
  it('soğukluk −3: eşikte etkin, −2 ye çıkınca kalkar (kalıcı değil)', () => {
    const at = (m: number) => activeGifts({ murat: 0, mudur: m, bedo: 0 }, [], G).map((g) => g.id);
    expect(at(-3)).toEqual(['mudur-3']);
    expect(at(-5)).toEqual(['mudur-3']);
    expect(at(-2)).toEqual([]);
    const f = giftFx(activeGifts({ murat: -3, mudur: 0, bedo: -4 }, [], G));
    expect(f.noGossip).toBe(true);
    expect(f.bar).toBe(10);
    expect(f.angry.map((a) => a.type)).toEqual(['bedo']);
  });
  it('hediye etkileri birleşir', () => {
    const f = giftFx(
      activeGifts(
        { murat: 6, mudur: 10, bedo: 10 },
        Object.keys(G).filter((k) => !k.includes('-')),
        G,
      ),
    );
    expect(f).toMatchObject({
      firstTea: 20,
      weakFirst: true,
      m55Max: 25,
      gmFri: 1.25,
      ultiFill: 1.1,
      bedoRage: 0.35,
      reroll: 1,
    });
    expect(f.pay).toBeCloseTo(1.1);
  });
  it('tutanak satırı (approvals §6)', () => {
    expect(relLine('murat', 1, 3, ['murat3'], G)).toBe('Murat Bey +1 (3/6 · Demlik açıldı)');
    expect(relLine('murat', 1, 2, [], G)).toBe('Murat Bey +1 (2/3)');
    expect(relLine('mudur', -1, -3, [], G)).toBe('Müdürler −1 (−3 · Mercek Altında)');
    expect(relLine('bedo', 1, 10, ['bedo10'], G)).toBe('Bedo +1 (10/10 · Kişisel Asistan açıldı)');
    expect(nextAt('murat', 6, G)).toBe(10);
    expect(nextAt('bedo', 10, G)).toBeNull();
  });
});

describe('gün sonu (applyDayEnd, Faz E açık)', () => {
  const base = () =>
    ({
      day: 0,
      gold: 0,
      earned: 0,
      runs: 0,
      wins: 0,
      fesih: 0,
      kills: 0,
      stats: emptyStats(),
    }) as unknown as SaveData;
  const run: RunResult = { win: true, kills: 0, level: 1, t: 900, rule: 'pzt', quick: true };
  it.runIf(v2On())('eski kayıt (rel/gifts yok) yüklenir; eşik geçince hediye + YENİ kartı', () => {
    const sv = { ...base(), rel: { murat: 2 }, secim: { murat: 'listen', rel: { murat: 1 } } } as SaveData;
    const pay: Pay = { base: 100, mult: 1, total: 100, why: [] };
    applyDayEnd(sv, run, pay, null);
    expect(sv.rel).toEqual({ murat: 3, mudur: 0, bedo: 0 });
    expect(sv.gifts).toEqual(['murat3']);
    expect(sv.giftsNew).toEqual(['murat3']);
    expect(pay.log).toEqual([
      'Seçim: Dedikodu · İlk boss’un zaafı bugün açık'.replace('’', "'"),
      'Murat Bey +1 (3/6 · Demlik açıldı)',
    ]);
    // kaybedince de ilişki işlenir (seçim yapıldı)
    const lose = { ...base(), secim: { boss: 'cut', bossType: 'bedo', rel: { bedo: -1 } } } as SaveData;
    applyDayEnd(lose, { ...run, win: false }, { base: 50, mult: 1, total: 50, why: [] }, null);
    expect(lose.rel).toEqual({ murat: 0, mudur: 0, bedo: -1 });
  });
  it.runIf(v2On())(
    'iş arkadaşı ilişkisi (`rel.<persona>`, çay ocağı) gün sonunda silinmez (F4E kök neden)',
    () => {
      const sv = {
        ...base(),
        rel: { murat: 1, hale: 3, timur: 4 },
        secim: { rel: { murat: 1 } },
      } as unknown as SaveData;
      applyDayEnd(sv, run, { base: 100, mult: 1, total: 100, why: [] }, null);
      expect(sv.rel).toEqual({ murat: 2, mudur: 0, bedo: 0, hale: 3, timur: 4 });
    },
  );
  it.runIf(v2On())('Torpil prim +%10; öfkeli boss devrilince ×1,5 ve kazanç tutanakta', () => {
    const sv = {
      ...base(),
      rel: { mudur: 6 },
      gifts: ['mudur3', 'mudur6'],
      secim: { boss: 'b', bossType: 'bedo', angryDown: [{ type: 'bedo', pay: 1.5 }], rel: { bedo: -1 } },
    } as unknown as SaveData;
    const pay: Pay = { base: 100, mult: 1, total: 100, why: [] };
    applyDayEnd(sv, run, pay, null);
    expect(pay.total).toBe(165);
    expect(pay.why).toEqual(['Öfkeli boss ×1,5', 'Torpil +%10']);
    expect(pay.log?.[0]).toBe('Seçim: AI AJAN BEDO öfkeli → devrildi, prim ×1,5 (+₺50)');
    expect(pay.log?.[1]).toBe('Bedo −1 (−1/3)');
  });
  it.runIf(v2On())('soğukluğa inince bir kez YENİ kartı (kalıcı listeye girmez)', () => {
    const sv = { ...base(), rel: { murat: -2 }, secim: { murat: 'cut', rel: { murat: -1 } } } as SaveData;
    applyDayEnd(sv, run, { base: 10, mult: 1, total: 10, why: [] }, null);
    expect(sv.gifts ?? []).toEqual([]);
    expect(sv.giftsNew).toEqual(['murat-3']);
  });
  it('CH kayıtlı veriden türer', () => {
    expect(CH.v2?.approved).toBe(CHOICES.v2?.approved);
  });
});
