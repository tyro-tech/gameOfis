import { Audio } from './audio';
import { scheduleOpening, type OpeningVoice } from './opening-bell-synth';

/**
 * T32 Survivor 09:00 açılış müziği (sentez `opening-bell-synth.ts`): Survivor (Mülakat dahil) run'ının başında bir
 * kez çalar, bitince oyunun normal müziği (`Audio.music`) devralır. Ses kozmetik (Math.random serbest), simülasyona
 * dokunmaz. Kanal: `Audio.ambient()` müzik kanalı (Ayarlar müzik düzeyi geçerli); test/sessiz kipte, ses kapalıyken ya
 * da bağlam çalışmıyorken null → hiç düğüm kurulmaz.
 */

export interface BellGate {
  mode: string;
  /** yarıda bırakılan run'dan devam: 09:00 değil, çalmaz */
  resume?: boolean;
  /** headless elle adım */
  manual: boolean;
  /** `?test` / `?silent` */
  silent: boolean;
  muted: boolean;
}

/** Açılış müziği bu run'da çalsın mı: yalnız Survivor (Mülakat dahil), 09:00'dan başlayan, sesli run. Saf. */
export function bellOn(g: BellGate): boolean {
  return g.mode === 'survivor' && !g.resume && !g.manual && !g.silent && !g.muted;
}

/** bağlam ilk karede hazır değilse (ör. iOS gecikmesi) bu kadar gerçek sn bekler, sonra normal müziğe bırakır */
export const BELL_WAIT = 1;

export interface BellState {
  /** mesai sürüyor (mola, ara sahne, ölüm, bitiş yok) */
  playing: boolean;
  boss: boolean;
  /** terfi kartı açık: müzik kısık */
  choosing: boolean;
}

export class OpeningBell {
  private v: OpeningVoice | null = null;
  private done = false;
  private waited = 0;
  private duck = 1;

  /** ses düğümleri kurulu (test) */
  get on() {
    return !!this.v;
  }
  /** açılış bitti ya da kesildi; bir daha çalmaz */
  get over() {
    return this.done;
  }

  /**
   * Her kare (`dt` gerçek sn). Döner: açılış sürüyor mu (true iken oyunun normal müziği bekler). Mola/ara sahne/ölüm,
   * boss ya da ses kapatma açılışı keser (kısa sönme) ve normal müziğe bırakır.
   */
  tick(st: BellState, dt: number): boolean {
    if (this.done) return false;
    if (!st.playing || st.boss || Audio.muted) {
      this.stop(0.35);
      return false;
    }
    if (!this.v) {
      const a = Audio.ambient();
      if (!a) {
        this.waited += Number.isFinite(dt) ? Math.max(0, dt) : 0;
        if (this.waited >= BELL_WAIT) this.done = true;
        return !this.done;
      }
      try {
        this.v = scheduleOpening(a.ac, a.mus, a.ac.currentTime + 0.05, Math.random);
      } catch {
        this.done = true; // bağlam kapanıyor: ses kozmetik, oyun sürer
        return false;
      }
    }
    const v = this.v,
      now = v.out.context.currentTime;
    const q = st.choosing ? 0.4 : 1;
    if (q !== this.duck) {
      this.duck = q;
      v.out.gain.setTargetAtTime(q, now, 0.08);
    }
    if (now >= v.handoff) {
      this.done = true; // son akor yankısıyla kendi söner; düğümler kendiliğinden durur
      return false;
    }
    return true;
  }

  /** açılışı `sec` içinde söndür, planlanmış kaynakları durdur; bir daha çalmaz */
  stop(sec = 0.35) {
    this.done = true;
    const v = this.v;
    this.v = null;
    if (!v) return;
    const now = v.out.context.currentTime;
    try {
      v.out.gain.cancelScheduledValues(now);
      v.out.gain.setValueAtTime(v.out.gain.value, now);
      v.out.gain.linearRampToValueAtTime(0, now + sec);
      for (const s of v.srcs) {
        try {
          s.stop(now + sec + 0.05);
        } catch {
          /* zaten durdu */
        }
      }
    } catch {
      /* bağlam kapanıyor */
    }
    setTimeout(() => v.out.disconnect(), sec * 1000 + 200);
  }
}
