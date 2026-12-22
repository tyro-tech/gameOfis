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
import { KIT, num } from './kit-ink';
import { bar, panel } from './kit-parts';
import { DIM_INK, dealRow } from './kit-sheet';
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
  const bg = panel(scene, 'row', left, y, cw, h);
  c.add(bg);
  c.add(catBox(scene, 'contract', left + 9, y + 13, 26));
  c.add(
    scene.add
      .text(left + 44, y + 8, contractText('row'), {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: KIT.soft,
      })
      .setLetterSpacing(1),
  );
  const v = scene.add.text(left + 44, y + 22, contractName(cur(u)), {
    fontFamily: FONT_BODY,
    fontSize: '16px',
    fontStyle: '800',
    color: COL.paperInk,
  });
  c.add(v);
  c.add(
    scene.add.text(v.x + v.width + 6, y + 26, `· ${open}/${ids.length} ${contractText('open')}`, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      color: KIT.soft,
    }),
  );
  c.add(
    scene.add
      .text(left + cw - 14, y + h / 2, '▸', { fontFamily: FONT_BODY, fontSize: '16px', color: COL.paperInk })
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
  const pw = Math.min(W, 426),
    block = scene.add
      .rectangle(W / 2, top, pw, H - top + 20, num(KIT.kraft), 0.001)
      .setOrigin(0.5, 0)
      .setInteractive(); // panel dokunuşu kapatmasın
  root.add([
    block,
    panel(scene, 'folder', W / 2 - pw / 2, top, pw + 3, H - top + 20),
    panel(scene, 'paper', left - 5, top + 72, cw + 13, H - top - 72 - 6),
    scene.add.rectangle(W / 2, top + 9, 40, 4, num(KIT.ink)),
  ]);
  root.add(
    scene.add.text(left, top + 22, contractText('title'), {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      color: COL.paperInk,
    }),
  );
  root.add(
    scene.add.text(left, top + 54, contractText('sub'), {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      color: COL.paperInk,
    }),
  );
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    kb?.off('keydown', esc);
    root.destroy();
  };
  const x = panel(scene, 'cream', left + cw - 22, top + 34, 46, 46)
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true })
    .setName('contractClose');
  root.add([
    x,
    scene.add
      .text(x.x - 2, x.y - 3, '×', {
        fontFamily: FONT_BODY,
        fontSize: '22px',
        fontStyle: '800',
        color: COL.paperInk,
      })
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
  let y = top + 82;
  let first: Phaser.GameObjects.GameObject | undefined;
  for (const id of ids) {
    const open = isOpen(id, u),
      on = id === active,
      card = scene.add.container(0, y).setName(`contract:${id}`),
      bg = dealRow(scene, on ? 'done' : open ? 'buy' : 'locked', left, 0, cw, OH);
    card.add(bg);
    if (on) card.add(panel(scene, 'sel', left - 2, -2, cw + 4, OH + 4));
    if (!open) card.add(dash2(scene.add.graphics(), left, 0, cw, OH, 0x6b6478));
    // sol: radyo / kilit
    if (open) {
      const r = scene.add
        .graphics()
        .lineStyle(2, num(KIT.ink), 1)
        .strokeCircle(left + 22, OH / 2, 9);
      if (on) r.fillStyle(num(KIT.red), 1).fillCircle(left + 22, OH / 2, 5);
      card.add(r);
    } else card.add(glyph(scene, 'lock', left + 22, OH / 2, 0x5f5873));
    const tx = left + 42;
    card.add(
      scene.add.text(tx, 9, contractName(id), {
        fontFamily: FONT_BODY,
        fontSize: '17px',
        fontStyle: '800',
        color: open ? COL.paperInk : DIM_INK,
      }),
    );
    const tag = on ? contractText('active') : open ? '' : contractText('locked');
    if (tag)
      card.add(
        scene.add
          .text(left + cw - 10, 10, tag, {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '900',
            color: on ? '#ffffff' : DIM_INK,
            backgroundColor: on ? KIT.good : undefined,
            padding: { x: 5, y: 2 },
          })
          .setOrigin(1, 0),
      );
    if (open) {
      card.add(
        scene.add.text(tx, 33, contractText(`${id}.desc`), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          color: KIT.soft,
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
          color: ch.good ? '#7df0b8' : '#ff97a3',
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
            color: KIT.soft,
            wordWrap: { width: cw - 52 },
            maxLines: 1,
          }),
        );
        const bw = cw - 52;
        const b = bar(scene, tx, 60, bw, 10, num(KIT.blue));
        b.fill.width = v.locked ? 0 : Math.max(2, ((bw - 2) * v.have) / v.need);
        b.sync();
        card.add(b.parts);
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
