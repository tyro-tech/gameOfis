/**
 * Survivor Mülakat Günü sahne yapıştırıcısı (ADR 0022; tasarım docs/design/survivor-mode.md §2–§3, §6). Saf kurallar
 * `systems/interview.ts`, kayıt etkisi `systems/interview-result.ts`; burası GameScene'e dokunan kısım: mülakat kartı
 * beklemesi, satır doğuşu, imza olayları (süpürme, kuşatma, akın), elitler, 18:00 "Sizi Ararız" finali ve tutanak.
 * Bayrak kapalıyken (`RunConfig.iv` yok) hiçbir fonksiyon çağrılmaz; Hikâye ve Fazla Mesai bugünkü gibi.
 */
import { reach } from './room-solid';
import { shootTypes } from './form';
import Phaser from 'phaser';
import { ED, SURVIVOR, type DayEvent, type IvRow, type VenueRestart } from '../data';
import { PACE } from './meta';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { Sound } from './sound';
import { BAL, bossHpW, bossRampMul, waveSize } from './balance';
import { streamRng } from './gen';
import type { Rng } from './rng';
import { readTime } from './speech';
import { freezable, sweepable } from './loot';
import type { PickKind } from './pickups';
import { spawnDist } from './spawn-ring';
import { doorsDraw, doorsTick, doorsWarn, type DoorsRun } from './venue-doors-fx';
import { climaDraw, type ClimaRun } from './venue-clima-fx';
import { fetchDraw, fetchStart, fetchTick, type FetchRun } from './venue-fetch-fx';
import { restDraw, restTick, type RestRun } from './venue-rest-fx';
import { stopDraw, stopStart, stopTick, stopWarnings, type StopRun } from './venue-stop-fx';
import { warnIcon } from './waves';
import type { WarnSrc } from './waves-fx';
import { budgetNeed, type ModeBudget } from './xp-budget';
import {
  cardDur,
  clearLane,
  ivEventDef,
  formStep,
  queuePlan,
  rebootAt,
  queueWay,
  ringPlan,
  rowAt,
  rowDeficit,
  siziAng,
  siziCount,
  siziHp,
  siziPay,
  siziSlowComp,
  siziSpeed,
  sweepDir,
  sweepPlan,
  trickleStep,
  type SiziState,
} from './interview';
import { ivOf } from './interview-result';
import { pickAgenda, resolveDay } from './agenda';
import { remember } from './gen';
import { meetBoss, vsShort } from './encounter';
import { Save } from './save';

const TAU = Math.PI * 2;
/** sabit duvar yer işareti (kuşatmanın kırmızısından ayrı: "geçilmez sınır", çelik mavisi) */
const WALL_COL = 0x8fb4d9;

/** Uyarı rozeti kaynağı: üyeler (süpürme, kuşatma) ya da kapı açısı (akın; üyeler henüz doğmadı). */
interface IvWarn {
  members: Enemy[];
  ang?: number;
  /** rozetin yandığı ve söndüğü gerçek sn (`GameScene.rt`) */
  from: number;
  until: number;
  t0: number;
  icon: string;
  n: number;
}
/** Kuşatma yer işareti: merkez, duruş yarıçapı, boşluklar (yalnız çizim). */
interface IvMark {
  x: number;
  y: number;
  R: number;
  half: number;
  gaps: number[];
  t: number;
  T: number;
  /** sabit duvar işareti (ayakta kaldıkça, ayrı renk) */
  wall?: boolean;
}

export interface IvRun {
  /** mülakat kartının kalan gerçek sn'si (0: oyun akar) */
  card: number;
  /** kart ilk kez mi gösterildi (İç ilan satırı) */
  first: boolean;
  venue: string;
  /** 18:00'e ulaşıldı (mülakat tamamlandı) */
  done: boolean;
  /** mülakatçı (17:30 boss'u) yenildi */
  met: boolean;
  /** Sizi Ararız'lardan biri devrildi (gizli son) */
  hidden: boolean;
  final: Enemy | null;
  finale: (SiziState & { clear: number; sayT: number }) | null;
  sizi: Enemy[];
  /** temas sonrası dokunulmazlık (gerçek sn) ve bitişe kalan (−1: yok) */
  inv: number;
  ending: number;
  warns: IvWarn[];
  marks: IvMark[];
  pend: { at: number; fn: () => void }[];
  /** imza olay / elit / boss başlangıç kaydı (oyun sn: plan `at`, gerçekleşen `t`; bot kapısı §2.3 kabul 1) */
  log: { id: string; at: number; t: number }[];
  /** damla doğuş sayaçları (`survivor.json trickle`, `trickleStep`) */
  trk: number[];
  /** yeniden başlatma: geçen sn ve verisi */
  boot: { T: number; R: VenueRestart } | null;
  /** salon kapıları: süren uyarı ya da kapanma */
  doors: DoorsRun | null;
  /** ıslak imza istemi: yerdeki dosya */
  fetch: FetchRun | null;
  /** mola alanı: süren mola */
  rest: RestRun | null;
  /** durak: süren uyarı ya da iniş */
  stop: StopRun | null;
  /** klima bölgeleri (GameScene create kurar; kuralı olmayan mekânda null) */
  clima: ClimaRun | null;
  rng: Rng;
}

/** Run başı (init): kart süresi ilk görüşte uzun. Kayıtta `iv.runs` 0 ise ilk görüş. */
export function newIvRun(seed: number): IvRun {
  const first = Save.apply((sv) => ivOf(sv).runs) === 0;
  return {
    card: cardDur(!first),
    first,
    venue: SURVIVOR.venue,
    done: false,
    met: false,
    hidden: false,
    final: null,
    finale: null,
    sizi: [],
    inv: 0,
    ending: -1,
    warns: [],
    marks: [],
    pend: [],
    log: [],
    trk: [],
    boot: null,
    doors: null,
    fetch: null,
    rest: null,
    stop: null,
    clima: null,
    rng: streamRng(seed, 'iv:fx'),
  };
}

/**
 * Günün gündemi (ADR 0022: gündem kalır, lanet yok). Takvim yok: bağlam hafta 1 Pazartesi, katman tohumu kayıttaki
 * gün + mesai sayısı, dünkü gündem gelmez (`hist`). İlk mülakatta gündem yok (eski "ilk gün yok" kuralı). Test kancası
 * `?agenda=` / sahne verisi önce.
 */
export function ivAgenda(persona: string, hook: string | null | undefined, search: string): string | null {
  const r = resolveDay({ agenda: hook }, search, {});
  if (r.agenda || hook === 'none' || new URLSearchParams(search).get('agenda') === 'none') return r.agenda;
  return Save.apply((sv) => {
    if (ivOf(sv).runs === 0) return null;
    const a = pickAgenda(
      { persona, rule: 'pzt', week: 1, morn: null, mod: null },
      sv.day,
      sv.runs,
      sv.hist,
    ).id;
    sv.hist = remember(sv.hist ?? {}, 'agenda', persona, a);
    return a;
  });
}

/** Mülakat Günü terfi eşiği: gün bütçesi, `survivor.json budget` (T, N) üstüne yazılır (T39/T40 kuralları aynı). */
export function ivNeed(lv: number): number {
  const B = { ...(BAL.xp.budget as ModeBudget), ...SURVIVOR.budget };
  return budgetNeed(lv, B, BAL.xp.salary.frac / BAL.xp.salary.T);
}

/** Satırın türü: `mix` olasılıkla satırın tiplerinden, yoksa günün havuzundan (böcek ve boss kuralları orada). */
export function ivType(g: GameScene, row: IvRow, bossOn: boolean): string {
  // K7 Dijital Dönüşüm: bot payı ×w (listeye kopya; tek `pick`, RNG sayısı aynı; K0'da aynı dizi)
  if (row.types.length && g.rng.next() < SURVIVOR.mix) {
    const ty = g.rng.pick(shootTypes(row.types, g.form.shoot));
    return bossOn && ED[ty]?.bug ? 'zombie' : ty; // boss varken böcek doğmaz (pickType kuralı; mekân satırı)
  }
  return g.waveType(bossOn);
}

/** Satır doğuşu: dalga boyu + en az canlıya eksiğin `fill` payı. Nefeste 0. */
export function ivSpawnN(g: GameScene, row: IvRow | null): number {
  if (!row || row.breath) return 0;
  let alive = 0;
  for (const e of g.en) if (!e.dead && !e.boss && !e.seg) alive++;
  return waveSize(g.t) + rowDeficit(alive, row, SURVIVOR.fill);
}

/** Satırın doğuş aralığı (gerçek sn; momentum ve hafta çarpanı bugünkü gibi bölünür). */
export const ivGap = (g: GameScene, row: IvRow | null) =>
  (row?.gap ?? 1) / Math.max(0.2, g.ws.spawn * g.dfx.spawn * g.mom.spawnMul);

export { rowAt };

/** Oyuncunun hareket açısı (duruyorsa baktığı yön). */
const moveAng = (g: GameScene) => Math.atan2(g.p.dy || 0, g.p.dx || g.p.face || 1);

/** Görüş dışındaki sıradan düşmanlar, en uzaktan başlayarak (formasyon, zincir, maiyet ve hırsız hariç). */
function farOff(g: GameScene): Enemy[] {
  const d2 = (e: Enemy) => (e.x - g.p.x) ** 2 + (e.y - g.p.y) ** 2;
  return g.en
    .filter((e) => sweepable(e) && !e.line && !e.form && !e.lead && !e.chain && !e.took && !e.stolen)
    .filter((e) => !g.onScreen(e, 20))
    .sort((a, b) => d2(b) - d2(a));
}

/** Tavanda `n` kişilik yer: `farOff` başından sessizce çekilir. Döner: boş yer. */
function freeRoom(g: GameScene, n: number): number {
  const live = g.en.filter((e) => !e.dead).length,
    over = live + n - BAL.enemy.cap;
  if (over <= 0) return n;
  const far = farOff(g).slice(0, over);
  for (const e of far) g.kill(e, true);
  return Math.max(0, n - over + far.length);
}

/** Kuyruğun sonundaki yiyecek: eşyanın içinde kalmasın, en yakın boş noktaya (ulaşılabilir) düşer. */
function dropFood(g: GameScene, e: Enemy, food: PickKind) {
  const W = g.walls;
  let x = e.x,
    y = e.y;
  if (W?.hit(x, y, 8, 6))
    find: for (let R = 12; R <= 96; R += 12)
      for (let k = 0; k < 8; k++) {
        const X = e.x + Math.cos((k * TAU) / 8) * R,
          Y = e.y + Math.sin((k * TAU) / 8) * R;
        if (W.hit(X, Y, 8, 6)) continue;
        x = X;
        y = Y;
        break find;
      }
  g.dropPick(food, x, y);
}

const NO_BOOT = { frozen: false, mul: 1, tint: 0 };
/** Yeniden başlatmanın şu anki hâli: donuk mu, hız katı, çarpım tonu (0: ton yok). */
export function rebootNow(iv: IvRun): { frozen: boolean; mul: number; tint: number } {
  if (!iv.boot) return NO_BOOT;
  const { T, R } = iv.boot,
    { frozen, mul, dim } = rebootAt(T, R);
  if (dim <= 0) return { frozen, mul, tint: 0 };
  const c = parseInt(R.dim.slice(1), 16),
    ch = (s: number) => Math.round(255 + (((c >> s) & 255) - 255) * dim) << s;
  return { frozen, mul, tint: ch(16) | ch(8) | ch(0) };
}

/** Sunucu Odası: bant + boss hariç herkes donar (`rebootStep` her adım tazeler; sonradan doğan da donar). */
function reboot(g: GameScene, iv: IvRun, R: VenueRestart) {
  iv.boot = { T: 0, R };
  if (R.title || R.sub) g.banner(R.title ?? '', R.sub ?? '');
}

/** Donma mevcut sersemletme yoluyla (`stun`: yürümez, değmez); süre S3 Süre pasifiyle uzamaz. */
function rebootStep(g: GameScene, iv: IvRun, wdt: number) {
  const B = iv.boot!,
    left = B.R.freeze - B.T;
  if (left > 0)
    for (const e of g.en)
      if (freezable(e)) {
        e.stun = Math.max(e.stun, left / (g.p.durMul ?? 1));
        e.frz = Math.max(e.frz ?? 0, g.rt + left);
      }
  B.T += wdt;
  if (rebootAt(B.T, B.R).done) iv.boot = null;
}

/** İmza olayı (`do: 'iv'`): süpürme / kuşatma / akın / kuyruk. Uyarı rozeti görüşe girişten `warn` sn önce yanar. */
export function ivEvent(g: GameScene, iv: IvRun, ev: DayEvent) {
  const d = ivEventDef(ev.id, g.ivS);
  if (!d) return;
  if (d.form === 'restart') {
    if (d.restart) reboot(g, iv, d.restart);
    return;
  }
  if (d.form === 'doors') {
    if (d.gate) doorsWarn(g, iv, d.gate);
    return;
  }
  if (d.form === 'fetch') {
    if (d.fetch) fetchStart(g, iv, d.fetch, d.fetch.i);
    return;
  }
  if (d.form === 'stop') {
    // rozetteki tahmin: sıradan doğuşun şu anki hızı (düşman / gerçek sn)
    const row = rowAt(g.t, g.ivS);
    if (d.stop) stopStart(g, iv, d.stop, ivSpawnN(g, row) / ivGap(g, row), farOff(g).length);
    return;
  }
  const v = g.view(),
    S = SURVIVOR,
    icon = warnIcon(d.type);
  if (d.form === 'sweep') {
    const doors = Math.max(1, d.doors ?? 1),
      dir0 = sweepDir(v.w, v.h, iv.rng.next());
    for (let k = 0; k < doors; k++) {
      const dir = k ? { x: -dir0.x, y: -dir0.y } : dir0,
        n = Math.round(d.n / doors),
        plan = sweepPlan(v.w, v.h, dir, n, S.sweep, S.warn),
        members: Enemy[] = [];
      for (const m of plan) {
        if (g.full(BAL.enemy.cap)) break;
        const e = g.spawn(d.type, g.p.x + m.x, g.p.y + m.y);
        e.line = { vx: dir.x * S.sweep.spd, vy: dir.y * S.sweep.spd };
        e.life = m.life;
        e.wob = 0;
        members.push(e);
      }
      iv.warns.push({ members, from: g.rt, until: g.rt + S.warn + 1, t0: g.rt, icon, n: members.length });
    }
  } else if (d.form === 'queue') {
    const Q = d.queue;
    if (!Q) return;
    const { dir, side: s0 } = queueWay(g.rng.seed, Q.i, v.w, v.h, Q.off),
      half = (dir.x ? v.w : v.h) / 2,
      W = g.walls,
      // yol: kendi yanında en az eşya/duvara değen şerit (kalan engelin üstünden geçer: kuyruk takılıp dağılmasın)
      side = clearLane(s0, Q.off, (at) => {
        let n = 0;
        for (let k = -half; W && k <= half; k += 12)
          if (W.hit(g.p.x + (dir.x ? k : at), g.p.y + (dir.x ? at : k), Q.gapX, 6)) n++;
        return n;
      }),
      plan = queuePlan(v.w, v.h, dir, side, Q, S.warn),
      members: Enemy[] = [];
    // tavan aşılmaz: yer açılamazsa öndekiler eksilir, son kişi kalır
    const room = freeRoom(g, plan.length);
    for (const m of room > 0 ? plan.slice(-room) : []) {
      const e = g.spawn(m.type, g.p.x + m.x, g.p.y + m.y);
      e.line = { vx: dir.x * Q.spd, vy: dir.y * Q.spd };
      e.life = m.life;
      e.wob = 0;
      e.pass = true;
      if (m.tail) e.tail = { food: Q.food[Q.i % Q.food.length], ring: parseInt(Q.ring.slice(1), 16) };
      members.push(e);
    }
    if (!members.length) return;
    iv.warns.push({ members, from: g.rt, until: g.rt + S.warn + 1, t0: g.rt, icon, n: members.length });
  } else if (d.form === 'ring' || d.form === 'wall') {
    // kuşatma içe yürür ve serbest kalır; duvar hızlı kapanır, durur, süresi dolunca dağılır (işaret ayakta kalır)
    const wall = d.form === 'wall',
      P = wall ? S.wall : S.ring,
      plan = ringPlan(v.w, v.h, d.n, moveAng(g), d.gaps ?? 1, P, S.mark, ED[d.type]?.r ?? 8),
      cx = g.p.x,
      cy = g.p.y,
      members: Enemy[] = [];
    for (const a of plan.angs) {
      const e = g.spawn(d.type, cx + Math.cos(a) * plan.R0, cy + Math.sin(a) * plan.R0);
      e.form = { cx, cy, ang: a, plan, T: 0, max: P.T, gone: wall };
      e.wob = 0;
      members.push(e);
    }
    iv.marks.push({
      x: cx,
      y: cy,
      R: plan.stop,
      half: plan.half,
      gaps: plan.gaps,
      t: 0,
      T: wall ? P.T : S.mark + 0.6,
      wall,
    });
    iv.warns.push({
      members,
      from: g.rt + Math.max(0, S.mark - S.warn),
      until: g.rt + S.mark + 1,
      t0: g.rt,
      icon,
      n: members.length,
    });
  } else {
    // akın: iki karşı kapıdan, `warn` sn sonra `stream` sn boyunca dökülür
    const a0 = iv.rng.next() * TAU,
      doors = Math.max(1, d.doors ?? 1),
      per = Math.ceil(d.n / doors);
    for (let k = 0; k < doors; k++) {
      const ang = a0 + (k * TAU) / doors;
      iv.warns.push({ members: [], ang, from: g.rt, until: g.rt + S.warn, t0: g.rt, icon, n: per });
      for (let i = 0; i < per; i++)
        iv.pend.push({
          at: g.rt + S.warn + (i * S.stream) / per,
          fn: () => {
            if (!g.full(BAL.enemy.cap)) g.spawnGate(d.type, ang + (iv.rng.next() * 2 - 1) * 0.12, 24);
          },
        });
    }
  }
}

/** Elit (§2.3): sıradan tip ×`sc` boy, can ×`hp`, renk halkası; ölünce zarf. */
export function ivElite(g: GameScene, ev: DayEvent) {
  const E = SURVIVOR.elite,
    e = g.spawnRing(ev.type ?? 'zombie', null);
  e.elite = true;
  e.spr.setScale(e.spr.scaleX * E.sc);
  e.r *= E.sc;
  e.hp = e.maxhp *= E.hp;
}

/** Ölüm kancası (GameScene.kill, sessiz değilse): elit zarfı, kuyruğun sonundaki yiyecek, mülakatçı, Sizi Ararız. */
export function ivKilled(g: GameScene, iv: IvRun, e: Enemy) {
  if (e.elite) g.dropPick('zarf', e.x, e.y, 'elite');
  if (e.tail) {
    dropFood(g, e, e.tail.food);
    iv.log.push({ id: 'tail', at: g.t, t: g.t });
  }
  if (e === iv.final) iv.met = true;
  if (e.sizi && !iv.hidden) {
    iv.hidden = true;
    iv.ending = 1.2;
    Sound.event('bossdown');
  }
}

/**
 * 18:00 ('end' olayı, "Kal?" kartında Git) ya da fazla mesainin son saati (`time`, Cenk 2026-12-18): ekran temizlenir,
 * giriş kartı, Sizi Ararız sayacı başlar. Saat 18:00'de kalır (fazla mesaide HUD saati son saatte).
 */
export function ivFinaleStart(g: GameScene, iv: IvRun, time = '18:00') {
  if (iv.finale) return;
  iv.done = true;
  g.t = Math.max(g.t, 900);
  for (const e of g.en) if (!e.dead) g.kill(e, true);
  for (const b of g.ebul) b.spr?.destroy();
  g.ebul = [];
  g.bands = [];
  iv.warns = [];
  iv.marks = [];
  iv.pend = [];
  for (const gm of g.gems) gm.mag = true;
  iv.finale = { T: 0, n: 0, clear: SURVIVOR.finale.clear, sayT: 4 };
  g.banner(SURVIVOR.text.sys.done, '', true, true);
  g.slowmo = 1.6;
  // karşılaşma sayacı yalnız kartın boyunu seçer; kart açıkken dünya (final sayacı, doğuş, prim) adım almaz
  const n = Save.apply((sv) => meetBoss(sv, g.cfg.mode, 'sizi', !g.manual));
  g.events.emit('bossintro', {
    type: 'sizi',
    name: SURVIVOR.text.sizi.name,
    time,
    quote: SURVIVOR.text.sizi.intro,
    mod: null,
    reply: null,
    short: vsShort(n), // ilk iki karşılaşmada tam giriş, sonra kısa (öteki boss'lar gibi; Cenk 2026-12-22)
    fixed: true,
  });
  Sound.boss('sizi', vsShort(n) ? 1 : 0.75);
}

/** Sizi Ararız canı: run'ın CEO canı (saat sonu rampası, hafta çarpanı) × `hpK` × SV / `svDiv`. */
function siziHpNow(g: GameScene) {
  const gm = (ED.gm?.hp ?? 1) * PACE.bossHp * g.ws.boss * bossRampMul(900, 'gm') * bossHpW('gm');
  return siziHp(gm, g.p.level);
}

function spawnSizi(g: GameScene, iv: IvRun) {
  const F = SURVIVOR.finale,
    v = g.view(),
    a = siziAng(g.p.dx || g.p.face || 1, g.p.dy || 0) + (iv.rng.next() * 2 - 1) * 0.5,
    R = spawnDist(v.w, v.h, a, v.edge),
    e = g.spawn('sizi', g.p.x + Math.cos(a) * R, g.p.y + Math.sin(a) * R);
  e.sizi = true;
  e.hp = e.maxhp = siziHpNow(g);
  e.cap = F.hitCap * e.maxhp;
  e.r = F.r;
  e.dmg = 0; // temas kendi kuralıyla (ivTick): yalnız Kıdem Tazminatı korur
  e.wob = 0;
  iv.sizi.push(e);
  iv.finale!.n++;
}

/** Sizi Ararız hareketi (updEnemies): oyuncuya doğru, hız oyuncu hızına göre; ulti yavaşlatması `slow` payıyla. */
export function siziMove(g: GameScene, iv: IvRun, e: Enemy, wdt: number, slowE: number) {
  if (!iv.finale) return;
  const p = g.p,
    t = g.room?.steer(e.x, e.y) ?? p, // oda fiziği: duvarın ardındaysa kapıya (kural yoksa doğrudan)
    dx = t.x - e.x,
    dy = t.y - e.y,
    L = Math.hypot(dx, dy) || 1,
    sp = p.spd * siziSpeed(iv.finale.T) * siziSlowComp(slowE);
  e.x += (dx / L) * sp * wdt;
  e.y += (dy / L) * sp * wdt;
  e.face = dx < 0 ? -1 : 1;
}

/**
 * Formasyon üyesinin hareketi (`formStep`): halka merkezine göre içe yürür, duruşta bekler; süre dolunca kuşatma
 * serbest kovalar, duvar dağılır. Dönüş true: üye sessizce silinmeli (duvar).
 */
export function formMove(e: Enemy, wdt: number): boolean {
  const f = e.form!,
    q = formStep(f, wdt);
  if (q === 'gone' || q === 'chase') {
    delete e.form;
    return q === 'gone';
  }
  e.x = q.x;
  e.y = q.y;
  e.face = Math.cos(f.ang) > 0 ? -1 : 1;
  return false;
}

/**
 * Adım (GameScene.step, dünya akarken): bekleyen akın üyeleri, işaret ve rozet ömrü, final sayacı, Sizi Ararız
 * teması ve sözleri, bitiş gecikmesi.
 */
export function ivTick(g: GameScene, iv: IvRun, raw: number, wdt: number) {
  const now = g.rt;
  if (iv.pend.length) {
    const due = iv.pend.filter((q) => q.at <= now);
    if (due.length) {
      iv.pend = iv.pend.filter((q) => q.at > now);
      for (const q of due) q.fn();
    }
  }
  const still = !!iv.boot && rebootNow(iv).frozen;
  if (iv.boot) rebootStep(g, iv, wdt);
  if (iv.doors) doorsTick(g, iv, raw);
  if (iv.fetch) fetchTick(g, iv, raw);
  restTick(g, iv, raw);
  if (iv.stop) stopTick(g, iv, raw, () => farOff(g));
  iv.clima?.f.tick(now);
  if (!still) for (const m of iv.marks) m.t += wdt; // donuk duvarın işareti de bekler
  iv.marks = iv.marks.filter((m) => m.t < m.T);
  iv.warns = iv.warns.filter((w) => now < w.until && (w.ang !== undefined || w.members.some((e) => !e.dead)));
  const F = iv.finale;
  if (!F) {
    if (g.ot) return; // fazla mesai (18:00 "Kal"): doğuş saatin iş yükünden (overtime-fx), damla yok
    // damla doğuş (atılan düşman): tavan doluysa sayaç bekler
    const alive = (k: string) => {
      let n = 0;
      for (const e of g.en) if (e.type === k && !e.dead) n++;
      return n;
    };
    for (const ty of trickleStep(g.t, raw, iv.trk, alive)) if (!g.full(BAL.enemy.cap)) g.spawnRing(ty);
    return;
  }
  if (iv.ending >= 0) {
    if ((iv.ending -= raw) <= 0) {
      iv.ending = -1;
      g.end(true);
    }
    return;
  }
  if (F.clear > 0) {
    F.clear -= raw;
    return;
  }
  F.T += raw;
  while (F.n < siziCount(F.T)) spawnSizi(g, iv);
  iv.sizi = iv.sizi.filter((e) => !e.dead);
  if (iv.inv > 0) iv.inv -= raw;
  // söz havuzu: arada bir, en yakındaki konuşur (onaylı 4 varyant)
  if ((F.sayT -= raw) <= 0 && iv.sizi.length) {
    F.sayT = 6 + iv.rng.next() * 3;
    const t = iv.rng.pick(SURVIVOR.text.sizi.lines);
    g.say(iv.sizi[0], t, readTime(t, true), 'boss');
  }
  const p = g.p;
  for (const e of iv.sizi) {
    const cd = Math.hypot(p.x - e.x, (p.y - e.y) * 1.4);
    if (cd >= e.r + 6 || iv.inv > 0 || !reach(g, e)) continue; // oda fiziği: duvar ardından değemez
    if (p.revive > 0) {
      // Kıdem Tazminatı: tek koruma. Can geri gelir, kısa dokunulmazlık, Sizi Ararız'lar geri itilir
      p.revive--;
      p.hp = p.maxHp * SURVIVOR.finale.reviveHp;
      iv.inv = SURVIVOR.finale.reviveInv;
      for (const o of iv.sizi) {
        const a = Math.atan2(o.y - p.y, o.x - p.x);
        if (g.room) g.room.push(o, Math.cos(a) * 60, Math.sin(a) * 60);
        else {
          o.x += Math.cos(a) * 60;
          o.y += Math.sin(a) * 60;
        }
        o.stun = SURVIVOR.finale.push;
      }
      g.speech.quip('revive', 0.3);
    } else {
      iv.ending = 0.4;
      p.freeze = 1;
    }
    break;
  }
}

/** Finalde terfi ekranı açılmaz (bekleyenler tutanakta sayılır). */
export const ivBlocksCards = (iv: IvRun | null) => !!iv?.finale;

/** Dayanma primi oranı (tutanak). */
export const ivEndure = (iv: IvRun) => (iv.finale ? siziPay(iv.finale.T) : 0);

/** Uyarı rozetleri (UIScene `drawWaveWarn` grup rozetleriyle birlikte). */
export function ivWarnings(g: GameScene, iv: IvRun): WarnSrc[] {
  const out: WarnSrc[] = stopWarnings(g, iv),
    now = g.rt,
    v = g.view();
  for (const w of iv.warns) {
    if (now < w.from) continue;
    let x: number, y: number;
    if (w.ang !== undefined) {
      const R = spawnDist(v.w, v.h, w.ang, v.edge);
      x = g.p.x + Math.cos(w.ang) * R;
      y = g.p.y + Math.sin(w.ang) * R;
    } else {
      const live = w.members.filter((e) => !e.dead);
      if (!live.length || live.some((e) => g.onScreen(e))) continue;
      x = live.reduce((a, e) => a + e.x, 0) / live.length;
      y = live.reduce((a, e) => a + e.y, 0) / live.length;
    }
    out.push({ x, y, n: w.n, icon: w.icon, label: null, age: now - w.t0 });
  }
  return out;
}

/** Yer çizimi (render): kuşatma işareti (kesik çizgili halka, boşluklar açık), elit ve kuyruk sonu halkaları. */
export function ivDraw(g: GameScene, iv: IvRun, gr: Phaser.GameObjects.Graphics) {
  gr.clear();
  if (iv.doors) doorsDraw(g, iv, gr);
  if (iv.fetch) fetchDraw(iv, gr);
  if (iv.clima) climaDraw(g, iv);
  if (iv.rest) restDraw(iv, gr);
  if (iv.stop) stopDraw(g, iv, gr);
  for (const m of iv.marks) {
    const a = Math.min(1, m.t / 0.2) * Math.max(0, Math.min(1, (m.T - m.t) / 0.4));
    gr.lineStyle(2, m.wall ? WALL_COL : 0xff5d73, (m.wall ? 0.55 : 0.7) * a);
    const seg = 18;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU,
        a1 = a0 + (TAU / seg) * 0.55,
        mid = (a0 + a1) / 2;
      if (m.gaps.some((c) => Math.abs(Math.atan2(Math.sin(mid - c), Math.cos(mid - c))) < m.half)) continue;
      gr.beginPath();
      gr.arc(m.x, m.y, m.R, a0, a1);
      gr.strokePath();
    }
  }
  const col = parseInt(SURVIVOR.elite.ring.slice(1), 16);
  for (const e of g.en) {
    if (e.dead || !(e.elite || e.tail)) continue;
    if (e.tail) {
      // kuyruğun sonundaki kişi: ince, kendi rengi; açık zeminde okunsun diye altında koyu çizgi
      const y = e.y + e.spr.displayHeight * (1 - e.spr.originY) - 4; // ayak hizası
      gr.lineStyle(3, 0x15171c, 0.55).strokeEllipse(e.x, y, e.r * 3.6, e.r * 1.8);
      gr.lineStyle(1, e.tail.ring, 1).strokeEllipse(e.x, y, e.r * 3.6, e.r * 1.8);
      continue;
    }
    gr.lineStyle(2, col, 0.9);
    gr.strokeEllipse(e.x, e.y + 2, e.r * 2.4, e.r * 1.1);
  }
}
