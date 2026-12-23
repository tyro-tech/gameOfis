/**
 * İnce piksel boss kareleri PNG sayfalardan gelir (`npm run game:bosses` → `public/assets/bosses.json` + `boss-*.png`,
 * `ent-*.png`; tools/boss-atlas.mjs): bir kareyi kodla çizmek 0,2–0,8 sn sürer, oyunda takılma yapar. Sayfa = doku.
 *
 * - `BOOT_PAGES` açılışta: sahadaki altı boss + büstler (Phaser yükleyicisi, BootScene).
 * - Kurul kıyafetleri ve Sizi Ararız kendi modu başlarken (`boss-look.ts`), boss sahnesi (`ent_<tür>`, 3,4–6 MB doku)
 *   boss yaklaşırken arka planda (`loadPage`) gelir; sahne bitince `dropPage` bırakır (`boss-entrances.ts`).
 *
 * Yükleme sözü beklenmez, oyun durmaz: sayfa yoksa çağıran yedeğine düşer (sahne → büstlü VS kartı).
 */
import type Phaser from 'phaser';

interface Page {
  frames: Record<string, [x: number, y: number, w: number, h: number]>;
  /** boss sahnesi: VS duruşunun dolu sütunları ve ilk satırı; donan pozun dolu sütunları (kare pikseli, rimsiz) */
  rest?: [x0: number, x1: number, y0: number];
  hold?: [x0: number, x1: number];
}
type Scene = Pick<Phaser.Scene, 'textures' | 'cache'>;

const INDEX = 'bosses';
export const BUST_PAGE = 'boss_bust';
export const BOOT_PAGES = ['mute', 'kuyruk', 'ik', 'kilit', 'gm', 'bedo', 'bust'].map((s) => `boss_${s}`);
export const pageUrl = (key: string) => `assets/${key.replace(/_/g, '-')}.png`;

/** BootScene.preload */
export function preloadBosses(scene: Phaser.Scene) {
  scene.load.json(INDEX, 'assets/bosses.json');
  for (const k of BOOT_PAGES) scene.load.image(k, pageUrl(k));
}

export const pageInfo = (scene: Scene, key: string): Page | null =>
  (scene.cache.json.get(INDEX) as Record<string, Page> | undefined)?.[key] ?? null;

/** Yüklenmiş sayfanın kareleri dokuya eklenir (bir kez); çapa her karede aynı. Döner: doku kullanılabilir. */
export function slicePage(scene: Scene, key: string, pivot?: readonly [number, number]): boolean {
  const p = pageInfo(scene, key);
  if (!p || !scene.textures.exists(key)) return false;
  const t = scene.textures.get(key);
  for (const [n, [x, y, w, h]] of Object.entries(p.frames)) {
    const f = t.has(n) ? null : t.add(n, 0, x, y, w, h);
    if (!f || !pivot) continue;
    f.customPivot = true;
    [f.pivotX, f.pivotY] = pivot;
  }
  return true;
}

/** süren istekler; başarısız olan `RETRY_MS` sonra yeniden denenir (çevrimdışı) */
const wait = new Map<string, number>();
const RETRY_MS = 4000;
/**
 * Sayfayı arka planda getirir (görsel ana iş parçacığı dışında açılır) ve dokuyu kurar; kareleri `then` ekler (saha
 * boss'unda çapa ve animasyonla birlikte: `buildBossSheet`).
 * Süren istekte ve yüklü sayfada iş yapmaz.
 */
export function loadPage(
  scene: Phaser.Scene,
  key: string,
  then: () => void = () => void slicePage(scene, key),
) {
  const { textures } = scene,
    now = Date.now();
  if (!pageInfo(scene, key) || textures.exists(key) || (wait.get(key) ?? 0) > now) return;
  wait.set(key, Infinity);
  const img = new Image();
  img.src = pageUrl(key);
  img
    .decode()
    .then(() => {
      wait.delete(key);
      if (textures.exists(key)) return;
      textures.addImage(key, img);
      then();
    })
    .catch(() => void wait.set(key, Date.now() + RETRY_MS));
}
export const dropPage = (scene: Phaser.Scene, key: string) =>
  void (scene.textures.exists(key) && scene.textures.remove(key));

/** Sayfadaki bir karenin tuval kopyası (2B çizen yerler: kovulma sahnesi, katalog, rim); sayfa yoksa null. */
export function pageCanvas(scene: Pick<Phaser.Scene, 'textures'>, key: string, frame: string) {
  const T = scene.textures;
  if (!T.exists(key) || !T.get(key).has(frame)) return null;
  const f = T.getFrame(key, frame)!,
    cv = document.createElement('canvas');
  cv.width = f.cutWidth;
  cv.height = f.cutHeight;
  cv.getContext('2d')!.drawImage(
    f.source.image as CanvasImageSource,
    f.cutX,
    f.cutY,
    f.cutWidth,
    f.cutHeight,
    0,
    0,
    f.cutWidth,
    f.cutHeight,
  );
  return cv;
}
