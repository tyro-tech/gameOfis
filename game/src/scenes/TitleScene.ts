import Phaser from 'phaser';
import { PERSONA, type PersonaId } from '../data';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

export class TitleScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  constructor() {
    super('Title');
  }
  create() {
    const { width: W, height: H } = this.scale;
    this.cameras.main.setBackgroundColor(COL.bg);
    const cx = W / 2;
    this.add
      .text(cx, H * 0.2, 'OF!İŞ', {
        fontFamily: FONT_PIX,
        fontSize: '84px',
        fontStyle: '700',
        color: COL.ink,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, H * 0.2 + 56, 'Beyaz yaka paça hayatta kal.', {
        fontFamily: FONT_BODY,
        fontSize: '17px',
        color: '#d9d3e6',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, H * 0.2 + 92, `Hafta ${Save.weekNo()} · ${Save.dayName()} · ₺${Save.data.gold}`, {
        fontFamily: FONT_PIX,
        fontSize: '18px',
        color: COL.postit,
      })
      .setOrigin(0.5);

    const ids: PersonaId[] = ['pinar', 'mahmut'];
    const cards = ids.map((id, i) => {
      const y = H * 0.47 + i * 104,
        P = PERSONA[id];
      const c = this.add.container(cx, y);
      const bg = this.add
        .rectangle(0, 0, Math.min(380, W - 32), 92, COL.paper)
        .setStrokeStyle(3, COL.postitN);
      const spr = this.add
        .sprite(-Math.min(380, W - 32) / 2 + 44, 30, 'sp', `${P.spr}_idle_0`)
        .setScale(2.4)
        .play(`${P.spr}_idle`);
      const t1 = this.add.text(-Math.min(380, W - 32) / 2 + 92, -34, P.lakap, {
        fontFamily: FONT_PIX,
        fontSize: '22px',
        color: COL.paperInk,
      });
      const t2 = this.add.text(-Math.min(380, W - 32) / 2 + 92, -8, P.txt, {
        fontFamily: FONT_BODY,
        fontSize: '12.5px',
        color: '#3c3650',
        wordWrap: { width: Math.min(380, W - 32) - 104 },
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
    button(this, cx, H * 0.47 + 230, Math.min(380, W - 32), 52, 'MESAİYE BAŞLA', () =>
      this.scene.start('Game', { persona: this.persona }),
    );
    this.add
      .text(cx, H - 24, 'Phaser iskeleti · v0.1 · prototip: tek HTML', {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        color: COL.muted,
      })
      .setOrigin(0.5);
  }
}
