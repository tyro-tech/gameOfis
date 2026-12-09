import { FINAL, PERSONA, type CutPanel, type DayEvent } from '../data';
import { calOf } from './calendar';
import { clueProgress } from './catalog';
import { HUB, type HubData } from './hub';
import { fixedTwist } from './meta';
import type { RunResult } from './meta';
import type { SaveData } from './save';

/**
 * Hikâye 2. hafta ve iki son (F4E; plan docs/narrative/2026-12-09-story-week2.md "Kod devri" E2, E4, E5). Saf: Phaser
 * yok, `Save` yok; kayıt parametre. Hepsi Hikâye dilimi kapısının (`sliceOn`) arkasında: çağıran kapalıyken çağırmaz.
 * - E2 `storyMidKey` / `storyEvents`: gün içi sahne güne göre (`hub.json story.mid`), sabah duyurusu olayı.
 * - E4 `muratAway`: sabit twist'i `away` olan gün kazanıldıysa ocakta Murat yok (otomat + defter).
 * - E5 `isStoryFinale`, `trueEndOf`, `endingList`, `chooseEnd`: son haftanın Cuma'sı final; Kal → normal son
 *   ("Defter + kilitli kapı", CEO kararı), şartlar tamsa İstifa → gerçek son.
 * Etiketler düz sistem metni (ilerleme; espri değil): `END_LABEL`.
 */

/** Hikâye kaç hafta (veri; yoksa pano takviminin son haftası). */
export const storyWeeks = (hub: HubData = HUB) =>
  hub.story?.weeks ?? Math.max(1, ...hub.clues.map((c) => c.week));

/**
 * E2: Hikâye diliminde bu olay sahnesinin yerine geçen MID anahtarı. `undefined`: bu haftanın tablosu yok (eski
 * kural: `_w2`/`_w3`); `null`: tablo haftası ama bu gün/sahne için sürüm yok (`_again` ya da temel; hafta sürümü yok).
 */
export function storyMidKey(
  id: string,
  week: number,
  day: number,
  hub: HubData = HUB,
): string | null | undefined {
  const rows = (hub.story?.mid ?? []).filter((r) => r.week === week);
  if (!rows.length) return undefined;
  return rows.find((r) => r.day === day && r.id === id)?.use ?? null;
}

/** E2: sabah olayları (yalnız ara sahne, `do: 'cut'`): o Hikâye gününün `at` satırları. */
export const storyEvents = (week: number, day: number, hub: HubData = HUB): DayEvent[] =>
  (hub.story?.mid ?? [])
    .filter((r) => r.at !== undefined && r.week === week && r.day === day)
    .map((r) => ({ t: r.at as number, do: 'cut' as const, mid: r.use }));

/** Zaman çizelgesine sabah olaylarını sıralı ekle (yeni dizi; olay yoksa aynı içerik). */
export const withStoryEvents = (evs: readonly DayEvent[], extra: readonly DayEvent[]): DayEvent[] =>
  extra.length ? [...evs, ...extra].sort((a, b) => a.t - b.t) : [...evs];

/**
 * E4: ocakta Murat yok mu. Kazanç girişinde (son oynanan gün = az önce kazanılan gün) o günün sabit twist'i `away`
 * ise (Salı `murat`: "yerinde bir kahve otomatı"). Fesih girişinde ve dilim kapalıyken hep false.
 */
export function muratAway(o: {
  slice: boolean;
  win: boolean;
  mode?: string;
  persona: string;
  lastDay: number;
}) {
  if (!o.slice || !o.win || !o.mode) return false;
  return !!fixedTwist(o.mode, o.persona, o.lastDay)?.fixed?.away;
}

/** E5: dilimde son haftanın Cuma'sı kazanılınca final (her turda). */
export const isStoryFinale = (run: Pick<RunResult, 'win' | 'week'>, friday: boolean, hub: HubData = HUB) =>
  run.win && friday && (run.week ?? 1) === storyWeeks(hub);

/** Finale girince panoya eklenen ipuçları (`hub.json clues[].final`). */
export const finalClues = (hub: HubData = HUB) => hub.clues.filter((c) => c.final).map((c) => c.id);

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Hikâye turu (yoksa 1). */
export const tourOf = (sv: Pick<SaveData, 'tour'>) =>
  fin(sv.tour) && sv.tour >= 1 ? Math.floor(sv.tour) : 1;

export interface EndRow {
  id: 'tour' | 'clues' | 'rel';
  have: number;
  need: number;
  ok: boolean;
  /** satır etiketi (sistem metni) */
  label: string;
}
export interface TrueEnd {
  ok: boolean;
  rows: EndRow[];
}

/** Sistem metni (ilerleme etiketleri, düğmeler; espri değil). */
export const END_LABEL = {
  head: 'İSTİFA İÇİN',
  tour: 'Hikâye turu',
  clues: 'Pano ipucu',
  rel: (n: number) => `İlişki +${n} olan iş arkadaşı`,
  kal: 'KAL',
  istifa: 'İSTİFA ET',
  locked: 'İSTİFA ET · KİLİTLİ',
  pen: 'Kalemi al',
  open: (tour: number) => `HİKÂYE ${tour}. TUR AÇILDI`,
  forTrue: 'Gerçek son için:',
  next: 'Devam',
  menu: 'Ana menü',
} as const;

/**
 * Gerçek son şartları (story-bible "Gerçek son şartı"; eşikler `hub.json trueEnd`, Designer): (a) tur ≥ 2, (b) pano
 * ≥ 8/10 ve her haftadan ≥ 3, (c) ilişki ≥ +3 olan iş arkadaşı ≥ 3 (Murat, oyuncunun kendisi ve eksenler sayılmaz).
 */
export function trueEndOf(
  sv: Pick<SaveData, 'tour' | 'clues' | 'rel'>,
  persona = 'pinar',
  hub: HubData = HUB,
): TrueEnd {
  const g = hub.trueEnd,
    tour = tourOf(sv),
    clues = Array.isArray(sv.clues) ? sv.clues.filter((x): x is string => typeof x === 'string') : [],
    cp = clueProgress(clues, hub.clues, g),
    rel = (sv.rel ?? {}) as Record<string, unknown>,
    mates = Object.entries(rel).filter(
      ([who, v]) => who !== 'murat' && who !== persona && who in PERSONA && fin(v) && v >= g.rel,
    ).length;
  const weeks = Object.keys(cp.perWeek)
    .map(Number)
    .sort((a, b) => a - b)
    .map((w) => `H${w} ${Math.min(cp.perWeek[w], g.perWeek)}/${g.perWeek}`)
    .join(' · ');
  const rows: EndRow[] = [
    { id: 'tour', have: Math.min(tour, g.tour), need: g.tour, ok: tour >= g.tour, label: END_LABEL.tour },
    {
      id: 'clues',
      have: Math.min(cp.have, g.clues),
      need: g.clues,
      ok: cp.ok,
      label: `${END_LABEL.clues} · ${weeks}`,
    },
    {
      id: 'rel',
      have: Math.min(mates, g.relN),
      need: g.relN,
      ok: mates >= g.relN,
      label: END_LABEL.rel(g.rel),
    },
  ];
  return { ok: rows.every((r) => r.ok), rows };
}

/** Son ekranı satırları: "✓ etiket x/y" (tamamlanan işaretli). */
export const endRowsText = (t: TrueEnd) =>
  t.rows.map((r) => `${r.ok ? '✓' : '·'} ${r.label}: ${r.have}/${r.need}`).join('\n');

export type EndKind = 'kal' | 'istifa';

/**
 * Son sahnesi. Normal (Kal): defter (kalem dokunuşu = panelin düğmesi) → kadro yazısı → yeni junior → jenerik →
 * metinsiz asansör karesi → son ekranı (yeni tur + gerçek son ilerlemesi, `after`). Gerçek (İstifa): aynı defter
 * (ayna) → pano maili → herkese yanıtla → Timur → persona kapanışı (`istifa`) → jenerik (`credits`) → ertesi sabah.
 * Hikâye'de `kal` paneli ("Hafta 4") kullanılmaz.
 */
export function endingList(kind: EndKind, persona: string, after: TrueEnd, tour: number): CutPanel[] {
  const N = FINAL.normal,
    G = FINAL.gercek;
  if (kind === 'kal')
    return [
      { ...N[0], btn: END_LABEL.pen },
      ...N.slice(1),
      { sc: 'gmElev', meta: '', t: '' }, // yer tutucu: asansör göstergesi 24'ü geçer (Artist)
      {
        sc: 'black',
        meta: END_LABEL.open(tour),
        t: `${END_LABEL.forTrue}\n${endRowsText(after)}`,
        btn: END_LABEL.next,
      },
    ];
  return [
    N[0],
    ...G.slice(0, -1),
    FINAL.istifa[persona] ?? FINAL.istifa.pinar,
    FINAL.credits,
    { ...G[G.length - 1], btn: END_LABEL.menu },
  ];
}

/**
 * Karar (saf, kayıt yerinde): Kal → `story.done` 'kal', tur +1, yeni tur 1. haftanın Pazartesi'si (Hikâye takvimi gün
 * 0, Fesih 0); İstifa yalnız şartlar tamsa (`story.done` 'istifa'; F4I: Hikâye takvimi de H1 Pazartesi'ye döner, tur,
 * pano ve ilişkiler kalır), kilitliyse null (kayıt değişmez). Survivor finaline (`finale`) ve takvimine dokunmaz (F4H).
 * Dönen: oynatılacak liste.
 */
/** Hikâye takvimini 1. haftanın Pazartesi'sine al (gün 0, Fesih 0); oynanan ya da park eden hangisiyse. */
function restartStory(sv: SaveData) {
  const c = calOf(sv, 'story');
  c.day = 0;
  c.tries = 0;
}

export function chooseEnd(
  sv: SaveData,
  kind: EndKind,
  persona: string,
  hub: HubData = HUB,
): CutPanel[] | null {
  if (kind === 'istifa') {
    if (!trueEndOf(sv, persona, hub).ok) return null;
    sv.story = { ...sv.story, done: 'istifa' };
    restartStory(sv);
    return endingList('istifa', persona, trueEndOf(sv, persona, hub), tourOf(sv));
  }
  sv.story = { ...sv.story, done: 'kal' };
  sv.tour = tourOf(sv) + 1;
  restartStory(sv);
  return endingList('kal', persona, trueEndOf(sv, persona, hub), sv.tour);
}
