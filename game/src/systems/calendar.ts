// Takvim kapsamı (F4H; ADR 0016 §3 dilimler): Hikâye ile Survivor ayrı takvim tutar. Saf: Phaser yok, `Save` yok.
// Birim testi calendar.test.ts.

/** Takvimin sahibi: Hikâye (dilim açıkken: `hub-room.ts sliceOn`) ya da Survivor (diğer her mod, ana menü). */
export type CalScope = 'story' | 'survivor';

/** Takvim alanları: gün (hafta = gün / 5), bugünkü ardışık Fesih, yarının twist etkisi, son twist. */
export const CAL_KEYS = ['day', 'tries', 'next', 'lastTwist'] as const;
export interface Cal {
  day: number;
  tries: number;
  next: string | null;
  lastTwist: string | null;
}
/** Park eden (o an oynanmayan) takvim: `of` kimin. */
export interface ParkedCal extends Cal {
  of: CalScope;
}
/** Hikâye'ye özel ilerleme: son seçimi (`kal` normal son, `istifa` gerçek son). Survivor finali `finale`'de kalır. */
export interface StorySave {
  done: 'kal' | 'istifa' | null;
}

/** Kaydın takvim kısmı (SaveData'nın alt kümesi; saf testte düz nesne yeter). */
export interface CalHost extends Cal {
  cal: ParkedCal;
  story: StorySave;
  finale?: string;
}

export const emptyCal = (of: CalScope = 'story'): ParkedCal => ({
  of,
  day: 0,
  tries: 0,
  next: null,
  lastTwist: null,
});
export const emptyStory = (): StorySave => ({ done: null });

/**
 * Üst düzey alanlar (`sv.day`, `sv.tries`, `sv.next`, `sv.lastTwist`) her zaman **oynanan** takvimdir: bugünkü
 * okuyucuların hepsi (`Save.dayIdx()`, `weekNo()`, sabah planı, ara sahne, twist, `applyDayEnd`) dokunulmadan doğru
 * kapsamı görür. Öteki takvim `sv.cal`'da park eder. Ana menüde ve kayıt açılışında kapsam Survivor (değişmez).
 */
export const scopeOf = (sv: Pick<CalHost, 'cal'>): CalScope =>
  sv.cal?.of === 'survivor' ? 'story' : 'survivor';

/** Kapsamı değiştir (yerinde; aynıysa dokunmaz). Dönen: değişti mi (çağıran yazar). */
export function useScope(sv: CalHost, s: CalScope): boolean {
  const cur = scopeOf(sv);
  if (cur === s) return false;
  const park = sv.cal ?? emptyCal(s),
    out: ParkedCal = { of: cur, day: sv.day, tries: sv.tries, next: sv.next, lastTwist: sv.lastTwist };
  sv.day = park.day;
  sv.tries = park.tries;
  sv.next = park.next;
  sv.lastTwist = park.lastTwist;
  sv.cal = out;
  return true;
}

/** Bir kapsamın takvimi (oynanan ise kaydın kendisi, değilse park eden): okunur ve yerinde yazılabilir. */
export const calOf = (sv: CalHost, s: CalScope): Cal => (scopeOf(sv) === s ? sv : sv.cal);

/** Oynanan kapsamda final görüldü mü: Hikâye'de `story.done`, Survivor'da `finale`. */
export const finaleSeen = (sv: Pick<CalHost, 'cal' | 'story' | 'finale'>): boolean =>
  scopeOf(sv) === 'story' ? !!sv.story?.done : !!sv.finale;
