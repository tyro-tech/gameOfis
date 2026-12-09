/**
 * Boss karşılaşma makinesi (ADR 0018 §1, Faz 0 adım 7). Saf modül: Phaser yok, rastgelelik yok (Vitest
 * `encounter.test.ts`). Saldırılar veride, tek yürütücü `bosses.ts runAttacks` (F2B); boss lider de bir saldırı
 * (`retinue`, F2C): ateşlenince `boss-lead-fx.ts leadBegin` → `leadStart`.
 *
 *   intro → lock → retinue → fight → rage → (reward | leave) → resume → done
 *
 * Makine karar verir, niyet (`EncIntent`) döndürür; sahne uygular (`bosses.ts spawnBoss` girişi, `GameScene.kill`
 * ödülü, `boss-lead-fx.ts` maiyet/öfke/serbest kalma). Kapalı aşama atlanır:
 * - Boss lider bayrağı kapalıyken (`lead()` hiç çağrılmaz) `lock/retinue/rage` yok: intro → fight → reward|leave →
 *   resume (bugünkü oyun).
 * - `clockHold` trait'i (Son Dakika Müdürü) girişte saat kilidini (`m55`) alır, karşılaşma bitince bırakır.
 * - Boss lider (`lead`, BL1): lider olunca kilit (`lead`) + maiyet; süre dolunca öfke (`rage`), öfkeden `release` sn
 *   sonra kilit kalkar (boss öfkeli dövüşür). Lider boss devrilirse kilit, lider çekirdeği bitirince (`resume`) kalkar:
 *   eski davranışta olduğu gibi bir sonraki lider adımında (aynı tohum aynı sonuç).
 *
 * Süre çekirdeği `boss-lead.ts LeadClock` (run → rage → free); makine onu adımlar ve olaylarını niyete çevirir.
 */
import { LeadClock } from './boss-lead';
import type { LockSrc } from './clock-lock';
import { INTRO_TYPE_AT, READ, readTime } from './speech';

export type EncPhase =
  'intro' | 'lock' | 'retinue' | 'fight' | 'rage' | 'reward' | 'leave' | 'resume' | 'done';

export type EncIntent =
  | { k: 'intro' }
  | { k: 'lock'; src: LockSrc }
  | { k: 'retinue' }
  | { k: 'rage' }
  | { k: 'unlock'; src: LockSrc }
  | { k: 'reward' }
  | { k: 'leave' };

/** Kapalı trait listesi (ADR 0018 §3). Bugün yalnız saati tutan Son Dakika Müdürü. */
export type Trait = 'clockHold';
export const TRAITS: Readonly<Record<string, readonly Trait[]>> = { m55: ['clockHold'] };

/** Boss lider ayarı (`boss-lead.ts leadTune`): süre, serbest kalma, süreli mi */
export interface LeadTuneIn {
  T: number;
  release: number;
  timed: boolean;
}

const ENDED: ReadonlySet<EncPhase> = new Set(['reward', 'leave', 'resume', 'done']);

export class Encounter {
  phase: EncPhase = 'intro';
  /** geçilen aşamalar (test, rapor) */
  readonly trail: EncPhase[] = ['intro'];
  /** bu karşılaşmanın tuttuğu saat kilitleri (sahne her adım `clock-lock`'a yansıtır) */
  readonly holds = new Set<LockSrc>();
  /** boss lider süre çekirdeği (lider değilken null) */
  lead: LeadClock | null = null;
  private begun = false;

  constructor(
    readonly type: string,
    readonly traits: readonly Trait[] = TRAITS[type] ?? [],
  ) {}

  /** Karşılaşma bitti mi (ödül / çekilme ya da sonrası) */
  get ended() {
    return ENDED.has(this.phase);
  }

  private go(p: EncPhase) {
    this.phase = p;
    this.trail.push(p);
  }
  private lock(src: LockSrc): EncIntent {
    this.holds.add(src);
    return { k: 'lock', src };
  }
  private unlock(src: LockSrc): EncIntent[] {
    if (!this.holds.delete(src)) return [];
    return [{ k: 'unlock', src }];
  }

  /** Boss sahaya girdi: giriş (kart + ağır çekim); `clockHold` saat kilidini alır; dövüş başlar. Bir kez. */
  begin(): EncIntent[] {
    if (this.begun || this.phase !== 'intro') return [];
    this.begun = true;
    const out: EncIntent[] = [{ k: 'intro' }];
    if (this.traits.includes('clockHold')) {
      this.go('lock');
      out.push(this.lock('m55'));
    }
    this.go('fight');
    return out;
  }

  /**
   * Boss lider oldu (BL1; bayrak kapalıyken hiç çağrılmaz): saat kilidi + maiyet ayrımı, sonra dövüş (süreli ya da
   * süresiz). Bitmiş ya da zaten lider karşılaşmada boş.
   */
  leadStart(t: LeadTuneIn): EncIntent[] {
    if (this.lead || this.ended) return [];
    if (!this.begun) this.begun = true; // sahneye `spawnBoss` dışından gelen boss (giriş kartı yok)
    this.lead = new LeadClock(t.T, t.release, t.timed);
    this.go('lock');
    const out: EncIntent[] = [this.lock('lead')];
    this.go('retinue');
    out.push({ k: 'retinue' });
    this.go('fight');
    return out;
  }

  /** Lider süresi (gerçek dt; terfi kartında adım yok → sayaç durur): süre dolunca öfke, `release` sonra kilit kalkar. */
  step(dt: number): EncIntent[] {
    if (!this.lead || this.ended) return [];
    const ev = this.lead.step(dt);
    if (ev === 'rage') {
      this.go('rage');
      return [{ k: 'rage' }];
    }
    if (ev === 'free') return this.unlock('lead');
    return [];
  }

  /**
   * Boss sahadan çıktı: `reward` (devrildi) ya da `leave` (ödülsüz çekildi: süre, gündem, sonraki toplantı). Trait
   * kilidi hemen kalkar; lider kilidi lider çekirdeği bitirince (`resume`). Bir kez.
   */
  end(kind: 'reward' | 'leave'): EncIntent[] {
    if (this.ended) return [];
    this.go(kind);
    const out: EncIntent[] = [{ k: kind }, ...this.unlock('m55')];
    if (!this.holds.has('lead')) this.finish();
    return out;
  }

  /** Lider çekirdeği bitti (lider boss sahada yok ya da serbest kaldı): lider kilidi kalkar; bittiyse `resume`. */
  resume(): EncIntent[] {
    const out = this.unlock('lead');
    if (this.phase === 'reward' || this.phase === 'leave') this.finish();
    return out;
  }

  private finish() {
    this.go('resume');
    this.go('done');
  }
}

/** Giriş kartının tavanı (ms): iki uzun laf READ normuyla (her satır `READ.max`), sonlu. */
export const INTRO_REPLY_MAX =
  INTRO_TYPE_AT + Math.round(READ.answer * (READ.max + READ.boss) * 1000) + READ.max * 1000;

/**
 * VS girişi (vizyon §7 [ONAYLI], ADR 0018 §6; kart F2A). Zaman çizelgesi (ms, kartın kendi saatiyle):
 * 0–`inMs` yarılar kayarak girer · `bustAt`–`stampAt` büstler kendi kenarından · `stampAt` VS damgası (1,4 → 1, hafif
 * sarsıntı; parlama ve hit-stop yok) · `sayAt` boss sözü · cevap (`replyAt`) · `holdMs`'de çıkış (`outMs`).
 *
 * Tam sürüm hedefi `full` (2,5 sn, çıkış dahil). İki laf okunmuyorsa D1 okuma normuyla (speech `READ`) uzar: boss sözü
 * `readTime(line, true)` okunur; cevap, sözün okuma süresinin `READ.answer` payında gelir ve `readTime(reply)` okunur.
 * Tavan `INTRO_REPLY_MAX` (sonsuz değil). Kısa sürüm (aynı boss'la `shortAfter` karşılaşmadan sonra, `vsShort`):
 * çıkış dahil ≤ 1 sn, yalnız boss satırı, daktilo yok. `short` 900: kartın kurulduğu ilk kare (büst dokusu, yazı
 * ölçümü) ve kare aralığı için 100 ms pay; tarayıcıda ölçülen kapanış ~1,0 sn.
 */
export const VS = {
  full: 2500,
  short: 900,
  shortAfter: 2,
  inMs: 250,
  bustAt: 250,
  stampAt: 600,
  sayAt: 800,
  outMs: 220,
  arm: 900,
  s: { inMs: 150, bustAt: 100, stampAt: 300, sayAt: 250, outMs: 150, arm: 250 },
} as const;

export interface VsPlan {
  short: boolean;
  /** boss sözü balonu (ms); kısa sürümde tam metin, daktilo yok */
  sayAt: number;
  /** kahramanın cevabı (ms); cevap yoksa 0 */
  replyAt: number;
  /** çıkışın başladığı an (ms); kartın toplam süresi `holdMs + outMs` */
  holdMs: number;
  outMs: number;
  /** dokunuşun kartı kapatabildiği an (ms; kartta başlayan dokunuş kuralı) */
  arm: number;
  /** iki laf 2,5 sn hedefe sığdı mı (sığmadıysa READ normuyla uzadı) */
  fits: boolean;
}

/** Aynı boss'la daha önce `met` kez karşılaşıldıysa kısa sürüm mü (bozuk sayı → tam sürüm). */
export function vsShort(met: number) {
  return Number.isFinite(met) && met >= VS.shortAfter;
}

export function vsPlan(line: string, reply = '', short = false): VsPlan {
  if (short) {
    const k = VS.s;
    return {
      short: true,
      sayAt: k.sayAt,
      replyAt: 0,
      holdMs: VS.short - k.outMs,
      outMs: k.outMs,
      arm: k.arm,
      fits: true,
    };
  }
  const l = line.trim(),
    r = reply.trim(),
    lineRead = l ? readTime(l, true) : 0,
    lineEnd = VS.sayAt + Math.round(lineRead * 1000),
    replyAt = r ? VS.sayAt + Math.round(READ.answer * lineRead * 1000) : 0,
    end = r ? replyAt + Math.round(readTime(r) * 1000) : lineEnd,
    need = Math.max(lineEnd, end),
    target = VS.full - VS.outMs;
  return {
    short: false,
    sayAt: VS.sayAt,
    replyAt,
    holdMs: Math.min(INTRO_REPLY_MAX, Math.max(target, need)),
    outMs: VS.outMs,
    arm: VS.arm,
    fits: need <= target,
  };
}
