/**
 * Güvenli alan (çentik, Dynamic Island, home bar) — CSS env(safe-area-inset-*) değerleri.
 * index.html bunları --sat/--sab/--sal/--sar değişkenlerine yazar; burada piksel olarak okunur.
 * iOS 26+ ana ekran uygulamasında sistem, durum çubuğunun altına bulanık bir geçiş çizer (kapatılamaz): üst pay
 * `--sat-blur` kadar büyür (index.html açılış betiği yazar), yoksa üst satırdaki düğme ve yazılar bulanık kalır.
 * Test/önizleme için `?sa=47,34` (üst,alt) ya da `?sa=0,21,47,47` (üst,alt,sol,sağ: yatay çentik) ile taklit edilebilir.
 */
export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
/** `?sa=` değeri → güvenli alan (CSS px): "üst,alt[,sol,sağ]"; eksik, negatif ya da sayı olmayan değer 0 */
export function parseSa(v: string | null | undefined): Insets | null {
  if (!v) return null;
  const [t, b, l, r] = v.split(',').map((x) => Math.max(0, Number(x) || 0));
  return { top: t ?? 0, bottom: b ?? 0, left: l ?? 0, right: r ?? 0 };
}
const fake: Insets | null =
  typeof location !== 'undefined' ? parseSa(new URLSearchParams(location.search).get('sa')) : null;
export function insets(): Insets {
  if (fake) return fake;
  const cs = getComputedStyle(document.documentElement),
    px = (k: string) => parseFloat(cs.getPropertyValue(k)) || 0;
  return {
    top: topInset(px('--sat'), px('--sat-blur')),
    bottom: px('--sab'),
    left: px('--sal'),
    right: px('--sar'),
  };
}
/** üst pay: durum çubuğu varsa altındaki sistem bulanıklığıyla birlikte (yatayda durum çubuğu yok → 0) */
export const topInset = (sat: number, blur: number) => (sat > 0 ? sat + blur : 0);
