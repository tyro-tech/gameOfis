/**
 * Ulti düğmesinin yeri (Cenk 2026-12-01: "sağ elle sürüklerken düğme parmağın altında kalıyor"): varsayılan SOL alt
 * (sol başparmak basar), Ayarlar > Oyun "Ulti düğmesi: Sol / Sağ" ile sağ (solaklar). Oyun kolonuna bağlı
 * (en çok 480 px), güvenli alan içinde, kenardan 16 px; görsel Ø64, merkez kenardan 16 + 32 px. Saf (birim testli).
 */
export type UltiSide = 'L' | 'R';
export const ULTI_SIDE_DEFAULT: UltiSide = 'L';
export const sideLabel = (s: UltiSide) => (s === 'L' ? 'Sol' : 'Sağ');

/** düğme merkezinin x'i (CSS px) */
export function ultiBtnX(W: number, side: UltiSide, sa: { left: number; right: number }) {
  const col = Math.min(W, 480),
    colL = W / 2 - col / 2,
    colR = W / 2 + col / 2;
  return side === 'L' ? Math.round(colL + 16 + sa.left + 32) : Math.round(colR - 16 - sa.right - 32);
}
