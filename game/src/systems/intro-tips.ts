import { BOSS_ATK } from '../data';
import { attacksOf, type BossAtkData } from './boss-attacks';
import { F2_HINT_IDS, HINT_IDS, hintSeen, type HintId } from './hints';

/**
 * T21 düzeltme turu (CEO 2026-12-17): boss'a ait ilk-kez ipuçları (`bossmod` gündem maddesi, saldırı `tip`'i:
 * `bossRing`, `kepce`) dövüş sırasında toast olarak çıkmaz (boss varken bildirim yok), dövüş sonrasına da kalmaz
 * (anlamı kalmaz): boss'un ilk karşılaşmasında giriş kartına (VS) iliştirilir ve görüldü sayılır. Saf: sahne bilmez;
 * UIScene `showBossIntro` metni plakaya yazar, kayda bayrağı düşer.
 */

/** giriş kartına en çok bu kadar ipucu satırı (plaka büyüyüp kartın ipucu satırını itmesin) */
export const INTRO_TIP_MAX = 2;

const KNOWN: readonly string[] = [...HINT_IDS, ...F2_HINT_IDS];

/** Bu boss'un etkin saldırılarındaki ilk-kez ipuçları (veri sırasıyla, tekrarsız; bilinmeyen kimlik atlanır). */
export function bossAtkTips(type: string, data: BossAtkData = BOSS_ATK): HintId[] {
  const out: HintId[] = [];
  for (const d of attacksOf(data, type, data.v2)) {
    const id = d.tip;
    if (id && KNOWN.includes(id) && !out.includes(id as HintId)) out.push(id as HintId);
  }
  return out;
}

/**
 * Giriş kartına iliştirilecek ipuçları: önce saldırı ipuçları, gündem maddesi varsa sonra `bossmod`; görülmüşler ve
 * kısa VS'de (2. karşılaşmadan sonra) hiçbiri; en çok `INTRO_TIP_MAX`.
 */
export function introTips(
  o: { type: string; mod: boolean; short?: boolean; seen?: readonly string[] },
  data: BossAtkData = BOSS_ATK,
): HintId[] {
  if (o.short) return [];
  // önce saldırı ipucu (hayatta kalma), sonra gündem maddesi; dar kartta baştakiler sığar
  const ids: HintId[] = [...bossAtkTips(o.type, data), ...(o.mod ? (['bossmod'] as const) : [])];
  return ids.filter((id) => !hintSeen(o.seen, id)).slice(0, INTRO_TIP_MAX);
}
