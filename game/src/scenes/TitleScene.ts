import Phaser from 'phaser';
import { uiCamera, view, shakeCss } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { insets } from '../platform/safearea';
import { MORNING, PERSONA, type AnyPersonaId, type PersonaId } from '../data';
import { KA_FEET, KA_H, KA_SIGN_Y, KA_TOP_Y } from '../art/keyart';
import { CutSettings } from '../systems/cuts';
import { RideSettings, goMorning } from '../systems/flow';
import { MetaSettings, pace, weekScale } from '../systems/meta';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { PersonaCard } from '../ui/persona-card';
import { ScrollArea } from '../ui/scroll-area';
import { openSettings } from '../ui/settings-panel';
import { ORDER, UNLOCK, freshUnlocks, isPlayable, isUnlocked, progress } from '../systems/unlocks';
import { KA_HEROES, KeyArtView } from '../ui/keyart-view';
import { Access, exportSave, importSave } from '../ui/access';

type Obj = Phaser.GameObjects.GameObject & { x: number; y: number; alpha: number; scaleX: number };
type Props = Partial<Record<'x' | 'y' | 'alpha' | 'scale', number>>;

const OUTLINE = '#15171c';

export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  constructor() {
    super('Title');
  }
  /** Kahraman cut-in'i → ilk gün uzun prolog (05:40 → metrobüs → plaza), sonraki günler kısa sabah; sonra mesai. */
  start() {
    // mesai başı kahraman cut-in'i (HeroIntroScene), sonra goMorning. Testlerde (?test) atlanır; ?hero ile görünür.
    const q = new URLSearchParams(location.search);
    if (q.has('test') && !q.has('hero')) goMorning(this, this.persona);
    else this.scene.start('HeroIntro', { persona: this.persona });
  }
  /**
   * Yerleşim mevcut yüksekliğe göre hesaplanır (iPhone SE 667 px'ten Pro Max 956 px'e). Üstte kapak resmi
   * (gök + plaza + kahramanlar), logo gökyüzünün üstünde; altta persona kartları (kaydırılır), düğme, mesai seçici, Özlük Hakları ve Ayarlar.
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
    // hiyerarşi (Cenk: "logonun altı çok bitişik"): 1) logo, 2) slogan (beyaz, büyük), 3) yer (küçük, aralıklı,
    // soluk altın). Aralarında nefes payı; ikisinin arkasında binaları karartan yumuşak bir şerit (okunurluk).
    y += lh + (compact ? 0 : 4);
    const slogan = text(y, 'Beyaz yaka paça hayatta kal.', {
      fontFamily: FONT_BODY,
      fontSize: compact ? '16px' : '18px',
      fontStyle: '700',
      color: '#fbf7ee',
      stroke: OUTLINE,
      strokeThickness: 5,
    });
    y += slogan.height + (compact ? 4 : 7);
    const place = text(y, 'ATAŞEHİR  ·  24. KAT  ·  KARTAL YUVASI', {
      fontFamily: FONT_BODY,
      fontSize: compact ? '10px' : '11px',
      fontStyle: '800',
      color: '#e9c75a',
      stroke: OUTLINE,
      strokeThickness: 4,
    }).setLetterSpacing(1.5);
    y += place.height;
    const pillW = Math.max(slogan.width, place.width) + 36,
      pillTop = slogan.y - 5,
      pill = this.add
        .rectangle(cx, pillTop + (y + 5 - pillTop) / 2, pillW, y + 5 - pillTop, 0x0e0c16, 0.42)
        .setDepth(4);
    // --- alt blok (aşağıdan yukarı): Özlük Hakları | Ayarlar, mesai seçici, MESAİYE BAŞLA ---
    const ROWH = 44, // ≥44 px dokunma alanı (denetim 2026-11-30)
      SEGH = 30,
      rowY = H - sa.bottom - (compact ? 8 : 20) - ROWH / 2,
      segY = rowY - ROWH / 2 - 8 - SEGH / 2,
      btnY = segY - SEGH / 2 - 8 - 25,
      cardsEnd = btnY - 25 - 8,
      WEEK = compact ? 24 : 30, // hafta satırı + boşluk
      MIN_GAP = 70,
      MAX_GAP = 150,
      PEEK = 30;
    // açık personalar üstte (ilk ekranı Pınar ve Serkan doldurur), kilitliler kaydırınca
    // alt bölüm: önce açılmış ama henüz oynanamayanlar ("Yakında"), sonra kilitliler (kolaydan zora)
    const open = ORDER.filter((id): id is PersonaId => isPlayable(id) && isUnlocked(id, Save.data)),
      soon = ORDER.filter((id) => !isPlayable(id) && isUnlocked(id, Save.data)),
      shut = [...soon, ...ORDER.filter((id) => !isUnlocked(id, Save.data))],
      FEAT = Math.min(2, open.length),
      peek = shut.length || open.length > FEAT ? PEEK : 0;
    // Kapak: kahraman kafaları yazının altında; 24. kat tabelası güvenli alanın altında görünmeli,
    // yer varsa kulenin tepesi de; kartlara en az MIN_GAP kalmalı. Sığmazsa bir alt tam sayı ölçek.
    const fit = (s: number) => {
      const min = Math.max(
          y + 32 * s + (compact ? 0 : 6) + (KA_H - KA_FEET) * s,
          sa.top + 4 + (KA_H - KA_SIGN_Y) * s,
        ),
        max = cardsEnd - FEAT * MIN_GAP - peek - WEEK,
        want = Math.max(min, (KA_H - KA_TOP_Y) * s);
      return min <= max ? Math.min(want, max) : -1;
    };
    // küçük ekranda (SE) kapak bir alt ölçekle: kartlara yer kalsın (denetim: kapak %35, 1,7 kart görünüyordu)
    const all = KeyArtView.scales(W),
      cands = compact && all.length > 1 ? all.slice(1) : all;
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
    pill.setDepth(4.5);
    y = art.bottom - 2;
    // hafta 2'den itibaren zorluk göstergesi (meta.weekScale)
    const peppers = ' 🌶️'.repeat(weekScale(Save.weekNo()).peppers);
    const week = text(y, `Hafta ${Save.weekNo()}${peppers} · ${Save.dayName()} · ₺${Save.data.gold}`, {
      fontFamily: FONT_PIX,
      fontSize: compact ? '16px' : '18px',
      color: COL.postit,
      stroke: OUTLINE,
      strokeThickness: 4,
    });
    y = art.bottom - 2 + WEEK;

    // --- persona kartları: açıklar ilk ekranı doldurur; kilitliler "İK onayı bekleyenler" başlığının
    //     altında, yalnızca kaydırınca görünür (başlık ilk ekranın altından uç verir) ---
    const area = new ScrollArea(this, cx - cw / 2 - 4, y, cw + 8, cardsEnd - y).fades(COL.bg);
    const GAP = Phaser.Math.Clamp((area.h - peek) / FEAT, MIN_GAP, MAX_GAP),
      LMIN = 72,
      gate = (p: Phaser.Input.Pointer) => area.tapOk(p);
    const cards: PersonaCard[] = [];
    let cy = 0;
    const add = (id: AnyPersonaId, minH: number) => {
      const state = !isUnlocked(id, Save.data) ? 'locked' : isPlayable(id) ? 'open' : 'soon';
      const card = new PersonaCard(this, {
        id,
        cx,
        top: cy,
        w: cw,
        minH,
        state,
        hint: UNLOCK[id]?.hint ?? '',
        progress: progress(id, Save.data),
        gate,
        onTap: () => {
          if (!isPlayable(id)) return;
          this.persona = id;
          Haptic.select();
          refresh();
        },
      });
      area.content.add(card.c);
      cards.push(card);
      cy += card.h + 6;
    };
    open.forEach((id) => add(id, GAP - 6));
    if (shut.length) {
      cy = Math.max(cy, area.h - PEEK) + 4;
      const head = this.add
        .text(cx, cy, '🔒 İK onayı bekleyenler ▾', {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: COL.muted,
        })
        .setOrigin(0.5, 0);
      area.content.add(head);
      cy += head.height + 8;
      shut.forEach((id) => add(id, LMIN));
    }
    area.setContentHeight(cy + 4);
    const refresh = () => {
      cards.forEach((k) => k.setSelected(k.o.id === this.persona));
      // kapaktaki seçili kahraman da yürür
      art.heroes.forEach((h, i) =>
        h.play(`${PERSONA[KA_HEROES[i]].spr}_${KA_HEROES[i] === this.persona ? 'walk' : 'idle'}`, true),
      );
    };
    refresh();
    // yeni açılan persona: "İK ONAYLADI" damgası (intro varsa ondan sonra), bir kez
    const fresh = freshUnlocks(Save.data);
    if (fresh.length) {
      Save.data.seenUnlock.push(...fresh);
      Save.write();
      fresh.forEach((id, i) => {
        const card = cards.find((k) => k.o.id === id)!,
          at = (data?.intro ? 2900 : 400) + i * 500; // intro (2,5 sn) kaydırmayı sıfırlamasın
        // ilk ekranın altında kaldıysa önce ona kaydır
        this.time.delayedCall(at - 350, () => area.reveal(card.cy - card.h / 2, card.cy + card.h / 2));
        card.celebrate(at, () => {
          Haptic.medium();
          Audio.sfx('lvl');
        });
      });
    }
    const btn = button(this, cx, btnY, cw, 50, 'MESAİYE BAŞLA', () => this.start());
    const seg = this.paceSwitch(cx, segY, cw, SEGH);
    // --- Özlük | Sicil | Ayarlar ---
    const third = (cw - 16) / 3;
    const shop = button(
      this,
      cx - third - 8,
      rowY,
      third,
      ROWH,
      'Özlük',
      () => this.scene.start('Shop', { weekend: false, persona: this.persona }),
      false,
      'kidem',
    );
    // Sicil Dosyası: oyuncu karnesi (scenes/SicilScene.ts)
    const sicil = button(
      this,
      cx,
      rowY,
      third,
      ROWH,
      'Sicil',
      () => this.scene.start('Sicil'),
      false,
      'folder',
    );
    const gear = button(
      this,
      cx + third + 8,
      rowY,
      third,
      ROWH,
      'Ayarlar',
      () => {
        let resetArmed = false,
          copied = false;
        openSettings(this, W, H, [
          {
            label: '🔊 Ses',
            value: () => (Audio.muted ? 'kapalı' : 'açık'),
            onTap: () => {
              Audio.muted = !Audio.muted;
              if (Audio.muted) Audio.stopMusic();
            },
          },
          {
            label: '📳 Titreşim',
            value: () => (Haptic.on ? 'açık' : 'kapalı'),
            onTap: () => {
              Haptic.on = !Haptic.on;
              Haptic.select();
            },
          },
          {
            // sabah (prolog, sabah yolu) her zaman gelir; bu yalnız gün içi sahneler (boss öncesi, çay, akşam)
            label: '🎬 Gün içi ara sahneler',
            value: () => (CutSettings.skip ? 'kapalı' : 'açık'),
            onTap: () => (CutSettings.skip = !CutSettings.skip),
          },
          {
            // prolog yalnız ilk gün kendiliğinden oynar; buradan istenince baştan izlenir
            label: '📖 Prologu izle',
            onTap: () =>
              this.scene.start('Cut', {
                list: MORNING,
                persona: this.persona,
                next: { scene: 'Title', data: {} },
              }),
          },
          {
            // iki dokunuş: önce "emin misin?", sonra kayıt sıfırlanır ve başlık yeniden açılır
            label: '🔄 Yeni oyun',
            value: () => (resetArmed ? '⚠️ Emin misin?' : 'sıfırla ›'),
            onTap: () => {
              if (!resetArmed) return void (resetArmed = true);
              Save.reset();
              this.scene.start('Title');
            },
          },
          {
            // her sabah kendi aracında kısa oynanabilir yolculuk (kapalıysa yalnız paneller)
            label: '🚌 Yolda oyna',
            value: () => (RideSettings.on ? 'açık' : 'kapalı'),
            onTap: () => (RideSettings.on = !RideSettings.on),
          },
          {
            // erişilebilirlik (REVIZYON-V1 L1)
            label: '🫨 Ekran sarsıntısı',
            value: () => (Access.shake ? 'açık' : 'kapalı'),
            onTap: () => (Access.shake = !Access.shake),
          },
          {
            label: '🔠 Yazı boyutu',
            value: () => (Access.big ? 'büyük' : 'normal'),
            onTap: () => (Access.big = !Access.big),
          },
          {
            // kayıt yedeği: iOS'ta WebView temizliğinde kayıt silinebilir (REVIZYON-V1 K2)
            label: '💾 Kaydı yedekle',
            value: () => (copied ? 'kopyalandı ✓' : 'kodu kopyala ›'),
            onTap: () => {
              const code = exportSave(Save.data);
              navigator.clipboard
                ?.writeText(code)
                .then(() => (copied = true))
                .catch(() => window.prompt('Bu kodu bir yere kaydet:', code));
              if (!navigator.clipboard) window.prompt('Bu kodu bir yere kaydet:', code);
            },
          },
          {
            label: '📥 Yedeği geri yükle',
            value: () => 'kodu yapıştır ›',
            onTap: () => {
              const code = window.prompt('Yedek kodunu yapıştır (OFIS1:…):');
              if (!code) return;
              const o = importSave(code);
              if (!o) return void window.alert('Kod okunamadı. Tamamını kopyaladığından emin ol.');
              Save.load(o);
              this.scene.start('Title');
            },
          },
          {
            label: '🎓 Metrobüs eğitimi',
            onTap: () => this.scene.start('Game', { persona: this.persona, tutorial: true }),
          },
        ]);
      },
      false,
      'gear',
    );

    if (data?.intro)
      this.intro({
        art,
        of,
        is,
        words: [pill, slogan, place],
        ui: [week, area.content, btn, seg, shop, sicil, gear],
        W,
        H,
      });
    else art.startFlicker();
  }

  /** Mesai süresi seçici (run ayarı, başlat düğmesinin altında): Kısa · 5 dk | Tam · 10 dk. */
  private paceSwitch(cx: number, cy: number, w: number, h: number) {
    const c = this.add.container(cx, cy);
    const sides = [true, false].map((quick, i) => {
      const x = (i ? 1 : -1) * (w / 4);
      // görsel yükseklik h, dokunma alanı 44 px (üst/alt taşar)
      const bg = this.add.rectangle(x, 0, w / 2 - 3, h, 0x000000, 0).setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, (h - 44) / 2, w / 2 - 3, 44),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
      const t = this.add
        .text(x, 0, pace(quick).label.replace(/^⏱ /, '').replace(' mesai', ''), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: COL.muted,
        })
        .setOrigin(0.5);
      bg.on('pointerup', () => {
        MetaSettings.quick = quick;
        Haptic.select();
        paint();
      });
      c.add([bg, t]);
      return { quick, bg, t };
    });
    const frame = this.add.rectangle(0, 0, w, h + 4).setStrokeStyle(2, 0x4a4262);
    c.addAt(frame, 0);
    const paint = () =>
      sides.forEach((sd) => {
        const on = sd.quick === MetaSettings.quick;
        sd.bg.setFillStyle(on ? 0x3a3352 : 0x000000, on ? 1 : 0).setStrokeStyle(2, COL.postitN, on ? 1 : 0);
        sd.t.setColor(on ? COL.postit : COL.muted); // yalnızca dokununca
      });
    paint();
    return c;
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
    words: (Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle)[];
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
        shakeCss(this.cameras.main, 140, 4 * k);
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
