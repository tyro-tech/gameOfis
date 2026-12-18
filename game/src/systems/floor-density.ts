/**
 * Engel yoğunluğu ölçümü (saf; modern kat kabul ölçütü, `office-rooms.json maps.<ad>.obstacle`).
 * Izgara hücresi 16 birim: `blocked` (duvar | cam | katı eşya) ve `solid` (yalnız duvar/cam) ayrımıyla
 * katı eşya payını ve eşya kümesi sayısını (4-komşu bağlı eşya hücreleri) sayar. Kümeyi oyuncunun
 * "takıldığı engel" sayarız: aynı adada bitişik masalar tek küme (Cenk: "çok olmasın adım başı").
 * VS karşılaştırması `docs/design/research/2026-12-18-vs-function-map.md` (Mad Forest ~0, Inlaid Library ~%4).
 */
export interface Grid16 {
  blocked(gx: number, gy: number): boolean;
  solid(gx: number, gy: number): boolean;
}
export interface Density {
  cells: number;
  /** katı eşya hücresi payı (0..1) */
  furn: number;
  /** duvar + cam hücresi payı (0..1) */
  wall: number;
  /** bağlı eşya kümesi sayısı */
  clusters: number;
  /** telefon ekranı başına küme (402×874 z3 → 134×291 birim) */
  perScreen: number;
}
/** Mülakat telefon görüşü (iPhone 402×874, zoom 3): dünya birimi. */
export const SCREEN = { w: 134, h: 291 } as const;

export function density(g: Grid16, gx0: number, gy0: number, w: number, h: number): Density {
  const n = w * h,
    f = new Uint8Array(n);
  let furn = 0,
    wall = 0;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const gx = gx0 + i,
        gy = gy0 + j;
      if (g.solid(gx, gy)) wall++;
      else if (g.blocked(gx, gy)) {
        f[j * w + i] = 1;
        furn++;
      }
    }
  let clusters = 0;
  const st: number[] = [];
  for (let k = 0; k < n; k++) {
    if (f[k] !== 1) continue;
    clusters++;
    f[k] = 2;
    st.push(k);
    while (st.length) {
      const c = st.pop()!,
        i = c % w,
        j = (c - i) / w;
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ]) {
        if (a < 0 || b < 0 || a >= w || b >= h || f[b * w + a] !== 1) continue;
        f[b * w + a] = 2;
        st.push(b * w + a);
      }
    }
  }
  const screens = (n * 256) / (SCREEN.w * SCREEN.h);
  return {
    cells: n,
    furn: n ? furn / n : 0,
    wall: n ? wall / n : 0,
    clusters,
    perScreen: screens ? clusters / screens : 0,
  };
}
