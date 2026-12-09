import HUB_ from '../data/hub.json';
import TEA_ from '../data/tea.json';
import { CHOICES, type AgendaFx } from '../data';
import type { FxSource } from './agenda';
import { catalogView, clueProgress, seenOf, type ClueDef, type ClueGoal, type ClueProgress } from './catalog';
import { AXES, giftsOf } from './rel';
import type { Effect } from './lines/types';
import type { SaveData } from './save';

/**
 * Çay ocağı (merkez) çekirdeği, ADR 0019. Saf: Phaser yok, `Save` yok, Math.random yok; kayıt parametre (`sv`).
 * - `hubView(sv, ctx)`: ekranı kuran görünüm (nesneler, rozetler, ziyaretçi, çay, pano, Torpil). Aynı girdi → aynı görünüm.
 * - `applyHub(sv, action, ctx)`: merkezde kaydı değiştiren TEK yol; idempotent (ikinci kez aynı eylem → olay yok).
 * - `hubFx(sv, ctx)`: çay + Murat'ın Torpili, `mergeFx(gündem, lanet, ...hubFx)` ek kaynakları (DayFx).
 * - `hubAfterShift(sv, r, ctx)`: mesai sonucu (ADR 0016 `applyResult` bağı): çay tek mesai sürer, Torpil sayacı.
 * Metin yok: etiketler yalnız id (`hub.obj.counter`); `approved: false` iken etiket `null` (nötr: sahne yalnız çizim
 * gösterir), Murat'ın satırı istenmez (`speak: null`). Satır seçimi ADR 0017 `hub` kanalı (`speak` = istek).
 * Sahne (HubScene) Faz 3. Birim testi hub.test.ts.
 */

export const HUB_ACTS = ['talk', 'tea', 'board', 'coworker', 'bedo'] as const;
/** Eylem türleri kapalı küme: yeni nesne çoğunlukla yalnız veri, yeni eylem türü kod ister. */
export type HubAct = (typeof HUB_ACTS)[number];
/** Kapalı aralık [en az, en çok] (ADR 0017 `Range` ile aynı). */
export type Range = [number, number];
/** Nesne koşulu (ADR 0017 `Cond` alt kümesi; Faz 1 motoru gelince ona katılır). Hepsi (VE). */
export interface HubCond {
  week?: Range;
  day?: Range;
  visitorToday?: boolean;
}
/** Rozet nedenleri (biri doğruysa rozet yanar). */
export type HubBadge = 'gift' | 'newClue' | 'teaUnpicked';
export interface HubObject {
  id: string;
  act: HubAct;
  who?: string;
  /** sanat pikseli [x, y, w, h] (tam sayı ölçekle büyür; dokunma kutusu `hitRect`) */
  rect: [number, number, number, number];
  /** metin anahtarı (metin Narrative'in, onaylı) */
  label: string;
  badge?: HubBadge[];
  when?: HubCond;
  frame?: string;
  /** görsel durum: ilk eşleşen kare (Bedo'nun kablosu/ışığı haftaya göre) */
  state?: { when: HubCond; frame: string }[];
}
/** Ziyaretçi takvimi: o Hikâye gününde merkeze gelen iş arkadaşı (günde en çok bir). */
export interface Visitor {
  who: string;
  week: number;
  day: number;
  /** ilk sahnenin ilişki etkisi (Game Designer; yoksa ilişki değişmez) */
  d?: number;
}
/** Hikâye dilimi yapısı (F4E): kaç hafta, gün içi sahne tablosu (`id` olay sahnesinin yerine `use`; `at` sabah olayı). */
export interface StoryMid {
  week: number;
  day: number;
  id?: string;
  at?: number;
  use: string;
}
export interface StoryDef {
  weeks: number;
  mid: StoryMid[];
}
/** Gerçek son şartları (story-bible): (a) tur, (b) pano, (c) ilişki ≥ `rel` olan `relN` iş arkadaşı. Sayılar Designer'ın. */
export interface TrueEndGoal extends ClueGoal {
  tour: number;
  rel: number;
  relN: number;
}
export interface HubData {
  approved: boolean;
  objects: HubObject[];
  /** Murat'ın Torpili: `on` kod bayrağı (Hikâye gelene kadar kapalı), her Fesih `step`, tavan `max` */
  torpil: { on: boolean; step: number; max: number };
  /** gerçek son şartları (b eşikleri + a, c) */
  trueEnd: TrueEndGoal;
  clues: ClueDef[];
  visitors: Visitor[];
  story?: StoryDef;
}
export interface TeaDef {
  id: string;
  label: string;
  fx: AgendaFx;
}
export interface TeaData {
  approved: boolean;
  items: TeaDef[];
}
export const HUB = HUB_ as unknown as HubData;
/** Çaylar (sayılar Game Designer'ın; vizyon §5 başlangıç değerleri, balance:gate ile ayarlanır). */
export const TEA = TEA_ as unknown as TeaData;

/** Kaydın merkezi ilgilendiren alanları (eski kayıtta eksik olabilir: okuma NaN/tür korumalı). */
export type HubSave = Pick<SaveData, 'day' | 'prefs'> &
  Partial<
    Pick<
      SaveData,
      | 'tea'
      | 'clues'
      | 'cluesNew'
      | 'tries'
      | 'visitDay'
      | 'gifts'
      | 'giftsNew'
      | 'rel'
      | 'seen'
      | 'seenBoss'
      | 'evoSeen'
    >
  >;
/** Kayıt dışı bağlam. `story`: mod Hikâye mi (merkez yalnız `hub: true` modda; çay ve Torpil yalnız Hikâye'de). */
export interface HubCtx {
  story: boolean;
  /** az önce oynanan mesainin `day` değeri (ipucu bunu ve öncesini açar); yoksa `sv.day - 1` */
  lastDay?: number;
  hub?: HubData;
  tea?: TeaData;
}

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const dayOf = (sv: HubSave) => (fin(sv.day) && sv.day >= 0 ? Math.floor(sv.day) : 0);
/** Hikâye konumu: hafta 1.., gün 0..4 (Pzt..Cum); `Save.weekNo/dayIdx` ile aynı hesap. */
export const storyAt = (day: number) => ({ week: Math.floor(day / 5) + 1, day: day % 5 });
const inRange = (v: number, r?: Range) => !r || (v >= r[0] && v <= r[1]);

/**
 * Ocak günü = son oynanan mesai günü (F4A §1): kazanınca `sv.day` ocaktan önce ilerler (dün), Fesih'te ilerlemez
 * (bugün). `lastDay` verilirse o (sahne `hubLastDay` ile hesaplar), yoksa `sv.day - 1` (en az 0).
 */
export const playedDay = (sv: HubSave, lastDay?: number) =>
  fin(lastDay) && lastDay >= 0 ? Math.floor(lastDay) : Math.max(0, dayOf(sv) - 1);
/** Sahnenin ocak günü: kazanç girişi dün, Fesih girişi bugün (`HubEntry.win`). */
export const hubLastDay = (day: number, win: boolean) =>
  Math.max(0, (fin(day) && day >= 0 ? Math.floor(day) : 0) - (win ? 1 : 0));

/**
 * Ocak gününün ziyaretçisi (takvimde son oynanan güne ilk eşleşen; Murat ve ilişki eksenleri ziyaretçi olamaz).
 * lastDay: `playedDay` (yoksa `sv.day - 1`).
 */
export function visitorOf(sv: HubSave, hub = HUB, lastDay?: number): string | null {
  const at = storyAt(playedDay(sv, lastDay));
  const v = hub.visitors.find(
    (x) => x.week === at.week && x.day === at.day && !(AXES as readonly string[]).includes(x.who),
  );
  return v?.who ?? null;
}

/** Koşul: hepsi (VE). */
export function condOk(c: HubCond | undefined, sv: HubSave, hub = HUB, lastDay?: number): boolean {
  if (!c) return true;
  const at = storyAt(dayOf(sv));
  if (!inRange(at.week, c.week) || !inRange(at.day, c.day)) return false;
  if (c.visitorToday !== undefined && (visitorOf(sv, hub, lastDay) !== null) !== c.visitorToday) return false;
  return true;
}

/**
 * Pano ipucu ekle (F4B E2): yalnız oyuncu eylemiyle (satırın `fx: hint`, seçimin `clue`, sabit twist); tanımlı
 * (`hub.json clues`) ve panoda olmayan id. Eklendiyse true (okunmamışlara da girer). Saf, idempotent.
 */
export function addClue(sv: HubSave, id: string, hub = HUB): boolean {
  if (!hub.clues.some((c) => c.id === id) || strs(sv.clues).includes(id)) return false;
  sv.clues = [...strs(sv.clues), id];
  sv.cluesNew = [...new Set([...strs(sv.cluesNew), id])];
  return true;
}
/** Satır etkileri (ADR 0017 `Effect`; geçişte uygulanır): bugün yalnız `hint` (pano ipucu). Dönen: eklenen ipuçları. */
export function applyLineFx(sv: HubSave, fx: readonly Effect[] | undefined, hub = HUB): string[] {
  const out: string[] = [];
  for (const f of fx ?? [])
    if ('hint' in f && typeof f.hint === 'string' && addClue(sv, f.hint, hub)) out.push(f.hint);
  return out;
}
/** Haftanın ipuçları (tanım sırası) ve panodakiler: ocak şeridi (F4B E2). */
export function weekClues(sv: HubSave, week: number, hub = HUB) {
  const have = strs(sv.clues),
    fresh = strs(sv.cluesNew);
  return hub.clues
    .filter((c) => c.week === week)
    .map((c) => ({ id: c.id, have: have.includes(c.id), fresh: fresh.includes(c.id) }));
}
/** İpucu okundu: okunmamışlardan çıkar. */
export function readClue(sv: HubSave, id: string) {
  const fresh = strs(sv.cluesNew);
  if (fresh.includes(id)) sv.cluesNew = fresh.filter((x) => x !== id);
}
/** İpucu, bu haftanın tanımlı ipucu mu (seçimin `clue` etkisi yalnız kendi haftasında; F4B E5). */
export const clueOfWeek = (id: string, week: number, hub = HUB) =>
  hub.clues.some((c) => c.id === id && c.week === week);

/** Murat'ın Torpili etkin mi: kod bayrağı (`hub.json torpil.on`) + yalnız Hikâye + ayar kapalı değil (varsayılan açık). */
export const torpilOn = (sv: HubSave, ctx: HubCtx) =>
  (ctx.hub ?? HUB).torpil.on && ctx.story && sv.prefs?.torpil !== false;
const triesOf = (sv: HubSave) => (fin(sv.tries) && sv.tries > 0 ? Math.floor(sv.tries) : 0);

/** Murat'ın Torpili alınan hasar çarpanı: 1 − min(tavan, adım × bugünkü Fesih). Kapalıysa 1. */
export function torpilMul(sv: HubSave, ctx: HubCtx): number {
  if (!torpilOn(sv, ctx)) return 1;
  const t = (ctx.hub ?? HUB).torpil;
  return 1 - Math.min(t.max, t.step * triesOf(sv));
}

/** Seçili çay tanımı (yalnız Hikâye; bilinmeyen id yok sayılır). */
export function teaOf(sv: HubSave, ctx: HubCtx): TeaDef | null {
  if (!ctx.story || typeof sv.tea !== 'string') return null;
  return (ctx.tea ?? TEA).items.find((t) => t.id === sv.tea) ?? null;
}

/** DayFx ek kaynakları: çay (seçildiyse) + Torpil (etkinse). `mergeFx(ag, cu, ...hubFx(sv, ctx))`. */
export function hubFx(sv: HubSave, ctx: HubCtx): FxSource[] {
  const out: FxSource[] = [],
    tea = teaOf(sv, ctx),
    m = torpilMul(sv, ctx);
  if (tea) out.push({ fx: tea.fx });
  if (m !== 1) out.push({ fx: { taken: m } });
  return out;
}

export interface HubObjView {
  id: string;
  act: HubAct;
  who?: string;
  rect: [number, number, number, number];
  /** metin anahtarı; onaysızken null (nötr) */
  label: string | null;
  badge: boolean;
  frame?: string;
}
export interface HubView {
  /** merkez bu modda var mı (Hikâye) */
  on: boolean;
  approved: boolean;
  week: number;
  day: number;
  objects: HubObjView[];
  visitor: string | null;
  /** Murat'ın açılış satırı isteği (ADR 0017 `hub` kanalı); onaysızken null (susar) */
  speak: { ch: 'hub'; who: 'murat' } | null;
  tea: { picked: string | null; options: { id: string; label: string | null; fx: AgendaFx }[] };
  board: { clues: ClueProgress; fresh: string[]; catalog: { seen: number; total: number } };
  torpil: { on: boolean; tries: number; mul: number };
}

/** Ekranı kuran saf görünüm. Aynı kayıt + bağlam → aynı görünüm (derin eşit). */
export function hubView(sv: HubSave, ctx: HubCtx): HubView {
  const hub = ctx.hub ?? HUB,
    tea = ctx.tea ?? TEA,
    at = storyAt(dayOf(sv)),
    picked = teaOf(sv, ctx)?.id ?? null,
    fresh = strs(sv.cluesNew),
    reason: Record<HubBadge, boolean> = {
      gift: giftsOf(sv.giftsNew).length > 0,
      newClue: fresh.length > 0,
      teaUnpicked: picked === null,
    };
  const objects = hub.objects
    .filter((o) => (HUB_ACTS as readonly string[]).includes(o.act) && condOk(o.when, sv, hub, ctx.lastDay))
    .map((o): HubObjView => {
      const frame = o.state?.find((s) => condOk(s.when, sv, hub))?.frame ?? o.frame;
      return {
        id: o.id,
        act: o.act,
        ...(o.who ? { who: o.who } : {}),
        rect: [...o.rect],
        label: hub.approved ? o.label : null,
        badge: (o.badge ?? []).some((b) => reason[b]),
        ...(frame ? { frame } : {}),
      };
    });
  return {
    on: ctx.story,
    approved: hub.approved,
    week: at.week,
    day: at.day,
    objects,
    visitor: visitorOf(sv, hub, ctx.lastDay),
    speak: hub.approved ? { ch: 'hub', who: 'murat' } : null,
    tea: {
      picked,
      options: tea.items.map((t) => ({ id: t.id, label: tea.approved ? t.label : null, fx: { ...t.fx } })),
    },
    board: {
      clues: clueProgress(strs(sv.clues), hub.clues, hub.trueEnd),
      fresh,
      catalog: catalogView(seenOf(sv)).count,
    },
    torpil: { on: torpilOn(sv, ctx), tries: triesOf(sv), mul: torpilMul(sv, ctx) },
  };
}

/** Merkez eylemi (nesneye dokunuş ya da nesnenin kısa sahnesinin sonucu). */
export type HubAction =
  | { act: 'talk' }
  | { act: 'tea'; id: string | null }
  | { act: 'board' }
  | { act: 'coworker'; who: string; d: number }
  | { act: 'bedo' };
/** Değişiklik olayı: arayüz yalnız değişen nesneyi yeniden çizer (olayla güncellenen arayüz). Boş = değişiklik yok. */
export type HubEvent =
  | { t: 'gift'; id: string }
  | { t: 'clue'; id: string }
  | { t: 'tea'; id: string | null }
  | { t: 'read'; n: number }
  | { t: 'rel'; who: string; v: number };

const relLim = () => CHOICES.v2?.rel ?? { min: -5, max: 10 };

/**
 * Merkezde kaydı değiştiren tek yol. Saf (kayıt parametre, yerinde değişir) ve idempotent: aynı eylemi ikinci kez
 * uygulamak olay üretmez, kaydı değiştirmez (aynı hediye iki kez verilmez, ipucu bir kez eklenir, ziyaret günde bir).
 * Hikâye dışında (`ctx.story` false) hiçbir şey yazmaz.
 */
export function applyHub(sv: HubSave, action: HubAction, ctx: HubCtx): HubEvent[] {
  if (!ctx.story) return [];
  const ev: HubEvent[] = [];
  switch (action.act) {
    case 'talk': {
      // hediye teslimi: tezgâhta "YENİ" (Hikâye'de mesai başı kartı yerine)
      for (const id of giftsOf(sv.giftsNew)) ev.push({ t: 'gift', id });
      if (Array.isArray(sv.giftsNew) && sv.giftsNew.length) sv.giftsNew = [];
      // ipucu artık kendiliğinden gelmez (F4B E2): satırın `fx: hint` etkisi (`applyLineFx`)
      break;
    }
    case 'tea': {
      const id = action.id,
        ok = id === null || (ctx.tea ?? TEA).items.some((t) => t.id === id);
      if (ok && (sv.tea ?? null) !== id) {
        sv.tea = id;
        ev.push({ t: 'tea', id });
      }
      break;
    }
    case 'board': {
      const n = strs(sv.cluesNew).length;
      if (n) ev.push({ t: 'read', n });
      if (Array.isArray(sv.cluesNew) && sv.cluesNew.length) sv.cluesNew = [];
      break;
    }
    case 'coworker': {
      const today = playedDay(sv, ctx.lastDay),
        who = action.who;
      if (visitorOf(sv, ctx.hub ?? HUB, today) !== who || sv.visitDay === today || !fin(action.d)) break;
      const lim = relLim(),
        rel = (sv.rel ?? {}) as Record<string, number>,
        cur = fin(rel[who]) ? rel[who] : 0,
        v = Math.max(lim.min, Math.min(lim.max, Math.round(cur + action.d)));
      sv.rel = { ...rel, [who]: v } as SaveData['rel'];
      sv.visitDay = today;
      ev.push({ t: 'rel', who, v });
      break;
    }
    case 'bedo':
      break; // yalnız tek satır (metin onaylıysa); kayıt değişmez
  }
  return ev;
}

/**
 * Mesai sonucu (ADR 0016 `applyResult` bağı, Faz 3): çay yalnız sonraki tek mesai sürer (her sonuçta silinir);
 * Hikâye'de Torpil sayacı Fesih'te +1, gün kazanılınca 0. Hikâye dışında sayaç değişmez.
 */
export function hubAfterShift(sv: HubSave, r: { win: boolean }, ctx: HubCtx): void {
  sv.tea = null;
  if (!ctx.story) return;
  sv.tries = r.win ? 0 : triesOf(sv) + 1;
}

/**
 * Dokunma kutusu (ADR 0019 §2): çizim değil hedef büyür. Sanat pikselindeki `rect`, tam sayı `scale` ile ekranda en az
 * `minPt` (44 pt) olacak biçimde merkezden genişler. Dönüş sanat pikseli.
 */
export function hitRect(
  rect: readonly [number, number, number, number],
  scale: number,
  minPt = 44,
): [number, number, number, number] {
  const k = fin(scale) && scale >= 1 ? Math.floor(scale) : 1,
    need = Math.ceil(minPt / k),
    [x, y, w, h] = rect,
    W = Math.max(w, need),
    H = Math.max(h, need);
  return [x - Math.floor((W - w) / 2), y - Math.floor((H - h) / 2), W, H];
}
