import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { insets } from '../platform/safearea';
import { PERSONA, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { goMorning } from '../systems/flow';
import { MetaSettings } from '../systems/meta';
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
  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const { width: W, height: H } = view(this);
    this.cameras.main.setBackgroundColor(COL.bg);
    const cx = W / 2;
    this.add
      .text(cx, H * 0.11, 'OF!İŞ', {
        fontFamily: FONT_PIX,
        fontSize: '84px',
        fontStyle: '700',
        color: COL.ink,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, H * 0.11 + 52, 'Beyaz yaka paça hayatta kal.', {
        fontFamily: FONT_BODY,
        fontSize: '17px',
        color: '#d9d3e6',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, H * 0.11 + 76, 'ATAŞEHİR · 24. KAT · KARTAL YUVASI', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: '#e6b422',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, H * 0.11 + 102, `Hafta ${Save.weekNo()} · ${Save.dayName()} · ₺${Save.data.gold}`, {
        fontFamily: FONT_PIX,
        fontSize: '18px',
        color: COL.postit,
      })
      .setOrigin(0.5);

    const ids = Object.keys(PERSONA) as PersonaId[];
    const CH = 80,
      GAP = 88,
      top = Math.max(H * 0.11 + 170, H * 0.5 - (ids.length * GAP) / 2 + 10);
    const cards = ids.map((id, i) => {
      const y = top + i * GAP,
        P = PERSONA[id];
      const c = this.add.container(cx, y);
      const bg = this.add
        .rectangle(0, 0, Math.min(380, W - 32), CH, COL.paper)
        .setStrokeStyle(3, COL.postitN);
      const spr = this.add
        .sprite(-Math.min(380, W - 32) / 2 + 40, 30, 'sp', `${P.spr}_idle_0`)
        .setScale(2)
        .play(`${P.spr}_idle`);
      const t1 = this.add.text(-Math.min(380, W - 32) / 2 + 84, -32, P.lakap, {
        fontFamily: FONT_PIX,
        fontSize: '19px',
        color: COL.paperInk,
      });
      const t2 = this.add.text(-Math.min(380, W - 32) / 2 + 84, -9, P.txt, {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        color: '#3c3650',
        wordWrap: { width: Math.min(380, W - 32) - 96 },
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
    button(this, cx, top + ids.length * GAP + 6, Math.min(380, W - 32), 50, 'MESAİYE BAŞLA', () =>
      this.start(),
    );
    // Ara sahneler aç/kapa (prototiple aynı ayar)
    const opt = this.add
      .text(cx, top + ids.length * GAP + 46, '', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#b9b3d0',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    const setOpt = () => opt.setText(`Ara sahneler: ${CutSettings.skip ? 'kapalı' : 'açık'}`);
    opt.on('pointerup', () => {
      CutSettings.skip = !CutSettings.skip;
      setOpt();
    });
    setOpt();
    // Tam mesai (15 dk) / Kısa mesai (~5 dk) ve Özlük Hakları
    const qy = top + ids.length * GAP + 72;
    const quick = this.add
      .text(cx - 80, qy, '', { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '700', color: '#b9b3d0' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    const setQuick = () => quick.setText(MetaSettings.quick ? '⏱ Kısa mesai · ~5 dk' : '⏱ Tam mesai · 15 dk');
    quick.on('pointerup', () => {
      MetaSettings.quick = !MetaSettings.quick;
      setQuick();
    });
    setQuick();
    this.add
      .text(cx + 90, qy, '🎖️ Özlük Hakları', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: COL.postit,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Shop', { weekend: false, persona: this.persona }));
    // Metrobüs eğitimi ve ses
    this.add
      .text(cx - 80, qy + 28, '🚌 Metrobüs eğitimi', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#b9b3d0',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Game', { persona: this.persona, tutorial: true }));
    const snd = this.add
      .text(cx + 90, qy + 28, '', {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#b9b3d0',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    const setSnd = () => snd.setText(`🔊 Ses: ${Audio.muted ? 'kapalı' : 'açık'}`);
    snd.on('pointerup', () => {
      Audio.muted = !Audio.muted;
      setSnd();
    });
    setSnd();
    const hap = this.add
      .text(cx, qy + 56, '', { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '700', color: '#b9b3d0' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    const setHap = () => hap.setText(`📳 Titreşim: ${Haptic.on ? 'açık' : 'kapalı'}`);
    hap.on('pointerup', () => {
      Haptic.on = !Haptic.on;
      setHap();
      Haptic.select();
    });
    setHap();
    this.add
      .text(cx, H - 24 - insets().bottom, 'Phaser iskeleti · v0.1 · prototip: tek HTML', {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        color: COL.muted,
      })
      .setOrigin(0.5);
  }
}
