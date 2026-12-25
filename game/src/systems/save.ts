// Kalıcı kayıt: gün, prim, Özlük Hakları. Prototipteki şemadan doğdu (of_save_v1); ADR 0016 §3 ile sürümlü:
// şema + göç zinciri + normalize `save-migrate.ts` (saf), burada disk (ana kayıt, yedek, bozuk kopya) ve yazma kilidi.
import type { RunSnap } from './run-snap';
import type { IvSave } from './interview-result';
import type { FormSave } from './form';
import { notePaid, type OfferSave } from './offer';
import type { AchSave } from './achievements';
import { DAYS, UPG, UPG_F2, UPG_F3 } from '../data';
import { onTwinBought, type GradeSave, type Twin } from './faz3';
import type { DaySecim, Tutum } from './choices';
import type { OtSave } from './overtime';
import type { ModeId } from './mode';
import { catchUpGifts } from './rel';
import { useScope, type ParkedCal, type StorySave } from './calendar';
import type { LineSave } from './lines/memory';
import {
  CURRENT,
  LEGACY_KEYS,
  defaults,
  loadSave,
  schemaOf,
  valid,
  type Legacy,
  type Loaded,
} from './save-migrate';

/** Mod/persona tercihi (schema 2; eskiden `of_mode`, `of_persona`; tempo `pace` schema 10'da silindi, F6B). */
export interface Prefs {
  /** schema 5: başlıkta seçili mod (`save-migrate.ts` prefMode; eskiden seçici ham değeri 'quick' | 'full' | 'ot') */
  mode: ModeId | null;
  /** başlıkta son seçilen persona */
  persona: string | null;
  /** schema 3: Murat'ın Torpili (yalnız Hikâye; ADR 0019 §5). Yoksa açık; ayarlardan `false` */
  torpil?: boolean;
}

export interface SaveData {
  /** kayıt şeması (ADR 0016 §3; yoksa 1). Okuma/yazma `save-migrate.ts`. */
  schema: number;
  /** schema 2: tercihler (eskiden ayrı anahtarlar) */
  prefs: Prefs;
  /**
   * schema 2: tam tanıtımı görülmüş kahramanlar (eskiden `of_hero_seen`; "Yeni oyun" sıfırlar). schema 3 isteğe
   * bağlı: dedikodu panosu için görülen düşman ve silahlar (systems/catalog.ts `seenOf`; yazan bağ Faz 3).
   */
  seen: { hero: string[]; enemy?: string[]; weapon?: string[] };
  /** schema 2: en uzun dayanılan oyun saati, sn (eskiden `of_best`; "Yeni oyun" silmez) */
  best: number;
  seenTut: boolean;
  day: number;
  gold: number;
  earned: number;
  up: Record<string, number>;
  runs: number;
  wins: number;
  fesih: number;
  kills: number;
  seenProlog: boolean;
  next: string | null;
  lastTwist: string | null;
  /** açılış töreni gösterilmiş personalar (systems/unlocks.ts) */
  seenUnlock: string[];
  /** persona açılma sayaçları (applyDayEnd): tek mesaide en çok etkisiz, en yüksek prim */
  bestKills: number;
  bestPay: number;
  /** kazanılan Cuma sayısı (tam mesai sayacı `fullWins` schema 10'da silindi, F6B) */
  friWins: number;
  /** bugünün sabah durumu (data/commute.json factors; flow.planMorning seçer, GameScene uygular) */
  morn?: string | null;
  /** Sicil Dosyası istatistikleri (systems/meta.ts applyDayEnd doldurur; eski kayıtta yoksa sıfırdan) */
  stats?: Stats;
  /** dünkü ruh hali (systems/dossier.ts; aynısı üst üste gelmez) */
  lastMood?: string | null;
  /** dünkü sabah varışı türü (systems/arrive.ts; aynı tür üst üste gelmez) */
  lastArrive?: string | null;
  /** girişi görülmüş boss'lar (ilk karşılaşma repliği için; eski kayıtta yok) */
  seenBoss?: string[];
  /**
   * schema 7 (F2A, ADR 0018 §6): boss → kaç kez karşılaşıldı (VS girişi; 2. karşılaşmadan sonra kısa sürüm,
   * systems/encounter.ts vsShort). Schema 9 (F5O): anahtar `<mod>:<tür>` (`story:can`; encounter.ts bossMetKey);
   * her mod kendi sayacı, ilk karşılaşma her modda tam giriş.
   */
  bossMet: Record<string, number>;
  /** Survivor finali (3. hafta Cuma): 'istifa' | 'kal'. Hikâye sonu buraya yazmaz (F4H: `story.done`). */
  finale?: string;
  /** schema 8 (F4H): Hikâye'ye özel ilerleme (son seçimi); Survivor'un `finale`'sinden ayrı */
  story: StorySave;
  /**
   * schema 8 (F4H): o an oynanmayan takvim (`systems/calendar.ts`). Üst düzey `day/tries/next/lastTwist` oynanan
   * kapsamındır; Hikâye dilimine girerken takvimler yer değiştirir, ana menüde ve açılışta Survivor'unki üsttedir.
   */
  cal: ParkedCal;
  /**
   * Hikâye turu (F4E): normal sonla biten her tur +1; yoksa 1. Gerçek son şartı (a) "2. tur". Profilde (yeni tur
   * sıfırlamaz); eski kayıtta yok, göç yok (okuma `tourOf`, NaN korumalı).
   */
  tour?: number;
  /** görülmüş tek seferlik ipuçları ('terfi', …) */
  tips?: string[];
  /** dinamik üretim geçmişi (systems/gen.ts): katman:persona → son seçimler, en yeni başta (satırlar değil: `lines`) */
  hist?: Record<string, string[]>;
  /**
   * schema 6 (D2, ADR 0017): tek satır hafızası (systems/lines/memory.ts): akış → son satır id'leri, görülen satırlar ve
   * sahne işaretleri (`mid:<sahne>`; eskiden `seenMid`)
   */
  lines: LineSave;
  /** bugünün gündemi ve seçilen mesai laneti (systems/agenda.ts; flow.planMorning / AgendaScene yazar, applyDayEnd siler) */
  agenda?: string | null;
  curse?: string | null;
  /** bugünün gündem + lanet adayları seçimi (systems/agenda.ts rollDay); aynı gün yeniden girişte korunur */
  dayPick?: { key: string; agenda: string; curses: string[] } | null;
  /** bugünün diyalog seçimleri (systems/choices.ts; flow.planMorning ve applyDayEnd siler) */
  secim?: DaySecim | null;
  /** kalıcı tutum sayacı: sahne → seçim → kaç kez (Sicil Dosyası) */
  tutum?: Tutum;
  /**
   * Faz E ilişki sayacı (systems/rel.ts; docs/design/choices-v2.md §3): Murat Bey / Müdürler / Bedo, −5…+10. Eski
   * kayıtta yok → 0 (okuma `relOf`, NaN korumalı); eski `tutum` çevrilmez.
   */
  rel?: { murat?: number; mudur?: number; bedo?: number };
  /** açılan kalıcı hediyeler (eşik altına düşse de kalır; okuma `giftsOf`) */
  gifts?: string[];
  /** henüz "YENİ" kartı gösterilmemiş hediyeler (sonraki mesai başında) */
  giftsNew?: string[];
  /** keşfedilen evrimler (evos.json `to`; R2/K1: keşfedilene kadar reçete sonucu "?"); eski kayıtta yok */
  evoSeen?: string[];
  /**
   * Survivor gizli tarif (G, `systems/evo-zarf.ts`): karnede ipucu verilmiş (görülmüş, henüz açılmamış) evrimler (evos.json
   * `to`). İsteğe bağlı ek alan, okuyucu bozuk değeri yok sayar (`iv` emsali): şema artışı gerekmez. Eski kayıtta yok.
   */
  evoHint?: string[];
  /** açılış parkı izlendi (park 2026-12-23'te kaldırıldı): okunmaz, yazılmaz; eski kayıtlar bozulmasın diye durur */
  seenOpening?: boolean;
  /** Fazla Mesai modu: kilit, ipucu, rekorlar, haftalık prim (systems/overtime.ts); eski kayıtta yok */
  ot?: OtSave;
  /**
   * Survivor Mülakat Günü sayaçları (ADR 0022; systems/interview-result.ts `ivOf`, NaN korumalı). Eski kayıtta yok:
   * isteğe bağlı alan, şema artışı gerekmez.
   */
  iv?: IvSave;
  /**
   * Yarıda bırakılan Mülakat run'ının saat başı anlık görüntüsü (tek slot; `systems/run-snap.ts`). İsteğe bağlı ek
   * alan (`iv` emsali): okuyucu `readSnap` bozuk değeri yok sayar, biçim `SNAP_V` ile; şema artmaz. Eski kayıtta yok.
   */
  run?: RunSnap;
  /**
   * Survivor Aday Beyan Formu (survivor-mode.md §8, schema 13; systems/form.ts `formOf`, bozuk değer düşer): mekân başına
   * seçili ve açık en yüksek kademe, persona başına ilk bitiş primi alınmış kademeler. Eski kayıtta yok → K0.
   */
  form?: FormSave;
  /** Survivor'da seçili mekân (systems/venue.ts); varsayılansa alan yok, bilinmeyen id varsayılana düşer */
  venue?: string;
  /** Faz 3 R20 Performans Notu: açık en yüksek, seçili, persona rozeti (systems/faz3.ts); eski kayıtta yok */
  grade?: GradeSave;
  /** Faz 3 R17 Başlangıç Zimmeti: seçili pasif id; Kıdem ikizinde yürürlükteki kalem. Eski kayıtta yok → Kıdem */
  zimmet?: string;
  twin?: { kidem: Twin };
  /**
   * Faz 3 R16 Yıllık Hedefler (systems/goals.ts; yalnız madde açıkken yazılır): geriye dönük hesap sürümü, yeni sayaçlar
   * (`kw:<silah>`, `maxW`, `soloNoon`), biten ve görülen hedefler. Eski kayıtta yok; okuma `goalsOf` (NaN korumalı).
   */
  goals?: { v: number; c: Record<string, number>; done: string[]; seen: string[] };
  /** Faz 3 R19 Sözleşme Tipi (systems/contract.ts; Özlük seçicisi yazar). Eski kayıtta yok → Belirsiz Süreli */
  contract?: string;
  /**
   * schema 12 (Survivor 2. aşama): Teklif Paketi ödeme defteri (`paid`, tam iade), askıdaki kalemler (`off`), göç
   * iadesinin bir kez gösterilecek bandı (`refund`). systems/offer.ts `offerOf` (NaN korumalı). Yoksa boş.
   */
  offer?: OfferSave;
  /**
   * schema 12: Survivor başarımları (systems/achievements.ts `achOf`): göçte açık personalar (`keep`), biten, görülen,
   * açılanlar (`open`) ve Mülakat sayaçları (`c`). Yeni kayıtta yok.
   */
  ach?: AchSave;
  /** schema 3 (F5, ADR 0019): çay ocağında seçilen çay; yalnız sonraki tek mesai (systems/hub.ts) */
  tea: string | null;
  /** schema 3: dedikodu panosundaki ipuçları (hub.json `clues` id'leri) ve henüz panoda okunmamışlar */
  clues: string[];
  cluesNew: string[];
  /** schema 3: Hikâye'de bugünkü ardışık Fesih (Murat'ın Torpili); gün kazanılınca 0 */
  tries: number;
  /** schema 3: çay ocağında iş arkadaşıyla konuşulan gün (`day`); günde bir ziyaret, yoksa −1 */
  visitDay: number;
}
export interface PersonaStats {
  runs: number;
  wins: number;
  bestKills: number;
  bestPay: number;
  bestLv: number;
  /** seçilen özel terfi kartları (ayrıcalık id → kaç kez) */
  perks: Record<string, number>;
}
export interface Stats {
  /** gerçek oynama süresi (sn) */
  secs: number;
  /** üst üste kazanılan gün (kaybedince sıfır) ve en uzunu */
  streak: number;
  bestStreak: number;
  per: Record<string, PersonaStats>;
  /** boss karnesi: kaç kez yenildi, en hızlı (sn, gerçek) */
  boss: Record<string, { kills: number; best: number }>;
  /** R19: sözleşme tipi → kaç mesai (yalnız madde açıkken; eski kayıtta yok) */
  contract?: Record<string, number>;
  /**
   * R21 Günün Vakası (systems/daily.ts; yalnız madde açıkken yazılır, eski kayıtta yok): son oynanan yerel tarih
   * (`YYYY-MM-DD`), üst üste oynanan gün, o günün en iyi puanı.
   */
  daily?: DailyStats;
}
export interface DailyStats {
  last: string;
  streak: number;
  best: number;
}
export const emptyStats = (): Stats => ({ secs: 0, streak: 0, bestStreak: 0, per: {}, boss: {} });
const KEY = 'of_save_phaser_v1';
/** son sağlam kayıt (her yazımda bir önceki); ana kayıt okunamazsa buradan açılır */
const BAK = 'of_save_bak';
/** okunamayan ham kayıt (destek için; silinmez, en son bozuk kopya) */
const BAD = 'of_save_bad';
/**
 * R21 Günün Vakası: run boyunca kayıt tutulur (`Save.hold`). Tutulurken `write()` diske oyun kaydı yazmaz; run içi
 * yazımlar (geçmiş, ruh hali, seçimler, görülen boss…) yalnız bellekte kalır ve `release` anlık görüntüyü yerine koyar.
 * Böylece Vaka asıl güne (gün, gündem, lanet, `dayPick`, `hist`, `secim`, hedef, Not) hiçbir şey yazmaz; sekme
 * kapansa bile diskte Vaka öncesi kayıt kalır. İstisna `carry` alanları (tercih, rekor, görülen kahraman): eskiden
 * kayıt dışındaydı ve Vaka'dan etkilenmezdi; şimdi de anlık görüntüye işlenir.
 */
let held: string | null = null;
/** diskteki son geçerli kayıt metni (bir sonraki yazımda yedeğe gider) */
let lastGood: string | null = null;
/** kayıt bu koddan yeni (eski sürüm sekmesi / PWA önbelleği): okunur, hiç yazılmaz (yedek dahil) */
let locked = false;
const def = defaults;

const ls = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  },
  del(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* özel mod */
    }
  },
};

/** Vaka'nın geri almadığı alanlar (schema 2'de kayda taşınan cihaz/ilerleme anahtarları). */
type Carry = Pick<SaveData, 'prefs' | 'best'> & { hero: string[] };
const carryOf = (d: SaveData): Carry => ({ prefs: { ...d.prefs }, best: d.best, hero: [...d.seen.hero] });
function putCarry(d: SaveData, c: Carry) {
  d.prefs = { ...c.prefs };
  d.best = c.best;
  d.seen = { ...(d.seen ?? {}), hero: [...c.hero] };
}

/** Diske yaz: önceki geçerli kayıt yedeğe, yeni kayıt ana anahtara. Döner: ana yazım başarılı mı. */
function persist(text: string): boolean {
  if (lastGood !== null && lastGood !== text) ls.set(BAK, lastGood);
  const ok = ls.set(KEY, text);
  if (ok) lastGood = text;
  return ok;
}

/** Açılıştaki durum (bildirim ve test için). */
export const SaveBoot: { source: Loaded['source']; from: number; legacy: boolean } = {
  source: 'new',
  from: CURRENT,
  legacy: false,
};

function boot(): SaveData {
  const lg: Legacy = {};
  for (const k of LEGACY_KEYS) lg[k] = ls.get(k);
  const r = loadSave(ls.get(KEY), ls.get(BAK), lg);
  locked = r.locked;
  lastGood = r.raw;
  Object.assign(SaveBoot, { source: r.source, from: r.from, legacy: r.legacy });
  if (r.bad !== null) ls.set(BAD, r.bad);
  else if (r.badBak !== null) ls.set(BAD, r.badBak);
  const data = migrate(r.data);
  // göç, yedekten dönüş ya da eski anahtar: hemen yaz; yazılınca eski anahtarlar silinir (artık kayıtta)
  if (!locked && (r.from < CURRENT || r.source === 'bak' || r.legacy) && persist(JSON.stringify(data)))
    for (const k of LEGACY_KEYS) ls.del(k);
  return data;
}

/**
 * Yüklenen kaydı bugünkü kurallara getir (FK2: kapalıyken geçilmiş hediye eşiği, ör. Murat +10 → `murat10`; F4H:
 * takvim kapsamı Survivor).
 */
export function migrate(sv: SaveData): SaveData {
  catchUpGifts(sv);
  useScope(sv, 'survivor'); // F4H: Hikâye oturumunda kapanmış kayıt: açılışta Survivor takvimi üstte
  return sv;
}

export const Save = {
  data: boot(),
  /** Yeni oyun: kayıt baştan (ilk gün → prolog + metrobüs eğitimi), kahraman tanıtımları da tam hâliyle. */
  /**
   * Kayıt yedeğinden geri yükle (Ayarlar: Kaydı içe aktar; ui/access.ts importSave). Zincirden geçer; schema 2 öncesi
   * yedekte tercih/rekor/görülen kahraman yoktu: cihazdakiler kalır (eskiden de içe aktarma onlara dokunmazdı).
   * Bu koddan yeni şemalı yedek ya da yazma kilidi: reddedilir, false.
   */
  load(o: Record<string, unknown>): boolean {
    if (locked || !valid(o) || schemaOf(o) > CURRENT) return false;
    const prev = carryOf(this.data),
      r = loadSave(JSON.stringify(o), null);
    if (r.from < 2) putCarry(r.data, prev);
    held = null;
    this.data = migrate(r.data);
    this.write();
    return true;
  },
  /** Yeni oyun: kayıt baştan (ilk gün → prolog + metrobüs eğitimi), kahraman tanıtımları da tam hâliyle; tempo, mod,
   * son persona ve en iyi saat kalır (eskiden kayıt dışındaydı, "Yeni oyun" silmezdi). */
  reset() {
    held = null;
    const keep = carryOf(this.data);
    this.data = def();
    putCarry(this.data, { ...keep, hero: [] });
    this.write();
  },
  /** Vaka başlarken: anlık görüntü al, `release`'e kadar diske yazma. Zaten tutuluyorsa önceki görüntü kalır. */
  hold() {
    held ??= JSON.stringify(this.data);
  },
  get held() {
    return held !== null;
  },
  /** tercihler (tempo, mod, son persona); değiştiren `write()` çağırır */
  get prefs(): Prefs {
    return this.data.prefs;
  },
  /** en uzun dayanılan oyun saati, sn (MetaSettings.best yazar) */
  get best(): number {
    return this.data.best;
  },
  set best(v: number) {
    this.data.best = v;
  },
  /** tek satır hafızası (schema 6; systems/lines/book.ts LINES) */
  get lines(): LineSave {
    return this.data.lines;
  },
  /** kahramanın tam tanıtımı görüldü mü (HeroIntroScene) */
  heroSeen(id: string) {
    return this.data.seen.hero.includes(id);
  },
  markHero(id: string) {
    if (this.heroSeen(id)) return;
    this.data.seen.hero.push(id);
    this.write();
  },
  /** kayıt bu koddan yeni şemalı: yazma kapalı (T21 güncelleme bildirimi gösterilir; platform/update.ts) */
  get locked() {
    return locked;
  },
  /**
   * Vaka bitti ya da yarıda kaldı: kaydı anlık görüntüye geri döndür (aynı nesne, yerinde: sahnelerdeki
   * `Save.data` başvuruları geçerli kalır), `fn` ile yalnız izin verilen alanları işle, diske yaz. Tutulmuyorsa
   * (ör. run içinde kayıt içe aktarıldı) geri alma yok, `fn` yine çalışır.
   */
  release(fn?: (sv: SaveData) => void) {
    if (held !== null) {
      const snap = JSON.parse(held) as SaveData,
        c = carryOf(this.data),
        d = this.data as unknown as Record<string, unknown>;
      held = null;
      for (const k of Object.keys(d)) delete d[k];
      Object.assign(d, def(), snap);
      putCarry(this.data, c);
    }
    fn?.(this.data);
    this.write();
  },
  /**
   * Kayda saf fonksiyon uygula (ADR 0016 §4 mandalı: sahne `Save.data`'ya doğrudan dokunmaz; `(sv) => …` saf
   * fonksiyon). Yazmaz; çağıran `write()` eder.
   */
  apply<T>(fn: (sv: SaveData) => T): T {
    return fn(this.data);
  },
  write() {
    if (locked) return;
    if (held !== null) {
      // Vaka: diskte Vaka öncesi kayıt kalır; yalnız carry alanları (tercih, rekor, görülen kahraman) işlenir
      const snap = JSON.parse(held) as SaveData;
      putCarry(snap, carryOf(this.data));
      const t = JSON.stringify(snap);
      if (t !== held) {
        held = t;
        persist(t);
      }
      return;
    }
    persist(JSON.stringify(this.data));
  },
  dayIdx() {
    return this.data.day % 5;
  },
  weekNo() {
    return Math.floor(this.data.day / 5) + 1;
  },
  /** satır geçmişi (`gen.remember` / `freshPick`; yoksa kurulur): sahneler `Save.data`'ya dokunmadan yazar */
  get hist(): Record<string, string[]> {
    return (this.data.hist ??= {});
  },
  /** katman tohumu girdisi (`gen.layerRng`): gün + mesai sayısı; sahneler `Save.data`'ya dokunmadan okur */
  seedKey(): { day: number; runs: number } {
    return { day: this.data.day, runs: this.data.runs };
  },
  dayName() {
    return DAYS[this.dayIdx()];
  },
  up(id: string) {
    return this.data.up[id] || 0;
  },
  /** Özlük kalemi (Faz 2 ve Faz 3 kalemleri dahil: `UPG_F2`, `UPG_F3`); bilinmeyen id → undefined */
  upgDef(id: string): { base: number; max: number } | undefined {
    return UPG[id] ?? UPG_F2[id] ?? UPG_F3[id];
  },
  cost(id: string) {
    const u = this.upgDef(id);
    return u ? Math.round(u.base * Math.pow(1.6, this.up(id))) : Infinity;
  },
  buy(id: string) {
    const c = this.cost(id),
      u = this.upgDef(id);
    if (!u || this.up(id) >= u.max || this.data.gold < c) return false;
    this.data.gold -= c;
    this.data.up[id] = this.up(id) + 1;
    notePaid(this.data, c); // şema 12: Teklif Paketi iadesi kesin kalsın (Özlük alımı da deftere)
    onTwinBought(this.data, id); // R17: ilk Esnek Kadro, Kıdem hiç yoksa yürürlüğe girer
    this.write();
    return true;
  },
};
