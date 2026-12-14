// Akış durum makinesi (ADR 0016 §1, "Test kapsamı: makine tablo testi"). Saf: her durum × olay; geçersiz olay aynı
// durumda kalır, adım vermez. Ana akış bugünkü sahne sırasıyla birebir.
import { describe, expect, it } from 'vitest';
import { dailyPlan } from './daily';
import { FLOW_STATES, next, reconcile, stateOfScene, type FlowEvent, type FlowState } from './flow-machine';

const plan = dailyPlan('2026-12-04');
const EVENTS: FlowEvent[] = [
  { type: 'bootDone', cover: true },
  { type: 'coverDone' },
  { type: 'replayCover' },
  { type: 'pickMode', mode: 'survivor', persona: 'pinar', hero: true },
  { type: 'morning', persona: 'pinar' },
  { type: 'step', next: { scene: 'Game', data: { persona: 'pinar' } } },
  { type: 'startShift', data: { persona: 'pinar' } },
  { type: 'shiftEnd' },
  { type: 'next', persona: 'pinar', weekEnd: false, mode: 'survivor' },
  { type: 'retry', data: { persona: 'pinar', ot: 'title' } },
  { type: 'ending', choice: 'kal', persona: 'pinar', list: [] },
  { type: 'open', screen: 'shop', persona: 'pinar' },
  { type: 'leaveHub', persona: 'pinar' },
  { type: 'quit' },
  { type: 'reload' },
  { type: 'back' },
  { type: 'menu', mode: 'survivor' },
];
/** her olayın geçerli olduğu durumlar (tablonun beklenen hâli) */
const VALID: Record<FlowEvent['type'], FlowState[]> = {
  bootDone: ['boot'],
  coverDone: ['cover'],
  replayCover: ['menu'],
  pickMode: ['menu'],
  morning: ['menu', 'hub', 'prep', 'shop'],
  step: ['menu', 'hub', 'prep', 'shift', 'result', 'shop', 'record', 'ending'],
  startShift: ['prep', 'shift'],
  shiftEnd: ['shift', 'result'],
  next: ['shift', 'result'],
  retry: ['shift', 'result'],
  ending: ['shift', 'result'],
  open: ['menu'],
  leaveHub: ['hub'],
  quit: ['cover', 'menu', 'hub', 'prep', 'shift', 'result', 'shop', 'record', 'ending'],
  reload: ['menu'],
  back: ['shop', 'record'],
  /** F5A: yalnız mod menüsü bağlamında (aşağıda); bağlamsız hiçbir durumda geçerli değil */
  menu: [],
};
const ops = (o: ReturnType<typeof next>) =>
  o.steps.map((s) => (s.op === 'start' ? `start:${s.scene}` : s.op === 'stop' ? `stop:${s.scene}` : s.op));

describe('tablo: her durum × olay', () => {
  for (const ev of EVENTS)
    it(ev.type, () => {
      for (const s of FLOW_STATES) {
        const o = next(s, ev);
        if (VALID[ev.type].includes(s)) expect(o.invalid, `${s} + ${ev.type}`).toBeUndefined();
        else expect(o, `${s} + ${ev.type} geçersiz`).toEqual({ state: s, steps: [], invalid: true });
      }
    });
});

describe('ana akış (bugünkü sahne sırası)', () => {
  it('açılış: Boot → Kapak → Personel Dosyası; ?test kapaksız', () => {
    expect(ops(next('boot', { type: 'bootDone', cover: true }))).toEqual(['start:Cover']);
    expect(next('boot', { type: 'bootDone', cover: false })).toMatchObject({ state: 'menu' });
    expect(next('cover', { type: 'coverDone' })).toEqual({
      state: 'menu',
      steps: [{ op: 'start', scene: 'Title', data: { from: 'cover' } }],
    });
  });
  it('MESAİYE BAŞLA: kahraman cut-in → sabah planı → (Cut/Agenda zinciri) → mesai', () => {
    const a = next('menu', { type: 'pickMode', mode: 'survivor', persona: 'ibo', hero: true });
    expect(a).toEqual({
      state: 'prep',
      steps: [{ op: 'start', scene: 'HeroIntro', data: { persona: 'ibo' } }],
    });
    expect(next('menu', { type: 'pickMode', mode: 'survivor', persona: 'ibo' })).toEqual({
      state: 'prep',
      steps: [{ op: 'morning', persona: 'ibo' }],
    });
    expect(next('prep', { type: 'morning', persona: 'ibo' }).steps).toEqual([
      { op: 'morning', persona: 'ibo' },
    ]);
    const agenda = { scene: 'Agenda', data: { persona: 'ibo' } };
    expect(next('prep', { type: 'step', next: agenda })).toEqual({
      state: 'prep',
      steps: [{ op: 'start', ...agenda }],
    });
    expect(next('prep', { type: 'step', next: { scene: 'Game', data: { persona: 'ibo' } } }).state).toBe(
      'shift',
    );
  });
  it('tutanak: ertesi sabah / aynı gün tekrar → sabah; hafta sonu → Özlük; Pazartesi → sabah', () => {
    expect(next('shift', { type: 'shiftEnd' })).toEqual({ state: 'result', steps: [] });
    const n = next('result', { type: 'next', persona: 'pinar', weekEnd: false, mode: 'survivor' });
    expect(n).toEqual({ state: 'prep', steps: [{ op: 'morning', persona: 'pinar' }] });
    const w = next('result', { type: 'next', persona: 'pinar', weekEnd: true });
    expect(w.state).toBe('shop');
    expect(ops(w)).toEqual(['stop:Game', 'start:Shop']);
    expect(w.steps[1]).toMatchObject({ data: { weekend: true, persona: 'pinar' } });
    expect(next('shop', { type: 'morning', persona: 'pinar' }).state).toBe('prep');
  });
  it('ana menü: yarıda bırakılan mesai silinir, oyun sahneleri kapanır, başlık', () => {
    expect(ops(next('shift', { type: 'quit' }))).toEqual(['quitRun', 'stopRun', 'start:Title']);
    expect(next('shop', { type: 'quit' }).state).toBe('menu');
  });
  it('final: kapanış ara sahnesi, Kal → hafta sonu, İstifa → başlık', () => {
    const k = next('result', { type: 'ending', choice: 'kal', persona: 'mahmut', list: [] });
    expect(k.state).toBe('ending');
    expect(ops(k)).toEqual(['stop:Game', 'start:Cut']);
    expect(k.steps[1]).toMatchObject({ data: { next: { scene: 'Shop', data: { weekend: true } } } });
    const i = next('result', { type: 'ending', choice: 'istifa', persona: 'mahmut', list: [] });
    expect(i.steps[1]).toMatchObject({ data: { next: { scene: 'Title' } } });
    // kapanış zinciri bitince: Shop / Title
    expect(next('ending', { type: 'step', next: { scene: 'Shop', data: {} } }).state).toBe('shop');
    expect(next('ending', { type: 'step', next: { scene: 'Title' } }).state).toBe('menu');
  });
  it('Fazla Mesai ve Vaka: menüden doğrudan mesai; Tekrar aynı mesai', () => {
    const o = next('menu', { type: 'pickMode', mode: 'overtime', persona: 'serkan' });
    expect(o).toEqual({
      state: 'shift',
      steps: [{ op: 'start', scene: 'Game', data: { persona: 'serkan', ot: 'title' } }],
    });
    const d = next('menu', { type: 'pickMode', mode: 'daily', persona: 'pinar', plan });
    expect(ops(d)).toEqual(['stopRun', 'start:Game']);
    expect(d.steps[1]).toMatchObject({ data: { persona: plan.persona, daily: plan } });
    expect(next('menu', { type: 'pickMode', mode: 'daily', persona: 'pinar' }).invalid).toBe(true); // plansız
    expect(ops(next('result', { type: 'retry', data: { persona: 'pinar', daily: plan } }))).toEqual([
      'stopRun',
      'start:Game',
    ]);
  });
  it('eğitim: menüden; bitince prologun kalanı (step) ya da doğrudan mesai', () => {
    expect(next('menu', { type: 'pickMode', mode: 'tutorial', persona: 'pinar' }).steps).toEqual([
      { op: 'start', scene: 'Game', data: { persona: 'pinar', tutorial: true } },
    ]);
    expect(next('shift', { type: 'step', next: { scene: 'Cut', data: {} } }).state).toBe('prep');
    expect(next('shift', { type: 'startShift', data: { persona: 'pinar', manual: true } }).state).toBe(
      'shift',
    );
  });
});

describe('merkez ve Hikâye (Faz 3/4)', () => {
  it('Hikâye kapalı: menüden seçilemez', () => {
    expect(next('menu', { type: 'pickMode', mode: 'story', persona: 'pinar' }).invalid).toBe(true);
  });
  it('açık modların hiçbiri merkeze uğramaz (hub durumu atlanır)', () => {
    for (const mode of ['survivor', 'tutorial'] as const)
      expect(next('result', { type: 'next', persona: 'pinar', weekEnd: false, mode }).state).toBe('prep');
  });
  it('merkezden çıkış kısa sabaha (F3C, ADR 0019 §7: merkez az önce görüldü)', () => {
    expect(next('hub', { type: 'leaveHub', persona: 'pinar' })).toEqual({
      state: 'prep',
      steps: [{ op: 'morning', persona: 'pinar', short: true }],
    });
  });
});

describe('F5A mod menüsü (ctx.modes)', () => {
  const on = { modes: true };
  it('bayrak kapalı (bağlam yok / modes false): her olay bugünküyle birebir', () => {
    for (const ev of [...EVENTS, { type: 'pickMode', mode: 'story', persona: 'pinar' } as FlowEvent])
      for (const s of FLOW_STATES) {
        expect(next(s, ev, {}), `${s} + ${ev.type}`).toEqual(next(s, ev));
        expect(next(s, ev, { modes: false }), `${s} + ${ev.type}`).toEqual(next(s, ev));
      }
  });
  it('açılış, kapak, Ana menü ve yeniden kur mod ekranına', () => {
    expect(ops(next('boot', { type: 'bootDone', cover: false }, on))).toEqual(['start:Modes']);
    expect(ops(next('boot', { type: 'bootDone', cover: true }, on))).toEqual(['start:Cover']);
    expect(next('cover', { type: 'coverDone' }, on)).toEqual({
      state: 'menu',
      steps: [{ op: 'start', scene: 'Modes', data: { from: 'cover' } }],
    });
    expect(ops(next('shift', { type: 'quit' }, on))).toEqual(['quitRun', 'stopRun', 'start:Modes']);
    expect(ops(next('hub', { type: 'quit' }, on))).toEqual(['quitRun', 'stopRun', 'start:Modes']);
    expect(ops(next('menu', { type: 'reload' }, on))).toEqual(['start:Modes']);
    // F4I: gerçek son (İstifa) mod ekranına; Kal yine hafta sonuna
    const ist = next('result', { type: 'ending', choice: 'istifa', persona: 'pinar', list: [] }, on);
    expect(ist.steps[1]).toMatchObject({ data: { next: { scene: 'Modes' } } });
    expect(next('ending', { type: 'step', next: { scene: 'Modes' } }, on).state).toBe('menu');
    const kal = next('result', { type: 'ending', choice: 'kal', persona: 'pinar', list: [] }, on);
    expect(kal.steps[1]).toMatchObject({ data: { next: { scene: 'Shop' } } });
    // Özlük/Sicil (Personel Dosyası'ndan) yine Personel Dosyası'na döner
    expect(ops(next('shop', { type: 'back' }, on))).toEqual(['start:Title']);
    // T15c: lobi danışmasından açılan Sicil lobiye döner (veri yeniden çizimde korunur)
    const rec = next('menu', { type: 'open', screen: 'record', persona: 'pinar', lobby: true }, on);
    expect(rec.state).toBe('record');
    expect(rec.steps).toEqual([{ op: 'start', scene: 'Sicil', data: { lobby: true } }]);
    expect(ops(next('record', { type: 'back', lobby: true }, on))).toEqual(['start:Modes']);
  });
  it('Survivor / Fazla Mesai → Personel Dosyası mod verisiyle; geri → mod ekranı', () => {
    expect(next('menu', { type: 'menu', mode: 'survivor' }, on)).toEqual({
      state: 'menu',
      steps: [{ op: 'start', scene: 'Title', data: { mode: 'survivor' } }],
    });
    expect(next('menu', { type: 'menu', mode: 'overtime' }, on).steps).toEqual([
      { op: 'start', scene: 'Title', data: { mode: 'overtime' } },
    ]);
    expect(ops(next('menu', { type: 'menu' }, on))).toEqual(['start:Modes']);
    expect(next('menu', { type: 'menu', mode: 'daily' }, on).invalid).toBe(true);
    expect(next('shift', { type: 'menu' }, on).invalid).toBe(true);
  });
  it('Hikâye yalnız menü bağlamında: bugünkü sabah yolu (cut-in → sabah), merkez mesai sonunda', () => {
    const o = next('menu', { type: 'pickMode', mode: 'story', persona: 'pinar', hero: true }, on);
    expect(o).toEqual({
      state: 'prep',
      steps: [{ op: 'start', scene: 'HeroIntro', data: { persona: 'pinar' } }],
    });
    expect(
      next('result', { type: 'next', persona: 'pinar', weekEnd: false, mode: 'story', win: true }, on),
    ).toEqual({
      state: 'hub',
      steps: [
        { op: 'stopRun' },
        { op: 'start', scene: 'Hub', data: { persona: 'pinar', weekEnd: false, win: true, mode: 'story' } },
      ],
    });
  });
  it('mod ekranı menü durumudur', () => {
    expect(stateOfScene('Modes')).toBe('menu');
    expect(reconcile('shift', 'Modes')).toBe('menu');
  });
});

describe('uzlaştırma (yönetmeni atlayan testler/araçlar)', () => {
  it('gönderen sahne esas; sonuç ve kapanış alt durumları korunur', () => {
    expect(stateOfScene('UI')).toBe('shift');
    expect(stateOfScene('Update')).toBeNull();
    expect(reconcile('menu', 'UI')).toBe('shift');
    expect(reconcile('result', 'UI')).toBe('result');
    expect(reconcile('result', 'Game')).toBe('result');
    expect(reconcile('ending', 'Cut')).toBe('ending');
    expect(reconcile('shift', 'Title')).toBe('menu');
    expect(reconcile('prep', 'Update')).toBe('prep');
  });
});
