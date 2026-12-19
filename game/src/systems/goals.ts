/**
 * Evrim reçeteleri ve "sonraki hedef" (R2 + R4, docs/ux/faz1-cards-hints-retry.md R2.3, R2.4, R4.1).
 * Saf: sahne, RNG bilmez; kayıt yalnız parametre olarak gelir. Mola (reçete satırı), Sicil (keşfedilen evrimler)
 * ve tutanak (sonraki hedef) aynı kaynağı okur: `SaveData.evoSeen`.
 *
 * Metin kuralı: hedef satırı onaylı şablon gelene kadar yalnız nötr veridir (ad + sayı, espri yok).
 */
import {
  BOSSC,
  EVOS,
  F3_CONTRACT,
  F3_GOALS,
  PD,
  PERSONA,
  ROSTER,
  TRADE,
  UPG,
  UPG_F2,
  UPG_F3,
  WD,
  type AnyPersonaId,
  type GoalCat,
  type GoalDef,
  type GoalsData,
  type PersonaId,
} from '../data';
import { calOf } from './calendar';
import { itemOn } from './faz3-items';
import { otUnlocked } from './overtime';
import { EVO_LV } from './progression';
import type { SaveData } from './save';
import { ORDER, UNLOCK, isUnlocked, progress } from './unlocks';
import { runEvos } from './mode-ban';

/** Evrimi keşfedildi diye işaretle; yeni keşifse true (çağıran kaydı yazar). */
export function markEvoSeen(sv: Pick<SaveData, 'evoSeen'>, to: string) {
  const seen = (sv.evoSeen ??= []);
  if (seen.includes(to)) return false;
  seen.push(to);
  return true;
}
/** keşfedilmiş mi (eski kayıtta liste yok → hiçbiri) */
export const evoKnown = (sv: Pick<SaveData, 'evoSeen'>, to: string) => !!sv.evoSeen?.includes(to);

export interface Recipe {
  /** temel silah, eş pasif, sonuç (evos.json) */
  w: string;
  p: string;
  to: string;
  /** silahın şu anki seviyesi */
  lv: number;
  /** eş pasif elde mi */
  hasP: boolean;
  /** sonuç keşfedildi mi (değilse "?") */
  seen: boolean;
}
/** evrime yakınlık: silah seviyesi (EVO_LV'ye kadar) + eş pasif (1); EVO_LV + 1 = hazır */
export const recipeScore = (r: Pick<Recipe, 'lv' | 'hasP'>) => Math.min(r.lv, EVO_LV) + (r.hasP ? 1 : 0);

/**
 * Taşınan silahların reçeteleri: yalnız tarifi olan ve evrimleşmemiş silahlar, evrime en yakın üstte
 * (eşitlikte silah sırası korunur).
 */
export function recipes(
  w: Record<string, number>,
  pas: Record<string, number>,
  sv: Pick<SaveData, 'evoSeen'>,
  ban?: ReadonlySet<string>,
): Recipe[] {
  const out: Recipe[] = [];
  for (const [id, lv] of Object.entries(w)) {
    // yasak tarif (S2: Mülakat dışı run'da Mülakat tarifi) yok; S3 Mülakat eşleri (`runEvos`)
    const v = runEvos(ban).find((x) => x.w === id && !ban?.has(x.to));
    if (!v || w[v.to]) continue;
    out.push({ w: v.w, p: v.p, to: v.to, lv, hasP: (pas[v.p] ?? 0) > 0, seen: evoKnown(sv, v.to) });
  }
  return out
    .map((r, i) => ({ r, i }))
    .sort((a, b) => recipeScore(b.r) - recipeScore(a.r) || a.i - b.i)
    .map((x) => x.r);
}

/** Sicil: keşfedilen evrimler, evos.json sırasıyla */
export function seenEvos(sv: Pick<SaveData, 'evoSeen'>) {
  return EVOS.filter((v) => evoKnown(sv, v.to));
}

export interface Goal {
  /** kaynak: evrim yakın · persona kilidi · evrim keşfi · Sicil rekoru · R16 yıllık hedef (madde açıkken) */
  kind: 'evo' | 'unlock' | 'evos' | 'record' | 'goal';
  /** nötr veri satırı (ad + sayı) */
  label: string;
  have: number;
  need: number;
  /** sağdaki sayı ("3/6", kilitte unlocks.progress biçimi) */
  count: string;
}
export interface RunEnd {
  persona: PersonaId;
  /** mesai sonundaki silah/pasifler */
  w: Record<string, number>;
  pas: Record<string, number>;
  kills: number;
  /** mod yasak listesi (Mülakat: Sunum Lazeri): "Evrimler" hedefinde yasak evrimler sayılmaz */
  ban?: ReadonlySet<string>;
}

/**
 * Tutanakta tek hedef. Sıra: **evrim yakın** (SV ≥ 2 silah, eş pasif ya da seviye eksik; sonuç K1'e göre "?"),
 * **kilit** (en yüksek ilerleme oranlı kilitli persona, eşitlikte ORDER), **evrim keşfi** (keşfedilen/toplam),
 * **Sicil rekoru** (bu personanın en çok ticket'ı). Her zaman bir hedef döner.
 * R16 açıkken (`board` verilir): evrim yakın değilse **yıllık hedef** (`nextGoals` ilk sırası, `kind: 'goal'`);
 * persona kilitleri panoda olduğu için ayrıca sorulmaz. Pano bitmişse eski sıra.
 */
export function nextGoal(sv: SaveData, run: RunEnd, board?: GoalCtx | null): Goal {
  const near = recipes(run.w, run.pas, sv, run.ban).find((r) => r.lv >= 2);
  if (near) {
    const have = recipeScore(near),
      need = EVO_LV + 1;
    return {
      kind: 'evo',
      label: `${WD[near.w].name} + ${PD[near.p].name} → ${near.seen ? WD[near.to].name : '?'}`,
      have,
      need,
      count: `${have}/${need}`,
    };
  }
  if (board) {
    const top = nextGoals(sv, board, 1)[0];
    if (top)
      return {
        kind: 'goal',
        label: goalTitle(top.def, sv),
        have: top.have,
        need: top.need,
        count: top.count,
      };
  }
  let best: { id: (typeof ORDER)[number]; r: number } | null = null;
  for (const id of ORDER) {
    const u = UNLOCK[id];
    if (!u || u.hidden || isUnlocked(id, sv)) continue; // gizli persona hedef olarak gösterilmez (FK2)
    const r = Math.min(u.have(sv), u.need) / u.need;
    if (!best || r > best.r) best = { id, r };
  }
  if (best) {
    const u = UNLOCK[best.id]!,
      have = Math.min(u.have(sv), u.need);
    return {
      kind: 'unlock',
      label: `${PERSONA[best.id as PersonaId]?.lakap ?? best.id} · ${u.hint}`,
      have,
      need: u.need,
      count: progress(best.id, sv) || `${have}/${u.need}`,
    };
  }
  const pool = run.ban ? EVOS.filter((v) => !run.ban!.has(v.to) && !run.ban!.has(v.w)) : EVOS,
    n = run.ban ? pool.filter((v) => evoKnown(sv, v.to)).length : seenEvos(sv).length;
  if (n < pool.length)
    return { kind: 'evos', label: 'Evrimler', have: n, need: pool.length, count: `${n}/${pool.length}` };
  const rec = Math.max(sv.stats?.per[run.persona]?.bestKills ?? 0, run.kills, 1);
  return {
    kind: 'record',
    label: `${PERSONA[run.persona]?.lakap ?? run.persona} · rekor ticket`,
    have: Math.min(run.kills, rec),
    need: rec,
    count: `${run.kills}/${rec}`,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Faz 3 R16 Yıllık Hedefler (docs/design/faz3-systems.md §4, ekran docs/ux/faz3-goals-screens.md; Cenk K14).
// Saf: sahne bilmez. Kapı `systems/faz3-items.ts` (`goals`); kapalıyken bu bölüm hiç çağrılmaz, kayda yazılmaz.
// Kayıt `SaveData.goals?` (isteğe bağlı, göç yok): `v` geriye dönük hesabın sürümü, `c` yalnız kayıttan çıkarılamayan
// sayaçlar (`kw:<silah>`, `maxW`, `soloNoon`), `done` biten hedefler, `seen` Sicil'de görülmüş bitenler (+N rozeti).
// Kalan her sayaç mevcut kayıttan okunur (wins, runs, evoSeen, stats, ot …): eski oyuncu kredisini kaybetmez.
// ---------------------------------------------------------------------------------------------------------------

export interface GoalsSave {
  v: number;
  c: Record<string, number>;
  done: string[];
  seen: string[];
}
/** Ön koşul bağlamı: madde kapıları (R19 sözleşme açık mı). Saf testte elle verilir. */
export interface GoalCtx {
  contract: boolean;
}
/** Sahnelerin bağlamı: madde kapıları URL'den (`?f3=contract`) */
export const goalCtxOf = (search: string): GoalCtx => ({ contract: itemOn('contract', search) });
/** R16 açık mı (madde kapısı) */
export const goalsOn = (search: string) => itemOn('goals', search);
/** Run içi hedef sayaçları (GameScene `gl`; run sonunda `addRunGoals` kayda ekler). */
export interface RunGoals {
  /** temel silah id → devrilen (evrim temeline sayılır) */
  kw: Record<string, number>;
  /** ikinci silahın geldiği oyun saati (sn; yoksa null): "yalnız başlangıç silahıyla 12:00" */
  w2At: number | null;
}
/** Sicil akordeon sırası */
export const GOAL_CATS: GoalCat[] = ['persona', 'trade', 'mod', 'upg', 'contract', 'seal'];
/** Oyun saati 12:00 (sn; 09:00 = 0, 18:00 = 900) */
export const NOON_T = 300;

const fin = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);
const strs = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []);

/**
 * Kayıttaki hedef alanını temizler (NaN/eksi sayaç 0, dizi olmayan → boş, yinelenen id tek) ve yerine yazar.
 * Alan yoksa null (kurmaz: kurmak `syncGoals`'un işi, eski oyuncu tespiti alanın yokluğuna bakar).
 */
export function goalsOf(sv: Pick<SaveData, 'goals'>): GoalsSave | null {
  const g = sv.goals as Partial<GoalsSave> | undefined | null;
  if (!g || typeof g !== 'object') return null;
  const c: Record<string, number> = {};
  if (g.c && typeof g.c === 'object') for (const [k, v] of Object.entries(g.c)) c[k] = fin(v);
  const done = [...new Set(strs(g.done))],
    seen = [...new Set(strs(g.seen))].filter((id) => done.includes(id));
  return (sv.goals = { v: fin(g.v), c, done, seen });
}

/** evrim → temel silah (kw sayacı temele yazılır: Tadil dalı evrime taşınır) */
export const baseOf = (wid: string) => EVOS.find((v) => v.to === wid)?.w ?? wid;
export const newRunGoals = (w: Record<string, number> = {}): RunGoals => ({
  kw: {},
  w2At: Object.keys(w).length >= 2 ? 0 : null,
});
/** devirme (silah bilinen) */
export function goalKill(rg: RunGoals, wid: string | undefined) {
  if (!wid) return;
  const b = baseOf(wid);
  rg.kw[b] = (rg.kw[b] ?? 0) + 1;
}
/** terfi seçildikten sonra: ikinci silah geldiyse anını yaz */
export function goalPick(rg: RunGoals, w: Record<string, number>, t: number) {
  if (rg.w2At === null && Object.keys(w).length >= 2) rg.w2At = Number.isFinite(t) ? t : 0;
}

/** Sayaç okuyucuları: kayıttan (geriye dönük) ya da `c`'den (yalnız yeni sayaçlar). Hep sonlu ≥ 0. */
function statRaw(sv: SaveData, c: Record<string, number>, stat: string): number {
  if (stat.startsWith('kw:')) return c[stat] ?? 0;
  if (stat.startsWith('unlock:')) return UNLOCK[stat.slice(7) as AnyPersonaId]?.have(sv) ?? 0;
  if (stat.startsWith('up:')) return sv.up?.[stat.slice(3)] ?? 0;
  const per = Object.values(sv.stats?.per ?? {});
  switch (stat) {
    case 'wins':
      return sv.wins;
    case 'runs':
      return sv.runs;
    case 'bestKills':
      return sv.bestKills;
    // tek mesaide alınan terfi = en yüksek seviye − 1 (Sicil karnesinden, geriye dönük)
    case 'bestPromo':
      return Math.max(0, ...per.map((p) => p.bestLv - 1));
    case 'evos':
      return sv.evoSeen?.length ?? 0;
    case 'bossTypes':
      return Object.keys(BOSSC).filter((t) => (sv.stats?.boss?.[t]?.kills ?? 0) > 0).length;
    case 'bestStreak':
      return sv.stats?.bestStreak ?? 0;
    case 'finale':
      return sv.finale ? 1 : 0;
    case 'dawn':
      return sv.ot?.dawn ?? 0;
    // F6B: tek tempo; eski "kısa mesai kazancı" artık her kazanç (tam mesai sayacı `fullWins` schema 10'da silindi)
    case 'quickWins':
      return sv.wins;
    case 'maxW':
    case 'soloNoon':
      return c[stat] ?? 0;
  }
  return 0;
}
/** Bilinen sayaç adları (birim test: goals.json'daki her `stat` tanınır) */
export const STAT_NAMES = [
  'wins',
  'runs',
  'bestKills',
  'bestPromo',
  'evos',
  'bossTypes',
  'bestStreak',
  'finale',
  'dawn',
  'quickWins',
  'maxW',
  'soloNoon',
];
export const knownStat = (s: string) =>
  STAT_NAMES.includes(s) ||
  (s.startsWith('kw:') && s.slice(3) in WD) ||
  (s.startsWith('up:') && s.slice(3) in UPG) ||
  (s.startsWith('unlock:') && !!UNLOCK[s.slice(7) as AnyPersonaId]);

export const statValue = (sv: SaveData, c: Record<string, number>, stat: string) => fin(statRaw(sv, c, stat));
/** hedefin eşiği (persona: UNLOCK'tan aynen) */
export const needOf = (d: GoalDef) =>
  Math.max(1, d.cat === 'persona' ? (UNLOCK[d.unlock.persona as AnyPersonaId]?.need ?? 1) : (d.need ?? 1));

/** Ön koşul karşılandı mı (`req` yoksa evet). Bilinmeyen ön koşul kilitli kalır (yanlışlıkla açılmasın). */
export function reqMet(sv: SaveData, req: string | undefined, ctx: GoalCtx): boolean {
  if (!req) return true;
  if (req === 'item:contract') return ctx.contract;
  if (req === 'week3') return calOf(sv, 'survivor').day >= 10 || !!sv.finale; // Survivor takvimi (F4H)
  if (req === 'ot') return otUnlocked(sv);
  return false;
}

export interface GoalView {
  def: GoalDef;
  have: number;
  need: number;
  /** sağdaki sayı ("212/250"; persona hedefinde unlocks.ts biçimi) */
  count: string;
  done: boolean;
  /** ön koşul eksik: sayaç gösterilmez */
  locked: boolean;
  /** bitti ama Sicil'de henüz görülmedi */
  fresh: boolean;
}
/** Hedefin şu anki hâli (kayıttaki `done` esas; `syncGoals` sonrası çağrılır). */
export function goalView(sv: SaveData, def: GoalDef, ctx: GoalCtx): GoalView {
  const gs = goalsOf(sv),
    need = needOf(def),
    have = Math.min(statValue(sv, gs?.c ?? {}, def.stat), need),
    done = !!gs?.done.includes(def.id),
    u = def.cat === 'persona' ? UNLOCK[def.unlock.persona as AnyPersonaId] : undefined;
  return {
    def,
    have: done ? need : have,
    need,
    count: u?.fmt && !done ? u.fmt(have, sv) : `${done ? need : have}/${need}`,
    done,
    locked: !done && !reqMet(sv, def.req, ctx),
    fresh: done && !gs?.seen.includes(def.id),
  };
}
/** Bitirme koşulu: sayaç eşikte ve ön koşul tamam (persona: unlocks.ts ile aynı karar) */
const reached = (sv: SaveData, c: Record<string, number>, d: GoalDef, ctx: GoalCtx) =>
  reqMet(sv, d.req, ctx) &&
  (d.cat === 'persona'
    ? isUnlocked(d.unlock.persona as AnyPersonaId, sv)
    : statValue(sv, c, d.stat) >= needOf(d));

/** K14: eski oyuncuda (hedef sistemi gelmeden oynamış) açık sayılan kategoriler (Faz 2 + canlı Faz 3-A içeriği) */
export const LEGACY_CATS: GoalCat[] = ['trade', 'mod', 'upg'];

/**
 * Kayda hedefleri işler, YENİ biten hedef id'lerini döner (tutanak satırı, Sicil +N). Tek giriş noktası.
 * Geriye dönük hesap (göç) **bir kez**, `goals.v < d.v` iken: kayıttan çıkarılabilen her hedef biter; eski oyuncu
 * (K14: `runs > 0` ve alan hiç yok) Faz 2 içeriğini (`LEGACY_CATS`) açık bulur; Özlük'te alınmış kalem hep açık.
 * Göçte bitenler görülmüş sayılır ve dönmez (tutanakta sel yok, UX §1 "Eski kayıt").
 */
export function syncGoals(
  sv: SaveData,
  ctx: GoalCtx,
  d: GoalsData = F3_GOALS,
  /** eski oyuncu tespiti için mesai sayısı (run sonunda göç gerekirse bu run hariç) */
  runs = sv.runs ?? 0,
): string[] {
  const legacy = !sv.goals && runs > 0,
    gs = goalsOf(sv) ?? (sv.goals = { v: 0, c: {}, done: [], seen: [] }),
    migrate = gs.v < d.v,
    fresh: string[] = [];
  for (const g of d.goals) {
    if (gs.done.includes(g.id)) continue;
    const owned = g.cat === 'upg' && (sv.up?.[g.unlock.upg ?? ''] ?? 0) > 0;
    const grant = migrate && legacy && LEGACY_CATS.includes(g.cat);
    if (!(owned || grant || reached(sv, gs.c, g, ctx))) continue;
    gs.done.push(g.id);
    if (migrate) gs.seen.push(g.id);
    else fresh.push(g.id);
  }
  if (migrate) gs.v = d.v;
  return fresh;
}
/** Run sonu: run sayaçlarını kayda ekle (applyDayEnd'den sonra), sonra `syncGoals`. */
export function addRunGoals(
  sv: SaveData,
  rg: RunGoals,
  run: { t: number; w: Record<string, number> },
  ctx: GoalCtx,
  d: GoalsData = F3_GOALS,
): string[] {
  // göç normalde run başında olur (GameScene); olmadıysa bu run'dan önceki mesai sayısıyla (runs applyDayEnd'de arttı)
  if (!sv.goals) syncGoals(sv, ctx, d, (sv.runs ?? 1) - 1);
  const gs = goalsOf(sv)!;
  for (const [w, n] of Object.entries(rg.kw)) gs.c[`kw:${w}`] = fin(gs.c[`kw:${w}`]) + fin(n);
  gs.c.maxW = Math.max(fin(gs.c.maxW), Object.keys(run.w).length);
  if (run.t >= NOON_T && (rg.w2At === null || rg.w2At >= NOON_T)) gs.c.soloNoon = 1;
  return syncGoals(sv, ctx, d);
}

/** Bitmemiş, ön koşulu tamam hedefler; `have/need` azalan, eşitlikte katalog sırası (Sicil "Sıradaki 3", tutanak). */
export function nextGoals(sv: SaveData, ctx: GoalCtx, n = 3, d: GoalsData = F3_GOALS): GoalView[] {
  return d.goals
    .map((g, i) => ({ v: goalView(sv, g, ctx), i }))
    .filter(({ v }) => !v.done && !v.locked)
    .sort((a, b) => b.v.have / b.v.need - a.v.have / a.v.need || a.i - b.i)
    .slice(0, n)
    .map((x) => x.v);
}
/** görülmemiş biten hedef sayısı (başlıkta Sicil rozeti, sekmede +N) */
export const unseenGoals = (sv: Pick<SaveData, 'goals'>) => {
  const g = goalsOf(sv);
  return g ? g.done.filter((id) => !g.seen.includes(id)).length : 0;
};
/** Sicil Hedefler sekmesine girildi: bitenler görüldü (YENİ çipi bir kez) */
export function markGoalsSeen(sv: Pick<SaveData, 'goals'>) {
  const g = goalsOf(sv);
  if (!g || g.seen.length === g.done.length) return false;
  g.seen = [...g.done];
  return true;
}

/** Seçeneği açan hedef (yoksa seçenek hedefe bağlı değil: hep açık) */
export function goalFor(u: { trade?: string; mod?: string; upg?: string; contract?: string }, d = F3_GOALS) {
  const [k, v] = Object.entries(u)[0] ?? [];
  return k ? d.goals.find((g) => (g.unlock as Record<string, string | undefined>)[k] === v) : undefined;
}
/** Seçenek açık mı: hedefe bağlı değilse ya da hedefi bittiyse. Yalnız madde açıkken sorulur. */
export function optionOpen(sv: Pick<SaveData, 'goals'>, u: Parameters<typeof goalFor>[0], d = F3_GOALS) {
  const g = goalFor(u, d);
  return !g || !!goalsOf(sv)?.done.includes(g.id);
}
/** Terfi kartı kilitleri (Loadout): havuza girmeyen takaslılar, B dalı kilitli temel silahlar. */
export function goalLocks(sv: SaveData, d = F3_GOALS) {
  const done = new Set(goalsOf(sv)?.done ?? []),
    lockTrade = new Set<string>(),
    lockB = new Set<string>();
  for (const g of d.goals) {
    if (done.has(g.id)) continue;
    if (g.unlock.trade) lockTrade.add(g.unlock.trade);
    if (g.unlock.mod?.endsWith('.b')) lockB.add(g.unlock.mod.slice(0, -2));
  }
  return { lockTrade, lockB };
}
/** Tadil B kilidinin hedefi + sayaç (terfi şeridi, baloncuk) */
export function lockedBInfo(sv: SaveData, wid: string, ctx: GoalCtx, d = F3_GOALS) {
  const g = goalFor({ mod: `${wid}.b` }, d);
  return g ? goalView(sv, g, ctx) : null;
}

// --- metin: Narrative anahtarları (`goals.json` `text`, onay akışından). Yoksa nötr yer tutucu (sistem etiketi). ---

/** Kod tarafındaki kesin anahtar adları (Pınar): `goals.<anahtar>` */
export const GOAL_TEXT_KEYS = {
  tab: 'HEDEFLER',
  karne: 'KARNE',
  sub: 'Bitirdikçe yeni seçenekler açılır.',
  next: 'Sıradaki 3 hedef',
  all: 'Tüm hedefler',
  opens: 'Açar:',
  done: 'Açıldı:',
  req: 'Önce:',
  locked: 'Kilitli',
  how: 'Nasıl açılır',
  q: 'Nasıl?',
  link: 'Sicil › Hedefler',
  tap: 'Dokun: kapat',
  'done.title': 'HEDEF TAMAM',
  'done.more': 'daha',
  'done.new': 'yeni',
  newChip: 'YENİ',
  okChip: 'TAMAM',
  karneLink: 'Koşul ve sayaç: Hedefler sekmesinde ›',
  'cat.persona': 'Persona',
  'cat.trade': 'Takaslı pasif',
  'cat.mod': 'Tadil B',
  'cat.upg': 'Özlük',
  'cat.contract': 'Sözleşme',
  'cat.seal': 'Mühür',
  'req.item:contract': 'Sözleşme Tipi',
  'req.week3': '3. hafta',
  'req.ot': 'Fazla Mesai',
  'contract.proje': 'Sözleşme · Proje Bazlı',
  'contract.yari': 'Sözleşme · Yarı Zamanlı',
  'contract.danisman': 'Sözleşme · Danışman',
} as const;
export type GoalTextKey = keyof typeof GOAL_TEXT_KEYS;

/** Onaylı metin (anahtar varsa), yoksa nötr yer tutucu */
export function gt(key: GoalTextKey, d: GoalsData = F3_GOALS): string {
  const t = d.text?.[key];
  return typeof t === 'string' && t.trim() ? t : GOAL_TEXT_KEYS[key];
}
const raw = (key: string, d: GoalsData) => {
  const t = d.text?.[key];
  return typeof t === 'string' && t.trim() ? t : null;
};
const nm = (id: string) => WD[id]?.name ?? id;

/**
 * Hedef adı: `goals.<id>.t` (`{n}` → eşik, tr-TR); eşik 1 iken varsa tekil `goals.<id>.t1` ("1 kez …" görünmesin);
 * yoksa nötr işlev tanımı (persona: unlocks.ts ipucu, Cenk onaylı).
 */
export function goalTitle(def: GoalDef, sv?: SaveData, d: GoalsData = F3_GOALS): string {
  const n = needOf(def).toLocaleString('tr-TR');
  // `{n}` = eşik (sayı Game Designer'ın; metin değişmeden ayarlanır)
  const t = (needOf(def) === 1 && raw(`${def.id}.t1`, d)) || raw(`${def.id}.t`, d);
  if (t) return t.split('{n}').join(n);
  if (def.cat === 'persona') return UNLOCK[def.unlock.persona as AnyPersonaId]?.hint ?? def.id;
  if (def.stat.startsWith('kw:')) return `${nm(def.stat.slice(3))} ile ${n} ticket kapat`;
  if (def.stat.startsWith('up:')) return `${UPG[def.stat.slice(3)]?.name ?? def.stat.slice(3)} seviye ${n}`;
  void sv;
  switch (def.stat) {
    case 'wins':
      return `${n} mesai kazan`;
    case 'runs':
      return `${n} mesai bitir`;
    case 'bestKills':
      return `Tek mesaide ${n} ticket kapat`;
    case 'bestPromo':
      return `Tek mesaide ${n} terfi al`;
    case 'maxW':
      return `Tek mesaide ${n} silah taşı`;
    case 'soloNoon':
      return "Yalnız başlangıç silahıyla 12:00'ye ulaş";
    case 'quickWins':
      return `${n} mesai kazan`;
    case 'evos':
      return `${n} farklı evrim keşfet`;
    case 'bossTypes':
      return `${n} farklı boss'u yen`;
    case 'bestStreak':
      return `${n} gün üst üste kazan`;
    case 'finale':
      return 'Finali gör';
    case 'dawn':
      return "Fazla Mesai'de 09:00'a dayan";
  }
  return def.id;
}
/** Açtığı seçeneğin adı ("Açar: <ad>"): onaylı veri adları (persona lakabı, pasif, Tadil dalı, Özlük kalemi) */
export function unlockName(def: GoalDef, d: GoalsData = F3_GOALS): string {
  const u = def.unlock;
  if (u.persona)
    return (
      PERSONA[u.persona as PersonaId]?.lakap ?? ROSTER[u.persona as keyof typeof ROSTER]?.lakap ?? u.persona
    );
  if (u.trade) return TRADE[u.trade]?.name ?? u.trade;
  if (u.mod) {
    const [w, br] = u.mod.split('.');
    return `${nm(w)} · ${WD[w]?.mods?.[br as 'a' | 'b']?.name ?? br.toUpperCase()}`;
  }
  if (u.upg) return (UPG[u.upg] ?? UPG_F2[u.upg] ?? UPG_F3[u.upg])?.name ?? u.upg;
  if (u.contract) {
    const k = `contract.${u.contract}` as GoalTextKey;
    return k in GOAL_TEXT_KEYS ? gt(k, d) : u.contract;
  }
  if (u.seal) return raw(`seal.${u.seal}`, d) ?? `${gt('cat.seal', d)} · ${goalTitle(def, undefined, d)}`;
  return def.id;
}
/** ön koşulun adı ("Önce: <ad>") */
export const reqName = (req: string, d: GoalsData = F3_GOALS) => {
  const k = `req.${req}` as GoalTextKey;
  return k in GOAL_TEXT_KEYS ? gt(k, d) : req;
};
/** Bütün `unlock` hedefleri var olan bir seçeneğe bağlı mı (birim test; yanlış id'li hedef boş hedef olurdu) */
export function unlockExists(def: GoalDef, d: GoalsData = F3_GOALS): boolean {
  const u = def.unlock,
    keys = Object.keys(u).filter((k) => (u as Record<string, unknown>)[k] !== undefined);
  if (keys.length !== 1) return false;
  if (u.persona) return !!UNLOCK[u.persona as AnyPersonaId] && ORDER.includes(u.persona as AnyPersonaId);
  if (u.trade) return u.trade in TRADE;
  if (u.mod) {
    const [w, br] = u.mod.split('.');
    return br === 'b' && !!WD[w]?.mods?.b && !WD[w].evo;
  }
  if (u.upg) return u.upg in UPG_F2 || u.upg in UPG_F3;
  if (u.contract) return u.contract !== 'belirsiz' && F3_CONTRACT.types.includes(u.contract);
  if (u.seal) return d.seals.includes(u.seal);
  return false;
}
