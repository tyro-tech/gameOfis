import Phaser from 'phaser';
import { onBack } from '../ui/keys';
import { DPR, uiK, uiCamera, view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import { makeScenes, type Frame, type SceneFn } from '../art/cutscenes.js';
import { heroCanvases } from '../art/hero-look';
import { storyScenes } from '../art/story-scenes';
import { commuteScenes, weather } from '../art/commute-scenes';
import { BOT, PH, PW, PrologReel, SIDE, TOP, hasProlog } from '../art/prolog-scenes';
import { PERSONA, TWISTS, type CutPanel, type PersonaId } from '../data';
import { choiceSay } from '../systems/choice-say';
import { cutQuote, cutText, midKeyOf } from '../systems/cuts';
import {
  CH as CHD,
  ChoiceClock,
  T as CH_T,
  choiceLines,
  hintOf,
  choicesOn,
  sceneDone,
  sceneOfMid,
  v2On,
  type ChoiceLines,
} from '../systems/choices';
import { applyChoice, bossOfMid, nextBoss, quietChoice } from '../systems/choices-fx';
import { ChoicePanel } from '../ui/choice-panel';
import { TapGuard } from '../ui/tap-guard';
import { Save } from '../systems/save';
import type { GameScene } from './GameScene';
import type { Choice, ChoiceScene } from '../data';
import { Crash } from '../systems/crash';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { Access } from '../ui/access';
import { RichText } from '../ui/rich-text';
import { DASH, advance, charCosts, hasMarkup, plain } from '../systems/markup';
import { Flow } from '../systems/flow-director';

/**
 * Ara sahne oynatıcı — prototipteki playCut/renderCutText/cutNext/cutEnd/drawCut.
 * Çizim kodu art/cutscenes.js (dondurulmuş prototipteki kopyadan ayrıldı, ADR 0011); burada aynı SP/FR biçimi sprite atlasından üretilir
 * ve 160×90 CanvasTexture'a her karede çizilir. Prolog sahneleri (art/prolog-scenes.ts kaydı) kendi dokusunda oynar:
 * yatay ekranda 288×162 güvenli kadraj, dikey telefonda ekranın üstünden yazıya kadar uzun kadraj (en çok 324×312);
 * kaydı olmayan sahne eski çizimiyle aynı kutuda büyür. Metin 24 ms'de 2 harf daktilo; dokununca tamamlanır, sonra ilerler.
 * Vurgulu satır (systems/markup.ts: {red} {shake} {fade}, satır sonu "—") `ui/rich-text.ts` ile çizilir: soluk parça
 * yavaş yazılır, kesilmede kısa duraklama + 1 px sarsıntı. İşaretsiz satır eski tek Text yolunda.
 */
export interface CutData {
  list: CutPanel[];
  persona: PersonaId;
  /** akşam sahnesi mi (prototipte bazı sahneler akşam sürümü çizer) */
  ev?: boolean;
  /** son panelin düğme yazısı */
  last?: string;
  /** bitince: başka sahneyi başlat ya da geri çağır */
  next?: { scene: string; data?: object };
  onDone?: () => void;
}

const CW = 160,
  CH = 90;
/** yeni sahnede güvenli kadrajın yanlarından kırpılabilecek pay (sanat pikseli): 360 pt ekranda da ×4 kalsın */
const BLEED = 9,
  /** dikey ekranda resmin altında yazı, noktalar ve düğmeye kalan yer (pt) */
  TEXT_H = 320,
  /** resmin son satırları panel zeminine erir */
  FADE = 12,
  /** hazır olmayan sahnede kapak kapalı bekler, sonra bu sürede (sn) açılır; kare başına üretim bütçesi (ms) */
  LID = 0.24,
  WARM_MS = 24,
  /** yeni sahne en çok saniyede bu kadar çizilir (piksel animasyonu; telefonda pil) */
  FPS = 30;
/** dokunuş/tuş ilerlemesinde en kısa ara (ms): bir dokunuş bir ilerleme (D1) */
export const TAP_GAP = 180;

export class CutScene extends Phaser.Scene {
  private d!: CutData;
  private i = 0;
  private t = 0;
  private SC!: Record<string, SceneFn>;
  private tex!: Phaser.Textures.CanvasTexture;
  /** yeni prolog sahneleri: kendi dokusu ve görüntüsü; listede yoksa kurulmaz */
  private reel?: PrologReel;
  private wide?: { tex: Phaser.Textures.CanvasTexture; im: ImageData; img: Phaser.GameObjects.Image };
  private img!: Phaser.GameObjects.Image;
  private drawn = -1;
  /** sahne kapak kapalıyken üretiliyor mu, kapak açılıyor mu */
  private wait = false;
  private lid = false;
  /** tuvalde şu an kapalı kapak var */
  private closed = false;
  private fade = 0;
  /** gövde ve alıntı yazı boyları (sığmazsa ikincisi), ilerleme noktalarının yeri */
  private sizes = ['17px', '15px'];
  private dotsX = 0;
  private dotsY = 0;
  /** gövde + alıntının inebileceği son satır */
  private textEnd = 0;
  private meta!: Phaser.GameObjects.Text;
  private body!: Phaser.GameObjects.Text;
  private dots!: Phaser.GameObjects.Graphics;
  private nextBtn!: Phaser.GameObjects.Container;
  /** alıntı bloğu: gövdenin altında, sol kenarda renkli çizgi, eğik (anlatıcı etiketi yok) */
  private quote!: Phaser.GameObjects.Text;
  private qbar!: Phaser.GameObjects.Graphics;
  private fullQ = '';
  private typedQ = 0;
  private full = '';
  private typed = 0;
  private typing = false;
  private typeAcc = 0;
  private finished = false;
  /** vurgulu gövde/alıntı (yalnız işaretli satırda; yoksa düz Text) */
  private rb?: RichText;
  private rq?: RichText;
  /** karakter başına daktilo maliyeti (ms); düz yazıda 24 ms'de 2 harf */
  private costB: number[] = [];
  private costQ: number[] = [];
  /** gerçek zaman (ms; seçim saati) */
  private clk = 0;
  /** son kabul edilen dokunuş/tuş ilerlemesi (clk; TAP_GAP) */
  private tapAt = -Infinity;
  /** dokunuş koruması (B2): resim, Devam, Geç ve seçim düğmeleri yalnız üstünde başlayan basışla, açılış kilidinden sonra */
  private guard!: TapGuard;
  /** diyalog seçimi (Kart T10): yalnız seçim sahnesi olan gün içi ara sahnede, özellik açıkken */
  private chc?: {
    scene: ChoiceScene;
    mid: string;
    game: GameScene;
    lines: ChoiceLines;
    clock: ChoiceClock;
    ui: ChoicePanel;
    /** açılış (seçim) panelinin sırası */
    at: number;
    /** Lafı kes basıldı: bu ana kadar yarım satır "—" ile durur, sonra sonuç */
    hold?: number;
  };

  constructor() {
    super('Cut');
  }
  init(d: CutData) {
    this.d = d;
    this.i = 0;
    this.t = 0;
    this.finished = false;
    this.clk = 0;
    this.tapAt = -Infinity;
    this.chc = undefined;
    this.reel = undefined;
    this.wide = undefined;
    this.rb = this.rq = undefined; // önceki oturumun nesneleri sahneyle yok edildi
  }

  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const { width: W, height: H } = view(this);
    const env = atlasEnv(this, this.d.persona);
    this.SC = { ...makeScenes(env), ...commuteScenes(env), ...storyScenes(env) };
    this.tex = (
      this.textures.exists('cutCanvas')
        ? this.textures.get('cutCanvas')
        : this.textures.createCanvas('cutCanvas', CW, CH)
    ) as Phaser.Textures.CanvasTexture;
    const bg = this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.97).setOrigin(0).setInteractive();
    this.guard = new TapGuard(this, () => this.clk);
    // D1: konuşma ekranın her yerine dokununca ilerler (yazı alanı dahil); düğmeler üstte, kendi dokunuşlarını alır
    this.guard.add(bg, () => this.tap());
    // ölçek cihaz pikselinde tam sayı (keskin), CSS'te kesirli olabilir: iPhone'da ×7/3 (eskiden ×2, panel ekranın
    // yarısındaydı; denetim 2026-11-30). Yazıya yer kalsın diye yükseklik %40 ile sınırlı.
    const K = uiK(),
      sa = insets(),
      wide = this.d.list.some((c) => hasProlog(c.sc, this.d.persona)),
      // yatay ekranda (PC) resim büyük, altı sıkı: küçük yazı, geniş sütun, alçak düğme
      land = wide && W > H,
      small = land && K / DPR >= 1.5,
      // PC'de yazı resmin altında solda, saat + noktalar + Devam sağda: resme bir kademe büyüme payı kalır. Seçim
      // paneli alttan üç düğme dizer; o listede eski dikey dizilim durur.
      row = land && !this.choiceScene(),
      low = row ? 118 : small ? 200 : 225,
      // yeni düzen (288×162): genişliği dolduran en büyük tam sayı; yatay ekranda yazı ve düğmeye kalan yere göre
      k2 = Math.max(
        1,
        Math.floor(
          Math.min((W * K) / (PW - BLEED * 2), ((H - sa.bottom - (land ? sa.top + low : TEXT_H)) * K) / PH),
        ),
      ),
      // dikey: resim ekranın üst kenarından yazıya iner; sığmayan satırlar üstten ve alttan orantılı kısalır
      extra = land
        ? 0
        : Math.max(0, Math.min(TOP + BOT, Math.floor(((H - sa.bottom - TEXT_H) * K) / k2) - PH)),
      padT = Math.round((extra * TOP) / (TOP + BOT)),
      side = land ? 0 : Math.min(SIDE, Math.max(0, Math.ceil(((W * K) / k2 - PW) / 2))),
      tall = PH + extra,
      sc =
        Math.max(
          1,
          Math.floor(
            wide
              ? Math.min(((W - 4) * K) / CW, (tall * k2 + K * 4) / CH)
              : Math.min(((W - 12) * K) / CW, (H * 0.4 * K) / CH),
          ),
        ) / K,
      picH = wide ? Math.max(CH * sc, (tall * k2) / K) : CH * sc,
      // resim + yazı bloğu (~150 px yazı payı) düğmenin üstündeki alanda dikeyde ortalanır (denetim: altta ~400 px boşluk)
      top =
        wide && !land
          ? 0
          : sa.top +
            (land
              ? Math.max(row ? 4 : 8, (H - sa.top - sa.bottom - picH - low) / 2 + (row ? 4 : 8))
              : Math.max(40, (H - sa.top - sa.bottom - 130 - (picH + 150)) / 2));
    this.dotsY = H - sa.bottom - (land ? 62 : 112);
    this.dotsX = W / 2;
    const img = (this.img = this.add
      .image(W / 2, Math.round((top + (picH - CH * sc) / 2) * K) / K, 'cutCanvas')
      .setOrigin(0.5, 0)
      .setScale(sc)
      .setInteractive({ useHandCursor: true }));
    if (wide) {
      const reel = (this.reel = new PrologReel(this.d.persona));
      reel.frame(padT, extra - padT, side);
      const { w, h } = reel.size;
      if (this.textures.exists('cutWide')) this.textures.remove('cutWide'); // ekran döndüyse boyu değişmiştir
      const tex = this.textures.createCanvas('cutWide', w, h)!,
        // sol kenar tam cihaz pikselinde: kesirli yerde komşu pikseller karışır
        x = Math.round((W * K - w * k2) / 2) / K,
        im2 = this.add
          .image(x, Math.round(top * K) / K, 'cutWide')
          .setOrigin(0)
          .setScale(k2 / K)
          .setInteractive({ useHandCursor: true });
      this.guard.add(im2, () => this.tap());
      this.wide = { tex, im: tex.getContext().createImageData(w, h), img: im2 };
      this.fade = land ? 0 : FADE;
      // kareler (~10 MB) yalnız ara sahne açıkken durur
      this.events.once('shutdown', () => (this.reel = this.wide = undefined));
    }
    this.guard.add(img, () => this.tap());
    // yazı sütunu resimden bağımsız: küçük ekranda resim küçülse de satırlar dar kalmasın
    // PC satırı resimle aynı hizada: solda yazı, sağda sütun
    const tw = Math.min(Math.max((PW * k2) / K, small ? 560 : 900), W - 32),
      col = Math.min(190, tw * 0.3),
      bw = row ? tw - col - 24 : Math.min(land ? 560 : 420, W - 32),
      left = row ? (W - tw) / 2 : W / 2 - bw / 2,
      right = W / 2 + tw / 2 - col / 2,
      y0 = top + picH + (land ? 6 : 14),
      y1 = row ? y0 : y0 + (land ? 20 : 26);
    // PC: satır genişse 16 px, dar resimde (1440×900) 14; arayüz ölçeği 2 olduğundan ekranda 28–32 px
    this.sizes = !land ? ['17px', '15px'] : small && tw < 700 ? ['14px', '13px', '12px'] : ['16px', '15px'];
    this.meta = this.add.text(left, y0, '', { fontFamily: FONT_PIX, fontSize: '16px', color: COL.postit });
    if (row) {
      this.meta.setPosition(right, y0 + 2).setOrigin(0.5, 0);
      this.meta.setAlign('center').setWordWrapWidth(col);
      this.textEnd = H - sa.bottom - 4;
      this.dotsX = right;
      this.dotsY = H - sa.bottom - 56;
    } else this.textEnd = this.dotsY - 14;
    // okunabilirlik (Cenk): gövde 17 px, geniş satır aralığı; alıntı düz (eğik değil) ve kalın
    this.body = this.add.text(left, y1, '', {
      fontFamily: FONT_BODY,
      fontSize: Access.fs(17),
      color: COL.ink,
      lineSpacing: land ? 3 : 6,
      wordWrap: { width: bw },
    });
    this.qbar = this.add.graphics();
    this.quote = this.add.text(left + 14, y1, '', {
      fontFamily: FONT_BODY,
      fontSize: Access.fs(17),
      fontStyle: '800',
      color: '#ffd98a',
      lineSpacing: land ? 3 : 6,
      wordWrap: { width: bw - 14 },
    });
    this.dots = this.add.graphics();
    this.nextBtn = button(
      this,
      row ? right : W / 2,
      H - (row ? 26 : land ? 32 : 70) - sa.bottom,
      row ? col : Math.min(380, W - 32),
      land ? 40 : 50,
      'Devam',
      () => this.tap(),
      true,
      undefined,
      this.guard,
    );
    // resmin üstünde de okunsun: koyu, yarı saydam zemin (yatay ekranda resmin dışında)
    if (wide && !land)
      this.add
        .graphics()
        .fillStyle(0x0e0c16, 0.72)
        .fillRoundedRect(W - 72, 8 + sa.top, 64, 32, 10);
    const skip = this.add
      .text(W - 16, 14 + sa.top, 'Geç ›', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: wide && !land ? '#f4efff' : '#b9b3d0',
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    this.guard.add(skip, () => this.end());
    onBack(this, () => this.end()); // PC: Esc ile geç
    this.setupChoice();
    this.showPanel();
  }

  /** Düz Text'in yerine aynı stil ve sarma genişliğinde vurgulu yazı. */
  private rich(t: Phaser.GameObjects.Text) {
    const st = t.style,
      r = new RichText(
        this,
        t.x,
        t.y,
        {
          fontFamily: st.fontFamily,
          fontSize: st.fontSize,
          fontStyle: st.fontStyle,
          color: st.color as string,
          lineSpacing: t.lineSpacing,
        },
        t.style.wordWrapWidth ?? Infinity,
      );
    return r; // sahne kapanınca Phaser görüntü listesiyle birlikte yok eder
  }

  private panel() {
    return this.d.list[this.i];
  }

  private showPanel() {
    const c = this.panel();
    this.t = 0;
    this.drawn = -1;
    const isWide = !!this.wide && hasProlog(c.sc, this.d.persona);
    this.wait = isWide && !this.reel!.ready(c.sc, this.opts(c));
    this.lid = this.wait;
    this.wide?.img.setVisible(isWide);
    this.img.setVisible(!isWide);
    this.meta.setText(c.meta);
    this.full = cutText(c, this.d.persona);
    this.fullQ = cutQuote(c, this.d.persona);
    this.typed = 0;
    this.typedQ = 0;
    this.typing = true;
    this.typeAcc = 0;
    // vurgulu satır: düz Text gizlenir, yerine parça parça RichText (aynı stil, aynı sarma genişliği)
    this.rb?.destroy();
    this.rq?.destroy();
    this.rb = hasMarkup(this.full) ? this.rich(this.body) : undefined;
    this.rq = hasMarkup(this.fullQ) ? this.rich(this.quote) : undefined;
    this.body.setVisible(!this.rb);
    this.quote.setVisible(!this.rq);
    // alıntının yeri gövdenin son yüksekliğine göre (bir kez ölç); düğmenin üstüne sığmazsa yazı bir kademe küçülür
    const limit = this.chc && !this.chc.clock.done ? this.chc.ui.top - 12 : this.textEnd;
    let qy = 0,
      qh = 0;
    for (const size of this.sizes) {
      this.body.setFontSize(size);
      this.quote.setFontSize(size);
      this.body.setText(this.full);
      this.rb?.setFontSize(size).setText(this.full);
      qy =
        this.body.y +
        (this.full ? (this.rb?.height ?? this.body.height) + (this.sizes[0] === '17px' ? 14 : 7) : 0);
      this.quote.setText(this.fullQ).setY(qy);
      this.rq?.setFontSize(size).setText(this.fullQ).setPosition(this.quote.x, qy);
      qh = this.fullQ ? (this.rq?.height ?? this.quote.height) : 0;
      if (qy + qh <= limit) break;
    }
    this.body.setText('');
    this.quote.setText('');
    this.costB = this.rb ? charCosts(this.rb.parsed, 12) : pairCosts(this.full.length);
    this.costQ = this.rq ? charCosts(this.rq.parsed, 12) : pairCosts(this.fullQ.length);
    this.rb?.reveal(0);
    this.rq?.reveal(0);
    this.qbar.clear();
    if (this.fullQ) this.qbar.fillStyle(0xffd84d, 1).fillRect(this.body.x, qy + 2, 4, qh - 4);
    this.qbar.setAlpha(0);
    const lastLabel = this.d.last ?? (this.d.ev ? 'Yarına' : 'Kartını bas');
    (
      this.nextBtn.list.find((o) => o instanceof Phaser.GameObjects.Text) as
        Phaser.GameObjects.Text | undefined
    )?.setText(c.btn ?? (this.i === this.d.list.length - 1 ? lastLabel : 'Devam')); // F4E: panelin kendi düğmesi
    const n = this.d.list.length,
      gap = 12;
    this.dots.clear();
    for (let j = 0; j < n; j++)
      this.dots
        .fillStyle(j <= this.i ? 0xffd84d : 0x4a4560, 1)
        .fillCircle(this.dotsX - ((n - 1) * gap) / 2 + j * gap, this.dotsY, 3);
    const ch = this.chc;
    if (ch && !ch.clock.done) {
      // seçim saati yalnız açılış (seçim) panelinde başlar (B1): önceki anlatıcı panelleri saati kurmaz
      const open = this.i === ch.at;
      if (open) ch.clock.open(this.clk);
      // seçim panelinde noktalar ve Devam yok; A/B satır bitince belirir
      this.nextBtn.setVisible(!open);
      this.dots.setVisible(!open);
    } else {
      this.nextBtn.setVisible(true);
      this.dots.setVisible(true);
    }
  }

  /** Bu listeye bugün eklenecek seçim sahnesi; yoksa null (yerleşim de buna bakar). */
  private choiceScene() {
    const key = midKeyOf(this.d.list);
    if (!key || !this.scene.isActive('Game')) return null;
    const g = this.scene.get('Game') as GameScene;
    if (g.manual || g.tutorial || !choicesOn(typeof location !== 'undefined' ? location.search : ''))
      return null;
    const sc = sceneOfMid(key, Save.dayIdx());
    return !sc || sceneDone(Save.data.secim, sc) ? null : { key, g, sc };
  }
  /**
   * Diyalog seçimi kur: liste bir seçim sahnesiyse (systems/choices.ts sceneOfMid), özellik açıksa (onay ya da
   * `?choices`), gerçek mesaide ve bugün bu sahne seçilmediyse sona açılış paneli eklenir. Ara sahneler kapalıyken
   * bu sahne hiç açılmaz: nötr.
   */
  private setupChoice() {
    const found = this.choiceScene();
    if (!found) return;
    const { key, g, sc } = found;
    const bt = bossOfMid(key),
      fb = nextBoss(g)?.type,
      // Hikâye: açılış/etiket/tepki havuzdan (ADR 0021 A3); kimlik ve fx aynı
      lines = choiceSay(choiceLines(sc, bt, fb), sc, bt, g.persona, g.cfg.mode, !!hintOf(sc, fb)),
      last = this.d.list[this.d.list.length - 1];
    this.d = { ...this.d, list: [...this.d.list, { sc: last.sc, meta: last.meta, t: lines.open }] };
    this.chc = {
      scene: sc,
      mid: key,
      game: g,
      lines,
      clock: new ChoiceClock(),
      ui: new ChoicePanel(this, lines, (ch) => this.choose(ch), this.guard),
      at: this.d.list.length - 1,
    };
    // Space/Enter seçim yapmaz, yalnız konuşmayı hızlandırır (seçim panelinde Devam gizli)
    const kb = this.input.keyboard;
    if (kb) {
      const h = (e: KeyboardEvent) => {
        if (!e.repeat && this.chc && this.i === this.chc.at && this.typing && this.chc.hold == null)
          this.tap();
      };
      kb.on('keydown-ENTER', h);
      kb.on('keydown-SPACE', h);
      this.events.once('shutdown', () => {
        kb.off('keydown-ENTER', h);
        kb.off('keydown-SPACE', h);
      });
    }
  }

  /**
   * Düğme / tuş: Lafı kes yalnız açılış panelinde, satır yazılırken (300 ms sonra; B1: anlatıcı panelinde değil),
   * A/B kilit ve süre içinde.
   */
  private choose(ch: Choice) {
    const c = this.chc;
    if (!c || c.clock.done || c.hold != null) return;
    if (ch === 'cut') {
      if (this.i !== c.at || !c.clock.canCut(this.clk, this.typing)) return;
      // satır o harfte "—" ile kalır (düz yazıyla), kısa bekleme, sonra sonuç
      this.typing = false;
      const inQ = this.typed >= this.costB.length && this.fullQ.length > 0,
        cutAt = (s: string, n: number) => plain(s).slice(0, n).trimEnd() + DASH;
      if (inQ) {
        this.rq?.destroy();
        this.rq = undefined;
        this.quote.setVisible(true).setText(cutAt(this.fullQ, this.typedQ));
      } else {
        this.rb?.destroy();
        this.rb = undefined;
        this.body.setVisible(true).setText(cutAt(this.full, this.typed));
        this.quote.setText('');
        this.qbar.setAlpha(0);
      }
      this.nextBtn.setVisible(false);
      c.ui.showCut(false);
      c.hold = this.clk + CH_T.cutHoldMs;
      return;
    }
    // Faz E: Dinle de düğme; kapalıyken Dinle yalnız süre dolunca
    if ((ch === 'listen' && !c.ui.listen) || !c.clock.canPick(this.clk)) return;
    this.resolve(ch);
  }

  /**
   * Sonuç (bir kez): etkiyi uygula, tepki panelini göster ("Mesaiye dön"). `none` (Faz E): süre doldu, nötr: etki ve
   * ilişki yok, panelde "Cevap vermedin.".
   */
  private resolve(ch: Choice | 'none') {
    const c = this.chc;
    if (!c || !c.clock.take(ch)) return;
    c.hold = undefined;
    c.ui.hide();
    if (ch === 'none') quietChoice(c.game, c.scene);
    else applyChoice(c.game, c.scene, ch, c.mid);
    const cur = this.panel(),
      t = ch === 'none' ? (CHD.v2?.timeout ?? '') : c.lines.react[ch];
    this.d = {
      ...this.d,
      list: [...this.d.list.slice(0, this.i + 1), { sc: cur.sc, meta: cur.meta, t }],
    };
    this.i++;
    this.showPanel();
  }

  /** Her kare: Lafı kes görünürlüğü, satır bitince A/B + süre çubuğu, süre dolunca Dinle. */
  private tickChoice() {
    const c = this.chc;
    if (!c || c.clock.done) return;
    const now = this.clk;
    if (c.hold != null) {
      if (now >= c.hold) this.resolve('cut');
      return;
    }
    const open = this.i === c.at;
    c.ui.showCut(open && c.clock.canCut(now, this.typing));
    if (open && !this.typing) {
      c.clock.lineDone(now);
      c.ui.showAnswers(true);
      c.ui.drawBar(c.clock.bar(now), c.clock.left(now), now);
      if (c.clock.expired(now)) this.resolve(v2On() ? 'none' : 'listen'); // Faz E: süre dolunca otomatik seçim yok
    } else c.ui.drawBar(-1, 0, now);
  }

  /**
   * Dokunuş / Enter / Space ile ilerleme (D1): tek girdi = tek ilerleme. TAP_GAP ms içindeki ikinci girdi (çift
   * dokunuş, aynı anda iki dinleyici) yok sayılır: yazıyı tamamlayan dokunuş paneli de atlamasın.
   */
  private tap() {
    if (this.clk - this.tapAt < TAP_GAP) return;
    this.tapAt = this.clk;
    this.next();
  }

  /** Daktilo sürüyorsa metni tamamla; değilse sonraki panel; sonuncuysa bitir. */
  next() {
    const c = this.chc;
    if (c && !c.clock.done && (c.hold != null || (this.i === c.at && !this.typing))) return; // seçim yapmaz
    if (this.typing) {
      this.typing = false;
      this.typed = this.costB.length;
      this.typedQ = this.costQ.length;
      this.body.setText(this.full);
      this.quote.setText(this.fullQ);
      this.rb?.reveal(Infinity);
      this.rq?.reveal(Infinity);
      this.qbar.setAlpha(1);
      return;
    }
    this.i++;
    if (this.i >= this.d.list.length) this.end();
    else this.showPanel();
  }

  end() {
    if (this.finished) return;
    this.finished = true;
    // Lafı kes basıldıktan sonra geçildi: bedel/ödül yine işler (geçmek yalnız seçimden önce nötr)
    const c = this.chc;
    if (c && c.hold != null && c.clock.take('cut')) applyChoice(c.game, c.scene, 'cut', c.mid);
    const { next, onDone } = this.d;
    if (next) Flow.send(this, { type: 'step', next });
    else {
      this.scene.stop();
      onDone?.();
    }
  }

  update(_: number, ms: number) {
    if (Crash.test) return this.frame(ms);
    try {
      this.frame(ms);
    } catch (err) {
      // bozuk panel ara sahneyi kilitlemesin: kaydet ve sahneyi bitir (onDone → oyun sürer)
      Crash.report(err, 'Cut.update');
      this.end();
    }
  }
  private frame(ms: number) {
    const dt = Math.min(0.05, ms / 1000);
    this.t += dt;
    this.clk += ms;
    if (this.typing) {
      this.typeAcc += ms;
      // önce gövde, sonra (kısa bir duraksamayla) alıntı
      const b0 = this.typed,
        q0 = this.typedQ;
      ({ typed: this.typed, acc: this.typeAcc } = advance(this.costB, this.typed, this.typeAcc));
      if (this.typed >= this.costB.length && (this.typedQ || this.typeAcc >= 260))
        ({ typed: this.typedQ, acc: this.typeAcc } = advance(this.costQ, this.typedQ, this.typeAcc));
      // satır sonu "—": daktilo yarıda kesilmiş gibi kısa sarsıntı (duraklama maliyette)
      if (this.rb?.parsed.cuts.some((c) => c >= b0 && c < this.typed)) this.rb.jolt();
      if (this.rq?.parsed.cuts.some((c) => c >= q0 && c < this.typedQ)) this.rq.jolt();
      if (this.rb) this.rb.reveal(this.typed);
      else this.body.setText(this.full.slice(0, this.typed));
      if (this.typedQ > 0) {
        this.qbar.setAlpha(1);
        if (this.rq) this.rq.reveal(this.typedQ);
        else this.quote.setText(this.fullQ.slice(0, this.typedQ));
      }
      if (this.typed >= this.costB.length && this.typedQ >= this.costQ.length) this.typing = false;
    }
    this.rb?.tick(dt);
    this.rq?.tick(dt);
    this.tickChoice();
    const c = this.panel();
    if (!c) return;
    if (this.wait) this.prepare(c);
    this.drawPanel(c, this.t, this.wait ? 1 : this.lid && this.t < LID ? 1 - this.t / LID : 0);
  }

  /**
   * Sahnenin ilk karesi hazır değil: kapak kapalı, sahne saati durur, parçalar kare başına küçük bir bütçeyle üretilir
   * (takılma yerine kısa karanlık). Yazı bu arada akar.
   */
  private prepare(c: CutPanel) {
    const o = this.opts(c),
      a = performance.now();
    this.t = 0;
    do {
      if (this.reel!.ready(c.sc, o)) {
        this.wait = false;
        return;
      }
      this.reel!.warm([{ sc: c.sc, o }]);
    } while (performance.now() - a < WARM_MS);
  }

  /** Panelin sahne seçenekleri. */
  private opts(c: CutPanel) {
    return {
      ev: this.d.ev,
      alarm: c.alarm,
      // sahnedeki saat panelin saatidir (aynı asansör 15:59'da da 17:45'te de durur)
      clk: c.clk ?? /^\d\d:\d\d/.exec(c.meta)?.[0],
      walk: c.walk,
      wx: c.wx,
      calm: Access.calm,
      // twist kimliği: çay ocağında otomat (`murat`) yalnız bununla bilinir
      id: c.sc === 'cay' ? TWISTS.find((w) => w.t === c.t)?.id : undefined,
    };
  }

  /** Sahneyi kendi tuvaline çiz (testler de çağırır); `shut` göz kapağı (1 = henüz hazır değil). Döner: doku anahtarı. */
  drawPanel(c: CutPanel, t: number, shut = 0): string {
    if (this.wide && this.reel && hasProlog(c.sc, this.d.persona)) {
      // boş zamanda eksik kareler: önce bu panel, sonra gelecekler (panel açılırken takılma olmasın)
      // panelin ilk karesi yalnız kendi parçalarını üretir, ısıtma ondan sonra başlar
      if (this.drawn >= 0 && !this.wait)
        this.reel.warm(this.d.list.slice(this.i).map((p) => ({ sc: p.sc, o: this.opts(p) })));
      const lid = shut >= 1,
        fresh = this.drawn >= 0 && t >= this.drawn && t - this.drawn < 1 / FPS - 0.004;
      if (fresh && lid === this.closed) return 'cutWide';
      this.drawn = t;
      this.closed = lid;
      const { tex, im } = this.wide,
        px = new Uint32Array(im.data.buffer);
      if (lid) px.fill(0xff160c0e);
      else this.reel.draw(c.sc, t, this.opts(c), px, shut, this.fade);
      tex.getContext().putImageData(im, 0, 0);
      tex.refresh();
      return 'cutWide';
    }
    const g = this.tex.getContext();
    g.imageSmoothingEnabled = false;
    g.save();
    g.clearRect(0, 0, CW, CH);
    this.SC[c.sc](g, t, this.opts(c));
    weather(g, t, c.wx);
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(0, 0, CW, 3);
    g.fillRect(0, 87, CW, 3);
    this.tex.refresh();
    return 'cutCanvas';
  }
}

/** Düz yazı daktilosu: 24 ms'de 2 harf (ilk harf 24 ms, ikincisi onunla birlikte). */
function pairCosts(n: number) {
  return Array.from({ length: n }, (_, i) => (i % 2 ? 0 : 24));
}

/** Prototipteki SP/FR biçimi ({n, k} tuvalleri) sprite atlasından, tembel ve önbellekli. */
export function atlasEnv(scene: Phaser.Scene, persona: PersonaId) {
  const tex = scene.textures.get('sp'),
    src = tex.getSourceImage() as HTMLImageElement;
  const canvases = new Map<string, Frame>();
  const frame = (name: string): Frame => {
    let f = canvases.get(name);
    if (f) return f;
    const fr = tex.get(name),
      n = document.createElement('canvas');
    n.width = fr.cutWidth;
    n.height = fr.cutHeight;
    n.getContext('2d')!.drawImage(
      src,
      fr.cutX,
      fr.cutY,
      fr.cutWidth,
      fr.cutHeight,
      0,
      0,
      fr.cutWidth,
      fr.cutHeight,
    );
    let k: HTMLCanvasElement | null = null;
    f = {
      n,
      get k() {
        if (!k) {
          k = document.createElement('canvas');
          k.width = n.width;
          k.height = n.height;
          const x = k.getContext('2d')!;
          x.drawImage(n, 0, 0);
          x.globalCompositeOperation = 'source-in';
          x.fillStyle = '#08060c';
          x.fillRect(0, 0, k.width, k.height);
        }
        return k;
      },
    };
    canvases.set(name, f);
    return f;
  };
  const list = (prefix: string) => {
    const out: Frame[] = [];
    for (let i = 0; tex.has(`${prefix}_${i}`); i++) out.push(frame(`${prefix}_${i}`));
    return out;
  };
  const cache = new Map<string, Frame[]>();
  const get = (prefix: string) => {
    let l = cache.get(prefix);
    if (!l) cache.set(prefix, (l = list(prefix)));
    return l;
  };
  const SP = new Proxy({} as Record<string, Frame[]>, { get: (_, k: string) => get(k) });
  const FR = new Proxy({} as Record<string, Record<string, Frame[]>>, {
    get: (_, ch: string) =>
      new Proxy({} as Record<string, Frame[]>, { get: (__, an: string) => get(`${ch}_${an}`) }),
  });
  const spr = PERSONA[persona].spr;
  const npcFr = (who: string, an: string, t: number, dt = 0.1) => {
    const v2 = heroCanvases(scene, who, an);
    if (v2) return v2[Math.floor(t / dt) % v2.length];
    const fr = get(`${who}_${an}`);
    return fr[Math.floor(t / dt) % fr.length].n;
  };
  return {
    SP,
    FR,
    persona,
    personaFr: (an: string, t: number, dt = 0.1) => npcFr(spr, an, t, dt),
    npcFr,
  };
}
