import Phaser from 'phaser';
import type { Choice } from '../data';
import { T, type ChoiceLines } from '../systems/choices';
import { uiInsets as insets } from '../platform/screen';
import { view } from '../platform/screen';
import { KIT, num } from './kit-ink';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import type { TapGuard } from './tap-guard';
import { Save } from '../systems/save';
import { flagOf, hintSeen, hintText } from '../systems/hints';

/** yan yana dizilim: en az ekran genişliği, sıranın en geniş hâli (mantıksal px) */
const ROW_MIN = 620,
  ROW_MAX = 1040;

/**
 * Diyalog seçimi paneli (Kart T10; UX docs/ux/ulti-and-choices.md §5): alttan yığın, yer sabit. B en altta, üstünde
 * A (h 52, aralık 10), en üstte ikincil "Lafı kes" (h 44); A/B görününce Lafı kes'in yerinde 370×6 süre çubuğu
 * (mavi → son %25 amber → son 1 sn kırmızı, 2 Hz yanıp söner). Klavye 1 / 2 / K (PC'de tuş kapağı). Dokunma
 * kararları çağıranda (ChoiceClock): düğme yalnız haber verir.
 *
 * T14 (Cenk 2026-12-12: "akıcı açılsın, iç metinler anlaşılır olsun"): seçenekler yukarıdan aşağı `openStepMs` arayla
 * `openRise` px aşağıdan kayıp solarak girer (toplam `openMs` ≤ 400; süre çubuğu ondan sonra boşalır). Faz E
 * düğmesinde cevap 16 px, etki satırı 14 px; ikisi de satır sarar, kesilmez; düğme yüksekliği metne göre (≥ 56).
 *
 * Yatay ekran (PC, 2026-12-23): düğmeler yan yana, tek sırada (Dinle/Lafı kes, A, B; dikey yığının sırası). Üst üste
 * dizilince alçak pencerede yığın konuşma satırının üstüne çıkıyordu.
 */
export class ChoicePanel {
  readonly a: Phaser.GameObjects.Container;
  readonly b: Phaser.GameObjects.Container;
  readonly cut: Phaser.GameObjects.Container;
  /** Faz E: Dinle de düğme (Lafı kes'in yerinde; ikisi aynı anda görünmez) */
  readonly listen?: Phaser.GameObjects.Container;
  private bar: Phaser.GameObjects.Graphics;
  /** yığının üstü (gövde yazısı bunun 12 px üstünde biter) */
  readonly top: number;
  private bw: number;
  private barY: number;

  constructor(
    private scene: Phaser.Scene,
    lines: ChoiceLines,
    on: (ch: Choice) => void,
    /** dokunuş koruması (B2): basış düğmede başlamalı + açılış kilidi */
    guard?: TapGuard,
  ) {
    const { width: W, height: H } = view(scene),
      bottom = H - insets().bottom - 20,
      row = W > H && W >= ROW_MIN,
      gapX = 8,
      full = row ? Math.min(ROW_MAX, W - 32) : Math.min(380, W - 32),
      w = row ? Math.floor((full - 2 * gapX) / 3) : full,
      // sütun merkezi: 0 sol (Dinle / Lafı kes), 1 orta (A), 2 sağ (B); dikeyde hepsi ortada
      X = (i: number) => (row ? Math.round(W / 2 - full / 2 + w / 2 + i * (w + gapX)) : W / 2),
      v2 = !!lines.show;
    this.bw = full;
    const caps: [Phaser.GameObjects.Container, string, number][] = [];
    const kbd = !scene.sys.game.device.input.touch;
    if (v2) {
      // Faz E (docs/design/choices-v2.md §4): iki satırlı düğme (cevap + etki satırı, sağında ilişki ±); yığın alttan
      // B / A / Dinle (Lafı kes satır yazılırken aynı yerde); süre çubuğu düğmelerin altında. T14: yükseklik metne
      // göre (sarma), Dinle ile Lafı kes aynı yuvada aynı yükseklik.
      // PC sırasında tuş rozeti kutunun üst kenarında: yazıya tam genişlik kalır (Dinle beş satıra bölünüyordu)
      const inner = w - (row ? 20 : kbd ? 72 : 28),
        body = (['b', 'a', 'listen', 'cut'] as const).map((ch) => this.body(lines, ch, inner)),
        [mb, ma, ml, mc] = body,
        most = Math.max(...body.map((m) => m.h)),
        hB = row ? most : mb.h,
        hA = row ? most : ma.h,
        hT = row ? most : Math.max(ml.h, mc.h),
        gap = 8,
        yB = bottom - 14 - hB / 2,
        yA = row ? yB : yB - hB / 2 - gap - hA / 2,
        yT = row ? yB : yA - hA / 2 - gap - hT / 2,
        mk = (x: number, y: number, h: number, m: (typeof body)[number], ch: Choice) =>
          this.two(
            button(scene, x, y, w, h, m.label, () => on(ch), false, undefined, guard),
            h,
            inner,
            m,
          );
      this.b = mk(X(2), yB, hB, mb, 'b');
      this.a = mk(X(1), yA, hA, ma, 'a');
      this.listen = mk(X(0), yT, hT, ml, 'listen');
      this.cut = mk(X(0), yT, hT, mc, 'cut');
      this.top = yT - hT / 2;
      this.barY = bottom - 6;
      caps.push([this.a, '1', hA], [this.b, '2', hB], [this.listen, 'D', hT], [this.cut, 'K', hT]);
    } else {
      const yB = bottom - (row ? 14 : 0) - 26,
        yA = row ? yB : yB - 62,
        yT = row ? yB : bottom - 124 - 22,
        hT = row ? 52 : 44;
      this.b = button(scene, X(2), yB, w, 52, lines.b, () => on('b'), false, undefined, guard);
      this.a = button(scene, X(1), yA, w, 52, lines.a, () => on('a'), false, undefined, guard);
      this.cut = button(scene, X(0), yT, w, hT, lines.cut, () => on('cut'), false, undefined, guard);
      this.top = yT - hT / 2;
      this.barY = row ? bottom - 6 : bottom - 144; // 402×874: y 676–682
      caps.push([this.a, '1', 52], [this.b, '2', 52], [this.cut, 'K', hT]);
    }
    this.bar = scene.add.graphics();
    if (kbd)
      for (const [c, k, h] of caps) {
        const cap = scene.add
          .text(-w / 2 + 12, row ? -h / 2 - 10 : -h / 2 + 8, k, {
            fontFamily: FONT_PIX,
            fontSize: '16px',
            color: '#ffffff',
            backgroundColor: KIT.ink,
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0, 0);
        // kenarın üstüne taşan yarısı koyu zeminde kaybolmasın: açık çerçeve
        if (row)
          c.add(
            scene.add
              .rectangle(cap.x - 2, cap.y - 2, cap.width + 4, cap.height + 4, num(KIT.paper))
              .setOrigin(0),
          );
        c.add(cap);
      }
    for (const c of [this.a, this.b, this.cut, this.listen])
      c?.setVisible(false).setAlpha(0).setData('y0', c.y);
    // ilk-kez ipucu (R3): overlay içinde tek satır, yığının üstünde; onaylı metin yoksa hiç yok (systems/hints.ts)
    const tip = hintSeen(Save.data.tips, 'choice') ? null : hintText('choice');
    if (tip) {
      (Save.data.tips ??= []).push(flagOf('choice'));
      Save.write();
      scene.add
        .text(W / 2, this.top - 8, tip, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '800',
          color: '#c9c1f5',
          align: 'center',
          wordWrap: { width: full },
        })
        .setOrigin(0.5, 1);
    }
    const kb = scene.input.keyboard;
    if (kb) {
      const h = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const k = e.key.toLocaleLowerCase('tr');
        if (k === '1') on('a');
        else if (k === '2') on('b');
        else if (k === 'k') on('cut');
        else if (k === 'd' && this.listen) on('listen');
      };
      kb.on('keydown', h);
      scene.events.once('shutdown', () => kb.off('keydown', h));
    }
  }

  private fade(c: Phaser.GameObjects.Container, on: boolean, ms: number) {
    if (on === c.getData('on')) return;
    c.setData('on', on);
    this.scene.tweens.killTweensOf(c);
    if (on) c.setVisible(true);
    this.scene.tweens.add({
      targets: c,
      alpha: on ? 1 : 0,
      duration: ms,
      onComplete: () => c.setVisible(on).setY(c.getData('y0') as number),
    });
  }
  /** T14 kademeli giriş: `delay` sonra `openRise` px aşağıdan kayıp solarak yerine oturur. */
  private enter(c: Phaser.GameObjects.Container, delay: number, ms: number) {
    if (c.getData('on')) return;
    c.setData('on', true);
    this.scene.tweens.killTweensOf(c);
    const y0 = c.getData('y0') as number;
    c.setVisible(true)
      .setAlpha(0)
      .setY(y0 + T.openRise);
    this.scene.tweens.add({ targets: c, alpha: 1, y: y0, delay, duration: ms, ease: 'Cubic.easeOut' });
  }
  /** Lafı kes (söner 80 ms). */
  showCut(on: boolean) {
    this.fade(this.cut, on, on ? 120 : 80);
  }
  /**
   * Cevaplar (Faz E: Dinle, A, B; yukarıdan aşağı): açılışta `openStepMs` arayla kademeli giriş, toplam `openMs`;
   * kapanışta birlikte söner (80 ms).
   */
  showAnswers(on: boolean) {
    const list = [this.listen, this.a, this.b].filter((c): c is Phaser.GameObjects.Container => !!c);
    if (!on) {
      for (const c of list) this.fade(c, false, 80);
      return;
    }
    const step = T.openStepMs,
      ms = Math.max(60, T.openMs - (list.length - 1) * step);
    list.forEach((c, i) => this.enter(c, i * step, ms));
  }
  /**
   * Faz E düğme gövdesi (T14): cevap 16 px, altında etki satırı 14 px (yumuşak mürekkep) + ilişki (yeşil +, kırmızı −);
   * hepsi `inner` genişlikte ortalı sarar, kesilmez. İlişki etiketi etki satırına sığarsa yanında, sığmazsa altında.
   * Yükseklik ölçülür (≥ 56); düğme bu yükseklikle kurulur.
   */
  private body(lines: ChoiceLines, ch: Choice, inner: number) {
    const sc = this.scene,
      label = lines[ch],
      sh = lines.show?.[ch],
      wrap = { width: inner, useAdvancedWrap: true },
      st = (size: number, color: string, weight: string) => ({
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
        align: 'center',
        wordWrap: wrap,
      });
    // cevap yüksekliği: düğmenin kendi yazısıyla aynı stil (ölçüp atılır)
    const probe = sc.add.text(0, 0, label, st(16, COL.ink, '800')),
      lh = probe.height;
    probe.destroy();
    let fx: Phaser.GameObjects.Text | null = null,
      rel: Phaser.GameObjects.Text | null = null,
      inline = true,
      fh = 0;
    if (sh) {
      fx = sc.add.text(0, 0, sh.fx, st(14, KIT.soft, '700')).setOrigin(0.5, 0);
      if (sh.rel) rel = sc.add.text(0, 0, sh.rel.s, st(14, sh.rel.up ? KIT.good : KIT.bad, '700'));
      const one = fx.getWrappedText().length === 1;
      inline = !rel || (one && fx.width + 8 + rel.width <= inner);
      fh = fx.height + (rel && !inline ? rel.height + 1 : 0);
    }
    const pad = 9,
      gap = sh ? 3 : 0,
      h = Math.max(56, Math.ceil(pad + lh + gap + fh + pad));
    return { label, lh, fx, rel, inline, gap, pad, h };
  }
  /** Gövdeyi düğmeye yerleştir: cevap üstte, etki satırı altında; blok düğmede dikey ortalı. */
  private two(c: Phaser.GameObjects.Container, h: number, inner: number, m: ReturnType<ChoicePanel['body']>) {
    const t = c.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
    if (!t) return c;
    t.setWordWrapWidth(inner, true).setAlign('center').setOrigin(0.5, 0);
    if (!m.fx) {
      t.setY(-t.height / 2 - 1);
      return c;
    }
    const block = m.lh + m.gap + m.fx.height + (m.rel && !m.inline ? m.rel.height + 1 : 0),
      y0 = Math.round(-block / 2) - 1;
    t.setY(y0);
    const fy = y0 + m.lh + m.gap;
    m.fx.setY(fy);
    if (m.rel) {
      if (m.inline) {
        const tw = m.fx.width + 8 + m.rel.width;
        m.fx.setOrigin(0, 0).setX(-tw / 2);
        m.rel.setOrigin(0, 0).setPosition(-tw / 2 + m.fx.width + 8, fy);
      } else m.rel.setOrigin(0.5, 0).setPosition(0, fy + m.fx.height + 1);
    }
    c.add(m.rel ? [m.fx, m.rel] : [m.fx]);
    c.setData('h', h);
    return c;
  }
  /** Süre çubuğu: `frac` 1 → 0; `left` kalan ms (son 1 sn kırmızı, 2 Hz). `frac < 0` gizler. */
  drawBar(frac: number, left: number, now: number) {
    const g = this.bar.clear();
    if (frac < 0) return;
    const { width: W } = view(this.scene),
      x0 = W / 2 - this.bw / 2;
    g.fillStyle(0x15171c, 0.9).fillRect(x0 - 1, this.barY - 1, this.bw + 2, 8);
    const red = left <= 1000,
      col = red ? 0xff5d73 : frac <= 0.25 ? 0xffb347 : COL.blue;
    if (red && Math.floor(now / 250) % 2) return; // 2 Hz yanıp sönme (≤ 3 Hz kuralı)
    g.fillStyle(col, 1).fillRect(x0, this.barY, Math.round(this.bw * frac), 6);
  }
  hide() {
    this.showCut(false);
    this.showAnswers(false);
    this.bar.clear();
  }
}
