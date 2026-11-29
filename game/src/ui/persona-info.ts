import { PERSONA, type Persona } from '../data';

/** Persona kartının saf yardımcıları (Phaser'sız; birim testli). */

/** "Pınar · yeni mezun (23)" → "yeni mezun · 23" */
export function roleLine(P: { name: string }) {
  const role = P.name.split(' · ').slice(1).join(' · ');
  return role.replace(/\s*\((\d+)\)\s*$/, ' · $1');
}
/** "Pınar · yeni mezun (23)" → "Pınar · yeni mezun · 23" (kartta lakabın altındaki satır) */
export function nameLine(P: { name: string }) {
  return P.name.replace(/\s*\((\d+)\)\s*$/, ' · $1');
}
/** Persona verisinden kısa etki etiketleri (hepsi artı yönlü). */
export function effects(P: Persona) {
  const out: string[] = [];
  const pct = (v: number) => Math.round(Math.abs(v) * 100);
  if (P.xpMul > 1) out.push(`+%${pct(P.xpMul - 1)} XP`);
  if (P.dmgTaken < 1) out.push(`−%${pct(1 - P.dmgTaken)} hasar`);
  if (P.cdMul && P.cdMul < 1) out.push(`+%${pct(1 - P.cdMul)} atış hızı`);
  if (P.magnet && P.magnet > 1) out.push(`+%${pct(P.magnet - 1)} toplama menzili`);
  if (P.revive) out.push(P.revive > 1 ? `${P.revive} kez ölmez` : '1 kez ölmez');
  return out;
}
/** Can ve hız: personalar arasında göreli 2–5 çubuk. */
export function bars(P: Persona) {
  const all = Object.values(PERSONA);
  const rel = (v: number, xs: number[]) => {
    const lo = Math.min(...xs),
      hi = Math.max(...xs);
    return hi === lo ? 3 : 2 + Math.round((3 * (v - lo)) / (hi - lo));
  };
  return {
    hp: rel(
      P.hp,
      all.map((p) => p.hp),
    ),
    spd: rel(
      P.spd,
      all.map((p) => p.spd),
    ),
  };
}
