import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { addPick } from './pickups';
import { readTime } from './speech';
import { muratTea } from './choices-fx';
import { muratTags, pickMurat } from './muhabbet';
import { layerRng } from './gen';
import { Save } from './save';
import { camZoom, snapDev } from './pixel-cam';

/**
 * Murat Bey (çaycı, mentor) — prototipteki murat() (v2-game.js 345) ve NPC döngüsü (updGems 496–500).
 * Ekran kenarından gelir (40 px/sn), oyuncuya 34 px kalınca iki çay bırakır ve personaya göre seslenir
 * (45 yaşında: erkeklere "abim", Pınar'a "ablacım", Mahmut'a "Mahmut abi"; dialog.json → murat.hand),
 * yarı yarıya kulağa eğilip dedikodu fısıldar (murat.whisper). Serkan'la sevgi-nefret: ona fısıltı yerine laf
 * sokar (murat.serkan), Serkan bozulup cevap verir (murat.serkanReply). Sonra uzaklaşır (44 px/sn).
 * Satır seçimi systems/muhabbet.ts: bağlamlı (gün, hafta, lanet, gündem, dünkü twist, sabah, ruh hali, boss, saat,
 * son olay, kaçıncı ziyaret) ve günler arası taze (Save.data.hist); kendi katman tohumu, run rng'sini tüketmez.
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
  /** mesaideki kaçıncı ziyaret (1'den) */
  visit?: number;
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
  s.muratVisits++;
  const n: Npc = { x, y, st: 'in', t: 0, face: 1, spr, dry: tea === 'dry', visit: s.muratVisits };
  s.npcs.push(n);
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
        talk(s, n);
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

/** Bugünün bağlamı: muhabbet etiketleri (systems/muhabbet.ts muratTags). */
export function muratCtxTags(s: GameScene, visit: number) {
  const bosses = new Set<string>();
  for (const b of s.bosses ?? []) if (!b.dead && !b.seg) bosses.add(b.type);
  for (const b of s.bossLog ?? []) bosses.add(b.type);
  // günün kalan TÜM boss'ları (yalnız sıradaki değil): 14:00 ziyaretinde gm/m55/bedo satırları da gelebilsin
  for (const e of s.timeline?.peek(s.t, Infinity) ?? []) if (e.do === 'boss' && e.type) bosses.add(e.type);
  return muratTags({
    persona: s.persona,
    rule: s.rule,
    week: Save.weekNo(),
    curse: s.curse,
    agenda: s.agenda,
    mod: s.mod,
    morn: s.morn,
    mood: s.mood,
    bosses: [...bosses],
    t: s.t,
    last: s.speech?.lastEvent ?? null,
    visit,
  });
}

/** Çay verirken hitap + (çoğunlukla) kulağa fısıltı / karşılıklı muhabbet / Serkan'a laf. */
function talk(s: GameScene, n: Npc) {
  const sv = Save.data,
    visit = n.visit ?? s.muratVisits,
    rng = layerRng(`murat${visit}`, s.persona, sv.day, sv.runs);
  const pk = pickMurat(s.persona, muratCtxTags(s, visit), (sv.hist ??= {}), () => rng.next());
  Save.write(); // günler arası tazelik: mesai yarıda kalsa da görülen satır kayıtta
  n.wait = WAIT;
  if (pk.hand) s.say(n, pk.hand, readTime(pk.hand), 'npc');
  if (!pk.item) return;
  n.whisper = pk.item.say;
  n.reply = pk.reply;
  n.wait = pk.reply ? 3.6 : 3.2;
}

export function syncNpcs(s: GameScene) {
  const z = camZoom(s); // 1 cihaz pikseli ızgarası (systems/pixel-cam.ts)
  for (const n of s.npcs)
    n.spr
      .setPosition(snapDev(n.x, z), snapDev(n.y, z))
      .setFlipX(n.face < 0)
      .setDepth(n.y);
}
