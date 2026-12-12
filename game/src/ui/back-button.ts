import type Phaser from 'phaser';
import { uiInsets } from '../platform/screen';
import { BACK_H, backBox, backLabel, type BackRect } from './back-box';
import { onBack } from './keys';
import { button } from './theme';

/**
 * Alt ekranların Geri düğmesi (docs/ux/back-button.md): sol üstte koyu ikincil düğme "‹ Geri" (ya da hedef adı:
 * "‹ Modlar", "‹ Ana menü"), ≥ 44 px, güvenli alan içinde; aynı işi PC'de Esc / Backspace yapar (açık modal varken
 * susar, ui/keys.ts `onBack`). Sahne `onBack`'i ayrıca bağlamaz. Konum `ui/back-box.ts`.
 * Dönen `box` içerik yerleşimi için (içerik `backBottom(box)` altından başlar ya da `backClear`).
 */
export function backButton(scene: Phaser.Scene, onTap: () => void, name = 'Geri') {
  const box = backBoxOf(name),
    c = button(scene, box.x + box.w / 2, box.y + BACK_H / 2, box.w, BACK_H, backLabel(name), onTap, false);
  c.setName('backBtn');
  onBack(scene, onTap); // PC: Esc
  return { c, box };
}

/** Düğme yerleşmeden önce kutuyu ister (hub-room yerleşimi, içerik kaydırma): aynı hesap. */
export function backBoxOf(name = 'Geri'): BackRect {
  return backBox(backLabel(name), uiInsets());
}
