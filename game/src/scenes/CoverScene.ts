import Phaser from 'phaser';
import { uiK, uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { uiInsets as insets } from '../platform/screen';
import { V3_STAND, openingTimeline, v3Shake, type V3State } from '../art/opening-v3';
import { LOGO_H, LOGO_W, openingLogo } from '../ui/openingArt';
import { Audio } from '../systems/audio';
import { OpeningAudio } from '../systems/opening-audio';
import { Save } from '../systems/save';
import { Funnel } from '../systems/funnel';
import {
  PARK,
  PARK_CUE_AT,
  maskLine,
  PARK_END_MS,
  parkClock,
  parkCues,
  parkFit,
  parkFlash,
  parkMute,
  parkSkip,
  parkTap,
  type ParkCue,
  type ParkSound,
} from '../systems/opening-flow';
import { FONT_BODY } from '../ui/theme';
import { onConfirm } from '../ui/keys';
import { Access } from '../ui/access';
import { dropPark, parkScene } from '../ui/park-host';
import { Flow } from '../systems/flow-director';
import { BOOT_WALL } from '../platform/boot-progress';

const OUTLINE = '#15171c';
const DARK = 0x22262e;
type State = 'play' | 'leave';

/**
 * Kapak / açılış v3 (kart FO2 → FO5 rev 2 → FO6, Cenk 2026-12-03; sahne Hale: art/opening-v3.ts; akış kuralları
 * systems/opening-flow.ts). #boot (asansör) → plaza parkı önce güneşli broşür hâliyle açılır (FO6: "güneşli
 * açılışı göremedim"; Pınar bankta sakin, latte yudumu, ses açıksa umut müziği), 2,5 sn'de bulutlar gelir, ışık düşer,
 * yağmur başlar, maske satırı belirir; kart okutma yok ("kart okuma olayı olmasın"); ilk ve tek yıldırım 3,5 sn'de
 * turnikeye düşer ("yıldırım ilk çakışında düşsün makineye"); makine çalışır (ışık, kıvılcım, ekran, kol açılır), gökte "09:00" ekran genişliğine yakın büyük girip
 * tam sayı basamaklarla küçülerek yerine çarpar (sarsıntı + beyaz flaş + ark/kıvılcım: "süre başladı"), Pınar kalkıp
 * kameraya koşar (ara kareli ölçek: figür ayrı Phaser katmanında, figür pikseli başına tam sayı cihaz pikseli,
 * `v3StandPlace`; üstünde yağmur katmanı); `V3_T.end` (5,85 sn) sonra kendiliğinden Personel Dosyası (Title). Maske
 * satırı bulutlarla (makine çalışınca söner, yerini gökteki saate bırakır).
 * Dokunuş / tıklama / Enter / Space ilk 0,5 sn'den sonra sekansı atlar (`parkSkip`, tek tetik; çıkarken girdi yok
 * sayılır; T27: ses henüz uyanmamışsa ilk jest yalnız sesi açar, `parkTap`, altta "Dokun: ses"); o an sağ altta "Geç ›" ipucu belirir (safe-area içinde, ≥ 44 pt hedef; ekranın kendisi de atlar). Ses
 * oyuncunun ilk jestiyle başlar (systems/opening-audio.ts). Her açılış aynı, baştan (kart FO8, Cenk 2026-12-03: "ya
 * atlamasın kardeşim önbellekte var ise"): kayda / önbelleğe göre kısaltma yok; yalnız oyuncunun "Geç ›"i. Sakin mod (sarsıntı kapalı / reduced-motion): parlama ve
 * sarsıntı yok. Sahne `OpeningV3.render(state, true)` RGBA →
 * CanvasTexture (putImageData), tam sayı ölçek (`parkFit`), ~20 fps; ekranı tamamen kaplar. Üstünde pixel logo (kuleler
 * arası gök penceresi), fırtınada maske satırı, sağ üstte ses düğmesi. Ölçüm `systems/funnel.ts`; Ayarlar →
 * "Açılışı yeniden izle" (`replay`). Ses dosyası yüklenmez (Title'da).
 */
export class CoverScene extends Phaser.Scene {
  private st: State = 'play';
  private t0 = 0;
  /** sekans saati (ms, `parkClock`: kare başına en çok PARK.stepMaxMs) ve son karenin döngü saati (-1: ilk kare) */
  private seq = 0;
  private last = -1;
  private tl = -1;
  private calm = false;
  private replay = false;
  private ignored = 0;
  private skips = 0;
  private bolts = 0;
  private on = false;
  private m = 0;
  private hint = false;
  /** T27: sesi uyandırmak için harcanan dokunuş (en çok 1) ve "Dokun: ses" ipucu görünüyor mu */
  private woke = false;
  private sndHint = false;
  private storm = 0;
  private amb?: OpeningAudio;
  private fit = { k: 1, w: 0, h: 0, ox: 0, oy: 0 };
  constructor() {
    super('Cover');
  }

  /** önizleme kareleri (tools/opening-shots.mjs): sahne o olay anında durur ('strike', 'power', 'clock', 'end') */
  private get hold() {
    return (window as unknown as { __coverHold?: string }).__coverHold;
  }

  /** test kancası (game/tests/opening.mjs, tools/opening-shots.mjs) */
  probe() {
    return {
      st: this.st,
      /** sekans saati: ekranda gösterilmiş süre (takılma en çok PARK.stepMaxMs sayılır) */
      ms: this.seq,
      /** sahne çizelgesi (ms; her açılış 0'dan, güneşli park) */
      tl: this.tl,
      /** yok sayılan girdi (ilk 0,5 sn ya da çıkarken) ve atlama sayısı (en çok 1) */
      ignored: this.ignored,
      skips: this.skips,
      /** yıldırımlı çizilen kare sayısı (H4: takılmada yıldırım atlanmasın) */
      bolts: this.bolts,
      /** makine çalışıyor mu */
      on: this.on,
      /** koşan Pınar: figür pikseli başına cihaz pikseli (0: ayrı katmanda değil) */
      m: this.m,
      /** "Geç ›" ipucu görünüyor mu */
      hint: this.hint,
      /** T27: sesi uyandıran (atlamayan) dokunuş yapıldı mı; "Dokun: ses" ipucu görünüyor mu (?test'te hep false) */
      woke: this.woke,
      sndHint: this.sndHint,
      /** gök: 0 güneşli broşür, 1 fırtına */
      storm: this.storm,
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
    this.st = 'play';
    this.ignored = 0;
    this.skips = 0;
    this.bolts = 0;
    this.on = false;
    this.m = 0;
    this.hint = false;
    this.woke = false;
    this.sndHint = false;
    this.replay = !!data?.replay;
    this.tl = -1;
    this.seq = 0;
    this.last = -1;
    this.calm =
      Access.calm ||
      (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!this.replay) {
      Funnel.mark('cover');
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
    const canvas = (key: string, w: number, h: number) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      return this.textures.createCanvas(key, w, h)!;
    };
    const tex = canvas('v3_park', L.W, L.H),
      ctx = tex.getContext();
    this.add.image(X(0), Y(0), 'v3_park').setOrigin(0).setScale(s).setDepth(0);
    // kameraya koşan Pınar (cihaz pikseli adımlı ara ölçek) ve üstündeki yağmur/yaprak katmanı
    const runTex = canvas('v3_run', V3_STAND.w, V3_STAND.h),
      runImg = this.add.image(0, 0, 'v3_run').setOrigin(0).setDepth(1).setVisible(false);
    const fxTex = canvas('v3_fx', L.W, L.H),
      fxImg = this.add.image(X(0), Y(0), 'v3_fx').setOrigin(0).setScale(s).setDepth(1.5).setVisible(false);
    const draw = (st: V3State) => {
      if (st.bolt) this.bolts++;
      const px = park.render(st, true) as Uint8ClampedArray<ArrayBuffer>;
      ctx.putImageData(new ImageData(px, L.W, L.H), 0, 0);
      tex.refresh();
      const run = park.lifted(fit.k);
      this.m = run?.m ?? 0;
      runImg.setVisible(!!run);
      fxImg.setVisible(!!run);
      if (!run) return;
      runTex
        .getContext()
        .putImageData(new ImageData(run.px as Uint8ClampedArray<ArrayBuffer>, run.w, run.h), 0, 0);
      runTex.refresh();
      runImg.setPosition((fit.ox + run.x) / ui, (fit.oy + run.y) / ui).setScale(run.m / ui);
      fxTex
        .getContext()
        .putImageData(new ImageData(park.layer() as Uint8ClampedArray<ArrayBuffer>, L.W, L.H), 0, 0);
      fxTex.refresh();
    };

    // --- pixel logo: kuleler arasındaki gök penceresinde (güneşte parlak sarı, fırtınada soluk) ---
    const logoTex = canvas('v3_logo', LOGO_W, LOGO_H);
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
    paintLogo(openingTimeline(0).storm ?? 0);
    const logoX = L.title.x + Math.round((L.title.w - LOGO_W) / 2),
      logoY = L.title.y + Math.round((L.title.h - LOGO_H) / 2);
    this.add.image(X(logoX), Y(logoY), 'v3_logo').setOrigin(0).setScale(s).setDepth(2);

    // --- maske satırı (logonun altında): bulutlar gelince (havuzdan); makine çalışınca söner ---
    const lineY = Math.max(Y(logoY + LOGO_H) + 8, sa.top + 8);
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
    const showMask = () => {
      if (mask.visible) return;
      mask.setText(maskLine(!this.replay && !!Save.data.seenOpening, Math.random())).setVisible(true);
    };

    // --- "Geç ›" ipucu (sağ alt, safe-area içinde): atlama açılınca belirir; düz etiket, dokunma hedefi ≥ 44 pt.
    // Dokunuşu sahnenin genel girdisi işler (ekranın her yeri gibi atlar). ---
    const hintTxt = this.add
      .text(W - sa.right - 16, H - sa.bottom - 14, 'Geç ›', {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '800',
        color: '#e8edf3',
        stroke: OUTLINE,
        strokeThickness: 5,
      })
      .setOrigin(1, 1)
      .setDepth(20)
      .setAlpha(0)
      .setVisible(false);
    {
      const hw = Math.max(PARK.hintPt, hintTxt.width + 16),
        hh = Math.max(PARK.hintPt, hintTxt.height + 16);
      hintTxt.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(hintTxt.width - hw + 8, hintTxt.height - hh + 8, hw, hh),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    }
    const showHint = () => {
      if (this.hint) return;
      this.hint = true;
      hintTxt.setVisible(true);
      this.tweens.add({ targets: hintTxt, alpha: 0.9, duration: 200 });
    };

    // --- "Dokun: ses" ipucu (T27; alt orta, "Geç ›" ile aynı hizada): mobil tarayıcı sesi ilk jestten önce açmaz,
    // park dokunuşsuz başlar. Ses kapalı değilken ve henüz çalmıyorken görünür; ilk dokunuş yalnız sesi açar. ---
    const sndHintTxt = this.add
      .text(cx, H - sa.bottom - 14, 'Dokun: ses', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: '#e8edf3',
        stroke: OUTLINE,
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(20)
      .setAlpha(0.8)
      .setVisible(false);
    const soundState = (): ParkSound => ({
      silent: Audio.silent,
      muted: Audio.muted,
      audible: sound.on,
      woke: this.woke,
    });
    const sndHintTick = () => {
      const v = this.st === 'play' && parkSkip(seq(), this.st) && parkMute(soundState());
      if (v === this.sndHint) return;
      this.sndHint = v;
      sndHintTxt.setVisible(v);
    };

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
      snd.setAlpha(Audio.muted ? 0.35 : 0.9);
      Haptic.select();
    });

    // --- saatler: `clock` oyun döngüsünün gerçek saati (Phaser zamanlayıcısı odak dışında geri kalıyordu; perde çıkışı,
    // sarsıntı); `seq` sekans saati (kart H4): her karede kare süresi kadar, en çok PARK.stepMaxMs ilerler. Duvar
    // saatiyle iPhone'da kapak açılırken takılan ilk kareler güneşli evreyi, sekans ortasındaki takılma yıldırımı yiyordu.
    const clock = () => this.game.loop.time;
    const seq = () => this.seq;
    const tickSeq = () => {
      const now = clock();
      this.seq = parkClock(this.seq, this.last < 0 ? 0 : now - this.last);
      this.last = now;
    };
    const inMs = 350;

    // saat yerine çarpınca sarsıntı: kamera sanat pikseli adımlarıyla (cihazda tam sayı piksel) kayar
    let shakeAt = -1;
    const cam = this.cameras.main;
    const shakeTick = () => {
      if (shakeAt < 0) return;
      const [dx, dy] = v3Shake(clock() - shakeAt);
      cam.setScroll((-dx * fit.k) / ui, (-dy * fit.k) / ui);
      if (!dx && !dy) shakeAt = -1;
    };
    const cueFx = (c: ParkCue) => {
      sound.cue(c);
      if (c === 'cloud') showMask();
      else if (c === 'strike') {
        if (!this.calm) Haptic.heavy();
      } else if (c === 'power') {
        Haptic.medium();
        // gökte 09:00 büyük girer: 08:59 satırı yıldırımın parlamasında söner, saatin altında kalmaz
        mask.setVisible(false);
      } else if (c === 'clock' && !this.calm) {
        Haptic.heavy();
        shakeAt = clock();
      }
    };
    const leave = () => {
      if (this.st === 'leave') return;
      this.st = 'leave';
      Save.data.seenOpening = true;
      Save.write();
      sound.stop(0.5);
      hintTxt.setVisible(false);
      sndHintTxt.setVisible(false);
      this.sndHint = false;
      leaveAt = clock();
      veil.setFillStyle(DARK, 1).setAlpha(0);
    };
    // giriş (yükleme ekranının duvar renginden) ve çıkış (koyuya) perdesi gerçek zamanla: kamera solması yumuşatılmış kare
    // süresiyle ilerliyor, yavaş karede sahne saniyelerce perdeli kalıyordu
    const veil = this.add.rectangle(0, 0, W, H, BOOT_WALL, 1).setOrigin(0).setDepth(50);
    let leaveAt = 0,
      gone = false;
    const veilTick = () => {
      if (this.st !== 'leave') return void veil.setAlpha(Math.max(0, 1 - seq() / inMs));
      const a = Math.min(1, (clock() - leaveAt) / 420);
      veil.setAlpha(a);
      if (a >= 1 && !gone) {
        gone = true;
        Flow.send(this, { type: 'coverDone' });
      }
    };

    // --- her kare: ses, çizelge, çizim (~20 fps; şimşek, makine ve parlama değişiminde hemen) ---
    let drawn = '';
    on('update', (now: number) => {
      tickSeq();
      sound.tick();
      veilTick();
      shakeTick();
      if (this.st === 'play' && parkSkip(seq(), this.st)) showHint();
      sndHintTick();
      const t = now - this.t0;
      let pause = false;
      // atlanınca çizelge durur (kalan yıldırım ve gümbürtü çalmaz), perde kararır
      const ms = this.st === 'leave' ? this.tl : seq();
      let at = ms;
      for (const c of parkCues(this.tl, ms)) {
        cueFx(c);
        // önizleme duraklatması: sahne tam olay anında durur; yavaş headless karede sonraki olaylar atlanmasın diye
        // çizelge de o ana geri alınır (sonrakiler devamda yeniden gelir)
        if (this.hold === c) {
          pause = true;
          at = PARK_CUE_AT[c];
          this.seq = at;
          break;
        }
      }
      this.tl = at;
      const st = openingTimeline(at);
      st.flash = parkFlash(st.flash, this.calm);
      this.storm = st.storm ?? 0;
      paintLogo(this.storm);
      this.on = !!st.on;
      if (this.st === 'play' && seq() >= PARK_END_MS && !this.hold) leave();
      const sig = `${Math.floor(t / PARK.frameMs)}|${st.bolt ? 1 : 0}|${st.on ? 1 : 0}|${Math.round((st.flash ?? 0) * 4)}`;
      if (sig !== drawn || pause) {
        drawn = sig;
        draw({ t, ...st });
      }
      if (pause) this.scene.pause();
    });

    // --- girdi: dokunuş/tıklama her yerde (ses düğmesi hariç), Enter/Space: sekansı atlar (tek tetik) ---
    // T27: ses uyumuyorken ilk jest yalnız sesi uyandırır (belgeye bağlı `Audio.wake`), sahneyi atlamaz; ses durumu
    // jestin başında alınır (dokunuşta pointerdown): bırakana kadar ses başlasa da aynı dokunuş atlamaz
    let down: { x: number; y: number; snd: ParkSound } | null = null;
    const skip = (snd: ParkSound) => {
      const act = parkTap(seq(), this.st, snd);
      if (act === 'ignore') {
        this.ignored++;
        return;
      }
      if (act === 'wake') {
        this.woke = true;
        Haptic.select();
        return;
      }
      this.skips++;
      if (!this.replay) Funnel.skipped();
      Haptic.light();
      leave();
    };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (sndTap) return;
      if (!this.replay) Funnel.mark('touch');
      down = { x: p.x / ui, y: p.y / ui, snd: soundState() };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (sndTap) return void (sndTap = false);
      const d = down;
      down = null;
      // bu sahnede başlamış, kaymamış dokunuş (#boot'u geçiren dokunuş buraya gelmez)
      if (!d || Math.hypot(p.x / ui - d.x, p.y / ui - d.y) > 16) return;
      skip(d.snd);
    });
    // onConfirm tek atımlık: her basışta yeniden kurulur (erken basış da dinleyiciyi tüketmesin)
    const confirm = () =>
      onConfirm(this, () => {
        confirm();
        skip(soundState());
      });
    confirm();

    // --- giriş: asansörün duvar renginden açılır, sekans baştan (güneşli park) hemen oynar; sekans saati ilk karede 0'dan
    // (kurulum süresi sayılmaz) ---
    this.t0 = this.game.loop.time;
    draw({ t: 0, ...openingTimeline(0) });
    // önizleme duraklatması: dönünce çizelge kaldığı yerden
    let pausedAt = 0;
    on('pause', () => (pausedAt = clock()));
    on('resume', () => {
      this.t0 += clock() - pausedAt;
      this.last = -1;
    });
    this.events.once('shutdown', () => {
      handlers.forEach(([ev, fn]) => this.events.off(ev, fn));
      sound.stop(0.2);
      if (this.st === 'leave') dropPark();
    });
  }
}
