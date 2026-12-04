/**
 * Boss karşılaşma makinesi (ADR 0018 §1, Faz 0 adım 7). Saf modül: Phaser yok, rastgelelik yok (Vitest
 * `encounter.test.ts`). Bugünkü boss akışının birebir modeli; saldırılar hâlâ `bosses.ts bossAI`'de (veriye taşıma
 * Faz 2'nin işi).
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
import { INTRO_MAX, INTRO_TYPE_AT, READ, introHoldMs, readTime } from './speech';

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

/**
 * Giriş kartı zamanlaması (ADR 0018 §6; Cenk 2026-12-04 "boss girişinde hem boss hem Pınar karşılıklı lafını
 * söylesin, gerekirse süreyi uzat"). Boss sözü `INTRO_TYPE_AT`'ta yazılmaya başlar; kahramanın cevabı, boss
 * balonunun sahadaki okuma süresinin (`readTime(line, true)`) `READ.answer` payı dolunca gelir (D1 cevap normu).
 * Kart en az bugünkü süre (`introHoldMs`: söz + ipucu, 3,8–`INTRO_MAX` sn) ve cevap okunana dek açık kalır; cevap
 * `INTRO_MAX`'a sığmazsa READ normuyla uzar (tavan `INTRO_REPLY_MAX`, her satır `READ.max` ile sınırlı: sonsuz
 * değil). Cevap yoksa bugünkü süre.
 */
export const INTRO_REPLY_MAX =
  INTRO_TYPE_AT + Math.round(READ.answer * (READ.max + READ.boss) * 1000) + READ.max * 1000;

export function introPlan(line: string, reply = '', tip = '') {
  const base = introHoldMs(line, tip),
    r = reply.trim();
  if (!r) return { replyAt: 0, holdMs: base, fits: true };
  const lineRead = line.trim() ? readTime(line, true) : 0,
    replyAt = INTRO_TYPE_AT + Math.round(READ.answer * lineRead * 1000),
    end = replyAt + Math.round(readTime(r) * 1000),
    holdMs = Math.min(INTRO_REPLY_MAX, Math.max(base, end));
  return { replyAt, holdMs, fits: end <= INTRO_MAX };
}

/** Kahraman havuzunda boss giriş türleri: `boss` ve bağlam etiketli `boss@…` (`bossdown` değil). */
export const isBossKind = (k: string) => k === 'boss' || k.startsWith('boss@');

/**
 * Kahramanın az önce seçilen boss repliği (kartta cevap): kahraman geçmişinin başı (`gen.recentOf … 'hero'`) seçimden
 * önce `before`, sonra `after`. Baş değiştiyse ve yeni kimlik bu personanın boss havuzlarındaki bir satırsa metni; yoksa
 * null (satır seçilmedi ya da aynı satır yeniden seçildi: cevap sahada eskisi gibi söylenir). `id` satır kimliği
 * (`gen.lineId`).
 */
export function pickedLine(
  pool: Readonly<Record<string, readonly string[]>> | undefined,
  before: string | undefined,
  after: string | undefined,
  id: (t: string) => string,
): string | null {
  if (!pool || !after || after === before) return null;
  for (const [k, L] of Object.entries(pool)) {
    if (!isBossKind(k)) continue;
    for (const t of L) if (id(t) === after) return t;
  }
  return null;
}
