/**
 * Ulti hazır göstergesi: saf durum makinesi (Faz C; UX `docs/ux/faz-cd-ulti-promo.md` §2.3–2.4, K7/K8).
 *
 * Girdi her kare: çubuk yüzdesi, hazır mı, otomatik ulti mi, overlay (terfi/mola/ara sahne/boss intro) açık mı,
 * boss intro / ağır çekim sürüyor mu, `dt` (oyun saati, sn). Çıktı: görünüm durumu + olaylar.
 *
 * - DOLUYOR (`fill`) %0–74, YAKLAŞIYOR (`near`) %75–99, HAZIR (`ready`) ilk 3 sn (nabız), SAKİN (`calm`) sonrası,
 *   HATIRLAT (`remind`) 1 sn.
 * - Hatırlatma hazırda 20·k sn'de (k = 1, 2, 3), 3.'den sonra susar; basınca ya da çubuk boşalınca iptal.
 * - Sayaç oyun saatiyle işler: overlay açıkken durur, kapanınca kaldığı yerden sürer.
 * - Boss intro / ağır çekim sırasında düşen hatırlatma +3 sn ertelenir (sürdükçe yine).
 * - Otomatik ulti açıkken hazır olayı ve hatırlatma yok (anında patlar); düğme soluk görünür (`ultiButtonLook`).
 */
export const ULTI_READY = {
  /** YAKLAŞIYOR eşiği (%) */
  near: 75,
  /** hazır nabzı süresi (sn) */
  pulse: 3,
  /** hatırlatma aralığı (sn) */
  every: 20,
  /** en çok hatırlatma */
  max: 3,
  /** boss intro'da erteleme (sn) */
  bossDelay: 3,
  /** hatırlatma görünümü (sn) */
  remindT: 1,
} as const;

export type UltiVisual = 'fill' | 'near' | 'ready' | 'calm' | 'remind';
export type UltiEvent = { k: 'ready' } | { k: 'remind'; n: number };

export interface UltiReadyIn {
  /** çubuk 0–100 */
  pct: number;
  ready: boolean;
  /** otomatik ulti açık */
  auto: boolean;
  /** terfi / mola / ara sahne / boss intro overlay'i: sayaç durur */
  overlay: boolean;
  /** boss intro ya da ağır çekim: hatırlatma ertelenir */
  bossIntro: boolean;
  /** oyun saati (sn) */
  dt: number;
}

export class UltiReady {
  visual: UltiVisual = 'fill';
  /** hazır kalınan oyun süresi (sn) */
  readyT = 0;
  /** yapılan hatırlatma sayısı */
  reminded = 0;
  /** sıradaki hatırlatmanın readyT değeri */
  next: number = ULTI_READY.every;
  private was = false;
  private remindLeft = 0;
  private cancelled = false;

  update(i: UltiReadyIn): UltiEvent[] {
    const ev: UltiEvent[] = [];
    const dt = Number.isFinite(i.dt) && i.dt > 0 ? i.dt : 0,
      pct = Number.isFinite(i.pct) ? i.pct : 0;
    if (!i.ready) {
      this.was = false;
      this.reset();
      this.visual = pct >= ULTI_READY.near ? 'near' : 'fill';
      return ev;
    }
    if (i.auto) {
      // anında patlar: olay yok, sakin dolu görünüm (düğme soluk, süssüz: ultiButtonLook)
      this.was = true;
      this.cancelled = true;
      this.visual = 'calm';
      return ev;
    }
    if (!this.was) {
      this.was = true;
      this.reset();
      ev.push({ k: 'ready' });
    }
    if (!i.overlay) {
      this.readyT += dt;
      if (this.remindLeft > 0) this.remindLeft = Math.max(0, this.remindLeft - dt);
      if (!this.cancelled && this.reminded < ULTI_READY.max && this.readyT >= this.next) {
        if (i.bossIntro) this.next = this.readyT + ULTI_READY.bossDelay;
        else {
          this.reminded++;
          this.next += ULTI_READY.every;
          // bir önceki erteleme sırayı kaydırdıysa aralık yine en az `every`
          if (this.next < this.readyT + ULTI_READY.every) this.next = this.readyT + ULTI_READY.every;
          this.remindLeft = ULTI_READY.remindT;
          ev.push({ k: 'remind', n: this.reminded });
        }
      }
    }
    this.visual = this.remindLeft > 0 ? 'remind' : this.readyT < ULTI_READY.pulse ? 'ready' : 'calm';
    return ev;
  }
  /** Oyuncu bastı: hatırlatmalar iptal (ulti patladıysa `ready` zaten düşer). */
  press() {
    this.cancelled = true;
    this.remindLeft = 0;
  }
  private reset() {
    this.readyT = 0;
    this.reminded = 0;
    this.next = ULTI_READY.every;
    this.remindLeft = 0;
    this.cancelled = false;
  }
}

/**
 * F6R: ulti düğmesinin görünüşü (saf). Otomatik ulti açıkken düğme GİZLENMEZ (Cenk 2026-12-10 "pc de ulti nere
 * gitti": PC'de çubuk satırı yok, gizli düğme "ulti yok" gibi görünüyordu; CEO kararı: soluk göster). Otomatikte
 * soluk (`ULTI_AUTO_ALPHA`), adın yerinde "OTO", hazır süsü (alev/nabız/cyan) yok; dolum halkası okunur, basış
 * hazırsa elle patlatır. Gizli yalnız overlay'de (kart/mola/ara sahne/boss girişi/eğitim/mesai sonu).
 */
export const ULTI_AUTO_ALPHA = 0.55;
export interface UltiButtonIn {
  auto: boolean;
  ready: boolean;
  /** ulti şu an etkin */
  on: boolean;
  /** kart/mola/ara sahne/boss girişi/eğitim/mesai sonu */
  overlay: boolean;
}
export interface UltiButtonLook {
  show: boolean;
  alpha: number;
  /** düğme altındaki yazı: ulti adı, "HAZIR" ya da "OTO" */
  label: 'name' | 'HAZIR' | 'OTO';
  /** hazır süsü (alev, nabız, cyan halka, dış hale): yalnız elle modda */
  lit: boolean;
}
export function ultiButtonLook(i: UltiButtonIn): UltiButtonLook {
  const auto = i.auto && !i.on;
  return {
    show: !i.overlay,
    alpha: auto ? ULTI_AUTO_ALPHA : 1,
    label: i.on ? 'name' : i.auto ? 'OTO' : i.ready ? 'HAZIR' : 'name',
    lit: i.ready && !i.on && !i.auto,
  };
}
