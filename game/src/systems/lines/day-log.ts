import POLICY_ from '../../data/lines/policy.json';
import type { CalScope } from '../calendar';
import type { PickCtx } from './types';

/**
 * Gün Defteri (ADR 0021; sözlük `docs/design/dynamic-dialogue-facts.md` §1.4, §2). Takvim başına son 7 oyun gününün
 * özeti kayıtta `lines.days`: kim oynadı, kaç denemede, kim kovdu, hangi boss geldi/devrildi, sahnelerde ne seçildi,
 * hangi bayrak yazıldı. Satır koşulları "dün"ü (`y*`), sahnenin bir önceki seçimini (`prevPick`) ve süreli bayrakları
 * (`flag`) buradan okur. Saf: Phaser yok, `Save` yok; kayıt nesnesini çağıran verir.
 *
 * - Yazım: her gün sonu (`meta.applyDayEnd`, kazanç ve Fesih) o günün kaydını günceller (anahtar `tour + day`).
 *   Vaka (`Save.hold`), Fazla Mesai ve yarıda bırakılan mesai yazmaz (gün sonundan geçmezler).
 * - Okuma: "dün" = aynı takvim, aynı tur, `day − 1`. Yoksa alanlar tanımsız: koşul tutmaz, satır susar.
 * - Dalga 1: defter iki takvimde yazılır, bağlama yalnız Hikâye takviminde verilir (`READ_SCOPES`).
 */

/** Takvim başına tutulan gün. */
export const DAY_CAP = 7;
/** Bağlamı okunan takvimler (dalga 1: yalnız Hikâye; Survivor açılınca buraya eklenir, başka kod değişmez). */
export const READ_SCOPES: readonly CalScope[] = ['story'];
/** Seçim sahneleri (systems/choices.ts SCENES ile aynı; defter `choices`'a bağlanmasın diye burada). */
export const PICK_SCENES = ['murat', 'mudur', 'boss'] as const;
export type PickScene = (typeof PICK_SCENES)[number];
/** Sahnede seçim: seçenek kimliği ya da cevapsız (`quiet`). */
export const PICK_VALUES = ['listen', 'a', 'b', 'cut', 'quiet'] as const;

export interface DayFlag {
  id: string;
  /** son geçerli oyun günü (dahil) */
  until: number;
}
export interface DayLog {
  tour: number;
  day: number;
  week: number;
  /** hafta günü 0–4 */
  dow: number;
  persona: string;
  win: boolean;
  /** o günün deneme sayısı (1 temiz gün) */
  tries: number;
  /** başarısız denemelerin Fesih nedenleri (benzersiz, ilk görülme sırası) */
  killers: string[];
  bossMet: string[];
  bossBeat: string[];
  /** kazanılan denemenin seçimleri (`quiet` = cevapsız); boss sahnesinin boss'u `bossType` */
  pick: Partial<Record<PickScene, string>> & { bossType?: string };
  curse: string | null;
  agenda: string | null;
  twist: string | null;
  /** denemelerin ilişki değişikliği toplamı (eksen → fark) */
  relDelta: Record<string, number>;
  flags: DayFlag[];
}
export type DayBook = Partial<Record<CalScope, DayLog[]>>;
/** Satırın son söylendiği gün damgası (`dayStamp`), takvim başına: gün birimli `cd` (hub, cut, bossIntro). */
export type DayAt = Partial<Record<CalScope, Record<string, number>>>;

/**
 * Bayrak ömrü (`data/lines/policy.json flags`; sözlük §2). Bayrağı seçimin etkisi yazar (`choices.json v2` `fx.flag`,
 * `choices.ts choiceFlags`); burada kaç gün sürdüğü ve hangi sahnenin tükettiği.
 */
export interface FlagRule {
  /** yazıldığı günden sonra kaç gün geçerli */
  days: number;
  /** verilirse o sahne bir kez daha oynanınca biter (müdür, boss) */
  scene?: PickScene;
  /** yalnız `murat.kus`: bayraklı gün çay iyileştirmesi (taban 30) */
  tea?: number;
  /** yalnız `murat.kus`: cezanın kapsamı; `murat` = yalnız Murat Bey'in elden getirdiği çay, `all` = her çay */
  teaBy?: 'murat' | 'all';
}

/** Bayrak ömürleri (`policy.json flags`). */
export const FLAG_RULES = ((POLICY_ as { flags?: Record<string, FlagRule> }).flags ?? {}) as Readonly<
  Record<string, FlagRule>
>;
/** Hikâye turu (yoksa 1; `story-arc.ts tourOf` ile aynı, döngüsüz import için burada). */
export const tourNo = (sv: { tour?: unknown }) =>
  typeof sv.tour === 'number' && Number.isFinite(sv.tour) && sv.tour >= 1 ? Math.floor(sv.tour) : 1;

/** Gün sonu girdisi (`meta.applyDayEnd` doldurur). */
export interface DayEnd {
  scope: CalScope;
  tour: number;
  /** kazanmadan önceki (bugünkü) gün */
  day: number;
  persona: string;
  win: boolean;
  killer?: string | null;
  met?: readonly string[];
  beat?: readonly string[];
  secim?: {
    murat?: string;
    mudur?: string;
    boss?: string;
    bossType?: string;
    quiet?: readonly string[];
    rel?: Partial<Record<string, number>>;
  } | null;
  curse?: string | null;
  agenda?: string | null;
  twist?: string | null;
  /** bugünkü seçimlerin yazdığı bayraklar (kazançta deftere geçer) */
  flags?: readonly string[];
}

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const nat = (v: unknown) => (fin(v) && v >= 0 ? Math.floor(v) : null);
const str = (v: unknown): v is string => typeof v === 'string' && v !== '';
const strs = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter(str))] : []);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const union = (a: readonly string[], b: readonly string[] | undefined) => [...new Set([...a, ...(b ?? [])])];

/** Takvimde zamanın tek sayısı (`cd` anı): Hikâye turlar boyunca artar, Survivor gün. */
export const dayStamp = (scope: CalScope, tour: number, day: number) =>
  scope === 'story' ? Math.max(0, tour) * 1000 + day : day;

const newest = (a: DayLog, b: DayLog) => b.tour - a.tour || b.day - a.day;

/** Gün sonunu deftere işle (yerinde; aynı gün yeniden denemesi aynı kaydı günceller). Dönen: o günün kaydı. */
export function noteDay(
  book: DayBook,
  e: DayEnd,
  rules: Readonly<Record<string, FlagRule>> = FLAG_RULES,
): DayLog {
  const L = (book[e.scope] ??= []);
  let d = L.find((x) => x.tour === e.tour && x.day === e.day);
  if (!d) {
    d = {
      tour: e.tour,
      day: e.day,
      week: Math.floor(e.day / 5) + 1,
      dow: e.day % 5,
      persona: e.persona,
      win: false,
      tries: 0,
      killers: [],
      bossMet: [],
      bossBeat: [],
      pick: {},
      curse: null,
      agenda: null,
      twist: null,
      relDelta: {},
      flags: [],
    };
    L.push(d);
  }
  d.tries++;
  d.persona = e.persona;
  d.bossMet = union(d.bossMet, e.met);
  d.bossBeat = union(d.bossBeat, e.beat);
  d.curse = e.curse ?? null;
  d.agenda = e.agenda ?? null;
  for (const [k, v] of Object.entries(e.secim?.rel ?? {}))
    if (fin(v) && v !== 0) d.relDelta[k] = (d.relDelta[k] ?? 0) + v;
  if (!e.win) {
    if (e.killer && !d.killers.includes(e.killer)) d.killers.push(e.killer);
  } else {
    d.win = true;
    d.twist = e.twist ?? null;
    const s = e.secim,
      pick: DayLog['pick'] = {};
    for (const sc of PICK_SCENES) {
      const v = s?.[sc] ?? (s?.quiet?.includes(sc) ? 'quiet' : undefined);
      if (v) pick[sc] = v;
    }
    if (s?.bossType) pick.bossType = s.bossType;
    d.pick = pick;
    d.flags = [...new Set(e.flags ?? [])].map((id) => ({
      id,
      until: e.day + Math.max(1, Math.floor(rules[id]?.days ?? 1)),
    }));
  }
  L.sort(newest);
  L.length = Math.min(L.length, DAY_CAP);
  return d;
}

const logsOf = (book: DayBook | undefined, scope: CalScope, tour: number) =>
  (book?.[scope] ?? []).filter((x) => x.tour === tour);

/** "Dün": aynı takvim + tur, `day − 1` (yoksa null). */
export function yesterdayOf(book: DayBook | undefined, scope: CalScope, tour: number, day: number) {
  return logsOf(book, scope, tour).find((x) => x.day === day - 1) ?? null;
}

/** Sahnelerin bir önceki oynanışındaki seçimi (bugünden önce, ≤ 7 gün): sahne → seçim. */
export function prevPickOf(book: DayBook | undefined, scope: CalScope, tour: number, day: number) {
  const out: Partial<Record<PickScene, string>> = {},
    L = logsOf(book, scope, tour)
      .filter((x) => x.day < day && day - x.day <= DAY_CAP)
      .sort(newest);
  for (const sc of PICK_SCENES) {
    const v = L.find((x) => x.pick[sc])?.pick[sc];
    if (v) out[sc] = v;
  }
  return out;
}

/** Bugün geçerli bayraklar: süresi bitmemiş, sahneye bağlıysa o sahne o günden beri oynanmamış. */
export function activeFlags(
  book: DayBook | undefined,
  scope: CalScope,
  tour: number,
  day: number,
  rules: Readonly<Record<string, FlagRule>> = FLAG_RULES,
): string[] {
  const L = logsOf(book, scope, tour).filter((x) => x.day < day),
    out = new Set<string>();
  for (const x of L)
    for (const f of x.flags) {
      if (f.until < day) continue;
      const sc = rules[f.id]?.scene;
      if (sc && L.some((y) => y.day > x.day && y.pick[sc])) continue;
      out.add(f.id);
    }
  return [...out];
}

/**
 * Bağlamın defter alanları (`book.ts runCtx`): yalnız okunan takvimde (`READ_SCOPES`). Dün yoksa `y*` yok;
 * `prevPick` ve bayraklar düne bağlı değil.
 */
export function dayFacts(
  book: DayBook | undefined,
  scope: CalScope,
  tour: number,
  day: number,
  rules: Readonly<Record<string, FlagRule>> = FLAG_RULES,
): Partial<PickCtx> {
  if (!READ_SCOPES.includes(scope)) return {};
  const y = yesterdayOf(book, scope, tour, day),
    prev = prevPickOf(book, scope, tour, day),
    flags = activeFlags(book, scope, tour, day, rules),
    out: Partial<PickCtx> = {};
  if (y) {
    const yPick: Record<string, string> = {};
    for (const sc of PICK_SCENES) if (y.pick[sc]) yPick[sc] = y.pick[sc]!;
    Object.assign(out, {
      yWin: y.win,
      yTries: y.tries,
      yKiller: y.killers,
      yBoss: y.bossMet,
      yBeat: y.bossBeat,
      yPick,
      yPersona: y.persona,
      relDelta: y.relDelta,
      ...(y.curse ? { yCurse: y.curse } : {}),
      ...(y.agenda ? { yAgenda: y.agenda } : {}),
    });
  }
  if (Object.keys(prev).length) out.prevPick = prev;
  if (flags.length) out.flags = new Set(flags);
  return out;
}

/**
 * Etiket takma adları (npc ve bark kanalı; sözlük §1.3): Murat muhabbeti ve kahraman satırları yalnız etiket okur.
 * `ypick:<sahne>-<seçim>`, `ybeat:<boss>`, `ykill:<neden>`, `ytries:1|2|3+`, `flag:<id>`; `flag:murat.kus` bağlamdayken
 * `mod:muratkus` da (bugünkü mod Murat'a dair değilse: twist üst üste binmez).
 */
export const DAY_TAG_NS = ['ypick', 'ybeat', 'ykill', 'ytries', 'flag'] as const;
export function dayTags(f: Partial<PickCtx>, mod?: string | null): string[] {
  const out: string[] = [];
  for (const [sc, v] of Object.entries(f.yPick ?? {})) out.push(`ypick:${sc}-${v}`);
  for (const b of f.yBeat ?? []) out.push(`ybeat:${b}`);
  for (const k of f.yKiller ?? []) out.push(`ykill:${k}`);
  if (f.yTries !== undefined) out.push(`ytries:${f.yTries >= 3 ? '3+' : f.yTries}`);
  for (const id of f.flags ?? []) out.push(`flag:${id}`);
  if (f.flags?.has(KUS) && !KUS_MODS.includes(mod ?? '')) out.push('mod:muratkus');
  return out;
}

/** Lafı kes bayrağı (sözlük §2): ertesi gün Murat Bey'in çayı az iyileştirir (`policy.json flags["murat.kus"]`). */
export const KUS = 'murat.kus';
/** Murat'a dair twist etkileri: bayrakla üst üste binmez (twist geçerli). */
const KUS_MODS = ['murat', 'muratkus'];
/**
 * Çayın bugünkü etkisi (`pickups.ts`): twist `murat`/`muratkus` geçerliyse o; değilse `murat.kus` bayrağı (`KUS`);
 * yoksa bugünkü mod (bant metni `nextfx.json["murat.kus"]`). mod: `selfMod` sonrası (Murat oynanırken Murat etkisi yok, bayrak da yok).
 */
export function teaMod(mod: string | null, flags: Iterable<string>, self = false): string | null {
  if (self || KUS_MODS.includes(mod ?? '')) return mod;
  return [...flags].includes(KUS) ? KUS : mod;
}

/**
 * Çay iyileştirmesi tabanı (`pickups.ts`): Murat döndü 60, küs twist'i 15, `murat.kus` bayrağı veri değeri
 * (`policy.json flags["murat.kus"].tea`; `teaBy: murat` ise yalnız Murat Bey'in getirdiği çay), yoksa 30.
 * Kural canlı okunur (bot `TUNE` ile dener).
 */
export const teaBase = (mod: string | null | undefined, byMurat = false) => {
  if (mod === 'murat') return 60;
  if (mod === 'muratkus') return 15;
  if (mod === KUS) {
    const r = FLAG_RULES[KUS];
    return r?.teaBy === 'murat' && !byMurat ? 30 : (r?.tea ?? 15);
  }
  return 30;
};

// --- Kayıt temizleyici (`save-migrate.ts normalize`): bozuk kayıt düşer, sayılar NaN korumalı, takvim başına ≤ 7 ---

const SCOPES: readonly CalScope[] = ['story', 'survivor'];
function cleanLog(v: unknown): DayLog | null {
  if (!isObj(v)) return null;
  const tour = nat(v.tour),
    day = nat(v.day);
  if (tour === null || day === null) return null;
  const p = isObj(v.pick) ? v.pick : {},
    pick: DayLog['pick'] = {};
  for (const sc of PICK_SCENES)
    if ((PICK_VALUES as readonly unknown[]).includes(p[sc])) pick[sc] = p[sc] as string;
  if (str(p.bossType)) pick.bossType = p.bossType;
  const rd: Record<string, number> = {};
  if (isObj(v.relDelta)) for (const [k, x] of Object.entries(v.relDelta)) if (fin(x) && x !== 0) rd[k] = x;
  return {
    tour,
    day,
    week: Math.floor(day / 5) + 1,
    dow: day % 5,
    persona: str(v.persona) ? v.persona : 'pinar',
    win: v.win === true,
    tries: Math.max(1, nat(v.tries) ?? 1),
    killers: strs(v.killers),
    bossMet: strs(v.bossMet),
    bossBeat: strs(v.bossBeat),
    pick,
    curse: str(v.curse) ? v.curse : null,
    agenda: str(v.agenda) ? v.agenda : null,
    twist: str(v.twist) ? v.twist : null,
    relDelta: rd,
    flags: Array.isArray(v.flags)
      ? v.flags.flatMap((f) =>
          isObj(f) && str(f.id) && nat(f.until) !== null ? [{ id: f.id, until: nat(f.until)! }] : [],
        )
      : [],
  };
}
/** Defteri onar: takvim başına geçerli kayıtlar, (tur, gün) tekil, en yeni başta, en çok 7. */
export function cleanBook(v: unknown): DayBook {
  const out: DayBook = {};
  if (!isObj(v)) return out;
  for (const s of SCOPES) {
    if (!Array.isArray(v[s])) continue;
    const seen = new Set<string>(),
      L = v[s]
        .map(cleanLog)
        .filter((x): x is DayLog => !!x)
        .sort(newest)
        .filter((x) => !seen.has(`${x.tour}:${x.day}`) && !!seen.add(`${x.tour}:${x.day}`));
    out[s] = L.slice(0, DAY_CAP);
  }
  return out;
}
/** Gün damgalarını onar: sayı olmayan düşer; takvimin en yeni damgasından 7 günden eskisi budanır. */
export function cleanAt(v: unknown): DayAt {
  const out: DayAt = {};
  if (!isObj(v)) return out;
  for (const s of SCOPES) {
    const m = v[s];
    if (!isObj(m)) continue;
    const ok = Object.entries(m).filter((e): e is [string, number] => nat(e[1]) !== null),
      top = Math.max(0, ...ok.map(([, x]) => x));
    out[s] = Object.fromEntries(ok.filter(([, x]) => top - x <= DAY_CAP));
  }
  return out;
}
/** Bir takvimin damgalarından `now`'dan 7 günden eski ya da ileride kalanları at (yerinde). */
export function pruneAt(m: Record<string, number>, now: number) {
  for (const [k, x] of Object.entries(m)) if (x > now || now - x > DAY_CAP) delete m[k];
}
