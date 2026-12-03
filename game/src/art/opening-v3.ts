/**
 * Açılış v3 (kart FO1, Cenk 2026-12-03): güneşli plaza parkı, daha ayrıntılı pixel art. Arkada iki gökdelen,
 * aralarında kahveci + hamburgerci, önde park; Pınar bankta tek başına oturur; sağ önde plaza turnikesi (kart
 * okuyucu). Hafif rüzgâr (ağaç, çim, saç, tente, uçuşan yaprak), kart okutma (LED şerit: bekleme → tarama → yeşil
 * onay), sonra karanlık: gök kapanır, şimşek çakar, yağmur başlar.
 *
 * Saf veri (DOM yok, Node'da da çalışır): `new OpeningV3(W, H).render(state)` → RGBA (W×H×4). Koordinatlar 1× sanat
 * pikseli; ölçek çağıranın işi (tam sayı, yumuşatma kapalı). Kompozisyon ortadan kurulur: genişlik/yükseklik değişir
 * (telefon dikey ≈ 201×437, PC yatay ≈ 427×267), Pınar + bank + okuyucu ortadaki güvenli sütunda kalır.
 * Işık sol üstten; ön plan (figür, bank, okuyucu, lamba) 1 px #15171c dış çizgi; arka plan koyu kendi tonuyla çizilir
 * (atmosfer). Zaman çizelgesi: `openingTimeline(ms)` (dokunuştan itibaren). Önizleme: game/tools/opening-v3-preview.mjs.
 */

export const V3_OUTLINE = 0x15171c;
export const V3_MIN_W = 180,
  V3_MIN_H = 200;

export interface V3Layout {
  W: number;
  H: number;
  cx: number;
  /** bina tabanı / kaldırım çizgisi */
  gy: number;
  /** Pınar'ın ayak tabanı */
  feetY: number;
  /** okuyucu (turnike) kutusu */
  reader: { x: number; y: number; w: number; h: number };
  /** kartın okuyucuya değdiği nokta (kart merkezi) ve çıkış noktası */
  tap: { x: number; y: number };
  cardFrom: { x: number; y: number };
  /** logo için boş gök penceresi (kuleler arası) */
  title: { x: number; y: number; w: number; h: number };
}

export interface V3State {
  /** sahne saati (ms): rüzgâr, bulut, yaprak */
  t: number;
  /** 0 güneşli → 1 fırtına */
  storm?: number;
  /** şimşek parlaması 0..1 */
  flash?: number;
  /** şimşek: tohum + merkezden yatay kayma (px; kuleler arası boşluk ≈ ±40) + yaş (0..1, 1'de söner) */
  bolt?: { seed: number; dx: number; age: number } | null;
  /** yağmur yoğunluğu 0..1 */
  rain?: number;
  /** kart: 0 çıkış noktası → 1 okuyucuda; tanımsız = kart yok */
  card?: number;
  led?: 'idle' | 'scan' | 'ok';
  /** tarama ilerlemesi 0..1 (led = scan) */
  scan?: number;
  /** turnike kolu 0 kapalı → 1 açık */
  gate?: number;
}

// ---------------------------------------------------------------- yardımcılar
const pack = (c: number) => (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff)) >>> 0;
const hash = (x: number, y = 0, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ease = (v: number) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
const mixc = (a: number, b: number, t: number) => {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t,
    g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t,
    bl = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};
/** fırtına tonu: soluk, koyu, maviye kayık */
const gradeCache = new Map<number, number>();
function grade(c: number) {
  let v = gradeCache.get(c);
  if (v !== undefined) return v;
  const r = (c >> 16) & 255,
    g = (c >> 8) & 255,
    b = c & 255,
    y = 0.3 * r + 0.59 * g + 0.11 * b;
  v =
    (Math.round(clamp(((y * 0.5 + r * 0.5) * 0.5 + 8) / 255) * 255) << 16) |
    (Math.round(clamp(((y * 0.5 + g * 0.5) * 0.56 + 12) / 255) * 255) << 8) |
    Math.round(clamp(((y * 0.5 + b * 0.5) * 0.7 + 26) / 255) * 255);
  gradeCache.set(c, v);
  return v;
}

type Pt = [number, number];
class Buf {
  d: Uint32Array;
  w: number;
  h: number;
  /** 1: renkler fırtına tonundan geçer */
  mode = 0;
  /** true: ton uygulanmaz (ışık, LED, yanan pencere) */
  raw = false;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint32Array(w * h);
  }
  col(c: number) {
    return pack(this.mode && !this.raw ? grade(c) : c);
  }
  p(x: number, y: number, c: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = this.col(c);
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    const k = this.col(c),
      x1 = Math.min(this.w, x + w),
      y1 = Math.min(this.h, y + h);
    for (let j = Math.max(0, y); j < y1; j++)
      for (let i = Math.max(0, x); i < x1; i++) this.d[j * this.w + i] = k;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      this.p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  }
  fill(f: (x: number, y: number) => boolean, x0: number, y0: number, x1: number, y1: number, c: number) {
    const k = this.col(c);
    x0 = Math.max(0, Math.floor(x0));
    y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(this.w, Math.ceil(x1));
    y1 = Math.min(this.h, Math.ceil(y1));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (f(x + 0.5, y + 0.5)) this.d[y * this.w + x] = k;
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: number) {
    this.fill(
      (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
      cx - rx - 1,
      cy - ry - 1,
      cx + rx + 1,
      cy + ry + 1,
      c,
    );
  }
  poly(pts: Pt[], c: number) {
    const xs = pts.map((q) => q[0]),
      ys = pts.map((q) => q[1]);
    this.fill(
      (x, y) => {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i],
            [xj, yj] = pts[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      },
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs) + 1,
      Math.max(...ys) + 1,
      c,
    );
  }
  /** yalnız dolu piksellerin üstüne (gölge, doku) */
  over(x: number, y: number, c: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x])
      this.d[y * this.w + x] = this.col(c);
  }
  /** dolu piksellerin çevresine 1 px dış çizgi (4 komşu) */
  outline(c: number) {
    const { w, h, d } = this,
      k = this.col(c),
      src = d.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        if (
          (x > 0 && src[y * w + x - 1]) ||
          (x < w - 1 && src[y * w + x + 1]) ||
          (y > 0 && src[(y - 1) * w + x]) ||
          (y < h - 1 && src[(y + 1) * w + x])
        )
          d[y * w + x] = k;
      }
  }
  blit(s: Buf, dx: number, dy: number) {
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (let y = 0; y < s.h; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < s.w; x++) {
        const tx = x + dx,
          v = s.d[y * s.w + x];
        if (v && tx >= 0 && tx < this.w) this.d[ty * this.w + tx] = v;
      }
    }
  }
}

// ---------------------------------------------------------------- palet
const SKY = [0x2470cf, 0x3585dc, 0x4d9ce6, 0x6fb5ee, 0x97cdf5, 0xc0e2fa, 0xdff0fb];
const SKY_ST = [0x10141f, 0x161c2a, 0x1e2637, 0x283246, 0x334056, 0x3f4e66, 0x4a5a72];
const WOOD = [0x6b4226, 0x9a6234, 0xc98a4a, 0xe8b571];
const IRON = [0x1d2028, 0x2e323e, 0x474c5c, 0x6c7388];
const STEEL = [0x4d566c, 0x7a859c, 0xaab4c6, 0xdfe5ee];
const SKIN = [0xb5744e, 0xd79c72, 0xecb68a, 0xf8d0a8];
const HAIRC = [0x0e0d15, 0x1b1a26, 0x2c2a44, 0x4a4580];
const SHIRT = [0x5f80b0, 0x86a8d6, 0xc6dcf3, 0xe9f3fd];
const JEAN = [0x1c2a4a, 0x2b3f6b, 0x3d5688, 0x5a76ab];
const BOOT = [0x5a3620, 0x80512f, 0xa66d40, 0xc48c58];
const PINKC = [0x9a3d62, 0xd9668f, 0xf58fb4, 0xffc4da];
const LEAF = [0x1d4a2c, 0x2f6e36, 0x4b9a3f, 0x77c04c, 0xa6dc62];
const GRASS = [0x3a8a3a, 0x4fa843, 0x66bd4e, 0x86cf5c, 0xa9df72];
const STONE = [0x9c9482, 0xbfb49a, 0xd8cdb0, 0xece4cc];

export function v3Layout(W: number, H: number): V3Layout {
  W = Math.max(V3_MIN_W, Math.round(W));
  H = Math.max(V3_MIN_H, Math.round(H));
  const cx = W >> 1,
    tall = H > W * 1.25,
    gy = Math.round(tall ? H * 0.46 : H * 0.47),
    feetY = Math.min(H - (tall ? 70 : 26), gy + (tall ? 128 : 100)),
    rx = cx + 50,
    ry = feetY + 16 - 76;
  return {
    W,
    H,
    cx,
    gy,
    feetY,
    reader: { x: rx, y: ry, w: 34, h: 76 },
    tap: { x: rx - 1, y: ry + 9 },
    cardFrom: { x: cx, y: Math.min(H - 14, feetY + 54) },
    title: { x: cx - 44, y: Math.max(8, gy - 150), w: 88, h: 50 },
  };
}

// ---------------------------------------------------------------- gök, bulut
function drawSky(b: Buf, L: V3Layout, storm: boolean) {
  const cols = storm ? SKY_ST : SKY,
    n = cols.length - 1;
  b.raw = true;
  for (let y = 0; y < L.H; y++) {
    const v = clamp(y / Math.max(1, L.gy)) ** (storm ? 1.3 : 0.85) * n,
      i = Math.min(n - 1, Math.floor(v)),
      f = clamp((v - i - 0.3) / 0.4); // geçiş bandı dar: düz renk şeritleri + ince titreme
    for (let x = 0; x < L.W; x++) b.p(x, y, f > bayer(x, y) ? cols[i + 1] : cols[i]);
  }
  if (!storm) {
    // güneş: sol üst, çekirdek + iki halka + titrek hale
    const sx = Math.round(L.W * 0.2),
      sy = Math.max(16, Math.round(L.gy * 0.14));
    for (let y = sy - 20; y <= sy + 20; y++)
      for (let x = sx - 20; x <= sx + 20; x++) {
        const dd = Math.hypot(x + 0.5 - sx, y + 0.5 - sy);
        if (dd < 8) b.p(x, y, 0xfffbe0);
        else if (dd < 10) b.p(x, y, 0xfff0a8);
        else if (dd < 12) b.p(x, y, 0xbfe2fa);
        else if (dd < 19 && (19 - dd) / 12 > bayer(x, y)) b.p(x, y, 0x8cc6f4);
      }
  }
  b.raw = false;
}

interface Cloud {
  s: Buf;
  x: number;
  y: number;
  v: number;
}
function cloudSprite(w: number, h: number, seed: number, pal: number[]) {
  const s = new Buf(w, h);
  s.raw = true;
  const n = 4 + Math.floor(w / 9),
    blobs: number[][] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      r = h * (0.28 + 0.3 * Math.sin(u * Math.PI) * (0.6 + 0.4 * hash(i, seed, 1)));
    blobs.push([r + u * (w - 2 * r), h - 2 - r * 0.9, r]);
  }
  const inside = (x: number, y: number, grow = 0) =>
    y < h - 2 && blobs.some(([bx, by, r]) => (x - bx) ** 2 + ((y - by) * 1.25) ** 2 <= (r + grow) ** 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      // ışık sol üstten: üst kenar parlak, alt taban gölge
      const top = !inside(x + 0.5 - 1, y + 0.5 - 2),
        low = !inside(x + 0.5 + 1, y + 0.5 + 3) || y > h - 5;
      s.p(x, y, top ? pal[0] : low ? pal[2] : y / h > 0.62 && bayer(x, y) < 0.5 ? pal[2] : pal[1]);
    }
  return s;
}

// ---------------------------------------------------------------- binalar
function tower(b: Buf, x: number, top: number, w: number, base: number, kind: 0 | 1, storm: boolean) {
  const G = kind
      ? [0x153a70, 0x1f559c, 0x2f72c0, 0x5398dc, 0x8fc4f0, 0xcfe8fb]
      : [0x12454f, 0x1c6672, 0x2b8c93, 0x55b3b3, 0x97d8d4, 0xd6f3ee],
    OUT = kind ? 0x0e2548 : 0x0c2c34,
    side = Math.round(w * 0.26),
    fw = w - side,
    h = base - top;
  // taç: sağ kule eğik kesim + anten, sol kule düz teknik kat
  const roof = (i: number) => (kind ? Math.round((i / w) * 14) : i < 6 || i > w - 7 ? 5 : 0);
  for (let i = 0; i < w; i++) {
    const y0 = top + roof(i),
      isSide = i >= fw;
    for (let y = y0; y < base; y++) {
      const fl = (y - top) % 4,
        v = (y - top) / h;
      let c: number;
      if (isSide) {
        c = fl === 0 ? G[0] : (i - fw) % 3 === 2 ? G[0] : v < 0.3 ? G[2] : G[1];
      } else if (fl === 0) c = G[1];
      else if (i % 6 === 5) c = G[1];
      else {
        // cam: göğü yansıtır (üstte açık), çapraz bulut yansımaları, tek tük farklı panel
        const px = Math.floor(i / 6),
          py = Math.floor((y - top) / 4),
          diag = (i * 0.9 + (y - top) * 0.55) / 34,
          band = diag - Math.floor(diag),
          refl = band < 0.16 || (band > 0.3 && band < 0.36),
          blob = hash(Math.floor(i / 9), Math.floor((y - top) / 13), 7 + kind) > 0.72 && v < 0.75;
        let t = v < 0.22 ? 4 : v < 0.5 ? 3 : 2;
        if (refl && v < 0.82) t += 1;
        if (blob) t += 1;
        if (hash(px, py, 3 + kind) > 0.9) t -= 1;
        if (i < 2) t += 1;
        c = G[clamp(t, 2, 5)];
      }
      b.p(x + i, y, c);
      if (storm && fl !== 0 && !isSide && i % 6 !== 5) {
        const px = Math.floor(i / 6),
          py = Math.floor((y - top) / 4),
          on = hash(px, py, 11 + kind) > 0.8 || (hash(py, 5, kind) > 0.84 && hash(px, py, 2) > 0.4);
        if (on) {
          b.raw = true;
          b.p(x + i, y, hash(px, py, 4) > 0.5 ? 0xf4c860 : 0xffe9a6);
          b.raw = false;
        }
      } else if (
        storm &&
        isSide &&
        fl !== 0 &&
        (i - fw) % 3 !== 2 &&
        hash(i, Math.floor((y - top) / 4), 17) > 0.86
      ) {
        b.raw = true;
        b.p(x + i, y, 0xc79a48);
        b.raw = false;
      }
    }
    b.p(x + i, y0 - 1, OUT);
    b.p(x + i, y0, i < fw ? G[5] : G[2]);
  }
  for (let y = top + roof(0); y < base; y++) b.p(x - 1, y, OUT);
  for (let y = top + roof(w - 1); y < base; y++) b.p(x + w, y, OUT);
  for (let y = top + roof(fw); y < base; y++) b.p(x + fw, y, G[0]);
  // anten / teknik kat
  if (kind) {
    b.rect(x + 3, top - 16, 1, 16, OUT);
    b.rect(x + 2, top - 4, 3, 4, G[1]);
    b.raw = true;
    b.p(x + 3, top - 17, storm ? 0xff5a4a : 0xe8eef5);
    b.raw = false;
  } else {
    b.rect(x + 10, top - 5, w - 24, 5, G[1]);
    b.rect(x + 10, top - 6, w - 24, 1, OUT);
    b.rect(x + 9, top - 5, 1, 5, OUT);
    b.rect(x + w - 14, top - 5, 1, 5, OUT);
    b.rect(x + 14, top - 11, 1, 6, OUT);
    b.rect(x + 22, top - 8, 5, 3, G[3]);
  }
  // lobi: iki kat yüksek cam giriş + saçak
  const ly = base - 13;
  b.rect(x, ly, fw, 13, storm ? 0x26303f : 0xbfe3f2);
  for (let i = 0; i < fw; i += 5) b.rect(x + i, ly, 1, 13, G[0]);
  b.rect(x - 1, ly - 2, fw + 2, 2, 0xe9edf2);
  b.rect(x - 1, ly, fw + 2, 1, OUT);
  b.rect(x + (fw >> 1) - 5, base - 10, 10, 10, storm ? 0x3a3424 : 0x8fc4dc);
  b.rect(x + (fw >> 1), base - 10, 1, 10, G[0]);
  if (storm) {
    b.raw = true;
    for (let i = 1; i < fw; i++)
      if (i % 5 && hash(i, 3, kind) > 0.3)
        b.rect(x + i, ly + 2, 1, 11, hash(i, 9) > 0.5 ? 0xe9bd62 : 0xf6dc94);
    b.raw = false;
  }
}

/** kahveci (0) ve hamburgerci (1): 40 px genişlik, zemin katta dükkân, üstte iki kat */
function shop(b: Buf, x: number, base: number, kind: 0 | 1, storm: boolean) {
  const W = 40,
    hgt = kind ? 46 : 52,
    top = base - hgt,
    wall = kind ? [0x8a3d2e, 0xb5553e, 0xcc6c50, 0xe08a68] : [0xb9a57e, 0xdccaa0, 0xeedfba, 0xf8eed2],
    OUT = kind ? 0x3a1812 : 0x4a3f2a;
  b.rect(x, top, W, hgt, wall[2]);
  // tuğla / sıva dokusu
  for (let y = top; y < base - 19; y++)
    for (let i = 0; i < W; i++) {
      if (kind) {
        if ((y - top) % 3 === 2 || (i + ((y - top) % 6 < 3 ? 0 : 3)) % 6 === 0) b.p(x + i, y, wall[1]);
      } else if (hash(i, y, 5) > 0.93) b.p(x + i, y, wall[1]);
    }
  b.rect(x + W - 5, top, 5, hgt - 19, wall[1]); // sağ yan gölge
  b.rect(x, top, W, 2, wall[3]);
  b.rect(x - 1, top - 2, W + 2, 2, kind ? 0x5a281e : 0x8a7a58); // korniş
  b.rect(x - 1, top - 3, W + 2, 1, OUT);
  // üst kat pencereleri (pervaz, kepenk, cam yansıması)
  const rows = kind ? 1 : 2;
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < 3; k++) {
      const wx = x + 4 + k * 12,
        wy = top + 5 + r * 14;
      b.rect(wx - 1, wy - 1, 9, 11, OUT);
      b.rect(wx, wy, 7, 9, 0x35506e);
      b.rect(wx, wy, 3, 4, 0x6f9cc4);
      b.rect(wx + 3, wy, 1, 9, 0xe8eef5);
      b.rect(wx, wy + 4, 7, 1, 0xe8eef5);
      b.rect(wx - 1, wy + 10, 9, 1, wall[3]);
      if (storm && hash(k, r, 21 + kind) > 0.45) {
        b.raw = true;
        b.rect(wx, wy, 3, 4, 0xf4c860);
        b.rect(wx + 4, wy, 3, 4, 0xffe9a6);
        b.rect(wx, wy + 5, 3, 4, 0xe9b550);
        b.rect(wx + 4, wy + 5, 3, 4, 0xf4c860);
        b.raw = false;
      }
    }
  if (kind) {
    // hamburgerci çatı tabelası: tabak üstünde iri hamburger (yazı yok)
    const sx = x + 12,
      sy = top - 17;
    b.rect(sx - 1, sy - 1, 18, 15, OUT);
    b.rect(sx, sy, 16, 13, 0xffd23e);
    b.rect(sx, sy, 16, 1, 0xfff0a0);
    b.rect(sx + 3, sy + 13, 1, 2, OUT);
    b.rect(sx + 12, sy + 13, 1, 2, OUT);
    b.raw = storm;
    if (storm) b.rect(sx, sy, 16, 13, 0xffdf6a);
    b.rect(sx + 4, sy + 2, 8, 1, 0xd98a2e); // üst ekmek
    b.rect(sx + 3, sy + 3, 10, 2, 0xe8a548);
    b.p(sx + 5, sy + 3, 0xfff0c8);
    b.p(sx + 8, sy + 2, 0xfff0c8);
    b.p(sx + 10, sy + 3, 0xfff0c8);
    b.rect(sx + 2, sy + 5, 12, 1, 0x58b84a); // marul
    b.rect(sx + 3, sy + 6, 10, 1, 0xf0452e); // domates
    b.rect(sx + 3, sy + 7, 10, 2, 0x6b3a22); // köfte
    b.rect(sx + 2, sy + 8, 3, 1, 0xffc83a); // peynir
    b.rect(sx + 9, sy + 8, 4, 1, 0xffc83a);
    b.rect(sx + 3, sy + 9, 10, 2, 0xe8a548); // alt ekmek
    b.rect(sx + 4, sy + 11, 8, 1, 0xc97a28);
    b.raw = false;
  }
  // dükkân cephesi
  const fy = base - 19,
    fr = kind ? [0x7a1d1a, 0xc2302a, 0xe8483a] : [0x1f3d2e, 0x2f5a44, 0x44785a];
  b.rect(x, fy, W, 19, fr[1]);
  b.rect(x, fy, W, 1, fr[2]);
  b.rect(x, base - 3, W, 3, fr[0]);
  // vitrin camı (sıcak iç mekân) + kapı
  const glass = storm ? 0xf2c866 : 0x9cc8dc,
    glass2 = storm ? 0xffe6a0 : 0xd3ecf5;
  b.raw = storm;
  b.rect(x + 3, fy + 8, 20, 8, glass);
  b.rect(x + 3, fy + 8, 20, 2, glass2);
  b.rect(x + 27, fy + 7, 9, 12, glass);
  b.rect(x + 27, fy + 7, 9, 2, glass2);
  b.raw = false;
  b.rect(x + 12, fy + 8, 1, 8, fr[0]);
  // içeride tezgâh / raf silueti
  b.rect(x + 4, fy + 13, 8, 3, kind ? 0x5a2a20 : 0x5a4630);
  b.rect(x + 14, fy + 12, 2, 4, kind ? 0x5a2a20 : 0x5a4630);
  b.rect(x + 18, fy + 11, 3, 5, kind ? 0x5a2a20 : 0x5a4630);
  b.rect(x + 26, fy + 6, 11, 1, fr[0]);
  b.rect(x + 26, fy + 6, 1, 13, fr[0]);
  b.rect(x + 36, fy + 6, 1, 13, fr[0]);
  b.p(x + 34, fy + 13, 0xffd23e);
  if (!kind) {
    // kahveci: yuvarlak asma tabela, fincan + buhar
    const sx = x + 1,
      sy = fy - 14;
    b.rect(sx + 4, sy - 2, 1, 3, OUT);
    b.ell(sx + 4.5, sy + 5, 5.6, 5.6, OUT);
    b.ell(sx + 4.5, sy + 5, 4.6, 4.6, 0x6b4226);
    b.rect(sx + 2, sy + 4, 5, 3, 0xfff6e0);
    b.rect(sx + 3, sy + 7, 3, 1, 0xfff6e0);
    b.p(sx + 7, sy + 5, 0xfff6e0);
    b.p(sx + 3, sy + 2, 0xe8d8b8);
    b.p(sx + 5, sy + 1, 0xe8d8b8);
    b.p(sx + 5, sy + 3, 0xe8d8b8);
  }
  b.rect(x - 1, top - 2, 1, hgt + 2, OUT);
  b.rect(x + W, top - 2, 1, hgt + 2, OUT);
}
/** tente: dükkân cephesinin üstünde, etek ucu rüzgârla dalgalanır (kare başına çizilir) */
function awning(b: Buf, x: number, base: number, kind: 0 | 1, t: number, gust: number) {
  const fy = base - 19,
    A = kind ? [0xd8322a, 0xffd23e] : [0x7a4a2a, 0xf4e6c4],
    Ash = kind ? [0xa82420, 0xd9a82c] : [0x5a3620, 0xcdbd98];
  for (let i = -2; i < 42; i++) {
    const s = Math.floor((i + 2) / 4) & 1;
    b.p(x + i, fy + 1, V3_OUTLINE);
    b.p(x + i, fy + 2, A[s]);
    b.p(x + i, fy + 3, A[s]);
    b.p(x + i, fy + 4, A[s]);
    b.p(x + i, fy + 5, Ash[s]);
    // etek: dalga rüzgârla kayar
    const wv = Math.sin(i * 0.7 - t * 0.006 * (1 + gust)) * (0.6 + gust * 0.9),
      len = 1 + ((i + 2) % 4 === 3 ? 0 : 1) + (wv > 0.5 ? 1 : 0);
    for (let k = 0; k < len; k++) b.p(x + i, fy + 6 + k, k === len - 1 ? Ash[s] : A[s]);
  }
}
function genericBuilding(
  b: Buf,
  x: number,
  w: number,
  h: number,
  base: number,
  seed: number,
  storm: boolean,
) {
  const P = [
      [0x8f8a9c, 0xb4afc0, 0xd2cedb],
      [0xa58a6a, 0xc8ad88, 0xe3cfae],
      [0x6f8aa0, 0x93aec2, 0xbcd2e0],
      [0x9a6a58, 0xc08a74, 0xdcae98],
    ][Math.floor(hash(seed, 1) * 4)],
    OUT = 0x2e3040,
    top = base - h;
  b.rect(x, top, w, h, P[1]);
  b.rect(x, top, 2, h, P[2]);
  b.rect(x + w - 4, top, 4, h, P[0]);
  b.rect(x - 1, top - 1, w + 2, 2, P[0]);
  b.rect(x - 1, top - 2, w + 2, 1, OUT);
  for (let y = top + 4; y < base - 14; y += 8)
    for (let i = 3; i < w - 6; i += 7) {
      b.rect(x + i, y, 4, 5, 0x3a5674);
      b.rect(x + i, y, 2, 2, 0x7fa6c8);
      b.rect(x + i, y + 5, 4, 1, P[2]);
      if (storm && hash(i, y, seed) > 0.55) {
        b.raw = true;
        b.rect(x + i, y, 4, 5, hash(i, y, 3) > 0.5 ? 0xf4c860 : 0xe2ae50);
        b.raw = false;
      }
    }
  // zemin kat: vitrin
  b.rect(x + 2, base - 11, w - 4, 8, storm ? 0x7a6a44 : 0x8fb8cc);
  b.rect(x + 2, base - 11, w - 4, 2, storm ? 0xb09658 : 0xc4e0ec);
  for (let i = 2; i < w - 2; i += 8) b.rect(x + i, base - 11, 1, 8, P[0]);
  b.rect(x, base - 13, w, 2, P[0]);
  b.rect(x - 1, top - 2, 1, h + 2, OUT);
  b.rect(x + w, top - 2, 1, h + 2, OUT);
}

function drawCity(b: Buf, L: V3Layout, storm: boolean) {
  const { W, cx, gy } = L;
  // uzak siluet: iki ton, atmosferde erimiş
  for (let pass = 0; pass < 2; pass++) {
    let x = -6 + pass * 5;
    let k = 0;
    while (x < W) {
      const w = 9 + Math.floor(hash(k, pass, 31) * 12),
        h = (pass ? 34 : 58) * (0.45 + hash(k, pass, 32) * 0.75),
        c = pass ? 0xa8cdee : 0xc2ddf4;
      b.rect(x, gy - h, w, h, c);
      b.rect(x, gy - h, 1, h, pass ? 0xb9d8f2 : 0xd0e6f8);
      for (let yy = gy - h + 3; yy < gy - 4; yy += 4)
        for (let xx = x + 2; xx < x + w - 1; xx += 3)
          if (hash(xx, yy, 33) > 0.6) {
            if (storm && hash(xx, yy, 35) > 0.6) {
              b.raw = true;
              b.p(xx, yy, 0xb8964e);
              b.raw = false;
            } else b.p(xx, yy, pass ? 0x93bde4 : 0xb2d2ee);
          }
      x += w + Math.floor(hash(k, pass, 34) * 4);
      k++;
    }
  }
  const hR = Math.min(205, gy - 24),
    hL = Math.round(hR * 0.84);
  // yanlarda sıradan binalar (yatayda ufuk uzar)
  let x = cx - 104,
    k = 0;
  while (x > -40) {
    const w = 30 + Math.floor(hash(k, 41) * 14);
    x -= w + 2;
    genericBuilding(b, x, w, 34 + Math.floor(hash(k, 42) * 30), gy, k + 3, storm);
    k++;
  }
  x = cx + 104;
  while (x < W + 10) {
    const w = 30 + Math.floor(hash(k, 43) * 14);
    genericBuilding(b, x, w, 34 + Math.floor(hash(k, 44) * 30), gy, k + 9, storm);
    x += w + 2;
    k++;
  }
  tower(b, cx - 100, gy - hL, 52, gy, 0, storm);
  tower(b, cx + 46, gy - hR, 56, gy, 1, storm);
  shop(b, cx - 43, gy, 0, storm);
  shop(b, cx + 3, gy, 1, storm);
  b.rect(cx - 2, gy - 30, 4, 30, 0x5a6478); // iki dükkân arası dar pasaj
  b.rect(cx - 2, gy - 30, 1, 30, 0x2e3040);
  b.rect(cx + 1, gy - 30, 1, 30, 0x2e3040);
}

// ---------------------------------------------------------------- zemin
function pathHalf(L: V3Layout, y: number) {
  // yol: bank önünden alta doğru açılır (perspektif)
  const y0 = L.feetY - 8,
    v = clamp((y - y0) / Math.max(1, L.H - y0));
  return 30 + v * v * (L.W * 0.2) + v * 18;
}
function drawGround(b: Buf, L: V3Layout, storm: boolean) {
  const { W, H, cx, gy, feetY } = L;
  // kaldırım
  b.rect(0, gy, W, 9, STONE[2]);
  b.rect(0, gy, W, 1, STONE[3]);
  for (let x = 0; x < W; x++) {
    if ((x + 3) % 9 === 0) b.rect(x, gy + 1, 1, 6, STONE[1]);
    if (hash(x, 1, 51) > 0.9) b.p(x, gy + 2 + Math.floor(hash(x, 2, 52) * 4), STONE[1]);
  }
  b.rect(0, gy + 7, W, 1, STONE[1]);
  b.rect(0, gy + 8, W, 1, STONE[0]);
  // çim: uzakta açık/sarımsı, yakında koyu; değer gürültüsüyle öbekler
  for (let y = gy + 9; y < H; y++) {
    const v = (y - gy - 9) / Math.max(1, H - gy - 9);
    for (let x = 0; x < W; x++) {
      const n =
        hash(Math.floor(x / 7), Math.floor(y / 4), 53) * 0.5 +
        hash(Math.floor((x + y) / 3), Math.floor(y / 2), 54) * 0.3 +
        hash(x, y, 55) * 0.2;
      let t = 3 - v * 1.6 + (n - 0.5) * 1.5;
      if (hash(x, y, 56) > 0.965) t += 1;
      b.p(x, y, GRASS[clamp(Math.round(t), 0, 4)]);
    }
  }
  // çit: kaldırımla çim arası alçak şimşir (çiçekli)
  for (let x = 0; x < W; x++) {
    if (Math.abs(x - cx) < 22) continue; // parkın girişi
    const hh = 5 + (hash(Math.floor(x / 3), 57) > 0.5 ? 1 : 0);
    for (let k = 0; k < hh; k++) {
      const y = gy + 11 - k;
      b.p(x, y, k === hh - 1 ? LEAF[3] : k === 0 ? LEAF[0] : hash(x, k, 58) > 0.6 ? LEAF[1] : LEAF[2]);
    }
    b.p(x, gy + 11 - hh, LEAF[0]);
    if (hash(x, 59) > 0.88) {
      b.raw = !storm ? false : false;
      b.p(
        x,
        gy + 9 - Math.floor(hash(x, 60) * 3),
        [0xff6f91, 0xffe45c, 0xffffff][Math.floor(hash(x, 61) * 3)],
      );
    }
  }
  for (const s of [-1, 1]) {
    // giriş babaları
    const px = cx + s * 22 - (s < 0 ? 3 : 0);
    b.rect(px, gy + 3, 3, 9, STONE[1]);
    b.rect(px, gy + 3, 1, 9, STONE[3]);
    b.rect(px - 1, gy + 2, 5, 2, STONE[2]);
    b.rect(px - 1, gy + 1, 5, 1, 0x4a4638);
    b.rect(px - 1, gy + 4, 1, 8, 0x4a4638);
    b.rect(px + 3, gy + 4, 1, 8, 0x4a4638);
  }
  // taş yol
  const y0 = gy + 9;
  for (let y = y0; y < H; y++) {
    const half = y < feetY - 8 ? 20 + ((y - y0) / Math.max(1, feetY - 8 - y0)) * 10 : pathHalf(L, y),
      row = Math.floor(Math.pow(Math.max(0, y - y0), 0.72) * 1.35);
    const rowN = Math.floor(Math.pow(Math.max(0, y + 1 - y0), 0.72) * 1.35);
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const e = half - Math.abs(x + 0.5 - cx);
      if (e < 0) continue;
      const jagged = e < 1.2 && hash(x, y, 62) > 0.55;
      if (jagged) continue;
      const u = (x - cx) / half,
        col = Math.floor(u * 3.5 + (row & 1 ? 0.5 : 0) + 20),
        colN = Math.floor(((x + 1 - cx) / half) * 3.5 + (row & 1 ? 0.5 : 0) + 20);
      let c = STONE[2];
      const tone = hash(col, row, 63);
      if (tone > 0.72) c = STONE[3];
      else if (tone < 0.2) c = 0xcbbf9f;
      if (row !== rowN || col !== colN) c = STONE[1];
      if (e < 1.6) c = STONE[0];
      if (hash(x, y, 64) > 0.975) c = STONE[1];
      b.p(x, y, c);
      if (storm) {
        // ıslak taş: gök yansıması ve birikinti
        const pud = hash(Math.floor(x / 9), Math.floor(y / 4), 65) > 0.72 && e > 3;
        if (pud) {
          b.raw = true;
          b.p(x, y, hash(x >> 1, y, 66) > 0.8 ? 0x8fa2c0 : 0x56657f);
          b.raw = false;
        }
      }
    }
  }
  // çimde küçük çiçek öbekleri
  for (let i = 0; i < Math.floor((W * (H - gy)) / 900); i++) {
    const fx = Math.floor(hash(i, 71) * W),
      fy = gy + 16 + Math.floor(hash(i, 72) * (H - gy - 20));
    if (Math.abs(fx - cx) < pathHalf(L, fy) + 4 || (Math.abs(fx - cx) < 60 && Math.abs(fy - feetY + 20) < 30))
      continue;
    const c = [0xffffff, 0xffe45c, 0xff9ab8, 0xfff2a8][i % 4];
    b.p(fx, fy, c);
    if (i % 3 === 0) b.p(fx + 2, fy + 1, c);
    if (i % 5 === 0) b.p(fx - 1, fy + 2, c);
    b.p(fx, fy + 1, GRASS[0]);
  }
}
/** çim tutamları: uçları rüzgârla yatar (kare başına) */
function tufts(b: Buf, L: V3Layout, t: number, gust: number) {
  const { W, H, cx, gy, feetY } = L,
    n = Math.floor((W * (H - gy)) / 260);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i, 81) * W),
      y = gy + 18 + Math.floor(hash(i, 82) * (H - gy - 20));
    if (Math.abs(x - cx) < (y < feetY - 8 ? 32 : pathHalf(L, y) + 2)) continue;
    const big = y > feetY ? 1 : 0,
      sway = Math.sin(t * 0.004 * (1 + gust * 0.8) - x * 0.07 + hash(i, 83) * 2) * (0.7 + gust * 1.2),
      dx = sway > 0.45 ? 1 : sway < -0.75 ? -1 : 0;
    b.p(x, y, GRASS[0]);
    b.p(x + 1, y, GRASS[1]);
    b.p(x - 1, y - 1, GRASS[0]);
    b.p(x + dx, y - 1, GRASS[4]);
    b.p(x + 2 + dx, y - 1, GRASS[1]);
    if (big) {
      b.p(x + dx * 2, y - 2, GRASS[4]);
      b.p(x + 2 + dx, y - 2, GRASS[3]);
      b.p(x - 1 + dx, y - 2, GRASS[1]);
      b.p(x + dx * 2, y - 3, GRASS[3]);
    }
  }
}

// ---------------------------------------------------------------- ağaç
interface Tree {
  x: number;
  base: number;
  h: number;
  r: number;
  seed: number;
}
function treeTrunk(b: Buf, T: Tree) {
  const { x, base, h } = T,
    BK = [0x3a2616, 0x5a3c22, 0x7a5630, 0x9a7444];
  for (let y = 0; y < h; y++) {
    const v = y / h,
      w = Math.round(3 + (1 - v) * 0 + v * v * 4 + (v > 0.9 ? 2 : 0)),
      yy = base - h + y,
      lean = Math.round(Math.sin(v * 2.2 + T.seed) * 1.2);
    for (let i = -w; i <= w; i++) {
      const u = (i + w) / (2 * w);
      let c = u < 0.25 ? BK[3] : u < 0.6 ? BK[2] : BK[1];
      if (hash(i + lean, Math.floor(yy / 2), T.seed) > 0.72) c = BK[1];
      if (i === -w || i === w) c = BK[0];
      b.p(x + i + lean, yy, c);
    }
  }
  // dallar
  for (const s of [-1, 1])
    for (let k = 0; k < 14; k++) {
      b.p(x + s * (2 + k), base - h - Math.round(k * 0.9), BK[s < 0 ? 2 : 1]);
      b.p(x + s * (2 + k), base - h - Math.round(k * 0.9) + 1, BK[0]);
    }
  // dipte gölge
  for (let i = -16; i <= 20; i++)
    for (let k = 0; k < 4; k++)
      if (Math.abs(i - 2) / 18 + k / 5 < 1 && (i + k) % 2 === 0) b.over(x + i, base + k, GRASS[0]);
}
interface Clump {
  s: Buf;
  ox: number;
  oy: number;
  ph: number;
  lift: number;
}
/** taç öbekleri: her biri önceden gölgelenmiş küçük doku (ışık sol üstten, yaprak beneği, tırtıklı kenar) */
function treeClumps(T: Tree, storm: boolean): Clump[] {
  const { r, seed } = T,
    n = 11,
    out: Clump[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed,
      rr = i < 7 ? r * 0.62 : r * 0.3,
      cr = r * (i < 7 ? 0.5 : 0.56) * (0.8 + hash(i, seed, 91) * 0.4),
      ox = Math.cos(a) * rr * 1.15,
      oy = Math.sin(a) * rr * 0.8 - (i >= 7 ? r * 0.12 : 0),
      sz = Math.ceil(cr) * 2 + 3,
      c = sz / 2,
      sp = new Buf(sz, sz);
    sp.mode = storm ? 1 : 0;
    for (let yy = 0; yy < sz; yy++)
      for (let xx = 0; xx < sz; xx++) {
        const ex = xx + 0.5 - c,
          ey = (yy + 0.5 - c) * 1.12,
          d = Math.hypot(ex, ey) / cr,
          rag = 1 - hash(xx, yy, seed + 93 + i) * 0.2;
        if (d > rag) continue;
        const lit = (-ex * 0.6 - ey * 0.8) / cr,
          sk = hash(xx, yy, seed + 94 + i);
        let tone = lit > 0.55 ? 4 : lit > 0.15 ? 3 : lit > -0.35 ? 2 : 1;
        if (sk > 0.8) tone += 1;
        else if (sk < 0.22) tone -= 1;
        if (d > rag - 0.14) tone = lit > 0.2 ? Math.max(tone - 1, 2) : 0;
        sp.p(xx, yy, LEAF[clamp(tone, 0, 4)]);
      }
    out.push({
      s: sp,
      ox: ox - c,
      oy: oy - c,
      ph: hash(i, seed, 92) * 6.28,
      lift: 0.5 + (-oy + r) / (2 * r),
    });
  }
  return out;
}
/** taç: öbekler arkadan öne, her biri kendi fazıyla sallanır (kare başına yalnız kaydırıp basar) */
function treeCanopy(b: Buf, T: Tree, clumps: Clump[], t: number, gust: number) {
  const cy = T.base - T.h - T.r * 0.55;
  for (const c of clumps) {
    const sw = Math.sin(t * 0.0025 * (1 + gust * 0.9) + c.ph) * (1.1 + gust * 2.2) + gust * 1.5,
      dx = Math.round(sw * c.lift),
      dy = Math.round(Math.sin(t * 0.0031 + c.ph * 2) * 0.6 * (1 + gust));
    b.blit(c.s, T.x + c.ox + dx, cy + c.oy + dy);
  }
}

// ---------------------------------------------------------------- bank + Pınar
export const V3_BENCH = { w: 104, h: 76 };
function benchSprite(storm: boolean) {
  // yerel: zemin y = 74; oturak üstü y = 36; sırtlık y = 4..30
  const s = new Buf(V3_BENCH.w, V3_BENCH.h);
  s.mode = storm ? 1 : 0;
  const W = V3_BENCH.w;
  const slat = (y: number, h: number, lit = 0) => {
    s.rect(3, y, W - 6, h, WOOD[2]);
    s.rect(3, y, W - 6, 1, WOOD[3]);
    s.rect(3, y + h - 1, W - 6, 1, WOOD[1]);
    for (let x = 4; x < W - 4; x++) {
      const g = hash(Math.floor(x / 5), y, 101);
      if (g > 0.8 && h > 2) s.p(x, y + 1 + (h > 3 ? Math.floor(g * 10) % (h - 2) : 0), WOOD[1]); // damar
      if (lit && x < W * 0.42 && hash(x, y, 102) > 0.5) s.p(x, y, 0xf8d79a);
    }
    for (const bx of [10, W - 12]) {
      s.p(bx, y + (h >> 1), IRON[1]); // cıvata
      s.p(bx + 1, y + (h >> 1), IRON[3]);
    }
  };
  // arka ayaklar + sırtlık dikmeleri (dökme demir)
  for (const x of [7, W - 11]) {
    s.rect(x, 2, 4, 72, IRON[1]);
    s.rect(x, 2, 1, 72, IRON[3]);
    s.rect(x + 3, 2, 1, 72, IRON[0]);
  }
  slat(4, 6, 1);
  slat(13, 6);
  slat(22, 6);
  // oturak: üst yüzey (ışıklı) + ön alın
  s.rect(1, 35, W - 2, 6, WOOD[3]);
  for (let x = 2; x < W - 2; x++) {
    if (hash(Math.floor(x / 6), 3, 103) > 0.7) s.p(x, 37, WOOD[2]);
    s.p(x, 38, WOOD[2]);
    if (hash(x, 5, 104) > 0.7) s.p(x, 36, 0xf8d79a);
  }
  s.rect(1, 41, W - 2, 4, WOOD[2]);
  s.rect(1, 44, W - 2, 1, WOOD[1]);
  s.rect(1, 45, W - 2, 1, WOOD[0]);
  // kol dayama (kıvrık demir) + ön ayaklar
  for (const sx of [0, 1]) {
    const x = sx ? W - 6 : 2,
      m = sx ? -1 : 1;
    s.rect(x, 22, 4, 4, IRON[2]);
    s.rect(x - (sx ? 0 : 1) + (sx ? 0 : 0), 21, 5, 1, IRON[3]);
    s.rect(x, 26, 4, 10, IRON[1]);
    s.rect(x + (sx ? 3 : 0), 26, 1, 10, sx ? IRON[0] : IRON[3]);
    s.rect(x, 46, 4, 26, IRON[1]);
    s.rect(x, 46, 1, 26, IRON[3]);
    s.rect(x + 3, 46, 1, 26, IRON[0]);
    s.rect(x - 1 + (m < 0 ? 0 : 0), 72, 6, 2, IRON[1]);
    s.rect(x - 1, 72, 6, 1, IRON[2]);
    // ayaklar arası süs kıvrımı
    for (let k = 0; k < 6; k++) s.p(x + (sx ? -1 - k : 4 + k), 46 + k, IRON[2]);
  }
  s.rect(6, 58, W - 12, 2, IRON[1]); // alt gergi
  s.rect(6, 58, W - 12, 1, IRON[2]);
  s.outline(V3_OUTLINE);
  return s;
}

export const V3_FIG = { w: 72, h: 128, ox: 32, feet: 126 };
/**
 * Bankta oturan Pınar, önden (64×128; ayak tabanı y = 126). Oran: baş ≈ 24 px, oturur boy ≈ 5 baş; uyluklar bize
 * doğru kısalmış (üstleri ışıkta), diz altı ince ve gölgede, ayaklar hafif açık. Yüz boyalı kapak görseline göre:
 * geniş yüz, ortadan ayrık siyah saç + topuz, yarı inik ağır üst kapak, düz kısa kalın kaş, küçük burun, küçük düz
 * ağız, pembe yanak, pembe kulaklık. `wind` (-1..2): saç uçları ve gömlek eteği kayar.
 */
function pinarSprite(storm: boolean, wind: number) {
  const s = new Buf(V3_FIG.w, V3_FIG.h);
  s.mode = storm ? 1 : 0;
  const cx = 32;
  // --- arka saç (omuzların arkasına dökülür)
  s.ell(cx, 23, 14.5, 15, HAIRC[1]);
  s.rect(18, 24, 28, 22, HAIRC[1]);
  // --- bacaklar (Cenk 2026-12-03: "bacak bacak üstüne ve hafif yana"): gövde bize dönük, bacaklar 3/4 sağa.
  //     Uyluklar oturak hizasında yatay ve ince; alttaki bacağın dizi 90° kırık, baldırı dik, botu yerde;
  //     üstteki bacak dizden öne sarkar, botu havada. Siluette "oturuyor" okunur.
  // Kesişme (Cenk 2026-12-03, rev 4): üst uyluk alttaki dizin üstünden geçer, diz yuvarlak; üst baldır dizden dik
  // sarkar (alt baldırın önünde, araları 1 px iç çizgi). İki bot da tam siluet: kürk yaka, gövde, burun, taban.
  // Havadaki bot x ≤ 64 (turnike koluna değmez), yerdeki bot taban y = 124–125'te zemine basar.
  const FUR = 0xf2e6cc,
    FUR_D = 0xcdbb98,
    SOLE = 0x2a1c14;
  const fur = (x0: number, x1: number, y0: number, y1: number, seed: number) => {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) s.p(x, y, x >= x1 - 2 ? FUR_D : FUR);
    for (let x = x0; x <= x1; x++) {
      if (hash(x, 1, seed) > 0.45) s.p(x, y1 + 1, x >= x1 - 2 ? FUR_D : FUR); // yakanın püskül alt kenarı
      if (hash(x, 2, seed) > 0.6) s.p(x, y0, 0xffffff);
      if (hash(x, 3, seed) > 0.6) s.p(x, y1, FUR_D);
    }
    s.p(x0, y0, FUR_D);
  };
  // alttaki bacak: bot yerde, burun sağa (3/4)
  s.rect(44, 105, 9, 13, BOOT[2]); // konç
  s.poly(
    [
      [44, 116],
      [52, 116],
      [55, 117],
      [57, 119],
      [58, 121],
      [58, 123],
      [44, 123],
    ],
    BOOT[2],
  ); // ayak + yuvarlak burun
  s.rect(44, 105, 3, 18, BOOT[3]);
  s.rect(51, 105, 2, 11, BOOT[1]);
  s.line(53, 117, 57, 120, BOOT[3]); // burnun üstü ışıkta
  s.line(52, 117, 55, 118, BOOT[3]);
  s.line(47, 110, 50, 110, BOOT[1]); // konçta kırışık
  s.line(48, 114, 51, 114, BOOT[1]);
  s.rect(44, 122, 15, 1, BOOT[1]);
  s.rect(43, 124, 16, 2, SOLE); // taban
  s.rect(44, 123, 15, 1, 0x6e4a2c); // taban dikişi
  // alttaki baldır: dizden aşağı, hafif geriye; üst bacağın gölgesinde
  s.poly(
    [
      [47, 85],
      [54, 85],
      [53, 103],
      [45, 103],
    ],
    JEAN[1],
  );
  s.line(46, 92, 46, 102, JEAN[2]);
  s.line(47, 86, 47, 92, JEAN[2]);
  s.line(53, 88, 52, 102, JEAN[0]);
  s.p(49, 96, JEAN[0]);
  fur(43, 53, 101, 104, 111); // kürk yaka
  // alttaki uyluk: üsttekinin altından görünen koyu şerit + diz
  s.poly(
    [
      [24, 78],
      [49, 80],
      [53, 82],
      [54, 86],
      [47, 87],
      [24, 85],
    ],
    JEAN[1],
  );
  s.line(25, 85, 46, 87, JEAN[0]);
  s.rect(50, 83, 3, 2, JEAN[2]); // alt diz
  // havadaki bot: burun aşağı-sağa, tabanın alt kenarı görünür
  s.poly(
    [
      [54, 100],
      [62, 100],
      [63, 104],
      [64, 107],
      [64, 111],
      [62, 113],
      [57, 113],
      [54, 110],
    ],
    BOOT[2],
  );
  s.line(55, 100, 55, 110, BOOT[3]);
  s.line(56, 100, 56, 111, BOOT[3]);
  s.line(61, 100, 61, 104, BOOT[1]);
  s.line(62, 104, 63, 106, BOOT[3]); // burun üstü
  s.p(63, 108, BOOT[1]);
  s.p(58, 104, BOOT[1]);
  s.p(59, 107, BOOT[1]);
  s.line(57, 113, 62, 113, SOLE); // taban
  s.line(63, 112, 64, 111, SOLE);
  s.line(54, 100, 54, 109, V3_OUTLINE); // yerdeki bacaktan ayıran iç çizgi
  // üstteki baldır: dizden dik sarkar
  s.poly(
    [
      [55, 82],
      [62, 81],
      [61, 96],
      [55, 96],
    ],
    JEAN[2],
  );
  s.line(56, 83, 56, 96, JEAN[3]);
  s.line(61, 83, 60, 96, JEAN[1]);
  s.p(58, 89, JEAN[1]);
  s.p(59, 93, JEAN[1]);
  s.line(54, 84, 54, 99, V3_OUTLINE); // alt baldırla arası
  fur(53, 63, 95, 99, 112); // kürk yaka
  // üstteki uyluk: kalçadan dize; alttaki dizin üstünden geçer, diz yuvarlak ve ışıkta
  s.poly(
    [
      [22, 72],
      [40, 72],
      [56, 73],
      [60, 74],
      [62, 76],
      [63, 80],
      [61, 83],
      [55, 83],
      [38, 81],
      [22, 80],
    ],
    JEAN[2],
  );
  s.line(23, 72, 55, 73, JEAN[3]);
  s.line(30, 73, 57, 74, JEAN[3]);
  s.line(23, 80, 38, 81, JEAN[1]);
  s.line(38, 81, 54, 83, JEAN[1]);
  s.line(24, 79, 38, 80, JEAN[1]);
  s.line(33, 76, 39, 77, JEAN[1]); // kumaş kırışığı
  s.line(48, 77, 52, 78, JEAN[1]);
  s.rect(57, 75, 4, 4, JEAN[3]); // diz kapağı
  s.rect(58, 75, 2, 2, 0x7e99c8);
  s.line(62, 80, 61, 82, JEAN[1]);
  s.line(40, 82, 53, 84, V3_OUTLINE); // üst uyluğun alt kenarı: alttaki dizin üstünden geçtiği çizgi
  // --- gövde: önü açık oversize çizgili gömlek + beyaz tişört
  const hem = wind > 0.6 ? 1 : 0;
  const shirtPoly: Pt[] = [
    [15, 45],
    [21, 40],
    [43, 40],
    [49, 45],
    [50, 60],
    [50, 74],
    [14, 74],
    [14, 60],
  ];
  s.poly(shirtPoly, SHIRT[2]);
  const base = s.col(SHIRT[2]);
  for (let y = 40; y < 75; y++)
    for (let x = 13; x < 52; x++) {
      if (s.get(x, y) !== base) continue;
      const stripe = (x + 1) % 3 === 0;
      let c = stripe ? SHIRT[1] : SHIRT[2];
      if (x < 19 && y > 43) c = stripe ? SHIRT[1] : SHIRT[3];
      if (x > 44) c = stripe ? SHIRT[0] : SHIRT[1];
      if (y > 71) c = stripe ? SHIRT[0] : SHIRT[1];
      s.p(x, y, c);
    }
  // tişört (açıklık aşağı genişler)
  s.poly(
    [
      [28, 39],
      [36, 39],
      [39, 73],
      [25, 73],
    ],
    0xf6f1e6,
  );
  s.rect(36, 46, 3, 27, 0xdcd6ca);
  s.rect(28, 39, 8, 2, 0xcfc8ba); // çene gölgesi
  s.rect(26, 71, 13, 2, 0xdcd6ca);
  s.line(28, 41, 31, 43, 0xdcd6ca); // yuvarlak yaka
  s.line(36, 41, 33, 43, 0xdcd6ca);
  // gömleğin ön kenarları + yaka
  s.line(27, 42, 24, 73, SHIRT[0]);
  s.line(37, 42, 40, 73, SHIRT[0]);
  s.poly(
    [
      [23, 39],
      [29, 39],
      [27, 47],
      [22, 44],
    ],
    SHIRT[3],
  );
  s.poly(
    [
      [41, 39],
      [35, 39],
      [37, 47],
      [42, 44],
    ],
    SHIRT[2],
  );
  s.line(22, 44, 27, 47, SHIRT[0]);
  s.line(42, 44, 37, 47, SHIRT[0]);
  s.p(41, 54, 0xffffff);
  s.p(41, 62, 0xffffff); // düğmeler
  if (hem) {
    s.rect(50, 70, 2, 4, SHIRT[1]);
    s.p(52, 72, SHIRT[0]);
  }
  // çapraz çanta kayışı: sağ omuzdan sol kalçaya
  s.line(43, 41, 19, 70, 0x7a5636);
  s.line(44, 42, 20, 71, 0x5a3c24);
  // --- kollar
  // sol (ekranda sol): üst kol yanda, dirsek bükük, ön kol bardağa uzanır
  s.rect(12, 45, 7, 16, SHIRT[2]);
  s.rect(12, 45, 2, 16, SHIRT[3]);
  for (let y = 46; y < 61; y++) s.p(16, y, SHIRT[1]);
  s.poly(
    [
      [12, 59],
      [19, 57],
      [26, 63],
      [24, 69],
      [13, 66],
    ],
    SHIRT[2],
  );
  s.line(14, 63, 23, 66, SHIRT[1]);
  s.line(13, 66, 24, 69, SHIRT[0]);
  s.line(12, 60, 12, 65, SHIRT[3]);
  // sağ: ön kol uyluğa iner, el dizin üstünde
  s.rect(45, 45, 7, 16, SHIRT[1]);
  s.rect(45, 45, 2, 16, SHIRT[2]);
  for (let y = 46; y < 61; y++) s.p(49, y, SHIRT[0]);
  s.poly(
    [
      [52, 59],
      [45, 57],
      [38, 70],
      [43, 74],
      [51, 66],
    ],
    SHIRT[1],
  );
  s.line(50, 62, 42, 71, SHIRT[0]);
  s.line(51, 66, 43, 74, SHIRT[0]);
  s.rect(37, 73, 6, 4, SKIN[2]); // sağ el dizde
  s.rect(37, 73, 6, 1, SKIN[3]);
  s.rect(38, 77, 5, 1, SKIN[1]);
  s.p(37, 77, 0xff5d8f);
  s.p(39, 78, 0xff5d8f);
  s.p(41, 78, 0xff5d8f);
  // --- ice latte: şeffaf bardak, kapak, yeşil pipet (sol el)
  s.line(26, 50, 28, 42, 0x3fbf74);
  s.line(27, 50, 29, 42, 0x2e8a55);
  s.rect(29, 41, 3, 1, 0x3fbf74);
  s.rect(20, 54, 11, 16, 0xd7ebf9);
  s.rect(21, 56, 9, 5, 0x7e4a2a); // espresso
  s.rect(21, 61, 9, 3, 0xb8835a);
  s.rect(21, 64, 9, 5, 0xf1e6d0); // süt
  s.rect(22, 58, 2, 2, 0xe6f6ff);
  s.rect(26, 62, 2, 2, 0xe6f6ff);
  s.p(24, 66, 0xffffff); // buz
  s.rect(20, 55, 1, 13, 0xffffff);
  s.rect(30, 55, 1, 14, 0x9bb6cc);
  s.rect(19, 51, 13, 3, 0xf4f8ff); // kapak
  s.rect(19, 53, 13, 1, 0xb5c6d6);
  s.rect(21, 69, 9, 1, 0x9bb6cc);
  // sol el bardağı sarar
  s.rect(23, 63, 8, 5, SKIN[2]);
  s.rect(23, 63, 8, 1, SKIN[3]);
  s.rect(24, 65, 7, 1, SKIN[1]);
  s.rect(24, 67, 7, 1, SKIN[1]);
  s.p(23, 64, 0xff5d8f);
  s.p(23, 66, 0xff5d8f);
  // --- boyun
  s.rect(29, 33, 6, 7, SKIN[1]);
  s.rect(29, 37, 2, 3, SKIN[2]);
  // --- yüz: geniş, yumuşak çene
  s.ell(cx, 23, 10.8, 11.6, SKIN[2]);
  s.poly(
    [
      [21.2, 23],
      [42.8, 23],
      [41.6, 29.5],
      [37, 34.7],
      [27, 34.7],
      [22.4, 29.5],
    ],
    SKIN[2],
  );
  // hacim: sağ yanak gölge, alın saç gölgesi, sol yanak ışık
  for (let y = 15; y < 34; y++) {
    s.over(42, y, SKIN[1]);
    if (y > 19) s.over(41, y + 1, SKIN[1]);
  }
  s.rect(26, 15, 13, 2, SKIN[1]);
  s.rect(23, 22, 1, 5, SKIN[3]);
  s.rect(29, 34, 6, 1, SKIN[1]);
  // kaşlar: düz, kısa, kalın; dış uç hafif aşağı
  s.rect(25, 20, 5, 1, HAIRC[1]);
  s.rect(35, 20, 5, 1, HAIRC[1]);
  s.p(24, 21, HAIRC[1]);
  s.p(40, 21, HAIRC[1]);
  // gözler: ağır üst kapak (ten gölgesi) + kirpik çizgisi, altında iri koyu iris (yarısı kapakta)
  for (const ex of [24, 35]) {
    s.rect(ex, 22, 6, 1, SKIN[1]);
    s.rect(ex, 23, 6, 1, V3_OUTLINE);
    s.rect(ex + 1, 24, 4, 2, 0xf4f1e8);
    s.rect(ex + 2, 24, 2, 2, 0x4a2816);
    s.p(ex + 2, 24, 0x1c0e08);
    s.p(ex + 3, 24, 0x1c0e08);
    s.p(ex + 1, 25, 0xd9c8b4);
    s.p(ex, 24, SKIN[1]);
    s.p(ex + 5, 24, SKIN[1]);
    s.rect(ex + 1, 26, 4, 1, SKIN[1]);
  }
  s.p(23, 23, V3_OUTLINE); // dışa uzayan kirpik
  s.p(41, 23, V3_OUTLINE);
  // burun: sağ kenar gölgesi + burun delikleri
  s.p(33, 27, SKIN[1]);
  s.p(33, 28, SKIN[1]);
  s.p(31, 29, SKIN[0]);
  s.p(32, 29, SKIN[1]);
  s.p(33, 29, SKIN[0]);
  s.p(31, 27, SKIN[3]);
  // ağız: küçük, düz; üst dudak koyu çizgi, alt dudak pembe
  s.rect(30, 31, 5, 1, 0x9a4452);
  s.rect(31, 32, 3, 1, 0xe58a96);
  s.p(31, 33, SKIN[1]);
  s.p(32, 33, SKIN[1]);
  s.p(33, 33, SKIN[1]);
  // yanak
  for (const bx of [23, 38]) {
    s.rect(bx, 27, 4, 2, 0xf2a094);
    s.p(bx + 1, 27, 0xf7b8aa);
    s.p(bx + 2, 28, 0xf7b8aa);
  }
  // --- ön saç: ortadan ayrık, iki yana perde; uzun tutamlar göğse iner
  for (const m of [-1, 1]) {
    const X = (x: number) => cx + m * (x - cx);
    s.poly(
      [
        [X(32), 10],
        [X(26), 11],
        [X(21.5), 15],
        [X(19.5), 24],
        [X(17.5), 42],
        [X(17), 58],
        [X(21.5), 61],
        [X(23.5), 46],
        [X(22.3), 28],
        [X(24.5), 19.5],
        [X(31.5), 13],
      ],
      HAIRC[1],
    );
  }
  s.ell(cx, 12.5, 12.5, 5, HAIRC[1]);
  // alın: ayrımdan şakaklara açılan ters V; saçın hemen altı gölgede
  for (let y = 13; y < 20; y++) {
    const half = Math.min(8.6, (y - 12) * 1.6 + 0.4);
    for (let x = Math.ceil(cx - half - 0.5); x <= Math.floor(cx + half - 0.5); x++)
      s.p(x, y, y === 13 || x < cx - half + 1 || x > cx + half - 2 ? SKIN[1] : SKIN[2]);
  }
  s.p(32, 11, HAIRC[0]); // ayrım çizgisi
  s.p(32, 12, HAIRC[0]);
  s.p(32, 13, HAIRC[0]);
  // saç parıltıları (mor-lacivert), sol üstten
  s.line(25, 13, 21, 21, HAIRC[3]);
  s.line(26, 13, 22, 20, HAIRC[2]);
  s.line(20, 30, 19, 46, HAIRC[2]);
  s.line(21, 32, 20, 42, HAIRC[3]);
  s.line(38, 13, 41, 19, HAIRC[2]);
  s.line(44, 32, 45, 48, HAIRC[2]);
  s.line(18, 48, 18, 57, HAIRC[0]);
  s.line(46, 48, 46, 57, HAIRC[0]);
  // saç uçları: rüzgârla sağa savrulur
  const w1 = wind > 0.35 ? 1 : 0,
    w2 = wind > 0.9 ? 2 : w1;
  s.rect(17 + w1, 59, 4, 2, HAIRC[1]);
  s.rect(18 + w2, 61, 3, 2, HAIRC[1]);
  s.p(19 + w2, 63, HAIRC[1]);
  s.rect(43 + w1, 59, 4, 2, HAIRC[1]);
  s.rect(44 + w2, 61, 3, 2, HAIRC[1]);
  s.p(46 + w2, 63, HAIRC[1]);
  if (w2 > 1) {
    s.p(48, 53, HAIRC[1]);
    s.p(49, 55, HAIRC[1]);
    s.p(49, 56, HAIRC[1]);
  }
  // --- topuz + kaçak teller
  s.ell(cx, 5.5, 6.2, 5, HAIRC[1]);
  s.line(28, 4, 31, 2, HAIRC[3]);
  s.line(27, 6, 29, 4, HAIRC[2]);
  s.line(34, 8, 37, 6, HAIRC[0]);
  s.p(25 + (wind > 0.8 ? 1 : 0), 2, HAIRC[1]);
  s.p(39 + w1, 2, HAIRC[1]);
  s.p(40 + w2, 1, HAIRC[1]);
  // --- pembe kulaklık: bant topuzun önünden, iki yastık
  const pk = s.col(PINKC[2]);
  s.fill(
    (x, y) => {
      const d = ((x - cx) / 14.6) ** 2 + ((y - 23) / 15.4) ** 2;
      return d <= 1 && d >= 0.74 && y < 21;
    },
    15,
    6,
    49,
    22,
    PINKC[2],
  );
  for (let x = 17; x < 31; x++)
    for (let y = 7; y < 16; y++) if (s.get(x, y) === pk && s.get(x, y - 1) !== pk) s.p(x, y, PINKC[3]);
  for (let x = 35; x < 48; x++)
    for (let y = 8; y < 21; y++)
      if (s.get(x, y) === pk && s.get(x + 1, y) !== pk && s.get(x + 1, y) !== s.col(PINKC[1]))
        s.p(x, y, PINKC[1]);
  for (const m of [-1, 1]) {
    const ccx = cx + m * 13;
    s.ell(ccx, 24.5, 3.6, 6.2, PINKC[2]);
    s.rect(Math.floor(ccx + (m < 0 ? 1.6 : -2.6)), 20, 1, 10, PINKC[0]); // yastığın yüze bakan kenarı
    s.rect(Math.floor(ccx + (m < 0 ? -2.6 : 0.6)), 21, 1, 5, m < 0 ? PINKC[3] : PINKC[1]);
    s.rect(Math.floor(ccx - 0.5), 17, 1, 2, 0xe8eef5); // metal sap
  }
  s.outline(V3_OUTLINE);
  return s;
}
/** bankın üstünde, Pınar'ın yanında mini çapraz çanta (kahverengi) */
function bagSprite(storm: boolean) {
  const s = new Buf(14, 13);
  s.mode = storm ? 1 : 0;
  s.rect(1, 3, 12, 9, 0x7a5636);
  s.rect(1, 3, 12, 4, 0x9a7044);
  s.rect(1, 3, 12, 1, 0xb88a58);
  s.rect(1, 7, 12, 1, 0x5a3c24);
  s.rect(10, 4, 3, 8, 0x5a3c24);
  s.rect(6, 6, 2, 3, 0xe8c45a);
  s.rect(4, 1, 6, 1, 0x7a5636);
  s.p(3, 2, 0x7a5636);
  s.p(10, 2, 0x7a5636);
  s.outline(V3_OUTLINE);
  return s;
}

// ---------------------------------------------------------------- lamba, okuyucu, kart
function lampSprite(storm: boolean) {
  const s = new Buf(15, 84);
  s.mode = storm ? 1 : 0;
  s.rect(6, 14, 3, 66, IRON[1]);
  s.rect(6, 14, 1, 66, IRON[3]);
  s.rect(5, 76, 5, 4, IRON[1]);
  s.rect(4, 80, 7, 3, IRON[1]);
  s.rect(4, 80, 7, 1, IRON[2]);
  s.rect(5, 40, 5, 1, IRON[2]);
  s.rect(5, 13, 5, 2, IRON[2]);
  // fener
  s.rect(3, 3, 9, 1, IRON[1]);
  s.rect(5, 1, 5, 2, IRON[1]);
  s.rect(7, 0, 1, 1, IRON[2]);
  s.raw = storm;
  s.rect(4, 4, 7, 8, storm ? 0xffe9a0 : 0xe9f3f8);
  s.rect(4, 4, 2, 8, storm ? 0xfffbe0 : 0xffffff);
  if (storm) s.rect(6, 6, 3, 4, 0xffffff);
  s.raw = false;
  s.rect(7, 4, 1, 8, IRON[1]);
  s.rect(3, 12, 9, 1, IRON[1]);
  s.outline(V3_OUTLINE);
  return s;
}

const LED = {
  idle: [0x2f5f8a, 0x66c8ff, 0xd6f2ff],
  scan: [0x8a5a12, 0xffb43a, 0xffe9a8],
  ok: [0x136a3a, 0x35e07c, 0xd4ffe2],
};
/**
 * Plaza turnikesi (34×76; zemin y = 74): paslanmaz gövde 3/4, üstte eğik koyu cam okuyucu (temassız işareti +
 * küçük ekran), camın altında yatay LED şerit, ön yüzde dikey durum çubuğu (6 dilim), solda üç kollu turnike.
 * Işık: şerit ve çubuk kendi rengiyle yanar, çevresindeki çeliğe 1 px renk vurur; yuvarlak hale yok.
 */
function readerSprite(storm: boolean, led: 'idle' | 'scan' | 'ok', scan: number, gate: number, t: number) {
  const s = new Buf(48, 78),
    ox = 14; // kol için solda pay
  s.mode = storm ? 1 : 0;
  const C = LED[led];
  // turnike kolları (gövdenin solunda, göbekten çıkar)
  const hubX = ox + 1,
    hubY = 44,
    drop = Math.round(gate * 9);
  if (gate < 0.95) {
    s.rect(hubX - 13, hubY - 1 + drop, 14, 3, STEEL[2]);
    s.rect(hubX - 13, hubY - 1 + drop, 14, 1, STEEL[3]);
    s.rect(hubX - 13, hubY + 1 + drop, 14, 1, STEEL[0]);
    s.rect(hubX - 14, hubY - 1 + drop, 1, 3, STEEL[1]);
  }
  for (let k = 0; k < 9; k++) {
    s.p(hubX - 2 - k * (1 - gate * 0.6), hubY + 3 + k + drop * 0.5, STEEL[1]);
    s.p(hubX - 1 - k * (1 - gate * 0.6), hubY + 3 + k + drop * 0.5, STEEL[2]);
  }
  // gövde: ön yüz + sağ yan
  s.rect(ox, 16, 20, 56, STEEL[2]);
  s.rect(ox, 16, 3, 56, STEEL[3]);
  s.rect(ox + 16, 16, 4, 56, STEEL[1]);
  s.rect(ox + 20, 18, 6, 54, STEEL[0]);
  s.rect(ox + 20, 18, 1, 54, 0x3a4256);
  for (let y = 18; y < 72; y += 2)
    if (hash(y, 5, 121) > 0.35) s.p(ox + 4 + Math.floor(hash(y, 122) * 11), y, STEEL[3]); // fırça izi
  s.rect(ox + 2, 52, 16, 1, STEEL[1]); // servis kapağı
  s.rect(ox + 2, 53, 16, 1, STEEL[3]);
  s.p(ox + 16, 60, STEEL[0]); // kilit
  s.p(ox + 16, 61, STEEL[3]);
  // taban
  s.rect(ox - 2, 72, 30, 2, STEEL[1]);
  s.rect(ox - 2, 72, 30, 1, STEEL[2]);
  // göbek
  s.rect(ox - 2, 41, 4, 7, STEEL[1]);
  s.rect(ox - 2, 41, 4, 1, STEEL[3]);
  s.p(ox - 1, 44, STEEL[0]);
  // okuyucu başı: eğik koyu cam
  s.poly(
    [
      [ox - 1, 15],
      [ox + 1, 3],
      [ox + 21, 3],
      [ox + 21, 15],
    ],
    0x141a26,
  );
  s.rect(ox + 21, 5, 5, 11, 0x0c1018);
  s.rect(ox + 1, 2, 21, 1, STEEL[3]);
  s.rect(ox + 22, 4, 4, 1, STEEL[1]);
  s.line(ox + 2, 5, ox + 1, 12, 0x2e3a52); // cam yansıması
  s.line(ox + 4, 4, ox + 3, 8, 0x2e3a52);
  s.raw = true;
  // temassız işareti (üç yay) + ekran
  const ic = led === 'ok' ? C[1] : led === 'scan' ? C[1] : 0x9fb4d8;
  s.p(ox + 4, 9, ic);
  s.p(ox + 6, 7, ic);
  s.p(ox + 6, 8, ic);
  s.p(ox + 6, 10, ic);
  s.p(ox + 6, 11, ic);
  s.p(ox + 5, 6, ic);
  s.p(ox + 5, 12, ic);
  s.p(ox + 8, 6, ic);
  s.p(ox + 8, 7, ic);
  s.p(ox + 8, 11, ic);
  s.p(ox + 8, 12, ic);
  s.p(ox + 9, 8, ic);
  s.p(ox + 9, 9, ic);
  s.p(ox + 9, 10, ic);
  s.p(ox + 7, 5, ic);
  s.p(ox + 7, 13, ic);
  s.rect(ox + 12, 5, 8, 8, led === 'ok' ? 0x0f3a24 : led === 'scan' ? 0x3a2a0c : 0x1c2a40);
  if (led === 'ok') {
    // onay işareti
    s.p(ox + 13, 9, C[2]);
    s.p(ox + 14, 10, C[2]);
    s.p(ox + 15, 11, C[2]);
    s.p(ox + 16, 10, C[2]);
    s.p(ox + 17, 9, C[2]);
    s.p(ox + 18, 8, C[2]);
    s.p(ox + 18, 7, C[1]);
    s.p(ox + 14, 11, C[1]);
    s.p(ox + 13, 10, C[1]);
  } else if (led === 'scan') {
    const k = Math.floor(scan * 6) % 3;
    for (let i = 0; i < 3; i++) s.rect(ox + 13 + i * 2, 8, 1, 2, i === k ? C[2] : C[0]);
  } else {
    // bekleme: kart simgesi
    s.rect(ox + 13, 7, 6, 4, 0x3f5f8a);
    s.rect(ox + 13, 8, 6, 1, 0x9fb4d8);
  }
  // yatay LED şerit (cam altı)
  const breath = led === 'idle' ? 0.5 + 0.5 * Math.sin(t * 0.004) : 1;
  for (let i = 0; i < 18; i++) {
    let c = C[1];
    if (led === 'idle') c = breath > 0.6 ? C[1] : mixc(C[0], C[1], 0.5);
    if (led === 'scan') {
      const head = (scan * 2.2 * 18) % 22;
      c = Math.abs(i - head) < 2.5 ? C[2] : i < head ? C[1] : C[0];
    }
    if (led === 'ok') c = i > 3 && i < 14 ? C[2] : C[1];
    s.p(ox + 1 + i, 16, c);
    s.p(ox + 1 + i, 17, led === 'ok' ? C[1] : mixc(c, C[0], 0.5));
  }
  // dikey durum çubuğu: 6 dilim
  s.raw = false;
  s.rect(ox + 7, 22, 6, 26, 0x1a2030);
  s.raw = true;
  for (let k = 0; k < 6; k++) {
    let on =
      led === 'ok'
        ? 1
        : led === 'scan'
          ? 5 - k < scan * 7
            ? 1
            : 0
          : 5 - k === Math.floor((t / 420) % 9)
            ? 0.6
            : 0;
    if (led === 'idle' && on === 0) on = 0.15;
    const c = on >= 1 ? C[1] : on > 0.5 ? mixc(C[0], C[1], 0.7) : on > 0 ? C[0] : 0x232a3c;
    s.rect(ox + 8, 23 + k * 4, 4, 3, c);
    if (on >= 1) s.rect(ox + 9, 23 + k * 4, 2, 1, C[2]);
  }
  // çeliğe vuran renk (yalnız yandığında): çubuğun ve şeridin kenarında 1 px
  if (led !== 'idle') {
    const lit = led === 'ok' ? 1 : scan;
    for (let y = 22; y < 48; y++) {
      if ((47 - y) / 26 > lit + 0.05) continue;
      s.p(ox + 6, y, mixc(STEEL[2], C[1], 0.55));
      s.p(ox + 13, y, mixc(STEEL[2], C[1], 0.55));
      if (led === 'ok' && y % 2 === 0) {
        s.p(ox + 5, y, mixc(STEEL[2], C[1], 0.3));
        s.p(ox + 14, y, mixc(STEEL[2], C[1], 0.3));
      }
    }
    for (let i = 0; i < 18; i++)
      if (led === 'ok' || i % 2 === 0) s.p(ox + 1 + i, 18, mixc(STEEL[2], C[1], 0.45));
    if (led === 'ok') for (let i = 2; i < 18; i += 2) s.p(ox + i, 19, mixc(STEEL[2], C[1], 0.25));
  }
  s.raw = false;
  s.outline(V3_OUTLINE);
  return s;
}

export const V3_CARD = { w: 24, h: 16 };
/** yaka kartı (24×16): lacivert başlık + altın çizgi, fotoğraf karesi, iki satır, kırmızı "giriş" satırı (yazı yok) */
function cardSprite(tilt: number) {
  const s = new Buf(V3_CARD.w + 2, V3_CARD.h + 4);
  s.raw = true;
  for (let x = 0; x < 24; x++) {
    const dy = 1 + Math.round((x / 23 - 0.5) * tilt * 3 + 1);
    const put = (y: number, c: number) => s.p(x + 1, y + dy, c);
    for (let y = 0; y < 16; y++) put(y, y < 4 ? 0x1f2f52 : 0xfbf7ea);
    put(4, 0xe8c45a);
    put(15, 0xd9d2bc);
    if (x >= 2 && x <= 8) for (let y = 6; y < 14; y++) put(y, 0x3a3550);
    if (x >= 4 && x <= 6) {
      put(8, 0x8f88b0);
      put(9, 0x8f88b0);
      put(11, 0x8f88b0);
      put(12, 0x8f88b0);
    }
    if (x === 3 || x === 7) put(12, 0x8f88b0);
    if (x >= 11 && x <= 21) put(7, 0x2a2d3a);
    if (x >= 11 && x <= 18) put(9, 0x8a8ea0);
    if (x >= 11 && x <= 19) put(12, 0xd8322a);
    if (x >= 10 && x <= 13) put(1, 0xe8c45a);
    if (x >= 3 && x <= 20 && x % 2) put(2, 0x5a6c9a);
  }
  s.outline(V3_OUTLINE);
  return s;
}

// ---------------------------------------------------------------- şimşek, yağmur, yaprak
function drawBolt(b: Buf, L: V3Layout, bolt: { seed: number; dx: number; age: number }) {
  if (bolt.age >= 1) return;
  b.raw = true;
  const fresh = bolt.age < 0.55,
    core = fresh ? 0xffffff : 0xb9c8ea,
    glow = fresh ? 0x9db6f0 : 0x5f76a8,
    pts: number[][] = [];
  // kırık çizgi: uzun keskin parçalar, sağa sola sert dönüşler; dallar dışa ve aşağı
  const seg = (x: number, y: number, yEnd: number, drift: number, s: number, depth: number) => {
    let px = x,
      py = y,
      i = 0,
      side = hash(s, 1, bolt.seed) > 0.5 ? 1 : -1;
    while (py < yEnd && i < 40) {
      const len = 7 + hash(i, s, bolt.seed) * (depth ? 6 : 11),
        nx = px + side * (3 + hash(i, s + 1, bolt.seed) * (depth ? 5 : 8)) + drift * len * 0.3,
        ny = Math.min(yEnd, py + len);
      pts.push([px, py, nx, ny, depth]);
      if (depth < 1 && i > 0 && hash(i, s + 2, bolt.seed) > 0.62 && fresh)
        seg(nx, ny, Math.min(yEnd, ny + 22 + hash(i, s + 4, bolt.seed) * 30), side * 1.4, s + 11 + i, 1);
      px = nx;
      py = ny;
      side = hash(i, s + 3, bolt.seed) > 0.22 ? -side : side;
      i++;
    }
  };
  seg(L.cx + bolt.dx, -2, L.gy - 60 - hash(bolt.seed, 7) * 18, (hash(bolt.seed, 9) - 0.5) * 0.3, 1, 0);
  const each = (f: (x: number, y: number, depth: number) => void) => {
    for (const [x0, y0, x1, y1, depth] of pts) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let k = 0; k <= n; k++)
        f(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), depth);
    }
  };
  each((x, y, depth) => {
    if (depth && !fresh) return;
    for (const [ox, oy] of depth
      ? [
          [-1, 0],
          [1, 0],
        ]
      : [
          [-2, 0],
          [2, 0],
          [-1, 0],
          [0, -1],
          [0, 1],
        ])
      b.p(x + ox, y + oy, glow);
  });
  each((x, y, depth) => {
    b.p(x, y, core);
    if (!depth) b.p(x + 1, y, core);
  });
  b.raw = false;
}
function drawRain(b: Buf, L: V3Layout, t: number, amt: number) {
  b.raw = true;
  const n = Math.floor(((L.W * L.H) / 150) * amt);
  for (let i = 0; i < n; i++) {
    const far = i % 3 === 0,
      sp = far ? 0.32 : 0.52,
      len = far ? 4 : 7,
      x0 = hash(i, 131) * (L.W + 60),
      y0 = hash(i, 132) * (L.H + 20),
      y = ((y0 + t * sp) % (L.H + 20)) - 10,
      x = ((((x0 - t * sp * 0.3) % (L.W + 60)) + L.W + 60) % (L.W + 60)) - 10,
      c = far ? 0x6a7c9c : 0xa9bcdc;
    for (let k = 0; k < len; k++) b.p(x - k * 0.33, y + k, k === len - 1 && !far ? 0xdfe9f8 : c);
  }
  // zeminde sıçrama
  const m = Math.floor((L.W / 9) * amt),
    ph = Math.floor(t / 90);
  for (let i = 0; i < m; i++) {
    const k = ph + i * 7,
      x = Math.floor(hash(k, 133) * L.W),
      y = L.gy + 10 + Math.floor(hash(k, 134) * (L.H - L.gy - 12)),
      f = (t / 90) % 1;
    b.p(x - 1 - (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 0xa9bcdc);
    b.p(x + 1 + (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 0xa9bcdc);
    if (f < 0.5) b.p(x, y - 1, 0xdfe9f8);
  }
  b.raw = false;
}
function drawLeaves(b: Buf, L: V3Layout, t: number, gust: number) {
  const n = 5 + Math.round(gust * 12),
    sp = 0.022 + gust * 0.06;
  for (let i = 0; i < n; i++) {
    const per = L.W + 60,
      x = ((hash(i, 141) * per + t * sp * (0.7 + hash(i, 142) * 0.7)) % per) - 30,
      yb = L.gy - 40 + hash(i, 143) * (L.H - L.gy + 10),
      y = yb + Math.sin(t * 0.003 + i * 1.7) * 7 + Math.sin(t * 0.0011 + i) * 10,
      f = Math.floor(t / 130 + i) % 4,
      c = [LEAF[4], 0xe8c45a, LEAF[3], 0xd98a2e][i % 4],
      d = [LEAF[2], 0xb8862a, LEAF[1], 0x9a5a1c][i % 4];
    if (f === 0) {
      b.p(x, y, c);
      b.p(x + 1, y, c);
      b.p(x + 2, y + 1, d);
    } else if (f === 1) {
      b.p(x + 1, y - 1, c);
      b.p(x + 1, y, c);
      b.p(x, y + 1, d);
    } else if (f === 2) {
      b.p(x, y + 1, d);
      b.p(x + 1, y, c);
      b.p(x + 2, y, c);
    } else {
      b.p(x, y, c);
      b.p(x + 1, y + 1, d);
    }
  }
  if (gust > 0.3) {
    // uçuşan kâğıt (çıktı kâğıdı): fırtınada sürüklenir
    const per = L.W + 80,
      x = ((t * 0.075) % per) - 40,
      y = L.feetY - 30 + Math.sin(t * 0.004) * 16 + Math.sin(t * 0.0017) * 12,
      f = Math.floor(t / 110) % 3;
    b.raw = true;
    if (f === 0) {
      b.rect(x, y, 5, 4, 0xe9edf2);
      b.rect(x, y + 3, 5, 1, 0xaab4c6);
      b.p(x + 1, y + 1, 0x8a94aa);
      b.p(x + 2, y + 1, 0x8a94aa);
    } else if (f === 1) {
      b.rect(x, y + 1, 6, 2, 0xe9edf2);
      b.rect(x + 1, y + 3, 5, 1, 0xaab4c6);
    } else {
      b.rect(x + 1, y, 3, 5, 0xe9edf2);
      b.rect(x + 3, y, 1, 5, 0xaab4c6);
    }
    b.raw = false;
  }
}

// ---------------------------------------------------------------- sahne
export class OpeningV3 {
  L: V3Layout;
  private st: {
    sky: Buf;
    city: Buf;
    ground: Buf;
    clouds: Cloud[];
    bench: Buf;
    bag: Buf;
    lamp: Buf;
    trees: Tree[];
    clumps: Clump[][];
  }[] = [];
  private a: Buf;
  private figs = new Map<string, Buf>();
  private b2: Buf;
  private out: Uint8ClampedArray;
  constructor(W: number, H: number) {
    const L = (this.L = v3Layout(W, H));
    this.a = new Buf(L.W, L.H);
    this.b2 = new Buf(L.W, L.H);
    this.out = new Uint8ClampedArray(L.W * L.H * 4);
    const trees: Tree[] = [
      { x: L.cx - 76, base: L.gy + 34, h: 46, r: 34, seed: 1 },
      { x: L.cx + 84, base: L.gy + 28, h: 40, r: 30, seed: 2 },
    ];
    for (let k = 1; L.cx - 76 - k * 78 > -30; k++) {
      trees.unshift({
        x: L.cx - 76 - k * 78 + (k % 2) * 9,
        base: L.gy + 26 + (k % 2) * 8,
        h: 38,
        r: 27 + (k % 2) * 4,
        seed: 2 + k * 2,
      });
      trees.unshift({
        x: L.cx + 84 + k * 74 - (k % 2) * 7,
        base: L.gy + 30 - (k % 2) * 6,
        h: 40,
        r: 28 + ((k + 1) % 2) * 5,
        seed: 3 + k * 2,
      });
    }
    for (const storm of [false, true]) {
      const sky = new Buf(L.W, L.H),
        city = new Buf(L.W, L.H),
        ground = new Buf(L.W, L.H);
      city.mode = ground.mode = storm ? 1 : 0;
      drawSky(sky, L, storm);
      drawCity(city, L, storm);
      drawGround(ground, L, storm);
      const clouds: Cloud[] = [];
      if (!storm) {
        const pal = [0xffffff, 0xeaf4fc, 0xc3dcf0];
        const defs = [
          [46, 15, 0.1, 0.34, 2.2],
          [30, 10, 0.55, 0.16, 3.4],
          [58, 18, 0.8, 0.52, 1.6],
          [24, 8, 0.3, 0.66, 2.8],
          [38, 12, 1.1, 0.08, 2.5],
        ];
        defs.forEach(([w, h, x, y, v], i) =>
          clouds.push({
            s: cloudSprite(w, h, i + 1, pal),
            x: x * (L.W + 80),
            y: Math.round(y * L.gy * 0.7) + 6,
            v,
          }),
        );
      } else {
        const pals = [
          [0x56627a, 0x3d485e, 0x2a3346],
          [0x465168, 0x323c50, 0x222a3a],
          [0x39435a, 0x283042, 0x1a202e],
        ];
        const n = Math.ceil(L.W / 26) + 4;
        for (let i = 0; i < n; i++) {
          const w = 60 + Math.floor(hash(i, 151) * 50),
            h = 18 + Math.floor(hash(i, 152) * 14),
            row = i % 3;
          clouds.push({
            s: cloudSprite(w, h, i + 20, pals[row]),
            x: (i / n) * (L.W + 120),
            y: Math.round(row * L.gy * 0.11 + hash(i, 153) * 10) - 4,
            v: 9 + row * 4,
          });
        }
      }
      this.st.push({
        sky,
        city,
        ground,
        clouds,
        bench: benchSprite(storm),
        bag: bagSprite(storm),
        lamp: lampSprite(storm),
        trees,
        clumps: trees.map((T) => treeClumps(T, storm)),
      });
    }
  }

  private frame(b: Buf, mode: 0 | 1, s: V3State) {
    const L = this.L,
      S = this.st[mode],
      t = s.t,
      gust = mode ? 1 : 0;
    b.mode = mode;
    b.raw = false;
    b.d.set(S.sky.d);
    for (const c of S.clouds) {
      const per = L.W + c.s.w + 40,
        x = ((c.x + (t / 1000) * c.v) % per) - c.s.w - 10;
      b.blit(c.s, x, c.y);
    }
    if (mode && s.bolt && (s.flash ?? 0) > 0) {
      // şimşeğin çevresinde gök aydınlanır (titrek doku, yuvarlak hale değil: yukarıdan aşağı sütun)
      b.raw = true;
      const bx0 = L.cx + s.bolt.dx,
        fl = s.flash ?? 0;
      for (let y = 0; y < L.gy; y++)
        for (let x = Math.max(0, bx0 - 70); x < Math.min(L.W, bx0 + 70); x++) {
          const k = fl * (1 - Math.abs(x - bx0) / 70) * (1 - (y / L.gy) * 0.5);
          if (k > bayer(x, y) * 1.1 + 0.08) b.p(x, y, k > 0.75 ? 0x8ea2e0 : 0x5b6fb0);
        }
      b.raw = false;
    }
    if (mode && s.bolt) drawBolt(b, L, s.bolt);
    b.blit(S.city, 0, 0);
    awning(b, L.cx - 43, L.gy, 0, t, gust);
    awning(b, L.cx + 3, L.gy, 1, t, gust);
    b.blit(S.ground, 0, 0);
    // arka sıra ağaçlar (kaldırımın önünde, çimde)
    for (const T of S.trees) treeTrunk(b, T);
    S.trees.forEach((T, i) => treeCanopy(b, T, S.clumps[i], t, gust));
    tufts(b, L, t, gust);
    // lamba (bankın solunda)
    const lx = L.cx - 68,
      ly = L.feetY - 4;
    if (mode) {
      // lamba ışığı: yalnız zeminde sıcak, basık ışık havuzu
      b.raw = true;
      for (let x = -20; x <= 20; x++)
        for (let y = -3; y <= 3; y++)
          if ((x / 20) ** 2 + (y / 3) ** 2 < 1 && bayer(lx + x, ly + y) < 0.45)
            b.p(lx + x, ly + 2 + y, 0x8f8a5c);
      b.raw = false;
    }
    b.blit(S.lamp, lx - 7, ly - 82);
    // bank gölgesi + bank + çanta + Pınar
    const bx = L.cx - (V3_BENCH.w >> 1),
      by = L.feetY - 76;
    for (let x = 2; x < V3_BENCH.w + 8; x++)
      for (let y = 0; y < 5; y++)
        if ((x + y) % 2 === 0 || y < 2) b.p(bx + x, L.feetY - 3 + y, mode ? 0x2a4a3a : 0x2f7a35);
    b.blit(S.bench, bx, by);
    b.blit(S.bag, L.cx - 36, by + 23);
    b.rect(L.cx + 36, by + 33, 8, 1, V3_OUTLINE); // bankta pembe telefon
    b.rect(L.cx + 36, by + 34, 8, 2, PINKC[2]);
    b.rect(L.cx + 36, by + 34, 8, 1, PINKC[3]);
    b.p(L.cx + 35, by + 34, V3_OUTLINE);
    b.p(L.cx + 35, by + 35, V3_OUTLINE);
    b.p(L.cx + 44, by + 34, V3_OUTLINE);
    b.p(L.cx + 44, by + 35, V3_OUTLINE);
    const wind = mode
      ? 0.9 + Math.sin(t * 0.006) * 0.6
      : Math.sin(t * 0.0025) * 0.5 + Math.sin(t * 0.0071) * 0.35 + 0.2;
    // figür üç rüzgâr durumundan biri (önbellekli)
    const wk = wind > 0.9 ? 1 : wind > 0.6 ? 0.7 : wind > 0.35 ? 0.4 : 0,
      fk = `${mode}:${wk}`;
    let fig = this.figs.get(fk);
    if (!fig) this.figs.set(fk, (fig = pinarSprite(!!mode, wk + 0.01)));
    b.blit(fig, L.cx - V3_FIG.ox, L.feetY - V3_FIG.feet);
    // okuyucu + zemine vuran LED yansıması (yatay çizgiler, hale yok)
    const R = L.reader,
      led = s.led ?? 'idle';
    for (let x = -4; x < 30; x++)
      for (let y = 0; y < 4; y++)
        if ((x + y) % 2 === 0 || y < 1) b.p(R.x + x + 2, R.y + 74 + y, mode ? 0x2a4a3a : 0x2f7a35);
    if (led !== 'idle') {
      b.raw = true;
      const C = LED[led],
        k = led === 'ok' ? 1 : (s.scan ?? 0) * 0.6;
      for (let y = 0; y < 5; y++)
        for (let x = -6 - y; x < 22 + y; x++)
          if (bayer(R.x + x, R.y + 76 + y) < k * (0.55 - y * 0.09))
            b.p(R.x + x, R.y + 76 + y, mixc(mode ? 0x2a4a3a : GRASS[2], C[1], 0.6));
      b.raw = false;
    }
    b.blit(readerSprite(!!mode, led, s.scan ?? 0, s.gate ?? 0, t), R.x - 14, R.y);
    if (s.card !== undefined) {
      const e = ease(s.card),
        x = L.cardFrom.x + (L.tap.x - L.cardFrom.x) * e,
        y = L.cardFrom.y + (L.tap.y - L.cardFrom.y) * e - Math.sin(e * Math.PI) * 14;
      b.blit(cardSprite(0), x - 13, y - 8);
    }
    drawLeaves(b, L, t, gust);
    if (mode && (s.rain ?? 0) > 0) drawRain(b, L, t, s.rain ?? 0);
  }

  /** bir kare çiz: RGBA (W×H×4). Dönen dizi sonraki çağrıda yeniden kullanılır. */
  render(s: V3State): Uint8ClampedArray {
    const L = this.L,
      n = L.W * L.H,
      storm = Math.round(clamp(s.storm ?? 0) * 8) / 8; // palet adımı: 8 kademe
    const o = new Uint32Array(this.out.buffer);
    if (storm <= 0) {
      this.frame(this.a, 0, s);
      o.set(this.a.d);
    } else if (storm >= 1) {
      this.frame(this.a, 1, s);
      o.set(this.a.d);
    } else {
      this.frame(this.a, 0, s);
      this.frame(this.b2, 1, s);
      const A = this.a.d,
        B = this.b2.d,
        k = Math.round(storm * 256);
      for (let i = 0; i < n; i++) {
        const p = A[i],
          q = B[i];
        const r = ((p & 255) * (256 - k) + (q & 255) * k) >> 8,
          g = (((p >> 8) & 255) * (256 - k) + ((q >> 8) & 255) * k) >> 8,
          bl = (((p >> 16) & 255) * (256 - k) + ((q >> 16) & 255) * k) >> 8;
        o[i] = (0xff000000 | (bl << 16) | (g << 8) | r) >>> 0;
      }
    }
    const fl = clamp(s.flash ?? 0);
    if (fl > 0) {
      // şimşek parlaması: soğuk beyaz, gökte güçlü, zeminde kenar ışığı gibi
      const d = this.out;
      for (let y = 0; y < L.H; y++) {
        const k = fl * (y < L.gy ? 1 : 0.85);
        for (let x = 0; x < L.W; x++) {
          const i = (y * L.W + x) * 4;
          // sert ışık: koyular koyu kalır (dış çizgi, gölge), açıklar soğuk beyaza patlar; yarı soluk
          const g = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
          d[i] = d[i] + (clamp(((d[i] + g) * 0.5 - 34) * 2.5, 0, 255) - d[i]) * k;
          d[i + 1] = d[i + 1] + (clamp(((d[i + 1] + g) * 0.5 - 34) * 2.6, 0, 255) - d[i + 1]) * k;
          d[i + 2] = d[i + 2] + (clamp(((d[i + 2] + g) * 0.5 - 30) * 2.8, 0, 255) - d[i + 2]) * k;
        }
      }
    }
    return this.out;
  }
}

/**
 * Siluet testi (yalnız önizleme): bank gri, Pınar tek renk koyu; "oturuyor" okunuyor mu diye bakılır.
 * Dönen: RGBA, V3_BENCH.w × (V3_FIG.feet + 4).
 */
export function v3Silhouette(): { w: number; h: number; data: Uint8ClampedArray } {
  const w = V3_BENCH.w,
    h = V3_FIG.feet + 4,
    data = new Uint8ClampedArray(w * h * 4).fill(255);
  const put = (s: Buf, ox: number, oy: number, r: number, g: number, bl: number) => {
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const X = x + ox,
          Y = y + oy;
        if (!(s.d[y * s.w + x] >>> 24) || X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const o = (Y * w + X) * 4;
        data[o] = r;
        data[o + 1] = g;
        data[o + 2] = bl;
      }
  };
  for (let i = 0; i < w * h; i++) data.set([0xe9, 0xe4, 0xd6, 255], i * 4);
  put(benchSprite(false), 0, V3_FIG.feet - 76, 0xb9, 0xb2, 0xa2);
  put(pinarSprite(false, 0), (w >> 1) - V3_FIG.ox, 0, 0x15, 0x17, 0x1c);
  return { w, h, data };
}

/** Zaman çizelgesi (ms). Kart okutma: 0–1500; karanlık: `V3_T.dark`'tan itibaren; `V3_T.end`'de sahne durulur. */
export const V3_T = { reach: 520, ok: 980, dark: 1300, bolt1: 2500, bolt2: 3500, end: 4600 } as const;
/**
 * Dokunuştan `ms` sonra sahne durumu (`t` hariç: sahne saatini çağıran verir). Sıra: kart okuyucuya uçar (0–520),
 * LED tarar (520–980), yeşil onay + kol açılır (980), gök kararır (1300–2500), ilk şimşek 2500, ikincisi 3500.
 */
export function openingTimeline(ms: number): Omit<V3State, 't'> {
  const T = V3_T,
    s: Omit<V3State, 't'> = {};
  if (ms < 0) return { led: 'idle' };
  // kart: okuyucuya uçar, onaydan sonra geri çekilir ve kaybolur
  if (ms < T.ok + 380) s.card = ms < T.reach ? ms / T.reach : 1 - 0.45 * ease((ms - T.ok - 120) / 260);
  s.led = ms < T.reach - 60 ? 'idle' : ms < T.ok ? 'scan' : 'ok';
  s.scan = clamp((ms - T.reach + 60) / (T.ok - T.reach + 60));
  s.gate = ease((ms - T.ok) / 260);
  s.storm = ease((ms - T.dark) / (T.bolt1 - T.dark));
  s.rain = clamp((ms - T.bolt1 + 300) / 900);
  for (const [at, seed, dx] of [
    [T.bolt1, 5, -34],
    [T.bolt2, 12, 30],
  ] as const) {
    const d = ms - at;
    if (d >= 0 && d < 420) {
      s.bolt = { seed, dx, age: d / 420 };
      // çift çakım: parla, kıs, yeniden parla, sön
      s.flash = d < 70 ? 1 : d < 130 ? 0.25 : d < 200 ? 0.8 : Math.max(0, 0.5 * (1 - (d - 200) / 220));
    }
  }
  return s;
}
