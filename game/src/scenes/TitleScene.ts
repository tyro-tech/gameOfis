import Phaser from 'phaser';
import { resumeOffer } from '../ui/resume-panel';
import { goalCtxOf, goalsOn, syncGoals, unseenGoals } from '../systems/goals';
import { badge } from '../ui/goals-ui';
import { focusable, horizontalFallback } from '../ui/keys';
import { backBoxOf, backButton } from '../ui/back-button';
import { backRight } from '../ui/back-box';
import { keyCap, keyHints } from '../ui/key-hints';
import { keyHintsShown } from '../ui/key-hint-pref';
import { Access } from '../ui/access';
import { canFullscreen, isFullscreen, toggleFullscreen } from '../platform/fullscreen';
import { layout } from '../platform/layout-host';
import type { Rect } from '../ui/layout';
import { uiK, uiCamera, view } from '../platform/screen';
import { bustKey, framePortrait } from '../ui/bust-face';
import { Haptic } from '../platform/haptics';
import { uiInsets as insets } from '../platform/screen';
import { CHOICES, OPENING, PERSONA, SURVIVOR, rideOf, type PersonaId } from '../data';
import { ivOn } from '../systems/interview';
import { formRuleOf } from '../systems/form';
import { formSheet, type FormProbe } from '../ui/form-sheet';
import { makeScenes, type SceneFn } from '../art/cutscenes.js';
import { storyScenes } from '../art/story-scenes';
import { commuteScenes } from '../art/commute-scenes';
import { Flow } from '../systems/flow-director';
import { weekScale } from '../systems/meta';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import {
  HIDDEN,
  ORDER,
  UNLOCK,
  freshUnlocks,
  isHidden,
  isUnlocked,
  progress,
  unlockGoal,
  unlockHint,
} from '../systems/unlocks';
import { KIT, num } from '../ui/kit-ink';
import { clip, desk, glyph, panel, tag } from '../ui/kit-parts';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { heroFigure, scaleTop } from '../art/hero-look';
import { HERO_COL, HERO_H } from '../ui/heroArt';
import { figureTexture } from '../ui/hero-figure';
import { roleLine } from '../ui/persona-info';
import { rubber, snapTarget, startIndex, velocity } from '../ui/carousel';
import { titleSettings } from '../ui/title-settings';
import { atlasEnv } from './CutScene';
import { introLine, motto } from '../systems/intro-line';
import { Funnel } from '../systems/funnel';
import { dailyPlan, dailyRow, dailyVisible, todayKey } from '../systems/daily';
import { dailySheet } from '../ui/daily-ui';
import { DETAIL_LABEL, dossierRows, dossierSheet, type SheetProbe } from '../ui/dossier-rows';
import { clipRect } from '../ui/clip';
import { BACK_LABEL, menuOn } from '../systems/mode-menu';
import type { ModeId } from '../systems/mode';

const OUTLINE = '#15171c';
const SCW = 160,
  SCH = 90;

/** son seçilen persona: kayıtta `prefs.persona` (eski `of_persona`, schema 2 göçü taşır) */
const lastPick = () => Save.prefs.persona;
/** F6T: kadro şeridinde yeni açılan personanın "YENİ" rozeti (kırmızı hap, beyaz yazı; küçük resmin üst kenarında) */
function newTag(scene: Phaser.Scene, x: number, y: number) {
  const t = scene.add
      .text(0, 0, 'YENİ', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '900', color: '#ffffff' })
      .setOrigin(0.5, 0.52),
    c = scene.add.container(x, y, [
      scene.add.rectangle(0, 0, Math.ceil(t.width) + 6, 15, 0xd63a52).setStrokeStyle(2, 0x15171c),
      t,
    ]);
  c.setDepth(5).setScale(0);
  scene.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
  return c;
}
const savePick = (id: string) => {
  Save.prefs.persona = id;
  Save.write();
};
const colNum = (hex: string) => parseInt(hex.slice(1), 16);
/**
 * Karanlık tema (açılış revizyonu, Cenk 2026-12-02): maske düştükten sonraki gri gerçek, ama sakin. Solgun arduvaz
 * zemin, yağmur yok (Cenk: "karakter ekranı yağmurlu olmasın"; yağmur yalnız açılışta), açık metin (koyu zeminde ≥ 4,5:1); karanlıkta en parlak nesne
 * ana sarı düğme (MESAİYE BAŞLA), diğer sarılar soluk.
 */
export const DARK = {
  bg: 0x1d2027,
  panel: 0x2a2f39,
  text: '#e3e6ec',
  soft: '#c3c8d2',
  file: '#aab1bf',
  dim: '#8f95a3',
  gold: '#cdb871',
};

/** Büstün siluet sürümü (kilitli karakter): gövde koyu, arka ışık (karakter rengi) soluk kalır. */
function silhouette(src: HTMLCanvasElement, rim: string) {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const g = out.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, out.width, out.height),
    d = im.data,
    r = colNum(rim);
  const [rr, rg, rb] = [(r >> 16) & 255, (r >> 8) & 255, r & 255];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const isRim = d[i] === rr && d[i + 1] === rg && d[i + 2] === rb;
    if (isRim) {
      d[i] = Math.round(rr * 0.55);
      d[i + 1] = Math.round(rg * 0.55);
      d[i + 2] = Math.round(rb * 0.55);
    } else {
      d[i] = 14;
      d[i + 1] = 12;
      d[i + 2] = 22;
    }
  }
  g.putImageData(im, 0, 0);
  return out;
}

interface Page {
  id: PersonaId;
  i: number;
  c: Phaser.GameObjects.Container;
  tex: Phaser.Textures.CanvasTexture;
  draw: (t: number) => void;
  bust: Phaser.GameObjects.Image;
  sil: Phaser.GameObjects.Image;
  stamp: Phaser.GameObjects.Container | null;
  locked: boolean;
}

/**
 * Personel Dosyası (docs/ux/opening-and-character-select.md §3.3): karakter seçimi carousel'i. Her persona bir sayfa: arka planda
 * kendi sabah yolu ara sahnesi (160×90, canlı), önde cut-in büstü (64×72, kafası çerçeveden taşar). Altta isim
 * plakası, alıntı balonu, silah + etkiler + Can/Hız (kilitliyse koşul + ilerleme), kadro şeridi (10 yüz), MESAİYE
 * BAŞLA, Kısa/Tam, Özlük | Sicil | Ayarlar. Sürükle / fiske / komşuya ya da şeride dokun / ←→. Son seçim
 * hatırlanır (`prefs.persona`). Yeni açılan persona: carousel ona kayar, siluet renge döner, "İK ONAYLADI" çakılır.
 * `?test`'te `start()` hemen sabaha geçer (akış `pickMode`).
 */
export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private pages: Page[] = [];
  private cur = 0;
  private leaving = false;
  constructor() {
    super('Title');
  }
  private get page() {
    return this.pages[this.cur];
  }
  /** MESAİYE BAŞLA: kahraman cut-in'i → ilk gün uzun prolog, sonraki günler kısa sabah; sonra mesai. */
  start() {
    const q = new URLSearchParams(location.search);
    if (q.has('test') && !q.has('hero'))
      return void Flow.send(this, { type: 'pickMode', mode: 'survivor', persona: this.persona });
    if (this.leaving) return;
    if (this.page?.locked) return this.nope?.();
    // Aday Beyan Formu (survivor-mode §8): mod verisinde form kuralı varsa önce kademe imzalanır, sonra akış aynen
    if (formRuleOf({ mode: 'survivor', iv: ivOn(location.search) }) && !this.formOpen)
      return this.openForm(() => this.go());
    this.go();
  }
  /** form açık mı (ikinci MESAİYE BAŞLA dokunuşu ikinci form açmaz) */
  private formOpen = false;
  /** test/kare: Aday Beyan Formu ölçüleri (`openForm` doldurur) */
  formProbe: FormProbe | null = null;
  /** Aday Beyan Formu: imzalanınca `then`, vazgeçilince başlıkta kalır. Test ve kare aracı doğrudan çağırabilir. */
  openForm(then: () => void = () => {}) {
    if (this.formOpen) return;
    this.formOpen = true;
    const { width: W, height: H } = view(this),
      sa = insets();
    this.formProbe = { rows: [], top: 0, scroll: 0, sel: 0, sign: null, panel: null, stamped: false };
    formSheet(this, {
      W,
      H,
      safe: { top: sa.top, bottom: sa.bottom },
      venue: SURVIVOR.venue,
      persona: this.persona,
      probe: this.formProbe,
      signed: () => {
        this.formOpen = false;
        then();
      },
      cancel: () => (this.formOpen = false),
    });
  }
  private go() {
    if (this.leaving) return;
    this.leaving = true;
    savePick(this.persona);
    const n = colNum(HERO_COL[this.persona]);
    Audio.sfx('lvl');
    Haptic.medium();
    this.tweens.add({ targets: this.page.bust, y: this.page.bust.y - 12, duration: 90, yoyo: true });
    if (!Access.noFlash) this.cameras.main.flash(260, (n >> 16) & 255, (n >> 8) & 255, n & 255);
    this.time.delayedCall(240, () =>
      Flow.send(this, { type: 'pickMode', mode: 'survivor', persona: this.persona, hero: true }),
    );
  }
  private nope?: () => void;
  /** telefonda "Ayrıntı" sekmesi (kilitli personada gizli) */
  private detailTab: (Phaser.GameObjects.GameObject & { setVisible(v: boolean): unknown })[] = [];
  /** seçili personanın tam künyesi */
  private details() {
    if (this.leaving || this.sheetProbe.open || this.page.locked) return;
    Haptic.select();
    dossierSheet(this, this.page.id, this.sheetProbe);
  }
  /** test/denetim (F5B): kadro şeridi, bilgi bloğu (lakap…Can/Hız, balon dahil) ve başlat düğmesi; mantıksal px */
  probe: {
    W: number;
    H: number;
    strip: Rect;
    info: Rect;
    start: Rect;
    thumb: number;
    detail: Rect | null;
  } | null = null;
  /** test (F6T): açılma töreni: yeni açılanlar, şeridi renge dönen, görünür "YENİ" rozeti, damgası çakılan sayısı */
  unlockProbe: { fresh: string[]; revealed: number; tags: number; stamped: number } | null = null;
  /** test: açık kâğıt (Ayrıntı / Günün Vakası) ve kapatma düğmesi */
  sheetProbe: SheetProbe = { open: null, close: null };
  /** R21 Günün Vakası: tarihten plan → doğrudan Game (sabah, gündem kartı, kahraman cut-in'i yok). */
  startDaily() {
    if (this.leaving) return;
    this.leaving = true;
    Haptic.medium();
    const plan = dailyPlan(todayKey());
    Flow.send(this, { type: 'pickMode', mode: 'daily', persona: plan.persona, plan });
  }

  create(data?: { mode?: ModeId }) {
    uiCamera(this);
    this.leaving = false;
    this.pages = [];
    // F5A mod menüsü açıkken (`?modes`): mod ekranda seçildi (Survivor); sol üstte "Modlar" geri düğmesi (Esc).
    // Cenk 2026-12-18: Fazla Mesai ayrı mod değil (18:00 "Kal?" uzantısı): başlıkta mod seçici ve FM düğmesi yok.
    const menu = menuOn(location.search);
    const { width: W, height: H } = view(this),
      sa = insets(),
      // düzen (docs/ux/layout-system.md §6.1): telefon/tablet tek kolon; masaüstünde iki sütun: solda sahne + kadro
      // şeridi (cx), sağda ad, alıntı, künye ve düğmeler (ix); tuş ipucu satırı panelin altında
      LT = layout.current,
      TL = LT.title,
      split = TL.kind === 'split',
      cx = split ? Math.round(TL.stage.x + TL.stage.w / 2) : W / 2,
      ix = split ? Math.round(TL.panel.x + TL.panel.w / 2) : W / 2,
      /** bilgi bloğunun "ekran genişliği" (eski W - 24 / W - 32 / W - 40 sınırları bunun üstünden) */
      IW = split ? TL.panel.w + 24 : W,
      cw = split ? TL.panel.w : Math.min(380, W - 32),
      M = split ? LT.m + Math.max(sa.left, sa.right) : 16,
      /** kompakt masaüstü (1366×768 vb.): dosya satırı düşer, lakap 24, başlat 44, tuş satırı yok (§6.1) */
      tight = split && LT.compact,
      START_H = tight ? 44 : 50;
    this.cameras.main.setBackgroundColor(KIT.desk);
    desk(this, W, H); // arayüz v3: masa; dosya, kadro ve düğmeler üstünde
    Funnel.mark('title');
    Audio.loadMusic(this); // efektler + müzik: açılış bittikten sonra yüklenir
    const menuMusic = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      menuMusic.remove();
      Audio.stopMusic();
    });
    const ids = ORDER as PersonaId[],
      N = ids.length,
      fresh = freshUnlocks(Save.data) as PersonaId[];

    // Cenk 2026-12-23 "çok kalabalık": telefonda Ayarlar sağ üstte dişli (mod ekranıyla aynı yer), altta tek sıra küçük
    // düğme; Günün Vakası büyük satır değil, açıklaması kendi kartında
    const vaka = dailyVisible(Save.data, location.search),
      openSettings = () => titleSettings(this, W, H, () => this.persona),
      gearTop = !split || (cw - 24) / 4 < 104;
    this.sheetProbe = { open: null, close: null };
    // --- üst şerit: logo | hafta · gün · ₺ | dişli ---
    // iki sütun yatay telefonda da olabilir (F5B): üst/alt pay çentik ve ev çubuğunu da gözetir
    const top = split && LT.profile === 'DESKTOP' ? LT.m - 10 : sa.top + 8;
    const toModes = () => {
      if (!this.leaving) Flow.send(this, { type: 'menu' });
    };
    if (menu) {
      backButton(this, toModes, BACK_LABEL); // sol üst ortak Geri düğmesi (ui/back-button.ts) + Esc
    } else
      this.add
        .text(M, top, 'OF!İŞ', {
          fontFamily: FONT_PIX,
          fontSize: '24px',
          fontStyle: '700',
          color: KIT.yellow,
          stroke: OUTLINE,
          strokeThickness: 5,
        })
        .setOrigin(0, 0);
    const peppers = ' 🌶️'.repeat(weekScale(Save.weekNo()).peppers);
    // PC: "Tam ekranda oyna" (Cenk 2026-12-03; tarayıcı jest ister → yalnız tıklamayla) + F tuşu (main.ts)
    let weekR = W - M;
    if (split && canFullscreen()) {
      const fw = 176,
        fh = 32,
        fx = W - M - fw / 2;
      button(
        this,
        fx,
        top + 15,
        fw,
        fh,
        isFullscreen() ? 'Pencerede oyna' : 'Tam ekranda oyna',
        () => toggleFullscreen(),
        false,
      ).setName('fullscreenBtn');
      keyCap(this, W - M - fw - 8 - 20, top + 15 - 10, 'F', 20);
      weekR = W - M - fw - 8 - 20 - 12;
    }
    const back = backBoxOf(BACK_LABEL),
      dayGold = `${Save.dayName()} · ₺${Save.data.gold}`;
    if (gearTop) {
      // iki sütunda "Tam ekranda oyna" ile aynı orta çizgide; farede 32, dokunmada 44
      const gh = split && LT.input !== 'touch' ? 32 : 44,
        g = button(this, weekR - 22, split ? top + 15 : back.y + 22, 44, gh, '', openSettings, false);
      g.setName('gearBtn');
      g.add(this.add.image(-1, -2, 'ic_gear'));
      weekR -= 44 + 10;
    }
    const week = this.add
      .text(
        weekR,
        gearTop && !split ? back.y + 21 : top + 5,
        `Hafta ${Save.weekNo()}${peppers} · ${dayGold}`,
        { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: COL.ink },
      )
      .setOrigin(1, gearTop && !split ? 0.5 : 0);
    // dar ekran: geri düğmesine değmesin
    if (week.x - week.width < backRight(back)) week.setText(dayGold);
    // ADR 0022 ek A: Survivor Mülakat Günü açıkken aday etiketleri (Aday Dosyası, ADAY: <ad>, İÇ İLAN); öteki modlar aynen
    const aday = () => ivOn(location.search);
    const head = () => (aday() ? SURVIVOR.text.aday.title.toLocaleUpperCase('tr') : OPENING.selectHead);
    const counter = this.add
      .text(cx, top + (menu && !split ? 47 : 37), '', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: split ? COL.ink : COL.paperInk,
      })
      .setOrigin(0.5, 0)
      .setLetterSpacing(split ? 2 : 1);

    // --- alt blok (aşağıdan yukarı): tek sıra küçük düğme ([Vaka] | Özlük | Sicil | [Ayarlar]), başlat ---
    const ROWH = 44,
      keysH = TL.keys && !tight ? 20 + 12 : 0,
      rowY = split ? H - Math.max(LT.m, sa.bottom + 10) - keysH - ROWH / 2 : H - sa.bottom - 10 - ROWH / 2,
      btnY = rowY - ROWH / 2 - 10 - START_H / 2;

    // --- yerleşim: sahne (panel + taşan büst), plaka, balon, künye, şerit ---
    // arayüz v3 "klipsli dosya": lakap siyah şeritte (telefonda fotoğrafın altına biner: OVER), künye form satırları
    const small = !split && H - sa.top - sa.bottom < 640,
      OVER = split ? 0 : 20,
      tall = !split && H - sa.top - sa.bottom >= 780, // uzun telefon: künye satırı ve yazısı bir boy büyür
      ROW = small ? 18 : tall ? 30 : 21,
      PLATE = tight ? 44 : split ? 58 : (small ? 46 : 56) - OVER, // lakap + rol
      /** iki sütunda künyenin altındaki Ayrıntı düğmesi (telefonda dosya sekmesi) */
      DETAIL = split ? (LT.input === 'touch' ? 44 : 34) : 0,
      // silah, ulti (açıklaması alt satıra inebilir; en kısa telefonda yer yoksa düşer), Can/Hız
      INFO = 3 * ROW + 4 + (split ? 24 + DETAIL : small ? 2 : 20),
      // 320×568: fotoğraf okunur kalsın diye alıntı düşer; kompakt iki sütunda başlıkla başlat arasına sığmıyorsa da
      noQuote = small || (tight && btnY - START_H / 2 - 12 - (top + 40) < PLATE + 8 + 54 + 8 + INFO),
      BUBBLE = noQuote ? 0 : split ? 54 : 44,
      // kadro yüzleri (Cenk 2026-12-23 "gözle rahat seçemiyorum"): telefonda iki sıra, yüz ≥ 44 pt; iki sütunda tek sıra
      COLS = split ? N : Math.ceil(N / 2),
      ROWS = Math.ceil(N / COLS),
      GRIDW = split ? TL.stage.w : Math.min(W - 24, 420),
      TGAP = split && tight ? 2 : W < 360 ? 4 : 6,
      THUMB = Math.max(
        24,
        Math.min(split && tight ? 36 : 56, Math.floor((GRIDW - (COLS - 1) * TGAP) / COLS)),
      ),
      GRIDH = ROWS * THUMB + (ROWS - 1) * TGAP,
      // dosya: sekme (sayaç) + karton + kâğıt; iki sütunda sahne sütununun arkasında
      tabY = top + (menu && !split ? 41 : 31),
      fileY = split ? top + 34 : tabY + 24,
      midTop = split ? top + 48 : fileY + 10,
      // künye satırı (panelin üstü) sayaçla çakışmasın: panel üstü en az midTop + CAP (büst kısa, yer darken;
      // 1280×800'de Vaka satırıyla görüldü). Büst yeterince taşıyorsa (çoğu ekran) etkisiz. İki sütunda künye altta.
      // F6T: menüde sayaç 6 px aşağıda (Modlar düğmesi); künye (12 px + 6) sayacın altına sığsın (375×667'de görüldü)
      CAP = 0,
      // masaüstü: kadro şeridi sol sütunun altında, düğme satırıyla aynı hizada biter
      thumbY = split ? rowY + ROWH / 2 - GRIDH : btnY - 25 - 12 - GRIDH,
      budget = split
        ? thumbY - 22 - 12 - 28 - midTop // künye panelin altında, kâğıdın içinde: gölge payı 9 + yazı 14 + 5
        : thumbY - 20 - midTop - (PLATE + 6 + BUBBLE + 4 + INFO);
    // panel ölçeği (cihaz pikseli tam sayı): genişlik W-40'a sığar; büst panelden ~%20 uzun, kafa taşar
    let pK = Math.max(1, Math.floor(((split ? TL.stage.w : W - 40) * uiK()) / SCW)),
      bK = 1;
    for (; pK >= 1; pK--) {
      const ph = (SCH * pK) / uiK();
      let ok = false;
      for (bK = Math.floor((ph * 1.55 * uiK()) / HERO_H); bK >= 1; bK--) {
        const bh = (HERO_H * bK) / uiK();
        if (bh < ph * 0.85) break;
        if (Math.max(0, bh - ph, CAP) + ph <= budget) {
          ok = true;
          break;
        }
      }
      if (ok) break;
    }
    pK = Math.max(1, pK);
    bK = Math.max(1, bK);
    const PW = (SCW * pK) / uiK(),
      PH = (SCH * pK) / uiK(),
      BS = bK / uiK(),
      BH = HERO_H * BS,
      // büyük figür tuvali (240×184, yolda): sığan en büyük tam sayı ölçek; sahne üstünde ona yer ayrılır
      FIG_ROOM = Math.min(budget, PH * 1.62),
      FH = (Math.floor((FIG_ROOM * uiK()) / 184) * 184) / uiK(),
      OV0 = Math.max(0, Math.max(BH, FH) - PH),
      extra0 = Math.max(0, budget - OV0 - PH),
      lift = Math.round(extra0 * 0.3),
      push = Math.max(0, CAP - OV0 - lift), // künye payı (yukarıda); artan yerden düşülür
      OV = OV0 + push,
      extra = Math.max(0, extra0 - push),
      // artan yer: %30 sahnenin üstüne, %15'er plaka ve künye öncesine, kalanı şeridin üstüne
      stageTop = split ? midTop + Math.round(extra0 * 0.5) : midTop + lift,
      // plaka öncesinde künye satırı da durur (12 px): yer varsa pay ona yetecek kadar
      gapA = split ? 0 : Math.min(10, Math.round(extra * 0.12)),
      panelTop = stageTop + OV,
      panelBot = panelTop + PH,
      // telefonda sayfa adımı ekran genişliği: komşu fotoğraf kâğıdın kenarından sızmasın
      STEP = split ? PW + 14 : W,
      baseX = (i: number) => cx - PW / 2 - i * STEP;

    // --- dosya (karton + kâğıt + sekme) ---
    const fileX = split ? Math.round(TL.stage.x - 8) : 5,
      fileW = split ? Math.round(TL.stage.w + 16) : W - 10,
      fileTop = split ? Math.max(fileY, stageTop - 16) : fileY,
      fileB = split ? Math.min(thumbY - 26, Math.round(panelBot + 38)) : thumbY - 5;
    let detailHit: Rect | null = null;
    if (!split) {
      panel(this, 'tab_off', fileX + 10, tabY, 212, 34);
      counter.setX(fileX + 10 + 106);
      // dosyanın ikinci sekmesi: Ayrıntı (dokunma alanı sekmeden dosyanın üst kenarına taşar, 44 pt)
      const dw = Math.min(100, fileW - 20 - 212 - 6),
        dx = fileX + fileW - 14 - dw;
      const face = panel(this, 'tab_off', dx, tabY, dw, 34),
        label = this.add
          .text(dx + dw / 2, counter.y, DETAIL_LABEL, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: COL.paperInk,
          })
          .setOrigin(0.5, 0),
        hit = this.add.zone(dx - 4, tabY - 4, dw + 8, 44).setOrigin(0);
      detailHit = { x: dx - 4, y: tabY - 4, w: dw + 8, h: 44 };
      hit.setInteractive({ useHandCursor: true }).on('pointerup', () => this.details());
      focusable(this, hit, () => this.details(), { box: hit, id: 'btn:detail' });
      this.detailTab = [face, label, hit];
    }
    panel(this, 'folder', fileX, fileTop, fileW, fileB - fileTop);
    panel(this, 'row', fileX + 7, fileTop + 7, fileW - 19, fileB - fileTop - 19);
    this.children.bringToTop(counter);
    // --- sayfalar ---
    const strip = this.add.container(0, 0);
    const SC: Partial<Record<PersonaId, Record<string, SceneFn>>> = {};
    const mkPage = (id: PersonaId, i: number): Page => {
      const locked = !isUnlocked(id, Save.data),
        hide = locked || fresh.includes(id),
        col = HERO_COL[id];
      const env = atlasEnv(this, id);
      const scenes = (SC[id] = { ...makeScenes(env), ...commuteScenes(env), ...storyScenes(env) });
      const key = `sel_sc_${id}`;
      const tex = (
        this.textures.exists(key) ? this.textures.get(key) : this.textures.createCanvas(key, SCW, SCH)
      ) as Phaser.Textures.CanvasTexture;
      const sc = rideOf(id).sc;
      const draw = (t: number) => {
        const g = tex.getContext();
        g.imageSmoothingEnabled = false;
        g.save();
        g.clearRect(0, 0, SCW, SCH);
        scenes[sc]?.(g, t, {});
        g.restore();
        if (locked) {
          g.fillStyle = 'rgba(14,12,22,.62)';
          g.fillRect(0, 0, SCW, SCH);
        }
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(0, 0, SCW, 2);
        g.fillRect(0, SCH - 2, SCW, 2);
        tex.refresh();
      };
      draw(2);
      const c = this.add.container(i * STEP, 0);
      // fotoğraf: sert gölge, mürekkep kontur, karakter renginde ince iç çizgi
      const frame = this.add.graphics();
      frame.fillStyle(num(KIT.ink)).fillRect(-3, panelTop - 3, PW + 6, PH + 6);
      frame.fillRect(1, panelTop + 1, PW + 6, PH + 6);
      frame.fillStyle(colNum(col), locked ? 0.35 : 1).fillRect(-1, panelTop - 1, PW + 2, PH + 2);
      const img = this.add
        .image(0, panelTop, key)
        .setOrigin(0)
        .setScale(pK / uiK());
      // künye: ara sahnenin üst bilgisi (ör. "07:05 · PLAZA OTOBÜSÜ")
      // panelin altında: kafa paneli taşıyor, üstte künyeyi örtüyordu. Kısa telefonda altta yer yok: üstte, yalnız saat
      const capLow = split,
        meta = isHidden(id, Save.data) ? HIDDEN : rideOf(id).meta;
      const cap = this.add
        .text(
          capLow ? 0 : 6,
          capLow ? panelBot + 9 : panelTop + 6,
          capLow ? meta : meta.split('·')[0].trim(),
          {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: capLow ? KIT.soft : KIT.yellow,
          },
        )
        .setOrigin(0)
        .setLetterSpacing(1);
      // telefonda künye fotoğrafın köşesinde siyah tarih damgası
      if (!capLow) cap.setBackgroundColor(KIT.ink).setPadding(5, 2, 4, 2);
      const bk = `herobust_${id}`,
        sk = `herosil_${id}`;
      bustKey(this, id);
      if (!this.textures.exists(sk))
        this.textures.addCanvas(
          sk,
          silhouette(this.textures.get(bk).getSourceImage() as HTMLCanvasElement, col),
        );
      const bx = Math.round(PW / 2),
        by = panelBot;
      // v2 büyük figür (art/hero-look.ts): büstün boyuna sığan tam sayı ölçek, gövde (bardak dahil) panelde ortalı
      const fig = heroFigure(id),
        fk = fig ? figureTexture(this, id, fig.idle) : bk,
        fs = `figsil_${id}`;
      if (fig && !this.textures.exists(fs))
        this.textures.addCanvas(
          fs,
          silhouette(this.textures.get(fk).getSourceImage() as HTMLCanvasElement, col),
        );
      const topPad = fig ? scaleTop(fig) : 0;
      let figK = fig ? Math.max(1, Math.floor((Math.max(BH, FIG_ROOM) * uiK()) / (fig.h - topPad))) : 0,
        cut: string | undefined;
      if (fig && fig.w > 120) {
        // iki kat ayrıntılı figürde ölçek basamağı kaba: PC'de ya da fotoğraftan kısa kalınca (320) bir basamak büyür,
        // eteğinin sığmayanı (en çok beşte biri) fotoğrafın alt kenarında kesilir
        const rows = Math.floor(((split ? panelBot - fileTop - 14 : budget) * uiK()) / (figK + 1)) + fig.top;
        if ((split || (fig.h * figK) / uiK() < PH) && rows - fig.top + topPad >= fig.h * 0.8) {
          figK++;
          cut = `cut${rows}`;
          for (const t of [fk, fs]) {
            const T = this.textures.get(t);
            if (!T.has(cut)) T.add(cut, 0, 0, 0, fig.w, Math.min(fig.h, rows));
          }
        }
      }
      const FS = fig ? figK / uiK() : BS,
        ox = fig ? (fig.body[0] + fig.body[1]) / 2 / fig.w : 0.5;
      const bust = this.add.image(bx, by, fk, cut).setOrigin(ox, 1).setScale(FS);
      const sil = this.add
        .image(bx, by, fig ? fs : sk, cut)
        .setOrigin(ox, 1)
        .setScale(FS)
        .setAlpha(hide ? 1 : 0);
      c.add([frame, img, cap, bust, sil]);
      let stamp: Phaser.GameObjects.Container | null = null;
      if (locked) {
        stamp = this.stamp(['İK ONAYI', 'BEKLENİYOR'], 0xc2384f, bx, panelTop + PH * 0.55, false);
        c.add(stamp);
      }
      strip.add(c);
      return { id, i, c, tex, draw, bust, sil, stamp, locked };
    };
    ids.forEach((id, i) => this.pages.push(mkPage(id, i)));
    if (split) {
      // iki sütunda komşu sayfalar sağ panele taşmasın: şerit sol sütuna kırpılır (kafa payı dahil)
      clipRect(strip, Math.round(cx - PW / 2 - 4), 0, Math.round(PW + 12), thumbY - 26);
    } else {
      // telefonda fotoğraf dosyanın içinde kayar; komşu sayfa yerine kâğıdın kenarında ok işaretleri
      clipRect(strip, fileX + 9, 0, fileW - 23, thumbY);
      const ay = Math.round(panelTop + PH / 2),
        am = (cx - PW / 2 - 4 - (fileX + 9)) / 2;
      if (am > 7) {
        glyph(this, 'prev', fileX + 9 + am, ay, KIT.ink, 2);
        glyph(this, 'next', cx + PW / 2 + 6 + am, ay, KIT.ink, 2);
      }
    }
    clip(
      this,
      Math.round(cx - PW / 2 + (split ? 14 : PW - 34)),
      Math.round(split ? panelTop - 14 : Math.max(panelTop - 14, fileY + 9)),
    );

    // --- alttaki ortak bilgi bloğu (sayfa değişince yeniden kurulur, hafifçe belirir) ---
    const info = this.add.container(0, 0);
    // iki sütunda bilgi bloğu başlıkla başlat düğmesi arasında dikeyde ortalı
    const infoH = PLATE + 8 + BUBBLE + 8 + INFO,
      plateY = split
        ? top + 40 + Math.max(0, Math.round((btnY - START_H / 2 - 12 - (top + 40) - infoH) / 2))
        : panelBot - OVER + gapA;
    if (split) {
      // iki sütunda künye kendi kâğıdında; lakap şeridi üst kenarına biner
      const py = plateY + (tight ? 10 : 14);
      const sheet = panel(
        this,
        'paper',
        Math.round(ix - cw / 2 - 6),
        py,
        cw + 14,
        Math.min(infoH + 14, Math.max(80, btnY - START_H / 2 - 8 - py)),
      );
      this.children.moveBelow(sheet as never, strip as never);
    }
    // bilgi bloğunun alt sınırı: iki sütunda başlat düğmesinin üstü, telefonda dosya kâğıdının altı
    const infoBot = split ? btnY - START_H / 2 - 16 : thumbY - 20;
    const buildInfo = () => {
      info.removeAll(true);
      let detail: Rect | null = null; // Ayrıntı düğmesi / sekmesi (kilitlide yok)
      const pg = this.page,
        P = PERSONA[pg.id],
        col = HERO_COL[pg.id],
        // gizli persona (Murat Bey, FK2): açılana kadar ad, rol, dosya satırı ve alıntı "???"
        hid = isHidden(pg.id, Save.data);
      const lak = this.add
        .text(
          ix,
          plateY,
          hid ? HIDDEN : aday() ? SURVIVOR.text.aday.card.replace('{name}', P.lakap) : P.lakap,
          {
            fontFamily: FONT_PIX,
            fontSize: tight ? '24px' : '32px',
            fontStyle: '700',
            color: pg.locked ? '#cfc8de' : KIT.yellow,
          },
        )
        .setOrigin(0.5, 0);
      // pixel yazı yalnız ızgara boylarında (32 → 24 → 16)
      if (small) lak.setFontSize(24);
      for (const f of [24, 16]) if (lak.width > IW - 56) lak.setFontSize(f);
      const plateH = Math.max(28, lak.height + 4),
        plateW = Math.ceil(lak.width) + 34,
        plate = panel(this, 'strip', Math.round(ix - plateW / 2), plateY, plateW, plateH);
      lak.setY(Math.round(plateY + (plateH - 3 - lak.height) / 2));
      const role = this.add
        .text(ix, plateY + plateH + 3, hid ? '' : roleLine(P), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: COL.paperInk,
        })
        .setOrigin(0.5, 0);
      info.add([plate, lak, role]);
      if (aday() && !hid) {
        // İÇ İLAN damgası: lakap plakasının sağ üstünde eğik kırmızı (mülakat kartıyla aynı dil)
        const st = this.add
          .text(0, 0, SURVIVOR.text.stamp, {
            fontFamily: FONT_PIX,
            fontSize: '16px',
            color: KIT.bad,
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5);
        const sb = this.add.rectangle(0, 0, st.width + 4, st.height + 2).setStrokeStyle(2, num(KIT.bad));
        const sx = Math.min(ix + lak.width / 2 + 10, ix + IW / 2 - st.width / 2 - 14);
        info.add(
          this.add
            .container(sx, plateY - 6, [sb, st])
            .setAngle(-10)
            .setName('adayStamp'),
        );
      }
      // alıntı balonu (kuyruk yukarı, büste)
      const by = plateY + PLATE + (split ? 8 : OVER + (small ? 0 : 6));
      const q = this.add
        .text(
          ix,
          by + 7,
          hid ? HIDDEN : `"${pg.locked ? motto(pg.id) : introLine(pg.id, Save.data.day, Save.data.runs)}"`,
          {
            fontFamily: FONT_BODY,
            fontSize: '14px',
            fontStyle: '800',
            color: COL.paperInk,
            align: 'center',
            wordWrap: { width: Math.min(cw, IW - 40) - 28 },
            lineSpacing: small ? -2 : 0,
          },
        )
        .setOrigin(0.5, 0);
      const bw = Math.ceil(q.width) + 26,
        bh = Math.ceil(q.height) + 16;
      // konuşma balonu: beyaz, mürekkep kontur, sert gölge; kuyruk büste
      const bub = this.add.graphics(),
        bl = Math.round(ix - bw / 2);
      bub
        .fillStyle(num(KIT.ink))
        .fillRect(bl + 2, by, bw - 4, bh)
        .fillRect(bl, by + 2, bw, bh - 4)
        .fillRect(bl + 5, by + 3, bw - 4, bh)
        .fillTriangle(ix - 9, by + 1, ix + 9, by + 1, ix, by - 8);
      bub
        .fillStyle(0xffffff)
        .fillRect(bl + 3, by + 2, bw - 6, bh - 4)
        .fillRect(bl + 2, by + 3, bw - 4, bh - 6)
        .fillTriangle(ix - 6, by + 3, ix + 6, by + 3, ix, by - 4);
      if (noQuote) {
        bub.destroy();
        q.destroy();
      } else info.add([bub, q]);
      // künye: silah + etkiler, Can/Hız; kilitliyse koşul + ilerleme
      const iy = split ? by + BUBBLE + 8 : noQuote ? by + 4 : Math.min(by + BUBBLE + 4 + gapA, by + bh + 11);
      if (pg.locked) {
        const u = UNLOCK[pg.id];
        const cond = this.add
          .text(ix, iy, `🔒 ${unlockHint(pg.id)}`, {
            fontFamily: FONT_BODY,
            fontSize: '13px',
            fontStyle: '800',
            color: COL.paperInk,
            align: 'center',
            wordWrap: { width: IW - 48 },
          })
          .setOrigin(0.5, 0);
        info.add(cond);
        if (u && !u.hidden) {
          const f = Math.min(1, unlockGoal(pg.id, Save.data).frac),
            pw = 150,
            py = iy + cond.height + 8,
            prog = progress(pg.id, Save.data);
          const g = this.add.graphics();
          g.fillStyle(num(KIT.ink)).fillRect(ix - pw / 2 - 2, py - 2, pw + 4, 12);
          g.fillStyle(num(KIT.paperSh)).fillRect(ix - pw / 2, py, pw, 8);
          g.fillStyle(colNum(col)).fillRect(ix - pw / 2, py, Math.round(pw * f), 8);
          info.add(g);
          if (prog)
            info.add(
              this.add
                .text(ix + pw / 2 + 8, py + 3, prog, {
                  fontFamily: FONT_BODY,
                  fontSize: '12px',
                  fontStyle: '800',
                  color: KIT.soft,
                })
                .setOrigin(0, 0.5),
            );
        }
        this.nope = () => {
          Haptic.heavy();
          this.tweens.add({ targets: cond, x: ix + 6, duration: 45, yoyo: true, repeat: 2 });
          if (pg.stamp)
            this.tweens.add({ targets: pg.stamp, scale: 1.15, duration: 80, yoyo: true, ease: 'Cubic.Out' });
        };
      } else {
        this.nope = undefined;
        // künye: yalnız silah ve ulti; gerisi Ayrıntı kâğıdında (ui/dossier-rows.ts)
        const L0 = Math.round(split ? ix - cw / 2 + 12 : fileX + 18),
          R0 = Math.round(split ? ix + cw / 2 - 10 : fileX + fileW - 24),
          rows = dossierRows(this, pg.id, {
            L: L0,
            R: R0,
            y: iy,
            bottom: infoBot - (split ? DETAIL + 8 : 0),
            row: ROW,
            full: false,
            desc: true,
            big: tall,
          });
        info.add(rows.objs);
        if (split) {
          const by0 = rows.y + 10;
          info.add(
            button(this, ix, by0 + DETAIL / 2, 132, DETAIL, DETAIL_LABEL, () => this.details(), false),
          );
          detail = { x: ix - 66, y: by0, w: 132, h: DETAIL };
        } else detail = detailHit;
      }
      for (const o of this.detailTab) o.setVisible(!pg.locked);
      // F5B denetimi: bilgi bloğunun kapladığı alan (Graphics hariç; balon dikdörtgeni ayrıca) şeritle kesişmemeli
      info.setY(0);
      const rs: Rect[] = noQuote ? [] : [{ x: ix - bw / 2, y: by - 7, w: bw, h: bh + 7 }];
      for (const o of info.list)
        if (!(o instanceof Phaser.GameObjects.Graphics) && (o as Phaser.GameObjects.Text).visible) {
          const r = (o as Phaser.GameObjects.Text).getBounds();
          rs.push({ x: r.x, y: r.y, w: r.width, h: r.height });
        }
      const x0 = Math.min(...rs.map((r) => r.x)),
        y0 = Math.min(...rs.map((r) => r.y)),
        x1 = Math.max(...rs.map((r) => r.x + r.w)),
        y1 = Math.max(...rs.map((r) => r.y + r.h));
      this.probe = {
        W,
        H,
        strip: { x: cx - tW / 2, y: thumbY, w: tW, h: GRIDH },
        info: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
        start: { x: ix - cw / 2, y: btnY - START_H / 2, w: cw, h: START_H },
        thumb: THUMB,
        detail,
      };
      info.setAlpha(0).setY(6);
      this.tweens.add({ targets: info, alpha: 1, y: 0, duration: 140, ease: 'Cubic.Out' });
    };

    // --- kadro şeridi: büst portreleri (ui/bust-face.ts portre kuralı: kafa + omuz, tam sayı ölçek; FB4 Cenk
    // 2026-12-03 "yüzlere bu kadar zoom yapma"), seçili sarı çerçeve, kilitli siluet ---
    const thumbKey = (id: PersonaId, sil: boolean) => (sil ? `herosil_${id}` : `herobust_${id}`);
    if (split) counter.setY(thumbY - 22);
    /** ölçek basamağı kaba kalınca (320) büst karenin altına otursun, omuzun altında boşluk kalmasın */
    const seat = (im: Phaser.GameObjects.Image, y: number) => {
      const f = im.getData('pf') as { cy: number; ch: number; scale: number } | undefined,
        low = f ? y + THUMB - (im.y + (f.cy + f.ch) * f.scale) : 0;
      return low > 1 ? im.setY(im.y + low) : im;
    };
    const tW = COLS * THUMB + (COLS - 1) * TGAP,
      thumbs = ids.map((id, i) => {
        const rw = Math.floor(i / COLS),
          n = Math.min(COLS, N - rw * COLS), // eksik son sıra ortalanır
          x = Math.round(cx - (n * THUMB + (n - 1) * TGAP) / 2 + (i % COLS) * (THUMB + TGAP)),
          y = thumbY + rw * (THUMB + TGAP),
          locked = this.pages[i].locked || fresh.includes(id),
          key = thumbKey(id, locked);
        const bg = this.add
          .rectangle(x, y, THUMB, THUMB, num(locked ? '#8f87b8' : KIT.paper))
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
        const im = seat(framePortrait(this.add.image(0, 0, key), x, y, THUMB, THUMB), y);
        const ring = this.add.rectangle(x - 1, y - 1, THUMB + 2, THUMB + 2).setOrigin(0);
        bg.on('pointerup', () => goTo(i));
        return { bg, im, ring, id };
      });

    // --- düğmeler ---
    // Başlat düğmesi tek ve tam genişlik (Cenk 2026-12-18: Fazla Mesai 18:00 "Kal?" uzantısı; başlıkta FM düğmesi yok)
    const btn = button(this, ix, btnY, cw, START_H, 'MESAİYE BAŞLA', () => this.start());
    // kilitli karakterde başlat yerine koyu düğme: dokununca koşul sallanır
    const lockBtn = button(
      this,
      ix,
      btnY,
      cw,
      START_H,
      `🔒 ${OPENING.lockedBtn}`,
      () => this.nope?.(),
      false,
    );
    const showStart = () => {
      const locked = !!this.page?.locked;
      btn.setVisible(!locked);
      lockBtn.setVisible(locked);
    };
    const key = todayKey(),
      dr = dailyRow(Save.data, key),
      cells: { label: string; icon: string; fn: () => void; name?: string }[] = [
        ...(vaka
          ? [
              {
                label: 'Vaka',
                icon: 'takvim',
                name: 'dailyRow',
                fn: () => {
                  if (this.leaving || this.sheetProbe.open) return;
                  const persona = dailyPlan(key).persona as PersonaId;
                  dailySheet(this, { key, row: dr, persona }, () => this.startDaily(), this.sheetProbe);
                },
              },
            ]
          : []),
        {
          label: 'Özlük',
          icon: 'kidem',
          fn: () => Flow.send(this, { type: 'open', screen: 'shop', persona: this.persona }),
        },
        {
          label: 'Sicil',
          icon: 'folder',
          fn: () => Flow.send(this, { type: 'open', screen: 'record', persona: this.persona }),
        },
        ...(gearTop ? [] : [{ label: 'Ayarlar', icon: 'gear', fn: openSettings }]),
      ],
      cellW = (cw - 8 * (cells.length - 1)) / cells.length;
    cells.forEach((c, i) => {
      const x = ix - cw / 2 + cellW / 2 + i * (cellW + 8),
        b = button(this, x, rowY, cellW, ROWH, c.label, c.fn, false, c.icon);
      if (c.name) b.setName(c.name);
      // bugünkü vaka oynanmadıysa kırmızı nokta (sayı yok)
      if (c.label === 'Vaka' && !dr.played)
        b.add(tag(this, Math.round(cellW / 2) - 13, -Math.round(ROWH / 2) - 3, 12, 12, KIT.red));
      // R16: görülmemiş biten hedef sayısı Sicil düğmesinde kırmızı rozet (oyuncu nereye bakacağını bilir)
      if (c.label === 'Sicil' && goalsOn(location.search)) {
        if (syncGoals(Save.data, goalCtxOf(location.search)).length) Save.write();
        const n = unseenGoals(Save.data);
        if (n) badge(this, x + cellW / 2 - 4, rowY - ROWH / 2 + 2, n).setName('sicilBadge');
      }
    });

    if (TL.keys && !tight && keyHintsShown(Access.keyHints, 'menu', 0))
      keyHints(
        this,
        [
          [['←', '→'], 'Karakter'],
          [['Enter'], 'Mesaiye başla'],
        ],
        TL.keys.x,
        TL.keys.y,
        'left',
      );

    // --- sayfa değişimi ---
    /** F6T: yeni açılan sayfaya ilk gelişte (damga + rozet kalkar); tören doldurur */
    const arrive = new Map<number, () => void>();
    const select = (hop: boolean) => {
      const pg = this.page;
      this.persona = pg.id;
      counter.setText(`${head()}  ·  ${this.cur + 1}/${N}`);
      showStart();
      thumbs.forEach((t, i) => {
        const on = i === this.cur;
        t.ring.setStrokeStyle(on ? 3 : 2, on ? COL.postitN : num(KIT.ink), 1);
        t.im.setAlpha(on ? 1 : 0.8);
      });
      buildInfo();
      arrive.get(this.cur)?.();
      if (hop && !pg.locked) {
        pg.bust.y = panelBot + 8;
        this.tweens.add({ targets: pg.bust, y: panelBot, duration: 220, ease: 'Back.Out' });
      }
    };
    let slide: Phaser.Tweens.Tween | null = null;
    const goTo = (i: number, instant = false) => {
      i = Phaser.Math.Clamp(i, 0, N - 1);
      const changed = i !== this.cur;
      this.cur = i;
      slide?.stop();
      if (instant) strip.x = baseX(i);
      else slide = this.tweens.add({ targets: strip, x: baseX(i), duration: 220, ease: 'Cubic.Out' });
      if (changed || instant) {
        if (!instant) {
          Haptic.select();
          Audio.sfx('swing');
        }
        select(!instant);
      }
    };
    this.cur = startIndex(ids, lastPick(), (id) => isUnlocked(id, Save.data));
    goTo(this.cur, true);

    // --- jest: sürükle / fiske / dokun (sahne + bilgi bloğu; iOS kenar jesti için yanlardan 12 px içeride) ---
    const zone = this.add
      .zone(split ? TL.stage.x : 12, stageTop, split ? TL.stage.w : W - 24, thumbY - 6 - stageTop)
      .setOrigin(0)
      .setInteractive();
    let drag: { x0: number; pts: [number, number][] } | null = null;
    zone.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.leaving) return;
      slide?.stop();
      drag = { x0: p.x / uiK(), pts: [[p.x / uiK(), this.time.now]] };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!drag || !p.isDown) return;
      const x = p.x / uiK();
      drag.pts.push([x, this.time.now]);
      if (drag.pts.length > 8) drag.pts.shift();
      strip.x = baseX(this.cur) + rubber(x - drag.x0, this.cur, N);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!drag) return;
      const x = p.x / uiK(),
        dx = x - drag.x0,
        vx = velocity([...drag.pts, [x, this.time.now]]);
      drag = null;
      if (Math.abs(dx) < 8) {
        // dokunuş: kenardaki komşuya git; ortadakine dokununca büst zıplar
        if (x < cx - PW / 2 + 16) return goTo(this.cur - 1);
        if (x > cx + PW / 2 - 16) return goTo(this.cur + 1);
        const b = this.page.bust;
        if (!this.page.locked && !this.tweens.isTweening(b)) {
          Haptic.select();
          this.tweens.add({ targets: b, y: panelBot - 8, duration: 90, yoyo: true, ease: 'Cubic.Out' });
        } else this.nope?.();
        return goTo(this.cur);
      }
      goTo(snapTarget(this.cur, N, dx, vx, STEP));
    });
    // PC: Sol/Sağ karakter değiştirir (odak aynı satırda bir öğedeyse önce o satırda gezer); Yukarı/Aşağı düğmeler
    horizontalFallback(this, (d) => goTo(this.cur + d));

    // --- canlı sahne: yalnız ortadaki sayfa çizilir (~15 fps); komşular soluk, uzaktakiler gizli ---
    let acc = 0;
    const t0 = this.time.now;
    const onUpdate = (_t: number, dms: number) => {
      acc += dms;
      if (acc >= 66) {
        acc = 0;
        this.page.draw(2 + (this.time.now - t0) / 1000);
      }
      for (const pg of this.pages) {
        const d = Math.abs(pg.c.x + strip.x + PW / 2 - cx) / STEP;
        pg.c.setVisible(d < 1.6);
        pg.c.setAlpha(1 - Math.min(1, d) * 0.6);
      }
    };
    this.events.on('update', onUpdate);
    this.events.once('shutdown', () => this.events.off('update', onUpdate));

    // --- açılma töreni (F6T): seçim DEĞİŞMEZ; Enter/dokunuş hep seçili personayla başlar (eskiden carousel yeni
    // açılana kayıyordu, Enter'a basmak üzere olan oyuncu istemeden onunla giriyordu). Yeni açılan: şeritte siluet renge
    // döner + parlama + "YENİ" rozeti (sayfasına gelene kadar), carousel o yöne kısa dürtülür; sayfasına ilk gelişte
    // "İK ONAYLADI" çakılır. Tören bir kez (`seenUnlock`).
    this.unlockProbe = { fresh: [...fresh], revealed: 0, tags: 0, stamped: 0 };
    if (fresh.length) {
      Save.data.seenUnlock.push(...fresh);
      Save.write();
      fresh.forEach((id, k) => {
        const pg = this.pages.find((p) => p.id === id);
        if (!pg) return;
        const t = thumbs[pg.i],
          at = 400 + k * 900;
        let revealed = false,
          tag: Phaser.GameObjects.Container | null = null,
          glow: Phaser.GameObjects.Rectangle | null = null;
        const untag = () => {
          if (!tag) return;
          tag.destroy();
          glow?.destroy();
          tag = glow = null;
          if (this.unlockProbe) this.unlockProbe.tags--;
        };
        const reveal = () => {
          if (revealed) return;
          revealed = true;
          if (this.unlockProbe) this.unlockProbe.revealed++;
          this.tweens.add({ targets: pg.sil, alpha: 0, duration: 600 });
          seat(framePortrait(t.im.setTexture(thumbKey(id, false)), t.bg.x, t.bg.y, THUMB, THUMB), t.bg.y);
          t.bg.setFillStyle(num(KIT.paper)); // siluet karesi (mor) renkli kareye (krem) döner
          // parlama: kısa beyaz örtü söner; altın çerçeve rozet kalkana dek nabız atar
          const fl = this.add.rectangle(t.bg.x, t.bg.y, THUMB, THUMB, 0xffffff, 0.9).setOrigin(0);
          this.tweens.add({
            targets: fl,
            alpha: 0,
            duration: 520,
            ease: 'Cubic.Out',
            onComplete: () => fl.destroy(),
          });
          if (pg.i === this.cur) return void arrive.get(pg.i)?.();
          glow = this.add
            .rectangle(t.bg.x - 2, t.bg.y - 2, THUMB + 4, THUMB + 4)
            .setOrigin(0)
            .setStrokeStyle(2, 0xffd84d, 1);
          this.tweens.add({
            targets: glow,
            alpha: 0.35,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut',
          });
          tag = newTag(this, t.bg.x + THUMB / 2, t.bg.y);
          if (this.unlockProbe) this.unlockProbe.tags++;
          Haptic.medium();
          Audio.sfx('lvl');
          // dürtme: şerit yeni açılanın yönüne 16 px gidip döner (seçim aynı; sürükleme/kayma sürüyorsa yok)
          if (!drag && !slide?.isPlaying()) {
            const x0 = baseX(this.cur);
            strip.x = x0;
            slide = this.tweens.add({
              targets: strip,
              x: x0 + (pg.i > this.cur ? -16 : 16),
              duration: 170,
              yoyo: true,
              ease: 'Sine.Out',
              onComplete: () => (strip.x = baseX(this.cur)),
            });
          }
        };
        arrive.set(pg.i, () => {
          arrive.delete(pg.i);
          reveal();
          untag();
          if (this.unlockProbe) this.unlockProbe.stamped++;
          const s = this.stamp(['İK', 'ONAYLADI'], 0x1f7a45, PW / 2, panelTop + PH * 0.55, true);
          pg.c.add(s);
          s.setScale(2.4).setAlpha(0);
          this.tweens.chain({
            targets: s,
            tweens: [
              {
                scale: 1,
                alpha: 1,
                duration: 160,
                ease: 'Cubic.In',
                onComplete: () => {
                  Haptic.medium();
                  Audio.sfx('lvl');
                },
              },
              { alpha: 0, delay: 1400, duration: 400, onComplete: () => s.destroy() },
            ],
          });
        });
        this.time.delayedCall(at, reveal);
        // gizli persona (Murat Bey): onaylı açılış bandı (choices.json v2.unlock)
        const ub = CHOICES.v2?.unlock?.[id];
        if (ub) this.time.delayedCall(at + 900, () => this.unlockBand(ub.title, ub.line, cx, panelTop + 18));
      });
    }
    if (aday())
      resumeOffer(this, data?.mode, (p) => !this.leaving && ((this.leaving = true), savePick(p), true)); // survivor-mode §9.7
  }

  /** Gizli persona açılış bandı: koyu şerit, altın başlık + tek satır; 2,6 sn sonra söner (FK2). */
  private unlockBand(title: string, line: string, x: number, y: number) {
    const t1 = this.add
        .text(0, -9, title, { fontFamily: FONT_PIX, fontSize: '16px', fontStyle: '700', color: DARK.gold })
        .setOrigin(0.5),
      t2 = this.add
        .text(0, 11, line, { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: DARK.text })
        .setOrigin(0.5),
      w = Math.ceil(Math.max(t1.width, t2.width)) + 28,
      bg = this.add.rectangle(0, 0, w, 48, 0x0b0a10, 0.92).setStrokeStyle(2, 0xffd84d),
      c = this.add.container(x, y, [bg, t1, t2]).setDepth(50).setAlpha(0);
    this.tweens.chain({
      targets: c,
      tweens: [
        { alpha: 1, y: y + 6, duration: 220, ease: 'Cubic.Out' },
        { alpha: 0, delay: 2600, duration: 400, onComplete: () => c.destroy() },
      ],
    });
  }

  /** Lastik damga (eğik, çerçeveli): kilitlide "İK ONAYI BEKLENİYOR", törende "İK ONAYLADI". */
  private stamp(lines: string[], color: number, x: number, y: number, fill: boolean) {
    const hex = '#' + color.toString(16).padStart(6, '0');
    const txt = this.add
      .text(0, 0, lines.join('\n'), {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '800',
        color: hex,
        align: 'center',
        lineSpacing: -3,
      })
      .setOrigin(0.5);
    const box = this.add
      .rectangle(0, 0, txt.width + 14, txt.height + 8)
      .setStrokeStyle(3, color)
      .setFillStyle(COL.paper, fill ? 1 : 0.82);
    return this.add.container(x, y, [box, txt]).setAngle(-9);
  }
}
