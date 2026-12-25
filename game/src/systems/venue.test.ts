import { describe, expect, it } from 'vitest';
import { ED, EVENTS, PERSONA, SURVIVOR } from '../data';
import { venueCols } from '../ui/venue-place';
import { allVariants, mapOf } from './floor-plan';
import { firstRowT, hm, ivEvents } from './interview';
import { venueDark } from './lights';
import {
  pickVenue,
  runVenue,
  setVenue,
  venueData,
  venueEw,
  venueFloor,
  venueHud,
  venueMap,
  venueName,
  VENUES,
} from './venue';
import { wallRuleOf } from './walls';

describe('Survivor mekânı', () => {
  it('seçilebilir mekânlar: varsayılan ilk sırada, haritası olan her mekânın kat planı var', () => {
    expect(VENUES[0]).toBe(SURVIVOR.venue);
    expect(VENUES).toContain('otopark');
    for (const v of Object.values(SURVIVOR.venues)) if (v.map) expect(mapOf(v.map)).toBeTruthy();
  });
  it('seçim kayda yazılır; varsayılan alan tutmaz, kapalı ya da bozuk id varsayılana düşer', () => {
    const sv: { venue?: string } = {};
    expect(setVenue(sv, 'otopark')).toBe('otopark');
    expect(sv.venue).toBe('otopark');
    expect(setVenue(sv, 'cati')).toBe('acik');
    expect(setVenue(sv, 'acik')).toBe('acik');
    expect('venue' in sv).toBe(false);
    expect(pickVenue({ venue: 'yok' })).toBe('acik');
    expect(pickVenue({ venue: 3 as unknown as string })).toBe('acik');
  });
  it('run mekânı: Mülakat dışı ve Vaka varsayılan, devam kendi katında, test kancası yalnız ?test ile', () => {
    const sv = { venue: 'otopark' };
    expect(runVenue(sv, { iv: false })).toBe('acik');
    expect(runVenue(sv, { iv: true, daily: true })).toBe('acik');
    expect(runVenue(sv, { iv: true })).toBe('otopark');
    expect(runVenue({}, { iv: true, snap: 'otopark' })).toBe('otopark');
    expect(runVenue(sv, { iv: true, snap: 'acik' })).toBe('acik');
    expect(runVenue({}, { iv: true, search: '?test&venue=otopark' })).toBe('otopark');
    expect(runVenue({}, { iv: true, search: '?venue=otopark' })).toBe('acik');
    expect(runVenue({}, { iv: true, search: '?test&venue=yok' })).toBe('acik');
    // henüz kapalı mekân: yalnız ?test ile açılır, kayıttan ve düz adresten açılmaz
    const shut = Object.keys(SURVIVOR.venues).find((id) => !SURVIVOR.venues[id].open)!;
    expect(runVenue({}, { iv: true, search: `?test&venue=${shut}` })).toBe(shut);
    expect(runVenue({}, { iv: true, search: `?venue=${shut}` })).toBe('acik');
    expect(runVenue({ venue: shut }, { iv: true, search: '?test' })).toBe('acik');
    expect(runVenue({}, { iv: true, daily: true, search: `?test&venue=${shut}` })).toBe('acik');
  });
  it('harita: mekânınki, yoksa modunki; haritasız run haritasız kalır', () => {
    expect(venueMap('otopark', 'modern')).toBe('otopark');
    expect(venueMap('acik', 'modern')).toBe('modern');
    expect(venueMap('otopark', null)).toBeNull();
  });
  it('kat etiketi mülakat kartından, ad başarım verisinden; sekiz mekânın hepsinde var', () => {
    expect(Object.keys(SURVIVOR.venues).map((id) => [venueFloor(id), venueName(id)])).toEqual([
      ['KAT 24', 'Açık Ofis'],
      ['KAT -1', 'Yemekhane'],
      ['KAT -3', 'Otopark'],
      ['KAT 23', 'Sunucu Odası'],
      ['KAT 22', 'Toplantı Katı'],
      ['KAT -2', 'Arşiv Bodrumu'],
      ['ÇATI', 'Çatı'],
      ['HAT', 'Metrobüs'],
    ]);
    expect([venueHud('acik'), venueHud('otopark'), venueHud('cati')]).toEqual(['24. KAT', '-3. KAT', 'ÇATI']);
    expect(venueFloor('yok')).toBe('yok');
  });
  it('seçilebilir her mekânın kart resmi gerçek bir varyanttan kesilir', () => {
    const base = wallRuleOf({ mode: 'survivor', iv: true })?.map ?? null;
    for (const id of VENUES) {
      const map = venueMap(id, base),
        pic = mapOf(map)?.pic;
      expect(pic, id).toBeTruthy();
      expect(
        allVariants(map).some(({ v }) => v.id === pic!.at),
        id,
      ).toBe(true);
    }
  });
});

describe('mekân sayfasının ızgarası', () => {
  // liste eni: 320 → 264, 402 → 346, yatay telefon ve PC → geniş
  for (const [room, n, cols] of [
    [264, 2, 2],
    [346, 2, 2],
    [264, 8, 2],
    [346, 8, 2],
    [611, 2, 2],
    [611, 8, 4],
    [904, 8, 4],
    [100, 8, 1],
  ])
    it(`${room} px'te ${n} kart: ${cols} sütun, taşmaz, dokunma hedefi`, () => {
      const g = venueCols(room, n);
      expect(g.cols).toBe(cols);
      expect(g.cols * (g.cardW + 8) - 8).toBeLessThanOrEqual(room);
      expect(g.cardW).toBeLessThanOrEqual(184);
      expect(Math.min(g.cardW, g.thumbH)).toBeGreaterThanOrEqual(44);
    });
});

describe('mekân kuralı (survivor.json venues.<id>: mix, start, dark)', () => {
  const PARK = SURVIVOR.venues.otopark,
    S = venueData('otopark'),
    EW = { zombie: 1, torpilli: 2 };
  it('Açık Ofis: veri, ağırlık ve olaylar aynı nesne; karanlık yok', () => {
    expect(venueData('acik')).toBe(SURVIVOR);
    expect(venueEw('acik', EW)).toBe(EW);
    expect(SURVIVOR.venues.acik.start).toBeUndefined();
    expect(ivEvents(7, EVENTS, venueData('acik'), SURVIVOR.venues.acik.start)).toEqual(ivEvents(7, EVENTS));
    expect(venueDark(900, SURVIVOR.venues.acik.dark)).toBe(0);
  });
  it('karışım yalnız tipi değiştirir: saat, sayı, aralık, nefes aynı; 11:30 öncesi satırlar birebir', () => {
    for (const at of Object.keys(PARK.mix!.rows!)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r);
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    const early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30'));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const r of S.rows) for (const ty of r.types) expect(ED[ty], ty).toBeTruthy();
    for (const ty of ['torpilli', 'kidemli', 'zombie', 'salyangoz'])
      expect(S.rows.some((r) => r.types.includes(ty))).toBe(true);
  });
  it('elit böcek değil; imza olay ve elit tipi satırda tanıtıldıktan sonra gelir', () => {
    const ev = ivEvents(1, EVENTS, S, PARK.start);
    for (const e of ev.filter((x) => x.do === 'elite' || x.do === 'iv')) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
  it('aynı tohum + mekân aynı çizelge; boss sırası ve olay saatleri Açık Ofis ile aynı', () => {
    for (const seed of [1, 7, 101]) {
      const a = ivEvents(seed, EVENTS, S, PARK.start);
      expect(ivEvents(seed, EVENTS, venueData('otopark'), PARK.start)).toEqual(a);
      const cut = (l: typeof a) =>
        l.filter((e) => e.do !== 'banner').map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
      expect(cut(a)).toEqual(cut(ivEvents(seed, EVENTS)));
    }
  });
  it('açılış bandı mekândan; `start` yoksa ve personaya özel satır yoksa düşüş doğru', () => {
    const at = (st?: typeof PARK.start) => ivEvents(1, EVENTS, S, st).find((e) => e.q === 'start')!;
    expect(at(PARK.start)).toMatchObject({ sub: PARK.start!.sub, subBy: PARK.start!.subBy });
    expect(at({ sub: 'x' })).toMatchObject({ sub: 'x', subBy: undefined });
    expect(at().sub).toBe(EVENTS.find((e) => e.q === 'start')!.sub);
    for (const id of Object.keys(PARK.start!.subBy!)) expect(Object.keys(PERSONA)).toContain(id);
  });
  it('ağırlık çarpanı günün ağırlığıyla çarpılır, günün nesnesi değişmez', () => {
    const w = PARK.mix!.ew!;
    expect(venueEw('otopark', EW)).toMatchObject({ zombie: 1, torpilli: 2 * w.torpilli, kidemli: w.kidemli });
    expect(EW).toEqual({ zombie: 1, torpilli: 2 });
  });
  it('karanlık: saatle artar, örtü en çok 0,5; halka sıralı; yüksek kontrastta daha açık', () => {
    const d = PARK.dark!;
    let prev = 0;
    for (let t = 0; t <= 900; t += 50) {
      const v = venueDark(t, d);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(venueDark(t, d, true)).toBeLessThan(v);
      prev = v;
    }
    expect(prev * 0.62).toBeLessThanOrEqual(0.5);
    expect(d.ring[0]).toBeLessThan(d.ring[1]);
  });
});
