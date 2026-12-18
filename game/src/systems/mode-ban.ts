import MODES_ from '../data/modes.json';
import { EVOS, WD, type Evo } from '../data';
import type { Kit } from './kits';
import type { ModeId } from './mode';
import { MODES } from './mode';

/**
 * Mod yasak listesi (Cenk 2026-12-18: Mülakat'ta Sunum Lazeri yok): `modes.json` `modes[].ban` → `banRules`. Saf: Phaser
 * ve kayıt yok. Kural yoksa (`none`) ya da `ivOnly` profilin takvimli günü (?iv=0, Hikâye motoru) `null`: bütün
 * çağıranlar bugünkü yola düşer (Hikâye, Fazla Mesai, Vaka, eğitim bayt bayt aynı).
 *
 * - `w`: yasak temel silahlar. Evrimleri (evos.json `to`, wd.json `base`) kendiliğinden yasak: terfi kartında, zarfta,
 *   karne ipucunda, El Kitabı tarif satırında ve "Evrimler" hedef sayısında yok.
 * - `swap`: yasak silah personanın başlangıcında ya da kitin yakın listesinde ise yerine geçen silah (yasak listesi aynı
 *   kalır: yasak zaten teklif edilmez).
 * - `dmg`: silah id'si başına hasar çarpanı (evrim kendi id'siyle ayrı yazılır; yoksa 1). `GameScene.hit` uygular, RNG
 *   çekmez.
 * - `desc`: silah id'si başına kart açıklaması (seviye sırası, null = wd.json); Bedo 2026-12-18: Lodos konisi yalnız
 *   Mülakat'ta, açıklama da yalnız orada değişir. Kart ve mola balonu (UIScene.cardInfo) okur; codex/el kitabı wd.json.
 * - `cd`: silah id'si başına atış aralığı çarpanı (bekleme sayacı dt / cd azalır; yoksa 1). `GameScene` silah döngüsü
 *   uygular (Bedo 2026-12-18: Latte hotfix'i sonrası Pınar Mülakat'ta aşırı güçlü).
 */
export interface BanRule {
  ivOnly?: boolean;
  w: string[];
  swap?: Record<string, string>;
  dmg?: Record<string, number>;
  cd?: Record<string, number>;
  desc?: Record<string, (string | null)[]>;
}
export interface ModeBan {
  /** yasak silah ve evrim id'leri */
  w: ReadonlySet<string>;
  swap: Readonly<Record<string, string>>;
  dmg: Readonly<Record<string, number>>;
  cd: Readonly<Record<string, number>>;
  desc: Readonly<Record<string, readonly (string | null)[]>>;
}
export const BAN_RULES = MODES_.banRules as Record<string, BanRule | null>;

const memo = new Map<BanRule, ModeBan>();
/** Kuralın tam yasak kümesi: temel silahlar + evrimleri. */
export function banSet(r: BanRule): ModeBan {
  let b = memo.get(r);
  if (b) return b;
  const w = new Set(r.w);
  for (const v of EVOS) if (w.has(v.w)) w.add(v.to);
  for (const [id, d] of Object.entries(WD)) if (d.base && w.has(d.base)) w.add(id);
  b = { w, swap: { ...r.swap }, dmg: { ...r.dmg }, cd: { ...r.cd }, desc: { ...r.desc } };
  memo.set(r, b);
  return b;
}

/** Run'ın yasak listesi; yoksa null. */
export function banOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): ModeBan | null {
  if (!cfg) return null;
  const r = BAN_RULES[MODES[cfg.mode]?.ban ?? 'none'];
  if (!r || (!r.w?.length && !r.dmg && !r.cd && !r.desc)) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return banSet(r);
}

/** Mod hasar çarpanı (`dmg`); kural ya da silah yoksa 1. */
export const banDmg = (wid: string, b: ModeBan | null | undefined): number => b?.dmg[wid] ?? 1;

/** Mod atış aralığı çarpanı (`cd`); kural ya da silah yoksa 1. */
export const banCd = (wid: string, b: ModeBan | null | undefined): number => b?.cd[wid] ?? 1;

/** Mod kart açıklaması (`desc`, seviye sırası; null ya da eksik = wd.json satırı). Mekaniği modda değişen silah için. */
export const banDesc = (wid: string, lv: number, b: ModeBan | null | undefined, base: string): string =>
  b?.desc[wid]?.[lv] ?? base;

/** Yasak silahın yerine geçen (yasak değilse kendisi). */
export const banSwap = (id: string, b: ModeBan | null | undefined): string =>
  b?.w.has(id) ? (b.swap[id] ?? id) : id;

/** Kitin yakın listesinde yasak silah varsa `swap`'ı (yoksa çıkar); kural yoksa kit aynen. */
export function banKit(k: Kit | undefined, b: ModeBan | null | undefined): Kit | undefined {
  if (!k || !b || !k.yakin.some((id) => b.w.has(id))) return k;
  const yakin: string[] = [];
  for (const id of k.yakin) {
    const s = banSwap(id, b);
    if (!b.w.has(s) && !yakin.includes(s)) yakin.push(s);
  }
  return { ...k, yakin };
}

/** Yasaklı silah ya da evrim içermeyen tarifler (kural yoksa hepsi). */
export const banEvos = (b: ModeBan | null | undefined): Evo[] =>
  b ? EVOS.filter((v) => !b.w.has(v.w) && !b.w.has(v.to)) : EVOS;

/** Terfi havuzu katkısı (`f2Loadout`): yasak küme; kural yoksa boş (bugünkü). */
export const banLoadout = (b: ModeBan | null | undefined): { banW?: ReadonlySet<string> } =>
  b ? { banW: b.w } : {};
