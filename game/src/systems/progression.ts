import { EVOS, PD, PERKS, WD } from '../data';
import type { Rng } from './rng';

/**
 * Terfi kartları ve evrim — prototipteki rollOptions() / choose() (v2-game.js 621–639).
 * Saf fonksiyonlar: sahneye bağımlı değil, birim test edilebilir.
 */
export interface Loadout {
  /** silah id → seviye */
  w: Record<string, number>;
  /** pasif id → seviye */
  pas: Record<string, number>;
  /** karaktere özel ayrıcalık id → seviye */
  perks?: Record<string, number>;
}
export type Option =
  | { kind: 'evo'; id: string; from: string }
  | { kind: 'w'; id: string; lv: number }
  | { kind: 'p'; id: string; lv: number }
  | { kind: 'perk'; id: string; lv: number }
  | { kind: 'heal'; amt: number };

export const MAX_WEAPONS = 6;
export const MAX_LV = 5;
/**
 * Evrim için gereken silah seviyesi. Denetim 2026-11-30: sv5'te rastgele seçen oyuncu kısa mesaide evrimi %1,5
 * görüyordu; sv4 + pasif ve evrim pasifinin ağırlığı artınca hedef ≥%25.
 */
export const EVO_LV = 4;
/** Karaktere özel kartın bir terfide gelme ihtimali (eskiden her terfide garanti: seçimlerin %31'i). */
export const PERK_CHANCE = 0.5;

/**
 * 3 kart. Kurallar:
 * - Silah sv4 (EVO_LV) + eşleşen pasif + evrimi yoksa ilk kart her zaman o evrimdir (aynı anda en çok bir evrim kartı).
 * - Evrimleşmiş silahın temeli havuza girmez. Yeni silah yalnızca 6'dan az silah varken.
 * - Ağırlık: sahip olunan silah 2,2 + 0,9×sv (odaklanınca evrime gider) · pasif 1,6 · evrim pasifini tamamlayan yeni
 *   pasif 2 (silahı sv2+ ise 5) ·
 *   personaya özel yeni silah 2,5 · diğer 1.
 * - `only` alanlı silahlar yalnızca o personaya gelir.
 * - Karaktere özel ayrıcalık (PERKS[persona]): terfilerin yarısında biri gelir (PERK_CHANCE; Cenk: "terfi karaktere
 *   özel ve gerçekten işe yarar hissettirsin"); evrim varken evrimin altında.
 * - Havuz biterse: Simit Molası (40) ve 3. sırada Yıllık İzin (tam can).
 */
export function rollOptions(l: Loadout, rng: Rng, implemented: Set<string>, persona?: string): Option[] {
  const out: Option[] = [];
  for (const v of EVOS)
    if ((l.w[v.w] ?? 0) >= EVO_LV && l.pas[v.p] && !l.w[v.to] && !out.length)
      out.push({ kind: 'evo', id: v.to, from: v.w });
  const own = Object.entries(persona ? (PERKS[persona] ?? {}) : {}).filter(
    ([id, d]) => (l.perks?.[id] ?? 0) < d.max,
  );
  let perk: Option | null = null;
  if (own.length && rng.next() < PERK_CHANCE) {
    const [id] = own[Math.floor(rng.next() * own.length)];
    perk = { kind: 'perk', id, lv: l.perks?.[id] ?? 0 };
  }
  const fixed = out.length, // evrim kartı varsa hep ilk sırada
    cap = perk ? 2 : 3;
  const pool: (Exclude<Option, { kind: 'evo' | 'heal' | 'perk' }> & { wg: number })[] = [];
  const wc = Object.keys(l.w).length;
  for (const id in WD) {
    if (WD[id].evo || !implemented.has(id)) continue;
    if (WD[id].only && WD[id].only !== persona) continue;
    if (EVOS.some((v) => v.w === id && l.w[v.to])) continue;
    const lv = l.w[id] ?? 0;
    if (lv < MAX_LV && (lv || wc < MAX_WEAPONS))
      pool.push({ kind: 'w', id, lv, wg: lv ? 2.2 + 0.9 * lv : WD[id].only ? 2.5 : 1 });
  }
  for (const id in PD) {
    const lv = l.pas[id] ?? 0;
    if (lv < MAX_LV)
      pool.push({
        kind: 'p',
        id,
        lv,
        wg: lv
          ? 1.6
          : EVOS.some((v) => v.p === id && (l.w[v.w] ?? 0) >= 2)
            ? 5
            : EVOS.some((v) => v.p === id && l.w[v.w])
              ? 2
              : 1,
      });
  }
  while (out.length < cap && pool.length) {
    let r = rng.next() * pool.reduce((a, b) => a + b.wg, 0),
      k = 0;
    for (; k < pool.length - 1; k++) {
      r -= pool[k].wg;
      if (r <= 0) break;
    }
    const { wg: _wg, ...o } = pool.splice(k, 1)[0];
    out.push(o);
  }
  // karaktere özel kart rastgele bir sırada (hep en üstte olmasın; evrimin altında)
  if (perk) out.splice(fixed + Math.floor(rng.next() * (out.length - fixed + 1)), 0, perk);
  while (out.length < 3) out.push({ kind: 'heal', amt: out.length === 2 ? 999 : 40 });
  return out;
}

/** Seçimi loadout'a uygular. Evrimde temel silah kaldırılır. Dönen değer: evrim bilgisi (banner için). */
export function applyChoice(l: Loadout, o: Option): { evo?: (typeof EVOS)[number] } {
  if (o.kind === 'evo') {
    const v = EVOS.find((x) => x.to === o.id)!;
    delete l.w[v.w];
    l.w[v.to] = 1;
    return { evo: v };
  }
  if (o.kind === 'w') l.w[o.id] = (l.w[o.id] ?? 0) + 1;
  else if (o.kind === 'p') l.pas[o.id] = (l.pas[o.id] ?? 0) + 1;
  else if (o.kind === 'perk') (l.perks ??= {})[o.id] = (l.perks[o.id] ?? 0) + 1;
  return {};
}
