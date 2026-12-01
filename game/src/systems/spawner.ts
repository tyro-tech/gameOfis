import type { Rng } from './rng';

// Saate ve günün kuralına göre ağırlıklı düşman seçimi (prototipteki pickType).
/** nemesis: karakterin baş belası (data/dossier.json), dalgalarda 1,6 kat sık. */
export function pickType(
  t: number,
  rule: string,
  rng: Rng,
  mod: string | null = null,
  week = 1,
  nemesis?: string,
  /** günün gündemi / laneti: tip başına ağırlık çarpanı (systems/agenda.ts; 0 = o tip bugün yok) */
  ew?: Record<string, number>,
): string {
  const pool: [string, number][] = [['zombie', 10]];
  if (t > 45) pool.push(['yalaka', mod === 'mudur' ? 12 : 6]); // twist: müdür seni tanıyor
  if (t > 60) pool.push(['wa', 4]);
  if (t > 120) pool.push(['mail', 4]);
  if (t > (rule === 'per' ? 90 : 210)) pool.push(['cal', rule === 'per' ? 6 : 3]);
  if (t > 270) pool.push(['dakika', 2]);
  if (t > 550) pool.push(['bot', 2.5]);
  if (t > 240) pool.push(['fikir', 1.3]);
  if (t > 330) pool.push(['torpilli', 2]);
  if (t > 400) pool.push(['kidemli', 1.2]);
  // ofis böcekleri (docs/design/content-plan-v3.md §5): 11:00 kene, 12:30 Fitne Fücur, 14:00 hamamböceği; hafta 2'den itibaren ×2
  const bw = week >= 2 ? 2 : 1;
  if (t > 200) pool.push(['kene', 1.6 * bw]);
  if (t > 350) pool.push(['fitne', 1 * bw]);
  if (t > 500) pool.push(['hamam', 1.1 * bw]);
  if (nemesis) for (const e of pool) if (e[0] === nemesis) e[1] *= 1.6;
  if (ew) {
    for (const e of pool) e[1] *= ew[e[0]] ?? 1;
    for (let i = pool.length - 1; i >= 0; i--) if (!(pool[i][1] > 0)) pool.splice(i, 1);
  }
  let s = pool.reduce((a, b) => a + b[1], 0) * rng.next();
  for (const [k, w] of pool) {
    s -= w;
    if (s <= 0) return k;
  }
  return 'zombie';
}
