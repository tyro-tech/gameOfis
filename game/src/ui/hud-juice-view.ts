import Phaser from 'phaser';
import { view } from '../platform/screen';
import { Access } from './access';
import { COL } from './theme';
import { vsReduced } from './vs-fx';
import {
  LVL_MOMENT_MS,
  approach,
  lowEdge,
  lvlPulse,
  lvlRing,
  newTrail,
  tickAlpha,
  trailStep,
  type Trail,
} from './hud-juice';

/** can kayıp şeridi rengi (kalp ikonunun açık tonu, palet) */
const TRAIL_C = 0xffb3bb;
/** az can kenarı rengi (bilet ikonunun kırmızısı, palet) */
const EDGE_C = 0xd63a52;
/** kenar bantları: kalınlık (px) ve göreli alfa; dıştan içe söner (yumuşatma yok, düz bantlar) */
const EDGE_BANDS: [number, number][] = [
  [4, 1],
  [4, 0.6],
  [4, 0.3],
];
/** terfi anı halkası rengi: TERFİ çubuğunun sarısı */
const RING_C = COL.postitN;
/** XP uç parlaması: çubuğun yanıp sönme açığı (palet) */
const TICK_C = 0xfff3b0;
const TICK_W = 3;

/**
 * HUD his katmanı (T7; kurallar `ui/hud-juice.ts`). UIScene her karede `frame` çağırır, terfi anında `moment`.
 * Nesneler: can çubuğunun altında kayıp şeridi, XP çubuğunun üstünde uç parlaması, ekran kenarında az can kenarı
 * (HUD'un altında, `depth` −1), terfi anı halkası. Hepsi kozmetik; düzen değişince sahneyle birlikte yeniden kurulur.
 */
export class HudJuice {
  private trail: Phaser.GameObjects.Rectangle;
  private tick: Phaser.GameObjects.Rectangle;
  private edge: Phaser.GameObjects.Graphics;
  private ring: Phaser.GameObjects.Graphics;
  private tr: Trail;
  private xpShown = -1;
  private tickAt = -Infinity;
  private momentAt = -Infinity;
  private ringAt = { x: 0, y: 0 };
  private calm = false;
  private calmAt = -Infinity;
  private lastNow = -1;

  constructor(
    scene: Phaser.Scene,
    private hp: Phaser.GameObjects.Rectangle,
    private hpW: number,
    private xp: Phaser.GameObjects.Rectangle,
    private xpW: number,
    hpRatio: number,
  ) {
    this.tr = newTrail(hpRatio);
    this.trail = scene.add.rectangle(hp.x, hp.y, hpW * this.tr.v, hp.height, TRAIL_C).setOrigin(0);
    scene.children.moveBelow(this.trail as never, hp as never);
    this.tick = scene.add.rectangle(xp.x, xp.y, TICK_W, xp.height, TICK_C).setOrigin(0).setAlpha(0);
    scene.children.moveAbove(this.tick as never, xp as never);
    const { width: W, height: H } = view(scene);
    this.edge = scene.add.graphics().setDepth(-1).setAlpha(0).setVisible(false);
    this.drawEdge(W, H);
    this.ring = scene.add.graphics().setDepth(19);
  }

  /** Ekran boyu değişince kenar yeniden çizilir (UIScene düzen değişiminde zaten yeniden kurulur). */
  drawEdge(W: number, H: number) {
    const g = this.edge.clear();
    let o = 0;
    for (const [t, a] of EDGE_BANDS) {
      g.fillStyle(EDGE_C, a);
      g.fillRect(o, o, W - 2 * o, t);
      g.fillRect(o, H - o - t, W - 2 * o, t);
      g.fillRect(o, o + t, t, H - 2 * o - 2 * t);
      g.fillRect(W - o - t, o + t, t, H - 2 * o - 2 * t);
      o += t;
    }
  }

  /** Terfi anı başlar: kahramanın ekrandaki yeri (UI px). */
  moment(x: number, y: number, now: number) {
    this.momentAt = now;
    this.ringAt = { x: Math.round(x), y: Math.round(y) };
  }
  /** Terfi anında XP çubuğu nabzı (0–1); UIScene parlama alfasına katar. */
  pulse(now: number) {
    return lvlPulse(now - this.momentAt);
  }

  /**
   * Her kare: can oranı, XP hedef oranı, sahne saati (ms); `hideEdge` tutanak/ölüm anında. Kare süresi saatten
   * (≤ 250 ms: sekme dönüşünde sıçrama yok). Döner: XP çubuğunun gösterilecek oranı.
   */
  frame(hpRatio: number, xpRatio: number, now: number, hideEdge: boolean) {
    const dtMs = this.lastNow < 0 ? 0 : Math.min(250, Math.max(0, now - this.lastNow));
    this.lastNow = now;
    // can kayıp şeridi
    const tv = trailStep(this.tr, hpRatio, dtMs);
    this.trail.width = Math.round(this.hpW * tv);
    this.trail.setPosition(this.hp.x, this.hp.y);
    this.trail.setVisible(tv > this.tr.hp + 1e-4);
    // XP: ilk karede yumuşatma yok (sahne yeniden kurulunca çubuk baştan dolmasın)
    const prev = this.xpShown,
      x = prev < 0 ? xpRatio : approach(prev, xpRatio, dtMs);
    if (prev >= 0 && xpRatio > prev + 1e-4) this.tickAt = now;
    this.xpShown = x;
    const ta = tickAlpha(now - this.tickAt),
      w = Math.round(this.xpW * x);
    this.tick
      .setVisible(ta > 0 && w > 0)
      .setAlpha(ta)
      .setPosition(this.xp.x + Math.max(0, w - TICK_W), this.xp.y); // boss satırı XP'yi kaydırabilir (T10)
    // az can kenarı (hareketi azalt: saniyede bir bakılır, localStorage her kare okunmaz)
    if (now - this.calmAt > 1000) {
      this.calmAt = now;
      this.calm = vsReduced(Access.shake && !Access.noFlash);
    }
    const ea = hideEdge ? 0 : lowEdge(hpRatio, now, this.calm);
    this.edge.setVisible(ea > 0).setAlpha(ea);
    // terfi anı halkası
    const r = lvlRing(now - this.momentAt),
      g = this.ring.clear();
    if (r) g.lineStyle(2, RING_C, r.alpha).strokeCircle(this.ringAt.x, this.ringAt.y, r.r);
    return x;
  }

  /** Terfi anı sürüyor mu (test/kanıt). */
  inMoment(now: number) {
    return now - this.momentAt < LVL_MOMENT_MS;
  }
}
