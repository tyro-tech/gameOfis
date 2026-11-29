import { PERSONA, type AnyPersonaId, type PersonaId } from '../data';
import type { SaveData } from './save';

/**
 * Persona kilitleri. Baştan 2 oynanabilir persona (Pınar, Serkan), 8 açılacak (2026-11-29, Cenk).
 * Tür pratiği: ilk açılmalar 1–3 mesaide gelir ve oyunu öğretir (kaybetmek, 18:00'e ulaşmak), sonrakiler
 * oyun stiline bağlanır (Cuma, tam mesai, tek mesaide çok etkisiz / prim); hiçbiri uzun tekrar istemez.
 * Koşullar kayıttaki sayaçlardan okunur (ayrı "açıldı" bayrağı yok; sayaçlar `applyDayEnd`'de güncellenir).
 * `seenUnlock` yalnızca açılış töreninin (başlıkta "İK ONAYLADI") bir kez gösterilmesi için.
 */
export interface Unlock {
  /** kilitli kartta yazan koşul */
  hint: string;
  need: number;
  have: (sv: SaveData) => number;
  /** ilerleme biçimi (ör. "₺180/₺250"); yoksa "1/3" */
  fmt?: (n: number) => string;
}
const num = (n: number) => n.toLocaleString('tr-TR');

/** Başlıktaki sıra: önce açıklar, sonra bu sırayla kilitliler (kolaydan zora). */
export const ORDER: AnyPersonaId[] = [
  'pinar',
  'serkan',
  'mahmut',
  'ibo',
  'hale',
  'huseyin',
  'erhan',
  'mehmet',
  'timur',
  'nuri',
];

export const UNLOCK: Partial<Record<AnyPersonaId, Unlock>> = {
  // erken ve öğretici: ilk kayıp, ilk kazanç
  mahmut: { hint: "İlk Fesih Bildirimi'nde açılır", need: 1, have: (sv) => sv.fesih },
  ibo: { hint: "İlk kez 18:00'e ulaşınca açılır", need: 1, have: (sv) => sv.wins },
  // bıkmışlık ödülü (GDD'de 10'du; grind olmasın diye 3)
  hale: { hint: '3 Fesih Bildirimi al', need: 3, have: (sv) => sv.fesih },
  // sadakat ödülü (GDD'de 25 run; 8 mesai ≈ 40 dk kısa mesai)
  huseyin: { hint: '8 mesai bitir, sonuç fark etmez', need: 8, have: (sv) => sv.runs },
  // "Cuma günü prod'a deploy edilmez": haftayı bitir
  erhan: { hint: 'Bir Cuma mesaisini bitir', need: 1, have: (sv) => sv.friWins ?? 0 },
  // saldırgan stil: kopyalarıyla kalabalık temizler
  mehmet: {
    hint: 'Tek mesaide 1.500 etkisiz',
    need: 1500,
    have: (sv) => sv.bestKills ?? 0,
    fmt: (n) => `${num(n)}/${num(1500)}`,
  },
  // sabır: uzun mesaiyi seç ve bitir
  timur: { hint: 'Tam mesaiyi (10 dk) bir kez kazan', need: 1, have: (sv) => sv.fullWins ?? 0 },
  // saatlik fatura: tek mesaide yüksek prim (Cuma çiftesi, tam mesai)
  nuri: {
    hint: 'Tek mesaide ₺250 prim al',
    need: 250,
    have: (sv) => sv.bestPay ?? 0,
    fmt: (n) => `₺${num(n)}/₺${num(250)}`,
  },
};

/** Oynanabilir mi (sprite, silah ve pasifi var). Açılmış ama oynanamayan persona kartta "Yakında" der. */
export function isPlayable(id: AnyPersonaId): id is PersonaId {
  return id in PERSONA;
}
export function isUnlocked(id: AnyPersonaId, sv: SaveData) {
  const u = UNLOCK[id];
  return !u || u.have(sv) >= u.need;
}
/** "1/3", "812/1.500", "₺180/₺250"; tek adımlık koşulda boş. */
export function progress(id: AnyPersonaId, sv: SaveData) {
  const u = UNLOCK[id];
  if (!u || u.need <= 1) return '';
  const n = Math.min(u.have(sv), u.need);
  return u.fmt ? u.fmt(n) : `${n}/${u.need}`;
}
/** Açılmış ama töreni henüz gösterilmemiş personalar. */
export function freshUnlocks(sv: SaveData): AnyPersonaId[] {
  return ORDER.filter((id) => UNLOCK[id] && isUnlocked(id, sv) && !sv.seenUnlock.includes(id));
}
