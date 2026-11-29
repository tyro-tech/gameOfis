import Phaser from 'phaser';
import { EVOS, PD, WD, clockStr } from '../data';
import { Save } from '../systems/save';
import type { BannerMsg, GameScene, Option } from './GameScene';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/** HUD + terfi kartları + mesai sonu ekranı. Oyun sahnesinin üstünde, zoom'suz çalışır. */
export class UIScene extends Phaser.Scene {
  private g!: GameScene;
  private clock!: Phaser.GameObjects.Text;
  private lvl!: Phaser.GameObjects.Text;
  private kills!: Phaser.GameObjects.Text;
  private xp!: Phaser.GameObjects.Rectangle;
  private hp!: Phaser.GameObjects.Rectangle;
  private bannerBox?: Phaser.GameObjects.Container;
  /** açık terfi kartları; seçim nereden gelirse gelsin ('chosen') kapanır */
  private cards?: Phaser.GameObjects.Container;
  private bannerTimer?: Phaser.Time.TimerEvent;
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
    this.add.text(56, 64, '🦅 24 · KARTAL YUVASI', {
      fontFamily: FONT_BODY,
      fontSize: '11px',
      fontStyle: '800',
      color: '#e6b422',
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
    const onLevel = (opts: Option[]) => this.showCards(opts),
      onOver = (r: { win: boolean; total: number }) => this.showOver(r),
      onBanner = (m: BannerMsg) => this.showBanner(m),
      onChosen = () => this.cards?.destroy();
    this.g.events.on('levelup', onLevel);
    this.g.events.on('over', onOver);
    this.g.events.on('banner', onBanner);
    this.g.events.on('chosen', onChosen);
    // Sahne yeniden başlarken eski dinleyiciler kalmasın (yalnızca kendi dinleyicilerimiz)
    this.events.once('shutdown', () => {
      this.g.events.off('levelup', onLevel);
      this.g.events.off('over', onOver);
      this.g.events.off('banner', onBanner);
      this.g.events.off('chosen', onChosen);
    });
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
  /** Prototipteki #banner: altta kâğıt kutu, "OF!İŞ · BİLDİRİM" + saat, başlık, alt metin; 3,4 sn. */
  private showBanner(m: BannerMsg) {
    const { width: W, height: H } = this.scale;
    this.bannerBox?.destroy();
    this.bannerTimer?.remove();
    const bw = Math.min(380, W - 32),
      pad = 13;
    const sub = this.add.text(-bw / 2 + pad, 0, m.sub, {
      fontFamily: FONT_BODY,
      fontSize: '13.5px',
      color: '#3c3650',
      lineSpacing: 2,
      wordWrap: { width: bw - pad * 2 },
    });
    const title = this.add.text(-bw / 2 + pad, 0, m.title, {
      fontFamily: FONT_BODY,
      fontSize: '16px',
      fontStyle: '800',
      color: COL.paperInk,
      wordWrap: { width: bw - pad * 2 },
    });
    const appColor = m.danger ? '#d63a52' : '#3a66d6';
    const app = this.add.text(-bw / 2 + pad, 0, 'OF!İŞ · BİLDİRİM', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      fontStyle: '800',
      color: appColor,
    });
    const clk = this.add
      .text(bw / 2 - pad, 0, clockStr(this.g.t), {
        fontFamily: FONT_BODY,
        fontSize: '10px',
        fontStyle: '800',
        color: appColor,
      })
      .setOrigin(1, 0);
    const h = 9 + app.height + 2 + title.height + 1 + sub.height + 11;
    let y = -h / 2 + 9;
    app.setY(y);
    clk.setY(y);
    y += app.height + 2;
    title.setY(y);
    y += title.height + 1;
    sub.setY(y);
    const bg = this.add.rectangle(0, 0, bw, h, COL.paper).setStrokeStyle(0);
    const box = this.add.container(W / 2, H - 18 - h / 2, [bg, app, clk, title, sub]).setDepth(10);
    box.setAlpha(0).setY(box.y + 14);
    this.tweens.add({ targets: box, alpha: 1, y: H - 18 - h / 2, duration: 250 });
    this.bannerBox = box;
    this.bannerTimer = this.time.delayedCall(3400, () =>
      this.tweens.add({
        targets: box,
        alpha: 0,
        y: box.y + 14,
        duration: 250,
        onComplete: () => box.destroy(),
      }),
    );
  }
  private cardInfo(o: Option): { icon: string; name: string; tag: string; desc: string; color: number } {
    if (o.kind === 'evo') {
      const v = EVOS.find((x) => x.to === o.id)!;
      return {
        icon: WD[o.id].icon,
        name: 'EVRİM: ' + WD[o.id].name,
        tag: 'ALTIN',
        desc: `${WD[v.w].name} + ${PD[v.p].name}: ${WD[o.id].desc[0]}`,
        color: 0xffc94d,
      };
    }
    if (o.kind === 'w') {
      const d = WD[o.id];
      return {
        icon: d.icon,
        name: d.name,
        tag: o.lv ? `SV ${o.lv + 1}` : 'YENİ',
        desc: d.desc[o.lv],
        color: 0xffd84d,
      };
    }
    if (o.kind === 'p') {
      const d = PD[o.id];
      return {
        icon: d.icon,
        name: d.name,
        tag: o.lv ? `SV ${o.lv + 1}` : 'YENİ',
        desc: d.desc,
        color: 0x8fb8ff,
      };
    }
    return o.amt > 100
      ? { icon: '🏖️', name: 'Yıllık İzin', tag: '', desc: 'Canın tamamen dolar.', color: 0x5be0a3 }
      : { icon: '🥯', name: 'Simit Molası', tag: '', desc: '40 can yenilenir.', color: 0x5be0a3 };
  }
  private showCards(opts: Option[]) {
    const { width: W, height: H } = this.scale;
    this.cards?.destroy();
    const c = this.add.container(0, 0).setDepth(20);
    this.cards = c;
    c.add(this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.88).setOrigin(0).setInteractive());
    c.add(
      this.add
        .text(W / 2, H * 0.2, opts[0]?.kind === 'evo' ? 'EVRİM!' : 'TERFİ!', {
          fontFamily: FONT_PIX,
          fontSize: '46px',
          color: COL.postit,
        })
        .setOrigin(0.5),
    );
    const cw = Math.min(380, W - 32);
    opts.forEach((o, i) => {
      const y = H * 0.33 + i * 96;
      const info = this.cardInfo(o);
      const card = this.add.container(W / 2, y);
      const bg = this.add.rectangle(0, 0, cw, 84, info.color).setAngle((i % 2 ? 1 : -1) * 0.8);
      if (o.kind === 'evo') bg.setStrokeStyle(3, 0xffffff);
      card.add([
        bg,
        this.add.text(-cw / 2 + 14, 0, info.icon, { fontSize: '30px' }).setOrigin(0, 0.5),
        this.add.text(-cw / 2 + 62, -24, info.name + (info.tag ? `  ${info.tag}` : ''), {
          fontFamily: FONT_BODY,
          fontSize: '17px',
          fontStyle: '800',
          color: COL.paperInk,
        }),
        this.add.text(-cw / 2 + 62, 0, info.desc, {
          fontFamily: FONT_BODY,
          fontSize: '13.5px',
          color: COL.paperInk,
          wordWrap: { width: cw - 76 },
        }),
      ]);
      card.setAlpha(0).setY(y + 16);
      this.tweens.add({ targets: card, alpha: 1, y, duration: 260, delay: i * 60, ease: 'Back.Out' });
      bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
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
