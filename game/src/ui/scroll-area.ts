import Phaser from 'phaser';
import { clipRect } from './clip';

/**
 * Dikey kaydırılan alan (CSS px): içerik bir container'da, görünür kısım dikdörtgenle kırpılır (`ui/clip.ts`).
 * Parmakla sürükle (6 px eşikten sonra; sürükleme dokunuş sayılmaz, bkz. `tapOk`), bırakınca hafif savrulma,
 * masaüstünde fare tekerleği. Kırpma Phaser girdisini kırpmaz: alan dışındaki dokunuşları `tapOk` reddeder.
 */
export class ScrollArea {
  readonly content: Phaser.GameObjects.Container;
  private y = 0;
  private max = 0;
  private down: { py: number; y: number; t: number; last: number; lt: number } | null = null;
  private dragged = false;
  private vel = 0;

  constructor(
    private scene: Phaser.Scene,
    readonly x: number,
    readonly top: number,
    readonly w: number,
    readonly h: number,
  ) {
    this.content = clipRect(scene.add.container(0, top), x, top, w, h);
    const inside = (p: Phaser.Input.Pointer) => this.contains(p);
    this.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!inside(p)) return;
      this.dragged = false;
      this.vel = 0;
      this.down = { py: p.y, y: this.y, t: p.time, last: p.y, lt: p.time };
    });
    this.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.down || !p.isDown) return;
      const dy = (p.y - this.down.py) / this.zoom;
      if (!this.dragged && Math.abs(dy) < 6) return;
      this.dragged = true;
      const dt = Math.max(1, p.time - this.down.lt);
      this.vel = (-(p.y - this.down.last) / this.zoom / dt) * 16; // px / kare
      this.down.last = p.y;
      this.down.lt = p.time;
      this.set(this.down.y - dy);
    });
    this.on('pointerup', () => {
      this.down = null;
    });
    this.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (inside(p)) this.set(this.y + dy * 0.5);
    });
    scene.events.on('update', this.tick, this);
  }
  private offs: (() => void)[] = [];
  private on(ev: string, fn: (...a: never[]) => void) {
    this.scene.input.on(ev, fn);
    this.offs.push(() => this.scene.input.off(ev, fn));
  }
  private tick() {
    if (this.down || Math.abs(this.vel) < 0.2) return;
    this.set(this.y + this.vel);
    this.vel *= 0.92;
  }
  /**
   * Uzun ömürlü sahnede (UIScene tutanağı) panel kapanınca dinleyicileri bırak: sahne kapanırken InputPlugin
   * kendi dinleyicilerini temizler ama `update` dinleyicisi sahne olaylarında kalır.
   */
  destroy() {
    this.offs.forEach((f) => f());
    this.offs = [];
    this.scene.events.off('update', this.tick, this);
    this.fadeTop?.destroy();
    this.fadeBot?.destroy();
    if (this.content.active) this.content.destroy();
  }
  private get zoom() {
    return this.scene.cameras.main.zoom;
  }
  /** pointer CSS koordinatında alanın içinde mi */
  contains(p: Phaser.Input.Pointer) {
    const x = p.x / this.zoom,
      y = p.y / this.zoom;
    return x >= this.x && x <= this.x + this.w && y >= this.top && y <= this.top + this.h;
  }
  /** Kart dokunuşu geçerli mi: sürükleme değildi ve alanın içindeydi. */
  tapOk(p: Phaser.Input.Pointer) {
    return !this.dragged && this.contains(p);
  }
  setContentHeight(ch: number) {
    this.max = Math.max(0, ch - this.h);
    this.set(this.y);
    this.paintFades();
  }
  /** PC: Yukarı/Aşağı, PageUp/PageDown, Home/End kaydırır (dikey odak gezinmesi bu sahnede kapanır, ui/keys.ts). */
  bindKeys() {
    const kb = this.scene.input.keyboard;
    if (!kb) return this;
    this.scene.data.set('scrollKeys', true);
    const h = (e: KeyboardEvent) => this.key(e.key);
    kb.on('keydown', h);
    this.scene.events.once('shutdown', () => kb.off('keydown', h));
    return this;
  }
  /** Tuşla kaydır: PageUp/PageDown, Home/End; `arrows` açıkken Yukarı/Aşağı da (kapalıyken oklar odakta kalır). */
  key(k: string, arrows = true) {
    const step = {
      ...(arrows ? { ArrowDown: 48, ArrowUp: -48 } : {}),
      PageDown: this.h * 0.85,
      PageUp: -this.h * 0.85,
    }[k];
    if (step) this.set(this.y + step);
    else if (k === 'Home') this.set(0);
    else if (k === 'End') this.set(this.max);
  }
  get scrollable() {
    return this.max > 0;
  }
  /** kaydırma konumu (px; 0 = üst) */
  get scroll() {
    return this.y;
  }
  /** konuma git (yeniden çizimde konumu korumak için; sınırlar içinde) */
  scrollTo(v: number) {
    this.set(v);
  }
  private set(v: number) {
    const n = Phaser.Math.Clamp(v, 0, this.max);
    if (n === this.y && this.content.y === this.top - n) return;
    if (n === 0 || n === this.max) this.vel = 0;
    this.y = n;
    this.content.y = this.top - n;
    this.paintFades();
  }
  private fadeTop?: Phaser.GameObjects.Image;
  private fadeBot?: Phaser.GameObjects.Image;
  /**
   * Kenar solmaları (denetim 2026-11-30: üst kenarda yazı yarım harften kesiliyordu): zemin renginden saydama
   * 14 px'lik geçiş; üstteki yalnız kaydırılınca, alttaki daha fazla içerik varken görünür.
   */
  fades(bg: number, depth = 10) {
    const key = `fx_fade_${bg.toString(16)}`;
    if (!this.scene.textures.exists(key)) {
      const cv = document.createElement('canvas');
      cv.width = 1;
      cv.height = 32;
      const g = cv.getContext('2d')!,
        gr = g.createLinearGradient(0, 0, 0, 32),
        c = `${(bg >> 16) & 255},${(bg >> 8) & 255},${bg & 255}`;
      gr.addColorStop(0, `rgba(${c},1)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 1, 32);
      this.scene.textures.addCanvas(key, cv);
      this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    this.fadeTop = this.scene.add
      .image(this.x, this.top, key)
      .setOrigin(0)
      .setDisplaySize(this.w, 14)
      .setDepth(depth);
    this.fadeBot = this.scene.add
      .image(this.x, this.top + this.h, key)
      .setOrigin(0, 0)
      .setDisplaySize(this.w, 14)
      .setFlipY(true)
      .setY(this.top + this.h - 14)
      .setDepth(depth);
    this.paintFades();
    return this;
  }
  private paintFades() {
    this.fadeTop?.setVisible(this.y > 1);
    this.fadeBot?.setVisible(this.y < this.max - 1);
  }
  /** İçerikte [y0, y1] aralığı görünsün diye yumuşak kaydır. */
  reveal(y0: number, y1: number, duration = 450) {
    const target = y1 > this.y + this.h ? y1 - this.h + 8 : y0 < this.y ? y0 - 8 : this.y;
    const o = { v: this.y };
    this.scene.tweens.add({
      targets: o,
      v: target,
      duration,
      ease: 'Cubic.Out',
      onUpdate: () => this.set(o.v),
    });
  }
}
