import type Phaser from 'phaser';
import { Access } from './access';
import type { Rect } from './layout';
import {
  TIP_DELAY_MS,
  TIP_DEPTH,
  TIP_HOLD_MS,
  TIP_LIFE_MS,
  TIP_SLOP,
  TIP_W,
  tipMode,
  tipPlace,
  type TipSide,
  type TipText,
} from './tip-place';

export { tipMode, tipPlace, type TipSide, type TipText } from './tip-place';
import { COL, FONT_BODY } from './theme';

/**
 * F6I bilgi balonu (Cenk 2026-12-10): PC'de fare HUD ikonunun / etki çipinin / mola ekranındaki silah-pasif ikonunun
 * üstüne gelince ("ayarlar özellikler ve ikonların üstüne gelince tooltip çıksın pc de"), telefonda aynı öğeye
 * ~400 ms basılı tutunca ("ikonun ve etkinin üstüne basılı tutunca info tip"), parmak kalkınca kapanır. Tek bileşen,
 * aynı veri (ad + açıklama; yeni mizah satırı yok). Kısa dokunuş/tık öğenin kendi işini yapar; basılı tutup balon
 * açıldıysa o bırakış yutulur (`swallow`). Joystick ve ulti bölgesine bağlanmaz (hareket önceliklidir).
 *
 * Saf kısım `tip-place.ts` (birim testli).
 */
export const hoverMedia = () =>
  typeof matchMedia === 'function' ? matchMedia('(hover: hover)').matches : true;

export interface TipBind {
  /** balonun dayanacağı kutu (mantıksal px, her açılışta okunur) */
  anchor: () => Rect;
  /** metin (null: balon yok) */
  text: () => TipText | null;
  side?: TipSide;
  /** false: yalnız fare (dokunmada basılı tutma yok; ör. ulti, eylem düğmeleri) */
  hold?: boolean;
}

/** Sahne başına bir tane: öğeleri bağla (`bind`), balon tek. */
export class HoverTips {
  private box?: Phaser.GameObjects.Container;
  private ev?: Phaser.Time.TimerEvent;
  private life?: Phaser.Time.TimerEvent;
  private owner?: Phaser.GameObjects.GameObject;
  private held = new WeakSet<Phaser.GameObjects.GameObject>();
  private down?: { x: number; y: number };
  constructor(
    private scene: Phaser.Scene,
    private input: () => string,
    private view: () => { width: number; height: number },
  ) {
    // basılı tutma: parmak nerede kalkarsa kalksın balon kapanır
    const up = () => {
      this.down = undefined;
      this.ev?.remove();
      if (this.holding) this.hide();
    };
    scene.input.on('pointerup', up);
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.down && !this.holding && Math.hypot(p.x - this.down.x, p.y - this.down.y) > TIP_SLOP) {
        this.down = undefined;
        this.ev?.remove();
      }
    });
    scene.events.once('shutdown', () => {
      scene.input.off('pointerup', up);
      this.hide();
    });
  }
  private holding = false;
  /** Öğeyi bağla (etkileşimli değilse etkileşimli olur). */
  bind<T extends Phaser.GameObjects.GameObject>(obj: T, b: TipBind): T {
    if (!obj.input) obj.setInteractive();
    obj.on('pointerover', (p: Phaser.Input.Pointer) => {
      if (tipMode(this.input(), p.wasTouch, hoverMedia()) !== 'hover') return;
      this.ev?.remove();
      this.ev = this.scene.time.delayedCall(TIP_DELAY_MS, () => this.show(obj, b, false));
    });
    obj.on('pointerout', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch) return;
      this.ev?.remove();
      if (this.owner === obj && !this.holding) this.hide();
    });
    obj.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.held.delete(obj);
      if (tipMode(this.input(), p.wasTouch, hoverMedia()) !== 'hold') {
        if (this.owner === obj) this.hide(); // tıklayınca fare balonu kapanır
        return;
      }
      if (b.hold === false) return;
      this.ev?.remove();
      this.down = { x: p.x, y: p.y };
      this.ev = this.scene.time.delayedCall(TIP_HOLD_MS, () => {
        if (!this.down) return;
        this.held.add(obj);
        this.show(obj, b, true);
      });
    });
    obj.once('destroy', () => {
      if (this.owner === obj) this.hide();
    });
    return obj;
  }
  /** Bu öğenin son basışı basılı tutma balonu açtı mı (öyleyse kısa dokunuş eylemi yapılmaz; bir kez true). */
  swallow(obj: Phaser.GameObjects.GameObject) {
    const h = this.held.has(obj);
    this.held.delete(obj);
    return h;
  }
  /** test/denetim: açık balon (mantıksal px) ve metni */
  get probe() {
    const b = this.box;
    if (!b?.active) return null;
    const bg = b.list[0] as Phaser.GameObjects.Rectangle;
    return {
      x: b.x,
      y: b.y,
      w: bg.width,
      h: bg.height,
      hold: this.holding,
      text: b.list
        .filter((o): o is Phaser.GameObjects.Text => o.type === 'Text')
        .map((t) => t.text)
        .join('\n'),
    };
  }
  private show(obj: Phaser.GameObjects.GameObject, b: TipBind, hold: boolean) {
    if (!obj.active) return;
    const t = b.text();
    this.hide();
    if (!t) return;
    const s = this.scene,
      inner = TIP_W - 20,
      title = s.add.text(10, 7, t.title, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(13),
        fontStyle: '800',
        color: COL.ink,
        wordWrap: { width: inner },
      }),
      parts: Phaser.GameObjects.GameObject[] = [title];
    let h = 7 + title.height;
    if (t.body) {
      const body = s.add.text(10, h + 3, t.body, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(13),
        fontStyle: '600',
        color: '#d9d3ea',
        lineSpacing: 4,
        wordWrap: { width: inner },
      });
      parts.push(body);
      h += 3 + body.height;
    }
    h += 8;
    const w = Math.min(
        TIP_W,
        Math.ceil(Math.max(...parts.map((p) => (p as Phaser.GameObjects.Text).width))) + 20,
      ),
      bg = s.add.rectangle(0, 0, w, h, 0x1e1a2b, 0.97).setOrigin(0).setStrokeStyle(1, 0x8a83a3),
      { width: W, height: H } = this.view(),
      at = tipPlace(b.anchor(), w, h, W, H, b.side ?? 'below');
    this.box = s.add.container(at.x, at.y, [bg, ...parts]).setDepth(TIP_DEPTH);
    this.owner = obj;
    this.holding = hold;
    if (!hold) this.life = s.time.delayedCall(TIP_LIFE_MS, () => this.hide());
  }
  hide() {
    this.life?.remove();
    this.life = undefined;
    this.box?.destroy();
    this.box = undefined;
    this.owner = undefined;
    this.holding = false;
  }
}
