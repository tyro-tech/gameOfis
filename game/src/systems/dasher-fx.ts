import type Phaser from 'phaser';
import { ED } from '../data';
import type { Enemy } from '../scenes/GameScene';
import { dashBand, dashEnd, teleK } from './dasher';

/**
 * Atılan düşmanın çizimi (yalnız görsel; simülasyon `systems/dasher.ts`). Yerde hat: uyarı boyunca kilitli yönde
 * menzil boyu şerit (genişlik = temas alanı, `dashBand`), uyarı ilerledikçe dolar; ucunda menzil çizgisi. Atılırken
 * kalan yol soluk kalır. Çizgi kalınlıkları tam dünya birimi (zoom tam sayı → tam cihaz pikseli).
 */
const BAND = 0xff7a3a,
  EDGE = 0xffd2a8,
  TIP = 0xfff4e0;

export function drawDashTells(g: Phaser.GameObjects.Graphics, en: readonly Enemy[]) {
  g.clear();
  for (const e of en) {
    const s = e.dsh;
    if (!s || e.dead || (s.st !== 'tele' && s.st !== 'dash')) continue;
    const D = ED[e.type]?.dash;
    if (!D) continue;
    const tele = s.st === 'tele',
      u = tele ? teleK(s, D) : 1,
      rem = tele ? D.len : Math.max(0, D.len - s.went),
      end = tele ? dashEnd(s, D, e.x, e.y) : { x: e.x + s.ux * rem, y: e.y + s.uy * rem },
      w = dashBand(s, e.r),
      nx = -s.uy * w,
      ny = s.ux * w;
    if (!Number.isFinite(end.x + end.y + nx + ny) || rem <= 0) continue;
    const quad = (x0: number, y0: number, x1: number, y1: number) => {
      g.beginPath();
      g.moveTo(x0 + nx, y0 + ny);
      g.lineTo(x1 + nx, y1 + ny);
      g.lineTo(x1 - nx, y1 - ny);
      g.lineTo(x0 - nx, y0 - ny);
      g.closePath();
      g.fillPath();
    };
    // şerit: tüm menzil soluk, uyarı ilerledikçe baştan uca dolar
    g.fillStyle(BAND, tele ? 0.16 : 0.1);
    quad(e.x, e.y, end.x, end.y);
    if (tele) {
      g.fillStyle(BAND, 0.3);
      quad(e.x, e.y, e.x + s.ux * D.len * u, e.y + s.uy * D.len * u);
    }
    // kenarlar (1 birim) ve uçtaki menzil çizgisi (2 birim)
    g.lineStyle(1, EDGE, tele ? 0.75 : 0.35);
    g.lineBetween(e.x + nx, e.y + ny, end.x + nx, end.y + ny);
    g.lineBetween(e.x - nx, e.y - ny, end.x - nx, end.y - ny);
    g.lineStyle(2, TIP, tele ? 0.9 : 0.45);
    g.lineBetween(end.x + nx, end.y + ny, end.x - nx, end.y - ny);
    // orta kesik çizgi: yön (8 birim çizgi, 6 boşluk)
    if (tele) {
      g.lineStyle(1, TIP, 0.8);
      for (let a = 4; a < D.len - 4; a += 14) {
        const b = Math.min(D.len - 4, a + 8);
        g.lineBetween(e.x + s.ux * a, e.y + s.uy * a, e.x + s.ux * b, e.y + s.uy * b);
      }
    }
  }
}

/** Sakin kipte (yanıp sönmeyi azalt) uyarı: sabit sıcak aydınlanma (ADD tint), yanıp sönme yok. */
export const DASH_CALM_GLOW = 0x45280e;

/**
 * Uyarı parlaması: uyarıdayken yanıp sönen beyaz FILL; sıklık uyarı ilerledikçe artar (null = parlama yok).
 * `calm` (Ayarlar → yanıp sönmeyi azalt): uyarı boyunca sabit `DASH_CALM_GLOW` (çağıran ADD kipiyle uygular); zemin şeridi
 * (`drawDashTells`) zaten uyarıyı taşır, bilgi kaybolmaz.
 */
export function dashGlow(e: Enemy, calm = false): number | null {
  const s = e.dsh;
  if (!s || s.st !== 'tele') return null;
  const D = ED[e.type]?.dash;
  if (!D) return null;
  if (calm) return DASH_CALM_GLOW;
  const u = teleK(s, D);
  return Math.floor(s.t * (8 + 14 * u)) % 2 === 0 ? 0xfff1d6 : null;
}
