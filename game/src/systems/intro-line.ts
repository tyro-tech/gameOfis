import { PERSONA, QUIP, type PersonaId } from '../data';
import { DAY_TAGS, pools } from './speech-ctx';
import { freshPick, layerRng } from './gen';

/**
 * Günün giriş cümlesi (Cenk 2026-12-01: "karakterler her gün aynı giriş cümlesiyle mesaiye başlamasın").
 * Seçim ekranındaki balon ve mesai başı cut-in'i aynı cümleyi kullanır. Havuz: personanın mottosu (`q`) +
 * onaylı `start` replikleri (quip.json; o günün etiketli satırları, ör. `start@pzt`, yalnız o gün). Yeni satır yok.
 * Saf fonksiyon (Math.random yok): aynı kayıt + geçmiş aynı cümleyi verir.
 */
export const motto = (id: PersonaId) => PERSONA[id].q.replace(/^"|"$/g, '');

export function introPool(id: PersonaId, day: number): string[] {
  const tags = new Set<string>([DAY_TAGS[day % 5]]);
  const { tagged, plain } = pools(QUIP[id], 'start', tags);
  return [...new Set([motto(id), ...tagged, ...plain])];
}

/**
 * Günün cümlesi: ilk mesai motto; sonra çekirdekle (systems/gen.ts) taze seçim: katman tohumu (gün + mesai + persona)
 * ve geçmiş (son 6 cümle; bir önceki hiç gelmez, yakın geçmiş az gelir). Geçmiş mesai başında yazılır (GameScene),
 * böylece seçim ekranı, cut-in ve oyun aynı mesai için aynı cümleyi görür.
 */
export function introLine(id: PersonaId, day: number, runs: number, recent: readonly string[] = []): string {
  const L = introPool(id, day);
  if (runs <= 0) return L[0];
  return freshPick(
    L,
    (t) => t,
    () => 1,
    recent,
    layerRng('intro', id, day, runs).next(),
  );
}
