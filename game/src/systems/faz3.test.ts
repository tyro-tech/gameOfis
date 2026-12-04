import { describe, expect, it } from 'vitest';
import { FAZ3, GRADE, PD, UPG, UPG_F3, UPG_ORDER } from '../data';
import {
  cycleZimmet,
  esnekP,
  faz3On,
  forcedCurse,
  gradeBest,
  gradeDayEnd,
  gradeFx,
  gradeOpen,
  gradePick,
  gradeText,
  gradeWeek,
  gradeWs,
  kidemLv,
  onTwinBought,
  setGradePick,
  setTwin,
  twinOf,
  zimmetId,
  zimmetPas,
} from './faz3';
import { applyDayEnd, payout, weekScale, type RunResult } from './meta';
import { Save, type SaveData } from './save';
import { defaults } from './save-migrate';

const run = (o: Partial<RunResult> = {}): RunResult => ({
  win: true,
  kills: 240,
  level: 10,
  t: 900,
  rule: 'sal',
  quick: false,
  week: 4,
  persona: 'pinar',
  ...o,
});
const sv0 = (o: Partial<SaveData> = {}): SaveData => ({
  ...defaults(),
  seenTut: true,
  day: 15,
  gold: 0,
  earned: 0,
  up: {},
  runs: 20,
  wins: 15,
  fesih: 0,
  kills: 0,
  seenProlog: true,
  next: null,
  lastTwist: null,
  seenUnlock: [],
  bestKills: 0,
  bestPay: 0,
  fullWins: 0,
  friWins: 0,
  ...o,
});

describe('Faz 3 bayrağı (kapı)', () => {
  it('bayrak: onaylı (2026-12-02, E6 kabulü); onaysız veride kapalı, ?faz3 yerel kancası açar', () => {
    // KAPI: approved true yalnız metin onaylı (approvals/2026-12-02-faz3-lines.md) ve E6 kabulü tutarken
    expect(FAZ3.approved).toBe(true);
    expect(faz3On('')).toBe(true);
    const off = { ...FAZ3, approved: false };
    expect(faz3On('', off)).toBe(false);
    expect(faz3On('?test', off)).toBe(false);
    expect(faz3On('?test&faz3', off)).toBe(true);
    expect(faz3On('?faz3x', off)).toBe(false);
  });
  it('kapalıyken oyun bugünkü gibi: not 0 etkisi nötr, zimmet yok, ikiz Kıdem', () => {
    const fx = gradeFx(0, true);
    expect(fx).toMatchObject({
      n: 0,
      curse: false,
      ehp: 1,
      boss: 1,
      spawn: 1,
      modAll: false,
      revive: true,
      pay: 1,
    });
    const sv = sv0({ up: { kidem: 3, esnek: 5, zimmet: 1 }, twin: { kidem: 'esnek' }, zimmet: 'tepsi' });
    expect(twinOf(sv, false)).toBe('kidem');
    expect(kidemLv(sv, false)).toBe(3);
    expect(esnekP(sv, false)).toBe(0);
    expect(zimmetPas(sv, false)).toEqual({});
    expect(forcedCurse(fx, null, () => [{ id: 'x' }])).toBeNull();
  });
  it('eski tablolar aynı: Özlük 8 stat kalemi; Faz 3 kalemleri ayrı ve upg.json sırasında', () => {
    expect(Object.keys(UPG)).toHaveLength(8);
    expect(Object.keys(UPG_F3)).toEqual(['esnek', 'zimmet']);
    expect(UPG_ORDER.indexOf('esnek')).toBe(UPG_ORDER.indexOf('kidem') + 1);
    expect(UPG_ORDER.indexOf('zimmet')).toBe(UPG_ORDER.indexOf('rapor') + 1);
  });
});

describe('R20 Performans Notu', () => {
  it('veri: 5 kademe, her biri TEK eksen; metin ekip onaylı sınırda (ad ≤ 18, açıklama ≤ 40)', () => {
    expect(GRADE.steps).toHaveLength(5);
    const axes = ['curse', 'ehp', 'boss', 'spawn', 'revive'] as const;
    GRADE.steps.forEach((s, i) => {
      expect(
        axes.filter((a) => s[a] !== undefined),
        `Not ${i + 1}`,
      ).toEqual([axes[i]]);
      expect([...s.name].length).toBeLessThanOrEqual(18);
      for (const d of [s.desc, s.descMod].filter(Boolean)) expect([...d!].length).toBeLessThanOrEqual(40);
    });
    expect([...GRADE.text.badge].length).toBeLessThanOrEqual(18);
    expect([...GRADE.text.open].length).toBeLessThanOrEqual(40);
  });
  it('açılma: eski kayıt göçsüz; final → Not 1; seçici en yüksek açıkta, aşağı serbest, açığın üstü yok', () => {
    expect(gradeOpen({})).toBe(0);
    expect(gradePick({})).toBe(0);
    const sv: { finale?: string; grade?: { open: number; pick: number; best: Record<string, number> } } = {
      finale: 'kal',
    };
    expect(gradeOpen(sv)).toBe(1);
    expect(gradePick(sv)).toBe(1);
    expect(setGradePick(sv, 0)).toBe(0);
    expect(gradePick(sv)).toBe(0);
    expect(setGradePick(sv, 4)).toBe(1);
    expect(sv.grade).toEqual({ open: 1, pick: 1, best: {} });
  });
  it('birikimli: Not N, 1..N eksenlerini taşır; R13 açıkken Not 3 boss canı yerine her boss maddesi', () => {
    const f5 = gradeFx(5, false);
    expect(f5.curse).toBe(true);
    expect(f5.ehp).toBeCloseTo(1.15);
    expect(f5.boss).toBeCloseTo(1.2);
    expect(f5.spawn).toBeCloseTo(1.12);
    expect(f5.revive).toBe(false);
    expect(f5.pay).toBeCloseTo(1.5);
    const f2 = gradeFx(2, false);
    expect(f2).toMatchObject({ curse: true, boss: 1, spawn: 1, revive: true });
    expect(f2.pay).toBeCloseTo(1.2);
    const m3 = gradeFx(3, true);
    expect(m3.modAll).toBe(true);
    expect(m3.boss).toBe(1);
    expect(gradeText(3, true)?.desc).toBe(GRADE.steps[2].descMod);
    expect(gradeText(3, false)?.desc).toBe(GRADE.steps[2].desc);
    expect(gradeText(0, false)).toBeNull();
    expect(gradeFx(9, false).n).toBe(5);
  });
  it('hafta rampası not ≥ 1 iken 3. haftada donar; not 0 bugünkü', () => {
    expect(gradeWeek(7, 0)).toBe(7);
    expect(gradeWeek(7, 1)).toBe(3);
    expect(gradeWeek(2, 4)).toBe(2);
    const ws = gradeWs(weekScale(gradeWeek(9, 2)), gradeFx(2, false));
    expect(ws.hp).toBeCloseTo(weekScale(3).hp * 1.15);
    expect(ws.spawn).toBe(weekScale(3).spawn);
    expect(ws.boss).toBe(weekScale(3).boss);
    expect(ws.ease).toBe(false);
  });
  it('prim: not 0 iken bugünkü; not açıkken hafta primi donar ve ×(1 + 0,1 × not)', () => {
    const r = run({ week: 6 });
    expect(payout({ ...r, grade: 0 })).toEqual(payout(r));
    const p0 = payout(run({ week: 3 })),
      p2 = payout({ ...r, grade: 2 });
    expect(p2.base).toBe(p0.base);
    expect(p2.mult).toBeCloseTo(p0.mult * 1.2);
    expect(p2.why).toContain('Hafta 3 zorluk primi');
    expect(p2.why.some((w) => w.startsWith('Not 2 · Beklenen Düzey +%20'))).toBe(true);
  });
  it('gün sonu: zaferde rozet; açık nottayken Cuma kazanılırsa sonraki not açılır ve seçilir', () => {
    const sv = sv0({ finale: 'kal', day: 19 }); // Cuma
    const pay = payout(run({ grade: 1 }));
    applyDayEnd(sv, run({ grade: 1 }), pay, null);
    expect(sv.grade).toEqual({ open: 2, pick: 2, best: { pinar: 1 } });
    expect(gradeBest(sv, 'pinar')).toBe(1);
    // Cuma değil: açılmaz; aşağıdaki notla Cuma: açılmaz
    expect(gradeDayEnd(sv, { win: true, friday: false, persona: 'ibo', grade: 2 })).toBe(0);
    expect(gradeDayEnd(sv, { win: true, friday: true, persona: 'ibo', grade: 1 })).toBe(0);
    expect(sv.grade?.best).toEqual({ pinar: 1, ibo: 2 });
    // kayıp ve not 0 dokunmaz
    expect(gradeDayEnd(sv, { win: false, friday: true, persona: 'ibo', grade: 2 })).toBe(0);
    expect(gradeDayEnd(sv, { win: true, friday: true, persona: 'ibo', grade: 0 })).toBe(0);
    expect(sv.grade?.open).toBe(2);
    for (let i = 0; i < 6; i++) gradeDayEnd(sv, { win: true, friday: true, grade: gradePick(sv) });
    expect(sv.grade?.open).toBe(5);
  });
  it('not 0 iken applyDayEnd kayda grade yazmaz (eski kayıt aynı kalır)', () => {
    const sv = sv0({ day: 19 });
    applyDayEnd(sv, run(), payout(run()), null);
    expect(sv.grade).toBeUndefined();
  });
  it('lanet zorunlu: seçim yoksa ilk aday, seçim varsa o; adaysızsa null', () => {
    const fx = gradeFx(1, false);
    expect(forcedCurse(fx, null, () => [{ id: 'a' }, { id: 'b' }])).toBe('a');
    expect(forcedCurse(fx, 'b', () => [{ id: 'a' }])).toBe('b');
    expect(forcedCurse(fx, null, () => [])).toBeNull();
  });
});

describe('R17 Özlük v2', () => {
  it('veri: Zimmet 250 tek seviye, Esnek 80 × 1,6^sv en çok 5; metin onaylı ve "mesai" der', () => {
    expect(UPG_F3.zimmet).toMatchObject({ base: 250, max: 1, name: 'Başlangıç Zimmeti' });
    expect(UPG_F3.esnek).toMatchObject({ base: 80, max: 5, name: 'Esnek Kadro' });
    for (const u of Object.values(UPG_F3)) {
      expect([...u.name].length).toBeLessThanOrEqual(18);
      expect([...u.desc].length).toBeLessThanOrEqual(40);
      expect(u.desc).not.toMatch(/\brun\b/i);
    }
    for (const id of FAZ3.zimmet.ids) expect(PD[id], id).toBeTruthy();
  });
  it('ikiz: aynı anda biri; seviyesiz Esnek yürürlüğe girmez; kaçınma sv × %4, tavan %20', () => {
    const sv = sv0({ up: { kidem: 2 } });
    expect(twinOf(sv, true)).toBe('kidem');
    expect(setTwin(sv, 'esnek')).toBe(false);
    sv.up.esnek = 3;
    expect(setTwin(sv, 'esnek')).toBe(true);
    expect(kidemLv(sv, true)).toBe(0);
    expect(esnekP(sv, true)).toBeCloseTo(0.12);
    sv.up.esnek = 9;
    expect(esnekP(sv, true)).toBeCloseTo(0.2);
    expect(setTwin(sv, 'kidem')).toBe(true);
    expect(kidemLv(sv, true)).toBe(2);
    expect(esnekP(sv, true)).toBe(0);
  });
  it('ilk Esnek alımı: Kıdem hiç yoksa yürürlüğe girer, varsa Kıdem kalır', () => {
    const a = sv0({ up: { esnek: 1 } });
    onTwinBought(a, 'esnek');
    expect(twinOf(a, true)).toBe('esnek');
    const b = sv0({ up: { esnek: 1, kidem: 1 } });
    onTwinBought(b, 'esnek');
    expect(twinOf(b, true)).toBe('kidem');
  });
  it('Zimmet: alınmışsa seçili pasif sv1 başlar; geçersiz seçim listenin ilki; döngü bedava', () => {
    const sv = sv0({ up: { zimmet: 1 } });
    expect(zimmetPas(sv, true)).toEqual({ espresso: 1 });
    sv.zimmet = 'mesai'; // takaslı zimmetlenemez
    expect(zimmetId(sv)).toBe('espresso');
    expect(cycleZimmet(sv)).toBe('ayakkabi');
    expect(cycleZimmet(sv, -1)).toBe('espresso');
    expect(cycleZimmet(sv, -1)).toBe('terfi');
    expect(zimmetPas(sv, true)).toEqual({ terfi: 1 });
    expect(zimmetPas(sv0(), true)).toEqual({});
  });
  it('Save: fiyat ve satın alma; eski kayıt yüklenir (alanlar yok → bugünkü)', () => {
    Save.load({ gold: 1000, up: { kidem: 0 } });
    expect(Save.cost('zimmet')).toBe(250);
    expect(Save.cost('esnek')).toBe(80);
    expect(Save.buy('esnek')).toBe(true);
    expect(Save.cost('esnek')).toBe(128);
    expect(Save.data.twin).toEqual({ kidem: 'esnek' });
    expect(Save.buy('zimmet')).toBe(true);
    expect(Save.buy('zimmet')).toBe(false);
    Save.load({ day: 3, up: { kidem: 2 } });
    expect(Save.data.grade).toBeUndefined();
    expect(Save.data.zimmet).toBeUndefined();
    expect(twinOf(Save.data, true)).toBe('kidem');
    expect(gradeOpen(Save.data)).toBe(0);
    Save.reset();
  });
});
