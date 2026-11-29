import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { insets } from '../platform/safearea';
import { PERSONA, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { goMorning } from '../systems/flow';
import { MetaSettings, pace, weekScale } from '../systems/meta';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  constructor() {
    super('Title');
  }
  /** İlk gün uzun prolog (05:40 → metrobüs → plaza), sonraki günler kısa sabah; sonra mesai. */
  private start() {
    goMorning(this, this.persona);
  }
  /**
   * Yerleşim mevcut yüksekliğe göre hesaplanır (iPhone SE 667 px'ten Pro Max 956 px'e): üst blok güvenli alanın
   * altından başlar, kısa ekranda küçülür; seçenekler 2 sütun × 3 satır; persona kartları kalan alanı paylaşır.
   */
  create() {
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
    // --- üst blok ---
    let y = sa.top + (compact ? 10 : 22);
    const head = (text: string, style: Phaser.Types.GameObjects.Text.TextStyle, gap: number) => {
      const t = this.add.text(cx, y, text, style).setOrigin(0.5, 0);
      y += t.height + gap;
      return t;
    };
    head(
      'OF!İŞ',
      { fontFamily: FONT_PIX, fontSize: compact ? '60px' : '84px', fontStyle: '700', color: COL.ink },
      compact ? 0 : 2,
    );
    head(
      'Beyaz yaka paça hayatta kal.',
      { fontFamily: FONT_BODY, fontSize: compact ? '15px' : '17px', color: '#d9d3e6' },
      4,
    );
    head(
      'ATAŞEHİR · 24. KAT · KARTAL YUVASI',
      { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: '#e6b422' },
      6,
    );
    head(
      // hafta 2'den itibaren zorluk göstergesi (meta.weekScale)
      `Hafta ${Save.weekNo()}${' 🌶️'.repeat(weekScale(Save.weekNo()).peppers)} · ${Save.dayName()} · ₺${Save.data.gold}`,
      { fontFamily: FONT_PIX, fontSize: compact ? '16px' : '18px', color: COL.postit },
      compact ? 10 : 16,
    );
    // --- alt blok (aşağıdan yukarı): seçenek ızgarası, düğme ---
    const ROW = 26,
      optsTop = H - sa.bottom - (compact ? 8 : 30) - ROW * 3,
      btnY = optsTop - 12 - 25;
    // --- persona kartları: üst blok ile düğme arasını paylaşır ---
    const ids = Object.keys(PERSONA) as PersonaId[];
    const GAP = Math.min(88, (btnY - 25 - 10 - y) / ids.length),
      CH = GAP - 8;
    const cards = ids.map((id, i) => {
      const cy = y + CH / 2 + i * GAP,
        P = PERSONA[id];
      const c = this.add.container(cx, cy);
      const bg = this.add.rectangle(0, 0, cw, CH, COL.paper).setStrokeStyle(3, COL.postitN);
      const spr = this.add
        .sprite(-cw / 2 + 40, CH / 2 - 10, 'sp', `${P.spr}_idle_0`)
        .setScale(2)
        .play(`${P.spr}_idle`);
      const t1 = this.add.text(-cw / 2 + 84, -CH / 2 + 8, P.lakap, {
        fontFamily: FONT_PIX,
        fontSize: '19px',
        color: COL.paperInk,
      });
      const t2 = this.add.text(-cw / 2 + 84, -CH / 2 + 31, P.txt, {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        color: '#3c3650',
        wordWrap: { width: cw - 96 },
      });
      c.add([bg, spr, t1, t2]);
      bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        this.persona = id;
        refresh();
      });
      return { c, bg, spr, id };
    });
    const refresh = () =>
      cards.forEach((k) => {
        k.bg.setStrokeStyle(3, k.id === this.persona ? COL.postitN : 0x000000, k.id === this.persona ? 1 : 0);
        k.spr.play(`${PERSONA[k.id].spr}_${k.id === this.persona ? 'walk' : 'idle'}`, true);
      });
    refresh();
    button(this, cx, btnY, cw, 50, 'MESAİYE BAŞLA', () => this.start());
    // --- seçenekler: 2 sütun × 3 satır ---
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
    if (!compact)
      this.add
        .text(cx, H - sa.bottom - 12, 'Phaser iskeleti · v0.1 · prototip: tek HTML', {
          fontFamily: FONT_BODY,
          fontSize: '11px',
          color: COL.muted,
        })
        .setOrigin(0.5);
  }
}
