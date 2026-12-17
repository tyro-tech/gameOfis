import type { DayEvent, Twist } from '../data';

/**
 * Murat Bey oynanırken (gizli persona, FK2; Cenk 2026-12-03) Murat'ın kendi sesi ve ziyaretleri kapanır: kendine çay
 * getiremez. Saf kurallar (Vitest: self-murat.test.ts); sahne kancaları GameScene, cuts.ts, meta.ts, choices-fx.ts.
 * - 10:30 çay ziyareti (`do: 'murat'`, ara sahne + seçim + NPC) yerine tek banner: onaylı sistem satırı (choices.json
 *   `v2.selfTea`) + olayın kahraman lafı (`q`); öğleden sonraki ikinci ziyaret düşer. Çay sahadan (pickup) gelir,
 *   ona iki kat iyileştirir.
 * - Sabah varış panelinde çay ocağı (Murat muhabbeti) yok; akşam çay ocağı paneli yerine turnike.
 * - Murat'ın adının geçtiği twist'ler ve "Murat döndü / küs" ertesi gün etkileri yok.
 * - Persona sürümü olmayan ara sahne metninde Pınar'ın sürümü yerine sürümlerin ortak (persona'sız) baş cümleleri.
 */
export const SELF_MURAT = 'murat';
export const isSelfMurat = (persona: string | undefined) => persona === SELF_MURAT;

/**
 * Persona'ya özel tam hikâye içeriği (varış paneli, twist, dosya satırı, ruh hali repliği, sosyal kalıp) beklenen
 * personalar: gizli Murat Bey hariç (onun içeriği onaylı FK2 setiyle sınırlı; kalanı genel havuza düşer). Testler için.
 */
export const contentPersonas = <T extends string>(ids: readonly T[]): T[] =>
  ids.filter((p) => !isSelfMurat(p));

/** Murat'ın ziyaretleri → ilki onaylı sistem satırlı banner, kalanı düşer. Başka personada aynen. */
export function selfMuratEvents(
  events: readonly DayEvent[],
  persona: string,
  line: string | undefined,
  title = 'ÇAY OCAĞI',
): DayEvent[] {
  if (!isSelfMurat(persona)) return [...events];
  const out: DayEvent[] = [];
  let first = true;
  for (const e of events) {
    if (e.do !== 'murat') {
      out.push(e);
      continue;
    }
    // ziyaretin kahraman lafı (`q`: ev_murat) banner'la gelir: Murat'ın kendi onaylı ev_murat satırları (F6D, F6U)
    if (first && line)
      out.push({ t: e.t, do: 'banner', title, sub: line, keep: true, ...(e.q ? { q: e.q } : {}) }); // T21: düşmez
    first = false;
  }
  return out;
}

/** Ertesi gün etkileri (twist `next`) Murat'ın kendisine dair: Murat oynanırken yok. */
export const MURAT_MODS: readonly string[] = ['murat', 'muratkus'];
export const selfMod = (persona: string, mod: string | null | undefined) =>
  isSelfMurat(persona) && mod && MURAT_MODS.includes(mod) ? null : (mod ?? null);

/** Twist Murat oynanırken uygun mu: metninde Murat Bey geçmez, ertesi gün etkisi Murat'a dair değil. */
export function selfTwistOk(x: Pick<Twist, 't' | 'q' | 'eff' | 'next'>, persona: string): boolean {
  if (!isSelfMurat(persona)) return true;
  if (x.next && MURAT_MODS.includes(x.next)) return false;
  return !/Murat/.test(`${x.t ?? ''} ${x.q ?? ''} ${x.eff ?? ''}`);
}

/**
 * Persona sürümü olmayan panel metni (Murat): bütün sürümlerin ortak baş cümleleri ("Hayro Şef kepçeyi kaldırdı,
 * kuyruk canlandı."). Ortak cümle yoksa boş (panel çizimle kalır).
 */
export function commonLead(variants: Record<string, string>): string {
  const L = Object.values(variants).filter((v) => typeof v === 'string');
  if (!L.length) return '';
  const split = (s: string) => s.match(/[^.!?…]+[.!?…]+["”]?\s*/g) ?? [s];
  const parts = L.map(split),
    out: string[] = [];
  for (let i = 0; i < parts[0].length; i++) {
    const s = parts[0][i];
    if (parts.every((p) => p[i] === s)) out.push(s);
    else break;
  }
  return out.join('').trim();
}
