import { describe, expect, it } from 'vitest';
import { F3_DARK, PERSONA, clockStr, type DarkData } from '../data';
import {
  DARK_ALPHA1,
  DARK_RATE0,
  cueT,
  darkRate,
  levelFor,
  lightsDay,
  lightsGate,
  quipLine,
  shiftGate,
  shiftStage,
  shiftTick,
  shiftVal,
  sysLine,
} from './lights';

const D = F3_DARK;
const day = (o: Partial<Parameters<typeof lightsDay>[0]> = {}) =>
  lightsDay({ week: 3, dayIdx: 4, finale: false, tutorial: false, ot: false, ...o });

/** Test içinde kapalı R22 (JSON'daki onay ne olursa olsun): karartma ve renk kayması ikisi de onaysız */
const SHUT: DarkData = { ...D, approved: false, shift: { ...D.shift, approved: false } };

describe('R22 kapı (bayrak kapalıyken oyun bugünkü gibi)', () => {
  it('sevkiyatta açık (Cenk onayı 2026-12-02): karartma ve renk kayması kancasız açılır', () => {
    // KAPI: approved true yalnız ölçüm + Cenk kararıyla (plan adım 3); R22 açıldı
    expect(D.approved).toBe(true);
    expect(D.shift.approved).toBe(true);
    for (const s of ['', '?test', '?test&faz3', '?f3=goals,tadil', '?f3=darkx', '?overtime']) {
      expect(lightsGate(s), s).toBe(true);
      expect(shiftGate(s), s).toBe(true);
    }
  });
  it('onaysız veride karartma ve renk kayması yok; yalnız ?f3=dark (ya da all) açar', () => {
    for (const s of ['', '?test', '?test&faz3', '?f3=goals,tadil', '?f3=darkx', '?overtime']) {
      expect(lightsGate(s, SHUT), s).toBe(false);
      expect(shiftGate(s, SHUT), s).toBe(false);
    }
    for (const s of ['?test&f3=dark', '?f3=goals,dark', '?f3=all']) {
      expect(lightsGate(s, SHUT), s).toBe(true);
      expect(shiftGate(s, SHUT), s).toBe(true);
    }
  });
  it('onaylı madde ana bayrak ister; renk kayması karartmadan bağımsız açılabilir', () => {
    const on: DarkData = { ...SHUT, approved: true },
      sh: DarkData = { ...SHUT, shift: { ...SHUT.shift, approved: true } };
    expect(lightsGate('', on, { approved: true })).toBe(true);
    expect(lightsGate('', on, { approved: false })).toBe(false);
    expect(shiftGate('', on, { approved: true })).toBe(false);
    expect(shiftGate('', sh, { approved: true })).toBe(true);
    expect(lightsGate('', sh, { approved: true })).toBe(false);
  });
});

describe('R22 Işıklar kapandı: an ve düzey', () => {
  it('3. hafta Cuma (ve sonrası), final görülmemişken; eğitim, Fazla Mesai, başka gün değil', () => {
    expect(day()).toBe(true);
    expect(day({ week: 4 })).toBe(true); // finali kaçıran 4. haftada yine final günü
    expect(day({ week: 2 })).toBe(false);
    expect(day({ dayIdx: 3 })).toBe(false);
    expect(day({ finale: true })).toBe(false); // bir kez: final görüldükten sonra yok
    expect(day({ tutorial: true })).toBe(false);
    expect(day({ ot: true })).toBe(false);
  });
  it('17:30 = oyun saniyesi 850; saat gösterimi tam o dakika (kısa/tam mesai aynı t ölçeği)', () => {
    const t = cueT();
    expect(t).toBe(850);
    expect(clockStr(t)).toBe('17:30');
    expect(clockStr(t - 1)).toBe('17:29');
    expect(cueT({ ...D, lights: { ...D.lights, at: 'bozuk' } })).toBe(Infinity);
    expect(cueT({ ...D, lights: { ...D.lights, at: '19:00' } })).toBe(Infinity);
  });
  it('alfa 0,55 → level ≈ 0,89 (örtü 0,62 × level); 2 sn iniş, bugünkü hız varsayılan', () => {
    const lv = levelFor(D.lights.alpha);
    expect(lv).toBeCloseTo(0.887, 2);
    expect(DARK_ALPHA1 * lv).toBeCloseTo(0.55, 5);
    expect(darkRate(0, lv, 2) * 2000).toBeCloseTo(lv, 6);
    expect(darkRate(0, 1)).toBe(DARK_RATE0);
    expect(darkRate(0.5, 0.5, 2)).toBe(DARK_RATE0);
    expect(darkRate(0, 1, NaN)).toBe(DARK_RATE0);
  });
  it('metin: onaylı 4 persona + sistem satırı; diğer 6 persona sessiz (null)', () => {
    expect(sysLine()).toBeTruthy();
    const ids = Object.keys(PERSONA);
    for (const id of ids) {
      const q = quipLine(id);
      if (['pinar', 'mahmut', 'ibo', 'serkan'].includes(id)) expect(q, id).toBeTruthy();
      else expect(q, id).toBeNull();
    }
    expect(sysLine({ ...D, lines: {} })).toBeNull();
    for (const l of Object.values(D.lines)) expect(l.length, l).toBeLessThanOrEqual(48);
  });
});

describe('R22 boss renk kayması', () => {
  it('evre: %66 ve %33 altında 1, 2; NaN/boş güvenli', () => {
    expect(shiftStage(1)).toBe(0);
    expect(shiftStage(0.67)).toBe(0);
    expect(shiftStage(0.65)).toBe(1);
    expect(shiftStage(0.33)).toBe(1);
    expect(shiftStage(0.32)).toBe(2);
    expect(shiftStage(0)).toBe(2);
    expect(shiftStage(NaN)).toBe(0);
  });
  it('0,5 sn doğrusal geçiş; evre geri dönmez (can dolsa da)', () => {
    const f = D.shift.fill;
    expect(shiftVal(f, 0, 9)).toBe(f[0]);
    expect(shiftVal(f, 1, 0)).toBeCloseTo(f[0]);
    expect(shiftVal(f, 1, D.shift.dur / 2)).toBeCloseTo((f[0] + f[1]) / 2);
    expect(shiftVal(f, 2, 99)).toBeCloseTo(f[2]);
    let st = shiftTick(undefined, 1, 0);
    expect(st.k).toBe(0);
    st = shiftTick(st, 0.5, 3);
    expect(st).toEqual({ k: 1, t: 3 });
    expect(shiftTick(st, 0.5, 4)).toBe(st); // aynı evre: an değişmez
    expect(shiftTick(st, 0.9, 5)).toBe(st); // can doldu: geri dönmez
    expect(shiftTick(st, 0.1, 6)).toEqual({ k: 2, t: 6 });
  });
});
