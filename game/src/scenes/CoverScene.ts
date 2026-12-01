import Phaser from 'phaser';
import { DPR, uiCamera, view, shakeCss } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { insets } from '../platform/safearea';
import { OPENING } from '../data';
import { KA_FEET, KA_H, KA_MIN_W, KA_SIGN_Y, KA_TOP_Y } from '../art/keyart';
import { BADGE_H, BADGE_W, TS_H, TS_LED, TS_READER, TS_W, badge, turnstile } from '../art/turnstile';
import { Audio } from '../systems/audio';
import { COL, FONT_BODY, FONT_PIX } from '../ui/theme';
import { KeyArtView } from '../ui/keyart-view';
import { onConfirm } from '../ui/keys';

type Obj = Phaser.GameObjects.GameObject & { x: number; y: number; alpha: number; scaleX: number };
type Props = Partial<Record<'x' | 'y' | 'alpha' | 'scale', number>>;

const OUTLINE = '#15171c';

/**
 * Kapak (docs/ux/opening-and-character-select.md §3.2): uygulama açılışında bir kez. Tam ekran Ataşehir 05:40, logo çakılır,
 * altta plaza girişi: turnike + kart okuyucu, "KARTINI OKUT", en altta İK / bina duyuru bandı (data/opening.json).
 * Dokununca okuyucu yeşile döner, kanatlar açılır, 24. kat tabelası parlar → Personel Dosyası (TitleScene).
 * Intro (~2,5 sn) sırasında ilk dokunuş yalnızca intro'yu bitirir. Müzik Title'da sürer (aynı parça).
 */
export class CoverScene extends Phaser.Scene {
  private leaving = false;
  constructor() {
    super('Cover');
  }
  create() {
    uiCamera(this);
    this.leaving = false;
    const { width: W, height: H } = view(this),
      sa = insets(),
      cx = W / 2,
      compact = H - sa.top - sa.bottom < 700;
    this.cameras.main.setBackgroundColor(0x15121f);
    Audio.loadMusic(this);
    const menuMusic = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => menuMusic.remove());

    // --- yerleşim: logo kapak resminin göğünde (kule tepesiyle), alt yarı plaza girişi: yaka kartı + turnike ---
    const TICK = 30,
      tickY = H - sa.bottom - TICK,
      // genişliği dolduran ölçek; geniş ekranda (masaüstü) yüksekliğin ~%45'ine kadar büyür (yanlar uzar)
      s = Math.max(
        KeyArtView.scales(W)[0],
        (() => {
          for (let K = Math.floor((H * 0.45 * DPR) / KA_H); K > 1; K--)
            if ((W * DPR) / K >= KA_MIN_W) return K / DPR;
          return 0;
        })(),
      ),
      logoSize = compact ? 60 : W >= 380 ? 76 : 66;
    const logoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: FONT_PIX,
      fontSize: `${logoSize}px`,
      fontStyle: '700',
      color: COL.ink,
      stroke: OUTLINE,
      strokeThickness: 8,
      shadow: { offsetX: 0, offsetY: 5, color: '#c9a227', fill: true, stroke: true },
    };
    const whole = this.add.text(0, 0, 'OF!İŞ', logoStyle),
      lw = whole.width,
      lh = whole.height;
    whole.destroy();
    let y = sa.top + (compact ? 30 : 44);
    const of = this.add.text(0, 0, 'OF!', logoStyle).setOrigin(0.5),
      is = this.add.text(0, 0, 'İŞ', logoStyle).setOrigin(0.5);
    of.setPosition(cx - lw / 2 + of.width / 2, y + lh / 2);
    is.setPosition(cx + lw / 2 - is.width / 2, y + lh / 2);
    y += lh + 2;
    const text = (yy: number, t: string, st: Phaser.Types.GameObjects.Text.TextStyle) =>
      this.add.text(cx, yy, t, st).setOrigin(0.5, 0);
    const slogan = text(y, 'Beyaz yaka paça hayatta kal.', {
      fontFamily: FONT_BODY,
      fontSize: compact ? '17px' : '19px',
      fontStyle: '700',
      color: '#fbf7ee',
      stroke: OUTLINE,
      strokeThickness: 5,
    });
    y += slogan.height + 6;
    const place = text(y, 'ATAŞEHİR  ·  24. KAT  ·  KARTAL YUVASI', {
      fontFamily: FONT_BODY,
      fontSize: '11px',
      fontStyle: '800',
      color: '#e9c75a',
      stroke: OUTLINE,
      strokeThickness: 4,
    }).setLetterSpacing(1.5);
    y += place.height;
    const pill = this.add.rectangle(
      cx,
      (slogan.y - 5 + y + 5) / 2,
      Math.max(slogan.width, place.width) + 36,
      y + 10 - slogan.y,
      0x0e0c16,
      0.42,
    );
    for (const o of [of, is, slogan, place]) o.setDepth(5);
    pill.setDepth(4.5);
    // kapak: kahraman kafaları yazının altında, 24. kat tabelası güvenli alanın altında
    const artMin = Math.max(
      y + (32 + KA_H - KA_FEET) * s + (compact ? 2 : 10),
      sa.top + 4 + (KA_H - KA_SIGN_Y) * s,
    );
    // yer varsa kulenin tepesi (anten) de görünsün; alt blok (kart + turnike + komut) en küçük ölçekte sığmalı
    const artBottom = Math.max(
      artMin,
      Math.min(sa.top + 2 + (KA_H - KA_TOP_Y) * s, tickY - ((BADGE_H + TS_H) * s + 14 + 12 + 50 + 16) - 8),
    );
    const art = new KeyArtView(this, W, artBottom, s);
    // gök: kapağın üstünde kalan şerit (uzun ekran) yıldızlı
    const sky = this.add.graphics().setDepth(1);
    const stars = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 97) % 1000) / 1000,
      y: ((i * 61) % 1000) / 1000,
      ph: i * 0.7,
    }));
    const onSky = (t: number) => {
      sky.clear();
      if (art.top < 8) return;
      for (const st of stars) {
        const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t / 700 + st.ph));
        sky.fillStyle(0xfff1c8, a).fillRect(Math.round(st.x * W), Math.round(st.y * (art.top - 2)), 1.5, 1.5);
      }
    };
    this.events.on('update', onSky);
    this.events.once('shutdown', () => this.events.off('update', onSky));

    // zemin: plaza önü (kaldırımın altı), koyu taş, perspektifli derzler
    const floor = this.add.graphics().setDepth(0.5);
    floor.fillStyle(0x1a1626).fillRect(0, art.bottom, W, H - art.bottom);
    for (let yy = art.bottom + 10, k = 0; yy < tickY; yy += 10 + k * 5, k++)
      floor.fillStyle(0x221d31).fillRect(0, Math.round(yy), W, 1);

    // --- alt blok: yaka kartı süzülür, altında turnike, altında komut ---
    const promptH = 50,
      avail = tickY - art.bottom,
      need = (k: number) => (BADGE_H + TS_H) * k + 14 + 12 + promptH + 16,
      ks = [2, 1.5, 1].map((m) => Math.max(1, Math.round(s * m * DPR)) / DPR),
      tk = ks.find((k) => need(k) <= avail) ?? ks[ks.length - 1],
      top0 = art.bottom + Math.max(8, (avail - need(tk)) / 2),
      badgeY = top0 + (BADGE_H * tk) / 2,
      tsTop = top0 + BADGE_H * tk + 14,
      tsX = Math.round(cx - (TS_W * tk) / 2),
      mk = (key: string, c: () => HTMLCanvasElement) => {
        if (!this.textures.exists(key)) this.textures.addCanvas(key, c());
        return key;
      };
    // zeminde turnikenin gölgesi + lobiden vuran sıcak ışık
    this.add.ellipse(cx, tsTop + TS_H * tk - 2, TS_W * tk * 1.35, 10 * tk, 0x0b0a10, 0.55).setDepth(1.5);
    this.add
      .ellipse(cx, tsTop + TS_H * tk * 0.6, Math.min(W * 1.1, 640), TS_H * tk * 2.2, 0x3a2f55, 0.25)
      .setDepth(0.6);
    const ts = this.add
      .image(
        tsX,
        tsTop,
        mk('ts_closed', () => turnstile(false, 'red')),
      )
      .setOrigin(0)
      .setScale(tk)
      .setDepth(2);
    mk('ts_open', () => turnstile(true, 'green'));
    const readerX = tsX + TS_READER.x * tk,
      readerY = tsTop + TS_READER.y * tk;
    const glow = this.add
      .ellipse(cx, badgeY, BADGE_W * tk * 1.7, BADGE_H * tk * 1.25, 0xffd84d, 0.12)
      .setDepth(2.4);
    const badgeImg = this.add.image(cx, badgeY, mk('cover_badge', badge)).setScale(tk).setDepth(3);
    const bob = this.tweens.add({
      targets: badgeImg,
      y: badgeY - 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: glow,
      alpha: 0.03,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    const ledGlow = this.add
      .rectangle(tsX + (TS_LED.x + 1) * tk, tsTop + (TS_LED.y + 0.5) * tk, 5 * tk, 3 * tk, 0xff5d73, 0.35)
      .setDepth(2.5);
    this.tweens.add({ targets: ledGlow, alpha: 0.08, duration: 500, yoyo: true, repeat: -1 });
    const promptY = tsTop + TS_H * tk + 12;
    const prompt = text(promptY, OPENING.prompt, {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      fontStyle: '700',
      color: COL.postit,
      stroke: OUTLINE,
      strokeThickness: 5,
    })
      .setLetterSpacing(2)
      .setDepth(5);
    const sub = text(promptY + prompt.height + 1, OPENING.promptSub, {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '600',
      color: COL.muted,
    }).setDepth(5);
    const pulse = this.tweens.add({
      targets: prompt,
      alpha: 0.45,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      paused: true,
    });

    // --- duyuru bandı (LED pano): solda kırmızı etiket, metin sağdan sola akar ---
    const tick = this.add.container(0, tickY).setDepth(6);
    const lines = [...OPENING.ticker].sort(() => Math.random() - 0.5);
    // her satır ayrı yazı (tek uzun yazı DPR 3'te en büyük doku boyunu aşıp siyah kutu oluyordu)
    const SEP = 46;
    const items = lines.map((l) =>
      this.add
        .text(0, TICK / 2, l, { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '700', color: '#ffb347' })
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
        fontSize: '14px',
        fontStyle: '700',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    const headBg = this.add.rectangle(0, 0, head.width + 20, TICK, 0xc2384f).setOrigin(0);
    tick.add([
      this.add.rectangle(0, 0, W, TICK + sa.bottom, 0x0b0a10).setOrigin(0),
      this.add.rectangle(0, 0, W, 1, 0x3a3352).setOrigin(0),
      ...items,
      ...dots,
      headBg,
      head,
    ]);
    const TICK_V = 42; // px/sn
    const onTick = (_t: number, dms: number) => {
      const d = (TICK_V * Math.min(dms, 50)) / 1000;
      // en sağdaki öğenin bitişi: soldan çıkan satır onun arkasına geçer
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
    this.events.on('update', onTick);
    this.events.once('shutdown', () => this.events.off('update', onTick));

    // --- köşe: ses (sağ üst) ---
    const snd = this.add
      .image(W - 22, sa.top + 16, 'ic_ses')
      .setScale(Math.max(1, Math.round(1.5 * DPR)) / DPR)
      .setDepth(7)
      .setAlpha(Audio.muted ? 0.35 : 0.9)
      .setInteractive({
        hitArea: new Phaser.Geom.Rectangle(-6, -6, 28, 28),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    snd.on(
      'pointerup',
      (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        Audio.muted = !Audio.muted;
        if (Audio.muted) Audio.stopMusic();
        snd.setAlpha(Audio.muted ? 0.35 : 0.9);
        Haptic.select();
      },
    );

    // --- geçiş: kart okutulur → Personel Dosyası ---
    const flash = this.add
      .rectangle(art.X(art.L.tower.x1 + 3) - s, art.Y(KA_SIGN_Y - 1), 11 * s, 9 * s, 0xfff1a8, 0)
      .setOrigin(0)
      .setDepth(3);
    const go = () => {
      if (this.leaving) return;
      this.leaving = true;
      bob.stop();
      glow.setVisible(false);
      pulse.stop();
      this.tweens.add({
        targets: badgeImg,
        x: readerX + 2 * tk,
        y: readerY + 2 * tk,
        scale: Math.max(1, Math.round(tk * DPR * 0.5)) / DPR,
        duration: 140,
        ease: 'Cubic.In',
        onComplete: () => {
          ts.setTexture('ts_open');
          ledGlow.setFillStyle(0x5be0a3, 0.5);
          Audio.sfx('pick');
          Haptic.medium();
          prompt.setAlpha(1).setColor(COL.mint).setText('ONAYLANDI');
          this.tweens.add({ targets: flash, alpha: { from: 0.9, to: 0 }, duration: 420 });
          this.time.delayedCall(260, () => {
            this.cameras.main.fadeOut(300, 0x15, 0x12, 0x1f);
            this.cameras.main.once('camerafadeoutcomplete', () =>
              this.scene.start('Title', { from: 'cover' }),
            );
          });
        },
      });
    };

    // --- intro: kapak belirir, pencereler yanar, logo çakılır, alt blok kayar ---
    const intro = this.intro({
      art,
      of,
      is,
      words: [pill, slogan, place],
      ui: [ts, badgeImg, glow, ledGlow, prompt, sub, tick, snd],
      W,
      H,
      onEnd: () => pulse.resume(),
    });
    // dokun: intro sürüyorsa yalnız bitir (o dokunuş yutulur); bittiyse kartı okut
    this.input.on('pointerup', () => {
      if (!intro.swallow() && intro.done()) go();
    });
    onConfirm(this, () => (intro.done() ? go() : intro.end())); // PC: Enter / Space
  }

  /**
   * Giriş (~2,5 sn): sahne karanlıktan belirir, pencereler tek tek yanar (en son 24. kat) → "OF!" çakılır,
   * yarım vuruş sonra "İŞ" → slogan → zombiler kenarlardan sızar, kahramanlar iner → alt blok kayar.
   * Her şey son haliyle kurulur; burada başlangıç hali verilip son hale tween'lenir. Dokununca hepsi son hale atlar.
   * Intro sırasındaki dokunuş yalnızca onu bitirir: `swallow()` o dokunuşun pointerup'ında bir kez true döner.
   */
  private intro(o: {
    art: KeyArtView;
    of: Phaser.GameObjects.Text;
    is: Phaser.GameObjects.Text;
    words: (Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle)[];
    ui: Obj[];
    W: number;
    H: number;
    onEnd: () => void;
  }) {
    const { art, W } = o;
    const finals: (() => void)[] = [],
      tweens: Phaser.Tweens.Tween[] = [],
      timers: Phaser.Time.TimerEvent[] = [];
    let done = false;
    const from = (obj: Obj, start: Props, delay: number, duration: number, ease = 'Cubic.Out') => {
      const end: Props = {};
      for (const k of Object.keys(start) as (keyof Props)[]) end[k] = k === 'scale' ? obj.scaleX : obj[k];
      finals.push(() => {
        for (const [k, v] of Object.entries(end)) (obj as unknown as Record<string, number>)[k] = v;
      });
      for (const [k, v] of Object.entries(start)) (obj as unknown as Record<string, number>)[k] = v;
      tweens.push(this.tweens.add({ targets: obj, ...end, delay, duration, ease }));
    };
    const at = (delay: number, fn: () => void) => timers.push(this.time.delayedCall(delay, fn));

    from(art.img, { alpha: 0 }, 0, 600, 'Sine.Out');
    from(art.beacon, { alpha: 0 }, 600, 200);
    art.light(0);
    const N = art.windowCount,
      STEPS = 14;
    for (let i = 1; i <= STEPS; i++) at(250 + i * 50, () => art.light(Math.round((N * i) / STEPS)));
    const slam = (t: Phaser.GameObjects.Text, delay: number, k: number) => {
      from(t, { scale: 2.6, alpha: 0 }, delay, 170, 'Cubic.In');
      at(delay + 170, () => {
        shakeCss(this.cameras.main, 140, 4 * k);
        Audio.sfx('boom');
        if (k > 1) Haptic.heavy();
        else Haptic.medium();
      });
    };
    slam(o.of, 900, 1);
    slam(o.is, 1180, 1.6);
    o.words.forEach((t, i) => from(t, { alpha: 0, y: t.y + 8 }, 1500 + i * 120, 300));
    art.zombies.forEach((z) => from(z, { x: z.x < W / 2 ? -30 : W + 30 }, 1250, 900, 'Sine.Out'));
    art.heroes.forEach((h, i) => from(h, { alpha: 0, y: h.y - 14 }, 1400 + i * 70, 260, 'Back.Out'));
    o.ui.forEach((u, i) => from(u, { alpha: 0, y: u.y + 30 }, 1800 + Math.min(i, 8) * 50, 320));

    const end = () => {
      if (done) return;
      done = true;
      tweens.forEach((t) => t.stop());
      timers.forEach((t) => t.remove(false));
      finals.forEach((f) => f());
      art.light(Infinity);
      art.startFlicker();
      o.onEnd();
    };
    at(2500, end);
    let swallowed = false;
    this.input.on('pointerdown', () => {
      if (done) return;
      end();
      swallowed = true;
    });
    return {
      done: () => done,
      end,
      swallow: () => {
        const s = swallowed;
        swallowed = false;
        return s;
      },
    };
  }
}
