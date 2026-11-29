import type Phaser from 'phaser';

/**
 * Ekran çözünürlüğü. Tuval cihazın gerçek pikseliyle (CSS × DPR) çizilir; iPhone'da DPR 3.
 * Böylece pixel art tam sayı *cihaz* pikseliyle büyür (prototipteki K) ve yazılar keskin olur.
 * Menü/HUD sahneleri kamerayı DPR ile yakınlaştırır: yerleşim kodu CSS pikseliyle yazılmaya devam eder.
 */
export const DPR = Math.min(3, Math.max(1, window.devicePixelRatio || 1));

/** Menü/HUD sahnesi: kamera DPR yakınlaştırmalı, sol üst köşe orijin. CSS boyutunu döner. */
export function uiCamera(scene: Phaser.Scene) {
  scene.cameras.main.setZoom(DPR).setOrigin(0, 0);
  return view(scene);
}
/** Sahnenin CSS piksel boyutu (yerleşim için). */
export function view(scene: Phaser.Scene) {
  return { width: scene.scale.width / DPR, height: scene.scale.height / DPR };
}
