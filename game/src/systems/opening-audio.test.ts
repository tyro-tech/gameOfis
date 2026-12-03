import { afterEach, describe, expect, it, vi } from 'vitest';
import { Audio } from './audio';
import { GESTURES } from './audio-wake';
import { OpeningAudio } from './opening-audio';

const CUES = ['strike', 'power', 'clock', 'end'] as const;

/** en küçük sahte Web Audio bağlamı: düğüm kurulumu ve zamanlama çağrıları iz bırakmadan geçer */
function fakeCtx() {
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
    createOscillator: node,
  } as unknown as AudioContext;
}

describe('açılış sesi (FO2, FO5 rev 2)', () => {
  afterEach(() => vi.restoreAllMocks());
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
      gesture ? { ac: ctx, sfx: ctx.createGain() } : null,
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
    vi.spyOn(Audio, 'ambient').mockImplementation(() => ({ ac: ctx, sfx: ctx.createGain() }));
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
