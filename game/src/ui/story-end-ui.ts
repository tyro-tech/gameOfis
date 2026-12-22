import Phaser from 'phaser';
import { END_LABEL, type TrueEnd } from '../systems/story-arc';
import { COL, FONT_BODY } from './theme';

/**
 * Hikâye finali tutanağı (F4E, UX: kilitli İstifa + üç ilerleme): düğmelerin altındaki şart bloğu ve kilit görünümü.
 * Metin düz sistem metni (`END_LABEL`); karar ve sayılar saf (`systems/story-arc.ts trueEndOf`).
 */

/** şart bloğunun yüksekliği (kâğıt bu kadar uzar; düğmeler bu kadar yukarı) */
export const STORY_FOOT = 96;
const ROW = 22;

/** Başlık + üç satır (etiket, sayı, çubuk). `by`: bloğun alt sınırı − STORY_FOOT (İstifa düğmesinin altı + 8). */
export function storyFoot(scene: Phaser.Scene, left: number, by: number, inner: number, te: TrueEnd) {
  const out: Phaser.GameObjects.GameObject[] = [];
  const txt = (x: number, y: number, s: string, color: string, size = 12) =>
    scene.add.text(x, y, s, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: '800', color });
  out.push(
    txt(left, by - 4, END_LABEL.head, '#6b6480')
      .setLetterSpacing(1)
      .setName('trueEndHead'),
  );
  te.rows.forEach((r, i) => {
    const y = by + 14 + i * ROW,
      col = r.ok ? '#1d5c37' : COL.paperInk,
      cnt = txt(left + inner, y, `${r.have}/${r.need}`, col).setOrigin(1, 0),
      lab = txt(left, y, `${r.ok ? '✓' : '·'} ${r.label}`, col);
    lab.setName(`trueEnd:${r.id}`);
    // T34A: okunurluk tabanı 12; küçültmek yerine sona "…"
    for (let s = lab.text; s.length > 1 && lab.width > inner - cnt.width - 8;)
      lab.setText((s = s.slice(0, -1)).trimEnd() + '…');
    out.push(
      lab,
      cnt,
      scene.add.rectangle(left, y + 16, inner, 3, 0xd9d0ba).setOrigin(0),
      scene.add
        .rectangle(
          left,
          y + 16,
          Math.max(2, (inner * r.have) / Math.max(1, r.need)),
          3,
          r.ok ? 0x1f8a4c : 0x3a66d6,
        )
        .setOrigin(0),
    );
  });
  return out;
}

/** Kilitli düğme görünümü: düğmenin üstüne yarı saydam örtü (arm alfası değişse de kalır). */
export function lockLook(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, w: number, h: number) {
  btn.add(scene.add.rectangle(0, 0, w, h, 0x0e0c16, 0.45));
  btn.setName('istifaLocked');
}

/** Kilitliye dokunuş: kısa yatay titreme (eylem yok). */
export function lockNudge(scene: Phaser.Scene, btn: Phaser.GameObjects.Container) {
  const x = btn.x;
  scene.tweens.add({
    targets: btn,
    x: { from: x - 4, to: x },
    duration: 180,
    ease: 'Bounce.Out',
    onComplete: () => btn.setX(x),
  });
}
