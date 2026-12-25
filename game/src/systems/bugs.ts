import type Phaser from 'phaser';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { BED as ED, BUGTXT, type BugText } from './bug-data';
import { rebootNow } from './interview-fx';
import { restSafe } from './venue-rest-fx';
import { readTime } from './speech';
import { camZoom, snapDev } from './pixel-cam';

/**
 * Ofis böcekleri davranışı (tasarım docs/design/office-bugs.md; sayılar ed.json, metin say.json + data/bugs.json).
 * GameScene her adımda `bugsPre` çağırır, düşman hareketinde `bugSpeed`/`bugSteer`, temas anında `tryLatch` /
 * `bugTouch`, vuruşta `bugKnock`, ölümde `bugDeath`, doğmada `spawnBug` kullanır; dirilme `hit()` içinde.
 *
 * - Kadrolu Hamdi (`hamam`): sıçrayarak koşar, yavaşlatmaya bağışık, bir kez %50 canla kalkar; kalkınca
 *   "Kadro güvencesi": artık geri itilmez, 0,5 sn parlar.
 * - Fitne Fücur (`fitne`): S çizer, 3 sn'lik dedikodu izi (×0,75). Fısıltı: her 4 sn 60 px içindeki en yakın sıradan
 *   düşman 4 sn ÖFKELİ (+%30 hız, +%20 temas), en çok 3; Fitne ölünce öfke 1 sn'de söner. Laf sokma: kahraman 45 px
 *   içindeyse 8 sn'de bir "LAF YEDİN" + 3 sn Moral bozuk (silah bekleme ×1,15); kahraman %40 cevap verirse 1,5 sn.
 *   Aynı adımda ikisi birden olmaz, laf önce.
 * - Ticket Kenan (`kene`): yapışır (≤ 3), yapışan başına ×0,85 hız + 2 hasar/sn; 6 sn yapışık kalırsa Eskalasyon
 *   (3 hasar/sn, kırmızı "!").
 * - Onay Salih (`salyangoz`, hafta 2+): arkasında 5 sn "ONAY BEKLİYOR" izi; izin üstündeki XP taşları mühürlenir
 *   (gri, toplanamaz), salyangoz ölünce ya da iz sönünce açılır.
 * - CC Sinanlar (`sinek`, hafta 2+): 5'li sürü, zikzak; biri kahramana değince kalanı 2 sn ×1,4 ("TÜMÜNE YANITLA").
 *
 * Konuşma (§4): ekranda en çok bir böcek balonu, böcekler arası 6 sn ortak bekleme, boss konuşurken susar; tetik
 * başına şans + tip başı bekleme `BUGTXT.talk` (`BugTalk`, saf, birim testli).
 */
export interface Trail {
  x: number;
  y: number;
  t: number;
}
export interface SealPt extends Trail {
  by: Enemy;
}
export const TRAIL_LIFE = 3;
const MAX_LATCH = 3;
/** kahramana yakınlık tetiği (px) */
const NEAR = 60;

export type Trig =
  'spawn' | 'near' | 'laf' | 'whisper' | 'latch' | 'escalate' | 'revive' | 'seal' | 'replyall' | 'death';
/** mekaniğin kendisi olan satırlar ortak 6 sn beklemeyi aşar (balon sınırı ve boss sessizliği yine geçerli) */
const FORCE = new Set<Trig>(['laf', 'escalate', 'revive', 'replyall']);

/** Böcek konuşma kapısı (saf): balon sınırı 1, ortak bekleme, tip × tetik beklemesi, şans. */
export class BugTalk {
  private busy = -1e9;
  private shared = -1e9;
  private cd = new Map<string, number>();
  constructor(private T: BugText['talk'] = BUGTXT.talk) {}
  /** `roll` [0,1): şans zarı. true dönerse çağıran söyler ve `did` ile işler. */
  can(now: number, type: string, trig: Trig, roll: number, bossTalking: boolean) {
    if (bossTalking || now < this.busy) return false;
    if (!FORCE.has(trig) && now < this.shared) return false;
    if (now < (this.cd.get(`${type}:${trig}`) ?? -1e9)) return false;
    return roll < (this.T.chance[trig] ?? 0);
  }
  did(now: number, type: string, trig: Trig, dur: number) {
    this.busy = now + dur;
    this.shared = now + this.T.shared;
    this.cd.set(`${type}:${trig}`, now + (this.T.cd[trig] ?? 0));
  }
}

/** Sahneye bağlı böcek durumu (her mesai yeni). */
export class BugState {
  talk = new BugTalk();
  /** Moral bozuk kalan süre (sn): silah bekleme ×lafCd.cdMul */
  moraleT = 0;
  /** Onay Salih'in izi */
  seal: SealPt[] = [];
  /** bir sonraki CC sürüsünün en erken anı (rt) */
  swarmAt = 0;
  swarmN = 0;
  /** "ONAY BEKLİYOR" yazısının bir sonraki serbest anı (rt) */
  sealMsg = 0;
  /** fısıltı çizgileri (Fitne → hedef), kısa ömürlü */
  lines: { a: Enemy; b: Enemy; t: number }[] = [];
}

const bossTalking = (s: GameScene) => s.bubbles.some((b) => b.style === 'boss');

/** Böcek satırı söyle (kapıdan geçerse). key: say.json anahtarı (yoksa tipin genel havuzu). */
export function bugSay(s: GameScene, e: Enemy, trig: Trig, key = e.type, at?: { x: number; y: number }) {
  if (!s.speech.hasEnemyLine(key)) return false;
  if (!s.bug.talk.can(s.rt, e.type, trig, s.rng.next(), bossTalking(s))) return false;
  const t = s.speech.enemyLine(key);
  if (!t) return false;
  const dur = readTime(t);
  // ölen böceğin son sözü: yerinde kalan hayalet konuşmacı (balon sprite'a değil konuma bağlı)
  s.say(at ?? e, t, dur, 'enemy', 'bark', { bug: true });
  if (!at) s.speech.heard(e);
  s.bug.talk.did(s.rt, e.type, trig, dur);
  if (trig === 'near') s.speech.reply(e.type);
  return true;
}

/** Doğarken: sınır, CC sürüsü. Böcek tipi değilse false (çağıran normal doğurur). */
export function spawnBug(s: GameScene, type: string) {
  const D = ED[type];
  if (!D?.bug) return false;
  const alive = s.en.filter((e) => e.type === type && !e.dead).length;
  if (type === 'sinek') {
    const W = D.swarm!;
    if (alive || s.rt < s.bug.swarmAt) {
      s.spawnRing('zombie');
      return true;
    }
    s.bug.swarmAt = s.rt + W.gap;
    const id = ++s.bug.swarmN,
      R = s.viewR(),
      a = s.rng.next() * Math.PI * 2,
      cx = s.p.x + Math.cos(a) * R,
      cy = s.p.y + Math.sin(a) * R;
    for (let i = 0; i < W.n; i++) {
      const e = s.spawn(type, cx + (s.rng.next() - 0.5) * 16, cy + (s.rng.next() - 0.5) * 12);
      e.swarm = id;
    }
    return true;
  }
  if (alive >= (D.cap ?? Infinity)) {
    s.spawnRing('zombie');
    return true;
  }
  const e = s.spawnRing(type);
  if (type === 'fitne') {
    e.whT = D.fitneT!.every;
    e.lafT = 0;
  }
  bugSay(s, e, 'spawn', `${type}_spawn`);
  return true;
}

const near = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;

/** Fitne laf sokar: Moral bozuk, kahraman belki cevap verir (cevap süreyi kısaltır). */
function laf(s: GameScene, f: Enemy) {
  const L = ED.fitne.lafCd!,
    p = s.p;
  s.bug.moraleT = L.t;
  s.floatText(p.x, p.y - 34, BUGTXT.float.laf, '#c48cff', 1.1);
  bugSay(s, f, 'laf', 'fitne_laf');
  if (s.speech.can('fitne') && s.rng.next() < L.reply && s.speech.answer('fitne')) s.bug.moraleT = L.replyT;
  else s.floatText(p.x, p.y - 26, BUGTXT.float.moral, '#9aa3b5');
}

/** Fitne fısıltısı: yakındaki en yakın sıradan düşman ÖFKELİ (Fitne başına en çok `max`). */
function whisper(s: GameScene, f: Enemy) {
  const F = ED.fitne.fitneT!;
  let mine = 0;
  for (const e of s.en) if (e.angerBy === f && (e.angerT ?? 0) > 0 && !e.dead) mine++;
  if (mine >= F.max) return;
  let best: Enemy | null = null,
    bd = F.r * F.r;
  for (const e of s.en) {
    if (e === f || e.dead || e.boss || e.seg || e.ally || e.line || ED[e.type]?.bug) continue;
    if ((e.angerT ?? 0) > 0) continue;
    const d = (e.x - f.x) ** 2 + (e.y - f.y) ** 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (!best) return;
  best.angerT = F.t;
  best.angerBy = f;
  s.bug.lines.push({ a: f, b: best, t: 0.5 });
  s.floatText(best.x, best.y - 24, BUGTXT.float.ofkeli, '#ff5d5d');
  bugSay(s, f, 'whisper', 'fitne_whisper');
}

export function bugsPre(s: GameScene, dt: number) {
  const B = s.bug,
    p = s.p;
  if (B.moraleT > 0) B.moraleT -= dt;
  for (const q of s.trail) q.t -= dt;
  s.trail = s.trail.filter((q) => q.t > 0);
  for (const q of B.seal) q.t -= dt;
  B.seal = B.seal.filter((q) => q.t > 0 && !q.by.dead);
  for (const l of B.lines) l.t -= dt;
  B.lines = B.lines.filter((l) => l.t > 0 && !l.a.dead && !l.b.dead);
  const FT = ED.fitne.fitneT!,
    LC = ED.fitne.lafCd!;
  for (const e of s.en) {
    if (e.dead) continue;
    // öfke: kaynağı Fitne ölünce kısa sürede söner
    if ((e.angerT ?? 0) > 0) {
      e.angerT! -= dt;
      if (e.angerBy?.dead) e.angerT = Math.min(e.angerT!, FT.fade);
    }
    if ((e.rushT ?? 0) > 0) e.rushT! -= dt;
    const D = ED[e.type];
    if (!D?.bug) continue;
    // kahramana yaklaşınca (böcek başına bir kez zar)
    if (!e.nearSaid && !e.latched && near(e, p, NEAR)) {
      e.nearSaid = true;
      bugSay(s, e, 'near');
    }
    if (e.type === 'fitne') {
      e.dropT = (e.dropT ?? 0) - dt;
      if (e.dropT <= 0) {
        e.dropT = 0.45;
        s.trail.push({ x: e.x, y: e.y, t: TRAIL_LIFE });
      }
      e.lafT = (e.lafT ?? 0) - dt;
      e.whT = (e.whT ?? FT.every) - dt;
      if (e.lafT <= 0 && near(e, p, LC.r)) {
        e.lafT = LC.cd;
        laf(s, e);
      } else if (e.whT <= 0) {
        e.whT = FT.every;
        whisper(s, e);
      }
    } else if (e.type === 'salyangoz') {
      const ST = D.sealT!;
      e.dropT = (e.dropT ?? 0) - dt;
      if (e.dropT <= 0) {
        e.dropT = ST.drop;
        B.seal.push({ x: e.x, y: e.y, t: ST.t, by: e });
      }
    } else if (e.type === 'kene' && e.latched) {
      const K = D.eskT!;
      e.latchT = (e.latchT ?? 0) + dt;
      if (!e.esk && e.latchT >= K.t) {
        e.esk = true;
        s.floatText(e.x, e.y - 16, BUGTXT.float.oncelik, '#ff3b3b');
        bugSay(s, e, 'escalate', 'kene_escalate');
      }
    }
  }
  sealGems(s);
  let slow = 1,
    n = 0,
    dps = 0;
  for (const q of s.trail)
    if (Math.abs(q.x - p.x) < 9 && Math.abs(q.y - p.y) < 7) {
      slow = 0.75;
      break;
    }
  const K = ED.kene.eskT!,
    still = (!!s.iv && rebootNow(s.iv).frozen) || restSafe(s); // yeniden başlatmada donuk kene emmez; molada da
  for (const e of s.en)
    if (e.latched && !e.dead) {
      n++;
      if (!still) dps += e.esk ? K.esk : K.dps;
    }
  slow *= Math.max(0.55, 1 - 0.15 * n);
  s.bugSlow = slow;
  s.latched = n;
  if (n && s.ultiShield <= 0) {
    const d = dps * dt * p.dtk;
    p.hp -= d;
    s.lastHurt = s.rt; // Survivor başarımı: hasarsız boss
    s.hurtTap?.('kene', d); // hasar kaynağı dökümü (bot)
    s.ultiBar?.onTouch(d); // sürekli (adım başı): tavan saniye başına
    s.killer = 'kene';
  }
}

/** XP taşları: Onay Salih'in izinin üstündekiler mühürlü (gri, toplanamaz); iz sönünce açılır. */
function sealGems(s: GameScene) {
  const B = s.bug;
  if (!B.seal.length) {
    for (const g of s.gems)
      if (g.seal) {
        g.seal = false;
        g.o.clearTint();
      }
    return;
  }
  const r2 = ED.salyangoz.sealT!.r ** 2;
  let fresh: SealPt | null = null;
  for (const g of s.gems) {
    if (g.got) continue;
    let on: SealPt | null = null;
    for (const q of B.seal)
      if ((q.x - g.x) ** 2 + (q.y - g.y) ** 2 <= r2) {
        on = q;
        break;
      }
    if (on && !g.seal) {
      g.seal = true;
      g.mag = false;
      g.o.setTint(0x6c6f78);
      fresh = on;
    } else if (!on && g.seal) {
      g.seal = false;
      g.o.clearTint();
    }
  }
  if (fresh && s.rt >= B.sealMsg) {
    B.sealMsg = s.rt + 3;
    s.floatText(fresh.x, fresh.y - 10, BUGTXT.float.onay, '#9fd8a0');
    bugSay(s, fresh.by, 'seal', 'salyangoz_seal');
  }
}

/** Düşman hız çarpanı (hamamböceği sıçraması, öfke, TÜMÜNE YANITLA). */
export function bugSpeed(e: Enemy, slowed: boolean) {
  let m = slowed && e.type !== 'hamam' ? 0.55 : 1;
  if ((e.angerT ?? 0) > 0) m *= ED.fitne.fitneT!.spd;
  if ((e.rushT ?? 0) > 0) m *= ED.sinek.swarm!.mul;
  if (e.type === 'hamam') m *= 0.35 + 1.6 * Math.max(0, Math.sin(e.anim * 5 + e.ph));
  return m;
}

/** Temas hasarı çarpanı (ÖFKELİ). */
export const bugTouchMul = (e: Enemy) => ((e.angerT ?? 0) > 0 ? ED.fitne.fitneT!.dmg : 1);

/** Fitne'nin S çizmesi, CC Sinanlar'ın zikzağı: hıza dik yönde salınım ekler. */
export function bugSteer(e: Enemy, dx: number, dy: number, v: [number, number]) {
  const w =
    e.type === 'fitne'
      ? Math.sin(e.anim * 4 + e.ph) * 26
      : e.type === 'sinek'
        ? (Math.floor(e.anim * 3 + e.ph) % 2 ? 1 : -1) * ED.sinek.swarm!.zig
        : 0;
  if (!w) return v;
  return [v[0] - dy * w, v[1] + dx * w] as [number, number];
}

/** Hamamböceği dirildiyse geri itilmez ("Kadro güvencesi"). */
export const bugKnock = (e: Enemy) => !(e.type === 'hamam' && e.revived);

/** Kahramana temas: kene yapışır, CC sürüsü tümüne yanıtlar. */
export function bugTouch(s: GameScene, e: Enemy) {
  if (e.type === 'kene') tryLatch(s, e);
  else if (e.type === 'sinek' && e.swarm) replyAll(s, e);
}

function replyAll(s: GameScene, e: Enemy) {
  const id = e.swarm!;
  const mates = s.en.filter((o) => o.swarm === id && !o.dead);
  if (mates.some((o) => o.rushed)) return; // sürü başına bir kez
  const W = ED.sinek.swarm!;
  for (const o of mates) {
    o.rushed = true;
    if (o !== e) o.rushT = W.rush;
  }
  s.floatText(e.x, e.y - 14, BUGTXT.float.replyall, '#4fd3ff');
  bugSay(s, e, 'replyall', 'sinek_replyall');
  s.speech.mailStorm();
}

/** Kene temas edince yapışır (sınır dolu değilse). */
export function tryLatch(s: GameScene, e: Enemy) {
  if (e.type !== 'kene' || e.latched || s.latched >= MAX_LATCH) return;
  e.latched = true;
  e.latchT = 0;
  e.lx = e.x - s.p.x;
  e.ly = e.y - s.p.y;
  s.latched++;
  s.floatText(e.x, e.y - 14, 'YAPIŞTI', '#d9505a');
  bugSay(s, e, 'latch', 'kene_latch');
}

/** Hamamböceği dirilmesi: true dönerse ölmez. */
export function tryRevive(s: GameScene, e: Enemy) {
  if (e.type !== 'hamam' || e.revived) return false;
  const D = ED.hamam;
  e.revived = true;
  e.hp = e.maxhp * (D.revive ?? 0.5);
  e.flash = D.guard ?? 0.5;
  e.kbx = e.kby = 0;
  s.floatText(e.x, e.y - 22, BUGTXT.float.kadro, '#e6b422');
  bugSay(s, e, 'revive', 'hamam_revive');
  return true;
}

/** Böcek öldü: son söz (hayalet konuşmacı, %25). */
export function bugDeath(s: GameScene, e: Enemy) {
  if (!ED[e.type]?.bug) return;
  bugSay(s, e, 'death', `${e.type}_death`, { x: e.x, y: e.y });
}

/** Zemin: Fitne'nin dedikodu izi (mor) + Onay Salih'in ıslak imza izi (yeşilimsi). */
export function drawBugGround(s: GameScene, g: Phaser.GameObjects.Graphics) {
  g.clear();
  for (const q of s.trail) {
    const a = Math.min(1, q.t / TRAIL_LIFE) * 0.55,
      x = Math.round(q.x),
      y = Math.round(q.y) + 2;
    g.fillStyle(0x9b6bd6, a)
      .fillRect(x - 3, y, 1, 1)
      .fillRect(x, y, 1, 1)
      .fillRect(x + 3, y, 1, 1);
  }
  const ST = ED.salyangoz.sealT!;
  for (const q of s.bug.seal) {
    const a = Math.min(1, q.t / ST.t) * 0.35,
      x = Math.round(q.x),
      y = Math.round(q.y) + 1;
    g.fillStyle(0x9fd8a0, a).fillEllipse(x, y, ST.r * 1.6, ST.r * 0.8);
  }
}

/** Üst katman: öfke/eskalasyon "!" işareti, fısıltı çizgisi, Moral bozuk bulutu. */
export function drawBugMarks(s: GameScene, g: Phaser.GameObjects.Graphics) {
  const z = camZoom(s); // düşmanla aynı 1 cihaz pikseli ızgarası (systems/pixel-cam.ts)
  const bang = (x: number, y: number) => {
    x = snapDev(x, z);
    y = snapDev(y, z);
    g.fillStyle(0x15171c, 1).fillRect(x - 2, y - 1, 4, 8);
    g.fillStyle(0xff3b3b, 1)
      .fillRect(x - 1, y, 2, 4)
      .fillRect(x - 1, y + 5, 2, 1);
  };
  for (const e of s.en) {
    if (e.dead) continue;
    if ((e.angerT ?? 0) > 0) bang(e.x, e.y - (ED[e.type]?.sc ?? 1) * 30);
    else if (e.esk) bang(e.x, e.y - 18);
  }
  for (const l of s.bug.lines) {
    const n = 6;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      g.fillStyle(0xb48cff, l.t * 2).fillRect(
        Math.round(l.a.x + (l.b.x - l.a.x) * u),
        Math.round(l.a.y - 14 + (l.b.y - l.a.y) * u),
        1,
        1,
      );
    }
  }
  if (s.bug.moraleT > 0) {
    const p = s.p,
      x = Math.round(p.x),
      y = Math.round(p.y - 40 + Math.sin(s.rt * 3));
    g.fillStyle(0x5a6070, 0.9)
      .fillRect(x - 4, y, 9, 3)
      .fillRect(x - 2, y - 1, 5, 1);
    g.fillStyle(0x9fd8ff, 0.9)
      .fillRect(x - 3, y + 4, 1, 1)
      .fillRect(x + 1, y + 5, 1, 1);
  }
}
