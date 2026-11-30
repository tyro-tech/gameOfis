import type Phaser from 'phaser';

/**
 * Piksel dağılması (Cenk 2026-11-30: "ölümler karton gibi yana devriliyor; pixel olarak dağılıp düşsün"):
 * ölen düşmanın o anki karesi 2×2 piksel bloklarına bölünür; bloklar hafifçe dışa ve yukarı saçılır, yere
 * (ayak hizası) düşüp seker, kısa süre yerde kalıp söner. Tamamen kozmetik: simülasyonu etkilemez, kendi
 * rastgele üretecini kullanır (sim RNG'sine dokunmaz), gerçek zamanla `render`'da ilerler.
 */
interface Bit {
  x: number;
  y: number; // yerdeki konum (ayak hizası + yükseklik ofseti)
  z: number; // yerden yükseklik
  vx: number;
  vy: number;
  vz: number;
  c: number;
  t: number;
  T: number;
  s: number; // blok boyu
}
type Px = { dx: number; dy: number; c: number }[];

const B = 2, // blok boyu (sanat pikseli)
  G = 380, // yerçekimi (px/sn²)
  MAX = 2400; // aynı anda en çok blok (yoğun kalabalıkta en eskiler düşer)

export class Shatter {
  private bits: Bit[] = [];
  private cache = new Map<string, Px>();
  /** doku anahtarı → okunabilir tuval (atlas ve kodla üretilen roster/böcek dokuları ayrı) */
  private imgs = new Map<string, CanvasRenderingContext2D>();
  private seed = 1234567;
  private rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  /** Atlas karesinin opak 2×2 blokları (ilk opak pikselin rengi), kare başına önbellekli. */
  private pixels(frame: Phaser.Textures.Frame): Px {
    const tk = frame.texture.key,
      key = tk + '/' + frame.name;
    const hit = this.cache.get(key);
    if (hit) return hit;
    let img = this.imgs.get(tk);
    if (!img) {
      const src = frame.source.image as HTMLImageElement | HTMLCanvasElement,
        cv = document.createElement('canvas');
      cv.width = src.width;
      cv.height = src.height;
      img = cv.getContext('2d', { willReadFrequently: true })!;
      img.drawImage(src, 0, 0);
      this.imgs.set(tk, img);
    }
    const { cutX, cutY, cutWidth: w, cutHeight: h } = frame,
      d = img.getImageData(cutX, cutY, w, h).data,
      out: Px = [];
    for (let y = 0; y < h; y += B)
      for (let x = 0; x < w; x += B) {
        let c = -1;
        for (let k = 0; k < B * B && c < 0; k++) {
          const px = x + (k % B),
            py = y + Math.floor(k / B);
          if (px >= w || py >= h) continue;
          const i = (py * w + px) * 4;
          if (d[i + 3] > 128) c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        }
        if (c >= 0) out.push({ dx: x, dy: y, c });
      }
    this.cache.set(key, out);
    return out;
  }

  /** Sprite'ı parçala (sprite'ı yok etmek çağırana kalır). `big`: boss, daha güçlü saçılma. */
  burst(spr: Phaser.GameObjects.Sprite, big = false) {
    const fr = spr.frame;
    if (!fr || fr.name === '__BASE') return;
    const px = this.pixels(fr),
      sx = spr.scaleX,
      sy = spr.scaleY,
      left = spr.x - spr.displayOriginX * sx,
      top = spr.y - spr.displayOriginY * sy,
      feet = top + fr.cutHeight * sy,
      cx = spr.x,
      cy = top + (fr.cutHeight * sy) / 2,
      pow = big ? 1.8 : 1;
    for (const p of px) {
      const lx = spr.flipX ? fr.cutWidth - p.dx - B : p.dx,
        wx = left + lx * sx,
        wy = top + p.dy * sy,
        ox = wx - cx,
        oy = wy - cy;
      this.bits.push({
        x: wx,
        y: feet - 1 + (this.rnd() - 0.5) * 4, // yerde dağınık bir şerit
        z: feet - wy,
        vx: (ox * 2.2 + (this.rnd() - 0.5) * 40) * pow,
        vy: (oy * 0.6 + (this.rnd() - 0.5) * 18) * pow,
        vz: (40 + this.rnd() * 70 + Math.max(0, -oy) * 1.5) * pow,
        c: p.c,
        t: 0,
        T: 0.9 + this.rnd() * 0.6 + (big ? 0.8 : 0),
        s: B * sx,
      });
    }
    if (this.bits.length > MAX) this.bits.splice(0, this.bits.length - MAX);
  }

  /** İlerlet ve çiz (gerçek zaman). */
  draw(g: Phaser.GameObjects.Graphics, dt: number) {
    let n = 0;
    for (const b of this.bits) {
      b.t += dt;
      if (b.t >= b.T) continue;
      if (b.z > 0 || b.vz > 0) {
        b.vz -= G * dt;
        b.z += b.vz * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.z <= 0) {
          b.z = 0;
          // sekme: hız azalır, küçük sekmeler söner
          b.vz = Math.abs(b.vz) > 60 ? -b.vz * 0.3 : 0;
          b.vx *= 0.45;
          b.vy *= 0.45;
        }
      }
      // son %35'te söner
      const a = Math.min(1, (b.T - b.t) / (b.T * 0.35));
      g.fillStyle(b.c, a).fillRect(Math.round(b.x), Math.round(b.y - b.z), b.s, b.s);
      this.bits[n++] = b;
    }
    this.bits.length = n;
  }
  get count() {
    return this.bits.length;
  }
  clear() {
    this.bits.length = 0;
  }
}
