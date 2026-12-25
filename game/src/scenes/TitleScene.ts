import Phaser from 'phaser';
import { resumeOffer } from '../ui/resume-panel';
import { goalCtxOf, goalsOn, syncGoals, unseenGoals } from '../systems/goals';
import { badge } from '../ui/goals-ui';
import { backBoxOf, backButton } from '../ui/back-button';
import { backRight } from '../ui/back-box';
import { keyCap, keyHints } from '../ui/key-hints';
import { keyHintsShown } from '../ui/key-hint-pref';
import { Access } from '../ui/access';
import { canFullscreen, isFullscreen, toggleFullscreen } from '../platform/fullscreen';
import { layout } from '../platform/layout-host';
import type { Rect } from '../ui/layout';
import { uiCamera, uiInsets as insets, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { CHOICES, OPENING, PERSONA, SURVIVOR, rideOf, type PersonaId } from '../data';
import { ivOn } from '../systems/interview';
import { formRuleOf } from '../systems/form';
import { formSheet, type FormProbe } from '../ui/form-sheet';
import { emptyVenueProbe, venueSheet } from '../ui/venue-sheet';
import { makeScenes } from '../art/cutscenes.js';
import { storyScenes } from '../art/story-scenes';
import { commuteScenes } from '../art/commute-scenes';
import { Flow } from '../systems/flow-director';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { VENUES, pickVenue, venueFloor, venueName } from '../systems/venue';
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
import { KIT } from '../ui/kit-ink';
import { tag } from '../ui/kit-parts';
import { FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { HERO_COL } from '../ui/heroArt';
import { roleLine } from '../ui/persona-info';
import { startIndex } from '../ui/carousel';
import { titleSettings } from '../ui/title-settings';
import { atlasEnv } from './CutScene';
import { introLine, motto } from '../systems/intro-line';
import { Funnel } from '../systems/funnel';
import { dailyPlan, dailyRow, dailyVisible, todayKey } from '../systems/daily';
import { dailySheet } from '../ui/daily-ui';
import { DETAIL_LABEL, dossierSheet, type SheetProbe } from '../ui/dossier-rows';
import { BACK_LABEL, menuOn } from '../systems/mode-menu';
import type { ModeId } from '../systems/mode';
import type { PanelInfo } from '../ui/stage-panel';
import { StageSelect, type StageProbe } from '../ui/stage-select';

/** son seçilen persona: kayıtta `prefs.persona` (eski `of_persona`, schema 2 göçü taşır) */
const lastPick = () => Save.prefs.persona;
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

/** kayıtlı büyük figürü olmayan karakterin arkası: kendi sabah yolu sahnesi (160×90), tek kare */
function rideCanvas(scene: Phaser.Scene, id: PersonaId) {
  const cv = document.createElement('canvas');
  cv.width = 160;
  cv.height = 90;
  const env = atlasEnv(scene, id),
    draw = { ...makeScenes(env), ...commuteScenes(env), ...storyScenes(env) }[rideOf(id).sc];
  draw?.(cv.getContext('2d')!, 2, {});
  return cv;
}

/**
 * Personel Dosyası / Aday Dosyası: karakter seçimi (docs/ux/layout-system.md §6.1, "Telefon A" 2026-12-24). Ekran ve
 * jestler `ui/stage-select.ts`; burada veri (kayıt, kilit, metin), düğmeler ve akış durur. Son seçim hatırlanır
 * (`prefs.persona`). `?test`'te `start()` hemen sabaha geçer (akış `pickMode`).
 */
export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private stage: StageSelect | null = null;
  private leaving = false;
  constructor() {
    super('Title');
  }
  /** sayfalar (id, locked); testler okur */
  get pages() {
    return this.stage?.pages ?? [];
  }
  private get page() {
    return this.stage?.current;
  }
  /** MESAİYE BAŞLA: kahraman cut-in'i → ilk gün uzun prolog, sonraki günler kısa sabah; sonra mesai. */
  start() {
    const q = new URLSearchParams(location.search);
    if (q.has('test') && !q.has('hero'))
      return void Flow.send(this, { type: 'pickMode', mode: 'survivor', persona: this.persona });
    if (this.leaving || this.venueProbe.open) return;
    if (this.page?.locked) return this.stage?.nope();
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
      venue: Save.apply(pickVenue),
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
    this.stage?.hop(12);
    if (!Access.noFlash) this.cameras.main.flash(260, (n >> 16) & 255, (n >> 8) & 255, n & 255);
    this.time.delayedCall(240, () =>
      Flow.send(this, { type: 'pickMode', mode: 'survivor', persona: this.persona, hero: true }),
    );
  }
  /** seçili personanın tam künyesi */
  private details() {
    if (this.leaving || this.sheetProbe.open || !this.page || this.page.locked) return;
    Haptic.select();
    dossierSheet(this, this.page.id, this.sheetProbe);
  }
  /** test/denetim (F5B): kadro ızgarası, bilgi bloğu, başlat, Ayrıntı ve sahne ölçüleri; mantıksal px */
  get probe(): (StageProbe & { W: number; H: number; start: Rect }) | null {
    const { width: W, height: H } = view(this);
    return this.stage && { W, H, ...this.stage.probe, start: this.stage.place.start };
  }
  /** test (F6T): açılma töreni (`StageSelect.unlock`) */
  get unlockProbe() {
    return this.stage?.unlock ?? null;
  }
  /** test: açık kâğıt (Ayrıntı / Günün Vakası) ve kapatma düğmesi */
  sheetProbe: SheetProbe = { open: null, close: null };
  /** test/kare: mekân sayfası ve BAŞLA'nın yanındaki kat düğmesi (kutu, iki satır) */
  venueProbe = emptyVenueProbe();
  venueBtn: { box: Rect; text: () => string[] } | null = null;
  /** Mekân sayfası (`ui/venue-sheet.ts`): seçim kayda yazılır, düğmenin yazısı yenilenir */
  private openVenues(paint: () => void) {
    if (this.leaving || this.formOpen || this.sheetProbe.open || this.venueProbe.open) return;
    const { width: W, height: H } = view(this);
    Haptic.select();
    venueSheet(this, { W, H, safe: insets(), probe: this.venueProbe, closed: (id) => id && paint() });
  }
  /**
   * Kat düğmesi (yalnız Survivor): "KAT 24" + ad. Kilitli karakterde BAŞLA'nın yerini tam en kilit düğmesi alır, bu
   * gizlenir.
   */
  private floorButton(r: Rect) {
    const b = button(this, r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, '', () => this.openVenues(paint), 'dark'),
      floor = (b.list[1] as Phaser.GameObjects.Text)
        .setFontFamily(FONT_PIX)
        .setFontStyle('700')
        .setColor(KIT.yellow)
        .setOrigin(0.5),
      name = this.add
        .text(-2, 7, '', {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: KIT.paper,
        })
        .setOrigin(0.5);
    const paint = () => {
      const id = Save.apply(pickVenue);
      floor.setText(venueFloor(id));
      // uzun ad (ileride) sığmazsa yalnız kat numarası kalır
      name.setText(venueName(id));
      name.setVisible(name.width <= r.w - 14);
      floor.setPosition(-2, name.visible ? -10 : -2);
    };
    paint();
    b.add(name).setName('venueBtn');
    this.venueBtn = { box: r, text: () => [floor.text, name.text] };
    return b;
  }
  /** R21 Günün Vakası: tarihten plan → doğrudan Game (sabah, gündem kartı, kahraman cut-in'i yok). */
  startDaily() {
    if (this.leaving) return;
    this.leaving = true;
    Haptic.medium();
    const plan = dailyPlan(todayKey());
    Flow.send(this, { type: 'pickMode', mode: 'daily', persona: plan.persona, plan });
  }

  /** panodaki künyenin verisi: kilitlide koşul, gizli personada "???" */
  private infoOf(id: PersonaId, aday: boolean): PanelInfo {
    const sv = Save.data,
      P = PERSONA[id],
      locked = !isUnlocked(id, sv),
      hid = isHidden(id, sv),
      u = UNLOCK[id];
    return {
      id,
      name: hid ? HIDDEN : P.lakap,
      role: hid ? '' : aday ? SURVIVOR.text.aday.card.replace('{name}', roleLine(P)) : roleLine(P),
      quote: hid ? HIDDEN : locked ? motto(id) : introLine(id, sv.day, sv.runs),
      lock: locked
        ? {
            hint: unlockHint(id),
            frac: u && !u.hidden ? unlockGoal(id, sv).frac : null,
            prog: u && !u.hidden ? progress(id, sv) : null,
            col: HERO_COL[id],
          }
        : null,
    };
  }

  create(data?: { mode?: ModeId }) {
    uiCamera(this);
    this.leaving = false;
    this.stage = null;
    this.sheetProbe = { open: null, close: null };
    this.venueProbe = emptyVenueProbe();
    this.venueBtn = null;
    this.cameras.main.setBackgroundColor(KIT.desk);
    Funnel.mark('title');
    Audio.loadMusic(this); // efektler + müzik: açılış bittikten sonra yüklenir
    const menuMusic = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      menuMusic.remove();
      Audio.stopMusic();
    });
    const { width: W, height: H } = view(this),
      sa = insets(),
      LT = layout.current,
      touch = LT.input === 'touch',
      wide = LT.title.kind === 'split',
      sv = Save.data,
      ids = ORDER as PersonaId[],
      fresh = freshUnlocks(sv) as PersonaId[],
      // ADR 0022 ek A: Survivor Mülakat Günü açıkken aday etiketleri (Aday Dosyası, ADAY: …, İÇ İLAN); öteki modlar aynen
      aday = ivOn(location.search),
      head = aday ? SURVIVOR.text.aday.title.toLocaleUpperCase('tr') : OPENING.selectHead,
      // F5A mod menüsü açıkken sol üstte "Modlar" geri düğmesi (Esc)
      menu = menuOn(location.search);

    // sayaç ("ADAY DOSYASI · 1/11"): dikeyde geri düğmesi ile dişlinin arasında, yatayda panonun üstünde; kısa telefonda
    // figürün başı oraya geldiği için gizli
    const counter = this.add
      .text(0, 0, '', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: KIT.paper })
      .setOrigin(0.5)
      .setStroke(KIT.ink, 4)
      .setDepth(2);
    let showStart = (_locked: boolean) => {};
    const st = (this.stage = new StageSelect(this, {
      W,
      H,
      wide,
      touch,
      ids,
      start: startIndex(ids, lastPick(), (id) => isUnlocked(id, sv)),
      locked: (id) => !isUnlocked(id, sv),
      fresh,
      info: (id) => this.infoOf(id, aday),
      ride: (id) => rideCanvas(this, id),
      detail: () => this.details(),
      detailLabel: DETAIL_LABEL,
      notice: aday ? SURVIVOR.text.stamp : null,
      venue: aday && VENUES.length > 1 && (data?.mode ?? 'survivor') === 'survivor',
      blocked: () => this.leaving || this.formOpen || this.venueProbe.open || !!this.sheetProbe.open,
      picked: (p) => {
        this.persona = p.id;
        counter.setText(`${head} · ${p.i + 1}/${ids.length}`);
        showStart(p.locked);
      },
    }));
    const { start: S, venue: V, row: R, gear: G, panel: B } = st.place,
      back = backBoxOf(BACK_LABEL);

    // --- üst şerit ---
    if (menu)
      backButton(
        this,
        () => {
          if (!this.leaving) Flow.send(this, { type: 'menu' });
        },
        BACK_LABEL,
      );
    else
      this.add
        .text(back.x, back.y + 4, 'OF!İŞ', {
          fontFamily: FONT_PIX,
          fontSize: '24px',
          fontStyle: '700',
          color: KIT.yellow,
          stroke: KIT.ink,
          strokeThickness: 5,
        })
        .setOrigin(0, 0);
    counter
      .setPosition(
        Math.round((backRight(back) + (wide ? B.x + B.w : G.x)) / 2),
        back.y + back.h / 2 - (wide ? 0 : 1),
      )
      .setVisible(wide || st.place.head);
    this.children.bringToTop(counter);
    const gear = button(
      this,
      G.x + G.w / 2,
      G.y + G.h / 2,
      G.w,
      G.h,
      '',
      () => titleSettings(this, W, H, () => this.persona),
      false,
    );
    gear.setName('gearBtn').add(this.add.image(-1, -2, 'ic_gear'));
    // PC: "Tam ekranda oyna" (Cenk 2026-12-03) panonun sağında, yer varsa; F tuşu ve Ayarlar satırı her zaman (main.ts)
    const fx = B.x + B.w + 12;
    if (wide && !touch && canFullscreen() && R.x - fx > 360) {
      const label = isFullscreen() ? 'Pencerede oyna' : 'Tam ekranda oyna';
      button(this, fx + 82, R.y + R.h / 2, 164, R.h, label, () => toggleFullscreen(), 'dark').setName(
        'fullscreenBtn',
      );
      keyCap(this, fx + 172, R.y + R.h / 2 - 10, 'F', 20);
    }

    // --- başlat: kilitli karakterde yerine koyu düğme; dokununca koşul sallanır ---
    const full = V ? V.x + V.w - S.x : S.w,
      mk = (label: string, fn: () => void, main: true | 'dark', w = S.w) =>
        button(this, S.x + w / 2, S.y + S.h / 2, w, S.h, label, fn, main),
      btn = mk('MESAİYE BAŞLA', () => this.start(), true),
      lockBtn = mk(`🔒 ${OPENING.lockedBtn}`, () => this.stage?.nope(), 'dark', full),
      floorBtn = V && this.floorButton(V);
    (btn.list[1] as Phaser.GameObjects.Text).setFontSize(S.h >= 56 ? 20 : 18);
    showStart = (locked) => {
      btn.setVisible(!locked);
      lockBtn.setVisible(locked);
      floorBtn?.setVisible(!locked);
    };
    showStart(st.current.locked);

    // --- küçük düğmeler: [Vaka] | Özlük | Sicil ---
    const key = todayKey(),
      dr = dailyRow(sv, key),
      open = (screen: 'shop' | 'record') => () =>
        Flow.send(this, { type: 'open', screen, persona: this.persona }),
      vaka = () => {
        if (this.leaving || this.sheetProbe.open) return;
        const persona = dailyPlan(key).persona as PersonaId;
        dailySheet(this, { key, row: dr, persona }, () => this.startDaily(), this.sheetProbe);
      },
      cells: [string, string, () => void][] = [
        ...(dailyVisible(sv, location.search)
          ? ([['Vaka', 'takvim', vaka]] as [string, string, () => void][])
          : []),
        ['Özlük', 'kidem', open('shop')],
        ['Sicil', 'folder', open('record')],
      ],
      cg = wide ? 4 : 6,
      cw = (R.w - cg * (cells.length - 1)) / cells.length;
    cells.forEach(([label, icon, fn], i) => {
      const x = R.x + cw / 2 + i * (cw + cg),
        b = button(this, x, R.y + R.h / 2, cw, R.h, label, fn, 'dark', icon);
      if (label === 'Vaka') {
        b.setName('dailyRow');
        // bugünkü vaka oynanmadıysa kırmızı nokta (sayı yok)
        if (!dr.played) b.add(tag(this, Math.round(cw / 2) - 13, -Math.round(R.h / 2) - 3, 12, 12, KIT.red));
      }
      // R16: görülmemiş biten hedef sayısı Sicil düğmesinde kırmızı rozet (oyuncu nereye bakacağını bilir)
      if (label === 'Sicil' && goalsOn(location.search)) {
        if (syncGoals(sv, goalCtxOf(location.search)).length) Save.write();
        const n = unseenGoals(sv);
        if (n) badge(this, x + cw / 2 - 4, R.y + 2, n).setName('sicilBadge');
      }
    });
    if (wide && !touch && H - B.y - B.h >= 38 && keyHintsShown(Access.keyHints, 'menu', 0))
      keyHints(
        this,
        [
          [['←', '→'], 'Karakter'],
          [['Enter'], 'Mesaiye başla'],
        ],
        B.x,
        B.y + B.h + 10,
        'left',
      );

    if (fresh.length) {
      sv.seenUnlock.push(...fresh);
      Save.write();
      // gizli persona (Murat Bey): onaylı açılış bandı (choices.json v2.unlock)
      fresh.forEach((id, k) => {
        const ub = CHOICES.v2?.unlock?.[id];
        if (ub)
          this.time.delayedCall(1300 + k * 900, () =>
            this.unlockBand(ub.title, ub.line, W / 2, sa.top + H * 0.3),
          );
      });
    }
    if (aday)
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
}
