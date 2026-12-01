import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { focusable, markModal } from './keys';
import { iconImage } from './icons';

export interface SettingRow {
  label: string;
  /** hangi sekmede */
  tab: string;
  /** açık/kapalı anahtarı: o anki değer (pixel anahtar çizilir) */
  on?: () => boolean;
  /** sağda metin (ör. "kopyala ›", "Emin misin?") */
  value?: () => string;
  /** kırmızı (geri alınamaz) */
  danger?: boolean;
  /** solda pixel ikon (ui/icons.ts) */
  icon?: string;
  /** altında küçük açıklama */
  hint?: string;
  onTap: () => void;
}

/**
 * Ayarlar paneli (başlıktaki ⚙️). Cenk 2026-12-01: "ayarlar ekranı çok kalabalık, en son aşağı kadar gidiyor":
 * 11 satırlık tek liste yerine üç sekme (Oyun · Erişim · Kayıt), sekme başına en çok 4 satır. Açık/kapalı
 * satırlar pixel anahtar, eylem satırları "›", geri alınamaz olan kırmızı. Panel yüksekliği en dolu sekmeye göre
 * sabit (sekme değişince zıplamaz). Zemine, ✕'e, "Kapat"a ya da Esc'e basınca kapanır.
 * PC: oklarla gezilir (sekme satırında Sol/Sağ sekme değiştirir), Enter seçer.
 */
export function openSettings(scene: Phaser.Scene, W: number, H: number, rows: SettingRow[], tabs: string[]) {
  const maxRows = Math.max(...tabs.map((t) => rows.filter((r) => r.tab === t).length)),
    PW = Math.min(340, W - 32),
    ROW = 54,
    TAB = 36,
    HEAD = 52,
    PH = HEAD + TAB + 14 + maxRows * ROW + 70,
    cx = W / 2,
    cy = Math.max(PH / 2 + 12, H / 2),
    top = cy - PH / 2,
    left = cx - PW / 2;
  const root = scene.add.container(0, 0).setDepth(60);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.78).setOrigin(0).setInteractive();
  const panel = scene.add
    .rectangle(cx, cy, PW, PH, COL.paper)
    .setStrokeStyle(3, COL.postitN)
    .setInteractive();
  const title = scene.add
    .text(left + 18, top + 16, 'Ayarlar', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk })
    .setOrigin(0, 0);
  // ✕ (sağ üst, 44 px dokunma alanı)
  const xBtn = scene.add
    .text(left + PW - 26, top + 28, '✕', {
      fontFamily: FONT_BODY,
      fontSize: '20px',
      fontStyle: '800',
      color: '#3c3650',
    })
    .setOrigin(0.5)
    .setPadding(12, 8, 12, 8)
    .setInteractive({ useHandCursor: true });
  root.add([shade, panel, title, xBtn]);

  // --- sekmeler ---
  let cur = tabs[0];
  const tw = (PW - 28) / tabs.length,
    ty = top + HEAD + TAB / 2;
  const tabBg = scene.add.rectangle(cx, ty, PW - 24, TAB, 0xe2dbcb);
  root.add(tabBg);
  const tabItems = tabs.map((name, i) => {
    const x = left + 14 + tw * i + tw / 2;
    const bg = scene.add
      .rectangle(x, ty, tw - 4, TAB - 6, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    const t = scene.add
      .text(x, ty, name, { fontFamily: FONT_BODY, fontSize: '14px', fontStyle: '800', color: '#6b6480' })
      .setOrigin(0.5);
    const go = () => {
      if (cur === name) return;
      cur = name;
      paintTabs();
      drawRows();
    };
    bg.on('pointerup', go);
    focusable(scene, bg, go, { id: `settab:${name}` });
    root.add([bg, t]);
    return { name, bg, t };
  });
  const paintTabs = () =>
    tabItems.forEach((it) => {
      const on = it.name === cur;
      it.bg.setFillStyle(on ? 0x1b1724 : 0x000000, on ? 1 : 0);
      it.t.setColor(on ? COL.postit : '#6b6480');
    });
  paintTabs();

  // --- satırlar (sekme değişince yeniden kurulur) ---
  const body = scene.add.container(0, 0);
  root.add(body);
  const rowTop = top + HEAD + TAB + 14;
  const drawRows = () => {
    body.removeAll(true);
    rows
      .filter((r) => r.tab === cur)
      .forEach((r, i) => {
        const y = rowTop + i * ROW + ROW / 2;
        const hit = scene.add
          .rectangle(cx, y, PW - 24, ROW - 8, r.danger ? 0xf3d9d6 : 0xe9e3d6)
          .setInteractive({ useHandCursor: true });
        const tx = left + (r.icon ? 46 : 22);
        const parts: Phaser.GameObjects.GameObject[] = [hit];
        if (r.icon) parts.push(iconImage(scene, r.icon, left + 28, y, 18, ''));
        const lt = scene.add
          .text(tx, r.hint ? y - 8 : y, r.label, {
            fontFamily: FONT_BODY,
            fontSize: '15px',
            fontStyle: '700',
            color: r.danger ? '#b3263a' : COL.paperInk,
          })
          .setOrigin(0, 0.5);
        parts.push(lt);
        if (r.hint)
          parts.push(
            scene.add
              .text(tx, y + 10, r.hint, { fontFamily: FONT_BODY, fontSize: '11px', color: '#6b6480' })
              .setOrigin(0, 0.5),
          );
        // sağ taraf: anahtar ya da metin
        const rx = left + PW - 22;
        const sw = scene.add.graphics();
        const vt = scene.add
          .text(rx, y, '', { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: '#3c3650' })
          .setOrigin(1, 0.5);
        const paint = () => {
          sw.clear();
          if (r.on) {
            // pixel anahtar 36×20: açık = yeşil, topuz sağda
            const on = r.on(),
              x0 = rx - 36,
              y0 = y - 10;
            sw.fillStyle(0x15171c).fillRect(x0 - 1, y0 - 1, 38, 22);
            sw.fillStyle(on ? 0x5be0a3 : 0x8a8398).fillRect(x0, y0, 36, 20);
            sw.fillStyle(0xf4f0e6).fillRect(on ? x0 + 18 : x0 + 2, y0 + 2, 16, 16);
            sw.fillStyle(0x15171c).fillRect(on ? x0 + 17 : x0 + 18, y0 + 2, 1, 16);
            vt.setText('');
          } else vt.setText(r.value ? r.value() : '›').setColor(r.danger ? '#b3263a' : '#3c3650');
          // değer yazısı etiketin üstüne binmesin
          for (let f = 13; f >= 10 && vt.x - vt.width < lt.x + lt.width + 10; f--) vt.setFontSize(f);
        };
        paint();
        const tap = () => {
          r.onTap();
          if (hit.active) paint();
        };
        hit.on('pointerup', tap);
        focusable(scene, hit, tap, { id: `set:${r.label}` });
        parts.push(sw, vt);
        body.add(parts);
      });
  };
  drawRows();

  const close = () => root.destroy();
  markModal(scene, root, tabItems[0].bg); // açıkken arkadaki öğeler klavyeyle gezilmez / tetiklenmez
  const esc = () => close();
  scene.input.keyboard?.once('keydown-ESC', esc);
  root.once('destroy', () => scene.input.keyboard?.off('keydown-ESC', esc));
  root.add(button(scene, cx, top + PH - 36, PW - 24, 44, 'Kapat', close));
  shade.on('pointerup', close);
  xBtn.on('pointerup', close);
  return root;
}
