import { BOSSC, ED, PERSONA } from '../data';
import { buildBoard } from '../art/boss-look';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { Audio } from './audio';
import { Sound } from './sound';
import { curseOf } from './agenda';
import { spawnBoss } from './bosses';
import { spawnBug } from './bugs';
import { dossierOf } from './dossier';
import { EventTimeline } from './events';
import { layerRng } from './gen';
import { MODE_NAME } from './mode-menu';
import { enemyHpMul } from './balance';
import { holdFor } from './card-pace';
import { PACE, weekScale } from './meta';
import {
  OT,
  OT_CAP,
  OtRun,
  bossDmgOf,
  bossMul,
  clockText,
  curseOffer,
  darkLevel,
  enemyMul,
  mergeCurses,
  rushSpd,
  otLines,
  otOf,
  otScore,
  stayOk,
  stayRuleOf,
  stayTune,
  type OtEnd,
  type OtEntry,
  type StayRule,
} from './overtime';
import { ivFinaleStart, type IvRun } from './interview-fx';
import type { Rng } from './rng';
import { applyResult, type ResultFx } from './run-result';
import { Save } from './save';
import { pickType } from './spawner';
import { say as sayLine } from './lines/book';
import { STREAM } from './lines/memory';
import { resumeStay } from './resume-fx';

/**
 * Fazla Mesai sahne yapıştırıcısı (saf hesap `systems/overtime.ts`). GameScene yalnız ince kancalar taşır
 * (`startOvertime`, step'te `otStep`, spawn/kill/hit/addGem/damagePlayer içinde tavan ve ölçek). Metin onaylı
 * `overtime.json` satırlarından; ikinci dalga anahtarı yoksa nötr sistem metni (`NEUTRAL`).
 */
export interface OtState {
  run: OtRun;
  entry: OtEntry;
  /** "Kal" uzantısı profili (mod verisi `stay`); başlık girişinde (motor/bot) null */
  rule: StayRule | null;
  /** metin seçimi (simülasyon RNG'sini etkilemez) */
  txt: Rng;
  /** başlangıç paketi: kalan arka arkaya terfi kartı */
  burst: number;
  /** canlı kurul üyesi (final); düşünce kalanlar hızlanır */
  boardN: number;
  /** bu saatin nefes kartı lanet adayları */
  offer: string[];
  /** 05:40 duyurusu yapıldı; bu saatte "iş yükü yarılandı" bandı çıktı */
  metroSaid?: boolean;
  halfSaid?: boolean;
  result?: OtResult;
}
export interface OtResult {
  how: OtEnd;
  entry: OtEntry;
  min: number;
  clock: string;
  hours: number;
  kills: number;
  score: number;
  pay: number;
  capped: boolean;
  newBest: boolean;
  newPer: boolean;
  /** onaylı sonuç satırı (yoksa null; UI nötr metin) */
  line: string | null;
}
export interface OtBreatherMsg {
  hour: number;
  clock: string;
  offers: { id: string; t: string; risk: string }[];
  tea: boolean;
  lock: number;
  /** 24:00 kararı: "Eve git / Sabahla" (Cenk 2026-12-02) */
  midnight: boolean;
}

/** İkinci dalga anahtarları gelene kadar nötr sistem metni (espri değil; onay gerektirmez). */
export const NEUTRAL = {
  stall: 'MESAİ UZADI',
  stallSub: 'İş yükü arttı.',
  /** boss evresinde kaçma önlemi (T7): boss hızlandı */
  rushSub: 'Boss hızlandı.',
  bossKill: 'SAAT KAPANDI',
  breather: 'NEFES',
  record: 'YENİ REKOR',
  teaDenied: 'Çaysız Gün: çay yok.',
  tea: 'Çay: can +%30',
  home: 'Eve git',
  won: 'GECE YARISI',
  dead: 'FESİH',
  gone: 'EVE GİTTİN',
  /** Sabahla (Cenk 2026-12-02): nötr etiket; Narrative satırı sonra */
  dawn: 'Sabahla',
  dawnSub: 'Sabahla · rekor için devam',
  /** 05:40 duyurusu (onaylı `ot.dawn.0540` yoksa) ve 09:00 sistem bandı */
  metroSub: 'İlk sefer kalktı. Mesaiye 3 saat 20 dakika.',
  gm: '09:00 · MESAİ BAŞLADI',
  gmSub: 'CEO kapıda. Dayan.',
  sabahci: 'SABAHÇI',
};

const T = () => OT.tune;
/** Fazla Mesai metni (onaylı `ot.*` havuzu, `ui` kanalı): taze seçim, aynı satır kısa sürede tekrar etmez (D2 motoru). */
const line = (g: GameScene, key: string) =>
  g.ot
    ? (sayLine({ ch: 'ui', who: 'ot', on: key }, STREAM.ot(key), {}, g.ot.txt.next())?.text ?? null)
    : null;

/** Mod adı (onaylı ilk satır ya da nötr). */
export const otName = () =>
  OT.approved ? (OT.lines['ot.mode.name']?.[0] ?? MODE_NAME.overtime) : MODE_NAME.overtime;
/** "Kal" kartı çıkar mı (kural: overtime.ts stayOk). `daily`: Vaka (R21) koşusunda "Kal" yok. */
export const stayOffer = (g: GameScene, win: boolean, finale: boolean, gmStory: boolean) =>
  stayOk(
    {
      win,
      finale,
      gmStory,
      tutorial: g.tutorial,
      inOt: !!g.ot,
      daily: !!g.daily,
      off: !stayRuleOf(g.cfg),
    },
    Save.data,
  );

/**
 * Mülakat Günü 18:00 ('end' olayı; Cenk 2026-12-18): Kal kartı çıkacaksa dünya donar (`over`), kart sorar; çıkmayacaksa
 * bugünkü gibi Sizi Ararız. Git (`dayDone`): Sizi Ararız. Kal: fazla mesai; bittiğinde (`dayDone`) karne, son saatin
 * boss'u düşerse Sizi Ararız (`bossDown`). Gün 18:00'de tamamlanmış sayılır (`iv.done`).
 */
export function ivDayEnd(g: GameScene, iv: IvRun) {
  if (iv.finale || g.over) return;
  if (!stayOffer(g, true, false, false)) return ivFinaleStart(g, iv);
  iv.done = true;
  g.t = Math.max(g.t, 900);
  g.over = true;
  g.joy = null;
  g.dayDone = () => {
    g.dayDone = null;
    g.events.emit('otAskEnd'); // kart düğmesi dışından seçildiyse (bot, test) kart kapanır
    if (g.ot) {
      g.t = Math.max(g.t, 900); // fazla mesai bitti (Eve git / fesih): karne 18:00 olgusuyla
      g.endInterview(true);
      return;
    }
    g.over = false; // Git: Sizi Ararız
    ivFinaleStart(g, iv);
  };
  g.events.emit('otAsk');
}

/** Fazla mesaiyi başlat (sahne GameScene.startOvertime özel alanları ayarladıktan sonra çağırır). */
export function startOt(g: GameScene, entry: OtEntry) {
  if (entry === 'stay') g.events.emit('otAskEnd'); // "Kal?" kartı düğmesi dışından seçildiyse kapanır
  if (entry === 'stay') resumeStay(g); // Mülakat: günün primi devam kaydında (FM ortasında çıkılırsa kaybolmaz)
  const rule = entry === 'stay' ? stayRuleOf(g.cfg) : null,
    run = new OtRun(entry, stayTune(rule)),
    sv = Save.data;
  g.ot = {
    run,
    entry,
    rule,
    txt: layerRng('ot', g.persona, sv.day, (sv.ot?.runs ?? 0) + sv.runs),
    burst: entry === 'title' ? T().starter : 0,
    boardN: 0,
    offer: [],
  };
  g.over = false;
  g.choosing = false;
  g.joy = null;
  g.timeline = new EventTimeline([]);
  g.overtime = 0;
  g.leaveT = 0;
  g.hold = false;
  g.t = T().baseT;
  g.scale_ = 0;
  g.ws = { ...weekScale(entry === 'title' || g.iv ? 1 : Save.weekNo()), ease: false }; // Mülakat takvimsiz
  // alanı temizle (18:00 kazancından kalanlar; başlıktan girişte boş)
  for (const e of g.en) if (!e.dead) g.kill(e, true);
  g.en = [];
  g.bosses = [];
  for (const b of g.ebul) b.spr?.destroy();
  g.ebul = [];
  g.bands = [];
  if (entry === 'title') {
    // Özlük Hakları uygulanır; gün kuralı, gündem, sabah, ruh hali, dünkü twist yok
    g.mod = g.teaMod = g.morn = g.mood = g.agenda = g.curse = null;
    g.dayTags = [];
    g.rule = 'ot';
    g.p.revive = (PERSONA[g.persona].revive || 0) + g.ofx.fx.revive;
    // başlangıç paketi: T39 tek kapı, `starter` seçim tek ekranda (1/3, 2/3, 3/3); SV artırmayan ikramiye ekranı
    g.pendingLv = g.bonusLv = 0;
    g.starterScreen();
    g.lvlReady = 0;
  } else {
    g.agenda = null;
    if (g.curse) run.curses.push(g.curse); // günün laneti fazla mesaiye taşınır, sayılır
  }
  applyCurses(g);
  if (entry === 'title') g.p.hp = g.p.maxHp;
  g.setOvertimeDark(true, darkLevel(1));
  buildBoard(g); // kurul kıyafetleri, sahne geçişinde (art/boss-look.ts)
  run.card = !g.manual && !Save.data.ot?.seen; // ilk giriş ipucu kartı (UIScene)
  g.events.emit('otStart');
}

function applyCurses(g: GameScene) {
  const o = g.ot!;
  g.dfx = mergeCurses(o.run.curses);
  g.curse = o.run.curses[o.run.curses.length - 1] ?? null;
  g.recompute();
}

/** Bütçe düşmanı doğur (gün sonu doğuşuyla aynı tür seçimi + böcekler saat `bugsFrom`'dan itibaren). */
function spawnOne(g: GameScene, strong: boolean) {
  const o = g.ot!,
    t = T(),
    n0 = g.en.length;
  let ty: string;
  if (strong || g.rng.next() < o.run.strongShare()) ty = g.rng.pick(t.strong);
  else {
    const ew: Record<string, number> = { ...g.dfx.ew };
    if (o.run.hour < t.bugsFrom) for (const b of t.bugs) ew[b] = 0;
    ty = pickType(g.t, g.rule, g.rng, g.mod, 1, dossierOf(g.persona).nemesis, ew);
  }
  if (!ED[ty]) ty = 'zombie';
  if (!spawnBug(g, ty)) g.spawnRing(ty);
  for (let i = n0; i < g.en.length; i++) if (!g.en[i].boss) g.en[i].otb = true;
}

/** Düşman ölçeği (GameScene.spawn sonunda). */
export function otScale(g: GameScene, e: Enemy) {
  const o = g.ot;
  if (!o) return;
  if (e.boss) {
    const k = bossMul(o.run.hour).hp;
    e.hp *= k;
    e.maxhp *= k;
    return;
  }
  // can büyümesi girişe göre (`hpT`); g.t = baseT havuz ve puan için sabit
  const m = enemyMul(o.run.hour),
    t = T(),
    hpT = o.entry === 'title' ? t.hpT.title : t.hpT.stay,
    k = (enemyHpMul(hpT) / enemyHpMul(g.t)) * m.hp; // mesainin can eğrisi (balance.json enemy.hpT)
  e.hp *= k;
  e.maxhp *= k;
  e.spd *= m.spd;
  e.dmg *= m.dmg;
}

/**
 * Boss saldırı hasarı çarpanı (GameScene.damagePlayer): saat adımı; kaynak boss ise saatin boss'una göre ek çarpan
 * (`bossDmgBy`, T11: kurul üyeleri `gm` türünde, anahtar saatin boss'u `board`).
 */
export const otBossDmg = (g: GameScene, src?: string) =>
  !g.ot ? 1 : src && ED[src]?.boss ? bossDmgOf(g.ot.run.hour, g.ot.run.bossType) : bossMul(g.ot.run.hour).dmg;

/** Bir adım (GameScene.step, dünya süresiyle). */
export function otStep(g: GameScene, wdt: number, hp0: number) {
  const o = g.ot!,
    r = o.run;
  if (r.over) return;
  if (r.phase === 'boss' && g.p.hp < hp0) r.bossHurt = true;
  let alive = 0;
  for (const e of g.en) if (e.otb && !e.dead) alive++;
  const mom = Math.min(T().momMax, g.mom.spawnMul),
    out = r.step(wdt, alive, OT_CAP.wave - g.en.length, mom);
  if (out.hourStart) hourStart(g);
  for (let i = 0; i < out.spawn; i++) spawnOne(g, i < out.strong);
  if (out.stall) g.banner(NEUTRAL.stall, line(g, 'ot.stall') ?? NEUTRAL.stallSub, true);
  if (out.boss) bossIn(g);
  if (out.rush) bossRush(g);
  // Sabahla: 05:40 duyurusu (prologa bağlanır: ilk sefer); sonrası sert dalgalar (`dawn.hardFrom`)
  const D = T().dawn;
  if (!o.metroSaid && r.hour === D.metroHour && r.clockMin() >= (r.hour - 1) * 60 + D.metroMin) {
    o.metroSaid = true;
    const [h0, ...rest] = (line(g, 'ot.dawn.0540') ?? `05:40 · ${NEUTRAL.metroSub}`).split(' · ');
    g.banner(`${h0} · DUYURU`, rest.join(' · '));
  }
  // iş yükü yarılandı (saat başına bir kez)
  if (!o.halfSaid && r.phase === 'horde' && r.load() >= 0.5) {
    o.halfSaid = true;
    const l = line(g, 'ot.load.half');
    if (l) g.banner(`${clockText(r.clockMin(), r.night)} · İŞ YÜKÜ %50`, l);
  }
  // 09:00: GM'ye `dawn.hold` sn dayanılırsa toplantıya girer (yenilmiş sayılmaz) → mod biter
  if (r.last && r.phase === 'boss' && r.phaseT >= D.hold)
    for (const b of g.bosses) if (!b.dead && !b.seg) g.kill(b, true);
  if (r.phase === 'boss') {
    const live = g.bosses.filter((b) => !b.dead && !b.seg);
    if (o.boardN > 0 && live.length < o.boardN && live.length > 0)
      for (const b of live) b.spd *= 1 + T().boardSpeedUp; // üye düştükçe kalanlar hızlanır
    o.boardN = r.bossType === 'board' ? live.length : 0;
    if (!live.length) bossDown(g);
  }
  if (out.breather) breather(g);
}

/** Boss evresi uzadı (T7): canlı boss'lar hızlanır (tavan oyuncu hızı × over), bant. */
function bossRush(g: GameScene) {
  let up = false;
  for (const b of g.bosses) {
    if (b.dead || b.seg) continue;
    const s = rushSpd(b.spd, g.p.spd);
    if (s > b.spd) up = true;
    b.spd = s;
  }
  if (up) g.banner(NEUTRAL.stall, NEUTRAL.rushSub, true, true); // T21 boss akışı: boss ayaktayken düşer
}

function hourStart(g: GameScene) {
  const r = g.ot!.run,
    h = r.hour;
  g.setOvertimeDark(true, darkLevel(h));
  g.ot!.halfSaid = false;
  // Sabahla saatleri (00:00…08:00): `ot.dawn.hour` havuzunda o saatin satırı (saat önekiyle)
  const hc = clockText((h - 1) * 60, r.night),
    l = r.night
      ? (otLines('ot.dawn.hour')?.find((x) => x.startsWith(hc + ' ')) ?? null)
      : line(g, `ot.hour.start.h${h}`);
  // bant: "18:00 · …" satırı (saat önekiyle yazılmış); yoksa yalnız saat + iş yükü
  const [head, ...rest] = (l ?? hc).split(' · ');
  g.banner(`${head} · ${otName().toLocaleUpperCase('tr')}`, rest.join(' · ') || `İş yükü: ${r.q}`);
}

function bossIn(g: GameScene) {
  const r = g.ot!.run,
    type = r.bossType,
    time = clockText(r.clockMin(), r.night);
  if (type === 'board') return boardIn(g, time);
  const sv = Save.data;
  if (r.last) {
    g.banner(NEUTRAL.gm, NEUTRAL.gmSub, true);
    spawnBoss(g, type, time, line(g, 'ot.dawn.gm.intro') ?? '', true);
    return;
  }
  const seen = (sv.seenBoss ??= []);
  if (!g.manual && !seen.includes(type)) seen.push(type);
  spawnBoss(g, type, time, line(g, `ot.boss.intro.${type}`) ?? '', true);
}

/** Final: Yönetim Kurulu — 3 GM üyesi (Artist kareleri `gmk1..3`, yoksa GM + tint), toplam can GM × boardHp. */
function boardIn(g: GameScene, time: string) {
  const t = T(),
    o = g.ot!,
    names = OT.approved ? (OT.lines['ot.final.attack'] ?? []) : [],
    sp = g.textures.get('sp');
  for (let i = 0; i < 3; i++) {
    const e = g.spawnRing('gm'),
      k = t.boardHp / 3;
    e.hp *= k;
    e.maxhp *= k;
    e.name = names[i] ?? ED.gm.name;
    const skin = t.boardSkins[i];
    if (skin && sp.has(`${skin}_0`)) {
      if (!g.anims.exists(skin))
        g.anims.create({
          key: skin,
          frames: g.anims.generateFrameNames('sp', { prefix: `${skin}_`, start: 0, end: 5 }),
          frameRate: 8,
          repeat: -1,
        });
      e.spr.play(skin).setScale(1);
      e.sc0 = undefined;
      e.r = t.boardR;
    } else e.tint0 = t.boardTint[i];
  }
  o.boardN = 3;
  g.slowmo = 1.6;
  g.flash(BOSSC.gm ?? '#ff5d73');
  const name = OT.approved ? (OT.lines['ot.final.name']?.[0] ?? ED.gm.name!) : ED.gm.name!;
  g.events.emit('bossintro', { type: 'gm', name, time, quote: line(g, 'ot.final.intro') ?? '', fixed: true });
  Sound.boss('gm');
}

function bossDown(g: GameScene) {
  const o = g.ot!,
    r = o.run;
  const midnight = r.bossDown(); // 24:00: nefes kartı "Eve git / Sabahla" kararı
  if (r.last) return void otFinish(g, 'dawn'); // 09:00'a dayandı: Sabahçı
  // Mülakat Günü (stay `end: sizi`): son saatin boss'u düştü → fazla mesai tam primle biter, Sizi Ararız gelir
  if (midnight && o.rule?.end === 'sizi' && g.iv) {
    otFinish(g, 'won', true);
    return void ivFinaleStart(g, g.iv, clockText(r.clockMin(), r.night));
  }
  g.setOvertimeDark(true, darkLevel(r.hour + 1));
  g.banner(
    `${clockText(r.clockMin(), r.night)} · ${midnight ? NEUTRAL.won : NEUTRAL.bossKill}`,
    midnight ? '' : (line(g, 'ot.boss.kill') ?? ''), // 24:00 satırı karar kartında
    false,
    true, // T21 boss akışı: boss düştü, hemen gösterilir
  );
}

function breather(g: GameScene) {
  const o = g.ot!,
    r = o.run;
  g.joy = null;
  o.offer = curseOffer(r.curses, g.persona, g.rng);
  const msg: OtBreatherMsg = {
    hour: r.hour,
    clock: clockText(r.clockMin(), r.night),
    midnight: r.final,
    offers: o.offer.map((id) => {
      const c = curseOf(id)!;
      return { id, t: c.t, risk: c.risk ?? c.eff };
    }),
    tea: !g.dfx.regen0,
    lock: T().lock,
  };
  g.events.emit('otBreather', msg);
}

/** Nefes kartı: lanet seç (aday varsa zorunlu) → çay → sonraki saat + 1 garanti terfi. 24:00'te bu "Sabahla"dır. */
export function otContinue(g: GameScene, curse: string | null) {
  const o = g.ot;
  if (!o || o.run.phase !== 'breather') return false;
  const pick = curse && o.offer.includes(curse) ? curse : (o.offer[0] ?? null);
  o.run.nextHour(pick);
  if (pick) {
    applyCurses(g);
    const c = curseOf(pick)!;
    g.banner(`LANET: ${c.t.toLocaleUpperCase('tr')}`, line(g, `ot.curse.add.${pick}`) ?? c.risk ?? c.eff);
  }
  // çay: lanet seçildikten sonra (Çaysız Gün bilinçli risk)
  if (!g.dfx.regen0) g.p.hp = Math.min(g.p.maxHp, g.p.hp + g.p.maxHp * T().tea);
  g.grantBonus(1); // saat başı garanti kart: T39'dan beri ekran açmaz, sonraki terfi ekranına +1 seçim (SV artmaz)
  g.lvlReady = holdFor(g.rt, g.lvlReady); // T6: nefes kartından hemen sonra terfi kartı değil, kısa nefes
  g.events.emit('otResumed');
  return true;
}

/** Ekran kapandı: başlangıç paketi (T39: tek ekranda `starter` seçim) bitti. */
export function otChosen(g: GameScene) {
  const o = g.ot;
  if (o && o.burst > 0) o.burst = 0;
}

/** Nefes kartında "Eve git". */
/** Nefes kartında "Eve git": 24:00 kararında zafer ('won'), Sabahla'da ve önceki saatlerde 'home' (ikisi de tam prim). */
export const otHome = (g: GameScene) =>
  !!g.ot && g.ot.run.phase === 'breather' && otFinish(g, g.ot.run.final ? 'won' : 'home');

/**
 * Fazla mesai biter: puan, rekor, prim (ölüm %50), kayıt. Ana oyuna güç taşınmaz (terfi/evrim kayda yazılmaz).
 * `quiet`: run sürer (Mülakat son saatinden Sizi Ararız'a geçiş): `over` yok, sonuç kartı yok, sonuç karnede.
 */
export function otFinish(g: GameScene, how: OtEnd, quiet = false) {
  const o = g.ot;
  if (!o || !o.run.end(how)) return false;
  const r = o.run,
    min = r.clockMin(),
    score = otScore({ hoursDone: r.hoursDone, kills: g.p.kills, clean: r.clean, curses: r.curses.length });
  // kayda etki modun kuralından (systems/run-result.ts `overtime`): rekor, prim (ölüm %50), giriş kartı görüldü
  const fx = applyResult(Save.data, g.cfg, {
    rule: 'overtime',
    how,
    persona: g.persona,
    min,
    score,
    hoursDone: r.hoursDone,
    pacePay: PACE.pay,
    week: Save.weekNo(),
  }) as Extract<ResultFx, { rule: 'overtime' }>;
  Save.write();
  if (!quiet) {
    g.over = true;
    g.joy = null;
    Audio.sfx(how === 'dead' ? 'lose' : 'win');
  }
  o.result = {
    how,
    entry: o.entry,
    min,
    clock: clockText(min, r.night),
    hours: r.hoursDone,
    kills: g.p.kills,
    score,
    pay: fx.pay,
    capped: fx.capped,
    newBest: fx.newBest,
    newPer: fx.newPer,
    line: line(
      g,
      how === 'won'
        ? 'ot.midnight.win'
        : how === 'home'
          ? 'ot.gohome.result'
          : how === 'dawn'
            ? 'ot.dawn.win'
            : 'ot.death',
    ),
  };
  if (!quiet) g.events.emit('otOver', o.result);
  return true;
}

/** İlk giriş ipucu kartı kapandı. */
export function otCardDone(g: GameScene) {
  if (!g.ot) return;
  g.ot.run.card = false;
  otOf(Save.data).seen = true;
  Save.write();
}

/** Tavanlar (§8): düşman mermisi fazlası doğmaz (en yenisi silinir). */
export function otCapBullets(g: GameScene) {
  if (!g.ot || g.ebul.length <= OT_CAP.bullets) return;
  for (const b of g.ebul.splice(OT_CAP.bullets)) b.spr?.destroy();
}
/** XP kâğıdı tavanı: üstü en yakın kâğıtla birleşir (değer toplanır). true → yeni kâğıt doğmaz. */
export function otMergeGem(g: GameScene, x: number, y: number, v: number) {
  if (!g.ot || g.gems.length < OT_CAP.gems) return false;
  let best: GameScene['gems'][number] | null = null,
    bd = Infinity;
  for (const q of g.gems) {
    if (q.got || q.seal) continue;
    const d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  if (!best) return false;
  best.v += v;
  return true;
}
/** Hasar sayısı kapalı mı (canlı düşman çokken). */
export const otQuietNums = (g: GameScene) => !!g.ot && g.en.length > OT_CAP.dmgNum;
/** Ölüm parçacığı bütçesi (saat 4+ %50; kozmetik, Math.random serbest). */
export const otFx = (g: GameScene) => !g.ot || g.ot.run.hour < OT_CAP.fxHalfFrom || Math.random() < 0.5;
