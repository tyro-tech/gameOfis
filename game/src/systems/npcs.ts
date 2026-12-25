import type Phaser from 'phaser';
import type { DayEvent } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { heroTex } from '../art/hero-look';
import { addPick } from './pickups';
import { answerDelay, readTime } from './speech';
import { muratTea } from './choices-fx';
import { withHitap } from './cuts';
import { muratTags, pickMurat, pickMuratDry } from './muhabbet';
import { layerRng } from './gen';
import { Save } from './save';
import { venueRush } from './venue';
import { camZoom, snapDev } from './pixel-cam';

/**
 * Murat Bey (çaycı, mentor) — prototipteki murat() (v2-game.js 345) ve NPC döngüsü (updGems 496–500).
 * Ekran kenarından gelir (40 px/sn), oyuncuya 34 px kalınca iki çay bırakır ve personaya göre seslenir
 * (45 yaşında: erkeklere "abim", Pınar'a "ablacım", Mahmut'a "Mahmut abi"; dialog.json → murat.hand),
 * yarı yarıya kulağa eğilip dedikodu fısıldar (murat.whisper). Serkan'la sevgi-nefret: ona fısıltı yerine laf
 * sokar (murat.serkan), Serkan bozulup cevap verir (murat.serkanReply). Sonra uzaklaşır (44 px/sn).
 * Satır seçimi systems/muhabbet.ts: bağlamlı (gün, hafta, lanet, gündem, dünkü twist, sabah, ruh hali, boss, saat,
 * son olay, kaçıncı ziyaret) ve günler arası taze (tek satır hafızası, Save.lines); kendi katman tohumu, run rng'sini
 * tüketmez. Balonlar `npc` kanalından (kuyruk ≤ 2 sn bekletir).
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
  /** fısıltının ve kahramanın cevabının zamanı (bırakmadan sonra sn; hitap okunmadan fısıltı gelmez, B3) */
  whisperAt?: number;
  replyAt?: number;
  /** bu ziyaretin ara sahnesi açıldı (Murat önce görünür, sonra sahne; Lafı kes bu ziyareti çaysız yapar) */
  cue?: boolean;
  spr: Phaser.GameObjects.Sprite;
}

const WALK_IN = 40,
  WALK_OUT = 44,
  STOP_AT = 34,
  WAIT = 1.4;
/**
 * Yetişme kuralı (QA B4: kahraman 50–66 px/sn, Murat 40; kaçan oyuncuya hiç varamıyordu): yola çıkıştan CATCH_T sn
 * sonra kahramanın CATCH_K katı hızla koşar adım gelir (en az WALK_IN); IN_MAX sn'de hâlâ varamadıysa kestirmeden
 * gelir: kahramanın STOP_AT yanına konur (çaycı her yeri bilir), sonraki adımda çay bırakır.
 */
export const CATCH_T = 3,
  CATCH_K = 1.3,
  IN_MAX = 7;
/**
 * Fısıltı ile kahramanın cevabı arası en az REPLY_GAP sn; uzun fısıltıda okuma normuna göre (speech.answerDelay, D1).
 * Cevaptan sonra AFTER sn bekler.
 */
const REPLY_GAP = 1.3,
  AFTER = 2.1;

/**
 * Gün içi olayın bannerı ve kahraman lafı (events.json `title`, `sub`/`subBy`, `q`). Murat ziyareti ("MURAT BEY ÇAY
 * GETİRDİ" + `ev_murat`) yalnız çay geldiyse: Lafı kes'ten sonra çaysız uğrayan ya da hiç gelmeyen ziyaret ne banner ne
 * "Çay mı?" lafı gösterir (F6U). `came`: bu ziyaretin Murat'ı (gelmediyse null).
 */
export function eventBeat(ev: DayEvent, persona: string, came?: Pick<Npc, 'dry'> | null) {
  if (ev.do === 'murat' && (!came || came.dry)) return { banner: null, q: null };
  return {
    banner: ev.title ? { title: ev.title, sub: ev.subBy?.[persona] ?? ev.sub ?? '' } : null,
    q: ev.q ?? null,
  };
}

export function spawnMurat(s: GameScene): Npc | null {
  // diyalog seçimi: Murat Bey'in lafı kesildiyse o ziyaret çaysız, sonrakiler gelmez
  const tea = muratTea(s.muratVisits);
  if (tea === 'skip') return null;
  const a = s.rng.next() * Math.PI * 2,
    R = s.viewR();
  const x = s.p.x + Math.cos(a) * R,
    y = s.p.y + Math.sin(a) * R;
  // kahraman animasyonları: kareleri v2 kaydından (art/hero-look.ts), kayıt yoksa takma adla `murat_0..5`ten gelir;
  // oynanan Murat Bey ile çay getiren hep aynı görünür. Köken karenin çapasıdır (ayak noktası iki sette aynı)
  heroTex(s, 'murat'); // v2 animasyonları hazır olsun
  const spr = s.add.sprite(x, y, 'sp', 'murat_0').play('murat_walk');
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
      dy = p.y - n.y;
    let d = Math.hypot(dx, dy) || 1;
    if (n.st === 'in') {
      n.face = dx < 0 ? -1 : 1;
      if (d > STOP_AT && n.t >= IN_MAX) {
        n.x = p.x - (dx / d) * STOP_AT; // geldiği yönden, kahramanın yanına; bu adımda varır
        n.y = p.y - (dy / d) * STOP_AT;
        d = STOP_AT;
      }
      if (d > STOP_AT) {
        const v = n.t >= CATCH_T ? Math.max(WALK_IN, (p.spd || 0) * CATCH_K) : WALK_IN;
        n.x += (dx / d) * Math.min(v * dt, d - STOP_AT + 0.01);
        n.y += (dy / d) * Math.min(v * dt, d - STOP_AT + 0.01);
      } else if (n.dry) {
        n.st = 'drop'; // çaysız: hitap ve çay yok; yalnız `tea:yok` bandından laf (bant boşsa sessiz), sonra gider
        n.t = 0;
        talk(s, n, true);
      } else {
        n.st = 'drop';
        n.t = 0;
        // K2 Masa Başında Öğle: çay ×tea (2 → 1); mekân akını × food; ikisi de yokken iki çay, bugünkü
        const cups = Math.round(2 * s.form.tea * venueRush(s.venue, s.t).food);
        if (cups >= 1) addPick(s, 'cay', n.x + n.face * 8, n.y).byMurat = true; // `murat.kus` kapsamı (elden çay)
        if (cups >= 2) addPick(s, 'cay', n.x - n.face * 4, n.y + 6).byMurat = true;
        talk(s, n);
      }
    } else if (n.st === 'drop') {
      // kulağa eğilip dedikodu (ya da Serkan'a laf), sonra Serkan'ın cevabı
      if (n.whisper && n.t > (n.whisperAt ?? 1.1)) {
        s.say(n, n.whisper, readTime(n.whisper), 'npc', 'npc');
        n.whisper = undefined;
      }
      if (n.reply && n.t > (n.replyAt ?? 2.4)) {
        s.say(s.p, n.reply, readTime(n.reply), 'hero', 'npc');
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

/** Bugünün bağlamı: muhabbet etiketleri (systems/muhabbet.ts muratTags). dry: çaysız ziyaret (`tea:yok`). */
export function muratCtxTags(s: GameScene, visit: number, dry = false) {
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
    ...(dry ? { tea: 'yok' as const } : {}),
    day: s.dayTags,
  });
}

/**
 * Çay verirken hitap + (çoğunlukla) kulağa fısıltı / karşılıklı muhabbet / Serkan'a laf. dry: çaysız ziyaret, hitapsız
 * ve yalnız `tea:yok` bandı (muhabbet.ts `pickMuratDry`).
 */
function talk(s: GameScene, n: Npc, dry = false) {
  const sv = Save.data,
    visit = n.visit ?? s.muratVisits,
    rng = layerRng(`murat${visit}`, s.persona, sv.day, sv.runs),
    tags = muratCtxTags(s, visit, dry);
  const pk = (dry ? pickMuratDry : pickMurat)(s.persona, tags, () => rng.next());
  Save.write(); // günler arası tazelik: mesai yarıda kalsa da görülen satır kayıtta
  n.wait = WAIT;
  // hitap okunma süresi kadar ekranda kalır; fısıltı aynı balonu ancak ondan sonra değiştirir (B3)
  // varış balonu {HITAP} taşıyabilir (Mülakat varyantı, data/lines/variants.json): ara sahneyle aynı çözüm
  const hand = pk.hand ? withHitap(pk.hand.text, s.persona) : undefined,
    handT = hand ? readTime(hand) : 1.1;
  if (hand) s.say(n, hand, handT, 'npc', 'npc');
  if (!pk.item) return;
  n.whisper = pk.item.text;
  n.reply = pk.reply?.text;
  n.whisperAt = handT;
  const gap = Math.max(REPLY_GAP, answerDelay(pk.item.text));
  n.replyAt = handT + gap;
  n.wait = handT + (pk.reply ? gap + AFTER : AFTER);
}

export function syncNpcs(s: GameScene) {
  const z = camZoom(s); // 1 cihaz pikseli ızgarası (systems/pixel-cam.ts)
  for (const n of s.npcs)
    n.spr
      .setPosition(snapDev(n.x, z), snapDev(n.y, z))
      .setFlipX(n.face < 0)
      .setDepth(n.y)
      .play(n.st === 'drop' ? 'murat_idle' : 'murat_walk', true); // çayı verirken durur
}
