import CLUES_ from '../data/clues.json';
import PERSONA_ from '../data/persona.json';
import { BOOK, LINES, answerOf, runCtx, streamOpt } from './lines/book';
import { scopeOf, type CalHost } from './calendar';
import { dayStamp, pruneAt, tourNo } from './lines/day-log';
import type { LineMemory } from './lines/memory';
import { STREAM } from './lines/memory';
import { eligible, pickLine } from './lines/pick';
import type { Line, PickCtx } from './lines/types';
import { storyAt } from './hub';

/**
 * Çay ocağı Hikâye dilimi (F4B; plan docs/narrative/2026-12-09-story-week1.md, ADR 0017 adım 5, ADR 0019): ocağın
 * satır seçicisi. Murat (`talk`), gelen geçen (`visit`), Bedo (`idle`) `hub` kanalından `pickLine` ile seçilir; bağlam
 * son oynanan gün (`hubLastDay`), Fesih, ilişki, deneme. Satırın cevabı (`then`, Pınar) aynı dokunuşta gelir; etkisi
 * (`fx: hint`) sahnede `applyLineFx`. Satır hafızası tek (`LINES`); `cd` birimi oyun günü (ADR 0021; `now` = gün damgası,
 * `hubNow`), anları kayıtta `lines.at` (aynı günün yeniden denemesinde aynı satır `cd` dolmadan gelmez).
 */

/** Murat yokken tezgâhtaki açık defter (F4E E4): satır konuşmacısı `who: defter`. */
export const DEFTER = 'defter';

/** Girişte kendiliğinden söylenen bant (F4A §1: ilk kez, ölüm nedeni). Gün satırları dokununca. */
export const HUB_AUTO_PRI = 5;

/** Ocağın `cd` anı: oynanan takvimin gün damgası (`day-log.ts dayStamp`; Hikâye'de tur × 1000 + gün). */
export const hubNow = (sv: Pick<CalHost, 'cal' | 'day'> & { tour?: unknown }) => {
  const s = scopeOf(sv);
  return dayStamp(s, s === 'story' ? tourNo(sv) : 0, Number.isFinite(sv.day) ? sv.day : 0);
};

export interface HubBase {
  mode?: string;
  persona: string;
  /** son oynanan gün (mutlak) */
  lastDay: number;
  fesih: number;
  rel?: Record<string, number>;
  /** gün damgası (`cd`; `hubNow`) */
  now: number;
}
/** Seçici bağlamı (ADR 0017 §2): ocak günü = son oynanan gün. */
export function hubCtx(b: HubBase, who: string, on: string, run: Partial<PickCtx> = runCtx()): PickCtx {
  const at = storyAt(b.lastDay);
  return {
    ...run,
    ch: 'hub',
    who,
    on,
    ...(b.mode ? { mode: b.mode } : {}),
    persona: b.persona,
    week: at.week,
    day: at.day,
    fesih: b.fesih,
    ...(b.rel ? { rel: b.rel } : {}),
    now: b.now,
  };
}

/**
 * Ocak satırı seç ve hafızaya yaz; `minPri` altındaki satır söylenmez (giriş). Dönen: satır + cevabı (`then`) ya da
 * null (çağıran susar ya da eski havuza döner).
 */
export function hubSay(
  x: PickCtx,
  r: number,
  minPri = -Infinity,
  mem: LineMemory = LINES,
  at: Record<string, number> = mem.dayAt(),
): { line: Line; reply: Line | null } | null {
  const key = STREAM.hub(x.who),
    o = streamOpt('hub'),
    m = { ...mem.mem(key, o), at },
    l = pickLine(BOOK, x, m, r);
  if (!l || (l.pri ?? 0) < minPri) return null;
  mem.note(key, l, o, eligible(BOOK, x, m).length, x.now);
  if (l.cd !== undefined && x.now !== undefined) {
    at[l.id] = x.now;
    pruneAt(at, x.now);
  }
  return { line: l, reply: answerOf(l) ?? null };
}

/** Bu konuşmacının bu bağlamda satırı var mı (hafıza hariç: nesne bütün gün yerinde durur, `once`/`cd` dahil değil). */
export const hubHas = (x: PickCtx) => eligible(BOOK, x, {}).length > 0;

/** Pano kartı metni (Pınar'ın notu); onaysızsa null (pano yalnız kart sayısı gösterir). */
const CLUES = CLUES_ as { approved: boolean; text: Record<string, string> };
export const clueText = (id: string, c = CLUES): string | null => (c.approved ? (c.text[id] ?? null) : null);

/** Konuşmacının kısa adı (persona.json `name` "Ad · tanım"; Murat Bey, Bedo). */
const PERSONA = PERSONA_ as Record<string, { name?: string }>;
export function speakerName(who: string): string {
  if (who === 'murat') return 'Murat Bey';
  if (who === 'bedo') return 'Bedo';
  if (who === DEFTER) return 'Defter';
  return PERSONA[who]?.name?.split(' · ')[0] ?? who;
}
