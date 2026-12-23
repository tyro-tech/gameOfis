import Phaser from 'phaser';
import { PERSONA, type PersonaId } from '../data';
import { LobbyPainter, lobbyKey } from '../art/lobby-art';
import {
  LANE_VISITORS,
  VISITOR_ANCHOR,
  VISITOR_FPS,
  VISITOR_FRAMES,
  VISITOR_H,
  VISITOR_SEQ,
  VISITOR_W,
  visitor,
} from '../art/lobby-people';
import { Haptic } from '../platform/haptics';
import { quitApp, type QuitResult } from '../platform/quit';
import { heroTex } from '../art/hero-look';
import { uiCamera, uiInsets as insets, uiK, view } from '../platform/screen';
import { Audio } from '../systems/audio';
import { Funnel } from '../systems/funnel';
import { Flow } from '../systems/flow-director';
import { deskHint, hintShown, type DeskItemId } from '../systems/lobby-desk';
import {
  MENU_LABEL,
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
import { farewellCard } from '../ui/farewell-card';
import { offerPanel } from '../ui/offer-panel';
import { frame, pressable } from '../ui/frames';
import { focusScope, focusable, horizontalFallback } from '../ui/keys';
import {
  aboutPanel,
  deskPanel,
  emptyDeskProbe,
  handbookPanel,
  type DeskProbe,
  type PageHooks,
} from '../ui/lobby-desk';
import {
  laneCast,
  lobbyFill,
  lobbyPersonas,
  lobbyPlace,
  PLATE_MIN,
  plateFit,
  plateLabel,
  type LaneWho,
  type LobbyPlace,
} from '../ui/lobby-place';
import { IDLE_FPS, LANE_MODES, MODE_COL, MODE_SKY, skyAt, type MenuKind } from '../ui/menu-art';
import type { TopItem, TopRow } from '../ui/menu-place';
import { TapGuard } from '../ui/tap-guard';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { titleSettings } from '../ui/title-settings';
import { DARK } from './TitleScene';

/** Test kancası (`?test`): kutular mantıksal pikselde (CSS px / s). */
export interface ModeProbe {
  kind: MenuKind;
  /** mantıksal piksel / sanat pikseli */
  u: number;
  /** seçili mod (sıra; dokunuş, ←/→ ve A/D ile değişir) ve açılıştaki mod */
  sel: MenuMode;
  focus: MenuMode;
  /** sıraların dokunma alanı (≥ 44 pt) */
  lanes: (Box & { mode: MenuMode })[];
  /** mod adı plakaları ve içlerine yazılan metnin kutusu */
  plates: (Box & { mode: MenuMode; label: string; text: Box; lines: number; size: number })[];
  /** persona ayak noktaları, sanat kutusu ve tuval satır sayısı */
  feet: { x: number; y: number }[];
  art: Box;
  artH: number;
  /** T28b: arka katmanın ekrandaki kutusu (kenar dolgusu dahil; ekranı kaplar) */
  fill: Box;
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
  /** persona kartı (eski adıyla panel) */
  panel: Box;
  /** modun personası (kart künyesi: Hikâye Pınar, Survivor ve Fazla Mesai seçili persona) */
  personas: Record<MenuMode, PersonaId>;
  /** sırada görünen (`laneCast`): persona id'si ya da figüran anahtarı (`lobby_crowd_*`) */
  cast: Record<MenuMode, string>;
  /** CTA ve kart metni (çizilen) */
  ctaText: string;
  panelText: string[];
  /** kart içinde çizilen metin/çip kutuları (taşma denetimi) */
  drawn: Box[];
  /** danışma: dokunma alanı, ipucu balonu (görünür mü, kutusu, metni), açık panel durumu */
  deskTap: Box;
  hint: { on: boolean; box: Box | null; text: string | null };
  desk: DeskProbe;
  /** BAŞLA'ya basıldı: seçili kanat açık (`open: true`), `GATE_OPEN_MS` sonra akış */
  opening: boolean;
  /** lobi sanatı kaç kez çizildi (yalnız değer değişince) ve son t (sn) */
  redraws: number;
  t: number;
  still: boolean;
  W: number;
  H: number;
}

type Txt = Phaser.GameObjects.Text;

/** BAŞLA'dan sonra seçili kanat bu kadar ms açık görünür, sonra mevcut akış başlar (T15c) */
export const GATE_OPEN_MS = 250;
/**
 * Eve dön düğmesi sahne açıldıktan sonra bu kadar ms dokunuş/tuş almaz (T6'nın açılış kilidi: lobiye getiren dokunuş ya da
 * Enter yanlışlıkla çıkışa düşmesin); dokunuş ayrıca `TapGuard` ile yalnız düğmede başlayan basışla tetiklenir.
 */
export const QUIT_ARM_MS = 300;
/** Seçili olmayan plaka (T34: pasif sekme koyu zeminde okunur, ~10:1); üstüne gelince beyaza yakın */
const PLATE_OFF = DARK.soft,
  PLATE_HOVER = DARK.text;
const laneProbe = (c: Record<MenuMode, LaneWho>): Record<MenuMode, string> => ({
  story: 'persona' in c.story ? c.story.persona : c.story.crowd,
  survivor: 'persona' in c.survivor ? c.survivor.persona : c.survivor.crowd,
  overtime: 'persona' in c.overtime ? c.overtime.persona : c.overtime.crowd,
});
/** plaka yazısı (piksel, kalın, ortalı); ölçü ve çizim aynı stille */
const PLATE_STYLE = (px: number) => ({
  fontFamily: FONT_PIX,
  fontSize: `${px}px`,
  fontStyle: '700',
  color: PLATE_OFF,
  align: 'center',
});
/** seçili kahraman bu aralıkla olduğu yerde adımlar (sabırsız) */
const FIDGET_MS = 3200;
/** öteki gökyüzü tabanlarının hazırlanma aralığı */
const WARM_MS = 450;
/** yansıma karesinin kayması (sanat px): çapa satırı 44, taban 45; ters kare taban çizgisinin hemen altından başlar */
const MIRROR_DY = 3;
interface WaitTex {
  tex: string;
  anim: string;
  fps: number;
  /** persona (ziyaretçide yok) */
  id?: PersonaId;
}
type Waiting = ReturnType<ModeScene['waiting']>;
/** kamera zemini; T28b'den beri arka katman ekranı kapladığı için görünmez (dolgu bir karede gecikirse koyu) */
const BG = 0x0e0f16;

/**
 * Ana menü = lobi v2 (T15c, Cenk 2026-12-14: "asansörün iki yanı cam ve manzara olsun. turnike geçişi asansörün
 * karşısında olsun asansörün sağında danışma olsun", her sırada tek karakter; bayrak `modes.json menu.on`). Üç turnike
 * sırası = üç mod: sıraya dokun ya da ←/→ (A/D) ile seç, tek birincil düğme (BAŞLA) ya da Enter/Space başlatır; seçili
 * şeridin kanadı açılır ve yeşil yanar; BAŞLA'da asansör kapısı da açılır, `GATE_OPEN_MS` sonra akış. Katmanlar: arka
 * sanat → ön (turnike) → sırada bekleyenler → metin/UI. Sanat saf `art/lobby-art.ts` (`LobbyPainter`: gökyüzü başına
 * saklanan taban + küçük canlı parçalar; yalnız `lobbyKey` değişince çizilir), figürler `art/lobby-people.ts`, yerleşim saf
 * `ui/lobby-place.ts` (tam sayı cihaz ölçeği, yatayda ortalı, dokunma ≥ 44 pt). Danışma (Açık Rıza): bankoya dokun ya da
 * H / ? → Ayarlar, Sicil, Personel El Kitabı, Hakkımızda (`ui/lobby-desk.ts`, metin `data/lobby-desk.json`).
 */
export class ModeScene extends Phaser.Scene {
  probe: ModeProbe | null = null;
  private leaving = false;
  /** veda kartı açık (ikinci Eve dön yeni kart açmaz) */
  private farewellOn = false;
  constructor() {
    super('Modes');
  }

  create(data?: { desk?: boolean }) {
    uiCamera(this);
    this.leaving = false;
    this.farewellOn = false;
    // üst küme yazıları gerçek fontla ölçülür (yerleşim saf; ölçer dışarıdan)
    const gold = Save.apply((sv) => sv.gold),
      ruler = this.add.text(0, 0, '', { fontFamily: FONT_PIX, fontSize: '16px' }).setVisible(false),
      measure = (t: string, px: number) => ruler.setFontSize(px).setText(t).width;
    // T29: plaka yazıları tek satır, en az `PLATE_MIN` px; geçit en uzun yazıyı alacak kadar genişler
    const labels = LANE_MODES.map((m) => plateLabel(m, m === 'overtime' ? otName() : MODE_NAME[m]));
    const plateRuler = this.add.text(0, 0, '', PLATE_STYLE(PLATE_MIN)).setVisible(false),
      plateNeed = Math.max(0, ...labels.map((t) => plateRuler.setText(t).width));
    plateRuler.destroy();
    const { width: W, height: H } = view(this),
      sa = insets(),
      P0 = lobbyPlace(W, H, uiK(), sa, { badge: `₺${gold}`, measure, plateNeed }),
      kind = P0.kind,
      u = P0.u,
      root = this.add.container(0, 0).setDepth(10), // metin/UI sanatın ve personaların önünde
      focus = menuFocus(Save.prefs.mode),
      valid = Save.apply((sv) => ORDER.filter((id) => isUnlocked(id, sv))),
      who = lobbyPersonas(Save.prefs.persona, valid),
      // T17: telefonda kart içeriğe göre boylanır (üç modun en uzunu, tercih edilen yazı boyunda); kart genişliği ilk
      // yerleşimden, yükseklik ikinci yerleşimde
      P =
        kind === 'phone'
          ? lobbyPlace(W, H, uiK(), sa, {
              badge: `₺${gold}`,
              measure,
              plateNeed,
              cardNeed: this.cardNeed(P0, who),
            })
          : P0,
      still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    ruler.destroy();
    this.cameras.main.setBackgroundColor(BG);
    this.input.once('pointerdown', () => Funnel.mark('touch'));
    Audio.loadMusic(this);
    const music = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      music.remove();
      Audio.stopMusic();
    });
    const modal = () => (this.data.get('modal') ?? 0) > 0;

    // --- 1–2: arka sanat ve turnike katmanı (iki tuval dokusu, tam sayı ölçek) ---
    // Arka katman ekranın tamamını kaplar (kenar dolgusu, tam sayı ölçek aynı); ön katman yalnız turnike bloğu kadar.
    const fill = lobbyFill(P, W, H),
      painter = new LobbyPainter(kind, P.artH, fill, P.row),
      first = painter.paint({ sel: focus, sky: skyAt(focus, focus, 9), t: 0 }),
      tex = (layer: 'back' | 'front', w: number, h: number) => {
        const key = `lobby_${layer}_${kind}_${w}x${h}`;
        return this.textures.exists(key)
          ? (this.textures.get(key) as Phaser.Textures.CanvasTexture)
          : this.textures.createCanvas(key, w, h)!;
      },
      F = first.frontBox,
      backT = tex('back', first.backW, first.backH),
      frontT = tex('front', F.w, F.h);
    this.add
      .image(P.art.x - fill.l * u, P.art.y - fill.t * u, backT.key)
      .setOrigin(0)
      .setScale(u);
    this.add
      .image(P.art.x + F.x * u, P.art.y + F.y * u, frontT.key)
      .setOrigin(0)
      .setScale(u);

    // --- 3: sırada bekleyenler (saha figürleri, ayak noktası turnikenin önünde). Klon yok (CEO 2026-12-14): seçili
    // persona tek sırada (`laneCast`), öteki sıranın önünde o modun ziyaretçisi; her sırada yanında bir ziyaretçi daha.
    // Seçili sıra tam ışıkta, öteki hafif gölgede; cilalı mermerde yansıma.
    const hero = who.survivor,
      queue: Waiting[][] = LANE_MODES.map((m, i) => {
        const l = P.lanes[i],
          id = m === 'story' ? 'pinar' : hero,
          mate = this.waiting(this.visitorTex(LANE_VISITORS[m][1]), l.mate, u, still, 2 * i + 1);
        const out: Waiting[] = [mate],
          tk = heroTex(this, id);
        if (this.textures.get(tk).has(`${id}_idle_0`))
          out.push(this.waiting({ tex: tk, anim: `${id}_idle`, fps: IDLE_FPS, id }, l.feet, u, still, i % 2));
        // Hikâye sırasında Pınar hep durur (seçili persona o değilse); öteki durumda yeri boş kalabilir
        if (hero === 'pinar')
          out.push(this.waiting(this.visitorTex(LANE_VISITORS[m][0]), l.feet, u, still, i, true));
        return out;
      }),
      everyone = queue.flat();
    let shown: Record<MenuMode, LaneWho> = laneCast(focus, hero);
    const paintCast = (m: MenuMode) => {
      shown = laneCast(m, hero);
      LANE_MODES.forEach((lm, i) => {
        const w = shown[lm],
          on = lm === m;
        for (const q of queue[i]) {
          q.show(q.id ? 'persona' in w && w.persona === q.id : !q.stand || 'crowd' in w);
          q.tint(on ? (q.id || q.stand ? 0xffffff : 0xeceef6) : q.id || q.stand ? 0xe2e5ef : 0xd4d8e5);
        }
      });
      if (this.probe) this.probe.cast = laneProbe(shown);
    };
    // sabırsızlık: seçili sıradaki kahraman arada olduğu yerde adımlar, sonra beklemeye döner
    if (!still)
      this.time.addEvent({
        delay: FIDGET_MS,
        loop: true,
        callback: () => {
          if (modal() || this.leaving) return;
          queue[LANE_MODES.indexOf(sel)]?.find((q) => q.id && q.s.visible)?.fidget();
        },
      });

    // --- 4: metin ve UI ---
    let opening = false;
    const pick = (m: MenuMode) => {
      if (this.leaving || modal()) return;
      this.leaving = true;
      opening = true;
      if (this.probe) this.probe.opening = true;
      Haptic.medium();
      Audio.sfx('lvl');
      // kahraman açık kanattan asansöre doğru yürür
      const go = queue[LANE_MODES.indexOf(m)]?.find((q) => q.id && q.s.visible);
      if (go && !still) go.leave(GATE_OPEN_MS);
      tick(); // asansör kapısı hemen açık çizilir
      this.time.delayedCall(GATE_OPEN_MS, () => {
        Save.prefs.mode = m; // menünün açılış odağı (schema 5 `prefs.mode`)
        Save.write();
        Flow.send(this, menuEvent(m));
      });
    };

    // plakalar: mod adı (onaylı etiket), seçili mod renginde
    const plates = this.plateTexts(labels, P);
    root.add(plates.map((p) => p.t));

    // üst küme (T14b, Cenk 2026-12-14): ₺ · Eve dön · Ayarlar aynı boy, aynı çerçeve dili, tek satır; yerleşim
    // `lobbyPlace.top` (`topRow`; PC sanatın sağ üstü, telefonda ₺ sol üst + iki düğme sağ üst, bant içinde)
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
        bg.setName(it.label.text); // erişilebilirlik / test: düğmenin adı = görünen yazı
        hit(bg);
        pressable(c, bg);
        focusable(this, bg, fire, { box: c, id });
        c.add(bg);
        if (ic) c.add(ic.setPosition(ic.x - cx, ic.y - cy));
        c.add(t.setPosition(t.x - cx, t.y - cy));
        root.add(c);
      };
    {
      const b = T.badge.box;
      root.add([frame(this, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 'dark'), topText(T.badge, COL.postit)]);
    }
    const persona = () => (Save.prefs.persona ?? 'pinar') as PersonaId;
    const openSettings = () => {
      if (!modal() && !this.leaving) titleSettings(this, W, H, persona);
    };
    // Eve dön (T14/T14b): kayıt diske, `platform/quit.ts` (Android kapanır; iOS / tarayıcıda veda kartı). Kilit: ilk
    // `QUIT_ARM_MS` yok sayılır, dokunuş düğmede başlamalı (`TapGuard`).
    const armAt = this.time.now + QUIT_ARM_MS,
      guard = new TapGuard(this, () => this.time.now);
    const doQuit = () => {
      if (this.leaving || this.time.now < armAt || this.farewellOn || modal()) return;
      Save.write(); // iOS'ta uygulama arka planda öldürülebilir: çıkmadan önce son hâl diske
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

    // persona kartı: lakap · çipler / tanıtım (mevcut veri)
    const panel = this.add.container(0, 0);
    root.add(panel);
    const drawn: Box[] = [];
    let panelText: string[] = [];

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
    const paintCta = this.ctaPainter(cta, C);
    let ctaText = '';

    // --- seçim ---
    let prevMode: MenuMode = focus,
      changedAt = -1e9;
    const paintSel = () => {
      paintCast(sel);
      plates.forEach((p, i) => p.t.setColor(LANE_MODES[i] === sel ? MODE_COL[LANE_MODES[i]] : PLATE_OFF));
      panelText = this.paintCard(panel, drawn, P, sel, who, kind, u).text;
      ctaText = paintCta(sel);
      if (this.probe) {
        this.probe.sel = sel;
        this.probe.ctaText = ctaText;
        this.probe.panelText = panelText;
        this.probe.drawn = drawn.map((d) => ({ ...d }));
      }
    };
    const select = (m: MenuMode) => {
      if (this.leaving || m === sel || modal()) return;
      prevMode = sel;
      sel = m;
      changedAt = this.time.now;
      Haptic.select();
      Audio.sfx('swing');
      paintSel();
      tick();
    };
    const step = (dir: number) => {
      const i = LANE_MODES.indexOf(sel) + dir;
      if (i >= 0 && i < LANE_MODES.length) select(LANE_MODES[i]);
    };

    // sıralar: lentodan ayağa dokunma alanı (≥ 44 pt); PC'de üstüne gelince plaka aydınlanır
    P.lanes.forEach((l, i) => {
      const b = l.tap,
        z = this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => select(l.mode));
      z.on('pointerover', () => l.mode !== sel && !modal() && plates[i].t.setColor(PLATE_HOVER));
      z.on('pointerout', () => l.mode !== sel && plates[i].t.setColor(PLATE_OFF));
      root.add(z);
    });

    // --- danışma (Açık Rıza): bankoya / ipucu balonuna dokun ya da H / ? ---
    const deskProbe = emptyDeskProbe();
    const pageHooks = (): PageHooks => ({
      W,
      H,
      safe: { top: sa.top, bottom: sa.bottom },
      probe: deskProbe,
      closed: () => openDesk(), // El Kitabı / Hakkımızda kapanınca danışma menüsüne dönülür
    });
    const openItem = (id: DeskItemId) => {
      if (id === 'settings') titleSettings(this, W, H, persona);
      else if (id === 'record') {
        this.leaving = true;
        Flow.send(this, { type: 'open', screen: 'record', persona: persona(), lobby: true });
      } else if (id === 'ach') {
        this.leaving = true;
        Flow.send(this, { type: 'open', screen: 'record', persona: persona(), lobby: true, tab: 'ach' });
      } else if (id === 'offer')
        offerPanel(this, {
          ...pageHooks(),
          // ₺ değiştiyse üst küme rozeti yeniden ölçülsün: lobi yeniden kurulur, danışma açık döner
          closed: () =>
            Save.apply((sv) => sv.gold) !== gold ? Flow.refresh(this, { desk: true }) : openDesk(),
        });
      else if (id === 'handbook') handbookPanel(this, pageHooks());
      else aboutPanel(this, pageHooks());
    };
    const openDesk = () => {
      if (this.leaving || this.farewellOn || modal()) return;
      Haptic.select();
      deskPanel(this, {
        W,
        H,
        safe: { top: sa.top, bottom: sa.bottom },
        probe: deskProbe,
        open: openItem,
        closed: () => {},
      });
    };
    {
      const b = P.desk,
        z = this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive({ useHandCursor: true });
      z.setName('Danışma');
      z.on('pointerup', () => openDesk());
      root.add(z);
    }
    // ipucu balonu (onaylı satır): danışmanın "?" balonunun üstünde, ara ara; overlay açıkken gizli
    const hintText = deskHint(),
      hint = hintText ? this.hintBalloon(hintText, P, W, () => openDesk()) : null;
    if (hint) root.add(hint.c);

    // klavye: ←/→ sıra (odak CTA'dayken de), A/D aynı, Enter/Space CTA (ana düğme), H / ? danışma; ↑/↓ odak gezinmesi
    // (CTA ↔ Eve dön / Ayarlar) eskisi gibi
    horizontalFallback(this, (dir) => {
      if (!modal()) step(dir);
    });
    const kb = this.input.keyboard;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || modal() || this.leaving) return;
      const k = e.key.toLowerCase();
      if (k === 'a') step(-1);
      else if (k === 'd') step(1);
      else if (k === 'h' || k === '?') openDesk();
    };
    kb?.on('keydown', onKey);
    this.events.once('shutdown', () => kb?.off('keydown', onKey));
    focusScope(this, root, cta, true);

    this.probe = {
      kind,
      u,
      sel,
      focus,
      lanes: P.lanes.map((l) => ({ ...l.tap, mode: l.mode })),
      plates: P.lanes.map((l, i) => {
        const t = plates[i].t;
        return {
          ...l.plate,
          mode: l.mode,
          label: plates[i].label,
          text: { x: t.x - t.width / 2, y: t.y - t.height / 2, w: t.width, h: t.height },
          lines: t.text.split('\n').length,
          size: parseInt(String(t.style.fontSize), 10),
        };
      }),
      feet: P.lanes.map((l) => ({ x: l.feet.x, y: l.feet.y })),
      art: { ...P.art },
      artH: P.artH,
      fill: {
        x: P.art.x - fill.l * u,
        y: P.art.y - fill.t * u,
        w: P.art.w + (fill.l + fill.r) * u,
        h: P.art.h + (fill.t + fill.b) * u,
      },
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
      panel: { ...P.card },
      personas: { ...who },
      cast: laneProbe(shown),
      ctaText: '',
      panelText: [],
      drawn: [],
      deskTap: { ...P.desk },
      hint: { on: false, box: hint ? { ...hint.box } : null, text: hintText },
      desk: deskProbe,
      opening: false,
      redraws: 0,
      t: 0,
      still,
      W,
      H,
    };
    paintSel();
    if (data?.desk) openDesk();

    // --- döngü: yalnız değer değişince sanatı yeniden çiz; overlay açıkken dünya donuk ---
    const t0 = this.time.now;
    let lastKey = '',
      frozen = false;
    const tick = () => {
      const t = still ? 2 : (this.time.now - t0) / 1000,
        frozenNow = modal();
      if (frozenNow !== frozen) {
        frozen = frozenNow;
        for (const { s } of everyone) {
          if (!s.anims.currentAnim) continue;
          if (frozen) s.anims.pause();
          else s.anims.resume();
        }
      }
      if (hint) {
        const on = !frozen && !opening && hintShown(t);
        hint.c.setVisible(on);
        if (this.probe) this.probe.hint.on = on;
      }
      if (frozen && !opening) return;
      for (const q of everyone) q.sync();
      const since = (this.time.now - changedAt) / 1000,
        st = {
          sel,
          prev: prevMode === sel ? undefined : prevMode,
          since,
          sky: skyAt(prevMode, sel, since),
          t,
          open: opening,
        },
        key = lobbyKey(st);
      if (key !== lastKey) {
        lastKey = key;
        const fr = painter.paint(st);
        for (const [Tx, px, w, h] of [
          [backT, fr.back, fr.backW, fr.backH],
          [frontT, fr.front, F.w, F.h],
        ] as const) {
          Tx.context.putImageData(new ImageData(px, w, h), 0, 0);
          Tx.refresh();
        }
        if (this.probe) this.probe.redraws++;
      }
      if (this.probe) this.probe.t = t;
    };
    tick();
    this.events.on('update', tick);
    this.events.once('shutdown', () => this.events.off('update', tick));
    // öteki modların gökyüzü boşta hazırlanır: ilk seçimde takılma olmasın
    LANE_MODES.filter((m) => m !== focus).forEach((m, i) =>
      this.time.delayedCall(WARM_MS * (i + 1), () => painter.warm(MODE_SKY[m])),
    );
  }

  /** Ziyaretçinin doku ve animasyonu (bir kez). */
  private visitorTex(name: string): WaitTex {
    const tex = `lobby_${name}`,
      anim = `${tex}_idle`;
    if (!this.textures.exists(tex)) {
      const T = this.textures.createCanvas(tex, VISITOR_W * VISITOR_FRAMES, VISITOR_H)!;
      for (let i = 0; i < VISITOR_FRAMES; i++) {
        const im = T.context.createImageData(VISITOR_W, VISITOR_H);
        im.data.set(visitor(name, i)!);
        T.context.putImageData(im, i * VISITOR_W, 0);
        const f = T.add(`${anim}_${i}`, 0, i * VISITOR_W, 0, VISITOR_W, VISITOR_H)!;
        f.customPivot = true;
        f.pivotX = VISITOR_ANCHOR.x;
        f.pivotY = VISITOR_ANCHOR.y;
      }
      T.refresh();
    }
    if (!this.anims.exists(anim))
      this.anims.create({
        key: anim,
        frames: VISITOR_SEQ.map((i) => ({ key: tex, frame: `${anim}_${i}` })),
        frameRate: VISITOR_FPS,
        repeat: -1,
      });
    return { tex, anim, fps: VISITOR_FPS };
  }

  /** Sırada bekleyen figür + mermerdeki yansıması. `stand`: yalnız kahramanın yeri boşken görünür. */
  private waiting(
    T: WaitTex,
    at: { x: number; y: number },
    u: number,
    still: boolean,
    start: number,
    stand = false,
  ) {
    const f0 = `${T.anim}_0`,
      // yansıma ayak çizgisinden aşağı: ters kare, aşağı doğru söner
      r = this.add
        .sprite(at.x, at.y + MIRROR_DY * u, T.tex, f0)
        .setFlipY(true)
        .setScale(u)
        .setAlpha(0, 0, 0.32, 0.32),
      s = this.add.sprite(at.x, at.y, T.tex, f0).setScale(u),
      idle = () => void s.play({ key: T.anim, frameRate: T.fps });
    if (this.anims.exists(T.anim) && !still)
      s.play({
        key: T.anim,
        frameRate: T.fps,
        startFrame: T.id ? start % 4 : (start * 5) % VISITOR_SEQ.length,
      });
    return {
      s,
      id: T.id,
      stand,
      show(on: boolean) {
        s.setVisible(on);
        r.setVisible(on);
      },
      tint(c: number) {
        s.setTint(c);
        r.setTint(c);
      },
      sync() {
        if (r.frame !== s.frame) r.setFrame(s.frame.name);
      },
      /** olduğu yerde bir adım turu */
      fidget() {
        const walk = `${T.id}_walk`;
        if (!s.scene.anims.exists(walk)) return;
        s.play({ key: walk, frameRate: 11, repeat: 0 });
        s.once('animationcomplete', idle);
      },
      leave: (ms: number) => {
        r.setVisible(false);
        const walk = `${T.id}_walk`;
        if (this.anims.exists(walk)) s.play({ key: walk, frameRate: 14 });
        this.tweens.add({ targets: s, y: at.y - 10 * u, duration: ms });
      },
    };
  }

  /**
   * Plaka yazıları (T15c düzeltme, CEO 2026-12-14): her yazı kendi kapısının plakasında, kapı ortasında, dikmeye binmez.
   * Piksel yazı, hepsi aynı boy, tek satır (`plateFit`: 16 → 12; T29); dikeyde plakanın alt renk şeridinin üstü.
   * Etiket büyük harfi çağırandan gelir (`plateLabel`). Hiçbir boy sığmazsa `PLATE_MIN` tek satır (testler kırmızı yakar).
   */
  private plateTexts(labels: string[], P: LobbyPlace): { t: Txt; label: string }[] {
    const style = PLATE_STYLE,
      ruler = this.add.text(0, 0, '', style(16)).setVisible(false),
      measure = (lines: string[], px: number) => {
        ruler.setFontSize(px).setText(lines.join('\n'));
        return { w: ruler.width, h: ruler.height };
      },
      room = P.lanes.map((l) => ({ w: l.plate.w, room: l.plate.h - P.u })),
      fit = plateFit(labels, room, measure) ?? { size: PLATE_MIN, lines: labels.map((l) => [l]) };
    ruler.destroy();
    return labels.map((label, i) => {
      const pl = P.lanes[i].plate,
        t = this.add
          .text(
            Math.round(pl.x + pl.w / 2),
            Math.round(pl.y + (pl.h - P.u) / 2),
            fit.lines[i].join('\n'),
            style(fit.size),
          )
          .setOrigin(0.5);
      return { t, label };
    });
  }

  /** İpucu balonu (onaylı satır): kâğıt kutu + kuyruk, danışmanın "?" balonunun üstünde, sanatın içinde. */
  private hintBalloon(text: string, P: LobbyPlace, W: number, onTap: () => void) {
    const t = this.add
      .text(0, 0, text, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: COL.paperInk,
        align: 'center',
        wordWrap: { width: 132, useAdvancedWrap: true },
      })
      .setOrigin(0.5);
    const bw = Math.ceil(t.width) + 20,
      phone = P.kind === 'phone',
      bh = Math.ceil(t.height) + 12,
      q = P.bubble,
      // telefon: ekranın sağına yaslanır; asansör göstergesini ve tabelayı örtmez (320×568'de tabelaya biniyordu)
      right = phone ? W - 4 : Math.min(W - 4, P.art.x + P.art.w - 4),
      x = Math.round(Math.max(P.art.x + 4, Math.min(right - bw, q.x + q.w / 2 - bw / 2))),
      y = Math.round(Math.max(P.art.y + 2, q.y - bh - (phone ? 4 : 6))),
      c = this.add.container(0, 0),
      bg = frame(this, x + bw / 2, y + bh / 2, bw, bh, 'paper');
    bg.setInteractive({ useHandCursor: true }).on('pointerup', onTap);
    const tailX = Math.round(Math.max(x + 10, Math.min(x + bw - 10, q.x + q.w / 2)));
    c.add([
      bg,
      this.add.triangle(tailX, y + bh - 1, 0, 0, 10, 0, 5, 6, 0xf4f0e6).setOrigin(0.5, 0),
      t.setPosition(x + bw / 2, y + bh / 2 - 3), // çerçevenin alt kenarı kalın: yazı biraz yukarıda
    ]);
    c.setVisible(false);
    return { c, box: { x, y, w: bw, h: bh } };
  }

  /**
   * Kart içeriğinin istediği yükseklik (T17): her mod tercih edilen yazı boyunda, sınırsız boy bir kutuya dizilir
   * (geçici kap, çizilmez); dikey paylar dahil, üç modun en büyüğü.
   */
  private cardNeed(P: LobbyPlace, who: Record<MenuMode, PersonaId>): number {
    const tmp = this.add.container(0, 0).setVisible(false),
      big: LobbyPlace = { ...P, card: { ...P.card, y: 0, h: 1e5 } };
    let need = 0;
    for (const m of LANE_MODES) need = Math.max(need, this.paintCard(tmp, [], big, m, who, P.kind, P.u).need);
    tmp.destroy(true);
    return need;
  }

  /**
   * Persona kartı (T33d'den; kutu `P.card`): lakap · çipler / tanıtım. Dönen: çizilen metinler ve içeriğin tercih edilen
   * boyda istediği kart yüksekliği (`need`, dikey paylar dahil).
   */
  private paintCard(
    panel: Phaser.GameObjects.Container,
    drawn: Box[],
    P: LobbyPlace,
    m: MenuMode,
    who: Record<MenuMode, PersonaId>,
    kind: MenuKind,
    u: number,
  ): { text: string[]; need: number } {
    panel.removeAll(true);
    drawn.length = 0;
    const b = P.card,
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
      fChip = 12;
    let blurbF = this.sz(kind, u, 16, 16),
      headF = this.sz(kind, u, 13, 14),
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
    // içerik kartta dikey ortalanır
    const fits = (e: number) => e <= b.y + b.h - 2,
      pad0 = Math.max(4, Math.round(pad * 0.7));
    let end = lay();
    const need = Math.ceil(end - b.y) + Math.max(2, pad0);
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
    return { text: [head, ...L.chips, L.blurb], need };
  }

  /**
   * CTA içeriği (T33d/T34/T36'dan aynen): ana etiket pixel 24 (≥ 20), gün bilgisi 16 → 10; yazı ok ile kenar arasına
   * sığar. Dönen: boyayıcı (çizilen metni döndürür).
   */
  private ctaPainter(cta: Phaser.GameObjects.Container, C: Box) {
    const ctaMain = this.add
        .text(0, 0, '', { fontFamily: FONT_PIX, fontSize: '24px', fontStyle: '700', color: COL.paperInk })
        .setOrigin(0.5, 0.56),
      ctaInfo = this.add
        .text(0, 0, '', { fontFamily: FONT_BODY, fontSize: '16px', fontStyle: '800', color: COL.paperInk })
        .setOrigin(0.5, 0.56),
      arrow = this.add.triangle(Math.round(C.w / 2) - 18, 0, 0, 0, 0, 14, 10, 7, 0x1b1724).setOrigin(0.5);
    cta.add([ctaMain, ctaInfo, arrow]);
    const ctaRoom = Math.round(C.w) - 2 * 12 - 2 * 26;
    return (m: MenuMode) => {
      const c = Save.apply((sv) => menuCta(m, sv));
      ctaMain.setText(c.main).setFontSize(24);
      ctaInfo
        .setText(c.info ?? '')
        .setVisible(!!c.info)
        .setFontSize(16);
      let gap = c.info ? 14 : 0;
      const tw0 = () => ctaMain.width + gap + (c.info ? ctaInfo.width : 0);
      for (let f = 15; tw0() > ctaRoom && c.info && f >= 12; f--) ctaInfo.setFontSize(f);
      for (let f = 22; tw0() > ctaRoom && f >= 20; f -= 2) ctaMain.setFontSize(f);
      if (tw0() > ctaRoom) {
        ctaMain.setFontSize(16);
        gap = c.info ? 10 : 0;
      }
      const tw = tw0(),
        x = -Math.round(tw / 2);
      ctaMain.setX(x + Math.round(ctaMain.width / 2));
      ctaInfo.setX(x + Math.round(ctaMain.width + gap + ctaInfo.width / 2));
      return c.info ? `${c.main} · ${c.info}` : c.main;
    };
  }

  /** yazı boyu: PC sanat ölçeğiyle (×4 = taban), telefon sabit (×3 tuval); en az 12 */
  private sz(kind: MenuKind, u: number, pc: number, phone: number) {
    return kind === 'pc' ? Math.max(12, Math.round((pc * u) / 4)) : Math.max(12, Math.round((phone * u) / 3));
  }
}
