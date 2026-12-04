import type { PersonaId } from '../data';
import { layerRng } from './gen';
import { LINES, line, peek, streamOpt } from './lines/book';
import { STREAM, type LineMemory } from './lines/memory';
import type { Line, PickCtx } from './lines/types';
import { DAY_TAGS } from './speech-ctx';

/**
 * Günün giriş cümlesi (Cenk 2026-12-01: "karakterler her gün aynı giriş cümlesiyle mesaiye başlamasın").
 * Seçim ekranındaki balon ve mesai başı cut-in'i aynı cümleyi kullanır. Havuz: personanın mottosu (`cut motto`) +
 * onaylı `start` replikleri (`bark start`; o günün etiketli satırları, ör. `start@pzt`, yalnız o gün). Yeni satır yok.
 * Satır motorundan (D2): akış `cut:<persona>:intro` (policy.json `intro`: son 6, bant yok: hepsi eşit), katman tohumu
 * (gün + mesai + persona). Aynı kayıt + geçmiş aynı cümleyi verir.
 */
const mottoCtx = (id: string): PickCtx => ({ ch: 'cut', who: id, on: 'motto' });
export const motto = (id: PersonaId) => line(mottoCtx(id))?.text ?? '';

/** Bugünün aday havuzu bağlamı: motto + günün start satırları. */
export const introCtx = (id: string, day: number): PickCtx => ({
  ...mottoCtx(id),
  also: [['bark', 'start']],
  tags: new Set([DAY_TAGS[day % 5]]),
});

/**
 * Günün cümlesi (hafızaya yazmaz: seçim ekranı, cut-in ve oyun aynı mesai için aynı cümleyi görür; mesai başında
 * `noteIntro`). İlk mesai motto.
 */
export function introPick(id: PersonaId, day: number, runs: number, mem: LineMemory = LINES): Line | null {
  if (runs <= 0) return line(mottoCtx(id));
  return peek(
    introCtx(id, day),
    STREAM.intro(id),
    streamOpt('intro'),
    layerRng('intro', id, day, runs).next(),
    mem,
  );
}
export const introLine = (id: PersonaId, day: number, runs: number, mem: LineMemory = LINES) =>
  introPick(id, day, runs, mem)?.text ?? motto(id);
/** Mesai başı: günün cümlesi geçmişe (sonraki mesailer bir süre getirmez). */
export const noteIntro = (id: PersonaId, l: Line, mem: LineMemory = LINES) =>
  mem.note(STREAM.intro(id), l, streamOpt('intro'));
