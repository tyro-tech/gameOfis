import Phaser from 'phaser';
import { PD, WD, clockStr } from '../data';
import { Save } from '../systems/save';
import type { GameScene } from './GameScene';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/** HUD + terfi kartları + mesai sonu ekranı. Oyun sahnesinin üstünde, zoom'suz çalışır. */
export class UIScene extends Phaser.Scene {
  private g!: GameScene;
  private clock!: Phaser.GameObjects.Text;
  private lvl!: Phaser.GameObjects.Text;
  private kills!: Phaser.GameObjects.Text;
  private xp!: Phaser.GameObjects.Rectangle;
  private hp!: Phaser.GameObjects.Rectangle;
  constructor() {
    super('UI');
  }
  init(d: { game: GameScene }) {
    this.g = d.game;
  }
  create() {
    const W = this.scale.width;
    this.add.rectangle(12, 14, W - 24, 9, 0x000000, 0.55).setOrigin(0);
    this.xp = this.add.rectangle(13, 15, 0, 7, 0x5be0a3).setOrigin(0);
    this.add.rectangle(12, 26, 120, 5, 0x000000, 0.55).setOrigin(0);
    this.hp = this.add.rectangle(13, 27, 118, 3, 0x5be0a3).setOrigin(0);
    this.clock = this.add
      .text(W / 2, 44, '09:00', {
        fontFamily: FONT_PIX,
        fontSize: '34px',
        fontStyle: '700',
        color: COL.ink,
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.lvl = this.add.text(14, 36, 'SV 1', {
      fontFamily: FONT_PIX,
      fontSize: '15px',
      color: COL.ink,
      backgroundColor: '#00000088',
      padding: { x: 8, y: 3 },
    });
    this.add.text(14, 64, `${['PZT', 'SAL', 'ÇAR', 'PER', 'CUM'][Save.dayIdx()]}`, {
      fontFamily: FONT_PIX,
      fontSize: '13px',
      color: COL.postit,
    });
    this.kills = this.add
      .text(W - 14, 36, '☠ 0', {
        fontFamily: FONT_PIX,
        fontSize: '15px',
        color: COL.ink,
        backgroundColor: '#00000088',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(1, 0);
    this.g.events.on('levelup', (opts: { kind: string; id?: string; lv?: number; amt?: number }[]) =>
      this.showCards(opts),
    );
    this.g.events.on('over', (r: { win: boolean; total: number }) => this.showOver(r));
  }
  update() {
    const p = this.g.p;
    if (!p) return;
    this.clock.setText(clockStr(this.g.t));
    this.lvl.setText('SV ' + p.level);
    this.kills.setText('☠ ' + p.kills);
    this.xp.width = (this.scale.width - 26) * Math.min(1, p.xp / p.xpNext);
    this.hp.width = 118 * Math.max(0, p.hp / p.maxHp);
    this.hp.fillColor = p.hp / p.maxHp > 0.5 ? 0x5be0a3 : p.hp / p.maxHp > 0.25 ? 0xffd84d : 0xff5d73;
  }
  private showCards(opts: { kind: string; id?: string; lv?: number; amt?: number }[]) {
    const { width: W, height: H } = this.scale;
    const c = this.add.container(0, 0);
    c.add(this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.88).setOrigin(0).setInteractive());
    c.add(
      this.add
        .text(W / 2, H * 0.2, 'TERFİ!', { fontFamily: FONT_PIX, fontSize: '46px', color: COL.postit })
        .setOrigin(0.5),
    );
    const cw = Math.min(380, W - 32);
    opts.forEach((o, i) => {
      const y = H * 0.33 + i * 96;
      const isW = o.kind === 'w',
        d = isW ? WD[o.id!] : o.kind === 'p' ? PD[o.id!] : null;
      const name = d ? d.name : 'Simit Molası',
        icon = d ? d.icon : '🥯',
        desc = isW ? WD[o.id!].desc[o.lv || 0] : d ? (d as { desc: string }).desc : '40 can yenilenir.';
      const card = this.add.container(W / 2, y);
      const bg = this.add
        .rectangle(0, 0, cw, 84, isW ? 0xffd84d : o.kind === 'p' ? 0x8fb8ff : 0x5be0a3)
        .setAngle((i % 2 ? 1 : -1) * 0.8);
      card.add([
        bg,
        this.add.text(-cw / 2 + 14, 0, icon, { fontSize: '30px' }).setOrigin(0, 0.5),
        this.add.text(-cw / 2 + 62, -24, name + (o.lv ? `  SV ${o.lv + 1}` : '  YENİ'), {
          fontFamily: FONT_BODY,
          fontSize: '17px',
          fontStyle: '800',
          color: COL.paperInk,
        }),
        this.add.text(-cw / 2 + 62, 0, desc, {
          fontFamily: FONT_BODY,
          fontSize: '13.5px',
          color: COL.paperInk,
          wordWrap: { width: cw - 76 },
        }),
      ]);
      card.setAlpha(0).setY(y + 16);
      this.tweens.add({ targets: card, alpha: 1, y, duration: 260, delay: i * 60, ease: 'Back.Out' });
      bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        c.destroy();
        this.g.choose(o);
      });
      c.add(card);
    });
  }
  private showOver(r: { win: boolean; total: number }) {
    const { width: W, height: H } = this.scale;
    const c = this.add.container(0, 0);
    c.add(this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.85).setOrigin(0).setInteractive());
    c.add(this.add.rectangle(W / 2, H / 2, Math.min(380, W - 32), 300, COL.paper));
    c.add(
      this.add
        .text(W / 2, H / 2 - 110, r.win ? 'Mesai bitti!' : 'Yaka paça uğurlandınız', {
          fontFamily: FONT_PIX,
          fontSize: '28px',
          color: COL.paperInk,
          align: 'center',
          wordWrap: { width: Math.min(340, W - 60) },
        })
        .setOrigin(0.5),
    );
    c.add(
      this.add
        .text(
          W / 2,
          H / 2 - 40,
          `Çıkış: ${clockStr(this.g.t)} · Seviye ${this.g.p.level} · ☠ ${this.g.p.kills}\nPrim: +₺${r.total} · Kasa: ₺${Save.data.gold}`,
          { fontFamily: FONT_BODY, fontSize: '15px', color: '#3c3650', align: 'center' },
        )
        .setOrigin(0.5),
    );
    c.add(
      button(
        this,
        W / 2,
        H / 2 + 50,
        Math.min(340, W - 60),
        50,
        r.win ? 'ERTESİ SABAH' : 'YENİDEN BAŞVUR',
        () => {
          this.scene.stop();
          this.g.scene.restart({ persona: this.g.persona });
        },
      ),
    );
    c.add(
      button(
        this,
        W / 2,
        H / 2 + 110,
        Math.min(340, W - 60),
        44,
        'Ana menü',
        () => {
          this.scene.stop();
          this.g.scene.start('Title');
        },
        false,
      ),
    );
  }
}
