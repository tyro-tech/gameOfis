import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX } from './theme';
import { frame } from './frames';
import { markModal } from './keys';
import { KIT } from './kit-ink';

/** veda kartı satırı (T6; CEO onaylı 2026-12-13, docs/production/approvals/2026-12-13-plaza-quit.md seçenek 1) */
// satır cümlede kırılır ("Yarın" ile "09:00" ayrı satıra düşmesin)
export const FAREWELL = 'Mesai bitti.\nYarın 09:00.';
/** kart açıldıktan sonra bu kadar ms dokunuş/tuş yok sayılır (ÇIKIŞ'a basan parmak kartı hemen kapatmasın) */
export const FAREWELL_ARM_MS = 300;

/**
 * Veda kartı (ÇIKIŞ kapanamayınca: iOS, tarayıcı izin vermedi, eklenti yok; T6 → T14 lobiye taşındı). Ortada kâğıt
 * kart, `line` + küçük "Dokun: menüye dön"; dokunuş (açılıştan `FAREWELL_ARM_MS` sonra, her yerde), Enter / Space /
 * Esc kapatır → `onClose`. Modal: arkadaki menü klavyeyle gezilmez.
 */
export function farewellCard(
  scene: Phaser.Scene,
  W: number,
  H: number,
  onClose: () => void,
  line: string = FAREWELL,
) {
  const root = scene.add.container(0, 0).setDepth(60);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.78).setOrigin(0).setInteractive();
  const cw = Math.min(300, W - 48),
    ch = 128,
    cx = Math.round(W / 2),
    cy = Math.round(H / 2);
  const card = frame(scene, cx, cy, cw, ch, 'paper');
  const t = scene.add
    .text(cx, cy - 14, line, {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      color: COL.paperInk,
      align: 'center',
      wordWrap: { width: cw - 32 },
    })
    .setOrigin(0.5);
  const hint = scene.add
    .text(cx, cy + ch / 2 - 22, 'Dokun: menüye dön', {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: KIT.soft,
    })
    .setOrigin(0.5);
  root.add([shade, card, t, hint]);
  root.setAlpha(0);
  scene.tweens.add({ targets: root, alpha: 1, duration: 160 });
  const armAt = scene.game.loop.time + FAREWELL_ARM_MS;
  let done = false;
  const close = () => {
    if (done || scene.game.loop.time < armAt) return;
    done = true;
    root.destroy();
    onClose();
  };
  shade.on('pointerup', close);
  const kb = scene.input.keyboard;
  const key = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') close();
  };
  kb?.on('keydown', key);
  root.once('destroy', () => kb?.off('keydown', key));
  markModal(scene, root);
  return root;
}
