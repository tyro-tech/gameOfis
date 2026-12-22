import type { Pt } from './cel';
import { KEY, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { SuitPad } from './mehmet-ink-figure';
import { NURI_INK_PAL as P, nuriHead, nuriTorso } from './nuri-ink-figure';

/**
 * Don Juan Nuri'nin avatar karesi (64×72, `INK_AVATAR` çizgileri: tepe 11, çene 46, omuz ≤ 54). Kel baş ve gövde büyük
 * figürün şekilleridir; kaş, göz, burun ve kıvrık bıyık bu boya elle basılır. Eşya yok: gül figürde ve sahada.
 */
const AKEY: Record<string, string> = {
    ...KEY,
    v: P.lid,
    s: P.skinSh,
    h: P.skinHi,
    b: P.stache,
    B: P.stacheHi,
    r: P.lip,
  },
  /** sol üst köşe (22, 22): uzak kaş havada, ağır kapak */
  EYES = [
    '..............bbbbb...',
    '.............bbbbbbb..',
    '...bbbbb.....bb...bb..',
    '..bbbbbbb.............',
    '..b....bb.............',
    '...vvvvv......vvvvv...',
    '..vvvvvvv....vvvvvvv..',
    '.lllllllll..llllllll..',
    '..WWEgEIWw...WEgEIWl..',
    '...wwEIIw.....wEIIw...',
    '....sssss......ssss...',
  ],
  NOSE = ['hs..', 'hs..', 'hs..', 'hss.', 'h.s.', 'h.ss', 'l..l', '.ll.'],
  /** (23, 36): ortadan ayrık, uçları yukarı kıvrık */
  STACHE = [
    '.bb.............bb.',
    'bb...............bb',
    'b.................b',
    'bb..bbbb...bbbb..bb',
    '.bbbBBBbb.bbBBBbbb.',
    '...bbbbb...bbbbb...',
  ],
  MOUTH = ['......ll', 'llllll..', '..rrr...'];

export function nuriAvatar(): InkFrame {
  const { w, h } = INK_AVATAR,
    at: Pt = [32, 0.4],
    pad = new SuitPad(w, h, 0.402, at, 1.7);
  pad.shift = [0, -2];
  nuriTorso(pad);
  pad.shift = [0, 0];
  nuriHead(pad);
  pad.stamp(22, 22, EYES, AKEY);
  pad.stamp(32, 30, NOSE, AKEY);
  pad.stamp(23, 35, STACHE, AKEY);
  pad.stamp(29, 41, MOUTH, AKEY);
  return pad.frame(1, [1, 1]);
}
export const NURI_INK_AVATAR: Record<string, () => InkFrame> = { nuri_avatar: nuriAvatar };
