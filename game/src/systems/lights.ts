/**
 * Faz 3 R22 Işıklar kapandı + boss renk kayması (docs/design/faz3-systems.md §7, K17). Saf modül (sahne bilmez;
 * Vitest `lights.test.ts`). Sahne kancaları: GameScene (`create` kapı, `step` 17:30 tetiği, 18:00 GM devri,
 * `drawFx` zemin halkası, `drawLights` ortam tonu), `ui/dark-ui.ts` (VT323 sistem satırı).
 *
 * KAPI: `dark.json approved: false` iken karartma yok, `shift.approved: false` iken renk kayması yok; ikisi kapalıyken
 * GameScene bugünkü gibi (karanlık yalnız 18:00 "GM hâlâ ofiste" ve Fazla Mesai'de, eski hızla). `?f3=dark` ikisini açar.
 * Karartma yeni sistem değil: Fazla Mesai'nin `setOvertimeDark(on, level, fade)` örtüsü yeniden kullanılır.
 */
import { F3_DARK, FAZ3, T_END, type DarkData, type Faz3Data, type VenueDark } from '../data';
import { f3Hook } from './faz3-items';
import { curveAt } from './interview';

/** GameScene karanlık örtüsünün level 1'deki alfası (`drawLights`: `0.62 * dark`). */
export const DARK_ALPHA1 = 0.62;
/** Hedef alfa → `setOvertimeDark` level'ı (0,55 → ≈ 0,89). */
export const levelFor = (alpha: number) => Math.min(1, Math.max(0, alpha / DARK_ALPHA1));

/** Yüksek kontrast açıkken mekân karanlığının payı (ui/access.ts hiContrast). */
export const HC_DARK = 0.5;
/**
 * Mekân karanlığı düzeyi (`survivor.json venues.<id>.dark`): saatle artan taban. Fazla Mesai / GM / R22 karanlığı
 * bunun üstüne çıkar, bitince buraya iner (`max`). Mekânın karanlığı yoksa 0.
 */
export const venueDark = (t: number, d: VenueDark | undefined, hc = false): number =>
  d?.at.length ? levelFor(curveAt(d.at, t) * (hc ? HC_DARK : 1)) : 0;

/** Karartma kapısı (R22 maddesi, `faz3-items.itemOn('dark')` ile aynı kural): ana bayrak + `dark.approved`, ya da `?f3=dark`. */
export const lightsGate = (search = '', d: DarkData = F3_DARK, master: Pick<Faz3Data, 'approved'> = FAZ3) =>
  (master.approved === true && d.approved === true) || f3Hook(search, 'dark');
/** Renk kayması alt bayrağı: ana bayrak + `shift.approved` (karartmadan bağımsız), ya da `?f3=dark`. */
export const shiftGate = (search = '', d: DarkData = F3_DARK, master: Pick<Faz3Data, 'approved'> = FAZ3) =>
  (master.approved === true && d.shift.approved === true) || f3Hook(search, 'dark');

/** Karartma günü: `lights.week`. hafta ve sonrası, `lights.day` (Cuma), final görülmemiş; eğitim ve Fazla Mesai değil. */
export function lightsDay(
  o: { week: number; dayIdx: number; finale: boolean; tutorial: boolean; ot: boolean },
  d: DarkData = F3_DARK,
): boolean {
  return !o.tutorial && !o.ot && !o.finale && o.week >= d.lights.week && o.dayIdx === d.lights.day;
}
/** "17:30" → oyun saniyesi (`clockStr`'ın tersi; 09:00 = 0, 18:00 = T_END). Bozuk saat → hiç gelmez (Infinity). */
export function cueT(d: DarkData = F3_DARK): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(d.lights.at);
  if (!m) return Infinity;
  const min = +m[1] * 60 + +m[2] - 540;
  return min >= 0 && min <= 540 ? Math.ceil((min * T_END) / 540) : Infinity;
}
/**
 * Karanlık geçiş hızı (level / ms): `fade` sn verilirse şimdiki düzeyden hedefe tam o sürede, yoksa bugünkü sabit
 * (0→1 ~0,7 sn). Sıfır fark ya da bozuk sayı → bugünkü hız.
 */
export const DARK_RATE0 = 1 / 700;
export function darkRate(from: number, to: number, fade?: number): number {
  const span = Math.abs(to - from);
  if (!fade || !(fade > 0) || !(span > 0.001)) return DARK_RATE0;
  return span / (fade * 1000);
}
/** Onaylı satır (yoksa null: sistem satırı gösterilmez, persona susar). */
export const darkLine = (key: string, d: DarkData = F3_DARK): string | null => d.lines?.[key]?.trim() || null;
export const sysLine = (d: DarkData = F3_DARK) => darkLine('dark.sys', d);
export const quipLine = (persona: string, d: DarkData = F3_DARK) => darkLine(`dark.quip.${persona}`, d);

// ---------- boss renk kayması (her gün, tüm boss'lar) ----------
/** Can oranına göre evre: 0 (bugünkü), eşiklerin altına indikçe 1, 2. NaN/negatif → 0 (ölü boss çizilmez zaten). */
export function shiftStage(frac: number, d: DarkData = F3_DARK): number {
  if (!(frac >= 0)) return 0;
  let k = 0;
  for (const a of d.shift.at) if (frac < a) k++;
  return k;
}
/** Evre geçişi: `k-1`. evre değerinden `k`. evreye `dur` sn'de doğrusal (u 0..1). */
export function shiftVal(levels: number[], k: number, since: number, d: DarkData = F3_DARK): number {
  if (k <= 0) return levels[0] ?? 0;
  const to = levels[Math.min(k, levels.length - 1)] ?? 0,
    from = levels[Math.min(k - 1, levels.length - 1)] ?? 0,
    u = d.shift.dur > 0 ? Math.min(1, Math.max(0, since / d.shift.dur)) : 1;
  return from + (to - from) * u;
}
/** Kozmetik durum (boss başına): evre yalnız artar (can dolsa da geri dönmez), değiştiği an `t`. */
export interface ShiftSt {
  k: number;
  t: number;
}
export function shiftTick(
  st: ShiftSt | undefined,
  frac: number,
  now: number,
  d: DarkData = F3_DARK,
): ShiftSt {
  const k = shiftStage(frac, d),
    s = st ?? { k: 0, t: now };
  if (k > s.k) return { k, t: now };
  return s;
}
