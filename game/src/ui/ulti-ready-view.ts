import Phaser from 'phaser';
import { Access } from './access';
import { glowTexture } from './frames';
import type { UltiVisual } from './ulti-ready';
import { addVfxTexture } from '../art/vfx-art';

/**
 * Ulti hazır göstergesinin süsü (Faz C, UX `docs/ux/faz-cd-ulti-promo.md` §2.2–2.4): halkanın üstünde "deadline"
 * alevi (`vfx_ulti_flame_<persona>_0..3`, art/vfx-art.ts), %75'te kor, hazırken 3 hazır nabız halkası dokusu
 * (Ø+8/+16/+24, 2 px `#4fd3ff`, 80 ms'de bir kare), yumuşak cyan hale (tek tween, 2 sn sinüs), hazır anında disk
 * flaşı (UIScene halka çiziminde), hatırlatmada alev ×3 pop.
 *
 * Takılma yok: parçacık, postFX, her karede Graphics yok; alev/nabız yalnız kare adı ve alfa değiştirir.
 * Hareketi azalt (`Access.shake` kapalı ya da `prefers-reduced-motion`): nabız ve alev animasyonu yok; hazırken sabit
 * alev (kare 0), hatırlatma = hale bir kez parlar.
 */
export const ULTI_CYAN = 0x4fd3ff;
export const ULTI_FILL = 0x8fb8ff;

/** Hareketi azalt: ayarlardaki sarsıntı kapalıysa ya da sistem tercihi. */
export function reducedMotion() {
  return (
    !Access.shake ||
    (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

/** Nabız halkası dokusu (çap başına bir kez): 2 px cyan çember, ölçeksiz (keskin). */
function pulseTexture(scene: Phaser.Scene, D: number) {
  const key = `ulti_pulse_${D}`;
  if (!scene.textures.exists(key)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.lineStyle(2, ULTI_CYAN, 1).strokeCircle(D / 2 + 1, D / 2 + 1, D / 2);
    g.generateTexture(key, D + 2, D + 2);
    g.destroy();
  }
  return key;
}

export class UltiReadyView {
  private flame: Phaser.GameObjects.Image;
  private pulses: Phaser.GameObjects.Image[];
  private halo: Phaser.GameObjects.Image;
  private haloTw?: Phaser.Tweens.Tween;
  private popT = -1e9;
  private readyAt = -1e9;
  private last: UltiVisual | '' = '';
  private readonly base: string;

  constructor(
    private scene: Phaser.Scene,
    c: Phaser.GameObjects.Container,
    private r: number,
    persona: string,
  ) {
    addVfxTexture(scene); // GameScene de kurar; sahne sırası ne olursa olsun var olsun
    const frame = `vfx_ulti_flame_${persona}_0`;
    this.base = scene.textures.get('vfx').has(frame) ? `vfx_ulti_flame_${persona}_` : 'vfx_ulti_flame_pinar_';
    // hale halkanın arkasında: container'ın en altına
    this.halo = scene.add
      .image(0, 0, glowTexture(scene))
      .setTint(ULTI_CYAN)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(r * 2 + 28, r * 2 + 28)
      .setAlpha(0)
      .setVisible(false);
    this.pulses = [8, 16, 24].map((k) =>
      scene.add
        .image(0, 0, pulseTexture(scene, r * 2 + k))
        .setAlpha(0)
        .setVisible(false),
    );
    // alev: 6×10 ×2 = 12×20; tabanı halkanın üst kenarının 6 px içinde (üst kenar −r − 14)
    this.flame = scene.add
      .image(0, -r + 6, 'vfx', this.base + '0')
      .setOrigin(0.5, 1)
      .setScale(2)
      .setVisible(false);
    c.addAt([this.halo, ...this.pulses], 0);
    c.add(this.flame);
  }

  /** Hazır anı (state machine 'ready' olayı): nabız saati başlar. */
  onReady(now: number) {
    this.readyAt = now;
  }
  /** Hatırlatma: alev ×3 pop (1 sn), 2 nabız; hareketi azaltta hale bir kez parlar. */
  onRemind(now: number) {
    this.popT = now;
    this.readyAt = now - 1000; // nabız saati: hatırlatmada 2 nabız (1 Hz)
    if (reducedMotion()) {
      this.scene.tweens.add({ targets: this.halo, alpha: { from: 1, to: 0.6 }, duration: 600 });
    }
  }
  /** Disk flaşı hâlâ sürüyor mu (hazır anından 120 ms): UIScene halka çiziminde %30 beyaz. */
  flashing(now: number) {
    return now - this.readyAt < 120 && !reducedMotion();
  }

  update(v: UltiVisual, now: number, show: boolean) {
    const calm = reducedMotion();
    if (!show) {
      this.flame.setVisible(false);
      this.halo.setVisible(false);
      for (const p of this.pulses) p.setVisible(false);
      this.last = '';
      this.stopHalo();
      return;
    }
    const lit = v === 'ready' || v === 'calm' || v === 'remind';
    // alev: hazır/hatırlatmada 4 karelik döngü (125 ms; ilk doğuşta 40 ms), yaklaşırken kor (küçük, 400 ms)
    if (lit) {
      const born = now - this.readyAt < 120,
        fr = calm ? 0 : Math.floor((now - (born ? this.readyAt : 0)) / (born ? 40 : 125)) % 4,
        pop = !calm && now - this.popT < 1000,
        sc = pop ? 3 + (now - this.popT < 160 ? 1 : 0) : 2;
      this.flame
        .setVisible(true)
        .setFrame(this.base + fr)
        .setScale(sc)
        .setAlpha(1)
        .setY(-this.r + 6);
    } else if (v === 'near') {
      const fr = calm ? 0 : Math.floor(now / 400) % 2;
      this.flame
        .setVisible(true)
        .setFrame(this.base + (fr ? 3 : 1))
        .setScale(1)
        .setAlpha(0.85)
        .setY(-this.r + 4);
    } else this.flame.setVisible(false);
    // nabız: hazırın ilk 3 sn'si (1 Hz) ve hatırlatmada; 80 ms'de bir halka dışa (alfa 0,9 / 0,6 / 0,3)
    const since = now - this.readyAt,
      pulsing = !calm && (v === 'ready' || v === 'remind') && since >= 0 && since < 3000;
    if (pulsing) {
      const ph = since % 1000,
        step = Math.floor(ph / 80);
      this.pulses.forEach((p, i) => {
        const on = step >= i && step < i + 3;
        p.setVisible(on).setAlpha(on ? [0.9, 0.6, 0.3][step - i] : 0);
      });
    } else for (const p of this.pulses) p.setVisible(false);
    // hale: hazırken tek tween (2 sn sinüs, 0,5 ↔ 0,9); hareketi azaltta sabit
    if (lit) {
      this.halo.setVisible(true);
      if (calm) {
        this.stopHalo();
        if (!this.scene.tweens.isTweening(this.halo)) this.halo.setAlpha(0.6);
      } else if (!this.haloTw) {
        this.halo.setAlpha(0.5);
        this.haloTw = this.scene.tweens.add({
          targets: this.halo,
          alpha: 0.9,
          duration: 1000,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    } else {
      this.halo.setVisible(false);
      this.stopHalo();
    }
    this.last = v;
  }
  get visual() {
    return this.last;
  }
  private stopHalo() {
    this.haloTw?.remove();
    this.haloTw = undefined;
  }
}
