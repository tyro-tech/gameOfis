import { DOSSIER, type Dossier, type Mood } from '../data';
import { Rng } from './rng';

/**
 * Karakter dosyası (docs/design/dynamic-variety.md katman 3–4): her karakterin konuşkanlığı, baş belası düşmanı, zaafı ve
 * ruh halleri. Ruh hali her mesai gün + run + karakterle tohumlu, ağırlıklı seçilir; dünküyle aynısı gelmez.
 */
export function dossierOf(persona: string): Dossier {
  return DOSSIER[persona] ?? DOSSIER.pinar;
}

/** Bugünün ruh hali. */
export function pickMood(persona: string, day: number, runs: number, last?: string | null): Mood {
  const L = dossierOf(persona).mood,
    c = L.filter((m) => m.id !== last),
    pool = c.length ? c : L,
    rng = new Rng(
      (day + 1) * 15485863 + runs * 3571 + [...persona].reduce((a, ch) => a * 37 + ch.charCodeAt(0), 11),
    ),
    total = pool.reduce((a, m) => a + m.w, 0);
  let x = rng.next() * total;
  for (const m of pool) if ((x -= m.w) < 0) return m;
  return pool[pool.length - 1];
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
