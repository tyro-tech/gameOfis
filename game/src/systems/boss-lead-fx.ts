/**
 * BL1 Boss lider: sahne yapıştırıcısı (saf kurallar `boss-lead.ts`, veri `data/boss-lead.json`). GameScene kancaları:
 * `create` → `g.lead = makeLead(...)` (bayrak kapalıyken null); `step` → `leadStep` (saat kilidi `leadHolds`, dalga
 * çarpanı `leadSpawnMul`); `updEnemies` → `leadSteer` (maiyet yuvası, kaçış yönü). UIScene plakası `leadTag`.
 *
 * F2C: lider olmak bir saldırıdır. Boss'un `retinue` girdisi (data/boss-attacks.json; G3'ten beri 5 boss'un hepsi
 * lider) tek yürütücü `bosses.ts runAttacks`'ta uyarısını (`tele`) verir ve ateşlenince `leadBegin` çağrılır; burada
 * ayrı tetik / ayrı saldırı döngüsü yok. Bir anda tek lider (`leadReady`). Lider ölünce / çekilince / süre + öfke
 * sonrası serbest kalınca maiyet sıradan düşmana döner. `leadStep` yalnız süren liderin bakımı: kaçanlar, süre
 * niyetleri (öfke, kilit bırakma), yön, balon akışı.
 *
 * F2: kararlar boss'un karşılaşma makinesinde (systems/encounter.ts `leadStart` → kilit + maiyet, `step` → öfke /
 * kilit bırak, `resume`); burası niyetleri uygular. Saat kilidi kaynağı `lead` (systems/clock-lock.ts).
 */
import { BOSS_LEAD, ED, type BossLeadData } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { streamRng } from './gen';
import { LINES, peek } from './lines/book';
import { STREAM } from './lines/memory';
import { readTime } from './speech';
import { Sound } from './sound';
import { shakeCss } from '../platform/screen';
import type { Rng } from './rng';
import { Encounter, type EncIntent } from './encounter';
import { capFlee } from './boss-density';
import type { AtkDef } from './boss-attacks';
import {
  type LeadClock,
  LeadTalk,
  clockTag,
  escortAt,
  escortNeed,
  escortTune,
  freeSlots,
  leadOn,
  refillNeed,
  type EscortTune,
  retinueMul,
  leadTune,
  slotWorld,
  splitRetinue,
} from './boss-lead';

export interface LeadRun {
  boss: Enemy;
  /** boss'un karşılaşma makinesi (lock/retinue/rage çekirdeği; systems/encounter.ts) */
  enc: Encounter;
  /** süre çekirdeği (`enc.lead`; plaka ve testler okur) */
  clock: LeadClock;
  talk: LeadTalk;
  /** boss yönü (yumuşatılmış birim vektör): maiyet arkasında dizilir */
  hx: number;
  hy: number;
  joined: Enemy[];
  firstFlee: boolean;
  /** başta uygulanan maiyet çarpanı (BL3: tempo verisinden); bitişte aynısı geri alınır */
  rm: { hp: number; dmg: number; boss: number };
  /** G3 eşlik: tema düşmanı, giriş tabanı, takviye (boss-lead.ts escortTune) */
  esc: EscortTune;
  /** G3: sıradaki takviye denetimine kalan sn */
  refT: number;
  /** G3: bu liderde dalga hızı çarpanı (boss'un retinue girdisi `spawnMul` > genel) */
  wave: number;
}
export interface BossLead {
  d: BossLeadData;
  rng: Rng;
  run: LeadRun | null;
  /** kaçanlar (lider bitse de ekrandan çıkana dek kaçar) */
  fled: Enemy[];
  /** bu akışın son konuşmacısı (aynı anda en çok bir balon) */
  spk: Enemy | null;
  /** test/rapor: başlayan lider sayısı, öfke, serbest kalma */
  n: {
    leads: number;
    rage: number;
    free: number;
    joined: number;
    fled: number;
    said: number;
    escort: number;
  };
}

/** Bayrak açıksa run başı lider durumu; kapalıyken null (hiçbir kanca çalışmaz, RNG akışı açılmaz). */
export function makeLead(search: string, seed: number, d: BossLeadData = BOSS_LEAD): BossLead | null {
  if (!leadOn(search, d)) return null;
  return {
    d,
    rng: streamRng(seed, 'lead'),
    run: null,
    fled: [],
    spk: null,
    n: { leads: 0, rage: 0, free: 0, joined: 0, fled: 0, said: 0, escort: 0 },
  };
}

/** Saat durmalı mı (lider var, kilidi bırakmadı; saat kilidi kaynağı `lead`, systems/clock-lock.ts). */
export const leadHolds = (g: GameScene) => !!g.lead?.run?.enc.holds.has('lead');
/** Normal dalga hızı çarpanı (lider varken `spawnMul`, 0 = dalga yok). */
export const leadSpawnMul = (g: GameScene) => (g.lead?.run ? Math.max(0, g.lead.run.wave) : 1);

/** Maiyete/kaçışa girebilecek sıradan düşman (boss, segment, kopya, böcek, zincir, hediye, hırsız, mail hattı hariç). */
function eligible(e: Enemy) {
  const D = ED[e.type];
  return (
    !e.dead &&
    !e.boss &&
    !e.seg &&
    !e.decoy &&
    !e.line &&
    !e.ally &&
    !e.latched &&
    !e.chain &&
    !e.follow &&
    !e.lead &&
    e.stolen === undefined &&
    !!D &&
    !D.bug &&
    !D.collect
  );
}

/**
 * `retinue` saldırısı işleyebilir mi (runAttacks + uyarı çizimi): lider bayrağı açık, süren lider yok (bir anda tek
 * lider), boss daha önce lider olmadı, gerçek boss (segment / kopya değil).
 */
export const leadReady = (g: GameScene, e: Enemy) =>
  !!g.lead && !g.lead.run && !e.led && !e.dead && !e.seg && !e.decoy;

/**
 * `retinue` saldırısı ateşlendi (yalnız `bosses.ts runAttacks` çağırır): karşılaşma makinesi kilit + maiyet niyetini
 * verir, burada uygulanır. Ayar boss'un saldırı girdisinden (`count`, `timer`, `timed`) > tempo > genel.
 */
export function leadBegin(
  g: GameScene,
  boss: Enemy,
  a: Pick<AtkDef, 'count' | 'timer' | 'timed' | 'kind' | 'min' | 'spawnMul'> = {},
) {
  const L = g.lead;
  if (!L || !leadReady(g, boss)) return;
  const d = L.d;
  boss.led = true;
  const tu = leadTune(a, !!g.ot, d, true); // boss'un retinue girdisi > tempo (BL3 `pace.quick`) > genel
  const enc = (boss.enc ??= new Encounter(boss.type)); // giriş kartı olmadan gelen boss da makineye girer
  const it = enc.leadStart(tu); // makine kararı: kilit + maiyet niyeti; uygulama burada
  if (!it.length) return; // bitmiş karşılaşma lider olmaz
  let join: Enemy[] = [];
  const rm = retinueMul(d, true); // BL2: maiyet canı/hasarı, lider boss hasarı (BL3: tempo başına)
  for (const i of it) if (i.k === 'retinue') join = retinue(g, L, boss, tu.n, rm);
  const dx = g.p.x - boss.x,
    dy = g.p.y - boss.y,
    m = Math.hypot(dx, dy) || 1;
  L.run = {
    boss,
    enc,
    clock: enc.lead!,
    talk: new LeadTalk(d.talk.order, d.talk.gap, () => L.rng.next()),
    hx: dx / m,
    hy: dy / m,
    joined: join,
    firstFlee: true,
    rm,
    esc: escortTune(a, tu.n, d),
    refT: 0,
    wave: typeof a.spawnMul === 'number' && Number.isFinite(a.spawnMul) ? a.spawnMul : d.spawnMul,
  };
  L.run.refT = L.run.esc.every;
  L.n.leads++;
  escort(g, L, L.run, escortNeed(join.length, L.run.esc)); // G3: yakında az düşman varsa tema maiyeti dışarıdan
}

/**
 * G3 eşlik: `k` tema düşmanı (`esc.kinds`, lider akışının RNG'si) boş yuvalara; ekran dışında, boss'un ötesinde
 * formasyon yerinde doğar ve yuvasına yürür (`leadSteer` catchUp). Maiyet çarpanı katılanlarla aynı. Düşman tavanı
 * doluysa durur. Döner: gelen sayı.
 */
function escort(g: GameScene, L: BossLead, R: LeadRun, k: number) {
  const ks = R.esc.kinds;
  if (!ks.length || k <= 0) return 0;
  const used = R.joined.filter((e) => !e.dead && e.slot !== undefined).map((e) => e.slot!),
    ring = g.viewR();
  let n = 0;
  for (const slot of freeSlots(used, k)) {
    if (g.full()) break;
    const kind = ks[Math.floor(L.rng.next() * ks.length) % ks.length],
      at = escortAt(g.p, R.boss, slot, ring, R.hx, R.hy, L.d.formation),
      e = g.spawn(kind, at.x, at.y);
    e.lead = 'f';
    e.slot = slot;
    e.hp *= R.rm.hp;
    e.maxhp *= R.rm.hp;
    e.dmgMul = (e.dmgMul ?? 1) * R.rm.dmg;
    R.joined.push(e);
    n++;
  }
  L.n.escort += n;
  L.n.joined += n;
  return n;
}

/** `retinue` niyeti: boss'a en yakın n düşman çarpanlarla maiyete, kalanlar kaçar. Döner: maiyet. */
function retinue(g: GameScene, L: BossLead, boss: Enemy, n: number, rm: LeadRun['rm']) {
  const { join, flee: rest } = splitRetinue(boss, g.en.filter(eligible), n);
  // T7: ekrandakilerden yalnız oyuncuya en yakın `flee.max` kaçar (balon görünsün), kalanı sıradan düşman kalır;
  // ekran dışındakiler eskisi gibi sessizce gider (görünmez kaçış; kalabalık yoğunluk sayacıyla geri gelir).
  // Fazla Mesai'de hepsi kaçar (eski)
  const vis = rest.filter((e) => g.onScreen(e)),
    flee = g.ot ? rest : [...capFlee(g.p, vis, L.d.flee.max).flee, ...rest.filter((e) => !g.onScreen(e))];
  boss.dmgMul = (boss.dmgMul ?? 1) * rm.boss;
  join.forEach((e, i) => {
    e.lead = 'f';
    e.slot = i;
    e.hp *= rm.hp;
    e.maxhp *= rm.hp;
    e.dmgMul = (e.dmgMul ?? 1) * rm.dmg;
  });
  for (const e of flee) {
    e.lead = 'x';
    e.fleeT = 0;
  }
  L.fled.push(...flee);
  L.n.joined += join.length;
  L.n.fled += flee.length;
  return join;
}

/** Lider biter: maiyet sıradan düşmana döner (kaçanlar kaçmaya devam eder). */
function finish(L: BossLead) {
  const rm = L.run?.rm ?? retinueMul(L.d);
  for (const e of L.run?.joined ?? [])
    if (!e.dead) {
      e.lead = e.slot = undefined;
      if (rm.dmg > 0) e.dmgMul = (e.dmgMul ?? 1) / rm.dmg; // hasar çarpanı geri (can kaldığı gibi)
    }
  L.run = null;
}

/** "Toplantı uzadı": boss öfkeli evreye geçer (Faz E öfke davranışı + hasar/hız çarpanı). */
function enrage(g: GameScene, L: BossLead, e: Enemy) {
  L.n.rage++;
  if (e.dead) return;
  e.rageOn = true;
  if (e.type === 'bedo') e.angry = true;
  e.dmgMul = (e.dmgMul ?? 1) * L.d.enrage.dmg;
  e.spd *= L.d.enrage.spd;
  g.banner('TOPLANTI UZADI', '', true, true); // T21 boss akışı: boss ayaktayken kart yok (öfke flaşı + sarsıntı yeter)
  g.flash('#ff3b4e');
  if (g.cameras?.main) shakeCss(g.cameras.main, 300, 4);
  Sound.event('warn');
}

/** Bu akışın balonu hâlâ ekranda mı */
const talking = (g: GameScene, L: BossLead) => !!L.spk && g.bubbles.some((b) => b.e === L.spk);

function talkStep(g: GameScene, L: BossLead, R: LeadRun, dt: number) {
  const kind = R.talk.next(dt, talking(g, L));
  if (!kind) return;
  const who = (kind === 'join' ? R.joined : L.fled).filter((e) => !e.dead && g.onScreen(e, -12));
  if (!who.length) return R.talk.skip();
  // satır: maiyet / kaçış havuzu (ilk kaçanın kendi satırı `firstFlee` bandında; ADR 0017 bossLead kanalı)
  const key = STREAM.lead(R.boss.type, kind),
    o = { cap: L.d.talk.hist },
    l = peek(
      {
        ch: 'bossLead',
        who: `retinue:${R.boss.type}`,
        on: kind,
        flags: new Set(kind === 'flee' && R.firstFlee ? ['firstFlee'] : []),
      },
      key,
      o,
      L.rng.next(),
    );
  if (!l) return R.talk.skip();
  const e = who[Math.floor(L.rng.next() * who.length) % who.length];
  if (!g.say(e, l.text, readTime(l.text), 'enemy', 'bossLead')) return R.talk.retry(); // balon tavanı dolu
  g.speech.heard(e);
  R.talk.said();
  L.spk = e;
  L.n.said++;
  if (kind === 'flee') R.firstFlee = false;
  LINES.note(key, l, o);
}

/** Makinenin süre niyetleri: `rage` → öfke, `unlock` (lider kilidi) → serbest kalma. Döner: lider bitti. */
function applyLead(g: GameScene, L: BossLead, R: LeadRun, it: readonly EncIntent[]) {
  for (const i of it) {
    if (i.k === 'rage') enrage(g, L, R.boss);
    if (i.k === 'unlock' && i.src === 'lead') {
      L.n.free++;
      R.boss.dmgMul = (R.boss.dmgMul ?? 1) / R.rm.boss; // saat akınca lider indirimi biter
      finish(L);
      return true;
    }
  }
  return false;
}

/** Her simülasyon adımı (gerçek dt; terfi kartında adım yok → sayaç durur). */
export function leadStep(g: GameScene, dt: number) {
  const L = g.lead;
  if (!L) return;
  // kaçanlar: ekrandan çıkınca (ya da maxT sonra) ödülsüz gider
  if (L.fled.length) {
    for (const e of L.fled) {
      if (e.dead) continue;
      e.fleeT = (e.fleeT ?? 0) + dt;
      if (e === L.spk && talking(g, L)) continue; // konuşan kaçan balonu bitmeden gitmez
      if (!g.onScreen(e, 16) || e.fleeT > L.d.flee.maxT) g.kill(e, true);
    }
    L.fled = L.fled.filter((e) => !e.dead);
  }
  const R = L.run;
  if (!R) return; // lider yok: boss'un `retinue` saldırısı (runAttacks) başlatır
  if (R.boss.dead) {
    // devrildi/çekildi (GameScene.kill karşılaşmayı bitirdi): lider kilidi şimdi kalkar (resume)
    R.enc.end('leave'); // kill dışından ölen boss için (bitmişse boş)
    R.enc.resume();
    finish(L);
    return;
  }
  if (applyLead(g, L, R, R.enc.step(dt))) return;
  // boss yönü: oyuncuya doğru, yumuşak (maiyet sağa sola savrulmasın)
  const b = R.boss,
    dx = g.p.x - b.x,
    dy = g.p.y - b.y,
    m = Math.hypot(dx, dy);
  if (m > 1) {
    const k = Math.min(1, dt * 2);
    let hx = R.hx + (dx / m - R.hx) * k,
      hy = R.hy + (dy / m - R.hy) * k;
    const hm = Math.hypot(hx, hy) || 1;
    hx /= hm;
    hy /= hm;
    R.hx = hx;
    R.hy = hy;
  }
  R.joined = R.joined.filter((e) => !e.dead);
  // G3 takviye: maiyet azaldıkça boss yanına tema düşmanı çağırır (Hayro'nun kuyruğu gibi kalabalık kalsın)
  if (R.esc.kinds.length && R.esc.every > 0 && (R.refT -= dt) <= 0) {
    R.refT = R.esc.every;
    escort(g, L, R, refillNeed(R.joined.length, R.esc));
  }
  talkStep(g, L, R, dt);
}

/**
 * Düşman hedefi (updEnemies): maiyet → yuvası (geride kalan `catchUp` × hızla yetişir, yuvada durur), kaçan →
 * oyuncudan uzağa `flee.spd` × hızla. Lider yoksa ya da düşman akışta değilse null.
 */
export function leadSteer(g: GameScene, e: Enemy): { x: number; y: number; k: number } | null {
  const L = g.lead;
  if (!L || !e.lead || e.ally) return null; // Nuri'nin tarafına geçen kendi hedefine gider
  if (e.lead === 'x') {
    const dx = e.x - g.p.x,
      dy = e.y - g.p.y,
      m = Math.hypot(dx, dy) || 1;
    // konuşan kaçan yavaşlar (balon okunsun), ötekiler flee.spd × hızla
    const k = e === L.spk && talking(g, L) ? 0.5 : L.d.flee.spd;
    return { x: e.x + (dx / m) * 100, y: e.y + (dy / m) * 100, k };
  }
  const R = L.run;
  if (!R || e.slot === undefined) return null;
  const f = L.d.formation,
    o = slotWorld(e.slot, R.hx, R.hy, f),
    x = R.boss.x + o.dx,
    y = R.boss.y + o.dy,
    d = Math.hypot(x - e.x, y - e.y),
    base = Math.max(1, R.boss.spd / Math.max(1, e.spd));
  const k = d < 2 ? 0 : d < 20 ? (base * d) / 20 : Math.min(f.catchUp, base * 1.25);
  return { x, y, k };
}

/** Plaka eki: lider boss'ta kalan süre ("· 1:15"), öfkede öfke işareti yeri (boş). Lider değilse boş. */
export function leadTag(g: GameScene, e: Enemy) {
  const R = g.lead?.run;
  if (!R || R.boss !== e || !R.clock.timed || R.clock.phase !== 'run') return '';
  return ` · ${clockTag(R.clock.left)}`;
}
