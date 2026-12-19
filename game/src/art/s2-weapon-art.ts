import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * S2 silah kareleri (Mülakat evrimleri + Gül imzası; `docs/design/research/2026-12-18-vs-function-map.md` S2). Kodla,
 * pixelkit: 1 px `#15171c` dış çizgi, ışık sol üst, tam sayı ölçek. Zemin açık meşe parke + gri koridor olacağı için
 * (Artist) her kare koyu dış çizgi + doygun bir vurgu rengi taşır: açık zeminde de koyu zeminde de seçilsin.
 * Atlas `sp`'de aynı adla kare yok; doku `s2w` (Boot kurar). Kare adları `<sprite>_<i>`.
 *
 * - `zimba_0` (14×6): Zımba Teli mermisi; çelik zımba teli (U), arkasında camgöbeği hız çizgisi. Mermi dönüşüyle
 *   uçuş yönüne döner (sağa bakan çizim).
 * - `pano_0` (10×10): Post-it Panosu notu; turuncu not, kırmızı raptiye, iki yazı çizgisi (temel sarı post-it'ten ayrı).
 * - `charm_0` (9×8): Gül imzası kalp işareti; tarafa geçen düşmanın başında (pembe kalp, beyaz parıltı).
 */
export const S2_TEX = 's2w';

const STEEL: Ramp = ['#4a5262', '#8a93a3', '#c9ced6', '#f4f7fa'];
const NOTE: Ramp = ['#a8481c', '#e0762c', '#ff9f4a', '#ffd08a'];
const PINK: Ramp = ['#8a1f4a', '#d23c78', '#ff5d8f', '#ffa8c6'];
const RED: Ramp = ['#6e1420', '#a82434', '#e04654', '#ff8a92'];

/** Zımba teli: yatay U (sağa açık), gövde çelik; arkada camgöbeği hız izi (iki satır, sola incelir). */
function zimba() {
  const p = new Pix(14, 6);
  const steel = p.region(STEEL);
  p.rect(steel, 5, 1, 8, 1).rect(steel, 5, 4, 8, 1).rect(steel, 5, 1, 1, 4); // U: üst, alt, sırt
  p.dots('#ffffff', [
    [7, 1],
    [8, 1],
  ]); // ışık sol üst
  p.line('#3fd6ff', 1, 2, 4, 2).line('#3fd6ff', 2, 3, 4, 3); // hız izi
  p.dot(0, 2, '#a8f0ff');
  return p;
}

/** Post-it Panosu notu: turuncu kare not, sol üstte kırmızı raptiye, iki koyu yazı çizgisi. */
function pano() {
  const p = new Pix(10, 10);
  p.rect(p.region(NOTE), 1, 1, 8, 8);
  p.line('#7a3412', 3, 5, 7, 5).line('#7a3412', 3, 7, 6, 7);
  p.ellipse(p.region(RED, { flat: true }), 3, 3, 1.2, 1.2);
  p.dot(3, 2, '#ffffff');
  return p;
}

/** Kalp: iki tepe + sivri alt; sol üstte beyaz parıltı. */
function charm() {
  const p = new Pix(9, 8);
  const h = p.region(PINK);
  p.ellipse(h, 2.8, 2.8, 1.9, 1.9).ellipse(h, 6.2, 2.8, 1.9, 1.9);
  p.poly(h, [
    [1, 3],
    [8, 3],
    [4.5, 7.2],
  ]);
  p.dot(2, 2, '#ffffff');
  return p;
}

export const S2_FRAMES: Record<string, () => Pix> = { zimba_0: zimba, pano_0: pano, charm_0: charm };

/** Boot: kareleri tek CanvasTexture'a diz (`loot-art.ts buildLoot` kalıbı). */
export function buildS2(scene: Phaser.Scene) {
  if (scene.textures.exists(S2_TEX)) return;
  const pix = Object.entries(S2_FRAMES).map(([k, f]) => [k, f()] as const);
  const cv = document.createElement('canvas');
  cv.width = pix.reduce((a, [, p]) => a + p.w + 1, 0);
  cv.height = Math.max(...pix.map(([, p]) => p.h));
  const cx = cv.getContext('2d')!;
  const at: [string, number, number, number][] = [];
  let x = 0;
  for (const [k, p] of pix) {
    cx.drawImage(p.render(), x, 0);
    at.push([k, x, p.w, p.h]);
    x += p.w + 1;
  }
  const t = scene.textures.addCanvas(S2_TEX, cv)!;
  for (const [k, fx, w, h] of at) t.add(k, 0, fx, 0, w, h);
}
