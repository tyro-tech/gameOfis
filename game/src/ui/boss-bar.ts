import Phaser from 'phaser';
import type { Rect } from './layout';
import { BOSS_BAR_H, BOSS_PAD } from './hud-v2';
import { FONT_BODY, FONT_PIX } from './theme';

/**
 * HUD v2 boss çubuğu (kart F5D; yer `layout.hud.v2.boss`, `ui/hud-v2.ts`): üst ortada geniş panel, boss adı (boss
 * renginde) + evre işaretleri (iki kare: I her zaman, II öfkede dolu; yeni metin yok) + can çubuğu (geride kalan açık
 * iz, kozmetik). Boss yokken gizli. Yalnız çizim: durum her kare `update` ile gelir (UIScene.drawBossUi).
 */
export interface BossBarState {
  /** tam ad (sığmazsa kısa ad) */
  name: string;
  short: string;
  /** boss rengi */
  color: number;
  hp: number;
  maxhp: number;
  /** evre: 1 normal, 2 öfke */
  phase: 1 | 2;
  /** BL1 lider etiketi ("· 1:15"), yoksa boş */
  tag: string;
}

const PIP = 8,
  PIP_GAP = 4;

export class BossBar {
  private c: Phaser.GameObjects.Container;
  private panel: Phaser.GameObjects.Rectangle;
  private name: Phaser.GameObjects.Text;
  private pips: Phaser.GameObjects.Rectangle[];
  private trail: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private barW: number;
  private trailK = 1;
  private key = '';
  private inline: boolean;
  constructor(
    scene: Phaser.Scene,
    private r: Rect,
    font: number,
    big: boolean,
    pad = BOSS_PAD,
    barH = BOSS_BAR_H,
    /** F5L dikey bant: tek satır, ad + süre + evre kareleri çubuğun içinde (yükseklik `r.h`) */
    inline = false,
  ) {
    const { x, y, w, h } = r;
    this.inline = inline;
    this.panel = scene.add.rectangle(x, y, w, h, 0x0e0c16, 0.86).setOrigin(0).setStrokeStyle(2, 0xff5d73);
    let bg: Phaser.GameObjects.Rectangle;
    if (inline) {
      // çubuk panelin içini doldurur; yazı çubuğun üstünde beyaz + siyah kontur (dolu ve boş kısımda okunur)
      const bx = x + 3,
        by = y + 3,
        bh = h - 6;
      this.barW = w - 6 - 2;
      bg = scene.add
        .rectangle(bx, by, w - 6, bh, 0x000000, 0.7)
        .setOrigin(0)
        .setStrokeStyle(1, 0x5a2430);
      this.trail = scene.add.rectangle(bx + 1, by + 1, this.barW, bh - 2, 0xffe3e7, 0.45).setOrigin(0);
      this.fill = scene.add.rectangle(bx + 1, by + 1, this.barW, bh - 2, 0xff5d73, 0.85).setOrigin(0);
      this.name = scene.add
        .text(x + 8, y + h / 2, '', {
          fontFamily: FONT_BODY,
          fontSize: `${font}px`,
          fontStyle: '800',
          color: '#ffffff',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5);
      this.pips = [0, 1].map((k) =>
        scene.add
          .rectangle(x + w - 8 - (2 - k) * PIP - (1 - k) * PIP_GAP, y + (h - PIP) / 2, PIP, PIP)
          .setOrigin(0),
      );
    } else {
      const by = y + pad + font + 4;
      this.barW = w - 16 - 2;
      this.name = scene.add
        .text(x + 8, y + pad + font / 2, '', {
          fontFamily: big ? FONT_BODY : FONT_PIX,
          fontSize: `${font}px`,
          fontStyle: big ? '800' : '700',
          color: '#ff5d73',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5);
      this.pips = [0, 1].map((k) =>
        scene.add
          .rectangle(x + w - 8 - (2 - k) * PIP - (1 - k) * PIP_GAP, y + pad + (font - PIP) / 2, PIP, PIP)
          .setOrigin(0),
      );
      bg = scene.add
        .rectangle(x + 8, by, w - 16, barH, 0x000000, 0.7)
        .setOrigin(0)
        .setStrokeStyle(1, 0x5a2430);
      this.trail = scene.add.rectangle(x + 9, by + 1, this.barW, barH - 2, 0xffe3e7).setOrigin(0);
      this.fill = scene.add.rectangle(x + 9, by + 1, this.barW, barH - 2, 0xff5d73).setOrigin(0);
    }
    this.c = scene.add
      .container(0, 0, [this.panel, bg, this.trail, this.fill, this.name, ...this.pips])
      .setDepth(7)
      .setVisible(false);
  }
  /** her kare: boss yoksa (null) gizli */
  update(s: BossBarState | null) {
    if (!s) {
      if (this.c.visible) this.c.setVisible(false);
      this.trailK = 1;
      this.key = '';
      return;
    }
    const k = Math.max(0, Math.min(1, s.hp / Math.max(1, s.maxhp))),
      key = `${s.name}|${s.tag}|${s.color}|${s.phase}`;
    if (key !== this.key) {
      this.key = key;
      const hex = `#${s.color.toString(16).padStart(6, '0')}`,
        room = this.r.w - 16 - 2 * PIP - PIP_GAP - 8;
      if (!this.inline) this.name.setColor(hex);
      this.name.setText(s.name + s.tag);
      if (this.name.width > room) this.name.setText(s.short + s.tag);
      this.panel.setStrokeStyle(2, s.color, 0.9);
      this.fill.setFillStyle(s.color, this.inline ? 0.85 : 1);
      this.pips.forEach((p, i) => {
        const on = i < s.phase;
        // çubuğun içinde: kare beyaz kenarlı (boss rengi dolgunun üstünde de seçilsin)
        p.setFillStyle(this.inline ? 0xffffff : s.color, on ? 1 : 0).setStrokeStyle(
          1,
          this.inline ? 0xffffff : s.color,
          1,
        );
      });
    }
    // geride kalan iz: canın üstündeyse yavaşça iner (kozmetik, kare başına)
    this.trailK = k >= this.trailK ? k : this.trailK + (k - this.trailK) * 0.08;
    this.fill.width = Math.round(this.barW * k);
    this.trail.width = Math.round(this.barW * this.trailK);
    if (!this.c.visible) this.c.setVisible(true);
  }
  get visible() {
    return this.c.visible;
  }
  /** test/denetim: ekrandaki kutu (mantıksal px) */
  get rect(): Rect {
    return { ...this.r };
  }
  destroy() {
    this.c.destroy();
  }
}
