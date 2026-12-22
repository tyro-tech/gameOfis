import Phaser from 'phaser';
import { KIT, num } from './kit-ink';

/**
 * Ulti düğmesinin yüzü (arayüz v3 mürekkep dili): 2 CSS px'lik sanat pikseliyle kalın konturlu disk, sağ altta sert
 * gölge, çevresinde dolum halkası (12'den saat yönü, üst sol çeyrekte parlama). Hazırken disk kâğıda döner: "basılır"
 * düğmeler krem olduğundan hazır an renkten önce biçimle okunur. Tek küçük tuval dokusu; yalnız değer değişince
 * yeniden boyanır (her karede Graphics üçgenlemesi yok).
 */
export interface UltiFaceLook {
  /** dolum 0..1 */
  k: number;
  /** halka rengi */
  ring: number;
  /** hazır (elle modda): kâğıt disk + dış ışık halkası */
  lit: boolean;
  /** hazır anı flaşı */
  flash: boolean;
}
const PX = 2,
  /** halkanın dışında gölge + ışık payı (sanat pikseli) */
  M = 4,
  TRACK = 0x3a3358,
  DISC = 0x241f3a,
  DISC_HI = 0x352d5a;

const light = (c: number) =>
  [16, 8, 0].reduce((o, s) => {
    const v = (c >> s) & 255;
    return o | (Math.round(v + (255 - v) * 0.45) << s);
  }, 0);

export class UltiFace {
  readonly img: Phaser.GameObjects.Image;
  private tex: Phaser.Textures.CanvasTexture;
  /** yarıçap (sanat pikseli) */
  private n: number;

  constructor(scene: Phaser.Scene, r: number) {
    this.n = Math.round(r / PX);
    const size = 2 * (this.n + M),
      key = `ulti_face_${size}`;
    this.tex = scene.textures.exists(key)
      ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture)
      : scene.textures.createCanvas(key, size, size)!;
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.img = scene.add.image(0, 0, key).setScale(PX);
  }

  draw({ k, ring, lit, flash }: UltiFaceLook) {
    const R = this.n,
      size = 2 * (R + M),
      g = this.tex.getContext(),
      im = g.createImageData(size, size),
      set = (x: number, y: number, c: number, a = 255) =>
        im.data.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, a], (y * size + x) * 4),
      ink = num(KIT.ink),
      hi = light(ring);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - R - M,
          dy = y + 0.5 - R - M,
          d = Math.hypot(dx, dy);
        if (d > R) {
          // hazır: dış ışık halkası; değilse yalnız sert gölge (sağ alt)
          if (lit && d > R + 1 && d <= R + 2.4) set(x, y, 0xdfe9ff, 170);
          else if (Math.hypot(dx - 2, dy - 2) <= R) set(x, y, ink);
          continue;
        }
        if (d > R - 1) set(x, y, ink);
        else if (d > R - 4) {
          // açı: 12 yönünden saat yönünde 0..1
          const a = (Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1,
            on = a < k;
          set(x, y, on ? (d > R - 2 && dx + dy < 0 ? hi : ring) : TRACK);
        } else if (d > R - 5) set(x, y, ink);
        else if (flash) set(x, y, 0xffffff);
        else if (lit) set(x, y, num(dx + dy > R * 0.72 ? KIT.paperSh : KIT.paperHi));
        else set(x, y, dx + dy < -R * 0.72 ? DISC_HI : DISC);
      }
    // %75 tiki (saat 9 yönü): dolarken soluk, geçince sarı
    for (let x = 0; x < 3; x++)
      for (const y of [-1, 0]) set(M + 1 + x, R + M + y, k >= 0.75 ? num(KIT.yellow) : 0x7a72a6);
    g.putImageData(im, 0, 0);
    this.tex.refresh();
  }
}
