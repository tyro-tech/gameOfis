/**
 * Açılış v3 (kart FO1, Cenk 2026-12-03): güneşli plaza parkı, daha ayrıntılı pixel art. Arkada iki gökdelen,
 * aralarında kahveci + hamburgerci, önde park; Pınar bankta tek başına oturur; sağ önde plaza turnikesi (kart
 * okuyucu). Kart FO5 + FO6: sahne güneşli broşür parkıyla açılır (`storm` 0), bulutlar gelir, yağmur başlar
 * (`storm` → 1); yıldırım turnikeye düşer, makine çalışır (LED şerit + ekran yeşil, kıvılcım), gökte "09:00"
 * elektrikle belirir, Pınar kalkıp kameraya koşar.
 *
 * Saf veri (DOM yok, Node'da da çalışır): `new OpeningV3(W, H).render(state)` → RGBA (W×H×4). Koordinatlar 1× sanat
 * pikseli; ölçek çağıranın işi (tam sayı, yumuşatma kapalı). Kompozisyon ortadan kurulur: genişlik/yükseklik değişir
 * (telefon dikey ≈ 201×437, PC yatay ≈ 427×267), Pınar + bank + okuyucu ortadaki güvenli sütunda kalır.
 * Işık sol üstten; ön plan (figür, bank, okuyucu, lamba) 1 px #15171c dış çizgi; arka plan koyu kendi tonuyla çizilir
 * (atmosfer). Zaman çizelgesi: `openingTimeline(ms)` (sahne başından). Önizleme: game/tools/opening-v3-storm-react.mjs.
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
  bolt?: { seed: number; dx: number; age: number; hit?: boolean } | null;
  /** yağmur yoğunluğu 0..1 */
  rain?: number;
  /** makine (turnike) çalışıyor mu: yıldırım düşene kadar ölü (kart FO5) */
  on?: boolean;
  /** turnike kolu 0 kapalı → 1 açık */
  gate?: number;
  /** yıldırım makineye düştü: kıvılcım yaşı 0..1 (tanımsız = yok) */
  spark?: number;
  /** gökte mesai saati: belirdiğinden beri ms (tanımsız = yok) */
  clock?: number;
  /** sahne başından ms (Pınar'ın oyunculuğu, `pinarAct`); tanımsız = önizlemede dinlenme pozu (göz kırpma + nefes) */
  act?: number;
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
  /** çizim kayması (tam sayı): parça çizimlerini (baş, kol) yerinden oynatmak için; outline/blit etkilenmez */
  ox = 0;
  oy = 0;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint32Array(w * h);
  }
  col(c: number) {
    return pack(this.mode && !this.raw ? grade(c) : c);
  }
  p(x: number, y: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = this.col(c);
  }
  get(x: number, y: number) {
    x += this.ox;
    y += this.oy;
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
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
    const k = this.col(c),
      { ox, oy } = this;
    x0 = Math.max(0, Math.floor(x0) + ox);
    y0 = Math.max(0, Math.floor(y0) + oy);
    x1 = Math.min(this.w, Math.ceil(x1) + ox);
    y1 = Math.min(this.h, Math.ceil(y1) + oy);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (f(x - ox + 0.5, y - oy + 0.5)) this.d[y * this.w + x] = k;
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
  /** çokgen (çift-tek kuralı, piksel merkezi): satır başına kesişimler bir kez hesaplanır (aynı sonuç, hızlı) */
  poly(pts: Pt[], c: number) {
    const n = pts.length,
      k = this.col(c),
      { ox, oy, w } = this;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const q = pts[i];
      if (q[0] < minX) minX = q[0];
      if (q[0] > maxX) maxX = q[0];
      if (q[1] < minY) minY = q[1];
      if (q[1] > maxY) maxY = q[1];
    }
    const x0 = Math.max(0, Math.floor(minX) + ox),
      y0 = Math.max(0, Math.floor(minY) + oy),
      x1 = Math.min(w, Math.ceil(maxX + 1) + ox),
      y1 = Math.min(this.h, Math.ceil(maxY + 1) + oy),
      xs: number[] = [];
    for (let Y = y0; Y < y1; Y++) {
      const y = Y - oy + 0.5;
      xs.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = pts[i][0],
          yi = pts[i][1],
          xj = pts[j][0],
          yj = pts[j][1];
        if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
      }
      if (!xs.length) continue;
      for (let X = x0; X < x1; X++) {
        const x = X - ox + 0.5;
        let inside = false;
        for (let m = 0; m < xs.length; m++) if (x < xs[m]) inside = !inside;
        if (inside) this.d[Y * w + X] = k;
      }
    }
  }
  /** yalnız dolu piksellerin üstüne (gölge, doku) */
  over(x: number, y: number, c: number) {
    x = Math.floor(x) + this.ox;
    y = Math.floor(y) + this.oy;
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
  /** tam sayı ölçekle (en yakın komşu) kopya */
  blitScaled(s: Buf, dx: number, dy: number, k: number) {
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const v = s.d[y * s.w + x];
        if (!v) continue;
        const X0 = Math.max(0, dx + x * k),
          X1 = Math.min(this.w, dx + x * k + k),
          Y0 = Math.max(0, dy + y * k),
          Y1 = Math.min(this.h, dy + y * k + k);
        for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) this.d[Y * this.w + X] = v;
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
/** önbellekteki en çok Pınar karesi (≈ 37–45 KB/kare) */
const FIG_CAP = 48;
/** Ayakta / koşan Pınar (kart FO3): aynı baş ve gövde, uzun bacak; başın üstünde el için 12 px pay. */
export const V3_STAND = { w: 72, h: 158, ox: 32, feet: 154, top: 12 };

/**
 * Pınar'ın oyunculuğu (kart FO3, Cenk 2026-12-03: "yağmur ve şimşek çaktığında ona göre tepki versin yüz, el ve
 * vücut hareketleri ile cansız manken gibi durmasın"). Poz ayrık kare: yüz (göz, bakış, kaş, ağız), latte eli, serbest
 * el, baş kayması (nefes / büzülme), şimşek kenar ışığı. Yumuşatma yok; her değişiklik tam piksel.
 */
export interface PinarPose {
  /** bacak: bacak bacak üstüne | iki ayak yerde (kalkarken) */
  legs: 'cross' | 'open';
  eyes: 'open' | 'up' | 'wide' | 'half' | 'squint' | 'closed';
  /** iris yatay kayması (-1 sol, 1 sağ: okuyucuya bakar) */
  look: -1 | 0 | 1;
  /** kaş: -1 çatık, 0 düz, 1 kalkık, 2 çok kalkık (irkilme), 3 tek kaş (sağ) kalkık: "ciddi misin?" */
  brows: -1 | 0 | 1 | 2 | 3;
  mouth: 'flat' | 'o' | 'tight' | 'sigh';
  /** latte: dizde | yarı yolda | ağızda (pipet) | göğse çekili */
  latte: 'rest' | 'mid' | 'sip' | 'chest';
  /** serbest el: dizde | alında siper | başın üstünde (irkilme, koşu) */
  hand: 'knee' | 'visor' | 'head';
  /** baş aşağı kayma (px): nefes verme 1, büzülme 1–2 */
  head: number;
  /** şimşek kenar ışığı: -1 soldan, 1 sağdan, 0 yok */
  rim: -1 | 0 | 1;
}
export const PINAR_REST: PinarPose = {
  legs: 'cross',
  eyes: 'open',
  look: 0,
  brows: 0,
  mouth: 'flat',
  latte: 'rest',
  hand: 'knee',
  head: 0,
  rim: 0,
};
const poseKey = (p: PinarPose) =>
  `${p.legs[0]}${p.eyes}${p.look}${p.brows}${p.mouth}${p.latte}${p.hand}${p.head}${p.rim}`;

const FUR = 0xf2e6cc,
  FUR_D = 0xcdbb98,
  SOLE = 0x2a1c14;
function fur(s: Buf, x0: number, x1: number, y0: number, y1: number, seed: number) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) s.p(x, y, x >= x1 - 2 ? FUR_D : FUR);
  for (let x = x0; x <= x1; x++) {
    if (hash(x, 1, seed) > 0.45) s.p(x, y1 + 1, x >= x1 - 2 ? FUR_D : FUR); // yakanın püskül alt kenarı
    if (hash(x, 2, seed) > 0.6) s.p(x, y0, 0xffffff);
    if (hash(x, 3, seed) > 0.6) s.p(x, y1, FUR_D);
  }
  s.p(x0, y0, FUR_D);
}

/** arka saç (omuzların arkasına dökülür) */
function pinarBackHair(s: Buf) {
  s.ell(32, 23, 14.5, 15, HAIRC[1]);
  s.rect(18, 24, 28, 22, HAIRC[1]);
}

/** yerdeki bot (3/4 sağa); `x` kaydırma: kalkarken üstteki bacağın botu da yere iner */
function pinarGroundBoot(s: Buf, x: number) {
  s.rect(44 + x, 105, 9, 13, BOOT[2]); // konç
  s.poly(
    [
      [44 + x, 116],
      [52 + x, 116],
      [55 + x, 117],
      [57 + x, 119],
      [58 + x, 121],
      [58 + x, 123],
      [44 + x, 123],
    ],
    BOOT[2],
  ); // ayak + yuvarlak burun
  s.rect(44 + x, 105, 3, 18, BOOT[3]);
  s.rect(51 + x, 105, 2, 11, BOOT[1]);
  s.line(53 + x, 117, 57 + x, 120, BOOT[3]); // burnun üstü ışıkta
  s.line(52 + x, 117, 55 + x, 118, BOOT[3]);
  s.line(47 + x, 110, 50 + x, 110, BOOT[1]); // konçta kırışık
  s.line(48 + x, 114, 51 + x, 114, BOOT[1]);
  s.rect(44 + x, 122, 15, 1, BOOT[1]);
  s.rect(43 + x, 124, 16, 2, SOLE); // taban
  s.rect(44 + x, 123, 15, 1, 0x6e4a2c); // taban dikişi
}

/**
 * Oturan bacaklar (Cenk 2026-12-03: "bacak bacak üstüne ve hafif yana"): gövde bize dönük, bacaklar 3/4 sağa.
 * Uyluklar oturak hizasında yatay ve ince; alttaki bacağın dizi 90° kırık, baldırı dik, botu yerde; üstteki bacak
 * dizden öne sarkar, botu havada (rev 4: üst uyluk alttaki dizin üstünden geçer). `open`: kalkmadan önce bacak
 * çözülür, üstteki baldır dik iner, ikinci bot da yere basar.
 */
function pinarSeatLegs(s: Buf, open: boolean) {
  if (open) {
    // öndeki bacak: dizden dik iner, bot yerde (alttaki botun sağında, yarı önünde)
    pinarGroundBoot(s, 0);
    s.poly(
      [
        [55, 82],
        [62, 81],
        [62, 104],
        [55, 104],
      ],
      JEAN[2],
    );
    s.line(56, 83, 56, 104, JEAN[3]);
    s.line(61, 83, 61, 104, JEAN[1]);
    s.p(58, 92, JEAN[1]);
    s.line(54, 84, 54, 104, V3_OUTLINE);
    pinarGroundBoot(s, 9);
    s.line(52, 105, 52, 123, V3_OUTLINE); // iki botun arası
    fur(s, 52, 63, 101, 104, 112);
  } else pinarGroundBoot(s, 0);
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
  fur(s, 43, 53, 101, 104, 111); // kürk yaka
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
  if (!open) {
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
    fur(s, 53, 63, 95, 99, 112); // kürk yaka
  }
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
}

/** gövde: önü açık oversize çizgili gömlek + beyaz tişört + çapraz çanta kayışı. `long`: ayakta etek kalçaya iner. */
function pinarTorso(s: Buf, wind: number, long: boolean) {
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
  if (long) {
    s.poly(
      [
        [14, 74],
        [26, 74],
        [25, 82],
        [14, 81],
      ],
      SHIRT[2],
    );
    s.poly(
      [
        [38, 74],
        [50, 74],
        [50, 81],
        [39, 82],
      ],
      SHIRT[2],
    );
  }
  const base = s.col(SHIRT[2]),
    yEnd = long ? 83 : 75;
  for (let y = 40; y < yEnd; y++)
    for (let x = 13; x < 52; x++) {
      if (s.get(x, y) !== base) continue;
      const stripe = (x + 1) % 3 === 0;
      let c = stripe ? SHIRT[1] : SHIRT[2];
      if (x < 19 && y > 43) c = stripe ? SHIRT[1] : SHIRT[3];
      if (x > 44) c = stripe ? SHIRT[0] : SHIRT[1];
      if (y > (long ? 79 : 71)) c = stripe ? SHIRT[0] : SHIRT[1];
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
  if (long) {
    s.rect(26, 73, 13, 2, JEAN[1]); // bel: kot, kemer gölgesi
    s.rect(26, 73, 13, 1, JEAN[0]);
    s.line(24, 73, 25, 81, SHIRT[0]);
    s.line(40, 73, 39, 81, SHIRT[0]);
  }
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
    s.rect(50, long ? 77 : 70, 2, 4, SHIRT[1]);
    s.p(52, long ? 79 : 72, SHIRT[0]);
  }
  // çapraz çanta kayışı: sağ omuzdan sol kalçaya
  s.line(43, 41, 19, 70, 0x7a5636);
  s.line(44, 42, 20, 71, 0x5a3c24);
}

/** latte duruşu → elin ve bardağın kayması (px) */
const LATTE_AT = { rest: [0, 0], mid: [1, -5], sip: [3, -10], chest: [3, -4] } as const;
/** sol kol (ekranda sol): üst kol yanda, ön kol bardağa uzanır; bardak + el `latte` duruşuna göre kayar */
function pinarLatteArm(s: Buf, latte: PinarPose['latte'], drawCup = true) {
  const [dx, dy] = LATTE_AT[latte];
  s.rect(12, 45, 7, 16, SHIRT[2]);
  s.rect(12, 45, 2, 16, SHIRT[3]);
  for (let y = 46; y < 61; y++) s.p(16, y, SHIRT[1]);
  s.poly(
    [
      [12, 59],
      [19, 57],
      [26 + dx, 63 + dy],
      [24 + dx, 69 + dy],
      [13, 66],
    ],
    SHIRT[2],
  );
  s.line(14, 63, 23 + dx, 66 + dy, SHIRT[1]);
  s.line(13, 66, 24 + dx, 69 + dy, SHIRT[0]);
  s.line(12, 60, 12, 65, SHIRT[3]);
  if (drawCup) pinarCup(s, latte);
}
/** ice latte: şeffaf bardak, kapak, yeşil pipet; sol el bardağı sarar */
function pinarCup(s: Buf, latte: PinarPose['latte']) {
  const [dx, dy] = LATTE_AT[latte];
  const r = (x: number, y: number, w: number, h: number, c: number) => s.rect(x + dx, y + dy, w, h, c);
  s.line(26 + dx, 50 + dy, 28 + dx, 42 + dy, 0x3fbf74);
  s.line(27 + dx, 50 + dy, 29 + dx, 42 + dy, 0x2e8a55);
  r(29, 41, 3, 1, 0x3fbf74);
  r(20, 54, 11, 16, 0xd7ebf9);
  r(21, 56, 9, 5, 0x7e4a2a); // espresso
  r(21, 61, 9, 3, 0xb8835a);
  r(21, 64, 9, 5, 0xf1e6d0); // süt
  r(22, 58, 2, 2, 0xe6f6ff);
  r(26, 62, 2, 2, 0xe6f6ff);
  s.p(24 + dx, 66 + dy, 0xffffff); // buz
  r(20, 55, 1, 13, 0xffffff);
  r(30, 55, 1, 14, 0x9bb6cc);
  r(19, 51, 13, 3, 0xf4f8ff); // kapak
  r(19, 53, 13, 1, 0xb5c6d6);
  r(21, 69, 9, 1, 0x9bb6cc);
  r(23, 63, 8, 5, SKIN[2]);
  r(23, 63, 8, 1, SKIN[3]);
  r(24, 65, 7, 1, SKIN[1]);
  r(24, 67, 7, 1, SKIN[1]);
  s.p(23 + dx, 64 + dy, 0xff5d8f);
  s.p(23 + dx, 66 + dy, 0xff5d8f);
}

/** sağ kol (serbest el): dizde | alında siper | başın üstünde */
function pinarFreeArm(s: Buf, hand: PinarPose['hand']) {
  if (hand === 'knee') {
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
    return;
  }
  // üst kol omuzdan dışa-yukarı kalkar, dirsek dışarıda; ön kol yüze/başa döner (kol gölgede: ışık sol üstte)
  const up = hand === 'head' ? 1 : 0;
  s.poly(
    [
      [45, 46],
      [52, 45],
      [57, 38 - up * 3],
      [57, 32 - up * 5],
      [51, 32 - up * 5],
      [46, 40],
    ],
    SHIRT[1],
  );
  s.line(46, 45, 50, 34 - up * 5, SHIRT[2]);
  s.line(52, 45, 57, 36 - up * 4, SHIRT[0]);
  if (hand === 'visor') {
    // ön kol dirsekten alna; el yatay, kaşın hemen üstünde siper (parmaklar sola)
    s.poly(
      [
        [51, 33],
        [57, 32],
        [47, 18],
        [43, 18],
      ],
      SHIRT[1],
    );
    s.line(52, 33, 44, 19, SHIRT[2]);
    s.line(57, 32, 48, 19, SHIRT[0]);
    s.rect(33, 16, 12, 3, SKIN[2]);
    s.rect(33, 16, 12, 1, SKIN[3]);
    s.rect(34, 18, 11, 1, SKIN[1]);
    s.p(33, 18, SKIN[1]);
    s.p(32, 17, SKIN[2]); // parmak ucu
    s.p(32, 16, 0xff5d8f); // oje
    s.rect(44, 15, 2, 4, SKIN[1]); // bilek
  } else {
    // ön kol başın üstüne; el topuzun önünde, parmaklar açık (yağmurdan / gökten korunur)
    s.poly(
      [
        [51, 27],
        [57, 27],
        [44, 5],
        [40, 6],
      ],
      SHIRT[1],
    );
    s.line(52, 27, 41, 7, SHIRT[2]);
    s.line(57, 27, 45, 6, SHIRT[0]);
    s.rect(28, 3, 13, 4, SKIN[2]);
    s.rect(28, 3, 13, 1, SKIN[3]);
    s.rect(29, 6, 12, 1, SKIN[1]);
    for (const [fx, fy] of [
      [27, 4],
      [29, 2],
      [32, 1],
      [35, 2],
    ]) {
      s.p(fx, fy, SKIN[3]);
      s.p(fx, fy + 1, SKIN[2]);
    }
    s.p(27, 4, 0xff5d8f);
    s.p(32, 1, 0xff5d8f);
  }
}

/** yüz, ön saç, topuz, kulaklık (boyalı kapak görseline göre); poz yüz ifadesini seçer */
function pinarHead(s: Buf, p: PinarPose, wind: number) {
  const cx = 32;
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
  // kaşlar: düz, kısa, kalın; dış uç hafif aşağı. İfade: kalkık / çok kalkık / çatık / tek kaş
  const by = (side: number) =>
    p.brows === 2 ? 18 : p.brows === 1 ? 19 : p.brows === 3 && side > 0 ? 18 : 20;
  for (const side of [-1, 1]) {
    const y = by(side),
      x0 = side < 0 ? 25 : 35;
    if (p.brows === -1) {
      // çatık: iç uçlar 1 px iner, dış uçlar düz
      s.rect(x0, 20, 5, 1, HAIRC[1]);
      s.p(side < 0 ? 29 : 35, 21, HAIRC[1]);
      s.p(side < 0 ? 24 : 40, 20, HAIRC[1]);
    } else {
      s.rect(x0, y, 5, 1, HAIRC[1]);
      s.p(side < 0 ? 24 : 40, y + 1, HAIRC[1]);
    }
  }
  // gözler: ağır üst kapak (ten gölgesi) + kirpik çizgisi, altında iri koyu iris
  const W = 0xf4f1e8,
    IR = 0x4a2816,
    PU = 0x1c0e08;
  for (const ex of [24, 35]) {
    const ix = Math.min(ex + 3, Math.max(ex + 1, ex + 2 + p.look));
    switch (p.eyes) {
      case 'open':
        s.rect(ex, 22, 6, 1, SKIN[1]);
        s.rect(ex, 23, 6, 1, V3_OUTLINE);
        s.rect(ex + 1, 24, 4, 2, W);
        s.p(ex + 1, 25, 0xd9c8b4);
        s.rect(ix, 24, 2, 2, IR);
        s.p(ix, 24, PU);
        s.p(ix + 1, 24, PU);
        s.p(ex, 24, SKIN[1]);
        s.p(ex + 5, 24, SKIN[1]);
        s.rect(ex + 1, 26, 4, 1, SKIN[1]);
        break;
      case 'up':
      case 'wide':
        // kapak kalkar: kirpik 1 px yukarı, beyaz 3 sıra. Yukarı bakış: iris üstte; irkilme: iris ortada, üstünde beyaz
        s.rect(ex, 21, 6, 1, SKIN[1]);
        s.rect(ex, 22, 6, 1, V3_OUTLINE);
        s.rect(ex + 1, 23, 4, 3, W);
        s.p(ex + 1, 25, 0xd9c8b4);
        if (p.eyes === 'up') {
          s.rect(ix, 23, 2, 2, IR);
          s.p(ix, 23, PU);
          s.p(ix + 1, 23, PU);
        } else {
          s.rect(ix, 24, 2, 2, IR);
          s.p(ix, 24, PU);
        }
        s.p(ex, 23, SKIN[1]);
        s.p(ex + 5, 23, SKIN[1]);
        s.rect(ex + 1, 26, 4, 1, SKIN[1]);
        break;
      case 'half':
        // ağır kapak yarıya iner: düz, yorgun bakış (iris kapağın altında bir sıra)
        s.rect(ex, 23, 6, 1, SKIN[1]);
        s.rect(ex, 24, 6, 1, V3_OUTLINE);
        s.rect(ex + 1, 25, 4, 1, W);
        s.rect(ix, 25, 2, 1, PU);
        s.p(ex + 5, 25, SKIN[1]);
        s.rect(ex + 1, 26, 4, 1, SKIN[1]);
        break;
      case 'squint':
        // kısık: kalın kirpik çizgisi, alt kapakta kırışık
        s.rect(ex, 23, 6, 1, SKIN[1]);
        s.rect(ex, 24, 6, 1, V3_OUTLINE);
        s.rect(ex + 1, 25, 4, 1, PU);
        s.rect(ex + 1, 26, 4, 1, SKIN[1]);
        s.p(ex === 24 ? 23 : 41, 25, SKIN[1]);
        break;
      case 'closed':
        // kapalı: aşağı kıvrık kirpik
        s.rect(ex, 23, 6, 1, SKIN[1]);
        s.p(ex, 24, V3_OUTLINE);
        s.rect(ex + 1, 25, 4, 1, V3_OUTLINE);
        s.p(ex + 5, 24, V3_OUTLINE);
        break;
    }
  }
  const lashY = p.eyes === 'up' || p.eyes === 'wide' ? 22 : p.eyes === 'open' ? 23 : 24;
  s.p(23, lashY, V3_OUTLINE); // dışa uzayan kirpik
  s.p(41, lashY, V3_OUTLINE);
  // burun: sağ kenar gölgesi + burun delikleri
  s.p(33, 27, SKIN[1]);
  s.p(33, 28, SKIN[1]);
  s.p(31, 29, SKIN[0]);
  s.p(32, 29, SKIN[1]);
  s.p(33, 29, SKIN[0]);
  s.p(31, 27, SKIN[3]);
  // ağız: küçük, düz; üst dudak koyu çizgi, alt dudak pembe. İfade: "o" (irkilme), sıkılı, "pöf" (iç çekiş)
  if (p.mouth === 'o') {
    s.rect(31, 31, 3, 2, 0x5e2430);
    s.p(31, 31, 0x9a4452);
    s.p(33, 31, 0x9a4452);
    s.rect(31, 33, 3, 1, 0xe58a96);
  } else if (p.mouth === 'sigh') {
    s.rect(30, 31, 5, 1, 0x9a4452);
    s.p(32, 32, 0x5e2430);
    s.p(31, 32, 0xe58a96);
    s.p(33, 32, 0xe58a96);
    s.p(32, 33, SKIN[1]);
  } else if (p.mouth === 'tight') {
    s.rect(30, 31, 5, 1, 0x9a4452);
    s.p(29, 32, SKIN[1]);
    s.p(35, 32, SKIN[1]);
    s.rect(31, 32, 3, 1, SKIN[1]);
  } else {
    s.rect(30, 31, 5, 1, 0x9a4452);
    s.rect(31, 32, 3, 1, 0xe58a96);
    s.p(31, 33, SKIN[1]);
    s.p(32, 33, SKIN[1]);
    s.p(33, 33, SKIN[1]);
  }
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
  // kalkık kaşlar alnın saç gölgesinin üstünde kalır (alın sonradan çizildi)
  if (p.brows >= 1)
    for (const side of [-1, 1]) {
      const y = by(side);
      if (y < 20) s.rect(side < 0 ? 25 : 35, y, 5, 1, HAIRC[1]);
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
}

/** şimşek kenar ışığı: çakan taraftaki dış çizginin hemen içindeki piksel soğuk beyaz (yalnız baş ve gövde) */
function rimLight(s: Buf, side: number, y1: number) {
  if (!side) return;
  const o = s.col(V3_OUTLINE);
  s.raw = true;
  const k1 = s.col(0xe4eeff),
    k2 = s.col(0xa9bde6);
  s.raw = false;
  for (let y = 0; y < Math.min(s.h, y1); y++) {
    let x = side < 0 ? 0 : s.w - 1;
    const step = side < 0 ? 1 : -1;
    while (x >= 0 && x < s.w && !s.d[y * s.w + x]) x += step;
    if (x < 0 || x >= s.w || s.d[y * s.w + x] !== o) continue;
    const a = x + step,
      b2 = x + 2 * step;
    if (a >= 0 && a < s.w && s.d[y * s.w + a] && s.d[y * s.w + a] !== o) s.d[y * s.w + a] = k1;
    if (b2 >= 0 && b2 < s.w && s.d[y * s.w + b2] && s.d[y * s.w + b2] !== o) s.d[y * s.w + b2] = k2;
  }
}

/**
 * Bankta oturan Pınar, önden (72×128; ayak tabanı y = 126). Oran: baş ≈ 24 px, oturur boy ≈ 5 baş. Yüz boyalı kapak
 * görseline göre: geniş yüz, ortadan ayrık siyah saç + topuz, yarı inik ağır üst kapak, düz kısa kalın kaş, küçük
 * burun, küçük düz ağız, pembe yanak, pembe kulaklık. `wind` (-1..2): saç uçları ve gömlek eteği kayar. `p`: oyunculuk
 * pozu (varsayılan: onaylı rev 8 duruşu).
 */
function pinarSprite(storm: boolean, wind: number, p: PinarPose = PINAR_REST) {
  const s = new Buf(V3_FIG.w, V3_FIG.h);
  s.mode = storm ? 1 : 0;
  s.oy = p.head;
  pinarBackHair(s);
  s.oy = 0;
  pinarSeatLegs(s, p.legs === 'open');
  pinarTorso(s, wind, false);
  if (p.hand === 'knee') pinarFreeArm(s, 'knee');
  else {
    // kalkan kolun omuz altı: gömlek kolu yanda kalır (üst kol omuzdan kalkar)
    s.rect(45, 45, 7, 8, SHIRT[1]);
    s.rect(45, 45, 2, 8, SHIRT[2]);
  }
  pinarLatteArm(s, p.latte, p.latte !== 'sip');
  // boyun
  s.rect(29, 33, 6, 7, SKIN[1]);
  s.rect(29, 37, 2, 3, SKIN[2]);
  s.oy = p.head;
  pinarHead(s, p, wind);
  s.oy = 0;
  if (p.latte === 'sip') pinarCup(s, 'sip'); // pipet ağızda: bardak çenenin önünde
  if (p.hand !== 'knee') pinarFreeArm(s, p.hand);
  s.outline(V3_OUTLINE);
  rimLight(s, p.rim, 80);
  return s;
}

/** ayakta / koşu kareleri */
export type PinarStandFrame = 'bend' | 'up' | 'run0' | 'run1' | 'run2' | 'run3';
/** ön görünüş bacak: kalçadan bota; `lift` ayak yerden kalkar (diz öne gelir, taban görünür) */
function pinarStandLeg(s: Buf, x0: number, top: number, lift: number, seed: number) {
  const ank = 120 - lift;
  s.poly(
    [
      [x0, top],
      [x0 + 11, top],
      [x0 + 10, ank],
      [x0 + 1, ank],
    ],
    JEAN[2],
  );
  s.line(x0 + 1, top, x0 + 2, ank, JEAN[3]);
  s.line(x0 + 10, top, x0 + 9, ank, JEAN[1]);
  const kn = Math.round(top + (ank - top) * 0.45);
  s.rect(x0 + 3, kn, 5, lift > 4 ? 3 : 2, lift > 4 ? JEAN[3] : JEAN[1]); // diz (kalkınca ışıkta)
  if (lift > 4) s.rect(x0 + 4, kn, 2, 1, 0x7e99c8);
  s.line(x0 + 3, kn + 6, x0 + 7, kn + 7, JEAN[1]); // kırışık
  // bot: kürk yaka, konç, öne bakan burun, taban
  s.rect(x0, ank + 1, 11, 12, BOOT[2]);
  s.rect(x0, ank + 1, 3, 12, BOOT[3]);
  s.rect(x0 + 9, ank + 1, 2, 12, BOOT[1]);
  s.line(x0 + 3, ank + 7, x0 + 7, ank + 7, BOOT[1]);
  s.poly(
    [
      [x0, ank + 12],
      [x0 + 11, ank + 12],
      [x0 + 12, ank + 15],
      [x0 + 12, ank + 19],
      [x0 - 1, ank + 19],
      [x0 - 1, ank + 15],
    ],
    BOOT[2],
  );
  s.rect(x0 + 1, ank + 13, 4, 2, BOOT[3]); // burun ışıkta
  s.rect(x0 + 9, ank + 14, 3, 5, BOOT[1]);
  s.rect(x0 - 1, ank + 19, 14, 1, 0x6e4a2c);
  s.rect(x0 - 1, ank + 20, 14, lift > 6 ? 3 : 2, SOLE); // kalkan ayağın tabanı daha çok görünür
  fur(s, x0 - 1, x0 + 11, ank - 3, ank, seed);
}
/** çapraz mini çanta, sol kalçada (ayakta: banktan alındı) */
function pinarHipBag(s: Buf) {
  s.rect(10, 70, 11, 9, 0x7a5636);
  s.rect(10, 70, 11, 4, 0x9a7044);
  s.rect(10, 70, 11, 1, 0xb88a58);
  s.rect(10, 74, 11, 1, 0x5a3c24);
  s.rect(18, 71, 3, 8, 0x5a3c24);
  s.rect(14, 73, 2, 3, 0xe8c45a);
}
/**
 * Ayakta / koşan Pınar, önden (72×158; ayak tabanı y = 154, üstte 12 px el payı). Latte göğüste, serbest el başın
 * üstünde (yağmur). `bend`: kalkarken dizler kırık (gövde 10 px aşağıda); koşu: 4 kare (sol bas, geçiş, sağ bas,
 * geçiş); geçişte gövde 2 px yükselir.
 */
function pinarStandSprite(storm: boolean, wind: number, f: PinarStandFrame) {
  const s = new Buf(V3_STAND.w, V3_STAND.h);
  s.mode = storm ? 1 : 0;
  const T = V3_STAND.top,
    up = f === 'run1' || f === 'run3' ? -2 : 0,
    body = (f === 'bend' ? 10 : 0) + up,
    p: PinarPose = {
      ...PINAR_REST,
      eyes: f === 'bend' || f === 'up' ? 'half' : 'squint',
      brows: -1,
      mouth: 'tight',
      latte: 'chest',
      hand: f === 'bend' ? 'knee' : 'head',
    };
  // bacak kaldırma (sol, sağ)
  const lift: Record<PinarStandFrame, [number, number]> = {
    bend: [0, 0],
    up: [0, 0],
    run0: [0, 11],
    run1: [3, 5],
    run2: [11, 0],
    run3: [5, 3],
  };
  const [ll, rl] = lift[f];
  s.oy = T + body;
  pinarBackHair(s);
  s.oy = T;
  const hip = 76 + body;
  s.rect(29, hip - 2, 7, 8, JEAN[1]); // ağ
  // kalkan bacak (kameraya gelen) üstte çizilir
  if (ll >= rl) {
    pinarStandLeg(s, 33, hip - 2, rl, 121);
    pinarStandLeg(s, 19, hip - 2, ll, 122);
  } else {
    pinarStandLeg(s, 19, hip - 2, ll, 122);
    pinarStandLeg(s, 33, hip - 2, rl, 121);
  }
  s.oy = T + body;
  pinarTorso(s, wind, true);
  pinarHipBag(s);
  if (p.hand === 'knee') {
    // kalkarken el uyluktan iter: kol aşağıda, el kalçada
    s.rect(45, 45, 7, 22, SHIRT[1]);
    s.rect(45, 45, 2, 22, SHIRT[2]);
    s.rect(45, 67, 6, 4, SKIN[2]);
    s.rect(45, 67, 6, 1, SKIN[3]);
  } else {
    s.rect(45, 45, 7, 8, SHIRT[1]);
    s.rect(45, 45, 2, 8, SHIRT[2]);
  }
  // latte kolu: koşarken 1 px pompalar
  s.oy = T + body + (f === 'run0' ? 1 : f === 'run2' ? -1 : 0);
  pinarLatteArm(s, 'chest');
  s.oy = T + body;
  s.rect(29, 33, 6, 7, SKIN[1]);
  s.rect(29, 37, 2, 3, SKIN[2]);
  pinarHead(s, p, wind);
  if (p.hand !== 'knee') pinarFreeArm(s, p.hand);
  s.oy = 0;
  s.outline(V3_OUTLINE);
  return s;
}

/** Pınar'ın o anki karesi: oturuyor (poz) ya da ayakta/koşuyor (kare + yer + ölçek) */
export interface PinarAct {
  seat?: PinarPose;
  stand?: PinarStandFrame;
  /** ayak tabanının bank hizasına göre aşağı kayması (sanat pikseli) ve yatay sallanma */
  dy: number;
  dx: number;
  /** tam sayı ölçek (yalnız sanat tamponuna çizerken: `z`'nin en yakın tam sayısı) */
  k: number;
  /**
   * kameraya yaklaşma ölçeği 1..3 (sürekli; kart FO5). Ekranda cihaz pikseli adımına yuvarlanır (`v3StandPlace`):
   * figürün her pikseli tam sayı cihaz pikseli, yumuşatma yok; ara boylar 1 → 2 → 3 sıçramasını doldurur.
   */
  z: number;
  /** koşu sallanması, figür pikseli (-1, 0, 1) */
  sway: number;
  /** okuyucunun önünde (kameraya doğru koşuyor): ayrı katmanda çizilebilir */
  front: boolean;
  /** basan ayağın sıçrattığı su: hangi ayak (-1 sol, 1 sağ) ve yaş 0..1 */
  splash?: { foot: -1 | 1; age: number };
  /** kart titremesi: irkilmede tüm figür 1 px yukarı */
  jolt: number;
}

/** Koşu: okuyucu hizasına kadar 1×, sonra kameraya yaklaşır (ölçek 1 → 3; son %12'de 3'te kalır). */
export const V3_RUN = { behindMs: 300, frontDy: 17, hold: 0.12, zMax: 3 } as const;

/**
 * Oyunculuk çizelgesi (kart FO3, FO5). `ms`: sahne başından ms (tanımsız: önizlemede dinlenme pozu); `t`: sahne
 * saati (göz kırpma, nefes). Vuruşlar (rev 2): fırtınalı göğe bakar, latte yarı yolda → yağmurda büzülür, latte
 * göğse, el alna siper, gözler kısık → yıldırım makineye düşer: makineye dönüp irkilir (gözler açılır, ağız "o", el
 * başa, figür 1 px sıçrar, yüzü makineden aydınlanır) → makine çalışınca bacakları çözer, kalkar → kameraya koşar
 * (ölçek 1 → 3, ara kareli).
 */
export function pinarAct(ms: number | undefined, t: number, L?: V3Layout): PinarAct {
  const T = V3_T,
    tt = Math.max(0, t),
    blink = tt % 3700 < 110,
    exhale = tt % 3200 >= 1800 ? 1 : 0;
  const seat = (p: Partial<PinarPose>, live = true): PinarAct => {
    const q: PinarPose = { ...PINAR_REST, ...p };
    if (live) {
      if (blink && (q.eyes === 'open' || q.eyes === 'up' || q.eyes === 'half')) q.eyes = 'closed';
      q.head += exhale;
    }
    return { seat: q, dx: 0, dy: 0, k: 1, z: 1, sway: 0, front: false, jolt: 0 };
  };
  const flinch = (r: number, rim: -1 | 1, look: -1 | 0 | 1) => {
    const a = seat(
      {
        latte: 'chest',
        hand: 'head',
        eyes: 'wide',
        look,
        brows: r < 260 ? 2 : 1,
        mouth: r < 260 ? 'o' : 'flat',
        head: r < 140 ? 0 : 1,
        rim: r < 210 ? rim : 0,
      },
      false,
    );
    a.jolt = r < 140 ? 1 : 0;
    return a;
  };
  if (ms === undefined || ms < 0) return seat({});
  // güneşli broşür: bankta sakin, ice latte'den bir yudum
  if (ms < T.cloud) {
    if (ms < 700 || ms >= 2200) return seat({});
    if (ms < 1000 || ms >= 1900) return seat({ latte: 'mid' });
    return seat({ latte: 'sip', eyes: 'half' });
  }
  // bulutlar gelir: göğe bakar, kaşlar kalkık, latte yarı yolda donar
  if (ms < T.cloud + 400) return seat({ latte: 'mid', eyes: 'up', brows: 1 });
  if (ms < T.strike) {
    // yağmur: büzülür, latte göğse, el alna siper, gözler kısık
    const r = ms - T.cloud - 400;
    return seat(
      { latte: 'chest', hand: r < 80 ? 'knee' : 'visor', eyes: 'squint', brows: -1, head: 1 },
      false,
    );
  }
  // yıldırım makineye düşer: makineye dönüp irkilir, yüzü sağdan (makineden) aydınlanır
  if (ms < T.power) return flinch(ms - T.strike, 1, 1);
  if (ms < T.run) {
    // makine çalıştı: bacak çözülür → dizler kırık → ayakta
    const r = ms - T.power,
      third = (T.run - T.power) / 3;
    if (r < third)
      return seat({ legs: 'open', latte: 'chest', eyes: 'half', brows: -1, mouth: 'tight' }, false);
    return { stand: r < third * 2 ? 'bend' : 'up', dx: 0, dy: 4, k: 1, z: 1, sway: 0, front: false, jolt: 0 };
  }
  // koşu: 4 kare × 100 ms. Önce okuyucu hizasına kadar 1× (okuyucunun arkasında), sonra kameraya yaklaşır: ölçek
  // 1 → 3 yavaş başlar, hızlanır (u^1,5); ayak perspektifle ufuktan uzaklaşır (ayak y − ufuk ∝ ölçek)
  const r = ms - T.run,
    i = Math.floor(r / 100) % 4,
    f = (['run0', 'run1', 'run2', 'run3'] as const)[i],
    sway = i === 0 ? -1 : i === 2 ? 1 : 0;
  const R = V3_RUN,
    span = (T.end - T.run - R.behindMs) * (1 - R.hold);
  let z = 1,
    dy: number;
  if (r < R.behindMs) dy = 4 + Math.round(((R.frontDy - 4) * r) / R.behindMs);
  else {
    const u = Math.min(1, (r - R.behindMs) / span);
    z = 1 + (R.zMax - 1) * u ** 1.5;
    const horizon = L ? L.feetY - L.gy : 128;
    dy = Math.round(R.frontDy + (z - 1) * (R.frontDy + horizon));
  }
  const k = Math.max(1, Math.round(z));
  const a: PinarAct = { stand: f, dx: Math.round(sway * z), dy, k, z, sway, front: r >= R.behindMs, jolt: 0 };
  if (i === 0 || i === 2) a.splash = { foot: i === 0 ? -1 : 1, age: (r % 100) / 100 };
  return a;
}

/**
 * Koşan Pınar'ın ekrandaki yeri, cihaz pikseli (park tamponunun sol üstüne göre). `D`: sanat pikseli başına cihaz
 * pikseli (CoverScene `parkFit().k`). `m`: figür pikseli başına tam sayı cihaz pikseli, `D..3D` (ölçek `z`'nin
 * cihaz pikseli adımı); ayak tabanının ortası sanat ızgarasında kalır. Telefonda (D 4) 9 boy, iPhone'da (D 6) 13.
 */
export function v3StandPlace(act: PinarAct, L: V3Layout, D: number) {
  const d = Math.max(1, Math.round(D) || 1),
    z = Number.isFinite(act.z) ? act.z : 1,
    m = Math.min(V3_RUN.zMax * d, Math.max(d, Math.round(z * d)));
  return {
    m,
    x: L.cx * d - V3_STAND.ox * m + act.sway * m,
    y: (L.feetY + act.dy) * d - V3_STAND.feet * m,
  };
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

/** makine ışıkları: koyu, ana, parlak (yeşil: çalışıyor) */
const LED = [0x136a3a, 0x35e07c, 0xd4ffe2];
/**
 * Plaza turnikesi (34×76; zemin y = 74): paslanmaz gövde 3/4, üstte eğik koyu cam okuyucu (temassız işareti +
 * küçük ekran), camın altında yatay LED şerit, ön yüzde dikey durum çubuğu (6 dilim), solda üç kollu turnike.
 * Kart FO5: açılışta makine ölü (`off`: ekran kara, şerit ve çubuk sönük); yıldırım düşünce çalışır (`on`: şerit ve
 * çubuk yeşil yanar, ekranda onay işareti, çevresindeki çeliğe 1 px renk vurur; yuvarlak hale yok), kol açılır.
 */
function readerSprite(storm: boolean, on: boolean, gate: number) {
  const s = new Buf(48, 78),
    ox = 14; // kol için solda pay
  s.mode = storm ? 1 : 0;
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
  const C = LED,
    ic = on ? C[1] : 0x3a4458;
  for (const [x, y] of [
    [4, 9],
    [6, 7],
    [6, 8],
    [6, 10],
    [6, 11],
    [5, 6],
    [5, 12],
    [8, 6],
    [8, 7],
    [8, 11],
    [8, 12],
    [9, 8],
    [9, 9],
    [9, 10],
    [7, 5],
    [7, 13],
  ])
    s.p(ox + x, y, ic);
  s.rect(ox + 12, 5, 8, 8, on ? 0x0f3a24 : 0x0c1018);
  if (on) {
    // onay işareti
    for (const [x, y] of [
      [13, 9],
      [14, 10],
      [15, 11],
      [16, 10],
      [17, 9],
      [18, 8],
    ])
      s.p(ox + x, y, C[2]);
    s.p(ox + 18, 7, C[1]);
    s.p(ox + 14, 11, C[1]);
    s.p(ox + 13, 10, C[1]);
  }
  // yatay LED şerit (cam altı)
  for (let i = 0; i < 18; i++) {
    const c = on ? (i > 3 && i < 14 ? C[2] : C[1]) : 0x232a3c;
    s.p(ox + 1 + i, 16, c);
    s.p(ox + 1 + i, 17, on ? C[1] : 0x1a2030);
  }
  // dikey durum çubuğu: 6 dilim
  s.raw = false;
  s.rect(ox + 7, 22, 6, 26, 0x1a2030);
  s.raw = true;
  for (let k = 0; k < 6; k++) {
    s.rect(ox + 8, 23 + k * 4, 4, 3, on ? C[1] : 0x232a3c);
    if (on) s.rect(ox + 9, 23 + k * 4, 2, 1, C[2]);
  }
  // çeliğe vuran renk (yalnız yandığında): çubuğun ve şeridin kenarında 1 px
  if (on) {
    for (let y = 22; y < 48; y++) {
      s.p(ox + 6, y, mixc(STEEL[2], C[1], 0.55));
      s.p(ox + 13, y, mixc(STEEL[2], C[1], 0.55));
      if (y % 2 === 0) {
        s.p(ox + 5, y, mixc(STEEL[2], C[1], 0.3));
        s.p(ox + 14, y, mixc(STEEL[2], C[1], 0.3));
      }
    }
    for (let i = 0; i < 18; i++) s.p(ox + 1 + i, 18, mixc(STEEL[2], C[1], 0.45));
    for (let i = 2; i < 18; i += 2) s.p(ox + i, 19, mixc(STEEL[2], C[1], 0.25));
  }
  s.raw = false;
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
/**
 * Makineye düşen yıldırım: gökten okuyucunun camına kırık çizgi (sapma inerken daralır, uç tam okuyucuda), iki kısa
 * dal; şehrin ve parkın önünde çizilir (arka şimşekler kulelerin arkasında kalır).
 */
function drawStrike(b: Buf, L: V3Layout, bolt: { seed: number; age: number }) {
  if (bolt.age >= 1) return;
  const R = L.reader,
    tx = R.x + 10,
    ty = R.y + 4,
    sx = tx - 18 + Math.round(hash(bolt.seed, 3) * 12),
    fresh = bolt.age < 0.55,
    core = fresh ? 0xffffff : 0xb9c8ea,
    glow = fresh ? 0x9db6f0 : 0x5f76a8,
    pts: [number, number][] = [[sx, -2]],
    n = Math.max(6, Math.round(ty / 14));
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      jit = i === n ? 0 : (hash(i, 7, bolt.seed) - 0.5) * 16 * (1 - u * 0.8);
    pts.push([Math.round(sx + (tx - sx) * u + jit), Math.round(-2 + (ty + 2) * u)]);
  }
  const line = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => void) => {
    const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= m; k++)
      f(Math.round(x0 + ((x1 - x0) * k) / m), Math.round(y0 + ((y1 - y0) * k) / m));
  };
  const branches: [number, number, number, number][] = [];
  if (fresh)
    for (const i of [Math.floor(n * 0.35), Math.floor(n * 0.6)]) {
      const [x, y] = pts[i],
        side = hash(i, 9, bolt.seed) > 0.5 ? 1 : -1;
      branches.push([x, y, x + side * (8 + Math.round(hash(i, 10, bolt.seed) * 8)), y + 14]);
    }
  b.raw = true;
  for (let i = 1; i < pts.length; i++)
    line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => {
      b.p(x - 1, y, glow);
      b.p(x + 2, y, glow);
    });
  for (const [x0, y0, x1, y1] of branches) line(x0, y0, x1, y1, (x, y) => b.p(x, y, glow));
  for (let i = 1; i < pts.length; i++)
    line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => {
      b.p(x, y, core);
      b.p(x + 1, y, core);
    });
  b.raw = false;
}
/** Makinede kıvılcım (`age` 0..1): okuyucu başından dışa sıçrayan, yere düşen damlalar + gövdede kısa ark. */
function drawSparks(b: Buf, L: V3Layout, age: number) {
  if (!(age >= 0 && age < 1)) return;
  const R = L.reader,
    cx = R.x + 10,
    cy = R.y + 6;
  b.raw = true;
  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI * (0.1 + 0.8 * hash(i, 41)),
      v = 18 + hash(i, 42) * 26,
      x = cx + Math.cos(ang) * v * age * 1.4,
      y = cy + Math.sin(ang) * v * age + 60 * age * age;
    if (age > 0.4 + hash(i, 43) * 0.6) continue;
    b.p(x, y, i % 3 ? 0xfff2a8 : 0xffffff);
    if (age < 0.5) b.p(x - Math.cos(ang), y - Math.sin(ang), 0xffb43a);
  }
  if (age < 0.6) {
    // gövdede zikzak ark (her karede başka yer)
    const ph = Math.floor(age * 14);
    for (let a = 0; a < 2; a++) {
      let x = R.x + 2 + Math.floor(hash(ph, a, 44) * 16),
        y = R.y + 18 + Math.floor(hash(ph, a, 45) * 30);
      for (let k = 0; k < 6; k++) {
        b.p(x, y, k % 2 ? 0x9fe8ff : 0xffffff);
        x += hash(ph, a * 7 + k, 46) > 0.5 ? 1 : -1;
        y += 1;
      }
    }
  }
  b.raw = false;
}

/** "OF Rakam" (ui/digit-font.ts DIGIT_GLYPHS) saatin glifleri: oyun saatinin fontu, 4×5 piksel (test: aynı) */
export const V3_CLOCK_GLYPHS: Record<string, readonly string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '.##.'],
  '9': ['.##.', '#..#', '.###', '...#', '.##.'],
  ':': ['.', '#', '.', '#', '.'],
};
/** gökteki mesai saati: metin, yerine oturmuş hâlde glif pikseli başına sanat pikseli */
export const V3_CLOCK = { text: '09:00', px: 3 } as const;
/** saatin glif pikselleri (glif ızgarası, 21×5) */
const CLOCK_ON: [number, number][] = (() => {
  const on: [number, number][] = [];
  let gx = 0;
  for (const ch of V3_CLOCK.text) {
    const g = V3_CLOCK_GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, r) => [...row].forEach((c, i) => c === '#' && on.push([gx + i, r])));
    gx += g[0].length + 1;
  }
  return on;
})();
const CLOCK_GW = [...V3_CLOCK.text].reduce((a, c) => a + (V3_CLOCK_GLYPHS[c]?.[0].length ?? 0) + 1, -1);
/** saatin yerine oturmuş kutusu (sanat pikseli; ortalı, logo penceresiyle ufuk arası); `P` yalnız genişlik/yükseklik */
export function v3ClockBox(L: V3Layout, P: number = V3_CLOCK.px) {
  const w = CLOCK_GW * P,
    h = 5 * P,
    top = L.title.y + L.title.h,
    y = Math.round(top + (L.gy - top - 5 * V3_CLOCK.px) * 0.18);
  return { x: L.cx - (w >> 1), y, w, h };
}
/**
 * Girişteki en büyük glif pikseli: genişliğin ≈ %90'ı (telefonda ekran genişliğine yakın), yükseklikte logo
 * penceresinin altıyla ufuk arası (PC'de gökten taşmaz, ağaçların üstüne inmez).
 */
export function v3ClockBig(L: V3Layout) {
  const top = L.title.y + L.title.h + 2;
  return Math.max(
    V3_CLOCK.px,
    Math.min(Math.floor((L.W * 0.9) / CLOCK_GW), Math.floor((L.gy - top - 4) / 5)),
  );
}
/**
 * Saatin o anki glif pikseli ve kutusu (`age`: belirdiğinden beri ms). Giriş (`V3_FX.clockInMs`): ekran genişliğine
 * yakın büyük boydan tam sayı basamaklarla küçülür (hızlanarak: "çarpar"), merkez yerine kayar; sonra yerinde.
 */
export function v3ClockAt(L: V3Layout, age: number) {
  const fin = v3ClockBox(L),
    IN = V3_FX.clockInMs;
  if (!(age < IN)) return { P: V3_CLOCK.px, ...fin };
  const big = v3ClockBig(L),
    e = Math.max(0, age / IN) ** 2,
    P = Math.max(V3_CLOCK.px, Math.round(big - (big - V3_CLOCK.px) * e)),
    top = L.title.y + L.title.h + 2,
    cy0 = top + (big * 5) / 2,
    cy1 = fin.y + fin.h / 2,
    cy = cy0 + (cy1 - cy0) * e,
    w = CLOCK_GW * P,
    h = 5 * P;
  return { P, x: L.cx - (w >> 1), y: Math.round(cy - h / 2), w, h };
}
/**
 * Gökte elektrikli "09:00" (`age`: belirdiğinden beri ms; kart FO5 rev 2, Cenk: "9 yazısı daha gerilimli büyük gelsin
 * süre başladı gibi"). Giriş: ekran genişliğine yakın büyük, tam sayı basamaklarla küçülerek yerine çarpar. Oturunca
 * (`clockInMs`) `clockHitMs` boyunca: kesik yanıp sönme, dışa saçılan kıvılcım, yoğun ark (sarsıntı + beyaz flaş
 * CoverScene ve `openingTimeline`). Sonra okunur boyda yanar: buz mavisi çekirdek, camgöbeği kenar, titrek hale,
 * ara sıra çatırdayan ark.
 */
function drawSkyClock(b: Buf, L: V3Layout, age: number, t: number) {
  if (!(age >= 0)) return;
  const IN = V3_FX.clockInMs,
    HIT = V3_FX.clockHitMs,
    hit = age >= IN && age < IN + HIT,
    hitA = hit ? (age - IN) / HIT : 1;
  // oturunca kesik kesik (gerilim), sonra arada tek kare sönme
  if (hit && [1, 1, 0, 1, 0, 1, 1, 0, 1, 1][Math.floor(hitA * 10)] === 0) return;
  if (age >= IN + HIT && Math.floor(t / 60) % 23 === 0) return;
  const { P, x: bx, y: by, w: bw, h: bh } = v3ClockAt(L, age),
    on = CLOCK_ON,
    hot = age < IN + HIT,
    g = P > 4 ? 2 : 1; // hale kalınlığı büyük boyda iki kat
  b.raw = true;
  // hale: her glif pikselinin çevresi titrek koyu mavi (bayer + zaman), kenar camgöbeği
  for (const [x, y] of on)
    for (let yy = -2 * g; yy < P + 2 * g; yy++)
      for (let xx = -2 * g; xx < P + 2 * g; xx++) {
        if (xx >= 0 && yy >= 0 && xx < P && yy < P) continue;
        const X = bx + x * P + xx,
          Y = by + y * P + yy,
          edge = xx >= -g && yy >= -g && xx < P + g && yy < P + g;
        if (edge) b.p(X, Y, 0x2fa8e8);
        else if (bayer(X + (Math.floor(t / 90) & 3), Y) < (hot ? 0.6 : 0.35)) b.p(X, Y, 0x1d3f8a);
      }
  for (const [x, y] of on) {
    const X = bx + x * P,
      Y = by + y * P;
    for (let yy = 0; yy < P; yy++)
      for (let xx = 0; xx < P; xx++)
        b.p(X + xx, Y + yy, (xx === 0 && yy === 0) || (hit && hitA < 0.25) ? 0xffffff : 0xd8f4ff);
  }
  // çatırdayan arklar: rakamların üst/alt kenarından zikzak (her 80 ms başka yer); girişte ve oturunca çok, uzun
  const ph = Math.floor(t / 80),
    arcs = hot ? 7 : 2,
    len = hot ? 4 + P : 5;
  for (let a = 0; a < arcs; a++) {
    const [px, py] = on[Math.floor(hash(ph, a, 61) * on.length)],
      up = hash(ph, a, 62) > 0.5 ? -1 : 1;
    let x = bx + px * P + (P >> 1),
      y = by + py * P + (up < 0 ? -1 - g : P + g);
    for (let k = 0; k < len; k++) {
      b.p(x, y, k === 0 ? 0xffffff : 0x9fe8ff);
      x += hash(ph, a * 5 + k, 63) > 0.5 ? 1 : -1;
      y += up;
    }
  }
  // oturuş: kutunun çevresinden dışa saçılan kıvılcımlar (yaşla uzaklaşır, yere doğru düşer)
  if (hit) {
    const cx = bx + bw / 2,
      cy = by + bh / 2;
    for (let i = 0; i < 18; i++) {
      if (hitA > 0.35 + hash(i, 71) * 0.65) continue;
      const ang = hash(i, 72) * Math.PI * 2,
        r = bw * 0.35 + (10 + hash(i, 73) * 30) * hitA * 1.6,
        x = cx + Math.cos(ang) * r * 1.2,
        y = cy + Math.sin(ang) * r * 0.6 + 30 * hitA * hitA;
      b.p(x, y, i % 3 ? 0xfff2a8 : 0xffffff);
      if (hitA < 0.5) b.p(x - Math.cos(ang), y - Math.sin(ang) * 0.5, 0x9fe8ff);
    }
  }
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
  /** `render(s, true)`: öndeki koşu ve ön katman (yağmur, yaprak, sıçrama) ayrı çizilir */
  private split = false;
  /** ön katman (saydam; `split` çiziminde yağmur, yaprak, sıçrama) */
  private fx: Buf;
  /** `split` çiziminde ayrı katmana kalkan koşu karesi (yoksa null) */
  private lifted_: { act: PinarAct; fig: Buf } | null = null;
  constructor(W: number, H: number) {
    const L = (this.L = v3Layout(W, H));
    this.a = new Buf(L.W, L.H);
    this.fx = new Buf(L.W, L.H);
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
    if (mode && s.bolt && !s.bolt.hit) drawBolt(b, L, s.bolt);
    b.blit(S.city, 0, 0);
    // gökteki saat: yerine oturunca şehrin önünde, ağaçların arkasında (gök); büyük giriş ve çarpış her şeyin önünde
    const clockHot = s.clock !== undefined && s.clock < V3_FX.clockInMs + V3_FX.clockHitMs;
    if (s.clock !== undefined && !clockHot) drawSkyClock(b, L, s.clock, t);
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
    if (clockHot) drawSkyClock(b, L, s.clock!, t); // büyük 09:00 ağaçların, lambanın önünde; Pınar'ın arkasında
    // bank gölgesi + bank + çanta + Pınar
    const bx = L.cx - (V3_BENCH.w >> 1),
      by = L.feetY - 76;
    for (let x = 2; x < V3_BENCH.w + 8; x++)
      for (let y = 0; y < 5; y++)
        if ((x + y) % 2 === 0 || y < 2) b.p(bx + x, L.feetY - 3 + y, mode ? 0x2a4a3a : 0x2f7a35);
    b.blit(S.bench, bx, by);
    const act = pinarAct(s.act, t, L);
    if (act.seat) {
      // çanta + telefon bankta; kalkınca yanında götürür
      b.blit(S.bag, L.cx - 36, by + 23);
      b.rect(L.cx + 36, by + 33, 8, 1, V3_OUTLINE); // bankta pembe telefon
      b.rect(L.cx + 36, by + 34, 8, 2, PINKC[2]);
      b.rect(L.cx + 36, by + 34, 8, 1, PINKC[3]);
      b.p(L.cx + 35, by + 34, V3_OUTLINE);
      b.p(L.cx + 35, by + 35, V3_OUTLINE);
      b.p(L.cx + 44, by + 34, V3_OUTLINE);
      b.p(L.cx + 44, by + 35, V3_OUTLINE);
    }
    const wind = mode
      ? 0.9 + Math.sin(t * 0.006) * 0.6
      : Math.sin(t * 0.0025) * 0.5 + Math.sin(t * 0.0071) * 0.35 + 0.2;
    // figür üç rüzgâr durumundan biri (önbellekli)
    const wk = wind > 0.9 ? 1 : wind > 0.6 ? 0.7 : wind > 0.35 ? 0.4 : 0;
    if (act.seat) b.blit(this.fig(mode, wk, act), L.cx - V3_FIG.ox, L.feetY - V3_FIG.feet - act.jolt);
    // ayakta: okuyucunun arkasında başlar; kameraya gelince her şeyin önüne geçer (aşağıda). `split` çiziminde
    // öndeki koşu ayrı katmana kalkar (`lifted`): ekranda cihaz pikseli adımlı ara ölçekle çizilir (`v3StandPlace`)
    const front = !!act.stand && act.front,
      lift = this.split && front;
    if (act.stand && !front) this.drawStand(b, mode, wk, act);
    // okuyucu + zemine vuran ışık (yatay çizgiler, hale yok)
    const R = L.reader;
    for (let x = -4; x < 30; x++)
      for (let y = 0; y < 4; y++)
        if ((x + y) % 2 === 0 || y < 1) b.p(R.x + x + 2, R.y + 74 + y, mode ? 0x2a4a3a : 0x2f7a35);
    if (s.on) {
      b.raw = true;
      for (let y = 0; y < 5; y++)
        for (let x = -6 - y; x < 22 + y; x++)
          if (bayer(R.x + x, R.y + 76 + y) < 0.55 - y * 0.09)
            b.p(R.x + x, R.y + 76 + y, mixc(mode ? 0x2a4a3a : GRASS[2], LED[1], 0.6));
      b.raw = false;
    }
    b.blit(readerSprite(!!mode, !!s.on, s.gate ?? 0), R.x - 14, R.y);
    if (mode && s.bolt?.hit) drawStrike(b, L, s.bolt);
    if (s.spark !== undefined) drawSparks(b, L, s.spark);
    // ön katman (yağmur, yaprak, su sıçraması): ayrı katmanda koşan Pınar'ın da üstünde kalır
    const fx = lift ? this.fx : b;
    if (act.stand && front) {
      if (lift) this.lifted_ = { act, fig: this.fig(mode, wk, act) };
      else this.drawStand(b, mode, wk, act);
      if (act.splash && mode) this.drawSplash(fx, act);
    }
    // gökteki saat logo gibi koşan Pınar'ın da önünde okunur (PC'de başı saatin hizasına gelir)
    if (lift && s.clock !== undefined) drawSkyClock(fx, L, s.clock, t);
    drawLeaves(fx, L, t, gust);
    if (mode && (s.rain ?? 0) > 0) drawRain(fx, L, t, s.rain ?? 0);
  }

  /** Pınar karesi (önbellekli; poz ayrık, sınırlı sayıda: en çok `FIG_CAP` kare tutulur) */
  private fig(mode: 0 | 1, wk: number, act: PinarAct): Buf {
    const key = act.seat ? `${mode}:${wk}:${poseKey(act.seat)}` : `${mode}:${wk}:${act.stand}`;
    let f = this.figs.get(key);
    if (f) {
      this.figs.delete(key); // en son kullanılan sona
      this.figs.set(key, f);
      return f;
    }
    f = act.seat ? pinarSprite(!!mode, wk + 0.01, act.seat) : pinarStandSprite(!!mode, wk + 0.01, act.stand!);
    this.figs.set(key, f);
    if (this.figs.size > FIG_CAP) this.figs.delete(this.figs.keys().next().value!);
    return f;
  }
  /** ayakta / koşan Pınar: tam sayı ölçek, ayak tabanı bank hizası + `dy` */
  private drawStand(b: Buf, mode: 0 | 1, wk: number, act: PinarAct) {
    const L = this.L,
      k = act.k,
      f = this.fig(mode, wk, act),
      x0 = L.cx - V3_STAND.ox * k + act.dx,
      y0 = L.feetY + act.dy - V3_STAND.feet * k;
    if (k === 1) b.blit(f, x0, y0);
    else b.blitScaled(f, x0, y0, k);
  }
  /** su sıçraması: basan botun iki yanına yay çizen damlalar (soğuk açık mavi, ölçekle büyür) + ayak altı halkası */
  private drawSplash(b: Buf, act: PinarAct) {
    if (!act.splash) return;
    const L = this.L,
      k = act.k,
      x0 = L.cx - V3_STAND.ox * act.z + act.dx,
      fy = L.feetY + act.dy,
      fx = Math.round(x0 + (act.splash.foot < 0 ? 24 : 38) * act.z),
      a = act.splash.age;
    b.raw = true;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1,
        spread = 7 + (i >> 1) * 4,
        px = fx + side * Math.round(spread * (0.5 + a) * k * 0.6),
        py = fy - Math.round((1 - (2 * a - 1) ** 2) * (4 + (i >> 1) * 2) * k) - k;
      b.rect(px, py, k, k, i < 2 ? 0xe0ecff : 0x9fb6d8);
    }
    for (let x = -7; x <= 7; x++) if ((x & 1) === 0) b.rect(fx + x * k, fy - k, k, k, 0x7f97bd);
    b.raw = false;
  }

  /**
   * Bir kare çiz: RGBA (W×H×4). Dönen dizi sonraki çağrıda yeniden kullanılır. `split` (CoverScene): kameraya koşan
   * Pınar bu tampona çizilmez; `lifted()` (figür + yeri) ve `layer()` (üstündeki yağmur/yaprak katmanı) ayrı verilir.
   */
  render(s: V3State, split = false): Uint8ClampedArray {
    this.split = split;
    this.lifted_ = null;
    if (split) this.fx.d.fill(0);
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

  /**
   * Son `split` çiziminde ayrı katmana kalkan koşu: figür RGBA (V3_STAND.w × V3_STAND.h) ve cihaz pikseli yeri
   * (`v3StandPlace`; `D` sanat pikseli başına cihaz pikseli). Koşu yoksa null.
   */
  lifted(D: number) {
    const f = this.lifted_;
    if (!f) return null;
    return {
      px: new Uint8ClampedArray(f.fig.d.buffer),
      w: f.fig.w,
      h: f.fig.h,
      ...v3StandPlace(f.act, this.L, D),
    };
  }
  /** son `split` çiziminin ön katmanı (RGBA, saydam: yağmur, yaprak, sıçrama); koşu yokken boş */
  layer(): Uint8ClampedArray {
    return new Uint8ClampedArray(this.fx.d.buffer);
  }
  /**
   * Ekrandaki kareyi tek RGBA'da birleştir (önizleme + test; oyun bunu Phaser katmanlarıyla yapar): park ×D, üstüne
   * koşan Pınar (figür pikseli başına `m` cihaz pikseli), en üstte ön katman ×D. Boyut (W·D)×(H·D).
   */
  compose(s: V3State, D: number) {
    const d = Math.max(1, Math.round(D) || 1),
      L = this.L,
      W = L.W * d,
      H = L.H * d,
      o = new Uint32Array(W * H),
      base = new Uint32Array(this.render(s, true).buffer.slice(0)),
      fx = this.fx.d,
      st = this.lifted(d);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) o[y * W + x] = base[((y / d) | 0) * L.W + ((x / d) | 0)];
    if (st) {
      const f = new Uint32Array(st.px.buffer);
      for (let y = 0; y < st.h; y++)
        for (let x = 0; x < st.w; x++) {
          const v = f[y * st.w + x];
          if (!v) continue;
          for (let Y = Math.max(0, st.y + y * st.m); Y < Math.min(H, st.y + (y + 1) * st.m); Y++)
            for (let X = Math.max(0, st.x + x * st.m); X < Math.min(W, st.x + (x + 1) * st.m); X++)
              o[Y * W + X] = v;
        }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = fx[((y / d) | 0) * L.W + ((x / d) | 0)];
        if (v) o[y * W + x] = v;
      }
    return { d: new Uint8ClampedArray(o.buffer), w: W, h: H, m: st?.m ?? 0 };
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

/**
 * Zaman çizelgesi (ms, sahne başından). Kart FO5, Cenk 2026-12-03: "kart okuma olayı olmasın açılışta yıldırım şimşek
 * sekansı başlasın ve yıldırım makine çaksın makine öyle çalışsın ve o çalıştı an gökte gerilimle mesai başlangıç saati
 * belirsin ve pınar o an kalkıp koşmaya başlasın"; rev 2: "yıldırım ilk çakışında düşsün makineye. ve 9 yazısı daha
 * gerilimli büyük gelsin süre başladı gibi"; FO6: "açılışta parkta güneşli açılışı göremedim" (manipülatif vitrin:
 * önce fazla parlak broşür parkı, sonra maske düşer). Güneşli park (Pınar sakin, latte yudumu) → bulutlar gelir,
 * ışık düşer, yağmur başlar (`cloud` → `storm`) → ilk ve tek yıldırım makineye (`strike`) → makine çalışır + gökte
 * büyük 09:00 + Pınar kalkar (`power`) → saat yerine çarpar (`clock`) → Pınar kameraya koşar (`run` → `end`).
 */
export const V3_T = {
  /** broşür hâli biter: bulutlar gelir, ışık düşer, yağmur başlar */
  cloud: 2500,
  /** fırtına tam (gök kararmış, yağmur tam) */
  storm: 3300,
  /** yıldırım turnikeye düşer (kıvılcım) */
  strike: 3500,
  /** makine çalışır (ışık, ekran, kol açılır), gökte 09:00 büyük girer, Pınar kalkar */
  power: 3750,
  /** saat yerine oturur: beyaz flaş, sarsıntı, kıvılcım (`power` + `V3_FX.clockInMs`) */
  clock: 4200,
  /** Pınar yoldan kameraya koşar (ölçek 1 → 3, ara kareli) */
  run: 4050,
  end: 5850,
} as const;
/** kıvılcım süresi (strike'tan), saatin büyük girişi ve oturuş gerilimi (ms) */
export const V3_FX = { sparkMs: 900, clockInMs: 450, clockHitMs: 450 } as const;
/**
 * Saat yerine çarpınca ekran sarsıntısı (sanat pikseli; CoverScene kamerayı figür pikseli başına cihaz pikseliyle
 * kaydırır, önizleme araçları aynı kaymayı uygular): her `V3_SHAKE.stepMs`'de bir adım, sönümlenerek sıfıra.
 */
export const V3_SHAKE = {
  stepMs: 30,
  steps: [
    [2, -1],
    [-2, 1],
    [1, 2],
    [-2, -1],
    [1, 0],
    [-1, 1],
    [0, -1],
  ] as readonly (readonly [number, number])[],
};
/** `age` (ms, `V3_T.clock`'tan): o anki sarsıntı kayması [dx, dy] (sanat pikseli, tam sayı); dışında [0, 0]. */
export function v3Shake(age: number): [number, number] {
  if (!(age >= 0)) return [0, 0];
  const st = V3_SHAKE.steps[Math.floor(age / V3_SHAKE.stepMs)];
  return st ? [st[0], st[1]] : [0, 0];
}
/**
 * Sahne başından `ms` sonra durum (`t` hariç: sahne saatini çağıran verir). 0–2500 güneşli broşür parkı; 2500–3300
 * gök kararır (8 palet kademesi), yağmur başlar; 3500'de yıldırım makineye düşer (kıvılcım), 3750'de makine çalışır +
 * gökte 09:00 büyük girer + Pınar kalkar, 4200'de saat yerine çarpar (beyaz flaş), 4050–5850 Pınar kameraya koşar
 * (`pinarAct`).
 */
export function openingTimeline(ms: number): Omit<V3State, 't'> {
  const T = V3_T,
    m = Number.isFinite(ms) ? Math.max(0, ms) : 0,
    s: Omit<V3State, 't'> = {
      act: m,
      storm: ease((m - T.cloud) / (T.storm - T.cloud)),
      rain: clamp((m - T.cloud - 200) / (T.storm - T.cloud - 200)),
    };
  s.on = m >= T.power;
  s.gate = ease((m - T.power) / 260);
  if (m >= T.strike && m < T.strike + V3_FX.sparkMs) s.spark = (m - T.strike) / V3_FX.sparkMs;
  if (m >= T.power) s.clock = m - T.power;
  const d = m - T.strike;
  if (d >= 0 && d < 420) {
    s.bolt = { seed: 21, dx: 0, age: d / 420, hit: true };
    // çift çakım: parla, kıs, yeniden parla, sön
    s.flash = d < 70 ? 1 : d < 130 ? 0.25 : d < 200 ? 0.8 : Math.max(0, 0.5 * (1 - (d - 200) / 220));
  }
  // saat yerine çarpar: kısa beyaz flaş
  const c = m - T.clock;
  if (c >= 0 && c < 160) s.flash = Math.max(s.flash ?? 0, c < 50 ? 0.85 : 0.85 * (1 - (c - 50) / 110));
  return s;
}
