import { describe, expect, it } from 'vitest';
import { COMMUTE, MORN, pickMorning, rideOf, rideText } from '../data';

describe('sabah yolu', () => {
  it('her oynanabilir karakterin kendi ulaşımı var', () => {
    expect(rideOf('pinar').sc).toBe('bus');
    expect(rideOf('serkan').sc).toBe('metro');
    expect(rideOf('mahmut').sc).toBe('dolmus');
    expect(rideOf('ibo').sc).toBe('servis');
  });
  it('koltuk/kalabalık arabalılara gelmez; seçim ağırlıklı ve hep geçerli', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const f = pickMorning('mehmet', i / 400);
      seen.add(f.id);
      expect(f.rides === undefined || f.rides.includes('traffic')).toBe(true);
    }
    expect(seen.has('koltuk')).toBe(false);
    expect(seen.has('sakin')).toBe(true);
    for (let i = 0; i < 100; i++) expect(MORN[pickMorning('pinar', i / 100).id]).toBeDefined();
  });
  it('yer tutucular dolar, cümle büyük harfle başlar', () => {
    const t = rideText('{ICINDE} boş koltuk buldun.', rideOf('pinar'));
    expect(t).toBe('Otobüste boş koltuk buldun.');
    for (const f of COMMUTE.factors) expect(rideText(f.t, rideOf('timur'))).not.toMatch(/\{/);
  });
});
