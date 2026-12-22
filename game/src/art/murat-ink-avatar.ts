import { MKEY, muratHead, muratTorso } from './murat-ink-figure';
import { flip, InkPad, MID, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';

/**
 * Murat Bey'in avatarı (64×72, ölçüler `INK_AVATAR`): baş, balıkçı yaka, önlüğün askıları; eşya yok. Yüz bu boyda elle
 * yerleşir, büyük figürden küçülmez.
 */
const EYE = ['.vvvvvv.', 'llllllll', '.wwEIww.', '..wEIw..', '..cccc..'],
  BROW = ['..bbbbbb.', '.bbbbbbbb', 'bbb..bbbb'],
  NOSE = ['.h.s.', '.h.s.', '.h.s.', '.hhss', 'l...l'],
  TASH = ['...HHHHHHHHH...', '.HHmmmHHmmmHHH.', 'HHHHHHHHHHHHHHH', '.HHHHHHHHHHHHH.'],
  MOUTH = ['.lllll.', '..rrr..', '.......', '..sss..'];

export function muratAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 0.05, [MID, 44], [mid, 1], 1);
  muratTorso(pad, 1.4, false);
  muratHead(
    pad,
    (X, row) => {
      const e = row(645) - 2;
      pad.stamp(X - 11, e, EYE, MKEY).stamp(X + 3, e, flip(EYE), MKEY);
      pad.stamp(X - 11, row(556) - 1, BROW, MKEY).stamp(X + 2, row(556) - 1, flip(BROW), MKEY);
      pad.stamp(X - 3, row(660), NOSE, MKEY);
      pad.stamp(X - 7, row(800), TASH, MKEY);
      pad.stamp(X - 3, row(800) + 4, MOUTH, MKEY);
    },
    1.4,
    false,
  );
  return pad.frame(1, [1, 1]);
}
export const MURAT_INK_AVATAR: Record<string, () => InkFrame> = { murat_avatar: muratAvatar };
