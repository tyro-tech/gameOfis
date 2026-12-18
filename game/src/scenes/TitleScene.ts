import Phaser from 'phaser';
import { resumeOffer } from '../ui/resume-panel';
import { goalCtxOf, goalsOn, syncGoals, unseenGoals } from '../systems/goals';
import { badge } from '../ui/goals-ui';
import { focusable, horizontalFallback } from '../ui/keys';
import { backButton } from '../ui/back-button';
import { keyCap, keyHints } from '../ui/key-hints';
import { keyHintsShown } from '../ui/key-hint-pref';
import { Access } from '../ui/access';
import { canFullscreen, isFullscreen, toggleFullscreen } from '../platform/fullscreen';
import { layout } from '../platform/layout-host';
import type { Rect } from '../ui/layout';
import { uiK, uiCamera, view } from '../platform/screen';
import { framePortrait } from '../ui/bust-face';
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
import { MetaSettings, PACE, weekScale, type RunMode } from '../systems/meta';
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
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { HERO_COL, HERO_H, heroBust } from '../ui/heroArt';
import { bars, effects, roleLine, toolLine } from '../ui/persona-info';
import { ultiDesc } from '../systems/ulti';
import { hasIcon } from '../ui/icons';
import { rubber, snapTarget, startIndex, velocity } from '../ui/carousel';
import { titleSettings } from '../ui/title-settings';
import { atlasEnv } from './CutScene';
import { introLine, motto } from '../systems/intro-line';
import { otUnlocked } from '../systems/overtime';
import { otName } from '../systems/overtime-fx';
import { OT_MIN, otEntryCard } from '../ui/overtime-ui';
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
      .text(0, 0, 'YENİ', { fontFamily: FONT_BODY, fontSize: '11px', fontStyle: '900', color: '#ffffff' })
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
  /**
   * Fazla Mesai: 12+ uyarı kartı (yalnız ilk girişte) → seçili persona ile doğrudan Game (sabah, gündem, kahraman
   * cut-in'i yok). Tempo tek (F6B).
   */
  startOvertime() {
    if (this.leaving || this.page?.locked) return;
    otEntryCard(this, () => {
      this.leaving = true;
      savePick(this.persona);
      Flow.send(this, { type: 'pickMode', mode: 'overtime', persona: this.persona });
    });
  }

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
    // F5A mod menüsü açıkken (`?modes`): mod ekranda seçildi (Survivor / Fazla Mesai); seçici yok (F6B tek tempo), sol üstte
    // "Modlar" geri düğmesi (Esc). Kapalıyken (ya da mod verisi yoksa) ekran bugünküyle birebir.
    const menu = menuOn(location.search),
      fixed: 'survivor' | 'overtime' | null =
        menu && (data?.mode === 'survivor' || data?.mode === 'overtime') ? data.mode : null;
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
    this.cameras.main.setBackgroundColor(DARK.bg);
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
          color: DARK.gold,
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
        color: DARK.soft,
      })
      .setOrigin(1, 0);
    // ADR 0022 ek A: Survivor Mülakat Günü açıkken aday etiketleri (Aday Dosyası, ADAY: <ad>, İÇ İLAN); öteki modlar aynen
    const aday = () =>
      ivOn(location.search) && !(fixed ? fixed === 'overtime' : MetaSettings.mode(otOn) === 'ot');
    const head = () => (aday() ? SURVIVOR.text.aday.title.toLocaleUpperCase('tr') : OPENING.selectHead);
    const counter = this.add
      .text(cx, top + (menu && !split ? 42 : 36), '', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: COL.muted,
      })
      .setOrigin(0.5, 0)
      .setLetterSpacing(2);

    // --- alt blok (aşağıdan yukarı): Özlük | Sicil | Ayarlar, [Günün Vakası], mod seçici (44: etiket + süre), başlat ---
    // R21: Vaka satırı yalnız madde açıkken ve ilk mesai bitince (UX karar 6); yoksa düzen bugünkü
    const vaka = dailyVisible(Save.data, location.search);
    // F6T: mod ekranda seçildiyse (`fixed`) seçici çizilmez; yeri de kalmaz (başlat düğmesi Vaka/düğme satırına iner)
    const ROWH = 44,
      SEGH = fixed ? 0 : 44,
      SEGGAP = fixed ? 0 : 8,
      keysH = TL.keys && !tight ? 20 + 12 : 0,
      VAKAH = 44,
      rowY = split ? H - Math.max(LT.m, sa.bottom + 10) - keysH - ROWH / 2 : H - sa.bottom - 10 - ROWH / 2,
      vakaY = rowY - ROWH / 2 - 8 - VAKAH / 2,
      segY = (vaka ? vakaY - VAKAH / 2 : rowY - ROWH / 2) - SEGGAP - SEGH / 2,
      btnY = segY - SEGH / 2 - 10 - START_H / 2;

    // --- yerleşim: sahne (panel + taşan büst), plaka, balon, künye, şerit ---
    const PLATE = tight ? 44 : 66, // lakap + rol + dosya satırı
      INFO = 72, // silah + etkiler, ulti satırı, Can/Hız
      /** kompakt iki sütunda Vaka satırı varsa ve başlıkla başlat arasına sığmıyorsa alıntı balonu düşer (yer yok) */
      noQuote = tight && vaka && btnY - START_H / 2 - 12 - (top + 40) < PLATE + 8 + 54 + 8 + INFO,
      BUBBLE = noQuote ? 0 : 54,
      // kadro yüzü: iki sütunda yer varsa 36 (portre kuralı Retina'da kafa + omuz: 36 × 3 = 108 → 54 büst satırı)
      // F5B: dar sol sütunda (kompakt, 336) 32'lik şerit taşıyordu: sığan en büyük boy (en az 24)
      THUMB =
        split && TL.stage.w >= N * 36 + (N - 1) * 4
          ? 36
          : !split || TL.stage.w >= N * 32 + (N - 1) * 2
            ? 32
            : Math.max(24, Math.floor((TL.stage.w - (N - 1) * 2) / N)),
      midTop = top + 56,
      // künye satırı (panelin üstü) sayaçla çakışmasın: panel üstü en az midTop + CAP (büst kısa, yer darken;
      // 1280×800'de Vaka satırıyla görüldü). Büst yeterince taşıyorsa (çoğu ekran) etkisiz. İki sütunda künye altta.
      // F6T: menüde sayaç 6 px aşağıda (Modlar düğmesi); künye (12 px + 6) sayacın altına sığsın (375×667'de görüldü)
      CAP = split ? 0 : menu ? 22 : 14,
      // masaüstü: kadro şeridi sol sütunun altında, düğme satırıyla aynı hizada biter
      thumbY = split ? rowY + ROWH / 2 - THUMB : btnY - 25 - 14 - THUMB,
      budget = split
        ? thumbY - 22 - 12 - 20 - midTop // künye (20) panelin altında
        : thumbY - 12 - midTop - (10 + PLATE + 8 + BUBBLE + 8 + INFO);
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
      OV0 = Math.max(0, BH - PH),
      extra0 = Math.max(0, budget - OV0 - PH),
      lift = Math.round(extra0 * 0.3),
      push = Math.max(0, CAP - OV0 - lift), // künye payı (yukarıda); artan yerden düşülür
      OV = OV0 + push,
      extra = Math.max(0, extra0 - push),
      // artan yer: %30 sahnenin üstüne, %15'er plaka ve künye öncesine, kalanı şeridin üstüne
      stageTop = split ? midTop + Math.round(extra0 * 0.5) : midTop + lift,
      gapA = split ? 0 : Math.round(extra * 0.15),
      panelTop = stageTop + OV,
      panelBot = panelTop + PH,
      GAP = 14,
      STEP = PW + GAP,
      baseX = (i: number) => cx - PW / 2 - i * STEP;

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
      const frame = this.add.graphics();
      frame.fillStyle(0x0b0a10).fillRect(-3, panelTop - 3, PW + 6, PH + 6);
      frame.lineStyle(2, colNum(col), locked ? 0.35 : 1).strokeRect(-1, panelTop - 1, PW + 2, PH + 2);
      const img = this.add
        .image(0, panelTop, key)
        .setOrigin(0)
        .setScale(pK / uiK());
      // künye: ara sahnenin üst bilgisi (ör. "07:05 · PLAZA OTOBÜSÜ")
      // iki sütunda panelin altında (kafa paneli taşıyor, üstte künyeyi örtüyordu)
      const cap = this.add
        .text(0, split ? panelBot + 6 : panelTop - 6, isHidden(id, Save.data) ? HIDDEN : rideOf(id).meta, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: locked ? COL.muted : DARK.gold,
        })
        .setOrigin(0, split ? 0 : 1)
        .setLetterSpacing(1);
      const bk = `herobust_${id}`,
        sk = `herosil_${id}`;
      if (!this.textures.exists(bk)) this.textures.addCanvas(bk, heroBust(id).canvas);
      if (!this.textures.exists(sk))
        this.textures.addCanvas(
          sk,
          silhouette(this.textures.get(bk).getSourceImage() as HTMLCanvasElement, col),
        );
      const bx = Math.round(PW / 2),
        by = panelBot;
      const bust = this.add.image(bx, by, bk).setOrigin(0.5, 1).setScale(BS);
      const sil = this.add
        .image(bx, by, sk)
        .setOrigin(0.5, 1)
        .setScale(BS)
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
      clipRect(strip, Math.round(cx - PW / 2 - 4), 0, Math.round(PW + 8), thumbY - 26);
    }

    // --- alttaki ortak bilgi bloğu (sayfa değişince yeniden kurulur, hafifçe belirir) ---
    const info = this.add.container(0, 0);
    // iki sütunda bilgi bloğu başlıkla başlat düğmesi arasında dikeyde ortalı
    const infoH = PLATE + 8 + BUBBLE + 8 + INFO,
      plateY = split
        ? top + 40 + Math.max(0, Math.round((btnY - START_H / 2 - 12 - (top + 40) - infoH) / 2))
        : panelBot + 10 + gapA;
    // bilgi bloğunun alt sınırı: iki sütunda başlat düğmesinin üstü (telefonda sınırsız, düzen değişmez)
    const infoBot = split ? btnY - START_H / 2 - 8 : Infinity;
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
            color: pg.locked ? DARK.dim : DARK.text,
            stroke: OUTLINE,
            strokeThickness: 6,
          },
        )
        .setOrigin(0.5, 0);
      // pixel yazı yalnız ızgara boylarında (32 → 24 → 16)
      for (const f of [24, 16]) if (lak.width > IW - 24) lak.setFontSize(f);
      const role = this.add
        .text(ix, plateY + lak.height - 2, hid ? '' : roleLine(P), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: col,
        })
        .setOrigin(0.5, 0);
      // Personel Dosyası satırı (ekip onaylı, data/dossier.json `file`)
      const file = this.add
        .text(ix, role.y + role.height + 1, hid ? '' : dossierOf(pg.id).file, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: 'italic 700',
          color: pg.locked ? DARK.dim : DARK.file,
          align: 'center',
          wordWrap: { width: IW - 32 },
        })
        .setOrigin(0.5, 0)
        .setVisible(!tight);
      info.add([lak, role, file]);
      if (aday() && !hid) {
        // İÇ İLAN damgası: lakap plakasının sağ üstünde eğik kırmızı (mülakat kartıyla aynı dil)
        const st = this.add
          .text(0, 0, SURVIVOR.text.stamp, {
            fontFamily: FONT_PIX,
            fontSize: '16px',
            color: '#e0485e',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5);
        const sb = this.add.rectangle(0, 0, st.width + 4, st.height + 2).setStrokeStyle(2, 0xe0485e);
        const sx = Math.min(ix + lak.width / 2 + 10, ix + IW / 2 - st.width / 2 - 14);
        info.add(
          this.add
            .container(sx, plateY - 6, [sb, st])
            .setAngle(-10)
            .setName('adayStamp'),
        );
      }
      // alıntı balonu (kuyruk yukarı, büste)
      const by = plateY + PLATE + 8;
      const q = this.add
        .text(
          ix,
          by + 9,
          hid ? HIDDEN : `"${pg.locked ? motto(pg.id) : introLine(pg.id, Save.data.day, Save.data.runs)}"`,
          {
            fontFamily: FONT_BODY,
            fontSize: '14px',
            fontStyle: '800',
            color: DARK.text,
            align: 'center',
            wordWrap: { width: Math.min(cw, IW - 40) - 28 },
            lineSpacing: 1,
          },
        )
        .setOrigin(0.5, 0);
      const bw = q.width + 24,
        bh = q.height + 18;
      const bub = this.add.graphics();
      bub
        .fillStyle(DARK.panel)
        .fillRect(ix - bw / 2, by, bw, bh)
        .lineStyle(2, colNum(col))
        .strokeRect(ix - bw / 2, by, bw, bh);
      bub.fillStyle(DARK.panel).fillTriangle(ix - 7, by + 1, ix + 7, by + 1, ix, by - 7);
      bub
        .lineStyle(2, colNum(col))
        .lineBetween(ix - 7, by, ix, by - 7)
        .lineBetween(ix, by - 7, ix + 7, by);
      if (noQuote) {
        bub.destroy();
        q.destroy();
      } else info.add([bub, q]);
      // künye: silah + etkiler, Can/Hız; kilitliyse koşul + ilerleme
      const iy = by + BUBBLE + 8 + gapA;
      if (pg.locked) {
        const u = UNLOCK[pg.id];
        const cond = this.add
          .text(ix, iy, `🔒 ${unlockHint(pg.id)}`, {
            fontFamily: FONT_BODY,
            fontSize: '13px',
            fontStyle: '800',
            color: COL.ink,
            align: 'center',
            wordWrap: { width: IW - 40 },
          })
          .setOrigin(0.5, 0);
        info.add(cond);
        if (u && !u.hidden) {
          const f = Math.min(1, unlockGoal(pg.id, Save.data).frac),
            pw = 150,
            py = iy + cond.height + 8,
            prog = progress(pg.id, Save.data);
          const g = this.add.graphics();
          g.fillStyle(0x0b0a10).fillRect(ix - pw / 2 - 2, py - 2, pw + 4, 10);
          g.fillStyle(0x3a3352).fillRect(ix - pw / 2, py, pw, 6);
          g.fillStyle(colNum(col)).fillRect(ix - pw / 2, py, Math.round(pw * f), 6);
          info.add(g);
          if (prog)
            info.add(
              this.add
                .text(ix + pw / 2 + 8, py + 3, prog, {
                  fontFamily: FONT_BODY,
                  fontSize: '12px',
                  fontStyle: '800',
                  color: COL.muted,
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
        // silahlar ve etkiler tek satıra sığmazsa iki satır (etkiler altta)
        const chip = (str: string, color: string, size: string) =>
          this.add
            .text(0, 0, str, { fontFamily: FONT_BODY, fontSize: size, fontStyle: '800', color })
            .setOrigin(0, 0.5);
        const weap: Phaser.GameObjects.GameObject[][] = [[], []];
        const widths = [0, 0];
        const put = (
          ln: number,
          o: Phaser.GameObjects.Text | Phaser.GameObjects.Image,
          w: number,
          gap: number,
        ) => {
          o.setPosition(widths[ln], 0);
          weap[ln].push(o);
          widths[ln] += w + gap;
        };
        for (const s of [P.start, P.start2].filter((s): s is string => !!s)) {
          if (hasIcon(this, s)) {
            const ic = this.add.image(0, 0, `ic_${s}`).setOrigin(0, 0.5);
            put(0, ic, ic.width, 4);
          }
          const t = chip(WD[s].name, COL.ink, '13px');
          put(0, t, t.width, 12);
        }
        const fx = effects(P).map((e) => chip(e, COL.mint, '12px'));
        const fxW = fx.reduce((a, t) => a + t.width + 8, 0);
        const one = widths[0] + fxW - 8 <= IW - 24;
        for (const t of fx) put(one ? 0 : 1, t, t.width, 8);
        let ly = iy + 9;
        for (let ln = 0; ln < 2; ln++) {
          if (!weap[ln].length) continue;
          const lw = widths[ln] - (ln || one ? 8 : 12);
          info.add(this.add.container(Math.round(ix - lw / 2), ly, weap[ln]));
          ly += 17;
        }
        // ulti: "ULTİ: <ad> — <ne yapar>" (onaylı ad + düz işlev, data/ulti.json `desc`); tek satıra sığmazsa ad
        // ve açıklama ayrı satırda (kelime kaydırması açıklamanın son kelimesini yalnız bırakıyordu)
        const ud = ultiDesc(pg.id);
        if (ud) {
          const ut = this.add
            .text(ix, ly - 8, `ULTİ: ${ud.name} — ${ud.desc}`, {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: col,
              align: 'center',
            })
            .setOrigin(0.5, 0);
          // kompakt masaüstünde yalnız ad (işlev oyun içinde halkanın balonunda)
          if (tight) ut.setText(`ULTİ: ${ud.name}`);
          else if (ut.width > IW - 24) ut.setText(`ULTİ: ${ud.name}\n${ud.desc}`);
          // FB4: kısa masaüstünde (960×480) iki satır + Can/Hız başlat düğmesine biniyordu: yalnız ad
          if (ut.y + ut.height + 2 + 14 > infoBot) ut.setText(`ULTİ: ${ud.name}`);
          info.add(ut);
          ly += ut.height + 2;
        }
        // hayatta kalma aracı (FS2, data/survival.json): "<ad> — <kart satırı>" aracın renginde; ulti satırıyla aynı
        // sığdırma kuralı (kompaktta ve yer yoksa yalnız ad, hiç sığmazsa düşer: Can/Hız çubuğuna binmez)
        const tl = toolLine(pg.id);
        if (tl) {
          const tt = this.add
            .text(ix, ly - 8, `${tl.name} — ${tl.desc}`, {
              fontFamily: FONT_BODY,
              fontSize: '12px',
              fontStyle: '800',
              color: tl.c,
              align: 'center',
            })
            .setOrigin(0.5, 0);
          if (tight) tt.setText(tl.name);
          else if (tt.width > IW - 24) tt.setText(`${tl.name}\n${tl.desc}`);
          // telefonda alt sınır kadro şeridi (Can/Hız satırı ona binmesin)
          const bot = split ? infoBot : thumbY - 6;
          if (tt.y + tt.height + 2 + 14 > bot) tt.setText(tl.name);
          if (tt.y + tt.height + 2 + 14 > bot) tt.destroy();
          else {
            info.add(tt);
            ly += tt.height + 2;
          }
        }
        // Can / Hız çubukları
        const b = bars(P),
          g = this.add.graphics(),
          by2 = ly - 2;
        const lab = (x: number, s: string) =>
          this.add.text(x, by2 - 1, s, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: COL.muted,
          });
        const segW = 9,
          blockW = 30 + 5 * segW,
          x0 = ix - blockW - 10;
        // FB4: sığmıyorsa (kısa masaüstü) Can/Hız düşer; başlat düğmesine binmez
        if (by2 + 12 <= infoBot) {
          info.add([lab(x0, 'Can'), lab(ix + 10, 'Hız'), g]);
          for (const [x, n] of [
            [x0 + 30, b.hp],
            [ix + 40, b.spd],
          ] as const)
            for (let i = 0; i < 5; i++)
              g.fillStyle(i < n ? colNum(col) : 0x3a3352).fillRect(x + i * segW, by2 + 2, 7, 9);
        } else g.destroy();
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
          .rectangle(x, thumbY, THUMB, THUMB, DARK.panel)
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
        const im = framePortrait(this.add.image(0, 0, key), x, thumbY, THUMB, THUMB);
        const ring = this.add.rectangle(x - 1, thumbY - 1, THUMB + 2, THUMB + 2).setOrigin(0);
        bg.on('pointerup', () => goTo(i));
        return { bg, im, ring, id };
      });

    // --- düğmeler ---
    // Mod seçici (T13, docs/ux/playtests/2026-12-02-mode-picker B/C; F6B tek tempo): Survivor | Fazla Mesai. Başlat düğmesi tek ve
    // tam genişlik; Fazla Mesai seçiliyse koyu kırmızı "FAZLA MESAİYE BAŞLA" → startOvertime. Cenk 2026-12-02: Fazla
    // Mesai herkese açık (overtime.json openForAll); bayrak kapalı ve kilitliyse seçici iki segmente döner.
    // F5A: mod ekranda seçildiyse seçici yok (F6T: yeri de kalmaz), başlat düğmesi moda göre
    const otOn = !fixed && otUnlocked(Save.data);
    const btn = button(this, ix, btnY, cw, START_H, 'MESAİYE BAŞLA', () => this.start());
    const otBtn =
      otOn || fixed === 'overtime'
        ? button(this, ix, btnY, cw, START_H, 'FAZLA MESAİYE BAŞLA', () => this.startOvertime(), 'danger')
        : null;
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
      const locked = !!this.page?.locked,
        ot = fixed ? fixed === 'overtime' : !!otBtn && MetaSettings.mode(otOn) === 'ot';
      btn.setVisible(!locked && !ot);
      otBtn?.setVisible(!locked && ot);
      lockBtn.setVisible(locked);
    };
    // F5X: tempo seçimi yok; mod ekranda seçildiyse seçici hiç çizilmez
    if (!fixed)
      this.paceSwitch(ix, segY, cw, SEGH, otOn, () => {
        showStart();
        if (!ivOn(location.search)) return;
        counter.setText(`${head()}  ·  ${this.cur + 1}/${N}`); // aday etiketi mod değişince
        buildInfo();
      });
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
        t.ring.setStrokeStyle(2, on ? COL.postitN : 0x000000, on ? 1 : 0);
        t.im.setAlpha(on ? 1 : 0.6);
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
        if (x < cx - PW / 2) return goTo(this.cur - 1);
        if (x > cx + PW / 2) return goTo(this.cur + 1);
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

  /**
   * Mod seçici (run ayarı, başlat düğmesinin altında): Survivor · 5–6 dk | Fazla Mesai · 10 dk (F6B tek tempo).
   * Her segment: etiket (14 px) + süre alt yazısı (11 px); dokunma alanı segmentin tamamı (yükseklik 44). Seçim
   * `prefs.mode`'a yazılır. PC: `pace:<mod>` odakları (ad tarihî), oklarla gezilir.
   */
  private paceSwitch(cx: number, cy: number, w: number, h: number, otOn: boolean, onPick: () => void) {
    const c = this.add.container(cx, cy);
    const modes: RunMode[] = otOn ? ['quick', 'ot'] : ['quick'],
      n = modes.length,
      sw = w / n,
      OT_RED = { on: 0x2a1219, edge: 0xe0364f, text: '#ff8d9c', label: '#c9667a', sub: '#b46a76' };
    const cur = (): RunMode => MetaSettings.mode(otOn);
    const frame = this.add.rectangle(0, 0, w, h).setStrokeStyle(2, 0x4a4262);
    c.add(frame);
    // ayraçlar: segment sınırlarında; seçili segmente değen gizlenir
    const seps = modes.slice(1).map((_, i) => {
      const r = this.add.rectangle(-w / 2 + sw * (i + 1), 0, 2, h - 14, 0x4a4262);
      c.add(r);
      return r;
    });
    const sides = modes.map((mode, i) => {
      const x = -w / 2 + sw * (i + 0.5),
        sub = mode === 'ot' ? `${OT_MIN} dk` : `${PACE.min} dk`,
        label = mode === 'ot' ? otName() : PACE.label;
      // çerçevenin içinde 2 px pay; dokunma alanı görsel alanın tamamı (h = 44)
      const bg = this.add.rectangle(x, 0, sw - 4, h - 4, 0x000000, 0).setInteractive({ useHandCursor: true });
      const t = this.add
        .text(x, -7, label, { fontFamily: FONT_BODY, fontSize: '14px', fontStyle: '800', color: COL.muted })
        .setOrigin(0.5);
      const st = this.add
        .text(x, 9, sub, { fontFamily: FONT_BODY, fontSize: '11px', fontStyle: '700', color: COL.muted })
        .setOrigin(0.5);
      const pick = () => {
        if (cur() !== mode) Haptic.select();
        MetaSettings.setMode(mode);
        paint();
        onPick();
      };
      bg.on('pointerup', pick);
      focusable(this, bg, pick, { id: `pace:${mode}` });
      c.add([bg, t, st]);
      return { mode, bg, t, st };
    });
    const paint = () => {
      const now = cur();
      sides.forEach((sd) => {
        const on = sd.mode === now,
          ot = sd.mode === 'ot';
        if (on && ot) sd.bg.setFillStyle(OT_RED.on, 1).setStrokeStyle(2, OT_RED.edge, 1);
        else
          sd.bg.setFillStyle(on ? 0x3a3352 : 0x000000, on ? 1 : 0).setStrokeStyle(2, COL.postitN, on ? 1 : 0);
        sd.t.setColor(on ? (ot ? OT_RED.text : COL.postit) : ot ? OT_RED.label : COL.muted);
        sd.st.setColor(on ? (ot ? OT_RED.text : COL.postit) : ot ? OT_RED.sub : COL.muted);
      });
      // ayraç i: segment i ile i+1 arasında; seçili segmente değen gizlenir
      seps.forEach((sp, i) => sp.setVisible(sides[i].mode !== now && sides[i + 1].mode !== now));
    };
    paint();
    return c;
  }
}
