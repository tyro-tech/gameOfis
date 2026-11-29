/**
 * Güvenli alan (çentik, Dynamic Island, home bar) — CSS env(safe-area-inset-*) değerleri.
 * index.html bunları --sat/--sab/--sal/--sar değişkenlerine yazar; burada piksel olarak okunur.
 * Test/önizleme için `?sa=47,34` (üst,alt) ile taklit edilebilir.
 */
export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
let fake: Insets | null = null;
{
  const v = new URLSearchParams(location.search).get('sa');
  if (v) {
    const [t, b] = v.split(',').map(Number);
    fake = { top: t || 0, bottom: b || 0, left: 0, right: 0 };
  }
}
export function insets(): Insets {
  if (fake) return fake;
  const cs = getComputedStyle(document.documentElement),
    px = (k: string) => parseFloat(cs.getPropertyValue(k)) || 0;
  return { top: px('--sat'), bottom: px('--sab'), left: px('--sal'), right: px('--sar') };
}
