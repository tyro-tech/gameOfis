/**
 * Survivor Mülakat Günü ekranları (ADR 0022; tasarım docs/design/survivor-mode.md §6, §3). Metin `survivor.json`
 * (CEO onaylı, `approvals/2026-12-17-survivor-intro.md`); burada yalnız çizim.
 *
 * - `ivCard`: run öncesi tek kart `POZİSYON · KAT · MÜLAKATÇI` + soru + köşede İÇ İLAN damgası. Süre GameScene'de
 *   (`IvRun.card`, dünya donuk); dokunuş / Enter / Space geçer.
 * - `ivHidden`: gizli son ("Sizi aradık."): telefon paneli + balon; dokunuş kapatır (tutanak altta bekler).
 */
import Phaser from 'phaser';
import { SURVIVOR } from '../data';
import { view } from '../platform/screen';
import type { GameScene } from '../scenes/GameScene';
import { markModal } from './keys';
import { KIT } from './kit-ink';
import { clip, panel, stampKey } from './kit-parts';
import { COL, FONT_BODY } from './theme';

/** Kartın satırları (saf; test ve kare aracı okur). */
export function ivCardLines(venue: string, first: boolean) {
  const v = SURVIVOR.venues[venue] ?? SURVIVOR.venues[SURVIVOR.venue];
  return {
    top: v?.top ?? '',
    q: v?.q ?? '',
    inner: first ? SURVIVOR.text.inner : null,
    stamp: SURVIVOR.text.stamp,
  };
}

/** Mülakat kartı. GameScene'in `iv.card` sayacı bitince (ya da dokunuşla) kendini kaldırır. */
export function ivCard(scene: Phaser.Scene, g: GameScene) {
  const iv = g.iv;
  if (!iv || iv.card <= 0) return null;
  const { width: W, height: H } = view(scene),
    L = ivCardLines(iv.venue, iv.first),
    cw = Math.min(W - 32, 380),
    pad = 18,
    inner = cw - pad * 2;
  const c = scene.add.container(0, 0).setDepth(60).setName('ivCard');
  c.add(scene.add.rectangle(0, 0, W, H, 0x0e0c16, 0.9).setOrigin(0).setInteractive());
  const top = scene.add.text(0, 0, L.top, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: KIT.soft,
      wordWrap: { width: inner - 90 },
    }),
    q = scene.add.text(0, 0, L.q, {
      fontFamily: FONT_BODY,
      fontSize: '18px',
      fontStyle: '800',
      color: COL.paperInk,
      wordWrap: { width: inner },
      lineSpacing: 2,
    }),
    sub = L.inner
      ? scene.add.text(0, 0, L.inner, {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: 'italic',
          color: KIT.soft,
          wordWrap: { width: inner },
        })
      : null;
  const h = pad + 14 + top.height + 14 + q.height + (sub ? 10 + sub.height : 0) + pad,
    x0 = (W - cw) / 2,
    y0 = Math.round(H * 0.42 - h / 2);
  c.add([panel(scene, 'paper', x0, y0, cw + 3, h + 4), clip(scene, x0 + 22, y0 - 12)]);
  top.setPosition(x0 + pad, y0 + pad + 14);
  q.setPosition(x0 + pad, top.y + top.height + 14).setName('ivQ');
  c.add([top, q]);
  if (sub) c.add(sub.setPosition(x0 + pad, q.y + q.height + 10).setName('ivInner'));
  const st = scene.add.image(0, y0 + 30, stampKey(scene, L.stamp, KIT.red, 17)).setName('ivStamp');
  c.add(st.setX(Math.round(x0 + cw - 10 - st.width / 2)));
  const skip = () => {
    if (g.iv) g.iv.card = 0;
  };
  (c.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', skip);
  const kb = scene.input.keyboard,
    key = (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) skip();
    };
  kb?.on('keydown', key);
  const tick = () => {
    if (!g.iv || g.iv.card <= 0) c.destroy();
  };
  scene.events.on('update', tick);
  c.once('destroy', () => {
    kb?.off('keydown', key);
    scene.events.off('update', tick);
  });
  return c;
}

/** Gizli son paneli: telefon satırı (kâğıt) + balon; ilk 0,6 sn dokunuş yok sayılır, sonra dokunuş/Enter kapatır. */
export function ivHidden(scene: Phaser.Scene, onDone: () => void) {
  const { width: W, height: H } = view(scene),
    cw = Math.min(W - 32, 400),
    pad = 18,
    inner = cw - pad * 2,
    T = SURVIVOR.text.hidden;
  const c = scene.add.container(0, 0).setDepth(70).setName('ivHidden');
  const bg = scene.add.rectangle(0, 0, W, H, 0x05040a, 0.94).setOrigin(0).setInteractive();
  const line = scene.add.text(0, 0, T.panel, {
      fontFamily: FONT_BODY,
      fontSize: '17px',
      fontStyle: '800',
      color: COL.paperInk,
      wordWrap: { width: inner },
      lineSpacing: 3,
    }),
    say = scene.add.text(0, 0, T.say, {
      fontFamily: FONT_BODY,
      fontSize: '15px',
      fontStyle: '700',
      color: COL.paperInk,
      wordWrap: { width: inner - 16 },
    });
  const ph = pad * 2 + line.height,
    x0 = (W - cw) / 2,
    y0 = Math.round(H * 0.36 - ph / 2);
  c.add([bg, panel(scene, 'paper', x0, y0, cw + 3, ph + 4)]);
  line.setPosition(x0 + pad, y0 + pad).setName('ivPanel');
  const by = y0 + ph + 22,
    bw = say.width + 24,
    bh = say.height + 16,
    bx = W / 2 - bw / 2,
    bub = panel(scene, 'note', bx, by, bw + 2, bh + 3);
  say.setPosition(bx + 12, by + 8).setName('ivSay');
  c.add([line, bub, say]);
  const born = scene.time.now;
  let done = false;
  const close = () => {
    if (done || scene.time.now - born < 600) return;
    done = true;
    c.destroy();
    onDone();
  };
  bg.on('pointerup', close);
  const kb = scene.input.keyboard,
    key = (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) close();
    };
  kb?.on('keydown', key);
  c.once('destroy', () => kb?.off('keydown', key));
  markModal(scene, c); // tutanağın Esc'i (Ana menü) panel açıkken çalışmaz
  return c;
}
