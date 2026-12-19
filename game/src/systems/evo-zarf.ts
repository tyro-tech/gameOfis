import MODES_ from '../data/modes.json';
import ENV from '../data/envelope.json';
import { EVOS, PD, TRADE, WD, type Evo } from '../data';
import type { SaveData } from './save';
import { hm } from './interview';
import type { ModeId } from './mode';
import { MODES } from './mode';
import { BAL } from './balance';
import { runEvos } from './mode-ban';
import { applyChoice, evoHint, MAX_LV, PAS_MAX_LV, type CardOption, type Loadout } from './progression';

/**
 * Survivor evrim kuralı (G) ve zarf içeriği (D): docs/design/survivor-mode.md §4.2–4.3. Saf: Phaser yok, `Save` yok
 * (kayıt parametre), rastgelelik çağıranın tek sayısı (`roll`, sahnenin `rng`'si). Sahne yapıştırıcısı
 * `systems/evo-zarf-fx.ts`, kaşe çizimi `UIScene` (`zarf` olayı).
 *
 * - Kural moddan (`modes.json` `modes[].evo` → `evoRules`); `card` profili ya da `ivOnly` profilin takvimli günü (?iv=0,
 *   Hikâye motoru) `null` döner: bütün çağıranlar bugünkü yola düşer (Hikâye, Fazla Mesai, Vaka, eğitim bayt bayt aynı).
 * - `zarf`: evrim terfi kartında çıkmaz. Yalnız `after` (12:00) sonrası `from` (elit, boss) zarfı açılınca, silah son
 *   kademede ve eş pasif eldeyse verilir. Koşul tutmuyorsa zarf bugünkü ödülünü verir (sonraki terfi ekranına +1 seçim).
 * - Öncelik (birden çok uygun evrim): kadro sırası (`l.w` sırası = HUD/org şeması sırası = alınış sırası). İlk alınan
 *   silah oyuncunun en uzun yatırım yaptığıdır (çoğu run'da imza/başlangıç silahı); RNG ve ek durum gerekmez, oyuncu
 *   HUD'dan okuyabilir.
 * - 3'lü zarf (kaynağa göre `triple` şansı): sırayla evrim (uygunsa), en düşük kademeli silahın kademesi, en düşük
 *   kademeli pasifin kademesi; eksik kalan her öğe bugünkü ödül (+1 seçim). Doğrudan uygulanır (VS sandığı gibi seçim
 *   istemez); ekran açmaz. En düşük kademe: 3'lü şans evrimi kısaltmasın (kademe pahalı kalsın).
 */
export type ZarfSrc = 'elite' | 'boss' | 'chain';
export interface EvoRule {
  src: 'card' | 'zarf';
  ivOnly?: boolean;
  /** "HH:MM": bu oyun saatinden (dahil) sonra açılan zarf evrim verebilir */
  after?: string;
  from?: ZarfSrc[];
  evoOwnW?: number;
  ownW?: number;
  triple?: Partial<Record<ZarfSrc, number>>;
  /** kaynağa göre zarfın evrim verme olasılığı (yoksa 1: hazır tarif varsa hep verir); vermezse bugünkü ödül */
  evoP?: Partial<Record<ZarfSrc, number>>;
  /** zarfa ₺ (prime düz): tekli `one`, 3'lü `three`; `full`: build doluyken +1 seçim öğesi başına ₺ (loot paketi) */
  lira?: { one?: number; three?: number; full?: number };
  hidden?: boolean;
}
export const EVO_RULES = MODES_.evoRules as Record<string, EvoRule>;

/** Run'ın evrim kuralı; bugünkü (kart) kural null. */
export function evoRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): EvoRule | null {
  if (!cfg) return null;
  const r = EVO_RULES[MODES[cfg.mode]?.evo ?? 'card'];
  if (!r || r.src !== 'zarf') return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

/** Terfi havuzu katkısı (`f2Loadout`): evrim kartı kapalı, kademe kartı çarpanları. Kural yoksa boş (bugünkü). */
export function evoLoadout(r: EvoRule | null): Pick<Loadout, 'evoCard' | 'ownW' | 'evoOwnW'> {
  if (!r) return {};
  return { evoCard: false, ownW: r.ownW ?? 1, evoOwnW: r.evoOwnW ?? BAL.promo.evoOwnW };
}

/** Evrime hazır tarifler (silah son kademede ya da üstünde, eş pasif elde, evrim yok), kadro sırasıyla. */
export function readyEvos(l: Pick<Loadout, 'w' | 'pas' | 'banW' | 'evoLv'>): Evo[] {
  const out: Evo[] = [],
    lv = l.evoLv ?? BAL.promo.evoLv;
  for (const id of Object.keys(l.w))
    for (const v of runEvos(l.banW))
      if (v.w === id && !l.banW?.has(v.to) && (l.w[id] ?? 0) >= lv && (l.pas[v.p] ?? 0) > 0 && !l.w[v.to])
        out.push(v);
  return out;
}

export type ZarfItem =
  | { kind: 'evo'; id: string; from: string }
  | { kind: 'w'; id: string; lv: number }
  | { kind: 'p'; id: string; lv: number }
  | { kind: 'pick' };
export interface ZarfOut {
  items: ZarfItem[];
  triple: boolean;
}

/** Bu zarf 3'lü mü: kaynak uygun ve `roll` (0–1) şansın altında. Bozuk sayı → hayır. */
export const zarfTriple = (r: EvoRule, src: ZarfSrc, roll: number) =>
  !!r.from?.includes(src) && Number.isFinite(roll) && roll < (r.triple?.[src] ?? 0);

/** Zarfın evrim verebileceği an mı (kaynak + saat). */
export function zarfEvoOk(r: EvoRule, src: ZarfSrc, t: number, roll = 0): boolean {
  const after = hm(r.after ?? '00:00'),
    p = r.evoP?.[src] ?? 1;
  return (
    !!r.from?.includes(src) &&
    Number.isFinite(t) &&
    t >= (Number.isFinite(after) ? after : 0) &&
    (p >= 1 || (Number.isFinite(roll) && roll < p))
  );
}

/** Zarfın ₺'si (kural yoksa 0): tekli küçük, 3'lü büyük. */
export const zarfLira = (r: EvoRule, triple: boolean): number => {
  const n = triple ? r.lira?.three : r.lira?.one;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;
};
/**
 * Build doluyken (`full`) zarfın +1 seçim öğesi neye döner: can yarının altındaysa simit, değilse `lira.full` ₺;
 * kural `full` taşımıyorsa ya da build dolu değilse null (bugünkü +1 seçim).
 */
export function fullSwap(
  r: EvoRule,
  full: boolean,
  hpFrac: number,
): { kind: 'simit' } | { kind: 'lira'; n: number } | null {
  const n = r.lira?.full;
  if (!full || typeof n !== 'number' || !(n > 0)) return null;
  return Number.isFinite(hpFrac) && hpFrac < 0.5 ? { kind: 'simit' } : { kind: 'lira', n };
}
/** `evoP` zarı gerekli mi (kaynak kuralda ve olasılık < 1); değilse zar çekilmez, akış bugünkü gibi kalır. */
export const zarfEvoRolls = (r: EvoRule, src: ZarfSrc): boolean =>
  !!r.from?.includes(src) && (r.evoP?.[src] ?? 1) < 1;

const clone = (l: Loadout): Loadout => ({ ...l, w: { ...l.w }, pas: { ...l.pas } });

/**
 * Zarfın içeriği (uygulamaz; `l` değişmez). Tek öğe: evrim ya da bugünkü ödül. 3'lü: evrim, silah kademesi, pasif
 * kademesi, eksikler +1 seçim. Sıradaki öğe öncekinin uygulanmış hâline bakar (evrimleşen temel silah kademe almaz).
 */
export function zarfItems(
  l: Loadout,
  r: EvoRule,
  src: ZarfSrc,
  t: number,
  triple: boolean,
  evoRoll = 0,
): ZarfOut {
  const n = triple ? 3 : 1,
    x = clone(l),
    items: ZarfItem[] = [];
  const v = zarfEvoOk(r, src, t, evoRoll) ? readyEvos(x)[0] : undefined;
  if (v) {
    const o = { kind: 'evo' as const, id: v.to, from: v.w };
    applyChoice(x, o);
    items.push(o);
  }
  if (triple) {
    const low = <T extends string>(ids: T[], lv: (id: T) => number) =>
      ids.reduce<T | null>((b, id) => (b === null || lv(id) < lv(b) ? id : b), null);
    const w = low(
      Object.keys(x.w).filter(
        (id) => WD[id] && !WD[id].evo && (x.w[id] ?? 0) > 0 && x.w[id] < (x.maxLv ?? MAX_LV),
      ),
      (id) => x.w[id],
    );
    if (w && items.length < n) {
      const o = { kind: 'w' as const, id: w, lv: x.w[w] };
      applyChoice(x, o);
      items.push(o);
    }
    const p = low(
      Object.keys(x.pas).filter(
        (id) =>
          PD[id] &&
          !(id in TRADE) &&
          (x.pas[id] ?? 0) > 0 &&
          x.pas[id] < Math.min(PD[id].max ?? Infinity, x.pasMaxLv ?? PAS_MAX_LV),
      ),
      (id) => x.pas[id],
    );
    if (p && items.length < n) {
      const o = { kind: 'p' as const, id: p, lv: x.pas[p] };
      applyChoice(x, o);
      items.push(o);
    }
  }
  while (items.length < n) items.push({ kind: 'pick' });
  return { items, triple };
}

/**
 * Kart çipi (gizli tarif): "EVRİME 1 ADIM" kuralı (`progression.evoHint`) tutan kart, tarif biliniyorsa (açılmış ya da
 * karnede görülmüş) çip alır; bilinmiyorsa çip yok (tarif ilk seferde gizli). Kural yoksa bugünkü.
 */
export function cardEvoHint(
  l: Pick<Loadout, 'w' | 'pas' | 'banW' | 'evoLv'>,
  o: CardOption,
  r: EvoRule | null,
  sv: RecipeSave,
): boolean {
  if (!evoHint(l, o)) return false;
  if (!r?.hidden) return true;
  const known = knownRecipes(sv),
    lv = l.evoLv ?? BAL.promo.evoLv;
  return runEvos(l.banW).some(
    (v) =>
      known.has(v.to) &&
      !l.w[v.to] &&
      ((o.kind === 'w' && v.w === o.id && (l.pas[v.p] ?? 0) > 0) ||
        (o.kind === 'p' && v.p === o.id && (l.w[v.w] ?? 0) >= lv)),
  );
}

// ---------- metin (approved kapısı) ----------
export type EnvKey = keyof typeof ENV.text;
/** Onaylı metin (`approved`), yoksa nötr sistem metni. Yer tutucular ek almaz. */
export function envText(k: EnvKey, vars: Record<string, string> = {}, E: typeof ENV = ENV): string {
  const src = E.approved ? E.text : E.sys;
  return Object.entries(vars).reduce((s, [a, b]) => s.split(`{${a}}`).join(b), src[k] ?? E.sys[k] ?? '');
}
const nameW = (id: string) => WD[id]?.name ?? id;
const nameP = (id: string) => PD[id]?.name ?? id;
/** Tarif satırı değişkenleri. */
export const recipeVars = (v: Evo) => ({ a: nameW(v.w), b: nameP(v.p), evo: nameW(v.to) });

// ---------- gizli tarif (kayıt) ----------
type RecipeSave = Pick<SaveData, 'evoSeen' | 'evoHint'>;
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
/** Görülen (karne ipucu) ya da açılan tarifler: kart çipi bunlarda görünür. */
export const knownRecipes = (sv: RecipeSave): Set<string> =>
  new Set([...list(sv.evoSeen), ...list(sv.evoHint)]);
/** Karnede görülen tarifi kaydet; yeni yazıldıysa true. */
export function markEvoHint(sv: RecipeSave, to: string): boolean {
  const h = list(sv.evoHint);
  if (h.includes(to) || !EVOS.some((v) => v.to === to)) return false;
  sv.evoHint = [...h, to];
  return true;
}

/**
 * Karne ipucu (CEO 2026-12-18): o run'da silahı son kademeye çıkmış ama evrimi açılmamış (bu run'da da, kayıtta da)
 * çift. Kadro sırasıyla ilki; yoksa null (satır yok). Pasifin elde olması gerekmez: ipucu eşini söyler.
 */
export function karneHint(
  l: Pick<Loadout, 'w' | 'evoLv'>,
  sv: RecipeSave,
  ban?: ReadonlySet<string>,
): Evo | null {
  const open = new Set(list(sv.evoSeen));
  for (const id of Object.keys(l.w))
    for (const v of runEvos(ban))
      if (
        v.w === id &&
        !ban?.has(v.to) &&
        !ban?.has(v.w) &&
        (l.w[id] ?? 0) >= (l.evoLv ?? BAL.promo.evoLv) &&
        !l.w[v.to] &&
        !open.has(v.to)
      )
        return v;
  return null;
}

export type RecipeState = 'open' | 'seen' | 'locked';
/** Kat Rehberi tarif listesi: önce açılanlar, sonra görülenler (ipucu), en sonda kilitliler; grup içinde evos.json sırası. */
export function recipeRows(
  sv: RecipeSave,
  ban?: ReadonlySet<string>,
): { v: Evo; st: RecipeState; name: string; body: string | null }[] {
  const open = new Set(list(sv.evoSeen)),
    seen = new Set(list(sv.evoHint));
  const rank: Record<RecipeState, number> = { open: 0, seen: 1, locked: 2 };
  // mod yasak listesi (Mülakat: Sunum Lazeri): yasak silahın ya da evrimin tarifi satır olmaz
  return runEvos(ban)
    .filter((v) => !ban?.has(v.w) && !ban?.has(v.to))
    .map((v) => {
      const st: RecipeState = open.has(v.to) ? 'open' : seen.has(v.to) ? 'seen' : 'locked';
      const vars = recipeVars(v);
      return {
        v,
        st,
        name: envText(st, vars),
        body: st === 'open' ? v.txt : null,
      };
    })
    .sort((a, b) => rank[a.st] - rank[b.st]); // Array.sort kararlı: grup içinde veri sırası
}
