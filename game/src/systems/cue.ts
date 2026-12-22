import { Audio } from './audio';

/**
 * Veriyle tarif edilen kısa sentez sesi (boss giriş sahnesi, Cenk 2026-12-22): dosya yok, notalar Web Audio ile
 * kurulur. Efekt kanalından geçer (Ayarlar düzeyi), ses kapalıyken ve test/sessiz kipte (`Audio.ambient()` null) hiç
 * düğüm kurulmaz. Ses kozmetik: gürültüdeki Math.random serbest. Bilinen bir efekt ya da melodi taklidi yapılmaz.
 */
export interface Note {
  /** sesin başından gecikme (sn) ve süre (sn) */
  at?: number;
  d: number;
  /** frekans (Hz) ve sondaki frekans; gürültüde bant merkezi */
  f: number;
  f2?: number;
  /** tepe kazanç (0–0,3; `Audio.sfx` tonları 0,02–0,09) */
  v: number;
  /** dalga biçimi ya da süzülmüş gürültü (varsayılan sinüs) */
  type?: OscillatorType | 'noise';
  /** gürültü bandının darlığı (büyük = metalik); varsayılan 1 */
  q?: number;
  /** yumuşak giriş (sn); varsayılan 3 ms (tık olmasın) */
  in?: number;
  /** sönmez: tepede kalır ve sonda kuru kesilir (8 ms) */
  flat?: boolean;
}

const noiseOf = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ac: BaseAudioContext) {
  let b = noiseOf.get(ac);
  if (!b) {
    b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseOf.set(ac, b);
  }
  return b;
}

/** Notaları bağlama kurar (`t0` bağlam saati, `gain` çarpan). Çevrimdışı bağlamda da çalışır (ölçüm). */
export function renderCue(
  ac: BaseAudioContext,
  out: AudioNode,
  notes: readonly Note[],
  t0: number,
  gain = 1,
) {
  for (const n of notes) {
    const t = t0 + (n.at ?? 0),
      end = t + n.d,
      g = ac.createGain(),
      peak = Math.max(0.0002, n.v * gain),
      rise = Math.min(n.d * 0.5, n.in ?? 0.003);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + rise);
    if (n.flat) g.gain.setValueAtTime(peak, Math.max(t + rise, end - 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(out);
    if (n.type === 'noise') {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter();
      s.buffer = noise(ac);
      s.loop = true;
      b.type = 'bandpass';
      b.Q.value = n.q ?? 1;
      b.frequency.setValueAtTime(n.f, t);
      if (n.f2) b.frequency.exponentialRampToValueAtTime(n.f2, end);
      s.connect(b);
      b.connect(g);
      s.start(t);
      s.stop(end + 0.02);
    } else {
      const o = ac.createOscillator();
      o.type = n.type ?? 'sine';
      o.frequency.setValueAtTime(n.f, t);
      if (n.f2) o.frequency.exponentialRampToValueAtTime(n.f2, end);
      o.connect(g);
      o.start(t);
      o.stop(end + 0.02);
    }
  }
}

/** Oyunda çal. Döner: gerçekten kuruldu mu (ses kapalı, test kipi ya da bağlam uykudaysa hayır). */
export function playCue(notes: readonly Note[] | undefined, gain = 1): boolean {
  if (!notes?.length) return false;
  const a = Audio.ambient();
  if (!a) return false;
  renderCue(a.ac, a.sfx, notes, a.ac.currentTime + 0.005, gain);
  return true;
}
