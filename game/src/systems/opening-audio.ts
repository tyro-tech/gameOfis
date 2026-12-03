import { Audio } from './audio';
import type { ParkCue } from './opening-flow';

/**
 * Açılış parkının sesi (kart FO2 → FO5 → FO6, Cenk 2026-12-03). Dosya yok, hepsi Web Audio sentezi (Phaser'ın
 * bağlamı, systems/audio.ts `Audio.ambient()` müzik ve efekt kanalları):
 * - güneşli broşür parkı (FO2: "hafif rüzgar esintisi arkada müzik işe başlangıç umudu versin"): umut müziği (D majör
 *   I–V–vi–IV, 84 bpm sekizlik arpej + yumuşak ped + bas; kısık) + seyrek hafif esinti
 * - olay anları (scenes/CoverScene.ts, systems/opening-flow.ts `parkCues`): `cloud` müzik söner, rüzgâr sertleşir,
 *   yağmur girer; `strike` yıldırım makineye (sert çatırtı + alçak gümbürtü + elektrik cızırtısı), `power` makine açılır
 *   (yükselen uğultu + iki onay bip'i), `clock` gökte 09:00 yerine çarpar (kısa elektrik çatırtısı + alçak "güm")
 * Test/sessiz kipte (`?test`, `?silent`) ve ses kapalıyken hiç düğüm kurulmaz (`Audio.ambient()` null). Ses kozmetik:
 * Math.random serbest. İlk açılış dokunuşsuz gelir (tarayıcı bağlamı açmaz): ses, oyuncunun ilk dokunuşu / tıkı /
 * tuşu bağlamı uyandırınca (systems/audio.ts `GESTURES` → `wake`) o andan başlar; `tick` her karede yeniden dener,
 * bulutlar geçtiyse müziksiz fırtına hâliyle kurulur. O dokunuş atlamaysa bu nesne durmuştur (`stop`), sesi bir sonraki
 * sahne (Personel Dosyası müziği) çalar.
 */

/** umut müziği: [bas, üçlü...] MIDI; 8 adımda bir akor değişir */
export const HOPE = {
  bpm: 84,
  chords: [
    [38, 62, 66, 69], // D
    [33, 61, 64, 69], // A
    [35, 62, 66, 71], // Bm
    [31, 62, 67, 71], // G
  ],
  arp: [0, 1, 2, 3, 2, 1, 2, 3],
} as const;
/** D majör ses sınıfları (test) */
export const D_MAJOR = [2, 4, 6, 7, 9, 11, 1];

/** `step` (sekizlik) için çalınacaklar: arpej notası her adımda; bas ve ped akor başında (adım % 8 = 0). */
export function hopeStep(step: number): { arp: number; bass?: number; pad?: number[] } {
  const s = Math.max(0, Math.floor(step) || 0);
  const c = HOPE.chords[Math.floor(s / 8) % HOPE.chords.length],
    i = s % 8;
  const tones = [c[1], c[2], c[3], c[1] + 12];
  const out: { arp: number; bass?: number; pad?: number[] } = { arp: tones[HOPE.arp[i]] };
  if (i === 0) {
    out.bass = c[0];
    out.pad = [c[1] - 12, c[2] - 12, c[3] - 12];
  }
  return out;
}
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Nodes {
  ac: AudioContext;
  mus: GainNode;
  fx: GainNode;
  noise: AudioBuffer;
  src: AudioBufferSourceNode;
  windF: BiquadFilterNode;
  windG: GainNode;
  rainG: GainNode;
}

export class OpeningAudio {
  private n: Nodes | null = null;
  private stopped = false;
  /** bulutlar geldi: müzik yok, rüzgâr sert, yağmur */
  private dark = false;
  private step = 0;
  private next = 0;
  private gustAt = 0;

  /** ses düğümleri kurulu ve çalıyor (test: ?test'te hep false) */
  get on() {
    return !!this.n;
  }

  /** fırtına hâlinde mi (bulutlar geçti; test) */
  get stormy() {
    return this.dark;
  }

  /** her kare: kurulum (bağlam hazırsa), esinti, müzik planlama (0,4 sn ileri) */
  tick() {
    if (this.stopped) return;
    if (this.n && Audio.muted) return this.release(0.08);
    if (!this.n && !this.build()) return;
    const n = this.n!,
      now = n.ac.currentTime;
    if (now >= this.gustAt) {
      // esinti: güneşte yumuşak ve seyrek, fırtınada sert ve sık
      const d = this.dark;
      n.windF.frequency.setTargetAtTime(d ? rnd(240, 520) : rnd(320, 720), now, d ? 0.35 : 0.9);
      n.windG.gain.setTargetAtTime(d ? rnd(0.07, 0.14) : rnd(0.018, 0.045), now, d ? 0.3 : 0.8);
      this.gustAt = now + (d ? rnd(0.6, 1.4) : rnd(1.4, 2.8));
    }
    if (this.dark) return;
    const spb = 60 / HOPE.bpm / 2;
    if (this.next < now) this.next = now + 0.08;
    while (this.next < now + 0.4) {
      const t = this.next,
        h = hopeStep(this.step);
      this.tone(n.mus, hz(h.arp), t, spb * 2.2, 'triangle', 0.035, 0.008);
      if (h.bass) this.tone(n.mus, hz(h.bass), t, spb * 8, 'sine', 0.07, 0.03);
      if (h.pad) for (const p of h.pad) this.tone(n.mus, hz(p), t, spb * 8.5, 'sine', 0.018, 0.6);
      this.next += spb;
      this.step++;
    }
  }

  /** olay anı (sahne çizelgesi) */
  cue(c: ParkCue) {
    if (c === 'cloud') this.dark = true; // düğüm yokken de: sonra kurulursa fırtına hâliyle
    const n = this.n;
    if (!n) return;
    const now = n.ac.currentTime;
    switch (c) {
      case 'cloud':
        // müzik yumuşakça söner, rüzgâr hemen sertleşir, yağmur girer
        n.mus.gain.cancelScheduledValues(now);
        n.mus.gain.setValueAtTime(n.mus.gain.value, now);
        n.mus.gain.linearRampToValueAtTime(0, now + 0.6);
        n.rainG.gain.setTargetAtTime(0.06, now, 0.3);
        this.gustAt = now;
        break;
      case 'strike':
        // çok yakın: sert çatırtı + elektrik cızırtısı
        this.thunder(n, now, 1.25);
        this.hiss(n.fx, now, 0.5, 5200, 1400, 0.12);
        this.tone(n.fx, 120, now, 0.5, 'sawtooth', 0.05, 0.005);
        break;
      case 'power': {
        // makine açılır: yükselen uğultu + iki onay bip'i
        const ac = n.ac,
          o = ac.createOscillator(),
          g = ac.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(60, now);
        o.frequency.exponentialRampToValueAtTime(240, now + 0.35);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.03, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
        o.connect(g).connect(n.fx);
        o.start(now);
        o.stop(now + 0.45);
        this.tone(n.fx, 1318, now + 0.3, 0.09, 'sine', 0.07, 0.004);
        this.tone(n.fx, 1760, now + 0.4, 0.16, 'sine', 0.07, 0.004);
        break;
      }
      case 'clock':
        // saat yerine çarpar: kısa elektrik çatırtısı + alçak "güm"
        this.hiss(n.fx, now, 0.3, 7000, 2000, 0.1);
        this.tone(n.fx, 70, now, 0.35, 'triangle', 0.14, 0.004);
        this.tone(n.fx, 880, now + 0.02, 0.12, 'square', 0.025, 0.003);
        break;
    }
  }

  /** sahneden çıkış: hepsi `sec` içinde söner, düğümler bırakılır; bu nesne bir daha çalmaz */
  stop(sec = 0.4) {
    this.stopped = true;
    this.release(sec);
  }

  private release(sec: number) {
    const n = this.n;
    this.n = null;
    if (!n) return;
    const now = n.ac.currentTime;
    for (const g of [n.mus, n.fx]) {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0, now + sec);
    }
    try {
      n.src.stop(now + sec + 0.05);
    } catch {
      /* zaten durdu */
    }
    setTimeout(
      () => {
        n.mus.disconnect();
        n.fx.disconnect();
      },
      sec * 1000 + 200,
    );
  }

  private build(): boolean {
    const a = Audio.ambient();
    if (!a) return false;
    const ac = a.ac;
    try {
      const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
        d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const mus = ac.createGain(),
        fx = ac.createGain();
      mus.connect(a.mus);
      fx.connect(a.sfx);
      // müzik yavaşça girer; bulutlardan sonra kurulduysa hiç girmez
      const now = ac.currentTime;
      mus.gain.setValueAtTime(0, now);
      if (!this.dark) mus.gain.linearRampToValueAtTime(1, now + 1.2);
      fx.gain.value = 1;
      const src = ac.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const windF = ac.createBiquadFilter();
      windF.type = 'bandpass';
      windF.frequency.value = 450;
      windF.Q.value = 0.7;
      const windG = ac.createGain();
      windG.gain.setValueAtTime(0, now);
      windG.gain.linearRampToValueAtTime(this.dark ? 0.1 : 0.03, now + 0.6);
      src.connect(windF).connect(windG).connect(fx);
      const rainF = ac.createBiquadFilter();
      rainF.type = 'highpass';
      rainF.frequency.value = 1800;
      const rainG = ac.createGain();
      rainG.gain.setValueAtTime(0, now);
      if (this.dark) rainG.gain.linearRampToValueAtTime(0.06, now + 0.6);
      src.connect(rainF).connect(rainG).connect(fx);
      src.start(now, Math.random() * 1.5);
      this.n = { ac, mus, fx, noise, src, windF, windG, rainG };
      this.next = 0;
      this.gustAt = now + 0.5;
      return true;
    } catch {
      return false; // bağlam kapanıyor: ses kozmetik, sahne sürer
    }
  }

  private tone(
    out: AudioNode,
    f: number,
    t0: number,
    d: number,
    type: OscillatorType,
    v: number,
    attack: number,
  ) {
    const ac = this.n!.ac,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(d, attack + 0.02));
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + Math.max(d, attack + 0.02) + 0.05);
  }

  /** süzgeci kayan kısa gürültü (elektrik cızırtısı) */
  private hiss(out: AudioNode, t0: number, d: number, f0: number, f1: number, v: number) {
    const n = this.n!,
      s = n.ac.createBufferSource(),
      f = n.ac.createBiquadFilter(),
      g = n.ac.createGain();
    s.buffer = n.noise;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(f1, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + d * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f).connect(g).connect(out);
    s.start(t0, Math.random());
    s.stop(t0 + d + 0.05);
  }

  /** gök gürültüsü: tiz çatırtı + alçak gümbürtü (iki kabarma) + 45 Hz göğüs titreşimi */
  private thunder(n: Nodes, t0: number, k: number) {
    const ac = n.ac;
    const burst = (
      type: BiquadFilterType,
      freq: number,
      at: number,
      peak: number,
      rise: number,
      fall: number,
    ) => {
      const s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      s.buffer = n.noise;
      s.loop = true;
      f.type = type;
      f.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak, at + rise);
      g.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
      s.connect(f).connect(g).connect(n.fx);
      s.start(at, Math.random() * 1.5);
      s.stop(at + rise + fall + 0.05);
    };
    burst('highpass', 900, t0, 0.3 * k, 0.005, 0.28);
    burst('lowpass', 160, t0 + 0.03, 0.55 * k, 0.09, 2.6);
    burst('lowpass', 110, t0 + 0.45, 0.4 * k, 0.25, 2.2);
    this.tone(n.fx, 45, t0 + 0.02, 1.6, 'sine', 0.16 * k, 0.06);
  }
}
