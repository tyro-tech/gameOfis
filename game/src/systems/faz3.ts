/**
 * Faz 3 mantığı (docs/design/faz3-systems.md R20 + R17): bayrak, Performans Notu, Başlangıç Zimmeti, Kıdem ↔ Esnek
 * Kadro ikizi. Saf modül (sahne bilmez; Vitest `faz3.test.ts`). Sahne kancaları: GameScene (run başı, hasar, ölüm),
 * meta.ts (prim, gün sonu), AgendaScene (not seçimi), ShopScene (Özlük v2), ServiceRecordScene (rozet).
 *
 * BAYRAK: `faz3.json approved: false` iken (ve `?faz3` yokken) hiçbir fonksiyon oyunu değiştirmez: not 0, zimmet yok,
 * ikiz hep Kıdem. Metinler ekip onaylı (approvals/2026-12-02-faz3-lines.md), yine de yalnız bayrak açıkken görünür.
 * Kayıt göçü yok: tüm alanlar isteğe bağlı (`SaveData.grade?`, `zimmet?`, `twin?`), yoksa bugünkü davranış.
 */
import { FAZ3, GRADE, type Faz3Data, type GradeData } from '../data';

/** `?faz3`: onaysız Faz 3'ü yerel testte açar. */
export const FAZ3_HOOK = (search: string) => /[?&]faz3\b/.test(search);
/** Faz 3 açık mı: onay (`approved: true`) ya da yerel test kancası. */
export const faz3On = (search = '', data: Faz3Data = FAZ3) => data.approved === true || FAZ3_HOOK(search);

// ---------- R20 Performans Notu ----------
/** Kayıt: açık en yüksek not, seçili not, persona başına zafer alınan en yüksek not (Sicil rozeti) */
export interface GradeSave {
  open: number;
  pick: number;
  best: Record<string, number>;
}
interface GradeSv {
  finale?: string;
  finaleBy?: 'story';
  grade?: GradeSave;
}
export const gradeMax = (d: GradeData = GRADE) => d.steps.length;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(v) || 0));

/**
 * Açık en yüksek not: kayıttaki, final görülmüşse en az 1 (eski kayıt göçsüz). Final yoksa 0. Yalnız Hikâye sonu
 * (`finaleBy: 'story'`, F4F) açmaz: R20 Survivor finalinin ödülü.
 */
export function gradeOpen(sv: GradeSv, d: GradeData = GRADE): number {
  const base = sv.finale && sv.finaleBy !== 'story' ? 1 : 0;
  return clamp(Math.max(base, sv.grade?.open ?? 0), 0, gradeMax(d));
}
/** Seçili not: kayıtta yoksa en yüksek açık not (seçici orada açılır), açığın üstüne çıkamaz. */
export function gradePick(sv: GradeSv, d: GradeData = GRADE): number {
  const open = gradeOpen(sv, d);
  return clamp(sv.grade?.pick ?? open, 0, open);
}
/** Seçimi yaz (0 = not yok); açığın üstü kesilir. Dönen: yazılan not. */
export function setGradePick(sv: GradeSv, n: number, d: GradeData = GRADE): number {
  const open = gradeOpen(sv, d),
    pick = clamp(n, 0, open);
  sv.grade = { open, pick, best: sv.grade?.best ?? {} };
  return pick;
}

/** Notun birikimli etkisi: Not N, 1..N kademelerinin hepsini taşır. `modOn`: R13 boss maddesi açık mı (Faz 2). */
export interface GradeFx {
  n: number;
  /** sabah "Lanetsiz" yok: her gün bir lanet zorunlu */
  curse: boolean;
  ehp: number;
  boss: number;
  /** her boss'ta gündem maddesi (R13 açıkken Not 3'ün ekseni) */
  modAll: boolean;
  spawn: number;
  /** dirilme serbest mi (Not 5'te false) */
  revive: boolean;
  /** prim çarpanı ×(1 + payPer × N) */
  pay: number;
}
export function gradeFx(n: number, modOn: boolean, d: GradeData = GRADE): GradeFx {
  const k = clamp(n, 0, gradeMax(d)),
    fx: GradeFx = { n: k, curse: false, ehp: 1, boss: 1, modAll: false, spawn: 1, revive: true, pay: 1 };
  for (const s of d.steps.slice(0, k)) {
    if (s.curse) fx.curse = true;
    if (s.ehp) fx.ehp *= s.ehp;
    if (modOn && s.modAll) fx.modAll = true;
    else if (s.boss) fx.boss *= s.boss;
    if (s.spawn) fx.spawn *= s.spawn;
    if (s.revive === 0) fx.revive = false;
  }
  fx.pay = 1 + d.payPer * k;
  return fx;
}
/** Hafta rampası: not ≥ 1 iken `freezeWeek`'te donar (not, hafta artışının yerini alır). Not 0 = bugünkü. */
export const gradeWeek = (w: number, n: number, d: GradeData = GRADE) =>
  n >= 1 ? Math.min(w, d.freezeWeek) : w;
/** Hafta zorluğunun üstüne notun eksenleri (düşman canı, boss canı, doğma hızı). */
export function gradeWs<T extends { hp: number; boss: number; spawn: number }>(ws: T, fx: GradeFx): T {
  return { ...ws, hp: ws.hp * fx.ehp, boss: ws.boss * fx.boss, spawn: ws.spawn * fx.spawn };
}
/** Kademe metni (1..N): ad + açıklama (R13 açıkken Not 3 `descMod`). 0 ya da sınır dışı → null. */
export function gradeText(
  n: number,
  modOn: boolean,
  d: GradeData = GRADE,
): { name: string; desc: string } | null {
  const s = d.steps[n - 1];
  if (!s || n < 1) return null;
  return { name: s.name, desc: modOn && s.modAll && s.descMod ? s.descMod : s.desc };
}

/**
 * Gün sonu (meta.applyDayEnd): kazanınca persona rozeti (en yüksek not); seçili not = açık en yüksek not iken Cuma
 * kazanılırsa bir sonraki not açılır ve seçici ona geçer. Dönen: yeni açılan not (yoksa 0). Not 0 iken dokunmaz.
 */
export function gradeDayEnd(
  sv: GradeSv,
  r: { win: boolean; friday: boolean; persona?: string; grade?: number },
  d: GradeData = GRADE,
): number {
  const g = r.grade ?? 0;
  if (g < 1 || !r.win) return 0;
  const open = gradeOpen(sv, d),
    st = (sv.grade = { open, pick: gradePick(sv, d), best: { ...(sv.grade?.best ?? {}) } });
  if (r.persona) st.best[r.persona] = Math.max(st.best[r.persona] ?? 0, g);
  if (r.friday && g >= open && open < gradeMax(d)) {
    st.open = open + 1;
    st.pick = st.open;
    return st.open;
  }
  return 0;
}
/** Not 5 (dirilme kapalı) iken terfi havuzundan çıkan dirilme kartları (persona ayrıcalığı) */
export const REVIVE_PERKS = ['bilen'];
/**
 * Not ≥ 1 sabah laneti zorunlu: Mesai Kartı "Lanetsiz"i göstermez. Kart atlanmışsa (`?test`, gündemsiz gün) ya da
 * seçim yoksa günün ilk lanet adayı uygulanır. `cands` systems/agenda.ts pickCurses (tohumlu, kayıt değişmez).
 */
export const forcedCurse = (fx: GradeFx, cur: string | null, cands: () => { id: string }[]) =>
  cur ?? (fx.curse ? (cands()[0]?.id ?? null) : null);
/** Sicil rozeti: personanın zafer aldığı en yüksek not (0 = yok) */
export const gradeBest = (sv: GradeSv, persona: string) => sv.grade?.best?.[persona] ?? 0;

// ---------- R17 Özlük v2 ----------
export type Twin = 'kidem' | 'esnek';
interface OzlukSv {
  up: Record<string, number>;
  zimmet?: string;
  twin?: { kidem: Twin };
}
const lv = (sv: OzlukSv, id: string) => sv.up?.[id] ?? 0;
/** Kıdem ikizinde yürürlükteki kalem (bayrak kapalıyken ya da kayıtta yoksa Kıdem). */
export const twinOf = (sv: OzlukSv, on: boolean): Twin =>
  on && sv.twin?.kidem === 'esnek' ? 'esnek' : 'kidem';
/** Kıdem'in hasar azaltma seviyesi (Esnek yürürlükteyse 0). */
export const kidemLv = (sv: OzlukSv, on: boolean) => (twinOf(sv, on) === 'kidem' ? lv(sv, 'kidem') : 0);
/** Esnek Kadro: hasarı hiç almama ihtimali (sv × per, tavan cap); yürürlükte değilse 0. */
export function esnekP(sv: OzlukSv, on: boolean, d: Faz3Data = FAZ3): number {
  return twinOf(sv, on) === 'esnek' ? Math.min(d.esnek.cap, d.esnek.per * lv(sv, 'esnek')) : 0;
}
/** İkizi değiştir (bedava): seviyesi 0 olan Esnek yürürlüğe giremez. Dönen: değişti mi. */
export function setTwin(sv: OzlukSv, t: Twin): boolean {
  if (t === 'esnek' && lv(sv, 'esnek') < 1) return false;
  const cur = sv.twin?.kidem ?? 'kidem';
  if (cur === t) return false;
  sv.twin = { kidem: t };
  return true;
}
/** Esnek ilk kez alınınca, Kıdem hiç alınmamışsa yürürlüğe girer (seviyesiz Kıdem'de kalmak tuzak olurdu). */
export function onTwinBought(sv: OzlukSv, id: string) {
  if (id === 'esnek' && lv(sv, 'esnek') === 1 && lv(sv, 'kidem') === 0) setTwin(sv, 'esnek');
}
/** Zimmetli pasif: kayıttaki geçerli seçim, yoksa listenin ilki. */
export function zimmetId(sv: OzlukSv, d: Faz3Data = FAZ3): string {
  return sv.zimmet && d.zimmet.ids.includes(sv.zimmet) ? sv.zimmet : d.zimmet.ids[0];
}
/** Run başı pasifler: Zimmet alınmışsa seçili pasif `zimmet.lv` seviyesinde; değilse boş. */
export function zimmetPas(sv: OzlukSv, on: boolean, d: Faz3Data = FAZ3): Record<string, number> {
  return on && lv(sv, 'zimmet') > 0 ? { [zimmetId(sv, d)]: d.zimmet.lv } : {};
}
/** Özlük'te sıradaki pasife geç (bedava, döner). Dönen: yeni id. */
export function cycleZimmet(sv: OzlukSv, dir = 1, d: Faz3Data = FAZ3): string {
  const ids = d.zimmet.ids,
    i = ids.indexOf(zimmetId(sv, d)),
    n = ids[(i + dir + ids.length) % ids.length];
  sv.zimmet = n;
  return n;
}
