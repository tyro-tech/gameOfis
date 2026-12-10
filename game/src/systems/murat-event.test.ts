import { afterEach, describe, expect, it } from 'vitest';
import { CHOICES, EVENTS, QUIP, type DayEvent } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { NO_FX } from './agenda';
import { v2On } from './choices';
import { applyChoice, muratTea } from './choices-fx';
import { LineMemory } from './lines/memory';
import { applyDayEnd, type Pay, type RunResult } from './meta';
import { eventBeat } from './npcs';
import { giftFx } from './rel';
import { Rng } from './rng';
import { Save } from './save';
import { selfMuratEvents } from './self-murat';
import { Speech } from './speech';

/**
 * F6U: Murat Bey'in çay ocağı olayı (events.json `do: 'murat'`, `q: 'ev_murat'`) uçtan uca: banner, kahramanın
 * ev_murat lafı (Murat oynanırken de), ilişki sayacı (seçim → `secim.rel` → gün sonu `rel`), `mod:muratkus` bağlamı.
 */
const MURAT_EVS = EVENTS.filter((e) => e.do === 'murat');
const scene = (persona: string, seed = 7, mod: string | null = null) =>
  ({
    persona,
    rng: new Rng(seed),
    lineRng: new Rng(seed),
    rt: 0,
    rule: 'sal',
    t: 150,
    killer: 'zombie',
    bosses: [],
    p: { hp: 100, maxHp: 100, x: 0, y: 0, moving: true },
    mood: null,
    mod,
    tutorial: true, // hafta etiketi yok: kayıttan bağımsız
    en: [],
    bubbles: [],
    onScreen: () => true,
    say: () => {},
  }) as unknown as GameScene;
/** Olayı sahnenin yaptığı gibi oynat (GameScene.doEvent kuyruğu): banner + kahraman lafı. */
function play(
  ev: DayEvent,
  persona: string,
  came?: { dry?: boolean } | null,
  seed = 7,
  mod: string | null = null,
) {
  const beat = eventBeat(ev, persona, came);
  const sp = new Speech(scene(persona, seed, mod), new LineMemory());
  const said = beat.q ? sp.quip(beat.q, 1.6, 1) : null;
  return { banner: beat.banner, said, last: sp.lastEvent };
}

describe('F6U Murat Bey çay olayı: banner ve kahraman lafı', () => {
  it('takvimde iki ziyaret, ikisi de ev_murat; çay gelince banner + persona havuzundan laf', () => {
    expect(MURAT_EVS.length).toBe(2);
    for (const ev of MURAT_EVS) {
      expect(ev.q).toBe('ev_murat');
      for (const p of ['pinar', 'mahmut', 'ibo', 'serkan'] as const) {
        const r = play(ev, p, { dry: false });
        expect(r.banner).toEqual({ title: 'MURAT BEY ÇAY GETİRDİ', sub: ev.sub });
        expect(QUIP[p].ev_murat).toContain(r.said);
        expect(r.last).toBeNull(); // Murat'ın kendi olayı `last:` bağlamı olmaz (speech.ts)
      }
    }
  });
  it('Lafı kes: çaysız uğrayan ya da hiç gelmeyen ziyaret "ÇAY GETİRDİ" bannerı ve "Çay mı?" lafı göstermez', () => {
    for (const ev of MURAT_EVS) {
      expect(play(ev, 'pinar', { dry: true })).toMatchObject({ banner: null, said: null });
      expect(play(ev, 'pinar', null)).toMatchObject({ banner: null, said: null });
    }
    // diğer olaylar Murat'tan bağımsız
    const mail = EVENTS.find((e) => e.q === 'ev_mail')!;
    expect(eventBeat(mail, 'pinar').banner?.title).toBe(mail.title);
    expect(eventBeat(mail, 'pinar').q).toBe('ev_mail');
  });
  it('Lafı kes sayacı: o anki ziyaret çaysız, sonrakiler gelmez (muratTea)', () => {
    const s0 = Save.data.secim;
    Save.data.secim = { murat: 'cut', muratAt: 0 };
    expect(muratTea(0)).toBe('dry');
    expect(muratTea(1)).toBe('skip');
    Save.data.secim = { murat: 'listen' };
    expect(muratTea(0)).toBe('tea');
    Save.data.secim = s0;
  });
  it("Murat oynanırken: ÇAY OCAĞI bannerı Murat'ın kendi onaylı ev_murat satırını söyletir (F6D satırları)", () => {
    const evs = selfMuratEvents(EVENTS, 'murat', CHOICES.v2?.selfTea);
    const b = evs.find((e) => e.title === 'ÇAY OCAĞI')!;
    expect(b).toMatchObject({ do: 'banner', q: 'ev_murat', t: MURAT_EVS[0].t });
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const r = play(b, 'murat', undefined, seed);
      expect(r.banner).toEqual({ title: 'ÇAY OCAĞI', sub: CHOICES.v2?.selfTea });
      expect(QUIP.murat.ev_murat).toContain(r.said);
      seen.add(r.said!);
    }
    expect(seen.size).toBe(QUIP.murat.ev_murat.length);
    // q'su olmayan banner olayına q eklenmez
    expect(selfMuratEvents([{ t: 1, do: 'murat' } as DayEvent], 'murat', 'x')[0].q).toBeUndefined();
  });
  it('mod:muratkus bağlamında da laf gelir (etiketli havuz yoksa genel havuz)', () => {
    const r = play(MURAT_EVS[0], 'pinar', { dry: false }, 3, 'muratkus');
    expect(QUIP.pinar.ev_murat).toContain(r.said);
  });
});

describe('F6U Murat Bey çay olayı: ilişki sayacı', () => {
  const s0 = { secim: Save.data.secim, rel: Save.data.rel, gifts: Save.data.gifts };
  afterEach(() => Object.assign(Save.data, s0));
  /** applyChoice'un dokunduğu kadar sahne; Murat bu ziyarette yolda (ara sahne onu görünce açıldı). */
  const game = () => {
    const added: DayEvent[] = [];
    const here = { cue: true, gone: false, dry: false };
    const g = {
      persona: 'pinar',
      t: 150,
      scale_: 1,
      muratVisits: 1,
      npcs: [here],
      dfx: NO_FX,
      chx: { on: true, gift: giftFx([]) },
      cfg: { mode: 'short' },
      timeline: { add: (e: DayEvent) => added.push(e), peek: () => [] },
      recompute: () => {},
      ultiBar: { add: () => {} },
      events: { emit: () => {} },
    } as unknown as GameScene;
    return { g, here, added };
  };
  const run: RunResult = { win: true, kills: 0, level: 1, t: 900, rule: 'sal' };
  const pay = (): Pay => ({ base: 100, mult: 1, total: 100, why: [] });

  /** applyChoice'tan sonra bugünkü ilişki değişikliği (TS akış daraltmasını kırmak için çağrı). */
  const todayRel = () => Save.data.secim?.rel;

  it.runIf(v2On())('Dinle → Murat +1 gün sonunda kayda işlenir; ikinci seçim sayılmaz', () => {
    Save.data.secim = null;
    Save.data.rel = { murat: 2, mudur: 0, bedo: 0 };
    Save.data.gifts = [];
    const { g } = game();
    expect(applyChoice(g, 'murat', 'listen', 'murat')).toBe(true);
    expect(todayRel()).toEqual({ murat: 1 });
    expect(applyChoice(g, 'murat', 'a', 'murat')).toBe(false); // günde bir
    applyDayEnd(Save.data, run, pay(), null);
    expect(Save.data.rel).toMatchObject({ murat: 3 });
  });
  it.runIf(v2On())('Teşekkür → +1 ve bir ziyaret fazla; Lafı kes → −1 ve bu ziyaret çaysız', () => {
    Save.data.secim = null;
    const a = game();
    applyChoice(a.g, 'murat', 'a', 'murat');
    expect(todayRel()).toEqual({ murat: 1 });
    expect(a.added.some((e) => e.do === 'murat')).toBe(true);
    Save.data.secim = null;
    const c = game();
    applyChoice(c.g, 'murat', 'cut', 'murat');
    expect(todayRel()).toEqual({ murat: -1 });
    expect(c.here.dry).toBe(true);
    expect(eventBeat(MURAT_EVS[0], 'pinar', c.here).banner).toBeNull();
  });
});
