import { describe, expect, it } from 'vitest';
import { D_MAJOR, HOPE, OpeningAudio, hopeStep } from './opening-audio';

describe('açılış sesi (FO2)', () => {
  it('umut müziği: hep D majör, akor 8 adımda bir değişir, bas + ped akor başında, 4 akorda döner', () => {
    for (let s = 0; s < 64; s++) {
      const h = hopeStep(s);
      for (const n of [h.arp, ...(h.bass ? [h.bass] : []), ...(h.pad ?? [])])
        expect(D_MAJOR).toContain(((n % 12) + 12) % 12);
      expect(!!h.bass).toBe(s % 8 === 0);
      expect(!!h.pad).toBe(s % 8 === 0);
    }
    expect(hopeStep(0).bass).toBe(HOPE.chords[0][0]);
    expect(hopeStep(8).bass).toBe(HOPE.chords[1][0]);
    expect(hopeStep(32)).toEqual(hopeStep(0));
    expect(hopeStep(-3)).toEqual(hopeStep(0));
    expect(hopeStep(NaN)).toEqual(hopeStep(0));
  });
  it('bağlam yokken (test / sessiz / ilk dokunuştan önce) hiç düğüm kurmaz, olaylar ve durdurma güvenli', () => {
    const a = new OpeningAudio();
    a.tick();
    for (const c of ['tap', 'reach', 'ok', 'dark', 'rain', 'bolt1', 'bolt2', 'end'] as const) a.cue(c);
    expect(a.on).toBe(false);
    a.stop();
    a.tick();
    expect(a.on).toBe(false);
  });
});
