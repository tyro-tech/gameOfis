import { CHOICES, type ChoiceV2, type GiftDef, type RelAxis } from '../data';

/**
 * İlişki sayacı ve kalıcı hediyeler (Faz E, docs/design/choices-v2.md §3). Saf modül (Phaser yok; rel.test.ts).
 * - Üç eksen: Murat Bey, Müdürler, Bedo. Aralık `v2.rel` (−5…+10), seçimle ±1; değişiklik gün sonunda işlenir
 *   (`meta.applyDayEnd`), eşik o an kontrol edilir.
 * - Pozitif hediye eşik geçilince açılır ve eşiğin altına düşse de kalır (`Save.data.gifts`). Soğukluk (`cold`,
 *   −3) kalıcı değil: sayaç eşikte ya da altındayken etkin, −2'ye çıkınca kalkar.
 * - Eski kayıtta `rel`/`gifts` yok → 0 ve []; eski `tutum` sayacı çevrilmez (eski seçimler etkisizdi).
 * - `off` hediye hiç açılmaz. Murat +10 (`murat10`, fx.unlock) Murat Bey'i oynanabilir yapar (FK2, systems/unlocks.ts).
 * - Murat Bey oynanırken Murat ekseni sessizdir (`forPersona`): kendine çay getiremez, kendine hediye vermez.
 */
export const AXES: readonly RelAxis[] = ['murat', 'mudur', 'bedo'];
export type Rel = Record<RelAxis, number>;
const V2 = (): ChoiceV2 | undefined => CHOICES.v2;

const LIM = () => V2()?.rel ?? { min: -5, max: 10 };
const clamp = (v: number, lim = LIM()) => Math.max(lim.min, Math.min(lim.max, Math.round(v)));

/** Kayıttaki ham değer → geçerli sayaç (eksik eksen 0; NaN/sonsuz/sayı değil → 0; aralığa kırpılır). */
export function relOf(raw: unknown): Rel {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = {} as Rel;
  for (const a of AXES) {
    const v = o[a];
    out[a] = typeof v === 'number' && Number.isFinite(v) ? clamp(v) : 0;
  }
  return out;
}

/** Kayıttaki hediye listesi → bilinen, tekrarsız id'ler. */
export function giftsOf(raw: unknown, defs = V2()?.gifts ?? {}): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && !!defs[x]))];
}

/** Sayaca değişiklik ekle (kırpılmış yeni nesne; girdi değişmez). */
export function addRel(rel: Rel, d: Partial<Record<RelAxis, number>> | null | undefined): Rel {
  const out = { ...rel };
  if (d)
    for (const a of AXES) {
      const v = d[a];
      if (typeof v === 'number' && Number.isFinite(v)) out[a] = clamp(out[a] + v);
    }
  return out;
}

/** Eşiği geçilmiş, henüz açılmamış pozitif hediyeler (`off` ve soğukluk hariç), eşik sırasıyla. */
export function unlockGifts(rel: Rel, have: readonly string[], defs = V2()?.gifts ?? {}): string[] {
  return Object.entries(defs)
    .filter(([id, g]) => !g.off && !g.cold && g.at > 0 && !have.includes(id) && rel[g.axis] >= g.at)
    .sort((a, b) => a[1].at - b[1].at)
    .map(([id]) => id);
}

/** Bugün etkin hediyeler: açılmış pozitifler + eşikte/altındaki soğukluklar (`off` asla). */
export function activeGifts(
  rel: Rel,
  have: readonly string[],
  defs = V2()?.gifts ?? {},
): (GiftDef & { id: string })[] {
  const out: (GiftDef & { id: string })[] = [];
  for (const [id, g] of Object.entries(defs)) {
    if (g.off) continue;
    if (g.cold ? rel[g.axis] <= g.at : have.includes(id)) out.push({ ...g, id });
  }
  return out;
}

/** Etkin hediyelerin birleşik etkisi (çarpanlar çarpılır, sayılar toplanır, ilk öfke kazanır). */
export function giftFx(active: readonly GiftDef[]) {
  const f = {
    firstTea: 0,
    weakFirst: false,
    noGossip: false,
    bar: 0,
    m55Max: 0,
    pay: 1,
    gmFri: 0,
    ultiFill: 1,
    bedoRage: 0,
    reroll: 0,
    angry: [] as NonNullable<GiftDef['fx']['angry']>[],
  };
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  for (const g of active) {
    const x = g.fx ?? {};
    f.firstTea += num(x.firstTea);
    f.weakFirst ||= !!x.weakFirst;
    f.noGossip ||= !!x.noGossip;
    f.bar += num(x.bar);
    if (num(x.m55Max) > 0) f.m55Max = f.m55Max ? Math.min(f.m55Max, x.m55Max!) : x.m55Max!;
    if (num(x.pay) > 0) f.pay *= x.pay!;
    if (num(x.gmFri) > 0) f.gmFri = x.gmFri!;
    if (num(x.ultiFill) > 0) f.ultiFill *= x.ultiFill!;
    if (num(x.bedoRage) > 0) f.bedoRage = x.bedoRage!;
    f.reroll += num(x.reroll);
    if (x.angry) f.angry.push(x.angry);
  }
  return f;
}
export type GiftFx = ReturnType<typeof giftFx>;

/** Bir sonraki pozitif eşik (yoksa null). */
export function nextAt(axis: RelAxis, n: number, defs = V2()?.gifts ?? {}): number | null {
  const ats = Object.values(defs)
    .filter((g) => g.axis === axis && !g.cold && g.at > n)
    .map((g) => g.at)
    .sort((a, b) => a - b);
  return ats[0] ?? null;
}

/** Sayı (eksi işareti U+2212). */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const minus = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));

/**
 * Tutanak satırı (approvals §6 `tutanak.rel`): "Murat Bey +1 (3/6 · Demlik açıldı)", soğukluk
 * "Müdürler −1 (−3 · Mercek Altında)", açılış yoksa "(N/EŞİK)", son eşikten sonra "(N)".
 */
export function relLine(
  axis: RelAxis,
  delta: number,
  after: number,
  opened: readonly string[],
  defs = V2()?.gifts ?? {},
  names = V2()?.rel.names,
): string {
  const name = names?.[axis] ?? axis,
    got = opened.map((id) => defs[id]).find((g) => g && g.axis === axis && g.name),
    cold = Object.values(defs).find((g) => g.axis === axis && g.cold && after <= g.at && !g.off);
  let tail: string;
  if (got) tail = `${minus(after)}/${nextAt(axis, after, defs) ?? after} · ${got.name} açıldı`;
  else if (cold && cold.name) tail = `${minus(after)} · ${cold.name}`;
  else {
    const nx = nextAt(axis, after, defs);
    tail = nx == null ? minus(after) : `${minus(after)}/${nx}`;
  }
  return `${name} ${signed(delta)} (${tail})`;
}

/** Oynanan personaya göre etkin hediyeler: Murat Bey oynanırken Murat ekseninin hediyeleri (çay, fısıltı) yok. */
export function forPersona<T extends GiftDef>(gifts: readonly T[], persona: string): T[] {
  return persona === 'murat' ? gifts.filter((g) => g.axis !== 'murat') : [...gifts];
}

/**
 * Kayıt göçü (FK2): eşiği geçilmiş ama kapalıyken (`off`) açılmamış hediyeleri şimdi aç. `murat10` eskiden kapalıydı;
 * Murat +10'a önceden ulaşmış oyuncu bir sonraki günü beklemesin. Faz E onaysızken dokunmaz. Açılanlar "YENİ"
 * kartına da yazılır. Döner: açılan id'ler.
 */
export function catchUpGifts(
  sv: { rel?: unknown; gifts?: string[]; giftsNew?: string[] },
  v2: ChoiceV2 | undefined = V2(),
): string[] {
  if (!v2?.approved) return [];
  const have = giftsOf(sv.gifts, v2.gifts),
    opened = unlockGifts(relOf(sv.rel), have, v2.gifts);
  if (opened.length) {
    sv.gifts = [...have, ...opened];
    sv.giftsNew = [...giftsOf(sv.giftsNew, v2.gifts), ...opened];
  }
  return opened;
}
