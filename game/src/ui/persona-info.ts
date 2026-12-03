import { mulText } from '../systems/num-fmt';
import { PERSONA, type Persona } from '../data';
import { survCard } from '../systems/survival';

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
  if (P.teaMul && P.teaMul > 1) out.push(`çay ${mulText(P.teaMul)}`);
  if (P.revive) out.push(P.revive > 1 ? `${P.revive} kez ölmez` : '1 kez ölmez');
  return out;
}
/**
 * Etkin dayanıklılık: can ÷ alınan hasar, her "ölmez" hakkı +%60 can (dirilince %60 canla kalkar).
 * Kart "Can" çubuğu bunu gösterir: Mahmut'un ham canı az ama emekli kalkanıyla en sağlamı.
 */
export const toughness = (P: Persona) => (P.hp / P.dmgTaken) * (1 + 0.6 * (P.revive ?? 0));
/** Can (etkin dayanıklılık) ve hız: personalar arasında göreli 2–5 çubuk. */
export function bars(P: Persona) {
  const all = Object.values(PERSONA);
  const rel = (v: number, xs: number[]) => {
    const lo = Math.min(...xs),
      hi = Math.max(...xs);
    return hi === lo ? 3 : 2 + Math.round((3 * (v - lo)) / (hi - lo));
  };
  return {
    hp: rel(toughness(P), all.map(toughness)),
    spd: rel(
      P.spd,
      all.map((p) => p.spd),
    ),
  };
}
/**
 * Hayatta kalma aracı satırı (FS2, `data/survival.json`; systems/survival.ts `survCard`): onaylı ad + kart satırı ve
 * aracın rengi; aracı yoksa, araç kapalıysa ya da metin onaysızsa null.
 */
export const toolLine = (id: string) => survCard(id);
