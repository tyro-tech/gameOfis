import { Audio } from './audio';
import type { ParkCue } from './opening-flow';

/**
 * Açılış parkının sesi (kart FO2 → FO5, Cenk 2026-12-03: park fırtınada açılır, kart okutma yok). Dosya yok, hepsi
 * Web Audio sentezi (Phaser'ın bağlamı, systems/audio.ts `Audio.ambient()` efekt kanalı):
 * - rüzgâr: döngülü beyaz gürültü → bant geçiren süzgeç; sert esintiler (süzgeç + kazanç kayar)
 * - yağmur: aynı gürültü → tiz süzgeç, baştan
 * - olay anları (scenes/CoverScene.ts, systems/opening-flow.ts `parkCues`): `strike` yıldırım makineye düşer (sert
 *   çatırtı + alçak gümbürtü + elektrik cızırtısı), `power` makine açılır (yükselen uğultu + iki onay bip'i), `clock`
 *   gökte 09:00 yerine çarpar (kısa elektrik çatırtısı + alçak vuruş: "süre başladı")
 * Test/sessiz kipte (`?test`, `?silent`) ve ses kapalıyken hiç düğüm kurulmaz (`Audio.ambient()` null). Ses kozmetik:
 * Math.random serbest. İlk açılış dokunuşsuz gelir (tarayıcı bağlamı açmaz): ses, oyuncunun ilk dokunuşu / tıkı /
 * tuşu bağlamı uyandırınca (systems/audio.ts `GESTURES` → `wake`) o andan başlar; `tick` her karede yeniden dener.
 * O dokunuş atlamaysa bu nesne durmuştur (`stop`), sesi bir sonraki sahne (Personel Dosyası müziği) çalar.
 */

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Nodes {
  ac: AudioContext;
  fx: GainNode;
  noise: AudioBuffer;
  src: AudioBufferSourceNode;
  windF: BiquadFilterNode;
  windG: GainNode;
}

export class OpeningAudio {
  private n: Nodes | null = null;
  private stopped = false;
  private gustAt = 0;

  /** ses düğümleri kurulu ve çalıyor (test: ?test'te hep false) */
  get on() {
    return !!this.n;
  }

  /** her kare: kurulum (bağlam hazırsa), esinti */
  tick() {
    if (this.stopped) return;
    if (this.n && Audio.muted) return this.release(0.08);
    if (!this.n && !this.build()) return;
    const n = this.n!,
      now = n.ac.currentTime;
    if (now >= this.gustAt) {
      n.windF.frequency.setTargetAtTime(rnd(240, 520), now, 0.35);
      n.windG.gain.setTargetAtTime(rnd(0.07, 0.14), now, 0.3);
      this.gustAt = now + rnd(0.6, 1.4);
    }
  }

  /** olay anı (sahne çizelgesi) */
  cue(c: ParkCue) {
    const n = this.n;
    if (!n) return;
    const now = n.ac.currentTime;
    switch (c) {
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
    n.fx.gain.cancelScheduledValues(now);
    n.fx.gain.setValueAtTime(n.fx.gain.value, now);
    n.fx.gain.linearRampToValueAtTime(0, now + sec);
    try {
      n.src.stop(now + sec + 0.05);
    } catch {
      /* zaten durdu */
    }
    setTimeout(() => n.fx.disconnect(), sec * 1000 + 200);
  }

  private build(): boolean {
    const a = Audio.ambient();
    if (!a) return false;
    const ac = a.ac;
    try {
      const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
        d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const fx = ac.createGain();
      fx.connect(a.sfx);
      const now = ac.currentTime;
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
      windG.gain.linearRampToValueAtTime(0.1, now + 0.6);
      src.connect(windF).connect(windG).connect(fx);
      const rainF = ac.createBiquadFilter();
      rainF.type = 'highpass';
      rainF.frequency.value = 1800;
      const rainG = ac.createGain();
      rainG.gain.setValueAtTime(0, now);
      rainG.gain.linearRampToValueAtTime(0.06, now + 0.6);
      src.connect(rainF).connect(rainG).connect(fx);
      src.start(now, Math.random() * 1.5);
      this.n = { ac, fx, noise, src, windF, windG };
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
