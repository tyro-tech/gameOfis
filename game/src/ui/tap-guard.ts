import type Phaser from 'phaser';
import { TapPick } from './tap-pick';

/**
 * Dokunuş koruması (seçmeli): terfi kartındaki `TapPick` kuralının düğmelere taşınmış hâli (QA B2, 2026-12-02).
 * Ara sahne açılırken ekranda basılı kalan joystick parmağı kalkınca yazıyı atlıyor ya da A/B seçiyordu; kök neden
 * düğmenin yalnız `pointerup` dinlemesi. Korumalı öğe:
 * 1. açılıştan sonra dokunmatikte `ARM_TOUCH`, farede `ARM_PC` ms girdi almaz;
 * 2. yalnız kendi üstünde başlayan basışla tetiklenir (başka yerde basıp üstünde kalkan parmak saymaz);
 * 3. üstünden çıkan basış iptal olur. Klavye yolu (Enter/Space, odak) etkilenmez.
 * `now` sahnenin kendi saatidir (CutScene'de sanal `clk`: testler sahneyi elle sürer).
 */
export class TapGuard {
  private pick: TapPick;
  private hits: Phaser.GameObjects.GameObject[] = [];
  private taps: (() => void)[] = [];

  constructor(
    scene: Phaser.Scene,
    private now: () => number,
  ) {
    this.pick = new TapPick(now());
    const onUp = (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[] = []) => {
      const k = this.hits.findIndex((h) => over.includes(h)),
        got = this.pick.up(p.id, k);
      if (got >= 0) this.taps[got]?.();
    };
    const onOut = () => this.pick.cancel();
    scene.input.on('pointerup', onUp);
    scene.input.on('pointerupoutside', onOut);
    scene.events.once('shutdown', () => {
      scene.input.off('pointerup', onUp);
      scene.input.off('pointerupoutside', onOut);
    });
  }

  /** `hit` (etkileşimli olmalı) dokunuşla yalnız bu koruma üzerinden `onTap` çağırır. */
  add(hit: Phaser.GameObjects.GameObject, onTap: () => void) {
    const k = this.hits.push(hit) - 1;
    this.taps.push(onTap);
    hit.on('pointerdown', (p: Phaser.Input.Pointer) =>
      this.pick.down(p.id, k, p.x, p.y, this.now(), p.wasTouch),
    );
    hit.on('pointerout', (p: Phaser.Input.Pointer) => this.pick.leave(p.id, k));
    return hit;
  }
}
