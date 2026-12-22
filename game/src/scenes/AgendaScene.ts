import Phaser from 'phaser';
import { uiCamera, view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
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
import { faz2On } from '../systems/faz2';
import { faz3On, gradeFx, gradeMax, gradeOpen, gradePick, gradeText, setGradePick } from '../systems/faz3';
import { flagOf, hintSeen, hintText, type HintId } from '../systems/hints';
import { Save } from '../systems/save';
import { onBack } from '../ui/keys';
import { Access } from '../ui/access';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { drawRadio, effRow, noteIcon, noteSize, toneMark, MARK_W } from '../ui/agenda-art';
import { KIT, num } from '../ui/kit-ink';
import { desk, panel, type Face } from '../ui/kit-parts';
import { Flow } from '../systems/flow-director';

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
 *
 * Faz 3 R20 (bayrak/`?faz3`, final görülmüşse): gündemin altında PERFORMANS NOTU seçici (◀ ▶, PC ← →; 5 kutu: dolu =
 * seçili, çerçeveli = açık, soluk = kilitli). Not ≥ 1 iken "Lanetsiz" yok (lanet zorunlu), Esc ilk laneti başlatır.
 * Not değişince kart yeniden kurulur (seçili lanet korunur). Öğrenme: final tutanağı `grade.open` satırı.
 */
/** masa zemininde küçük başlık yazısı (≥ 7:1) */
const ON_DESK = '#ece6ff';
export class AgendaScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private next: { scene: string; data?: object } = { scene: 'Game' };
  private sel = 0;
  private opts: (CurseItem | null)[] = [null];
  private cards: {
    mark: Face;
    radio: Phaser.GameObjects.Graphics;
    rx: number;
    ry: number;
  }[] = [];
  private done = false;
  /** bu kartta gösterilen ilk-kez ipuçları (başlatınca görüldü sayılır) */
  private tips: HintId[] = [];
  /** R20: seçici görünüyor mu, not zorunlu laneti açtı mı */
  private gradeUi = false;
  private forced = false;
  /** yeniden kurulumda korunacak lanet id'si */
  private keep: string | null = null;

  constructor() {
    super('Agenda');
  }
  init(d: { persona?: PersonaId; next?: { scene: string; data?: object }; keep?: string | null }) {
    this.persona = d.persona ?? 'pinar';
    this.keep = d.keep ?? null;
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
    // R20 Performans Notu: final sonrası açılır; Not ≥ 1 iken "Lanetsiz" yok (kart atlanırsa GameScene ilk adayı alır)
    this.gradeUi = faz3On(location.search) && gradeOpen(sv) >= 1;
    this.forced = this.gradeUi && gradeFx(gradePick(sv), false).curse;
    if (!ag || (q.has('test') && !q.has('card'))) return this.go(null);
    const curses = [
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
    this.opts = this.forced && curses.length ? curses : [null, ...curses];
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
    desk(this, W, H);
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
      { fontSize: '12px', fontStyle: '800', color: ON_DESK },
    );
    let y = top + kicker.height + 10;

    // gündem kutusu: solda kâğıt not (HUD rozetiyle aynı simge), sağda başlık + işaretli etkiler
    const nsz = noteSize(3),
      tx = left + pad + nsz.w + 14,
      tw = cw - (tx - left) - pad;
    const lbl = txt(tx, y + 12, 'GÜNÜN GÜNDEMİ', { fontSize: '12px', fontStyle: '800', color: KIT.soft });
    const title = txt(tx, lbl.y + lbl.height + 2, ag.t, {
      fontFamily: FONT_PIX,
      fontSize: Access.fs(26),
      color: COL.paperInk,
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
        color: KIT.soft,
      });
      fitLines(qt, quip, tw, 2);
      ey = qt.y + qt.height + 7;
    }
    for (const p of effParts(ag.eff)) {
      const r = effRow(this, tx, ey, tw, p, COL.paperInk, parseInt(Access.fs(13)), true);
      grp.add(r.objs);
      ey += r.h + 3;
    }
    const bh = Math.max(ey - y + 9, nsz.h + 28);
    grp.addAt(panel(this, 'paper', left, y, cw + 2, bh + 3), 1);
    grp.add(noteIcon(this, left + pad, y + 16, 3));
    y += bh;
    const at = tip('agenda', left, y + 8);
    if (at) y += 8 + at - 6;
    if (this.gradeUi) y = this.gradeBox(grp, txt, left, cw, y + 18);

    if (hasCurse) {
      y += 18;
      // R20 Not ≥ 1: lanet zorunlu, "isteğe bağlı" yazmaz
      const lh = txt(left, y, this.forced ? 'MESAİ LANETİ' : 'MESAİ LANETİ · İSTEĞE BAĞLI', {
        fontSize: '12px',
        fontStyle: '800',
        color: ON_DESK,
      });
      // lanet primi yalnız kazanınca ödenir (agendaPay); ödül satırında yazmıyor, burada kuru not
      const note = txt(left + cw, y, 'Prim yalnız kazanırsan', {
        fontSize: '12px',
        fontStyle: '800',
        color: ON_DESK,
      }).setOrigin(1, 0);
      // dar ekranda (320) başlıkla çakışmaz: alt satıra, sola iner
      if (note.x - note.width < lh.x + lh.width + 8) {
        y += 16;
        note.setPosition(left, y).setOrigin(0);
      }
      y += 22;
      // Not ≥ 1 iken "Lanet isteğe bağlı" ipucu çelişir: gösterilmez (görülmedi sayılır, Not 0'da çıkar)
      if (!this.forced) y += tip('curse', left, y);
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
          color: COL.paperInk,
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
          add(effRow(this, cx, ty, cw - pad * 2, { s: c.risk, tone: 'bad' }, KIT.bad, fs, true));
          add(effRow(this, cx, ty, cw - pad * 2, { s: c.odul, tone: 'good' }, COL.paperInk, fs, true));
        } else
          add(
            effRow(
              this,
              cx,
              ty,
              cw - pad * 2,
              { s: 'Ek risk yok, ek prim yok.', tone: 'none' },
              KIT.soft,
              fs,
              true,
            ),
          );
        const ch = ty - 3 - cy + cpad;
        // kâğıt fiş; seçili olan kırmızı kalemle çerçeveli (ui/kit-ink.ts sel)
        const bg = panel(this, 'note', left, cy, cw + 2, ch + 3)
            .setInteractive({ useHandCursor: true })
            .on('pointerup', () => this.select(i)),
          mark = panel(this, 'sel', left - 3, cy - 3, cw + 6, ch + 6);
        grp.addAt(bg, 1);
        grp.add(mark);
        const radio = this.add.graphics();
        grp.add(radio);
        this.cards.push({ mark, radio, rx: left + cw - pad - 16, ry: cy + cpad - 1 });
        y = cy + ch + gap;
      });
      y -= gap;
      const kept = this.opts.findIndex((c) => (c?.id ?? null) === this.keep);
      this.select(this.keep && kept >= 0 ? kept : 0);
      const kb = this.input.keyboard;
      const onKey = (e: KeyboardEvent) => {
        const n = this.opts.length;
        // R20: seçici varken ←/→ notu değiştirir, ↑/↓ laneti
        if (this.gradeUi && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
          this.stepGrade(e.key === 'ArrowRight' ? 1 : -1);
        else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') this.select((this.sel + 1) % n);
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
        color: ON_DESK,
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
        .text(
          W / 2,
          hintY,
          this.gradeUi
            ? `↑ ↓ seç  ·  ← → not  ·  Enter başlat${this.forced ? '' : '  ·  Esc lanetsiz'}`
            : '↑ ↓ seç  ·  Enter başlat  ·  Esc lanetsiz başlat',
          {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '800',
            color: ON_DESK,
          },
        )
        .setOrigin(0.5);
    // Esc: lanetsiz başlat (Not ≥ 1 iken lanet zorunlu: seçili lanetle başlar)
    onBack(this, () => this.go(this.forced ? (this.opts[this.sel] ?? null) : null));
  }

  /**
   * R20 Performans Notu kutusu: başlık + prim, ◀ ad ▶, 5 kutu, açıklama. Dönen: kutunun altı (y).
   * Metin ekip onaylı (`grade.json`); "Not N" ve "Prim +%x" sistem etiketi.
   */
  private gradeBox(
    grp: Phaser.GameObjects.Container,
    txt: (
      x: number,
      y: number,
      s: string,
      st: Phaser.Types.GameObjects.Text.TextStyle,
    ) => Phaser.GameObjects.Text,
    left: number,
    cw: number,
    y: number,
  ) {
    const sv = Save.data,
      pick = gradePick(sv),
      open = gradeOpen(sv),
      max = gradeMax(),
      fx = gradeFx(pick, false),
      t = gradeText(pick, faz2On(location.search));
    txt(left, y, 'PERFORMANS NOTU', { fontSize: '12px', fontStyle: '800', color: ON_DESK });
    if (pick > 0)
      txt(left + cw, y, `Prim +%${Math.round((fx.pay - 1) * 100)}`, {
        fontSize: '12px',
        fontStyle: '800',
        color: COL.postit,
      }).setOrigin(1, 0);
    y += 22;
    const top = y,
      aw = 44,
      cx = left + cw / 2,
      inner = cw - aw * 2 - 8;
    const name = txt(cx, y + 10, t ? `Not ${pick} · ${t.name}` : `Not ${pick}`, {
      fontSize: Access.fs(16),
      fontStyle: '800',
      color: COL.paperInk,
      align: 'center',
      wordWrap: { width: inner },
    }).setOrigin(0.5, 0);
    let by = name.y + name.height + 6;
    // 5 kutu: dolu sarı = seçili notun kapsadığı, çerçeveli = açık, soluk = kilitli (sonraki hedef görünür)
    const pg = this.add.graphics(),
      pw = 14,
      gap = 5,
      px0 = cx - (max * pw + (max - 1) * gap) / 2;
    for (let i = 0; i < max; i++) {
      const x = px0 + i * (pw + gap);
      if (i < open) pg.fillStyle(num(KIT.ink), 1).fillRect(x, by, pw, 10);
      if (i < pick) pg.fillStyle(num(KIT.yellow), 1).fillRect(x + 2, by + 2, pw - 4, 6);
      else if (i < open) pg.fillStyle(0xffffff, 1).fillRect(x + 2, by + 2, pw - 4, 6);
      else pg.fillStyle(num(KIT.paperSh), 1).fillRect(x, by + 1, pw, 8);
    }
    grp.add(pg);
    by += 8 + 6;
    if (t) {
      const d = txt(cx, by, t.desc, {
        fontSize: Access.fs(13),
        color: KIT.soft,
        align: 'center',
        wordWrap: { width: inner },
      }).setOrigin(0.5, 0);
      by = d.y + d.height;
    }
    const h = by + 10 - top;
    grp.addAt(panel(this, 'paper', left, top, cw + 2, h + 3), 1);
    // ◀ ▶: 44 px dokunma alanı; sınırda soluk
    const arrow = (dir: -1 | 1) => {
      const ok = dir < 0 ? pick > 0 : pick < open,
        ax = dir < 0 ? left + aw / 2 : left + cw - aw / 2,
        ay = Math.round(top + h / 2),
        a = this.add.graphics().fillStyle(num(ok ? KIT.ink : KIT.line), 1);
      // piksel üçgen (glif fontta yok): 8 px genişlik, 14 px yükseklik
      a.fillTriangle(ax + 4 * dir, ay, ax - 4 * dir, ay - 7, ax - 4 * dir, ay + 7);
      grp.add(a);
      if (ok)
        grp.add(
          this.add
            .zone(ax, top + h / 2, aw, Math.max(44, h))
            .setInteractive({ useHandCursor: true })
            .on('pointerup', () => this.stepGrade(dir)),
        );
      return a;
    };
    arrow(-1);
    arrow(1);
    return top + h;
  }

  /** Notu bir kademe değiştir (açık aralıkta), kaydet, kartı yeniden kur (seçili lanet korunur). */
  private stepGrade(dir: number) {
    if (this.done) return;
    const sv = Save.data,
      cur = gradePick(sv),
      n = setGradePick(sv, cur + dir);
    if (n === cur) return;
    Save.write();
    Flow.refresh(this, { persona: this.persona, next: this.next, keep: this.opts[this.sel]?.id ?? null });
  }

  /** Kartı seç (yalnız seçer, başlatmaz). */
  select(i: number) {
    if (i < 0 || i >= this.opts.length) return;
    this.sel = i;
    this.cards.forEach((c, k) => {
      c.mark.setVisible(k === i);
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
    Flow.send(this, { type: 'step', next: this.next });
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
