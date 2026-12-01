/**
 * Terfi seçiminden sonra kısa nefes (Cenk 2026-12-01: "kart seçince parmağı kaldırıp yeniden koymadan yürünmüyor,
 * hasar yeniyor"): dünya `PICK_SLOW` sn yavaş başlar (×`PICK_SLOW_MIN`'den ×1'e doğrusal; kahraman ve silahlar tam
 * hız), kahraman `PICK_GRACE` sn hasar almaz. ONAY mührü inerken ekrana basan parmak bırakılmadan joystick'e
 * devredilir (`GameScene.handJoy`). Saf yardımcı (birim testli).
 */
export const PICK_SLOW = 0.7,
  PICK_SLOW_MIN = 0.35,
  PICK_GRACE = 0.5;

/** kalan yavaşlama süresi (sn) → dünya zaman çarpanı */
export function pickSlowMul(left: number) {
  if (!(left > 0)) return 1;
  const k = Math.min(1, left / PICK_SLOW);
  return 1 - (1 - PICK_SLOW_MIN) * k;
}
