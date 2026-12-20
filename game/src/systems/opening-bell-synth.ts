/**
 * T32 Survivor 09:00 açılış müziği: sentez (dosya yok, Web Audio). Bu modül hiçbir şey import etmez: aynı kod oyunda
 * (canlı `AudioContext`, systems/opening-bell.ts) ve önizleme aracında (`OfflineAudioContext`,
 * tools/playtests/2026-12-20-intro-music-t32-render.mjs) çalışır.
 *
 * Akış (~16 sn, Cenk 2026-12-20 yönü; kendi motifimiz, hiçbir parçadan alıntı yok):
 * - plaza saati ağır, metalik, yankılı tek çanla 9 kez vurur (09:00); vuruşlar arası uzun boşluk, hafif kreşendo
 * - boşluklarda floresan vızıltısı (100 Hz şebeke uğultusu) ve uzaktan klavye tıkırtısı
 * - 9. vuruşla birlikte distorsiyonlu, ağır power chord riff girer: Do minör, 80 bpm, 2 ölçü (kendi armonimiz,
 *   yarım ses adımı yok); son akor çınlarken oyunun normal müziği devralır (`handoff`)
 * Rastgelelik (klavye, perde sapması, yankı) dışarıdan `rnd`: oyunda Math.random (kozmetik), araçta tohumlu.
 */

/** çan: inharmonik kısmi sesler [oran, genlik, sönüm sn] (hum, prime, tierce, quint, nominal ve üstü) */
export const BELL_PARTIALS: readonly (readonly [number, number, number])[] = [
  [0.5, 0.5, 3.4],
  [1, 0.42, 2.6],
  [1.19, 0.3, 2],
  [1.5, 0.16, 1.6],
  [2, 0.38, 1.9],
  [2.52, 0.12, 1.3],
  [2.66, 0.1, 1.2],
  [3.01, 0.08, 1],
  [4.1, 0.05, 0.7],
  [5.4, 0.035, 0.5],
];

export const BELL = {
  /** çanın prime notası (MIDI): Do3; hum bir oktav altta */
  note: 48,
  count: 9,
  /** ilk vuruş (sn) ve aralık: yavaş, aralarında boşluk */
  first: 0.5,
  gap: 1.2,
} as const;

/** riff: Do minör power chord'lar; `at`/`len` vuruş (beat), `root` MIDI, `mute` avuç içi susturma */
export const RIFF = {
  bpm: 80,
  beats: 8,
  key: 'Do minör',
  notes: [
    { at: 0, len: 1.5, root: 36, name: 'C5' },
    { at: 1.5, len: 0.5, root: 36, name: 'C5', mute: true },
    { at: 2, len: 1, root: 39, name: 'Eb5' },
    { at: 3, len: 1, root: 41, name: 'F5' },
    { at: 4, len: 1.5, root: 44, name: 'Ab5' },
    { at: 5.5, len: 0.5, root: 46, name: 'Bb5', mute: true },
    { at: 6, len: 2, root: 48, name: 'C5' },
  ],
} as const;

/** Do doğal minör ses sınıfları (test) */
export const C_MINOR = [0, 2, 3, 5, 7, 8, 10];

/** vuruş zamanları (sn, açılış başından) */
export function bellTimes(): number[] {
  return Array.from({ length: BELL.count }, (_, i) => BELL.first + i * BELL.gap);
}
/** riffin girişi = 9. vuruş */
export const riffAt = () => BELL.first + (BELL.count - 1) * BELL.gap;
const beat = () => 60 / RIFF.bpm;
/** oyunun normal müziği devralır: riffin sonu (son akor sönerken) */
export const handoffAt = () => riffAt() + RIFF.beats * beat();
/** sesin tamamen bittiği an (yankı kuyruğu dahil) */
export const endAt = () => handoffAt() + 1.4;
/** vuruş gücü: adım adım artar, 9. vuruş ağır */
export const strikeGain = (i: number) => (i >= BELL.count - 1 ? 1.15 : 0.62 + (0.33 * i) / (BELL.count - 2));

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

export interface OpeningVoice {
  /** her şeyin geçtiği çıkış (söndürme için) */
  out: GainNode;
  /** planlanmış kaynaklar (erken durdurma) */
  srcs: AudioScheduledSourceNode[];
  /** normal müziğe geçiş anı (bağlam saniyesi) */
  handoff: number;
  /** sesin bittiği an (bağlam saniyesi) */
  end: number;
}

/**
 * Tüm açılışı `t0`dan başlayarak planla ve `dest`e bağla. Canlı ve offline bağlamda aynı. `rnd` ∈ [0,1).
 */
export function scheduleOpening(
  ac: BaseAudioContext,
  dest: AudioNode,
  t0: number,
  rnd: () => number,
): OpeningVoice {
  const srcs: AudioScheduledSourceNode[] = [];
  const out = ac.createGain();
  out.gain.value = 1;
  // tepe koruması: sert vuruşlar kırpılmasın
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 6;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.25;
  comp.connect(out).connect(dest);
  const dry = ac.createGain();
  dry.gain.value = 0.62;
  dry.connect(comp);
  // yankı: üstel sönen stereo gürültü (geniş, beton plaza holü)
  const rev = ac.createConvolver();
  const irLen = Math.floor(ac.sampleRate * 2.8),
    ir = ac.createBuffer(2, irLen, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < irLen; i++) d[i] = (rnd() * 2 - 1) * Math.exp((-3 * i) / ac.sampleRate);
  }
  rev.buffer = ir;
  const wet = ac.createGain();
  wet.gain.value = 0.32;
  rev.connect(wet).connect(comp);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
    nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;

  /** bir kanal: kuru + yankı gönderimi */
  const bus = (send: number) => {
    const g = ac.createGain(),
      s = ac.createGain();
    s.gain.value = send;
    g.connect(dry);
    g.connect(s).connect(rev);
    return g;
  };
  const osc = (to: AudioNode, type: OscillatorType, f: number, at: number, until: number) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    o.connect(to);
    o.start(at);
    o.stop(until);
    srcs.push(o);
    return o;
  };
  const env = (to: AudioNode, at: number, peak: number, attack: number, decay: number) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    g.connect(to);
    return g;
  };
  const burst = (
    to: AudioNode,
    at: number,
    d: number,
    type: BiquadFilterType,
    f: number,
    q: number,
    v: number,
  ) => {
    const s = ac.createBufferSource(),
      fl = ac.createBiquadFilter();
    s.buffer = noise;
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    s.connect(fl).connect(env(to, at, v, 0.002, d));
    s.start(at, rnd() * 0.8);
    s.stop(at + d + 0.05);
    srcs.push(s);
  };

  const riff0 = t0 + riffAt(),
    hand = t0 + handoffAt();

  // --- ortam: floresan vızıltısı + uzaktan klavye (riffle söner) ---
  const amb = bus(0.25),
    hum = ac.createBiquadFilter();
  hum.type = 'lowpass';
  hum.frequency.value = 520;
  amb.gain.setValueAtTime(0.0001, t0);
  amb.gain.linearRampToValueAtTime(1, t0 + 0.8);
  amb.gain.setValueAtTime(1, riff0);
  amb.gain.linearRampToValueAtTime(0.0001, riff0 + 1.2);
  const humG = ac.createGain();
  humG.gain.value = 0.02;
  hum.connect(humG).connect(amb);
  osc(hum, 'sawtooth', 100, t0, riff0 + 1.3);
  const hum2 = ac.createGain();
  hum2.gain.value = 0.25;
  hum2.connect(hum);
  osc(hum2, 'square', 200.6, t0, riff0 + 1.3); // floresan balast cızırtısı (hafif vuruşlu)
  const keys = ac.createBiquadFilter(); // uzak: tizleri yumuşat
  keys.type = 'lowpass';
  keys.frequency.value = 4200;
  const keysG = ac.createGain();
  keysG.gain.value = 1;
  keys.connect(keysG).connect(amb);
  const kSend = ac.createGain();
  kSend.gain.value = 0.6;
  keys.connect(kSend).connect(rev);
  for (let t = t0 + 0.9 + rnd() * 0.4; t < riff0 - 0.3;) {
    const n = 3 + Math.floor(rnd() * 6);
    for (let k = 0; k < n && t < riff0 - 0.3; k++) {
      burst(keys, t, 0.014, 'bandpass', 2600 + rnd() * 1600, 2, 0.05 + rnd() * 0.04);
      burst(keys, t + 0.004, 0.02, 'bandpass', 700, 3, 0.03); // tuşun dibe vuruşu
      t += 0.09 + rnd() * 0.09;
    }
    t += 0.5 + rnd() * 1.3;
  }

  // --- çan: 9 vuruş ---
  const bell = bus(0.9);
  bellTimes().forEach((s, i) => {
    const at = t0 + s,
      k = strikeGain(i),
      f0 = hz(BELL.note) * 2 ** (((rnd() * 2 - 1) * 3) / 1200);
    for (const [r, a, dec] of BELL_PARTIALS) {
      const d = dec * (0.85 + 0.3 * k);
      osc(env(bell, at, a * 0.2 * k, 0.004, d), 'sine', f0 * r, at, at + d + 0.1);
      // ağır, metalik titreşim: alttaki kısmilerde hafif vuruşlu ikiz
      if (r <= 2) osc(env(bell, at, a * 0.07 * k, 0.004, d * 0.8), 'sine', f0 * r + 0.6, at, at + d + 0.1);
    }
    burst(bell, at, 0.03, 'bandpass', 1900, 0.9, 0.35 * k); // tokmak vuruşu
    osc(env(bell, at, 0.12 * k, 0.003, 0.22), 'sine', 70, at, at + 0.35);
  });
  // 9. vuruş: göğüste hissedilen alçak gümbürtü
  {
    const at = riff0,
      o = osc(env(bell, at, 0.3, 0.01, 1.4), 'sine', 58, at, at + 1.5);
    o.frequency.exponentialRampToValueAtTime(38, at + 1.4);
  }

  // --- riff: distorsiyonlu power chord'lar ---
  const gtr = bus(0.18),
    curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(7 * ((i / (curve.length - 1)) * 2 - 1));
  const b = beat();
  for (const nt of RIFF.notes) {
    const at = riff0 + nt.at * b,
      last = nt === RIFF.notes[RIFF.notes.length - 1],
      len = nt.len * b,
      mute = 'mute' in nt && nt.mute;
    const pre = ac.createGain(),
      sh = ac.createWaveShaper(),
      hp = ac.createBiquadFilter(),
      cab = ac.createBiquadFilter(),
      g = ac.createGain();
    pre.gain.value = 0.32;
    sh.curve = curve;
    sh.oversample = '4x';
    hp.type = 'highpass';
    hp.frequency.value = 70;
    cab.type = 'lowpass';
    cab.frequency.value = mute ? 1300 : 3000;
    cab.Q.value = 0.8;
    const v = 0.22,
      rel = last ? len + 0.25 : len;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v, at + 0.008);
    if (mute) g.gain.exponentialRampToValueAtTime(0.0001, at + len * 0.9);
    else {
      g.gain.setTargetAtTime(v * 0.6, at + 0.05, last ? 0.9 : 0.4); // ağır sustain
      g.gain.setValueAtTime(v * (last ? 0.35 : 0.5), at + rel - 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, at + rel);
    }
    pre.connect(sh).connect(hp).connect(cab).connect(g).connect(gtr);
    // kök + beşli + oktav; her tel iki hafif akort farkıyla (çift kanal gitar)
    for (const iv of [0, 7, 12])
      for (const det of [-6, 5]) {
        const o = osc(pre, 'sawtooth', hz(nt.root + iv), at, at + rel + 0.05);
        o.detune.value = det + (rnd() * 2 - 1) * 2;
      }
    burst(gtr, at, 0.02, 'highpass', 3000, 0.7, 0.05); // pena
    // ağır davul: her akorda alçak vuruş
    const kick = osc(env(gtr, at, mute ? 0.25 : 0.5, 0.003, 0.3), 'sine', 95, at, at + 0.4);
    kick.frequency.exponentialRampToValueAtTime(42, at + 0.25);
  }
  // riff girişinde zil: geniş, uzun sönen tiz gürültü
  burst(gtr, riff0, 1.8, 'highpass', 5200, 0.5, 0.09);

  return { out, srcs, handoff: hand, end: t0 + endAt() };
}
