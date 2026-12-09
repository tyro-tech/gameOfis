// Hikâye 1. hafta dikey dilimi (F4B; plan docs/narrative/2026-12-09-story-week1.md). Saf: seçici, ipucu, ziyaretçi
// takvimi, sabit twist koşulu, bayrak kapalı eşitliği. Sahne yok.
import { describe, expect, it } from 'vitest';
import CHOICES_JSON from '../data/choices.json';
import TWISTS_JSON from '../data/twists.json';
import type { Twist } from '../data';
import { choiceClue } from './choices-fx';
import { layerRng } from './gen';
import { HUB, addClue, applyLineFx, clueOfWeek, hubLastDay, readClue, visitorOf, weekClues } from './hub';
import { ROOM, sliceOn } from './hub-room';
import { HUB_AUTO_PRI, clueText, hubCtx, hubHas, hubSay, speakerName, type HubBase } from './hub-story';
import { LineMemory } from './lines/memory';
import { fixedTwist, pickTwist, type RunResult } from './meta';
import { applyResult } from './run-result';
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
  kills: 240,
  level: 20,
  t: 900,
  rule: 'pzt',
  quick: true,
  week: 1,
  persona: 'pinar',
  ...o,
});
const base = (o: Partial<HubBase> = {}): HubBase => ({
  mode: 'survivor',
  persona: 'pinar',
  lastDay: 0,
  fesih: 0,
  now: 1,
  ...o,
});
/** temiz hafıza + temiz `cd` anları (gerçek `LINES` kayda bağlı; testte kendi belleği) */
const fresh = () => ({ mem: new LineMemory(), at: {} as Record<string, number> });

describe('E1 ocak seçicisi: gün = son oynanan gün', () => {
  it('kazanınca son gün bir geri, Fesih aynı gün; negatif yok', () => {
    expect(hubLastDay(1, true)).toBe(0);
    expect(hubLastDay(3, false)).toBe(3);
    expect(hubLastDay(0, true)).toBe(0);
  });
  it('Murat’a dokununca o günün satırı; cevap (`then`, Pınar) aynı dokunuşta; `once` ikinci kez gelmez', () => {
    const { mem, at } = fresh(),
      x = hubCtx(base({ lastDay: 0 }), 'murat', 'talk'),
      a = hubSay(x, 0, -Infinity, mem, at);
    expect(a?.line.id).toBe('hub.murat.talk.day.1');
    expect(a?.reply?.id).toBe('hub.pinar.then.1');
    expect(a?.reply?.who).toBe('pinar');
    const b = hubSay(x, 0, -Infinity, mem, at);
    expect(b?.line.id).toMatch(/^hub\.murat\.talk\.fill\./); // gün satırı bir kez; sonra dolgu
    expect(b?.reply).toBeNull();
  });
  it('her gün kendi satırı (Çar: Fesih varsa/yoksa ayrı; Cuma: twist görülmeden yok)', () => {
    const day = (lastDay: number, fesih = 0) =>
      hubSay(hubCtx(base({ lastDay, fesih }), 'murat', 'talk'), 0, -Infinity, fresh().mem, {})?.line.id;
    expect(day(1)).toBe('hub.murat.talk.day.2');
    expect(day(2, 0)).toBe('hub.murat.talk.day.4');
    expect(day(2, 1)).toBe('hub.murat.talk.day.3');
    expect(day(3)).toBe('hub.murat.talk.day.5');
    expect(day(4)).toMatch(/^hub\.murat\.talk\.fill\./); // patron twist'i görülmedi
  });
  it('girişte yalnız pri ≥ 5 kendiliğinden; gün satırı (pri 1) beklemede kalır', () => {
    const { mem, at } = fresh(),
      x = hubCtx(base({ lastDay: 0 }), 'murat', 'talk');
    expect(hubSay(x, 0, HUB_AUTO_PRI, mem, at)).toBeNull();
    expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe('hub.murat.talk.day.1'); // hafızaya yazılmamıştı
  });
  it('dilim yalnız Pınar ve 1–2. hafta (F4E); başka persona/hafta susar', () => {
    expect(hubHas(hubCtx(base({ persona: 'mahmut' }), 'murat', 'talk'))).toBe(false);
    expect(hubHas(hubCtx(base({ lastDay: 5 }), 'murat', 'talk'))).toBe(true); // H2 Pzt
    expect(hubHas(hubCtx(base({ lastDay: 10 }), 'murat', 'talk'))).toBe(false); // 3. hafta dilimde yok
    expect(hubHas(hubCtx(base({ mode: 'daily' }), 'murat', 'talk'))).toBe(false);
  });
  it('`cd` sabah birimiyle: dolgu satırı 3 sabah içinde tekrar etmez', () => {
    const { mem, at } = fresh(),
      ids: string[] = [];
    for (let now = 1; now <= 3; now++)
      for (let i = 0; i < 2; i++) {
        const g = hubSay(
          hubCtx(base({ lastDay: 4, now }), 'murat', 'talk'),
          (now * 7 + i) / 20,
          -Infinity,
          mem,
          at,
        );
        if (g && g.line.id.includes('.fill.')) ids.push(g.line.id);
      }
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < Math.min(ids.length, i + 4); j++) expect(ids[j], ids.join()).not.toBe(ids[i]);
  });
});

describe('E2 ipucu: satır etkisi `fx: hint` → pano', () => {
  it('ipucu bir kez eklenir, okunmamış listesine girer; bilinmeyen id reddedilir', () => {
    const sv = save();
    expect(applyLineFx(sv, [{ hint: 'h1-car' }])).toEqual(['h1-car']);
    expect(applyLineFx(sv, [{ hint: 'h1-car' }])).toEqual([]);
    expect(addClue(sv, 'yok-boyle')).toBe(false);
    expect([sv.clues, sv.cluesNew]).toEqual([['h1-car'], ['h1-car']]);
    readClue(sv, 'h1-car');
    expect(sv.cluesNew).toEqual([]);
    expect(weekClues(sv, 1).map((c) => [c.id, c.have])).toEqual([
      ['h1-pzt', false],
      ['h1-sal', false],
      ['h1-car', true],
      ['h1-per', false],
      ['h1-cum', false],
    ]);
  });
  it('her 1. hafta ipucunun onaylı pano metni ve kazanılma yolu var (satır, seçim ya da twist)', () => {
    for (const c of weekClues(save(), 1)) expect(clueText(c.id), c.id).toBeTruthy();
    expect(clueOfWeek('h1-pzt', 1)).toBe(true);
    expect(clueOfWeek('h1-pzt', 2)).toBe(false);
    expect(clueOfWeek('h2-pzt', 1)).toBe(false);
  });
  it('Çar gün satırı h1-car, Sal ziyaretçisi h1-sal verir (seçici + etki)', () => {
    const sv = save(),
      { mem, at } = fresh();
    const car = hubSay(hubCtx(base({ lastDay: 2 }), 'murat', 'talk'), 0, -Infinity, mem, at)!;
    applyLineFx(sv, car.line.fx);
    const sal = hubSay(hubCtx(base({ lastDay: 1 }), 'timur', 'visit'), 0, -Infinity, mem, at)!;
    applyLineFx(sv, sal.line.fx);
    expect(sv.clues).toEqual(['h1-car', 'h1-sal']);
  });
});

describe('E3 gelen geçen: son oynanan günün takvimi', () => {
  it('Pzt Mahmut, Sal Timur, Çar Hale, Per Erhan, Cuma Serkan (gerçek veri)', () => {
    const who = [0, 1, 2, 3, 4].map((d) => visitorOf(save({ day: d + 1 }), HUB));
    expect(who).toEqual(['mahmut', 'timur', 'hale', 'erhan', 'serkan']);
    expect(visitorOf(save({ day: 2 }), HUB, 2)).toBe('hale'); // Fesih: gün aynı kalır
    expect(visitorOf(save({ day: 10 }), HUB)).toBeNull(); // H2 Cuma kimse yok (F4E)
    expect(visitorOf(save({ day: 11 }), HUB)).toBeNull(); // 3. hafta takvimde yok
  });
  it('ilk sahne bir kez + cevap; ikinci dokunuşta kısa satır', () => {
    const { mem, at } = fresh(),
      x = hubCtx(base({ lastDay: 0 }), 'mahmut', 'visit');
    const a = hubSay(x, 0, -Infinity, mem, at)!;
    expect([a.line.id, a.reply?.id]).toEqual(['hub.mahmut.visit.1', 'hub.pinar.visit.1']);
    expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe('hub.mahmut.visit.again.1');
    expect(speakerName('mahmut')).not.toContain('·');
    expect(speakerName('bedo')).toBe('Bedo');
  });
  it('Bedo köşesi: ilk satır bir kez, sonra dolgu', () => {
    const { mem, at } = fresh(),
      x = hubCtx(base(), 'bedo', 'idle');
    expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe('hub.bedo.idle.1');
    expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe('hub.bedo.idle.2');
  });
});

describe('E4 sabit twist: patron (1. hafta Cuma kazancı, dilim açıkken)', () => {
  const T = TWISTS_JSON as unknown as Twist[];
  it('yalnız dilim + Pınar + H1 Cuma', () => {
    expect(fixedTwist('survivor', 'pinar', 4, T)?.id).toBe('patron');
    expect(fixedTwist('story', 'pinar', 4, T)?.id).toBe('patron');
    expect(fixedTwist(null, 'pinar', 4, T)).toBeNull();
    expect(fixedTwist('survivor', 'mahmut', 4, T)).toBeNull();
    expect(fixedTwist('survivor', 'pinar', 3, T)).toBeNull();
    expect(fixedTwist('survivor', 'pinar', 9, T)).toBeNull(); // H2 Cuma
    expect(fixedTwist('daily', 'pinar', 4, T)).toBeNull();
  });
  it('kazanınca twist patron, `twists.patron` görülür, h1-cum panoya; etkisiz (eff yok)', () => {
    const sv = save({ day: 4, runs: 4 });
    const fx = applyResult(
      sv,
      { mode: 'survivor' },
      { rule: 'day', run: run(), friday: true, goals: null, slice: 'survivor' },
    );
    expect(fx.rule === 'day' && fx.twist?.id).toBe('patron');
    expect(T.find((t) => t.id === 'patron')?.eff).toBeUndefined();
    expect(sv.lines.seen).toContain('twists.patron');
    expect(sv.clues).toContain('h1-cum');
    expect(sv.lastTwist).toBe('patron');
    // Cuma gün satırı artık açılır
    const got = hubSay(
      hubCtx(base({ lastDay: 4 }), 'murat', 'talk', {}),
      0,
      -Infinity,
      new LineMemory(() => sv.lines),
      {},
    );
    expect([got?.line.id, got?.reply?.id]).toEqual(['hub.murat.talk.day.6', 'hub.pinar.then.3']);
  });
  it('kayıpta sabit twist yok', () => {
    const sv = save({ day: 4, runs: 4 });
    applyResult(
      sv,
      { mode: 'survivor' },
      { rule: 'day', run: run({ win: false }), friday: true, goals: null, slice: 'survivor' },
    );
    expect(sv.lines.seen).not.toContain('twists.patron');
    expect(sv.clues).toEqual([]);
  });
});

describe('bayrak kapalı: oyun aynen', () => {
  it('gerçek veri: ocak kapalı, dilim yalnız Hikâye modunda (F4I)', () => {
    expect(ROOM.on).toBe(true); // F5F: ocak varsayılan açık; dilim yine yalnız Hikâye modunda
    expect(ROOM.slice?.mode).toEqual(['story']);
    expect(sliceOn('survivor', 'pinar', '?ocak=0')).toBe(false);
    expect(sliceOn('survivor', 'pinar', '')).toBe(false);
    expect(sliceOn('survivor', 'pinar', '?ocak')).toBe(false); // ocak odası açık, dilim yok
    expect(sliceOn('story', 'pinar', '?ocak&modes')).toBe(true);
    expect(sliceOn('story', 'pinar', '')).toBe(true);
    expect(sliceOn('story', 'mahmut', '?ocak')).toBe(false);
    expect(sliceOn('survivor', 'mahmut', '?ocak')).toBe(false);
    expect(sliceOn('daily', 'pinar', '?ocak')).toBe(false);
    expect(sliceOn(undefined, 'pinar', '?ocak')).toBe(false);
  });
  it('rastgele twist havuzu patron’u hiç vermez', () => {
    for (let i = 0; i < 400; i++)
      expect(pickTwist('pinar', null, layerRng('twist', 'pinar', i, i)).id).not.toBe('patron');
  });
  it('dilim yokken (slice null/verilmedi) Cuma kazancı eski yolla birebir', () => {
    const a = save({ day: 4, runs: 4 }),
      b = structuredClone(a);
    const fa = applyResult(a, { mode: 'survivor' }, { rule: 'day', run: run(), friday: true, goals: null });
    const fb = applyResult(
      b,
      { mode: 'survivor' },
      { rule: 'day', run: run(), friday: true, goals: null, slice: null },
    );
    expect(fa).toEqual(fb);
    expect(a).toEqual(b);
    expect(a.lines.seen).not.toContain('twists.patron');
    expect(a.clues).toEqual([]);
  });
  it('ziyaretçi takvimi ilişki eksenlerini (Murat, müdür, Bedo) içermez', () => {
    for (const v of HUB.visitors) expect(['murat', 'mudur', 'bedo']).not.toContain(v.who);
  });
});

describe('E5 10:30 "Dinle": pano ipucu h1-pzt', () => {
  it('veri: Murat sahnesinin Dinle etkisi h1-pzt', () => {
    expect(CHOICES_JSON.v2.scenes.murat.fx.listen.clue).toBe('h1-pzt');
  });
  it('yalnız dilim açıkken ve ipucunun haftasında', () => {
    expect(choiceClue('h1-pzt', 'story', 'pinar', '?test&ocak&modes', 1)).toBe(true);
    expect(choiceClue('h1-pzt', 'survivor', 'pinar', '?test&ocak', 1)).toBe(false); // F4I: Survivor'da dilim yok
    expect(choiceClue('h1-pzt', 'survivor', 'pinar', '?test', 1)).toBe(false); // bayrak kapalı
    expect(choiceClue('h1-pzt', 'story', 'pinar', '?ocak', 2)).toBe(false); // 2. hafta
    expect(choiceClue('h1-pzt', 'story', 'ibrahim', '?ocak', 1)).toBe(false);
    expect(choiceClue(undefined, 'story', 'pinar', '?ocak', 1)).toBe(false);
  });
});
