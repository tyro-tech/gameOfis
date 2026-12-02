import {
  CHOICES,
  type Choice,
  type ChoiceData,
  type ChoiceFx,
  type ChoiceScene,
  type ChoiceText,
} from '../data';
import { NO_FX, type DayFx } from './agenda';

/**
 * Diyalog seçimi (Kart T10; Katana Zero usulü "lafı kes / yanıt seç"). Saf modül: Phaser yok, Math.random yok
 * (birim testli: choices.test.ts). Sayılar `data/choices.json` (Bedo, docs/design/ulti-and-choices.md §3), ekran
 * `ui/choice-panel.ts` + `scenes/CutScene.ts`, sahneye uygulama `systems/choices-fx.ts`.
 * - Sahne: Murat Bey (10:30 `mid: murat`), müdür (15:00 `mid: can`), boss öncesi (16:30 `mid: bedo`, Cuma `gm`).
 * - Seçim: Dinle (süre dolunca), A, B, Lafı kes. Yalnız o günü etkiler (Cenk); tutum Sicil'e yazılır.
 * - Ara sahneler kapalı ya da sahne "Geç" ile geçildi: nötr (etkisiz, Sicil'e yazılmaz).
 * - METİN KURALI: onaysız mizah satırı repoya girmez. `approved: false` iken özellik oyunda kapalı; `?choices`
 *   yerel test kancası açar ve yalnız nötr yer tutucu gösterir (`PLACEHOLDER`).
 */

export const CH = CHOICES;
export const T = CHOICES.timing;
export const SCENES: readonly ChoiceScene[] = ['murat', 'mudur', 'boss'];
export const PICKS: readonly Choice[] = ['listen', 'a', 'b', 'cut'];

/** `?choices`: onaysız özelliği yerel testte açar (nötr metinle). */
export const CHOICE_HOOK = (search: string) => /[?&]choices\b/.test(search);
/** Özellik açık mı: Cenk onayı (`approved: true`) ya da yerel test kancası. */
export const choicesOn = (search = '', data: ChoiceData = CHOICES) =>
  data.approved === true || CHOICE_HOOK(search);

/** MID anahtarının kökü: `bedo_w2`, `murat_again` → `bedo`, `murat`. */
export const midBase = (key: string) => key.replace(/_(again|w\d+)$/, '');

/** Bu gün içi sahne hangi seçimi açar (yoksa null). Cuma'da boss seçimi `friMids`'te. */
export function sceneOfMid(mid: string, dayIdx: number, data: ChoiceData = CHOICES): ChoiceScene | null {
  const base = midBase(mid);
  for (const s of SCENES) {
    const d = data.scenes[s];
    const mids = dayIdx === 4 && d.friMids ? d.friMids : d.mids;
    if (mids.includes(base)) return s;
  }
  return null;
}

export const fxOf = (scene: ChoiceScene, ch: Choice, data: ChoiceData = CHOICES): ChoiceFx =>
  data.scenes[scene].fx[ch] ?? {};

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

/** Bugünün seçimleri (Save.data.secim): goMorning ve applyDayEnd siler. */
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
  /** boss "ilk darbe" uygulandı */
  kicked?: boolean;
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
  if (s[scene]) return false;
  s[scene] = ch;
  Object.assign(s, extra);
  const t = (sv.tutum ??= {}),
    row = (t[scene] ??= {});
  row[ch] = (row[ch] ?? 0) + 1;
  return true;
}

/** Bugünkü seçimlerin prim çarpanı ve tutanak satırı (gün sonunda; systems/meta.ts applyDayEnd). */
export function choicePay(secim: DaySecim | null | undefined, data: ChoiceData = CHOICES) {
  let mul = 1;
  if (secim)
    for (const s of SCENES) {
      const ch = secim[s];
      const v = ch ? data.scenes[s].fx[ch]?.pay : undefined;
      if (fin(v)) mul *= v;
    }
  const why =
    mul !== 1 ? [`Diyalog seçimi ${mul > 1 ? '+' : '−'}%${Math.round(Math.abs(mul - 1) * 100)}`] : [];
  return { mul, why };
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
  react: Record<Choice, string>;
}
export function choiceLines(
  scene: ChoiceScene,
  bossType?: string | null,
  firstBoss?: string | null,
  data: ChoiceData = CHOICES,
): ChoiceLines {
  const raw = data.approved ? data.scenes[scene].text : undefined;
  const tx: ChoiceText | undefined =
    raw && 'open' in raw
      ? (raw as ChoiceText)
      : raw
        ? ((raw as Record<string, ChoiceText>)[bossType ?? ''] ?? (raw as Record<string, ChoiceText>).default)
        : undefined;
  if (!tx)
    return {
      open: PLACEHOLDER.npc,
      a: PLACEHOLDER.a,
      b: PLACEHOLDER.b,
      cut: PLACEHOLDER.cut,
      react: { listen: PLACEHOLDER.npc, a: PLACEHOLDER.npc, b: PLACEHOLDER.npc, cut: PLACEHOLDER.npc },
    };
  const opt = (id: 'a' | 'b') => tx.opts.find((o) => o.id === id);
  return {
    open: tx.open,
    a: opt('a')?.label ?? PLACEHOLDER.a,
    b: opt('b')?.label ?? PLACEHOLDER.b,
    cut: tx.interrupt.label,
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
 * A/B satır bitince `lockMs` kilitten sonra, `answerMs` + `coyoteMs` boyunca; süre dolunca Dinle. Sonuç bir kez
 * (`take`).
 */
export class ChoiceClock {
  /** açılış paneli gösterildiği an; -1: henüz açılmadı */
  openAt = -1;
  doneAt = -1;
  done: Choice | null = null;
  constructor(private tm = T) {}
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
    return e >= this.tm.lockMs && e <= this.tm.lockMs + this.tm.answerMs + this.tm.coyoteMs;
  }
  /** Süre çubuğu 1 → 0 (kilitten sonra başlar; coyote'de 0'da kalır). */
  bar(now: number) {
    if (!this.answering) return this.done ? 0 : 1;
    const e = now - this.doneAt - this.tm.lockMs;
    return Math.max(0, Math.min(1, 1 - e / this.tm.answerMs));
  }
  /** Süre (coyote dahil) doldu mu: Dinle. */
  expired(now: number) {
    return this.answering && now - this.doneAt > this.tm.lockMs + this.tm.answerMs + this.tm.coyoteMs;
  }
  /** Sonucu bir kez al; ikinci çağrı false. */
  take(ch: Choice) {
    if (this.done) return false;
    this.done = ch;
    return true;
  }
}
