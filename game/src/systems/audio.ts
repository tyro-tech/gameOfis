import type Phaser from 'phaser';

/**
 * Ses — prototipteki tone()/sfx()/musTick() birebir: dosya yok, her şey Web Audio osilatörü.
 * Phaser'ın WebAudio bağlamını kullanır (iOS'ta ilk dokunuşta Phaser açar). Ses kozmetiktir:
 * simülasyonu etkilemez, bu yüzden buradaki Math.random (perde/gürültü) determinizmi bozmaz.
 */
export type Sfx =
  | 'hit'
  | 'pick'
  | 'hurt'
  | 'boom'
  | 'swing'
  | 'lvl'
  | 'evo'
  | 'boss'
  | 'pickup'
  | 'zap'
  | 'laser'
  | 'win'
  | 'lose';

/** Müzik için oyunun anlık durumu (GameScene her karede verir). */
export interface MusicState {
  /** müzik çalsın mı (mesai sürüyor, duraklatma/ara sahne yok) */
  playing: boolean;
  boss: boolean;
  /** terfi kartları açık: müzik kısık */
  choosing: boolean;
  /** 17:55 Müdürü saati durduruyor: tik sesi */
  hold: boolean;
  /** oyun saati (sn): 150'den sonra hi-hat girer */
  t: number;
  tutorial: boolean;
}

const LIMIT: Partial<Record<Sfx, number>> = {
  zap: 0.1,
  laser: 0.15,
  hit: 0.06,
  pick: 0.035,
  hurt: 0.3,
  boom: 0.08,
  pickup: 0.1,
  swing: 0.12,
};
const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const BASS = [45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 40, 40, 47, 40];
const LEAD = [69, 0, 72, 0, 76, 0, 74, 72, 71, 0, 0, 67, 69, 0, 0, 0];
const LEAD2 = [76, 0, 74, 72, 71, 0, 72, 74, 76, 0, 79, 0, 76, 0, 0, 0];
const LEADB = [69, 72, 76, 72, 69, 72, 76, 79, 68, 71, 76, 71, 68, 71, 76, 80];

class AudioEngine {
  private ac: AudioContext | null = null;
  private last: Partial<Record<Sfx, number>> = {};
  private pc = 0;
  private noise: AudioBuffer | null = null;
  private next = 0;
  private step = 0;
  /** çalınan efekt sayıları (test/istatistik) */
  played: Partial<Record<Sfx | 'note', number>> = {};

  get muted(): boolean {
    try {
      return localStorage.getItem('of_mute') === '1';
    } catch {
      return false;
    }
  }
  set muted(v: boolean) {
    try {
      localStorage.setItem('of_mute', v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  }

  /** Phaser'ın ses bağlamını bağla (Boot'ta bir kez). */
  attach(game: Phaser.Game) {
    const sm = game.sound as Phaser.Sound.BaseSoundManager & { context?: AudioContext };
    this.ac = sm.context ?? null;
    // iOS sesi ancak bir kullanıcı dokunuşundan sonra açar: her dokunuşta (gerekirse) sesi uyandır
    const wake = () => {
      if (this.ac && this.ac.state !== 'running' && !this.muted && !document.hidden)
        void this.ac.resume().catch(() => {});
    };
    document.addEventListener('pointerdown', wake, { passive: true });
    document.addEventListener('touchend', wake, { passive: true });
    // uygulama arka plana geçince (ana ekran, kilit, başka uygulama) ses tamamen kesilsin; dönünce devam
    document.addEventListener('visibilitychange', () => {
      if (!this.ac) return;
      if (document.hidden) void this.ac.suspend().catch(() => {});
      else if (!this.muted) void this.ac.resume().catch(() => {});
    });
  }
  private ready() {
    if (!this.ac || this.muted) return false;
    // iOS: 'suspended' (dokunuştan önce) ya da 'interrupted' (arama, Siri, alarm sonrası) → yeniden başlat
    if (this.ac.state !== 'running' && !document.hidden) void this.ac.resume().catch(() => {});
    return this.ac.state === 'running';
  }

  private tone(f: number, t0: number, d: number, type: OscillatorType, v: number, f2?: number) {
    const ac = this.ac!,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + d + 0.02);
  }

  sfx(n: Sfx) {
    if (!this.ready()) return;
    const now = this.ac!.currentTime,
      lim = LIMIT[n];
    if (lim) {
      if (now - (this.last[n] ?? 0) < lim) return;
      this.last[n] = now;
    }
    this.played[n] = (this.played[n] ?? 0) + 1;
    const T = this.tone.bind(this);
    switch (n) {
      case 'hit':
        T(220 + Math.random() * 80, now, 0.05, 'square', 0.02, 110);
        break;
      case 'pick':
        this.pc = (this.pc + 1) % 14;
        T(660 + this.pc * 45, now, 0.06, 'sine', 0.04);
        break;
      case 'hurt':
        T(160, now, 0.18, 'sawtooth', 0.045, 70);
        break;
      case 'boom':
        T(120, now, 0.22, 'triangle', 0.08, 40);
        break;
      case 'swing':
        T(500, now, 0.08, 'triangle', 0.04, 180);
        break;
      case 'lvl':
        [523, 659, 784, 1047].forEach((f, i) => T(f, now + i * 0.07, 0.16, 'triangle', 0.07));
        break;
      case 'evo':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => T(f, now + i * 0.08, 0.25, 'triangle', 0.08));
        break;
      case 'boss':
        T(98, now, 0.6, 'sawtooth', 0.05, 65);
        T(147, now, 0.6, 'sawtooth', 0.035, 98);
        break;
      case 'pickup':
        T(880, now, 0.12, 'sine', 0.07, 1320);
        break;
      case 'zap':
        T(1200, now, 0.07, 'square', 0.025, 300);
        T(900, now + 0.04, 0.06, 'square', 0.02, 240);
        break;
      case 'laser':
        T(1800, now, 0.25, 'sine', 0.025, 1500);
        break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, now + i * 0.1, 0.3, 'triangle', 0.08));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => T(f, now + i * 0.14, 0.3, 'triangle', 0.07));
        break;
    }
  }

  private hat(t: number, v: number) {
    const ac = this.ac!;
    if (!this.noise) {
      const b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    }
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = this.noise;
    f.type = 'highpass';
    f.frequency.value = 7000;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    s.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    s.start(t);
    s.stop(t + 0.05);
  }

  /**
   * Prosedürel chiptune ("asansör müziği, bozulmuş"): 16 adımlık bas + melodi, 4 ölçüde bir değişir.
   * Boss varken hızlanır (adım 0,268 → 0,2 sn), kare dalga ve bas davul; kartlar açıkken %40 ses;
   * 10:30'dan sonra hi-hat; 17:55'te saat dururken tik. 0,3 sn ileriyi planlar.
   */
  music(st: MusicState) {
    if (!st.playing || !this.ready()) {
      this.next = 0;
      return;
    }
    const ac = this.ac!,
      boss = st.boss,
      spb = boss ? 0.2 : 0.268,
      now = ac.currentTime;
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.3) {
      const i = this.step % 16,
        bar = Math.floor(this.step / 16) % 4,
        t = this.next,
        q = st.choosing ? 0.4 : 1;
      this.tone(
        NOTE(BASS[i] - (bar === 3 && !boss ? 2 : 0)),
        t,
        spb * 0.85,
        boss ? 'square' : 'triangle',
        (boss ? 0.028 : 0.045) * q,
      );
      const L = boss ? LEADB[i] : (bar % 2 ? LEAD2 : LEAD)[i];
      if (L) this.tone(NOTE(L), t, spb * (boss ? 0.5 : 0.75), 'square', (boss ? 0.014 : 0.016) * q);
      if (st.t > 150 || boss || st.tutorial) this.hat(t, (i % 2 ? 0.01 : 0.018) * q);
      if (boss && i % 4 === 0) this.tone(70, t, 0.12, 'sine', 0.07 * q, 40);
      if (st.hold && i % 8 === 0) this.tone(NOTE(81), t, 0.05, 'square', 0.02);
      this.played.note = (this.played.note ?? 0) + 1;
      this.next += spb;
      this.step++;
    }
  }
}

export const Audio = new AudioEngine();
