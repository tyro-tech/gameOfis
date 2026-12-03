/**
 * Faz 2 sahne yapıştırıcısı (docs/design/faz2-systems.md R8–R12): GameScene'in ince kancaları buraya çağırır.
 * Saf kurallar `systems/faz2.ts` + `systems/progression.ts`'te; burada yalnız sahne durumu okunur/yazılır.
 * `g.f2.on` false iken (onaysız, `?faz2` yok) her fonksiyon bugünkü davranışı döner ve RNG tüketmez.
 *
 * UI kartı için olaylar: `levelup` (CardOption[]; Kapsam Dışı sonrası yeniden), `lunch` (LunchOffer; açılması için
 * dinleyici gerekir: ekran yokken Öğle Arası hiç açılmaz), `lunchDone` (seçim). Eylemler: `GameScene.banCard(i)`,
 * `skipCard()`, `lunchChoose(pick)`.
 */
import { AGENDA, BOSSMOD, DAYRULE, FAZ2, type DayEvent } from '../data';
import { delayBosses, pickBossMods } from './bossmod';
import type { Enemy, GameScene } from '../scenes/GameScene';
import {
  canSkip,
  capHeal,
  deptHit,
  deptKill,
  faz2On,
  lunchPicks,
  neutralize,
  newRun,
  slowBy,
  type Faz2Run,
  type LunchOffer,
  type LunchPick,
} from './faz2';
import {
  applyChoice,
  bannable,
  cardKey,
  lockedB,
  noteOffer,
  replaceCard,
  rollOptions,
  type CardOption,
  type Loadout,
  type RollOpts,
} from './progression';
import { f3Gates, f3Loadout } from './faz3-items';
import { goalLocks } from './goals';
import { Save } from './save';
import { IMPLEMENTED } from './weapons';

const search = () => (typeof location !== 'undefined' ? location.search : '');

/** Run başı: Faz 2 açık mı (onay ya da `?faz2`; eğitim/yolculukta hiç), Kapsam Dışı hakkı, Öğle (yalnız tam mesai). */
export function f2Start(o: { tutorial: boolean; quick: boolean; ot: boolean }): Faz2Run {
  const on = !o.tutorial && faz2On(search());
  if (on) neutralize();
  return newRun(on, { kapsam: Save.up('kapsam'), lunch: !o.quick && !o.ot });
}

/**
 * Sahnenin terfi durumu (Faz 2 alanları run nesnesinin kendisi: `applyChoice` doğrudan yazar) + Faz 3 madde katkısı
 * (`f3Loadout`: R18 Tadil izin listesi; madde kapalıyken pilot = bugünkü).
 */
export const f2Loadout = (
  g: Pick<GameScene, 'w' | 'pas' | 'perks' | 'f2'> & Partial<Pick<GameScene, 'cfx' | 'kit'>>,
): Loadout => {
  const gates = f3Gates(search());
  return {
    w: g.w,
    pas: g.pas,
    perks: g.perks,
    mod: g.f2.mod,
    modOff: g.f2.modOff,
    // Faz D karakter kiti: havuz kuralı + imza değiştiricileri (yalnız Faz 2 kartları açıkken gelir)
    kit: g.kit,
    kmod: g.f2.kmod,
    kTaken: g.f2.kTaken,
    dept: g.f2.dept,
    ...f3Loadout(gates, g.cfx), // R18 izin listesi + R19 sözleşme (maxW, pW)
    // R16: hedefi bitmemiş takaslı havuza girmez, kilitli B şerit olur (madde kapalıyken alan yok = bugünkü)
    ...(gates.goals ? goalLocks(Save.data) : {}),
  };
};
const opts = (g: Pick<GameScene, 'f2'>): RollOpts => ({ faz2: true, banned: g.f2.banned });

/** Kart sahnesi: terfi kartı çekimlerinin okuduğu alanlar (birim test sahte sahneyle çağırır). */
export type CardScene = Pick<GameScene, 'w' | 'pas' | 'perks' | 'f2' | 'cardRng' | 'persona'> &
  Partial<Pick<GameScene, 'lockedB' | 'cfx' | 'kit'>>;

/**
 * Terfi kartları. `fresh`: ekran ilk kez açılıyor (yeniden çekme değil) → Tadil teklif sayacı artar. Departman kartı
 * run'da ilk kez (`FAZ2.dept.first`) sabit gelir; gösterilince `deptShown` (yeniden değerlendirmede de sabit kalır).
 * Kart çekimleri yalnız `g.cardRng` (Faz 3 R21 adım 1): kozmetik `g.rng` çağrıları kart sırasını kaydırmaz.
 */
export function f2Roll(g: CardScene, fresh: boolean): CardOption[] {
  const l = f2Loadout(g);
  if (!g.f2.on) return rollOptions(l, g.cardRng, IMPLEMENTED, g.persona);
  const o = rollOptions(l, g.cardRng, IMPLEMENTED, g.persona, {
    ...opts(g),
    deptFirst: !!FAZ2.dept.first && !g.f2.deptShown,
  });
  if (fresh) noteOffer(l, o);
  if (o.some((x) => x.kind === 'dept')) g.f2.deptShown = true;
  g.lockedB = lockedB(l, o); // R16 kilitli B şeridi (UI; kapalıyken hep null)
  return o;
}

/** R9 vuruş: departman çarpanı (sersemletme/yavaşlatma uygulanır). Kapalıyken 1, RNG yok. */
export function f2HitMul(g: GameScene, e: Enemy, wid: string): number {
  if (!g.f2.on || !wid) return 1;
  const h = deptHit(g.f2.dept, wid, !!e.boss, () => g.rng.next());
  if (h.stun > 0 && !e.boss) e.stun = Math.max(e.stun || 0, h.stun);
  if (h.slow > 0) slowBy(e, h.slow, h.slowT);
  return h.mul;
}

/** R9 devirme: XP çarpanı (Ağ) ve can (İkram, saniyede en çok `dept.healCap`). Kapalıyken 1. */
export function f2KillXp(g: GameScene, wid: string | undefined): number {
  if (!g.f2.on || !wid) return 1;
  const k = deptKill(g.f2.dept, wid);
  if (k.heal > 0) {
    const a = capHeal(g.f2.heal, g.rt, k.heal);
    if (a > 0) g.p.hp = Math.min(g.p.maxHp, g.p.hp + a);
  }
  return k.xp;
}

/**
 * R12 Öğle Arası saati (her adım). Açılırsa dünya `choosing` ile durur, `lunch` olayı gider; true döner.
 * Dinleyici yoksa (UI kartı henüz yok) açılmaz: oyun bugünkü gibi sürer.
 */
export function f2Lunch(g: GameScene): boolean {
  const r = g.f2;
  if (r.lunch.done) return false;
  const boss = g.bosses.some((b) => !b.dead && !b.seg),
    blocked = g.choosing || g.cutting || g.revealing || g.pendingLv > 0 || g.over;
  if (!r.lunch.tick(g.t, g.rt, boss, blocked)) return false;
  if (!g.events.listenerCount('lunch')) return false;
  const masa =
    rollOptions(f2Loadout(g), g.cardRng, IMPLEMENTED, g.persona, { ...opts(g), only: 'p', n: 1 })[0] ?? null;
  const off: LunchOffer<CardOption> = { picks: lunchPicks(!!masa), masa };
  r.lunchOffer = off;
  g.choosing = true;
  g.joy = null;
  g.events.emit('lunch', off);
  return true;
}

/** Öğle seçimi uygula; teklif yoksa ya da kart teklifte değilse false. */
export function f2LunchChoose(g: GameScene, pick: LunchPick): boolean {
  const r = g.f2,
    off = r.lunchOffer as LunchOffer<CardOption> | null;
  if (!off || !off.picks.includes(pick)) return false;
  r.lunchOffer = null;
  r.lunchPick = pick;
  if (pick === 'tabldot') {
    r.hpMul = FAZ2.lunch.hpMul;
    g.recompute();
    g.p.hp = g.p.maxHp;
  } else if (pick === 'masa' && off.masa) {
    applyChoice(f2Loadout(g), off.masa);
    g.recompute();
  } else if (pick === 'tatli') r.xpUntil = g.t + FAZ2.lunch.xpT;
  g.mom.rest();
  g.choosing = false;
  g.lvlReady = Math.max(g.lvlReady, g.rt + 1);
  g.events.emit('lunchDone', pick);
  return true;
}

/** R11 Kapsam Dışı: `i`. kartı run boyu çıkarır, yerine yenisi gelir (`levelup` yeniden). */
export function f2Ban(g: GameScene, i: number): boolean {
  const r = g.f2,
    o = g.options[i];
  if (!g.choosing || r.lunchOffer || !r.on || r.kapsam <= 0 || !o || !bannable(o)) return false;
  r.banned.add(cardKey(o));
  const next = [...g.options];
  replaceCard(f2Loadout(g), g.cardRng, IMPLEMENTED, g.persona, opts(g), next, i);
  r.kapsam--;
  g.options = next;
  g.events.emit('levelup', g.options);
  return true;
}

/** R11 Atla: kart almadan kapat (run primi +%3, en çok 5). */
export function f2Skip(g: GameScene): boolean {
  const r = g.f2;
  if (!g.choosing || r.lunchOffer || !canSkip(r, Save.up('atla'))) return false;
  r.skips++;
  return true;
}

/**
 * R13 boss gündem maddeleri (systems/bossmod.ts): bugünün seçimi + "Ertelendi" kaydırması. Faz 2 kapalı, eğitim ya da
 * Fazla Mesai'de çizelge aynen, madde yok. Test kancası `g.bmodIn` seçimi ezer.
 */
export function f2BossPlan(
  g: GameScene,
  events: DayEvent[],
): { events: DayEvent[]; mods: Record<string, string> } {
  if (g.tutorial || g.otIn || !faz2On(search())) return { events, mods: {} };
  const ag = AGENDA.agenda.find((a) => a.id === g.agenda),
    mods =
      g.bmodIn ??
      pickBossMods(
        {
          persona: g.persona,
          day: Save.data.day,
          runs: Save.data.runs,
          week: Save.weekNo(),
          dayIdx: Save.dayIdx(),
          rule: DAYRULE[Save.dayIdx()].id,
          agendaBoss: Object.keys(ag?.boss ?? {}),
          bosses: events.filter((e) => e.do === 'boss' && e.type).map((e) => e.type!),
        },
        // Faz 3 R20 Not 3 (R13 açıkken): her boss'ta madde. RNG çekişi aynı (boss başı iki), yalnız eşik değişir
        g.gfx.modAll ? { ...BOSSMOD, chance: 1, maxPerDay: Infinity } : BOSSMOD,
      );
  return delayBosses(events, mods);
}
