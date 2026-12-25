/**
 * Duvar çarpışması (E6, 2026-12-11; kat planı F6M `floor-plan.ts`). Saf modül (Phaser yok), Vitest `walls.test.ts`.
 *
 * - Izgara: dünya 16'lık hücrelere bölünür (`office-rooms.json cell`); blok başına 20 × 20 = 400 bit. Hücre katı =
 *   planın duvar hücresi, kapı değil ve türü `collide.kinds` içinde (beton `wall`, cam `glass`). Blok bitleri ilk
 *   sorguda `planBlock`'tan bir kez çıkar, en çok `collide.cache` blok bellekte kalır; sorgu O(1) (blok anahtarı +
 *   bit), son blok ayrıca tutulur (oyuncu çoğu karede aynı bloktadır).
 * - Açma: veri bayrağı `collide.player` (E6b'den beri 1, açık; Cenk 2026-12-11), yerelde `?walls=1` / `?walls=0`
 *   (her modda ezer). T5 (Cenk 2026-12-12): `collide.off` modlarında (Hikâye, eğitim) kapalı, oyuncu duvardan geçer;
 *   Survivor, Fazla Mesai, Vaka'da açık.
 *   E6 ölçümü tek kapılı odalarla kapalı kalmıştı. E6b: her odaya ikinci kapı (`office-rooms.json`, kaçış kapısı
 *   `spawn: false`); balance:gate hızlı, tohum 1/101/201/301: kırmızı 7 → 6 (hepsi main'de de kırmızı olan iki modlu
 *   satırlar), kazanma %44,1 → %42,9, duvar takılması ~%0,1 adım. Tek/çift kapı ve 16–64 px ağız aynı kazanmayı verdi:
 *   kayıp oda tuzağından değil, düşmanın duvardan geçip oyuncunun geçememesinden (bilinçli; aşağıda).
 * - Kim çarpışır: mod başına `modes.json walls` (`wallRules`). `player` (Hikâye kapalıysa hariç, FM, Vaka): yalnız
 *   oyuncu; düşman, mermi, AoE duvardan geçer (bugünkü). `solid` (yalnız Mülakat Günü, `ivOnly`; Cenk 2026-12-18
 *   "dışardan attığı şey oda içine etki edemesin"): düşman da çarpar (`ENEMY_BOX`, `room-solid.ts`, akış alanı
 *   `flow-field.ts` kapıya yöneltir), mermi yer noktası duvar/camda söner, isabet/alan/zincir/boss saldırısı görüş
 *   hattı (`clear`) ister; harita `modern` (katı eşya `fbits`: hareketi keser, görüşü kesmez).
 * - Kutu ayakta: kişi sprite'ının çapası ayak hizası (`sprites.json` anchor 31/34), kutu çapanın `foot` altında,
 *   `hw` × `hh` yarı boy. Güneyden gelenin ayağı duvar karesinin ön yüz altında (16 + 6 taşma), kuzeyden gelenin
 *   başlığın üstünde durur: gövde ve büst duvara gömülmez. Duvar kareleri zemin katmanında (`office.ts` −9e5), kişi,
 *   balon ve yazılar hep üstte. Kapı hücresi 16, kutu 2 × hw geniş: kapıdan geçilir.
 * - Hareket eksen eksen (önce x, sonra y), alt adım ≤ `step`: tıkanan eksen duvara yaslanır, öbürü sürer → kayma.
 *   Yürünen eksen tıkalıyken dik eksende en çok `nudge` kayınca yol açılıyorsa (duvar ucu, kapı ağzı) o yana
 *   süzülür; süzülme hızı o eksenin hızını aşmaz, dik girdi güçlüyse (çapraz yürüyüş) yapılmaz.
 * - Kutu zaten katı hücredeyse (test ışınlaması, eski kayıt) hareket serbest: oyuncu dışarı yürüyebilir, sıkışmaz.
 */
import { BLOCK, FLOOR, planBlock, solidItems } from './floor-plan';
import MODES_ from '../data/modes.json';
import { MODES, type ModeId } from './mode';

export type WallCfg = (typeof FLOOR)['collide'];

/**
 * Oda fiziği profili (Cenk 2026-12-18, `modes.json wallRules`; `null` = bugünkü: yalnız oyuncu çarpar). `solid`
 * Mülakat Günü: `enemies` düşman duvar/cam/katı eşyadan geçmez ve kapıya akış alanıyla yönelir (`flow-field.ts`),
 * `shots` oyuncu/düşman mermisi, alan etkisi ve temas duvar/camı geçmez (görüş hattı `WallGrid.clear`), `map` kat
 * planı profili (`office-rooms.json maps`). Hikâye/FM/eğitim `player`: bayt bayt bugünkü.
 */
export interface WallRule {
  ivOnly?: boolean;
  enemies?: boolean;
  shots?: boolean;
  map?: string;
}
const RULES = (MODES_ as unknown as { wallRules: Record<string, WallRule | null> }).wallRules;
/** Run'ın oda fiziği profili: mod verisinden; `player` ya da ivOnly + mülakat dışı → null. */
export function wallRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): WallRule | null {
  if (!cfg) return null;
  const r = RULES[MODES[cfg.mode]?.walls ?? 'player'] ?? null;
  if (!r) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

/** Düşman çarpışma kutusu (ayak; kapı ağzı 16'dan rahat geçer). Boss dahil herkes aynı kutu: kapıdan girebilsin. */
export const ENEMY_BOX = { foot: 0, hw: 4, hh: 3 } as const;

const C = FLOOR.cell,
  N = BLOCK / C,
  HALF = N / 2,
  EPS = 1e-6;

interface Blk {
  bits: Uint32Array;
  /** katı eşya kutuları [x0, y0, x1, y1]… (dünya; harita `solid`, classic'te boş) */
  furn: Float32Array;
  /** merkezi katı eşya kutusunda kalan hücreler (akış alanı; yoksa null) */
  fbits: Uint32Array | null;
  /** oda kapısı hücreleri (`WallGrid.shut` iken katı; kapısız blokta null) */
  door: Uint32Array | null;
}
const NO_FURN = new Float32Array(0);

export class WallGrid {
  private cache = new Map<number, Blk>();
  private lastK = NaN;
  private lastB: Blk | null = null;
  private kinds: Set<string>;
  /** oda kapıları kapalı: kapı hücresi de duvar (Toplantı Katı, `venue-doors-fx.ts`); başka mekânda hep false */
  shut = false;
  /** ölçüm: kurulan blok ızgarası sayısı */
  built = 0;

  /**
   * `cells`: blok başına katı dünya hücreleri (test); verilmezse kat planı (`planBlock`, run tohumu). `map`: kat
   * planı profili (modern plaza; katı eşya kutuları da çarpar). `furn`: blok başına katı eşya kutuları (test).
   */
  constructor(
    readonly seed: number,
    readonly cfg: WallCfg = FLOOR.collide,
    private cells?: (bi: number, bj: number) => [gx: number, gy: number][],
    readonly map?: string | null,
    private furnOf?: (bi: number, bj: number) => { x: number; y: number; w: number; h: number }[],
  ) {
    this.kinds = new Set(cfg.kinds);
  }

  private block(bi: number, bj: number): Blk {
    const k = (bi + 32768) * 65536 + (bj + 32768);
    if (k === this.lastK) return this.lastB!;
    let b = this.cache.get(k);
    if (!b) {
      b = this.build(bi, bj);
      if (this.cache.size >= Math.max(1, this.cfg.cache)) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(k, b);
    }
    this.lastK = k;
    this.lastB = b;
    return b;
  }

  private build(bi: number, bj: number): Blk {
    const bits = new Uint32Array(Math.ceil((N * N) / 32)),
      gx0 = bi * N - HALF,
      gy0 = bj * N - HALF;
    const plan = this.cells ? null : planBlock(bi, bj, this.seed, this.map);
    const src =
      this.cells?.(bi, bj) ??
      plan!.walls
        .filter((w) => !w.door && this.kinds.has(w.kind))
        .map((w): [number, number] => [Math.round(w.x / C), Math.round(w.y / C)]);
    const rects = this.furnOf?.(bi, bj) ?? (plan ? solidItems(plan, this.map) : []);
    let furn = NO_FURN,
      fbits: Uint32Array | null = null;
    if (rects.length) {
      furn = new Float32Array(rects.length * 4);
      rects.forEach((r, i) => furn.set([r.x, r.y, r.x + r.w, r.y + r.h], i * 4));
      fbits = new Uint32Array(bits.length);
      for (let ly = 0; ly < N; ly++)
        for (let lx = 0; lx < N; lx++) {
          const cx = (gx0 + lx) * C + C / 2,
            cy = (gy0 + ly) * C + C / 2;
          if (rects.some((r) => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h)) {
            const i = ly * N + lx;
            fbits[i >> 5] |= 1 << (i & 31);
          }
        }
    }
    for (const [gx, gy] of src) {
      const lx = gx - gx0,
        ly = gy - gy0;
      if (lx < 0 || ly < 0 || lx >= N || ly >= N) continue;
      const i = ly * N + lx;
      bits[i >> 5] |= 1 << (i & 31);
    }
    let door: Uint32Array | null = null;
    for (const w of plan?.walls ?? []) {
      if (!w.door || !this.kinds.has(w.kind)) continue;
      const i = (Math.round(w.y / C) - gy0) * N + Math.round(w.x / C) - gx0;
      door ??= new Uint32Array(bits.length);
      door[i >> 5] |= 1 << (i & 31);
    }
    this.built++;
    return { bits, furn, fbits, door };
  }

  /** Dünya hücresi (gx, gy) katı mı (hücre = 16'lık ızgara, sol üst gx × 16). Yalnız duvar/cam (eşya değil). */
  solid(gx: number, gy: number): boolean {
    const bi = Math.floor((gx + HALF) / N),
      bj = Math.floor((gy + HALF) / N),
      b = this.block(bi, bj),
      i = (gy + HALF - bj * N) * N + (gx + HALF - bi * N),
      m = 1 << (i & 31);
    return (b.bits[i >> 5] & m) !== 0 || (this.shut && b.door !== null && (b.door[i >> 5] & m) !== 0);
  }

  /** Dünya hücresi oda kapısı mı (açık ya da kapalı). */
  doorCell(gx: number, gy: number): boolean {
    const bi = Math.floor((gx + HALF) / N),
      bj = Math.floor((gy + HALF) / N),
      d = this.block(bi, bj).door,
      i = (gy + HALF - bj * N) * N + (gx + HALF - bi * N);
    return d !== null && (d[i >> 5] & (1 << (i & 31))) !== 0;
  }

  /** Kutunun değdiği ilk oda kapısı hücresi, yoksa null (bozuk girdi null). */
  doorHit(x: number, y: number, hw: number, hh: number): { gx: number; gy: number } | null {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    for (let gy = Math.floor((y - hh) / C); gy <= Math.floor((y + hh - EPS) / C); gy++)
      for (let gx = Math.floor((x - hw) / C); gx <= Math.floor((x + hw - EPS) / C); gx++)
        if (this.doorCell(gx, gy)) return { gx, gy };
    return null;
  }

  /** Kutu [x0, x1) × [y0, y1) bir katı eşyaya değiyor mu (kutunun değdiği bloklar; classic'te hep false). */
  private furnHit(x0: number, y0: number, x1: number, y1: number): boolean {
    const bi0 = Math.floor((x0 + BLOCK / 2) / BLOCK),
      bi1 = Math.floor((x1 + BLOCK / 2) / BLOCK),
      bj0 = Math.floor((y0 + BLOCK / 2) / BLOCK),
      bj1 = Math.floor((y1 + BLOCK / 2) / BLOCK);
    for (let bj = bj0; bj <= bj1; bj++)
      for (let bi = bi0; bi <= bi1; bi++) {
        const f = this.block(bi, bj).furn;
        for (let k = 0; k < f.length; k += 4)
          if (x0 < f[k + 2] && f[k] < x1 && y0 < f[k + 3] && f[k + 1] < y1) return true;
      }
    return false;
  }

  /** Hareket ızgarası hücresi kapalı mı (akış alanı): duvar/cam ya da merkezi katı eşya kutusunda. */
  blocked(gx: number, gy: number): boolean {
    const bi = Math.floor((gx + HALF) / N),
      bj = Math.floor((gy + HALF) / N),
      b = this.block(bi, bj),
      i = (gy + HALF - bj * N) * N + (gx + HALF - bi * N),
      m = 1 << (i & 31);
    return (
      (b.bits[i >> 5] & m) !== 0 ||
      (b.fbits !== null && (b.fbits[i >> 5] & m) !== 0) ||
      (this.shut && b.door !== null && (b.door[i >> 5] & m) !== 0)
    );
  }

  /**
   * Görüş hattı (mermi, alan etkisi, temas): (x0, y0) → (x1, y1) doğrusu hiçbir duvar/cam hücresinden geçmiyor mu.
   * Hücre yürüyüşü (Amanatides-Woo); uçların kendi hücresi kesmez (duvar hücresinde doğmuş düşman ulaşılabilir kalır),
   * eşya kesmez. Bozuk girdi true (eski davranış: geçer).
   */
  clear(x0: number, y0: number, x1: number, y1: number): boolean {
    if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1))
      return true;
    let gx = Math.floor(x0 / C),
      gy = Math.floor(y0 / C);
    const ex = Math.floor(x1 / C),
      ey = Math.floor(y1 / C),
      dx = x1 - x0,
      dy = y1 - y0,
      sx = dx > 0 ? 1 : -1,
      sy = dy > 0 ? 1 : -1,
      tdx = dx ? Math.abs(C / dx) : Infinity,
      tdy = dy ? Math.abs(C / dy) : Infinity;
    let tx = dx ? (dx > 0 ? (gx + 1) * C - x0 : x0 - gx * C) / Math.abs(dx) : Infinity,
      ty = dy ? (dy > 0 ? (gy + 1) * C - y0 : y0 - gy * C) / Math.abs(dy) : Infinity;
    const sx0 = gx,
      sy0 = gy;
    for (let n = Math.abs(ex - gx) + Math.abs(ey - gy) + 1; n > 0; n--) {
      if (gx === ex && gy === ey) return true;
      if ((gx !== sx0 || gy !== sy0) && this.solid(gx, gy)) return false;
      if (tx < ty) {
        tx += tdx;
        gx += sx;
      } else {
        ty += tdy;
        gy += sy;
      }
    }
    return true;
  }

  /** Dünya noktası katı hücrede mi. */
  solidAt(x: number, y: number) {
    return Number.isFinite(x) && Number.isFinite(y) && this.solid(Math.floor(x / C), Math.floor(y / C));
  }

  /** Merkezi (x, y), yarı boyu hw × hh kutu katı hücreye değiyor mu (kenar teması değmez). Bozuk girdi false. */
  hit(x: number, y: number, hw: number, hh: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const gx0 = Math.floor((x - hw) / C),
      gx1 = Math.floor((x + hw - EPS) / C),
      gy0 = Math.floor((y - hh) / C),
      gy1 = Math.floor((y + hh - EPS) / C);
    for (let gy = gy0; gy <= gy1; gy++)
      for (let gx = gx0; gx <= gx1; gx++) if (this.solid(gx, gy)) return true;
    return this.hasFurn && this.furnHit(x - hw, y - hh, x + hw - EPS, y + hh - EPS);
  }

  /** katı eşyalı harita mı (classic'te eşya kontrolü hiç yapılmaz: bayt bayt bugünkü) */
  get hasFurn() {
    return !!this.map || !!this.furnOf;
  }
}

export interface Body {
  x: number;
  y: number;
}

/**
 * Tıkanan eksende dik kayma: yürünen yönde (s, eksen `ax`) `nudge` içinde açık yer varsa o yana dönük işaretli
 * uzaklık, yoksa 0. `pref` dik girdinin işareti (eşitlikte o yan seçilir).
 */
function opening(
  g: WallGrid,
  x: number,
  y: number,
  ax: 0 | 1,
  s: number,
  pref: number,
  cfg: Pick<WallCfg, 'hw' | 'hh' | 'nudge'>,
) {
  const { hw, hh } = cfg,
    max = Math.min(cfg.nudge, 2 * (ax === 0 ? hh : hw)); // kutu boyunu aşmaz: ara konumlar uçlarla örtülür
  for (let o = 1; o <= max; o++)
    for (const sg of pref < 0 ? [-1, 1] : [1, -1]) {
      const px = ax === 0 ? x : x + sg * o,
        py = ax === 0 ? y + sg * o : y;
      if (g.hit(px, py, hw, hh)) continue;
      if (!g.hit(ax === 0 ? px + s : px, ax === 0 ? py : py + s, hw, hh)) return sg * o;
    }
  return 0;
}

/**
 * Yaslanma: duvar hücre ızgarasında, yüze yaslanmış konum `snap` bugünkü kural. Katı eşya ızgaraya oturmaz: yüz
 * hesabı eşyada yanlış (kutuyu 16 px'e dek ileri/duvara atar) → eşyalı haritada `snap` çarpıyorsa yerinde kal.
 * Eşyasız haritada `snap` aynen döner (bayt bayt bugünkü).
 */
function face(
  g: WallGrid,
  x: number,
  y: number,
  snap: number,
  to: number,
  ax: 0 | 1,
  hw: number,
  hh: number,
) {
  if (!g.hasFurn) return snap;
  const at = ax === 0 ? x : y;
  if ((snap - at) * (to - at) < 0 || Math.abs(snap - at) > Math.abs(to - at)) return at; // geri ya da öteye atma yok
  return (ax === 0 ? g.hit(snap, y, hw, hh) : g.hit(x, snap, hw, hh)) ? at : snap;
}

/**
 * Gövdeyi (dx, dy) yürüt (gövde = sprite çapası; kutu `foot` altta). Duvara yaslanır, kayar, kapı ağzına/duvar ucuna süzülür.
 * Döner: tıkanan eksenler (1 = x, 2 = y). Bozuk adımda gövde yerinde kalır.
 */
export function slide(
  g: WallGrid,
  b: Body,
  dx: number,
  dy: number,
  cfg: Pick<WallCfg, 'foot' | 'hw' | 'hh' | 'nudge' | 'step'> = g.cfg,
): number {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
  const { hw, hh } = cfg;
  let x = b.x,
    y = b.y + cfg.foot;
  if (!Number.isFinite(x) || !Number.isFinite(y) || g.hit(x, y, hw, hh)) {
    b.x += dx;
    b.y += dy;
    return 0;
  }
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / Math.max(1, cfg.step))),
    sx = dx / n,
    sy = dy / n;
  let blocked = 0;
  for (let k = 0; k < n; k++) {
    if (sx) {
      const nx = x + sx;
      if (!g.hit(nx, y, hw, hh)) x = nx;
      else {
        blocked |= 1;
        x = face(
          g,
          x,
          y,
          sx > 0 ? Math.floor((nx + hw - EPS) / C) * C - hw : (Math.floor((nx - hw) / C) + 1) * C + hw,
          nx,
          0,
          hw,
          hh,
        );
        if (Math.abs(sy) < Math.abs(sx) * 0.5) {
          const o = opening(g, x, y, 0, sx, sy, cfg);
          if (o) {
            const m = Math.sign(o) * Math.min(Math.abs(o), Math.abs(sx));
            if (!g.hit(x, y + m, hw, hh)) y += m;
          }
        }
      }
    }
    if (sy) {
      const ny = y + sy;
      if (!g.hit(x, ny, hw, hh)) y = ny;
      else {
        blocked |= 2;
        y = face(
          g,
          x,
          y,
          sy > 0 ? Math.floor((ny + hh - EPS) / C) * C - hh : (Math.floor((ny - hh) / C) + 1) * C + hh,
          ny,
          1,
          hw,
          hh,
        );
        if (Math.abs(sx) < Math.abs(sy) * 0.5) {
          const o = opening(g, x, y, 1, sy, sx, cfg);
          if (o) {
            const m = Math.sign(o) * Math.min(Math.abs(o), Math.abs(sy));
            if (!g.hit(x + m, y, hw, hh)) x += m;
          }
        }
      }
    }
  }
  b.x = x;
  b.y = y - cfg.foot;
  return blocked;
}

/** Özellik açık mı: `?walls=1` açar, `?walls=0` kapatır (her modda); yoksa `collide.player`, `collide.off` modunda kapalı. */
export function wallsOn(search: string, cfg: WallCfg = FLOOR.collide, mode?: string): boolean {
  const m = /[?&]walls=([01])\b/.exec(search);
  if (m) return m[1] === '1';
  return !!cfg.player && !(mode && cfg.off.includes(mode));
}

/**
 * Run başına ızgara (kapalıyken yok: hareket eski düz toplama). `mode`: run modu (`collide.off` içindeyse kapalı).
 * `map`: kat planı profili (oda fiziği `solid`; modern katın katı eşyaları da çarpar).
 */
export const makeWalls = (
  seed: number,
  mode?: string,
  search = typeof location !== 'undefined' ? location.search : '',
  map?: string | null,
) => (wallsOn(search, FLOOR.collide, mode) ? new WallGrid(seed, FLOOR.collide, undefined, map) : undefined);
