import { describe, expect, it } from 'vitest';
import type { StageMove } from './stage-move-kit';
import { ERHAN_MOVE } from './stage-erhan-move';
import { HALE_MOVE } from './stage-hale-move';
import { HUSEYIN_MOVE } from './stage-huseyin-move';
import { IBO_MOVE } from './stage-ibo-move';
import { MAHMUT_MOVE } from './stage-mahmut-move';
import { MEHMET_MOVE } from './stage-mehmet-move';
import { MURAT_MOVE } from './stage-murat-move';
import { NURI_MOVE } from './stage-nuri-move';
import { PINAR_MOVE } from './stage-pinar-move';
import { SERKAN_MOVE } from './stage-serkan-move';
import { TIMUR_MOVE } from './stage-timur-move';

/** İmza hareketinin sözleşmesi (kareler çizilmez: kare başı 1–5 sn). Yeni karakter = bir satır. */
const MOVES: Record<string, StageMove> = {
  pinar: PINAR_MOVE,
  timur: TIMUR_MOVE,
  erhan: ERHAN_MOVE,
  hale: HALE_MOVE,
  huseyin: HUSEYIN_MOVE,
  ibo: IBO_MOVE,
  mahmut: MAHMUT_MOVE,
  mehmet: MEHMET_MOVE,
  murat: MURAT_MOVE,
  nuri: NURI_MOVE,
  serkan: SERKAN_MOVE,
};

describe('boydan figürün imza hareketi', () => {
  it.each(Object.entries(MOVES))('%s: 6–9 kare, 0,9–1,2 sn, vuruş en kısa kare', (_, m) => {
    const total = m.ms.reduce((a, b) => a + b, 0);
    expect(m.ms).toHaveLength(m.frames.length);
    expect(m.frames.length).toBeGreaterThanOrEqual(6);
    expect(m.frames.length).toBeLessThanOrEqual(9);
    expect(total).toBeGreaterThanOrEqual(900);
    expect(total).toBeLessThanOrEqual(1200);
    // önce hazırlık, sonra vuruş; ardından en az üç kare savrulma ve oturma
    expect(m.hit).toBeGreaterThanOrEqual(1);
    expect(m.frames.length - m.hit).toBeGreaterThan(3);
    expect(m.ms[m.hit]).toBe(Math.min(...m.ms));
  });
});
