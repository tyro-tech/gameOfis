import Phaser from 'phaser';
import { uiK } from '../platform/screen';
import {
  KA_FEET,
  KA_H,
  KA_MIN_W,
  KA_SKY_TOP,
  drawKeyArt,
  keyArtLayout,
  type KeyArtLayout,
} from '../art/keyart';
import { atlasAnim } from '../art/hero-look';
import { PERSONA, type PersonaId } from '../data';

/** Kapaktaki kahraman sırası (soldan sağa). */
export const KA_HEROES: PersonaId[] = ['pinar', 'mahmut', 'ibo', 'serkan'];

/**
 * Kapak resmi sahnede: arka plan tek CanvasTexture (gök, kuleler, kaldırım), kahraman ve zombiler atlas sprite'ı.
 * Ölçek cihaz pikselinde tam sayı (K); genişlik ekranı doldurur, yükseklik `bottom`a (CSS px) oturur.
 * Pencereler `light(n)` ile tek tek yanar; sonra arada bir monitör titrer, ikaz lambası yanıp söner.
 * Doku yalnızca değişince yeniden çizilir (her karede değil).
 */
export class KeyArtView {
  readonly L: KeyArtLayout;
  /** CSS px: 1 sanat pikseli */
  readonly s: number;
  readonly left: number;
  readonly top: number;
  readonly img: Phaser.GameObjects.Image;
  readonly heroes: Phaser.GameObjects.Sprite[];
  readonly zombies: Phaser.GameObjects.Sprite[];
  readonly beacon: Phaser.GameObjects.Rectangle;
  private tex: Phaser.Textures.CanvasTexture;
  private lit = Infinity;
  private off = new Set<number>();

  /**
   * Bu ekran genişliğinde olası ölçekler (1 sanat pikselinin CSS boyu), büyükten küçüğe. İlki genişliği
   * en az KA_MIN_W ile doldurur; küçükler sahneyi yanlara uzatır (kısa ekranda kule sığsın diye).
   */
  static scales(W: number) {
    const Wd = Math.round(W * uiK()),
      hi = Math.min(Math.ceil(Wd / KA_MIN_W), Math.max(2, Math.floor(2.4 * uiK()))),
      lo = Math.max(2, Math.ceil(Wd / 300));
    const out: number[] = [];
    for (let K = hi; K >= Math.min(lo, hi); K--) out.push(K / uiK());
    return out;
  }
  constructor(
    private scene: Phaser.Scene,
    W: number,
    bottom: number,
    s: number,
    key = 'keyart',
  ) {
    const Wd = Math.round(W * uiK());
    this.s = s;
    const K = Math.round(s * uiK());
    this.L = keyArtLayout(Math.ceil(Wd / K / 2) * 2 + 2);
    this.left = Math.round(Wd / 2 - (this.L.w / 2) * K) / uiK();
    const bot = Math.round(bottom * uiK()) / uiK();
    this.top = bot - KA_H * this.s;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.tex = scene.textures.createCanvas(key, this.L.w, KA_H)!;
    this.redraw();
    if (this.top > 0)
      scene.add
        .rectangle(0, 0, W, this.top + 1, Phaser.Display.Color.HexStringToColor(KA_SKY_TOP).color)
        .setOrigin(0);
    this.img = scene.add.image(this.left, this.top, key).setOrigin(0).setScale(this.s);
    // zombiler kahramanların arkasında, karartılmış (uzaktakiler daha koyu)
    this.zombies = this.L.zombies.map((z) =>
      scene.add
        .sprite(this.X(z.x), this.Y(z.feet), 'sp', 'zombie_walk_0')
        .setOrigin(0.5, 1)
        .setScale(this.s)
        .setFlipX(z.flip)
        .setTint(z.far ? 0x564c78 : 0x7c72a4)
        .play({ key: atlasAnim(scene, 'zombie_walk'), startFrame: Math.floor(z.x) % 6 }),
    );
    this.heroes = this.L.heroes.map((h, i) =>
      scene.add
        .sprite(this.X(h.x), this.Y(h.feet), 'sp', `${PERSONA[KA_HEROES[i]].spr}_idle_0`)
        .setOrigin(0.5, 1)
        .setScale(this.s)
        .setFlipX(h.flip)
        .play({ key: atlasAnim(scene, `${PERSONA[KA_HEROES[i]].spr}_idle`), startFrame: i % 4 }),
    );
    this.beacon = scene.add
      .rectangle(this.X(this.L.beacon.x), this.Y(this.L.beacon.y), this.s, this.s, 0xff5d73)
      .setOrigin(0);
    scene.time.addEvent({
      delay: 700,
      loop: true,
      callback: () => this.beacon.setVisible(!this.beacon.visible),
    });
  }
  /** sanat koordinatı → CSS px */
  X(ax: number) {
    return this.left + ax * this.s;
  }
  Y(ay: number) {
    return this.top + ay * this.s;
  }
  get bottom() {
    return this.top + KA_H * this.s;
  }
  /** kahramanların ayak çizgisinin CSS y'si */
  get feet() {
    return this.Y(KA_FEET);
  }
  get windowCount() {
    return this.L.windows.length;
  }
  light(n: number) {
    if (n === this.lit) return;
    this.lit = n;
    this.redraw();
  }
  /** Intro bittikten sonra: arada bir bir monitör söner/yanar (24. kat hariç). */
  startFlicker() {
    const pool = this.L.windows.map((w, i) => (w.k24 ? -1 : i)).filter((i) => i >= 0);
    this.scene.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => {
        if (this.off.size && Math.random() < 0.6) this.off.clear();
        else this.off.add(pool[Math.floor(Math.random() * pool.length)]);
        this.redraw();
      },
    });
  }
  private redraw() {
    drawKeyArt(this.tex.getContext(), this.L, this.lit, this.off);
    this.tex.refresh();
  }
}
