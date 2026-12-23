import type Phaser from 'phaser';
import type { Enemy, Fx, GameScene } from '../scenes/GameScene';
import type { Cell, Ramp } from '../art/brush-fx';
import {
  BITS_DT,
  BITS_N,
  BITS_T0,
  BLOT_T,
  BRUSH,
  DASH_N,
  HUSH_LOW,
  HUSH_T,
  MARK_T,
  MINI_T,
  PALM_T,
  dashLen,
  dirOf,
  fixedJobs,
  frameAt,
  radialJobs,
  radialOf,
  ringVariants,
  type BrushSpec,
  type Job,
  type Radial,
} from '../art/brush-table';
import { Access } from '../ui/access';
import { VfxImgPool } from './vfx';

/**
 * Fırça efektlerinin sahne tarafı (art/brush-table.ts `BRUSH`): kareleri dokuya önbellekler, havuzlu Image ile çizer.
 * Yalnız çizim: hasar, menzil, süre ve oyun RNG'si değişmez (varyant sayaçla döner, şekil kendi tohumuyla).
 *
 * - **Üretim:** silah kuşanılınca (`want`) kare takımı kuyruğa girer, çizim karesi başına en çok `BAKE_MS` işlenir;
 *   ilk vuruşa yetişmediyse kalan bir defada biter. Oyunda kare başına üretim yok. Takım = yarıçapa bağlı doku
 *   (kademe / alan kartı yarıçapı değiştirince yenisi) + ortak doku; en çok `KEEP` yarıçap dokusu durur.
 * - **Çizim:** vuruş başına en çok 4 görüntü (hat, hilal, parçacık, leke), halka başına 1; havuzlar `TOP_CAP` /
 *   `LOW_CAP` / `MARK_CAP` ile sınırlı, dolunca en eski efekt düşer. Filter, shader, parıltı (glow) yok.
 * - **Sakin kip** (`Access.calm`): patlama karesi, yıldız, parçacık ve hat çizilmez. Geniş patlama karesi saniyede
 *   en çok 3 (`HOT_GAP`); fazlası patlamasız başlar.
 */
export const BAKE_MS = 2,
  /** run'ın ilk saniyesi (henüz kalabalık yok): takımlar ilk vuruştan önce hazır olsun */
  BAKE_FIRST_MS = 8,
  KEEP = 3,
  TOP_CAP = 36,
  LOW_CAP = 18,
  MARK_CAP = 10,
  /** iki geniş patlama karesi arası en az (sn) */
  HOT_GAP = 0.34;

/** `Fx.br`: fırça efekti isteği. */
export interface BrushFx {
  id: string;
  kind: 'hit' | 'ring' | 'trail' | 'mini';
  /** gidiş yönü (rad) */
  dir: number;
  /** kahramana uzaklık (hat boyu) */
  dist: number;
  /** ayak y'si (leke) */
  feet: number;
  /** varyant sayacı */
  n: number;
  /** sade sürüm: patlama ve parçacık yok */
  calm: boolean;
  /** hedef boss: iz boss'un arkasında kaybolmaz */
  boss?: boolean;
  /** izlenen düşman (uçan düşmanın izi) */
  on?: Enemy;
  /** halkanın yakaladıkları ("susturuldu" işareti) */
  marks?: Enemy[];
}

/** Efektin toplam ömrü (sn). */
const LIFE = { hit: BITS_T0 + BLOT_T[BLOT_T.length - 1], ring: HUSH_T[HUSH_T.length - 1] };

const COUNT = new WeakMap<object, number>();
const next = (s: GameScene) => {
  const n = COUNT.get(s.p) ?? 0;
  COUNT.set(s.p, n + 1);
  return n;
};
const HOTS = new WeakMap<object, number>();
/** Geniş patlama karesine izin: saniyede en çok 3. */
export function hotOk(s: { p: object; rt: number }): boolean {
  if (s.rt - (HOTS.get(s.p) ?? -9) < HOT_GAP) return false;
  HOTS.set(s.p, s.rt);
  return true;
}

/** Hedefe darbe: hat + hilal (dış kenar `R`) + damla + leke. `(x, y)` hilalin merkezi, `(dx, dy)` darbe yönü. */
/**
 * Vuruş izinin derinliği: kahramana değiyorsa onun arkasında (silüet hep okunur), değilse en üstte. Boss kahramanı
 * zaten örter; iz onun da arkasında kalırsa vuruş hiç görünmez, o yüzden boss'un hemen önüne alınır.
 */
export function hitDepth(near: boolean, heroY: number, feet: number, boss: boolean): number | undefined {
  if (!near) return undefined;
  return boss && feet > heroY ? feet + 0.02 : heroY - 0.02;
}
export function brushHit(
  s: GameScene,
  id: string,
  x: number,
  y: number,
  R: number,
  dx: number,
  dy: number,
  boss = false,
) {
  s.addFx({
    k: 'brush',
    x,
    y,
    R,
    T: LIFE.hit,
    br: {
      id,
      kind: 'hit',
      dir: Math.atan2(dy, dx),
      dist: Math.hypot(dx, dy),
      feet: y + 8,
      n: next(s),
      calm: Access.calm,
      boss,
    },
  });
}
/** Alan halkası: dış kenar tam `R`. `marks`: işaret konacak düşmanlar (en çok `MARK_CAP`). */
export function brushRing(
  s: GameScene,
  id: string,
  x: number,
  y: number,
  R: number,
  soft = false,
  marks?: Enemy[],
) {
  s.addFx({
    k: 'brush',
    x,
    y,
    R,
    T: LIFE.ring,
    br: {
      id,
      kind: 'ring',
      dir: 0,
      dist: 0,
      feet: y,
      n: next(s),
      calm: soft || Access.calm || !hotOk(s),
      marks,
    },
  });
}
/** Uçan düşmanın arkasında yön çizgisi (`T` uçuş süresi). */
export function brushTrail(s: GameScene, id: string, e: Enemy, dx: number, dy: number, T: number) {
  if (Access.calm) return;
  s.addFx({
    k: 'brush',
    x: e.x,
    y: e.y,
    T,
    br: { id, kind: 'trail', dir: Math.atan2(dy, dx), dist: 0, feet: e.y, n: next(s), calm: false, on: e },
  });
}

/** Uçan düşman başka birine çarptı: küçük yıldız. */
export function brushMini(s: GameScene, id: string, x: number, y: number) {
  s.addFx({
    k: 'brush',
    x,
    y,
    T: MINI_T[MINI_T.length - 1],
    br: { id, kind: 'mini', dir: 0, dist: 0, feet: y, n: next(s), calm: Access.calm },
  });
}

/** Raflama: karelerin dokudaki yeri (yükseğe göre sıralı, sabit genişlik). */
export function shelf(cells: readonly (readonly [string, Cell])[], W: number) {
  const order = [...cells].sort((a, b) => b[1].h - a[1].h || (a[0] < b[0] ? -1 : 1)),
    at: { name: string; cell: Cell; x: number; y: number }[] = [];
  let x = 0,
    y = 0,
    row = 0;
  for (const [name, cell] of order) {
    if (x + cell.w > W) {
      x = 0;
      y += row + 1;
      row = 0;
    }
    at.push({ name, cell, x, y });
    x += cell.w + 1;
    row = Math.max(row, cell.h);
  }
  return { at, w: W, h: y + row };
}

interface Set {
  key: string;
  ramp: Ramp;
  jobs: Job[];
  done: [string, Cell][];
  /** doku genişliği */
  W: number;
}
const rgba = (h: string) =>
  (0xff000000 |
    (parseInt(h.slice(5, 7), 16) << 16) |
    (parseInt(h.slice(3, 5), 16) << 8) |
    parseInt(h.slice(1, 3), 16)) >>>
  0; // ImageData küçük uçlu: ABGR

const TOP_D = 1e5 + 2,
  /** zemin: `groundLayer` uyarılarının altında, gölgenin üstünde */
  LOW_D = -8e5 - 0.3;

export class BrushView {
  private queue: Set[] = [];
  /** yarıçap dokuları, en son kullanılan sonda */
  private radial: string[] = [];
  private top: VfxImgPool;
  private low: VfxImgPool;
  private mark: VfxImgPool;
  constructor(private s: GameScene) {
    this.top = new VfxImgPool(s, TOP_D, TOP_CAP, 'vfx');
    this.low = new VfxImgPool(s, LOW_D, LOW_CAP, 'vfx');
    this.mark = new VfxImgPool(s, TOP_D + 1, MARK_CAP, 'vfx');
    // dokular run'lar arasında durur; sayı sınırı eskiden kalanları da kapsar
    this.radial = s.textures.getTextureKeys().filter((k) => /^brush_.*_\d+$/.test(k));
  }
  private static fixKey = (b: BrushSpec) => `brush_${b.shape}`;
  private static radKey = (b: BrushSpec, kind: Radial, R: number) =>
    `brush_${b.shape}_${kind}_${Math.round(R)}`;

  /** Bu yarıçapın kareleri lazım olacak: yoksa kuyruğa al (silah her adım sorar; varsa bedeli bir arama). */
  want(id: string, R: number, kind?: Radial) {
    const b = BRUSH[id];
    if (!b || !(R > 0) || !Number.isFinite(R)) return;
    const k = kind ?? radialOf(b);
    this.need(BrushView.fixKey(b), b, () => fixedJobs(b), 1024);
    this.need(
      BrushView.radKey(b, k, R),
      b,
      () => radialJobs(b, k, Math.round(R)),
      k === 'ring' ? Math.min(2048, (Math.round(R) * 2 + 4) * 4) : 1024,
    );
  }
  private need(key: string, b: BrushSpec, jobs: () => Job[], W: number) {
    if (this.s.textures.exists(key) || this.queue.some((q) => q.key === key)) return;
    this.queue.push({ key, ramp: b.ramp, jobs: jobs(), done: [], W });
  }
  /** Kuyruğu işle: `ms` bütçesi dolunca bırakır (`Infinity` hepsini bitirir). */
  bake(ms: number, only?: string) {
    const t0 = performance.now();
    while (this.queue.length) {
      const i = only ? this.queue.findIndex((q) => q.key === only) : 0;
      if (i < 0) return;
      const q = this.queue[i];
      while (q.done.length < q.jobs.length) {
        const [name, make] = q.jobs[q.done.length];
        q.done.push([name, make()]);
        if (performance.now() - t0 > ms) return;
      }
      this.queue.splice(i, 1);
      this.upload(q);
      if (performance.now() - t0 > ms) return;
    }
  }
  private upload(q: Set) {
    const { at, w, h } = shelf(q.done, q.W),
      cv = document.createElement('canvas'),
      g = ((cv.width = w), (cv.height = h), cv.getContext('2d'));
    if (!g) return;
    const im = g.createImageData(w, h),
      px = new Uint32Array(im.data.buffer),
      lut = [0, ...q.ramp.map(rgba)];
    for (const { cell: c, x, y } of at)
      for (let j = 0, i = 0; j < c.h; j++)
        for (let k = 0; k < c.w; k++, i++) if (c.d[i]) px[(y + j) * w + x + k] = lut[c.d[i]];
    g.putImageData(im, 0, 0);
    const tex = this.s.textures.addCanvas(q.key, cv);
    if (!tex) return;
    for (const { name, cell: c, x, y } of at) {
      const f = tex.add(name, 0, x, y, c.w, c.h);
      // aynalı karede çapa pikseli aynı dünya pikseline otursun (VfxImgPool `flipOx`: 1 − ox)
      if (f) ORG.set(f, [c.ax / c.w, c.ay / c.h, (c.ax + 1) / c.w]);
    }
    if (/_\d+$/.test(q.key)) this.radial.push(q.key);
  }
  /** Eskiyen yarıçap dokularını bırak (ekranda kullanılan silinmez). */
  private trim() {
    while (this.radial.length > KEEP) {
      const key = this.radial[0];
      if (this.s.fx.some((f) => f.br && this.texOf(f) === key)) return;
      this.radial.shift();
      for (const p of [this.top, this.low, this.mark]) p.release(key, 'vfx', 'vfx_crit_0');
      this.s.textures.remove(key);
    }
  }
  private texOf(f: Fx): string {
    const b = BRUSH[f.br!.id]!;
    return BrushView.radKey(b, f.br!.kind === 'ring' ? 'ring' : 'blade', f.R ?? 0);
  }
  private put(
    p: VfxImgPool,
    tex: string,
    frame: string,
    x: number,
    y: number,
    flip: boolean,
    a: number,
    d?: number,
  ) {
    const f = this.s.textures.get(tex).get(frame),
      o = ORG.get(f);
    if (o) p.add(frame, x, y, 1, a, flip, [flip ? o[2] : o[0], o[1]], d, 0, tex);
  }

  /** Kare başı: kuyruğu ilerlet, canlı fırça efektlerini çiz (en yeni önce: sınır dolunca eskisi düşer). */
  draw() {
    const { s } = this,
      a = Access.vfxAlpha;
    if (this.queue.length) this.bake(s.rt < 1.5 ? BAKE_FIRST_MS : BAKE_MS);
    this.top.begin();
    this.low.begin();
    this.mark.begin();
    for (let i = s.fx.length - 1; i >= 0; i--) {
      const f = s.fx[i];
      if (f.k !== 'brush' || !f.br || !BRUSH[f.br.id]) continue;
      if (f.br.kind === 'trail') this.drawTrail(f, a);
      else if (f.br.kind === 'ring') this.drawRing(f, a);
      else if (f.br.kind === 'mini') this.drawMini(f, a);
      else this.drawHit(f, a);
    }
    this.top.end();
    this.low.end();
    this.mark.end();
    if (this.radial.length > KEEP) this.trim();
  }
  /** Doku hazır mı; kuyruktaysa şimdi bitir. */
  private ready(key: string): boolean {
    if (this.s.textures.exists(key)) return true;
    this.bake(Infinity, key);
    return this.s.textures.exists(key);
  }
  private drawHit(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      fix = BrushView.fixKey(spec),
      rad = this.texOf(f),
      R = f.R ?? 0;
    if (!this.s.textures.exists(rad)) this.want(b.id, R);
    if (!this.ready(fix) || !this.ready(rad)) return;
    const p = this.s.p,
      { i: di, flip } = dirOf(b.dir),
      // kahramana değiyorsa onun arkasında: silüet hep okunur
      near = Math.abs(f.x - p.x) < R + 9 && Math.abs(f.y - (p.y - 14)) < R + 15,
      d = hitDepth(near, p.y, b.feet, !!b.boss);
    // sakin kip: patlama ve hazırlık atlanır, renkli kareden başlar
    const t = b.calm ? f.t + PALM_T[1] : f.t,
      k = frameAt(PALM_T, t);
    if (!b.calm) {
      const n = Math.floor((f.t - BITS_T0) / BITS_DT);
      if (n >= 0 && n < BITS_N)
        this.put(this.top, fix, `bits_${Math.round(di / 3)}_${b.n & 1}_${n}`, f.x, f.y, flip, a, d);
      const l = dashLen(b.dist);
      if (l >= 0 && k >= 0 && k < DASH_N)
        this.put(
          this.top,
          fix,
          `dash_${l}_${di}_${b.n & 1}_${k}`,
          f.x,
          f.y,
          flip,
          a,
          hitDepth(true, p.y, b.feet, !!b.boss),
        );
    }
    if (k >= 0) this.put(this.top, rad, `blade_${di}_${b.n % spec.variants}_${k}`, f.x, f.y, flip, a, d);
    const g = f.t < BITS_T0 ? -1 : frameAt(BLOT_T, f.t - BITS_T0);
    if (g >= 0) this.put(this.low, fix, `blot_${b.n % 3}_${g}`, f.x, b.feet, flip, a);
  }
  private drawRing(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      rad = this.texOf(f),
      R = f.R ?? 0;
    if (!this.s.textures.exists(rad)) this.want(b.id, R, 'ring');
    if (this.ready(rad)) {
      const k = frameAt(HUSH_T, b.calm ? f.t + HUSH_T[1] : f.t),
        nv = ringVariants(Math.round(R));
      if (k >= 0)
        this.put(
          k < HUSH_LOW ? this.top : this.low,
          rad,
          `ring_${b.n % nv}_${k}`,
          f.x,
          f.y,
          (b.n / nv) % 2 >= 1,
          a,
        );
    }
    const m = frameAt(MARK_T, f.t);
    if (b.marks?.length && m >= 0 && this.ready(BrushView.fixKey(spec)))
      for (const e of b.marks)
        if (!e.dead) this.put(this.mark, BrushView.fixKey(spec), `mark_${m}`, e.x, e.y - 43, false, a);
  }
  private drawMini(f: Fx, a: number) {
    const b = f.br!,
      fix = BrushView.fixKey(BRUSH[b.id]!),
      k = Math.max(b.calm ? 1 : 0, frameAt(MINI_T, f.t));
    if (this.ready(fix)) this.put(this.top, fix, `mini_${b.n & 1}_${k}`, f.x, f.y, false, a);
  }
  private drawTrail(f: Fx, a: number) {
    const b = f.br!,
      e = b.on!,
      fix = BrushView.fixKey(BRUSH[b.id]!);
    if (e.dead || !this.ready(fix)) return;
    const { i, flip } = dirOf(b.dir),
      u = f.t / f.T,
      k = u < 0.35 ? 2 : u < 0.75 ? 3 : 4;
    // iki tel, düşmanın arkasında; dönüşümlü kavis hız titremesi verir
    this.put(
      this.top,
      fix,
      `dash_0_${i}_${(Math.floor(f.t * 24) + b.n) & 1}_${k}`,
      e.x,
      e.y - 10,
      flip,
      a,
      e.y - 0.5,
    );
  }
}
/** Kare çapası (oran): x, y, aynalı x. */
const ORG = new WeakMap<Phaser.Textures.Frame, readonly [number, number, number]>();
