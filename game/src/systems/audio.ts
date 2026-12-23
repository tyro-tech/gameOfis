import type Phaser from 'phaser';
import { pickStep } from './feel';
import {
  GESTURES,
  enqueue,
  fresh,
  sessionType,
  wakeAction,
  type CtxState,
  type WakeAction,
} from './audio-wake';
import { Score } from './score';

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
  | 'lose'
  /** damga: terfi kartı "ONAY", evrim töreni "ONAYLANDI" (dosyası yoksa osilatör) */
  | 'stamp'
  /** F6W gram altın toplandı: kısa iki tonlu "çın" (dosyası yoksa osilatör) */
  | 'gold';

/** Efekt seçenekleri. `vary`: ± sent rastgele perde (vuruşlar tek düze çalmasın; kozmetik, Math.random serbest). */
export interface SfxOpts {
  vary?: number;
}
/** ± `vary` sent içinde rastgele perde (r ∈ [0,1)). Saf; birim testli. */
export function varyCents(vary: number, r: number) {
  return Math.round((r * 2 - 1) * vary);
}

/** Müzik için oyunun anlık durumu (GameScene her karede verir). */
export interface MusicState {
  /** müzik çalsın mı (mesai sürüyor, duraklatma/ara sahne yok) */
  playing: boolean;
  boss: boolean;
  /** terfi kartları açık: müzik kısık */
  choosing: boolean;
  /** Kilitçioğlu saati durduruyor: tik sesi */
  hold: boolean;
  /** oyun saati (sn): 150'den sonra hi-hat girer (yedek osilatör müziği) */
  t: number;
  tutorial: boolean;
  /** can oranı 0–1 ve yaşayan düşman sayısı: katmanlı müzik (systems/score.ts) */
  hp?: number;
  foes?: number;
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
  stamp: 0.08,
  gold: 0.08,
};
/**
 * Ses dosyaları: `src/assets/audio/<ad>.{wav,mp3,m4a,ogg}` varsa o çalınır, yoksa aşağıdaki osilatör sesi.
 * Dosya adı = Sfx adı; menü müziği `mus_title`. Mesai müziği dosya değil (systems/score.ts): eski `mus_shift` ve
 * `mus_boss` yalnız promo/ için repoda durur, oyun paketine girmez. Kaynak ve lisanslar: assets/audio/SOURCES.md;
 * ElevenLabs ile üretilecekler için istemler: tools/audio-prompts.json.
 */
const FILES = import.meta.glob(
  ['../assets/audio/*.{mp3,m4a,ogg,wav}', '!../assets/audio/mus_{shift,boss}.mp3'],
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
) as Record<string, string>;
export const AUDIO_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(FILES).map(([k, url]) => [k.replace(/^.*\/|\.\w+$/g, ''), url]),
);
/** Dosyalı efektlerin ses düzeyi: sık çalanlar (vuruş, puan, zap) kısık, nadir olanlar (terfi, kazan/kaybet) açık. */
const VOL: Partial<Record<Sfx, number>> = {
  hit: 0.25,
  pick: 0.3,
  zap: 0.18,
  laser: 0.3,
  swing: 0.3,
  boom: 0.4,
  hurt: 0.6,
  win: 0.7,
  lose: 0.7,
};
const MUSIC_VOL = 0.35;
const readVol = (k: string, def: number) => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? def : Math.max(0, Math.min(1, +v || 0));
  } catch {
    return def;
  }
};
const writeVol = (k: string, v: number) => {
  try {
    localStorage.setItem(k, String(Math.max(0, Math.min(1, v))));
  } catch {
    /* özel mod */
  }
};
type Track = 'title';

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const BASS = [45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 40, 40, 47, 40];
const LEAD = [69, 0, 72, 0, 76, 0, 74, 72, 71, 0, 0, 67, 69, 0, 0, 0];
const LEAD2 = [76, 0, 74, 72, 71, 0, 72, 74, 76, 0, 79, 0, 76, 0, 0, 0];
const LEADB = [69, 72, 76, 72, 69, 72, 76, 79, 68, 71, 76, 71, 68, 71, 76, 80];

class AudioEngine {
  private ac: AudioContext | null = null;
  /** tüm osilatör sesleri buradan geçer; test modunda (?test / ?silent) kazanç 0: testler Mac'ten ses çalmaz */
  private master: GainNode | null = null;
  /** müzik ve efekt kanalları (ikisi de master'a bağlı; ses düzeyi ayarları buradan) */
  private musBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  /** oyun içi ses masası (systems/sound.ts, score.ts): iki kanal + hafif sıkıştırıcı, kalabalıkta patlamaz */
  private deskMus: GainNode | null = null;
  private deskSfx: GainNode | null = null;
  private score = new Score();
  /** osilatör sesinin gideceği kanal: music() çalarken müzik, yoksa efekt */
  private bus: GainNode | null = null;
  private musQ = 1;
  readonly silent = typeof location !== 'undefined' && /[?&](test|silent)\b/.test(location.search);
  private game: Phaser.Game | null = null;
  private track: { name: Track; snd: Phaser.Sound.BaseSound } | null = null;
  private last: Partial<Record<Sfx, number>> = {};
  private pc = 0;
  /** son puan toplama (AudioContext sn): art arda toplamada perde yükselir, ara verince baştan (systems/feel.ts) */
  private pcAt = -1;
  private noise: AudioBuffer | null = null;
  private next = 0;
  private step = 0;
  /** çalınan efekt sayıları (test/istatistik) */
  played: Record<string, number> = {};

  /** Müzik düzeyi 0–1 (Ayarlar: 5 adım), `of_vol_mus`; varsayılan 0,8. */
  get musicVol(): number {
    return readVol('of_vol_mus', 0.8);
  }
  set musicVol(v: number) {
    writeVol('of_vol_mus', v);
    this.applyVol();
  }
  /** Efekt düzeyi 0–1 (Ayarlar: 5 adım), `of_vol_sfx`; varsayılan 1. */
  get sfxVol(): number {
    return readVol('of_vol_sfx', 1);
  }
  set sfxVol(v: number) {
    writeVol('of_vol_sfx', v);
    this.applyVol();
  }
  /**
   * Ayar düzeyi → gerçek kazanç: kare eğrisi (Cenk 2026-12-01: "ses 1. kademede daha az olmalı"). Kulak sesi
   * logaritmik duyar; doğrusal 0,2 hâlâ yüksek geliyordu. 1. kademe 0,04 (≈ −28 dB), 3. kademe 0,36, 5. kademe 1.
   */
  private get musG() {
    return this.musicVol ** 2;
  }
  private get sfxG() {
    return this.sfxVol ** 2;
  }
  /** Kanal kazançlarını ve çalan dosyalı müziği ayara getir. */
  private applyVol() {
    if (this.musBus) this.musBus.gain.value = this.musG;
    if (this.sfxBus) this.sfxBus.gain.value = this.sfxG;
    if (this.deskMus) this.deskMus.gain.value = this.musG;
    if (this.deskSfx) this.deskSfx.gain.value = this.sfxG;
    if (this.track)
      (this.track.snd as Phaser.Sound.WebAudioSound).setVolume(MUSIC_VOL * this.musQ * this.musG);
  }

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
    this.applySession();
    if (!v) this.wake(); // ses açma düğmesi bir dokunuş: bağlamı hemen uyandır
  }

  /**
   * iOS ses oturumu (Safari 16.4+ `navigator.audioSession`): ayarlanmazsa Zil/Sessiz anahtarı Web Audio'yu susturur
   * ("ses açık ama gelmiyor"). Ses açıkken 'playback', kapalıyken 'ambient' (kullanıcının müziğini kesmesin).
   */
  private applySession() {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (!nav.audioSession) return;
    try {
      nav.audioSession.type = sessionType(this.muted, this.silent);
    } catch {
      /* eski WebKit: tür yazılamıyor */
    }
  }

  /**
   * Ses dosyalarını arka planda yükle: efektler (~0,5 MB) + müzik (Personel Dosyası ve Game açılınca; yüklü olanı
   * atlar). Açılışta (Boot, kapak) yüklenmez: decode ilk açılışı yavaşlatmasın (Cenk 2026-12-02). Dosyası henüz
   * gelmemiş efekt osilatör sesine düşer.
   */
  loadMusic(scene: Phaser.Scene) {
    let n = 0;
    // önce efektler (kısa, oyunda hemen lazım), sonra müzik
    const names = Object.keys(AUDIO_FILES).sort((a, b) => +a.startsWith('mus_') - +b.startsWith('mus_'));
    for (const name of names)
      if (!this.has(name)) {
        scene.load.audio(`au_${name}`, AUDIO_FILES[name]);
        n++;
      }
    if (n) scene.load.start();
    // mesai müziğinin katmanları menüde, arkada basılır (bir kez); test/sessiz kipte hiç
    if (this.ac && !this.silent) void this.score.prepare(this.ac);
  }
  private has(name: string) {
    return !!this.game?.cache.audio.exists(`au_${name}`);
  }

  /** Phaser'ın ses bağlamını bağla (Boot'ta bir kez). */
  attach(game: Phaser.Game) {
    this.game = game;
    if (this.silent) game.sound.setMute(true); // dosyalı efekt ve müzik de sessiz (Cenk: test ederken ses yok)
    const sm = game.sound as Phaser.Sound.BaseSoundManager & { context?: AudioContext };
    this.ac = sm.context ?? null;
    if (this.ac) {
      this.master = this.ac.createGain();
      this.master.gain.value = this.silent ? 0 : 1;
      this.master.connect(this.ac.destination);
      this.musBus = this.ac.createGain();
      this.sfxBus = this.ac.createGain();
      this.musBus.connect(this.master);
      this.sfxBus.connect(this.master);
      const desk = this.ac.createGain(),
        comp = this.ac.createDynamicsCompressor();
      desk.gain.value = 1.5;
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      desk.connect(comp);
      comp.connect(this.master);
      this.deskMus = this.ac.createGain();
      this.deskSfx = this.ac.createGain();
      this.deskMus.connect(desk);
      this.deskSfx.connect(desk);
      this.applyVol();
    }
    this.applySession();
    // tarayıcı (iOS) sesi ancak bir kullanıcı jestinden sonra açar: her dokunuşta / tuşta (gerekirse) sesi uyandır
    const touch = () => this.wake();
    for (const ev of GESTURES) document.addEventListener(ev, touch, { passive: true });
    // uygulama arka plana geçince (ana ekran, kilit, başka uygulama) ses tamamen kesilsin; dönünce devam.
    // iOS dönüşte dokunuşsuz resume'u çoğu zaman reddeder ya da 'running' deyip sessiz kalır: ilk dokunuşta tekme.
    const away = () => {
      this.stale = true;
      if (this.ac && this.ac.state !== 'closed') void this.ac.suspend().catch(() => {});
    };
    const back = () => {
      this.stale = true;
      if (!document.hidden && !this.muted) this.revive(true);
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? away() : back()));
    window.addEventListener('pagehide', away);
    window.addEventListener('pageshow', back);
  }

  /** arka plandan / bfcache'ten dönüldü; ilk dokunuşta bağlam tekmelenecek */
  private stale = false;
  /** uyku dönüşü resume beklerken düşen efektler (resume olunca taze olanlar çalınır) */
  private pending: { n: Sfx; at: number }[] = [];
  private resumeAt = -1e9;

  /** Kullanıcı dokunuşu (ya da ses açma): gerekirse bağlamı sürdür / tekmele. Döner: yapılan iş (test). */
  wake(): WakeAction {
    const ac = this.ac;
    if (!ac) return 'none';
    const act = wakeAction(ac.state as CtxState, {
      muted: this.muted,
      hidden: document.hidden,
      stale: this.stale,
    });
    if (act === 'none') return act;
    this.stale = false;
    // dokunuşun içinde, eşzamanlı: iOS resume'u ve sessiz örneği ancak kullanıcı jesti sırasında kabul eder
    if (act === 'kick') void ac.suspend().catch(() => {});
    this.revive(true);
    try {
      const b = ac.createBufferSource();
      b.buffer = ac.createBuffer(1, 1, ac.sampleRate); // 1 örneklik sessizlik: iOS çıkışını açar
      b.connect(ac.destination);
      b.start(0);
    } catch {
      /* bağlam kapanıyor */
    }
    return act;
  }
  /** resume dene (dokunuşsuz çağrılar seyreltilir); olunca bekleyen taze efektleri çal */
  private revive(force = false) {
    const ac = this.ac;
    if (!ac || ac.state === 'closed') return;
    const now = performance.now();
    if (!force && now - this.resumeAt < 250) return;
    this.resumeAt = now;
    void ac
      .resume()
      .then(() => this.flush())
      .catch(() => {});
  }
  private flush() {
    const q = fresh(this.pending, performance.now());
    this.pending = [];
    if (this.ac?.state === 'running') for (const n of q) this.sfx(n);
  }
  private ready() {
    if (!this.ac || this.muted) return false;
    // iOS: 'suspended' (dokunuştan önce) ya da 'interrupted' (arama, Siri, alarm sonrası) → yeniden başlat
    if (this.ac.state !== 'running' && !document.hidden) this.revive();
    return this.ac.state === 'running';
  }

  /**
   * Prosedürel ses için bağlam ve kanallar (systems/opening-bell.ts müzik, systems/cue.ts efekt; Ayarlar düzeyleri
   * geçerli). Test/sessiz kipte, ses kapalıyken ya
   * da bağlam henüz çalışmıyorken (ilk dokunuştan önce) null: hiç düğüm kurulmaz.
   */
  ambient(): { ac: AudioContext; mus: AudioNode; sfx: AudioNode } | null {
    if (this.silent || !this.ready() || !this.ac) return null;
    const out = this.master ?? this.ac.destination;
    return { ac: this.ac, mus: this.musBus ?? out, sfx: this.sfxBus ?? out };
  }

  /** Ses masası (sound.ts): `ambient` ile aynı kural, kanallar sıkıştırıcıdan geçer. */
  desk(): { ac: AudioContext; mus: AudioNode; sfx: AudioNode } | null {
    if (!this.deskMus || !this.deskSfx) return null;
    return this.ambient() && { ac: this.ac!, mus: this.deskMus, sfx: this.deskSfx };
  }
  /** Bağlam saati (sn); ses kapalı ya da bağlam uykudaysa null. Sessiz kipte yürür (karışım kuralı testte sayılır). */
  clock(): number | null {
    return this.ready() ? this.ac!.currentTime : null;
  }
  /** Mesai müziği kısa süre geri çekilsin (`k` düzeyi, `sec` sn). */
  duck(k: number, sec: number) {
    this.score.duck(k, sec);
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
    g.connect(this.bus ?? this.sfxBus ?? this.master ?? ac.destination);
    o.start(t0);
    o.stop(t0 + d + 0.02);
  }

  sfx(n: Sfx, o?: SfxOpts) {
    if (!this.ready()) {
      // uyku dönüşü ilk efekt düşmesin: resume olunca (≤300 ms içinde) çalınır
      if (this.ac && !this.muted && !document.hidden && this.ac.state !== 'closed')
        this.pending = enqueue(this.pending, n, performance.now());
      return;
    }
    const now = this.ac!.currentTime,
      lim = LIMIT[n];
    if (lim) {
      if (now - (this.last[n] ?? 0) < lim) return;
      this.last[n] = now;
    }
    this.played[n] = (this.played[n] ?? 0) + 1;
    if (n === 'pick') {
      this.pc = pickStep(this.pc, this.pcAt < 0 ? Infinity : (now - this.pcAt) * 1000);
      this.pcAt = now;
    }
    const cents = o?.vary ? varyCents(o.vary, Math.random()) : 0;
    if (this.has(n)) {
      // puan toplarken perde art arda yükselir (osilatör sesindeki gibi)
      this.game!.sound.play(`au_${n}`, {
        volume: (VOL[n] ?? 0.5) * this.sfxG,
        detune: (n === 'pick' ? this.pc * 70 : 0) + cents,
      });
      return;
    }
    const k = 2 ** (cents / 1200),
      T = (f: number, t0: number, d: number, type: OscillatorType, v: number, f2?: number) =>
        this.tone(f * k, t0, d, type, v, f2 && f2 * k);
    switch (n) {
      case 'hit':
        T(220 + Math.random() * 80, now, 0.05, 'square', 0.02, 110);
        break;
      case 'pick':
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
      case 'stamp':
        // tok "küt": kısa kare dalga düşüşü + alçak gövde
        T(180, now, 0.07, 'square', 0.05, 70);
        T(90, now, 0.14, 'triangle', 0.09, 45);
        break;
      case 'gold':
        // metal "çın": iki parlak sinüs, ikincisi biraz geç ve yüksek
        T(1568, now, 0.09, 'sine', 0.05);
        T(2093, now + 0.06, 0.16, 'sine', 0.045);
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
    g.connect(this.musBus ?? this.master ?? ac.destination);
    s.start(t);
    s.stop(t + 0.05);
  }

  /**
   * Mesai müziği (systems/score.ts): sahneye göre katman biner. Katmanlar hazır değilken susar; basılamadıysa (çok eski
   * tarayıcı) aşağıdaki osilatör chiptune'una düşer. 17:55'te saat dururken tik.
   */
  music(st: MusicState) {
    if (!st.playing || !this.ready()) {
      this.next = 0;
      this.track?.snd.pause();
      this.score.pause();
      return;
    }
    if (!this.score.failed) {
      this.played.note = (this.played.note ?? 0) + 1;
      const d = this.desk();
      if (d) {
        if (!this.score.ready) void this.score.prepare(d.ac);
        this.score.tick(d.ac, d.mus, {
          boss: st.boss,
          choosing: st.choosing,
          hp: st.hp ?? 1,
          foes: st.foes ?? 0,
        });
      }
      if (st.hold) this.tick(); // Kilitçioğlu: saat dururken tik
      return;
    }
    const ac = this.ac!,
      boss = st.boss,
      spb = boss ? 0.2 : 0.268,
      now = ac.currentTime;
    if (this.next < now) this.next = now + 0.05;
    this.bus = this.musBus; // osilatör müziği müzik kanalından (ses düzeyi ayarı)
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
    this.bus = null;
  }

  /** Dosyalı müzik: aynı parça sürer (duraklatılmışsa kaldığı yerden), farklıysa değişir. */
  loop(name: Track, q = 1) {
    const key = `au_mus_${name}`;
    if (!this.ready() || !this.has(`mus_${name}`)) return;
    const sm = this.game!.sound;
    if (this.track?.name !== name) {
      this.stopMusic();
      this.trimSilence(key);
      this.track = { name, snd: sm.add(key, { loop: true, volume: MUSIC_VOL }) };
      this.track.snd.play();
    } else if (this.track.snd.isPaused) this.track.snd.resume();
    else if (!this.track.snd.isPlaying) this.track.snd.play();
    this.musQ = q;
    (this.track.snd as Phaser.Sound.WebAudioSound).setVolume(MUSIC_VOL * q * this.musG);
    this.played.note = (this.played.note ?? 0) + 1;
  }
  /**
   * MP3 kodlayıcısı parçanın başına/sonuna birkaç on ms sessizlik ekler; döngüde "tık" ya da boşluk olur.
   * Çözülmüş tamponun baş ve sonundaki sessizliği (en çok 0,15 sn) bir kez kırp.
   */
  private trimmed = new Set<string>();
  private trimSilence(key: string) {
    if (this.trimmed.has(key)) return;
    this.trimmed.add(key);
    const cache = this.game!.cache.audio,
      buf = cache.get(key) as AudioBuffer | undefined;
    if (!this.ac || !buf || typeof buf.getChannelData !== 'function') return;
    const d = buf.getChannelData(0),
      max = Math.floor(buf.sampleRate * 0.15),
      quiet = (i: number) => Math.abs(d[i]) < 1e-3;
    let a = 0,
      b = d.length;
    while (a < max && quiet(a)) a++;
    while (d.length - b < max && b > a + 1 && quiet(b - 1)) b--;
    if (a === 0 && b === d.length) return;
    const out = this.ac.createBuffer(buf.numberOfChannels, b - a, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(a, b), c);
    cache.remove(key);
    cache.add(key, out);
  }
  stopMusic() {
    this.score.stop();
    this.track?.snd.destroy();
    this.track = null;
  }
  private tickAt = 0;
  private tick() {
    const now = this.ac!.currentTime;
    if (now - this.tickAt < 0.536) return;
    this.tickAt = now;
    this.tone(NOTE(81), now, 0.05, 'square', 0.02);
  }
}

export const Audio = new AudioEngine();
