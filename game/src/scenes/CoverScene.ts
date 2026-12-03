import Phaser from 'phaser';
import { uiK, uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { uiInsets as insets } from '../platform/screen';
import { OPENING } from '../data';
import { openingTimeline, type V3State } from '../art/opening-v3';
import { LOGO_H, LOGO_W, openingLogo } from '../ui/openingArt';
import { Audio } from '../systems/audio';
import { OpeningAudio } from '../systems/opening-audio';
import { Save } from '../systems/save';
import { Funnel, type ScanMode } from '../systems/funnel';
import {
  PARK,
  brochureAt,
  idleAction,
  maskLine,
  parkClock,
  parkCues,
  parkEndMs,
  parkFit,
  parkFlash,
  parkTap,
  type ParkCue,
} from '../systems/opening-flow';
import { COL, FONT_BODY, FONT_PIX } from '../ui/theme';
import { onConfirm } from '../ui/keys';
import { Access } from '../ui/access';
import { dropPark, parkScene } from '../ui/park-host';

const OUTLINE = '#15171c';
const DARK = 0x22262e;
type State = 'intro' | 'wait' | 'scan' | 'leave';

/**
 * Kapak / açılış v3 (kart FO2, Cenk 2026-12-03; sahne Hale: art/opening-v3.ts; akış kuralları systems/opening-flow.ts).
 * #boot (boyalı kapak, "Devam için dokun") → güneşli plaza parkı: Pınar bankta, hafif rüzgâr (ağaç, çim, saç, tente,
 * bulut, yaprak), arkada umut veren müzik (systems/opening-audio.ts, prosedürel). Tek dokunuş / tıklama / Enter:
 * yaka kartı turnikeye uçar, LED tarar, yeşil onay, kol açılır; gök kararır, müzik kesilir, rüzgâr sertleşir, iki
 * şimşek, yağmur; `V3_T.end` (6,4 sn; sonunda Pınar kalkıp kameraya koşar) sonra kendiliğinden karakter seçimine (Title, yağmursuz). Okutmadan sonra girdi
 * yok sayılır (çift tetik yok). Tekrar açılış kısa (`Save.data.seenOpening`): dokunuş yine okutur, çizelge ilk şimşeğe
 * kadar 2 kat hızlı, ikinci şimşek yok (~2 sn). Sakin mod (sarsıntı kapalı / reduced-motion): şimşek parlaması yok.
 * Sahne `OpeningV3.render(state)` RGBA → CanvasTexture (putImageData), tam sayı ölçek (`parkFit`), ~12 fps
 * (okutmadan sonra ~20 fps); ekranı tamamen kaplar. Üstünde Phaser katmanı: pixel logo (kuleler arası gök penceresi),
 * broşür satırı (vitrin yalanı), altta "KARTINI OKUT" + ipucu, fırtınada maske satırı, sağ üstte ses düğmesi.
 * Ölçüm `systems/funnel.ts`; Ayarlar → "Açılışı yeniden izle" (`replay`). Ses dosyası yüklenmez (Title'da).
 */
export class CoverScene extends Phaser.Scene {
  private st: State = 'intro';
  private t0 = 0;
  private scanAt = 0;
  private tl = -1;
  private short = false;
  private calm = false;
  private replay = false;
  private hinted = false;
  private ignored = 0;
  private led: V3State['led'] = 'idle';
  private amb?: OpeningAudio;
  private fit = { k: 1, w: 0, h: 0, ox: 0, oy: 0 };
  constructor() {
    super('Cover');
  }

  /** önizleme kareleri (tools/opening-shots.mjs): sahne o anda durur ('idle' ya da bir ParkCue: 'ok', 'bolt1'…) */
  private get hold() {
    return (window as unknown as { __coverHold?: string }).__coverHold;
  }

  /** test kancası (game/tests/opening.mjs, tools/opening-shots.mjs) */
  probe() {
    return {
      st: this.st,
      short: this.short,
      ms: this.game.loop.time - this.t0,
      /** okutmadan beri sahne çizelgesi (ms; okutmadan önce -1) */
      tl: this.tl,
      hinted: this.hinted,
      /** okutmadan sonra yok sayılan girdi sayısı */
      ignored: this.ignored,
      led: this.led,
      /** açılış sesi düğümleri kurulu mu (?test'te hep false) */
      audio: !!this.amb?.on,
      fit: { ...this.fit },
    };
  }

  create(data?: { replay?: boolean }) {
    uiCamera(this);
    const { width: W, height: H } = view(this),
      sa = insets(),
      cx = W / 2,
      ui = uiK();
    this.st = 'intro';
    this.hinted = false;
    this.ignored = 0;
    this.tl = -1;
    this.led = 'idle';
    this.replay = !!data?.replay;
    this.short = !!Save.data.seenOpening && !this.replay;
    this.calm =
      !Access.shake ||
      (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!this.replay) {
      Funnel.mark('cover');
      Funnel.short(this.short);
    }
    this.cameras.main.setBackgroundColor(OUTLINE);
    const handlers: [string, (...a: never[]) => void][] = [];
    const on = (ev: string, fn: (...a: never[]) => void) => {
      this.events.on(ev, fn);
      handlers.push([ev, fn]);
    };
    const sound = (this.amb = new OpeningAudio());

    // --- park: tam sayı ölçek, ekranı kaplar (taşan yarım piksel ortalanıp kırpılır) ---
    const fit = (this.fit = parkFit(this.scale.width, this.scale.height));
    const park = parkScene(fit.w, fit.h),
      L = park.L;
    const s = fit.k / ui;
    const X = (x: number) => (fit.ox + x * fit.k) / ui,
      Y = (y: number) => (fit.oy + y * fit.k) / ui;
    if (this.textures.exists('v3_park')) this.textures.remove('v3_park');
    const tex = this.textures.createCanvas('v3_park', L.W, L.H)!;
    const ctx = tex.getContext();
    this.add.image(X(0), Y(0), 'v3_park').setOrigin(0).setScale(s).setDepth(0);
    let drawn = '';
    const draw = (st: V3State) => {
      const px = park.render(st) as Uint8ClampedArray<ArrayBuffer>;
      ctx.putImageData(new ImageData(px, L.W, L.H), 0, 0);
      tex.refresh();
    };

    // --- pixel logo: kuleler arasındaki gök penceresinde (fırtınada griye döner) ---
    if (this.textures.exists('v3_logo')) this.textures.remove('v3_logo');
    const logoTex = this.textures.createCanvas('v3_logo', LOGO_W, LOGO_H)!;
    let logoT = -1;
    const paintLogo = (t: number) => {
      const q = Math.round(t * 3) / 3; // 4 adım
      if (q === logoT) return;
      logoT = q;
      const g = logoTex.getContext();
      g.clearRect(0, 0, LOGO_W, LOGO_H);
      g.drawImage(openingLogo(q), 0, 0);
      logoTex.refresh();
    };
    paintLogo(0);
    const logoX = L.title.x + Math.round((L.title.w - LOGO_W) / 2),
      logoY = L.title.y + Math.round((L.title.h - LOGO_H) / 2);
    this.add.image(X(logoX), Y(logoY), 'v3_logo').setOrigin(0).setScale(s).setDepth(2);

    // --- broşür satırı (vitrin yalanı, logonun altında); fırtınada aynı yerde maske satırı ---
    const lineY = Math.max(Y(logoY + LOGO_H) + 8, sa.top + 8);
    const brochure = this.add
      .text(cx, lineY, brochureAt(0), {
        fontFamily: FONT_BODY,
        fontSize: W >= 380 ? '17px' : '15px',
        fontStyle: 'italic 800',
        color: '#ffffff',
        stroke: '#0b3d91',
        strokeThickness: 5,
        align: 'center',
        wordWrap: { width: W - 32 },
      })
      .setOrigin(0.5, 0)
      .setDepth(8);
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
      .setOrigin(0.5, 0)
      .setDepth(8)
      .setVisible(false);

    // --- alt blok: komut + ipucu (güvenli alanın üstünde). Okutunca söner: kart buradan okuyucuya uçar ---
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const baseY = H - sa.bottom - 14;
    // dokunmatikte onaylı ipucu satırı; fare/klavyede tuş etiketi (tuş adı)
    const sub = coarse
      ? this.add.text(cx, baseY, OPENING.tapHint, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '700',
          color: '#ffffff',
          stroke: OUTLINE,
          strokeThickness: 4,
        })
      : this.add.text(cx, baseY, 'ENTER', {
          fontFamily: FONT_PIX,
          fontSize: '14px',
          fontStyle: '700',
          color: OUTLINE,
          backgroundColor: '#f7f4ea',
          padding: { x: 8, y: 3 },
        });
    sub.setOrigin(0.5, 1).setDepth(8);
    const prompt = this.add
      .text(cx, sub.y - sub.height - 6, OPENING.prompt, {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        fontStyle: '700',
        color: COL.postit,
        stroke: OUTLINE,
        strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setLetterSpacing(2)
      .setDepth(8);
    const bottomUi = [prompt, sub];

    // --- ses düğmesi (sağ üst) ---
    let sndTap = false;
    const snd = this.add
      .image(W - 22, sa.top + 16, 'ic_ses')
      .setScale(Math.max(1, Math.round(1.5 * ui)) / ui)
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

    // --- akış saati gerçek zaman (oyun döngüsünün saati; Phaser zamanlayıcısı odak dışında geri kalıyordu) ---
    const clock = () => this.game.loop.time;
    const elapsed = () => clock() - this.t0;
    let lastAct = 0;
    const inMs = this.short ? 150 : 350;

    const hint = () => {
      this.hinted = true;
      if (this.calm) return;
      this.tweens.add({
        targets: prompt,
        scale: 1.08,
        duration: 260,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.InOut',
      });
    };

    // --- okutma: tek dokunuş / tıklama / Enter. Sonrası çizelge (openingTimeline) kendi akar, girdi yok sayılır ---
    const scan = (mode: ScanMode) => {
      if (this.st !== 'wait') return;
      this.st = 'scan';
      this.scanAt = clock();
      this.tl = 0;
      if (!this.replay) Funnel.scanned(mode);
      Save.data.seenOpening = true;
      Save.write();
      Haptic.light();
      sound.cue('tap');
      this.tweens.killTweensOf(prompt);
      this.tweens.add({ targets: bottomUi, alpha: 0, duration: 140 });
      this.tweens.add({ targets: brochure, alpha: 0, duration: 300 });
    };
    const cueFx = (c: ParkCue) => {
      sound.cue(c);
      if (c === 'ok') Haptic.medium();
      else if (c === 'bolt1' || c === 'bolt2') {
        if (!this.calm) Haptic.heavy();
        // maske düşer: fırtınada satır (ilk açılışta varsayılan, sonra havuzdan)
        if (c === 'bolt1')
          mask
            .setText(maskLine(!this.replay && this.short, Math.random()))
            .setVisible(true)
            .setAlpha(1);
      }
    };
    const leave = () => {
      if (this.st === 'leave') return;
      this.st = 'leave';
      sound.stop(0.5);
      leaveAt = clock();
      veil.setFillStyle(DARK, 1).setAlpha(0);
    };
    // giriş (#boot'un sarısından) ve çıkış (koyuya) perdesi gerçek zamanla: kamera solması yumuşatılmış kare
    // süresiyle ilerliyor, yavaş karede sahne saniyelerce sarı kalıyordu
    const veil = this.add.rectangle(0, 0, W, H, 0xf6c63e, 1).setOrigin(0).setDepth(50);
    let leaveAt = 0,
      gone = false;
    const veilTick = () => {
      if (this.st !== 'leave') return void veil.setAlpha(Math.max(0, 1 - elapsed() / inMs));
      const a = Math.min(1, (clock() - leaveAt) / (this.short ? 260 : 420));
      veil.setAlpha(a);
      if (a >= 1 && !gone) {
        gone = true;
        this.scene.start('Title', { from: 'cover' });
      }
    };

    // --- her kare: ses, çizelge, çizim (~12 fps bekleme, ~20 fps okutma sonrası) ---
    let held = false;
    on('update', (now: number) => {
      sound.tick();
      veilTick();
      const t = now - this.t0;
      let st: Omit<V3State, 't'> = { led: 'idle' };
      let pause = false;
      if (this.st === 'intro' && elapsed() >= inMs) {
        this.st = 'wait';
        lastAct = clock();
      }
      if (this.st === 'scan' || this.st === 'leave') {
        const real = clock() - this.scanAt;
        const ms = parkClock(real, this.short);
        for (const c of parkCues(this.tl, ms)) {
          cueFx(c);
          if (this.hold === c) pause = true;
        }
        this.tl = ms;
        st = openingTimeline(ms);
        st.flash = parkFlash(st.flash, this.calm);
        if (this.st === 'scan' && real >= parkEndMs(this.short) && !this.hold) leave();
      } else {
        const line = brochureAt(t);
        if (brochure.text !== line) brochure.setText(line);
        if (this.st === 'wait') {
          const act = idleAction(now - lastAct);
          if (act === 'hint' && !this.hinted) hint();
          else if (act === 'auto') scan('auto');
          if (this.hold === 'idle' && !held && elapsed() > 2500) pause = held = true;
        }
      }
      this.led = st.led ?? 'idle';
      paintLogo(st.storm ?? 0);
      // yeniden çizim: kare aralığı dolunca ya da görünür durum değişince (LED, şimşek, parlama) hemen
      const gap = this.st === 'scan' || this.st === 'leave' ? PARK.scanMs : PARK.idleMs;
      const sig = `${Math.floor(t / gap)}|${st.led}|${st.bolt ? 1 : 0}|${Math.round((st.flash ?? 0) * 4)}`;
      if (sig !== drawn || pause) {
        drawn = sig;
        draw({ t, ...st });
      }
      if (pause) this.scene.pause();
    });

    // --- girdi: dokunuş/tıklama her yerde (ses düğmesi hariç), Enter/Space ---
    let down: { x: number; y: number } | null = null;
    const tap = (mode: ScanMode) => {
      lastAct = clock();
      if (this.st === 'scan' || this.st === 'leave') {
        this.ignored++;
        return;
      }
      if (parkTap(elapsed(), this.st) === 'scan') scan(mode);
    };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (sndTap) return;
      if (!this.replay) Funnel.mark('touch');
      lastAct = clock();
      down = { x: p.x / ui, y: p.y / ui };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (sndTap) return void (sndTap = false);
      const d = down;
      down = null;
      // bu sahnede başlamış, kaymamış dokunuş (#boot'u geçiren dokunuş buraya gelmez)
      if (!d || Math.hypot(p.x / ui - d.x, p.y / ui - d.y) > 16) return;
      tap('tap');
    });
    // onConfirm tek atımlık: her basışta yeniden kurulur (kalkan içindeki basış da dinleyiciyi tüketmesin)
    const confirm = () =>
      onConfirm(this, () => {
        confirm();
        tap('key');
      });
    confirm();

    // --- giriş: #boot'un sarısından açılır ---
    this.t0 = this.game.loop.time;
    lastAct = this.t0;
    draw({ t: 0, led: 'idle' });
    for (const o of bottomUi) {
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: 1, duration: 260, delay: this.short ? 0 : 300 });
    }
    // önizleme duraklatması: dönünce hareketsizlik sayacı baştan, okutma çizelgesi kaldığı yerden
    let pausedAt = 0;
    on('pause', () => (pausedAt = clock()));
    on('resume', () => {
      lastAct = clock();
      this.scanAt += clock() - pausedAt;
    });
    this.events.once('shutdown', () => {
      handlers.forEach(([ev, fn]) => this.events.off(ev, fn));
      sound.stop(0.2);
      if (this.st === 'leave') dropPark();
    });
  }
}
