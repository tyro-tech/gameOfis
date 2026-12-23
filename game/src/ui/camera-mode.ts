import MODES_ from '../data/modes.json';
import { MODES, type CameraId, type ModeId } from '../systems/mode';
import type { Layout, WorldView } from './layout';

/**
 * Mod başına kamera (1b; survivor-mode §13, docs/ux/2026-12-17-survivor-camera.md). Saf: Phaser yok. Profil verisi
 * `modes.json cameras`, mod seçimi `modes.json modes[].camera`. Bir modu geniş görüşe almak = tek JSON satırı.
 *
 * - `classic` (`zoom: "area"`, `ring: "classic"`): bugünkü davranış bayt bayt aynı; `layout.world` olduğu gibi döner.
 * - `wide` (`zoom: "char"`, `ring: "edge"`): telefon/tablette zoom iki ölçütle seçilir (UX §4):
 *   `z = max(⌈minCharPx·DPR / charH⌉, ⌊kısa kenar cihaz px / (2·halfView)⌋, 1)`; karakter ≥ minCharPx css px kalır,
 *   kısa eksen yarı görüşü olabildiğince ≥ halfView (çakışırsa karakter kazanır). Masaüstü `deskK` değişmez (PC zaten
 *   bantta). Doğuş halkası dikeyde de görüş kutusu + EDGE_PAD (`spawnDist(…, edge)`).
 */
export interface CameraDef {
  zoom: 'area' | 'char';
  ring: 'classic' | 'edge';
  minCharPx?: number;
  charH?: number;
  halfView?: number;
  /** deneme: telefonda yarım basamak daha uzak (`camTrial`) */
  half?: boolean;
}

export const CAMERAS = MODES_.cameras as Record<CameraId, CameraDef>;

export const cameraOf = (mode: ModeId): CameraDef => CAMERAS[MODES[mode]?.camera] ?? CAMERAS.classic;

/** `modes.json cameras` doğrulaması: her mod tanımlı bir profile bakar, `char` profili sayılarını taşır. */
export function validateCameras(): string[] {
  const err: string[] = [];
  for (const [id, c] of Object.entries(CAMERAS)) {
    if (c.zoom !== 'area' && c.zoom !== 'char') err.push(`${id}: zoom geçersiz`);
    if (c.ring !== 'classic' && c.ring !== 'edge') err.push(`${id}: ring geçersiz`);
    if (c.zoom === 'char' && !(c.minCharPx! > 0 && c.charH! > 0 && c.halfView! > 0))
      err.push(`${id}: minCharPx/charH/halfView eksik`);
  }
  for (const m of Object.values(MODES)) if (!CAMERAS[m.camera]) err.push(`${m.id}: kamera yok ${m.camera}`);
  return err;
}

/** Geniş görüş zoom'u (UX §4 kuralı). `wd/hd` cihaz pikseli. Bozuk girdi 1. */
export function charZoom(wd: number, hd: number, dpr: number, c: CameraDef): number {
  const short = Math.min(wd, hd);
  if (!(short > 0) || !(dpr > 0) || c.zoom !== 'char') return 1;
  // 1e-9: 30·DPR/34 gibi kayan noktalı oranlar tam sayıya denk gelince bir üst adıma kaçmasın
  const zMin = Math.ceil((c.minCharPx! * dpr) / c.charH! - 1e-9),
    zMax = Math.floor(short / (2 * c.halfView!) + 1e-9);
  return Math.max(zMin, zMax, 1);
}

/** Bu kamera profiliyle dünya görünümü. `classic` ve masaüstü: `L.world` aynen (aynı nesne). */
export function modeWorld(L: Layout, c: CameraDef): WorldView {
  if (c.zoom !== 'char' || L.profile === 'DESKTOP') return L.world;
  const wd = L.world.viewW * L.world.zoom,
    hd = L.world.viewH * L.world.zoom,
    z = charZoom(wd, hd, L.dpr, c),
    // yarım basamak yalnız yoğun ekranda (DPR ≥ 2,5) ve karakter ≥ 26 css px kalıyorsa; SE/320 aynen
    zoom = c.half && L.dpr >= 2.5 && ((z - 0.5) * c.charH!) / L.dpr >= 26 ? z - 0.5 : z;
  if (zoom === L.world.zoom) return L.world;
  return { zoom, viewW: wd / zoom, viewH: hd / zoom, followOffsetY: L.world.followOffsetY };
}

/** Doğuş halkası dikeyde de kutu kenarı mı (`spawnDist` 4. argümanı). */
export const ringEdge = (c: CameraDef) => c.ring === 'edge';

/**
 * Run'ın kamerası. Survivor'da mülakat kapalıyken (`iv` yok: `survivor.json on` kapalı, `?iv=0`, `?test` varsayılanı)
 * oynanan eski takvimli gündür (ADR 0022: Hikâye'nin motoru; `day.mjs`, bot ve kapının gün satırları bunu ölçer), o
 * yüzden Hikâye'nin kamerasını alır. Mülakat Günü `survivor`'unkini.
 */
export const cameraFor = (cfg: { mode: ModeId; iv?: boolean }, half = false): CameraDef => {
  const c = cameraOf(cfg.mode === 'survivor' && !cfg.iv ? 'story' : cfg.mode);
  return half && c.zoom === 'char' ? { ...c, half } : c;
};

/**
 * Deneme (Cenk 2026-12-23: Pınar "bir tık büyük gibi", bir basamak uzak "çok uzak gibi biraz azaltalım"): `?cam=mid`
 * ile telefonda ara uzaklık. Yalnız bağlantıyla; karar gelince ya `modes.json`'a taşınır ya silinir.
 */
export const camTrial = (search: string) => new URLSearchParams(search).get('cam') === 'mid';
