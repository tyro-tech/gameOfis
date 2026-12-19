/**
 * T30 boss VS girişini geçme (Cenk 2026-12-19: "pc de entere basınca yada telefonda geç diyebilmeliyim"). Saf, Vitest:
 * vs-skip.test.ts. Kilit süresi `systems/encounter.ts VS.skipLock`; geçiş kartın normal kapanış yolunu kullanır
 * (ui/vs-intro.ts `close`), ayrıca boss ağır çekimini bitirir (UIScene `skip`).
 */

/** PC'de kartı geçen tuşlar (`KeyboardEvent.key`): Enter, Space, Esc. Hareket tuşları (WASD/oklar) geçmez. */
export const VS_SKIP_KEYS = ['Enter', ' ', 'Escape'] as const;

/** Bu tuş VS kartını geçer mi (basılı tutma tekrarı geçmez: kazara geçiş olmasın). */
export function vsSkipKey(key: string, repeat = false) {
  return !repeat && (VS_SKIP_KEYS as readonly string[]).includes(key);
}

/** Köşedeki küçük UI etiketi (mizah satırı değil): dokunmatikte "Geç ▸ Dokun", PC'de "Geç ▸ Enter". */
export function vsSkipLabel(touch: boolean) {
  return touch ? 'Geç ▸ Dokun' : 'Geç ▸ Enter';
}
