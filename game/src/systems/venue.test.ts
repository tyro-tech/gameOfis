import { describe, expect, it } from 'vitest';
import { SURVIVOR } from '../data';
import { venueCols } from '../ui/venue-place';
import { allVariants, mapOf } from './floor-plan';
import { pickVenue, runVenue, setVenue, venueFloor, venueHud, venueMap, venueName, VENUES } from './venue';
import { wallRuleOf } from './walls';

describe('Survivor mekânı', () => {
  it('seçilebilir mekânlar: varsayılan ilk sırada, haritası olan her mekânın kat planı var', () => {
    expect(VENUES[0]).toBe(SURVIVOR.venue);
    expect(VENUES).toContain('otopark');
    for (const id of VENUES) if (SURVIVOR.venues[id].map) expect(mapOf(SURVIVOR.venues[id].map)).toBeTruthy();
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
