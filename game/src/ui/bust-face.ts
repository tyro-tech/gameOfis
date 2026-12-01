import type Phaser from 'phaser';
import type { PersonaId } from '../data';
import { HERO_H, HERO_W, heroBust } from './heroArt';

/**
 * Portre yuvaları büstten (Cenk 2026-12-02: "Pınar'ın yeni resmi … her yerde"): HUD sol üst, özel terfi kartının
 * ikonu, Sicil listesi. Eskiden saha sprite'ının başı kırpılıyordu; artık `ui/heroArt.ts heroBust` (64×72, on
 * persona aynı çizim dili; Pınar kulaklıklı) tam sayı ölçekle pencereden gösterilir. Saha sprite'ı değişmez.
 * Pencere: yuva genişliğinde ortalanır, üstten `BUST_TOP` px (topuz/tepe dışarıda, saç çizgisi içeride); yuva
 * yeterince uzunsa omuzlar da girer (Sicil 44×52 → kafa + omuz, HUD 36×36 → kafa).
 */
export const BUST_TOP = 8;

export interface BustWin {
  x: number;
  y: number;
  w: number;
  h: number;
  /** tam sayı ölçek (≥ 1) */
  s: number;
}

/** `w`×`h` (CSS px) yuvaya `scale` (tam sayıya yuvarlanır) ile sığan büst penceresi (büst pikseli) */
export function bustWindow(w: number, h: number, scale = 1): BustWin {
  const s = Math.max(1, Math.floor(Number.isFinite(scale) ? scale : 1)),
    cw = Math.max(1, Math.min(HERO_W, Math.floor(w / s))),
    ch = Math.max(1, Math.min(HERO_H, Math.floor(h / s)));
  return {
    x: Math.round((HERO_W - cw) / 2),
    y: Math.max(0, Math.min(HERO_H - ch, BUST_TOP)),
    w: cw,
    h: ch,
    s,
  };
}

/** büst dokusu (başlık ve kahraman girişiyle aynı anahtar: `herobust_<id>`) */
export function bustKey(scene: Phaser.Scene, id: PersonaId) {
  const key = `herobust_${id}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, heroBust(id).canvas);
  return key;
}

/** büst portresi: sol üst köşesi (x, y), `w`×`h` yuvayı doldurur (kırpılmış, tam sayı ölçek) */
export function bustImage(
  scene: Phaser.Scene,
  id: PersonaId,
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1,
) {
  const b = bustWindow(w, h, scale);
  return scene.add
    .image(Math.round(x - b.x * b.s), Math.round(y - b.y * b.s), bustKey(scene, id))
    .setOrigin(0)
    .setCrop(b.x, b.y, b.w, b.h)
    .setScale(b.s);
}
