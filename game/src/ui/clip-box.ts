/** `ui/clip.ts` makas kutusunun saf hesabı (Phaser'sız; birim testli). */

/** Cihaz pikseli kutusu, sol üst orijin. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** İki kutunun kesişimi (tam piksel, boşsa 0 boyut). Saf; birim testli. */
export function intersectBox(a: Box, b: Box): Box {
  const x0 = Math.max(a.x, b.x),
    y0 = Math.max(a.y, b.y),
    x1 = Math.min(a.x + a.w, b.x + b.w),
    y1 = Math.min(a.y + a.h, b.y + b.h);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

/**
 * Dünya dikdörtgenini (x, y, w, h) görünüm matrisiyle (a, d ölçek; e, f öteleme; dönme yok) cihaz pikseli kutusuna
 * çevirir; kenarlar en yakın piksele. Saf; birim testli.
 */
export function worldRectToBox(
  m: { a: number; b: number; c: number; d: number; e: number; f: number },
  r: Box,
): Box {
  const xa = m.a * r.x + m.c * r.y + m.e,
    ya = m.b * r.x + m.d * r.y + m.f,
    xb = m.a * (r.x + r.w) + m.c * (r.y + r.h) + m.e,
    yb = m.b * (r.x + r.w) + m.d * (r.y + r.h) + m.f;
  const x0 = Math.round(Math.min(xa, xb)),
    y0 = Math.round(Math.min(ya, yb)),
    x1 = Math.round(Math.max(xa, xb)),
    y1 = Math.round(Math.max(ya, yb));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
