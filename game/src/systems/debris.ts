/**
 * Ölüm kalıcılığı (Ar-Ge T2 kart 5b, Vlambeer "permanence"): ölen düşmandan yerde birkaç saniye kalan kâğıt ya da
 * kahve lekesi. Tamamen kozmetik: kendi üreteci (sim RNG'sine dokunmaz), gerçek zamanla ilerler.
 *
 * Telefonda draw call artmasın diye sprite/doku yok: GameScene'in her kare zaten çizdiği zemin Graphics katmanına
 * birkaç dikdörtgen olarak çizilir (tek havuz, en çok MAX parça; dolunca en eskisi gider). Düşük alfa, son
 * FADE kısmında söner.
 */
export interface Bit {
  x: number;
  y: number;
  /** 0 kâğıt, 1 kahve lekesi, 2 buruşuk kâğıt */
  k: number;
  t: number;
  T: number;
  /** kâğıdın yatık/dik oluşu (çizim çeşitliliği) */
  v: number;
}
/** Graphics'in kullandığımız kısmı (testte sahte) */
export interface Painter {
  fillStyle(c: number, a?: number): Painter;
  fillRect(x: number, y: number, w: number, h: number): Painter;
}

export const MAX = 40,
  /** en düşük / en yüksek ömür (sn) */
  LIFE = [3.5, 5.5] as const,
  /** başlangıç alfası (düşük: sahneyi kirletmesin) */
  ALPHA = 0.55,
  /** ömrün son kısmında söner */
  FADE = 0.4;

export class Debris {
  bits: Bit[] = [];
  private seed = 987654321;
  private rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  /** Ölen düşmanın ayağına bir parça bırak (boss'ta 3). */
  drop(x: number, y: number, big = false) {
    for (let i = 0; i < (big ? 3 : 1); i++) {
      const r = this.rnd();
      this.bits.push({
        x: Math.round(x + (this.rnd() - 0.5) * (big ? 24 : 8)),
        y: Math.round(y + (this.rnd() - 0.5) * (big ? 10 : 4)),
        k: r < 0.55 ? 0 : r < 0.8 ? 1 : 2,
        t: 0,
        T: LIFE[0] + this.rnd() * (LIFE[1] - LIFE[0]),
        v: this.rnd() < 0.5 ? 0 : 1,
      });
    }
    if (this.bits.length > MAX) this.bits.splice(0, this.bits.length - MAX);
  }
  /** Saydamlık: ömrün başında ALPHA, son FADE kısmında 0'a. */
  static alpha(b: Bit) {
    const left = (b.T - b.t) / (b.T * FADE);
    return ALPHA * Math.max(0, Math.min(1, left));
  }
  /** İlerlet ve çiz (gerçek zaman, sn). */
  draw(g: Painter, dt: number) {
    let n = 0;
    for (const b of this.bits) {
      b.t += dt;
      if (b.t >= b.T) continue;
      const a = Debris.alpha(b);
      if (b.k === 1) {
        // kahve lekesi: koyu kahve, yamuk yuvarlak
        g.fillStyle(0x5a3a22, a * 0.8)
          .fillRect(b.x - 2, b.y, 5, 1)
          .fillRect(b.x - 1, b.y - 1, 3, 1)
          .fillRect(b.x - 1, b.y + 1, 4, 1);
      } else if (b.k === 0) {
        // A4: beyaz dikdörtgen + bir satır "yazı"
        const w = b.v ? 4 : 5,
          h = b.v ? 5 : 3;
        g.fillStyle(0xeae6da, a).fillRect(b.x - 2, b.y - 1, w, h);
        g.fillStyle(0x8a8496, a).fillRect(b.x - 1, b.y, w - 2, 1);
      } else {
        // buruşuk kâğıt topu
        g.fillStyle(0xd8d2c2, a).fillRect(b.x - 1, b.y - 1, 3, 2);
        g.fillStyle(0xf4f0e6, a).fillRect(b.x - 1, b.y - 1, 1, 1);
      }
      this.bits[n++] = b;
    }
    this.bits.length = n;
  }
  clear() {
    this.bits.length = 0;
  }
}
