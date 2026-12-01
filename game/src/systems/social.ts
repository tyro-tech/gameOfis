import { SOCIAL } from '../data';

/**
 * Sosyal medya kalıp kotası (docs/production/approvals/2026-12-02-social-patterns.md, "Hedef ve kota").
 * Kalıp satırları ("Her gün her gün", "Kimse: … Ben: …", "FW: FW: FW:"…) sıradan havuzlara eklenmiştir; aynı kalıbı
 * art arda duymak esprinin kalıbını açık eder. Seçimde: yakın geçmişte söylenmiş bir satırın kalıbından başka satır
 * aday olmaz (havuzda başka aday kaldıysa; kalmadıysa dokunulmaz, susmaz). Saf modül.
 */
const PAT = new Map<string, string>();
for (const [id, p] of Object.entries(SOCIAL.patterns)) for (const s of p.lines) PAT.set(s, id);

/** Satırın kalıbı (kalıp satırı değilse undefined). */
export const patternOf = (line: string) => PAT.get(line);

/** Yakın geçmişte (recent) geçen kalıplardan olan adayları ele; hepsi elenirse listeyi olduğu gibi bırak. */
export function patternGate(L: string[], recent: readonly string[]): string[] {
  if (L.length <= 1) return L;
  const used = new Set<string>();
  for (const r of recent) {
    const p = PAT.get(r);
    if (p) used.add(p);
  }
  if (!used.size) return L;
  const c = L.filter((x) => {
    const p = PAT.get(x);
    return !p || !used.has(p);
  });
  return c.length ? c : L;
}
