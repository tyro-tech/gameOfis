/**
 * Bağlamlı replik havuzları (Cenk 2026-12-01: "bu replikler uygun zamanda uygun yerde kullanılırsa çok daha iyi").
 *
 * quip.json / reply.json'da bir havuz anahtarı `durum@etiket` olabilir: `hurt@mail`, `late@cum`, `boss@kuyruk`.
 * - Etiketli havuz yalnız o bağlam etkinken çalar; bağlam etkinse önce ona bakılır (TAG_P olasılıkla).
 * - `durum@!etiket` olumsuz etikettir: o bağlam YOKKEN genel havuza katılır ("Cuma değil, değil mi?" → `late@!cum`).
 * - Etiketsiz havuz her zaman geçerlidir; etiketli satır bağlamı dışında hiç çıkmaz.
 *
 * Etiketler: gün kuralı (pzt sal car per cum), saat dilimi (sabah ogle aksam), düşman/boss tipi (ed.json anahtarları:
 * son vuran düşman ve sahadaki ya da olaya konu boss), `mudur` (gm, can, m55 boss'larından biri), `kritik`
 * (can %10'un altında), ruh hali (data/dossier.json mood id, ör. `start@neyse`), `ilk` (mesainin ilk terfisi; çağıran bildirir).
 * Günün parametreleri ad alanlı (Murat muhabbetiyle aynı dil, systems/muhabbet.ts): `curse:x` (lanet), `agenda:x`
 * (gündem), `mod:x` (dünkü twist), `morn:x` (sabah durumu), `week:N` (hafta), `last:x` (son gün içi olay) →
 * `hurt@curse:kamera`, `ev_murat@mod:muratkus`.
 */
/** Ad alanlı etiketlerin adları (`ad:değer`). */
export const CTX_NS = ['curse', 'agenda', 'mod', 'morn', 'week', 'last'] as const;
export const DAY_TAGS = ['pzt', 'sal', 'car', 'per', 'cum'] as const;
export const TIME_TAGS = ['sabah', 'ogle', 'aksam'] as const;
export const STATE_TAGS = ['mudur', 'kritik', 'ilk'] as const;
/** Müdür boss'ları: "Müdürüm…" diye başlayan boss girişleri yalnız bunlara söylenir. */
export const MUDUR = new Set(['gm', 'can', 'm55']);
/** Etiketli havuz varsa onu seçme olasılığı (kalan durumlarda genel havuz). */
export const TAG_P = 0.75;

/** Mesai saati (oyun içi sn, 0 = 09:00, 900 = 18:00) → saat dilimi etiketi. */
export function timeTag(t: number): (typeof TIME_TAGS)[number] | undefined {
  if (t < 200) return 'sabah'; // 09:00–11:00
  if (t >= 300 && t < 450) return 'ogle'; // 12:00–13:30
  if (t >= 800) return 'aksam'; // 17:00 sonrası
  return undefined;
}

export interface CtxIn {
  rule?: string;
  t: number;
  /** son hasarı veren düşman tipi */
  killer?: string;
  /** sahadaki / olaya konu boss tipleri */
  bosses?: string[];
  hpRatio: number;
  /** bugünün ruh hali (data/dossier.json mood id; etiket olarak) */
  mood?: string | null;
  /** mesainin ilk terfisi gibi "ilk" anı mı (çağıran bildirir) */
  first?: boolean;
  /** günün parametreleri (ad alanlı etiket olur) */
  curse?: string | null;
  agenda?: string | null;
  mod?: string | null;
  morn?: string | null;
  week?: number;
  last?: string | null;
}
/** O anki bağlam etiketleri. */
export function ctxTags(c: CtxIn): Set<string> {
  const s = new Set<string>();
  if (c.rule) s.add(c.rule);
  const tt = timeTag(c.t);
  if (tt) s.add(tt);
  if (c.killer) s.add(c.killer);
  for (const b of c.bosses ?? []) {
    if (b === 'ilk') continue;
    s.add(b);
    if (MUDUR.has(b)) s.add('mudur');
  }
  if (c.mood) s.add(c.mood);
  if (c.hpRatio < 0.1) s.add('kritik');
  if (c.first) s.add('ilk');
  for (const ns of CTX_NS) {
    const v = c[ns];
    if (v !== undefined && v !== null && v !== '') s.add(`${ns}:${v}`);
  }
  return s;
}

/** Etiket eşleşiyor mu (`!x`: x yokken). */
function matches(tag: string, tags: Set<string>) {
  return tag.startsWith('!') ? !tags.has(tag.slice(1)) : tags.has(tag);
}
/**
 * Bir durum için havuzları ayır: `tagged` = bağlama özel (önce bunlara bakılır), `plain` = genel + eşleşen olumsuzlar.
 * Eşleşmeyen etiketli havuzlar hiç dahil edilmez.
 */
export function pools(P: Record<string, string[]> | undefined, kind: string, tags: Set<string>) {
  const tagged: string[] = [],
    plain: string[] = [...(P?.[kind] ?? [])];
  if (!P) return { tagged, plain };
  const pre = kind + '@';
  for (const [k, L] of Object.entries(P)) {
    if (!k.startsWith(pre)) continue;
    const tag = k.slice(pre.length);
    if (!matches(tag, tags)) continue;
    (tag.startsWith('!') ? plain : tagged).push(...L);
  }
  return { tagged, plain };
}

/**
 * Satır seç: önce (TAG_P olasılıkla) taze etiketli satır, yoksa taze genel satır, o da yoksa taze etiketli.
 * fresh: tekrar hafızasından geçen satırları süzer. Hiç taze satır yoksa null.
 * seen (isteğe bağlı): satır önceki mesailerde söylendi mi. Etiketli adayların hepsi daha önce söylenmişse ve genel
 * havuzda hiç söylenmemiş satır varsa genel havuz seçilir: tek satırlık etiketli havuz (ör. `crowd@mail`) her Cuma
 * aynı satırı söyletmez, tazelenince yine çalar.
 */
export function pickCtx(
  P: Record<string, string[]> | undefined,
  kind: string,
  tags: Set<string>,
  r: () => number,
  fresh: (L: string[]) => string[],
  seen?: (line: string) => boolean,
): string | null {
  const { tagged, plain } = pools(P, kind, tags);
  let T = fresh(tagged);
  const G = fresh(plain);
  if (seen && T.length && T.every(seen) && G.some((x) => !seen(x))) T = [];
  const L = T.length && (r() < TAG_P || !G.length) ? T : G.length ? G : T;
  if (!L.length) return null;
  return L[Math.floor(r() * L.length) % L.length];
}

/** Bir havuz anahtarının etiketi geçerli mi (içerik testi için). */
export function knownTag(tag: string, enemyTypes: Iterable<string>) {
  const t = tag.startsWith('!') ? tag.slice(1) : tag;
  const ns = t.indexOf(':');
  if (ns > 0) return (CTX_NS as readonly string[]).includes(t.slice(0, ns)) && t.length > ns + 1;
  const all = new Set<string>([...DAY_TAGS, ...TIME_TAGS, ...STATE_TAGS, ...enemyTypes]);
  return all.has(t);
}
