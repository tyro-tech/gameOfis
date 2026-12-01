/**
 * Evrim reçetesi satırı (R2, docs/ux/faz1-cards-hints-retry.md R2.3 / R2.4): `[silah] + [eş pasif] → [sonuç]`.
 * Mola (taşınan silahlar) ve Sicil (keşfedilen evrimler) ortak kullanır. Kâğıt zemin için koyu mürekkep.
 * K1: sonuç keşfedilene kadar "?" kutusu; eş pasif ikonu her zaman görünür. Pasif elde değilse alfa 0,45 + kesik
 * çerçeve, eldeyse 2 px yeşil alt çizgi (renkten bağımsız: çizgi tipi ayrışır).
 */
import type Phaser from 'phaser';
import { EVOS, PD, WD } from '../data';
import { iconImage } from './icons';
import { FONT_BODY } from './theme';

const INK = '#1b1724',
  DASH = 0x6b6480;

/** kesik çizgili dikdörtgen (1 px, 3 px çizgi / 3 px boşluk) */
export function dashRect(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color = DASH,
  alpha = 1,
) {
  g.fillStyle(color, alpha);
  for (let i = 0; i < w; i += 6) {
    g.fillRect(x + i, y, Math.min(3, w - i), 1);
    g.fillRect(x + i, y + h - 1, Math.min(3, w - i), 1);
  }
  for (let i = 0; i < h; i += 6) {
    g.fillRect(x, y + i, 1, Math.min(3, h - i));
    g.fillRect(x + w - 1, y + i, 1, Math.min(3, h - i));
  }
  return g;
}

export interface RecipeView {
  w: string;
  p: string;
  to: string;
  hasP: boolean;
  seen: boolean;
}

/**
 * Satırın ikon kısmı; (x, cy) sol orta. Dönen `right` son kutunun sağ kenarı. `S` kutu boyu (28 / 24).
 */
export function recipeIcons(scene: Phaser.Scene, x: number, cy: number, r: RecipeView, S = 28) {
  const objs: Phaser.GameObjects.GameObject[] = [],
    g = scene.add.graphics(),
    op = (s: string, cx: number) =>
      scene.add
        .text(cx, cy, s, { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: INK })
        .setOrigin(0.5);
  objs.push(g);
  const icon = (id: string, cx: number) =>
    iconImage(scene, id, cx, cy, S, WD[id]?.icon ?? PD[id]?.icon ?? '');
  let cx = x + S / 2;
  objs.push(icon(r.w, cx));
  cx += S / 2 + 9;
  objs.push(op('+', cx));
  cx += 9 + S / 2;
  const pi = icon(r.p, cx);
  if (r.hasP) g.fillStyle(0x2e8a5c, 1).fillRect(cx - S / 2, cy + S / 2 + 1, S, 2);
  else {
    pi.setAlpha(0.45);
    dashRect(g, cx - S / 2 - 1, cy - S / 2 - 1, S + 2, S + 2);
  }
  objs.push(pi);
  cx += S / 2 + 10;
  objs.push(op('→', cx));
  cx += 10 + S / 2;
  if (r.seen) objs.push(icon(r.to, cx));
  else {
    dashRect(g, cx - S / 2, cy - S / 2, S, S);
    objs.push(
      scene.add
        .text(cx, cy, '?', { fontFamily: FONT_BODY, fontSize: '15px', fontStyle: '900', color: '#6b6480' })
        .setOrigin(0.5),
    );
  }
  return { objs, right: cx + S / 2 };
}

/** evos.json kaydı → görünüm (Sicil: keşfedilen, pasif "elde" sayılır) */
export const seenView = (v: (typeof EVOS)[number]): RecipeView => ({
  w: v.w,
  p: v.p,
  to: v.to,
  hasP: true,
  seen: true,
});
