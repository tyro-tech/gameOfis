import MODES_ from '../data/modes.json';
import { PD, type ModFx } from '../data';
import type { Loadout } from './progression';
import type { ModeId } from './mode';
import { MODES } from './mode';

/**
 * S3 kademe, yuva ve kart havuzu profili (Cenk 2026-12-18 Karar 2 "5 kademe, 5 + 5", Karar 3 şans, vs-function-map §6
 * fazlalık): `modes.json` `modes[].tiers` → `tierRules`. Saf: Phaser, kayıt ve RNG yok. Kural yoksa (`none`) ya da
 * `ivOnly` profilin takvimli günü (?iv=0, Hikâye motoru) `null`: bütün çağıranlar bugünkü yola düşer (Hikâye, Fazla
 * Mesai, Vaka, eğitim bayt bayt aynı; çarpanlar 1, alan yok).
 */
export interface TierRule {
  ivOnly?: boolean;
  maxLv: number;
  pasMaxLv: number;
  evoLv: number;
  maxW: number;
  maxP?: number;
  /** 3 kademeli ortak pasiflerin (pd.json `iv` olmayan) kademe değeri katı */
  pasK?: number;
  /** pd.json `iv` pasifleri havuzda */
  ivPas?: boolean;
  /** false: persona ayrıcalık kartı gelmez */
  perks?: boolean;
  /** false: takaslı pasif gelmez */
  trade?: boolean;
  /** sv sırası (1..maxLv) silah hasarı ve bekleme katı */
  step?: { dmg?: number[]; cd?: number[] };
  /** ortak Tadil katlaması: silah → { kademe, dal etkisi, kart açıklaması } */
  fold?: Record<string, { lv: number; fx: ModFx; desc?: string }>;
  /** kademe kartı açıklaması (sv sırası; boş = wd.json) */
  desc?: string[];
  luck?: { triple?: number; card4?: number; strong?: number };
}
export const TIER_RULES = (MODES_ as unknown as { tierRules: Record<string, TierRule | null> }).tierRules;

/** Run'ın kademe profili; yoksa null (bugünkü). */
export function tierRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): TierRule | null {
  if (!cfg) return null;
  const r = TIER_RULES[(MODES[cfg.mode] as { tiers?: string } | undefined)?.tiers ?? 'none'] ?? null;
  if (!r || (r.ivOnly && !cfg.iv)) return null;
  return r;
}

/** Terfi havuzu katkısı (`f2Loadout`): kademe/yuva tavanı ve gizlenen kart türleri. Kural yoksa boş (bugünkü). */
export function tierLoadout(
  r: TierRule | null,
): Pick<
  Loadout,
  'maxLv' | 'pasMaxLv' | 'evoLv' | 'maxW' | 'maxP' | 'ivPas' | 'noPerks' | 'noTrade' | 'noMod'
> {
  if (!r) return {};
  return {
    maxLv: r.maxLv,
    pasMaxLv: r.pasMaxLv,
    evoLv: r.evoLv,
    maxW: r.maxW,
    ...(r.maxP ? { maxP: r.maxP } : {}),
    ...(r.ivPas ? { ivPas: true } : {}),
    ...(r.perks === false ? { noPerks: true } : {}),
    ...(r.trade === false ? { noTrade: true } : {}),
    ...(r.fold ? { noMod: new Set(Object.keys(r.fold)) } : {}),
  };
}

const at = (a: number[] | undefined, lv: number): number => {
  const v = a?.[Math.floor(lv) - 1];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 1;
};
/** Silah kademesinin hasar katı (kural ya da kademe yoksa 1). `GameScene.hit` uygular, RNG çekmez. */
export const tierDmg = (lv: number | undefined, r: TierRule | null | undefined): number =>
  r && lv ? at(r.step?.dmg, lv) : 1;
/** Silah kademesinin bekleme katı (< 1 daha sık; kural ya da kademe yoksa 1). */
export const tierCd = (lv: number | undefined, r: TierRule | null | undefined): number =>
  r && lv ? at(r.step?.cd, lv) : 1;

/** Katlanmış Tadil dalının etkisi: silah kendi id'siyle (evrim değil) `fold.lv` kademesinde ya da üstünde. */
export function foldFx(
  r: TierRule | null | undefined,
  id: string,
  lv: number | undefined,
): ModFx | undefined {
  const f = r?.fold?.[id];
  return f && (lv ?? 0) >= f.lv ? f.fx : undefined;
}

/**
 * Kademe kartı açıklaması (yeni kademe `lv + 1`): katlanan dalın kademesinde onun açıklaması, değilse `desc`
 * satırı; boşsa null (wd.json satırı). İmza silahında katlama yok (`imza`).
 */
export function tierDesc(
  r: TierRule | null | undefined,
  id: string,
  lv: number,
  imza = false,
): string | null {
  if (!r) return null;
  const f = imza ? undefined : r.fold?.[id]; // imzanın dalı kitten (modFx katlamaz)
  if (f?.desc && lv + 1 === f.lv) return f.desc;
  return r.desc?.[lv] || null;
}

/** Pasifin etkin kademesi: ortak (3 kademeli) pasif `pasK` ile ölçeklenir; iv pasif ve kural yoksa aynen. */
export const pasSv = (id: string, sv: number, r: TierRule | null | undefined): number =>
  r?.pasK && !PD[id]?.iv ? sv * r.pasK : sv;

/** Şans oranı (Şans pasifi kademe × per / 100); kural ya da pasif yoksa 0. */
export function luckOf(pas: Readonly<Record<string, number>>, r: TierRule | null | undefined): number {
  const n = PD.sans?.num,
    sv = pas.sans ?? 0;
  if (!r || !n || !(sv > 0)) return 0;
  return (n.per / 100) * sv;
}
/** Şans etkisi (eksen katı × şans); yoksa 0. */
export const luckK = (
  pas: Readonly<Record<string, number>>,
  r: TierRule | null | undefined,
  k: 'triple' | 'card4' | 'strong',
): number => luckOf(pas, r) * (r?.luck?.[k] ?? 0);
