/**
 * Faz 3 R19 Sözleşme Tipi (docs/design/faz3-systems.md §6, Cenk K15; ekran docs/ux/faz3-goals-screens.md §4).
 * Saf modül (Vitest `contract.test.ts`): sahne, RNG, hedef sistemi bilmez (kilit kararı çağırandan `open` ile gelir).
 * Kapı `systems/faz3-items.ts` (`contract`); kapalıyken her mesai Belirsiz Süreli = bugünkü oyun (`NO_CONTRACT`, ×1).
 *
 * - Belirsiz Süreli: bugünkü oyun. Proje Bazlı: yalnız başlangıç silahı (`maxW`), silah hasarı ×, pasif ağırlığı ×.
 *   Yarı Zamanlı: max can ×, XP ×, prim ×. Danışman: terfi eşiği ×, terfide 2 kart seçilir, prim ×.
 * - Prim çarpanı Not primiyle çarpılır, ikisinin çarpımı en az `payFloor` (K15: ×0,5).
 * - Seçim kalıcı (`SaveData.contract`), Özlük seçicisi yazar; Performans Notu'nda seçili kalır, Vaka koşusunda (R21)
 *   `belirsiz` zorunlu (`contractFor(…, { daily: true })`).
 */
import { F3_CONTRACT, type ContractData } from '../data';
import type { SaveData } from './save';

export const DEFAULT_CONTRACT = 'belirsiz';
export interface ContractFx {
  /** en çok silah (yeni silah kartı gelmez); yoksa sınırsız (MAX_WEAPONS) */
  maxW?: number;
  wDmg: number;
  pW: number;
  hp: number;
  xp: number;
  xpNeed: number;
  picks: number;
  pay: number;
}
export const NO_CONTRACT: Readonly<ContractFx> = Object.freeze({
  wDmg: 1,
  pW: 1,
  hp: 1,
  xp: 1,
  xpNeed: 1,
  picks: 1,
  pay: 1,
});
const pos = (n: unknown, d: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : d);

export const contractIds = (d: ContractData = F3_CONTRACT) => d.types;
export const isContract = (id: unknown, d: ContractData = F3_CONTRACT): id is string =>
  typeof id === 'string' && d.types.includes(id);

/** Tipin etkileri (bilinmeyen id ya da bozuk sayı → bugünkü oyun) */
export function contractFx(id: string | null | undefined, d: ContractData = F3_CONTRACT): ContractFx {
  const t = (id && isContract(id, d) && d.tune[id]) || {};
  const fx: ContractFx = {
    wDmg: pos(t.wDmg, 1),
    pW: pos(t.pW, 1),
    hp: pos(t.hp, 1),
    xp: pos(t.xp, 1),
    xpNeed: pos(t.xpNeed, 1),
    picks: Math.max(1, Math.floor(pos(t.picks, 1))),
    pay: pos(t.pay, 1),
  };
  if (t.maxW !== undefined) fx.maxW = Math.max(1, Math.floor(pos(t.maxW, 1)));
  return fx;
}

/**
 * Bu mesainin sözleşmesi. Kapı kapalı ya da Vaka → `belirsiz`. Kayıttaki seçim geçersizse ya da artık açık değilse
 * (`open`: R16 hedefi; hedef sistemi kapalıyken çağıran hep true verir) → `belirsiz`.
 */
export function contractFor(
  sv: Pick<SaveData, 'contract'>,
  o: { gate: boolean; open: (id: string) => boolean; daily?: boolean },
  d: ContractData = F3_CONTRACT,
): string {
  if (!o.gate || o.daily) return DEFAULT_CONTRACT;
  const id = sv.contract;
  return isContract(id, d) && (id === DEFAULT_CONTRACT || o.open(id)) ? id : DEFAULT_CONTRACT;
}
/** Özlük seçicisi: açık tipe geç (geçiş ücretsiz). Kilitli / bilinmeyen → false. */
export function setContract(
  sv: Pick<SaveData, 'contract'>,
  id: string,
  open: (id: string) => boolean,
  d: ContractData = F3_CONTRACT,
): boolean {
  if (!isContract(id, d) || (id !== DEFAULT_CONTRACT && !open(id))) return false;
  sv.contract = id;
  return true;
}

/** Prim çarpanı: tipin `pay`'i, Not primiyle (`gradeMul`) çarpımı `payFloor`'un altına inmez (K15). */
export function contractPayMul(
  id: string | null | undefined,
  gradeMul = 1,
  d: ContractData = F3_CONTRACT,
): number {
  const p = contractFx(id, d).pay;
  if (p >= 1) return p;
  const g = pos(gradeMul, 1);
  return Math.max(p, d.payFloor / g);
}

/** Terfi kartına katkı (Loadout alanları): yalnız bugünkünden farklı olanlar (Belirsiz → boş = bugünkü kart akışı) */
export function contractLoadout(fx: ContractFx): { maxW?: number; pW?: number } {
  const o: { maxW?: number; pW?: number } = {};
  if (fx.maxW !== undefined) o.maxW = fx.maxW;
  if (fx.pW !== 1) o.pW = fx.pW;
  return o;
}

/** Narrative metni (`contract.json text`), yoksa nötr yer tutucu */
const NEUTRAL: Record<string, string> = {
  title: 'Sözleşme Tipi',
  row: 'SÖZLEŞME',
  sub: 'Biri seçili kalır.',
  active: 'AKTİF',
  locked: 'KİLİTLİ',
  open: 'açık',
};
export function contractText(key: string, d: ContractData = F3_CONTRACT): string {
  const t = d.text?.[key];
  if (typeof t === 'string' && t.trim()) return t;
  if (key in NEUTRAL) return NEUTRAL[key];
  const [id, f] = key.split('.');
  return f === 'name' ? id : '';
}
export const contractName = (id: string, d: ContractData = F3_CONTRACT) => contractText(`${id}.name`, d);

const num = (x: number) => x.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
/**
 * Alt sayfa çipleri (Faz 2 çip dili: kazanç yeşil, bedel kırmızı; işaret ve sayı yazılı). Veriden üretilir: sayı
 * değişince metin kendiliğinden doğru kalır. Her çip ≤ 18 harf.
 */
export function contractChips(id: string, d: ContractData = F3_CONTRACT): { t: string; good: boolean }[] {
  const fx = contractFx(id, d),
    out: { t: string; good: boolean }[] = [];
  if (fx.wDmg !== 1) out.push({ t: `Hasar ×${num(fx.wDmg)}`, good: fx.wDmg > 1 });
  if (fx.pW !== 1) out.push({ t: `Pasif kart ×${num(fx.pW)}`, good: fx.pW > 1 });
  if (fx.maxW !== undefined)
    out.push({ t: fx.maxW <= 1 ? 'Yeni silah yok' : `En çok ${fx.maxW} silah`, good: false });
  if (fx.xp !== 1) out.push({ t: `XP ×${num(fx.xp)}`, good: fx.xp > 1 });
  if (fx.picks > 1) out.push({ t: `Terfide ${fx.picks} kart`, good: true });
  if (fx.xpNeed !== 1) out.push({ t: `Terfi eşiği ×${num(fx.xpNeed)}`, good: fx.xpNeed < 1 });
  if (fx.hp !== 1) out.push({ t: `Can ×${num(fx.hp)}`, good: fx.hp > 1 });
  if (fx.pay !== 1) out.push({ t: `Prim ×${num(fx.pay)}`, good: fx.pay > 1 });
  return out;
}
