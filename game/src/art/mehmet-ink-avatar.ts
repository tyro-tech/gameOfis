import type { Pt } from './cel';
import { KEY, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { earpiece, MEHMET_INK_PAL as P, mehmetHead, mehmetTorso, SuitPad } from './mehmet-ink-figure';

/**
 * Ajan Mehmet'in avatar karesi (64×72, `INK_AVATAR` çizgileri: tepe 11, çene 46, omuz ≤ 54). Baş, kablo ve gövde büyük
 * figürün şekilleridir; kaş, gözlük, burun ve cetvel ağız bu boya elle basılır. Eşya yok.
 */
const AKEY: Record<string, string> = {
    ...KEY,
    s: P.skinSh,
    h: P.skinHi,
    L: P.lens,
    j: P.lensLo,
    G: P.glint,
    r: P.lip,
  },
  /** kaş + gözlük: sol üst köşe (21, 25); yakın cam 10, uzak cam 9 sütun, camda iki eğik parlama pikseli */
  EYES = [
    '..llllllll...llllllll..',
    '.......................',
    'lllllllllllllllllllllll',
    'ljjjjjjjjjjjjjjjjjjjjjl',
    '.LLLGGLLLLLllLLLLLLLLL.',
    '.LLLGGLLjLL..LLLLLjLLL.',
    '.LLGGLLjLLL..LLLLjLLLL.',
    '.jjGGjjjjjj..jjjjjjjjj.',
    '..GGjjjjjj...jjjjjjjj..',
    '...lllllll....llllll...',
  ],
  NOSE = ['hs..', 'hs..', 'hs..', 'hss.', 'h.s.', 'h.ss', 'l..l', '.ll.'],
  MOUTH = ['llllllll', '........', '..rrrr..'];

export function mehmetAvatar(): InkFrame {
  const { w, h } = INK_AVATAR,
    at: Pt = [32, 0.4],
    pad = new SuitPad(w, h, 0.402, at, 1.7);
  pad.shift = [0, -2];
  mehmetTorso(pad);
  pad.shift = [0, 0];
  mehmetHead(pad);
  pad.stamp(21, 25, EYES, AKEY);
  pad.stamp(32, 31, NOSE, AKEY);
  pad.stamp(28, 42, MOUTH, AKEY);
  earpiece(pad);
  return pad.frame(1, [1, 1]);
}
export const MEHMET_INK_AVATAR: Record<string, () => InkFrame> = { mehmet_avatar: mehmetAvatar };
