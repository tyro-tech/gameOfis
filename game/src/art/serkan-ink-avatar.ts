import type { Pt } from './cel';
import { INK, KEY, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { SERKAN_INK_PAL as P, serkanHead, serkanTorso, Sheet } from './serkan-ink-figure';

/**
 * Hallederiz Serkan'ın avatar karesi (64×72, `INK_AVATAR` çizgileri: tepe 11, çene 46, omuz ≤ 54). Baş ve gövde büyük
 * figürün şekilleridir, yüz hatları bu boya elle basılır: çerçeve 1 px, iris 3 px, tek parlama 2 px. Eşya yok.
 */
const AKEY: Record<string, string> = {
    ...KEY,
    v: P.lid,
    s: P.skinSh,
    h: P.skinHi,
    R: '#a55b4b',
    r: '#cf8b70',
    G: P.glint,
  },
  /** kaş + gözlük + göz: sol üst köşe (22, 22); yakın cam 10, uzak cam 8 sütun (çerçeve dahil) */
  EYES = [
    '...............bbbb...',
    '.............bbbbbbbb.',
    '...bbbbbb....bb....bb.',
    '.bbbbbbbb.............',
    '......................',
    '.llllllllll..llllllll.',
    '.l........l..l......l.',
    '.l.vvvvvv.llll.vvvv.l.',
    '.l.llllllll..l.llllll.',
    '.l.wwEEIwwl..l.wEEIwl.',
    '.l..wEgIw.l..l..EgI.l.',
    '.l........l..l......l.',
    '.l......GGl..l....GGl.',
    '.l.....GG.l..l...GG.l.',
    '..llllllll....llllll..',
  ],
  NOSE = ['hs', 'hs', 'h.s..', 'h.ss.', 'l...l', '.lll.'],
  MOUTH = ['........l', '.RRRRlll.', 'llllll...', '..rrrr...'];

export function serkanAvatar(): InkFrame {
  const { w, h } = INK_AVATAR,
    z = 0.402,
    at: Pt = [32, 0.4],
    pad = new Sheet(w, h, z, at, 1.7);
  pad.shift = [0, -2];
  serkanTorso(pad);
  pad.shift = [0, 0];
  serkanHead(pad);
  pad.stamp(22, 22, EYES, AKEY);
  pad.stamp(33, 33, NOSE, AKEY);
  pad.stamp(30, 40, MOUTH, AKEY);
  // gözlük sapı
  pad.px(INK, 22, 29).px(INK, 21, 29);
  return pad.frame(1, [1, 1]);
}
export const SERKAN_INK_AVATAR: Record<string, () => InkFrame> = { serkan_avatar: serkanAvatar };
