import Phaser from 'phaser';
import { F3_CONTRACT } from '../data';
import {
  DEFAULT_CONTRACT,
  contractChips,
  contractFor,
  contractName,
  contractText,
  setContract,
} from '../systems/contract';
import { goalFor, goalTitle, goalView, type GoalCtx } from '../systems/goals';
import { Save } from '../systems/save';
import { frame } from './frames';
import { catBox, dash2, glyph } from './goals-ui';
import { focusable, markModal } from './keys';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/**
 * Faz 3 R19 Özlük sözleşme seçicisi (docs/ux/faz3-goals-screens.md §4): başlığın altında sabit 52 px satır
 * ("SÖZLEŞME" + seçili ad + "· n/4 açık" + ▸) ve dokununca alttan açılan sayfa (karartma, tutamaç, 44 px kapat,
 * 4 seçenek 84 px: radyo, ad, kural, kazanç/bedel çipleri; seçili sarı çerçeve + AKTİF; kilitli kesik çerçeve, kilit,
 * hedef adı + sayaç). Seçenek dokunuşu anında uygular, 150 ms sonra kapanır; kilitli seçenek sallanır. Esc / × /
 * karartma kapatır. Klavye: sayfa açıkken yalnız seçenekler gezilir (`markModal`), Enter seçer.
 */
export interface ContractUi {
  /** hedef sistemi açık mı (kapalıyken her tip açık) ve bağlamı */
  goals: boolean;
  ctx: GoalCtx;
  /** seçim değişince (satır yeniden çizilir) */
  onChange: () => void;
}
const isOpen = (id: string, u: ContractUi) => {
  if (id === DEFAULT_CONTRACT || !u.goals) return true;
  const g = goalFor({ contract: id });
  return !g || !!Save.data.goals?.done.includes(g.id);
};
const cur = (u: ContractUi) => contractFor(Save.data, { gate: true, open: (id) => isOpen(id, u) });

/** Sabit seçici satırı; dönen container yeniden çizilirken yok edilir */
export function contractRow(scene: Phaser.Scene, left: number, y: number, cw: number, u: ContractUi) {
  const c = scene.add.container(0, 0).setName('contractRow'),
    h = 52,
    ids = F3_CONTRACT.types,
    open = ids.filter((id) => isOpen(id, u)).length;
  const bg = frame(scene, left + cw / 2, y + h / 2, cw, h, 'dark');
  c.add(bg);
  c.add(catBox(scene, 'contract', left + 9, y + 13, 26));
  c.add(
    scene.add
      .text(left + 44, y + 8, contractText('row'), {
        fontFamily: FONT_BODY,
        fontSize: '10px',
        fontStyle: '800',
        color: COL.muted,
      })
      .setLetterSpacing(1),
  );
  const v = scene.add.text(left + 44, y + 22, contractName(cur(u)), {
    fontFamily: FONT_BODY,
    fontSize: '16px',
    fontStyle: '800',
    color: COL.ink,
  });
  c.add(v);
  c.add(
    scene.add.text(v.x + v.width + 6, y + 26, `· ${open}/${ids.length} ${contractText('open')}`, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      color: COL.muted,
    }),
  );
  c.add(
    scene.add
      .text(left + cw - 14, y + h / 2, '▸', { fontFamily: FONT_BODY, fontSize: '16px', color: COL.ink })
      .setOrigin(1, 0.5),
  );
  const tap = () => contractSheet(scene, u);
  bg.setInteractive({ useHandCursor: true }).on('pointerup', tap);
  focusable(scene, bg, tap, { id: 'contractRow' });
  return { c, h };
}

/** Alt sayfa */
export function contractSheet(scene: Phaser.Scene, u: ContractUi) {
  const cam = scene.cameras.main,
    W = cam.width / cam.zoom,
    H = cam.height / cam.zoom,
    cw = Math.min(400, W - 24),
    left = W / 2 - cw / 2,
    ids = F3_CONTRACT.types,
    OH = 84,
    GAP = 8;
  const root = scene.add.container(0, 0).setDepth(60).setName('contractSheet');
  const dim = scene.add.rectangle(0, 0, W, H, 0x0a0814, 0.62).setOrigin(0).setInteractive();
  root.add(dim);
  const sheetH = 16 + 40 + 24 + ids.length * (OH + GAP) + 24,
    top = Math.max(80, H - sheetH);
  const panel = scene.add
    .rectangle(W / 2, top, Math.min(W, 426), H - top + 20, COL.panel)
    .setOrigin(0.5, 0)
    .setStrokeStyle(2, 0x4a4262)
    .setInteractive(); // panel dokunuşu kapatmasın
  root.add(panel);
  root.add(scene.add.rectangle(W / 2, top + 8, 40, 4, 0x6b6478));
  root.add(
    scene.add.text(left, top + 22, contractText('title'), {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      color: COL.ink,
    }),
  );
  root.add(
    scene.add.text(left, top + 54, contractText('sub'), {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      color: COL.muted,
    }),
  );
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    kb?.off('keydown', esc);
    root.destroy();
  };
  const x = scene.add
    .rectangle(left + cw - 22, top + 32, 44, 44, 0x2a2438)
    .setStrokeStyle(1, 0x6b6478)
    .setInteractive({ useHandCursor: true })
    .setName('contractClose');
  root.add([
    x,
    scene.add
      .text(x.x, x.y, '×', { fontFamily: FONT_BODY, fontSize: '22px', fontStyle: '800', color: COL.ink })
      .setOrigin(0.5),
  ]);
  x.on('pointerup', close);
  dim.on('pointerup', close);
  const kb = scene.input.keyboard;
  const esc = (e: KeyboardEvent) => {
    if (!e.repeat && e.key === 'Escape') close();
  };
  kb?.on('keydown', esc);
  const active = cur(u);
  let y = top + 80;
  let first: Phaser.GameObjects.GameObject | undefined;
  for (const id of ids) {
    const open = isOpen(id, u),
      on = id === active,
      card = scene.add.container(0, y).setName(`contract:${id}`),
      bg = scene.add.rectangle(left, 0, cw, OH, open ? 0x2a2438 : 0x221d30).setOrigin(0);
    card.add(bg);
    if (on)
      card.add(
        scene.add
          .rectangle(left + 1, 1, cw - 2, OH - 2)
          .setOrigin(0)
          .setStrokeStyle(2, 0xffd84d),
      );
    if (!open) card.add(dash2(scene.add.graphics(), left, 0, cw, OH, 0x6b6478));
    // sol: radyo / kilit
    if (open) {
      const r = scene.add
        .graphics()
        .lineStyle(2, on ? 0xffd84d : 0x8a82a3, 1)
        .strokeCircle(left + 22, OH / 2, 9);
      if (on) r.fillStyle(0xffd84d, 1).fillCircle(left + 22, OH / 2, 5);
      card.add(r);
    } else card.add(glyph(scene, 'lock', left + 22, OH / 2, 0x8a82a3));
    const tx = left + 42;
    card.add(
      scene.add.text(tx, 9, contractName(id), {
        fontFamily: FONT_BODY,
        fontSize: '17px',
        fontStyle: '800',
        color: open ? COL.ink : COL.muted,
      }),
    );
    const tag = on ? contractText('active') : open ? '' : contractText('locked');
    if (tag)
      card.add(
        scene.add
          .text(left + cw - 10, 10, tag, {
            fontFamily: FONT_BODY,
            fontSize: '11px',
            fontStyle: '900',
            color: on ? '#1b1724' : COL.muted,
            backgroundColor: on ? '#ffd84d' : undefined,
            padding: { x: 5, y: 2 },
          })
          .setOrigin(1, 0),
      );
    if (open) {
      card.add(
        scene.add.text(tx, 33, contractText(`${id}.desc`), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          color: '#d9d3e6',
          wordWrap: { width: cw - 52 },
          maxLines: 1,
        }),
      );
      let cx = tx;
      const chips = contractChips(id);
      for (const ch of chips) {
        const t = scene.add.text(cx, 56, ch.t, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: ch.good ? '#5be0a3' : '#ff6b7d',
          backgroundColor: '#15171c',
          padding: { x: 5, y: 2 },
        });
        if (cx + t.width > left + cw - 8) {
          t.destroy();
          break;
        }
        card.add(t);
        cx += t.width + 6;
      }
    } else {
      const g = goalFor({ contract: id }),
        v = g ? goalView(Save.data, g, u.ctx) : null;
      if (g && v) {
        card.add(
          scene.add.text(tx, 35, `${goalTitle(g)} · ${v.locked ? '—' : v.count}`, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            color: COL.muted,
            wordWrap: { width: cw - 52 },
            maxLines: 1,
          }),
        );
        const bw = cw - 52;
        card.add(scene.add.rectangle(tx, 62, bw, 6, 0x3a3350).setOrigin(0));
        if (!v.locked)
          card.add(
            scene.add.rectangle(tx, 62, Math.max(2, (bw * v.have) / v.need), 6, 0x8fb8ff).setOrigin(0),
          );
      }
    }
    const pick = () => {
      if (closed) return;
      if (!open) {
        scene.tweens.add({ targets: card, x: { from: -6, to: 0 }, duration: 120, ease: 'Sine.InOut' });
        return;
      }
      if (setContract(Save.data, id, (k) => isOpen(k, u))) Save.write();
      u.onChange();
      closed = true; // ikinci dokunuş yok sayılır
      scene.time.delayedCall(150, () => {
        kb?.off('keydown', esc);
        root.destroy();
      });
    };
    bg.setInteractive({ useHandCursor: true }).on('pointerup', pick);
    focusable(scene, bg, pick, { id: `contract:${id}` });
    if (on || !first) first = on ? bg : (first ?? bg);
    root.add(card);
    y += OH + GAP;
  }
  markModal(scene, root, first);
  root.alpha = 0;
  scene.tweens.add({ targets: root, alpha: 1, duration: 120 });
  return root;
}
