// Oyun verisi prototipten (tools/export-from-prototype.mjs) JSON olarak çıkarılır.
// Tasarımcı/yazar metinleri JSON'da düzenleyebilir; kod sadece tipleri bilir.
import PERSONA_ from './persona.json';
import ROSTER_ from './roster.json';
import ENEMY_LOOK_ from './enemy-look.json';
import OPENING_ from './opening.json';
import { freshPick } from '../systems/gen';
import { BAL, type Balance, type ContractTune, type GradeStepFx } from '../systems/balance';
import { budgetNeed } from '../systems/xp-budget';
import type { BossAtkData } from '../systems/boss-attacks';
import type { DashDef } from '../systems/dasher';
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
import FIRED_ from './fired.json';
import DAYRULE_ from './dayrule.json';
import DAYS_ from './days.json';
import UPG_ from './upg.json';
import TWISTS_ from './twists.json';
import NEXTFX_ from './nextfx.json';
import NEXTFX_SHORT_ from './nextfx-short.json';
import BOSSC_ from './bossc.json';
import BOSSMOD_ from './bossmod.json';
import BOSS_ATK_ from './boss-attacks.json';
import EVENTS_ from './events.json';
import MORNING_ from './morning.json';
import EVENING_ from './evening.json';
import EVENING_FRI_ from './evening_fri.json';
import MID_ from './mid.json';
import ARRIVE_ from './arrive.json';
import DOSSIER_ from './dossier.json';
import AGENDA_ from './agenda.json';
import ULTI_ from './ulti.json';
import CHOICES_ from './choices.json';
import FAZ2_ from './faz2.json';
import FAZ3_ from './faz3.json';
import GRADE_ from './grade.json';
import F3_GOALS_ from './goals.json';
import F3_TADIL_ from './tadil.json';
import F3_CONTRACT_ from './contract.json';
import F3_DAILY_ from './daily.json';
import F3_DARK_ from './dark.json';
import OVERTIME_ from './overtime.json';
import BOSS_LEAD_ from './boss-lead.json';
import GOLD_ from './gold.json';
import SOCIAL_ from './social.json';
import SURVIVOR_ from './survivor.json';
import OFFER_ from './offer.json';

export type PersonaId =
  | 'pinar'
  | 'mahmut'
  | 'ibo'
  | 'serkan'
  | 'hale'
  | 'huseyin'
  | 'erhan'
  | 'mehmet'
  | 'timur'
  | 'nuri'
  /** gizli persona (FK2, Cenk 2026-12-03): Faz E ilişki Murat +10 → hediye `murat10` açar (systems/unlocks.ts) */
  | 'murat';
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
  /** çay (pickup) iyileştirme çarpanı (Murat Bey 2) */
  teaMul?: number;
  revive?: number;
  /** dirilince azami canın bu oranıyla kalkar (yoksa 0,6; Mahmut, FS3 denge) */
  reviveHp?: number;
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
  /** Faz 2 R10 Tadil Onayı: sv3'te iki dal (A/B), `systems/weapons.ts` okur; ad/desc Cenk onaylı, oyuncuya `faz2.json approved` ile çıkar */
  mods?: Record<'a' | 'b', ModDef> & Partial<Record<'c' | 'd', ModDef>>;
  /** Lodos/Poyraz nişan konisi (derece, toplam açı; T26 `systems/aim.ts coneAim`): baktığı yönde ±coneDeg/2 */
  coneDeg?: number;
  [k: string]: unknown;
}
/** Tadil dalı / imza değiştirici verisi (ad/açıklama onaylı metin) */
export interface ModDef {
  fx: ModFx;
  name?: string;
  desc?: string;
}
/**
 * Tadil dalı (R10) / imza değiştirici (Faz D, `kits.json`): a = m1, b = m2 (bugünkü Tadil), c = m3, d = m4
 * (yalnız imza silahında).
 */
export type Branch = 'a' | 'b' | 'c' | 'd';
/**
 * Tadil dal etkisi (R10, docs/design/faz2-systems.md §3). Hepsi isteğe bağlı; çarpan yoksa 1, ek yoksa 0.
 * Ataş: `n`, `dmgMul`, `pierceAdd`, `spd` (A) · `bounce` px yarıçap, sekme = pierce (B).
 * Latte: `puddleR` (× sıçrama r), `puddleLife` sn, `puddleDmg` (× hasar, tik), `slow` (A) · `hopR` px, `hopDmg` (B).
 * Faks: `pushMul`, `stun`, `dmgMul` (A) · `rings` (R çarpanları), `gap` sn, `dmgMul`, `pushMul` (B).
 * Excel: `jAdd`, `decay` sıçrama başına (A) · `j`, `stun` sn, `dmgMul`, `cdMul` (B).
 * Faz 3 R18. Kartvizit: `aim` (kartlar en yakınlara, rastgele yön yok), `pierceAdd` (A) · `nMul`, `dmgMul`, `cdMul` (B).
 * Legacy: `lifeMul` (iz ömrü ×), `rMul`, `dmgMul` (A) · `burst` sn (iz yerine ayak dibinde patlama), `rMul`, `dmgMul` (B).
 * Kaşe: `n` (damga sayısı sabit), `rMul`, `stunAdd` sn (boss hariç), `dmgMul`, `cdMul` (A) · `mark` (damgalı düşmanın
 * aldığı ek hasar oranı, bütün silahlardan), `markT` sn (B).
 * Çay: `pulse` sn'de bir dışa dalga (yarıçap × `pulseR`, hasar = temel hasar × `pulseMul`), `dmgMul` alan tikine (A) ·
 * `rMul`, `dmgMul`, `slow` (alandaki oranlı yavaşlatma) (B). Semaver dalı taşır.
 * Yaka Kartı: `ring` (hat yerine 360° savuruş, yarıçap = menzil × `rMul`), `dmgMul`, `cdMul` (A) · `rMul` (hat boyu),
 * `stunFirst` sn (her yönde hattaki en yakın, boss hariç), `cdMul` (B).
 */
export interface ModFx {
  n?: number;
  dmgMul?: number;
  pierceAdd?: number;
  spd?: number;
  bounce?: number;
  puddleR?: number;
  puddleLife?: number;
  puddleDmg?: number;
  slow?: number;
  hopR?: number;
  hopDmg?: number;
  pushMul?: number;
  stun?: number;
  rings?: number[];
  gap?: number;
  jAdd?: number;
  decay?: number;
  j?: number;
  cdMul?: number;
  aim?: boolean;
  nMul?: number;
  lifeMul?: number;
  rMul?: number;
  burst?: number;
  stunAdd?: number;
  mark?: number;
  markT?: number;
  pulse?: number;
  pulseMul?: number;
  pulseR?: number;
  ring?: boolean;
  stunFirst?: number;
  /**
   * Faz D imza değiştiricileri (m3/m4). Latte: `line` (bardak inmez, hat boyunca delerek uçar; `linePierce`, `lineSpd`
   * px/sn, `lineLen` px), `crowd` (hedef en kalabalık nokta; `crowdR` px komşuluk). Faks: `pile` sn (halka alanında
   * kâğıt yığını: hasarsız, `pileSlow` yavaşlatma, yarıçap × `pileR`). Legacy: `link` (izdeki başka her düşman başına
   * tik hasarı +oran, en çok `linkCap` düşman), `fuse` sn (iz susar, sonra × `fuseMul` patlar). Kartvizit: `boom`
   * (geri döner), `conv` sn (vurulan sıradan düşman taraf değiştirir; boss hariç).
   */
  line?: boolean;
  linePierce?: number;
  lineSpd?: number;
  lineLen?: number;
  crowd?: boolean;
  crowdR?: number;
  pile?: number;
  pileSlow?: number;
  pileR?: number;
  link?: number;
  linkCap?: number;
  fuse?: number;
  fuseMul?: number;
  boom?: boolean;
  conv?: number;
  /**
   * Faz D3 imza değiştiricileri. Sessize Al: `aura` (sürekli halka; sayı cdMul/dmgMul/rMul), `notifyStun` sn (bildirim
   * düşmanlarını dondurur), `clearBul` (değdiği düşman mermisini siler). Gruba Yaz: `grow` (iletim başı hasar çarpanı,
   * yoksa 1,15), `lastBoom` px + `lastMul` (son halka patlar), `ccSlow`/`ccT`/`ccR` (iletilen ve yanındaki yavaşlar).
   * Lodos: `wall` (savrulan `wallR` px içindekine çarpar: ikisine hasar × oran), `tail`/`tailT` (oyuncuya hız),
   * `reflect` (boss mermisini geri savurur). Kopyalar: `follow` (seni izler), `burnMul`/`burnR` (süre bitince patlar),
   * `lure` sn (boss kopyayı hedefler); `nMul`/`lifeMul` (iki kopya, yarı süre). Avuç İçi: `triple`/`tripleMul` (aynı
   * hedefe n darbe, sıçrama yok), `shove` px + `stunT` (sıçrama yok, itme + sersem), `stand`/`standMul` (dururken şok
   * halkası). Gül: `conv` (büyülenen taraf değiştirir), `fan`/`fanArc` (yelpaze), `pull` px (isabette yakındakiler
   * çekilir).
   */
  aura?: boolean;
  notifyStun?: number;
  clearBul?: boolean;
  grow?: number;
  lastBoom?: number;
  lastMul?: number;
  ccSlow?: number;
  ccT?: number;
  ccR?: number;
  wall?: number;
  wallR?: number;
  tail?: number;
  tailT?: number;
  reflect?: boolean;
  follow?: boolean;
  burnMul?: number;
  burnR?: number;
  lure?: number;
  triple?: number;
  tripleMul?: number;
  shove?: number;
  stunT?: number;
  stand?: number;
  standMul?: number;
  fan?: number;
  fanArc?: number;
  pull?: number;
}
export interface Passive {
  name: string;
  icon: string;
  desc: string;
  /**
   * Sayılı kart (R2): SV başına etki. `per` birimi `unit` ('%' ya da '/sn'); `mul` = çarpımsal ((1+per/100)^SV,
   * Çift Espresso). `GameScene.recompute` aynı sayıyı okur (tek kaynak). `stat` yalnız katalog/araç için ad.
   */
  num: { stat: string; per: number; unit: '%' | '/sn' | ''; mul?: boolean };
  /**
   * S3 (2026-12-19): yalnız `tierRules` profilinde `ivPas` açık run'da (Mülakat Günü) havuzda (Adet, Azami Can, Süre,
   * Mermi Hızı, Zırh, Şans). Diğer run'larda terfi kartına çıkmaz: Hikâye/Fazla Mesai bayt bayt eski. `unit` '' = düz
   * sayı (Adet).
   */
  iv?: boolean;
  /** kademe tavanı (yoksa run'ın pasif kademesi; Adet 2) */
  max?: number;
}
/** takaslı pasif ekseni (R8) → `GameScene.recompute` alanı: dmg→dmgMul, hp→maxHp, area→areaMul, cd→cdMul, regen toplanır */
export type TradeAxis = 'dmg' | 'hp' | 'magnet' | 'area' | 'spd' | 'cd' | 'dtk' | 'regen';
/** takaslı pasif (R8, `pd.json` `trade`): SV başına artı ve eksi; çarpan `1 + v × sv`. Ad/desc Cenk onaylı; oyuncuya `faz2.json approved` ile çıkar. */
export interface TradePassive {
  icon: string;
  max: number;
  trade: { plus: Partial<Record<TradeAxis, number>>; minus: Partial<Record<TradeAxis, number>> };
  name?: string;
  desc?: string;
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
  /** El Kitabı / katalog satırı (onaylı metin) */
  line?: string;
  /** sprite çarpım rengi #rrggbb (yer tutucu görünüm; Artist çizene kadar) */
  tint?: string;
  /** atılan düşman davranışı (systems/dasher.ts; Survivor gap §2.B) */
  dash?: DashDef;
}
export interface Evo {
  w: string;
  p: string;
  to: string;
  txt: string;
  /**
   * S2 (2026-12-18): yalnız Mülakat Günü run'ında var olan tarif. Diğer run'larda (Hikâye, Fazla Mesai, mülakatsız
   * Survivor, Vaka, eğitim) `mode-ban.ts banOf` bu evrimi yasak kümesine koyar: terfi kartı, rozet, ağırlık, tarif ve
   * hedef sayısı bayt bayt eski.
   */
  iv?: boolean;
  /** S3 §1.3: tierRules/banRules `ivP` açık run'da (Mülakat) eş pasif `p` yerine bu (diğer run'larda `p` aynı) */
  ivP?: string;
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
  /** Hikâye/Fazla Mesai Özlük etkisi, rütbe başına (systems/offer.ts `storyFx`; yoksa etkisiz) */
  fx?: OfferFx;
}
/**
 * Kalem etkisi, rütbe başına (systems/offer.ts): hp düz can, hpPct azami can oranı, spd hız, regen sn'de can, magnet
 * toplama alanı, dmg hasar, dtk alınan hasar azalması, revive dirilme, reroll / kapsam / atla kart araçları, ulti dolum,
 * xp puan, pay ₺. Yoksa 0.
 */
export type OfferFxKey =
  | 'hp'
  | 'hpPct'
  | 'spd'
  | 'regen'
  | 'magnet'
  | 'dmg'
  | 'dtk'
  | 'revive'
  | 'reroll'
  | 'kapsam'
  | 'atla'
  | 'ulti'
  | 'xp'
  | 'pay';
export type OfferFx = Partial<Record<OfferFxKey, number>>;
/** Survivor Teklif Paketi kalemi (`offer.json`; survivor-mode.md §7.2) */
export interface OfferItem {
  name: string;
  icon: string;
  max: number;
  base: number;
  fx: OfferFx;
  /** açan başarım id'si (goals.json survivor); yoksa baştan açık */
  lock?: string;
}
export interface OfferData {
  approved: boolean;
  fee: { base: number; growth: number };
  cap: OfferFx;
  items: Record<string, OfferItem>;
  /** onaylı metin (approved false → systems/offer.ts NEUTRAL) */
  text: Record<string, string>;
}
/** Faz 2 Özlük kalemi (R11: Kapsam Dışı, Atla); `upg.json`'da `faz2: true`, ad/desc Cenk onaylı, oyuncuya `faz2.json approved` ile çıkar */
export interface F2Upgrade {
  icon: string;
  max: number;
  base: number;
  faz2: true;
  name?: string;
  desc?: string;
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
  /**
   * Sabit twist (F4B, Hikâye dilimi): rastgele havuza girmez; bu mod + persona + hafta + günde (0 Pzt … 4 Cum)
   * kazanınca gelir, `clue` panoya eklenir, satır hafızasına `twists.<id>` görüldü yazılır.
   */
  fixed?: {
    mode: string[];
    persona: string[];
    week: number;
    day: number;
    clue?: string;
    /** dilim kapalıyken rastgele havuzda da kalır (F4E `murat`: bugünkü twist); yoksa yalnız sabit */
    pool?: boolean;
    /** ertesi ocakta Murat yok: tezgâhta otomat + açık defter (F4E E4) */
    away?: boolean;
  };
}

/** Gün içi olay (prototipteki EVENTS). Eylem yapılır, varsa ardından banner gösterilir; `mid` önce oynanacak ara sahne. */
export interface DayEvent {
  t: number;
  /** `cut`: yalnız ara sahne (`mid`), eylem yok (F4E Hikâye sabah duyurusu) */
  /** `iv`: Survivor mülakat günü imza olayı (survivor.json events, `id`); `elite`: elit doğuşu (ADR 0022) */
  do: 'banner' | 'ring' | 'storm' | 'hediye' | 'onay' | 'boss' | 'murat' | 'end' | 'cut' | 'iv' | 'elite';
  /** imza olay id'si (`iv`) */
  id?: string;
  /** boss can çarpanı (mülakatçı, survivor.json bosses.finalHp) */
  hp?: number;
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
  /**
   * T21: boss sırasında ertelenir ama düşmez (sıraya girer; systems/boss-hush.ts `keepsEvent`). Kodla eklenen
   * ilerleme/hikâye kartları için (FISILTI, YENİ hediye, BUGÜNÜN KURALI); tür listesi `KEEP_DO`'da.
   */
  keep?: boolean;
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
  /** bu panelin ilerleme düğmesi yazısı (yoksa "Devam"; F4E kalem dokunuşu) */
  btn?: string;
  alarm?: number;
  clk?: string;
  walk?: number;
  /** hava bindirmesi: rain / sun (sabah yolu) */
  wx?: string;
}

export const PERSONA = PERSONA_ as Record<PersonaId, Persona>;
export const ROSTER = ROSTER_ as Record<RosterId, RosterEntry>;
/** Düşman v2 görüntü ayarları (art/enemy-look.ts, systems/corpses.ts): yalnız çizim. */
export const ENEMY_LOOK = ENEMY_LOOK_ as {
  fps: Record<string, number>;
  /** çapası kare ortası olan tipler (tools/enemy-atlas.mjs) */
  mid: string[];
  corpse: { cap: number; hold: number; fade: number; max: number; depth: number };
  hit: { gap: number };
};
/** Açılış metinleri (docs/ux/opening-and-character-select.md): yükleme satırları, kapak duyuru bandı, komutlar. */
export interface Opening {
  boot: string[];
  ticker: string[];
  prompt: string;
  tickerHead: string;
  selectHead: string;
  lockedBtn: string;
}
export const OPENING = OPENING_ as Opening;
export const WD = WD_ as unknown as Record<string, Weapon>;
/** düz pasifler (takaslılar hariç: Faz 2 kapalıyken eski kodun gördüğü küme aynı kalır) */
/**
 * Pasif açıklamasındaki `{v}` (T30g): SV başına etkinin mutlak değeri `num.per`'den (yüzde tam sayı, /sn bir ondalık;
 * kart sayı çipiyle aynı yuvarlama). Sayı denge verisi, cümle onaylı metin: sayı değişince metin elle düzeltilmez.
 */
export function pasDesc(desc: string, n: Passive['num'] | undefined): string {
  if (!n || !desc.includes('{v}')) return desc;
  const k = n.unit === '/sn' ? 10 : 1,
    v = Math.round(Math.abs(n.per) * k) / k;
  return desc.replace('{v}', v.toLocaleString('tr-TR', { maximumFractionDigits: 1 }));
}
export const PD = Object.fromEntries(
  Object.entries(PD_ as Record<string, Passive | object>)
    .filter(([, v]) => !('trade' in v))
    .map(([id, v]) => [id, { ...v, desc: pasDesc((v as Passive).desc, (v as Passive).num) }]),
) as Record<string, Passive>;
/**
 * Pasif açıklaması kademe değeri `k` katıyla (S3 `tierRules.pasK`: Mülakat'ta ortak pasifin kademe etkisi küçülür,
 * metindeki sayı gerçeği söylesin). `k` 1 ya da pasif yoksa `PD[id].desc` aynen.
 */
export function pasDescK(id: string, k = 1): string {
  const raw = (PD_ as unknown as Record<string, Passive>)[id];
  if (!raw || !PD[id] || k === 1 || !raw.num) return PD[id]?.desc ?? '';
  const n = raw.num,
    per = n.mul ? (Math.pow(1 + n.per / 100, k) - 1) * 100 : n.per * k;
  return pasDesc(raw.desc, { ...n, per });
}
/** takaslı pasifler (R8); yalnız Faz 2 açıkken teklif edilir (`systems/faz2.ts`) */
export const TRADE = Object.fromEntries(
  Object.entries(PD_ as Record<string, object>).filter(([, v]) => 'trade' in v),
) as Record<string, TradePassive>;
export const ED = ED_ as Record<string, EnemyDef>;
export const EVOS = EVOS_ as Evo[];
export const SAY = SAY_ as Record<string, string[]>;
/**
 * Sosyal medya kalıp etiketleri (`social.json`): satırlar quip/reply/say/overtime havuzlarındadır; burası yalnız hangi
 * satırın hangi kalıptan ("Her gün her gün", "FW: FW: FW:"…) olduğunu söyler. Kota: systems/social.ts.
 */
export const SOCIAL = SOCIAL_ as {
  approved: boolean;
  patterns: Record<string, { name: string; lines: string[] }>;
};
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
  /** Hikâye normal sonu "Defter + kilitli kapı" ve gerçek son panelleri (F4E; sıralama systems/story-arc.ts) */
  normal: CutPanel[];
  gercek: CutPanel[];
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
/** Kovulma kartının bir satırı (T25a, onaylı: approvals/2026-12-12-kovulma-karti.json): kovan (`w`), söz (`s`, ≤ 60),
 * fesih gerekçesi (`g`, ≤ 70; "Fesih gerekçesi:" etiketi sahnede sabit). */
export interface FiredCard {
  w: string;
  s: string;
  g: string;
}
/** Kovulma kartı havuzları (seçim: systems/fired.ts `pickFired`). */
export interface FiredData {
  /** öldüren düşman/boss tipi (`GameScene.killer`) */
  by: Record<string, FiredCard[]>;
  /** öldüğün bölge (kat planı kapı simgesi adı: elevator, meeting, kitchen, manager, print, server, storage, stairs) */
  zone: Record<string, FiredCard[]>;
  time: Record<'sabah' | 'ogle' | 'aksam', FiredCard[]>;
  gen: FiredCard[];
  persona: Partial<Record<string, FiredCard[]>>;
  /** Fesih tutanağı kapanışı (T28b, onaylı: approvals/2026-12-12-kovulma-kapanis.json; seçim systems/fired.ts
   * `closeLines`): `LOSE[killer]` + kapanış (ölüm saatinin dilimi ya da genel) + yarın satırı. Boş havuz → satır yok. */
  close: {
    gen: string[];
    time: Record<'sabah' | 'ogle' | 'aksam', string[]>;
    tomorrow: string[];
  };
}
export const FIRED = FIRED_ as FiredData;
export const DAYRULE = DAYRULE_ as DayRule[];
export const DAYS = DAYS_ as string[];
/** Özlük kalemleri (Faz 2 ve Faz 3 kalemleri hariç: Özlük ekranı bugünkü 8 kalemi görür) */
export const UPG = Object.fromEntries(
  Object.entries(UPG_ as Record<string, object>).filter(([, v]) => !('faz2' in v) && !('faz3' in v)),
) as Record<string, Upgrade>;
/** Faz 2 Özlük kalemleri (R11); fiyat `Save.cost` ile aynı formül */
export const UPG_F2 = Object.fromEntries(
  Object.entries(UPG_ as Record<string, object>).filter(([, v]) => 'faz2' in v),
) as Record<string, F2Upgrade>;
/** Faz 3 Özlük kalemleri (R17: Başlangıç Zimmeti, Esnek Kadro); `upg.json`'da `faz3: true`, sıra = ekrandaki yer */
export const UPG_F3 = Object.fromEntries(
  Object.entries(UPG_ as Record<string, object>).filter(([, v]) => 'faz3' in v),
) as Record<string, Upgrade & { faz3: true }>;
/** `upg.json` sırası (Özlük ekranı bu sırayla dizer: Esnek Kadro Kıdem'in, Zimmet Raporlu Gün'ün ardında) */
export const UPG_ORDER = Object.keys(UPG_ as object);
export const TWISTS = TWISTS_ as Twist[];
export const NEXTFX = NEXTFX_ as Record<string, string>;
/** F6B ertesi gün etkisinin telefon çipi adı (≤12; "Ad: etki." adının kısaltması) */
export const NEXTFX_SHORT = NEXTFX_SHORT_ as Record<string, string>;
export const BOSSC = BOSSC_ as Record<string, string>;
/** Faz 2 R13 boss gündem maddesi etkisi (`bossmod.json`; sayılar Game Designer'ın) */
export interface BossModFx {
  /** can çarpanı */
  hp?: number;
  /** hız çarpanı */
  spd?: number;
  /** [her n sn, süre sn]: hedeflenemez (silah hedef seçmez, alan vurur) */
  hide?: [number, number];
  /** [adet, can oranı]: doğarken yalnız temasla vuran kopyalar */
  copies?: [number, number];
  /** [eşik, oran]: can eşiğin altına inince bir kez `oran × maxhp` geri dolar */
  regen?: [number, number];
  /** destek çağırma aralığı çarpanı */
  summon?: number;
  /** oyun-sn geç gelir */
  delay?: number;
  /** gerçek sn sonra ödülsüz çekilir */
  leave?: number;
}
export interface BossMod {
  name: string;
  line: string;
  w: number;
  /** uygun boss tipleri (yoksa hepsi) */
  only?: string[];
  fx: BossModFx;
}
export interface BossModData {
  chance: number;
  maxPerDay: number;
  /** `ertelendi`: kayan boss komşu ağır olaya bundan yakınsa madde düşer (oyun sn) */
  delayGap: number;
  mods: Record<string, BossMod>;
}
export const BOSSMOD = BOSSMOD_ as unknown as BossModData;
/** Boss saldırıları (data/boss-attacks.json; şema ve geometri systems/boss-attacks.ts, ADR 0018 §3). */
export const BOSS_ATK = BOSS_ATK_ as unknown as BossAtkData;
export const EVENTS = EVENTS_ as DayEvent[];
/**
 * İşe alışma dönemi (`balance.json` ease): ilk EASE.t oyun saniyesinde temas hasarı EASE.from'dan, doğma sıklığı
 * EASE.spawnFrom'dan 1'e çıkar.
 */
export const EASE = BAL.ease;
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
 * Seviye için gereken puan. T30g: `xp.budget.on` 1 iken seçim bütçesinden (systems/xp-budget.ts; ilk 3 kart 16 / 18 /
 * 22 sn aralıkla, sonra `gLate`'e yavaşlar). Bütçe kapalıyken (0) eski eğri: ilk seviyeler ucuz (erken indirim),
 * 4'ten sonra üslü eğri. early=false (metrobüs eğitimi) her zaman eski eğri, indirimsiz: TERFİ adımı yolcular bitince
 * gelsin. `b` yalnız test için.
 */
export const xpNeed = (l: number, early = true, b: Balance = BAL) => {
  if (early && b.xp.budget?.on) return budgetNeed(l, b.xp.budget, b.xp.salary.frac / b.xp.salary.T);
  const N = b.xp.need;
  return Math.round(
    (N.base + (l - 1) * N.lin + N.quad * Math.pow(l - 1, N.pow)) *
      (early ? Math.min(1, N.early.from + N.early.per * (l - 1)) : 1),
  );
};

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
  /** F6B telefon çipi adı (≤12; `eff` adının kısaltması) */
  short: string;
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
  /** Personel Dosyası'nda karakter seçiminde tek satır (ekip onaylı 2026-12-02) */
  file: string;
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
  /**
   * Yalnız ek kaynak (çay ocağının çayı, Murat'ın Torpili; systems/hub.ts → `mergeFx(…, ...more)`): oyuncunun verdiği
   * hasar, hızı, aldığı hasar çarpanı; ek can yenileme (/sn) mesainin ilk `regenFor` sn'sinde. Gündemde yok sayılır.
   */
  dmg?: number;
  spd?: number;
  taken?: number;
  regen?: number;
  regenFor?: number;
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
  /** F6B telefon çipi adı (≤12, başlığın kısaltması; `ui/effect-chips.ts` SHORT_MAX) */
  short: string;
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
  /** pano ipucu (hub.json clues id; F4B E5): yalnız Hikâye diliminde ve ipucunun kendi haftasında (systems/choices-fx.ts) */
  clue?: string;
  // --- Faz E (choices.json `v2`; docs/design/choices-v2.md §2, §7) ---
  /** Murat dedikodusu: günün sıradaki ilk boss'unun zaafı bugün açık; fısıltı boss'tan bu kadar gerçek sn önce */
  gossip?: number;
  /** Murat bugün bir ziyaret fazla gelir (oyun sn, 0..900) */
  teaVisit?: number;
  /** yalnız çay iyileşmesi çarpanı (simit hariç) */
  tea?: number;
  /** kahraman hızı çarpanı, `spdUntil` oyun saniyesine kadar */
  spd?: number;
  spdUntil?: number;
  /** sahnenin boss'u: bant/saldırı hasarı çarpanı (İK bandı) */
  bossCalm?: number;
  /** sahnenin boss'u öfkeli (sayılar `v2.angry`) */
  angry?: boolean;
  /** sahnenin boss'unun giriş kalkanı yok */
  noShield?: boolean;
  /** sahnenin boss'unun oyuncuya hasarı çarpanı */
  bossDmg?: number;
  /** ilişki sayacı: eksen → ±1 (`boss` = sahnenin boss'unun ekseni, `v2.relAxis`) */
  rel?: Partial<Record<RelAxis | 'boss', number>>;
  /** Gün Defteri bayrağı (ADR 0021; ömrü `data/lines/policy.json flags`): kazanılan gün sonunda yazılır */
  flag?: string;
}
/** İlişki ekseni (Faz E §3): Murat Bey, Müdürler (İK, GM, Kilitçioğlu), Bedo. */
export type RelAxis = 'murat' | 'mudur' | 'bedo';
/** Seçeneğin oyuncuya gösterimi (etki satırı, kural kartı); `bad`: etki satırındaki zarar parçalarının sırası */
export interface ChoiceShow {
  fx: string;
  bad?: number[];
  title: string;
  /** F6B telefon çipi adı (başlık > 12 karakterse; başlığın kısaltması) */
  short?: string;
  line: string;
}
/** Öfkeli boss: can, hasar, devirince prim, devirince ek zarf */
export interface AngryFx {
  hp: number;
  dmg: number;
  pay: number;
  zarf?: number;
}
/** Kalıcı hediye (Faz E §3): eşik geçilince açılır (`cold`: eşik ve altında etkin, kalıcı değil) */
export interface GiftDef {
  axis: RelAxis;
  at: number;
  /** Cenk kararı bekleyen hediye: hiç açılmaz */
  off?: boolean;
  cold?: boolean;
  name?: string;
  desc?: string;
  toast?: string;
  by?: string;
  fx: {
    firstTea?: number;
    weakFirst?: boolean;
    noGossip?: boolean;
    bar?: number;
    m55Max?: number;
    pay?: number;
    gmFri?: number;
    angry?: AngryFx & { type: string };
    ultiFill?: number;
    bedoRage?: number;
    reroll?: number;
    /** gizli persona açar (murat10 → 'murat'; systems/unlocks.ts) */
    unlock?: string;
  };
}
/** Faz E katmanı (`choices.json` `v2`): `approved: false` iken oyun eski (T10) seçim kurallarıyla. */
export interface ChoiceV2 {
  approved: boolean;
  answerMs: number;
  /** öğleden sonra sahnesi güne göre (0 = Pazartesi … 4 = Cuma) */
  days: Partial<Record<ChoiceScene, number[]>>;
  scenes: Record<
    ChoiceScene,
    {
      fx: Record<Choice, ChoiceFx>;
      show: Record<Choice, ChoiceShow> | Record<string, Record<Choice, ChoiceShow>>;
      text: ChoiceText | Record<string, ChoiceText>;
    }
  >;
  /** boss sahnesinde ilişki ekseni boss tipine göre */
  relAxis: Record<string, RelAxis>;
  angry: AngryFx;
  weak: { window: number; mul: number; m55Cal: number };
  rel: { min: number; max: number; names: Record<RelAxis, string> };
  gifts: Record<string, GiftDef>;
  gossip: Record<string, string>;
  angryLine: Record<string, string>;
  timeout: string;
  /** gizli persona açılış bandı (Title töreni) */
  unlock?: Record<string, { title: string; line: string }>;
  /** Murat Bey oynanırken 10:30 çay ziyaretinin yerine sistem satırı */
  selfTea?: string;
  icon: { angry: string; weak: string };
}
/** Onaylı metin (onaydan sonra): açılış, kesilmiş hâli, tepkiler, düğmeler (≤ 28 karakter), Murat fısıltısı. */
export interface ChoiceText {
  open: string;
  cut?: string;
  /** Faz E: Dinle düğmesi yazısı */
  listen: { react: string; label?: string };
  opts: { id: 'a' | 'b'; label: string; react: string }[];
  interrupt: { label: string; react: string };
  hint?: Record<string, string>;
}
export interface ChoiceSceneDef {
  /** sahneyi açan gün içi ara sahneler (MID kökü: murat, can, bedo…) */
  mids: string[];
  /** Cuma'da bunun yerine */
  friMids?: string[];
  /** Faz E: yalnız bu günlerde (0 = Pazartesi … 4 = Cuma); yoksa her gün */
  days?: number[];
  fx: Record<Choice, ChoiceFx>;
  /** Faz E: etki satırı + kural kartı (boss sahnesinde ortak) */
  show?: Record<Choice, ChoiceShow>;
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
    /** T14: seçenekler arası giriş gecikmesi (ms) */
    openStepMs: number;
    /** T14: açılış animasyonunun toplamı (ms, ≤ 400); süre çubuğu bundan sonra boşalır */
    openMs: number;
    /** T14: giriş kayması (px) */
    openRise: number;
  };
  scenes: Record<ChoiceScene, ChoiceSceneDef>;
  /** Faz E katmanı (systems/choices.ts `live` birleştirir) */
  v2?: ChoiceV2;
}
export const CHOICES = CHOICES_ as unknown as ChoiceData;

/** departman bonusu etkisi (R9, `tags.json` `bonus.fx`): yalnız o etiketli silahın vuruşu / devirmesi */
export interface DeptFx {
  /** hasar +oran */
  dmg?: number;
  /** boss'a hasar +oran (varsa `dmg` yerine) */
  bossDmg?: number;
  /** isabette sersemletme ihtimali + süre (boss hariç) */
  stunP?: number;
  stun?: number;
  /** vurulan `slowT` sn yavaşlar: oran (boss'ta `slowBoss`) */
  slow?: number;
  slowBoss?: number;
  slowT?: number;
  /** devirince can (saniyede en çok `FAZ2.dept.healCap`) */
  heal?: number;
  /** devirince XP +oran */
  xp?: number;
}
/** Faz 2 (R8–R11; R12 Öğle Arası F6B'de silindi) bayrak + sayılar (`faz2.json`); metin yok. `approved: false` iken özellik oyunda kapalı. */
export interface Faz2Data {
  approved: boolean;
  trade: { newW: number; ownW: number; maxDistinct: number };
  mod: { lv: number; offers: number };
  /** R9: `first` run'daki ilk uygun terfide departman kartı sabit (Bedo §9.2), sonra havuzda ağırlık `w` */
  dept: { first?: boolean; w: number; healCap: number };
  atla: { pay: number; max: number };
}
export const FAZ2 = FAZ2_ as Faz2Data;
/** Faz 3 bayrağı + R17 sayıları (`faz3.json`; docs/design/faz3-systems.md §0, §2) */
export interface Faz3Data {
  approved: boolean;
  zimmet: { ids: string[]; lv: number };
  esnek: { per: number; cap: number };
  text: { twinActive: string };
}
export const FAZ3 = FAZ3_ as Faz3Data;
/** R20 Performans Notu kademesi: tek eksen (`grade.json`); ad/açıklama ekip onaylı */
export interface GradeStep extends GradeStepFx {
  name: string;
  desc: string;
  /** R13 açıkken açıklama (`modAll`) */
  descMod?: string;
}
export interface GradeData {
  freezeWeek: number;
  payPer: number;
  steps: GradeStep[];
  text: { badge: string; open: string };
}
/** Sayılar `balance.json` grade (aynı sıra), metin `grade.json`. */
export const GRADE: GradeData = {
  ...GRADE_,
  freezeWeek: BAL.grade.freezeWeek,
  payPer: BAL.grade.payPer,
  steps: GRADE_.steps.map((s, i) => ({ ...BAL.grade.steps[i], ...s })),
};
/**
 * Faz 3 madde kapısı (plan `docs/production/2026-12-02-faz3-plan.md` adım 0): her maddenin kendi JSON'u ve kendi
 * `approved` bayrağı (R16 `goals.json`, R18 `tadil.json`, R19 `contract.json`, R21 `daily.json`, R22 `dark.json`).
 * Okuma yalnız `systems/faz3-items.ts` üzerinden; madde verisi (sayı, metin) geldikçe tip buradan genişler.
 */
export interface F3ItemData {
  approved: boolean;
}
/** R18: silah başına izin listesi. `pilot` (Faz 2 R10) her zaman, `weapons` yalnız R18 açıkken Tadil teklif edilir. */
export interface TadilData extends F3ItemData {
  pilot: string[];
  weapons: string[];
}
/** R16 hedef kategorisi (Sicil akordeonu sırası) */
export type GoalCat = 'persona' | 'trade' | 'mod' | 'upg' | 'contract' | 'seal';
/** R16 hedefin açtığı tek seçenek (tam olarak bir alan) */
export interface GoalUnlock {
  persona?: string;
  trade?: string;
  /** `<silah>.b` (Tadil B dalı) */
  mod?: string;
  upg?: string;
  contract?: string;
  seal?: string;
}
export interface GoalDef {
  id: string;
  cat: GoalCat;
  /** sayaç adı (`systems/goals.ts` STATS; `kw:<silah>`, `unlock:<persona>`, `up:<kalem>`) */
  stat: string;
  /** persona hedefinde yok (koşul `unlocks.ts` UNLOCK'tan) */
  need?: number;
  /** ön koşul: `item:<madde>` | `week3` | `ot` */
  req?: string;
  unlock: GoalUnlock;
}
/** Survivor başarımının açtığı tek şey (öğe başına tam olarak bir alan; systems/achievements.ts) */
export interface AchUnlock {
  persona?: string;
  /** mekân (survivor.json venues) */
  stage?: string;
  /** Aday Beyan Formu kademesi */
  policy?: number;
  /** Teklif Paketi kalemi (offer.json `lock`) */
  upg?: string;
  relic?: string;
  badge?: string;
  frame?: string;
  title?: string;
  ending?: string;
}
export type AchCat = 'persona' | 'stage' | 'policy' | 'upg' | 'relic' | 'badge' | 'ending';
/** Survivor başarımı (goals.json `survivor.goals`; survivor-mode.md §7.3) */
export interface AchDef {
  id: string;
  cat: AchCat;
  /** systems/achievements.ts `achStat` */
  stat: string;
  need: number;
  /** `stage:<id>` mekân açık olmalı · `stage` herhangi · `policy` Aday Beyan Formu (henüz yok) */
  req?: string;
  unlock: AchUnlock[];
}
export interface AchData {
  approved: boolean;
  /** baştan açık olanlar */
  start: { stage: string[] };
  /** mekân adları (survivor-mode.md §5) */
  stages: Record<string, string>;
  /** karnede en çok band */
  max: number;
  goals: AchDef[];
  /** `<id>.t` başlık · `<id>.band` karne bandı · `<id>.hint` El Kitabı/Sicil ipucu · band · more · tab */
  text: Record<string, string>;
}
/** R16 Yıllık Hedefler (`goals.json`): kapı + hedef listesi + metin (`text`, onay akışından; yoksa nötr) */
export interface GoalsData extends F3ItemData {
  /** bütün personalar baştan açık (`openRoster()`) */
  openRoster?: boolean;
  /** Survivor başarımları (ayrı kapı `survivor.approved`; R16 kapısından bağımsız) */
  survivor?: AchData;
  v: number;
  seals: string[];
  goals: GoalDef[];
  /** Narrative anahtarları (`goals.<anahtar>` → `<anahtar>`): tab, locked, done, `<id>.t`, `cat.<cat>`, `seal.<id>` … */
  text?: Record<string, string>;
}
/** R19 kapısı + tip id'leri (sayılar R19'da) */
/** R19 tip etkisi (alan yoksa 1 / sınırsız; `systems/contract.ts`; sayılar `balance.json` contract) */
export type { ContractTune };
export interface ContractData extends F3ItemData {
  types: string[];
  tune: Record<string, ContractTune>;
  /** sözleşme × Not primi alt sınırı (K15) */
  payFloor: number;
  /** Narrative: title, row, sub, `<tip>.name`, `<tip>.desc` */
  text?: Record<string, string>;
}
/**
 * Bütün personalar baştan açık mı (Cenk 2026-12-24 "Evet, hepsi açılsın"; `goals.json openRoster`). `?locks` eski
 * kilitleri geri getirir (kilit kurallarını sınayan testler). Tarayıcı dışında (birim testi) kapalı: `q` null.
 */
export const openRoster = (
  q: string | null = typeof location !== 'undefined' ? location.search : null,
  on = (F3_GOALS_ as GoalsData).openRoster === true,
) => on && q !== null && !/[?&]locks\b/.test(q);
/** Hedef tablosu; personalar açıkken "persona aç" hedefleri düşer (ödülü kalmadı) */
export const openGoals = (d: GoalsData, open: boolean): GoalsData =>
  open ? { ...d, goals: d.goals.filter((g) => g.cat !== 'persona') } : d;
export const F3_GOALS = openGoals(F3_GOALS_ as GoalsData, openRoster());
/** Survivor başarımları (`goals.json survivor`) */
export const ACH = (F3_GOALS_ as GoalsData).survivor as AchData;
export const F3_TADIL = F3_TADIL_ as TadilData;
/** Kapı, tip listesi ve metin `contract.json`; sayılar (tune, payFloor) `balance.json` contract. */
export const F3_CONTRACT: ContractData = {
  ...(F3_CONTRACT_ as Omit<ContractData, 'tune' | 'payFloor'>),
  tune: BAL.contract.tune,
  payFloor: BAL.contract.payFloor,
};
/**
 * R21 Günün Vakası (`daily.json`): kapı + sayılar (Game Designer) + düz etiketler. Okuma `systems/daily.ts` üzerinden.
 */
export interface DailyData extends F3ItemData {
  tune: {
    /** prim çarpanı (K16: ×0,5, yalnız günün ilk denemesi) */
    pay: number;
    /** Vaka'nın hafta zorluğu (herkese aynı) */
    week: number;
    /** tohumla seçilen personalar (4 ana persona) */
    personas: PersonaId[];
    /** puan = kill × devir + sec × oyun sn + level × terfi + win */
    score: { kill: number; sec: number; level: number; win: number };
  };
  text: Record<string, string>;
}
export const F3_DAILY = F3_DAILY_ as DailyData;
/**
 * R22 Işıklar kapandı (`dark.json`): `approved` karartma kapısı, `shift.approved` boss renk kayması alt bayrağı.
 * Okuma `systems/lights.ts` üzerinden. `lines` onaylı metin (`dark.sys`, `dark.quip.<persona>`); anahtar yoksa sessiz.
 */
export interface DarkData extends F3ItemData {
  lights: { week: number; day: number; at: string; alpha: number; fade: number };
  shift: { approved: boolean; at: number[]; dur: number; fill: number[]; tone: number[] };
  lines: Record<string, string>;
}
export const F3_DARK = F3_DARK_ as DarkData;

/** Fazla Mesai sayıları (`overtime.json` `tune`; docs/design/overtime-mode.md). Sahip: Game Designer. */
export interface OvertimeTune {
  hours: number;
  /** saat başına kapanış boss'u; `board` = final (Yönetim Kurulu: 3 GM üyesi) */
  bosses: string[];
  /** saat 1 iş yükü (öldürülecek düşman); saat h = q1 × (1 + qStep·(h−1)) */
  q1: { quick: number };
  qStep: number;
  /** düşman havuzu ve puan değeri için sabit oyun saati (800 = 17:00) */
  baseT: number;
  /** düşman canı büyümesi için oyun saati (girişe göre; can = (1 + hpT/220) × …) */
  hpT: { title: number; stay: number };
  stallAfter: { quick: number };
  stallEvery: number;
  /** "Mesai uzadı" takviyesi: 1 güçlü + (stallPack − 1) normal, iş yüküne eklenir */
  stallPack: number;
  /** bu kadar takviyeden sonra boss kalanlar sahnedeyken de girer (sonsuz kaçma yok; saat sınırlı kalır) */
  stallBoss: number;
  /**
   * Boss evresinde kaçma önlemi (T7, 2026-12-02): boss `after` sn içinde düşmediyse her `every` sn'de boss hızı
   * × (1 + mul), tavan oyuncu hızı × over (yetişir, sonsuz kiting yok). Saat 09:00 GM'si hariç (kendi `dawn.hold`'u).
   */
  bossRush: { after: { quick: number }; every: number; mul: number; over: number };
  strong: string[];
  strongStep: number;
  bugs: string[];
  bugsFrom: number;
  hpStep: number;
  spdStep: number;
  spdCap: number;
  dmgStep: number;
  bossHpStep: number;
  bossDmgStep: number;
  /**
   * Saatin boss'una göre saldırı hasarı ek çarpanı (T11, 2026-12-12; anahtar `bosses` id'si, `board` = final kurul).
   * Ölüm payını saatlere yaymak için: erken boss'lar biraz sert, final kurulu (3 GM × mail) yumuşak. Yoksa 1.
   */
  bossDmgBy?: Record<string, number>;
  /** Fazla Mesai'ye özel persona alınan hasar çarpanı (T11; ör. Mahmut). Survivor/Hikâye etkilenmez. Yoksa 1. */
  dtkBy?: Record<string, number>;
  boardHp: number;
  boardSpeedUp: number;
  boardTint: number[];
  /** Artist'in kurul üyesi kare önekleri (`<ön>_<i>`, 0..5); atlasta yoksa GM karesi + tint */
  boardSkins: string[];
  /** kurul üyesi çarpışma yarıçapı (Artist karesi 56×56, sc 1) */
  boardR: number;
  leftover: number;
  intro: number;
  calm: number;
  lock: number;
  spawnEvery: number;
  batch: number;
  batchStep: number;
  tea: number;
  dark: [number, number];
  momMax: number;
  starter: number;
  score: { hour: number; kill: number; clean: number; curse: number };
  pay: { perHour: number; death: number; weekCap: number; fallbackDay: number };
  /**
   * Sabahla (Cenk 2026-12-02): 24:00'ten sonra sert tavanlı devam. `finalHour` 09:00'ın saat no'su (16: 09:00–);
   * `hardFrom` saatinden itibaren iş yükü ve can × `hardMul` (05:40 sonrası sert dalgalar); `metroHour`:`metroMin`
   * duyuru anı; 09:00'da `finalBoss` girer, yenilirse ya da `hold` sn dayanılırsa mod biter (Sabahçı).
   */
  dawn: {
    finalHour: number;
    hardFrom: number;
    hardMul: number;
    metroHour: number;
    metroMin: number;
    finalBoss: string;
    hold: number;
  };
}
export interface OvertimeData {
  approved: boolean;
  /** Cenk 2026-12-02: başlıkta herkese baştan açık (kilit yok); false → 1. hafta Cuma kilidi */
  openForAll?: boolean;
  tune: OvertimeTune;
  /** ekip onaylı satırlar: anahtar → havuz (docs/design/overtime-mode.md §11) */
  lines: Record<string, string[]>;
}
export const OVERTIME = OVERTIME_ as unknown as OvertimeData;

/** T7 boss yoğunluğu (boss-lead.json `density`; alan açıklamaları veride). */
export interface DensityCfg {
  on: boolean;
  tau: number;
  floor: number;
  every: number;
  add: number;
  xp: number;
  dmg: number;
  breath: number;
  ramp: number;
  rampAdd: number;
  fund: number;
  edge: number;
}

/** BL1 Boss lider (boss-lead.json; systems/boss-lead.ts). `enabled: false` iken oyun bugünkü gibi. */
export interface BossLeadData {
  enabled: boolean;
  n: number;
  nMin: number;
  nMax: number;
  timer: number;
  timerMin: number;
  timerMax: number;
  spawnMul: number;
  enrage: { dmg: number; spd: number };
  release: number;
  /** T7: `max` maiyete girmeyenlerden en çok kaçan (yoksa hepsi; Fazla Mesai'de hep hepsi) */
  flee: { spd: number; maxT: number; max?: number };
  /** T7 boss yoğunluğu (systems/boss-density.ts): taban, ikame, nefes, geri dönüş dalgası */
  density?: DensityCfg;
  /** BL2: maiyet canı × hp, temas hasarı × dmg; lider boss hasarı × boss (lider bitince hasar çarpanları geri alınır) */
  retinue?: { hp: number; dmg: number; boss?: number };
  formation: { rows: number[]; gap: number; back: number; lead: number; catchUp: number };
  talk: { order: ('join' | 'flee')[]; gap: [number, number]; hist: number };
  /** BL3 tempo ayarı (F6B: tek tempo `quick`): süre, serbest kalma, maiyet çarpanı genel değeri ezer */
  pace?: {
    quick?: { timer?: number; release?: number; retinue?: { hp: number; dmg: number; boss?: number } };
  };
  ot: { timer: boolean };
  /** G3 eşlik (systems/boss-lead.ts escortTune): girişte maiyet tabanı, takviye aralığı/eşiği/sayısı */
  escort?: { min: number; every: number; below: number; add: number };
  /** ekip onaylı satırlar: `bossLead.join.<boss>`, `bossLead.flee`, `bossLead.flee.<boss>` */
  lines: Record<string, string[]>;
}
export const BOSS_LEAD = BOSS_LEAD_ as unknown as BossLeadData;

/** F6W gram altın (gold.json; systems/bullion.ts). Çeşit: gram (taban), çeyrek ve tam (nadir, kendi şansı). */
export type GoldKind = 'gram' | 'ceyrek' | 'tam';
export interface GoldKindDef {
  /** değer çarpanı (gram × mul) */
  mul: number;
  /** nadir çeşidin devirme başına şansı (gramda yok) */
  chance?: number;
  /** toplama yazısının gövdesi */
  label: string;
  /** espri havuzu (CEO onaylı) */
  q: string[];
}
export interface GoldData {
  on: boolean;
  chance: { norm: number; group: number };
  mini: { types: string[]; n: number };
  boss: { n: number };
  /** bir gramın değeri (₺) */
  lira: number;
  kinds: Record<GoldKind, GoldKindDef>;
  maxGround: number;
  quip: number;
}
export const GOLD = GOLD_ as unknown as GoldData;

/** Survivor Mülakat Günü (survivor.json; ADR 0022, docs/design/survivor-mode.md). Kod: systems/interview.ts. */
export interface IvRow {
  /** "HH:MM" yarım saat başı */
  at: string;
  types: string[];
  /** görüşte/yolda tutulacak en az canlı sıradan düşman */
  min: number;
  /** doğuş aralığı (gerçek sn) */
  gap: number;
  /** nefes: grup doğmaz */
  breath?: boolean;
}
export interface IvEventDef {
  id: string;
  at: string;
  form: 'sweep' | 'ring' | 'wall' | 'stream' | 'queue' | 'restart' | 'doors' | 'fetch' | 'stop';
  type: string;
  n: number;
  doors?: number;
  gaps?: number;
  /** kuyruk (`form: queue`): kaçıncı kuyruk ve verisi */
  queue?: VenueQueue & { i: number };
  /** yeniden başlatma (`form: restart`) verisi */
  restart?: VenueRestart;
  /** salon kapıları (`form: doors`) verisi */
  gate?: VenueDoors;
  /** ıslak imza istemi (`form: fetch`): kaçıncı ve verisi */
  fetch?: VenueFetch & { i: number };
  /** durak (`form: stop`) verisi */
  stop?: VenueStop;
}
export interface IvFinale {
  clear: number;
  card: number;
  first: number;
  every: number;
  max: number;
  spd0: number;
  spdUp: number;
  spdEvery: number;
  spdMax: number;
  hpK: number;
  svDiv: number;
  hitCap: number;
  reviveHp: number;
  reviveInv: number;
  push: number;
  payEvery: number;
  payStep: number;
  payMax: number;
  slow: number;
  sc: number;
  tint: string;
  r: number;
  dmg: number;
}
/** Mülakat Günü damla doğuşu: `from` (HH:MM) sonrası her `every` gerçek sn bir `type`, canlı en çok `max`; nefeste yok. */
export interface IvTrickle {
  type: string;
  from: string;
  every: number;
  max: number;
}
/** Mekân karanlığı (systems/lights.ts `venueDark`): `at` [oyun t, örtü alfası] eğrisi, `ring` ışık halkası */
export interface VenueDark {
  at: [number, number][];
  /** oyuncunun çevresi (dünya birimi): [tam aydınlık yarıçap, tam karanlık yarıçap] */
  ring: [number, number];
}
/** Yemek kuyruğu (systems/interview.ts `queuePlan`): dar ve uzun sıra, sonundaki kişi yiyecek bırakır */
export interface VenueQueue {
  /** geçiş saatleri ("HH:MM") */
  at: string[];
  cols: number;
  len: number;
  /** üyelere sırayla dağıtılan tipler */
  types: string[];
  gapX: number;
  gapY: number;
  /** son kişinin sıradan geri kalması (birim) */
  tailGap: number;
  spd: number;
  /** kuyruğun oyuncuya yan uzaklığı [en az, en çok] (dünya birimi) */
  off: [number, number];
  /** son kişinin yer halkası */
  ring: string;
  /** son kişinin bıraktığı, kuyruk sırasıyla */
  food: ('simit' | 'cay')[];
}
/** Mekân akını: `at` saatinde bant (`title`/`sub` ikisi de boşsa yok) + kuyruklar */
export interface VenueRush {
  at: string;
  title?: string;
  sub?: string;
  queues?: VenueQueue;
}
/** Doğuş akışı (systems/spawn-ring.ts `flowAngle`): sıradan doğuşun `share` payı görüşün `axis` uçlarından gelir */
export interface VenueFlow {
  axis: 'x' | 'y';
  share: number;
}
/** Yeniden başlatma (systems/interview.ts `rebootAt`): boss dışındaki düşmanlar donar, sonra kısa süre hızlanır */
export interface VenueRestart {
  at: string[];
  /** donma (sn; bant metni aynı sayıyı söyler) */
  freeze: number;
  /** açılınca hız katı ve süresi (sn) */
  boost: number;
  boostSec: number;
  /** donukken çarpım tonu; `fade` sn'de yumuşakça açılır */
  dim: string;
  fade: number;
  title?: string;
  sub?: string;
}
/** Salon kapıları (systems/venue-doors.ts): bütün oda kapıları `every` gerçek sn'de bir `shut` sn duvar olur */
export interface VenueDoors {
  every: number;
  /** kapalı kalma (sn; bant metni aynı sayıyı söyler) */
  shut: number;
  /** kapanmadan önceki uyarı (sn) */
  warn: number;
  /** ilk uyarı saati ("HH:MM") */
  first: string;
  /** eşikte kalanın itilme hızı (birim/sn) */
  push: number;
  /** uyarı ışığının rengi */
  light: string;
  title?: string;
  sub?: string;
}
/** İkram: kapılar kapandığında salonda olana masanın yanına sırayla `food`, run başına en çok `max` */
export interface VenueTreat {
  max: number;
  food: ('simit' | 'cay')[];
}
/** Islak imza istemi (systems/venue-fetch.ts): `at` saatlerinde uzak bir raf dibinde tek dosya */
export interface VenueFetch {
  at: string[];
  /** oyuncudan kuş uçuşu uzaklık [en az, en çok] ve en uzun yürüyüş yolu (birim) */
  dist: [number, number];
  path: number;
  /** dibine konduğu raf kareleri (`office-rooms.json`); aralıkta raf yoksa `or` */
  by: string[];
  or: string[];
  /** süre (sn; bant metni aynı sayıyı söyler) */
  sec: number;
  /** alma yarıçapı (birim) */
  r: number;
  /** ödül: o seviyenin terfi eşiğinin payı ve sıradaki yiyecek */
  xp: number;
  food: ('simit' | 'cay')[];
  /** halka ve ok rengi */
  color: string;
  title?: string;
  sub?: string;
}
/**
 * Mola alanı (systems/venue-rest.ts): oyuncu `pad` zeminindeyken ve `near` birim içinde düşman varken kendiliğinden
 * başlar; `sec` sn düşman giremez, temas işlemez
 */
export interface VenueRest {
  /** mola zemini (`office-rooms.json` pads `style`) */
  pad: string;
  /** run başına en çok (bant metni aynı sayıyı söyler) */
  max: number;
  /** süre (sn; bant metni aynı sayıyı söyler) */
  sec: number;
  /** iki mola arası en az gerçek sn */
  gap: number;
  near: number;
  /** içeride kalan düşmanın itilme hızı (birim/sn) */
  push: number;
  /** kenar ışığı ve kalan hak yazısının rengi */
  light: string;
  title?: string;
  sub?: string;
}
/** Klima bölgeleri (systems/venue-clima.ts): `by` kümelerinin önünde leke; tür `swap` gerçek sn'de bir yer değiştirir */
export interface VenueClima {
  by: string[];
  swap: number;
  /** değişimin yumuşaması (sn; yarısı sönme, yarısı dolma) */
  fade: number;
  /** sıcakta düşman hızı katı */
  hot: number;
  /** soğukta oyuncu ve düşman hızı katı */
  cold: { hero: number; foe: number };
  /** etki alanının yarım eni (birim; lekenin görünen kenarı) */
  r: number;
  /** leke kareleri (`office` dokusu, üçer kare) */
  art: { hot: string; cold: string };
}
/**
 * Durak (systems/venue-stop.ts): `every` gerçek sn'de bir yakındaki `buses` aracın kapıları `open` sn sonuna kadar
 * açılır; o anki sıradan doğuş ve grup halka yerine araçtan iner (ek düşman yok)
 */
export interface VenueStop {
  /** araç kapısının türü (`office-rooms.json` rooms doors `kind`) */
  kind: string;
  every: number;
  /** kapılar açılmadan önceki uyarı (sn) */
  warn: number;
  open: number;
  buses: number;
  /** durakta en az inen (iki araç toplamı); sıradan doğuş azsa ekran dışındakiler araca alınır */
  group: number;
  /** aracın kapısı oyuncuya en az / en çok bu kadar uzak (birim) */
  r: [number, number];
  /** ilk uyarı saati ("HH:MM"); sonrakiler dolu ana düşerse kayar (`stopTimes`) */
  first: string;
  /** eşik ışığının rengi */
  light: string;
  title?: string;
  sub?: string;
}
/** Survivor mekânı: kart metni + kendi kuralı (alan yoksa Açık Ofis davranışı) */
export interface IvVenue {
  top: string;
  q: string;
  open?: boolean;
  map?: string;
  dark?: VenueDark;
  /** düşman karışımı: `rows` saat satırının ana tipleri (sayı, aralık, nefes aynı), `ew` gün havuzu ağırlık çarpanı */
  mix?: { rows?: Record<string, string[]>; ew?: Record<string, number> };
  rush?: VenueRush;
  flow?: VenueFlow;
  restart?: VenueRestart;
  doors?: VenueDoors;
  treat?: VenueTreat;
  fetch?: VenueFetch;
  rest?: VenueRest;
  clima?: VenueClima;
  stop?: VenueStop;
  /** açılış bandı (events.json `q: start` yerine) */
  start?: { sub: string; subBy?: Record<string, string> };
}
export interface SurvivorData {
  on: boolean;
  /** Mülakat primi formülü (interview-result.ts ivPay) */
  pay: { kills: number; lv: number; time: number; win: number; k: number };
  scale: number;
  m55Cap: number;
  budget: { T: number; N: number };
  pasMax: number;
  mix: number;
  fill: number;
  rows: IvRow[];
  events: IvEventDef[];
  elite: { sc: number; hp: number; ring: string };
  elites: { at: string; type?: string }[];
  bosses: { at: string[]; finalAt: string; finalHp: number; pool: string[] };
  skip: string[];
  /** tip tanıtım bandı (events.json `q`) → tip */
  intro: Record<string, string>;
  sweep: { spd: number; rows: number; gapX: number; gapY: number; life: number };
  ring: { spd: number; closeT: number; stop: number; T: number; gap: number };
  /** sabit duvar (`form: 'wall'`): kuşatmayla aynı alanlar; kapanır, durur, `T` sn sonra dağılır */
  wall: { spd: number; closeT: number; stop: number; T: number; gap: number };
  warn: number;
  mark: number;
  stream: number;
  finale: IvFinale;
  /** sabit saatten sonra arada bir tek tek doğan tip (ör. atılan düşman); `ivTrickle` (interview.ts) */
  trickle?: IvTrickle[];
  card: { first: number; next: number };
  /** Mülakat Günü zorluğu (systems/interview.ts `ivDiff`): [oyun t, kat] eğrileri + boss canı katı */
  diff?: {
    hp?: [number, number][];
    dmg?: [number, number][];
    spd?: [number, number][];
    xp?: [number, number][];
    boss?: number;
  };
  /** Temas tavanı (systems/interview.ts `ivTouchCap`, `capTouch`): saniyelik temas hasarı en çok azami canın `hpPct`'si (zırhtan önce) */
  touchCap?: { hpPct?: number };
  /** Mülakat'a özel persona alınan hasar çarpanı (systems/interview.ts `ivDtk`; yoksa 1) */
  dtkBy?: Record<string, number>;
  /** Köprülü persona koşulunun Mülakat sayısı (Aday Beyan Formu yokken; systems/unlocks.ts `UNLOCK[id].iv`) */
  bridge?: { nuri?: number };
  venue: string;
  /** mekânlar (systems/venue.ts): `open` seçilebilir, `map` kat planı (`office-rooms.json maps`), kalanı mekân kuralı */
  venues: Record<string, IvVenue>;
  text: {
    stamp: string;
    inner: string;
    sizi: { name: string; intro: string; lines: string[]; end: string };
    hidden: { panel: string; say: string };
    aday: { title: string; card: string; form: string };
    sys: { done: string; retry: string; endure: string; badge: string; idle: string; hud: string };
  };
}
export const SURVIVOR = SURVIVOR_ as unknown as SurvivorData;
/** Survivor Teklif Paketi (survivor-mode.md §7.2; systems/offer.ts) */
export const OFFER = OFFER_ as unknown as OfferData;
/**
 * Boss rengi (#rrggbb): `bossc.json`; Survivor finali Sizi Ararız boss listesinde değil (Sicil karnesi, katalog `BOSSC`
 * anahtarlarını boss listesi sayar), rengi `survivor.json finale.tint`; bilinmeyen tip eski varsayılan.
 */
export const bossHex = (type: string): string =>
  BOSSC[type] ?? (type === 'sizi' ? SURVIVOR.finale.tint : '#ff5d73');
