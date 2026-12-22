import { flip, InkPad, MID, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { timurHead, timurTorso, TKEY } from './timur-ink-figure';

/**
 * Sensei Timur'un avatarı (64×72, ölçüler `INK_AVATAR`): baş, topuz, ak sakal, keten yaka. Yüz ve bıyık bu boyda elle
 * yerleşir, büyük figürden küçülmez.
 */
const EYE = ['..vvvvvv', '.lllllll', 'll.wEIw.', '...wEIw.', '...ccc..'],
  BROW = ['.aaaaaaa', 'aaabbbbb', 'BBBBBBB.'],
  NOSE = ['.h.s.', '.h.s.', '.h.s.', '.h.ss', 'l.s.l'],
  TASH = [
    '...llll.llll...',
    '.llaaaalaaaall.',
    'laaaabaaabaaaal',
    'laaabbBlBbbaaal',
    'laabBlllllBbaal',
    '.lll..rrr..lll.',
  ];

export function timurAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 0.05, [MID, 44], [mid, 1], 1);
  timurTorso(pad, 1.4, false);
  timurHead(
    pad,
    (X, row) => {
      const e = row(645) - 2;
      pad.stamp(X - 10, e, EYE, TKEY).stamp(X + 3, e, flip(EYE), TKEY);
      pad.stamp(X - 10, row(548) - 1, BROW, TKEY).stamp(X + 3, row(548) - 1, flip(BROW), TKEY);
      pad.stamp(X - 2, row(660), NOSE, TKEY);
      pad.stamp(X - 7, row(790), TASH, TKEY);
    },
    1.4,
    false,
  );
  return pad.frame(1, [1, 1]);
}
export const TIMUR_INK_AVATAR: Record<string, () => InkFrame> = { timur_avatar: timurAvatar };
