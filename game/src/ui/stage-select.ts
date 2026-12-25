import Phaser from 'phaser';
import type { PersonaId } from '../data';
import { Haptic } from '../platform/haptics';
import { uiInsets, uiK } from '../platform/screen';
import { heroFigure } from '../art/hero-look';
import { Audio } from '../systems/audio';
import { bustKey, framePortrait } from './bust-face';
import { rubber, snapTarget, velocity } from './carousel';
import { figureTexture } from './hero-figure';
import { HERO_COL } from './heroArt';
import { focusable, horizontalFallback } from './keys';
import { KIT, num } from './kit-ink';
import { glyph, panel } from './kit-parts';
import type { Rect } from './layout';
import { StageArt, STAGE_SIL, stageData } from './stage-art';
import { idleFrame } from './stage-idle';
import { MoveRun } from './stage-move';
import { stagePanel, type PanelBox, type PanelInfo } from './stage-panel';
import { stageCx, stagePlace, TALLEST, type StagePlace } from './stage-place';
import { COL, FONT_BODY, FONT_PIX } from './theme';
import { reducedMotion } from './ulti-ready-view';
import { mix } from './vs-fx';

/**
 * Sahneli karakter seçimi (docs/ux/layout-system.md §6.1; Cenk 2026-12-24): her persona ekranı dolduran bir sayfa (kendi
 * sahnesi + boydan figürü), sayfalar cam panonun altında kayar; panoda künye (`ui/stage-panel.ts`) ve 11 yüz + Ayrıntı.
 * Yerleşim `ui/stage-place.ts` (saf), dokular `ui/stage-art.ts` (seçili + iki komşu). Doku gelene dek aynı yerde siluet;
 * kaydı olmayan (ya da yüklenemeyen) karakter eski büyük figürü ve sabah yolu sahnesiyle durur. Karaktere geçilince imza
 * hareketi bir kez oynar, sonra pozunda durur (`ui/stage-move.ts`). Kayıt okumaz: her şey çağıranın
 * (`scenes/TitleScene.ts`) verisi.
 */
export interface StagePage {
  id: PersonaId;
  i: number;
  locked: boolean;
}
interface Page extends StagePage {
  /** siluet olarak dur (kilitli ya da töreni bekleyen yeni açılan) */
  dark: boolean;
  c: Phaser.GameObjects.Container;
  art: Phaser.GameObjects.Image[];
  fig: Phaser.GameObjects.Image | null;
  stamp: Phaser.GameObjects.Container | null;
}
export interface StageOpt {
  W: number;
  H: number;
  wide: boolean;
  touch: boolean;
  ids: PersonaId[];
  start: number;
  locked: (id: PersonaId) => boolean;
  fresh: PersonaId[];
  info: (id: PersonaId) => PanelInfo;
  /** eski görünüm: sabah yolu sahnesi (160×90) */
  ride: (id: PersonaId) => HTMLCanvasElement | null;
  detail: () => void;
  detailLabel: string;
  /** İÇ İLAN damgası (yalnız Aday Dosyası) */
  notice: string | null;
  /** BAŞLA'nın yanında kat düğmesine yer aç (Survivor) */
  venue?: boolean;
  blocked: () => boolean;
  /** seçim değişti (ilk kurulum dahil) */
  picked: (p: StagePage) => void;
}
export interface StageProbe {
  strip: Rect;
  info: Rect;
  thumb: number;
  detail: Rect | null;
  /** denetim: panodaki parçalar, pano ve figürün ekrandaki kutusu, dokular hazır mı */
  boxes: PanelBox[];
  panel: Rect;
  figure: Rect;
  ready: boolean;
}

/** uzak yüze dokununca dokuları en çok bu kadar bekler, sonra siluetle kayar */
const WAIT_MS = 320,
  SLIDE_MS = 220,
  LOCK_BODY = 0x14112a;

/** Kilitli siluet: gövde koyu, yalnız arka ışığın rengi kalır. */
function lockTexture(scene: Phaser.Scene, src: string, w: number, h: number, rim: string): string {
  const key = `${src}_lock`;
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.drawImage(scene.textures.get(src).getSourceImage() as CanvasImageSource, 0, 0);
  const im = g.getImageData(0, 0, w, h),
    d = im.data,
    r = num(rim),
    lit = mix(r, LOCK_BODY, 0.05);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const c = ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) === r ? lit : LOCK_BODY;
    d[i] = c >> 16;
    d[i + 1] = (c >> 8) & 255;
    d[i + 2] = c & 255;
  }
  g.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv);
  return key;
}
/** Kadro yüzünün siluet sürümü (kilitli) */
function faceSil(scene: Phaser.Scene, id: PersonaId): string {
  const key = `herosil_${id}`,
    src = bustKey(scene, id);
  if (scene.textures.exists(key)) return key;
  const from = scene.textures.get(src).getSourceImage() as HTMLCanvasElement,
    cv = document.createElement('canvas');
  cv.width = from.width;
  cv.height = from.height;
  const g = cv.getContext('2d')!;
  g.drawImage(from, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#171429';
  g.fillRect(0, 0, cv.width, cv.height);
  scene.textures.addCanvas(key, cv);
  return key;
}
/** Lastik damga (eğik, çerçeveli): kilitlide "İK ONAYI BEKLENİYOR", törende "İK ONAYLADI". */
function stampOf(scene: Phaser.Scene, lines: string[], color: number, x: number, y: number, fill: boolean) {
  const txt = scene.add
      .text(0, 0, lines.join('\n'), {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '800',
        color: '#' + color.toString(16).padStart(6, '0'),
        align: 'center',
        lineSpacing: -3,
      })
      .setOrigin(0.5),
    box = scene.add
      .rectangle(0, 0, txt.width + 14, txt.height + 8)
      .setStrokeStyle(3, color)
      .setFillStyle(COL.paper, fill ? 1 : 0.82);
  return scene.add.container(x, y, [box, txt]).setAngle(-9);
}
/** F6T: yeni açılan personanın "YENİ" rozeti (kırmızı hap; yüzün üst kenarında) */
function newTag(scene: Phaser.Scene, x: number, y: number) {
  const t = scene.add
      .text(0, 0, 'YENİ', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '900', color: '#ffffff' })
      .setOrigin(0.5, 0.52),
    c = scene.add.container(x, y, [
      scene.add.rectangle(0, 0, Math.ceil(t.width) + 6, 15, 0xd63a52).setStrokeStyle(2, 0x15171c),
      t,
    ]);
  c.setDepth(5).setScale(0);
  scene.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
  return c;
}

export class StageSelect {
  readonly place: StagePlace;
  readonly pages: Page[] = [];
  readonly probe: StageProbe;
  /** test (F6T): açılma töreni: yeni açılanlar, şeridi renge dönen, görünür "YENİ" rozeti, damgası çakılan sayısı */
  readonly unlock: { fresh: string[]; revealed: number; tags: number; stamped: number };
  cur: number;
  private strip: Phaser.GameObjects.Container;
  private info: Phaser.GameObjects.Container;
  private art: StageArt;
  private faces: {
    bg: Phaser.GameObjects.Rectangle;
    im: Phaser.GameObjects.Image;
    ring: Phaser.GameObjects.Graphics;
  }[] = [];
  private detailParts: Phaser.GameObjects.GameObject[] = [];
  private hint: Phaser.GameObjects.Text | null = null;
  private slide: Phaser.Tweens.Tween | null = null;
  private drag: { x0: number; pts: [number, number][] } | null = null;
  /** uzak yüze dokunuldu: dokular gelsin diye bekleyen kayma */
  private waiting: { from: number; until: number } | null = null;
  /** ekranda yan yana duran iki sayfa (kayma sürerken) */
  private from = -1;
  private move: MoveRun;
  /** vuruşta sahnenin üstünde kayan kopyası: asıl resim yerinde durur, kenarda boşluk açılmaz */
  private jolt: Phaser.GameObjects.Image | null = null;
  private arrive = new Map<number, () => void>();
  private calm = reducedMotion();

  constructor(
    private s: Phaser.Scene,
    private o: StageOpt,
  ) {
    const { W, H } = o,
      data = stageData(s),
      cells = data ? Object.values(data.who) : [];
    this.place = stagePlace({
      W,
      H,
      k: uiK(),
      safe: uiInsets(),
      touch: o.touch,
      wide: o.wide,
      venue: o.venue,
      tallest: cells.length ? Math.max(...cells.map((c) => c.foot[1])) : TALLEST,
    });
    const p = this.place;
    this.cur = o.start;
    this.unlock = { fresh: [...o.fresh], revealed: 0, tags: 0, stamped: 0 };
    this.probe = {
      strip: { x: p.faces.x, y: p.faces.y, w: p.faces.w, h: p.faces.h },
      info: { x: 0, y: 0, w: 0, h: 0 },
      thumb: p.faces.size,
      detail: null,
      boxes: [],
      panel: p.panel,
      figure: { x: 0, y: 0, w: 0, h: 0 },
      ready: false,
    };
    this.art = new StageArt(
      s,
      data,
      (_id, c) => ({
        v: {
          w: Math.ceil(W / p.a),
          h: Math.ceil(H / p.a),
          cx: Math.round(stageCx(p, c, W) / p.a),
          floor: Math.round(p.floor / p.a),
        },
        // ayaklar düğmenin arkasında kalıyorsa figür orada biter (altındaki aralıktan ayak görünmesin)
        rows: (foot) => Math.floor((p.bottom + (p.wide ? 0 : p.start.h / 2) - (p.floor - foot * p.a)) / p.a),
      }),
      (id) => this.dress(this.page(id)),
      (id) => this.strip_(this.page(id)),
      (id) => this.moves(this.page(id)),
    );
    this.move = new MoveRun(s.time.now);
    this.strip = s.add.container(0, 0);
    o.ids.forEach((id, i) => this.pages.push(this.mkPage(id, i)));
    this.input();
    panel(s, 'glass', p.panel.x, p.panel.y, p.panel.w, p.panel.h);
    this.info = s.add.container(0, 0);
    this.mkFaces();
    if (o.notice) this.mkNotice(o.notice);
    this.strip.x = this.baseX(this.cur);
    const tick = () => this.update();
    s.events.on('update', tick);
    s.events.once('shutdown', () => {
      s.events.off('update', tick);
      this.art.destroy();
    });
    this.select();
    this.ceremony();
  }

  get current() {
    return this.pages[this.cur];
  }
  private page(id: PersonaId) {
    return this.pages[this.o.ids.indexOf(id)];
  }
  private baseX = (i: number) => -i * this.o.W;

  // ---------- sayfalar
  private mkPage(id: PersonaId, i: number): Page {
    const { W, H } = this.o,
      locked = this.o.locked(id),
      c = this.s.add.container(i * W, 0).setVisible(false),
      rim = num(HERO_COL[id]);
    c.add(this.s.add.rectangle(0, 0, W, H, mix(rim, 0x1b172e, 0.72)).setOrigin(0));
    this.strip.add(c);
    const page: Page = {
      id,
      i,
      locked,
      dark: locked || this.o.fresh.includes(id),
      c,
      art: [],
      fig: null,
      stamp: null,
    };
    if (locked) {
      page.stamp = stampOf(this.s, ['İK ONAYI', 'BEKLENİYOR'], 0xc2384f, this.figX(id), H * 0.45, false);
      c.add(page.stamp);
    }
    return page;
  }
  private figX(id: PersonaId) {
    const c = this.art?.cell(id) ?? stageData(this.s)?.who[id];
    return c ? stageCx(this.place, c, this.o.W) : this.place.cx;
  }
  /** görüntüleri bırak (doku bellekten çıkıyor ya da sayfa yeniden giyiniyor) */
  private strip_(pg: Page) {
    for (const q of pg.art) {
      this.s.tweens.killTweensOf(q);
      q.destroy();
    }
    pg.art = [];
    pg.fig = null;
    if (pg.i === this.cur) this.shake(0);
    const k = `stage_fig_${pg.id}_lock`;
    if (this.s.textures.exists(k)) this.s.textures.remove(k);
  }
  /** sayfayı eldeki dokularla kur: sahne, sonra figür (yoksa siluet; kaydı yoksa eski görünüm) */
  private dress(pg: Page) {
    const p = this.place,
      cell = this.art.cell(pg.id),
      fig = this.art.figKey(pg.id),
      bg = this.art.bgKey(pg.id),
      had = !!pg.fig?.getData('stage'),
      put = (im: Phaser.GameObjects.Image) => {
        pg.art.push(im);
        pg.c.addAt(im, pg.art.length);
        return im;
      };
    this.strip_(pg);
    if (bg) {
      put(this.s.add.image(0, 0, bg).setOrigin(0).setScale(p.a));
    } else if (this.art.failed(pg.id)) this.ride(pg, put);
    if (pg.locked && pg.art.length) pg.art[0].setTint(0xa4a3a8);
    if (this.art.failed(pg.id)) pg.fig = this.classic(pg, put);
    else if (cell) {
      const x = this.figX(pg.id),
        y = p.floor;
      if (fig) {
        // görüntünün noktası ayak: bekleyiş ve hareket şeridi (kutuları ayrı) aynı yere oturur
        const key = pg.dark ? lockTexture(this.s, fig, cell.w, cell.h, cell.rim) : fig;
        pg.fig = put(this.s.add.image(x, y, key, pg.dark ? undefined : 0))
          .setDisplayOrigin(...cell.foot)
          .setScale(p.a);
        pg.fig.setData('stage', true).setData('y', y);
        if (!had && !this.calm)
          this.s.tweens.add({ targets: pg.fig, alpha: { from: 0, to: 1 }, duration: 120 });
      } else if (this.s.textures.exists(STAGE_SIL)) {
        const T = this.s.textures.get(STAGE_SIL);
        if (!T.has(pg.id)) T.add(pg.id, 0, ...cell.sil);
        const top = y - cell.foot[1] * p.a;
        pg.fig = put(this.s.add.image(x - cell.foot[0] * p.a, top, STAGE_SIL, pg.id))
          .setOrigin(0)
          .setScale(p.a * 2)
          .setData('y', top);
      }
    }
  }
  /** eski görünüm: 160×90 sabah yolu sahnesi, ekranı kaplayan en küçük tam sayı ölçekte */
  private ride(pg: Page, put: (im: Phaser.GameObjects.Image) => Phaser.GameObjects.Image) {
    const key = `stage_ride_${pg.id}`,
      cv = this.s.textures.exists(key) ? null : this.o.ride(pg.id);
    if (cv) this.s.textures.addCanvas(key, cv);
    if (!this.s.textures.exists(key)) return;
    const { W, H } = this.o,
      q = Math.ceil(Math.max(W / 160, H / 90) * uiK()) / uiK();
    put(
      this.s.add
        .image(Math.round((W - 160 * q) / 2), Math.round((H - 90 * q) / 2), key)
        .setOrigin(0)
        .setScale(q),
    );
  }
  /** eski görünüm: 240×184 bel üstü figür, düğmenin (yatayda ekranın) üst kenarına oturur */
  private classic(pg: Page, put: (im: Phaser.GameObjects.Image) => Phaser.GameObjects.Image) {
    const f = heroFigure(pg.id);
    if (!f) return null;
    const k = uiK(),
      p = this.place,
      room = this.o.W - p.panel.x - p.panel.w,
      q =
        Math.max(1, Math.floor(Math.min((p.bottom * 0.7) / f.h, (room + 40) / (f.body[1] - f.body[0])) * k)) /
        k,
      y = p.bottom - f.h * q,
      im = put(
        this.s.add.image(p.cx - ((f.body[0] + f.body[1]) / 2) * q, y, figureTexture(this.s, pg.id, f.idle)),
      );
    im.setOrigin(0).setScale(q).setData('y', y);
    if (pg.dark) im.setTint(0x14112a).setTintMode(Phaser.TintModes.FILL);
    return im;
  }

  // ---------- pano
  private mkFaces() {
    const { faces: f } = this.place,
      s = this.s,
      at = (i: number) => ({
        x: f.x + (i % f.cols) * (f.size + f.gap),
        y: f.y + Math.floor(i / f.cols) * (f.size + f.gap),
      });
    this.pages.forEach((pg, i) => {
      const { x, y } = at(i),
        bg = s.add
          .rectangle(x, y, f.size, f.size, num(pg.dark ? '#46416e' : KIT.paper))
          .setOrigin(0)
          .setInteractive({ useHandCursor: true }),
        im = this.seat(s.add.image(0, 0, pg.dark ? faceSil(s, pg.id) : bustKey(s, pg.id)), x, y),
        ring = s.add.graphics({ x, y });
      bg.on('pointerup', () => !this.drag && this.goTo(i));
      this.faces.push({ bg, im, ring });
    });
    // on ikinci göz: Ayrıntı (kilitli personada gizli)
    const { x, y } = at(this.pages.length),
      box = s.add.rectangle(x, y, f.size, f.size, 0x2e2950).setOrigin(0).setStrokeStyle(2, 0x6a6298),
      ic = glyph(s, 'new', x + f.size / 2, y + f.size * 0.34, KIT.yellow, 2),
      lb = s.add
        .text(x + f.size / 2, y + f.size * 0.74, this.o.detailLabel, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '600',
          color: KIT.paper,
        })
        .setOrigin(0.5);
    const open = () => !this.o.blocked() && !this.current.locked && this.o.detail();
    box.setInteractive({ useHandCursor: true }).on('pointerup', open);
    focusable(s, box, open, { id: 'btn:detail' });
    this.detailParts = [box, ic, lb];
    this.probe.detail = { x, y, w: f.size, h: f.size };
  }
  /** yüz çerçevesi: karenin `at` px içinden `t` kalınlıkta dört kenar */
  private edge(g: Phaser.GameObjects.Graphics, at: number, t: number, col: string) {
    const n = this.place.faces.size - at * 2;
    g.fillStyle(num(col))
      .fillRect(at, at, n, t)
      .fillRect(at, at + n - t, n, t)
      .fillRect(at, at + t, t, n - 2 * t)
      .fillRect(at + n - t, at + t, t, n - 2 * t);
  }
  /** yüz karenin altına otursun, omuzun altında boşluk kalmasın */
  private seat(im: Phaser.GameObjects.Image, x: number, y: number) {
    const n = this.place.faces.size,
      q = framePortrait(im, x, y, n, n),
      f = q.getData('pf') as { cy: number; ch: number; scale: number } | undefined,
      low = f ? y + n - (q.y + (f.cy + f.ch) * f.scale) : 0;
    return low > 1 ? q.setY(q.y + low) : q;
  }
  /** İÇ İLAN damgası: panonun sağ üst köşesinde eğik kırmızı (mülakat kartıyla aynı dil) */
  private mkNotice(label: string) {
    const { panel: b } = this.place,
      t = this.s.add
        .text(0, 0, label, { fontFamily: FONT_PIX, fontSize: '16px', color: KIT.bad })
        .setOrigin(0.5),
      r = this.s.add.rectangle(0, 0, t.width + 10, t.height + 4, COL.paper).setStrokeStyle(2, num(KIT.bad));
    this.s.add
      .container(b.x + b.w - t.width / 2 - 6, b.y - (b.w < 170 ? 5 : 0), [r, t])
      .setAngle(-6)
      .setName('adayStamp');
  }
  private buildInfo() {
    const pg = this.current,
      p = this.place;
    this.s.tweens.killTweensOf(this.info);
    this.info.removeAll(true);
    const r = stagePanel(this.s, this.o.info(pg.id), p.text, p.wide, uiK());
    this.info.add(r.objs);
    this.hint = r.hint;
    for (const q of this.detailParts) (q as Phaser.GameObjects.Text).setVisible(!pg.locked);
    const b = r.boxes.filter((q) => q.k !== 'end'),
      x = Math.min(...b.map((q) => q.x)),
      y = Math.min(...b.map((q) => q.y));
    this.probe.boxes = r.boxes;
    this.probe.info = {
      x,
      y,
      w: Math.max(...b.map((q) => q.x + q.w)) - x,
      h: Math.max(...b.map((q) => q.y + q.h)) - y,
    };
    const c = this.art.cell(pg.id),
      a = p.a;
    if (c)
      this.probe.figure = {
        x: this.figX(pg.id) - c.foot[0] * a,
        y: p.floor - c.foot[1] * a,
        w: c.w * a,
        h: c.h * a,
      };
    this.info.setAlpha(0).setY(6);
    this.s.tweens.add({ targets: this.info, alpha: 1, y: 0, duration: 140, ease: 'Cubic.Out' });
  }

  // ---------- imza hareketi
  /** bu sayfada hareket oynar mı: kaydı var, kilitli siluet değil, "hareketi azalt" kapalı */
  private moves = (pg: Page) => !this.calm && !pg.locked && !!this.art.cell(pg.id)?.move;
  /** figürün karesi; şerit değişince görüntünün ayak noktası da değişir */
  private frame(im: Phaser.GameObjects.Image, key: string, f: number, foot: [number, number]) {
    if (im.texture.key !== key) im.setTexture(key, f).setDisplayOrigin(...foot);
    else if (String(im.frame.name) !== String(f)) im.setFrame(f, false, false);
  }
  /** ayrılınan sayfa: yarıda kesilen hareket pozuna döner */
  private repose(pg: Page) {
    const key = this.art.figKey(pg.id),
      cell = this.art.cell(pg.id);
    this.shake(0);
    if (key && cell && pg.fig && pg.fig.texture.key === this.art.moveKey(pg.id))
      this.frame(pg.fig, key, 0, cell.foot);
  }
  /** vuruş: sahne `dx` px kayar, pano ve düğmeler oynamaz */
  private shake(dx: number) {
    const bg = this.art.bgKey(this.current.id) && this.current.art[0];
    if (!dx || !bg) {
      this.jolt?.destroy();
      this.jolt = null;
      return;
    }
    if (!this.jolt) {
      this.jolt = this.s.add.image(0, bg.y, bg.texture.key).setOrigin(0).setScale(bg.scaleX);
      this.current.c.addAt(this.jolt, this.current.c.getIndex(bg) + 1);
    }
    this.jolt.setX(bg.x + dx);
  }

  // ---------- seçim ve kayma
  /** seçili karakter küçük bir hamleyle canlanır */
  hop(px = 10) {
    const f = this.current.fig;
    if (!f || this.s.tweens.isTweening(f)) return;
    const y = f.getData('y') as number;
    this.s.tweens.add({
      targets: f,
      y: y - px,
      duration: 90,
      yoyo: true,
      ease: 'Cubic.Out',
      onComplete: () => f.setY(y),
    });
  }
  /** kilitli: koşul sallanır, damga zıplar */
  nope() {
    const h = this.hint,
      st = this.current.stamp;
    if (!this.current.locked) return;
    Haptic.heavy();
    if (h) {
      this.s.tweens.killTweensOf(h);
      h.setX(this.place.text.x);
      this.s.tweens.add({ targets: h, x: h.x + 6, duration: 45, yoyo: true, repeat: 2 });
    }
    if (st && !this.s.tweens.isTweening(st))
      this.s.tweens.add({ targets: st, scale: 1.15, duration: 80, yoyo: true, ease: 'Cubic.Out' });
  }
  goTo(i: number) {
    i = Phaser.Math.Clamp(i, 0, this.pages.length - 1);
    if (this.o.blocked()) return;
    const old = this.cur;
    if (i === old) {
      if (!this.waiting) this.glide(this.from >= 0 ? this.from : old);
      return;
    }
    this.repose(this.current);
    this.cur = i;
    Haptic.select();
    Audio.sfx('swing');
    this.select();
    this.settle();
    // sürükleyerek gelinen komşu hemen kayar; uzağa atlayan dokularını kısa süre bekler (yoksa siluet)
    if (Math.abs(i - old) === 1 || this.art.ready(this.current.id)) this.glide(old);
    else this.waiting = { from: old, until: this.s.time.now + WAIT_MS };
  }
  /** süren kaymayı bitmiş say: bütün sayfalar kendi yerinde */
  private settle() {
    this.slide?.stop();
    this.slide = null;
    this.waiting = null;
    if (this.from >= 0) this.pages[this.from].c.x = this.from * this.o.W;
    this.from = -1;
  }
  /** eski sayfa yeni sayfanın yanına konur, ikisi birlikte kayar: uzaklık ne olursa olsun tek adım */
  private glide(old: number) {
    const { W } = this.o,
      to = this.baseX(this.cur),
      off = this.strip.x - this.baseX(old);
    this.waiting = null;
    if (old !== this.cur && Math.abs(old - this.cur) > 1) {
      const side = old < this.cur ? -1 : 1;
      this.pages[old].c.x = (this.cur + side) * W;
      this.strip.x = this.baseX(this.cur + side) + off;
      this.from = old;
    } else if (old !== this.cur) this.from = old;
    if (this.strip.x === to) return this.settle();
    this.slide = this.s.tweens.add({
      targets: this.strip,
      x: to,
      duration: SLIDE_MS,
      ease: 'Cubic.Out',
      onComplete: () => {
        this.settle();
        this.art.keep(this.near().map((i) => this.pages[i].id));
      },
    });
  }
  /** seçili ve iki komşusu */
  private near() {
    return [this.cur, this.cur + 1, this.cur - 1].filter((i) => i >= 0 && i < this.pages.length);
  }
  private select() {
    const pg = this.current,
      near = this.near();
    this.move.arrive(this.moves(pg));
    this.o.picked(pg);
    this.faces.forEach((f, i) => {
      const on = i === this.cur;
      // seçili: 3 px sarı + dışında 2 px mürekkep; öbürleri 2 px mürekkep
      f.ring.clear();
      if (on) this.edge(f.ring, -2, 2, KIT.ink);
      this.edge(f.ring, 0, on ? 3 : 2, on ? KIT.yellow : KIT.ink);
    });
    this.buildInfo();
    // bellekte: seçili, iki komşusu ve ekrandan henüz çıkmamış olan (o, kayma bitince bırakılır)
    const stay = this.pages.filter((q) => q.c.visible && !near.includes(q.i)).map((q) => q.i);
    this.art.keep([...near, ...stay].map((i) => this.pages[i].id));
    for (const i of near) if (!this.pages[i].art.length) this.dress(this.pages[i]);
    this.arrive.get(this.cur)?.();
  }

  // ---------- jest: sürükle / fiske / dokun (iOS kenar jesti için yanlardan 12 px içeride)
  private input() {
    const s = this.s,
      p = this.place,
      y0 = p.panel.y,
      zone = s.add
        .zone(12, y0, this.o.W - 24, (p.wide ? this.o.H - 8 : p.start.y - 6) - y0)
        .setOrigin(0)
        .setInteractive();
    zone.on('pointerdown', (q: Phaser.Input.Pointer) => {
      if (this.o.blocked()) return;
      if (this.slide || this.waiting) {
        this.settle();
        this.strip.x = this.baseX(this.cur);
      }
      this.drag = { x0: q.x / uiK(), pts: [[q.x / uiK(), s.time.now]] };
    });
    const move = (q: Phaser.Input.Pointer) => {
        const d = this.drag;
        if (!d || !q.isDown) return;
        const x = q.x / uiK();
        d.pts.push([x, s.time.now]);
        if (d.pts.length > 8) d.pts.shift();
        this.strip.x = this.baseX(this.cur) + rubber(x - d.x0, this.cur, this.pages.length);
      },
      up = (q: Phaser.Input.Pointer) => {
        const d = this.drag;
        if (!d) return;
        const x = q.x / uiK(),
          dx = x - d.x0;
        this.drag = null;
        if (Math.abs(dx) < 8) {
          this.strip.x = this.baseX(this.cur);
          if (x < p.panel.x + p.panel.w && d.x0 < p.panel.x + p.panel.w) return;
          if (this.current.locked) return this.nope();
          Haptic.select();
          return this.hop(8);
        }
        const t = snapTarget(
          this.cur,
          this.pages.length,
          dx,
          velocity([...d.pts, [x, s.time.now]]),
          this.o.W * 0.6,
        );
        if (t === this.cur) this.glide(this.cur);
        else this.goTo(t);
      };
    s.input.on('pointermove', move);
    s.input.on('pointerup', up);
    s.events.once('shutdown', () => {
      s.input.off('pointermove', move);
      s.input.off('pointerup', up);
    });
    // PC: Sol/Sağ karakter değiştirir (odak aynı satırda bir öğedeyse önce o satırda gezer)
    horizontalFallback(s, (d) => this.goTo(this.cur + d));
  }
  private update() {
    const now = this.s.time.now,
      still = !this.drag && !this.slide;
    if (still) this.art.pump(this.move.playing);
    const w = this.waiting;
    if (w && (this.art.ready(this.current.id) || now >= w.until)) this.glide(w.from);
    // ekranda yalnız görünen sayfalar çizilir
    for (const pg of this.pages) {
      const x = pg.c.x + this.strip.x,
        hold = this.waiting ? pg.i === this.waiting.from : Math.abs(x) < this.o.W - 0.5;
      pg.c.setVisible(
        this.from >= 0 && !this.waiting ? hold && (pg.i === this.cur || pg.i === this.from) : hold,
      );
    }
    const pg = this.current,
      cell = this.art.cell(pg.id);
    if (cell && pg.fig?.getData('stage') && !pg.dark && !this.calm) {
      const mk = this.art.moveKey(pg.id),
        v = this.move.step(now, still && !w && this.art.ready(pg.id), mk ? cell.move! : null);
      if (v.f >= 0 && mk) this.frame(pg.fig, mk, v.f, cell.move!.foot);
      else this.frame(pg.fig, this.art.figKey(pg.id)!, idleFrame(v.idle, cell.n), cell.foot);
      if (v.jolt || this.jolt) this.shake(v.jolt);
    }
    this.probe.ready = still && !w && this.art.ready(pg.id);
  }

  // ---------- açılma töreni (F6T): seçim DEĞİŞMEZ; yeni açılanın yüzü siluetten renge döner + "YENİ" rozeti, sahne o yöne
  // kısa dürtülür; sayfasına ilk gelişte "İK ONAYLADI" çakılır. Tören bir kez (`seenUnlock`, çağıran yazar).
  private ceremony() {
    const s = this.s,
      n = this.place.faces.size;
    this.o.fresh.forEach((id, k) => {
      const pg = this.page(id);
      if (!pg) return;
      const t = this.faces[pg.i];
      let revealed = false,
        tag: Phaser.GameObjects.Container | null = null,
        glow: Phaser.GameObjects.Rectangle | null = null;
      const reveal = () => {
        if (revealed) return;
        revealed = true;
        this.unlock.revealed++;
        pg.dark = false;
        if (pg.art.length) this.dress(pg);
        this.seat(t.im.setTexture(bustKey(s, id)), t.bg.x, t.bg.y);
        t.bg.setFillStyle(num(KIT.paper));
        const fl = s.add.rectangle(t.bg.x, t.bg.y, n, n, 0xffffff, 0.9).setOrigin(0);
        s.tweens.add({
          targets: fl,
          alpha: 0,
          duration: 520,
          ease: 'Cubic.Out',
          onComplete: () => fl.destroy(),
        });
        if (pg.i === this.cur) return void this.arrive.get(pg.i)?.();
        glow = s.add
          .rectangle(t.bg.x - 2, t.bg.y - 2, n + 4, n + 4)
          .setOrigin(0)
          .setStrokeStyle(2, 0xffd84d, 1);
        s.tweens.add({
          targets: glow,
          alpha: 0.35,
          duration: 700,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
        tag = newTag(s, t.bg.x + n / 2, t.bg.y);
        this.unlock.tags++;
        Haptic.medium();
        Audio.sfx('lvl');
        if (this.drag || this.slide || this.waiting) return;
        const x0 = this.baseX(this.cur);
        this.slide = s.tweens.add({
          targets: this.strip,
          x: x0 + (pg.i > this.cur ? -16 : 16),
          duration: 170,
          yoyo: true,
          ease: 'Sine.Out',
          onComplete: () => {
            this.strip.x = this.baseX(this.cur);
            this.slide = null;
          },
        });
      };
      this.arrive.set(pg.i, () => {
        this.arrive.delete(pg.i);
        reveal();
        if (tag) {
          tag.destroy();
          glow?.destroy();
          tag = glow = null;
          this.unlock.tags--;
        }
        this.unlock.stamped++;
        const st = stampOf(s, ['İK', 'ONAYLADI'], 0x1f7a45, this.figX(id), this.o.H * 0.45, true);
        pg.c.add(st);
        st.setScale(2.4).setAlpha(0);
        s.tweens.chain({
          targets: st,
          tweens: [
            {
              scale: 1,
              alpha: 1,
              duration: 160,
              ease: 'Cubic.In',
              onComplete: () => {
                Haptic.medium();
                Audio.sfx('lvl');
              },
            },
            { alpha: 0, delay: 1400, duration: 400, onComplete: () => st.destroy() },
          ],
        });
      });
      s.time.delayedCall(400 + k * 900, reveal);
    });
  }
}
