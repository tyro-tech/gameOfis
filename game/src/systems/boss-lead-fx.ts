/**
 * BL1 Boss lider: sahne yapıştırıcısı (saf kurallar `boss-lead.ts`, veri `data/boss-lead.json`). GameScene kancaları:
 * `create` → `g.lead = makeLead(...)` (bayrak kapalıyken null); `step` → `leadStep` (saat kilidi `leadHolds`, dalga
 * çarpanı `leadSpawnMul`); `updEnemies` → `leadSteer` (maiyet yuvası, kaçış yönü). UIScene plakası `leadTag`.
 *
 * Yeni boss (saat çizelgesi ya da Fazla Mesai saat başı) sahaya girdiğinde lider yoksa onu lider yapar; bir anda tek
 * lider. Lider ölünce / çekilince / süre + öfke sonrası serbest kalınca maiyet sıradan düşmana döner.
 */
import { BOSS_LEAD, ED, type BossLeadData } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { Save } from './save';
import { lineId, recentOf, remember, streamRng } from './gen';
import { readTime } from './speech';
import { Audio } from './audio';
import { shakeCss } from '../platform/screen';
import type { Rng } from './rng';
import {
  LeadClock,
  LeadTalk,
  clockTag,
  leadOn,
  retinueMul,
  leadTune,
  linePool,
  pickLine,
  slotWorld,
  splitRetinue,
} from './boss-lead';

export interface LeadRun {
  boss: Enemy;
  clock: LeadClock;
  talk: LeadTalk;
  /** boss yönü (yumuşatılmış birim vektör): maiyet arkasında dizilir */
  hx: number;
  hy: number;
  joined: Enemy[];
  firstFlee: boolean;
  /** başta uygulanan maiyet çarpanı (BL3: tempo verisinden); bitişte aynısı geri alınır */
  rm: { hp: number; dmg: number; boss: number };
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
  n: { leads: number; rage: number; free: number; joined: number; fled: number; said: number };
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
    n: { leads: 0, rage: 0, free: 0, joined: 0, fled: 0, said: 0 },
  };
}

/** Saat durmalı mı (lider var, serbest kalmadı). */
export const leadHolds = (g: GameScene) => !!g.lead?.run?.clock.holds;
/** Normal dalga hızı çarpanı (lider varken `spawnMul`, 0 = dalga yok). */
export const leadSpawnMul = (g: GameScene) => (g.lead?.run ? Math.max(0, g.lead.d.spawnMul) : 1);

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

function start(g: GameScene, L: BossLead, boss: Enemy) {
  const d = L.d;
  boss.led = true;
  const tu = leadTune(boss.type, !!g.ot, d, !!g.quick); // boss'a özel > tempo (BL3 `pace`) > genel
  const { join, flee } = splitRetinue(boss, g.en.filter(eligible), tu.n);
  const rm = retinueMul(d, !!g.quick); // BL2: maiyet canı/hasarı, lider boss hasarı (BL3: tempo başına)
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
  const dx = g.p.x - boss.x,
    dy = g.p.y - boss.y,
    m = Math.hypot(dx, dy) || 1;
  L.run = {
    boss,
    clock: new LeadClock(tu.T, tu.release, tu.timed),
    talk: new LeadTalk(d.talk.order, d.talk.gap, () => L.rng.next()),
    hx: dx / m,
    hy: dy / m,
    joined: join,
    firstFlee: true,
    rm,
  };
  L.n.leads++;
  L.n.joined += join.length;
  L.n.fled += flee.length;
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
  g.banner('TOPLANTI UZADI', '', true);
  g.flash('#ff3b4e');
  if (g.cameras?.main) shakeCss(g.cameras.main, 300, 4);
  Audio.sfx('boss');
}

/** Bu akışın balonu hâlâ ekranda mı */
const talking = (g: GameScene, L: BossLead) => !!L.spk && g.bubbles.some((b) => b.e === L.spk);

function talkStep(g: GameScene, L: BossLead, R: LeadRun, dt: number) {
  const kind = R.talk.next(dt, talking(g, L));
  if (!kind) return;
  const pool = linePool(kind, R.boss.type, kind === 'flee' && R.firstFlee, L.d.lines),
    who = (kind === 'join' ? R.joined : L.fled).filter((e) => !e.dead && g.onScreen(e, -12));
  if (!pool.length || !who.length) return R.talk.skip();
  const layer = `lead.${kind}`,
    recent = recentOf(Save.data.hist, layer, R.boss.type),
    t = pickLine(pool, recent, L.rng.next(), lineId);
  if (!t) return R.talk.skip();
  const e = who[Math.floor(L.rng.next() * who.length) % who.length];
  g.say(e, t, readTime(t), 'enemy');
  if (!g.bubbles.some((b) => b.e === e && b.text === t)) return R.talk.retry(); // balon tavanı dolu
  g.speech.heard(e);
  R.talk.said();
  L.spk = e;
  L.n.said++;
  if (kind === 'flee') R.firstFlee = false;
  Save.data.hist = remember(Save.data.hist ?? {}, layer, R.boss.type, lineId(t), L.d.talk.hist);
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
  let R = L.run;
  if (R && R.boss.dead) {
    finish(L);
    R = null;
  }
  if (!R) {
    const b = g.bosses.find((x) => !x.dead && !x.seg && !x.decoy && !x.led);
    if (!b) return;
    start(g, L, b);
    R = L.run!;
  }
  const ev = R.clock.step(dt);
  if (ev === 'rage') enrage(g, L, R.boss);
  if (ev === 'free') {
    L.n.free++;
    R.boss.dmgMul = (R.boss.dmgMul ?? 1) / R.rm.boss; // saat akınca lider indirimi biter
    finish(L);
    return;
  }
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
