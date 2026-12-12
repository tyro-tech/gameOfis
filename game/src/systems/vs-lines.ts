/**
 * Boss VS girişi laf çiftleri (kart F5M; onay `docs/production/approvals/2026-12-09-vs-lines.md`, CEO onaylı).
 * Veri `data/vs-lines.json`: `{ "<bossId>": { "<personaId>": { "boss": "...", "hero": "..." } } }` (boss kimliği
 * `ed.json`, persona kimliği `persona.json` anahtarı). Saf modül (Vitest `vs-lines.test.ts`).
 *
 * Çift yalnız iki satır da dolu bir dizgeyse kullanılır; eksik/bozuk çiftte bugünkü onaylı satırlara düşülür (boss
 * sözü `bossq` tırnağı + kahramanın `answerIn` cevabı). Karışık çift (özel boss satırı + genel cevap) yok: iki laf
 * birbirine cevap olarak yazıldı.
 *
 * Hikâye modunda çiftler motorda (`lines/choice-pool.ts vsPool`, `pri 1`; ADR 0021 A3): koşullu boss lafı önce gelir,
 * kart `fixed` ile bu seçimi kullanır. Burası Survivor ve Fazla Mesai yolu.
 */
import VS_LINES_ from '../data/vs-lines.json';

export interface VsPair {
  boss: string;
  hero: string;
}
export type VsLines = Record<string, Record<string, Partial<VsPair> | undefined> | undefined>;

export const VS_LINES = VS_LINES_ as VsLines;

const ok = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0;

/** `type` boss'u × `persona` için onaylı çift; yoksa null. */
export function vsPair(type: string, persona: string, data: VsLines = VS_LINES): VsPair | null {
  const p = data[type]?.[persona];
  return p && ok(p.boss) && ok(p.hero) ? { boss: p.boss.trim(), hero: p.hero.trim() } : null;
}

/**
 * Kartın iki lafı: önce çift, yoksa yedek (`line` boss sözü, `reply` kahramanın cevabı; ikisi de bugünkü onaylı
 * satırlar). `src` test ve rapor için.
 */
export function vsSay(
  type: string,
  persona: string,
  fallback: { line: string; reply: string },
  data: VsLines = VS_LINES,
): { line: string; reply: string; src: 'pair' | 'fallback' } {
  const p = vsPair(type, persona, data);
  if (p) return { line: p.boss, reply: p.hero, src: 'pair' };
  return { line: fallback.line, reply: fallback.reply, src: 'fallback' };
}
