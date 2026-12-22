import { afterEach, describe, expect, it, vi } from 'vitest';
import { BEDO_ENTRANCE } from '../art/bedo-entrance';
import { CEO_ENTRANCE } from '../art/ceo-entrance';
import type { EntranceArt } from '../art/entrance-art';
import { HAYRO_ENTRANCE } from '../art/hayro-entrance';
import { IK_ENTRANCE } from '../art/ik-entrance';
import { KILIT_ENTRANCE } from '../art/kilitcioglu-entrance';
import { MUTE_ENTRANCE } from '../art/mute-entrance';
import { SIZI_ENTRANCE } from '../art/sizi-entrance';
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

const ALL: [string, EntranceArt & { id: string }][] = Object.entries({
  mute: MUTE_ENTRANCE,
  kuyruk: HAYRO_ENTRANCE,
  can: IK_ENTRANCE,
  bedo: BEDO_ENTRANCE,
  gm: CEO_ENTRANCE,
  m55: KILIT_ENTRANCE,
  sizi: SIZI_ENTRANCE,
}).map(([id, a]) => [id, { ...a, id }]);

/** `renderCue` ile aynı zarf ve süzgeçle notaları örnekler (tohumlu gürültü); tepe ve en gür 40 ms'nin RMS'i. */
function level(notes: readonly Note[]) {
  const R = 44100,
    out = new Float64Array(R * 0.7);
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
  for (const n of notes) {
    const N = Math.round(n.d * R),
      at = Math.round((n.at ?? 0) * R),
      rise = Math.min(n.d * 0.5, n.in ?? 0.003);
    let ph = 0,
      x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    for (let i = 0; i < N; i++) {
      const t = i / R,
        f = n.f * ((n.f2 ?? n.f) / n.f) ** (t / n.d),
        fall = n.flat ? Math.max(rise, n.d - 0.008) : rise,
        g =
          t < rise
            ? 1e-4 * (n.v / 1e-4) ** (t / rise)
            : t < fall
              ? n.v
              : n.v * (1e-4 / n.v) ** ((t - fall) / (n.d - fall));
      let s: number;
      if (n.type === 'noise') {
        const w = (2 * Math.PI * f) / R,
          al = Math.sin(w) / (2 * (n.q ?? 1)),
          x = rnd();
        s = (al * x - al * x2 + 2 * Math.cos(w) * y1 - (1 - al) * y2) / (1 + al);
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = s;
      } else {
        ph = (ph + f / R) % 1;
        s =
          n.type === 'triangle'
            ? 1 - 4 * Math.abs(((ph + 0.25) % 1) - 0.5)
            : n.type === 'sawtooth'
              ? 2 * ph - 1
              : n.type === 'square'
                ? Math.sign(0.5 - ph)
                : Math.sin(2 * Math.PI * ph);
      }
      out[at + i] += s * g;
    }
  }
  const W = Math.round(R * 0.04);
  let peak = 0,
    sum = 0,
    best = 0;
  for (let i = 0; i < out.length; i++) {
    peak = Math.max(peak, Math.abs(out[i]));
    sum += out[i] ** 2 - (i >= W ? out[i - W] ** 2 : 0);
    best = Math.max(best, sum);
  }
  return { peak, rms: Math.sqrt(best / W) };
}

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

  it.each(ALL)('%s verisi: kısa, duyulur aralıkta, çekiş sesi vuruşta biter', (_, a) => {
    const s = a.sound!;
    expect(s.hit?.length).toBeGreaterThan(0);
    for (const [k, notes] of Object.entries(s))
      for (const n of notes!) {
        expect((n.at ?? 0) + n.d, k).toBeLessThanOrEqual(0.6);
        for (const f of [n.f, n.f2 ?? n.f]) {
          expect(f, k).toBeGreaterThan(40);
          expect(f, k).toBeLessThan(9000);
        }
      }
    const from = a.move.find((m) => m.ms > a.glint.ms)!.ms;
    for (const [at, notes] of [
      [a.glint.ms, a.id === 'sizi' ? s.glint : []],
      [from, s.draw],
    ] as const)
      for (const n of notes ?? []) expect(at + ((n.at ?? 0) + n.d) * 1000).toBeLessThanOrEqual(a.hitAt + 60);
  });

  it('hiçbir girişin sesi Mute Bey’inkinden yüksek değil: her anda tepe ve en gür 40 ms', () => {
    for (const k of ['glint', 'draw', 'hit'] as const) {
      const ref = level(MUTE_ENTRANCE.sound![k]!);
      for (const [name, a] of ALL) {
        const n = a.sound![k];
        if (!n) continue;
        const l = level(n);
        if (process.env.LEVELS) console.log(k, name, l.peak.toFixed(3), l.rms.toFixed(4));
        expect.soft(l.peak, `${name} ${k} tepe`).toBeLessThanOrEqual(ref.peak + 1e-9);
        expect.soft(l.rms, `${name} ${k} gürlük`).toBeLessThanOrEqual(ref.rms + 1e-9);
      }
    }
  });
});
