/**
 * T8b boss saldırı görselleri (YALNIZ GÖRSEL; tele süresi, hasar, isabet kutusu, zamanlama `boss-attacks.json` +
 * `bosses.ts`'te, değişmez): PixelLab dalga 2 şeritleri (`art/pxfx.ts`, rötuş `tools/pxfx-boss-prep.mjs`).
 *
 * - Uyarı şeritleri uyarı süresince oynar: kare = tele ilerlemesi `u` × kare sayısı (`tellIdx`), fps'ten bağımsız;
 *   uyarı 600 ms da olsa 900 ms da olsa son kare vuruş anına denk gelir.
 * - Ölçek tam sayı: dünya parçaları ×1 (karakter sprite'larıyla aynı), boss'a bağlı parçalar (`boss: true`)
 *   boss sprite'ının ölçeğinde (`fxUp`; `fxUp × zoom` tam sayı). Yumuşatma yok (pixelArt).
 * - Anlık havuz: `begin` → `add`… → `end` (sahne başına WeakMap; kullanılmayan gizlenir, restart'ta yeniden kurulur).
 *   Döndürme yalnız Bedo halkası (mermi açıları boss'la döner); dönen görüntü yuvarlanmaz (main.ts kuralı).
 *
 * Saf kısım Phaser'sız, Vitest `boss-tell-art.test.ts`.
 */
import type Phaser from 'phaser';
import { PXFX_TEX, flipOx, pxDef, pxFrame, pxOrigin, type PxfxName } from '../art/pxfx';
import { TAU } from './boss-attacks';

/** zemin uyarıları: zemin Graphics'inin (−8e5) ve zemin görüntülerinin (−8e5+1) hemen üstü, düşmanların altı */
export const TELL_GROUND_D = -8e5 + 2;

/** Tele ilerlemesi `u` (0 → 1) için tek seferlik şeridin karesi (son karede kalır; NaN/negatif → 0). */
export function tellIdx(px: PxfxName, u: number): number {
  const n = pxDef(px).frames;
  return Number.isFinite(u) && u > 0 ? Math.min(n - 1, Math.floor(u * n)) : 0;
}

const LEAD: Partial<Record<string, PxfxName>> = {
  kuyruk: 'lead_tell_kuyruk', // zemin halkası da altın: kesikler beyaz (zayıf yan 1)
  can: 'lead_tell_can',
  bedo: 'lead_tell_bedo',
  gm: 'lead_tell_gm',
  m55: 'lead_tell_m55',
};
/** Boss lider (maiyet toplanıyor) uyarısı: boss renginde; bilinmeyen boss ortak sarı. */
export const leadTellOf = (type: string): PxfxName => LEAD[type] ?? 'lead_tell';

/** Çağırma yarığı: Bedo botları camgöbeği, Son Dakika davetleri turuncu, GM yalakaları (ve diğerleri) altın. */
export const summonMarkOf = (type: string): PxfxName =>
  type === 'bedo' ? 'summon_mark_cyan' : type === 'm55' ? 'summon_mark_orange' : 'summon_mark_gold';

/** Mermi halkası uyarısı (Bedo prompt halkası, GM zarf halkası); başka boss'ta yok (eski noktalara düşer). */
export const ringTellOf = (type: string): PxfxName | null =>
  type === 'bedo' ? 'bedo_ring_tell' : type === 'gm' ? 'gm_ring_tell' : null;

/** Gecikmeli alan uyarısı + vuruşu (zone): Hayro porsiyonu, Son Dakika işi. Bilinmeyen alan → null (eski elips). */
export function zoneArt(type: string, id: string): { tell: PxfxName; hit: PxfxName; ground: boolean } | null {
  if (type === 'kuyruk' && id === 'portion')
    return { tell: 'kuyruk_portion_tell', hit: 'kuyruk_portion_hit', ground: false };
  if (type === 'm55' && id === 'rush') return { tell: 'm55_rush_tell', hit: 'm55_rush_hit', ground: true };
  return null;
}

/** 8 yön karesi (0 = doğu, saat yönünde 45°; ekran y'si aşağı): en yakın yön. NaN → 0. */
export function dirFrame(ux: number, uy: number): number {
  const a = Math.atan2(uy, ux);
  if (!Number.isFinite(a)) return 0;
  return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
}

/**
 * Atılma şeridindeki okların şerit başından uzaklıkları: `gap` aralıkla, tele boyunca uca doğru kayar (`u` 0 → 1
 * iki aralık yol), şerit uzunluğu `L` içinde. Boş/NaN → [].
 */
export function laneArrows(L: number, u: number, gap = 12): number[] {
  if (!(L > 0) || !(gap > 0)) return [];
  const off = (((Number.isFinite(u) ? u : 0) * 2 * gap) % gap) + gap / 2,
    out: number[] = [];
  for (let d = off; d <= L - gap / 2; d += gap) out.push(d);
  return out;
}

/** Çan bandı karesi: ilk %60 seyrek dama (0–3), son %40 sık dama (4–7), kendi döngüsü 12 fps; vuruştan sonra sık. */
export function bandFrame(t: number, u: number, hit = false): number {
  const k = Math.floor((Number.isFinite(t) && t > 0 ? t : 0) * pxDef('can_band_tell').fps) % 4;
  return (hit || u >= 0.6 ? 4 : 0) + k;
}
/** Vuruştan sonra bant sütununun sık dama olarak kalma süresi (sn): iki kare (manifest), sonra yalnız isabet şeridi. */
export const BAND_AFTER = 2 / pxDef('can_band_tell').fps;

/** Bandı görüş yüksekliğince döşeyen karoların üst y'leri (dünyaya sabit ızgara: oklar karo içinde kayar). */
export function bandTiles(top: number, h: number, th = pxDef('can_band_tell').h): number[] {
  if (!Number.isFinite(top) || !(h > 0) || !(th > 0)) return [];
  const out: number[] = [];
  for (let y = Math.floor(top / th) * th; y < top + h; y += th) out.push(y);
  return out;
}

/**
 * Boss sprite karesindeki (px, py) pikselinin dünya konumu (piksel ortası): Phaser `flipX` görüntüyü çizim orijini
 * etrafında aynalar (GmTellArt ile aynı kural). `dox/doy` = displayOrigin (piksel), `sc` mutlak ölçek.
 */
export function spritePoint(
  x: number,
  y: number,
  dox: number,
  doy: number,
  sc: number,
  flip: boolean,
  px: number,
  py: number,
): [number, number] {
  return [x + (flip ? -1 : 1) * (px + 0.5 - dox) * sc, y + (py + 0.5 - doy) * sc];
}
/** Performans Müdürü kırmızı kaleminin ucu (`can_0` karesinde, manifest ~(45, 3)). */
export const CAN_PEN = { x: 45, y: 3 } as const;

/** Halka şeridinin dönüşü: şeritte düğüm 0 doğuda, açılar `ringAngles(count, phase)` ile aynı (kalan = phase mod adım). */
export function ringRot(phase: number, count: number): number {
  if (!Number.isFinite(phase) || !(count > 0)) return 0;
  const st = TAU / count;
  return ((phase % st) + st) % st;
}

/** Nişan çizgisinin kesikleri: [başlangıç, bitiş] uzaklıkları; `u` ilerledikçe dışa doğru dolar (4 dolu / 3 boş). */
export function aimDashes(len: number, u: number, on = 4, off = 3): [number, number][] {
  if (!(len > 0)) return [];
  const reach = len * Math.min(1, Math.max(0.25, Number.isFinite(u) ? u : 0)),
    out: [number, number][] = [];
  for (let d = 4; d < reach; d += on + off) out.push([d, Math.min(reach, d + on)]);
  return out;
}

// ---------- havuz (Phaser) ----------

interface Pool {
  imgs: Phaser.GameObjects.Image[];
  n: number;
}
const POOLS = new WeakMap<Phaser.Scene, Pool>();
/** bir karede en çok (band karoları + okular + işaretler); fazlası sessizce düşer */
export const TELL_CAP = 96;

export interface TellOpt {
  sc?: number;
  depth?: number;
  flip?: boolean;
  rot?: number;
  /** origin (yoksa şeridin çapası) */
  origin?: readonly [number, number];
}

export const BossTellArt = {
  begin(scene: Phaser.Scene) {
    let P = POOLS.get(scene);
    if (!P) POOLS.set(scene, (P = { imgs: [], n: 0 }));
    P.n = 0;
  },
  /** `px` şeridinin `i`. karesi (x, y)'de; konum dönmüyorsa tam sayıya yuvarlanır. */
  add(scene: Phaser.Scene, px: PxfxName, i: number, x: number, y: number, o: TellOpt = {}) {
    const P = POOLS.get(scene);
    if (!P || P.n >= TELL_CAP || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!scene.textures.exists(PXFX_TEX)) return;
    const fr = pxFrame(px, Math.max(0, Math.min(pxDef(px).frames - 1, i | 0)));
    let m = P.imgs[P.n];
    if (!m || !m.active) {
      m = scene.add.image(0, 0, PXFX_TEX, fr);
      P.imgs[P.n] = m;
    } else if (m.frame.name !== fr) m.setFrame(fr);
    P.n++;
    const [ox0, oy] = o.origin ?? pxOrigin(px),
      ox = flipOx(ox0, !!o.flip), // T25: aynalı şerit çapa etrafında
      rot = o.rot ?? 0,
      d = o.depth ?? TELL_GROUND_D;
    if (m.originX !== ox || m.originY !== oy) m.setOrigin(ox, oy);
    if (m.depth !== d) m.setDepth(d);
    m.setPosition(rot ? x : Math.round(x), rot ? y : Math.round(y))
      .setScale(o.sc ?? 1)
      .setRotation(rot)
      .setFlipX(!!o.flip)
      .setVisible(true);
  },
  end(scene: Phaser.Scene) {
    const P = POOLS.get(scene);
    if (!P) return;
    for (let i = P.n; i < P.imgs.length; i++)
      if (P.imgs[i]?.active && P.imgs[i].visible) P.imgs[i].setVisible(false);
  },
};
