import { afterEach, describe, expect, it, vi } from 'vitest';
import { Audio } from './audio';
import { BELL_WAIT, OpeningBell, bellOn } from './opening-bell';
import {
  BELL,
  C_MINOR,
  RIFF,
  bellTimes,
  endAt,
  handoffAt,
  riffAt,
  scheduleOpening,
  strikeGain,
} from './opening-bell-synth';

/** en küçük sahte Web Audio bağlamı: düğüm kurulumu ve zamanlama iz bırakmadan geçer; kaynak sayısını sayar */
function fakeCtx(count = { src: 0, stop: 0 }) {
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
  });
  const ctx: Record<string, unknown> = { currentTime: 0, sampleRate: 8000 };
  const node = (): Record<string, unknown> => ({
    context: ctx,
    gain: param(),
    frequency: param(),
    detune: param(),
    Q: param(),
    threshold: param(),
    knee: param(),
    ratio: param(),
    attack: param(),
    release: param(),
    type: '',
    buffer: null,
    curve: null,
    oversample: 'none',
    loop: false,
    connect: (n: unknown) => n,
    disconnect() {},
    start() {},
    stop() {
      count.stop++;
    },
  });
  const src = () => (count.src++, node());
  Object.assign(ctx, {
    createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createGain: node,
    createBiquadFilter: node,
    createDynamicsCompressor: node,
    createConvolver: node,
    createWaveShaper: node,
    createOscillator: src,
    createBufferSource: src,
  });
  return ctx as unknown as AudioContext;
}
const live = { playing: true, boss: false, choosing: false };
const setTime = (ac: AudioContext, t: number) => ((ac as unknown as { currentTime: number }).currentTime = t);

describe('T32 açılış müziği: tetikleme', () => {
  const base = { mode: 'survivor', manual: false, silent: false, muted: false };
  it('yalnız Survivor (Mülakat dahil) run başında çalar', () => {
    expect(bellOn(base)).toBe(true);
    expect(bellOn({ ...base, mode: 'survivor', resume: false })).toBe(true);
    for (const mode of ['story', 'overtime', 'daily', 'tutorial'])
      expect(bellOn({ ...base, mode })).toBe(false);
  });
  it('sessiz kipte (?test / ?silent), ses kapalıyken, headless adımda ve devamda çalmaz', () => {
    expect(bellOn({ ...base, silent: true })).toBe(false);
    expect(bellOn({ ...base, muted: true })).toBe(false);
    expect(bellOn({ ...base, manual: true })).toBe(false);
    expect(bellOn({ ...base, resume: true })).toBe(false);
  });
  it('test ortamında (vitest, ?test yok ama bağlam yok) Audio.ambient null: hiç düğüm kurulmaz', () => {
    expect(Audio.ambient()).toBeNull();
  });
});

describe('T32 açılış müziği: oynatıcı', () => {
  afterEach(() => vi.restoreAllMocks());
  const mock = (ac: AudioContext | null) =>
    vi
      .spyOn(Audio, 'ambient')
      .mockImplementation(() => (ac ? { ac, mus: ac.createGain(), sfx: ac.createGain() } : null));

  it('bir kez kurulur, devralma anına dek normal müziği bekletir, sonra bir daha kurulmaz', () => {
    const count = { src: 0, stop: 0 },
      ac = fakeCtx(count),
      spy = mock(ac);
    const b = new OpeningBell();
    expect(b.tick(live, 1 / 60)).toBe(true);
    expect(b.on).toBe(true);
    const built = count.src;
    expect(built).toBeGreaterThan(0);
    setTime(ac, 5);
    expect(b.tick(live, 1 / 60)).toBe(true);
    expect(count.src).toBe(built); // ikinci kurulum yok
    setTime(ac, handoffAt() + 0.1);
    expect(b.tick(live, 1 / 60)).toBe(false);
    expect(b.over).toBe(true);
    setTime(ac, 100);
    expect(b.tick(live, 1 / 60)).toBe(false);
    expect(count.src).toBe(built);
    expect(spy).toHaveBeenCalledTimes(1);
  });
  it('bağlam yoksa (sessiz kip) hiç düğüm kurmaz, kısa bekleyişten sonra normal müziğe bırakır', () => {
    mock(null);
    const b = new OpeningBell();
    let t = 0;
    while (b.tick(live, 0.1)) t += 0.1;
    expect(b.on).toBe(false);
    expect(b.over).toBe(true);
    expect(t).toBeLessThanOrEqual(BELL_WAIT + 0.11);
    expect(b.tick(live, NaN)).toBe(false);
  });
  it('boss, mola ya da ses kapatma açılışı keser; kaynaklar durur ve bir daha çalmaz', () => {
    for (const cut of [{ boss: true }, { playing: false }, { muted: true }]) {
      const count = { src: 0, stop: 0 },
        ac = fakeCtx(count);
      mock(ac);
      const b = new OpeningBell();
      b.tick(live, 1 / 60);
      const built = count.src;
      if ('muted' in cut) vi.spyOn(Audio, 'muted', 'get').mockReturnValue(true);
      expect(b.tick({ ...live, ...('muted' in cut ? {} : cut) }, 1 / 60)).toBe(false);
      expect(b.over).toBe(true);
      expect(count.stop).toBeGreaterThanOrEqual(built); // planlanmış her kaynak durduruldu
      vi.restoreAllMocks();
      mock(ac);
      expect(b.tick(live, 1 / 60)).toBe(false);
      expect(count.src).toBe(built);
      vi.restoreAllMocks();
    }
  });
});

describe('T32 açılış müziği: kompozisyon', () => {
  it('9 vuruş (09:00), eşit ve uzun aralıklı, adım adım güçlenir; 9. vuruş en ağırı', () => {
    const t = bellTimes();
    expect(t).toHaveLength(9);
    for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBeCloseTo(BELL.gap);
    expect(BELL.gap).toBeGreaterThanOrEqual(1);
    for (let i = 1; i < 9; i++) expect(strikeGain(i)).toBeGreaterThan(strikeGain(i - 1));
    expect(riffAt()).toBeCloseTo(t[8]); // riff 9. vuruşla girer
  });
  it('toplam süre 12–18 sn; normal müzik riffin sonunda devralır', () => {
    expect(endAt()).toBeGreaterThanOrEqual(12);
    expect(endAt()).toBeLessThanOrEqual(18);
    expect(handoffAt()).toBeCloseTo(riffAt() + (RIFF.beats * 60) / RIFF.bpm);
  });
  it('riff kendi armonimiz: Do minör, kökler hep dizide, yarım ses adımı yok, ölçüler tam dolu', () => {
    const roots = RIFF.notes.map((n) => n.root);
    for (const r of roots) {
      expect(C_MINOR).toContain(r % 12);
      expect(C_MINOR).toContain((r + 7) % 12); // power chord beşlisi de dizide
    }
    for (let i = 1; i < roots.length; i++) expect(Math.abs(roots[i] - roots[i - 1])).not.toBe(1);
    expect(roots[0] % 12).toBe(0);
    expect(roots[roots.length - 1] % 12).toBe(0); // tonikte başlar ve biter
    let at = 0;
    for (const n of RIFF.notes) {
      expect(n.at).toBeCloseTo(at);
      at += n.len;
    }
    expect(at).toBe(RIFF.beats);
  });
  it('sentez sahte bağlamda kurulur; devralma ve bitiş anları t0 ile kayar', () => {
    const ac = fakeCtx();
    const v = scheduleOpening(ac, ac.createGain(), 2, () => 0.5);
    expect(v.handoff).toBeCloseTo(2 + handoffAt());
    expect(v.end).toBeCloseTo(2 + endAt());
    expect(v.srcs.length).toBeGreaterThan(50);
  });
});
