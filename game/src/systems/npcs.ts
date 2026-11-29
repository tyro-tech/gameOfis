import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { addPick } from './pickups';

/**
 * Murat Bey (çaycı, mentor) — prototipteki murat() (v2-game.js 345) ve NPC döngüsü (updGems 496–500).
 * Ekran kenarından gelir (40 px/sn), oyuncuya 34 px kalınca iki çay bırakır ve "Evladım, çayın!" der,
 * 1,4 sn bekler, sonra uzaklaşır (44 px/sn) ve görüş alanından çıkınca kaybolur.
 */
export interface Npc {
  x: number;
  y: number;
  st: 'in' | 'drop' | 'out';
  t: number;
  face: number;
  gone?: boolean;
  dead?: boolean;
  spr: Phaser.GameObjects.Sprite;
}

const WALK_IN = 40,
  WALK_OUT = 44,
  STOP_AT = 34,
  WAIT = 1.4;

export function spawnMurat(s: GameScene): Npc {
  const a = s.rng.next() * Math.PI * 2,
    R = s.viewR();
  const x = s.p.x + Math.cos(a) * R,
    y = s.p.y + Math.sin(a) * R;
  const spr = s.add.sprite(x, y, 'sp', 'murat_0').play('murat');
  const n: Npc = { x, y, st: 'in', t: 0, face: 1, spr };
  s.npcs.push(n);
  s.muratVisits++;
  return n;
}

export function updateNpcs(s: GameScene, dt: number) {
  const p = s.p;
  for (const n of s.npcs) {
    n.t += dt;
    const dx = p.x - n.x,
      dy = p.y - n.y,
      d = Math.hypot(dx, dy) || 1;
    if (n.st === 'in') {
      n.face = dx < 0 ? -1 : 1;
      if (d > STOP_AT) {
        n.x += (dx / d) * WALK_IN * dt;
        n.y += (dy / d) * WALK_IN * dt;
      } else {
        n.st = 'drop';
        n.t = 0;
        addPick(s, 'cay', n.x + n.face * 8, n.y);
        addPick(s, 'cay', n.x - n.face * 4, n.y + 6);
        s.say(n, 'Evladım, çayın!', 2.4, 'npc');
      }
    } else if (n.st === 'drop') {
      if (n.t > WAIT) n.st = 'out';
    } else {
      n.face = dx < 0 ? 1 : -1;
      n.x -= (dx / d) * WALK_OUT * dt;
      n.y -= (dy / d) * WALK_OUT * dt;
      if (d > s.viewR() + 20) n.gone = true;
    }
  }
  for (const n of s.npcs) if (n.gone) n.spr.destroy();
  s.npcs = s.npcs.filter((n) => !n.gone);
}

export function syncNpcs(s: GameScene) {
  for (const n of s.npcs)
    n.spr
      .setPosition(Math.round(n.x), Math.round(n.y))
      .setFlipX(n.face < 0)
      .setDepth(n.y);
}
