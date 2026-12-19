import { EVOS, FAZ2, PD, PERKS, TRADE, WD, type Branch, type TagId } from '../data';
import type { Rng } from './rng';
import { tradeCount } from './faz2';
import { MOD_PILOT } from './faz3-items';
import { pairedTags, TAGS } from './tags';
import { BAL } from './balance';
import { imzaLv, isImza, kitBranches, nearMul, poolAllowed, KITS, type Kit } from './kits';
import { runEvos } from './mode-ban';

/**
 * Terfi kartları ve evrim — prototipteki rollOptions() / choose() (v2-game.js 621–639).
 * Saf fonksiyonlar: sahneye bağımlı değil, birim test edilebilir.
 */
export interface Loadout {
  /** silah id → seviye */
  w: Record<string, number>;
  /** pasif id → seviye */
  pas: Record<string, number>;
  /** karaktere özel ayrıcalık id → seviye */
  perks?: Record<string, number>;
  /** Faz 2 R10 Tadil: temel silah id → dal; teklif sayısı (en çok `FAZ2.mod.offers`) */
  mod?: Record<string, Branch>;
  modOff?: Record<string, number>;
  /** Faz 2 R9: alınan departman bonusları */
  dept?: Partial<Record<TagId, number>>;
  /**
   * Faz 3 R18 izin listesi (`systems/faz3-items.ts` `modAllow`): Tadil yalnız bu temel silahlara teklif edilir.
   * Yoksa pilot (Faz 2 R10: latte, faks, atas, excel) = bugünkü.
   */
  modAllow?: ReadonlySet<string>;
  /**
   * Faz 3 R16 (`systems/goals.ts` `goalLocks`; yalnız madde açıkken): hedefi bitmemiş takaslılar havuza girmez,
   * B dalı kilitli temel silahlarda Tadil terfisi A + 2 normal kart (kilitli şerit arayüzden: `lockedB`).
   */
  lockTrade?: ReadonlySet<string>;
  lockB?: ReadonlySet<string>;
  /**
   * Faz 3 R19 sözleşme (`systems/contract.ts contractLoadout`; yalnız madde açıkken): en çok silah (Proje Bazlı: 1 =
   * yeni silah kartı gelmez) ve pasif kart ağırlığı çarpanı. Yoksa bugünkü (6 silah, ×1).
   */
  maxW?: number;
  pW?: number;
  /** Survivor Mülakat Günü (ADR 0022, `survivor.json pasMax`): en çok pasif yuvası; yoksa sınırsız (bugünkü) */
  maxP?: number;
  /**
   * Survivor evrim kuralı (G, `systems/evo-zarf.ts evoLoadout`; yoksa bugünkü): `evoCard: false` evrim terfi kartında
   * çıkmaz (zarftan gelir), `ownW` sahip olunan silahın kademe kartı ağırlık çarpanı (kademe pahalı), `evoOwnW` eş
   * pasifi eldeki silahın çarpanı (`promo.evoOwnW` yerine).
   */
  evoCard?: false;
  ownW?: number;
  evoOwnW?: number;
  /**
   * Faz D karakter kiti (`systems/kits.ts`; yoksa bugünkü havuz): yasak ve başkasının imzası gelmez, yakın silah ×
   * `nearW`, imza değiştiricileri havuzda, ekranda imza ailesi kartı (imza sv artışı varken). `kmod` yürürlükteki, `kTaken` alınmış
   * değiştiriciler (Faz2Run nesneleri).
   */
  kit?: Kit;
  /** Mod yasak listesi (`systems/mode-ban.ts banOf`; yoksa bugünkü): bu silah ve evrimler havuza girmez */
  banW?: ReadonlySet<string>;
  kmod?: Record<string, Branch[]>;
  kTaken?: Record<string, Branch[]>;
  /**
   * S3 kademe profili (`systems/tiers.ts tierLoadout`; yoksa bugünkü `promo` 3 kademe): silah/pasif kademe tavanı,
   * evrim kademesi; `ivPas` pd.json `iv` pasifleri havuzda; `noPerks` persona ayrıcalık kartı yok, `noTrade` takaslı
   * yok, `noMod` bu silahlara Tadil kartı yok (dal kademe 4–5'e katlanır).
   */
  maxLv?: number;
  pasMaxLv?: number;
  evoLv?: number;
  ivPas?: boolean;
  noPerks?: boolean;
  noTrade?: boolean;
  noMod?: ReadonlySet<string>;
}
export type Option =
  | { kind: 'evo'; id: string; from: string }
  | { kind: 'w'; id: string; lv: number }
  | { kind: 'p'; id: string; lv: number }
  | { kind: 'perk'; id: string; lv: number }
  | { kind: 'heal'; amt: number };
/** Faz 2 R10: Tadil dalı (`id` temel silah) */
/** `swap`: imza değiştirici yer değiştirme sorusu (Faz D): bu dal çıkar */
export type ModOption = { kind: 'mod'; id: string; br: Branch; swap?: boolean };
/** Faz 2 R9: departman bonusu */
export type DeptOption = { kind: 'dept'; id: TagId };
/**
 * Terfi kartı (Faz 2 türleri dahil). `Option` bugünkü ekran kabuğunun bildiği türler; UI kartı Faz 2 kartlarını
 * çizdiğinde `Option` yerine bunu kullanır (`GameScene.options` `CardOption[]`).
 */
export type CardOption = Option | ModOption | DeptOption;

/** Faz 2 teklif seçenekleri. Hiçbiri verilmezse `rollOptions` bugünkü davranışın aynısıdır (RNG dahil). */
export interface RollOpts {
  /** Faz 2 kartları (takaslı, Tadil, departman) havuza girer */
  faz2?: boolean;
  /** R11 Kapsam Dışı: run boyu çıkarılan kart anahtarları (`cardKey`); evrim/Tadil/departman/can çıkarılamaz */
  banned?: ReadonlySet<string>;
  /** yalnız bu türden havuz kartı (R12 Masa Sohbeti: 'p') */
  only?: 'w' | 'p';
  /** düz havuz: yalnız ağırlıklı havuzdan `n` kart (evrim/Tadil/departman/özel/can doldurma yok) */
  n?: number;
  /**
   * R9 (Bedo §9.2): run'da departman kartı henüz gösterilmedi → uygun bonus varsa (evrim/Tadil yokken) kart havuz
   * çekişi yerine sabit gelir (yeri persona kartı gibi rastgele). Çağıran `FAZ2.dept.first && !run.deptShown` verir.
   */
  deptFirst?: boolean;
}
/** Kart anahtarı (Kapsam Dışı, bot sayacı): `tür:id`, can `heal:miktar` */
export const cardKey = (o: CardOption) =>
  o.kind === 'heal' ? `heal:${o.amt}` : o.kind === 'mod' ? `mod:${o.id}:${o.br}` : `${o.kind}:${o.id}`;
/** Kapsam Dışı çıkarabilir mi (R11): evrim, Tadil, departman ve can kartları hayır */
export const bannable = (o: CardOption) => o.kind === 'w' || o.kind === 'p' || o.kind === 'perk';
/** "Özel karar" kartı (R8–R10 teklif kuralı: bir terfide en çok bir tür): evrim, Tadil, departman */
export const special = (o: CardOption) => o.kind === 'evo' || o.kind === 'mod' || o.kind === 'dept';

/**
 * Bekleyen Tadil (R10): `mods`'lu ve izinli (`l.modAllow`, yoksa pilot; Faz 3 R18) temel silah sv ≥ `FAZ2.mod.lv`,
 * dalı yok, teklif hakkı bitmemiş. En yüksek sv, eşitse wd.json sırası.
 */
export function pendingMod(l: Loadout): string | null {
  const allow = l.modAllow ?? MOD_PILOT;
  let best: string | null = null;
  for (const id in WD) {
    const lv = l.w[id] ?? 0;
    if (!WD[id].mods || WD[id].evo || !allow.has(id) || lv < FAZ2.mod.lv || l.mod?.[id]) continue;
    if (l.kit?.imza === id) continue; // Faz D: imzada değiştiriciler havuzdan (A/B kilidi yok)
    if (l.noMod?.has(id)) continue; // S3: dal kademe 4–5'e katlandı (Mülakat)
    if ((l.modOff?.[id] ?? 0) >= FAZ2.mod.offers) continue;
    if (!best || lv > l.w[best]) best = id;
  }
  return best;
}
/** Uygun departman bonusları (R9): en az iki silahta ortak etiket, bonusu var, alınmamış */
export const deptReady = (l: Loadout): TagId[] =>
  pairedTags(Object.keys(l.w)).filter((t) => !l.dept?.[t] && !!TAGS[t]?.bonus);

/** Terfi ekranı açıldı (yeniden çekme değil): Tadil teklif sayacını artırır (3 terfi sonra düşer). */
export function noteOffer(l: Loadout, opts: readonly CardOption[]) {
  for (const id of new Set(opts.filter((o) => o.kind === 'mod').map((o) => o.id)))
    if (l.modOff) l.modOff[id] = (l.modOff[id] ?? 0) + 1;
}

/**
 * T29: eldeki evrim kartlarının bileşen kart anahtarları (`w:<temel silah>`, `p:<eş pasif>`). Evrim sunulmuşken bu
 * kartların düz yükseltmesi aynı ele gelmez (Cenk 2026-12-12: "hem evrim geliyor hem normal yükseltme aynı anda").
 */
export function evoParts(cards: readonly CardOption[]): Set<string> {
  const out = new Set<string>();
  for (const c of cards) {
    if (c.kind !== 'evo') continue;
    const v = EVOS.find((x) => x.to === c.id);
    if (v) out.add(`w:${v.w}`).add(`p:${v.p}`);
  }
  return out;
}
/**
 * "EVRİME 1 ADIM" rozeti: bu kart evrimi hazır eder mi? Silah kartı silahı tam `promo.evoLv`'ye çıkarır ve eş pasif
 * eldedir; ya da yeni pasif kartı, `promo.evoLv`'deki silahın eksik eşidir. Evrim zaten hazırsa (silah eşikte ya da
 * üstünde, pasif elde) rozet yok: evrim kartı o terfide zaten sunulur (T29).
 */
export function evoHint(l: Pick<Loadout, 'w' | 'pas' | 'banW' | 'evoLv'>, o: CardOption): boolean {
  const lv = l.evoLv ?? BAL.promo.evoLv;
  if (o.kind === 'w')
    return o.lv < lv && o.lv + 1 >= lv && evosOf(l).some((v) => v.w === o.id && !l.w[v.to] && l.pas[v.p]);
  if (o.kind === 'p' && !o.lv)
    return evosOf(l).some((v) => v.p === o.id && (l.w[v.w] ?? 0) >= lv && !l.w[v.to]);
  return false;
}

/**
 * Run'da var olan tarifler: yasak kümesindeki evrim düşer (S2: yalnız Mülakat tarifleri Mülakat dışı run'da
 * `NON_IV_BAN`'dadır). Yasak yoksa `EVOS` kendisi (bugünkü sıra ve nesne).
 */
const evosOf = (l: Pick<Loadout, 'banW'>) => runEvos(l.banW);

/** Dolu pasif yuvası sayısı (takaslılar dahil; sv 0 sayılmaz). */
export const pasCount = (pas: Readonly<Record<string, number>>) =>
  Object.values(pas).filter((v) => v > 0).length;
/** Silah yuvası (`balance.json` promo.maxWeapons; çağrı anında okunur: TUNE denemesi). */
export const maxWeapons = () => BAL.promo.maxWeapons;
export const MAX_WEAPONS = BAL.promo.maxWeapons;
/**
 * Silah kademesi (T30g, Cenk onayı: 5 seviye → 3 kademe; `promo.maxLv`). wd.json dizileri bu uzunlukta; son kademe
 * eski sv 5 gücü. Terfi ekranının şeması (`promo-sheet.ts` `tiersOf`) buradan okur.
 */
export const MAX_LV = BAL.promo.maxLv;
/** Pasif kademesi (`promo.pasMaxLv`; pd.json `num.per` ×5/3: son kademe eski sv 5). Takaslıların kendi `max`'ı var. */
export const PAS_MAX_LV = BAL.promo.pasMaxLv;
/**
 * Evrim için gereken silah seviyesi. Denetim 2026-11-30: sv5'te rastgele seçen oyuncu kısa mesaide evrimi %1,5
 * görüyordu; sv4 + pasif ve evrim pasifinin ağırlığı artınca hedef ≥%25.
 */
export const EVO_LV = BAL.promo.evoLv;
/**
 * E6 (docs/design/faz3-systems.md "Ölçüm (2026-12-02)"): eş pasifi elde olan sahip olunan silahın kart ağırlığı
 * çarpanı. Darboğaz silah tarafında (başlangıç silahı sv4'e çıkmıyordu); eş pasif ağırlığı (5) değişmez (E4 yok).
 */
export const EVO_OWN_W = BAL.promo.evoOwnW;
/** Karaktere özel kartın bir terfide gelme ihtimali (eskiden her terfide garanti: seçimlerin %31'i). */
export const PERK_CHANCE = BAL.promo.perkChance;

type Weighted = Exclude<CardOption, { kind: 'evo' | 'heal' | 'perk' }> & { wg: number };

/** Ağırlıklı havuz (silah + düz pasif; Faz 2'de + takaslı). Sıra RNG'ye girer: değiştirme. */
function basePool(
  l: Loadout,
  implemented: Set<string>,
  persona: string | undefined,
  o: RollOpts,
): Weighted[] {
  const pool: Weighted[] = [];
  const wc = Object.keys(l.w).length,
    K = l.kit,
    evos = evosOf(l);
  if (o.only !== 'p')
    for (const id in WD) {
      if (WD[id].evo || !implemented.has(id)) continue;
      if (WD[id].only && WD[id].only !== persona) continue;
      if (evos.some((v) => v.w === id && l.w[v.to])) continue;
      if (l.banW?.has(id)) continue; // mod yasak listesi (Mülakat: Sunum Lazeri)
      if (!poolAllowed(K, id, !!l.w[id])) continue; // Faz D: yasak, başkasının imzası
      const lv = l.w[id] ?? 0;
      if (lv < (l.maxLv ?? MAX_LV) && (lv || wc < (l.maxW ?? maxWeapons()))) {
        const evoReady = lv > 0 && evos.some((v) => v.w === id && l.pas[v.p]); // E6
        pool.push({
          kind: 'w',
          id,
          lv,
          wg: lv
            ? (2.2 + 0.9 * lv) * (evoReady ? (l.evoOwnW ?? BAL.promo.evoOwnW) : 1) * (l.ownW ?? 1)
            : (WD[id].only ? 2.5 : 1) * nearMul(K, id),
        });
      }
    }
  // Faz D imza değiştiricileri: imza sv ≥ fromLv, mesaide her biri bir kez; ailenin toplam ağırlığı imza sv artışınınki
  if (K && o.faz2 && o.only === undefined) {
    const lv = imzaLv(K, l.w),
      left = kitBranches(K).filter((b) => !l.kTaken?.[K.imza]?.includes(b) && !l.kmod?.[K.imza]?.includes(b));
    if (lv >= KITS.mod.fromLv && left.length) {
      const wg = ((2.2 + 0.9 * Math.min(lv, MAX_LV - 1)) * KITS.mod.w) / left.length;
      for (const br of left) pool.push({ kind: 'mod', id: K.imza, br, wg });
    }
  }
  if (o.only !== 'w') {
    const pFull = pasCount(l.pas) >= (l.maxP ?? Infinity);
    for (const id in PD) {
      if (id in TRADE) continue; // `?faz2` nötr kabuğu PD'ye ekler; takaslılar aşağıda kendi ağırlığıyla
      if (PD[id].iv && !l.ivPas) continue; // S3: Mülakat pasifleri yalnız kademe profilinde
      const lv = l.pas[id] ?? 0;
      if (!lv && K?.yasakP?.includes(id)) continue; // Faz D / FK2: yasak pasif (elindeyse etkilenmez)
      if (lv < Math.min(PD[id].max ?? Infinity, l.pasMaxLv ?? PAS_MAX_LV) && (lv || !pFull))
        pool.push({
          kind: 'p',
          id,
          lv,
          wg:
            (lv
              ? 1.6
              : evos.some((v) => v.p === id && (l.w[v.w] ?? 0) >= 2)
                ? 5
                : evos.some((v) => v.p === id && l.w[v.w])
                  ? 2
                  : 1) * (l.pW ?? 1), // R19 Proje Bazlı
        });
    }
    // R8 takaslı: yeni 0,6 (run'da < 2 takaslı varken), sahip olunan 1,2; 2 farklı takaslıdan sonra yenisi yok
    if (o.faz2 && !l.noTrade) {
      const tc = tradeCount(l.pas);
      for (const id in TRADE) {
        if (l.lockTrade?.has(id)) continue; // R16: hedefi bitmemiş takaslı
        const lv = l.pas[id] ?? 0;
        if (lv >= (TRADE[id].max ?? PAS_MAX_LV)) continue;
        if (!lv && (tc >= FAZ2.trade.maxDistinct || pFull)) continue;
        pool.push({ kind: 'p', id, lv, wg: (lv ? FAZ2.trade.ownW : FAZ2.trade.newW) * (l.pW ?? 1) });
      }
    }
  }
  return o.banned?.size ? pool.filter((c) => !o.banned!.has(cardKey(c))) : pool;
}
/** İmza ailesi kartı: imza silahı (ya da evrimi) ya da imza değiştiricisi */
const imzaCard = (K: Kit, x: CardOption) =>
  (x.kind === 'w' || x.kind === 'evo' || x.kind === 'mod') && isImza(K, x.id);
/**
 * Kalan yükseltme sayısı (saf, RNG yok): terfi havuzundaki silah/pasif kartları + bitmemiş karaktere özel kartlar.
 * 0 = build dolu (Mülakat zarfı +1 seçim yerine ₺/simit verir, `evo-zarf-fx.ts`).
 */
export function upgradesLeft(
  l: Loadout,
  implemented: Set<string>,
  persona?: string,
  o: RollOpts = {},
): number {
  const perks = l.noPerks
    ? 0
    : Object.entries(persona ? (PERKS[persona] ?? {}) : {}).filter(([id, d]) => (l.perks?.[id] ?? 0) < d.max)
        .length;
  return basePool(l, implemented, persona, o).length + perks;
}
/** Havuzdan ağırlıklı çekiş (çekilen havuzdan çıkar). */
function draw(pool: Weighted[], rng: Rng): CardOption {
  let r = rng.next() * pool.reduce((a, b) => a + b.wg, 0),
    k = 0;
  for (; k < pool.length - 1; k++) {
    r -= pool[k].wg;
    if (r <= 0) break;
  }
  const { wg: _wg, ...o } = pool.splice(k, 1)[0];
  return o as CardOption;
}

/**
 * 3 kart. Kurallar:
 * - Silah sv `promo.evoLv` (3, balance-spec Faz A) + eşleşen pasif + evrimi yoksa ilk kart her zaman o evrimdir (aynı
 *   anda en çok bir evrim kartı); o elde evrimin temel silahının ve eş pasifinin düz yükseltmesi gelmez (T29).
 * - Evrimleşmiş silahın temeli havuza girmez. Yeni silah yalnızca 6'dan az silah varken.
 * - Ağırlık: sahip olunan silah 2,2 + 0,9×sv (odaklanınca evrime gider; eş pasifi eldeyse × `EVO_OWN_W`, E6; T30g 3
 *   kademede formül aynı kaldı: belge §4 ölçümü bununla, kademe 2 → 4,0. Eski sv eşdeğeri (4,9) evrimi `evoRun` 0,5
 *   hedefinin üstüne iter) · pasif 1,6 · evrim pasifini tamamlayan yeni
 *   pasif 2 (silahı sv2+ ise 5) ·
 *   personaya özel yeni silah 2,5 · diğer 1.
 * - `only` alanlı silahlar yalnızca o personaya gelir.
 * - Karaktere özel ayrıcalık (PERKS[persona]): terfilerin yarısında biri gelir (PERK_CHANCE; Cenk: "terfi karaktere
 *   özel ve gerçekten işe yarar hissettirsin"); evrim varken evrimin altında.
 * - Havuz biterse: Simit Molası (40) ve 3. sırada Yıllık İzin (tam can).
 *
 * Faz 2 (`opts.faz2`, docs/design/faz2-systems.md "Teklif sırası"): öncelik evrim > Tadil > departman > persona >
 * havuz; bir terfide en çok bir "özel karar" (evrim / Tadil / departman; persona kartı ayrı kategori, evrimle
 * bugünkü gibi birlikte gelebilir).
 * - Tadil (R10): evrim yoksa ve `pendingMod` varsa ilk iki kart A / B, üçüncü kart havuzdan (persona kartı yok).
 * - Departman (R9): evrim ve Tadil yoksa uygun bonuslardan biri (birden çoksa rastgele) havuza ağırlık
 *   `FAZ2.dept.w` (3) ile tek giriş: terfide en çok 1.
 * - Takaslı (R8) havuzda (`basePool`). Kapsam Dışı (`banned`) havuzdan ve persona kartından eler.
 * `opts` yoksa (ya da `faz2` kapalı ve `banned` boşsa) çıktı ve RNG tüketimi bugünkünün aynısıdır.
 */
export function rollOptions(l: Loadout, rng: Rng, implemented: Set<string>, persona?: string): Option[];
export function rollOptions(
  l: Loadout,
  rng: Rng,
  implemented: Set<string>,
  persona: string | undefined,
  opts: RollOpts,
): CardOption[];
export function rollOptions(
  l: Loadout,
  rng: Rng,
  implemented: Set<string>,
  persona?: string,
  opts: RollOpts = {},
): CardOption[] {
  const f2 = !!opts.faz2;
  if (opts.n !== undefined) {
    // düz havuz (R12 Masa Sohbeti, Kapsam Dışı yenilemesi)
    const pool = basePool(l, implemented, persona, opts),
      out: CardOption[] = [];
    while (out.length < opts.n && pool.length) out.push(draw(pool, rng));
    return out;
  }
  const out: CardOption[] = [];
  for (const v of evosOf(l))
    if (
      l.evoCard !== false &&
      (l.w[v.w] ?? 0) >= (l.evoLv ?? BAL.promo.evoLv) &&
      l.pas[v.p] &&
      !l.w[v.to] &&
      !out.length
    )
      out.push({ kind: 'evo', id: v.to, from: v.w });
  // R10 Tadil: evrim yoksa iki dal kartı (A, B) en üstte. R16: B kilitliyse yalnız A (havuzdan bir kart fazla gelir:
  // her Tadil terfisinde 3 seçilebilir kart; kilitli şerit kart değildir, `lockedB`)
  const mod = f2 && !out.length ? pendingMod(l) : null;
  if (mod) out.push({ kind: 'mod', id: mod, br: 'a' });
  if (mod && !l.lockB?.has(mod)) out.push({ kind: 'mod', id: mod, br: 'b' });
  let perk: CardOption | null = null;
  if (!mod && !l.noPerks) {
    const own = Object.entries(persona ? (PERKS[persona] ?? {}) : {}).filter(
      ([id, d]) => (l.perks?.[id] ?? 0) < d.max && !opts.banned?.has(`perk:${id}`),
    );
    if (own.length && rng.next() < PERK_CHANCE) {
      const [id] = own[Math.floor(rng.next() * own.length)];
      perk = { kind: 'perk', id, lv: l.perks?.[id] ?? 0 };
    }
  }
  const fixed = out.length; // evrim / Tadil kartları hep en üstte
  // T29: evrim kartı eldeyse bileşenlerinin (temel silah, eş pasif) düz yükseltmesi aynı ele gelmez
  const block = evoParts(out);
  const pool = basePool(
    l,
    implemented,
    persona,
    block.size ? { ...opts, banned: new Set([...(opts.banned ?? []), ...block]) } : opts,
  );
  // R9 departman: özel karar yoksa; run'daki ilk uygunlukta sabit kart (deptFirst), sonra havuza tek giriş
  let dept: CardOption | null = null;
  if (f2 && !fixed) {
    const d = deptReady(l);
    if (d.length) {
      const id = d.length > 1 ? d[Math.floor(rng.next() * d.length)] : d[0];
      if (opts.deptFirst) dept = { kind: 'dept', id };
      else pool.push({ kind: 'dept', id, wg: FAZ2.dept.w });
    }
  }
  const cap = 3 - (perk ? 1 : 0) - (dept ? 1 : 0);
  while (out.length < cap && pool.length) out.push(draw(pool, rng));
  // Faz D (Cenk: "kartların yarısı imzayla ilgili"): ekranda imza ailesi kartı yoksa son havuz kartı imza sv
  // artışıyla değişir. Zorlama yalnız sv artışından: imza sv 5 ya da evrimleşmişse aile yalnız değiştiricidir ve
  // değiştirici havuzda kendi ağırlığıyla kalır (FD-C, character-kits §8: zorlama teklif payını 0,04 → 0,50 yapıyordu)
  const K = l.kit;
  if (K && out.length > fixed && !out.some((x) => imzaCard(K, x))) {
    const fam = pool.filter((x) => x.kind === 'w' && isImza(K, x.id));
    if (fam.length) out[out.length - 1] = draw(fam, rng);
  }
  // sabit departman kartı ve karaktere özel kart rastgele bir sırada (hep en üstte olmasın; evrimin altında)
  if (dept) out.splice(fixed + Math.floor(rng.next() * (out.length - fixed + 1)), 0, dept);
  if (perk) out.splice(fixed + Math.floor(rng.next() * (out.length - fixed + 1)), 0, perk);
  while (out.length < 3) out.push({ kind: 'heal', amt: out.length === 2 ? 999 : 40 });
  return out;
}

/**
 * R19 Danışman (terfide 2 kart): ilk seçimden sonra ekranda kalan kartlar. Seçilen çıkar; Tadil'de öbür dal, evrimde
 * öbür evrimler ve evrimleşen temel silahın kartı, slot dolduysa yeni silah kartları düşer (geçersiz kart kalmasın).
 * `l` seçim uygulanmış loadout.
 */
export function remainingAfter(opts: readonly CardOption[], o: CardOption, l: Loadout): CardOption[] {
  const full = Object.keys(l.w).length >= (l.maxW ?? maxWeapons()),
    pFull = pasCount(l.pas) >= (l.maxP ?? Infinity);
  const k = cardKey(o);
  return opts.filter((x) => {
    if (cardKey(x) === k) return false;
    // Tadil'de öbür dal düşer; imza değiştiricileri birlikte alınabilir (Faz D)
    if (o.kind === 'mod' && x.kind === 'mod' && x.id === o.id && !isImza(l.kit, o.id)) return false;
    if (x.kind === 'evo' && (o.kind === 'evo' || !l.w[x.from])) return false;
    if (x.kind === 'w' && (l.w[x.id] ?? 0) !== x.lv) return false; // evrimleşen ya da seviyesi değişen silah
    if (x.kind === 'w' && !x.lv && full) return false;
    if (x.kind === 'p' && !x.lv && pFull) return false;
    return true;
  });
}

/**
 * Faz D K5 toplu terfi / Danışman tek sayaç (Bedo character-kits §4.3): bir overlay'de en çok `PICK_CAP` seçim
 * (Danışman'ın ikinci seçimi dahil; Fazla Mesai başlangıç ve saat sonu paketi de bu tavanla kesilir).
 */
export const PICK_CAP = 3;
/**
 * Seçim planı: her bekleyen terfi için ilk seçim yeni çekiş (`new`), Danışman'ın ek seçimleri aynı setten (`same`).
 * Tavanı aşan terfiler kuyrukta kalır (sonraki overlay).
 */
export function pickPlan(levels: number, picks: number, cap = PICK_CAP): ('new' | 'same')[] {
  const out: ('new' | 'same')[] = [];
  for (let l = 0; l < Math.max(1, levels) && out.length < cap; l++)
    for (let k = 0; k < Math.max(1, picks) && out.length < cap; k++) out.push(k ? 'same' : 'new');
  return out;
}

/**
 * R16: terfide kilitli B şeridi gösterilecek temel silah (Tadil A kartı var, B kartı yok ve B kilitli); yoksa null.
 * Kart dizisinin dışında ayrı alan: seçilemez, sayı/kısayol/mühür almaz (docs/ux/faz3-goals-screens.md §2).
 */
export function lockedB(l: Pick<Loadout, 'lockB'>, opts: readonly CardOption[]): string | null {
  const a = opts.find((o): o is ModOption => o.kind === 'mod' && o.br === 'a');
  if (!a || !l.lockB?.has(a.id) || opts.some((o) => o.kind === 'mod' && o.br === 'b')) return null;
  return a.id;
}

/**
 * R11 Kapsam Dışı: `cur[i]` kartını havuzdan yenisiyle değiştirir (ekrandaki kartlar ve banlılar gelmez); havuz
 * boşsa Simit Molası. Kart çıkarılabilir değilse dokunmaz ve false döner.
 */
export function replaceCard(
  l: Loadout,
  rng: Rng,
  implemented: Set<string>,
  persona: string | undefined,
  opts: RollOpts,
  cur: CardOption[],
  i: number,
): boolean {
  const o = cur[i];
  if (!o || !bannable(o)) return false;
  const ex = new Set([...(opts.banned ?? []), ...cur.map(cardKey), ...evoParts(cur)]);
  const [n] = rollOptions(l, rng, implemented, persona, { ...opts, banned: ex, n: 1 });
  cur[i] = n ?? { kind: 'heal', amt: 40 };
  return true;
}

/**
 * Seçimi loadout'a uygular. Evrimde temel silah kaldırılır, evrim onun kadro sırasına oturur (T30f: org şeması,
 * HUD ve mola listesinde sıra değişmez; nesne yerinde yeniden kurulur, referans aynı). Dönen değer: evrim bilgisi.
 */
export function applyChoice(l: Loadout, o: CardOption): { evo?: (typeof EVOS)[number] } {
  if (o.kind === 'evo') {
    const v = EVOS.find((x) => x.to === o.id)!,
      ord = Object.entries(l.w);
    for (const [k] of ord) delete l.w[k];
    for (const [k, lv] of ord) if (k !== v.to) l.w[k === v.w ? v.to : k] = k === v.w ? 1 : lv;
    if (!(v.to in l.w)) l.w[v.to] = 1;
    return { evo: v };
  }
  if (o.kind === 'w') l.w[o.id] = (l.w[o.id] ?? 0) + 1;
  else if (o.kind === 'p') l.pas[o.id] = (l.pas[o.id] ?? 0) + 1;
  else if (o.kind === 'perk') (l.perks ??= {})[o.id] = (l.perks[o.id] ?? 0) + 1;
  else if (o.kind === 'mod' && isImza(l.kit, o.id)) {
    // Faz D imza değiştirici: yürürlüğe girer (en çok `mod.max`; fazlası en eskiyi çıkarır, sahne önce sorar)
    const act = ((l.kmod ??= {})[o.id] ??= []),
      tk = ((l.kTaken ??= {})[o.id] ??= []);
    if (!act.includes(o.br)) act.push(o.br);
    while (act.length > KITS.mod.max) act.shift();
    if (!tk.includes(o.br)) tk.push(o.br);
  } else if (o.kind === 'mod')
    (l.mod ??= {})[o.id] = o.br; // R10: dal seviye harcamaz, evrime taşınır
  else if (o.kind === 'dept') (l.dept ??= {})[o.id] = 1; // R9: tek seviye
  return {};
}
