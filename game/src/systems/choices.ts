import { mulText } from './num-fmt';
import {
  CHOICES,
  ED,
  type AngryFx,
  type Choice,
  type ChoiceData,
  type ChoiceFx,
  type ChoiceScene,
  type ChoiceShow,
  type ChoiceText,
  type RelAxis,
} from '../data';
import { NO_FX, type DayFx } from './agenda';

/**
 * Diyalog seçimi (Kart T10; Katana Zero usulü "lafı kes / yanıt seç"). Saf modül: Phaser yok, Math.random yok
 * (birim testli: choices.test.ts). Sayılar `data/choices.json` (Bedo, docs/design/ulti-and-choices.md §3), ekran
 * `ui/choice-panel.ts` + `scenes/CutScene.ts`, sahneye uygulama `systems/choices-fx.ts`.
 * - Sahne: Murat Bey (10:30 `mid: murat`), müdür (13:20 `mid: can`), boss öncesi (14:40 `mid: bedo`, Cuma 16:00 `gm`; F5O eşit takvim).
 * - Seçim: Dinle (süre dolunca), A, B, Lafı kes. Yalnız o günü etkiler (Cenk); tutum Sicil'e yazılır.
 * - Ara sahneler kapalı ya da sahne "Geç" ile geçildi: nötr (etkisiz, Sicil'e yazılmaz).
 * - METİN KURALI: onaysız mizah satırı repoya girmez. `approved: false` iken özellik oyunda kapalı; `?choices`
 *   yerel test kancası açar ve yalnız nötr yer tutucu gösterir (`PLACEHOLDER`).
 */

/** Faz E katmanı açık mı (`choices.json` `v2.approved`; kapalıyken oyun T10 kurallarıyla). */
export const v2On = (data: ChoiceData = CHOICES) => data.v2?.approved === true;

/**
 * Geçerli seçim verisi: Faz E açıksa sahnelerin etkisi, metni, günleri ve gösterimi `v2`'den, cevap penceresi
 * `v2.answerMs`; kapalıyken veri aynen (bugünkü oyun). Saf.
 */
export function live(data: ChoiceData = CHOICES): ChoiceData {
  const v = data.v2;
  if (!v?.approved) return data;
  const scenes = { ...data.scenes };
  for (const s of ['murat', 'mudur', 'boss'] as const) {
    const n = v.scenes[s];
    if (!n) continue;
    scenes[s] = {
      ...data.scenes[s],
      days: v.days[s],
      fx: n.fx,
      text: n.text,
      show: n.show as Record<Choice, ChoiceShow>,
    };
  }
  return { ...data, timing: { ...data.timing, answerMs: v.answerMs }, scenes };
}

export const CH = live(CHOICES);
export const T = CH.timing;
export const SCENES: readonly ChoiceScene[] = ['murat', 'mudur', 'boss'];
export const PICKS: readonly Choice[] = ['listen', 'a', 'b', 'cut'];

/** `?choices`: onaysız özelliği yerel testte açar (nötr metinle). */
export const CHOICE_HOOK = (search: string) => /[?&]choices\b/.test(search);
/** Özellik açık mı: Cenk onayı (`approved: true`) ya da yerel test kancası. */
export const choicesOn = (search = '', data: ChoiceData = CH) =>
  data.approved === true || CHOICE_HOOK(search);

/** MID anahtarının kökü: `bedo_w2`, `murat_again` → `bedo`, `murat`. */
export const midBase = (key: string) => key.replace(/_(again|w\d+)$/, '');

/** Bu gün içi sahne hangi seçimi açar (yoksa null). Cuma'da boss seçimi `friMids`'te. */
export function sceneOfMid(mid: string, dayIdx: number, data: ChoiceData = CH): ChoiceScene | null {
  const base = midBase(mid);
  for (const s of SCENES) {
    const d = data.scenes[s];
    const mids = dayIdx === 4 && d.friMids ? d.friMids : d.mids;
    // Faz E: öğleden sonra tek sahne (Pzt/Çar/Cum boss, Sal/Per müdür); öbürü seçimsiz ara sahne
    if (d.days && !d.days.includes(((dayIdx % 5) + 5) % 5)) continue;
    if (mids.includes(base)) return s;
  }
  return null;
}

export const fxOf = (scene: ChoiceScene, ch: Choice, data: ChoiceData = CH): ChoiceFx =>
  data.scenes[scene].fx[ch] ?? {};

/** Boss sahnesinde ilişki ekseni (GM → Müdürler, Bedo → Bedo); `boss` dışındaki eksen aynen. */
export function relAxisOf(k: RelAxis | 'boss', bossType?: string | null, data: ChoiceData = CH): RelAxis {
  if (k !== 'boss') return k;
  return data.v2?.relAxis[bossType ?? ''] ?? 'bedo';
}

/** Seçeneğin ilişki etkisi, eksenine çözülmüş (Faz E; kapalıyken boş). */
export function relOfFx(f: ChoiceFx, bossType?: string | null, data: ChoiceData = CH) {
  const out: Partial<Record<RelAxis, number>> = {};
  if (!v2On(data) || !f.rel) return out;
  for (const [k, v] of Object.entries(f.rel) as [RelAxis | 'boss', number][]) {
    if (typeof v !== 'number' || !Number.isFinite(v) || !v) continue;
    const a = relAxisOf(k, bossType, data);
    out[a] = (out[a] ?? 0) + v;
  }
  return out;
}

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * Günün etkisine (gündem + lanet + önceki seçimler) bir seçimi ekle: çarpanlar çarpılır, sahnenin boss'unun canı
 * `boss[tip].hp`'ye (kaydırma `at` korunur). Girdi değişmez (NO_FX dondurulmuş).
 */
export function stackFx(base: DayFx, f: ChoiceFx, bossType?: string | null): DayFx {
  const o: DayFx = { ...base, ew: { ...base.ew }, boss: { ...base.boss } };
  for (const k of ['espd', 'ehp', 'spawn', 'heal', 'xp'] as const) {
    const v = f[k];
    if (fin(v)) o[k] *= v;
  }
  if (bossType && fin(f.bossHp)) {
    const b = { ...(o.boss[bossType] ?? { hp: 1 }) };
    b.hp *= f.bossHp;
    o.boss[bossType] = b;
  }
  return o;
}
export { NO_FX };

/** Bugünün seçimleri (Save.data.secim): flow.planMorning ve applyDayEnd siler. */
export interface DaySecim {
  murat?: Choice;
  mudur?: Choice;
  boss?: Choice;
  /** boss sahnesinin boss tipi (ilk darbe / hız onda) */
  bossType?: string;
  /** müdür sahnesinin boss tipi */
  mudurType?: string;
  /** Lafı kes anında Murat Bey'in ziyaret sayısı: bu ziyaret çaysız, sonrakiler iptal */
  muratAt?: number;
  /** boss "ilk darbe" uygulandı (boss sahnesi / müdür sahnesi) */
  kicked?: boolean;
  kickedM?: boolean;
  // --- Faz E ---
  /** bugünkü ilişki değişikliği (gün sonunda `Save.data.rel`'e işlenir) */
  rel?: Partial<Record<RelAxis, number>>;
  /** süresi dolan (cevapsız) sahneler: etki yok, ilişki yok, tutanakta "Cevap vermedin." */
  quiet?: ChoiceScene[];
  /** Murat dedikodusunun boss'u (zaaf bugün açık) */
  weak?: string;
  /** devrilen öfkeli boss'lar (gün sonu primi) */
  angryDown?: { type: string; pay: number }[];
  /** öfkeli doğan boss'lar (tutanak: devrildi / devrilmedi) */
  angryUp?: { type: string; pay: number }[];
}
/** Kalıcı tutum sayacı (Sicil): sahne → seçim → kaç kez. */
export type Tutum = Partial<Record<ChoiceScene, Partial<Record<Choice, number>>>>;

/** Seçimi kayda yaz: bugünkü seçim + kalıcı tutum sayacı. Aynı sahne günde bir kez (ikincisi yok sayılır). */
export function record(
  sv: { secim?: DaySecim | null; tutum?: Tutum },
  scene: ChoiceScene,
  ch: Choice,
  extra: Partial<DaySecim> = {},
): boolean {
  const s = (sv.secim ??= {});
  if (s[scene] || s.quiet?.includes(scene)) return false;
  s[scene] = ch;
  Object.assign(s, extra);
  const t = (sv.tutum ??= {}),
    row = (t[scene] ??= {});
  row[ch] = (row[ch] ?? 0) + 1;
  return true;
}

/**
 * Faz E: süre doldu (cevapsız). Etki yok, ilişki değişmez; sahne o gün yeniden açılmaz, tutanakta "Cevap vermedin.".
 * Sahne zaten seçildiyse ya da susulduysa false.
 */
export function recordQuiet(sv: { secim?: DaySecim | null }, scene: ChoiceScene): boolean {
  const s = (sv.secim ??= {});
  if (s[scene] || s.quiet?.includes(scene)) return false;
  (s.quiet ??= []).push(scene);
  return true;
}
/** Bu sahne bugün kapandı mı (seçildi ya da süresi doldu). */
export const sceneDone = (s: DaySecim | null | undefined, scene: ChoiceScene) =>
  !!s?.[scene] || !!s?.quiet?.includes(scene);

/** Bugünkü seçimlerin yazdığı Gün Defteri bayrakları (`fx.flag`; ADR 0021 §2). Cevapsız sahne yazmaz. */
export function choiceFlags(secim: DaySecim | null | undefined, data: ChoiceData = CH): string[] {
  const out: string[] = [];
  for (const s of SCENES) {
    const ch = secim?.[s],
      f = ch ? data.scenes[s].fx[ch]?.flag : undefined;
    if (f && !out.includes(f)) out.push(f);
  }
  return out;
}

/** Çarpan yazısı: 1.5 → "×1,5" (systems/num-fmt.ts). */
export const xs = mulText;
/** Boss adı (tutanak). */
const bossName = (t: string) => ED[t]?.name ?? t;

/**
 * Bugünkü seçimlerin prim çarpanı ve tutanak satırları (gün sonunda; systems/meta.ts applyDayEnd).
 * `mul`: sahne primleri × devrilen öfkeli boss primi; `angryMul`: yalnız öfkeli boss payı (tutanak "+₺X" için).
 * `log` (Faz E): "Seçim: Çay Günü · Çay ×1,3 · +1 ziyaret", öfkeli boss sonucu, "Cevap vermedin.".
 */
export function choicePay(secim: DaySecim | null | undefined, data: ChoiceData = CH) {
  let mul = 1,
    angryMul = 1;
  const log: string[] = [],
    on = v2On(data);
  if (secim)
    for (const s of SCENES) {
      const ch = secim[s];
      if (!ch) {
        if (on && secim.quiet?.includes(s)) log.push(data.v2!.timeout);
        continue;
      }
      const f = data.scenes[s].fx[ch];
      const v = f?.pay;
      if (fin(v)) mul *= v;
      if (!on) continue;
      const sh = data.scenes[s].show?.[ch];
      if (f?.angry) {
        const type = s === 'boss' ? secim.bossType : secim.mudurType;
        if (type) {
          const down = secim.angryDown?.find((d) => d.type === type);
          log.push(
            down
              ? `Seçim: ${bossName(type)} öfkeli → devrildi, prim ${xs(down.pay)}`
              : `Seçim: ${bossName(type)} öfkeli → devrilmedi, prim yok`,
          );
          continue;
        }
      }
      if (sh) log.push(`Seçim: ${sh.title} · ${sh.fx}`);
    }
  const sceneMul = mul;
  for (const d of secim?.angryDown ?? [])
    if (fin(d.pay)) {
      mul *= d.pay;
      angryMul *= d.pay;
    }
  const why: string[] = [];
  if (sceneMul !== 1)
    why.push(`Diyalog seçimi ${sceneMul > 1 ? '+' : '−'}%${Math.round(Math.abs(sceneMul - 1) * 100)}`);
  if (angryMul !== 1) why.push(`Öfkeli boss ${xs(angryMul)}`);
  return { mul, why, log, angryMul };
}

/** Öfkeli boss etkisi (Faz E §2.3): seçimden (sahnenin boss'u) ya da soğukluk hediyesinden. */
export function angryOf(
  secim: DaySecim | null | undefined,
  type: string,
  cold: readonly (AngryFx & { type: string })[] = [],
  data: ChoiceData = CH,
): AngryFx | null {
  if (!v2On(data)) return null;
  for (const s of ['mudur', 'boss'] as const) {
    const ch = secim?.[s],
      t = s === 'boss' ? secim?.bossType : secim?.mudurType;
    if (ch && t === type && data.scenes[s].fx[ch]?.angry) return { ...data.v2!.angry };
  }
  const c = cold.find((a) => a.type === type);
  return c ? { hp: c.hp, dmg: c.dmg, pay: c.pay, zarf: c.zarf } : null;
}

/**
 * Seçimin etki satırı ve ilişki etiketi (düğmenin alt satırı; Faz E §4): "Boss öfkeli · devirirsen prim ×1,5",
 * "Bedo −1". Kapalıyken null.
 */
export function showOf(
  scene: ChoiceScene,
  ch: Choice,
  bossType?: string | null,
  data: ChoiceData = CH,
): {
  fx: string;
  bad: number[];
  title: string;
  short?: string;
  line: string;
  rel: { s: string; up: boolean } | null;
} | null {
  if (!v2On(data)) return null;
  const sh = data.scenes[scene].show?.[ch];
  if (!sh) return null;
  const r = relOfFx(data.scenes[scene].fx[ch] ?? {}, bossType, data),
    e = Object.entries(r)[0] as [RelAxis, number] | undefined;
  const rel = e
    ? {
        s: `${data.v2!.rel.names[e[0]] ?? e[0]} ${e[1] > 0 ? '+' : '−'}${Math.abs(e[1])}`,
        up: e[1] > 0,
      }
    : null;
  return { fx: sh.fx, bad: sh.bad ?? [], title: sh.title, short: sh.short, line: sh.line, rel };
}

/** Sicil satırı için en sık tutum (toplam, sahneler üstü); yoksa null. Eşitlikte PICKS sırası. */
export function topTutum(t: Tutum | null | undefined): { ch: Choice; n: number } | null {
  if (!t) return null;
  let best: { ch: Choice; n: number } | null = null;
  for (const ch of PICKS) {
    const n = SCENES.reduce((a, s) => a + (t[s]?.[ch] ?? 0), 0);
    if (n > 0 && (!best || n > best.n)) best = { ch, n };
  }
  return best;
}

/** Nötr sistem metni (mizah değil): onaysızken ve metinsiz sahnede. */
export const PLACEHOLDER = {
  npc: '…',
  listen: 'Dinle',
  a: 'Seçenek A',
  b: 'Seçenek B',
  cut: 'Lafı kes',
} as const;
export const CHOICE_LABEL: Record<Choice, string> = {
  listen: PLACEHOLDER.listen,
  a: PLACEHOLDER.a,
  b: PLACEHOLDER.b,
  cut: PLACEHOLDER.cut,
};

/** Ekrandaki metinler: onaylı metin varsa o ({HITAP} çağıran çözer), yoksa nötr yer tutucu. */
export interface ChoiceLines {
  open: string;
  a: string;
  b: string;
  cut: string;
  /** Faz E: Dinle düğmesi yazısı */
  listen: string;
  react: Record<Choice, string>;
  /** Faz E: düğmenin etki satırı + ilişki etiketi (kapalıyken yok) */
  show?: Record<Choice, NonNullable<ReturnType<typeof showOf>>>;
}
/** Murat'ın ilk boss ipucu (Dinle tepkisi yerine; bilgi taşır, havuz ezmez). */
export function hintOf(
  scene: ChoiceScene,
  firstBoss?: string | null,
  data: ChoiceData = CH,
): string | undefined {
  const raw = data.approved ? data.scenes[scene].text : undefined;
  return (firstBoss && raw && 'open' in raw && (raw as ChoiceText).hint?.[firstBoss]) || undefined;
}

export function choiceLines(
  scene: ChoiceScene,
  bossType?: string | null,
  firstBoss?: string | null,
  data: ChoiceData = CH,
): ChoiceLines {
  const raw = data.approved ? data.scenes[scene].text : undefined;
  const byType = raw as Record<string, ChoiceText> | undefined;
  const tx: ChoiceText | undefined =
    raw && 'open' in raw
      ? (raw as ChoiceText)
      : byType
        ? (byType[bossType ?? ''] ?? byType.default ?? Object.values(byType)[0])
        : undefined;
  let show: ChoiceLines['show'];
  if (v2On(data)) {
    const m = {} as NonNullable<ChoiceLines['show']>;
    for (const ch of PICKS) {
      const s = showOf(scene, ch, bossType, data);
      if (s) m[ch] = s;
    }
    if (Object.keys(m).length === PICKS.length) show = m;
  }
  if (!tx)
    return {
      open: PLACEHOLDER.npc,
      a: PLACEHOLDER.a,
      b: PLACEHOLDER.b,
      cut: PLACEHOLDER.cut,
      listen: PLACEHOLDER.listen,
      react: { listen: PLACEHOLDER.npc, a: PLACEHOLDER.npc, b: PLACEHOLDER.npc, cut: PLACEHOLDER.npc },
      show,
    };
  const opt = (id: 'a' | 'b') => tx.opts.find((o) => o.id === id);
  return {
    open: tx.open,
    a: opt('a')?.label ?? PLACEHOLDER.a,
    b: opt('b')?.label ?? PLACEHOLDER.b,
    cut: tx.interrupt.label,
    listen: tx.listen.label ?? PLACEHOLDER.listen,
    show,
    react: {
      listen: (firstBoss && tx.hint?.[firstBoss]) || tx.listen.react,
      a: opt('a')?.react ?? '',
      b: opt('b')?.react ?? '',
      cut: tx.interrupt.react,
    },
  };
}

/**
 * Seçim saati (ms, gerçek zaman): açılış (seçim) paneli gösterilince `open`, satır bitince `lineDone`. Açılmadan
 * (önceki anlatıcı panellerinde) hiçbir seçim yok (B1). Lafı kes `cutDelayMs` sonra ve yalnız satır yazılırken;
 * A/B satır bitince `lockMs` kilitten sonra basılır. Süre (`answerMs`) seçeneklerin açılış animasyonu (`openMs`)
 * bitince başlar (T14): pencere `lead` + `answerMs` + `coyoteMs`; süre dolunca Dinle (Faz E: nötr). Sonuç bir kez
 * (`take`).
 */
export class ChoiceClock {
  /** açılış paneli gösterildiği an; -1: henüz açılmadı */
  openAt = -1;
  doneAt = -1;
  /** sonuç; `none` (Faz E): süre doldu, nötr */
  done: Choice | 'none' | null = null;
  constructor(private tm = T) {}
  /** satır bitişinden süre çubuğunun boşalmaya başladığı ana (ms): giriş kilidi ya da açılış animasyonu, hangisi uzunsa */
  get lead() {
    return Math.max(this.tm.lockMs, this.tm.openMs ?? 0);
  }
  open(now: number) {
    this.openAt = now;
    this.doneAt = -1;
  }
  lineDone(now: number) {
    if (this.doneAt < 0) this.doneAt = now;
  }
  get answering() {
    return this.doneAt >= 0 && !this.done;
  }
  canCut(now: number, typing: boolean) {
    return (
      !this.done && typing && this.openAt >= 0 && this.doneAt < 0 && now - this.openAt >= this.tm.cutDelayMs
    );
  }
  canPick(now: number) {
    if (!this.answering) return false;
    const e = now - this.doneAt;
    return e >= this.tm.lockMs && e <= this.lead + this.tm.answerMs + this.tm.coyoteMs;
  }
  /** Süre çubuğu 1 → 0 (açılış bitince başlar; coyote'de 0'da kalır). */
  bar(now: number) {
    if (!this.answering) return this.done ? 0 : 1;
    const e = now - this.doneAt - this.lead;
    return Math.max(0, Math.min(1, 1 - e / this.tm.answerMs));
  }
  /** Kalan süre (ms; coyote hariç, açılış sürerken tam `answerMs`). */
  left(now: number) {
    if (!this.answering) return 0;
    return Math.max(0, Math.min(this.tm.answerMs, this.lead + this.tm.answerMs - (now - this.doneAt)));
  }
  /** Süre (coyote dahil) doldu mu: Dinle. */
  expired(now: number) {
    return this.answering && now - this.doneAt > this.lead + this.tm.answerMs + this.tm.coyoteMs;
  }
  /** Sonucu bir kez al; ikinci çağrı false. */
  take(ch: Choice | 'none') {
    if (this.done) return false;
    this.done = ch;
    return true;
  }
}
