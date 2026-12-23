import type Phaser from 'phaser';
import { flipOx } from '../art/pxfx';

/**
 * Faz C vuruş hissi (toplantı kararı 2026-12-03, üç katman):
 * - hafif vuruş: düşman parlaması (`e.flash`, var) + küçük kıvılcım; hit-stop YOK;
 * - ağır vuruş ve kritik: silaha özel tam kıvılcım (`vfx_<silah>_hit_0..3`, art/vfx-art.ts); kritikte ayrıca sayının
 *   arkasında `vfx_crit` yıldızı. Sarsıntı YOK (F5S, Cenk 2026-12-10: "latteyi atarken ekran çok titriyor"): sıradan
 *   atış ve isabet ekranı sarsmaz; sarsıntı yalnız büyük olayda (boss saldırısı/ölümü, oyuncu hasarı, ulti), denetim
 *   `systems/shake-policy.test.ts`;
 * - boss evresi, boss ölümü, ulti: hit-stop (GameScene.hitStop).
 *
 * iPhone bütçesi: kıvılcımlar sabit kapasiteli havuz (`SPARK_CAP` = 40), hafif vuruşlar havuzun yalnız bir kısmını
 * kullanır (ağıra yer kalsın); dolunca hafif istek düşer, ağır/kritik en eski hafifi siler. Çizim tek doku (`vfx`),
 * havuzlu Image (`VfxImgPool`), filter/postFX yok. Kıvılcım saati simülasyon zamanıdır: terfi kartında ve hit-stop'ta
 * donar (donma karesi hissi), headless testte de aynı çalışır. Rastgelelik yok (yön sayaçla değişir).
 */

/** aynı anda en çok kıvılcım */
export const SPARK_CAP = 40;
/** hafif vuruş kıvılcımlarının kullanabileceği en çok yuva (kalanı ağır/kritik için) */
export const LIGHT_CAP = 24;
/** ekrandaki en çok hasar sayısı */
export const NUM_CAP = 40;
/** uçan yazı yazı boyu (mantıksal px; Pixelify 8 piksellik em → yazı pikseli 2 mantıksal px) */
export const FLOAT_PX = 16;
/** FB8: hasar sayısı küçültmesinin üst sınırı (bir cihaz pikseli adımı en çok %20) */
export const NUM_SHRINK_MAX = 0.2;
/**
 * FB8 (Cenk 2026-12-04: "damage sayılarını çok az küçült"): hasar sayısının yazı boyu (mantıksal px). Yazı pikseli
 * bir cihaz pikseli küçülür (telefon/Retina `k` 3: 6 → 5 cihaz px, %17; `k` 4: 8 → 7); adım %20'yi aşarsa (`k` ≤ 2,
 * PC 1080p 4 → 3 %25 olurdu) boy değişmez. Tam sayı yazı pikseli korunur. `k` = DPR × arayüz ölçeği (uiK).
 */
export function numFontPx(k: number) {
  if (!(k > 0) || !Number.isFinite(k)) return FLOAT_PX;
  const em = FLOAT_PX / 8,
    dev = Math.round(em * k);
  if (dev < 2 || 1 / dev > NUM_SHRINK_MAX + 1e-9) return FLOAT_PX;
  return (8 * (dev - 1)) / k;
}
/** ağır vuruş eşiği (hasar sayısının büyüdüğü eşikle aynı: GameScene.hit 1,25×) */
export const HEAVY_DMG = 30;
/** boss evresi değişince (canın yarısı) vuruş donması, gerçek ms */
export const PHASE_STOP_MS = 90;

export type HitTier = 'light' | 'heavy' | 'crit';
export type SparkFamily = 'kase' | 'excel' | 'faks' | 'legacy' | 'lazer' | 'gen';

/** Vuruş katmanı: kritik > ağır (≥ HEAVY_DMG) > hafif. */
export function hitTier(d: number, crit: boolean): HitTier {
  if (crit) return 'crit';
  return d >= HEAVY_DMG ? 'heavy' : 'light';
}

const FAMILIES = new Set<SparkFamily>(['kase', 'excel', 'faks', 'legacy', 'lazer']);
/** Silah kimliği (temel; evrimler `base` ile gelir) → kıvılcım ailesi; çizimi olmayan silah `gen`. */
export function sparkFamily(base?: string): SparkFamily {
  return base && FAMILIES.has(base as SparkFamily) ? (base as SparkFamily) : 'gen';
}

/**
 * Kare dizisi: önek + ilk kare + kare sayısı. Hafif vuruş ailenin son iki (küçük) karesi, ağır dördü.
 * `gen` (çizimi olmayan silahlar): kritik yıldızının küçük kareleri (hafif), tamamı (ağır).
 */
export function sparkFrames(fam: SparkFamily, tier: HitTier): { pre: string; first: number; n: number } {
  const pre = fam === 'gen' ? 'vfx_crit_' : `vfx_${fam}_hit_`;
  return tier === 'light' ? { pre, first: 2, n: 2 } : { pre, first: 0, n: 4 };
}

/** süreler (sn): hafif kısa, ağır/kritik okunur; kritik yıldızı sayının ilk "pop"u kadar */
export const SPARK_T = { light: 0.12, heavy: 0.22, crit: 0.22, star: 0.3 } as const;

export interface Spark {
  pre: string;
  first: number;
  n: number;
  x: number;
  y: number;
  t: number;
  T: number;
  /** 0 hafif, 1 ağır, 2 kritik / yıldız */
  pri: number;
  flip: boolean;
  /** tam sayı ölçek */
  sc: number;
  live: boolean;
  /** T9b PixelLab isabeti: çapa (origin; yoksa orta) ve derinlik (ayak sırası; NaN = havuzun derinliği) */
  org?: readonly [number, number];
  d: number;
}
/** T9b: isabet şeridinin çapası, ayak derinliği, yöne göre aynalama (verilmezse sırayla değişir). */
export interface SparkOpt {
  org?: readonly [number, number];
  d?: number;
  flip?: boolean;
}

/** Sabit kapasiteli kıvılcım havuzu (saf; Phaser yok). */
export class SparkPool {
  readonly slots: Spark[];
  private flipN = 0;
  private lightN = 0;
  constructor(
    readonly cap = SPARK_CAP,
    readonly lightCap = LIGHT_CAP,
  ) {
    this.slots = Array.from({ length: cap }, () => ({
      pre: '',
      first: 0,
      n: 1,
      x: 0,
      y: 0,
      t: 0,
      T: 1,
      pri: 0,
      flip: false,
      sc: 1,
      live: false,
      d: NaN,
    }));
  }
  get used() {
    let n = 0;
    for (const s of this.slots) if (s.live) n++;
    return n;
  }
  /** Hafif kıvılcım sayısı (hafif sınırı için). */
  get light() {
    return this.lightN;
  }
  /**
   * Kıvılcım iste. Dolu havuzda: hafif istek düşer (false); ağır/kritik en eski, daha düşük öncelikli kıvılcımın
   * yerine geçer (yoksa düşer).
   */
  spawn(
    pre: string,
    first: number,
    n: number,
    x: number,
    y: number,
    T: number,
    pri: number,
    sc = 1,
    opt?: SparkOpt,
  ): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !(T > 0) || n < 1) return false;
    if (pri === 0 && this.lightN >= this.lightCap) return false;
    let slot: Spark | undefined;
    for (const s of this.slots)
      if (!s.live) {
        slot = s;
        break;
      }
    if (!slot) {
      if (pri === 0) return false;
      // en eski (t/T en büyük) düşük öncelikli kıvılcımı sil
      let best = -1;
      for (const s of this.slots)
        if (s.pri < pri && s.t / s.T > best) {
          best = s.t / s.T;
          slot = s;
        }
      if (!slot) return false;
      if (slot.pri === 0) this.lightN--;
    }
    slot.pre = pre;
    slot.first = first;
    slot.n = n;
    slot.x = x;
    slot.y = y;
    slot.t = 0;
    slot.T = T;
    slot.pri = pri;
    slot.sc = Math.max(1, Math.round(sc));
    const alt = (this.flipN++ & 1) === 1;
    slot.flip = opt?.flip ?? alt;
    slot.org = opt?.org;
    slot.d = opt?.d ?? NaN;
    slot.live = true;
    if (pri === 0) this.lightN++;
    return true;
  }
  /** Vuruş kıvılcımı: aile + katman → kare dizisi, süre, öncelik. */
  hit(fam: SparkFamily, tier: HitTier, x: number, y: number): boolean {
    const f = sparkFrames(fam, tier);
    return this.spawn(
      f.pre,
      f.first,
      f.n,
      x,
      y,
      SPARK_T[tier],
      tier === 'light' ? 0 : tier === 'heavy' ? 1 : 2,
    );
  }
  /** Kritik sayısının arkasındaki yıldız (`vfx_crit_0..3`). */
  star(x: number, y: number): boolean {
    return this.spawn('vfx_crit_', 0, 4, x, y, SPARK_T.star, 2);
  }
  tick(dt: number) {
    if (!(dt > 0)) return;
    for (const s of this.slots) {
      if (!s.live) continue;
      s.t += dt;
      if (s.t >= s.T) {
        s.live = false;
        if (s.pri === 0) this.lightN--;
      }
    }
  }
  clear() {
    for (const s of this.slots) s.live = false;
    this.lightN = 0;
  }
  /** Kıvılcımın şu anki kare adı. */
  static frame(s: Spark): string {
    const i = Math.min(s.n - 1, Math.max(0, Math.floor((s.t / s.T) * s.n)));
    return s.pre + (s.first + i);
  }
}

/** Ölçeği dünya boyutuna göre tam sayıya yuvarla (en az 1): çizim hep keskin kalır. */
export const intScale = (want: number) => Math.max(1, Math.round(Number.isFinite(want) ? want : 1));

/**
 * Anlık (immediate-mode) görüntü havuzu: her kare `begin` → `add`… → `end`; en çok `max` Image (tek doku `vfx`,
 * tek derinlik → tek batch). Fazla istek sessizce düşer. GlowPool ile aynı kalıp (systems/glow.ts).
 */
export class VfxImgPool {
  private imgs: Phaser.GameObjects.Image[] = [];
  private n = 0;
  constructor(
    private scene: Phaser.Scene,
    private depth: number,
    readonly max = SPARK_CAP,
    /** doku (varsayılan `vfx`; PixelLab efektleri `pxfx`) */
    private tex = 'vfx',
  ) {}
  begin() {
    this.n = 0;
  }
  /**
   * `origin` verilirse görüntünün çapası (yoksa 0,5 / 0,5); `depth` verilirse o derinlik (düşmanlarla y'ye göre
   * sıralanan ölüm efekti), yoksa havuzun derinliği. `tex`: başka dokudan kare (CEO artgörüntüsü).
   */
  add(
    frame: string,
    x: number,
    y: number,
    sc = 1,
    alpha = 1,
    flip = false,
    origin?: readonly [number, number],
    depth?: number,
    rot = 0,
    tex = this.tex,
  ) {
    if (this.n >= this.max || alpha <= 0.01 || !Number.isFinite(x) || !Number.isFinite(y)) return;
    let m = this.imgs[this.n];
    if (!m) {
      m = this.scene.add.image(0, 0, tex, frame).setDepth(this.depth);
      this.imgs.push(m);
    } else if (m.texture.key !== tex) m.setTexture(tex, frame);
    else if (m.frame.name !== frame) m.setFrame(frame);
    this.n++;
    const ox = flipOx(origin?.[0] ?? 0.5, flip), // T25: aynalı kare çapa etrafında (Phaser kutu içinde aynalar)
      oy = origin?.[1] ?? 0.5,
      d = depth !== undefined && Number.isFinite(depth) ? depth : this.depth;
    if (m.originX !== ox || m.originY !== oy) m.setOrigin(ox, oy);
    if (m.depth !== d) m.setDepth(d);
    if (m.rotation !== rot) m.setRotation(rot); // rüzgâr (T26 tur 2): hedef açısı; dönen nesne yuvarlanmaz
    m.setPosition(Math.round(x), Math.round(y))
      .setScale(sc)
      .setFlipX(flip)
      .setAlpha(Math.min(1, alpha))
      .setVisible(true);
  }
  end() {
    for (let i = this.n; i < this.imgs.length; i++) if (this.imgs[i].visible) this.imgs[i].setVisible(false);
  }
  get used() {
    return this.n;
  }
  /** Doku silinmeden önce: onu gösteren görüntüler yedek dokuya geçer (fırça takımları, systems/brush-view.ts). */
  release(tex: string, to: string, frame: string) {
    for (const m of this.imgs) if (m.texture.key === tex) m.setTexture(to, frame).setVisible(false);
  }
}
