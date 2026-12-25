// Kayıt şeması ve göç zinciri (ADR 0016 §3). Saf: localStorage yok, oyun kuralı yok (kural uyumu `save.ts` migrate).
// Birim testi save-migrate.test.ts; değişmez eski kayıtlar game/tests/fixtures/saves/.
import { achOf } from './achievements';
import { CAL_KEYS, emptyCal, emptyStory, type CalScope } from './calendar';
import { lineId, lineIdOf } from './gen';
import { cleanAt, cleanBook } from './lines/day-log';
import { STREAM, emptyLineSave, fesihOf, type LineSave } from './lines/memory';
import { MODE_IDS, type ModeId } from './mode';
import type { SaveData } from './save';
import { ORDER, UNLOCK, legacyUnlocked } from './unlocks';

/** Ham kayıt: JSON.parse çıktısı, alanlar bilinmez. */
export type RawSave = Record<string, unknown>;

/**
 * Göç zinciri: `MIGRATIONS[i]` kaydı şema `i + 1` → `i + 2` götürür. Saf, yerinde değiştirir ve aynı nesneyi döner;
 * eksik alanı `??=` ile doldurur (iki kez koşmak zararsız). **Asla silinmez**: silinen adım o şemadaki her kaydı yolda
 * bırakır. Yeni şema = sona yeni fonksiyon + yeni fixture (`tests/fixtures/saves/v<n>-*.json`), eskiler kalır.
 */
export const MIGRATIONS: ReadonlyArray<(d: RawSave) => RawSave> = [
  // 1 → 2: kayıt dışındaki ilerleme anahtarları kayda (değerleri `absorbLegacy` taşır; burada yalnız yer açılır)
  (d) => {
    d.prefs ??= { mode: null, pace: 'quick', persona: null };
    d.seen ??= { hero: [] };
    d.best ??= 0;
    return d;
  },
  // 2 → 3 (F5, ADR 0019): çay ocağı. Seçilen çay (yalnız sonraki mesai), pano ipuçları, Torpil için bugünkü
  // ardışık Fesih, iş arkadaşı ziyaretinin günü. Eski kayıtta hiçbiri yok: boş/sıfır. `prefs.torpil` ve
  // `seen.enemy|weapon` isteğe bağlı (yoksa Torpil açık, görülen yok); `rel.<persona>` aynı `rel` nesnesinde.
  (d) => {
    d.tea ??= null;
    d.clues ??= [];
    d.cluesNew ??= [];
    d.tries ??= 0;
    d.visitDay ??= -1;
    return d;
  },
  // 3 → 4 (F3, ADR 0017): satır hafızası eski kimlikten (metnin özeti) kalıcı kimliğe (eşleme = kimlik defteri
  // data/lines/ids.json). Sıra (yakın geçmiş) korunur; defterde olmayan kimlik olduğu gibi kalır.
  (d) => {
    mapLineHist(d.hist);
    return d;
  },
  // 4 → 5 (F4, ADR 0016 §2): mod ve tempo ayrı. `prefs.mode` eskiden başlık seçicisinin ham değeriydi
  // ('quick' | 'full' | 'ot'); artık mod kimliği ('survivor' | 'overtime'), Kısa/Tam yalnız `prefs.pace`. Tempo
  // değişmez (run'lar eskiden de `prefs.pace` ile oynanırdı).
  (d) => {
    if (isObj(d.prefs)) d.prefs.mode = prefMode(d.prefs.mode);
    return d;
  },
  // 5 → 6 (D2, ADR 0017): tek satır hafızası. `hist`'in satır katmanları `lines.hist` akışlarına (anahtar
  // systems/lines/memory.ts STREAM); `intro` katmanı metin yerine kimlik tutar; gün içi sahnelerin görüldü listesi
  // (`seenMid`) `lines.seen`'e `mid:<sahne>` işaretiyle. Satır olmayan katmanlar (mood, curse, agenda…) `hist`'te kalır.
  (d) => {
    moveLineHist(d);
    return d;
  },
  // 6 → 7 (F2A, ADR 0018 §6): boss karşılaşma sayacı (VS girişi; 2. karşılaşmadan sonra kısa sürüm). Eski kayıtta
  // yalnız "görüldü" listesi (`seenBoss`) var: her görülen tür 1 karşılaşma sayılır (bir sonraki giriş yine tam).
  (d) => {
    if (!isObj(d.bossMet)) d.bossMet = Object.fromEntries(strList(d.seenBoss).map((t) => [t, 1]));
    return d;
  },
  // 7 → 8 (F4H, ADR 0016 §3): Hikâye ile Survivor ayrı takvim. Eski kayıtta tek takvim vardı; üst düzey alanlar
  // Survivor'un kalır. Hikâye oynanmış kayıtta (Hikâye sonu `finaleBy: 'story'`, panoda ipucu ya da tur) takvim
  // Hikâye'ye de kopyalanır (iki kapsam da kaldığı yerden; ayırt edilemeyen ilerleme kaybolmaz), yoksa Hikâye
  // Pazartesi'den. Hikâye sonu `finale`'den `story.done`'a taşınır: Survivor finali (R20) yeniden açılabilir.
  (d) => {
    if (!isObj(d.story)) d.story = { done: null };
    if (!isObj(d.cal)) d.cal = storyStarted(d) ? { of: 'story', ...pick(d, CAL_KEYS) } : emptyCal();
    if (d.finaleBy === 'story') {
      if (isObj(d.story) && !d.story.done && (d.finale === 'kal' || d.finale === 'istifa'))
        d.story.done = d.finale;
      delete d.finale;
    }
    delete d.finaleBy;
    return d;
  },
  // 8 → 9 (F5O): VS sayacı mod başına (`story:can`). Eski düz sayaç (`can: 3`) mod bilmiyordu ve çoğu F5M öncesi
  // kartı saymıştı: düşer (her boss her modda bir kez daha tam girişle gelir; ilerleme kaybı yok, yalnız kart süresi).
  (d) => {
    if (isObj(d.bossMet))
      d.bossMet = Object.fromEntries(Object.entries(d.bossMet).filter(([k]) => k.includes(':')));
    return d;
  },
  // 9 → 10 (F6B, Cenk 2026-12-10): tek tempo; tam mesai ve Öğle Arası oyundan silindi. Tempo tercihi `prefs.pace`
  // (Kısa/Tam) ve tam mesai kazanç sayacı `fullWins` düşer: her kazanç zaten `wins`'te (kısa mesai hedefi artık
  // `wins` sayar, eski tam mesai kazançları da dahil). Öğle Arası'nın ilk-kez ipucu bayrağı (`tips` 'ogle') düşer.
  // Başka ilerleme etkilenmez.
  (d) => {
    if (isObj(d.prefs)) delete d.prefs.pace;
    delete d.fullWins;
    if (Array.isArray(d.tips)) d.tips = d.tips.filter((x) => x !== 'ogle');
    return d;
  },
  // 10 → 11 (T20, ADR 0021): Gün Defteri `lines.days` (takvim başına son 7 oyun günü) ve gün birimli `cd` anları
  // `lines.at`. Eski kayıt boş defterle başlar (geriye dönük doldurma yok: `secim` gün sonunda silinmişti); ilk gün
  // "dün" koşulları tutmaz. Şema artışı: eski sürüm sekmesi yeni kaydı kilitli tanısın, defteri ezmesin.
  (d) => {
    if (isObj(d.lines)) d.lines.days ??= {};
    return d;
  },
  // 11 → 12 (Survivor 2. aşama, survivor-mode.md §7.2): Teklif Paketi. Fiyat ve tavanlar değişti; eski fiyatla
  // (`base × 1,6^k`, OLD_UPG) harcanan ₺ eksiksiz iade edilir, rütbeler sıfırlanır (bilinmeyen eski id 0 ₺). İade
  // tutarı bir kez gösterilecek bant için `offer.refund`'a yazılır; yeni alımlar `offer.paid` defterine (tam iade).
  // Esnek Kadro iade edildiği için ikiz Kıdem'e döner. Başarım dosyası `ach` (systems/achievements.ts) yoksa boş.
  // Başarım dosyası `ach` (systems/achievements.ts) açılır: o an eski sayaç koşuluyla açık personalar `keep`'e (Survivor
  // başarım rejiminde kazanılmış persona kapanmaz; Murat kendi hediyesiyle kalır). Boş `up` → ₺ dokunulmaz.
  // İki kez koşmak zararsız.
  (d) => {
    if (!isObj(d.ach)) {
      const a = achOf({});
      a.keep = legacyOpen(d);
      d.ach = a;
    }
    if (!isObj(d.up) || Object.keys(d.up).length === 0) return d;
    const back = oldUpgSpend(d.up);
    d.gold = num(d.gold, 0) + back;
    d.up = {};
    if (isObj(d.twin)) d.twin = { kidem: 'kidem' };
    const o = isObj(d.offer) ? d.offer : {};
    d.offer = { paid: 0, off: [], ...(back > 0 ? { refund: num(o.refund, 0) + back } : {}) };
    return d;
  },
  // 12 → 13 (Survivor 3. aşama, survivor-mode.md §8): Aday Beyan Formu. Kademe k, K(k−1) ile 18:00'e ulaşınca açılır;
  // formdan önce 18:00'e ulaşmış aday K0'ı geçmiştir → tek mekânda (`acik`, donmuş) K1 açık. Mekân id'si göçte sabit
  // (survivor.json değişse de 13. şema aynı). Formu olan ya da hiç bitirmemiş kayda dokunulmaz; iki kez koşmak zararsız.
  (d) => {
    if (isObj(d.form)) return d;
    const done = isObj(d.iv) ? num(d.iv.done, 0) : 0;
    if (done > 0) d.form = { pick: {}, open: { acik: 1 }, first: {} };
    return d;
  },
];

/**
 * Şema 11'deki Özlük fiyat tablosu (upg.json `base`/`max`, 2026-12-17), göç için DONMUŞ: upg.json değişse de 12.
 * şema iadesi aynı kalır. Fiyat `Math.round(base × 1,6^k)`, k = alınan rütbe (0'dan).
 */
export const OLD_UPG: Readonly<Record<string, readonly [base: number, max: number]>> = {
  sigorta: [60, 5],
  yemek: [70, 5],
  yol: [60, 5],
  prim: [80, 5],
  kidem: [80, 5],
  esnek: [80, 5],
  premium: [50, 5],
  reroll: [120, 3],
  rapor: [300, 1],
  zimmet: [250, 1],
  kapsam: [150, 3],
  atla: [100, 1],
};
/** Eski sayaç koşuluyla açık personalar (şema 12 göçü; ham kayıt, bozuk sayaç 0). Murat hariç (kendi hediyesi). */
export function legacyOpen(d: RawSave): string[] {
  const v = {
    fesih: num(d.fesih, 0),
    runs: num(d.runs, 0),
    wins: num(d.wins, 0),
    friWins: num(d.friWins, 0),
    bestKills: num(d.bestKills, 0),
    bestPay: num(d.bestPay, 0),
    gifts: strList(d.gifts),
  } as unknown as SaveData;
  return ORDER.filter((id) => id !== 'murat' && UNLOCK[id] && legacyUnlocked(id, v));
}
/** Eski fiyatla `up`'a harcanan ₺ (rütbe tavanla sınırlı, bozuk değer 0) */
export function oldUpgSpend(up: unknown): number {
  if (!isObj(up)) return 0;
  let sum = 0;
  for (const [id, v] of Object.entries(up)) {
    const def = OLD_UPG[id];
    if (!def) continue;
    const lv = Math.min(def[1], Math.max(0, Math.floor(num(v, 0))));
    for (let k = 0; k < lv; k++) sum += Math.round(def[0] * Math.pow(1.6, k));
  }
  return sum;
}

/** Eski tek takvimli kayıtta Hikâye oynanmış mı (8. şema göçü): Hikâye sonu, pano ipucu ya da tur izi. */
const storyStarted = (d: RawSave) =>
  d.finaleBy === 'story' || (Array.isArray(d.clues) && d.clues.length > 0) || d.tour !== undefined;
const pick = (d: RawSave, keys: readonly string[]) => Object.fromEntries(keys.map((k) => [k, d[k]]));

/**
 * Kayıtlı mod kimliği (`prefs.mode`, schema 5): eski seçici değeri çevrilir ('quick' | 'full' → Survivor, tempo
 * `prefs.pace`), bilinen mod kimliği kalır (Hikâye Faz 4'te), bilinmeyen → null. Cenk 2026-12-18: Fazla Mesai ayrı mod
 * değil (18:00 "Kal?" uzantısı): eski 'overtime' / 'ot' tercihi → Survivor (normalize her yüklemede; şema artmaz,
 * `ot.*` rekor ve başarım alanları aynen kalır).
 */
export function prefMode(v: unknown): ModeId | null {
  if (v === 'quick' || v === 'full' || v === 'ot' || v === 'overtime') return 'survivor';
  return (MODE_IDS as readonly unknown[]).includes(v) ? (v as ModeId) : null;
}

/** Değerleri satır kimliği olan geçmiş katmanları (`hist` anahtarı `katman:…`; speech, muhabbet, overtime, boss-lead). */
export const LINE_LAYERS = [
  'hero',
  'murat-hand',
  'murat-sr',
  'murat',
  'ot',
  'lead.join',
  'lead.flee',
] as const;
/** Satır katmanlarındaki eski kimlikleri kalıcı kimliğe çevir (yerinde; iki kez koşmak zararsız). */
export function mapLineHist(hist: unknown) {
  if (!isObj(hist)) return;
  for (const [k, v] of Object.entries(hist)) {
    const layer = k.slice(0, k.indexOf(':'));
    if (!(LINE_LAYERS as readonly string[]).includes(layer) || !Array.isArray(v)) continue;
    hist[k] = [...new Set(v.map((x) => (typeof x === 'string' ? lineIdOf(x) : x)))];
  }
}
/** Eski `hist` satır katmanı → akış anahtarı (schema 6). `intro` değerleri metindi: kimliğe çevrilir. */
export const LAYER_STREAM: Record<string, (rest: string) => string> = {
  hero: STREAM.hero,
  murat: () => STREAM.murat,
  'murat-hand': STREAM.hand,
  'murat-sr': STREAM.serkanReply,
  ot: STREAM.ot,
  'lead.join': (b) => STREAM.lead(b, 'join'),
  'lead.flee': (b) => STREAM.lead(b, 'flee'),
  intro: STREAM.intro,
};
/** Satır katmanlarını `lines`'a taşı (yerinde; iki kez koşmak zararsız: taşınan katman `hist`'ten silinir). */
export function moveLineHist(d: RawSave) {
  const L = isObj(d.lines) ? d.lines : emptyLineSave(),
    hist = isObj(L.hist) ? L.hist : {},
    seen = Array.isArray(L.seen) ? L.seen.filter((x): x is string => typeof x === 'string') : [];
  if (isObj(d.hist))
    for (const [k, v] of Object.entries(d.hist)) {
      const i = k.indexOf(':'),
        to = i > 0 ? LAYER_STREAM[k.slice(0, i)] : undefined;
      if (!to) continue;
      delete d.hist[k];
      if (!Array.isArray(v)) continue;
      const ids = v.filter((x): x is string => typeof x === 'string'),
        key = to(k.slice(i + 1));
      hist[key] = [...new Set(k.startsWith('intro:') ? ids.map(lineId) : ids)];
    }
  if (Array.isArray(d.seenMid))
    for (const m of d.seenMid) if (typeof m === 'string' && !seen.includes(`mid:${m}`)) seen.push(`mid:${m}`);
  delete d.seenMid;
  d.lines = { ...L, hist, seen }; // sonraki şemaların alanları (fesih, days, at) korunur: adım iki kez koşsa da aynı
}
/** Bu kodun yazdığı şema. */
export const CURRENT = MIGRATIONS.length + 1;

/** Eski sürümün kayıt dışında tuttuğu 5 ilerleme anahtarı (schema 2 ile kayda taşındı). */
export const LEGACY_KEYS = ['of_quick', 'of_mode', 'of_best', 'of_persona', 'of_hero_seen'] as const;
export type LegacyKey = (typeof LEGACY_KEYS)[number];
export type Legacy = Partial<Record<LegacyKey, string | null>>;

/** Kayıt dilimleri (ADR 0016 §3, `roguelike` §6). Bu adımda yalnız sınıflama; kod taşıması sonraki adımlarda. */
export const SLICES = {
  /** ölümle ve "yeni tur"la silinmez: açılan persona, prim, Özlük, istatistik, ilişki, hediyeler, görülenler, tercihler */
  profile: [
    'tour',
    'finale',
    'seenTut',
    'gold',
    'earned',
    'up',
    'runs',
    'wins',
    'fesih',
    'kills',
    'seenProlog',
    'seenUnlock',
    'bestKills',
    'bestPay',
    'friWins',
    'stats',
    'lastMood',
    'lastArrive',
    'seenBoss',
    'bossMet',
    'tips',
    'hist',
    'lines',
    'tutum',
    'rel',
    'gifts',
    'giftsNew',
    'evoSeen',
    'evoHint',
    'seenOpening',
    'ot',
    'iv',
    'run',
    'form',
    'venue',
    'grade',
    'zimmet',
    'twin',
    'goals',
    'offer',
    'ach',
    'contract',
    'prefs',
    'seen',
    'best',
  ],
  /**
   * Takvim ve Hikâye: üst düzey `day/next/lastTwist/tries` oynanan kapsamın takvimi, `cal` öteki (F4H,
   * systems/calendar.ts), `story` Hikâye sonu; "yeni tur" yalnız Hikâye takvimini sıfırlar. `finale` Survivor'un (profil).
   */
  story: ['day', 'next', 'lastTwist', 'clues', 'cluesNew', 'tries', 'story', 'cal'],
  /** bugünün durumu: gün sonunda temizlenir (`applyDayEnd`; ADR'de `applyResult`; çay `hub.ts hubAfterShift`) */
  today: ['morn', 'agenda', 'curse', 'dayPick', 'secim', 'tea', 'visitDay'],
} as const satisfies Record<string, readonly (keyof SaveData)[]>;
export type SliceKey = (typeof SLICES)[keyof typeof SLICES][number];
/** Her kayıt alanı bir dilimde (yalnız `schema` dışarıda). Yeni alan eklenince typecheck burada kırılır. */
type Unsliced = Exclude<keyof SaveData, SliceKey | 'schema'>;
export const ALL_SLICED: [Unsliced] extends [never] ? true : Unsliced = true;

/** Boş kayıt (bugünkü şema). Her çağrı yeni nesne. */
export const defaults = (): SaveData => ({
  schema: CURRENT,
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
  friWins: 0,
  prefs: { mode: null, persona: null },
  seen: { hero: [] },
  best: 0,
  tea: null,
  clues: [],
  cluesNew: [],
  tries: 0,
  visitDay: -1,
  lines: emptyLineSave(),
  bossMet: {},
  story: emptyStory(),
  cal: emptyCal(),
});

const isObj = (v: unknown): v is RawSave => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Doğrulama: kayıt düz bir nesne mi (dizi, sayı, null değil). Gerisini `normalize` onarır. */
export const valid = (v: unknown): v is RawSave => isObj(v);

/** Kaydın şeması: alan yok ya da pozitif tam sayı değilse 1 (ilk yayınlanan, sürümsüz kayıt). */
export function schemaOf(d: RawSave): number {
  const s = d.schema;
  return typeof s === 'number' && Number.isInteger(s) && s >= 1 ? s : 1;
}

/** Ayrıştır: geçersiz JSON ya da düz nesne olmayan kayıt → null. */
export function parse(text: string | null): RawSave | null {
  if (text === null || text === '') return null;
  try {
    const v: unknown = JSON.parse(text);
    return valid(v) ? v : null;
  } catch {
    return null;
  }
}

/** Zinciri koş: şema < CURRENT ise adım adım. Şema > CURRENT ise dokunmaz (yazma kilidi `loadSave`'de). */
export function runChain(d: RawSave): RawSave {
  for (let s = schemaOf(d); s < CURRENT; s++) d = MIGRATIONS[s - 1](d);
  if (schemaOf(d) < CURRENT) d.schema = CURRENT;
  return d;
}

const NUMS = [
  'day',
  'gold',
  'earned',
  'runs',
  'wins',
  'fesih',
  'kills',
  'bestKills',
  'bestPay',
  'friWins',
  'best',
  'tries',
  'visitDay',
] as const;
const num = (v: unknown, dflt: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : dflt;
};
const strOrNull = (v: unknown) => (typeof v === 'string' ? v : null);
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/**
 * Temel alanların türünü onar: sayı NaN/boş/sayı olmayan string → varsayılan (sayı string'i sayıya), dizi değilse
 * `[]`, nesne değilse varsayılan. Bilinmeyen alanlar ve isteğe bağlı alanlar (`stats`, `rel`, `ot`…) olduğu gibi kalır:
 * onları kendi modülleri NaN korumalı okur. Geçerli kayıtta hiçbir şeyi değiştirmez.
 */
export function normalize(d: RawSave): SaveData {
  const o = { ...defaults(), ...d } as unknown as RawSave,
    base = defaults();
  for (const k of NUMS) o[k] = num(o[k], base[k]);
  for (const k of ['seenTut', 'seenProlog'] as const) o[k] = !!o[k];
  for (const k of ['next', 'lastTwist'] as const) o[k] = strOrNull(o[k]);
  if (!isObj(o.up)) o.up = {};
  if (!Array.isArray(o.seenUnlock)) o.seenUnlock = [];
  const p = isObj(o.prefs) ? o.prefs : {};
  o.prefs = {
    mode: prefMode(p.mode),
    persona: strOrNull(p.persona),
    // schema 3: Murat'ın Torpili ayarı; yoksa açık (alan yazılmaz), yalnız boolean korunur
    ...(typeof p.torpil === 'boolean' ? { torpil: p.torpil } : {}),
  };
  o.tea = strOrNull(o.tea);
  for (const k of ['clues', 'cluesNew'] as const) o[k] = [...new Set(strList(o[k]))];
  o.tries = Math.max(0, Math.floor(o.tries as number));
  const s = isObj(o.seen) ? o.seen : {};
  o.seen = { ...s, hero: strList(s.hero) };
  const ln = isObj(o.lines) ? o.lines : {};
  o.lines = {
    hist: isObj(ln.hist)
      ? Object.fromEntries(Object.entries(ln.hist).map(([k, v]) => [k, [...new Set(strList(v))]]))
      : {},
    seen: [...new Set(strList(ln.seen))],
    ...(isObj(ln.fesih) ? { fesih: fesihOf(ln as Partial<LineSave>) } : {}),
    // schema 11: Gün Defteri ve gün damgaları; bozuk kayıt düşer, takvim başına en çok 7 (lines/day-log.ts)
    ...(ln.days !== undefined ? { days: cleanBook(ln.days) } : {}),
    ...(ln.at !== undefined ? { at: cleanAt(ln.at) } : {}),
  };
  // schema 7: boss karşılaşma sayacı; bozuk değer (NaN, negatif, sayı değil) düşer, kesir aşağı
  const bm = isObj(o.bossMet) ? o.bossMet : {};
  o.bossMet = Object.fromEntries(
    Object.entries(bm)
      .map(([k, v]) => [k, Math.floor(num(v, 0))] as const)
      .filter(([, v]) => v > 0),
  );
  // schema 8: takvim kapsamı ve Hikâye sonu (F4H); bozuk park takvimi Hikâye Pazartesi'si, bilinmeyen son yok sayılır
  // (geçerli `story` nesnesi olduğu gibi: gelecek şemanın alanları korunur)
  const c = isObj(o.cal) ? o.cal : {},
    st = isObj(o.story) ? o.story : {};
  o.cal = {
    of: (c.of === 'survivor' ? 'survivor' : 'story') satisfies CalScope,
    day: Math.max(0, Math.floor(num(c.day, 0))),
    tries: Math.max(0, Math.floor(num(c.tries, 0))),
    next: strOrNull(c.next),
    lastTwist: strOrNull(c.lastTwist),
  };
  const okDone = st.done === null || st.done === undefined || st.done === 'kal' || st.done === 'istifa';
  o.story = isObj(o.story) && okDone ? o.story : { ...st, done: null };
  o.schema = schemaOf(d) > CURRENT ? schemaOf(d) : CURRENT;
  return o as unknown as SaveData;
}

/**
 * Eski anahtarları kayda kat. Anahtar varsa kayıttan yenidir (göçten sonra silinir; yine de varsa onu eski sürüm
 * ya da bir araç yazmıştır): mod/persona üzerine yazılır, rekor büyüğü, görülen kahramanlar birleşir. `of_quick`
 * (tempo) yalnız silinmek için okunur (F6B: tek tempo). `+of_best || 0`, `of_hero_seen` JSON dizi.
 * Döner: en az bir anahtar vardı mı.
 */
export function absorbLegacy(sv: SaveData, lg: Legacy): boolean {
  let any = false;
  const has = (k: LegacyKey) => {
    const v = lg[k];
    if (v === null || v === undefined) return null;
    any = true;
    return v;
  };
  has('of_quick'); // F6B: tempo yok; anahtar yalnız "vardı" sayılır (açılışta silinir)
  const m = has('of_mode'),
    p = has('of_persona'),
    b = has('of_best'),
    h = has('of_hero_seen');
  if (m !== null) sv.prefs.mode = prefMode(m);
  if (p !== null) sv.prefs.persona = p;
  if (b !== null) sv.best = Math.max(sv.best, +b || 0);
  if (h !== null) {
    let l: unknown = [];
    try {
      l = JSON.parse(h);
    } catch {
      /* bozuk liste: eski kod da boş sayardı */
    }
    for (const id of strList(l)) if (!sv.seen.hero.includes(id)) sv.seen.hero.push(id);
  }
  return any;
}

export interface Loaded {
  data: SaveData;
  /** nereden açıldı: ana kayıt, yedek (ana bozuk), yeni (ikisi de yok ya da bozuk) */
  source: 'main' | 'bak' | 'new';
  /** açılan ham kaydın şeması (yeni kayıtta CURRENT) */
  from: number;
  /** kayıt bu koddan yeni (şema > CURRENT): okunur, yazılmaz */
  locked: boolean;
  /** ayrıştırılamayan ana kayıt ham metni (`of_save_bad`'e konur; silinmez) */
  bad: string | null;
  /** bozuk yedek de vardı (iki kayıt da okunamadı) */
  badBak: string | null;
  /** eski anahtarlardan en az biri kayda katıldı */
  legacy: boolean;
  /** açılan ham metin (bir sonraki yazımda yedeğe gider) */
  raw: string | null;
}

/**
 * Açılış: ana kayıt → (bozuksa) yedek → yeni. Seçilen kayıt zincirden geçer, `normalize` edilir, eski anahtarlar
 * katılır. Kural uyumu (hediye eşiği vb.) burada değil, `save.ts` `migrate`.
 */
export function loadSave(main: string | null, bak: string | null, legacy: Legacy = {}): Loaded {
  const m = parse(main),
    b = m ? null : parse(bak),
    raw = m ?? b,
    source = m ? 'main' : b ? 'bak' : 'new',
    bad = !m && main !== null && main !== '' ? main : null,
    badBak = !m && !b && bak !== null && bak !== '' ? bak : null;
  if (!raw) {
    const data = defaults(),
      lg = absorbLegacy(data, legacy);
    return { data, source, from: CURRENT, locked: false, bad, badBak, legacy: lg, raw: null };
  }
  const from = schemaOf(raw),
    locked = from > CURRENT,
    data = normalize(locked ? raw : runChain(raw)),
    lg = absorbLegacy(data, legacy);
  return { data, source, from, locked, bad, badBak, legacy: lg, raw: m ? main : bak };
}
