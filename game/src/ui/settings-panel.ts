import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { markModal } from './keys';

export interface SettingRow {
  label: string;
  /** açık/kapalı satırı: o anki değeri ve değiştirme */
  value?: () => string;
  onTap: () => void;
}

/**
 * Ayarlar paneli (başlıktaki ⚙️): karartılmış zemin + kâğıt panel, her satır tek dokunuşla değişir.
 * Zemine ya da "Kapat"a dokununca kapanır. Yazılar yalnızca dokununca güncellenir (her karede değil).
 */
export function openSettings(scene: Phaser.Scene, W: number, H: number, rows: SettingRow[]) {
  const PW = Math.min(320, W - 40),
    // satır yüksekliği ekrana göre (11 satır küçük telefona sığsın), en az 40
    ROW = Math.max(40, Math.min(46, Math.floor((H - 150) / rows.length))),
    PH = 58 + rows.length * ROW + 64,
    cx = W / 2,
    cy = H / 2;
  const root = scene.add.container(0, 0).setDepth(60);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.72).setOrigin(0).setInteractive();
  const panel = scene.add
    .rectangle(cx, cy, PW, PH, COL.paper)
    .setStrokeStyle(3, COL.postitN)
    .setInteractive();
  const title = scene.add
    .text(cx, cy - PH / 2 + 14, 'Ayarlar', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk })
    .setOrigin(0.5, 0);
  root.add([shade, panel, title]);
  rows.forEach((r, i) => {
    const y = cy - PH / 2 + 58 + i * ROW + ROW / 2;
    const hit = scene.add
      .rectangle(cx, y, PW - 24, ROW - 6, 0xe9e3d6)
      .setInteractive({ useHandCursor: true });
    const lt = scene.add
      .text(cx - PW / 2 + 22, y, r.label, {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '700',
        color: COL.paperInk,
      })
      .setOrigin(0, 0.5);
    const vt = scene.add
      .text(cx + PW / 2 - 22, y, r.value ? r.value() : '›', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: '#3c3650',
      })
      .setOrigin(1, 0.5);
    // değer yazısı etiketin üstüne binmesin (Cenk: "kayıt sıfırla'ya basınca yazılar üst üste biniyor")
    const fit = () => {
      for (let f = 14; f >= 10 && vt.x - vt.width < lt.x + lt.width + 10; f--) vt.setFontSize(f);
    };
    fit();
    hit.on('pointerup', () => {
      r.onTap();
      if (r.value) {
        vt.setFontSize(14).setText(r.value());
        fit();
      }
    });
    root.add([hit, lt, vt]);
  });
  const close = () => root.destroy();
  markModal(scene, root); // açıkken arkadaki ana düğme Enter ile tetiklenmesin
  const esc = () => close();
  scene.input.keyboard?.once('keydown-ESC', esc);
  root.once('destroy', () => scene.input.keyboard?.off('keydown-ESC', esc));
  root.add(button(scene, cx, cy + PH / 2 - 34, PW - 24, 42, 'Kapat', close));
  shade.on('pointerup', close);
  return root;
}
