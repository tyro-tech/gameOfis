/**
 * Kapak resmi (key art): Ataşehir'de sabah 05:40, plaza kulesi, 24. kat "Kartal Yuvası" yanıyor.
 * Saf canvas çizimi, içe aktarma yok: başlık ekranı (CanvasTexture) ve ikon aracı (tools/make-icons.mjs,
 * esbuild ile tarayıcıya gömülür) aynı kodu kullanır. Koordinatlar 1× piksel; ölçek çağıranın işi
 * (tam sayı, yumuşatma kapalı). Dış çizgi #15171c, ışık sol üstten (ay sol üstte).
 *
 * Genişlik değişkendir (en az KA_MIN_W): kompozisyon ortadan kurulur, ufuk çizgisi iki yana uzar.
 * Kahramanlar ve zombiler sprite'tır (atlas), burada yalnızca yerleri (`keyArtLayout`) verilir.
 */
export const KA_H = 140;
export const KA_MIN_W = 200;
/** kahramanların ayak çizgisi (sprite çerçevesinin alt kenarı) */
export const KA_FEET = 129;
const OUT = '#15171c';

type G = CanvasRenderingContext2D;

/** Park–Miller; aynı genişlik = aynı resim. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface KaWindow {
  x: number;
  y: number;
  w: number;
  c: string;
  /** 24. kat (hep en son yanar) */
  k24: boolean;
}
export interface KeyArtLayout {
  w: number;
  c: number;
  /** ana kule: ön yüz x0..fx, yan yüz fx+1..x1 */
  tower: { x0: number; fx: number; x1: number };
  /** kırmızı uçak ikaz lambası */
  beacon: { x: number; y: number };
  /** yanma sırasındaki pencereler; son sıra 24. kat */
  windows: KaWindow[];
  heroes: { x: number; feet: number; flip: boolean }[];
  zombies: { x: number; feet: number; flip: boolean; far: boolean }[];
}

/** 24. kat tabelasının üst kenarı: başlık ekranı bunun her zaman görünmesini sağlar */
export const KA_SIGN_Y = 30;
/** anten ucu */
export const KA_TOP_Y = 1;
const FLOOR0 = 104; // lobi tavanı; kat f, y = FLOOR0 - 3f
const FLOORS = 29;
const K24 = 24;

export function keyArtLayout(width: number): KeyArtLayout {
  const w = Math.max(KA_MIN_W, Math.round(width)),
    c = Math.floor(w / 2);
  const x0 = c + 38,
    fx = c + 65,
    x1 = c + 72;
  const r = rng(2424),
    lit: KaWindow[] = [],
    row24: KaWindow[] = [];
  for (let f = 1; f <= FLOORS; f++) {
    const y = FLOOR0 - 3 * f + 1;
    for (let i = 0; i < 7; i++) {
      const x = x0 + 1 + 4 * i;
      if (f === K24) row24.push({ x, y, w: 3, c: i % 2 ? '#fff1a8' : '#ffd84d', k24: true });
      else if (r() < (f > 20 ? 0.22 : 0.3))
        lit.push({ x, y, w: 3, c: r() < 0.82 ? '#8fb8ff' : '#ffd9a0', k24: false });
    }
    // yan yüz: tek pencere, daha sönük
    if (f === K24) row24.push({ x: fx + 2, y, w: 4, c: '#e6b422', k24: true });
    else if (r() < 0.18) lit.push({ x: fx + 2, y, w: 4, c: '#5d7bb8', k24: false });
  }
  // yanma sırası karışık; 24. kat en son
  for (let i = lit.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [lit[i], lit[j]] = [lit[j], lit[i]];
  }
  return {
    w,
    c,
    tower: { x0, fx, x1 },
    beacon: { x: x0 + 4, y: 0 },
    windows: [...lit, ...row24],
    // sırt sırta dört kahraman: soldakiler sola, sağdakiler sağa bakar (zombiler iki yandan)
    heroes: [-45, -15, 15, 45].map((dx) => ({ x: c + dx, feet: KA_FEET, flip: dx < 0 })),
    zombies: [
      { x: c - 96, feet: 123, flip: false, far: true },
      { x: c - 78, feet: 127, flip: false, far: false },
      { x: c + 80, feet: 127, flip: true, far: false },
      { x: c + 98, feet: 123, flip: true, far: true },
    ],
  };
}

// --- gökyüzü: üstten ufka koyu mor → turuncu, bant geçişleri damalı ---
const SKY: [string, number][] = [
  ['#120f22', 0],
  ['#171329', 12],
  ['#1e1832', 23],
  ['#271e3f', 33],
  ['#33234b', 42],
  ['#442955', 51],
  ['#5c305e', 59],
  ['#7b3a63', 67],
  ['#a04866', 74],
  ['#c65a63', 81],
  ['#e2775e', 88],
  ['#f2985f', 95],
  ['#f8b96a', 102],
];
export const KA_SKY_TOP = SKY[0][0];

function sky(g: G, w: number) {
  for (let b = 0; b < SKY.length; b++) {
    const [col, y0] = SKY[b],
      y1 = b + 1 < SKY.length ? SKY[b + 1][1] : 114;
    g.fillStyle = col;
    g.fillRect(0, y0, w, y1 - y0);
    if (b + 1 < SKY.length) {
      // bir sonraki bandın rengi bu bandın son satırına damalı sızar
      g.fillStyle = SKY[b + 1][0];
      for (let x = (y1 - 1) & 1; x < w; x += 2) g.fillRect(x, y1 - 1, 1, 1);
      g.fillStyle = col;
      for (let x = y1 & 1; x < w; x += 2) g.fillRect(x, y1, 1, 1);
    }
  }
}

function stars(g: G, w: number, c: number) {
  const r = rng(77 + w);
  const n = Math.round(w / 5);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * w),
      y = 2 + Math.floor(r() * r() * 54);
    if (Math.abs(x - (c - 70)) < 9 && Math.abs(y - 24) < 9) continue; // ayın üstü
    g.fillStyle = r() < 0.25 ? '#f4efe6' : r() < 0.5 ? '#a79fbd' : '#5f5880';
    g.fillRect(x, y, 1, 1);
    if (r() < 0.06) {
      // parlak yıldız: artı
      g.fillStyle = '#5f5880';
      g.fillRect(x - 1, y, 1, 1);
      g.fillRect(x + 1, y, 1, 1);
      g.fillRect(x, y - 1, 1, 1);
      g.fillRect(x, y + 1, 1, 1);
    }
  }
}

function moon(g: G, mx: number, my: number) {
  for (let y = -6; y <= 6; y++)
    for (let x = -6; x <= 6; x++) {
      const d = x * x + y * y,
        e = (x - 3) * (x - 3) + (y + 2) * (y + 2);
      if (d <= 30 && e > 22) {
        g.fillStyle = d > 20 ? '#d9cfc0' : '#f4efe6';
        g.fillRect(mx + x, my + y, 1, 1);
      }
    }
}

/** Uzak ve yakın siluet sıraları (ana kulenin arkası dahil; kule üstüne çizilir). */
function skyline(g: G, w: number) {
  const far = rng(311 + w);
  for (let x = -4; x < w;) {
    const bw = 6 + Math.floor(far() * 11),
      top = 86 + Math.floor(far() * 20);
    g.fillStyle = '#4a2f59';
    g.fillRect(x, top, bw, 114 - top);
    g.fillStyle = '#5a3a66';
    g.fillRect(x, top, 1, 114 - top);
    if (far() < 0.3) {
      // çatı direği
      g.fillStyle = '#4a2f59';
      g.fillRect(x + (bw >> 1), top - 3, 1, 3);
    }
    g.fillStyle = '#8a5a7c';
    for (let yy = top + 3; yy < 110; yy += 4)
      for (let xx = x + 2; xx < x + bw - 1; xx += 3) if (far() < 0.12) g.fillRect(xx, yy, 1, 1);
    x += bw + Math.floor(far() * 3);
  }
  const near = rng(911 + w);
  for (let x = -6; x < w;) {
    const bw = 10 + Math.floor(near() * 14),
      top = 76 + Math.floor(near() * 26);
    if (near() < 0.3) {
      x += bw; // boşluk: ufuk görünsün
      continue;
    }
    g.fillStyle = '#251d37';
    g.fillRect(x, top, bw, 114 - top);
    g.fillStyle = '#31284a';
    g.fillRect(x, top, 1, 114 - top);
    g.fillRect(x, top, bw, 1);
    for (let yy = top + 3; yy < 110; yy += 3)
      for (let xx = x + 2; xx < x + bw - 1; xx += 3) {
        const v = near();
        if (v < 0.07) {
          g.fillStyle = v < 0.012 ? '#ffd9a0' : '#6f8fd0';
          g.fillRect(xx, yy, 2, 1);
        }
      }
    x += bw + 1 + Math.floor(near() * 4);
  }
}

/** Orta plandaki iki cam kule (ana kulenin kardeşleri): eğik çatı, cam yansıması. */
function sideTower(g: G, x0: number, x1: number, top: number, slopeLeft: boolean, seed: number) {
  const r = rng(seed),
    w = x1 - x0 + 1;
  for (let x = x0; x <= x1; x++) {
    const t = slopeLeft ? top + Math.floor((x - x0) / 3) : top + Math.floor((x1 - x) / 3);
    g.fillStyle = OUT;
    g.fillRect(x, t - 1, 1, 1);
    g.fillStyle = '#222a44';
    g.fillRect(x, t, 1, 112 - t);
  }
  g.fillStyle = OUT;
  g.fillRect(x0 - 1, top, 1, 112 - top);
  g.fillRect(x1 + 1, top, 1, 112 - top);
  g.fillStyle = '#3a4870';
  g.fillRect(x0, top + 2, 1, 110 - top);
  for (let y = top + 8; y < 108; y += 3) {
    g.fillStyle = '#1a2036';
    g.fillRect(x0 + 1, y, w - 1, 1);
    for (let x = x0 + 2; x < x1; x += 3) {
      const v = r();
      g.fillStyle = v < 0.1 ? '#7f9fe0' : v < 0.13 ? '#ffd9a0' : '#2b3556';
      g.fillRect(x, y + 1, 2, 1);
    }
  }
}

function digit(g: G, d: string, x: number, y: number) {
  const M: Record<string, string> = { '2': '111001111100111', '4': '101101111001001' };
  const m = M[d];
  for (let i = 0; i < 15; i++) if (m[i] === '1') g.fillRect(x + (i % 3), y + Math.floor(i / 3), 1, 1);
}

/** Ana kule: cam ön yüz (sol üstten ışık), gölgeli yan yüz, eğik tepe, anten, kartal amblemi, lobi. */
function tower(g: G, L: KeyArtLayout) {
  const { x0, fx, x1 } = L.tower;
  const topAt = (x: number) => 6 + Math.floor((x - x0) / 4); // ön yüz üst kenarı sağa doğru alçalır
  // gövde
  for (let x = x0; x <= x1; x++) {
    const t = x <= fx ? topAt(x) : topAt(fx) + Math.floor((x - fx) / 3);
    g.fillStyle = OUT;
    g.fillRect(x, t - 1, 1, 1);
    g.fillStyle = x <= fx ? '#27304c' : '#161b2b';
    g.fillRect(x, t, 1, FLOOR0 - t);
    if (x <= fx) {
      // tepe kenarı ışık alır
      g.fillStyle = '#7d8fc0';
      g.fillRect(x, t, 1, 1);
    }
  }
  g.fillStyle = OUT;
  g.fillRect(x0 - 1, topAt(x0) - 1, 1, FLOOR0 - topAt(x0) + 9);
  g.fillRect(x1 + 1, topAt(fx), 1, FLOOR0 - topAt(fx) + 9);
  g.fillRect(fx + 1, topAt(fx), 1, FLOOR0 - topAt(fx)); // köşe çizgisi
  // sol kenar parlak
  g.fillStyle = '#6577a8';
  g.fillRect(x0, topAt(x0) + 1, 1, FLOOR0 - topAt(x0) - 1);
  // katlar: döşeme şeridi + 3×2 pencere hücreleri (söner hali), çapraz cam yansıması
  for (let f = 1; f <= FLOORS; f++) {
    const y = FLOOR0 - 3 * f;
    g.fillStyle = '#1a2033';
    g.fillRect(x0 + 1, y, fx - x0, 1);
    g.fillStyle = '#10141f';
    g.fillRect(fx + 2, y, x1 - fx - 1, 1);
    for (let i = 0; i < 7; i++) {
      const x = x0 + 1 + 4 * i,
        d = x - x0 + (FLOOR0 - y) * 0.55; // çapraz bant
      g.fillStyle = d > 46 && d < 54 ? '#4a5a88' : d > 57 && d < 60 ? '#3e4c78' : '#323e64';
      g.fillRect(x, y + 1, 3, 2);
    }
    g.fillStyle = '#1d2337';
    g.fillRect(fx + 2, y + 1, 4, 2);
  }
  // 24. kat: döşeme şeritleri sıcak ışık alır
  const y24 = FLOOR0 - 3 * K24;
  g.fillStyle = '#7a6440';
  g.fillRect(x0 + 1, y24, fx - x0, 1);
  g.fillRect(x0 + 1, y24 + 3, fx - x0, 1);
  // tepe: kartal amblemi (kanatlar açık, sarı)
  const ex = x0 + 10,
    ey = 12;
  g.fillStyle = '#e6b422';
  const EAGLE = ['100010001', '110111011', '011111110', '001111100', '000101000'];
  EAGLE.forEach((row, j) => {
    for (let i = 0; i < 9; i++) if (row[i] === '1') g.fillRect(ex + i, ey + j, 1, 1);
  });
  g.fillStyle = '#fff1a8';
  g.fillRect(ex + 4, ey, 1, 1);
  // anten + ikaz lambası yuvası
  g.fillStyle = OUT;
  g.fillRect(L.beacon.x - 1, 1, 3, topAt(L.beacon.x) - 1);
  g.fillStyle = '#8a93b0';
  g.fillRect(L.beacon.x, 1, 1, topAt(L.beacon.x) - 1);
  // "24 · KARTAL YUVASI" tabelası: kulenin sağında, kat hizasında çıkıntı
  const sx = x1 + 3,
    sy = y24 - 2;
  g.fillStyle = OUT;
  g.fillRect(x1 + 1, y24 + 1, 2, 1);
  g.fillRect(sx - 1, sy - 1, 11, 9);
  g.fillStyle = '#e6b422';
  g.fillRect(sx, sy, 9, 7);
  g.fillStyle = '#ffd84d';
  g.fillRect(sx, sy, 9, 1);
  g.fillRect(sx, sy, 1, 7);
  g.fillStyle = OUT;
  digit(g, '2', sx + 1, sy + 1);
  digit(g, '4', sx + 5, sy + 1);
  // lobi: saçak + aydınlık cam + kapılar
  g.fillStyle = OUT;
  g.fillRect(x0 - 3, FLOOR0, x1 - x0 + 7, 1);
  g.fillStyle = '#4c5670';
  g.fillRect(x0 - 2, FLOOR0 + 1, x1 - x0 + 5, 1);
  g.fillStyle = '#cfe0ff';
  g.fillRect(x0, FLOOR0 + 2, fx - x0 + 1, 10);
  g.fillStyle = '#9fb6e8';
  g.fillRect(x0, FLOOR0 + 2, fx - x0 + 1, 1);
  g.fillStyle = '#5a6d9c';
  for (let x = x0 + 4; x < fx; x += 6) g.fillRect(x, FLOOR0 + 2, 1, 10);
  g.fillStyle = '#7f95c8';
  g.fillRect(fx + 2, FLOOR0 + 2, x1 - fx - 1, 10);
}

/** Kaldırım, lambalar, yol; alt kenar oyunun zeminine (#29233a) erir. */
function street(g: G, L: KeyArtLayout) {
  const { w, c } = L,
    { x0, x1 } = L.tower;
  g.fillStyle = '#3e3654';
  g.fillRect(0, 114, w, 18);
  g.fillStyle = '#5a5076';
  g.fillRect(0, 114, w, 1);
  g.fillStyle = '#342d48';
  g.fillRect(0, 122, w, 1);
  for (let x = ((c % 12) + 12) % 12; x < w; x += 12) g.fillRect(x, 115, 1, 7);
  for (let x = ((c + 6) % 12) + 0; x < w; x += 12) g.fillRect(x, 123, 1, 8);
  // lobi ışığı kaldırıma düşer
  g.fillStyle = '#5b5379';
  for (let y = 115; y < 121; y++) {
    const s = y - 115;
    g.fillRect(x0 - s, y, x1 - x0 + 1 + 2 * s, 1);
  }
  // sokak lambaları (sıcak), ışık havuzu
  for (const lx of [c - 112, c + 112, c - 170, c + 176]) {
    if (lx < 2 || lx > w - 3) continue;
    g.fillStyle = '#4e4466';
    g.fillRect(lx - 6, 116, 13, 4);
    g.fillRect(lx - 4, 120, 9, 2);
    g.fillStyle = OUT;
    g.fillRect(lx, 84, 1, 32);
    g.fillRect(lx - 3, 82, 5, 1);
    g.fillStyle = '#ffd9a0';
    g.fillRect(lx - 3, 83, 3, 1);
    g.fillStyle = '#6a6084';
    g.fillRect(lx + 1, 86, 1, 30);
  }
  // bordür + yol
  g.fillStyle = '#5a5076';
  g.fillRect(0, 131, w, 1);
  g.fillStyle = OUT;
  g.fillRect(0, 132, w, 1);
  g.fillStyle = '#2b2440';
  g.fillRect(0, 133, w, 4);
  g.fillStyle = '#4a4262';
  for (let x = c % 10; x < w; x += 10) g.fillRect(x, 135, 5, 1);
  g.fillStyle = '#29233a';
  g.fillRect(0, 137, w, 3);
  g.fillStyle = '#2b2440';
  for (let x = 0; x < w; x += 2) g.fillRect(x, 137, 1, 1);
}

/**
 * Bütün sahne (sprite'lar hariç). `lit`: kaç pencere yanık (sıra `layout.windows`, son sıra 24. kat);
 * `off`: geçici sönen pencere indeksleri (titreşen monitör).
 */
export function drawKeyArt(g: G, L: KeyArtLayout, lit = Infinity, off?: ReadonlySet<number>) {
  const { w, c } = L;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, w, KA_H);
  sky(g, w);
  stars(g, w, c);
  moon(g, c - 70, 24);
  skyline(g, w);
  sideTower(g, c - 88, c - 62, 38, true, 41);
  sideTower(g, c + 84, c + 104, 50, false, 43);
  tower(g, L);
  const n = Math.min(lit, L.windows.length);
  for (let i = 0; i < n; i++) {
    if (off?.has(i)) continue;
    const win = L.windows[i];
    g.fillStyle = win.c;
    g.fillRect(win.x, win.y, win.w, 2);
  }
  street(g, L);
}
