/**
 * T27 BEDO AI göz lazeri: çizim (YALNIZ GÖRSEL; süre, hat, hasar `boss-attacks.json` + `boss-attacks.ts beamStep`).
 *
 * - Zemin (`drawBossTells`'in zemin Graphics'i, karakterlerin altında): uyarıda hattın iki kenarı (koyu altlık + camgöbeği,
 *   hasar dikdörtgeninin kendisi) + ortada dışa dolan kesikler + hattı tarayan dik çubuk (iki tur); ışında aynı
 *   dikdörtgen opak camgöbeği, beyaz çekirdek ve dışa akan tarama çizgileri. Yarı saydam dolgu ve yanıp sönme yok.
 * - Göz (sahne başına tek Graphics, Bedo sprite'ının hemen önünde): iki göz yarığı sprite karesinden ölçülü
 *   (`BEDO_EYE`, yürüyüş karesinin 1 px inişi dahil); uyarıda yarıklar parlar, ışında gözden hattın başına inen kısa
 *   ışın. Konum `spritePoint` (Phaser atlas aynalaması çizim orijini etrafında; boss ölçeği `fxUp` dahil).
 *
 * Saf kısım (`eyeRow`, `eyeSlits`, `scanAt`, `beamTicks`) Vitest `boss-laser-art.test.ts`.
 */
import type Phaser from 'phaser';
import { BEDO_EYES } from '../art/bedo-art';
import { laserRect, type AtkDef, type BeamState } from './boss-attacks';
import { aimDashes, spritePoint } from './boss-tell-art';

/**
 * `bedo_<i>` / `bedoA_<i>` karelerinde (56×56, çapa 28 × 53) göz yarıkları: sol x 28–30, sağ x 33–36; satır kare 0/3'te
 * 14, yürüyüşün yukarı karesi 1/2'de 13 (sakin ve öfkeli kareler aynı).
 */
export const BEDO_EYE = { slits: [[28, 30] as const, [33, 36] as const], rows: [14, 13, 13, 14] } as const;
/** Gözden inen ışının zemine değdiği yer: hattın başından bu kadar sanat pikseli ileride (gövdenin önü). */
export const DROP_ART = 18;

/** Kare adından göz satırı (`bedoA_2` → 13); bilinmeyen kare → 0. karenin satırı. */
export function eyeRow(frame: string | undefined): number {
  const m = /_(\d+)$/.exec(frame ?? '');
  const i = m ? +m[1] : 0;
  return BEDO_EYE.rows[i] ?? BEDO_EYE.rows[0];
}

/**
 * İki göz yarığının dünya dikdörtgenleri [x, y, w, h] (sprite ölçeğinde, aynalı karede yer değiştirir) ve gözlerin
 * ortası. Sprite konumu `x, y`, çizim orijini `dox, doy` (piksel), `sc` mutlak ölçek.
 */
export function eyeSlits(
  x: number,
  y: number,
  dox: number,
  doy: number,
  sc: number,
  flip: boolean,
  frame: string | undefined,
): { rects: [number, number, number, number][]; cx: number; cy: number } {
  // v2 kareleri göz yerini kendileri verir (art/bedo-art.ts); eski atlas karesi 1 px'lik satırla
  const E = BEDO_EYES[frame ?? ''] ?? { slits: BEDO_EYE.slits, row: eyeRow(frame), h: 1 },
    row = E.row,
    rects = E.slits.map(([a, b]) => {
      const [x0] = spritePoint(x, y, dox, doy, sc, flip, a, row),
        [x1, yc] = spritePoint(x, y, dox, doy, sc, flip, b, row),
        l = Math.min(x0, x1) - sc / 2;
      return [l, yc - sc / 2, Math.abs(x1 - x0) + sc, sc * E.h] as [number, number, number, number];
    }),
    [cx, cy] = spritePoint(
      x,
      y,
      dox,
      doy,
      sc,
      flip,
      (E.slits[0][1] + E.slits[1][0]) / 2,
      row + (E.h - 1) / 2,
    );
  return { rects, cx, cy };
}

/** Uyarıda hattı tarayan dik çubuğun başlangıçtan uzaklığı: uyarı boyunca iki tur (u 0 → 1). NaN → 0. */
export function scanAt(len: number, u: number): number {
  if (!(len > 0) || !Number.isFinite(u)) return 0;
  const k = Math.min(1, Math.max(0, u)) * 2;
  return len * (k >= 2 ? 1 : k % 1);
}

/** Işında dışa akan tarama çizgileri: `gap` aralıkla, `t` sn'de `speed` px/sn kayar; [0, len] içinde. */
export function beamTicks(len: number, t: number, gap = 8, speed = 60): number[] {
  if (!(len > 0) || !(gap > 0)) return [];
  const off = ((((Number.isFinite(t) ? t : 0) * speed) % gap) + gap) % gap,
    out: number[] = [];
  for (let d = off; d <= len; d += gap) out.push(d);
  return out;
}

const INK = 0x15171c,
  CYAN = 0x2fd0ff,
  DEEP = 0x1386b8,
  PALE = 0xbff4ff,
  CORE = 0xf2fdff;

const EYE_G = new WeakMap<Phaser.Scene, Phaser.GameObjects.Graphics>();
/** Göz katmanı (sahne başına; restart'ta yeniden kurulur). */
function eyeLayer(scene: Phaser.Scene) {
  let g = EYE_G.get(scene);
  if (!g || !g.active) {
    g = scene.add.graphics();
    EYE_G.set(scene, g);
  }
  return g;
}
/** Her kare başında göz katmanını temizle (lazer yoksa boş kalır). */
export function laserBegin(scene: Phaser.Scene) {
  const g = EYE_G.get(scene);
  if (g?.active) g.clear();
}

interface BossLike {
  x: number;
  y: number;
  spr?: Phaser.GameObjects.Sprite;
}

/**
 * Lazerin bu karesi: `ground` zemin Graphics'i, `F` uyarı çizgisi kalınlığı (`fxUp`), `rt` gerçek saat (yalnız
 * akış hızı). Hat `laserRect` (isabetle aynı dikdörtgen); göz sprite'a bağlı.
 */
export function drawLaser(
  scene: Phaser.Scene,
  ground: Phaser.GameObjects.Graphics,
  e: BossLike,
  d: AtkDef,
  b: BeamState,
  F: number,
) {
  const T = d.tele / 1000,
    len = d.len ?? 0,
    w = d.w ?? 0,
    ox = e.x,
    oy = e.y + (d.oy ?? 0),
    ux = Math.cos(b.a),
    uy = Math.sin(b.a),
    nx = -uy,
    ny = ux,
    tell = b.t < T,
    u = tell ? Math.max(0, b.t / T) : 1;
  if (!Number.isFinite(ux) || !Number.isFinite(ox + oy) || !(len > 0)) return;
  const pts = laserRect(ox, oy, b.a, len, w) as Phaser.Math.Vector2[];
  if (tell) {
    // kenarlar: hasar dikdörtgeninin uzun kenarları, baştan sona (koyu altlık + camgöbeği; son %30 açık renk)
    const hot = u >= 0.7;
    for (const [lw, c] of [
      [F + 2, INK],
      [F, hot ? PALE : CYAN],
    ] as const) {
      ground.lineStyle(lw, c, 1);
      ground
        .lineBetween(pts[0].x, pts[0].y, pts[1].x, pts[1].y)
        .lineBetween(pts[3].x, pts[3].y, pts[2].x, pts[2].y);
    }
    // orta kesikler dışa dolar (süre göstergesi), tarama çubuğu hattı iki kez geçer
    ground.lineStyle(F, CYAN, 1);
    for (const [d0, d1] of aimDashes(len, u))
      ground.lineBetween(ox + ux * d0, oy + uy * d0, ox + ux * d1, oy + uy * d1);
    const s = scanAt(len, u),
      sx = ox + ux * s,
      sy = oy + uy * s;
    ground
      .lineStyle(2 * F, PALE, 1)
      .lineBetween(sx - (nx * w) / 2, sy - (ny * w) / 2, sx + (nx * w) / 2, sy + (ny * w) / 2);
  } else {
    // ışın: aynı dikdörtgen opak, beyaz çekirdek (w/3), akan koyu tarama çizgileri, koyu dış çizgi
    ground.fillStyle(CYAN, 1).fillPoints(pts, true);
    const cw = Math.max(1, w / 3);
    ground.fillStyle(CORE, 1).fillPoints(laserRect(ox, oy, b.a, len, cw) as Phaser.Math.Vector2[], true);
    ground.lineStyle(1, DEEP, 1);
    for (const k of beamTicks(len, b.t - T)) {
      const x = ox + ux * k,
        y = oy + uy * k;
      ground.lineBetween(x + (nx * cw) / 2, y + (ny * cw) / 2, x + (nx * w) / 2, y + (ny * w) / 2);
      ground.lineBetween(x - (nx * cw) / 2, y - (ny * cw) / 2, x - (nx * w) / 2, y - (ny * w) / 2);
    }
    ground.lineStyle(F, INK, 1).strokePoints(pts, true);
  }
  // göz: sprite'a bağlı (aynalama + yürüyüş karesi), sprite'ın hemen önünde
  const sp = e.spr;
  if (!sp?.active) return;
  // lazer süresince yüz hatta döner (GameScene yüzü oyuncuya çevirir; yalnız çizim, render'dan sonra)
  sp.setFlipX(ux < 0);
  const sc = Math.abs(sp.scaleX) || 1,
    eye = eyeSlits(sp.x, sp.y, sp.displayOriginX, sp.displayOriginY, sc, sp.flipX, sp.frame?.name),
    // göz parlaması karenin rengi (öfkede kırmızı); hat ve ışın camgöbeği kalır
    lit = BEDO_EYES[sp.frame?.name ?? '']?.col ?? { core: CORE, main: CYAN, pale: PALE },
    g = eyeLayer(scene).setDepth(sp.depth + 0.03);
  g.fillStyle(tell && u < 0.5 ? lit.main : lit.core, 1);
  for (const [x, y, rw, rh] of eye.rects) g.fillRect(x, y, rw, rh);
  // parlama: göz ortasında artı (kol 1 → 3 sanat pikseli)
  const arm = Math.round(1 + 2 * u) * sc,
    px = sc;
  g.fillStyle(tell ? lit.main : lit.pale, 1)
    .fillRect(eye.cx - arm - px / 2, eye.cy - px / 2, 2 * arm + px, px)
    .fillRect(eye.cx - px / 2, eye.cy - arm - px / 2, px, 2 * arm + px);
  if (!tell) {
    // gözden hattın başına inen ışın (gövdenin önünde; isabet zemindeki hatta)
    const k = Math.min(len, DROP_ART * sc),
      gx = ox + ux * k,
      gy = oy + uy * k;
    g.lineStyle(2 * px, CYAN, 1).lineBetween(eye.cx, eye.cy, gx, gy);
    g.lineStyle(px, CORE, 1).lineBetween(eye.cx, eye.cy, gx, gy);
  }
}
