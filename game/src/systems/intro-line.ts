import { PERSONA, QUIP, type PersonaId } from '../data';
import { DAY_TAGS, pools } from './speech-ctx';

/**
 * Günün giriş cümlesi (Cenk 2026-12-01: "karakterler her gün aynı giriş cümlesiyle mesaiye başlamasın").
 * Seçim ekranındaki balon ve mesai başı cut-in'i aynı cümleyi kullanır. Havuz: personanın mottosu (`q`) +
 * onaylı `start` replikleri (quip.json; o günün etiketli satırları, ör. `start@pzt`, yalnız o gün). Yeni satır yok.
 * Kural: ilk mesai mottoyla açılır (ilk izlenim); sonra gün + mesai sayısıyla tohumlu seçim, bir önceki mesainin
 * cümlesi tekrar etmez. Saf fonksiyon (Math.random yok): aynı kayıt aynı cümleyi verir.
 */
export const motto = (id: PersonaId) => PERSONA[id].q.replace(/^"|"$/g, '');

export function introPool(id: PersonaId, day: number): string[] {
  const tags = new Set<string>([DAY_TAGS[day % 5]]);
  const { tagged, plain } = pools(QUIP[id], 'start', tags);
  return [...new Set([motto(id), ...tagged, ...plain])];
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pick(id: PersonaId, day: number, runs: number) {
  const L = introPool(id, day);
  if (runs <= 0) return L[0];
  return L[hash(`${id}:${day}:${runs}`) % L.length];
}

export function introLine(id: PersonaId, day: number, runs: number): string {
  // geriye zincir: (gün, mesai) → (gün-1, mesai-1) … mesai 0'a kadar; ileri doğru, her adım bir öncekinden farklı
  const chain: [number, number][] = [];
  for (let d = day, r = runs; r >= 0; d = Math.max(0, d - 1), r--) chain.unshift([d, r]);
  let prev = '';
  for (const [d, r] of chain) {
    const L = introPool(id, d);
    let t = pick(id, d, r);
    if (t === prev && L.length > 1) t = L[(L.indexOf(t) + 1) % L.length];
    prev = t;
  }
  return prev;
}
