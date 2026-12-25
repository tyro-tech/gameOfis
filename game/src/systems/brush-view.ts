import type Phaser from 'phaser';
import type { Enemy, Fx, GameScene } from '../scenes/GameScene';
import { DEEP, HOT, LIT, MAIN } from '../art/brush-fx';
import type { Cell } from '../art/brush-fx';
import {
  BITS_DT,
  BITS_N,
  BITS_T0,
  BLOT_T,
  BRUSH,
  CUT_T,
  DASH_N,
  FAN_T,
  HUSH_LOW,
  HUSH_T,
  MARK_T,
  MINI_T,
  PALM_T,
  POP_T,
  SEAL_LOW,
  SEAL_T,
  bitDirs,
  dashLen,
  dirOf,
  ARCS,
  popVariants,
  fixedJobs,
  frameAt,
  radialJobs,
  radialOf,
  ringVariants,
  sealGens,
  type BrushSpec,
  type Job,
  type Radial,
} from '../art/brush-table';
import {
  BANDS,
  BLAST_T,
  CAST_R,
  PULL_N,
  CARD_POSES,
  FORM_R,
  SPIN_R,
  SPIN_T,
  ULTI_BRUSH,
  ringRuns,
  ultiJobs,
} from '../art/brush-ulti';
import { num, ultiDef, windFront } from './ulti';
import type { PersonaId } from '../data';
import { BOLT_T, GALE_T, HOP_DT, bolt, boltW, gale, type Runs } from '../art/brush-line';
import { Access } from '../ui/access';
import { GUST_BEHIND_UY, GUST_HAND, GUST_HITS } from '../art/pxfx';
import { isArc, shotPose } from './projectiles';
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
 * - **Şimşek ve rüzgâr** (art/brush-line.ts) hedefe uç uca ve gerçek menzilde: şekil karesi değişince bir kez piksele
 *   çevrilir, `Fx.br.runs`'ta durur, iki Graphics'e yatay satırlarla çizilir (doku yok).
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
  kind:
    | 'hit'
    | 'ring'
    | 'trail'
    | 'mini'
    | 'pop'
    | 'seal'
    | 'cut'
    | 'fan'
    | 'bolt'
    | 'gale'
    | 'spin'
    | 'pull'
    | 'blast'
    | 'front';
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
  /** aynı salvoda ilk hedef değil: patlama karesi yok (hasar sayıları okunur) */
  lite?: boolean;
  /** şimşeğin durakları (dünya px) */
  pts?: readonly (readonly [number, number])[];
  /** şimşek dalının kuşağı (kalınlık) */
  gen?: number;
  /** ultinin sahibi (`ULTI_BRUSH`) */
  who?: string;
  /** rüzgâr şeridinin eni (boyu `Fx.R`) */
  w?: number;
  /** çizilmiş kareler (`parça × 8 + kare`) */
  runs?: Map<number, Runs>;
  /** söz mührünün zincir kuşağı (0 elden) */
  gen?: number;
}

/**
 * Faks kâğıdı opak: sahada boss varken yere serilir (karakterlerin ve boss uyarılarının altında, `TELL_GROUND_D`),
 * saldırı çizgisi kesintisiz okunur. Efekt boyunca katman değişmesin diye uyarıya değil boss'un varlığına bakar.
 */
export const paperFloor = (shape: string, bosses: readonly { dead?: boolean; seg?: unknown }[]): boolean =>
  shape === 'fax' && bosses.some((e) => !e.dead && !e.seg);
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

/**
 * Vuruş izinin derinliği: kahramana değiyorsa onun arkasında (silüet hep okunur), değilse en üstte. Boss kahramanı
 * zaten örter; iz onun da arkasında kalırsa vuruş hiç görünmez, o yüzden boss'un hemen önüne alınır.
 */
export function hitDepth(near: boolean, heroY: number, feet: number, boss: boolean): number | undefined {
  if (!near) return undefined;
  return boss && feet > heroY ? feet + 0.02 : heroY - 0.02;
}
/** Hedefe darbe: hat + hilal (dış kenar `R`) + damla + leke. `(x, y)` hilalin merkezi, `(dx, dy)` darbe yönü. */
export function brushHit(
  s: GameScene,
  id: string,
  x: number,
  y: number,
  R: number,
  dx: number,
  dy: number,
  boss = false,
  lite = false,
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
      lite,
    },
  });
}
/** Hedefte patlayan sıçrama / söz balonu / kâğıt / blok / gölge: dış kenar tam `R` (hasar yarıçapı). */
export function brushPop(s: GameScene, id: string, x: number, y: number, R: number, boss = false) {
  // faks halkası bembeyaz parlar: geniş patlama karesi saniyede en çok 3
  const lite = BRUSH[id]?.shape === 'fax' && !hotOk(s);
  put(s, x, y, LIFE.hit, { id, kind: 'pop', feet: y + 8, boss, lite }, R);
}
/** damga patlama merkezinden bu kadar yukarıda (px): balonun durduğu yere basılır */
const STAMP_UP = 7;
/**
 * Yere konan sözün patlaması (Mülakat Günü, systems/sig-place.ts): kısa yıldız, zeminde dört yay (dış kenar `R` × kuşak
 * payı), balonun yerinde onay mührü. Kalabalıkta geniş patlama karesi saniyede en çok 3; ötekiler doğrudan mühürle
 * başlar. Evrimde parçacık ve zemin noktası yok (aynı anda on iki söz patlayabilir).
 */
export function brushSeal(
  s: GameScene,
  id: string,
  x: number,
  y: number,
  R: number,
  gen: number,
  boss = false,
) {
  const T = BRUSH[id]?.rich ? SEAL_T[SEAL_T.length - 1] : LIFE.hit;
  put(s, x, y, T, { id, kind: 'seal', gen, feet: y + 6, boss, lite: gen > 0 || !hotOk(s) }, R);
}
const TICKS = new WeakMap<object, number[]>();
/** Sık tekrarlayan alan vuruşu (kod izi tiki, kopya darbesi): `TICK_GAP` sn'de en çok `TICK_MAX` çizim. */
export function brushTick(s: GameScene, id: string, x: number, y: number, R: number) {
  const t = (TICKS.get(s.p) ?? []).filter((q) => q <= s.rt && s.rt - q < TICK_GAP);
  if (t.length < TICK_MAX) {
    t.push(s.rt);
    brushPop(s, id, x, y, R);
  }
  TICKS.set(s.p, t);
}
export const TICK_GAP = 0.3,
  TICK_MAX = 3;
/** Delip geçen kartın kesiği, uçuş yönünde. Kalabalıkta saniyede onlarca isabet: `CUT_GAP` arayla. */
export function brushCut(
  s: GameScene,
  id: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  boss = false,
) {
  if (s.rt - (CUTS.get(s.p) ?? -9) < (BRUSH[id]?.shape === 'tea' ? TEA_GAP : CUT_GAP)) return;
  CUTS.set(s.p, s.rt);
  put(s, x, y, LIFE.hit, { id, kind: 'cut', dir: Math.atan2(dy, dx), feet: y + 8, boss });
}
/** Kartlar elden çıkar: yelpaze, kahramanla birlikte yürür. */
export function brushFan(s: GameScene, id: string, a: number) {
  if (Access.calm) return;
  put(s, s.p.x, s.p.y, FAN_T[FAN_T.length - 1], { id, kind: 'fan', dir: a });
}
/**
 * Mesaj şimşeği: `pts` kahramandan başlar, her durak bir düşman. `gen` > 0: düşmandan çıkan dal (`sig-spread.ts`),
 * uç uca çizilir ve kuşağıyla kalınlaşır.
 */
export function brushBolt(s: GameScene, id: string, pts: readonly (readonly [number, number])[], gen = 0) {
  if (pts.length < 2) return;
  const [[x0, y0], [x1, y1]] = pts,
    D = Math.hypot(x1 - x0, y1 - y0) || 1,
    k = gen ? 0 : Math.min(13, D * 0.4) / D, // elden çıkar: yüzü örtmez
    P = [[x0 + (x1 - x0) * k, y0 + (y1 - y0) * k] as const, ...pts.slice(1)],
    T = (P.length - 2) * HOP_DT + LIFE.hit;
  put(s, x0, y0, T, { id, kind: 'bolt', pts: P, gen, calm: Access.calm || !hotOk(s) });
}
/** Rüzgâr: `(x, y)`'den birim `(ux, uy)` yönünde, ucu tam `L`, eni tam `W`. `list` savrulanlar. */
export function brushGale(
  s: GameScene,
  id: string,
  u: readonly [number, number],
  L: number,
  W: number,
  list: Enemy[],
) {
  put(
    s,
    s.p.x,
    s.p.y,
    Math.max(GALE_T[GALE_T.length - 1], BITS_N * BITS_DT),
    { id, kind: 'gale', dir: Math.atan2(u[1], u[0]), w: W, marks: list, calm: Access.calm || !hotOk(s) },
    L,
  );
}
/**
 * Ultinin büyük hâli (art/brush-ulti.ts), patlatınca bir kez: `spin` kahramanın çevresinde tam dönüş (`marks` susturulan
 * düşmanlar), `pull` Serkan'ın çekimi (`R` çekim yarıçapı, `T` süresi), `blast` patlaması (`R` hasar yarıçapı), `front`
 * Erhan'ın süpürmesi (`dir` yön, `R` yarı boy, `T` süresi). Sade kipte tek sakin halka.
 */
export function brushUlti(
  s: GameScene,
  who: string,
  kind: 'spin' | 'pull' | 'blast' | 'front',
  o: { x?: number; y?: number; R?: number; T?: number; dir?: number; marks?: Enemy[] } = {},
) {
  const u = ULTI_BRUSH[who];
  if (!u) return;
  const T = o.T ?? (kind === 'blast' ? BLAST_T[BLAST_T.length - 1] : SPIN_T[SPIN_T.length - 1]);
  put(
    s,
    o.x ?? s.p.x,
    o.y ?? s.p.y - 14,
    T,
    { id: u.of, kind, who, dir: o.dir ?? 0, marks: o.marks, calm: Access.calm },
    o.R ?? SPIN_R,
  );
}
/**
 * Toplu Duyuru'nun şimşeği yolu: hedef listesi aynı, çizim sırası en kısa gezinti (ilk nokta kahraman). Önce en yakından
 * en yakına, sonra kesişen parçalar ters çevrilir: şimşek ekranı baştan başa çaprazlamaz.
 */
export function nearPath(pts: readonly (readonly [number, number])[]) {
  const len = (a: readonly number[], b?: readonly number[]) => (b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0),
    o = pts.slice(0, 1),
    left = pts.slice(1);
  while (left.length) {
    const at = o[o.length - 1];
    let b = 0;
    left.forEach((q, i) => {
      if (len(at, q) < len(at, left[b])) b = i;
    });
    o.push(left.splice(b, 1)[0]);
  }
  for (let pass = 0, cut = true; cut && pass < 8; pass++) {
    cut = false;
    for (let i = 1; i < o.length - 1; i++)
      for (let k = i + 1; k < o.length; k++)
        if (len(o[i - 1], o[k]) + len(o[i], o[k + 1]) < len(o[i - 1], o[i]) + len(o[k], o[k + 1]) - 0.01) {
          o.splice(i, k - i + 1, ...o.slice(i, k + 1).reverse());
          cut = true;
        }
  }
  return o;
}
const CUTS = new WeakMap<object, number>();
/** iki kesik çizimi arası en az (sn); buhar uzun yaşar, seyrek çıkar */
export const CUT_GAP = 0.045,
  TEA_GAP = 0.09;
function put(
  s: GameScene,
  x: number,
  y: number,
  T: number,
  b: Partial<BrushFx> & Pick<BrushFx, 'id' | 'kind'>,
  R?: number,
) {
  s.addFx({ k: 'brush', x, y, R, T, br: { dir: 0, dist: 0, feet: y, n: next(s), calm: Access.calm, ...b } });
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
  ramp: readonly string[];
  jobs: Job[];
  done: [string, Cell][];
  /** doku genişliği */
  W: number;
  /** son işlerin en pahalısı (ms): sığmayacak iş başlatılmaz */
  cost: number;
  /** dokuya dizim: kareler parça parça boyanır, en son tek hamlede yüklenir */
  pack?: { at: ReturnType<typeof shelf>['at']; g: CanvasRenderingContext2D; im: ImageData; i: number };
}
/** bir adımda dokuya boyanan kare */
const PACK_N = 24;
const rgba = (h: string) =>
  (0xff000000 |
    (parseInt(h.slice(5, 7), 16) << 16) |
    (parseInt(h.slice(3, 5), 16) << 8) |
    parseInt(h.slice(1, 3), 16)) >>>
  0; // ImageData küçük uçlu: ABGR

/** rüzgâr ekseni ayaktan bu kadar yukarıda (px); hasar şeridi ayak hizasında, gövdeler onun üstünde durur */
const GALE_UP = 8,
  /** rüzgârın zemine indiği kare */
  GALE_LOW = 5;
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
  /** şimşek ve rüzgâr: üstte, kahramanın arkasında, zeminde */
  private ink: Phaser.GameObjects.Graphics[] = [];
  constructor(private s: GameScene) {
    this.top = new VfxImgPool(s, TOP_D, TOP_CAP, 'vfx');
    this.low = new VfxImgPool(s, LOW_D, LOW_CAP, 'vfx');
    this.mark = new VfxImgPool(s, TOP_D + 1, MARK_CAP, 'vfx');
    // dokular run'lar arasında durur; sayı sınırı eskiden kalanları da kapsar
    this.radial = s.textures.getTextureKeys().filter((k) => /^brush_.*_\d+$/.test(k));
  }
  private static fixKey = (b: BrushSpec) => `brush_${b.shape}${b.rich ? 'x' : ''}`;
  private static radKey = (b: BrushSpec, kind: Radial, R: number) =>
    `${BrushView.fixKey(b)}_${kind}_${Math.round(R)}`;

  /** Oynanan karakterin ulti takımı: silahından sonra kuyruğa girer, çubuk dolmadan çok önce hazır. */
  private wantUlti(who: string) {
    const u = ULTI_BRUSH[who],
      b = u && BRUSH[u.of];
    if (!b) return;
    this.need(
      `brush_ulti_${u.form}`,
      b,
      () =>
        ultiJobs(
          u.form,
          num(ultiDef(who as PersonaId), 'blastR', 70),
          num(ultiDef(who as PersonaId), 'r', 110),
        ),
      1024,
    );
  }
  private asked = false;
  /** Bu yarıçapın kareleri lazım olacak: yoksa kuyruğa al (silah her adım sorar; varsa bedeli bir arama). */
  want(id: string, R = 0, kind?: Radial) {
    const b = BRUSH[id];
    if (!b) return;
    const k = kind ?? radialOf(b);
    this.need(BrushView.fixKey(b), b, () => fixedJobs(b), 1024);
    if (!k || !(R > 0) || !Number.isFinite(R)) return;
    this.need(
      BrushView.radKey(b, k, R),
      b,
      () => radialJobs(b, k, Math.round(R)),
      k === 'ring' ? Math.min(2048, (Math.round(R) * 2 + 4) * 4) : 1024,
    );
  }
  private need(key: string, b: BrushSpec, jobs: () => Job[], W: number) {
    if (this.s.textures.exists(key) || this.queue.some((q) => q.key === key)) return;
    this.queue.push({ key, ramp: [...b.ramp, ...(b.accent ?? [])], jobs: jobs(), done: [], W, cost: 0 });
  }
  /** Kuyruğu işle: `ms` bütçesi dolunca bırakır (`Infinity` hepsini bitirir). */
  bake(ms: number, only?: string) {
    const t0 = performance.now();
    for (let ran = false; this.queue.length; ran = true) {
      const i = only ? this.queue.findIndex((q) => q.key === only) : 0;
      if (i < 0) return;
      const q = this.queue[i],
        t = performance.now();
      // kalan süreye sığmayacak iş sonraki kareye kalır (ilk iş hep yapılır); yükleme tek başına bir kare
      if (ran && (t - t0 + q.cost > ms || (ms < Infinity && q.pack && q.pack.i >= q.pack.at.length))) return;
      if (q.done.length < q.jobs.length) {
        const [name, make] = q.jobs[q.done.length];
        q.done.push([name, make()]);
      } else if (this.paint(q)) this.queue.splice(i, 1);
      q.cost = Math.max(performance.now() - t, q.cost * 0.7);
    }
  }
  /** Dokuya dizimin bir adımı: yer → boya (`PACK_N` kare) → yükle; bitince `true`. */
  private paint(q: Set): boolean {
    if (!q.pack) {
      const { at, w, h } = shelf(q.done, q.W),
        cv = document.createElement('canvas'),
        g = ((cv.width = w), (cv.height = h), cv.getContext('2d'));
      if (!g) return true;
      q.pack = { at, g, im: g.createImageData(w, h), i: 0 };
      return false;
    }
    const { at, g, im } = q.pack;
    if (q.pack.i >= at.length) {
      this.upload(q, at, g, im);
      return true;
    }
    const px = new Uint32Array(im.data.buffer),
      lut = [0, ...q.ramp.map(rgba)];
    for (const { cell: c, x, y } of at.slice(q.pack.i, (q.pack.i += PACK_N)))
      for (let j = 0, i = 0; j < c.h; j++)
        for (let k = 0; k < c.w; k++, i++) if (c.d[i]) px[(y + j) * im.width + x + k] = lut[c.d[i]];
    return false;
  }
  private upload(q: Set, at: ReturnType<typeof shelf>['at'], g: CanvasRenderingContext2D, im: ImageData) {
    g.putImageData(im, 0, 0);
    const tex = this.s.textures.addCanvas(q.key, g.canvas);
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
    const k = f.br!.kind;
    return BrushView.radKey(b, k === 'ring' || k === 'seal' ? k : (radialOf(b) ?? 'blade'), f.R ?? 0);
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
    if (!this.asked && s.ultiBar && s.rt > 0.2) {
      this.asked = true;
      this.wantUlti(s.persona);
    }
    if (this.queue.length) this.bake(s.rt < 1.5 ? BAKE_FIRST_MS : BAKE_MS);
    this.top.begin();
    this.low.begin();
    this.mark.begin();
    this.ink.forEach((g) => g.visible && g.clear().setVisible(false)); // seyrek dizi: ilk çizimde kurulur
    for (let i = s.fx.length - 1; i >= 0; i--) {
      const f = s.fx[i];
      if (f.k !== 'brush' || !f.br || !BRUSH[f.br.id]) continue;
      if (f.br.kind === 'trail') this.drawTrail(f, a);
      else if (f.br.kind === 'ring') this.drawRing(f, a);
      else if (f.br.kind === 'mini') this.drawMini(f, a);
      else if (f.br.kind === 'pop') this.drawPop(f, a);
      else if (f.br.kind === 'seal') this.drawSeal(f, a);
      else if (f.br.kind === 'cut') this.drawCut(f, a);
      else if (f.br.kind === 'fan') this.drawFan(f, a);
      else if (f.br.kind === 'bolt') this.drawBolt(f, a);
      else if (f.br.kind === 'gale') this.drawGale(f, a);
      else if (f.br.kind !== 'hit') this.drawUlti(f, a);
      else this.drawHit(f, a);
    }
    this.drawTails(a);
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
      k0 = frameAt(PALM_T, t),
      k = b.lite && k0 === 1 ? 2 : k0;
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
        nv = ringVariants(Math.round(R)),
        // Timur'un halkası hedefin çevresinde açılır, kahramanın yüzünden geçebilir: onun arkasında (Hale'ninki ortalı)
        off = spec.shape === 'palm';
      if (k >= 0)
        this.put(
          k < HUSH_LOW ? this.top : this.low,
          rad,
          `ring_${b.n % nv}_${k}`,
          f.x,
          f.y,
          (b.n / nv) % 2 >= 1,
          a,
          k < HUSH_LOW && off ? this.over(f, R) : undefined,
        );
    }
    const m = frameAt(MARK_T, f.t);
    if (b.marks?.length && m >= 0 && this.ready(BrushView.fixKey(spec)))
      for (const e of b.marks)
        if (!e.dead) this.put(this.mark, BrushView.fixKey(spec), `mark_${m}`, e.x, e.y - 43, false, a);
  }
  /** Kahramana değen iz onun arkasında. */
  private over(f: Fx, r: number) {
    const p = this.s.p;
    return hitDepth(
      Math.abs(f.x - p.x) < r + 9 && Math.abs(f.y - (p.y - 14)) < r + 15,
      p.y,
      f.br!.feet,
      !!f.br!.boss,
    );
  }
  /** Parçacık ve zemin izi: patlama karesiyle başlar. */
  private bitsAndGround(
    f: Fx,
    t: number,
    tex: string,
    x: number,
    y: number,
    feet: number,
    a: number,
    d?: number,
  ) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      n = Math.floor((t - BITS_T0) / BITS_DT);
    if (!b.calm && n >= 0 && n < BITS_N) {
      const { i, flip } = dirOf(b.dir),
        dirs = bitDirs(spec.particle) > 1;
      this.put(
        this.top,
        tex,
        `bits_${dirs ? Math.round(i / 3) : 0}_${b.n & 1}_${n}`,
        x,
        y,
        dirs ? flip : b.n % 4 > 1,
        a,
        d,
      );
    }
    const g = t < BITS_T0 ? -1 : frameAt(BLOT_T, t - BITS_T0);
    if (g >= 0)
      this.put(this.low, tex, `blot_${spec.ground === 'dots' ? 0 : b.n % 3}_${g}`, x, feet, b.n % 2 > 0, a);
  }
  private drawPop(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      fix = BrushView.fixKey(spec),
      rad = this.texOf(f),
      R = f.R ?? 0;
    if (!this.s.textures.exists(rad)) this.want(b.id, R);
    if (!this.ready(fix) || !this.ready(rad)) return;
    const fax = spec.shape === 'fax',
      // geniş kâğıt halkası kahramanın dışından geçer: üstte; ince gölge ona ancak dibindeyse değer
      d = paperFloor(spec.shape, this.s.bosses)
        ? LOW_D
        : fax && R >= 46
          ? undefined
          : spec.shape === 'code'
            ? Math.min(f.y - 4, this.over(f, R) ?? 1e9) // zemindeki iz: üstünde duran düşman ve kahraman hep önde
            : this.over(f, spec.shape === 'shade' ? R * 0.4 : R),
      k0 = frameAt(POP_T, b.calm ? f.t + POP_T[1] : f.t),
      k = b.lite && k0 === 1 ? 2 : k0;
    this.bitsAndGround(f, f.t, fix, f.x, f.y, b.feet, a, d);
    // tik ve balon kuyruğu ters dönmesin: söz aynalanmaz
    if (k >= 0)
      this.put(
        this.top,
        rad,
        `pop_${b.n % popVariants(spec, Math.round(R))}_${k}`,
        f.x,
        f.y,
        (spec.shape === 'latte' || spec.shape === 'shade') && b.n % 4 > 1,
        a,
        d,
      );
  }
  private drawSeal(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      fix = BrushView.fixKey(spec),
      rad = this.texOf(f),
      R = f.R ?? 0,
      g = Math.min(b.gen ?? 0, sealGens(spec) - 1);
    if (!this.s.textures.exists(rad)) this.want(b.id, R, 'seal');
    if (!this.ready(fix) || !this.ready(rad)) return;
    if (!spec.rich) this.bitsAndGround(f, f.t, fix, f.x, f.y, b.feet, a, this.over(f, 12));
    const k0 = frameAt(SEAL_T, b.calm ? f.t + SEAL_T[1] : f.t),
      k = b.lite && k0 === 1 ? 2 : k0;
    if (k < 0) return;
    const low = k >= SEAL_LOW;
    this.put(
      low ? this.low : this.top,
      rad,
      `seal_${g}_${k}`,
      f.x,
      f.y,
      false,
      a,
      low ? undefined : this.over(f, R),
    );
    if (k) this.put(this.top, fix, `stamp_${g}_${k}`, f.x, f.y - STAMP_UP, false, a, this.over(f, 12));
  }
  private drawCut(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      tex = BrushView.fixKey(spec);
    if (!this.ready(tex)) return;
    const { i, flip } = dirOf(b.dir),
      d = this.over(f, 12),
      k = frameAt(CUT_T, b.calm ? f.t + CUT_T[1] : f.t);
    // savrulan ve yere düşen parça her iki üç isabette bir: ekran dolmasın
    if (b.n % (spec.shape === 'cards' ? 3 : 2) === 0) this.bitsAndGround(f, f.t, tex, f.x, f.y, b.feet, a, d);
    // çay beş yönde yeter (buhar hep yukarı)
    const q = spec.shape === 'tea' ? Math.round(i / 3) * 3 : i;
    if (k >= 0) this.put(this.top, tex, `cut_${q}_${b.n % spec.variants}_${k}`, f.x, f.y, flip, a, d);
  }
  private drawFan(f: Fx, a: number) {
    const b = f.br!,
      p = this.s.p,
      tex = BrushView.fixKey(BRUSH[b.id]!),
      k = frameAt(FAN_T, f.t);
    if (k < 0 || !this.ready(tex)) return;
    const { i, flip } = dirOf(b.dir);
    // gövdenin dışına: silüet elips, yelpaze onun kenarında açılır; kahramanın arkasında
    this.put(
      this.top,
      tex,
      `fan_${i}_${k}`,
      p.x + Math.cos(b.dir) * 4,
      p.y - 17 + Math.sin(b.dir) * 14,
      flip,
      a,
      p.y - 0.02,
    );
  }
  /** Satır listesini çiz: `at` 0 üstte, 1 kahramanın arkasında, 2 zeminde. */
  private lines(at: 0 | 1 | 2, r: Runs, ramp: readonly string[], a: number) {
    const g = (this.ink[at] ??= this.s.add.graphics().setDepth(at === 2 ? LOW_D : TOP_D - 1));
    if (at === 1) g.setDepth(this.s.p.y - 0.03);
    g.setVisible(true);
    for (let i = 0; i < r.length;) {
      g.fillStyle(parseInt(ramp[r[i++] - 1].slice(1), 16), a);
      for (let n = r[i++]; n > 0; n--, i += 3) g.fillRect(r[i], r[i + 1], r[i + 2], 1);
    }
  }
  private runs(b: BrushFx, key: number, make: () => Runs): Runs {
    const m = (b.runs ??= new Map());
    let r = m.get(key);
    if (!r) m.set(key, (r = make()));
    return r;
  }
  private drawBolt(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      P = b.pts!,
      last = P.length - 1,
      tex = BrushView.fixKey(spec),
      ok = this.ready(tex);
    for (let j = 1; j <= last; j++) {
      const t = f.t - (j - 1) * HOP_DT;
      if (t < 0) break;
      const [x, y] = P[j],
        k = frameAt(BOLT_T, b.calm ? t + BOLT_T[0] : t);
      if (k >= 0)
        this.lines(
          0,
          this.runs(b, j * 8 + k, () =>
            bolt(
              P[j - 1][0],
              P[j - 1][1],
              x,
              y,
              boltW(j - 1 + (b.gen ?? 0), true, !!spec.rich),
              b.n * 31 + j * 3,
              k,
              b.calm,
            ),
          ),
          spec.ramp,
          a,
        );
      if (!ok) continue;
      const m = frameAt(CUT_T, b.calm ? t + CUT_T[1] : t);
      if (m >= 0) this.put(this.top, tex, `mail_${(b.n + j) & 1}_${j === last ? 1 : 0}_${m}`, x, y, false, a);
      // kıvılcım ve çatlak ilk durakta ve zincirin ucunda
      if (j === 1 || j === last) this.bitsAndGround(f, t, tex, x, y, y + 8, a);
    }
  }
  private drawGale(f: Fx, a: number) {
    const b = f.br!,
      spec = BRUSH[b.id]!,
      tex = BrushView.fixKey(spec),
      k = frameAt(GALE_T, b.calm ? f.t + GALE_T[1] : f.t),
      ux = Math.cos(b.dir),
      uy = Math.sin(b.dir),
      up = uy < GUST_BEHIND_UY;
    if (k >= 0)
      this.lines(
        k >= GALE_LOW ? 2 : up ? 1 : 0,
        this.runs(b, k, () =>
          gale(
            f.x,
            f.y - GALE_UP,
            ux,
            uy,
            f.R ?? 0,
            b.w ?? 0,
            GUST_HAND,
            b.n % spec.variants,
            k,
            !!spec.rich,
          ),
        ),
        spec.ramp,
        a,
      );
    if (!this.ready(tex)) return;
    const { i, flip } = dirOf(b.dir),
      n = Math.floor((f.t - BITS_T0) / BITS_DT),
      c = frameAt(CUT_T, f.t);
    if (!b.calm && n >= 0 && n < BITS_N)
      this.put(
        this.top,
        tex,
        `bits_${Math.round(i / 3)}_${b.n % 3}_${n}`,
        f.x,
        f.y - GALE_UP,
        flip,
        a,
        up ? this.s.p.y - 0.02 : undefined,
      );
    if (c >= (b.calm ? 1 : 0))
      b.marks!.slice(0, GUST_HITS).forEach((e, q) => {
        if (!e.dead) this.put(this.top, tex, `curl_${(b.n + q) & 1}_${c}`, e.x, e.y - 12, ux < 0, a);
      });
  }
  private ring(f: Fx, x: number, y: number, R: number, w: number, c: readonly [number, number], a: number) {
    const v = this.s.view(),
      p = this.s.p;
    this.lines(
      2,
      ringRuns(x, y, R, w, c, [p.x - v.w / 2 - 8, p.y - v.h / 2 - 40, p.x + v.w / 2 + 8, p.y + v.h / 2 + 40]),
      BRUSH[f.br!.id]!.ramp,
      a,
    );
  }
  private drawUlti(f: Fx, a: number) {
    const b = f.br!,
      { s } = this,
      p = s.p,
      form = ULTI_BRUSH[b.who!]!,
      up = form.up ?? 14,
      SR = FORM_R[form.form] ?? SPIN_R,
      R = f.R ?? SPIN_R,
      tex = `brush_ulti_${form.form}`,
      u = f.t / f.T;
    if (b.calm) {
      // sade kip: alanın yerinde tek ince halka (Erhan'ın cephesini `ulti-fx.ts` düz çizgiyle gösterir)
      if (b.kind !== 'front' && f.t < 0.6)
        this.ring(f, b.kind === 'spin' ? p.x : f.x, b.kind === 'spin' ? p.y - up : f.y, R, 2, [DEEP, LIT], a);
      return;
    }
    if (!s.textures.exists(tex)) this.wantUlti(b.who!);
    if (!this.ready(tex)) return;
    if (b.kind === 'spin') {
      const k = frameAt(SPIN_T, f.t),
        big = SR !== CAST_R,
        floor = paperFloor(form.form, s.bosses),
        x = p.x,
        y = p.y - up;
      if (k >= 0)
        for (let h = 0; h < BANDS; h++)
          // dağılırken zemine iner: boss uyarısı onun üstünde okunur; küçük dönüş kahramanın arkasında
          this.put(
            k < 6 ? this.top : this.low,
            tex,
            `spin_${k}_${h}`,
            x,
            y,
            false,
            a,
            k < 6 && floor ? LOW_D : k < 6 && !big ? p.y - 0.02 : undefined,
          );
      if (form.wide && f.t > 0.3 && f.t < 0.85) {
        const q = 1 - (1 - (f.t - 0.3) / 0.55) ** 1.7;
        this.ring(
          f,
          x,
          y,
          SR + (s.viewR() - SR) * q,
          q < 0.35 ? 4 : q < 0.75 ? 3 : 2,
          [DEEP, q < 0.5 ? HOT : LIT],
          a,
        );
      }
      const m = frameAt(MARK_T, f.t - 0.12),
        fix = BrushView.fixKey(BRUSH[b.id]!);
      if (b.marks?.length && f.t > 0.12 && m >= 0 && s.textures.exists(fix))
        for (const e of b.marks) if (!e.dead) this.put(this.mark, fix, `mark_${m}`, e.x, e.y - 43, false, a);
    } else if (b.kind === 'pull') {
      // çekim alanı: dış halka tam `R`; içinde noktaya akan yaldız sarmal (zeminde), üstünde kartlar
      this.ring(f, f.x, f.y, R, 2, [DEEP, MAIN], a);
      const k = Math.min(PULL_N - 1, Math.floor(u * PULL_N)),
        N = 9;
      for (let h = 0; h < BANDS; h++) this.put(this.low, tex, `pull_${k}_${h}`, f.x, f.y, false, a);
      for (let i = 0; i < N; i++) {
        const lag = (i % 3) * 0.12,
          q = Math.max(0, Math.min(1, (u - lag * 0.4) / (1 - lag * 0.4))),
          r = 9 + (R - 14) * (1 - q ** 1.5) * (0.72 + (0.28 * ((i * 5) % 7)) / 6),
          w = (i / N + 0.55 * q + 1.25 * q * q) * Math.PI * 2,
          x = f.x + Math.cos(w) * r,
          y = f.y + Math.sin(w) * r,
          // gidiş: teğet + içeri
          dir = w + Math.PI / 2 + 0.35 + 0.5 * q,
          d = dirOf(dir);
        this.put(this.top, tex, `tail_${d.i}`, x, y, d.flip, a);
        this.put(this.top, tex, `card_${(Math.floor(f.t * 16) + i * 3) % CARD_POSES}`, x, y, false, a);
      }
    } else if (b.kind === 'blast') {
      const k = frameAt(BLAST_T, f.t);
      if (k < 0) return;
      for (const h of [0, 1]) this.put(this.top, tex, `blast_${k}_${h}`, f.x, f.y, false, a);
      if (k > 1) this.ring(f, f.x, f.y, R, k < 4 ? 3 : 1, [DEEP, k < 4 ? LIT : MAIN], a);
    } else {
      // cephe: kancalı şeritler ön çizgide yan yana; en öndekinin ucu tam çizgide
      const c = Math.cos(b.dir),
        z = Math.sin(b.dir),
        at = windFront(f.t, f.T, R),
        { i: d, flip } = dirOf(b.dir),
        v = s.view();
      for (let i = 0, q = -R + 10; q < R; i++, q += 26 + ((i * 5) % 3) * 6) {
        const back = [0, 26, 9, 38, 16, 3, 30][i % 7],
          x = f.x + c * (at - back) - z * q,
          y = f.y + z * (at - back) + c * q;
        if (Math.abs(x - p.x) > v.w / 2 + 70 || Math.abs(y - p.y) > v.h / 2 + 90) continue;
        this.put(this.top, tex, `gust_${d}_${(i * 2) % 3}_${(Math.floor(f.t * 14) + i) % 3}`, x, y, flip, a);
      }
    }
  }
  /** Uçanların izi: latte'nin süt damlaları (geçtiği yay üstünde), kartın varak çizgisi, gülün kurdelesi, bardağın yayı. */
  private drawTails(a: number) {
    if (Access.calm) return;
    const { s } = this;
    for (const sh of s.shots) {
      const spec = sh.dead ? undefined : BRUSH[sh.w ?? ''];
      if (!spec) continue;
      const tex = BrushView.fixKey(spec);
      if (spec.shape === 'latte' && isArc(sh) && s.textures.exists(tex))
        for (let k = 0; k < 4; k++) {
          const t = Math.floor(((sh.t ?? 0) - 0.03 - k * 0.042) * 60) / 60;
          if (t <= 0.02) break;
          const q = shotPose({ ...sh, t }, s.p.x);
          this.put(this.top, tex, `drop_${k}`, q.x + ((k & 1) * 2 - 1), q.y + 1 + k, false, a, 1e5 - 1);
        }
      else if ((spec.shape === 'cards' || spec.shape === 'rose') && s.textures.exists(tex)) {
        // elden çıkarken kahramanın yüzünü örtmesin
        if (spec.shape === 'rose' && Math.hypot(sh.x - s.p.x, sh.y - s.p.y + 14) < 34) continue;
        const { i, flip } = dirOf(Math.atan2(sh.vy ?? 0, sh.vx ?? 0));
        this.put(this.top, tex, `tail_${i}_${Math.floor(s.rt * 20) & 1}`, sh.x, sh.y, flip, a, 1e5 - 1);
      }
    }
    for (const o of s.orbit) {
      const spec = o.tr && BRUSH[o.w ?? ''];
      if (!spec || spec.shape !== 'tea') continue;
      const tex = BrushView.fixKey(spec),
        x = Math.round(o.x),
        y = Math.round(o.y);
      if (!s.textures.exists(tex)) continue;
      if (o.tr!.R > 1e3) {
        // düz uçan tepsi (`lineTrail`): iz uçuş yönünün ardında
        const g = Math.sign(o.tr!.da) || 1,
          to = dirOf(Math.atan2(Math.cos(o.tr!.a) * 0.8 * g, -Math.sin(o.tr!.a) * g));
        this.put(this.top, tex, `wake_${to.i}_${Math.floor(s.rt * 14) % 3}`, x, y, to.flip, a, 1e5 - 1);
        continue;
      }
      const flip = o.tr!.da < 0,
        A = (flip ? Math.PI - o.tr!.a : o.tr!.a) / (Math.PI * 2),
        i = ((Math.round(A * ARCS) % ARCS) + ARCS) % ARCS;
      this.put(this.top, tex, `arc_${i}_${Math.floor(s.rt * 14) & 1}`, x, y + 4, flip, a, 1e5 - 1);
    }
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
