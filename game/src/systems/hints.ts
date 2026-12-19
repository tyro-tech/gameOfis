/**
 * İlk-kez ipuçları ALTYAPISI (R3, docs/ux/faz1-cards-hints-retry.md R3.1): tek yuva, tek kuyruk.
 * Saf: sahne bilmez; UIScene her kare `tick` çağırır, dönen metni/alfayı çizer, `flag` gelince kayda yazar.
 *
 * Metin kuralı: ipucu metinleri onaysız repoya girmez (repo public). Metinler Cenk onaylı (2026-12-01,
 * `docs/production/approvals/2026-12-01-faz1-lines.md`): `data/hints.json` `text: { <HintId>: "…" }` + `approved: true`
 * (kapı testi `hints-approval.qa.test.ts`). `approved: false` yapılırsa `hintText` null döner: ipucu gösterilmez.
 * `curse`/`agenda` Mesai Kartında (AgendaScene) tek satır olarak gösterilir ve orada görüldü sayılır.
 * Aynı dosyada Faz 1 sistem metinleri (`faz1Text`): Sicil evrim bölümü, tutanak sonraki hedef şablonları, tekrar düğmesi.
 */
import HINTS_ from '../data/hints.json';

export const HINT_IDS = [
  'evoCandidate',
  'curse',
  'agenda',
  'bossRing',
  'ultiReady',
  'choice',
  'kepce',
  'bedoLaser',
  // C kırılabilir (Mülakat): ilk kırılabilir ekrana girince bir kez (loot.json kural `tip`; CEO onaylı 2026-12-18)
  'loot',
  // T31 Mute Bey (Survivor öğle boss'u) saldırı ipuçları: davet, paylaşım, sessize (CEO onaylı 2026-12-19,
  // approvals/2026-12-19-mute-bey.md); giriş kartına iliştirilir (systems/intro-tips.ts, en çok 2)
  'muteDavet',
  'mutePaylas',
  'muteSessize',
] as const;
/**
 * Faz 2 ilk-kez ipuçları (R8–R13: takaslı, departman, Tadil, boss maddesi, Kapsam Dışı; Öğle Arası F6B'de silindi). Metin
 * `hints.json text.<id>` (ekip onaylı 2026-12-02, approvals/2026-12-02-faz2-hints.md); veri onaysız ya da boşsa
 * `F2_NEUTRAL` nötr sistem metni yedektir. Onay kapısı testi yalnız `HINT_IDS`'i zorlar; bunlar `f2Hint` ile okunur.
 */
export const F2_HINT_IDS = ['trade', 'dept', 'tadil', 'bossmod', 'kapsam'] as const;
export type F2HintId = (typeof F2_HINT_IDS)[number];
export type HintId = (typeof HINT_IDS)[number] | F2HintId;
/** nötr sistem metni (≤ 40 karakter, espri yok) */
export const F2_NEUTRAL: Record<F2HintId, string> = {
  trade: 'Takas: yeşil kazanç, kırmızı bedel.',
  dept: 'Aynı departmandan iki silah: bonus.',
  tadil: 'Silah SV3: iki daldan birini seç.',
  bossmod: 'Gündem maddesi: bu boss bugün farklı.',
  kapsam: 'Çıkarılan kart bu mesai bir daha gelmez.',
};
export interface HintData {
  approved: boolean;
  /** onaylı metinler (yalnız approved: true iken) */
  text?: Partial<Record<HintId, string>>;
  /** Sicil evrim bölümü: başlık + keşfedilmemiş tarif satırı */
  sicilEvo?: { title?: string; locked?: string };
  /** tutanak "sonraki hedef" şablonları, `{x}` = ad (systems/goals.ts nextGoal türü) */
  nextGoal?: Partial<Record<'unlock' | 'evo' | 'sicil', string>>;
  /** kayıpta birincil düğme etiketi */
  retry?: string;
}
export const HINTS = HINTS_ as HintData;

/** Faz 1 sistem metinleri (onaylıysa veriden, değilse nötr). UIScene tutanağı `nextGoal`/`retry`'ı buradan okur. */
export function faz1Text(d: HintData = HINTS) {
  const ok = d.approved === true,
    s = (v: string | undefined, n: string) => (ok && typeof v === 'string' && v.trim() ? v : n);
  return {
    sicilTitle: s(d.sicilEvo?.title, 'Evrimler'),
    sicilLocked: ok && d.sicilEvo?.locked?.trim() ? d.sicilEvo.locked : null,
    retry: s(d.retry, 'Aynı gün tekrar'),
    /**
     * Sonraki hedef satırı: `kind` systems/goals.ts `Goal.kind` (evo, unlock; evos, record ve R16 goal Sicil şablonunu kullanır),
     * `x` hedefin adı. Onaysız ya da şablon yoksa null (çağıran nötr metnini kullanır).
     */
    goal: (kind: 'evo' | 'unlock' | 'evos' | 'record' | 'goal', x: string) => {
      const k = kind === 'evos' || kind === 'record' || kind === 'goal' ? 'sicil' : kind,
        t = ok ? d.nextGoal?.[k] : undefined;
      return typeof t === 'string' && t.includes('{x}') ? t.replace('{x}', x) : null;
    },
  };
}

/** kayıttaki bayrak (`Save.data.tips`); ultiReady eski kayıtlarla uyum için 'ulti' */
export const flagOf = (id: HintId) => (id === 'ultiReady' ? 'ulti' : id);
/** daha önce görüldü mü */
export const hintSeen = (tips: readonly string[] | undefined, id: HintId) => !!tips?.includes(flagOf(id));

/** onaylı metin; onaysızken ya da metin yoksa null (gösterilmez) */
export function hintText(id: HintId, d: HintData = HINTS): string | null {
  if (d.approved !== true) return null;
  const t = d.text?.[id];
  return typeof t === 'string' && t.trim() ? t : null;
}

/** görünme süresi: 3,2 sn + (harf − 30) × 40 ms, 2,8–4,5 sn */
export const hintMs = (text: string) => Math.min(4500, Math.max(2800, 3200 + (text.length - 30) * 40));
export const HINT = {
  /** en çok bekleyen */
  maxQueue: 3,
  /** iki ipucu arası boşluk (ms) */
  gap: 800,
  /** bayrak bu kadar görününce yazılır (ms); daha önce kesilen ipucu kaybolmaz */
  flagAfter: 1000,
  fadeIn: 150,
  fadeOut: 250,
} as const;

interface Item {
  id: HintId;
  text: string;
  /** gösterilmeden önce beklenecek süre (ms; yalnız engelsizken işler) */
  wait: number;
}
export interface HintFrame {
  /** şu an görünen metin (yoksa null) */
  text: string | null;
  alpha: number;
  /** bu karede bayrağı yazılacak ipucu */
  flag?: HintId;
}

/**
 * FIFO, en çok 3 bekleyen, aynı kimlik ikinci kez girmez; bir seferde bir; araya 800 ms. Engel (banner, kart, mola,
 * ara sahne, tutanak, eğitim, boss girişi) varken gizlenir ve süre işlemez; engel kalkınca kaldığı yerden sürer.
 */
export class HintQueue {
  private q: Item[] = [];
  private cur: (Item & { left: number; shown: number; flagged: boolean }) | null = null;
  private gap = 0;

  /** kuyruğa al; alınmadıysa (tekrar ya da dolu) false */
  push(id: HintId, text: string, delayMs = 0) {
    if (!text || this.has(id) || this.q.length >= HINT.maxQueue) return false;
    this.q.push({ id, text, wait: Math.max(0, delayMs) });
    return true;
  }
  has(id: HintId) {
    return this.cur?.id === id || this.q.some((x) => x.id === id);
  }
  /** geçersizleşen ipucunu at (ör. ulti kullanıldı); görünüyorsa hemen söner */
  drop(id: HintId) {
    this.q = this.q.filter((x) => x.id !== id);
    if (this.cur?.id === id) {
      this.cur = null;
      this.gap = HINT.gap;
    }
  }
  get current(): HintId | null {
    return this.cur?.id ?? null;
  }
  get size() {
    return this.q.length + (this.cur ? 1 : 0);
  }
  tick(ms: number, blocked: boolean): HintFrame {
    if (blocked) return { text: null, alpha: 0 };
    const dt = Math.max(0, ms);
    if (!this.cur) {
      if (this.gap > 0) this.gap = Math.max(0, this.gap - dt);
      const head = this.q[0];
      if (head) head.wait = Math.max(0, head.wait - dt);
      if (this.gap > 0 || !head || head.wait > 0) return { text: null, alpha: 0 };
      this.q.shift();
      this.cur = { ...head, left: hintMs(head.text), shown: 0, flagged: false };
      return { text: head.text, alpha: 0 };
    }
    const c = this.cur;
    c.shown += dt;
    c.left -= dt;
    let flag: HintId | undefined;
    if (!c.flagged && c.shown >= HINT.flagAfter) {
      c.flagged = true;
      flag = c.id;
    }
    if (c.left <= 0) {
      this.cur = null;
      this.gap = HINT.gap;
      return { text: null, alpha: 0, flag };
    }
    const alpha = Math.min(1, c.shown / HINT.fadeIn, c.left / HINT.fadeOut);
    return { text: c.text, alpha, flag };
  }
}

/** Faz 2 ipucu: onaylı metin varsa o, yoksa nötr sistem metni */
export const f2Hint = (id: F2HintId, d: HintData = HINTS) => hintText(id, d) ?? F2_NEUTRAL[id];
