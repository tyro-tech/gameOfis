import {
  AGENDA,
  clockStr,
  T_END,
  type AgendaFx,
  type AgendaItem,
  type CurseItem,
  type DayEvent,
} from '../data';
import { freshPick, layerRng, recentOf, type Hist } from './gen';

/**
 * Günün gündemi + mesai lanetleri (revizyon B3). Gün kuralı (data/dayrule.json) aynen kalır; gündem onun üstünde
 * ayrı bir katmandır, lanet oyuncunun sabah seçtiği isteğe bağlı risk/ödül.
 * - Gündem: `layerRng('agenda', …)` + `freshPick` (dünkü gelmez); yalnız dünya eksenleri (espd, ehp, spawn, heal,
 *   pay, ew, boss). `flow.planMorning` seçer (ilk gün / eğitimde yok), `Save.data.agenda`.
 * - Lanet: sabah kartında (scenes/AgendaScene.ts) 2 aday + "Lanetsiz"; oyuncu eksenlerine de dokunur
 *   (hp, area, xp, regen0). Primi yalnız kazanınca. `CURSE_FROM_RUNS` mesaiden itibaren.
 * - Uygunluk: `not` listeleri sıfırlar; etkin ağırlık = w × days × week × who; Cuma'da risk > 1,1 gündem gelmez.
 * Saf modül: Phaser yok, Math.random yok (birim testli: agenda.test.ts).
 */

/** Lanetler kaçıncı mesaiden itibaren açılır (Save.data.runs ≥ bu; 2 = 3. mesai). Cenk değiştirebilir. */
export const CURSE_FROM_RUNS = 2;
/** Cuma'da bundan riskli gündem gelmez. */
export const FRI_RISK_MAX = 1.1;
/** prim ek payının sınırları (toplamsal) */
export const PAY_MIN = -0.15,
  PAY_MAX = 0.6;
/** prim sınırı karşılaştırmasında kayan nokta payı */
export const PAY_EPS = 1e-9;
/** boss kaydırma: komşu ağır olaya (boss, Murat Bey, gün sonu) en az, ve en erken an (oyun sn) */
export const BOSS_GAP = 40,
  BOSS_MIN_T = 60;
/** kaymayan boss'lar (Son Dakika Müdürü saati durdurur, 17:55'te kalmalı) */
export const FIXED_BOSS = new Set(['m55']);
/** gün kuralı id'leri (DAYRULE sırası) */
export const DAY_IDS = ['pzt', 'sal', 'car', 'per', 'cum'];
/** varsayılan gündem (etkisiz; havuz asla boş kalmasın) */
export const CALM = 'sakin';

export const AGENDAS: readonly AgendaItem[] = AGENDA.agenda;
export const CURSES: readonly CurseItem[] = AGENDA.curse;
export const agendaOf = (id: string | null | undefined) =>
  id ? AGENDAS.find((a) => a.id === id) : undefined;
export const curseOf = (id: string | null | undefined) => (id ? CURSES.find((c) => c.id === id) : undefined);

/** Seçimin bağlamı: persona, gün kuralı (pzt..cum), hafta no (1..), sabah durumu, dünkü twist etkisi. */
export interface AgendaCtx {
  persona: string;
  rule: string;
  week: number;
  morn?: string | null;
  mod?: string | null;
}

/** Etkin ağırlık: uygun değilse 0. */
export function weightOf(x: AgendaItem | CurseItem, c: AgendaCtx, isAgenda = true): number {
  const n = x.not;
  if (n) {
    if (n.rule?.includes(c.rule)) return 0;
    if (c.morn && n.morn?.includes(c.morn)) return 0;
    if (c.mod && n.mod?.includes(c.mod)) return 0;
    if (n.persona?.includes(c.persona)) return 0;
  }
  if (isAgenda && c.rule === 'cum' && ((x as AgendaItem).risk ?? 1) > FRI_RISK_MAX) return 0;
  const wk = String(Math.min(3, Math.max(1, Math.floor(c.week))));
  return Math.max(0, x.w * (x.days?.[c.rule] ?? 1) * (x.week?.[wk] ?? 1) * (x.who?.[c.persona] ?? 1));
}

/** Bugünün aday gündemleri (ağırlık > 0). Olağan Gün her zaman aday. */
export function agendaPool(c: AgendaCtx) {
  const pool = AGENDAS.filter((a) => weightOf(a, c) > 0);
  return pool.length ? pool : AGENDAS.filter((a) => a.id === CALM);
}

/** Günün gündemi: katman tohumu (gün + mesai + persona) + taze seçim; dünkü (hist) tekrar gelmez. */
export function pickAgenda(c: AgendaCtx, day: number, runs: number, hist?: Hist): AgendaItem {
  return freshPick(
    agendaPool(c),
    (a) => a.id,
    (a) => weightOf(a, c),
    recentOf(hist, 'agenda', c.persona),
    layerRng('agenda', c.persona, day, runs).next(),
  );
}

/** Sabah kartındaki lanet adayları (en çok n, farklı): kendi katman tohumu + taze seçim + uygunluk. */
export function pickCurses(c: AgendaCtx, day: number, runs: number, hist?: Hist, n = 2): CurseItem[] {
  const rng = layerRng('curse', c.persona, day, runs),
    recent = recentOf(hist, 'curse', c.persona);
  let pool = CURSES.filter((x) => weightOf(x, c, false) > 0);
  const out: CurseItem[] = [];
  while (out.length < n && pool.length) {
    const k = freshPick(
      pool,
      (x) => x.id,
      (x) => weightOf(x, c, false),
      recent,
      rng.next(),
    );
    out.push(k);
    pool = pool.filter((x) => x !== k);
  }
  return out;
}

/** Lanet bu mesaide açık mı (eğitim / ilk gün yok). */
export const curseOpen = (runs: number, firstDay = false) => !firstDay && runs >= CURSE_FROM_RUNS;

/**
 * Gündem + lanetin (+ ek kaynakların: çay ocağının çayı ve Murat'ın Torpili, systems/hub.ts) birleşik etkisi
 * (GameScene uygular). Çarpanlar çarpılır, boss kaydı birleşir (lanet son söz).
 * `dmg`/`spd`/`taken`/`regen`/`regenFor` yalnız ek kaynaktan gelir (F5, ADR 0019 §5); GameScene bağı Faz 3'te
 * (o zamana kadar NO_FX değerleri etkisiz).
 */
export interface DayFx {
  espd: number;
  ehp: number;
  spawn: number;
  heal: number;
  hp: number;
  area: number;
  xp: number;
  regen0: boolean;
  /** oyuncunun verdiği hasar çarpanı */
  dmg: number;
  /** oyuncu hızı çarpanı */
  spd: number;
  /** oyuncunun aldığı hasar çarpanı */
  taken: number;
  /** ek can yenileme (/sn; toplanır), mesainin ilk `regenFor` sn'sinde (en uzunu) */
  regen: number;
  regenFor: number;
  ew: Record<string, number>;
  boss: Record<string, { at?: number; hp: number }>;
}
export const NO_FX: DayFx = Object.freeze({
  espd: 1,
  ehp: 1,
  spawn: 1,
  heal: 1,
  hp: 1,
  area: 1,
  xp: 1,
  regen0: false,
  dmg: 1,
  spd: 1,
  taken: 1,
  regen: 0,
  regenFor: 0,
  ew: {},
  boss: {},
}) as DayFx;

/** Ek etki kaynağı (çay, Torpil; systems/hub.ts `hubFx`): oyuncu eksenlerine de dokunur, `ew`/`boss` yok. */
export interface FxSource {
  fx?: AgendaFx;
}
/** Gündem yalnız dünya eksenlerine dokunur (veri hatasında oyuncu eksenleri yok sayılır). */
const PLAYER_AXES = ['hp', 'area', 'xp', 'regen0', 'dmg', 'spd', 'taken', 'regen', 'regenFor'];
const WORLD_ONLY = (k: string) => !PLAYER_AXES.includes(k);
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export function mergeFx(
  ag?: AgendaItem | null,
  cu?: CurseItem | null,
  ...more: readonly (FxSource | null | undefined)[]
): DayFx {
  const o: DayFx = { ...NO_FX, ew: {}, boss: {} };
  const add = (x: FxSource | null | undefined, player: boolean) => {
    if (!x) return;
    const f = x.fx ?? {};
    for (const k of ['espd', 'ehp', 'spawn', 'heal', 'hp', 'area', 'xp', 'dmg', 'spd', 'taken'] as const) {
      const v = f[k];
      if (fin(v) && (player || WORLD_ONLY(k))) o[k] *= v;
    }
    if (player && f.regen0) o.regen0 = true;
    if (player && fin(f.regen) && f.regen > 0) o.regen += f.regen;
    if (player && fin(f.regenFor) && f.regenFor > 0) o.regenFor = Math.max(o.regenFor, f.regenFor);
  };
  /** düşman tipi ağırlığı ve boss kaydı yalnız gündem ve lanetten */
  const world = (x: AgendaItem | CurseItem | null | undefined) => {
    if (!x) return;
    for (const [k, v] of Object.entries(x.ew ?? {})) o.ew[k] = (o.ew[k] ?? 1) * v;
    for (const [k, v] of Object.entries(x.boss ?? {})) {
      const b = (o.boss[k] ??= { hp: 1 });
      if (v.hp != null) b.hp *= v.hp;
      if (v.at != null) b.at = v.at;
    }
  };
  add(ag, false);
  world(ag);
  add(cu, true);
  world(cu);
  for (const m of more) add(m, true);
  return o;
}

/**
 * Boss zamanlarını kaydır. Boss'ların sırası korunur; kayan boss komşu ağır olaya (boss, Murat Bey, gün sonu)
 * en az BOSS_GAP sn uzak, t ≥ BOSS_MIN_T. Son Dakika Müdürü ve gün sonu kaymaz. Sığmazsa en yakın geçerli ana
 * sıkıştırılır, hiç yer yoksa yerinde kalır. Saat etiketi (`time`) yeniden yazılır. Girdi değişmez.
 */
export function shiftBosses(events: readonly DayEvent[], boss?: DayFx['boss']): DayEvent[] {
  const ev = events.map((e) => ({ ...e }));
  if (!boss) return ev;
  const heavy = (e: DayEvent) => e.do === 'boss' || e.do === 'murat' || e.do === 'end';
  const bosses = ev.filter((e) => e.do === 'boss').sort((a, b) => a.t - b.t);
  for (let i = 0; i < bosses.length; i++) {
    const e = bosses[i],
      at = e.type ? boss[e.type]?.at : undefined;
    if (at == null || !Number.isFinite(at) || FIXED_BOSS.has(e.type!)) continue;
    // sıra korunur: önceki/sonraki boss arasında kal; diğer ağır olaylardan BOSS_GAP uzak
    const prev = i > 0 ? bosses[i - 1].t : -Infinity,
      next = i + 1 < bosses.length ? bosses[i + 1].t : T_END;
    const lo = Math.max(BOSS_MIN_T, prev + BOSS_GAP),
      hi = Math.min(next - BOSS_GAP, T_END - BOSS_GAP);
    if (lo > hi) continue;
    let t = Math.min(hi, Math.max(lo, at));
    // diğer ağır olaylarla (Murat Bey) çakışmasın: en yakın uygun ana it
    const others = ev.filter((o) => o !== e && heavy(o) && o.do !== 'boss').map((o) => o.t);
    for (const o of others)
      if (Math.abs(t - o) < BOSS_GAP) {
        const up = o + BOSS_GAP,
          dn = o - BOSS_GAP;
        t = up <= hi && (Math.abs(up - at) <= Math.abs(dn - at) || dn < lo) ? up : dn;
      }
    if (t < lo || t > hi || others.some((o) => Math.abs(t - o) < BOSS_GAP)) continue;
    e.t = t;
    e.time = clockStr(t);
  }
  return ev.sort((a, b) => a.t - b.t);
}

/**
 * Olay çizelgesine gündem/lanet düşman ağırlıklarını uygula: reply-all fırtınası (`storm`) mail ağırlığıyla
 * (`ew.mail`) ölçeklenir; 0 ise (Sunucu Bakımı: "mail yok") olay hiç yoktur (banner ve Lodos uyarısı da yok).
 * Girdi değişmez.
 */
export function scaleEvents(events: readonly DayEvent[], ew?: DayFx['ew']): DayEvent[] {
  const m = ew?.mail;
  if (m == null || !Number.isFinite(m) || m === 1) return events.map((e) => ({ ...e }));
  const out: DayEvent[] = [];
  for (const e of events) {
    if (e.do !== 'storm') {
      out.push({ ...e });
      continue;
    }
    const n = Math.round((e.n ?? 0) * Math.max(0, m));
    if (n >= 1) out.push({ ...e, n });
  }
  return out;
}

/** Bugünün seçimi (gündem + lanet adayları), aynı gün yeniden girişte yeniden çekilmesin diye kayıtta. */
export interface DayPick {
  key: string;
  agenda: string;
  curses: string[];
}
/** Seçim anahtarı: gün + mesai sayısı + persona (persona değişince uygunluk değişir). */
export const dayKey = (day: number, runs: number, persona: string) => `${day}:${runs}:${persona}`;
/**
 * Günün gündemi ve lanet adayları. Anahtar aynıysa kayıttaki seçim döner (`fresh: false`; geçmişe yeniden
 * yazılmamalı); bağlam değiştiyse (ör. sabah durumu) artık uygun olmayan gündem/aday elenir ve yeniden seçilir.
 */
export function rollDay(
  prev: DayPick | null | undefined,
  c: AgendaCtx,
  day: number,
  runs: number,
  hist?: Hist,
): { pick: DayPick; fresh: boolean } {
  const key = dayKey(day, runs, c.persona),
    ag = prev?.key === key ? agendaOf(prev.agenda) : undefined;
  if (prev && ag && weightOf(ag, c) > 0) {
    const curses = prev.curses.filter((id) => {
      const k = curseOf(id);
      return !!k && weightOf(k, c, false) > 0;
    });
    return { pick: { key, agenda: ag.id, curses }, fresh: false };
  }
  return {
    pick: {
      key,
      agenda: pickAgenda(c, day, runs, hist).id,
      curses: pickCurses(c, day, runs, hist).map((k) => k.id),
    },
    fresh: true,
  };
}

/** Gündem ve (yalnız kazanınca) lanet primi: toplamsal ek pay, [PAY_MIN, PAY_MAX] sınırlı; tutanak satırları. */
export function agendaPay(agId: string | null | undefined, cuId: string | null | undefined, win: boolean) {
  const ag = agendaOf(agId),
    cu = curseOf(cuId),
    a = (ag?.fx.pay ?? 1) - 1,
    c = win ? (cu?.fx.pay ?? 1) - 1 : 0,
    extra = Math.min(PAY_MAX, Math.max(PAY_MIN, a + c)),
    pct = (x: number) => `${x >= 0 ? '+' : '−'}%${Math.round(Math.abs(x) * 100)}`,
    why: string[] = [];
  if (ag && a) why.push(`Gündem: ${ag.t} ${pct(a)}`);
  if (cu && c) why.push(`Lanet: ${cu.t} ${pct(c)}`);
  // kayan nokta: 0,85 − 1 = −0,15000000000000002 sınırı "aşmış" sayılmasın (T6)
  if (a + c < PAY_MIN - PAY_EPS || a + c > PAY_MAX + PAY_EPS) why.push(`Ek prim tavanı ${pct(extra)}`);
  return { extra, why };
}

/**
 * Test kancası: gündem/lanet kaynağı tek yerde. Öncelik: scene data > URL (?agenda=…&curse=…) > kayıt.
 * Bilinmeyen id yok sayılır (bir sonraki kaynağa düşer). "none" açıkça boş demektir.
 */
export function resolveDay(
  data: { agenda?: string | null; curse?: string | null },
  search: string,
  save: { agenda?: string | null; curse?: string | null },
): { agenda: string | null; curse: string | null } {
  const q = new URLSearchParams(search);
  const pick = (vals: (string | null | undefined)[], known: (id: string) => boolean): string | null => {
    for (const v of vals) {
      if (v === 'none') return null;
      if (v && known(v)) return v;
    }
    return null;
  };
  return {
    agenda: pick([data.agenda, q.get('agenda'), save.agenda], (id) => !!agendaOf(id)),
    curse: pick([data.curse, q.get('curse'), save.curse], (id) => !!curseOf(id)),
  };
}

/**
 * Mesai Kartı için etki satırını cümlelere ayır ve renklendir: ödül (prim artışı, fazla iyileştirme, seyrek doğma)
 * sarı, zarar kırmızı, etkisiz gri. Metin geçicidir; renk kuralı burada tek yerde.
 */
export function effParts(eff: string): { s: string; tone: 'good' | 'bad' | 'none' }[] {
  return eff
    .split(/(?<=\.)\s+/)
    .filter(Boolean)
    .map((s) => ({
      s,
      tone: /ek etki yok/i.test(s)
        ? 'none'
        : /prim \+|prim \+%|fazla iyileştirir|seyrek|puan(lar)? (\+|%\d+ fazla)/i.test(s)
          ? 'good'
          : 'bad',
    }));
}
