import type { VsPlan } from './encounter';

/**
 * Yeni boss girişinin zaman çizelgesi (Cenk 2026-12-22, pilot: Mute Bey): boss önce ekranı tek başına doldurup imza
 * hareketini yapar (≤ 1,1 sn), şimşek kesiti sahneyi ikiye böler ve bugünkü VS akışı kaldığı yerden sürer. Söz, cevap,
 * okuma payı ve T30 geçişi (`arm`, `keyArm`) `vsPlan`'dan aynen gelir; yalnız kesitten sonrası `ENT.lead` kadar kayar.
 */
export const ENT = {
  /** şimşek donan pozun üstünden geçmeye başlar; `cutAt`'te sahneyi böler: imza hareketinin sonu (ms) */
  boltAt: 940,
  cutAt: 1050,
  /** kesitten sonra boss'un VS yerine oturması ve lafının çarpması (ms) */
  sayAfter: 150,
  /** adın çarpması: patlamadan bu kadar sonra (ms) */
  titleAfter: 90,
} as const;

/** kareler boss'tan bu kadar oyun sn'si önce üretilmeye başlar (`t`; normal gün ~18 sn, Mülakat ~45 sn) */
export const WARM_AHEAD = 90;

/**
 * Girişi yaklaşan boss'lar (sırayla): çizelgedeki yakın boss olayları, Mülakat Günü'nde 18:00 finali (Sizi Ararız),
 * fazla mesaide bu saatin boss'u (Yönetim Kurulu `gm` girişiyle gelir). Saf; kuyruğu ve RNG'yi değiştirmez.
 */
export function entrancesAhead(o: {
  near: readonly { do: string; type?: string }[];
  interview: boolean;
  finalNear: boolean;
  otBoss?: string | null;
}): string[] {
  const out = o.near.flatMap((e) =>
    e.do === 'boss' && e.type ? [e.type] : e.do === 'end' && o.interview ? ['sizi'] : [],
  );
  if (o.otBoss) out.push(o.otBoss === 'board' ? 'gm' : o.otBoss);
  if (o.finalNear) out.push('sizi');
  return out;
}

/** `vsPlan`'ı giriş sahnesine göre kaydırır. Kısa sürüm değişmez (≤ 1,2 sn kuralı). */
export function withEntrance(p: VsPlan): VsPlan {
  if (p.short) return p;
  const lead = ENT.cutAt + ENT.sayAfter - p.sayAt,
    on = (v: number) => (v > 0 ? v + lead : v);
  return {
    ...p,
    boltAt: ENT.boltAt,
    bossAt: ENT.cutAt,
    bossPose: ENT.cutAt + 60,
    sayAt: p.sayAt + lead,
    sayEnd: p.sayEnd + lead,
    heroAt: p.heroAt == null ? null : p.heroAt + lead,
    moveAt: p.moveAt + lead,
    replyAt: on(p.replyAt),
    replyRead: on(p.replyRead),
    stampAt: p.stampAt == null ? null : p.stampAt + lead,
    holdMs: p.holdMs + lead,
  };
}
