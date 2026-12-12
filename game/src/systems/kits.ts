/**
 * Faz D karakter kiti (docs/design/character-kits.md): persona başına imza silahı, 2 yakın silah (yeni silah teklif
 * ağırlığı × `nearW`), 1 yasak silah, imza değiştiricileri (wd.json `mods` a/b/c/d = m1..m4) ve terfi başı stat
 * basamağı. Saf (Vitest): sahne bilmez. Veri `data/kits.json`; `on: 0` → kit yok (bugünkü davranış).
 *
 * METİN KURALI: m3/m4 kart adları, stat ve arayüz satırları ekip onaylı (`approved: true`); `false` iken c/d dalı
 * teklif edilmez ve stat satırı yazılmaz (kapı testi `kits.test.ts`).
 */
import KITS_ from '../data/kits.json';
import { EVOS, WD, type Branch, type ModFx } from '../data';
import { BAL } from './balance';

export type StatKey = 'spd' | 'hp' | 'cd' | 'magnet' | 'dtk' | 'area' | 'bossDmg' | 'dodge' | 'standDmg';
export interface KitStat {
  key: StatKey;
  /** terfi başına (yüzde anahtarlarında oran: 0,01 = %1; can mutlak) */
  per: number;
  /** tavan (aynı birim, pozitif) */
  cap: number;
  /** "Hız +%{v}" ({v} = per) */
  text: string;
}
export interface Kit {
  imza: string;
  yakin: string[];
  yasak: string[];
  /** yasak pasifler (Murat Bey: kendi adını taşıyan "Murat Bey'in Tepsisi" gelmez; FK2) */
  yasakP?: string[];
  /** imza değiştirici dalları (a = m1 … d = m4) */
  mods: Branch[];
  stat?: KitStat;
  yasakText?: string;
}
export interface KitsData {
  on: number;
  approved: boolean;
  nearW: number;
  sharedOut: string[];
  mod: { fromLv: number; max: number; w: number };
  ui: { imza: string; swap: string };
  kit: Record<string, Kit>;
}
export const KITS = KITS_ as unknown as KitsData;

/** Personanın kiti (kapalıysa ya da kiti yoksa undefined) */
export const kitOf = (persona: string | undefined, d: KitsData = KITS): Kit | undefined =>
  d.on && persona ? d.kit[persona] : undefined;

/** Teklif edilebilir değiştirici dalları: metin onayı yoksa yalnız mevcut Tadil dalları (a/b) */
export const kitBranches = (k: Kit, d: KitsData = KITS): Branch[] =>
  d.approved ? k.mods.filter((b) => !!WD[k.imza]?.mods?.[b]) : k.mods.filter((b) => b === 'a' || b === 'b');

/** imza ailesinden mi (imza silahı ya da evrimi) */
export const isImza = (k: Kit | undefined, id: string) => !!k && (id === k.imza || WD[id]?.base === k.imza);

/** Havuz kuralı: yasak ve başkasının imzası teklif edilmez (elindeyse etkilenmez) */
export function poolAllowed(k: Kit | undefined, id: string, owned: boolean, d: KitsData = KITS): boolean {
  if (!k || owned) return true;
  if (k.yasak.includes(id)) return false;
  return !(d.sharedOut.includes(id) && id !== k.imza);
}
/** Yakın silah: yeni silah teklif ağırlığı çarpanı */
export const nearMul = (k: Kit | undefined, id: string, d: KitsData = KITS) =>
  k?.yakin.includes(id) ? d.nearW : 1;

/**
 * İmza silahının değiştirici için sayılan seviyesi: elde sv; evrimleştiyse en üst (değiştirici evrimde de geçerli,
 * Tadil gibi temel silaha bağlı); yoksa 0.
 */
export function imzaLv(k: Kit, w: Record<string, number>): number {
  if (w[k.imza]) return w[k.imza];
  return EVOS.some((v) => v.w === k.imza && w[v.to]) ? BAL.promo.maxLv : 0;
}

/** Terfi basamağı sayısı: her puan terfisi (sv 1 → 0 basamak) */
export const statSteps = (level: number) => Math.max(0, Math.floor(Number.isFinite(level) ? level : 1) - 1);
/** Toplam stat (tavanlı, aynı birim) */
export const statTotal = (st: KitStat, level: number) => Math.min(st.cap, st.per * statSteps(level));
/**
 * Çarpan (recompute): hız/mıknatıs/alan/boss hasarı/dururken hasar 1 + toplam, bekleme/alınan hasar 1 − toplam;
 * can (`hp`) ve kaçınma (`dodge`) toplamın kendisi (ekleme). Kit yoksa ya da anahtar başkaysa nötr (1 / 0).
 */
export function statMul(k: Kit | undefined, key: StatKey, level: number): number {
  const add = key === 'hp' || key === 'dodge';
  if (!k?.stat || k.stat.key !== key) return add ? 0 : 1;
  const v = statTotal(k.stat, level);
  if (add) return v;
  return key === 'cd' || key === 'dtk' ? 1 - v : 1 + v;
}
const fmt = (x: number) => (Math.round(x * 10) / 10).toLocaleString('tr-TR');
/** Terfi ekranı satırı: "Hız +%1 · toplam +%7" (onaysızken null; can mutlak, diğerleri yüzde) */
export function statLine(k: Kit | undefined, level: number, d: KitsData = KITS): string | null {
  if (!d.approved || !k?.stat) return null;
  const st = k.stat,
    k100 = st.key === 'hp' ? 1 : 100,
    one = st.text.replace('{v}', fmt(st.per * k100)),
    tot = statTotal(st, level),
    sign = st.key === 'cd' || st.key === 'dtk' ? '−' : '+',
    pct = st.key === 'hp' ? '' : '%';
  return tot > 0 ? `${one} · toplam ${sign}${pct}${fmt(tot * k100)}${tot >= st.cap ? ' (tavan)' : ''}` : one;
}

/**
 * Yürürlükteki değiştiricilerin birleşik etkisi: `*Mul` çarpılır, `*Add` toplanır, diğerleri sonraki kazanır.
 * Önbellekli (silah her atışta sorar; aynı dal listesi aynı nesne).
 */
const MERGED = new Map<string, ModFx>();
export function mergedFx(base: string, brs: readonly Branch[]): ModFx | undefined {
  if (!brs.length) return undefined;
  const key = `${base}:${brs.join(',')}`,
    hit = MERGED.get(key);
  if (hit) return hit;
  const out: Record<string, unknown> = {};
  for (const br of brs) {
    const fx = WD[base]?.mods?.[br]?.fx as Record<string, unknown> | undefined;
    for (const [k, v] of Object.entries(fx ?? {})) {
      const prev = out[k];
      if (typeof v === 'number' && typeof prev === 'number' && k.endsWith('Mul')) out[k] = prev * v;
      else if (typeof v === 'number' && typeof prev === 'number' && k.endsWith('Add')) out[k] = prev + v;
      else out[k] = v;
    }
  }
  MERGED.set(key, out as ModFx);
  return out as ModFx;
}
