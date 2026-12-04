/**
 * BL1 Boss lider (Cenk 2026-12-04, bayrak arkasında; veri `data/boss-lead.json`). Saf modül: Phaser yok, Math.random
 * yok (Vitest `boss-lead.test.ts`, kapı testi `boss-lead.qa.test.ts`). Sahne yapıştırıcısı `boss-lead-fx.ts`.
 *
 * Boss gelince saat durur; boss'a en yakın n düşman maiyet olur (boss önde, maiyet arkasında sıra sıra), kalanlar
 * sahneden kaçar (ödülsüz gider). Süre dolunca "Toplantı uzadı" öfkesi; öfkeden `release` sn sonra saat yine akar
 * (sonsuz kilit yok). Boss devrilince (ya da çekilince) saat kaldığı yerden akar.
 *
 * Bayrak: `enabled: false` (varsayılan; BL2 ölçümü bantları tutturamadı, balance-spec §10) iken sahne `lead` nesnesi
 * kurmaz, hiçbir kanca çalışmaz, RNG çağrılmaz. Yerel açma `?bosslead=1`, kapatma `?bosslead=0` (veri açıkken de).
 */
import { BOSS_LEAD, type BossLeadData } from '../data';
import { freshPick } from './gen';

export const LEAD_HOOK = (search: string) => /[?&]bosslead=1(?![\w])/.test(search);
/** Yerel kapatma kancası: `?bosslead=0` (varsayılan açıkken eski davranış). */
export const LEAD_OFF = (search: string) => /[?&]bosslead=0(?![\w])/.test(search);
/** Özellik açık mı: `?bosslead=0` kapatır; yoksa veri bayrağı ya da `?bosslead=1`. */
export const leadOn = (search = '', d: Pick<BossLeadData, 'enabled'> = BOSS_LEAD) =>
  !LEAD_OFF(search) && (d.enabled === true || LEAD_HOOK(search));

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** BL3 tempo anahtarı: kısa mesai (`of_quick`) `quick`, tam mesai `full`. */
export const paceKey = (quick: boolean) => (quick ? 'quick' : 'full');

/**
 * Maiyet çarpanı (BL2): katılan düşmanın canı × hp, temas hasarı × dmg; lider boss'un hasarı × boss (saat dururken;
 * serbest kalınca geri alınır). BL3: tempo verisi (`pace.<quick|full>.retinue`) genel değeri ezer. Bozuk/eksik
 * veride 1.
 */
export const retinueMul = (d: Pick<BossLeadData, 'retinue' | 'pace'> = BOSS_LEAD, quick?: boolean) => {
  const r = (quick === undefined ? undefined : d.pace?.[paceKey(quick)]?.retinue) ?? d.retinue;
  return {
    hp: fin(r?.hp) && r.hp > 0 ? r.hp : 1,
    dmg: fin(r?.dmg) && r.dmg >= 0 ? r.dmg : 1,
    boss: fin(r?.boss) && r.boss > 0 ? r.boss : 1,
  };
};

/** Maiyet boyu: `n`, [nMin, nMax] aralığına kırpılır (bozuk veride nMin). */
export const leadN = (d: Pick<BossLeadData, 'n' | 'nMin' | 'nMax'> = BOSS_LEAD) =>
  Math.round(clamp(fin(d.n) ? d.n : d.nMin, d.nMin, d.nMax));
/** Boss süresi (sn): `timer`, [timerMin, timerMax] aralığına kırpılır. */
export const leadTime = (d: Pick<BossLeadData, 'timer' | 'timerMin' | 'timerMax'> = BOSS_LEAD) =>
  clamp(fin(d.timer) ? d.timer : d.timerMax, d.timerMin, d.timerMax);

/**
 * Bir boss için lider ayarı (veriden): maiyet boyu, süre, serbest kalma, süreli mi. Öncelik: `boss.<tür>` > tempo
 * (`pace.<quick|full>`, BL3) > genel; süre yine [timerMin, timerMax] aralığına kırpılır. Fazla Mesai'de `ot.timer`
 * false ise süre yok. `quick` verilmezse tempo verisi okunmaz.
 */
export function leadTune(type: string, ot: boolean, d: BossLeadData = BOSS_LEAD, quick?: boolean) {
  const o = d.boss?.[type] ?? {},
    pc = quick === undefined ? undefined : d.pace?.[paceKey(quick)];
  const rel = pc?.release ?? d.release;
  return {
    n: leadN({ ...d, n: o.n ?? d.n }),
    T: leadTime({ ...d, timer: o.timer ?? pc?.timer ?? d.timer }),
    release: fin(rel) && rel >= 0 ? rel : 0,
    timed: (o.timed ?? true) && (!ot || d.ot.timer),
  };
}

/**
 * BL3 (kök neden, balance-spec §10): maiyete çarpan oyuncu mermisi delip geçer; maiyete hasar verir ama tükenmez,
 * sekmez, patlamaz. Boss önde lead eder, arkasındaki sıra onu mermiden kalkanlamaz. Hedefleme zaten boss öncelikli
 * (`GameScene.nearest`). Lider yokken hiçbir düşmanda `lead` yok: davranış bugünkü gibi.
 */
export const shotPasses = (e: { lead?: 'f' | 'x' }) => e.lead === 'f';

export interface Pt {
  x: number;
  y: number;
}
/**
 * Boss'a en yakın `n` aday maiyete katılır (en yakın önde), kalanlar kaçar. Eşit mesafede dizideki sıra korunur
 * (deterministik). NaN konumlu aday kaçanlara gider.
 */
export function splitRetinue<T extends Pt>(
  boss: Pt,
  cands: readonly T[],
  n: number,
): { join: T[]; flee: T[] } {
  const d = (e: T) => {
    const v = (e.x - boss.x) ** 2 + (e.y - boss.y) ** 2;
    return Number.isFinite(v) ? v : Infinity;
  };
  const order = cands.map((e, i) => ({ e, i, d: d(e) })).sort((a, b) => a.d - b.d || a.i - b.i);
  const k = Math.max(0, Math.floor(fin(n) ? n : 0));
  const join = order.filter((o, j) => j < k && Number.isFinite(o.d)).map((o) => o.e);
  const inJoin = new Set(join);
  return { join, flee: cands.filter((e) => !inJoin.has(e)) };
}

/**
 * Formasyon yuvası (yerel çerçeve): `back` boss'un arkasına uzaklık, `side` yana kayma. Sıra genişlikleri `rows`
 * (son sıra taşanlar için tekrar eder); her sıra ortalanır.
 */
export function slotLocal(
  i: number,
  f: BossLeadData['formation'] = BOSS_LEAD.formation,
): { back: number; side: number } {
  const rows = f.rows.length ? f.rows : [4];
  let r = 0,
    left = Math.max(0, Math.floor(i));
  for (;;) {
    const w = Math.max(1, rows[Math.min(r, rows.length - 1)]);
    if (left < w) return { back: f.lead + r * f.back, side: (left - (w - 1) / 2) * f.gap };
    left -= w;
    r++;
  }
}
/** Yuvanın dünya ofseti: boss yönü (hx, hy; birim) önde, maiyet arkada. */
export function slotWorld(
  i: number,
  hx: number,
  hy: number,
  f: BossLeadData['formation'] = BOSS_LEAD.formation,
) {
  const { back, side } = slotLocal(i, f);
  return { dx: -hx * back - hy * side, dy: -hy * back + hx * side };
}

export type LeadPhase = 'run' | 'rage' | 'free';
/**
 * Süre makinesi. `run`: saat durur, sayaç akar → 0'da `rage` ("Toplantı uzadı"); `release` sn sonra `free` (saat
 * akar). `timed` false (Fazla Mesai): sayaç yok, hep `run`.
 */
export class LeadClock {
  phase: LeadPhase = 'run';
  left: number;
  rageT = 0;
  constructor(
    readonly T: number,
    readonly release: number,
    readonly timed = true,
  ) {
    this.left = T;
  }
  /** Saat durmalı mı */
  get holds() {
    return this.phase !== 'free';
  }
  step(dt: number): 'rage' | 'free' | null {
    if (!(dt > 0) || !this.timed) return null;
    if (this.phase === 'run') {
      this.left -= dt;
      if (this.left <= 0) {
        this.left = 0;
        this.phase = 'rage';
        return 'rage';
      }
    } else if (this.phase === 'rage' && this.release > 0) {
      this.rageT += dt;
      if (this.rageT >= this.release) {
        this.phase = 'free';
        return 'free';
      }
    }
    return null;
  }
}

/** Plakadaki sayaç: "1:15" (yukarı yuvarlar; bozuk girdide "0:00"). */
export function clockTag(left: number) {
  const s = fin(left) ? Math.max(0, Math.ceil(left)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type TalkKind = 'join' | 'flee';
/**
 * Balon akışı: `order` sırasıyla; aynı anda en çok bir balon (önceki balon kapanınca `gap` kadar bekler). `next`
 * sıradaki türü döndürür; çağıran konuşturamazsa `skip()` (konuşmacı/satır yok) ya da `retry()` (balon tavanı dolu).
 */
export class LeadTalk {
  private i = 0;
  private wait: number;
  private tries = 0;
  constructor(
    readonly order: readonly TalkKind[],
    readonly gap: readonly [number, number],
    private readonly r: () => number,
  ) {
    this.wait = this.gapNow();
  }
  get done() {
    return this.i >= this.order.length;
  }
  private gapNow() {
    const [a, b] = this.gap;
    return a + (b - a) * this.r();
  }
  /** busy: bu akışın balonu hâlâ ekranda */
  next(dt: number, busy: boolean): TalkKind | null {
    if (this.done || busy) return null;
    this.wait -= dt;
    if (this.wait > 0) return null;
    return this.order[this.i];
  }
  /** konuştu: sıradaki, balon kapanınca gap sonra */
  said() {
    this.i++;
    this.tries = 0;
    this.wait = this.gapNow();
  }
  /** konuşmacı ya da satır yok: atla (bekleme yok) */
  skip() {
    this.i++;
    this.tries = 0;
    this.wait = 0;
  }
  /** balon tavanı dolu: kısa bekleyip yeniden dene (5 denemeden sonra atla) */
  retry() {
    if (++this.tries >= 5) return this.skip();
    this.wait = 0.4;
  }
}

/** Satır havuzu: katılan `bossLead.join.<boss>`; ilk kaçan varsa `bossLead.flee.<boss>`, sonra genel `bossLead.flee`. */
export function linePool(
  kind: TalkKind,
  boss: string,
  firstFlee: boolean,
  lines = BOSS_LEAD.lines,
): readonly string[] {
  if (kind === 'join') return lines[`bossLead.join.${boss}`] ?? [];
  const own = lines[`bossLead.flee.${boss}`] ?? [];
  if (firstFlee && own.length) return own;
  return lines['bossLead.flee'] ?? [];
}
/** Taze seçim (son seçilenler `recent`, kimlik = metin kimliği). Boş havuzda null. */
export function pickLine(
  pool: readonly string[],
  recent: readonly string[],
  r: number,
  id: (s: string) => string,
) {
  if (!pool.length) return null;
  return freshPick(pool, id, () => 1, recent, r);
}
