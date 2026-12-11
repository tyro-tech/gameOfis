/**
 * T7 boss yoğunluğu: sahne yapıştırıcısı (saf sayaç `boss-density.ts`, veri `boss-lead.json density`). GameScene
 * yalnız çağırır: run başında `makeDens` (eğitim, Fazla Mesai, `?dens=0` ya da veri kapalıyken null: hiçbir kanca
 * çalışmaz, RNG akışı açılmaz), her adımda `densStep` (gerçek dt).
 *
 * Doğuş yeri görüş kutusunun hemen dışı (`spawn-ring.ts edgeDist`, `edge` payı): telefonda yandaki halka ~234 birim
 * uzakta, geri dönüş dalgası oradan 5 sn'de görüşe giremiyordu. Boss sırasında ikame rastgele yönden, boss tipi
 * kuralıyla (böcek yok), düşük hasar ve puanla. Boss ölümünden sonra geri dönüş dalgası tek yönden: grup doğuşu
 * açıksa bir kapının yönü (kat kapısı varsa ona doğru), kapalıysa rastgele. Kasa payı `WaveDirector.fund`'dan düşülür
 * (toplam doğuş aynı, yalnız zamanı öne alınır).
 */
import { BOSS_LEAD, ED, type BossLeadData } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { streamRng } from './gen';
import type { Rng } from './rng';
import { BossDensity, densTune } from './boss-density';
import { edgeDist } from './spawn-ring';

export interface DensRun {
  d: BossDensity;
  rng: Rng;
  /** yoldaki ikame/dalga: görüşe girene dek ya da `PEND_T` sn sayılır (uzak kapıdan gelen sayacı kilitlemesin) */
  pend: { e: Enemy; t: number }[];
  /** sayaç saati (gerçek sn) */
  clock: number;
  /** geri dönüş dalgasının yönü hangi boss için seçildi (`BossDensity.n.bosses`) */
  gateAt: number;
  /** geri dönüş dalgasının yönü (radyan; ramp başında bir kez: kapı yönü) */
  ang: number;
}

/** `?dens=0` kapatır, `?dens=1` açar; yoksa veri bayrağı. */
export const densOn = (search: string, d: Pick<BossLeadData, 'density'> = BOSS_LEAD) => {
  const m = /[?&]dens=([01])(?![\w])/.exec(search);
  return m ? m[1] === '1' : d.density?.on === true;
};

export function makeDens(
  search: string,
  seed: number,
  tutorial: boolean,
  ot: boolean,
  d: BossLeadData = BOSS_LEAD,
): DensRun | null {
  if (tutorial || ot || !densOn(search, d)) return null;
  return {
    d: new BossDensity({ ...densTune(d.density), on: true }),
    rng: streamRng(seed, 'dens'),
    pend: [],
    clock: 0,
    gateAt: -1,
    ang: 0,
  };
}

/** yoldaki sayılma süresi (sn): halkadan görüşe yürüme payı */
const PEND_T = 4;

const bossAlive = (g: GameScene) => g.bosses.some((b) => !b.dead && !b.seg);

/** Görüş kutusundaki düşman (boss, müttefik hariç) + yoldaki (henüz görüşe girmemiş) ikame/dalga. */
function count(g: GameScene, R: DensRun) {
  let n = 0;
  for (const e of g.en) if (!e.dead && !e.boss && !e.ally && g.onScreen(e)) n++;
  R.pend = R.pend.filter((q) => !q.e.dead && !g.onScreen(q.e) && R.clock - q.t < PEND_T);
  return n + R.pend.length;
}

/** Her simülasyon adımı (gerçek dt; terfi kartında adım yok → sayaç da durur). */
export function densStep(g: GameScene, dt: number) {
  const R = g.dens;
  if (!R || !g.p) return;
  R.clock += dt;
  const bossOn = bossAlive(g),
    wv = g.waves;
  const o = R.d.step(dt, bossOn, count(g, R), () => {
    if (!wv) return 0;
    const x = Math.floor(wv.fund * R.d.c.fund + 1e-9);
    wv.fund -= x;
    return x;
  });
  if (!o.k && !o.extra) return;
  if (!o.door) {
    const C = R.d.c;
    for (let i = 0; i < o.k && !g.full(); i++) {
      const e = spawnEdge(g, R, g.waveType(true), R.rng.next() * Math.PI * 2);
      e.xp *= C.xp;
      e.dmgMul = (e.dmgMul ?? 1) * C.dmg;
      R.pend.push({ e, t: R.clock });
    }
    return;
  }
  surge(g, R, o.k + o.extra);
}

/** Dalga tipi; böcek çıkarsa (kendi doğuş kuralı var) en çok 3 kez yeniden, olmazsa zombi. */
function waveTy(g: GameScene) {
  for (let i = 0; i < 3; i++) {
    const ty = g.waveType(false);
    if (!ED[ty]?.bug) return ty;
  }
  return 'zombie';
}

/** Görüş kenarının hemen dışında, `a` açısında doğuş (ekranda belirmez, birkaç adımda görüşe girer). */
function spawnEdge(g: GameScene, R: DensRun, ty: string, a: number) {
  const v = g.view(),
    D = edgeDist(v.w, v.h, a, R.d.c.edge) + R.rng.next() * R.d.c.edge;
  return g.spawn(ty, g.p.x + Math.cos(a) * D, g.p.y + Math.sin(a) * D);
}

/**
 * Geri dönüş dalgası: `k` düşman tek yönden (ramp boyunca aynı): grup doğuşu açıksa bir kapının yönü (kat kapısı
 * varsa oyuncudan ona doğru, yoksa sanal kapı açısı), `spread` biçiminin yayında; kapalıysa rastgele yön.
 */
function surge(g: GameScene, R: DensRun, k: number) {
  const wv = g.waves;
  if (R.gateAt !== R.d.n.bosses) {
    R.gateAt = R.d.n.bosses;
    const gi = wv ? Math.floor(R.rng.next() * wv.gates.length) % wv.gates.length : -1,
      door = wv && gi >= 0 ? (wv.door?.(gi, null) ?? null) : null;
    R.ang = door
      ? Math.atan2(door.y - g.p.y, door.x - g.p.x)
      : wv && gi >= 0
        ? wv.gates[gi]
        : R.rng.next() * Math.PI * 2;
  }
  const arc = (wv?.cfg.forms.spread?.arc ?? 25) * (Math.PI / 180);
  for (let i = 0; i < k && !g.full(); i++) {
    const e = spawnEdge(g, R, waveTy(g), R.ang + (R.rng.next() * 2 - 1) * arc);
    R.pend.push({ e, t: R.clock });
  }
}
