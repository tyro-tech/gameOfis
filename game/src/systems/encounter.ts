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
 * - `clockHold` trait'i (Kilitçioğlu) girişte saat kilidini (`m55`) alır, karşılaşma bitince bırakır.
 * - Boss lider (`lead`, BL1): lider olunca kilit (`lead`) + maiyet; süre dolunca öfke (`rage`), öfkeden `release` sn
 *   sonra kilit kalkar (boss öfkeli dövüşür). Lider boss devrilirse kilit, lider çekirdeği bitirince (`resume`) kalkar:
 *   eski davranışta olduğu gibi bir sonraki lider adımında (aynı tohum aynı sonuç).
 *
 * Süre çekirdeği `boss-lead.ts LeadClock` (run → rage → free); makine onu adımlar ve olaylarını niyete çevirir.
 */
import { LeadClock } from './boss-lead';
import type { LockSrc } from './clock-lock';
import { plain } from './markup';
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

/** Kapalı trait listesi (ADR 0018 §3). Bugün yalnız saati tutan Kilitçioğlu. */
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
 * Laf sırası (F6P, Cenk 2026-12-10: "boss sözünü söyledikten hemen sonra pınar da çıkmalı"): boss lafı bitince
 * (`sayEnd` = daktilo bitti; çok kısa lafta balon en az `sayMin` açık) sıra `heroGap` ms içinde kahramana geçer, balonu
 * `replyAfter` ms sonra çarpar ve yazılmaya başlar. Kahraman o ana dek sahnededir: boss lafının `heroShare` payında
 * girer, dinler (Cenk 2026-12-22). Eskiden cevap boss sözünün okuma süresinin
 * `READ.answer` payını bekliyordu (Hayro Şef × Pınar: daktilo 1360 ms'de bitiyor, Pınar 2730 ms'de giriyordu).
 * Okuma normu korunur: iki balon kart kapanana dek ekranda; kart boss sözünün `readTime(line, true)` okunmasını,
 * cevap TAM YAZILDIKTAN sonra da `readTime(reply)` kadar (`replyRead`) bekler, her laf tam yazılı en az `lineMin`;
 * tavan `INTRO_REPLY_MAX`.
 *
 * Geçiş (T30, Cenk 2026-12-19: "pc de entere basınca yada telefonda geç diyebilmeliyim"): kart açıldıktan
 * `skipLock` ms sonra PC'de Enter/Space/Esc, telefonda kartta başlayan dokunuş kartı (ve boss ağır çekimini) erkenden
 * bitirir; kilit kazara geçişe karşı. Eski F6V/F5O kuralı (geçiş cevap okununca / VS damgasından sonra açılır) bununla
 * kalktı; süre kendiliğinden kapatırken okuma normu (`replyRead`) aynı.
 *
 * Kısa sürüm (aynı boss'la `shortAfter` karşılaşmadan sonra, `vsShort`; sayaç mod başına, F5O): boss girişi + tek laf
 * (daktilo yok), kahraman alt yarıya girer (`s.heroAt`, hareket yok; F5O: alt yarı boş kalmasın), VS damgası yok.
 * Cevapsız çıkış dahil ≤ 1,2 sn (`short` 1100: kartın kurulduğu ilk kare için 100 ms pay). F6V: kahraman girip
 * sessiz kalınca söz kesilmiş görünüyordu (cevap ne kartta ne sahada); cevap varsa kahraman yerine oturunca
 * (`s.replyAfter`) tam metinle söyler, kart cevap okunana dek (`replyRead`) açık.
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
  /** daktilo: lafın yazılmaya başladığı an balondan bu kadar sonra; satır bütçesi (ms) ve harf başı sınırlar */
  typeLead: 40,
  sayTypeMs: 520,
  replyTypeMs: 460,
  typeMin: 12,
  typeMax: 26,
  /** boss balonu, kahraman girmeden önce en az bu kadar tek başına ekranda (ms; çok kısa lafta da okunsun) */
  sayMin: 700,
  /** her laf kart kapanmadan en az bu kadar tam yazılı ekranda (ms; READ normu zaten daha uzun, alt sınır) */
  lineMin: 1200,
  /**
   * kahraman boss lafının bu payında girer ve söz bitene dek dinler (Cenk 2026-12-22: "cutscenelerdeki bosslara
   * davranışı"); lafı ve hareketi eski yerinde: boss lafı bitince (`heroGap` ms sonra) sıra onda, toplam süre aynı
   */
  heroShare: 0.37,
  /** boss lafı bitti → sıra kahramanda (ms; ≤ 250, F6P) */
  heroGap: 100,
  /** sıra kahramana geçti → karşı laf balonu (ms) */
  replyAfter: 200,
  heroInMs: 300,
  stampAfter: 420,
  outMs: 220,
  /** T30: geçiş kilidi (ms, kartın kendi saatiyle): bu andan sonra tuş ya da kartta başlayan dokunuş kartı geçer */
  skipLock: 400,
  s: {
    boltAt: 0,
    bossAt: 0,
    bossInMs: 200,
    bossPose: 200,
    sayAt: 300,
    heroAt: 380,
    heroInMs: 200,
    /** kahraman girişi → cevap balonu (tam metin; büst yerine oturdu) */
    replyAfter: 200,
    outMs: 150,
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
  /** boss lafı bitti (ms): daktilo bitti (balon en az `sayMin` açık); sıra bundan `heroGap` sonra kahramanda */
  sayEnd: number;
  /** kahramanın girişi (ms), boss konuşurken (`VS.heroShare`); kısa sürümde sessiz giriş (`VS.s.heroAt`, laf ve hareket yok) */
  heroAt: number | null;
  /** kahramanın imza hareketinin başı (ms): boss sözünü bitirdikten sonra; kısa sürümde yerine oturunca */
  moveAt: number;
  /** kahramanın karşı lafı (ms); laf yoksa 0 */
  replyAt: number;
  /**
   * kahramanın cevabı tam yazıldı ve kendi okuma süresi (`readTime(reply)`, en az `lineMin`) geçti (ms); laf yoksa 0.
   * Kart bundan önce kapanmaz: süre, dokunuş ve tuş (F6V).
   */
  replyRead: number;
  /** VS damgası (ms); kısa sürümde null */
  stampAt: number | null;
  /** çıkışın başladığı an (ms); kartın toplam süresi `holdMs + outMs` */
  holdMs: number;
  outMs: number;
  /** dokunuşun kartı geçebildiği an (ms; kartta başlayan dokunuş kuralı, D1): `VS.skipLock` (T30) */
  arm: number;
  /** PC tuşu (Enter/Space/Esc) geçişinin açıldığı an (ms): `VS.skipLock` (T30) */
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

/** Karşılaşmayı say (saf; `count` kapalıysa yalnız oku). Döner: bundan ÖNCEKİ karşılaşma sayısı. */
export function meetBoss(
  sv: { bossMet?: Record<string, number> },
  mode: string | null | undefined,
  type: string,
  count = true,
) {
  const met = (sv.bossMet ??= {}),
    key = bossMetKey(mode, type),
    n = met[key] ?? 0;
  if (count) met[key] = n + 1;
  return n;
}

/** Aynı boss'la daha önce `met` kez karşılaşıldıysa kısa sürüm mü (bozuk sayı → tam sürüm). */
export function vsShort(met: number) {
  return Number.isFinite(met) && met >= VS.shortAfter;
}

/** Daktilonun harf başı süresi (ms): satır `budget` ms'de yazılır, harf başı `typeMin`–`typeMax` arası. */
export function vsTypePer(chars: number, budget: number = VS.sayTypeMs) {
  return Math.max(VS.typeMin, Math.min(VS.typeMax, budget / Math.max(1, chars)));
}

/** Lafın tamamen yazılma süresi (ms; vurgu işaretleri sayılmaz), balondan sonraki `typeLead` dahil. */
export function vsTypeMs(text: string, budget: number = VS.sayTypeMs) {
  const n = [...plain(text)].length;
  return n ? VS.typeLead + Math.ceil(n * vsTypePer(n, budget)) : 0;
}

/** Cevap tam yazıldıktan sonra ekranda kalacağı süre (ms): READ normu, en az `lineMin`. */
function readMs(reply: string) {
  return Math.max(Math.round(readTime(reply) * 1000), VS.lineMin);
}

export function vsPlan(line: string, reply = '', short = false): VsPlan {
  if (short) {
    const k = VS.s,
      r = reply.trim(),
      replyAt = r ? k.heroAt + k.replyAfter : 0,
      // kısa sürümde daktilo yok: balon tam metinle çarpar
      replyRead = r ? replyAt + readMs(r) : 0,
      holdMs = Math.min(INTRO_REPLY_MAX, Math.max(VS.short - k.outMs, replyRead));
    return {
      short: true,
      boltAt: k.boltAt,
      bossAt: k.bossAt,
      bossPose: k.bossPose,
      sayAt: k.sayAt,
      sayEnd: k.sayAt,
      heroAt: k.heroAt,
      moveAt: k.heroAt + k.heroInMs,
      replyAt,
      replyRead,
      stampAt: null,
      holdMs,
      outMs: k.outMs,
      arm: VS.skipLock,
      keyArm: VS.skipLock,
      fits: !r,
    };
  }
  const l = line.trim(),
    r = reply.trim(),
    lineEnd = l
      ? VS.sayAt + Math.max(Math.round(readTime(l, true) * 1000), vsTypeMs(l) + VS.lineMin)
      : VS.sayAt,
    // boss lafı bitti: daktilo bitti (balon en az `sayMin` açık); F6P: kahraman hemen ardından
    sayEnd = VS.sayAt + (l ? Math.max(vsTypeMs(l), VS.sayMin) : 0),
    turn = sayEnd + VS.heroGap,
    // kahraman boss konuşurken girer, dinler; sıra ona boss sözünü bitirince geçer. Laf yoksa hemen sırası
    heroAt = l ? Math.round(VS.sayAt + (sayEnd - VS.sayAt) * VS.heroShare) : turn,
    moveAt = turn + VS.heroInMs,
    replyAt = r ? turn + VS.replyAfter : 0,
    stampAt = (r ? replyAt : moveAt) + VS.stampAfter,
    // cevap tam yazıldıktan SONRA kendi okuma normuyla (≥ `lineMin`) ekranda (F6V)
    replyRead = r ? replyAt + vsTypeMs(r, VS.replyTypeMs) + readMs(r) : 0,
    need = Math.max(lineEnd, replyRead, stampAt + 500),
    target = VS.full - VS.outMs;
  return {
    short: false,
    boltAt: VS.boltAt,
    bossAt: VS.bossAt,
    bossPose: VS.bossPose,
    sayAt: VS.sayAt,
    sayEnd,
    heroAt,
    moveAt,
    replyAt,
    replyRead,
    stampAt,
    holdMs: Math.min(INTRO_REPLY_MAX, Math.max(target, need)),
    outMs: VS.outMs,
    arm: VS.skipLock,
    keyArm: VS.skipLock,
    fits: need <= target,
  };
}
