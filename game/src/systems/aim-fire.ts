import { WD, type ModFx } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { addShot } from './projectiles';
import { brushFan } from './brush-view';
import { facingDir } from './aim';
import { Sound } from './sound';
import {
  aimDef,
  aimFor,
  boomOf,
  dirAngle,
  fanAngle,
  isCone,
  lobLand,
  ownPath,
  type AimDef,
} from './aim-modes';

/**
 * Nişan profilinin sahne tarafı (Survivor "A — Nişan"; saf hesap `aim-modes.ts`). `weapons.ts` üç silahın başında
 * tek satırla çağırır: run'ın profilinde (`modes.json aims`, `aimFor(s.cfg)`) bu silah kimliği varsa yeni yörüngeyle
 * atar, bekleme süresini kurar ve `true` döner; yoksa `false` ve silah bugünkü yoluyla (bayt bayt aynı) devam eder.
 * Hasar, delme, bekleme, sayı ve Tadil çarpanları silahınkiyle aynı; yalnız yön ve yörünge değişir. Hedef aramaz
 * (bıçak/haç/balta gibi); etrafta hiç kimse yoksa çağıran bekletir (`weapon-hold.ts`). RNG tüketmez (buz birikintisinin nokta çizimi hariç: `addPuddle`).
 */
const lv = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);

/** Değiştirici kendi nişanını söylüyorsa (seçilen kartın kimliği) profil devreye girmez. */
const modAims = (M: ModFx | undefined) => !!(M?.aim || M?.line || M?.crowd);

/**
 * Lodos/Poyraz koni nişanı bu run'da açık mı (profilde `by: 'cone'`; bugün yalnız Survivor Mülakat Günü)? Kapalıyken
 * silah en yakın düşmana eser (Hikâye / Fazla Mesai, bayt bayt eski yol).
 */
export const coneOn = (s: Pick<GameScene, 'cfg'>, id: string): boolean => isCone(aimFor(s.cfg), id);

export function aimFire(s: GameScene, id: string, i: number, M: ModFx | undefined): boolean {
  const A: AimDef | null = aimDef(aimFor(s.cfg), id);
  // koni (Lodos/Poyraz), karşı darbe ve seken tepsi (sig-fire.ts) kendi yolunda ateşler
  if (!A || ownPath(A) || modAims(M)) return false;
  const W = WD[id],
    p = s.p,
    base = dirAngle(facingDir(p));
  if (A.by === 'facing') {
    // Ataş: baktığı yöne düz seri, delen (Tadil A tek ağır, B sekme aynen)
    const n = M?.n ?? lv(W.n, i) + (s.p.nAdd ?? 0),
      v = M?.spd ?? A.spd;
    for (let k = 0; k < n; k++) {
      const a = fanAngle(base, k, n, A.fan);
      addShot(s, {
        k: W.shot === 'zimba' ? 'zimba' : 'atas', // S2 Zımba Teli: kendi karesi (art/s2-weapon-art.ts)
        w: id,
        x: p.x,
        y: p.y - 12,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: A.life,
        dmg: lv(W.dmg, i) * (M?.dmgMul ?? 1),
        pierce: lv(W.pierce, i) + (M?.pierceAdd ?? 0),
        hit: new Set(),
        rot: a,
        bounce: M?.bounce,
      });
    }
    Sound.weapon(id, s.persona);
    s.wt[id] = lv(W.cd, i) * p.cdMul;
    return true;
  }
  if (A.by === 'boomerang') {
    // Kartvizit: baktığı yöne yelpaze; yavaşlar, kahramana döner, gidişte ve dönüşte vurur
    const n = Math.max(1, Math.round((lv(W.n, i) + (s.p.nAdd ?? 0)) * (M?.nMul ?? 1))),
      pierce = lv(W.pierce, i) + (M?.pierceAdd ?? 0);
    brushFan(s, id, base);
    for (let k = 0; k < n; k++) {
      const a = fanAngle(base, k, n, A.fan),
        bo = boomOf(A, a, pierce);
      addShot(s, {
        k: W.boom ? 'altinkv' : 'kv',
        w: id,
        x: p.x,
        y: p.y - 12,
        vx: bo.ux * bo.v0,
        vy: bo.uy * bo.v0,
        life: A.maxLife,
        L: A.maxLife,
        dmg: lv(W.dmg, i) * (M?.dmgMul ?? 1),
        pierce,
        hit: new Set(),
        rot: a,
        spin: true,
        conv: M?.conv,
        bo,
      });
    }
    Sound.weapon(id, s.persona);
    s.wt[id] = lv(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
    return true;
  }
  // Ice Latte: yukarı yay çizip baktığı yöne düşer; inişte sıçrama + buz (Tadil A Buzlu Zemin varsa onunki)
  const n = lv(W.n, i) + (s.p.nAdd ?? 0),
    dmg = lv(W.dmg, i) * (M?.dmgMul ?? 1),
    r = lv(W.r, i) * p.areaMul;
  for (let k = 0; k < n; k++) {
    const at = lobLand(p.x, p.y, fanAngle(base, k, n, A.fan), A.dist);
    addShot(s, {
      k: 'latte',
      w: id,
      x: p.x,
      y: p.y - 14,
      sx: p.x,
      sy: p.y - 14,
      tx: at.x,
      ty: at.y - 8,
      t: 0,
      T: A.T,
      ah: A.arcH,
      dmg,
      r,
      pud: M?.puddleR
        ? { R: M.puddleR, life: M.puddleLife ?? 2, dmg: M.puddleDmg ?? 0, slow: M.slow ?? 0 }
        : A.ice
          ? { ...A.ice }
          : undefined,
      hop: M?.hopR ? { R: M.hopR, dmg: M.hopDmg ?? 1 } : undefined,
    });
  }
  Sound.weapon(id, s.persona);
  s.attackAnim();
  s.wt[id] = lv(W.cd, i) * p.cdMul;
  return true;
}
