import { Audio } from './audio';
import { renderCue, type Note } from './cue-synth';

export { renderCue, type Note } from './cue-synth';

/**
 * Boss giriş sahnesinin sesi (Cenk 2026-12-22; notalar `art/*-entrance.ts`). Efekt kanalından geçer (Ayarlar düzeyi);
 * ses kapalıyken ve test/sessiz kipte (`Audio.ambient()` null) hiç düğüm kurulmaz.
 */

/** Oyunda çal. Döner: gerçekten kuruldu mu (ses kapalı, test kipi ya da bağlam uykudaysa hayır). */
export function playCue(notes: readonly Note[] | undefined, gain = 1): boolean {
  if (!notes?.length) return false;
  const a = Audio.ambient();
  if (!a) return false;
  renderCue(a.ac, a.sfx, notes, a.ac.currentTime + 0.005, gain);
  return true;
}
