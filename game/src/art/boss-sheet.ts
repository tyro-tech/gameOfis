import type Phaser from 'phaser';
import { slicePage } from './boss-pages';
import type { Cel } from './cel';

/** Animasyon kaydı: kare sayısı, hız, tekrar ve karenin adı. */
interface Anim {
  n: number;
  fps: number;
  repeat: number;
  yoyo?: boolean;
  name: (i: number) => string;
}
const COLS = 8;

/**
 * Saha boss'unun dokusu ve animasyonları (`boss_<spr>`). Kareler atlas sayfasından (boss-pages.ts); sayfa açılışta
 * gelmediyse kodla çizilen eski kareler (açılış birkaç yüz ms uzar, boss görünmez kalmaz). Atlas animasyonlarından
 * SONRA çağrılır: aynı adlı eski animasyonun yerine geçer.
 */
export function buildBossSheet(
  scene: Phaser.Scene,
  key: string,
  names: readonly string[],
  cel: Record<string, () => Cel>,
  pivot: readonly [number, number],
  anims: Record<string, Anim>,
) {
  if (scene.textures.exists(key) && scene.textures.get(key).has(names[0])) return;
  if (!slicePage(scene, key, pivot)) draw(scene, key, names, cel, pivot);
  for (const [k, d] of Object.entries(anims)) {
    if (scene.anims.exists(k)) scene.anims.remove(k);
    scene.anims.create({
      key: k,
      frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: d.name(i) })),
      frameRate: d.fps,
      repeat: d.repeat,
      yoyo: d.yoyo,
    });
  }
}

function draw(
  scene: Phaser.Scene,
  key: string,
  names: readonly string[],
  cel: Record<string, () => Cel>,
  pivot: readonly [number, number],
) {
  const cels = names.map((n) => cel[n]()),
    { w, h } = cels[0],
    cv = document.createElement('canvas');
  cv.width = w * COLS;
  cv.height = h * Math.ceil(names.length / COLS);
  const cx = cv.getContext('2d')!;
  cels.forEach((c, i) => {
    const im = cx.createImageData(w, h);
    im.data.set(c.pixels());
    cx.putImageData(im, (i % COLS) * w, Math.floor(i / COLS) * h);
  });
  const t = scene.textures.addCanvas(key, cv)!;
  names.forEach((n, i) => {
    const f = t.add(n, 0, (i % COLS) * w, Math.floor(i / COLS) * h, w, h);
    if (!f) return;
    f.customPivot = true;
    [f.pivotX, f.pivotY] = pivot;
  });
}
