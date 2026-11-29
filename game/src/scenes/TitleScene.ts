import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { insets } from '../platform/safearea';
import { PERSONA, type PersonaId } from '../data';
import { KA_FEET, KA_H, KA_SIGN_Y, KA_TOP_Y } from '../art/keyart';
import { CutSettings } from '../systems/cuts';
import { goMorning } from '../systems/flow';
import { MetaSettings, pace } from '../systems/meta';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { KA_HEROES, KeyArtView } from '../ui/keyart-view';

type Obj = Phaser.GameObjects.GameObject & { x: number; y: number; alpha: number; scaleX: number };
type Props = Partial<Record<'x' | 'y' | 'alpha' | 'scale', number>>;

const OUTLINE = '#15171c';

export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  constructor() {
    super('Title');
  }
  /** İlk gün uzun prolog (05:40 → metrobüs → plaza), sonraki günler kısa sabah; sonra mesai. */
  start() {
    goMorning(this, this.persona);
  }
  /**
   * Yerleşim mevcut yüksekliğe göre hesaplanır (iPhone SE 667 px'ten Pro Max 956 px'e). Üstte kapak resmi
   * (gök + plaza + kahramanlar), logo gökyüzünün üstünde; altta persona kartları, düğme ve 2×3 seçenek ızgarası.
   * `intro: true` (yalnızca uygulama açılışı, BootScene verir): ~2,5 sn giriş, dokununca biter.
   */
  create(data?: { intro?: boolean }) {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const { width: W, height: H } = view(this),
      sa = insets(),
      compact = H - sa.top - sa.bottom < 760,
      cx = W / 2,
      cw = Math.min(380, W - 32);
    this.cameras.main.setBackgroundColor(COL.bg);
    // menü müziği (dosya varsa; arka planda yüklenir, iOS'ta ilk dokunuştan sonra başlar)
    Audio.loadMusic(this);
    const menuMusic = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      menuMusic.remove();
      Audio.stopMusic();
    });

    // --- üst blok: logo + slogan gökyüzünde, altında kahramanlar kaldırımda ---
    const text = (y: number, t: string, style: Phaser.Types.GameObjects.Text.TextStyle) =>
      this.add.text(cx, y, t, style).setOrigin(0.5, 0);
    let y = sa.top + (compact ? 4 : 12);
    const logoSize = compact ? 58 : 74;
    const logoStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: FONT_PIX,
      fontSize: `${logoSize}px`,
      fontStyle: '700',
      color: COL.ink,
      stroke: OUTLINE,
      strokeThickness: 8,
      shadow: { offsetX: 0, offsetY: 5, color: '#c9a227', fill: true, stroke: true },
    };
    // logo iki parça: intro'da önce "OF!", sonra "İŞ" çakılır
    const whole = this.add.text(0, 0, 'OF!İŞ', logoStyle),
      lw = whole.width,
      lh = whole.height;
    whole.destroy();
    const of = this.add.text(0, 0, 'OF!', logoStyle).setOrigin(0.5),
      is = this.add.text(0, 0, 'İŞ', logoStyle).setOrigin(0.5);
    of.setPosition(cx - lw / 2 + of.width / 2, y + lh / 2);
    is.setPosition(cx + lw / 2 - is.width / 2, y + lh / 2);
    y += lh - (compact ? 10 : 8);
    const slogan = text(y, 'Beyaz yaka paça hayatta kal.', {
      fontFamily: FONT_BODY,
      fontSize: compact ? '15px' : '17px',
      fontStyle: '600',
      color: '#f4efe6',
      stroke: OUTLINE,
      strokeThickness: 4,
    });
    y += slogan.height + 1;
    const place = text(y, 'ATAŞEHİR · 24. KAT · KARTAL YUVASI', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: '#ffd84d',
      stroke: OUTLINE,
      strokeThickness: 4,
    });
    y += place.height;
    // --- alt blok (aşağıdan yukarı): seçenek ızgarası, düğme ---
    const ROW = 26,
      optsTop = H - sa.bottom - (compact ? 8 : 30) - ROW * 3,
      btnY = optsTop - 12 - 25,
      cardsEnd = btnY - 25 - 8,
      WEEK = compact ? 24 : 30, // hafta satırı + boşluk
      MIN_GAP = 70;
    // Kapak: kahraman kafaları yazının altında; 24. kat tabelası güvenli alanın altında görünmeli,
    // yer varsa kulenin tepesi de; kartlara en az MIN_GAP kalmalı. Sığmazsa bir alt tam sayı ölçek.
    const fit = (s: number) => {
      const min = Math.max(
          y + 32 * s + (compact ? 0 : 6) + (KA_H - KA_FEET) * s,
          sa.top + 4 + (KA_H - KA_SIGN_Y) * s,
        ),
        max = cardsEnd - 4 * MIN_GAP - WEEK,
        want = Math.max(min, (KA_H - KA_TOP_Y) * s);
      return min <= max ? Math.min(want, max) : -1;
    };
    const cands = KeyArtView.scales(W);
    let s = cands[cands.length - 1],
      bottom = -1;
    for (const c of cands)
      if ((bottom = fit(c)) >= 0) {
        s = c;
        break;
      }
    if (bottom < 0) bottom = y + 32 * s + (KA_H - KA_FEET) * s;
    const art = new KeyArtView(this, W, bottom, s);
    for (const o of [of, is, slogan, place]) o.setDepth(5);
    y = art.bottom - 2;
    const week = text(y, `Hafta ${Save.weekNo()} · ${Save.dayName()} · ₺${Save.data.gold}`, {
      fontFamily: FONT_PIX,
      fontSize: compact ? '16px' : '18px',
      color: COL.postit,
      stroke: OUTLINE,
      strokeThickness: 4,
    });
    y = art.bottom - 2 + WEEK;

    // --- persona kartları: üst blok ile düğme arasını paylaşır ---
    const ids = Object.keys(PERSONA) as PersonaId[];
    const GAP = Math.min(88, (cardsEnd - y) / ids.length),
      CH = GAP - 6,
      tight = CH < 74; // kısa ekran: başlık ve açıklama yukarı
    const cards = ids.map((id, i) => {
      const cy = y + CH / 2 + i * GAP,
        P = PERSONA[id];
      const c = this.add.container(cx, cy);
      const bg = this.add.rectangle(0, 0, cw, CH, COL.paper).setStrokeStyle(3, COL.postitN);
      const spr = this.add
        .sprite(-cw / 2 + 40, CH / 2 - 10, 'sp', `${P.spr}_idle_0`)
        .setScale(2)
        .play(`${P.spr}_idle`);
      const t1 = this.add.text(-cw / 2 + 84, -CH / 2 + (tight ? 5 : 8), P.lakap, {
        fontFamily: FONT_PIX,
        fontSize: '19px',
        color: COL.paperInk,
      });
      const t2 = this.add.text(-cw / 2 + 84, -CH / 2 + (tight ? 27 : 31), P.txt, {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        color: '#3c3650',
        wordWrap: { width: cw - 96 },
        lineSpacing: tight ? -1 : 0,
      });
      c.add([bg, spr, t1, t2]);
      bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        this.persona = id;
        refresh();
      });
      return { c, bg, spr, id };
    });
    const refresh = () => {
      cards.forEach((k) => {
        k.bg.setStrokeStyle(3, k.id === this.persona ? COL.postitN : 0x000000, k.id === this.persona ? 1 : 0);
        k.spr.play(`${PERSONA[k.id].spr}_${k.id === this.persona ? 'walk' : 'idle'}`, true);
      });
      // kapaktaki seçili kahraman da yürür
      art.heroes.forEach((h, i) =>
        h.play(`${PERSONA[KA_HEROES[i]].spr}_${KA_HEROES[i] === this.persona ? 'walk' : 'idle'}`, true),
      );
    };
    refresh();
    const btn = button(this, cx, btnY, cw, 50, 'MESAİYE BAŞLA', () => this.start());
    // --- seçenekler: 2 sütun × 3 satır ---
    const opts: Phaser.GameObjects.Text[] = [];
    const opt = (col: number, row: number, label: () => string, onTap: () => void, color = '#b9b3d0') => {
      const t = this.add
        .text(cx + (col ? cw / 4 : -cw / 4), optsTop + row * ROW + ROW / 2, label(), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '700',
          color,
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      t.on('pointerup', () => {
        onTap();
        t.setText(label());
      });
      opts.push(t);
    };
    opt(
      0,
      0,
      () => `🎬 Ara sahneler: ${CutSettings.skip ? 'kapalı' : 'açık'}`,
      () => (CutSettings.skip = !CutSettings.skip),
    );
    opt(
      1,
      0,
      () => pace(MetaSettings.quick).label,
      () => (MetaSettings.quick = !MetaSettings.quick),
    );
    opt(
      0,
      1,
      () => '🎖️ Özlük Hakları',
      () => this.scene.start('Shop', { weekend: false, persona: this.persona }),
      COL.postit,
    );
    opt(
      1,
      1,
      () => '🚌 Metrobüs eğitimi',
      () => this.scene.start('Game', { persona: this.persona, tutorial: true }),
    );
    opt(
      0,
      2,
      () => `🔊 Ses: ${Audio.muted ? 'kapalı' : 'açık'}`,
      () => {
        Audio.muted = !Audio.muted;
        if (Audio.muted) Audio.stopMusic();
      },
    );
    opt(
      1,
      2,
      () => `📳 Titreşim: ${Haptic.on ? 'açık' : 'kapalı'}`,
      () => {
        Haptic.on = !Haptic.on;
        Haptic.select();
      },
    );

    if (data?.intro)
      this.intro({
        art,
        of,
        is,
        words: [slogan, place],
        ui: [week, ...cards.map((k) => k.c), btn, ...opts],
        W,
        H,
      });
    else art.startFlicker();
  }

  /**
   * Giriş (~2,5 sn): sahne karanlıktan belirir, pencereler tek tek yanar (en son 24. kat) → "OF!" çakılır,
   * yarım vuruş sonra "İŞ" → slogan → zombiler kenarlardan sızar, kahramanlar iner → kartlar alttan kayar.
   * Her şey son haliyle kurulur; burada başlangıç hali verilip son hale tween'lenir. Dokununca hepsi son hale atlar.
   * Atlayan dokunuş alttaki düğmelere geçmesin diye intro süresince tam ekran bir bölge girişi yutar.
   */
  private intro(o: {
    art: KeyArtView;
    of: Phaser.GameObjects.Text;
    is: Phaser.GameObjects.Text;
    words: Phaser.GameObjects.Text[];
    ui: Obj[];
    W: number;
    H: number;
  }) {
    const { art, W, H } = o;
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

    // 1) sahne karanlıktan belirir, pencereler yanar
    from(art.img, { alpha: 0 }, 0, 600, 'Sine.Out');
    from(art.beacon, { alpha: 0 }, 600, 200);
    art.light(0);
    const N = art.windowCount,
      STEPS = 14;
    for (let i = 1; i <= STEPS; i++) at(250 + i * 50, () => art.light(Math.round((N * i) / STEPS)));
    // 2) logo çakılır: OF! … İŞ
    const slam = (t: Phaser.GameObjects.Text, delay: number, k: number) => {
      from(t, { scale: 2.6, alpha: 0 }, delay, 170, 'Cubic.In');
      at(delay + 170, () => {
        this.cameras.main.shake(140, 0.006 * k);
        Audio.sfx('boom');
        if (k > 1) Haptic.heavy();
        else Haptic.medium();
      });
    };
    slam(o.of, 900, 1);
    slam(o.is, 1180, 1.6);
    o.words.forEach((t, i) => from(t, { alpha: 0, y: t.y + 8 }, 1500 + i * 120, 300));
    // 3) zombiler kenarlardan sızar, kahramanlar yerine iner
    art.zombies.forEach((z) => from(z, { x: z.x < W / 2 ? -30 : W + 30 }, 1250, 900, 'Sine.Out'));
    art.heroes.forEach((h, i) => from(h, { alpha: 0, y: h.y - 14 }, 1400 + i * 70, 260, 'Back.Out'));
    // 4) arayüz alttan kayar
    o.ui.forEach((u, i) => from(u, { alpha: 0, y: u.y + 36 }, 1750 + Math.min(i, 8) * 45, 320));

    const end = () => {
      if (done) return;
      done = true;
      tweens.forEach((t) => t.stop());
      timers.forEach((t) => t.remove(false));
      finals.forEach((f) => f());
      art.light(Infinity);
      art.startFlicker();
    };
    at(2500, () => {
      end();
      shield.destroy();
    });
    // dokun → atla. Bölge, bırakılana kadar girişi yutar (alttaki kart/düğme tetiklenmesin).
    const shield = this.add.zone(0, 0, W, H).setOrigin(0).setDepth(100).setInteractive();
    shield.on('pointerdown', end);
    shield.on('pointerup', () => shield.destroy());
  }
}
