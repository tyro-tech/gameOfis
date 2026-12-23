import Phaser from 'phaser';
import type { Rect } from './layout';
import { BOSS_BAR_H, BOSS_PAD } from './hud-v2';
import { KIT, num } from './kit-ink';
import { tile } from './kit-parts';
import { FONT_BODY, FONT_PIX } from './theme';
import { Access } from './access';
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
 * T10 (Cenk 2026-12-13 "boss oyunlardaki gibi ayrı çubuk olsun yukarda, kafasının üstünde görüntüyü engelliyor"):
 * F6I'nin dünyadaki çubuğu (boss'un üstünde) kalktı; çubuk yine HUD'da, `hud.v2.boss` yuvasında (dikeyde tam
 * genişlik, T20'den beri yığının en altında: çiplerin altı, `moveTo` + `hud-v2.ts bandStack`; PC'de üst orta, A ile sağ küme arası). Boss ayaktayken hep görünür (ekran dışındayken de;
 * kenar oku + mesafe ayrıca). Derinlik HUD katmanında (`BOSS_BAR_DEPTH`).
 *
 * T10 tur 2 (Cenk 2026-12-13 "boss ismi ve can arkaplan rengi olduğu için boss ismi kısmını da can zannediyorum"):
 * isim plakası artık dolgusuz: koyu hücre, ad boss renginde yazı. Renkli dolgu yalnız candır. Dikeyde çubuk kendi
 * mürekkep çerçeveli kuyusunda, plakadan 2 px koyu aralıkla ve üst/alt `WELL_INSET` payla ayrı (ad hücresi tam boy,
 * çubuk ince tüp); PC'de ad üst satırda, çubuk altında.
 *
 * Arayüz v3 (2026-12-23): ad hücresi krem kâğıt + mürekkep yazı (masa isimliği; can dolgusu değil), solda boss renginde
 * şerit + ince çerçeve (öfkede ikisi nabız atar), sağ alta sert gölge; evre kareleri mürekkep konturlu, dolu çubuğun
 * üstünde de seçilir.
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

/** T10: HUD katmanı (F6I öncesi gibi; dünya üstü balonların ve plakaların üstünde) */
export const BOSS_BAR_DEPTH = 7;

const PIP = 6,
  PIP_GAP = 3,
  /** plaka yazısının yatay iç boşluğu */
  PLATE_PAD = 6,
  /** dikeyde çubuğun en az payı (plaka bunu yiyemez; yoksa kısa ad). F6O: süre etiketi de ayrıca ayrılır */
  WELL_MIN = 0.38,
  /** boş evre karesi ve boşluktaki çentik */
  DIM = 0x4a4260,
  /** soldaki boss şeridi dahil çerçeve payı (kontur 2 + şerit 4) */
  LEFT = 6,
  /** T10 tur 2 dikey: çubuk kuyusunun panel içindeki üst/alt payı (ad hücresi tam boy kalır) */
  WELL_INSET = 2,
  /** dikey: ad hücresi ile çubuk arası koyu aralık */
  PLATE_GAP = 2;

type Rc = Phaser.GameObjects.Rectangle;

export class BossBar {
  private c: Phaser.GameObjects.Container;
  /** boss renginde iç çizgi (öfkede nabız) */
  private accent: Rc;
  private plate: Rc;
  /** ad hücresinin alt gölge çizgisi (kit kâğıdı gibi) */
  private plateSh: Rc;
  /** çubuğun mürekkep çerçevesi (dikeyde plakaya göre kayar) */
  private frame: Rc;
  private name: Phaser.GameObjects.Text;
  private tag: Phaser.GameObjects.Text;
  private pips: Rc[];
  private ghost: Rc;
  private flash: Rc;
  private fill: Rc;
  private hi: Rc;
  private sh: Rc;
  /** arayüz v3: dolgunun çapraz çizgisi ve mürekkep ucu (kit dokusu, HUD çubuklarıyla aynı aile) */
  private stripe: Phaser.GameObjects.TileSprite;
  private end: Rc;
  private notches: Rc[];
  private notchAt: number[] = [];
  /** çubuğun iç kuyusu (dolgu bölgesi) */
  private well: Rect;
  private wellBg: Rc;
  private trail = new GhostTrail();
  private key = '';
  private color = 0xff5d73;
  private lit = false;
  private last = 0;
  private view: TrailView = { fill: 1, ghost: 1, flash: 1 };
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
    // sert gölge + mürekkep kontur (2 px) + boss renginde şerit (solda 4 px) ve 1 px iç çizgi + yüz: PC kâğıt, bant mürekkep
    const drop = add(x + 2, y + 2, w, h, INK),
      ink = add(x, y, w, h, INK);
    this.accent = add(x + 2, y + 2, w - 4, h - 4, this.color);
    const panel = add(x + LEFT, y + 3, w - LEFT - 3, h - 6, inline ? INK : num(KIT.paper));
    // çubuğun kuyusu: dikeyde panelin içi (plaka solda, `layoutName` daraltır), PC'de ad satırının altı
    this.well = inline
      ? { x: x + 3, y: y + 3 + WELL_INSET, w: w - 6, h: h - 6 - 2 * WELL_INSET }
      : { x: x + LEFT + 5, y: y + pad + font + 5, w: w - LEFT - 13, h: barH - 2 };
    const W = this.well;
    // çubuğun kendi mürekkep çerçevesi (1 px); dikeyde kuyu `layoutName`'de plakanın sağına kayar
    this.frame = add(W.x - 1, W.y - 1, W.w + 2, W.h + 2, INK);
    const wellR = add(W.x, W.y, W.w, W.h, 0x5a53a0);
    this.wellBg = wellR;
    this.ghost = add(W.x, W.y, 0, W.h, GHOST_COL);
    this.flash = add(W.x, W.y, 0, W.h, FLASH_COL);
    this.fill = add(W.x, W.y, 0, W.h, this.color);
    const band = W.h >= 12 ? 2 : 1;
    this.stripe = tile(scene, 'stripe', W.x, W.y, 1, W.h);
    this.end = add(W.x, W.y, 2, W.h, INK);
    this.hi = add(W.x, W.y, 0, band, 0xffffff, 0.6);
    this.sh = add(W.x, W.y + W.h - band, 0, band, 0x000000, 0.3);
    this.notches = [0, 1].map(() => add(W.x, W.y, 1, W.h, INK));
    // isim plakası: krem hücre, mürekkep yazı (renkli dolgu yalnız can)
    const pix = !inline && !big && font % 8 === 0,
      plateH = inline ? h - 6 : font + 4,
      plateY = inline ? y + 3 : y + pad - 2;
    this.plate = add(inline ? x + LEFT : x + LEFT - 1, plateY, 10, plateH, num(KIT.paper), inline ? 1 : 0);
    this.plateSh = add(this.plate.x, plateY + plateH - 2, 10, 2, num(KIT.paperSh), inline ? 1 : 0);
    this.name = scene.add
      .text(this.plate.x + PLATE_PAD, plateY + plateH / 2, '', {
        // pixel yazı yalnız tam sayı ızgarada (8'in katı); F6O kompakt çubuk 11–16 px Rubik
        fontFamily: pix ? FONT_PIX : FONT_BODY,
        fontSize: `${font}px`,
        fontStyle: pix ? '700' : '800',
        color: KIT.ink,
      })
      .setOrigin(0, 0.5);
    // süre (BL1): sağda, beyaz + mürekkep kontur (dolgunun ve boşluğun üstünde okunur)
    const pipsW = 2 * PIP + PIP_GAP,
      rowY = inline ? y + h / 2 : plateY + plateH / 2,
      right = inline ? W.x + W.w - 5 : x + w - 9;
    const pipAt = (k: number, o: number, col: number) =>
        add(
          right - pipsW + k * (PIP + PIP_GAP) - o,
          Math.round(rowY - PIP / 2) - o,
          PIP + 2 * o,
          PIP + 2 * o,
          col,
        ),
      pipInk = [0, 1].map((k) => pipAt(k, 2, INK));
    this.pips = [0, 1].map((k) => pipAt(k, 0, DIM));
    this.tag = scene.add
      .text(right - pipsW - 6, rowY, '', {
        // F6O: süre ad yazısıyla aynı boyda (kompakt çubukta 16 px pixel yazı adın yerini yiyordu)
        fontFamily: pix ? FONT_PIX : FONT_BODY,
        fontSize: pix ? '16px' : `${font}px`,
        fontStyle: pix ? '' : '800',
        // bantta çubuğun üstünde (beyaz + kontur), PC'de kâğıtta (mürekkep)
        ...(inline
          ? { color: '#ffffff', stroke: KIT.ink, strokeThickness: pix ? 4 : 3 }
          : { color: KIT.ink }),
      })
      .setOrigin(1, 0.5);
    const parts: Phaser.GameObjects.GameObject[] = [drop, ink, this.accent, panel, this.frame];
    parts.push(
      wellR,
      this.ghost,
      this.flash,
      this.fill,
      this.stripe,
      this.hi,
      this.sh,
      this.end,
      ...this.notches,
    );
    parts.push(this.plate, this.plateSh, this.name, this.tag, ...pipInk, ...this.pips);
    this.c = scene.add.container(0, 0, parts).setDepth(BOSS_BAR_DEPTH).setVisible(false);
  }
  /** ad plakası: tam ad sığmazsa kısa ad; dikeyde çubuk plakanın sağından başlar */
  private layoutName(s: BossBarState) {
    const tg = tagText(s.tag);
    this.tag.setText(tg).setVisible(!!tg);
    // F6O: plaka süre etiketine ve evre karelerine değmez (ölçülen genişlikle; eskiden sabit 60 px payı)
    const pipsW = 2 * PIP + PIP_GAP,
      tagW = tg ? Math.ceil(this.tag.width) + 6 : 0,
      maxPlate = this.inline
        ? Math.min(
            Math.floor(this.r.w * (1 - WELL_MIN)),
            this.r.w - LEFT - 4 - PLATE_GAP - (5 + pipsW + tagW + 4),
          )
        : this.r.w - LEFT - 1 - 9 - pipsW - tagW - 6;
    this.name.setText(s.name);
    if (this.name.width + 2 * PLATE_PAD > maxPlate) this.name.setText(s.short);
    // yine sığmıyorsa harf harf "…" (plaka hiçbir ölçüde çubuğu yutmaz)
    for (let n = this.name.text; n.length > 1 && this.name.width + 2 * PLATE_PAD > maxPlate;)
      this.name.setText((n = n.slice(0, -1)).trimEnd() + '…');
    const pw = Math.ceil(this.name.width) + 2 * PLATE_PAD;
    this.plate.width = pw;
    this.plateSh.width = pw;
    if (this.inline) {
      // T10 tur 2: plaka ile çubuk arasında koyu aralık + çubuğun 1 px mürekkep çerçevesi
      const x0 = this.r.x + LEFT + pw + PLATE_GAP + 1;
      this.well = { ...this.well, x: x0, w: this.r.x + this.r.w - 3 - 1 - x0 };
      for (const o of [this.ghost, this.flash, this.fill, this.stripe, this.hi, this.sh]) o.setX(x0);
      this.wellBg.setX(x0).setSize(this.well.w, this.well.h);
      this.frame.setX(x0 - 1).setSize(this.well.w + 2, this.well.h + 2);
    }
    this.notchAt = notchXs(this.well.w);
    this.notches.forEach((n, i) => n.setX(this.well.x + this.notchAt[i]));
  }
  private paint(s: BossBarState, lit: boolean) {
    const col = s.color,
      hot = lit ? mix(col, 0xffffff, 0.45) : col;
    this.accent.setFillStyle(hot);
    this.fill.setFillStyle(col);
    this.pips.forEach((p, i) => p.setFillStyle(i < s.phase ? 0xffffff : DIM));
  }
  /** her kare: boss yoksa (null) gizli */
  update(s: BossBarState | null) {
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
    this.stripe.setVisible(fw > 0).setSize(Math.max(1, fw), this.well.h);
    this.end.setVisible(fw > 2 && fw < W - 2).setX(this.well.x + fw - 2);
    this.flash.width = barPx(W, Access.noFlash ? v.fill : v.flash); // yanıp sönmeyi azalt: beyaz vuruş parlaması yok (kayıp can izi kalır)
    this.ghost.width = barPx(W, v.ghost);
    // çentik: dolgunun içinde mürekkep, boşlukta soluk çizgi (iz/boşluk üstünde de seçilir)
    this.notches.forEach((n, i) => n.setFillStyle(this.notchAt[i] < fw ? INK : 0x2b284e));
    if (!this.c.visible) this.c.setVisible(true);
  }
  get visible() {
    return this.c.visible;
  }
  /**
   * T20: çubuğun üst kenarını taşı (dikey bantta yığının en altı, `bandStack`; çip satırı gelip gidince). Tam sayı
   * piksel; çocuklar kurulduğu yerde kalır, yalnız kap kayar.
   */
  moveTo(y: number) {
    const dy = Math.round(y) - this.r.y;
    if (this.c.y !== dy) this.c.setY(dy);
  }
  /** test/denetim: ekrandaki kutu (mantıksal px) */
  get rect(): Rect {
    return { ...this.r, y: this.r.y + this.c.y };
  }
  /** test/denetim: son karenin dolgu / iz / parlama oranları, piksel genişlikleri, öfke nabzı, plaka ve süre */
  get probe() {
    return {
      ...this.view,
      px: { fill: this.fill.width, ghost: this.ghost.width, flash: this.flash.width },
      well: { ...this.well, y: this.well.y + this.c.y },
      lit: this.lit,
      name: this.name.text,
      tag: this.tag.visible ? this.tag.text : '',
      plate: { x: this.plate.x, y: this.plate.y + this.c.y, w: this.plate.width, h: this.plate.height },
      notches: this.notchAt.map((n) => this.well.x + n),
    };
  }
  destroy() {
    this.c.destroy();
  }
}
