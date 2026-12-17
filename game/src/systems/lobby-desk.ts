import DESK_ from '../data/lobby-desk.json';
import { freshPick } from './gen';

/**
 * Lobi danışma bankosu (T15c; Açık Rıza): menü öğeleri ve danışmanın balon satırları. Saf: Phaser yok, kayıt okumaz
 * (yakın geçmiş parametre; sahne `Save.data.hist` `desk-*:lobby` katmanını verir). Metin `data/lobby-desk.json`
 * (T15b, CEO onaylı); `approved: false` iken balon/giriş satırları null (menü düz etiketle çalışır). Birim testi
 * lobby-desk.test.ts.
 */
export type DeskItemId = 'offer' | 'ach' | 'settings' | 'record' | 'handbook' | 'about';
export interface DeskItem {
  id: DeskItemId;
  /** görünen ad (arayüz etiketi) */
  label: string;
  /** işlevsel alt başlık */
  sub: string;
  /** öğeye dokununca danışmanın balonu (onaylı) */
  line: string;
  /** yalnız Survivor Mülakat Günü açıkken (Teklif Paketi, Başarımlar) */
  iv?: boolean;
}
export interface DeskData {
  approved: boolean;
  name: string;
  hint: string;
  greet: string[];
  items: DeskItem[];
  close: string[];
  handbook: { intro: string[] };
}
export const DESK = DESK_ as unknown as DeskData;

/** balon havuzları (freshPick katmanı `desk-<havuz>`) */
export type DeskPool = 'greet' | 'close' | 'intro';
/** geçmiş anahtarındaki persona yeri: danışma personaya bağlı değil */
export const DESK_WHO = 'lobby';
export const deskLayer = (pool: DeskPool) => `desk-${pool}`;

const poolOf = (d: DeskData, pool: DeskPool): readonly string[] =>
  pool === 'intro' ? d.handbook.intro : pool === 'greet' ? d.greet : d.close;

/** Satırın kalıcı kimliği (geçmişte metin değil bu tutulur): `havuz.sıra`. */
export const deskLineId = (pool: DeskPool, i: number) => `${pool}.${i}`;

/**
 * Havuzdan taze satır (`freshPick`: bir önceki gelmez, yakın geçmiş az gelir). `recent` en yeni başta kimlikler;
 * `r` ∈ [0, 1). Onaysız ya da boş havuz → null.
 */
export function deskPick(
  pool: DeskPool,
  recent: readonly string[],
  r: number,
  d: DeskData = DESK,
): { id: string; text: string } | null {
  if (!d.approved) return null;
  const L = poolOf(d, pool);
  if (!L.length) return null;
  const items = L.map((text, i) => ({ id: deskLineId(pool, i), text }));
  const rr = Number.isFinite(r) ? Math.min(0.999999, Math.max(0, r)) : 0;
  return freshPick(
    items,
    (t) => t.id,
    () => 1,
    recent,
    rr,
  );
}

/** Menüde görünen öğeler: Mülakat açıkken `iv` öğeleri başta, kapalıyken hiç yok (bugünkü dört öğe). */
export const deskItems = (iv: boolean, d: DeskData = DESK): DeskItem[] => d.items.filter((x) => iv || !x.iv);

/** "?" balonu ipucu (onaysız → null). */
export const deskHint = (d: DeskData = DESK): string | null => (d.approved && d.hint ? d.hint : null);
/** Öğeye dokununca balon satırı (onaysız → null). */
export function deskItemLine(id: DeskItemId, d: DeskData = DESK): string | null {
  if (!d.approved) return null;
  return d.items.find((x) => x.id === id)?.line ?? null;
}
/** Danışmanın adı (onaylı ad; Cenk 2026-12-14). */
export const deskName = (d: DeskData = DESK) => d.name;

/**
 * İpucu balonu zamanlaması (lobi açıkken): ilk `first` sn sonra `on` sn görünür, sonra her `every` sn'de bir.
 * Saf (sahne saatinden sn); negatif/NaN → görünmez.
 */
export const HINT_TIME = { first: 2.5, on: 4, every: 11 } as const;
export function hintShown(t: number, T: { first: number; on: number; every: number } = HINT_TIME): boolean {
  if (!Number.isFinite(t) || t < T.first) return false;
  return (t - T.first) % T.every < T.on;
}
