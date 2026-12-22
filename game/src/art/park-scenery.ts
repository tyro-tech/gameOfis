/**
 * Açılış parkının dekoru (Cenk 2026-12-22, "park sahnesini tekrardan çizelim"): gök, bulut, puslu uzak şehir, iki cam
 * kule, dükkânlar, çim, yol, ağaçlar, bank, lamba, ön plan yaprakları. Tek ışık: sabah güneşi sol üstte; her gölge
 * sağ aşağı düşer. Yapraklar gürültüyle değil kümeyle (`puff`) çizilir: alt küme üst kümenin gölgesine yaslanır.
 * Fırtına hâli aynı geometri, ayrı palet: kat kat alçak bulut, yanan pencereler, ıslak yolda yansıma.
 * Saf veri (DOM yok); yerleşimi, sırayı ve zamanı `opening-v3.ts` verir. Katmanlar kurulumda bir kez çizilir.
 */
import type { V3Layout } from './opening-v3';
import { Buf, IRON, V3_OUTLINE, WOOD, bayer, clamp, hash, mixc, pack, type Pt } from './park-buf';

const HAZE = 0xf6e3bd,
  /** gök, yukarıdan ufka: açık sabah mavisi → ılık krem */
  SKY = [0x2c7fd2, 0x3f95e0, 0x5caeea, 0x82c5f1, 0xa9d9f5, 0xd0e9f3, 0xf0ecd6, 0xfce6b8],
  /** fırtına: tepede mürekkep, ufukta hasta sarı-yeşil aralık */
  SKY_ST = [0x0c101b, 0x111827, 0x192336, 0x243146, 0x324458, 0x4a5f68, 0x6f7f74, 0x93967a],
  LEAF = [0x174030, 0x235f38, 0x36833f, 0x5fae47, 0x97d257, 0xd8ee88],
  /** fırtınada yaprak: kendi koyu tonları (grileşmiş açık yeşil değil) */
  LEAF_ST = [0x08161c, 0x0e2126, 0x152f30, 0x1f4238, 0x2f5a46, 0x4a7558],
  CLOUD = [0x9fbfe0, 0xc4d9ee, 0xe6f0f8, 0xfffdf6],
  BANK_CLOUD = [0xb9d6ec, 0xd2e5f1, 0xe8eff0, 0xfbf3e0];

// ---------------------------------------------------------------- küme (yaprak, bulut)
/**
 * Işıklı küme: `cols` koyudan açığa. Kenar ve ton sınırları açıya bağlı kıvrımla (`lobes`) tırtıklanır, piksel
 * gürültüsü yok. `g`: kümenin genel ışığı (-1..1; ağacın sağ altı koyu, sol üstü açık).
 */
export function puff(
  b: Buf,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  cols: readonly number[],
  o: { lobes?: number; seed?: number; g?: number; rough?: number; flat?: number; under?: boolean } = {},
) {
  const n = o.lobes ?? 9,
    ph = (o.seed ?? 0) * 2.399,
    rough = o.rough ?? 0.1,
    g = o.g ?? 0,
    top = cols.length - 1,
    k = cols.map((c) => b.col(c)),
    x0 = Math.max(0, Math.floor(cx - rx * 1.15)),
    x1 = Math.min(b.w - 1, Math.ceil(cx + rx * 1.15)),
    y0 = Math.max(0, Math.floor(cy - ry * 1.15)),
    y1 = Math.min(
      b.h - 1,
      Math.ceil(o.flat !== undefined ? Math.min(o.flat, cy + ry * 1.15) : cy + ry * 1.15),
    );
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const u = (x + 0.5 - cx) / rx,
        v = (y + 0.5 - cy) / ry,
        r2 = u * u + v * v;
      if (r2 > 1.3456 || (o.under && b.d[y * b.w + x])) continue;
      const q = Math.sqrt(r2),
        a = Math.atan2(v, u),
        w = Math.abs(Math.sin((a * n) / 2 + ph)) * rough;
      if (q > 1 - rough + w * 1.6) continue;
      // ışık: sol üst; sınırlar aynı kıvrımla kayar
      const l = -(u * 0.52 + v * 0.8) + w * 2.2 + g * 0.45 + (1 - q) * 0.25;
      const t = l > 0.78 ? top : l > 0.34 ? top - 1 : l > -0.18 ? top - 2 : l > -0.62 ? top - 3 : top - 4;
      b.d[y * b.w + x] = k[t < 0 ? 0 : t];
    }
}

// ---------------------------------------------------------------- gök, bulut
export function drawSky(b: Buf, L: V3Layout, storm: boolean) {
  const cols = storm ? SKY_ST : SKY,
    n = cols.length - 1,
    k = cols.map(pack);
  for (let y = 0; y < L.gy; y++) {
    const v = clamp(y / Math.max(1, L.gy - 6)) ** (storm ? 1.5 : 1.05) * n,
      i = Math.min(n - 1, Math.floor(v)),
      f = clamp((v - i - 0.34) / 0.32), // dar geçiş: düz şeritler, ince titreme
      row = y * L.W;
    for (let x = 0; x < L.W; x++) b.d[row + x] = f > bayer(x, y) ? k[i + 1] : k[i];
  }
  if (storm) return;
  // güneş: sıcak çekirdek, iki halka, sağ aşağı açılan yumuşak huzmeler
  const { x: sx, y: sy } = sunAt(L);
  // huzme sınırları açının tanjantıyla (piksel başına atan2 yok)
  const ray = [0.42, 0.56, 0.72, 0.94, 1.12, 1.24].map(Math.tan);
  for (let y = 0; y < L.gy; y++)
    for (let x = 0; x < L.W; x++) {
      const dx = x + 0.5 - sx,
        dy = y + 0.5 - sy,
        q = Math.sqrt(dx * dx + dy * dy);
      if (q < 9) b.d[y * L.W + x] = pack(q < 6.5 ? 0xfffdf0 : 0xfff3c4);
      else if (q < 13) b.tint(x, y, 0xffe9a8, 0.62);
      else if (q < 20) b.tint(x, y, 0xffeec0, 0.36);
      else if (q < 29) b.tint(x, y, 0xfff2d0, 0.18);
      else if (dy > 0 && dx > 0) {
        const a = dy / dx;
        if ((a > ray[0] && a < ray[1]) || (a > ray[2] && a < ray[3]) || (a > ray[4] && a < ray[5]))
          b.tint(x, y, 0xfff6da, 0.13);
      }
    }
}
export const sunAt = (L: V3Layout) => ({
  x: Math.round(L.W * 0.2),
  y: Math.max(17, Math.round(L.gy * 0.14)),
});

/** küme bulut: düz taban, üst üste pofuduk loblar */
export function cloudSprite(w: number, h: number, seed: number, cols: readonly number[] = CLOUD) {
  const s = new Buf(w, h),
    n = 3 + Math.round(w / 12);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        e = Math.sin(u * Math.PI),
        R = h * (r ? 0.2 : 0.26) * (0.55 + e * 0.75 + hash(i, seed, 1 + r) * 0.25);
      puff(s, R + 1 + u * (w - 2 * R - 2), h - 2 - R * (r ? 0.45 : 0.8 + e * 0.7), R * 1.25, R, cols, {
        lobes: 7,
        seed: seed + i,
        rough: 0.06,
        flat: h - 2,
      });
    }
  return s;
}

/**
 * Fırtına bulutu şeridi (yatay döner): tavandan sarkan loblar, alt kenarı ufuk ışığını alır. `row` 0 en alçak ve
 * uzak (açık), 2 en yakın (kapkara).
 */
export function stormStrip(L: V3Layout, row: 0 | 1 | 2) {
  const w = L.W + 90,
    bot = Math.round(L.gy * [0.62, 0.42, 0.21][row]),
    s = new Buf(w, bot + 14),
    P = [
      [0x32424f, 0x42545e, 0x5b6f70, 0x87957f],
      [0x1b2738, 0x2a394c, 0x40535f, 0x647770],
      [0x0c121e, 0x182233, 0x2a394c, 0x4a5d6a],
    ][row].map(pack),
    step = [27, 34, 42][row],
    n = Math.round(w / step);
  // tavan: düz koyu kütle; altına üç sıra lob sarkar. Alçak sıra önce, üsttekiler onun üstüne biner: her lobun
  // ufuk ışığı alan karnı alttakinin koyu sırtına düşer, katlar okunur
  s.d.fill(P[0], 0, w * Math.max(0, bot - 34));
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < n; i++) {
      const cx = ((i + pass * 0.37 + hash(i, row, 60 + pass) * 0.3) / n) * w,
        rx = step * (0.58 + hash(i, row, 62 + pass) * 0.24),
        ry = 13 + hash(i, row, 64 + pass) * 6 + row * 2,
        cy = bot - 14 - pass * 11 + hash(i, row, 66 + pass) * 6;
      for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(s.h - 1, cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const u = (x + 0.5 - cx) / rx,
            v = (y + 0.5 - cy) / ry,
            // alt kenarda ikincil kıvrım: pofuduk karın
            q = u * u + v * v + Math.abs(Math.sin(u * 5 + i)) * 0.12 * Math.max(0, v);
          if (q > 1) continue;
          const l = v * 0.72 + q * 0.5 - u * 0.12,
            X = ((x % w) + w) % w;
          s.d[y * w + X] = P[l > 1.04 ? 3 : l > 0.74 ? 2 : l > 0.2 ? 1 : 0];
        }
    }
  return s;
}

// ---------------------------------------------------------------- kuleler
interface TowerOpt {
  x: number;
  top: number;
  w: number;
  side: number;
  /** çatı eğimi (px / px) */
  slope?: number;
  /** camın göğü yansıtan tonları, tepeden tabana */
  glass: readonly number[];
  seed: number;
  crown?: boolean;
}
/** Cam giydirme kule: cephe göğü ve bulutu yansıtır, ince kayıt çizgileri; sol kenar güneşte, sağ yan yüz gölgede. */
function tower(b: Buf, base: number, o: TowerOpt, storm: boolean) {
  const { x, w, side, seed } = o,
    fw = w - side,
    N = o.glass.length - 1,
    line = storm ? 0x0f1726 : 0x1f5a8c,
    clouds: number[][] = [],
    // cam tonu × çizgi × parlama sınırlı sayıda: karışım bir kez hesaplanır
    tone = new Map<number, number>(),
    glass = (gi: number, ln: number, sh: number) => {
      const key = gi * 64 + ln * 8 + sh;
      let v = tone.get(key);
      if (v === undefined) {
        let c = o.glass[gi];
        if (ln) c = mixc(c, line, [0, 0.4, 0.55, 0.32, 0.2][ln]);
        if (sh & 1) c = mixc(c, 0xfffbe6, ln ? 0.3 : 0.5);
        if (sh & 4) c = 0xfff4d2;
        else if (sh & 2) c = mixc(c, 0xffeec2, 0.26);
        tone.set(key, (v = pack(c)));
      }
      return v;
    };
  for (let i = 0; i < 9; i++) {
    const cy = o.top + 16 + hash(i >> 2, seed, 31) * 22 + (i >> 2) * 44;
    clouds.push([
      x + hash(i, seed, 32) * fw,
      cy + hash(i, seed, 33) * 8,
      9 + hash(i, seed, 34) * 11,
      4 + hash(i, seed, 35) * 5,
    ]);
  }
  for (let i = 0; i < w; i++) {
    if (x + i < 0 || x + i >= b.w) continue;
    const top = Math.round(o.top + i * (o.slope ?? 0)),
      near = clouds.filter(([cx, , rx]) => Math.abs(x + i - cx) < rx + 1);
    for (let y = top; y < base; y++) {
      const X = x + i;
      if (X < 0 || X >= b.w || y < 0) continue;
      const j = y - top,
        v = clamp((y - o.top) / (base - o.top)),
        onSide = i >= fw,
        floor = Math.floor(j / 6),
        // paneller birer piksel şaşar: cam yansıması kırılır
        pane = Math.floor(i / 8),
        sx = X + ((pane + floor) & 1 ? 1 : 0),
        sy = y + (pane % 3) - 1;
      let g = v * N * 0.96 + (onSide ? -1.4 : 0);
      if (!onSide)
        for (const [cx, cy, rx, ry] of near) {
          const u = (sx - cx) / rx,
            q = (sy - cy) / ry;
          if (sy < cy + ry * 0.4 && u * u + q * q < 1) {
            g += storm ? 0.9 : 1.7;
            break;
          }
        }
      g = clamp(g, 0, N);
      const gi = Math.min(N - 1, Math.floor(g));
      const up = g - gi > (storm ? 0.5 : 0.35 + bayer(X, y) * 0.3) ? 1 : 0,
        mull = !onSide && i % 8 === 7,
        slab = j % 6 === 5;
      let sh = 0;
      if (!storm && !onSide) {
        // çapraz güneş parlaması (1) + sol cephede ılık ışık (2) + ışık alan köşe (4)
        const s = i + (y - o.top) * 0.55 - fw * 0.55;
        sh = ((s > 0 && s < 7) || (s > 10 && s < 12) ? 1 : 0) | (i < 2 ? 4 : i < 7 ? 2 : 0);
      }
      b.d[y * b.w + X] = glass(gi + up, mull ? 1 : slab ? (j % 24 === 23 ? 2 : onSide ? 3 : 4) : 0, sh);
      if (storm && !slab && !mull && j > 4) {
        // yanan pencereler: kat kat gruplar, tek tük geç kalanlar
        const p3 = Math.floor((i % 8) / 4),
          full = hash(floor, seed, 41) > 0.8,
          on = hash(pane * 2 + p3, floor, 42 + seed) > (full ? 0.22 : onSide ? 0.93 : 0.86);
        if (on && i % 4 !== 3 && j % 6 > 0)
          b.d[y * b.w + X] = pack(
            onSide ? 0xa9803e : j % 6 === 1 ? 0xffedb0 : hash(pane, floor, 44) > 0.6 ? 0xf3b957 : 0xffd47a,
          );
      }
    }
    const ty = top - 1;
    if (x + i >= 0 && x + i < b.w && ty > 0) {
      b.d[ty * b.w + x + i] = pack(storm ? 0x1a2436 : i >= fw ? 0x2f6a94 : 0xeaf6fb);
      if (ty > 1) b.d[(ty - 1) * b.w + x + i] = pack(storm ? 0x0d1420 : 0x2b5f88);
    }
  }
  b.raw = true;
  if (o.crown) {
    const c = storm ? [0x111a28, 0x1c2738, 0x26334a] : [0x2b5f88, 0x6da6bd, 0xd6eef0];
    b.rect(x + 7, o.top - 9, fw - 14, 7, c[1]);
    b.rect(x + 7, o.top - 9, fw - 14, 1, c[2]);
    b.rect(x + fw - 11, o.top - 9, 4, 7, c[0]);
    b.rect(x + 12, o.top - 14, 9, 5, c[1]);
    b.rect(x + 12, o.top - 14, 9, 1, c[2]);
    b.rect(x + 16, o.top - 24, 1, 10, c[0]);
    if (storm) b.p(x + 16, o.top - 25, 0xff5a4a);
  } else {
    b.rect(x + 5, o.top - 20, 1, 20, storm ? 0x111a28 : 0x2b5f88);
    b.rect(x + 9, o.top - 11, 1, 13, storm ? 0x111a28 : 0x2b5f88);
    if (storm) b.p(x + 5, o.top - 21, 0xff5a4a);
  }
  b.raw = false;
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
export function awning(b: Buf, x: number, base: number, kind: 0 | 1, t: number, gust: number) {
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

// ---------------------------------------------------------------- şehir
/** şehir; ara verdiği yerlerde (`yield`) fırtına sürümü kareler arasına bölünür */
export function* drawCity(b: Buf, L: V3Layout, storm: boolean): Generator<undefined> {
  const { cx, gy } = L;
  // puslu uzak şehir: iki sıra, uzaklaştıkça göğe karışır
  for (const [row, hMin, hVar, c, lit, win] of storm
    ? ([
        [0, 46, 44, 0x33454f, 0x445a5c, 0x6d7762],
        [1, 24, 46, 0x1d2a38, 0x2c3d49, 0xc79a52],
      ] as const)
    : ([
        [0, 46, 44, 0xa4cbe6, 0xd3e8ee, 0xbcdaec],
        [1, 24, 46, 0x7fb2d4, 0xbfdfe8, 0xa2cbe0],
      ] as const)) {
    let x = -4;
    for (let i = 0; x < L.W; i++) {
      const w = 7 + Math.floor(hash(i, 211 + row) * 9),
        h = hMin + Math.floor(hash(i, 213 + row) ** 1.6 * hVar);
      b.raw = true;
      b.rect(x, gy - h, w, h, c);
      b.rect(x, gy - h, 1, h, lit);
      b.rect(x, gy - h, w, 1, lit);
      if (hash(i, 215 + row) > 0.6) b.rect(x + (w >> 1), gy - h - 5, 1, 5, c);
      for (let y = gy - h + 3; y < gy - 4; y += 4)
        for (let q = 2; q < w - 1; q += 2)
          if (hash(x + q, y, 216) > (storm ? 0.86 : 0.45)) b.rect(x + q, y, 1, 2, win);
      b.raw = false;
      x += w + (hash(i, 217) > 0.7 ? 3 : 0);
    }
  }
  yield;
  // kenarda orta mesafe binaları (geniş ekran)
  const T1 = storm
      ? [0x0d1626, 0x142033, 0x1a2a40, 0x22354b, 0x2c4356]
      : [0x1f7f92, 0x36a0a8, 0x5fc0bd, 0x97dbcf, 0xd3f1e2],
    T2 = storm
      ? [0x0e1530, 0x151f3e, 0x1c2a4e, 0x26385e, 0x33486c]
      : [0x1f5fb0, 0x3a82cc, 0x62a8e2, 0x98cdf0, 0xd4ecf4],
    T3 = storm
      ? [0x111827, 0x182234, 0x1f2c41, 0x28384d, 0x34465a]
      : [0x5b86ae, 0x7ba6c6, 0x9cc3d8, 0xc0dce4, 0xe6eee4];
  for (let k = 0; cx - 146 - k * 54 > -56 || cx + 106 + k * 54 < L.W; k++) {
    const h1 = 74 + Math.round(hash(k, 221) * 44),
      h2 = 84 + Math.round(hash(k, 222) * 40);
    tower(
      b,
      gy,
      { x: cx - 148 - k * 54, top: gy - h1, w: 44, side: 9, glass: k & 1 ? T1 : T3, seed: 11 + k },
      storm,
    );
    tower(
      b,
      gy,
      { x: cx + 108 + k * 54, top: gy - h2, w: 42, side: 9, glass: k & 1 ? T2 : T3, seed: 21 + k },
      storm,
    );
  }
  yield;
  const top = Math.max(12, gy - 146);
  tower(b, gy, { x: cx - 101, top, w: 53, side: 11, glass: T1, seed: 3, crown: true }, storm);
  yield;
  tower(
    b,
    gy,
    { x: cx + 46, top: Math.max(10, top - 20), w: 58, side: 12, slope: 0.36, glass: T2, seed: 5 },
    storm,
  );
  yield;
  if (!storm)
    // ufukta ılık küme bulut: kulelerin arkasında, logo boşluğunun altında. En son çizilir, yalnız boş kalan yere
    // (`under`): önden arkaya sıra, binanın örttüğü bulut hiç hesaplanmaz
    for (let i = Math.ceil(L.W / 21) + 1; i >= 0; i--) {
      const x = i * 21 + hash(i, 201) * 12 - 8,
        e = 0.6 + 0.4 * Math.sin(x * 0.045 + 1),
        o = { lobes: 7, rough: 0.06, under: true };
      puff(b, x + 9, gy - 26 - 10 * e, 18, 13, BANK_CLOUD, { ...o, seed: i + 5, g: -0.5 });
      puff(
        b,
        x,
        gy - 38 - 26 * e + hash(i, 202) * 8,
        17 + hash(i, 203) * 8,
        13 + hash(i, 204) * 6,
        BANK_CLOUD,
        {
          ...o,
          seed: i,
        },
      );
    }
  // tabana doğru pus: uzak = açık
  if (!storm)
    for (let y = gy - 70; y < gy; y++) {
      const a = Math.floor(clamp((y - gy + 70) / 70) * 6) / 6;
      for (let x = 0; x < L.W; x++) b.tint(x, y, HAZE, a * 0.3);
    }
  b.mode = storm ? 1 : 0;
  shop(b, cx - 43, gy, 0, storm);
  shop(b, cx + 3, gy, 1, storm);
  b.mode = 0;
}

// ---------------------------------------------------------------- zemin
/** yolun yarı genişliği ve orta çizgisi: uzakta ince, bank önünden kameraya açılır */
export function pathHalf(L: V3Layout, y: number) {
  const d = Math.max(0, y - L.gy),
    n = Math.max(0, y - L.feetY);
  return 11 + d * 0.16 + n * (0.24 + (n / Math.max(1, L.H - L.feetY)) * 0.24) * (L.W < 260 ? 1 : 1.5);
}
const pathMid = (L: V3Layout, y: number) =>
  L.cx + 2 + Math.round(Math.sin(((y - L.gy) / Math.max(1, L.H - L.gy)) * 3.1) * -7);

const GRASS = [0x2f7f45, 0x43984a, 0x62b44c, 0x82c754, 0xa3d85f, 0xc9e97c],
  GRASS_SH = [0x226a48, 0x2b774a, 0x35854c],
  GRASS_ST = [0x101f28, 0x16292f, 0x1c3335, 0x233e3a, 0x2b4a40, 0x365849],
  STONE = [0xb99f74, 0xdcc494, 0xe9d5a8, 0xf4e6c0, 0xfff6da],
  STONE_SH = [0x75697a, 0x94858c, 0xa39492, 0xb0a29a, 0xbfb1a4],
  STONE_ST = [0x131b2a, 0x222e40, 0x29374a, 0x314055, 0x46586e];

/** Yerdeki gölgeler (güneş sol üstte, gölge sağ aşağı uzar): ağaçlar + sol dışarıdan ışık lekeli dal gölgesi. */
function shadowMap(L: V3Layout, trees: readonly Tree[]) {
  const { W, H, gy, cx, feetY } = L,
    m = new Uint8Array(W * (H - gy)),
    ell = (x: number, y: number, rx: number, ry: number, v: number, n = 11, ph = 0) => {
      for (let Y = Math.max(gy, Math.floor(y - ry * 1.2)); Y <= Math.min(H - 1, y + ry * 1.2); Y++)
        for (let X = Math.max(0, Math.floor(x - rx * 1.2)); X <= Math.min(W - 1, x + rx * 1.2); X++) {
          const u = (X + 0.5 - x) / rx,
            q = (Y + 0.5 - y) / ry,
            r = Math.sqrt(u * u + q * q);
          if (r < 0.94 + Math.abs(Math.sin((Math.atan2(q, u) * n) / 2 + ph)) * 0.16) m[(Y - gy) * W + X] = v;
        }
    };
  for (const T of trees) {
    for (let i = 0; i < T.h; i++) ell(T.x + i * 0.95, T.base + i * 0.42, 3, 1.4, 1);
    for (const [u, v, r] of CROWN)
      ell(
        T.x + T.h * 1.2 + u * T.r - v * T.r * 0.75,
        T.base + T.h * 0.52 - v * T.r * 0.34,
        r * T.r,
        r * T.r * 0.42,
        1,
        9,
        u * 9,
      );
  }
  // lamba, bank (oturak + üç sırt latası + ayaklar), turnike
  const ry = L.reader.y + 74,
    dark = (x: number, y: number) => {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && x < W && y >= gy && y < H) m[(y - gy) * W + x] = 1;
    };
  for (let z = 0; z < 84; z += 0.5)
    for (let i = 0; i < (z > 70 ? 8 : 3); i++) dark(cx - 69 + z * 0.95 + i, feetY - 3 + z * 0.42);
  for (let z = 0; z < 72; z += 0.5) {
    const leg = z < 30,
      slat = (z >= 28 && z < 37) || (z >= 45 && z < 51) || (z >= 54 && z < 60) || (z >= 63 && z < 69);
    if (slat) for (let i = -50; i < 50; i++) dark(cx + i + z * 0.95, feetY - 3 + z * 0.42);
    else
      for (const lx of leg ? [-50, -45, 41, 46] : [-45, 41])
        for (let i = 0; i < 4; i++) dark(cx + lx + i + z * 0.95, feetY - 3 + z * 0.42);
    // bankta oturanın gövdesi
    if (z > 30) for (let i = -12; i < 13; i++) dark(cx + i + z * 0.95, feetY - 3 + z * 0.42);
  }
  for (let z = 0; z < 74; z += 0.5)
    for (let i = 0; i < 24; i++) dark(L.reader.x + 1 + i + z * 0.95, ry + z * 0.42);
  // sol dışarıdaki ağaçtan yolu kesen dal gölgesi, içinde ışık lekeleri
  const ks = (H - feetY) / 100,
    at = (u: number, v: number): Pt => [cx + u, feetY + v * ks];
  for (const [u, v, rx, ry] of [
    [-98, 22, 40, 13],
    [-66, 34, 36, 13],
    [-36, 44, 30, 11],
    [-82, 52, 44, 13],
    [-10, 50, 22, 7],
    [10, 38, 15, 5],
    [26, 54, 14, 4.6],
    [46, 45, 10, 3.4],
  ])
    ell(...at(u, v), rx, Math.max(2, ry * ks), 1, 13, u);
  for (let i = 0; i < 26; i++) {
    const u = -96 + hash(i, 231) * 150,
      v = 20 + hash(i, 232) * 42,
      r = 2.4 + hash(i, 233) * 4;
    ell(...at(u, v), r, Math.max(1.2, r * 0.42 * ks), 0, 5, i);
  }
  return m;
}

/** Çim, yol, çit, çiçek. `city`: fırtınada ıslak yola yansıyan şehir katmanı. */
export function* drawGround(
  b: Buf,
  L: V3Layout,
  storm: boolean,
  trees: readonly Tree[],
  city: Buf,
): Generator<undefined> {
  const { W, H, gy, feetY } = L,
    sh = shadowMap(L, trees),
    G = storm ? GRASS_ST : GRASS,
    P = storm ? STONE_ST : STONE,
    span = H - gy;
  // yol taşlarının satırları: kameraya yaklaştıkça yükselir
  const rows: number[] = [];
  for (let y = gy + 6, h = 2.4; y < H + 14; y += h, h *= 1.115) rows.push(Math.round(y));
  let ri = 0;
  yield;
  for (let y = gy; y < H; y++) {
    if ((y - gy) % 48 === 47) yield;
    const d = (y - gy) / span,
      z = 1 / (0.22 + d),
      half = pathHalf(L, y),
      mid = pathMid(L, y),
      wob = Math.round(Math.sin(y * 0.6) * 0.7 + Math.sin(y * 0.23) * 1.1);
    while (ri < rows.length - 2 && rows[ri + 1] <= y) ri++;
    const r0 = rows[ri],
      rh = rows[ri + 1] - r0;
    for (let x = 0; x < W; x++) {
      const rel = (x + 0.5 - mid) / (half + (x < mid ? wob : -wob)),
        shade = sh[(y - gy) * W + x] === 1;
      let c: number;
      if (Math.abs(rel) < 1) {
        // taş: sütunlar kaçış noktasına yakınsar, bazı derzler atlanır
        const N = 5.2,
          u = (rel * 0.5 + 0.5) * N + (ri & 1) * 0.5 + (hash(ri, 3, 61) - 0.5) * 0.3,
          col = Math.floor(u),
          id = hash(col, ri, 62) > 0.78 ? col - 1 : col,
          left = u - col < 1.5 / ((2 * half) / N) && id === col,
          S = shade && !storm ? STONE_SH : P;
        const t = hash(id, ri, 63);
        c = S[t > 0.8 ? 3 : t > 0.32 ? 2 : 1];
        if (y === r0 && rh > 2) c = S[0];
        else if (left && rh > 3) c = S[0];
        else if (y === r0 + 1 && rh > 4) c = S[rh > 6 ? 4 : 3];
        if (storm) {
          // ıslak yol: vitrinlerin ve göğün aşağı akan, dalgalı yansıması
          const wet = y > feetY - 4 ? (y - feetY + 4) * 0.84 : (y - gy) * 0.5,
            sy = gy - 2 - Math.round(wet),
            jx =
              L.cx +
              Math.round(
                (x - mid) / (y > feetY - 4 ? 1.16 : 1) + Math.sin(y * 0.9) * 1.1 + Math.sin(y * 0.33) * 1.3,
              ),
            q = sy > 0 && jx >= 0 && jx < W ? city.d[sy * W + jx] : 0;
          const R = q & 255,
            Gc = (q >> 8) & 255,
            B = (q >> 16) & 255,
            lum = R * 0.3 + Gc * 0.59 + B * 0.11;
          const seam = c === S[0];
          if (q && lum > 120)
            c = mixc(c, (R << 16) | (Gc << 8) | B, (seam ? 0.5 : 0.66) - ((y >> 1) & 1) * 0.14);
          else if (q && lum > 44) c = mixc(c, (R << 16) | (Gc << 8) | B, 0.34);
          else if (!seam && Math.sin(x * 0.07 + y * 0.42) + Math.sin(y * 0.19 - x * 0.03) > 1.05)
            c = mixc(c, 0x7f93a6, 0.42);
        }
      } else if (Math.abs(rel) < 1 + (half < 24 ? 1.2 : 2.4) / half) {
        c = shade && !storm ? STONE_SH[rel < 0 ? 4 : 1] : rel < 0 ? P[4] : P[1]; // bordür
      } else {
        // çim: perspektifte uzanan geniş dalgalar; uzak ılık ve açık, yakın doygun
        const px = (x - L.cx) * z,
          pz = z * 34,
          j = (hash(x >> 1, y, 64) - 0.5) * 0.34,
          v = Math.sin(px * 0.045 + pz * 0.11) + Math.sin(px * 0.021 - pz * 0.075 + 1.4) * 0.9 + j;
        if (shade && !storm) c = GRASS_SH[v > 0.7 ? 2 : v > -0.5 ? 1 : 0];
        else {
          const t = v + 0.55 - d * 0.9;
          c = G[t > 1.35 ? 5 : t > 0.6 ? 4 : t > -0.25 ? 3 : t > -1 ? 2 : 1];
        }
        if (!storm && d < 0.16) c = mixc(c, HAZE, 0.34 - d * 2);
      }
      b.d[y * W + x] = pack(c);
    }
  }
  yield;
  const onPath = (x: number, y: number, m = 3) => Math.abs(x + 0.5 - pathMid(L, y)) < pathHalf(L, y) + m,
    shAt = (x: number, y: number) =>
      x >= 0 && x < W && y >= gy && y < H ? sh[(Math.floor(y) - gy) * W + Math.floor(x)] === 1 : false;
  // kaldırım şeridi + alçak çit: küme küme, tepesi güneşte, aralarda çiçek
  b.raw = true;
  b.rect(0, gy, W, 2, storm ? 0x2a3546 : 0xf1e2bf);
  b.rect(0, gy + 2, W, 1, storm ? 0x151d2b : 0xb79f7c);
  b.raw = false;
  const HE = storm
    ? [0x0d1a22, 0x12242a, 0x183030, 0x1f3c36, 0x294a3e]
    : [0x1f5a38, 0x2f7a40, 0x4b9a48, 0x79bd55, 0xb4dc70];
  for (let x = -3; x < W + 8; x += 7) {
    if (Math.abs(x - pathMid(L, gy + 8)) < 19) continue;
    puff(b, x + hash(x, 71) * 3, gy + 8 + hash(x, 72), 6.4, 5.2, HE, { lobes: 7, seed: x, rough: 0.12 });
    if (!storm)
      for (let k = 0; k < 2; k++)
        if (hash(x, k, 73) > 0.45)
          b.p(x + hash(x, k, 74) * 7 - 3, gy + 5 + hash(x, k, 75) * 5, k ? 0xfff3f7 : 0xff9dbd);
  }
  // çim öbekleri: uzakta tek piksel, yakında bıçak bıçak; gölgede koyu
  const n = Math.round((W * span) / 150);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i, 81) * W),
      y = gy + 14 + Math.floor(hash(i, 82) ** 0.8 * (span - 16)),
      d = (y - gy) / span;
    if (onPath(x, y, 5)) continue;
    const s = shAt(x, y),
      up = storm ? G[hash(i, 83) > 0.5 ? 5 : 4] : s ? GRASS[1] : hash(i, 83) > 0.4 ? GRASS[5] : GRASS[4],
      dn = storm ? G[0] : s ? 0x1d5c40 : GRASS[1];
    b.raw = true;
    if (d < 0.25) b.rect(x, y, 2, 1, up);
    else if (d < 0.5) {
      b.rect(x, y, 3, 1, dn);
      b.p(x, y - 1, up);
      b.p(x + 2, y - 1, up);
    } else {
      b.rect(x, y, 5, 1, dn);
      b.line(x, y - 1, x - 1, y - 3, up);
      b.line(x + 2, y - 1, x + 2, y - 4, up);
      b.line(x + 4, y - 1, x + 5, y - 2, up);
    }
    b.raw = false;
  }
  // yolda birkaç düşmüş yaprak
  for (let i = 0; i < 9; i++) {
    const y = Math.floor(feetY + 8 + hash(i, 101) * (H - feetY - 22)),
      x = Math.floor(pathMid(L, y) + (hash(i, 102) - 0.5) * 1.7 * pathHalf(L, y)),
      c = [0xe0a63c, 0x86b84a, 0xc9722f][i % 3];
    b.mode = storm ? 1 : 0;
    b.rect(x, y, 3, 1, c);
    b.p(x + 1, y - 1, c);
    b.p(x + 3, y + 1, storm ? c : 0x9a7a4e);
    b.mode = 0;
  }
  // papatya ve pembe çiçek öbekleri: üçer beşer, yol kıyısında toplanır
  for (let g = 0; g < Math.round(W / 15); g++) {
    const y0 = gy + 34 + hash(g, 91) * (span - 50),
      side = g & 1 ? 1 : -1,
      x0 = pathMid(L, y0) + side * (pathHalf(L, y0) + 9 + hash(g, 92) * W * 0.24),
      near = (y0 - gy) / span > 0.52,
      pet = [0xfffdf4, 0xffb4cf, 0xffe27a][g % 3];
    for (let i = 0; i < 4 + (g % 3); i++) {
      const x = Math.floor(x0 + (hash(g, i, 93) - 0.5) * (near ? 24 : 15)),
        y = Math.floor(y0 + (hash(g, i, 94) - 0.5) * (near ? 11 : 6));
      if (onPath(x, y, 3) || y > H - 3) continue;
      b.mode = storm ? 1 : 0;
      if (near) {
        b.rect(x, y + 2, 1, 2, 0x2f7f45);
        b.rect(x - 1, y, 3, 1, pet);
        b.rect(x, y - 1, 1, 3, pet);
        b.p(x, y, g % 3 === 2 ? 0xd98a2e : 0xffc93a);
      } else b.rect(x, y, 2, 1, pet);
      b.mode = 0;
    }
  }
}

// ---------------------------------------------------------------- ağaç
export interface Tree {
  x: number;
  base: number;
  h: number;
  r: number;
  seed: number;
}
/** taç kümeleri (birim: r): önce arka koyu halka, sonra yukarıdan aşağı öne gelenler */
const CROWN: readonly (readonly [number, number, number, number])[] = [
  [-0.62, 0.18, 0.44, -0.9],
  [0.64, 0.2, 0.42, -1.2],
  [0.02, 0.34, 0.5, -1.2],
  [0.02, -0.55, 0.46, 0.2],
  [0.5, -0.32, 0.42, -0.4],
  [-0.46, -0.34, 0.42, 0.5],
  [0.16, -0.86, 0.27, 0.6],
  [-0.24, -0.72, 0.34, 0.9],
  [0.4, -0.52, 0.32, 0.1],
  [-0.62, -0.22, 0.34, 0.8],
  [0.08, -0.28, 0.38, 0.35],
  [0.74, -0.02, 0.32, -0.5],
  [-0.84, 0.16, 0.25, 0.4],
  [-0.34, 0.1, 0.36, 0.4],
  [0.36, 0.14, 0.34, -0.25],
  [-0.62, 0.46, 0.27, -0.1],
  [0.0, 0.48, 0.32, -0.35],
  [0.66, 0.44, 0.25, -0.8],
];
/** Ağaç: gövde + dallar (`trunk`) ve taç (`crown`) ayrı; taç rüzgârda satır satır eğilir. Taç kutusu 2r + 10. */
export function treeSprites(T: Tree, storm: boolean) {
  const R = Math.round(T.r * 1.16) + 3,
    crown = new Buf(R * 2, R * 2),
    trunk = new Buf(26, T.h + 12);
  const F = storm ? LEAF_ST : LEAF;
  trunk.mode = storm ? 1 : 0;
  for (const [u, v, r, g] of CROWN)
    puff(crown, R + u * T.r, R + v * T.r, r * T.r, r * T.r * 0.9, F, {
      lobes: 8 + ((T.seed + Math.round(r * 40)) % 3),
      seed: T.seed + u * 3 + v * 7,
      g,
      rough: 0.13,
    });
  // tek tek yaprak uçları: aydınlık kümelerin kenarında, seyrek
  for (let i = 0; i < Math.round(T.r * 0.9); i++) {
    const a = -2.9 + hash(i, T.seed, 95) * 2.5,
      q = (0.3 + hash(i, T.seed, 96) * 0.62) * T.r,
      x = Math.floor(R + Math.cos(a) * q - 2),
      y = Math.floor(R + Math.sin(a) * q * 0.95);
    if (!crown.get(x, y)) continue;
    crown.p(x, y, F[5]);
    crown.p(x + 1, y, F[5]);
    crown.p(x + 1, y + 1, F[4]);
    crown.p(x + 2, y + 1, F[2]);
  }
  crown.outline(storm ? 0x050d12 : 0x123026);
  // gövde: köklenen taban, iki dal; sol kenar güneşte
  const B = [0x3e2519, 0x5f3a24, 0x875634, 0xb98148, 0xe6b878],
    h = T.h + 10,
    cx = 12;
  for (let y = 0; y < h; y++) {
    const v = y / h,
      w = 3 + (v > 0.86 ? (v - 0.86) * 24 : 0) + (1 - v) * 0.6,
      ox = Math.sin(v * 3 + T.seed) * 1.2;
    for (let x = Math.floor(cx + ox - w); x < cx + ox + w; x++) {
      const u = (x + 0.5 - cx - ox) / w;
      trunk.p(x, y, u < -0.62 ? B[4] : u < -0.15 ? B[3] : u < 0.42 ? B[2] : u < 0.76 ? B[1] : B[0]);
    }
    if (hash(y >> 1, T.seed, 97) > 0.62) trunk.p(cx + ox - 0.5 + (hash(y, 98) > 0.5 ? 1 : 0), y, B[1]);
  }
  trunk.line(cx - 1, 14, cx - 9, 2, B[2]);
  trunk.line(cx - 2, 14, cx - 10, 2, B[3]);
  trunk.line(cx + 2, 15, cx + 9, 3, B[1]);
  trunk.line(cx + 1, 15, cx + 8, 3, B[2]);
  trunk.outline(0x2a1a12);
  return { crown, trunk, R };
}

// ---------------------------------------------------------------- ön plan: yaprak ve çiçek çerçevesi
/** iki tonlu sivri yaprak: ışıklı yarı, gölgeli yarı, orta damar */
function leaf(b: Buf, x: number, y: number, a: number, len: number, wid: number, c: readonly number[]) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    R = Math.ceil(len) + 1;
  for (let Y = Math.floor(y - R); Y <= y + R; Y++)
    for (let X = Math.floor(x - R); X <= x + R; X++) {
      const u = (X + 0.5 - x) * ca + (Y + 0.5 - y) * sa,
        v = -(X + 0.5 - x) * sa + (Y + 0.5 - y) * ca;
      if (u < 0 || u > len) continue;
      const w = wid * Math.sin(Math.PI * Math.min(1, (u / len) ** 0.8));
      if (Math.abs(v) > w) continue;
      // ışık sol üstten: yaprağın üstte / solda kalan yarısı açık
      const up = (ca >= 0 ? v < 0 : v > 0) !== sa * ca < -0.7;
      b.p(X, Y, Math.abs(v) < 0.55 && u > 1.5 && u < len - 1.5 ? c[3] : up ? c[2] : c[1]);
    }
}
function daisy(b: Buf, x: number, y: number, r: number, pet: number, petSh: number) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    b.ell(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.82, r * 0.52, r * 0.46, i > 0 && i < 4 ? petSh : pet);
  }
  b.ell(x, y, r * 0.5, r * 0.46, 0xe9a02c);
  b.p(x - 1, y - 1, 0xffe27a);
}
export interface Frond {
  s: Buf;
  x: number;
  y: number;
  /** sallanmada sabit kalan kenar: 1 üst, -1 alt */
  hang: 1 | -1;
}
/** Önde net yaprak çerçevesi: sağ üstten sarkan dal, sol altta çiçekli öbek, sağ altta alçak öbek. */
export function foreground(L: V3Layout, storm: boolean): Frond[] {
  const m = storm ? 1 : 0,
    F = [0x123a2c, 0x1f6a3a, 0x3f9b44, 0x9fd860],
    F2 = [0x123a2c, 0x2a7a3c, 0x62b44a, 0xc9ea78],
    out: Frond[] = [];
  const mk = (w: number, h: number, x: number, y: number, hang: 1 | -1, f: (b: Buf) => void) => {
    const s = new Buf(w, h);
    s.mode = m;
    f(s);
    s.outline(V3_OUTLINE);
    out.push({ s, x, y, hang });
  };
  // sağ üst dal
  mk(62, 50, L.W - 54, -4, 1, (s) => {
    s.line(62, 2, 34, 14, 0x5f3a24);
    s.line(62, 3, 34, 15, 0x3e2519);
    s.line(44, 10, 40, 28, 0x3e2519);
    s.line(58, 4, 56, 30, 0x3e2519);
    for (const [x, y, a, l, w] of [
      [57, 26, 1.9, 15, 4],
      [58, 16, 2.5, 14, 4],
      [58, 24, 1.1, 13, 4],
      [42, 24, 1.8, 15, 4],
      [42, 18, 2.6, 13, 3.6],
      [43, 18, 0.9, 13, 4],
      [36, 13, 2.7, 15, 4],
      [36, 13, 1.9, 12, 3.6],
      [48, 8, 1.4, 12, 3.6],
      [52, 7, 2.2, 13, 4],
    ])
      leaf(s, x, y, a, l, w, hash(x, y, 5) > 0.5 ? F : F2);
  });
  // sol alt öbek: iri yapraklar, papatya, pembe
  const H1 = L.H > L.W ? 62 : 46;
  mk(78, H1, -14, L.H - H1 + 2, -1, (s) => {
    const b0 = H1 + 2;
    for (const [x, a, l, w] of [
      [16, -1.9, 38, 5.5],
      [22, -1.35, 44, 5.5],
      [30, -1.05, 38, 5],
      [38, -0.8, 34, 5],
      [12, -2.4, 26, 5],
      [44, -1.4, 26, 4.6],
      [52, -0.95, 22, 4.6],
      [30, -1.75, 30, 5],
      [60, -1.3, 15, 4],
    ])
      leaf(s, x, b0, a, l * (H1 / 62), w, hash(x, l, 6) > 0.45 ? F2 : F);
    const k = H1 / 62;
    daisy(s, 26, b0 - 40 * k, 6, 0xfffdf4, 0xd9dcec);
    daisy(s, 45, b0 - 27 * k, 5, 0xffc4da, 0xf07aa8);
    daisy(s, 17, b0 - 21 * k, 5, 0xffc4da, 0xf07aa8);
    daisy(s, 59, b0 - 13 * k, 4.4, 0xfffdf4, 0xd9dcec);
  });
  // sağ alt öbek: alçak ("Geç ›" altında kalmaz, okunur)
  mk(52, 34, L.W - 40, L.H - 31, -1, (s) => {
    for (const [x, a, l, w] of [
      [38, -1.2, 30, 5],
      [30, -1.6, 28, 5],
      [24, -2, 26, 4.6],
      [16, -2.3, 20, 4.4],
      [44, -1.75, 24, 5],
      [10, -1.9, 13, 3.6],
    ])
      leaf(s, x, 36, a, l, w, hash(x, l, 7) > 0.5 ? F : F2);
    daisy(s, 14, 20, 4.6, 0xfffdf4, 0xd9dcec);
  });
  return out;
}

// ---------------------------------------------------------------- bank, lamba
export const V3_BENCH = { w: 104, h: 76 };
export function benchSprite(storm: boolean) {
  // yerel: zemin y = 74; oturak üstü y = 36; sırtlık y = 4..30
  const s = new Buf(V3_BENCH.w, V3_BENCH.h);
  s.mode = storm ? 1 : 0;
  const W = V3_BENCH.w;
  const slat = (y: number, h: number, lit = 0) => {
    s.rect(3, y, W - 6, h, WOOD[2]);
    s.rect(3, y, W - 6, 1, WOOD[3]);
    s.rect(3, y + h - 1, W - 6, 1, WOOD[1]);
    for (let x = 4; x < W - 4; x++) {
      const g = hash(Math.floor(x / 9), y, 101);
      if (g > 0.86 && h > 2) s.p(x, y + 1 + (h > 3 ? Math.floor(g * 10) % (h - 2) : 0), WOOD[1]); // damar
      if (lit && x > 8 && x < W * 0.34) s.p(x, y, 0xf8d79a); // tek parlama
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
    if (x > 12 && x < W * 0.3) s.p(x, 36, 0xf8d79a);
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
export function lampSprite(storm: boolean) {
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
