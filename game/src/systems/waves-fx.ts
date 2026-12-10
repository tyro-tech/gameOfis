import { ED } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { spawnBug } from './bugs';
import { groupsOn, WaveDirector, type WaveWin } from './waves';

/**
 * Grup doğuşunun sahne yapıştırıcısı (F6L; saf hesap `systems/waves.ts`). GameScene yalnız çağırır: run başında
 * `makeWaves`, eski dalga sayacı dolunca `WaveDirector.feed` (gezgin sayısı), her adımda `wavesStep` (dökülen grup).
 * Kapalıyken (`?groups=0`, eğitim, Fazla Mesai) yönetmen null: RNG çağrılmaz, doğuş bugünkü gibi.
 */
export function makeWaves(seed: number, tutorial: boolean, ot: boolean): WaveDirector | null {
  if (tutorial || ot) return null;
  return groupsOn(typeof location !== 'undefined' ? location.search : '') ? new WaveDirector(seed) : null;
}

/** Çizelgede `preBoss` gerçek sn içinde boss var mı (boss öncesi mola). */
const bossSoon = (g: GameScene, wv: WaveDirector) =>
  g.timeline.peek(g.t, g.t + wv.cfg.preBoss * wv.scale).some((e) => e.do === 'boss');

/**
 * Eski dalga sayacı doldu: `n` düşmanlık bütçe yönetmene. Dönüş: şimdi dağınık doğacak gezgin. Boss canlıyken ya
 * da boss öncesi molada grup payı da gezgine (kasa boss sonrasında büyük bir gruba yığılmasın).
 */
export function wavesFeed(g: GameScene, wv: WaveDirector, n: number, bossOn: boolean) {
  return wv.feed(n, bossOn || bossSoon(g, wv), g.t);
}

/** Grubun tipi: pencere başına bir kez `pickType`; böcek çıkarsa en çok 3 kez yeniden, olmazsa karışık grup. */
function leadOf(g: GameScene, w: WaveWin, bossOn: boolean) {
  if (w.lead !== null) return w.lead;
  for (let i = 0; i < 3; i++) {
    const ty = g.waveType(bossOn);
    if (!ED[ty]?.bug) return (w.lead = ty);
  }
  return (w.lead = 'zombie');
}

/**
 * Bu adımın grup dökümü: tek kapıdan küme. Üye tipi: `mono` ihtimalle grubun tipi, değilse kendi `pickType`'ı
 * (böcekse böcek kuralıyla doğar). Beklenen tip karışımı eski kiple aynı. Dalga tavanı doluysa kalan atılır
 * (eski kip de atıyordu).
 */
export function wavesStep(g: GameScene, wv: WaveDirector, cap: number) {
  const bossOn = g.bosses.some((b) => !b.dead && !b.seg);
  const pours = wv.step(g.t, {
    bossOn,
    bossIn: (t0, t1) => g.timeline.peek(t0, t1).some((e) => e.do === 'boss'),
  });
  if (!pours.length) return;
  const C = wv.cfg;
  for (const p of pours) {
    const lead = leadOf(g, p.win, bossOn),
      a = wv.gates[p.gate];
    for (let i = 0; i < p.n && !g.full(cap); i++) {
      const own = g.waveType(bossOn);
      if (ED[own]?.bug) {
        if (!spawnBug(g, own)) g.spawnRing(own);
        continue;
      }
      g.spawnGate(g.rng.next() < C.mono ? lead : own, a, C.arc, C.r);
    }
  }
}
