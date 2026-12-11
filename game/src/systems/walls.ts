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
 * - Kim çarpışır: yalnız oyuncu (`collide.player`). Düşman, mermi ve AoE duvardan geçer: yol bulma telefon bütçesine
 *   sığmaz, basit kayan düşman ise odanın dışında yığılıp duvarın ardındaki oyuncuya ulaşamaz (mermi geçtiği için
 *   oda kampı açığı; E6 ölçümü raporda).
 * - Kutu ayakta: kişi sprite'ının çapası ayak hizası (`sprites.json` anchor 31/34), kutu çapanın `foot` altında,
 *   `hw` × `hh` yarı boy. Güneyden gelenin ayağı duvar karesinin ön yüz altında (16 + 6 taşma), kuzeyden gelenin
 *   başlığın üstünde durur: gövde ve büst duvara gömülmez. Duvar kareleri zemin katmanında (`office.ts` −9e5), kişi,
 *   balon ve yazılar hep üstte. Kapı hücresi 16, kutu 2 × hw geniş: kapıdan geçilir.
 * - Hareket eksen eksen (önce x, sonra y), alt adım ≤ `step`: tıkanan eksen duvara yaslanır, öbürü sürer → kayma.
 *   Yürünen eksen tıkalıyken dik eksende en çok `nudge` kayınca yol açılıyorsa (duvar ucu, kapı ağzı) o yana
 *   süzülür; süzülme hızı o eksenin hızını aşmaz, dik girdi güçlüyse (çapraz yürüyüş) yapılmaz.
 * - Kutu zaten katı hücredeyse (test ışınlaması, eski kayıt) hareket serbest: oyuncu dışarı yürüyebilir, sıkışmaz.
 */
import { BLOCK, FLOOR, planBlock } from './floor-plan';

export type WallCfg = (typeof FLOOR)['collide'];

const C = FLOOR.cell,
  N = BLOCK / C,
  HALF = N / 2,
  EPS = 1e-6;

export class WallGrid {
  private cache = new Map<number, Uint32Array>();
  private lastK = NaN;
  private lastB: Uint32Array | null = null;
  private kinds: Set<string>;
  /** ölçüm: kurulan blok ızgarası sayısı */
  built = 0;

  /** `cells`: blok başına katı dünya hücreleri (test); verilmezse kat planı (`planBlock`, run tohumu) */
  constructor(
    readonly seed: number,
    readonly cfg: WallCfg = FLOOR.collide,
    private cells?: (bi: number, bj: number) => [gx: number, gy: number][],
  ) {
    this.kinds = new Set(cfg.kinds);
  }

  private block(bi: number, bj: number): Uint32Array {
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

  private build(bi: number, bj: number) {
    const bits = new Uint32Array(Math.ceil((N * N) / 32)),
      gx0 = bi * N - HALF,
      gy0 = bj * N - HALF;
    const src =
      this.cells?.(bi, bj) ??
      planBlock(bi, bj, this.seed)
        .walls.filter((w) => !w.door && this.kinds.has(w.kind))
        .map((w): [number, number] => [Math.round(w.x / C), Math.round(w.y / C)]);
    for (const [gx, gy] of src) {
      const lx = gx - gx0,
        ly = gy - gy0;
      if (lx < 0 || ly < 0 || lx >= N || ly >= N) continue;
      const i = ly * N + lx;
      bits[i >> 5] |= 1 << (i & 31);
    }
    this.built++;
    return bits;
  }

  /** Dünya hücresi (gx, gy) katı mı (hücre = 16'lık ızgara, sol üst gx × 16). */
  solid(gx: number, gy: number): boolean {
    const bi = Math.floor((gx + HALF) / N),
      bj = Math.floor((gy + HALF) / N),
      b = this.block(bi, bj),
      i = (gy + HALF - bj * N) * N + (gx + HALF - bi * N);
    return (b[i >> 5] & (1 << (i & 31))) !== 0;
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
    return false;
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
function opening(g: WallGrid, x: number, y: number, ax: 0 | 1, s: number, pref: number, cfg: WallCfg) {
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
 * Gövdeyi (dx, dy) yürüt (gövde = sprite çapası; kutu `foot` altta). Duvara yaslanır, kayar, kapı ağzına/duvar ucuna süzülür.
 * Döner: tıkanan eksenler (1 = x, 2 = y). Bozuk adımda gövde yerinde kalır.
 */
export function slide(g: WallGrid, b: Body, dx: number, dy: number, cfg: WallCfg = g.cfg): number {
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
        x = sx > 0 ? Math.floor((nx + hw - EPS) / C) * C - hw : (Math.floor((nx - hw) / C) + 1) * C + hw;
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
        y = sy > 0 ? Math.floor((ny + hh - EPS) / C) * C - hh : (Math.floor((ny - hh) / C) + 1) * C + hh;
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

/** Run başına ızgara (kapalıyken yok: hareket eski düz toplama). `mode`: run modu (`collide.off` içindeyse kapalı). */
export const makeWalls = (
  seed: number,
  mode?: string,
  search = typeof location !== 'undefined' ? location.search : '',
) => (wallsOn(search, FLOOR.collide, mode) ? new WallGrid(seed) : undefined);
