import { ACH, PERSONA, SURVIVOR, openRoster, type AnyPersonaId, type PersonaId } from '../data';
import { achHint, achPersonaOpen, achStat, bridged, personaAch } from './achievements';
import { ivOn } from './interview';
import type { SaveData } from './save';

/**
 * Persona kilitleri. **2026-12-24'ten beri kapalı** (Cenk "Evet, hepsi açılsın"; `data openRoster()`): herkes baştan
 * açık, tören yok. Aşağıdaki kural `goals.json openRoster: false` ya da `?locks` ile geri gelir. Eski kural: baştan 2 oynanabilir persona (Pınar, Serkan), 8 açılacak (2026-11-29, Cenk) + gizli Murat Bey
 * (FK2: Faz E hediyesi `murat10`; açılana kadar "???").
 * Tür pratiği: ilk açılmalar 1–3 mesaide gelir ve oyunu öğretir (kaybetmek, 18:00'e ulaşmak), sonrakiler
 * oyun stiline bağlanır (Cuma, tam mesai, tek mesaide çok etkisiz / prim); hiçbiri uzun tekrar istemez.
 * Koşullar kayıttaki sayaçlardan okunur (ayrı "açıldı" bayrağı yok; sayaçlar `applyDayEnd`'de güncellenir).
 * `seenUnlock` yalnızca açılış töreninin (başlıkta "İK ONAYLADI") bir kez gösterilmesi için.
 */
export interface Unlock {
  /** kilitli kartta yazan koşul */
  hint: string;
  need: number;
  have: (sv: SaveData) => number;
  /** ilerleme biçimi (ör. "₺180/₺250"); yoksa "1/3" */
  fmt?: (n: number, sv: SaveData) => string;
  /** gizli persona: açılana kadar başlıkta "???" (ad, rol, alıntı, koşul), ilerleme çubuğu yok */
  hidden?: boolean;
  /** Survivor başarım rejiminde köprülü persona (Aday Beyan Formu yok) için ezilen alanlar: eski sayı Mülakat'ta ulaşılamıyorsa */
  iv?: Partial<Pick<Unlock, 'hint' | 'need' | 'fmt'>>;
}
/** Gizli slot yer tutucusu (sistem etiketi) */
export const HIDDEN = '???';
const search = () => (typeof location !== 'undefined' ? location.search : '');
/** `?murat`: Murat Bey'i yerel testte açar (mevcut `?faz2` düzeni; kayda yazmaz). */
export const MURAT_HOOK = (q = search()) => /[?&]murat\b/.test(q);
const num = (n: number) => n.toLocaleString('tr-TR');
/** Nuri köprüsünün Mülakat sayısı (survivor.json `bridge.nuri`; yoksa Hikâye sayısı) */
const NURI_IV = SURVIVOR.bridge?.nuri ?? 200;

/** Başlıktaki sıra: önce açıklar, sonra bu sırayla kilitliler (kolaydan zora). */
export const ORDER: AnyPersonaId[] = [
  'pinar',
  'serkan',
  'mahmut',
  'ibo',
  'hale',
  'huseyin',
  'erhan',
  'mehmet',
  'timur',
  'nuri',
  'murat',
];

export const UNLOCK: Partial<Record<AnyPersonaId, Unlock>> = {
  // erken ve öğretici: ilk kayıp, ilk kazanç. "ya da" seçenekleri (denetim 2026-11-30): kayıp koşulu iyi oynayanı
  // cezalandırıyordu (Mahmut ~50, Hale ~150 mesai); mesai sayısı da yeter
  mahmut: {
    hint: 'İlk Fesih ya da 3 mesai',
    need: 3,
    have: (sv) => (sv.fesih >= 1 ? 3 : Math.min(sv.runs, 3)),
    fmt: (n) => `${n}/3 mesai`,
  },
  ibo: { hint: "İlk kez 18:00'e ulaşınca açılır", need: 1, have: (sv) => sv.wins },
  // bıkmışlık ödülü (GDD'de 10'du; grind olmasın diye 3)
  hale: {
    hint: '3 Fesih ya da 6 mesai',
    need: 6,
    have: (sv) => Math.max(sv.fesih * 2, sv.runs),
    fmt: (_n, sv) => `${Math.min(sv.fesih, 3)}/3 · ${Math.min(sv.runs, 6)}/6`,
  },
  // sadakat ödülü (GDD'de 25 run; 8 mesai ≈ 40 dk kısa mesai)
  huseyin: { hint: '8 mesai bitir, sonuç fark etmez', need: 8, have: (sv) => sv.runs },
  // "Cuma günü prod'a deploy edilmez": haftayı bitir
  erhan: { hint: 'Bir Cuma mesaisini bitir', need: 1, have: (sv) => sv.friWins ?? 0 },
  // saldırgan stil: kopyalarıyla kalabalık temizler
  mehmet: {
    hint: 'Tek mesaide 1.500 etkisiz (tam mesaide kolay)',
    need: 1500,
    have: (sv) => sv.bestKills ?? 0,
    fmt: (n) => `${num(n)}/${num(1500)}`,
  },
  // sabır: uzun mesaiyi seç ve bitir
  timur: { hint: 'Üç mesai kazan', need: 3, have: (sv) => sv.wins ?? 0 },
  // saatlik fatura: tek mesaide yüksek prim (Cuma çiftesi, tam mesai)
  nuri: {
    hint: 'Tek mesaide ₺200 prim (Cuma ya da tam mesai)',
    need: 200,
    have: (sv) => sv.bestPay ?? 0,
    fmt: (n) => `₺${num(n)}/₺${num(200)}`,
    // Mülakat primi tavanı ~₺170 (survivor.json pay, dayanma +%20, Hisse +%30): ₺200 Survivor'da ulaşılamaz; köprü sayısı
    // survivor.json `bridge.nuri` (Bedo 2026-12-18). Metin CEO onaylı (2026-12-18, approvals/2026-12-18-survivor-text-gaps.md).
    iv: {
      hint: `Tek mülakatta ₺${num(NURI_IV)} prim. Alkışı kendi getirir.`,
      need: NURI_IV,
      fmt: (n) => `₺${num(n)}/₺${num(NURI_IV)}`,
    },
  },
  // gizli: Faz E ilişki sayacı Murat +10 → kalıcı hediye `murat10` (systems/rel.ts; Cenk 2026-12-03, FK2)
  murat: {
    hint: HIDDEN,
    need: 1,
    have: (sv) => ((sv.gifts ?? []).includes('murat10') || MURAT_HOOK() ? 1 : 0),
    hidden: true,
  },
};

/** Oynanabilir mi (sprite, silah ve pasifi var). Açılmış ama oynanamayan persona kartta "Yakında" der. */
export function isPlayable(id: AnyPersonaId): id is PersonaId {
  return id in PERSONA;
}
/** Eski (sayaç) koşul: Hikâye / Fazla Mesai / test kipi ve şema 12 göç görüntüsü */
export function legacyUnlocked(id: AnyPersonaId, sv: SaveData) {
  const u = UNLOCK[id];
  return !u || u.have(sv) >= u.need;
}
/** Koşul tanımı: rejimdeki köprülü personada `iv` ezer (yalnız sayı ve yazı; sayaç aynı) */
const unlockOf = (id: AnyPersonaId, bridge: boolean): Unlock | undefined => {
  const u = UNLOCK[id];
  return bridge && u?.iv ? { ...u, ...u.iv } : u;
};
/** Köprülü personanın rejimdeki koşulu tuttu mu (eski koşul ya da Mülakat sayısı, hangisi önce) */
const bridgeUnlocked = (id: AnyPersonaId, sv: SaveData) => {
  const u = unlockOf(id, true);
  return legacyUnlocked(id, sv) || !u || u.have(sv) >= u.need;
};
/**
 * Survivor başarım rejimi (survivor-mode.md §7.3): Mülakat Günü açıkken persona koşulları başarım tablosundan
 * (`goals.json survivor`); göçte açık olan ve kazanılan persona kapanmaz (`ach.keep`). `?test`'te kapalı (ivOn).
 */
export const achRegime = (q: string | null = typeof location !== 'undefined' ? location.search : null) =>
  q !== null && ACH.approved && ivOn(q);
export function isUnlocked(id: AnyPersonaId, sv: SaveData, open = openRoster()) {
  if (open) return true;
  if (achRegime()) {
    const r = achPersonaOpen(id, sv, () => bridgeUnlocked(id, sv));
    if (r !== null) return r;
  }
  return legacyUnlocked(id, sv);
}
/** Kilitli kartta yazan koşul (rejimde başarım ipucu; köprülü personada eski koşul) */
export function unlockHint(id: AnyPersonaId): string {
  const def = achRegime() ? personaAch(id) : undefined;
  if (def && !bridged(def)) return achHint(def);
  return unlockOf(id, !!def)?.hint ?? '';
}
/** Gizli ve henüz açılmamış (başlıkta "???"). */
export function isHidden(id: AnyPersonaId, sv: SaveData) {
  return !!UNLOCK[id]?.hidden && !isUnlocked(id, sv);
}
/** "1/3", "812/1.500", "₺180/₺250"; tek adımlık koşulda boş. */
export function progress(id: AnyPersonaId, sv: SaveData) {
  const def = achRegime() ? personaAch(id) : undefined;
  if (def && !bridged(def))
    return def.need <= 1 ? '' : `${num(Math.min(achStat(def.stat, sv), def.need))}/${num(def.need)}`;
  const u = unlockOf(id, !!def);
  if (!u || u.need <= 1 || u.hidden) return '';
  const n = Math.min(u.have(sv), u.need);
  return u.fmt ? u.fmt(n, sv) : `${n}/${u.need}`;
}
/**
 * Kilitli persona hedefi (Sicil satırı, başlık kartı): koşul, ilerleme oranı (0–1) ve sayaç yazısı. Rejimde başarım
 * tablosundan; değilse bugünkü `UNLOCK` (sayaç yazısı her zaman `have/need`, gizlide boş).
 */
export function unlockGoal(id: AnyPersonaId, sv: SaveData): { hint: string; frac: number; text: string } {
  const def = achRegime() ? personaAch(id) : undefined;
  if (def && !bridged(def)) {
    const n = Math.min(achStat(def.stat, sv), def.need);
    return { hint: achHint(def), frac: n / Math.max(1, def.need), text: `${num(n)}/${num(def.need)}` };
  }
  const u = unlockOf(id, !!def);
  if (!u) return { hint: '', frac: 0, text: '' };
  const n = Math.min(u.have(sv), u.need);
  return { hint: u.hint, frac: n / u.need, text: u.hidden ? '' : u.fmt ? u.fmt(n, sv) : `${n}/${u.need}` };
}
/** Açılmış ama töreni henüz gösterilmemiş personalar (herkes baştan açıkken tören yok). */
export function freshUnlocks(sv: SaveData, open = openRoster()): AnyPersonaId[] {
  if (open) return [];
  return ORDER.filter((id) => UNLOCK[id] && isUnlocked(id, sv) && !sv.seenUnlock.includes(id));
}
