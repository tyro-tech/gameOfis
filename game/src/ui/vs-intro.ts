import Phaser from 'phaser';
import { BOSSC, ED, PERSONA, type PersonaId } from '../data';
import { DPR, shakeCss, uiInsets, view } from '../platform/screen';
import { layout as screenLayout } from '../platform/layout-host';
import { Audio } from '../systems/audio';
import { VS, vsPlan, type VsPlan } from '../systems/encounter';
import { hasMarkup, plain } from '../systems/markup';
import { bossBust } from './bossArt';
import { bustKey } from './bust-face';
import { clipShape } from './clip';
import { HERO_COL } from './heroArt';
import { onConfirm } from './keys';
import { portraitFrame } from './portrait';
import { RichText } from './rich-text';
import { COL, FONT_BODY, FONT_PIX } from './theme';
import { vsLayout, type Bub, type Col, type Pt, type VsLayout } from './vs-layout';

/**
 * Boss VS girişi (vizyon §7 [ONAYLI], ADR 0018 §6, kart F2A): dikey ekranda çapraz bölme, boss sağ üstte, oynanan
 * kahraman sol altta (PC: sol kahraman, sağ boss); büstler bugünkü kod hattından (`heroBust` / `bossBust`, atlas
 * değişmez), tam sayı ölçek (ui/vs-layout.ts). Önce boss sözü kendi yarısında balonla, sonra kahramanın cevabı kendi
 * yarısında (yalnız onaylı satırlar: bugünkü `bossQuote` + `answerIn`). Zaman çizelgesi `systems/encounter.ts vsPlan`:
 * yarılar kayar → büstler → VS damgası (1,4 → 1, hafif sarsıntı; parlama/hit-stop yok) → balonlar; iki laf okunmuyorsa
 * D1 okuma normuyla uzar. Kısa sürüm (aynı boss'la 2. karşılaşmadan sonra) ≤ 1 sn, yalnız boss satırı. Kartta başlayan
 * dokunuş (ya da Enter/Space) geçer. Dünya saati kilidi çağıranda (`hold`, clock-lock `intro`).
 */
export interface VsIntroMsg {
  type: string;
  name: string;
  time: string;
  quote: string;
  mod?: { name: string; line: string } | null;
  reply?: string | null;
  /** aynı boss'la 2. karşılaşmadan sonra kısa sürüm (systems/encounter.ts vsShort) */
  short?: boolean;
}
export interface VsIntroOpts {
  persona: PersonaId;
  /** dünya kilidi: kart açılınca `hold(true, ms)`, kapanış başlayınca `hold(false)` */
  hold: (on: boolean, ms?: number) => void;
  /** gündem maddesi plakası (sol üst orijinli kap, genişlik `w`); yoksa null */
  plate?: (w: number) => Phaser.GameObjects.Container | null;
  /** kart tamamen kapandı (yok edildi) */
  done?: (c: Phaser.GameObjects.Container) => void;
}

/** {fade} parçasının alfası, açık zeminli balonda (UIScene ile aynı) */
const FADE_A = 0.75;
const BAND_COL = 0xf4f1e8;

/** `col`'u koyu zemine `k` oranında karıştır (yarı zemini; maketteki koyu pembe / koyu sarı) */
export function vsShade(col: number, k = 0.82, base = 0x15111c) {
  const ch = (c: number, s: number) => (c >> s) & 255,
    mix = (s: number) => Math.round(ch(col, s) * (1 - k) + ch(base, s) * k);
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

const V = (p: Pt) => new Phaser.Math.Vector2(p.x, p.y);
const hex = (s: string | undefined, d: string) => parseInt((s ?? d).slice(1), 16);

/** Doğru (p + s·d) ile dışbükey çokgenin kesişim aralığı [s0, s1]; kesişmiyorsa null */
function chord(p: Pt, d: Pt, poly: Pt[]): [number, number] | null {
  let lo = -Infinity,
    hi = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      ex = b.x - a.x,
      ey = b.y - a.y,
      // içe bakan normal (çokgen saat yönünde ya da tersinde olabilir: merkezle sınanır)
      nx = -ey,
      ny = ex,
      cx = poly.reduce((s, q) => s + q.x, 0) / poly.length,
      cy = poly.reduce((s, q) => s + q.y, 0) / poly.length,
      sg = Math.sign(nx * (cx - a.x) + ny * (cy - a.y)) || 1,
      num = sg * (nx * (p.x - a.x) + ny * (p.y - a.y)),
      den = sg * (nx * d.x + ny * d.y);
    if (Math.abs(den) < 1e-9) {
      if (num < 0) return null;
      continue;
    }
    const s = -num / den;
    if (den > 0) lo = Math.max(lo, s);
    else hi = Math.min(hi, s);
  }
  return lo < hi ? [lo, hi] : null;
}

export function buildVsIntro(scene: Phaser.Scene, m: VsIntroMsg, o: VsIntroOpts) {
  const { width: W, height: H } = view(scene),
    sa = uiInsets(),
    bc = BOSSC[m.type] ?? '#ff5d73',
    bcN = hex(bc, '#ff5d73'),
    hcS = HERO_COL[o.persona] ?? '#ff8fb1',
    hcN = hex(hcS, '#ff8fb1');
  // söz: tırnak içi = boss'un repliği, kalanı = oyuncuya ipucu; kahramanın cevabı ayrı (m.reply)
  const qm = /^\s*"([^"]+)"\s*(.*)$/s.exec(m.quote),
    line = qm ? qm[1] : m.quote,
    tip = qm ? qm[2].trim() : '',
    short = !!m.short,
    reply = short ? '' : plain(m.reply ?? '').trim(),
    plan: VsPlan = vsPlan(line, reply, short);
  o.hold(true, plan.holdMs + plan.outMs);
  const c = scene.add.container(0, 0).setDepth(100); // banner, kartlar ve HUD'un üstünde

  // --- balon metinleri: önce ölç (yerleşim balon boyuna göre) ---
  const inp = {
    W,
    H,
    s: screenLayout.current.s || 1,
    dpr: DPR,
    safe: sa,
  };
  const pre = vsLayout(inp, 0, 0),
    sayStyle = {
      fontFamily: FONT_BODY,
      fontSize: '17px',
      fontStyle: '800',
      color: '#120e1c',
      align: 'center',
      lineSpacing: 2,
    } as const,
    say = scene.add.text(0, 0, '', { ...sayStyle, wordWrap: { width: pre.bossBubW - 28 } }).setOrigin(0.5, 0),
    rich = hasMarkup(line)
      ? new RichText(scene, 0, 0, { ...sayStyle }, pre.bossBubW - 28, '#a50f26', FADE_A)
      : null;
  if (rich) rich.setText(line).reveal(0);
  say.setText(rich ? '' : line);
  const sayH = line.trim() ? Math.round((rich ? rich.height : say.height) + 24) : 0;
  say.setText('');
  const rTxt = scene.add
    .text(0, 0, reply, {
      fontFamily: FONT_BODY,
      fontSize: '16px',
      fontStyle: '800',
      color: '#120e1c',
      align: 'center',
      wordWrap: { width: pre.heroBubW - 28 },
      lineSpacing: 2,
    })
    .setOrigin(0.5, 0);
  const repH = reply ? Math.round(rTxt.height + 22) : 0;
  rTxt.setText('');
  const L: VsLayout = vsLayout(inp, sayH, repH);

  // --- zemin: dokunuş yakalayan karartma, iki yarı (kayarak girer), band ---
  const dim = scene.add.rectangle(0, 0, W, H, 0x050308, 0.92).setOrigin(0).setInteractive().setAlpha(0);
  const half = (poly: Pt[], col: number, from: number, dir: Pt, seed: number) => {
    const k = scene.add.container(from * W, 0),
      g = scene.add.graphics();
    g.fillStyle(col, 1).fillPoints(poly.map(V), true);
    // hız çizgileri: bölmeye paralel (telefon) / yatay (PC); her biri kendi yarısına kırpılmış (kesişim aralığı)
    const lines: { p: Pt; s0: number; s1: number; len: number; v: number; a: number; o: number }[] = [];
    const n = L.mode === 'pc' ? 34 : 26,
      span = Math.hypot(W, H);
    let r = seed;
    const rnd = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646; // kozmetik, sabit tohum
    for (let i = 0; i < n; i++) {
      const p = { x: rnd() * W, y: rnd() * H },
        ch = chord(p, dir, poly);
      if (!ch) continue;
      lines.push({
        p,
        s0: Math.max(ch[0], -span),
        s1: Math.min(ch[1], span),
        len: 24 + rnd() * (L.mode === 'pc' ? 120 : 80),
        v: (420 + rnd() * 380) * -from,
        a: 0.08 + rnd() * 0.2,
        o: rnd() * span,
      });
    }
    const sp = scene.add.graphics();
    const draw = (dt: number) => {
      sp.clear();
      for (const l of lines) {
        const w = l.s1 - l.s0 + l.len;
        if (!(w > 0)) continue;
        l.o = (((l.o + l.v * dt) % w) + w) % w;
        const a = Math.max(l.s0, l.s0 + l.o - l.len),
          b = Math.min(l.s1, l.s0 + l.o);
        if (b - a < 2) continue;
        sp.lineStyle(2, 0xffffff, l.a).lineBetween(
          l.p.x + dir.x * a,
          l.p.y + dir.y * a,
          l.p.x + dir.x * b,
          l.p.y + dir.y * b,
        );
      }
    };
    k.add([g, sp]);
    return { k, draw };
  };
  const dir = L.mode === 'pc' ? { x: 1, y: 0 } : { x: Math.cos(L.vs.rot), y: Math.sin(L.vs.rot) };
  const hHalf = half(L.heroPoly, vsShade(hcN), L.heroFrom, dir, 7),
    bHalf = half(L.bossPoly, vsShade(bcN), L.bossFrom, dir, 11);
  const band = scene.add.graphics().setAlpha(0);
  band.fillStyle(BAND_COL, 1).fillPoints(L.bandPoly.map(V), true);

  // --- büstler: kahraman `herobust_<id>` (başlık ve girişle aynı doku), boss `bust_<type>` (ui/bossArt.ts) ---
  const heroImg = scene.add.image(0, 0, bustKey(scene, o.persona)).setOrigin(0).setScale(L.sc);
  const bossKey = `bust_${m.type}`;
  if (!scene.textures.exists(bossKey)) {
    const b = bossBust(m.type);
    if (b) scene.textures.addCanvas(bossKey, b.canvas);
  }
  let bossImg: Phaser.GameObjects.Image;
  if (scene.textures.exists(bossKey)) bossImg = scene.add.image(0, 0, bossKey).setOrigin(0).setScale(L.sc);
  else {
    // büstü olmayan tür: eski portre (ui/portrait.ts), büst kutusuna sığar
    const P = portraitFrame(scene, m.type, ED[m.type]?.spr ?? m.type, bc);
    bossImg = scene.add.image(0, 0, P.key, P.frame).setOrigin(0);
    bossImg.setScale(Math.max(1, Math.floor(Math.min(L.bw / bossImg.width, L.bh / bossImg.height))));
  }
  const slide = L.bw + 40;
  heroImg.setPosition(L.hero.x + L.heroFrom * slide, L.hero.y);
  bossImg.setPosition(L.boss.x + L.bossFrom * slide, L.boss.y);
  // büst kendi yarısına kırpılır (maske ekranda sabit: büst kayarken yerinde kalır)
  clipShape(heroImg, (g) => g.fillPoints(L.heroPoly.map(V), true));
  clipShape(bossImg, (g) => g.fillPoints(L.bossPoly.map(V), true));

  // --- adlar, etiket, ipucu ---
  const nameStyle = (col: string, size: number) => ({
    fontFamily: FONT_PIX,
    fontSize: `${size}px`,
    fontStyle: '700',
    color: col,
    stroke: '#000000',
    strokeThickness: Math.max(4, size / 6),
    lineSpacing: -2,
  });
  /** pixel yazı yalnız ızgara boylarında; sütuna sığan en büyük boy */
  const fitName = (t: Phaser.GameObjects.Text, col: Col, sizes: number[]) => {
    // kelime ortadan bölünmez ("PERFORMA / NS"): en uzun kelime sütuna sığana dek küçülür, sonra kelime kelime sarılır
    const full = t.text,
      words = full.split(/\s+/);
    for (const s of sizes) {
      t.setFontSize(s)
        .setStroke('#000000', Math.max(4, s / 6))
        .setWordWrapWidth(null);
      const wMax = Math.max(...words.map((w) => (t.setText(w), t.width)));
      t.setText(full);
      if (wMax <= col.w + 2 || s === sizes[sizes.length - 1]) break;
    }
    if (col.align !== 'center' || t.width > col.w + 2) t.setWordWrapWidth(col.w, false);
    return t;
  };
  const placeCol = (t: Phaser.GameObjects.Text, col: Col, y: number) => {
    const x = col.align === 'left' ? col.x : col.align === 'right' ? col.x + col.w : col.x + col.w / 2;
    t.setOrigin(col.align === 'left' ? 0 : col.align === 'right' ? 1 : 0.5, 0).setPosition(Math.round(x), y);
    return t;
  };
  const phone = L.mode === 'phone';
  const bossName = fitName(
    scene.add.text(0, 0, m.name.toLocaleUpperCase('tr-TR'), {
      ...nameStyle('#ffffff', 32),
      align: phone ? 'left' : 'center',
    }),
    L.bossCol,
    phone ? [32, 24, 16] : [48, 32, 24],
  );
  const heroLabel = (PERSONA[o.persona]?.lakap ?? o.persona).toLocaleUpperCase('tr-TR'),
    heroName = fitName(
      scene.add.text(0, 0, heroLabel, { ...nameStyle(hcS, 24), align: phone ? 'right' : 'center' }),
      L.heroCol,
      phone ? [24, 16] : [32, 24],
    );
  const tag = scene.add
    .text(L.tag.x, L.tag.y, `⚠ BOSS · ${m.time}`, {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: bc,
    })
    .setOrigin(0.5, 0);
  const tipT = scene.add.text(0, 0, short ? '' : tip, {
    fontFamily: FONT_BODY,
    fontSize: '13px',
    color: '#cfc8e3',
    align: phone ? 'left' : 'center',
    wordWrap: { width: L.bossCol.w },
  });
  if (phone) {
    placeCol(bossName, L.bossCol, L.bossCol.y);
    placeCol(tipT, L.bossCol, Math.round(bossName.y + bossName.height + 6));
    // sütuna sığmayan ipucu küçülür, yine sığmazsa çıkmaz (balon ve ad öncelikli)
    if (tipT.y + tipT.height > L.bossCol.bottom) tipT.setFontSize(12);
    if (tipT.y + tipT.height > L.bossCol.bottom) tipT.setVisible(false);
    placeCol(heroName, L.heroCol, L.heroCol.y);
  } else {
    placeCol(bossName, L.bossCol, Math.round(L.bossCol.y - bossName.height));
    placeCol(heroName, L.heroCol, Math.round(L.heroCol.y - heroName.height));
    tag.setY(Math.round(bossName.y - 22));
  }

  // --- balonlar ---
  const bubble = (b: Bub, h: number, fill: number, stroke: number) => {
    const g = scene.add.graphics().setAlpha(0),
      tx = Math.max(b.x + 18, Math.min(b.x + b.w - 18, b.tailX));
    g.fillStyle(fill, 1).fillRoundedRect(b.x, b.y, b.w, h, 10);
    g.lineStyle(3, stroke, 1).strokeRoundedRect(b.x, b.y, b.w, h, 10);
    // kuyruk: büstün ağzına doğru; dolgu kenar çizgisinin üstüne binip balonla birleşir
    const up = b.tail === 'up',
      y0 = up ? b.y + 2 : b.y + h - 2,
      y1 = up ? b.y - 14 : b.y + h + 14;
    g.fillStyle(stroke, 1).fillTriangle(tx - 13, y0, tx + 13, y0, tx + (up ? 3 : -3), y1);
    g.fillStyle(fill, 1).fillTriangle(
      tx - 8,
      y0 + (up ? 2 : -2),
      tx + 8,
      y0 + (up ? 2 : -2),
      tx,
      y1 + (up ? 6 : -6),
    );
    return g;
  };
  const bossBub = sayH ? bubble(L.bossBub, sayH, 0xffffff, bcN) : null,
    heroBub = repH ? bubble(L.heroBub, repH, 0xfff8ec, hcN) : null;
  say.setPosition(Math.round(L.bossBub.x + L.bossBub.w / 2), L.bossBub.y + 12);
  rich?.setPosition(Math.round(L.bossBub.x + L.bossBub.w / 2 - rich.width / 2), L.bossBub.y + 12);
  rTxt.setPosition(Math.round(L.heroBub.x + L.heroBub.w / 2), L.heroBub.y + 11);
  if (!phone) {
    // PC: ipucu boss balonunun altında
    tipT
      .setOrigin(0.5, 0)
      .setPosition(Math.round(L.bossBub.x + L.bossBub.w / 2), L.bossBub.y + (sayH ? sayH + 10 : 0));
    tipT.setWordWrapWidth(L.bossBub.w, true);
  }

  // --- VS damgası, ipucu satırı, gündem maddesi plakası ---
  const vs = scene.add
    .text(L.vs.x, L.vs.y, 'VS', {
      fontFamily: FONT_PIX,
      fontSize: `${L.vs.size}px`,
      fontStyle: '700',
      color: '#ffffff',
      stroke: '#15171c',
      strokeThickness: 10,
      shadow: { offsetX: 4, offsetY: 4, color: '#000000', blur: 0, fill: true, stroke: true },
    })
    .setOrigin(0.5)
    .setRotation(L.vs.rot)
    .setAlpha(0);
  const hint = scene.add
    .text(L.hint.x, L.hint.y, 'Dokun · mesaiye dön', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: COL.muted,
    })
    .setOrigin(0.5)
    .setAlpha(0);
  const plate = m.mod ? (o.plate?.(L.plate.w) ?? null) : null;
  let low = Math.max(heroBub ? L.heroBub.y + repH : 0, phone ? 0 : tipT.y + (tipT.text ? tipT.height : 0));
  if (plate) {
    const py = Math.max(L.plate.y, low + 10);
    plate.setPosition(L.plate.x, py + 12).setAlpha(0);
    plate.setData('y0', py);
    low = py + plate.getBounds().height;
  }
  if (low > L.hintTop - 4 || short) hint.setVisible(false); // içerik ipucu satırına taşarsa (kart yine dokununca kapanır)

  const names = [bossName, heroName, tag, ...(phone ? [tipT] : [])];
  for (const t of names) t.setAlpha(0);
  if (!phone) tipT.setAlpha(0);
  c.add([
    dim,
    hHalf.k,
    bHalf.k,
    band,
    heroImg,
    bossImg,
    bossName,
    heroName,
    tag,
    tipT,
    ...(bossBub ? [bossBub] : []),
    say,
    ...(rich ? [rich.box] : []),
    ...(heroBub ? [heroBub, rTxt] : [rTxt]),
    vs,
    ...(plate ? [plate] : []),
    hint,
  ]);
  c.setData('reply', reply || null).setData('t0', scene.time.now); // test, kareler
  c.setData('plate', plate ? m.mod!.name : null); // test
  c.setData('short', short).setData('layout', L); // test (yerleşim, kısa sürüm)

  // --- zaman çizelgesi ---
  const T = short ? VS.s : VS;
  const tw = (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => scene.tweens.add(cfg);
  tw({ targets: dim, alpha: 1, duration: 100 });
  tw({ targets: [hHalf.k, bHalf.k], x: 0, duration: T.inMs, ease: 'Cubic.Out' });
  tw({ targets: band, alpha: 1, duration: 120, delay: Math.round(T.inMs * 0.6) });
  const bustMs = Math.max(120, T.stampAt - T.bustAt);
  tw({ targets: heroImg, x: L.hero.x, duration: bustMs, delay: T.bustAt, ease: 'Back.Out' });
  tw({ targets: bossImg, x: L.boss.x, duration: bustMs, delay: T.bustAt, ease: 'Back.Out' });
  tw({ targets: names, alpha: 1, duration: 160, delay: T.bustAt + Math.round(bustMs / 2) });
  scene.time.delayedCall(T.stampAt, () => {
    if (!c.active) return;
    vs.setAlpha(1).setScale(1.4);
    tw({ targets: vs, scale: 1, duration: short ? 120 : 180, ease: 'Back.Out' });
    shakeCss(scene.cameras.main, short ? 120 : 200, short ? 2 : 3); // hafif; "sarsıntı" ayarı kapalıysa yok
  });
  if (bossBub) tw({ targets: bossBub, alpha: 1, duration: 100, delay: Math.max(0, plan.sayAt - 60) });
  if (!phone && tipT.text) tw({ targets: tipT, alpha: 1, duration: 220, delay: plan.sayAt + 400 });
  if (heroBub) tw({ targets: heroBub, alpha: 1, duration: 140, delay: Math.max(0, plan.replyAt - 140) });
  tw({ targets: hint, alpha: 1, duration: 200, delay: plan.arm + 300 });
  if (plate) {
    const at = short ? plan.sayAt : plan.sayAt + 650;
    tw({ targets: plate, y: plate.getData('y0'), alpha: 1, duration: 180, delay: at, ease: 'Quad.Out' });
    scene.time.delayedCall(at, () => c.active && Audio.sfx('stamp'));
  }

  // daktilo: harf sayısı geçen süreden (yavaş karede de balon dolu; UX 2026-12-02 P2-9). Kısa sürümde daktilo yok.
  const chars = [...(rich ? rich.text : line)],
    per = Math.max(14, Math.min(32, 600 / Math.max(1, chars.length))),
    t0 = scene.time.now,
    typeAt = t0 + plan.sayAt,
    rChars = [...reply],
    rPer = Math.max(14, Math.min(32, 500 / Math.max(1, rChars.length))),
    rAt = t0 + plan.replyAt;
  let n = 0,
    rn = 0,
    typing = chars.length > 0,
    rTyping = rChars.length > 0;
  const typeTo = (k: number) => {
    k = Math.min(chars.length, Math.max(0, k));
    if (k === n) return;
    n = k;
    if (rich) rich.reveal(n);
    else say.setText(chars.slice(0, n).join(''));
    if (n >= chars.length) typing = false;
  };
  let last = t0;
  const ticker = scene.time.addEvent({
    delay: 16,
    loop: true,
    callback: () => {
      const now = scene.time.now,
        dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (typing && now >= typeAt) typeTo(short ? chars.length : Math.floor((now - typeAt) / per) + 1);
      if (rTyping && now >= rAt) {
        const k = Math.min(rChars.length, Math.floor((now - rAt) / rPer) + 1);
        if (k !== rn) rTxt.setText(rChars.slice(0, (rn = k)).join(''));
        if (rn >= rChars.length) rTyping = false;
      }
      rich?.tick(dt);
      hHalf.draw(dt);
      bHalf.draw(dt);
    },
  });
  hHalf.draw(0);
  bHalf.draw(0);
  // kart başka bir boss girişiyle ya da sahneyle silinirse zamanlayıcılar silinmiş yazılara dokunmasın
  c.once('destroy', () => {
    typing = rTyping = false;
    ticker.remove();
    rich?.destroy();
  });

  let done = false,
    offKey = () => {};
  const close = () => {
    if (done || !c.active) return;
    done = true;
    offKey();
    typing = rTyping = false;
    const out = plan.outMs;
    tw({ targets: heroImg, x: L.hero.x + L.heroFrom * slide, duration: out, ease: 'Cubic.In' });
    tw({ targets: bossImg, x: L.boss.x + L.bossFrom * slide, duration: out, ease: 'Cubic.In' });
    tw({
      targets: c.list.filter((x) => x !== heroImg && x !== bossImg),
      alpha: 0,
      duration: out,
      onComplete: () => {
        ticker.remove();
        c.destroy();
        o.done?.(c);
      },
    });
    o.hold(false);
  };
  scene.time.delayedCall(plan.arm, () => {
    // D1 (QA B2 dersi): yalnız kart açıkken BAŞLAYAN dokunuş kapatır; önceden basılı joystick parmağı kalkınca değil
    dim.once('pointerdown', () => dim.once('pointerup', close));
    if (!done) offKey = onConfirm(scene, close); // PC: Enter / Space
    c.setData('armed', true); // test
  });
  c.setData('holdMs', plan.holdMs); // test
  c.setData('replyAt', reply ? plan.replyAt : null); // test
  c.setData('holdEv', scene.time.delayedCall(plan.holdMs, close)); // test: süre mi doldu, dokunuş mu kapattı
  return c;
}
