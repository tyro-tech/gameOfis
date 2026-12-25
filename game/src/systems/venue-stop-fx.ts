/**
 * Durak, sahne (saf kurallar `systems/venue-stop.ts`): imza olay `form: 'stop'` yakındaki araçları seçer, `warn` sn
 * eşik ışığı ve rozetle uyarır, sonra `open` sn kapılar sonuna kadar açıktır. İnenler yeni düşman değil: o sürede doğan
 * herkes (`GameScene.spawnRing`, `waves-fx wavesStep`) halka yerine araçtan çıkar, sayı `group`'a varmazsa ekran dışındaki
 * en uzak sıradan düşmanlar araca alınır. Toplam doğuş, anı, tipi ve oyunun RNG sırası kuralsız koşuyla aynı; uygun araç
 * yoksa doğuş her zamanki gibi. Boss sahadaysa başlamaz, gelirse biter.
 */
import type Phaser from 'phaser';
import type { VenueStop } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { BAL } from './balance';
import { bossUp } from './boss-hush';
import { blockOf, doorCells, doorIcon, planCached } from './floor-plan';
import type { IvRun } from './interview-fx';
import { Sound } from './sound';
import { busDoor, busesNear, exitTo, inBus, stepOff, stopAt, type Bus } from './venue-stop';
import { warnIcon, type GateDoor } from './waves';
import type { WarnSrc } from './waves-fx';

/** inen belirirken saydamlıktan dolar (gerçek sn) */
const FADE = 0.25;
/** `group` kapılar kapanmadan bu kadar önce tamamlanır (son inen de kapıdan çıkarken görülsün) */
const LAST = 1;
/** kapıya yürüyüş en çok bu kadar sürer (gerçek sn); sonra her zamanki kovalama */
const EXIT = 12;

export interface StopRun {
  /** uyarının başından beri gerçek sn */
  T: number;
  D: VenueStop;
  buses: Bus[];
  /** inen sayısı */
  n: number;
  /** uyarı rozetindeki tahmini sayı (araç başına) */
  est: number;
  fresh: { e: Enemy; t: number }[];
}

/** Şimdi inilebilen araçlar: oyuncu içinde değil, kapısı burnunun dibinde değil (seçimdeki en az uzaklığın yarısı). */
const live = (g: GameScene, B: StopRun) =>
  B.buses.filter((b) => !inBus(b, g.p) && busDoor(b, g.p).d >= B.D.r[0] / 2);

/** Uyarı başlar (`rate` sıradan doğuş/sn, `far` araca alınabilecek düşman: rozetteki tahmin): ses her durakta, bant yalnız günün ilk durağında (`log`: devam eden run'da da bir kez). */
export function stopStart(g: GameScene, iv: IvRun, D: VenueStop, rate: number, far: number) {
  if (!g.walls || iv.finale || bossUp(g.bosses)) return;
  const buses = busesNear(g.p, g.walls.seed, g.walls.map, D);
  if (!buses.length) return;
  const first = !iv.log.some((l) => l.id === 'stop'),
    born = Math.max(0, Math.min(BAL.enemy.cap - g.en.length, rate * D.open)),
    n = Math.max(born, Math.min(D.group, born + far));
  iv.stop = { T: 0, D, buses, n: 0, est: Math.round(n / buses.length), fresh: [] };
  iv.log.push({ id: 'stop', at: g.t, t: g.t });
  if (first && (D.title || D.sub)) g.banner(D.title ?? '', D.sub ?? '');
  Sound.event('door');
}

/**
 * Az önce doğan düşmanı araca taşır (kapılar açıkken; sıradan doğuş ve grup üyesi). Doğuşun sayısı, anı, tipi ve RNG'si
 * kuralsız koşuyla aynı kalır, yalnız yeri değişir. Durak yoksa ya da uygun araç kalmadıysa düşman olduğu yerde.
 */
export function stopEnter(g: GameScene, iv: IvRun | null | undefined, e: Enemy): Enemy {
  const B = iv?.stop;
  if (!B || !stopAt(B.T, B.D).open) return e;
  const l = live(g, B);
  if (!l.length) return e;
  const b = l[B.n % l.length],
    q = stepOff(b, g.p, B.n);
  e.x = q.x;
  e.y = q.y;
  B.n++;
  e.exit = { b, d: busDoor(b, g.p).door, until: g.rt + EXIT };
  e.spr.setAlpha(0);
  B.fresh.push({ e, t: 0 });
  return e;
}

/**
 * İnenin ara hedefi (`updEnemies`, akış alanının önünde): kapının önü. Akış alanı kapı söğesinin dibinde "yol açık"
 * deyip oyuncuya doğrudan yürütebiliyor ve inen orada takılıyordu (`venue-stop.test.ts`).
 */
export function stopExit(g: GameScene, e: Enemy): { x: number; y: number } | null {
  const x = e.exit!,
    q = g.rt < x.until ? exitTo(x.b, x.d, e, g.p) : null;
  if (!q) delete e.exit;
  return q;
}

function end(iv: IvRun) {
  for (const f of iv.stop!.fresh) if (!f.e.dead) f.e.spr.setAlpha(1);
  iv.stop = null;
}

/** Adım (`ivTick`): evreler, `group`'a kadar tamamlama (`far`: ekran dışındaki sıradan düşmanlar, en uzak önce). */
export function stopTick(g: GameScene, iv: IvRun, dt: number, far: () => Enemy[]) {
  const B = iv.stop!;
  B.T += dt;
  const s = stopAt(B.T, B.D);
  if (s.done || iv.finale || bossUp(g.bosses)) return end(iv);
  B.fresh = B.fresh.filter((f) => {
    if (f.e.dead) return false;
    f.e.spr.setAlpha(Math.min(1, (f.t += dt) / FADE));
    return f.t < FADE;
  });
  if (!s.open || !live(g, B).length) return;
  const part = (B.T - B.D.warn) / Math.max(dt, B.D.open - LAST),
    need = Math.ceil(B.D.group * Math.min(1, part)) - B.n;
  if (need <= 0) return;
  for (const e of far()
    .filter((e) => !(e.exit && g.rt < e.exit.until))
    .slice(0, need))
    stopEnter(g, iv, e);
}

/** `left` gerçek sn sonra dökülecek grup açık durağa mı denk geliyor. */
export function stopCovers(g: GameScene, left: number): boolean {
  const B = g.iv?.stop;
  return !!B && stopAt(B.T + left, B.D).open;
}

/** Sonuna kadar açık çizilecek araç kapıları (`Office.update`); açık durak yoksa boş. */
export function stopDoors(iv: IvRun | null): GateDoor[] {
  const B = iv?.stop;
  return B && stopAt(B.T, B.D).open ? B.buses.flatMap((b) => b.doors) : [];
}

/** Uyarı rozetleri (`ivWarnings`): araç başına bir, oyuncuya yakın kapıda; kapılar açılınca söner. */
export function stopWarnings(g: GameScene, iv: IvRun): WarnSrc[] {
  const B = iv.stop;
  if (!B || B.est < 1 || stopAt(B.T, B.D).open) return [];
  return B.buses.map((b) => {
    const { door: d } = busDoor(b, g.p);
    return {
      x: d.x,
      y: d.y,
      n: B.est,
      icon: doorIcon(B.D.kind) ?? warnIcon('zombie'),
      label: null,
      age: B.T,
    };
  });
}

/** Yer çizimi: seçilen araçların kapı eşiğinde ışık; uyarıda yavaşça dolar, açıkken durur, sonda söner. */
export function stopDraw(g: GameScene, iv: IvRun, gr: Phaser.GameObjects.Graphics) {
  const B = iv.stop;
  if (!B || !g.walls) return;
  const s = stopAt(B.T, B.D),
    out = Math.min(1, Math.max(0, (B.D.warn + B.D.open - B.T) / 0.5)),
    col = parseInt(B.D.light.slice(1), 16);
  gr.fillStyle(col, (0.1 + 0.35 * s.warn) * out);
  for (const b of B.buses)
    for (const d of b.doors) {
      const plan = planCached(blockOf(d.x), blockOf(d.y), g.walls.seed, g.walls.map);
      for (const c of doorCells(plan, d.x, d.y)) {
        // eşiğin iki yüzü: peronda geniş, araçta dar
        const w = Math.round(6 + 14 * s.warn),
          side = d.dir === 'w' ? -1 : 1;
        if (d.dir === 'w' || d.dir === 'e')
          gr.fillRect(side < 0 ? c.x - w : c.x + c.w, c.y, w, c.h).fillRect(c.x, c.y, c.w, c.h);
        else gr.fillRect(c.x, d.dir === 'n' ? c.y - w : c.y + c.h, c.w, w).fillRect(c.x, c.y, c.w, c.h);
      }
    }
}
