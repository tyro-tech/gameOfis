/**
 * Faz 2 mantığı (docs/design/faz2-systems.md R8–R12): bayrak, takaslı pasif çarpanları, departman bonusu, Öğle Arası.
 * Saf modül (sahne bilmez; Vitest). Kart teklifi `systems/progression.ts`, Tadil dalları `systems/weapons.ts`.
 *
 * METİN KURALI: ad/açıklama Cenk onaylı (2026-12-01) ve veride; oyuncuya yalnız `approved: true` iken çıkar
 * (`f2CardText`, `f2UpgText`, `lunchText`). Cenk 2026-12-02: "Faz 2'yi yaptır, canlıya aldır" → `approved: true`.
 * `false` yapılırsa yeni kartlar, kalemler, Öğle Arası ve boss maddesi oyunda hiç teklif edilmez (kapı testi
 * `faz2.test.ts`); `?faz2` yerel test kancası açar. `neutralize()` takaslıları `PD`'ye ekler (envanter/mola ikonu
 * okusun diye); kart yüzü ve Özlük onaylı metni `f2CardText`/`f2UpgText`'ten okur. Sahne yapıştırıcısı
 * `systems/faz2-fx.ts`, ekran `UIScene.showCards` (terfi + Öğle), `ShopScene` (Özlük 10 kalem).
 */
import {
  type Branch,
  FAZ2,
  PD,
  TRADE,
  UPG,
  UPG_F2,
  WD,
  type DeptFx,
  type Faz2Data,
  type Passive,
  type TagId,
  type TradeAxis,
  type Upgrade,
} from '../data';
import { TAGS, tagsOf } from './tags';

/** `?faz2`: onaysız Faz 2'yi yerel testte açar (nötr id ile). */
export const FAZ2_HOOK = (search: string) => /[?&]faz2\b/.test(search);
/** Faz 2 açık mı: Cenk onayı (`approved: true`) ya da yerel test kancası. */
export const faz2On = (search = '', data: Faz2Data = FAZ2) => data.approved === true || FAZ2_HOOK(search);

let neutral = false;
/**
 * Yalnız Faz 2 açıkken (bir kez): takaslı pasifleri ve Faz 2 Özlük kalemlerini mevcut ekran kabuğunun okuduğu
 * `PD` / `UPG` tablolarına nötr id ile ekler (ad = id, açıklama boş). Ekran kartı gelince kaldırılabilir.
 * Takaslılar terfi havuzuna `rollOptions`'ın kendi takaslı döngüsünden girer (PD döngüsü onları atlar).
 */
export function neutralize() {
  if (neutral) return;
  neutral = true;
  for (const [id, t] of Object.entries(TRADE)) {
    const [axis, v] = Object.entries(t.trade.plus)[0] ?? ['dmg', 0];
    PD[id] ??= {
      name: t.name ?? id,
      icon: t.icon,
      desc: t.desc ?? '',
      num: { stat: axis, per: Math.round(Math.abs(v) * 100) * Math.sign(v), unit: '%' },
    } as Passive;
  }
  for (const [id, u] of Object.entries(UPG_F2))
    UPG[id] ??= { name: u.name ?? id, icon: u.icon, desc: u.desc ?? '', max: u.max, base: u.base } as Upgrade;
}

// ---------- R8 takaslı pasifler ----------
export const isTrade = (id: string) => id in TRADE;
/** sahip olunan farklı takaslı sayısı */
export const tradeCount = (pas: Record<string, number>) =>
  Object.keys(pas).filter((id) => isTrade(id) && pas[id] > 0).length;

/**
 * Takaslıların eksen çarpanı (recompute): her takaslı için `1 + v × sv` (artı ve eksi ayrı ayrı), çarpımsal.
 * `regen` toplamsal (can/sn): Σ v × sv. Takaslı yoksa çarpan 1, regen 0.
 */
export function tradeMul(pas: Record<string, number>, axis: TradeAxis): number {
  let m = axis === 'regen' ? 0 : 1;
  for (const id in pas) {
    const t = TRADE[id],
      sv = pas[id] ?? 0;
    if (!t || sv <= 0) continue;
    for (const side of [t.trade.plus, t.trade.minus]) {
      const v = side[axis];
      if (v === undefined) continue;
      if (axis === 'regen') m += v * sv;
      else m *= 1 + v * sv;
    }
  }
  return m;
}

/** Kart sayısı (UI kartı için, R2 şeması): artı ve eksi; `step` SV başına, `total` alınca. Metin yok. */
export function tradeParts(id: string, lv: number) {
  const t = TRADE[id];
  if (!t) return [];
  const sv = lv + 1;
  const row = (sign: 'plus' | 'minus') =>
    Object.entries(t.trade[sign]).map(([axis, v]) => ({
      sign,
      axis: axis as TradeAxis,
      step: v!,
      total: v! * sv,
    }));
  return [...row('plus'), ...row('minus')];
}

// ---------- R9 departman bonusu ----------
export type DeptSet = Partial<Record<TagId, number>>;
export const deptFx = (tag: TagId): DeptFx | undefined => TAGS[tag]?.bonus?.fx;

/**
 * Departman bonusunun vuruşa etkisi: silahın etiketlerinden alınmış bonuslar (iki etiket = iki bonus, çarpımsal).
 * `roll` yalnız sersemletme ihtimali olan bonus varken çağrılır (Faz 2 kapalıyken RNG tüketmez).
 */
export function deptHit(dept: DeptSet, wid: string, boss: boolean, roll: () => number) {
  const out = { mul: 1, stun: 0, slow: 0, slowT: 0 };
  if (!wid) return out;
  for (const tag of tagsOf(wid)) {
    if (!dept[tag]) continue;
    const f = deptFx(tag);
    if (!f) continue;
    const add = boss && f.bossDmg !== undefined ? f.bossDmg : (f.dmg ?? 0);
    out.mul *= 1 + add;
    if (f.stunP && !boss && roll() < f.stunP) out.stun = Math.max(out.stun, f.stun ?? 0);
    const sl = boss ? (f.slowBoss ?? 0) : (f.slow ?? 0);
    if (sl > 0) {
      out.slow = Math.max(out.slow, sl);
      out.slowT = Math.max(out.slowT, f.slowT ?? 0);
    }
  }
  return out;
}

/** Devirmenin departman ödülü: XP çarpanı ve can (etiketli silahla devrilince). */
export function deptKill(dept: DeptSet, wid: string | undefined) {
  const out = { xp: 1, heal: 0 };
  if (!wid) return out;
  for (const tag of tagsOf(wid)) {
    if (!dept[tag]) continue;
    const f = deptFx(tag);
    if (!f) continue;
    if (f.xp) out.xp *= 1 + f.xp;
    if (f.heal) out.heal += f.heal;
  }
  return out;
}

/** Saniyede en çok `cap` can (kayan değil, gerçek saniye kovası): verilecek miktarı döner, durumu günceller. */
export function capHeal(st: { sec: number; got: number }, rt: number, amt: number, cap = FAZ2.dept.healCap) {
  const sec = Math.floor(rt);
  if (sec !== st.sec) {
    st.sec = sec;
    st.got = 0;
  }
  const g = Math.max(0, Math.min(amt, cap - st.got));
  st.got += g;
  return g;
}

// ---------- R12 Öğle Arası ----------
export type LunchPick = 'tabldot' | 'masa' | 'tatli' | 'skip';
/**
 * Öğle Arası saati: 12:30'da (`t` ≥ `lunch.t`) bir kez açılır. Boss (12:00 Hayro) sahnedeyse beklenir, devrilince
 * `bossDelay` sn (gerçek) sonra açılır; 13:30'da (`lunch.until`) boss hâlâ ayaktaysa beklemek biter, Öğle yine açılır
 * (Bedo §9.1: "Hayro devrilince; en geç 13:30"; boss sahnede kalır, mola bitince dövüş sürer). Terfi / ara sahne
 * açıksa (`blocked`) her zaman kapanınca.
 */
export class LunchClock {
  done = false;
  private wait = -1;
  private sawBoss = false;
  constructor(
    readonly on: boolean,
    private cfg = FAZ2.lunch,
  ) {
    if (!on) this.done = true;
  }
  /** true = şimdi aç (bir kez) */
  tick(t: number, rt: number, bossAlive: boolean, blocked: boolean): boolean {
    if (this.done || t < this.cfg.t) return false;
    if (t > this.cfg.until) {
      // beklemeyi bırakma saati: boss'u ve boss sonrası payı beklemez, yalnız açık ekranı bekler
      if (blocked) return false;
      this.done = true;
      return true;
    }
    if (bossAlive) {
      this.sawBoss = true;
      this.wait = -1;
      return false;
    }
    if (this.sawBoss && this.wait < 0) this.wait = rt + this.cfg.bossDelay;
    if (rt < this.wait || blocked) return false;
    this.done = true;
    return true;
  }
}

/** Faz 2 run durumu (GameScene tutar; `Loadout`'a aynı nesneler girer). */
export interface Faz2Run {
  on: boolean;
  /** Tadil dalı: temel silah id → dal */
  mod: Record<string, Branch>;
  /**
   * Faz D imza değiştiricileri (`systems/kits.ts`): yürürlükteki dallar (en çok `kits.json mod.max`) ve mesaide
   * alınmışlar (yer değiştirmede çıkan da sayılır: her biri bir kez)
   */
  kmod: Record<string, Branch[]>;
  kTaken: Record<string, Branch[]>;
  /** Tadil teklif sayısı (temel silah id → kaç terfide göründü) */
  modOff: Record<string, number>;
  /** alınan departman bonusları */
  dept: DeptSet;
  /** R9 (Bedo §9.2): bu run'da departman kartı gösterildi mi (ilk uygun terfide sabit kart; Kapsam Dışı saymaz) */
  deptShown: boolean;
  /** Kapsam Dışı: run boyu çıkarılan kart anahtarları (`tür:id`) ve kalan hak */
  banned: Set<string>;
  kapsam: number;
  /** Atla: bu run'da kaç kez */
  skips: number;
  /** Öğle Arası */
  lunch: LunchClock;
  lunchPick: LunchPick | null;
  /** Tabldot: max can çarpanı; Tatlı: XP çarpanı `xpUntil` oyun saatine kadar */
  hpMul: number;
  xpUntil: number;
  /** İkram can kovası */
  heal: { sec: number; got: number };
  /** açık Öğle Arası teklifi (ekran açıkken; seçilince null) */
  lunchOffer: LunchOffer | null;
}
export function newRun(on: boolean, opt: { kapsam?: number; lunch?: boolean } = {}): Faz2Run {
  return {
    on,
    mod: {},
    kmod: {},
    kTaken: {},
    modOff: {},
    dept: {},
    deptShown: false,
    banned: new Set(),
    kapsam: on ? (opt.kapsam ?? 0) : 0,
    skips: 0,
    lunch: new LunchClock(on && !!opt.lunch),
    lunchPick: null,
    hpMul: 1,
    xpUntil: 0,
    heal: { sec: -1, got: 0 },
    lunchOffer: null,
  };
}
/** Run primine toplamsal ek pay (Atla × `atla.pay` + Öğle'de inmeme `lunch.pay`); yoksa 0. */
export function runPay(r: Faz2Run) {
  return r.skips * FAZ2.atla.pay + (r.lunchPick === 'skip' ? FAZ2.lunch.pay : 0);
}
/** Tatlı aktif mi: XP çarpanı */
export const lunchXp = (r: Faz2Run, t: number) => (t < r.xpUntil ? FAZ2.lunch.xpMul : 1);
/** Atla (R11) şu an kullanılabilir mi: Faz 2 açık, Özlük'te alınmış (sv ≥ 1), run hakkı (`atla.max`) bitmemiş */
export const canSkip = (r: Faz2Run, atlaLv: number) => r.on && atlaLv > 0 && r.skips < FAZ2.atla.max;

// ---------- yavaşlatma (R9 Dijital, R10 Buzlu Zemin) ----------
/** Oranlı yavaşlatma alanları (`Enemy.dsl` oran, `dslT` kalan sn); `e.slow`'un sabit ×0,55'inden ayrı. */
export interface Slowable {
  dsl?: number;
  dslT?: number;
}
/** `frac` oranında `secs` sn yavaşlat (güçlüsü kalır, süre uzar). */
export function slowBy(e: Slowable, frac: number, secs: number) {
  if (!(frac > 0) || !(secs > 0)) return;
  if (!((e.dslT ?? 0) > 0)) e.dsl = 0;
  e.dsl = Math.min(0.9, Math.max(e.dsl ?? 0, frac));
  e.dslT = Math.max(e.dslT ?? 0, secs);
}
/** hız çarpanı (yavaşlatma yoksa 1) */
export const slowMul = (e: Slowable) => ((e.dslT ?? 0) > 0 ? 1 - (e.dsl ?? 0) : 1);

// ---------- ekran metni (UI kartı okur) ----------
type CardLike =
  | { kind: 'evo' | 'w' | 'p' | 'perk'; id: string }
  | { kind: 'heal' }
  | { kind: 'mod'; id: string; br: Branch }
  | { kind: 'dept'; id: TagId };
/**
 * Faz 2 kartının adı/açıklaması (takaslı, Tadil dalı, departman). Cenk onaylı metin veride durur ama oyuncuya
 * yalnız `approved: true` iken (ya da `?faz2` yerel test) çıkar; kapalıyken ve Faz 2 dışı kartta null.
 */
export function f2CardText(
  o: CardLike,
  search = '',
  data: Faz2Data = FAZ2,
): { name: string; desc: string } | null {
  if (!faz2On(search, data)) return null;
  const pick = (v?: { name?: string; desc?: string }) =>
    v?.name ? { name: v.name, desc: v.desc ?? '' } : null;
  if (o.kind === 'p') return isTrade(o.id) ? pick(TRADE[o.id]) : null;
  if (o.kind === 'mod') return pick(WD[o.id]?.mods?.[o.br]);
  if (o.kind === 'dept') return pick(TAGS[o.id]?.bonus);
  return null;
}
/** Faz 2 Özlük kaleminin adı/açıklaması (Kapsam Dışı, Atla); kapalıyken null */
export function f2UpgText(id: string, search = '', data: Faz2Data = FAZ2) {
  const u = UPG_F2[id];
  return faz2On(search, data) && u?.name ? { name: u.name, desc: u.desc ?? '' } : null;
}
/** Öğle Arası başlığı + kart metinleri; kapalıyken null */
export const lunchText = (search = '', data: Faz2Data = FAZ2) =>
  faz2On(search, data) ? data.text.lunch : null;

/** Öğle Arası teklifi (R12): sabit kartlar + Masa Sohbeti'nin pasif kartı (yoksa o kart gelmez) */
export interface LunchOffer<C = unknown> {
  picks: LunchPick[];
  /** Masa Sohbeti: `rollOptions(..., { only: 'p', n: 1 })` */
  masa: C | null;
}
/** Öğle kartları: Masa Sohbeti yalnız pasif kartı varken; "inme" (`skip`) her zaman (düğme) */
export const lunchPicks = (hasMasa: boolean): LunchPick[] =>
  hasMasa ? ['tabldot', 'masa', 'tatli', 'skip'] : ['tabldot', 'tatli', 'skip'];
