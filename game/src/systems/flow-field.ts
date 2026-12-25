/**
 * Akış alanı (oda fiziği, Cenk 2026-12-18 "odaya yalnız kapıdan girilsin"): oyuncunun hücresinden çevresindeki
 * (2·rad+1)² hücreye en kısa yol uzaklığı (Dijkstra, 8 yön, köşe kesme yok; hücre 16 = `office-rooms.json cell`).
 * Düşman duvarın ardındaysa uzaklığı azalan komşu hücreye yürür → kapıya yönelir, duvara yapışıp kalmaz.
 * Saf modül (Phaser yok), Vitest `flow-field.test.ts`. Telefon bütçesi: yalnız oyuncu hücre değiştirince ve en sık
 * `minDt` sn'de bir yeniden hesap (93² ≈ 8,6 bin hücre); düşman başına sorgu O(1).
 * Doğrudan yol (uzaklık ≈ kuş uçuşu oktil uzaklık) varsa `toward` null döner: düşman eskisi gibi doğrudan kovalar.
 */
const SQ2 = Math.SQRT2;
const NB: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQ2],
  [1, -1, SQ2],
  [-1, 1, SQ2],
  [-1, -1, SQ2],
];

export interface Blocker {
  blocked(gx: number, gy: number): boolean;
}

export class FlowField {
  readonly size: number;
  /** alan merkezi (oyuncu hücresi) */
  cx = NaN;
  cy = NaN;
  private dist: Float32Array;
  private wall: Uint8Array;
  private heapI: Int32Array;
  private heapK: Float32Array;
  private last = -Infinity;
  /** ölçüm: yeniden hesap sayısı */
  builds = 0;

  constructor(
    readonly g: Blocker,
    readonly rad = 46,
    readonly cell = 16,
    readonly minDt = 0.25,
  ) {
    this.size = 2 * rad + 1;
    const n = this.size * this.size;
    this.dist = new Float32Array(n);
    this.wall = new Uint8Array(n);
    this.heapI = new Int32Array(n * 8 + 8);
    this.heapK = new Float32Array(n * 8 + 8);
  }

  /** Oyuncu (x, y) ayak noktası, `t` simülasyon saati (sn). Hücre değiştiyse ve `minDt` geçtiyse yeniden hesaplar. */
  update(x: number, y: number, t: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const gx = Math.floor(x / this.cell),
      gy = Math.floor(y / this.cell);
    if (gx === this.cx && gy === this.cy) return false;
    if (Number.isFinite(this.cx) && t - this.last < this.minDt) return false;
    this.build(gx, gy);
    this.last = t;
    return true;
  }

  /** Engeller değişti (salon kapısı kapandı/açıldı): ilk `update` beklemeden yeniden kurar. */
  reset() {
    this.cx = this.cy = NaN;
    this.last = -Infinity;
  }

  private build(gx: number, gy: number) {
    const S = this.size,
      R = this.rad,
      dist = this.dist,
      wall = this.wall,
      hI = this.heapI,
      hK = this.heapK;
    this.cx = gx;
    this.cy = gy;
    this.builds++;
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const k = j * S + i;
        wall[k] = this.g.blocked(gx - R + i, gy - R + j) ? 1 : 0;
        dist[k] = Infinity;
      }
    const c = R * S + R;
    // oyuncu hücresi kapalı sayılsa bile (kutu kenarı) kaynak açıktır
    wall[c] = 0;
    dist[c] = 0;
    let n = 0;
    const push = (i: number, k: number) => {
      let p = n++;
      while (p > 0) {
        const q = (p - 1) >> 1;
        if (hK[q] <= k) break;
        hI[p] = hI[q];
        hK[p] = hK[q];
        p = q;
      }
      hI[p] = i;
      hK[p] = k;
    };
    const pop = () => {
      const top = hI[0];
      const li = hI[--n],
        lk = hK[n];
      let p = 0;
      for (;;) {
        let ch = 2 * p + 1;
        if (ch >= n) break;
        if (ch + 1 < n && hK[ch + 1] < hK[ch]) ch++;
        if (hK[ch] >= lk) break;
        hI[p] = hI[ch];
        hK[p] = hK[ch];
        p = ch;
      }
      hI[p] = li;
      hK[p] = lk;
      return top;
    };
    push(c, 0);
    while (n > 0) {
      const d0 = hK[0],
        k = pop();
      if (d0 > dist[k]) continue;
      const i = k % S,
        j = (k - i) / S;
      for (const [di, dj, w] of NB) {
        const a = i + di,
          b = j + dj;
        if (a < 0 || b < 0 || a >= S || b >= S) continue;
        const q = b * S + a;
        if (wall[q]) continue;
        if (di && dj && (wall[j * S + a] || wall[b * S + i])) continue; // köşe kesme yok
        const nd = d0 + w;
        if (nd < dist[q]) {
          dist[q] = nd;
          push(q, nd);
        }
      }
    }
  }

  /** (x, y) hücresinin yol uzaklığı (hücre); alan dışı ya da ulaşılamaz → Infinity. */
  distAt(x: number, y: number): number {
    if (!Number.isFinite(this.cx)) return Infinity;
    const i = Math.floor(x / this.cell) - this.cx + this.rad,
      j = Math.floor(y / this.cell) - this.cy + this.rad;
    if (i < 0 || j < 0 || i >= this.size || j >= this.size) return Infinity;
    return this.dist[j * this.size + i];
  }

  /**
   * (x, y)'deki düşmanın ara hedefi: doğrudan yol varsa ya da alan dışında/ulaşılamazsa null (doğrudan kovala);
   * yoksa uzaklığı azalan yönde `look` adım ilerideki hücrenin merkezi (`out`'a yazar).
   */
  toward(x: number, y: number, out: { x: number; y: number }, look = 2): boolean {
    if (!Number.isFinite(this.cx) || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const S = this.size,
      R = this.rad;
    let i = Math.floor(x / this.cell) - this.cx + R,
      j = Math.floor(y / this.cell) - this.cy + R;
    if (i < 0 || j < 0 || i >= S || j >= S) return false;
    const d = this.dist[j * S + i];
    if (!Number.isFinite(d)) return false;
    const ai = Math.abs(i - R),
      aj = Math.abs(j - R),
      oct = Math.max(ai, aj) + (SQ2 - 1) * Math.min(ai, aj);
    if (d <= oct + 0.75) return false; // kuş uçuşu yol açık
    let moved = false;
    for (let s = 0; s < look; s++) {
      const k0 = j * S + i;
      let best = this.dist[k0],
        bi = -1,
        bj = -1;
      for (const [di, dj] of NB) {
        const a = i + di,
          b = j + dj;
        if (a < 0 || b < 0 || a >= S || b >= S) continue;
        if (di && dj && (this.wall[j * S + a] || this.wall[b * S + i])) continue;
        const q = this.dist[b * S + a];
        if (q < best) {
          best = q;
          bi = a;
          bj = b;
        }
      }
      if (bi < 0) break;
      i = bi;
      j = bj;
      moved = true;
    }
    if (!moved) return false;
    out.x = (i - R + this.cx) * this.cell + this.cell / 2;
    out.y = (j - R + this.cy) * this.cell + this.cell / 2;
    return true;
  }
}
