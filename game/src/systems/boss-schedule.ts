/**
 * Boss takvimi (F5O; Cenk 2026-12-09: "12 6 arası bosslar çıkışı arasındaki süreyi daha eşit dağıtalım", "fazla mesai
 * bossu mesaiye ramak kala çıkmalı zaten"). Saf modül: Phaser yok, rastgelelik yok (Vitest `boss-schedule.test.ts`).
 *
 * Kural (oyun saati; Kısa ve Tam mesaide aynı saat, çünkü olaylar oyun sn'siyle `t` 0–900 = 09:00–18:00):
 * - Son Dakika Müdürü (`m55`) eşit dağıtıma girmez: mesaiye ramak kala (17:55) kalır.
 * - Diğer boss'lar sırayla 12:00'den başlar, eşit aralıkla yayılır; son boss m55 varsa 16:00'da, yoksa 17:00'de.
 *   n boss: aralık = (son − 12:00) / (n − 1); tek boss 12:00.
 * - Saat etiketi dakikaya yuvarlanır; `t` o dakikanın oyun sn'si (HUD saatiyle aynı dakika).
 *
 * Fazla Mesai kendi saat başı düzenini kullanır (systems/overtime.ts); bu takvim yalnız gün olaylarına (EVENTS).
 * Gündem kaydırması (`agenda.ts shiftBosses`) ve "Ertelendi" (`bossmod.ts delayBosses`) bunun üstüne uygulanır.
 */
import type { DayEvent } from '../data';

/** 09:00'dan dakika → oyun sn (540 dk = 900 sn) */
const T_PER_MIN = 900 / 540;
/** ilk boss 12:00; son boss m55 varken 16:00, yokken 17:00 (09:00'dan dakika) */
export const BOSS_SPAN = { from: 180, toWithM55: 420, toAlone: 480 } as const;
/** eşit dağıtıma girmeyen, saati sabit boss (mesaiye ramak kala) */
export const LATE_BOSS = 'm55';

/** n boss'un 09:00'dan dakika cinsinden çıkış anları (tam dakika). Bozuk n → boş. */
export function evenBossMinutes(n: number, withM55: boolean): number[] {
  if (!Number.isFinite(n) || n < 1) return [];
  const k = Math.floor(n),
    to = withM55 ? BOSS_SPAN.toWithM55 : BOSS_SPAN.toAlone;
  if (k === 1) return [BOSS_SPAN.from];
  const step = (to - BOSS_SPAN.from) / (k - 1);
  return Array.from({ length: k }, (_, i) => Math.round(BOSS_SPAN.from + i * step));
}

/** dakika → "HH:MM" */
export const minLabel = (m: number) =>
  `${String(Math.floor((540 + m) / 60)).padStart(2, '0')}:${String((540 + m) % 60).padStart(2, '0')}`;
/** dakika → oyun sn; kayan noktada dakikanın altına düşmesin diye (HUD `clockStr` aşağı yuvarlar) küçük pay */
export const minT = (m: number) => Math.ceil(m * T_PER_MIN * 100 - 1e-6) / 100;

/**
 * Gün çizelgesindeki boss'ları (m55 hariç) sıralarını koruyarak eşit aralığa yerleştir; `time` etiketi yeniden
 * yazılır. Girdi değişmez; olaylar `t`'ye göre sıralı döner.
 */
export function evenBosses(events: readonly DayEvent[]): DayEvent[] {
  const ev = events.map((e) => ({ ...e })),
    bosses = ev.filter((e) => e.do === 'boss' && e.type !== LATE_BOSS).sort((a, b) => a.t - b.t),
    withM55 = ev.some((e) => e.do === 'boss' && e.type === LATE_BOSS),
    at = evenBossMinutes(bosses.length, withM55);
  bosses.forEach((e, i) => {
    e.t = minT(at[i]);
    e.time = minLabel(at[i]);
  });
  return ev.sort((a, b) => a.t - b.t);
}
