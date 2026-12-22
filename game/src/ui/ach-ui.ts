import Phaser from 'phaser';
import type { AchDef } from '../data';
import { achBand, achRows, achTitle, at, markAchSeen, type AchRowView } from '../systems/achievements';
import type { SaveData } from '../systems/save';
import { BAR, BAR_BG, INK, MUTED2, OK_BG, OK_GREEN, chip, dash2, glyph } from './goals-ui';
import { FONT_BODY, FONT_PIX } from './theme';

/**
 * Sicil "Başarımlar" sekmesi (Survivor 2, survivor-mode.md §7.3): 20 başarım, biten satır başlık + band + durum
 * ("açık" ya da oyunda karşılığı yoksa "kayıtta · yakında"), kilitli satır "???" + ipucu + sayaç çubuğu. Karnede
 * gösterilemeyen (en çok 3) başarımlar burada "YENİ" çipiyle bir kez görünür; sekmeye girince hepsi görülmüş sayılır.
 * Model saf `systems/achievements.ts achRows`; kaydı çağıran yazar (`sv` dışarıdan, mandal).
 */
const P = 18,
  BOX = 34,
  ROW_MIN = 64,
  GAP = 8;

function row(scene: Phaser.Scene, x: number, y: number, w: number, v: AchRowView) {
  const objs: Phaser.GameObjects.GameObject[] = [],
    tx = x + 8 + BOX + 10,
    cntW = v.done ? 0 : 64,
    tw = x + w - 10 - cntW - tx;
  const title = scene.add.text(tx, y + 9, v.title, {
    fontFamily: FONT_BODY,
    fontSize: '14px',
    fontStyle: '800',
    color: v.done ? INK : MUTED2,
    wordWrap: { width: tw - (v.fresh ? 44 : 0), useAdvancedWrap: true },
  });
  const line = scene.add.text(tx, title.y + title.height + 3, v.line, {
    fontFamily: FONT_BODY,
    fontSize: '12px',
    fontStyle: v.done ? '600' : '400',
    color: v.done ? OK_GREEN : MUTED2,
    wordWrap: { width: tw, useAdvancedWrap: true },
  });
  let bottom = line.y + line.height;
  const status = v.done
    ? scene.add.text(tx, bottom + 3, at(v.live ? 'live' : 'soon'), {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: v.live ? OK_GREEN : MUTED2,
      })
    : null;
  if (status) bottom = status.y + status.height;
  const h = Math.max(ROW_MIN, bottom + 10 - y);
  objs.push(scene.add.rectangle(x, y, w, h, v.done ? OK_BG : 0xe9e3d6).setOrigin(0));
  if (v.done) objs.push(scene.add.rectangle(x, y, 4, h, 0x1f8a4c).setOrigin(0));
  else objs.push(dash2(scene.add.graphics(), x, y, w, h));
  const by = y + Math.round((h - BOX) / 2);
  objs.push(scene.add.rectangle(x + 8, by, BOX, BOX, v.done ? 0x1f8a4c : 0xd2cab8).setOrigin(0));
  if (v.done) objs.push(glyph(scene, 'check', x + 8 + BOX / 2, by + BOX / 2, 0xffffff));
  else
    objs.push(
      scene.add
        .text(x + 8 + BOX / 2, by + BOX / 2, '?', {
          fontFamily: FONT_PIX,
          fontSize: '16px',
          color: '#5f5873',
        })
        .setOrigin(0.5),
    );
  objs.push(title, line);
  if (status) objs.push(status);
  if (v.fresh) objs.push(chip(scene, x + w - 10, y + 8, 'YENİ', '#d63a52').setOrigin(1, 0));
  if (!v.done) {
    const cx = x + w - 10 - cntW + 6,
      bw = cntW - 6,
      cy = y + Math.round(h / 2);
    objs.push(
      scene.add.rectangle(cx, cy + 6, bw, 4, BAR_BG).setOrigin(0, 0.5),
      scene.add
        .rectangle(cx, cy + 6, Math.max(0, Math.round((bw * v.n) / Math.max(1, v.need))), 4, BAR)
        .setOrigin(0, 0.5),
      scene.add
        .text(cx + bw, cy - 2, `${v.n.toLocaleString('tr-TR')}/${v.need.toLocaleString('tr-TR')}`, {
          fontFamily: FONT_PIX,
          fontSize: '16px',
          color: INK,
        })
        .setOrigin(1, 1),
    );
  }
  return { objs, h };
}

/**
 * Başarımlar gövdesi: başlık + `bitti/toplam`, satırlar. `fresh` yeniden çizimde korunur (sahne verisi). Döner:
 * içerik yüksekliği ve sekmeye girişte görülmüş sayılması gerekip gerekmediği (çağıran `Save.write`).
 */
export function achBody(
  scene: Phaser.Scene,
  c: Phaser.GameObjects.Container,
  left: number,
  cw: number,
  sv: SaveData,
): { h: number; marked: boolean } {
  const rows = achRows(sv),
    done = rows.filter((r) => r.done).length;
  let y = 18;
  const head = scene.add.text(left + P, y, at('tab'), { fontFamily: FONT_PIX, fontSize: '32px', color: INK });
  const cnt = chip(scene, left + cw - P, y + 10, `${done}/${rows.length}`).setOrigin(1, 0);
  c.add([head, cnt]);
  y += Math.ceil(head.height) + 12;
  // biten (yeni önce) → süren (en yakın önce)
  const order = [
    ...rows.filter((r) => r.done && r.fresh),
    ...rows.filter((r) => r.done && !r.fresh),
    ...rows.filter((r) => !r.done).sort((a, b) => b.n / b.need - a.n / a.need),
  ];
  for (const r of order) {
    const o = row(scene, left + P, y, cw - 2 * P, r);
    c.add(o.objs);
    y += o.h + GAP;
  }
  const marked = rows.some((r) => r.fresh);
  if (marked) markAchSeen(sv);
  return { h: y + 10, marked };
}

/**
 * Karne (tutanak) başarım bandı: tek koyu bant, başlık "SİCİLE İŞLENDİ", en çok `ACH.max` başarım (başlık + band
 * satırı), fazlası tek satır "+N kayıt daha Sicil'de." Yalnız Mülakat run'ı sonunda; oyun içinde duyuru yok.
 */
export function karneAchBand(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  shown: readonly AchDef[],
  more: number,
) {
  const objs: Phaser.GameObjects.GameObject[] = [],
    pad = 10,
    iw = w - 2 * pad - 6;
  const parts: Phaser.GameObjects.Text[] = [];
  let yy = y + pad;
  const head = scene.add
    .text(x + pad + 6, yy, at('band'), {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '900',
      color: '#ffd84d',
    })
    .setLetterSpacing(1.5);
  parts.push(head);
  yy += Math.ceil(head.height) + 6;
  for (const def of shown) {
    const t = scene.add.text(x + pad + 6, yy, achTitle(def), {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '800',
      color: '#f5f1ff',
      wordWrap: { width: iw, useAdvancedWrap: true },
    });
    yy += Math.ceil(t.height) + 1;
    const b = scene.add.text(x + pad + 6, yy, achBand(def), {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '600',
      color: '#c9c1e0',
      wordWrap: { width: iw, useAdvancedWrap: true },
    });
    yy += Math.ceil(b.height) + 6;
    parts.push(t, b);
  }
  if (more > 0) {
    const m = scene.add.text(x + pad + 6, yy, at('more', more), {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: '#5be0a3',
      wordWrap: { width: iw, useAdvancedWrap: true },
    });
    yy += Math.ceil(m.height) + 6;
    parts.push(m);
  }
  const h = yy - y + pad - 6;
  objs.push(
    scene.add.rectangle(x, y, w, h, 0x1e1a2b).setOrigin(0),
    scene.add.rectangle(x, y, 4, h, 0xffd84d).setOrigin(0),
    ...parts,
  );
  return { objs, h };
}
