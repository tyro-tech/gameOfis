/**
 * Hacimli piksel çizimi (boss sahası sprite'ları): parçalar sırayla boyanır, her parça kendi yüzey normalinden
 * (küre, kapsül, gövde) ışık alır ve tonu kayan bir rampaya oturur; ışık sol üstten (docs/art/pixel-artist-brief.md).
 * `ui/pixelkit.ts` bölgeyi kutusuna göre düz eğimle gölgeler, büyük gövdede bu düz blok gibi okunuyordu (Mute Bey v2).
 * Rampa: [iç çizgi, derin gölge, gölge, ana, açık, parıltı]. Üstteki parça alttakine değdiği yerde iç çizgi alır,
 * istenirse altına düşen gölge bırakır; siluet 1 px `#15171c`. Yumuşatma ve yarı saydamlık yok. Saf (DOM yok): `pixels()`.
 */
export type Tones = readonly [number, number, number, number, number, number];
export type Pt = [number, number];
/** kapsül düğümü: x, y, yarıçap */
export type Node = [number, number, number];

const INK = 0x15171c;
/** ışık yönü (birim): sol üst, izleyiciye doğru */
const LX = -0.5,
  LY = -0.65,
  LZ = 0.572;

export const tones = (...c: string[]) => c.map((h) => parseInt(h.slice(1), 16)) as unknown as Tones;
const hex = (c: string) => parseInt(c.slice(1), 16);

/** normal (nx, ny; nz = kalan) → ton 1..5 */
export function toneOf(nx: number, ny: number) {
  const q = nx * nx + ny * ny,
    v = nx * LX + ny * LY + Math.sqrt(Math.max(0, 1 - q)) * LZ;
  return v > 0.94 ? 5 : v > 0.72 ? 4 : v > 0.3 ? 3 : v > -0.12 ? 2 : 1;
}

/** Çizim bandı: açıkken her çizim adımı kaydedilir; `art/cel-fine.ts` aynı figürü iki kat ayrıntıyla yeniden boyar. */
export type Stroke =
  | ['fill', Tones, [number, number, number, number], (x: number, y: number) => number, PartOpt]
  | ['crease', number, number, Pt[]]
  | ['px', string, number, number, number | undefined]
  | ['line', string, Pt[], number | undefined]
  | ['box', string, number, number, number, number]
  | ['stamp', number, number, string[], Record<string, string>]
  | ['light' | 'flare', (x: number, y: number) => string | null];
let tape: Map<Cel, Stroke[]> | null = null;
/** `f` çalışırken kurulan bütün tuvallerin adımları (kurulma sırasıyla). */
export function record(f: () => void): Map<Cel, Stroke[]> {
  const outer = tape,
    mine = (tape = new Map<Cel, Stroke[]>());
  try {
    f();
  } finally {
    tape = outer;
  }
  return mine;
}

export interface PartOpt {
  /** iç çizgi: alttaki parçaya değen kenar koyu (varsayılan), yalnız gölge tarafı ya da hiç */
  edge?: 'all' | 'shade' | 'none';
  /** alttaki parçalara düşen gölge kayması (px) */
  cast?: Pt;
}

export class Cel {
  private part: Int16Array;
  private tone: Uint8Array;
  private over: Int32Array;
  private ramps: Tones[] = [];
  /** ışık/iz pikselleri: figürün arkasında, dış çizgi almaz */
  private glow: Int32Array;
  /** önden geçen ışık (savuruş izi): figürün üstünde, dış çizgi almaz; yalnız `flare` kullanınca ayrılır */
  private front: Int32Array | null = null;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.part = new Int16Array(w * h).fill(-1);
    this.tone = new Uint8Array(w * h);
    this.over = new Int32Array(w * h).fill(-1);
    this.glow = new Int32Array(w * h).fill(-1);
    tape?.set(this, []);
  }
  private rec(...s: Stroke) {
    tape?.get(this)?.push(s);
  }

  /** Genel parça: `f(x, y)` ton (1..5) ya da 0 (dışarıda). Döner: parça kimliği. */
  fill(
    ramp: Tones,
    box: [number, number, number, number],
    f: (x: number, y: number) => number,
    o: PartOpt = {},
  ) {
    this.rec('fill', ramp, box, f, o);
    const { w, h, part, tone, over } = this,
      id = this.ramps.push(ramp) - 1,
      x0 = Math.max(0, Math.floor(box[0])),
      y0 = Math.max(0, Math.floor(box[1])),
      x1 = Math.min(w - 1, Math.ceil(box[2])),
      y1 = Math.min(h - 1, Math.ceil(box[3])),
      hit: number[] = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const t = f(x + 0.5, y + 0.5);
        if (t > 0) hit.push(y * w + x, t);
      }
    if (o.cast) {
      const own = new Uint8Array(w * h);
      for (let i = 0; i < hit.length; i += 2) own[hit[i]] = 1;
      for (let i = 0; i < hit.length; i += 2) {
        const cx: number = (hit[i] % w) + o.cast[0],
          cy: number = Math.floor(hit[i] / w) + o.cast[1],
          j = cy * w + cx;
        if (cx < 0 || cy < 0 || cx >= w || cy >= h || own[j] || part[j] < 0) continue;
        if (tone[j] > 1) tone[j] = Math.max(1, Math.min(tone[j] - 1, 3));
      }
    }
    for (let i = 0; i < hit.length; i += 2) {
      part[hit[i]] = id;
      tone[hit[i]] = hit[i + 1];
      over[hit[i]] = -1;
    }
    const edge = o.edge ?? 'all';
    if (edge !== 'none')
      for (let i = 0; i < hit.length; i += 2) {
        const j = hit[i],
          x = j % w,
          lo = (k: number, ok: boolean) => ok && part[k] >= 0 && part[k] < id;
        const lit = lo(j - 1, x > 0) || lo(j - w, j >= w),
          shade = lo(j + 1, x < w - 1) || lo(j + w, j + w < w * h);
        if (shade || (lit && edge === 'all')) tone[j] = 0;
      }
    return id;
  }

  ball(ramp: Tones, cx: number, cy: number, rx: number, ry: number, o?: PartOpt) {
    return this.fill(
      ramp,
      [cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1],
      (x, y) => {
        const nx = (x - cx) / rx,
          ny = (y - cy) / ry;
        return nx * nx + ny * ny <= 1 ? toneOf(nx, ny) : 0;
      },
      o,
    );
  }

  /** Kol, bacak, kablo: düğümler arası kapsül zinciri (yarıçap ara değerlenir). */
  limb(ramp: Tones, pts: Node[], o?: PartOpt) {
    const R = Math.max(...pts.map((p) => p[2])),
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    return this.fill(
      ramp,
      [Math.min(...xs) - R, Math.min(...ys) - R, Math.max(...xs) + R, Math.max(...ys) + R],
      (x, y) => {
        let q = 1.0001,
          nx = 0,
          ny = 0;
        for (let i = 0; i < Math.max(1, pts.length - 1); i++) {
          const a = pts[i],
            b = pts[Math.min(i + 1, pts.length - 1)],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
            r = a[2] + (b[2] - a[2]) * t,
            ex = (x - a[0] - dx * t) / r,
            ey = (y - a[1] - dy * t) / r,
            d = Math.hypot(ex, ey);
          if (d < q) {
            q = d;
            nx = ex;
            ny = ey;
          }
        }
        return q <= 1 ? toneOf(nx, ny) : 0;
      },
      o,
    );
  }

  /** Kapalı çokgen; ton `light(x, y)` (yoksa düz 3). `smooth`: köşeler Catmull-Rom eğrisiyle yuvarlanır. */
  poly(ramp: Tones, pts: Pt[], light?: (x: number, y: number) => number, o?: PartOpt, smooth = false) {
    const P = smooth ? curve(pts) : pts,
      xs = P.map((p) => p[0]),
      ys = P.map((p) => p[1]);
    // satır başına bir kez kesişim (çift-tek kuralı); `fill` satır satır gezer
    let row = NaN,
      cut: number[] = [];
    return this.fill(
      ramp,
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      (x, y) => {
        if (y !== row) {
          row = y;
          cut = [];
          for (let i = 0, j = P.length - 1; i < P.length; j = i++)
            if (ys[i] > y !== ys[j] > y) cut.push(((xs[j] - xs[i]) * (y - ys[i])) / (ys[j] - ys[i]) + xs[i]);
        }
        let n = 0;
        for (const c of cut) if (x < c) n++;
        return n & 1 ? (light?.(x, y) ?? 3) : 0;
      },
      o,
    );
  }

  rect(
    ramp: Tones,
    x: number,
    y: number,
    w: number,
    h: number,
    light?: (x: number, y: number) => number,
    o?: PartOpt,
  ) {
    const X = Math.round(x),
      Y = Math.round(y);
    return this.fill(
      ramp,
      [X, Y, X + w - 1, Y + h - 1],
      (a, b) => (a > X && a < X + w && b > Y && b < Y + h ? (light?.(a, b) ?? 3) : 0),
      o,
    );
  }

  /** Parçanın tonunu çizgi boyunca kaydır (kumaş kıvrımı, kas, çene gölgesi); parça dışına taşmaz. */
  crease(id: number, d: number, pts: Pt[]) {
    this.rec('crease', id, d, pts);
    const seen = new Set<number>();
    for (let k = 0; k < pts.length - 1; k++)
      walk(pts[k], pts[k + 1], (x, y) => {
        const i = y * this.w + x;
        if (x < 0 || y < 0 || x >= this.w || y >= this.h || this.part[i] !== id || seen.has(i)) return;
        seen.add(i);
        if (this.tone[i] > 0) this.tone[i] = Math.max(1, Math.min(5, this.tone[i] + d));
      });
    return this;
  }

  /** Düz ayrıntı pikseli; `id` verilirse yalnız o parçanın üstüne. */
  px(c: string, x: number, y: number, id?: number) {
    this.rec('px', c, x, y, id);
    return this.dot(c, x, y, id);
  }
  private dot(c: string, x: number, y: number, id?: number) {
    x = Math.round(x);
    y = Math.round(y);
    const i = y * this.w + x;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || (id !== undefined && this.part[i] !== id))
      return this;
    this.over[i] = hex(c);
    return this;
  }
  line(c: string, pts: Pt[], id?: number) {
    this.rec('line', c, pts, id);
    if (pts.length === 1) return this.dot(c, pts[0][0], pts[0][1], id);
    for (let k = 0; k < pts.length - 1; k++) walk(pts[k], pts[k + 1], (x, y) => this.dot(c, x, y, id));
    return this;
  }
  box(c: string, x: number, y: number, w: number, h: number) {
    this.rec('box', c, x, y, w, h);
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.dot(c, x + a, y + b);
    return this;
  }
  /** Işık ya da hız izi: `f` renk ya da null; siluetin arkasında kalır, çizgisi yoktur, kare kenarına değmez. */
  light(f: (x: number, y: number) => string | null) {
    this.rec('light', f);
    for (let y = 1; y < this.h - 1; y++)
      for (let x = 1; x < this.w - 1; x++) {
        const c = f(x + 0.5, y + 0.5);
        if (c) this.glow[y * this.w + x] = hex(c);
      }
    return this;
  }
  /** Figürün önünden geçen ışık (`light`'ın ön yüzü): silueti ve dış çizgiyi değiştirmez. */
  flare(f: (x: number, y: number) => string | null) {
    this.rec('flare', f);
    const t = (this.front ??= new Int32Array(this.w * this.h).fill(-1));
    for (let y = 1; y < this.h - 1; y++)
      for (let x = 1; x < this.w - 1; x++) {
        const c = f(x + 0.5, y + 0.5);
        if (c) t[y * this.w + x] = hex(c);
      }
    return this;
  }
  /** harf haritası: her satır bir dize, `key` harf → renk (boşluk atlanır) */
  stamp(x: number, y: number, rows: string[], key: Record<string, string>) {
    this.rec('stamp', x, y, rows, key);
    rows.forEach((r, b) => {
      for (let a = 0; a < r.length; a++) if (key[r[a]]) this.dot(key[r[a]], x + a, y + b);
    });
    return this;
  }

  /** RGBA tamponu (saf). */
  pixels(): Uint8ClampedArray {
    const { w, h, part, tone, over, glow, front, ramps } = this,
      d = new Uint8ClampedArray(w * h * 4),
      on = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < w && y < h && (part[y * w + x] >= 0 || over[y * w + x] >= 0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let c = front && front[i] >= 0 ? front[i] : over[i];
        if (c < 0) {
          if (part[i] >= 0) c = ramps[part[i]][tone[i]];
          else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) c = INK;
          else if (glow[i] >= 0) c = glow[i];
          else continue;
        }
        d[i * 4] = c >> 16;
        d[i * 4 + 1] = (c >> 8) & 255;
        d[i * 4 + 2] = c & 255;
        d[i * 4 + 3] = 255;
      }
    return d;
  }
}

/** a → b tam sayı pikselleri (uçlar dahil) */
export function walk(a: Pt, b: Pt, f: (x: number, y: number) => void) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let i = 0; i <= n; i++)
    f(Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n));
}

/** kapalı Catmull-Rom: noktalardan geçen yumuşak çevre */
function curve(p: Pt[], n = 5): Pt[] {
  const out: Pt[] = [],
    m = p.length;
  for (let i = 0; i < m; i++) {
    const a = p[(i + m - 1) % m],
      b = p[i],
      c = p[(i + 1) % m],
      d = p[(i + 2) % m];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (q: 0 | 1) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}
