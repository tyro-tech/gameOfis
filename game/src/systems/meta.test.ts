import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { ED, LOSE, PERSONA, TWISTS, rideOf } from '../data';
import {
  PACE,
  PAY_PER_LV,
  applyDayEnd,
  modeOf,
  overText,
  payout,
  pickTwist,
  weekScale,
  type RunResult,
} from './meta';
import { Rng } from './rng';
import type { SaveData } from './save';
import { defaults } from './save-migrate';

const run = (o: Partial<RunResult> = {}): RunResult => ({
  win: true,
  kills: 240,
  level: 13,
  t: 900,
  rule: 'pzt',
  ...o,
});
const save = (o: Partial<SaveData> = {}): SaveData => ({
  ...defaults(),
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
});

describe('payout', () => {
  it('formül: (etkisiz/24 + sv×PAY_PER_LV + saat×45 + kazanç 45) × tempo payı (F6B tek tempo: yarı)', () => {
    expect(payout(run()).total).toBe(Math.round((10 + 13 * PAY_PER_LV + 45 + 45) * PACE.pay));
  });
  it('tempo payı, Cuma kazancı ×2, "Maaş yattı" ×2', () => {
    expect(payout(run()).base).toBe(66); // T35: sv 13 × 2,4 ≈ eski sv 20 × 1,5
    const fri = payout(run({ rule: 'cum' }), 'maas');
    expect(fri.mult).toBe(4);
    expect(fri.why).toEqual(['Cuma çifte prim', 'Maaş yattı']);
  });
  it('Fatura Kes ek primi tabana eklenir ve nedeni yazılır', () => {
    const r = payout(run({ bonus: 12 }));
    expect(r.base).toBe(Math.round((10 + 13 * PAY_PER_LV + 45 + 45) * PACE.pay) + 12); // ek prim tempo payından muaf
    expect(r.why[0]).toContain('+₺12');
  });
  it('Cuma kaybı ×2 almaz', () => {
    expect(payout(run({ rule: 'cum', win: false })).mult).toBe(1);
  });
});

describe('pickTwist', () => {
  it('başka personanın twistini ve dünküyle aynısını seçmez', () => {
    const r = new Rng(1);
    for (let i = 0; i < 200; i++) {
      const t = pickTwist('pinar', 'mudur', r);
      expect(t.id).not.toBe('mudur');
      expect(!t.who || t.who === 'pinar').toBe(true);
    }
    expect(TWISTS.some((t) => t.who === 'mahmut')).toBe(true);
  });
  it('10 personanın her birinde en az 5 özel twist, seçilebilir havuz en az 9 (arabayla gelenler dahil)', () => {
    for (const p of contentPersonas(Object.keys(PERSONA))) {
      const sc = rideOf(p).sc,
        ok = (t: (typeof TWISTS)[number]) => !t.rides || t.rides.includes(sc);
      expect(TWISTS.filter((t) => t.who === p && ok(t)).length, p).toBeGreaterThanOrEqual(5);
      expect(TWISTS.filter((t) => (!t.who || t.who === p) && ok(t)).length, p).toBeGreaterThanOrEqual(9);
    }
  });
  it('her twist etkisi oyunda karşılığı olan bir ertesi gün etkisi (next) kullanır', () => {
    const MODS = new Set([
      'mudur',
      'zam',
      'murat',
      'muratkus',
      'uyku',
      'kpss',
      'kahve',
      'viral',
      'kiskanc',
      'mecbur',
      'nostalji',
      'uykusuzgece',
      'vazgecilmez',
      'stajyer',
      'network',
    ]);
    for (const t of TWISTS) if (t.next) expect(MODS.has(t.next), t.id).toBe(true);
    expect(new Set(TWISTS.map((t) => t.id)).size).toBe(TWISTS.length);
  });
});

describe('applyDayEnd', () => {
  it('kazanınca gün ilerler, twist etkisi yarına yazılır; Cuma → hafta sonu', () => {
    const sv = save({ day: 4 });
    const tw = TWISTS.find((t) => t.next)!;
    const r = applyDayEnd(sv, run(), { base: 10, mult: 1, total: 10, why: [] }, tw);
    expect(sv).toMatchObject({ day: 5, gold: 10, wins: 1, next: tw.next, lastTwist: tw.id });
    expect(r.weekEnd).toBe(true);
  });
  it('kaybedince aynı gün, Fesih +1, etki silinir', () => {
    const sv = save({ day: 2, next: 'zam' });
    applyDayEnd(sv, run({ win: false }), { base: 5, mult: 1, total: 5, why: [] }, null);
    expect(sv).toMatchObject({ day: 2, fesih: 1, next: null, gold: 5 });
  });
  it('persona sayaçları: en çok etkisiz / prim ve Cuma kazancı (F6B: tam mesai sayacı yok)', () => {
    const sv = save({ day: 4, bestKills: 900 });
    applyDayEnd(sv, run({ kills: 700 }), { base: 80, mult: 2, total: 160, why: [] }, null);
    expect(sv).toMatchObject({ bestKills: 900, bestPay: 160, friWins: 1 });
    expect('fullWins' in sv).toBe(false);
    applyDayEnd(sv, run({ kills: 1600, win: false }), { base: 9, mult: 1, total: 9, why: [] }, null);
    expect(sv).toMatchObject({ bestKills: 1600, bestPay: 160, friWins: 1 });
  });
});

describe('ölüm metni öldürene göre (karne "Çıkış sebebi" ile aynı kaynak)', () => {
  it('Deadline Koşucusu: genel zombi metni değil, lose.json dasher', () => {
    expect(LOSE.dasher).toBeTruthy();
    expect(overText(save(), false, false, null, 'dasher')).toBe(LOSE.dasher);
    expect(LOSE.dasher).not.toBe(LOSE.zombie);
  });
  it('öldürebilen her sıradan düşman kendi metnine sahip (bilinen boşluk: Sizi Ararız, Şahmeran)', () => {
    const KNOWN_GAP = ['sizi', 'sahmeran', 'invite']; // invite: T31 Mute Bey maiyeti, ölüm metni onayda yok (Narrative)
    const missing = Object.entries(ED as Record<string, { boss?: unknown }>)
      .filter(([id, e]) => !id.startsWith('_') && e && typeof e === 'object' && !e.boss)
      .map(([id]) => id)
      .filter((id) => !LOSE[id] && !KNOWN_GAP.includes(id));
    expect(missing).toEqual([]);
  });
});

describe('overText', () => {
  it('kayıpta ölüm sebebi, kazançta yarının kuralı', () => {
    expect(overText(save(), false, false, null, 'yalaka')).toContain('Yalakalar');
    expect(overText(save({ day: 1 }), true, false, null, 'zombie')).toContain('SALI');
  });
  it('kayıp (T28b): sabit İstanbul ve "Yarın aynı gün" cümlesi yok; kapanış satırları ayrı paragraf', () => {
    const bare = overText(save(), false, false, null, 'zombie');
    expect(bare).not.toContain('İstanbul');
    expect(bare).not.toContain('başka bir plazada');
    expect(bare).toBe(LOSE.zombie);
    expect(overText(save(), false, false, null, 'yok', ['Kapanış.', '', 'Yarın.'])).toBe(
      `${LOSE.zombie}\n\nKapanış.\n\nYarın.`,
    );
    // kazanınca kapanış satırı eklenmez
    expect(overText(save({ day: 1 }), true, false, null, 'zombie', ['x'])).toBe(
      overText(save({ day: 1 }), true, false, null, 'zombie'),
    );
  });
});

describe('hafta zorluğu', () => {
  it('ilk hafta nötr, sonra doğrusal artar, tavanda durur', () => {
    expect(weekScale(1)).toMatchObject({ hp: 1, spawn: 1, boss: 1, pay: 1, ease: true, peppers: 0 });
    const w2 = weekScale(2);
    expect(w2.hp).toBeCloseTo(1.15);
    expect(w2.boss).toBeCloseTo(1.08); // F2E (balance.json week.boss.per 0,13 → 0,08)
    expect(w2.ease).toBe(false);
    expect(weekScale(40)).toMatchObject({
      hp: 2,
      spawn: 1.5,
      boss: 2.5,
      pay: 1.8,
      peppers: 4,
    });
  });
  it('prim hafta katsayısıyla artar ve nedeni yazılır', () => {
    const w1 = payout(run({ week: 1 })),
      w3 = payout(run({ week: 3 }));
    expect(w3.total).toBe(Math.round(w1.base * 1.2));
    expect(w3.why).toContain('Hafta 3 zorluk primi');
  });
  it('GM fazla mesaide çıkıp gittiyse ertesi gün "Müdür seni tanıyor"', () => {
    const sv = save();
    applyDayEnd(sv, run({ gmLeft: true }), payout(run()), TWISTS[0]);
    expect(sv.next).toBe('mudur');
    expect(sv.day).toBe(1);
  });
});

describe('personaya özel twist', () => {
  it("her oynanabilir personanın en az 3 özel twist'i var ve %60 civarı öne çıkar", () => {
    // 10 personanın hepsi (denetim 2026-11-30: yeni 6'da 0'dı, arabalılar pratikte 2–3 genel twist görüyordu)
    for (const p of [
      'pinar',
      'mahmut',
      'ibo',
      'serkan',
      'hale',
      'huseyin',
      'erhan',
      'mehmet',
      'timur',
      'nuri',
    ]) {
      expect(TWISTS.filter((t) => t.who === p).length).toBeGreaterThanOrEqual(3);
      const r = new Rng(9);
      let own = 0;
      for (let i = 0; i < 2000; i++) if (pickTwist(p, null, r).who === p) own++;
      expect(own / 2000).toBeGreaterThan(0.6);
      expect(own / 2000).toBeLessThan(0.85);
    }
  });
  it('fatura o günün primini %50 artırır', () => {
    const base = payout(run()),
      f = payout(run(), 'fatura');
    expect(f.total).toBe(Math.round(base.base * 1.5));
    expect(f.why).toContain('Fatura ödendi');
  });
  it("başka personanın özel twist'i gelmez", () => {
    const r = new Rng(4);
    for (let i = 0; i < 500; i++) {
      const t = pickTwist('serkan', null, r);
      expect(!t.who || t.who === 'serkan').toBe(true);
    }
  });
});

describe('Sicil Dosyası (recordStats)', () => {
  it('süre, seri, karakter başına en iyiler, özel kartlar ve boss karnesi', () => {
    const s = save();
    applyDayEnd(
      s,
      { ...run(), persona: 'hale', secs: 290, perks: { okundu: 2 }, bosses: [{ type: 'can', sec: 31.4 }] },
      payout(run()),
      null,
    );
    applyDayEnd(
      s,
      { ...run({ win: false }), persona: 'hale', secs: 100, bosses: [{ type: 'can', sec: 22 }] },
      payout(run()),
      null,
    );
    const st = s.stats!;
    expect(st.secs).toBe(390);
    expect(st.streak).toBe(0);
    expect(st.bestStreak).toBe(1);
    expect(st.per.hale.runs).toBe(2);
    expect(st.per.hale.wins).toBe(1);
    expect(st.per.hale.perks.okundu).toBe(2);
    expect(st.boss.can).toEqual({ kills: 2, best: 22 });
  });
  it('eski kayıtta stats yoksa sıfırdan başlar', () => {
    const s = save();
    delete s.stats;
    applyDayEnd(s, { ...run(), persona: 'pinar' }, payout(run()), null);
    expect(s.stats!.per.pinar.runs).toBe(1);
  });
});

describe('mod seçici (T13)', () => {
  it('Survivor (schema 5) ya da eski Kısa/Tam değeri: Survivor (F6B tek tempo)', () => {
    expect(modeOf('survivor', true)).toBe('quick');
    expect(modeOf('quick', true)).toBe('quick'); // göç öncesi ham değer
    expect(modeOf('full', true)).toBe('quick'); // eski tam mesai seçimi de Survivor
    expect(modeOf('overtime', true)).toBe('ot');
    expect(modeOf('overtime', false)).toBe('quick'); // Fazla Mesai kapalı
  });
  it('kayıt yok ya da bozuk: Survivor', () => {
    expect(modeOf(null, true)).toBe('quick');
    expect(modeOf('xyz', true)).toBe('quick');
  });
  it('Fazla Mesai yalnız açıkken; kapalıysa Survivor', () => {
    expect(modeOf('ot', true)).toBe('ot');
    expect(modeOf('ot', false)).toBe('quick');
  });
  it('etiketlerde dakika yok; dakika ayrı alanda', () => {
    expect(PACE.label).toBe('Survivor');
    expect(PACE.min).toBe('5–6');
  });
});
