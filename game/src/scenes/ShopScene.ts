import Phaser from 'phaser';
import { focusable, onBack } from '../ui/keys';
import { iconImage } from '../ui/icons';
import { frame } from '../ui/frames';
import { uiCamera, view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import { FAZ3, PD, UPG, UPG_F2, UPG_F3, UPG_ORDER, type PersonaId } from '../data';
import {
  goalCtxOf,
  goalFor,
  goalTitle,
  goalView,
  goalsOn,
  gt,
  optionOpen,
  syncGoals,
} from '../systems/goals';
import { glyph } from '../ui/goals-ui';
import { contractRow, type ContractUi } from '../ui/contract-sheet';
import { itemOn } from '../systems/faz3-items';
import { f2UpgText, faz2On } from '../systems/faz2';
import { cycleZimmet, faz3On, setTwin, twinOf, zimmetId, type Twin } from '../systems/faz3';
import { ScrollArea } from '../ui/scroll-area';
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
  /** satır alanı: sığmazsa kaydırılır (iPhone SE: 12 kalem) */
  private area!: ScrollArea;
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
    // başlık bloğu çentik payı kadar aşağı
    for (const o of this.children.list.slice(n0))
      (o as unknown as Phaser.GameObjects.Components.Transform).y += sa.top;
    // R19 sözleşme seçicisi (madde açıkken): başlığın altında sabit satır, kalem listesi altında kayar
    const q = typeof location !== 'undefined' ? location.search : '';
    if (itemOn('contract', q)) {
      const u: ContractUi = {
        goals: goalsOn(q),
        ctx: goalCtxOf(q),
        onChange: () => {
          row.c.destroy();
          row = contractRow(this, left, y0, cw, u);
        },
      };
      const y0 = y + sa.top;
      let row = contractRow(this, left, y0, cw, u);
      y += row.h + 8;
    }
    // satır alanı (kaydırılabilir; düğmenin üstünde biter). Sürükleme dokunuş sayılmaz (`tapOk`).
    const top = y + sa.top,
      btnTop = H - 46 - sa.bottom - 25;
    this.area = new ScrollArea(this, left - 4, top, cw + 8, Math.max(60, btnTop - 8 - top)).fades(COL.bg);
    this.rows = this.area.content;
    this.render();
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
   * stat kalemlerinden sonra 18 px ayraç "TERFİ EKRANINDA · her mesai yenilenir" ve Kapsam Dışı + Atla (onaylı ad/açıklama;
   * Faz 2 kapalıyken yok). Faz 3 R17 (bayrak/`?faz3`): Esnek Kadro Kıdem'in, Başlangıç Zimmeti Raporlu Gün'ün ardında
   * (`upg.json` sırası). Kıdem ↔ Esnek ikizi: yürürlükteki satırda dolu radyo + "Yürürlükte", öbürüne dokunmak
   * (seviyesi varsa) bedava geçirir. Zimmet alınınca düğme seçili pasifin ikonu olur, dokunmak sıradakine geçer.
   * Satırlar sığmazsa (RH < 48) alan kaydırılır (sürükle, tekerlek; klavye odağı satırı görünür kılar).
   */
  render() {
    const { width: W } = view(this),
      cw = Math.min(400, W - 24),
      left = W / 2 - cw / 2,
      area = this.area;
    this.gold.setText(`₺${Save.data.gold.toLocaleString('tr')}`);
    this.rows.removeAll(true);
    const q = typeof location !== 'undefined' ? location.search : '',
      f3 = faz3On(q),
      base = UPG_ORDER.filter((id) => (id in UPG && !(id in UPG_F2)) || (f3 && id in UPG_F3)),
      ctl = faz2On(q) ? Object.keys(UPG_F2) : [],
      sep = ctl.length ? 18 : 0,
      // R16: hedefi bitmemiş kalem kilitli satır (alınamaz; "Önce: <hedef> · sayaç"); madde kapalıyken hep açık
      gOn = goalsOn(q),
      gctx = goalCtxOf(q);
    if (gOn && syncGoals(Save.data, gctx).length) Save.write();
    // satır yüksekliği alana göre (iPhone SE'de 8 satır düğmenin altında kalıyordu); 48'e sığmazsa 52 + kaydırma
    const n = base.length + ctl.length,
      fit = Math.floor((area.h - sep) / n),
      RH = fit >= 48 ? Math.min(60, fit) : 52,
      tight = RH < 54,
      ny = tight ? 4 : 7,
      dy = tight ? 21 : 25,
      ly = tight ? 34 : 39,
      // sürükleme dokunuş sayılmaz; işaretçisiz (programatik) çağrı geçer
      tap = (fn: () => void) => (p?: Phaser.Input.Pointer) => (!p || area.tapOk(p)) && fn();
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
      const lockDef = gOn && !optionOpen(Save.data, { upg: id }) ? goalFor({ upg: id }) : undefined,
        lockV = lockDef ? goalView(Save.data, lockDef, gctx) : null;
      const f2 = UPG_F2[id] ? f2UpgText(id, q) : null,
        u = { ...(UPG[id] ?? UPG_F2[id] ?? UPG_F3[id]), ...(f2 ?? {}) } as (typeof UPG)[string],
        lv = Save.up(id),
        max = lv >= u.max,
        cost = Save.cost(id),
        can = !lockV && !max && Save.data.gold >= cost,
        y0 = y;
      const bg = frame(this, left + cw / 2, y + (RH - 6) / 2, cw, RH - 6, 'dark'); // pixel panel (ui/frames.ts)
      const ic = iconImage(this, id, left + 24, y + (RH - 6) / 2, 36, u.icon); // pixel ikon (ui/icons.ts)
      const nm = this.add.text(left + 44, y + ny, u.name, {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: COL.ink,
      });
      const ds = this.add.text(
        left + 44,
        y + dy,
        lockV ? `${gt('req')} ${goalTitle(lockV.def)} · ${lockV.count}` : u.desc,
        {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          color: lockV ? '#c9c1f5' : COL.muted,
        },
      );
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
        bx = left + cw - bw / 2 - 8,
        by = y + (RH - 6) / 2,
        extra: Phaser.GameObjects.GameObject[] = [];
      // açıklama düğmenin altına taşmasın (iPhone SE, "mesai başına"): 12 → 10 px küçülür
      for (let f = 11; ds.width > bx - bw / 2 - 6 - (left + 44) && f >= 10; f--) ds.setFontSize(f);
      // R17 Zimmet alınmış: düğme seçili pasif (ikon + ▸), dokununca sıradaki; seviye satırında pasifin adı
      const zim = f3 && id === 'zimmet' && lv > 0;
      const live = can || zim;
      const bb = frame(this, bx, by, bw, Math.min(34, RH - 14), live ? 'btn' : 'btn2');
      let bt: Phaser.GameObjects.GameObject;
      if (zim) {
        const pid = zimmetId(Save.data);
        bt = iconImage(this, pid, bx - 10, by, 24, PD[pid]?.icon ?? '');
        const tri = this.add.graphics().fillStyle(0x1b1724, 1);
        tri.fillTriangle(bx + 20, by, bx + 14, by - 6, bx + 14, by + 6);
        extra.push(
          tri,
          this.add
            .text(left + 44 + u.max * 9 + 6, y + ly + 4, PD[pid]?.name ?? pid, {
              fontFamily: FONT_BODY,
              fontSize: '11px',
              fontStyle: '800',
              color: COL.postit,
            })
            .setOrigin(0, 0.5),
        );
      } else if (lockV) bt = glyph(this, 'lock', bx, by, 0x8a82a3);
      else
        bt = this.add
          .text(bx, by, max ? 'TAMAM' : `₺${cost}`, {
            fontFamily: max ? FONT_BODY : FONT_PIX, // fiyat: ₺ ve rakamlar Tiny5 (main.ts "OF Rakam")
            fontSize: max ? '13px' : '16px',
            fontStyle: '800',
            color: can ? COL.paperInk : COL.muted,
          })
          .setOrigin(0.5);
      const act = zim
        ? () => {
            cycleZimmet(Save.data);
            Save.write();
            this.render();
          }
        : () => Save.buy(id) && this.render();
      const reveal = () => area.reveal(y0, y0 + RH);
      if (live) {
        // dokunma alanı düğmenin 8 px dışına taşar (≥44 px)
        bb.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-8, -8, bw + 16, bb.height + 16),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        }).on('pointerup', tap(act));
        // PC: oklarla gez, Enter ile al (satın alınca satırlar yeniden çizilir; aynı id odağı geri alır)
        focusable(this, bb, act, { id: `shop:${id}`, onFocus: reveal });
      }
      // R17 Kıdem ↔ Esnek Kadro: yürürlükteki dolu radyo + "Yürürlükte"; öbürü (seviyesi varsa) dokununca geçer
      if (f3 && !lockV && (id === 'kidem' || id === 'esnek')) {
        const on = twinOf(Save.data, true) === id,
          okSw = !on && (id === 'kidem' || lv > 0),
          rx = left + 44 + nm.width + 14,
          ry = y + ny + 9,
          rg = this.add.graphics();
        if (on || okSw) {
          rg.lineStyle(2, on ? 0x5be0a3 : 0x8a82a3, 1).strokeCircle(rx, ry, 5);
          if (on) rg.fillStyle(0x5be0a3, 1).fillCircle(rx, ry, 2.5);
          extra.push(rg);
        }
        if (on)
          extra.push(
            this.add
              .text(rx + 9, ry, FAZ3.text.twinActive, {
                fontFamily: FONT_BODY,
                fontSize: '11px',
                fontStyle: '800',
                color: '#5be0a3',
              })
              .setOrigin(0, 0.5),
          );
        if (okSw) {
          // satırın sol kısmı (düğmeye kadar) geniş dokunma alanı
          const sw = () => {
            if (setTwin(Save.data, id as Twin)) {
              Save.write();
              this.render();
            }
          };
          const z = this.add
            .zone(left, y, bx - bw / 2 - 8 - left, RH - 6)
            .setOrigin(0)
            .setInteractive({ useHandCursor: true })
            .on('pointerup', tap(sw));
          extra.push(z);
          focusable(this, z, sw, { id: `shop:twin:${id}`, box: bg, onFocus: reveal });
        }
      }
      if (lockV) [ic, nm, lvl].forEach((o) => o.setAlpha(0.45));
      this.rows.add([bg, ic, nm, ds, lvl, bb, bt, ...extra]);
      y += RH;
    }
    area.setContentHeight(y);
  }
}
