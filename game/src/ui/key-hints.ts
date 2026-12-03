import Phaser from 'phaser';
import { COL, FONT_BODY } from './theme';

/**
 * Tuş ipuçları satırı (docs/ux/layout-system.md §4.2-H, §5, §6.1): `[W][A][S][D] Hareket · [E] Ulti · [Esc] Mola`.
 * Yalnız masaüstü + fare/klavye modunda çizilir (dokunmatikte çağrılmaz). Tuş kapağı 18 yüksek (Rubik 800 12, en az
 * 18 geniş), etiket Rubik 700 12 soluk; öğeler arası 16. Konum: `align` ile x sol/orta/sağ kenar, y satırın üstü.
 */
export type KeyItem = [keys: string[], label: string];

const CAP_H = 18,
  CAP_PAD = 5,
  CAP_GAP = 4,
  ITEM_GAP = 16;

/** Tek tuş kapağı (rozet): koyu kutu + açık kenar; terfi kartı numarası, Esc kapağı da bunu kullanır. */
export function keyCap(scene: Phaser.Scene, x: number, y: number, label: string, h = CAP_H) {
  const t = scene.add
    .text(0, 0, label, { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: COL.ink })
    .setOrigin(0.5);
  const w = Math.max(h, Math.ceil(t.width) + 2 * CAP_PAD);
  const bg = scene.add.rectangle(0, 0, w, h, 0x2a2438).setStrokeStyle(1, 0x8a83a3);
  const c = scene.add.container(x + w / 2, y + h / 2, [bg, t]);
  c.setSize(w, h);
  return c;
}

export function keyHints(
  scene: Phaser.Scene,
  items: KeyItem[],
  x: number,
  y: number,
  align: 'left' | 'center' | 'right' = 'right',
) {
  const c = scene.add.container(0, 0);
  let cx = 0;
  items.forEach(([keys, label], i) => {
    if (i) cx += ITEM_GAP;
    for (const k of keys) {
      const cap = keyCap(scene, cx, 0, k);
      c.add(cap);
      cx += cap.width + CAP_GAP;
    }
    const t = scene.add
      .text(cx, CAP_H / 2, label, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '700',
        color: COL.muted,
      })
      .setOrigin(0, 0.5);
    c.add(t);
    cx += Math.ceil(t.width);
  });
  const w = cx;
  c.setPosition(Math.round(align === 'right' ? x - w : align === 'center' ? x - w / 2 : x), y);
  c.setSize(w, CAP_H);
  return c;
}
