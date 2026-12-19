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
  /** silah id'si başına hedef arama menzili (px); yoksa silahın bugünkü menzili (S2 Karar 1: Latte = asa) */
  range?: Record<string, number>;
  /** S3 §1.3 evrim eşleri: evos.json `ivP` bu run'da eş pasif `p` yerine geçer (`runEvos`) */
  ivP?: boolean;
}
export interface ModeBan {
  /** yasak silah ve evrim id'leri */
  w: ReadonlySet<string>;
  swap: Readonly<Record<string, string>>;
  dmg: Readonly<Record<string, number>>;
  cd: Readonly<Record<string, number>>;
  desc: Readonly<Record<string, readonly (string | null)[]>>;
  range: Readonly<Record<string, number>>;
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
  b = {
    w,
    swap: { ...r.swap },
    dmg: { ...r.dmg },
    cd: { ...r.cd },
    desc: { ...r.desc },
    range: { ...r.range },
  };
  memo.set(r, b);
  // S3: run'da var olan tarifler (yasak düşer; `ivP` kuralında eş pasif yeniden eşlenir), küme kimliğine bağlı
  EVO_OF.set(
    w,
    EVOS.filter((v) => !w.has(v.to)).map((v) => (r.ivP && v.ivP ? { ...v, p: v.ivP } : v)),
  );
  return b;
}

const EVO_OF = new WeakMap<ReadonlySet<string>, readonly Evo[]>();
/**
 * Run'da var olan tarifler (yasak kümesine göre): yasak evrim düşer, Mülakat'ta (`ivP`) eş pasif yeniden eşlenir (S3
 * §1.3: Yaka Kartı + Azami Can, Kartvizit + Şans, Kariyer Postu + Adet). Küme yoksa `EVOS` kendisi (bugünkü sıra ve
 * nesne). Terfi havuzu, zarf, rozet, karne ipucu, tarif satırı ve hedef sayısı hep buradan okur.
 */
export function runEvos(ban?: ReadonlySet<string> | null): readonly Evo[] {
  if (!ban?.size) return EVOS;
  let l = EVO_OF.get(ban);
  if (!l) EVO_OF.set(ban, (l = EVOS.filter((v) => !ban.has(v.to))));
  return l;
}
/** Evrimin bu run'daki tarifi (`runEvos`); yoksa evos.json kaydı. */
export const runEvo = (to: string, ban?: ReadonlySet<string> | null): Evo | undefined =>
  runEvos(ban).find((v) => v.to === to) ?? EVOS.find((v) => v.to === to);

/**
 * Yalnız Mülakat Günü tarifleri (evos.json `iv`, S2): Mülakat dışı run'ın yasak kümesi. Hikâye/FM/Vaka/eğitim bu
 * evrimleri hiç görmez (terfi kartı, EVRİME 1 ADIM rozeti, eş pasif ağırlığı, tarif ve "Evrimler" hedef sayısı eski).
 * Tarif yoksa null (bugünkü).
 */
const IV_EVOS = EVOS.filter((v) => v.iv).map((v) => v.to);
export const NON_IV_BAN: ModeBan | null = IV_EVOS.length
  ? { w: new Set(IV_EVOS), swap: {}, dmg: {}, cd: {}, desc: {}, range: {} }
  : null;

/** Run'ın yasak listesi; yoksa null (Mülakat dışı run'da yalnız Mülakat tarifleri: `NON_IV_BAN`). */
export function banOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): ModeBan | null {
  if (!cfg) return null;
  const r = BAN_RULES[MODES[cfg.mode]?.ban ?? 'none'];
  const on = !!r && !!(r.w?.length || r.dmg || r.cd || r.desc || r.range) && !(r.ivOnly && !cfg.iv);
  if (on) return banSet(r);
  return NON_IV_BAN; // S2: Mülakat dışı her run'da (FM dahil) Mülakat tarifleri yok
}

/** Mod hedef arama menzili (`range`); kural ya da silah yoksa `def` (silahın bugünkü menzili). */
export const banRange = (wid: string, b: ModeBan | null | undefined, def: number): number =>
  b?.range[wid] ?? def;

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
