import type { CalScope } from '../calendar';
import { HIST_CAP } from '../gen';
import { pruneAt, type DayAt, type DayBook } from './day-log';
import type { Line, LineMem } from './types';

/**
 * Tek satır hafızası (ADR 0017 §2; D2). Bugüne kadar üç ayrı tazelik hafızası vardı: kahramanın mesai içi `recent`
 * dizisi (Speech), kayıttaki `hist` katmanları (günler arası; hero, murat, ot, lead…) ve düşman lafının tip başı
 * `sayMem`'i; ayrıca gün içi sahnelerin görüldü listesi (`seenMid`). Hepsi burada: akış (stream) başına en yeni başta
 * satır kimlikleri, kalıcı olanlar kayıtta `lines.hist`, görülenler `lines.seen` (schema 6).
 *
 * Akış anahtarı `kanal:konuşmacı[:tetik[:persona]]` (`streamKey`); politikası (`cap`, `block`, `ban`, `persist`)
 * `data/lines/policy.json streams`. Mesai içi bilgi (bu mesaide kaç satır söylendi, `cd` anları, kalıcı olmayan
 * akışlar) yalnız bellekte; `beginRun` sıfırlar. Saf: kayıt nesnesini çağıran verir (`get`), Phaser yok.
 */
export interface LineSave {
  /** akış → son satır id'leri, en yeni başta */
  hist: Record<string, string[]>;
  /** görülmüş satır id'leri (`once`, `seen`/`notSeen` koşulları) ve sahne işaretleri (`mid:<sahne>`) */
  seen: string[];
  /** Fesih geçmişi (koşul sözlüğü: `tries`, `deathStreak`, `lastDeath`); gün kuralı mesai sonunda `noteShift` yazar */
  fesih?: FesihLog;
  /** Gün Defteri (ADR 0021; `day-log.ts`): takvim başına son 7 oyun günü (schema 11) */
  days?: DayBook;
  /** gün birimli `cd` anları (`seenDay`): takvim → satır id → gün damgası (`day-log.ts dayStamp`), 7 günden eskisi budanır */
  at?: DayAt;
}
export interface FesihLog {
  /** son mesainin Fesih nedeni (düşman/boss tipi); son mesai kazanıldıysa null */
  last: string | null;
  /** aynı nedenle ardışık Fesih (kazanınca 0) */
  streak: number;
  /** bugünkü ardışık Fesih (kazanınca, yani gün ilerleyince 0) */
  today: number;
}
export const emptyLineSave = (): LineSave => ({ hist: {}, seen: [] });

const nat = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
/** Fesih geçmişi (eski/bozuk kayıtta sıfır; NaN korumalı). */
export function fesihOf(L: Partial<LineSave> | null | undefined): FesihLog {
  const f = L?.fesih;
  return {
    last: typeof f?.last === 'string' && f.last ? f.last : null,
    streak: nat(f?.streak),
    today: nat(f?.today),
  };
}
/** Mesai sonucu (gün kuralı; `run-result.ts`): kazanınca seri ve gün sayacı sıfır, Fesih'te neden ve seri. */
export function noteShift(L: LineSave, win: boolean, killer?: string | null) {
  const f = fesihOf(L);
  if (win) L.fesih = { last: null, streak: 0, today: 0 };
  else {
    const k = killer || 'zombie';
    L.fesih = { last: k, streak: f.last === k ? f.streak + 1 : 1, today: f.today + 1 };
  }
}

export interface StreamOpt {
  /** tutulan son satır; yoksa havuz - 1 (en az 1, en çok HIST_CAP) */
  cap?: number;
  /** bu mesaide söylenen son n satır hiç gelmez */
  block?: number;
  /** recent'in ilk n satırı gelmez (en az bir aday kalır); 0–1: havuzun payı */
  ban?: number;
  /** false: kayda yazılmaz, mesai bitince unutulur (varsayılan kalıcı) */
  persist?: boolean;
  /** true: öncelik bantları yok, bütün adaylar eşit (pick.ts LineMem.flat) */
  flat?: boolean;
  /**
   * true: `cd` birimi oyun günü (ADR 0021; hub, cut, bossIntro, seçim sahneleri): anlar kayıtta `lines.at[takvim]`,
   * `now` gün damgası (`day-log.ts dayStamp`). Yoksa anlar mesai içi (saniye; `beginRun` siler).
   */
  day?: boolean;
}

/**
 * Akış anahtarları (`kanal:konuşmacı[:tetik[:persona]]`): tek yer; kayıt göçü (`save-migrate.ts` 5 → 6) eski `hist`
 * katmanlarını bunlara taşır.
 */
export const STREAM = {
  /** kahramanın bütün satırları (QUIP, REPLY, kapanış, cevap) */
  hero: (persona: string) => `bark:${persona}`,
  /** düşman lafı, say.json anahtarı başına (mesai içi) */
  enemy: (key: string) => `bark:enemy:${key}`,
  /** boss tepkisi (mesai içi) */
  react: (boss: string, kind: string) => `bark:boss:${boss}:${kind}`,
  /** Murat'ın muhabbeti (fısıltı, karşılıklı, Serkan'a laf; bütün personalar ortak) */
  murat: 'npc:murat',
  hand: (persona: string) => `npc:murat:hand:${persona}`,
  serkanReply: (persona: string) => `npc:murat:serkanReply:${persona}`,
  ot: (key: string) => `ui:ot:${key}`,
  lead: (boss: string, kind: string) => `bossLead:${boss}:${kind}`,
  intro: (persona: string) => `cut:${persona}:intro`,
  bossIntro: (boss: string) => `bossIntro:${boss}`,
  /** çay ocağı (ADR 0019; F4B): konuşmacı başına (Murat, ziyaretçi, Bedo) */
  hub: (who: string) => `hub:${who}`,
} as const;

/** Varsayılan tutma boyu: havuzun bir eksiği (tek satırlık havuzda 1), en çok HIST_CAP. */
export const poolCap = (n: number) => Math.max(1, Math.min(n - 1, HIST_CAP));

export class LineMemory {
  private tmp = new Map<string, string[]>();
  /** bu mesaide akışa yazılan farklı satır sayısı (listenin başı bu mesainin) */
  private runN = new Map<string, number>();
  private at: Record<string, number> = {};
  private seenSet: Set<string> | null = null;
  private seenSrc: string[] | null = null;

  private get: () => LineSave;
  private scope: () => CalScope;
  /**
   * get: kalıcı kayıt (oyun `Save.lines`; verilmezse kendi bellek içi kaydı: test, araç). scope: oynanan takvim
   * (gün birimli `cd` anları takvim başına; verilmezse Hikâye).
   */
  constructor(get?: () => LineSave, scope?: () => CalScope) {
    const own = emptyLineSave();
    this.get = get ?? (() => own);
    this.scope = scope ?? (() => 'story');
  }

  /** Oynanan takvimin gün birimli `cd` anları (kayıtta; yoksa açılır). */
  dayAt(scope: CalScope = this.scope()): Record<string, number> {
    const L = this.get();
    return ((L.at ??= {})[scope] ??= {});
  }

  /** Yeni mesai: mesai içi bilgiyi unut (kalıcı akışlar kayıtta kalır). */
  beginRun() {
    this.tmp.clear();
    this.runN.clear();
    this.at = {};
  }

  private store(persist: boolean): Record<string, string[]> | Map<string, string[]> {
    return persist ? this.get().hist : this.tmp;
  }
  /** Akışın satırları, en yeni başta. */
  recent(key: string, persist = true): readonly string[] {
    const S = this.store(persist);
    return (S instanceof Map ? S.get(key) : S[key]) ?? [];
  }
  /** Görülmüşler (kayıt değişince yeniden kurulur). */
  seen(): ReadonlySet<string> {
    const src = this.get().seen;
    if (this.seenSrc !== src || this.seenSet === null || this.seenSet.size !== src.length) {
      this.seenSrc = src;
      this.seenSet = new Set(src);
    }
    return this.seenSet;
  }
  markSeen(id: string) {
    const L = this.get().seen;
    if (!L.includes(id)) L.push(id);
  }

  /** Seçicinin hafızası (pick.ts LineMem): yakın geçmiş, yasaklar, önceki mesailer, görülenler, `cd` anları. */
  mem(key: string, o: StreamOpt = {}): LineMem {
    const persist = o.persist !== false,
      L = this.recent(key, persist),
      n = this.runN.get(key) ?? 0,
      m: { -readonly [K in keyof LineMem]: LineMem[K] } = {
        recent: L,
        seen: this.seen(),
        at: o.day ? this.dayAt() : this.at,
      };
    if (o.block) m.block = new Set(L.slice(0, Math.min(n, o.block)));
    if (o.ban) m.ban = o.ban;
    if (o.flat) m.flat = true;
    if (o.block && L.length > n) m.past = new Map(L.slice(n).map((id, i) => [id, i]));
    return m;
  }

  /** Söylendi: akışın başına yaz (aynı satır iki kez yazılmaz), `once` satırı görüldü, `cd` anı. pool: havuz boyu. */
  note(
    key: string,
    l: Pick<Line, 'id' | 'once' | 'cd'>,
    o: StreamOpt = {},
    pool = HIST_CAP + 1,
    now?: number,
  ) {
    const persist = o.persist !== false,
      S = this.store(persist),
      L = [...this.recent(key, persist)],
      n = this.runN.get(key) ?? 0,
      i = L.indexOf(l.id);
    if (i < 0 || i >= n) this.runN.set(key, n + 1);
    if (i >= 0) L.splice(i, 1);
    L.unshift(l.id);
    L.length = Math.min(L.length, o.cap ?? poolCap(pool));
    if (S instanceof Map) S.set(key, L);
    else S[key] = L;
    if (l.once) this.markSeen(l.id);
    if (l.cd !== undefined && now !== undefined) {
      if (!o.day) this.at[l.id] = now;
      else {
        const at = this.dayAt();
        at[l.id] = now;
        pruneAt(at, now);
      }
    }
  }
}
