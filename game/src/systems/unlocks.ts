import type { PersonaId } from '../data';
import type { SaveData } from './save';

/**
 * Persona kilitleri (2026-11-29, Cenk): Pınar ve Serkan baştan açık; Mahmut ve İbo erken ve tematik açılır.
 * Koşul kayıttaki sayaçlardan okunur (ayrı "açıldı" bayrağı yok); `seenUnlock` yalnızca açılış töreninin
 * (başlıkta "İK ONAYLADI" damgası) bir kez gösterilmesi için.
 */
export interface Unlock {
  /** kilitli kartta yazan koşul */
  hint: string;
  need: number;
  have: (sv: SaveData) => number;
}
export const UNLOCK: Partial<Record<PersonaId, Unlock>> = {
  mahmut: { hint: "İlk Fesih Bildirimi'nde açılır", need: 1, have: (sv) => sv.fesih },
  ibo: { hint: "İlk kez 18:00'e ulaşınca açılır", need: 1, have: (sv) => sv.wins },
};

export function isUnlocked(id: PersonaId, sv: SaveData) {
  const u = UNLOCK[id];
  return !u || u.have(sv) >= u.need;
}
/** "3/5" gibi ilerleme; tek adımlık koşulda boş. */
export function progress(id: PersonaId, sv: SaveData) {
  const u = UNLOCK[id];
  return !u || u.need <= 1 ? '' : `${Math.min(u.have(sv), u.need)}/${u.need}`;
}
/** Açılmış ama töreni henüz gösterilmemiş personalar. */
export function freshUnlocks(sv: SaveData): PersonaId[] {
  return (Object.keys(UNLOCK) as PersonaId[]).filter(
    (id) => isUnlocked(id, sv) && !sv.seenUnlock.includes(id),
  );
}
