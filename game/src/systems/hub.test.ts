// Çay ocağı çekirdeği (ADR 0019 "Test kapsamı: Birim"). Sahne yok: hubView / applyHub / hubFx / hubAfterShift saf.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NO_FX, agendaOf, curseOf, mergeFx } from './agenda';
import {
  HUB,
  HUB_ACTS,
  TEA,
  applyHub,
  claimableClues,
  hitRect,
  hubAfterShift,
  hubFx,
  hubView,
  torpilMul,
  visitorOf,
  type HubCtx,
  type HubData,
  type HubSave,
} from './hub';
import { defaults, loadSave } from './save-migrate';

/** Hikâye açık, Torpil kod bayrağı açık, ziyaretçi takvimi dolu test verisi (gerçek veri: approved false, on false). */
const H: HubData = {
  ...HUB,
  approved: true,
  torpil: { ...HUB.torpil, on: true },
  visitors: [
    { who: 'mahmut', week: 1, day: 2 },
    { who: 'murat', week: 1, day: 3 }, // ilişki ekseni: ziyaretçi olamaz
  ],
};
const story: HubCtx = { story: true, hub: H };
const survivor: HubCtx = { story: false, hub: H };
const fresh = (over: Partial<HubSave> = {}): HubSave => ({ ...defaults(), ...over });

describe('veri: hub.json ve tea.json', () => {
  it('5 nesne, eylemler kapalı kümeden, her eylem bir kez', () => {
    expect(HUB.objects).toHaveLength(5);
    expect(HUB.objects.map((o) => o.act).sort()).toEqual([...HUB_ACTS].sort());
    for (const o of HUB.objects) {
      expect(
        o.rect.every((n) => Number.isInteger(n) && n >= 0),
        o.id,
      ).toBe(true);
      expect(o.label, o.id).toMatch(/^hub\.[a-z.]+$/); // metin değil, anahtar
    }
  });
  it('metin anahtarı yalnız id; oyuncuya görünen yeni metin yok', () => {
    const raw =
      readFileSync(new URL('../data/hub.json', import.meta.url), 'utf8') +
      readFileSync(new URL('../data/tea.json', import.meta.url), 'utf8');
    expect(raw).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/); // Türkçe metin yok
    for (const t of TEA.items) expect(t.label).toBe(`hub.tea.${t.id}`);
  });
  it('bayraklar: metin onaysız, Torpil kod bayrağı kapalı (Hikâye modu yok)', () => {
    expect(HUB.approved).toBe(false);
    expect(TEA.approved).toBe(false);
    expect(HUB.torpil).toEqual({ on: false, step: 0.05, max: 0.25 });
  });
  it('ipucu takvimi: 10 ipucu, her haftadan 5, tekrarsız; şart 8/10 ve haftada 3', () => {
    expect(HUB.clues).toHaveLength(10);
    expect(new Set(HUB.clues.map((c) => c.id)).size).toBe(10);
    for (const w of [1, 2]) expect(HUB.clues.filter((c) => c.week === w)).toHaveLength(5);
    expect(HUB.trueEnd).toEqual({ clues: 8, perWeek: 3 });
  });
});

describe('hubView', () => {
  it('aynı kayıt + bağlam → aynı görünüm; kayıt değişmez', () => {
    const sv = fresh({ day: 3, giftsNew: ['murat3'], cluesNew: ['h1-pzt'] }),
      snap = structuredClone(sv);
    expect(hubView(sv, story)).toEqual(hubView(sv, story));
    expect(sv).toEqual(snap);
  });
  it('approved: false → etiket null, Murat susar (nötr); çizim ve rozet yine var', () => {
    const v = hubView(fresh({ giftsNew: ['murat3'] }), { story: true });
    expect(v.approved).toBe(false);
    expect(v.objects.every((o) => o.label === null)).toBe(true);
    expect(v.speak).toBeNull();
    expect(v.tea.options.every((t) => t.label === null)).toBe(true);
    expect(v.objects.find((o) => o.id === 'counter')!.badge).toBe(true);
  });
  it('onaylıyken etiket anahtarı ve satır isteği (hub kanalı)', () => {
    const v = hubView(fresh(), story);
    expect(v.objects.find((o) => o.id === 'counter')!.label).toBe('hub.obj.counter');
    expect(v.speak).toEqual({ ch: 'hub', who: 'murat' });
  });
  it('rozetler: yeni hediye / açılacak ipucu tezgâhta, okunmamış ipucu panoda, çay seçilmediyse çayda', () => {
    const badge = (sv: HubSave, id: string) => hubView(sv, story).objects.find((o) => o.id === id)!.badge;
    expect(badge(fresh({ day: 0 }), 'counter')).toBe(false); // ilk sabah: oynanmış gün yok
    expect(badge(fresh({ day: 0, giftsNew: ['murat3'] }), 'counter')).toBe(true);
    expect(badge(fresh({ day: 0, giftsNew: ['yok-boyle'] }), 'counter')).toBe(false); // bilinmeyen hediye
    expect(badge(fresh({ day: 1 }), 'counter')).toBe(true); // Pzt oynandı → h1-pzt
    expect(badge(fresh({ day: 1, clues: ['h1-pzt'] }), 'counter')).toBe(false);
    expect(badge(fresh({ cluesNew: [] }), 'board')).toBe(false);
    expect(badge(fresh({ cluesNew: ['h1-pzt'] }), 'board')).toBe(true);
    expect(badge(fresh({ tea: null }), 'tea')).toBe(true);
    expect(badge(fresh({ tea: 'demli' }), 'tea')).toBe(false);
  });
  it('günde en çok bir ziyaretçi; yalnız takvimdeki gün; Murat ziyaretçi olamaz', () => {
    const ids = (day: number) => hubView(fresh({ day }), story).objects.map((o) => o.id);
    expect(ids(2)).toContain('visitor'); // H1 Çar: mahmut
    expect(hubView(fresh({ day: 2 }), story).visitor).toBe('mahmut');
    expect(ids(1)).not.toContain('visitor');
    expect(visitorOf(fresh({ day: 3 }), H)).toBeNull(); // murat takvimde ama ilişki ekseni
    const twice: HubData = { ...H, visitors: [...H.visitors, { who: 'ibo', week: 1, day: 2 }] };
    expect(visitorOf(fresh({ day: 2 }), twice)).toBe('mahmut'); // ilk eşleşen, tek
  });
  it('Bedo görsel durumu haftaya göre kare seçer', () => {
    const frame = (day: number) => hubView(fresh({ day }), story).objects.find((o) => o.id === 'bedo')!.frame;
    expect(frame(0)).toBe('hub_bedo_0');
    expect(frame(5)).toBe('hub_bedo_1'); // H2 Pzt
  });
  it('pano: ipucu ilerlemesi ve katalog sayısı', () => {
    const v = hubView(fresh({ clues: ['h1-pzt', 'h2-pzt'], seenBoss: ['can'] }), story);
    expect(v.board.clues).toMatchObject({ have: 2, total: 10, perWeek: { 1: 1, 2: 1 }, ok: false });
    expect(v.board.catalog.seen).toBe(1);
  });
  it('eski v1 kayıt (alanlar yok, bozuk) düşmeden görünüm kurar', () => {
    const sv = loadSave(
      readFileSync(new URL('../../tests/fixtures/saves/v1-murat-plus10.json', import.meta.url), 'utf8'),
      null,
    ).data;
    const v = hubView(sv, story);
    expect(v.objects.length).toBeGreaterThanOrEqual(4);
    expect(hubView({ day: NaN, prefs: sv.prefs } as HubSave, story).week).toBe(1);
  });
});

describe('applyHub: tek yazma yolu, idempotent', () => {
  it('Hikâye dışında hiçbir şey yazmaz', () => {
    const sv = fresh({ day: 3, giftsNew: ['murat3'] }),
      snap = structuredClone(sv);
    for (const a of [{ act: 'talk' }, { act: 'tea', id: 'demli' }, { act: 'board' }] as const)
      expect(applyHub(sv, a, survivor)).toEqual([]);
    expect(sv).toEqual(snap);
  });
  it('tezgâh: hediye bir kez teslim, oynanmış günlerin ipuçları bir kez eklenir', () => {
    const sv = fresh({ day: 2, giftsNew: ['murat3'], gifts: ['murat3'] });
    expect(applyHub(sv, { act: 'talk' }, story)).toEqual([
      { t: 'gift', id: 'murat3' },
      { t: 'clue', id: 'h1-pzt' },
      { t: 'clue', id: 'h1-sal' },
    ]);
    expect([sv.giftsNew, sv.clues, sv.cluesNew]).toEqual([[], ['h1-pzt', 'h1-sal'], ['h1-pzt', 'h1-sal']]);
    expect(sv.gifts).toEqual(['murat3']); // kalıcı hediye listesi değişmez
    const snap = structuredClone(sv);
    expect(applyHub(sv, { act: 'talk' }, story)).toEqual([]);
    expect(sv).toEqual(snap);
  });
  it('tezgâh: lastDay verilirse o gün dahil açar (Fesih: gün ilerlemez, hikâye ilerler)', () => {
    expect(claimableClues(fresh({ day: 0 }), { ...story, lastDay: 0 })).toEqual(['h1-pzt']);
    expect(claimableClues(fresh({ day: 0 }), story)).toEqual([]);
  });
  it('çay: geçerli id yazılır, aynı seçim olay üretmez, bilinmeyen reddedilir, null temizler', () => {
    const sv = fresh();
    expect(applyHub(sv, { act: 'tea', id: 'acik' }, story)).toEqual([{ t: 'tea', id: 'acik' }]);
    expect(applyHub(sv, { act: 'tea', id: 'acik' }, story)).toEqual([]);
    expect(applyHub(sv, { act: 'tea', id: 'viski' }, story)).toEqual([]);
    expect(sv.tea).toBe('acik');
    expect(applyHub(sv, { act: 'tea', id: 'demli' }, story)).toEqual([{ t: 'tea', id: 'demli' }]);
    expect(applyHub(sv, { act: 'tea', id: null }, story)).toEqual([{ t: 'tea', id: null }]);
    expect(sv.tea).toBeNull();
  });
  it('pano: okunmamışlar okunur, ikinci kez olay yok', () => {
    const sv = fresh({ clues: ['h1-pzt'], cluesNew: ['h1-pzt'] });
    expect(applyHub(sv, { act: 'board' }, story)).toEqual([{ t: 'read', n: 1 }]);
    expect(applyHub(sv, { act: 'board' }, story)).toEqual([]);
    expect(sv.clues).toEqual(['h1-pzt']);
  });
  it('iş arkadaşı: yalnız bugünün ziyaretçisi, günde bir, ilişki −5…+10', () => {
    const sv = fresh({ day: 2, rel: { murat: 4 } });
    expect(applyHub(sv, { act: 'coworker', who: 'ibo', d: 1 }, story)).toEqual([]); // bugün gelen değil
    expect(applyHub(sv, { act: 'coworker', who: 'mahmut', d: 1 }, story)).toEqual([
      { t: 'rel', who: 'mahmut', v: 1 },
    ]);
    expect(applyHub(sv, { act: 'coworker', who: 'mahmut', d: 1 }, story)).toEqual([]); // günde bir
    expect(sv.rel).toEqual({ murat: 4, mahmut: 1 });
    expect(sv.visitDay).toBe(2);
    const hi = fresh({ day: 2, rel: { mahmut: 10 } as HubSave['rel'] });
    applyHub(hi, { act: 'coworker', who: 'mahmut', d: 5 }, story);
    expect((hi.rel as Record<string, number>).mahmut).toBe(10);
    const lo = fresh({ day: 2, rel: { mahmut: 'NaN' } as unknown as HubSave['rel'] });
    applyHub(lo, { act: 'coworker', who: 'mahmut', d: -9 }, story);
    expect((lo.rel as Record<string, number>).mahmut).toBe(-5);
    expect(applyHub(fresh({ day: 2 }), { act: 'coworker', who: 'mahmut', d: NaN }, story)).toEqual([]);
  });
  it('Bedo: kayıt değişmez', () => {
    const sv = fresh(),
      snap = structuredClone(sv);
    expect(applyHub(sv, { act: 'bedo' }, story)).toEqual([]);
    expect(sv).toEqual(snap);
  });
});

describe('çay: DayFx kaynağı, yalnız sonraki tek mesai', () => {
  it('seçilen çay mergeFx ek kaynağı olur; gündem ve lanet aynen', () => {
    const sv = fresh({ tea: 'demli' }),
      base = mergeFx(agendaOf('denetim'), curseOf('kamera')),
      f = mergeFx(agendaOf('denetim'), curseOf('kamera'), ...hubFx(sv, story));
    expect(f.dmg).toBeCloseTo(1.05);
    expect({ ...f, dmg: 1 }).toEqual({ ...base, dmg: 1 });
    expect(mergeFx(null, null, ...hubFx(fresh({ tea: 'acik' }), story)).spd).toBeCloseTo(1.05);
    const t = mergeFx(null, null, ...hubFx(fresh({ tea: 'tavsan' }), story));
    expect([t.regen, t.regenFor]).toEqual([0.3, 180]);
  });
  it('mesai sonucu çayı siler (kazanç da Fesih de): sonraki mesaide etki yok', () => {
    for (const win of [true, false]) {
      const sv = fresh({ tea: 'demli' });
      expect(hubFx(sv, story)).toHaveLength(1);
      hubAfterShift(sv, { win }, story);
      expect(sv.tea).toBeNull();
      expect(mergeFx(null, null, ...hubFx(sv, story)).dmg).toBe(1); // (Fesih'te Torpil ayrıca gelir)
      expect(hubFx(sv, { ...story, hub: { ...H, torpil: { ...H.torpil, on: false } } })).toEqual([]);
    }
  });
  it('Hikâye dışında çay etkisiz; bilinmeyen çay etkisiz', () => {
    expect(hubFx(fresh({ tea: 'demli' }), survivor)).toEqual([]);
    expect(hubFx(fresh({ tea: 'viski' }), story)).toEqual([]);
  });
  it("ek kaynak yokken mergeFx eskisiyle aynı; yeni eksenler NO_FX'te etkisiz", () => {
    expect(mergeFx(agendaOf('sunucu'), curseOf('bildirim'))).toEqual(
      mergeFx(agendaOf('sunucu'), curseOf('bildirim'), null, undefined),
    );
    expect([NO_FX.dmg, NO_FX.spd, NO_FX.taken, NO_FX.regen, NO_FX.regenFor]).toEqual([1, 1, 1, 0, 0]);
  });
  it('gündem oyuncu eksenlerine (yeni eksenler dahil) dokunamaz', () => {
    const fake = { ...agendaOf('sunucu')!, fx: { dmg: 2, spd: 2, taken: 0.1, regen: 5, regenFor: 99 } };
    const f = mergeFx(fake, null);
    expect([f.dmg, f.spd, f.taken, f.regen, f.regenFor]).toEqual([1, 1, 1, 0, 0]);
  });
});

describe("Murat'ın Torpili", () => {
  it('her Fesih −%5, tavan −%25; gün kazanılınca sıfır', () => {
    const sv = fresh();
    const muls: number[] = [];
    for (let i = 0; i < 7; i++) {
      hubAfterShift(sv, { win: false }, story);
      muls.push(+torpilMul(sv, story).toFixed(2));
    }
    expect(muls).toEqual([0.95, 0.9, 0.85, 0.8, 0.75, 0.75, 0.75]);
    expect(mergeFx(null, null, ...hubFx(sv, story)).taken).toBeCloseTo(0.75);
    hubAfterShift(sv, { win: true }, story);
    expect([sv.tries, torpilMul(sv, story)]).toEqual([0, 1]);
  });
  it('yalnız Hikâye; ayar kapalıyken etkisiz; kod bayrağı kapalıyken (bugün) etkisiz', () => {
    const sv = fresh({ tries: 3 });
    expect(torpilMul(sv, survivor)).toBe(1);
    expect(torpilMul({ ...sv, prefs: { ...sv.prefs, torpil: false } }, story)).toBe(1);
    expect(torpilMul({ ...sv, prefs: { ...sv.prefs, torpil: true } }, story)).toBeCloseTo(0.85);
    expect(torpilMul(sv, { story: true })).toBe(1); // gerçek veri: torpil.on false
    expect(hubView(sv, { story: true }).torpil).toEqual({ on: false, tries: 3, mul: 1 });
  });
  it('Hikâye dışında sayaç değişmez; bozuk sayaç 0 sayılır', () => {
    const sv = fresh({ tries: 2 });
    hubAfterShift(sv, { win: false }, survivor);
    expect(sv.tries).toBe(2);
    const bad = fresh({ tries: NaN });
    expect(torpilMul(bad, story)).toBe(1);
    hubAfterShift(bad, { win: false }, story);
    expect(bad.tries).toBe(1);
  });
});

describe('dokunma kutusu ≥ 44 pt', () => {
  it('çizim değil hedef büyür; tam sayı ölçekte her nesne ≥ 44 pt', () => {
    for (const k of [1, 2, 3, 4, 6])
      for (const o of HUB.objects) {
        const r = hitRect(o.rect, k);
        expect(r[2] * k, `${o.id} ×${k}`).toBeGreaterThanOrEqual(44);
        expect(r[3] * k).toBeGreaterThanOrEqual(44);
        // kutu çizimi kapsar
        expect(r[0]).toBeLessThanOrEqual(o.rect[0]);
        expect(r[0] + r[2]).toBeGreaterThanOrEqual(o.rect[0] + o.rect[2]);
      }
    expect(hitRect([10, 10, 60, 60], 2)).toEqual([10, 10, 60, 60]); // zaten büyük: değişmez
    expect(hitRect([10, 10, 4, 4], NaN)).toEqual([-10, -10, 44, 44]); // bozuk ölçek → 1
  });
});
