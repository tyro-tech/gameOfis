/**
 * Klima bölgeleri, sahne (saf kurallar `systems/venue-clima.ts`): run'ın alanı ve zemin lekeleri. Leke başına tek
 * görsel; değişimde sönüp öbür türün karesiyle dolar. Zeminin üstünde, eşya ve kişilerin altında. 18:00 finalinde yok.
 */
import type Phaser from 'phaser';
import { SURVIVOR } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { blockOf } from './floor-plan';
import type { IvRun } from './interview-fx';
import { Clima, type ClimaPatch } from './venue-clima';
import type { WallGrid } from './walls';

export interface ClimaRun {
  f: Clima;
  imgs: Map<number, Phaser.GameObjects.Image>;
}

/** Run başı: mekânın klima kuralı varsa alanı, yoksa null. */
export function climaRun(venue: string, W: WallGrid | undefined): ClimaRun | null {
  const C = SURVIVOR.venues[venue]?.clima;
  return C && W ? { f: new Clima(C, W.seed, W.map), imgs: new Map() } : null;
}

/** Şu an işleyen alan (kural yoksa ya da finalde null). */
export const climaOn = (iv: IvRun | null | undefined): Clima | null =>
  (iv && !iv.finale && iv.clima?.f) || null;

/** blok zemini ve gölgelerin üstü, duvar ve eşyanın altı (`office.ts` −1e6 … −9e5) */
const DEPTH = -1e6 + 3,
  FRAME_SEC = 0.4,
  FRAMES = 3;

/** Çizim (render): görünen blokların lekeleri; görüşten çıkanın görseli silinir. */
export function climaDraw(g: GameScene, iv: IvRun) {
  const R = iv.clima;
  if (!R) return;
  const f = climaOn(iv),
    v = g.cameras.main.worldView,
    seen = new Set<number>(),
    n = Math.floor(g.rt / FRAME_SEC) % FRAMES;
  const put = (q: ClimaPatch) => {
    const h = f!.heatOf(q),
      key = `${h > 0 ? f!.C.art.hot : f!.C.art.cold}_${n}`;
    seen.add(q.id);
    let m = R.imgs.get(q.id);
    if (!m) R.imgs.set(q.id, (m = g.add.image(q.x, Math.round(q.y), 'office', key).setDepth(DEPTH)));
    m.setFrame(key).setAlpha(Math.abs(h));
  };
  if (f)
    for (let i = blockOf(v.x); i <= blockOf(v.right); i++)
      for (let j = blockOf(v.y); j <= blockOf(v.bottom); j++) f.patches(i, j).forEach(put);
  for (const [id, m] of R.imgs)
    if (!seen.has(id)) {
      m.destroy();
      R.imgs.delete(id);
    }
}
