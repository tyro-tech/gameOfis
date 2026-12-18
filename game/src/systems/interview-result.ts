import { OFFER, SURVIVOR, T_END } from '../data';
import { payout, recordStats, type Pay, type RunResult } from './meta';
import { markOtUnlock } from './overtime';
import { FORM, formEnd, formFx, multStr } from './form';
import type { SaveData } from './save';

/**
 * Mülakat Günü sonucu (ADR 0022): takvimsiz. Saf: Phaser yok, `Save` yok; kayıt parametre.
 * - Gün, twist, sonraki gün (`next`), hafta ve Performans Notu yazılmaz (takvim yok); takvim park alanları
 *   (`cal`, `day`) olduğu gibi kalır: kazanılan hiçbir şey kaybolmaz.
 * - 18:00'e ulaşmak = mülakat tamamlandı (`run.win`): `wins`++ (persona açılımları bugünkü sayaçlarla).
 * - Mülakatçı (17:30 bossu) devrildi + tamamlandı = eski "Cuma kazancı" (`friWins`++): Fazla Mesai kilidi ve Lodos
 *   Erhan aynı koşulla açılır.
 * - Kayıp (18:00'den önce Fesih): `fesih`++.
 * - Dayanma primi (§3.4): Sizi Ararız'a dayanılan süre `endure` oranında prime eklenir.
 * - Sizi Ararız devrildi (`hidden`): Sicil rozeti `iv.sizi` (sayaç).
 */
export interface IvSave {
  runs: number;
  /** 18:00'e ulaşılan mülakat */
  done: number;
  /** Sizi Ararız devrildi (gizli son; Sicil rozeti) */
  sizi: number;
  /** en uzun dayanma (gerçek sn, 18:00'den sonra) */
  best: number;
}

const n0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Kayıttaki Mülakat Günü sayaçları (eski kayıtta yok; bozuk değer 0). Yerinde normalize eder. */
export function ivOf(sv: Pick<SaveData, 'iv'>): IvSave {
  const o = (sv.iv && typeof sv.iv === 'object' ? sv.iv : {}) as Partial<IvSave>;
  sv.iv = { runs: n0(o.runs), done: n0(o.done), sizi: n0(o.sizi), best: n0(o.best) };
  return sv.iv;
}

export interface IvEnd {
  /** 18:00'e ulaşıldı */
  done: boolean;
  /** mülakatçı (son boss) devrildi */
  met: boolean;
  /** Sizi Ararız devrildi */
  hidden: boolean;
  /** 18:00'den sonra dayanılan gerçek sn */
  endured: number;
  /** dayanma primi oranı (0–payMax) */
  endure: number;
  /** Teklif Paketi Hisse Opsiyonu prim payı (0 = yok; offer.ts `offerRun` fx.pay) */
  hisse?: number;
  /**
   * Aday Beyan Formu (survivor-mode.md §8; systems/form.ts): imzalanan kademe + mekân + persona. Yok ya da `k` 0 → prim
   * ve kayıt bugünkü (K0'da yalnız açılma kaydı: 18:00'e ulaşınca K1 açılır).
   */
  form?: { k: number; venue: string; persona: string };
}

/** Karnede ₺ satırları için form sonucu (K0'da `k` 0, çarpan 1, prim 0). */
export interface IvFormFx {
  k: number;
  mult: number;
  first: number;
  opened: number | null;
}

/** Prim: gün primi (hafta 1) + dayanma primi satırı. */
export function ivPay(run: RunResult, e: Pick<IvEnd, 'endure' | 'hisse' | 'form'>, P = SURVIVOR.pay): Pay {
  const pay = payout({ ...run, week: 1, grade: 0 }, null),
    k = Number.isFinite(e.endure) && e.endure > 0 ? e.endure : 0,
    h = Number.isFinite(e.hisse) && (e.hisse ?? 0) > 0 ? (e.hisse as number) : 0,
    f = (x: number) => (Number.isFinite(x) ? x : 0);
  // taban survivor.json `pay` (§7.1 kalibrasyonu); döküm satırları ve çarpanlar payout'tan
  pay.base = Math.round(
    (f(run.kills) / P.kills + f(run.level) * P.lv + (f(run.t) / T_END) * P.time + (run.win ? P.win : 0)) *
      P.k +
      f(run.bonus ?? 0),
  );
  pay.total = Math.round(pay.base * pay.mult);
  if (h > 0) {
    pay.mult *= 1 + h;
    pay.total = Math.round(pay.base * pay.mult);
    pay.why.push(`${OFFER.items.hisse?.name ?? 'Hisse'} +%${Math.round(h * 100)}`);
  }
  if (k > 0) {
    pay.mult *= 1 + k;
    pay.total = Math.round(pay.base * pay.mult);
    pay.why.push(SURVIVOR.text.sys.endure.replace('{n}', String(Math.round(k * 100))));
  }
  // Aday Beyan Formu ₺ çarpanı (K0: ×1, satır yok → bugünkü prim birebir)
  const fm = e.form ? formFx(e.form.k).mult : 1;
  if (fm !== 1) {
    pay.mult *= fm;
    pay.total = Math.round(pay.base * pay.mult);
    pay.why.push(`${FORM.text.karne} ${multStr(fm)}`);
  }
  return pay;
}

/** Sonucu kayda uygula (bellekte; yazma çağıranda). Döner: prim ve rozet bu run'da ilk kez mi açıldı. */
export function applyInterviewEnd(
  sv: SaveData,
  run: RunResult,
  e: IvEnd,
): { pay: Pay; badgeNew: boolean; form: IvFormFx | null } {
  const pay = ivPay(run, e),
    iv = ivOf(sv);
  // form: açılma + ilk bitiş primi (persona × kademe bir kez, ₺ first × K) prime eklenir; formsuz run'da null
  let form: IvFormFx | null = null;
  if (e.form) {
    const r = formEnd(sv, { ...e.form, done: e.done });
    form = { k: formFx(e.form.k).k, mult: formFx(e.form.k).mult, first: r.first, opened: r.opened };
    if (r.first > 0) {
      pay.total += r.first;
      pay.why.push(FORM.text.karneFirst.replace('{n}', String(r.first)));
    }
  }
  sv.gold += pay.total;
  sv.earned += pay.total;
  sv.runs++;
  sv.kills += run.kills;
  sv.bestKills = Math.max(sv.bestKills ?? 0, run.kills);
  sv.bestPay = Math.max(sv.bestPay ?? 0, pay.total);
  recordStats(sv, run, pay);
  sv.secim = null;
  sv.agenda = null;
  sv.curse = null;
  iv.runs++;
  if (e.done) {
    sv.wins++;
    iv.done++;
    iv.best = Math.max(iv.best, Math.floor(Math.max(0, e.endured || 0)));
    if (e.met) {
      sv.friWins = (sv.friWins ?? 0) + 1;
      markOtUnlock(sv);
    }
  } else sv.fesih++;
  const badgeNew = e.hidden && iv.sizi === 0;
  if (e.hidden) iv.sizi++;
  return { pay, badgeNew, form };
}
