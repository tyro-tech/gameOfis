import { DOSSIER, type Dossier, type Mood } from '../data';
import { freshPick, layerRng } from './gen';

/**
 * Karakter dosyası (docs/design/dynamic-variety.md katman 3–4): her karakterin konuşkanlığı, baş belası düşmanı, zaafı ve
 * ruh halleri. Ruh hali her mesai gün + run + karakterle tohumlu, ağırlıklı seçilir; dünküyle aynısı gelmez.
 */
export function dossierOf(persona: string): Dossier {
  return DOSSIER[persona] ?? DOSSIER.pinar;
}

/**
 * Bugünün ruh hali: dinamik üretim çekirdeği (systems/gen.ts) ile katman tohumu + taze seçim. `recent` = son ruh
 * halleri (en yeni başta; eski kayıtta yalnız dünkü `lastMood`). Bir önceki gelmez, yakın geçmiş az gelir.
 */
export function pickMood(
  persona: string,
  day: number,
  runs: number,
  recent?: string | readonly string[] | null,
): Mood {
  const R = typeof recent === 'string' ? [recent] : (recent ?? []);
  return freshPick(
    dossierOf(persona).mood,
    (m) => m.id,
    (m) => m.w,
    R,
    layerRng('mood', persona, day, runs).next(),
  );
}

/** Ruh halinin etkisi (yoksa nötr). */
export function moodOf(persona: string, id: string | null | undefined): Mood | undefined {
  return id ? dossierOf(persona).mood.find((m) => m.id === id) : undefined;
}

/** Düşman lafına cevap verme olasılığı: karakterin konuşkanlığı; baş belasına iki kat (en çok %80). */
export function replyChance(persona: string, enemyType: string): number {
  const d = dossierOf(persona);
  return Math.min(0.8, d.talk * (enemyType === d.nemesis ? 2 : 1));
}
