/**
 * Boss giriş kalkanı (docs/design/faz3-systems.md F5b, veri `data/balance.json` boss.gate). Cenk: "biraz güçlenince boss'lar
 * 2–3 saniyede ölüyor". Boss doğduktan sonraki ilk `t` sn canının `keep` oranının altına inen hasar `k` ile işler;
 * sonra normal. Zayıf oyuncu eşiğe `t` sn'de ulaşamaz, etkilenmez. Uygulama `GameScene.hit` ve `ultiHit`; görünürlük
 * `drawGate` (zemin halkasının dışında dönen kesik halka). Saf kısım `gateDmg` (Vitest).
 */
import type Phaser from 'phaser';
import { BAL } from './balance';

export interface GateCfg {
  /** kalkan süresi (sn, doğuştan) */
  t: number;
  /** kalkanın koruduğu can oranı (eşik = maxhp × keep) */
  keep: number;
  /** eşiğin altına inen hasarın çarpanı */
  k: number;
}
export const BOSSGATE: GateCfg = BAL.boss.gate;

/** Kalkan açık mı (yaş = rt − born). NaN/eksik değerde kapalı. */
export const gateOn = (age: number, cfg: GateCfg = BOSSGATE) =>
  Number.isFinite(age) && age >= 0 && age < cfg.t;

/**
 * Kalkandan geçen hasar. hp: vuruş öncesi can, dmg: ham hasar, age: boss yaşı (sn). Eşiğin üstündeki kısım tam,
 * altına taşan kısım × k. Kalkan kapalıyken ya da bozuk girdide hasar aynen döner.
 */
export function gateDmg(
  hp: number,
  maxhp: number,
  dmg: number,
  age: number,
  cfg: GateCfg = BOSSGATE,
): number {
  if (!(dmg > 0) || !gateOn(age, cfg) || !(maxhp > 0)) return dmg;
  const floor = maxhp * cfg.keep,
    free = Math.max(0, hp - floor);
  return dmg <= free ? dmg : free + (dmg - free) * cfg.k;
}

/** Sahne tarafı: bu düşmana kalkan işler mi (asıl boss; segment, kopya, ölü hariç). */
export interface GateTarget {
  boss?: boolean | number;
  seg?: boolean;
  dead?: boolean;
  born?: number;
  /** Faz E: seçimle kalkansız (Lafı kes) */
  noGate?: boolean;
}
export const gateAge = (e: GateTarget, rt: number) =>
  e.boss && !e.seg && !e.dead && !e.noGate ? rt - (e.born ?? rt) : NaN;

/** Hasar sayısı rengi: eşikte kırpılan vuruş gri (oyuncu neden yavaş eridiğini görsün). */
export const GATE_NUM = '#9aa3b2';

/**
 * Kalkan görünümü: boss halkasının dışında dönen kesik halka (beyaz-gri, nabızlı); son 1 sn'de söner. Boss
 * halkasının rengine dokunmaz (R22 renk kayması aynı yerde çizer).
 */
export function drawGate(
  gl: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  age: number,
  cfg: GateCfg = BOSSGATE,
) {
  if (!gateOn(age, cfg)) return;
  const fade = Math.min(1, cfg.t - age),
    a = (0.7 + 0.3 * Math.sin(age * 10)) * fade,
    rx = 32,
    ry = 13,
    n = 28,
    rot = age * 1.6;
  gl.fillStyle(0xeef6ff, a);
  for (let i = 0; i < n; i += 2) {
    const t = (i / n) * Math.PI * 2 + rot;
    gl.fillRect(Math.round(x + Math.cos(t) * rx) - 2, Math.round(y + Math.sin(t) * ry), 4, 1);
  }
}
