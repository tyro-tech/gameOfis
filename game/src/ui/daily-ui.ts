import Phaser from 'phaser';
import { KIT } from './kit-ink';
import { PERSONA, DAYS, clockStr } from '../data';
import { uiInsets as insets } from '../platform/screen';
import { view } from '../platform/screen';
import { dailyText, dateLabel, type DailyEnd, type DailyPlan } from '../systems/daily';
import { Flow } from '../systems/flow-director';
import { Save } from '../systems/save';
import { frame } from './frames';
import { focusScope, onBack } from './keys';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/** Vaka sonu mesajı (`GameScene` 'over' olayının `daily` alanı). */
export type DailyOverMsg = DailyEnd & { plan: DailyPlan };

const tr = (n: number) => n.toLocaleString('tr-TR');

/**
 * R21 Vaka tutanağı (UIScene.showOver'ın Vaka dalı; mesai tutanağının kâğıdı ve düğme düzeni): puan (büyük) + devir,
 * çıkış saati, seviye; bugünün en iyisi / yeni en iyi; seri; prim (ilk denemede ×0,5, sonra 0) + kural satırı.
 * Birincil 52 px "TEKRAR DENE" (tek dokunuş, aynı vaka), ikincil 44 px "Ana menü" (Esc). 450 ms kaza koruması.
 */
export function dailyOver(scene: Phaser.Scene, d: DailyOverMsg, win: boolean, t: number, level: number) {
  const { width: W, height: H } = view(scene),
    cw = Math.min(390, W - 24),
    left = -cw / 2 + 18,
    inner = cw - 36,
    ink = COL.paperInk,
    muted = '#6b6480';
  let armed = false;
  const guard = (fn: () => void) => () => {
    if (armed) fn();
  };
  const c = scene.add
    .container(W / 2, 0)
    .setDepth(30)
    .setName('dailyOver');
  c.add(
    scene.add
      .rectangle(-W / 2, 0, W, H, 0x0e0c16, 0.86)
      .setOrigin(0)
      .setInteractive(),
  );
  const parts: Phaser.GameObjects.GameObject[] = [];
  let y = 18;
  const put = <T extends Phaser.GameObjects.Text>(o: T, gap = 6) => {
    o.setY(y);
    parts.push(o);
    y += o.height + gap;
    return o;
  };
  const txt = (s: string, size: number, color: string, style = '800', font = FONT_BODY) =>
    scene.add.text(left, 0, s, { fontFamily: font, fontSize: `${size}px`, fontStyle: style, color });
  put(
    txt(
      `${dailyText('daily.menu').toLocaleUpperCase('tr')} · ${dateLabel(d.plan.key)}`,
      12,
      muted,
    ).setLetterSpacing(1),
  );
  put(
    scene.add.text(left, 0, win ? 'Mesai bitti!' : 'Yaka paça uğurlandınız', {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      color: ink,
      wordWrap: { width: inner - 90 },
    }),
    4,
  );
  put(txt(`${PERSONA[d.plan.persona].lakap} · ${DAYS[d.plan.dayIdx]}`, 13, '#3c3650', '700'), 12);
  // puan (büyük) + devir · çıkış · seviye
  parts.push(txt('Puan', 12, muted, '700').setY(y));
  const score = scene.add
    .text(left + inner, y - 8, tr(d.score), { fontFamily: FONT_PIX, fontSize: '32px', color: ink })
    .setOrigin(1, 0)
    .setName('dailyScore');
  parts.push(score);
  y += 34;
  const stats: [string, string][] = [
    ['Devir', tr(d.kills)],
    ['Çıkış saati', clockStr(t)],
    ['Seviye', String(level)],
  ];
  const sw = inner / 3;
  stats.forEach(([k, v], i) => {
    parts.push(
      scene.add.text(left + i * sw, y, k, { fontFamily: FONT_BODY, fontSize: '12px', color: muted }),
      scene.add.text(left + i * sw, y + 15, v, { fontFamily: FONT_PIX, fontSize: '16px', color: ink }),
    );
  });
  y += 44;
  // bugünün en iyisi + seri (rakam ve işaretle de taşınır: renk tek başına değil)
  parts.push(scene.add.rectangle(left, y, inner, 1, 0xcfc6ae).setOrigin(0));
  y += 8;
  put(
    txt(
      d.newBest ? `★ ${dailyText('daily.end.best')}` : dailyText('daily.end.same', { n: d.best }),
      14,
      d.newBest ? '#1d5c37' : ink,
    ).setName('dailyBest'),
    4,
  );
  put(txt(dailyText('daily.streak', { n: d.streak }), 12, muted, '700'), 10);
  // prim: ilk denemede ×0,5 (K16), sonra 0; kural satırı her zaman
  parts.push(txt('Prim', 12, muted, '400').setY(y));
  parts.push(
    scene.add
      .text(left + inner, y - 5, `+₺${tr(d.prim)}`, {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: d.prim > 0 ? '#1f8a4c' : '#8a8399',
      })
      .setOrigin(1, 0)
      .setName('dailyPrim'),
  );
  y += 24;
  put(
    txt(dailyText('daily.rule'), 12, '#a0642a', 'italic', FONT_BODY)
      .setWordWrapWidth(inner)
      .setName('dailyRule'),
    4,
  );
  put(
    scene.add.text(left, 0, `Kasa: ₺${Save.data.gold.toLocaleString('tr')}`, {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      fontStyle: '700',
      color: ink,
    }),
    10,
  );
  const bh = y + 132,
    top = Math.max(12 + insets().top, (H - bh) / 2);
  const paper = frame(scene, 0, top + bh / 2, cw, bh, 'paper');
  const stamp = scene.add
    .text(cw / 2 - 18, top + 40, win ? 'ONAYLANDI' : 'REDDEDİLDİ', {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      color: win ? '#1f8a4c' : '#d63a52',
      padding: { x: 6, y: 3 },
    })
    .setOrigin(1, 0.5)
    .setAngle(-12);
  const sb = stamp.getBounds();
  const box = scene.add
    .rectangle(stamp.x - sb.width / 2, stamp.y, sb.width + 4, sb.height + 2)
    .setStrokeStyle(2, win ? 0x1f8a4c : 0xd63a52)
    .setAngle(-12);
  c.add([paper, box, stamp]);
  for (const o of parts) (o as Phaser.GameObjects.Text).setY((o as Phaser.GameObjects.Text).y + top);
  c.add(parts);
  // tek dokunuşla yeniden deneme (aynı vaka; prim artık 0)
  const again = button(
    scene,
    0,
    top + bh - 98,
    inner,
    52,
    'TEKRAR DENE',
    guard(() => Flow.send(scene, { type: 'retry', data: { persona: d.plan.persona, daily: d.plan } })),
    true,
    'reroll',
  ).setName('dailyAgain');
  const menu = guard(() => Flow.send(scene, { type: 'quit' }));
  const back = button(scene, 0, top + bh - 38, inner, 44, 'Ana menü', menu, false);
  c.add([again, back]);
  onBack(scene, menu);
  [again, back].forEach((b) => b.setAlpha(0.6));
  scene.time.delayedCall(450, () => {
    armed = true;
    [again, back].forEach((b) => b.active && b.setAlpha(1));
  });
  focusScope(scene, c, again, true);
  return c;
}

/**
 * Başlık satırı (UX `docs/ux/faz3-goals-screens.md` §5, kare 11/12): 44 px ikincil düğme, mod seçicinin altında,
 * Özlük · Sicil · Ayarlar'ın üstünde. Sol: takvim + "Günün Vakası" + kısa tarih; altında kural satırı (prim ×0,5
 * ilk denemede · hedef ilerlemez). Sağ: oynanmadıysa "henüz oynanmadı" (sarı), oynandıysa "✓ bugün N puan" (yeşil);
 * altında seri. Dokununca (Enter) Vaka başlar; tekrar dokunuş yeniden dener.
 */
export function dailyTitleRow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  row: { played: boolean; best: number; streak: number },
  key: string,
  onTap: () => void,
) {
  const c = button(scene, x, y, w, h, '', onTap, false).setName('dailyRow');
  const L = -w / 2 + 12,
    R = w / 2 - 16;
  const t = (s: string, px: number, color: string, ox: number, oy: number, style = '800') =>
    scene.add
      .text(0, oy, s, { fontFamily: FONT_BODY, fontSize: `${px}px`, fontStyle: style, color })
      .setOrigin(ox, 0.5);
  let x0 = L;
  if (scene.textures.exists('ic_takvim')) {
    const im = scene.add.image(L, -2, 'ic_takvim').setOrigin(0, 0.5);
    c.add(im);
    x0 = L + im.width + 8;
  }
  const name = t(dailyText('daily.menu'), 15, COL.paperInk, 0, -11).setX(x0),
    date = t(dateLabel(key), 12, KIT.soft, 0, -10, '600').setX(x0 + name.width + 6),
    rule = t(dailyText('daily.rule'), 12, KIT.soft, 0, 5, '700').setX(x0),
    state = row.played
      ? t(`✓ ${dailyText('daily.today', { n: row.best })}`, 13, KIT.good, 1, -11).setX(R)
      : t(dailyText('daily.none'), 12, '#7a5a10', 1, -10).setX(R),
    streak = t(
      row.streak ? dailyText('daily.streak', { n: row.streak }) : '',
      12,
      KIT.soft,
      1,
      5,
      '700',
    ).setX(R);
  state.setName('dailyState');
  c.add([name, date, rule, state, streak]);
  // dar ekran: önce tarih, sonra seri düşer (kural satırı ve durum kalır)
  if (date.x + date.width > R - state.width - 8) date.setVisible(false);
  if (rule.x + rule.width > R - streak.width - 8) streak.setVisible(false);
  // T34A: okunurluk tabanı 12; küçültmek yerine sona "…"
  for (let s = rule.text; s.length > 1 && rule.x + rule.width > R;)
    rule.setText((s = s.slice(0, -1)).trimEnd() + '…');
  return c;
}
