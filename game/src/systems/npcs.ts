import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { addPick } from './pickups';
import { DIALOG } from '../data';
import { readTime } from './speech';
import { muratTea } from './choices-fx';

/**
 * Murat Bey (çaycı, mentor) — prototipteki murat() (v2-game.js 345) ve NPC döngüsü (updGems 496–500).
 * Ekran kenarından gelir (40 px/sn), oyuncuya 34 px kalınca iki çay bırakır ve personaya göre seslenir
 * (45 yaşında: erkeklere "abim", Pınar'a "ablacım", Mahmut'a "Mahmut abi"; dialog.json → murat.hand),
 * yarı yarıya kulağa eğilip dedikodu fısıldar (murat.whisper). Serkan'la sevgi-nefret: ona fısıltı yerine laf
 * sokar (murat.serkan), Serkan bozulup cevap verir (murat.serkanReply). Sonra uzaklaşır (44 px/sn).
 */
export interface Npc {
  x: number;
  y: number;
  st: 'in' | 'drop' | 'out';
  t: number;
  face: number;
  gone?: boolean;
  dead?: boolean;
  /** çaysız ziyaret (diyalog seçiminde Lafı kes; systems/choices-fx.ts muratTea) */
  dry?: boolean;
  /** bekleme süresi (fısıltı varsa uzun) ve sıradaki konuşmalar */
  wait?: number;
  whisper?: string;
  reply?: string;
  spr: Phaser.GameObjects.Sprite;
}

const WALK_IN = 40,
  WALK_OUT = 44,
  STOP_AT = 34,
  WAIT = 1.4;

export function spawnMurat(s: GameScene): Npc | null {
  // diyalog seçimi: Murat Bey'in lafı kesildiyse o ziyaret çaysız, sonrakiler gelmez
  const tea = muratTea(s.muratVisits);
  if (tea === 'skip') return null;
  const a = s.rng.next() * Math.PI * 2,
    R = s.viewR();
  const x = s.p.x + Math.cos(a) * R,
    y = s.p.y + Math.sin(a) * R;
  const spr = s.add.sprite(x, y, 'sp', 'murat_0').play('murat');
  const n: Npc = { x, y, st: 'in', t: 0, face: 1, spr, dry: tea === 'dry' };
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
      } else if (n.dry) {
        n.st = 'drop'; // çaysız, sessiz: uğrar ve gider
        n.t = 0;
        n.wait = WAIT;
      } else {
        n.st = 'drop';
        n.t = 0;
        addPick(s, 'cay', n.x + n.face * 8, n.y);
        addPick(s, 'cay', n.x - n.face * 4, n.y + 6);
        const M = DIALOG.murat,
          hand = s.rng.pick(M.hand[s.persona] ?? M.hand.pinar);
        s.say(n, hand, readTime(hand), 'npc');
        n.wait = WAIT;
        const talk = M.talk?.[s.persona];
        if (s.persona === 'serkan' && s.rng.next() < 0.7) {
          n.whisper = s.rng.pick(M.serkan);
          n.reply = s.rng.pick(M.serkanReply);
          n.wait = 3.6;
        } else if (talk && s.rng.next() < 0.6) {
          // karaktere özel muhabbet (Cenk: "Murat abi her karakterle farklı muhabbet etsin")
          [n.whisper, n.reply] = s.rng.pick(talk);
          n.wait = 3.6;
        } else if (s.rng.next() < 0.5) {
          n.whisper = s.rng.pick(M.whisper);
          n.wait = 3.2;
        }
      }
    } else if (n.st === 'drop') {
      // kulağa eğilip dedikodu (ya da Serkan'a laf), sonra Serkan'ın cevabı
      if (n.whisper && n.t > 1.1) {
        s.say(n, n.whisper, readTime(n.whisper), 'npc');
        n.whisper = undefined;
      }
      if (n.reply && n.t > 2.4) {
        s.say(s.p, n.reply, readTime(n.reply), 'hero');
        n.reply = undefined;
      }
      if (n.t > (n.wait ?? WAIT)) n.st = 'out';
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
