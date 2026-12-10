import Phaser from 'phaser';
import type { Rect } from './layout';
import { BOSS_BAR_H, BOSS_PAD } from './hud-v2';
import { FONT_BODY, FONT_PIX } from './theme';
import {
  FLASH_COL,
  GHOST_COL,
  GhostTrail,
  INK,
  barPx,
  mix,
  notchXs,
  rageLit,
  tagText,
  type TrailView,
} from './boss-bar-fx';
import { reducedMotion } from './ulti-ready-view';

/**
 * HUD v2 boss çubuğu (kart F5D; yer `layout.hud.v2.boss`, `ui/hud-v2.ts`). F5V (Cenk 2026-12-10 "boss'un canını
 * biraz daha güzel göster"): kalın mürekkep konturu + boss renginde ince iç çizgi, boss renginde **isim plakası**
 * (mürekkep yazı), kademeli dolgu (üstte açık, altta koyu şerit), hasarda beyaz parlama + gecikmeli kırmızımsı kayıp
 * can izi (`boss-bar-fx.ts`), %50 ve %25 eşik çentikleri, öfkede (evre II) iki kademeli nabız; süre (BL1 lider
 * etiketi) sağda ayrı, kontürlü. Evre kareleri I/II kalır. Tüm kutular tam sayı piksel; azaltılmış harekette iz,
 * parlama ve nabız yok. Boss yokken gizli. Yalnız çizim: durum her kare `update` ile gelir (UIScene.drawBossUi).
 *
 * Dikey bant (`inline`): tek satır [plaka | çubuk … süre ▪▪]. Yatay/PC: üst satır [plaka … süre ▪▪], altında çubuk.
 *
 * F6I (Cenk 2026-12-10 "bossun canı boss'un üstüne koy eskisi gibi"): çubuk dünyada, boss'un üstünde (`moveTo`,
 * yer `boss-world.ts`); kurulumdaki `r` yalnız ölçü (0,0'da). HUD'un altında (derinlik < 0).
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

/** F6I: dünyadaki çubuk HUD'un (0) ve balonların (−1) arasında */
export const BOSS_BAR_DEPTH = -0.5;

const PIP = 6,
  PIP_GAP = 3,
  /** plaka yazısının yatay iç boşluğu */
  PLATE_PAD = 6,
  /** dikeyde çubuğun en az payı (plaka bunu yiyemez; yoksa kısa ad). F6O: süre etiketi de ayrıca ayrılır */
  WELL_MIN = 0.38,
  /** boş evre karesi ve boşluktaki çentik */
  DIM = 0x4a4260;

type Rc = Phaser.GameObjects.Rectangle;

export class BossBar {
  private c: Phaser.GameObjects.Container;
  /** boss renginde iç çizgi (öfkede nabız) */
  private accent: Rc;
  private plate: Rc;
  private name: Phaser.GameObjects.Text;
  private tag: Phaser.GameObjects.Text;
  private pips: Rc[];
  private ghost: Rc;
  private flash: Rc;
  private fill: Rc;
  private hi: Rc;
  private sh: Rc;
  private notches: Rc[];
  private notchAt: number[] = [];
  /** çubuğun iç kuyusu (dolgu bölgesi) */
  private well: Rect;
  private trail = new GhostTrail();
  private key = '';
  private color = 0xff5d73;
  private lit = false;
  private last = 0;
  private view: TrailView = { fill: 1, ghost: 1, flash: 1 };
  /** F6I: kabın kayması (çubuk `r`'de kurulur, `moveTo` ile dünyadaki yerine taşınır) */
  private dx = 0;
  private dy = 0;
  constructor(
    private scene: Phaser.Scene,
    private r: Rect,
    font: number,
    big: boolean,
    pad = BOSS_PAD,
    barH = BOSS_BAR_H,
    /** F5L dikey bant: tek satır, plaka + çubuk + süre + evre kareleri (yükseklik `r.h`) */
    private inline = false,
  ) {
    const { x, y, w, h } = r,
      add = (rx: number, ry: number, rw: number, rh: number, col: number, a = 1) =>
        scene.add.rectangle(rx, ry, rw, rh, col, a).setOrigin(0);
    // kalın mürekkep konturu (2 px) + boss renginde 1 px iç çizgi + koyu panel
    const ink = add(x, y, w, h, INK, 0.96);
    this.accent = add(x + 2, y + 2, w - 4, h - 4, this.color);
    const panel = add(x + 3, y + 3, w - 6, h - 6, 0x0e0c16, 0.94);
    // çubuğun kuyusu: dikeyde panelin içi (plaka solda, `layoutName` daraltır), PC'de ad satırının altı
    this.well = inline
      ? { x: x + 3, y: y + 3, w: w - 6, h: h - 6 }
      : { x: x + 9, y: y + pad + font + 5, w: w - 18, h: barH - 2 };
    const W = this.well;
    // PC çubuğu: kendi mürekkep çerçevesi (1 px)
    const frame = inline ? null : add(W.x - 1, W.y - 1, W.w + 2, W.h + 2, INK);
    const wellR = add(W.x, W.y, W.w, W.h, 0x0b0a12);
    this.ghost = add(W.x, W.y, 0, W.h, GHOST_COL);
    this.flash = add(W.x, W.y, 0, W.h, FLASH_COL);
    this.fill = add(W.x, W.y, 0, W.h, this.color);
    const band = W.h >= 12 ? 2 : 1;
    this.hi = add(W.x, W.y, 0, band, 0xffffff, 0.35);
    this.sh = add(W.x, W.y + W.h - band, 0, band, 0x000000, 0.3);
    this.notches = [0, 1].map(() => add(W.x, W.y, 1, W.h, INK));
    // isim plakası: boss renginde, mürekkep yazı
    const pix = !inline && !big && font % 8 === 0,
      plateH = inline ? h - 6 : font + 4,
      plateY = inline ? y + 3 : y + pad - 2;
    this.plate = add(inline ? x + 3 : x + 8, plateY, 10, plateH, this.color);
    this.name = scene.add
      .text(this.plate.x + PLATE_PAD, plateY + plateH / 2, '', {
        // pixel yazı yalnız tam sayı ızgarada (8'in katı); F6O kompakt çubuk 11–16 px Rubik
        fontFamily: pix ? FONT_PIX : FONT_BODY,
        fontSize: `${font}px`,
        fontStyle: pix ? '700' : '800',
        color: '#15171c',
      })
      .setOrigin(0, 0.5);
    // süre (BL1): sağda, beyaz + mürekkep kontur (dolgunun ve boşluğun üstünde okunur)
    const pipsW = 2 * PIP + PIP_GAP,
      rowY = inline ? y + h / 2 : plateY + plateH / 2,
      right = inline ? W.x + W.w - 5 : x + w - 9;
    this.pips = [0, 1].map((k) =>
      add(right - pipsW + k * (PIP + PIP_GAP), Math.round(rowY - PIP / 2), PIP, PIP, DIM),
    );
    this.tag = scene.add
      .text(right - pipsW - 6, rowY, '', {
        // F6O: süre ad yazısıyla aynı boyda (kompakt çubukta 16 px pixel yazı adın yerini yiyordu)
        fontFamily: pix ? FONT_PIX : FONT_BODY,
        fontSize: pix ? '16px' : `${font}px`,
        fontStyle: pix ? '' : '800',
        color: '#ffffff',
        stroke: '#15171c',
        strokeThickness: pix ? 4 : 3,
      })
      .setOrigin(1, 0.5);
    const parts: Phaser.GameObjects.GameObject[] = [ink, this.accent, panel];
    if (frame) parts.push(frame);
    parts.push(wellR, this.ghost, this.flash, this.fill, this.hi, this.sh, ...this.notches);
    parts.push(this.plate, this.name, this.tag, ...this.pips);
    this.c = scene.add.container(0, 0, parts).setDepth(BOSS_BAR_DEPTH).setVisible(false);
  }
  /** F6I: çubuğun sol üst köşesi (mantıksal px; tam sayıya yuvarlanır) */
  moveTo(x: number, y: number) {
    const dx = Math.round(x) - this.r.x,
      dy = Math.round(y) - this.r.y;
    if (dx !== this.dx || dy !== this.dy) {
      this.dx = dx;
      this.dy = dy;
      this.c.setPosition(dx, dy);
    }
  }
  /** ad plakası: tam ad sığmazsa kısa ad; dikeyde çubuk plakanın sağından başlar */
  private layoutName(s: BossBarState) {
    const tg = tagText(s.tag);
    this.tag.setText(tg).setVisible(!!tg);
    // F6O: plaka süre etiketine ve evre karelerine değmez (ölçülen genişlikle; eskiden sabit 60 px payı)
    const pipsW = 2 * PIP + PIP_GAP,
      tagW = tg ? Math.ceil(this.tag.width) + 6 : 0,
      maxPlate = this.inline
        ? Math.min(Math.floor(this.r.w * (1 - WELL_MIN)), this.r.w - 7 - (5 + pipsW + tagW + 4))
        : this.r.w - 8 - 9 - pipsW - tagW - 6;
    this.name.setText(s.name);
    if (this.name.width + 2 * PLATE_PAD > maxPlate) this.name.setText(s.short);
    // yine sığmıyorsa harf harf "…" (plaka hiçbir ölçüde çubuğu yutmaz)
    for (let n = this.name.text; n.length > 1 && this.name.width + 2 * PLATE_PAD > maxPlate;)
      this.name.setText((n = n.slice(0, -1)).trimEnd() + '…');
    const pw = Math.ceil(this.name.width) + 2 * PLATE_PAD;
    this.plate.width = pw;
    if (this.inline) {
      // plaka ile çubuk arasında 1 px mürekkep (panelin koyusu)
      const x0 = this.r.x + 3 + pw + 1;
      this.well = { ...this.well, x: x0, w: this.r.x + this.r.w - 3 - x0 };
      for (const o of [this.ghost, this.flash, this.fill, this.hi, this.sh]) o.setX(x0);
    }
    this.notchAt = notchXs(this.well.w);
    this.notches.forEach((n, i) => n.setX(this.well.x + this.notchAt[i]));
  }
  private paint(s: BossBarState, lit: boolean) {
    const col = s.color,
      hot = lit ? mix(col, 0xffffff, 0.45) : col;
    this.accent.setFillStyle(hot);
    this.plate.setFillStyle(hot);
    this.fill.setFillStyle(col);
    this.pips.forEach((p, i) => p.setFillStyle(i < s.phase ? 0xffffff : DIM));
  }
  /** her kare: boss yoksa (null) gizli; `shown` false: boss ekran dışında (iz sürer, çubuk gizli; kenar oku gösterir) */
  update(s: BossBarState | null, shown = true) {
    const now = this.scene.time.now;
    if (!s) {
      if (this.c.visible) this.c.setVisible(false);
      this.key = '';
      this.last = 0;
      return;
    }
    const k = Math.max(0, Math.min(1, s.hp / Math.max(1, s.maxhp))),
      calm = reducedMotion(),
      lit = s.phase === 2 && rageLit(now, calm),
      key = `${s.name}|${s.tag}|${s.color}|${s.phase}`;
    if (key !== this.key) {
      // yeni boss (ad/renk değişti) ya da çubuk yeni göründü: iz yok
      if (!this.key.startsWith(`${s.name}|`) || this.color !== s.color) this.trail.reset(k);
      this.key = key;
      this.color = s.color;
      this.layoutName(s);
      this.lit = lit;
      this.paint(s, lit);
    } else if (lit !== this.lit) {
      this.lit = lit;
      this.paint(s, lit);
    }
    const dt = this.last ? now - this.last : 0;
    this.last = now;
    const v = (this.view = this.trail.step(k, dt, calm)),
      W = this.well.w,
      fw = barPx(W, v.fill);
    this.fill.width = fw;
    this.hi.width = fw;
    this.sh.width = fw;
    this.flash.width = barPx(W, v.flash);
    this.ghost.width = barPx(W, v.ghost);
    // çentik: dolgunun içinde mürekkep, boşlukta soluk çizgi (iz/boşluk üstünde de seçilir)
    this.notches.forEach((n, i) => n.setFillStyle(this.notchAt[i] < fw ? INK : DIM));
    if (this.c.visible !== shown) this.c.setVisible(shown);
  }
  get visible() {
    return this.c.visible;
  }
  /** test/denetim: ekrandaki kutu (mantıksal px) */
  get rect(): Rect {
    return { ...this.r, x: this.r.x + this.dx, y: this.r.y + this.dy };
  }
  /** test/denetim: son karenin dolgu / iz / parlama oranları, piksel genişlikleri, öfke nabzı, plaka ve süre */
  get probe() {
    return {
      ...this.view,
      px: { fill: this.fill.width, ghost: this.ghost.width, flash: this.flash.width },
      well: { ...this.well, x: this.well.x + this.dx, y: this.well.y + this.dy },
      lit: this.lit,
      name: this.name.text,
      tag: this.tag.visible ? this.tag.text : '',
      plate: {
        x: this.plate.x + this.dx,
        y: this.plate.y + this.dy,
        w: this.plate.width,
        h: this.plate.height,
      },
      notches: this.notchAt.map((n) => this.well.x + this.dx + n),
    };
  }
  destroy() {
    this.c.destroy();
  }
}
