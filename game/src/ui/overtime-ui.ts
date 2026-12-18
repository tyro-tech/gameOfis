import Phaser from 'phaser';
import { view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { Audio } from '../systems/audio';
import { OT, clockText, markOtWarned, needsOtWarning, otLines, stayRuleOf } from '../systems/overtime';
import {
  NEUTRAL,
  otCardDone,
  otContinue,
  otHome,
  otName,
  type OtBreatherMsg,
  type OtResult,
} from '../systems/overtime-fx';
import { Flow } from '../systems/flow-director';
import { Save } from '../systems/save';
import type { GameScene } from '../scenes/GameScene';
import { frame } from './frames';
import { focusScope, focusable } from './keys';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/**
 * Fazla Mesai arayüzü (UIScene'in üstünde, ayrı modül; UIScene yalnız `installOt` çağırır). Kartlar dünya donukken
 * açılır (backdrop-filter yok; level-up kuralı): ilk giriş ipucu, 18:00 "Kal?", saat arası nefes, sonuç. Her kartta
 * giriş kilidi (`tune.lock`, yanlış dokunma), PC'de oklar/Enter (`focusScope`), dokunma hedefi ≥ 44 px.
 * HUD: saatin altında iş yükü çubuğu (oyuncu saatin iş yüküyle aktığını buradan öğrenir).
 */
/** Kart alt notu rengi: kâğıt üstünde ≈ 6:1 (UX 2026-12-02 P2-6; eski #6b6480 12 px AA sınırındaydı). */
const NOTE = '#5a5373';
const one = (k: string, fb: string) => otLines(k)?.[0] ?? fb;
const pick = (k: string) => {
  const L = otLines(k);
  return L ? L[Math.floor(Math.random() * L.length)] : null; // kozmetik seçim (kart metni)
};

interface Card {
  c: Phaser.GameObjects.Container;
  y: number;
  w: number;
  add: (o: Phaser.GameObjects.Text, gap?: number) => Phaser.GameObjects.Text;
  text: (s: string, size?: number, color?: string, pix?: boolean) => Phaser.GameObjects.Text;
  btn: (label: string, fn: () => void, primary?: boolean) => Phaser.GameObjects.Container;
  /** ince ayırıcı çizgi (geri dönüşsüz düğmeyi seçeneklerden ayırır); üstte ve altta `pad` boşluk */
  rule: (pad?: number) => void;
  /** kart içine ham nesne (konumu kart koordinatında; `done` panele kaydırır) */
  raw: (...o: Phaser.GameObjects.GameObject[]) => void;
  done: (first?: Phaser.GameObjects.GameObject) => void;
}

/** Ortalanmış kart: koyu perde + kâğıt panel; içerik yukarıdan aşağı. Kilit süresince düğmeler soluk ve pasif. */
function card(s: Phaser.Scene, lockSec: number, depth = 40): Card {
  const { width: W, height: H } = view(s),
    w = Math.min(380, W - 32),
    c = s.add.container(W / 2, 0).setDepth(depth),
    parts: Phaser.GameObjects.GameObject[] = [],
    btns: Phaser.GameObjects.Container[] = [];
  c.add(
    s.add
      .rectangle(-W / 2, 0, W, H, 0x0c0914, 0.82)
      .setOrigin(0)
      .setInteractive(),
  );
  let armed = lockSec <= 0;
  const k: Card = {
    c,
    y: 18,
    w,
    add(o, gap = 8) {
      o.setY(k.y);
      parts.push(o);
      k.y += o.height + gap;
      return o;
    },
    text(str, size = 14, color = COL.paperInk, pix = false) {
      return s.add
        .text(0, 0, str, {
          fontFamily: pix ? FONT_PIX : FONT_BODY,
          fontSize: `${size}px`,
          fontStyle: pix ? '400' : '800',
          color,
          align: 'center',
          lineSpacing: 3,
          wordWrap: { width: w - 40 },
        })
        .setOrigin(0.5, 0);
    },
    btn(label, fn, primary = true) {
      const b = button(
        s,
        0,
        k.y + 24,
        w - 40,
        48,
        label,
        () => {
          if (armed) fn();
        },
        primary,
      );
      k.y += 56;
      parts.push(b);
      btns.push(b);
      return b;
    },
    raw(...o) {
      parts.push(...o);
    },
    rule(pad = 8) {
      parts.push(s.add.rectangle(0, k.y + pad, w - 80, 1, 0x6b6480, 0.45));
      k.y += pad * 2 + 1;
    },
    done(first) {
      const top = Math.max(insets().top + 12, (H - k.y - 12) / 2);
      const bg = frame(s, 0, top + (k.y + 12) / 2, w, k.y + 12, 'paper');
      c.add(bg);
      for (const o of parts) {
        (o as unknown as Phaser.GameObjects.Components.Transform).y += top;
        c.add(o);
      }
      if (!armed) {
        btns.forEach((b) => b.setAlpha(0.6));
        s.time.delayedCall(lockSec * 1000, () => {
          armed = true;
          btns.forEach((b) => b.active && b.setAlpha(1));
        });
      }
      c.setAlpha(0);
      s.tweens.add({ targets: c, alpha: 1, duration: 160 });
      focusScope(s, c, first ?? btns[0], true);
    },
  };
  return k;
}

/** UIScene'e fazla mesai katmanını kur. `hudY`: HUD'un alt sınırı (CSS px). Dönen: her kare güncelleme. */
export function installOt(s: Phaser.Scene, g: GameScene, hudY: number) {
  const { width: W } = view(s),
    bw = Math.min(220, W - 120);
  // iş yükü çubuğu: HUD altında ortada; yalnız fazla mesaide görünür
  const bar = s.add
    .container(W / 2, hudY + 4)
    .setDepth(9)
    .setVisible(false);
  const bg = s.add
    .rectangle(-bw / 2, 0, bw, 14, 0x0e0c16, 0.85)
    .setOrigin(0)
    .setStrokeStyle(1, 0x5a4f7a);
  const fill = s.add.rectangle(-bw / 2 + 1, 1, 0, 12, 0xff9a3c).setOrigin(0);
  const lbl = s.add
    .text(0, 7, '', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: COL.ink })
    .setOrigin(0.5);
  bar.add([bg, fill, lbl]);
  let lastLbl = '';
  const update = () => {
    const o = g.ot;
    bar.setVisible(!!o && !o.run.over);
    if (!o) return;
    const r = o.run,
      ph = r.phase,
      f = ph === 'boss' || ph === 'calm' || ph === 'breather' ? 1 : r.load();
    fill.width = (bw - 2) * f;
    fill.fillColor = ph === 'boss' ? 0xff5d73 : 0xff9a3c;
    const sa = r.night ? `SABAH ${r.hour - r.tune.hours}` : `SAAT ${r.hour}/${r.tune.hours}`,
      t = r.last
        ? `09:00 · DAYAN ${Math.max(0, Math.ceil(r.tune.dawn.hold - (ph === 'boss' ? r.phaseT : 0)))} SN`
        : ph === 'boss'
          ? `${sa} · BOSS`
          : `${sa} · İŞ YÜKÜ ${Math.min(r.killed, r.q)}/${r.q}`;
    if (t !== lastLbl) lbl.setText((lastLbl = t));
  };
  const onStart = () => {
    if (g.ot?.run.card) hintCard(s, g);
  };
  const onBreather = (m: OtBreatherMsg) => breatherCard(s, g, m);
  // Mülakat Günü (stay `end: sizi`): ayrı sonuç kartı yok, sonuç karnede tek satır (`otKarneRows`)
  const onOver = (r: OtResult) =>
    s.time.delayedCall(Audio.silent ? 0 : 500, () =>
      r.entry === 'stay' && g.ot?.rule?.end === 'sizi' ? g.dayDone?.() : resultCard(s, g, r),
    );
  const onAsk = () => askCard(s, g);
  g.events.on('otStart', onStart);
  g.events.on('otBreather', onBreather);
  g.events.on('otOver', onOver);
  g.events.on('otAsk', onAsk);
  s.events.once('shutdown', () => {
    g.events.off('otStart', onStart);
    g.events.off('otBreather', onBreather);
    g.events.off('otOver', onOver);
    g.events.off('otAsk', onAsk);
  });
  // başlıktan girişte GameScene UI'dan önce başladı: ipucu kartını şimdi aç
  if (g.ot?.run.card) hintCard(s, g);
  return update;
}

/** Nefes/karar kartında çay satırı: Çaysız Gün'de onaylı `ot.tea.denied`. */
const teaText = (tea: boolean) => (tea ? NEUTRAL.tea : (pick('ot.tea.denied') ?? NEUTRAL.teaDenied));

/** Saat metni (HUD): fazla mesaide iş yüküne bağlı saat. */
export const otClock = (g: GameScene) => (g.ot ? clockText(g.ot.run.clockMin(), g.ot.run.night) : null);

/** Fazla mesainin bitiş saati (18:00 + saat sayısı; koşu yoksa modun "Kal" profili, o da yoksa ayar). */
const endClock = (g: GameScene) =>
  clockText(60 * (g.ot?.run.tune.hours ?? stayRuleOf(g.cfg)?.hours ?? OT.tune.hours));

function hintCard(s: Phaser.Scene, g: GameScene) {
  const k = card(s, OT.tune.lock);
  k.add(k.text(`${otName().toLocaleUpperCase('tr')} · 18:00–${endClock(g)}`, 13, NOTE));
  k.add(k.text(one('ot.mode.tagline', '6 saat. Her saat bir iş yükü ve bir boss.'), 16), 12);
  for (const l of otLines('ot.hint.first') ?? [
    'Her saat bir iş yükü. Bitir, saatin boss’u gelir.',
    'Boss’tan sonra nefes kartı: ikramiye, lanet, çay, Eve git.',
  ])
    k.add(k.text('• ' + l, 14, COL.paperInk), 8);
  k.y += 4;
  k.btn('Anladım', () => {
    otCardDone(g);
    k.c.destroy();
  });
  k.done();
}

/**
 * 18:00 "Kal?" (Hikâye ve Survivor Mülakat Günü; Cenk 2026-12-18). İlk sefer 12+ uyarısı da burada (eskiden başlık
 * girişindeydi; `ot.warned`). Mülakat'ta Git = Sizi Ararız, Kal = son saatten sonra Sizi Ararız.
 */
function askCard(s: Phaser.Scene, g: GameScene) {
  const k = card(s, OT.tune.lock),
    rule = stayRuleOf(g.cfg),
    end = endClock(g),
    warn = needsOtWarning(Save.data),
    close = () => k.c.active && k.c.destroy();
  g.events.once('otAskEnd', close);
  k.c.once('destroy', () => g.events.off('otAskEnd', close));
  k.add(k.text('18:00', 48, '#c0392b', true), 4);
  k.add(k.text(`${warn ? '12+ · ' : ''}${otName().toLocaleUpperCase('tr')}`, 13, NOTE));
  k.add(k.text(pick('ot.stay.ask') ?? 'Fazla mesaiye kalıyor musun?', 16), 6);
  if (warn)
    k.add(k.text('Fazla mesai daha sert kara mizah içerir: para, kira, patron.', 13, COL.paperInk), 6);
  k.add(
    k.text(
      rule?.end === 'sizi'
        ? `Günün primi kesin. Kalırsan aynı build, aynı can; ${end}’e kadar, sonra Sizi Ararız.`
        : `Prim ödendi. Kalırsan aynı build, aynı can; ${end}’e kadar.`,
      13,
      NOTE,
    ),
    12,
  );
  const yes = k.btn(one('ot.stay.yes', 'Kal'), () => {
    k.c.destroy();
    Haptic.medium();
    if (warn) {
      markOtWarned(Save.data);
      Save.write();
    }
    g.otStay();
  });
  k.btn(
    one('ot.stay.no', 'Eve git'),
    () => {
      k.c.destroy();
      g.dayDone?.();
    },
    false,
  );
  k.done(yes);
}

function breatherCard(s: Phaser.Scene, g: GameScene, m: OtBreatherMsg) {
  if (m.midnight) return midnightCard(s, g, m);
  const k = card(s, m.lock);
  k.add(k.text(`${m.clock} · ${pick('ot.breather.title') ?? NEUTRAL.breather}`, 24, COL.paperInk, true), 4);
  k.add(k.text('İkramiye: saat başında 1 kart', 13, '#2f7a52'), 2);
  k.add(k.text(teaText(m.tea), 13, m.tea ? '#2f7a52' : '#a50f26'), 10);
  let first: Phaser.GameObjects.GameObject | undefined;
  if (m.offers.length) {
    k.add(k.text('Sonraki saatin laneti (birini seç; her lanet puan ×1,10):', 13, NOTE), 6);
    let armed = false;
    s.time.delayedCall(m.lock * 1000, () => (armed = true));
    for (const o of m.offers) {
      const h = 58,
        y0 = k.y,
        box = s.add.rectangle(0, y0 + h / 2, k.w - 40, h, 0x2a1d2e).setStrokeStyle(2, 0xd63a52);
      box.setInteractive({ useHandCursor: true });
      const fire = () => {
        if (!armed) return;
        k.c.destroy();
        Audio.sfx('stamp');
        otContinue(g, o.id);
      };
      box.on('pointerup', fire);
      const t1 = s.add
        .text(0, y0 + 9, o.t, { fontFamily: FONT_BODY, fontSize: '15px', fontStyle: '800', color: '#ffd0d6' })
        .setOrigin(0.5, 0);
      const t2 = s.add
        .text(0, y0 + 31, o.risk, {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: '#e9e3f5',
          align: 'center',
          wordWrap: { width: k.w - 60 },
        })
        .setOrigin(0.5, 0);
      if (t2.height > 20) t2.setFontSize(12).setY(y0 + 27); // iki satır: 12 px'e iner, kutuya sığar
      k.y += h + 8;
      first ??= box;
      focusable(s, box, fire, { id: `ot:curse:${o.id}` });
      k.raw(box, t1, t2);
    }
  } else
    first = k.btn('Devam', () => {
      k.c.destroy();
      otContinue(g, null);
    });
  // "Eve git" koşuyu bitirir: seçeneklerden ≥ 16 px ve çizgiyle ayrı (UX 2026-12-02 P2-4; eski aralık 8 px)
  k.rule(8);
  k.btn(
    one('ot.gohome.btn', NEUTRAL.home),
    () => {
      k.c.destroy();
      otHome(g);
    },
    false,
  );
  k.add(k.text('Eve gidersen prim tam; ölürsen yarısı.', 13, NOTE), 4);
  k.done(first);
  // kart dışından devam/bitiş (bot, test, klavye) → kart kapanır
  const close = () => k.c.active && k.c.destroy();
  g.events.once('otResumed', close);
  g.events.once('otOver', close);
  k.c.once('destroy', () => {
    g.events.off('otResumed', close);
    g.events.off('otOver', close);
  });
}

/**
 * 24:00 kararı (Cenk 2026-12-02): Yönetim Kurulu düştü. "Eve git" (onaylı `ot.gohome.btn`) → tam prim, mod biter;
 * "Sabahla" → 09:00'a kadar devam (00:00, 01:00…; boss sırası başa sarar, zorluk artar; rekor = ulaşılan saat, prim tavanı
 * aynı, ölünce %50; 09:00'da GM). Metin onaylı `ot.dawn.card` / `ot.dawn.btn`.
 */
function midnightCard(s: Phaser.Scene, g: GameScene, m: OtBreatherMsg) {
  const k = card(s, m.lock);
  k.add(k.text('24:00', 48, '#2f7a52', true), 4);
  k.add(k.text(`${otName().toLocaleUpperCase('tr')} · ${NEUTRAL.won}`, 13, NOTE), 6);
  // onaylı karar kartı satırları (`ot.dawn.card`: ilk satır durum, ikincisi seçenekler); yoksa 24:00 satırı
  const dc = otLines('ot.dawn.card');
  if (dc) for (const l of dc) k.add(k.text(l, 14), 6);
  else {
    const l = pick('ot.midnight.win');
    if (l) k.add(k.text(l, 14), 10);
  }
  k.y += 4;
  k.add(k.text(teaText(m.tea), 13, m.tea ? '#2f7a52' : '#a50f26'), 10);
  const home = k.btn(one('ot.gohome.btn', NEUTRAL.home), () => {
    k.c.destroy();
    otHome(g);
  });
  k.add(k.text('Tam prim, mod biter.', 13, NOTE), 8);
  k.btn(
    one('ot.dawn.btn', NEUTRAL.dawn),
    () => {
      k.c.destroy();
      otContinue(g, null);
    },
    false,
  );
  k.add(k.text('09:00’a kadar; rekor için. Prim tavanı aynı, ölürsen yarısı.', 13, NOTE), 4);
  k.done(home);
  const close = () => k.c.active && k.c.destroy();
  g.events.once('otResumed', close);
  g.events.once('otOver', close);
  k.c.once('destroy', () => {
    g.events.off('otResumed', close);
    g.events.off('otOver', close);
  });
}

function resultCard(s: Phaser.Scene, g: GameScene, r: OtResult) {
  const k = card(s, 0.45);
  const head =
    r.how === 'won'
      ? NEUTRAL.won
      : r.how === 'home'
        ? NEUTRAL.gone
        : r.how === 'dawn'
          ? one('ot.dawn.badge', NEUTRAL.sabahci).toLocaleUpperCase('tr')
          : NEUTRAL.dead;
  k.add(k.text(`${otName().toLocaleUpperCase('tr')} · ${head}`, 13, NOTE), 4);
  k.add(k.text(r.clock, 48, r.how === 'dead' ? '#c0392b' : '#2f7a52', true), 4);
  if (r.newBest || r.newPer)
    k.add(k.text(r.newBest ? NEUTRAL.record : 'KİŞİSEL REKOR', 16, '#c0392b', true), 4);
  // onaylı rekor satırı (Sabahçı rekoru ayrı havuz)
  const rl = r.newBest ? pick(r.how === 'dawn' ? 'ot.dawn.record' : 'ot.record.new') : null;
  if (rl) k.add(k.text(rl, 13, '#c0392b'), 8);
  if (r.line) k.add(k.text(r.line, 14), 10);
  k.add(k.text(`${r.hours} saat · ${r.kills} ticket · ${r.score} puan`, 14, COL.paperInk), 4);
  k.add(
    k.text(
      `Prim +₺${r.pay}${r.how === 'dead' ? ' (fesih: yarısı)' : ''}${r.capped ? ' · haftalık tavan' : ''}`,
      16,
      '#2f7a52',
      true,
    ),
    10,
  );
  const best = Save.data.ot?.best;
  if (best) k.add(k.text(`En geç: ${clockText(best.min)}`, 13, NOTE), 10);
  if (r.entry === 'stay') {
    k.btn('Devam', () => {
      k.c.destroy();
      g.dayDone?.();
    });
  } else {
    k.btn('Tekrar', () => {
      k.c.destroy();
      Flow.send(g, { type: 'retry', data: { persona: g.persona, ot: 'title' } });
    });
    k.btn('Ana menü', () => Flow.send(g, { type: 'quit' }), false);
  }
  k.done();
}

/**
 * Mülakat karnesinde fazla mesai satırı (Cenk 2026-12-18, uzantı §2): ulaşılan saat, prim, rekor. Kalınmadıysa satır yok.
 * Düz sistem metni (mizah değil).
 */
export function otKarneRows(r: OtResult | null | undefined): { label: string; value: string }[] {
  if (!r) return [];
  const tag = r.newBest ? ' · rekor' : r.newPer ? ' · kişisel rekor' : '';
  return [
    {
      label: `${otName()} · ${r.clock}${tag}`,
      value: `+₺${r.pay}${r.how === 'dead' ? ' (yarısı)' : ''}`,
    },
  ];
}
