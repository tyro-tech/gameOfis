/**
 * Faz 2 sahne yapıştırıcısı (docs/design/faz2-systems.md R8–R12): GameScene'in ince kancaları buraya çağırır.
 * Saf kurallar `systems/faz2.ts` + `systems/progression.ts`'te; burada yalnız sahne durumu okunur/yazılır.
 * `g.f2.on` false iken (onaysız, `?faz2` yok) her fonksiyon bugünkü davranışı döner ve RNG tüketmez.
 *
 * UI kartı için olay: `levelup` (CardOption[]; Kapsam Dışı sonrası yeniden). Eylemler: `GameScene.banCard(i)`,
 * `skipCard()`. (R12 Öğle Arası F6B'de silindi, Cenk 2026-12-10.)
 */
import { capCards } from './form';
import { isImza } from './kits';
import { banOf, banLoadout } from './mode-ban';
import { evoLoadout, evoRuleOf } from './evo-zarf';
import { luckK, tierLoadout, tierRuleOf } from './tiers';
import { AGENDA, BOSSMOD, DAYRULE, FAZ2, SURVIVOR, type DayEvent } from '../data';
import { delayBosses, pickBossMods } from './bossmod';
import type { Enemy, GameScene } from '../scenes/GameScene';
import {
  canSkip,
  capHeal,
  deptHit,
  deptKill,
  faz2On,
  neutralize,
  newRun,
  slowBy,
  type Faz2Run,
} from './faz2';
import {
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

/** Run başı: Faz 2 açık mı (onay ya da `?faz2`; eğitim/yolculukta hiç), Kapsam Dışı hakkı (`GameScene.ofx`: Özlük ya da Teklif Paketi). */
export function f2Start(o: { tutorial: boolean; kapsam: number }): Faz2Run {
  const on = !o.tutorial && faz2On(search());
  if (on) neutralize();
  return newRun(on, { kapsam: o.kapsam });
}

/**
 * Sahnenin terfi durumu (Faz 2 alanları run nesnesinin kendisi: `applyChoice` doğrudan yazar) + Faz 3 madde katkısı
 * (`f3Loadout`: R18 Tadil izin listesi; madde kapalıyken pilot = bugünkü).
 */
export const f2Loadout = (
  g: Pick<GameScene, 'w' | 'pas' | 'perks' | 'f2'> & Partial<Pick<GameScene, 'cfx' | 'kit' | 'cfg'>>,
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
    // ADR 0022 Mülakat Günü: 4 pasif yuvası (survivor.json pasMax)
    ...(g.cfg?.iv ? { maxP: SURVIVOR.pasMax } : {}),
    // G: Survivor evrim kuralı (modes.json evo): evrim kartı yok, kademe kartı çarpanları; kural yoksa alan yok
    ...evoLoadout(evoRuleOf(g.cfg)),
    // mod yasak listesi (modes.json ban; Mülakat: Sunum Lazeri + PROJEKSİYON); kural yoksa alan yok
    ...banLoadout(banOf(g.cfg)),
    // S3 kademe profili (modes.json tiers; Mülakat: 5 kademe, 5 + 5 yuva, yeni pasifler, fazlalık gizli); yoksa alan yok
    ...tierLoadout(tierRuleOf(g.cfg)),
    // R16: hedefi bitmemiş takaslı havuza girmez, kilitli B şerit olur (madde kapalıyken alan yok = bugünkü)
    ...(gates.goals ? goalLocks(Save.data) : {}),
  };
};
const opts = (g: Pick<GameScene, 'f2'>): RollOpts => ({ faz2: true, banned: g.f2.banned });

/** Kart sahnesi: terfi kartı çekimlerinin okuduğu alanlar (birim test sahte sahneyle çağırır). */
export type CardScene = Pick<GameScene, 'w' | 'pas' | 'perks' | 'f2' | 'cardRng' | 'persona'> &
  Partial<Pick<GameScene, 'lockedB' | 'cfx' | 'kit' | 'form' | 'cfg'>>;

/**
 * Terfi kartları. `fresh`: ekran ilk kez açılıyor (yeniden çekme değil) → Tadil teklif sayacı artar. Departman kartı
 * run'da ilk kez (`FAZ2.dept.first`) sabit gelir; gösterilince `deptShown` (yeniden değerlendirmede de sabit kalır).
 * Kart çekimleri yalnız `g.cardRng` (Faz 3 R21 adım 1): kozmetik `g.rng` çağrıları kart sırasını kaydırmaz.
 */
export function f2Roll(g: CardScene, fresh: boolean): CardOption[] {
  const l = f2Loadout(g);
  // K9 Onay Zinciri: seçenek tavanı (çekim aynı, RNG aynı; K0'da 3 → dokunmaz)
  const cap = g.form?.cards ?? 3,
    K = l.kit,
    keep = K
      ? (x: CardOption) => (x.kind === 'w' || x.kind === 'evo' || x.kind === 'mod') && isImza(K, x.id)
      : undefined,
    swap = (x: CardOption) => x.kind !== 'evo' && x.kind !== 'mod'; // evrim/Tadil sabit kartı kesilmez
  if (!g.f2.on) return capCards(rollOptions(l, g.cardRng, IMPLEMENTED, g.persona), cap, keep, swap);
  const o = rollOptions(l, g.cardRng, IMPLEMENTED, g.persona, {
    ...opts(g),
    deptFirst: !!FAZ2.dept.first && !g.f2.deptShown,
  });
  if (fresh) noteOffer(l, o);
  luckCard(g, l, o);
  if (o.some((x) => x.kind === 'dept')) g.f2.deptShown = true;
  g.lockedB = lockedB(l, o); // R16 kilitli B şeridi (UI; kapalıyken hep null)
  return capCards(o, cap, keep, swap);
}

/**
 * S3 Şans (Karar 3): terfi ekranında 4. kart olasılığı `şans × luck.card4`. Zar yalnız şans > 0 iken (Şans pasifi
 * alınmamış run'da kart akışı bayt bayt aynı), ek kart düz havuzdan (ekrandaki ve çıkarılan kartlar gelmez).
 */
function luckCard(g: CardScene, l: Loadout, o: CardOption[]) {
  const p = luckK(g.pas, tierRuleOf(g.cfg), 'card4');
  if (!(p > 0) || g.cardRng.next() >= p) return;
  const ex = new Set([...(g.f2.banned ?? []), ...o.map(cardKey)]),
    [n] = rollOptions(l, g.cardRng, IMPLEMENTED, g.persona, { ...opts(g), banned: ex, n: 1 });
  if (n) o.push(n);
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

/** R11 Kapsam Dışı: `i`. kartı run boyu çıkarır, yerine yenisi gelir (`levelup` yeniden). */
export function f2Ban(g: GameScene, i: number): boolean {
  const r = g.f2,
    o = g.options[i];
  if (!g.choosing || !r.on || r.kapsam <= 0 || !o || !bannable(o)) return false;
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
  if (!g.choosing || !canSkip(r, g.ofx.fx.atla)) return false;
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
