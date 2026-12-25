import type Phaser from 'phaser';
import { WD, type ModFx } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { Sound } from './sound';
import { flingable } from './sig-fire';
import { aimDef, aimFor, lvOf, type AimFork } from './aim-modes';
import { Trail, forkGen, forkMul, type ForkAt } from './spread-moves';
import { reach } from './room-solid';
import { slowBy } from './faz2';
import { brushBolt, brushPop, brushTick } from './brush-view';

/**
 * İmza silahı ikinci dalga, sahne tarafı: Hüseyin "Gruba Yaz" (`by: 'fork'`) ve Mehmet "Kopyalar" (`by: 'shadow'`)
 * (Cenk 2026-12-25 "Evet, başla"; `docs/design/2026-12-18-signature-weapons.md` §2). Kalıp ilk dalgayla aynı
 * (`sig-fire.ts`): `weapons.ts` silah başında tek satır; run'ın profilinde (`aimFor(s.cfg)`, yalnız Mülakat Günü) bu
 * desen yoksa `false` döner, silah bugünkü yoluyla bayt bayt aynı. Sayılar `modes.json aims` + `wd.json` (hasar,
 * bekleme, yarıçap); saf hesap `spread-moves.ts`. RNG yalnız `s.hit` içindeki. Durum oyuncu nesnesine bağlı (`s.p`).
 */

const lv = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);

// ---------- Gruba Yaz / Herkese Yanıtla: çatallanan mesaj ----------

/** Dalın çıktığı yer: alan düşman (yaşıyorsa bugünkü yerinden, öldüyse düştüğü yerden iletilir). */
interface Node extends ForkAt {
  e: Enemy;
}
interface Wave {
  front: Node[];
  seen: Set<Enemy>;
  /** sıradaki kuşağa kalan süre (sn) */
  t: number;
  /** sıradaki kuşak (0 = ilk alan) */
  g: number;
  /** kuşak sınırı (Infinity = yok), kalan hedef */
  gens: number;
  left: number;
  split: number;
  dmg: number;
  id: string;
}
const WAVES = new WeakMap<object, Wave[]>();

const foe = (e: Enemy) => !e.dead && !e.ally && !e.hidden;

/** `f`'den `R` px içinde, duvarsız görülen ve mesajı almamış düşmanlar, yakından uzağa (ızgara sorgusu). */
function near(s: GameScene, f: ForkAt, seen: Set<Enemy>, R: number): Enemy[] {
  const out: { e: Enemy; d: number }[] = [];
  s.query(f.x, f.y - 6, R, (e) => {
    // kahramanın görmediğine de gitmez: dışarıdan yazılan mesaj odanın köşesini dönmesin (`room-solid.ts`)
    if (foe(e) && !seen.has(e) && reach(s, e)) out.push({ e, d: (e.x - f.x) ** 2 + (e.y - f.y) ** 2 });
  });
  return out.sort((a, b) => a.d - b.d).map((q) => q.e);
}

/** Mesaj `from`'dan `e`'ye ulaştı: hasar (kuşakla büyür), Bilginize Sunulur yavaşlatması, dal şimşeği. */
function deliver(
  s: GameScene,
  w: Wave,
  A: AimFork,
  M: ModFx | undefined,
  from: ForkAt,
  e: Enemy,
  y0: number,
) {
  brushBolt(
    s,
    w.id,
    [
      [from.x, from.y - y0],
      [e.x, e.y - 8],
    ],
    w.g,
  );
  const prev = s.hitFrom;
  if (s.room) s.hitFrom = { x: from.x, y: from.y }; // isabet dalın çıktığı yerden
  s.hit(e, w.dmg * forkMul(w.g, M?.grow ?? A.grow, A.growMax), 0, 0, w.id);
  if (s.room) s.hitFrom = prev;
  if (M?.ccSlow) s.query(e.x, e.y, M.ccR ?? 26, (o) => slowBy(o, M.ccSlow!, M.ccT ?? 2));
}

/** Dalgayı bir kuşak ilerletir; bitti mi. */
function spread(s: GameScene, w: Wave, A: AimFork, M: ModFx | undefined): boolean {
  for (const n of w.front)
    if (!n.e.dead) {
      n.x = n.e.x;
      n.y = n.e.y;
    }
  const R = A.hop * s.p.areaMul,
    hits = w.g < w.gens ? forkGen(w.front, (f) => near(s, f, w.seen, R), w.seen, w.split, w.left) : [];
  if (!hits.length) return true;
  // önce bütün dallar seçildi, sonra vurulur (ölen düşman kuşağın geri kalanını değiştirmesin)
  const front: Node[] = hits.map(({ to }) => ({ e: to, x: to.x, y: to.y }));
  for (const h of hits) deliver(s, w, A, M, h.from, h.to, 8);
  w.front = front;
  w.left -= hits.length;
  w.g++;
  return w.left <= 0 || w.g >= w.gens;
}

/** Faz D m2 Son Okuyan Sorumlu: mesajı en son alan patlar (dalga başına bir). */
function lastBoom(s: GameScene, w: Wave, A: AimFork, M: ModFx) {
  const L = w.front[w.front.length - 1],
    R = M.lastBoom! * s.p.areaMul,
    dmg = w.dmg * forkMul(w.g, M.grow ?? A.grow, A.growMax) * (M.lastMul ?? 1);
  if (!L) return;
  s.query(L.x, L.y - 4, R, (e) => s.hit(e, dmg, e.x - L.x, e.y - L.y, w.id, true));
  s.addFx({ k: 'ring', x: L.x, y: L.y - 4, R, T: 0.3, c: 0x8fb8ff });
}

/**
 * Çatallanan mesaj. Profilde yoksa `false` (bugünkü zincir). En yakındakine (boss önce) gider, `gap` sn sonra her
 * alandan almamış en yakın `split` kişiye bölünür; `gen` kuşak (0 = sınırsız) ya da `cap` hedefte biter. Değiştiriciler:
 * Geniş Katılımlı (`jAdd` hedef + bir kuşak, büyüme yok), Son Okuyan Sorumlu (`lastBoom`), Bilginize Sunulur (`ccSlow`).
 */
export function forkFire(s: GameScene, id: string, i: number, dt: number, M: ModFx | undefined): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'fork') return false;
  const p = s.p;
  let list = WAVES.get(p);
  if (!list) WAVES.set(p, (list = []));
  for (let k = 0; k < list.length; k++) {
    const w = list[k];
    w.t -= dt;
    if (w.t > 1e-9) continue;
    w.t += A.gap;
    if (!spread(s, w, A, M)) continue;
    if (M?.lastBoom) lastBoom(s, w, A, M);
    list.splice(k--, 1);
  }
  if (s.wt[id] > 0) return true;
  const t = s.nearest(p.x, p.y, 1, A.range)[0];
  if (!t) {
    s.wt[id] = 0.2; // menzilde kimse yok: kısa aralıkla yokla
    return true;
  }
  const W = WD[id],
    add = (s.perks.etiketle ?? 0) + (M?.jAdd ?? 0),
    gen = lvOf(A.gen, i),
    w: Wave = {
      front: [{ e: t, x: t.x, y: t.y }],
      seen: new Set([t]),
      t: A.gap,
      g: 0,
      gens: gen > 0 ? gen + (add > 0 ? 1 : 0) : Infinity,
      left: lvOf(A.cap, i) + add - 1,
      split: lvOf(A.split, i),
      dmg: lv(W.dmg, i) * (M?.dmgMul ?? 1),
      id,
    };
  deliver(s, w, A, M, p, t, 12);
  w.g = 1;
  list.push(w);
  Sound.weapon(id, s.persona);
  s.attackAnim();
  s.wt[id] = lv(W.cd, i) * p.cdMul;
  return true;
}

// ---------- Kopyalar / Ajans: izini süren dublör ----------

/** Dublörün çizimi (`weapons.ts`: bugünkü kopya karesi, saydamlığı, animasyonları). */
export interface ShadeLook {
  make(s: GameScene, x: number, y: number): Phaser.GameObjects.Sprite;
  play(s: GameScene, img: Phaser.GameObjects.Sprite, a: 'idle' | 'walk' | 'attack'): void;
  alpha: number;
}
interface Shade {
  x: number;
  y: number;
  /** kalan ömür (Infinity = kalıcı), yaş */
  t: number;
  age: number;
  /** sıradaki vuruşa kalan */
  hit: number;
  /** Paravan: boss'u çekme süresi */
  lure: number;
  img: Phaser.GameObjects.Sprite;
}
const SHADES = new WeakMap<object, { trail: Trail; list: (Shade | undefined)[] }>();

/** Faz D m3 Paravan: boss için en yakın yem dublör, yoksa null (`weapons.ts kopyaLure` sorar). */
export function shadowLure(s: GameScene, e: Enemy): { x: number; y: number } | null {
  let best: Shade | null = null,
    bd = Infinity;
  for (const c of SHADES.get(s.p)?.list ?? []) {
    if (!c || !(c.lure > 0)) continue;
    const d = (c.x - e.x) ** 2 + (c.y - e.y) ** 2;
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

/** Küçük savurma: `e`'yi `c`'den `d` px uzağa kaydırır (oda fiziğinde duvardan geçmez). */
function shove(s: GameScene, e: Enemy, c: ForkAt, d: number) {
  const dx = e.x - c.x,
    dy = e.y - c.y,
    D = Math.hypot(dx, dy) || 1;
  if (s.room) s.room.push(e, (dx / D) * d, (dy / D) * d);
  else {
    e.x += (dx / D) * d;
    e.y += (dy / D) * d;
  }
}

/**
 * İzini süren dublörler. Profilde yoksa `false` (bugünkü kopyalar). `k`. dublör kahramanın yürüdüğü yolda
 * `gap0 + gap × k` px geride; `every` sn'de bir çevresindekine (`wd.json r`) vurur. Silah her atışta (`wd.json cd`)
 * eksik dublörü çıkarır (etraf boşken ilk kez çıkmaz: `weapon-hold.ts`), duranın ömrünü (`life`) yeniler; `life` 0
 * (Ajans) kalıcı. Değiştiriciler: Yakın Takip
 * (`closeGap` × aralık, `closeEvery` × vuruş arası), Okuyunca İmha Et (ömrü biten ya da yenilenen patlar), Paravan
 * (yenilenince `lure` sn boss'u çeker), Çift Ajan (iki kat dublör, yarı ömür).
 */
export function shadowFire(
  s: GameScene,
  id: string,
  i: number,
  dt: number,
  M: ModFx | undefined,
  look: ShadeLook,
): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'shadow') return false;
  const p = s.p,
    W = WD[id];
  let st = SHADES.get(p);
  if (!st) SHADES.set(p, (st = { trail: new Trail(A.gap0 + A.gap * A.max), list: [] }));
  const { trail, list } = st;
  if (!trail.push(p.x, p.y)) trail.seed(p.x, p.y, p.dx, p.dy, (x, y) => !!s.walls?.solidAt(x, y));

  const forever = !(A.life > 0),
    life = forever ? Infinity : A.life * (M?.lifeMul ?? 1),
    n = Math.min(
      A.max,
      Math.max(1, Math.round((lvOf(A.n, i) + (p.nAdd ?? 0) + (s.perks.ekip ?? 0)) * (M?.nMul ?? 1))),
    ),
    back = (k: number) => (A.gap0 + A.gap * k) * (M?.follow ? A.closeGap : 1),
    every = A.every * (M?.follow ? A.closeEvery : 1),
    dmg = lv(W.dmg, i) * lvOf(A.mul, i),
    R = lv(W.r, i) * A.rMul * p.areaMul,
    at = { x: 0, y: 0 };
  const burn = (c: Shade) => {
    if (!M?.burnMul) return;
    const BR = R * (M.burnR ?? 1.6);
    s.query(c.x, c.y - 8, BR, (e) => s.hit(e, dmg * M.burnMul!, e.x - c.x, e.y - c.y, id, true));
    brushPop(s, id, c.x, c.y - 8, BR);
  };
  const born = (k: number) => {
    trail.at(back(k), p.x, p.y, at);
    list[k] = {
      x: at.x,
      y: at.y,
      t: life,
      age: 0,
      hit: 0,
      lure: M?.lure ?? 0,
      img: look.make(s, at.x, at.y),
    };
  };

  if (s.wt[id] <= 0) {
    for (let k = 0; k < n; k++) {
      const c = list[k];
      if (!c) {
        born(k);
        continue;
      }
      if (c.age > 0) burn(c);
      c.t = life;
      c.lure = M?.lure ?? 0;
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = lv(W.cd, i) * p.cdMul;
  }

  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    if (!c) continue;
    c.t = forever ? Infinity : Math.min(c.t, life) - dt;
    c.age += dt;
    c.hit -= dt;
    c.lure -= dt;
    if (c.t <= 0 || k >= n) {
      burn(c);
      c.img.destroy();
      list[k] = undefined;
      continue;
    }
    trail.at(back(k), p.x, p.y, at);
    const mx = at.x - c.x,
      my = at.y - c.y;
    c.x = at.x;
    c.y = at.y;
    if (c.hit <= 0) {
      let any = false;
      s.query(c.x, c.y - 8, R, (e) => {
        any = true;
        s.hit(e, dmg, e.x - c.x, e.y - c.y, id, true);
        if (A.push > 0 && flingable(e)) shove(s, e, c, A.push);
      });
      c.hit = every;
      if (any) {
        look.play(s, c.img, 'attack');
        brushTick(s, id, c.x, c.y - 8, R);
      }
    }
    if (!(c.img.anims?.isPlaying && c.img.anims.currentAnim?.key === 'kopya_attack'))
      look.play(s, c.img, Math.hypot(mx, my) > 0.05 ? 'walk' : 'idle');
    if (Math.abs(mx) > 0.1) c.img.setFlipX(mx < 0);
    c.img
      .setPosition(Math.round(c.x), Math.round(c.y))
      .setDepth(c.y)
      .setAlpha(Math.min(look.alpha, c.t * 2, c.age * 6));
  }
  return true;
}
