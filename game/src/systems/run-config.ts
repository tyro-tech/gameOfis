import type { CutPanel, PersonaId } from '../data';
import type { DailyPlan } from './daily';
import { MODES, type ModeId } from './mode';

/**
 * Run girişi (ADR 0016 §2): mesai tek, değişmez bir `RunConfig` alır. Saf: Phaser yok, `Save` yok (bağlam `ctx`).
 * Bugünkü sahne verisi (`{ persona, tutorial, ride, ot, daily, … }`, testler ve denge botu hâlâ bunu yollar)
 * `toRunConfig` adaptörüyle çevrilir; `GameScene.init` her ikisini kabul eder. Test kancaları `debug` altında.
 */
export interface RunDebug {
  /** dışarıdan `step()` (headless test, denge botu) */
  manual: boolean;
  /** gündem / lanet id'si (öncelik: config > ?agenda=&curse= > kayıt; systems/agenda.ts resolveDay) */
  agenda?: string | null;
  curse?: string | null;
  /** ulti çubuğu dolu başlar (`?ulti=full` ile aynı) */
  ultiFull: boolean;
  /** Faz 2 boss gündem maddeleri (boss tipi → madde id; seçimi ezer) */
  bmod: Record<string, string> | null;
  /** playtest kaydı test modunda da açık (systems/playtest-fx.ts) */
  ptlog: boolean;
}

export interface RunConfig {
  readonly mode: ModeId;
  readonly persona: PersonaId;
  readonly seed: number;
  /** başlangıçtaki kayıt günü (Vaka'da planın günü) */
  readonly day: number;
  /** merkezde seçilen çay (ADR 0019; Hikâye gelene kadar null) */
  readonly tea: string | null;
  /** R21 Günün Vakası planı (yalnız `daily`) */
  readonly daily: Readonly<DailyPlan> | null;
  /** her günkü kısa yolculuk (yalnız `tutorial`): araç türü ve bitince oynanacak paneller */
  readonly ride: Readonly<{ sc: string; after: readonly CutPanel[] }> | null;
  /**
   * Survivor Mülakat Günü (ADR 0022): takvimsiz tek gün, 7,5 dk, saat senaryosu (`systems/interview.ts`). Yalnız
   * `survivor`; yoksa false (eski takvimli gün, Hikâye ve testlerin bugünkü yolu).
   */
  readonly iv?: boolean;
  /** yarıda bırakılan Mülakat run'ını kayıttaki anlık görüntüden sürdür (`systems/run-snap.ts`); yalnız `iv` ile */
  readonly resume?: boolean;
  readonly debug: Readonly<RunDebug>;
}

/** Bugünkü sahne verisi (adaptör girdisi). */
export interface LegacyRunData {
  persona?: PersonaId;
  seed?: number;
  manual?: boolean;
  tutorial?: boolean;
  ride?: string;
  after?: CutPanel[];
  agenda?: string | null;
  curse?: string | null;
  ultiFull?: boolean;
  ot?: 'title' | 'stay';
  bmod?: Record<string, string>;
  daily?: DailyPlan;
  ptlog?: boolean;
  /** Survivor Mülakat Günü (ADR 0022) */
  iv?: boolean;
  /** devam et (`systems/run-snap.ts`) */
  resume?: boolean;
}

/** Adaptörün okuduğu oturum bağlamı (sahne doldurur): URL tohumu, kayıt günü, çay. (F6B: tempo yok; eski `quick` yok sayılır.) */
export interface RunCtx {
  seed: () => number;
  day: number;
  tea: string | null;
  /** F5A: oturumda Hikâye seçildi; gün mesaisi (Survivor) Hikâye modunda oynar (yalnız mod menüsü açıkken gelir) */
  story?: boolean;
}

export const isRunConfig = (d: unknown): d is RunConfig =>
  !!d && typeof (d as RunConfig).mode === 'string' && (d as RunConfig).mode in MODES;

/** Modu sahne verisinden çıkar (bugünkü öncelik: eğitim/yolculuk > Fazla Mesai > Vaka > gün). */
export function legacyMode(d: LegacyRunData): ModeId {
  if (d.tutorial || d.ride) return 'tutorial';
  if (d.ot) return 'overtime';
  if (d.daily) return 'daily';
  return 'survivor';
}

const freeze = <T extends object>(o: T): Readonly<T> => Object.freeze(o);

/**
 * Sahne verisi → `RunConfig` (zaten config ise olduğu gibi). Bugünkü `GameScene.init` kurallarıyla birebir:
 * tohum Vaka'da plandan, yoksa `seed ?? ?seed=`; Vaka personası plandan.
 */
export function toRunConfig(d: LegacyRunData | RunConfig | undefined, ctx: RunCtx): RunConfig {
  if (isRunConfig(d)) return d;
  const x = d ?? {},
    lm = legacyMode(x),
    mode: ModeId = lm === 'survivor' && ctx.story ? 'story' : lm,
    daily = mode === 'daily' ? (x.daily ?? null) : null;
  return makeRunConfig({
    mode,
    persona: daily ? daily.persona : (x.persona ?? 'pinar'),
    seed: daily ? daily.seed : (x.seed ?? ctx.seed()),
    day: daily ? daily.day : ctx.day,
    tea: ctx.tea,
    daily,
    ride: mode === 'tutorial' && x.ride ? { sc: x.ride, after: x.after ?? [] } : null,
    iv: mode === 'survivor' && !!x.iv,
    resume: mode === 'survivor' && !!x.iv && !!x.resume, // iv ile aynı koşul (Mülakat yalnız Survivor)
    debug: {
      manual: !!x.manual,
      agenda: x.agenda,
      curse: x.curse,
      ultiFull: !!x.ultiFull,
      bmod: x.bmod ?? null,
      ptlog: !!x.ptlog,
    },
  });
}

/** Değişmez config kur (üst düzey + debug + ride dondurulur; Vaka planı ve paneller veri, olduğu gibi). */
export function makeRunConfig(c: RunConfig): RunConfig {
  return freeze({
    ...c,
    ride: c.ride ? freeze({ ...c.ride }) : null,
    debug: freeze({ ...c.debug }),
  });
}
