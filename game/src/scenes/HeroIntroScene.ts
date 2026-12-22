import Phaser from 'phaser';
import { uiCamera, uiK, view, shakeCss } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import { Haptic } from '../platform/haptics';
import { PERSONA, WD, type PersonaId } from '../data';
import { Audio } from '../systems/audio';
import { Flow } from '../systems/flow-director';
import { introLine } from '../systems/intro-line';
import { lineRuleOf } from '../systems/line-rule';
import { setLineRule } from '../systems/lines/book';
import { readTime } from '../systems/speech';
import { Save } from '../systems/save';
import { COL, FONT_BODY, FONT_PIX } from '../ui/theme';
import { heroFigure, isInk, scaleTop } from '../art/hero-look';
import { bustKey } from '../ui/bust-face';
import { figureFrame, figureTexture } from '../ui/hero-figure';
import { HERO_COL } from '../ui/heroArt';
import { effects, roleLine } from '../ui/persona-info';
import { ultiDesc } from '../systems/ulti';
import { hasIcon } from '../ui/icons';
import { Access } from '../ui/access';
import { onConfirm } from '../ui/keys';
import { vsReduced } from '../ui/vs-fx';
import { clipShape } from '../ui/clip';

/** Mürekkep figürün tuvali ekran enini en çok bu kadar aşar (telefon) */
const INTRO_BLEED = 1.13;

/**
 * Mesai başı kahraman cut-in'i (boss gelişiyle aynı dil: eğik şerit, hız çizgileri, önden büst, isim).
 * Her persona için ilk kez tam tanıtım (~2,6 sn: rol, silah + etkiler, alıntı balonu), sonraki günler kısa
 * (~1,3 sn: şerit + büst + lakap). Dokununca biter. Sonra akış `morning` (prolog / sabah sahnesi / mesai).
 * Görülenler kayıtta `seen.hero`. Pixel artist portresi atlas'ta `hero_<id>` olarak gelirse o kullanılır.
 */
export class HeroIntroScene extends Phaser.Scene {
  private persona: PersonaId = 'pinar';
  private finished = false;
  /** Survivor Mülakat Günü (ADR 0022): cut-in'den sonra sabah yok, doğrudan mesai (mülakat kartı oyunda) */
  private iv = false;
  constructor() {
    super('HeroIntro');
  }
  /** Günün giriş cümlesi; Mülakat'ta mod verisinin satır kapısıyla (`line-rule.ts`), seçimden sonra kapı kalkar. */
  private dayLine(id: PersonaId) {
    setLineRule(lineRuleOf({ mode: 'survivor', iv: this.iv }));
    try {
      return introLine(id, Save.data.day, Save.data.runs);
    } finally {
      setLineRule(null);
    }
  }
  create(data: { persona: PersonaId; iv?: boolean }) {
    uiCamera(this);
    this.persona = data.persona;
    this.iv = !!data.iv;
    this.finished = false;
    const id = this.persona,
      P = PERSONA[id],
      { width: W, height: H } = view(this),
      sa = insets(),
      full = !Save.heroSeen(id), // görülenler kayıtta `seen.hero` (eski `of_hero_seen`)
      // günün giriş cümlesi: her mesai farklı (systems/intro-line.ts), seçim ekranındaki balonla aynı
      line = this.dayLine(id);
    Save.markHero(id);
    const col = HERO_COL[id],
      colN = parseInt(col.slice(1), 16),
      dark = Phaser.Display.Color.IntegerToColor(colN).darken(62).color;
    this.cameras.main.setBackgroundColor(0x050308);

    // --- şerit: ekranın ~%42'sinde, eğik ---
    const ANG = -0.16,
      bandY = Math.round(sa.top + (H - sa.top - sa.bottom) * 0.42),
      bandH = Math.round(Math.min(H * 0.3, 260)),
      tan = Math.tan(ANG),
      bandBottom = (x: number) => bandY + bandH / 2 + (x - W / 2) * tan;
    const band = this.add.container(W / 2, bandY).setRotation(ANG);
    const speed = this.add.graphics();
    band.add([
      this.add.rectangle(0, 0, W * 1.6, bandH, dark, 1),
      speed,
      this.add.rectangle(0, -bandH / 2, W * 1.6, 4, colN, 1),
      this.add.rectangle(0, bandH / 2, W * 1.6, 4, colN, 1),
    ]);
    band.setScale(0, 1);
    const lines = Array.from({ length: 30 }, (_, k) => ({
      y: ((k * 37) % bandH) - bandH / 2,
      x: ((k * 113) % (W * 1.6)) - W * 0.8,
      len: 30 + ((k * 53) % 90),
      v: 900 + ((k * 71) % 700),
      a: 0.18 + ((k * 29) % 40) / 100,
    }));
    this.events.on('update', (_t: number, dms: number) => {
      const dt = Math.min(0.05, dms / 1000);
      speed.clear();
      for (const l of lines) {
        l.x -= l.v * dt;
        if (l.x + l.len < -W * 0.8) l.x += W * 1.6 + l.len;
        speed.fillStyle(0xffffff, l.a).fillRect(l.x, l.y, l.len, 2);
      }
    });

    // --- yazılar ---
    const tag = this.add
      .text(W / 2, sa.top + 18, `${Save.dayName().toLocaleUpperCase('tr-TR')} · 09:00 · MESAİ`, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: col,
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    const name = this.add
      .text(W / 2, sa.top + 38, P.lakap, {
        fontFamily: FONT_PIX,
        fontSize: '48px',
        fontStyle: '700',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 8,
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    // pixel yazı yalnız ızgara boylarında (48 → 32 → 24)
    for (const f of [32, 24]) if (name.width > W - 24) name.setFontSize(f);
    const role = this.add
      .text(W / 2, name.y + name.height - 2, roleLine(P), {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '600',
        color: COL.ink,
      })
      .setOrigin(0.5, 0)
      .setAlpha(0);
    // --- büst: artist portresi > ev yapımı büst ---
    // v2 büyük figür (art/hero-look.ts): ölçek yüksekliğe ve gövde enine (yüz + bardak) göre, tuvalin boş payına değil
    let img: Phaser.GameObjects.Image;
    const fig = heroFigure(id);
    if (this.textures.get('sp').has(`hero_${id}`)) img = this.add.image(0, 0, 'sp', `hero_${id}`);
    else img = this.add.image(0, 0, fig ? figureTexture(this, id, fig.listen[0]) : bustKey(this, id));
    const bw = fig ? fig.body[1] - fig.body[0] : img.width,
      bh = fig ? fig.h - scaleTop(fig) : img.height,
      // büst yazıların altında kalsın (baş rol satırına binmesin)
      room = bandBottom(W / 2) - (role.y + role.height + 6),
      // mürekkep kadrosu: ölçek kişinin gövdesine değil ortak tuvale göre (herkes aynı), kenardan taşma payı INTRO_BLEED
      fitW = fig && isInk(fig) ? (W * INTRO_BLEED) / fig.w : (W * (fig ? 0.96 : 0.92)) / bw,
      fitK = Math.min(fitW, (H * 0.5) / bh, room / bh),
      // mürekkep figürü iki kat ayrıntılı: ölçeği cihaz pikselinde tam sayı
      sc = fig && isInk(fig) ? Math.max(1, Math.floor(fitK * uiK())) / uiK() : Math.max(3, Math.floor(fitK)),
      bx = Math.round(W / 2 + (fig ? (fig.w - fig.body[0] - fig.body[1]) / 2 : 0) * sc),
      by = Math.round(bandBottom(W / 2) - (img.height * sc) / 2);
    img
      .setScale(sc)
      .setOrigin(0.5)
      .setPosition(W + (bw * sc) / 2 + 20, by);
    clipShape(img, (g) =>
      g.fillPoints(
        [
          new Phaser.Math.Vector2(-W, -H),
          new Phaser.Math.Vector2(W * 2, -H),
          new Phaser.Math.Vector2(W * 2, bandBottom(W * 2)),
          new Phaser.Math.Vector2(-W, bandBottom(-W)),
        ],
        true,
      ),
    );

    const below: Phaser.GameObjects.GameObject[] = [];
    let y = bandBottom(W / 2) + 26;
    if (full) {
      // silah + etkiler
      // silah satırı: pixel ikon (×2) + ad, ortalı; altında etkiler
      const k = this.add.container(W / 2, y + 18).setAlpha(0); // ikon satırı ortası (ikon 36 px)
      const ws = [P.start, P.start2].filter((s): s is string => !!s);
      const row: Phaser.GameObjects.GameObject[] = [];
      let rx = 0;
      for (const s of ws) {
        if (rx) rx += 16;
        if (hasIcon(this, s)) {
          row.push(this.add.image(rx, 0, `ic_${s}`).setOrigin(0, 0.5).setScale(2));
          rx += 36 + 6;
        }
        const tx = this.add
          .text(rx, 0, WD[s].name, { fontFamily: FONT_BODY, fontSize: '15px', fontStyle: '800', color: col })
          .setOrigin(0, 0.5);
        row.push(tx);
        rx += tx.width;
      }
      for (const o of row) (o as Phaser.GameObjects.Image).x -= rx / 2;
      const fx = this.add
        .text(0, 26, effects(P).join('   '), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: col,
          align: 'center',
          wordWrap: { width: W - 40 },
        })
        .setOrigin(0.5, 0);
      k.add([...row, fx]);
      y += 18 + 26 + fx.height + 14;
      below.push(k);
    }
    const ud = ultiDesc(id);
    if (ud) {
      // ulti: ad (persona renginde) + ne yaptığı (düz işlev, data/ulti.json `desc`); kısa sürümde de
      const un = this.add
        .text(W / 2, y, `ULTİ · ${ud.name.toLocaleUpperCase('tr')}`, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '900',
          color: col,
        })
        .setOrigin(0.5, 0);
      const udT = this.add
        .text(W / 2, un.y + un.height + 2, ud.desc, {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: COL.ink,
          align: 'center',
          wordWrap: { width: W - 40 },
        })
        .setOrigin(0.5, 0);
      below.push(this.add.container(0, 0, [un, udT]).setAlpha(0));
      y = udT.y + udT.height + 12;
    }
    if (line) {
      // alıntı balonu (satır kapısı uygun satır bırakmadıysa yok)
      const q = this.add
        .text(W / 2, y + 12, `"${line}"`, {
          fontFamily: FONT_BODY,
          fontSize: '16px',
          fontStyle: '800',
          color: COL.paperInk,
          align: 'center',
          wordWrap: { width: W - 72 },
        })
        .setOrigin(0.5, 0);
      const bubble = this.add
        .rectangle(W / 2, q.y + q.height / 2, q.width + 28, q.height + 20, COL.paper)
        .setStrokeStyle(3, colN);
      const tail = this.add.triangle(W / 2, bubble.y - bubble.height / 2 - 6, 0, 10, 14, 10, 7, 0, COL.paper);
      const bc = this.add.container(0, 0, [bubble, tail, q]).setAlpha(0);
      below.push(bc);
    }

    // --- zamanlama ---
    const T = full ? 1 : 0.6;
    this.tweens.add({ targets: band, scaleX: 1, duration: 140, ease: 'Cubic.Out' });
    this.tweens.add({
      targets: img,
      x: bx,
      duration: 260 * T + 60,
      delay: 80,
      ease: 'Back.Out',
      onComplete: () => {
        shakeCss(this.cameras.main, 120, 3);
        Haptic.medium();
        // imza boyunca tuvalin tamamı ekranda: eşya, kopya, el kenarda kesilmez
        const half = fig ? (fig.w * sc) / 2 : 0,
          moveX = half * 2 >= W ? W / 2 : Phaser.Math.Clamp(bx, half, W - half);
        if (fig) this.act(img, id, bx, isInk(fig) ? moveX : bx);
      },
    });
    Audio.sfx('lvl');
    this.tweens.add({ targets: [tag, name, role], alpha: 1, duration: 200, delay: 180 * T });
    below.forEach((o, i) =>
      this.tweens.add({ targets: o, alpha: 1, duration: 220, delay: (full ? 520 : 300) + i * 260 }),
    );
    // kısa sürümde de cümle okunacak kadar kalır (readTime), dokununca geçer
    this.time.delayedCall(Math.max(full ? 2600 : 1300, 600 + readTime(line) * 1000), () => this.done());
    this.input.once('pointerup', () => this.done());
    onConfirm(this, () => this.done()); // PC: Enter / Space
  }
  /** v2 figür: yudumlayarak girdi; yerine oturunca imza hareketi (gerilme → fırlatma), sonra bekleyiş ve yudum.
   * `x`: figürün yeri, `moveX`: imza karelerinde tuvalin ekranda kaldığı yer */
  private act(img: Phaser.GameObjects.Image, id: PersonaId, x: number, moveX: number) {
    const fig = heroFigure(id)!;
    const clock = {
      from: 0,
      at: 0,
      typed: 0,
      end: 0,
      talk: false,
      calm: vsReduced(Access.shake && !Access.noFlash),
    };
    let el = 0;
    const moves = fig.move.map((m) => m[0]),
      step = (_t: number, d: number) => {
        if (!img.active) return;
        const f = figureFrame(fig, clock, (el += d));
        img.setTexture(figureTexture(this, id, f));
        const to = moves.includes(f) ? moveX : x,
          k = uiK();
        // imza başlarken yana kayar, sonra yerine oturur (~60 ms)
        img.x =
          Math.abs(to - img.x) < 1 ? to : Math.round((img.x + (to - img.x) * Math.min(1, d / 60)) * k) / k;
      };
    this.events.on('update', step);
    this.events.once('shutdown', () => this.events.off('update', step));
  }
  private done() {
    if (this.finished) return;
    this.finished = true;
    if (this.iv) Flow.send(this, { type: 'startShift', data: { persona: this.persona, iv: true } });
    else Flow.send(this, { type: 'morning', persona: this.persona });
  }
}
