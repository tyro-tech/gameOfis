import Phaser from 'phaser';
import { PERSONA, type PersonaId } from '../data';
import { Haptic } from '../platform/haptics';
import { uiCamera, uiInsets as insets, uiK, view } from '../platform/screen';
import { Audio } from '../systems/audio';
import { Flow } from '../systems/flow-director';
import {
  MENU_LABEL,
  MENU_TAGLINE,
  MODE_NAME,
  menuCta,
  menuEvent,
  menuFocus,
  type Box,
  type MenuMode,
} from '../systems/mode-menu';
import { otName } from '../systems/overtime-fx';
import { Save } from '../systems/save';
import { ORDER, isUnlocked } from '../systems/unlocks';
import { frame, pressable } from '../ui/frames';
import { focusScope, focusable, horizontalFallback } from '../ui/keys';
import {
  DIM_TINT,
  IDLE_FPS,
  LANE_MODES,
  MODE_COL,
  PLAQUE,
  lanePersonas,
  menuArt,
  menuLoops,
  skyAt,
  type MenuKind,
} from '../ui/menu-art';
import { menuPlace, type TopItem, type TopRow } from '../ui/menu-place';
import { titleSettings } from '../ui/title-settings';
import { farewellCard } from '../ui/farewell-card';
import { TapGuard } from '../ui/tap-guard';
import { quitApp, type QuitResult } from '../platform/quit';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { DARK } from './TitleScene';

/** Test kancası (`?test`): kutular mantıksal pikselde (CSS px / s). */
export interface ModeProbe {
  kind: MenuKind;
  /** mantıksal piksel / sanat pikseli */
  u: number;
  /** seçili mod (şerit; klavye ←/→ ve dokunuşla değişir) ve açılıştaki mod */
  sel: MenuMode;
  focus: MenuMode;
  lanes: (Box & { mode: MenuMode })[];
  cta: Box;
  /** Ayarlar düğmesi (görünür kutu = dokunma alanı) */
  gear: Box;
  /** Eve dön düğmesi (T14 ÇIKIŞ, T14b yazılı) ve son çıkış denemesinin sonucu; veda kartı açık mı */
  quit: Box;
  quitResult: QuitResult | null;
  farewell: boolean;
  badge: Box;
  /** üst küme yerleşimi (T14b) ve çizilen adlı düğmeler (erişilebilirlik adı: "Eve dön", "Ayarlar") */
  top: TopRow;
  topNames: string[];
  panel: Box;
  /** şeritteki personalar ve soluk (tintli) olanlar */
  personas: Record<MenuMode, PersonaId>;
  dim: Record<MenuMode, boolean>;
  /** CTA ve panel metni (çizilen) */
  ctaText: string;
  panelText: string[];
  /** panel içinde çizilen metin/çip kutuları (taşma denetimi) */
  drawn: Box[];
  /** `menuArt` kaç kez çizildi (yalnız değer değişince) ve son t (sn) */
  redraws: number;
  t: number;
  still: boolean;
  W: number;
  H: number;
}

type Txt = Phaser.GameObjects.Text;

/** pixel yazı yalnız 16/24/32 (game/CLAUDE.md Font); sığmazsa Rubik 800 (≥ 12) */
const PIX_SIZES = [32, 24, 16] as const;
/**
 * Seçili olmayan tabela (T34, Cenk: pasif sekmeler okunmuyordu): `DARK.dim` → `DARK.soft` (koyu tabelada ~10:1).
 * Seçili tabela mod renginde + renkli alt çizgi + aydınlık persona; üstüne gelince beyaza yakın.
 */
const SIGN_OFF = DARK.soft,
  SIGN_HOVER = DARK.text;

/**
 * Eve dön düğmesi sahne açıldıktan sonra bu kadar ms dokunuş/tuş almaz (T6'nın açılış kilidi: lobiye getiren dokunuş ya da
 * Enter yanlışlıkla çıkışa düşmesin); dokunuş ayrıca `TapGuard` ile yalnız düğmede başlayan basışla tetiklenir.
 */
export const QUIT_ARM_MS = 300;

/**
 * Ana menü (T33d, Konsept A "24. kat asansör holü"; bayrak `modes.json menu.on`). Üç turnike şeridi = üç mod:
 * şeride/tabelaya dokun ya da ←/→ ile seç, tek birincil düğme (CTA) ya da Enter/Space başlatır. Katmanlar: arka sanat →
 * Murat Bey → turnikeler → personalar → metin/UI. Sanat saf modülde (`ui/menu-art.ts`), yalnız döngü/gökyüzü değeri
 * değişince yeniden çizilir; yerleşim `ui/menu-place.ts` (tam sayı cihaz ölçeği, dokunma ≥ 44 pt). Metinler mevcut
 * veriden (`MENU_LABEL`, `MENU_TAGLINE`, persona lakabı); CTA yalnız arayüz etiketi (`menuCta`).
 */
export class ModeScene extends Phaser.Scene {
  probe: ModeProbe | null = null;
  private leaving = false;
  /** veda kartı açık (ikinci Eve dön yeni kart açmaz) */
  private farewellOn = false;
  /** tabela pixel yazısının tavanı (×4 tuvalde 16, ×8'de 32) */
  private pixMax = 16;
  constructor() {
    super('Modes');
  }

  create(data?: { from?: 'cover' }) {
    uiCamera(this);
    this.leaving = false;
    this.farewellOn = false;
    // üst küme yazıları gerçek fontla ölçülür (menuPlace saf; ölçer dışarıdan)
    const gold = Save.apply((sv) => sv.gold),
      ruler = this.add.text(0, 0, '', { fontFamily: FONT_PIX, fontSize: '16px' }).setVisible(false),
      measure = (t: string, px: number) => ruler.setFontSize(px).setText(t).width;
    const { width: W, height: H } = view(this),
      P = menuPlace(W, H, uiK(), insets(), { badge: `₺${gold}`, measure }),
      kind = P.kind,
      u = P.u,
      root = this.add.container(0, 0).setDepth(10), // metin/UI sanatın ve personaların önünde
      focus = menuFocus(Save.prefs.mode),
      valid = Save.apply((sv) => ORDER.filter((id) => isUnlocked(id, sv))),
      who = lanePersonas(Save.prefs.persona, valid),
      still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    ruler.destroy();
    this.pixMax = kind === 'pc' ? Math.max(16, 16 * Math.floor(u / 4)) : 16;
    this.cameras.main.setBackgroundColor(DARK.bg);
    if (data?.from === 'cover') this.cameras.main.fadeIn(280, 0x22, 0x26, 0x2e);
    Audio.loadMusic(this);
    const music = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      music.remove();
      Audio.stopMusic();
    });

    // --- 1–3: arka sanat, Murat Bey, turnikeler (iki tuval dokusu, tam sayı ölçek) ---
    const tex = (layer: 'back' | 'front') => {
      const key = `menuart_${layer}_${kind}`,
        A = P.art;
      const t = this.textures.exists(key)
        ? (this.textures.get(key) as Phaser.Textures.CanvasTexture)
        : this.textures.createCanvas(key, Math.round(A.w / u), Math.round(A.h / u))!;
      return t;
    };
    const backT = tex('back'),
      frontT = tex('front');
    this.add.image(P.art.x, P.art.y, backT.key).setOrigin(0).setScale(u);
    const murat = this.add.sprite(0, 0, 'sp', 'murat_0').setScale(u).setVisible(false);
    this.add.image(P.art.x, P.art.y, frontT.key).setOrigin(0).setScale(u);
    // tuvalin dışı (letterbox): Murat sahne dışına yürürken kenarda görünmesin
    const bars = this.add.graphics().fillStyle(DARK.bg, 1);
    const A = P.art;
    if (A.x > 0) bars.fillRect(0, 0, A.x, H).fillRect(A.x + A.w, 0, W - A.x - A.w + 1, H);
    if (A.y > 0) bars.fillRect(0, 0, W, A.y);
    // T14b: dar telefonda üst küme ekran kenarlarına yayılır; tuvalin üst şeridi (menu-art telefon şeridi: koyu dolgu +
    // son satır dış çizgi) ekran genişliğine uzar, düğmeler koyu bandın dışına taşmaz
    if (P.top.band) {
      const b = P.top.band;
      bars
        .fillStyle(0x12121a, 1)
        .fillRect(b.x, b.y, b.w, b.h - u)
        .fillStyle(0x15171c, 1)
        .fillRect(b.x, b.y + b.h - u, b.w, u)
        .fillStyle(DARK.bg, 1);
    }
    // sahne uzantısı (T36): CTA sanatın altına taşıyorsa (PC ×2) tuvalin son zemin satırı uzar; düğme koyu bantta kalmaz
    const sBot = P.stage.y + P.stage.h;
    if (sBot > A.y + A.h + 0.5) {
      // kırpılan görüntü çerçevenin kendi yerinde çizilir: son satır (rows-1) × ölçek kadar yukarıdan başlatılır
      const rows = Math.round(A.h / u),
        sy = sBot - (A.y + A.h);
      this.add
        .image(A.x, A.y + A.h - (rows - 1) * sy, backT.key)
        .setOrigin(0)
        .setCrop(0, rows - 1, Math.round(A.w / u), 1)
        .setScale(u, sy);
    }
    const barTop = Math.max(sBot, A.y + A.h);
    if (barTop < H) bars.fillRect(0, barTop, W, H - barTop + 1);

    // --- 4: personalar (atlas idle, ayak noktasına; seçili olmayan soluk) ---
    const sprites = LANE_MODES.map((m, i) => {
      const id = who[m],
        f0 = `${id}_idle_0`;
      if (!this.textures.get('sp').has(f0)) return null;
      const s = this.add.sprite(P.feet[i].x, P.feet[i].y, 'sp', f0).setScale(u);
      if (this.anims.exists(`${id}_idle`) && !still)
        s.play({ key: `${id}_idle`, frameRate: IDLE_FPS, startFrame: i % 2 });
      return s;
    });

    // --- 5: metin ve UI ---
    const pick = (m: MenuMode) => {
      if (this.leaving) return;
      this.leaving = true;
      Haptic.medium();
      Audio.sfx('lvl');
      Save.prefs.mode = m; // menünün açılış odağı (schema 5 `prefs.mode`)
      Save.write();
      Flow.send(this, menuEvent(m));
    };

    // tabelalar
    const signs = LANE_MODES.map((m, i) => {
      const b = P.signs[i],
        t = this.fitText(m === 'overtime' ? otName() : MODE_NAME[m], b.w - 6, b.h - 2, true);
      t.setPosition(Math.round(b.x + b.w / 2), Math.round(b.y + b.h / 2) - 1).setOrigin(0.5);
      root.add(t);
      return t;
    });
    // pirinç plaka (onaylı slogan)
    {
      const b = P.plaque,
        t = this.fitText(MENU_TAGLINE, b.w - 8, b.h - 2, false, '#28180a', this.sz(kind, u, 16, 13));
      t.setPosition(Math.round(b.x + b.w / 2), Math.round(b.y + b.h / 2)).setOrigin(0.5, 0.52);
      // 12 px'te de sığmazsa (PC ×2) plaka yazı kadar genişler: aynı pirinç kutu, sanat pikseli ızgarasında
      if (t.width > b.w - 8) {
        const extra = Math.ceil((t.width + 14 - b.w) / 2 / u) * u,
          g = this.add.graphics(),
          [r0, r1, r2] = PLAQUE.ramp.map((c) => Phaser.Display.Color.GetColor(c[0], c[1], c[2])),
          out = Phaser.Display.Color.GetColor(...PLAQUE.out),
          x = b.x - extra,
          w = b.w + 2 * extra;
        g.fillStyle(out, 1).fillRect(x, b.y, w, b.h);
        g.fillStyle(r1, 1).fillRect(x + u, b.y + u, w - 2 * u, b.h - 2 * u);
        g.fillStyle(r2, 1)
          .fillRect(x + u, b.y + u, w - 2 * u, u)
          .fillRect(x + u, b.y + u, u, b.h - 2 * u);
        g.fillStyle(r0, 1)
          .fillRect(x + u, b.y + b.h - 2 * u, w - 2 * u, u)
          .fillRect(x + w - 2 * u, b.y + u, u, b.h - 2 * u);
        root.add(g);
        P.plaque = { x, y: b.y, w, h: b.h };
      }
      root.add(t);
    }

    // üst küme (T14b, Cenk 2026-12-14): ₺ · Eve dön · Ayarlar aynı boy, aynı çerçeve dili, tek satır; yerleşim
    // `menuPlace.top` (PC sağa yaslı yan yana, telefonda ₺ sol üst + iki düğme sağ üst). İkon ve yazı kutuda ortalı.
    const T = P.top,
      topText = (it: TopItem, color: string) =>
        this.add
          .text(it.label.x, it.label.y, it.label.text, {
            fontFamily: FONT_PIX,
            fontSize: `${T.font}px`,
            color,
          })
          .setOrigin(0, 0.5),
      topIcon = (it: TopItem) =>
        it.icon
          ? this.add.image(it.icon.x, it.icon.y, `ic_${it.icon.id}`).setOrigin(0, 0).setScale(it.icon.scale)
          : null,
      // düğme: görünür kutu = dokunma alanı; kap kutu merkezinde (basma hissi ölçeği merkezden), içerik kap yerelinde
      topButton = (
        it: TopItem,
        id: string,
        fire: () => void,
        hit: (bg: Phaser.GameObjects.GameObject) => void,
      ) => {
        const b = it.box,
          cx = b.x + b.w / 2,
          cy = b.y + b.h / 2,
          c = this.add.container(cx, cy),
          bg = frame(this, 0, 0, b.w, b.h, 'btn2'),
          ic = topIcon(it),
          t = topText(it, COL.ink);
        bg.setInteractive({ useHandCursor: true });
        // erişilebilirlik / test: düğmenin adı = görünen yazı
        bg.setName(it.label.text);
        hit(bg);
        pressable(c, bg);
        focusable(this, bg, fire, { box: c, id });
        c.add(bg);
        if (ic) c.add(ic.setPosition(ic.x - cx, ic.y - cy));
        c.add(t.setPosition(t.x - cx, t.y - cy));
        root.add(c);
      };
    // ₺ rozeti: düğmeyle aynı boy ve çerçeve (koyu, dokunulmaz), altın yazı
    {
      const b = T.badge.box;
      root.add([frame(this, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 'dark'), topText(T.badge, COL.postit)]);
    }

    // Ayarlar: başlıktaki ayarlar paneli (`titleSettings`)
    const openSettings = () => titleSettings(this, W, H, () => (Save.prefs.persona ?? 'pinar') as PersonaId);

    // Eve dön (T14 ÇIKIŞ; T14b yazılı, Cenk 2026-12-14 "eve geri dön oyundan çıkış olsun"): kayıt diske,
    // `platform/quit.ts` (Android uygulaması kapanır; iOS ve kapanmayan tarayıcı penceresinde veda kartı). Kilit: ilk
    // `QUIT_ARM_MS` yok sayılır, dokunuş düğmede başlamalı (`TapGuard`).
    const armAt = this.time.now + QUIT_ARM_MS,
      guard = new TapGuard(this, () => this.time.now);
    const doQuit = () => {
      if (this.leaving || this.time.now < armAt || this.farewellOn) return;
      // iOS'ta uygulama arka planda öldürülebilir: çıkmadan önce son hâl diske
      Save.write();
      Haptic.select();
      const r = quitApp();
      if (this.probe) this.probe.quitResult = r;
      if (r !== 'farewell') return;
      this.farewellOn = true;
      if (this.probe) this.probe.farewell = true;
      farewellCard(this, W, H, () => {
        this.farewellOn = false;
        if (this.probe) this.probe.farewell = false;
      });
    };
    topButton(T.quit, 'btn:quit', doQuit, (bg) => guard.add(bg, doQuit));
    topButton(T.settings, 'btn:settings', openSettings, (bg) => bg.on('pointerup', openSettings));

    // alt panel: persona/saat · çipler / tanıtım (mevcut veri)
    const panel = this.add.container(0, 0);
    root.add(panel);
    const drawn: Box[] = [];
    let panelText: string[] = [];
    const paintPanel = (m: MenuMode) => {
      panel.removeAll(true);
      drawn.length = 0;
      const b = P.panel,
        L = MENU_LABEL[m],
        col = MODE_COL[m],
        colN = Phaser.Display.Color.HexStringToColor(col).color,
        stripe = Math.max(3, Math.round(u)),
        pad = kind === 'phone' ? 10 : Math.max(6, Math.round(u * 2)),
        x0 = Math.round(b.x + stripe + pad),
        innerW = Math.round(b.w - stripe - 2 * pad);
      panel.add([
        this.add
          .rectangle(Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h), 0x15171c, 0.94)
          .setOrigin(0),
        this.add.rectangle(Math.round(b.x), Math.round(b.y), stripe, Math.round(b.h), colN, 1).setOrigin(0),
      ]);
      const head = m === 'overtime' ? (L.sub ?? '') : (PERSONA[who[m]]?.lakap ?? L.sub ?? ''),
        fHead = this.sz(kind, u, 13, 14),
        fChip = 12;
      let blurbF = this.sz(kind, u, 16, 16),
        headF = fHead,
        tight = false;
      const lay = () => {
        for (const o of [...panel.list].slice(2)) o.destroy();
        drawn.length = 0;
        let y = Math.round(b.y + (tight ? 3 : Math.max(4, Math.round(pad * 0.7))));
        const name = this.add.text(x0, y, head, {
          fontFamily: FONT_BODY,
          fontSize: `${headF}px`,
          fontStyle: '800',
          color: DARK.text,
        });
        panel.add(name);
        // çipler: adın sağında, sığmazsa alt satır
        let cx = x0 + Math.ceil(name.width) + 10,
          cy = y,
          rowH = Math.ceil(name.height);
        const chipH = fChip + 6;
        for (const c of L.chips) {
          const t = this.add.text(0, 0, c, {
            fontFamily: FONT_BODY,
            fontSize: `${fChip}px`,
            fontStyle: '800',
            color: col,
          });
          const w = Math.ceil(t.width) + 10;
          if (cx + w > x0 + innerW) {
            cx = x0;
            cy += rowH + 3;
            rowH = chipH;
          }
          const r = this.add
            .rectangle(cx, Math.round(cy + (Math.ceil(name.height) - chipH) / 2), w, chipH)
            .setOrigin(0)
            .setStrokeStyle(1, colN, 0.9);
          t.setPosition(cx + 5, Math.round(r.y + chipH / 2)).setOrigin(0, 0.52);
          panel.add([r, t]);
          drawn.push({ x: cx, y: r.y, w, h: chipH });
          cx += w + 6;
        }
        drawn.push({ x: x0, y, w: Math.ceil(name.width), h: Math.ceil(name.height) });
        y = cy + rowH + (tight ? 1 : Math.max(2, Math.round(u)));
        const blurb = this.add.text(x0, y, L.blurb, {
          fontFamily: FONT_BODY,
          fontSize: `${blurbF}px`,
          fontStyle: '700',
          color: '#e6e3ee',
          wordWrap: { width: innerW, useAdvancedWrap: true },
          lineSpacing: 1,
        });
        panel.add(blurb);
        drawn.push({ x: x0, y, w: Math.ceil(blurb.width), h: Math.ceil(blurb.height) });
        return y + blurb.height;
      };
      // sığmazsa önce tanıtım yazısı küçülür (12'ye dek), sonra ad satırı (12), sonra satır araları daralır; sığınca
      // içerik panelde dikey ortalanır (T34: yazı panelin dibine, CTA'nın odak çerçevesine değmez)
      const fits = (e: number) => e <= b.y + b.h - 2;
      let end = lay();
      while (!fits(end) && blurbF > 12) {
        blurbF--;
        end = lay();
      }
      while (!fits(end) && headF > 12) {
        headF--;
        end = lay();
      }
      if (!fits(end)) {
        tight = true;
        end = lay();
      }
      const top = Math.round(b.y + (tight ? 3 : Math.max(4, Math.round(pad * 0.7)))),
        dy = Math.max(0, Math.floor((b.y + b.h - end - (top - b.y)) / 2));
      if (dy > 0) {
        for (const o of panel.list.slice(2) as unknown as { y: number }[]) o.y += dy;
        for (const d of drawn) d.y += dy;
      }
      panelText = [head, ...L.chips, L.blurb];
    };

    // birincil düğme (CTA): Hikâye "DEVAM · Hafta 1 · Salı", diğerleri "BAŞLA" (arayüz etiketi)
    let sel: MenuMode = focus;
    const C = P.cta;
    const cta = button(
      this,
      Math.round(C.x + C.w / 2),
      Math.round(C.y + C.h / 2),
      Math.round(C.w),
      Math.round(C.h),
      '',
      () => pick(sel),
    );
    root.add(cta);
    const ctaMain = this.add
        .text(0, 0, '', { fontFamily: FONT_PIX, fontSize: '24px', fontStyle: '700', color: COL.paperInk })
        .setOrigin(0.5, 0.56),
      ctaInfo = this.add
        .text(0, 0, '', { fontFamily: FONT_BODY, fontSize: '16px', fontStyle: '800', color: COL.paperInk })
        .setOrigin(0.5, 0.56),
      arrow = this.add.triangle(Math.round(C.w / 2) - 18, 0, 0, 0, 0, 14, 10, 7, 0x1b1724).setOrigin(0.5);
    cta.add([ctaMain, ctaInfo, arrow]);
    let ctaText = '';
    // yazı ok ile kenar arasına sığar (T34, SE: "Pazartesi" oka biniyordu): önce gün bilgisi 16 → 12, sonra ana etiket
    // pixel 24 → 16; yazı oktan sola kayar
    const ctaRoom = Math.round(C.w) - 2 * 12 - 2 * 26;
    const paintCta = (m: MenuMode) => {
      const c = Save.apply((sv) => menuCta(m, sv));
      ctaMain.setText(c.main).setFontSize(24);
      ctaInfo
        .setText(c.info ?? '')
        .setVisible(!!c.info)
        .setFontSize(16);
      let gap = c.info ? 14 : 0;
      const tw0 = () => ctaMain.width + gap + (c.info ? ctaInfo.width : 0);
      for (let f = 15; tw0() > ctaRoom && c.info && f >= 12; f--) ctaInfo.setFontSize(f);
      // T36 (SE: BAŞLA 24 → 16'ya iniyordu): ana etiket en az 20 kalsın; önce gün bilgisi 10'a kadar küçülür,
      // sonra ana etiket 20'ye; yine sığmazsa gün bilgisi 10'da, ana etiket 16'ya (son çare)
      for (let f = 22; tw0() > ctaRoom && f >= 20; f -= 2) ctaMain.setFontSize(f);
      for (let f = 11; tw0() > ctaRoom && c.info && f >= 10; f--) ctaInfo.setFontSize(f);
      if (tw0() > ctaRoom) {
        ctaMain.setFontSize(16);
        gap = c.info ? 10 : 0;
      }
      const tw = tw0(),
        x = -Math.round(tw / 2);
      ctaMain.setX(x + Math.round(ctaMain.width / 2));
      ctaInfo.setX(x + Math.round(ctaMain.width + gap + ctaInfo.width / 2));
      ctaText = c.info ? `${c.main} · ${c.info}` : c.main;
    };

    // --- seçim ---
    let prevMode: MenuMode = focus,
      changedAt = -1e9;
    const paintSel = () => {
      LANE_MODES.forEach((m, i) => {
        const on = m === sel;
        signs[i].setColor(on ? MODE_COL[m] : SIGN_OFF);
        const s = sprites[i];
        if (s) {
          if (on) s.clearTint();
          else s.setTint(DIM_TINT);
        }
      });
      paintPanel(sel);
      paintCta(sel);
      if (this.probe) {
        this.probe.sel = sel;
        this.probe.dim = Object.fromEntries(
          LANE_MODES.map((m, i) => [m, m !== sel && !!sprites[i]]),
        ) as Record<MenuMode, boolean>;
        this.probe.ctaText = ctaText;
        this.probe.panelText = panelText;
        this.probe.drawn = drawn.map((d) => ({ ...d }));
      }
    };
    const select = (m: MenuMode) => {
      if (this.leaving || m === sel) return;
      prevMode = sel;
      sel = m;
      changedAt = this.time.now;
      Haptic.select();
      Audio.sfx('swing');
      paintSel();
    };

    // şeritler: tabeladan ayağa dokunma alanı (≥ 44 pt); PC'de üstüne gelince tabela aydınlanır
    LANE_MODES.forEach((m, i) => {
      const b = P.lanes[i],
        z = this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => select(m));
      z.on('pointerover', () => m !== sel && signs[i].setColor(SIGN_HOVER));
      z.on('pointerout', () => m !== sel && signs[i].setColor(SIGN_OFF));
      root.add(z);
    });
    // klavye: ←/→ şerit (odak CTA'dayken de), Enter/Space CTA (ana düğme)
    horizontalFallback(this, (dir) => {
      const i = LANE_MODES.indexOf(sel) + dir;
      if (i >= 0 && i < LANE_MODES.length) select(LANE_MODES[i]);
    });
    focusScope(this, root, cta, true);

    this.probe = {
      kind,
      u,
      sel,
      focus,
      lanes: P.lanes.map((b, i) => ({ ...b, mode: LANE_MODES[i] })),
      cta: { ...P.cta },
      gear: { ...P.gearHit },
      quit: { ...P.quitHit },
      quitResult: null,
      farewell: false,
      badge: { ...P.badge },
      top: P.top,
      topNames: root.list
        .flatMap((o) => (o instanceof Phaser.GameObjects.Container ? o.list : [o]))
        .map((o) => o.name)
        .filter(Boolean),
      panel: { ...P.panel },
      personas: { ...who },
      dim: { story: false, survivor: false, overtime: false },
      ctaText: '',
      panelText: [],
      drawn: [],
      redraws: 0,
      t: 0,
      still,
      W,
      H,
    };
    paintSel();

    // --- döngü: yalnız değer değişince sanatı yeniden çiz ---
    const t0 = this.time.now;
    let lastKey = '';
    const tick = () => {
      const t = still ? 2 : (this.time.now - t0) / 1000,
        lo = menuLoops(t, kind),
        sky = skyAt(prevMode, sel, (this.time.now - changedAt) / 1000),
        key = `${sel}|${sky.from}>${sky.to}:${sky.mix}|${lo.floor}${+lo.arrow}${+lo.bang}${lo.reader}${+lo.fluoOff}|${lo.cloud}`;
      if (key !== lastKey) {
        lastKey = key;
        const fr = menuArt(kind, { sel, sky, t });
        for (const [T, px] of [
          [backT, fr.back],
          [frontT, fr.front],
        ] as const) {
          // menuArt her karede yeni tampon döner (ArrayBuffer); ImageData ortak bellek kabul etmez
          T.context.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, fr.w, fr.h), 0, 0);
          T.refresh();
        }
        if (this.probe) this.probe.redraws++;
      }
      const m = lo.murat;
      murat.setVisible(!!m);
      if (m) murat.setPosition(P.art.x + m.x * u, P.muratY).setFrame(`murat_${m.frame}`);
      if (this.probe) this.probe.t = t;
    };
    tick();
    this.events.on('update', tick);
    this.events.once('shutdown', () => this.events.off('update', tick));
  }

  /** yazı boyu: PC sanat ölçeğiyle (×4 = taban), telefon sabit (×3 tuval); en az 12 */
  private sz(kind: MenuKind, u: number, pc: number, phone: number) {
    return kind === 'pc' ? Math.max(12, Math.round((pc * u) / 4)) : Math.max(12, Math.round((phone * u) / 3));
  }

  /**
   * Kutuya sığan yazı: `pix` ise pixel font (32/24/16, yükseklik ve genişliğe göre), sığmazsa Rubik 800 (≥ 12); değilse
   * Rubik 800 `size`'dan başlayıp küçülür.
   */
  private fitText(
    s: string,
    w: number,
    h: number,
    pix: boolean,
    color = DARK.dim,
    size = 16,
    maxPix = this.pixMax,
  ): Txt {
    const t = this.add.text(0, 0, s, {
      fontFamily: FONT_BODY,
      fontSize: `${size}px`,
      fontStyle: '800',
      color,
    });
    if (pix)
      for (const px of PIX_SIZES) {
        if (px > h * 0.6 || px > maxPix) continue;
        t.setFontFamily(FONT_PIX).setFontSize(px).setFontStyle('700');
        if (t.width <= w) return t;
      }
    t.setFontFamily(FONT_BODY).setFontStyle('800');
    for (let px = pix ? Math.min(14, size) : size; px >= 12; px--) {
      t.setFontSize(px);
      if (t.width <= w) break;
    }
    return t;
  }
}
