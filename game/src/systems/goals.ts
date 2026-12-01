/**
 * Evrim reçeteleri ve "sonraki hedef" (R2 + R4, docs/ux/faz1-cards-hints-retry.md R2.3, R2.4, R4.1).
 * Saf: sahne, RNG bilmez; kayıt yalnız parametre olarak gelir. Mola (reçete satırı), Sicil (keşfedilen evrimler)
 * ve tutanak (sonraki hedef) aynı kaynağı okur: `SaveData.evoSeen`.
 *
 * Metin kuralı: hedef satırı onaylı şablon gelene kadar yalnız nötr veridir (ad + sayı, espri yok).
 */
import { EVOS, PD, PERSONA, WD, type PersonaId } from '../data';
import { EVO_LV } from './progression';
import type { SaveData } from './save';
import { ORDER, UNLOCK, isUnlocked, progress } from './unlocks';

/** Evrimi keşfedildi diye işaretle; yeni keşifse true (çağıran kaydı yazar). */
export function markEvoSeen(sv: Pick<SaveData, 'evoSeen'>, to: string) {
  const seen = (sv.evoSeen ??= []);
  if (seen.includes(to)) return false;
  seen.push(to);
  return true;
}
/** keşfedilmiş mi (eski kayıtta liste yok → hiçbiri) */
export const evoKnown = (sv: Pick<SaveData, 'evoSeen'>, to: string) => !!sv.evoSeen?.includes(to);

export interface Recipe {
  /** temel silah, eş pasif, sonuç (evos.json) */
  w: string;
  p: string;
  to: string;
  /** silahın şu anki seviyesi */
  lv: number;
  /** eş pasif elde mi */
  hasP: boolean;
  /** sonuç keşfedildi mi (değilse "?") */
  seen: boolean;
}
/** evrime yakınlık: silah seviyesi (EVO_LV'ye kadar) + eş pasif (1); EVO_LV + 1 = hazır */
export const recipeScore = (r: Pick<Recipe, 'lv' | 'hasP'>) => Math.min(r.lv, EVO_LV) + (r.hasP ? 1 : 0);

/**
 * Taşınan silahların reçeteleri: yalnız tarifi olan ve evrimleşmemiş silahlar, evrime en yakın üstte
 * (eşitlikte silah sırası korunur).
 */
export function recipes(
  w: Record<string, number>,
  pas: Record<string, number>,
  sv: Pick<SaveData, 'evoSeen'>,
): Recipe[] {
  const out: Recipe[] = [];
  for (const [id, lv] of Object.entries(w)) {
    const v = EVOS.find((x) => x.w === id);
    if (!v || w[v.to]) continue;
    out.push({ w: v.w, p: v.p, to: v.to, lv, hasP: (pas[v.p] ?? 0) > 0, seen: evoKnown(sv, v.to) });
  }
  return out
    .map((r, i) => ({ r, i }))
    .sort((a, b) => recipeScore(b.r) - recipeScore(a.r) || a.i - b.i)
    .map((x) => x.r);
}

/** Sicil: keşfedilen evrimler, evos.json sırasıyla */
export function seenEvos(sv: Pick<SaveData, 'evoSeen'>) {
  return EVOS.filter((v) => evoKnown(sv, v.to));
}

export interface Goal {
  /** kaynak: evrim yakın · persona kilidi · evrim keşfi · Sicil rekoru */
  kind: 'evo' | 'unlock' | 'evos' | 'record';
  /** nötr veri satırı (ad + sayı) */
  label: string;
  have: number;
  need: number;
  /** sağdaki sayı ("3/6", kilitte unlocks.progress biçimi) */
  count: string;
}
export interface RunEnd {
  persona: PersonaId;
  /** mesai sonundaki silah/pasifler */
  w: Record<string, number>;
  pas: Record<string, number>;
  kills: number;
}

/**
 * Tutanakta tek hedef. Sıra: **evrim yakın** (SV ≥ 2 silah, eş pasif ya da seviye eksik; sonuç K1'e göre "?"),
 * **kilit** (en yüksek ilerleme oranlı kilitli persona, eşitlikte ORDER), **evrim keşfi** (keşfedilen/toplam),
 * **Sicil rekoru** (bu personanın en çok ticket'ı). Her zaman bir hedef döner.
 */
export function nextGoal(sv: SaveData, run: RunEnd): Goal {
  const near = recipes(run.w, run.pas, sv).find((r) => r.lv >= 2);
  if (near) {
    const have = recipeScore(near),
      need = EVO_LV + 1;
    return {
      kind: 'evo',
      label: `${WD[near.w].name} + ${PD[near.p].name} → ${near.seen ? WD[near.to].name : '?'}`,
      have,
      need,
      count: `${have}/${need}`,
    };
  }
  let best: { id: (typeof ORDER)[number]; r: number } | null = null;
  for (const id of ORDER) {
    const u = UNLOCK[id];
    if (!u || isUnlocked(id, sv)) continue;
    const r = Math.min(u.have(sv), u.need) / u.need;
    if (!best || r > best.r) best = { id, r };
  }
  if (best) {
    const u = UNLOCK[best.id]!,
      have = Math.min(u.have(sv), u.need);
    return {
      kind: 'unlock',
      label: `${PERSONA[best.id as PersonaId]?.lakap ?? best.id} · ${u.hint}`,
      have,
      need: u.need,
      count: progress(best.id, sv) || `${have}/${u.need}`,
    };
  }
  const n = seenEvos(sv).length;
  if (n < EVOS.length)
    return { kind: 'evos', label: 'Evrimler', have: n, need: EVOS.length, count: `${n}/${EVOS.length}` };
  const rec = Math.max(sv.stats?.per[run.persona]?.bestKills ?? 0, run.kills, 1);
  return {
    kind: 'record',
    label: `${PERSONA[run.persona]?.lakap ?? run.persona} · rekor ticket`,
    have: Math.min(run.kills, rec),
    need: rec,
    count: `${run.kills}/${rec}`,
  };
}
