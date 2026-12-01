import Phaser from 'phaser';
import { glowTexture } from '../ui/frames';

/**
 * Silah/efekt ışığı (Ar-Ge T2 kart 6, Katana Zero yaklaşımı): latte sıçraması, faks halkası, lazer ucu, kaşe,
 * evrim patlaması, kahramanın ışık havuzu. Tek doku (`fx_glow`, ui/frames.ts), additive, shader/preFX yok.
 *
 * Telefon bütçesi: tek havuz, en çok `max` Image; hepsi aynı derinlikte ve aynı dokuda olduğundan sıralamada yan
 * yana düşer, WebGL'de tek toplu çizime (batch) girer. Her kare `begin` → `add`… → `end`; fazla istek sessizce
 * düşer (önce önemli olanlar eklenir: kahraman, tören, sonra halkalar, en son mermiler).
 */
export class GlowPool {
  private imgs: Phaser.GameObjects.Image[] = [];
  private n = 0;
  constructor(
    private scene: Phaser.Scene,
    private depth: number,
    readonly max = 64,
  ) {}
  begin() {
    this.n = 0;
  }
  /** Derinliği değiştir (kahramanın arkasındaki küçük havuz her kare kahramanın derinliğini izler). */
  setDepth(d: number) {
    if (d === this.depth) return;
    this.depth = d;
    for (const m of this.imgs) m.setDepth(d);
  }
  /** Işık lekesi: merkez (x, y), çap `size` (yatayda; düşeyde ×0,8, zemin perspektifi), renk, alfa. */
  add(x: number, y: number, size: number, tint: number, alpha: number) {
    if (this.n >= this.max || alpha <= 0.01 || size <= 1) return;
    let m = this.imgs[this.n];
    if (!m) {
      m = this.scene.add
        .image(0, 0, glowTexture(this.scene))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(this.depth);
      this.imgs.push(m);
    }
    this.n++;
    m.setPosition(Math.round(x), Math.round(y))
      .setDisplaySize(size, size * 0.8)
      .setTint(tint)
      .setAlpha(Math.min(1, alpha))
      .setVisible(true);
  }
  end() {
    for (let i = this.n; i < this.imgs.length; i++) if (this.imgs[i].visible) this.imgs[i].setVisible(false);
  }
  get used() {
    return this.n;
  }
}
