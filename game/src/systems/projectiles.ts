import type Phaser from 'phaser';
import { WD } from '../data';
import { Sound } from './sound';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { slowBy } from './faz2';
import { shotPasses } from './boss-lead';
import { boomStep, type Boom } from './aim-modes';
import { brushCut, brushPop, brushTick } from './brush-view';
import { BRUSH } from '../art/brush-table';
import { SHOT_GROUND } from './room-solid';
import { Access } from '../ui/access';
import { S2_TEX } from '../art/s2-weapon-art';
import { KV_TRAIL_DT, PXFX_TEX, pxAt, pxDur, pxFrame, pxOrigin, type PxfxName } from '../art/pxfx';

/**
 * Oyuncu mermileri, ışınlar ve postlar. Prototipteki updShots() (v2-game.js 437–450) birebir.
 * Hepsi simülasyon adımında güncellenir (tween yok); sprite'lar yalnızca çizim içindir ve sync()'te konumlanır.
 */
export interface Shot {
  k: 'latte' | 'atas' | 'kv' | 'altinkv' | 'hbub' | 'gul' | 'zimba';
  /** silah kimliği (istatistik, Bedo öğrenmesi) */
  w: string;
  x: number;
  y: number;
  dmg: number;
  dead?: boolean;
  spr: Phaser.GameObjects.Sprite;
  // latte (kavisli atış)
  sy?: number;
  tx?: number;
  ty?: number;
  t?: number;
  T?: number;
  r?: number;
  // düz mermi
  vx?: number;
  vy?: number;
  life?: number;
  L?: number;
  pierce?: number;
  hit?: Set<object>;
  rot?: number;
  spin?: boolean;
  boom?: boolean;
  back?: boolean;
  /** Faz 2 Tadil (R10). Ataş B: isabette bu yarıçapta vurulmamış en yakına seker (sekme sayısı = delme) */
  bounce?: number;
  /** Latte A: inişte ıslak zemin (R × sıçrama r, sn, tik hasarı × hasar, yavaşlatma oranı) */
  pud?: { R: number; life: number; dmg: number; slow: number };
  /** Latte B: inişten sonra bir kez başka hedefe (yarıçap px, hasar ×) */
  hop?: { R: number; dmg: number };
  /** kavisli atışın çıkış x'i (sıçrayan bardak: oyuncudan değil ilk inişten uçar) */
  sx?: number;
  /** Faz D Latte m3: kavis yok, düz mermi (sprite latte) */
  line?: boolean;
  /** Faz D Kartvizit m4 / Gül m1: isabette `conv` sn taraf değiştirme */
  conv?: number;
  /** Faz D Gül m3 (Fan Buluşması): isabette `pull` px içindeki sıradan düşmanlar isabet noktasına çekilir */
  pull?: number;
  /** T9b Altın Kartvizit izi: son parıltının uçuş yaşı (yalnız çizim; RNG ve isabete dokunmaz) */
  tr?: number;
  /** Nişan `boomerang` (`aim-modes.ts`): yavaşlayıp kahramana dönen kart; yoksa eski düz/`boom` yolu */
  bo?: Boom;
  /** Nişan `lob`: kavis yüksekliği (px); yoksa eski 18 */
  ah?: number;
  /** Elden çıkış payı (px, yalnız çizim): ilk `HAND_T` sn'de sıfıra iner; isabet, menzil ve yol aynı. `L` ister. */
  hand?: readonly [number, number];
}
/** Kavisli atış mı: `t`/`T` ile uçan bardak. Faz D Latte m3 (Sıra Beklemem, `line`) düz mermidir, kavis yok. */
export const isArc = (sh: Pick<Shot, 'k' | 'line'>) => sh.k === 'latte' && !sh.line;
export interface Beam {
  a: number;
  len: number;
  w: number;
  t: number;
  T: number;
  tick: number;
  dmg: number;
  id: string;
  big: boolean;
}
export interface Post {
  x: number;
  y: number;
  t: number;
  T: number;
  R: number;
  dmg: number;
  viral?: boolean;
  /** viral patlamasının çocuk kartı (T3: küçük `viral_card_mini` karesi) */
  mini?: boolean;
  id: string;
  done?: boolean;
  spr?: Phaser.GameObjects.Sprite;
}

/** Legacy Kod birikintisi: süre boyunca içindekileri yavaşlatır ve 0,4 sn'de bir vurur. */
export interface Puddle {
  x: number;
  y: number;
  R: number;
  t: number;
  life: number;
  tick: number;
  dmg: number;
  /** silah kimliği (legacy / monolit) */
  w?: string;
  /** Faz 2 Buzlu Zemin (Latte Tadil A): oranlı yavaşlatma (sabit ×0,55 yerine), buz rengi */
  slow?: number;
  ice?: boolean;
  /** Faz D Faks m3 (Arşiv Taşması): kâğıt yığını rengi */
  paper?: boolean;
  /** Faz D Legacy m3 (Her Şey Bağlı): izdeki başka her düşman başına tik hasarı +oran (en çok `linkCap`) */
  link?: number;
  linkCap?: number;
  /** Faz D Legacy m4 (Şimdilik Çalışıyor): `fuse` sn tik yok, sonra × `fuseMul` patlar ve söner */
  fuse?: number;
  fuseMul?: number;
  /** ilk tik geçti (yalnız çizim) */
  t0?: boolean;
  /** spagetti çizimi: göreli piksel noktaları (bir kez üretilir) */
  dots: [number, number, number][];
}
export function addPuddle(
  s: GameScene,
  q: Pick<Puddle, 'x' | 'y' | 'R' | 'life' | 'dmg' | 'w' | 'slow' | 'ice'> &
    Partial<Pick<Puddle, 'paper' | 'link' | 'linkCap' | 'fuse' | 'fuseMul'>>,
) {
  const dots: [number, number, number][] = [];
  for (let k = 0; k < 7; k++) {
    let x = (s.rng.next() - 0.5) * q.R * 1.5,
      y = (s.rng.next() - 0.5) * q.R;
    for (let j = 0; j < 8; j++) {
      x += Math.cos(k + j * 1.3) * 2;
      y += Math.sin(k * 2 + j) * 1.2;
      dots.push([
        Math.round(x),
        Math.round(y),
        q.ice
          ? k % 3
            ? 0xcfeeff
            : 0x8fd3f4
          : q.paper
            ? k % 3
              ? 0xf4f0e6
              : 0xc9c1b0
            : k % 3
              ? 0xe9c46a
              : 0xc98f2a,
      ]);
    }
  }
  // S3 Süre pasifi (Mülakat): birikinti ömrü × durMul; pasifsiz (çarpan 1) aynı nesne
  const dm = s.p?.durMul ?? 1;
  s.puddles.push({ ...q, ...(dm !== 1 ? { life: q.life * dm } : {}), t: 0, tick: 0, dots });
  if (s.puddles.length > 40) s.puddles.splice(0, s.puddles.length - 40);
}
export function updatePuddles(s: GameScene, dt: number) {
  for (const c of s.puddles) {
    c.t += dt;
    if (c.fuse) {
      // Legacy m4: iz susar, `fuse` sn sonra patlar (bir kez) ve söner
      if (c.t >= c.fuse) {
        const R = c.R * 1.3,
          dmg = c.dmg * (c.fuseMul ?? 1);
        s.query(c.x, c.y - 4, R, (e) => s.hit(e, dmg, e.x - c.x, e.y - c.y, c.w ?? 'legacy'));
        brushPop(s, c.w ?? 'legacy', c.x, c.y - 4, R);
        c.t = c.life;
      }
      continue;
    }
    c.tick -= dt;
    if (c.tick > 0) continue;
    c.tick = 0.4;
    // Legacy m3: izdeki düşman sayısı kadar paylaşılan hasar
    let n = 0,
      got = false;
    if (c.link) s.query(c.x, c.y - 4, c.R, () => n++);
    const mul = c.link ? 1 + c.link * Math.min(c.linkCap ?? 4, Math.max(0, n - 1)) : 1;
    s.query(c.x, c.y - 4, c.R, (e) => {
      got = true;
      if (c.dmg > 0) s.hit(e, c.dmg * mul, 0, 0, c.w ?? 'legacy', true);
      if (c.slow) slowBy(e, c.slow, 0.5);
      else e.slow = Math.max(e.slow || 0, 0.5);
    });
    // çizim: iz ilk basıldığında ve birini yakaladığı her tikte bloklar geri sarılır
    if (c.dmg > 0 && BRUSH[c.w ?? 'legacy']?.shape === 'code') {
      if (!c.t0) brushPop(s, c.w ?? 'legacy', c.x, c.y - 4, c.R);
      else if (got) brushTick(s, c.w ?? 'legacy', c.x, c.y - 4, c.R);
      c.t0 = true;
    }
  }
  s.puddles = s.puddles.filter((c) => c.t < c.life);
}

/** Gül m3: `R` px içindeki sıradan düşmanları (x, y)'ye çeker (itme kanalı; boss/hat/segment hariç) */
function pullTo(s: GameScene, x: number, y: number, R: number, skip: Enemy) {
  s.query(x, y, R, (o) => {
    if (o === skip || o.boss || o.line || o.seg) return;
    const dx = x - o.x,
      dy = y - o.y,
      L = Math.hypot(dx, dy) || 1;
    o.kbx += (dx / L) * Math.min(80, L * 3);
    o.kby += (dy / L) * Math.min(80, L * 3);
  });
}

/**
 * Faz D Kartvizit m4 (Bağlantı Kuruldu): vurulan sıradan düşman `sec` sn taraf değiştirir (silah işlemez, dokunmaz;
 * Nuri'nin ulti tarafı gibi). Boss, segment ve hat düşmanı hariç. Süre dolunca `convTick` geri çevirir.
 */
const CONV = new WeakMap<GameScene, { e: Enemy; until: number; by?: string }[]>();
/** `by`: çeviren silah (S2 Gül imzası kendi müttefiklerini bulur: `convAllies`); çağrı sırası ve kural aynı. */
export function convert(s: GameScene, e: Enemy, sec: number, by?: string): boolean {
  if (e.dead || e.ally || e.boss || e.seg || e.line || !(sec > 0)) return false;
  e.ally = true;
  e.allyTo = null;
  const list = CONV.get(s) ?? [];
  list.push({ e, until: s.rt + sec, by });
  CONV.set(s, list);
  return true;
}
/** `by` silahının çevirdiği, hâlâ tarafında olan düşmanlar (S2 Gül: saldırı ve kalp işareti). */
export const convAllies = (s: GameScene, by: string): Enemy[] =>
  (CONV.get(s) ?? []).filter((c) => c.by === by && c.e.ally && !c.e.dead).map((c) => c.e);
export function convTick(s: GameScene) {
  const list = CONV.get(s);
  if (!list?.length) return;
  const keep = list.filter((c) => {
    if (c.e.dead) return false;
    if (s.rt < c.until) return true;
    c.e.ally = false;
    return false;
  });
  CONV.set(s, keep);
}

/**
 * T3 PixelLab mermisi: latte bardağı (evrimi Venti ayrı bardak) `pxfx` dokusunda 4 kare döngü; diğer mermiler atlas
 * `<k>_0`. Saf (test).
 */
export function shotPx(sh: Pick<Shot, 'k' | 'w'>): PxfxName | null {
  // T9b: dönen kart (4 kare, rot yok), "yazıyor…" balonu; evrimler kendi karesi
  if (sh.k === 'kv') return 'kv_proj';
  if (sh.k === 'altinkv') return 'altinkv_proj';
  if (sh.k === 'hbub') return WD[sh.w]?.sure ? 'hallettik_proj' : 'hbub_proj';
  if (sh.k !== 'latte') return null;
  return sh.w !== 'latte' && WD[sh.w]?.base === 'latte' ? 'venti_proj' : 'latte_proj';
}

/** T9b Legacy/Monolit kod çukuru (PixelLab şeridi) mi: buzlu zemin (Latte A) ve kâğıt yığını (Faks m3) eski çizimde. */
export const codePool = (c: Pick<Puddle, 'w' | 'ice' | 'paper'>) =>
  !c.ice && !c.paper && (!c.w || (WD[c.w]?.base ?? c.w) === 'legacy');
/** Elden çıkan merminin gerçek yoluna oturma süresi (sn) */
export const HAND_T = 0.2;
/** Merminin uçuş yaşı (sn): kare döngüsü için (kavisli `t`, düz `L − life`). */
const shotAge = (sh: Shot) => (isArc(sh) ? (sh.t ?? 0) : (sh.L ?? 0) - (sh.life ?? 0));
/** T9b: Altın Kartvizit uçarken (dönüşte de) 2 karede bir parıltı bırakır; ömrü 0,2 sn → kart başına en çok 2 canlı. */
function kvTrail(s: GameScene, sh: Shot) {
  const age = shotAge(sh);
  if (!Number.isFinite(age) || age - (sh.tr ?? -Infinity) < KV_TRAIL_DT) return;
  sh.tr = age;
  s.pxSpark?.('altinkv_spark', sh.x, sh.y);
}
/** Post kartı karesi (T3): lipost_0 (logolu kutu, marka riski) yerine yazısız kart; viral çocuğu mini kart. */
export const postPx = (q: Pick<Post, 'mini'>): PxfxName => (q.mini ? 'viral_card_mini' : 'post_proj');

/**
 * T3 isabet efekti (`Fx` `px`): eski kod halkasının yerine geçer (çift halka yok); karakterlerle aynı ölçekte (×1:
 * fxUp ya da alana göre büyütme yok, Cenk 2026-12-13 "kötü gözüküyor"). Düşman ve kahramanla ayak sırasında çizilir:
 * `feet` (hedefin ayak y'si) derinliği → vurulan düşmanın hemen önünde (sıçrama okunur), daha aşağıdaki kahramanın
 * arkasında. Hasar alanı değişmez (`r` yalnız bilgi).
 */
export function hitPx(
  s: Pick<GameScene, 'addFx'>,
  px: PxfxName,
  x: number,
  y: number,
  r: number,
  feet: number,
) {
  s.addFx({ k: 'px', px, x, y, R: r, T: pxDur(px), sc: 1, layer: 'top', feet });
}

export function addShot(s: GameScene, shot: Omit<Shot, 'spr'>): Shot {
  const px = shotPx(shot),
    spr = px
      ? s.add
          .sprite(shot.x, shot.y, PXFX_TEX, pxFrame(px, 0))
          .setDepth(1e5)
          .setOrigin(...pxOrigin(px))
      : s.add
          .sprite(shot.x, shot.y, shot.k === 'zimba' ? S2_TEX : 'sp', `${shot.k}_0`) // S2: kodla çizilen kare
          .setDepth(1e5)
          .setOrigin(0.5);
  const full = { ...shot, spr } as Shot;
  // S3 Mermi Hızı pasifi (Mülakat): düz mermi (bumerang/geri dönen hariç) hızı; pasifsiz çarpan 1, dokunulmaz
  const ms = s.p?.projSpd ?? 1;
  if (ms !== 1 && full.vx !== undefined && full.vy !== undefined && !full.bo && !full.boom) {
    full.vx *= ms;
    full.vy *= ms;
  }
  s.shots.push(full);
  return full;
}

export function addPost(s: GameScene, q: Post) {
  const px = postPx(q);
  q.spr = s.add
    .sprite(q.x, q.y, PXFX_TEX, pxFrame(px, 0))
    .setDepth(1e5)
    .setOrigin(...pxOrigin(px));
  s.posts.push(q);
}

export function updateShots(s: GameScene, dt: number) {
  const p = s.p,
    rm = s.room;
  for (const sh of s.shots) {
    if (isArc(sh)) {
      sh.t! += dt;
      // oda fiziği: kavisli bardağın yer izdüşümü duvar/cama değince söner (duvarın üstünden aşmaz)
      if (rm) {
        const u = Math.min(1, sh.t! / sh.T!),
          x0 = sh.sx ?? p.x;
        if (rm.wallAt(x0 + (sh.tx! - x0) * u, sh.sy! + (sh.ty! - sh.sy!) * u + SHOT_GROUND)) {
          rm.stat.shot++;
          sh.dead = true;
          continue;
        }
      }
      if (sh.t! >= sh.T!) {
        sh.dead = true;
        const tx = sh.tx!,
          ty = sh.ty!;
        const got = new Set<Enemy>();
        let boss = false;
        s.query(tx, ty, sh.r!, (e) => {
          got.add(e);
          boss ||= !!e.boss;
          s.hit(e, sh.dmg, e.x - tx, e.y - ty, sh.w ?? 'latte');
        });
        brushPop(s, sh.w ?? 'latte', tx, ty, sh.r!, boss); // sıçrama: dış kenarı hasar yarıçapı
        if (sh.pud)
          addPuddle(s, {
            x: tx,
            y: ty + 8,
            R: sh.r! * sh.pud.R,
            life: sh.pud.life,
            dmg: sh.dmg * sh.pud.dmg,
            w: sh.w,
            slow: sh.pud.slow,
            ice: true,
          });
        if (sh.hop) latteHop(s, sh, got);
      }
      continue;
    }
    if (sh.k === 'hbub') {
      // söz balonu: düz uçar, ilk değdiği yerde patlar; %20 "Sonra bakarız" (hiçbir şey olmaz)
      sh.x += sh.vx! * dt;
      sh.y += sh.vy! * dt;
      sh.life! -= dt;
      if (sh.life! <= 0 || wallKill(s, sh)) {
        sh.dead = true;
        continue;
      }
      let touched = false;
      s.query(sh.x, sh.y, 4, (e) => (touched ||= !shotPasses(e))); // BL3: maiyete değince patlamaz
      if (!touched) continue;
      sh.dead = true;
      // HALLETTİK (evrim): söz her zaman tutulur
      if (!WD[sh.w ?? '']?.sure && s.rng.next() < 0.2)
        s.floatText(sh.x, sh.y - 10, 'Sonra bakarız', '#b9bec8');
      else {
        const x = sh.x,
          y = sh.y;
        let boss = false;
        s.query(x, y, sh.r!, (e) => {
          boss ||= !!e.boss;
          s.hit(e, sh.dmg, e.x - x, e.y - y, sh.w ?? 'hallederiz');
        });
        brushPop(s, sh.w ?? 'hallederiz', x, y, sh.r!, boss); // balon patlar, onay tiki kalır
        if (s.rng.next() < 0.1) s.floatText(x, y - 12, 'Hallettik', '#5be0a3');
      }
      continue;
    }
    if (sh.bo) {
      // nişan bumerangı: gidişte yavaşlar, dönüşte kahramana gelir; dönüş anında aynı düşman yeniden vurulabilir
      if (boomStep(sh, p.x, p.y - 12, dt)) {
        sh.hit = new Set();
        if (sh.bo.pierce !== null) sh.pierce = sh.bo.pierce;
      }
      if (sh.dead || wallKill(s, sh)) {
        sh.dead = true;
        continue;
      }
      if (sh.spin) sh.rot! += dt * 14;
      shotTouch(s, sh);
      continue;
    }
    if (sh.boom && !sh.back && sh.life! < sh.L! / 2) {
      sh.back = true;
      sh.hit = new Set();
    }
    if (sh.back) {
      const dx = p.x - sh.x,
        dy = p.y - 12 - sh.y,
        d = Math.hypot(dx, dy) || 1;
      sh.vx = (dx / d) * 190;
      sh.vy = (dy / d) * 190;
      if (d < 8) {
        sh.dead = true;
        continue;
      }
    }
    if (sh.spin) sh.rot! += dt * 14;
    sh.x += sh.vx! * dt;
    sh.y += sh.vy! * dt;
    sh.life! -= dt;
    if ((sh.life! <= 0 && !sh.back) || sh.life! < -3 || wallKill(s, sh)) {
      sh.dead = true;
      continue;
    }
    if (sh.k === 'altinkv') kvTrail(s, sh);
    shotTouch(s, sh);
  }
  for (const sh of s.shots) if (sh.dead) sh.spr.destroy();
  s.shots = s.shots.filter((sh) => !sh.dead);
}

/** Oda fiziği: düz merminin yer noktası duvar/cam hücresinde mi (söner; kural yoksa hep false). */
function wallKill(s: GameScene, sh: Shot): boolean {
  const rm = s.room;
  if (!rm || !rm.wallAt(sh.x, sh.y + SHOT_GROUND)) return false;
  rm.stat.shot++;
  return true;
}

/** Düz merminin değdiği düşmanlar: isabet, delme, sekme (düz ve bumerang mermisi ortak). */
function shotTouch(s: GameScene, sh: Shot) {
  s.query(sh.x, sh.y, 3, (e) => {
    if (sh.dead || sh.hit!.has(e)) return;
    sh.hit!.add(e);
    s.hit(e, sh.dmg, sh.vx!, sh.vy!, sh.w);
    if (sh.k === 'kv' || sh.k === 'altinkv' || sh.k === 'gul')
      brushCut(
        s,
        sh.w ?? (sh.k === 'gul' ? 'gul' : 'kartvizit'),
        e.x,
        e.y - (e.boss ? 16 : 10),
        sh.vx!,
        sh.vy!,
        !!e.boss,
      );
    if (sh.conv) convert(s, e, sh.conv, sh.w);
    if (sh.pull) pullTo(s, e.x, e.y, sh.pull, e);
    if (shotPasses(e)) return; // BL3: maiyet mermiyi yemez (delip geçer), boss kalkansız
    if (--sh.pierce! <= 0) sh.dead = true;
    else if (sh.bounce) bounceShot(s, sh, e);
  });
}

/** Ataş Tadil B: `e`'den `bounce` px içindeki vurulmamış en yakın düşmana dön (yoksa düz devam). */
function bounceShot(s: GameScene, sh: Shot, from: Enemy) {
  let best: Enemy | null = null,
    bd = sh.bounce! * sh.bounce!;
  for (const o of s.en) {
    if (o.dead || o.ally || sh.hit!.has(o)) continue;
    const d = (o.x - from.x) ** 2 + (o.y - from.y) ** 2;
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  if (!best) return;
  const v = Math.hypot(sh.vx!, sh.vy!) || 170,
    a = Math.atan2(best.y - 8 - sh.y, best.x - sh.x);
  sh.vx = Math.cos(a) * v;
  sh.vy = Math.sin(a) * v;
  sh.rot = a;
  sh.life = Math.max(sh.life ?? 0, 0.6);
}
/** Latte Tadil B: ilk inişte vurulmayan, `hop.R` px içindeki en yakına ikinci (küçük) bardak; sıçrama bir kez. */
function latteHop(s: GameScene, sh: Shot, got: Set<Enemy>) {
  const tx = sh.tx!,
    ty = sh.ty!;
  let best: Enemy | null = null,
    bd = sh.hop!.R * sh.hop!.R;
  for (const o of s.en) {
    if (o.dead || o.ally || got.has(o)) continue;
    const d = (o.x - tx) ** 2 + (o.y - 8 - ty) ** 2;
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  if (!best) return;
  addShot(s, {
    k: 'latte',
    w: sh.w,
    x: tx,
    y: ty,
    sx: tx,
    sy: ty,
    tx: best.x,
    ty: best.y - 8,
    t: 0,
    T: Math.max(0.2, Math.hypot(best.x - tx, best.y - 8 - ty) / 130),
    dmg: sh.dmg * sh.hop!.dmg,
    r: sh.r,
  });
}

export function updateBeams(s: GameScene, dt: number) {
  const p = s.p;
  for (const b of s.beams) {
    b.t += dt;
    b.tick -= dt;
    if (b.tick > 0) continue;
    b.tick = 0.09;
    const ca = Math.cos(b.a),
      sa = Math.sin(b.a),
      ox = p.x,
      oy = p.y - 12;
    for (const e of s.en) {
      if (e.dead) continue;
      const rx = e.x - ox,
        ry = e.y - 8 - oy,
        along = rx * ca + ry * sa;
      if (along < 0 || along > b.len) continue;
      if (Math.abs(-rx * sa + ry * ca) < b.w / 2 + (e.r || 6) * 0.7) s.hit(e, b.dmg, 0, 0, b.id, true);
    }
  }
  s.beams = s.beams.filter((b) => b.t < b.T);
}

export function updatePosts(s: GameScene, dt: number) {
  // İndeksle dönülür: viral çocuklar aynı adımda listeye eklenir ve prototipteki gibi bu adımda da ilerler.
  for (let i = 0; i < s.posts.length; i++) {
    const q = s.posts[i];
    q.t += dt;
    if (q.t < q.T || q.done) continue;
    q.done = true;
    s.query(q.x, q.y - 6, q.R, (e) => s.hit(e, q.dmg, e.x - q.x, e.y - q.y, q.id));
    hitPx(s, q.viral ? 'viral_split' : 'post_hit', q.x, q.y - 4, q.R, q.y); // kartın indiği nokta
    Sound.weapon(q.id, s.persona);
    if (q.viral)
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + s.rng.next();
        addPost(s, {
          x: q.x + Math.cos(a) * q.R * 0.9,
          y: q.y + Math.sin(a) * q.R * 0.6,
          t: 0,
          T: 0.35,
          R: q.R * 0.6,
          dmg: q.dmg * 0.6,
          id: q.id,
          mini: true,
        });
      }
  }
  for (const q of s.posts) if (q.done) q.spr?.destroy();
  s.posts = s.posts.filter((q) => !q.done);
}

/** Çizim pozu (saf): ekran konumu, dönüş, aynalama. */
export interface ShotPose {
  x: number;
  y: number;
  rot: number;
  flip: boolean;
}
/**
 * Merminin çizim pozu (saf, Phaser yok). Kavisli latte prototip gibi x'te başlangıçtan değil oyuncunun o anki
 * konumundan (`px`) hedefe ilerler; düz mermiler kendi konumunda, dönüş 45°'ye yuvarlı. Simülasyonla aynı ayrım
 * (`isArc`): düz latte'ye kavis formülü uygulanırsa `t`/`T` yok → NaN konum → mermi görünmez (H1).
 */
export function shotPose(sh: Shot, px: number): ShotPose {
  if (isArc(sh)) {
    const u = sh.t! / sh.T!,
      x0 = sh.sx ?? px,
      x = x0 + (sh.tx! - x0) * u,
      y = sh.sy! + (sh.ty! - sh.sy!) * u - Math.sin(u * Math.PI) * (sh.ah ?? 18);
    return { x: Math.round(x), y: Math.round(y), rot: 0, flip: Math.floor(u * 8) % 2 === 0 };
  }
  const rot = sh.k === 'hbub' ? 0 : Math.round((sh.rot ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
  const q = sh.hand ? Math.max(0, 1 - shotAge(sh) / HAND_T) : 0,
    [hx, hy] = sh.hand ?? [0, 0];
  return { x: Math.round(sh.x + hx * q), y: Math.round(sh.y + hy * q), rot, flip: false };
}

/** Çizim: sprite konumları (simülasyondan sonra, her karede bir kez). */
export function syncProjectiles(s: GameScene) {
  const p = s.p,
    F = s.fxUp, // FB7: mermi görseli bir basamak iri (isabet yarıçapı değişmez)
    VA = Access.vfxAlpha; // Ayarlar → Efekt saydamlığı (1 = bugünkü görünüm)
  for (const sh of s.shots) {
    if ((VA !== 1 || sh.spr.alpha < 1) && sh.spr.alpha !== VA) sh.spr.setAlpha(VA); // varsayılanda dokunmaz
    const q = shotPose(sh, p.x),
      px = shotPx(sh),
      k = px ? 1 : F; // T3: PixelLab karesi karakterlerle aynı ölçekte (fxUp yok)
    if (sh.spr.scaleX !== k) sh.spr.setScale(k);
    if (px) {
      // T3: bardak dönüşü karelerde (aynalama/dönüş yok), 4 kare döngü
      const fr = pxAt(px, shotAge(sh));
      if (sh.spr.frame?.name !== fr) sh.spr.setFrame(fr);
      sh.spr.setPosition(q.x, q.y);
    } else if (isArc(sh)) sh.spr.setPosition(q.x, q.y).setFlipX(q.flip);
    else if (sh.k === 'hbub') sh.spr.setPosition(q.x, q.y);
    else sh.spr.setPosition(q.x, q.y).setRotation(q.rot);
  }
  // T3: post kartı / viral mini kart PixelLab karesi, karakterlerle aynı ölçek (fxUp yok); iniş noktasının ayak
  // sırasında (kahramanın arkasına inen kart onu örtmez)
  for (const q of s.posts) {
    if (q.spr && (VA !== 1 || q.spr.alpha < 1) && q.spr.alpha !== VA) q.spr.setAlpha(VA);
    q.spr?.setPosition(Math.round(q.x), Math.round(q.y - 4 - 40 * (1 - q.t / q.T))).setDepth(q.y);
  }
}
