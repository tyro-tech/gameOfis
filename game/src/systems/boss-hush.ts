import { BAL, type Balance } from './balance';
import { inBossCalm } from './card-pace';

/**
 * T21 boss susturması (Cenk 2026-12-17: "savaş sırasında bildirim gelmemeli zaten, onun can barı daha önemli"; CEO
 * kararı, tempo kuralı: boss sonrası boşluk yok, kartlar üst üste zincir yapmasın). Saf: Phaser yok; `GameScene`
 * gün olaylarını ve bildirim kartlarını buradan geçirir, `UIScene.showBanner` kartı göstermeden önce sorar.
 *
 * - Boss sahadayken (ayakta, `seg` hariç) yeni gün olayı başlamaz, bildirim kartı çıkmaz: ikisi de **tutulur**.
 *   Oyun etkisi olan olay (halka, fırtına, hediye, onay zinciri, Murat Bey) da boss sırasında hiç başlamaz.
 * - Tutulan tek yuvadır: yeni gelen eskisini düşürür (bekleyenlerden yalnız en yenisi kalır; olaysa etkisiyle düşer).
 * - Boss düşünce bekleyen hemen çıkmaz: T40 sakin payı (`pace.card.bossCalm`, `card-pace.ts inBossCalm`) son boss'un
 *   düşüşünden sayılır; o sürede gelen de tutulur. Pay bitip seçim ekranı (terfi, ara sahne, boss girişi, mola)
 *   kapalıyken bekleyen tek olay/kart çıkar.
 * - Boss ve gün sonu olayı ertelenmez (günün temposu onlar). Boss akışı kartı (boss kalktı, kazandın, Kilitçioğlu
 *   toplantıya girdi) bayattır: boss ayaktayken düşer, boss yokken hemen çıkar (boss'un kendi kapanışı).
 * - Konuşma balonları bildirim değildir; buraya girmez.
 */

/** Kapının o anki girdisi. */
export interface HushNow {
  /** sahada ayakta boss var mı (`seg` hariç; UIScene boss çubuğuyla aynı küme) */
  bossOn: boolean;
  /** son boss'un düşmesinden beri geçen gerçek sn (hiç düşmediyse çok büyük) */
  since: number;
  /** seçim ekranı açık: terfi kartı, ara sahne, boss girişi, mola */
  busy: boolean;
}
/** `event`: ertelenebilir gün olayı; `notice`: bildirim kartı; `bossFlow`: boss akışı kartı; `pass`: hiç ertelenmez */
export type HushKind = 'event' | 'notice' | 'bossFlow' | 'pass';
/** `run`: şimdi; `hold`: tut (yuvadaki eskisi düşer); `drop`: düşür */
export type Verdict = 'run' | 'hold' | 'drop';

/** Ayakta boss (öldü/kalktı değil, Hayro sırasının halkası değil). */
export const bossUp = (bosses: readonly { dead?: boolean; seg?: boolean }[]) =>
  bosses.some((b) => !b.dead && !b.seg);

/** Kapı kapalı mı: boss ayakta ya da son boss'un düşüşünden sonraki sakin payı sürüyor. */
export const hushed = (s: Pick<HushNow, 'bossOn' | 'since'>, b: Balance = BAL) =>
  s.bossOn || inBossCalm(s.since, b);

/** Gün olayının türü: boss ve gün sonu hiç ertelenmez; gerisi (kart, halka, fırtına, hediye, onay, Murat) ertelenir. */
export const eventKind = (ev: { do: string }): HushKind =>
  ev.do === 'boss' || ev.do === 'end' ? 'pass' : 'event';

/** Bildirim kartının türü: boss akışı kartı (`boss` bayrağı) ya da sıradan kart (tehlike ve sistem satırı dahil). */
export const noticeKind = (m: { boss?: boolean }): HushKind => (m.boss ? 'bossFlow' : 'notice');

/** Gelen olay/kart için karar. */
export function hushVerdict(kind: HushKind, s: Pick<HushNow, 'bossOn' | 'since'>, b: Balance = BAL): Verdict {
  if (kind === 'pass') return 'run';
  if (kind === 'bossFlow') return s.bossOn ? 'drop' : 'run';
  return hushed(s, b) ? 'hold' : 'run';
}

export type Held<E, N> = { k: 'event'; v: E } | { k: 'notice'; v: N };

/** Tek yuvalı bekleme: en yenisi kalır; kapı açık ve ekran yokken bir kez bırakılır. */
export class BossHush<E, N> {
  private item: Held<E, N> | null = null;
  /** düşen (yerine yenisi gelen ya da boss gelince silinen) sayısı; testler ve ölçüm okur */
  dropped = 0;
  get held(): Held<E, N> | null {
    return this.item;
  }
  hold(h: Held<E, N>) {
    if (this.item) this.dropped++;
    this.item = h;
  }
  /** Bekleyen çıkabilir mi: kapı açık ve ekran yok. Çıkarsa yuva boşalır. */
  release(s: HushNow, b: Balance = BAL): Held<E, N> | null {
    if (!this.item || hushed(s, b) || s.busy) return null;
    const h = this.item;
    this.item = null;
    return h;
  }
  clear() {
    this.item = null;
  }
}
