import { describe, expect, it } from 'vitest';
import { COMMUTE, EVENTS, NEXTFX, PERSONA, ROSTER, clockStr } from '../data';
import {
  AGENDAS,
  CALM,
  CURSES,
  DAY_IDS,
  FRI_RISK_MAX,
  PAY_MAX,
  PAY_MIN,
  agendaOf,
  agendaPay,
  agendaPool,
  curseOf,
  curseOpen,
  dayKey,
  effParts,
  mergeFx,
  pickAgenda,
  pickCurses,
  resolveDay,
  rollDay,
  scaleEvents,
  shiftBosses,
  weightOf,
  type AgendaCtx,
} from './agenda';
import { remember, type Hist } from './gen';
import { payout } from './meta';

const ctx = (o: Partial<AgendaCtx> = {}): AgendaCtx => ({ persona: 'pinar', rule: 'sal', week: 1, ...o });
const PERSONAS = [...Object.keys(PERSONA), ...Object.keys(ROSTER)];
const MORNS = [null, ...COMMUTE.factors.map((f) => f.id)];
const MODS = [null, ...Object.keys(NEXTFX)];

describe('gündem seçimi', () => {
  it('aynı (persona, gün, mesai, geçmiş) → aynı gündem', () => {
    for (let d = 1; d < 20; d++) expect(pickAgenda(ctx(), d, d + 3).id).toBe(pickAgenda(ctx(), d, d + 3).id);
  });
  it('dünkü gündem tekrar gelmez', () => {
    let hist: Hist = {};
    let last = '';
    for (let d = 1; d < 60; d++) {
      const c = ctx({ rule: DAY_IDS[d % 5] }),
        a = pickAgenda(c, d, d, hist).id;
      if (agendaPool(c).length > 1) expect(a).not.toBe(last);
      hist = remember(hist, 'agenda', 'pinar', a);
      last = a;
    }
  });
  it('çeşitlilik: 100 günde en az 6 farklı gündem', () => {
    let hist: Hist = {};
    const seen = new Set<string>();
    for (let d = 1; d < 100; d++) {
      const a = pickAgenda(ctx({ rule: DAY_IDS[d % 5], week: 1 + Math.floor(d / 5) }), d, d, hist).id;
      seen.add(a);
      hist = remember(hist, 'agenda', 'pinar', a);
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });
  it('uygunluk: not listeleri gündemi havuzdan çıkarır', () => {
    expect(weightOf(agendaOf('denetim')!, ctx({ mod: 'zam' }))).toBe(0);
    expect(weightOf(agendaOf('kopru')!, ctx({ rule: 'sal' }))).toBe(0);
    expect(weightOf(agendaOf('sunucu')!, ctx({ persona: 'hale' }))).toBe(0);
    expect(weightOf(agendaOf('sprint')!, ctx({ morn: 'kalabalik' }))).toBe(0);
    expect(weightOf(agendaOf('yemekhane')!, ctx({ rule: 'car' }))).toBe(0);
    expect(agendaPool(ctx({ mod: 'zam' })).some((a) => a.id === 'denetim')).toBe(false);
  });
  it('ağırlık = w × gün × hafta × persona', () => {
    const d = agendaOf('denetim')!;
    expect(weightOf(d, ctx({ rule: 'pzt', week: 1, persona: 'pinar' }))).toBeCloseTo(1);
    expect(weightOf(d, ctx({ rule: 'sal', week: 2, persona: 'huseyin' }))).toBeCloseTo(1.5 * 1.5 * 2);
    // hafta 4+ hafta 3 gibi
    expect(weightOf(d, ctx({ week: 7 }))).toBeCloseTo(weightOf(d, ctx({ week: 3 })));
  });
  it("Cuma'da riskli gündem gelmez", () => {
    for (const a of agendaPool(ctx({ rule: 'cum' }))) expect(a.risk ?? 1).toBeLessThanOrEqual(FRI_RISK_MAX);
    expect(weightOf(agendaOf('denetim')!, ctx({ rule: 'cum' }))).toBe(0);
  });
  it('boş havuz yok: tüm gün × persona × hafta × sabah × twist kombinasyonlarında aday var (Olağan Gün dahil)', () => {
    for (const rule of DAY_IDS)
      for (const persona of PERSONAS)
        for (const week of [1, 2, 3, 4])
          for (const morn of MORNS)
            for (const mod of MODS) {
              const p = agendaPool({ persona, rule, week, morn, mod });
              expect(p.length).toBeGreaterThan(0);
              expect(p.some((a) => a.id === CALM)).toBe(true);
            }
  });
});

describe('lanetler', () => {
  it('iki farklı aday, tekrarlanabilir', () => {
    const a = pickCurses(ctx(), 5, 6),
      b = pickCurses(ctx(), 5, 6);
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(a).toHaveLength(2);
    expect(a[0].id).not.toBe(a[1].id);
  });
  it('uygunluk lanetlerde de geçerli', () => {
    for (let d = 1; d < 40; d++) {
      expect(pickCurses(ctx({ persona: 'hale' }), d, d).some((c) => c.id === 'bildirim')).toBe(false);
      expect(pickCurses(ctx({ mod: 'kahve' }), d, d).some((c) => c.id === 'caysiz')).toBe(false);
    }
  });
  it('Cuma risk yasağı lanetlere uygulanmaz (risk metin)', () => {
    expect(weightOf(curseOf('kamera')!, ctx({ rule: 'cum' }), false)).toBeGreaterThan(0);
  });
  it('dünkü seçilen lanet bugün önerilmez', () => {
    const hist = remember({}, 'curse', 'pinar', 'kamera');
    for (let d = 1; d < 30; d++)
      expect(pickCurses(ctx(), d, d, hist).some((c) => c.id === 'kamera')).toBe(false);
  });
  it('3. mesaiden itibaren, ilk gün yok', () => {
    expect(curseOpen(0)).toBe(false);
    expect(curseOpen(1)).toBe(false);
    expect(curseOpen(2)).toBe(true);
    expect(curseOpen(5, true)).toBe(false);
  });
});

describe('mergeFx', () => {
  it('çarpanlar birleşir, gündem oyuncu eksenlerine dokunamaz', () => {
    const f = mergeFx(agendaOf('denetim'), curseOf('kamera'));
    expect(f.espd).toBeCloseTo(1.15 * 1.2);
    expect(f.hp).toBe(1);
    const fake = { ...agendaOf('sakin')!, fx: { hp: 0.5, xp: 2, regen0: true, spawn: 1.1 } };
    const g = mergeFx(fake, null);
    expect(g.hp).toBe(1);
    expect(g.xp).toBe(1);
    expect(g.regen0).toBe(false);
    expect(g.spawn).toBeCloseTo(1.1);
  });
  it('lanet oyuncu eksenleri ve ew/boss', () => {
    const f = mergeFx(agendaOf('sunucu'), curseOf('bildirim'));
    expect(f.ew.wa).toBe(0);
    expect(f.ew.mail).toBe(0);
    expect(f.ew.cal).toBe(2);
    expect(f.ew.bot).toBe(2);
    expect(mergeFx(null, curseOf('caysiz')).regen0).toBe(true);
    expect(mergeFx(null, curseOf('toplanti')).hp).toBeCloseTo(0.8);
    const s = mergeFx(agendaOf('sunum'), null);
    expect(s.boss.bedo).toEqual({ at: 540, hp: 0.85 }); // F5O: eşit takvimde Bedo 14:40 → 14:24
  });
  it('etkisiz: gündem/lanet yoksa hepsi 1', () => {
    const f = mergeFx(null, null);
    expect([f.espd, f.ehp, f.spawn, f.heal, f.hp, f.area, f.xp]).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });
});

describe('shiftBosses', () => {
  const bosses = (ev: typeof EVENTS) => ev.filter((e) => e.do === 'boss');
  it('Sunum Günü: Bedo 540 (14:24), sıra korunur, GM / m55 / bitiş yerinde', () => {
    const ev = shiftBosses(EVENTS, { bedo: { at: 540, hp: 1 } });
    const b = bosses(ev);
    expect(b.map((e) => e.type)).toEqual(['kuyruk', 'can', 'bedo', 'gm', 'm55']);
    const bedo = b.find((e) => e.type === 'bedo')!;
    expect(bedo.t).toBe(540);
    expect(bedo.time).toBe(clockStr(540));
    expect(b.find((e) => e.type === 'gm')!.t).toBe(700);
    expect(b.find((e) => e.type === 'm55')!.t).toBe(891);
    expect(ev[ev.length - 1].do).toBe('end');
    // girdi değişmedi
    expect(EVENTS.find((e) => e.type === 'bedo')!.t).toBe(566.67);
  });
  it('sıra bozulamaz, komşuya ≥40 sn, t ≥ 60, m55 kaymaz', () => {
    const ev = shiftBosses(EVENTS, {
      bedo: { at: 100, hp: 1 },
      kuyruk: { at: 10, hp: 1 },
      m55: { at: 500, hp: 1 },
    });
    const b = bosses(ev);
    expect(b.map((e) => e.type)).toEqual(['kuyruk', 'can', 'bedo', 'gm', 'm55']);
    expect(b.find((e) => e.type === 'bedo')!.t).toBe(540); // can 433 + 40 Murat'a (500) değer → Murat + 40
    expect(b.find((e) => e.type === 'kuyruk')!.t).toBeGreaterThanOrEqual(60);
    expect(b.find((e) => e.type === 'm55')!.t).toBe(891);
    for (let i = 1; i < b.length - 1; i++) expect(b[i].t - b[i - 1].t).toBeGreaterThanOrEqual(40);
  });
  it('Murat Bey ziyaretine 40 sn yaklaşmaz', () => {
    const ev = shiftBosses(EVENTS, { kuyruk: { at: 160, hp: 1 } }),
      k = ev.find((e) => e.type === 'kuyruk')!;
    for (const m of ev.filter((e) => e.do === 'murat'))
      expect(Math.abs(k.t - m.t)).toBeGreaterThanOrEqual(40);
  });
  it('kayma yoksa olaylar aynı', () => {
    expect(shiftBosses(EVENTS, {}).map((e) => e.t)).toEqual(
      [...EVENTS].sort((a, b) => a.t - b.t).map((e) => e.t),
    );
  });
});

describe('prim', () => {
  const run = { kills: 240, level: 10, t: 900, rule: 'sal', quick: false };
  it('gündem primi kazanınca da kaybedince de, lanetinki yalnız kazanınca', () => {
    const base = payout({ ...run, win: true }),
      ag = payout({ ...run, win: true, agenda: 'denetim' }),
      both = payout({ ...run, win: true, agenda: 'denetim', curse: 'kamera' }),
      lose = payout({ ...run, win: false, agenda: 'denetim', curse: 'kamera' }),
      lose0 = payout({ ...run, win: false });
    expect(ag.mult).toBeCloseTo(base.mult * 1.3);
    expect(both.mult).toBeCloseTo(base.mult * 1.6);
    expect(lose.mult).toBeCloseTo(lose0.mult * 1.3);
    expect(both.why.some((w) => w.startsWith(`Lanet: ${curseOf('kamera')!.t}`))).toBe(true);
    expect(lose.why.some((w) => w.startsWith('Lanet'))).toBe(false);
    expect(ag.why).toContain(`Gündem: ${agendaOf('denetim')!.t} +%30`); // metin veriden (Narrative değiştirebilir)
  });
  it('ek pay [-%15, +%60] aralığında', () => {
    for (const a of AGENDAS)
      for (const c of [null, ...CURSES]) {
        const { extra } = agendaPay(a.id, c?.id, true);
        expect(extra).toBeGreaterThanOrEqual(PAY_MIN - 1e-9);
        expect(extra).toBeLessThanOrEqual(PAY_MAX + 1e-9);
      }
    const cap = agendaPay('denetim', 'caysiz', true); // 0,30 + 0,35 → 0,60
    expect(cap.extra).toBeCloseTo(PAY_MAX);
    expect(cap.why.some((w) => w.startsWith('Ek prim tavanı'))).toBe(true);
    expect(agendaPay('kopru', null, true).extra).toBeCloseTo(-0.15);
  });
  it('bilinmeyen id etkisiz', () => {
    expect(agendaPay('yok', 'yok', true)).toEqual({ extra: 0, why: [] });
  });
});

describe('kancalar ve metin', () => {
  it('resolveDay: scene data > URL > kayıt; bilinmeyen id yok sayılır', () => {
    expect(resolveDay({ agenda: 'sunum' }, '?agenda=denetim', { agenda: 'pasta' }).agenda).toBe('sunum');
    expect(resolveDay({}, '?agenda=denetim&curse=kamera', { agenda: 'pasta' })).toEqual({
      agenda: 'denetim',
      curse: 'kamera',
    });
    expect(resolveDay({ agenda: 'xx' }, '?agenda=yy', { agenda: 'pasta', curse: 'zz' })).toEqual({
      agenda: 'pasta',
      curse: null,
    });
    expect(resolveDay({ curse: 'none' }, '?curse=kamera', {}).curse).toBeNull();
  });
  it('effParts: ödül sarı, zarar kırmızı, etkisiz gri', () => {
    expect(effParts('Düşmanlar %15 hızlı. Prim +%30.').map((p) => p.tone)).toEqual(['bad', 'good']);
    expect(effParts(agendaOf('sakin')!.eff)[0].tone).toBe('none');
    expect(effParts(agendaOf('pasta')!.eff).map((p) => p.tone)).toEqual(['good', 'bad']);
  });
});

describe('reply-all fırtınası ve mail ağırlığı (T6)', () => {
  const storms = (ev: typeof EVENTS) => ev.filter((e) => e.do === 'storm');
  it('mail 0 (Sunucu Bakımı): fırtına hiç yok, diğer olaylar aynı', () => {
    const ev = scaleEvents(EVENTS, mergeFx(agendaOf('sunucu'), null).ew);
    expect(storms(EVENTS).length).toBeGreaterThan(0);
    expect(storms(ev)).toHaveLength(0);
    expect(ev.length).toBe(EVENTS.length - storms(EVENTS).length);
  });
  it('lanet mail ×2 de 0 × 2 = 0 kalır', () => {
    expect(storms(scaleEvents(EVENTS, mergeFx(agendaOf('sunucu'), curseOf('bildirim')).ew))).toHaveLength(0);
  });
  it('ölçek: mail ×2 iki kat, ağırlık yoksa aynı; girdi değişmez', () => {
    const n0 = storms(EVENTS).map((e) => e.n);
    expect(storms(scaleEvents(EVENTS, { mail: 2 })).map((e) => e.n)).toEqual(n0.map((n) => n! * 2));
    expect(storms(scaleEvents(EVENTS, {})).map((e) => e.n)).toEqual(n0);
    expect(storms(scaleEvents(EVENTS, undefined)).map((e) => e.n)).toEqual(n0);
    expect(storms(EVENTS).map((e) => e.n)).toEqual(n0);
  });
});

describe('yeniden giriş: gündem korunur (T6)', () => {
  const c = ctx({ persona: 'pinar', rule: 'sal', week: 2 });
  it('aynı gün + mesai + persona: aynı gündem ve lanet adayları, geçmiş değişse de', () => {
    const a = rollDay(null, c, 6, 4, {});
    expect(a.fresh).toBe(true);
    expect(a.pick.key).toBe(dayKey(6, 4, 'pinar'));
    // ilk girişte geçmişe yazılan gündem ikinci girişte "dünkü" sayılıp başkası çekilmesin
    const h: Hist = remember({}, 'agenda', 'pinar', a.pick.agenda);
    for (const k of a.pick.curses) remember(h, 'curse', 'pinar', k);
    const b = rollDay(a.pick, c, 6, 4, h);
    expect(b.fresh).toBe(false);
    expect(b.pick).toEqual(a.pick);
  });
  it('yeni mesai ya da persona: yeniden seçilir', () => {
    const a = rollDay(null, c, 6, 4, {});
    expect(rollDay(a.pick, c, 7, 5, {}).fresh).toBe(true);
    expect(rollDay(a.pick, { ...c, persona: 'ibo' }, 6, 4, {}).fresh).toBe(true);
  });
  it('kayıttaki gündem artık uygun değilse (ya da bilinmiyorsa) yeniden seçilir', () => {
    const hc = { ...c, persona: 'hale' };
    const bad = { key: dayKey(6, 4, 'hale'), agenda: 'sunucu', curses: [] };
    expect(weightOf(agendaOf('sunucu')!, hc)).toBe(0);
    const r = rollDay(bad, hc, 6, 4, {});
    expect(r.fresh).toBe(true);
    expect(r.pick.agenda).not.toBe('sunucu');
    expect(rollDay({ ...bad, agenda: 'yok-boyle' }, hc, 6, 4, {}).fresh).toBe(true);
  });
});
