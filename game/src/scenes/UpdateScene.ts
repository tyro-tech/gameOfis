import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import { UPDATE_TEXT as TX, Update } from '../platform/update';
import { ctxOf, shouldShow, type UpdCtx } from '../systems/update-check';
import { frame, pressable } from '../ui/frames';
import { KIT } from '../ui/kit-ink';
import { panel } from '../ui/kit-parts';
import { COL, FONT_BODY, FONT_PIX } from '../ui/theme';
import type { GameScene } from './GameScene';

/** başlık dışındaki tam ekran sahneler: açıkken bildirim beklemede */
const OTHER = ['Cover', 'HeroIntro', 'Cut', 'Agenda', 'Shop', 'Sicil'];
const TICK_MS = 250;

/**
 * T21 "Yeni sürüm hazır" bildirimi: tüm sahnelerin üstünde (sahne listesinin sonu), kendi kamerası, kendi girişi.
 * Yalnız güvenli anda görünür (systems/update-check.ts `ctxOf`): başlık, mola, gün sonu tutanağı. Mesai, ara sahne
 * ve açılış sırasında algılanırsa bekler. Başlık/oyun sahnelerine dokunmaz: durumu 250 ms'de bir okur.
 *
 * Klavye: odak sistemi (ui/keys.ts) sahne başınadır; alttaki sahnenin Enter/oklarıyla çakışmasın diye bu bildirim
 * `confirmable`/`focusable` kullanmaz. PC'de R = Yenile; kapatmak fareyle (×).
 */
export class UpdateScene extends Phaser.Scene {
  private box?: Phaser.GameObjects.Container;
  private sub?: Phaser.GameObjects.Text;
  private btn?: { c: Phaser.GameObjects.Container; t: Phaser.GameObjects.Text };
  private close?: Phaser.GameObjects.Container;
  private size = '';
  private ctx: UpdCtx = 'busy';
  private overShown = false;
  private busy = false;
  constructor() {
    super('Update');
  }
  create() {
    uiCamera(this);
    const g = this.scene.get('Game') as GameScene;
    // gün sonu tutanağı: GameScene akşam ara sahnesinden sonra 'over' yayar; yeni mesai başlayınca sıfırlanır
    g.events.on('over', () => (this.overShown = true));
    g.events.on(Phaser.Scenes.Events.START, () => (this.overShown = false));
    this.time.addEvent({ delay: TICK_MS, loop: true, callback: () => this.tick() });
    this.input.keyboard?.on('keydown-R', () => {
      if (this.box?.visible) this.refresh();
    });
  }

  /** Şu anki bağlam ve düğme merkezleri (CSS px; headless test okur ve tıklar). */
  probe() {
    const at = (o?: Phaser.GameObjects.Container) =>
      o && this.box ? { x: this.box.x + o.x, y: this.box.y + o.y } : null;
    return {
      ctx: this.ctx,
      shown: !!this.box?.visible,
      pending: Update.pending?.id ?? null,
      sub: this.sub?.text ?? '',
      refreshAt: at(this.btn?.c),
      closeAt: at(this.close),
    };
  }

  private state(): UpdCtx {
    const s = this.scene,
      g = s.get('Game') as GameScene;
    const game = s.isActive('Game');
    // başlıkta ya da molada Ayarlar paneli / uyarı kartı açık (ui/keys.ts markModal): üst kenarı örtme, bekle
    const modal = (k: string) =>
      s.isActive(k) && ((s.get(k).data.get('modal') as number | undefined) ?? 0) > 0;
    return ctxOf({
      title: s.isActive('Title'),
      game,
      other: OTHER.some((k) => s.isActive(k)) || modal('Title') || modal('UI'),
      paused: game && !!g.paused,
      overShown: game && !!g.over && this.overShown,
    });
  }

  private tick() {
    this.ctx = this.state();
    const show = shouldShow(Update.pending, Update.dismissed, this.ctx) || this.busy;
    if (!show) {
      this.box?.setVisible(false);
      return;
    }
    const { width: W, height: H } = view(this),
      key = `${W}x${H}`;
    if (!this.box || this.size !== key) this.build(W);
    this.size = key;
    this.sub?.setText(this.busy ? '' : this.ctx === 'pause' ? TX.subPause : TX.sub);
    if (this.box && !this.box.visible) {
      this.scene.bringToTop(); // sonradan başlatılan sahnelerin üstünde kalsın
      const y = this.box.getData('y') as number;
      this.box
        .setVisible(true)
        .setAlpha(0)
        .setY(y - 12);
      this.tweens.add({ targets: this.box, alpha: 1, y, duration: 180, ease: 'Quad.Out' });
    }
  }

  /**
   * Üstte, güvenli alanın altında: başlıkta logo/hafta satırının, molada ve tutanakta (donmuş) HUD'un üstüne biner;
   * alttaki düğmeler (Mesaiye Başla, mod seçimi, Sicil/Özlük/Ayarlar, Devam Et, Ana menü) hep açık kalır. Alt
   * yerleşim 402×874'te mod seçimini örtüyordu (2026-12-03 karesi). Geniş ekranda sağ üst köşe.
   */
  private build(W: number) {
    this.box?.destroy();
    const sa = insets(),
      touch = this.sys.game.device.input.touch,
      w = Math.min(W - 24, 400),
      h = 60,
      x = Math.round(W >= 2 * w + 48 ? W - 12 - sa.right - w / 2 : W / 2),
      y = Math.round(sa.top + 8 + h / 2);
    const c = this.add.container(x, y).setDepth(10).setData('y', y);
    const bg = panel(this, 'note', 0, 0, w + 2, h + 3)
      .setOrigin(0.5)
      .setInteractive(); // altındaki düğmelere dokunuş geçmesin
    const close = this.add.container(w / 2 - 8 - 20, 0);
    const cbg = frame(this, 0, 0, 42, 44, 'cream').setInteractive({ useHandCursor: true });
    close.add([
      cbg,
      this.add
        .text(-2, -3, '×', {
          fontFamily: FONT_BODY,
          fontSize: '22px',
          fontStyle: '800',
          color: COL.paperInk,
        })
        .setOrigin(0.5),
    ]);
    pressable(close, cbg);
    cbg.on('pointerup', () => {
      Update.dismiss();
      c.setVisible(false);
    });
    const bw = touch ? 84 : 104,
      bx = w / 2 - 8 - 40 - 6 - bw / 2;
    const rc = this.add.container(bx, 0);
    const rbg = frame(this, 0, 0, bw, 44, 'btn').setInteractive({ useHandCursor: true });
    const rt = this.add
      .text(-2, -2, touch ? TX.refresh : `${TX.refresh} (${TX.keyHint})`, {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '800',
        color: COL.paperInk,
      })
      .setOrigin(0.5, 0.56);
    rc.add([rbg, rt]);
    pressable(rc, rbg);
    rbg.on('pointerup', () => this.refresh());
    this.btn = { c: rc, t: rt };
    const left = -w / 2 + 14,
      textW = bx - bw / 2 - 8 - left;
    const title = this.add.text(left, -18, TX.title, {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      color: COL.paperInk,
    });
    this.sub = this.add.text(left, 2, TX.sub, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      color: KIT.soft,
      wordWrap: { width: textW },
    });
    c.add([bg, title, this.sub, rc, close]);
    this.close = close;
    c.setVisible(false);
    this.box = c;
  }

  private refresh() {
    if (this.busy) return;
    this.busy = true;
    this.btn?.t.setText(TX.refreshing).setFontSize(13);
    void Update.apply();
  }
}
