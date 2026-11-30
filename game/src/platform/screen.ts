import type Phaser from 'phaser';
import { Access } from '../ui/access';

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

/**
 * Kamera sarsıntısı, CSS pikseli cinsinden (Cenk 2026-12-01: "boss ölünce ekran dağılıyor, yerimi kaybediyorum").
 * Phaser'ın shake yoğunluğu kamera genişliği/yüksekliği × zoom ile çarpılır; cihaz pikselli tuvalde (DPR 3) ve oyun
 * kamerasının büyük zoom'unda (telefonda 7) 0,008 yatayda ~22, dikeyde ~48 CSS px savuruyordu. Burada `px` her
 * cihazda aynı görünen en büyük kayma.
 */
export function shakeCss(cam: Phaser.Cameras.Scene2D.Camera, ms: number, px: number) {
  if (!Access.shake) return; // Ayarlar: ekran sarsıntısı kapalı
  const d = px * DPR;
  cam.shake(ms, {
    x: d / Math.max(1, cam.width * cam.zoom),
    y: d / Math.max(1, cam.height * cam.zoom),
  } as Phaser.Math.Vector2);
}
