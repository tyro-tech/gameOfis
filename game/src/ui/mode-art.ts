/**
 * Mod kartlarının küçük pixel sahneleri (F5H; yeni dış görsel yok, kodla). Saf: Phaser yok; çıktı sanat pikseli
 * cinsinden dikdörtgen listesi, sahne (`ModeScene`) bunu bir tuvale çizip tam sayı ölçekle (`ART_K`) kartın arkasına
 * koyar. Hikâye = sabah çay ocağı (sıcak), Survivor = ofis katı + düşman siluetleri (sarı vurgu), Fazla Mesai = gece,
 * karanlık pencereler, şehir ışıkları (kırmızı). Metin tarafı kademeli karartılır (`shade`): yan düzende sol, sahne
 * düzeninde alt. Rastgelelik yok (sabit hash): aynı boyda her açılışta aynı kare. Birim testi mode-art.test.ts.
 */
export type ArtMode = 'story' | 'survivor' | 'overtime';
/** sanat pikseli başına mantıksal piksel (büstlerle aynı tıknazlık) */
export const ART_K = 2;
export interface Px {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
}

class Canvas {
  readonly px: Px[] = [];
  constructor(
    readonly C: number,
    readonly R: number,
  ) {}
  r(x: number, y: number, w: number, h: number, c: string) {
    x = Math.round(x);
    y = Math.round(y);
    const x1 = Math.min(this.C, x + Math.round(w)),
      y1 = Math.min(this.R, y + Math.round(h)),
      x0 = Math.max(0, x),
      y0 = Math.max(0, y);
    if (x1 > x0 && y1 > y0) this.px.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, c });
  }
  /** dolu daire (satır satır), isteğe bağlı kırpma kutusu */
  disc(cx: number, cy: number, rad: number, c: string, clip?: [number, number, number, number]) {
    for (let dy = -rad; dy <= rad; dy++) {
      const half = Math.floor(Math.sqrt(rad * rad - dy * dy) + 0.35);
      let x0 = Math.round(cx) - half,
        x1 = Math.round(cx) + half + 1;
      const y = Math.round(cy) + dy;
      if (clip) {
        if (y < clip[1] || y >= clip[1] + clip[3]) continue;
        x0 = Math.max(x0, clip[0]);
        x1 = Math.min(x1, clip[0] + clip[2]);
      }
      if (x1 > x0) this.r(x0, y, x1 - x0, 1, c);
    }
  }
}

/** sabit hash → [0, 1) (kozmetik; oyun rng'si değil) */
export function hash01(i: number): number {
  let t = Math.imul(i ^ 0x9e3779b9, 2654435761) >>> 0;
  t ^= t >>> 15;
  t = Math.imul(t, 2246822519) >>> 0;
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function story(p: Canvas) {
  const { C, R } = p,
    ct = R - clamp(Math.round(R * 0.2), 8, 22); // tezgâh üstü
  p.r(0, 0, C, R, '#3b2418');
  p.r(0, 0, C, Math.round(R * 0.1), '#2c1a12');
  // fayans (tezgâh arkası)
  const ty = Math.round(R * 0.55);
  p.r(0, ty, C, ct - ty, '#4a2e1e');
  for (let x = 2; x < C; x += 7) p.r(x, ty, 1, ct - ty, '#3d2518');
  for (let y = ty + 5; y < ct; y += 6) p.r(0, y, C, 1, '#3d2518');
  // pencere: gün doğumu
  const ww = clamp(Math.round(C * 0.3), 20, 64),
    wx = Math.round(C * 0.56),
    wy = Math.round(R * 0.13),
    wh = clamp(Math.round(R * 0.34), 10, 48);
  p.r(wx - 6, wy - 4, ww + 12, wh + 10, '#46291b');
  p.r(wx - 2, wy - 2, ww + 4, wh + 4, '#21140e');
  const sky = ['#d9774a', '#e98a4f', '#f2a65a', '#f6bd6e', '#f9d58c', '#fbe3a8'];
  sky.forEach((c, i) => p.r(wx, wy + Math.floor((wh * i) / sky.length), ww, Math.ceil(wh / sky.length), c));
  p.disc(wx + ww * 0.68, wy + wh * 0.86, Math.max(3, Math.round(wh * 0.26)), '#fff1c4', [wx, wy, ww, wh]);
  for (let x = wx, i = 0; x < wx + ww; i++) {
    const bw = 3 + Math.floor(hash01(i + 11) * 5),
      bh = 2 + Math.floor(hash01(i + 41) * wh * 0.35);
    p.r(x, wy + wh - bh, Math.min(bw, wx + ww - x), bh, i % 2 ? '#a5583a' : '#b8673f');
    x += bw;
  }
  p.r(wx + Math.floor(ww / 2), wy, 1, wh, '#21140e');
  p.r(wx, wy + Math.floor(wh / 2), ww, 1, '#21140e');
  p.r(wx - 3, wy + wh + 2, ww + 6, 2, '#6b4a30');
  // sarkan lamba
  const lx = Math.round(C * 0.2),
    lh = Math.round(R * 0.16);
  p.r(lx, 0, 1, lh, '#1c120c');
  p.r(lx - 3, lh, 7, 3, '#c98a3a');
  p.r(lx - 2, lh + 3, 5, 1, '#ffe2a0');
  // raf + fincanlar
  const sx = Math.round(C * 0.06),
    sy = Math.round(R * 0.4),
    sw = Math.round(C * 0.24);
  p.r(sx, sy, sw, 2, '#6b4a30');
  for (let x = sx + 2; x + 3 < sx + sw; x += 6) {
    p.r(x, sy - 3, 3, 3, '#d9d2c3');
    p.r(x + 3, sy - 2, 1, 1, '#d9d2c3');
  }
  // tezgâh
  p.r(0, ct, C, 2, '#9a7048');
  p.r(0, ct + 2, C, R - ct - 2, '#4a3222');
  for (let x = 10; x < C; x += 16) p.r(x, ct + 3, 1, R - ct - 3, '#3a2719');
  for (let x = 4; x < C; x += 16) p.r(x, ct + 5, 2, 1, '#9a7048');
  // çaydanlık (iki katlı) + buhar
  const kx = Math.round(C * 0.34),
    bw = 12,
    bh = 9,
    by = ct - bh;
  p.r(kx, by, bw, bh, '#a8acb8');
  p.r(kx, by, 2, bh, '#e4e6ee');
  p.r(kx + bw - 3, by, 3, bh, '#6d7180');
  p.r(kx - 1, by, bw + 2, 1, '#c8ccd6');
  p.r(kx - 2, by + 2, 1, 4, '#2a2a30');
  p.r(kx + bw, by + 3, 2, 1, '#a8acb8');
  p.r(kx + bw + 2, by + 2, 1, 1, '#a8acb8');
  const ux = kx + 2,
    uy = by - 6;
  p.r(ux, uy, 8, 6, '#b4b8c4');
  p.r(ux, uy, 1, 6, '#e4e6ee');
  p.r(ux + 6, uy, 2, 6, '#6d7180');
  p.r(ux + 3, uy - 1, 2, 1, '#2a2a30');
  for (const [dx, dy, c] of [
    [4, -4, '#f3e3cc'],
    [3, -6, '#e6cfb0'],
    [5, -8, '#f3e3cc'],
    [4, -10, '#d9c3a6'],
    [6, -12, '#e6cfb0'],
  ] as const)
    p.r(ux + dx, uy + dy, 1, 1, c);
  // tepsi + ince belli bardaklar
  const tx = kx + bw + 7;
  p.r(tx, ct - 1, 24, 1, '#d6a84a');
  for (let i = 0; i < 4; i++) {
    const gx = tx + 2 + i * 6,
      gy = ct - 7;
    p.r(gx - 1, gy + 5, 5, 1, '#d0ccd4');
    p.r(gx, gy, 3, 1, '#efe6da');
    p.r(gx, gy + 1, 3, 1, '#c13a1c');
    p.r(gx + 1, gy + 2, 1, 1, '#a02c16');
    p.r(gx, gy + 3, 3, 2, '#c13a1c');
    p.r(gx, gy + 1, 1, 1, '#e0602a');
  }
  // ışık süzmesi (tezgâh üstü)
  p.r(kx - 6, ct, 44, 1, '#c99a66');
}

function survivor(p: Canvas) {
  const { C, R } = p,
    fy = Math.round(R * 0.6);
  p.r(0, 0, C, R, '#232836');
  p.r(0, 0, C, Math.round(R * 0.1), '#1a1e28');
  for (let x = 6; x < C; x += 30) {
    p.r(x, Math.round(R * 0.1) - 2, 14, 2, '#d8d4b0');
    p.r(x - 2, Math.round(R * 0.1), 18, 2, '#2c3242');
  }
  // pencere bandı
  const wy = Math.round(R * 0.17),
    wh = Math.round(R * 0.2);
  p.r(0, wy, C, wh, '#2f3a52');
  for (let x = 0, i = 0; x < C; i++) {
    const bw = 5 + Math.floor(hash01(i + 7) * 7),
      bh = 2 + Math.floor(hash01(i + 77) * wh * 0.7);
    p.r(x, wy + wh - bh, bw, bh, '#27304a');
    x += bw + 1;
  }
  for (let x = 0; x < C; x += 16) p.r(x, wy, 1, wh, '#1a1e28');
  p.r(0, wy + wh, C, 1, '#3a4256');
  // zemin
  p.r(0, fy, C, R - fy, '#1b1f28');
  for (let y = fy + 6; y < R; y += 6) p.r(0, y, C, 1, '#222733');
  for (let x = 5; x < C; x += 13) p.r(x, fy, 1, R - fy, '#20242f');
  // masalar + monitörler (sarı post-it)
  for (let dx = 4, i = 0; dx + 22 < C; dx += 38, i++) {
    const dy = fy - 7;
    p.r(dx, dy, 22, 2, '#4b5162');
    p.r(dx + 1, dy + 2, 1, 7, '#2e3340');
    p.r(dx + 20, dy + 2, 1, 7, '#2e3340');
    p.r(dx + 6, dy - 8, 10, 8, '#15171c');
    p.r(dx + 7, dy - 7, 8, 5, '#3d7fa0');
    p.r(dx + 7, dy - 7, 8, 1, '#6fb0cc');
    p.r(dx + 10, dy - 1, 2, 1, '#15171c');
    if (i % 2 === 0) p.r(dx + 14, dy - 7, 2, 2, '#ffd84d');
  }
  // sarı-siyah uyarı şeridi (zemin çizgisi)
  for (let x = 0; x < C; x += 4) {
    p.r(x, fy, 2, 2, '#ffd84d');
    p.r(x + 2, fy, 2, 2, '#15171c');
  }
  // düşman siluetleri (sürü): koyu gövde, sarı gözler, sağdan sarı kenar ışığı
  const n = Math.max(3, Math.floor(C / 24)),
    hgt = clamp(Math.round(R * 0.34), 12, 30);
  for (let i = 0; i < n; i++) {
    const x = Math.round(((i + 0.5) / n) * C + (hash01(i + 3) - 0.5) * 8),
      foot = Math.min(R - 1, fy + 3 + Math.floor(hash01(i + 19) * Math.max(1, R - fy - 4))),
      s = hgt + Math.floor(hash01(i + 23) * 4) - 2;
    grunt(p, x, foot, s, i % 3);
  }
}

function grunt(p: Canvas, x: number, foot: number, s: number, kind: number) {
  const ink = '#0d0f14',
    rim = '#8a7428',
    legH = Math.round(s * 0.34),
    tw = Math.max(5, Math.round(s * 0.36)),
    th = Math.round(s * 0.38),
    hd = Math.max(4, Math.round(s * 0.26)),
    tx = x - Math.floor(tw / 2),
    ty = foot - legH - th,
    hy = ty - hd;
  p.r(tx, foot - legH, 2, legH, ink);
  p.r(tx + tw - 2, foot - legH, 2, legH, ink);
  p.r(tx, ty, tw, th, ink);
  p.r(tx - 1, ty + 1, tw + 2, 2, ink);
  p.r(x - Math.floor(hd / 2), hy, hd, hd, ink);
  p.r(x - Math.floor(hd / 2) + 1, hy - 1, hd - 2, 1, ink);
  // kenar ışığı + gözler
  p.r(tx + tw, ty + 1, 1, th - 1, rim);
  p.r(x + Math.ceil(hd / 2), hy + 1, 1, hd - 2, rim);
  p.r(x - 1, hy + Math.floor(hd / 2) - 1, 1, 1, '#ffd84d');
  p.r(x + 1, hy + Math.floor(hd / 2) - 1, 1, 1, '#ffd84d');
  if (kind === 0) {
    // kollar öne (zombi yürüyüşü)
    p.r(tx + tw, ty + 2, Math.round(s * 0.3), 2, ink);
  } else if (kind === 1) {
    // evrak çantası
    p.r(tx - 4, foot - legH, 4, 3, ink);
    p.r(tx - 3, foot - legH - 1, 2, 1, ink);
  } else {
    // kravat (sarı)
    p.r(x, ty + 1, 1, Math.max(2, th - 3), '#c9a73a');
  }
}

function overtime(p: Canvas) {
  const { C, R } = p,
    hy = Math.round(R * 0.72);
  const sky = ['#07080f', '#0a0b15', '#0e0d1b', '#150f21', '#201024', '#2f1124', '#401423'];
  sky.forEach((c, i) => p.r(0, Math.floor((hy * i) / sky.length), C, Math.ceil(hy / sky.length) + 1, c));
  p.r(0, hy, C, R - hy, '#401423');
  for (let i = 0; i < Math.floor((C * hy) / 160); i++)
    p.r(Math.floor(hash01(i + 101) * C), Math.floor(hash01(i + 211) * hy * 0.6), 1, 1, '#4a4a6a');
  p.disc(Math.round(C * 0.9), Math.round(R * 0.3), clamp(Math.round(R * 0.05), 2, 4), '#b98a96');
  // şehir: bina siluetleri + yanan pencereler (sarı, birkaç kırmızı/mavi), uzun binada kırmızı ikaz ışığı
  for (let x = -2, i = 0; x < C; i++) {
    const bw = 7 + Math.floor(hash01(i + 5) * 10),
      bh = Math.round(R * (0.25 + hash01(i + 55) * 0.4)),
      by = R - bh;
    p.r(x, by, bw, bh, i % 2 ? '#0d0f1a' : '#11142a');
    for (let yy = by + 2; yy < R - 2; yy += 3)
      for (let xx = x + 1; xx < x + bw - 1; xx += 2) {
        const h = hash01(xx * 131 + yy * 7 + i);
        if (h > 0.8) p.r(xx, yy, 1, 1, h > 0.975 ? '#ff8d9c' : h > 0.955 ? '#8fb8ff' : '#ffcf6b');
      }
    if (bh > R * 0.5) {
      p.r(x + Math.floor(bw / 2), by - 3, 1, 3, '#0d0f1a');
      p.r(x + Math.floor(bw / 2), by - 4, 1, 1, '#ff3b52');
    }
    x += bw + (hash01(i + 9) > 0.6 ? 1 : 0);
  }
  // ofis camı: kayıtlar + denizlik
  const step = Math.max(24, Math.round(C / 4));
  for (let x = Math.round(step / 2); x < C; x += step) p.r(x, 0, 2, R, '#05060a');
  p.r(0, Math.round(R * 0.12), C, 2, '#05060a');
  p.r(0, R - 4, C, 4, '#05060a');
  // önde masa: tek açık monitör (kırmızı)
  const mx = Math.round(C * 0.5);
  p.r(mx - 4, R - 6, 30, 2, '#3a1018');
  p.r(mx, R - 8, 26, 2, '#0a0b10');
  p.r(mx + 8, R - 16, 12, 8, '#0a0b10');
  p.r(mx + 9, R - 15, 10, 6, '#e0364f');
  p.r(mx + 9, R - 15, 10, 1, '#ff8d9c');
  p.r(mx + 13, R - 8, 2, 1, '#0a0b10');
}

/** Metin tarafını kademeli karart (pixel bantlar): yan düzende üst bant (ad + tanıtım) ve sol (çipler), sahne düzeninde alt. */
function shade(p: Canvas, side: 'left' | 'bottom') {
  const ink = (a: number) => `rgba(14,12,20,${a})`;
  if (side === 'left') {
    const top = [0.72, 0.66, 0.56, 0.4, 0.22],
      bh = Math.max(1, Math.round((p.R * 0.48) / top.length));
    top.forEach((a, i) => p.r(0, i * bh, p.C, bh, ink(a)));
    const left = [0.34, 0.24, 0.12],
      bw = Math.max(1, Math.round((p.C * 0.42) / left.length));
    left.forEach((a, i) => p.r(i * bw, top.length * bh, bw, p.R, ink(a)));
  } else {
    const y0 = Math.round(p.R * 0.4),
      ramp = [0.42, 0.58, 0.7];
    ramp.forEach((a, i) => p.r(0, y0 + i * 2, p.C, 2, ink(a)));
    p.r(0, y0 + ramp.length * 2, p.C, p.R, ink(0.78));
  }
}

/** sahne düzeninde (büstler üstte) sahnenin çizildiği bant ve altını dolduran zemin rengi */
const STAGE = 0.56;
const FLOOR: Record<ArtMode, string> = { story: '#4a3222', survivor: '#1b1f28', overtime: '#05060a' };

/** Kart sahnesi: `cols`×`rows` sanat pikseli; `side` metnin olduğu yan (karartılır). */
export function modeArt(mode: ArtMode, cols: number, rows: number, side: 'left' | 'bottom'): Px[] {
  const C = Math.max(0, Math.floor(Number.isFinite(cols) ? cols : 0)),
    R = Math.max(0, Math.floor(Number.isFinite(rows) ? rows : 0));
  const p = new Canvas(C, R);
  if (!C || !R) return p.px;
  // sahne düzeninde sahne üst banda sıkışır (metin altta, koyu zeminde)
  const band = side === 'bottom' ? Math.max(1, Math.round(R * STAGE)) : R,
    q = new Canvas(C, band);
  if (mode === 'story') story(q);
  else if (mode === 'survivor') survivor(q);
  else overtime(q);
  p.px.push(...q.px);
  if (band < R) p.r(0, band, C, R - band, FLOOR[mode]);
  shade(p, side);
  return p.px;
}
