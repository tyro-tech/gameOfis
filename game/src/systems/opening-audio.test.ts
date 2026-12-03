import { afterEach, describe, expect, it, vi } from 'vitest';
import { Audio } from './audio';
import { GESTURES } from './audio-wake';
import { D_MAJOR, HOPE, OpeningAudio, hopeStep } from './opening-audio';

const CUES = ['cloud', 'strike', 'power', 'clock', 'end'] as const;

/** en küçük sahte Web Audio bağlamı: düğüm kurulumu ve zamanlama çağrıları iz bırakmadan geçer */
function fakeCtx(count = { osc: 0 }) {
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
  });
  const node = (): Record<string, unknown> => ({
    gain: param(),
    frequency: param(),
    Q: param(),
    type: '',
    buffer: null,
    loop: false,
    connect: (n: unknown) => n,
    disconnect() {},
    start() {},
    stop() {},
  });
  return {
    currentTime: 0,
    sampleRate: 8000,
    createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createGain: node,
    createBufferSource: node,
    createBiquadFilter: node,
    createOscillator: () => (count.osc++, node()),
  } as unknown as AudioContext;
}

describe('açılış sesi (FO2, FO5 rev 2, FO6)', () => {
  afterEach(() => vi.restoreAllMocks());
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
  it('güneşli parkta umut müziği çalar; bulutlar gelince (cloud) müzik planlanmaz', () => {
    const count = { osc: 0 },
      ctx = fakeCtx(count);
    vi.spyOn(Audio, 'ambient').mockImplementation(() => ({
      ac: ctx,
      mus: ctx.createGain(),
      sfx: ctx.createGain(),
    }));
    const a = new OpeningAudio();
    a.tick();
    expect(a.on).toBe(true);
    expect(a.stormy).toBe(false);
    expect(count.osc).toBeGreaterThan(0); // arpej + bas + ped
    a.cue('cloud');
    expect(a.stormy).toBe(true);
    const was = count.osc;
    (ctx as unknown as { currentTime: number }).currentTime = 5; // 0,4 sn ileri planlama penceresi geçti
    a.tick();
    expect(count.osc).toBe(was);
  });
  it('ilk jest bulutlardan sonra gelirse ses müziksiz fırtına hâliyle kurulur (kısa açılış da)', () => {
    const count = { osc: 0 },
      ctx = fakeCtx(count);
    let gesture = false;
    vi.spyOn(Audio, 'ambient').mockImplementation(() =>
      gesture ? { ac: ctx, mus: ctx.createGain(), sfx: ctx.createGain() } : null,
    );
    const a = new OpeningAudio();
    a.cue('cloud'); // düğüm yokken
    gesture = true;
    a.tick();
    expect(a.on).toBe(true);
    expect(a.stormy).toBe(true);
    expect(count.osc).toBe(0);
  });
  it('bağlam yokken (test / sessiz / ilk dokunuştan önce) hiç düğüm kurmaz, olaylar ve durdurma güvenli', () => {
    const a = new OpeningAudio();
    a.tick();
    for (const c of CUES) a.cue(c);
    expect(a.on).toBe(false);
    a.stop();
    a.tick();
    expect(a.on).toBe(false);
  });
  it('ilk açılış sessiz başlar; ilk jest bağlamı açınca ambiyans o andan başlar ("ses ilk dokunuşla başlasın")', () => {
    const ctx = fakeCtx();
    let gesture = false;
    vi.spyOn(Audio, 'ambient').mockImplementation(() =>
      gesture ? { ac: ctx, mus: ctx.createGain(), sfx: ctx.createGain() } : null,
    );
    const a = new OpeningAudio();
    for (let i = 0; i < 5; i++) a.tick(); // dokunuşsuz kareler: sessiz
    a.cue('strike');
    expect(a.on).toBe(false);
    gesture = true; // oyuncu dokundu: bağlam çalışıyor
    a.tick();
    expect(a.on).toBe(true);
    for (const c of CUES) a.cue(c); // sonraki olaylar çalar (hata yok)
  });
  it('dokunuş atlamaysa açılış sesi durur ve bir daha kurulmaz (sesi sonraki sahne çalar)', () => {
    const ctx = fakeCtx();
    vi.spyOn(Audio, 'ambient').mockImplementation(() => ({
      ac: ctx,
      mus: ctx.createGain(),
      sfx: ctx.createGain(),
    }));
    const a = new OpeningAudio();
    a.stop(0.2); // atlama: CoverScene.leave
    a.tick();
    expect(a.on).toBe(false);
  });
  it('tuş da jest sayılır (PC: ilk girdi Enter/Space olabilir); dokunuş ve tık her zaman', () => {
    expect(GESTURES).toContain('keydown');
    expect(GESTURES).toContain('pointerdown');
    expect(GESTURES).toContain('touchend');
  });
});
