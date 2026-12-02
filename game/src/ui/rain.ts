import type Phaser from 'phaser';
import { uiK } from '../platform/screen';
import { RAIN_SIZE } from '../art/opening';
import { rainTexture } from './openingArt';

/**
 * Yağmur (gri hâl): Hale'nin iki döşenebilir dokusu (`rainTexture('far'|'near')`, 64×64) iki TileSprite'ta, farklı
 * hızda; parçacık yok (iPhone'da ucuz: iki dörtgen). Yalnız kapakta, maske düşünce (Personel Dosyası yağmursuz).
 * Ölçek tam sayı cihaz pikseli (`k`: sanat pikseli başına cihaz pikseli), kayma tam sanat pikseli adımlarıyla.
 * Rüzgâr soldan: damla 3 satırda 1 px sola kaydığı için doku da aynı oranda kayar.
 */
export function addRain(
  scene: Phaser.Scene,
  W: number,
  H: number,
  k: number,
  depth: number,
  alpha: { far: number; near: number } = { far: 0.75, near: 0.9 },
) {
  for (const kind of ['far', 'near'] as const)
    if (!scene.textures.exists(`op_rain_${kind}`))
      scene.textures.addCanvas(`op_rain_${kind}`, rainTexture(kind));
  const s = k / uiK(),
    tw = Math.ceil((W * uiK()) / k) + 1,
    th = Math.ceil((H * uiK()) / k) + 1;
  const mk = (kind: 'far' | 'near', d: number, a: number) =>
    scene.add.tileSprite(0, 0, tw, th, `op_rain_${kind}`).setOrigin(0).setScale(s).setDepth(d).setAlpha(a);
  const far = mk('far', depth, alpha.far),
    near = mk('near', depth + 0.01, alpha.near);
  // sanat pikseli / sn (near hızlı, far yavaş)
  const V = { far: 70, near: 130 };
  let yf = 0,
    yn = Math.floor(RAIN_SIZE / 2);
  const onUpdate = (_t: number, dms: number) => {
    const d = Math.min(dms, 50) / 1000;
    yf += V.far * d;
    yn += V.near * d;
    far.tilePositionY = -Math.floor(yf);
    far.tilePositionX = Math.floor(yf / 3);
    near.tilePositionY = -Math.floor(yn);
    near.tilePositionX = Math.floor(yn / 3);
  };
  scene.events.on('update', onUpdate);
  scene.events.once('shutdown', () => scene.events.off('update', onUpdate));
  return {
    far,
    near,
    setVisible(v: boolean) {
      far.setVisible(v);
      near.setVisible(v);
    },
  };
}
