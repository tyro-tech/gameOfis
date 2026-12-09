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
 * VS girişi (vizyon §7 [ONAYLI], ADR 0018 §6; kart F2A, dövüş oyunu sahnesi F5M). Zaman çizelgesi (ms, kartın kendi
 * saatiyle), sıra: zemin + şimşek kesiti soldan sağa çakar (`boltAt`, `boltMs`) · BOSS sağ üstten büyük ölçekten oturur
 * (`bossAt`), hareketini yapar ve ad plakası çarpar (`bossPose`) · boss lafı balonda çarpar (`sayAt`) · KAHRAMAN sol
 * alttan girer (`heroAt`), hareketi + plakası · kahramanın karşı lafı (`replyAt`) · VS damgası şimşeğin üstüne çakar
 * (`stampAt`, halka dalgası) · `holdMs`'de çıkış (`outMs`).
 *
 * Okuma normu F2A ile aynı (speech `READ`): boss sözü `readTime(line, true)` okunur; cevap, sözün okuma süresinin
 * `READ.answer` payında gelir ve `readTime(reply)` okunur; tavan `INTRO_REPLY_MAX`. Kahraman cevabından `heroLead` önce
 * girer (boss lafının daktilosu bitmeden değil: en erken `sayAt + heroMin`). Kısa sürüm (aynı boss'la `shortAfter`
 * karşılaşmadan sonra, `vsShort`; sayaç mod başına, F5O): çıkış dahil ≤ 1,2 sn, boss girişi + tek laf (daktilo yok),
 * kahraman alt yarıya sessiz girer (`s.heroAt`, laf ve hareket yok; F5O: alt yarı boş kalmasın), VS damgası yok.
 * `short` 1100: kartın kurulduğu ilk kare (büst dokusu, yazı ölçümü) için 100 ms pay.
 */
export const VS = {
  full: 2500,
  short: 1100,
  shortAfter: 2,
  boltAt: 60,
  boltMs: 150,
  bossAt: 160,
  bossInMs: 300,
  bossPose: 470,
  sayAt: 800,
  heroLead: 620,
  heroMin: 900,
  heroInMs: 300,
  stampAfter: 420,
  outMs: 220,
  /** PC tuşu (Enter/Space) kartı bu andan sonra kapatabilir (bilinçli basış) */
  arm: 900,
  /** dokunuş: VS damgası oturduktan bu kadar sonra (parmak sürüklemeye devam ederken sırayı kesmesin) */
  armAfterStamp: 300,
  s: {
    boltAt: 0,
    bossAt: 0,
    bossInMs: 200,
    bossPose: 200,
    sayAt: 300,
    heroAt: 380,
    heroInMs: 200,
    outMs: 150,
    arm: 400,
  },
} as const;

export interface VsPlan {
  short: boolean;
  /** şimşek kesitinin çakmaya başladığı an (ms) */
  boltAt: number;
  /** boss büstünün girişi, hareketi + ad plakası (ms) */
  bossAt: number;
  bossPose: number;
  /** boss lafı balonu (ms); kısa sürümde tam metin, daktilo yok */
  sayAt: number;
  /** kahraman büstünün girişi (ms); kısa sürümde sessiz giriş (`VS.s.heroAt`, laf ve hareket yok) */
  heroAt: number | null;
  /** kahramanın karşı lafı (ms); laf yoksa 0 */
  replyAt: number;
  /** VS damgası (ms); kısa sürümde null */
  stampAt: number | null;
  /** çıkışın başladığı an (ms); kartın toplam süresi `holdMs + outMs` */
  holdMs: number;
  outMs: number;
  /**
   * dokunuşun kartı kapatabildiği an (ms; kartta başlayan dokunuş kuralı). Tam sürümde VS damgasından sonra
   * (F5O hata: 0,9 sn'de açılan geçiş, sürüklemeye devam eden parmağın yeni dokunuşuyla kartı boss lafından
   * hemen sonra kesiyordu); kısa sürümde ilk 0,4 sn kapalı.
   */
  arm: number;
  /** PC tuşu (Enter/Space) geçişinin açıldığı an (ms) */
  keyArm: number;
  /** iki laf 2,5 sn hedefe sığdı mı (sığmadıysa READ normuyla uzadı) */
  fits: boolean;
}

/**
 * Karşılaşma sayacının anahtarı (F5O): sayaç mod başına (`story:can`, `survivor:can`). Survivor'da iki kez görülen
 * boss Hikâye'de ilk kez görüldüğünde yine tam VS girişi alır. Mod yoksa `survivor`.
 */
export function bossMetKey(mode: string | null | undefined, type: string) {
  return `${mode || 'survivor'}:${type}`;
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
      boltAt: k.boltAt,
      bossAt: k.bossAt,
      bossPose: k.bossPose,
      sayAt: k.sayAt,
      heroAt: k.heroAt,
      replyAt: 0,
      stampAt: null,
      holdMs: VS.short - k.outMs,
      outMs: k.outMs,
      arm: k.arm,
      keyArm: k.arm,
      fits: true,
    };
  }
  const l = line.trim(),
    r = reply.trim(),
    lineRead = l ? readTime(l, true) : 0,
    lineEnd = VS.sayAt + Math.round(lineRead * 1000),
    // cevap (ya da cevapsız kartta kahramanın girişi) boss sözünün READ.answer payında
    answerAt = VS.sayAt + Math.round(READ.answer * lineRead * 1000),
    replyAt = r ? answerAt : 0,
    heroAt = Math.max(VS.sayAt + VS.heroMin, (r ? replyAt : answerAt) - VS.heroLead),
    stampAt = (r ? replyAt : heroAt + VS.heroInMs) + VS.stampAfter,
    end = r ? replyAt + Math.round(readTime(r) * 1000) : lineEnd,
    need = Math.max(lineEnd, end, stampAt + 500),
    target = VS.full - VS.outMs;
  return {
    short: false,
    boltAt: VS.boltAt,
    bossAt: VS.bossAt,
    bossPose: VS.bossPose,
    sayAt: VS.sayAt,
    heroAt,
    replyAt,
    stampAt,
    holdMs: Math.min(INTRO_REPLY_MAX, Math.max(target, need)),
    outMs: VS.outMs,
    arm: stampAt + VS.armAfterStamp,
    keyArm: VS.arm,
    fits: need <= target,
  };
}
