// Hikâye 2. hafta + iki son (F4E; plan docs/narrative/2026-12-09-story-week2.md "Kod devri" E1–E6). Saf: takvim,
// gün içi sahne seçimi, sabit twist `murat`, Murat yok, gerçek son şartları, kilit, h2-sal tekil, bayrak kapalı eşitliği.
import { describe, expect, it } from 'vitest';
import { FINAL, MID, TWISTS } from '../data';
import { layerRng } from './gen';
import { HUB, addClue, applyHub, applyLineFx, storyAt, visitorOf } from './hub';
import { hubCtx, hubSay, speakerName, DEFTER, type HubBase } from './hub-story';
import { LineMemory } from './lines/memory';
import { fixedTwist, pickTwist, type RunResult } from './meta';
import { applyResult, dayText, isFinale } from './run-result';
import { gradeOpen } from './faz3';
import type { SaveData } from './save';
import { SLICES, defaults } from './save-migrate';
import { calOf, useScope } from './calendar';
import {
  END_LABEL,
  chooseEnd,
  endingList,
  finalClues,
  isStoryFinale,
  muratAway,
  storyEvents,
  storyMidKey,
  storyWeeks,
  tourOf,
  trueEndOf,
  withStoryEvents,
} from './story-arc';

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
  week: 2,
  persona: 'pinar',
  ...o,
});
const base = (o: Partial<HubBase> = {}): HubBase => ({
  mode: 'survivor',
  persona: 'pinar',
  lastDay: 5,
  fesih: 0,
  now: 1,
  ...o,
});
const H1 = ['h1-pzt', 'h1-sal', 'h1-car', 'h1-per', 'h1-cum'];
const H2 = ['h2-pzt', 'h2-sal', 'h2-car', 'h2-per', 'h2-cum'];

describe('E1 2. hafta ziyaretçi takvimi', () => {
  it('Pzt Hüseyin, Sal İbo, Çar Mehmet, Per Nuri, Cuma kimse (gerçek veri)', () => {
    const who = [5, 6, 7, 8, 9].map((d) => visitorOf(save({ day: d + 1 }), HUB));
    expect(who).toEqual(['huseyin', 'ibo', 'mehmet', 'nuri', null]);
  });
  it('her ziyaretçinin ilk sahnesi ve tekrar satırı o gün var', () => {
    for (const [d, v] of [
      [5, 'huseyin'],
      [6, 'ibo'],
      [7, 'mehmet'],
      [8, 'nuri'],
    ] as const) {
      const mem = new LineMemory(),
        at = {},
        x = hubCtx(base({ lastDay: d }), v, 'visit');
      expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe(`hub.${v}.visit.1`);
      expect(hubSay(x, 0, -Infinity, mem, at)?.line.id).toBe(`hub.${v}.visit.again.1`);
    }
  });
});

describe('E2 gün içi sahne 2. haftada güne göre', () => {
  it('tablo: Pzt bedo_w2, Çar murat_w2, Per bedo_w3, Cuma murat_w3; Sal Murat normal', () => {
    expect(storyMidKey('bedo', 2, 0)).toBe('bedo_w2');
    expect(storyMidKey('murat', 2, 2)).toBe('murat_w2');
    expect(storyMidKey('bedo', 2, 3)).toBe('bedo_w3');
    expect(storyMidKey('murat', 2, 4)).toBe('murat_w3');
    expect(storyMidKey('murat', 2, 1)).toBeNull(); // Sal 10:30 normal (temel / _again)
    expect(storyMidKey('bedo', 2, 1)).toBeNull(); // diğer günler hafta sürümü yok
    expect(storyMidKey('murat', 1, 2)).toBeUndefined(); // tablosuz hafta: eski kural
    expect(storyMidKey('murat', 3, 2)).toBeUndefined();
  });
  it('kullanılan sahneler veride var', () => {
    for (const r of HUB.story!.mid) expect(MID[r.use], r.use).toBeTruthy();
  });
  it('Per sabah duyurusu (yalnız ara sahne olayı); başka gün yok; çizelgeye sıralı girer', () => {
    expect(storyEvents(2, 3)).toEqual([{ t: 2, do: 'cut', mid: 'duyuru_h2' }]);
    expect(storyEvents(2, 2)).toEqual([]);
    expect(storyEvents(1, 3)).toEqual([]);
    const evs = [
      { t: 1, do: 'banner' as const },
      { t: 150, do: 'murat' as const, mid: 'murat' },
    ];
    expect(withStoryEvents(evs, storyEvents(2, 3)).map((e) => e.t)).toEqual([1, 2, 150]);
    expect(withStoryEvents(evs, [])).toEqual(evs); // kapalıyken aynı
  });
});

describe('E3 sabit twist murat (H2 Sal)', () => {
  it('yalnız dilim + Pınar + H2 Sal; bilgi twist’i görülür', () => {
    expect(fixedTwist('survivor', 'pinar', 6)?.id).toBe('murat');
    expect(fixedTwist('story', 'pinar', 6)?.id).toBe('murat');
    expect(fixedTwist(null, 'pinar', 6)).toBeNull();
    expect(fixedTwist('survivor', 'mahmut', 6)).toBeNull();
    expect(fixedTwist('survivor', 'pinar', 1)).toBeNull();
    const sv = save({ day: 6, runs: 6 });
    const fx = applyResult(
      sv,
      { mode: 'survivor' },
      { rule: 'day', run: run(), friday: false, goals: null, slice: 'survivor' },
    );
    expect(fx.rule === 'day' && fx.twist?.id).toBe('murat');
    expect(sv.lines.seen).toContain('twists.murat');
  });
  it('dilim açıkken rastgele havuz murat’ı vermez; kapalıyken havuz birebir eski (pool)', () => {
    const tw = TWISTS.find((t) => t.id === 'murat')!,
      seq = () =>
        Array.from({ length: 300 }, (_, i) => pickTwist('pinar', null, layerRng('twist', 'pinar', i, i)).id);
    const now = seq(),
      fixed = tw.fixed;
    delete tw.fixed; // F4E öncesi veri
    const before = seq();
    tw.fixed = fixed;
    expect(now).toEqual(before);
    expect(now).toContain('murat');
    for (let i = 0; i < 300; i++)
      expect(pickTwist('pinar', null, layerRng('twist', 'pinar', i, i), 'survivor').id).not.toBe('murat');
  });
});

describe('E4 Salı "Murat yok": otomat + defter', () => {
  it('yalnız dilim + kazanç + H2 Sal', () => {
    const o = { slice: true, win: true, mode: 'survivor', persona: 'pinar', lastDay: 6 };
    expect(muratAway(o)).toBe(true);
    expect(muratAway({ ...o, win: false })).toBe(false); // Fesih: Murat yerinde
    expect(muratAway({ ...o, slice: false })).toBe(false);
    expect(muratAway({ ...o, lastDay: 7 })).toBe(false);
    expect(muratAway({ ...o, lastDay: 4 })).toBe(false); // patron: away değil
    expect(muratAway({ ...o, persona: 'mahmut' })).toBe(false);
  });
  it('deftere dokununca `who: defter` satırı (twist görüldüyse), ipucu h2-sal; Murat’ın Salı satırı susar', () => {
    const sv = save({ day: 7 });
    sv.lines.seen.push('twists.murat');
    const mem = new LineMemory(() => sv.lines);
    const got = hubSay(hubCtx(base({ lastDay: 6 }), DEFTER, 'talk'), 0, -Infinity, mem, {});
    expect(got?.line.id).toBe('hub.defter.talk.1');
    expect(speakerName(DEFTER)).toBe('Defter');
    expect(applyLineFx(sv, got!.line.fx)).toEqual(['h2-sal']);
    const m = hubSay(hubCtx(base({ lastDay: 6 }), 'murat', 'talk'), 0, -Infinity, mem, {});
    expect(m?.line.id).not.toBe('hub.murat.talk.day.8'); // "Murat yerinde" satırı yalnız twist görülmediyse
  });
});

describe('E6 h2-sal iki kaynaktan tekil', () => {
  it('İbo ilk sahnesi + defter: pano bir kez, okunmamış bir kez', () => {
    const sv = save({ day: 7 }),
      ibo = hubSay(hubCtx(base({ lastDay: 6 }), 'ibo', 'visit'), 0, -Infinity, new LineMemory(), {})!,
      sv2 = save({ day: 7, lines: { ...defaults().lines, seen: ['twists.murat'] } }),
      def = hubSay(
        hubCtx(base({ lastDay: 6 }), DEFTER, 'talk'),
        0,
        -Infinity,
        new LineMemory(() => sv2.lines),
        {},
      )!;
    expect(applyLineFx(sv, ibo.line.fx)).toEqual(['h2-sal']);
    expect(applyLineFx(sv, def.line.fx)).toEqual([]);
    expect(addClue(sv, 'h2-sal')).toBe(false);
    expect(sv.clues.filter((c) => c === 'h2-sal')).toHaveLength(1);
    expect(sv.cluesNew.filter((c) => c === 'h2-sal')).toHaveLength(1);
  });
});

describe('E5 final: Defter + kilitli kapı', () => {
  it('Hikâye 2 hafta; final H2 Cuma kazancı (her turda), H1 Cuma ya da kayıp değil', () => {
    expect(storyWeeks()).toBe(2);
    expect(isStoryFinale(run({ week: 2 }), true)).toBe(true);
    expect(isStoryFinale(run({ week: 1 }), true)).toBe(false);
    expect(isStoryFinale(run({ week: 2, win: false }), true)).toBe(false);
    expect(isStoryFinale(run({ week: 2 }), false)).toBe(false);
    expect(finalClues()).toEqual(['h2-cum']);
  });
  it('applyResult: dilimde H2 Cuma → finale + storyEnd, h2-cum panoya; `finale` önceden set olsa da', () => {
    const sv = save({ day: 9, runs: 9, finale: 'kal', tour: 2 });
    const fx = applyResult(
      sv,
      { mode: 'survivor' },
      { rule: 'day', run: run(), friday: true, goals: null, slice: 'survivor' },
    );
    expect(fx.rule === 'day' && [fx.finale, fx.storyEnd]).toEqual([true, true]);
    expect(sv.clues).toContain('h2-cum');
  });
  it('şartlar: tur, pano (haftada ≥3), ilişki ≥ +3 üç iş arkadaşı (Murat, eksen ve kendisi sayılmaz)', () => {
    const t0 = trueEndOf(save());
    expect(t0.ok).toBe(false);
    expect(t0.rows.map((r) => [r.id, r.have, r.need, r.ok])).toEqual([
      ['tour', 1, 2, false],
      ['clues', 0, 8, false],
      ['rel', 0, 3, false],
    ]);
    // 10 ipucu ama haftada 3 şartı: H1 5 + H2 2 = 7 → değil
    expect(trueEndOf(save({ clues: [...H1, 'h2-pzt', 'h2-sal'] })).rows[1].ok).toBe(false);
    const rel: Record<string, number> = {
      murat: 9,
      mudur: 9,
      bedo: 9,
      pinar: 9,
      mahmut: 3,
      timur: 4,
      hale: 2,
    };
    expect(trueEndOf(save({ rel: rel as SaveData['rel'] })).rows[2].have).toBe(2);
    const ok = trueEndOf(
      save({ tour: 2, clues: [...H1, ...H2.slice(0, 3)], rel: { ...rel, hale: 3 } as SaveData['rel'] }),
    );
    expect(ok.ok).toBe(true);
    expect(ok.rows[1].label).toBe(`${END_LABEL.clues} · H1 3/3 · H2 3/3`);
  });
  it('bozuk kayıt (NaN tur, sayı olmayan ilişki/ipucu) çökertmez', () => {
    const sv = save({ tour: NaN, rel: { mahmut: 'x' } as never, clues: [1, null] as never });
    expect(tourOf(sv)).toBe(1);
    expect(trueEndOf(sv).ok).toBe(false);
  });
  it('kilitli İstifa: kayıt değişmez; Kal: tur +1, yeni tur H1 Pzt (Hikâye takvimi); normal son listesi', () => {
    const sv = save({ day: 3, clues: [...H1], runs: 10 });
    useScope(sv, 'story'); // Hikâye oturumu: Hikâye takvimi üstte, Survivor'unki (gün 3) park
    Object.assign(sv, { day: 10, tries: 2 });
    const snap = structuredClone(sv);
    expect(chooseEnd(sv, 'istifa', 'pinar')).toBeNull();
    expect(sv).toEqual(snap);
    const list = chooseEnd(sv, 'kal', 'pinar')!;
    expect([sv.story.done, sv.tour, sv.day, sv.tries, sv.finale]).toEqual(['kal', 2, 0, 0, undefined]);
    expect(calOf(sv, 'survivor').day).toBe(3); // Survivor takvimi yerinde
    expect(sv.clues).toEqual(H1); // pano tur boyunca kalır
    expect(list[0]).toEqual({ ...FINAL.normal[0], btn: END_LABEL.pen }); // kalem dokunuşu
    expect(list.slice(1, 4)).toEqual(FINAL.normal.slice(1));
    expect(list[4]).toEqual({ sc: 'gmElev', meta: '', t: '' }); // asansör yer tutucu
    expect(list[5].meta).toBe(END_LABEL.open(2));
    expect(list[5].t).toContain('✓ Hikâye turu: 2/2');
    expect(list[list.length - 1].btn).toBe(END_LABEL.next);
  });
  it('şartlar tamsa İstifa → gerçek son: defter, pano maili, herkese yanıtla, Timur, kapanış, jenerik, ertesi sabah', () => {
    const sv = save({
      day: 10,
      tour: 2,
      clues: [...H1, ...H2],
      rel: { mahmut: 3, timur: 3, hale: 3 } as SaveData['rel'],
    });
    const list = chooseEnd(sv, 'istifa', 'pinar')!;
    expect([sv.story.done, sv.finale]).toEqual(['istifa', undefined]);
    expect(sv.tour).toBe(2); // tur değişmez
    const G = FINAL.gercek;
    expect(list).toEqual([
      FINAL.normal[0],
      ...G.slice(0, 3),
      FINAL.istifa.pinar,
      FINAL.credits,
      { ...G[3], btn: END_LABEL.menu },
    ]);
  });
  it('F4I: İstifa sonrası Hikâye takvimi H1 Pazartesi; story.done, tur, pano, ilişkiler ve Survivor yerinde', () => {
    const rel = { mahmut: 3, timur: 3, hale: 3 } as SaveData['rel'];
    const sv = save({ day: 6, tour: 2, clues: [...H1, ...H2], rel });
    useScope(sv, 'story'); // Survivor (gün 6) park
    Object.assign(sv, { day: 9, tries: 1 }); // Hikâye H2 Cuma
    expect(chooseEnd(sv, 'istifa', 'pinar')).not.toBeNull();
    expect([sv.story.done, sv.tour, sv.day, sv.tries]).toEqual(['istifa', 2, 0, 0]);
    expect([sv.clues, sv.rel]).toEqual([[...H1, ...H2], rel]);
    expect(calOf(sv, 'survivor').day).toBe(6);
    // Hikâye takvimi park ederken de (kayıt Survivor kapsamında) aynı
    const t = save({ day: 6, tour: 2, clues: [...H1, ...H2], rel });
    useScope(t, 'story');
    t.day = 9;
    useScope(t, 'survivor');
    chooseEnd(t, 'istifa', 'pinar');
    expect([t.day, calOf(t, 'story').day, calOf(t, 'story').tries, t.tour]).toEqual([6, 0, 0, 2]);
  });
  it('normal ve gerçek son panelleri onaylı veriden (4 + 4) ve sahneleri var', () => {
    expect(FINAL.normal).toHaveLength(4);
    expect(FINAL.gercek).toHaveLength(4);
    expect(endingList('kal', 'pinar', trueEndOf(save()), 2)).toHaveLength(6);
  });
  it('tur profilde (yeni tur sıfırlamaz)', () => {
    expect(SLICES.profile).toContain('tour');
  });
});

describe('bayrak kapalı: eski final birebir', () => {
  it('dilim yokken H2 Cuma final değil; H3 Cuma eski final (isFinale) aynen', () => {
    const a = save({ day: 9, runs: 9 });
    const fx = applyResult(a, { mode: 'survivor' }, { rule: 'day', run: run(), friday: true, goals: null });
    expect(fx.rule === 'day' && [fx.finale, fx.storyEnd]).toEqual([false, false]);
    expect(a.clues).toEqual([]);
    expect(isFinale({}, run({ week: 3 }), true)).toBe(true);
    const b = save({ day: 14, runs: 14 });
    const fb = applyResult(
      b,
      { mode: 'survivor' },
      { rule: 'day', run: run({ week: 3 }), friday: true, goals: null },
    );
    expect(fb.rule === 'day' && [fb.finale, fb.storyEnd]).toEqual([true, false]);
  });
});

describe('F4F: Hikâye finali tutanağı ve R20', () => {
  const over = () => 'SURVIVOR';
  it('gövde: Hikâye finalinde boş; Survivor finali memo; değilse overText (bayrak kapalı birebir)', () => {
    expect(dayText({ finale: true, storyEnd: true }, over)).toBe('');
    expect(dayText({ finale: true, storyEnd: false }, over)).toBe(FINAL.memo);
    expect(dayText({ finale: false, storyEnd: false }, over)).toBe('SURVIVOR');
  });
  it('Hikâye sonu R20 açmaz (Kal da, İstifa da): `finale` değil `story.done`; kilitli İstifa kaydı değiştirmez', () => {
    const sv = save({ day: 10, clues: [...H1] });
    expect(chooseEnd(sv, 'istifa', 'pinar')).toBeNull();
    expect(sv.story.done).toBeNull();
    chooseEnd(sv, 'kal', 'pinar');
    expect([sv.finale, sv.story.done, gradeOpen(sv)]).toEqual([undefined, 'kal', 0]);
    const t = save({
      day: 10,
      tour: 2,
      clues: [...H1, ...H2],
      rel: { mahmut: 3, timur: 3, hale: 3 } as never,
    });
    chooseEnd(t, 'istifa', 'pinar');
    expect([t.finale, t.story.done, gradeOpen(t)]).toEqual([undefined, 'istifa', 0]);
  });
  it('Survivor finali R20 açık kalır; sonra Hikâye sonu onu kapatmaz', () => {
    const sv = save({ finale: 'kal' });
    expect(gradeOpen(sv)).toBe(1);
    chooseEnd(sv, 'kal', 'pinar');
    expect([sv.finale, sv.story.done, gradeOpen(sv)]).toEqual(['kal', 'kal', 1]);
  });
});

// F4G (Designer): iş arkadaşı ilişkisinin tek kaynağı ziyaretin ilk sahnesi (`once`, kayıt boyunca bir kez) ve takvimdeki
// `d`. Sıcak dört ziyaret (Hale, Erhan, İbrahim, Mehmet) +3; gerisi +1/+2 (tek başına eşiğe varmaz). Kaçırılan ilk sahne
// 2. turda aynı gün yine gelir (telafi). Hesap: docs/design/balance-spec.md "Gerçek son: ilişki şartı".
describe('F4G ilişki kaynağı: ziyaret d, iki tur', () => {
  /** HubScene.visit ile aynı yol: ilk sahne seçilirse takvimdeki `d` applyHub ile işlenir. */
  const visit = (sv: SaveData, lastDay: number) => {
    const v = visitorOf(sv, HUB, lastDay);
    if (!v) return;
    const got = hubSay(
        hubCtx(base({ lastDay }), v, 'visit'),
        0,
        -Infinity,
        new LineMemory(() => sv.lines),
        {},
      ),
      at = storyAt(lastDay),
      d = HUB.visitors.find((x) => x.who === v && x.week === at.week && x.day === at.day)?.d;
    if (got?.line.once && d !== undefined)
      applyHub(sv, { act: 'coworker', who: v, d }, { story: true, lastDay });
  };
  /** Bir tur: `who` listesindeki ziyaretçilere dokunur (gün 0..9). */
  const tour = (sv: SaveData, who: readonly string[]) => {
    for (let day = 0; day < 10; day++) if (who.includes(visitorOf(sv, HUB, day) ?? '')) visit(sv, day);
  };
  const rel = (sv: SaveData) => trueEndOf(sv).rows[2];
  const ALL = HUB.visitors.map((v) => v.who);

  it('her ziyaretçinin d değeri var; +3 olan tam dört kişi, eşik 3 kişi / +3', () => {
    expect(HUB.visitors.every((v) => typeof v.d === 'number' && v.d >= 1 && v.d <= 3)).toBe(true);
    expect(HUB.visitors.filter((v) => v.d! >= HUB.trueEnd.rel).map((v) => v.who)).toEqual([
      'hale',
      'erhan',
      'ibo',
      'mehmet',
    ]);
    expect([HUB.trueEnd.rel, HUB.trueEnd.relN]).toEqual([3, 3]);
  });
  it('en iyi oyuncu: 1. turda hepsine dokunur → ilişki 4/3 tamam ama 1 tur yetmez (tur şartı)', () => {
    const sv = save();
    tour(sv, ALL);
    expect(trueEndOf(sv).rows[2].ok).toBe(true);
    expect(sv.rel).toMatchObject({ hale: 3, erhan: 3, ibo: 3, mehmet: 3, mahmut: 2, serkan: 1 });
    expect(trueEndOf({ ...sv, clues: [...H1, ...H2] }).ok).toBe(false); // tur 1
    expect(trueEndOf({ ...sv, clues: [...H1, ...H2], tour: 2 }).ok).toBe(true);
  });
  it('ilk sahne kayıt boyunca bir kez: 2. turda aynı ziyaret ilişkiyi yeniden artırmaz', () => {
    const sv = save();
    tour(sv, ALL);
    const snap = structuredClone(sv.rel);
    sv.tour = 2;
    tour(sv, ALL);
    expect(sv.rel).toEqual(snap);
  });
  it('tipik: 1. turda iki sıcak ziyaret kaçar, 2. turda telafi → tamam; telafi yoksa eksik', () => {
    const sv = save();
    tour(sv, ['mahmut', 'hale', 'ibo', 'nuri']);
    expect([rel(sv).have, rel(sv).ok]).toEqual([2, false]);
    const no = structuredClone(sv);
    no.tour = 2;
    tour(no, ['serkan', 'huseyin']);
    expect(rel(no).ok).toBe(false);
    sv.tour = 2;
    tour(sv, ['erhan']);
    expect([rel(sv).have, rel(sv).ok]).toEqual([3, true]);
  });
  it('yalnız ipucu veren ziyaretçiler (Timur, Hüseyin, İbo) yetmez: ilişki şartı ayrı davranış ister', () => {
    const sv = save();
    tour(sv, ['timur', 'huseyin', 'ibo']);
    sv.tour = 2;
    tour(sv, ['timur', 'huseyin', 'ibo']);
    expect([rel(sv).have, rel(sv).ok]).toEqual([1, false]);
  });
  it('en kötü: ziyarete hiç dokunmayan iki turda da 0/3', () => {
    const sv = save({ tour: 2 });
    tour(sv, []);
    expect(rel(sv).have).toBe(0);
  });
});
