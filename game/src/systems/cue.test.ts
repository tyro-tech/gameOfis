import { afterEach, describe, expect, it, vi } from 'vitest';
import { MUTE_ENTRANCE } from '../art/mute-entrance';
import { Audio } from './audio';
import { playCue, renderCue, type Note } from './cue';

/** Kurulan düğümleri sayan sahte bağlam (ses yok). */
function fakeCtx() {
  const log = { osc: 0, noise: 0, start: [] as number[], stop: [] as number[], peak: 0 };
  const param = (peak = false) => ({
    setValueAtTime: () => {},
    exponentialRampToValueAtTime: (v: number) => {
      if (peak) log.peak = Math.max(log.peak, v);
    },
  });
  const src = (k: 'osc' | 'noise') => () => {
    log[k]++;
    return {
      frequency: param(),
      connect: () => {},
      start: (t: number) => log.start.push(t),
      stop: (t: number) => log.stop.push(t),
    };
  };
  const ac = {
    sampleRate: 8000,
    currentTime: 2,
    createGain: () => ({ gain: param(true), connect: () => {} }),
    createOscillator: src('osc'),
    createBufferSource: src('noise'),
    createBiquadFilter: () => ({ frequency: param(), Q: {}, connect: () => {} }),
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
  } as unknown as AudioContext;
  return { ac, log };
}
const NOTES: Note[] = [
  { f: 400, d: 0.2, v: 0.05, at: 0.1 },
  { type: 'noise', f: 2000, f2: 5000, d: 0.1, v: 0.1 },
];

afterEach(() => vi.restoreAllMocks());

describe('cue: boss giriş sesi', () => {
  it('her nota kendi anında başlar, bitince durur; çarpan tepe kazancı kısar', () => {
    const { ac, log } = fakeCtx();
    renderCue(ac, {} as AudioNode, NOTES, 5, 0.5);
    expect([log.osc, log.noise]).toEqual([1, 1]);
    expect(log.start).toEqual([5.1, 5]);
    log.stop.forEach((t, i) => expect(t).toBeGreaterThan(log.start[i]));
    expect(log.peak).toBeCloseTo(0.05);
  });

  it('ses kapalı, test/sessiz kip ya da uyuyan bağlam (ambient null): hiç düğüm kurulmaz', () => {
    vi.spyOn(Audio, 'ambient').mockReturnValue(null);
    expect(playCue(NOTES)).toBe(false);
    expect(playCue(undefined)).toBe(false);
  });

  it('ses açıkken efekt kanalına kurulur (Ayarlar düzeyi geçerli)', () => {
    const { ac, log } = fakeCtx();
    vi.spyOn(Audio, 'ambient').mockReturnValue({ ac, mus: {} as AudioNode, sfx: {} as AudioNode });
    expect(playCue(NOTES)).toBe(true);
    expect(log.osc + log.noise).toBe(NOTES.length);
  });

  it('Mute Bey verisi: kısa, kısık, duyulur aralıkta', () => {
    const s = MUTE_ENTRANCE.sound!;
    for (const [k, notes] of Object.entries(s)) {
      expect(
        notes!.reduce((n, x) => n + x.v, 0),
        k,
      ).toBeLessThan(0.45);
      for (const n of notes!) {
        expect((n.at ?? 0) + n.d, k).toBeLessThanOrEqual(0.6);
        for (const f of [n.f, n.f2 ?? n.f]) {
          expect(f, k).toBeGreaterThan(40);
          expect(f, k).toBeLessThan(9000);
        }
      }
    }
    // çekiş sesi vuruşta biter
    const from = MUTE_ENTRANCE.move.find((m) => m.ms > MUTE_ENTRANCE.glint.ms)!.ms;
    for (const n of s.draw!)
      expect(from + ((n.at ?? 0) + n.d) * 1000).toBeLessThanOrEqual(MUTE_ENTRANCE.hitAt + 60);
  });
});
