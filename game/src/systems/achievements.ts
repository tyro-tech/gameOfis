import {
  ACH,
  OFFER,
  PERSONA,
  SURVIVOR,
  openRoster,
  type AchData,
  type AchDef,
  type AchUnlock,
} from '../data';
import type { SaveData } from './save';

/**
 * Survivor Mülakat Günü ilk 20 başarım (survivor-mode.md §7.3; veri `goals.json survivor`). Saf: Phaser yok, `Save`
 * yok. Yalnız Survivor Mülakat run'ı sonunda işlenir (`applyAch`, interview kuralı); Hikâye / Fazla Mesai / Vaka
 * yazmaz. Her başarım bir şey açar; açılan her şey kayıtta (`ach.open`, `persona:ibo`, `stage:yemekhane` …), oyunda
 * karşılığı olmayanlar (`isLive` false: mekânlar, Aday Beyan Formu, rozet/çerçeve/unvan) yalnız kayıt + karne bandı.
 * Duyuru oyun içinde değil, karnede: en çok `ACH.max` band (`karneBands`), fazlası Sicil'de "yeni" kalır.
 */

export interface AchCount {
  /** 12:00'yi gören mülakat */
  noon: number;
  /** devrilen boss (toplam) */
  boss: number;
  /** keşfedilen farklı evrimler (Mülakat run'ında) */
  evos: string[];
  /** tek mülakatta en çok etkisiz */
  kills1: number;
  /** 18:00'e ulaşan farklı personalar */
  p18: string[];
  /** 18:00'e ulaşılan farklı mekânlar */
  v18: string[];
  /** 18:00'e ulaşılan en yüksek Aday Beyan Formu kademesi (form henüz yok: 0) */
  pol: number;
  /** hiç hasar almadan devrilen boss (toplam) */
  nohit: number;
  /** tek mülakatta devrilen en çok farklı boss */
  bosses1: number;
  /** kırılan kırılabilir eşyalar (toplam; loot paketi). İsteğe bağlı: ilk kırılışa kadar kayda yazılmaz, yoksa 0
   * (şema 12 aynı; 11→12 göçünün çıktısı değişmez) */
  broke?: number;
}
export interface AchSave {
  /** şema 12 göçünde açık olan personalar (kazanılmış persona kapanmaz) */
  keep: string[];
  /** biten başarımlar (sırayla) */
  done: string[];
  /** karnede ya da Sicil'de gösterilmiş başarımlar */
  seen: string[];
  /** açılan her şey (`<tür>:<id>`), `done`'dan türetilir ve yazılır: kayıtta "açıldı" bilgisi */
  open: string[];
  c: AchCount;
}

const n0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const strs = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];

/** Kayıttaki başarım dosyası (yeni kayıtta yok → boş; bozuk alan onarılır). Yerinde normalize eder. */
export function achOf(sv: Pick<SaveData, 'ach'>): AchSave {
  const o = (sv.ach && typeof sv.ach === 'object' ? sv.ach : {}) as Partial<AchSave>,
    c = (o.c && typeof o.c === 'object' ? o.c : {}) as Partial<AchCount>;
  sv.ach = {
    keep: strs(o.keep),
    done: strs(o.done),
    seen: strs(o.seen),
    open: strs(o.open),
    c: {
      noon: n0(c.noon),
      boss: n0(c.boss),
      evos: strs(c.evos),
      kills1: n0(c.kills1),
      p18: strs(c.p18),
      v18: strs(c.v18),
      pol: n0(c.pol),
      nohit: n0(c.nohit),
      bosses1: n0(c.bosses1),
      ...(c.broke !== undefined ? { broke: n0(c.broke) } : {}),
    },
  };
  return sv.ach;
}
/** Biten başarım id'leri (kayıt yoksa boş; yazmaz) */
export const achDone = (sv: Pick<SaveData, 'ach'>): string[] =>
  Array.isArray(sv.ach?.done) ? sv.ach.done : [];

/** Açılım anahtarı: `persona:ibo`, `stage:yemekhane`, `policy:1` … */
export const unlockKey = (u: AchUnlock): string => {
  const [k, v] = Object.entries(u)[0] ?? ['?', '?'];
  return `${k}:${v}`;
};
/** Bu açılımın oyunda gerçek karşılığı var mı (yoksa yalnız kayıt + karne bandı; El Kitabı'nda yer tutucu) */
export function isLive(u: AchUnlock): boolean {
  if (u.persona || u.upg || u.relic) return true;
  if (u.ending === 'sizi') return true; // gizli son ADR 0022'den beri oynanıyor; başarım kaydı
  if (u.policy) return true; // Aday Beyan Formu (survivor-mode.md §8, systems/form.ts) oynanıyor
  if (u.stage) return !!SURVIVOR.venues[u.stage]?.open; // seçilebilir mekân (systems/venue.ts)
  return false;
}

/** Mekân açık mı (baştan açık, herkese seçilebilir ya da başarımla) */
export const stageOpen = (id: string, sv: Pick<SaveData, 'ach'>, d: AchData = ACH) =>
  d.start.stage.includes(id) ||
  !!SURVIVOR.venues[id]?.open ||
  (Array.isArray(sv.ach?.open) && sv.ach.open.includes(`stage:${id}`));

/** Sayaç değeri (iv sayaçları `interview-result.ts ivOf`, gerisi `ach.c`) */
export function achStat(stat: string, sv: Pick<SaveData, 'ach' | 'iv'>): number {
  const c = (sv.ach?.c ?? {}) as Partial<AchCount>,
    iv = sv.iv;
  if (stat.startsWith('v18:')) return strs(c.v18).includes(stat.slice(4)) ? 1 : 0;
  switch (stat) {
    case 'runs':
      return n0(iv?.runs);
    case 'done':
      return n0(iv?.done);
    case 'endure':
      return n0(iv?.best);
    case 'sizi':
      return n0(iv?.sizi);
    case 'evos':
    case 'p18':
    case 'v18':
      return strs(c[stat]).length;
    case 'noon':
    case 'boss':
    case 'kills1':
    case 'pol':
    case 'nohit':
    case 'bosses1':
    case 'broke':
      return n0(c[stat]);
    default:
      return 0;
  }
}
/** Ön koşul: `stage:<id>` mekân açık olmalı (başka ön koşul bilgi amaçlı) */
export const reqOk = (def: AchDef, sv: Pick<SaveData, 'ach'>, d: AchData = ACH) =>
  !def.req?.startsWith('stage:') || stageOpen(def.req.slice(6), sv, d);

/** Mülakat run'ının başarım olguları (GameScene `endInterview`) */
export interface AchRun {
  persona: string;
  venue: string;
  /** 12:00 görüldü */
  noon: boolean;
  /** 18:00'e ulaşıldı */
  done: boolean;
  kills: number;
  /** bu run'da kırılan kırılabilir eşya (loot kapalıyken 0) */
  broke?: number;
  /** devrilen boss tipleri (tekrar olabilir; Sizi Ararız hariç) */
  bosses: string[];
  /** bu run'da yapılan evrimler (`evos.json to`) */
  evos: string[];
  /** hiç hasar almadan devrilen boss sayısı */
  nohit: number;
  /** Aday Beyan Formu kademesi (form henüz yok: 0) */
  policy: number;
}

/**
 * Run'ı say, yeni biten başarımları işle (bellekte; yazma çağıranda). Çağrı `applyInterviewEnd`'den SONRA (iv
 * sayaçları güncel). Döner: bu run'da biten başarımlar (tanım sırası).
 */
export function applyAch(sv: SaveData, run: AchRun, d: AchData = ACH): AchDef[] {
  const a = achOf(sv),
    c = a.c,
    bosses = [...new Set(run.bosses)];
  if (run.noon) c.noon++;
  c.boss += run.bosses.length;
  for (const e of run.evos) if (!c.evos.includes(e)) c.evos.push(e);
  c.kills1 = Math.max(c.kills1, n0(run.kills));
  c.nohit += n0(run.nohit);
  c.bosses1 = Math.max(c.bosses1, bosses.length);
  if (n0(run.broke) > 0) c.broke = n0(c.broke) + n0(run.broke);
  if (run.done) {
    if (!c.p18.includes(run.persona)) c.p18.push(run.persona);
    if (!c.v18.includes(run.venue)) c.v18.push(run.venue);
    c.pol = Math.max(c.pol, n0(run.policy));
  }
  return settleAch(sv, d);
}
/** Koşulu tutan bitmemiş başarımları bitir (zincir: açılan mekân aynı anda başka başarımın ön koşulunu açabilir). */
export function settleAch(sv: SaveData, d: AchData = ACH): AchDef[] {
  const a = achOf(sv),
    out: AchDef[] = [];
  for (let again = true; again;) {
    again = false;
    for (const def of d.goals) {
      if (a.done.includes(def.id) || !reqOk(def, sv, d) || achStat(def.stat, sv) < def.need) continue;
      a.done.push(def.id);
      for (const u of def.unlock) if (!a.open.includes(unlockKey(u))) a.open.push(unlockKey(u));
      out.push(def);
      again = true;
    }
  }
  return out;
}

/** Karne bandı: en çok `max` yeni başarım, gösterilenler görüldü sayılır; kalanlar Sicil'de "yeni". */
export function karneBands(
  sv: SaveData,
  fresh: readonly AchDef[],
  d: AchData = ACH,
): { shown: AchDef[]; more: number } {
  const a = achOf(sv),
    shown = fresh.slice(0, Math.max(0, d.max));
  for (const def of shown) if (!a.seen.includes(def.id)) a.seen.push(def.id);
  return { shown, more: fresh.length - shown.length };
}
/** Sicil'de henüz görülmemiş biten başarımlar */
export const achUnseen = (sv: Pick<SaveData, 'ach'>) =>
  achDone(sv).filter((id) => !(Array.isArray(sv.ach?.seen) && sv.ach.seen.includes(id)));
/** Sicil sekmesi açılınca hepsi görüldü */
export function markAchSeen(sv: SaveData) {
  const a = achOf(sv);
  for (const id of a.done) if (!a.seen.includes(id)) a.seen.push(id);
}

// ---------- persona rejimi ----------

/** Başarımla açılan personalar → başarım tanımı */
export function personaAch(id: string, d: AchData = ACH): AchDef | undefined {
  return d.goals.find((g) => g.unlock.some((u) => u.persona === id));
}
/** Persona başarımın koşulu bugün tutulamaz (Aday Beyan Formu yok): eski koşul köprü olur */
export const bridged = (def: AchDef) => def.req === 'policy';
/**
 * Survivor rejiminde persona açık mı: şema 12'de açık olan (kazanılmış kapanmaz) ∪ başarımla açılan. `null`: bu persona
 * tabloda yok (eski kural geçerli: Pınar, Serkan, Murat). `legacy` köprülü personanın eski koşulu.
 */
export function achPersonaOpen(
  id: string,
  sv: Pick<SaveData, 'ach'>,
  legacy: () => boolean,
  d = ACH,
): boolean | null {
  const def = personaAch(id, d);
  if (!def) return null;
  if (Array.isArray(sv.ach?.keep) && sv.ach.keep.includes(id)) return true;
  if (Array.isArray(sv.ach?.open) && sv.ach.open.includes(`persona:${id}`)) return true;
  return bridged(def) ? legacy() : false;
}

// ---------- metin (onay kapısı) ----------

/** Nötr sistem metni: düz işlev; başlık "Başarım N", band "<açılan> açıldı.", ipucu koşulun düz hâli */
const NEUTRAL_HINT: Record<string, string> = {
  runs: 'Bir mülakatı bitir.',
  noon: "12:00'yi gör.",
  boss: 'Bir boss devir.',
  evos: '{n} farklı evrim yap.',
  done: "18:00'e ulaş.",
  kills1: 'Tek mülakatta {n} etkisiz.',
  p18: "{n} farklı adayla 18:00'e ulaş.",
  v18: "{n} farklı mekânda 18:00'e ulaş.",
  pol: "Kademe {n} ile 18:00'e ulaş.",
  nohit: 'Hasar almadan boss devir.',
  endure: '18:00 sonrası {n} sn dayan.',
  bosses1: 'Tek mülakatta {n} farklı boss devir.',
  sizi: "Sizi Ararız'ı devir.",
  broke: '{n} eşya kır.',
};
export const ACH_NEUTRAL: Record<string, string> = {
  band: 'BAŞARIM',
  more: "+{n} başarım Sicil'de.",
  tab: 'Başarımlar',
  stages: 'Mekânlar',
  live: 'açık',
  soon: 'kayıtta · yakında',
  locked: 'Kilitli',
};
/** Açılım adı (sistem etiketi; mekân adları tasarım belgesinden) */
const NAMES: Record<string, string> = {
  'relic:zimmet': 'Başlangıç Zimmeti',
  'badge:venues': 'Sicil rozeti',
  'frame:kurumsal': 'Karne çerçevesi',
  'frame:altin': 'Altın karne çerçevesi',
  'title:referans': 'Sicil unvanı',
  'ending:sizi': 'Gizli son',
  'badge:esya': 'Eşya rozeti',
};
export function unlockName(u: AchUnlock, d: AchData = ACH): string {
  if (u.persona) return (PERSONA as Record<string, { lakap?: string }>)[u.persona]?.lakap ?? u.persona;
  if (u.stage) return d.stages[u.stage] ?? u.stage;
  if (u.policy) return `Aday Beyan Formu K${u.policy}`;
  if (u.upg) return OFFER.items[u.upg]?.name ?? u.upg;
  return NAMES[unlockKey(u)] ?? unlockKey(u);
}
const fill = (s: string, n?: number) =>
  n === undefined ? s : s.replace('{n}', String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
/** Genel anahtar (band, more, tab, stages …): onaylıysa veri, değilse nötr */
export function at(key: string, n?: number, d: AchData = ACH): string {
  return fill((d.approved ? d.text[key] : undefined) ?? ACH_NEUTRAL[key] ?? key, n);
}
export function achTitle(def: AchDef, d: AchData = ACH): string {
  const i = d.goals.indexOf(def) + 1;
  return (d.approved ? d.text[`${def.id}.t`] : undefined) ?? `Başarım ${i}`;
}
export function achBand(def: AchDef, d: AchData = ACH, open = openRoster()): string {
  // baştan açık persona ya da mekân için "… açıldı" bandı yanlış olur: koşul yazılır
  const free = (u: AchUnlock) => (u.persona ? open : !!u.stage && !!SURVIVOR.venues[u.stage]?.open);
  if (def.unlock.every(free)) return achHint(def, d);
  return (
    (d.approved ? d.text[`${def.id}.band`] : undefined) ??
    `${def.unlock.map((u) => unlockName(u, d)).join(' ve ')} açıldı.`
  );
}
/** İpucu; `{n}` = koşulun sayısı (kademe/etkisiz/sn/evrim/mekân) */
export function achHint(def: AchDef, d: AchData = ACH): string {
  const stage = def.stat.startsWith('v18:') ? def.stat.slice(4) : '';
  const s =
    (d.approved ? d.text[`${def.id}.hint`] : undefined) ??
    (stage ? `${d.stages[stage] ?? stage}: 18:00'e ulaş.` : (NEUTRAL_HINT[def.stat] ?? def.stat));
  return fill(s, def.need);
}
/** Metin anahtarları (Narrative eşlemesi) */
export const ACH_TEXT_KEYS = (d: AchData = ACH) => [
  ...Object.keys(ACH_NEUTRAL),
  ...d.goals.flatMap((g) => [`${g.id}.t`, `${g.id}.band`, `${g.id}.hint`]),
];

/** Açılım kayıtta mı (`relic:zimmet`, `stage:yemekhane` …) */
export const achOpen = (sv: Pick<SaveData, 'ach'>, key: string) =>
  Array.isArray(sv.ach?.open) && sv.ach.open.includes(key);

// ---------- ekran modeli (Sicil Başarımlar sekmesi, El Kitabı Mekânlar) ----------

export interface AchRowView {
  def: AchDef;
  done: boolean;
  /** Sicil'de ilk kez görünüyor ("YENİ") */
  fresh: boolean;
  /** kilitliyken "?" başlık; biterse onaylı başlık */
  title: string;
  /** bittiyse band satırı, değilse ipucu */
  line: string;
  /** açılımların oyunda karşılığı var mı (yoksa "kayıtta · yakında") */
  live: boolean;
  /** sayaç (bitmemişse) */
  n: number;
  need: number;
}
/** Başarım satırları (saf; kaydı değiştirmez). Kilitli: "???" + ipucu + n/need. */
export function achRows(sv: Pick<SaveData, 'ach' | 'iv'>, d: AchData = ACH): AchRowView[] {
  const done = achDone(sv),
    seen = Array.isArray(sv.ach?.seen) ? sv.ach.seen : [];
  return d.goals.map((def) => {
    const ok = done.includes(def.id);
    return {
      def,
      done: ok,
      fresh: ok && !seen.includes(def.id),
      title: ok ? achTitle(def, d) : '???',
      line: ok ? achBand(def, d) : achHint(def, d),
      live: def.unlock.every(isLive),
      n: Math.min(def.need, achStat(def.stat, sv)),
      need: def.need,
    };
  });
}

export interface StageView {
  id: string;
  /** açıksa mekân adı, değilse "?" */
  name: string;
  open: boolean;
  /** oynanabilir mi (`survivor.json venues.<id>.open`) */
  live: boolean;
  /** kilitliyse açan başarımın ipucu */
  hint: string | null;
}
/** El Kitabı "Mekânlar": açık mekân adı + durum, kilitli "?" + açan başarımın ipucu */
export function stageRows(sv: Pick<SaveData, 'ach'>, d: AchData = ACH): StageView[] {
  return Object.keys(d.stages).map((id) => {
    const open = stageOpen(id, sv, d),
      by = d.goals.find((g) => g.unlock.some((u) => u.stage === id));
    return {
      id,
      name: open ? (d.stages[id] ?? id) : '?',
      open,
      live: isLive({ stage: id }),
      hint: open ? null : by ? achHint(by, d) : null,
    };
  });
}
