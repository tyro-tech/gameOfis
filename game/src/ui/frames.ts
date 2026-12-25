import Phaser from 'phaser';
import { BTN_SINK } from './kit-ink';
import { buildKit, panel } from './kit-parts';

/**
 * Pixel çerçeveler (docs/art/graphics-roadmap.md G3; arayüz v3 mürekkep dili `ui/kit-ink.ts`): düğme ve panel zeminleri
 * dokuz dilimle ölçeklenir, köşeler bozulmaz. Çizim ve dokular ortak parça ailesinden (`ui/kit-parts.ts`).
 */
/** `cream` krem ikincil düğme (`button()` bunu kullanır) · `btn2` koyu ikincil: kendi açık yazısını çizen ekranlar */
export type FrameKind = 'btn' | 'cream' | 'btn2' | 'paper' | 'dark' | 'danger' | 'folder' | 'btn_off';

/** Çerçeve dokularını kur (BootScene). */
export const buildFrames = buildKit;

/** Ölçeklenen çerçeve (merkez orijin). Dönen nesne interaktif yapılabilir (setInteractive). */
export function frame(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: FrameKind,
): Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle {
  return panel(scene, kind, x, y, w, h).setOrigin(0.5).setData('kit', kind) as
    Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle;
}

/**
 * Basma hissi: düğme yüzü sert gölgesine oturur (basılı doku) ve üstündeki yazı/ikon onunla iner; konum ve ölçek
 * değişmez. Kit düğmesi olmayan zeminde (koyu pano, düz kutu) hafif küçülür.
 */
export function pressable(target: Phaser.GameObjects.Container, hit: Phaser.GameObjects.GameObject) {
  const kind = hit.getData?.('kit') as string | undefined,
    sunk =
      kind && hit instanceof Phaser.GameObjects.NineSlice && target.scene.textures.exists(`kit_${kind}_p`);
  let on = false;
  const set = (v: boolean) => {
    if (on === v || !target.active) return;
    on = v;
    if (!sunk) return void target.setScale(v ? 0.96 : 1);
    (hit as Phaser.GameObjects.NineSlice).setTexture(`kit_${kind}${v ? '_p' : ''}`);
    for (const o of target.list as (Phaser.GameObjects.GameObject & { x: number; y: number })[])
      if (o !== hit) {
        o.x += v ? BTN_SINK : -BTN_SINK;
        o.y += v ? BTN_SINK : -BTN_SINK;
      }
  };
  hit.on('pointerdown', () => set(true));
  hit.on('pointerup', () => set(false));
  hit.on('pointerout', () => set(false));
}

/** Kenar kararması: ortası saydam, kenarlara doğru koyu (256×256, ekrana gerilir; yumuşak geçiş istenen tek doku). */
export function vignetteTexture(scene: Phaser.Scene) {
  const key = 'fx_vignette';
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d')!,
      gr = g.createRadialGradient(128, 128, 70, 128, 128, 182);
    gr.addColorStop(0, 'rgba(14,12,22,0)');
    gr.addColorStop(1, 'rgba(14,12,22,0.55)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    scene.textures.addCanvas(key, cv);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}

/**
 * Yumuşak ışık lekesi (radyal, beyaz → saydam, 32×32); renk tint ile verilir. Monitör ışığı (systems/office.ts) ve
 * silah/efekt ışığı (systems/glow.ts) aynı dokuyu paylaşır: additive, shader/preFX yok.
 */
export function glowTexture(scene: Phaser.Scene) {
  const key = 'fx_glow';
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const g = cv.getContext('2d')!,
      gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    scene.textures.addCanvas(key, cv);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}

/** Işık halkalı karanlık örtüsü: görselin yarı boyu / tam karanlık yarıçapı (dışarısı düz karanlık, görüşü kaplar) */
export const HALO_K = 6;
/** Örtü dokusu: ortası saydam, `inner` (tam aydınlık / tam karanlık yarıçap) sonrası yumuşak geçişle koyu lacivert. */
export function haloTexture(scene: Phaser.Scene, inner: number) {
  const key = `fx_halo_${Math.round(inner * 100)}`;
  if (!scene.textures.exists(key)) {
    const N = 512,
      c = N / 2,
      cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d')!,
      gr = g.createRadialGradient(c, c, (c / HALO_K) * inner, c, c, c / HALO_K);
    gr.addColorStop(0, 'rgba(7,10,28,0)');
    gr.addColorStop(0.5, 'rgba(7,10,28,0.5)');
    gr.addColorStop(1, 'rgba(7,10,28,1)');
    g.fillStyle = gr;
    g.fillRect(0, 0, N, N);
    scene.textures.addCanvas(key, cv);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}
