/**
 * Grup kapısı (F6S, Cenk 2026-12-11 "Evet, kapıdan"): F6L grubu kat planındaki gerçek kapıdan çıkar. Saf modül
 * (Phaser yok, rastgelelik çağırandan `u` olarak gelir); Vitest `waves.test.ts`.
 *
 * - Seçim (`pickDoor`): sanal doğuş noktası V = oyuncu + kapı açısı × doğuş halkası (`spawnDist`, eski grup noktası).
 *   V'ye `snap` içindeki kat kapılarından (oda kapısı ve işaretli kaynak) YALNIZ uygun olanlar aday. Uygun = kapı
 *   oyuncuya en az eski halka uzaklığı + `pad` (eski asgari mesafe kuralı; halka her cihazda ekran dışı, pad üyelerin
 *   kapı çevresindeki dağılımını da dışarıda tutar; ekrandaki kapı hiç aday olmaz). Puan = halkadan dışa fazlalık +
 *   `lat` × yandan sapma (yay boyu): halkaya en yakın kapı önde (grup eski uzaklığa yakın doğar), yön ikinci.
 *   Uygun kapı yoksa null: grup eski halkadan doğar.
 * - Yapışma: pencerenin kapısı halkanın dışında kaldıkça (pad'siz: sınırdaki kapı her adımda düşmesin) ve V'den
 *   `keep` içinde kaldıkça aynı kalır (rozet titremesin, rozetin
 *   gösterdiği kapı = grubun çıktığı kapı; seçim simülasyonda, `WaveDirector.aim`).
 * - Doğuş (`atDoor`): merkez kapının hemen ardı (odanın içi ya da işaretli kaynağın arkası, `depth`); biçim
 *   (pack yumak, stream sıra, spread cephe) halkadaki dünya genişliğinde, kapı açısında. Üyeler pencere boyunca
 *   aralıklı dökülür (`waves.ts` akışı). `clampOut` son güvence: hiçbir üye halkanın içinde doğmaz.
 */
import { FLOOR, doorIcon, doorsNear, type Dir } from './floor-plan';
import { spawnDist } from './spawn-ring';
import type { GateDoor } from './waves';

/** oyuncu merkezli görüş kutusu (dünya birimi; `GameScene.view`, kamera ofsetinden bağımsız) */
export interface Eye {
  x: number;
  y: number;
  w: number;
  h: number;
  /** doğuş halkası dikeyde de kutu kenarı (mod kamerası `ring: "edge"`; `spawnDist` 4. argümanı) */
  edge?: boolean;
}

export type DoorSpawn = (typeof FLOOR)['doorSpawn'];
export const DOOR_SPAWN: DoorSpawn = FLOOR.doorSpawn;

const OUT: Record<Dir, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
/** altın oran adımı (yelpazede üyeler peş peşe gelse de aralıklı dizilir) */
const PHI = 0.6180339887;
const DEG = Math.PI / 180,
  TAU = Math.PI * 2;

const finite = (e: Eye | null | undefined): e is Eye =>
  !!e && [e.x, e.y, e.w, e.h].every(Number.isFinite) && e.w > 0 && e.h > 0;

/** Nokta oyuncuya eski halka uzaklığı + `pad`'den yakın değil mi (halka ekran dışı; PC'de kutu + kenar payı). */
export function clearOf(eye: Eye, x: number, y: number, pad = 0): boolean {
  const dx = x - eye.x,
    dy = y - eye.y;
  return Math.hypot(dx, dy) >= spawnDist(eye.w, eye.h, Math.atan2(dy, dx), eye.edge) + pad;
}

/** Görüş kutusunun içinde mi (oyuncu merkezli; `m` pay). */
export const inView = (eye: Eye, x: number, y: number, m = 0) =>
  Math.abs(x - eye.x) < eye.w / 2 + m && Math.abs(y - eye.y) < eye.h / 2 + m;

/** Sanal doğuş noktası: oyuncudan kapı açısında doğuş halkası (eski grup noktası, `spawnGate` ile aynı). */
export function ringPoint(eye: Eye, a: number) {
  const R = spawnDist(eye.w, eye.h, a, eye.edge);
  return { x: eye.x + Math.cos(a) * R, y: eye.y + Math.sin(a) * R };
}

/**
 * Kapı açısı `a` için grup kapısı; `prev` pencerenin şimdiki kapısı (uygun ve yakın kaldıkça aynı nesne döner).
 * Yoksa null (eski halka). Bozuk girdi (NaN, görüş yok) null.
 */
export function pickDoor(
  a: number,
  eye: Eye | null | undefined,
  seed: number,
  prev: GateDoor | null = null,
  C: DoorSpawn = DOOR_SPAWN,
  map: string | null = null,
): GateDoor | null {
  if (!finite(eye) || !Number.isFinite(a)) return null;
  const V = ringPoint(eye, a);
  if (prev && clearOf(eye, prev.x, prev.y) && Math.hypot(prev.x - V.x, prev.y - V.y) <= C.keep) return prev;
  const RV = Math.hypot(V.x - eye.x, V.y - eye.y);
  let best: GateDoor | null = null,
    bd = Infinity;
  for (const d of doorsNear(V.x, V.y, seed, C.snap, map)) {
    const dx = d.x - eye.x,
      dy = d.y - eye.y,
      th = Math.atan2(dy, dx),
      out = Math.hypot(dx, dy) - spawnDist(eye.w, eye.h, th, eye.edge);
    if (out < C.pad) continue;
    let dth = Math.abs(th - a) % TAU;
    if (dth > Math.PI) dth = TAU - dth;
    const sc = out + C.lat * RV * dth;
    if (sc < bd) {
      bd = sc;
      best = { x: d.x, y: d.y, zone: doorIcon(d.kind), dir: d.dir, room: d.room };
    }
  }
  if (best && prev && best.x === prev.x && best.y === prev.y) return prev;
  return best;
}

/**
 * Pencerenin `k`'ıncı üyesinin doğuş noktası. Merkez kapının ardı (`depth`, odanın içi / kaynağın arkası); dağılım
 * eski halkayla aynı dünya genişliğinde: oyuncu merkezli, kapı açısında `F.arc` yayı, kapı uzaklığı + `u2` × `F.r`
 * derinlik (pack yumak, stream sıra, spread aralıklı cephe). Halkadakinden dar küme AoE'de toplu ölüp terfiyi
 * sıkıştırır (G1 dersi; F6S ilk sürümde `floorPm`, `gapNoonMin` kırmızı), bu yüzden genişlik halkanınki. `u1`, `u2`
 * ∈ [0, 1) çağıranın tohumlu akışından (halkayla aynı iki çekiliş), `wi` pencerenin sırası (spread başlangıç kayması).
 */
export function atDoor(
  d: GateDoor,
  form: string,
  k: number,
  u1: number,
  u2: number,
  F: { arc: number; r: number },
  p: { x: number; y: number },
  wi = 0,
  C: DoorSpawn = DOOR_SPAWN,
) {
  const [ox, oy] = OUT[d.dir ?? 'n'],
    bx = d.x - ox * C.depth,
    by = d.y - oy * C.depth,
    b = Math.atan2(by - p.y, bx - p.x),
    arc = F.arc * DEG,
    a =
      form === 'spread'
        ? b + (2 * ((k * PHI + wi * 0.37) % 1) - 1) * arc + (u1 - 0.5) * 0.15 * arc
        : b + (u1 * 2 - 1) * arc,
    R = Math.hypot(bx - p.x, by - p.y) + u2 * F.r;
  return { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R };
}

/** Son güvence (eski asgari mesafe kuralı): nokta halkanın içindeyse oyuncudan dışa, halkaya itilir. */
export function clampOut(eye: Eye, p: { x: number; y: number }) {
  const dx = p.x - eye.x,
    dy = p.y - eye.y,
    a = Math.atan2(dy, dx),
    R = spawnDist(eye.w, eye.h, a, eye.edge);
  if (Math.hypot(dx, dy) >= R) return p;
  return { x: eye.x + Math.cos(a) * R, y: eye.y + Math.sin(a) * R };
}
