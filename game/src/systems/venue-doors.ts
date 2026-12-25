/**
 * Salon kapıları (survivor-mode.md §5 Toplantı Katı; veri `survivor.json venues.<id>.doors` ve `treat`). Saf: çizelge,
 * evreler, eşikten itme, ikramın yeri. Sahne `systems/venue-doors-fx.ts`; kapalı kapının duvar sayılması `WallGrid.shut`.
 */
import { SURVIVOR, type SurvivorData, type VenueDoors } from '../data';
import { minLabel } from './boss-schedule';
import { hm } from './interview';
import { FLOOR, type PlanRect } from './floor-plan';
import type { WallGrid } from './walls';

const C = FLOOR.cell,
  END = 900;

/**
 * Kapanma saatleri ("HH:MM"): `first`'ten başlayıp her `every` gerçek sn. 18:00'e taşan ve ortasına boss saati düşen
 * kapanma çizelgeye girmez (yarıda kesilen kapanma yok).
 */
export function doorTimes(
  D: Pick<VenueDoors, 'every' | 'shut' | 'warn' | 'first'>,
  { scale, bosses }: Pick<SurvivorData, 'scale' | 'bosses'> = SURVIVOR,
): string[] {
  const out: string[] = [],
    len = (D.warn + D.shut) * scale,
    step = D.every * scale,
    boss = [...bosses.at, bosses.finalAt].map(hm);
  if (!(step > 0)) return out;
  for (let t = hm(D.first); t + len < END; t += step)
    if (!boss.some((b) => b >= t && b < t + len)) out.push(minLabel(Math.round(t / (END / 540))));
  return out;
}

/** Kapanmanın `T`'inci saniyesi: uyarı ilerlemesi (0–1, tek yönlü), kapalı mı, bitti mi. */
export function doorsAt(T: number, D: Pick<VenueDoors, 'shut' | 'warn'>) {
  return {
    warn: D.warn > 0 ? Math.min(1, Math.max(0, T / D.warn)) : 1,
    shut: T >= D.warn && T < D.warn + D.shut,
    done: T >= D.warn + D.shut,
  };
}

export interface Box {
  hw: number;
  hh: number;
}
/** Eşikten itilen gövde: yeri buradan okunur (kendi yürüyüşü itmeyi bozmasın). */
export interface Eject {
  x: number;
  y: number;
  /** itme ekseni ve yönü */
  ax: 0 | 1;
  side: 1 | -1;
}

/**
 * Gövde (ayak kutusu) kapanan kapının hücresine değiyorsa itme başlar: duvara dik eksende, yakın tarafa (tam ortadaysa
 * `dir` yürüyüş yönüne). Duvar boyunca hücrenin içine hizalanır, yandaki cama girmez.
 */
export function ejectFrom(
  W: WallGrid,
  x: number,
  y: number,
  b: Box,
  dir: { x: number; y: number },
): Eject | null {
  const c = W.doorHit(x, y, b.hw, b.hh);
  if (!c) return null;
  const ax: 0 | 1 = W.solid(c.gx - 1, c.gy) || W.solid(c.gx + 1, c.gy) ? 1 : 0,
    x0 = c.gx * C,
    y0 = c.gy * C,
    d = ax ? y - (y0 + C / 2) : x - (x0 + C / 2),
    fit = (v: number, lo: number, h: number) => Math.min(Math.max(v, lo + h), lo + C - h);
  return {
    x: ax ? fit(x, x0, b.hw) : x,
    y: ax ? y : fit(y, y0, b.hh),
    ax,
    side: (Math.sign(d) || Math.sign(ax ? dir.y : dir.x) || 1) as 1 | -1,
  };
}

/** İtmeyi `d` birim ilerletir; kutu kapıdan çıktıysa true. */
export function ejectStep(W: WallGrid, j: Eject, b: Box, d: number): boolean {
  if (j.ax) j.y += j.side * d;
  else j.x += j.side * d;
  return !W.doorHit(j.x, j.y, b.hw, b.hh);
}

/** Nokta odanın içinde mi (duvar hücreleri hariç). */
export const insideRoom = (r: PlanRect, x: number, y: number) =>
  x > r.x + C && x < r.x + r.w - C && y > r.y + C && y < r.y + r.h - C;

/** ikramın masadan uzaklığı (birim) */
const TREAT_GAP = 14;
/**
 * İkramın yeri: masanın dar uçlarından oyuncuya uzak olanı (düştüğü görülsün, gidip alınsın), sonra öbür uç ve uzun
 * kenarlar; hepsi odanın içinde ve boş. Hiçbiri uymazsa oyuncunun ayağı.
 */
export function treatSpot(
  room: PlanRect,
  table: PlanRect | undefined,
  p: { x: number; y: number },
  hit: (x: number, y: number) => boolean,
): { x: number; y: number } {
  if (table) {
    const cx = table.x + table.w / 2,
      cy = table.y + table.h / 2,
      ends = [
        { x: table.x - TREAT_GAP, y: cy },
        { x: table.x + table.w + TREAT_GAP, y: cy },
      ],
      sides = [
        { x: cx, y: table.y - TREAT_GAP },
        { x: cx, y: table.y + table.h + TREAT_GAP },
      ],
      far = (l: typeof ends) =>
        l.sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y)),
      order = table.w >= table.h ? [...far(ends), ...far(sides)] : [...far(sides), ...far(ends)];
    for (const q of order) if (insideRoom(room, q.x, q.y) && !hit(q.x, q.y)) return q;
  }
  return { x: p.x, y: p.y };
}
