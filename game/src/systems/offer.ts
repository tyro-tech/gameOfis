import {
  FAZ3,
  OFFER,
  UPG,
  UPG_F2,
  UPG_F3,
  type Faz3Data,
  type OfferData,
  type OfferFx,
  type OfferFxKey,
} from '../data';
import { zimmetId } from './faz3';

/** Özlük (Hikâye) kataloğunun tamamı: etki `fx` (upg.json) */
const STORY = { ...UPG, ...UPG_F2, ...UPG_F3 } as Record<string, { fx?: OfferFx }>;

/**
 * Survivor Teklif Paketi (Yan Haklar; docs/design/survivor-mode.md §7.2). Saf: Phaser yok, `Save` yok; kayıt parametre.
 *
 * Tek dükkân, tek kayıt: rütbeler `sv.up` (Özlük ile aynı id'ler). İki katalog aynı kaydı okur:
 * - **Survivor Mülakat run'ı** (`RunConfig.iv`): `offer.json` (fiyat `taban × r + ⌊10 × 1,08^N⌋`, tavanlar, yeni
 *   kalemler, başarım kilitleri, aç/kapa). Etki `offerRun(sv, true, …)`.
 * - **Hikâye / Fazla Mesai / eğitim / Vaka** (iv değil): bugünkü Özlük (`upg.json` fiyat `base × 1,6^sv`, etki `fx`),
 *   birebir. Etki `offerRun(sv, false, …)`. Teklif Paketi'nin yeni kalemleri (esenlik, kahve, egitim, hisse) burada
 *   etkisiz; aç/kapa burada işlemez.
 *
 * İade tam ve kesin: her alım `offer.paid`'e yazılır (hangi katalogdan olursa olsun); "Tümünü İade Et" o kadar ₺ döner,
 * rütbeler sıfırlanır. Ödeme kaydı şema 12 göçünden sonra başlar (göç eski harcamayı zaten iade edip `up`'ı boşaltır).
 */

export interface OfferSave {
  /** şema 12'den beri `up`'a harcanan toplam ₺ (iade bunu döner) */
  paid: number;
  /** tam rütbede askıya alınmış kalemler (yalnız Survivor run'ında etkisiz) */
  off: string[];
  /** şema 12 göçünün iade ettiği ₺: bant bir kez gösterilene kadar (sonra silinir) */
  refund?: number;
}
interface Sv {
  gold: number;
  up: Record<string, number>;
  offer?: OfferSave;
  twin?: { kidem: 'kidem' | 'esnek' };
}

const n0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Kayıttaki Teklif Paketi bloğu (eski kayıtta yok; bozuk değer onarılır). Yerinde normalize eder. */
export function offerOf(sv: Pick<Sv, 'offer'>): OfferSave {
  const o = (sv.offer && typeof sv.offer === 'object' ? sv.offer : {}) as Partial<OfferSave>,
    off = Array.isArray(o.off) ? [...new Set(o.off.filter((x): x is string => typeof x === 'string'))] : [],
    r = n0(o.refund);
  sv.offer = { paid: n0(o.paid), off, ...(r > 0 ? { refund: r } : {}) };
  return sv.offer;
}

/** Teklif Paketi sırası (ekran bu sırayla dizer) */
export const OFFER_IDS = (d: OfferData = OFFER) => Object.keys(d.items);
/** Toplam alınan rütbe (N): yalnız Teklif Paketi kalemleri, kalem tavanıyla sınırlı */
export function ranksOf(up: Record<string, number>, d: OfferData = OFFER): number {
  let n = 0;
  for (const [id, it] of Object.entries(d.items)) n += Math.min(it.max, n0(up?.[id]));
  return n;
}
/** İşlem ücreti: ⌊fee.base × fee.growth^N⌋ (N = toplam alınan rütbe) */
export const feeOf = (N: number, d: OfferData = OFFER) =>
  Math.floor(d.fee.base * Math.pow(d.fee.growth, Math.max(0, N)));

/** Kalemin sonraki rütbesinin fiyatı (`taban × r + ücret(N)`); tavandaysa ya da bilinmiyorsa null. */
export function priceOf(id: string, up: Record<string, number>, d: OfferData = OFFER): number | null {
  const it = d.items[id];
  if (!it) return null;
  const r = n0(up?.[id]) + 1;
  if (r > it.max) return null;
  return it.base * r + feeOf(ranksOf(up, d), d);
}

/** Kalem kilitli mi (başarımla açılır): `done` biten başarım id'leri */
export const lockedOf = (id: string, done: readonly string[], d: OfferData = OFFER) => {
  const l = d.items[id]?.lock;
  return !!l && !done.includes(l);
};

export type BuyFail = 'unknown' | 'max' | 'gold' | 'locked';
/** Teklif Paketi'nden bir rütbe al (bellekte). Döner: ödenen ₺ ya da neden alınamadı. */
export function buyOffer(
  sv: Sv,
  id: string,
  done: readonly string[],
  d: OfferData = OFFER,
): { ok: true; price: number } | { ok: false; why: BuyFail } {
  if (!d.items[id]) return { ok: false, why: 'unknown' };
  if (lockedOf(id, done, d)) return { ok: false, why: 'locked' };
  const price = priceOf(id, sv.up, d);
  if (price === null) return { ok: false, why: 'max' };
  if (sv.gold < price) return { ok: false, why: 'gold' };
  sv.gold -= price;
  sv.up[id] = n0(sv.up[id]) + 1;
  offerOf(sv).paid += price;
  return { ok: true, price };
}

/** Özlük (Hikâye) alımı da ödeme kaydına yazılır: iade kesin kalsın. */
export function notePaid(sv: Pick<Sv, 'offer'>, price: number) {
  offerOf(sv).paid += n0(price);
}

/** Tek dokunuş tam iade (ücretsiz, sınırsız): harcanan ₺ döner, rütbeler ve askılar sıfırlanır. Döner: iade edilen ₺. */
export function refundAll(sv: Sv): number {
  const o = offerOf(sv),
    back = o.paid;
  sv.gold += back;
  sv.up = {};
  o.paid = 0;
  o.off = [];
  if (sv.twin) sv.twin = { kidem: 'kidem' }; // Esnek Kadro iade edildi: ikiz Kıdem'e döner
  return back;
}

/** Tam rütbedeki kalemi askıya al / devreye al. Döner: yeni durum (true = askıda) ya da null (tam değil). */
export function toggleOffer(sv: Sv, id: string, d: OfferData = OFFER): boolean | null {
  const it = d.items[id];
  if (!it || n0(sv.up?.[id]) < it.max) return null;
  const o = offerOf(sv),
    i = o.off.indexOf(id);
  if (i >= 0) o.off.splice(i, 1);
  else o.off.push(id);
  return i < 0;
}
/** Kalem askıda mı */
export const isOff = (sv: Pick<Sv, 'offer'>, id: string) =>
  Array.isArray(sv.offer?.off) && sv.offer.off.includes(id);

/** Toplam etki (rütbe × kalem fx; tavanlı) ve run'da geçerli rütbeler */
export interface OfferRun {
  /** Survivor Teklif Paketi mi (false: Hikâye Özlük) */
  iv: boolean;
  /** run'da geçerli rütbe (kilitli / askıda / tavan üstü düşülmüş) */
  lv: Record<string, number>;
  fx: Record<OfferFxKey, number>;
}
const FX_KEYS: OfferFxKey[] = [
  'hp',
  'hpPct',
  'spd',
  'regen',
  'magnet',
  'dmg',
  'dtk',
  'revive',
  'reroll',
  'kapsam',
  'atla',
  'ulti',
  'xp',
  'pay',
];
const zero = () => Object.fromEntries(FX_KEYS.map((k) => [k, 0])) as Record<OfferFxKey, number>;
function sum(items: Record<string, { fx?: OfferFx }>, lv: Record<string, number>, cap: OfferFx = {}) {
  const fx = zero();
  for (const [id, it] of Object.entries(items))
    for (const [k, v] of Object.entries(it.fx ?? {})) fx[k as OfferFxKey] += (v ?? 0) * (lv[id] ?? 0);
  for (const [k, c] of Object.entries(cap))
    if (typeof c === 'number') fx[k as OfferFxKey] = Math.min(fx[k as OfferFxKey], c);
  // kayan nokta tozunu temizle (0,1 × 3 = 0,30000000000000004)
  for (const k of FX_KEYS) fx[k] = Math.round(fx[k] * 1e6) / 1e6;
  return fx;
}

/**
 * Run'ın kalıcı hak etkisi. `iv` (Survivor Mülakat): Teklif Paketi kataloğu, kilitli (`done`'da başarımı yok) ve askıdaki
 * kalem 0, rütbe tavanla sınırlı. Değilse Hikâye Özlük'ü: `upg.json` fx, rütbe ham `up`; `kidem` Faz 3 ikiziyle verilen
 * `kidemLv` (Esnek yürürlükteyse 0), bugünkü GameScene formülleriyle birebir.
 */
export function offerRun(
  sv: Pick<Sv, 'up' | 'offer'>,
  iv: boolean,
  o: { done?: readonly string[]; kidemLv?: number } = {},
  d: OfferData = OFFER,
): OfferRun {
  const lv: Record<string, number> = {};
  if (iv) {
    for (const [id, it] of Object.entries(d.items))
      lv[id] = lockedOf(id, o.done ?? [], d) || isOff(sv, id) ? 0 : Math.min(it.max, n0(sv.up?.[id]));
    return { iv, lv, fx: sum(d.items, lv, d.cap) };
  }
  for (const id of Object.keys(STORY)) lv[id] = n0(sv.up?.[id]);
  if (o.kidemLv !== undefined) lv.kidem = n0(o.kidemLv);
  return { iv, lv, fx: sum(STORY, lv) };
}

/**
 * Mülakat run'ı başı pasif: Başlangıç Zimmeti başarımla açıksa (a17 `relic:zimmet`, Özlük alımı gerekmez) seçili pasif
 * `zimmet.lv` seviyesinde. Hikâye'de `faz3.zimmetPas` (Özlük alımı) aynen.
 */
export function ivPas(sv: { zimmet?: string }, relic: boolean, d: Faz3Data = FAZ3): Record<string, number> {
  return relic ? { [zimmetId(sv as never, d)]: d.zimmet.lv } : {};
}

/** Çarpan biçimi: oran → "+%6" (hp düz: "+10") */
export function fxText(k: OfferFxKey, v: number): string {
  const pc = (x: number) => `%${Math.round(x * 100)}`;
  switch (k) {
    case 'hp':
    case 'reroll':
    case 'kapsam':
    case 'atla':
    case 'revive':
      return `+${v}`;
    case 'regen':
      return `+${String(v).replace('.', ',')}/sn`;
    case 'dtk':
      return `−${pc(v)}`;
    default:
      return `+${pc(v)}`;
  }
}

// ---------- metin (onay kapısı) ----------

/** Nötr sistem metni (approved false ya da anahtar yoksa): düz işlev, espri yok */
export const NEUTRAL: Record<string, string> = {
  title: 'Teklif Paketi',
  sub: '',
  'sigorta.desc': 'Azami can artar.',
  'yol.desc': 'Hareket hızı artar.',
  'yemek.desc': 'Toplama alanı genişler.',
  'rapor.desc': 'Bir kez dirilirsiniz.',
  'prim.desc': 'Hasar artar.',
  'kidem.desc': 'Alınan hasar azalır.',
  'esenlik.desc': 'Can zamanla yenilenir.',
  'kahve.desc': 'Ulti daha hızlı dolar.',
  'egitim.desc': 'Puan kazancı artar.',
  'hisse.desc': 'Kazanılan ₺ artar.',
  'reroll.desc': 'Terfi kartlarını yenile.',
  'kapsam.desc': 'Bir kartı havuzdan çıkar.',
  'atla.desc': 'Terfi seçimini atla.',
  buy: 'Al',
  refund: 'Tümünü iade et',
  off: 'Kapat',
  on: 'Aç',
  max: 'Tam',
  poor: 'Yetersiz ₺',
  locked: 'Başarımla açılır',
  confirm: 'Tümü iade edilsin mi? Harcanan ₺ geri döner.',
  yes: 'İade et',
  no: 'Vazgeç',
  migrate: 'Teklif paketi güncellendi. ₺{n} iade edildi.',
  rank: 'Rütbe',
  fee: 'İşlem ücreti',
  empty: 'İade edilecek hak yok.',
};
/** Metin anahtarları (Narrative eşlemesi; raporda listelenir) */
export const OFFER_TEXT_KEYS = Object.keys(NEUTRAL);

/** Onaylı metin, yoksa nötr. `{n}` yer tutucusu `n` ile (sayı binlik ayraçla). */
export function ot(key: string, n?: number, d: OfferData = OFFER): string {
  const s = (d.approved ? d.text?.[key] : undefined) ?? NEUTRAL[key] ?? key;
  return n === undefined ? s : s.replace('{n}', thousands(n));
}
/** Binlik ayraç (tr): 8679 → "8.679" */
export const thousands = (n: number) =>
  String(Math.round(Number.isFinite(n) ? n : 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Teklif Paketi ekranının satır durumu */
export type OfferRowState = 'locked' | 'buy' | 'poor' | 'full';
export interface OfferRow {
  id: string;
  name: string;
  desc: string;
  /** alınan rütbe (tavanla sınırlı) / tavan */
  rank: number;
  max: number;
  /** sonraki rütbenin fiyatı (tavandaysa null) */
  price: number | null;
  state: OfferRowState;
  /** tam rütbede askıda */
  off: boolean;
  /** rütbe başı etki (ekranda "+%5 / rütbe") */
  per: string;
  /** kilitliyse açan başarım id'si */
  lock: string | null;
}
export interface OfferView {
  gold: number;
  /** iade edilecek ₺ (offer.paid) */
  paid: number;
  rows: OfferRow[];
  /** şema 12 göç bandı: bir kez gösterilecek iade (yoksa null) */
  migrated: number | null;
}

/** Ekran modeli (saf; kaydı değiştirmez). `done`: biten başarımlar. */
export function offerView(
  sv: Pick<Sv, 'gold' | 'up' | 'offer'>,
  done: readonly string[],
  d: OfferData = OFFER,
): OfferView {
  const gold = n0(sv.gold),
    rows = OFFER_IDS(d).map((id): OfferRow => {
      const it = d.items[id],
        rank = Math.min(it.max, n0(sv.up?.[id])),
        price = priceOf(id, sv.up ?? {}, d),
        lock = lockedOf(id, done, d) ? (it.lock ?? null) : null,
        [k, v] = (Object.entries(it.fx ?? {})[0] ?? []) as [OfferFxKey | undefined, number | undefined],
        state: OfferRowState = lock ? 'locked' : price === null ? 'full' : gold < price ? 'poor' : 'buy';
      return {
        id,
        name: it.name,
        desc: ot(`${id}.desc`, undefined, d),
        rank,
        max: it.max,
        price,
        state,
        off: state === 'full' && isOff(sv, id),
        per: k && typeof v === 'number' ? fxText(k, v) : '',
        lock,
      };
    });
  const o = sv.offer && typeof sv.offer === 'object' ? sv.offer : undefined;
  return { gold, paid: n0(o?.paid), rows, migrated: n0(o?.refund) || null };
}

/** Göç bandı gösterildi: bir daha çıkmaz. */
export function ackMigrated(sv: Pick<Sv, 'offer'>) {
  const o = offerOf(sv);
  delete o.refund;
}
