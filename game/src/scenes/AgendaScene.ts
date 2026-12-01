import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { insets } from '../platform/safearea';
import { DAYRULE, DAYS, type CurseItem, type PersonaId } from '../data';
import { agendaOf, curseOpen, effParts, pickCurses } from '../systems/agenda';
import { remember } from '../systems/gen';
import { Save } from '../systems/save';
import { frame } from '../ui/frames';
import { onBack } from '../ui/keys';
import { Access } from '../ui/access';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/**
 * Mesai Kartı (revizyon B3): sabah sahnesinden sonra, mesaiden (ya da yolculuktan) önce. Üstte günün gündemi,
 * altta isteğe bağlı mesai laneti (2 aday + "Lanetsiz", varsayılan). Karta dokunmak yalnız seçer; "Mesaiye başla"
 * başlatır. Klavye: ↑↓←→ seçimi gezer, 1–3 doğrudan seçer, Enter/Space başlatır, Esc = Lanetsiz + başlat.
 * Seçim `Save.data.curse`'a yazılır; GameScene oradan okur. `?test`'te kart kendini lanetsiz geçer (`?test&card` gösterir).
 * Görsel cila: Lodos Erhan (ux). Bu sürüm işlevsel.
 */
const RED = '#ff8f9c',
  GOLD = '#ffd84d';
export class AgendaScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private next: { scene: string; data?: object } = { scene: 'Game' };
  private sel = 0;
  private opts: (CurseItem | null)[] = [null];
  private cards: { bg: Phaser.GameObjects.Rectangle; mark: Phaser.GameObjects.Text }[] = [];
  private done = false;

  constructor() {
    super('Agenda');
  }
  init(d: { persona?: PersonaId; next?: { scene: string; data?: object } }) {
    this.persona = d.persona ?? 'pinar';
    this.next = d.next ?? { scene: 'Game', data: { persona: this.persona } };
    this.sel = 0;
    this.cards = [];
    this.done = false;
  }

  create() {
    const q = new URLSearchParams(location.search),
      sv = Save.data,
      ag = agendaOf(sv.agenda);
    if (!ag || (q.has('test') && !q.has('card'))) return this.go(null);
    this.opts = [
      null,
      ...(curseOpen(sv.runs)
        ? pickCurses(
            {
              persona: this.persona,
              rule: DAYRULE[Save.dayIdx()].id,
              week: Save.weekNo(),
              morn: sv.morn,
              mod: sv.next,
            },
            sv.day,
            sv.runs,
            sv.hist,
          )
        : []),
    ];
    uiCamera(this);
    const { width: W, height: H } = view(this),
      sa = insets(),
      cw = Math.min(390, W - 24),
      left = W / 2 - cw / 2,
      pad = 14;
    this.cameras.main.setBackgroundColor(COL.bg);
    let y = 18 + sa.top;
    this.add.text(
      left,
      y,
      `MESAİ KARTI · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        fontStyle: '800',
        color: COL.muted,
      },
    );
    y += 22;
    // gündem kutusu: büyük başlık + etki (zarar kırmızı, ödül sarı)
    const box = this.add.container(0, 0);
    const lbl = this.add.text(left + pad, y + 12, 'GÜNÜN GÜNDEMİ', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      fontStyle: '800',
      color: COL.muted,
    });
    const title = this.add.text(left + pad, lbl.y + 16, ag.t, {
      fontFamily: FONT_PIX,
      fontSize: Access.fs(24),
      color: COL.ink,
      wordWrap: { width: cw - pad * 2 },
    });
    let ey = title.y + title.height + 6;
    const effs: Phaser.GameObjects.Text[] = [];
    for (const p of effParts(ag.eff)) {
      const t = this.add.text(left + pad, ey, p.s, {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(13),
        fontStyle: '700',
        color: p.tone === 'good' ? GOLD : p.tone === 'bad' ? RED : COL.muted,
        wordWrap: { width: cw - pad * 2 },
      });
      effs.push(t);
      ey += t.height + 2;
    }
    const bh = ey - y + 10;
    box.add(frame(this, W / 2, y + bh / 2, cw, bh, 'dark'));
    box.add([lbl, title, ...effs]);
    y += bh + 16;
    // lanet kartları
    if (this.opts.length > 1) {
      this.add.text(left, y, 'MESAİ LANETİ · İSTEĞE BAĞLI', {
        fontFamily: FONT_BODY,
        fontSize: '10px',
        fontStyle: '800',
        color: COL.muted,
      });
      y += 18;
      const btnTop = H - 46 - sa.bottom - 25 - 12,
        ch = Math.max(64, Math.min(78, Math.floor((btnTop - y) / this.opts.length) - 8));
      this.opts.forEach((c, i) => {
        const bg = this.add
          .rectangle(left, y, cw, ch, 0x1e1a2b)
          .setOrigin(0)
          .setStrokeStyle(2, 0x4a4260)
          .setInteractive({ useHandCursor: true })
          .on('pointerup', () => this.select(i));
        const mark = this.add.text(left + cw - pad, y + 10, '', {
          fontFamily: FONT_PIX,
          fontSize: '14px',
          color: GOLD,
        });
        mark.setOrigin(1, 0);
        this.add.text(left + pad, y + 9, `${i + 1}  ${c ? c.t : 'Lanetsiz'}`, {
          fontFamily: FONT_BODY,
          fontSize: Access.fs(15),
          fontStyle: '800',
          color: COL.ink,
        });
        if (c) {
          this.add.text(left + pad, y + 31, `− ${c.risk}`, {
            fontFamily: FONT_BODY,
            fontSize: Access.fs(12),
            fontStyle: '700',
            color: RED,
          });
          this.add.text(left + pad, y + 47, `+ ${c.odul}`, {
            fontFamily: FONT_BODY,
            fontSize: Access.fs(12),
            fontStyle: '700',
            color: GOLD,
          });
        } else
          this.add.text(left + pad, y + 33, 'Ek risk yok, ek prim yok.', {
            fontFamily: FONT_BODY,
            fontSize: Access.fs(12),
            color: COL.muted,
          });
        this.cards.push({ bg, mark });
        y += ch + 8;
      });
      this.select(0);
      const kb = this.input.keyboard;
      const onKey = (e: KeyboardEvent) => {
        const n = this.opts.length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') this.select((this.sel + 1) % n);
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') this.select((this.sel + n - 1) % n);
        else if (/^[1-9]$/.test(e.key) && +e.key <= n) this.select(+e.key - 1);
      };
      kb?.on('keydown', onKey);
      this.events.once('shutdown', () => kb?.off('keydown', onKey));
    }
    // Enter/Space: ana düğme (ui/keys.ts confirmable); Esc: lanetsiz başlat
    button(this, W / 2, H - 46 - sa.bottom, cw, 50, 'Mesaiye başla', () => this.go(this.opts[this.sel]));
    onBack(this, () => this.go(null));
  }

  /** Kartı seç (yalnız seçer, başlatmaz). */
  select(i: number) {
    if (i < 0 || i >= this.opts.length) return;
    this.sel = i;
    this.cards.forEach((c, k) => {
      c.bg.setStrokeStyle(2, k === i ? COL.postitN : 0x4a4260);
      c.bg.setFillStyle(k === i ? 0x2a2438 : 0x1e1a2b);
      c.mark.setText(k === i ? 'SEÇİLİ' : '');
    });
  }

  /** Seçimi kayda yaz ve mesaiye (ya da yolculuğa) geç. */
  go(c: CurseItem | null) {
    if (this.done) return;
    this.done = true;
    Save.data.curse = c?.id ?? null;
    if (c) Save.data.hist = remember(Save.data.hist ?? {}, 'curse', this.persona, c.id);
    Save.write();
    this.scene.start(this.next.scene, this.next.data);
  }
}
