import Phaser from 'phaser';
import { ellipseMask } from './render-perf';

/**
 * Düşman ayak gölgesi havuzu (docs/engineering/2026-12-18-survivor-density-perf.md). Eskiden her düşmanın gölgesi
 * `groundLayer` Graphics'ine `fillEllipse` ile çiziliyordu: Phaser 4 her karede elipsi 32 noktalı yola çevirip earcut
 * ile üçgenliyor; 250 düşmanda kare işinin en büyük kalemi. Şimdi tek elips dokusundan havuzlu Image (sprite
 * yığınına girer). Görünüm aynı: siyah, yarı saydam, kenarı yumuşatmasız elips, aynı merkez ve boyut; derinlik
 * `groundLayer`'ın hemen altı (çizim sırası eskisiyle aynı: gölgeler katmanın ilk komutlarıydı). Yalnız çizim.
 */
export const SHADOW_TEX = 'shadow_ell';
/** doku boyu: en iri gölgeden (boss, telefon z3 ≈ 150 × 25 cihaz px) büyük, büyütmede basamak olmasın */
export const SHADOW_W = 160;
export const SHADOW_H = 40;

function shadowTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(SHADOW_TEX)) return;
  const cv = document.createElement('canvas');
  cv.width = SHADOW_W;
  cv.height = SHADOW_H;
  const g = cv.getContext('2d')!,
    img = g.createImageData(SHADOW_W, SHADOW_H),
    m = ellipseMask(SHADOW_W, SHADOW_H);
  for (let i = 0; i < m.length; i++) img.data[i * 4 + 3] = m[i] ? 255 : 0; // siyah, dolu yerde opak
  g.putImageData(img, 0, 0);
  scene.textures.addCanvas(SHADOW_TEX, cv)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export class ShadowPool {
  private imgs: Phaser.GameObjects.Image[] = [];
  private n = 0;
  constructor(
    private scene: Phaser.Scene,
    private depth: number,
  ) {
    shadowTexture(scene);
  }
  begin() {
    this.n = 0;
  }
  /** `fillEllipse(x, y, w, h)` ile aynı: merkez (x, y), tam genişlik w, tam yükseklik h */
  add(x: number, y: number, w: number, h: number, alpha: number) {
    if (!(w > 0 && h > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    let m = this.imgs[this.n];
    if (!m) {
      m = this.scene.add.image(0, 0, SHADOW_TEX).setDepth(this.depth);
      this.imgs.push(m);
    }
    this.n++;
    m.setPosition(x, y).setDisplaySize(w, h).setAlpha(alpha);
    if (!m.visible) m.setVisible(true);
  }
  end() {
    for (let i = this.n; i < this.imgs.length; i++) if (this.imgs[i].visible) this.imgs[i].setVisible(false);
  }
  get used() {
    return this.n;
  }
}
