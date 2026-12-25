/**
 * Islak imza istemi, saf kurallar (survivor-mode.md §5 Arşiv Bodrumu; `survivor.json venues.<id>.fetch`): hangi rafın
 * dibi, kaç saniye. Sahne `systems/venue-fetch-fx.ts`. Phaser yok, oyunun RNG'sine dokunmaz (yer kendi akışından).
 */
import type { VenueFetch } from '../data';
import { blockOf, itemRect, planBlock, type PlanRect } from './floor-plan';
import { streamRng } from './gen';

export interface Spot {
  x: number;
  y: number;
}

/** dosyanın kapladığı yarım kutu: içinde duvar, raf ya da eşya olamaz */
export const FILE_BOX = { hw: 9, hh: 7 };
/** rafın gövdesinden boşluk: dosya ayağın basabildiği yerde, rafa yapışık durur */
const GAP = 12;

/** Rafın dosya konabilen yerleri: önü ve iki yanı (arkası raftan görünmez). */
export function shelfSpots(r: PlanRect): Spot[] {
  const cy = Math.round(r.y + r.h / 2);
  return [
    { x: Math.round(r.x + r.w / 2), y: r.y + r.h + GAP },
    { x: r.x - GAP, y: cy },
    { x: r.x + r.w + GAP, y: cy },
  ];
}

export interface FetchGround {
  seed: number;
  map?: string | null;
  /** kutuya duvar ya da eşya değiyor mu */
  hit: (x: number, y: number, hw: number, hh: number) => boolean;
  /** oyuncudan yürüyüş yolu (birim); ulaşılamaz → Infinity */
  path: (x: number, y: number) => number;
}

/** Oyuncudan `dist` aralığında, boş ve yürünerek ulaşılan bütün raf dipleri (plan sırasıyla). */
export function fetchSpots(F: Pick<VenueFetch, 'by' | 'dist' | 'path'>, p: Spot, G: FetchGround): Spot[] {
  const out: Spot[] = [],
    by = new Set(F.by),
    [lo, hi] = F.dist,
    B = (v: number, s: number) => blockOf(v + s * hi);
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return out;
  for (let bi = B(p.x, -1); bi <= B(p.x, 1); bi++)
    for (let bj = B(p.y, -1); bj <= B(p.y, 1); bj++) {
      const plan = planBlock(bi, bj, G.seed, G.map);
      for (const it of plan.items) {
        if (!by.has(it.key)) continue;
        for (const s of shelfSpots(itemRect(it))) {
          const d = Math.hypot(s.x - p.x, s.y - p.y);
          if (d < lo || d > hi || G.hit(s.x, s.y, FILE_BOX.hw, FILE_BOX.hh)) continue;
          if (G.path(s.x, s.y) <= F.path) out.push(s);
        }
      }
    }
  return out;
}

/** Adaylar: önce raflar (`by`), aralıkta uygun raf yoksa evrak eşyası (`or`: dolap, araba, yığın, masa). */
export function fetchPool(F: VenueFetch, p: Spot, G: FetchGround): Spot[] {
  const l = fetchSpots(F, p, G);
  return l.length ? l : fetchSpots({ ...F, by: F.or }, p, G);
}

/** `i`. istemin yeri: tohum + istem numarası kendi akışından; uygun yer yoksa null (istem atlanır). */
export function fetchSpot(F: VenueFetch, i: number, p: Spot, G: FetchGround): Spot | null {
  const l = fetchPool(F, p, G);
  return l.length ? l[streamRng(G.seed, `iv:fetch:${i}`).int(l.length)] : null;
}

/** Kalan süre etiketi, okun mesafesinin yanında: "0:09". */
export const fetchLeft = (T: number, sec: number) =>
  `0:${String(Math.max(0, Math.ceil(sec - T))).padStart(2, '0')}`;
