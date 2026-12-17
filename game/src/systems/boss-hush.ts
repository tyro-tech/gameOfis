import type { DayEvent } from '../data';
import { NOTICE_BUSY_MS } from '../ui/notice-strip';
import { BAL, type Balance } from './balance';
import { inBossCalm } from './card-pace';

/**
 * T21 boss susturması (Cenk 2026-12-17: "savaş sırasında bildirim gelmemeli zaten, onun can barı daha önemli"; CEO
 * kararı, tempo kuralı: boss sonrası boşluk yok, kartlar üst üste zincir yapmasın). Saf: Phaser yok; `GameScene`
 * gün olaylarını ve bildirim kartlarını buradan geçirir, `UIScene.showBanner` kartı göstermeden önce sorar.
 *
 * - Boss sahadayken (ayakta, `seg` hariç) yeni gün olayı başlamaz, bildirim kartı çıkmaz. Oyun etkisi olan olay
 *   (halka, fırtına, hediye, onay zinciri, Murat Bey) da boss sırasında hiç başlamaz.
 * - İki sınıf (CEO düzeltme turu 2026-12-17: ilerleme ve ekonomi düşmez):
 *   - **Kalıcı** (`keep`): ilerleme, ekonomi ya da hikâye taşıyan olay. Hiç düşmez; sıraya (FIFO) girer. Ayrım tek
 *     yerde: `KEEP_DO` listesi (Murat ziyareti, `cut`, hediye, onay zinciri) + ara sahnesi (`mid`) olan her olay + kodla
 *     eklenen kartlarda açık `keep: true` alanı (FISILTI, YENİ hediye, BUGÜNÜN KURALI, Murat oynanırken ÇAY OCAĞI).
 *     T22: `keep: true` taşıyan **bildirim kartı** da (EVRİM: ilerleme olayı) kalıcıdır: `hold` onu tek yuvaya değil
 *     sıraya koyar (`keepsNotice`). Terfi ekranındaki evrim seçimi bu kapıdan geçmez (yalnız sonrasındaki kart).
 *   - **Anlık** (tehlike ya da süs: halka, fırtına, düz banner, bildirim kartı): tek yuva, en yenisi kalır, eskisi düşer.
 * - Boss düşünce bekleyen hemen çıkmaz: T40 sakin payı (`pace.card.bossCalm`, `card-pace.ts inBossCalm`) son boss'un
 *   düşüşünden sayılır; o sürede gelen de bekler. Pay bitip seçim ekranı (terfi, ara sahne, boss girişi, mola)
 *   kapalıyken bekleyenler varış sırasıyla, her seferinde **bir tane** çıkar; iki çıkış arası en az `HUSH_GAP` gerçek sn
 *   (bildirim şeridinin bekleyen varken kart tutma süresi: kartlar üst üste zincir yapmaz, şerit kuyruğu taşmaz).
 *   Bekleyen varken gelen yeni olay da sıraya girer (öne geçmez).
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
  /** tekdüze gerçek saat (sn; `GameScene.rt`): iki çıkış arası payı */
  now: number;
}
/**
 * `event`: anlık gün olayı (en yenisi kalır); `keep`: kalıcı gün olayı (düşmez, FIFO); `notice`: bildirim kartı
 * (anlık); `bossFlow`: boss akışı kartı; `pass`: hiç ertelenmez
 */
export type HushKind = 'event' | 'keep' | 'notice' | 'bossFlow' | 'pass';
/** `run`: şimdi; `hold`: tek yuvaya (eskisi düşer); `queue`: sıraya (düşmez); `drop`: düşür */
export type Verdict = 'run' | 'hold' | 'queue' | 'drop';

/** iki bekleyen çıkışı arası en az gerçek sn (bildirim şeridi `NOTICE_BUSY_MS`: kart bekleyen varken bu kadar kalır) */
export const HUSH_GAP = NOTICE_BUSY_MS / 1000;

/**
 * Kalıcı olay türleri (tek liste): oyuncuya kalıcı bir şey kazandırır/kaybettirir ya da hikâyeyi taşır. Murat ziyareti
 * (ilişki, gizli persona), `cut` (hikâye ara sahnesi), hediye parası (puan alır/iade eder), onay zinciri (zarf düşürür).
 */
export const KEEP_DO: readonly DayEvent['do'][] = ['murat', 'cut', 'hediye', 'onay'];

/** Ayakta boss (öldü/kalktı değil, Hayro sırasının halkası değil). */
export const bossUp = (bosses: readonly { dead?: boolean; seg?: boolean }[]) =>
  bosses.some((b) => !b.dead && !b.seg);

/** Kapı kapalı mı: boss ayakta ya da son boss'un düşüşünden sonraki sakin payı sürüyor. */
export const hushed = (s: Pick<HushNow, 'bossOn' | 'since'>, b: Balance = BAL) =>
  s.bossOn || inBossCalm(s.since, b);

/** Olay kalıcı mı (düşmez): `KEEP_DO` türü, ara sahneli (`mid`) ya da kodla eklenmiş `keep: true`. */
export const keepsEvent = (ev: { do: string; mid?: string; keep?: boolean }) =>
  ev.keep === true || !!ev.mid || (KEEP_DO as readonly string[]).includes(ev.do);

/**
 * Hiç ertelenmeyen olaylar: boss, gün sonu ve Mülakat Günü'nün sabit saatli doğuşları (ADR 0022: imza olay `iv`, elit;
 * kart değil, kendi uyarı rozeti var; tablo saatinde ±2 oyun sn başlamalı, `survivor-mode.md` §2.3 kabul 1).
 */
export const PASS_DO: readonly DayEvent['do'][] = ['boss', 'end', 'iv', 'elite'];

/** Gün olayının türü: `PASS_DO` hiç ertelenmez; kalıcılar sıraya, gerisi (halka, fırtına, düz kart) tek yuvaya. */
export const eventKind = (ev: { do: string; mid?: string; keep?: boolean }): HushKind =>
  (PASS_DO as readonly string[]).includes(ev.do) ? 'pass' : keepsEvent(ev) ? 'keep' : 'event';

/**
 * Bildirim kartının türü: boss akışı kartı (`boss` bayrağı) ya da sıradan kart (tehlike ve sistem satırı dahil). Kalıcı
 * kart (`keep: true`, ör. EVRİM) de `notice` kapısından geçer (karar `hold`); ayrımı `BossHush.hold` yapar.
 */
export const noticeKind = (m: { boss?: boolean }): HushKind => (m.boss ? 'bossFlow' : 'notice');

/** Bildirim kartı kalıcı mı (T22: EVRİM gibi ilerleme kartı; düşmez, sıraya girer). */
export const keepsNotice = (m: unknown): boolean =>
  !!m && typeof m === 'object' && (m as { keep?: unknown }).keep === true;

/**
 * Gelen olay/kart için karar. `pending`: bekleyen var mı (varsa kapı açık olsa da yeni gelen öne geçmez, sıraya girer).
 */
export function hushVerdict(
  kind: HushKind,
  s: Pick<HushNow, 'bossOn' | 'since'>,
  b: Balance = BAL,
  pending = false,
): Verdict {
  if (kind === 'pass') return 'run';
  if (kind === 'bossFlow') return s.bossOn ? 'drop' : 'run';
  if (!hushed(s, b) && !pending) return 'run';
  return kind === 'keep' ? 'queue' : 'hold';
}

export type Held<E, N> = { k: 'event'; v: E } | { k: 'notice'; v: N };

/**
 * Bekleme: kalıcılar sırada (FIFO, düşmez), anlıklar tek yuvada (en yenisi kalır). Kapı açık, ekran yok ve son çıkıştan
 * `gap` geçtiyse varış sırasıyla bir tane bırakılır.
 */
export class BossHush<E, N> {
  private q: { h: Held<E, N>; n: number }[] = [];
  private item: { h: Held<E, N>; n: number } | null = null;
  private seq = 0;
  private lastOut = -Infinity;
  /** düşen anlık (yerine yenisi gelen) sayısı; testler ve ölçüm okur */
  dropped = 0;
  constructor(private gap = HUSH_GAP) {}
  /** tek yuvadaki anlık bekleyen (en yenisi) */
  get held(): Held<E, N> | null {
    return this.item?.h ?? null;
  }
  /** bütün bekleyenler, çıkış sırasıyla */
  get pending(): Held<E, N>[] {
    return [...this.q, ...(this.item ? [this.item] : [])].sort((a, b) => a.n - b.n).map((x) => x.h);
  }
  get size() {
    return this.q.length + (this.item ? 1 : 0);
  }
  /** Bu tür için karar (bekleyen varsa yeni gelen öne geçmez). */
  verdict(kind: HushKind, s: Pick<HushNow, 'bossOn' | 'since'>, b: Balance = BAL): Verdict {
    return hushVerdict(kind, s, b, this.size > 0);
  }
  /** anlık: tek yuva, eskisi düşer. Kalıcı bildirim kartı (`keep: true`) yuvaya değil sıraya girer (T22). */
  hold(h: Held<E, N>) {
    if (h.k === 'notice' && keepsNotice(h.v)) return this.queue(h);
    if (this.item) this.dropped++;
    this.item = { h, n: this.seq++ };
  }
  /** kalıcı: sıranın sonuna, düşmez */
  queue(h: Held<E, N>) {
    this.q.push({ h, n: this.seq++ });
  }
  /** Bekleyen çıkabilir mi: kapı açık, ekran yok, son çıkıştan `gap` geçti. Çıkarsa (varış sırasıyla bir tane) döner. */
  release(s: HushNow, b: Balance = BAL): Held<E, N> | null {
    if (!this.size || hushed(s, b) || s.busy) return null;
    if (Number.isFinite(s.now) && s.now - this.lastOut < this.gap) return null;
    let out: { h: Held<E, N>; n: number };
    if (this.item && (!this.q.length || this.item.n < this.q[0].n)) {
      out = this.item;
      this.item = null;
    } else out = this.q.shift()!;
    if (Number.isFinite(s.now)) this.lastOut = s.now;
    return out.h;
  }
  clear() {
    this.q = [];
    this.item = null;
  }
}
