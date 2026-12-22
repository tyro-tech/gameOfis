import { iboHead, iboTorso, IKEY } from './ibo-ink-figure';
import { flip, InkPad, MID, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';

/**
 * Demirbaş İbrahim'in avatarı (64×72, ölçüler `INK_AVATAR`): baş, yaka ve yakadaki demirbaş etiketi; eşya yok. Yüz bu
 * boyda elle yerleşir, büyük figürden küçülmez.
 */
const EYE = ['.vvvvvv.', 'llllllll', '.wwEIww.', '..wEIw..', '.uuuuuu.', '..UUUU..'],
  BROW = ['.bbbbbbbb', 'bbbbbbbbb', 'bbbbbbbb.'],
  NOSE = ['h.s', 'h.s', 'h.s', 'h.s', 'hss', 'l.l'],
  MOUTH = ['lllllll', '.rrrrr.', '.......', '..sss..'],
  TAG = ['QQQQQQQQQ', 'QlQllQlQQ', 'QlQllQlQQ', 'QlQllQlQQ', 'QQQQQQQQQ'];

export function iboAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 0.05, [MID, 44], [mid, 1], 1),
    key = { ...IKEY, Q: '#fbf6ea' };
  iboTorso(pad, 1.4, false);
  pad.shape((x, y) => x > MID + 100 && x < MID + 280 && y > 1104 && y < 1204, key.Q);
  pad.stamp(mid + 5, 54, TAG, key);
  iboHead(
    pad,
    (X, row) => {
      const e = row(645) - 2;
      pad.stamp(X - 10, e, EYE, key).stamp(X + 3, e, flip(EYE), key);
      pad.stamp(X - 11, row(556) - 1, BROW, key).stamp(X + 3, row(556) - 1, flip(BROW), key);
      pad.stamp(X - 1, row(660), NOSE, key);
      pad.stamp(X - 3, row(836), MOUTH, key);
    },
    1.4,
    false,
  );
  return pad.frame(1, [1, 1]);
}
export const IBO_INK_AVATAR: Record<string, () => InkFrame> = { ibo_avatar: iboAvatar };
