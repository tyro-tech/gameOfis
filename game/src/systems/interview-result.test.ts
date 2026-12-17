// Mülakat Günü sonucu (ADR 0022): takvimsiz kayıt etkisi, rozet, Fazla Mesai kilidi eşlemesi. Saf.
import { describe, expect, it } from 'vitest';
import { SURVIVOR } from '../data';
import type { RunResult } from './meta';
import { applyInterviewEnd, ivOf, ivPay, type IvEnd } from './interview-result';
import { applyResult, ruleFits, ruleOf } from './run-result';
import { noteShift } from './lines/memory';
import type { SaveData } from './save';
import { defaults } from './save-migrate';

const save = (o: Partial<SaveData> = {}): SaveData => ({
  ...defaults(),
  seenTut: true,
  seenProlog: true,
  ...o,
});
const run = (o: Partial<RunResult> = {}): RunResult => ({
  win: true,
  kills: 300,
  level: 18,
  t: 900,
  rule: 'pzt',
  week: 1,
  persona: 'pinar',
  ...o,
});
const end = (o: Partial<IvEnd> = {}): IvEnd => ({
  done: true,
  met: false,
  hidden: false,
  endured: 0,
  endure: 0,
  ...o,
});

describe('ivOf', () => {
  it('eski kayıtta sıfır, bozuk değer temizlenir', () => {
    expect(ivOf(save())).toEqual({ runs: 0, done: 0, sizi: 0, best: 0 });
    const sv = save({ iv: { runs: NaN, done: -3, sizi: 2.7, best: 'x' } as never });
    expect(ivOf(sv)).toEqual({ runs: 0, done: 0, sizi: 2, best: 0 });
  });
});

describe('applyInterviewEnd', () => {
  it('takvim yazılmaz: gün, twist, hafta, Performans Notu aynı kalır', () => {
    const sv = save({ day: 7, next: null, lastTwist: 'zam' }),
      ref = structuredClone(sv);
    applyInterviewEnd(sv, run(), end());
    expect(sv.day).toBe(ref.day);
    expect(sv.lastTwist).toBe(ref.lastTwist);
    expect(sv.next).toBe(ref.next);
    expect(sv.cal).toEqual(ref.cal);
    expect(sv.finale).toBe(ref.finale);
  });
  it('18:00 = mülakat tamamlandı: wins + iv.done; ölüm = fesih', () => {
    const a = save();
    applyInterviewEnd(a, run(), end());
    expect([a.wins, a.fesih, a.runs, a.iv!.runs, a.iv!.done]).toEqual([1, 0, 1, 1, 1]);
    const b = save();
    applyInterviewEnd(b, run({ win: false, t: 500 }), end({ done: false }));
    expect([b.wins, b.fesih, b.iv!.runs, b.iv!.done]).toEqual([0, 1, 1, 0]);
  });
  it('mülakatçı devrildi + tamamlandı = eski Cuma kazancı (friWins, Fazla Mesai kilidi)', () => {
    const sv = save();
    applyInterviewEnd(sv, run(), end({ met: true }));
    expect(sv.friWins).toBe(1);
    expect(sv.ot?.open).toBe(true);
    const no = save();
    applyInterviewEnd(no, run(), end({ met: false }));
    expect(no.friWins ?? 0).toBe(0);
    expect(no.ot?.open ?? false).toBe(false);
  });
  it('açık olan kapanmaz: önceki Fazla Mesai kilidi ve sayaçlar korunur', () => {
    const sv = save({ friWins: 3, wins: 9, ot: { open: true } as SaveData['ot'] });
    applyInterviewEnd(sv, run({ win: false }), end({ done: false }));
    expect(sv.friWins).toBe(3);
    expect(sv.wins).toBe(9);
    expect(sv.ot?.open).toBe(true);
  });
  it('gizli son: rozet ilk kez yeni, sonra sayaç', () => {
    const sv = save();
    expect(applyInterviewEnd(sv, run(), end({ hidden: true })).badgeNew).toBe(true);
    expect(applyInterviewEnd(sv, run(), end({ hidden: true })).badgeNew).toBe(false);
    expect(sv.iv!.sizi).toBe(2);
  });
  it('dayanma primi: oran prime çarpan + satır; bozuk oran yok sayılır', () => {
    const a = ivPay(run(), { endure: 0 }),
      b = ivPay(run(), { endure: 0.2 }),
      c = ivPay(run(), { endure: NaN });
    expect(b.total).toBeGreaterThan(a.total);
    expect(b.why[b.why.length - 1]).toBe(SURVIVOR.text.sys.endure.replace('{n}', '20'));
    expect(c.total).toBe(a.total);
  });
  it('lanet, gündem, seçim run sonunda temizlenir', () => {
    const sv = save({ agenda: 'kopru', curse: 'x' as never });
    applyInterviewEnd(sv, run(), end());
    expect(sv.agenda).toBeNull();
    expect(sv.curse).toBeNull();
  });
});

describe('run-result interview kuralı', () => {
  it('cfg.iv → interview; yalnız iv açıkken uyar', () => {
    expect(ruleOf({ mode: 'survivor', iv: true }, false)).toBe('interview');
    expect(ruleOf({ mode: 'survivor' }, false)).toBe('day');
    expect(ruleFits({ mode: 'survivor', iv: true }, 'interview')).toBe(true);
    expect(ruleFits({ mode: 'survivor' }, 'interview')).toBe(false);
  });
  it('applyResult interview → applyInterviewEnd ile aynı kayıt', () => {
    const sv = save(),
      ref = structuredClone(sv);
    const fx = applyResult(
      sv,
      { mode: 'survivor', iv: true },
      { rule: 'interview', run: run(), iv: end(), goals: null },
    );
    const want = applyInterviewEnd(ref, run(), end());
    if (ref.lines) noteShift(ref.lines, true, undefined); // satır hafızası (Fesih geçmişi) aynı kuralla
    expect(fx).toMatchObject({ rule: 'interview', pay: want.pay, badgeNew: false });
    expect(sv).toEqual(ref);
  });
});

describe('₺ kalibrasyonu (survivor-mode.md §7.1)', () => {
  // bot ölçümü 2026-12-18: IV=1 orta profil, Teklif Paketi boş (K0), 16 koşu medyanı (DUMP `hr[].k`, `iv.endured`)
  it('orta K0: 18:00 ≈ ₺100, 13:00 ölümü ≈ ₺40 (±%10)', () => {
    const at18 = ivPay(run({ kills: 4880, level: 18, t: 900, win: true }), { endure: 0.04 }),
      at13 = ivPay(run({ kills: 954, level: 10, t: 400, win: false }), { endure: 0 });
    expect(at18.total).toBeGreaterThanOrEqual(90);
    expect(at18.total).toBeLessThanOrEqual(110);
    expect(at13.total).toBeGreaterThanOrEqual(36);
    expect(at13.total).toBeLessThanOrEqual(44);
  });
  it('prim çoğunlukla süreden: etkisiz sayısı 3 kat oynasa 18:00 primi ≤ %20 oynar', () => {
    const lo = ivPay(run({ kills: 2000 }), { endure: 0 }).total,
      hi = ivPay(run({ kills: 6000 }), { endure: 0 }).total;
    expect(hi / lo).toBeLessThanOrEqual(1.2);
  });
});

describe('Teklif Paketi + başarım (Survivor 2. aşama)', () => {
  it('Hisse Opsiyonu prim çarpanı + döküm satırı; prim tabanı survivor.json pay', () => {
    const a = ivPay(run(), { endure: 0 }),
      b = ivPay(run(), { endure: 0, hisse: 0.2 });
    expect(b.total).toBe(Math.round(a.base * a.mult * 1.2));
    expect(b.why[b.why.length - 1]).toMatch(/\+%20$/);
    expect(ivPay(run(), { endure: 0, hisse: NaN }).total).toBe(a.total);
  });
  it('applyResult interview + ach olguları: ilk mülakat a01 karnede, sayaçlar kayıtta', () => {
    const sv = save();
    const fx = applyResult(
      sv,
      { mode: 'survivor', iv: true },
      {
        rule: 'interview',
        run: run(),
        iv: end(),
        ach: {
          persona: 'pinar',
          venue: 'acik',
          noon: true,
          done: true,
          kills: 10,
          bosses: [],
          evos: [],
          nohit: 0,
          policy: 0,
        },
        goals: null,
      },
    ) as Extract<ReturnType<typeof applyResult>, { rule: 'interview' }>;
    expect(fx.ach.shown.map((d) => d.id)).toEqual(expect.arrayContaining(['a01', 'a02']));
    expect(fx.ach.shown.length).toBeLessThanOrEqual(3);
    expect(sv.ach?.c.noon).toBe(1);
  });
});
