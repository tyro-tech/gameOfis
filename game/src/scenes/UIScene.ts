import Phaser from 'phaser';
import { DPR, uiCamera, view, shakeCss } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { Audio } from '../systems/audio';
import { Crash } from '../systems/crash';
import { insets } from '../platform/safearea';
import { BOSSC, ED, EVOS, FINAL, MORN, NEXTFX, PD, PERKS, PERSONA, WD, clockStr, rideOf } from '../data';
import { Save } from '../systems/save';
import { agendaOf, curseOf, effParts } from '../systems/agenda';
import type { BannerMsg, Enemy, GameScene, Option } from './GameScene';
import type { Pay } from '../systems/meta';
import type { Twist } from '../data';
import { goMorning, toTitle } from '../systems/flow';
import { EVO_LV } from '../systems/progression';
import { iconImage } from '../ui/icons';
import { RichText } from '../ui/rich-text';
import { hasMarkup } from '../systems/markup';
import { frame, vignetteTexture } from '../ui/frames';
import { focusScope, focusable, onBack, onConfirm } from '../ui/keys';
import { HintQueue, flagOf, hintSeen, hintText, type HintId } from '../systems/hints';
import { numParts } from '../systems/card-num';
import { nextGoal, recipes } from '../systems/goals';
import { TAGS, tagsOf } from '../systems/tags';
import { recipeIcons } from '../ui/recipe-row';

/** GameScene.end() → 'over' olayı. */
export interface OverMsg {
  win: boolean;
  total: number;
  pay: Pay;
  twist: Twist | null;
  weekEnd: boolean;
  killer: string;
  best: number;
  text: string;
  /** 3. hafta Cuma finali: tutanakta İstifa / Kal seçimi */
  finale?: boolean;
}
import { portraitFrame } from '../ui/portrait';
import { HERO_COL } from '../ui/heroArt';
import { bossBust } from '../ui/bossArt';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { curseDot, noteIcon, todayBlock, type TodaySec } from '../ui/agenda-art';
import { Access } from '../ui/access';
import { openSettings } from '../ui/settings-panel';
import { perfRow, soundRows, ultiAutoRow } from '../ui/title-settings';
import { ultiIcon } from '../ui/ulti-art';

/** HUD + terfi kartları + mesai sonu ekranı. Oyun sahnesinin üstünde, zoom'suz çalışır. */
/**
 * Phaser'da `setColor` renk aynı olsa bile yazıyı baştan çizer ve GPU'ya yeniden yükler (cihaz çözünürlüğünde,
 * ×3). Her karede çağırmak geç oyunda saniyede ~2.500 yeniden çizim demekti (iPhone'da kasma): yalnızca
 * değişince çağır.
 */
function color(t: Phaser.GameObjects.Text, c: string) {
  if (t.style.color !== c) t.setColor(c);
  return t;
}
type FloatData = GameScene['floats'][number];

/** üst HUD şeridinin yüksekliği (CSS px, çentik payı hariç); ultisi olan personada +8 (4. satır: ulti çubuğu) */
const HUD_H = 90,
  ULTI_ROW = 8,
  /** PC: ulti satırında 14 px "E" kapağı + 12 px etiket (DPR 1'de 10 px bulanıktı; UX denetimi 2026-12-01 #8) */
  ULTI_ROW_PC = 10;
/**
 * Balonda {fade} parçasının alfası (koyu mürekkep). 0,55 yeşil kahraman balonunda 3,0:1 kalıyordu; 0,75 ile
 * yeşil 5,0 · sarı 6,5 · kâğıt 7,4:1 (≥ 4,5:1). Ara sahne (koyu zemin, açık yazı) kendi varsayılanında.
 */
const BUBBLE_FADE_A = 0.75;
/**
 * Terfi kartı: dikey adım (84 px kart + 16 px aralık), odak eğilmesi ve damga sütunu. UX denetimi 2026-12-01 #4:
 * 2,5° / ×1,04'te odaktaki kart komşusuna 0–2 px, 402 px'te sağ kenara 7 px kalıyordu.
 */
const CARD_STEP = 100,
  CARD_LIFT = { angle: 1.3, scale: 1.02 },
  STAMP_COL = 136; // açıklama sarma genişliği cw − 136 (sol 62 + sağ damga sütunu ~74)
/** ertesi gün etkilerinden iyi olanlar (rozet rengi) */
const GOOD_FX = new Set([
  'murat',
  'kpss',
  'kahve',
  'viral',
  'mecbur',
  'nostalji',
  'vazgecilmez',
  'network',
  'zam',
]);

/** karakter renkleri: tek kaynak ui/heroArt.ts (mesai başı cut-in'i, HUD, katalog aynı rengi kullanır) */
const PCOL: Record<string, string> = HERO_COL;
const HEART = ['.##.##.', '#+####-', '######-', '.####-.', '..##-..', '...-...'];
const TICKET = ['#########', '#-------#', '.#+#+#+#.', '.#######.', '#-------#', '#########'];

export class UIScene extends Phaser.Scene {
  private g!: GameScene;
  private clock!: Phaser.GameObjects.Text;
  private lvl!: Phaser.GameObjects.Text;
  private kills!: Phaser.GameObjects.Text;
  private hpTxt!: Phaser.GameObjects.Text;
  private xpLbl!: Phaser.GameObjects.Text;
  private xpGlow!: Phaser.GameObjects.Rectangle;
  private titleTxt!: Phaser.GameObjects.Text;
  /** gündem rozeti (unvanın sağında; dokununca mola paneli: gündem + lanet + sabah etkisi) */
  private agBadge?: Phaser.GameObjects.Container;
  private agMaxX = 0;
  private hpW = 100;
  private xpW = 100;
  /** karakter rengi (HUD çerçevesi, ad) */
  private pcol = 0xffd84d;
  /** kart ekranında en son duyurulan kariyer unvanı */
  private shownTitle = '';
  /** boss isim plakaları ve ekran dışı okları */
  private bossG!: Phaser.GameObjects.Graphics;
  private bossUi = new Map<
    Enemy,
    { name: Phaser.GameObjects.Text; icon: Phaser.GameObjects.Image; dist: Phaser.GameObjects.Text }
  >();
  private intro?: Phaser.GameObjects.Container;
  private pauseBox?: Phaser.GameObjects.Container;
  /** dünya üstü yazılar (balon, hasar sayısı): ekran katmanında, tam sayı pikselde */
  private ovG!: Phaser.GameObjects.Graphics;
  private bubbleTexts: Phaser.GameObjects.Text[] = [];
  /** vurgulu balonlar (systems/markup.ts işaretli satır): balon nesnesi başına parça parça yazı */
  private richOf = new Map<object, RichText>();
  /** hasar sayıları: her sayı kendi yazısını korur (havuz sıra numarasıyla eşleşince her silinmede hepsi yeniden çiziliyordu) */
  private floatOf = new Map<FloatData, Phaser.GameObjects.Text>();
  private floatFree: Phaser.GameObjects.Text[] = [];
  /** HUD'un alt sınırı (CSS px): balonlar bunun üstüne çıkmaz */
  private hudBottom = 90;
  private hudH = HUD_H;
  /** ulti çubuğu (HUD 4. satır) ve sağ alt düğme; ultisi olmayan personada yok */
  private ub?: {
    fill: Phaser.GameObjects.Rectangle;
    glow: Phaser.GameObjects.Rectangle;
    lbl: Phaser.GameObjects.Text;
    w: number;
    /** çizilen doluluk (hedefe lerp) */
    k: number;
  };
  private ubtn?: {
    c: Phaser.GameObjects.Container;
    ring: Phaser.GameObjects.Graphics;
    icon: Phaser.GameObjects.Image;
    /** halka son çizim anahtarı (değişmedikçe yeniden çizilmez) */
    key: string;
    /** hazır değilken basış geri bildirimi (kalan kare) */
    shake: number;
    x: number;
    y: number;
    half: number;
  };
  /**
   * İlk-kez ipuçları (R3, systems/hints.ts): tek yuva, tek kuyruk. Banner ya da kart/mola/ara sahne/tutanak/eğitim/
   * boss girişi açıkken bekler (görünüyorsa gizlenir), süre yalnız görünürken işler; bayrak 1 sn görününce yazılır.
   * İlk "çubuk doldu" ipucu da buradan (UX denetimi 2026-12-01 #3); ulti kullanılınca düşer.
   */
  private hq = new HintQueue();
  private toast?: { box: Phaser.GameObjects.Rectangle; t: Phaser.GameObjects.Text };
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
    // Phaser sahne nesnesini yeniden kullanır (stop → start'ta yalnızca init/create tekrar çalışır):
    // önceki oturumun yok edilmiş nesnelerine dokunmamak için tüm referansları sıfırla.
    // (Eğitim → prolog → mesai geçişinde eski balon yazısına setText → hata → Phaser döngüsü durup oyun donuyordu.)
    this.bossUi = new Map();
    this.bubbleTexts = [];
    this.richOf = new Map();
    this.floatOf = new Map();
    this.floatFree = [];
    this.intro = this.pauseBox = this.bannerBox = this.cards = undefined;
    this.hq = new HintQueue();
    this.toast = undefined;
    this.bannerTimer = undefined;
    this.ub = this.ubtn = undefined;
  }
  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const W = view(this).width,
      sa = insets();
    this.shownTitle = this.g.title;
    this.pcol = parseInt((PCOL[this.g.persona] ?? '#ffd84d').slice(1), 16);
    // ışık ve atmosfer (G4, Katana Zero yaklaşımı): günün saatine göre renk tonu + kenar kararması.
    // Tek iki görüntü, shader yok (mobilde ucuz); dünyanın üstünde, arayüzün altında.
    this.mood = this.add.rectangle(0, 0, W, view(this).height, 0x4d65b4, 0).setOrigin(0).setDepth(-20);
    this.add
      .image(0, 0, vignetteTexture(this))
      .setOrigin(0)
      .setDisplaySize(W, view(this).height)
      .setDepth(-19);
    // boss girişi / evresi: kısa tam ekran renk flaşı (GameScene.flash); evrim töreni: "ONAYLANDI" damgası
    const flashR = this.add
      .rectangle(0, 0, W, view(this).height, 0xffffff, 1)
      .setOrigin(0)
      .setAlpha(0)
      .setDepth(-18)
      .setBlendMode(Phaser.BlendModes.ADD);
    const onFlash = (c: string) => {
      this.tweens.killTweensOf(flashR);
      flashR.setFillStyle(parseInt(c.slice(1), 16), 1).setAlpha(0.32);
      this.tweens.add({ targets: flashR, alpha: 0, duration: 260, ease: 'Quad.Out' });
    };
    const onCeremony = (label: string) => this.ceremonyStamp(label);
    this.g.events.on('flash', onFlash);
    this.g.events.on('ceremony', onCeremony);
    this.events.once('shutdown', () => {
      this.g.events.off('flash', onFlash);
      this.g.events.off('ceremony', onCeremony);
    });
    // koyu üst şerit (çentik payı dahil); altında karakter renginde ince çizgi
    this.hudH = HUD_H + (this.g.ultiBar ? (this.sys.game.device.input.touch ? ULTI_ROW : ULTI_ROW_PC) : 0);
    this.add.rectangle(0, 0, W, this.hudH + sa.top, 0x0e0c16, 0.95).setOrigin(0); // opak (denetim: düşmanlar adın arkasından görünüyordu)
    this.add.rectangle(0, this.hudH + sa.top, W, 2, this.pcol, 0.9).setOrigin(0);
    const hud0 = this.children.list.length;
    this.buildHud(W, sa.top);
    // üst HUD bloğunu çentik/Dynamic Island payı kadar aşağı kaydır
    for (const o of this.children.list.slice(hud0))
      (o as unknown as Phaser.GameObjects.Components.Transform).y += sa.top;
    this.effectBadges();
    const onLevel = (opts: Option[]) => this.showCards(opts),
      onOver = (r: OverMsg) => this.showOver(r),
      onBanner = (m: BannerMsg) => this.showBanner(m),
      onChosen = () => this.cards?.destroy();
    this.g.events.on('levelup', onLevel);
    this.g.events.on('over', onOver);
    this.g.events.on('banner', onBanner);
    // ipucu (alt orta) ve eğitimi geç düğmesi
    const { width: W0, height: H0 } = view(this);
    const hint = this.add
      .text(W0 / 2, H0 - 140 - sa.bottom, '', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '700',
        color: COL.ink,
        backgroundColor: '#000000aa',
        padding: { x: 12, y: 8 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(8);
    const onHint = (t: string | null) => hint.setText(t ?? '').setVisible(!!t);
    this.g.events.on('hint', onHint);
    this.events.once('shutdown', () => this.g.events.off('hint', onHint));
    // ilk-kez ipucu toast'ı (R3.1): eğitim ipucuyla aynı yerde ama ayrı nesne; sarı 1 px çerçeve, dokunulmaz
    {
      const t = this.add
        .text(W0 / 2, H0 - 140 - sa.bottom, '', {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '700',
          color: COL.ink,
          align: 'center',
          lineSpacing: 2,
          backgroundColor: '#000000aa',
          padding: { x: 12, y: 8 },
          wordWrap: { width: Math.min(W0, 480) - 32 - 24 },
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(8);
      const box = this.add
        .rectangle(t.x, t.y, 10, 10)
        .setStrokeStyle(1, 0xffd84d)
        .setVisible(false)
        .setDepth(8);
      this.toast = { box, t };
    }
    const onTip = (id: HintId) => this.offerHint(id);
    this.g.events.on('tip', onTip);
    this.events.once('shutdown', () => this.g.events.off('tip', onTip));
    // günün laneti / gündemi: ilk karşılaşmada (onaylı metin varsa) bir kez
    if (!this.g.tutorial) {
      if (this.g.curse) this.offerHint('curse');
      if (this.g.agenda) this.offerHint('agenda');
    }
    if (this.g.tutorial)
      this.add
        .text(W0 - 14, this.hudH + 10 + sa.top, this.g.ride ? 'Yolu geç ›' : 'Eğitimi geç ›', {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '700',
          color: COL.postit,
          backgroundColor: '#00000099',
          padding: { x: 14, y: 14 }, // ≥44 px dokunma alanı
        })
        .setOrigin(1, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => this.g.tutDone(false));
    const onIntro = (m: { type: string; name: string; time: string; quote: string }) => this.showBossIntro(m);
    this.g.events.on('bossintro', onIntro);
    const onPaused = () => this.showPause(),
      onResumed = () => {
        this.pauseBox?.destroy();
        this.pauseBox = undefined;
      };
    this.g.events.on('paused', onPaused);
    this.g.events.on('resumed', onResumed);
    this.events.once('shutdown', () => {
      this.g.events.off('paused', onPaused);
      this.g.events.off('resumed', onResumed);
    });
    this.events.once('shutdown', () => this.g.events.off('bossintro', onIntro));
    const onShiftEnd = (m: { kills: number; level: number; onDone: () => void }) => this.showShiftEnd(m);
    this.g.events.on('shiftend', onShiftEnd);
    this.events.once('shutdown', () => this.g.events.off('shiftend', onShiftEnd));
    this.bossG = this.add.graphics().setDepth(5);
    this.ovG = this.add.graphics().setDepth(-1);
    this.hudBottom = this.hudH + 6 + insets().top;
    this.buildUltiButton();
    this.g.events.on('chosen', onChosen);
    // Sahne yeniden başlarken eski dinleyiciler kalmasın (yalnızca kendi dinleyicilerimiz)
    this.events.once('shutdown', () => {
      this.g.events.off('levelup', onLevel);
      this.g.events.off('over', onOver);
      this.g.events.off('banner', onBanner);
      this.g.events.off('chosen', onChosen);
    });
  }
  /**
   * Üst HUD (Cenk: "hangi karakterle oynadığım, terfiyi nereden anlıyorum"): hiyerarşi yukarıdan aşağı
   * 1) kim: portre + lakaplı ad + kariyer unvanı | saat (asıl hedef 18:00) + gün · kat, mola
   * 2) can: kalp + kırmızı çubuk + sayı | kapatılan ticket (pixel bilet)
   * 3) terfi: sarı SV rozeti + sarı TERFİ çubuğu (dolunca parlar, "TERFİ HAZIR")
   */
  private buildHud(W: number, _top: number) {
    const P = PERSONA[this.g.persona],
      pc = PCOL[this.g.persona] ?? '#ffd84d',
      pcN = parseInt(pc.slice(1), 16),
      M = 10;
    // 1) portre: idle karesinin baş-omuz kısmı, karakter renginde çerçeve
    this.add.rectangle(M, 7, 40, 40, 0x1e1a2b).setOrigin(0).setStrokeStyle(2, pcN);
    const fr = this.textures.getFrame('sp', `${P.spr}_idle_0`),
      cw = Math.min(18, fr.realWidth),
      cx = Math.max(0, Math.round(fr.realWidth / 2 - cw / 2) - 1);
    this.add
      .image(M + 2 - cx * 2, 9, 'sp', `${P.spr}_idle_0`)
      .setOrigin(0)
      .setCrop(cx, 0, cw, 18)
      .setScale(2);
    const nx = M + 48,
      clockL = W - 58 - 74;
    const name = this.add.text(nx, 7, P.lakap.toLocaleUpperCase('tr'), {
      fontFamily: FONT_PIX,
      fontSize: '15px',
      fontStyle: '700',
      color: pc,
    });
    for (let f = 14; name.width > clockL - nx - 6 && f >= 11; f--) name.setFontSize(f);
    this.titleTxt = this.add.text(nx, 27, this.g.title, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '700',
      color: COL.muted,
    });
    this.agMaxX = clockL - 24;
    this.buildAgendaBadge(nx);
    // saat + gün · kat (sağ), mola düğmesi
    this.clock = this.add
      .text(W - 58, 4, '09:00', {
        fontFamily: FONT_PIX,
        fontSize: '30px',
        fontStyle: '700',
        color: COL.ink,
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0);
    this.add
      .text(
        W - 58,
        38,
        (this.g.ride
          ? 'YOLDA'
          : this.g.tutorial
            ? 'EĞİTİM'
            : ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM'][Save.dayIdx()]) + (this.g.tutorial ? '' : ' · 24. KAT'),
        { fontFamily: FONT_PIX, fontSize: '10px', color: COL.muted },
      )
      .setOrigin(1, 0);
    const pb = this.add
      .rectangle(W - M, 9, 38, 34, 0x2a2438, 1)
      .setOrigin(1, 0)
      .setStrokeStyle(1, 0x4a4260)
      // dokunma alanı 44×44 (görsel 38×34; denetim 2026-11-30: 44 px altı dokunma alanları)
      .setInteractive({
        hitArea: new Phaser.Geom.Rectangle(-3, -5, 44, 44),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    pb.on('pointerup', () => this.g.pause());
    this.add
      .text(W - M - 19, 26, 'II', { fontFamily: FONT_PIX, fontSize: '15px', color: COL.ink })
      .setOrigin(0.5);
    // 2) can: kalp + kırmızı çubuk + sayı; sağda ticket
    const y2 = 54;
    this.pixIcon(M + 1, y2, HEART, { r: 0xff4d5e, h: 0xffb3bb, d: 0x8a1f2c });
    this.hpW = Math.round(W * 0.56) - (M + 20);
    this.add
      .rectangle(M + 20, y2, this.hpW + 2, 12, 0x000000, 0.7)
      .setOrigin(0)
      .setStrokeStyle(1, 0x5a2430);
    this.hp = this.add.rectangle(M + 21, y2 + 1, this.hpW, 10, 0xff4d5e).setOrigin(0);
    this.hpTxt = this.add
      .text(M + 21 + this.hpW - 4, y2 + 6, '', {
        fontFamily: FONT_PIX,
        fontSize: '10px',
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5);
    this.pixIcon(W - 86, y2 + 1, TICKET, { r: 0xf4f0e6, h: 0xd63a52, d: 0x8a8070 });
    this.kills = this.add
      .text(W - 66, y2 + 6, '0', { fontFamily: FONT_PIX, fontSize: '15px', color: COL.ink })
      .setOrigin(0, 0.5);
    // 3) terfi: SV rozeti + sarı çubuk
    const y3 = 72;
    this.add.rectangle(M, y3, 46, 14, COL.postitN).setOrigin(0);
    this.lvl = this.add
      .text(M + 23, y3 + 7, 'SV 1', {
        fontFamily: FONT_PIX,
        fontSize: '11px',
        fontStyle: '700',
        color: '#1b1724',
      })
      .setOrigin(0.5);
    const xb = M + 50;
    this.xpW = W - M - xb - 2;
    this.xpGlow = this.add.rectangle(xb - 2, y3 - 2, this.xpW + 6, 18, COL.postitN, 0).setOrigin(0);
    this.add
      .rectangle(xb, y3, this.xpW + 2, 14, 0x000000, 0.7)
      .setOrigin(0)
      .setStrokeStyle(1, 0x6b5a1a);
    this.xp = this.add.rectangle(xb + 1, y3 + 1, 0, 12, COL.postitN).setOrigin(0);
    this.xpLbl = this.add
      .text(xb + 6, y3 + 7, 'TERFİ', {
        fontFamily: FONT_PIX,
        fontSize: '10px',
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);
    // 4) ulti (docs/ux/ulti-and-choices.md §1): mavi 8 px çubuk, solda "ULTİ / HAZIR / OTO", PC'de "E" tuş kapağı
    if (this.g.ultiBar) {
      const y4 = 88;
      const pc = !this.sys.game.device.input.touch;
      let lx = M;
      if (pc) {
        this.add
          .rectangle(M, y4 - 2, 14, 14, 0x2a2438)
          .setOrigin(0)
          .setStrokeStyle(1, 0x8a83a3);
        this.add
          // tuş kapağı harfi Rubik: Pixelify'ın E'si yalnız başına "ε" gibi okunuyor
          .text(M + 7, y4 + 5, 'E', {
            fontFamily: FONT_BODY,
            fontSize: '11px',
            fontStyle: '800',
            color: COL.ink,
          })
          .setOrigin(0.5);
        lx = M + 18;
      }
      const lbl = this.add
        .text(lx, y4 + 4, 'ULTİ', {
          fontFamily: FONT_PIX,
          fontSize: pc ? '12px' : '10px',
          color: '#8fb8ff',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5);
      // çubuk TERFİ ile hizalı başlar; en uzun etiket ("HAZIR") sığmazsa (PC 12 px) o kadar sağdan
      const wide = lbl.setText('HAZIR').width;
      lbl.setText('ULTİ');
      const ux = Math.max(xb, Math.ceil(lx + wide + 3)),
        w = W - M - 2 - ux,
        glow = this.add.rectangle(ux - 2, y4 - 2, w + 4, 12, COL.blue, 0).setOrigin(0);
      this.add.rectangle(ux, y4, w, 8, 0x000000, 0.7).setOrigin(0).setStrokeStyle(1, 0x2c3e66);
      const fill = this.add.rectangle(ux + 1, y4 + 1, 0, 6, COL.blue).setOrigin(0);
      this.ub = { fill, glow, lbl, w: w - 2, k: this.g.ultiBar.shown };
    }
  }
  /**
   * Ulti düğmesi (docs/ux/ulti-and-choices.md §2): sağ alt, oyun kolonuna bağlı, görsel Ø64, dokunma 80×80
   * (`H<700`'de 72), `pointerdown` ile. GameScene'e alanını bildirir (orada başlayan parmak joystick olmaz).
   * Otomatik ulti açıkken ve kart/mola/ara sahne/boss girişi/mesai sonunda gizli.
   */
  private buildUltiButton() {
    if (!this.g.ultiBar) return;
    const { width: W, height: H } = view(this),
      sa = insets(),
      colR = W / 2 + Math.min(W, 480) / 2,
      x = Math.round(colR - 16 - sa.right - 32),
      y = Math.round(H - sa.bottom - 20 - 32),
      half = H < 700 ? 36 : 40;
    const ring = this.add.graphics(),
      icon = this.add.image(0, 0, ultiIcon(this, this.g.persona)).setScale(2),
      c = this.add.container(x, y, [ring, icon]).setDepth(8);
    if (!this.sys.game.device.input.touch) {
      // PC: sol üstte küçük "E" tuş kapağı (fareyle tıklayana da tuşu öğretir)
      c.add(this.add.rectangle(-30, -30, 16, 16, 0x2a2438).setStrokeStyle(1, 0x8a83a3));
      c.add(
        this.add
          .text(-30, -30, 'E', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: COL.ink })
          .setOrigin(0.5),
      );
    }
    c.setSize(half * 2, half * 2).setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, half * 2, half * 2),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    c.on('pointerdown', () => this.g.pressUlti());
    this.ubtn = { c, ring, icon, key: '', shake: 0, x, y, half };
    const onNo = () => {
      if (this.ubtn) this.ubtn.shake = 4;
      Haptic.select();
    };
    const onReady = () => this.ultiTip();
    this.g.events.on('ultiNo', onNo);
    this.g.events.on('ultiReady', onReady);
    this.events.once('shutdown', () => {
      this.g.events.off('ultiNo', onNo);
      this.g.events.off('ultiReady', onReady);
      this.g.ultiZone = null;
    });
  }
  /**
   * İlk-kez ipucunu kuyruğa al. Metin verilmezse onaylı metin (`data/hints.json`); onaysızken hiçbir şey olmaz.
   * Görülmüşse, headless testte ya da eğitimde alınmaz. Boss halkası boss kartı kapandıktan 1,2 sn sonra.
   */
  offerHint(id: HintId, text: string | null = hintText(id)) {
    const g = this.g;
    if (!text || g.manual || g.tutorial || hintSeen(Save.data.tips, id)) return false;
    return this.hq.push(id, text, id === 'bossRing' ? 1200 : 0);
  }
  /** İlk hazır: tek seferlik nötr sistem ipucu (onaylı satır, bayrak 'ulti'); otomatik ultide yok. */
  private ultiTip() {
    if (this.g.autoUlti()) return;
    const touch = this.sys.game.device.input.touch;
    this.offerHint('ultiReady', touch ? 'Çubuk doldu. Düğmeye bas.' : "Çubuk doldu. E'ye bas.");
  }
  /** İpucu kuyruğu (her kare): engel varken gizle, görünürken süre işler; 1 sn görününce bayrağı yaz. */
  private tickHints() {
    const g = this.g,
      U = g.ultiBar,
      toast = this.toast;
    if (!toast?.t.active) return;
    // ulti ipucu geçersizleşti: kullanıldı, çubuk boşaldı ya da otomatik ulti açıldı
    if (this.hq.has('ultiReady') && (!U || U.active > 0 || !U.ready || g.autoUlti()))
      this.hq.drop('ultiReady');
    const blocked =
      g.over || g.choosing || g.cutting || g.paused || g.revealing || !!g.tut || !!this.bannerBox?.active;
    const f = this.hq.tick(this.game.loop.delta, blocked);
    if (f.flag) {
      const tips = (Save.data.tips ??= []),
        k = flagOf(f.flag);
      if (!tips.includes(k)) tips.push(k);
      Save.write();
    }
    const { box, t } = toast;
    if (!f.text) {
      if (t.visible) {
        t.setVisible(false);
        box.setVisible(false);
      }
      return;
    }
    if (t.text !== f.text) {
      t.setText(f.text);
      box.setSize(t.width + 2, t.height + 2).setOrigin(0.5);
    }
    t.setVisible(true).setAlpha(f.alpha);
    box.setVisible(true).setAlpha(f.alpha);
  }
  /** Ulti çubuğu + düğme, her kare (tween yok; halka yalnız değişince yeniden çizilir). */
  private updateUlti() {
    const U = this.g.ultiBar;
    if (!U) return;
    const g = this.g,
      auto = g.autoUlti(),
      ready = U.ready,
      on = U.active > 0,
      t = this.time.now,
      pulse = 0.5 + 0.5 * Math.sin((t / 1000) * Math.PI * 2 * 1.2); // 1,2 Hz
    const ub = this.ub;
    if (ub) {
      const target = U.shown,
        k0 = ub.k;
      ub.k = on || target < ub.k ? target : ub.k + (target - ub.k) * 0.25;
      ub.fill.width = Math.round(ub.w * Math.min(1, ub.k));
      const gain = !on && ub.k > k0 + 0.002;
      ub.fill.fillColor = ready && !auto && pulse > 0.5 ? 0xffffff : on ? 0xbcd4ff : COL.blue;
      ub.glow.setAlpha(ready && !auto ? 0.3 + 0.5 * pulse : gain ? 0.35 : 0);
      const label = on ? 'ULTİ' : auto ? 'OTO' : ready ? 'HAZIR' : 'ULTİ';
      if (ub.lbl.text !== label) ub.lbl.setText(label);
      color(ub.lbl, auto && !on ? COL.muted : '#8fb8ff');
    }
    const b = this.ubtn;
    if (!b) return;
    const show = !auto && !g.over && !g.choosing && !g.cutting && !g.paused && !g.revealing && !g.tut;
    b.c.setVisible(show);
    if (b.c.input) b.c.input.enabled = show;
    g.ultiZone = show ? { x: b.x - b.half, y: b.y - b.half, w: b.half * 2, h: b.half * 2 } : null;
    if (!show) return;
    // hazır değilken basış: 2 kare 3 px yatay titreme + halka bir an kırmızı
    const sx = b.shake > 0 ? (b.shake % 2 ? 3 : -3) : 0;
    if (b.shake > 0) b.shake--;
    b.c.setX(b.x + sx);
    b.c.setAlpha(ready || on ? 1 : 0.55);
    b.icon.setTint(ready || on ? 0xffffff : 0x8a8a96);
    const k = Math.min(1, U.shown),
      red = b.shake > 2,
      glowA = ready ? Math.round((0.35 + 0.65 * pulse) * 10) : 0,
      key = `${Math.round(k * 100)}|${red}|${glowA}|${on}`;
    if (key === b.key) return;
    b.key = key;
    const r = b.ring;
    r.clear();
    // dış hazır halkası (alfa nabzı, ölçek yok), gövde, ilerleme halkası (12'den saat yönü)
    if (ready) r.lineStyle(3, 0xdfe9ff, glowA / 10).strokeCircle(0, 0, 36);
    r.fillStyle(0x15171c, 0.92).fillCircle(0, 0, 32);
    r.lineStyle(4, 0x2c3e66, 1).strokeCircle(0, 0, 28);
    if (k > 0.001) {
      r.lineStyle(4, red ? 0xff5d73 : on ? 0xbcd4ff : COL.blue, 1);
      r.beginPath();
      r.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k, false);
      r.strokePath();
    } else if (red) r.lineStyle(4, 0xff5d73, 1).strokeCircle(0, 0, 28);
    r.lineStyle(1, 0x15171c, 1).strokeCircle(0, 0, 32);
  }
  /**
   * Gündem rozeti: 20×24 px pixel kâğıt not (ui/agenda-art.ts; Mesai Kartı'ndaki simgeyle aynı), 44×44 dokunma
   * alanı. Lanet varsa sağ üstte kırmızı nokta (ilk saniyelerde nabız atar, sonra sabit). Dokununca mola (panelde
   * "Bugün" bölümü). Gündem yoksa (ilk gün, eğitim) çizilmez.
   */
  private buildAgendaBadge(_nx: number) {
    const g = this.g;
    if (!g.agenda || g.tutorial) return;
    const c = this.add.container(0, 25);
    const base = noteIcon(this, 0, 0, 2);
    c.add(base);
    if (g.curse) {
      const dg = this.add.graphics();
      curseDot(dg, 14, -4, 2);
      c.add(dg);
      this.tweens.add({
        targets: dg,
        alpha: 0.35,
        duration: 420,
        yoyo: true,
        repeat: 5,
        ease: 'Sine.easeInOut',
      });
    }
    const hit = this.add
      .rectangle(-12, -10, 44, 44, 0x000000, 0)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.g.pause());
    c.add(hit);
    this.agBadge = c;
    this.placeAgendaBadge();
  }
  private placeAgendaBadge() {
    if (!this.agBadge) return;
    this.agBadge.setX(Math.min(this.agMaxX, this.titleTxt.x + this.titleTxt.width + 8));
  }
  /** Mola panelindeki "Bugün" bölümleri: gündem, lanet, sabah etkisi (zarar kırmızı ▼, ödül sarı ▲). */
  private todaySecs(): TodaySec[] {
    const g = this.g,
      ag = agendaOf(g.agenda),
      cu = curseOf(g.curse),
      M = g.morn && g.morn !== 'sakin' ? MORN[g.morn] : undefined,
      out: TodaySec[] = [];
    if (ag) out.push({ tag: 'GÜNDEM', title: ag.t, lines: effParts(ag.eff) });
    if (cu)
      out.push({
        tag: 'LANET',
        title: cu.t,
        lines: [
          { s: cu.risk, tone: 'bad' },
          { s: cu.odul, tone: 'good' },
        ],
      });
    if (M) out.push({ tag: 'SABAH', lines: [{ s: M.eff, tone: M.good ? 'good' : 'bad' }] });
    return out;
  }
  /** yolculukta saat: karakterin aracının saati (07:05 otobüs…), eğitimde 06:20 */
  private morningClock() {
    return this.g.ride ? (rideOf(this.g.persona).meta.split(' · ')[0] ?? '07:30') : '06:20';
  }
  /** Küçük pixel simge (2 CSS px kare): '#' ana renk, '+' parlak, '-' koyu. */
  private pixIcon(x: number, y: number, rows: string[], c: { r: number; h: number; d: number }) {
    const g = this.add.graphics();
    rows.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        const col = ch === '#' ? c.r : ch === '+' ? c.h : ch === '-' ? c.d : -1;
        if (col >= 0) g.fillStyle(col, 1).fillRect(x + i * 2, y + j * 2, 2, 2);
      }),
    );
    return g;
  }
  private updateHud() {
    const p = this.g.p,
      hr = Math.max(0, p.hp / p.maxHp);
    this.hp.width = this.hpW * hr;
    this.hp.fillColor = hr > 0.25 || Math.floor(this.time.now / 250) % 2 ? 0xff4d5e : 0xffb3bb; // az canda yanıp söner
    this.hpTxt.setText(String(Math.ceil(Math.max(0, p.hp))));
    this.kills.setText(String(p.kills)); // kapatılan ticket (her düşman bir ticket)
    this.lvl.setText('SV ' + p.level);
    if (this.titleTxt.text !== this.g.title) {
      this.titleTxt.setText(this.g.title);
      this.placeAgendaBadge();
    }
    const ready = this.g.pendingLv > 0,
      r = ready ? 1 : Math.min(1, p.xp / p.xpNext),
      pulse = 0.5 + 0.5 * Math.sin(this.time.now / 120);
    this.xp.width = this.xpW * r;
    this.xpLbl.setText(ready ? 'TERFİ HAZIR' : 'TERFİ');
    // dolmak üzereyken (≥%85) ya da hazırken parlar
    this.xpGlow.setAlpha(ready ? 0.35 + 0.35 * pulse : r >= 0.85 ? 0.15 + 0.2 * pulse : 0);
    this.xp.fillColor = ready && pulse > 0.5 ? 0xfff3b0 : COL.postitN;
    this.updateUlti();
  }
  update() {
    Crash.guard('UI.update', () => this.frame());
  }
  private frame() {
    const p = this.g.p;
    if (!p) return;
    this.updateMood();
    this.updateRide();
    this.clock.setText(this.g.tutorial ? this.morningClock() : clockStr(this.g.t)); // eğitim sabah metrobüste
    // boss varken saat kırmızı; Son Dakika Müdürü saati durdurunca turuncu yanıp söner
    const anyBoss = this.g.bosses.some((b) => !b.dead && !b.seg);
    color(
      this.clock,
      this.g.hold
        ? Math.floor(this.time.now / 300) % 2
          ? '#ff9a3c'
          : COL.ink
        : anyBoss
          ? '#ff5d73'
          : COL.ink,
    );
    // balonlar/boss okları kameranın BU karedeki konumuyla çizilsin: worldView normalde render'da güncellenir, burada
    // bir kare eski kalıyordu ve balon yürürken kahramana göre titriyordu (Cenk 2026-12-01). lerp 1: ikinci çağrı aynı sonuç.
    this.g.cameras.main.preRender();
    this.drawOverlay();
    this.drawBossUi();
    this.updateHud();
    this.tickHints();
  }
  /** Boss giriş kartı (prototipteki #bossIntro): boss rengi çerçeve, sprite, "BOSS · saat", ad, alıntı; 2,6 sn. */
  /** gösterilen mesai sonu kartı sayısı (test) */
  shiftEnds = 0;
  /**
   * Mesai sonu kartı: dünya donuk, büyük "18:00" saati, kırmızı "MESAİ BİTTİ" damgası, günün ticket'ları ve
   * seviyesi. 0,6 sn sonra dokununca ya da 2,8 sn'de kapanır, ardından akşam kapanışı (onDone).
   * Test modunda (?test) 0,3 sn'de kendiliğinden kapanır.
   */
  private showShiftEnd(m: { kills: number; level: number; onDone: () => void }) {
    const { width: W, height: H } = view(this),
      fast = Audio.silent;
    this.shiftEnds++;
    this.cards?.destroy();
    const dim = this.add.rectangle(0, 0, W, H, 0x0c0914, 0).setOrigin(0).setInteractive();
    const clock = this.add
      .text(W / 2, H * 0.3, '18:00', {
        fontFamily: FONT_PIX,
        fontSize: '76px',
        fontStyle: '700',
        color: '#ffd84d',
        stroke: '#000000',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setScale(0.6)
      .setAlpha(0);
    const stampT = this.add
      .text(0, 0, 'MESAİ BİTTİ', {
        fontFamily: FONT_PIX,
        fontSize: '34px',
        fontStyle: '700',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const sw = stampT.width + 28,
      sh = stampT.height + 14,
      stampBg = this.add.rectangle(0, 0, sw, sh, 0xd63a52, 1).setStrokeStyle(4, 0xffffff),
      stamp = this.add
        .container(W / 2, H * 0.3 + 74, [stampBg, stampT])
        .setRotation(-0.1)
        .setScale(2.2)
        .setAlpha(0);
    const sub = this.add
      .text(W / 2, H * 0.3 + 128, 'Zombiler monitörlerine döndü. Sen kapıya.', {
        fontFamily: FONT_BODY,
        fontSize: '16px',
        color: '#e9e3f5',
        align: 'center',
        wordWrap: { width: W - 48 },
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const stats = this.add
      .text(W / 2, H * 0.3 + 128 + sub.height + 14, `${m.kills} ticket kapatıldı · SV ${m.level}`, {
        fontFamily: FONT_PIX,
        fontSize: '19px',
        color: '#ffd98a',
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const c = this.add.container(0, 0, [dim, clock, stamp, sub, stats]).setDepth(100);
    this.tweens.add({ targets: dim, fillAlpha: 0.82, duration: 260 });
    this.tweens.add({ targets: clock, alpha: 1, scale: 1, duration: 300, ease: 'Back.Out' });
    this.tweens.add({
      targets: stamp,
      alpha: 1,
      scale: 1,
      duration: 180,
      delay: 420,
      ease: 'Quad.In',
      onComplete: () => {
        shakeCss(this.cameras.main, 180, 4);
        Haptic.medium();
      },
    });
    this.tweens.add({ targets: [sub, stats], alpha: 1, duration: 260, delay: 720 });
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      this.tweens.add({ targets: c, alpha: 0, duration: 220, onComplete: () => c.destroy() });
      m.onDone();
    };
    if (fast) this.time.delayedCall(300, close);
    else {
      this.time.delayedCall(600, () => dim.once('pointerup', close));
      this.time.delayedCall(2800, close);
    }
  }
  /**
   * Boss geliş cut-in'i (anime/JRPG usulü): ekran kararır, boss renginde çapraz şerit çakılır, üstünde hız
   * çizgileri akar; önden bakan büyük pixel büst (ui/bossArt.ts; artist çizimi `portrait_<boss>` varsa o)
   * sağdan kayıp şeridin üstüne taşar, gözleri parlar, adı çakılır ve vurucu repliğini (olaydaki tırnaklı söz)
   * konuşma balonunda söyler; ipucu altta. Dünya durur (GameScene.holdForReveal); 0,9 sn sonra dokununca ya da
   * 3,8 sn'de kapanır, ardından spawnBoss'un ağır çekimi sürer.
   */
  private showBossIntro(m: { type: string; name: string; time: string; quote: string }) {
    try {
      this.buildBossIntro(m);
    } catch (err) {
      // kart kurulamadı: dünya giriş kilidinde kalmasın (T2); testte hata yine fırlar
      this.intro?.destroy();
      this.intro = undefined;
      this.g.holdForReveal(false);
      if (Crash.test) throw err;
      Crash.report(err, 'UI.bossIntro');
    }
  }
  private buildBossIntro(m: { type: string; name: string; time: string; quote: string }) {
    const { width: W, height: H } = view(this),
      sa = insets(),
      g = this.g;
    this.intro?.destroy();
    const bc = BOSSC[m.type] ?? '#ff5d73',
      bcN = parseInt(bc.slice(1), 16),
      dark = Phaser.Display.Color.IntegerToColor(bcN).darken(55).color;
    g.holdForReveal(true);
    // söz: tırnak içi = boss'un repliği, kalanı = oyuncuya ipucu
    const qm = /^\s*"([^"]+)"\s*(.*)$/s.exec(m.quote),
      line = qm ? qm[1] : m.quote,
      tip = qm ? qm[2] : '';
    // --- yerleşim: şerit ekranın ~%40'ında, eğik ---
    const ANG = -0.16,
      bandY = Math.round(sa.top + (H - sa.top - sa.bottom) * 0.44),
      bandH = Math.round(Math.min(H * 0.3, 260)),
      tan = Math.tan(ANG),
      bandBottom = (x: number) => bandY + bandH / 2 + (x - W / 2) * tan;
    const c = this.add.container(0, 0).setDepth(100); // banner, kartlar ve HUD'un üstünde
    this.intro = c;
    const dim = this.add.rectangle(0, 0, W, H, 0x050308, 0.9).setOrigin(0).setInteractive().setAlpha(0);
    const band = this.add.container(W / 2, bandY).setRotation(ANG);
    const bandBg = this.add.rectangle(0, 0, W * 1.6, bandH, dark, 1);
    const edgeA = this.add.rectangle(0, -bandH / 2, W * 1.6, 4, bcN, 1),
      edgeB = this.add.rectangle(0, bandH / 2, W * 1.6, 4, bcN, 1);
    const speed = this.add.graphics();
    band.add([bandBg, speed, edgeA, edgeB]);
    band.setScale(0, 1);
    // hız çizgileri: şerit boyunca sola akan ince çizgiler (her karede yeniden çizilir, ~30 çizgi)
    const lines = Array.from({ length: 30 }, (_, k) => ({
      y: ((k * 37) % bandH) - bandH / 2,
      x: ((k * 113) % (W * 1.6)) - W * 0.8,
      len: 30 + ((k * 53) % 90),
      v: 900 + ((k * 71) % 700),
      a: 0.18 + ((k * 29) % 40) / 100,
    }));
    const drawSpeed = (dt: number) => {
      speed.clear();
      for (const l of lines) {
        l.x -= l.v * dt;
        if (l.x + l.len < -W * 0.8) l.x += W * 1.6 + l.len;
        speed.fillStyle(0xffffff, l.a).fillRect(l.x, l.y, l.len, 2);
      }
    };
    // --- büst: artist portresi > ev yapımı büst > eski portre ---
    let img: Phaser.GameObjects.Image,
      eyes: [number, number][] = [],
      bw = 64,
      bh = 72;
    if (this.textures.get('sp').has(`portrait_${m.type}`)) {
      img = this.add.image(0, 0, 'sp', `portrait_${m.type}`);
      bw = img.width;
      bh = img.height;
    } else {
      const key = `bust_${m.type}`;
      if (!this.textures.exists(key)) {
        const b = bossBust(m.type);
        if (b) {
          this.textures.addCanvas(key, b.canvas);
          this.registry.set(key + '_eyes', b.eyes);
        }
      }
      if (this.textures.exists(key)) {
        img = this.add.image(0, 0, key);
        eyes = (this.registry.get(key + '_eyes') as [number, number][]) ?? [];
      } else {
        const P = portraitFrame(this, m.type, ED[m.type].spr ?? m.type, bc);
        img = this.add.image(0, 0, P.key, P.frame);
      }
      bw = img.width;
      bh = img.height;
    }
    const sc = Math.max(3, Math.floor(Math.min((W * 0.92) / bw, (H * 0.5) / bh)));
    const bx = Math.round(W / 2),
      by = Math.round(bandBottom(W / 2) - (bh * sc) / 2); // büstün altı şeridin alt kenarında
    img
      .setScale(sc)
      .setOrigin(0.5)
      .setPosition(W + (bw * sc) / 2 + 20, by);
    // büstün altını şeridin eğik alt kenarıyla kes (üstü serbest: kafa şeritten taşar)
    const maskG = this.make.graphics({}, false);
    maskG
      .fillStyle(0xffffff)
      .fillPoints(
        [
          new Phaser.Geom.Point(-W, -H),
          new Phaser.Geom.Point(W * 2, -H),
          new Phaser.Geom.Point(W * 2, bandBottom(W * 2)),
          new Phaser.Geom.Point(-W, bandBottom(-W)),
        ],
        true,
      );
    img.setMask(maskG.createGeometryMask());
    // gözlerde parıltı: dört köşeli yıldız
    const glints = eyes.map(([ex, ey]) => {
      const gx = bx + (ex - bw / 2 + 0.5) * sc,
        gy = by + (ey - bh / 2 + 0.5) * sc,
        s = this.add.graphics().setPosition(gx, gy).setAlpha(0);
      s.fillStyle(0xffffff, 1)
        .fillRect(-1, -sc * 2.2, 2, sc * 4.4)
        .fillRect(-sc * 2.2, -1, sc * 4.4, 2);
      s.fillStyle(0xffffff, 0.7).fillRect(-3, -3, 6, 6);
      return s;
    });
    // --- yazılar ---
    const tag = this.add
      .text(W / 2, sa.top + 18, `⚠ BOSS · ${m.time}`, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: bc,
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const name = this.add
      .text(W / 2, sa.top + 38, m.name, {
        fontFamily: FONT_PIX,
        fontSize: '44px',
        fontStyle: '700',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 8,
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    if (name.width > W - 24) name.setFontSize(Math.floor((44 * (W - 24)) / name.width));
    // konuşma balonu (büstün altında, kuyruğu yukarı: ağza doğru)
    const bubW = Math.min(360, W - 32),
      bubY = Math.round(bandBottom(W / 2) + 26);
    const say = this.add
      .text(W / 2, bubY + 12, '', {
        fontFamily: FONT_BODY,
        fontSize: '17px',
        fontStyle: '800',
        color: '#120e1c',
        align: 'center',
        wordWrap: { width: bubW - 28 },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0);
    // balon boyu son metne göre: bir kez ölç
    say.setText(line);
    const bubH = Math.round(say.height + 24);
    say.setText('');
    const bub = this.add.graphics().setAlpha(0);
    bub.fillStyle(0xffffff, 1).fillRoundedRect(W / 2 - bubW / 2, bubY, bubW, bubH, 10);
    bub.fillTriangle(W / 2 - 12, bubY + 1, W / 2 + 12, bubY + 1, W / 2 + 4, bubY - 14);
    bub.lineStyle(3, bcN, 1).strokeRoundedRect(W / 2 - bubW / 2, bubY, bubW, bubH, 10);
    const tipT = this.add
      .text(W / 2, bubY + bubH + 12, tip, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        color: '#cfc8e3',
        align: 'center',
        wordWrap: { width: bubW },
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const hint = this.add
      .text(W / 2, H - sa.bottom - 28, 'Dokun · mesaiye dön', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '700',
        color: COL.muted,
      })
      .setOrigin(0.5)
      .setAlpha(0);
    const flash = this.add.rectangle(0, 0, W, H, 0xffffff, 0).setOrigin(0);
    c.add([dim, band, img, ...glints, tag, name, bub, say, tipT, hint, flash]);

    // --- zamanlama ---
    let last = this.time.now;
    const ticker = this.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        const now = this.time.now;
        drawSpeed(Math.min(0.05, (now - last) / 1000));
        last = now;
      },
    });
    this.tweens.add({ targets: dim, alpha: 1, duration: 140 });
    this.tweens.add({ targets: band, scaleX: 1, duration: 200, ease: 'Cubic.Out', delay: 60 });
    this.tweens.add({ targets: img, x: bx - 10, duration: 260, delay: 180, ease: 'Cubic.Out' });
    this.tweens.add({ targets: img, x: bx, duration: 140, delay: 440, ease: 'Sine.InOut' });
    this.time.delayedCall(520, () => {
      flash.setAlpha(0.85);
      this.tweens.add({ targets: flash, alpha: 0, duration: 200 });
      shakeCss(this.cameras.main, 240, 5);
      for (const s of glints) {
        s.setAlpha(1).setScale(0.3);
        this.tweens.add({ targets: s, scale: 1.4, alpha: 0, duration: 520, ease: 'Quad.Out' });
      }
    });
    this.tweens.add({ targets: tag, alpha: 1, duration: 200, delay: 520 });
    name.setScale(2.2);
    this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 220, delay: 560, ease: 'Back.Out' });
    this.tweens.add({ targets: bub, alpha: 1, duration: 120, delay: 760 });
    // daktilo: replik harf harf (kısa; ~0,6 sn)
    let n = 0;
    const chars = [...line];
    const typer = this.time.addEvent({
      delay: Math.max(14, Math.min(32, 600 / Math.max(1, chars.length))),
      startAt: 0,
      repeat: chars.length - 1,
      paused: true,
      callback: () => say.setText(chars.slice(0, ++n).join('')),
    });
    this.time.delayedCall(820, () => (typer.paused = false));
    // kart başka bir boss girişiyle ya da sahneyle silinirse zamanlayıcılar silinmiş yazılara dokunmasın
    // (WebKit'te "this.data.drawImage" hatası ve döngü çökmesi: üst üste iki boss girişi)
    c.once('destroy', () => {
      typer.remove();
      ticker.remove();
    });
    this.tweens.add({ targets: tipT, alpha: 1, duration: 260, delay: 1500 });
    this.tweens.add({ targets: hint, alpha: 1, duration: 200, delay: 1600 });

    let done = false,
      offKey = () => {};
    const close = () => {
      if (done || !c.active) return;
      done = true;
      offKey();
      typer.remove();
      this.tweens.add({ targets: img, x: -bw * sc, duration: 220, ease: 'Cubic.In' });
      this.tweens.add({ targets: band, scaleY: 0, duration: 200, delay: 80, ease: 'Cubic.In' });
      this.tweens.add({
        targets: [dim, tag, name, bub, say, tipT, hint],
        alpha: 0,
        duration: 220,
        delay: 60,
        onComplete: () => {
          ticker.remove();
          maskG.destroy();
          c.destroy();
          if (this.intro === c) this.intro = undefined;
        },
      });
      g.holdForReveal(false);
    };
    this.time.delayedCall(900, () => {
      dim.once('pointerup', close);
      if (!done) offKey = onConfirm(this, close); // PC: Enter / Space
    });
    this.time.delayedCall(3800, close);
  }

  /**
   * Konuşma balonları ve uçan yazılar — prototipteki overlay(): dünya konumu ekrana çevrilir, tam sayıya yuvarlanır
   * (titreme yok), yazı cihaz çözünürlüğünde (keskin). Balon: yuvarlak köşe + kuyruk, ekran içinde ve HUD'un altında.
   */
  private drawOverlay() {
    const g = this.g,
      cam = g.cameras.main,
      wv = cam.worldView,
      z = cam.zoom / DPR,
      { width: W } = view(this),
      o = this.ovG;
    o.clear();
    let bi = 0;
    for (const b of g.bubbles) {
      const t =
        this.bubbleTexts[bi] ??
        (this.bubbleTexts[bi] = this.add
          .text(0, 0, '', { fontFamily: FONT_BODY, fontSize: Access.fs(11), fontStyle: '600' })
          .setOrigin(0.5)
          .setDepth(-1));
      bi++;
      const ink = b.style === 'hero' ? '#0e2a1d' : b.style === 'boss' ? '#120e1c' : '#1b1724',
        bg =
          b.style === 'hero'
            ? 0x5be0a3
            : b.style === 'npc'
              ? 0xffd84d
              : b.style === 'boss'
                ? parseInt((b.color ?? '#ff5d73').slice(1), 16)
                : 0xf7f4ea;
      // sprite'lar tam dünya pikselinde çizilir (GameScene.render Math.round); balon da aynı yuvarlamayla
      const x = Math.round((Math.round(b.e.x) - wv.x) * z),
        yHead = Math.round((Math.round(b.e.y) - b.top - wv.y) * z) - 8;
      // HUD'un altında kalan düşman lafını gösterme (üst üste binip saati/HUD'u kapatıyordu);
      // kahraman, boss ve Murat Bey her zaman görünür, HUD'un hemen altına iner
      // vurgulu satır ({red}/{shake}/{fade}, sonda "—"): düz yazı gizli, parça parça RichText
      let rich = this.richOf.get(b);
      if (!rich && hasMarkup(b.text)) {
        rich = new RichText(
          this,
          0,
          0,
          { fontFamily: FONT_BODY, fontSize: Access.fs(11), fontStyle: '600', color: ink },
          Infinity,
          // açık balonda kontrast ≥ 4,5:1 (UX denetimi 2026-12-01 #2: yeşil balonda #c0182f 3,7:1 idi)
          b.style === 'boss' ? '#5a0010' : '#a50f26',
          BUBBLE_FADE_A,
        )
          .setText(b.text)
          .setDepth(-1);
        if (rich.parsed.cuts.length) rich.jolt(0.25); // lafı yarıda kesildi
        this.richOf.set(b, rich);
      }
      if (b.style === 'enemy' && yHead - 20 < this.hudBottom) {
        t.setVisible(false);
        rich?.setVisible(false);
        continue;
      }
      if (rich) t.setVisible(false);
      else {
        if (t.text !== b.text) t.setText(b.text);
        color(t, ink).setVisible(true);
      }
      const w = Math.round((rich ? rich.width : t.width) + 14),
        h = 20,
        bx = Math.max(4, Math.min(W - w - 4, x - w / 2)),
        by = Math.max(this.hudBottom, yHead - h),
        a = Math.min(1, b.t * 3);
      o.fillStyle(bg, a).fillRoundedRect(bx, by, w, h, 8);
      const tx = Math.max(bx + 8, Math.min(bx + w - 8, x));
      if (by === yHead - h) o.fillTriangle(tx - 5, by + h - 1, tx, by + h + 6, tx + 5, by + h - 1);
      if (rich) {
        rich
          .setPosition(Math.round(bx + 7), Math.round(by + h / 2 + 1 - rich.height / 2))
          .setAlpha(a)
          .setVisible(true)
          .tick(this.game.loop.delta / 1000);
      } else t.setPosition(Math.round(bx + w / 2), by + h / 2 + 1).setAlpha(a);
    }
    for (; bi < this.bubbleTexts.length; bi++) this.bubbleTexts[bi].setVisible(false);
    if (this.richOf.size) {
      const live = new Set<object>(g.bubbles);
      for (const [b, r] of this.richOf)
        if (!live.has(b)) {
          r.destroy();
          this.richOf.delete(b);
        }
    }
    // biten sayıların yazısı havuza döner
    if (this.floatOf.size) {
      const live = new Set(g.floats);
      for (const [f, t] of this.floatOf)
        if (!live.has(f)) {
          t.setVisible(false);
          this.floatFree.push(t);
          this.floatOf.delete(f);
        }
    }
    for (const f of g.floats) {
      let t = this.floatOf.get(f);
      if (!t) {
        t =
          this.floatFree.pop() ??
          this.add
            .text(0, 0, '', {
              fontFamily: FONT_PIX,
              fontSize: '12px',
              fontStyle: '700',
              stroke: '#121019',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(-1);
        this.floatOf.set(f, t);
        // renk + metin tek çizimde: önce stili ayarla, sonra bir kez yeniden çiz
        if (t.style.color !== f.c || t.text !== f.v) {
          t.style.color = f.c;
          if (t.text !== f.v) t.setText(f.v);
          else t.updateText();
        }
      }
      // büyük sayılar büyük; ilk anda kısa "pop" (0,7 → 0,6 sn arası şişip oturur)
      const sc = (f.s ?? 1) * (1 + Math.max(0, f.t - 0.6) * 3);
      t.setVisible(true)
        .setAlpha(Math.min(1, f.t * 3))
        .setScale(sc)
        .setPosition(Math.round((f.x - wv.x) * z), Math.round((f.y - wv.y) * z));
    }
  }

  /** Boss ekrandaysa adı + can çubuğu; ekran dışındaysa kenarda boss renginde ok, ikon ve mesafe. */
  private drawBossUi() {
    const g = this.bossG,
      cam = this.g.cameras.main,
      wv = cam.worldView,
      z = cam.zoom / DPR, // dünya → CSS piksel
      { width: W, height: H } = view(this),
      sa = insets(),
      mT = 150 + sa.top,
      mB = 110 + sa.bottom,
      mS = 34;
    g.clear();
    const alive = new Set<Enemy>();
    for (const e of this.g.bosses) {
      if (e.dead || e.seg) continue;
      alive.add(e);
      const sc = ED[e.type].sc ?? 1,
        bc = BOSSC[e.type] ?? '#ff5d73',
        bcN = parseInt(bc.slice(1), 16);
      let ui = this.bossUi.get(e);
      if (!ui) {
        ui = {
          name: this.add
            .text(0, 0, e.name ?? '', { fontFamily: FONT_PIX, fontSize: '10px', color: bc })
            .setOrigin(0.5, 1)
            .setDepth(6),
          icon: this.add.image(0, 0, 'sp', `${ED[e.type].spr}_0`).setDepth(6),
          dist: this.add
            .text(0, 0, '', {
              fontFamily: FONT_PIX,
              fontSize: '10px',
              color: bc,
              stroke: '#0a0812',
              strokeThickness: 3,
            })
            .setOrigin(0.5, 0)
            .setDepth(6),
        };
        this.bossUi.set(e, ui);
      }
      const sx = (e.x - wv.x) * z,
        sy = (e.y - 14 * sc - wv.y) * z;
      const on = sx > mS && sx < W - mS && sy > mT * 0.6 && sy < H - mB * 0.6;
      ui.name.setVisible(on);
      ui.icon.setVisible(!on);
      ui.dist.setVisible(!on);
      if (on) {
        const w = 70,
          y = (e.y - 46 * sc - wv.y) * z;
        g.fillStyle(0x0a0812, 0.75).fillRoundedRect(sx - w / 2 - 4, y - 16, w + 8, 24, 6);
        ui.name.setPosition(sx, y - 2);
        g.fillStyle(0xffffff, 0.15).fillRect(sx - w / 2, y - 1, w, 4);
        g.fillStyle(bcN, 1).fillRect(sx - w / 2, y - 1, w * Math.max(0, e.hp / e.maxhp), 4);
      } else {
        const cx = W / 2,
          cy = H / 2,
          a = Math.atan2(sy - cy, sx - cx),
          ca = Math.cos(a),
          sa = Math.sin(a);
        const tx = Math.abs(ca) > 1e-3 ? (W / 2 - mS) / Math.abs(ca) : 1e9,
          ty = sa < 0 ? (cy - mT) / Math.abs(sa) : (H - cy - mB) / Math.max(1e-3, Math.abs(sa));
        const t = Math.min(tx, ty),
          ax = cx + ca * t,
          ay = cy + sa * t,
          r = 20 * (1 + 0.12 * Math.sin(this.time.now / 125));
        const tip = (d: number, off: number) =>
          [ax + Math.cos(a) * d - Math.sin(a) * off, ay + Math.sin(a) * d + Math.cos(a) * off] as const;
        const [x1, y1] = tip(r + 12, 0),
          [x2, y2] = tip(r - 2, -9),
          [x3, y3] = tip(r - 2, 9);
        g.fillStyle(bcN, 1).fillTriangle(x1, y1, x2, y2, x3, y3);
        g.fillStyle(0x0a0812, 0.9).fillCircle(ax, ay, r);
        g.lineStyle(3, bcN, 1).strokeCircle(ax, ay, r);
        const f = ui.icon.frame;
        ui.icon.setPosition(ax, ay).setScale((r * 1.5) / Math.max(f.width, f.height));
        ui.dist
          .setPosition(ax, ay + r + 4)
          .setText(`${Math.round(Math.hypot(e.x - this.g.p.x, e.y - this.g.p.y) / 8)} m`);
      }
    }
    for (const [e, ui] of this.bossUi)
      if (!alive.has(e)) {
        ui.name.destroy();
        ui.icon.destroy();
        ui.dist.destroy();
        this.bossUi.delete(e);
      }
  }

  /** Prototipteki #banner: altta kâğıt kutu, "OF!İŞ · BİLDİRİM" + saat, başlık, alt metin; 3,4 sn. */
  private showBanner(m: BannerMsg) {
    const { width: W, height: H } = view(this);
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
      .text(bw / 2 - pad, 0, this.g.tutorial ? this.morningClock() : clockStr(this.g.t), {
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
    // ulti düğmesi görünürken bildirim onun üstüne çıkar (docs/ux/ulti-and-choices.md §2)
    const by = H - (this.ubtn?.c.visible ? 96 : 18) - insets().bottom - h / 2;
    const box = this.add.container(W / 2, by, [bg, app, clk, title, sub]).setDepth(10);
    box.setAlpha(0).setY(box.y + 14);
    this.tweens.add({ targets: box, alpha: 1, y: by, duration: 250 });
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
  /**
   * Bu kart evrimi hazır eder mi (silah EVO_LV'ye çıkar ve pasifi var / pasif, EVO_LV'deki silahın eksiği)?
   * Denetim 2026-11-30: evrim yolu yalnız kart metnindeydi, oyuncu evrime nasıl gideceğini görmüyordu.
   */
  private evoHint(o: Option) {
    const { w, pas } = this.g;
    if (o.kind === 'w') return EVOS.some((v) => v.w === o.id && !w[v.to] && o.lv + 1 >= EVO_LV && pas[v.p]);
    if (o.kind === 'p' && !o.lv) return EVOS.some((v) => v.p === o.id && (w[v.w] ?? 0) >= EVO_LV && !w[v.to]);
    return false;
  }
  /**
   * Kart ikonu: silah/pasif/evrim/iyileştirme pixel ikon (ui/icons.ts, ×2); karaktere özel kart o karakterin
   * mini portresi (kart "sana özel" olduğunu da söyler). Yoksa emoji.
   */
  private cardIcon(o: Option, x: number, y: number, emoji: string): Phaser.GameObjects.GameObject {
    if (o.kind === 'perk') {
      const P = PERSONA[this.g.persona],
        fr = this.textures.getFrame('sp', `${P.spr}_idle_0`),
        cw = Math.min(18, fr.realWidth),
        cx = Math.max(0, Math.round(fr.realWidth / 2 - cw / 2) - 1),
        c = this.add.container(x, y);
      c.add(this.add.rectangle(0, 0, 40, 40, 0x1e1a2b).setStrokeStyle(2, 0x15171c));
      c.add(
        this.add
          .image(-cx * 2 - cw, -18, 'sp', `${P.spr}_idle_0`)
          .setOrigin(0)
          .setCrop(cx, 0, cw, 18)
          .setScale(2),
      );
      return c;
    }
    const id = o.kind === 'heal' ? (o.amt > 100 ? 'izin' : 'simit') : o.id;
    return iconImage(this, id, x, y, 36, emoji);
  }
  /**
   * Sabah durumu ve dünkü twist'in etkisi HUD'un altında rozet (denetim 2026-11-30: etki yalnız 4 sn'lik bildirimde
   * görünüyordu). İyi etki yeşil, kötü kırmızı; dokununca tam açıklama bildirim olarak gelir.
   */
  private effectBadges() {
    const g = this.g;
    if (g.tut) return;
    const items: { label: string; eff: string; good: boolean }[] = [];
    const M = g.morn && g.morn !== 'sakin' ? MORN[g.morn] : undefined;
    if (M) items.push({ label: M.eff.split(':')[0], eff: M.eff, good: !!M.good });
    const N = g.mod ? NEXTFX[g.mod] : undefined;
    if (N) items.push({ label: N.split(':')[0], eff: N, good: GOOD_FX.has(g.mod!) });
    let x = 10;
    const y = this.hudBottom + 6;
    for (const it of items) {
      const t = this.add
        .text(x + 8, y + 4, it.label, {
          fontFamily: FONT_BODY,
          fontSize: '11px',
          fontStyle: '800',
          color: it.good ? COL.mint : '#ff8f9c',
        })
        .setDepth(2);
      const bg = this.add
        .rectangle(x, y, t.width + 16, t.height + 8, 0x0e0c16, 0.85)
        .setOrigin(0)
        .setStrokeStyle(1, it.good ? 0x2e8a5c : 0x8a2f3e)
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, -10, t.width + 16, t.height + 28),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        })
        .on('pointerup', () => g.banner(it.label.toLocaleUpperCase('tr'), it.eff));
      t.setDepth(bg.depth + 1);
      x += t.width + 22;
    }
  }
  private mood?: Phaser.GameObjects.Rectangle;
  private rideBar?: { fill: Phaser.GameObjects.Rectangle; w: number };
  /**
   * Yolculuk / eğitim: HUD'un altında hedefe (kapı, otopark bariyeri) ilerleme çubuğu (denetim 2026-11-30: kapıya
   * ne kadar kaldığı görünmüyordu).
   */
  private updateRide() {
    const T = this.g.tut;
    if (!T) return;
    if (!this.rideBar) {
      // sağda "Yolu geç" düğmesi var: çubuk ve etiketi onun soluna sığar
      const W = view(this).width,
        w = W - 190,
        y = this.hudBottom + 8;
      this.add.rectangle(20, y, w, 8, 0x0e0c16, 0.9).setOrigin(0).setStrokeStyle(1, 0x4a4262);
      const fill = this.add.rectangle(21, y + 1, 0, 6, COL.postitN).setOrigin(0);
      this.add
        .text(20 + w + 6, y - 3, T.kind === 'traffic' ? 'BARİYER' : 'KAPI', {
          fontFamily: FONT_BODY,
          fontSize: '10px',
          fontStyle: '800',
          color: COL.postit,
        })
        .setOrigin(0, 0);
      this.rideBar = { fill, w: w - 2 };
    }
    const k = Phaser.Math.Clamp(this.g.p.x / T.door, 0, 1);
    this.rideBar.fill.width = Math.round(this.rideBar.w * k);
  }
  /**
   * Saat tonu: 09:00–10:30 serin sabah (mavi, sönerek), öğle nötr (floresan), 16:30'dan 18:00'e turuncu akşam;
   * boss varken hafif kırmızı. Yolculuk ve eğitimde sabah tonu sabit.
   */
  private updateMood() {
    const m = this.mood;
    if (!m) return;
    const t = this.g.tutorial ? 0 : this.g.t / 900, // 0 = 09:00, 1 = 18:00
      boss = this.g.bosses.some((b) => !b.dead && !b.seg);
    let col = 0x4d65b4,
      a = 0;
    if (t < 0.17) a = 0.12 * (1 - t / 0.17);
    else if (t > 0.83) {
      col = 0xff8a3c;
      a = 0.13 * Math.min(1, (t - 0.83) / 0.17);
    }
    if (boss && a < 0.06) {
      col = 0xff3b4e;
      a = 0.06;
    }
    // ağır çekim (boss girişi, evrim töreni; ileride ulti): soğuk mavi-gri renk dili (Ar-Ge T2 kart 6)
    if (this.g.slowmo > 0) {
      col = 0x7d93b8;
      a = Math.max(a, 0.2 * Math.min(1, this.g.slowmo / 0.15));
    } else if (this.g.ultiSlowOn()) {
      // Pınar'ın ultisi (zaman yavaşlar): aynı soğuk renk dili
      col = 0x7d93b8;
      a = Math.max(a, 0.2 * Math.min(1, this.g.ultiBar!.active / 0.3));
    }
    m.setFillStyle(col, a);
  }
  /**
   * Kart başlığı: ad solda, durum rozetleri sağ üstte (YENİ / SV n / ÖZEL · SV n/m / EVRİM / ⤴ EVRİM).
   * Cenk 2026-11-30: "YENİ kelimesi karışıyor, rozet gibi ver". Ad rozetlere çarpmasın diye küçülür.
   */
  /**
   * Kart açıklaması: sağda `STAMP_COL` px damga sütunu boş kalır (ONAY damgası metni örtmesin). Dar sarmada iki
   * satıra sığmazsa yazı küçülür (en az 11,5 px); yine sığmazsa eski geniş sarma (damga opak, üstüne biner).
   */
  private cardDesc(desc: string, cw: number) {
    const base = Access.big ? 15 : 13.5,
      room = 38, // y 0 → kart alt kenarı 42 − 4 px pay
      t = this.add.text(-cw / 2 + 62, 0, desc, {
        fontFamily: FONT_BODY,
        fontSize: `${base}px`,
        color: COL.paperInk,
        wordWrap: { width: cw - STAMP_COL },
      });
    for (let f = base - 0.5; t.height > room && f >= 11.5; f -= 0.5) t.setFontSize(`${f}px`);
    if (t.height > room) t.setFontSize(`${base}px`).setWordWrapWidth(cw - 76);
    return t;
  }
  /**
   * Sayılı kart gövdesi (R2.1 + R7): tek satır açıklama, altında koyu sayı çipi (yeşil; ok + rakam, yalnız renk
   * değil), silah/evrimde altta departman etiketi şeridi (4 px, etiket renkleri) + sağ altta etiket adları yazıyla.
   * Sayısı ve etiketi olmayan kartta (özel hak, iyileştirme) eski iki satırlık açıklama.
   */
  private cardBody(o: Option, desc: string, cw: number, angle: number): Phaser.GameObjects.GameObject[] {
    const parts = numParts(o, this.g.w),
      tags = o.kind === 'w' || o.kind === 'evo' ? tagsOf(o.id) : [];
    if (!parts.length && !tags.length) return [this.cardDesc(desc, cw)];
    const out: Phaser.GameObjects.GameObject[] = [],
      x0 = -cw / 2 + 62,
      ink = COL.paperInk;
    // açıklama: tek satır; sığmazsa 11,5 px'e iner, yine sığmazsa "…" ile biter (sayı satırı yaşar)
    const base = Access.big ? 15 : 13,
      dw = cw - STAMP_COL,
      d = this.add
        .text(x0, 6, desc, { fontFamily: FONT_BODY, fontSize: `${base}px`, color: ink })
        .setOrigin(0, 0.5);
    for (let f = base - 0.5; d.width > dw && f >= 11.5; f -= 0.5) d.setFontSize(`${f}px`);
    if (d.width > dw) {
      let t = desc;
      while (t.length > 1 && d.setText(t.trimEnd() + '…').width > dw) t = t.slice(0, -1);
    }
    out.push(d);
    // etiket şeridi + adları (önce: çipin genişliği kalan yere göre)
    let tagLeft = cw / 2 - 8;
    if (tags.length) {
      const g = this.add.graphics().setAngle(angle),
        seg = cw / tags.length;
      tags.forEach((t, i) =>
        g.fillStyle(parseInt(TAGS[t].color.slice(1), 16), 1).fillRect(-cw / 2 + i * seg, 38, seg, 4),
      );
      out.push(g);
      let right = cw / 2 - 10;
      for (const t of [...tags].reverse()) {
        const tx = this.add
          .text(right, 26, TAGS[t].name, {
            fontFamily: FONT_BODY,
            fontSize: '10px',
            fontStyle: '800',
            color: ink,
          })
          .setOrigin(1, 0.5);
        const sq = this.add
          .rectangle(right - tx.width - 4, 26, 8, 8, parseInt(TAGS[t].color.slice(1), 16))
          .setOrigin(1, 0.5)
          .setStrokeStyle(1, 0x15171c);
        out.push(sq, tx);
        right -= tx.width + 4 + 8 + 8;
      }
      tagLeft = right;
    }
    // sayı çipi: koyu #1b1724, 20 px, yeşil #5be0a3; sığmayan parça sondan düşer, ilki kalır (gerekirse küçülür)
    if (parts.length) {
      const maxW = Math.min(cw - 152, tagLeft - x0 - 6) - 16,
        t = this.add
          .text(x0 + 8, 26, parts.join(' · '), {
            fontFamily: FONT_BODY,
            fontSize: '12.5px',
            fontStyle: '800',
            color: '#5be0a3',
          })
          .setOrigin(0, 0.5);
      for (let n = parts.length - 1; t.width > maxW && n >= 1; n--) t.setText(parts.slice(0, n).join(' · '));
      for (let f = 12; t.width > maxW && f >= 10; f -= 0.5) t.setFontSize(`${f}px`);
      out.push(this.add.rectangle(x0, 26, t.width + 16, 18, 0x1b1724).setOrigin(0, 0.5), t);
    }
    return out;
  }
  private cardHead(o: Option, info: { name: string; tag: string }, cw: number) {
    const tags: [string, string][] = [];
    if (o.kind === 'evo') tags.push(['EVRİM', '#ffa24d']);
    else if (o.kind === 'perk') tags.push([info.tag, '#f2a7ff']);
    else if (info.tag === 'YENİ') tags.push(['YENİ', '#5be0a3']);
    else if (info.tag) tags.push([info.tag, '#ffd84d']);
    // "evrime 1 adım" (R2.2): kartın tek turuncu rozeti; başlığa < 110 px kalırsa "⤴ 1 ADIM"
    const evo = this.evoHint(o);
    const build = (evoLabel: string) => {
      const list = evo ? [['⤴ ' + evoLabel, '#ffa24d'] as [string, string], ...tags] : tags,
        objs: Phaser.GameObjects.GameObject[] = [];
      let right = cw / 2 - 10;
      for (const [t, col] of [...list].reverse()) {
        const tx = this.add
          .text(right - 7, -27, t, { fontFamily: FONT_BODY, fontSize: '10px', fontStyle: '800', color: col })
          .setOrigin(1, 0.5)
          .setLetterSpacing(0.6);
        const bg = this.add.rectangle(right, -27, tx.width + 14, 18, 0x1b1724).setOrigin(1, 0.5);
        objs.push(bg, tx);
        right -= tx.width + 14 + 5;
      }
      return { objs, right };
    };
    let head = build('EVRİME 1 ADIM');
    if (evo && head.right - (-cw / 2 + 62) - 6 < 110) {
      head.objs.forEach((x) => x.destroy());
      head = build('1 ADIM');
    }
    const out: Phaser.GameObjects.GameObject[] = [...head.objs],
      right = head.right;
    const title = this.add.text(-cw / 2 + 62, -24, info.name.replace(/^EVRİM: /, ''), {
      fontFamily: FONT_BODY,
      fontSize: '17px',
      fontStyle: '800',
      color: COL.paperInk,
    });
    const room = right - (-cw / 2 + 62) - 6;
    for (let f = 16; title.width > room && f >= 12; f--) title.setFontSize(f);
    out.unshift(title);
    return out;
  }
  private cardInfo(o: Option): { icon: string; name: string; tag: string; desc: string; color: number } {
    if (o.kind === 'evo') {
      const v = EVOS.find((x) => x.to === o.id)!;
      return {
        icon: WD[o.id].icon,
        name: 'EVRİM: ' + WD[o.id].name,
        tag: 'ALTIN',
        desc: `${WD[v.w].name} + ${PD[v.p].name}: ${WD[o.id].desc[0]}`,
        color: 0xffa24d,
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
    if (o.kind === 'perk') {
      const d = PERKS[this.g.persona][o.id];
      return {
        icon: d.icon,
        name: d.name,
        tag: d.max > 1 ? `ÖZEL · SV ${o.lv + 1}/${d.max}` : 'ÖZEL',
        desc: d.desc[o.lv],
        color: 0xf2a7ff,
      };
    }
    return o.amt > 100
      ? { icon: '🏖️', name: 'Yıllık İzin', tag: '', desc: 'Canın tamamen dolar.', color: 0x5be0a3 }
      : { icon: '🥯', name: 'Simit Molası', tag: '', desc: '40 can yenilenir.', color: 0x5be0a3 };
  }
  /**
   * Evrak damgası (Sicil/İK dili): kırmızı mürekkep, çift çerçeve, eğik. Merkez orijinli Container döner.
   * Metin kalıp kelime (ONAY / ONAYLANDI: oyunda onay zinciri dili), yeni mizah satırı değil.
   */
  private stampMark(label: string, size: number, solid = false, angle = -12) {
    // solid: opak koyu kırmızı zemin + açık yazı (renkli kart üstünde okunur; UX denetimi 2026-12-01 #1)
    const ink = 0xd63a52,
      t = this.add
        .text(0, 0, label, {
          fontFamily: FONT_PIX,
          fontSize: `${size}px`,
          fontStyle: '700',
          color: solid ? '#f4f0e6' : '#d63a52',
          stroke: solid ? '#5a0a16' : '#f4f0e6',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setLetterSpacing(2),
      px = Math.round(size * 0.4),
      py = Math.round(size * 0.2),
      w = t.width + px * 2,
      h = t.height + py * 2,
      g = this.add.graphics();
    if (solid) g.fillStyle(0x8e1022, 1).fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(Math.max(2, Math.round(size / 9)), solid ? 0x5a0a16 : ink, 1).strokeRect(
      -w / 2,
      -h / 2,
      w,
      h,
    );
    g.lineStyle(1, solid ? 0xf4f0e6 : ink, solid ? 0.55 : 0.8).strokeRect(
      -w / 2 + 4,
      -h / 2 + 4,
      w - 8,
      h - 8,
    );
    return this.add.container(0, 0, [g, t]).setAngle(angle).setSize(w, h);
  }
  /** Evrim töreni: ekranın ortasına (kahraman) büyük damga çakılır, kısa kalır, söner. */
  private ceremonyStamp(label: string) {
    const { width: W, height: H } = view(this),
      m = this.stampMark(label, 34)
        .setPosition(W / 2, Math.round(H * 0.62)) // kahramanın altında: evrim repliği balonunu örtmesin
        .setDepth(4)
        .setAlpha(0)
        .setScale(2.6);
    this.tweens.add({
      targets: m,
      scale: 1,
      alpha: 1,
      duration: 140,
      ease: 'Quad.In',
      onComplete: () => {
        shakeCss(this.g.cameras.main, 120, 2);
        this.tweens.add({ targets: m, alpha: 0, delay: 750, duration: 280, onComplete: () => m.destroy() });
      },
    });
  }
  private showCards(opts: Option[]) {
    const { width: W, height: H } = view(this);
    this.cards?.destroy();
    const c = this.add.container(0, 0).setDepth(20);
    this.cards = c;
    c.add(this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.88).setOrigin(0).setInteractive());
    focusScope(this, c, undefined, true); // PC: oklar yalnız kartlarda gezer, ilk kart odaklı
    // başlık HUD şeridinin altında; unvan değiştiyse altında "Yeni unvan" satırı (kart açıkken bildirim görünmez)
    const ty = Math.max(H * 0.2, this.hudBottom + 44),
      newTitle = this.g.title !== this.shownTitle;
    this.shownTitle = this.g.title;
    c.add(
      this.add
        .text(W / 2, ty, opts[0]?.kind === 'evo' ? 'EVRİM!' : 'TERFİ!', {
          fontFamily: FONT_PIX,
          fontSize: '46px',
          color: COL.postit,
        })
        .setOrigin(0.5),
    );
    if (newTitle)
      c.add(
        this.add
          .text(W / 2, ty + 36, `Yeni unvan: ${this.g.title} · maaş aynı`, {
            fontFamily: FONT_BODY,
            fontSize: '14px',
            fontStyle: '700',
            color: PCOL[this.g.persona] ?? COL.ink,
          })
          .setOrigin(0.5),
      );
    // ilk terfi: tek seferlik ipucu (denetim 2026-11-30: TERFİ'nin ne işe yaradığı hiçbir yerde anlatılmıyordu)
    // overlay içinde doğan ilk-kez ipucu (R3.1): ekranda en çok 1 satır; ilk terfi önce, sonra ilk evrim adayı
    // (onaylı metin yoksa yok, bayrak yazılmaz: bir sonraki fırsata kalır)
    const tips = (Save.data.tips ??= []),
      terfiTip = !tips.includes('terfi'),
      evoTip =
        !terfiTip && !hintSeen(tips, 'evoCandidate') && opts.some((o) => this.evoHint(o))
          ? hintText('evoCandidate')
          : null,
      firstTip = terfiTip || !!evoTip;
    if (firstTip) {
      tips.push(terfiTip ? 'terfi' : flagOf('evoCandidate'));
      Save.write();
      c.add(
        this.add
          .text(
            W / 2,
            ty + (newTitle ? 62 : 36),
            evoTip ??
              'Ticket kapattıkça terfi alırsın. Birini seç:\nyeni silah, güçlendirme ya da sana özel bir hak.',
            {
              fontFamily: FONT_BODY,
              fontSize: '13px',
              fontStyle: '700',
              color: '#c9c1f5',
              align: 'center',
              lineSpacing: 3,
              wordWrap: { width: Math.min(360, W - 40) },
            },
          )
          .setOrigin(0.5, 0),
      );
    }
    const cw = Math.min(380, W - 32),
      y0 = Math.max(H * 0.33, ty + (newTitle ? 100 : 80) + (firstTip ? 44 : 0));
    // dokunma/hover: kart 1,3° eğilir + %2 büyür (tek kısa tween); seçilince "ONAY" damgası çakılır, sonra seçim
    // (Ar-Ge T2 kart 8). Evrim kartında damga dünyada (GameScene.evoCeremony "ONAYLANDI").
    const cardsC: Phaser.GameObjects.Container[] = [],
      lifts: ((on: boolean) => void)[] = [];
    let stamping = false;
    const pickCard = (i: number) => {
      const o = opts[i],
        card = cardsC[i];
      if (!o || !card || stamping || !c.active || !this.g.choosing) return;
      if (o.kind === 'evo') return this.g.choose(o);
      lifts.forEach((f, k) => f(k === i));
      stamping = true;
      // damga sağdaki boş sütuna (açıklama `cw − STAMP_COL`'da biter): metni örtmez; taşan açıklamada üstüne
      // biner ama opak olduğu için yine okunur
      const m = this.stampMark('ONAY', 16, true, -8),
        mw = m.width * Math.cos((8 * Math.PI) / 180) + m.height * Math.sin((8 * Math.PI) / 180);
      m.setPosition(Math.round(cw / 2 - 8 - mw / 2), 14)
        .setAlpha(0)
        .setScale(2.2);
      card.add(m);
      this.tweens.add({
        targets: m,
        scale: 1,
        alpha: 1,
        duration: 110,
        ease: 'Quad.In',
        onComplete: () => {
          Audio.sfx('stamp');
          Haptic.select();
          this.time.delayedCall(230, () => {
            if (c.active && this.g.choosing) this.g.choose(o);
          });
        },
      });
    };
    opts.forEach((o, i) => {
      const y = y0 + i * CARD_STEP;
      const info = this.cardInfo(o);
      const card = this.add.container(W / 2, y);
      const ang = (i % 2 ? 1 : -1) * 0.8,
        bg = this.add.rectangle(0, 0, cw, 84, info.color).setAngle(ang);
      if (o.kind === 'evo') bg.setStrokeStyle(3, 0xffffff);
      card.add([
        bg,
        this.cardIcon(o, -cw / 2 + 34, 0, info.icon),
        // PC: tuş numarası (dokunmatikte gizli)
        ...(this.sys.game.device.input.touch
          ? []
          : [
              this.add
                .text(-cw / 2 + 8, -38, `${i + 1}`, {
                  fontFamily: FONT_PIX,
                  fontSize: '12px',
                  color: '#f5f1ff',
                  backgroundColor: '#1b1724',
                  padding: { x: 4, y: 1 },
                })
                .setOrigin(0, 0),
            ]),
        ...this.cardHead(o, info, cw),
        ...this.cardBody(o, info.desc, cw, ang),
      ]);
      card.setAlpha(0).setY(y + 16);
      this.tweens.add({ targets: card, alpha: 1, y, duration: 260, delay: i * 60, ease: 'Back.Out' });
      let liftTw: Phaser.Tweens.Tween | undefined,
        lifted = false;
      const lift = (on: boolean) => {
        if (on === lifted || (stamping && !on)) return;
        lifted = on;
        liftTw?.stop();
        liftTw = this.tweens.add({
          targets: card,
          angle: on ? (i % 2 ? CARD_LIFT.angle : -CARD_LIFT.angle) : 0,
          scale: on ? CARD_LIFT.scale : 1,
          duration: 90,
          ease: 'Quad.Out',
        });
      };
      cardsC.push(card);
      lifts.push(lift);
      bg.setInteractive({ useHandCursor: true })
        .on('pointerover', () => lift(true))
        .on('pointerdown', () => lift(true))
        .on('pointerout', () => lift(false))
        .on('pointerup', () => pickCard(i));
      // PC: oklarla gez, Enter ile seç; odaklı kart eğilip öne çıkar
      focusable(this, bg, () => pickCard(i), {
        box: bg,
        onFocus: () => lifts.forEach((f, k) => f(k === i)),
      });
      c.add(card);
    });
    // PC: 1 / 2 / 3 ile kart seç
    const kb = this.input.keyboard;
    if (kb) {
      const pick = (e: KeyboardEvent) => {
        const i = '123'.indexOf(e.key);
        if (i >= 0 && opts[i] && c.active && !e.repeat) pickCard(i);
      };
      kb.on('keydown', pick);
      c.once('destroy', () => kb.off('keydown', pick));
    }
    // Özlük Hakları: Yeniden Değerlendir (run başına)
    if (this.g.rerolls > 0) {
      const rb = this.add
        .text(W / 2, y0 + opts.length * CARD_STEP - 30, `Yeniden değerlendir (${this.g.rerolls})`, {
          fontFamily: FONT_BODY,
          fontSize: '15px',
          fontStyle: '700',
          color: COL.ink,
          backgroundColor: '#00000088',
          padding: { x: 12, y: 8 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => !stamping && this.g.reroll());
      c.add(rb);
      focusable(this, rb, () => !stamping && this.g.reroll());
      // emoji yerine pixel ikon (ui/icons.ts reroll)
      c.add(iconImage(this, 'reroll', rb.x - rb.width / 2 - 14, rb.y, 18, ''));
    }
    // renk anahtarı (denetim: kart renkleri hiçbir yerde anlatılmıyordu)
    {
      const ly = y0 + opts.length * CARD_STEP - 30 + (this.g.rerolls > 0 ? 44 : 0),
        keys: [string, string][] = [
          ['silah', '#ffd84d'],
          ['pasif', '#8fb8ff'],
          ['özel', '#f2a7ff'],
          ['evrim', '#ffa24d'],
        ];
      const items = keys.map(([t, col]) =>
        this.add
          .text(0, ly, `■ ${t}`, { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '700', color: col })
          .setOrigin(0, 0.5),
      );
      const gap = 14,
        tw = items.reduce((a, t) => a + t.width, 0) + gap * (items.length - 1);
      let x = W / 2 - tw / 2;
      for (const t of items) {
        t.setX(x);
        x += t.width + gap;
      }
      c.add(items);
    }
  }
  /**
   * Sayarak artan rakam (Balatro hissi): 0'dan `to`'ya ~0,3–0,9 sn, sona doğru yavaşlar, bitince küçük zıplama.
   */
  private countUp(t: Phaser.GameObjects.Text, to: number, fmt: (n: number) => string, delay = 0) {
    if (to <= 0) return;
    const o = { v: 0 };
    t.setText(fmt(0));
    this.tweens.add({
      targets: o,
      v: to,
      delay,
      duration: Math.min(900, 300 + to * 4),
      ease: 'Cubic.Out',
      onUpdate: () => t.setText(fmt(Math.round(o.v))),
      onComplete: () => {
        t.setText(fmt(to));
        this.tweens.add({ targets: t, scale: 1.15, duration: 90, yoyo: true });
      },
    });
  }
  /** Mesai sonu: "MESAİ TUTANAĞI" ya da "FESİH BİLDİRİMİ" (prototipteki #over memo). */
  /**
   * Silah ve pasif envanteri: pixel ikon (×2) + seviye rozeti (evrim ★), satıra sığmazsa alt satıra.
   * Denetim 2026-11-30: emoji dizisi etiketsizdi ("📠★ ne demek?").
   */
  private kitGrid(x: number, inner: number) {
    const g = this.g,
      items: [string, string, string][] = [
        ...Object.entries(g.w).map(([id, lv]): [string, string, string] => [
          id,
          WD[id].icon,
          WD[id].evo ? '★' : `${lv}`,
        ]),
        ...Object.entries(g.pas).map(([id, lv]): [string, string, string] => [id, PD[id].icon, `${lv}`]),
      ],
      T = 42,
      per = Math.max(1, Math.floor(inner / T)),
      c = this.add.container(x, 0);
    items.forEach(([id, emoji, lv], i) => {
      const cx = (i % per) * T + 18,
        cy = Math.floor(i / per) * T + 18;
      c.add(this.add.rectangle(cx, cy, 38, 38, 0x29233a).setStrokeStyle(1, 0x4a4262));
      c.add(iconImage(this, id, cx, cy, 36, emoji));
      c.add(
        this.add
          .text(cx + 17, cy + 17, lv, {
            fontFamily: FONT_PIX,
            fontSize: '12px',
            color: lv === '★' ? '#ffa24d' : '#ffd84d',
            stroke: '#15171c',
            strokeThickness: 3,
          })
          .setOrigin(1, 1),
      );
    });
    c.setSize(inner, Math.ceil(items.length / per) * T);
    return c;
  }

  /**
   * Molada reçete satırları (R2.3): `[silah] + [eş pasif] → [sonuç]` + sağda "SV 2/4"; evrime en yakın üstte,
   * en çok `rows` satır, fazlası "+N daha". K1: sonuç keşfedilene kadar "?". Bilgi satırı: dokunulmaz, odaklanmaz.
   * Başlık onaylı metin gelene kadar nötr "EVRİMLER".
   */
  private recipeBlock(x: number, inner: number, rows: number) {
    const list = recipes(this.g.w, this.g.pas, Save.data);
    if (!list.length) return null;
    const c = this.add.container(x, 0),
      muted = '#6b6480',
      st = (sz: number, col = muted, w = '800') => ({
        fontFamily: FONT_BODY,
        fontSize: `${sz}px`,
        fontStyle: w,
        color: col,
      });
    c.add(this.add.text(0, 0, 'EVRİMLER', st(10)).setLetterSpacing(1));
    c.add(this.add.text(inner, 0, `evrim SV ${EVO_LV}`, st(10)).setOrigin(1, 0));
    let y = 16;
    for (const r of list.slice(0, rows)) {
      const ic = recipeIcons(this, 0, y + 18, r, 28);
      c.add(ic.objs);
      if (r.seen)
        c.add(
          this.add.text(ic.right + 8, y + 18, WD[r.to]?.name ?? r.to, st(12, COL.paperInk)).setOrigin(0, 0.5),
        );
      c.add(
        this.add
          .text(inner, y + 18, `SV ${Math.min(r.lv, EVO_LV)}/${EVO_LV}`, st(11, '#3c3650', '700'))
          .setOrigin(1, 0.5),
      );
      y += 36;
    }
    if (list.length > rows) {
      c.add(this.add.text(0, y + 2, `+${list.length - rows} reçete daha`, st(11, muted, '700')));
      y += 18;
    }
    c.setSize(inner, y);
    return c;
  }
  /** Mola ekranı — prototipteki #pause: "MOLA · saat", "Kahve molası", silahlar, Devam et / Ana menü (+ ses, titreşim). */
  /**
   * VHS "toplantı kaydı" (Katana Zero'nun VHS molasından; G4): tarama çizgileri, yanıp sönen ● KAYIT +
   * zaman damgası, sağ üstte II DURDU. Kap (container) yok edilince yanıp sönme de durur.
   */
  private vhs(c: Phaser.GameObjects.Container, W: number, H: number) {
    const key = 'fx_scan';
    if (!this.textures.exists(key)) {
      const cv = document.createElement('canvas');
      cv.width = 4;
      cv.height = 3;
      const g = cv.getContext('2d')!;
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.fillRect(0, 2, 4, 1);
      this.textures.addCanvas(key, cv);
    }
    const top = insets().top + 14;
    const st = { fontFamily: FONT_PIX, fontSize: '16px', color: '#f5f1ff' };
    const dot = this.add.circle(-W / 2 + 22, top + 9, 5, 0xff3b4e);
    const rec = this.add.text(-W / 2 + 34, top, 'KAYIT', { ...st, color: '#ff5d73' });
    const stamp = this.add
      .text(
        -W / 2 + 34,
        top + 22,
        `TOPLANTI KAYDI · ${this.g.tutorial ? this.morningClock() : clockStr(this.g.t)}`,
        {
          ...st,
          fontSize: '11px',
          color: '#a79fbd',
        },
      )
      .setLetterSpacing(1);
    const ps = this.add.text(W / 2 - 18, top, 'II DURDU', st).setOrigin(1, 0);
    const scan = this.add.tileSprite(-W / 2, 0, W, H, key).setOrigin(0);
    // üstte koyu şerit: arkadaki HUD yazıları VHS etiketleriyle karışmasın
    const bar = this.add.rectangle(-W / 2, 0, W, top + 44, 0x0b0910, 0.96).setOrigin(0);
    c.add([bar, scan, dot, rec, stamp, ps]);
    const ev = this.time.addEvent({ delay: 500, loop: true, callback: () => dot.setVisible(!dot.visible) });
    c.once('destroy', () => ev.remove());
  }
  private showPause() {
    const { width: W, height: H } = view(this),
      cw = Math.min(390, W - 24),
      left = -cw / 2 + 18,
      inner = cw - 36,
      ink = COL.paperInk;
    this.pauseBox?.destroy();
    const c = this.add.container(W / 2, 0).setDepth(30);
    this.pauseBox = c;
    c.add(
      this.add
        .rectangle(-W / 2, 0, W, H, 0x0e0c16, 0.86)
        .setOrigin(0)
        .setInteractive(),
    );
    this.vhs(c, W, H);
    const parts: (Phaser.GameObjects.Text | Phaser.GameObjects.Container)[] = [];
    let y = 18;
    const put = (o: Phaser.GameObjects.Text | Phaser.GameObjects.Container, gap = 6) => {
      o.setY(y);
      parts.push(o);
      y += o.height + gap;
    };
    put(
      this.add.text(left, 0, `MOLA · ${this.g.tutorial ? this.morningClock() : clockStr(this.g.t)}`, {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        fontStyle: '800',
        color: '#6b6480',
      }),
    );
    put(this.add.text(left, 0, 'Kahve molası', { fontFamily: FONT_PIX, fontSize: '26px', color: ink }), 8);
    put(
      this.add.text(left, 0, 'Oyun durdu. Zombiler de bekliyor; onlar da kahvelerini alıyor.', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        color: '#3c3650',
        wordWrap: { width: inner },
      }),
      12,
    );
    const today = this.todaySecs();
    if (today.length) {
      const tb = todayBlock(this, left, inner, today);
      tb.setSize(inner, tb.blockH);
      put(tb, 12);
    }
    // evrim reçeteleri (R2.3): taşınan silahlar; kısa ekranda satır azalır
    const rb = this.recipeBlock(left, inner, H >= 820 ? 4 : H >= 720 ? 3 : 2);
    if (rb) put(rb, 12);
    put(this.kitGrid(left, inner), 14);
    // ses aç/kapa + Ayarlar (ses düzeyleri, titreşim…; telefonda oyun içinden): iki pixel düğme, 44 px
    const half = (inner - 8) / 2,
      sesL = () => `Ses: ${Audio.muted ? 'kapalı' : 'açık'}`;
    const ses: Phaser.GameObjects.Container = button(
        this,
        -half / 2 - 4,
        22,
        half,
        44,
        sesL(),
        () => {
          Audio.muted = !Audio.muted;
          (ses.getData('relabel') as (s: string) => void)(sesL());
        },
        false,
        'ses',
      ),
      // titreşim, ses düzeyleri, sarsıntı, yazı, pil: mola içinden Ayarlar paneli
      tit: Phaser.GameObjects.Container = button(
        this,
        half / 2 + 4,
        22,
        half,
        44,
        'Ayarlar',
        () => {
          const { width: VW, height: VH } = view(this);
          openSettings(
            this,
            VW,
            VH,
            [
              ...soundRows(),
              {
                tab: 'Erişim',
                label: 'Büyük yazı',
                hint: 'balonlar, kartlar, ara sahneler',
                on: () => Access.big,
                onTap: () => (Access.big = !Access.big),
              },
              {
                tab: 'Erişim',
                label: 'Ekran sarsıntısı',
                on: () => Access.shake,
                onTap: () => (Access.shake = !Access.shake),
              },
              perfRow(this, 'Erişim'),
              ultiAutoRow('Erişim'),
            ],
            ['Ses', 'Erişim'],
          );
        },
        false,
        'gear',
      );
    const toggles = this.add.container(0, y, [ses, tit]).setSize(inner, 44);
    parts.push(toggles);
    y += 54;
    const bh = y + 120,
      top = Math.max(12 + insets().top, (H - bh) / 2);
    c.add(frame(this, 0, top + bh / 2, cw, bh, 'paper')); // pixel kâğıt (ui/frames.ts)
    for (const o of parts) o.setY(o.y + top);
    c.add(parts);
    const devam = button(this, 0, top + bh - 96, inner, 48, 'DEVAM ET', () => this.g.resume());
    c.add(devam);
    focusScope(this, c, devam);
    const menu = button(this, 0, top + bh - 40, inner, 40, 'Ana menü', () => toTitle(this), false);
    c.add(menu);
  }

  private showOver(r: OverMsg) {
    const { width: W, height: H } = view(this),
      cw = Math.min(390, W - 24),
      left = -cw / 2 + 18,
      inner = cw - 36,
      g = this.g;
    // kaza koruması (R4.1): düğmeler 450 ms soluk (%60) ve pasif; ölürken panik dokunuşu yeni mesai başlatmasın
    let armed = false;
    const guard = (fn: () => void) => () => {
      if (armed) fn();
    };
    const arm = (root: Phaser.GameObjects.Container, first: Phaser.GameObjects.Container) => {
      const btns = root.list.slice(-2) as Phaser.GameObjects.Container[];
      btns.forEach((b) => b.setAlpha(0.6));
      this.time.delayedCall(450, () => {
        armed = true;
        btns.forEach((b) => b.active && b.setAlpha(1));
      });
      focusScope(this, root, first, true); // PC: odak birincilde, Enter/Space = birincil, Tab/oklar ikincile
    };
    const c = this.add.container(W / 2, 0).setDepth(30);
    c.add(
      this.add
        .rectangle(-W / 2, 0, W, H, 0x0e0c16, 0.86)
        .setOrigin(0)
        .setInteractive(),
    );
    const ink = COL.paperInk,
      parts: Phaser.GameObjects.GameObject[] = [];
    let y = 18;
    const put = <T extends Phaser.GameObjects.Text | Phaser.GameObjects.Container>(o: T, gap = 6) => {
      o.setY(y);
      parts.push(o);
      y += o.height + gap;
      return o;
    };
    put(
      this.add.text(left, 0, r.win ? 'MESAİ TUTANAĞI · 18:00' : 'FESİH BİLDİRİMİ', {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        fontStyle: '800',
        color: '#6b6480',
      }),
    );
    put(
      this.add.text(left, 0, r.win ? 'Mesai bitti!' : 'Yaka paça uğurlandınız', {
        fontFamily: FONT_PIX,
        fontSize: '26px',
        color: ink,
        wordWrap: { width: inner - 90 },
      }),
      8,
    );
    put(
      this.add.text(left, 0, r.text, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        color: '#3c3650',
        lineSpacing: 2,
        wordWrap: { width: inner },
      }),
      12,
    );
    // istatistikler: çıkış saati · seviye · etkisiz · en iyi
    // kazanınca "en iyi çıkış saati" anlamsızdı (hep 18:00): rekor ticket gösterilir (denetim 2026-11-30)
    const stats: [string, string][] = [
      ['Çıkış saati', clockStr(g.t)],
      ['Seviye', String(g.p.level)],
      ['Ticket', String(g.p.kills)],
      r.win
        ? ['Rekor ticket', String(Math.max(Save.data.bestKills ?? 0, g.p.kills))]
        : ['En iyi', clockStr(r.best)],
    ];
    const sw = inner / 4;
    stats.forEach(([k, v], i) => {
      const val = this.add.text(left + i * sw, y + 13, v, {
        fontFamily: FONT_PIX,
        fontSize: '17px',
        color: ink,
      });
      parts.push(
        this.add.text(left + i * sw, y, k, { fontFamily: FONT_BODY, fontSize: '10px', color: '#6b6480' }),
        val,
      );
      if (k === 'Ticket') this.countUp(val, g.p.kills, (n) => String(n), 250);
    });
    y += 44;
    // prim
    parts.push(this.add.text(left, y, 'Prim', { fontFamily: FONT_BODY, fontSize: '12px', color: '#6b6480' }));
    const payT = this.add
      .text(left + inner, y - 4, `+₺${r.pay.total}`, {
        fontFamily: FONT_PIX,
        fontSize: '22px',
        color: '#1f8a4c',
      })
      .setOrigin(1, 0);
    parts.push(payT);
    this.countUp(payT, r.pay.total, (n) => `+₺${n}`, 650);
    y += 22;
    if (r.pay.why.length)
      put(
        this.add.text(left, 0, `${r.pay.why.join(' · ')} (×${r.pay.mult})`, {
          fontFamily: FONT_BODY,
          fontSize: '11px',
          fontStyle: 'italic',
          color: '#a0642a',
        }),
        4,
      );
    put(
      this.add.text(left, 0, `Kasa: ₺${Save.data.gold.toLocaleString('tr')}`, {
        fontFamily: FONT_PIX, // ₺ ve rakamlar Tiny5 (main.ts "OF Rakam")
        fontSize: '13px',
        fontStyle: '700',
        color: ink,
      }),
      10,
    );
    // kit
    put(this.kitGrid(left, inner), 14);
    // sonraki hedef (R4.1): tek hedef, nötr veri satırı (ad + sayı); kaynak sırası systems/goals.ts nextGoal
    if (!r.finale) {
      const goal = nextGoal(Save.data, { persona: g.persona, w: g.w, pas: g.pas, kills: g.p.kills });
      parts.push(this.add.rectangle(left, y, inner, 1, 0xcfc6ae).setOrigin(0));
      y += 8;
      put(
        this.add
          .text(left, 0, 'HEDEF', {
            fontFamily: FONT_BODY,
            fontSize: '10px',
            fontStyle: '800',
            color: '#6b6480',
          })
          .setLetterSpacing(1),
        3,
      );
      const gl = put(
        this.add.text(left, 0, goal.label, {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: ink,
          wordWrap: { width: inner },
          maxLines: 2,
        }),
        6,
      );
      gl.setName('goal'); // test: tutanak hedef satırı
      const cnt = this.add
          .text(left + inner, y + 4, goal.count, {
            fontFamily: FONT_BODY,
            fontSize: '11px',
            fontStyle: '800',
            color: '#6b6480',
          })
          .setOrigin(1, 0.5),
        bw = inner - cnt.width - 10;
      parts.push(
        this.add.rectangle(left, y, bw, 8, 0xd9d0ba).setOrigin(0),
        this.add
          .rectangle(
            left,
            y,
            Math.max(2, (bw * Math.min(goal.have, goal.need)) / Math.max(1, goal.need)),
            8,
            goal.kind === 'evo' ? 0xffa24d : 0x3a66d6,
          )
          .setOrigin(0),
        cnt,
      );
      y += 16;
    }
    const bh = y + 132;
    const top = Math.max(12 + insets().top, (H - bh) / 2);
    const paper = frame(this, 0, top + bh / 2, cw, bh, 'paper'); // pixel kâğıt (ui/frames.ts)
    // damga
    const stamp = this.add
      .text(cw / 2 - 18, top + 40, r.win ? 'ONAYLANDI' : 'REDDEDİLDİ', {
        fontFamily: FONT_PIX,
        fontSize: '15px',
        color: r.win ? '#1f8a4c' : '#d63a52',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(1, 0.5)
      .setAngle(-12);
    const sb = stamp.getBounds();
    const stampBox = this.add
      .rectangle(stamp.x - sb.width / 2, stamp.y, sb.width + 4, sb.height + 2)
      .setStrokeStyle(2, r.win ? 0x1f8a4c : 0xd63a52)
      .setAngle(-12);
    c.add([paper, stampBox, stamp]);
    for (const o of parts) (o as Phaser.GameObjects.Text).setY((o as Phaser.GameObjects.Text).y + top);
    c.add(parts);
    if (r.finale) {
      // final (3. hafta Cuma): kal → kısa panel → hafta sonu → Hafta 4; istifa → karaktere özel kapanış → son
      const choose = (k: 'kal' | 'istifa') => {
        Save.data.finale = k;
        Save.write();
        this.scene.stop('Game');
        this.scene.start('Cut', {
          list: k === 'kal' ? [FINAL.kal] : [FINAL.istifa[g.persona] ?? FINAL.istifa.pinar, FINAL.credits],
          persona: g.persona,
          next:
            k === 'kal'
              ? { scene: 'Shop', data: { weekend: true, persona: g.persona } }
              : { scene: 'Title', data: {} },
        });
      };
      const kal = button(
        this,
        0,
        top + bh - 98,
        inner,
        52,
        'KAL · HAFTA 4',
        guard(() => choose('kal')),
      );
      c.add([
        kal,
        button(
          this,
          0,
          top + bh - 38,
          inner,
          44,
          'İSTİFA ET',
          guard(() => choose('istifa')),
          false,
        ),
      ]);
      arm(c, kal);
    } else {
      // birincil 52 px (R4.1, K11): kayıpta "AYNI GÜN TEKRAR" (Cenk kararı), kazançta ertesi sabah / hafta sonu
      const again = r.weekEnd ? 'HAFTA SONU' : r.win ? 'ERTESİ SABAH' : 'AYNI GÜN TEKRAR';
      const main = button(
        this,
        0,
        top + bh - 98,
        inner,
        52,
        again,
        guard(() => {
          if (r.weekEnd) {
            this.scene.stop('Game');
            this.scene.start('Shop', { weekend: true, persona: g.persona });
          } else goMorning(this, g.persona);
        }),
        true,
        r.win ? undefined : 'reroll',
      );
      // kâğıt üstünde ikincil düğme: koyu pixel çerçeve, açık yazı (44 px dokunma hedefi)
      const menu = guard(() => toTitle(this));
      c.add([main, button(this, 0, top + bh - 38, inner, 44, 'Ana menü', menu, false)]);
      onBack(this, menu); // PC: Esc = Ana menü
      arm(c, main);
    }
  }
}
