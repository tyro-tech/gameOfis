/**
 * Kat planı (F6M; plan F6K §1, `docs/design` → `f6k-plan`): sonsuz dünya 320 birimlik bloklara bölünür
 * (288 oda + iki yanda 16'şar koridor → her 320'de kesintisiz ana koridor). Her bloğa run tohumundan bir bölge tipi,
 * tipin el yapımı varyantlarından biri ve isteğe bağlı aynası düşer. Şablonlar veri: `data/office-rooms.json`.
 *
 * Saf modül (Phaser yok): aynı tohum aynı katı verir, her blok yalnız kendi ve 4 komşusunun hash'inden hesaplanır.
 * Kurallar (birim testli, `floor-plan.test.ts`):
 * - Merkez blok (0,0) her run aynı: asansör lobisi + resepsiyon (Kartal Yuvası tabelası `office.ts SIGN`).
 * - Aynı tip yan yana (4 komşu) gelmez: (bi+bj) çift bloklar serbest seçer, tek bloklar komşularının tipini dışlar.
 * - Mutfak ve sunucu seyrek kafeste: `period` × `period` süper hücrede en çok bir tane, yalnız iç 2×2'de → iki mutfak
 *   arası Chebyshev ≥ 3, yani her 3×3 komşulukta en çok 1 mutfak (sunucu da). İki kafes çakışmaz (`shift`).
 * - Eşya alanı (atlas boyu + katı zemin parçası) bloğun ≤ `fillMax`'ı; her blokta en az `pocket`×`pocket` boş halı.
 * Kapı noktaları (`doors`) veride işaretli; doğuşa bağlama sonraki kartın (F6L/E5) işi.
 */
import RAW from '../data/office-rooms.json';

export type Dir = 'n' | 's' | 'e' | 'w';
type RawItem = [key: string, x: number, y: number];
interface RawDoorSpec {
  side: Dir;
  at: number;
  w?: number;
  kind?: string;
}
interface RawRoom {
  x: number;
  y: number;
  w: number;
  h: number;
  wall: string;
  doors?: RawDoorSpec[];
}
interface RawPad {
  x: number;
  y: number;
  w: number;
  h: number;
  style: string;
}
interface RawVariant {
  id: string;
  items?: RawItem[];
  pads?: RawPad[];
  rooms?: RawRoom[];
  doors?: [x: number, y: number, dir: Dir, kind: string][];
}
export interface FloorStyle {
  pattern: string;
  a: string;
  b: string;
}
interface RawZone {
  weight: number;
  floor: FloorStyle;
  variants: RawVariant[];
}
interface RawFloor {
  block: number;
  room: number;
  period: number;
  fillMax: number;
  pocket: number;
  doorW: number;
  corridor: FloorStyle;
  sizes: Record<string, [number, number]>;
  groups: Record<string, RawItem[]>;
  styles: Record<string, { fill: string; hi: string; line: string; solid: boolean }>;
  walls: {
    wall: { t: number; fill: string; hi: string };
    glass: { t: number; fill: string; hi: string; alpha: number };
    sill: string;
  };
  lobby: { floor: FloorStyle; variant: RawVariant };
  rare: Record<'kitchen' | 'server', { chance: number; shift: number }>;
  zones: Record<string, RawZone>;
}
export const FLOOR = RAW as unknown as RawFloor;

export const BLOCK = FLOOR.block;
export const ROOM = FLOOR.room;
/** blok sol üst köşesi: blok (0,0) dünya (0,0)'ı ortalar (doğuş noktası lobinin ortası) */
export const blockX0 = (bi: number) => bi * BLOCK - BLOCK / 2;
/** oda alanının sol üstü (bloğun içinde, koridor yarısı kadar içeride) */
export const roomX0 = (bi: number) => blockX0(bi) + (BLOCK - ROOM) / 2;
export const blockOf = (x: number) => Math.floor((x + BLOCK / 2) / BLOCK);

export function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
const SALT = { zone: 11, variant: 23, kitchen: 37, server: 41, shift: 53 } as const;
const mix = (bi: number, bj: number, seed: number, salt: number) => hash(hash(bi, bj) ^ seed, salt);
const unit = (h: number) => h / 4294967296;
const mod = (a: number, n: number) => ((a % n) + n) % n;

export type ZoneId = string;
export const LOBBY = 'lobby';
export const RARE = ['kitchen', 'server'] as const;
/** serbest seçim havuzu (mutfak/sunucu kafeste, lobi yalnız merkezde) */
const POOL: [ZoneId, number][] = Object.entries(FLOOR.zones)
  .filter(([id, z]) => !(RARE as readonly string[]).includes(id) && z.weight > 0)
  .map(([id, z]) => [id, z.weight]);

/** Seyrek kafes: run başına kaydırılmış `period` ızgarasında iç 2×2'den bir hücre (şansla) bu tipe düşer. */
function rareAt(kind: (typeof RARE)[number], bi: number, bj: number, seed: number) {
  const P = FLOOR.period,
    r = FLOOR.rare[kind],
    sh = mix(0, 0, seed, SALT.shift),
    u = bi + (sh % P) + r.shift,
    v = bj + ((sh >>> 8) % P) + r.shift,
    U = Math.floor(u / P),
    V = Math.floor(v / P),
    h = mix(U, V, seed, kind === 'kitchen' ? SALT.kitchen : SALT.server);
  if (unit(hash(h, 7)) >= r.chance) return false;
  return mod(u, P) === 1 + (h & 1) && mod(v, P) === 1 + ((h >>> 1) & 1);
}

function pickWeighted(r: number, exclude: Set<ZoneId>): ZoneId {
  const pool = POOL.filter(([id]) => !exclude.has(id));
  const tot = pool.reduce((s, [, w]) => s + w, 0);
  let x = r * tot;
  for (const [id, w] of pool) if ((x -= w) < 0) return id;
  return pool[pool.length - 1][0];
}

/** Komşuya bakmadan belirlenen tip: lobi, seyrek kafes ya da (çift bloklarda) ağırlıklı seçim. */
function baseZone(bi: number, bj: number, seed: number): ZoneId | null {
  if (bi === 0 && bj === 0) return LOBBY;
  for (const k of RARE) if (rareAt(k, bi, bj, seed)) return k;
  if (mod(bi + bj, 2) === 0) return pickWeighted(unit(mix(bi, bj, seed, SALT.zone)), new Set());
  return null;
}

/** Bloğun bölge tipi (deterministik; tek bloklar 4 komşunun tipini dışlar → aynı tip yan yana gelmez). */
export function zoneAt(bi: number, bj: number, seed: number): ZoneId {
  const z = baseZone(bi, bj, seed);
  if (z) return z;
  const ex = new Set<ZoneId>();
  for (const [di, dj] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const n = baseZone(bi + di, bj + dj, seed);
    if (n) ex.add(n);
  }
  return pickWeighted(unit(mix(bi, bj, seed, SALT.zone)), ex);
}

export interface PlanItem {
  key: string;
  x: number;
  y: number;
}
export interface PlanRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface PlanPad extends PlanRect {
  style: string;
}
export interface PlanWall extends PlanRect {
  kind: 'wall' | 'glass';
}
export interface PlanDoor {
  x: number;
  y: number;
  /** dışarı bakan yön (kaynaktan çıkan grup bu yöne yürür) */
  dir: Dir;
  /** kaynak türü: bölge adı (meeting, kitchen, exec…) ya da veride verilen (elevator, wc, stair) */
  kind: string;
  /** duvardaki kapı boşluğu mu (eşik çizilir), yoksa açık alanda işaretli nokta mı */
  room: boolean;
}
export interface BlockPlan {
  bi: number;
  bj: number;
  zone: ZoneId;
  variant: string;
  mirror: boolean;
  floor: FloorStyle;
  /** blok sınırı (koridor dahil) ve oda alanı, dünya koordinatı */
  block: PlanRect;
  room: PlanRect;
  items: PlanItem[];
  pads: PlanPad[];
  walls: PlanWall[];
  doors: PlanDoor[];
}

const MIRROR_DIR: Record<Dir, Dir> = { n: 'n', s: 's', e: 'w', w: 'e' };

/** Bir varyantı oda içi koordinatta açar (gruplar, aynalama, oda duvarları + kapı boşlukları). */
export function expandVariant(v: RawVariant, mirror: boolean) {
  const R = ROOM,
    fx = (x: number) => (mirror ? R - x : x),
    fr = <T extends PlanRect>(r: T): T => (mirror ? { ...r, x: R - r.x - r.w } : { ...r });
  const items: PlanItem[] = [];
  for (const [key, x, y] of v.items ?? []) {
    if (key.startsWith('@')) {
      for (const [k2, dx, dy] of FLOOR.groups[key.slice(1)] ?? [])
        items.push({ key: k2, x: fx(x + dx), y: y + dy });
    } else items.push({ key, x: fx(x), y });
  }
  const pads = (v.pads ?? []).map((p) => fr({ x: p.x, y: p.y, w: p.w, h: p.h, style: p.style }));
  const walls: PlanWall[] = [];
  const doors: PlanDoor[] = (v.doors ?? []).map(([x, y, dir, kind]) => ({
    x: fx(x),
    y,
    dir: mirror ? MIRROR_DIR[dir] : dir,
    kind,
    room: false,
  }));
  const zoneKind = v.id.split('-')[0];
  for (const rm of v.rooms ?? []) {
    const kind = rm.wall === 'glass' ? 'glass' : 'wall',
      t = FLOOR.walls[kind].t;
    const r = fr({ x: rm.x, y: rm.y, w: rm.w, h: rm.h });
    const specs = (rm.doors ?? []).map((d) => ({
      ...d,
      side: mirror ? MIRROR_DIR[d.side] : d.side,
      at: mirror && (d.side === 'n' || d.side === 's') ? 1 - d.at : d.at,
    }));
    for (const side of ['n', 's', 'w', 'e'] as Dir[]) {
      const horiz = side === 'n' || side === 's',
        len = horiz ? r.w : r.h,
        gaps = specs
          .filter((d) => d.side === side)
          .map((d) => {
            const w = d.w ?? FLOOR.doorW,
              c = Math.round(d.at * len);
            const along = horiz ? r.x + c : r.y + c;
            doors.push({
              x: horiz ? along : side === 'w' ? r.x : r.x + r.w,
              y: horiz ? (side === 'n' ? r.y : r.y + r.h) : along,
              dir: side,
              kind: d.kind ?? zoneKind,
              room: true,
            });
            return [c - w / 2, c + w / 2] as const;
          })
          .sort((a, b) => a[0] - b[0]);
      let s = 0;
      for (const [g0, g1] of [...gaps, [len, len] as const]) {
        if (g0 > s) {
          const a = s,
            l = g0 - s;
          walls.push(
            side === 'n'
              ? { x: r.x + a, y: r.y, w: l, h: t, kind }
              : side === 's'
                ? { x: r.x + a, y: r.y + r.h - t, w: l, h: t, kind }
                : side === 'w'
                  ? { x: r.x, y: r.y + a, w: t, h: l, kind }
                  : { x: r.x + r.w - t, y: r.y + a, w: t, h: l, kind },
          );
        }
        s = Math.max(s, g1);
      }
    }
  }
  return { items, pads, walls, doors };
}

/** Bir bloğun tam planı (dünya koordinatı). */
export function planBlock(bi: number, bj: number, seed: number): BlockPlan {
  seed >>>= 0;
  const zone = zoneAt(bi, bj, seed);
  let v: RawVariant, floor: FloorStyle, mirror: boolean;
  if (zone === LOBBY) {
    v = FLOOR.lobby.variant;
    floor = FLOOR.lobby.floor;
    mirror = false;
  } else {
    const z = FLOOR.zones[zone],
      h = mix(bi, bj, seed, SALT.variant);
    v = z.variants[h % z.variants.length];
    floor = z.floor;
    mirror = ((h >>> 9) & 1) === 1;
  }
  const loc = expandVariant(v, mirror),
    ox = roomX0(bi),
    oy = roomX0(bj),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + ox, y: o.y + oy });
  return {
    bi,
    bj,
    zone,
    variant: v.id,
    mirror,
    floor,
    block: { x: blockX0(bi), y: blockX0(bj), w: BLOCK, h: BLOCK },
    room: { x: ox, y: oy, w: ROOM, h: ROOM },
    items: loc.items.map(mv),
    pads: loc.pads.map(mv),
    walls: loc.walls.map(mv),
    doors: loc.doors.map(mv),
  };
}

/** Eşyanın kapladığı dikdörtgen (sprite merkezli; boy `sizes`'tan, yoksa 16×16). */
export function itemRect(it: PlanItem): PlanRect {
  const [w, h] = FLOOR.sizes[it.key] ?? [16, 16];
  return { x: it.x - w / 2, y: it.y - h / 2, w, h };
}
/** Eşya alanı payı: eşya kutuları + katı zemin parçaları (masa, tezgâh, asansör, raf) / oda alanı. */
export function fillRatio(p: BlockPlan) {
  let a = 0;
  for (const it of p.items) {
    const r = itemRect(it);
    a += r.w * r.h;
  }
  for (const pd of p.pads) if (FLOOR.styles[pd.style]?.solid) a += pd.w * pd.h;
  return a / (p.room.w * p.room.h);
}
const hit = (a: PlanRect, b: PlanRect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Oda içinde hiçbir eşyaya, katı parçaya ya da duvara değmeyen `n`×`n` boş halı var mı (kiting cebi)? */
export function hasPocket(p: BlockPlan, n = FLOOR.pocket) {
  const obs: PlanRect[] = [
    ...p.items.map(itemRect),
    ...p.pads.filter((d) => FLOOR.styles[d.style]?.solid),
    ...p.walls,
  ];
  for (let y = p.room.y; y + n <= p.room.y + p.room.h; y += 8)
    for (let x = p.room.x; x + n <= p.room.x + p.room.w; x += 8) {
      const q = { x, y, w: n, h: n };
      if (!obs.some((o) => hit(o, q))) return true;
    }
  return false;
}

/** Tüm varyantlar (lobi dahil) × ayna: testler ve katalog için. */
export function allVariants(): { zone: ZoneId; v: RawVariant }[] {
  const out = [{ zone: LOBBY, v: FLOOR.lobby.variant }];
  for (const [zone, z] of Object.entries(FLOOR.zones)) for (const v of z.variants) out.push({ zone, v });
  return out;
}

/** Hex "#rrggbb" → sayı (Phaser rengi). */
export const col = (s: string) => parseInt(s.slice(1), 16);
