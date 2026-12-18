/**
 * Yarıda bırak / devam et (survivor-mode.md §9.7; Cenk onaylı, aşama 5'ten öne alındı). Saf: kayıt dilimi `run`,
 * şekil denetimi, ödeme. Sahne tarafı `systems/resume-fx.ts`.
 *
 * Sadeleştirme (§9.7 kararı): tam dünya görüntüsü değil, **saat başı checkpoint**. Kahraman ve build (silah/pasif
 * kademeleri, kartlar, Tadil, terfi kuyruğu, ulti çubuğu), saat, puan, RNG akışlarının durumu ve Mülakat/loot sayaçları
 * yazılır; sahadaki düşman, mermi, gem, NPC, momentum ve boss yoğunluğu yazılmaz: devam edilen run checkpoint anından
 * açılış seyrek doğuşuyla sürer. Boss / Sizi Ararız / terfi kartı / uyarı sırasında checkpoint alınmaz (sonraki güvenli
 * ana kayar), bırakınca son checkpoint yazılır, can = min(checkpoint, bırakılan an).
 *
 * Tek slot; run bitince ya da yeni run başlayınca silinir. Vaka (`daily`) ve mod verisinde `resume: false` olan modlar
 * hiç yazmaz (`resumeOn`). Kayıt şeması artmaz: isteğe bağlı ek alan (`iv`, `evoHint` emsali), okuyucu bozuk değeri
 * yok sayar; görüntü biçimi değişirse `SNAP_V` artar, eski görüntü run iptali sayılıp birikmiş ₺ ödenir.
 */
import { MODES } from './mode';
import type { RunConfig } from './run-config';

/** anlık görüntü biçimi; alan anlamı değişirse artır (eski görüntü "Sistem güncellendi" ile ödenip silinir) */
export const SNAP_V = 1;
/** oyun saati: 09:00 = 0, 18:00 = 900; 1 saat = 100 */
const HOUR_T = 100;
const T_END = 900;

export interface RunSnap {
  v: number;
  persona: string;
  seed: number;
  /** Aday Beyan Formu kademesi (devamda aynı kademe) */
  k: number;
  venue: string;
  /** checkpoint oyun saniyesi (devam buradan) */
  t: number;
  /** can (bırakınca min(checkpoint, bırakılan an)) */
  hp: number;
  /** iptal edilirse ödenecek ₺ (checkpoint anında `ivPay` ile; Vazgeç / sürüm farkı) */
  pay: number;
  /** sahne alanları (beyaz liste, JSON) */
  g: Record<string, unknown>;
  /** kahraman sayaçları */
  pl: { level: number; xp: number; xpNext: number; kills: number; revive: number };
  /** RNG akışlarının iç durumu (`Rng.state`) */
  rng: Record<string, number>;
  /** Faz 2 run durumu (`banned` dizi olarak) */
  f2: Record<string, unknown>;
  /** Mülakat sayaçları */
  iv: { first: boolean; met: boolean; hidden: boolean; log: unknown[]; trk: number[] };
  /** kırılabilir dekor (yoksa null) */
  loot: { broken: [string, number][]; stats: unknown; tipped: boolean; guaranteed: boolean } | null;
  /** ulti çubuğu doluluğu (yoksa null) */
  ulti: number | null;
}

/** Kayıttaki `run` dilimini taşıyan en küçük şekil (save.ts'e bağımlı olmadan test edilir). */
export interface SnapHost {
  run?: unknown;
  gold?: number;
  earned?: number;
}

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Bu run yarıda bırakılabilir mi: mod verisi `resume`, Mülakat Günü, Vaka değil. */
export function resumeOn(cfg: Pick<RunConfig, 'mode' | 'iv' | 'daily'>): boolean {
  return !!MODES[cfg.mode]?.resume && !!cfg.iv && !cfg.daily;
}

/** Oyun saati (09..18) */
export const hourOf = (t: number) => 9 + Math.floor((fin(t) ? Math.max(0, Math.min(T_END, t)) : 0) / HOUR_T);

/** 18:00 "Kal" checkpoint'i (Fazla Mesai uzantısı): 'end' olayından yarım oyun sn önce; devamda 18:00 kartı yeniden düşer. */
export const STAY_T = T_END - 0.5;
/** Etiket saati (mola, onay, başlık paneli): "Kal" checkpoint'i 18:00 okunur, diğerleri `hourOf`. */
export const snapHour = (t: number) => (fin(t) && t >= STAY_T ? 18 : hourOf(t));

/** Şekil denetimi (sürüm hariç): bozuk görüntü yok sayılır. */
export function validSnap(x: unknown): x is RunSnap {
  if (!obj(x)) return false;
  return (
    fin(x.v) &&
    typeof x.persona === 'string' &&
    fin(x.seed) &&
    fin(x.k) &&
    typeof x.venue === 'string' &&
    fin(x.t) &&
    x.t >= 0 &&
    x.t < T_END &&
    fin(x.hp) &&
    x.hp > 0 &&
    fin(x.pay) &&
    x.pay >= 0 &&
    obj(x.g) &&
    obj(x.pl) &&
    obj(x.rng) &&
    obj(x.f2) &&
    obj(x.iv)
  );
}

export type SnapRead = { kind: 'none' } | { kind: 'ok'; snap: RunSnap } | { kind: 'stale'; pay: number };

/** Kayıttaki görüntü: yok / geçerli / eski sürüm (ödenecek ₺ ile). Bozuk görüntü `none` (sessizce silinir). */
export function readSnap(sv: SnapHost): SnapRead {
  const r = sv.run;
  if (r === undefined || r === null) return { kind: 'none' };
  if (obj(r) && fin(r.v) && r.v !== SNAP_V)
    return { kind: 'stale', pay: fin(r.pay) && r.pay > 0 ? Math.round(r.pay) : 0 };
  if (!validSnap(r)) return { kind: 'none' };
  return { kind: 'ok', snap: r };
}

export const hasSnap = (sv: SnapHost) => readSnap(sv).kind !== 'none';

/** Tek slot: yazılan eskisini ezer. */
export function putSnap(sv: SnapHost, s: RunSnap): void {
  sv.run = s;
}

export function clearSnap(sv: SnapHost): void {
  delete sv.run;
}

/**
 * Run iptali (Vazgeç ya da eski sürüm): birikmiş ₺ (checkpoint anının primi) ödenir, görüntü silinir. Ödenen ₺ döner.
 * Bozuk görüntüde 0.
 */
export function cancelSnap(sv: SnapHost): number {
  const r = readSnap(sv),
    n = r.kind === 'ok' ? Math.round(r.snap.pay) : r.kind === 'stale' ? r.pay : 0;
  if (n > 0) {
    sv.gold = (fin(sv.gold) ? sv.gold : 0) + n;
    sv.earned = (fin(sv.earned) ? sv.earned : 0) + n;
  }
  clearSnap(sv);
  return n;
}

/** Bırakınca yazılacak can: checkpoint ile bırakılan anın küçüğü (§9.7: devam ederek can kazanılmaz). */
export function leaveHp(snapHp: number, now: number): number {
  const a = fin(snapHp) ? snapHp : 1,
    b = fin(now) ? now : a;
  return Math.max(1, Math.min(a, b));
}

/** JSON kopyası (görüntü kayıtla aynı nesneyi paylaşmasın; Set/Map çağıran tarafta diziye çevrilir). */
export const clone = <T>(x: T): T => (x === undefined ? x : (JSON.parse(JSON.stringify(x)) as T));
