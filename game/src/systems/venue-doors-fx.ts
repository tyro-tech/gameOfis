/**
 * Salon kapıları, sahne (saf kurallar `systems/venue-doors.ts`): imza olay `form: 'doors'` uyarıyı başlatır, `warn` sn
 * sonra bütün oda kapıları `shut` sn duvar olur (`WallGrid.shut`: yürüyüş, mermi, alan etkisi, temas hep aynı kural).
 * Boss sahadaysa başlamaz; kapalıyken boss gelirse kapılar hemen açılır (kimse boss'la kilitli kalmaz).
 */
import type Phaser from 'phaser';
import { SURVIVOR, type VenueDoors } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { bossUp } from './boss-hush';
import { doorCellsIn, roomAt, solidItems } from './floor-plan';
import type { IvRun } from './interview-fx';
import { Sound } from './sound';
import { doorsAt, ejectFrom, ejectStep, insideRoom, treatSpot, type Box, type Eject } from './venue-doors';
import { ENEMY_BOX } from './walls';

export interface DoorsRun {
  /** uyarının başından beri gerçek sn */
  T: number;
  D: VenueDoors;
  /** eşikten itilenler (oyuncu ya da düşman) */
  ej: Map<object, Eject>;
  /** bu kapanmanın ikramına bakıldı mı */
  fed: boolean;
}

/** Uyarı başlar: ses her seferinde, bant yalnız günün ilk kapanışında (`log`: devam eden run'da da bir kez). */
export function doorsWarn(g: GameScene, iv: IvRun, D: VenueDoors) {
  if (!g.walls || iv.finale || bossUp(g.bosses)) return;
  const first = !iv.log.some((l) => l.id === 'doors');
  iv.doors = { T: 0, D, ej: new Map(), fed: false };
  iv.log.push({ id: 'doors', at: g.t, t: g.t });
  if (first && (D.title || D.sub)) g.banner(D.title ?? '', D.sub ?? '');
  Sound.event('door');
}

/** Kapı duvarı açılır/kapanır; akış alanı bir sonraki adımda yeniden kurulur. */
function setShut(g: GameScene, on: boolean) {
  if (!g.walls || g.walls.shut === on) return;
  g.walls.shut = on;
  g.room?.field.reset();
}

/** Adım (`ivTick`): evreler, eşikteki gövdeler, ikram. */
export function doorsTick(g: GameScene, iv: IvRun, dt: number) {
  const B = iv.doors!;
  B.T += dt;
  const s = doorsAt(B.T, B.D);
  if (s.done || iv.finale || bossUp(g.bosses)) {
    setShut(g, false);
    iv.doors = null;
    return;
  }
  if (!s.shut) return;
  setShut(g, true);
  const W = g.walls!,
    p = g.p,
    d = B.D.push * dt;
  /** eşikteyse yerini itme belirler; kapalıyken eşikte doğan ya da oraya ışınlanan da çıkar */
  const clear = (e: { x: number; y: number }, box: Box, dir: { x: number; y: number }) => {
    let j = B.ej.get(e);
    if (!j) {
      const n = ejectFrom(W, e.x, e.y, box, dir);
      if (!n) return;
      B.ej.set(e, (j = n));
    }
    if (ejectStep(W, j, box, d)) B.ej.delete(e);
    e.x = j.x;
    e.y = j.y;
  };
  clear(p, W.cfg, { x: p.dx, y: p.dy });
  for (const e of g.en) {
    if (e.dead || e.boss || e.seg || e.latched || e.pass) continue;
    clear(e, ENEMY_BOX, { x: p.x - e.x, y: p.y - e.y });
  }
  if (!B.fed && !B.ej.has(p)) {
    B.fed = true;
    treat(g, iv);
  }
}

/** İkram: kapılar kapandığında oyuncu salondaysa masanın yanına sıradaki yiyecek; run başına en çok `max`. */
function treat(g: GameScene, iv: IvRun) {
  const R = SURVIVOR.venues[g.venue]?.treat,
    W = g.walls!,
    n = iv.log.filter((l) => l.id === 'treat').length;
  if (!R?.food.length || n >= R.max) return;
  const at = roomAt(g.p.x, g.p.y, W.seed, W.map);
  if (!at || !insideRoom(at.room, g.p.x, g.p.y)) return;
  const table = solidItems(at.plan, W.map).find((t) => insideRoom(at.room, t.x + t.w / 2, t.y + t.h / 2)),
    q = treatSpot(at.room, table, g.p, (x, y) => W.hit(x, y, 8, 6));
  g.dropPick(R.food[n % R.food.length], q.x, q.y);
  iv.log.push({ id: 'treat', at: g.t, t: g.t });
}

const EDGE = 0x15171c;
/** Uyarı çizimi: eşikte iki kanat yanlardan ortaya yürür, eşiğin ışığı yavaşça koyulaşır (yanıp sönme yok). */
export function doorsDraw(g: GameScene, iv: IvRun, gr: Phaser.GameObjects.Graphics) {
  const B = iv.doors;
  if (!B || !g.walls) return;
  const s = doorsAt(B.T, B.D);
  if (s.shut || s.done) return; // kapalı kapıyı karesi gösterir (`Office.update`)
  const v = g.cameras.main.worldView,
    col = parseInt(B.D.light.slice(1), 16),
    w = 1 + Math.round(5 * s.warn);
  for (const c of doorCellsIn(v.x - 32, v.y - 32, v.right + 32, v.bottom + 32, g.walls.seed, g.walls.map)) {
    gr.fillStyle(col, 0.12 + 0.3 * s.warn);
    // eşiğin iki yüzü (dışarıda artistin eşik paspasının üstü), sonra kare ağzında ortaya yürüyen iki kanat
    if (c.key.includes('_v_')) gr.fillRect(c.x - 16, c.y - 8, 12, 32).fillRect(c.x + 20, c.y - 8, 12, 32);
    else gr.fillRect(c.x - 8, c.y - 16, 32, 12).fillRect(c.x - 8, c.y + 24, 32, 12);
    gr.fillStyle(EDGE, 1)
      .fillRect(c.x + 2, c.y + 9, w + 1, 12)
      .fillRect(c.x + 13 - w, c.y + 9, w + 1, 12);
    gr.fillStyle(col, 1)
      .fillRect(c.x + 2, c.y + 9, w, 12)
      .fillRect(c.x + 14 - w, c.y + 9, w, 12);
  }
}
