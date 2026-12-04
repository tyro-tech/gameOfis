import LINE_IDS from '../data/lines/ids.json';
import { Rng } from './rng';

/**
 * Dinamik üretim çekirdeği (docs/design/dynamic-variety.md → "Çekirdek algoritma"). Her olasılık katmanı (ruh hali, giriş
 * cümlesi, sabah durumu, varış, olay…) aynı iki parçayı kullanır:
 *
 * 1) Tohum ağacı: kök = gün + mesai + persona; her katman adıyla kendi alt tohumunu türetir. Katmanlar birbirinden
 *    bağımsızdır (birine satır eklemek ötekinin sonucunu değiştirmez) ama aynı kayıt aynı günü üretir (test edilir).
 * 2) Taze seçim: etkin ağırlık = veri ağırlığı × tazelik. Bir önceki seçim (havuzda başkası varsa) yasak; daha
 *    eskiler yaşla toparlanır: tazelik = ((yaş + 1) / (HIST_CAP + 1))^1,5 (yaş 0 = bir önceki; 2 mesai önce ≈ %15,
 *    6 mesai önce ≈ %80, hiç görülmemiş %100). Böylece "dünkü gelmez", "geçen hafta görülen az gelir".
 *    Geçmiş kayıtta katman başına son HIST_CAP seçim (`Save.data.hist`).
 * Saf modül: Math.random yok, Phaser yok.
 */
export const FRESH_POW = 1.5;
export const HIST_CAP = 6;

/** FNV-1a: metin → 32 bit. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Katmanın tohumu: aynı (katman, persona, gün, mesai) → aynı sayı. */
export function layerSeed(layer: string, persona: string, day: number, runs: number) {
  return hash(`${layer}|${persona}|${day}|${runs}`) || 1;
}
export const layerRng = (layer: string, persona: string, day: number, runs: number) =>
  new Rng(layerSeed(layer, persona, day, runs));
/**
 * Run içi ayrı akış (Faz 3 R21 adım 1): aynı run tohumundan adıyla türeyen bağımsız Rng (ör. `'card'`: terfi kartları).
 * Bir akıştaki çağrı sayısı ötekini kaydırmaz; aynı tohum + ad → aynı dizi.
 */
export const streamRng = (seed: number, name: string) => new Rng(hash(`${name}|${seed >>> 0}`) || 1);

/** Tazelik çarpanı: recent[0] en yeni seçim. Hiç görülmemiş = 1. */
export function freshness(id: string, recent: readonly string[]) {
  const age = recent.indexOf(id);
  if (age < 0 || age >= HIST_CAP) return 1;
  return Math.pow((age + 1) / (HIST_CAP + 1), FRESH_POW);
}

/**
 * Taze ağırlıklı seçim. `recent[0]` (bir önceki) havuzda başka aday varsa hiç gelmez; ötekiler tazelikle çarpılır.
 * r: [0,1) rastgele sayı.
 */
export function freshPick<T>(
  items: readonly T[],
  id: (t: T) => string,
  w: (t: T) => number,
  recent: readonly string[],
  r: number,
): T {
  if (items.length <= 1) return items[0];
  const last = recent[0];
  const pool = items.some((t) => id(t) !== last) ? items.filter((t) => id(t) !== last) : items;
  const ws = pool.map((t) => Math.max(0, w(t)) * freshness(id(t), recent));
  const total = ws.reduce((a, b) => a + b, 0);
  if (total <= 0) return pool[Math.floor(r * pool.length) % pool.length];
  let x = r * total;
  for (let i = 0; i < pool.length; i++) if ((x -= ws[i]) < 0) return pool[i];
  return pool[pool.length - 1];
}

/** Katman geçmişi (kayıtta): anahtar `katman:persona`, en yeni başta. */
export type Hist = Record<string, string[]>;
export const histKey = (layer: string, persona: string) => `${layer}:${persona}`;
export function recentOf(hist: Hist | undefined, layer: string, persona: string): string[] {
  return hist?.[histKey(layer, persona)] ?? [];
}
/**
 * Seçimi geçmişe yaz (aynı mesaide iki kez çağrılırsa tekrar eklemez). cap: katmanın hafıza boyu (varsayılan
 * HIST_CAP; replik katmanları gibi mesai başına çok seçim yapanlar daha uzun tutar, systems/muhabbet.ts).
 */
export function remember(hist: Hist, layer: string, persona: string, id: string, cap = HIST_CAP) {
  const k = histKey(layer, persona),
    L = hist[k] ?? [];
  if (L[0] === id) return hist;
  hist[k] = [id, ...L.filter((x) => x !== id)].slice(0, cap);
  return hist;
}
/** Eski satır kimliği: metnin özeti (F3 öncesi kayıtlar bunu tutar; kimlik defterinin anahtarı). */
export const legacyLineId = (text: string) => hash(text).toString(36);

let canon: Map<string, string> | null = null;
/**
 * Eski kimlik → kalıcı kimlik (satır kimlik defteri `data/lines/ids.json`, systems/lines/ids.ts). Aynı metin birden
 * çok grupta varsa defterdeki ilk yer (eski kimlik de tekti). Defterde yoksa eski kimlik olduğu gibi.
 */
export function lineIdOf(legacy: string): string {
  if (!canon) {
    canon = new Map();
    for (const [g, L] of Object.entries(LINE_IDS as Record<string, (string | null)[]>))
      L.forEach((h, i) => h !== null && !canon!.has(h) && canon!.set(h, `${g}.${i + 1}`));
  }
  return canon.get(legacy) ?? legacy;
}
/**
 * Metin satırının kalıcı kimliği (kayıtta metin değil bu tutulur): defterdeki satır → okunur id
 * (`quip.pinar.hurt.3`; metin düzeltilince değişmez), defterde olmayan metin → metnin özeti.
 */
export const lineId = (text: string) => lineIdOf(legacyLineId(text));
