import type Phaser from 'phaser';
import { Access } from '../ui/access';
import { DPR } from './dpr';
import { layout } from './layout-host';

/**
 * Ekran çözünürlüğü. Tuval cihazın gerçek pikseliyle (CSS × DPR) çizilir; iPhone'da DPR 3.
 * Böylece pixel art tam sayı *cihaz* pikseliyle büyür (prototipteki K) ve yazılar keskin olur.
 * Menü/HUD sahneleri kamerayı `DPR × s` ile yakınlaştırır (`s` = arayüz ölçeği, ui/layout.ts; telefonda 1, PC 1080p'de
 * 2): yerleşim kodu mantıksal pikselle (= CSS px / s) yazılır, `DPR × s` her zaman tam sayıdır.
 */
export { DPR };

/** Arayüz sahnelerinin cihaz pikseli / mantıksal piksel oranı (`DPR × uiScale`). */
export const uiK = () => {
  const k = DPR * layout.current.s,
    r = Math.round(k);
  // masaüstünde s = k / DPR (ui/layout.ts deskScale): kayan nokta artığı tam sayıya
  return Math.abs(k - r) < 1e-6 ? r : k;
};

/** Menü/HUD sahnesi: kamera `DPR × s` yakınlaştırmalı, sol üst köşe orijin. Mantıksal boyutu döner. */
export function uiCamera(scene: Phaser.Scene) {
  layout.syncSafe();
  scene.cameras.main.setZoom(uiK()).setOrigin(0, 0);
  return view(scene);
}
/** Sahnenin mantıksal piksel boyutu (yerleşim için; telefonda CSS px). */
export function view(scene: Phaser.Scene) {
  const k = uiK();
  return { width: scene.scale.width / k, height: scene.scale.height / k };
}

/**
 * Kamera sarsıntısı, CSS pikseli cinsinden (Cenk 2026-12-01: "boss ölünce ekran dağılıyor, yerimi kaybediyorum").
 * Phaser'ın shake yoğunluğu kamera genişliği/yüksekliği × zoom ile çarpılır; cihaz pikselli tuvalde (DPR 3) ve oyun
 * kamerasının büyük zoom'unda (telefonda 7) 0,008 yatayda ~22, dikeyde ~48 CSS px savuruyordu. Burada `px` her
 * cihazda aynı görünen en büyük kayma.
 */
export function shakeCss(cam: Phaser.Cameras.Scene2D.Camera, ms: number, px: number) {
  const mul = Access.shakeMul; // Ayarlar: ekran sarsıntısı Kapalı 0 / Hafif 0,5 / Tam 1
  if (mul <= 0) return;
  const d = px * mul * DPR;
  cam.shake(ms, {
    x: d / Math.max(1, cam.width * cam.zoom),
    y: d / Math.max(1, cam.height * cam.zoom),
  } as Phaser.Math.Vector2);
}

/**
 * Güvenli alan, arayüz (mantıksal) pikseliyle (`platform/safearea.ts insets()` CSS px / s). Arayüz sahneleri bunu
 * kullanır; telefonda (s = 1) CSS ile aynı.
 */
export function uiInsets() {
  const s = layout.current.safe;
  return { top: s.t, bottom: s.b, left: s.l, right: s.r };
}
