/**
 * Çizim maliyeti yardımcıları (saf; docs/engineering/2026-12-18-survivor-density-perf.md). Phaser yok, Vitest'li.
 * Yalnız çizimi etkiler: simülasyon, RNG ve denge değişmez.
 */

/** Kat bloğu taşması: duvar karesi 22, monitör ışığı 64×34; eşya karesi blok kenarından bu kadar taşabilir (dünya px). */
export const CULL_PAD = 48;

/** Blok (pay `CULL_PAD`) görüş dikdörtgenine değiyor mu (`systems/office.ts` ayıklaması). */
export const blockSeen = (
  B: { x: number; y: number; w: number; h: number },
  v: { x: number; y: number; right: number; bottom: number },
) =>
  B.x - CULL_PAD < v.right &&
  B.x + B.w + CULL_PAD > v.x &&
  B.y - CULL_PAD < v.bottom &&
  B.y + B.h + CULL_PAD > v.y;

/** Elips maskesi (satır satır, 1 = dolu): piksel merkezi elipsin içindeyse dolu (`systems/shadow-pool.ts` dokusu). */
export function ellipseMask(w: number, h: number): Uint8Array {
  const m = new Uint8Array(w * h),
    rx = w / 2,
    ry = h / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - rx) / rx,
        dy = (y + 0.5 - ry) / ry;
      if (dx * dx + dy * dy <= 1) m[y * w + x] = 1;
    }
  return m;
}
