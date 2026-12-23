import Phaser from 'phaser';
import { focusable, onBack } from '../ui/keys';
import { backButton, backBoxOf } from '../ui/back-button';
import { backBottom, backClear, backRight } from '../ui/back-box';
import { iconImage } from '../ui/icons';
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
import { Flow } from '../systems/flow-director';
import type { HubEntry } from '../systems/flow-machine';
import { shopClose } from '../systems/hub-room';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { layout } from '../platform/layout-host';
import { sheetWide, type SheetGrid } from '../ui/layout';
import { Access } from '../ui/access';
import { keyHintsShown } from '../ui/key-hint-pref';
import { keyHints } from '../ui/key-hints';
import { KIT, num } from '../ui/kit-ink';
import { desk } from '../ui/kit-parts';
import { DIM_INK, dealFace, dealRow, dossier, leaf, pips, type DealState } from '../ui/kit-sheet';

/**
 * Özlük Hakları (İK portalı) ve Hafta Sonu — prototipteki openShop()/renderShop().
 * Primler kalıcı haklara çevrilir (fiyat base × 1,6^seviye). Hafta sonunda "Pazar akşamı sendromu" geri sayımı,
 * çıkış Pazartesi sabahına; menüden açılınca çıkış ana menüye.
 */
export class ShopScene extends Phaser.Scene {
  private weekend = false;
  private persona: PersonaId = 'pinar';
  /** çay ocağından açıldıysa (F3A) giriş verisi: Kapat ocağa döner */
  private hub: HubEntry | null = null;
  /** hafta sonuna ocaktan geçildi (F3C): Pazartesi sabahı kısa */
  private short = false;
  private rows!: Phaser.GameObjects.Container;
  /** satır alanı: sığmazsa kaydırılır (iPhone SE: 12 kalem) */
  private area!: ScrollArea;
  private gold!: Phaser.GameObjects.Text;
  private cdText?: Phaser.GameObjects.Text;
  private cdMin = 0;
  /** masaüstü iki sütun ızgarası (docs/ux/layout-system.md §6.2); telefon/tablette null: bugünkü tek kolon */
  private grid: SheetGrid | null = null;
  /** masaüstü: yaprağı içerik yüksekliğine kıs (satırlar her çizildiğinde) */
  private fitPaper?: (contentH: number) => void;

  constructor() {
    super('Shop');
  }
  init(d: { weekend?: boolean; persona?: PersonaId; hub?: HubEntry; short?: boolean }) {
    this.weekend = !!d.weekend;
    this.persona = d.persona ?? 'pinar';
    this.hub = d.hub ?? null;
    this.short = !!d.short;
  }
  /** Kapat: hafta sonu → Pazartesi; ocaktan açıldıysa → ocak; menüden → Personel Dosyası (systems/hub-room.ts shopClose) */
  private close() {
    Flow.send(
      this,
      shopClose({ weekend: this.weekend, persona: this.persona, hub: this.hub, short: this.short }),
    );
  }

  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const sg = layout.current.sheet;
    const vw = view(this);
    this.grid = sg && sg.cols === 2 ? sheetWide(sg, vw.width, vw.height, backRight(backBoxOf()) + 8) : null; // + 8: dosyanın kenarı
    this.fitPaper = undefined;
    if (this.grid) return this.createDesk(this.grid);
    const { width: W, height: H } = view(this),
      cw = Math.min(400, W - 24),
      left = W / 2 - cw / 2,
      sa = insets(),
      // sol üst ortak Geri (hafta sonu zinciri hariç: tek çıkışı "Pazartesi'ye dön"); başlık düğmenin altından başlar
      bb = backBoxOf(),
      // yatay telefonda başlık düğmenin sağında kalır (itme yok)
      dy = this.weekend || backClear(bb, left) ? 0 : Math.max(0, backBottom(bb) - (sa.top + 26));
    this.cameras.main.setBackgroundColor(COL.bg);
    desk(this, W, H);
    const n0 = this.children.list.length;
    this.add.text(left, 26, this.weekend ? 'HAFTA SONU · CUMARTESİ 11:20' : 'İK PORTALI · ÖZLÜK HAKLARI', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: COL.paperInk,
    });
    this.add.text(left, 44, this.weekend ? 'Hafta sonu' : 'Özlük Hakları', {
      fontFamily: FONT_PIX,
      fontSize: '32px',
      color: COL.paperInk,
    });
    const intro = this.add.text(
      left,
      86,
      this.weekend
        ? 'Uyandın ve hemen telefona baktın. Kimse yazmamış. Bu daha da endişe verici. Biriktirdiğin primi özlük haklarına yatır; İK bunlara "yan haklar" diyor, çünkü asıl haklar yan odada.'
        : 'İK portalı. Primlerini kalıcı haklara çevir. Her şey hak edilir; bazı şeyler sadece daha pahalıya hak edilir.',
      {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        color: COL.paperInk,
        wordWrap: { width: cw },
        lineSpacing: 2,
      },
    );
    let y = 86 + intro.height + 14;
    if (this.weekend) {
      this.cdMin = 30 * 60 + 40;
      this.cdText = this.add.text(left, y, '', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: '#8a1024',
      });
      this.tickCountdown();
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tickCountdown() });
      y += 24;
    }
    this.gold = this.add
      .text(left + cw, 50, '', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk })
      .setOrigin(1, 0);
    // başlık bloğu çentik payı kadar aşağı
    for (const o of this.children.list.slice(n0))
      (o as unknown as Phaser.GameObjects.Components.Transform).y += sa.top + dy;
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
      const y0 = y + sa.top + dy;
      let row = contractRow(this, left, y0, cw, u);
      y += row.h + 14;
    }
    // satır alanı (kaydırılabilir; düğmenin üstünde biter). Sürükleme dokunuş sayılmaz (`tapOk`).
    const top = y + sa.top + dy,
      btnTop = H - 46 - sa.bottom - 25,
      areaH = Math.max(60, btnTop - 14 - top);
    // karton dosya: üstte başlık + prim, kâğıt yaprakta kalemler (ui/kit-sheet.ts); en arkada durur
    this.under(n0, left, 18 + sa.top + dy, cw, top, areaH);
    this.area = new ScrollArea(this, left - 1, top, cw + 2, areaH).fades(num(KIT.paper));
    this.rows = this.area.content;
    this.render();
    const close = () => this.close();
    button(this, W / 2, H - 46 - sa.bottom, cw, 50, this.weekend ? "Pazartesi'ye dön" : 'Kapat', close);
    this.back(close);
  }

  /**
   * Masaüstü (docs/ux/layout-system.md §6.2): içerik `sheet` genişliğinde ortalı. Üst: etiket + başlık solda, prim
   * sağda; altında solda giriş metni (+ hafta sonu geri sayımı), sağda sözleşme seçicisi (madde kapalıysa giriş tam
   * genişlik). Kalemler iki sütunlu ızgarada kayar. Alt satır: solda tuş ipuçları (fare), sağ sütunun altında düğme.
   */
  private createDesk(G: SheetGrid) {
    const left = G.x,
      cw = G.w,
      rx = left + (G.cols - 1) * (G.colW + G.gap), // sözleşme: son sütun
      bb = backBoxOf(),
      // sayfa Geri düğmesinin sağında kalıyorsa yan yana; dar pencerede düğmenin altından başlar
      top = this.weekend || backClear(bb, left) ? G.top : Math.max(G.top, backBottom(bb));
    this.cameras.main.setBackgroundColor(COL.bg);
    const vw = view(this);
    desk(this, vw.width, vw.height);
    const n0 = this.children.list.length;
    // kompakt (1366×768, 1280×720) ve alçak pencere (üç sütun): üst etiket satırı düşer, kalemlere yer kalır
    const eyebrow = !layout.current.compact && G.cols < 3,
      ty = eyebrow ? top + 20 : top;
    if (eyebrow)
      this.add.text(left, top, this.weekend ? 'HAFTA SONU · CUMARTESİ 11:20' : 'İK PORTALI · ÖZLÜK HAKLARI', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: COL.paperInk,
      });
    this.add.text(left, ty, this.weekend ? 'Hafta sonu' : 'Özlük Hakları', {
      fontFamily: FONT_PIX,
      fontSize: '32px',
      color: COL.paperInk,
    });
    this.gold = this.add
      .text(left + cw, ty + 4, '', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk })
      .setOrigin(1, 0);
    const q = typeof location !== 'undefined' ? location.search : '',
      contract = itemOn('contract', q),
      y1 = ty + 44,
      introW = contract ? cw - G.colW - G.gap : cw;
    const intro = this.add.text(
      left,
      y1,
      this.weekend
        ? 'Uyandın ve hemen telefona baktın. Kimse yazmamış. Bu daha da endişe verici. Biriktirdiğin primi özlük haklarına yatır; İK bunlara "yan haklar" diyor, çünkü asıl haklar yan odada.'
        : 'İK portalı. Primlerini kalıcı haklara çevir. Her şey hak edilir; bazı şeyler sadece daha pahalıya hak edilir.',
      {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        color: COL.paperInk,
        wordWrap: { width: introW },
        lineSpacing: 2,
      },
    );
    let leftBottom = y1 + intro.height;
    if (this.weekend) {
      this.cdMin = 30 * 60 + 40;
      this.cdText = this.add.text(left, leftBottom + 8, '', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: '#8a1024',
      });
      this.tickCountdown();
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tickCountdown() });
      leftBottom += 8 + 16;
    }
    let rightBottom = y1;
    if (contract) {
      const u: ContractUi = {
        goals: goalsOn(q),
        ctx: goalCtxOf(q),
        onChange: () => {
          row.c.destroy();
          row = contractRow(this, rx, y1, G.colW, u);
        },
      };
      let row = contractRow(this, rx, y1, G.colW, u);
      rightBottom = y1 + row.h;
    }
    const areaTop = Math.ceil(Math.max(leftBottom, rightBottom)) + 16,
      areaBottom = G.btn.y - 24,
      areaH = Math.max(60, areaBottom - areaTop);
    // yaprak hak satırlarının bittiği yerde biter (uzun pencerede altta boş kâğıt kalmaz); kayan listede alan kadar
    let back: Phaser.GameObjects.GameObject[] = [],
      last = -1;
    const foot: { o: { setY(y: number): unknown }; y: number }[] = []; // düğme + tuş ipuçları kâğıdın hemen altında
    const footUp = () => foot.forEach((f) => f.o.setY(f.y - (areaH - last)));
    this.fitPaper = (contentH) => {
      const h = Math.min(areaH, contentH + 12);
      if (h === last) return;
      last = h;
      footUp();
      back.forEach((o) => o.destroy());
      back = this.under(n0, left, top - 10, cw, areaTop, h);
    };
    this.area = new ScrollArea(this, left - 1, areaTop, cw + 2, areaH).fades(num(KIT.paper));
    this.rows = this.area.content;
    this.render();
    const close = () => this.close(),
      label = this.weekend ? "Pazartesi'ye dön" : 'Kapat';
    const by = G.btn.y + G.btn.h / 2;
    foot.push({ o: button(this, G.btn.x + G.btn.w / 2, by, G.btn.w, G.btn.h, label, close), y: by });
    if (G.keys && keyHintsShown(Access.keyHints, 'menu', Save.data.runs ?? 0)) {
      const kh = keyHints(
        this,
        [
          [['↑', '↓', '←', '→'], 'Gez'],
          [['Enter'], 'Al'],
          [['Esc'], label],
        ],
        G.keys.x,
        G.keys.y,
        'left',
      );
      foot.push({ o: kh, y: kh.y });
    }
    footUp();
    this.back(close);
  }

  /** Dosya + yaprak, `from` sırasına (yazıların altına) girer. `y`: dosyanın üstü, `top`/`h`: kaydırılan alan. */
  private under(from: number, left: number, y: number, cw: number, top: number, h: number) {
    const x = left - 8,
      w = cw + 19, // satırların sağı yaprağın konturuna binmesin
      parts = [dossier(this, x, y, w, top + h + 14 - y), leaf(this, x, top, w, top + h, 5)];
    parts.forEach((o, i) => this.children.moveTo(o, from + i));
    return parts;
  }

  /** Sol üst ortak Geri düğmesi + Esc (ui/back-button.ts). Hafta sonunda düğme yok, Esc "Pazartesi'ye dön". */
  private back(close: () => void) {
    if (!this.weekend) backButton(this, close);
    else onBack(this, close);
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
      G = this.grid,
      cw0 = G ? G.w : Math.min(400, W - 24),
      left0 = G ? G.x : W / 2 - cw0 / 2,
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
    const info = (id: string) => {
      const lockDef = gOn && !optionOpen(Save.data, { upg: id }) ? goalFor({ upg: id }) : undefined,
        lockV = lockDef ? goalView(Save.data, lockDef, gctx) : null,
        f2 = UPG_F2[id] ? f2UpgText(id, q) : null,
        u = { ...(UPG[id] ?? UPG_F2[id] ?? UPG_F3[id]), ...(f2 ?? {}) } as (typeof UPG)[string];
      return { lockV, u, desc: lockV ? `${gt('req')} ${goalTitle(lockV.def)} · ${lockV.count}` : u.desc };
    };
    // telefon: satır yüksekliği alana göre (iPhone SE'de 8 satır düğmenin altında kalıyordu); 48'e sığmazsa 52 + kaydırma
    const n = base.length + ctl.length,
      fit = Math.floor((area.h - sep) / n),
      RH = fit >= 48 ? Math.min(60, fit) : 52,
      tight = RH < 54,
      bw = 78,
      // masaüstü ızgarası (§6.2): açıklama tek satıra sığmıyorsa (12 px altına küçülmez) tüm hücreler iki satırlık
      // "uzun" düzene geçer: seviye kutucukları ikonun altında. Hücre 56 / uzun 64, aralık 8 (4/8 ızgarası).
      descW = G ? G.colW - 44 - (bw + 8 + 6) : 0,
      tall =
        !!G &&
        (() => {
          const m = this.add.text(0, 0, '', { fontFamily: FONT_BODY, fontSize: '12px' });
          const r = [...base, ...ctl].some((id) => m.setText(info(id).desc).width > descW);
          m.destroy();
          return r;
        })(),
      FH = G ? (tall ? 64 : 56) : RH - 6,
      STEP = G ? FH + 8 : RH,
      ny = G ? (tall ? 6 : 8) : tight ? 4 : 7,
      dy = G ? (tall ? 24 : 26) : tight ? 21 : 25,
      ly = G ? 40 : tight ? 34 : 39,
      // uzun hücrede kutucuklar ikonun altında, 6 px (5 kutu 34 px: çerçeveye ve metne değmez)
      pip = tall ? 6 : 7,
      pipStep = pip + (tall ? 1 : 2),
      // sürükleme dokunuş sayılmaz; işaretçisiz (programatik) çağrı geçer
      tap = (fn: () => void) => (p?: Phaser.Input.Pointer) => (!p || area.tapOk(p)) && fn();
    // telefon: `yy` sıradaki satırın üstü; ızgara: `secY` bölümün üstü, `ci` bölüm içi hücre sırası
    let yy = 0,
      secY = 0,
      ci = 0;
    for (const id of [...base, ...ctl]) {
      if (id === ctl[0]) {
        if (G) {
          secY += Math.ceil(ci / G.cols) * STEP;
          ci = 0;
        }
        const ty = G ? secY : yy;
        this.rows.add(
          this.add
            .text(left0 + 2, ty + 9, 'TERFİ EKRANINDA · her mesai yenilenir', {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: KIT.soft,
            })
            .setOrigin(0, 0.5)
            .setLetterSpacing(1),
        );
        if (G) secY += sep;
        else yy += sep;
      }
      const { lockV, u, desc } = info(id),
        left = G ? left0 + (ci % G.cols) * (G.colW + G.gap) : left0,
        cw = G ? G.colW : cw0,
        y = G ? secY + Math.floor(ci / G.cols) * STEP : yy,
        lv = Save.up(id),
        max = lv >= u.max,
        cost = Save.cost(id),
        can = !lockV && !max && Save.data.gold >= cost,
        y0 = y;
      // R17 Zimmet alınmış: düğme seçili pasif (ikon + ▸), dokununca sıradaki; seviye satırında pasifin adı
      const zim = f3 && id === 'zimmet' && lv > 0,
        live = can || zim,
        // üç hâl renk + biçimle ayrılır: alınır (sarı düğme) · yetmez (çökük kutu, kırmızı fiyat) · alınmış (yeşil kaşe)
        st: DealState = lockV ? 'locked' : live ? 'buy' : max ? 'done' : 'poor',
        inkA = lockV ? DIM_INK : COL.paperInk;
      const bg = dealRow(this, st, left, y, cw, FH);
      const ic = iconImage(this, id, left + 24, y + (tall ? 25 : FH / 2), 36, u.icon); // pixel ikon (ui/icons.ts)
      const nm = this.add.text(left + 44, y + ny, u.name, {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: inkA,
      });
      const ds = this.add.text(left + 44, y + dy, desc, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        color: lockV ? KIT.link : KIT.soft,
        ...(tall ? { wordWrap: { width: descW } } : {}),
      });
      // seviye: çizilmiş kutucuklar (dolu sarı, boş koyu; 9 px "■□" karakterleri okunmuyordu); uzun hücrede ikonun altında
      const pipX = tall ? left + 24 - Math.round((u.max * pipStep - 1) / 2) : left + 44,
        pipY = tall ? y + 50 : y + ly + 4;
      const lvl = pips(this, pipX, pipY - Math.round(pip / 2), lv, u.max, pip, pipStep);
      const bx = left + cw - bw / 2 - 8,
        by = y + FH / 2,
        extra: Phaser.GameObjects.GameObject[] = [];
      // telefon: açıklama düğmenin altına taşmasın (iPhone SE, "mesai başına"): T34A okunurluk tabanı 12, küçülmez;
      // sığmazsa sona "…" (satır yüksekliği aynı, seviye kutucuklarıyla çakışmaz)
      const dsRoom = bx - bw / 2 - 6 - (left + 44);
      if (!G)
        for (let t = ds.text; t.length > 1 && ds.width > dsRoom;)
          ds.setText((t = t.slice(0, -1)).trimEnd() + '…');
      const [bb, price] = dealFace(
        this,
        st === 'locked' ? 'poor' : st,
        bx,
        by,
        bw,
        Math.min(36, FH - 6),
        zim || lockV ? '' : max ? 'TAMAM' : `₺${cost}`,
      );
      let bt: Phaser.GameObjects.GameObject;
      if (zim) {
        const pid = zimmetId(Save.data);
        bt = iconImage(this, pid, bx - 10, by - 2, 24, PD[pid]?.icon ?? '');
        const tri = this.add.graphics().fillStyle(0x1b1724, 1);
        tri.fillTriangle(bx + 20, by - 2, bx + 14, by - 8, bx + 14, by + 4);
        extra.push(
          tri,
          this.add
            .text(
              tall ? left + 44 + nm.width + 10 : left + 44 + u.max * 9 + 6,
              tall ? y + ny + 9 : y + ly + 4,
              PD[pid]?.name ?? pid,
              {
                fontFamily: FONT_BODY,
                fontSize: '12px',
                fontStyle: '800',
                color: KIT.link,
              },
            )
            .setOrigin(0, 0.5),
        );
      } else bt = lockV ? glyph(this, 'lock', bx - 2, by, 0x5f5873) : price;
      const act = zim
        ? () => {
            cycleZimmet(Save.data);
            Save.write();
            this.render();
          }
        : () => Save.buy(id) && this.render();
      const reveal = () => area.reveal(y0, y0 + STEP);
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
          rg.lineStyle(2, on ? num(KIT.good) : 0x5f5873, 1).strokeCircle(rx, ry, 5);
          if (on) rg.fillStyle(num(KIT.good), 1).fillCircle(rx, ry, 2.5);
          extra.push(rg);
        }
        if (on)
          extra.push(
            this.add
              .text(rx + 9, ry, FAZ3.text.twinActive, {
                fontFamily: FONT_BODY,
                fontSize: '12px',
                fontStyle: '800',
                color: KIT.good,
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
            .zone(left, y, bx - bw / 2 - 8 - left, FH)
            .setOrigin(0)
            .setInteractive({ useHandCursor: true })
            .on('pointerup', tap(sw));
          extra.push(z);
          focusable(this, z, sw, { id: `shop:twin:${id}`, box: bg, onFocus: reveal });
        }
      }
      if (lockV) ic.setAlpha(0.45);
      this.rows.add([bg, ic, nm, ds, lvl, bb, bt, ...extra]);
      if (bt !== price) price.destroy();
      if (G) ci++;
      else yy += RH;
    }
    const contentH = G ? secY + Math.ceil(ci / G.cols) * STEP - 8 : yy;
    area.setContentHeight(contentH);
    this.fitPaper?.(contentH);
  }
}
