import { renderCue, type Note } from './cue-synth';

/**
 * Oyun müziği (Cenk 2026-12-23): özgün, Do minör, 80 vuruş; sekiz ölçülük tek parça katmanlara bölünür, sahneye göre
 * katman biner (`score.ts`). Katmanlar bir kez çevrimdışı basılır ve kusursuz döner: oyun sırasında nota kurulmaz
 * (telefon yorulmaz, kare atlasa da müzik aksamaz). Survivor 09:00 açılışı da aynı ton ve tempoda, geçiş kesintisiz.
 */
export type Layer = 'bass' | 'drum' | 'hat' | 'lead' | 'lead2' | 'arp' | 'heavy' | 'heart';
export const STEP = 60 / 80 / 4;
export const BAR = STEP * 16;
export const BARS = 8;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

const ROOT = [36, 36, 32, 34, 36, 29, 32, 31];
const TRI = [
  [60, 63, 67],
  [60, 63, 67],
  [56, 60, 63],
  [58, 62, 65],
  [60, 63, 67],
  [53, 56, 60],
  [56, 60, 63],
  [55, 58, 62],
];
/** sekizlik ezgi (0 = es) */
const LEAD = [
  [67, 0, 75, 0, 74, 0, 72, 0],
  [67, 0, 70, 72, 0, 0, 67, 0],
  [68, 0, 72, 0, 75, 0, 74, 72],
  [70, 0, 74, 0, 77, 0, 0, 0],
  [79, 0, 75, 0, 74, 0, 72, 0],
  [65, 0, 68, 72, 0, 0, 68, 0],
  [75, 0, 74, 0, 72, 0, 68, 0],
  [67, 0, 70, 0, 74, 0, 67, 0],
];
/** ikinci ezgi: ilkine cevap, daha seyrek (aynı akorlar); uzun koşuda aynı ezgi üst üste dönmesin */
const LEAD2 = [
  [72, 0, 0, 70, 0, 0, 67, 0],
  [63, 0, 65, 0, 67, 0, 0, 0],
  [68, 0, 0, 72, 0, 0, 75, 0],
  [74, 0, 72, 0, 70, 0, 0, 0],
  [75, 0, 0, 74, 0, 0, 72, 0],
  [68, 0, 72, 0, 77, 0, 0, 0],
  [75, 0, 0, 72, 0, 0, 68, 0],
  [70, 0, 74, 0, 67, 0, 0, 0],
];
const BOSS = [
  [72, 0, 72, 0, 75, 0, 72, 0],
  [79, 0, 78, 0, 75, 0, 72, 0],
];
const BASS = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 0, 1, 0];
const CHUG = new Set([0, 3, 6, 8, 11, 14]);

/** Katmanın döngü boyu (ölçü): davul, zil ve kalp her ölçü aynı */
export const LAYER_BARS: Record<Layer, number> = {
  bass: BARS,
  drum: 1,
  hat: 1,
  lead: BARS,
  lead2: BARS,
  arp: BARS,
  heavy: BARS,
  heart: 1,
};
export const LAYERS = Object.keys(LAYER_BARS) as Layer[];

const lead = (m: number): Note[] => [
  { d: STEP * 2.2, f: hz(m), v: 0.032, type: 'square' },
  { d: STEP * 2.6, f: hz(m), v: 0.05, type: 'triangle' },
];

/** Bir katmanın bir döngüsü: başlangıcı `at` ile verilmiş notalar. Saf. */
export function layerNotes(k: Layer): Note[] {
  const out: Note[] = [];
  for (let n = 0; n < LAYER_BARS[k] * 16; n++) {
    const s = n % 16,
      b = Math.floor(n / 16),
      r = ROOT[b],
      add = (N: Note[]) => {
        for (const x of N) out.push({ ...x, at: n * STEP + (x.at ?? 0) });
      };
    if (k === 'bass' && BASS[s]) {
      const f = hz(r + (BASS[s] > 1 ? 12 : 0));
      add([
        { d: STEP * 1.7, f, v: 0.15, type: 'triangle' },
        { d: STEP * 1.2, f, v: 0.03, type: 'sawtooth' },
      ]);
    } else if (k === 'drum') {
      if (s % 8 === 0) add([{ d: 0.13, f: 120, f2: 42, v: 0.3 }]);
      if (s % 8 === 4)
        add([
          { d: 0.07, f: 1700, f2: 900, v: 0.11, type: 'noise', q: 0.8 },
          { d: 0.02, f: 5000, v: 0.07, type: 'noise', q: 3 },
        ]);
    } else if (k === 'hat' && (s % 2 || s % 4 === 2))
      add([{ d: 0.025, f: 7600, v: s % 4 === 2 ? 0.06 : 0.028, type: 'noise', q: 2 }]);
    else if (k === 'lead' && s % 2 === 0 && LEAD[b][s / 2]) add(lead(LEAD[b][s / 2]));
    else if (k === 'lead2' && s % 2 === 0 && LEAD2[b][s / 2]) add(lead(LEAD2[b][s / 2]));
    else if (k === 'arp')
      add([{ d: 0.08, f: hz(TRI[b][[0, 1, 2, 1][s % 4]] + 12), v: 0.022, type: 'square' }]);
    else if (k === 'heavy') {
      if (CHUG.has(s))
        add([
          { d: STEP * 1.6, f: hz(r + 12), v: 0.07, type: 'sawtooth' },
          { d: STEP * 1.6, f: hz(r + 19), v: 0.05, type: 'sawtooth' },
          { d: 0.09, f: 95, f2: 45, v: 0.2 },
        ]);
      const m = s % 2 === 0 ? BOSS[b % 2][s / 2] : 0;
      if (m) add([{ d: STEP * 1.8, f: hz(m), v: 0.03, type: 'square' }]);
    } else if (k === 'heart' && (s === 0 || s === 2)) add([{ d: 0.16, f: 64, f2: 40, v: 0.55 }]);
  }
  return out;
}

/** Döngü sonunu aşan kuyruk başa eklenir: döngü yerinde "tık" ya da kesik nota olmaz. Saf. */
export function foldTail(d: Float32Array, len: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(len);
  for (let i = 0; i < d.length; i++) out[i % len] += d[i];
  return out;
}

const TAIL = 0.6;
/** müziğin üst sınırı ~8 kHz: yarım örnekleme yeter, bellek yarıya iner */
const RATE = 22050;

/** Katmanı çevrimdışı bas (tek kanal). Eski tarayıcı düşük örneklemeyi reddederse cihazın hızıyla dener. */
export async function renderLayer(ac: AudioContext, k: Layer): Promise<AudioBuffer> {
  const sec = LAYER_BARS[k] * BAR,
    notes = layerNotes(k),
    make = async (rate: number) => {
      const len = Math.round(sec * rate),
        off = new OfflineAudioContext(1, len + Math.ceil(TAIL * rate), rate);
      renderCue(off, off.destination, notes, 0);
      const raw = (await off.startRendering()).getChannelData(0),
        buf = ac.createBuffer(1, len, rate);
      buf.copyToChannel(foldTail(raw, len), 0);
      return buf;
    };
  try {
    return await make(RATE);
  } catch {
    return make(ac.sampleRate);
  }
}
