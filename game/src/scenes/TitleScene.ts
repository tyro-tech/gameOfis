import Phaser from 'phaser';
import { resumeOffer } from '../ui/resume-panel';
import { goalCtxOf, goalsOn, syncGoals, unseenGoals } from '../systems/goals';
import { badge } from '../ui/goals-ui';
import { horizontalFallback } from '../ui/keys';
import { backButton } from '../ui/back-button';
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
import { CHOICES, OPENING, PERSONA, SURVIVOR, WD, rideOf, type PersonaId } from '../data';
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
import { heroFigure } from '../art/hero-look';
import { HERO_COL, HERO_H } from '../ui/heroArt';
import { figureTexture } from '../ui/hero-figure';
import { bars, effects, roleLine, toolLine } from '../ui/persona-info';
import { ultiDesc } from '../systems/ulti';
import { hasIcon } from '../ui/icons';
import { rubber, snapTarget, startIndex, velocity } from '../ui/carousel';
import { titleSettings } from '../ui/title-settings';
import { atlasEnv } from './CutScene';
import { introLine, motto } from '../systems/intro-line';
import { dossierOf } from '../systems/dossier';
import { Funnel } from '../systems/funnel';
import { dailyPlan, dailyRow, dailyVisible, todayKey } from '../systems/daily';
import { dailyTitleRow } from '../ui/daily-ui';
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
 * Kapaktan (`from: 'cover'`) gelince kararmadan açılır. `?test`'te `start()` hemen sabaha geçer (akış `pickMode`).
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
  /** test/denetim (F5B): kadro şeridi, bilgi bloğu (lakap…Can/Hız, balon dahil) ve başlat düğmesi; mantıksal px */
  probe: { W: number; H: number; strip: Rect; info: Rect; start: Rect } | null = null;
  /** test (F6T): açılma töreni: yeni açılanlar, şeridi renge dönen, görünür "YENİ" rozeti, damgası çakılan sayısı */
  unlockProbe: { fresh: string[]; revealed: number; tags: number; stamped: number } | null = null;
  /** R21 Günün Vakası: tarihten plan → doğrudan Game (sabah, gündem kartı, kahraman cut-in'i yok). */
  startDaily() {
    if (this.leaving) return;
    this.leaving = true;
    Haptic.medium();
    const plan = dailyPlan(todayKey());
    Flow.send(this, { type: 'pickMode', mode: 'daily', persona: plan.persona, plan });
  }

  create(data?: { from?: 'cover'; mode?: ModeId }) {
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
    if (data?.from === 'cover') {
      this.cameras.main.fadeIn(280, 0x22, 0x26, 0x2e);
      Funnel.mark('title');
    }
    Audio.loadMusic(this); // efektler + müzik: açılış bittikten sonra yüklenir
    const menuMusic = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      menuMusic.remove();
      Audio.stopMusic();
    });
    const ids = ORDER as PersonaId[],
      N = ids.length,
      fresh = freshUnlocks(Save.data) as PersonaId[];

    // --- üst şerit: logo | hafta · gün · ₺ ---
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
    this.add
      .text(weekR, top + 5, `Hafta ${Save.weekNo()}${peppers} · ${Save.dayName()} · ₺${Save.data.gold}`, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: COL.ink,
      })
      .setOrigin(1, 0);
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

    // --- alt blok (aşağıdan yukarı): Özlük | Sicil | Ayarlar, [Günün Vakası], mod seçici (44: etiket + süre), başlat ---
    // R21: Vaka satırı yalnız madde açıkken ve ilk mesai bitince (UX karar 6); yoksa düzen bugünkü
    const vaka = dailyVisible(Save.data, location.search);
    // F6T: seçici çizilmez; yeri de kalmaz (başlat düğmesi Vaka/düğme satırına iner). 2026-12-18: seçici hiç yok
    const ROWH = 44,
      SEGH = 0,
      SEGGAP = 0,
      keysH = TL.keys && !tight ? 20 + 12 : 0,
      VAKAH = 44,
      rowY = split ? H - Math.max(LT.m, sa.bottom + 10) - keysH - ROWH / 2 : H - sa.bottom - 10 - ROWH / 2,
      vakaY = rowY - ROWH / 2 - 8 - VAKAH / 2,
      segY = (vaka ? vakaY - VAKAH / 2 : rowY - ROWH / 2) - SEGGAP - SEGH / 2,
      btnY = segY - SEGH / 2 - 10 - START_H / 2;

    // --- yerleşim: sahne (panel + taşan büst), plaka, balon, künye, şerit ---
    // arayüz v3 "klipsli dosya": lakap siyah şeritte (telefonda fotoğrafın altına biner: OVER), künye form satırları
    const small = !split && H - sa.top - sa.bottom < 640,
      OVER = split ? 0 : 20,
      ROW = small ? 18 : 21,
      PLATE = tight ? 44 : split ? 74 : (small ? 46 : 72) - OVER, // lakap + rol + dosya satırı
      INFO = 4 * ROW, // silah + etkiler, ulti, araç, Can/Hız
      /** kompakt iki sütunda Vaka satırı varsa ve başlıkla başlat arasına sığmıyorsa alıntı balonu düşer (yer yok) */
      // 320×568: fotoğraf okunur kalsın diye alıntı ve dosya satırı düşer
      noQuote = small || (tight && vaka && btnY - START_H / 2 - 12 - (top + 40) < PLATE + 8 + 54 + 8 + INFO),
      BUBBLE = noQuote ? 0 : split ? 54 : 44,
      // kadro yüzü: iki sütunda yer varsa 36 (portre kuralı Retina'da kafa + omuz: 36 × 3 = 108 → 54 büst satırı)
      // F5B: dar sol sütunda (kompakt, 336) 32'lik şerit taşıyordu: sığan en büyük boy (en az 24)
      THUMB =
        split && TL.stage.w >= N * 36 + (N - 1) * 4
          ? 36
          : (split ? TL.stage.w : W - 10) >= N * 32 + (N - 1) * 2
            ? 32
            : Math.max(24, Math.floor(((split ? TL.stage.w : W - 10) - (N - 1) * 2) / N)),
      // dosya: sekme (sayaç) + karton + kâğıt; iki sütunda sahne sütununun arkasında
      tabY = top + (menu && !split ? 41 : 31),
      fileY = split ? top + 34 : tabY + 24,
      midTop = split ? top + 48 : fileY + 10,
      // künye satırı (panelin üstü) sayaçla çakışmasın: panel üstü en az midTop + CAP (büst kısa, yer darken;
      // 1280×800'de Vaka satırıyla görüldü). Büst yeterince taşıyorsa (çoğu ekran) etkisiz. İki sütunda künye altta.
      // F6T: menüde sayaç 6 px aşağıda (Modlar düğmesi); künye (12 px + 6) sayacın altına sığsın (375×667'de görüldü)
      CAP = 0,
      // masaüstü: kadro şeridi sol sütunun altında, düğme satırıyla aynı hizada biter
      thumbY = split ? rowY + ROWH / 2 - THUMB : btnY - 25 - 14 - THUMB,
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
    if (!split) {
      panel(this, 'tab_off', fileX + 10, tabY, 212, 34);
      counter.setX(fileX + 10 + 106);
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
      // mürekkep kadrosu aynı ölçekte: kişinin saç payı değil ortak pay (en uzun saç, 3 satır)
      const topPad = fig ? (fig.w > 120 ? 3 : fig.top) : 0;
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
    clip(this, Math.round(cx - PW / 2 + (split ? 14 : PW - 34)), Math.round(panelTop - 14));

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
      // Personel Dosyası satırı (ekip onaylı, data/dossier.json `file`)
      const file = this.add
        .text(ix, role.y + role.height + 1, hid ? '' : dossierOf(pg.id).file, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: 'italic 700',
          color: KIT.soft,
          align: 'center',
          wordWrap: { width: IW - 32 },
        })
        .setOrigin(0.5, 0)
        .setVisible(!tight && !small);
      info.add([plate, lak, role, file]);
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
        // künye form satırları: solda simge/etiket, sağda değer; satırlar ince form çizgisiyle ayrılır
        const L0 = Math.round(split ? ix - cw / 2 + 12 : fileX + 18),
          R0 = Math.round(split ? ix + cw / 2 - 10 : fileX + fileW - 24),
          rowW = R0 - L0;
        const t12 = (x: number, y: number, str: string, color: string, size = 13, w = '800') =>
          this.add
            .text(x, y, str, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: w, color })
            .setOrigin(0, 0.5);
        const LX = L0 + 46; // değer sütunu
        let ly = iy;
        const rule = (y: number) =>
          info.add(this.add.rectangle(L0, Math.round(y), rowW, 1, num(KIT.line)).setOrigin(0));
        /** satır sığıyor mu (iki sütunda başlat düğmesine, telefonda kâğıdın altına binmez) */
        const room = (h: number) => ly + h <= infoBot;
        // silah(lar) + etkiler (etkiler sağa yaslı; sığmazsa alt satır)
        {
          const cyr = ly + ROW / 2,
            ws = [P.start, P.start2].filter((s): s is string => !!s);
          let x = L0 + 14 - 9;
          const objs: Phaser.GameObjects.GameObject[] = [];
          ws.forEach((s, k) => {
            if (hasIcon(this, s)) {
              objs.push(this.add.image(x, cyr, `ic_${s}`).setOrigin(0, 0.5));
              x += 24;
            }
            if (!k && ws.length === 1) x = LX;
            const t = t12(x, cyr, WD[s].name, COL.paperInk);
            objs.push(t);
            x += t.width + 10;
          });
          const fx = t12(R0, cyr, effects(P).join('  '), KIT.good, 12).setOrigin(1, 0.5);
          if (fx.x - fx.width < x && room(2 * ROW)) {
            fx.setOrigin(0, 0.5).setPosition(LX, cyr + ROW - 4);
            ly += ROW - 4;
          } else if (fx.x - fx.width < x) fx.setVisible(false);
          info.add([...objs, fx]);
          ly += ROW;
          rule(ly);
        }
        // ulti ve hayatta kalma aracı: etiket + ad (kalın) + ne yaptığı; tek satıra sığmazsa açıklama düşer ya da yer
        // varsa alt satıra iner (onaylı metinler: data/ulti.json `desc`, data/survival.json)
        const line = (name: string, desc: string, mk: (cy: number) => Phaser.GameObjects.GameObject[]) => {
          if (!room(ROW)) return;
          const cyr = ly + ROW / 2,
            nt = t12(LX, cyr, name, COL.paperInk),
            dt = t12(LX + nt.width + 6, cyr, desc, KIT.soft, 12, '600');
          info.add([...mk(cyr), nt, dt]);
          if (dt.x + dt.width > R0) {
            if (!small && ly + 3 * ROW - 10 <= infoBot + 2) {
              dt.setPosition(LX, cyr + ROW - 8);
              if (dt.width > R0 - LX) dt.setWordWrapWidth(R0 - LX);
              ly += ROW - 8 + Math.max(0, dt.height - 16);
            } else dt.setVisible(false);
          }
          ly += ROW;
          rule(ly);
        };
        const ud = ultiDesc(pg.id);
        if (ud)
          line(ud.name, tight ? '' : ud.desc, (cy) => [
            tag(this, L0, Math.round(cy - 9), 40, 18, KIT.yellow),
            t12(L0 + 20, cy, 'ULTİ', COL.paperInk, 12).setOrigin(0.5),
          ]);
        const tl = toolLine(pg.id);
        if (tl)
          line(tl.name, tight ? '' : tl.desc, (cy) => [
            tag(this, L0, Math.round(cy - 9), 40, 18, tl.c),
            glyph(this, 'shield', L0 + 20, cy),
          ]);
        // Can / Hız: beşer kutu, mürekkep konturlu
        if (room(ROW - 2)) {
          const b = bars(P),
            g = this.add.graphics(),
            cyr = Math.round(ly + ROW / 2 + 1),
            half = Math.floor(rowW / 2),
            sw = Math.min(20, Math.floor((half - 44) / 5));
          for (const [x, n, lb, c] of [
            [L0, b.hp, 'Can', KIT.red],
            [L0 + half + 6, b.spd, 'Hız', KIT.blue],
          ] as const) {
            info.add(t12(x, cyr, lb, COL.paperInk, 13));
            for (let i = 0; i < 5; i++) {
              const bx0 = x + 32 + i * (sw + 1);
              g.fillStyle(num(KIT.ink)).fillRect(bx0, cyr - 6, sw, 12);
              g.fillStyle(i < n ? num(c) : num(KIT.paperSh)).fillRect(bx0 + 2, cyr - 4, sw - 3, 8);
            }
          }
          info.add(g);
        }
      }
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
        strip: { x: cx - tW / 2, y: thumbY, w: tW, h: THUMB },
        info: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
        start: { x: ix - cw / 2, y: btnY - START_H / 2, w: cw, h: START_H },
      };
      info.setAlpha(0).setY(6);
      this.tweens.add({ targets: info, alpha: 1, y: 0, duration: 140, ease: 'Cubic.Out' });
    };

    // --- kadro şeridi: büst portreleri (ui/bust-face.ts portre kuralı: kafa + omuz, tam sayı ölçek; FB4 Cenk
    // 2026-12-03 "yüzlere bu kadar zoom yapma"), seçili sarı çerçeve, kilitli siluet ---
    const thumbKey = (id: PersonaId, sil: boolean) => (sil ? `herosil_${id}` : `herobust_${id}`);
    if (split) counter.setY(thumbY - 22);
    const tgap = Math.max(2, Math.min(8, ((split ? TL.stage.w + 24 : W) - 24 - N * THUMB) / (N - 1))),
      tW = N * THUMB + (N - 1) * tgap,
      thumbs = ids.map((id, i) => {
        const x = cx - tW / 2 + i * (THUMB + tgap),
          locked = this.pages[i].locked || fresh.includes(id),
          key = thumbKey(id, locked);
        const bg = this.add
          .rectangle(x, thumbY, THUMB, THUMB, num(locked ? '#8f87b8' : KIT.paper))
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
        const im = framePortrait(this.add.image(0, 0, key), x, thumbY, THUMB, THUMB);
        const ring = this.add.rectangle(x - 1, thumbY - 1, THUMB + 2, THUMB + 2).setOrigin(0);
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
    if (vaka) {
      const key = todayKey();
      dailyTitleRow(this, ix, vakaY, cw, VAKAH, dailyRow(Save.data, key), key, () => this.startDaily());
    }
    const third = (cw - 16) / 3;
    button(
      this,
      ix - third - 8,
      rowY,
      third,
      ROWH,
      'Özlük',
      () => Flow.send(this, { type: 'open', screen: 'shop', persona: this.persona }),
      false,
      'kidem',
    );
    button(
      this,
      ix,
      rowY,
      third,
      ROWH,
      'Sicil',
      () => Flow.send(this, { type: 'open', screen: 'record', persona: this.persona }),
      false,
      'folder',
    );
    // R16: görülmemiş biten hedef sayısı Sicil düğmesinde kırmızı rozet (oyuncu nereye bakacağını bilir)
    {
      const q = location.search;
      if (goalsOn(q)) {
        if (syncGoals(Save.data, goalCtxOf(q)).length) Save.write();
        const n = unseenGoals(Save.data);
        if (n) badge(this, ix + third / 2 - 4, rowY - ROWH / 2 + 2, n).setName('sicilBadge');
      }
    }
    button(
      this,
      ix + third + 8,
      rowY,
      third,
      ROWH,
      'Ayarlar',
      () => titleSettings(this, W, H, () => this.persona),
      false,
      'gear',
    );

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
          at = (data?.from === 'cover' ? 650 : 400) + k * 900;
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
          framePortrait(t.im.setTexture(thumbKey(id, false)), t.bg.x, t.bg.y, THUMB, THUMB);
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
