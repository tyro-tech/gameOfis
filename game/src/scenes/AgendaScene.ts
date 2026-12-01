import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { insets } from '../platform/safearea';
import { DAYRULE, DAYS, type CurseItem, type PersonaId } from '../data';
import {
  CURSE_FROM_RUNS,
  agendaOf,
  curseOf,
  curseOpen,
  dayKey,
  effParts,
  pickCurses,
} from '../systems/agenda';
import { remember } from '../systems/gen';
import { flagOf, hintSeen, hintText, type HintId } from '../systems/hints';
import { Save } from '../systems/save';
import { frame } from '../ui/frames';
import { onBack } from '../ui/keys';
import { Access } from '../ui/access';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { TONE, drawRadio, effRow, noteIcon, noteSize, toneMark, MARK_W } from '../ui/agenda-art';

/**
 * Mesai Kartı (revizyon B3): sabah sahnesinden sonra, mesaiden (ya da yolculuktan) önce. Üstte günün gündemi,
 * altta isteğe bağlı mesai laneti (2 aday + "Lanetsiz", varsayılan). Karta dokunmak yalnız seçer; "Mesaiye başla"
 * başlatır. Klavye: ↑↓←→ seçimi gezer, 1–3 doğrudan seçer, Enter/Space başlatır, Esc = Lanetsiz + başlat.
 * Seçim `Save.data.curse`'a yazılır; GameScene oradan okur. `?test`'te kart kendini lanetsiz geçer (`?test&card` gösterir).
 *
 * Görsel (Lodos Erhan, T4): içerik tek grup, boş yerde dikeyde süzülür (telefonda alt başparmak bölgesi düğmeye
 * kalır). Kartlar içeriğe göre yükselir: "Lanetsiz" kısa, lanet kartları risk (kırmızı ▼) + ödül (sarı ▲) satırlı.
 * Seçili kart krem çerçeve + dolu radyo (sarı yalnız ödül ve ana düğme); renk tek başına anlam taşımaz (işaret biçimi).
 * PC'de düğmenin üstünde tuş ipucu. Lanet kapalıyken (ilk 2 mesai) gündem tek başına, kilit satırı ne zaman açılacağını söyler.
 */
const CREAM = 0xf5f1ff,
  EDGE = 0x4a4260;
export class AgendaScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private next: { scene: string; data?: object } = { scene: 'Game' };
  private sel = 0;
  private opts: (CurseItem | null)[] = [null];
  private cards: {
    bg: Phaser.GameObjects.Rectangle;
    radio: Phaser.GameObjects.Graphics;
    rx: number;
    ry: number;
  }[] = [];
  private done = false;
  /** bu kartta gösterilen ilk-kez ipuçları (başlatınca görüldü sayılır) */
  private tips: HintId[] = [];

  constructor() {
    super('Agenda');
  }
  init(d: { persona?: PersonaId; next?: { scene: string; data?: object } }) {
    this.persona = d.persona ?? 'pinar';
    this.next = d.next ?? { scene: 'Game', data: { persona: this.persona } };
    this.sel = 0;
    this.cards = [];
    this.done = false;
    this.tips = [];
  }

  create() {
    const q = new URLSearchParams(location.search),
      sv = Save.data,
      ag = agendaOf(sv.agenda);
    if (!ag || (q.has('test') && !q.has('card'))) return this.go(null);
    this.opts = [
      null,
      ...(!curseOpen(sv.runs)
        ? []
        : sv.dayPick?.key === dayKey(sv.day, sv.runs, this.persona)
          ? sv.dayPick.curses.map(curseOf).filter((k): k is CurseItem => !!k)
          : pickCurses(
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
            )),
    ];
    uiCamera(this);
    const { width: W, height: H } = view(this),
      sa = insets(),
      touch = this.sys.game.device.input.touch,
      hasCurse = this.opts.length > 1,
      cw = Math.min(400, W - 24),
      left = W / 2 - cw / 2,
      pad = 14,
      btnY = H - 46 - sa.bottom,
      hintY = btnY - 25 - 16,
      bottom = (hasCurse && !touch ? hintY - 12 : btnY - 25 - 10) - 4,
      top = 18 + sa.top;
    this.cameras.main.setBackgroundColor(COL.bg);
    const grp = this.add.container(0, 0);
    const txt = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) => {
      const t = this.add.text(x, y, s, { fontFamily: FONT_BODY, ...st });
      grp.add(t);
      return t;
    };
    // ilk-kez ipucu (R3, data/hints.json): gündem ve lanet için bu kartta tek satır, bir kez; yoksa 0 yükseklik
    const tip = (id: HintId, x: number, y: number) => {
      const s = hintSeen(sv.tips, id) ? null : hintText(id);
      if (!s) return 0;
      this.tips.push(id);
      return (
        txt(x, y, s, {
          fontSize: Access.fs(13),
          fontStyle: '800',
          color: COL.postit,
          wordWrap: { width: cw },
        }).height + 6
      );
    };
    const kicker = txt(
      left,
      top,
      `MESAİ KARTI · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      { fontSize: '12px', fontStyle: '800', color: COL.muted },
    );
    let y = top + kicker.height + 10;

    // gündem kutusu: solda kâğıt not (HUD rozetiyle aynı simge), sağda başlık + işaretli etkiler
    const nsz = noteSize(3),
      tx = left + pad + nsz.w + 14,
      tw = cw - (tx - left) - pad;
    const lbl = txt(tx, y + 12, 'GÜNÜN GÜNDEMİ', { fontSize: '12px', fontStyle: '800', color: COL.muted });
    const title = txt(tx, lbl.y + lbl.height + 2, ag.t, {
      fontFamily: FONT_PIX,
      fontSize: Access.fs(26),
      color: COL.ink,
      wordWrap: { width: tw },
    });
    let ey = title.y + title.height + 6;
    // onaylı deadpan satır (q): başlığın altında küçük, soluk; boşsa yok. Tek satıra sığmazsa vuruş kesilmesin diye
    // en çok 2 satır (Cenk: espri kırpılırken vuruş kaybolmaz), o da taşarsa kısaltılır
    const quip = ag.q?.trim();
    if (quip) {
      const qt = txt(tx, title.y + title.height + 3, quip, {
        fontSize: Access.fs(12),
        fontStyle: 'italic',
        color: COL.muted,
      });
      fitLines(qt, quip, tw, 2);
      ey = qt.y + qt.height + 7;
    }
    for (const p of effParts(ag.eff)) {
      const r = effRow(this, tx, ey, tw, p, TONE[p.tone].hex, parseInt(Access.fs(13)));
      grp.add(r.objs);
      ey += r.h + 3;
    }
    const bh = Math.max(ey - y + 9, nsz.h + 28);
    grp.addAt(frame(this, W / 2, y + bh / 2, cw, bh, 'dark'), 1);
    grp.add(noteIcon(this, left + pad, y + 16, 3));
    y += bh;
    const at = tip('agenda', left, y + 8);
    if (at) y += 8 + at - 6;

    if (hasCurse) {
      y += 18;
      txt(left, y, 'MESAİ LANETİ · İSTEĞE BAĞLI', { fontSize: '12px', fontStyle: '800', color: COL.muted });
      // lanet primi yalnız kazanınca ödenir (agendaPay); ödül satırında yazmıyor, burada kuru not
      txt(left + cw, y, 'Prim yalnız kazanırsan', {
        fontSize: '12px',
        fontStyle: '800',
        color: COL.muted,
      }).setOrigin(1, 0);
      y += 22;
      y += tip('curse', left, y);
      const roomy = H >= 700,
        cpad = roomy ? 15 : 12,
        gap = roomy ? 10 : 8;
      this.opts.forEach((c, i) => {
        const cy = y,
          num = touch ? '' : `${i + 1}  `,
          cx = left + pad;
        let ty = cy + cpad;
        const name = txt(cx, ty, `${num}${c ? c.t : 'Lanetsiz'}`, {
          fontSize: Access.fs(16),
          fontStyle: '800',
          color: COL.ink,
          wordWrap: { width: cw - pad * 2 - 28 },
        });
        ty += name.height + 5;
        const rows: Phaser.GameObjects.GameObject[] = [];
        const add = (r: { objs: Phaser.GameObjects.GameObject[]; h: number }) => {
          rows.push(...r.objs);
          grp.add(r.objs);
          ty += r.h + 3;
        };
        const fs = parseInt(Access.fs(13));
        if (c) {
          add(effRow(this, cx, ty, cw - pad * 2, { s: c.risk, tone: 'bad' }, TONE.bad.hex, fs));
          add(effRow(this, cx, ty, cw - pad * 2, { s: c.odul, tone: 'good' }, TONE.good.hex, fs));
        } else
          add(
            effRow(
              this,
              cx,
              ty,
              cw - pad * 2,
              { s: 'Ek risk yok, ek prim yok.', tone: 'none' },
              COL.muted,
              fs,
            ),
          );
        const ch = ty - 3 - cy + cpad;
        const bg = this.add
          .rectangle(left, cy, cw, ch, 0x1e1a2b)
          .setOrigin(0)
          .setStrokeStyle(2, EDGE)
          .setInteractive({ useHandCursor: true })
          .on('pointerup', () => this.select(i));
        grp.addAt(bg, 1);
        const radio = this.add.graphics();
        grp.add(radio);
        this.cards.push({ bg, radio, rx: left + cw - pad - 16, ry: cy + cpad - 1 });
        y = cy + ch + gap;
      });
      y -= gap;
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
    } else if (sv.runs < CURSE_FROM_RUNS) {
      // lanet henüz kapalı: ne zaman açılacağını söyle (boş ekran "bozuk" görünmesin)
      y += 14;
      const mk = toneMark(this, left + 2, y + 5, 'none');
      grp.add(mk);
      txt(left + MARK_W + 10, y, `Mesai lanetleri ${CURSE_FROM_RUNS + 1}. mesaide açılır.`, {
        fontSize: '13px',
        fontStyle: '800',
        color: COL.muted,
      });
      y += 20;
    }

    // boş yer varsa grup dikeyde süzülür (en çok 0,4'ü; gündem ekranın üst yarısında kalır)
    const free = bottom - y;
    if (free > 0) grp.setY(Math.min(Math.round(free * 0.5), hasCurse ? 110 : 150));

    // Enter/Space: ana düğme (ui/keys.ts confirmable); Esc: lanetsiz başlat
    button(this, W / 2, btnY, cw, 50, 'Mesaiye başla', () => this.go(this.opts[this.sel]));
    if (hasCurse && !touch)
      this.add
        .text(W / 2, hintY, '↑ ↓ seç  ·  Enter başlat  ·  Esc lanetsiz başlat', {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: COL.muted,
        })
        .setOrigin(0.5);
    onBack(this, () => this.go(null));
  }

  /** Kartı seç (yalnız seçer, başlatmaz). */
  select(i: number) {
    if (i < 0 || i >= this.opts.length) return;
    this.sel = i;
    this.cards.forEach((c, k) => {
      c.bg.setStrokeStyle(2, k === i ? CREAM : EDGE);
      c.bg.setFillStyle(k === i ? 0x2e2842 : 0x1e1a2b);
      drawRadio(c.radio, c.rx, c.ry, k === i);
    });
  }

  /** Seçimi kayda yaz ve mesaiye (ya da yolculuğa) geç. */
  go(c: CurseItem | null) {
    if (this.done) return;
    this.done = true;
    Save.data.curse = c?.id ?? null;
    if (this.tips.length) (Save.data.tips ??= []).push(...this.tips.map(flagOf));
    if (c) Save.data.hist = remember(Save.data.hist ?? {}, 'curse', this.persona, c.id);
    Save.write();
    this.scene.start(this.next.scene, this.next.data);
  }
}

/** Metni genişliğe kaydır, en çok `max` satır: taşarsa sondan kırpıp "…" ekler. */
function fitLines(t: Phaser.GameObjects.Text, s: string, w: number, max: number) {
  t.setWordWrapWidth(w, true).setText(s);
  const lines = () => t.getWrappedText(t.text).length;
  if (lines() <= max) return;
  let n = s.length;
  while (n > 1 && lines() > max) t.setText(s.slice(0, --n).trimEnd() + '…');
}
