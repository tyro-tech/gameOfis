import MODES_ from '../data/modes.json';
import { ED, WD, clockStr } from '../data';
import { ENAME } from './catalog';
import { killerOwner } from './fired';
import { MODES, type ModeId } from './mode';

/**
 * Run sonu karnesi rapor satırları (E, docs/design/research/2026-12-17-survivor-mechanics-gap.md §E). Saf: Phaser yok,
 * `Save` yok, RNG yok. Girdi run bittiğinde sahnenin elindeki olgular (silah başına hasar `GameScene.stats`, eldeki
 * silahlar, öldüren tip, oyun saati); oyun simülasyonuna hiçbir şey yazmaz.
 * - Profil mod verisinden (`modes.json` `karne` alanı → `karneRules`); `none` = satır yok (Hikâye, Fazla Mesai, Vaka,
 *   eğitim kartı bugünkü gibi). `ivOnly`: yalnız Mülakat Günü run'ında.
 * - En verimli kalem: silahlar (WD) hasara göre; evrim, taban silahın hasarını devralır (evrim anında sayaç bölünmesin).
 *   Pay tüm kaynakların toplamına göre (ulti, pasif vuruşları dahil), bu yüzden satırların toplamı %100 olmayabilir.
 * - Çıkış sebebi: yalnız 18:00'den önce biten run'da; öldüren tipin görünen adı (boss saldırısı → boss) + oyun saati.
 */
export interface KarneRule {
  ivOnly: boolean;
  /** hasar dökümündeki silah sayısı (ilki En verimli kalem) */
  top: number;
  /** `compact`: sade tek ekran karne (ui/karne-compact.ts); yoksa bugünkü uzun kart */
  layout?: 'compact';
  text: { best: string; cause: string; unknown: string; details?: string; summary?: string };
  /** Narrative yuvası (Çıkış sebebi altına tek satır); approved false iken çıkmaz */
  quip?: { text: string; approved: boolean };
}

const RULES = (MODES_ as unknown as { karneRules: Record<string, KarneRule | null> }).karneRules;

/** Run'ın karne profili: mod verisinden; kapalı ya da ivOnly + mülakat dışı → null. */
export function karneRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): KarneRule | null {
  if (!cfg) return null;
  const r = RULES[MODES[cfg.mode]?.karne ?? 'none'] ?? null;
  if (!r) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

export interface DmgRow {
  id: string;
  name: string;
  icon: string;
  dmg: number;
  /** tüm kaynakların toplamına oranı (0–1) */
  share: number;
}

const fin = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

type WeaponLook = Record<string, { name: string; icon: string; evo?: unknown; base?: unknown } | undefined>;

/**
 * Silah başına hasar dökümü: en çok `top` satır, hasara göre azalan (eşitlikte id sırası: belirlenimci). Silah olmayan
 * kaynaklar (ulti, pasif) yalnız toplamda. Evrimli silah eldeyse taban silahın hasarı onun satırına eklenir.
 */
export function dmgRows(
  stats: Record<string, number> | null | undefined,
  owned: Record<string, number> | null | undefined,
  top: number,
  wd: WeaponLook = WD as unknown as WeaponLook,
): { rows: DmgRow[]; total: number } {
  const evoOf: Record<string, string> = {};
  for (const id of Object.keys(owned ?? {})) {
    const d = wd[id],
      base = d?.evo && typeof d.base === 'string' ? d.base : null;
    if (base) evoOf[base] = id;
  }
  let total = 0;
  const by: Record<string, number> = {};
  for (const [k, v] of Object.entries(stats ?? {})) {
    const d = fin(v);
    if (!d) continue;
    total += d;
    if (!wd[k]) continue;
    const id = evoOf[k] ?? k;
    by[id] = (by[id] ?? 0) + d;
  }
  const n = Math.max(0, Math.floor(fin(top)));
  const rows = Object.entries(by)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, n)
    .map(([id, dmg]) => ({
      id,
      name: wd[id]?.name ?? id,
      icon: wd[id]?.icon ?? '',
      dmg,
      share: total > 0 ? dmg / total : 0,
    }));
  return { rows, total };
}

export interface ExitCause {
  /** öldüren tip (boss saldırısıysa boss'un tipi) */
  id: string;
  name: string;
  /** oyun saati "HH:MM" */
  clock: string;
}

/** Öldüren tipin görünen adı: katalog adı, boss'ta `ed.json name`; bilinmiyorsa null. */
export function killerName(k: string): string | null {
  const id = killerOwner(k);
  return ENAME[id] ?? ED[id]?.name ?? null;
}

/** Çıkış sebebi: 18:00'e ulaşıldıysa (`done`) null; değilse öldüren + saat. Ad bilinmiyorsa `unknown`. */
export function exitCause(
  done: boolean,
  killer: string | null | undefined,
  t: number,
  unknown: string,
): ExitCause | null {
  if (done) return null;
  const k = killer || 'zombie',
    id = killerOwner(k);
  return { id, name: killerName(k) ?? unknown, clock: clockStr(Number.isFinite(t) ? t : 0) };
}

export interface KarneReport {
  layout: KarneRule['layout'];
  text: KarneRule['text'];
  rows: DmgRow[];
  total: number;
  cause: ExitCause | null;
  /** onaylı Narrative satırı (yoksa null) */
  quip: string | null;
}

/** Karnenin rapor satırları (kural yoksa çağrılmaz). */
export function karneReport(
  rule: KarneRule,
  run: {
    stats: Record<string, number> | null | undefined;
    w: Record<string, number> | null | undefined;
    killer: string | null | undefined;
    t: number;
    done: boolean;
  },
): KarneReport {
  const { rows, total } = dmgRows(run.stats, run.w, rule.top),
    cause = exitCause(run.done, run.killer, run.t, rule.text.unknown),
    q = rule.quip;
  return {
    layout: rule.layout,
    text: rule.text,
    rows,
    total,
    cause,
    quip: cause && q?.approved && q.text.trim() ? q.text : null,
  };
}

/** Hasar sayısı: binlik nokta (1234567 → "1.234.567"); sonlu değilse "0". */
export const dmgStr = (v: number) => String(Math.round(fin(v))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Pay yazısı: 0,62 → "%62"; hasar varken %1'in altı "%1" (sıfır görünmesin). */
export const shareStr = (s: number) => {
  const v = fin(s);
  return `%${v > 0 ? Math.max(1, Math.round(v * 100)) : 0}`;
};
