/**
 * Terfi kuyruğu ve seçim ekranı temposu (T6, CEO 2026-12-12). Saf: Phaser yok; `GameScene` seviye sayacını ve kart
 * kapısını buradan yürütür. Sayılar `balance.json` `pace.card` (gap, maxPending), `xp.overflowKeep`, `promo.gap`.
 *
 * Kurallar (docs/design/balance-spec.md §18):
 * - İki tür kart: **terfi** (puanla; SV +1, unvan, stat basamağı) ve **ikramiye** (zarf, boss ödülü; SV değişmez,
 *   ekran "İKRAMİYE!" der). Terfi kartı sayısı = SV artışı; ikramiye kartı sayısı = toplanan zarf. Eski hata: zarf
 *   "TERFİ!" ekranı açıp SV'yi artırmıyor, bekleme kuralı da puan çubuğunu sıfırlıyordu.
 * - Puanla biriken bekleyen kart en çok `maxPending`; tavandayken puan çubukta bekler (en çok bir tam çubuk), sayaç
 *   atlamaz. Kart beklerken çubuk `max(overflowKeep × eşik, kuyruk dolarkenki puan)` üstüne çıkmaz (Designer'ın
 *   ekonomisi: bekleyen kart varken toplanan puan birikmez); ikramiye çubuktaki ilerlemeyi silmez.
 * - Aynı anda tek seçim ekranı; bir ekran (kart, ara sahne, boss girişi, mola, nefes kartı) kapandıktan sonra sonraki
 *   kart en erken `gap` oyun sn sonra; terfi→terfi arası `promo.gap` daha uzunsa o. Önce terfi, sonra ikramiye.
 */
import { BAL, promoGap, type Balance } from './balance';

/** Seviye sayacı ve kart kuyruğu (`GameScene.p` + `pendingLv` + `bonusLv`). `pending` ikramiyeleri de sayar. */
export interface LvState {
  level: number;
  xp: number;
  xpNext: number;
  /** bekleyen kart (terfi + ikramiye) */
  pending: number;
  /** bekleyenlerden ikramiye olanlar */
  bonus: number;
  /** kuyruk dolarken çubukta olan puan: kart beklerken çubuk bunun altına inmez, üstüne de çıkmaz (0 = yok) */
  hold: number;
}
/** Seviye `lv`'den sonraki terfinin puan eşiği (çarpanlar dahil). */
export type Need = (lv: number) => number;
export type CardKind = 'terfi' | 'bonus';

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);
/** Bekleyen terfi (puanla gelen) kartı sayısı. */
export const terfiWaiting = (s: Pick<LvState, 'pending' | 'bonus'>) => Math.max(0, s.pending - s.bonus);

/**
 * Puan → terfi (adım başına). Eşik dolduysa ve kuyruk tavanın altındaysa bir seviye (adımda en çok bir). Kart
 * beklerken çubuk `max(overflowKeep × eşik, hold)` üstüne çıkmaz; en çok bir tam çubuk. Döner: atlanan seviye.
 */
export function bankXp(s: LvState, need: Need, b: Balance = BAL): number {
  s.pending = Math.max(0, Math.floor(fin(s.pending, 0)));
  s.bonus = Math.min(s.pending, Math.max(0, Math.floor(fin(s.bonus, 0))));
  if (!(s.xp >= 0)) s.xp = 0; // NaN ya da eksi
  if (!(s.hold >= 0) || s.pending === 0) s.hold = 0;
  if (!(s.xpNext > 0) || !Number.isFinite(s.xpNext)) s.xpNext = Math.max(1, fin(need(s.level), 1));
  const cap = Math.max(1, b.pace.card.maxPending),
    keep = Math.min(1, Math.max(0, fin(b.xp.overflowKeep, 0)));
  let n = 0;
  if (s.xp >= s.xpNext && s.pending < cap) {
    s.xp -= s.xpNext;
    s.level++;
    s.xpNext = Math.max(1, fin(need(s.level), 1));
    s.pending++;
    s.hold = 0; // yeni eşik: eski ölçekteki tutma geçmez
    n++;
  }
  if (s.pending > 0) s.xp = Math.min(s.xp, Math.max(s.xpNext * keep, s.hold));
  if (s.xp > s.xpNext) s.xp = s.xpNext;
  return n;
}

/** İkramiye (zarf, boss ödülü): kuyruğa `n` kart, tavana bakmadan (hiç kaybolmaz). SV ve çubuk aynı kalır. */
export function grantBonus(s: LvState, n = 1): void {
  if (!(n > 0)) return;
  if (s.xp >= 0) s.hold = Math.max(s.hold > 0 ? s.hold : 0, Math.min(s.xp, s.xpNext));
  s.pending += n;
  s.bonus += n;
}

/** Sıradaki kartın türü: önce terfi (SV zaten arttı), sonra ikramiye. Kuyruk boşsa null. */
export const nextKind = (s: Pick<LvState, 'pending' | 'bonus'>): CardKind | null =>
  s.pending <= 0 ? null : terfiWaiting(s) > 0 ? 'terfi' : 'bonus';

/** Kart kapandı (seçim ya da Atla): kuyruktan bir tane düşer. */
export function consume(s: LvState, kind: CardKind): void {
  if (s.pending <= 0) return;
  s.pending--;
  if (kind === 'bonus' && s.bonus > 0) s.bonus--;
  s.bonus = Math.min(s.bonus, s.pending);
}

/** Terfi kartı kapandı: sonraki kartın en erken zamanı (oyun sn). */
export const readyAfterCard = (rt: number, level: number, b: Balance = BAL) =>
  rt + Math.max(b.pace.card.gap, promoGap(level, b.promo.gap));

/** Başka bir seçim ekranı açık (ara sahne, boss girişi, mola, nefes kartı): kart en erken kapanıştan `gap` sonra. */
export const holdFor = (rt: number, ready: number, b: Balance = BAL) => Math.max(ready, rt + b.pace.card.gap);

/** Kart şimdi açılabilir mi: bekleyen var, başka ekran yok, nefes payı doldu. */
export const canOpen = (pending: number, busy: boolean, rt: number, ready: number) =>
  pending > 0 && !busy && rt >= ready;
