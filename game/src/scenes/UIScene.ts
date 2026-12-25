import { FORM as BEYAN, formPayRows } from '../systems/form';
import { resumeHour } from '../systems/resume-fx';
import { RESUME_TEXT, leaveConfirm, type ResumeProbe } from '../ui/resume-panel';
import type { IvFormFx } from '../systems/interview-result';
import Phaser from 'phaser';
import { banDesc, runEvo } from '../systems/mode-ban';
import { pasSv, tierDesc, tierDmg } from '../systems/tiers';
import { leadTag } from '../systems/boss-lead-fx';
import { DPR, uiCamera, uiK, view, shakeCss } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { envText, cardEvoHint } from '../systems/evo-zarf';
import { zarfLine, type ZarfShow } from '../systems/evo-zarf-fx';
/** G/D: iki damga (zarf kaşesi, ONAYLANDI, terfi ritüeli mührü) arası en az bu kadar (CEO 2026-12-18) */
const STAMP_GAP_MS = 1500;
/** Zarf kaşesi zaman çizelgesi (ms): zarf belirir → kaşe iner → bekler → söner (toplam ~1,3 sn, D: 1–1,5 sn) */
const ZARF_MS = { env: 120, slam: 140, fadeAt: 1000, fade: 300 } as const;
import { Audio } from '../systems/audio';
import { Sound } from '../systems/sound';
import { Crash } from '../systems/crash';
import { uiInsets as insets } from '../platform/screen';
import { ScrollArea } from '../ui/scroll-area';
import { RESULT_FOOT, resultFit } from '../ui/result-fit';
import {
  bossHex,
  ED,
  FAZ2,
  FINAL,
  GRADE,
  MORN,
  NEXTFX,
  PD,
  PERKS,
  PERSONA,
  TRADE,
  WD,
  clockStr,
  rideOf,
  type TagId,
} from '../data';
import { ultiDesc, ultiText } from '../systems/ulti';
import { Save } from '../systems/save';
import { CH } from '../systems/choices';
import { agendaOf, curseOf, effParts } from '../systems/agenda';
import type { BannerMsg, Enemy, GameScene } from './GameScene';
import type { Pay } from '../systems/meta';
import type { AchDef, Twist } from '../data';
import { Flow } from '../systems/flow-director';
import { shiftNext } from '../systems/hub-room';
import { END_LABEL, chooseEnd, trueEndOf, type EndKind } from '../systems/story-arc';
import { STORY_FOOT, lockLook, lockNudge, storyFoot } from '../ui/story-end-ui';
import {
  EVO_LV,
  bannable,
  evoHint,
  pendingMod,
  type CardOption,
  type ModOption,
} from '../systems/progression';
import { f2Loadout } from '../systems/faz2-fx';
import { f2CardText, isTrade } from '../systems/faz2';
import { faz3On } from '../systems/faz3';
import { deptHolders } from '../ui/faz2-card';
import { iconImage } from '../ui/icons';
import { dmgStr, shareStr, type KarneReport } from '../systems/karne-report';
import { RichText } from '../ui/rich-text';
import { mulText } from '../systems/num-fmt';
import { FLOAT_PX, numFontPx } from '../systems/vfx';
import {
  ASC,
  BUBBLE_RANK,
  PIX_EM,
  TAG_ICON_W,
  TAG_INK,
  artBase,
  artPx,
  bubbleBox,
  bubbleTone,
  LINE_PITCH,
  fitArt,
  noLigature,
  paintBubble,
  paintPlate,
  paintTag,
  plateBox,
  speakerScreen,
  plateName,
  popOffset,
  revealCount,
  tagWidth,
  tailH,
  type Cell,
} from '../ui/bubble-art';
import { hasMarkup } from '../systems/markup';
import { BUBBLE_MAX_FRAC, KEEP_R, placeBubble, splitTwo } from '../ui/bubble-place';
import { entrancesAhead, WARM_AHEAD } from '../systems/entrance-plan';
import { dropEntrances, warmEntrance } from '../art/boss-entrances';
import { buildVsIntro } from '../ui/vs-intro';
import { frame, vignetteTexture } from '../ui/frames';
import { BTN_DROP, BTN_SINK, CARD_DROP, KIT, num } from '../ui/kit-ink';
import { bar, desk, panel, stampImg, stampKey, tag, tile } from '../ui/kit-parts';
import { causeRow, dossier, earnBox, iconCell, leaf, nextRow, verdict } from '../ui/kit-sheet';
import { focusScope, focusable, onBack } from '../ui/keys';
import {
  F2_HINT_IDS,
  HintQueue,
  f2Hint,
  faz1Text,
  flagOf,
  hintSeen,
  hintText,
  type F2HintId,
  type HintId,
} from '../systems/hints';
import { introTips } from '../systems/intro-tips';
import { goalCtxOf, goalsOn, gt, lockedBInfo, nextGoal, recipes } from '../systems/goals';
import { F3_GOALS, pasDescK, SURVIVOR } from '../data';
import { doneRow, lockedStrip, tipBalloon } from '../ui/goals-ui';
import { karneAchBand } from '../ui/ach-ui';
import { karneCompact } from '../ui/karne-compact';
import { achTitle, at as achAt } from '../systems/achievements';
import { TAGS, tagsOf } from '../systems/tags';
import { recipeIcons } from '../ui/recipe-row';
import { STAMP_DROP, STAMP_MS, TapPick } from '../ui/tap-pick';
import {
  BRANCH_COL,
  FORM_ROW_MIN,
  NOTE_RED,
  STRIP_SOFT,
  cardFace,
  cardKindOf,
  detailBody,
  formRow,
  type FaceIn,
  type FormIn,
} from '../ui/choice-card';
import {
  FORM,
  PARAF_POOLS,
  ROW_GROW,
  cornerDue,
  fill,
  pickLine,
  rowGrow,
  rowPrefix,
  schemaBoxes,
  schemaView,
  sheetPlace,
  sheetWidth,
  stepText,
  titleStep,
  type PoolId,
} from '../systems/promo-sheet';
import { drawSchema } from '../ui/promo-schema';
import { playRitual, type Ritual } from '../ui/promo-ritual';
import { layerRng } from '../systems/gen';
import type { Rng } from '../systems/rng';
import { deltaRows, deptProgress, ortakOf, rarityOf, shortText } from '../systems/card-model';
import { KITS, isImza, statLine } from '../systems/kits';
import { avatarBg, bustImage } from '../ui/bust-face';
import { heroBody } from '../art/hero-look';
import { warmFigure } from '../ui/hero-figure';
import { BAND_GAP, ID_AVATAR, SKIP_H, bandStack, hpBlock, ultiLabel } from '../ui/hud-v2';
import { hushed } from '../systems/boss-hush';
import { buildSurvHud, survSlotW } from '../ui/survival-hud';
import { survView } from '../systems/survival';
import { GOOD_FX, chipLead, chipName, chipRows, chipTone, chipsOf, type Chip } from '../ui/effect-chips';

/** Boss giriş kartı olayı (`bosses.ts spawnBoss`); `mod` Faz 2 R13 gündem maddesi (onaylı ad + satır) */
interface BossIntroMsg {
  type: string;
  name: string;
  time: string;
  quote: string;
  mod?: { name: string; line: string } | null;
  /** kahramanın boss sözüne cevabı (systems/bosses.ts bossIntro; kartta ikinci balon). Yoksa yalnız boss sözü. */
  reply?: string | null;
  /** aynı boss'la 2. karşılaşmadan sonra kısa VS (≤ 1 sn, yalnız boss satırı; systems/encounter.ts vsShort) */
  short?: boolean;
}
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
  /** Hikâye dilimi finali (F4E): Kal / kilitli İstifa + gerçek son şartları */
  storyEnd?: boolean;
  /** Faz 3 R16: bu run'da biten hedefler (madde kapalıyken boş) */
  goals?: string[];
  /** Faz 3 R21: Günün Vakası sonucu (yalnız Vaka koşusunda; ayrı tutanak `ui/daily-ui.ts`) */
  daily?: DailyOverMsg;
  /** ADR 0022 Survivor Mülakat Günü: tutanak "Aday Değerlendirme Formu", gizli son paneli */
  /** `hint`: G karne ipucu (onaylı `envelope.json hint`, {a}/{b} dolu); yoksa satır yok */
  iv?: {
    done: boolean;
    hidden: boolean;
    badgeNew: boolean;
    endure: number;
    idle: number;
    hint?: string | null;
    /** Aday Beyan Formu sonucu (interview-result.ts IvFormFx); kuralsız modda yok */
    form?: IvFormFx | null;
  };
  /** Survivor 2 karne başarım bandı (en çok ACH.max; fazlası Sicil'de) */
  ach?: { shown: AchDef[]; more: number };
  /** E: karne rapor satırları (mod verisi `karne`, systems/karne-report.ts); null/yok = satır yok */
  report?: KarneReport | null;
}
import { HERO_COL } from '../ui/heroArt';
import { COL, FONT_BODY, FONT_PIX, FONT_VHS, button } from '../ui/theme';
import { BossBar } from '../ui/boss-bar';
import { pickBossTarget } from '../systems/boss-target';
import { WaveWarnView } from '../ui/wave-warn';
import type { Rect, WarnOut } from '../ui/wave-warn-place';
import { wavesWarnings, type WarnSrc } from '../systems/waves-fx';
import { venueHud } from '../systems/venue';
import { ivWarnings } from '../systems/interview-fx';
import { ivCard, ivHidden } from '../ui/interview-ui';
import { HoverTips, type TipText } from '../ui/hover-tip';
import { MID_SIDE, ROW_NAME_MAX, playZones } from '../ui/play-zones';
import {
  MARK_W,
  TONE,
  curseDot,
  noteIcon,
  todayBlock,
  toneMark,
  type Tone,
  type TodaySec,
} from '../ui/agenda-art';
import { Access, MIN_READ_PX, readPx, clockPx, hudPixPx } from '../ui/access';
import { openSettings } from '../ui/settings-panel';
import { controlRows } from '../ui/control-settings';
import { Controls, keyLabel } from '../systems/controls';
import {
  perfRow,
  screenRows,
  shakeRow,
  bigTextRow,
  bubbleRow,
  soundRows,
  ultiAutoRow,
  ultiSideRow,
  visualRows,
  speedRow,
} from '../ui/title-settings';
import { keyHintsShown } from '../ui/key-hint-pref';
import { ultiPlace, type UltiSide } from '../ui/ulti-place';
import { keyCap, keyHints, type KeyItem } from '../ui/key-hints';
import { CARD_KEYS, cardKey } from '../ui/card-keys';
import { installCursorHide } from '../ui/cursor';
import { layout, needsRebuild } from '../platform/layout-host';
import { ultiIcon } from '../ui/ulti-art';
import { UltiReady, ultiButtonLook } from '../ui/ulti-ready';
import { UltiFace } from '../ui/ulti-face';
import { ULTI_CYAN, ULTI_FILL, UltiReadyView, reducedMotion } from '../ui/ulti-ready-view';
import { installOt, otClock } from '../ui/overtime-ui';
import { installDark } from '../ui/dark-ui';
import { JoyPad } from '../ui/joy-pad';
import { HudJuice } from '../ui/hud-juice-view';
import { lvlPlan } from '../ui/hud-juice';
import {
  NOTICE_ACCENT,
  NOTICE_ANIM_MS,
  NOTICE_DANGER_MS,
  NOTICE_FRESH_MS,
  NOTICE_GAP,
  CHIP_LINE_GAP,
  NOTICE_HERO_MS,
  NOTICE_INK,
  NOTICE_SYS,
  NOTICE_LAYERS,
  NOTICE_PAD,
  NOTICE_RISE_MS,
  NOTICE_SLIDE,
  NOTICE_STACK_MS,
  NoticeQueue,
  noticeStacks,
  stackLook,
  noticeBox,
  noticeHeroY,
  noticeMs,
  noticeY,
  pickNoticeFont,
  type NoticeBox,
} from '../ui/notice-strip';
import { dailyOver, type DailyOverMsg } from '../ui/daily-ui';
import { spriteFrame } from '../ui/portrait';
import { LOOT_TEX } from '../art/loot-art';
import { fetchLeft } from '../systems/venue-fetch';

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

/** mola / tutanak panel genişliği (docs/ux/layout-system.md §6.3): telefon min(W − 2m, 440), PC en çok 480 */
const panelW = () => {
  const L = layout.current;
  return L.column(L.profile === 'DESKTOP' ? 480 : 440).w;
};
/** üst HUD şeridinin varsayılan yüksekliği (CSS px, çentik hariç); gerçek değer `ui/layout.ts` (STRIP_H 112 / 96). */
/** mola Ayarlar sekmeleri (T34B: Kontrol) */
/** WASD sırasıyla hareket eylemleri (HUD ipucu) */
const MOVE_ACTS = ['up', 'left', 'down', 'right'] as const;
const SETTINGS_TABS = ['Ses', 'Kontrol', 'Erişim', 'Ekran'];
const HUD_H = 96;
/** arayüz v3 HUD: can kırmızısı, terfi çubuğunun mor yuvası, bildirim şeridinin kontur + gölge payı */
const HP_C = 0xf0344c,
  WELL = '#5a53a0',
  NOTICE_EDGE = 7;
/**
 * Balonda {fade} parçasının alfası (koyu mürekkep). 0,55 yeşil kahraman balonunda 3,0:1 kalıyordu; 0,75 ile
 * yeşil 5,0 · sarı 6,5 · kâğıt 7,4:1 (≥ 4,5:1). Ara sahne (koyu zemin, açık yazı) kendi varsayılanında.
 */
const BUBBLE_FADE_A = 0.75;
/** Bedo'nun "ÖĞRENDİ" etiketi son bağışık vuruştan bu kadar sn görünür (FB5) */
const LEARN_TAG_S = 0.6;
/** ekran dışı okun mesafesi: 8 birim = 1 m */
const meters = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 8);
/** F6I bilgi balonu dayanağı: nesnenin sahnedeki kutusu (kapların içindekiler dahil; mantıksal px) */
const boundsOf = (o: Phaser.GameObjects.GameObject) => {
  const b = (o as unknown as Phaser.GameObjects.Components.GetBounds).getBounds();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
};
/** F6I: ilk konum yuvadan bu kadar aşağıda değilse yok (kart zaten okunur yerde) */
const HERO_MIN_DY = 12;
/** Bildirim bandının ekranda kalma süresi (ms): normal / fazla mesai (UX 2026-12-02 P2-3: 2 sn). */
const BANNER_OT_MS = 2000,
  /** Bedo sistem satırı (R22, ui/dark-ui.ts) */
  SYS_MS = 3600;
/** şerit kartı: bant (BannerMsg) ya da Bedo sistem satırı (`sys`: VT323, camgöbeği; saat yok) */
type NoticeItem = BannerMsg & { sys?: boolean };
/** Fazla mesai iş yükü çubuğunun yüksekliği + boşluk (CSS px; ui/overtime-ui.ts `installOt`, hudY + 4 … + 18). */
const OT_BAR_H = 22;
/** kart katmanının kapanış sönmesi (ms) */
const CARDS_OUT = 120;
/** kartların açılışta saydamdan gelişi (ms; konum/boyut animasyonu yok, docs/ux/layout-system.md §5) */
const CARDS_IN = 120;
/** kritik hasar sayısının rengi (GameScene.hit): yanıp sönen kritik stili yalnız bunda */
const CRIT_COL = '#ffd84d';
/** Faz 2 onay kancası (`?faz2` yerel test) için adres sorgusu */
const search = () => (typeof location !== 'undefined' ? location.search : '');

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
  /** hayatta kalma aracı HUD'u (ui/survival-hud.ts): kalkan şeridi / tutanak ikonu / "+N"; araç yoksa null */
  private survUpd: (() => void) | null = null;
  private xpLbl!: Phaser.GameObjects.Text;
  private xpGlow!: Phaser.GameObjects.Rectangle;
  private titleTxt!: Phaser.GameObjects.Text;
  /** gündem rozeti (unvanın sağında; dokununca mola paneli: gündem + lanet + sabah etkisi) */
  private agBadge?: Phaser.GameObjects.Container;
  private agMaxX = 0;
  /** köşe HUD'unda gündem rozetinin sabit yeri (şeritte unvanın sağına akar) */
  private agFixed?: { x: number; y: number };
  /** köşe HUD'unda ad (unvanın sığıp sığmadığı için) */
  private cornerName?: Phaser.GameObjects.Text;
  /** düzen değişti: HUD uygun anda (katman kapalıyken) yeniden kurulacak */
  private rebuild = false;
  /** mesai sonu kartı açık (kapanınca akşam akışı sürer: yeniden kurulum beklemeli) */
  private shiftBusy = false;
  /** HUD tuş ipuçları satırı (masaüstü; katman açıkken gizli) */
  private keyRow?: Phaser.GameObjects.Container;
  private hpW = 100;
  private xpW = 100;
  /** T7 his katmanı: can kayıp şeridi, XP yumuşatma + uç parlaması, az can kenarı, terfi anı (ui/hud-juice-view.ts) */
  private juice?: HudJuice;
  /** terfi anı sürerken kartın açılış zamanlayıcısı (ui/hud-juice.ts lvlPlan) */
  private lvlWait?: Phaser.Time.TimerEvent;
  /** karakter rengi (HUD çerçevesi, ad) */
  private pcol = 0xffd84d;
  /** kart ekranında en son duyurulan kariyer unvanı */
  private shownTitle = '';
  /** boss isim plakaları ve ekran dışı okları */
  private bossG!: Phaser.GameObjects.Graphics;
  private bossUi = new Map<
    Enemy,
    {
      name: Phaser.GameObjects.Text;
      /** durum etiketi ("ÖĞRENDİ"), adın yanında küçük */
      tag: Phaser.GameObjects.Text;
      icon: Phaser.GameObjects.Image;
      dist: Phaser.GameObjects.Text;
    }
  >();
  /** E2 grup uyarı rozetleri */
  private warnV?: WaveWarnView;
  /** headless denetim: zorla uyarı (dünya noktası); null = oyunun kendi uyarıları */
  warnForce: WarnSrc[] | null = null;
  /** son karede çizilen uyarı rozetleri (headless denetim) */
  warnProbe: WarnOut[] = [];
  /** dünya üstü katman bu kare kurulacak (H2: GameScene `postupdate`'te, dünya ilerleyip çizildikten sonra) */
  private overlayDue = false;
  /** bu karede ekranda görünen boss plakaları (balon yerleşimi engel sayar; FB5) */
  private plates = new Map<Enemy, { x: number; y: number; w: number; h: number }>();
  /** F5D HUD v2 boss çubuğu, T10'dan beri yine HUD'da (`hud.v2.boss`; bayrak kapalıyken yok) */
  private bossBar?: BossBar;
  /** HUD boss çubuğunun bu kare gösterdiği boss (zıplama koruması için bir sonraki kareye taşınır) */
  barBoss?: Enemy;
  private intro?: Phaser.GameObjects.Container;
  private pauseBox?: Phaser.GameObjects.Container;
  /** dünya üstü yazılar (balon, hasar sayısı): ekran katmanında, tam sayı pikselde */
  private ovG!: Phaser.GameObjects.Graphics;
  private bubbleTexts: Phaser.GameObjects.Text[] = [];
  /** vurgulu balonlar (systems/markup.ts işaretli satır): balon nesnesi başına parça parça yazı */
  private richOf = new Map<object, RichText>();
  /** balonun tam satır genişliği (cihaz px) ve ölçüldüğü yazı boyu: hızlı yazımda kutu sabit kalır */
  private bubbleW = new WeakMap<object, number>();
  private bubbleWfs = new WeakMap<object, string>();
  /** FB7: balonun RichText'i hangi sanat pikselinde (fitArt küçültürse yeniden kurulur) */
  private richU = new WeakMap<object, number>();
  /** F5K: balonun satır sayısı, ekrana basılan (gerekirse iki satıra kırılmış) metni, RichText sarma genişliği (cihaz
   * px, u0'da) ve son seçilen yer adayı (titreme önleyici; ui/bubble-place.ts) */
  private bubbleL = new WeakMap<object, number>();
  private bubbleTxt = new WeakMap<object, string>();
  private wrapOf = new WeakMap<object, number>();
  private slotOf = new WeakMap<object, number>();
  /** F5K test kancası: bu karede çizilen balon kutuları (cihaz px) */
  bubbleRects: { x: number; y: number; w: number; h: number; style: string; text: string }[] = [];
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
  /** F5S görünür joystick (yalnız dokunmatik; ui/joy-pad.ts) */
  private pad?: JoyPad;
  private ubtn?: {
    c: Phaser.GameObjects.Container;
    face: UltiFace;
    icon: Phaser.GameObjects.Image;
    /** halka son çizim anahtarı (değişmedikçe yeniden çizilmez) */
    key: string;
    /** hazır değilken basış geri bildirimi (kalan kare) */
    shake: number;
    x: number;
    y: number;
    half: number;
    /** görsel yarıçap (telefon 32, tablet 36, PC 40) */
    r: number;
    /** yerleştirildiği taraf (Ayarlar değişince yeniden yerleşir) */
    side: UltiSide | '';
    /** Faz C hazır süsü: alev, kor, nabız, hale (ui/ulti-ready-view.ts) */
    rd: UltiReadyView;
    /** PC: halka altındaki ad ("HAZIR" olur) */
    name?: Phaser.GameObjects.Text;
  };
  /** Faz C ulti hazır durum makinesi (ui/ulti-ready.ts): hatırlatma 20 sn'de bir, en çok 3 */
  private ultiRd = new UltiReady();
  /** son karedeki simülasyon saati (GameScene.rt): hazır sayacı oyun saatiyle işler */
  private ultiRt = 0;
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
  /** Faz 2 R11: terfi ekranı Kapsam Dışı kipinde mi */
  private kapsamMode = false;
  private bannerTimer?: Phaser.Time.TimerEvent;
  /**
   * F5G bildirim şeridi (ui/notice-strip.ts): ekrandaki kart (`bannerBox`) ve bekleyenler. Bant, ilk-kez ipucu
   * toast'ı ve eğitim ipucu aynı yuvada; aynı anda tek kart.
   */
  private noticeQ = new NoticeQueue<NoticeItem>();
  private bannerMsg?: NoticeItem;
  /** eğitim ipucu satırı (yolculukta; şeridin boş anında görünür) */
  private tutHint?: Phaser.GameObjects.Text;
  /** görünen şerit kartının alt kenarı (yoksa 0): balonlar bunun altında kalır */
  private stripBottom = 0;
  /** F6I bilgi balonu: PC'de hover, dokunmada basılı tutma (ui/hover-tip.ts) */
  tips!: HoverTips;
  /** F6I dikey durum satırının satır sayısı (sarınca 2) */
  private chipLines = 1;
  /** Fazla Mesai katmanı (ui/overtime-ui.ts): iş yükü çubuğu + kartlar; her kare güncelleme */
  private otUpd?: () => void;
  constructor() {
    super('UI');
  }
  init(d: { game: GameScene }) {
    this.g = d.game;
    // Phaser sahne nesnesini yeniden kullanır (stop → start'ta yalnızca init/create tekrar çalışır):
    // önceki oturumun yok edilmiş nesnelerine dokunmamak için tüm referansları sıfırla.
    // (Eğitim → prolog → mesai geçişinde eski balon yazısına setText → hata → Phaser döngüsü durup oyun donuyordu.)
    this.bossUi = new Map();
    this.fetchUi = null;
    this.plates = new Map();
    this.bossBar = undefined;
    this.barBoss = undefined;
    this.bossHush = false;
    this.warnV = undefined;
    this.warnForce = null;
    this.warnProbe = [];
    this.bubbleTexts = [];
    this.richOf = new Map();
    this.floatOf = new Map();
    this.floatFree = [];
    this.intro = this.pauseBox = this.bannerBox = this.cards = undefined;
    this.chipCount = 0;
    this.hq = new HintQueue();
    this.toast = undefined;
    this.bannerTimer = undefined;
    this.noticeQ = new NoticeQueue<NoticeItem>();
    this.bannerMsg = this.tutHint = undefined;
    this.stripBottom = 0;
    this.ub = this.ubtn = undefined;
    this.pad = undefined;
    this.kapsamMode = false;
    this.agFixed = this.cornerName = this.keyRow = this.titleRow = undefined;
    this.promoRng = undefined;
    this.promoCorner = null;
    this.promoCornerN = 0;
    this.promoNotes.clear();
    this.ritualAt = -1e9;
    this.noticeStack = [];
    this.rebuild = this.shiftBusy = false;
  }
  create() {
    stampKey(this, FORM.ui.row.stamp); // ONAY kaşesi terfi ekranından önce ısınır
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const W = view(this).width,
      sa = insets();
    this.shownTitle = this.g.title;
    this.pcol = parseInt((PCOL[this.g.persona] ?? '#ffd84d').slice(1), 16);
    this.tips = new HoverTips(
      this,
      () => layout.current.input,
      () => view(this),
    );
    // boss sahnesinin sayfası boss yaklaşınca arka planda gelir, sahne bitince bırakılır (art/boss-pages.ts)
    this.time.addEvent({ delay: 180, loop: true, callback: () => this.warmBoss() });
    this.events.once('shutdown', () => dropEntrances(this));
    warmFigure(this, this.g.persona);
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
      // yanıp sönmeyi azalt: aynı renk ipucu, ama soluk (%10) ve yumuşak sönüş (bilgi kalır, parlama kalkar)
      const calm = Access.noFlash;
      flashR.setFillStyle(parseInt(c.slice(1), 16), 1).setAlpha(calm ? 0.1 : 0.32);
      this.tweens.add({ targets: flashR, alpha: 0, duration: calm ? 520 : 260, ease: 'Quad.Out' });
    };
    // T30f: terfi formunda onay zinciri oynadıysa dünyada ikinci damga yok (H'de tek damga)
    // G/D: zarf kaşesi son 1,5 sn'de basıldıysa ONAYLANDI da yok (CEO 2026-12-18: iki damga üst üste gelmez)
    const onCeremony = (label: string) =>
      this.time.now - this.ritualAt > STAMP_GAP_MS &&
      this.time.now - this.zarfAt > STAMP_GAP_MS &&
      this.ceremonyStamp(label);
    const onZarf = (z: ZarfShow) => {
      this.zarfQ.push(z);
      this.pumpZarf();
    };
    this.zarfQ = [];
    this.zarfAt = -1e9;
    this.g.events.on('flash', onFlash);
    this.g.events.on('ceremony', onCeremony);
    this.g.events.on('zarf', onZarf);
    this.events.once('shutdown', () => {
      this.g.events.off('flash', onFlash);
      this.g.events.off('ceremony', onCeremony);
      this.g.events.off('zarf', onZarf);
    });
    // H2 (Cenk 2026-12-08: "yürürken konuşma baloncukları titremesin"): balon, boss plakası/oku ve hasar sayısı
    // dünya bu karede ilerleyip sprite'lar yerine konduktan SONRA kurulur. Phaser sahneleri ters sırayla günceller
    // (UI, Game'den önce): UI.update'te kurulan balon bir kare eski konuşan + kamerayla çiziliyordu, kameraya göre
    // kayan konuşanın balonu sahibine göre 1 px gidip geliyordu (120 Hz ekranda adımsız karelerde daha çok).
    const onWorldDrawn = () => {
      if (!this.overlayDue) return;
      this.overlayDue = false;
      Crash.guard('UI.overlay', () => this.worldOverlay());
    };
    this.g.events.on('postupdate', onWorldDrawn);
    this.events.once('shutdown', () => this.g.events.off('postupdate', onWorldDrawn));
    // düzen değişince (pencere boyutu, tam ekran, ölçek) HUD yeniden kurulur; terfi/tutanak/boss girişi açıkken
    // beklenir (seçenekler yeniden dağıtılmaz), mola açıksa yeniden kurulup panel yeniden açılır (§9)
    const offLayout = layout.subscribe((l, prev) => {
      // F6O: telefonda 2. satır (SV + terfi + bilet) girdiye bağlı (dokunma); klavye ↔ dokunma geçişinde HUD yeniden
      if (needsRebuild(prev, l) || !!prev.hud.v2?.stat !== !!l.hud.v2?.stat) this.rebuild = true;
    });
    this.events.once('shutdown', offLayout);
    // HUD (docs/ux/layout-system.md §4): telefon/tablette üst şerit, masaüstünde köşe kümeleri (ui/layout.ts)
    const L = layout.current,
      hud = L.hud;
    if (hud.kind === 'strip' && hud.strip) {
      // koyu üst şerit (çentik payı dahil); altında karakter renginde ince çizgi
      this.hudH = (this.g.ultiBar ? hud.strip.h : hud.strip.hNoUlti) - sa.top;
      this.add.rectangle(0, 0, W, this.hudH + sa.top, 0x0e0c16, 0.95).setOrigin(0); // opak (denetim: düşmanlar adın arkasından görünüyordu)
      this.add.rectangle(0, this.hudH + sa.top, W, 2, this.pcol, 0.9).setOrigin(0);
      const hud0 = this.children.list.length;
      this.buildHud(W, sa.top);
      // üst HUD bloğunu çentik/Dynamic Island payı kadar aşağı kaydır
      for (const o of this.children.list.slice(hud0))
        (o as unknown as Phaser.GameObjects.Components.Transform).y += sa.top;
      // HUD alt sınırı: etki çipleri, bildirim ve balonlar buna göre (çipler eskiden varsayılan 90'la kuruluyordu)
      this.hudBottom = this.hudH + 6 + sa.top;
    } else {
      this.hudH = 0;
      this.buildCorners();
      // F5J: dikey durum satırı HUD'un içinde; alt sınır boss çubuğu yuvasının altı (fazla mesai çubuğu, balon, plaka)
      // F5L: dikeyde en dolu hâli (çip satırı + altında boss, T20 `bandStack`; yükseklik aynı); balonlar her kare
      // gerçek bant altını kullanır (bandNow)
      this.hudBottom =
        hud.v2?.chipMode === 'row' ? hud.chips.y + hud.v2.chipShift + hud.chips.h + 2 : hud.chips.y - 6;
    }
    this.effectBadges();
    this.lvlWait = undefined;
    this.juice = new HudJuice(this, this.hp, this.hpW, this.xp, this.xpW, this.g.p.hp / this.g.p.maxHp);
    this.otUpd = installOt(this, this.g, this.hudBottom);
    // R22 Işıklar kapandı: Bedo sistem satırı (bayrak kapalıyken olay gelmez); F5G: bildirim şeridinde
    installDark(this, this.g, (tag, line) => this.showBanner({ title: tag, sub: line, sys: true }));
    const onLevel = (opts: CardOption[]) => this.openCards(opts),
      onOver = (r: OverMsg) => this.showOver(r),
      onBanner = (m: BannerMsg) => this.showBanner(m),
      onChosen = () => this.closeCards();
    this.g.events.on('levelup', onLevel);
    this.g.events.on('over', onOver);
    this.g.events.on('banner', onBanner);
    this.g.events.on('bannerHeld', onBanner); // T21: boss sonrasına tutulan kart
    ivCard(this, this.g); // Mülakat Günü: run öncesi kart (§6; kapalıyken yok)
    // F5G: eğitim ipucu, ilk-kez ipucu toast'ı ve bant tek bildirim şeridinde (ui/notice-strip.ts): HUD'un hemen
    // altında, HUD genişliğinde; aynı anda tek kart. Yer her kare `placeNotice` ile (boss çubuğu gelince aşağı iner).
    const { width: W0 } = view(this);
    const hint = this.add
      .text(W0 / 2, hud.hint.y, '', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: COL.ink,
        align: 'center',
        backgroundColor: '#000000aa',
        padding: { x: 12, y: 8 },
      })
      .setOrigin(0.5, 0)
      .setVisible(false)
      .setDepth(8);
    this.tutHint = hint;
    const onHint = (t: string | null) => {
      hint.setText(t ?? '').setVisible(!!t);
      if (t) this.fitStripText(hint);
    };
    this.g.events.on('hint', onHint);
    this.events.once('shutdown', () => this.g.events.off('hint', onHint));
    // ilk-kez ipucu toast'ı (R3.1): sarı 1 px çerçeve, dokunulmaz; bant ekrandayken bekler (HintQueue)
    {
      const t = this.add
        .text(W0 / 2, hud.toast.y, '', {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '800',
          color: COL.ink,
          align: 'center',
          lineSpacing: 2,
          backgroundColor: '#000000aa',
          padding: { x: 12, y: 8 },
        })
        .setOrigin(0.5, 0)
        .setVisible(false)
        .setDepth(11);
      const box = this.add
        .rectangle(t.x, t.y - 1, 10, 10)
        .setStrokeStyle(1, 0xffd84d)
        .setVisible(false)
        .setDepth(11);
      this.toast = { box, t };
    }
    const onChips = () => this.refreshChips(); // Faz E: SEÇİM çipi
    this.g.events.on('chips', onChips);
    this.events.once('shutdown', () => this.g.events.off('chips', onChips));
    // T21: boss saldırısının ipucu dövüşte toast olmaz (boss varken bildirim yok); ilk karşılaşmada giriş kartında
    // gösterilir (showBossIntro, systems/intro-tips.ts). Kart görmeden gelen boss'ta bir sonraki kartı bekler.
    const onTip = (id: HintId) => {
      if (!hushed(this.g.hushNow())) this.offerHint(id);
    };
    this.g.events.on('tip', onTip);
    this.events.once('shutdown', () => this.g.events.off('tip', onTip));
    // günün laneti / gündemi: ilk karşılaşmada (onaylı metin varsa) bir kez
    if (!this.g.tutorial) {
      if (this.g.curse) this.offerHint('curse');
      if (this.g.agenda) this.offerHint('agenda');
    }
    this.skipBox = null;
    if (this.g.tutorial) {
      // T20 (Cenk 2026-12-17 "yolu geç … üst üste binme"): HUD v2'de düzenin yuvası (`hud.v2.skip`: dikeyde bandın
      // altı, sağa yaslı; eskiden boss yuvasının y'sindeydi ve telefonda 2. satır şeridin bilet hücresine biniyordu)
      const sk = hud.v2?.skip;
      const skip = this.add
        .text(
          sk ? sk.x + sk.w : hud.kind === 'strip' ? W0 - 14 : W0 - L.edge.r,
          sk ? sk.y : hud.kind === 'strip' ? this.hudH + 10 + sa.top : hud.chips.y,
          this.g.ride ? 'Yolu geç ›' : 'Eğitimi geç ›',
          {
            fontFamily: FONT_BODY,
            fontSize: '13px',
            fontStyle: '800',
            color: COL.postit,
            backgroundColor: '#00000099',
            padding: { x: 14, y: 14 }, // ≥44 px dokunma alanı
          },
        )
        .setOrigin(1, 0);
      // dokunma yüksekliği yuvanınki (≥ 44); yazı ölçüsü punto ile değişir, dolgu farkı kapatır
      const need = sk?.h ?? SKIP_H;
      if (skip.height < need) {
        const py = 14 + Math.ceil((need - skip.height) / 2);
        skip.setPadding(14, py, 14, py);
      }
      skip.setInteractive({ useHandCursor: true }).on('pointerup', () => this.g.tutDone(false));
      this.skipBox = { x: skip.x - skip.width, y: skip.y, w: skip.width, h: skip.height };
    }
    const onIntro = (m: BossIntroMsg) => this.showBossIntro(m);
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
    this.warnV = new WaveWarnView(this, 5); // E2 grup uyarı rozeti (boss okuyla aynı katman)
    // T10 (Cenk 2026-12-13 "boss oyunlardaki gibi ayrı çubuk olsun yukarda"): çubuk HUD'un boss yuvasında (dikeyde
    // bandın tam genişlik satırı, PC'de üst orta); F6I'nin boss'un üstündeki dünya çubuğu kalktı
    if (hud.v2)
      this.bossBar = new BossBar(
        this,
        hud.v2.boss,
        hud.v2.bossFont,
        hud.v2.big,
        hud.v2.bossPad,
        hud.v2.bossBarH,
        hud.v2.bossInline,
      );
    this.ovG = this.add.graphics().setDepth(-1);
    this.buildUltiButton();
    this.pad = new JoyPad(this, this.g, () => {
      const g = this.g;
      return g.over || g.choosing || g.cutting || g.paused || g.revealing || !!this.intro || this.shiftBusy;
    });
    // PC: klavyeyle oynarken fare durunca imleç gizlenir (katman açıkken hep görünür)
    installCursorHide(this, () => {
      const g = this.g;
      return !(g.choosing || g.paused || g.over || g.cutting || g.revealing || this.shiftBusy);
    });
    if (this.g.paused) this.showPause(); // düzen değişimiyle yeniden kurulduysa mola paneli yeniden açılır
    this.g.events.on('chosen', onChosen);
    // Sahne yeniden başlarken eski dinleyiciler kalmasın (yalnızca kendi dinleyicilerimiz)
    this.events.once('shutdown', () => {
      this.g.events.off('levelup', onLevel);
      this.g.events.off('over', onOver);
      this.g.events.off('banner', onBanner);
      this.g.events.off('bannerHeld', onBanner);
      this.g.events.off('chosen', onChosen);
    });
  }
  /**
   * Üst HUD (Cenk: "hangi karakterle oynadığım, terfiyi nereden anlıyorum"): hiyerarşi yukarıdan aşağı
   * 1) kim: portre + lakaplı ad + kariyer unvanı | saat (asıl hedef 18:00) + gün · kat, mola
   * 2) can: kalp + kırmızı çubuk + sayı | kapatılan ticket (pixel bilet)
   * 3) terfi: sarı SV rozeti + sarı TERFİ çubuğu (dolunca parlar, "TERFİ HAZIR")
   */
  /** HUD saat altı etiketi: "ÇAR · 24. KAT"; Mülakat Günü takvimsiz → "ADAY · 24. KAT", kat run'ın mekânı (ADR 0022) */
  private dayTag() {
    const g = this.g,
      day = g.iv ? SURVIVOR.text.sys.hud : ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM'][Save.dayIdx()];
    return (g.ride ? 'YOLDA' : g.tutorial ? 'EĞİTİM' : day) + (g.tutorial ? '' : ` · ${venueHud(g.venue)}`);
  }
  private buildHud(W: number, _top: number) {
    // bölgeler ui/layout.ts §4.1 (4/8 ızgarası, m = 12); y şeridin içinde (çentik payı create'te eklenir)
    const L = layout.current,
      hd = L.hud,
      y0 = L.safe.t,
      P = PERSONA[this.g.persona],
      pc = PCOL[this.g.persona] ?? '#ffd84d',
      pcN = parseInt(pc.slice(1), 16),
      M = L.m,
      pt = hd.portrait;
    // 1) portre: kahraman büstü, kafa + omuz (ui/bust-face.ts portre kuralı), karakter renginde çerçeve
    this.add
      .rectangle(pt.x, pt.y - y0, pt.w, pt.h, avatarBg(this.g.persona))
      .setOrigin(0)
      .setStrokeStyle(2, pcN);
    bustImage(this, this.g.persona, pt.x + 2, pt.y - y0 + 2, pt.w - 4, pt.h - 4);
    const nx = pt.x + pt.w + 8,
      clockR = hd.clock.x + hd.clock.w, // saatin sağ kenarı (mola düğmesinin 12 solu)
      clockL = clockR - 88; // saat 32 px: "88:88" ≈ 88 px (OF Rakam 4×5 rakamlar, ui/digit-font.ts)
    const name = this.add.text(nx, pt.y - y0 + 2, P.lakap.toLocaleUpperCase('tr'), {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      fontStyle: '700',
      color: pc,
    });
    // pixel yazı yalnız 16 px ızgarasında: sığmazsa Rubik 800'e geçer ve en çok 12 px'e küçülür
    if (name.width > clockL - nx - 6) {
      name
        .setFontFamily(FONT_BODY)
        .setFontStyle('800')
        .setY(pt.y - y0 + 4);
      for (let f = 15; name.width > clockL - nx - 6 && f >= 12; f--) name.setFontSize(f);
    }
    this.titleTxt = this.add.text(nx, pt.y - y0 + 24, this.g.title, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: COL.muted,
    });
    this.agMaxX = clockL - 24;
    this.buildAgendaBadge(nx);
    // saat + gün · kat (sağ), mola düğmesi
    this.clock = this.add
      .text(clockR, hd.clock.y - y0 - 3, '09:00', {
        fontFamily: FONT_PIX,
        fontSize: '32px',
        fontStyle: '700',
        color: COL.ink,
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0);
    this.add
      .text(clockR, hd.clock.y - y0 + 36, this.dayTag(), {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: COL.muted,
      })
      .setOrigin(1, 0);
    // mola: görsel = dokunma alanı 44×44 (§2.5; eskiden görsel 38×34)
    this.pauseButton(hd.pause.x, hd.pause.y - y0, hd.pause.w);
    // 2) can: kalp + kırmızı çubuk + sayı; sağda ticket
    // can çubuğu 16 px (Cenk geri bildirimi §d: HUD rakamları 16 px)
    const y2 = hd.hp.y - y0;
    this.pixIcon(M + 1, y2 + 2, HEART, { r: 0xff4d5e, h: 0xffb3bb, d: 0x8a1f2c });
    this.hpW = hd.hp.x + hd.hp.w - (M + 20);
    this.add
      .rectangle(M + 20, y2, this.hpW + 2, 16, 0x000000, 0.7)
      .setOrigin(0)
      .setStrokeStyle(1, 0x5a2430);
    this.hp = this.add.rectangle(M + 21, y2 + 1, this.hpW, 14, 0xff4d5e).setOrigin(0);
    this.hpTxt = this.add
      .text(M + 21 + this.hpW - 4, y2 + 8, '', {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5);
    // hayatta kalma aracı: kalkan şeridi çubuğun üstünde, tutanak / "+N" sağında (bilet sütununa dek boşluk)
    this.survUpd = buildSurvHud(this, this.g, { x: M + 20, y: y2, w: this.hpW + 2, h: 16 });
    this.children.bringToTop(this.hpTxt); // Hale borç dilimi sayının altında kalsın
    this.pixIcon(hd.ticket.x, y2 + 2, TICKET, { r: 0xf4f0e6, h: 0xd63a52, d: 0x8a8070 });
    this.kills = this.add
      .text(hd.ticket.x + 20, y2 + 8, '0', { fontFamily: FONT_PIX, fontSize: '16px', color: COL.ink })
      .setOrigin(0, 0.5);
    // 3) terfi: SV rozeti + sarı çubuk
    const y3 = hd.xp.y - y0;
    this.add.rectangle(M, y3, 46, 16, COL.postitN).setOrigin(0);
    this.lvl = this.add
      .text(M + 23, y3 + 8, 'SV 1', {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        fontStyle: '700',
        color: '#1b1724',
      })
      .setOrigin(0.5);
    const xb = M + 50;
    this.xpW = W - M - xb - 2;
    this.xpGlow = this.add.rectangle(xb - 2, y3 - 2, this.xpW + 6, 20, COL.postitN, 0).setOrigin(0);
    this.add
      .rectangle(xb, y3, this.xpW + 2, 16, 0x000000, 0.7)
      .setOrigin(0)
      .setStrokeStyle(1, 0x6b5a1a);
    this.xp = this.add.rectangle(xb + 1, y3 + 1, 0, 14, COL.postitN).setOrigin(0);
    this.xpLbl = this.add
      .text(xb + 6, y3 + 8, 'TERFİ', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);
    // 4) ulti (docs/ux/ulti-and-choices.md §1): mavi 8 px çubuk, solda "ULTİ / HAZIR / OTO", PC'de "E" tuş kapağı
    if (this.g.ultiBar) {
      const y4 = (hd.ulti.bar?.y ?? y0 + 100) - y0;
      const pc = !this.sys.game.device.input.touch;
      let lx = M;
      if (pc) {
        this.add
          .rectangle(M, y4 - 2, 14, 14, 0x2a2438)
          .setOrigin(0)
          .setStrokeStyle(1, 0x8a83a3);
        this.add
          // tuş kapağı harfi Rubik: Pixelify'ın E'si yalnız başına "ε" gibi okunuyor
          .text(M + 7, y4 + 5, keyLabel(Controls.binds.ulti), {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: COL.ink,
          })
          .setOrigin(0.5);
        lx = M + 18;
      }
      // etiket: onaylı ulti adı (yoksa nötr "ULTİ"); hazırken HAZIR, otomatikte OTO
      const uname = ultiText(this.g.persona).name;
      const lbl = this.add
        .text(lx, y4 + 4, uname, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: '#8fb8ff',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5);
      // çubuk TERFİ ile hizalı başlar; en uzun etiket ("HAZIR") sığmazsa (PC 12 px) o kadar sağdan
      const wide = Math.max(lbl.width, lbl.setText('HAZIR').width);
      lbl.setText(uname);
      const ux = Math.max(hd.ulti.bar?.x ?? xb, Math.ceil(lx + wide + 3)),
        w = W - M - 2 - ux,
        glow = this.add.rectangle(ux - 2, y4 - 2, w + 4, 12, COL.blue, 0).setOrigin(0);
      this.add.rectangle(ux, y4, w, 8, 0x000000, 0.7).setOrigin(0).setStrokeStyle(1, 0x2c3e66);
      const fill = this.add.rectangle(ux + 1, y4 + 1, 0, 6, COL.blue).setOrigin(0);
      this.ub = { fill, glow, lbl, w: w - 2, k: this.g.ultiBar.shown };
      // satıra dokun/hover: ultinin ne yaptığı (HUD şeridinin içinde kalır: altındaki dünyaya basış joystick)
      this.ultiBarHelp(M, y4 - 6, W - 2 * M, this.hudH - (y4 - 6));
    }
  }
  /** dolum çubuğu süsleri (kit-parts `bar`): her kare dolgunun genişliğine uyar */
  private hudBars: (() => void)[] = [];
  /** saat krem takvim yaprağında mı (HUD v2); eski şeritte koyu zeminde */
  private leaf = false;
  /**
   * Mola düğmesi. F6I sağ kümede (`cell`): hücre zemini zaten çizili, düğme yalnız "II" + tıklama alanı (zeminsiz);
   * Esc ipucu aynı hücrenin alt satırında küçük yazı (buildCorners).
   */
  private pauseButton(x: number, y: number, size: number, h = size, cellH = 0) {
    // arayüz v3: krem kâğıt düğme; basınca yüzü gölgesine oturur. `cellH` (sağ küme): yüz bütün hücreyi kaplar.
    const face = frame(this, x + size / 2, y + (cellH || h) / 2, size, cellH || h, 'cream'),
      hit = this.add
        .rectangle(x, y, size, h, 0x2a2438, 0)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => {
          if (!this.tips.swallow(hit)) this.g.pause();
        }),
      cx = x + size / 2 - BTN_DROP / 2,
      cy = y + h / 2 - (cellH ? 0 : BTN_DROP / 2),
      bars = [-5, 5].map((d) => this.add.rectangle(Math.round(cx + d), Math.round(cy), 5, 16, 0x1b1724));
    const sink = (on: boolean) => {
      if (!(face instanceof Phaser.GameObjects.NineSlice) || !face.active) return;
      face.setTexture(on ? 'kit_btn2_p' : 'kit_btn2');
      bars.forEach((b, i) =>
        b.setPosition(
          Math.round(cx + (i ? 5 : -5)) + (on ? BTN_SINK : 0),
          Math.round(cy) + (on ? BTN_SINK : 0),
        ),
      );
    };
    hit
      .on('pointerdown', () => sink(true))
      .on('pointerup', () => sink(false))
      .on('pointerout', () => sink(false));
    return hit;
  }
  /**
   * Masaüstü HUD (docs/ux/layout-system.md §4.2): şerit yok, dünya tam ekran; köşe kümeleri `edge` çerçevesinde.
   * A sol üst kimlik + can + terfi, B üst orta saat, C1 ticket + C2 mola (altında Esc kapağı) sağ üst, H sağ alt tuş
   * ipuçları (ilk 3 mesai). Ulti düğmesi `buildUltiButton` (sol orta). `updateHud` aynı alanları günceller.
   */
  private buildCorners() {
    const L = layout.current,
      hd = L.hud,
      A = hd.identity,
      P = PERSONA[this.g.persona],
      pc = PCOL[this.g.persona] ?? '#ffd84d',
      pcN = parseInt(pc.slice(1), 16),
      cell = (r: { x: number; y: number; w: number; h: number }) =>
        panel(this, 'dark', r.x, r.y, r.w, r.h).setAlpha(0.95);
    this.hudBars = [];
    // F5L dikey kompakt bant: 1. satırın ortak koyu zemini (ekranın üstünden), altında karakter renginde ince çizgi;
    // kümeler ayrı panel almaz (tek parça bant)
    const band = hd.v2?.band ?? null;
    if (band) {
      // siyah şerit (kapaktaki başlık şeridi), altında karakter renginde çizgi ve yarım ton saçak
      this.add.rectangle(band.x, band.y, band.w, band.h - 3, num(KIT.ink), 0.94).setOrigin(0);
      this.add.rectangle(band.x, band.y + band.h - 3, band.w, 3, pcN).setOrigin(0);
      tile(this, 'fringe', band.x, band.y + band.h, band.w, 10).setAlpha(0.9);
    }
    // A) kimlik + can + terfi
    if (!band) {
      cell(A);
      this.add.rectangle(A.x + 6, A.y + A.h - 7, A.w - 15, 2, pcN).setOrigin(0);
    }
    const pt = hd.portrait;
    panel(this, 'face', pt.x, pt.y, pt.w, pt.h);
    // F5P: geniş PC kartında (avatar 80) büst tam (baştan alta, kırpılmadan); dikey bant, kısa pencere ve dar kartta
    // yüz kuralı (kafa + omuz)
    this.hudBust = bustImage(this, this.g.persona, pt.x + 2, pt.y + 2, pt.w - 4, pt.h - 4, pt.w >= ID_AVATAR);
    panel(this, 'face_ring', pt.x, pt.y, pt.w, pt.h);
    const sx = hd.hp.x,
      sr = hd.hp.x + hd.hp.w,
      tRow = hd.v2?.title,
      // HUD v2 yatay küme (F5L): ad üst satırda, unvan altında kendi satırında (hiçbir ölçüde aynı satırda değil)
      ny = hd.v2?.nameY ?? (tRow ? A.y + 4 + 8 : A.y + (hd.hp.y - A.y) / 2 - 1);
    const name = this.add
      .text(sx, ny, P.lakap.toLocaleUpperCase('tr'), {
        fontFamily: FONT_PIX,
        fontSize: Access.pfs(16),
        fontStyle: '700',
        color: pc,
      })
      .setOrigin(0, 0.5);
    if (name.width > sr - sx) {
      name.setFontFamily(FONT_BODY).setFontStyle('800');
      for (let f = readPx(15, Access.big); name.width > sr - sx && f >= MIN_READ_PX; f--) name.setFontSize(f);
      for (let n = name.text; n.length > 1 && name.width > sr - sx;)
        name.setText((n = n.slice(0, -1)).trimEnd() + '…');
    }
    // unvan aynı satırda sağa yaslı; sığmazsa gizli (updateHud)
    this.titleTxt = this.add
      .text(sr, ny, this.g.title, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(12),
        fontStyle: '800',
        color: COL.muted,
      })
      .setOrigin(1, 0.5);
    if (band || hd.v2?.short) {
      // dikey bant ve kısa yatay pencere: ad ve unvan yok (avatar kimliği taşır; unvan terfi kartında "Yeni unvan")
      name.setVisible(false);
      this.titleTxt.setVisible(false);
    } else if (tRow) {
      this.titleTxt.setOrigin(0, 0.5).setPosition(sx, tRow.y + tRow.h / 2);
      this.titleRow = tRow;
      this.fitTitle();
    } else {
      this.cornerName = name;
      this.fitCornerTitle();
    }
    // can. F6Q telefon 1. satırı: can bloğu (kalkan şeridi + 2 px + çubuk) avatarın dikey merkezinde
    const blk = hd.v2?.stat
        ? hpBlock(hd.hp, pt.y + pt.h / 2, survView(this.g)?.k === 'shield')
        : { bar: hd.hp, lineY: null },
      hp = blk.bar;
    this.pixIcon(sx + 2, hp.y + (hp.h - 12) / 2, HEART, { r: 0xff4d5e, h: 0xffb3bb, d: 0x8a1f2c });
    const bx = sx + 20;
    // tutanak ikonu / "+N" yuvası kümenin içinde: çubuk o kadar kısalır
    this.hpW = sr - bx - 2 - survSlotW(this.g.persona);
    const hb = bar(this, bx, hp.y, this.hpW + 2, hp.h, HP_C);
    this.hp = hb.fill;
    this.hudBars.push(hb.sync);
    this.hpTxt = this.add
      .text(bx + this.hpW - 4, hp.y + hp.h / 2, '', {
        fontFamily: FONT_PIX,
        // T34A Büyük yazı: rakamlar (OF Rakam 5 piksel boy) 24 px'te 15 px, çubuk en az 18 ise sığar
        fontSize: hudPixPx(16, Access.big, hp.h, 18),
        color: COL.paperInk, // rengi `updateHud` dolguya göre seçer
      })
      .setOrigin(1, 0.5);
    this.survUpd = buildSurvHud(this, this.g, {
      x: bx,
      y: hp.y,
      w: this.hpW + 2,
      h: hp.h,
      lineY: blk.lineY ?? undefined,
    });
    this.children.bringToTop(this.hpTxt); // Hale borç dilimi sayının altında kalsın
    // terfi: SV rozeti + sarı çubuk. F5V dikey bantta bilet aynı satırda, terfinin hemen sağında: üçü tek kutu
    // (F6O telefonda bu şerit 2. satırda tam genişlik: `xp.x` canın değil avatarın sol kenarı)
    const xp = hd.xp,
      bw = 46,
      xr = xp.x + xp.w,
      merged = !!band && hd.ticket.y === xp.y && hd.ticket.x === xr;
    if (merged) {
      const T = hd.ticket;
      // ortak kutu (1 px dış kontur + koyu zemin); bilet hücresi ince ayraçla ayrılır
      // arayüz v3: üç parça yan yana: sarı SV etiketi, koyu yuvalı terfi çubuğu, kâğıt bilet
      tag(this, T.x + 3, T.y - 1, T.w - 3, T.h + 2, KIT.paper);
    }
    tag(this, xp.x - 1, xp.y - 1, bw + 1, xp.h + 2, KIT.yellow);
    this.lvl = this.add
      .text(xp.x + bw / 2, xp.y + xp.h / 2, 'SV 1', {
        fontFamily: FONT_PIX,
        // harfli (Pixelify 7 piksel boy): 24 px'te 21 px, satır en az 22 ise
        fontSize: hudPixPx(16, Access.big, xp.h, 22),
        fontStyle: '700',
        color: '#1b1724',
      })
      .setOrigin(0.5);
    // T34A Büyük yazı: rozete sığmazsa bir piksel basamağı (8) geri, en az 16 (tam sayı ölçek)
    this.fitPix(this.lvl, bw - 4, 'SV 99');
    const xb = xp.x + bw + (merged ? 2 : 4);
    this.xpW = xr - xb - 2;
    // birleşik şeritte parıltı kutunun içinde kalır (bilet hücresine taşmaz)
    if (merged) this.xpGlow = this.add.rectangle(xb, xp.y, this.xpW + 2, xp.h, COL.postitN, 0).setOrigin(0);
    else
      this.xpGlow = this.add.rectangle(xb - 2, xp.y - 2, this.xpW + 6, xp.h + 4, COL.postitN, 0).setOrigin(0);
    const xpb = bar(this, xb, xp.y, this.xpW + 2, xp.h, COL.postitN, WELL);
    this.xp = xpb.fill;
    this.hudBars.push(xpb.sync);
    this.xpLbl = this.add
      .text(xb + 6, xp.y + xp.h / 2, 'TERFİ', {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(12),
        fontStyle: '800',
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);
    this.xpLblRoom = merged ? this.xpW - 8 : 0;
    if (merged) this.fitXpLbl('TERFİ');
    // B) saat + gün · kat. F5L yatay sağ küme: [bilet][saat][mola] tek ortak zemin, eşit yükseklik, ince ayraçlar
    const B = hd.clock,
      T = hd.ticket,
      right = !!hd.v2 && !band;
    if (right) {
      // F6I: üç ayrı hücre, eşit aralık ve yükseklik (bilet ve mola aynı genişlikte, saat ortada)
      cell(T);
      cell(B);
    } else if (!band) cell(B);
    // saat: masa takvimi yaprağı (krem kâğıt, üstte kırmızı cilt)
    this.leaf = true;
    const lf = band
      ? { x: B.x - 2, y: B.y - 3, w: B.w + 4, h: B.h + 5 }
      : { x: B.x + 3, y: B.y + 3, w: B.w - 9, h: B.h - 9 };
    tag(this, lf.x, lf.y, lf.w, lf.h, KIT.paper);
    this.add.rectangle(lf.x + 2, lf.y + 2, lf.w - 4, 3, num(KIT.red)).setOrigin(0);
    this.clock = this.add
      // piksel yazının sağında 4 px harf boşluğu var: bantta 2 px sağa, rakamlar yaprağın ortasında
      .text(B.x + B.w / 2 + (band ? 2 : 0), B.y + (band ? 2 : 4), '09:00', {
        fontFamily: FONT_PIX,
        // kısa küme (kısa pencere 48): saat ile gün·kat satırı çakışmasın; Büyük yazıda sığarsa bir basamak iri
        fontSize: clockPx(B, Access.big),
        fontStyle: '700',
        color: COL.paperInk,
      })
      .setOrigin(0.5, 0);
    const dayT = this.add
      .text(B.x + B.w / 2 - (band ? 0 : 2), B.y + B.h - (band ? 1 : 7), this.dayTag(), {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(12),
        fontStyle: '800',
        color: KIT.soft,
      })
      .setOrigin(0.5, 1);
    this.fitBody(dayT, lf.w - 6);
    // 320: yalnız gün; seçilmiş mekânda yalnız kat (oyuncu nerede olduğunu görsün)
    if (dayT.width > lf.w - 4)
      dayT.setText(this.g.venue === SURVIVOR.venue ? this.dayTag().split(' · ')[0] : venueHud(this.g.venue));
    // C1) ticket, C2) mola (+ Esc kapağı; F5L yatayda molanın kendi hücresinde altta)
    // F5V: dikey bantta bilet hücresi birleşik şeritte (zemin yukarıda, terfiyle birlikte çizildi)
    if (!band && !right) cell(T);
    // F5V birleşik şeritte hücre dar: ikon 5, sayı ikondan 4 px sonra ("8888" hücreye sığar)
    const tkCol = merged
      ? { r: 0xf2b430, h: 0xc0203a, d: 0x15171c } // kâğıt bilet hücresinde sarı bilet
      : { r: 0xf4f0e6, h: 0xd63a52, d: 0x8a8070 };
    if (right) {
      // F6I (Cenk 2026-12-10 "Ticket yaz ikonla, altına sayı yaz"): üst satır ikon + TICKET, alt satır sayı; satır
      // merkezleri saat ve molayla aynı (üst: hücrenin Esc satırı hariç ortası, alt: gün · kat satırı)
      const topC = B.y + Math.round((B.h - (hd.esc ? hd.esc.h + 2 : 0)) / 2),
        lbl = this.add
          .text(0, topC, 'TICKET', {
            fontFamily: FONT_BODY,
            fontSize: Access.fs(12),
            fontStyle: '800',
            color: COL.muted,
          })
          .setOrigin(0, 0.5)
          .setLetterSpacing(1),
        gx = Math.round(T.x + (T.w - (18 + 4 + this.fitBody(lbl, T.w - 26).width)) / 2);
      this.pixIcon(gx, topC - 6, TICKET, tkCol);
      lbl.setX(gx + 22);
      this.kills = this.add
        .text(T.x + T.w / 2, B.y + B.h - 3, '0', { fontFamily: FONT_PIX, fontSize: '16px', color: COL.ink })
        .setOrigin(0.5, 1);
    } else {
      // F6O telefon şeridinde hücre geniş (72): ikon 8, sayı ikondan 6 px sonra
      const stat = !!hd.v2?.stat,
        ti = band && !stat ? 5 : 8,
        tn = band && !stat ? 22 : 24;
      this.pixIcon(T.x + ti + (merged ? 2 : 0), T.y + (T.h - 12) / 2, TICKET, tkCol);
      this.kills = this.add
        .text(T.x + ti + tn, T.y + T.h / 2, '0', {
          fontFamily: FONT_PIX,
          fontSize: '16px',
          color: merged ? COL.paperInk : COL.ink,
        })
        .setOrigin(0, 0.5);
    }
    const pauseHit = this.pauseButton(hd.pause.x, hd.pause.y, hd.pause.w, hd.pause.h, right ? B.h : 0);
    if (hd.esc) {
      if (right)
        // F6I: Esc molanın hücresinde alt satırda küçük yazı (kutusuz; "ÇAR · 24. KAT" ile aynı satır ve stil)
        this.add
          .text(hd.pause.x + hd.pause.w / 2 - 2, B.y + B.h - 7, 'Esc', {
            fontFamily: FONT_BODY,
            fontSize: Access.fs(12),
            fontStyle: '800',
            color: KIT.soft,
          })
          .setOrigin(0.5, 1);
      else keyCap(this, hd.esc.x, hd.esc.y, 'Esc', hd.esc.h);
    }
    this.bindHudTips(pauseHit);
    // gündem rozeti: ticketın solunda, mola ile dikey ortalı (HUD v2: kendi 44×44 alanı, rozet kabı alanın +12/+10'unda)
    // F5J: HUD v2'de rozet yok (gün/lanet/gündem çipleri aynı bilgiyi taşır, dokununca şeritte açıklama)
    if (!hd.v2) {
      this.agFixed = { x: T.x - 8 - 22, y: hd.pause.y + hd.pause.h / 2 - 2 };
      this.buildAgendaBadge(0);
    }
    // H) tuş ipuçları: Ayarlar "Tuş ipuçları" (varsayılan ilk 3 mesai; ui/key-hint-pref.ts)
    if (hd.keys && keyHintsShown(Access.keyHints, 'hud', Save.data.runs ?? 0)) {
      const kb = Controls.binds; // T34B: atanan tuşlar (varsayılan W A S D / E / Esc)
      const items: KeyItem[] = [[MOVE_ACTS.map((a) => keyLabel(kb[a])), 'Hareket']];
      if (this.g.ultiBar) items.push([[keyLabel(kb.ulti)], 'Ulti']);
      items.push([['Esc'], 'Mola']);
      // HUD v2: sol sütunda çiplerin altında, sola yaslı
      this.keyRow = hd.v2
        ? keyHints(this, items, hd.keys.x, hd.keys.y + 1, 'left')
        : keyHints(this, items, hd.keys.x + hd.keys.w, hd.keys.y + 1, 'right');
    }
  }
  /**
   * F6I bilgi balonları (HUD): kimlik, can, terfi, bilet, saat, mola. PC'de üstüne gelince, dokunmada basılı tutunca
   * (ui/hover-tip.ts). Metin ekrandaki veriden (ad, unvan, sayılar); yeni mizah satırı yok.
   */
  private bindHudTips(pauseHit: Phaser.GameObjects.GameObject) {
    const hd = layout.current.hud,
      g = this.g,
      P = PERSONA[g.persona],
      zone = (r: { x: number; y: number; w: number; h: number }) =>
        this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0),
      // balon bölgenin ekrandaki yerine (T20'den beri satırlar kaymaz; z.y yine okunur)
      tip = (r: { x: number; y: number; w: number; h: number }, text: () => TipText | null) => {
        const z = zone(r);
        this.tips.bind(z, { anchor: () => ({ ...r, y: z.y }), text });
      };
    tip(hd.portrait, () => ({ title: P.lakap, body: g.title }));
    tip(hd.hp, () => ({ title: 'Can', body: `${Math.ceil(Math.max(0, g.p.hp))} / ${Math.ceil(g.p.maxHp)}` }));
    tip(hd.xp, () => ({
      title: `SV ${g.p.level} · Terfi`,
      body:
        g.pendingLv > 1
          ? `${g.pendingLv} kart sırada`
          : g.terfiReady()
            ? 'TERFİ HAZIR'
            : `%${Math.floor(Math.min(1, g.p.xp / Math.max(1, g.p.xpNext)) * 100)}`,
    }));
    tip(hd.ticket, () => ({ title: 'Ticket', body: `Kapatılan: ${g.p.kills}` }));
    tip(hd.clock, () => ({ title: 'Mesai saati', body: `${this.clock.text} · 09:00–18:00` }));
    const pr = { ...hd.pause, h: hd.clock.h };
    this.tips.bind(pauseHit, {
      anchor: () => pr,
      text: () => ({ title: 'Mola', body: hd.esc ? 'Esc · Ses · Ayarlar' : 'Ses · Ayarlar' }),
    });
  }
  /** F5V birleşik şeritte terfi yazısının sığacağı genişlik (0: sığdırma yok) */
  private xpLblRoom = 0;
  /**
   * F5V: terfi yazısını çubuğa sığdır (dar telefonda bilet hücresine taşmasın): 12 → 10 px; "TERFİ HAZIR" yine
   * sığmazsa "TERFİ" (hazır hâli çubuğun dolu + parlaması zaten gösterir); "TERFİ ×2" sığmazsa "×2".
   */
  /** T34A: gövde yazısını genişliğe sığana dek 1 px küçült (taban `MIN_READ_PX`); sığmazsa harf aralığı kalkar. */
  private fitBody(t: Phaser.GameObjects.Text, maxW: number) {
    for (let f = parseFloat(String(t.style.fontSize)); t.width > maxW && f > MIN_READ_PX;)
      t.setFontSize(`${--f}px`);
    if (t.width > maxW) t.setLetterSpacing(0);
    return t;
  }

  /** T34A: piksel yazı genişliğe sığmazsa 8'lik basamakla küçülür (en az 16; tam sayı ölçek kuralı). */
  private fitPix(t: Phaser.GameObjects.Text, maxW: number, probe?: string) {
    const keep = t.text;
    if (probe) t.setText(probe);
    for (let f = parseFloat(String(t.style.fontSize)); t.width > maxW && f > 16;)
      t.setFontSize(`${(f -= 8)}px`);
    if (probe) t.setText(keep);
  }

  private fitXpLbl(lbl: string) {
    const t = this.xpLbl,
      room = this.xpLblRoom;
    // T34A: okunurluk tabanının (12) altına küçülmez; sığmazsa kısa metin
    const f0 = readPx(12, Access.big);
    t.setData('t', lbl).setFontSize(f0).setText(lbl);
    if (!room) return;
    for (let f = f0 - 1; t.width > room && f >= MIN_READ_PX; f--) t.setFontSize(f);
    if (t.width > room && lbl !== 'TERFİ') {
      t.setFontSize(f0).setText(lbl.startsWith('TERFİ ×') ? lbl.slice(6) : 'TERFİ'); // T6: sayı "×2" kalır
      for (let f = f0 - 1; t.width > room && f >= MIN_READ_PX; f--) t.setFontSize(f);
    }
    t.setVisible(t.width <= room + 4); // 320: bilet sayısının altına girmesin (çubuk zaten söylüyor)
  }
  /** F5L: unvanın kendi satırı (yatay küme); yoksa undefined */
  /** F5P: HUD büst portresi (test: kırpma penceresi `pf`) */
  hudBust?: Phaser.GameObjects.Image;
  private titleRow?: { x: number; y: number; w: number; h: number };
  /** unvan satırına sığdır: 12 → 11 px, yine sığmazsa "…" (adla ya da canla hiç çakışmaz; tamamı terfi kartında) */
  private fitTitle() {
    const r = this.titleRow,
      t = this.titleTxt;
    if (!r) return;
    let s = this.g.title;
    const f0 = readPx(12, Access.big);
    t.setFontSize(f0).setText(s);
    for (let f = f0 - 1; t.width > r.w && f >= MIN_READ_PX; f--) t.setFontSize(f);
    while (s.length > 1 && t.width > r.w) t.setText((s = s.slice(0, -1)).trimEnd() + '…');
  }
  /** köşe HUD'unda unvan adın sağına sığmıyorsa gizlenir */
  private fitCornerTitle() {
    const n = this.cornerName;
    if (!n) return;
    this.titleTxt.setVisible(n.x + n.width + 8 <= this.titleTxt.x - this.titleTxt.width);
  }
  /**
   * Ulti düğmesi (docs/ux/ulti-and-choices.md §2, docs/ux/layout-system.md §4): telefonda SOL alt Ø64 (Cenk 2026-12-01:
   * sağ elle sürüklerken parmağın altında kalıyordu), dokunma 80×80 (SE 72), tablet Ø72; masaüstünde fareyle SOL orta
   * Ø80, altında "E" kapağı + ulti adı; Ayarlar "Ulti düğmesi" Sol/Sağ aynalar (`ui/ulti-place.ts`). `pointerdown` ile.
   * GameScene'e alanını bildirir (orada başlayan parmak joystick olmaz; taraf değişince alan da taşınır).
   * Kart/mola/ara sahne/boss girişi/mesai sonunda gizli; otomatik ulti açıkken soluk ve "OTO" (F6R, `ultiButtonLook`).
   */
  private buildUltiButton() {
    if (!this.g.ultiBar) return;
    const side = Access.ultiSide,
      u = ultiPlace(layout.current, side),
      half = u.hit / 2,
      r = u.d / 2;
    const face = new UltiFace(this, r),
      icon = this.add.image(0, 0, ultiIcon(this, this.g.persona)).setScale(u.d >= 72 ? 3 : 2),
      c = this.add.container(u.cx, u.cy, [face.img, icon]).setDepth(8);
    if (u.key) {
      // masaüstü (fare): halkanın altında "E" tuş kapağı + ulti adı (çubuk satırı yok, ilerleme halkanın kendisi)
      // F5P: kapak ve ad ultinin çapıyla orantılı (Ø56'da kapak 16, ad 11 px; düzen `ultiLabel` ile aynı)
      const lb = ultiLabel(u.d),
        ky = r + lb.gap + lb.cap / 2,
        capR = this.add.rectangle(0, ky, lb.cap, lb.cap, num(KIT.paperHi)).setStrokeStyle(2, num(KIT.ink)),
        capT = this.add
          .text(0, ky, keyLabel(Controls.binds.ulti), {
            fontFamily: FONT_BODY,
            fontSize: `${lb.font}px`,
            fontStyle: '800',
            color: COL.paperInk,
          })
          .setOrigin(0.5),
        name = this.add
          .text(0, ky + lb.cap / 2 + lb.nameGap, ultiText(this.g.persona).name, {
            fontFamily: FONT_BODY,
            fontSize: `${lb.font}px`,
            fontStyle: '800',
            color: '#8fb8ff',
            stroke: '#000',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0);
      c.add([capR, capT, name]);
      c.setData('cap', [capR, capT]);
      c.setData('name', name);
    } else if (!this.sys.game.device.input.touch) {
      // fare + şerit HUD (telefon boyutlu pencere): üst köşede küçük "E" kapağı
      const capR = this.add.rectangle(-30, -30, 16, 16, num(KIT.paperHi)).setStrokeStyle(2, num(KIT.ink)),
        capT = this.add
          .text(-30, -30, keyLabel(Controls.binds.ulti), {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: COL.paperInk,
          })
          .setOrigin(0.5);
      c.add([capR, capT]);
      c.setData('cap', [capR, capT]);
      c.setData('capSide', true);
    }
    c.setSize(half * 2, half * 2).setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, half * 2, half * 2),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    c.on('pointerdown', () => this.g.pressUlti());
    if (u.key) {
      // masaüstü: çubuk satırı yok; halkanın üstüne gelince ad + işlev balonu (şeritteki ultiBarHelp'in karşılığı).
      // F6I ortak balon (ui/hover-tip.ts); ulti dokunmada basılı tutmayla açılmaz (basış ultiyi tetikler)
      this.tips.bind(c, {
        anchor: () => {
          const b = this.ubtn,
            bx = b?.x ?? u.cx,
            by = b?.y ?? u.cy;
          return { x: bx - half, y: by - half, w: half * 2, h: half * 2 };
        },
        text: () => ({ title: ultiText(this.g.persona).name, body: this.ultiDesc() ?? this.ultiNeutral() }),
        side: 'right',
        hold: false,
      });
    }
    this.ultiRd = new UltiReady();
    this.ultiRt = this.g.rt;
    this.ubtn = {
      c,
      face,
      icon,
      key: '',
      shake: 0,
      x: u.cx,
      y: u.cy,
      half,
      r,
      side: '' as UltiSide | '',
      rd: new UltiReadyView(this, c, r, this.g.persona),
      name: c.getData('name') as Phaser.GameObjects.Text | undefined,
    };
    this.placeUltiButton(side);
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
  /** Ulti düğmesini tarafa yerleştir (köşedeki E kapağı ekranın iç tarafına bakar). */
  private placeUltiButton(side: UltiSide) {
    const b = this.ubtn;
    if (!b || b.side === side) return;
    b.side = side;
    b.x = ultiPlace(layout.current, side).cx;
    b.c.setX(b.x);
    if (b.name) {
      // F5J: uzun ulti adı ekran kenarından taşmasın (PC 960'ta "Emekli Dilekçesi" sol kenarda kesiliyordu)
      const E = layout.current.edge,
        hw = b.name.width / 2;
      b.name.setX(Math.round(Math.max(E.l + hw - b.x, Math.min(0, view(this).width - E.r - hw - b.x))));
    }
    if (!b.c.getData('capSide')) return;
    const cap = b.c.getData('cap') as Phaser.GameObjects.Components.Transform[] | undefined;
    cap?.forEach((o) => o.setX(side === 'L' ? 30 : -30));
  }
  /**
   * İlk-kez ipucunu kuyruğa al. Metin verilmezse onaylı metin (`data/hints.json`); onaysızken hiçbir şey olmaz.
   * Görülmüşse, headless testte ya da eğitimde alınmaz.
   */
  offerHint(id: HintId, text: string | null = hintText(id)) {
    const g = this.g;
    if (!text || g.manual || g.tutorial || hintSeen(this.tipFlags(), id)) return false;
    return this.hq.push(id, text);
  }
  /** görülmüş ilk-kez ipucu bayrakları (`Save.data.tips`; yoksa açar). Tek erişim noktası (ADR 0016 mandalı). */
  private tipFlags(): string[] {
    return (Save.data.tips ??= []);
  }
  /** ipuçlarını görüldü say ve yaz (bayrak `flagOf`) */
  private markTips(ids: readonly HintId[]) {
    const tips = this.tipFlags();
    for (const id of ids) {
      const k = flagOf(id);
      if (!tips.includes(k)) tips.push(k);
    }
    Save.write();
  }
  /** İlk hazır: tek seferlik nötr sistem ipucu (onaylı satır, bayrak 'ulti'); otomatik ultide yok. */
  private ultiTip() {
    if (this.g.autoUlti()) return;
    // persona başına ilk dolum: "<ad>: <işlev>" (ulti.json `desc`; Cenk 2026-12-01: ultinin ne yaptığı bilinmeli)
    const g = this.g,
      desc = this.ultiDesc(),
      k = `ulti:${g.persona}`,
      tips = (Save.data.tips ??= []);
    if (desc && !tips.includes(k) && !g.manual && !g.tutorial) {
      tips.push(k);
      Save.write();
      if (this.hq.push('ultiReady', `${ultiText(g.persona).name}: ${desc}`)) return;
    }
    this.offerHint('ultiReady', this.ultiNeutral());
  }
  /** ulti işlev tanımı (onaylı `ulti.json` persona `desc`, `systems/ulti.ts ultiDesc`); yoksa null (nötr metne düşülür) */
  private ultiDesc(): string | null {
    return ultiDesc(this.g.persona)?.desc ?? null;
  }
  /**
   * Genel "ulti hazır" satırı: onaylı `hints.json` `ultiReady` (konum sözcüğü düğmenin tarafına göre: varsayılan sol
   * alt), yoksa nötr sistem satırı.
   */
  private ultiNeutral() {
    const t = hintText('ultiReady');
    if (t) return Access.ultiSide === 'L' ? t.replace('sağ altta', 'sol altta') : t;
    return this.sys.game.device.input.touch ? 'Çubuk doldu. Düğmeye bas.' : "Çubuk doldu. E'ye bas.";
  }
  /** Ulti çubuğuna dokun → bildirimde ad + işlev; PC hover → 120 ms sonra balon. */
  private ultiBarHelp(x: number, y: number, w: number, h: number) {
    const g = this.g,
      body = () => this.ultiDesc() ?? this.ultiNeutral(),
      hit = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerup', () => {
      if (!this.tips.swallow(hit)) g.banner(ultiText(g.persona).name, body());
    });
    // F6I ortak balon: PC'de üstüne gelince, dokunmada basılı tutunca
    this.tips.bind(hit, {
      anchor: () => ({ x, y: y + insets().top, w, h }),
      text: () => ({ title: ultiText(g.persona).name, body: body() }),
    });
    return hit;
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
    // T21: boss sahadayken ve sakin payında ipucu toast'ı da bekler (bildirim yok; boss çubuğu yığının en altında kalır)
    const blocked =
      g.over ||
      g.choosing ||
      g.cutting ||
      g.paused ||
      g.revealing ||
      !!g.tut ||
      !!this.bannerBox?.active ||
      hushed(g.hushNow());
    const f = this.hq.tick(this.game.loop.delta, blocked);
    if (f.flag) this.markTips([f.flag]);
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
      this.fitStripText(t);
      box
        .setPosition(t.x, t.y - 1)
        .setSize(t.width + 2, t.height + 2)
        .setOrigin(0.5, 0);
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
      t = this.time.now;
    const ub = this.ub;
    if (ub) {
      const target = U.shown,
        k0 = ub.k;
      ub.k = on || target < ub.k ? target : ub.k + (target - ub.k) * 0.25;
      ub.fill.width = Math.round(ub.w * Math.min(1, ub.k));
      const gain = !on && ub.k > k0 + 0.002;
      // Faz C §2.5: hazırken tam dolu cyan, etiket HAZIR (cyan); nabız yok (dikkat düğmede)
      ub.fill.fillColor = ready && !auto ? ULTI_CYAN : on ? 0xbcd4ff : ULTI_FILL;
      ub.glow.setAlpha(gain ? 0.35 : 0);
      const name = ultiText(g.persona).name,
        label = on ? name : auto ? 'OTO' : ready ? 'HAZIR' : name;
      if (ub.lbl.text !== label) ub.lbl.setText(label);
      color(ub.lbl, auto && !on ? COL.muted : ready && !on ? '#4fd3ff' : '#8fb8ff');
    }
    const b = this.ubtn;
    if (!b) return;
    this.placeUltiButton(Access.ultiSide);
    // Faz C hazır durum makinesi: oyun saatiyle (overlay'de durur), boss girişi/ağır çekimde hatırlatma ertelenir
    const overlay = g.over || g.choosing || g.cutting || g.paused || g.revealing || !!g.tut,
      // F6R: otomatik ultide de görünür (soluk, "OTO"); gizli yalnız overlay'de
      look = ultiButtonLook({ auto, ready, on, overlay }),
      show = look.show,
      ev = this.ultiRd.update({
        pct: U.shown * 100,
        ready: ready && !on,
        auto,
        overlay,
        bossIntro: g.slowmo > 0,
        dt: overlay ? 0 : Math.max(0, g.rt - this.ultiRt), // simülasyon saati: kart/mola/hit-stop'ta durur
      });
    for (const e of ev)
      if (e.k === 'ready') b.rd.onReady(t);
      else {
        b.rd.onRemind(t);
        Haptic.light(); // ses yok, balon yok (K8)
      }
    this.ultiRt = g.rt;
    const vis = this.ultiRd.visual;
    b.rd.update(on ? 'fill' : vis, t, show && !on && !auto);
    if (b.name) {
      // PC: hazırken ad yerine "HAZIR" (cyan, harf aralığı 1,5); otomatikte "OTO" (soluk, şeritteki etiketle aynı)
      const want = look.label === 'name' ? ultiText(g.persona).name : look.label;
      if (b.name.text !== want) {
        b.name.setLetterSpacing(want === 'HAZIR' || want === 'OTO' ? 1.5 : 0);
        b.name.setText(want);
        color(b.name, want === 'HAZIR' ? '#4fd3ff' : want === 'OTO' ? COL.muted : '#8fb8ff');
        // F5J kenar payı yazı genişliğine bağlı: yeniden yerleştir
        b.side = '';
        this.placeUltiButton(Access.ultiSide);
      }
    }
    b.c.setVisible(show).setAlpha(look.alpha);
    if (b.c.input) b.c.input.enabled = show;
    g.ultiZone = show ? { x: b.x - b.half, y: b.y - b.half, w: b.half * 2, h: b.half * 2 } : null;
    if (!show) return;
    // hazır değilken basış: 2 kare 3 px yatay titreme + halka bir an kırmızı
    const sx = b.shake > 0 ? (b.shake % 2 ? 3 : -3) : 0;
    if (b.shake > 0) b.shake--;
    b.c.setX(b.x + sx);
    // ikon: dolarken %55 gri, ≥%75 %80, hazır/aktif tam (§2.2-3); halka hep tam (ilerleme okunur)
    const near = vis === 'near';
    b.icon.setAlpha(ready || on ? 1 : near ? 0.8 : 0.55);
    b.icon.setTint(ready || on ? 0xffffff : near ? 0xc8c8d4 : 0x8a8a96);
    // otomatikte hazır süsü yok (cyan halka/hale/flaş): `look.lit` yalnız elle modda
    const lit = look.lit,
      k = Math.min(1, U.shown),
      red = b.shake > 2,
      flash = lit && b.rd.flashing(t),
      key = `${Math.round(k * 100)}|${red}|${on}|${flash}|${k >= 0.75}|${lit}`;
    if (key === b.key) return;
    b.key = key;
    b.face.draw({
      k: red && k <= 0.001 ? 1 : k,
      ring: red ? 0xff5d73 : on ? 0xbcd4ff : lit ? ULTI_CYAN : ULTI_FILL,
      lit,
      flash,
    });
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
    if (this.agFixed) {
      this.agBadge.setPosition(this.agFixed.x, this.agFixed.y);
      this.fitCornerTitle();
      return;
    }
    this.agBadge.setX(Math.min(this.agMaxX, this.titleTxt.x + this.titleTxt.width + 8));
  }
  /** Mola panelindeki "Bugün" bölümleri: lanet, gündem, dünkü twist, sabah etkisi (zarar kırmızı ▼, ödül sarı ▲). */
  private todaySecs(): TodaySec[] {
    const g = this.g,
      ag = agendaOf(g.agenda),
      cu = curseOf(g.curse),
      M = g.morn && g.morn !== 'sakin' ? MORN[g.morn] : undefined,
      out: TodaySec[] = [];
    // sıra çiplerle aynı: LANET, GÜNDEM, DÜN (dünkü twist), SABAH
    if (cu)
      out.push({
        tag: 'LANET',
        title: cu.t,
        lines: [
          { s: cu.risk, tone: 'bad' },
          { s: cu.odul, tone: 'good' },
        ],
      });
    if (ag) out.push({ tag: 'GÜNDEM', title: ag.t, lines: effParts(ag.eff) });
    const N = g.mod ? NEXTFX[g.mod] : undefined;
    if (N) out.push({ tag: 'DÜN', lines: [{ s: N, tone: GOOD_FX.has(g.mod!) ? 'good' : 'bad' }] });
    if (M) out.push({ tag: 'SABAH', lines: [{ s: M.eff, tone: M.good ? 'good' : 'bad' }] });
    return out;
  }
  /** yolculukta saat: karakterin aracının saati (07:05 otobüs…), eğitimde 06:20 */
  private morningClock() {
    return this.g.ride ? (rideOf(this.g.persona).meta.split(' · ')[0] ?? '07:30') : '06:20';
  }
  /**
   * Şu anki oyun saati metni: HUD saatiyle aynı kaynak (fazla mesaide iş yüküne bağlı saat, eğitim/yolculukta sabah,
   * yoksa gün saati). Bildirim bandı, mola ve toplantı damgaları bunu kullanır (UX 2026-12-02 P1: fazla mesai
   * bantları sabit "17:00" diyordu: `g.t` başlıktan girişte 800'de donuk).
   */
  private nowClock() {
    return otClock(this.g) ?? (this.g.tutorial ? this.morningClock() : clockStr(this.g.t));
  }
  /** Küçük pixel simge (2 CSS px kare): '#' ana renk, '+' parlak, '-' koyu. */
  private pixIcon(x: number, y: number, rows: string[], c: { r: number; h: number; d: number }) {
    // T10: konum nesnede (çizim yerel); telefon şeridi boss ayaktayken kayınca ikon da kayar
    const g = this.add.graphics({ x, y });
    rows.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        const col = ch === '#' ? c.r : ch === '+' ? c.h : ch === '-' ? c.d : -1;
        if (col >= 0) g.fillStyle(col, 1).fillRect(i * 2, j * 2, 2, 2);
      }),
    );
    return g;
  }
  private updateHud() {
    const p = this.g.p,
      hr = Math.max(0, p.hp / p.maxHp);
    this.hp.width = this.hpW * hr;
    this.hp.fillColor = hr > 0.25 || Math.floor(this.time.now / 250) % 2 ? HP_C : 0xffb3bb; // az canda yanıp söner
    this.hpTxt.setText(String(Math.ceil(Math.max(0, p.hp))));
    // sayı kırmızı dolgunun üstündeyken beyaz + mürekkep kontur, boşalan krem yuvada düz mürekkep
    const over = this.leaf && this.hp.x + this.hp.width > this.hpTxt.x - this.hpTxt.width / 2;
    if (this.leaf && this.hpTxt.getData('on') !== over)
      this.hpTxt
        .setData('on', over)
        .setColor(over ? '#ffffff' : COL.paperInk)
        .setStroke(KIT.ink, over ? 4 : 0);
    this.survUpd?.();
    this.kills.setText(String(p.kills)); // kapatılan ticket (her düşman bir ticket)
    this.lvl.setText('SV ' + p.level);
    if (this.titleTxt.getData('t') !== this.g.title) {
      this.titleTxt.setData('t', this.g.title).setText(this.g.title);
      this.fitTitle();
      this.fitCornerTitle();
      this.placeAgendaBadge();
    }
    // T6: çubuk yalnız puanla gelen terfi beklerken dolu durur; ikramiye (zarf) beklerken gerçek ilerleme görünür
    const ready = this.g.terfiReady(),
      n = this.g.pendingLv,
      r = ready ? 1 : Math.min(1, p.xp / p.xpNext),
      pulse = 0.5 + 0.5 * Math.sin(this.time.now / 120),
      g = this.g,
      now = this.time.now,
      shown = this.juice ? this.juice.frame(hr, r, now, g.over || !!g.dying) : r,
      lp = this.juice?.pulse(now) ?? 0;
    this.xp.width = Math.round(this.xpW * shown);
    // T6: birden çok bekleyen terfi varsa sayısı (kartlar tek tek, aralarında nefes payıyla gelir)
    const lbl = n > 1 ? `TERFİ ×${n}` : ready ? 'TERFİ HAZIR' : n > 0 ? 'İKRAMİYE' : 'TERFİ';
    if (this.xpLbl.getData('t') !== lbl) this.fitXpLbl(lbl);
    // dolmak üzereyken (≥%85) ya da hazırken parlar
    this.xpGlow.setAlpha(
      Math.max(lp * 0.8, ready ? 0.35 + 0.35 * pulse : r >= 0.85 ? 0.15 + 0.2 * pulse : 0),
    );
    this.xp.fillColor = lp > 0.5 || (ready && pulse > 0.5) ? 0xfff3b0 : COL.postitN;
    this.hudBars.forEach((f) => f());
    this.updateUlti();
    this.pad?.update(this.time.now);
  }
  update() {
    Crash.guard('UI.update', () => this.frame());
  }
  private frame() {
    const p = this.g.p;
    if (!p) return;
    this.camTagStep();
    if (this.rebuild) {
      const g = this.g;
      const otCard = !!g.ot && !['horde', 'boss', 'dawn'].includes(g.ot.run.phase);
      if (!(
        g.choosing ||
        g.over ||
        g.revealing ||
        g.cutting ||
        g.tut ||
        this.intro?.active ||
        this.shiftBusy ||
        otCard
      )) {
        this.rebuild = false;
        Flow.refresh(this, { game: g });
        return;
      }
    }
    if (this.keyRow) {
      const g = this.g;
      this.keyRow.setVisible(!(g.choosing || g.paused || g.over || g.cutting || g.revealing));
    }
    this.updateMood();
    this.updateRide();
    this.clock.setText(this.nowClock()); // eğitim sabah metrobüste; fazla mesaide iş yüküne bağlı saat
    // boss varken saat kırmızı; Kilitçioğlu saati durdurunca turuncu yanıp söner
    const anyBoss = this.g.bosses.some((b) => !b.dead && !b.seg),
      base = this.leaf ? COL.paperInk : COL.ink;
    color(
      this.clock,
      this.g.hold
        ? Math.floor(this.time.now / 300) % 2
          ? this.leaf
            ? '#a8480a'
            : '#ff9a3c'
          : base
        : anyBoss
          ? this.leaf
            ? KIT.bad
            : '#ff5d73'
          : base,
    );
    // balonlar/boss okları dünya bu karede çizildikten sonra (create: GameScene postupdate, H2); Game güncellenmiyorsa
    // hemen
    this.overlayDue = true;
    if (!this.g.sys.isActive()) {
      this.overlayDue = false;
      this.worldOverlay();
    }
    this.updateHud();
    this.otUpd?.();
    this.holdBanner();
    this.tickHints();
    this.placeNotice();
  }
  /**
   * Overlay (terfi / Kapsam Dışı kartları, mola) açıkken bildirim bandı gizlenir ve süresi durur; kapanınca
   * kalan süresiyle devam eder. Playtest 2026-12-02 (faz3a 402-ipucu-*): "MESAİ BAŞLADI" bandı yarı saydam kart
   * zemininin arkasından "TERFİ!" başlığının üstüne biniyordu.
   */
  private holdBanner() {
    const box = this.bannerBox,
      g = this.g,
      held = !!this.cards?.active || !!this.pauseBox?.active || g.choosing || g.paused;
    // F5L yığın: arkadaki kartlar da gizlenir, sayaçları durur
    for (const b of this.noticeStack)
      if (b.active && b.visible === held) {
        b.setVisible(!held);
        const ev = b.getData('ev') as Phaser.Time.TimerEvent | undefined;
        if (ev) ev.paused = held;
      }
    if (!box?.active) return;
    if (box.visible === !held) return;
    box.setVisible(!held);
    if (this.bannerTimer) this.bannerTimer.paused = held;
    if (this.heroEv) this.heroEv.paused = held;
  }
  /**
   * Seçim yapıldı ('chosen'): damgalı katman 120 ms'de söner (girdi hemen kapanır), damgasız (test `G.choose`,
   * evrim) hemen kapanır.
   */
  private closeCards() {
    const c = this.cards;
    if (!c) return;
    this.cards = undefined;
    if (!c.getData('stamped') || !c.active) return void c.destroy();
    c.each((o: Phaser.GameObjects.GameObject) => o.disableInteractive?.());
    this.tweens.add({ targets: c, alpha: 0, duration: CARDS_OUT, onComplete: () => c.destroy() });
  }
  /** Boss giriş kartı (prototipteki #bossIntro): boss rengi çerçeve, sprite, "BOSS · saat", ad, alıntı; 2,6 sn. */
  /** gösterilen mesai sonu kartı sayısı (test) */
  shiftEnds = 0;
  /** HUD'daki etki çipi satırı sayısı ("+N etki" dahil; test) */
  chipCount = 0;
  /**
   * Mesai sonu kartı: dünya donuk, büyük "18:00" saati, kırmızı "MESAİ BİTTİ" damgası, günün ticket'ları ve
   * seviyesi. 0,6 sn sonra dokununca ya da 2,8 sn'de kapanır, ardından akşam kapanışı (onDone).
   * Test modunda (?test) 0,3 sn'de kendiliğinden kapanır.
   */
  private showShiftEnd(m: { kills: number; level: number; onDone: () => void }) {
    const { width: W, height: H } = view(this),
      fast = Audio.silent;
    this.shiftEnds++;
    this.shiftBusy = true;
    this.cards?.destroy();
    const dim = this.add.rectangle(0, 0, W, H, 0x0c0914, 0).setOrigin(0).setInteractive();
    // takvim yaprağı (HUD saatinin büyüğü): kırmızı cilt, büyük saat, kaşe, altında günün dökümü
    const cw = Math.min(340, W - 40),
      x0 = Math.round(W / 2 - cw / 2),
      top = Math.round(H * 0.3) - 84,
      mid = Math.round(W / 2);
    const clock = this.add
      .text(mid, top + 20, '18:00', {
        fontFamily: FONT_PIX,
        fontSize: '72px',
        fontStyle: '700',
        color: KIT.ink,
      })
      .setOrigin(0.5, 0);
    const stamp = stampImg(this, 'MESAİ BİTTİ')
      .setPosition(mid, top + 140)
      .setAlpha(0);
    const sub = this.add
      .text(mid, top + 194, 'Zombiler monitörlerine döndü. Sen kapıya.', {
        fontFamily: FONT_BODY,
        fontSize: '16px',
        color: KIT.soft,
        align: 'center',
        // iki cümle iki satır (tek kelime alta düşmesin)
        wordWrap: { width: Math.min(256, cw - 24) },
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const stats = this.add
      .text(mid, sub.y + sub.height + 14, `${m.kills} ticket kapatıldı · SV ${m.level}`, {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: KIT.ink,
        align: 'center',
        wordWrap: { width: cw - 24 },
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const ch = Math.round(stats.y + stats.height + 20 - top),
      leaf = this.add
        .container(0, 12, [
          panel(this, 'paper', x0, top, cw + CARD_DROP, ch + CARD_DROP),
          this.add.rectangle(x0 + 3, top + 3, cw - 6, 9, num(KIT.red)).setOrigin(0),
          this.add.rectangle(x0 + 2, top + 12, cw - 4, 2, num(KIT.ink)).setOrigin(0),
          clock,
        ])
        .setAlpha(0);
    const c = this.add.container(0, 0, [dim, leaf, stamp, sub, stats]).setDepth(100);
    this.tweens.add({ targets: dim, fillAlpha: 0.82, duration: 260 });
    this.tweens.add({ targets: leaf, alpha: 1, y: 0, duration: 300, ease: 'Back.Out' });
    this.tweens.add({
      targets: stamp,
      alpha: 1,
      scale: { from: 4, to: 2 },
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
      this.shiftBusy = false;
      m.onDone();
    };
    if (fast) this.time.delayedCall(300, close);
    else {
      this.time.delayedCall(600, () => dim.once('pointerup', close));
      this.time.delayedCall(2800, close);
    }
  }
  /** Yaklaşan boss'un sahne sayfasını getir, oynamış olanı bırak (systems/entrance-plan.ts `entrancesAhead`). */
  private warmBoss(force: string[] = []) {
    const g = this.g;
    if (g.over || this.intro || !g.timeline) return;
    const run = g.ot?.run;
    const types = entrancesAhead({
      near: g.ot ? [] : g.timeline.peek(g.t, g.t + WARM_AHEAD),
      interview: !!g.iv,
      finalNear: !!run?.final && g.ot?.rule?.end === 'sizi' && !!g.iv,
      otBoss: run?.bossType,
    });
    warmEntrance(this, [...types, ...force]); // `force`: kare araçları (tools/playtests)
  }
  /**
   * Boss VS girişi (vizyon §7, ADR 0018 §6, kart F2A; ui/vs-intro.ts): çapraz bölme, boss sağ üstte, kahraman sol
   * altta (PC: sol/sağ); boss sözü, sonra kahramanın cevabı kendi yarısında. Dünya durur (GameScene.holdForReveal,
   * saat kilidi `intro`); süre `systems/encounter.ts vsPlan` (2,5 sn hedef, iki laf okunmuyorsa READ normuyla uzar;
   * kısa sürüm ≤ 1 sn). Ardından spawnBoss'un ağır çekimi sürer. T30: 0,4 sn sonra dokunuş ya da Enter/Space/Esc kartı
   * geçer, ağır çekimi de bitirir.
   */
  private showBossIntro(m: BossIntroMsg) {
    try {
      this.intro?.destroy();
      // T21: boss'un ilk-kez ipuçları (gündem maddesi, halka, kepçe) dövüşte toast değil, burada plakada
      const tips = this.introTipList(m);
      this.intro = buildVsIntro(this, m, {
        persona: this.g.persona,
        hold: (on, ms) => this.g.holdForReveal(on, ms),
        plate: (w) => (m.mod ? this.modPlate(m.mod, 0, w, parseInt(bossHex(m.type).slice(1), 16)) : null),
        tips: tips.map((t) => t.text),
        done: (c) => {
          if (this.intro === c) this.intro = undefined;
        },
        // T30: geçilince boss ağır çekimi de biter (oyun hemen normal hız); halka, ok ve ipucu kaydı normal yoldan
        skip: () => {
          this.g.slowmo = 0;
        },
      });
      // sütuna sığmadıysa (dar ekran) görüldü sayılmaz: sonraki karşılaşmada yeniden denenir
      const shown = tips.slice(0, (this.intro.getData('tipsShown') as number) || 0);
      this.intro.setData(
        'tips',
        shown.map((t) => t.id),
      ); // test
      if (shown.length) {
        for (const t of shown) this.hq.drop(t.id);
        this.markTips(shown.map((t) => t.id));
      }
    } catch (err) {
      // kart kurulamadı: dünya giriş kilidinde kalmasın (T2); testte hata yine fırlar
      this.intro?.destroy();
      this.intro = undefined;
      this.g.holdForReveal(false);
      if (Crash.test) throw err;
      Crash.report(err, 'UI.bossIntro');
    }
  }
  /**
   * T21: giriş kartına iliştirilecek ilk-kez ipuçları (onaylı metin; systems/intro-tips.ts). Headless testte ve eğitimde
   * yok (`offerHint` ile aynı kural); test `introTipsForce` ile açar.
   */
  introTipsForce = false;
  private introTipList(m: BossIntroMsg): { id: HintId; text: string }[] {
    const g = this.g;
    if (g.tutorial || (g.manual && !this.introTipsForce)) return [];
    return introTips({ type: m.type, mod: !!m.mod, short: m.short, seen: this.tipFlags() }).flatMap((id) => {
      const text = (F2_HINT_IDS as readonly string[]).includes(id) ? f2Hint(id as F2HintId) : hintText(id);
      return text ? [{ id, text }] : [];
    });
  }
  /** Gündem maddesi plakası: sol üst köşe orijinli container (genişlik `w`, yükseklik içeriğe göre, en az 58). */
  private modPlate(mod: { name: string; line: string }, _cx: number, w: number, col: number) {
    const c = this.add.container(0, 0),
      x0 = 16,
      lab = this.add
        .text(x0, 9, 'GÜNDEM MADDESİ', {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: KIT.soft,
        })
        .setLetterSpacing(1),
      nm = this.add.text(x0, 23, mod.name, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(17),
        fontStyle: '800',
        color: KIT.ink,
        wordWrap: { width: w - x0 - 12 },
      }),
      ln = this.add.text(x0, nm.y + nm.height + 1, mod.line, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(13),
        color: KIT.soft,
        wordWrap: { width: w - x0 - 12 },
      }),
      h = Math.max(58, Math.ceil(ln.y + ln.height + 10));
    // arayüz v3: evrak kâğıdı (kontur + sert gölge kit parçasında), solda boss renginde şerit
    c.add([
      panel(this, 'paper', 0, 0, w + CARD_DROP, h + CARD_DROP),
      this.add.rectangle(2, 2, 6, h - 4, col).setOrigin(0),
      this.add.rectangle(8, 2, 2, h - 4, num(KIT.ink)).setOrigin(0),
      lab,
      nm,
      ln,
    ]);
    return c.setSize(w, h);
  }
  /**
   * Konuşma balonları ve uçan yazılar — prototipteki overlay(): dünya konumu ekrana çevrilir. FB6: balon pixel dilinde
   * (ui/bubble-art.ts): yazı pikseli = sprite pikseli, çerçeve/kuyruk/yazı cihaz pikseli ızgarasında; ekran
   * kenarında güvenli alana kenetlenir, kuyruk konuşanın üstüne kayar.
   */
  /** Dünya üstü katman: kamera bu karenin konumuna, önce boss plakaları (balonlar plakayı ve boss'u engel sayar; FB5). */
  private worldOverlay() {
    if (!this.g.p) return;
    // worldView normalde render'da güncellenir; burada kurmazsak bir kare eski kalır (Cenk 2026-12-01). lerp 1: ikinci
    // çağrı (render) aynı sonuç
    this.g.cameras.main.preRender();
    this.drawBossUi();
    this.heroGuard();
    this.drawWaveWarn();
    this.drawOverlay();
  }
  /** F6I: ilk konumdaki kart sonradan boss çubuğuna ya da oyuncuya binerse (ikisi de hareket eder) beklemeden yuvaya
   * kayar; aksiyon ve boss canı örtülmez */
  private heroGuard() {
    const b = this.bannerBox;
    if (!b?.active || !b.getData('hero')) return;
    const w = b.getData('w') as number,
      h = b.getData('h') as number,
      over = (o: { x: number; y: number; w: number; h: number }) =>
        o.x < b.x + w && o.x + o.w > b.x && o.y < b.y + h && o.y + o.h > b.y,
      cam = this.g.cameras.main,
      k = uiK(),
      p = this.g.p,
      pr = p
        ? {
            x: ((p.x - cam.worldView.x) * cam.zoom) / k - 16,
            y: ((p.y - cam.worldView.y) * cam.zoom) / k - 40,
            w: 32,
            h: 56,
          }
        : null;
    if ((this.bossBar?.visible && over(this.bossBar.rect)) || (pr && over(pr))) {
      this.heroEv?.remove();
      this.heroCut = true;
      this.heroRise(b);
    }
  }
  /** F6I: son kart ilk konumdan erken kaydı (boss çubuğu/oyuncu geldi; testler okur) */
  heroCut = false;
  private drawOverlay() {
    const g = this.g,
      cam = g.cameras.main,
      wv = cam.worldView,
      k = uiK(),
      zd = cam.zoom, // dünya px → cihaz px
      z = zd / k, // dünya px → mantıksal px (uçan yazılar)
      { width: W, height: H } = view(this),
      o = this.ovG,
      u0 = artPx(zd, layout.current.dpr, Access.big),
      uMin = artBase(zd, layout.current.dpr),
      fs = `${(PIX_EM * u0) / k}px`,
      E = layout.current.edge,
      // güvenli alan (cihaz px): çentik/kenar payı + 2 u
      left = Math.ceil((E.l * k) / u0) * u0 + 2 * u0,
      right = Math.floor(((W - E.r) * k) / u0) * u0 - 2 * u0,
      // F5G: bildirim şeridi görünürken balonlar onun altında kalır (şeridin üstüne binmez)
      top = Math.ceil((Math.max(this.bandNow(), this.stripBottom ? this.stripBottom + 4 : 0) * k) / u0) * u0,
      bottom = Math.floor(((H - E.b) * k) / u0) * u0 - 2 * u0,
      // F5K: balon en çok ekranın %60'ı; oyuncunun çevresi serbest alan (KEEP_R mantıksal px)
      // (yatay ekranda kısa kenara göre ölçekli: 960×540'ta balon yarım ekranı kaplamaz)
      maxBox = Math.min(right - left - u0, Math.floor(Math.min(W, 1.2 * H) * k * BUBBLE_MAX_FRAC)),
      keep = g.p
        ? { x: speakerScreen(g.p.x, wv.x, zd), y: speakerScreen(g.p.y, wv.y, zd), r: KEEP_R * k }
        : null,
      fill = (cs: Cell[], dx: number, dy: number, a: number) => {
        for (const c of cs)
          o.fillStyle(c.c, (c.a ?? 1) * a).fillRect((dx + c.x) / k, (dy + c.y) / k, c.w / k, c.h / k);
      };
    o.clear();
    this.bubbleRects = [];
    let bi = 0;
    // FB4/FB5: balonlar üst üste binmez; önce boss/kahraman/NPC yerini alır, çakışan balon yana ya da üste kayar
    // (kuyruksuz). Kahraman ve boss sprite'ı ile boss plakası da engel. Engelin sahibi (`own`) kendi balonunu itmez.
    type Box = { x: number; y: number; w: number; h: number; own?: object; bubble?: boolean };
    const wr = (b: Pick<Phaser.Geom.Rectangle, 'x' | 'y' | 'width' | 'height'>, own: object): Box => ({
      x: (b.x - wv.x) * zd,
      y: (b.y - wv.y) * zd,
      w: b.width * zd,
      h: b.height * zd,
      own,
    });
    const placed: Box[] = [];
    for (const [e, r] of this.plates) placed.push({ ...r, own: e });
    // E2: grup uyarı rozetleri de engel (balon rozetin üstüne binmez)
    for (const r of this.warnProbe) placed.push({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k });
    if (this.g.ps?.active) placed.push(wr(heroBody(this.g.ps), this.g.p));
    // F5S: görünür joystick tabanı da engel
    const pr = this.pad?.rect;
    if (pr) placed.push({ x: pr.x * k, y: pr.y * k, w: pr.w * k, h: pr.h * k });
    // F5J: ulti düğmesi de engel (PC'de NPC balonu halkanın arkasına giriyordu)
    if (this.ubtn?.c.visible) {
      const ub = this.ubtn;
      placed.push({
        x: (ub.x - ub.half) * k,
        y: (ub.y - ub.half) * k,
        w: 2 * ub.half * k,
        h: 2 * ub.half * k,
      });
    }
    for (const e of this.plates.keys()) if (e.spr?.active) placed.push(wr(e.spr.getBounds(), e));
    // F5K: lanet/gündem çipleri de engel (PC'de sol sütun üst bandın altına iner)
    for (const c of this.chipObjs)
      if (c.active && c.visible)
        placed.push({
          x: c.x * k,
          y: c.y * k,
          w: (c.getData('w') as number) * k,
          h: (c.getData('h') as number) * k,
        });
    const order = [...g.bubbles].sort((a, b) => BUBBLE_RANK[a.style] - BUBBLE_RANK[b.style]);
    for (const b of order) {
      const t =
        this.bubbleTexts[bi] ??
        (this.bubbleTexts[bi] = this.add.text(0, 0, '', { fontFamily: FONT_PIX, fontSize: fs }).setDepth(-1));
      bi++;
      const accent =
          b.style === 'hero'
            ? this.pcol
            : b.style === 'npc'
              ? COL.postitN
              : b.style === 'boss'
                ? parseInt((b.color ?? '#ff5d73').slice(1), 16)
                : 0,
        tone = bubbleTone(b.style, accent),
        age = (b.life ?? b.t) - b.t;
      // vurgulu satır ({red}/{shake}/{fade}, sonda "—"): düz yazı gizli, parça parça RichText
      const mkRich = (uu: number) => {
        const r = new RichText(
          this,
          0,
          0,
          { fontFamily: FONT_PIX, fontSize: `${(PIX_EM * uu) / k}px`, color: tone.ink },
          Infinity,
          tone.hot,
          BUBBLE_FADE_A,
        )
          .setText(noLigature(b.text))
          .setDepth(-1);
        if (r.parsed.cuts.length) r.jolt(0.25); // lafı yarıda kesildi
        this.richOf.set(b, r);
        this.richU.set(b, uu);
        return r;
      };
      let rich = this.richOf.get(b);
      if (!rich && hasMarkup(b.text)) rich = mkRich(u0);
      // F5K: yazı genişliği tam satırdan, u0'da (hızlı yazımda kutu sabit kalır; pixel font genişliği u ile orantılı);
      // balon ekranın %60'ını aşacaksa iki dengeli satıra kırılır (metin aynen)
      const maxText = maxBox - bubbleBox(tone, 0, u0).w;
      let fullW = this.bubbleW.get(b),
        lines = this.bubbleL.get(b) ?? 1;
      if (fullW === undefined || this.bubbleWfs.get(b) !== fs) {
        if (rich) {
          const r0 = this.richU.get(b) ?? u0;
          rich.setWrap(Infinity);
          fullW = (rich.width * k * u0) / r0;
          let wrap = Infinity;
          if (fullW > maxText) {
            wrap = Math.min(maxText, Math.ceil(fullW * 0.55));
            rich.setWrap((wrap * r0) / u0 / k);
            if (rich.lines > 2) rich.setWrap(((wrap = maxText) * r0) / u0 / k);
            fullW = (rich.width * k * u0) / r0;
          }
          lines = rich.lines;
          this.wrapOf.set(b, wrap);
        } else {
          if (t.style.fontSize !== fs) t.setFontSize(fs);
          const meas = (s: string) => (t.setText(noLigature(s)), t.width * k),
            L = splitTwo(b.text, meas, maxText);
          fullW = Math.max(...L.map(meas));
          lines = L.length;
          this.bubbleTxt.set(b, L.map(noLigature).join('\n'));
        }
        this.bubbleW.set(b, fullW);
        this.bubbleL.set(b, lines);
        this.bubbleWfs.set(b, fs);
      }
      // FB7: büyütülmüş balon güvenli alana sığmıyorsa (Büyük yazı + uzun satır) bu balonun pikseli küçülür
      // (ızgara yuvarlaması için 1 u0 pay)
      const u = fitArt(tone, fullW, u0, maxBox, uMin, lines),
        fsB = `${(PIX_EM * u) / k}px`,
        th = tailH(u);
      fullW = (fullW * u) / u0;
      if (rich && this.richU.get(b) !== u) {
        rich.destroy();
        rich = mkRich(u);
        const wr = this.wrapOf.get(b) ?? Infinity;
        if (wr !== Infinity) rich.setWrap((wr * u) / u0 / k);
      }
      if (!rich && t.style.fontSize !== fsB) t.setFontSize(fsB);
      const hide = () => {
        t.setVisible(false);
        rich?.setVisible(false);
      };
      // H2: konuşanın sprite'ının çizildiği nokta (1/zoom ızgarası), tam dünya birimi değil: kahraman yürürken balon
      // sahibine kilitli (eskiden her iki karede bir u zıplıyordu)
      const plate = b.style === 'boss' ? this.plates.get(b.e as Enemy) : undefined,
        X = speakerScreen(b.e.x, wv.x, zd),
        Y = speakerScreen(b.e.y, wv.y, zd),
        yHead = plate ? plate.y - u : Y - Math.round(b.top * zd) - u,
        yFoot = Y + Math.round((b.top * zd) / 2),
        spr = b.e === g.p ? g.ps : (b.e as Enemy).spr,
        half = Math.round(((spr === g.ps ? heroBody(spr).width : (spr?.displayWidth ?? 24)) * zd) / 2),
        { w, h, textX, baseY } = bubbleBox(tone, fullW, u, lines);
      // HUD'un altında kalan ya da ekran dışındaki konuşanın düşman lafı gösterilmez (kenardaki konuşanın balonu
      // güvenli alana kenetlenir, kuyruk ona doğru kayar)
      if (b.style === 'enemy' && (yHead < top || yFoot > bottom || X < 0 || X > W * k)) {
        hide();
        continue;
      }
      // F5K: oyuncunun çevresi serbest alan; balon girecekse yana/alta kayar, düşman lafı yer yoksa gösterilmez
      // (ui/bubble-place.ts). Engellere ve önceki balonlara binmez; son seçilen yer korunur (titreme yok).
      const at = placeBubble({
        X,
        yHead,
        yFoot,
        half,
        w,
        h,
        th,
        u,
        left,
        right,
        top,
        bottom,
        keep,
        obstacles: placed,
        own: b.e,
        plate,
        prefer: this.slotOf.get(b),
        optional: b.style === 'enemy',
      });
      if (!at) {
        hide();
        continue;
      }
      this.slotOf.set(b, at.slot);
      const a = Math.min(1, b.t * 3),
        bx = at.x,
        by = at.y,
        tail = at.tail;
      placed.push({ x: bx, y: by, w, h, bubble: true });
      this.bubbleRects.push({ x: bx, y: by, w, h, style: b.style, text: b.text });
      const dy = by + popOffset(age, u);
      fill(paintBubble(tone, w, h, u, tail), bx, dy, a);
      if (rich) {
        t.setVisible(false);
        rich
          .setPosition((bx + textX) / k, Math.round((dy + (h - rich.height * k) / 2) / k))
          .setAlpha(a)
          .setVisible(true)
          .tick(this.game.loop.delta / 1000);
      } else {
        // F5K: iki satırlı balonda satır aralığı LINE_PITCH sanat pikseli (yazı pikseli ızgarasında)
        const disp = this.bubbleTxt.get(b) ?? noLigature(b.text),
          shown = disp.slice(0, revealCount(disp.length, age)),
          m = t.getTextMetrics(),
          ls = lines > 1 ? (LINE_PITCH * u) / k - (m.ascent + m.descent) : 0;
        if (t.lineSpacing !== ls) t.setLineSpacing(ls);
        if (t.text !== shown) t.setText(shown);
        if (t.style.color !== tone.ink) color(t, tone.ink);
        const asc = m.ascent;
        t.setPosition((bx + textX) / k, (dy + baseY) / k - asc)
          .setAlpha(a)
          .setVisible(true);
      }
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
              fontSize: '16px',
              fontStyle: '700',
              stroke: '#121019',
              strokeThickness: 3,
            })
            .setOrigin(0.5)
            .setDepth(-1);
        this.floatOf.set(f, t);
        // FB8: hasar sayısı bir tık küçük (systems/vfx.ts numFontPx); diğer uçan yazılar 16
        const fsz = `${f.k ? numFontPx(uiK()) : FLOAT_PX}px`;
        if (t.style.fontSize !== fsz) t.setFontSize(fsz);
        // renk + metin tek çizimde: önce stili ayarla, sonra bir kez yeniden çiz. Kritik (Faz C): beyaz gövde + kalın
        // kontur; sarı/beyaz yanıp sönme tint ile (her karede metin yeniden çizilmez)
        const blink = f.k === 'crit' && f.c === CRIT_COL,
          col = blink ? '#ffffff' : f.c,
          sw = blink ? 5 : 3;
        if (t.style.color !== col || t.text !== f.v || t.style.strokeThickness !== sw) {
          t.style.color = col;
          t.style.strokeThickness = sw;
          if (t.text !== f.v) t.setText(f.v);
          else t.updateText();
        }
      }
      if (f.k === 'crit' && f.c === CRIT_COL) {
        // ilk 0,3 sn: 50 ms'de bir beyaz ↔ sarı, sonra sarı
        const on = !Access.noFlash && f.t > 0.4 && Math.floor((0.7 - f.t) / 0.05) % 2 === 1; // sakin kipte sabit sarı
        t.setTint(on ? 0xffffff : 0xffd84d);
      } else if (t.isTinted) t.clearTint();
      // büyük sayılar büyük; ilk anda kısa "pop" (0,7 → 0,6 sn arası şişip oturur)
      const sc = (f.s ?? 1) * (1 + Math.max(0, f.t - (f.L ? f.L - 0.1 : 0.6)) * 3);
      t.setVisible(true)
        .setAlpha(Math.min(1, f.t * 3))
        .setScale(sc)
        .setPosition(Math.round((f.x - wv.x) * z), Math.round((f.y - wv.y) * z));
    }
  }

  /**
   * Ekran dışı ok çerçevesi (kenar payları, mantıksal px): şeritte HUD altı / ulti üstü; köşe HUD'unda A/B/C
   * kümelerinin altı, ulti ve tuş satırının dışı (docs/ux/layout-system.md §4.2 "yasak bölge"). Boss oku ve E2 grup
   * uyarısı aynı çerçeveyi kullanır.
   */
  private arrowFrame() {
    const { height: H } = view(this),
      sa = insets(),
      hd = layout.current.hud,
      corners = hd.kind === 'corners',
      E = layout.current.edge,
      mT = hd.v2?.chipMode === 'row' ? this.hudBottom + 6 : corners ? hd.chips.y + 8 : 150 + sa.top,
      // HUD v2: ok başparmak bölgesine (alt %30) inmez
      mB = hd.v2 ? H - hd.v2.thumb.y + 8 : corners ? H - hd.hint.y : 110 + sa.bottom,
      mS = corners ? E.l + 34 : 34,
      mL = corners && hd.ulti.at === 'middle' && Access.ultiSide === 'L' ? E.l + hd.ulti.hit + 24 : mS,
      mR = corners && hd.ulti.at === 'middle' && Access.ultiSide === 'R' ? E.r + hd.ulti.hit + 24 : mS;
    return { mT, mB, mL, mR };
  }

  /**
   * E2 grup uyarı rozetleri (systems/waves-fx `wavesWarnings`, çizim ui/wave-warn): boss okuyla aynı çerçevede;
   * oyuncu, boss çubuğu, bildirim, boss plakası ve F6O telefon 2. satırı örtülmez. Gruplar kapalıyken (`waves` null:
   * `?groups=0`, eğitim, Fazla Mesai) hiç çizilmez. `warnForce` yalnız headless denetim içindir (boss'u yok sayar).
   */
  private drawWaveWarn() {
    const v = this.warnV,
      G = this.g;
    if (!v) return;
    const src = this.warnForce ?? [
      ...(G.waves && !G.ot ? wavesWarnings(G, G.waves) : []),
      ...(G.iv ? ivWarnings(G, G.iv) : []), // Mülakat imza olayları (süpürme, kuşatma, akın)
    ];
    if (!src.length) {
      this.warnProbe = [];
      return v.clear();
    }
    const cam = G.cameras.main,
      k = uiK(),
      z = cam.zoom / k,
      wv = cam.worldView,
      { width: W, height: H } = view(this),
      { mT, mB, mL, mR } = this.arrowFrame(),
      st = layout.current.hud.v2?.stat,
      top = Math.max(mT, st ? st.y + st.h + 6 : 0),
      scr = (r: { x: number; y: number; width: number; height: number }, m = 0) => ({
        x: (r.x - wv.x) * z - m,
        y: (r.y - wv.y) * z - m,
        w: r.width * z + 2 * m,
        h: r.height * z + 2 * m,
      });
    const avoid: Rect[] = [];
    if (G.ps?.active) avoid.push(scr(heroBody(G.ps), 6));
    if (this.bossBar?.visible) avoid.push(this.bossBar.rect);
    for (const b of [this.bannerBox, ...this.noticeStack])
      if (b?.active && b.visible) {
        const r = b.getBounds();
        avoid.push({ x: r.x, y: r.y, w: r.width, h: r.height });
      }
    for (const r of this.plates.values())
      avoid.push({ x: r.x / k, y: r.y / k, w: r.w / k, h: Math.max(1, r.h) / k });
    v.draw(
      src.map((s) => ({
        sx: (s.x - wv.x) * z,
        sy: (s.y - wv.y) * z,
        n: s.n,
        icon: s.icon,
        label: s.label,
        age: s.age,
      })),
      { top, bottom: H - mB, left: mL, right: W - mR },
      { x: (G.p.x - wv.x) * z, y: (G.p.y - wv.y) * z },
      avoid,
      artPx(cam.zoom, layout.current.dpr, Access.big),
      k,
      reducedMotion(),
    );
    this.warnProbe = v.last;
  }

  /** Ekran dışı işaret (boss, Arşiv dosyası): çerçevenin kenarında ok + yuvarlak rozet + altında yazı. */
  private edgeBadge(
    ui: { icon: Phaser.GameObjects.Image; dist: Phaser.GameObjects.Text },
    sx: number,
    sy: number,
    color: number,
    text: string,
  ) {
    const g = this.bossG,
      { width: W, height: H } = view(this),
      { mT, mB, mL, mR } = this.arrowFrame();
    const cx = W / 2,
      cy = H / 2,
      a = Math.atan2(sy - cy, sx - cx),
      ca = Math.cos(a),
      sa = Math.sin(a);
    const tx = Math.abs(ca) > 1e-3 ? (W / 2 - (ca < 0 ? mL : mR)) / Math.abs(ca) : 1e9,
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
    g.fillStyle(color, 1).fillTriangle(x1, y1, x2, y2, x3, y3);
    g.fillStyle(0x0a0812, 0.9).fillCircle(ax, ay, r);
    g.lineStyle(3, color, 1).strokeCircle(ax, ay, r);
    const f = ui.icon.frame;
    ui.icon.setPosition(ax, ay).setScale((r * 1.5) / Math.max(f.width, f.height));
    ui.dist.setText(text);
    const dw = ui.dist.width / 2 + 4;
    ui.dist.setPosition(Math.max(dw, Math.min(W - dw, ax)), ay + r + 4);
  }

  /** Islak imza dosyası (`venues.<id>.fetch`): ekran dışındayken boss okunun aynı rozeti; mesafe + kalan süre. */
  private fetchUi: { icon: Phaser.GameObjects.Image; dist: Phaser.GameObjects.Text } | null = null;
  private drawFetch() {
    const f = this.g.iv?.fetch,
      k = f?.pick,
      wv = this.g.cameras.main.worldView,
      z = this.g.cameras.main.zoom / uiK(),
      { width: W, height: H } = view(this),
      { mT, mB, mL, mR } = this.arrowFrame();
    const sx = k ? (k.x - wv.x) * z : 0,
      sy = k ? (k.y - 8 - wv.y) * z : 0,
      off = !!k && !(sx > mL && sx < W - mR && sy > mT * 0.6 && sy < H - mB * 0.6);
    if (!f || !k || !off) {
      this.fetchUi?.icon.setVisible(false);
      this.fetchUi?.dist.setVisible(false);
      return;
    }
    const ui = (this.fetchUi ??= {
      icon: this.add.image(0, 0, LOOT_TEX, 'dosya_0').setOrigin(0.5).setDepth(6),
      dist: this.edgeText(f.F.color),
    });
    ui.icon.setVisible(true);
    ui.dist.setVisible(true);
    this.edgeBadge(
      ui,
      sx,
      sy,
      parseInt(f.F.color.slice(1), 16),
      `${meters(k, this.g.p)} m · ${fetchLeft(f.T, f.F.sec)}`,
    );
  }
  private edgeText(color: string) {
    return this.add
      .text(0, 0, '', {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        color,
        stroke: '#0a0812',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setDepth(6);
  }

  /** Boss ekrandaysa adı + can çubuğu; ekran dışındaysa kenarda boss renginde ok, ikon ve mesafe. */
  private drawBossUi() {
    const g = this.bossG,
      cam = this.g.cameras.main,
      wv = cam.worldView,
      z = cam.zoom / uiK(), // dünya → arayüz (mantıksal) pikseli
      { width: W, height: H } = view(this),
      hd = layout.current.hud,
      { mT, mB, mL, mR } = this.arrowFrame();
    g.clear();
    this.plates.clear();
    // FB6: plaka balonla aynı pixel dilinde (ui/bubble-art.ts): yazı pikseli = dünya pikseli, cihaz px ızgarası
    const k = uiK(),
      u = artPx(cam.zoom, layout.current.dpr, Access.big),
      fs = `${(PIX_EM * u) / k}px`;
    const alive = new Set<Enemy>();
    for (const e of this.g.marked) {
      if (e.dead || e.seg) continue;
      alive.add(e);
      const sc = ED[e.type].sc ?? 1,
        bc = bossHex(e.type),
        bcN = parseInt(bc.slice(1), 16);
      // Faz E: öfkeli boss adının yanında öfke işareti; BL1 Boss lider: kalan süre ("· 1:15", bayrak kapalıyken boş)
      const tag = leadTag(this.g, e),
        nm =
          plateName(e.type, e.name, ED[e.type].name) +
          (e.rageOn ? ` · ${CH.v2?.icon.angry ?? ''}` : '') +
          tag;
      let ui = this.bossUi.get(e);
      if (!ui) {
        ui = {
          name: this.add
            .text(0, 0, nm, { fontFamily: FONT_PIX, fontSize: fs, color: bc })
            .setOrigin(0, 0)
            .setDepth(6),
          // Bedo bağışık silahla vurulunca (GameScene.hit `immHit`): eskiden boss'un üstünde büyük uçan yazı
          tag: this.add
            .text(0, 0, 'ÖĞRENDİ', { fontFamily: FONT_PIX, fontSize: fs, color: TAG_INK })
            .setOrigin(0, 0)
            .setDepth(6),
          icon: (() => {
            const f = spriteFrame(this, ED[e.type].spr); // T31: kodla çizilmiş boss (boss_mute) da
            return this.add.image(0, 0, f.key, f.frame).setOrigin(0.5).setDepth(6); // karenin kökeni ayakta
          })(),
          dist: this.edgeText(bc),
        };
        this.bossUi.set(e, ui);
      }
      const sx = (e.x - wv.x) * z,
        sy = (e.y - 14 * sc - wv.y) * z;
      const on = sx > mL && sx < W - mR && sy > mT * 0.6 && sy < H - mB * 0.6;
      const learnOn = on && e.immHit != null && this.g.rt - e.immHit < LEARN_TAG_S;
      if (ui.name.text !== nm) ui.name.setText(nm);
      // F5F: HUD v2'de ad + can üst ortadaki büyük çubukta (ui/boss-bar.ts); baş üstü plaka çift olurdu, çizilmez
      ui.name.setVisible(on && !hd.v2);
      ui.tag.setVisible(learnOn);
      ui.icon.setVisible(!on);
      ui.dist.setVisible(!on);
      if (on) {
        for (const t of [ui.name, ui.tag]) if (t.style.fontSize !== fs) t.setFontSize(fs);
        // FB5: plaka sprite'ın ÜSTÜNDE, çubuk sprite genişliğiyle orantılı; HUD'un (fazla mesaide iş yükü çubuğunun)
        // altında kalır (UX 2026-12-02 P2-5). Cihaz px; FB6 rozet ("ÖĞRENDİ") plakanın sağına iliştirilmiş sarı sekme
        const spr = e.spr?.active ? e.spr : null,
          top = spr ? spr.y - spr.displayHeight * spr.originY : e.y - 34 * sc,
          tagTextW = ui.tag.width * k,
          P = plateBox({
            cx: speakerScreen(e.x, wv.x, cam.zoom), // H2: sprite'ın çizildiği nokta, 1 px adım
            top: (top - wv.y) * cam.zoom,
            sprW: (spr ? spr.displayWidth : 40 * sc) * cam.zoom,
            nameW: hd.v2 ? 0 : ui.name.width * k,
            u,
            minY: (this.hudBottom + (this.g.ot ? OT_BAR_H : 0) + 4) * k,
            tagW: learnOn ? tagWidth(tagTextW, u) : 0,
          }),
          fillC = (cs: Cell[]) => {
            for (const c of cs) g.fillStyle(c.c, c.a ?? 1).fillRect(c.x / k, c.y / k, c.w / k, c.h / k);
          },
          ascOf = (t: Phaser.GameObjects.Text) => t.getTextMetrics().ascent;
        if (hd.v2) {
          // T10: plaka yok (ad + can üstteki HUD çubuğunda); rozet ("ÖĞRENDİ") sprite'ın üstünde ortalı; balon kutusu
          // rozet ya da baş hizası (yükseklik 0)
          const T = P.tag
            ? { ...P.tag, x: Math.round(P.x + (P.w - P.tag.w) / 2), y: P.y + P.h - P.tag.h }
            : null;
          if (T) {
            fillC(paintTag(T.x, T.y, T.w, T.h, u));
            ui.tag.setPosition(
              (T.x + (2 + TAG_ICON_W + 2) * u) / k,
              (T.y + (1 + ASC) * u) / k - ascOf(ui.tag),
            );
          }
          this.plates.set(e, T ?? { x: P.x, y: P.y + P.h, w: P.w, h: 0 });
        } else {
          if (P.tag) fillC(paintTag(P.tag.x, P.tag.y, P.tag.w, P.tag.h, u));
          fillC(paintPlate(P, u, bcN, e.hp / e.maxhp));
          ui.name.setPosition(P.nameX / k, P.baseY / k - ascOf(ui.name));
          if (P.tag)
            ui.tag.setPosition(
              (P.tag.x + (2 + TAG_ICON_W + 2) * u) / k,
              (P.tag.y + (1 + ASC) * u) / k - ascOf(ui.tag),
            );
          this.plates.set(e, { x: P.x, y: P.y, w: P.w + (P.tag ? P.tag.w : 0), h: P.h });
        }
      } else {
        // T10: ad üstteki HUD çubuğunda; okta yalnız mesafe (+ lider süresi)
        this.edgeBadge(ui, sx, sy, bcN, `${meters(e, this.g.p)} m${tag}`);
      }
    }
    this.drawFetch();
    const up = alive.size > 0;
    if (up && !this.bossHush) this.hushForBoss();
    this.bossHush = up;
    if (this.bossBar) {
      // birden çok boss: son vurulan, yoksa en yakın (seg hariç; `systems/boss-target.ts`); evre II = öfke
      const e = (this.barBoss = pickBossTarget(
          [...alive],
          this.g.lastHitBoss,
          this.barBoss,
          this.g.rt,
          this.g.p.x,
          this.g.p.y,
        )),
        was = this.bossBar.visible;
      this.bossBar.update(
        e
          ? {
              name: e.name ?? ED[e.type].name ?? plateName(e.type, e.name, ED[e.type].name),
              short: plateName(e.type, e.name, ED[e.type].name),
              color: parseInt(bossHex(e.type).slice(1), 16),
              hp: e.hp,
              maxhp: e.maxhp,
              phase: e.rageOn ? 2 : 1,
              tag: leadTag(this.g, e),
            }
          : null,
      );
      // T20: çubuk bu kare göründü/gizlendiyse şerit aynı karede yer değiştirir (bir kare bile örtüşmesin)
      if (was !== this.bossBar.visible) this.placeNotice();
    }
    for (const [e, ui] of this.bossUi)
      if (!alive.has(e)) {
        ui.name.destroy();
        ui.tag.destroy();
        ui.icon.destroy();
        ui.dist.destroy();
        this.bossUi.delete(e);
      }
  }

  /**
   * Prototipteki #banner, F5G'den beri bildirim şeridinde (ui/notice-strip.ts; Cenk 2026-12-09: "oyunun ortasına
   * gelmiş, görüşü bozuyor"): HUD'un hemen altında, HUD genişliğinde, yarı saydam koyu kart; solda renk şeridi
   * (mavi, tehlikede kırmızı), başlık + saat, altında metin (en çok 2 satır; uzunsa punto küçülür, metin kısalmaz).
   * F5L yığın (ui/notice-strip.ts `stackLook`): yeni kart aşağıdan kayarak öndekinin üstüne biner, eskisi arkada yığında
   * (ucu görünür); ön kart 4 sn (tehlike 6 sn; o öndeyken normal kart sırada bekler), yığındaki 8 sn. Fazla mesaide
   * 2 sn ve boss ayaktayken yalnız tehlike kartı (UX 2026-12-02 P2-3).
   */
  private showBanner(m: NoticeItem) {
    const ot = !!this.g.ot;
    // T21 (Cenk 2026-12-17 "savaş sırasında bildirim gelmemeli"): boss ayaktayken ve düştükten sonraki sakin payında
    // kart yok; en yenisi tutulur, pay bitince GameScene yeniden yollar (systems/boss-hush.ts). Tehlike/sistem dahil.
    if (this.g.hushNotice(m)) return;
    if (this.bannerBox?.active) {
      // F5L yığın: yeni kart öndekinin üstüne biner (öndeki yığına düşer); önde tehlike kartı varken normal kart ve
      // ekrandaki kartın aynısı sırada bekler/düşer
      const f = this.bannerMsg;
      if (!noticeStacks(f, m) || (f && f.title === m.title && f.sub === m.sub)) {
        this.noticeQ.push(m, f);
        return;
      }
      this.dropFront(false);
    }
    const nb = this.noticeSlot(),
      { x: bx, w: bw } = nb,
      px = NOTICE_PAD.x + NOTICE_ACCENT,
      py = NOTICE_PAD.y,
      sys = !!m.sys,
      appColor = sys ? NOTICE_SYS.ink : m.danger ? NOTICE_INK.danger : NOTICE_INK.app,
      font = sys ? FONT_VHS : FONT_BODY;
    const clk = this.add
      .text(bw - NOTICE_PAD.x, py, sys ? '' : this.nowClock(), {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: appColor,
      })
      .setOrigin(1, 0);
    const title = this.add.text(px, py, m.title, {
      fontFamily: font,
      fontStyle: sys ? '400' : '800',
      color: sys ? appColor : NOTICE_INK.title,
    });
    const sub = this.add.text(px, py, m.sub, {
      fontFamily: font,
      color: sys ? NOTICE_SYS.sub : NOTICE_INK.sub,
      lineSpacing: sys ? 0 : 1,
    });
    // satır yerleşimi: başlık saatin solunda; başlık yoksa metin ilk satırda (saatin solunda)
    const lay = (f: { title: number; sub: number }) => {
      const tw = bw - px - NOTICE_PAD.x - (clk.text ? clk.width + 8 : 0),
        hasT = !!m.title,
        hasS = !!m.sub;
      title.setFontSize(f.title).setWordWrapWidth(tw).setVisible(hasT);
      sub
        .setFontSize(f.sub)
        .setWordWrapWidth(hasT ? bw - px - NOTICE_PAD.x : tw)
        .setVisible(hasS);
      let y = py;
      if (hasT) y += title.height + (hasS ? 1 : 0);
      sub.setY(y);
      if (hasS) y += sub.height;
      return { h: Math.max(y, py + clk.height) + py + 3, lines: hasS ? sub.getWrappedText(m.sub).length : 0 };
    };
    const pick = sys
      ? { f: { title: 16, sub: 16 }, ...lay({ title: 16, sub: 16 }) }
      : pickNoticeFont(Access.big, nb, lay);
    const { h } = lay(pick.f);
    const bg = panel(this, sys ? 'note_sys' : m.danger ? 'note_red' : 'note', 0, 0, bw, h);
    // sol kenarda renk şeridi (mavi / tehlikede kırmızı / sistemde camgöbeği), konturun içinde
    const accent = this.add
      .rectangle(2, 2, NOTICE_ACCENT - 1, h - NOTICE_EDGE, parseInt(appColor.slice(1), 16))
      .setOrigin(0);
    // sıra testlerle sabit: [zemin, şerit, saat, başlık, metin] (tests/overtime.mjs list[2]/list[3])
    const y = noticeY(nb, h, this.noticeAvoid()),
      calm = reducedMotion(),
      // F6I: önce ortada (PC'de etki çiplerinin hizasında) okunur, sonra yığının yuvasına kayar
      hy = ot ? y : this.heroY(y, h),
      hero = hy - y >= HERO_MIN_DY;
    const y1 = hero ? hy : y;
    const box = this.add
      .container(bx, calm ? y1 : y1 + NOTICE_SLIDE, [bg, accent, clk, title, sub])
      .setDepth(10);
    box.setData({ h, w: bw, x0: bx, y0: y, hero }).setAlpha(0);
    this.heroCut = false;
    // F5L: aşağıdan kayarak (azaltılmış harekette yalnız solarak) öndekinin üstüne
    this.tweens.add({ targets: box, alpha: 1, y: y1, duration: NOTICE_ANIM_MS, ease: 'Cubic.easeOut' });
    this.bannerBox = box;
    this.bannerMsg = m;
    this.heroEv?.remove();
    this.heroEv = hero ? this.time.delayedCall(NOTICE_HERO_MS, () => this.heroRise(box)) : undefined;
    this.layoutStack();
    const base = sys ? SYS_MS : ot ? BANNER_OT_MS : m.danger ? NOTICE_DANGER_MS : NOTICE_FRESH_MS;
    this.bannerTimer = this.time.delayedCall(
      noticeMs(base, this.noticeQ.size) + (hero ? NOTICE_HERO_MS : 0),
      () => this.dropFront(true),
    );
  }
  /** F6I ilk konum zamanlayıcısı (ön kart ortadayken) */
  private heroEv?: Phaser.Time.TimerEvent;
  /** F6I: ön kart şu an ilk konumunda mı (ortada; yığın yuvasına kaymadı). Testler bekler. */
  get heroOn() {
    return !!this.bannerBox?.active && !!this.bannerBox.getData('hero');
  }
  /** F6I ilk konum (ui/notice-strip.ts `noticeHeroY`): yalnız HUD v2 */
  private heroY(slotY: number, h: number) {
    const hd = layout.current.hud;
    if (!hd.v2) return slotY;
    const H = view(this).height,
      cam = this.g.cameras?.main,
      p = this.g.p,
      py = cam && p ? ((p.y - cam.worldView.y) * cam.zoom) / uiK() : H / 2,
      row = hd.v2.chipMode === 'row';
    const at = {
        slotY,
        h,
        H,
        portrait: row,
        chipsY: !row && this.chipCount > 0 ? hd.chips.y : null,
        hudBottom: this.hudBottom,
        playerY: py,
      },
      y = noticeHeroY(at);
    // oyuncu ya da boss çubuğu yüzünden yukarı itildi mi (testler hizayı yalnız serbestken arar)
    this.heroFree = y === noticeHeroY({ ...at, playerY: 1e6, bossBarY: null });
    return y;
  }
  /** F6I: son ilk konum oyuncu/boss çubuğu yüzünden yukarı itilmedi (testler okur) */
  heroFree = true;
  /** F6I: ilk konumdan yığının yuvasına kay (arkadaki kartlar o an uca çekilir) */
  private heroRise(box: Phaser.GameObjects.Container) {
    this.heroEv = undefined;
    if (!box.active || this.bannerBox !== box) return;
    box.setData('hero', false);
    this.tweens.killTweensOf(box);
    box.setAlpha(1);
    const y = box.getData('y0') as number;
    if (reducedMotion()) box.setY(y);
    else this.tweens.add({ targets: box, y, duration: NOTICE_RISE_MS, ease: 'Cubic.easeInOut' });
    this.layoutStack();
  }
  /** F5L yığın: öndeki kartlar (en yeni başta); her biri `NOTICE_STACK_MS` sonra solup gider */
  private noticeStack: Phaser.GameObjects.Container[] = [];
  /** Ön kart yığına düşer (`next`: sıradaki kart öne gelir). */
  private dropFront(next: boolean) {
    const box = this.bannerBox;
    this.bannerTimer?.remove();
    this.bannerTimer = undefined;
    this.heroEv?.remove();
    this.heroEv = undefined;
    this.bannerBox = this.bannerMsg = undefined;
    if (box?.active) {
      this.tweens.killTweensOf(box);
      box.setAlpha(1).setDepth(9).setData('hero', false);
      this.noticeStack.unshift(box);
      box.setData(
        'ev',
        this.time.delayedCall(NOTICE_STACK_MS, () => this.fadeStack(box)),
      );
      while (this.noticeStack.length > NOTICE_LAYERS - 1)
        this.fadeStack(this.noticeStack[this.noticeStack.length - 1]);
    }
    const n = next ? this.noticeQ.next() : undefined;
    if (n) this.showBanner(n);
    else this.layoutStack();
  }
  private fadeStack(box: Phaser.GameObjects.Container) {
    const i = this.noticeStack.indexOf(box);
    if (i >= 0) this.noticeStack.splice(i, 1);
    (box.getData('ev') as Phaser.Time.TimerEvent | undefined)?.remove();
    if (box.active) {
      this.tweens.killTweensOf(box);
      this.tweens.add({ targets: box, alpha: 0, duration: NOTICE_ANIM_MS, onComplete: () => box.destroy() });
    }
    this.layoutStack();
  }
  /**
   * Yığını yerleştir: ön kart yuvada; arkadakiler (ön kart varken) ön kartın boyunda, her biri `NOTICE_PEEK` aşağıda,
   * küçük ve soluk, yazısız (yalnız ucu görünür). Ön kart yoksa en yeni eski kart kendi yazısıyla, soluk.
   */
  private layoutStack(anchor?: number) {
    // F6I: ilk konumdaki (ortadaki) ön kart yığının önünde sayılmaz; yığının en yenisi yuvada yazısıyla okunur
    const front = this.bannerBox?.active && !this.bannerBox.getData('hero') ? this.bannerBox : undefined;
    this.noticeStack = this.noticeStack.filter((b) => b.active);
    const top = anchor ?? (front ?? this.noticeStack[0])?.getData('y0');
    if (top === undefined) return;
    const fh = front ? (front.getData('h') as number) : 0;
    this.noticeStack.forEach((b, i) => {
      const L = stackLook(i + 1),
        w = b.getData('w') as number,
        own = b.getData('h') as number,
        hh = front ? fh : i === 0 ? own : (this.noticeStack[0].getData('h') as number),
        [bg, accent, ...txt] = b.list as Phaser.GameObjects.Rectangle[];
      if (bg.height !== hh) {
        bg.setSize(w, hh);
        accent.setSize(accent.width, hh - NOTICE_EDGE);
      }
      // yazı yalnız en öndeki kartta (ön kart yoksa yığının en yenisinde)
      for (const t of txt) t.setVisible(!front && i === 0);
      b.setScale(L.scale)
        .setDepth(9 - i)
        .setPosition((b.getData('x0') as number) + (w * (1 - L.scale)) / 2, top + hh + L.dy - hh * L.scale);
      if (!this.tweens.isTweening(b)) b.setAlpha(L.alpha);
    });
  }
  /** yığının alt kenarı (ön kart + arkadakilerin ucu); boşsa 0 */
  private stackBottom() {
    let b = 0;
    for (const c of this.noticeStack)
      if (c.active && c.visible)
        b = Math.max(b, c.y + (c.list[0] as Phaser.GameObjects.Rectangle).height * c.scaleY);
    return b;
  }
  /** T10: boss o kare geldi mi (ilk görünüşte şeritteki kartlar kalkar) */
  private bossHush = false;
  /**
   * T21 (Cenk 2026-12-17: "savaş sırasında bildirim gelmemeli, onun can barı daha önemli"; T10'un yerine): boss sahaya
   * girince ekrandaki kart ve yığın o kare kalkar (solma yok: sönerken boss çubuğunun üstünde kalmasın); sırada
   * bekleyenlerin en yenisi boss sonrasına tutulur (systems/boss-hush.ts), gerisi düşer.
   */
  private hushForBoss() {
    let last: NoticeItem | undefined;
    for (let n = this.noticeQ.next(); n; n = this.noticeQ.next()) last = n;
    this.clearNotices();
    if (last) this.g.hushNotice(last);
  }
  /** Şeridi boşalt: görünen kart (tween'i ve sayacıyla) ve kuyruk. Testler hızlı adımda sırayı beklemeden kullanır. */
  clearNotices() {
    this.noticeQ.clear();
    this.bannerTimer?.remove();
    this.bannerTimer = undefined;
    this.heroEv?.remove();
    this.heroEv = undefined;
    if (this.bannerBox) {
      this.tweens.killTweensOf(this.bannerBox);
      this.bannerBox.destroy();
    }
    this.bannerBox = this.bannerMsg = undefined;
    for (const b of this.noticeStack) {
      (b.getData('ev') as Phaser.Time.TimerEvent | undefined)?.remove();
      this.tweens.killTweensOf(b);
      b.destroy();
    }
    this.noticeStack = [];
  }
  /**
   * Kalıcı üst bandın bu karedeki alt kenarı (balon sınırı). F5L dikey bant: boss/çip satırı yokken yer tutmaz;
   * fazla mesai çubuğu varken onun altı. Diğer düzenlerde `hudBottom`.
   */
  /** K8 Kamera Her Yerde (Aday Beyan Formu): kural açıkken bandın altında "● KAYIT"; düşman hızlıyken parlak. */
  private camTag?: Phaser.GameObjects.Text;
  private camTagStep() {
    const g = this.g;
    if (!g.form?.cam) return void this.camTag?.setVisible(false);
    if (!this.camTag?.active)
      this.camTag = this.add
        .text(0, 0, `● ${BEYAN.text.hud}`, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: '#ff5d73',
          backgroundColor: '#1b1724',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 0)
        .setDepth(6);
    const on = g.camK > 1;
    this.camTag
      .setVisible(!g.over)
      .setPosition(Math.round(view(this).width / 2), Math.round(this.bandNow() + 4))
      .setAlpha(on ? 1 : 0.45);
  }
  private bandNow() {
    // T21: görünen boss çubuğunun altı her düzende sınır (balon çubuğa binmez; PC'de çubuk HUD'un altına inebilir)
    const bar = this.bossBar?.visible ? this.bossBar.rect : null,
      barB = bar ? bar.y + bar.h + BAND_GAP : 0;
    if (layout.current.hud.v2?.chipMode !== 'row') return Math.max(this.hudBottom, barB);
    const ot = this.g.ot && !this.g.ot.run.over ? this.hudBottom + OT_BAR_H : 0;
    return Math.max(this.noticeSlot().y - NOTICE_GAP, ot, barB);
  }
  /** F5G şerit yuvası (bu karedeki boss çubuğu ve oyuncu konumuyla). */
  private noticeSlot(): NoticeBox {
    const { width: W, height: H } = view(this),
      g = this.g,
      cam = g.cameras?.main,
      p = g.p,
      py = cam && p ? ((p.y - cam.worldView.y) * cam.zoom) / uiK() : H / 2;
    return noticeBox({
      W,
      H,
      hud: layout.current.hud,
      bossOn: !!this.bossBar?.visible, // T10: boss çubuğu yine üst bantta
      chipsOn: this.chipCount > 0,
      chipLines: this.chipLines,
      hudBottom: this.hudBottom,
      playerY: py,
    });
  }
  /** şeridin altına indiği engeller: "Eğitimi geç" düğmesi, boss çubuğu, fazla mesai iş yükü çubuğu (görünürken) */
  private noticeAvoid() {
    const out: { x: number; y: number; w: number; h: number }[] = [];
    if (this.skipBox) out.push(this.skipBox);
    // T20: boss çubuğu görünürken asla örtülmez (yuva zaten altında; yatay/dar düzenlerde de güvence)
    if (this.bossBar?.visible) out.push(this.bossBar.rect);
    const o = this.g.ot;
    if (o && !o.run.over) {
      const W = view(this).width,
        bw = Math.min(220, W - 120);
      out.push({ x: W / 2 - bw / 2, y: this.hudBottom + 4, w: bw, h: OT_BAR_H - 8 });
    }
    return out;
  }
  /** ipucu yazısı (toast / eğitim) şerit genişliğinde; yeri `placeNotice`. */
  private fitStripText(t: Phaser.GameObjects.Text) {
    const nb = this.noticeSlot();
    t.setFixedSize(nb.w, 0).setWordWrapWidth(nb.w - 24);
    t.setPosition(nb.x + nb.w / 2, noticeY(nb, t.height, this.noticeAvoid()));
  }
  /**
   * Her kare: şerit kartlarını yuvaya oturt (boss çubuğu gelip gidince yukarı/aşağı), eğitim ipucu kart varken
   * bekler, şeridin örttüğü etki çipleri o sürede gizlenir (yarı saydam zeminden yazı karışmasın).
   */
  private placeNotice() {
    // T20 (Cenk 2026-12-17 "boss canı hud kısmında son sırada olmalı"): dikey bantta hiçbir satır kaymaz; boss çubuğu
    // yığının en altına (çip satırlarının altı) oturur, bildirim şeridi onun altından başlar (`bandStack`)
    if (this.bossBar && layout.current.hud.v2?.band)
      this.bossBar.moveTo(
        bandStack(layout.current.hud, {
          bossOn: true,
          chipsOn: this.chipCount > 0,
          chipLines: this.chipLines,
          lineGap: CHIP_LINE_GAP,
        }).bossY,
      );
    const nb = this.noticeSlot(),
      avoid = this.noticeAvoid(),
      box = this.bannerBox?.active ? this.bannerBox : undefined,
      toast = this.toast?.t.visible ? this.toast : undefined,
      hint = this.tutHint?.active ? this.tutHint : undefined;
    let r: { y: number; h: number } | null = null,
      heroR: { y: number; h: number } | null = null;
    if (box) {
      const h = box.getData('h') as number,
        y = noticeY(nb, h, avoid);
      box.setData('y0', y);
      // T20: kart boss çubuğuna biniyorsa (boss kayma/ilk konum sırasında geldi) beklemeden yuvaya oturur
      const bb = this.bossBar?.visible ? this.bossBar.rect : null;
      if (bb && box.visible && box.y < bb.y + bb.h && bb.y < box.y + h) {
        this.tweens.killTweensOf(box);
        this.heroEv?.remove();
        this.heroEv = undefined;
        box.setData('hero', false).setY(y).setAlpha(1);
      }
      // giriş kayması sürerken yerine dokunulmaz (tween hedefi aynı yuva); F6I ilk konumda ortada kalır
      if (box.getData('hero')) {
        if (box.visible) heroR = { y: box.y, h };
      } else {
        if (box.y !== y && !this.tweens.isTweening(box)) box.setY(y);
        if (box.visible) r = { y, h };
      }
    }
    if (this.noticeStack.length) {
      const sy = box
        ? (box.getData('y0') as number)
        : noticeY(nb, this.noticeStack[0].getData('h') as number, avoid);
      this.layoutStack(sy);
      const sb = this.stackBottom();
      if (sb && this.noticeStack[0]?.visible)
        r = r ? { y: r.y, h: Math.max(r.h, sb - r.y) } : { y: sy, h: sb - sy };
    }
    if (toast) {
      const y = noticeY(nb, toast.t.height, avoid);
      if (toast.t.y !== y) {
        toast.t.setY(y);
        toast.box.setY(y - 1);
      }
      r ??= { y, h: toast.t.height };
    }
    if (hint?.text) {
      const show = !box?.visible && !toast;
      if (hint.visible !== show) hint.setVisible(show);
      if (show) {
        const y = noticeY(nb, hint.height, avoid);
        if (hint.y !== y) hint.setY(y);
        r ??= { y, h: hint.height };
      }
    }
    this.stripBottom = r ? r.y + r.h : 0;
    const over = (q: { y: number; h: number } | null, y: number, h: number) =>
      !!q && y < q.y + q.h && q.y < y + h;
    for (const c of this.chipObjs) {
      if (!c.active) continue;
      // F5J: kutunun kendisi (dokunma alanı 32 px, kutudan taşar; komşu şeridi "örtüyor" sayılmasın)
      const cw = c.getData('w') as number,
        ch = c.getData('h') as number,
        hide = (over(r, c.y, ch) || over(heroR, c.y, ch)) && c.x < nb.x + nb.w && nb.x < c.x + cw;
      if (c.visible === hide) c.setVisible(!hide);
    }
  }
  /**
   * Bu kart evrimi hazır eder mi (silah EVO_LV'ye çıkar ve pasifi var / pasif, EVO_LV'deki silahın eksiği)?
   * Denetim 2026-11-30: evrim yolu yalnız kart metnindeydi, oyuncu evrime nasıl gideceğini görmüyordu.
   */
  private evoHint(o: CardOption) {
    // saf kural: systems/progression.ts (T29: evrim hazırsa rozet yok); G: zarf kuralında tarif bilinmiyorsa çip yok
    const r = this.g.evoRule;
    return r
      ? Save.apply((sv) =>
          cardEvoHint(
            { w: this.g.w, pas: this.g.pas, banW: this.g.ban?.w, evoLv: this.g.tier?.evoLv },
            o,
            r,
            sv,
          ),
        )
      : evoHint({ w: this.g.w, pas: this.g.pas, banW: this.g.ban?.w, evoLv: this.g.tier?.evoLv }, o); // S2: Mülakat tarifi yasaksa rozet yok
  }
  /**
   * Kart ikonu (plakanın içi, hedef `px`): silah/pasif/evrim/iyileştirme pixel ikon (ui/icons.ts, tam sayı ölçek);
   * karaktere özel kart o karakterin mini portresi. Tadil dalı silahın kendi ikonu (A/B rozeti plakada, K3);
   * departman kartı eşleşen iki silahın ikonu çapraz.
   */
  private cardIcon(
    o: CardOption,
    x: number,
    y: number,
    emoji: string,
    px = 36,
  ): Phaser.GameObjects.GameObject {
    if (o.kind === 'perk') {
      const c = this.add.container(x, y),
        b = Math.round(px * 0.9);
      c.add(bustImage(this, this.g.persona, -b / 2, -b / 2, b, b));
      return c;
    }
    if (o.kind === 'mod') return iconImage(this, o.id, x, y, px, emoji);
    if (o.kind === 'dept') {
      const ids = Object.keys(this.g.w).filter((id) => tagsOf(id).includes(o.id)),
        c = this.add.container(x, y),
        q = Math.round(px * 0.7),
        d = Math.round(px / 4);
      const a = ids[0],
        b = ids[1] ?? ids[0];
      if (b) c.add(iconImage(this, b, d, d, q, WD[b]?.icon ?? ''));
      if (a) c.add(iconImage(this, a, -d, -d, q, WD[a]?.icon ?? ''));
      return c;
    }
    const id = o.kind === 'heal' ? (o.amt > 100 ? 'izin' : 'simit') : o.id;
    return iconImage(this, id, x, y, px, emoji);
  }
  /**
   * Sol üst etki çipleri (docs/ux/2026-12-01-cenk-feedback.md §a; metin `ui/effect-chips.ts`, veriden): HUD'un
   * altında tek satırlık çip yığını, yukarıdan LANET, GÜNDEM, DÜN, SABAH; en çok 3 satır, fazlası "+N etki" (soluk,
   * dokununca mola). Çip: 28 px, Rubik 13, solda ▲/▼ işaret, ad açık + etki ton renginde; 6. sn'den sonra %72.
   * Dokun → bildirimde tam açıklama; PC hover → 120 ms sonra sağda 260 px balon. Eğitim/yolculukta yok.
   */
  /** "Eğitimi geç" düğmesinin kutusu (eğitimde; ipucu satırı çakışmasın), yoksa null */
  private skipBox: { x: number; y: number; w: number; h: number } | null = null;
  private effectBadges() {
    const g = this.g;
    if (g.tut) return;
    const hd = layout.current.hud,
      v2 = hd.v2,
      rowMode = v2?.chipMode === 'row',
      list = chipsOf(g, Save.data.secim);
    if (!list.length) return;
    const W = view(this).width,
      // F6I (Cenk 2026-12-10 "etki kutularını daha küçük yap hepsi sığsın"): PC sütununda 12 px yazı, 21 px çip
      col = !!v2 && !rowMode && !v2.short,
      fs = parseFloat(Access.fs(col ? 12 : 13)),
      // F5J: dikey durum satırında küçük çip (işaret + ad; etki dokununca şeritte), satır yüksekliği düzenden
      chipH = rowMode || v2?.short ? hd.chips.h : Math.round(fs + (col ? 9 : 15)),
      x0 = hd.kind === 'corners' ? hd.chips.x : 10,
      // FB4: sol sütun (safePlay dışı); F5J: yatayda orta bölgeye (ekranın %30'u) taşmaz
      maxW =
        rowMode || v2?.short
          ? hd.chips.w
          : hd.kind === 'corners'
            ? Math.min(W - 2 * x0, hd.chips.w, v2 ? Math.round(W * MID_SIDE) - x0 : Infinity)
            : W - 20,
      all: Phaser.GameObjects.Container[] = [];
    this.chipObjs = all; // Faz E: seçimden sonra yeniden kurulur (refreshChips)
    // F5L (Cenk 2026-12-09 PC: "kutuların biri uzun biri kısa, yazılar kesik"): yatay sütunda her çip aynı genişlikte,
    // yalnız ad + tek kısa etki (çipin yönünde; iki etki tek satırda birleşmez); kısa pencerede yalnız ad. Kötü çip
    // kırmızı kenar + aşağı ok, iyi çip sarı kenar + yukarı ok (chipTone). Tamamı dokununca/hover'da.
    const short = !!v2?.short,
      // F6B: telefonda çip kısa adı (≤ 12; "Açık Kamera Politikası" → "Kamera"), PC/tablette tam ad. Profil PHONE
      // fareli küçük PC penceresinde de çıkar: dokunmatik şartı; dar pencerenin durum satırında (row) kesik yerine kısa ad
      phone = (layout.current.profile === 'PHONE' && layout.current.input === 'touch') || rowMode,
      rowNameMax = Math.round((ROW_NAME_MAX * fs) / 13);
    /** çip kabı (0,0'da; yerini akış verir), doğal genişliği ve zemini çizen `paint(w)` */
    const build = (c: Chip | null, more: number) => {
      const objs: Phaser.GameObjects.GameObject[] = [],
        tone: Tone = c ? chipTone(c) : 'none',
        cy = Math.round(chipH / 2);
      let x = 4;
      const lug = x * 2 + MARK_W;
      if (c) {
        objs.push(toneMark(this, x, cy - 4, tone, false, tone === 'bad' ? 0xffffff : num(KIT.ink)));
        x = lug + 3;
      }
      let nm = c ? chipName(c, phone) : `+${more} etki`;
      const name = this.add
        .text(x, cy, nm, {
          fontFamily: FONT_BODY,
          fontSize: `${fs}px`,
          fontStyle: '800',
          color: COL.ink,
        })
        .setOrigin(0, 0.5);
      // sığmayan ad "…" ile biter (tam ad ve etki dokununca şeritte / hover'da); telefonda kısa ad sığar (zones.mjs)
      const nameMax = rowMode ? Math.min(rowNameMax, maxW - x - 8) : maxW - x - 8;
      while (nm.length > 1 && name.width > nameMax) name.setText((nm = nm.slice(0, -1)).trimEnd() + '…');
      objs.push(name);
      x += name.width + 6;
      const lead = c && !rowMode && !short ? chipLead(c) : null;
      if (lead) {
        const tx = this.add
          .text(x, cy, lead.s, {
            fontFamily: FONT_BODY,
            fontSize: `${fs}px`,
            fontStyle: '800',
            color: TONE[lead.tone].hex,
          })
          .setOrigin(0, 0.5);
        // etki sığmıyorsa hiç yazılmaz (kesik yazı yok; tamamı dokununca/hover'da)
        if (x + tx.width + 8 > maxW) tx.destroy();
        else {
          objs.push(tx);
          x += tx.width + 8;
        }
      }
      // mürekkep etiketi (ui/kit-parts.ts tag): koyu gövde, solda ton renginde kulak + işaret (renk + biçim)
      const nat = Math.min(maxW, Math.ceil(x + (rowMode ? 0 : 2))),
        bg = tag(this, -1, -1, nat + 2, chipH + 2, '#352d5a'),
        box = this.add
          .container(0, 0, [
            bg,
            ...(c
              ? [
                  tag(
                    this,
                    -1,
                    -1,
                    lug + 2,
                    chipH + 2,
                    tone === 'bad' ? KIT.red : tone === 'good' ? KIT.yellow : '#a79fbd',
                  ),
                ]
              : []),
            ...objs,
          ])
          .setDepth(2)
          .setData({ w: nat, h: chipH });
      const paint = (w: number) => {
        bg.setSize(w + 2, chipH + 2);
        box.setData('w', w);
      };
      paint(nat);
      return { box, w: nat, paint };
    };
    /**
     * dokunma: ≥ 32 px yükseklik (PC sütununda çip arası boşluğu aşmaz); çip → şeritte tam açıklama, "+N" → mola.
     * F6I bilgi balonu (ui/hover-tip.ts): PC'de üstüne gelince, dokunmada basılı tutunca ad + tam etki; basılı tutup
     * balon açıldıysa bırakış kısa dokunuş sayılmaz.
     */
    const wire = (box: Phaser.GameObjects.Container, w: number, c: Chip | null) => {
      const hh = col ? chipH + 4 : 32,
        hit = this.add
          .zone(rowMode ? -2 : -6, (chipH - hh) / 2, w + (rowMode ? 4 : 12), hh)
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
      box.add(hit);
      if (!c) hit.on('pointerup', () => g.pause());
      else {
        hit.on('pointerup', () => {
          if (!this.tips.swallow(hit)) g.banner(c.name.toLocaleUpperCase('tr'), c.full);
        });
        this.tips.bind(hit, {
          anchor: () => ({ x: box.x, y: box.y, w: (box.getData('w') as number) ?? w, h: chipH }),
          text: () => ({ title: c.name, body: c.full }),
          side: rowMode ? 'below' : 'right',
        });
      }
      all.push(box);
    };
    if (v2) {
      // F5J bölge haritası (ui/play-zones.ts): dikeyde durum satırı, yatayda sol sütun
      const built = list.map((c) => build(c, 0)),
        morePeek = new Map<number, ReturnType<typeof build>>(),
        moreOf = (n: number) => {
          if (!morePeek.has(n)) morePeek.set(n, build(null, n));
          return morePeek.get(n)!;
        },
        z = playZones({
          W,
          H: view(this).height,
          hud: hd,
          safe: layout.current.safe,
          chipW: built.map((b) => b.w),
          chipH,
          moreW: (n) => moreOf(n).w,
        })!;
      // F5L yatay sütun: hepsi aynı genişlikte (en genişi, sütunu aşmadan)
      const uni = rowMode
        ? 0
        : Math.min(
            hd.chips.w,
            Math.max(...z.chips.rects.map((r) => r.w), z.chips.moreRect ? z.chips.moreRect.w : 0),
          );
      built.forEach((b, k) => {
        const r = z.chips.rects[k];
        if (!r) return b.box.destroy();
        if (uni) b.paint(uni);
        b.box.setPosition(r.x, r.y).setData('y0', r.y);
        wire(b.box, uni || r.w, list[k]);
      });
      for (const [n, m] of morePeek) {
        const r = z.chips.moreRect;
        if (!r || n !== z.chips.more) {
          m.box.destroy();
          continue;
        }
        if (uni) m.paint(uni);
        m.box.setPosition(r.x, r.y).setData('y0', r.y).setAlpha(0.75);
        wire(m.box, uni || r.w, null);
      }
      this.chipCount = z.chips.rects.length + (z.chips.more ? 1 : 0);
      this.chipLines = rowMode ? Math.max(1, z.chips.lines) : 1;
      // F6I: PC tuş satırı son çipin altına (çip sayısı 3'ü aşınca üstüne binmesin)
      const last = z.chips.rects[z.chips.rects.length - 1];
      if (this.keyRow && hd.keys && !rowMode) this.keyRow.setY((last ? last.y + last.h + 8 : hd.keys.y) + 1);
    } else {
      const { show, more } = chipRows(list),
        y0 = this.hudBottom + 6,
        step = chipH + 4;
      this.chipCount = show.length + (more ? 1 : 0);
      show.forEach((c, i) => {
        const b = build(c, 0);
        b.box.setPosition(x0, y0 + i * step);
        wire(b.box, b.w, c);
      });
      if (more) {
        const b = build(null, more);
        b.box.setPosition(x0, y0 + show.length * step).setAlpha(0.75);
        wire(b.box, b.w, null);
      }
    }
    // 6. sn'den sonra yarı saydam (içerik kalır)
    this.time.delayedCall(6000, () =>
      all.forEach((b) => b.active && this.tweens.add({ targets: b, alpha: 0.72, duration: 400 })),
    );
  }
  /** Faz E: seçim yapılınca (GameScene 'chips') çipleri yeniden kur. */
  private chipObjs: Phaser.GameObjects.Container[] = [];
  private refreshChips() {
    for (const b of this.chipObjs) b.destroy();
    this.chipObjs = [];
    this.chipCount = 0;
    this.effectBadges();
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
        .text(20 + w + 6, y - 4, T.kind === 'traffic' ? 'BARİYER' : 'KAPI', {
          fontFamily: FONT_BODY,
          fontSize: '12px',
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
   * Faz D kart yüzü girdisi (docs/ux/faz-cd-ulti-promo.md §3; çizim `ui/choice-card.ts`, veri
   * `systems/card-model.ts`). Hiçbir metin "…" ile kesilmez (Cenk 2026-12-02): kısa satır sarılır, tam metin ayrıntıda.
   */
  private faceIn(o: CardOption, key?: number): FaceIn {
    const info = this.cardInfo(o),
      w = this.g.w,
      src = o,
      depts = deptProgress(src, w, this.g.f2.dept),
      ortak = !!ortakOf(src, w),
      shortOf = (): string | undefined => {
        if (o.kind === 'w' || o.kind === 'evo' || o.kind === 'mod')
          return (WD[o.id] as { short?: string } | undefined)?.short;
        if (o.kind === 'p') return (PD[o.id] as { short?: string } | undefined)?.short;
        return undefined;
      };
    return {
      rarity: rarityOf(o),
      type: this.typeLabel(o),
      name: info.name.replace(/^EVRİM: /, ''),
      desc: info.desc,
      short: shortText(info.desc, shortOf()),
      rows: deltaRows(
        o,
        w,
        (id, lv) => pasSv(id, lv, this.g.tier),
        this.g.tier ? (lv) => tierDmg(lv, this.g.tier) : undefined,
      ),
      depts,
      ortak,
      evo: this.evoHint(o),
      evoTxt: this.g.evoRule ? envText('chip') : undefined,
      branch: o.kind === 'mod' ? o.br : undefined,
      key,
      icon: (x, y, px) => this.cardIcon(o, x, y, info.icon, px),
    };
  }
  /** Bant tür yazısı (§3.13, işlev etiketi) */
  private typeLabel(o: CardOption): string {
    const sv = (lv: number) => `SV ${lv}→${lv + 1}`;
    switch (o.kind) {
      case 'evo':
        return 'EVRİM';
      case 'w':
        return o.lv ? `SİLAH · ${sv(o.lv)}` : 'YENİ SİLAH';
      case 'p':
        return `${isTrade(o.id) ? 'TAKAS' : 'GÜÇLENDİRME'} · ${o.lv ? sv(o.lv) : 'YENİ'}`;
      case 'perk': {
        const d = PERKS[this.g.persona]?.[o.id];
        return d && d.max > 1 ? `ÖZEL · SV ${o.lv + 1}/${d.max}` : 'ÖZEL';
      }
      case 'mod':
        // Faz D imza değiştiricisi: "<SİLAH> · İMZA" (kits.json ui.imza); diğerleri Tadil dalı
        return isImza(this.g.kit, o.id)
          ? `${(WD[o.id]?.name ?? o.id).toLocaleUpperCase('tr')} · ${KITS.ui.imza}`
          : `TADİL · DAL ${o.br.toUpperCase()}`;
      case 'dept':
        return 'DEPARTMAN';
      default:
        return 'MOLA';
    }
  }
  /** Kart bilgisi. Faz 2 adları onaylı veriden (`f2CardText`); kapalıyken nötr id (görünmez zaten). */
  private cardInfo(o: CardOption): { icon: string; name: string; tag: string; desc: string; color: number } {
    if (o.kind === 'evo') {
      const v = runEvo(o.id, this.g.ban?.w)!; // S3: Mülakat'ta eş pasif `ivP`
      return {
        icon: WD[o.id].icon,
        name: 'EVRİM: ' + WD[o.id].name,
        tag: 'ALTIN',
        desc: `${WD[v.w].name} + ${PD[v.p].name}: ${banDesc(o.id, 0, this.g.ban, WD[o.id].desc[0])}`,
        color: 0xffa24d,
      };
    }
    if (o.kind === 'w') {
      const d = WD[o.id];
      return {
        icon: d.icon,
        name: d.name,
        tag: o.lv ? `SV ${o.lv + 1}` : 'YENİ',
        // S3: kademe 4–5 açıklaması kademe profilinden (wd.json dizisi 3 kademe)
        desc: banDesc(
          o.id,
          o.lv,
          this.g.ban,
          tierDesc(this.g.tier, o.id, o.lv, isImza(this.g.kit, o.id)) ?? d.desc[o.lv] ?? '',
        ),
        color: 0xffd84d,
      };
    }
    if (o.kind === 'p') {
      const d = PD[o.id] ?? TRADE[o.id],
        t = isTrade(o.id) ? f2CardText(o, search()) : null;
      return {
        icon: d?.icon ?? '',
        name: t?.name ?? d?.name ?? o.id,
        tag: o.lv ? `SV ${o.lv + 1}` : 'YENİ',
        desc: t?.desc ?? (PD[o.id] ? pasDescK(o.id, pasSv(o.id, 1, this.g.tier)) : (d?.desc ?? '')),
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
    if (o.kind === 'mod') {
      const t = f2CardText(o, search()),
        tg = tagsOf(o.id)[0];
      return {
        icon: WD[o.id]?.icon ?? '',
        name: t?.name ?? `${WD[o.id]?.name ?? o.id} ${o.br.toUpperCase()}`,
        tag: '',
        desc: t?.desc ?? '',
        color: tg ? parseInt(TAGS[tg].color.slice(1), 16) : 0xffd84d,
      };
    }
    if (o.kind === 'dept') {
      const t = f2CardText(o, search()),
        held = deptHolders(o.id, this.g.w);
      return {
        icon: '',
        name: t?.name ?? TAGS[o.id].name,
        tag: '',
        // onaylı açıklama + elindeki eşleşen silahlar (UX R9 şablonu, veriden)
        desc: [t?.desc, held && `Elindeki: ${held}`].filter(Boolean).join('\n'),
        color: parseInt(TAGS[o.id].color.slice(1), 16),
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
  /** G/D: sıradaki zarf kaşesi; önceki damgadan (zarf ya da terfi ritüeli) `STAMP_GAP_MS` geçmeden basılmaz, bekler. */
  private pumpZarf() {
    if (!this.zarfQ.length || this.zarfWait) return;
    const wait = Math.max(this.zarfAt, this.ritualAt) + STAMP_GAP_MS - this.time.now;
    if (wait > 0) {
      this.zarfWait = this.time.delayedCall(wait, () => {
        this.zarfWait = undefined;
        this.pumpZarf();
      });
      return;
    }
    this.zarfStamp(this.zarfQ.shift()!);
    this.pumpZarf();
  }
  /**
   * Zarf açılış anı (D, survivor-mode §4.2; ~1,3 sn, ekran açmaz, dünya akar): zarf (atlas `zarf_0`, tam sayı ölçek)
   * belirir, "GELEN EVRAK" kaşesi üstüne iner (ONAYLANDI ile aynı damga çizimi), mürekkep sıçrar; altında oyun saati,
   * evrim/3'lü satırı ve öğeler; söner. Boss sahadayken de aynı (HUD çubuğu ve bildirimlere dokunmaz).
   */
  private zarfStamp(z: ZarfShow) {
    const { width: W, height: H } = view(this),
      now = this.time.now,
      calm = reducedMotion(),
      cx = Math.round(W / 2),
      cy = Math.round(H * 0.62), // ceremonyStamp ile aynı yer: kahramanın altında, evrim balonunu örtmez
      k = Math.max(2, Math.min(4, Math.floor(W / 120))), // zarf ölçeği (tam sayı): telefon 3, PC 4
      line = zarfLine(z),
      root = this.add.container(0, 0).setDepth(4),
      env = this.add
        .image(cx, cy - 2, 'sp', 'zarf_0')
        .setScale(k)
        .setAlpha(0),
      m = this.stampMark(envText('stamp'), 26).setPosition(cx, cy).setAlpha(0).setScale(2.6),
      sub = (y: number, txt: string, size: number, color: string, pix = false) =>
        this.add
          .text(cx, y, txt, {
            fontFamily: pix ? FONT_PIX : FONT_BODY,
            fontSize: `${size}px`,
            fontStyle: pix ? '700' : '800',
            color,
            stroke: '#15171c',
            strokeThickness: 3,
            align: 'center',
            wordWrap: { width: Math.min(W - 32, 360), useAdvancedWrap: true },
          })
          .setOrigin(0.5, 0)
          .setAlpha(0);
    root.add([env, m]);
    let y = Math.round(cy + m.height / 2 + 8);
    const clock = sub(y, this.nowClock(), 16, '#ff8a9a', true); // CEO 2026-12-18: kaşenin altında oyun saati
    y += Math.round(clock.height) + 4;
    const texts = [clock];
    if (line) {
      const t = sub(y, line, 14, '#f4f0e6');
      texts.push(t);
      y += Math.round(t.height) + 2;
    }
    if (z.evo || z.triple) texts.push(sub(y, z.items.join('  +  '), 13, '#ffd84d'));
    root.add(texts);
    this.zarfAt = now;
    this.zarfLast = { at: now, label: envText('stamp'), clock: clock.text, line, items: z.items, k };
    this.zarfShown++;
    this.tweens.add({ targets: env, alpha: 1, y: cy - 8, duration: ZARF_MS.env });
    this.tweens.add({
      targets: m,
      scale: 1,
      alpha: 1,
      delay: ZARF_MS.env,
      duration: ZARF_MS.slam,
      ease: 'Quad.In',
      onComplete: () => {
        Audio.sfx('stamp');
        Haptic.medium();
        // sarsıntı yalnız evrimli zarfta (ONAYLANDI töreninin yerine geçer; ikramiye zarfı sarsmaz, F5S)
        if (z.evo) Sound.event('evo');
        if (!calm && z.evo) shakeCss(this.g.cameras.main, 120, 2);
        this.inkSplat(root, cx, cy, m.width, m.height, calm);
        this.tweens.add({ targets: texts, alpha: 1, duration: 120 });
      },
    });
    this.time.delayedCall(ZARF_MS.fadeAt, () =>
      this.tweens.add({
        targets: root,
        alpha: 0,
        duration: ZARF_MS.fade,
        onComplete: () => root.destroy(),
      }),
    );
  }
  /** Kaşe mürekkebi: damga kenarından 6 küçük kare dışa sıçrar, söner (azaltılmış harekette yok). */
  private inkSplat(
    root: Phaser.GameObjects.Container,
    cx: number,
    cy: number,
    w: number,
    h: number,
    calm: boolean,
  ) {
    if (calm) return;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4,
        x0 = Math.round(cx + Math.cos(a) * (w / 2)),
        y0 = Math.round(cy + Math.sin(a) * (h / 2)),
        d = this.add.rectangle(x0, y0, 3, 3, 0xd63a52).setOrigin(0.5);
      root.add(d);
      this.tweens.add({
        targets: d,
        x: Math.round(x0 + Math.cos(a) * 14),
        y: Math.round(y0 + Math.sin(a) * 10),
        alpha: 0,
        duration: 260,
      });
    }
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
  /**
   * Terfi kartı açılışı (T7, `ui/hud-juice.ts lvlPlan`): ekranda kart yokken gerçek oyunda önce terfi anı (kahramanda
   * halka + XP çubuğu nabzı; dünya zaten donuk: `choosing`), sonra kart katmanı alfa girişiyle. Elle adımlı kipte,
   * yeniden çekimde, Danışman'ın sıradaki seçiminde eskisi gibi hemen. Beklerken gelen ikinci olay yok sayılır: kart
   * açılınca güncel seçenekleri okur.
   */
  private openCards(opts: CardOption[]) {
    const g = this.g;
    if (this.lvlWait) return;
    const plan = lvlPlan(g.juiceLive, !this.cards?.active);
    if (!plan.wait) return this.showCards(opts);
    const cam = g.cameras.main,
      k = uiK(),
      p = g.p;
    this.juice?.moment(
      ((p.x - cam.worldView.x) * cam.zoom) / k,
      ((p.y - 10 - cam.worldView.y) * cam.zoom) / k,
      this.time.now,
    );
    this.lvlWait = this.time.delayedCall(plan.wait, () => {
      this.lvlWait = undefined;
      if (!g.choosing || g.over || !this.sys.isActive()) return;
      this.showCards(g.options);
      const c = this.cards;
      if (!c?.active) return;
      c.setAlpha(0);
      this.tweens.add({ targets: c, alpha: 1, duration: plan.fade });
    });
  }
  /**
   * Terfi kartları (Faz D, docs/ux/faz-cd-ulti-promo.md §3). Kart yüzü `ui/choice-card.ts` (zemin sabit kâğıt, bant =
   * nadirlik, departman rozeti, Tadil A/B dal rozeti). Seçili hâl (hover / klavye odağı / basılı): kart 4 px kalkar,
   * 2 px beyaz dış çerçeve (eğilme yok). Seçim: kartta başlayan tek dokunuş, fare tıkı, Enter, 1–N (`ui/tap-pick.ts`
   * açılış kilidi, 16 px kayma iptali); ONAY kaşesi `STAMP_MS` sonra `choose` (T30f H: form satırı + org şeması). Ayrıntı (K6): telefonda basılı tut
   * (`HOLD_MS`) → alt sayfa (bırakınca seçmez, "BUNU SEÇ"), PC'de hover 500 ms ya da `I` → kart yüzü yerinde döner.
   * Tuşlar (K4): R yeniden değerlendir, S atla, X kapsam dışı, I ayrıntı. Toplu terfi / Danışman (K5): tek sayaç
   * `i/N`, kartlar yerinde yenilenir, her yenilemede giriş kilidi yeniden.
   *
   * Faz 2: Tadil A/B kartlarının üstünde "<SİLAH> · TADİL ONAYI" bandı; eylem satırları 44 px (hakkı olan görünür, 0'da
   * soluk); Kapsam dışı modu.
   */
  private showCards(opts: CardOption[]) {
    const { width: W, height: H } = view(this),
      g = this.g;
    // yeniden çizim (Kapsam Dışı modu / Yeniden değerlendir): kilit ve giriş animasyonu yok. Toplu terfi / Danışman'ın
    // sıradaki seçimi (K5) yeniden çizim değil: kilit ve 120 ms alfa yeniden (yanlış dokunuş yok)
    const again0 = !!this.cards?.active && this.cards.getData('mode') === 'terfi',
      swap0 = opts.some((o) => o.kind === 'mod' && !!o.swap),
      refresh =
        again0 && (this.cards!.getData('pickI') !== g.pickI || !!this.cards!.getData('swap') !== swap0),
      again = again0 && !refresh;
    this.cards?.destroy();
    if (!again) this.kapsamMode = false;
    const kmode = this.kapsamMode && g.f2.kapsam > 0;
    this.kapsamMode = kmode;
    const items: CardOption[] = opts;
    const c = this.add.container(0, 0).setDepth(20);
    this.cards = c;
    c.setData('mode', 'terfi');
    c.setData('pickI', g.pickI);
    c.setData('swap', swap0);
    c.add(
      this.add
        .rectangle(0, 0, W, H, 0x0e0c16, 0.96) // T12: form tam ekran, HUD arkadan okunmaz (telefonda da)
        .setOrigin(0)
        .setInteractive(),
    );
    c.add(desk(this, W, H)); // arayüz v3: masa; evraklar üstünde
    focusScope(this, c, undefined, true); // PC: oklar yalnız kartlarda gezer, ilk kart odaklı
    const touchDev = this.sys.game.device.input.touch,
      hp = new TapPick(again ? this.time.now - 1000 : this.time.now);
    // yerleşim (T30f H, systems/promo-sheet.ts sheetPlace): telefonda üstte ince org şeması + altında performans
    // formu; PC'de solda şema sütunu, sağda form (≤ 860). Satırlar formda alt alta. T12 (Cenk 2026-12-13 "tam ekrana
    // yay"): telefonda blok güvenli alanın tepesinden başlar, kalan boşluk satırlara dağıtılır (`rowGrow`).
    const LY = layout.current,
      CL = LY.cards(Math.max(1, items.length)),
      row = CL.kind === 'row',
      phone = !row,
      SW = sheetWidth(W, row),
      cw = SW.fw;
    const newTitle = g.title !== this.shownTitle;
    this.shownTitle = g.title;
    // Faz D: imza değiştirici yer değiştirme sorusu (seçenekler yürürlükteki iki dal; seçilen çıkar)
    const swapQ = swap0;
    // T6: zarfın kartı "İKRAMİYE!" (SV artmaz); puanla gelen "TERFİ!" (SV zaten arttı)
    const head = swapQ
      ? 'TADİL'
      : kmode
        ? 'KAPSAM DIŞI'
        : items[0]?.kind === 'evo'
          ? 'EVRİM!'
          : g.cardKind === 'bonus'
            ? 'İKRAMİYE!'
            : 'TERFİ!';
    // overlay içinde doğan ilk-kez ipucu (R3.1): ekranda en çok 1 satır; ilk terfi önce, sonra ilk evrim adayı,
    // sonra Faz 2 ilk-kezleri (Tadil, departman, takaslı). Kapsam Dışı modunda talimat satırı onaylı ipucu.
    const tips = (Save.data.tips ??= []),
      terfiTip = !kmode && !again && !tips.includes('terfi'),
      // G: zarf kuralında evrim adayı satırı yönlendirme (kartla gelmez, 12:00 sonrası zarfla); tarif gizliyken de
      // gösterilir (oyuncu mekaniği burada öğrenir), ayrı bayrak `evoZarf` (Hikâye'de görülen ipucu onu yutmasın)
      zarfTip = !!g.evoRule && !kmode && !again && !terfiTip && !tips.includes('evoZarf'),
      evoTip = zarfTip
        ? items.some((o) => evoHint({ w: g.w, pas: g.pas, banW: g.ban?.w }, o))
          ? envText('card')
          : null
        : !kmode &&
            !again &&
            !terfiTip &&
            !hintSeen(tips, 'evoCandidate') &&
            items.some((o) => this.evoHint(o))
          ? hintText('evoCandidate')
          : null,
      f2Tip: F2HintId | null =
        kmode || again || terfiTip || evoTip
          ? null
          : items.some((o) => o.kind === 'mod') && !hintSeen(tips, 'tadil')
            ? 'tadil'
            : items.some((o) => o.kind === 'dept' || (o.kind === 'w' && tagsOf(o.id).length)) &&
                !hintSeen(tips, 'dept')
              ? 'dept'
              : items.some((o) => o.kind === 'p' && isTrade(o.id)) && !hintSeen(tips, 'trade')
                ? 'trade'
                : null;
    const sub = swapQ
      ? KITS.ui.swap
      : kmode
        ? null
        : terfiTip
          ? 'Ticket kapattıkça terfi alırsın. Birini seç:\nyeni silah, güçlendirme ya da sana özel bir hak.'
          : (evoTip ?? (f2Tip ? f2Hint(f2Tip) : null));
    // ipucu bayrağı yerleşimden sonra yazılır: küçük ekranda yer yoksa ipucu düşer ve sonraki terfide gelir
    const markTip = (shown: boolean) => {
      if (!(terfiTip || evoTip || f2Tip || (kmode && !hintSeen(tips, 'kapsam')))) return;
      if (!shown && (terfiTip || evoTip || f2Tip)) return;
      const k = terfiTip
        ? 'terfi'
        : evoTip
          ? zarfTip
            ? 'evoZarf'
            : flagOf('evoCandidate')
          : (f2Tip ?? 'kapsam');
      if (!tips.includes(k)) tips.push(k);
      Save.write();
    };
    // Faz D stat basamağı (kits.json stat; terfi başına, tavanlı): talimat şeridinde tek satır
    const stat = !swapQ && g.pickI === 1 && g.cardKind !== 'bonus' ? statLine(g.kit, g.p.level) : null;
    // köşe notu (onaylı havuz, ~%15, mesai başına 1): ekran başına bir kez; yeniden çizimde aynı kalır
    if (!again) this.promoCornerPick();
    // Tadil grubu (R10): A/B satırları formun başında; üstünde 30 px bant. R16: B dalı hedefe kilitliyse A'nın altında
    // kilitli şerit (8 + 56 + 12 px; satır değil, seçilemez). Tadil çifti yalnız imza olmayan silahın A/B'si (Faz D)
    const modN = swapQ ? 0 : items.filter((o) => o.kind === 'mod' && !isImza(g.kit, o.id)).length,
      lbId = modN === 1 && g.lockedB ? g.lockedB : null,
      lbView = lbId && goalsOn(search()) ? lockedBInfo(Save.data, lbId, goalCtxOf(search())) : null,
      stripH = lbView ? (H < 700 ? 44 : 56) : 0,
      bandH = modN ? 30 : 0,
      modGap = lbView ? 8 + stripH + 12 : 0;
    // eylem satırları (44 px): Özlük hakkı olanlar; PC tek satır, telefon 2 satır
    const rr = g.ofx.fx.reroll > 0 || g.rerolls > 0, // Faz E Kişisel Asistan: kalemi olmayana da
      at = g.f2.on && g.ofx.fx.atla > 0,
      kp = g.f2.on && g.ofx.fx.kapsam > 0,
      rows = swapQ ? 0 : kmode ? 1 : row ? (rr || at || kp ? 1 : 0) : (rr || at ? 1 : 0) + (kp ? 1 : 0);
    let act = rows ? 12 + rows * 44 + (rows - 1) * 8 : 0,
      oneRow = false; // 320×568: üç eylem düğmesi tek satırda
    let keysY = CL.keys ? CL.keys.y - 4 : H - insets().bottom - (row ? 16 : 24),
      keyRow = !!CL.keys,
      holdHint = touchDev && !kmode && keyHintsShown(Access.keyHints, 'hud', Save.data.runs ?? 0),
      hintH = row ? 0 : 24;
    // form üst bilgisi: koyu başlık şeridi (form adı + kod), kâğıt talimat şeridi (talimat; PC'de devamı ve amir;
    // altında danışman etiketi, yeni unvan, stat basamağı, ipucu, telefonda köşe notu)
    let headH = phone ? 30 : 34,
      dense = false;
    const pad = phone ? 12 : 16,
      sheet = this.add.container(0, 0),
      ftxt = (x: number, y: number, t: string, size: number, color: string, weight = '800') =>
        this.add.text(x, y, t, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: weight, color });
    // arayüz v3: talimat kâğıdı ile evraklar arası ve evrakların arası (masa görünür)
    const sheetGap = phone ? 7 : 10,
      cardGap = phone ? 7 : 10,
      gapsH = (Math.max(1, items.length) - 1) * cardGap;
    let footH = phone ? 0 : 34;
    // talimat şeridi; `lean` (küçük ekranda form sığmazsa): ipucu ve telefondaki köşe notu düşer
    const buildStrip = (lean: boolean) => {
      const insT: Phaser.GameObjects.Text[] = [];
      let sy = headH + 8;
      const ins = ftxt(
        pad,
        sy,
        kmode ? FORM.ui.kapsamHint : FORM.ui.form.instruction,
        15,
        kmode ? NOTE_RED : '#1b1724',
      );
      ins.setWordWrapWidth(cw - 2 * pad, true);
      insT.push(ins);
      if (!phone && !kmode) {
        const more = ftxt(pad + ins.width + 6, sy, FORM.ui.form.instructionPc, 15, STRIP_SOFT, '600'),
          amir = ftxt(cw - pad, sy, FORM.ui.form.amirPc, 15, STRIP_SOFT, '600').setOrigin(1, 0);
        if (more.x + more.width + 16 > amir.x - amir.width) amir.setVisible(false);
        if (more.x + more.width > cw - pad) more.setVisible(false);
        insT.push(more, amir);
      }
      sy += ins.height + 4;
      // T12: tek vurgu rengi (mavi = yeni unvan), mizah kırmızı; geri kalan mürekkep (gri-üstüne-gri yok)
      const lines: [string, string][] = [];
      if (g.pickN > 1 && g.pickTag) lines.push([g.pickTag, '#1b1724']);
      if (newTitle) lines.push([fill(FORM.ui.newTitle, { b: g.title }), '#2d4fa8']);
      if (stat) lines.push([stat, '#1b1724']);
      if (sub && (!lean || swapQ)) lines.push([sub, STRIP_SOFT]);
      if (phone && this.promoCorner && !lean) lines.push([this.promoCorner, NOTE_RED]);
      for (const [t, col] of lines) {
        const o = ftxt(pad, sy, t, 14, col, '700').setLineSpacing(3);
        o.setWordWrapWidth(cw - 2 * pad, true);
        insT.push(o);
        sy += o.height + 4;
      }
      return { insT, insH: sy + 9 + sheetGap - headH };
    };
    let strip = buildStrip(false),
      lean = false;
    // satırlar (ui/choice-card.ts formRow): telefonda ≥ 110, PC ≥ 100; içerik uzarsa esner, hiçbir metin kesilmez
    const minRow = phone ? FORM_ROW_MIN.phone : FORM_ROW_MIN.pc,
      mkFaces = (minOf: (i: number) => number) =>
        items.map((o, i) => {
          const f = this.faceIn(o, touchDev ? undefined : i + 1),
            fin: FormIn = {
              ...f,
              n: i + 1,
              prefix: rowPrefix,
              note: o.kind === 'evo' ? this.promoNote(o.id) : null,
              notePrefix: FORM.ui.row.notePrefix,
              evoChip: o.kind === 'evo' ? FORM.ui.row.evoChip : undefined,
              card: cardKindOf(o),
              dense,
            };
          return { f, ...formRow(this, fin, cw, minOf(i), phone) };
        });
    let faces = mkFaces(() => minRow);
    let rowsH = bandH + faces.reduce((a, f) => a + f.h, 0) + gapsH + modGap;
    const top0 = Math.max(16, insets().top + 8),
      place = () =>
        sheetPlace({
          W,
          fw: cw,
          col: SW.col,
          top: top0,
          minTop: insets().top + 4,
          bottom: keysY,
          formH: headH + strip.insH + rowsH + footH,
          below: act + hintH,
        }),
      fits = (q: ReturnType<typeof sheetPlace>) => q.form.y + q.form.h + act + hintH <= keysY + 0.5;
    // küçük ekran (SE 375×667, PC 1024×600): sığmazsa sırayla PC alt imza satırı, "Basılı tut" ipucu, sonra
    // talimat şeridindeki ipucu ve köşe notu düşer (satırlar ve düğmeler küçülmez: ≥ 110 / 44 px)
    let L = place();
    if (phone && L.schema.slim) {
      // org şeması başlığa inecekse önce form başlık şeridi düşer (şema oyuncuya daha çok şey söyler)
      headH = 0;
      strip.insT.forEach((o) => o.destroy());
      strip = buildStrip(false);
      L = place();
    }
    if (!fits(L) && footH) {
      footH = 0;
      L = place();
    }
    if (!fits(L) && hintH) {
      hintH = 0;
      holdHint = false;
      L = place();
    }
    if (!fits(L) && keyRow) {
      // PC alt tuş satırı: satırlarda 1–3 kapakları, düğmede R zaten var
      keyRow = false;
      keysY = H - insets().bottom - 12;
      L = place();
    }
    if (!fits(L)) {
      strip.insT.forEach((o) => o.destroy());
      strip = buildStrip(true);
      lean = true;
      L = place();
    }
    if (!fits(L) && phone) {
      // 320×568: açıklama kısa satıra iner, departman rozetleri düşer (tam hâli basılı tutunca ayrıntıda)
      dense = true;
      faces.forEach((f) => f.objs.forEach((o) => o.destroy()));
      faces = mkFaces(() => minRow);
      rowsH = bandH + faces.reduce((a, f) => a + f.h, 0) + gapsH + modGap;
      L = place();
    }
    if (!fits(L) && !row && rows === 2 && rr && at) {
      oneRow = true;
      act = 12 + 44;
      L = place();
    }
    if (!fits(L) && phone && !headH && !kmode && !swapQ && g.pickN < 2) {
      // son basamak: talimat kâğıdı düşer (unvan geçişi üst şeritte zaten yazıyor)
      strip.insT.forEach((o) => o.destroy());
      strip = { insT: [], insH: 0 };
      L = place();
    }
    markTip(!lean || swapQ);
    // T12 tam ekran: kalan dikey boşluk satırlara dağıtılır (satır başına tavanlı), satır içeriği dikeyde ortalanır
    {
      const formH0 = headH + strip.insH + rowsH + footH,
        floor = keysY - act - hintH,
        spare = phone ? floor - (L.form.y + formH0) : floor - top0 - formH0,
        grow = rowGrow(Math.floor(spare), faces.length, phone ? ROW_GROW.phone : ROW_GROW.pc);
      if (grow > 0) {
        const hs = faces.map((f) => f.h);
        faces.forEach((f) => f.objs.forEach((o) => o.destroy()));
        faces = mkFaces((i) => hs[i] + grow);
        rowsH = bandH + faces.reduce((a, f) => a + f.h, 0) + gapsH + modGap;
        L = place();
      }
    }
    const insT = strip.insT,
      insH = strip.insH,
      formH = headH + insH + rowsH + footH;
    c.setData('lean', lean); // test: küçük ekran yerleşimi
    // talimat kâğıdı: siyah başlık şeridi (form adı + kod) + krem kâğıt; evraklar altında ayrı ayrı durur
    const fTitle = ftxt(pad, headH / 2, FORM.ui.form.title, 14, KIT.yellow)
        .setOrigin(0, 0.5)
        .setLetterSpacing(1),
      fCode = ftxt(cw - pad - 3, headH / 2, FORM.ui.form.code, 13, '#b9b1d6')
        .setOrigin(1, 0.5)
        .setLetterSpacing(1);
    // dar telefonda (SE) form kodu başlığa değerse düşer (başlık önce gelir)
    if (!headH || fTitle.x + fTitle.width + 12 > fCode.x - fCode.width) fCode.setVisible(false);
    sheet.add([
      ...(insH
        ? [panel(this, 'paper', 0, headH ? 4 : 0, cw, headH + insH - sheetGap - (headH ? 4 : 0))]
        : []),
      ...(headH ? [panel(this, 'strip', 0, 0, cw, headH + 3)] : []),
      fTitle.setVisible(!!headH),
      fCode,
      ...insT,
    ]);
    if (footH) {
      const fy = formH - footH;
      sheet.add([
        ftxt(pad, fy + footH / 2, `${FORM.ui.form.signPc} ___`, 14, '#d9d2f2', '700').setOrigin(0, 0.5),
        ftxt(cw - pad, fy + footH / 2, FORM.ui.form.growthPc, 14, '#d9d2f2', '700').setOrigin(1, 0.5),
      ]);
      if (this.promoCorner) {
        const cn = ftxt(cw / 2, fy + footH / 2, this.promoCorner, 14, '#ffb3bb', '800').setOrigin(0.5);
        if (cn.width < cw - 2 * pad - 2 * 220) sheet.add(cn);
        else cn.destroy();
      }
    }
    sheet.setPosition(L.form.x, L.form.y);
    c.add(sheet);
    // org şeması (ui/promo-schema.ts): kahraman + silah kutuları, kademe çubuğu; odaktaki satıra göre rozet
    // S3 Mülakat: 5 kadro × 5 kademe (`modes.json tierRules`); kural yoksa bugünkü 4 × 3
    const tr = g.tier,
      boxes = tr ? schemaBoxes(g.w, tr.maxW, () => tr.maxLv) : schemaBoxes(g.w),
      P = PERSONA[g.persona],
      ts = titleStep(g.persona, g.p.level),
      schema = drawSchema(this, {
        mode: L.schema.mode,
        x: L.schema.x,
        y: L.schema.y,
        w: L.schema.w,
        h: L.schema.h,
        slim: L.schema.slim,
        head,
        headColor: kmode ? '#ff6b7d' : COL.postit,
        pick: g.pickN > 1 ? `${g.pickI}/${g.pickN}` : undefined,
        step: stepText(g.title || ts.cur, ts.next),
        stepFrom: g.title || ts.cur,
        stepTo: ts.next,
        persona: g.persona,
        heroName: phone ? (P?.name ?? '').split(' · ')[0] : (P?.lakap ?? ''),
        heroLine: fill(FORM.ui.schema.heroPc, { a: g.title || ts.cur, x: g.p.level }),
        boxes,
        name: (id) => WD[id]?.name ?? id,
        icon: (id, x, y, px) => iconImage(this, id, x, y, px, WD[id]?.icon ?? ''),
      });
    c.add(schema.c);
    schema.apply(schemaView(boxes, null));
    c.setData('schema', schema); // test: org şeması
    const rowsTop = L.form.y + headH + insH;
    if (modN) {
      const mo = items.find((o) => o.kind === 'mod') as ModOption,
        last = (g.f2.modOff[mo.id] ?? 0) >= FAZ2.mod.offers,
        by = rowsTop + 15,
        bx0 = L.form.x,
        bw = cw;
      const band = this.add.rectangle(bx0 + bw / 2, by, bw, 30, 0x1b1724).setStrokeStyle(1, 0xd8b04a);
      const bl = this.add
        .text(bx0 + 10, by, `${(WD[mo.id]?.name ?? mo.id).toLocaleUpperCase('tr')} · TADİL ONAYI`, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: '#ffd84d',
        })
        .setOrigin(0, 0.5)
        .setLetterSpacing(0.6);
      // sağda dal harfleri dal renginde (K3); kilitliyse "B · kilit metni", son hakta "SON HAK"
      const rx = bx0 + bw - 10,
        hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
      const parts: [string, string][] = lbView
        ? [
            ['B', hex(BRANCH_COL.b)],
            [` · ${gt('locked')}`, COL.ink],
          ]
        : [
            ...(last ? ([['SON HAK · ', '#ff6b7d']] as [string, string][]) : []),
            ['A', hex(BRANCH_COL.a)],
            [' / ', COL.ink],
            ['B', hex(BRANCH_COL.b)],
          ];
      c.add([band, bl]);
      let px = rx;
      for (const [t, col] of [...parts].reverse()) {
        const o = this.add
          .text(px, by, t, { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: col })
          .setOrigin(1, 0.5);
        c.add(o);
        px -= o.width;
      }
      c.setData('band', bl.text);
    }
    const cards: Phaser.GameObjects.Container[] = [],
      bgs: Phaser.GameObjects.Rectangle[] = [],
      sels: ((on: boolean) => void)[] = [],
      details: ((on: boolean) => void)[] = [];
    let stamping = false,
      sel = -1,
      /** dokunmatikte basılı kart; iptal/bırakınca seçili hâl söner */
      pressed = -1,
      /** ayrıntı yüzü açık kart (PC) */
      detailI = -1,
      /** telefon alt sayfası açık */
      sheetOpen = false,
      /** seçimden sonra joystick'e devredilecek parmak (mühür sırasında yeniden basan; GameScene.handJoy) */
      pressP: Phaser.Input.Pointer | undefined,
      /** evrim onay zinciri ritüeli (dokunuş / Enter / Esc atlar) */
      ritual: Ritual | null = null;
    /** satırların ekran üstü (ritüel paneli seçilen satırın altına/üstüne yerleşir) */
    const rowTop: number[] = [];
    const setSel = (i: number) => {
      if (stamping) return;
      sel = i;
      sels.forEach((f, k) => f(k === i));
      schema.apply(schemaView(boxes, items[i] ?? null)); // odaktaki satırın etkileyeceği kutu parlar
    };
    const setDetail = (i: number) => {
      if (detailI === i) return;
      if (detailI >= 0) details[detailI]?.(false);
      detailI = i;
      if (i >= 0) details[i]?.(true);
    };
    const unpress = () => {
      if (pressed < 0 || hp.card === pressed) return;
      pressed = -1;
      if (!stamping) setSel(-1);
    };
    const handoff = () => {
      const p = pressP;
      if (p?.isDown && p.wasTouch) g.handJoy(p.id, p.x / DPR, p.y / DPR);
    };
    /** kartı kapatmayan seçim yolu: Kapsam Dışı (kart değişir) */
    const banAt = (i: number) => {
      const card = cards[i];
      stamping = true;
      c.setData('stamped', true);
      const m = this.stampMark(FORM.ui.row.stampKapsam, 18, true, -8).setPosition(faces[i].stamp.x - 20, 0);
      card.add(m.setScale(1.6).setAlpha(0));
      this.tweens.add({ targets: m, scale: 1, alpha: 1, duration: STAMP_DROP, ease: 'Quad.In' });
      Audio.sfx('stamp');
      Haptic.medium();
      this.time.delayedCall(200, () => {
        if (!c.active || !g.choosing) return;
        this.kapsamMode = false; // bir dokunuş bir hak: yenilenen ekran normal kipte
        if (!g.banCard(i)) stamping = false;
      });
    };
    const pickCard = (i: number) => {
      const o = items[i],
        card = cards[i];
      if (!o || !card || stamping || !c.active || !g.choosing) return;
      hp.cancel();
      pressP = undefined;
      if (kmode) {
        if (bannable(o as CardOption)) banAt(i);
        return;
      }
      setDetail(-1);
      setSel(i);
      stamping = true;
      c.setData('stamped', true);
      const fc = faces[i],
        dimOthers = () => cards.forEach((k, j) => j !== i && k.setAlpha(0.4));
      if (o.kind === 'evo') {
        // evrim (T30f; T12 okunur, Cenk 2026-12-13): Amir → Müdür → İK parafı + altın mühür kendi panelinde (seçilen
        // satırın altında, yer yoksa üstünde), her adım kendi mizah satırıyla; ~3,5 sn. İlk dokunuş kalan adımları
        // gösterir, mühürden 400 ms sonra dokunuş kapatır (systems/promo-sheet.ts ritualTap).
        dimOthers();
        const bi = boxes.findIndex((b) => b.id === o.from),
          pw = phone ? cw : Math.min(cw, 640),
          px = L.form.x + Math.round((cw - pw) / 2),
          minY = insets().top + 8,
          maxY = H - insets().bottom - 8;
        ritual = playRitual(
          this,
          c,
          pw,
          (hh) => {
            let y = rowTop[i] + fc.h + 6;
            if (y + hh > maxY) y = rowTop[i] - 6 - hh;
            if (y < minY) y = Math.max(minY, maxY - hh);
            return { x: px, y };
          },
          phone,
          { paraf: PARAF_POOLS.map((p) => this.promoNote(o.id, p)), seal: this.promoNote(o.id, 'seal') },
          {
            paraf: () => Haptic.light(),
            seal: () => {
              Audio.sfx('stamp');
              Haptic.medium();
              schema.promote(bi, o.id);
              fc.chip?.setText(FORM.ui.row.evoChipDone);
            },
            done: () => {
              if (!c.active || !g.choosing) return;
              this.ritualAt = this.time.now; // dünyadaki ONAYLANDI damgası çıkmaz (H'de tek damga)
              g.choose(o);
              handoff();
            },
          },
          reducedMotion(),
        );
        c.setData('ritual', ritual); // test: ritüel
        return;
      }
      this.stampDown(card, fc.stamp.x, fc.stamp.y, fc.h, dimOthers);
      this.time.delayedCall(STAMP_MS, () => {
        if (!c.active || !g.choosing) return;
        g.choose(o);
        handoff();
      });
    };
    /** R16 baloncuk ya da ayrıntı sayfası açıkken ve kapanıştan sonraki 200 ms: hiçbir kart seçilmez */
    let tipOpen = false,
      tipGuard = 0;
    const tipBusy = () => tipOpen || sheetOpen || this.time.now < tipGuard;
    /** klavye yolu (Enter, 1–N): yalnız PC açılış kilidinden sonra; ayrıntı yüzü açıkken de seçer (§3.9) */
    const keyPick = (i: number) => {
      if (!tipBusy() && hp.keyOk(this.time.now)) pickCard(i);
    };
    /** telefon ayrıntı alt sayfası (§3.9): bırakınca seçmez; "BUNU SEÇ" ayrı düğme, ilk 250 ms düğmeler pasif */
    const openSheet = (i: number) => {
      if (sheetOpen || stamping || !c.active || !g.choosing || !items[i]) return;
      sheetOpen = true;
      Haptic.select();
      const f = faces[i].f,
        pw = Math.min(W - 32, 480),
        sc = this.add.container(0, 0),
        openAt = this.time.now,
        armed = () => this.time.now >= openAt + 250;
      const dim = this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.6).setOrigin(0).setInteractive();
      const body = detailBody(this, f, pw - 8),
        panH = 4 + body.h + 12 + 48 + 8 + 44 + 12,
        py = Math.max(insets().top + 8, H - insets().bottom - 16 - panH),
        px = Math.round(W / 2 - pw / 2);
      const pan = panel(this, 'paper', px, py, pw + 3, panH + 4).setInteractive();
      sc.add([dim, pan]);
      const inner = this.add.container(px + 4, py + 4, body.objs);
      sc.add(inner);
      const close = () => {
        if (!sheetOpen) return;
        sheetOpen = false;
        tipGuard = this.time.now + 200;
        sc.destroy();
      };
      // dokunuş sayfa içinde ve 250 ms'den sonra başlamalı (basılı parmak "BUNU SEÇ"e kaymaz)
      const tapBtn = (
        x: number,
        y: number,
        w: number,
        h: number,
        label: string,
        fn: () => void,
        pri: boolean,
      ) => {
        let down = false;
        const b = button(
          this,
          x,
          y,
          w,
          h,
          label,
          () => {
            if (!down) return;
            down = false;
            fn();
          },
          pri,
        );
        (b.list[0] as Phaser.GameObjects.GameObject)
          .on('pointerdown', () => (down = armed()))
          .on('pointerout', () => (down = false));
        sc.add(b);
        return b;
      };
      const by = py + 4 + body.h + 12;
      tapBtn(
        W / 2,
        by + 24,
        pw - 24,
        48,
        FORM.ui.buttons.sheetPick,
        () => {
          close();
          tipGuard = 0;
          pickCard(i);
        },
        true,
      );
      tapBtn(W / 2, by + 48 + 8 + 22, pw - 24, 44, FORM.ui.buttons.sheetBack, close, false);
      let dimDown = false;
      dim
        .on('pointerdown', () => (dimDown = armed()))
        .on('pointerup', () => {
          if (dimDown) close();
          dimDown = false;
        });
      sc.setAlpha(0);
      this.tweens.add({ targets: sc, alpha: 1, duration: 80 });
      c.add(sc);
      c.setData('sheet', sc); // test: alt sayfa
      c.setData('closeSheet', close);
    };
    let cy = rowsTop + bandH;
    items.forEach((o, i) => {
      const { f, objs, h } = faces[i],
        y = Math.round(cy + h / 2),
        x = L.form.x + cw / 2;
      rowTop[i] = y - h / 2;
      cy += h + (modGap && i === modN - 1 ? modGap : 0) + cardGap;
      const card = this.add.container(x, y),
        lift = this.add.container(0, 0);
      const shadow = this.add.rectangle(0, 0, cw, h, 0x0e0c16, 0).setVisible(false),
        // dokunma alanı: kart boyu (evrakın görünmez zemini; giriş kayması bunu oynatmaz)
        bg = this.add.rectangle(0, 0, cw, h, 0xffffff, 0.001),
        face = cardFace(this, cardKindOf(o), cw, h),
        // seçili (odak/hover/basılı): evrakın çevresinde kırmızı keçeli kalem çerçevesi (anında, tween yok)
        edge = panel(
          this,
          'sel',
          -cw / 2 - 3,
          -h / 2 - 3,
          cw + 6 - CARD_DROP + 2,
          h + 6 - CARD_DROP + 2,
        ).setAlpha(0);
      const canBan = kmode && bannable(o as CardOption),
        extra: Phaser.GameObjects.GameObject[] = [face];
      if (kmode && canBan) {
        // Kapsam dışı: uygun satırda 2 px koyu kesik çerçeve (kâğıt zeminde)
        const dash = this.add.graphics();
        dash.lineStyle(2, 0x1b1724, 1);
        const x0 = -cw / 2 + 5,
          y0 = -h / 2 + 5,
          w2 = cw - 10 - CARD_DROP,
          h2 = h - 10 - CARD_DROP;
        for (let k = 0; k < w2; k += 12) {
          dash.lineBetween(x0 + k, y0, x0 + Math.min(k + 6, w2), y0);
          dash.lineBetween(x0 + k, y0 + h2, x0 + Math.min(k + 6, w2), y0 + h2);
        }
        for (let k = 0; k < h2; k += 12) {
          dash.lineBetween(x0, y0 + k, x0, y0 + Math.min(k + 6, h2));
          dash.lineBetween(x0 + w2, y0 + k, x0 + w2, y0 + Math.min(k + 6, h2));
        }
        extra.push(dash);
      }
      lift.add([bg, ...extra, ...objs, edge]);
      // PC ayrıntı yüzü (§3.9): aynı yerde, aynı boyut; ilk açılışta kurulur
      let back: Phaser.GameObjects.Container | null = null;
      details.push((on: boolean) => {
        if (on && !back) {
          const b = detailBody(this, f, cw - CARD_DROP, h - CARD_DROP);
          back = this.add.container(-cw / 2, -h / 2, [
            panel(this, 'paper', -3, -3, cw - CARD_DROP + 9, h - CARD_DROP + 10),
            ...b.objs,
          ]);
          lift.addAt(back, lift.list.length - 1);
        }
        objs.forEach((ob) => (ob as unknown as Phaser.GameObjects.Components.Visible).setVisible(!on));
        back?.setVisible(on);
      });
      card.add([shadow, lift]);
      if (kmode && !canBan) {
        // çıkarılamaz satır soluk; damga yerinde (ONAY kaşesinün yeri) renksiz "ÇIKARILAMAZ"
        lift.setAlpha(0.4);
        card.add(
          this.add
            .text(faces[i].stamp.x, 0, 'ÇIKARILAMAZ', {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: '#f5f1ff',
              backgroundColor: '#1b1724',
              padding: { x: 6, y: 3 },
            })
            .setOrigin(0.5)
            .setLetterSpacing(1),
        );
      }
      if (!again) {
        // evrak masaya atılır: çizim 220 ms'de yerine kayar (açılış kilidinden, 350/500 ms, önce biter; dokunma alanı
        // sabit kalsın diye zemin ters yönde telafi edilir). Azaltılmış harekette yalnız saydamlık.
        card.setAlpha(0);
        this.tweens.add({ targets: card, alpha: 1, duration: CARDS_IN });
        if (!reducedMotion()) {
          const dir = i % 2 ? 1 : -1,
            q = { t: 0 };
          lift.setPosition(dir * 34, -16);
          bg.setPosition(-dir * 34, 16);
          this.tweens.add({
            targets: q,
            t: 1,
            delay: i * 30,
            duration: 160,
            ease: 'Back.Out',
            onUpdate: () => {
              if (!lift.active) return;
              const dx = Math.round(dir * 34 * (1 - q.t)),
                dy = Math.round(-16 * (1 - q.t));
              lift.setPosition(dx, dy);
              bg.setPosition(-dx, -dy);
            },
          });
        }
      }
      let on0 = false;
      const selOn = (on: boolean) => {
        if (on === on0) return;
        on0 = on;
        // tween yok (§3.1): çerçeve anında
        edge.setAlpha(on ? 1 : 0);
      };
      cards.push(lift);
      bgs.push(bg);
      sels.push(selOn);
      let hoverT: Phaser.Time.TimerEvent | undefined, outT: Phaser.Time.TimerEvent | undefined;
      bg.setInteractive({ useHandCursor: true })
        .on('pointerdown', (p: Phaser.Input.Pointer) => {
          if (stamping || tipBusy() || !hp.down(p.id, i, p.x / DPR, p.y / DPR, this.time.now, p.wasTouch))
            return;
          setSel(i);
          if (p.wasTouch) {
            pressed = i;
            // telefon: basılı tut → ayrıntı alt sayfası (bırakınca seçmez); sahne `update`'inde yoklanır
          }
        })
        .on('pointerover', (p: Phaser.Input.Pointer) => {
          if (stamping || p.wasTouch || p.isDown) return;
          setSel(i); // fare hover
          outT?.remove();
          hoverT?.remove();
          // PC: hover ≥ 500 ms → ayrıntı yüzü
          hoverT = this.time.delayedCall(500, () => {
            if (c.active && sel === i && !stamping) setDetail(i);
          });
        })
        .on('pointerout', (p: Phaser.Input.Pointer) => {
          hp.leave(p.id, i);
          unpress();
          hoverT?.remove();
          if (!p.wasTouch && sel === i) setSel(-1);
          if (detailI === i)
            outT = this.time.delayedCall(150, () => {
              if (c.active && detailI === i && sel !== i) setDetail(-1);
            });
        });
      // PC: oklarla gez, Enter ile seç; odaklı kart seçili hâlde (halka yok: kart kendi çerçevesini çizer)
      focusable(this, bg, () => keyPick(i), {
        box: bg,
        ring: false,
        onFocus: () => {
          setSel(i);
          if (detailI >= 0 && detailI !== i) setDetail(i);
        },
      });
      c.add(card);
    });
    // basış takibi (sahne düzeyi): kayma iptali ve bırakma; bırakılan yer altındaki kart (yalnız en üstteki nesne).
    // Mühür sırasında ekrana yeniden basan parmak seçimden sonra joystick olur.
    const onDown = (p: Phaser.Input.Pointer) => {
      if (stamping && p.wasTouch) pressP = p;
      if (ritual && !ritual.over) ritual.tap(); // ritüel: önce kalan adımlar, mühürden 400 ms sonra kapanır
    };
    const onMove = (p: Phaser.Input.Pointer) => {
      hp.move(p.id, p.x / DPR, p.y / DPR);
      unpress();
    };
    const onUp = (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      const k = bgs.findIndex((b) => over.includes(b)),
        pick = hp.up(p.id, k);
      if (pick >= 0 && !tipBusy()) pickCard(pick);
      else unpress();
    };
    // basılı tutma yoklaması (zamanlayıcı değil: oyun saatiyle, kare atlayan cihazda da HOLD_MS'de açılır)
    const onHold = () => {
      if (pressed < 0 || !c.active) return;
      const k = hp.held(this.time.now);
      if (k < 0) return;
      hp.cancel();
      pressed = -1;
      setSel(-1);
      openSheet(k);
    };
    this.events.on('update', onHold);
    this.input.on('pointerdown', onDown);
    this.input.on('pointermove', onMove);
    this.input.on('pointerup', onUp);
    c.setData('bgs', bgs); // test: kart zeminleri (tests/day.mjs kart seçimi)
    c.setData(
      'heights',
      faces.map((f) => f.h),
    );
    c.setData('detail', (i: number) => setDetail(i)); // test/kare kancası: PC ayrıntı yüzü
    c.setData('openSheet', (i: number) => openSheet(i)); // test/kare kancası: telefon alt sayfası
    c.once('destroy', () => {
      this.events.off('update', onHold);
      this.input.off('pointerdown', onDown);
      this.input.off('pointermove', onMove);
      this.input.off('pointerup', onUp);
    });
    const cardsEnd = L.form.y + formH;
    // R16 kilitli B şeridi: A kartının altında; dokununca "nasıl açılır" baloncuğu (açılış kilidi + mühürde yok sayılır)
    if (lbView) {
      const stTop = rowsTop + bandH + faces[0].h + 8,
        stX = L.form.x + cw / 2,
        strip = lockedStrip(this, stX, stTop + stripH / 2, cw, lbView, stripH).setName('lockedB');
      c.add(strip);
      if (kmode) strip.setAlpha(0.4);
      else {
        const hit = strip.list[0] as Phaser.GameObjects.Rectangle;
        const open = () => {
          if (tipOpen || stamping || !c.active || !g.choosing) return;
          tipOpen = true;
          hp.cancel();
          const b = tipBalloon(
            this,
            W,
            H,
            stX,
            stTop,
            stTop + stripH,
            cw,
            lbView,
            () => {
              tipOpen = false;
              tipGuard = this.time.now + 200;
            },
            strip,
          );
          c.add(b.c);
          c.setData('tip', b.c); // test: baloncuk
        };
        let down = false;
        hit
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', (p: Phaser.Input.Pointer) => (down = hp.armed(this.time.now, p.wasTouch)))
          .on('pointerout', () => (down = false))
          .on('pointerup', () => {
            if (down && !tipBusy()) open();
            down = false;
          });
        focusable(this, hit, () => !tipBusy() && hp.keyOk(this.time.now) && open(), { box: strip });
        c.setData('openTip', open); // test kancası
      }
    }
    // eylem düğmeleri: açılış kilidi + mühür sırasında yok sayılır (kaza koruması; UX R11/R12)
    const guard = (fn: () => void) => (p?: Phaser.Input.Pointer) => {
      if (stamping || tipBusy() || !c.active || !g.choosing || !hp.armed(this.time.now, !!p?.wasTouch))
        return;
      fn();
    };
    const acts: Phaser.GameObjects.Container[] = [];
    const actBtn = (
      x: number,
      y: number,
      w: number,
      label: string,
      fn: () => void,
      on: boolean,
      icon?: string,
      key?: string,
    ) => {
      // dokunma/fare: basış düğmede ve kilitten sonra başlamalı (joystick parmağı düğmenin üstünde kalkınca tetiklemez)
      let down = false;
      const g1 = guard(fn),
        tap = (p?: Phaser.Input.Pointer) => {
          if (p && typeof p.wasTouch === 'boolean') {
            if (!down) return;
            down = false;
          }
          g1(p);
        };
      const showKey = !!key && !touchDev;
      const b = button(this, x, y, w, 44, label, tap, false, showKey ? undefined : icon);
      const hit = b.list[0] as Phaser.GameObjects.GameObject;
      hit
        .on('pointerdown', (p: Phaser.Input.Pointer) => (down = hp.armed(this.time.now, p.wasTouch)))
        .on('pointerout', () => (down = false));
      // dar düğmede uzun etiket: yazı 16 → 13 px'e iner (kesilmez), ikon/tuş kapağıyla birlikte yeniden ortalanır
      const tx = b.list.find((o) => o.type === 'Text') as Phaser.GameObjects.Text | undefined,
        im = b.list.find((o) => o.type === 'Image') as Phaser.GameObjects.Image | undefined,
        room = w - 20 - (im ? im.width + 6 : 0) - (showKey ? 26 : 0);
      if (tx) {
        for (let f = 15; tx.width > room && f >= 12; f--) tx.setFontSize(f);
        (b.getData('relabel') as (s: string) => void)(label);
        // dar telefonda (SE) ikonlu etiket yine sığmıyorsa ikon düşer, yazı ortalanır
        if (im && tx.width > w - 20 - im.width - 6) {
          im.setVisible(false);
          tx.setX(0);
        }
        // 320'de yine sığmayan etiket iki satıra sarılır (kesilmez, düğmeden taşmaz)
        if (tx.width > w - 20)
          tx.setFontSize(12)
            .setAlign('center')
            .setLineSpacing(-2)
            .setWordWrapWidth(w - 12, true)
            .setOrigin(0.5)
            .setPosition(-2, -3);
        if (showKey) {
          // PC: tuş kapağı yazının solunda (K4)
          const cap = keyCap(this, 0, 0, key!, 20);
          tx.x += 13;
          cap.setPosition(tx.x - tx.width * tx.originX - 8 - cap.width / 2, 0);
          b.add(cap);
        }
      }
      if (!on) b.setAlpha(0.45);
      c.add(b);
      acts.push(b);
      return b;
    };
    // eylem düğmeleri: PC kart bloğu altında tek satır (en çok 816), telefonda kart genişliğinde 2 satır
    const aw = cw,
      ax = L.actX;
    let ay = cardsEnd + 12 + 22;
    // PC: Esc (Kapsam Dışı = vazgeç, ayrıntı = kapat); katmanla birlikte kalkar
    const esc = (fn: () => void) => {
      const kb2 = this.input.keyboard;
      if (!kb2) return;
      const h = (e: KeyboardEvent) => {
        if (!e.repeat && e.key === 'Escape' && c.active) guard(fn)();
      };
      kb2.on('keydown', h);
      c.once('destroy', () => kb2.off('keydown', h));
    };
    const reroll = () => g.rerolls > 0 && g.reroll(),
      skipLeft = Math.max(0, FAZ2.atla.max - g.f2.skips),
      skip = () => {
        if (!g.skipCard()) return;
        g.floatText(g.p.x, g.p.y - 30, `+%${Math.round(FAZ2.atla.pay * 100)} prim`, '#ffd84d');
      },
      kapsam = () => this.setKapsam(true);
    if (swapQ) {
      // yer değiştirme sorusunda eylem yok (seçim zorunlu)
    } else if (kmode) {
      actBtn(ax, ay, aw, FORM.ui.buttons.cancel, () => this.setKapsam(false), true);
      esc(() => this.setKapsam(false));
    } else if (row) {
      // PC tek satır (§3.1): R · K · X (CARD_KEYS), her biri (aw − 24) / 3
      const list: [string, () => void, boolean, string, string?][] = [];
      if (rr)
        list.push([
          fill(FORM.ui.buttons.reroll, { x: g.rerolls }),
          reroll,
          g.rerolls > 0,
          CARD_KEYS.reroll,
          'reroll',
        ]);
      if (at) list.push([fill(FORM.ui.buttons.skip, { x: skipLeft }), skip, skipLeft > 0, CARD_KEYS.skip]);
      if (kp)
        list.push([
          fill(FORM.ui.buttons.kapsam, { x: g.f2.kapsam }),
          kapsam,
          g.f2.kapsam > 0,
          CARD_KEYS.kapsam,
        ]);
      const bw = Math.floor((aw - 24) / 3),
        x0 = ax - (list.length * bw + (list.length - 1) * 12) / 2 + bw / 2;
      list.forEach(([label, fn, on, key, icon], k) =>
        actBtn(x0 + k * (bw + 12), ay, bw, label, fn, on, icon, key),
      );
      esc(() => setDetail(-1));
    } else {
      const actKp = (x: number, w: number) =>
        actBtn(
          x,
          ay,
          w,
          fill(FORM.ui.buttons.kapsam, { x: g.f2.kapsam }),
          kapsam,
          g.f2.kapsam > 0,
          undefined,
          CARD_KEYS.kapsam,
        );
      if (rr || at) {
        // tek satır (320×568): genişlik etiketin boyuna göre paylaşılır; değilse iki yarım
        const kw = oneRow ? Math.floor(aw * 0.31) : 0,
          sw = oneRow ? Math.floor(aw * 0.27) : (aw - 8) / 2,
          rw = aw - 8 - sw - (oneRow ? kw + 8 : 0),
          both = rr && at;
        if (oneRow) actKp(ax + aw / 2 - kw / 2, kw);
        if (rr)
          actBtn(
            both ? ax - aw / 2 + rw / 2 : ax,
            ay,
            both ? rw : aw,
            fill(FORM.ui.buttons.reroll, { x: g.rerolls }),
            reroll,
            g.rerolls > 0,
            'reroll',
            CARD_KEYS.reroll,
          );
        if (at)
          actBtn(
            both ? ax - aw / 2 + rw + 8 + sw / 2 : ax,
            ay,
            both ? sw : aw,
            fill(FORM.ui.buttons.skip, { x: skipLeft }),
            skip,
            skipLeft > 0,
            undefined,
            CARD_KEYS.skip,
          );
        ay += 52;
      }
      if (kp && !oneRow) actKp(ax, aw);
    }
    c.setData('acts', acts); // test: eylem düğmeleri
    // PC tuşları (K4, ui/card-keys.ts): 1–N doğrudan seçer; R / K / X eylem (Atla K: S WASD'de yürür, FK2); I ayrıntı.
    // Açılış kilidi + mühür korur.
    const kb = this.input.keyboard;
    if (kb) {
      const onKey = (e: KeyboardEvent) => {
        if (!c.active || e.repeat) return;
        if (ritual && !ritual.over && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
          ritual.tap(); // ritüel: dokunuşla aynı kural
          return;
        }
        // T34B: hareket için atanmış tuş (ör. yukarı = R) kartta eylem yapmaz (yürürken kaza koruması)
        if (MOVE_ACTS.some((a) => Controls.binds[a] === e.code)) return;
        const ck = cardKey(e.key);
        if (!ck) return;
        if ('pick' in ck) {
          if (items[ck.pick]) keyPick(ck.pick);
          return;
        }
        if (ck.act === 'detail') guard(() => setDetail(detailI >= 0 ? -1 : Math.max(0, sel)))();
        if (kmode) return;
        if (ck.act === 'reroll' && rr) guard(reroll)();
        else if (ck.act === 'skip' && at) guard(skip)();
        else if (ck.act === 'kapsam' && kp && g.f2.kapsam > 0) guard(kapsam)();
      };
      kb.on('keydown', onKey);
      c.once('destroy', () => kb.off('keydown', onKey));
    }
    // telefon: "Basılı tut: ayrıntı" (ilk 3 mesai; renk anahtarı kalktı, K1)
    const hy = act ? ay + 22 + 12 : cardsEnd + 8; // eylem satırı yoksa formun hemen altında
    if (holdHint && hy + 16 <= H - insets().bottom) {
      c.add(
        this.add
          .text(ax, hy, 'Basılı tut: ayrıntı', {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: COL.muted,
          })
          .setOrigin(0.5, 0),
      );
    }
    // PC tuş satırı (fare/klavye modunda, ekranın altında)
    if (CL.keys && keyRow && keyHintsShown(Access.keyHints, 'menu', 0)) {
      const n = items.length,
        keys: KeyItem[] = [
          [['↑', '↓'], 'Gez'],
          [n > 1 ? ['1', `${Math.min(n, 9)}`] : ['1'], 'Seç'],
          [['Enter'], 'İşaretle'],
        ];
      if (!kmode) keys.push([['I'], 'Ayrıntı']);
      else keys.push([['Esc'], 'Vazgeç']);
      c.add(keyHints(this, keys, W / 2, CL.keys.y, 'center'));
    }
  }
  /** Terfi formu mizah havuzları (T30f, onaylı veri): ayrı tohumlu akış (sim RNG'sine dokunmaz), geçmiş Save.hist */
  private promoRng?: Rng;
  private promoCorner: string | null = null;
  /** bu mesaide gösterilen köşe notu sayısı (mesai başına en çok FORM.corner.perShift) */
  private promoCornerN = 0;
  private promoNotes = new Map<string, string | null>();
  /** son evrim ritüelinin bittiği an (dünyadaki ONAYLANDI damgası bastırılır) */
  private ritualAt = -1e9;
  /** G/D zarf kaşesi: son basılış, kuyruk, bekleme; test/kare aracı `zarfLast`, `zarfShown` okur */
  private zarfAt = -1e9;
  private zarfQ: ZarfShow[] = [];
  private zarfWait?: Phaser.Time.TimerEvent;
  zarfLast: {
    at: number;
    label: string;
    clock: string;
    line: string | null;
    items: string[];
    k: number;
  } | null = null;
  zarfShown = 0;
  private get pRng() {
    const k = Save.seedKey();
    return (this.promoRng ??= layerRng('promo', this.g.persona, k.day, k.runs));
  }
  /** havuzdan satır (son satırlar tekrar etmez) ve kayıt */
  private promoLine(p: PoolId): string | null {
    const t = pickLine(p, Save.hist, this.g.persona, this.pRng.next());
    if (t) Save.write();
    return t;
  }
  /** köşe notu: ekran başına bir kez karar (yeniden çizimde aynı kalır) */
  private promoCornerPick() {
    this.promoNotes.clear();
    this.promoCorner = null;
    if (!cornerDue(this.pRng.next(), this.promoCornerN)) return;
    this.promoCorner = this.promoLine('corner');
    if (this.promoCorner) this.promoCornerN++;
  }
  /** evrim satırı yönetici notu / mühür satırı: kart başına bir kez (yeniden değerlendirmede aynı kart aynı satır) */
  private promoNote(id: string, pool: PoolId = 'note'): string | null {
    const k = `${pool}:${id}`;
    if (!this.promoNotes.has(k)) this.promoNotes.set(k, this.promoLine(pool));
    return this.promoNotes.get(k) ?? null;
  }
  /** Kapsam Dışı modu aç/kapa (kartlar aynı, yeniden çizilir) */
  private setKapsam(on: boolean) {
    if (!this.cards?.active || this.cards.getData('stamped')) return;
    this.kapsamMode = on && this.g.f2.kapsam > 0;
    this.showCards(this.g.options);
  }
  /**
   * ONAY kaşesi (Cenk 2026-12-02: "tek basarak mühür vurma animasyonu"; arayüz v3: kırmızı lastik kaşe, metin sütununda boş yer): evrak mührü kartın
   * üstünden iner (`STAMP_DROP` ms, ×1,9 → ×1), çarpınca kart hafif çöker (yatay ×1,03 / dikey ×0,93, 60 ms geri),
   * kenarlardan mürekkep zerreleri ve kâğıt tozu saçılır, `stamp` efekti + orta titreşim, diğer kartlar söner
   * (`onHit`). Seçim `STAMP_MS`'de (showCards). Zerre konumu kozmetik (Math.random serbest).
   */
  private stampDown(
    card: Phaser.GameObjects.Container,
    mx: number,
    my: number,
    h: number,
    onHit: () => void,
  ) {
    const m = stampImg(this, FORM.ui.row.stamp),
      k = m.scaleX,
      fall = Math.min(40, h / 2);
    m.setPosition(mx, my - fall)
      .setAlpha(0)
      .setScale(k * 1.9);
    card.add(m);
    this.tweens.add({
      targets: m,
      y: my,
      scale: k,
      alpha: 1,
      duration: STAMP_DROP,
      ease: 'Quad.In',
      onComplete: () => {
        if (!card.active) return;
        Audio.sfx('stamp');
        Haptic.medium();
        onHit();
        const sx = card.scaleX,
          sy = card.scaleY;
        this.tweens.add({
          targets: card,
          scaleX: sx * 1.03,
          scaleY: sy * 0.93,
          duration: 60,
          yoyo: true,
          ease: 'Quad.Out',
          onComplete: () => card.active && card.setScale(sx, sy),
        });
        const mw = m.displayWidth,
          mh = m.displayHeight;
        // mürekkep: koyu kırmızı zerreler mührün kenarından dışa; toz: açık kâğıt tozu alttan yanlara
        for (let k = 0; k < 14; k++) {
          const dust = k >= 8,
            side = k % 2 ? 1 : -1,
            a = Math.random() * Math.PI * 2,
            // mürekkep: mührün çevresinde; toz: mührün alt köşelerinden yana
            px = dust ? mx + side * (mw / 2) * (0.6 + 0.4 * Math.random()) : mx + (Math.cos(a) * mw) / 2,
            py = dust ? mh / 2 - 2 : (Math.sin(a) * mh) / 2,
            s = dust ? 3 : 3 + Math.round(Math.random() * 2),
            p = this.add.rectangle(
              Math.round(px),
              Math.round(my + py),
              s,
              s,
              dust ? 0xe9e3d6 : 0x8e1022,
              dust ? 0.85 : 1,
            );
          card.add(p);
          const d = 8 + Math.random() * 12;
          this.tweens.add({
            targets: p,
            x: p.x + (dust ? side * d * 1.4 : Math.cos(a) * d),
            y: p.y + (dust ? -3 - Math.random() * 5 : Math.sin(a) * d * 0.6),
            alpha: 0,
            duration: 200 + Math.random() * 120,
            ease: 'Quad.Out',
            onComplete: () => p.destroy(),
          });
        }
      },
    });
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
  /** F6I mola envanteri balonu: silah/pasif adı + seviye + açıklama (kart verisi; Faz 2 adları onaylıysa) */
  private kitTip(id: string): TipText | null {
    const g = this.g,
      w = id in g.w,
      lv = (w ? g.w[id] : g.pas[id]) ?? 1,
      i = this.cardInfo({ kind: w ? 'w' : 'p', id, lv: Math.max(0, lv - 1) } as CardOption),
      desc = w && !i.desc ? (WD[id]?.desc[0] ?? '') : i.desc;
    return { title: `${i.name} · ${w && WD[id]?.evo ? 'EVRİM' : `SV ${lv}`}`, body: desc || undefined };
  }
  /**
   * E karne rapor bloğu (systems/karne-report.ts): ince çizgi; 18:00'den önce bitti ise önce "Çıkış sebebi" (kart PC'de de
   * kaydırmadan görünsün); sonra "EN VERİMLİ KALEM", ilk silah büyük ikon + ad + hasar · pay + pay çubuğu, sonraki satırlar
   * küçük. Metin veriden (nötr etiket).
   */
  private karneReport(rep: KarneReport, x: number, inner: number) {
    const ink = COL.paperInk,
      c = this.add.container(x, 0),
      txt = (tx: number, ty: number, s: string, size: number, color: string, weight = '800') =>
        this.add.text(tx, ty, s, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: weight, color });
    let y = 0;
    if (rep.cause) {
      const cr = causeRow(this, 0, y, inner, rep.text.cause, `${rep.cause.name} · ${rep.cause.clock}`);
      c.add(cr.objs);
      y += cr.h + 6;
      if (rep.quip) {
        const q = txt(0, y, rep.quip, 12, KIT.soft, 'italic').setWordWrapWidth(inner);
        c.add(q);
        y += q.height + 2;
      }
      y += 6;
    }
    if (rep.rows.length) {
      c.add(txt(0, y, rep.text.best.toLocaleUpperCase('tr-TR'), 12, KIT.soft).setLetterSpacing(1));
      y += 20;
      rep.rows.forEach((w, i) => {
        const big = i === 0,
          cell = big ? 38 : 22,
          px = big ? 36 : 18,
          tx = cell + 8,
          cy = y + cell / 2;
        c.add(iconCell(this, cell / 2, cy, cell));
        c.add(iconImage(this, w.id, cell / 2, cy, px, w.icon));
        const val = txt(
          inner,
          cy - (big ? 4 : 0),
          `${dmgStr(w.dmg)} · ${shareStr(w.share)}`,
          big ? 14 : 12,
          ink,
        ).setOrigin(1, 0.5);
        const name = txt(tx, cy - (big ? 4 : 0), w.name, big ? 14 : 12, ink, big ? '800' : '700').setOrigin(
          0,
          0.5,
        );
        // ad değer sütununa binmesin: sığmazsa küçült (kesme yok, satır kısa)
        const room = inner - tx - val.width - 8;
        if (name.width > room && room > 0) name.setScale(Math.max(0.75, room / name.width));
        c.add([name, val]);
        // pay çubuğu (ilk satırda adın altında)
        if (big) {
          const bw = inner - tx;
          c.add(this.add.rectangle(tx, cy + 10, bw, 4, 0xe4dcc6).setOrigin(0, 0.5));
          c.add(
            this.add
              .rectangle(tx, cy + 10, Math.max(2, Math.round(bw * Math.min(1, w.share))), 4, 0x1f8a4c)
              .setOrigin(0, 0.5),
          );
        }
        y += cell + (big ? 6 : 4);
      });
    }
    c.setSize(inner, y);
    return c;
  }
  private kitGrid(x: number, inner: number) {
    const g = this.g,
      items: [string, string, string][] = [
        ...Object.entries(g.w).map(([id, lv]): [string, string, string] => [
          id,
          WD[id].icon,
          WD[id].evo ? '★' : `${lv}`,
        ]),
        ...Object.entries(g.pas).map(([id, lv]): [string, string, string] => [
          id,
          (PD[id] ?? TRADE[id])?.icon ?? '',
          `${lv}`,
        ]),
      ],
      T = 42,
      per = Math.max(1, Math.floor(inner / T)),
      c = this.add.container(x, 0);
    items.forEach(([id, emoji, lv], i) => {
      const cx = (i % per) * T + 18,
        cy = Math.floor(i / per) * T + 18;
      const cell = iconCell(this, cx, cy, 38);
      c.add(cell);
      c.add(iconImage(this, id, cx, cy, 36, emoji));
      // F6I bilgi balonu: ad + bu seviyenin açıklaması (kart verisi, `cardInfo`)
      this.tips.bind(cell, { anchor: () => boundsOf(cell), text: () => this.kitTip(id) });
      // Faz 2 R10: seçilmiş Tadil dalı sol üstte 12×12 koyu harf; bekleyen Tadil sağ üstte beyaz elmas
      const br = g.f2.mod[(WD[id]?.base as string | undefined) ?? id];
      if (br && id in g.w) {
        c.add(this.add.rectangle(cx - 13, cy - 13, 12, 12, 0x1b1724).setStrokeStyle(1, 0xf5f1ff));
        c.add(
          this.add
            .text(cx - 13, cy - 13, br.toUpperCase(), {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: '#f5f1ff',
            })
            .setOrigin(0.5),
        );
      } else if (g.f2.on && id in g.w && pendingMod(f2Loadout(g)) === id)
        c.add(
          this.add
            .rectangle(cx + 14, cy - 14, 6, 6, 0xffffff)
            .setAngle(45)
            .setStrokeStyle(1, 0x15171c),
        );
      c.add(
        this.add
          .text(cx + 18, cy + 19, lv, {
            fontFamily: FONT_PIX,
            fontSize: '16px',
            color: lv === '★' ? '#ffa24d' : '#ffd84d',
            stroke: '#15171c',
            strokeThickness: 4,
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
    const list = recipes(this.g.w, this.g.pas, Save.data, this.g.ban?.w);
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
  private vhs(c: Phaser.GameObjects.Container, W: number, H: number, panel = 0) {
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
    // R23: VHS etiketleri VT323 (FONT_VHS), tam sayı 32/16 px
    const st = { fontFamily: FONT_VHS, fontSize: '32px', color: '#f5f1ff' };
    const dot = this.add.circle(-W / 2 + 22, top + 9, 5, 0xff3b4e);
    const rec = this.add.text(-W / 2 + 34, top - 6, 'KAYIT', { ...st, color: '#ff5d73' });
    const stamp = this.add
      .text(-W / 2 + 34, top + 22, `TOPLANTI KAYDI · ${this.nowClock()}`, {
        ...st,
        fontSize: '16px',
        color: '#a79fbd',
      })
      .setLetterSpacing(1);
    const ps = this.add.text(W / 2 - 18, top - 6, 'II DURDU', st).setOrigin(1, 0);
    // dar ekranda (960 mantıksal) zaman damgası panele biniyordu (FB4 çakışma testi): sığmazsa gizli; saat panelde
    // "MOLA · saat" satırında zaten var
    const room = -panel / 2 - 8;
    if (panel && stamp.x + stamp.width > room) stamp.setVisible(false);
    if (panel && rec.x + rec.width > room) rec.setVisible(false);
    if (panel && ps.x - ps.width < -room) ps.setVisible(false);
    const scan = this.add.tileSprite(-W / 2, 0, W, H, key).setOrigin(0);
    // üstte koyu şerit: arkadaki HUD yazıları VHS etiketleriyle karışmasın
    const bar = this.add.rectangle(-W / 2, 0, W, top + 44, 0x0b0910, 0.96).setOrigin(0);
    c.add([bar, scan, dot, rec, stamp, ps]);
    const ev = this.time.addEvent({ delay: 500, loop: true, callback: () => dot.setVisible(!dot.visible) });
    c.once('destroy', () => ev.remove());
  }
  /** Mola: "DEPARTMAN" satırı (alınan bonuslar; etiket rengi 10×10 kare + onaylı ad). Yoksa null. */
  private deptRow(left: number, inner: number) {
    const g = this.g,
      ids = Object.keys(g.f2.dept).filter((t) => g.f2.dept[t as TagId]) as TagId[];
    if (!g.f2.on || !ids.length) return null;
    const c = this.add.container(0, 0),
      st = (col: string, sz = 12) => ({
        fontFamily: FONT_BODY,
        fontSize: `${sz}px`,
        fontStyle: '800',
        color: col,
      });
    const h = this.add.text(left, 6, 'DEPARTMAN', st('#6b6480', 12)).setOrigin(0, 0.5).setLetterSpacing(1);
    c.add(h);
    let x = left + h.width + 10,
      y = 6;
    for (const t of ids) {
      const name = f2CardText({ kind: 'dept', id: t }, search())?.name ?? TAGS[t].name,
        tx = this.add.text(0, y, name, st(COL.paperInk)).setOrigin(0, 0.5);
      if (x + 14 + tx.width > left + inner) {
        x = left + h.width + 10;
        y += 20;
        tx.setY(y);
      }
      c.add(
        this.add
          .rectangle(x + 5, y, 10, 10, parseInt(TAGS[t].color.slice(1), 16))
          .setStrokeStyle(1, 0x15171c),
      );
      tx.setX(x + 14);
      c.add(tx);
      // F6I bilgi balonu: departman bonusunun onaylı açıklaması (yoksa balon yok)
      const bd = f2CardText({ kind: 'dept', id: t }, search())?.desc;
      if (bd) this.tips.bind(tx, { anchor: () => boundsOf(tx), text: () => ({ title: name, body: bd }) });
      x += 14 + tx.width + 12;
    }
    return c.setSize(inner, y + 12);
  }
  /** Mola panelinde ulti satırı (Cenk 2026-12-01: oyuncu ultinin ne yaptığını bilmeli). Ultisi yoksa yok. */
  private ultiPauseRow(left: number, inner: number) {
    const g = this.g;
    if (!g.ultiBar) return null;
    const pc = !this.sys.game.device.input.touch,
      c = this.add.container(0, 0),
      icon = this.add.image(left + 16, 16, ultiIcon(this, g.persona)).setScale(1);
    const key = pc ? keyLabel(Controls.binds.ulti) : `düğme: ${Access.ultiSide === 'L' ? 'sol' : 'sağ'} alt`,
      kt = this.add
        .text(left + inner, 2, key, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: COL.paperInk,
          backgroundColor: '#e2dbcb',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(1, 0);
    const name = this.add.text(left + 40, 0, ultiText(g.persona).name, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(14),
        fontStyle: '800',
        color: COL.paperInk,
      }),
      desc = this.add.text(left + 40, name.height + 2, this.ultiDesc() ?? this.ultiNeutral(), {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(14),
        color: '#3c3650',
        wordWrap: { width: inner - 40 },
      });
    c.add([icon, name, desc, kt]);
    return c.setSize(inner, Math.max(32, name.height + 2 + desc.height));
  }
  private showPause() {
    const { width: W, height: H } = view(this),
      cw = panelW(),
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
    this.vhs(c, W, H, cw);
    const parts: (Phaser.GameObjects.Text | Phaser.GameObjects.Container)[] = [];
    let y = 14;
    const put = (o: Phaser.GameObjects.Text | Phaser.GameObjects.Container, gap = 6) => {
      o.setY(y);
      parts.push(o);
      y += o.height + gap;
    };
    put(
      this.add.text(left, 0, `MOLA · ${this.nowClock()}`, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: ink,
      }),
      2,
    );
    put(this.add.text(left, 0, 'Kahve molası', { fontFamily: FONT_PIX, fontSize: '24px', color: ink }), 16);
    const page0 = y; // karton dosyanın kâğıt yaprağı burada başlar (ui/kit-sheet.ts)
    put(
      this.add.text(left, 0, 'Oyun durdu. Zombiler de bekliyor; onlar da kahvelerini alıyor.', {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(14),
        color: '#3c3650',
        wordWrap: { width: inner },
      }),
      12,
    );
    // yarıda bırak (modes.json resume): son checkpoint saati; kapalı modda ya da checkpoint yokken satır yok
    const lastHour = resumeHour(this.g);
    if (lastHour !== null)
      put(
        this.add.text(left, 0, RESUME_TEXT.pauseInfo.replace('{hh}', String(lastHour).padStart(2, '0')), {
          fontFamily: FONT_BODY,
          fontSize: Access.fs(13),
          fontStyle: '800',
          color: KIT.soft,
        }),
        10,
      );
    const today = this.todaySecs();
    if (today.length) {
      const tb = todayBlock(this, left, inner, today);
      tb.setSize(inner, tb.blockH);
      put(tb, 12);
    }
    // ulti: ikon + ad + işlev (ulti.json `desc`) + tuş/düğme yeri
    const ur = this.ultiPauseRow(left, inner);
    if (ur) put(ur, 12);
    // evrim reçeteleri (R2.3): taşınan silahlar; kısa ekranda satır azalır
    const rb = this.recipeBlock(left, inner, H >= 820 ? 4 : H >= 720 ? 3 : 2);
    if (rb) put(rb, 12);
    put(this.kitGrid(left, inner), 14);
    // Faz 2 R9: alınan departman bonusları (etiket rengi kare + ad), tek satır
    const dr = this.deptRow(left, inner);
    if (dr) put(dr, 12);
    const page1 = y - 8;
    y += 8;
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
          const touch = layout.current.input === 'touch',
            ctl = controlRows('Kontrol', touch); // T34B tuş atama / joystick
          const root = openSettings(
            this,
            VW,
            VH,
            [
              ...soundRows(),
              ...(touch ? [ultiSideRow('Kontrol', touch)] : []),
              ...ctl.rows,
              bigTextRow('Erişim', () => (this.rebuild = true)),
              bubbleRow('Erişim'),
              shakeRow('Erişim'),
              speedRow('Erişim'),
              perfRow(this, 'Erişim'),
              ultiAutoRow('Erişim'),
              ...(touch ? [] : [ultiSideRow('Erişim', touch)]),
              ...visualRows('Ekran'),
              ...screenRows('Ekran'), // masaüstü: tam ekran + tuş ipuçları da burada
            ],
            SETTINGS_TABS,
          );
          ctl.attach(root);
        },
        false,
        'gear',
      );
    // F6I: Ayarlar düğmesinde sekmeler balonda (PC hover / dokunmada basılı tutma)
    const titHit = tit.list.find((o) => o.input);
    if (titHit)
      this.tips.bind(titHit, {
        anchor: () => boundsOf(tit),
        text: () => ({
          title: 'Ayarlar',
          body: SETTINGS_TABS.join(' · '),
        }),
        hold: false, // dokunmada basış düğmenin kendi işi (panel açılır)
      });
    const toggles = this.add.container(0, y, [ses, tit]).setSize(inner, 44);
    parts.push(toggles);
    y += 54;
    // kısa ekranda (320×568) kâğıt yaprak kısalır ve içi kayar; düğmeler her zaman görünür
    const over = Math.max(0, y + 120 - (H - 20 - insets().top - insets().bottom)),
      bh = y + 120 - over,
      top = Math.max(12 + insets().top, (H - bh) / 2),
      py = top + page0,
      ph = page1 - page0 - over;
    c.add([dossier(this, -cw / 2, top, cw, bh), leaf(this, -cw / 2, py, cw, py + ph)]);
    const page = over ? parts.filter((o) => o !== toggles && o.y >= page0) : [];
    for (const o of parts) o.setY(page.includes(o) ? o.y - page0 : o.y + top - (o === toggles ? over : 0));
    c.add(parts.filter((o) => !page.includes(o)));
    if (over) {
      const sa = new ScrollArea(this, W / 2 - cw / 2 + 11, py, cw - 24, ph);
      sa.content.setX(W / 2).setDepth(30);
      sa.content.add(page);
      sa.setContentHeight(page1 - page0);
      sa.fades(num(KIT.paper), 30);
      const keys = (e: KeyboardEvent) => sa.key(e.key, false);
      this.input.keyboard?.on('keydown', keys);
      c.once('destroy', () => {
        this.input.keyboard?.off('keydown', keys);
        sa.destroy();
      });
    }
    const devam = button(this, 0, top + bh - 96, inner, 48, 'DEVAM ET', () => this.g.resume());
    c.add(devam);
    focusScope(this, c, devam);
    const menu = button(
      this,
      0,
      top + bh - 40,
      inner,
      40,
      lastHour !== null ? RESUME_TEXT.pauseBtn : 'Ana menü',
      lastHour !== null
        ? () => {
            const box = leaveConfirm(
              this,
              lastHour,
              () => {
                this.g.leaveRun(); // son checkpoint kayda; sonra bugünkü menü dönüşü
                Flow.send(this, { type: 'quit' });
              },
              this.resumeProbe,
            );
            // Esc / P molayı kapatırsa onay da kalkar (GameScene tuşu)
            this.g.events.once('resumed', () => {
              if (box.active) box.destroy();
              this.resumeProbe.kind = null;
            });
          }
        : () => Flow.send(this, { type: 'quit' }),
      false,
    );
    c.add(menu);
  }
  /** test: "Yarıda bırak" onayı (ui/resume-panel.ts) */
  resumeProbe: ResumeProbe = { kind: null, lines: [], go: null, no: null };

  /**
   * Sade karne (docs/ux/survivor-karne-simple.md; `ui/karne-compact.ts` kabuğu): tek ekran, üç katman, kaydırma yok.
   * Burada yalnız içerik toplanır (söz, üç rakam, çıkış sebebi, en verimli silah, tek ipucu; kalan "Ayrıntılar"da).
   */
  private showOverCompact(r: OverMsg) {
    const { width: W, height: H } = view(this),
      cw = panelW(),
      left = -cw / 2 + 18,
      inner = cw - 36,
      g = this.g,
      rep = r.report!,
      iv = r.iv!,
      IV = SURVIVOR.text,
      ink = COL.paperInk;
    let armed = false;
    const guard = (fn: () => void) => () => {
      if (armed) fn();
    };
    const c = this.add
      .container(W / 2, 0)
      .setDepth(30)
      .setName('karne');
    c.add(
      this.add
        .rectangle(-W / 2, 0, W, H, 0x0e0c16, 0.86)
        .setOrigin(0)
        .setInteractive(),
    );
    const paras = (r.text ?? '').split('\n\n').filter((x) => x.trim());
    const flavour = paras[0] ?? '';
    const gOn = goalsOn(search()),
      doneIds = gOn ? (r.goals ?? []) : [];
    const defs = doneIds.map((id) => F3_GOALS.goals.find((x) => x.id === id)).filter((x) => !!x);

    // tek ipucu: gizli son > karne ipucu (evrim çifti) > sonraki hedef (aynı bilgiyi iki satırda tekrar etmez)
    // kayıt okumaları tek kapıdan (flow-ratchet mandalı: doğrudan okuma sayısı artmaz); salt okuma
    const { goal, gold, bestKills } = Save.apply((sv) => ({
      goal: nextGoal(
        sv,
        { persona: g.persona, w: g.w, pas: g.pas, kills: g.p.kills },
        gOn ? goalCtxOf(search()) : null,
      ),
      gold: sv.gold,
      bestKills: sv.bestKills ?? 0,
    }));
    const goalLine = `${faz1Text().goal(goal.kind, goal.label) ?? goal.label}${
      goal.kind === 'evo' || !goal.count ? '' : ` · ${goal.count}`
    }`;
    const hint = iv.hidden ? `Sicil: ${IV.sys.badge}` : (iv.hint ?? goalLine);

    // üç rakam: çıkış saati · prim · en iyi (kazanınca en iyi saat hep 18:00: rekor ticket)
    const stats = [
      { k: 'Çıkış saati', v: clockStr(g.t) },
      {
        k: 'Prim',
        v: `+₺${r.pay.total}`,
        color: '#1f8a4c',
        count: { to: r.pay.total, fmt: (n: number) => `+₺${n}`, delay: 650 },
      },
      r.win
        ? { k: 'Rekor ticket', v: String(Math.max(bestKills, g.p.kills)) }
        : { k: 'En iyi', v: clockStr(r.best) },
    ];
    const best = rep.rows[0];

    // ---- Ayrıntılar gövdesi ----
    const det = this.add.container(0, 0);
    let dy = 0;
    const dput = (o: Phaser.GameObjects.Text | Phaser.GameObjects.Container, gap = 6) => {
      o.setY(dy);
      det.add(o);
      dy += o.height + gap;
      return o;
    };
    const rule = () => {
      det.add(this.add.rectangle(left, dy, inner, 1, num(KIT.line)).setOrigin(0));
      dy += 10;
    };
    const dtxt = (s: string, size: number, color: string, weight = '700', extra: object = {}) =>
      this.add.text(left, 0, s, {
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
        wordWrap: { width: inner },
        ...extra,
      });
    // seviye · ticket · kasa
    {
      const cols: [string, string][] = [
        ['Seviye', String(g.p.level)],
        ['Ticket', String(g.p.kills)],
        ['Kasa', `₺${gold.toLocaleString('tr')}`],
      ];
      const sw = inner / cols.length;
      cols.forEach(([k, v], i) => {
        det.add(
          this.add.text(left + i * sw, dy, k, { fontFamily: FONT_BODY, fontSize: '12px', color: KIT.soft }),
        );
        det.add(
          this.add.text(left + i * sw, dy + 15, v, { fontFamily: FONT_PIX, fontSize: '16px', color: ink }),
        );
      });
      dy += 44;
    }
    // hasar dökümü: ilk 3 silah, ikon + ad + hasar · pay + pay çubuğu
    if (rep.rows.length) {
      rule();
      for (const w of rep.rows) {
        const cell = 28,
          tx = left + cell + 8,
          cy = dy + cell / 2;
        det.add(iconCell(this, left + cell / 2, cy, cell));
        det.add(iconImage(this, w.id, left + cell / 2, cy, 26, w.icon));
        const val = this.add
          .text(left + inner, dy + 1, `${dmgStr(w.dmg)} · ${shareStr(w.share)}`, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '700',
            color: ink,
          })
          .setOrigin(1, 0);
        const nm = this.add.text(tx, dy, w.name, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '800',
          color: ink,
        });
        const room = inner - cell - 8 - val.width - 8;
        if (nm.width > room && room > 0) nm.setScale(Math.max(0.7, room / nm.width));
        const bw = inner - cell - 8;
        det.add([
          nm,
          val,
          this.add.rectangle(tx, dy + 23, bw, 4, 0xe4dcc6).setOrigin(0, 0.5),
          this.add
            .rectangle(tx, dy + 23, Math.max(2, Math.round(bw * Math.min(1, w.share))), 4, 0x1f8a4c)
            .setOrigin(0, 0.5),
        ]);
        dy += cell + 6;
      }
    }
    // kadro (silah + pasif ikonları)
    rule();
    const kit = this.kitGrid(left, inner);
    kit.setY(dy);
    det.add(kit);
    dy += kit.height + 10;
    // prim dökümü ve ilişki satırları
    const pay: string[] = [];
    if (r.pay.why.length) pay.push(`${r.pay.why.join(' · ')} (${mulText(r.pay.mult)})`);
    const notes: Phaser.GameObjects.Text[] = [];
    if (pay.length) notes.push(dtxt(pay[0], 12, '#7a4a12', '400', { fontStyle: 'italic' }));
    for (const l of r.pay.log ?? []) notes.push(dtxt(l, 12, KIT.soft, '700'));
    if (iv.idle > 0) notes.push(dtxt(IV.sys.idle.replace('{n}', String(iv.idle)), 12, KIT.soft, '700'));
    if (iv.hidden) notes.push(dtxt(`Sicil: ${IV.sys.badge}`, 12, KIT.soft, '700'));
    if (rep.quip) notes.push(dtxt(rep.quip, 12, KIT.soft, '400', { fontStyle: 'italic' }));
    for (const p of paras.slice(1)) notes.push(dtxt(p, 12, '#3c3650', '400'));
    if (notes.length) {
      rule();
      for (const n of notes) dput(n, 4);
      dy += 6;
    }
    // bu run'da biten hedefler (R16): en çok 2 + "+N daha"
    if (defs.length) {
      rule();
      det.add(
        this.add
          .text(left + inner, dy, `${defs.length} ${gt('done.new')}`, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: KIT.good,
          })
          .setOrigin(1, 0),
      );
      dput(dtxt(gt('done.title'), 12, KIT.soft, '800').setLetterSpacing(1), 6);
      for (const d of defs.slice(0, 2)) {
        const row = doneRow(this, left, dy, inner, d);
        det.add(row.objs);
        dy += row.h + 6;
      }
      if (defs.length > 2) dput(dtxt(`+${defs.length - 2} ${gt('done.more')}`, 12, KIT.good, '800'), 4);
      dput(dtxt(gt('link'), 12, KIT.soft, '800').setName('goalsDone'), 8);
    }
    // Sicil'e işlenen başarımlar: tam bant ayrıntıda (kartta yalnız kısa bildirim)
    if (r.ach?.shown.length) {
      rule();
      const band = karneAchBand(this, left, dy, inner, r.ach.shown, r.ach.more);
      band.objs[0].setName('achBand');
      det.add(band.objs);
      dy += band.h + 6;
    }
    det.setSize(inner, Math.max(0, dy - 4));

    // ---- kabuk ----
    const out = karneCompact(this, c, {
      W,
      H,
      cw,
      left,
      inner,
      win: r.win,
      label: IV.aday.form,
      title: iv.done ? IV.sys.done : 'Yaka paça uğurlandınız',
      flavour,
      stats,
      cause: rep.cause ? { label: rep.text.cause, name: rep.cause.name } : null,
      payRows: formPayRows(iv.form),
      best: best
        ? {
            caption: rep.text.best,
            id: best.id,
            icon: best.icon,
            name: best.name,
            share: shareStr(best.share),
          }
        : null,
      hint,
      badgeLine: r.ach?.shown.length
        ? {
            head: achAt('band'),
            title: `${achTitle(r.ach.shown[0])}${r.ach.shown.length + r.ach.more > 1 ? ` +${r.ach.shown.length + r.ach.more - 1}` : ''}`,
          }
        : null,
      tabs: { details: rep.text.details ?? 'Ayrıntılar', summary: rep.text.summary ?? 'Özet' },
      details: det,
      badge: defs.length,
      fs: (n) => parseInt(Access.fs(n), 10),
      count: (t, to, fmt, delay) => this.countUp(t, to, fmt, delay),
    });
    c.setData('toggle', out.toggle).setData('open', out.open).setData('probe', out.probe);
    const { top, bh } = out;

    // ---- düğmeler (kabuk son iki çocuk ister) ----
    const arm = (first: Phaser.GameObjects.Container) => {
      const btns = c.list.slice(-2) as Phaser.GameObjects.Container[];
      btns.forEach((b) => b.setAlpha(0.6));
      this.time.delayedCall(450, () => {
        armed = true;
        btns.forEach((b) => b.active && b.setAlpha(1));
      });
      focusScope(this, c, first, true);
    };
    const main = button(
      this,
      0,
      top + bh - 98,
      inner,
      52,
      IV.sys.retry.toLocaleUpperCase('tr'),
      guard(() => Flow.send(this, { type: 'retry', data: { persona: g.persona, iv: true } })),
      true,
      'reroll',
    );
    main.setName('ivRetry');
    const menu = guard(() => Flow.send(this, { type: 'quit' }));
    c.add([main, button(this, 0, top + bh - 38, inner, 44, 'Ana menü', menu, false)]);
    onBack(this, menu);
    arm(main);

    if (iv.hidden) ivHidden(this, () => undefined); // gizli son: önce telefon, altında form
  }

  private showOver(r: OverMsg) {
    Flow.send(this, { type: 'shiftEnd' }); // tutanak: akış `result`
    if (r.daily) {
      dailyOver(this, r.daily, r.win, this.g.t, this.g.p.level);
      return;
    }
    // sade karne: mod verisi (`modes.json karneRules.<profil>.layout`), mod adı dalı yok; yoksa bugünkü uzun kart
    if (r.report?.layout === 'compact' && r.iv) {
      this.showOverCompact(r);
      return;
    }
    const { width: W, height: H } = view(this),
      cw = panelW(),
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
    const IV = SURVIVOR.text;
    put(
      this.add.text(left, 0, r.iv ? IV.aday.form : r.win ? 'MESAİ TUTANAĞI · 18:00' : 'FESİH BİLDİRİMİ', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: KIT.soft,
      }),
    );
    put(
      this.add.text(left, 0, r.iv?.done ? IV.sys.done : r.win ? 'Mesai bitti!' : 'Yaka paça uğurlandınız', {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: ink,
        wordWrap: { width: inner - 90 },
      }),
      8,
    );
    // F4F: Hikâye finalinde gövde boş; boşluk bırakmaz
    if (r.text)
      put(
        this.add.text(left, 0, r.text, {
          fontFamily: FONT_BODY,
          fontSize: Access.fs(14),
          color: '#3c3650',
          lineSpacing: 2,
          wordWrap: { width: inner },
        }),
        12,
      );
    // "ne kazandın": prim büyük, yanında kasa; altında çıkış saati · seviye · ticket · en iyi
    // kazanınca "en iyi çıkış saati" anlamsızdı (hep 18:00): rekor ticket gösterilir (denetim 2026-11-30)
    const earn = earnBox(
      this,
      left,
      y,
      inner,
      { k: 'Prim', v: `+₺${r.pay.total}` },
      [{ k: 'Kasa', v: `₺${Save.data.gold.toLocaleString('tr')}` }],
      { bigShare: 0.56 },
    );
    parts.push(...earn.objs);
    this.countUp(earn.val, r.pay.total, (n) => `+₺${n}`, 650);
    y += earn.h + 8;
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
      const val = this.add.text(left + i * sw, y + 15, v, {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        color: ink,
      });
      parts.push(
        this.add.text(left + i * sw, y, k, { fontFamily: FONT_BODY, fontSize: '12px', color: KIT.soft }),
        val,
      );
      if (k === 'Ticket') this.countUp(val, g.p.kills, (n) => String(n), 250);
    });
    y += 42;
    // sonraki hedef (R4.1): tek hedef, nötr veri satırı (ad + sayı); kaynak sırası systems/goals.ts nextGoal
    // (R16 açıkken en yakın yıllık hedef, `kind: 'goal'`)
    // Kısa ekranda (320×568) uzun rapor kayar: hedef o zaman sayıların hemen altında, kaydırmadan görünür.
    const goalBlock = () => {
      const goal = nextGoal(
        Save.data,
        { persona: g.persona, w: g.w, pas: g.pas, kills: g.p.kills, ...(g.ban ? { ban: g.ban.w } : {}) },
        goalsOn(search()) ? goalCtxOf(search()) : null,
      );
      // "sıradaki adım": sarı hücre, metin + ilerleme (başlık "HEDEF" ve sayaç aynı)
      const nx = nextRow(
          this,
          left,
          y + 18,
          inner,
          faz1Text().goal(goal.kind, goal.label) ?? goal.label,
          14,
          16,
          3,
        ),
        cap = (s: string, x: number, ox: number) =>
          this.add
            .text(x, y, s, {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: KIT.soft,
            })
            .setOrigin(ox, 0);
      nx.text.setName('goal'); // test: tutanak hedef satırı
      const gb = bar(
        this,
        left + 32,
        y + 18 + nx.h - 18,
        inner - 46,
        10,
        goal.kind === 'evo' ? 0xff8a2b : num(KIT.blue),
      );
      gb.fill.width = Math.max(2, ((inner - 48) * Math.min(goal.have, goal.need)) / Math.max(1, goal.need));
      gb.sync();
      parts.push(
        cap('HEDEF', left, 0).setLetterSpacing(1),
        cap(goal.count, left + inner, 1),
        ...nx.objs,
        ...gb.parts,
      );
      y += 18 + nx.h + 8;
    };
    const goalUp = !r.finale && H < 640;
    if (goalUp) goalBlock();
    if (r.pay.why.length)
      put(
        this.add.text(left, 0, `${r.pay.why.join(' · ')} (${mulText(r.pay.mult)})`, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: 'italic',
          color: '#7a4a12',
        }),
        4,
      );
    // Faz E: seçim, öfkeli boss, ilişki satırları ("Murat Bey +1 (3/6 · Demlik açıldı)", "Cevap vermedin.")
    for (const l of r.pay.log ?? [])
      put(
        this.add.text(left, 0, l, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '700',
          color: KIT.soft,
        }),
        2,
      );
    // Mülakat: değerlendirilmeyen terfi ve Sicil rozeti (nötr sistem satırları, survivor.json text.sys)
    const ivLines = r.iv
      ? [
          r.iv.idle > 0 ? IV.sys.idle.replace('{n}', String(r.iv.idle)) : null,
          r.iv.hidden ? `Sicil: ${IV.sys.badge}` : null,
          r.iv.hint ?? null,
        ].filter((x): x is string => !!x)
      : [];
    for (const l of ivLines)
      put(
        this.add.text(left, 0, l, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '700',
          color: KIT.soft,
        }),
        2,
      );
    // E: En verimli kalem + hasar dökümü + Çıkış sebebi (veri güdümlü: rapor yalnız profili açık modda gelir)
    if (r.report && (r.report.rows.length || r.report.cause))
      put(this.karneReport(r.report, left, inner), 10);
    // kit
    put(this.kitGrid(left, inner), 14);
    // R16 "HEDEF TAMAM" (UX §3): bu run'da biten hedefler, en çok 2 satır (finalde 1) + "+N daha" + "Sicil › Hedefler";
    // kayıpta (FESİH) da aynı biçim. Göçte bitenler buraya gelmez (systems/goals.ts syncGoals).
    const gOn = goalsOn(search()),
      doneIds = gOn ? (r.goals ?? []) : [];
    if (doneIds.length) {
      parts.push(this.add.rectangle(left, y, inner, 1, num(KIT.line)).setOrigin(0));
      y += 8;
      parts.push(
        this.add
          .text(left + inner, y, `${doneIds.length} ${gt('done.new')}`, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: KIT.good,
          })
          .setOrigin(1, 0),
      );
      put(
        this.add
          .text(left, 0, gt('done.title'), {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: KIT.soft,
          })
          .setLetterSpacing(1),
        6,
      );
      const max = r.finale ? 1 : 2,
        defs = doneIds.map((id) => F3_GOALS.goals.find((x) => x.id === id)).filter((x) => !!x);
      const checks: Phaser.GameObjects.GameObject[] = [];
      for (const d of defs.slice(0, max)) {
        const row = doneRow(this, left, y, inner, d);
        parts.push(...row.objs);
        checks.push(row.check);
        y += row.h + 6;
      }
      if (defs.length > max)
        put(
          this.add.text(left, 0, `+${defs.length - max} ${gt('done.more')}`, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: KIT.good,
          }),
          4,
        );
      put(
        this.add
          .text(left, 0, gt('link'), {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: KIT.soft,
          })
          .setName('goalsDone'),
        10,
      );
      // ✓ kutuları damga gibi basar (sayım bitince, 120 ms; mevcut stamp efekti)
      for (const k of checks) (k as Phaser.GameObjects.Container).setScale(1.6).setAlpha(0);
      this.time.delayedCall(650, () => {
        if (!checks.length || !(checks[0] as Phaser.GameObjects.Container).active) return;
        this.tweens.add({ targets: checks, scale: 1, alpha: 1, duration: 120, ease: 'Quad.In' });
        Audio.sfx('stamp');
      });
    }
    // Survivor 2 başarım bandı (survivor-mode.md §7.3): yalnız Mülakat run'ı karnesinde, tek bant, en çok 3
    if (r.iv && r.ach?.shown.length) {
      y += 4;
      const band = karneAchBand(this, left, y, inner, r.ach.shown, r.ach.more);
      band.objs[0].setName('achBand');
      parts.push(...band.objs);
      y += band.h + 10;
    }
    if (!r.finale) {
      if (!goalUp) goalBlock();
    } else if (faz3On(search()) && !r.storyEnd) {
      // R20: Survivor finali Performans Notu'nu açar (Hikâye finalinde açılmaz, F4F) (öğrenme yeri: tutanakta tek satır, ekip onaylı `grade.open`)
      parts.push(this.add.rectangle(left, y, inner, 1, num(KIT.line)).setOrigin(0));
      y += 8;
      put(
        this.add
          .text(left, 0, GRADE.text.open, {
            fontFamily: FONT_BODY,
            fontSize: '14px',
            fontStyle: '800',
            color: ink,
            wordWrap: { width: inner },
          })
          .setName('gradeOpen'),
        8,
      );
    }
    // F4E Hikâye finali: düğmelerin altında gerçek son şartları (ui/story-end-ui.ts); düğme bloğu o kadar uzar
    const endP = r.finale && r.storyEnd ? STORY_FOOT : 0;
    // yerleşim (ui/result-fit.ts, F4C): sığmazsa kâğıt ekrana kısılır, içerik kayar; düğmeler hep görünür
    const sa0 = insets(),
      fit = resultFit(H, sa0.top, sa0.bottom, y, RESULT_FOOT + endP),
      { top, bh } = fit;
    const paper = panel(this, 'paper', -cw / 2, top, cw + 3, bh + 4), // kâğıt pano (ui/kit-parts.ts)
      stamp = verdict(
        this,
        0,
        top + 36,
        r.win ? 'ONAYLANDI' : 'REDDEDİLDİ',
        r.win,
        Math.min(150, inner * 0.44),
      );
    stamp.setX(Math.round(cw / 2 - 12 - stamp.width / 2));
    c.add(paper);
    if (fit.scroll > 0) {
      // içerik penceresi: kâğıdın üstünden düğme bloğuna; fare tekerleği, sürükleme, PageUp/PageDown/Home/End
      // (oklar düğme odağında kalır, ui/keys.ts)
      const sa = new ScrollArea(this, W / 2 - cw / 2 + 4, top + 4, cw - 10, fit.view - 4);
      sa.content.setX(W / 2).setDepth(30);
      for (const o of [stamp, ...parts])
        (o as Phaser.GameObjects.Text).setY((o as Phaser.GameObjects.Text).y - top - 4);
      sa.content.add([stamp, ...parts]);
      sa.setContentHeight(y - 4);
      sa.fades(num(KIT.paper), 30);
      const kb = this.input.keyboard,
        keys = (e: KeyboardEvent) => sa.key(e.key, false);
      kb?.on('keydown', keys);
      c.once('destroy', () => {
        kb?.off('keydown', keys);
        sa.destroy();
      });
    } else {
      c.add(stamp);
      for (const o of parts) (o as Phaser.GameObjects.Text).setY((o as Phaser.GameObjects.Text).y + top);
      c.add(parts);
    }
    if (r.finale && r.storyEnd) {
      // F4E Hikâye finali ("Defter + kilitli kapı", CEO kararı): Kal → normal son; İstifa yalnız gerçek son şartları
      // tamsa (yoksa kilitli, altında üç şart); karar ve liste saf (systems/story-arc.ts chooseEnd)
      const te = Save.apply((sv) => trueEndOf(sv, g.persona)),
        by = top + bh - endP;
      const pick = (k: EndKind) => {
        const list = Save.apply((sv) => chooseEnd(sv, k, g.persona));
        if (!list) return; // kilitli: kayıt değişmez
        Save.write();
        Flow.send(this, { type: 'ending', choice: k, persona: g.persona, list });
      };
      c.add(storyFoot(this, left, by, inner, te));
      const kal = button(
        this,
        0,
        by - 98,
        inner,
        52,
        END_LABEL.kal,
        guard(() => pick('kal')),
      );
      const ist = button(
        this,
        0,
        by - 38,
        inner,
        44,
        te.ok ? END_LABEL.istifa : END_LABEL.locked,
        guard(() => (te.ok ? pick('istifa') : lockNudge(this, ist))),
        false,
      );
      if (!te.ok) lockLook(this, ist, inner, 44);
      c.add([kal, ist]);
      arm(c, kal);
    } else if (r.finale) {
      // final (3. hafta Cuma): kal → kısa panel → hafta sonu → Hafta 4; istifa → karaktere özel kapanış → son
      const choose = (k: 'kal' | 'istifa') => {
        Save.apply((sv) => {
          sv.finale = k; // Survivor finali: R20 açılır (Hikâye sonu `story.done`, F4H)
        });
        Save.write();
        Flow.send(this, {
          type: 'ending',
          choice: k,
          persona: g.persona,
          list: k === 'kal' ? [FINAL.kal] : [FINAL.istifa[g.persona] ?? FINAL.istifa.pinar, FINAL.credits],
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
    } else if (r.iv) {
      // ADR 0022 Mülakat Günü: takvim yok; birincil "TEKRAR BAŞVUR" aynı aday ve modla yeni mülakat
      const main = button(
        this,
        0,
        top + bh - 98,
        inner,
        52,
        IV.sys.retry.toLocaleUpperCase('tr'),
        guard(() => Flow.send(this, { type: 'retry', data: { persona: g.persona, iv: true } })),
        true,
        'reroll',
      );
      main.setName('ivRetry');
      const menu = guard(() => Flow.send(this, { type: 'quit' }));
      c.add([main, button(this, 0, top + bh - 38, inner, 44, 'Ana menü', menu, false)]);
      onBack(this, menu);
      arm(c, main);
      if (r.iv.hidden) ivHidden(this, () => undefined); // gizli son: önce telefon, altında form
    } else {
      // birincil 52 px (R4.1, K11): kayıpta "AYNI GÜN TEKRAR" (Cenk kararı), kazançta ertesi sabah / hafta sonu.
      // F3A çay ocağı bayrağı açıkken (systems/hub-room.ts): "ÇAY OCAĞI" → tek durak; kapalıyken olay bugünküyle aynı
      const nx = shiftNext(
        { persona: g.persona, weekEnd: r.weekEnd, win: r.win, mode: g.cfg.mode },
        search(),
      );
      const again =
        nx.label ??
        (r.weekEnd ? 'HAFTA SONU' : r.win ? 'ERTESİ SABAH' : faz1Text().retry.toLocaleUpperCase('tr')); // onaylı "Aynı Gün Tekrar" (data/hints.json retry)
      const main = button(
        this,
        0,
        top + bh - 98,
        inner,
        52,
        again,
        guard(() => Flow.send(this, nx.ev)),
        true,
        r.win ? undefined : 'reroll',
      );
      // kâğıt üstünde ikincil düğme: koyu pixel çerçeve, açık yazı (44 px dokunma hedefi)
      const menu = guard(() => Flow.send(this, { type: 'quit' }));
      c.add([main, button(this, 0, top + bh - 38, inner, 44, 'Ana menü', menu, false)]);
      onBack(this, menu); // PC: Esc = Ana menü
      arm(c, main);
    }
  }
}
