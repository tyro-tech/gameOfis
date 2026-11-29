import type { Rng } from './rng';

// Saate ve günün kuralına göre ağırlıklı düşman seçimi (prototipteki pickType).
export function pickType(t: number, rule: string, rng: Rng): string {
  const pool: [string, number][] = [['zombie', 10]];
  if (t > 45) pool.push(['yalaka', 6]);
  if (t > 60) pool.push(['wa', 4]);
  if (t > 120) pool.push(['mail', 4]);
  if (t > (rule === 'per' ? 90 : 210)) pool.push(['cal', rule === 'per' ? 6 : 3]);
  if (t > 270) pool.push(['dakika', 2]);
  // TODO(port): fikir 240+, torpilli 330+, kidemli 400+, bot 550+ — özel AI'ları GameScene'e eklenince aç.
  let s = pool.reduce((a, b) => a + b[1], 0) * rng.next();
  for (const [k, w] of pool) {
    s -= w;
    if (s <= 0) return k;
  }
  return 'zombie';
}
