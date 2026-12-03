import Phaser from 'phaser';
import { uiK, uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { uiInsets as insets } from '../platform/screen';
import { OPENING, type PersonaId } from '../data';
import {
  BOLT_H,
  BOLT_W,
  OP_FLASH,
  OP_LAYERS,
  OP_FIG_H,
  OP_FIG_W,
  OP_RD,
  drawOpening,
  openingPalette,
  type OpLayer,
  type OpeningMaps,
} from '../art/opening';
import {
  LOGO_H,
  LOGO_W,
  boltTexture,
  openingLogo,
  openingPinar,
  paintMap,
  readerArrow,
  readerSprite,
  steamFrames,
} from '../ui/openingArt';
import { heroBust } from '../ui/heroArt';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { Funnel, type ScanMode } from '../systems/funnel';
import {
  AUTO_ADVANCE,
  FlashGate,
  OPEN,
  badgeLines,
  brochureAt,
  cardZoneTop,
  continueLabel,
  coverFit,
  dragProgress,
  idleAction,
  maskLine,
  maskPlan,
  tapAction,
  type MaskPlan,
} from '../systems/opening-flow';
import { COL, FONT_BODY, FONT_PIX } from '../ui/theme';
import { onConfirm } from '../ui/keys';
import { Access } from '../ui/access';
import { addRain } from '../ui/rain';
import { isUnlocked } from '../systems/unlocks';

const OUTLINE = '#15171c';
const SLATE = 0x22262e;
const TICK = 30;
/** yaka kartı (CSS px); vuruş alanı her yönde +10 (≥ 96×64) */
export const CARD_W = 168,
  CARD_H = 88;
type State = 'intro' | 'wait' | 'scan' | 'mask' | 'leave';

/**
 * Kapak / açılış (Cenk 2026-12-02; sanat Hale: art/opening.ts + ui/openingArt.ts; akış kuralları systems/opening-flow.ts).
 * Vitrin: güneşli plazalar arasında park, Pınar bankta; fazla parlak broşür (gök, kule, latte buharı), üstte broşür
 * satırları, altta duyuru bandı. Yaka kartı alt-ortada (başparmak bölgesi); kartı bankın sağındaki plaza girişi turnikesine sürükle (≥ %70 yaklaşınca okunur, erken bırakınca
 * yaylanıp döner; 4 sn hareketsizlikte ipucu). PC: fare sürükleme, Enter/Space.
 * Okutma anı aynı karede: turnike LED'i yeşil, kol iner, Haptic.heavy, şimşek; sonra aynı parkta 3 adımda gri palet, yağmur, maske
 * satırı + "Devam için dokun" → dokunuş/Enter → Title (yağmursuz).
 * İlk açılış tam (3. sn'den sonra karta değil boşluğa dokunmak atlar), sonrakiler kısa (dokunuş kartı hemen okutur).
 * Cenk 2026-12-02: kendiliğinden geçiş yok (`AUTO_ADVANCE`, data/opening.json `autoAdvance: false`): kart kendisi
 * okunmaz (kısa açılışta da), maske satırından sonra dokunuş beklenir. `true` yapınca eski akış (8 sn'de okut, satırdan
 * sonra kendiliğinden geç) geri gelir.
 * "Gördüm" bayrağı `Save.data.seenOpening`; Ayarlar → "Açılışı yeniden izle" (`replay`). Ölçüm `systems/funnel.ts`.
 * Ses dosyaları burada yüklenmez (Title'da): açılış decode beklemez.
 */
export class CoverScene extends Phaser.Scene {
  private st: State = 'intro';
  private t0 = 0;
  private short = false;
  private calm = false;
  private replay = false;
  private k = 1;
  private ox = 0;
  private card!: Phaser.GameObjects.Container;
  private home = { x: 0, y: 0 };
  private reader = { x: 0, y: 0 };
  private readerImg?: Phaser.GameObjects.Image;
  /** ipucu gösterildi (4 sn hareketsizlik ya da erken bırakma) */
  private hinted = false;
  /** maske satırından sonra "Devam için dokun" göründü: dokunuş/Enter Personel Dosyası'na geçirir */
  private ready = false;
  constructor() {
    super('Cover');
  }

  /** önizleme kareleri (tools/opening-shots.mjs): o anda sahne durur ('card' | 'flash' | 'line') */
  private get hold() {
    return (window as unknown as { __coverHold?: string }).__coverHold;
  }
  /** sanat pikseli → CSS */
  private X(x: number) {
    return this.ox + (x * this.k) / uiK();
  }
  private Y(y: number) {
    return (y * this.k) / uiK();
  }

  /** test kancası (game/tests/opening.mjs, tools/opening-shots.mjs): kart, okuyucu, durum (CSS px) */
  probe() {
    return {
      st: this.st,
      short: this.short,
      ms: this.game.loop.time - this.t0,
      hinted: this.hinted,
      ready: this.ready,
      card: { x: this.card?.x, y: this.card?.y },
      home: { ...this.home },
      reader: { ...this.reader },
      led: this.readerImg?.texture.key,
    };
  }

  create(data?: { replay?: boolean }) {
    uiCamera(this);
    const { width: W, height: H } = view(this),
      sa = insets(),
      cx = W / 2;
    this.st = 'intro';
    this.hinted = false;
    this.ready = false;
    this.replay = !!data?.replay;
    this.short = !!Save.data.seenOpening && !this.replay;
    this.calm =
      !Access.shake ||
      (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!this.replay) {
      Funnel.mark('cover');
      Funnel.short(this.short);
    }
    this.cameras.main.setBackgroundColor(SLATE);
    const handlers: [string, (...a: never[]) => void][] = [];
    const on = (ev: string, fn: (...a: never[]) => void) => {
      this.events.on(ev, fn);
      handlers.push([ev, fn]);
    };

    // --- ölçek: tam sayı cihaz pikseli; sahne duyuru bandının üstünde biter, paspasın altında kart bölgesi ---
    const tickY = H - sa.bottom - TICK;
    const { k, L } = coverFit(W, H, uiK(), TICK + sa.bottom);
    this.k = k;
    this.ox = Math.round(((W - (L.w * k) / uiK()) / 2) * uiK()) / uiK();
    const s = k / uiK();
    const maps: OpeningMaps = drawOpening(L);
    const canvasTex = (key: string, w: number, h: number) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      return this.textures.createCanvas(key, w, h)!;
    };
    const tex = Object.fromEntries(OP_LAYERS.map((ly) => [ly, canvasTex(`op_${ly}`, L.w, L.h)])) as Record<
      OpLayer,
      Phaser.Textures.CanvasTexture
    >;
    const bustTex = canvasTex('op_bust', OP_FIG_W, OP_FIG_H),
      logoTex = canvasTex('op_logo', LOGO_W, LOGO_H);
    const paint = (t: number) => {
      const pal = openingPalette(t);
      for (const ly of OP_LAYERS) {
        paintMap(maps[ly], L.w, L.h, pal, tex[ly].getSourceImage() as HTMLCanvasElement);
        tex[ly].refresh();
      }
      // TileSprite dokuyu kendi kopyasına alır: yeniden boyanınca kopyayı tazele (yoksa bulutlar vitrinde kalır)
      clouds.setFrame(clouds.frame.name);
      const bg = bustTex.getContext();
      bg.clearRect(0, 0, OP_FIG_W, OP_FIG_H);
      bg.drawImage(openingPinar(t), 0, 0);
      bustTex.refresh();
      const lg = logoTex.getContext();
      lg.clearRect(0, 0, LOGO_W, LOGO_H);
      lg.drawImage(openingLogo(t), 0, 0);
      logoTex.refresh();
    };
    // katmanlar (arkadan öne): gök, bulutlar (kayar), uzak, kule, şimşek, park (bank, turnike), oturan Pınar + buhar, ön
    const D = { sky: 0, clouds: 1, far: 2, tower: 3, bolt: 3.5, street: 4, bust: 5, steam: 5.1, front: 6 };
    const img = (key: string, x: number, y: number, d: number) =>
      this.add.image(this.X(x), this.Y(y), key).setOrigin(0).setScale(s).setDepth(d);
    img('op_sky', 0, 0, D.sky);
    const clouds = this.add
      .tileSprite(this.ox, 0, L.w, L.h, 'op_clouds')
      .setOrigin(0)
      .setScale(s)
      .setDepth(D.clouds);
    paint(0);
    for (const ly of ['far', 'tower', 'street', 'front'] as const) img(`op_${ly}`, 0, 0, D[ly]);
    img('op_bust', L.bust.x, L.bust.y, D.bust);
    img('op_logo', L.logo.x, L.logo.y, D.front + 0.1);
    // vitrin yalanı: ice latte tütüyor (maske düşünce kaybolur)
    steamFrames().forEach((c, i) => {
      if (!this.textures.exists(`op_steam${i}`)) this.textures.addCanvas(`op_steam${i}`, c);
    });
    const steam = img('op_steam0', L.bust.x + L.steam.x, L.bust.y + L.steam.y, D.steam);
    // kule ikaz lambası (yanıp söner)
    const beacon = this.add
      .rectangle(this.X(L.beacon.x), this.Y(L.beacon.y), s, s, 0xff3b5c)
      .setOrigin(0)
      .setDepth(D.tower + 0.1);
    // sahnenin altı (duyuru bandının arkası)
    this.add
      .rectangle(0, this.Y(L.h) - 1, W, H, 0x15171c)
      .setOrigin(0)
      .setDepth(D.front - 0.5);

    // --- okuyucu: bankın sağında, parkın plaza girişi tarafında okuyuculu turnike (arkada Kartal Yuvası'nın kapısı).
    // LED bekler kırmızı, kart yaklaşınca sarı, okununca yeşil ve kol iner. Üstünde zıplayan yazısız ok. Hedef okuyucu
    // kafasının ortası ---
    const { x: rx, y: ry } = L.reader;
    for (const led of ['red', 'amber', 'green'] as const) {
      const key = `op_reader_${led}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, readerSprite(led));
    }
    if (!this.textures.exists('op_reader_arrow')) this.textures.addCanvas('op_reader_arrow', readerArrow());
    const reader = (this.readerImg = img('op_reader_red', rx, ry, D.front + 0.2));
    this.reader = { x: this.X(rx + OP_RD.w / 2), y: this.Y(ry + OP_RD.head / 2) };
    const arrow = img('op_reader_arrow', rx + (OP_RD.w - 9) / 2, ry - 11, D.front + 0.25);
    const arrowBob = this.tweens.add({
      targets: arrow,
      y: `+=${2 * s}`,
      duration: 380,
      yoyo: true,
      repeat: -1,
    });
    // okununca kartın durduğu yer: okuyucu kafasının soluna yaslanır, LED ve kol açıkta kalır
    const dock = { x: this.reader.x - (OP_RD.w * s) / 2 - CARD_W * 0.24, y: this.reader.y + CARD_H * 0.08 };
    const readerGlow = this.add
      .ellipse(this.reader.x, this.reader.y, OP_RD.w * s * 2.2, OP_RD.head * s * 2.8, 0xff5d73, 0.2)
      .setDepth(D.front + 0.15);
    const glowPulse = this.tweens.add({
      targets: readerGlow,
      alpha: 0.04,
      duration: 520,
      yoyo: true,
      repeat: -1,
    });

    // --- broşür satırı (göğün ortası, logonun üstü): parlak reklam yazısı, sırayla ---
    const lineY = this.Y(L.logo.y) - 6;
    const brochure = this.add
      .text(cx, lineY, brochureAt(0), {
        fontFamily: FONT_BODY,
        fontSize: W >= 380 ? '18px' : '16px',
        fontStyle: 'italic 800',
        color: '#ffffff',
        stroke: '#0b3d91',
        strokeThickness: 5,
        align: 'center',
        wordWrap: { width: W - 32 },
      })
      .setOrigin(0.5, 1)
      .setDepth(8);

    // --- alt blok: komut + yaka kartı (paspasın altı, başparmak bölgesi) ---
    const promptY = this.Y(cardZoneTop(L)) + 4;
    const prompt = this.add
      .text(cx, promptY, OPENING.prompt, {
        fontFamily: FONT_PIX,
        fontSize: '22px',
        fontStyle: '700',
        color: COL.postit,
        stroke: OUTLINE,
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0)
      .setLetterSpacing(2)
      .setDepth(8);
    const sub = this.add
      .text(cx, promptY + prompt.height - 2, OPENING.promptSub, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#ffffff',
        stroke: OUTLINE,
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(8);
    let cardY = Math.round(Math.min(sub.y + sub.height + 10 + CARD_H / 2, tickY - 8 - CARD_H / 2));
    if (W > H) {
      // yatay ekran (FB4): komut kartın solunda, sağa yaslı; kart paspasın hemen altında (coverFit CARD_ZONE_WIDE)
      cardY = Math.round(Math.min(promptY + 12 + CARD_H / 2, tickY - 8 - CARD_H / 2));
      const px = cx - CARD_W / 2 - 20,
        py = Math.round(cardY - (prompt.height + sub.height - 2) / 2);
      prompt.setOrigin(1, 0).setPosition(px, py);
      sub.setOrigin(1, 0).setPosition(px, py + prompt.height - 2);
    }
    this.home = { x: cx, y: cardY };
    this.card = this.makeCard(cx, cardY);

    // --- duyuru bandı (LED pano): solda kırmızı etiket, metin sağdan sola akar ---
    on('update', this.ticker(W, tickY, sa.bottom));

    // --- ses (sağ üst) ---
    let sndTap = false;
    const snd = this.add
      .image(W - 22, sa.top + 16, 'ic_ses')
      .setScale(Math.max(1, Math.round(1.5 * uiK())) / uiK())
      .setDepth(20)
      .setAlpha(Audio.muted ? 0.35 : 0.9)
      .setInteractive({
        hitArea: new Phaser.Geom.Rectangle(-10, -10, 36, 36),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    snd.on('pointerdown', () => (sndTap = true));
    snd.on('pointerup', () => {
      Audio.muted = !Audio.muted;
      if (Audio.muted) Audio.stopMusic();
      snd.setAlpha(Audio.muted ? 0.35 : 0.9);
      Haptic.select();
    });

    // --- şimşek + flaş + yağmur (gri hâl) ---
    for (const f of [0, 1, 2] as const) {
      const key = `op_bolt${f}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, boltTexture(f));
    }
    // şimşek ana kulenin önünde (yan yüzde), tepeden kule ortasına
    const bolt = img(
      'op_bolt0',
      Math.min(L.w - BOLT_W, L.tower.fx - 12),
      Math.max(0, L.tower.ty - BOLT_H + 80),
      D.bolt,
    ).setVisible(false);
    const flash = this.add
      .rectangle(0, 0, W, H, Phaser.Display.Color.HexStringToColor(OP_FLASH).color, 1)
      .setOrigin(0)
      .setDepth(30)
      .setVisible(false);
    const rain = addRain(this, W, this.Y(L.h), k, D.front + 0.5);
    rain.setVisible(false);
    const gate = new FlashGate();
    const mask = this.add
      .text(cx, lineY, '', {
        fontFamily: FONT_BODY,
        fontSize: W >= 380 ? '16px' : '14px',
        fontStyle: '800',
        color: '#e8edf3',
        stroke: OUTLINE,
        strokeThickness: 5,
        align: 'center',
        wordWrap: { width: W - 32 },
      })
      .setOrigin(0.5, 1)
      .setDepth(8)
      .setAlpha(0);
    // geçiş dokunuş beklerken nötr etiket (data/opening.json `continue`), alt satırın (sub) yerinde
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const cont = this.add
      .text(sub.x, sub.y, continueLabel(coarse), {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#ffffff',
        stroke: OUTLINE,
        strokeThickness: 4,
      })
      .setOrigin(sub.originX, 0)
      .setDepth(8)
      .setVisible(false);

    // --- girdi durumu ---
    let drag: { id: number; dx: number; dy: number } | null = null;
    let down: { x: number; y: number; onCard: boolean } | null = null;
    let lastAct = 0;
    // Akış saati gerçek zaman (oyun döngüsünün saati): Phaser'ın zamanlayıcı/tween'i yumuşatılmış delta ile ilerler,
    // sekme odakta değilken ya da kare yavaşken gerçek süreden geri kalır. Mantık adımları burada; tween yalnız görüntü.
    const clock = () => this.game.loop.time;
    const elapsed = () => clock() - this.t0;
    const due: { at: number; fn: () => void }[] = [];
    const at = (ms: number, fn: () => void) => due.push({ at: clock() + ms, fn });

    const hint = () => {
      this.hinted = true;
      // kısa açılışta sürükleme yok, her dokunuş okutur
      sub.setText(Access.tapScan || this.short ? OPENING.tapHint : OPENING.dragHint).setColor(COL.postit);
      if (this.tweens.isTweening(this.card)) return;
      // kart okuyucuya doğru bir iki kez yoklar
      this.tweens.add({
        targets: this.card,
        x: this.home.x + (this.reader.x - this.home.x) * 0.22,
        y: this.home.y + (this.reader.y - this.home.y) * 0.22,
        duration: 320,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.InOut',
      });
    };

    // --- okutma: aynı karede LED yeşil + kol iner, Haptic.heavy, şimşek; sonra maske düşer ---
    const scan = (mode: ScanMode) => {
      if (this.st !== 'wait' && this.st !== 'intro') return;
      this.st = 'scan';
      drag = null;
      if (!this.replay) Funnel.scanned(mode);
      glowPulse.stop();
      this.tweens.killTweensOf(this.card);
      const plan = maskPlan(this.short || mode === 'skip', this.calm);
      if (mode === 'drag') return hit(plan);
      // kendiliğinden / tuş / dokunuş / atla: kart okuyucuya uçar
      this.tweens.add({
        targets: this.card,
        x: dock.x,
        y: dock.y,
        scale: 0.6,
        alpha: 1,
        duration: this.short ? 160 : 200,
        ease: 'Cubic.In',
      });
      at(this.short ? 160 : 200, () => hit(plan));
    };
    const hit = (plan: MaskPlan) => {
      this.st = 'mask';
      reader.setTexture('op_reader_green');
      readerGlow.setFillStyle(0x5be0a3, 0.4).setAlpha(1);
      arrowBob.stop();
      arrow.setVisible(false);
      Haptic.heavy();
      Audio.sfx('pick');
      prompt.setText('ONAYLANDI').setColor(COL.mint).setAlpha(1);
      sub.setVisible(false);
      Save.data.seenOpening = true;
      Save.write();
      this.tweens.add({ targets: this.card, alpha: 0, y: this.card.y + 18, duration: 260, delay: 140 });
      // şimşek: öncü → tam (+ tek kare flaş) → iz. Sakin modda (sarsıntı kapalı / reduced-motion) yumuşak solma.
      if (!this.calm) {
        bolt.setTexture('op_bolt0').setVisible(true);
        at(plan.bolt[1], () => bolt.setTexture('op_bolt1'));
        at(plan.bolt[2], () => bolt.setTexture('op_bolt2'));
        at(plan.boltEnd, () => bolt.setVisible(false));
      }
      if (plan.flash && gate.allow(clock())) {
        const f = plan.flash;
        at(f.at, () => flash.setVisible(true).setAlpha(1));
        at(f.at + Math.min(f.ms, OPEN.flashMaxMs), () => {
          flash.setVisible(false);
          if (this.hold === 'flash') this.scene.pause(); // flaştan hemen sonraki kare: tam şimşek
        });
      } else {
        flash.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: flash, alpha: 0.3, duration: 180, yoyo: true, hold: 80 });
      }
      at(plan.bolt[1] + 260, () => Audio.sfx('boom'));
      for (const st of plan.steps)
        at(st.at, () => {
          paint(st.t);
          if (st.t > 0.5) steam.setVisible(false);
        });
      at(plan.rain, () => {
        rain.setVisible(true);
        // yağmur gökgürültüsüyle hemen başlar (yarı saydam), sonra koyulaşır
        rain.far.setAlpha(0.35);
        rain.near.setAlpha(0.45);
        this.tweens.add({ targets: rain.far, alpha: 0.75, duration: 260 });
        this.tweens.add({ targets: rain.near, alpha: 0.9, duration: 260 });
      });
      at(plan.line, () => {
        brochure.setVisible(false);
        // satır anında görünür (okunma süresi kısa; solma tween'i yavaş karede gecikiyordu)
        mask.setText(maskLine(!this.replay && this.short, Math.random())).setAlpha(1);
        this.tweens.add({ targets: prompt, alpha: 0, duration: 300, delay: 300 });
        if (AUTO_ADVANCE) {
          if (this.hold === 'line') at(300, () => this.scene.pause());
          return;
        }
        // Cenk 2026-12-02: kendiliğinden geçiş yok; satırdan sonra "Devam için dokun" (dokunuş/Enter → Title)
        at(plan.ready - plan.line, () => {
          this.ready = true;
          cont.setVisible(true).setAlpha(1);
          if (!this.calm)
            this.tweens.add({ targets: cont, alpha: 0.45, duration: 600, yoyo: true, repeat: -1 });
          if (this.hold === 'line') this.scene.pause();
        });
      });
      if (AUTO_ADVANCE) at(plan.leave, leave);
    };
    const leave = () => {
      if (this.st === 'leave') return;
      this.st = 'leave';
      const ms = this.short ? 160 : 260;
      this.cameras.main.fadeOut(ms, 0x22, 0x26, 0x2e);
      at(ms, () => this.scene.start('Title', { from: 'cover' }));
    };

    // --- canlılık: bulut kayar, ikaz lambası, buhar, broşür satırı; hareketsizlik → ipucu / kendiliğinden okut ---
    on('update', (now: number) => {
      for (const d of due.filter((x) => x.at <= clock())) {
        due.splice(due.indexOf(d), 1);
        d.fn();
        if (!this.scene.isActive()) return; // durduruldu (önizleme) ya da sahne değişti
      }
      const ms = now - this.t0;
      clouds.tilePositionX = Math.floor(ms / 1000);
      beacon.setVisible(Math.floor(now / 600) % 2 === 0);
      if (steam.visible) steam.setTexture(`op_steam${Math.floor(now / 180) % 3}`);
      if (this.st === 'wait' || this.st === 'intro') {
        const line = brochureAt(ms);
        if (brochure.text !== line) brochure.setText(line);
      }
      if (this.st !== 'wait' || drag) return;
      const act = idleAction(now - lastAct);
      if (act === 'hint' && !this.hinted) hint();
      else if (act === 'auto') scan('auto');
    });

    // --- girdi: sürükle (kart), dokun (kart / boşluk), Enter/Space ---
    const onCard = (x: number, y: number) =>
      Math.abs(x - this.card.x) <= CARD_W / 2 + 10 && Math.abs(y - this.card.y) <= CARD_H / 2 + 10;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (sndTap) return;
      const x = p.x / uiK(),
        y = p.y / uiK();
      if (!this.replay) Funnel.mark('touch');
      lastAct = clock();
      down = { x, y, onCard: onCard(x, y) };
      if (this.st === 'wait' && down.onCard && elapsed() >= OPEN.shieldMs && !this.short) {
        this.tweens.killTweensOf(this.card);
        drag = { id: p.id, dx: this.card.x - x, dy: this.card.y - y };
        this.card.setScale(1.04);
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!drag || p.id !== drag.id || !p.isDown || this.st !== 'wait') return;
      lastAct = clock();
      const x = Phaser.Math.Clamp(p.x / uiK() + drag.dx, CARD_W / 4, W - CARD_W / 4),
        y = Phaser.Math.Clamp(p.y / uiK() + drag.dy, 0, H);
      this.card.setPosition(x, y);
      const pr = dragProgress(this.home, this.card, this.reader);
      reader.setTexture(pr >= 0.4 ? 'op_reader_amber' : 'op_reader_red');
      if (pr >= OPEN.readAt) {
        this.card.setPosition(dock.x, dock.y).setScale(0.6);
        scan('drag');
      }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (sndTap) return void (sndTap = false);
      const x = p.x / uiK(),
        y = p.y / uiK(),
        d = down;
      down = null;
      lastAct = clock();
      if (drag && p.id === drag.id) {
        drag = null;
        const moved = Math.hypot(this.card.x - this.home.x, this.card.y - this.home.y);
        if (moved > 8) {
          // erken bırakıldı: yaylanıp döner, ipucu
          if (!this.replay) Funnel.attempt();
          reader.setTexture('op_reader_red');
          this.tweens.add({
            targets: this.card,
            x: this.home.x,
            y: this.home.y,
            scale: 1,
            duration: 300,
            ease: 'Back.Out',
          });
          if (!this.hinted) hint();
          return;
        }
        this.card.setScale(1);
      }
      if (!d || Math.hypot(x - d.x, y - d.y) > 12) return;
      if (this.st === 'mask') return leave(); // maske düştükten sonra dokunuş kalanı atlar
      if (this.st !== 'wait' && this.st !== 'intro') return;
      const act = tapAction({
        ms: elapsed(),
        onBadge: d.onCard,
        tapScan: Access.tapScan,
        short: this.short,
        auto: AUTO_ADVANCE,
      });
      if (act === 'scan') scan('tap');
      else if (act === 'skip') scan('skip');
      else if (act === 'hint') hint();
    });
    // Enter/Space: vitrinde okutur, maske satırından sonra Personel Dosyası'na geçirir. onConfirm tek atımlık: her
    // basışta yeniden kurulur (kalkan içindeki basış da dinleyiciyi tüketmesin)
    const confirm = () =>
      onConfirm(this, () => {
        confirm();
        if (this.st === 'mask') {
          if (this.ready) leave();
        } else if (elapsed() >= OPEN.shieldMs) scan('key');
      });
    confirm();

    // --- giriş: #boot'un sarısından açılır; kısa açılışta kart kendiliğinden okunur (yalnız AUTO_ADVANCE) ---
    // sahne saati ilk update'e kadar eski kalır (ilk açılışta 0): oyun döngüsünün o anki saatinden başla
    this.t0 = this.game.loop.time;
    lastAct = this.t0;
    this.cameras.main.fadeIn(this.short ? 150 : 350, 0xff, 0xd8, 0x4d);
    for (const o of [prompt, sub]) {
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: 1, duration: 260, delay: this.short ? 0 : 250 });
    }
    this.card.y = this.home.y + 40;
    this.card.setAlpha(0);
    const inMs = this.short ? 140 : 520;
    this.tweens.add({
      targets: this.card,
      y: this.home.y,
      alpha: 1,
      duration: this.short ? 140 : 320,
      delay: this.short ? 0 : 200,
      ease: 'Back.Out',
    });
    at(inMs, () => {
      if (this.st !== 'intro') return;
      this.st = 'wait';
      this.tweens.killTweensOf(this.card);
      this.card.setPosition(this.home.x, this.home.y).setAlpha(1);
      if (this.short && AUTO_ADVANCE) scan('auto');
      else if (this.short)
        sub.setText(OPENING.tapHint); // kısa açılış: dokunuş kartı okutur
      else if (this.hold === 'card') at(1500, () => this.scene.pause());
    });
    // önizleme duraklatmasından dönünce hareketsizlik sayacı baştan
    on('resume', () => (lastAct = clock()));
    this.events.once('shutdown', () => handlers.forEach(([ev, fn]) => this.events.off(ev, fn)));
  }

  /**
   * Yaka kartı (CSS px, sistem metni data/opening.json `badge`): lacivert başlık şeridi, fotoğraf (persona yoksa "?"),
   * ad, unvan, giriş saati, barkod. Açılışı görmüş ve son seçtiği persona açıksa onun kartı.
   */
  private makeCard(x: number, y: number) {
    const last = (() => {
      try {
        return localStorage.getItem('of_persona') as PersonaId | null;
      } catch {
        return null;
      }
    })();
    const who = Save.data.seenOpening && last && isUnlocked(last, Save.data) ? last : null;
    const b = badgeLines(who);
    const w = CARD_W,
      h = CARD_H,
      L = -w / 2,
      T = -h / 2;
    const g = this.add.graphics();
    g.fillStyle(0x15171c, 0.35).fillRect(L + 4, T + 5, w, h); // gölge
    g.fillStyle(0x15171c).fillRect(L - 2, T - 2, w + 4, h + 4);
    g.fillStyle(0xf7f4ea).fillRect(L, T, w, h);
    g.fillStyle(0x1f2d4d).fillRect(L, T, w, 20);
    g.fillStyle(0x45598a).fillRect(L, T, w, 2);
    // klips
    g.fillStyle(0x15171c).fillRect(-11, T - 12, 22, 12);
    g.fillStyle(0xaeb7c8).fillRect(-9, T - 10, 18, 8);
    g.fillStyle(0xdde3ec).fillRect(-9, T - 10, 18, 2);
    // fotoğraf
    const phX = L + 8,
      phY = T + 26,
      phW = 40,
      phH = 48;
    g.fillStyle(0x15171c).fillRect(phX - 2, phY - 2, phW + 4, phH + 4);
    g.fillStyle(0x3a3352).fillRect(phX, phY, phW, phH);
    // barkod
    const bx = L + w - 58,
      by = T + h - 14;
    for (let i = 0; i < 25; i++) if ((i * 7) % 5 !== 1) g.fillStyle(0x1b1724).fillRect(bx + i * 2, by, 1, 9);
    const parts: Phaser.GameObjects.GameObject[] = [g];
    if (who) {
      const key = `badge_face_${who}`;
      if (!this.textures.exists(key)) {
        const cv = document.createElement('canvas');
        cv.width = 32;
        cv.height = 36;
        cv.getContext('2d')!.drawImage(heroBust(who).canvas, 16, 4, 32, 36, 0, 0, 32, 36);
        this.textures.addCanvas(key, cv);
      }
      const fk = Math.max(1, Math.floor((phW * uiK()) / 32)) / uiK();
      parts.push(
        this.add
          .image(phX + phW / 2, phY + phH, key)
          .setOrigin(0.5, 1)
          .setScale(fk),
      );
    } else
      parts.push(
        this.add
          .text(phX + phW / 2, phY + phH / 2, '?', {
            fontFamily: FONT_PIX,
            fontSize: '32px',
            fontStyle: '700',
            color: '#7a7196',
          })
          .setOrigin(0.5),
      );
    const tx = phX + phW + 8,
      tw = L + w - 8 - tx;
    const t = (yy: number, str: string, size: number, color: string, weight = '800') => {
      const o = this.add.text(tx, yy, str, {
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
      });
      for (let f = size - 1; o.width > tw && f >= 9; f--) o.setFontSize(f);
      return o;
    };
    const top = this.add
      .text(0, T + 10, b.top, {
        fontFamily: FONT_BODY,
        fontSize: '10px',
        fontStyle: '800',
        color: COL.postit,
      })
      .setOrigin(0.5)
      .setLetterSpacing(1);
    parts.push(
      top,
      t(T + 26, b.name, 13, '#1b1724'),
      t(T + 44, b.title, 11, '#4a4262', '600'),
      t(T + 60, b.time, 10, '#c2384f'),
    );
    return this.add.container(x, y, parts).setDepth(12);
  }

  /** Duyuru bandı: solda kırmızı "DUYURU", onaylı satırlar sağdan sola akar (her satır ayrı yazı). Güncelleyici döner. */
  private ticker(W: number, tickY: number, bottom: number) {
    const tick = this.add.container(0, tickY).setDepth(15);
    const lines = [...OPENING.ticker].sort(() => Math.random() - 0.5);
    const SEP = 46;
    const items = lines.map((l) =>
      this.add
        .text(0, TICK / 2, l, { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: '#ffb347' })
        .setOrigin(0, 0.5),
    );
    const dots = lines.map(() => this.add.rectangle(0, TICK / 2, 4, 4, 0xc2384f));
    let tx = W * 0.55;
    items.forEach((it, i) => {
      it.x = tx;
      dots[i].x = tx + it.width + SEP / 2;
      tx += it.width + SEP;
    });
    const head = this.add
      .text(10, TICK / 2, OPENING.tickerHead, {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        fontStyle: '700',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    const headBg = this.add.rectangle(0, 0, head.width + 20, TICK, 0xc2384f).setOrigin(0);
    tick.add([
      this.add.rectangle(0, 0, W, TICK + bottom, 0x0b0a10).setOrigin(0),
      this.add.rectangle(0, 0, W, 1, 0x3a3352).setOrigin(0),
      ...items,
      ...dots,
      headBg,
      head,
    ]);
    const V = 42; // px/sn
    return (_t: number, dms: number) => {
      const d = (V * Math.min(dms, 50)) / 1000;
      let right = -Infinity;
      items.forEach((it, i) => {
        it.x -= d;
        dots[i].x -= d;
        right = Math.max(right, it.x + it.width + SEP);
      });
      items.forEach((it, i) => {
        if (it.x + it.width + SEP < 0) {
          it.x = Math.max(W, right);
          dots[i].x = it.x + it.width + SEP / 2;
          right = it.x + it.width + SEP;
        }
      });
    };
  }
}
