import { BAR, BARS, LAYERS, LAYER_BARS, renderLayer, type Layer } from './score-synth';

/**
 * Sahneye göre değişen müzik: tek parça hiç kesilmez, katman biner. Sakin → kalabalık → boss; canın azalınca boğuklaşır
 * ve kalp atar; terfi kartında geri çekilir. Kural saf (`Mood`, `levels`), çalan `Score` yalnız kazançları kaydırır.
 */
export interface SceneState {
  boss: boolean;
  /** terfi kartı açık */
  choosing: boolean;
  /** can oranı 0–1 */
  hp: number;
  /** yaşayan düşman sayısı */
  foes: number;
}
export type MoodName = 'calm' | 'crowd' | 'boss';

/** kalabalık eşiği (gir/çık) ve en az kalış (sn): müzik ileri geri zıplamasın */
export const CROWD = { on: 45, off: 28, hold: 8 };
/** can azaldı eşiği (gir/çık) */
export const LOW = { on: 0.28, off: 0.42 };

/** Ruh hâli: histerezisli, `now` sn. */
export class Mood {
  name: MoodName = 'calm';
  low = false;
  private since = -Infinity;
  tick(st: SceneState, now: number) {
    this.low = this.low ? st.hp < LOW.off : st.hp < LOW.on;
    if (st.boss) this.name = 'boss';
    else {
      if (this.name === 'boss') {
        this.name = st.foes >= CROWD.off ? 'crowd' : 'calm';
        this.since = now;
      }
      const want = st.foes >= CROWD.on ? 'crowd' : st.foes <= CROWD.off ? 'calm' : this.name;
      if (want !== this.name && now - this.since >= CROWD.hold) {
        this.name = want;
        this.since = now;
      }
    }
    return this;
  }
}

/** Dört bölüm (her biri sekiz ölçü, 24 sn): ezgi, nefes, ikinci ezgi, nefes. Boss'ta bölüm yok. */
export const SECTION: { lead: number; lead2: number; arp: number }[] = [
  { lead: 1, lead2: 0, arp: 0 },
  { lead: 0, lead2: 0, arp: 0.5 },
  { lead: 0, lead2: 1, arp: 0.25 },
  { lead: 0, lead2: 0, arp: 0.7 },
];

export interface Levels {
  gain: Record<Layer, number>;
  /** alçak geçiren süzgeç (Hz) */
  cut: number;
  vol: number;
}
/** Ruh hâli + bölüm → katman düzeyleri. Saf. */
export function levels(m: { name: MoodName; low: boolean }, choosing: boolean, section: number): Levels {
  const S = SECTION[section % SECTION.length],
    g: Record<Layer, number> =
      m.name === 'boss'
        ? { bass: 1, drum: 1, hat: 0.7, lead: 0, lead2: 0, arp: 0.3, heavy: 1, heart: 0 }
        : m.name === 'crowd'
          ? {
              bass: 1,
              drum: 1,
              hat: 1,
              lead: S.lead * 0.9,
              lead2: S.lead2 * 0.9,
              arp: Math.max(0.6, S.arp),
              heavy: 0,
              heart: 0,
            }
          : {
              bass: 0.8,
              drum: 0.5,
              hat: 0.5,
              lead: S.lead * 0.8,
              lead2: S.lead2 * 0.8,
              arp: S.arp * 0.8,
              heavy: 0,
              heart: 0,
            };
  let cut = 11000;
  if (choosing) {
    cut = 1000;
    g.drum *= 0.4;
    g.hat *= 0.4;
    g.arp *= 0.4;
    g.heavy *= 0.5;
  } else if (m.low) {
    // boğuk ve kalp atışı; boss'ta ağır katman kalır, yalnız daralır
    cut = m.name === 'boss' ? 1100 : 620;
    g.heart = 1;
    g.drum *= 0.3;
    g.hat = 0;
    g.arp = 0;
  }
  return { gain: g, cut, vol: choosing ? 0.65 : 1 };
}

/** Müziğin toplam düzeyi (dinleme sayfasındaki denge, varsayılan müzik ayarı 0,8 iken). */
const VOL = 0.86;

export class Score {
  private bufs: Partial<Record<Layer, AudioBuffer>> | null = null;
  private busy: Promise<void> | null = null;
  /** basılamadı: motor eski osilatör müziğine düşer */
  failed = false;
  private on: {
    ac: AudioContext;
    srcs: AudioBufferSourceNode[];
    gain: Record<Layer, GainNode>;
    lp: BiquadFilterNode;
    vol: GainNode;
    duck: GainNode;
    t0: number;
    paused: boolean;
    key: string;
  } | null = null;
  private mood = new Mood();

  get ready() {
    return !!this.bufs;
  }
  /** Katmanları sırayla bas (bir kez; menüde başlar). */
  prepare(ac: AudioContext): Promise<void> {
    return (this.busy ??= (async () => {
      try {
        const b: Partial<Record<Layer, AudioBuffer>> = {};
        for (const k of LAYERS) b[k] = await renderLayer(ac, k);
        this.bufs = b;
      } catch {
        this.failed = true;
      }
    })());
  }

  /** Her kare: çalmıyorsa başlat, katmanları sahneye kaydır. */
  tick(ac: AudioContext, out: AudioNode, st: SceneState) {
    if (!this.bufs) return;
    const now = ac.currentTime,
      o = (this.on ??= this.start(ac, out)),
      m = this.mood.tick(st, now),
      sec = Math.max(0, Math.floor((now - o.t0) / (BAR * BARS))) % SECTION.length,
      key = [m.name, +m.low, +st.choosing, sec].join();
    if (o.paused) {
      o.paused = false;
      o.key = '';
    }
    if (key === o.key) return; // kazançlar yalnız sahne değişince kaydırılır
    o.key = key;
    const L = levels(m, st.choosing, sec);
    for (const k of LAYERS) o.gain[k].gain.setTargetAtTime(L.gain[k], now, 0.25);
    o.lp.frequency.setTargetAtTime(L.cut, now, 0.15);
    o.vol.gain.setTargetAtTime(L.vol * VOL, now, 0.15);
  }
  private start(ac: AudioContext, out: AudioNode) {
    const t0 = ac.currentTime + 0.06,
      lp = ac.createBiquadFilter(),
      vol = ac.createGain(),
      duck = ac.createGain(),
      gain = {} as Record<Layer, GainNode>,
      srcs: AudioBufferSourceNode[] = [];
    lp.type = 'lowpass';
    lp.frequency.value = 11000;
    vol.gain.value = 0;
    lp.connect(vol);
    vol.connect(duck);
    duck.connect(out);
    for (const k of LAYERS) {
      const g = (gain[k] = ac.createGain()),
        s = ac.createBufferSource();
      g.gain.value = 0;
      g.connect(lp);
      s.buffer = this.bufs![k]!;
      s.loop = true;
      s.loopEnd = LAYER_BARS[k] * BAR;
      s.connect(g);
      s.start(t0);
      srcs.push(s);
    }
    this.mood = new Mood();
    return { ac, srcs, gain, lp, vol, duck, t0, paused: false, key: '' };
  }
  /** Kısa süre geri çekil (`k` düzeyine, `sec` sonra geri). */
  duck(k: number, sec: number) {
    const o = this.on;
    if (!o) return;
    const t = o.ac.currentTime,
      g = o.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(k, t, 0.03);
    g.setTargetAtTime(1, t + sec, 0.25);
  }
  /** Mola, ara sahne, ses kapalı: sus ama yerinde dönmeye devam et. */
  pause() {
    const o = this.on;
    if (!o || o.paused) return;
    o.paused = true;
    o.vol.gain.cancelScheduledValues(o.ac.currentTime);
    o.vol.gain.setTargetAtTime(0, o.ac.currentTime, 0.06);
  }
  /** Gün bitti: kısa sönmeyle durdur. */
  stop(sec = 0.4) {
    const o = this.on;
    this.on = null;
    if (!o) return;
    const t = o.ac.currentTime;
    o.vol.gain.cancelScheduledValues(t);
    o.vol.gain.setTargetAtTime(0, t, sec / 4);
    for (const s of o.srcs) {
      try {
        s.stop(t + sec);
      } catch {
        /* zaten durdu */
      }
    }
    setTimeout(() => o.duck.disconnect(), sec * 1000 + 200);
  }
}
