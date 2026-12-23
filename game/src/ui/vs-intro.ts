import Phaser from 'phaser';
import { bossHex, ED, PERSONA, type PersonaId } from '../data';
import { DPR, shakeCss, uiInsets, view } from '../platform/screen';
import { layout as screenLayout } from '../platform/layout-host';
import { Audio } from '../systems/audio';
import { vsFrameOf, type EntranceSpec } from '../art/entrance-art';
import { heroFigure } from '../art/hero-look';
import { playCue } from '../systems/cue';
import { withEntrance } from '../systems/entrance-plan';
import { VS, vsPlan, vsTypeMs, vsTypePer, type VsPlan } from '../systems/encounter';
import { hasMarkup, plain } from '../systems/markup';
import { figLow, heroBox, heroPlateY, introFit, skipHintBox } from '../systems/intro-tips';
import { vsSay } from '../systems/vs-lines';
import { Access } from './access';
import { bossBustCanvas } from './bossArt';
import { entranceDone, entranceOf, entrancePage, pageOf } from '../art/boss-entrances';
import { entranceStage } from './boss-entrance';
import { bustKey } from './bust-face';
import { CHAT_STRIP, chatRuns, chatTagInk, chatTailAt, type ChatPaint, type ChatRun } from './chat-bubble';
import { clipShape } from './clip';
import { clearStamp, entranceSeat, figureReach, seatRect, stageFit, vsSeat } from './entrance-layout';
import { HERO_COL } from './heroArt';
import { figureFrame, figureRim, figureTexture, moveHit, type FigClock } from './hero-figure';
import { portraitFrame } from './portrait';
import { RichText } from './rich-text';
import { COL, FONT_BODY, FONT_PIX } from './theme';
import { vsSkipKey, vsSkipLabel } from './vs-skip';
import {
  bgTexture,
  burstFx,
  cutLine,
  drawBolt,
  drawBranch,
  drawRays,
  hexN,
  jitter,
  makeRays,
  mix,
  namePlate,
  rimTexture,
  sparkAt,
  stepParts,
  vsReduced,
  type Part,
} from './vs-fx';
import {
  VS_AMP,
  VS_CORE,
  VS_GLOW,
  VS_JITTER,
  VS_SPIKE,
  armBox,
  balancedWidth,
  bubBox,
  lcg,
  pcStamp,
  poseOf,
  rayLen,
  sideCorner,
  vsFrame,
  type Bub,
  type Col,
  type Pt,
  type VsIn,
  type VsLayout,
} from './vs-layout';

/**
 * Boss VS girişi, dövüş oyunu / anime sahnesi (vizyon §7 [ONAYLI], ADR 0018 §6; kart F2A, F5M; Cenk 2026-12-09:
 * "sağ üstten çıksın hareketini yapan boss … laf soksun, sonra sol alttan bizim ana karakter … karşı laf, ikisi
 * arasında çapraz yıldırım"). Telefon ve PC aynı çapraz düzen (ui/vs-layout.ts): zigzag şimşek kesiti soldan sağa
 * çakar; boss sağ üstten büyük ölçekten oturur (hareket izi), hareketini yapar (imza efekti), ad plakası çarpar, lafı
 * manga balonunda çarpar; sonra kahraman sol alttan aynı enerjiyle, karşı lafıyla; en sonda VS damgası şimşeğin üstüne
 * çakar (halka dalgası). Laflar `data/vs-lines.json` (boss × persona, onaylı); çift yoksa bugünkü onaylı satırlar
 * (`bossQuote` + `answerIn`). Zaman çizelgesi ve okuma normu `systems/encounter.ts vsPlan`. Kısa sürüm (aynı boss'la
 * 2. karşılaşmadan sonra) ≤ 1,2 sn: yalnız boss girişi + tek laf. Parlama lokal (şimşek çevresi), tam ekran flaş yok;
 * hareketi azalt (sarsıntı kapalı ya da `prefers-reduced-motion`): çakma, titreşim, iz, sarsıntı yok. T30: ilk
 * `VS.skipLock` ms'den sonra kartta başlayan dokunuş ya da Enter/Space/Esc geçer (normal kapanış yolu, `skip` kancası
 * ağır çekimi bitirir); köşede "Geç ▸ Enter" / "Geç ▸ Dokun". Dünya saati kilidi çağıranda (`hold`, clock-lock `intro`).
 * Giriş çizimi olan boss (ui/boss-entrance.ts `entranceOf`; pilot Mute Bey, Cenk 2026-12-22) önce tam figür imza
 * hareketini yapar, şimşek sahneyi böler ve aynı figür büstün yerine oturup konuşur; olmayan boss'ta akış aynen.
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
  /** yalnız verilen sözü kullan (vs-lines çifti aranmaz): Fazla Mesai finali kendi satırıyla; Hikâye'de VS sırası
   * motorda (ADR 0021 A3, `cuts.ts bossQuote`), çift de oradan gelir */
  fixed?: boolean;
}
export interface VsIntroOpts {
  persona: PersonaId;
  /** dünya kilidi: kart açılınca `hold(true, ms)`, kapanış başlayınca `hold(false)` */
  hold: (on: boolean, ms?: number) => void;
  /** gündem maddesi plakası (sol üst orijinli kap, genişlik `w`); yoksa null */
  plate?: (w: number) => Phaser.GameObjects.Container | null;
  /**
   * T21: boss'un ilk-kez ipuçları (onaylı metin; systems/intro-tips.ts). Boss sütununda oyuncu ipucunun altında, sarı;
   * T22: sütuna sığmazsa kahraman balonu + gündem plakasının altında; hepsi gösterilir (`c.getData('tipsShown')`
   * sayısı: çağıran onları görüldü sayar). Kısa VS'de yok.
   */
  tips?: readonly string[];
  /** kart tamamen kapandı (yok edildi) */
  done?: (c: Phaser.GameObjects.Container) => void;
  /** T30: oyuncu kartı geçti (dokunuş/tuş; süre değil). Kapanış normal yoldan sürer; çağıran ağır çekimi bitirir */
  skip?: () => void;
}

/** {fade} parçasının alfası, açık zeminli balonda (UIScene ile aynı) */
const FADE_A = 0.75;
/** balon konturu ve gölgesi (piksel sanat konturu, brief) ve kart kâğıdı */
const CHAT_INK = 0x15171c,
  CHAT_PAPER = 0xfbf8f2;
const PADX = 18,
  PADY = 12;

/** `col`'u koyu zemine `k` oranında karıştır (eski yarı zemini; dış kullanım için korunur) */
export function vsShade(col: number, k = 0.82, base = 0x15111c) {
  return mix(col, base, k);
}

const V = (p: Pt) => new Phaser.Math.Vector2(p.x, p.y);

/** PC'de boss'un yerleşim ölçüleri: VS duruşunun sınırları (sayfa dizininden) ve giriş sahnesinin ölçeği. */
function bossReach(scene: Phaser.Scene, type: string, ent: EntranceSpec, inp: VsIn) {
  const rest = pageOf(scene, type)?.rest ?? [0, ent.w * (ent.px ?? 1), 0];
  return { ...figureReach(ent, rest), k: stageFit(ent, inp).k };
}

/** Dengeli satır kırma: balonda tek kelime alt satıra düşmesin (F5O, CEO notu; ui/vs-layout.ts `balancedWidth`). */
function fitWrap(t: Phaser.GameObjects.Text, maxW: number) {
  const txt = t.text;
  if (!txt.trim() || !(maxW > 0)) return;
  const lines = (w: number) => (t.setWordWrapWidth(w, false), t.getWrappedText(txt).length);
  t.setWordWrapWidth(balancedWidth(lines, maxW, maxW * 0.45), false);
}

/** `pose` atılmasında geri çekilme → çarpma arası (ms) */
const POSE_HIT = 190;

export function buildVsIntro(scene: Phaser.Scene, m: VsIntroMsg, o: VsIntroOpts) {
  const { width: W, height: H } = view(scene),
    sa = uiInsets(),
    bc = bossHex(m.type),
    bcN = hexN(bc, '#ff5d73'),
    hcS = HERO_COL[o.persona] ?? '#ff8fb1',
    hcN = hexN(hcS, '#ff8fb1'),
    reduce = vsReduced(Access.shake && !Access.noFlash);
  // söz: tırnak içi = boss'un repliği, kalanı = oyuncuya ipucu; kahramanın cevabı ayrı (m.reply)
  const qm = /^\s*"([^"]+)"\s*(.*)$/s.exec(m.quote),
    tip = qm ? qm[2].trim() : '',
    short = !!m.short,
    fb = { line: qm ? qm[1] : m.quote, reply: plain(m.reply ?? '').trim() },
    said = m.fixed ? { ...fb, src: 'fallback' as const } : vsSay(m.type, o.persona, fb),
    line = said.line,
    // F6V: kısa sürümde de kahraman girdiyse sözünü söyler (eskiden sessizdi: söz kesilmiş görünüyordu)
    reply = said.reply,
    // yeni giriş sahnesi: imza hareketi + büst yerine konuşan figür (yoksa bugünkü büst ve zamanlar)
    ent = entranceOf(scene, m.type),
    plan: VsPlan = ent ? withEntrance(vsPlan(line, reply, short)) : vsPlan(line, reply, short);
  o.hold(true, plan.holdMs + plan.outMs);
  const c = scene.add.container(0, 0).setDepth(100); // banner, kartlar ve HUD'un üstünde
  const evts: string[] = [],
    evAt: Record<string, number> = {}; // test: olayın kartın kendi saatindeki anı (ms)
  const mark = (k: string) => c.active && ((evAt[k] = el), evts.push(k));

  // --- balon metinleri: önce ölç (yerleşim balon boyuna göre) ---
  const fig = heroFigure(o.persona), // v2 büyük figür (art/hero-look.ts); yoksa büst
    inp0: VsIn = { W, H, s: screenLayout.current.s || 1, dpr: DPR, safe: sa, fig, mod: !!(m.mod && o.plate) },
    pcFig = !!fig && W > H,
    // PC: boss giriş sahnesindeki ölçeğiyle VS'e geçer (boy sıçramaz), yan aksesuarı ekranda kalır
    inp: VsIn = pcFig && ent ? { ...inp0, boss: bossReach(scene, m.type, ent, inp0) } : inp0,
    pre = vsFrame(inp),
    big = pre.mode === 'pc' && !pre.small,
    // balon piksel ızgarası (F6P B): 1 mantıksal piksel = PX; metin payı şerit + kontur + yuvarlama kadar
    PX = big ? 4 : 3,
    STRIP_W = (CHAT_STRIP + 1) * PX,
    WRAP_PAD = PADX * 2 + STRIP_W + PX * 2,
    sayStyle = {
      fontFamily: FONT_BODY,
      fontSize: big ? '21px' : '17px',
      fontStyle: '800',
      color: '#120e1c',
      align: 'center',
      lineSpacing: 2,
    } as const,
    say = scene.add
      .text(0, 0, '', { ...sayStyle, wordWrap: { width: pre.bossBubW - WRAP_PAD } })
      .setOrigin(0.5, 0),
    rich = hasMarkup(line)
      ? new RichText(scene, 0, 0, { ...sayStyle }, pre.bossBubW - WRAP_PAD, '#a50f26', FADE_A)
      : null;
  if (rich) rich.setText(line).reveal(0);
  say.setText(rich ? '' : line);
  if (!rich) fitWrap(say, pre.bossBubW - WRAP_PAD);
  const sayH = line.trim() ? Math.round((rich ? rich.height : say.height) + PADY * 2) : 0,
    sayW = line.trim() ? Math.ceil(rich ? rich.width : say.width) : 0;
  say.setText('');
  const rTxt = scene.add
    .text(0, 0, reply, { ...sayStyle, wordWrap: { width: pre.heroBubW - WRAP_PAD } })
    .setOrigin(0.5, 0);
  fitWrap(rTxt, pre.heroBubW - WRAP_PAD);
  const repH = reply ? Math.round(rTxt.height + PADY * 2) : 0,
    repW = reply ? Math.ceil(rTxt.width) : 0;
  rTxt.setText('');
  const phone = pre.mode === 'phone';
  // PC: kart metne göre daralır, balon figürün yanına oturur
  if (pcFig) {
    const w = (t: number) => Math.max(180, t + PADX * 2 + STRIP_W + PX);
    inp.card = { boss: w(sayW), hero: w(repW) };
  }
  // --- ad plakaları (eğik şerit, kalın kontur, gölge) + alt yazı ---
  const plateBlock = (label: string, sub: string, col: number, colR: Col, sizes: number[]) => {
    const t = scene.add.text(0, 0, label, {
        fontFamily: FONT_PIX,
        fontSize: `${sizes[0]}px`,
        fontStyle: '700',
        color: '#ffffff',
        stroke: '#15111c',
        strokeThickness: 6,
        align: 'center',
        lineSpacing: -2,
        shadow: { offsetX: 3, offsetY: 3, color: '#15111c', blur: 0, fill: true, stroke: true },
      }),
      words = label.split(/\s+/);
    // kelime ortadan bölünmez: en uzun kelime sütuna sığana dek küçülür, sonra kelime kelime sarılır
    for (const s of sizes) {
      t.setFontSize(s)
        .setStroke('#15111c', Math.max(4, Math.round(s / 6)))
        .setWordWrapWidth(null);
      const room = colR.w - Math.round(Math.round(s * 1.05 + 12) * 0.35) - 28,
        wMax = Math.max(...words.map((w) => (t.setText(w), t.width)));
      t.setText(label);
      // tek satır sığıyorsa o; telefonda dar sütunda kelime kelime sarmak da olur, PC'de önce küçülür
      if (t.width <= room) break;
      if ((phone && wMax <= room) || s === sizes[sizes.length - 1]) {
        t.setWordWrapWidth(room, false);
        break;
      }
    }
    const hPl = Math.round(t.height + 10);
    const w = Math.min(colR.w, Math.round(t.width + 28 + Math.round(hPl * 0.35))),
      left = colR.align === 'left',
      plate = namePlate(scene, w, hPl, col, colR.align),
      x0 = left ? 0 : -w;
    t.setOrigin(0.5, 0).setPosition(Math.round(x0 + w / 2), 5);
    const st = scene.add
      .text(left ? 6 : -6, hPl + 5, sub, {
        fontFamily: FONT_BODY,
        fontSize: big ? '15px' : '12px',
        fontStyle: '800',
        color: '#f1ecfb',
        stroke: '#15111c',
        strokeThickness: 3,
      })
      .setOrigin(left ? 0 : 1, 0);
    plate.add([t, st]);
    plate.setPosition(left ? colR.x : colR.x + colR.w, colR.y).setAlpha(0);
    return { k: plate, w, h: hPl + (sub ? 5 + st.height : 0), x0: plate.x, y0: plate.y };
  };
  const bossName = m.name.toLocaleUpperCase('tr-TR'),
    heroLabel = (PERSONA[o.persona]?.lakap ?? o.persona).toLocaleUpperCase('tr-TR'),
    heroSub = (PERSONA[o.persona]?.name ?? '').replace(/\s*\(.*\)\s*$/, '');
  // ad plakaları yerleşime bağlı: T22'de ipucu alta inince yerleşim yeniden kurulabilir
  type Block = ReturnType<typeof plateBlock>;
  let bP!: Block,
    hP!: Block,
    blockL: VsLayout | null = null;
  const blocks = (L: VsLayout) => {
    if (blockL === L) return;
    if (blockL) [bP.k, hP.k].forEach((x) => x.destroy());
    blockL = L;
    const pcSizes = L.small ? [24, 20, 16] : L.plateH >= 58 ? [40, 32, 24] : [32, 24, 20];
    bP = plateBlock(bossName, `⚠ BOSS · ${m.time}`, bcN, L.bossCol, phone ? [28, 24, 20, 16] : pcSizes);
    hP = plateBlock(heroLabel, heroSub, hcN, L.heroCol, phone ? [24, 20, 16] : pcSizes);
  };
  // oyuncu ipucu (gri; sözün tırnak dışı kısmı). T24: yeri introFit'te (sarı ipuçlarıyla aynı kural): boss sütununda
  // şimşek bandının üstüne sığmazsa plakanın altında, sarıların önünde. Kısa VS'de yok.
  const tipT = scene.add
    .text(0, 0, short ? '' : tip, {
      fontFamily: FONT_BODY,
      fontSize: big ? '15px' : '13px',
      color: '#e3dcf2',
      stroke: '#15111c',
      strokeThickness: 3,
    })
    .setAlpha(0);
  // T21/T22 ilk-kez ipuçları: oyuncu ipucunun altında (yoksa onun yerinde), sarı; sütuna sığmazsa kahraman balonu +
  // gündem plakasının altına (systems/intro-tips.ts introFit). Her zaman hepsi gösterilir, punto ≥ 12.
  const tipsT =
    !short && o.tips?.length
      ? scene.add
          .text(0, 0, o.tips.join('\n'), {
            fontFamily: FONT_BODY,
            fontSize: big ? '15px' : '13px',
            fontStyle: '700',
            color: '#ffd84d',
            stroke: '#15111c',
            strokeThickness: 3,
          })
          .setAlpha(0)
      : null;
  // gündem plakası (T22: genişliği ekranın içinde, yeri kahraman balonunun altında; yerleşim onun boyunu hesaba katar)
  const made: { plate: Phaser.GameObjects.Container | null } = { plate: null };
  const fit = introFit(inp, {
    sayH,
    repH,
    plate:
      m.mod && o.plate
        ? (w) => {
            const k = (made.plate = o.plate!(w));
            return k ? k.height || k.getBounds().height : 0;
          }
        : null,
    colTop: (L) => {
      blocks(L);
      return phone ? bP.y0 + bP.h + 8 : L.bossBub.y + (sayH ? sayH + VS_SPIKE + 10 : 0);
    },
    colSide: pcFig
      ? (L) => {
          blocks(L);
          return sideCorner(L, { x: bP.x0 - bP.w, y: bP.y0, w: bP.w, h: bP.h }, inp.safe.left);
        }
      : undefined,
    leadH: tipT.text
      ? (w, px) => {
          tipT.setFontSize(px).setWordWrapWidth(w, false);
          return tipT.height;
        }
      : null,
    tipsH: tipsT
      ? (w, px) => {
          tipsT.setFontSize(px).setWordWrapWidth(w, false);
          return tipsT.height;
        }
      : null,
  });
  const plate = made.plate;
  blocks(fit.L);
  if (fit.noHeroPlate) hP.k.setVisible(false);
  const L: VsLayout = pcFig
    ? {
        ...fit.L,
        vs: pcStamp(fit.L, inp, [
          fit.L.bossFace,
          heroBox(fit.L),
          bubBox(fit.L.bossBub),
          // aksesuar ve onu tutan el/kol: kutu figürün altına dek (Hayro'nun yumruğu damganın altında kalıyordu)
          ...(ent?.vs.keep ? [armBox(seatRect(ent, vsSeat(ent, fit.L, inp), ent.vs.keep), inp.H)] : []),
          ...(repH ? [bubBox({ ...fit.L.heroBub, h: repH })] : []),
          ...(fit.noHeroPlate ? [] : [{ x: hP.x0, y: hP.y0, w: hP.w, h: hP.h }]),
          { x: bP.x0 - bP.w, y: bP.y0, w: bP.w, h: bP.h },
          ...[fit.lead, fit.tips, fit.plate].filter((b) => !!b),
        ]),
      }
    : ent && !short
      ? { ...fit.L, vs: clearStamp(ent, { ...fit.L, ...vsSeat(ent, fit.L, inp) }) }
      : fit.L;
  blockL = L;
  // kahraman ad bloğu balonun (sıkışıkta yukarı çıkmış) üstünde kalır. Sığmazsa önce en küçük punto, sonra alt yazısız;
  // VS damgasıyla balon arasına yine sığmazsa çizilmez (balonun ad etiketi kahramanı zaten söyler). T23: ×2 büstte de.
  // telefonda figür: plaka yığının altında (elindeki eşyayı örtmesin); önce alt yazı düşer, sonra punto küçülür
  const figPhone = phone && !!L.heroFig;
  if (figPhone) {
    let y: number | null = null;
    for (const [sub, px] of [
      [heroSub, 24],
      ['', 24],
      ['', 16],
    ] as const) {
      hP.k.destroy();
      hP = plateBlock(heroLabel, sub, hcN, L.heroCol, [px]);
      if ((y = heroPlateY(inp, fit, hP.h)) != null) break;
    }
    if (y == null) hP.k.setVisible(false);
    else hP = { ...hP, y0: y };
    hP.k.setY(hP.y0);
  }
  const heroLim = Math.min(
    L.heroCol.bottom,
    fit.heroColBottom ?? (repH > 0 ? fit.heroBub.y - VS_SPIKE - 6 : Infinity),
  );
  if (!figPhone && hP.y0 + hP.h > heroLim) {
    const vsLow = L.vs.y + L.vs.size / 2 + 4;
    for (const sub of fit.heroColBottom != null ? [''] : [heroSub, '']) {
      hP.k.destroy();
      hP = plateBlock(heroLabel, sub, hcN, L.heroCol, [16]);
      const y = Math.round(Math.min(L.heroCol.y, heroLim - hP.h));
      hP.k.setY(y);
      hP = { ...hP, y0: y };
      if (y >= vsLow) break;
    }
    if (hP.y0 < vsLow) hP.k.setVisible(false);
  }
  if (fit.lead) {
    tipT.setFontSize(fit.lead.px);
    fitWrap(tipT, fit.lead.w); // ipucu da tek kelimeyle bitmesin ("eder.")
    tipT.setPosition(fit.lead.x, fit.lead.y);
  } else tipT.setVisible(false);
  if (tipsT && fit.tips) {
    tipsT.setFontSize(fit.tips.px);
    fitWrap(tipsT, fit.tips.w);
    tipsT.setPosition(fit.tips.x, fit.tips.y).setData('n', o.tips!.length);
  } else tipsT?.setVisible(false);

  // --- zemin: dokunuş yakalayan karartma, iki yarının gradyan zemini, radyal hız çizgileri ---
  // giriş sahnesinin sarsıntısında kenardan dünya görünmesin diye pay
  const dimM = ent ? 24 : 0,
    dim = scene.add
      .rectangle(-dimM, -dimM, W + dimM * 2, H + dimM * 2, 0x050308, 1)
      .setOrigin(0)
      .setInteractive()
      .setAlpha(0);
  const q = 1, // mantıksal çözünürlük: tram noktaları piksel sanat gibi; GPU yüklemesi (texImage2D) 4 kat küçük
    bgKey = bgTexture(scene, W, H, q, [
      { poly: L.bossPoly, at: L.bossRay, col: mix(bcN, 0x3a1206, 0.25) },
      { poly: L.heroPoly, at: L.heroRay, col: hcN },
    ]),
    bg = bgKey
      ? scene.add
          .image(0, 0, bgKey)
          .setOrigin(0)
          .setScale(1 / q)
          .setAlpha(0)
      : null;
  const span = Math.hypot(W, H),
    pad = VS_AMP + VS_CORE + VS_GLOW + 4,
    bossRays = makeRays(
      Math.PI * 0.5,
      Math.PI,
      phone ? 30 : 40,
      span,
      (d) => rayLen(L.bossRay, d, L.base, 'above', pad, span),
      5,
    ),
    heroRays = makeRays(
      -Math.PI * 0.5,
      0,
      phone ? 30 : 40,
      span,
      (d) => rayLen(L.heroRay, d, L.base, 'below', pad, span),
      9,
    ),
    rayG = scene.add.graphics().setAlpha(0),
    brG = scene.add.graphics(),
    boltG = scene.add.graphics(),
    fxG = scene.add.graphics();

  // --- büstler: rim konturlu doku, hareket izi (renkli yarı saydam kopyalar), kendi yarısına kırpılmış kap ---
  const bossKey0 = `bust_vs_${m.type}`;
  if (!ent && !scene.textures.exists(bossKey0)) {
    const cv = bossBustCanvas(scene, m.type, true); // arka plan figürü yok: kahraman gibi serbest, kutu yok (F5O)
    if (cv) scene.textures.addCanvas(bossKey0, cv);
  }
  const side = (
    src: string | null,
    col: number,
    p: Pt,
    poly: Pt[] | null,
    frame?: { key: string; frame?: string | number },
  ) => {
    const cx = Math.round(p.x + L.bw / 2),
      cy = Math.round(p.y + L.bh / 2),
      key = src ? rimTexture(scene, src, col) : frame!.key,
      fr = src ? undefined : frame!.frame,
      sc0 = src ? L.sc : 0,
      img = scene.add.image(cx, cy, key, fr).setOrigin(0.5);
    const sc = sc0 || Math.max(1, Math.floor(Math.min(L.bw / img.width, L.bh / img.height)));
    img.setScale(sc).setVisible(false);
    const trails = reduce
      ? []
      : [0.16, 0.28, 0.45].map((a) =>
          scene.add
            .image(cx, cy, key, fr)
            .setOrigin(0.5)
            .setScale(sc)
            .setTint(col)
            .setAlpha(0)
            .setData('a', a),
        );
    // ana büst kendi yarısına kırpılır (maske ekranda sabit; Container filtresi iç içe kapta çizmiyor, görüntüye
    // uygulanır). İzler yalnız 0,3 sn girişte görünür ve kendi köşesinden gelir: kırpılmaz (ek framebuffer yok).
    if (poly) clipShape(img, (g) => g.fillPoints(poly.map(V), true));
    const box = scene.add.container(0, 0, [...trails, img]);
    return { img, trails, box, cx, cy, sc, hist: [] as { x: number; y: number; s: number }[], on: false };
  };
  const bossFrame = ent
    ? { key: entrancePage(m.type), frame: ent.vs.rest }
    : scene.textures.exists(bossKey0)
      ? null
      : (() => {
          const P = portraitFrame(scene, m.type, ED[m.type]?.spr ?? m.type, bc);
          return { key: P.key, frame: P.frame };
        })();
  const B = side(bossFrame ? null : bossKey0, bcN, L.boss, L.bossPoly, bossFrame ?? undefined),
    hFig = fig && L.heroFig,
    Hh = side(
      hFig ? figureTexture(scene, o.persona, fig.listen[0]) : bustKey(scene, o.persona),
      hcN,
      L.hero,
      pcFig ? null : L.heroPoly,
    );
  if (hFig) {
    Hh.cx = hFig.x + (fig.w / 2) * hFig.sc;
    Hh.cy = hFig.y + (fig.h / 2) * hFig.sc;
    Hh.sc = hFig.sc;
    for (const x of [Hh.img, ...Hh.trails]) x.setPosition(Hh.cx, Hh.cy).setScale(hFig.sc);
  }
  if (ent) {
    // figürün başı büstün yüz kutusuna oturur
    const seat = vsSeat(ent, L, inp),
      p = entranceSeat(ent, seat.boss, seat.sc);
    B.cx = p.x;
    B.cy = p.y;
    B.sc = seat.sc / (ent.px ?? 1);
    B.img.setPosition(p.x, p.y).setScale(B.sc);
    // iz yok: kopyalar kırpılmadığı için tam figürün bacakları kesitin altında görünürdü
    for (const tr of B.trails.splice(0)) tr.destroy();
  }

  // --- konuşma balonları, "kurumsal sohbet" (F6P varyant B, Cenk seçti): mesaj kartı, konuşanın renginde sol şerit +
  // ad etiketi, köşeli küçük kuyruk. Piksel ızgara (1 mantıksal piksel = PX birim, tam sayı), 1 px #15171c kontur,
  // kırık köşe, 1 px sert gölge (ui/chat-bubble.ts). Kart metne göre ölçülür; eğik duruş yok (okunurluk).
  const tagSize = big ? 16 : 13;
  const paintCol = (p: ChatPaint, col: number, fill: number) =>
    p === 'ink' || p === 'shadow' ? CHAT_INK : p === 'strip' ? col : fill;
  const drawRuns = (
    g: Phaser.GameObjects.Graphics,
    runs: ChatRun[],
    ox: number,
    oy: number,
    col: number,
    fill: number,
  ) => {
    for (const r of runs)
      g.fillStyle(paintCol(r.paint, col, fill), r.paint === 'shadow' ? 0.6 : 1).fillRect(
        ox + r.x * PX,
        oy + r.y * PX,
        r.w * PX,
        PX,
      );
  };
  const balloon = (
    b: Bub,
    col: number,
    txt: Phaser.GameObjects.GameObject[],
    textW: number,
    h: number,
    label: string,
  ) => {
    // ad etiketi önce ölçülür: kart en az etiket kadar geniş
    const tagT = scene.add
        .text(0, 0, label, {
          fontFamily: FONT_PIX,
          fontSize: `${tagSize}px`,
          fontStyle: '700',
          color: chatTagInk(col) ? '#15171c' : '#ffffff',
        })
        .setOrigin(0.5),
      tw = Math.ceil((tagT.width + 10) / PX),
      th = Math.ceil((tagT.height + 2) / PX);
    const cx = Math.round(b.x + b.w / 2),
      cy = Math.round(b.y + b.h / 2),
      k = scene.add.container(cx, cy).setAlpha(0),
      g = scene.add.graphics(),
      wL = Math.max(tw + 8, Math.ceil((textW + PADX * 2 + STRIP_W) / PX)),
      hL = Math.ceil(h / PX),
      ox = -Math.round(wL / 2) * PX,
      oy = -Math.round(hL / 2) * PX,
      card = { w: wL, h: hL, tail: b.tail, at: 0, strip: true };
    card.at = chatTailAt(card, { x: (b.tip.x - cx - ox) / PX, y: (b.tip.y - cy - oy) / PX });
    drawRuns(g, chatRuns(card), ox, oy, col, CHAT_PAPER);
    // metin şeridin payı kadar sağa (kart metne göre ölçüldü)
    for (const t of txt) (t as unknown as { x: number }).x += Math.round(STRIP_W / 2);
    // ad etiketi: kartın üst kenarına oturan sekme (ekranın üstüne taşarsa alt kenara)
    const tg = scene.add.graphics(),
      tx = ox + 4 * PX;
    let ty = oy - Math.round(th * 0.6) * PX;
    if (cy + ty < sa.top + 2) ty = oy + (hL - Math.round(th * 0.4)) * PX;
    drawRuns(tg, chatRuns({ w: tw, h: th, tail: null, at: 0, strip: false }), tx, ty, col, col);
    tagT.setPosition(tx + Math.round((tw * PX) / 2), ty + Math.round((th * PX) / 2));
    k.add([g, ...txt, tg, tagT]).setData('card', {
      x: ox,
      y: Math.min(oy, ty),
      w: wL * PX,
      h: Math.max(oy + hL * PX, ty + th * PX) - Math.min(oy, ty),
    }); // test: sığma taraması (F6P)
    return k;
  };
  say.setPosition(0, -sayH / 2 + PADY);
  rich?.setPosition(-Math.round((rich?.width ?? 0) / 2), -sayH / 2 + PADY);
  rTxt.setPosition(0, -repH / 2 + PADY);
  const tagName = (s: string) => s.toLocaleUpperCase('tr-TR'),
    bossBub = sayH ? balloon(L.bossBub, bcN, [say, ...(rich ? [rich.box] : [])], sayW, sayH, bossName) : null,
    heroBub = repH
      ? balloon(
          { ...L.heroBub, ...fit.heroBub },
          hcN,
          [rTxt],
          repW,
          repH,
          tagName(heroSub.split(/[·•]/)[0].trim() || heroLabel),
        )
      : null;
  if (!bossBub) say.setVisible(false);
  if (!heroBub) rTxt.setVisible(false);

  // --- VS damgası (kırmızı-sarı kontur, metalik dolgu, gölge, eğik) + halka dalgası ---
  const vsStyle = (stroke: string, th: number) => ({
    fontFamily: FONT_PIX,
    fontSize: `${L.vs.size}px`,
    fontStyle: '700',
    color: '#ffffff',
    stroke,
    strokeThickness: th,
  });
  const vsBack = scene.add
      .text(4, 6, 'VS', {
        ...vsStyle('#15111c', 24),
        shadow: { offsetX: 0, offsetY: 0, color: '#000000', blur: 0, fill: true, stroke: true },
      })
      .setOrigin(0.5),
    vsMid = scene.add.text(0, 0, 'VS', vsStyle('#d7192f', 20)).setOrigin(0.5),
    vsTop = scene.add.text(0, 0, 'VS', vsStyle('#ffd84d', 8)).setOrigin(0.5);
  try {
    const ctx = vsTop.context,
      gr = ctx.createLinearGradient(0, 0, 0, vsTop.height);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.45, '#dfe4ee');
    gr.addColorStop(0.55, '#9aa3b5');
    gr.addColorStop(1, '#eef1f7');
    vsTop.setFill(gr as unknown as string);
  } catch {
    /* gradyan yoksa düz beyaz */
  }
  const vsK = scene.add.container(L.vs.x, L.vs.y, [vsBack, vsMid, vsTop]).setRotation(L.vs.rot).setAlpha(0),
    ringG = scene.add.graphics();
  // T30: geçme etiketi (UI etiketi, mizah satırı değil): sağ alt köşe; ipucu/plaka/balon/büst/şeride değerse çizilmez
  const hint = scene.add
    .text(0, 0, vsSkipLabel(screenLayout.current.input === 'touch'), {
      fontFamily: FONT_BODY,
      fontSize: big ? '14px' : '12px',
      fontStyle: '800',
      color: COL.muted,
      stroke: '#15111c',
      strokeThickness: 3,
    })
    .setOrigin(0)
    .setAlpha(0);
  if (plate && fit.plate) {
    plate.setPosition(fit.plate.x, fit.plate.y + 12).setAlpha(0);
    plate.setData('y0', fit.plate.y);
  }
  const hintBox = skipHintBox(inp, fit, heroBub ? repH : 0, Math.ceil(hint.width), Math.ceil(hint.height));
  if (hintBox) hint.setPosition(hintBox.x, hintBox.y);
  else hint.setVisible(false); // yer yoksa çizilmez (kart yine geçilir)

  const shake = (ms: number, px: number) => !reduce && shakeCss(scene.cameras.main, ms, px),
    stage =
      ent && !short
        ? entranceStage(scene, m.type, { inp, col: bcN, name: bossName, calm: reduce, shake, mark })
        : null;
  c.add([
    dim,
    ...(bg ? [bg] : []),
    rayG,
    brG,
    B.box,
    ...(pcFig ? [] : [Hh.box]),
    ...(stage?.layers ?? []),
    boltG,
    ...(pcFig ? [Hh.box] : []), // PC: kahraman kesitin önünde, fırlattığı da kesilmez
    fxG,
    bP.k,
    hP.k,
    tipT,
    ...(tipsT ? [tipsT] : []),
    ...(bossBub ? [bossBub] : []),
    ...(heroBub ? [heroBub] : []),
    vsK,
    ringG,
    ...(plate ? [plate] : []),
    hint,
  ]);
  if (!bossBub) c.add(say);
  if (!heroBub) c.add(rTxt);
  if (rich && !bossBub) c.add(rich.box);
  c.setData('reply', reply || null).setData('t0', scene.time.now); // test, kareler
  c.setData('line', line || null).setData('src', said.src); // test (vs-lines çifti mi, yedek mi)
  c.setData('plate', plate ? m.mod!.name : null); // test
  c.setData('tipsShown', tipsT?.visible ? (tipsT.getData('n') as number) : 0); // T21: ekrandaki ipucu sayısı (baştan)
  c.setData('short', short)
    .setData('layout', L)
    .setData('plan', plan)
    .setData('events', evts)
    .setData('evAt', evAt)
    .setData('fig', fig); // test
  c.setData('bubs', { boss: bossBub, hero: heroBub, bc: bcN, hc: hcN }); // test: balon önizlemesi (F6P)

  // figür: boss konuşurken dinleyerek girer; boss sözünü bitirince imza hareketi, sonra kendi lafı
  const figClock: FigClock | null =
    hFig && plan.heroAt != null
      ? {
          from: plan.heroAt,
          at: plan.moveAt,
          typed: plan.replyAt + (reply && !short ? vsTypeMs(reply, VS.replyTypeMs) : 0),
          // laf kart kapanana dek okunur: solarken dinleme karesine dönmez
          end: plan.replyRead >= plan.holdMs ? Infinity : plan.replyRead,
          talk: true,
          calm: reduce,
        }
      : null;
  // vuruş karesine kadar geçen süre (kısa sürümde de aynı kareler)
  const figHit = hFig ? moveHit(fig) : 0;
  // rim payı dahil çizilen satır sayısı: figürün altı balonun arkasında biter (PC'de hiç kesilmez: yazılar yanında)
  const figRows = hFig
    ? Math.min(
        Math.ceil((hFig.box.y + hFig.box.h - hFig.y) / hFig.sc) + 4,
        Math.max(1, Math.floor(((pcFig ? Infinity : figLow(fit)) - hFig.y) / hFig.sc)),
      )
    : 0;
  // --- zaman çizelgesi ---
  const tw = (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => scene.tweens.add(cfg),
    cues: { ms: number; fn: () => void }[] = [],
    // zaman çizelgesi `time.now`'a bağlı (daktilo ve kareler gibi): yavaş karede Clock gecikmesi sırayı kaydırmasın
    at = (ms: number, fn: () => void) => void cues.push({ ms, fn }),
    rnd = lcg(31);
  tw({ targets: [dim, ...(bg ? [bg] : [])], alpha: 1, duration: 110 });
  tw({ targets: rayG, alpha: 1, duration: 220, delay: 60 });

  // şimşek: soldan sağa akar, sonra titreşir; yeniden çakmalar (iniş, VS) — tam ekran değil, şerit çevresi
  const boltMs = short ? 110 : VS.boltMs,
    x0 = L.bolt[0].x,
    x1 = L.bolt[L.bolt.length - 1].x,
    strikes: number[] = [plan.boltAt + boltMs];
  let shape = L.bolt,
    strikeIx = -1;
  const restrike = (ms: number) => strikes.push(ms);
  const parts: Part[] = [];
  const burst = (n: number) => {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const p = sparkAt(shape, rnd, [0xffffff, 0xfff3a8, bcN, hcN]);
      if (p) parts.push(p);
    }
  };

  // giriş: büyük ölçekten oturur (geri sekme), iz kopyaları; sonra hareket (geri çekil → atıl → otur) + imza efekti
  const enter = (S: typeof B, from: Pt, inMs: number) => {
    const dist = Math.max(W, H) * (reduce ? 0.25 : 0.55);
    S.img
      .setPosition(S.cx + from.x * dist, S.cy + from.y * dist)
      .setScale(S.sc * (reduce ? 1 : 1.7))
      .setVisible(true);
    S.on = true;
    tw({
      targets: S.img,
      x: S.cx,
      y: S.cy,
      scale: S.sc,
      duration: inMs,
      ease: reduce ? 'Cubic.Out' : 'Back.Out',
      onComplete: () => {
        S.on = false;
        for (const tr of S.trails) tr.setAlpha(0);
      },
    });
  };
  const pose = (S: typeof B, toward: Pt, lean0: number, fxId: string, fxDir: Pt) => {
    const k = S.sc,
      lean = pcFig && S === Hh ? 0 : lean0,
      pf = poseOf(fxId),
      fxCol = pf.col ? hexN(pf.col, '#ffffff') : fxId === o.persona ? hcN : bcN,
      fire = (dx = 0, dy = 0) => {
        // figürde imza noktası figürün kendi kaydından (bardak yer değiştirdi)
        const [ax, ay] =
            S === Hh && hFig
              ? [fig.burst[0] - fig.w / 2, fig.burst[1] - fig.h / 2]
              : [pf.at[0] - 32, pf.at[1] - 36],
          fx0 = S.cx + ax * k + toward.x * L.bw * 0.15 * dx,
          fy0 = S.cy + ay * k + toward.y * L.bw * 0.15 * dy;
        parts.push(...burstFx(pf.fx, fx0, fy0, fxCol, fxDir, rnd));
        // çarpma parlaması: imza noktasında kısa, büyük yıldız (lokal; ekran beyazlamaz)
        parts.push({
          x: fx0,
          y: fy0,
          vx: 0,
          vy: 0,
          g: 0,
          life: 0.2,
          t: 0,
          s: 34,
          col: 0xffffff,
          rot: 0.3,
          vr: 0,
          shape: 3,
        });
        if (pf.fx !== 'star')
          parts.push(
            ...burstFx('star', S.cx + toward.x * 30, S.cy + toward.y * 30, 0xffffff, fxDir, rnd).slice(0, 6),
          );
        mark(`fx:${pf.fx}`);
      };
    if (reduce) {
      fire();
      tw({ targets: S.img, scale: k * 1.05, duration: 90, yoyo: true, ease: 'Quad.Out' });
      return;
    }
    // hareket büst boyuna oranlı (küçük ekranda da okunur); her hareket dinlenme değerine (konum, ölçek, açı) oturur
    // PC'de kahraman alt kenara basar, yanında plakası ve balonu var: hareketi kısa, eğilmeden (fırlatma onlara değmez)
    const st = pcFig && S === Hh ? 0.25 : 1,
      u = L.bw * st,
      back = u * 0.05,
      lunge = u * 0.15,
      rest = { x: S.cx, y: S.cy, scaleX: k, scaleY: k, rotation: 0, duration: 300, ease: 'Back.Out' };
    const steps: Record<string, unknown>[] =
      pf.move === 'tilt'
        ? // makine: kesik kafa eğişi (adım adım), göz yarığından tarama, ters yöne bir tık, otur
          [
            { rotation: -0.12, duration: 70, ease: 'Stepped', easeParams: [2] },
            { rotation: -0.12, scaleX: k * 1.04, scaleY: k * 1.04, duration: 110 },
            {
              rotation: 0.07,
              duration: 60,
              ease: 'Stepped',
              easeParams: [2],
              onComplete: () => (fire(), shake(160, 4)),
            },
            { x: S.cx + 2, duration: 30 },
            { x: S.cx - 2, duration: 30 },
            rest,
          ]
        : pf.move === 'adjust'
          ? // kravat düzeltir gibi doğrulur (uzar), sonra parmakla öne atılır
            [
              { y: S.cy - u * 0.04, scaleX: k * 0.97, scaleY: k * 1.07, duration: 140, ease: 'Quad.Out' },
              { y: S.cy, scaleX: k, scaleY: k, duration: 70, ease: 'Quad.In', onComplete: () => fire() },
              {
                x: S.cx + toward.x * lunge * 0.7,
                y: S.cy + toward.y * lunge * 0.7,
                scaleX: k * 1.1,
                scaleY: k * 0.94,
                rotation: lean,
                duration: 90,
                ease: 'Quad.In',
                onComplete: () => shake(180, 5),
              },
              rest,
            ]
          : pf.move === 'tap'
            ? // saate iki kez vurur: iki kısa sekme, ikincisinde kadran
              [
                { scaleX: k * 1.05, scaleY: k * 0.95, y: S.cy + u * 0.02, duration: 70, ease: 'Quad.Out' },
                { scaleX: k, scaleY: k, y: S.cy, duration: 70 },
                { scaleX: k * 1.08, scaleY: k * 0.92, y: S.cy + u * 0.03, duration: 70, ease: 'Quad.Out' },
                {
                  x: S.cx + toward.x * lunge * 0.5,
                  y: S.cy + toward.y * lunge * 0.5,
                  scaleX: k * 1.06,
                  scaleY: k * 1.06,
                  duration: 90,
                  onComplete: () => (fire(), shake(160, 4)),
                },
                rest,
              ]
            : pf.move === 'stab'
              ? // kalemi yukarı saplar: aşağı çömel, yukarı-öne atıl
                [
                  {
                    y: S.cy + back,
                    scaleX: k * 1.06,
                    scaleY: k * 0.94,
                    rotation: 0.05,
                    duration: 110,
                    ease: 'Quad.Out',
                  },
                  {
                    x: S.cx + toward.x * lunge,
                    y: S.cy - u * 0.08,
                    scaleX: k * 0.92,
                    scaleY: k * 1.12,
                    rotation: lean,
                    duration: 80,
                    ease: 'Quad.In',
                    onComplete: () => (fire(1, 0), shake(200, 6)),
                  },
                  { x: S.cx + toward.x * lunge * 0.8 + 3, duration: 40 },
                  { x: S.cx + toward.x * lunge * 0.8 - 3, duration: 40 },
                  rest,
                ]
              : // atıl: geri çekil → atıl (ezilip uzar, eğilir) → titre → otur
                [
                  {
                    x: S.cx - toward.x * back,
                    y: S.cy - toward.y * back,
                    scaleX: k * (1 - 0.06 * st),
                    scaleY: k * (1 + 0.06 * st),
                    rotation: -lean * 0.4,
                    duration: 110,
                    ease: 'Quad.Out',
                  },
                  {
                    x: S.cx + toward.x * lunge,
                    y: S.cy + toward.y * lunge,
                    scaleX: k * (1 + 0.14 * st),
                    scaleY: k * (1 - 0.1 * st),
                    rotation: lean,
                    duration: 80,
                    ease: 'Quad.In',
                    onComplete: () => (fire(1, 1), shake(200, 6)),
                  },
                  { x: S.cx + toward.x * lunge * 0.8 + 3, duration: 40 },
                  { x: S.cx + toward.x * lunge * 0.8 - 3, duration: 40 },
                  rest,
                ];
    scene.tweens.chain({ targets: S.img, tweens: steps as Phaser.Types.Tweens.TweenBuilderConfig[] });
  };
  const slamPlate = (P: typeof bP, dx: number) => {
    P.k.setPosition(P.x0 + dx, P.y0).setScale(reduce ? 1 : 1.9);
    tw({ targets: P.k, x: P.x0, scale: 1, alpha: 1, duration: 150, ease: 'Back.Out' });
  };
  const slamBub = (k: Phaser.GameObjects.Container) => {
    k.setScale(reduce ? 1 : 1.3);
    tw({ targets: k, scale: 1, alpha: 1, duration: 150, ease: 'Back.Out' });
    shake(120, 2);
  };

  const toHero = { x: -0.8, y: 0.6 },
    toBoss = { x: 0.8, y: -0.6 };
  at(plan.bossAt, () => {
    mark('boss');
    if (short && !reduce) {
      // kısa giriş: çekiş sesi kayarken, vuruş yerine otururken (kısık)
      playCue(ent?.sound?.draw, 0.7);
      if (ent?.sound?.hit) at(plan.bossAt + VS.s.bossInMs, () => playCue(ent.sound?.hit, 0.7));
    }
    if (!stage) return enter(B, L.bossFrom, short ? VS.s.bossInMs : VS.bossInMs);
    if (done) return;
    // şimşek sahneyi böler: figür yerinden VS köşesine sıçrar (kendi yarısına kırpılı, alt gövde kesitin altında kalır)
    const p = stage.cut({ x: bP.x0 + 70 * (phone ? 1 : -1), y: bP.y0 + 24 });
    B.img.setVisible(true);
    if (reduce) return;
    B.img.setPosition(p.x, p.y).setScale(p.sc);
    tw({ targets: B.img, x: B.cx, y: B.cy, scale: B.sc, duration: 170, ease: 'Cubic.Out' });
    shake(200, 5);
  });
  at(plan.bossPose, () => {
    if (!short && !ent) {
      pose(B, toHero, -0.07, m.type, toHero);
      restrike(plan.bossPose + 170);
    }
  });
  at(plan.bossPose + (short ? -60 : 60), () => {
    slamPlate(bP, phone ? -40 : 40);
    if (tipT.text) tw({ targets: tipT, alpha: 1, duration: 200, delay: phone ? 120 : 500 });
    if (tipsT?.visible) tw({ targets: tipsT, alpha: 1, duration: 200, delay: phone ? 320 : 700 });
  });
  at(plan.sayAt, () => {
    mark('bossLine');
    if (bossBub) slamBub(bossBub);
  });
  if (plan.heroAt != null) {
    const hAt = plan.heroAt,
      inMs = short ? VS.s.heroInMs : VS.heroInMs;
    at(hAt, () => {
      mark('hero');
      enter(Hh, L.heroFrom, inMs);
      if (!short) restrike(hAt + inMs);
    });
    // kısa sürümde kahraman sessiz: hareket yok, yalnız plaka (alt yarı boş kalmasın; F5O)
    // figürde atılmanın çarpması (`POSE_HIT`) vuruş karesine denk gelir
    if (!short)
      at(plan.moveAt + Math.max(0, figHit - POSE_HIT), () => pose(Hh, toBoss, 0.06, o.persona, toBoss));
    at(hAt + inMs + 60, () => slamPlate(hP, phone ? 40 : -40));
  }
  if (heroBub)
    at(plan.replyAt, () => {
      mark('heroLine');
      slamBub(heroBub);
    });
  if (plan.stampAt != null) {
    // figürün vuruşu görülsün: damga ondan sonra çarpar, kart kapanmadan okunur
    const sAt = figClock
      ? Math.max(plan.stampAt, Math.min(plan.holdMs - 500, plan.moveAt + figHit + 400))
      : plan.stampAt;
    at(sAt, () => {
      mark('vs');
      vsK.setAlpha(1).setScale(reduce ? 1 : hFig ? 1.5 : 2.4);
      tw({ targets: vsK, scale: 1, duration: 170, ease: 'Back.Out' });
      shake(220, 4);
      restrike(sAt + 60);
      if (!reduce) {
        const ring = { t: 0 };
        tw({
          targets: ring,
          t: 1,
          duration: 460,
          delay: 90,
          ease: 'Quad.Out',
          onUpdate: () => {
            const t = ring.t;
            ringG.clear();
            ringG
              .lineStyle(8 * (1 - t) + 1, 0xffffff, 0.85 * (1 - t))
              .strokeCircle(L.vs.x, L.vs.y, 34 + 170 * t);
            const t2 = Math.max(0, t - 0.18) / 0.82;
            if (t2 > 0)
              ringG
                .lineStyle(5 * (1 - t2) + 1, 0xffd84d, 0.7 * (1 - t2))
                .strokeCircle(L.vs.x, L.vs.y, 30 + 140 * t2);
          },
          onComplete: () => ringG.clear(),
        });
      }
    });
  }
  at(plan.keyArm, () => tw({ targets: hint, alpha: 1, duration: 160 })); // T30: kilit bitince belirir
  if (plate) {
    const pAt = short ? plan.sayAt : (plan.stampAt ?? plan.sayAt) + 250;
    at(pAt, () => {
      tw({ targets: plate, y: plate.getData('y0'), alpha: 1, duration: 180, ease: 'Quad.Out' });
      Audio.sfx('stamp');
    });
  }

  // daktilo: harf sayısı geçen süreden (yavaş karede de balon dolu; UX 2026-12-02 P2-9). Kısa sürümde daktilo yok.
  // Hız `vsPlan` ile aynı kaynaktan (`vsTypePer`): sıra boss lafının daktilosu bitince kahramanda (F6P).
  const chars = [...(rich ? rich.text : line)],
    per = vsTypePer(chars.length, VS.sayTypeMs),
    typeAt = plan.sayAt + VS.typeLead,
    rChars = [...reply],
    rPer = vsTypePer(rChars.length, VS.replyTypeMs),
    rAt = plan.replyAt + VS.typeLead;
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
    if (n >= chars.length) {
      typing = false;
      evAt.typed = el; // test: boss lafının daktilosu bitti (F6P: kahraman bundan ≤ 250 ms sonra)
    }
  };
  // kartın kendi saati: sahne saatinin ölçekli karesi (Clock ve tween'lerle aynı tabanda; uzun karede sıra kaymaz,
  // `time.timeScale` ile ağır çekim kare/GIF alınabilir)
  let el = 0,
    sparkAcc = 0;
  const trailStep = (S: typeof B) => {
    if (!S.on || !S.trails.length) return;
    S.hist.push({ x: S.img.x, y: S.img.y, s: S.img.scaleX });
    if (S.hist.length > 12) S.hist.shift();
    S.trails.forEach((tr, i) => {
      const h = S.hist[Math.max(0, S.hist.length - 1 - (S.trails.length - i) * 2)],
        // iz kırpılmaz: büst durunca (iz üst üste binince) görünmez olur, yoksa kesitin altındaki kısmı belirir
        d = Math.hypot(h.x - S.img.x, h.y - S.img.y);
      tr.setPosition(h.x, h.y)
        .setScale(h.s)
        .setAlpha(tr.getData('a') * Math.min(1, Math.max(0, (d - 6) / 40)));
    });
  };
  const frame = (dt: number) => {
    // şimşek
    // ara sıra kendiliğinden yeniden çakar (okuma sırasında sahne donmasın)
    if (!reduce && !short && el - strikes[strikes.length - 1] > 1400) restrike(el);
    const p = Math.min(1, Math.max(0, (el - plan.boltAt) / boltMs)),
      cut = x0 + (x1 - x0) * p;
    let k = 1,
      halo = 0;
    for (let i = strikes.length - 1; i >= 0; i--) {
      const s = strikes[i];
      if (el < s || el > s + 260) continue;
      if (i !== strikeIx) {
        strikeIx = i;
        if (!reduce) {
          shape = jitter(L.bolt, VS_JITTER, rnd);
          burst(i === 0 ? 10 : 16);
        }
      }
      const e = el - s;
      if (!reduce) {
        halo = Math.max(0, 1 - e / 220);
        k = e < 160 ? (Math.floor(e / 45) % 2 ? 0.45 : 1) : 1;
      }
      break;
    }
    boltG.clear();
    brG.clear();
    if (p > 0) {
      drawBolt(boltG, cutLine(shape, cut), bcN, hcN, k, p < 1 && !reduce ? 1 : halo);
      const since = strikeIx >= 0 ? el - strikes[strikeIx] : 0,
        bk = reduce ? 0.7 : Math.max(0.3, 1 - since / 500) * k;
      L.branches.forEach((br, j) => {
        if (br[0].x > cut) return;
        drawBranch(brG, br, j % 2 === 0 ? mix(bcN, 0xffffff, 0.25) : mix(hcN, 0xffffff, 0.25), bk);
      });
    }
    // kıvılcımlar: çakarken yoğun, sonra seyrek
    if (!reduce && p > 0) {
      sparkAcc += dt * (p < 1 || el < plan.boltAt + boltMs + 400 ? 70 : 12);
      const vis = cutLine(shape, cut);
      while (sparkAcc >= 1) {
        sparkAcc -= 1;
        const sp = sparkAt(vis, rnd, [0xffffff, 0xfff3a8, bcN, hcN]);
        if (sp) parts.push(sp);
      }
    }
    rayG.clear();
    drawRays(rayG, L.bossRay, bossRays, mix(bcN, 0xffffff, 0.6), reduce ? 0 : dt);
    drawRays(rayG, L.heroRay, heroRays, mix(hcN, 0xffffff, 0.6), reduce ? 0 : dt);
    fxG.clear();
    if (parts.length > 220) parts.splice(0, parts.length - 220);
    stepParts(fxG, parts, dt);
    trailStep(B);
    trailStep(Hh);
    // PC: figür alt kenara basık kalır (sekme ve atılma onu yerden kaldırıp büstün kesik altını göstermesin)
    if (pcFig && Hh.img.visible)
      Hh.img.y = Math.max(Hh.img.y, Hh.cy + (Hh.img.height / 2) * (Hh.sc - Hh.img.scaleY));
    stage?.tick(el, dt);
    if (figClock && Hh.img.visible)
      Hh.img
        .setTexture(figureRim(scene, o.persona, figureFrame(fig!, figClock, el)))
        .setCrop(0, 0, Hh.img.width, figRows);
    if (ent && B.img.visible)
      B.img.setFrame(
        short && el < 130
          ? ent.quick
          : vsFrameOf(ent, el, stage ? plan.bossAt : plan.sayAt, short ? plan.sayAt + 420 : plan.sayEnd),
      );
  };
  // ham kare süresi (loop.time farkı): Phaser `delta`yı yumuşatır (yükte 16,7 ms'de kalır, kart 4 kat yavaşlar);
  // sekme dönüşü sıçramasın diye 250 ms tavan
  let last = -1;
  const onUpdate = (time: number, delta: number) => {
    if (!c.active) return;
    const raw = last < 0 ? delta : time - last;
    last = time;
    const d = Math.min(250, Math.max(0, raw)) * scene.time.timeScale,
      dt = Math.min(0.05, d / 1000);
    el += d;
    c.setData('el', el); // test, kareler
    if (cues.length) {
      const due = cues.filter((q) => q.ms <= el);
      if (due.length) {
        for (let i = cues.length - 1; i >= 0; i--) if (cues[i].ms <= el) cues.splice(i, 1);
        due.sort((a, b) => a.ms - b.ms).forEach((q) => c.active && q.fn());
      }
    }
    if (typing && el >= typeAt) typeTo(short ? chars.length : Math.floor((el - typeAt) / per) + 1);
    if (rTyping && el >= rAt) {
      // kısa sürümde daktilo yok: cevap tam metinle çarpar (boss lafı gibi)
      const kk = short ? rChars.length : Math.min(rChars.length, Math.floor((el - rAt) / rPer) + 1);
      if (kk !== rn) rTxt.setText(rChars.slice(0, (rn = kk)).join(''));
      if (rn >= rChars.length) {
        rTyping = false;
        evAt.replyTyped = el; // test: cevap balonu tam metinle ekranda (F6V)
      }
    }
    rich?.tick(dt);
    frame(dt);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  const unhook = () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
  frame(0);
  // kart başka bir boss girişiyle ya da sahneyle silinirse zamanlayıcılar silinmiş yazılara dokunmasın
  c.once('destroy', () => {
    typing = rTyping = false;
    unhook();
    rich?.destroy();
    if (ent) entranceDone(m.type);
    if (bgKey) scene.time.delayedCall(0, () => scene.textures.exists(bgKey) && scene.textures.remove(bgKey));
  });

  let done = false,
    offKey = () => {};
  const close = (by: 'timer' | 'tap' | 'key') => {
    if (done || !c.active) return;
    done = true;
    evAt.close = el; // test: kapanışın kartın saatindeki anı ve nedeni (F6V)
    c.setData('closeBy', by);
    offKey();
    if (by !== 'timer') o.skip?.(); // T30: geçildi (ağır çekim de biter)
    typing = rTyping = false;
    const out = plan.outMs,
      dist = Math.max(W, H) * 0.5;
    for (const [S, f] of [
      [B, L.bossFrom],
      [Hh, L.heroFrom],
    ] as const)
      tw({ targets: S.img, x: S.cx + f.x * dist, y: S.cy + f.y * dist, duration: out, ease: 'Cubic.In' });
    tw({
      targets: c,
      alpha: 0,
      duration: out,
      onComplete: () => {
        c.destroy();
        o.done?.(c);
      },
    });
    o.hold(false);
  };
  // D1 (QA B2 dersi): yalnız geçiş açıldıktan SONRA başlayan dokunuş kapatır; önceden basılı joystick parmağı kalkınca
  // değil; kapatan, kartta başlayan AYNI dokunuşun kalkışı (ikinci parmak inerken kalkan joystick parmağı kapatmaz).
  // T30 (Cenk 2026-12-19): geçiş `VS.skipLock` (0,4 sn) sonra açılır; eski F5O/F6V gecikmesi (VS damgası, cevap okundu)
  // kalktı. Kartın kendi saatiyle (`el`): Phaser zamanlayıcısı yükte yavaşlar, sıra ile geçiş aynı saatte kalsın.
  at(plan.arm, () => {
    if (done) return;
    let id = -1;
    const onDown = (p: Phaser.Input.Pointer) => {
      id = p.id;
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      if (id >= 0 && p.id === id) close('tap');
    };
    dim.on('pointerdown', onDown).on('pointerup', onUp); // dim kartın çocuğu: kartla birlikte silinir
    c.setData('armed', true); // test
  });
  at(plan.keyArm, () => {
    const kb = scene.input.keyboard;
    if (done || !kb) return;
    // PC: Enter / Space / Esc (ui/vs-skip.ts)
    const h = (e: KeyboardEvent) => {
      if (!vsSkipKey(e.key, e.repeat) || done) return;
      e.preventDefault(); // tuş tüketildi: aynı Esc molayı açmasın (GameScene `defaultPrevented`)
      close('key');
    };
    kb.on('keydown', h);
    offKey = () => kb.off('keydown', h);
    c.once('destroy', offKey);
  });
  c.setData('holdMs', plan.holdMs).setData('outMs', plan.outMs); // test
  c.setData('replyAt', reply ? plan.replyAt : null); // test
  c.setData('replyRead', reply ? plan.replyRead : null); // test (F6V)
  // süre Phaser saatiyle (yük bekçisi); kartın kendi saati (daktilo) gerideyse cevap okunmadan kapanmasın (F6V)
  const timeUp = () => (el >= plan.replyRead ? close('timer') : at(plan.replyRead, () => close('timer')));
  c.setData('holdEv', scene.time.delayedCall(plan.holdMs, timeUp)); // test: süre mi doldu, dokunuş mu kapattı
  return c;
}
