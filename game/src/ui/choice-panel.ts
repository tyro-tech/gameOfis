import Phaser from 'phaser';
import type { Choice } from '../data';
import type { ChoiceLines } from '../systems/choices';
import { uiInsets as insets } from '../platform/screen';
import { view } from '../platform/screen';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import type { TapGuard } from './tap-guard';
import { Save } from '../systems/save';
import { flagOf, hintSeen, hintText } from '../systems/hints';

/**
 * Diyalog seçimi paneli (Kart T10; UX docs/ux/ulti-and-choices.md §5): alttan yığın, yer sabit. B en altta, üstünde
 * A (h 52, aralık 10), en üstte ikincil "Lafı kes" (h 44); A/B görününce Lafı kes'in yerinde 370×6 süre çubuğu
 * (mavi → son %40 amber → son 1 sn kırmızı, 2 Hz yanıp söner). Klavye 1 / 2 / K (PC'de tuş kapağı). Dokunma
 * kararları çağıranda (ChoiceClock): düğme yalnız haber verir.
 */
export class ChoicePanel {
  readonly a: Phaser.GameObjects.Container;
  readonly b: Phaser.GameObjects.Container;
  readonly cut: Phaser.GameObjects.Container;
  private bar: Phaser.GameObjects.Graphics;
  /** yığının üstü (gövde yazısı bunun 12 px üstünde biter) */
  readonly top: number;
  private bw: number;
  private barY: number;

  constructor(
    private scene: Phaser.Scene,
    lines: ChoiceLines,
    on: (ch: Choice) => void,
    /** dokunuş koruması (B2): basış düğmede başlamalı + açılış kilidi */
    guard?: TapGuard,
  ) {
    const { width: W, height: H } = view(scene),
      bottom = H - insets().bottom - 20,
      w = Math.min(380, W - 32);
    this.bw = w;
    this.b = button(scene, W / 2, bottom - 26, w, 52, lines.b, () => on('b'), false, undefined, guard);
    this.a = button(scene, W / 2, bottom - 62 - 26, w, 52, lines.a, () => on('a'), false, undefined, guard);
    this.cut = button(
      scene,
      W / 2,
      bottom - 124 - 22,
      w,
      44,
      lines.cut,
      () => on('cut'),
      false,
      undefined,
      guard,
    );
    this.top = bottom - 124 - 44;
    this.barY = bottom - 144; // 402×874: y 676–682
    this.bar = scene.add.graphics();
    if (!scene.sys.game.device.input.touch)
      for (const [c, k, h] of [
        [this.a, '1', 52],
        [this.b, '2', 52],
        [this.cut, 'K', 44],
      ] as const)
        c.add(
          scene.add
            .text(-w / 2 + 12, -h / 2 + 8, k, {
              fontFamily: FONT_PIX,
              fontSize: '16px',
              color: COL.muted,
              backgroundColor: '#00000055',
              padding: { x: 4, y: 1 },
            })
            .setOrigin(0, 0),
        );
    for (const c of [this.a, this.b, this.cut]) c.setVisible(false).setAlpha(0);
    // ilk-kez ipucu (R3): overlay içinde tek satır, yığının üstünde; onaylı metin yoksa hiç yok (systems/hints.ts)
    const tip = hintSeen(Save.data.tips, 'choice') ? null : hintText('choice');
    if (tip) {
      (Save.data.tips ??= []).push(flagOf('choice'));
      Save.write();
      scene.add
        .text(W / 2, this.top - 8, tip, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '800',
          color: '#c9c1f5',
          align: 'center',
          wordWrap: { width: w },
        })
        .setOrigin(0.5, 1);
    }
    const kb = scene.input.keyboard;
    if (kb) {
      const h = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const k = e.key.toLocaleLowerCase('tr');
        if (k === '1') on('a');
        else if (k === '2') on('b');
        else if (k === 'k') on('cut');
      };
      kb.on('keydown', h);
      scene.events.once('shutdown', () => kb.off('keydown', h));
    }
  }

  private fade(c: Phaser.GameObjects.Container, on: boolean, ms: number) {
    if (on === c.getData('on')) return;
    c.setData('on', on);
    this.scene.tweens.killTweensOf(c);
    if (on) c.setVisible(true);
    this.scene.tweens.add({
      targets: c,
      alpha: on ? 1 : 0,
      duration: ms,
      onComplete: () => c.setVisible(on),
    });
  }
  /** Lafı kes (söner 80 ms). */
  showCut(on: boolean) {
    this.fade(this.cut, on, on ? 120 : 80);
  }
  /** A ve B (belirir 120 ms). */
  showAnswers(on: boolean) {
    this.fade(this.a, on, 120);
    this.fade(this.b, on, 120);
  }
  /** Süre çubuğu: `frac` 1 → 0; `left` kalan ms (son 1 sn kırmızı, 2 Hz). `frac < 0` gizler. */
  drawBar(frac: number, left: number, now: number) {
    const g = this.bar.clear();
    if (frac < 0) return;
    const { width: W } = view(this.scene),
      x0 = W / 2 - this.bw / 2;
    g.fillStyle(0x15171c, 0.9).fillRect(x0 - 1, this.barY - 1, this.bw + 2, 8);
    const red = left <= 1000,
      col = red ? 0xff5d73 : frac <= 0.4 ? 0xffb347 : COL.blue;
    if (red && Math.floor(now / 250) % 2) return; // 2 Hz yanıp sönme (≤ 3 Hz kuralı)
    g.fillStyle(col, 1).fillRect(x0, this.barY, Math.round(this.bw * frac), 6);
  }
  hide() {
    this.showCut(false);
    this.showAnswers(false);
    this.bar.clear();
  }
}
