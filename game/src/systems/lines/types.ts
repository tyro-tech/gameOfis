/**
 * Tek satır şeması (ADR 0017 §1). Her oyun içi konuşma satırı bu biçimde: kalıcı `id`, konuşmacı, kanal, koşullar,
 * öncelik bandı, tekrar kuralları. Bugün satırlar eski JSON'lardan okuma anında çevrilir (`adapt.ts`, geçiş planı
 * adım 2); kalıcı dönüşüm adım 6. Saf tipler: Phaser yok, kayıt yok.
 */

/**
 * Kanal: satırın nerede ve nasıl gösterildiği (ADR 0017 §3 tablosu).
 * - `bark` mesai içi balon (QUIP, REPLY, SAY, kapanış, banter, boss tepkisi), süreli, kabul edilmezse düşer
 * - `npc` sahadaki Murat (hitap, fısıltı, muhabbet), süreli, ≤ 2 sn bekler
 * - `bossLead` maiyet / kaçış lafları (ADR 0018), sıralı, en çok 1
 * - `bossIntro` boss giriş kartı (boss lafı, ipucu), kart içi
 * - `hub` çay ocağı (ADR 0019), dokununca ilerler
 * - `cut` ara sahne metni, dokununca ilerler
 * - `ui` sistem metni (Fazla Mesai kartı, bant, düğme): balon değil, yalnız taze seçim (ADR 0017 eki, F3)
 */
export const CHANNELS = ['bark', 'npc', 'bossLead', 'bossIntro', 'hub', 'cut', 'ui'] as const;
export type Channel = (typeof CHANNELS)[number];
/** `cd` birimi oyun günü olan kanallar (ADR 0021; anlar kayıtta `lines.at`); öbürlerinde saniye. */
export const DAY_CHANNELS: readonly Channel[] = ['hub', 'cut', 'bossIntro'];

/** Kapalı aralık; eksik uç sınırsız. */
export interface Range {
  min?: number;
  max?: number;
}

/**
 * Koşullar: hepsi (VE). Bağlamda karşılığı olmayan koşul sağlanmamış sayılır (bilinmeyen bağlamda susar).
 * Metin ifadesi yok, `eval` yok: yalnız yapısal alanlar (ADR 0017 §1).
 */
export interface Cond {
  mode?: string[];
  persona?: string[];
  tour?: Range;
  week?: Range;
  day?: Range;
  fesih?: Range;
  fesihToday?: Range;
  /** bugünün kaçıncı denemesi (ilk deneme 1; aynı gün Fesih'ten sonra 2, 3…) */
  tries?: Range;
  /**
   * aynı nedenle ardışık Fesih; bağlamda yalnız neden şu anki tetiğin konusuysa (ör. boss girişinde o boss) dolu,
   * değilse 0 (`book.ts runCtx`)
   */
  deathStreak?: Range;
  rel?: Record<string, Range>;
  lastDeath?: string[];
  /** bu satır id'lerinin hepsi görülmüş */
  seen?: string[];
  /** bu satır id'lerinin hiçbiri görülmemiş */
  notSeen?: string[];
  flag?: string[];
  /**
   * Bağlam etiketleri, hepsi gerekir; `!x` = x yokken. Kanalın kendi söz varlığı: bark `pzt`, `ogle`, `mudur`,
   * `curse:kamera`; npc `day:cum`, `persona:pinar`, `mood:neyse` (bugünkü `speech-ctx` ve `muhabbet` etiketleri).
   */
  tags?: string[];
  // --- Gün Defteri (ADR 0021; sözlük docs/design/dynamic-dialogue-facts.md §1.3). "Dün" = aynı takvim + tur, gün − 1;
  // yoksa (boş defter, yeni tur, Survivor bağlamı dalga 1'de) alanlar tanımsız, koşul tutmaz. Yalnız gün birimli
  // kanallarda (hub, cut, bossIntro; `validate.ts`); varsayılan `cd: 1` gün (`adapt.ts`).
  /** dün kazanıldı mı (bugün gün yalnız kazanınca ilerler: hep true; açık soru için durur) */
  yWin?: boolean;
  /** dünün deneme sayısı (1 temiz gün, ≥ 2 zor gün) */
  yTries?: Range;
  /** dünün başarısız denemelerinin Fesih nedenleri: biri tutsun */
  yKiller?: string[];
  /** dün karşılaşılan boss'lar: biri tutsun */
  yBoss?: string[];
  /** dün devrilen boss'lar: biri tutsun */
  yBeat?: string[];
  /** dünkü seçimler: sahne → seçim (`listen`/`a`/`b`/`cut`/`quiet`), hepsi tutsun */
  yPick?: Record<string, string>;
  /** sahnenin bir önceki oynanışındaki seçim (≤ 7 gün; o sahne yeniden oynanınca tükenir), hepsi tutsun */
  prevPick?: Record<string, string>;
  /** dünkü lanet: biri tutsun */
  yCurse?: string[];
  /** dünkü gündem: biri tutsun */
  yAgenda?: string[];
  /** dünkü persona bugünkünden farklı */
  personaChanged?: boolean;
  /** dünkü ilişki değişikliği (eksen → aralık; değişmeyen eksen 0) */
  relDelta?: Record<string, Range>;
  /** kalıcı: üst üste kazanılan gün (`stats.streak`) */
  winStreak?: Range;
  /** kalıcı: boss → kaç kez devrildi (`stats.boss[t].kills`; hiç yoksa 0) */
  beaten?: Record<string, Range>;
}
/** Gün Defteri koşulları ("dün" ve önceki seçim): yalnız gün birimli kanalda, varsayılan `cd: 1` gün. */
export const DAY_COND_KEYS = [
  'yWin',
  'yTries',
  'yKiller',
  'yBoss',
  'yBeat',
  'yPick',
  'prevPick',
  'yCurse',
  'yAgenda',
  'personaChanged',
  'relDelta',
] as const satisfies readonly (keyof Cond)[];
export const COND_KEYS = [
  'mode',
  'persona',
  'tour',
  'week',
  'day',
  'fesih',
  'fesihToday',
  'tries',
  'deathStreak',
  'rel',
  'lastDeath',
  'seen',
  'notSeen',
  'flag',
  'tags',
  ...DAY_COND_KEYS,
  'winStreak',
  'beaten',
] as const satisfies readonly (keyof Cond)[];

/** Yalnız hub/cut: geçişte uygulanır (adım 5'te kullanılır; şimdilik şema). */
export type Effect = { rel: string; d: number } | { hint: string } | { flag: string } | { gift: string };

export interface Line {
  /** kalıcı metin anahtarı (`quip.pinar.hurt@mail.2`); metin düzeltilince değişmez, i18n anahtarı da bu */
  id: string;
  ch: Channel;
  /** konuşmacı: persona id, `boss:gm`, `enemy:zombie`, `murat`, `retinue:bedo`; `*` = kanalın her konuşmacısı */
  who: string;
  /**
   * Tetik / durum (ADR 0017 eki): sistemin kuyruğa yolladığı sinyal (`hurt`, `reply:zombie`, `whisper`, `intro`).
   * Yalnız `then` ile ulaşılan karşılık satırlarında `then`.
   */
  on: string;
  text: string;
  when?: Cond;
  /** öncelik bandı, büyük önce (varsayılan 0) */
  pri?: number;
  /** görüldüyse bir daha gelmez */
  once?: boolean;
  /** bant içi ağırlık (varsayılan 1) */
  w?: number;
  /**
   * Yumuşak bant (D2, CEO kararı: katı öncelik yok): bu satırın bandı yalnız bu olasılıkla tercih edilir; zar tutmazsa
   * bir alt banda bakılır (alt bant boşsa yine bu bant). Yoksa katı (1). Değer veriden (`data/lines/policy.json soft`).
   */
  soft?: number;
  /** tekrar beklemesi, kanal biriminde (bark: sn; hub, cut, bossIntro: oyun günü, ADR 0021) */
  cd?: number;
  /** karşılık satırlarının id'leri (REPLY, banter, Murat muhabbetinde kahraman cevabı) */
  then?: string[];
  fx?: Effect[];
  /** kaynağın grup adı (kimlik defteri anahtarı; `id` = grup + '.' + sıra) */
  group: string;
  /**
   * Satır kapısı varyantı (`data/lines/variants.json`): yalnız `LineRule.variant` bu olan run'ın defterinde; aynı
   * yuvanın (kanal + konuşmacı + tetik) eski satırlarının yerini alır. Kapısız defterde (`ALL_LINES`) yok.
   */
  variant?: string;
}

/** Onay kapısı olan kaynak grubu (ADR 0017 §4): `approved: false` iken satırları oyuna çıkmaz. */
export interface GateInfo {
  /** kaynak dosya (`muhabbet.json`) */
  src: string;
  approved: boolean;
  /** bu kaynağın satır grupları */
  groups: string[];
}

/** Seçicinin bağlamı: Cond alanlarının o anki değerleri. */
export interface PickCtx {
  ch: Channel;
  who: string;
  on: string;
  /** aynı konuşmacının ek kaynakları (kanal, tetik): ör. günün cümlesi = motto (`cut`) + `start` replikleri (`bark`) */
  also?: readonly (readonly [Channel, string])[];
  /** şimdi (kanal biriminde; `cd` için) */
  now?: number;
  mode?: string;
  persona?: string;
  tour?: number;
  week?: number;
  day?: number;
  fesih?: number;
  fesihToday?: number;
  tries?: number;
  deathStreak?: number;
  rel?: Record<string, number>;
  lastDeath?: string;
  flags?: ReadonlySet<string>;
  tags?: ReadonlySet<string>;
  // Gün Defteri (`day-log.ts dayFacts`; yalnız Hikâye bağlamında dolu, dalga 1)
  yWin?: boolean;
  yTries?: number;
  yKiller?: readonly string[];
  yBoss?: readonly string[];
  yBeat?: readonly string[];
  yPick?: Readonly<Record<string, string>>;
  prevPick?: Readonly<Record<string, string>>;
  yCurse?: string;
  yAgenda?: string;
  /** dünkü persona (`personaChanged` bununla bugünkü `persona`'dan çıkar) */
  yPersona?: string;
  relDelta?: Readonly<Record<string, number>>;
  winStreak?: number;
  beaten?: Readonly<Record<string, number>>;
}

/**
 * Seçicinin hafızası (çağıran verir; seçici değiştirmez).
 * - `recent` bu (kanal, konuşmacı) akışının son seçimleri, en yeni başta (`gen.freshPick` tazeliği)
 * - `seen` görülmüş satır id'leri (`once`, `seen`/`notSeen` koşulları)
 * - `at` satırın en son söylendiği an (`cd`)
 */
export interface LineMem {
  recent?: readonly string[];
  seen?: ReadonlySet<string>;
  at?: Readonly<Record<string, number>>;
  /** hiç gelmez (tükenirse susar): bu mesaide söylenen son satırlar (kahraman) */
  block?: ReadonlySet<string>;
  /**
   * `recent`'in ilk `ban` satırı gelmez, ama adayların en az biri kalır (Murat: 12; düşman lafı: havuzun yarısı).
   * 0 < ban < 1: aday sayısının bu payı (en az 1).
   */
  ban?: number;
  /**
   * önceki mesailerde söylenenler (id → yaş, 0 en yeni). Bantta söylenmemiş varsa yalnız onlar, yoksa en eskiler;
   * bandın hepsi söylenmişse ve alt bantta söylenmemiş varsa alt banda geçilir (tek satırlık etiketli havuz her gün
   * aynı satırı söyletmez).
   */
  past?: ReadonlyMap<string, number>;
  /** öncelik bantlarını yok say: bütün adaylar tek bantta (günün giriş cümlesi; eski düz havuz, D2) */
  flat?: boolean;
  /** aday süzgeci (kahraman/düşman: sosyal medya kalıbı tekrar etmesin, systems/social.ts); boş dönerse süzülmez */
  gate?: (c: readonly Line[]) => readonly Line[];
}
