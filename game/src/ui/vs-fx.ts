import Phaser from 'phaser';
import {
  lcg,
  VS_BRANCH_W,
  VS_CORE,
  VS_GLOW,
  VS_GLOW_OUT,
  type FxKind,
  type Line,
  type Pt,
  type Rect,
} from './vs-layout';

/**
 * VS girişinin çizim parçaları (kart F5M; düzen `ui/vs-layout.ts`, akış `ui/vs-intro.ts`): yarı zeminleri (radyal
 * gradyan + yarım ton noktaları), rim konturlu büst dokusu, şimşek şeridi, radyal hız çizgileri, ad plakası, kıvılcım
 * ve imza efekti parçacıkları. Rastgelelik yalnız kozmetik (sabit tohumlu `lcg`); simülasyona dokunmaz.
 */

export const hexN = (s: string | undefined, d: string) => parseInt((s ?? d).slice(1), 16);
const rgb = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
/** `a`'yı `b`'ye `k` oranında karıştır */
export function mix(a: number, b: number, k: number) {
  const A = rgb(a),
    B = rgb(b),
    c = (i: number) => Math.round(A[i] * (1 - k) + B[i] * k);
  return (c(0) << 16) | (c(1) << 8) | c(2);
}
/** düz noktalar → Graphics çokgen girdisi (Phaser yalnız x, y okur) */
export const VP = (a: Pt[]) => a as unknown as Phaser.Math.Vector2[];
const css = (n: number, a = 1) => `rgba(${rgb(n).join(',')},${a})`;

/** Hareketi azalt: Ayarlar'da sarsıntı kapalı ya da sistemde `prefers-reduced-motion` (çakma, titreşim, iz yok) */
export function vsReduced(shake: boolean) {
  return (
    !shake || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

let seq = 0;
/**
 * İki yarının zemini tek tuvalde: her yarı kendi köşesinden radyal gradyan (boss sağ üstte sıcak/koyu, kahraman sol
 * altta kendi rengi), köşeye yakın yarım ton noktaları, kenar karartması. Tuval `q` çözünürlükte (≤ 2), doku anahtarı
 * döner; kart yok olunca çağıran siler.
 */
export function bgTexture(
  scene: Phaser.Scene,
  W: number,
  H: number,
  q: number,
  side: { poly: Pt[]; at: Pt; col: number }[],
) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(W * q));
  cv.height = Math.max(1, Math.round(H * q));
  const g = cv.getContext('2d');
  const key = `vsbg_${++seq}`;
  if (!g) return null;
  g.scale(q, q);
  g.fillStyle = '#07050b';
  g.fillRect(0, 0, W, H);
  const R = Math.hypot(W, H);
  for (const s of side) {
    g.save();
    g.beginPath();
    s.poly.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.clip();
    const gr = g.createRadialGradient(s.at.x, s.at.y, 0, s.at.x, s.at.y, R * 0.95);
    gr.addColorStop(0, css(mix(s.col, 0xffffff, 0.12)));
    gr.addColorStop(0.18, css(mix(s.col, 0x1a0a10, 0.35)));
    gr.addColorStop(0.5, css(mix(s.col, 0x120814, 0.72)));
    gr.addColorStop(1, css(mix(s.col, 0x07050b, 0.93)));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    // yarım ton (manga tramı): köşeye yakın büyük, uzakta küçülüp kaybolur
    const step = 11;
    g.fillStyle = css(0x000000, 0.22);
    g.beginPath(); // tek yol, tek fill (nokta başına fill telefonda pahalı)
    for (let y = 0; y < H + step; y += step)
      for (let x = (y / step) % 2 ? step / 2 : 0; x < W + step; x += step) {
        const d = Math.hypot(x - s.at.x, y - s.at.y) / (R * 0.55),
          rad = (1 - d) * 3.6;
        if (rad > 0.4) {
          g.moveTo(x + rad, y);
          g.arc(x, y, rad, 0, Math.PI * 2);
        }
      }
    g.fill();
    g.restore();
  }
  // kenar karartması
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, R * 0.6);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  scene.textures.addCanvas(key, cv);
  return key;
}

/**
 * Büst + karakter renginde rim konturu (1 büst pikseli tam renk, dışında 1 piksel yarı saydam parıltı). Doku 68×76
 * (büst 2 piksel içeride); önbellekli.
 */
export function rimTexture(scene: Phaser.Scene, src: string, col: number) {
  const key = `vsrim_${src}_${col.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const img = scene.textures.get(src).getSourceImage() as HTMLCanvasElement | HTMLImageElement,
    w = img.width,
    h = img.height,
    P = 2,
    cv = document.createElement('canvas');
  cv.width = w + P * 2;
  cv.height = h + P * 2;
  const g = cv.getContext('2d');
  if (!g) return src;
  g.drawImage(img, P, P);
  const W2 = cv.width,
    H2 = cv.height,
    d = g.getImageData(0, 0, W2, H2),
    a = (x: number, y: number) => (x < 0 || y < 0 || x >= W2 || y >= H2 ? 0 : d.data[(y * W2 + x) * 4 + 3]),
    ring = (src: (x: number, y: number) => boolean) => {
      const out: number[] = [];
      for (let y = 0; y < H2; y++)
        for (let x = 0; x < W2; x++) {
          if (src(x, y)) continue;
          let hit = false;
          for (let dy = -1; dy <= 1 && !hit; dy++)
            for (let dx = -1; dx <= 1 && !hit; dx++) if ((dx || dy) && src(x + dx, y + dy)) hit = true;
          if (hit) out.push(y * W2 + x);
        }
      return out;
    };
  const solid = (x: number, y: number) => a(x, y) > 40,
    r1 = ring(solid),
    s1 = new Set(r1),
    r2 = ring((x, y) => solid(x, y) || s1.has(y * W2 + x)),
    [cr, cg, cb] = rgb(col),
    put = (i: number, al: number) => {
      d.data[i * 4] = cr;
      d.data[i * 4 + 1] = cg;
      d.data[i * 4 + 2] = cb;
      d.data[i * 4 + 3] = al;
    };
  for (const i of r1) put(i, 255);
  for (const i of r2) put(i, 110);
  g.putImageData(d, 0, 0);
  scene.textures.addCanvas(key, cv);
  return key;
}

/** Kırık çizginin x ≤ `cut` kısmı (şimşek soldan sağa akar) */
export function cutLine(pts: Pt[], cut: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x <= cut) {
      out.push(p);
      continue;
    }
    if (i > 0) {
      const a = pts[i - 1],
        t = (cut - a.x) / Math.max(1e-9, p.x - a.x);
      out.push({ x: cut, y: a.y + (p.y - a.y) * t });
    }
    break;
  }
  return out;
}

/** Şerit: kırık çizgiyi dikeyde [a, b] kaydırarak dolu çokgen (x'te artan çizgi için) */
function ribbon(g: Phaser.GameObjects.Graphics, pts: Pt[], a: number, b: number, col: number, al: number) {
  if (pts.length < 2 || al <= 0) return;
  const poly = [
    ...pts.map((p) => ({ x: p.x, y: p.y + a })),
    ...[...pts].reverse().map((p) => ({ x: p.x, y: p.y + b })),
  ];
  g.fillStyle(col, al).fillPoints(VP(poly), true);
}
/** Dal (x'te artmayabilir): parçalar boyunca kalın çizgi + eklem daireleri */
function stroke(g: Phaser.GameObjects.Graphics, pts: Pt[], w: number, col: number, al: number) {
  if (pts.length < 2 || al <= 0) return;
  g.lineStyle(w, col, al);
  for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  g.fillStyle(col, al);
  for (const p of pts) g.fillCircle(p.x, p.y, w / 2);
}

/**
 * Ana şimşek: üstte boss rengi parıltı, altta kahraman rengi, ortada kalın beyaz çekirdek. `halo` (0–1): yeniden
 * çakmada çekirdeğin çevresinde lokal beyaz parıltı (tam ekran değil). `k` genel alfa (titreşim).
 */
export function drawBolt(
  g: Phaser.GameObjects.Graphics,
  pts: Pt[],
  bossCol: number,
  heroCol: number,
  k: number,
  halo: number,
) {
  const C = VS_CORE,
    G = VS_GLOW;
  ribbon(g, pts, -(C + G + VS_GLOW_OUT), 0, bossCol, 0.22 * k);
  ribbon(g, pts, 0, C + G + VS_GLOW_OUT, heroCol, 0.22 * k);
  ribbon(g, pts, -(C + G), 0, bossCol, 0.9 * k);
  ribbon(g, pts, 0, C + G, heroCol, 0.9 * k);
  if (halo > 0) ribbon(g, pts, -(C + 7), C + 7, 0xffffff, 0.5 * halo * k);
  ribbon(g, pts, -C, C, 0xffffff, k);
  ribbon(g, pts, -1, 1, 0xfffbe0, k);
}
/** İnce dal: yarı rengi parıltı + beyaz çekirdek */
export function drawBranch(g: Phaser.GameObjects.Graphics, pts: Pt[], col: number, k: number) {
  stroke(g, pts, VS_BRANCH_W, col, 0.5 * k);
  stroke(g, pts, 3.5, 0xffffff, 0.95 * k);
}

/** Şimşeğe titreşim: iç noktalar ± `j` px (uçlar sabit) */
export function jitter(pts: Pt[], j: number, rnd: () => number): Pt[] {
  return pts.map((p, i) =>
    i === 0 || i === pts.length - 1 ? p : { x: p.x, y: p.y + (rnd() - 0.5) * 2 * j },
  );
}

export interface Ray {
  a: number;
  o: number;
  len: number;
  w: number;
  v: number;
  al: number;
  max: number;
}
/** Köşeden yayılan hız çizgileri: açı aralığı [a0, a1], her biri yarıda kalacak uzunlukta (`stop`) */
export function makeRays(
  a0: number,
  a1: number,
  n: number,
  span: number,
  stop: (d: Pt) => number,
  seed: number,
): Ray[] {
  const rnd = lcg(seed),
    out: Ray[] = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + rnd() * 0.8)) / n,
      d = { x: Math.cos(a), y: Math.sin(a) },
      max = Math.min(span, stop(d));
    if (max < 40) continue;
    out.push({
      a,
      o: rnd() * max,
      len: 50 + rnd() * 150,
      w: 2 + rnd() * 5,
      v: 700 + rnd() * 900,
      al: 0.1 + rnd() * 0.2,
      max,
    });
  }
  return out;
}
/** Işınları çiz (`dt` ile ilerlet): ince uçlu üçgenler, köşeden dışa akar */
export function drawRays(g: Phaser.GameObjects.Graphics, o: Pt, rays: Ray[], col: number, dt: number) {
  for (const r of rays) {
    r.o = (r.o + r.v * dt) % (r.max + r.len);
    const s1 = Math.min(r.max, r.o),
      s0 = Math.max(0, r.o - r.len);
    if (s1 - s0 < 4) continue;
    const c = Math.cos(r.a),
      s = Math.sin(r.a),
      nx = -s * r.w * 0.5,
      ny = c * r.w * 0.5,
      w0 = 0.15; // iç uç ince
    g.fillStyle(col, r.al).fillPoints(
      VP([
        { x: o.x + c * s0 - nx * w0, y: o.y + s * s0 - ny * w0 },
        { x: o.x + c * s1 - nx, y: o.y + s * s1 - ny },
        { x: o.x + c * s1 + nx, y: o.y + s * s1 + ny },
        { x: o.x + c * s0 + nx * w0, y: o.y + s * s0 + ny * w0 },
      ]),
      true,
    );
  }
}

/** Taban doğrusunun yönü (soldan sağa birim vektör) */
export const lineDir = (b: Line) => {
  const l = Math.hypot(1, b.m);
  return { x: 1 / l, y: b.m / l };
};

/**
 * Dövüş oyunu ad plakası: eğik şerit (paralelkenar), kalın kontur, alt şerit koyu, gölge. Kap sol üst orijinli değil:
 * (0, 0) plakanın `align` köşesi (sol ya da sağ üst). `w`, `h` plaka boyu.
 */
export function namePlate(
  scene: Phaser.Scene,
  w: number,
  h: number,
  col: number,
  align: 'left' | 'right',
): Phaser.GameObjects.Container {
  const k = Math.round(h * 0.35), // eğiklik
    x0 = align === 'left' ? 0 : -w,
    pp = (dx: number, dy: number) => [
      { x: x0 + k + dx, y: dy },
      { x: x0 + w + dx, y: dy },
      { x: x0 + w - k + dx, y: h + dy },
      { x: x0 + dx, y: h + dy },
    ],
    g = scene.add.graphics();
  g.fillStyle(0x000000, 0.55).fillPoints(VP(pp(6, 6)), true);
  g.fillStyle(col, 1).fillPoints(VP(pp(0, 0)), true);
  // alt koyu şerit + üst ince parlak çizgi
  const lo = Math.round(h * 0.62);
  g.fillStyle(mix(col, 0x15111c, 0.45), 1).fillPoints(
    VP([
      { x: x0 + k - (k * lo) / h, y: lo },
      { x: x0 + w - (k * lo) / h, y: lo },
      { x: x0 + w - k, y: h },
      { x: x0, y: h },
    ]),
    true,
  );
  g.fillStyle(mix(col, 0xffffff, 0.55), 1).fillRect(x0 + k + 2, 3, w - k - 8, 2);
  g.lineStyle(3, 0x15111c, 1).strokePoints(VP(pp(0, 0)), true, true);
  return scene.add.container(0, 0, [g]);
}

export { VS_POSE, type FxKind } from './vs-layout';

export interface Part {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  t: number;
  s: number;
  col: number;
  rot: number;
  vr: number;
  /**
   * 0 kare, 1 dikdörtgen (kâğıt/kart; `k` en/boy), 2 yıldız (artı), 3 çarpma parlaması (dolu 4 köşeli yıldız, büyür),
   * 4 yatay ışın çizgisi (tarama; boy `s × k`)
   */
  shape: 0 | 1 | 2 | 3 | 4;
  /** şekil oranı (1: dikdörtgen boy/en, 4: çizgi boy/kalınlık); yoksa 1,4 / 8 */
  k?: number;
}

/** İmza efekti parçacıkları: (x, y) ekranda çıkış, `dir` saçılma yönü (karşı tarafa doğru) */
export function burstFx(kind: FxKind, x: number, y: number, col: number, dir: Pt, rnd: () => number): Part[] {
  const out: Part[] = [],
    add = (p: Partial<Part>) =>
      out.push({ x, y, vx: 0, vy: 0, g: 0, life: 0.6, t: 0, s: 4, col, rot: 0, vr: 0, shape: 0, ...p });
  const hi = mix(col, 0xffffff, 0.55);
  if (kind === 'clock') {
    // kadran: 12 tik işareti dışa doğru (her 3'üncü kalın ve açık), ortada iki akrep-yelkovan çizgisi
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      add({
        x: x + Math.cos(a) * 10,
        y: y + Math.sin(a) * 10,
        vx: Math.cos(a) * 230,
        vy: Math.sin(a) * 230,
        life: 0.5,
        s: i % 3 ? 4 : 7,
        shape: 1,
        k: 2.2,
        rot: a + Math.PI / 2,
        col: i % 3 ? col : hi,
      });
    }
    for (const [a, L] of [
      [-Math.PI / 2, 26],
      [-Math.PI / 6, 18],
    ] as const)
      add({
        x: x + (Math.cos(a) * L) / 2,
        y: y + (Math.sin(a) * L) / 2,
        life: 0.55,
        s: L,
        k: 0.15,
        shape: 4,
        rot: a,
        col: 0xffffff,
      });
    return out;
  }
  if (kind === 'scan') {
    // göz yarığından iki yana yatay tarama ışını + ince kıvılcım
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      add({
        x: x + side * (6 + rnd() * 8),
        y: y + (rnd() - 0.5) * 6,
        vx: side * (420 + rnd() * 360),
        vy: (rnd() - 0.5) * 40,
        life: 0.3 + rnd() * 0.15,
        s: 3,
        k: 8 + rnd() * 8,
        shape: 4,
        col: i % 3 ? col : 0xffffff,
      });
    }
    return out;
  }
  const n =
    kind === 'zap'
      ? 16
      : kind === 'paper' || kind === 'cards' || kind === 'chart'
        ? 10
        : kind === 'glint'
          ? 12
          : 22;
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(dir.y, dir.x) + (rnd() - 0.5) * 1.8,
      sp = 160 + rnd() * 260;
    if (kind === 'drops')
      add({
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 220,
        g: 900,
        life: 0.6 + rnd() * 0.35,
        s: 4 + rnd() * 4,
      });
    else if (kind === 'zap')
      add({
        vx: Math.cos(a * 3 + i) * sp * 1.4,
        vy: Math.sin(a * 3 + i) * sp * 1.4,
        life: 0.22 + rnd() * 0.18,
        s: 3,
        shape: 2,
        col: i % 3 ? col : 0xffffff,
      });
    else if (kind === 'paper' || kind === 'cards')
      add({
        vx: Math.cos(a) * sp * 0.9,
        vy: Math.sin(a) * sp * 0.9 - 120,
        g: 260,
        life: 0.8 + rnd() * 0.4,
        s: kind === 'cards' ? 9 : 11,
        shape: 1,
        rot: rnd() * 6,
        vr: (rnd() - 0.5) * 14,
      });
    else if (kind === 'ice')
      add({
        vx: Math.cos(a) * sp * 0.7,
        vy: -200 - rnd() * 260,
        g: 700,
        life: 0.6 + rnd() * 0.3,
        s: 5 + rnd() * 4,
        rot: rnd() * 6,
        vr: (rnd() - 0.5) * 10,
        shape: i % 4 === 0 ? 2 : 1,
        col: i % 4 === 0 ? 0xffffff : col,
      });
    else if (kind === 'chart')
      // not grafiği: boyu artan çubuklar karşı tarafa saçılır (kalemin ucundan)
      add({
        vx: Math.cos(a) * sp * 0.8,
        vy: Math.sin(a) * sp * 0.8 - 160,
        g: 420,
        life: 0.7 + rnd() * 0.3,
        s: 5,
        k: 1.4 + (i % 5) * 0.7,
        shape: 1,
        rot: 0,
        vr: 0,
        col: i % 3 === 2 ? hi : col,
      });
    else if (kind === 'glint')
      // altın parıltı: kravattan yükselen küçük yıldızlar
      add({
        x: x + (rnd() - 0.5) * 18,
        y: y + (rnd() - 0.5) * 22,
        vx: (rnd() - 0.5) * 140 + Math.cos(a) * 60,
        vy: -90 - rnd() * 160,
        life: 0.5 + rnd() * 0.35,
        s: i % 3 ? 4 : 10,
        shape: i % 3 ? 2 : 3,
        rot: rnd(),
        col: i % 2 ? col : hi,
      });
    else if (kind === 'code')
      add({
        vx: (rnd() - 0.5) * 120,
        vy: -120 - rnd() * 220,
        life: 0.6 + rnd() * 0.3,
        s: 4 + Math.floor(rnd() * 2) * 2,
      });
    else add({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + rnd() * 0.25, s: 4, shape: 2 });
  }
  return out;
}

/** Parçacıkları adımla ve çiz (ömrü biten silinir) */
export function stepParts(g: Phaser.GameObjects.Graphics, parts: Part[], dt: number) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) {
      parts.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    const al = Math.min(1, 2.2 * (1 - p.t / p.life)),
      s = p.s;
    if (p.shape === 3) {
      const R = s * (0.6 + 0.6 * (p.t / p.life)),
        r0 = R * 0.22,
        pts: Pt[] = [];
      for (let k = 0; k < 8; k++) {
        const a = p.rot + (k * Math.PI) / 4,
          rr = k % 2 ? r0 : R;
        pts.push({ x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr });
      }
      g.fillStyle(p.col, al * 0.9).fillPoints(VP(pts), true);
    } else if (p.shape === 0)
      g.fillStyle(p.col, al).fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    else if (p.shape === 4) {
      // ışın çizgisi: `rot` yönünde `s × k` boy (rot yoksa yatay), `s` kalınlık; scan'de boy `k`, kalınlık `s`
      const L = p.k != null && p.k > 1 ? s * p.k : s,
        th = p.k != null && p.k > 1 ? Math.max(2, s - 1) : Math.max(2, Math.round(s * (p.k ?? 0.15))),
        c = Math.cos(p.rot),
        sn = Math.sin(p.rot);
      g.lineStyle(th, p.col, al).lineBetween(
        p.x - (c * L) / 2,
        p.y - (sn * L) / 2,
        p.x + (c * L) / 2,
        p.y + (sn * L) / 2,
      );
    } else if (p.shape === 2) {
      g.fillStyle(p.col, al);
      g.fillRect(Math.round(p.x - s * 1.5), Math.round(p.y - 1), s * 3, 2);
      g.fillRect(Math.round(p.x - 1), Math.round(p.y - s * 1.5), 2, s * 3);
    } else {
      const c = Math.cos(p.rot),
        sn = Math.sin(p.rot),
        hw = s * 0.5,
        hh = s * 0.5 * (p.k ?? 1.4),
        pt = (x: number, y: number) => ({ x: p.x + x * c - y * sn, y: p.y + x * sn + y * c }),
        poly = [pt(-hw, -hh), pt(hw, -hh), pt(hw, hh), pt(-hw, hh)];
      g.fillStyle(p.col, al).fillPoints(VP(poly), true);
      g.lineStyle(1, 0x15111c, al * 0.8).strokePoints(VP(poly), true, true);
    }
  }
}

/** Kıvılcımlar: kesit üzerinde rastgele noktadan kısa ömürlü sıçrama */
export function sparkAt(pts: Pt[], rnd: () => number, cols: number[]): Part | null {
  if (pts.length < 2) return null;
  const i = 1 + Math.floor(rnd() * (pts.length - 1)),
    a = pts[i - 1],
    b = pts[i],
    t = rnd(),
    an = rnd() * Math.PI * 2,
    sp = 90 + rnd() * 220;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    vx: Math.cos(an) * sp,
    vy: Math.sin(an) * sp - 60,
    g: 600,
    life: 0.22 + rnd() * 0.3,
    t: 0,
    s: 2 + Math.floor(rnd() * 3),
    col: cols[Math.floor(rnd() * cols.length)],
    rot: 0,
    vr: 0,
    shape: 0,
  };
}

/** Rect'i (balon) merkezine göre: tam sayı merkez */
export const center = (b: Rect) => ({ x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) });
