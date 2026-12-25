/**
 * Durak (survivor-mode.md §5 Metrobüs; veri `survivor.json venues.<id>.stop`). Saf: çizelge, evreler, araç seçimi,
 * iniş noktaları. Araç = kat planında `kind` türünde kapısı olan oda. Sahne `systems/venue-stop-fx.ts`.
 */
import { SURVIVOR, type DayEvent, type VenueStop } from '../data';
import { minLabel } from './boss-schedule';
import { FLOOR, blockOf, planCached, type PlanDoor, type PlanRect } from './floor-plan';
import { hm } from './interview';

const C = FLOOR.cell,
  END = 900,
  MIN = END / 540;

/** durağın başka olaya, elite, boss'a ve banda en az uzaklığı (gerçek sn) */
export const STOP_CLEAR = 5;
/** kaydırma payı (oyun dakikası): bu kadar içinde boş an yoksa o durak yok */
const SHIFT = 15;

/** Durağın boyu, oyun sn (uyarı + iniş). */
export const stopLen = (T: Pick<VenueStop, 'warn' | 'open'>, scale = SURVIVOR.scale) =>
  (T.warn + T.open) * scale;

/**
 * Durak saatleri ("HH:MM"): `first`'ten başlayıp her `every` gerçek sn; dolu ana (`day`: olay, elit, boss, bant)
 * düşen durak en yakın boş dakikaya kayar, sonrakiler ızgarada kalır. Boss ve 18:00 durağın ortasına düşmez.
 */
export function stopTimes(
  T: Pick<VenueStop, 'every' | 'warn' | 'open' | 'first'>,
  day: readonly Pick<DayEvent, 't' | 'do'>[],
  scale = SURVIVOR.scale,
): string[] {
  const out: string[] = [],
    step = T.every * scale,
    len = stopLen(T, scale),
    pad = STOP_CLEAR * scale - 1e-6;
  if (!(step > 0)) return out;
  const free = (t: number) =>
    t + len < END &&
    day.every((e) => {
      const d = e.t - t;
      return Math.abs(d) >= pad && !((e.do === 'boss' || e.do === 'end') && d > 0 && d < len);
    });
  for (let t = hm(T.first); t < END; t += step) {
    const m0 = Math.round(t / MIN);
    for (let k = 0; k <= 2 * SHIFT; k++) {
      const m = m0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2); // 0, +1, −1, +2, −2…
      if (m < 0 || !free(m * MIN)) continue;
      out.push(minLabel(m));
      break;
    }
  }
  return out;
}

/** Durağın `T`'inci saniyesi: uyarı ilerlemesi (0–1), kapılar sonuna kadar açık mı, bitti mi. */
export function stopAt(T: number, D: Pick<VenueStop, 'warn' | 'open'>) {
  return {
    warn: D.warn > 0 ? Math.min(1, Math.max(0, T / D.warn)) : 1,
    open: T >= D.warn && T < D.warn + D.open,
    done: T >= D.warn + D.open,
  };
}

export interface Bus {
  room: PlanRect;
  doors: PlanDoor[];
}
type Pt = { x: number; y: number };

/** Nokta aracın içinde mi (gövde duvarı ve kapı eşiği dahil). */
export const inBus = (b: Bus, p: Pt) =>
  p.x >= b.room.x && p.x < b.room.x + b.room.w && p.y >= b.room.y && p.y < b.room.y + b.room.h;

/** Aracın oyuncuya yakın kapısı ve uzaklığı. */
export function busDoor(b: Bus, p: Pt): { door: PlanDoor; d: number } {
  let door = b.doors[0],
    d = Infinity;
  for (const q of b.doors) {
    const L = Math.hypot(q.x - p.x, q.y - p.y);
    if (L < d) {
      d = L;
      door = q;
    }
  }
  return { door, d };
}

/** Oyuncuya kapısı `r` aralığında olan en yakın `buses` araç; içinde durduğu araç seçilmez. Bozuk girdi boş. */
export function busesNear(
  p: Pt,
  seed: number,
  map: string | null | undefined,
  D: Pick<VenueStop, 'kind' | 'buses' | 'r'>,
): Bus[] {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return [];
  const [lo, hi] = D.r,
    l: { b: Bus; d: number }[] = [];
  for (let i = blockOf(p.x - hi); i <= blockOf(p.x + hi); i++)
    for (let j = blockOf(p.y - hi); j <= blockOf(p.y + hi); j++) {
      const plan = planCached(i, j, seed, map),
        doors = plan.doors.filter((d) => d.room && d.kind === D.kind);
      if (!doors.length) continue;
      for (const room of plan.rooms) {
        const b = {
          room,
          doors: doors.filter(
            (d) => d.x >= room.x && d.x <= room.x + room.w && d.y >= room.y && d.y <= room.y + room.h,
          ),
        };
        if (!b.doors.length || inBus(b, p)) continue;
        const { d } = busDoor(b, p);
        if (d >= lo && d <= hi) l.push({ b, d });
      }
    }
  return l
    .sort((a, b) => a.d - b.d)
    .slice(0, D.buses)
    .map((q) => q.b);
}

const IN = { w: [1, 0], e: [-1, 0], n: [0, 1], s: [0, -1] } as const;
/** altın oran adımları: peş peşe inenler kapı ağzına aralıklı dizilir (RNG çekilmez) */
const PHI = 0.6180339887,
  PSI = 0.7548776662;
/** eşiğin ardındaki kuşağın derinliği ve duvardan payı (birim) */
const DEEP = 40,
  EDGE = 6;

/** Kapının dışında, eşikten `OUTSIDE` birim ötede nokta (inen önce buraya yürür). */
const OUTSIDE = 10;
/** İnenin ara hedefi: kapının önü; araçtan çıktıysa ya da oyuncu araca girdiyse null (her zamanki kovalama). */
export function exitTo(b: Bus, d: PlanDoor, e: Pt, p: Pt): Pt | null {
  const [ix, iy] = IN[d.dir];
  if ((e.x - d.x) * ix + (e.y - d.y) * iy < 4 - OUTSIDE || inBus(b, p)) return null;
  return { x: d.x - ix * OUTSIDE, y: d.y - iy * OUTSIDE };
}

/** `k`'ıncı inenin yeri: oyuncuya yakın kapının hemen ardı, aracın içi (kapıdan kapıya açık yol; katı yok). */
export function stepOff(b: Bus, p: Pt, k: number): Pt {
  const { door: d } = busDoor(b, p),
    [ix, iy] = IN[d.dir],
    u = C + EDGE + ((k * PHI) % 1) * DEEP,
    v = (((k * PSI) % 1) * 2 - 1) * ((d.span * C) / 2 - EDGE);
  return { x: d.x + ix * u + (iy ? v : 0), y: d.y + iy * u + (ix ? v : 0) };
}
