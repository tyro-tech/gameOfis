// Kalıcı kayıt: gün, prim, Özlük Hakları. Prototipteki şemayla birebir (of_save_v1).
import { DAYS, UPG, UPG_F2, UPG_F3 } from '../data';
import { onTwinBought, type GradeSave, type Twin } from './faz3';
import type { DaySecim, Tutum } from './choices';
import type { OtSave } from './overtime';
import { catchUpGifts } from './rel';

export interface SaveData {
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
  /** kazanılan tam mesai (10 dk) ve Cuma sayısı */
  fullWins: number;
  friWins: number;
  /** bugünün sabah durumu (data/commute.json factors; goMorning seçer, GameScene uygular) */
  morn?: string | null;
  /** Sicil Dosyası istatistikleri (systems/meta.ts applyDayEnd doldurur; eski kayıtta yoksa sıfırdan) */
  stats?: Stats;
  /** dünkü ruh hali (systems/dossier.ts; aynısı üst üste gelmez) */
  lastMood?: string | null;
  /** dünkü sabah varışı türü (systems/arrive.ts; aynı tür üst üste gelmez) */
  lastArrive?: string | null;
  /** girişi görülmüş boss'lar (ilk karşılaşma repliği için; eski kayıtta yok) */
  seenBoss?: string[];
  /** görülmüş gün içi ara sahneler (ikinci kez kısa sürüm; systems/cuts.ts midFor) */
  seenMid?: string[];
  /** final seçimi (3. hafta Cuma): 'istifa' | 'kal' */
  finale?: string;
  /** görülmüş tek seferlik ipuçları ('terfi', …) */
  tips?: string[];
  /** dinamik üretim geçmişi (systems/gen.ts): katman:persona → son seçimler, en yeni başta */
  hist?: Record<string, string[]>;
  /** bugünün gündemi ve seçilen mesai laneti (systems/agenda.ts; goMorning / AgendaScene yazar, applyDayEnd siler) */
  agenda?: string | null;
  curse?: string | null;
  /** bugünün gündem + lanet adayları seçimi (systems/agenda.ts rollDay); aynı gün yeniden girişte korunur */
  dayPick?: { key: string; agenda: string; curses: string[] } | null;
  /** bugünün diyalog seçimleri (systems/choices.ts; goMorning ve applyDayEnd siler) */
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
  /** açılış (kapak: vitrin → kart → maske düşer) bir kez tam izlendi; sonrakiler kısa (scenes/CoverScene.ts) */
  seenOpening?: boolean;
  /** Fazla Mesai modu: kilit, ipucu, rekorlar, haftalık prim (systems/overtime.ts); eski kayıtta yok */
  ot?: OtSave;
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
/**
 * R21 Günün Vakası: run boyunca kayıt tutulur (`Save.hold`). Tutulurken `write()` diske yazmaz; run içi yazımlar
 * (geçmiş, ruh hali, seçimler, görülen boss…) yalnız bellekte kalır ve `release` anlık görüntüyü yerine koyar.
 * Böylece Vaka asıl güne (gün, gündem, lanet, `dayPick`, `hist`, `secim`, hedef, Not) hiçbir şey yazmaz; sekme
 * kapansa bile diskte Vaka öncesi kayıt kalır.
 */
let held: string | null = null;
const def = (): SaveData => ({
  seenTut: false,
  day: 0,
  gold: 0,
  earned: 0,
  up: {},
  runs: 0,
  wins: 0,
  fesih: 0,
  kills: 0,
  seenProlog: false,
  next: null,
  lastTwist: null,
  seenUnlock: [],
  bestKills: 0,
  bestPay: 0,
  fullWins: 0,
  friWins: 0,
});

/** Yüklenen kaydı bugünkü kurallara getir (FK2: kapalıyken geçilmiş hediye eşiği, ör. Murat +10 → `murat10`). */
export function migrate(sv: SaveData): SaveData {
  catchUpGifts(sv);
  return sv;
}

export const Save = {
  data: ((): SaveData => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s) return migrate({ ...def(), ...s });
    } catch {
      /* özel mod */
    }
    return def();
  })(),
  /** Yeni oyun: kayıt baştan (ilk gün → prolog + metrobüs eğitimi), kahraman tanıtımları da tam hâliyle. */
  /** Kayıt yedeğinden geri yükle (Ayarlar: Kaydı içe aktar; ui/access.ts importSave). */
  load(o: Record<string, unknown>) {
    held = null;
    this.data = migrate({ ...def(), ...(o as Partial<SaveData>) });
    this.write();
  },
  reset() {
    held = null;
    this.data = def();
    try {
      localStorage.removeItem('of_hero_seen');
    } catch {
      /* özel mod */
    }
    this.write();
  },
  /** Vaka başlarken: anlık görüntü al, `release`'e kadar diske yazma. Zaten tutuluyorsa önceki görüntü kalır. */
  hold() {
    held ??= JSON.stringify(this.data);
  },
  get held() {
    return held !== null;
  },
  /**
   * Vaka bitti ya da yarıda kaldı: kaydı anlık görüntüye geri döndür (aynı nesne, yerinde: sahnelerdeki
   * `Save.data` başvuruları geçerli kalır), `fn` ile yalnız izin verilen alanları işle, diske yaz. Tutulmuyorsa
   * (ör. run içinde kayıt içe aktarıldı) geri alma yok, `fn` yine çalışır.
   */
  release(fn?: (sv: SaveData) => void) {
    if (held !== null) {
      const snap = JSON.parse(held) as SaveData,
        d = this.data as unknown as Record<string, unknown>;
      held = null;
      for (const k of Object.keys(d)) delete d[k];
      Object.assign(d, def(), snap);
    }
    fn?.(this.data);
    this.write();
  },
  write() {
    if (held !== null) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* yoksay */
    }
  },
  dayIdx() {
    return this.data.day % 5;
  },
  weekNo() {
    return Math.floor(this.data.day / 5) + 1;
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
    onTwinBought(this.data, id); // R17: ilk Esnek Kadro, Kıdem hiç yoksa yürürlüğe girer
    this.write();
    return true;
  },
};
