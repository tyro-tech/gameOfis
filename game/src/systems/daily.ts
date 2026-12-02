import { F3_DAILY, T_END, type DailyData, type F3ItemData, type PersonaId } from '../data';
import { DAY_IDS, pickAgenda, pickCurses, type AgendaCtx } from './agenda';
import { F3_ITEMS, itemOn, type F3Item } from './faz3-items';
import { hash } from './gen';
import type { Pay } from './meta';
import { Rng } from './rng';
import { emptyStats, type DailyStats, type SaveData } from './save';

/**
 * Faz 3 R21 Günün Vakası (docs/design/faz3-systems.md §7; Cenk K16: prim ×0,5, yalnız günün ilk denemesi; hedef
 * sayacı ilerlemez, kilit açmaz). Saf modül (Vitest `daily.test.ts`): Phaser yok, Math.random yok, saat dışarıdan.
 *
 * - Tohum: cihazın yerel tarihi `YYYY-MM-DD` → `hash` (FNV-1a). Çevrimdışı; aynı tarih her cihazda aynı vaka.
 * - Plan (`dailyPlan`): persona (4 ana persona), gün kuralı (hafta içi gerçek gün; hafta sonu tohumdan), hafta
 *   (`tune.week`, herkese aynı), gündem + tek lanet (agenda.ts seçicileri, geçmişsiz), run tohumu (kart akışı
 *   `streamRng(seed, 'card')` bundan: aynı tarih → aynı ilk terfi kartları). Tempo hep kısa mesai, sözleşme Belirsiz.
 * - Kayıt: yalnız `stats.daily` (`dailyBegin` deneme anında: tarih + seri; `applyDailyEnd` bitince: en iyi puan) ve
 *   ilk denemenin primi (`gold`). Asıl gün (`applyDayEnd`) hiç çağrılmaz; run içi diğer yazımlar `Save.hold` ile geri
 *   alınır (systems/daily-fx.ts).
 */

const pad = (n: number) => String(n).padStart(2, '0');
/** Yerel tarih anahtarı: `ms` an, `tzOffsetMin` = `Date#getTimezoneOffset()` (UTC − yerel, dk). */
export function dateKey(ms: number, tzOffsetMin: number): string {
  const d = new Date(ms - tzOffsetMin * 60000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** Cihaz saatine göre bugünün anahtarı. */
export const todayKey = (now: Date = new Date()) => dateKey(now.getTime(), now.getTimezoneOffset());

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Anahtar → UTC gece yarısı (ms); bozuksa NaN. */
function keyMs(key: string): number {
  const m = KEY_RE.exec(key);
  if (!m) return NaN;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return dateKey(ms, 0) === key ? ms : NaN; // 2026-02-31 gibi geçersiz tarih
}
export const validKey = (key: unknown): key is string => typeof key === 'string' && !Number.isNaN(keyMs(key));
/** Bir önceki takvim günü (yaz saatinden bağımsız: UTC takvim aritmetiği). */
export const prevKey = (key: string) => dateKey(keyMs(key) - 86400000, 0);
/** Haftanın günü: 0 Pazar … 6 Cumartesi. */
export const weekdayOf = (key: string) => new Date(keyMs(key)).getUTCDay();
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
/** Başlık satırındaki kısa tarih: "2 Ara". */
export function dateLabel(key: string): string {
  const m = KEY_RE.exec(key);
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1] ?? ''}`.trim() : '';
}
/** Vaka tohumu (32 bit, sıfır değil). */
export const dailySeed = (key: string) => hash(`vaka|${key}`) || 1;

export interface DailyPlan {
  key: string;
  /** run tohumu (`GameScene.rng`, kart akışı `streamRng(seed, 'card')`) */
  seed: number;
  persona: PersonaId;
  /** gün kuralı: 0 Pazartesi … 4 Cuma (DAYRULE sırası) ve id'si */
  dayIdx: number;
  rule: string;
  week: number;
  /** run boyunca kayıttaki gün / mesai sayısı yerine geçen değerler (katman tohumları herkese aynı) */
  day: number;
  runs: number;
  agenda: string;
  curse: string | null;
}

/** Tarihten Vaka planı: aynı anahtar → aynı plan (persona, gün, gündem, lanet, tohum). */
export function dailyPlan(key: string, d: DailyData = F3_DAILY): DailyPlan {
  const seed = dailySeed(key),
    rng = new Rng(seed),
    P = d.tune.personas.length ? d.tune.personas : (['pinar'] as PersonaId[]),
    persona = P[rng.int(P.length)],
    wd = validKey(key) ? weekdayOf(key) : 0,
    dayIdx = wd >= 1 && wd <= 5 ? wd - 1 : rng.int(5),
    week = Math.max(1, Math.floor(d.tune.week) || 1),
    day = (week - 1) * 5 + dayIdx,
    runs = 100 + (seed % 900), // ≥ CURSE_FROM_RUNS: "ilk mesailer" kolaylığı yok
    ctx: AgendaCtx = { persona, rule: DAY_IDS[dayIdx], week, morn: null, mod: null };
  return {
    key,
    seed,
    persona,
    dayIdx,
    rule: DAY_IDS[dayIdx],
    week,
    day,
    runs,
    agenda: pickAgenda(ctx, day, runs).id,
    curse: pickCurses(ctx, day, runs, undefined, 1)[0]?.id ?? null,
  };
}

/** Vaka puanı: devir + dayanılan oyun saati + terfi + kazanma (sayılar `tune.score`). NaN korumalı. */
export function dailyScore(
  r: { kills: number; t: number; level: number; win: boolean },
  d: DailyData = F3_DAILY,
): number {
  const s = d.tune.score,
    n = (x: number) => (Number.isFinite(x) ? x : 0),
    v =
      Math.max(0, n(r.kills)) * s.kill +
      Math.min(T_END, Math.max(0, n(r.t))) * s.sec +
      Math.max(0, n(r.level) - 1) * s.level +
      (r.win ? s.win : 0);
  return Math.max(0, Math.round(v));
}

/** Kayıttaki Vaka alanı (bozuk/eski alan temizlenir; yoksa null). */
export function dailyOf(sv: Pick<SaveData, 'stats'>): DailyStats | null {
  const x = sv.stats?.daily;
  if (!x || !validKey(x.last)) return null;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  return { last: x.last, streak: num(x.streak), best: num(x.best) };
}

/**
 * Deneme başlıyor (run başında, sahne açılmadan önce yazılır: yarıda bırakılan deneme de "ilk deneme"yi harcar).
 * Yeni gün: `last` = bugün, seri dün oynandıysa +1 yoksa 1, `best` sıfır; `first: true` (prim ödenecek).
 * Aynı gün ya da saat geri alınmış (anahtar < last): kayıt değişmez, `first: false`.
 */
export function dailyBegin(sv: SaveData, key: string): { first: boolean } {
  if (!validKey(key)) return { first: false };
  const cur = dailyOf(sv);
  if (cur && cur.last >= key) return { first: false };
  const st = (sv.stats ??= emptyStats());
  st.daily = { last: key, streak: cur && cur.last === prevKey(key) ? cur.streak + 1 : 1, best: 0 };
  return { first: true };
}

export interface DailyEnd {
  key: string;
  score: number;
  kills: number;
  /** ödenen prim (ilk deneme değilse 0) ve hesap dökümü (çarpanlar, ×0,5 öncesi) */
  prim: number;
  pay: Pay;
  first: boolean;
  /** bugünün en iyisi (bu deneme dahil) ve bu deneme yeni en iyi mi */
  best: number;
  newBest: boolean;
  streak: number;
}
/**
 * Vaka bitti: YALNIZ `stats.daily.best` ve (ilk denemeyse) prim (`gold`). `applyDayEnd`'den geçmez: gün, gündem,
 * lanet, seri (`stats.streak`), `runs`/`wins`/`fesih`, `dayPick`, `hist`, `secim`, hedef sayaçları, Not ve kilit
 * sayaçları (`bestKills`, `bestPay`, `earned`…) değişmez. `earned` de değişmez: Fazla Mesai'nin ortalama günlük primi
 * (`overtime.ts payOt`) Vaka'dan etkilenmesin.
 */
export function applyDailyEnd(
  sv: SaveData,
  r: { key: string; score: number; kills: number; pay: Pay; first: boolean },
  d: DailyData = F3_DAILY,
): DailyEnd {
  const cur = dailyOf(sv),
    score = Math.max(0, Math.round(Number.isFinite(r.score) ? r.score : 0));
  let best = score,
    newBest = true,
    streak = 1;
  if (cur && cur.last === r.key) {
    newBest = score > cur.best;
    best = Math.max(cur.best, score);
    streak = cur.streak;
    (sv.stats ??= emptyStats()).daily = { ...cur, best };
  }
  const total = Number.isFinite(r.pay.total) ? r.pay.total : 0,
    prim = r.first ? Math.max(0, Math.round(total * d.tune.pay)) : 0;
  sv.gold += prim;
  return { key: r.key, score, kills: r.kills, prim, pay: r.pay, first: r.first, best, newBest, streak };
}

/** Başlık satırının durumu: bugün oynandı mı (en iyi puan), geçerli seri (dün ya da bugün oynandıysa). */
export function dailyRow(sv: Pick<SaveData, 'stats'>, key: string) {
  const cur = dailyOf(sv),
    played = !!cur && cur.last === key,
    live = !!cur && (played || (validKey(key) && cur.last === prevKey(key)));
  return { played, best: played ? cur!.best : 0, streak: live ? cur!.streak : 0 };
}

/** Madde açık mı (`daily.json approved` + Faz 3 ana bayrağı, ya da `?f3=daily`); `items` testte kapalı hâl için. */
export const dailyOn = (search = '', items: Record<F3Item, F3ItemData> = F3_ITEMS) =>
  itemOn('daily', search, items);
/** Başlık satırı: madde açık ve ilk mesai bitmiş (UX karar 6). */
export const dailyVisible = (
  sv: Pick<SaveData, 'runs'>,
  search = '',
  items: Record<F3Item, F3ItemData> = F3_ITEMS,
) => dailyOn(search, items) && (sv.runs ?? 0) >= 1;

/** Düz etiket (`daily.json text`); `{n}` sayı (tr), `{pay}` prim çarpanı. Anahtar yoksa anahtarın kendisi. */
export function dailyText(k: string, v: { n?: number; pay?: number } = {}, d: DailyData = F3_DAILY): string {
  const fmt = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  return (d.text[k] ?? k)
    .replace('{n}', v.n === undefined ? '' : fmt(v.n))
    .replace('{pay}', fmt(v.pay ?? d.tune.pay));
}
