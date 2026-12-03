/**
 * Terfi ekranı PC tuşları (K4; saf, Vitest: card-keys.test.ts). 1–9 kartı doğrudan seçer; harfler eylem.
 *
 * Atla eskiden S'ydi: WASD ile yürüyen oyuncu kart açılınca S'ye basınca terfiyi atlıyordu (Cenk 2026-12-03, FK2).
 * Yeni tuş K: tek harf (R / X / I kapaklarıyla aynı biçim), WASD ve okların uzağında (sağ el, oklardan ayrı sıra),
 * diyalog seçiminde de K "geç/kes" (ui/choice-panel.ts `cut`). Backspace seçilmedi: ui/keys.ts `onBack`'te Esc ile
 * birlikte "geri" anlamında, Atla ise kartı geri dönüşsüz bırakır; Mac'te de tuşun adı "delete".
 */
export const CARD_KEYS = { reroll: 'R', skip: 'K', kapsam: 'X', detail: 'I' } as const;
export type CardAct = keyof typeof CARD_KEYS;

/** Hareket tuşları: terfi ekranında hiçbir eyleme bağlanmaz (kaza koruması). */
export const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'] as const;

export type CardKey = { pick: number } | { act: CardAct } | null;

/** KeyboardEvent.key → kart seçimi (0 tabanlı) ya da eylem; bilinmeyen tuş null. */
export function cardKey(key: string): CardKey {
  if (/^[1-9]$/.test(key)) return { pick: Number(key) - 1 };
  const k = key.toLowerCase();
  for (const [act, cap] of Object.entries(CARD_KEYS) as [CardAct, string][])
    if (k === cap.toLowerCase()) return { act };
  return null;
}
