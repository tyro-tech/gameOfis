import { WD, type ModFx } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { Sound } from './sound';
import { aimDef, aimFor, lvOf, type AimBounce, type AimCharm, type AimCounter } from './aim-modes';
import { bounceStep, flingStep, launchVel, reflectOff, viewBox, type Flight, type Tray } from './sig-moves';
import { SHOT_GROUND, reach } from './room-solid';
import { addShot, convAllies } from './projectiles';
import { S2_TEX } from '../art/s2-weapon-art';
import { brushCut, brushHit, brushMini, brushRing, brushTrail } from './brush-view';

/**
 * İmza silahı ilk dalga, sahne tarafı (Cenk 2026-12-18 "Önce Timur + Murat"; `docs/design/2026-12-18-signature-weapons.md`).
 * Saf hesap `sig-moves.ts`, sayılar `modes.json aims` (`by: 'counter'` / `'bounce'`). `weapons.ts` Avuç İçi ve Tepsi
 * Turu başında tek satır: run'ın profilinde (`aimFor(s.cfg)`, bugün yalnız Mülakat Günü) silah kimliği bu desendeyse
 * yeni davranış çalışır ve `true` döner; yoksa `false`, silah bugünkü yoluyla bayt bayt aynı (Hikâye, Fazla Mesai).
 * Silah id'si, evrimi, kart bağları, hasar/bekleme verisi (`wd.json`) aynı; mod hasar/bekleme çarpanı `banRules`.
 * RNG: yalnız `s.hit` içindeki (bugünkü vuruşla aynı); desen kendisi zar atmaz.
 *
 * Durum oyuncu nesnesine bağlı (`s.p` her run yeni): sahne yeniden başlayınca eski uçuş/tepsi taşınmaz.
 */

const lv = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);

/** Fırlatılabilir mi: sıradan, canlı, özel hareketi olmayan düşman (boss, kuyruk, hat, kuşatma, Sizi, kene hariç). */
export const flingable = (e: Enemy): boolean =>
  !e.dead && !e.ally && !e.boss && !e.seg && !e.line && !e.form && !e.sizi && !e.latched;

interface Fling {
  e: Enemy;
  f: Flight;
  /** çarptıkları (bir kez) */
  hit: Set<Enemy>;
  /** kalan çarpma hakkı */
  left: number;
  /** zincir kuşağı (0 = yumruk) */
  gen: number;
  dmg: number;
  id: string;
  /** konma sersemi (Tadil "Bir Adım Geri") */
  land: number;
}

const FLINGS = new WeakMap<object, Fling[]>();
const TRAYS = new WeakMap<object, Map<string, Tray[]>>();

/** Uçuşu başlat: düşman `dx, dy` yönünde fırlar, uçuş boyunca sersem (kendi yürümez, temas etmez). */
function launch(
  list: Fling[],
  e: Enemy,
  dx: number,
  dy: number,
  A: AimCounter,
  o: Omit<Fling, 'e' | 'f' | 'hit' | 'left'>,
) {
  if (list.some((l) => l.e === e)) return;
  const v = launchVel(dx, dy, A.spd);
  e.kbx = 0;
  e.kby = 0;
  e.stun = Math.max(e.stun, A.fly);
  e.flash = Math.max(e.flash, 0.05);
  list.push({
    e,
    f: { vx: v.vx, vy: v.vy, t: 0, T: A.fly },
    hit: new Set([e]),
    left: Math.max(0, A.pierce),
    ...o,
  });
}

/** Uçanları ilerlet: konum, çarpma, zincir. Her adım (bekleme sürerken de). */
function flyStep(s: GameScene, list: Fling[], A: AimCounter, areaMul: number, dt: number) {
  for (let k = 0; k < list.length; k++) {
    const l = list[k],
      e = l.e;
    if (e.dead) {
      list.splice(k--, 1);
      continue;
    }
    const st = flingStep(l.f, dt);
    let wall = false;
    if (Number.isFinite(st.dx) && Number.isFinite(st.dy)) {
      if (s.room)
        wall = s.room.push(e, st.dx, st.dy) !== 0; // oda fiziği: fırlayan düşman duvarda durur
      else {
        e.x += st.dx;
        e.y += st.dy;
      }
    }
    // beyaz parlama yalnız fırlatma anında (`launch`): uçarken rengiyle görünür, uçtuğunu arkasındaki tel söyler
    if (l.left > 0)
      s.query(e.x, e.y - 6, A.hitR * areaMul, (o) => {
        if (l.left <= 0 || l.hit.has(o) || o === e || o.dead) return;
        l.hit.add(o);
        l.left--;
        s.hit(o, l.dmg * A.ratio, l.f.vx, l.f.vy, l.id, true);
        brushMini(s, l.id, o.x, o.y - 10);
        if (A.chain > l.gen && flingable(o)) {
          launch(list, o, l.f.vx, l.f.vy, A, { gen: l.gen + 1, dmg: l.dmg, id: l.id, land: l.land });
          brushTrail(s, l.id, o, l.f.vx, l.f.vy, A.fly);
        }
      });
    if (st.done || wall) {
      if (l.land > 0 && !e.dead) e.stun = Math.max(e.stun, l.land);
      list.splice(k--, 1);
    }
  }
}

/**
 * Karşı darbe (Avuç İçi / Tek Ders). Profilde yoksa `false` (bugünkü Avuç İçi). Değiştiriciler: Üç Kere Anlatırım
 * (`triple`) aynı hedefe hızlı darbeler, sonra fırlatır; Bir Adım Geri (`shove`) konunca `stunT` sersem; Duran
 * Kazanır (`stand`) dururken hedef çevresine şok halkası.
 */
export function counterFire(s: GameScene, id: string, i: number, dt: number, M: ModFx | undefined): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'counter') return false;
  const p = s.p;
  let list = FLINGS.get(p);
  if (!list) FLINGS.set(p, (list = []));
  flyStep(s, list, A, p.areaMul, dt);
  if (s.wt[id] > 0) return true;
  const W = WD[id],
    ts = s.nearest(p.x, p.y, lv(W.n, i) + (s.perks.ustalik ?? 0), A.reach * p.areaMul);
  if (!ts.length) {
    s.wt[id] = 0.1; // kimse değmiyor: kısa aralıkla yokla
    return true;
  }
  const dmg = lv(W.dmg, i) * (M?.dmgMul ?? 1),
    R = lv(W.r, i) * p.areaMul;
  for (const t of ts) {
    if (t.dead) continue;
    const dx = t.x - p.x,
      dy = t.y - p.y;
    if (M?.triple)
      for (let k = 0; k < M.triple && !t.dead; k++) s.hit(t, dmg * (M.tripleMul ?? 0.45), dx, dy, id, k > 0);
    else s.hit(t, dmg, dx, dy, id);
    if (!M?.triple && !M?.shove)
      // bugünkü Avuç İçi sıçraması aynen: hedef çevresine `splash` × hasar + kısa sersem (uçanlar hariç)
      s.query(t.x, t.y - 8, R, (e) => {
        if (e === t || list.some((l) => l.e === e)) return;
        s.hit(e, dmg * A.splash, e.x - t.x, e.y - t.y, id, true);
        if (!e.boss) e.stun = Math.max(e.stun, 0.3);
      });
    if (flingable(t)) {
      launch(list, t, dx, dy, A, { gen: 0, dmg, id, land: M?.shove ? (M.stunT ?? 0.8) : 0 });
      brushTrail(s, id, t, dx, dy, A.fly);
    }
    if (M?.stand && !p.moving) {
      const R2 = R * M.stand;
      s.query(t.x, t.y - 8, R2, (e) => {
        if (e !== t) s.hit(e, dmg * (M.standMul ?? 0.5), e.x - t.x, e.y - t.y, id, true);
      });
      brushRing(s, id, t.x, t.y - 8, R2, true);
    }
    brushHit(s, id, t.x, t.y - 8, R, dx, dy, !!t.boss, t !== ts[0]);
  }
  Sound.weapon(id, s.persona);
  s.attackAnim();
  s.wt[id] = lv(W.cd, i) * p.cdMul;
  return true;
}

/**
 * Düz giden tepsinin izi, yörünge izi (`orbit[].tr`, GameScene çizer: 2 ve 4 adım önceki nokta) biçiminde: çok büyük
 * yarıçaplı yayın teğeti hız yönünde, böylece iz noktaları düz çizgide tepsinin arkasına düşer. Çizim için; sahneye
 * yeni alan eklemeden.
 */
const TRAIL_R = 1e4;
function lineTrail(t: Tray, dt: number) {
  const ky = t.vy / 0.8, // yörünge izi dikeyi 0,8 ile basar
    k = Math.hypot(t.vx, ky);
  if (!(k > 1e-6) || !(dt > 0)) return undefined;
  const a = Math.atan2(-t.vx / k, ky / k);
  return {
    a,
    R: TRAIL_R,
    cx: t.x - Math.cos(a) * TRAIL_R,
    cy: t.y - 0.8 * Math.sin(a) * TRAIL_R,
    da: (k * dt) / TRAIL_R,
  };
}

/** Tepsinin sıradaki hedefi: değdiğinden başka, canlı; bekleme süresi dolmuş olan önce (boss `nearest` sırasında önde). */
function nextFoe(s: GameScene, t: Tray, not: Enemy, R: number): Enemy | null {
  let late: Enemy | null = null;
  for (const e of s.nearest(t.x, t.y, 4, R)) {
    if (e === not || e.dead) continue;
    if ((e.pt ?? 0) <= s.rt) return e;
    late ??= e;
  }
  return late;
}

/**
 * Oda fiziği: tepsi duvar/camdan seker; kahramanla arasında duvar kalırsa (oyuncu odaya girdi) `TRAY_LOST` sn sonra
 * kahramanın elinden yeniden çıkar (dışarıda sekip durmasın).
 */
const TRAY_LOST = 0.6;
function trayWall(s: GameScene, t: Tray, ox: number, oy: number, dt: number) {
  const rm = s.room!,
    p = s.p;
  rm.bounce(t, ox, oy);
  if (rm.sees(t.x, t.y + SHOT_GROUND, p.x, p.y)) t.lost = 0;
  else if ((t.lost = (t.lost ?? 0) + dt) > TRAY_LOST) {
    t.x = p.x;
    t.y = p.y - 10;
    t.lost = 0;
  }
}

/** Tepsinin değmesi atış sayılır: kahraman en sık bu kadar sn'de bir savurur (yalnız çizim; hasar ve sıklık aynı) */
const TRAY_SWING = 1.1;
const SWING = new WeakMap<object, number>();
export function traySwing(s: GameScene) {
  if (s.rt < (SWING.get(s.p) ?? 0)) return;
  SWING.set(s.p, s.rt + TRAY_SWING);
  s.attackAnim();
}

/** Yeni tepsinin çıkış açısı: altın açı adımı (belirlenimci; üst üste binmesin). */
const trayAngle = (k: number) => -Math.PI / 4 + k * 2.399963;

/**
 * Seken tepsi (Tepsi Turu / Çay Ocağı). Profilde yoksa `false` (bugünkü yörünge). Kademe başına tepsi sayısı ve hız
 * profilde; hasar ve savurma `wd.json` (`dmg`, `push`). Tepsi kahramandan çıkar, görüş kutusunda kalır.
 */
export function bounceFire(s: GameScene, id: string, i: number, dt: number): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'bounce') return false;
  const p = s.p,
    W = WD[id];
  let all = TRAYS.get(p);
  if (!all) TRAYS.set(p, (all = new Map()));
  let trays = all.get(id);
  if (!trays) all.set(id, (trays = []));
  const n = Math.max(0, Math.round(lvOf((A as AimBounce).n, i))),
    spd = lvOf(A.spd, i);
  while (trays.length < n) {
    const a = trayAngle(trays.length);
    trays.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd });
  }
  if (trays.length > n) trays.length = n;
  const v = s.view(),
    box = viewBox(p.x, p.y - 10, v.w, v.h, A.edge),
    dmg = lv(W.dmg, i),
    push = lv(W.push, i),
    R = A.hitR * p.areaMul;
  for (const t of trays) {
    // hız büyüklüğü kademeye göre (terfide hızlanır); yön korunur
    const L = Math.hypot(t.vx, t.vy);
    if (L > 1e-6 && Number.isFinite(L)) {
      t.vx = (t.vx / L) * spd;
      t.vy = (t.vy / L) * spd;
    } else {
      t.vx = spd;
      t.vy = 0;
    }
    const ox = t.x,
      oy = t.y;
    bounceStep(t, box, dt);
    if (s.room) trayWall(s, t, ox, oy, dt);
    let from: Enemy | null = null;
    s.query(t.x, t.y, R, (e) => {
      if (e.dead || (e.pt ?? 0) > s.rt) return;
      e.pt = s.rt + A.hitCd;
      s.hit(e, dmg, e.x - t.x, e.y - t.y, id);
      if (push && flingable(e)) {
        const dx = e.x - t.x,
          dy = e.y - t.y,
          D = Math.hypot(dx, dy) || 1;
        if (s.room) s.room.push(e, (dx / D) * push, (dy / D) * push);
        else {
          e.x += (dx / D) * push;
          e.y += (dy / D) * push;
        }
      }
      if (!from) from = e;
    });
    // düşmandan düşmana: değdiğinden `seek` px içindeki sıradakine (boss önce, vurulabilir olan önce) döner;
    // yoksa ondan aynasal seker
    if (from) {
      traySwing(s);
      Sound.weapon(id, s.persona);
      const hitE: Enemy = from;
      brushCut(s, id, hitE.x, hitE.y - (hitE.boss ? 16 : 10), t.vx, t.vy, !!hitE.boss);
      const next = A.seek > 0 ? nextFoe(s, t, hitE, A.seek) : null;
      if (next) {
        const L = Math.hypot(next.x - t.x, next.y - 6 - t.y);
        if (L > 1e-6) {
          t.vx = ((next.x - t.x) / L) * spd;
          t.vy = ((next.y - 6 - t.y) / L) * spd;
        }
      } else reflectOff(t, hitE.x, hitE.y - 6);
    }
    s.orbit.push({
      x: t.x,
      y: t.y,
      f: (W.spr as string) || 'cay_0',
      px: 'cayocagi_tray',
      sc: 2,
      tr: lineTrail(t, dt),
      w: id,
    });
  }
  return true;
}

/** Gül dönüştürme durumu (oyuncu nesnesine bağlı, run başına yeni): müttefikin sıradaki vuruş anı + izlenenler. */
const CHARMS = new WeakMap<object, { hitAt: Map<Enemy, number>; seen: Set<Enemy> }>();

/** Müttefikin hedefi: `seek` px içindeki, görüşü açık en yakın düşman (müttefik, gizli, ölü hariç). Belirlenimci. */
function charmFoe(s: GameScene, a: Enemy, seek: number): Enemy | null {
  let best: Enemy | null = null,
    bd = seek * seek;
  for (const o of s.en) {
    if (o === a || o.dead || o.ally || o.hidden) continue;
    const q = (o.x - a.x) ** 2 + (o.y - a.y) ** 2;
    if (q < bd && (!s.room || reach(s, o, a))) {
      bd = q;
      best = o;
    }
  }
  return best;
}

/**
 * S2 Gül imzası (Nuri) ve evrimi Buket, yalnız Mülakat (`modes.json aims` `by: 'charm'`; diğer modlarda `null`, Gül
 * bugünkü yoluyla bayt bayt aynı). Gülün değdiği sıradan düşman `sec` sn tarafa geçer (`convert`, mermi `conv`);
 * burada o müttefikler yönetilir: sersemi kalkar, `seek` px içindeki en yakın düşmana yürür, değince `every` sn'de bir
 * silah hasarı × `mul` vurur ve hedefin temas hasarı × `recoil` kadar can kaybeder (müttefik dövüşerek ölür). Buket
 * (`burst` > 0): müttefikken ölen düşmandan en yakın `burst` düşmana yeni gül saçılır. Başında kalp (`charm_0`).
 * RNG yok (yalnız `s.hit` içindeki bugünkü zar). Dönüş: profil (mermiye `conv`) ya da null.
 */
export function charmFire(s: GameScene, id: string, i: number, dt: number): AimCharm | null {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'charm') return null;
  void dt;
  const p = s.p,
    W = WD[id];
  let st = CHARMS.get(p);
  if (!st) CHARMS.set(p, (st = { hitAt: new Map(), seen: new Set() }));
  const dmg = lv(W.dmg, i) * A.mul;
  for (const e of st.seen) {
    if (e.dead && A.burst > 0) charmBurst(s, id, i, e, A);
    if (e.dead || !e.ally) {
      st.seen.delete(e);
      st.hitAt.delete(e);
    }
  }
  for (const a of convAllies(s, id)) {
    st.seen.add(a);
    a.stun = 0; // gül isabetinin büyü sersemi (perks) müttefiki yerinde tutmasın
    let t = a.allyTo ?? null;
    if (!t || t.dead || t.ally || (t.x - a.x) ** 2 + (t.y - a.y) ** 2 > A.seek * A.seek) {
      t = charmFoe(s, a, A.seek);
      a.allyTo = t;
    }
    s.orbit.push({ x: a.x, y: a.y - 26, f: 'charm_0', tex: S2_TEX });
    if (!t) continue;
    const touch = a.r + t.r + 4;
    if ((t.x - a.x) ** 2 + (t.y - a.y) ** 2 > touch * touch || (st.hitAt.get(a) ?? 0) > s.rt) continue;
    st.hitAt.set(a, s.rt + A.every);
    s.hit(t, dmg, t.x - a.x, t.y - a.y, id);
    a.hp -= Math.max(0, t.dmg || 0) * A.recoil;
    if (a.hp <= 0 && !a.dead) {
      s.kill(a, false, false, id);
      if (A.burst > 0) charmBurst(s, id, i, a, A);
      st.seen.delete(a);
      st.hitAt.delete(a);
    }
  }
  return A;
}

/** Buket: ölen müttefikin yerinden en yakın `burst` düşmana gül (tarafa geçirir). Hedef yoksa saçılmaz. */
function charmBurst(s: GameScene, id: string, i: number, from: Enemy, A: AimCharm) {
  const W = WD[id],
    ts = s.nearest(from.x, from.y, A.burst, A.seek);
  for (const t of ts) {
    const a = Math.atan2(t.y - from.y, t.x - from.x);
    addShot(s, {
      k: 'gul',
      w: id,
      x: from.x,
      y: from.y - 8,
      vx: Math.cos(a) * 160,
      vy: Math.sin(a) * 160,
      life: 1,
      dmg: lv(W.dmg, i),
      pierce: lv(W.pierce, i),
      hit: new Set(),
      rot: a,
      spin: true,
      conv: A.sec * (s.p.durMul ?? 1), // S3 Süre pasifi (pasifsiz × 1)
    });
  }
}
