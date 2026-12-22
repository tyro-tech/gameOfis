import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { KIT } from './kit-ink';
import { panel as part } from './kit-parts';
import { backLabel } from './back-box';
import { focusable, markModal } from './keys';
import { splitTwo } from './bubble-place';
import { iconImage } from './icons';
import { playtestToggle } from './playtest-panel';
import { SETTINGS_COLS2_W as COLS2_W, settingsCols } from './layout';
import {
  STEP_BTN,
  touchRect,
  TEXT_GAP,
  fitRowText,
  stepLeft,
  stepValueW,
  type Measure,
  type RowText,
} from './settings-fit';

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
  onTap?: () => void;
  /** düzey satırı (ses düzeyi): 0–1, 5 adım; − / + ya da bloğa dokunarak */
  level?: { get: () => number; set: (v: number) => void };
  /** adımlı seçim satırı: ◀ değer ▶ (44×44 dokunma; uçlarda durur). `values`: olası değerler (seçici en genişine
   * göre daralır, açıklamaya yer kalır; yoksa sabit 104) */
  step?: { get: () => string; prev: () => void; next: () => void; values?: readonly string[] };
}
const STEPS = 5;
/** düzey kontrolünün genişliği (− ▮▮▮▮▮ +, sağ kenardan; `levelRow` ile aynı ölçüler) */
const LEVEL_W = 30 + 6 + (5 * 11 + 4 * 3) + 6 + 30;

/**
 * Ayarlar paneli (başlıktaki ⚙️). Cenk 2026-12-01: "ayarlar ekranı çok kalabalık, en son aşağı kadar gidiyor":
 * 11 satırlık tek liste yerine üç sekme (Oyun · Erişim · Kayıt), sekme başına en çok 4 satır. Açık/kapalı
 * satırlar pixel anahtar, eylem satırları "›", geri alınamaz olan kırmızı. Panel yüksekliği en dolu sekmeye göre
 * sabit (sekme değişince zıplamaz). Zemine, ✕'e, "‹ Geri"ye ya da Esc'e basınca kapanır.
 * PC: oklarla gezilir (sekme satırında Sol/Sağ sekme değiştirir), Enter seçer.
 * Kısa geniş ekranda (PC 1366×768 → mantıksal 683×384) tek sütun sığmıyorsa satırlar iki sütuna dizilir
 * (`settingsCols`; panel 664'e kadar genişler, sütun sırası yukarıdan aşağı); telefon hep tek sütun.
 */
export function openSettings(scene: Phaser.Scene, W: number, H: number, rows: SettingRow[], tabs: string[]) {
  const maxRows = Math.max(...tabs.map((t) => rows.filter((r) => r.tab === t).length)),
    TAB = 36,
    HEAD = 52,
    cols = settingsCols(W, H, maxRows),
    per = Math.ceil(maxRows / cols),
    // T34B: kısa ekranda (PC 683×384, 2 sütun × 4 satır) satır 54'ten en çok 44'e (dokunma hedefi) kısalır
    ROW = Math.max(44, Math.min(54, Math.floor((H - 16 - (HEAD + TAB + 14 + 70)) / per))),
    PW = cols === 2 ? Math.min(COLS2_W, W - 32) : Math.min(340, W - 32),
    colW = (PW - 24 - 8 * (cols - 1)) / cols,
    PH = HEAD + TAB + 14 + per * ROW + 70,
    cx = W / 2,
    cy = Math.max(PH / 2 + 12, H / 2),
    top = cy - PH / 2,
    left = cx - PW / 2;
  const root = scene.add.container(0, 0).setDepth(60);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.78).setOrigin(0).setInteractive();
  // arayüz v3: karton dosya; sekmeler dosya sekmesi, açık sekme altındaki kâğıtla birleşir (ui/kit-parts.ts)
  const panel = scene.add.rectangle(cx, cy, PW, PH, COL.paper, 0.001).setInteractive(),
    sheetTop = top + HEAD + TAB - 3,
    folder = part(scene, 'folder', left, top, PW + 3, PH + 4),
    offTabs = scene.add.container(0, 0),
    page = part(scene, 'paper', left + 8, sheetTop, PW - 20, top + PH - 11 - sheetTop),
    onTabs = scene.add.container(0, 0);
  const title = scene.add
    .text(left + 18, top + 16, 'Ayarlar', { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk })
    .setOrigin(0, 0);
  // ✕ (sağ üst, 44 px dokunma alanı)
  const xBtn = scene.add
    .text(left + PW - 26, top + 28, '✕', {
      fontFamily: FONT_BODY,
      fontSize: '20px',
      fontStyle: '800',
      color: COL.paperInk,
    })
    .setOrigin(0.5)
    .setPadding(12, 8, 12, 8)
    .setInteractive({ useHandCursor: true });
  root.add([shade, panel, folder, offTabs, page, onTabs, title, xBtn]);
  // T23 gizli anahtar: başlığa 5 dokunuş playtest kaydını açar; açıkken "Kayıt ›" çipi (ui/playtest-panel.ts)
  playtestToggle(scene, root, title, {
    chip: { x: left + PW - 96, y: top + 28 },
    toast: { x: cx, y: top + HEAD + TAB / 2 },
    W,
    H,
  });

  // --- sekmeler ---
  let cur = tabs[0];
  // sekme eni yazısına göre: altı sekme 320 pt'te de 12 px tabanında, kesilmeden sığar (kısa "Ses" en az 38)
  const ty = top + HEAD + TAB / 2,
    tabLay = tabWidths(scene, tabs, PW - 24),
    ov = tabLay.px <= 12 ? 1.5 : -1; // dar ekranda komşu sekmeler konturu paylaşır (yazıya yer kalır)
  const tabItems = tabs.map((name, i) => {
    const tw = tabLay.w[i],
      x = left + 11 + tabLay.w.slice(0, i).reduce((a, v) => a + v, 0) + tw / 2;
    const tr = touchRect(tw - 4, TAB - 6), // görünür 30 px, dokunma alanı ≥ 44 (T33)
      bg = scene.add.rectangle(x, ty, tw - 4, TAB - 6, 0x000000, 0).setInteractive({
        hitArea: new Phaser.Geom.Rectangle(tr.x, tr.y, tr.w, tr.h),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    const t = scene.add
      .text(x, ty, name, {
        fontFamily: FONT_BODY,
        fontSize: `${tabLay.px}px`,
        fontStyle: '800',
        color: COL.paperInk,
      })
      .setOrigin(0.5);
    const faceOn = part(scene, 'tab_on', x - tw / 2 - ov, ty - TAB / 2 - 4, tw + 2 * ov, TAB + 4),
      faceOff = part(scene, 'tab_off', x - tw / 2 - ov, ty - TAB / 2, tw + 2 * ov, TAB);
    onTabs.add(faceOn);
    offTabs.add(faceOff);
    const go = () => {
      if (cur === name) return;
      cur = name;
      paintTabs();
      drawRows();
    };
    bg.on('pointerup', go);
    focusable(scene, bg, go, { id: `settab:${name}` });
    root.add([bg, t]);
    return { name, bg, t, faceOn, faceOff };
  });
  const paintTabs = () =>
    tabItems.forEach((it) => {
      const on = it.name === cur;
      it.faceOn.setVisible(on);
      it.faceOff.setVisible(!on);
      it.t.setY(ty + (on ? 1 : 2));
    });
  paintTabs();

  // --- satırlar (sekme değişince yeniden kurulur) ---
  const body = scene.add.container(0, 0);
  root.add(body);
  const rowTop = top + HEAD + TAB + 14,
    left0 = left;
  // T16: yazı ölçer (tek gizli metin; satır yazıları kontrolün sol kenarını geçmesin, ui/settings-fit.ts)
  const probe = scene.add.text(0, 0, '', { fontFamily: FONT_BODY }).setVisible(false);
  root.add(probe);
  const measure: Measure = (t, px, bold) =>
    probe
      .setFontSize(px)
      .setFontStyle(bold ? '800' : '')
      .setText(t).width;
  const drawRows = () => {
    body.removeAll(true);
    const tabRows = rows.filter((r) => r.tab === cur),
      // sütunda ikonlu satır varsa ikonsuzlar da aynı hizada başlar (boş ikon yeri; UX denetimi 2026-12-01 #7)
      iconCol = (c: number) => tabRows.some((r, j) => r.icon && Math.floor(j / per) === c);
    tabRows.forEach((r, i) => {
      // sütun: tek sütunda panelin kendisi; iki sütunda her sütun kendi "sol"u ve genişliğiyle aynı çizimi kullanır
      const col = Math.floor(i / per),
        left = left0 + col * (colW + 8),
        PW = colW + 24,
        cx = left + PW / 2;
      const y = rowTop + (i % per) * ROW + ROW / 2;
      const hit = scene.add
        .rectangle(cx, y, PW - 24, ROW - 8, COL.paper, 0.001)
        .setInteractive({ useHandCursor: true });
      // form satırı: kâğıtta gömük hücre; geri alınamaz olan pembe hücre + kırmızı kontur
      body.add(
        part(scene, r.danger ? 'row_red' : 'row', cx - PW / 2 + 16, y - ROW / 2 + 3, PW - 38, ROW - 6),
      );
      const tx = left + (iconCol(col) ? 46 : 22);
      const parts: Phaser.GameObjects.GameObject[] = [hit];
      if (r.icon) parts.push(iconImage(scene, r.icon, left + 28, y, 18, ''));
      const lt = scene.add
        .text(tx, y, r.label, {
          fontFamily: FONT_BODY,
          fontSize: '15px',
          fontStyle: '800',
          color: r.danger ? KIT.bad : COL.paperInk,
        })
        .setOrigin(0, 0.5);
      parts.push(lt);
      const ht = r.hint
        ? scene.add
            .text(tx, y, r.hint, { fontFamily: FONT_BODY, fontSize: '14px', color: KIT.soft })
            .setPadding(0, 0, 0, 4) // iki satırda ç/ş/g kuyruğu kesilmesin
            .setOrigin(0, 0)
        : null;
      if (ht) parts.push(ht);
      // T16: etiket + açıklama kontrolün soluna sığar (küçül → iki satır); `ctrlL` kontrolün sol kenarı
      const fitText = (ctrlL: number) => {
        const f: RowText = fitRowText(r.label, r.hint, ctrlL - TEXT_GAP - tx, measure);
        applyText(f);
        return f.ok;
      };
      const applyText = (f: RowText) => {
        lt.setFontSize(f.labelPx)
          .setText(f.label ? f.label.join('\n') : r.label)
          .setLineSpacing(f.label ? -2 : 0)
          .setY(y + f.labelDy);
        if (ht) {
          ht.setFontSize(f.hintPx).setText(f.hint.join('\n'));
          const m = ht.getTextMetrics(),
            lh = m.ascent + m.descent;
          // satır aralığı `hintPitch`; ilk satırın ortası y + hintDy
          ht.setLineSpacing(f.hint.length > 1 ? f.hintPitch - lh : 0).setY(Math.round(y + f.hintDy - lh / 2));
        }
      };
      // sağ taraf: düzey kontrolü, anahtar ya da metin
      const rx = left + PW - 30;
      if (r.level) {
        fitText(rx - LEVEL_W);
        parts.push(...levelRow(scene, rx, y, r.level, r.label));
        body.add(parts);
        return;
      }
      if (r.step) {
        const vw = stepValueW(r.step.values, measure);
        fitText(stepLeft(rx, vw));
        parts.push(...stepRow(scene, rx, y, r.step, r.label, vw));
        body.add(parts);
        return;
      }
      const sw = scene.add.graphics();
      const vt = scene.add
        .text(rx, y, '', { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: COL.paperInk })
        .setOrigin(1, 0.5)
        .setAlign('right');
      const paint = () => {
        sw.clear();
        if (r.on) {
          // pixel anahtar 36×20: açık = yeşil, topuz sağda
          const on = r.on(),
            x0 = rx - 36,
            y0 = y - 10;
          // kontur (köşesi kırık), ray, düğme: krem kare + mürekkep kontur + alt gölge
          sw.fillStyle(0x15171c)
            .fillRect(x0 + 1, y0 - 2, 34, 24)
            .fillRect(x0 - 1, y0, 38, 20);
          sw.fillStyle(on ? 0x5fcf97 : 0xa89f8c).fillRect(x0 + 1, y0, 34, 20);
          sw.fillStyle(on ? 0x2f9a66 : 0x857c6b).fillRect(x0 + 1, y0, 34, 3);
          const k = on ? x0 + 17 : x0 - 1;
          sw.fillStyle(0x15171c).fillRect(k, y0 - 2, 20, 24);
          sw.fillStyle(0xfbf3df).fillRect(k + 2, y0, 16, 20);
          sw.fillStyle(0xe0d1ae).fillRect(k + 2, y0 + 17, 16, 3);
          vt.setText('');
          fitText(rx - 39);
          return;
        }
        const v = r.value ? r.value() : '›';
        vt.setText(v)
          .setColor(r.danger ? KIT.bad : COL.paperInk)
          .setFontSize(13)
          .setLineSpacing(0);
        // değer yazısı etiketin üstüne binmesin: önce değer küçülür, kalan yere etiket + açıklama sığar; yine
        // sıkışıyorsa uzun değer iki satıra kırılır (sağa yaslı)
        if (vt.x - vt.width < tx + measure(r.label, 15, true) + 10) vt.setFontSize(12);
        if (!fitText(vt.x - vt.width) && v.includes(' ')) {
          vt.setText(splitTwo(v, (t) => measure(t, 12, true), 0).join('\n'))
            .setFontSize(12)
            .setLineSpacing(-2);
          fitText(vt.x - vt.width);
        }
      };
      paint();
      const tap = () => {
        r.onTap?.();
        if (hit.active) paint();
      };
      hit.on('pointerup', tap);
      focusable(scene, hit, tap, { id: `set:${r.label}` });
      parts.push(sw, vt);
      body.add(parts);
    });
  };
  drawRows();
  // T34B: satırı dışarıdan yeniden kur (tuş atama: "Tuşa bas…", çakışma uyarısı açıklamada)
  root.setData('redraw', () => {
    if (body.active) drawRows();
  });

  const close = () => root.destroy();
  markModal(scene, root, tabItems[0].bg); // açıkken arkadaki öğeler klavyeyle gezilmez / tetiklenmez
  const esc = () => close();
  scene.input.keyboard?.once('keydown-ESC', esc);
  root.once('destroy', () => scene.input.keyboard?.off('keydown-ESC', esc));
  root.add(button(scene, cx - 2, top + PH - 42, PW - 48, 46, backLabel('Geri'), close)); // T31: "Kapat" yerine Geri (menü diliyle aynı)
  shade.on('pointerup', close);
  xBtn.on('pointerup', close);
  return root;
}

/** Sekme enleri: yazı 14 → 12 px, kalan yer eşit pay; en dar sekme 38 px. */
function tabWidths(scene: Phaser.Scene, tabs: string[], room: number) {
  const MIN = 38,
    t = scene.add.text(0, 0, '', { fontFamily: FONT_BODY, fontStyle: '800' }).setVisible(false);
  /** `px` boyunda enler; `pad` geniş sekmelerin yazı dışı payı */
  const at = (px: number) => {
    const ws = tabs.map((n) => t.setFontSize(px).setText(n).width);
    // kısa sekmeler tabana oturur, kalan pay ötekilere bölünür
    let pad = (room - ws.reduce((a, v) => a + v, 0)) / tabs.length;
    for (let k = 0; k < 3; k++) {
      const wide = ws.filter((v) => v + pad >= MIN);
      pad =
        (room - MIN * (tabs.length - wide.length) - wide.reduce((a, v) => a + v, 0)) /
        Math.max(1, wide.length);
    }
    return { w: ws.map((v) => Math.max(MIN, v + pad)), px, pad };
  };
  let lay = at(14);
  for (let px = 13; lay.pad < 14 && px >= 12; px--) lay = at(px);
  t.destroy();
  return lay;
}

/**
 * Adımlı seçim (sağa yaslı): [◀] değer [▶]. Ok kutuları 32 px görünür, 44×44 dokunma alanı; değer ortada,
 * en uzun değere göre sabit genişlik `VW` (değişince zıplamaz; `settings-fit.ts stepValueW`).
 */
function stepRow(
  scene: Phaser.Scene,
  right: number,
  y: number,
  st: { get: () => string; prev: () => void; next: () => void },
  label: string,
  VW: number,
) {
  const BTN = STEP_BTN,
    nextX = right - BTN / 2,
    prevX = nextX - BTN / 2 - VW - BTN / 2,
    objs: Phaser.GameObjects.GameObject[] = [];
  const vt = scene.add
    .text(prevX + BTN / 2 + VW / 2, y, '', {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: COL.paperInk,
    })
    .setOrigin(0.5);
  const paint = () => {
    vt.setText(st.get()).setFontSize(13);
    for (let f = 12.5; vt.width > VW - 4 && f >= 12; f -= 0.5) vt.setFontSize(f);
  };
  const btn = (x: number, txt: string, fn: () => void, id: string) => {
    objs.push(part(scene, 'cream', x - BTN / 2, y - BTN / 2, BTN + 2, BTN + 2));
    const b = scene.add.rectangle(x, y, BTN, BTN, 0xffffff, 0.001).setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-6, -6, BTN + 12, BTN + 12),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    const t = scene.add
      .text(x, y - 1, txt, { fontFamily: FONT_BODY, fontSize: '14px', fontStyle: '800', color: COL.paperInk })
      .setOrigin(0.5);
    const go = () => {
      fn();
      if (vt.active) paint();
    };
    b.on('pointerup', go);
    focusable(scene, b, go, { id });
    objs.push(b, t);
  };
  btn(prevX, '◀', st.prev, `set:${label}:<`);
  btn(nextX, '▶', st.next, `set:${label}:>`);
  objs.push(vt);
  paint();
  return objs;
}

/**
 * Düzey kontrolü (sağa yaslı): [−] ▮▮▮▯▯ [+]. Bloğa dokununca o düzey (dolu ilk bloğa yeniden dokunmak sıfırlar);
 * − / + birer adım (klavyede odaklanabilir). Değer değişince bloklar hemen boyanır.
 */
function levelRow(
  scene: Phaser.Scene,
  right: number,
  y: number,
  lv: { get: () => number; set: (v: number) => void },
  label: string,
) {
  const BW = 11,
    BH = 14,
    GAP = 3,
    BTN = 30,
    blocksW = STEPS * BW + (STEPS - 1) * GAP,
    plusX = right - BTN / 2,
    x0 = plusX - BTN / 2 - 6 - blocksW,
    minusX = x0 - 6 - BTN / 2;
  const objs: Phaser.GameObjects.GameObject[] = [];
  const g = scene.add.graphics();
  const n = () => Math.round(lv.get() * STEPS);
  const paint = () => {
    g.clear();
    for (let i = 0; i < STEPS; i++) {
      const bx = x0 + i * (BW + GAP),
        on = i < n();
      g.fillStyle(0x15171c).fillRect(bx, y - BH / 2 - 2, BW, BH + 4);
      g.fillStyle(on ? 0xffd23f : 0xe0d1ae).fillRect(bx + 2, y - BH / 2, BW - 4, BH);
      if (on) g.fillStyle(0xe7a41c).fillRect(bx + 2, y + BH / 2 - 3, BW - 4, 3);
    }
  };
  const setN = (k: number) => {
    lv.set(Math.max(0, Math.min(STEPS, k)) / STEPS);
    paint();
  };
  const btn = (x: number, txt: string, fn: () => void, id: string) => {
    const tr = touchRect(BTN, BTN), // görünür 30, dokunma alanı 44×44 (T33)
      b = scene.add.rectangle(x, y, BTN, BTN, 0xffffff, 0.001).setInteractive({
        hitArea: new Phaser.Geom.Rectangle(tr.x, tr.y, tr.w, tr.h),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });
    const t = scene.add
      .text(x, y - 1, txt, { fontFamily: FONT_BODY, fontSize: '18px', fontStyle: '800', color: COL.paperInk })
      .setOrigin(0.5);
    b.on('pointerup', fn);
    focusable(scene, b, fn, { id });
    objs.push(part(scene, 'cream', x - BTN / 2, y - BTN / 2, BTN + 2, BTN + 2), b, t);
  };
  btn(minusX, '−', () => setN(n() - 1), `set:${label}:-`);
  btn(plusX, '+', () => setN(n() + 1), `set:${label}:+`);
  for (let i = 0; i < STEPS; i++) {
    const z = scene.add
      .zone(x0 + i * (BW + GAP) - GAP / 2, y - 18, BW + GAP, 36)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    z.on('pointerup', () => setN(n() === i + 1 && i === 0 ? 0 : i + 1));
    objs.push(z);
  }
  objs.push(g);
  paint();
  return objs;
}
