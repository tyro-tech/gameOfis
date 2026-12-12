/**
 * Çay ocağı B düzeni, "panorama camı" (T32b, Cenk 2026-12-12): kodla çizilen sahne sanatı, saf modül (Phaser yok,
 * DOM yok). Phaser bağlantısı `ui/hub-art.ts` (`addHubRoomTexture`, düzen yeniden ihracı).
 *
 * Teknik (D2, docs/art/pixel-artist-brief.md): dış kontur lacivert `#1b1e34`, her malzeme 3 ton (gölge, ana, ışık),
 * ışık sol üstten. Renkler OF!İŞ paletinden (art/palette.json) + D2 saç üçlüsü. Metin yok. Tam sayı ölçek sahnenin işi.
 *
 * İki tuval:
 * - `pc` 320×180 (1280×720'de ×4, 1920×1080'de ×6): tüm arka duvar boyu panorama cam (24. kat), solda asansör
 *   (çıkış), bölme duvarda Özlük + Pano + saat, cam önünde tezgâh (Murat arkasında), sağda Sicil, loca (kanepede
 *   Timur, şarj yuvasında Bedo).
 * - `phone` 130×282 (390 pt genişlikte ×3): asansör tepede ortada, iki yanında cam; Pano solda, Özlük sağda; tezgâh
 *   sol duvarda, Sicil sağda; altta kanepe + Timur, Bedo.
 *
 * Kare adları `<sprite>_<i>` (atlas kuralı); hepsi `HUB_ROOM_FRAMES`, pikseller `hubRoomPixels(ad)`.
 * Yerleşim, dokunma kutusu ve çapalar `HUB_LAYOUT[form]` (Engineer'ın tek API'si; ayrıntı `HubStation`).
 */

type Px = string | null;
export interface Grid {
  w: number;
  h: number;
  px: Px[];
}
export type Rect = [number, number, number, number];
export type Pt = [number, number];
type Ramp = [string, string, string]; // gölge, ana, ışık

/** D2 dış kontur */
export const HUB_OUT = '#1b1e34';
/** üstüne gelince vurgu rengi (kontur halkası, kesik çerçeve) */
export const HUB_HOVER = '#ffd84d';
/** D2 siyah saç üçlüsü (brief): ana, gölge, parlama */
const HAIR = { main: '#1c1c22', dark: '#121216', shine: '#3a3d48' };
/** paletin dışında izinli renkler (testte de bu liste) */
export const HUB_EXTRA_COLORS = [HUB_OUT, HAIR.main, HAIR.dark, HAIR.shine];

const R = {
  wall: ['#6a4a32', '#8a6a48', '#b08a62'] as Ramp,
  tile: ['#b08a62', '#d6c8a6', '#eadfc4'] as Ramp,
  floor: ['#26232c', '#3a3646', '#5a506e'] as Ramp,
  wood: ['#6a4a32', '#9a6c43', '#b08a62'] as Ramp,
  cork: ['#9a6c43', '#d99b74', '#f2c29b'] as Ramp,
  metal: ['#3a3646', '#5c6270', '#a79fbd'] as Ramp,
  steel: ['#5c6270', '#b4c0ce', '#eceef2'] as Ramp,
  paper: ['#d6c8a6', '#f4f0e6', '#ffffff'] as Ramp,
  tea: ['#5a2f2a', '#d48a2a', '#ffa24d'] as Ramp,
  lami: ['#a79fbd', '#c9d1de', '#eceef2'] as Ramp,
  yel: ['#8a6d00', '#e3bf55', '#ffd84d'] as Ramp,
  pink: ['#94405c', '#e07aa8', '#ffd6de'] as Ramp,
  note: ['#2c3e66', '#5b8cff', '#8fb8ff'] as Ramp,
  cyan: ['#2c3e66', '#2fd0ff', '#bcd6f0'] as Ramp,
  green: ['#2c4439', '#3fa66b', '#5be0a3'] as Ramp,
  leaf: ['#2c4439', '#7b986a', '#9fbc87'] as Ramp,
  sofa: ['#1e1a2b', '#2c3e66', '#86a9cf'] as Ramp,
  red: ['#5a1622', '#94405c', '#ff5d73'] as Ramp,
  dark: ['#0b0910', '#17151c', '#2b2a2e'] as Ramp,
  skin: ['#d99b74', '#e2b08c', '#f2c29b'] as Ramp,
  navy: ['#1b1724', '#2c3e66', '#5a506e'] as Ramp,
  white: ['#b4c0ce', '#f4f0e6', '#ffffff'] as Ramp,
  beige: ['#b08a62', '#d6c8a6', '#e8d8a8'] as Ramp,
  snow: ['#a79fbd', '#eceef2', '#ffffff'] as Ramp,
  bot: ['#5c6270', '#c9d1de', '#eceef2'] as Ramp,
};
const SKY = ['#0b0910', '#1b1724', '#1e1a2b', '#29233a', '#3a3646', '#5a506e', '#6b5684'];
const LIT = ['#ffd84d', '#e8d8a8', '#e3bf55', '#ffd84d', '#8fb8ff'];
const STAR = '#bcd6f0';
const BEACON = ['#ff0f00', '#5a1622'];
const WARM = '#e8d8a8'; // asansör içi ışık

// ---------------------------------------------------------------- ızgara
class G implements Grid {
  w: number;
  h: number;
  px: Px[];
  constructor(w: number, h: number, fill: Px = null) {
    this.w = w;
    this.h = h;
    this.px = new Array<Px>(w * h).fill(fill);
  }
  get(x: number, y: number): Px {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x];
  }
  dot(x: number, y: number, c: Px) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, c: Px) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
    return this;
  }
  hl(x0: number, x1: number, y: number, c: Px) {
    for (let i = x0; i <= x1; i++) this.dot(i, y, c);
    return this;
  }
  vl(x: number, y0: number, y1: number, c: Px) {
    for (let j = y0; j <= y1; j++) this.dot(x, j, c);
    return this;
  }
  dots(c: Px, pts: Pt[]) {
    for (const [x, y] of pts) this.dot(x, y, c);
    return this;
  }
  /** D2 kutu: kontur + 3 ton, ışık sol üst */
  box(x: number, y: number, w: number, h: number, r: Ramp, out: string = HUB_OUT) {
    this.rect(x, y, w, h, r[1]);
    this.hl(x + 1, x + w - 2, y + 1, r[2]).vl(x + 1, y + 1, y + h - 2, r[2]);
    this.hl(x + 1, x + w - 2, y + h - 2, r[0]).vl(x + w - 2, y + 1, y + h - 2, r[0]);
    this.hl(x, x + w - 1, y, out).hl(x, x + w - 1, y + h - 1, out);
    this.vl(x, y, y + h - 1, out).vl(x + w - 1, y, y + h - 1, out);
    return this;
  }
  /** başka ızgarayı (saydamlar hariç) üstüne koy */
  blit(src: Grid, x: number, y: number, flip = false) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const c = src.px[j * src.w + (flip ? src.w - 1 - i : i)];
        if (c) this.dot(x + i, y + j, c);
      }
    return this;
  }
  /** dolu piksele komşu boş piksele renk (siluet konturu / vurgu halkası) */
  ring(c: string) {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (
          !this.get(x, y) &&
          (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))
        )
          add.push(y * this.w + x);
    for (const i of add) this.px[i] = c;
    return this;
  }
  clone() {
    const g = new G(this.w, this.h);
    g.px = this.px.slice();
    return g;
  }
}

/** sabit sözde rastgele (her çizimde aynı) */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** tohumlu küçük üreteç (şehir siluetleri) */
const rng = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// ---------------------------------------------------------------- oda
/** duvar (sol üst sıcak ışık), fayans bandı, bel kuşağı, dama karo zemin */
function room(c: G, wallH: number, tileY: number) {
  for (let y = 0; y < tileY; y++)
    for (let x = 0; x < c.w; x++) {
      const v = (x / c.w) * 0.55 + (y / tileY) * 0.45;
      c.dot(x, y, v < 0.28 ? R.wall[2] : v < 0.75 ? R.wall[1] : R.wall[0]);
    }
  for (let y = tileY; y < wallH; y++)
    for (let x = 0; x < c.w; x++) {
      const gx = x % 6,
        gy = (y - tileY) % 6;
      c.dot(
        x,
        y,
        gx === 5 || gy === 5 ? R.tile[0] : (gx === 0 || gy === 0) && x < c.w * 0.55 ? R.tile[2] : R.tile[1],
      );
    }
  c.hl(0, c.w - 1, tileY - 2, R.wood[2]).hl(0, c.w - 1, tileY - 1, R.wood[0]);
  c.hl(0, c.w - 1, wallH - 2, R.wood[1]).hl(0, c.w - 1, wallH - 1, R.wood[0]);
  c.hl(0, c.w - 1, wallH, HUB_OUT);
  for (let y = wallH + 1; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const odd = (Math.floor(x / 12) + Math.floor((y - wallH) / 8)) % 2 === 1,
        nx = x / c.w,
        ny = (y - wallH) / (c.h - wallH),
        v = nx * 0.6 + ny * 0.4;
      let t = v < 0.3 ? 2 : v < 0.7 ? 1 : 0;
      if (odd) t = Math.max(0, t - 1);
      c.dot(x, y, R.floor[t]);
    }
  // tavan lambası (sol üst): ışık şeridi
  for (let x = Math.floor(c.w * 0.08); x < Math.floor(c.w * 0.3); x++)
    c.dot(x, 0, '#ffffff').dot(x, 1, R.yel[2]);
}

/** zeminde yumuşak gölge (alttaki rengin bir ton koyusu; zemin rampasında) */
function shadow(c: G, cx: number, cy: number, w: number) {
  for (let i = -Math.floor(w / 2); i <= Math.floor(w / 2); i++)
    for (let j = -1; j <= 1; j++)
      if ((i / (w / 2)) ** 2 + j * j * 0.5 < 1) {
        const k = R.floor.indexOf(c.get(cx + i, cy + j) ?? '');
        c.dot(cx + i, cy + j, k > 0 ? R.floor[k - 1] : R.dark[1]);
      }
}

/** Şehir camı: gece göğü, yıldız, uzak/yakın kule sırası (genel siluet, tanınır bina yok), yanan pencereler, çatı
 * ikaz lambaları, kayıtlar ve cam yansıması. `f` kare: pencereler göz kırpar, ikaz lambaları yanıp söner. */
function cityGlass(w: number, h: number, seed: number, mull: number[], f: number): G {
  const c = new G(w, h),
    rnd = rng(seed);
  for (let y = 0; y < h; y++) {
    const t = (y / h) ** 1.6 * (SKY.length - 1),
      b = Math.floor(t);
    for (let x = 0; x < w; x++) {
      const up = b < SKY.length - 1 && t - b > 0.6 && (x + y) % 2 === 0;
      c.dot(x, y, SKY[up ? b + 1 : b]);
    }
  }
  for (let i = 0; i < Math.floor(w / 9); i++) {
    const sx = Math.floor(rnd() * w),
      sy = Math.floor(rnd() * (h / 3));
    if ((i + f) % 7 !== 0) c.dot(sx, sy, STAR);
  }
  const layers: [string, string[], number, number, number][] = [
    ['#3a3646', ['#8f78a6', '#ab96c0'], 0.25, 0.6, 0.2],
    ['#17151c', LIT, 0.2, 0.78, 0.36],
  ];
  layers.forEach(([body, lit, hmin, hmax, rate], li) => {
    let x = -Math.floor(rnd() * 6);
    while (x < w) {
      const bw = 6 + Math.floor(rnd() * 9),
        bh = Math.floor(h * (hmin + rnd() * (hmax - hmin))),
        top = h - bh;
      // gövde + sol kenarda ışık çizgisi (ışık sol üst)
      for (let yy = top; yy < h; yy++)
        for (let xx = x; xx < Math.min(w, x + bw); xx++)
          if (xx >= 0) c.dot(xx, yy, xx === x && li ? '#2b2a2e' : body);
      // kademeli çatı (bazı kulelerde): üstte dar blok
      if (rnd() < 0.35 && bw > 8)
        for (let xx = x + 2; xx < x + bw - 2; xx++) c.dot(xx, top - 1, body).dot(xx, top - 2, body);
      for (let yy = top + 2; yy < h - 1; yy += 3)
        for (let xx = x + 1; xx < Math.min(w, x + bw) - 1; xx += 2) {
          if (xx < 0) continue;
          const on = hash(xx + seed, yy) < rate,
            blink = hash(xx * 3 + f * 17, yy + seed) < 0.05; // karede birkaç pencere yanıp söner
          if (on !== blink) c.dot(xx, yy, lit[Math.floor(hash(yy, xx + seed) * lit.length)]);
        }
      if (li && rnd() < 0.4) {
        const bx = x + Math.floor(bw / 2),
          phase = Math.floor(rnd() * 4);
        c.dot(bx, top - (c.get(bx, top - 1) ? 3 : 1), BEACON[(f + phase) % 4 < 2 ? 0 : 1]);
      }
      x += bw + Math.floor(rnd() * 3);
    }
  });
  for (const mx of mull) c.vl(mx, 0, h - 1, R.wood[1]).vl(mx + 1, 0, h - 1, R.wood[0]);
  // cam yansıması: sol üst köşede iki çapraz çizgi
  const panes = [0, ...mull.map((m) => m + 2)];
  for (const p0 of panes)
    for (let k = 0; k < 6; k++) c.dot(p0 + 3 + k, 2 + k, '#ab96c0').dot(p0 + 6 + k, 2 + k, '#6b5684');
  return c;
}
/** camın ahşap çerçevesi ve pervazı (bg'de; cam içi `cityGlass` katmanı) */
function windowFrame(c: G, x0: number, y0: number, w: number, h: number) {
  for (let i = -2; i < w + 2; i++)
    c.dot(x0 + i, y0 - 2, HUB_OUT)
      .dot(x0 + i, y0 - 1, R.wood[2])
      .dot(x0 + i, y0 + h, R.wood[1])
      .dot(x0 + i, y0 + h + 1, HUB_OUT);
  for (let j = -2; j < h + 2; j++)
    c.dot(x0 - 2, y0 + j, HUB_OUT)
      .dot(x0 - 1, y0 + j, R.wood[2])
      .dot(x0 + w, y0 + j, R.wood[0])
      .dot(x0 + w + 1, y0 + j, HUB_OUT);
  c.hl(x0 - 3, x0 + w + 2, y0 + h + 2, R.wood[2]).hl(x0 - 3, x0 + w + 2, y0 + h + 3, HUB_OUT);
}

/** Saat 18:00 (akrep 6, yelkovan 12), saniye ibresi `f`/12 tur. Kare (2r+3)². */
function clock(r: number, f: number): G {
  const n = 2 * r + 3,
    c = new G(n, n),
    m = r + 1;
  for (let y = -m; y <= m; y++)
    for (let x = -m; x <= m; x++) {
      const d = Math.hypot(x, y);
      let col: Px = null;
      if (d <= r + 0.5) col = HUB_OUT;
      if (d <= r - 0.5) col = x + y < 0 ? R.steel[2] : R.steel[1];
      if (d <= r - 1.8) col = x + y < 2 ? R.paper[2] : R.paper[1];
      if (col) c.dot(m + x, m + y, col);
    }
  c.vl(m, m - r + 2, m, HUB_OUT).vl(m, m, m + r - 3, HUB_OUT);
  const a = (f / 12) * Math.PI * 2,
    len = r - 2;
  for (let k = 1; k <= len; k++)
    c.dot(m + Math.round(Math.sin(a) * k), m - Math.round(Math.cos(a) * k), R.red[2]);
  c.dot(m, m, R.red[1]);
  return c;
}

// ---------------------------------------------------------------- istasyonlar (2 px kenar payı: vurgu çerçevesi)
const M = 2;
/** kesik vurgu çerçevesi (yürüyen karınca: `f` kareyle kayar) */
function dashed(c: G, f: number) {
  const x0 = 0,
    y0 = 0,
    x1 = c.w - 1,
    y1 = c.h - 1;
  for (let i = x0; i <= x1; i++) {
    if ((i + f) % 3 !== 2) c.dot(i, y0, HUB_HOVER);
    if ((i - f + 300) % 3 !== 2) c.dot(i, y1, HUB_HOVER);
  }
  for (let j = y0; j <= y1; j++) {
    if ((j - f + 300) % 3 !== 2) c.dot(x0, j, HUB_HOVER);
    if ((j + f) % 3 !== 2) c.dot(x1, j, HUB_HOVER);
  }
}

/** Özlük: mantar pano (iğneli formlar, post-it'ler). İç 34×26. `lift` 1: köşe kalkar (üstüne gelince), 2: form çekilmiş */
function ozluk(lift: 0 | 1 | 2): G {
  const c = new G(34 + 2 * M, 26 + 2 * M),
    x = M,
    y = M;
  c.box(x, y, 34, 26, R.wood);
  c.rect(x + 2, y + 2, 30, 22, R.cork[1]);
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 22; j++)
      if ((i * 7 + j * 13) % 11 === 0) c.dot(x + 2 + i, y + 2 + j, R.cork[i < 15 ? 2 : 0]);
  const fy = lift === 2 ? y + 2 : y + 4;
  c.box(x + 4, fy, 9, 12, R.paper);
  for (const yy of [3, 5, 7, 9]) c.hl(x + 6, x + 10, fy + yy, R.paper[0]);
  c.box(x + 15, y + 5, 8, 10, R.paper);
  for (const yy of [3, 5, 7]) c.hl(x + 17, x + 20, y + 5 + yy, R.paper[0]);
  if (lift === 1) {
    // sağ alt köşe kalkar: katlanma üçgeni (gölge) + arkası
    c.dots(R.paper[0], [
      [x + 21, y + 13],
      [x + 20, y + 13],
      [x + 21, y + 12],
    ]);
    c.dots(R.cork[0], [
      [x + 22, y + 14],
      [x + 22, y + 13],
      [x + 21, y + 14],
    ]);
  }
  c.box(x + 25, y + 6, 5, 6, R.note);
  c.box(x + 5, y + 17, 6, 5, R.yel);
  c.box(x + 16, y + 17, 6, 5, R.pink);
  if (lift === 1) c.dot(x + 16, y + 17, R.pink[2]).dot(x + 17, y + 16, R.pink[1]); // post-it kanadı
  c.dot(x + 8, fy, R.red[2]).dot(x + 19, y + 5, R.red[2]);
  if (lift) c.dot(x + 9, fy, '#ffffff'); // iğne parıltısı
  return c;
}

/** Pano (ipucu kartları): 5 yuva, 3'ü dolu, 3. kart yeni (köşeleri parlar). İç 30×23. `fresh` 0 sönük, 1 parlak, 2 açık */
function pano(fresh: 0 | 1 | 2): G {
  const c = new G(30 + 2 * M, 23 + 2 * M),
    x = M,
    y = M;
  c.box(x, y, 30, 22, R.lami);
  c.rect(x + 2, y + 2, 26, 18, R.paper[2]);
  for (let k = 0; k < 5; k++) {
    const cx = x + 3 + (k % 3) * 9,
      cy = y + 3 + Math.floor(k / 3) * 9;
    const isNew = k === 2;
    c.box(cx, cy, 7, 7, k < 3 ? (isNew && fresh === 2 ? R.note : R.yel) : R.lami);
    if (isNew && fresh === 2) c.dot(cx + 3, cy + 3, '#ffffff');
    if (isNew && fresh === 1)
      for (const [dx, dy] of [
        [-1, -1],
        [7, -1],
        [-1, 7],
        [7, 7],
      ])
        c.dot(cx + dx, cy + dy, '#ffffff');
  }
  c.hl(x + 6, x + 24, y + 22, R.steel[1]);
  return c;
}

/** Sicil: dosya dolabı (4 çekmece), üstünde klasör. İç 20×44. `out`: üst çekmece dışarıda (px) */
function sicil(out: number): G {
  const h = 40,
    c = new G(20 + 2 * M, h + 4 + 2 * M),
    x = M,
    y = M + 4;
  c.box(x, y, 20, h, R.metal);
  for (let i = 0; i < 4; i++) {
    const yy = y + 3 + i * 9;
    if (i === 0 && out) {
      // çekmece dışarı kayar: önce gölge aralığı, sonra 1 px aşağı düşen ön yüz (bakış 3/4 kuşbakışı)
      c.rect(x + 2, yy, 16, 8, R.dark[1]);
      c.box(x + 2, yy + Math.min(out, 2), 16, 8, R.metal);
      c.box(x + 7, yy + Math.min(out, 2) + 2, 6, 3, R.paper);
      if (out >= 3) c.box(x + 4, yy - 2, 9, 3, R.yel); // dosya ucu görünür
      continue;
    }
    c.box(x + 2, yy, 16, 8, R.metal);
    c.box(x + 7, yy + 2, 6, 3, R.paper);
  }
  c.box(x + 2, y - 4, 7, 5, R.yel);
  c.box(x + 9, y - 3, 8, 4, R.note);
  return c;
}

/** Asansör (çıkış): çelik kasa, iki kapı, kat göstergesi (yukarı ok), çağrı düğmesi. `open` kapı aralığı (her kanat px), `arrow` ok parlak mı */
function elevator(w: number, h: number, open: number, arrow: boolean): G {
  const W = w + 13 + 2 * M,
    H = h + 10 + 2 * M,
    c = new G(W, H),
    x = 3 + M,
    y = 10 + M;
  c.box(x - 3, y - 3, w + 6, h + 3, R.steel);
  c.rect(x, y, w, h, R.dark[0]);
  const half = Math.floor(w / 2);
  if (open) {
    c.rect(x + half - open, y + 1, open * 2, h - 2, WARM);
    c.vl(x + half - open, y + 1, y + h - 2, '#ffffff');
  }
  for (const side of [0, 1]) {
    const dx = side === 0 ? x - open : x + half + open,
      g = new G(half, h);
    g.box(0, 0, half, h, R.metal);
    for (let j = 3; j < h - 3; j += 4) g.dot(side === 0 ? 2 : half - 3, j, R.metal[2]);
    // kapının kendisi kasanın içinde kalır (açılınca kasaya girer)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < half; i++) {
        const X = dx + i;
        if (X >= x && X < x + w) c.dot(X, y + j, g.px[j * half + i]);
      }
  }
  // kat göstergesi
  c.box(x + half - 6, y - 10, 12, 6, R.dark);
  for (let i = 0; i < 3; i++)
    c.hl(x + half - 1 - i, x + half - 1 + i, y - 8 + i, arrow ? R.yel[2] : R.yel[0]);
  // çağrı düğmesi
  c.box(x + w + 4, y + Math.floor(h / 2) - 5, 5, 9, R.steel);
  c.box(x + w + 5, y + Math.floor(h / 2) - 3, 3, 3, arrow ? R.yel : R.wood);
  return c;
}

// ---------------------------------------------------------------- tezgâh ve çay
function teaGlass(c: G, x: number, y: number, fill = 3) {
  c.dot(x, y, HUB_OUT)
    .dot(x + 2, y, HUB_OUT)
    .dot(x + 1, y, R.steel[2]);
  for (let j = 1; j <= 3; j++) {
    const lit = 4 - j <= fill;
    c.dot(x, y + j, lit ? (j === 1 ? R.tea[2] : R.tea[1]) : R.steel[2]);
    c.dot(x + 1, y + j, lit ? R.tea[1] : R.steel[1]);
    c.dot(x + 2, y + j, lit ? R.tea[0] : R.steel[0]);
  }
  c.dot(x + 1, y + 4, fill ? R.tea[0] : R.steel[0]);
  c.hl(x - 1, x + 3, y + 5, R.steel[1]);
}
function semaver(c: G, x: number, y: number) {
  c.box(x + 3, y - 6, 8, 6, R.red); // demlik
  c.dot(x + 11, y - 4, HUB_OUT).dot(x + 12, y - 5, HUB_OUT);
  c.box(x + 5, y - 8, 4, 3, R.white);
  c.box(x, y, 14, 18, R.steel);
  c.hl(x + 2, x + 11, y + 6, R.steel[0]).hl(x + 2, x + 11, y + 12, R.steel[0]);
  c.box(x + 13, y + 9, 4, 3, R.yel); // musluk
  c.box(x + 2, y + 17, 10, 3, R.metal);
}
function tray(c: G, x: number, y: number, n: number) {
  c.hl(x - 1, x + n * 5, y + 6, R.steel[2]).hl(x - 1, x + n * 5, y + 7, HUB_OUT);
  for (let i = 0; i < n; i++) teaGlass(c, x + i * 5, y);
}
/** Tezgâh katmanı (Murat'ın önünde): laminat üst + ahşap dolap + semaver + tepsi. Kare tezgâhın sol üstünden 10 px yukarıda başlar (semaver) */
function counterLayer(w: number, h: number, sem: number, trayX: number, trayN: number): G {
  const top = COUNTER_TOP,
    c = new G(w, h + top);
  c.box(0, top, w, 4, R.lami);
  c.box(1, top + 4, w - 2, h - 4, R.wood);
  const n = Math.floor(w / 22) + 1;
  for (let k = 1; k < n; k++) {
    const xx = Math.floor((k * w) / n);
    c.vl(xx, top + 6, top + h - 3, R.wood[0]).vl(xx + 1, top + 6, top + h - 3, R.wood[2]);
    c.box(xx - 4, top + 9, 2, 3, R.yel);
  }
  semaver(c, sem, top - 20);
  tray(c, trayX, top - 8, trayN);
  return c;
}
/** tezgâh katmanında laminat üstün satırı (üstünde semaver + tepsi) */
const COUNTER_TOP = 30;
/** buhar: 5×12, `f` 0..3 (yükselen, kıvrılan, sönen kıvrım) */
export const HUB_STEAM_H = 12;
function steam(f: number): G {
  const c = new G(5, HUB_STEAM_H),
    pts: Pt[] = [
      [2, 11],
      [3, 10],
      [2, 8],
      [1, 7],
      [2, 5],
      [3, 4],
      [3, 2],
      [2, 1],
    ];
  pts.forEach(([x, y], i) => {
    const k = (i + f) % 4;
    if (k === 3) return;
    const dx = Math.round(Math.sin((i + f) * 0.9));
    c.dot(Math.max(0, Math.min(4, x + dx)), y - (f % 2), i < 3 ? '#ffffff' : i < 6 ? R.steel[2] : R.steel[1]);
  });
  return c;
}

// ---------------------------------------------------------------- loca dekoru (bg)
function plant(c: G, x: number, y: number) {
  const spots: Pt[] = [
    [-2, -6],
    [1, -10],
    [4, -12],
    [7, -9],
    [9, -5],
    [3, -6],
  ];
  for (const [dx, dy] of spots) c.box(x + 1 + dx, y + dy, 4, 6, R.leaf);
  c.box(x, y, 9, 8, R.red);
}
function sideTable(c: G, x: number, y: number) {
  c.box(x - 9, y - 16, 18, 3, R.wood);
  c.box(x - 1, y - 13, 3, 13, R.wood);
  c.box(x - 5, y - 1, 11, 2, R.wood);
  teaGlass(c, x - 5, y - 22);
  teaGlass(c, x + 2, y - 22);
}
function sofa(c: G, x: number, y: number, w: number) {
  c.box(x, y - 18, w, 10, R.sofa);
  c.box(x, y - 9, w, 7, R.sofa);
  c.hl(x + Math.floor(w / 2), x + Math.floor(w / 2), y - 8, R.sofa[0]);
  c.vl(x + Math.floor(w / 2), y - 16, y - 10, R.sofa[0]);
  c.box(x - 3, y - 13, 5, 11, R.sofa);
  c.box(x + w - 2, y - 13, 5, 11, R.sofa);
  c.box(x + 2, y - 2, 3, 2, R.wood);
  c.box(x + w - 5, y - 2, 3, 2, R.wood);
}
/** Bedo şarj yuvası (duvarda): ekran + yeşil LED; kablo zemine sarkar */
function dock(c: G, x: number, y: number) {
  c.box(x, y, 8, 12, R.metal);
  c.box(x + 2, y + 2, 4, 3, R.cyan);
  c.dot(x + 3, y + 7, R.green[2]).dot(x + 4, y + 7, R.green[2]);
}
function cable(c: G, x0: number, y0: number, x1: number, y1: number) {
  for (let t = 0; t <= 40; t++) {
    const u = t / 40;
    c.dot(
      Math.floor(x0 + (x1 - x0) * u),
      Math.floor(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 4),
      HUB_OUT,
    );
  }
}
function partition(c: G, x: number, y: number, w: number, h: number) {
  c.box(x, y, w, h, R.wall);
  for (let j = y + 2; j < y + h - 2; j++) if (j % 9 === 0) c.hl(x + 2, x + w - 3, j, R.wall[0]);
}

// ---------------------------------------------------------------- karakterler (40×34, yüz sağa, ayak tabanı (20,31))
export const HUB_CHAR_W = 40,
  HUB_CHAR_H = 34;
/** karakter karesinde ayak noktası (alt orta; atlas pivotu 0.5 / 0.912 ile aynı) */
export const HUB_CHAR_FOOT: Pt = [20, 31];
/** Murat karesinde tezgâh üst çizgisinin satırı: bunun altını tezgâh katmanı örter */
export const HUB_MURAT_COUNTER_ROW = 21;

const finish = (g: G, hover: boolean) => {
  g.ring(HUB_OUT);
  if (hover) g.ring(HUB_HOVER);
  return g;
};

/**
 * Murat Bey, tezgâh arkası pozu (koyu saç, şakakta kır, bıyık, lacivert ceket + beyaz önlük). Görünen kısım baş + gövde
 * üstü (satır 0..20). `pose`: 0 boşta, 1 boşta göz kırpar, 'p0'..'p3' demliği kaldırır → eğer (akış) → bardak dolar →
 * dolu bardak buharlı.
 */
function murat(pose: 0 | 1 | 'p0' | 'p1' | 'p2' | 'p3', hover: boolean): G {
  const g = new G(HUB_CHAR_W, HUB_CHAR_H),
    S = R.skin,
    J = R.navy,
    A = R.white;
  // bacaklar (tezgâh örter; siluet bütün kalsın)
  g.rect(15, 26, 4, 4, R.dark[1]).rect(20, 26, 4, 4, R.dark[1]);
  g.rect(15, 30, 5, 1, R.dark[0]).rect(20, 30, 5, 1, R.dark[0]);
  // arka kol
  g.rect(12, 16, 2, 9, J[0]).rect(12, 25, 2, 1, S[0]);
  // gövde: ceket
  g.rect(14, 15, 12, 11, J[1]);
  g.vl(14, 15, 25, J[2]).hl(14, 25, 15, J[2]).vl(25, 16, 25, J[0]);
  // gömlek yakası + önlük (askılı)
  g.hl(19, 22, 15, A[2]).dot(20, 16, A[1]).dot(21, 16, A[1]);
  g.rect(17, 18, 7, 8, A[1]).vl(17, 18, 25, A[2]).vl(23, 18, 25, A[0]).hl(17, 23, 18, A[2]);
  g.vl(18, 16, 17, A[1]).vl(22, 16, 17, A[1]);
  g.hl(18, 22, 21, A[0]); // önlük cebi çizgisi
  // boyun
  g.hl(19, 22, 14, S[0]);
  // baş
  g.rect(18, 6, 7, 8, S[1]);
  g.hl(19, 23, 13, S[0]).vl(24, 7, 12, S[0]).dot(25, 9, S[1]).dot(25, 10, S[0]); // burun
  g.hl(18, 20, 7, S[2]).vl(18, 7, 9, S[2]);
  // saç (D2), arka saç ve şakakta kır
  g.hl(17, 22, 3, HAIR.main).rect(16, 4, 8, 3, HAIR.main).rect(15, 5, 3, 7, HAIR.main);
  g.hl(24, 24, 5, HAIR.main).dot(24, 6, HAIR.dark);
  g.dot(18, 4, HAIR.shine).dot(19, 3, HAIR.shine).dot(20, 4, HAIR.shine);
  g.vl(15, 8, 11, HAIR.dark).dot(17, 7, '#a79fbd').dot(17, 8, '#a79fbd');
  // kulak
  g.dot(18, 9, S[0]).dot(18, 10, S[0]).dot(17, 9, S[1]).dot(17, 10, S[1]);
  // göz, kaş, bıyık, ağız
  g.hl(21, 23, 7, HAIR.main);
  if (pose === 1) g.hl(22, 23, 9, S[0]);
  else g.dot(22, 8, HAIR.dark).dot(22, 9, HAIR.dark).dot(23, 9, '#ffffff');
  g.hl(21, 24, 11, HAIR.main).dot(25, 11, HAIR.dark);
  g.dot(23, 12, S[0]);
  // ön kol
  const pour = typeof pose === 'string';
  if (!pour) {
    g.rect(25, 16, 2, 4, J[1]).vl(26, 16, 19, J[0]);
    g.rect(26, 19, 3, 2, S[1]).dot(28, 20, S[0]); // el tezgâhta
    return finish(g, hover);
  }
  const step = Number(pose[1]);
  // kol öne-yukarı: dirsek (27,18), el (30,15)
  g.rect(25, 16, 3, 3, J[1]).rect(27, 17, 2, 2, J[0]).rect(28, 16, 2, 2, J[1]);
  g.rect(29, 14, 2, 2, S[1]).dot(29, 14, S[2]);
  // demlik (kırmızı, beyaz kapak), eğim adımla
  const tilt = step === 1 || step === 2;
  const px = 30,
    py = tilt ? 11 : 9;
  if (!tilt) {
    g.rect(px + 1, py + 1, 5, 4, R.red[1])
      .hl(px + 1, px + 5, py + 1, R.red[2])
      .hl(px + 1, px + 5, py + 4, R.red[0]);
    g.hl(px + 2, px + 4, py, A[2]).dot(px + 3, py - 1, A[1]);
    g.dot(px + 6, py + 2, R.red[1]).dot(px + 7, py + 1, R.red[1]); // ağız yukarı
    g.dot(px, py + 2, R.red[0]).dot(px, py + 3, R.red[0]); // kulp
  } else {
    // eğik: gövde sağa yatık, ağız aşağı
    g.rect(px + 1, py, 5, 4, R.red[1])
      .hl(px + 1, px + 4, py, R.red[2])
      .hl(px + 2, px + 5, py + 3, R.red[0]);
    g.dot(px + 1, py - 1, A[2])
      .dot(px + 2, py - 1, A[2])
      .dot(px + 3, py - 2, A[1]);
    g.dot(px + 6, py + 3, R.red[1]).dot(px + 7, py + 4, R.red[0]); // ağız aşağı
    g.dot(px, py + 1, R.red[0]).dot(px, py + 2, R.red[0]);
    g.vl(36, py + 5, 16, R.tea[2]); // çay akışı
  }
  // bardak tezgâhta (taban satır 20), dolum adımla
  const fill = [0, 1, 2, 3][step];
  teaGlassTall(g, 35, 16, fill);
  if (step === 3) g.dot(36, 14, '#ffffff').dot(37, 12, R.steel[2]);
  return finish(g, hover);
}
/** Murat karesindeki ince belli bardak (3×5, taban satırı y+4); kontur `finish`'te */
function teaGlassTall(g: G, x: number, y: number, fill: number) {
  for (let j = 0; j < 4; j++) {
    const lit = 3 - j < fill + (fill ? 1 : 0) && j > 0;
    g.dot(x, y + j, lit ? R.tea[2] : R.steel[2]);
    g.dot(x + 1, y + j, lit ? R.tea[1] : R.steel[1]);
    g.dot(x + 2, y + j, lit ? R.tea[0] : R.steel[0]);
  }
  g.hl(x - 1, x + 3, y + 4, R.steel[1]); // tabak
}

/**
 * AI Ajan Bedo, insan ölçeğinde (sahnede kalabalık durmasın: Pınar'la aynı boy, boss karesi 56×56 değil). İnsan bedeni:
 * lacivert takım, mavi kurumsal kravat, yakada konuşma balonu rozeti; kafa açıkça makine: saçsız metal kafatası, panel
 * ek yeri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diski, halkalı boyun.
 * `pose`: 0/1 boşta (göz yarıkları tarar), 'w0'/'w1' el sallar (üstüne gelince), 'a' iki yarık gülümser (aktif).
 */
function bedo(pose: 0 | 1 | 'w0' | 'w1' | 'a', hover: boolean): G {
  const g = new G(HUB_CHAR_W, HUB_CHAR_H),
    B = R.bot,
    J = R.navy;
  // bacaklar + ayakkabı
  g.rect(15, 27, 4, 3, J[0]).rect(21, 27, 4, 3, J[0]);
  g.vl(15, 27, 29, J[1]).vl(21, 27, 29, J[1]);
  g.rect(15, 30, 5, 1, R.dark[1]).rect(21, 30, 5, 1, R.dark[1]);
  // arka kol (metal el)
  g.rect(12, 16, 2, 9, J[0]).rect(12, 25, 2, 2, B[0]);
  // gövde: takım
  g.rect(14, 15, 12, 12, J[1]);
  g.vl(14, 15, 26, J[2]).hl(14, 24, 15, J[2]).vl(25, 16, 26, J[0]).hl(15, 25, 26, J[0]);
  // gömlek V + kravat
  g.hl(18, 22, 15, R.white[2]).hl(19, 21, 16, R.white[1]).dot(20, 17, R.white[1]);
  g.dot(20, 16, '#2c3e66')
    .vl(20, 17, 22, '#5b8cff')
    .dot(19, 22, '#2c3e66')
    .dot(21, 22, '#2c3e66')
    .dot(20, 23, '#2c3e66');
  // yaka çizgileri
  g.dot(17, 16, J[0]).dot(18, 17, J[0]).dot(23, 16, J[0]).dot(22, 17, J[0]);
  // yakada konuşma balonu rozeti
  g.hl(22, 24, 19, '#4fd3ff').dot(22, 20, '#4fd3ff').dot(23, 19, '#bcd6f0');
  // halkalı boyun
  g.hl(18, 21, 13, B[0]).hl(18, 21, 14, B[1]).dot(18, 14, B[2]);
  // kafa: metal kafatası
  g.hl(16, 23, 2, B[1]).rect(15, 3, 10, 9, B[1]).hl(16, 23, 12, B[0]);
  g.hl(16, 21, 3, B[2]).vl(15, 4, 9, B[2]).dot(16, 4, B[2]);
  g.vl(24, 4, 11, B[0]).hl(16, 24, 11, B[0]);
  // panel ek yerleri
  g.vl(19, 2, 5, B[0]).hl(15, 18, 5, B[0]).dot(19, 3, '#4fd3ff');
  // koyu göz bandı (öne taşar) + camgöbeği yarıklar
  g.rect(18, 6, 8, 3, R.dark[1]).dot(26, 7, R.dark[1]);
  const scan = pose === 1 ? -1 : 0;
  if (pose === 'a') {
    g.dots('#4fd3ff', [
      [20, 7],
      [21, 6],
      [22, 7],
      [23, 7],
      [24, 6],
      [25, 7],
    ]);
  } else {
    const bright = pose === 'w0' || pose === 'w1' ? '#bcd6f0' : '#4fd3ff';
    g.hl(20 + scan, 21 + scan, 7, bright).hl(23 + scan, 24 + scan, 7, bright);
  }
  // kulak diski
  g.rect(15, 7, 3, 3, B[0]).dot(16, 8, '#4fd3ff');
  // hoparlör ızgarası ağız
  g.dots(R.dark[1], [
    [20, 10],
    [22, 10],
    [24, 10],
  ]).dots(B[0], [
    [21, 10],
    [23, 10],
  ]);
  // ön kol
  if (pose === 'w0' || pose === 'w1') {
    const t = pose === 'w1' ? 1 : 0;
    g.rect(25, 15, 2, 3, J[1]).rect(26, 11, 2, 5, J[1]).vl(27, 11, 15, J[0]);
    g.rect(26 + t, 7, 3, 4, B[1]).dot(26 + t, 7, B[2]);
    g.dot(26 + t, 6, B[1]).dot(28 + t, 6, B[1]); // parmaklar açık
    g.dot(29 + t, 9, B[1]); // başparmak
  } else {
    g.rect(25, 16, 2, 9, J[1]).vl(26, 16, 24, J[0]).rect(25, 25, 2, 2, B[1]);
  }
  return finish(g, hover);
}

/**
 * Sensei Timur kanepede oturur (ak saç + tepede topuz, uzun ak sakal, bej ceket), elinde ince belli bardak.
 * `pose`: 0/1 boşta (bardaktan buhar), 's0' bardağı kaldırır, 's1' yudumlar (gözler kapalı).
 */
function timur(pose: 0 | 1 | 's0' | 's1', hover: boolean): G {
  const g = new G(HUB_CHAR_W, HUB_CHAR_H),
    S = R.skin,
    C = R.beige,
    W = R.snow;
  // bacaklar: uyluk yatay (oturuş), baldır aşağı, ayakkabı
  g.rect(17, 20, 9, 3, R.dark[2]).hl(17, 25, 20, '#5c6270');
  g.rect(23, 23, 3, 7, R.dark[2]).vl(23, 23, 29, '#5c6270');
  g.rect(23, 30, 5, 1, R.dark[0]);
  // arka kol (dizde)
  g.rect(14, 13, 2, 7, C[0]).rect(15, 20, 2, 1, S[0]);
  // gövde: bej ceket
  g.rect(15, 11, 9, 10, C[1]).vl(15, 11, 20, C[2]).hl(15, 22, 11, C[2]).vl(23, 12, 20, C[0]);
  g.vl(20, 14, 20, C[0]); // ceket önü
  // baş
  g.rect(17, 3, 7, 7, S[1]).vl(23, 4, 8, S[0]).dot(24, 6, S[1]);
  g.hl(18, 20, 4, S[2]);
  // ak saç (arka) + topuz
  g.rect(15, 2, 5, 7, W[1]).hl(16, 22, 2, W[1]).hl(17, 21, 1, W[2]).vl(15, 4, 8, W[0]);
  g.rect(18, -1, 2, 2, W[2]).dot(18, 0, W[1]);
  g.dot(17, 6, S[0]); // kulak
  // gözler, ak kaş
  const closed = pose === 's1';
  g.hl(20, 22, 4, W[2]);
  if (closed) g.hl(21, 22, 6, S[0]);
  else g.dot(21, 5, HAIR.dark).dot(21, 6, HAIR.dark);
  // uzun ak sakal (göğse iner)
  g.rect(19, 7, 5, 4, W[1]).rect(19, 11, 4, 2, W[1]).rect(20, 13, 2, 2, W[0]).dot(20, 15, W[0]);
  g.dot(19, 7, W[2]).dot(20, 8, W[2]).dot(23, 8, W[0]).dot(22, 11, W[0]);
  g.hl(21, 23, 7, W[2]); // bıyık
  // ön kol + bardak
  if (pose === 's0' || pose === 's1') {
    const up = pose === 's1' ? 2 : 0;
    g.rect(23, 12, 2, 4, C[1])
      .rect(24, 10 - up, 2, 3, C[1])
      .vl(25, 10 - up, 13, C[0]);
    g.rect(24, 8 - up, 2, 2, S[1]);
    glassSmall(g, 25, 5 - up);
  } else {
    g.rect(23, 12, 2, 5, C[1]).vl(24, 12, 16, C[0]);
    g.rect(24, 17, 3, 2, C[1]).rect(27, 17, 1, 2, S[1]);
    glassSmall(g, 27, 13);
    if (pose === 1) g.dot(28, 11, '#ffffff').dot(29, 9, R.steel[2]);
    else g.dot(29, 11, R.steel[2]);
  }
  return finish(g, hover);
}
function glassSmall(g: G, x: number, y: number) {
  g.dot(x, y, R.steel[2]).dot(x + 2, y, R.steel[1]);
  g.dot(x, y + 1, R.tea[2])
    .dot(x + 1, y + 1, R.tea[1])
    .dot(x + 2, y + 1, R.tea[0]);
  g.dot(x + 1, y + 2, R.tea[1])
    .dot(x, y + 3, R.tea[1])
    .dot(x + 1, y + 3, R.tea[1])
    .dot(x + 2, y + 3, R.tea[0]);
  g.dot(x + 1, y, R.steel[2]);
}

// ---------------------------------------------------------------- düzen (Engineer API)
export type HubForm = 'pc' | 'phone';
export const HUB_STATIONS = ['ozluk', 'pano', 'sicil', 'murat', 'bedo', 'timur', 'elevator'] as const;
export type HubStationId = (typeof HUB_STATIONS)[number];
export interface HubAnim {
  /** kare adları (`hubRoomPixels`), sırayla */
  frames: string[];
  fps: number;
  /** false: bir kez oynar, son karede durur */
  loop: boolean;
}
/**
 * Etkileşimli istasyon. Bütün koordinatlar sanat pikselinde, tuvalin sol üstünden; ekrana `ofs + p * k` (k tam sayı).
 * - `at`: kare sol üstü (çizim). `flip`: yatay ayna (kare yine `at`'tan başlar).
 * - `box`: görünen sanatın sınırı = dokunma kutusunun çekirdeği (≥ 44 pt'ye Engineer büyütür) ve vurgu alanı.
 * - `tag`: etiketin üst-orta noktası (nesnenin altında). Asansörde = çıkış düğmesinin üst-ortası.
 * - `bubble`: konuşma balonu kuyruğunun ucu (başın üstü). `spark`: tıklanabilirlik parıltısının merkezi (sağ üst).
 * - `depth`: çizim sırası (büyük önde). Zemindeki karakterler için `hubFloorDepth(ayakY)`.
 * - `idle` / `hover` (üstüne gelince ya da klavye odağı) / `active` (basılı, eylem açılırken) kareleri.
 */
export interface HubStation {
  id: HubStationId;
  at: Pt;
  size: Pt;
  flip: boolean;
  box: Rect;
  tag: Pt;
  bubble: Pt;
  spark: Pt;
  depth: number;
  idle: HubAnim;
  hover: HubAnim;
  active: HubAnim;
}
/** Hareketsiz ya da kendi kendine dönen katman (bg, cam, saat, tezgâh, buhar). */
export interface HubLayer {
  id: string;
  at: Pt;
  anim: HubAnim;
  depth: number;
}
export interface HubLayout {
  form: HubForm;
  /** tuval (piksel) */
  size: Pt;
  /** üst güvenli şerit (başlık + Ana menü buraya biner; sahnede etkileşimli bir şey yok) */
  safeTop: number;
  /** derinlik sırasıyla çizilecek katmanlar (istasyonlarla birlikte `depth`e göre sırala) */
  layers: HubLayer[];
  stations: Record<HubStationId, HubStation>;
  /** kahraman ayak noktası (atlas karakteri, sağa dönük) */
  hero: Pt;
  /** ziyaretçi ayak noktası (kahramana dönük: `flip`) */
  visitor: Pt;
}
/** Zemindeki karakter derinliği (kahraman, ziyaretçi, Timur, Bedo): ayak y'si, katmanların hepsinin önünde. */
export const hubFloorDepth = (footY: number) => 100 + footY;

const A = (frames: string[], fps: number, loop = true): HubAnim => ({ frames, fps, loop });
const seq = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}_${i}`);

interface FormSpec {
  W: number;
  H: number;
  wall: number;
  tile: number;
  safeTop: number;
  glass: { id: string; x: number; y: number; w: number; h: number; seed: number; mull: number[] }[];
  clock: { x: number; y: number; r: number };
  elevator: { x: number; y: number; w: number; h: number };
  ozluk: Pt;
  pano: Pt;
  sicil: Pt;
  counter: { x: number; y: number; w: number; h: number; sem: number; trayX: number; trayN: number };
  murat: Pt; // ayak
  timur: Pt; // ayak (kanepe önü)
  bedo: Pt; // ayak
  sofa: { x: number; y: number; w: number };
  table?: Pt;
  plant?: Pt;
  dock: { x: number; y: number; to: Pt };
  partition?: Rect;
  hero: Pt;
  visitor: Pt;
}

const SPEC: Record<HubForm, FormSpec> = {
  pc: {
    W: 320,
    H: 180,
    wall: 118,
    tile: 96,
    safeTop: 0,
    glass: [{ id: 'city', x: 104, y: 8, w: 208, h: 74, seed: 11, mull: [68, 138] }],
    clock: { x: 76, y: 98, r: 6 },
    elevator: { x: 10, y: 46, w: 34, h: 72 },
    ozluk: [59, 16],
    pano: [61, 52],
    sicil: [214, 78],
    counter: { x: 100, y: 90, w: 104, h: 28, sem: 8, trayX: 74, trayN: 5 },
    murat: [150, 90 - HUB_MURAT_COUNTER_ROW + HUB_CHAR_FOOT[1]],
    timur: [244, 153],
    bedo: [296, 172],
    sofa: { x: 226, y: 152, w: 38 },
    table: [210, 174],
    plant: [244, 114],
    dock: { x: 306, y: 104, to: [298, 140] },
    partition: [56, 8, 40, 110],
    hero: [150, 168],
    visitor: [182, 164],
  },
  phone: {
    W: 130,
    H: 282,
    wall: 120,
    tile: 92,
    safeTop: 24,
    glass: [
      { id: 'cityl', x: 4, y: 28, w: 34, h: 58, seed: 9, mull: [16] },
      { id: 'cityr', x: 92, y: 28, w: 34, h: 58, seed: 13, mull: [16] },
    ],
    clock: { x: 65, y: 35, r: 5 },
    elevator: { x: 50, y: 54, w: 30, h: 66 },
    pano: [4, 90],
    ozluk: [92, 90],
    sicil: [106, 132],
    counter: { x: 0, y: 152, w: 58, h: 28, sem: 2, trayX: 49, trayN: 2 },
    murat: [28, 152 - HUB_MURAT_COUNTER_ROW + HUB_CHAR_FOOT[1]],
    timur: [30, 261],
    bedo: [100, 266],
    sofa: { x: 10, y: 260, w: 40 },
    dock: { x: 120, y: 190, to: [106, 218] },
    hero: [46, 216],
    visitor: [84, 206],
  },
};

const charAt = (foot: Pt): Pt => [foot[0] - HUB_CHAR_FOOT[0], foot[1] - HUB_CHAR_FOOT[1]];
/** karedeki görünen kutuyu (saydam olmayan) sahne koordinatına taşı */
function visBox(g: Grid, at: Pt, flip = false, maxRow = Infinity): Rect {
  let x0 = g.w,
    y0 = g.h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < Math.min(g.h, maxRow); y++)
    for (let x = 0; x < g.w; x++)
      if (g.px[y * g.w + x]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const fx0 = flip ? g.w - 1 - x1 : x0;
  return [at[0] + fx0, at[1] + y0, x1 - x0 + 1, y1 - y0 + 1];
}

// ---------------------------------------------------------------- kareler
const BUILD: Record<string, () => G> = {};
// ortak (iki formda aynı boy)
BUILD.hub_ozluk_0 = () => ozluk(0);
BUILD.hub_ozluk_hover_0 = () => {
  const g = ozluk(1);
  dashed(g, 0);
  return g;
};
BUILD.hub_ozluk_hover_1 = () => {
  const g = ozluk(0);
  dashed(g, 1);
  return g;
};
BUILD.hub_ozluk_active_0 = () => {
  const g = ozluk(2);
  dashed(g, 0);
  return g;
};
BUILD.hub_pano_0 = () => pano(0);
BUILD.hub_pano_1 = () => pano(1);
BUILD.hub_pano_hover_0 = () => {
  const g = pano(1);
  dashed(g, 0);
  return g;
};
BUILD.hub_pano_hover_1 = () => {
  const g = pano(0);
  dashed(g, 1);
  return g;
};
BUILD.hub_pano_active_0 = () => {
  const g = pano(2);
  dashed(g, 0);
  return g;
};
BUILD.hub_sicil_0 = () => sicil(0);
BUILD.hub_sicil_hover_0 = () => {
  const g = sicil(1);
  dashed(g, 0);
  return g;
};
BUILD.hub_sicil_hover_1 = () => {
  const g = sicil(2);
  dashed(g, 1);
  return g;
};
BUILD.hub_sicil_active_0 = () => {
  const g = sicil(3);
  dashed(g, 0);
  return g;
};
BUILD.hub_murat_0 = () => murat(0, false);
BUILD.hub_murat_1 = () => murat(1, false);
for (let i = 0; i < 4; i++) BUILD[`hub_murat_hover_${i}`] = () => murat(`p${i}` as 'p0', true);
BUILD.hub_murat_active_0 = () => murat('p3', true);
BUILD.hub_bedo_0 = () => bedo(0, false);
BUILD.hub_bedo_1 = () => bedo(1, false);
BUILD.hub_bedo_hover_0 = () => bedo('w0', true);
BUILD.hub_bedo_hover_1 = () => bedo('w1', true);
BUILD.hub_bedo_active_0 = () => bedo('a', true);
BUILD.hub_timur_0 = () => timur(0, false);
BUILD.hub_timur_1 = () => timur(1, false);
BUILD.hub_timur_hover_0 = () => timur('s0', true);
BUILD.hub_timur_hover_1 = () => timur('s1', true);
BUILD.hub_timur_active_0 = () => timur('s1', true);
for (let i = 0; i < 4; i++) BUILD[`hub_steam_${i}`] = () => steam(i);

// forma özgü
for (const form of ['pc', 'phone'] as HubForm[]) {
  const s = SPEC[form],
    p = `hub_${form}`;
  BUILD[`${p}_bg_0`] = () => bg(form);
  for (const gl of s.glass)
    for (let f = 0; f < 4; f++)
      BUILD[`${p}_${gl.id}_${f}`] = () => cityGlass(gl.w, gl.h, gl.seed, gl.mull, f);
  for (let f = 0; f < 12; f++) BUILD[`${p}_clock_${f}`] = () => clock(s.clock.r, f);
  const e = s.elevator;
  BUILD[`${p}_elevator_0`] = () => elevator(e.w, e.h, 0, true);
  BUILD[`${p}_elevator_1`] = () => elevator(e.w, e.h, 0, false);
  BUILD[`${p}_elevator_hover_0`] = () => {
    const g = elevator(e.w, e.h, 1, true);
    dashed(g, 0);
    return g;
  };
  BUILD[`${p}_elevator_hover_1`] = () => {
    const g = elevator(e.w, e.h, 2, false);
    dashed(g, 1);
    return g;
  };
  BUILD[`${p}_elevator_active_0`] = () => {
    const g = elevator(e.w, e.h, 5, true);
    dashed(g, 0);
    return g;
  };
  const c = s.counter;
  BUILD[`${p}_counter_0`] = () => counterLayer(c.w, c.h, c.sem, c.trayX, c.trayN);
}

/** Arka plan: oda, cam çerçevesi (cam içi = şehir kare 0), bölme duvar, loca dekoru, gölgeler. */
function bg(form: HubForm): G {
  const s = SPEC[form],
    c = new G(s.W, s.H);
  room(c, s.wall, s.tile);
  for (const gl of s.glass) {
    windowFrame(c, gl.x, gl.y, gl.w, gl.h);
    c.blit(cityGlass(gl.w, gl.h, gl.seed, gl.mull, 0), gl.x, gl.y);
  }
  if (s.partition) partition(c, ...s.partition);
  // raf (yalnız telefonda saatin altında yer yok; PC'de bölme duvarda yok): tezgâh dibi ve dolap gölgesi
  shadow(c, s.counter.x + Math.floor(s.counter.w / 2), s.counter.y + s.counter.h + 1, s.counter.w);
  shadow(c, s.sicil[0] + 10, s.sicil[1] + 41, 22);
  shadow(c, s.elevator.x + Math.floor(s.elevator.w / 2), s.elevator.y + s.elevator.h + 1, s.elevator.w + 8);
  dock(c, s.dock.x, s.dock.y);
  cable(c, s.dock.x, s.dock.y + 8, s.dock.to[0], s.dock.to[1]);
  if (s.plant) plant(c, ...s.plant);
  shadow(c, s.sofa.x + Math.floor(s.sofa.w / 2), s.sofa.y, s.sofa.w + 6);
  sofa(c, s.sofa.x, s.sofa.y, s.sofa.w);
  if (s.table) {
    shadow(c, s.table[0], s.table[1], 14);
    sideTable(c, ...s.table);
  }
  return c;
}

const CACHE = new Map<string, Grid>();
/** Kare pikselleri (`#rrggbb`, boş = null). */
export function hubRoomPixels(name: string): Grid | null {
  if (!BUILD[name]) return null;
  let g = CACHE.get(name);
  if (!g) CACHE.set(name, (g = BUILD[name]()));
  return g;
}
/** Bütün kare adları. */
export const HUB_ROOM_FRAMES: string[] = Object.keys(BUILD);

function layout(form: HubForm): HubLayout {
  const s = SPEC[form],
    p = `hub_${form}`;
  const obj = (
    id: HubStationId,
    at: Pt,
    idle: HubAnim,
    hover: HubAnim,
    active: HubAnim,
    depth: number,
    tagGap = 2,
  ): HubStation => {
    const g = hubRoomPixels(idle.frames[0])!,
      box = visBox(g, at);
    return {
      id,
      at,
      size: [g.w, g.h],
      flip: false,
      box,
      tag: [box[0] + Math.floor(box[2] / 2), box[1] + box[3] + tagGap],
      bubble: [box[0] + Math.floor(box[2] / 2), box[1] - 1],
      spark: [box[0] + box[2] - 2, box[1] + 1],
      depth,
      idle,
      hover,
      active,
    };
  };
  const person = (
    id: HubStationId,
    foot: Pt,
    flip: boolean,
    idle: HubAnim,
    hover: HubAnim,
    active: HubAnim,
    depth: number,
    maxRow = Infinity,
  ): HubStation => {
    const at = charAt(foot),
      g = hubRoomPixels(idle.frames[0])!,
      box = visBox(g, at, flip, maxRow);
    const headX = box[0] + Math.floor(box[2] / 2);
    return {
      id,
      at,
      size: [g.w, g.h],
      flip,
      box,
      tag: [headX, Math.max(box[1] + box[3], foot[1] - 1) + 2],
      bubble: [headX, box[1] - 2],
      spark: [box[0] + box[2] - 1, box[1] + 1],
      depth,
      idle,
      hover,
      active,
    };
  };
  const off = (xy: Pt): Pt => [xy[0] - M, xy[1] - M];
  const e = s.elevator,
    elevAt: Pt = [e.x - 3 - M, e.y - 10 - M];
  const st: Record<HubStationId, HubStation> = {
    ozluk: obj(
      'ozluk',
      off(s.ozluk),
      A(['hub_ozluk_0'], 1),
      A(seq('hub_ozluk_hover', 2), 4),
      A(['hub_ozluk_active_0'], 1, false),
      30,
    ),
    pano: obj(
      'pano',
      off(s.pano),
      A(seq('hub_pano', 2), 1),
      A(seq('hub_pano_hover', 2), 4),
      A(['hub_pano_active_0'], 1, false),
      30,
    ),
    sicil: obj(
      'sicil',
      off([s.sicil[0], s.sicil[1] - 4]),
      A(['hub_sicil_0'], 1),
      A(seq('hub_sicil_hover', 2), 6, false),
      A(['hub_sicil_active_0'], 1, false),
      30,
    ),
    elevator: obj(
      'elevator',
      elevAt,
      A(seq(`${p}_elevator`, 2), 1),
      A(seq(`${p}_elevator_hover`, 2), 4),
      A([`${p}_elevator_active_0`], 1, false),
      30,
      3,
    ),
    murat: person(
      'murat',
      s.murat,
      false,
      A(['hub_murat_0', 'hub_murat_0', 'hub_murat_0', 'hub_murat_1'], 2),
      A(seq('hub_murat_hover', 4), 6, false),
      A(['hub_murat_active_0'], 1, false),
      40,
      HUB_MURAT_COUNTER_ROW,
    ),
    timur: person(
      'timur',
      s.timur,
      false,
      A(seq('hub_timur', 2), 1),
      A(seq('hub_timur_hover', 2), 2),
      A(['hub_timur_active_0'], 1, false),
      hubFloorDepth(s.timur[1]),
    ),
    bedo: person(
      'bedo',
      s.bedo,
      true,
      A(seq('hub_bedo', 2), 1),
      A(seq('hub_bedo_hover', 2), 4),
      A(['hub_bedo_active_0'], 1, false),
      hubFloorDepth(s.bedo[1]),
    ),
  };
  // Murat: etiket tezgâhın altında (tezgâh önü), dokunma kutusu baş + gövde + tezgâhın Murat önündeki kısmı
  const m = st.murat;
  m.box = [m.box[0], m.box[1], m.box[2], s.counter.y + s.counter.h - m.box[1]];
  m.tag = [m.box[0] + Math.floor(m.box[2] / 2), s.counter.y + s.counter.h + 2];
  // asansör: etiket = çıkış düğmesi, kapıların altında
  st.elevator.tag = [e.x + Math.floor(e.w / 2), e.y + e.h + 3];

  const c = s.counter,
    cAt: Pt = [c.x, c.y - COUNTER_TOP];
  const layers: HubLayer[] = [
    { id: 'bg', at: [0, 0], anim: A([`${p}_bg_0`], 1), depth: 0 },
    ...s.glass.map((gl) => ({
      id: gl.id,
      at: [gl.x, gl.y] as Pt,
      anim: A(seq(`${p}_${gl.id}`, 4), 2),
      depth: 1,
    })),
    {
      id: 'clock',
      at: [s.clock.x - s.clock.r - 1, s.clock.y - s.clock.r - 1],
      anim: A(seq(`${p}_clock`, 12), 1),
      depth: 2,
    },
    { id: 'counter', at: cAt, anim: A([`${p}_counter_0`], 1), depth: 50 },
    // buhar demlik kapağından yükselir (kapak tezgâh katmanında y 2)
    {
      id: 'steam',
      at: [c.x + c.sem + 5, cAt[1] + 2 - HUB_STEAM_H],
      anim: A(seq('hub_steam', 4), 6),
      depth: 51,
    },
  ];
  return {
    form,
    size: [s.W, s.H],
    safeTop: s.safeTop,
    layers,
    stations: st,
    hero: s.hero,
    visitor: s.visitor,
  };
}

/** İki formun düzeni (Engineer API). */
export const HUB_LAYOUT: Record<HubForm, HubLayout> = { pc: layout('pc'), phone: layout('phone') };

/**
 * Önizleme ve test için: formun tamamını tek ızgarada birleştirir (her katmanın ilk karesi ya da `state`teki istasyon
 * hâli; `extra` ile kahraman gibi atlas kareleri ayak noktasına eklenir).
 */
export function hubRoomCompose(
  form: HubForm,
  state: Partial<Record<HubStationId, 'idle' | 'hover' | 'active'>> = {},
  extra: { grid: Grid; foot: Pt; flip?: boolean; anchor?: Pt }[] = [],
  frame = 0,
): Grid {
  const L = HUB_LAYOUT[form],
    out = new G(L.size[0], L.size[1]);
  type Item = { depth: number; draw: () => void };
  const items: Item[] = [];
  for (const l of L.layers)
    items.push({
      depth: l.depth,
      draw: () => out.blit(hubRoomPixels(l.anim.frames[frame % l.anim.frames.length])!, l.at[0], l.at[1]),
    });
  for (const id of HUB_STATIONS) {
    const s = L.stations[id],
      a = s[state[id] ?? 'idle'],
      f = a.loop ? a.frames[frame % a.frames.length] : a.frames[Math.min(frame, a.frames.length - 1)];
    items.push({ depth: s.depth, draw: () => out.blit(hubRoomPixels(f)!, s.at[0], s.at[1], s.flip) });
  }
  for (const e of extra) {
    const an = e.anchor ?? HUB_CHAR_FOOT;
    items.push({
      depth: hubFloorDepth(e.foot[1]),
      draw: () => out.blit(e.grid, e.foot[0] - an[0], e.foot[1] - an[1], e.flip),
    });
  }
  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();
  return out;
}
