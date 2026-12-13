/**
 * Küçük pixel-art çizim kiti (boss büstleri gibi büyük, elle tasarlanmış görseller için).
 * Bölgeler (yüz, saç, ceket…) sırayla çizilir; sonra çizilen üstte kalır. Her bölgenin 4 tonlu rampası var
 * [en koyu, koyu, ana, açık]; ışık sol üstten (docs/art/pixel-artist-brief.md): ton, bölgenin içindeki konuma göre
 * hacim verir, kenarlarda bir ton kayar. Bölge sınırında üstteki bölge koyu iç çizgi alır; siluet 1 px
 * `#15171c` dış çizgi; isteğe bağlı sağdan kenar ışığı (boss rengi). Ayrıntılar (göz, bıyık, parıltı)
 * gölgelenmeyen düz piksellerdir.
 */
export type Ramp = [string, string, string, string];
export const OUTLINE = '#15171c';

interface Region {
  ramp: Ramp;
  /** iç çizgi çizilmesin (yumuşak geçiş: yanak, gömlek kıvrımı) */
  soft?: boolean;
  /** düz renk (ana ton), hacim gölgesi yok */
  flat?: boolean;
}

export class Pix {
  readonly reg: Int16Array;
  private regions: Region[] = [];
  private detail = new Map<number, string>();
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.reg = new Int16Array(w * h).fill(-1);
  }
  region(ramp: Ramp, opt: Omit<Region, 'ramp'> = {}) {
    this.regions.push({ ramp, ...opt });
    return this.regions.length - 1;
  }
  private put(x: number, y: number, r: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) {
      this.reg[y * this.w + x] = r;
      this.detail.delete(y * this.w + x);
    }
  }
  /** keyfi şekil: f(x,y) doğruysa bölgeye kat */
  shape(r: number, f: (x: number, y: number) => boolean, x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) {
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) if (f(x + 0.5, y + 0.5)) this.put(x, y, r);
    return this;
  }
  ellipse(r: number, cx: number, cy: number, rx: number, ry: number) {
    return this.shape(
      r,
      (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
      cx - rx - 1,
      cy - ry - 1,
      cx + rx + 1,
      cy + ry + 1,
    );
  }
  rect(r: number, x: number, y: number, w: number, h: number) {
    return this.shape(r, () => true, x, y, x + w, y + h);
  }
  /** dışbükey olmayan çokgen de olur (çift-tek kuralı) */
  poly(r: number, pts: [number, number][]) {
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    return this.shape(
      r,
      (x, y) => {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i],
            [xj, yj] = pts[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      },
      Math.floor(Math.min(...xs)),
      Math.floor(Math.min(...ys)),
      Math.ceil(Math.max(...xs)) + 1,
      Math.ceil(Math.max(...ys)) + 1,
    );
  }
  /** düz ayrıntı pikseli (gölgelenmez, bölgenin üstüne) */
  dot(x: number, y: number, c: string) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) {
      if (this.reg[y * this.w + x] < 0) this.reg[y * this.w + x] = -2; // ayrıntı da siluetin parçası
      this.detail.set(y * this.w + x, c);
    }
    return this;
  }
  dots(c: string, pts: [number, number][]) {
    for (const [x, y] of pts) this.dot(x, y, c);
    return this;
  }
  /**
   * Dikey ince çizgi (çizgili kumaş): `r` bölgesinin her `every`. sütununa (`phase` kaydırma) düz ayrıntı pikseli.
   * Ton, bölgenin hacim gölgesini izler (render ile aynı ışık formülü) ve bir ton koyudur: çizgi ışıkta açık,
   * gölgede koyu kalır. Bölge son biçimini aldıktan sonra çağrılır; sonra çizilen bölge/ayrıntı üstüne biner.
   */
  stripes(r: number, ramp: Ramp, every = 4, phase = 0) {
    const { w, h, reg } = this;
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (reg[y * w + x] === r) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (reg[y * w + x] !== r || (((x - phase) % every) + every) % every !== 0) continue;
        const nx = ((x - x0) / Math.max(1, x1 - x0)) * 2 - 1,
          ny = ((y - y0) / Math.max(1, y1 - y0)) * 2 - 1,
          lit = -0.55 * nx - 0.75 * ny,
          tone = lit > 0.5 ? 3 : lit > -0.25 ? 2 : lit > -0.85 ? 1 : 0;
        this.dot(x, y, ramp[Math.max(0, tone - 1)]);
      }
    return this;
  }
  line(c: string, x0: number, y0: number, x1: number, y1: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }

  /** Görseli üret. rim: siluetin sağ/üst-sağ kenarına arka ışık rengi. */
  render(rim?: string): HTMLCanvasElement {
    const cv = document.createElement('canvas');
    cv.width = this.w;
    cv.height = this.h;
    const cx = cv.getContext('2d')!,
      img = cx.createImageData(this.w, this.h);
    img.data.set(this.pixels(rim));
    cx.putImageData(img, 0, 0);
    return cv;
  }

  /** Saf çıktı (DOM yok): RGBA tamponu, `render` ile bayt bayt aynı. Saf sahne modülleri ve testler için. */
  pixels(rim?: string): Uint8ClampedArray {
    const { w, h, reg } = this,
      at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : reg[y * w + x]),
      filled = (x: number, y: number) => at(x, y) !== -1;
    // bölge sınır kutuları (hacim için normalleştirilmiş konum)
    const box = this.regions.map(() => ({ x0: w, y0: h, x1: 0, y1: 0 }));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const r = reg[y * w + x];
        if (r < 0) continue;
        const b = box[r];
        b.x0 = Math.min(b.x0, x);
        b.y0 = Math.min(b.y0, y);
        b.x1 = Math.max(b.x1, x);
        b.y1 = Math.max(b.y1, y);
      }
    const d = new Uint8ClampedArray(w * h * 4);
    const set = (i: number, hex: string, a = 255) => {
      const n = parseInt(hex.slice(1), 16);
      d[i * 4] = (n >> 16) & 255;
      d[i * 4 + 1] = (n >> 8) & 255;
      d[i * 4 + 2] = n & 255;
      d[i * 4 + 3] = a;
    };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          r = reg[i];
        if (r === -1) {
          // dış çizgi: dolu komşusu olan boş piksel
          if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) set(i, OUTLINE);
          continue;
        }
        if (this.detail.has(i)) {
          set(i, this.detail.get(i)!);
          continue;
        }
        if (r < 0) continue;
        const R = this.regions[r],
          b = box[r];
        let tone = 2;
        if (!R.flat) {
          const nx = ((x - b.x0) / Math.max(1, b.x1 - b.x0)) * 2 - 1,
            ny = ((y - b.y0) / Math.max(1, b.y1 - b.y0)) * 2 - 1,
            lit = -0.55 * nx - 0.75 * ny;
          tone = lit > 0.5 ? 3 : lit > -0.25 ? 2 : lit > -0.85 ? 1 : 0;
          // kenar: üst/sol kenar bir ton açık, alt/sağ kenar bir ton koyu
          if (at(x, y - 1) !== r || at(x - 1, y) !== r) tone = Math.min(3, tone + 1);
          if (at(x, y + 1) !== r || at(x + 1, y) !== r) tone = Math.max(0, tone - 1);
        }
        // iç çizgi: altta kalan (önce çizilmiş) bir bölgeye ya da boşluğa değen kenar
        if (!R.soft) {
          const lower = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(
            (q) => q >= 0 && q < r && !this.regions[q].soft,
          );
          if (lower) tone = 0;
        }
        set(i, R.ramp[tone]);
      }
    // arka ışık: sağı ya da sağ üstü boş siluet pikseli
    if (rim)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (reg[i] === -1) continue;
          if (!filled(x + 1, y) || (!filled(x + 1, y - 1) && !filled(x, y - 1))) set(i, rim);
        }
    return d;
  }
}
