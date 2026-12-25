/**
 * Mola alanı, sahne (saf kurallar `systems/venue-rest.ts`): oyuncu mola zeminindeyken ve `near` içinde düşman varken
 * mola kendiliğinden başlar. `sec` sn boyunca içerideki sıradan düşmanlar yumuşakça kenara itilir, yenisi giremez,
 * zemindeki oyuncuya temas işlemez (`restSafe`); silahlar çalışır. Boss sahadayken başlamaz, sürerken boss gelirse
 * biter. Süre oyuncu zeminden çıksa da akar.
 */
import type Phaser from 'phaser';
import { SURVIVOR, type VenueRest } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { bossUp } from './boss-hush';
import type { PlanRect } from './floor-plan';
import type { IvRun } from './interview-fx';
import { deckAt, depthIn, restOut, restReady, toEdge, type RestOut } from './venue-rest';
import { ENEMY_BOX } from './walls';

export interface RestRun {
  R: VenueRest;
  deck: PlanRect;
  /** molanın başından beri gerçek sn */
  T: number;
  /** dışarı itilenler */
  out: Map<Enemy, RestOut>;
  /** ilk tur yapıldı: içeridekiler itiliyor, bundan sonra kenardan giren kenarda kalır */
  shut: boolean;
}

/** kenardan bu kadar giren kenara geri konur (bir adımlık yol + itişme); daha derindeki (ışınlanan, doğan) itilir */
const SLIP = 10;

/** Molanın tuttuğu düşman: boss, taraf değiştiren ve oyuncuya yapışmış olan hariç. */
const foe = (e: Enemy) => !e.dead && !e.boss && !e.seg && !e.sizi && !e.ally && !e.latched;

/** Adım (`ivTick`): süre, boss ve final; ya da yeni mola. */
export function restTick(g: GameScene, iv: IvRun, dt: number) {
  const B = iv.rest;
  if (B) {
    B.T += dt;
    if (B.T >= B.R.sec || iv.finale || bossUp(g.bosses)) iv.rest = null;
    return;
  }
  const R = SURVIVOR.venues[g.venue]?.rest,
    W = g.walls,
    p = g.p;
  if (!R || !W || iv.finale || bossUp(g.bosses)) return;
  const deck = deckAt(p.x, p.y, W.seed, W.map, R.pad);
  if (!deck) return;
  const log = iv.log.filter((l) => l.id === 'rest').map((l) => l.t);
  if (!restReady(R, log, g.t, SURVIVOR.scale)) return;
  if (!g.en.some((e) => foe(e) && Math.hypot(e.x - p.x, e.y - p.y) < R.near)) return;
  iv.rest = { R, deck, T: 0, out: new Map(), shut: false };
  iv.log.push({ id: 'rest', at: g.t, t: g.t });
  if (!log.length && (R.title || R.sub)) g.banner(R.title ?? '', R.sub ?? '');
  g.floatText(p.x, p.y - 30, `${R.max - log.length - 1}/${R.max}`, R.light, 1.2, undefined, 1.6); // kalan hak
}

/** Mola sürerken zemindeki oyuncu: temas (hasar, dondurma, yapışma) işlemez. */
export const restSafe = (g: Pick<GameScene, 'iv' | 'p'>) =>
  !!g.iv?.rest && depthIn(g.iv.rest.deck, g.p.x, g.p.y) > 0;

/** Düşmanların hareketinden ve itişmesinden sonra (`updEnemies` sonu): içeridekiler çıkar, dışarıdakiler giremez. */
export function restHold(g: GameScene, B: RestRun, dt: number) {
  const { deck, out, R } = B,
    W = g.walls,
    d = R.push * dt;
  for (const e of g.en) {
    if (!foe(e)) continue;
    let j = out.get(e);
    if (!j) {
      const k = depthIn(deck, e.x, e.y);
      if (!(k > 0)) continue;
      if (B.shut && k <= SLIP) {
        toEdge(deck, e);
        continue;
      }
      j = restOut(deck, e.x, e.y, (x, y) => !!W?.hit(x, y, ENEMY_BOX.hw, ENEMY_BOX.hh));
      out.set(e, j);
    }
    e.x = j.x;
    e.y = j.y;
    if (g.room) g.room.push(e, j.ux * d, j.uy * d);
    else {
      e.x += j.ux * d;
      e.y += j.uy * d;
    }
    j.x = e.x;
    j.y = e.y;
    if (!(depthIn(deck, e.x, e.y) > 0)) out.delete(e);
  }
  B.shut = true;
}

/** Zeminin dört kenarında ince ışık: kalan süreyle her kenar kendi ortasına kısalır (yanıp sönme yok). */
export function restDraw(iv: IvRun, gr: Phaser.GameObjects.Graphics) {
  const B = iv.rest;
  if (!B) return;
  const { x, y, w, h } = B.deck,
    f = Math.max(0, 1 - B.T / B.R.sec) / 2,
    cx = x + w / 2,
    cy = y + h / 2,
    col = parseInt(B.R.light.slice(1), 16);
  for (const [lw, c, a] of [
    [5, 0x15171c, 0.45],
    [2, col, 1],
  ] as const) {
    gr.lineStyle(lw, c, a);
    for (const Y of [y, y + h]) gr.lineBetween(cx - w * f, Y, cx + w * f, Y);
    for (const X of [x, x + w]) gr.lineBetween(X, cy - h * f, X, cy + h * f);
  }
}
