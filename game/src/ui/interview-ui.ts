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
import { frame } from './frames';
import { markModal } from './keys';
import { COL, FONT_BODY, FONT_PIX } from './theme';

const STAMP_RED = '#c3263d';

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

/** Damga: kırmızı çerçeveli eğik yazı (köşe). */
function stamp(scene: Phaser.Scene, x: number, y: number, text: string) {
  const t = scene.add
    .text(0, 0, text, { fontFamily: FONT_PIX, fontSize: '16px', color: STAMP_RED, padding: { x: 6, y: 3 } })
    .setOrigin(0.5);
  const b = scene.add.rectangle(0, 0, t.width + 4, t.height + 2).setStrokeStyle(2, 0xc3263d);
  return scene.add.container(x, y, [b, t]).setAngle(-10).setName('ivStamp');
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
      color: '#6b6480',
      wordWrap: { width: inner - 70 },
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
          color: '#5a5373',
          wordWrap: { width: inner },
        })
      : null;
  const h = pad + top.height + 14 + q.height + (sub ? 10 + sub.height : 0) + pad,
    x0 = (W - cw) / 2,
    y0 = Math.round(H * 0.42 - h / 2);
  c.add(frame(scene, W / 2, y0 + h / 2, cw, h, 'paper'));
  top.setPosition(x0 + pad, y0 + pad);
  q.setPosition(x0 + pad, top.y + top.height + 14).setName('ivQ');
  c.add([top, q]);
  if (sub) c.add(sub.setPosition(x0 + pad, q.y + q.height + 10).setName('ivInner'));
  c.add(stamp(scene, x0 + cw - 46, y0 + 22, L.stamp));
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
  const panel = scene.add.text(0, 0, T.panel, {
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
      color: '#f4f0e6',
      wordWrap: { width: inner - 16 },
    });
  const ph = pad * 2 + panel.height,
    x0 = (W - cw) / 2,
    y0 = Math.round(H * 0.36 - ph / 2);
  c.add([bg, frame(scene, W / 2, y0 + ph / 2, cw, ph, 'paper')]);
  panel.setPosition(x0 + pad, y0 + pad).setName('ivPanel');
  const by = y0 + ph + 22,
    bw = say.width + 24,
    bh = say.height + 16,
    bx = W / 2 - bw / 2,
    bub = scene.add.rectangle(bx, by, bw, bh, 0x2a2440).setOrigin(0).setStrokeStyle(2, 0x8fb8ff);
  say.setPosition(bx + 12, by + 8).setName('ivSay');
  c.add([panel, bub, say]);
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
