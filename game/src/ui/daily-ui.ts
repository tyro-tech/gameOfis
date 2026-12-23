import Phaser from 'phaser';
import { KIT, num } from './kit-ink';
import { panel } from './kit-parts';
import { earnBox, verdict } from './kit-sheet';
import { PERSONA, DAYS, clockStr, type PersonaId } from '../data';
import { uiInsets as insets } from '../platform/screen';
import { view } from '../platform/screen';
import { dailyText, dateLabel, type DailyEnd, type DailyPlan } from '../systems/daily';
import { Flow } from '../systems/flow-director';
import { Save } from '../systems/save';
import { bustKey, framePortrait } from './bust-face';
import type { SheetProbe } from './dossier-rows';
import { focusScope, markModal, onBack } from './keys';
import { BTN_H, GAP, PAD, boxOf, escTo, sheet } from './lobby-desk';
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
    muted: string = KIT.soft;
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
  // sonuç kaşesi başlığın yanında: üstteki tarih satırına değmez (320 px), başlık kaşeye göre kırılır
  const stamp = verdict(scene, 0, 0, win ? 'ONAYLANDI' : 'REDDEDİLDİ', win, Math.min(150, inner * 0.44)),
    head = put(
      scene.add.text(left, 0, win ? 'Mesai bitti!' : 'Yaka paça uğurlandınız', {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: ink,
        wordWrap: { width: inner - stamp.width - 4 },
      }),
      4,
    ),
    stampY = Math.round(Math.max(head.y + head.height / 2, head.y + stamp.height / 2 - 2));
  put(txt(`${PERSONA[d.plan.persona].lakap} · ${DAYS[d.plan.dayIdx]}`, 13, '#3c3650', '700'), 12);
  // puan (büyük) + prim; altında devir · çıkış · seviye
  const e = earnBox(
    scene,
    left,
    y,
    inner,
    { k: 'Puan', v: tr(d.score), color: ink },
    [{ k: 'Prim', v: `+₺${tr(d.prim)}` }],
    { good: win, bigShare: 0.6 },
  );
  e.val.setName('dailyScore');
  const prim = e.objs[e.objs.length - 1] as Phaser.GameObjects.Text;
  prim.setName('dailyPrim').setColor(d.prim > 0 ? KIT.good : muted);
  parts.push(...e.objs);
  y += e.h + 10;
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
  parts.push(scene.add.rectangle(left, y, inner, 1, num(KIT.line)).setOrigin(0));
  y += 8;
  put(
    txt(
      d.newBest ? `★ ${dailyText('daily.end.best')}` : dailyText('daily.end.same', { n: d.best }),
      14,
      d.newBest ? KIT.good : ink,
    ).setName('dailyBest'),
    4,
  );
  put(txt(dailyText('daily.streak', { n: d.streak }), 12, muted, '700'), 10);
  // prim: ilk denemede ×0,5 (K16), sonra 0 (üstteki hücrede); kural satırı her zaman
  put(
    txt(dailyText('daily.rule'), 12, '#7a4a12', 'italic', FONT_BODY)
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
  c.add(panel(scene, 'paper', -cw / 2, top, cw + 3, bh + 4));
  c.add(stamp.setPosition(Math.round(cw / 2 - 12 - stamp.width / 2), top + stampY));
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
 * Başlıktaki "Vaka" düğmesinin açtığı kart (Cenk 2026-12-23: seçim ekranı kalabalıktı; kural satırı ekrandan buraya
 * indi): bugünün personeli, kural, durum + seri; "Vakayı oyna" ya da "Vazgeç" (Esc).
 */
export function dailySheet(
  scene: Phaser.Scene,
  o: { key: string; row: { played: boolean; best: number; streak: number }; persona: PersonaId },
  go: () => void,
  probe: SheetProbe,
) {
  const { width: W, height: H } = view(scene),
    w = Math.min(W - 32, 360),
    inner = w - PAD * 2,
    FACE = 64,
    objs: Phaser.GameObjects.GameObject[] = [];
  const t = (x: number, y: number, s: string, px: number, color: string, style = '800', font = FONT_BODY) => {
    const T = scene.add.text(x, y, s, {
      fontFamily: font,
      fontSize: `${px}px`,
      fontStyle: style,
      color,
      wordWrap: { width: inner - x },
    });
    objs.push(T);
    return T;
  };
  const face = scene.add.rectangle(0, 0, FACE, FACE, num(KIT.paperSh)).setOrigin(0);
  face.setStrokeStyle(2, num(KIT.ink));
  const im = scene.add.image(0, 0, bustKey(scene, o.persona)),
    X = FACE + 12,
    head = t(X, -2, dailyText('daily.menu'), 24, COL.paperInk, '700', FONT_PIX),
    who = t(X, head.y + head.height, `${dateLabel(o.key)} · ${PERSONA[o.persona].lakap}`, 13, COL.paperInk),
    about = t(0, Math.max(FACE, who.y + who.height) + 12, dailyText('daily.about'), 14, COL.paperInk),
    rule = t(0, about.y + about.height + 2, dailyText('daily.rule'), 13, KIT.soft, '700'),
    st = [
      o.row.played ? `✓ ${dailyText('daily.today', { n: o.row.best })}` : dailyText('daily.none'),
      ...(o.row.streak ? [dailyText('daily.streak', { n: o.row.streak })] : []),
    ].join(' · '),
    state = t(0, rule.y + rule.height + 8, st, 13, o.row.played ? KIT.good : '#7a5a10');
  const h = PAD + state.y + state.height + GAP * 2 + BTN_H * 2 + GAP + PAD,
    sh = sheet(scene, W, H, w, h, 'paper'),
    x0 = sh.x + PAD,
    y0 = sh.y + PAD,
    close = () => {
      sh.root.destroy();
      probe.open = probe.close = null;
    },
    bx = sh.x + w / 2,
    by = sh.y + h - PAD - BTN_H / 2,
    play = button(scene, bx, by - BTN_H - GAP, inner, BTN_H, dailyText('daily.go'), () => (close(), go())),
    no = button(scene, bx, by, inner, BTN_H, dailyText('daily.no'), close, false);
  for (const q of objs as Phaser.GameObjects.Text[]) q.setPosition(q.x + x0, q.y + y0);
  face.setPosition(x0, y0);
  framePortrait(im, x0, y0, FACE, FACE);
  sh.root.add([face, im, ...objs, play, no]);
  probe.open = 'daily';
  probe.close = boxOf(no, inner, BTN_H);
  markModal(scene, sh.root, play.list[0] as Phaser.GameObjects.GameObject);
  escTo(scene, sh.root, close);
  return sh.root;
}
