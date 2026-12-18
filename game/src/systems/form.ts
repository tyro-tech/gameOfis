import MODES_ from '../data/modes.json';
import { SURVIVOR } from '../data';
import { MODES, type ModeId } from './mode';
import type { SaveData } from './save';

/**
 * Aday Beyan Formu (survivor-mode.md §8, Cenk onaylı 2026-12-18): Mülakat Günü zorluk merdiveni. Saf: Phaser yok, `Save`
 * yok, RNG yok. Profil mod verisinden (`modes.json` `form` → `formRules`); `none` ya da `ivOnly` profilin takvimli günü
 * (?iv=0) → form yok, `FX0` (K0: bütün çarpanlar 1, bayraklar kapalı; çağıranlar bugünkü yola düşer, RNG çekilmez).
 * - Doğrusal ve birikimli: kademe k, 1..k'nın hepsini içerir (`formFx`: çarpanlar çarpılır, listeler birleşir).
 * - Açılma: kademe k, mekânda K(k−1) ile 18:00'e ulaşınca açılır (`formEnd`; kayıt `form.open[mekân]`).
 * - Seçim kayıtta mekân başına (`form.pick`); açık en yüksek kademeyle kırpılır.
 * - Ödül güç değil: ₺ çarpanı (`mult`) ve ilk bitiş primi persona × kademe başına bir kez `first × K` (`form.first`).
 */
export interface FormFxRaw {
  hp?: number;
  tea?: number;
  dmg?: number;
  elites?: string[];
  boss?: number;
  doors?: number;
  group?: number;
  xp?: number;
  shoot?: { types: string[]; w: number };
  cam?: CamCfg;
  cards?: number;
  hybrid?: HybridCfg;
  revive?: boolean;
}
export interface CamCfg {
  /** bu kadar sn hareketsiz kalınca */
  idle: number;
  /** düşman hız katı (tam açıkken) */
  spd: number;
  /** hareket edince bu kadar sn'de söner */
  fade: number;
}
export interface HybridCfg {
  /** döngü (gerçek sn) */
  T: number;
  /** döngünün sakin kısmı (sn) */
  calm: number;
  /** yoğun kısımda doğuş katı */
  mul: number;
}
export interface FormTier {
  k: number;
  name: string;
  /** beyan maddesi (onaylı mizah satırı; `approved` false → çıkmaz) */
  decl: string;
  /** ₺ çarpanı */
  mult: number;
  fx: FormFxRaw;
  /** düz etki satırı; `{n}` `n` alanının değerinden */
  eff: string;
  n?: keyof FormFxRaw;
}
export interface FormText {
  title: string;
  sub: string;
  tier: string;
  zero: string;
  mult: string;
  locked: string;
  first: string;
  firstDone: string;
  sign: string;
  stamp: string;
  risk: string;
  karne: string;
  karneFirst: string;
  hud: string;
}
export interface FormData {
  approved: boolean;
  /** ilk bitiş primi birimi (₺ × K) */
  first: number;
  tiers: FormTier[];
  text: FormText;
}
export const FORM = (SURVIVOR as unknown as { form: FormData }).form;

/** Birikimli etki (K0 = `FX0`). */
export interface FormFx {
  k: number;
  hp: number;
  tea: number;
  dmg: number;
  elites: readonly string[];
  boss: number;
  doors: number;
  group: number;
  xp: number;
  shoot: { types: readonly string[]; w: number } | null;
  cam: CamCfg | null;
  /** terfi seçeneği tavanı (3 = bugünkü) */
  cards: number;
  hybrid: HybridCfg | null;
  revive: boolean;
  /** ₺ çarpanı */
  mult: number;
}
export const FX0: Readonly<FormFx> = Object.freeze({
  k: 0,
  hp: 1,
  tea: 1,
  dmg: 1,
  elites: [],
  boss: 1,
  doors: 1,
  group: 1,
  xp: 1,
  shoot: null,
  cam: null,
  cards: 3,
  hybrid: null,
  revive: true,
  mult: 1,
});

export const formMax = (d: FormData = FORM) => d.tiers.length;
const clampK = (k: unknown, max: number) =>
  typeof k === 'number' && Number.isFinite(k) ? Math.max(0, Math.min(max, Math.floor(k))) : 0;

/** Kademe k'nın birikimli etkisi (1..k). Bilinmeyen/bozuk k → sınırlara kırpılır. */
export function formFx(k: number, d: FormData = FORM): FormFx {
  const n = clampK(k, formMax(d)),
    o: FormFx = { ...FX0, k: n, elites: [] };
  const els: string[] = [];
  for (const t of d.tiers.slice(0, n)) {
    const f = t.fx;
    if (f.hp) o.hp *= f.hp;
    if (f.tea !== undefined) o.tea *= f.tea;
    if (f.dmg) o.dmg *= f.dmg;
    if (f.elites) els.push(...f.elites);
    if (f.boss) o.boss *= f.boss;
    if (f.doors) o.doors = Math.max(o.doors, f.doors);
    if (f.group) o.group *= f.group;
    if (f.xp) o.xp *= f.xp;
    if (f.shoot) o.shoot = f.shoot;
    if (f.cam) o.cam = f.cam;
    if (f.cards) o.cards = Math.min(o.cards, f.cards);
    if (f.hybrid) o.hybrid = f.hybrid;
    if (f.revive === false) o.revive = false;
    o.mult = t.mult;
  }
  o.elites = els;
  return o;
}

interface FormRule {
  ivOnly?: boolean;
}
const RULES = (MODES_ as unknown as { formRules: Record<string, FormRule | null> }).formRules;

/** Run'ın form profili: mod verisinden; kapalı ya da ivOnly + mülakat dışı → null. */
export function formRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): FormRule | null {
  if (!cfg) return null;
  const r = RULES[MODES[cfg.mode]?.form ?? 'none'] ?? null;
  if (!r) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

// ---------- kayıt ----------

/** `form` kayıt dilimi (şema 13). Mekân id'si `survivor.json venue`; persona id. */
export interface FormSave {
  /** mekân → seçili kademe */
  pick: Record<string, number>;
  /** mekân → açık en yüksek kademe */
  open: Record<string, number>;
  /** persona → ilk bitiş primi alınmış kademeler (artan) */
  first: Record<string, number[]>;
}
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const kMap = (v: unknown, max: number) =>
  Object.fromEntries(
    Object.entries(isObj(v) ? v : {})
      .map(([k, x]) => [k, clampK(x, max)] as const)
      .filter(([, x]) => x > 0),
  );

/** Kayıttaki form (eski kayıtta yok; bozuk değer düşer). Yerinde normalize eder. */
export function formOf(sv: Pick<SaveData, 'form'>, d: FormData = FORM): FormSave {
  const o: Record<string, unknown> = isObj(sv.form) ? (sv.form as unknown as Record<string, unknown>) : {},
    max = formMax(d),
    first = isObj(o.first) ? o.first : {};
  sv.form = {
    pick: kMap(o.pick, max),
    open: kMap(o.open, max),
    first: Object.fromEntries(
      Object.entries(first)
        .map(([p, ks]) => [
          p,
          [...new Set(Array.isArray(ks) ? ks.map((k) => clampK(k, max)).filter((k) => k > 0) : [])].sort(
            (a, b) => a - b,
          ),
        ])
        .filter(([, ks]) => ks.length),
    ),
  };
  return sv.form;
}

/** Mekânda açık en yüksek kademe (yazmaz). */
export function openMax(sv: Pick<SaveData, 'form'>, venue: string, d: FormData = FORM): number {
  return clampK(isObj(sv.form) && isObj(sv.form.open) ? sv.form.open[venue] : 0, formMax(d));
}
/** Mekânın seçili kademesi, açık olanla kırpılmış (yazmaz). */
export function pickOf(sv: Pick<SaveData, 'form'>, venue: string, d: FormData = FORM): number {
  const k = clampK(isObj(sv.form) && isObj(sv.form.pick) ? sv.form.pick[venue] : 0, formMax(d));
  return Math.min(k, openMax(sv, venue, d));
}
/** Seçimi kaydet (bellekte); kilitli kademe seçilemez. Döner: kaydedilen kademe. */
export function setPick(sv: Pick<SaveData, 'form'>, venue: string, k: number, d: FormData = FORM): number {
  const f = formOf(sv, d),
    n = Math.min(clampK(k, formMax(d)), openMax(sv, venue, d));
  if (n > 0) f.pick[venue] = n;
  else delete f.pick[venue];
  return n;
}
/** Persona × kademe ilk bitiş primi (alındıysa ya da K0 → 0). Yazmaz. */
export function firstPrize(
  sv: Pick<SaveData, 'form'>,
  persona: string,
  k: number,
  d: FormData = FORM,
): number {
  const n = clampK(k, formMax(d));
  if (n <= 0) return 0;
  const got = isObj(sv.form) && isObj(sv.form.first) ? sv.form.first[persona] : undefined;
  return Array.isArray(got) && got.includes(n) ? 0 : d.first * n;
}

/** Run sonu (bellekte): 18:00'e ulaşıldıysa sonraki kademe açılır, ilk bitiş primi bir kez işlenir. */
export function formEnd(
  sv: Pick<SaveData, 'form'>,
  r: { venue: string; persona: string; k: number; done: boolean },
  d: FormData = FORM,
): { first: number; opened: number | null } {
  if (!r.done) return { first: 0, opened: null };
  const k = clampK(r.k, formMax(d)),
    first = firstPrize(sv, r.persona, k, d),
    f = formOf(sv, d);
  if (first > 0) f.first[r.persona] = [...(f.first[r.persona] ?? []), k].sort((a, b) => a - b);
  let opened: number | null = null;
  if (k + 1 <= formMax(d) && (f.open[r.venue] ?? 0) < k + 1) {
    f.open[r.venue] = k + 1;
    opened = k + 1;
  }
  return { first, opened };
}

// ---------- ekran modeli ----------

export const multStr = (x: number) => `×${String(Math.round(x * 100) / 100).replace('.', ',')}`;

/** Düz etki satırı: `{n}` tier'ın `n` alanından (yüzde, sn ya da kat). */
export function effText(t: FormTier): string {
  const v = t.n ? t.fx[t.n] : undefined;
  let n = '';
  if (typeof v === 'number') n = String(Math.round(Math.abs(v - 1) * 100));
  else if (t.n === 'cam' && t.fx.cam) n = String(t.fx.cam.idle).replace('.', ',');
  else if (t.n === 'shoot' && t.fx.shoot) n = String(t.fx.shoot.w);
  return t.eff.replace('{n}', n);
}

export interface FormRow {
  k: number;
  label: string;
  mult: string;
  name: string;
  /** beyan maddesi (onaysızken boş) */
  decl: string;
  eff: string;
  locked: boolean;
  /** kilitliyse şart */
  lock: string;
  /** ilk bitiş primi satırı (K0'da boş) */
  first: string;
}
/** Form satırları (K0 + K1..K10): kilitli görünür ama seçilemez, şartı yazılı. */
export function formRows(
  sv: Pick<SaveData, 'form'>,
  venue: string,
  persona: string,
  d: FormData = FORM,
): FormRow[] {
  const T = d.text,
    open = openMax(sv, venue, d),
    rows: FormRow[] = [
      {
        k: 0,
        label: T.zero,
        mult: T.mult.replace('{x}', multStr(1).slice(1)),
        name: '',
        decl: '',
        eff: '',
        locked: false,
        lock: '',
        first: '',
      },
    ];
  for (const t of d.tiers) {
    const fp = firstPrize(sv, persona, t.k, d);
    rows.push({
      k: t.k,
      label: T.tier.replace('{n}', String(t.k)),
      mult: T.mult.replace('{x}', multStr(t.mult).slice(1)),
      name: t.name,
      decl: d.approved ? t.decl : '',
      eff: effText(t),
      locked: t.k > open,
      lock: t.k > open ? T.locked.replace('{p}', String(t.k - 1)) : '',
      first: fp > 0 ? T.first.replace('{n}', String(fp)) : T.firstDone,
    });
  }
  return rows;
}

// ---------- mekanik ----------

/** K8 Kamera Her Yerde durumu: hareketsiz süre ve açıklık (0..1). */
export interface CamState {
  idle: number;
  lv: number;
}
/** Bir adım: duran oyuncu `idle` sn sonra tam açar; hareket edince `fade` sn'de söner. Döner: düşman hız katı. */
export function camStep(st: CamState, moving: boolean, dt: number, c: CamCfg | null): number {
  if (!c || !(dt >= 0)) return 1;
  if (moving) {
    st.idle = 0;
    st.lv = c.fade > 0 ? Math.max(0, st.lv - dt / c.fade) : 0;
  } else {
    st.idle += dt;
    if (st.idle >= c.idle) st.lv = 1;
  }
  return 1 + (c.spd - 1) * st.lv;
}

/** K10 Hibrit Model: döngünün yoğun kısmında doğuş katı (gerçek sn `rt`); yoksa 1. */
export function hybridMul(rt: number, h: HybridCfg | null): number {
  if (!h || !(h.T > 0) || !Number.isFinite(rt)) return 1;
  const ph = ((rt % h.T) + h.T) % h.T;
  return ph < h.calm ? 1 : h.mul;
}

/** K7: satır tiplerinde mermi atanların payı `w` kat (listeye ek kopya; tek `pick`, RNG sayısı aynı). */
export function shootTypes(types: readonly string[], s: FormFx['shoot']): readonly string[] {
  if (!s || s.w <= 1) return types;
  const extra: string[] = [];
  for (const t of types) if (s.types.includes(t)) for (let i = 1; i < Math.round(s.w); i++) extra.push(t);
  return extra.length ? [...types, ...extra] : types;
}

/**
 * K9: terfi seçeneği tavanı (3 = bugünkü, dokunmaz). `keep` (imza ailesi kartı, Faz D garantisi) kesilen kuyruktaysa ve
 * baştakilerde yoksa son baştaki `swap` kartın yerine geçer (evrim/Tadil gibi sabit kartlar `swap` değil; RNG yok).
 */
export function capCards<T>(
  opts: T[],
  cap: number,
  keep?: (x: T) => boolean,
  swap: (x: T) => boolean = () => true,
): T[] {
  if (cap >= 3 || opts.length <= cap) return opts;
  const head = opts.slice(0, Math.max(1, cap));
  if (!keep || head.some(keep)) return head;
  const k = opts.slice(head.length).find(keep);
  if (k === undefined) return head;
  for (let i = head.length - 1; i >= 0; i--)
    if (swap(head[i])) {
      head[i] = k;
      break;
    }
  return head;
}

// ---------- sahne yardımcıları ----------

/** Spawn zorluğuna kademe (K1 sıradan can, K4 boss canı, K6 XP); K0 → aynı nesne (çarpan yok, bayt bayt). */
export function formDiff<T extends { hp: number; xp: number }>(dv: T, f: FormFx, boss: boolean): T {
  if (f.k === 0) return dv;
  return { ...dv, hp: dv.hp * (boss ? f.boss : f.hp), xp: dv.xp * f.xp };
}

/** K4: ek elit saatleri çizelge verisine (`ivEvents` S); ek yoksa aynı veri. */
export function formElites<S extends { elites: { at: string; type?: string }[] }>(f: FormFx, S: S): S {
  return f.elites.length ? { ...S, elites: [...S.elites, ...f.elites.map((at) => ({ at }))] } : S;
}

/**
 * Test/bot kancası: sahne verisi `form` (sayı) ya da `?test&form=N` (kilit yok sayılır; oyuncu yolu kayıttaki seçim).
 * Yoksa null.
 */
export function formForce(d: unknown, search: string): number | null {
  const v = (d as { form?: unknown } | null)?.form;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const q = new URLSearchParams(search);
  if (!q.has('test')) return null;
  const n = Number(q.get('form'));
  return q.has('form') && Number.isFinite(n) ? n : null;
}

/**
 * Karne ₺ satırları (compact karne `payRows`): K ≥ 1 iken "Beyan çarpanı · KADEME n" + "₺ ×x", ilk bitiş primi
 * ödendiyse ikinci satır. K0 ya da formsuz run → boş (kart main ile aynı).
 */
export function formPayRows(f: { k: number; mult: number; first: number } | null | undefined) {
  if (!f || f.k < 1) return [];
  const T = FORM.text,
    rows = [
      {
        label: `${T.karne} · ${T.tier.replace('{n}', String(f.k))}`,
        value: T.mult.replace('{x}', multStr(f.mult).slice(1)),
      },
    ];
  if (f.first > 0) {
    const [lab] = T.karneFirst.split(' +');
    rows.push({ label: lab, value: `+₺${f.first}` });
  }
  return rows;
}
