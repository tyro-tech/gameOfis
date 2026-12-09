import type { CutPanel, PersonaId } from '../data';
import type { DailyPlan } from './daily';
import { MODES, paceFor, type ModeId, type Pace } from './mode';

/**
 * Run girişi (ADR 0016 §2): mesai tek, değişmez bir `RunConfig` alır. Saf: Phaser yok, `Save` yok (bağlam `ctx`).
 * Bugünkü sahne verisi (`{ persona, quick, tutorial, ride, ot, daily, … }`, testler ve denge botu hâlâ bunu yollar)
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
  readonly pace: Pace;
  readonly seed: number;
  /** başlangıçtaki kayıt günü (Vaka'da planın günü) */
  readonly day: number;
  /** merkezde seçilen çay (ADR 0019; Hikâye gelene kadar null) */
  readonly tea: string | null;
  /** R21 Günün Vakası planı (yalnız `daily`) */
  readonly daily: Readonly<DailyPlan> | null;
  /** her günkü kısa yolculuk (yalnız `tutorial`): araç türü ve bitince oynanacak paneller */
  readonly ride: Readonly<{ sc: string; after: readonly CutPanel[] }> | null;
  readonly debug: Readonly<RunDebug>;
}

/** Bugünkü sahne verisi (adaptör girdisi). */
export interface LegacyRunData {
  persona?: PersonaId;
  seed?: number;
  manual?: boolean;
  quick?: boolean;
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
}

/** Adaptörün okuduğu oturum bağlamı (sahne doldurur): oyuncunun tempo ayarı, URL tohumu, kayıt günü, çay. */
export interface RunCtx {
  pace: Pace;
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
 * tempo `quick ?? ayar` (Vaka hep kısa), tohum Vaka'da plandan, yoksa `seed ?? ?seed=`; Vaka personası plandan.
 */
export function toRunConfig(d: LegacyRunData | RunConfig | undefined, ctx: RunCtx): RunConfig {
  if (isRunConfig(d)) return d;
  const x = d ?? {},
    lm = legacyMode(x),
    mode: ModeId = lm === 'survivor' && ctx.story ? 'story' : lm,
    daily = mode === 'daily' ? (x.daily ?? null) : null,
    pref: Pace = x.quick === undefined ? ctx.pace : x.quick ? 'quick' : 'full';
  return makeRunConfig({
    mode,
    persona: daily ? daily.persona : (x.persona ?? 'pinar'),
    pace: paceFor(mode, pref),
    seed: daily ? daily.seed : (x.seed ?? ctx.seed()),
    day: daily ? daily.day : ctx.day,
    tea: ctx.tea,
    daily,
    ride: mode === 'tutorial' && x.ride ? { sc: x.ride, after: x.after ?? [] } : null,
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
