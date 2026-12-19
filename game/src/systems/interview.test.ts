import { describe, expect, it } from 'vitest';
import { BOSSC, EVENTS, SURVIVOR, bossHex, type SurvivorData } from '../data';
import {
  breathIn,
  capTouch,
  cardDur,
  curveAt,
  firstRowT,
  formStep,
  hm,
  ivBossOrder,
  ivDiff,
  ivDtk,
  ivEvents,
  ivTouchCap,
  ringPlan,
  ringR,
  rowAt,
  rowDeficit,
  siziCount,
  siziHp,
  siziPay,
  siziSlowComp,
  siziSpeed,
  sweepDir,
  sweepPlan,
  trickleStep,
} from './interview';

const S = SURVIVOR;

describe('mülakat günü: saat', () => {
  it('hm: 09:00 = 0, 18:00 = 900, bozuk NaN', () => {
    expect(hm('09:00')).toBe(0);
    expect(hm('18:00')).toBe(900);
    expect(hm('13:30')).toBeCloseTo(450, 1);
    expect(hm('x')).toBeNaN();
  });
  it('rowAt: yarım saat satırı, öncesi ilk satır', () => {
    expect(rowAt(-5)?.at).toBe('09:00');
    expect(rowAt(hm('12:10'))?.at).toBe('12:00');
    expect(rowAt(899)?.at).toBe('17:30');
    expect(rowAt(0, { rows: [] })).toBeNull();
  });
  it('§2.3 18 satır, artan saat, nefes satırları 11:00/13:00/14:30/16:00', () => {
    expect(S.rows).toHaveLength(18);
    for (let i = 1; i < S.rows.length; i++) expect(hm(S.rows[i].at)).toBeGreaterThan(hm(S.rows[i - 1].at));
    expect(S.rows.filter((r) => r.breath).map((r) => r.at)).toEqual(['11:00', '13:00', '14:30', '16:00']);
  });
  it('breathIn: nefes aralığıyla kesişen pencere', () => {
    expect(breathIn(hm('11:10'), hm('11:20'))).toBe(true);
    expect(breathIn(hm('10:40'), hm('10:50'))).toBe(false);
    expect(breathIn(hm('10:50'), hm('11:05'))).toBe(true);
  });
  it('rowDeficit: eksiğin fill payı, fazlada 0', () => {
    expect(rowDeficit(50, { min: 100 }, 0.25)).toBe(13);
    expect(rowDeficit(120, { min: 100 }, 0.25)).toBe(0);
    expect(rowDeficit(NaN, { min: 100 }, 0.25)).toBe(0);
  });
  it('kart süresi: ilk 2 sn, sonra 1,2 sn', () => {
    expect(cardDur(false)).toBe(2);
    expect(cardDur(true)).toBe(1.2);
  });
});

describe('mülakat günü: çizelge', () => {
  it('boss sırası tohumdan: aynı tohum aynı mülakatçı, mülakatçı sırada yok', () => {
    const a = ivBossOrder(7),
      b = ivBossOrder(7);
    expect(a).toEqual(b);
    expect(a.order).toHaveLength(4);
    expect(a.order).not.toContain(a.final);
    const finals = new Set(Array.from({ length: 40 }, (_, i) => ivBossOrder(i + 1).final));
    expect(finals.size).toBeGreaterThan(1);
  });
  it('olaylar: gün halkası/fırtına/boss düşer; 8 imza, 8 elit (S2 zarf ~13), 5 boss, 18:00 sonu', () => {
    const ev = ivEvents(11, EVENTS);
    expect(ev.filter((e) => e.do === 'ring' || e.do === 'storm')).toHaveLength(0);
    expect(ev.filter((e) => e.do === 'iv').map((e) => e.id)).toEqual(S.events.map((v) => v.id));
    expect(ev.filter((e) => e.do === 'elite')).toHaveLength(S.elites.length);
    expect(S.elites.length + S.bosses.at.length).toBeGreaterThanOrEqual(12); // S2 Karar 4: run başına ~13 zarf
    const bs = ev.filter((e) => e.do === 'boss');
    expect(bs.map((e) => e.time)).toEqual([...S.bosses.at, S.bosses.finalAt]);
    expect(bs[bs.length - 1]?.hp).toBe(S.bosses.finalHp);
    expect(new Set(bs.map((e) => e.type)).size).toBe(5);
    expect(ev[ev.length - 1]?.do).toBe('end');
    for (let i = 1; i < ev.length; i++) expect(ev[i].t).toBeGreaterThanOrEqual(ev[i - 1].t);
  });
  it('boss olayı gün çizelgesindeki sözünü taşır', () => {
    const ev = ivEvents(3, EVENTS),
      { final } = ivBossOrder(3),
      day = EVENTS.find((e) => e.do === 'boss' && e.type === final),
      iv = ev.find((e) => e.do === 'boss' && e.type === final);
    expect(iv?.q).toBe(day?.q);
  });
  it('tip bandı tipin ilk satırından geç kalmaz', () => {
    const ev = ivEvents(5, EVENTS);
    for (const [q, ty] of Object.entries(S.intro)) {
      const b = ev.find((e) => e.do === 'banner' && e.q === q);
      if (b) expect(b.t).toBeLessThanOrEqual(firstRowT(ty));
    }
  });
  it("elit tipi satırın ilk ana tipi (10:00 'zombie')", () => {
    expect(ivEvents(1, EVENTS).find((e) => e.do === 'elite')?.type).toBe(rowAt(hm('10:00'))?.types[0]);
  });
});

describe('formasyonlar (§2.4)', () => {
  it('süpürme dikeyde uzun eksen (y), yatayda x', () => {
    expect(sweepDir(98, 211, 0.2)).toEqual({ x: 0, y: 1 });
    expect(sweepDir(98, 211, 0.8)).toEqual({ x: 0, y: -1 });
    expect(sweepDir(480, 270, 0.2)).toEqual({ x: 1, y: 0 });
  });
  it('süpürme: üyeler görüş dışında, uyarıdan warn sn sonra görüşe girer, karşıyı geçer', () => {
    const w = 98,
      h = 211,
      d = sweepDir(w, h, 0.1),
      m = sweepPlan(w, h, d, 24, S.sweep, S.warn);
    expect(m).toHaveLength(24);
    const lead = Math.max(...m.map((p) => p.y));
    expect(-lead).toBeGreaterThan(h / 2);
    // öndeki sıra görüş kenarına warn sn'de varır
    expect((-lead - h / 2) / S.sweep.spd).toBeCloseTo(S.warn + 8 / S.sweep.spd, 3);
    // ömür: en arkadaki üye karşı kenarı geçer
    const back = Math.min(...m.map((p) => p.y));
    expect(back + S.sweep.spd * m[0].life).toBeGreaterThan(h / 2);
  });
  it('kuşatma: görüş dışında kurulur, boşluk hareket yönünde ≥ 80 birim, duruşta kalır', () => {
    const w = 98,
      h = 211,
      n = 30,
      p = ringPlan(w, h, n, 0, 1, S.ring, S.warn);
    expect(p.angs).toHaveLength(n);
    expect(p.R0).toBeGreaterThan(Math.hypot(w, h) / 2);
    expect(p.gaps[0]).toBe(0);
    // boşluk yayı (duruş yarıçapında) ≥ gap
    const minAng = Math.min(...p.angs.map((a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))));
    expect(2 * minAng * p.stop).toBeGreaterThanOrEqual(S.ring.gap);
    expect(ringR(p, 999)).toBe(p.stop);
    expect(ringR(p, 0)).toBe(p.R0);
    // içe yürüyüş closeT içinde biter
    expect((p.R0 - p.stop) / p.v).toBeLessThanOrEqual(S.ring.closeT + S.warn + 1e-6);
  });
  it('kuşatma iki boşluk: karşılıklı', () => {
    const p = ringPlan(480, 270, 40, Math.PI / 2, 2, S.ring, S.warn);
    expect(p.gaps).toHaveLength(2);
    expect(p.gaps[1] - p.gaps[0]).toBeCloseTo(Math.PI, 6);
    expect(p.angs).toHaveLength(40);
  });
  it('kuşatma: bozuk girdi sonsuz döngüye girmez', () => {
    const tiny: SurvivorData['ring'] = { ...S.ring, gap: 1e6 };
    expect(ringPlan(10, 10, 30, 0, 3, tiny, 1.2).angs.length).toBeLessThanOrEqual(30);
  });
});

describe('sabit duvar (form: wall)', () => {
  // dikey iPhone görüşü (oyun birimi): 402×874
  const w = 402,
    h = 874,
    W = S.wall,
    mr = 8;
  it('veride: en az bir duvar olayı, her duvarda en az bir boşluk', () => {
    const walls = S.events.filter((v) => v.form === 'wall');
    expect(walls.length).toBeGreaterThan(0);
    for (const v of walls) expect(v.gaps ?? 1).toBeGreaterThanOrEqual(1);
  });
  it('görüş dışında kurulur, dikey telefonda kısa kenara sığar, kaçış boşluğu ≥ gap', () => {
    for (const v of S.events.filter((e) => e.form === 'wall')) {
      const p = ringPlan(w, h, v.n, Math.PI / 2, v.gaps ?? 1, W, S.mark, mr);
      expect(p.angs).toHaveLength(v.n);
      expect(p.R0).toBeGreaterThan(Math.hypot(w, h) / 2);
      // halka ekranın kısa kenarına sığar (okunur): duruş yarıçapı + gövde ≤ yarım genişlik
      expect(p.stop + mr).toBeLessThanOrEqual(w / 2);
      // her boşluğun yayı (duruşta, gövdeler hariç) en az gap: kaçış payı sıfır değil
      for (const c of p.gaps) {
        const near = Math.min(...p.angs.map((a) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)))));
        expect(2 * near * p.stop - 2 * mr).toBeGreaterThanOrEqual(W.gap - 1e-6);
      }
      // kurulma closeT içinde biter, duvar ayakta kalma süresinden önce
      expect((p.R0 - p.stop) / p.v).toBeLessThanOrEqual(W.closeT + S.mark + 1e-6);
      expect((p.R0 - p.stop) / p.v).toBeLessThan(W.T);
    }
  });
  it('durur (ilerlemez), süre dolunca dağılır; kuşatma ise kovalayana döner', () => {
    const plan = ringPlan(w, h, 40, 0, 2, W, S.mark, mr),
      f = { cx: 100, cy: 50, ang: plan.angs[3], plan, T: 0, max: W.T, gone: true };
    const close = (plan.R0 - plan.stop) / plan.v;
    const a = formStep(f, close + 0.5) as { x: number; y: number },
      b = formStep(f, 3) as { x: number; y: number };
    expect(a).toEqual(b);
    expect(Math.hypot(a.x - f.cx, a.y - f.cy)).toBeCloseTo(plan.stop, 6);
    expect(formStep(f, W.T)).toBe('gone');
    const r = { cx: 0, cy: 0, ang: 0, plan, T: 0, max: S.ring.T };
    expect(formStep(r, S.ring.T)).toBe('chase');
  });
  it('bozuk dt (NaN, eksi) zamanı ilerletmez', () => {
    const plan = ringPlan(w, h, 10, 0, 1, W, S.mark, mr),
      f = { cx: 0, cy: 0, ang: plan.angs[0], plan, T: 1, max: W.T, gone: true };
    formStep(f, NaN);
    formStep(f, -5);
    expect(f.T).toBe(1);
  });
});

describe('Sizi Ararız (§3)', () => {
  const F = S.finale;
  it('sayı: ilk doğuş first sn, her every sn +1, en çok max', () => {
    expect(siziCount(0)).toBe(0);
    expect(siziCount(F.first)).toBe(1);
    expect(siziCount(F.first + F.every)).toBe(2);
    expect(siziCount(9999)).toBe(F.max);
  });
  it('hız: spd0 → tavan spdMax', () => {
    expect(siziSpeed(F.first)).toBeCloseTo(F.spd0, 6);
    expect(siziSpeed(F.first + F.spdEvery)).toBeCloseTo(F.spd0 + F.spdUp, 6);
    expect(siziSpeed(9999)).toBe(F.spdMax);
  });
  it('dayanma primi: her payEvery sn +payStep, tavan payMax', () => {
    expect(siziPay(F.first)).toBe(0);
    expect(siziPay(F.first + F.payEvery)).toBeCloseTo(F.payStep, 6);
    expect(siziPay(9999)).toBe(F.payMax);
  });
  it('can: hpK × CEO canı × sv/svDiv; bozuk girdide 1', () => {
    expect(siziHp(1000, 15)).toBe(F.hpK * 1000);
    expect(siziHp(NaN, 5)).toBe(1);
  });
  it('ulti yavaşlatması yarım işler', () => {
    expect(siziSlowComp(1)).toBe(1);
    expect(0.5 * siziSlowComp(0.5)).toBeCloseTo(1 - 0.5 * F.slow, 6);
  });
});

describe('Sizi Ararız rengi (bossHex)', () => {
  it('finale.tint; boss listesine (BOSSC anahtarları: Sicil, katalog) girmez', () => {
    expect(bossHex('sizi')).toBe(SURVIVOR.finale.tint);
    expect('sizi' in BOSSC).toBe(false);
  });
  it('boss renkleri ve bilinmeyen tip eskisi gibi', () => {
    for (const [t, hex] of Object.entries(BOSSC)) expect(bossHex(t)).toBe(hex);
    expect(bossHex('yok')).toBe('#ff5d73');
  });
});

describe('damla doğuş (trickle, atılan düşman)', () => {
  const S = {
    rows: [
      { at: '09:00', types: ['zombie'], min: 10, gap: 1 },
      { at: '12:00', types: ['zombie'], min: 10, gap: 1 },
      { at: '13:00', types: ['zombie'], min: 10, gap: 1, breath: true },
      { at: '13:30', types: ['zombie'], min: 10, gap: 1 },
    ],
    trickle: [{ type: 'dasher', from: '12:00', every: 10, max: 2 }],
  } as Pick<SurvivorData, 'rows' | 'trickle'>;
  const at = (h: string) => hm(h);

  it('from saatinden önce doğmaz, sonra her every sn bir tane', () => {
    const tm: number[] = [];
    expect(trickleStep(at('11:30'), 30, tm, () => 0, S)).toEqual([]);
    expect(tm[0]).toBe(0);
    let out: string[] = [];
    for (let i = 0; i < 9; i++) out = out.concat(trickleStep(at('12:10'), 1, tm, () => 0, S));
    expect(out).toEqual([]);
    expect(trickleStep(at('12:10'), 1, tm, () => 0, S)).toEqual(['dasher']);
  });

  it('canlı tavanda doğmaz, sayaç bekler; yer açılınca hemen gelir', () => {
    const tm = [0];
    for (let i = 0; i < 30; i++) expect(trickleStep(at('12:20'), 1, tm, () => 2, S)).toEqual([]);
    expect(tm[0]).toBe(10);
    expect(trickleStep(at('12:20'), 0.01, tm, () => 1, S)).toEqual(['dasher']);
  });

  it('nefes satırında doğmaz; bozuk girdi boş', () => {
    const tm = [9.9];
    expect(trickleStep(at('13:10'), 5, tm, () => 0, S)).toEqual([]);
    expect(trickleStep(NaN, 5, tm, () => 0, S)).toEqual([]);
    expect(trickleStep(at('13:40'), 0, tm, () => 0, S)).toEqual([]);
    expect(trickleStep(at('13:40'), 0.2, tm, () => 0, S)).toEqual(['dasher']);
  });

  it('trickle yoksa hiçbir şey', () => {
    expect(trickleStep(at('15:00'), 100, [], () => 0, { rows: S.rows })).toEqual([]);
  });

  it('gerçek veri: atılan düşman 12:00 sonrası, az sayıda', () => {
    const d = SURVIVOR.trickle!.find((x) => x.type === 'dasher')!;
    expect(hm(d.from)).toBeGreaterThanOrEqual(hm('12:00'));
    expect(d.max).toBeLessThanOrEqual(4);
  });
});

describe('Mülakat Günü zorluğu (survivor.json diff)', () => {
  it('eğri doğrusal, uçlarda sabit, boşsa 1', () => {
    const P: [number, number][] = [
      [300, 1],
      [900, 1.6],
    ];
    expect(curveAt(P, 0)).toBe(1);
    expect(curveAt(P, 600)).toBeCloseTo(1.3);
    expect(curveAt(P, 2000)).toBe(1.6);
    expect(curveAt(undefined, 500)).toBe(1);
    expect(curveAt([], 500)).toBe(1);
  });
  it('ilk dakikalar okunur: 09:00 katı 1, eğri azalmaz, boss katı sabit', () => {
    const D = SURVIVOR.diff!;
    expect(ivDiff(0, false)).toEqual({ hp: 1, dmg: 1, spd: 1, xp: 1 });
    for (const k of ['hp', 'dmg', 'spd', 'xp'] as const) {
      let prev = 0;
      for (let t = 0; t <= 900; t += 30) {
        const v = ivDiff(t, false)[k];
        expect(v).toBeGreaterThanOrEqual(prev);
        prev = v;
      }
    }
    expect(ivDiff(0, true).hp).toBe(D.boss ?? 1);
    expect(ivDiff(800, true)).toEqual({ hp: D.boss ?? 1, dmg: 1, spd: 1, xp: 1 });
    expect(ivDiff(500, false, {})).toEqual({ hp: 1, dmg: 1, spd: 1, xp: 1 });
  });
});

describe('Mülakat persona alınan hasar çarpanı (survivor.json dtkBy)', () => {
  it('alan ya da persona yoksa 1', () => {
    expect(ivDtk('pinar', {})).toBe(1);
    expect(ivDtk('nuri', { dtkBy: { pinar: 1.2 } })).toBe(1);
  });
  it('veri ana personaları ölçülü tutar (0,5–1,5)', () => {
    for (const id of ['pinar', 'mahmut', 'ibo', 'serkan']) {
      const k = ivDtk(id, SURVIVOR);
      expect(k).toBeGreaterThanOrEqual(0.5);
      expect(k).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('Mülakat temas tavanı (survivor.json touchCap)', () => {
  it('alan yoksa sınırsız: hasar aynen döner (diğer modlar bugünkü gibi)', () => {
    expect(ivTouchCap({})).toBe(Infinity);
    expect(ivTouchCap({ touchCap: {} })).toBe(Infinity);
    expect(ivTouchCap({ touchCap: { hpPct: 0 } })).toBe(Infinity);
    expect(capTouch(115, 0.05, 115, 1, Infinity)).toBe(115);
  });
  it('kalabalıkta saniyede en çok hpPct × azami can; tam candan ölüm ≥ 1/hpPct sn', () => {
    const cap = ivTouchCap(SURVIVOR);
    expect(cap).toBeGreaterThan(0);
    expect(cap).toBeLessThanOrEqual(0.67); // ≥ 1,5 sn
    // 17:30 kalabalığı: 39 temas ~2300 hasar/sn, 115 can, 1/60 sn adım
    let hp = 115,
      t = 0;
    while (hp > 0 && t < 10) {
      hp -= capTouch(2300 / 60, 1 / 60, 115, 1, cap);
      t += 1 / 60;
    }
    expect(t).toBeGreaterThanOrEqual(1 / cap - 0.02);
  });
  it('tavan altındaki temas değişmez; zırh (dtk) tavandan sonra işler', () => {
    expect(capTouch(1, 0.05, 115, 1, 0.5)).toBe(1);
    expect(capTouch(1000, 0.1, 100, 1, 0.5)).toBeCloseTo(5);
    expect(capTouch(1000, 0.1, 100, 0.91, 0.5)).toBeCloseTo(5 * 0.91);
  });
});
