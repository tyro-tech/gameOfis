import Phaser from 'phaser';
import { focusable, onBack } from '../ui/keys';
import { iconImage } from '../ui/icons';
import { frame } from '../ui/frames';
import { uiCamera, view } from '../platform/screen';
import { insets } from '../platform/safearea';
import { UPG, UPG_F2, type PersonaId } from '../data';
import { f2UpgText, faz2On } from '../systems/faz2';
import { goMorning, toTitle } from '../systems/flow';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/**
 * Özlük Hakları (İK portalı) ve Hafta Sonu — prototipteki openShop()/renderShop().
 * Primler kalıcı haklara çevrilir (fiyat base × 1,6^seviye). Hafta sonunda "Pazar akşamı sendromu" geri sayımı,
 * çıkış Pazartesi sabahına; menüden açılınca çıkış ana menüye.
 */
export class ShopScene extends Phaser.Scene {
  private weekend = false;
  private persona: PersonaId = 'pinar';
  private rows!: Phaser.GameObjects.Container;
  private gold!: Phaser.GameObjects.Text;
  private cdText?: Phaser.GameObjects.Text;
  private cdMin = 0;

  constructor() {
    super('Shop');
  }
  init(d: { weekend?: boolean; persona?: PersonaId }) {
    this.weekend = !!d.weekend;
    this.persona = d.persona ?? 'pinar';
  }

  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const { width: W, height: H } = view(this),
      cw = Math.min(400, W - 24),
      left = W / 2 - cw / 2,
      sa = insets();
    this.cameras.main.setBackgroundColor(COL.bg);
    const n0 = this.children.list.length;
    this.add.text(left, 26, this.weekend ? 'HAFTA SONU · CUMARTESİ 11:20' : 'İK PORTALI · ÖZLÜK HAKLARI', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: COL.muted,
    });
    this.add.text(left, 44, this.weekend ? 'Hafta sonu' : 'Özlük Hakları', {
      fontFamily: FONT_PIX,
      fontSize: '32px',
      color: COL.ink,
    });
    const intro = this.add.text(
      left,
      86,
      this.weekend
        ? 'Uyandın ve hemen telefona baktın. Kimse yazmamış. Bu daha da endişe verici. Biriktirdiğin primi özlük haklarına yatır; İK bunlara "yan haklar" diyor, çünkü asıl haklar yan odada.'
        : 'İK portalı. Primlerini kalıcı haklara çevir. Her şey hak edilir; bazı şeyler sadece daha pahalıya hak edilir.',
      { fontFamily: FONT_BODY, fontSize: '14px', color: '#d9d3e6', wordWrap: { width: cw }, lineSpacing: 2 },
    );
    let y = 86 + intro.height + 10;
    if (this.weekend) {
      this.cdMin = 30 * 60 + 40;
      this.cdText = this.add.text(left, y, '', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        color: COL.postit,
      });
      this.tickCountdown();
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tickCountdown() });
      y += 24;
    }
    this.gold = this.add
      .text(left + cw, 50, '', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.postit })
      .setOrigin(1, 0);
    this.rows = this.add.container(0, y);
    // başlık bloğu çentik payı kadar aşağı (satırlar container içinde, o da kayar)
    for (const o of this.children.list.slice(n0))
      (o as unknown as Phaser.GameObjects.Components.Transform).y += sa.top;
    this.render(); // kaydırmadan sonra: satır yüksekliği gerçek konuma göre hesaplansın
    const close = () => (this.weekend ? goMorning(this, this.persona) : toTitle(this));
    button(this, W / 2, H - 46 - sa.bottom, cw, 50, this.weekend ? "Pazartesi'ye dön" : 'Kapat', close);
    onBack(this, close); // PC: Esc
  }

  /** 23 "dakika"/sn: Cumartesi 11:20'den Pazar 18:00'e. */
  private tickCountdown() {
    this.cdMin = Math.max(0, this.cdMin - 23);
    const h = Math.floor(this.cdMin / 60),
      m = this.cdMin % 60;
    this.cdText?.setText(
      this.cdMin > 0
        ? `Pazar akşamı sendromuna ${h}:${String(m).padStart(2, '0')}`
        : 'Pazar 18:00. Sendrom başladı. Midende bir Pazartesi var.',
    );
  }

  /**
   * Hak listesi: ikon, ad, açıklama, seviye kutucukları, satın al (₺fiyat / TAMAM). Faz 2 (R11, docs/ux/faz2-screens.md):
   * 8 stat kaleminden sonra 18 px ayraç "TERFİ EKRANINDA · her mesai yenilenir" ve Kapsam Dışı + Atla (onaylı ad/açıklama;
   * Faz 2 kapalıyken yok). Satırlar sığmazsa (RH < 48) satır alanı dokunarak kaydırılır.
   */
  render() {
    const { width: W } = view(this),
      cw = Math.min(400, W - 24),
      left = W / 2 - cw / 2;
    this.gold.setText(`₺${Save.data.gold.toLocaleString('tr')}`);
    this.rows.removeAll(true);
    const q = typeof location !== 'undefined' ? location.search : '',
      base = Object.keys(UPG).filter((id) => !(id in UPG_F2)),
      ctl = faz2On(q) ? Object.keys(UPG_F2) : [],
      sep = ctl.length ? 18 : 0;
    // satır yüksekliği alana göre (iPhone SE'de 8 satır düğmenin altında kalıyordu)
    const { height: H } = view(this),
      n = base.length + ctl.length,
      btnTop = H - 46 - insets().bottom - 25,
      RH = Math.max(48, Math.min(60, Math.floor((btnTop - 8 - this.rows.y - sep) / n))),
      tight = RH < 54,
      ny = tight ? 4 : 7,
      dy = tight ? 21 : 25,
      ly = tight ? 34 : 39;
    let y = 0;
    for (const id of [...base, ...ctl]) {
      if (id === ctl[0]) {
        this.rows.add(
          this.add
            .text(left + 2, y + 9, 'TERFİ EKRANINDA · her mesai yenilenir', {
              fontFamily: FONT_BODY,
              fontSize: '10px',
              fontStyle: '800',
              color: COL.muted,
            })
            .setOrigin(0, 0.5)
            .setLetterSpacing(1),
        );
        y += sep;
      }
      const f2 = UPG_F2[id] ? f2UpgText(id, q) : null,
        u = { ...(UPG[id] ?? UPG_F2[id]), ...(f2 ?? {}) } as (typeof UPG)[string],
        lv = Save.up(id),
        max = lv >= u.max,
        cost = Save.cost(id),
        can = !max && Save.data.gold >= cost;
      const bg = frame(this, left + cw / 2, y + (RH - 6) / 2, cw, RH - 6, 'dark'); // pixel panel (ui/frames.ts)
      const ic = iconImage(this, id, left + 24, y + (RH - 6) / 2, 36, u.icon); // pixel ikon (ui/icons.ts)
      const nm = this.add.text(left + 44, y + ny, u.name, {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: COL.ink,
      });
      const ds = this.add.text(left + 44, y + dy, u.desc, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        color: COL.muted,
      });
      // seviye: çizilmiş kutucuklar (dolu sarı, boş koyu; 9 px "■□" karakterleri okunmuyordu)
      const lvl = this.add.container(left + 44, y + ly + 4);
      for (let k = 0; k < u.max; k++)
        lvl.add(
          this.add
            .rectangle(k * 9, 0, 7, 7, k < lv ? COL.postitN : 0x2c2640)
            .setOrigin(0, 0.5)
            .setStrokeStyle(1, k < lv ? 0xc9a227 : 0x4a4262),
        );
      const bw = 78,
        bx = left + cw - bw / 2 - 8;
      const bb = frame(this, bx, y + (RH - 6) / 2, bw, Math.min(34, RH - 14), can ? 'btn' : 'btn2');
      const bt = this.add
        .text(bx, y + (RH - 6) / 2, max ? 'TAMAM' : `₺${cost}`, {
          fontFamily: max ? FONT_BODY : FONT_PIX, // fiyat: ₺ ve rakamlar Tiny5 (main.ts "OF Rakam")
          fontSize: max ? '13px' : '16px',
          fontStyle: '800',
          color: can ? COL.paperInk : COL.muted,
        })
        .setOrigin(0.5);
      if (can)
        // dokunma alanı düğmenin 8 px dışına taşar (≥44 px)
        bb.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-8, -8, bw + 16, bb.height + 16),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        }).on('pointerup', () => {
          if (Save.buy(id)) this.render();
        });
      // PC: oklarla gez, Enter ile al (satın alınca satırlar yeniden çizilir; aynı id odağı geri alır)
      if (can) focusable(this, bb, () => Save.buy(id) && this.render(), { id: `shop:${id}` });
      this.rows.add([bg, ic, nm, ds, lvl, bb, bt]);
      y += RH;
    }
  }
}
