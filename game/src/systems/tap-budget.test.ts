// Dokunuş bütçesi (ADR 0019 §4, §7): tutanaktan 09:00'a hızlı oyuncunun dokunuşu bugünküyle aynı ya da az.
// - model: `fastPath` (kodda nerede sayıldığı yazılı)
// - gerçek yürüyüş (F3C): tutanak düğmesi (`shiftNext`) → akış makinesi → ocak Devam (`roomEvent`) → Özlük Kapat
//   (`shopClose`) → sabah planı (`planMorning`) → Cut "Geç" / Mesai Kartı "Mesaiye başla" → mesai; her ekranda
//   birincil düğmeye bir dokunuş. Bayrak kapalı ve açık, Survivor kazanç / kayıp / hafta sonu, "Yolda oyna" kapalı/açık.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TAP_BASE, TapLog, fastPath, tapCount, type Screen } from './tap-budget';
import { next, type FlowEvent, type FlowState, type HubEntry, type SceneStep } from './flow-machine';
import { roomEvent, shiftNext, shopClose } from './hub-room';
import { planMorning } from './flow';
import { Save } from './save';
import type { PersonaId } from '../data';

describe('model', () => {
  it('bugünkü yol (merkez yok, Mesai Kartı var) = taban 3', () => {
    const p = fastPath({ hub: false, card: true });
    expect(p.map((s) => s.screen)).toEqual(['tutanak', 'morning', 'card', 'shift']);
    expect(tapCount(p)).toBe(TAP_BASE);
  });
  it('F3C: ocak sabah panelinin yerini alır (merkez + Mesai Kartı = taban)', () => {
    const p = fastPath({ hub: true, card: true });
    expect(p.map((s) => s.screen)).toEqual(['tutanak', 'hub', 'card', 'shift']);
    expect(tapCount(p)).toBe(TAP_BASE);
  });
  it('hafta sonu: Özlük araya girer, iki yolda da +1', () => {
    const off = fastPath({ hub: false, card: true, weekEnd: true }),
      on = fastPath({ hub: true, card: true, weekEnd: true });
    expect(off.map((s) => s.screen)).toEqual(['tutanak', 'weekend', 'morning', 'card', 'shift']);
    expect(on.map((s) => s.screen)).toEqual(['tutanak', 'hub', 'weekend', 'card', 'shift']);
    expect(tapCount(on)).toBe(tapCount(off));
    expect(tapCount(off)).toBe(TAP_BASE + 1);
  });
  it("Hikâye merkezi: Mesai Kartı Hikâye'de yoksa bütçenin altında", () => {
    expect(tapCount(fastPath({ hub: true, card: false }))).toBeLessThan(TAP_BASE);
  });
});

/** Yerel depo taklidi: `RideSettings` (of_ride) okunur; Save.write zararsız. */
const store = new Map<string, string>();
beforeAll(() =>
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  }),
);
afterAll(() => vi.unstubAllGlobals());

type Walk = { screens: (Screen | 'ride')[]; taps: number; trace: string[] };
/**
 * Gerçek akışı yürü: tutanaktan mesaiye (09:00, yolculuk değil), her ekranda birincil düğmeye bir dokunuş. Ekran,
 * makinenin son `start` adımından ya da `morning` adımında sabah planının ilk adımından okunur (yönetmenin yaptığı).
 */
function walk(o: { flag: boolean; weekEnd: boolean; win: boolean; persona?: PersonaId }): Walk {
  const persona = o.persona ?? 'pinar',
    trace: string[] = [],
    screens: Walk['screens'] = ['tutanak'];
  let state: FlowState = 'result',
    taps = 1,
    ev: FlowEvent | null = shiftNext(
      { persona, weekEnd: o.weekEnd, win: o.win, mode: 'survivor' },
      o.flag ? '?test' : '?test&ocak=0', // F5F: ocak varsayılan açık; kapalı yol ?ocak=0
    ).ev;
  for (let i = 0; ev && i < 20; i++) {
    const out = next(state, ev);
    trace.push(`${state}:${ev.type}${out.invalid ? '!' : ''}>${out.state}`);
    expect(out.invalid, trace.join(' ')).toBeUndefined();
    state = out.state;
    let to: SceneStep | null = null;
    for (const s of out.steps)
      if (s.op === 'start') to = { scene: s.scene, data: s.data };
      else if (s.op === 'morning') to = planMorning(s.persona, s.short);
    expect(to, trace.join(' ')).not.toBeNull();
    const d = (to!.data ?? {}) as Record<string, unknown>;
    switch (to!.scene) {
      case 'Hub':
        screens.push('hub');
        taps++;
        ev = roomEvent('leave', d as unknown as HubEntry);
        break;
      case 'Shop':
        screens.push('weekend');
        taps++;
        ev = shopClose({
          weekend: !!d.weekend,
          persona,
          hub: (d.hub as HubEntry) ?? null,
          short: d.short as boolean | undefined,
        });
        break;
      case 'Cut': // "Geç ›"
        screens.push('morning');
        taps++;
        ev = { type: 'step', next: d.next as SceneStep };
        break;
      case 'Agenda': // "Mesaiye başla"
        screens.push('card');
        taps++;
        ev = { type: 'step', next: d.next as SceneStep };
        break;
      case 'Game': {
        if (!d.ride) {
          screens.push('shift');
          return { screens, taps, trace };
        }
        // oynanabilir yolculuk (dokunuş yok); bitince kalan paneller (GameScene tutDone) ya da mesai
        screens.push('ride');
        const after = (d.after as unknown[]) ?? [];
        ev = after.length
          ? {
              type: 'step',
              next: {
                scene: 'Cut',
                data: { list: after, persona, next: { scene: 'Game', data: { persona } } },
              },
            }
          : { type: 'startShift', data: { persona } };
        break;
      }
      default:
        throw new Error(`beklenmeyen sahne ${to!.scene}: ${trace.join(' ')}`);
    }
  }
  throw new Error(`mesaiye varılmadı: ${trace.join(' ')}`);
}

describe('gerçek akış yürüyüşü (F3C): bayrak açıkken dokunuş kapalı yolu aşmaz', () => {
  beforeEach(() => {
    store.clear();
    store.set('of_ride', '0');
    // eğitim + prolog görülmüş, 2. gün (Salı): kısa sabah yolu
    Object.assign(Save.data, { seenTut: true, seenProlog: true, day: 1, runs: 1, hist: {} });
  });
  const CASES = [
    ['kazanç', false, true],
    ['kayıp (aynı gün tekrar)', false, false],
    ['hafta sonu (Cuma kazancı)', true, true],
  ] as const;
  for (const [name, weekEnd, win] of CASES)
    it(name, () => {
      const off = walk({ flag: false, weekEnd, win }),
        on = walk({ flag: true, weekEnd, win });
      // kapalı: bugünkü yol, ocak yok, sabah paneli var
      expect(off.screens).toEqual(
        weekEnd
          ? ['tutanak', 'weekend', 'morning', 'card', 'shift']
          : ['tutanak', 'morning', 'card', 'shift'],
      );
      expect(off.trace.join(' ')).not.toContain('hub');
      // açık: ocak sabah panelinin yerini alır
      expect(on.screens).toEqual(
        weekEnd ? ['tutanak', 'hub', 'weekend', 'card', 'shift'] : ['tutanak', 'hub', 'card', 'shift'],
      );
      expect(on.taps).toBeLessThanOrEqual(off.taps);
      expect(off.taps).toBe(tapCount(fastPath({ hub: false, card: true, weekEnd })));
      expect(on.taps).toBe(tapCount(fastPath({ hub: true, card: true, weekEnd })));
    });
  it('"Yolda oyna" açık: yolculuk kalır, önündeki ve ardındaki paneller ocaktan gelince yok', () => {
    store.set('of_ride', '1');
    const off = walk({ flag: false, weekEnd: false, win: true }),
      on = walk({ flag: true, weekEnd: false, win: true });
    expect(off.screens).toContain('ride');
    expect(on.screens).toEqual(['tutanak', 'hub', 'card', 'ride', 'shift']);
    expect(on.taps).toBeLessThanOrEqual(off.taps);
  });
  it('Murat Bey oynanırken de (varış paneli farklı) aynı bütçe', () => {
    const off = walk({ flag: false, weekEnd: false, win: true, persona: 'murat' }),
      on = walk({ flag: true, weekEnd: false, win: true, persona: 'murat' });
    expect(on.taps).toBeLessThanOrEqual(off.taps);
  });
  it('kısa sabah kayıt işlerini yine yapar (gündem, sabah durumu); ilk gün kısalmaz', () => {
    Save.data.agenda = null;
    const p = planMorning('pinar', true);
    expect(p.scene).toBe('Agenda');
    expect(Save.data.agenda).not.toBeNull();
    expect(Save.data.morn).not.toBeNull();
    Object.assign(Save.data, { seenProlog: false });
    expect(planMorning('pinar', true).scene).toBe('Cut'); // uzun prolog: ocaktan gelse de
  });
});

describe('TapLog (headless sayaç)', () => {
  it('iki ekran arasındaki dokunuşu sayar; son girişten başlar', () => {
    const t = new TapLog();
    t.enter('tutanak');
    t.tap('tutanak'); // eski tur
    t.enter('morning');
    t.enter('shift');
    t.enter('tutanak');
    t.tap('tutanak');
    t.enter('hub');
    t.tap('hub');
    t.enter('morning');
    t.tap('morning');
    t.enter('shift');
    expect(t.between('tutanak', 'shift')).toBe(3);
    expect(t.between('hub', 'shift')).toBe(2);
  });
  it('yol yoksa null; temizlenir', () => {
    const t = new TapLog();
    expect(t.between('tutanak', 'shift')).toBeNull();
    t.enter('tutanak');
    t.tap('tutanak');
    expect(t.between('tutanak', 'shift')).toBeNull(); // mesaiye varılmadı
    t.clear();
    t.enter('tutanak');
    t.enter('shift');
    expect(t.between('tutanak', 'shift')).toBe(0);
  });
});
