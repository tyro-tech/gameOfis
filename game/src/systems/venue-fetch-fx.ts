/**
 * Islak imza istemi, sahne (saf kurallar `systems/venue-fetch.ts`): imza olay `form: 'fetch'` bir raf dibine işaretli tek
 * dosya koyar (`pickups.ts` çizimi, kind `dosya`; ekran dışındayken UIScene boss okunun aynı rozetiyle mesafe + süre).
 * `sec` içinde alınırsa terfi puanı ve sıradaki yiyecek; alınmazsa söner, ceza yok. Boss sahadaysa istem gelmez.
 */
import type Phaser from 'phaser';
import type { VenueFetch } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { bossUp } from './boss-hush';
import { floorGap } from './card-pace';
import type { IvRun } from './interview-fx';
import type { Pick } from './pickups';
import { Sound } from './sound';
import { fetchSpot } from './venue-fetch';

export interface FetchRun {
  F: VenueFetch;
  /** yerdeki dosya; alındıysa ya da söndüyse null (yalnız ödül bekler) */
  pick: Pick | null;
  /** istemin başından beri gerçek sn */
  T: number;
  /** ödenmemiş terfi payı (bekleyen terfi ekranı varken çubuk dolmaz, ekran kapanınca ödenir) */
  due: number;
}

export function fetchStart(g: GameScene, iv: IvRun, F: VenueFetch, i: number) {
  if (!g.walls || iv.finale || iv.fetch?.pick || bossUp(g.bosses)) return;
  const W = g.walls,
    R = g.room,
    at = fetchSpot(F, i, g.p, {
      seed: W.seed,
      map: W.map,
      hit: (x, y, hw, hh) => W.hit(x, y, hw, hh),
      path: (x, y) => (R ? R.field.distAt(x, y) * R.field.cell : 0),
    });
  if (!at) return;
  iv.fetch = { F, pick: g.dropPick('dosya', at.x, at.y), T: 0, due: iv.fetch?.due ?? 0 };
  g.banner(F.title ?? '', F.sub ?? '');
}

/** Dosyayı yerden kaldırır (süre doldu, final). */
function drop(g: GameScene, k: Pick) {
  g.picks = g.picks.filter((q) => q !== k);
  k.spr.destroy();
  k.glow.destroy();
}

/** Son saniyede söner (yanıp sönme yok). */
const FADE = 1;

/** Adım (`ivTick`): alındı mı, süre doldu mu; terfi payı ekran beklemiyorken ödenir. */
export function fetchTick(g: GameScene, iv: IvRun, dt: number) {
  const f = iv.fetch!,
    k = f.pick,
    p = g.p;
  if (k) {
    f.T += dt;
    if (k.got || Math.hypot(p.x - k.x, p.y - k.y) < f.F.r) {
      k.got = true; // toplama anı ve silme `updatePicks`'te (öteki eşyalarla aynı pop)
      f.pick = null;
      f.due += f.F.xp;
      const n = iv.log.filter((l) => l.id === 'sign').length;
      iv.log.push({ id: 'sign', at: g.t, t: g.t });
      Sound.event('envelope');
      g.dropPick(f.F.food[n % f.F.food.length], p.x, p.y); // ayağına: ayrıca aranmaz
    } else if (f.T >= f.F.sec || iv.finale) {
      f.pick = null;
      drop(g, k);
    } else k.spr.setAlpha(Math.min(1, (f.F.sec - f.T) / FADE));
  }
  if (f.due > 0 && !g.pendingLv) {
    // çubuğun payı + terfi hız tavanının aynı payı (T39 `capBar`): çubuk tavana dayalıyken de ödül görünür
    p.xp += f.due * p.xpNext;
    g.cardClose -= f.due * floorGap(p.level);
    f.due = 0;
  }
  if (!f.pick && !(f.due > 0)) iv.fetch = null;
}

/** Yer işareti: dosyanın altında kalan süre kadar dolu halka, koyu altlıklı (yanıp sönme yok). */
export function fetchDraw(iv: IvRun, gr: Phaser.GameObjects.Graphics) {
  const f = iv.fetch,
    k = f?.pick;
  if (!f || !k) return;
  const N = 40,
    n = Math.ceil(N * Math.max(0, 1 - f.T / f.F.sec)),
    y = k.y - 2,
    at = (i: number): [number, number] => {
      const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      return [k.x + Math.cos(a) * 17, y + Math.sin(a) * 8];
    };
  gr.lineStyle(4, 0x15171c, 0.55).strokeEllipse(k.x, y, 34, 16);
  gr.lineStyle(2, parseInt(f.F.color.slice(1), 16), 1);
  for (let i = 0; i < n; i++) gr.lineBetween(...at(i), ...at(i + 1));
}
