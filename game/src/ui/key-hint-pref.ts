/**
 * Tuş ipuçları tercihi (docs/ux/layout-system.md §5, §2.2; Ayarlar "Tuş ipuçları: Hep / İlk 3 mesai / Kapalı").
 * Saf: kayıt değeri → mod, mod + yer + mesai sayısı → görünür mü. Tuş ipuçları zaten yalnız masaüstü + fare
 * modunda çizilir; bu tercih onun üstüne gelir.
 * - `hud`: oyun içi köşe satırı ([W][A][S][D] Hareket · [E] Ulti · [Esc] Mola). "İlk 3 mesai" bugünkü kural.
 * - `menu`: başlık, Özlük, Sicil, terfi ekranı satırları. "İlk 3 mesai"de de görünür (öğretici değil, kısayol listesi);
 *   yalnız "Kapalı" gizler.
 */
export type KeyHintMode = 'always' | 'first3' | 'off';
export const KEY_HINT_MODES: readonly KeyHintMode[] = ['always', 'first3', 'off'];
export const KEY_HINT_DEFAULT: KeyHintMode = 'first3';
/** "İlk 3 mesai": oyun içi satır bu kadar mesai görünür */
export const KEY_HINT_RUNS = 3;
export const KEY_HINT_LABEL: Record<KeyHintMode, string> = {
  always: 'Hep',
  first3: 'İlk 3 mesai',
  off: 'Kapalı',
};

export function parseKeyHintMode(v: string | null | undefined): KeyHintMode {
  return KEY_HINT_MODES.includes(v as KeyHintMode) ? (v as KeyHintMode) : KEY_HINT_DEFAULT;
}

/** Ayarlar ◀ ▶: uçlarda durur (stepRow kuralı) */
export function stepKeyHintMode(m: KeyHintMode, dir: 1 | -1): KeyHintMode {
  const i = KEY_HINT_MODES.indexOf(m) + dir;
  return KEY_HINT_MODES[Math.max(0, Math.min(KEY_HINT_MODES.length - 1, i))];
}

export function keyHintsShown(m: KeyHintMode, where: 'hud' | 'menu', runs: number) {
  if (m === 'off') return false;
  if (m === 'always' || where === 'menu') return true;
  return (runs || 0) < KEY_HINT_RUNS;
}
