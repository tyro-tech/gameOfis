// Oyun verisi prototipten (tools/export-from-prototype.mjs) JSON olarak çıkarılır.
// Tasarımcı/yazar metinleri JSON'da düzenleyebilir; kod sadece tipleri bilir.
import PERSONA_ from './persona.json';
import ROSTER_ from './roster.json';
import OPENING_ from './opening.json';
import { freshPick } from '../systems/gen';
import WD_ from './wd.json';
import PD_ from './pd.json';
import ED_ from './ed.json';
import EVOS_ from './evos.json';
import SAY_ from './say.json';
import BOSSQ_ from './bossq.json';
import FINAL_ from './final.json';
import REPLY_ from './reply.json';
import DIALOG_ from './dialog.json';
import CAREER_ from './career.json';
import PERKS_ from './perks.json';
import COMMUTE_ from './commute.json';
import QUIP_ from './quip.json';
import LOSE_ from './lose.json';
import DAYRULE_ from './dayrule.json';
import DAYS_ from './days.json';
import UPG_ from './upg.json';
import TWISTS_ from './twists.json';
import NEXTFX_ from './nextfx.json';
import BOSSC_ from './bossc.json';
import EVENTS_ from './events.json';
import EASE_ from './ease.json';
import MORNING_ from './morning.json';
import EVENING_ from './evening.json';
import EVENING_FRI_ from './evening_fri.json';
import MID_ from './mid.json';
import ARRIVE_ from './arrive.json';
import DOSSIER_ from './dossier.json';
import AGENDA_ from './agenda.json';
import ULTI_ from './ulti.json';
import CHOICES_ from './choices.json';

export type PersonaId =
  'pinar' | 'mahmut' | 'ibo' | 'serkan' | 'hale' | 'huseyin' | 'erhan' | 'mehmet' | 'timur' | 'nuri';
/** Henüz oynanamayan, açılacak personalar (GDD "Açılan personalar"): yalnızca başlıktaki kart için. */
export type RosterId = 'hale' | 'huseyin' | 'erhan' | 'mehmet' | 'timur' | 'nuri';
/** başlıktaki tüm personalar (oynanabilir + açılacak) */
export type AnyPersonaId = PersonaId | RosterId;
export interface RosterEntry {
  lakap: string;
  /** "Ad · unvan" */
  name: string;
  /** tek satır tanım (pasif) */
  txt: string;
  q: string;
}
export interface Persona {
  lakap: string;
  name: string;
  spr: string;
  hp: number;
  spd: number;
  start: string;
  /** ikinci başlangıç silahı (Serkan: hallederiz) */
  start2?: string;
  xpMul: number;
  /** silah bekleme çarpanı (İbo .9) */
  cdMul?: number;
  /** puan toplama menzili çarpanı (Serkan 1.4) */
  magnet?: number;
  dmgTaken: number;
  revive?: number;
  txt: string;
  q: string;
}
/** departman etiketi (R7, `tags.json`; API `systems/tags.ts`) */
export type TagId = 'kirtasiye' | 'dijital' | 'ikram' | 'ag' | 'idari';
export interface Weapon {
  name: string;
  icon: string;
  desc: string[];
  /** departman etiketleri (1–2) */
  tags?: TagId[];
  evo?: number;
  base?: string;
  /** yalnızca bu personanın kart havuzuna girer (hallederiz → serkan) */
  only?: string;
  dmg: number[];
  cd?: number[];
  n?: number[];
  r?: number[];
  pierce?: number[];
  /** HALLETTİK: "sonra bakarız" yok · BUKET: büyü süresi (sn) */
  sure?: number;
  charm?: number;
  [k: string]: unknown;
}
export interface Passive {
  name: string;
  icon: string;
  desc: string;
  /**
   * Sayılı kart (R2): SV başına etki. `per` birimi `unit` ('%' ya da '/sn'); `mul` = çarpımsal ((1+per/100)^SV,
   * Çift Espresso). `GameScene.recompute` aynı sayıyı okur (tek kaynak). `stat` yalnız katalog/araç için ad.
   */
  num: { stat: string; per: number; unit: '%' | '/sn'; mul?: boolean };
}
export interface EnemyDef {
  hp: number;
  spd: number;
  dmg: number;
  r: number;
  xp: number;
  spr: string;
  boss?: number;
  sc?: number;
  name?: string;
  wob?: number;
  thief?: number;
  freeze?: number;
  seg?: number;
  armor?: number;
  aura?: number;
  flee?: number;
  collect?: number;
  /** ofis böceği türü (systems/bugs.ts) */
  bug?: string;
}
export interface Evo {
  w: string;
  p: string;
  to: string;
  txt: string;
}
export interface DayRule {
  id: string;
  rule: string;
  line: string;
}
export interface Upgrade {
  name: string;
  icon: string;
  desc: string;
  max: number;
  base: number;
}
export interface Twist {
  id: string;
  /** ulaşım twist'i: yalnız bu sabah yolu sahnelerinde gelir, paneli karakterin kendi aracında geçer */
  rides?: string[];
  who?: PersonaId;
  sc: string;
  meta: string;
  t: string;
  next?: string;
  eff?: string;
  q?: string;
}

/** Gün içi olay (prototipteki EVENTS). Eylem yapılır, varsa ardından banner gösterilir; `mid` önce oynanacak ara sahne. */
export interface DayEvent {
  t: number;
  do: 'banner' | 'ring' | 'storm' | 'hediye' | 'onay' | 'boss' | 'murat' | 'end';
  title?: string;
  sub?: string;
  mid?: string;
  type?: string;
  n?: number;
  R?: number;
  time?: string;
  quote?: string;
  /** olaydan sonra kahramanın tepkisi (QUIP anahtarı, ör. ev_halka) */
  q?: string;
  /** karaktere özel alt metin (yoksa sub) */
  subBy?: Record<string, string>;
}

/** Ara sahne paneli (160×90 çizim + üst bilgi + daktilo metni). t: düz metin ya da persona sürümleri. */
export interface CutPanel {
  sc: string;
  meta: string;
  t: string | Record<string, string>;
  /**
   * alıntı / özlü söz: gövdenin altında ayrı blok (anlatıcı etiketi yok; Cenk 2026-11-29). Persona sürümü dizi
   * olabilir: gün gün döner (Cenk 2026-11-30: "Murat hep aynı özlü sözü söylüyor").
   */
  q?: string | Record<string, string | string[]>;
  /** Cuma sürümü (varsa) */
  tFri?: string;
  /** Cuma sürümünün alıntısı (varsa; yoksa q) */
  qFri?: string;
  alarm?: number;
  clk?: string;
  walk?: number;
  /** hava bindirmesi: rain / sun (sabah yolu) */
  wx?: string;
}

export const PERSONA = PERSONA_ as Record<PersonaId, Persona>;
export const ROSTER = ROSTER_ as Record<RosterId, RosterEntry>;
/** Açılış metinleri (docs/ux/opening-and-character-select.md): yükleme satırları, kapak duyuru bandı, komutlar. */
export interface Opening {
  boot: string[];
  ticker: string[];
  prompt: string;
  promptSub: string;
  tickerHead: string;
  selectHead: string;
  lockedBtn: string;
}
export const OPENING = OPENING_ as Opening;
export const WD = WD_ as unknown as Record<string, Weapon>;
export const PD = PD_ as Record<string, Passive>;
export const ED = ED_ as Record<string, EnemyDef>;
export const EVOS = EVOS_ as Evo[];
export const SAY = SAY_ as Record<string, string[]>;
/**
 * Final (3. haftanın Cuma'sı kazanılınca): yeniden yapılanma sahnesi (`intro`), İstifa / Kal seçimi; istifa
 * edene karakterine özel kapanış (`istifa`) ve `credits`, kalana `kal` paneli (Cenk 2026-12-01: hikâye ve hafta yayı).
 */
export const FINAL = FINAL_ as unknown as {
  intro: CutPanel[];
  istifa: Record<string, CutPanel>;
  credits: CutPanel;
  kal: CutPanel;
  /** final tutanağının metni (seçimden önce) */
  memo: string;
};
/** Boss giriş repliği havuzları (data/bossq.json): `lines` gün ve personaya göre döner, `tip` sabit ipucu. */
export const BOSSQ = BOSSQ_ as Record<string, { lines: string[]; tip: string; first?: string; fri?: string }>;
export const REPLY = REPLY_ as Record<PersonaId, Record<string, string[]>>;
/** Diyalog etkileşimleri (elle düzenlenir; docs/design/content-plan-v3.md §4). */
export interface Dialog {
  callback: Record<string, Record<string, string[]>>;
  banter: { a: string; b: string; say: string; answer: string }[];
  boss: Record<string, Partial<Record<'low' | 'lvl', string[]>>>;
  /** Murat Bey: personaya göre hitap, fısıltılar, Serkan'la atışma */
  murat: {
    hand: Record<string, string[]>;
    whisper: string[];
    serkan: string[];
    serkanReply: string[];
    /** karaktere özel karşılıklı muhabbet: [Murat'ın lafı, kahramanın cevabı] */
    talk?: Record<string, [string, string][]>;
  };
}
export const DIALOG = DIALOG_ as unknown as Dialog;
export const QUIP = QUIP_ as Record<PersonaId, Record<string, string[]>>;
export const LOSE = LOSE_ as Record<string, string>;
export const DAYRULE = DAYRULE_ as DayRule[];
export const DAYS = DAYS_ as string[];
export const UPG = UPG_ as Record<string, Upgrade>;
export const TWISTS = TWISTS_ as Twist[];
export const NEXTFX = NEXTFX_ as Record<string, string>;
export const BOSSC = BOSSC_ as Record<string, string>;
export const EVENTS = EVENTS_ as DayEvent[];
/** İşe alışma dönemi: ilk EASE.t oyun saniyesinde temas hasarı ve doğma sıklığı EASE.from'dan 1'e çıkar. */
export const EASE = EASE_ as { t: number; from: number };
export const MORNING = MORNING_ as CutPanel[];
export const EVENING = EVENING_ as CutPanel[];
export const EVENING_FRI = EVENING_FRI_ as CutPanel[];
export const MID = MID_ as Record<string, CutPanel[]>;
export const ease = (t: number) => Math.min(1, EASE.from + ((1 - EASE.from) * t) / EASE.t);

export const T_END = 900; // 09:00 → 18:00 = 900 oyun saniyesi (tam mesai 15 dk)
export const clockStr = (t: number): string => {
  const m = 540 + Math.floor((540 * Math.min(Math.max(t, 0), T_END)) / T_END);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/**
 * Seviye için gereken puan. İlk seviyeler ucuz (Cenk: "insanları ilk dakikada yakala"): 1→3, 2→11, 3→24,
 * 4'ten sonra eğri (üs 2; denetim 2026-11-30: 2,25'te 3. dakikadan sonra terfi ~60 sn'ye düşüyordu). early=false (metrobüs eğitimi) eski eğri: TERFİ adımı yolcular bitince gelsin.
 */
export const xpNeed = (l: number, early = true) =>
  Math.round((5 + (l - 1) * 12 + Math.pow(l - 1, 2)) * (early ? Math.min(1, 0.55 + 0.15 * (l - 1)) : 1));

/** Kariyer basamakları: `at[i]` seviyesinde `CAREER[persona][i]` unvanı. */
export const CAREER = CAREER_ as unknown as { at: number[] } & Record<string, string[]>;
export function careerTitle(persona: string, level: number): string {
  const L = CAREER[persona] as string[] | undefined;
  if (!L) return '';
  let i = 0;
  CAREER.at.forEach((a, k) => {
    if (level >= a) i = k;
  });
  return L[Math.min(i, L.length - 1)];
}
/** Karaktere özel terfi kartları (ayrıcalıklar). */
export interface Perk {
  name: string;
  icon: string;
  max: number;
  desc: string[];
}
export const PERKS = PERKS_ as unknown as Record<string, Record<string, Perk>>;

/** Sabah yolu (commute.json): karakterin ulaşımı ve günün sabah durumu. */
export interface Ride {
  sc: string;
  arac: string;
  icinde: string;
  meta: string;
}
export interface MornFx {
  spd?: number;
  hp?: number;
  dtk?: number;
  xp?: number;
  cd?: number;
  dmg?: number;
  regen?: number;
}
export interface MornFactor {
  id: string;
  w: number;
  good?: number;
  wx?: string;
  rides?: string[];
  t: string;
  q?: string;
  eff: string;
  fx: MornFx;
}
export const COMMUTE = COMMUTE_ as unknown as {
  ride: Record<string, Ride>;
  factors: MornFactor[];
  eve: { public: string[]; car: string[] };
  /** her günkü uzun sabahın varış ve turnike satırları (güne göre döner) */
  daily: { arrive: string[]; arriveQ: string[]; turnike: string[]; turnikeKart: string };
};
export const MORN: Record<string, MornFactor> = Object.fromEntries(COMMUTE.factors.map((f) => [f.id, f]));
/** Karakterin ulaşımı (yoksa metrobüs). */
export const rideOf = (persona: string): Ride => COMMUTE.ride[persona] ?? COMMUTE.ride.serkan;
/** {ARAC}/{ICINDE} yer tutucularını doldur, cümle başını büyüt. */
export function rideText(t: string, r: Ride): string {
  const s = t.replace('{ARAC}', r.arac).replace('{ICINDE}', r.icinde);
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}
/** Günün sabah durumu: ağırlıklı, karakterin ulaşımına uygun olanlardan (r: [0,1) rastgele). */
export function pickMorning(persona: string, r: number, recent: readonly string[] = []): MornFactor {
  const sc = rideOf(persona).sc,
    pool = COMMUTE.factors.filter((f) => !f.rides || f.rides.includes(sc));
  // dinamik üretim çekirdeği (systems/gen.ts): ağırlık × tazelik, bir önceki sabah gelmez
  return freshPick(
    pool,
    (f) => f.id,
    (f) => f.w,
    recent,
    r,
  );
}

/** Sabah varışı (data/arrive.json): karakter dosyasındaki ağırlıklar (w) + tür başına karaktere özel paneller. */
export type ArriveKind = 'murat' | 'turnike' | 'lobi' | 'masa';
export const ARRIVE = ARRIVE_ as unknown as {
  w: Record<string, Record<ArriveKind, number>>;
} & Record<Exclude<ArriveKind, 'murat'>, Record<string, string[]>>;

/** Karakter dosyası (data/dossier.json): konuşkanlık, baş belası, zaaf, ruh halleri. */
export interface MoodFx {
  spd?: number;
  dmg?: number;
  dtk?: number;
  xp?: number;
  cd?: number;
  magnet?: number;
  hp?: number;
  regen?: number;
}
export interface Mood {
  id: string;
  w: number;
  ad: string;
  eff: string;
  fx: MoodFx;
}
export interface Dossier {
  talk: number;
  nemesis: string;
  weak: string;
  mood: Mood[];
}
export const DOSSIER = DOSSIER_ as unknown as Record<string, Dossier>;

/**
 * Günün gündemi + mesai lanetleri (data/agenda.json, systems/agenda.ts). Gündem yalnız dünya eksenlerine dokunur
 * (espd, ehp, spawn, heal, pay, ew, boss); lanet oyuncu eksenlerine de (hp, area, xp, regen0). Çarpanlar 1 = etkisiz.
 */
export interface AgendaFx {
  /** düşman (boss hariç) hızı */
  espd?: number;
  /** düşman (boss hariç) canı */
  ehp?: number;
  /** doğma hızı (doğma aralığı bununla bölünür) */
  spawn?: number;
  /** çay / simit iyileştirmesi */
  heal?: number;
  /** prim çarpanı (toplamsal ek pay: pay - 1; lanette yalnız kazanınca) */
  pay?: number;
  /** lanet: maksimum can, silah alanı, puan (XP) çarpanı; regen0 → çay iyileştirmez, can yenileme 0 */
  hp?: number;
  area?: number;
  xp?: number;
  regen0?: boolean;
}
export interface AgendaNot {
  rule?: string[];
  morn?: string[];
  mod?: string[];
  persona?: string[];
}
interface AgendaBase {
  id: string;
  w: number;
  /** başlık (≤22 karakter) */
  t: string;
  /** kuru mekanik etki satırı */
  eff: string;
  /** deadpan satır (Cenk onayı bekliyor; boş olabilir) */
  q: string;
  fx: AgendaFx;
  /** düşman tipi ağırlık çarpanı (spawner.pickType) */
  ew?: Record<string, number>;
  /** boss: yeni zaman (oyun sn, events.json ölçeği) ve can çarpanı */
  boss?: Record<string, { at?: number; hp?: number }>;
  /** ağırlık çarpanları: gün kuralı id'si (pzt..cum), hafta ("1".."3"; 3+ → "3"), persona */
  days?: Record<string, number>;
  week?: Record<string, number>;
  who?: Record<string, number>;
  /** uygunluk: bunlardan biri tutarsa aday değil */
  not?: AgendaNot;
}
export interface AgendaItem extends AgendaBase {
  /** zorluk: Cuma'da > 1,1 olan gündem gelmez */
  risk?: number;
}
export interface CurseItem extends AgendaBase {
  /** lanet kartı satırları: zarar (kırmızı) ve ödül (sarı) */
  risk: string;
  odul: string;
}
export const AGENDA = AGENDA_ as unknown as { agenda: AgendaItem[]; curse: CurseItem[] };

/**
 * Persona ultisi (data/ulti.json, Kart T5; sayılar docs/design/ulti-and-choices.md). Davranış persona id'siyle
 * seçilir (systems/ulti-fx.ts); alanların anlamı personaya göre değişir. Metin (name/say/ready) yalnız Cenk onayından
 * sonra eklenir; `ULTI.approved` (ve persona `approved`) false iken oyunda nötr metin (systems/ulti.ts `ultiText`).
 */
export interface UltiDef {
  /** süre (gerçek sn): aktifken çubuk süre olarak boşalır */
  dur: number;
  /** persona dolum çarpanı (ölçümde bant dışı persona için; varsayılan 1) */
  fill?: number;
  /** hasar dolumu çarpanı (İbrahim 1,5) */
  hurtFill?: number;
  /** persona başına metin onayı (yoksa global `approved`) */
  approved?: boolean;
  name?: string;
  say?: string[];
  ready?: string[];
  /** davranış sayıları (r, dmg, boss, slow, bossSlow, push, stun, window, healMin/Max, freeze, ahead, pull, blastR, magnet, autoLoss) */
  [k: string]: number | boolean | string | string[] | undefined;
}
export interface UltiData {
  approved: boolean;
  neutral: { name: string; fire: string };
  bar: {
    start: number;
    kill: number;
    killCap: number;
    bossPer1: number;
    bossCap: number;
    bossKill: number;
    hurt: number;
    hurtCap: number;
    base: number;
    bossDmgCap: number;
    debounce: number;
    hitStop: number;
  };
  auto: { r: number; n: number; hp: number; wait: number; afterBoss: number };
  persona: Partial<Record<PersonaId, UltiDef>>;
}
export const ULTI = ULTI_ as unknown as UltiData;

/**
 * Diyalog seçimi (data/choices.json, Kart T10; sayılar docs/design/ulti-and-choices.md §3). Sahne: murat / mudur /
 * boss; seçim: listen (Dinle, süre dolunca), a, b, cut (Lafı kes). Etkiler yalnız o gün (systems/choices.ts).
 * Metin (`text`) yalnız Cenk onayından sonra; `approved: false` iken özellik oyunda kapalı (`?choices` yerel test).
 */
export type ChoiceScene = 'murat' | 'mudur' | 'boss';
export type Choice = 'listen' | 'a' | 'b' | 'cut';
export interface ChoiceFx {
  espd?: number;
  ehp?: number;
  spawn?: number;
  heal?: number;
  xp?: number;
  /** prim çarpanı (gün sonunda, systems/meta.ts applyDayEnd) */
  pay?: number;
  /** sahnenin boss'unun canı (mid id = boss tipi) */
  bossHp?: number;
  /** boss hareketi (yalnız o boss; espd boss'a işlemez) */
  bossSpd?: number;
  /** boss doğunca maxHp'nin bu oranı anında düşer (ilk darbe senden) */
  firstHit?: number;
  /** ulti çubuğuna ham pay */
  bar?: number;
  /** Murat Bey o gün bir daha çay getirmez */
  noTea?: boolean;
  /** günün ilk boss'u bu kadar gerçek sn önce sezilir (banner) */
  hint?: number;
}
/** Onaylı metin (onaydan sonra): açılış, kesilmiş hâli, tepkiler, düğmeler (≤ 28 karakter), Murat fısıltısı. */
export interface ChoiceText {
  open: string;
  cut?: string;
  listen: { react: string };
  opts: { id: 'a' | 'b'; label: string; react: string }[];
  interrupt: { label: string; react: string };
  hint?: Record<string, string>;
}
export interface ChoiceSceneDef {
  /** sahneyi açan gün içi ara sahneler (MID kökü: murat, can, bedo…) */
  mids: string[];
  /** Cuma'da bunun yerine */
  friMids?: string[];
  fx: Record<Choice, ChoiceFx>;
  /** onaylı metin; boss sahnesinde boss tipine göre (`default` yedek) */
  text?: ChoiceText | Record<string, ChoiceText>;
}
export interface ChoiceData {
  approved: boolean;
  timing: {
    cutDelayMs: number;
    answerMs: number;
    coyoteMs: number;
    lockMs: number;
    cutHoldMs: number;
    warnSec: number;
  };
  scenes: Record<ChoiceScene, ChoiceSceneDef>;
}
export const CHOICES = CHOICES_ as unknown as ChoiceData;
