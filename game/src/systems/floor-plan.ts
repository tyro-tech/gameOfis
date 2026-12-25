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
 * Kapı noktaları (`doors`) veride işaretli; grup doğuşu bunlardan seçer (F6S, `gate-door.ts`).
 */
import RAW from '../data/office-rooms.json';

export type Dir = 'n' | 's' | 'e' | 'w';
type RawItem = [key: string, x: number, y: number];
interface RawDoorSpec {
  side: Dir;
  at: number;
  kind?: string;
  /** kapı ağzı (hücre); yoksa `doorSpan` */
  span?: number;
  /** false → F6S grup doğuşu adayı değil (E6b kaçış kapısı); yoksa aday */
  spawn?: boolean;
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
  /** kısa kod metni (yalnız `paint` haritası, `code` işareti) */
  t?: string;
}
interface RawVariant {
  id: string;
  items?: RawItem[];
  pads?: RawPad[];
  rooms?: RawRoom[];
  /** dolu duvar şeridi (tek hücre kalın dikdörtgen, kapısız) */
  lines?: RawRoom[];
  doors?: [x: number, y: number, dir: Dir, kind: string][];
}
export interface FloorStyle {
  /** döşenen zemin karesi (`office` dokusu, F6N); yoksa `pattern` + a/b kodla */
  tile?: string;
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
  cell: number;
  corridor: FloorStyle;
  sizes: Record<string, [number, number]>;
  /** çok kareli anahtar → kare sayısı (`<anahtar>_0..n-1` döner) */
  anim: Record<string, number>;
  /** monitör ışığı alan anahtar → ışığın merkeze göre y kayması */
  glow: Record<string, number>;
  groups: Record<string, RawItem[]>;
  styles: Record<string, { fill: string; hi: string; line: string; solid: boolean }>;
  /** duvar türü → kapı karesi öneki (`<önek>_h_0` yatay, `_v_0` dikey) */
  walls: Record<string, string>;
  /** E6b oda kapısı ağzı, hücre (yan yana kapı karesi; alan açıklaması veride `_doorSpan`) */
  doorSpan: number;
  /** F6S grup kapısı (`gate-door.ts`; alan açıklamaları veride `_doorSpawn`) */
  doorSpawn: {
    snap: number;
    pad: number;
    lat: number;
    keep: number;
    depth: number;
    open: [number, number];
  };
  /** E6 duvar çarpışması (`walls.ts`; alan açıklamaları veride `_collide`) */
  collide: {
    player: number;
    /** T5: çarpışmanın kapalı olduğu run modları (`ModeId`; Hikâye, eğitim) */
    off: string[];
    kinds: string[];
    foot: number;
    hw: number;
    hh: number;
    nudge: number;
    step: number;
    cache: number;
  };
  /** kapı türü → uyarı ikonu (`office` dokusunda `zone_<ikon>_0`); listede olmayan ikon vermez */
  doorIcon: Record<string, string>;
  lobby: { floor: FloorStyle; variant: RawVariant };
  rare: Record<'kitchen' | 'server', { chance: number; shift: number }>;
  zones: Record<string, RawZone>;
  /** harita profilleri (`modes.json wallRules.<profil>.map`); yoksa `zones` (classic) */
  maps: Record<string, RawMap>;
}
/** Mod başına kat planı (modern plaza katı, 2026-12-18): kendi bölge seti + omurga + katı eşya listesi. */
interface RawMap {
  /** `bi mod every = 0` blok sütunu hep `zone` (lobi merkezde kalır) */
  spine?: { every: number; zone: string };
  /** her tohumda aynı tip olan blok (Toplantı Katı: lobinin altı salon, ilk ekranda görünsün); varyantı yine tohumdan */
  near?: { at: [bi: number, bj: number]; zone: string };
  /** oyuncu ve düşmana katı eşya anahtarları (mermi geçer) */
  solid: string[];
  /** süs (2026-12-20): bu eşyalar soluk/koyu çizilir, gölgesiz; içinden geçilir, kırılmaz (`decorOf`) */
  decor?: { alpha: number; tint: string; keys: string[] };
  /** engel yoğunluğu kapısı: telefon ekranı başına katı engel alanı payı tavanı */
  obstacle: { areaMax: number; gapMin: number };
  /** haritanın lobi zemini (yoksa üst düzey `lobby.floor`) */
  lobby?: { floor: FloorStyle; variant?: RawVariant };
  /** haritanın koridor zemini (yoksa üst düzey `corridor`) */
  corridor?: FloorStyle;
  /** blok zemini varyant başına tek resim: çizim kaydı adı (`art/venue-paint.ts`); yoksa desen/döşeme + `pads` */
  paint?: string;
  /** duvar türü → kapı karesi öneki; yoksa ortak `walls` (Otopark: metal kapı) */
  walls?: Record<string, string>;
  /** çok hücreli kapı ağzında her hücre ayrı kanat: ilk hücre `<önek>_h_a_0`, sonraki `_b_0` (Metrobüs: çift kanat) */
  leaves?: boolean;
  /** duvar türü → duvar karesi öneki; kareleri çizili değilse duvarı `shell` eşyası çizer (Metrobüs: araç gövdesi) */
  skin?: Record<string, string>;
  /** oda duvarının üstünü kaplayan tek parça gövde: çarpışması yok (duvar hücreleri taşır), süs gibi solmaz */
  shell?: string[];
  /** lobi tabelası karesi (`office` dokusu); yoksa Kartal Yuvası levhası + yazısı */
  sign?: string;
  /** mekân kartının küçük resmi (`ui/venue-thumb.ts`): varyant ve kesitin ortası (oda koordinatı) */
  pic?: { at: string; x: number; y: number };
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
const SALT = { zone: 11, variant: 23, kitchen: 37, server: 41, shift: 53, code: 67 } as const;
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
/** harita profili (`maps.<id>`); bilinmeyen ya da yok → null (classic: `zones`, bugünkü kat) */
export const mapOf = (map?: string | null): RawMap | null => (map && FLOOR.maps?.[map]) || null;
/**
 * Süs eşyası çizimi (yalnız haritanın `decor` listesi, katı olmayan): alpha + tint çarpımı, gölge yok. Haritasız
 * (classic) ya da listede yoksa null: bugünkü çizim, Hikâye bayt bayt aynı.
 */
export function decorOf(key: string, map?: string | null): { alpha: number; tint: number } | null {
  const d = mapOf(map)?.decor;
  if (!d || !d.keys.includes(key) || mapOf(map)!.solid.includes(key)) return null;
  return { alpha: d.alpha, tint: parseInt(d.tint.slice(1), 16) };
}
/** koridor zemini: haritanınki, yoksa classic `corridor` (Hikâye bayt bayt aynı) */
export const corridorOf = (map?: string | null): FloorStyle => mapOf(map)?.corridor ?? FLOOR.corridor;
/** lobi zemini: haritanınki, yoksa classic `lobby.floor` */
export const lobbyFloorOf = (map?: string | null): FloorStyle =>
  mapOf(map)?.lobby?.floor ?? FLOOR.lobby.floor;
/** haritanın lobi yerleşimi (yoksa üst düzey `lobby.variant`) */
export const lobbyVariantOf = (map?: string | null): RawVariant =>
  mapOf(map)?.lobby?.variant ?? FLOOR.lobby.variant;
const MAP_POOL = new Map<string, [ZoneId, number][]>();
function poolOf(map?: string | null): [ZoneId, number][] {
  const m = mapOf(map);
  if (!m) return POOL;
  let p = MAP_POOL.get(map!);
  if (!p) {
    p = Object.entries(m.zones)
      .filter(([, z]) => z.weight > 0)
      .map(([id, z]) => [id, z.weight]);
    MAP_POOL.set(map!, p);
  }
  return p;
}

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

function pickWeighted(r: number, exclude: Set<ZoneId>, map?: string | null): ZoneId {
  const pool = poolOf(map).filter(([id]) => !exclude.has(id));
  const tot = pool.reduce((s, [, w]) => s + w, 0);
  let x = r * tot;
  for (const [id, w] of pool) if ((x -= w) < 0) return id;
  return pool[pool.length - 1][0];
}

/** Komşuya bakmadan belirlenen tip: lobi, seyrek kafes ya da (çift bloklarda) ağırlıklı seçim. */
function baseZone(bi: number, bj: number, seed: number, map?: string | null): ZoneId | null {
  if (bi === 0 && bj === 0) return LOBBY;
  const m = mapOf(map),
    nr = m?.near,
    away = nr ? Math.abs(bi - nr.at[0]) + Math.abs(bj - nr.at[1]) : -1;
  if (away === 0) return nr!.zone;
  if (m) {
    if (m.spine && mod(bi, m.spine.every) === 0) return m.spine.zone; // omurga: seyrek kafes yok
  } else for (const k of RARE) if (rareAt(k, bi, bj, seed)) return k;
  if (mod(bi + bj, 2) === 0)
    return pickWeighted(unit(mix(bi, bj, seed, SALT.zone)), new Set(away === 1 ? [nr!.zone] : []), map);
  return null;
}

/** Bloğun bölge tipi (deterministik; tek bloklar 4 komşunun tipini dışlar → aynı tip yan yana gelmez). */
export function zoneAt(bi: number, bj: number, seed: number, map?: string | null): ZoneId {
  const z = baseZone(bi, bj, seed, map);
  if (z) return z;
  const ex = new Set<ZoneId>();
  for (const [di, dj] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const n = baseZone(bi + di, bj + dj, seed, map);
    if (n) ex.add(n);
  }
  return pickWeighted(unit(mix(bi, bj, seed, SALT.zone)), ex, map);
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
  t?: string;
}
/** Duvar ızgarası hücresi (16×16, sol üst); `key` kare adı (`wall_es_0`, `glassdoor_h_0`…). */
export interface PlanWall extends PlanRect {
  kind: string;
  key: string;
  door: boolean;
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
  /** kapı ağzı, hücre (oda kapısı ≥ 1, nokta ağzın ortası; işaretli kaynakta 0) */
  span: number;
  /** F6S grup doğuşu adayı mı (`doorsNear`); E6b kaçış kapıları değil (doğuş dengesi E6 öncesiyle aynı kalsın) */
  spawn: boolean;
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
  /** duvarlı odaların dış dikdörtgeni (duvar dahil; E6b çıkış testleri) */
  rooms: PlanRect[];
}

const MIRROR_DIR: Record<Dir, Dir> = { n: 'n', s: 's', e: 'w', w: 'e' };

/**
 * Bir varyantı oda içi koordinatta açar (gruplar, aynalama, oda duvarları + kapı boşlukları). `map` yalnız duvar
 * ve kapı karesinin adını etkiler (`maps.<id>.walls`, `leaves`, `skin`).
 */
export function expandVariant(v: RawVariant, mirror: boolean, map?: string | null) {
  const R = ROOM,
    fx = (x: number) => (mirror ? R - x : x),
    fr = <T extends PlanRect>(r: T): T => (mirror ? { ...r, x: R - r.x - r.w } : { ...r });
  const items: PlanItem[] = [];
  const walls: PlanWall[] = [],
    doorArt = mapOf(map)?.walls ?? FLOOR.walls,
    skin = mapOf(map)?.skin,
    leaves = !!mapOf(map)?.leaves;
  const rooms: PlanRect[] = (v.rooms ?? []).map((r) => fr({ x: r.x, y: r.y, w: r.w, h: r.h }));
  for (const [key, x, y] of v.items ?? []) {
    if (key.startsWith('@')) {
      for (const [k2, dx, dy] of FLOOR.groups[key.slice(1)] ?? [])
        items.push({ key: k2, x: fx(x + dx), y: y + dy });
    } else items.push({ key, x: fx(x), y });
  }
  const pads: PlanPad[] = (v.pads ?? []).map((p) =>
    fr({ x: p.x, y: p.y, w: p.w, h: p.h, style: p.style, ...(p.t ? { t: p.t } : {}) }),
  );
  const doors: PlanDoor[] = (v.doors ?? []).map(([x, y, dir, kind]) => ({
    x: fx(x),
    y,
    dir: mirror ? MIRROR_DIR[dir] : dir,
    kind,
    room: false,
    span: 0,
    spawn: true,
  }));
  const zoneKind = v.id.split('-')[0],
    C = FLOOR.cell,
    cells = new Map<string, { gx: number; gy: number; kind: string; door: string }>(),
    // `door`: '' ya da kapı karesinin eki (`h`, `v`; kanatlı haritada `v_a`, `v_b`)
    put = (gx: number, gy: number, kind: string, door = '') => {
      const id = `${gx},${gy}`,
        old = cells.get(id);
      if (!old || door) cells.set(id, { gx, gy, kind, door: door || (old?.door ?? '') });
    },
    clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
  // odalar ve şeritler 16'lık ızgarada: dikdörtgenin çevre hücreleri duvar, kapı çevrede bir hücre
  for (const [rm, solid] of [
    ...(v.rooms ?? []).map((r) => [r, false] as const),
    ...(v.lines ?? []).map((r) => [r, true] as const),
  ]) {
    const kind = rm.wall,
      r = fr({ x: rm.x, y: rm.y, w: rm.w, h: rm.h }),
      x0 = Math.round(r.x / C),
      y0 = Math.round(r.y / C),
      x1 = Math.round((r.x + r.w) / C) - 1,
      y1 = Math.round((r.y + r.h) / C) - 1;
    for (let gx = x0; gx <= x1; gx++)
      for (let gy = y0; gy <= y1; gy++)
        if (solid || gx === x0 || gx === x1 || gy === y0 || gy === y1) put(gx, gy, kind);
    for (const d0 of rm.doors ?? []) {
      // ağız aynasız odada hesaplanır, sonra hücreleri aynalanır (ayna simetrik kalsın, yuvarlama kaymasın)
      const horiz = d0.side === 'n' || d0.side === 's',
        lo = horiz ? Math.round(rm.x / C) : y0,
        hi = horiz ? Math.round((rm.x + rm.w) / C) - 1 : y1,
        span = Math.max(1, Math.min(Math.round(d0.span ?? FLOOR.doorSpan), hi - lo - 1)),
        c = (horiz ? rm.x + d0.at * rm.w : rm.y + d0.at * rm.h) / C,
        g0 = clamp(span === 1 ? Math.floor(c) : Math.round(c - span / 2), lo + 1, hi - span),
        side = mirror ? MIRROR_DIR[d0.side] : d0.side,
        // aynada yatay ağız x'te döner: [g0, g0 + span) → [N − g0 − span, N − g0)
        a0 = horiz && mirror ? R / C - g0 - span : g0;
      for (let k = 0; k < span; k++) {
        const g = a0 + k;
        put(
          horiz ? g : side === 'w' ? x0 : x1,
          horiz ? (side === 'n' ? y0 : y1) : g,
          kind,
          (horiz ? 'h' : 'v') + (leaves && span > 1 ? (k ? '_b' : '_a') : ''),
        );
      }
      const mid = (a0 + span / 2) * C;
      doors.push({
        x: horiz ? mid : side === 'w' ? x0 * C : x1 * C + C,
        y: horiz ? (side === 'n' ? y0 * C : y1 * C + C) : mid,
        dir: side,
        kind: d0.kind ?? zoneKind,
        room: true,
        span,
        spawn: d0.spawn !== false,
      });
    }
  }
  // kollar: komşu hücre de duvar/kapıysa o yöne kol (n e s w sırası), kare `<tür>_<kollar>_0`
  for (const c of cells.values()) {
    const arms = (['n', 'e', 's', 'w'] as const)
      .filter((d) =>
        cells.has(
          `${c.gx + (d === 'e' ? 1 : d === 'w' ? -1 : 0)},${c.gy + (d === 's' ? 1 : d === 'n' ? -1 : 0)}`,
        ),
      )
      .join('');
    const key = c.door
      ? `${doorArt[c.kind] ?? 'door'}_${c.door}_0`
      : `${skin?.[c.kind] ?? c.kind}_${arms || 'ew'}_0`;
    walls.push({ x: c.gx * C, y: c.gy * C, w: C, h: C, kind: c.kind, key, door: !!c.door });
  }
  walls.sort((a, b) => a.y - b.y || a.x - b.x);
  return { items, pads, walls, doors, rooms };
}

const CODE_N = 6;
/**
 * Blok kodu (`C4`; `spot` işareti): harf sütundan, rakam satırdan, kayma tohumdan. Komşu bloklarda ve her 6×6 blokluk
 * pencerede tekrar etmez; aynı tohumda aynı yer aynı kod.
 */
export function blockCode(bi: number, bj: number, seed: number): string {
  const h = mix(0, 0, seed >>> 0, SALT.code);
  return 'ABCDEF'[mod(bi + (h & 255), CODE_N)] + (1 + mod(bj + ((h >>> 8) & 255), CODE_N));
}

/** Bir bloğun tam planı (dünya koordinatı). `map`: harita profili (`maps.<id>`), yoksa classic (bugünkü kat). */
export function planBlock(bi: number, bj: number, seed: number, map?: string | null): BlockPlan {
  seed >>>= 0;
  const zone = zoneAt(bi, bj, seed, map);
  let v: RawVariant, floor: FloorStyle, mirror: boolean;
  if (zone === LOBBY) {
    v = lobbyVariantOf(map);
    floor = lobbyFloorOf(map);
    mirror = false;
  } else {
    const z = (mapOf(map)?.zones ?? FLOOR.zones)[zone],
      h = mix(bi, bj, seed, SALT.variant);
    v = z.variants[h % z.variants.length];
    floor = z.floor;
    mirror = ((h >>> 9) & 1) === 1;
  }
  const loc = expandVariant(v, mirror, map),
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
    pads: loc.pads.map((p) => mv(p.style === 'spot' ? { ...p, t: blockCode(bi, bj, seed) } : p)),
    walls: loc.walls.map(mv),
    doors: loc.doors.map(mv),
    rooms: loc.rooms.map(mv),
  };
}

const EPS_D = 1e-6;
/**
 * Kapı noktasının duvar hücreleri (F6S açık kapı karesi; E6b geniş ağız): oda kapısı noktası ağzın dış kenar ortası;
 * ağız boyunca (span hücre) noktanın hizasındaki kapı hücreleri, sırayla. İşaretli kaynakta (duvarsız), planda
 * olmayan noktada ya da bozuk girdide boş.
 */
export function doorCells(p: BlockPlan, x: number, y: number): PlanWall[] {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
  const d = p.doors.find((d) => d.room && d.x === x && d.y === y);
  if (!d) return [];
  const half = (d.span * FLOOR.cell) / 2,
    horiz = d.dir === 'n' || d.dir === 's';
  return p.walls.filter((w) =>
    !w.door
      ? false
      : horiz
        ? y >= w.y && y <= w.y + w.h && w.x >= x - half - EPS_D && w.x + w.w <= x + half + EPS_D
        : x >= w.x && x <= w.x + w.w && w.y >= y - half - EPS_D && w.y + w.h <= y + half + EPS_D,
  );
}

/** Açık kapı karesi adı (`door_h_0` → `door_h_1`). */
export const openKey = (key: string) => key.replace(/_0$/, '_1');
/** Kapalı (kilitli) kapı karesi adı (`mt_door_h_0` → `mt_door_h_2`); yalnız kapı kuralı olan mekânda çizilir. */
export const shutKey = (key: string) => key.replace(/_0$/, '_2');

/** Kapı türünün uyarı ikonu (`zone_<ikon>_0`), yoksa undefined (uyarı grubun tipinin ikonuna düşer). */
export const doorIcon = (kind: string): string | undefined => FLOOR.doorIcon[kind];

const planCache = new Map<string, BlockPlan>();
/** Bellekli `planBlock` (kapı araması her karede çağrılabilir; en çok 64 blok tutar). Dönen plan ortaktır, değiştirilmez. */
export function planCached(bi: number, bj: number, seed: number, map?: string | null) {
  const id = `${seed}:${map ?? ''}:${bi},${bj}`;
  let p = planCache.get(id);
  if (!p) {
    if (planCache.size >= 64) planCache.delete(planCache.keys().next().value!);
    planCache.set(id, (p = planBlock(bi, bj, seed, map)));
  }
  return p;
}

/**
 * (x, y)'ye `maxD` içindeki grup doğuşu kapıları (dünya; oda kapısı ve işaretli kaynak, `spawn` olanlar; E6b kaçış
 * kapıları aday değil). Saf, tohumlu; bozuk girdi boş.
 */
export function doorsNear(x: number, y: number, seed: number, maxD: number, map?: string | null): PlanDoor[] {
  const out: PlanDoor[] = [];
  if (!Number.isFinite(x) || !Number.isFinite(y) || !(maxD > 0)) return out;
  const m2 = maxD * maxD;
  for (let i = blockOf(x - maxD); i <= blockOf(x + maxD); i++)
    for (let j = blockOf(y - maxD); j <= blockOf(y + maxD); j++)
      for (const d of planCached(i, j, seed, map).doors)
        if (d.spawn && (d.x - x) ** 2 + (d.y - y) ** 2 <= m2) out.push(d);
  return out;
}

/** (x, y)'ye `maxD` içindeki en yakın kapı (dünya; oda kapısı ve işaretli kaynak), yoksa null. Saf, tohumlu. */
export function nearestDoor(
  x: number,
  y: number,
  seed: number,
  maxD: number,
  map?: string | null,
): PlanDoor | null {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !(maxD > 0)) return null;
  let best: PlanDoor | null = null,
    bd = maxD * maxD;
  for (let i = blockOf(x - maxD); i <= blockOf(x + maxD); i++)
    for (let j = blockOf(y - maxD); j <= blockOf(y + maxD); j++)
      for (const d of planCached(i, j, seed, map).doors) {
        const dd = (d.x - x) ** 2 + (d.y - y) ** 2;
        if (dd <= bd) {
          bd = dd;
          best = d;
        }
      }
  return best;
}

/** Eşyanın kapladığı dikdörtgen (sprite merkezli; boy `sizes`'tan, yoksa 16×16). */
/** (x, y)'yi içine alan duvarlı oda (duvar dahil dış kutu) ve bloğun planı; oda dışında null. */
export function roomAt(
  x: number,
  y: number,
  seed: number,
  map?: string | null,
): { plan: BlockPlan; room: PlanRect } | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const plan = planCached(blockOf(x), blockOf(y), seed, map),
    room = plan.rooms.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  return room ? { plan, room } : null;
}

/** Dünya dikdörtgenine değen oda kapısı hücreleri (kapı uyarısı çizimi). */
export function doorCellsIn(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: number,
  map?: string | null,
): PlanWall[] {
  const out: PlanWall[] = [];
  if (![x0, y0, x1, y1].every(Number.isFinite)) return out;
  for (let i = blockOf(x0); i <= blockOf(x1); i++)
    for (let j = blockOf(y0); j <= blockOf(y1); j++)
      for (const w of planCached(i, j, seed, map).walls)
        if (w.door && w.x < x1 && w.x + w.w > x0 && w.y < y1 && w.y + w.h > y0) out.push(w);
  return out;
}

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

/** Tüm varyantlar (lobi dahil) × ayna: testler ve katalog için. `map`: o haritanın varyantları (lobi dahil). */
export function allVariants(map?: string | null): { zone: ZoneId; v: RawVariant }[] {
  const out = [{ zone: LOBBY, v: lobbyVariantOf(map) }];
  for (const [zone, z] of Object.entries(mapOf(map)?.zones ?? FLOOR.zones))
    for (const v of z.variants) out.push({ zone, v });
  return out;
}

/** Katı eşya kutuları (harita `solid` listesi; classic'te yok: mobilya çarpışmasız). Dünya koordinatı. */
export function solidItems(p: BlockPlan, map?: string | null): PlanRect[] {
  const m = mapOf(map);
  if (!m) return [];
  const set = new Set(m.solid);
  return p.items.filter((it) => set.has(it.key)).map(itemRect);
}

/** Hex "#rrggbb" → sayı (Phaser rengi). */
export const col = (s: string) => parseInt(s.slice(1), 16);
