import { HKEY, huseyinHead, huseyinTorso } from './huseyin-ink-figure';
import { flip, InkPad, MID, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';

/**
 * Kurumsal Hüseyin'in avatarı (64×72, ölçüler `INK_AVATAR`): baş, kravat, takım yakası; eşya ve tütün çubuğu yok. Yüz bu
 * boyda elle yerleşir, büyük figürden küçülmez.
 */
const EYE = ['..vvvvvv', '.lllllll', 'll.wEIw.', '...wEIw.', '...ccc..'],
  BROW = ['...bbbbb', '.bbbbbbb', 'bb...bb.'],
  NOSE = ['.h.s.', '.h.s.', '.h.ss', 'l.s.l'],
  MOUTH = ['ll.......ll', '.ll.....ll.', '...lllll...', '....rrr....', '...........', '....sss....'];

export function huseyinAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    pad = new InkPad(w, h, 0.05, [MID, 44], [mid, 1], 1);
  huseyinTorso(pad, 1.4, false);
  huseyinHead(
    pad,
    (X, row) => {
      const e = row(645) - 2;
      pad.stamp(X - 10, e, EYE, HKEY).stamp(X + 3, e, flip(EYE), HKEY);
      pad.stamp(X - 10, row(556) - 1, BROW, HKEY).stamp(X + 3, row(556) - 1, flip(BROW), HKEY);
      pad.stamp(X - 2, row(690), NOSE, HKEY);
      pad.stamp(X - 5, row(846) - 1, MOUTH, HKEY);
    },
    1.4,
    false,
  );
  return pad.frame(1, [1, 1]);
}
export const HUSEYIN_INK_AVATAR: Record<string, () => InkFrame> = { huseyin_avatar: huseyinAvatar };
