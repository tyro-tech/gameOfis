/**
 * Düşman v2 kareleri (Cenk 2026-12-22): `public/assets/enemies.*` atlası, doku `en`. Çizim `art/enemy*-art.ts`, üretim
 * `npm run game:enemies` (açılışta çizilmez). Atlastaki her ad aynı adlı animasyonun yerine geçer; yeni tip kod istemez.
 * Eski atlas (`sp`) DEĞİŞMEZ: kapak eski zombiyi `atlas:zombie_walk` ile oynatır. Kare hızları `data/enemy-look.json`.
 */
import type Phaser from 'phaser';
import { ENEMY_LOOK } from '../data';
import type { DeathAnim } from '../systems/corpses';
import { keepAtlasAnim } from './hero-look';

export const EN_TEX = 'en';

/** Kare adları → animasyon grupları (`<ad>_<i>`), kareler sırayla. Saf. */
export function animGroups(names: readonly string[]): Map<string, string[]> {
  const out = new Map<string, string[]>(),
    idx = (n: string) => +n.slice(n.lastIndexOf('_') + 1);
  for (const n of names) {
    const k = n.replace(/_\d+$/, '');
    if (k === n) continue; // animasyon karesi değil (`__BASE`)
    const g = out.get(k);
    if (g) g.push(n);
    else out.set(k, [n]);
  }
  for (const g of out.values()) g.sort((a, b) => idx(a) - idx(b));
  return out;
}
const suffix = (key: string) => key.slice(key.lastIndexOf('_') + 1);
/** Kare hızı: tam ad → yerine geçtiği animasyonun hızı → son ek → genel. Saf. */
export const enemyFps = (key: string, old?: number, fps: Record<string, number> = ENEMY_LOOK.fps) =>
  fps[key] ?? old ?? fps[suffix(key)] ?? fps._;

/** Boot, bütün diğer animasyonlardan sonra: atlastaki adlar aynı adlı animasyonların yerine geçer. */
export function buildEnemies(scene: Phaser.Scene) {
  if (!scene.textures.exists(EN_TEX)) return;
  for (const [key, frames] of animGroups(scene.textures.get(EN_TEX).getFrameNames())) {
    const old = scene.anims.exists(key) ? scene.anims.get(key)?.frameRate : undefined;
    if (old !== undefined) {
      keepAtlasAnim(scene, key);
      scene.anims.remove(key);
    }
    scene.anims.create({
      key,
      frames: frames.map((frame) => ({ key: EN_TEX, frame })),
      frameRate: enemyFps(key, old),
      repeat: /_(death|hit|attack)$/.test(key) ? 0 : -1,
    });
  }
}

/** Yeni atlasta bu düşman (`<spr>_walk_0` ya da `<spr>_0`) var mı. */
export const hasEnemy = (T: Phaser.Textures.TextureManager, spr: string) =>
  T.exists(EN_TEX) && (T.get(EN_TEX).has(`${spr}_walk_0`) || T.get(EN_TEX).has(`${spr}_0`));

/**
 * Sahadaki düşmanın dokusu. Boss önce kendi çizimine bakar (`boss_<spr>`, art/boss-look.ts): İK boss'unun `spr`'ı `ik`,
 * atlasta aynı adlı İK çalışanı zombisi var. Boss değilse düşman v2 atlası (IT kadrosu dahil), sonra eski atlas.
 */
export const enemyTex = (T: Phaser.Textures.TextureManager, spr: string, boss = false) => {
  const own = `boss_${spr}`;
  if (boss && T.exists(own)) return own;
  return hasEnemy(T, spr) ? EN_TEX : T.exists(own) ? own : 'sp';
};

/** Vurulma karesi (yoksa null). */
export const hitFrame = (T: Phaser.Textures.TextureManager, spr: string) =>
  T.exists(EN_TEX) && T.get(EN_TEX).has(`${spr}_hit_0`) ? `${spr}_hit_0` : null;

/** Ölüm kareleri (yoksa null: eski ölüm efekti). */
export function deathAnim(scene: Phaser.Scene, spr: string): DeathAnim | null {
  const a = scene.anims.exists(`${spr}_death`) ? scene.anims.get(`${spr}_death`) : null,
    f0 = a?.frames[0];
  if (!a || f0?.textureKey !== EN_TEX) return null;
  const f = scene.textures.getFrame(EN_TEX, f0.textureFrame);
  return {
    frames: a.frames.map((f) => String(f.textureFrame)),
    fps: a.frameRate,
    org: [f?.pivotX ?? 0.5, f?.pivotY ?? 1],
  };
}
