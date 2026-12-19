import MODES_ from '../data/modes.json';
import { LOSE } from '../data';
import { MODES, type ModeId } from './mode';
import type { Cond, Line } from './lines/types';

/**
 * Satır kapısı (Cenk 2026-12-19: "survivor hikâyeden bağımsız olmalı"). Saf: Phaser yok, kayıt yok. Profil mod
 * verisinden (`modes.json` `lines` → `lineRules`); `none` ya da `ivOnly` profilin takvimli günü (?iv=0, Hikâye motoru)
 * `null`: satır defteri bütün satırlarla çalışır, oyun bayt bayt bugünkü. Kural yalnız düşürür, yeni satır eklemez;
 * uygun satırı kalmayan yuva susar. `if survivor` dalı yok: hangi satırın düşeceği veride.
 */
export interface LineRule {
  ivOnly?: boolean;
  /** false: gün içi ara sahne (mid.json) oynamaz, olay doğrudan işler (seçim sahnesi ve ilişki etkisi de yok) */
  mid?: boolean;
  /** false: kovulma sahnesi (fired.json) ve fesih metni (lose.json + kapanış satırları) yok */
  fired?: boolean;
  /** grup adı önekleri (`Line.group`): bu gruplardan satır gelmez */
  groups?: string[];
  /** bu koşul alanlarından birini taşıyan satır gelmez (gün, hafta, deneme, ilişki, Gün Defteri…) */
  cond?: (keyof Cond)[];
  /** bu bağlam etiketlerinden birini (olumlu) isteyen satır gelmez; `:` ile biten öğe önektir (`day:`) */
  tags?: string[];
  /** metinde bu öneklerden biriyle başlayan sözcük geçen satır gelmez (Türkçe küçük harf) */
  words?: string[];
  /** bu öneklerle başlayan sözcük `words` sayılmaz (`dünya`, `pazarlık`) */
  except?: string[];
}

const RULES = (MODES_ as unknown as { lineRules: Record<string, LineRule | null> }).lineRules;

/** Run'ın satır kapısı: mod verisinden; `none` ya da ivOnly + mülakat dışı → null. */
export function lineRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): LineRule | null {
  if (!cfg) return null;
  const r = RULES[MODES[cfg.mode]?.lines ?? 'none'] ?? null;
  if (!r) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

/** Metindeki sözcükler (Türkçe küçük harf; harf dışı her şey ayırıcı: kesme işareti, tırnak, noktalama). */
export const wordsOf = (text: string) =>
  text
    .toLocaleLowerCase('tr')
    .split(/[^a-zçğıöşüâîû]+/)
    .filter(Boolean);

/** Metin kuralın sözcük listesine değiyor mu (gün ve hafta atfı). */
export function wordHit(text: string, r: LineRule): boolean {
  const W = r.words ?? [];
  if (!W.length) return false;
  const X = r.except ?? [];
  return wordsOf(text).some((w) => W.some((p) => w.startsWith(p)) && !X.some((p) => w.startsWith(p)));
}

const tagHit = (t: string, L: readonly string[]) =>
  !t.startsWith('!') && L.some((x) => (x.endsWith(':') ? t.startsWith(x) : t === x));

/** Satır bu kuralla gösterilebilir mi. Kural yoksa hep evet. */
export function lineOk(l: Line, r: LineRule | null | undefined): boolean {
  if (!r) return true;
  if (r.groups?.some((g) => l.group === g || l.group.startsWith(g.endsWith('.') ? g : `${g}.`))) return false;
  const c = l.when;
  if (c && r.cond?.some((k) => c[k] !== undefined)) return false;
  if (c?.tags && r.tags?.length && c.tags.some((t) => tagHit(t, r.tags!))) return false;
  return !wordHit(l.text, r);
}

/**
 * Kovulma kapalıyken (`fired: false`) run sonu metni: yalnız ölüm sebebi (`lose.json`), fesih ve kapanış satırları
 * yok; satır kuralın sözcüklerine değiyorsa boş (karne kendi çıkış sebebini yazar).
 */
export function loseText(killer: string | null | undefined, r: LineRule | null | undefined): string {
  const t = (killer ? LOSE[killer] : undefined) ?? LOSE.zombie ?? '';
  return r && wordHit(t, r) ? '' : t;
}
