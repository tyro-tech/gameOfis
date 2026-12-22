import type { Layout, UltiPlace } from './layout';

/**
 * Ulti düğmesinin yeri (Cenk 2026-12-01: "sağ elle sürüklerken düğme parmağın altında kalıyor"; FB2 düzen sistemi,
 * docs/ux/layout-system.md §4): telefon/tablet ve dokunmatik masaüstünde SOL alt (sol başparmak), masaüstünde fareyle
 * SOL orta Ø80 (altında "E" kapağı). Ayarlar > Oyun "Ulti düğmesi: Sol / Sağ" (fare; solaklar) ya da dokunmatikte
 * "Joystick: Sağ / Sol" (F6B; ulti karşı köşeye) aynı yeri aynalar: sağ alt / sağ orta. Yer `ui/layout.ts` `hud.ulti`'den gelir; burada yalnız aynalama. Saf (birim testli).
 */
export type UltiSide = 'L' | 'R';
export const ULTI_SIDE_DEFAULT: UltiSide = 'L';
export const sideLabel = (s: UltiSide) => (s === 'L' ? 'Sol' : 'Sağ');
/** F6B joystick tarafı: ulti'nin karşı alt köşesi (`play-zones.ts padPlace`); ayar yalnız dokunmatikte */
export const joySide = (ulti: UltiSide): UltiSide => (ulti === 'L' ? 'R' : 'L');
/**
 * Ayarlar taraf satırı (saf): dokunmatikte "Joystick: Sağ / Sol" (ulti karşı köşede, aynı kayıt ters okunur), fareyle
 * "Ulti düğmesi: Sol / Sağ". `show` kayıttaki ulti tarafından satırda yazan değeri verir.
 */
export const sideSetting = (touch: boolean) =>
  touch
    ? {
        label: 'Joystick yeri',
        hint: 'ulti karşı köşeye geçer',
        show: (u: UltiSide) => sideLabel(joySide(u)),
      }
    : { label: 'Ulti düğmesi', hint: undefined, show: (u: UltiSide) => sideLabel(u) };

/** düğmenin yeri (mantıksal px): sol taraf düzenden, sağ taraf onun aynası (güvenli alan payıyla) */
export function ultiPlace(L: Pick<Layout, 'W' | 'safe' | 'hud'>, side: UltiSide): UltiPlace {
  const u = L.hud.ulti;
  if (side === 'L') return { ...u };
  const fromLeft = u.cx - L.safe.l; // sol kenardan (güvenli alan hariç) uzaklık
  return { ...u, cx: L.W - L.safe.r - fromLeft };
}
