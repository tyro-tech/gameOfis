import { describe, expect, it } from 'vitest';
import { OVERTIME } from '../data';
import {
  OT_CAP,
  OtRun,
  bossDmgOf,
  bossMul,
  clockText,
  curseOffer,
  darkLevel,
  enemyMul,
  hourQ,
  markOtUnlock,
  markOtWarned,
  needsOtWarning,
  mergeCurses,
  otDtk,
  otLines,
  otScore,
  otUnlocked,
  stayOk,
  stayRuleOf,
  stayTune,
  payOt,
  recordOt,
  rushSpd,
} from './overtime';
import { Rng } from './rng';
import { line, say } from './lines/book';
import { LineMemory, STREAM } from './lines/memory';
import type { SaveData } from './save';

const T = OVERTIME.tune;
const sv = (o: Partial<SaveData> = {}) =>
  ({ day: 0, gold: 0, earned: 0, runs: 0, friWins: 0, ...o }) as SaveData;

/** Bir saati sonuna kadar sür: hepsini doğur, hepsini öldür, boss girer. */
function clearHorde(r: OtRun, dt = 0.1) {
  let alive = 0;
  for (let i = 0; i < 20000 && r.phase !== 'boss'; i++) {
    const o = r.step(dt, alive, OT_CAP.wave);
    alive += o.spawn;
    while (alive > 0) {
      alive--;
      r.onKill();
    }
  }
}

describe('kilit (ölçüt 1)', () => {
  const LOCK = { openForAll: false };
  it('Cenk 2026-12-02: veri bayrağıyla herkese baştan açık (yeni kayıt)', () => {
    expect(OVERTIME.openForAll).toBe(true);
    expect(otUnlocked(sv())).toBe(true);
  });
  it('bayrak kapalıyken eski kilit: Cuma kazanılmadan kapalı, bayrak yazılır', () => {
    const s = sv();
    expect(otUnlocked(s, LOCK)).toBe(false);
    expect(markOtUnlock(s)).toBe(false);
    expect(s.ot?.open).toBeFalsy();
    s.friWins = 1;
    expect(otUnlocked(s, LOCK)).toBe(true);
    expect(markOtUnlock(s)).toBe(true);
    expect(s.ot!.open).toBe(true);
    expect(markOtUnlock(s)).toBe(false); // ikinci kez yeni değil
  });
  it('bayrak tek başına yeter (eski kayıt friWins olmadan)', () => {
    expect(otUnlocked(sv({ ot: { open: true } as SaveData['ot'] }), LOCK)).toBe(true);
  });
});

describe('"Kal?" kartı (Cenk 2026-12-02: her kazanılan günde)', () => {
  const day = { win: true, finale: false, gmStory: false, tutorial: false, inOt: false };
  const LOCK = { openForAll: false };
  it('openForAll açıkken temiz kayıtta (Cuma kazanılmadan) kazanılan gün sonunda çıkar', () => {
    expect(stayOk(day, sv())).toBe(true);
  });
  it('kayıp, final, GM hikâyesi, eğitim, zaten fazla mesai, Vaka (daily): çıkmaz', () => {
    for (const k of ['finale', 'gmStory', 'tutorial', 'inOt', 'daily'] as const)
      expect(stayOk({ ...day, [k]: true }, sv()), k).toBe(false);
    expect(stayOk({ ...day, win: false }, sv())).toBe(false);
  });
  it('mod "Kal" profili yoksa (off) çıkmaz', () => {
    expect(stayOk({ ...day, off: true }, sv())).toBe(false);
  });
  it('bayrak kapalıyken eski davranış: Cuma kilidi açılana dek yok', () => {
    const s = sv();
    expect(stayOk(day, s, LOCK)).toBe(false);
    s.friWins = 1;
    markOtUnlock(s);
    expect(stayOk(day, s, LOCK)).toBe(true);
  });
});

describe('"Kal" mod profili (Cenk 2026-12-18: FM Hikâye/Survivor uzantısı, modes.json stay)', () => {
  it('Hikâye 6 saat akşam sonu (Kal? var); Survivor: Kal yok (Cenk 2026-12-20: 18:00 → Sizi Ararız); diğerleri yok', () => {
    expect(stayRuleOf({ mode: 'story' })).toEqual({ hours: 6, end: 'evening' });
    expect(
      stayOk(
        {
          win: true,
          finale: false,
          gmStory: false,
          tutorial: false,
          inOt: false,
          off: !stayRuleOf({ mode: 'story' }),
        },
        sv(),
      ),
    ).toBe(true);
    expect(stayRuleOf({ mode: 'survivor', iv: true })).toBeNull();
    // takvimli gün (?iv=0) Hikâye motoru: testler Kal akışını bununla koşar (ivOnly → else 'day')
    expect(stayRuleOf({ mode: 'survivor', iv: false })).toEqual({ hours: 6, end: 'evening' });
    for (const mode of ['daily', 'tutorial', 'overtime'] as const)
      expect(stayRuleOf({ mode }), mode).toBeNull();
  });
  it('bozuk/eksik profil: null; saat tam sayıya iner; bilinmeyen son akşam', () => {
    const R = { a: { hours: 2.7, end: 'x' }, b: { hours: 0, end: 'evening' }, c: null };
    const tR = R as unknown as Parameters<typeof stayRuleOf>[1];
    expect(stayRuleOf({ mode: 'story' }, tR)).toBeNull(); // story → 'day' anahtarı yok
    expect(stayRuleOf({ mode: 'story' }, { day: R.a } as never)).toEqual({ hours: 2, end: 'evening' });
    expect(stayRuleOf({ mode: 'story' }, { day: R.b } as never)).toBeNull();
  });
  it('stayTune yalnız saati değiştirir; aynıysa aynı nesne', () => {
    const t = { ...OVERTIME.tune };
    expect(stayTune(null, t)).toBe(t);
    expect(stayTune({ hours: t.hours, end: 'evening' }, t)).toBe(t);
    expect(stayTune({ hours: 3, end: 'sizi' }, t)).toEqual({ ...t, hours: 3 });
  });
});

describe('12+ uyarı kartı (Cenk 2026-12-02: yalnız ilk giriş)', () => {
  it('yeni kayıtta gerekir, onaydan sonra gerekmez; oyun içi ipucu bayrağına (seen) dokunmaz', () => {
    const s = sv();
    expect(needsOtWarning(s)).toBe(true);
    markOtWarned(s);
    expect(needsOtWarning(s)).toBe(false);
    expect(s.ot!.seen).toBe(false);
  });
});

describe('saat ilerlemesi iş yüküne bağlı (ölçüt 2)', () => {
  it('%0 → XX:00, %50 → XX:25, boss ayaktayken XX:50, boss ölünce (XX+1):00', () => {
    const r = new OtRun('title');
    expect(clockText(r.clockMin())).toBe('18:00');
    for (let i = 0; i < 40; i++) r.step(0.1, 0, OT_CAP.wave); // intro biter
    expect(r.phase).toBe('horde');
    for (let i = 0; i < r.q / 2; i++) r.onKill();
    expect(clockText(r.clockMin())).toBe('18:25');
    clearHorde(r);
    expect(r.phase).toBe('boss');
    for (let i = 0; i < 1000; i++) r.step(0.1, 0, OT_CAP.wave);
    expect(clockText(r.clockMin())).toBe('18:50'); // boss düşmeden saat ilerlemez
    r.bossDown();
    expect(clockText(r.clockMin())).toBe('19:00');
  });
  it('clockText sınırları', () => {
    expect(clockText(0)).toBe('18:00');
    expect(clockText(359)).toBe('23:59');
    expect(clockText(360)).toBe('24:00');
    expect(clockText(420)).toBe('01:00'); // 24:00 sonrası sarar
    expect(clockText(360, true)).toBe('00:00');
    expect(clockText(NaN)).toBe('18:00');
  });
});

describe('bütçe ve takviye (ölçüt 3, 4)', () => {
  it('takviyesiz saatte doğan = Q', () => {
    const r = new OtRun('title');
    let n = 0,
      alive = 0;
    for (let i = 0; i < 5000 && r.phase !== 'boss'; i++) {
      // hızlı oyuncu: her adımda yarısını öldürür
      const o = r.step(0.05, alive, OT_CAP.wave);
      n += o.spawn;
      alive += o.spawn;
      const k = Math.ceil(alive / 2);
      for (let j = 0; j < k; j++) r.onKill();
      alive -= k;
    }
    expect(r.stalls).toBe(0);
    expect(n).toBe(hourQ(1));
    expect(r.phase).toBe('boss');
  });
  it('eşik aşılınca stallEvery sn arayla takviye; doğan = Q + takviye', () => {
    const r = new OtRun('title');
    let n = 0,
      strong = 0,
      t = 0;
    // kaçan oyuncu: hiç öldürmez, bütçe biter ama canlı > leftover → boss gelmez
    for (; t < T.intro + T.stallAfter.quick + 3 * T.stallEvery + 1; t += 0.1) {
      const o = r.step(0.1, n, OT_CAP.wave);
      n += o.spawn;
      strong += o.strong;
    }
    expect(r.stalls).toBe(4); // eşikte 1 + 3 aralık
    expect(r.q).toBe(hourQ(1) + 4 * T.stallPack);
    expect(n).toBe(r.q);
    expect(strong).toBe(4);
    expect(r.phase).toBe('horde');
  });
  it('stallBoss takviyeden sonra boss kalanlar varken de girer (sonsuz kaçma yok)', () => {
    const r = new OtRun('title');
    let n = 0;
    for (let i = 0; i < 100000 && (r.phase === 'intro' || r.phase === 'horde'); i++)
      n += r.step(0.1, n, OT_CAP.wave).spawn;
    expect(r.phase).toBe('boss');
    expect(r.stalls).toBe(T.stallBoss);
  });
  it('takviye sayacı saat başı sıfırlanır: stallBoss ile biten saatten sonraki saat önce horde oynar', () => {
    // kök neden (2026-12-02, kart akışı ayrılınca tests/overtime.mjs'de çıktı): sayaç koşu boyu tutuluyordu, 1. saat
    // stallBoss'la bitince sonraki her saat horde'suz (iş yükü 0) doğrudan boss'a geçiyordu
    const r = new OtRun('title');
    let n = 0;
    for (let i = 0; i < 100000 && (r.phase === 'intro' || r.phase === 'horde'); i++)
      n += r.step(0.1, n, OT_CAP.wave).spawn;
    expect(r.phase).toBe('boss');
    r.bossDown();
    for (let i = 0; i < 1000 && r.phase === 'calm'; i++) r.step(0.1, 0, OT_CAP.wave);
    expect(r.phase).toBe('breather');
    r.nextHour();
    expect(r.hourStalls).toBe(0);
    let spawned = 0;
    for (let i = 0; i < 400 && r.phase !== 'boss'; i++) spawned += r.step(0.1, spawned, OT_CAP.wave).spawn;
    expect(r.phase).toBe('horde');
    expect(spawned).toBeGreaterThan(0);
    expect(r.stalls).toBe(T.stallBoss); // koşu toplamı korunur
  });
  it('tavan doluysa doğmaz, NaN dt düşürmez', () => {
    const r = new OtRun('title');
    for (let i = 0; i < 40; i++) r.step(0.1, 0, 0);
    expect(r.spawned).toBe(0);
    expect(() => r.step(NaN, 0, NaN)).not.toThrow();
  });
});

describe('boss evresinde kaçma önlemi (T7)', () => {
  // kök neden (2026-12-02, bot MODE=overtime 16/128 takılı): oyuncu boss'tan hızlı kaçınca (İbrahim/Mahmut, yakın
  // menzil) boss hiç hasar almıyor, saat XX:50'de sonsuza dek duruyordu; takviye yalnız horde evresindeydi
  const R = T.bossRush;
  /** kaçan oyuncu: hiç öldürmez; stallBoss ile boss girer */
  function toBoss(r: OtRun) {
    let n = 0;
    for (let i = 0; i < 100000 && r.phase !== 'boss'; i++) n += r.step(0.1, n, OT_CAP.wave).spawn;
    expect(r.phase).toBe('boss');
    return n;
  }
  it('boss `after` sn içinde düşmezse her `every` sn hızlanma; öncesinde yok', () => {
    const r = new OtRun('title'),
      n = toBoss(r);
    let rush = 0;
    for (let t = 0; t < R.after.quick - 0.5; t += 0.1) if (r.step(0.1, n, OT_CAP.wave).rush) rush++;
    expect(rush).toBe(0);
    for (let t = 0; t < 1 + 3 * R.every; t += 0.1) if (r.step(0.1, n, OT_CAP.wave).rush) rush++;
    expect(rush).toBe(4); // eşikte 1 + 3 aralık
    expect(r.bossRush).toBe(4);
    expect(r.phase).toBe('boss');
    expect(r.clockMin()).toBe(50); // saat XX:50'de durur, hızlanma saati ilerletmez
  });
  it('sonraki boss sayacı sıfırdan başlar', () => {
    const f = new OtRun('title'),
      n = toBoss(f);
    for (let t = 0; t < R.after.quick + 1; t += 0.1) f.step(0.1, n, OT_CAP.wave);
    expect(f.bossRush).toBeGreaterThan(0);
    f.bossDown();
    for (let i = 0; i < 1000 && f.phase === 'calm'; i++) f.step(0.1, 0, OT_CAP.wave);
    f.nextHour();
    toBoss(f);
    expect(f.bossRush).toBe(0);
    expect(f.rushes).toBeGreaterThan(0); // koşu toplamı korunur
  });
  it('09:00 GM hızlanmaz (kendi dawn.hold süresi var)', () => {
    const r = new OtRun('title');
    r.hour = T.dawn.finalHour;
    r.q = 0;
    let rush = 0;
    for (let t = 0; t < R.after.quick + 5 * R.every; t += 0.1) if (r.step(0.1, 0, OT_CAP.wave).rush) rush++;
    expect(r.phase).toBe('boss');
    expect(rush).toBe(0);
  });
  it('rushSpd: sonlu adımda kaçan oyuncuyu geçer, tavan oyuncu × over, bozuk girdi güvenli', () => {
    // en yavaş boss (can 14) ile hızlı oyuncu (koşu kartlı ~90 px/sn)
    let s = 14,
      k = 0;
    const p = 90;
    while (s <= p && k < 100) {
      s = rushSpd(s, p);
      k++;
    }
    expect(s).toBeGreaterThan(p);
    expect(k).toBeLessThan(20);
    for (let i = 0; i < 50; i++) s = rushSpd(s, p);
    expect(s).toBeCloseTo(p * R.over, 5); // tavanda durur
    expect(rushSpd(s, p * 2)).toBeGreaterThan(s); // oyuncu sonradan hızlanırsa boss da devam eder
    expect(rushSpd(200, 50)).toBe(200); // zaten hızlıysa yavaşlatmaz
    expect(Number.isFinite(rushSpd(NaN, 54))).toBe(true);
    expect(rushSpd(20, NaN)).toBe(20);
    expect(rushSpd(0, 54)).toBeGreaterThan(0);
  });
});

describe('boss sırası ve ölçek (ölçüt 5)', () => {
  it('§1 tablosu: kuyruk, can, bedo, gm, m55, final', () => {
    const r = new OtRun('title'),
      seen: string[] = [];
    for (let h = 1; h <= 6; h++) {
      seen.push(r.bossType);
      clearHorde(r);
      expect(r.bossDown()).toBe(h === 6);
      for (let i = 0; i < 200; i++) r.step(0.1, 0, OT_CAP.wave);
      expect(r.phase).toBe('breather');
      expect(r.hold).toBe(true);
      if (h < 6) r.nextHour();
    }
    expect(seen).toEqual(['kuyruk', 'can', 'bedo', 'gm', 'm55', 'board']);
    expect(clockText(r.clockMin())).toBe('24:00');
    expect(r.end('won')).toBe(true);
    expect(r.phase).toBe('won');
    expect(r.end('dead')).toBe(false); // sonuç bir kez
    expect(r.clockMin()).toBe(360);
    expect(r.hoursDone).toBe(6);
  });
  it('Sabahla: 00:00–09:00 tavanlı; boss sırası başa sarar, 05:00 sonrası sert, 09:00 GM ile biter', () => {
    const r = new OtRun('title'),
      D = T.dawn;
    for (let h = 1; h < D.finalHour; h++) {
      clearHorde(r);
      expect(r.bossDown()).toBe(h === 6); // karar yalnız ilk 24:00'te
      for (let i = 0; i < 200; i++) r.step(0.1, 0, OT_CAP.wave);
      expect(r.phase).toBe('breather');
      r.nextHour();
      if (h === 6) {
        expect(r.bossType).toBe('kuyruk');
        expect(r.night).toBe(true);
        expect(clockText(r.clockMin(), r.night)).toBe('00:00');
      }
    }
    expect(r.last).toBe(true);
    expect(r.bossType).toBe(D.finalBoss);
    expect(r.q).toBe(0);
    expect(clockText(r.clockMin(), r.night)).toBe('09:00');
    expect(hourQ(D.hardFrom)).toBeGreaterThan(hourQ(D.hardFrom - 1) * 1.2); // sert dalga
    expect(enemyMul(D.hardFrom).hp).toBeGreaterThan(enemyMul(D.hardFrom - 1).hp * 1.2);
    clearHorde(r); // q = 0: GM hemen girer
    expect(r.phase).toBe('boss');
    for (let i = 0; i < 100; i++) r.step(0.1, 0, OT_CAP.wave);
    expect(clockText(r.clockMin(), r.night)).toBe('09:00');
    expect(r.bossDown()).toBe(false);
    expect(r.end('dawn')).toBe(true);
    expect(r.clockMin()).toBe((D.finalHour - 1) * 60);
    expect(darkLevel(14)).toBeCloseTo(T.dark[1]);
  });
  it('Sabahçı kaydı', () => {
    const s = sv();
    recordOt(s, 'ibo', 900, 1, true);
    recordOt(s, 'ibo', 400, 1);
    expect(s.ot!.dawn).toBe(1);
    expect(s.ot!.dawnPer).toEqual({ ibo: 1 });
    expect(s.ot!.best!.min).toBe(900);
  });
  it('boss türü ve persona çarpanı (T11)', () => {
    const t = { ...T, bossDmgBy: { board: 0.5, m55: 2 }, dtkBy: { mahmut: 0.7 } };
    expect(bossDmgOf(6, 'board', t)).toBeCloseTo(bossMul(6, t).dmg * 0.5);
    expect(bossDmgOf(5, 'm55', t)).toBeCloseTo(bossMul(5, t).dmg * 2);
    expect(bossDmgOf(2, 'can', t)).toBeCloseTo(bossMul(2, t).dmg); // tabloda yok → 1
    expect(bossDmgOf(2, null, t)).toBeCloseTo(bossMul(2, t).dmg);
    expect(otDtk('mahmut', t)).toBe(0.7);
    expect(otDtk('pinar', t)).toBe(1);
    expect(otDtk('mahmut', { ...T, dtkBy: undefined })).toBe(1);
    for (const [k, v] of Object.entries(T.bossDmgBy ?? {})) expect(v, k).toBeGreaterThan(0);
  });
  it('formüller', () => {
    expect(bossMul(1)).toEqual({ hp: 1, dmg: 1 });
    expect(bossMul(3).hp).toBeCloseTo(1 + 2 * T.bossHpStep);
    expect(bossMul(3).dmg).toBeCloseTo(1 + 2 * T.bossDmgStep);
    expect(enemyMul(1)).toEqual({ hp: 1, spd: 1, dmg: 1 });
    expect(enemyMul(6).hp).toBeCloseTo(1 + 5 * T.hpStep);
    expect(enemyMul(6).spd).toBeCloseTo(1.2); // tavan +%20
    expect(enemyMul(6).dmg).toBeCloseTo(1 + 5 * T.dmgStep);
    expect(hourQ(1)).toBe(T.q1.quick);
    expect(hourQ(6)).toBe(Math.round(T.q1.quick * (1 + 5 * T.qStep)));
    expect(darkLevel(1)).toBeCloseTo(T.dark[0]);
    expect(darkLevel(6)).toBeCloseTo(T.dark[1]);
  });
});

describe('lanetler ve skor (ölçüt 6, 7)', () => {
  it('lanetler birikir, 5 saat sonunda 5 aktif; aday hep aktif olmayanlardan', () => {
    const rng = new Rng(7),
      act: string[] = [];
    for (let h = 2; h <= 6; h++) {
      const o = curseOffer(act, 'pinar', rng);
      expect(o.length).toBeGreaterThan(0);
      for (const id of o) expect(act).not.toContain(id);
      act.push(o[0]);
    }
    expect(new Set(act).size).toBe(5);
    expect(curseOffer(act, 'pinar', rng)).toEqual([]);
    expect(mergeCurses(act).regen0).toBe(true); // Çaysız Gün aktif → çay +0
  });
  it('Hale bildirim lanetini almaz', () => {
    const rng = new Rng(1);
    for (let i = 0; i < 20; i++) expect(curseOffer([], 'hale', rng)).not.toContain('bildirim');
  });
  it('skor × 1,10^n', () => {
    const base = otScore({ hoursDone: 2, kills: 100, clean: 1, curses: 0 });
    expect(base).toBe(1000 + 2000 + 100 + 500);
    expect(otScore({ hoursDone: 2, kills: 100, clean: 1, curses: 2 })).toBe(Math.round(base * 1.21));
  });
});

describe('rekor ve prim (ölçüt 8, 9)', () => {
  it('rekor: önce saat, eşitlikte puan; persona başına ve genel', () => {
    const s = sv();
    expect(recordOt(s, 'pinar', 200, 5000)).toEqual({ newBest: true, newPer: true });
    expect(recordOt(s, 'mahmut', 150, 9000)).toEqual({ newBest: false, newPer: true });
    expect(recordOt(s, 'pinar', 200, 6000)).toEqual({ newBest: true, newPer: true });
    expect(s.ot!.best).toEqual({ min: 200, score: 6000, persona: 'pinar' });
    expect(s.ot!.per.mahmut.min).toBe(150);
  });
  it('eve git tam, ölüm yarı, haftalık tavan 1 günlük ortalama', () => {
    const s = sv({ runs: 10, earned: 1000, gold: 0 }); // ortalama 100
    const a = payOt(s, { hoursDone: 3, how: 'home', pacePay: 1, week: 1 });
    expect(a.v).toBe(30);
    const b = payOt(s, { hoursDone: 3, how: 'dead', pacePay: 1, week: 1 });
    expect(b.v).toBe(15);
    const c = payOt(s, { hoursDone: 6, how: 'won', pacePay: 1, week: 1 });
    expect(c.v).toBe(55); // 100 − 45 (tavan)
    expect(c.capped).toBe(true);
    expect(payOt(s, { hoursDone: 6, how: 'won', pacePay: 1, week: 1 }).v).toBe(0);
    expect(payOt(s, { hoursDone: 1, how: 'won', pacePay: 1, week: 2 }).v).toBeGreaterThan(0); // yeni hafta
  });
});

describe('metin anahtarları (ölçüt 13, onay kapısı)', () => {
  it('eksik anahtar → null, yer tutucu yok', () => {
    expect(otLines('ot.yok.boyle')).toBeNull();
    expect(line({ ch: 'ui', who: 'ot', on: 'ot.yok.boyle' })).toBeNull();
    expect(otLines('ot.load.half', { approved: true, lines: { 'ot.load.half': ['', ' '] } })).toBeNull();
  });
  it('approved:false iken hiçbir satır çıkmaz', () => {
    const off = { approved: false, lines: OVERTIME.lines };
    for (const k of Object.keys(OVERTIME.lines)) expect(otLines(k, off)).toBeNull();
  });
  it('onaylı: ilk dalga anahtarları dolu, bir önceki satır art arda gelmez', () => {
    expect(OVERTIME.approved).toBe(true);
    for (const k of [
      'ot.mode.name',
      'ot.hint.first',
      'ot.stay.ask',
      'ot.death',
      'ot.final.name',
      'ot.dawn.card',
      'ot.dawn.0540',
      'ot.dawn.gm.intro',
      'ot.dawn.win',
    ])
      expect(otLines(k)?.length, k).toBeGreaterThan(0);
    const mem = new LineMemory(),
      rng = new Rng(3);
    let prev = '';
    for (let i = 0; i < 20; i++) {
      const l = say(
        { ch: 'ui', who: 'ot', on: 'ot.death' },
        STREAM.ot('ot.death'),
        {},
        rng.next(),
        undefined,
        mem,
      )!.text;
      expect(l).not.toBe(prev);
      prev = l;
    }
  });
  it('Sabahla saat bantları 00:00…08:00 birer satır; Murat fısıltısında "abim" yok', () => {
    const L = otLines('ot.dawn.hour')!;
    for (let h = 7; h < T.dawn.finalHour; h++) {
      const hc = clockText((h - 1) * 60, true);
      expect(L.filter((x) => x.startsWith(hc + ' ')).length, hc).toBe(1);
    }
    for (const l of otLines('ot.murat.whisper')!) expect(l).not.toMatch(/abim/);
  });
  it('düğme ≤ 16, balon/ad ≤ 40', () => {
    for (const k of [
      'ot.stay.yes',
      'ot.stay.no',
      'ot.gohome.btn',
      'ot.dawn.btn',
      'ot.breather.title',
      'ot.sicil.line',
    ])
      for (const l of OVERTIME.lines[k]) expect(l.length, k).toBeLessThanOrEqual(16);
    for (const k of [
      'ot.mode.name',
      'ot.final.name',
      'ot.final.attack',
      'ot.load.half',
      'ot.stall',
      'ot.boss.kill',
    ])
      for (const l of OVERTIME.lines[k]) expect(l.length, k).toBeLessThanOrEqual(40);
  });
});
