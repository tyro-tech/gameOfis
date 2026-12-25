import { describe, expect, it } from 'vitest';
import { SURVIVOR } from '../data';
import { mapOf } from './floor-plan';
import { pickVenue, runVenue, setVenue, venueMap, VENUES } from './venue';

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
});
