import { describe, expect, it } from 'vitest';
import { CHOICES, type ChoiceData } from '../data';
import {
  ChoiceClock,
  NO_FX,
  PLACEHOLDER,
  T,
  choiceLines,
  choicePay,
  choicesOn,
  fxOf,
  live,
  midBase,
  record,
  sceneOfMid,
  stackFx,
  topTutum,
  type DaySecim,
  type Tutum,
} from './choices';
import { applyDayEnd, type Pay, type RunResult } from './meta';
import { emptyStats, type SaveData } from './save';
import { EventTimeline } from './events';

/** T10 (Faz E kapalı) verisi: eski kurallar bu veriyle sınanır (bayrak kapalıyken oyun bugünkü gibi). */
const V1 = live({ ...CHOICES, v2: { ...CHOICES.v2!, approved: false } } as ChoiceData);

describe('zamanlama (ChoiceClock)', () => {
  it('Lafı kes 300 ms sonra ve yalnız satır yazılırken', () => {
    const c = new ChoiceClock();
    c.open(1000);
    expect(c.canCut(1000 + T.cutDelayMs - 1, true)).toBe(false);
    expect(c.canCut(1000 + T.cutDelayMs, true)).toBe(true);
    expect(c.canCut(1000 + T.cutDelayMs, false)).toBe(false); // satır bitti: artık yanıt sırası
  });
  it('A/B: 250 ms giriş kilidi; süre açılış animasyonu bitince başlar, answerMs + 250 ms coyote; sonra Dinle', () => {
    const c = new ChoiceClock();
    c.open(0);
    c.lineDone(500);
    expect(c.canCut(600, false)).toBe(false);
    expect(c.canPick(500 + T.lockMs - 1)).toBe(false);
    expect(c.canPick(500 + T.lockMs)).toBe(true);
    expect(c.lead).toBe(Math.max(T.lockMs, T.openMs));
    const end = 500 + c.lead + T.answerMs;
    expect(c.bar(end)).toBe(0);
    expect(c.canPick(end + T.coyoteMs)).toBe(true); // coyote: çubuk 0'da, düğme hâlâ basılır
    expect(c.expired(end + T.coyoteMs)).toBe(false);
    expect(c.canPick(end + T.coyoteMs + 1)).toBe(false);
    expect(c.expired(end + T.coyoteMs + 1)).toBe(true);
  });
  it('süre çubuğu 1 → 0 açılış bitince boşalır; kalan süre; sonuç bir kez', () => {
    const c = new ChoiceClock();
    c.open(0);
    expect(c.bar(100)).toBe(1);
    c.lineDone(0);
    expect(c.bar(T.lockMs)).toBe(1);
    expect(c.bar(T.openMs)).toBe(1); // T14: açılış sürerken süre işlemez
    expect(c.left(T.openMs)).toBe(T.answerMs);
    expect(c.bar(c.lead + T.answerMs / 2)).toBeCloseTo(0.5);
    expect(c.left(c.lead + T.answerMs / 2)).toBeCloseTo(T.answerMs / 2);
    expect(c.left(c.lead + T.answerMs + 100)).toBe(0);
    expect(c.take('a')).toBe(true);
    expect(c.take('b')).toBe(false);
    expect(c.done).toBe('a');
    expect(c.canPick(T.lockMs + 10)).toBe(false);
    expect(c.expired(1e9)).toBe(false);
  });
  it('açılış paneli gösterilmeden Lafı kes yok (B1: anlatıcı panelinde düğme ve seçim kapalı)', () => {
    const c = new ChoiceClock();
    expect(c.canCut(5000, true)).toBe(false);
    expect(c.canPick(5000)).toBe(false);
    c.open(6000);
    expect(c.canCut(6000 + T.cutDelayMs, true)).toBe(true);
  });
  it('lineDone yalnız ilk anı tutar', () => {
    const c = new ChoiceClock();
    c.open(0);
    c.lineDone(100);
    c.lineDone(900);
    expect(c.doneAt).toBe(100);
  });
  it('tasarım sayıları (Bedo §3; T14 cevap 2×): 300 / 7000 / 250 (Faz E kapalı); Faz E cevap 10000', () => {
    expect(V1.timing.answerMs).toBe(7000);
    expect(T.answerMs).toBe(CHOICES.v2?.approved ? 10000 : 7000);
    const t = V1.timing;
    expect([t.cutDelayMs, t.answerMs, t.coyoteMs, t.lockMs]).toEqual([300, 7000, 250, 250]);
  });
  it('T14 açılış: kademe 80–120 ms, toplam ≤ 400 ms, üç seçenekte her biri ≥ 120 ms görünür hale gelir', () => {
    expect(T.openStepMs).toBeGreaterThanOrEqual(80);
    expect(T.openStepMs).toBeLessThanOrEqual(120);
    expect(T.openMs).toBeLessThanOrEqual(400);
    expect(T.openMs - 2 * T.openStepMs).toBeGreaterThanOrEqual(120);
    expect(T.openRise).toBeGreaterThan(0);
  });
});

describe('sahne eşleme', () => {
  it('MID kökü: haftalık / tekrar sürümleri aynı sahne', () => {
    expect(midBase('bedo_w2')).toBe('bedo');
    expect(midBase('murat_again')).toBe('murat');
    expect(sceneOfMid('murat_w3', 0)).toBe('murat');
    expect(sceneOfMid('can', 1)).toBe('mudur');
    expect(sceneOfMid('kuyruk', 2)).toBeNull();
  });
  it("boss sahnesi günde bir: hafta içi Bedo, Cuma GM (Cuma'da Bedo seçim açmaz)", () => {
    expect(sceneOfMid('bedo', 0)).toBe('boss');
    expect(sceneOfMid('gm', 0)).toBeNull();
    expect(sceneOfMid('gm', 4)).toBe('boss');
    expect(sceneOfMid('bedo', 4)).toBeNull();
  });
  it('özellik bayrağı: onay ya da ?choices', () => {
    const off = { ...CHOICES, approved: false } as ChoiceData;
    expect(choicesOn('', off)).toBe(false);
    expect(choicesOn('?test', off)).toBe(false);
    expect(choicesOn('?test&choices', off)).toBe(true);
    expect(choicesOn('', { ...off, approved: true })).toBe(true);
  });
});

describe('etki hesabı', () => {
  it('Murat A: çay ×1,25 (30 → 37,5 → 38, pickups yuvarlar); NO_FX değişmez', () => {
    const f = stackFx(NO_FX, fxOf('murat', 'a', V1));
    expect(Math.round(30 * f.heal)).toBe(38);
    expect(NO_FX.heal).toBe(1);
    expect(Object.isFrozen(NO_FX)).toBe(true);
  });
  it('gündemin üstüne çarpılır; boss canı sahnenin boss tipine, kaydırma korunur', () => {
    const base = { ...NO_FX, heal: 1.2, ew: {}, boss: { bedo: { at: 700, hp: 1.1 } } };
    const f = stackFx(base, fxOf('boss', 'listen', V1), 'bedo');
    expect(f.heal).toBe(1.2);
    expect(f.boss.bedo.hp).toBeCloseTo(1.1 * 0.92);
    expect(f.boss.bedo.at).toBe(700);
    expect(base.boss.bedo.hp).toBe(1.1); // girdi değişmez
    const m = stackFx(NO_FX, fxOf('mudur', 'cut', V1), 'can');
    expect(m.boss.can.hp).toBeCloseTo(1.1);
    const b = stackFx(NO_FX, fxOf('mudur', 'b', V1), 'can');
    expect(b.spawn).toBeCloseTo(0.92);
  });
  it('hiçbir seçim boss canını ±%10 dışına taşımaz (tek sahne)', () => {
    for (const s of ['murat', 'mudur', 'boss'] as const)
      for (const ch of ['listen', 'a', 'b', 'cut'] as const) {
        const hp = fxOf(s, ch).bossHp ?? 1;
        expect(hp, `${s}.${ch}`).toBeGreaterThanOrEqual(0.9 - 1e-9);
        expect(hp, `${s}.${ch}`).toBeLessThanOrEqual(1.1 + 1e-9);
      }
  });
  it('bozuk değer yok sayılır', () => {
    const f = stackFx(NO_FX, { heal: NaN, xp: -1, spawn: 0 } as never, 'bedo');
    expect([f.heal, f.xp, f.spawn]).toEqual([1, 1, 1]);
    expect(f.boss.bedo).toBeUndefined();
  });
  it('prim: seçimlerin çarpımı + tutanak satırı; seçim yoksa 1', () => {
    expect(choicePay(null, V1)).toMatchObject({ mul: 1, why: [], log: [] });
    const p = choicePay({ mudur: 'a', boss: 'b' }, V1);
    expect(p.mul).toBeCloseTo(1.15 * 1.2);
    expect(p.why[0]).toMatch(/\+%38/);
    expect(p.log).toEqual([]); // kapalıyken tutanakta yeni satır yok
    expect(choicePay({ mudur: 'cut' }, V1).why[0]).toMatch(/−%10/);
  });
});

describe('Sicil kaydı', () => {
  it('bugünkü seçim + kalıcı tutum; aynı sahne günde bir kez', () => {
    const sv: { secim?: DaySecim | null; tutum?: Tutum } = {};
    expect(record(sv, 'murat', 'cut', { muratAt: 0 })).toBe(true);
    expect(record(sv, 'murat', 'a')).toBe(false);
    expect(sv.secim).toEqual({ murat: 'cut', muratAt: 0 });
    record(sv, 'boss', 'cut', { bossType: 'bedo' });
    record(sv, 'mudur', 'listen');
    expect(sv.tutum).toEqual({ murat: { cut: 1 }, boss: { cut: 1 }, mudur: { listen: 1 } });
    expect(topTutum(sv.tutum)).toEqual({ ch: 'cut', n: 2 });
    expect(topTutum(undefined)).toBeNull();
  });
  it('applyDayEnd (Faz E): seçim primi işlenir, bugünkü seçim silinir, tutum kalır, ilişki işlenir', () => {
    const sv = {
      day: 0,
      gold: 0,
      earned: 0,
      runs: 0,
      wins: 0,
      fesih: 0,
      kills: 0,
      stats: emptyStats(),
      secim: { mudur: 'a', rel: { mudur: 1 } },
      tutum: { mudur: { a: 3 } },
    } as unknown as SaveData;
    const pay: Pay = { base: 100, mult: 1, total: 100, why: [] };
    const run: RunResult = { win: true, kills: 0, level: 1, t: 900, rule: 'pzt' };
    applyDayEnd(sv, run, pay, null);
    expect(pay.total).toBe(125); // Ek İş prim ×1,25
    expect(sv.gold).toBe(125);
    expect(sv.bestPay).toBe(125);
    expect(pay.why.some((w) => /Diyalog/.test(w))).toBe(true);
    expect(pay.log).toEqual(['Seçim: Ek İş · Kalabalık ×1,2 (15–18) · prim ×1,25', 'Müdürler +1 (1/3)']);
    expect(sv.rel).toEqual({ murat: 0, mudur: 1, bedo: 0 });
    expect(sv.secim).toBeNull();
    expect(sv.tutum).toEqual({ mudur: { a: 3 } });
  });
  it('geç / ara sahneler kapalı = nötr: kayıt yok, prim değişmez', () => {
    const sv = {
      day: 0,
      gold: 0,
      earned: 0,
      runs: 0,
      wins: 0,
      fesih: 0,
      kills: 0,
      stats: emptyStats(),
    } as unknown as SaveData;
    const pay: Pay = { base: 100, mult: 1, total: 100, why: [] };
    applyDayEnd(sv, { win: true, kills: 0, level: 1, t: 900, rule: 'pzt' }, pay, null);
    expect(pay.total).toBe(100);
    expect(sv.tutum).toBeUndefined();
  });
});

describe('metin', () => {
  it('onaysızken yalnız nötr yer tutucu', () => {
    for (const s of ['murat', 'mudur', 'boss'] as const) {
      const l = choiceLines(s, 'bedo', 'kuyruk', { ...CHOICES, approved: false });
      expect(l.open).toBe(PLACEHOLDER.npc);
      expect([l.a, l.b, l.cut]).toEqual(['Seçenek A', 'Seçenek B', 'Lafı kes']);
      expect(Object.values(l.react).every((r) => r === '…')).toBe(true);
    }
  });
  it('onaylı metin: boss tipine göre (yoksa default), Murat Dinle fısıltısı ilk boss tipine göre', () => {
    const tx = (o: string) => ({
      open: o,
      listen: { react: 'L' },
      opts: [
        { id: 'a' as const, label: 'A1', react: 'RA' },
        { id: 'b' as const, label: 'B1', react: 'RB' },
      ],
      interrupt: { label: 'K1', react: 'RK' },
      hint: { kuyruk: 'H' },
    });
    const data = {
      ...CHOICES,
      approved: true,
      scenes: {
        ...CHOICES.scenes,
        murat: { ...CHOICES.scenes.murat, text: tx('M') },
        mudur: { ...CHOICES.scenes.mudur, text: undefined },
        boss: { ...CHOICES.scenes.boss, text: { default: tx('D'), gm: tx('G') } },
      },
    } as ChoiceData;
    expect(choiceLines('boss', 'gm', null, data).open).toBe('G');
    expect(choiceLines('boss', 'bedo', null, data).open).toBe('D');
    const m = choiceLines('murat', null, 'kuyruk', data);
    expect([m.a, m.b, m.cut, m.react.listen, m.react.cut]).toEqual(['A1', 'B1', 'K1', 'H', 'RK']);
    expect(choiceLines('murat', null, 'can', data).react.listen).toBe('L');
    expect(choiceLines('mudur', 'can', null, data).open).toBe('…'); // metni olmayan sahne nötr
  });
});

describe('zaman çizelgesi ekleme (fısıltı)', () => {
  it('olay sıraya girer, aynı anlılardan sonra', () => {
    const tl = new EventTimeline([
      { t: 100, do: 'banner' },
      { t: 300, do: 'boss', type: 'kuyruk' },
    ]);
    tl.add({ t: 290, do: 'banner', title: 'FISILTI' });
    tl.add({ t: 100, do: 'banner', title: 'x' });
    const all = [...tl.due(1000)];
    expect(all.map((e) => e.title ?? e.do)).toEqual(['banner', 'x', 'FISILTI', 'boss']);
  });
});
