import { FINAL, type Twist } from '../data';
import { applyDailyEnd, dailyScore, type DailyEnd, type DailyPlan } from './daily';
import { layerRng, recentOf, remember } from './gen';
import { addRunGoals, type GoalCtx, type RunGoals } from './goals';
import { addClue } from './hub';
import { applyDayEnd, fixedTwist, payout, pickTwist, type Pay, type RunResult } from './meta';
import { modeDef, type ResultRule } from './mode';
import { finalClues, isStoryFinale } from './story-arc';
import { markOtUnlock, otOf, payOt, recordOt, type OtEnd } from './overtime';
import { noteShift } from './lines/memory';
import { applyInterviewEnd, type IvEnd, type IvFormFx } from './interview-result';
import { applyAch, karneBands, type AchRun } from './achievements';
import type { AchDef } from '../data';
import type { RunConfig } from './run-config';
import type { SaveData } from './save';

/**
 * Mesai sonucu (ADR 0016 §2): `GameScene.end()` mod dalı yazmaz; run durumundan saf bir `ShiftResult` (olgular) üretir,
 * kayda etkisini `applyResult(sv, cfg, res)` modun kural tablosundan uygular (`modes.json` `result`). Saf: Phaser yok,
 * `Save` yok; kayıt parametre, yazma/bırakma çağıranda (`saveScope`). Sahne yalnız dönen etkiyi (`ResultFx`) gösterir.
 *
 * Kurallar (bugünkü davranış birebir):
 * - `day` (Survivor, eğitim; Hikâye Faz 4'te kendi satırıyla): final kararı, akşam twist'i (katman tohumu + taze seçim),
 *   prim, `applyDayEnd` (kazanınca gün ilerler, kayıpta aynı gün), R16 hedef sayaçları, kazanınca Fazla Mesai kilidi,
 *   Fesih geçmişi (`lines.fesih`: diyalog koşulları `tries`, `deathStreak`, `lastDeath`; D2).
 * - `daily` (Vaka): `applyDayEnd` YOK; yalnız `stats.daily` + ilk deneme primi (`applyDailyEnd`).
 * - `overtime`: rekor (`recordOt`), prim (`payOt`; ölüm %50), giriş kartı görüldü. Ana oyuna güç taşınmaz.
 */
export type ShiftResult =
  | {
      rule: 'day';
      run: RunResult;
      /** bitişteki gün Cuma mı (final ve akşam listesi) */
      friday: boolean;
      /** R16 run sayaçları (hedef sistemi kapalıyken null) */
      goals: { gl: RunGoals; t: number; w: Record<string, number>; ctx: GoalCtx } | null;
      /** Hikâye dilimi açıkken modun id'si (F4B `sliceOn`; sabit twist + pano), kapalıyken null/yok */
      slice?: string | null;
    }
  | { rule: 'daily'; run: RunResult; plan: DailyPlan; first: boolean }
  /** Survivor Mülakat Günü (ADR 0022): takvimsiz tek gün */
  | {
      rule: 'interview';
      run: RunResult;
      iv: IvEnd;
      /** Survivor başarım olguları (systems/achievements.ts; yoksa başarım işlenmez) */
      ach?: AchRun;
      goals: { gl: RunGoals; t: number; w: Record<string, number>; ctx: GoalCtx } | null;
    }
  | {
      rule: 'overtime';
      how: OtEnd;
      persona: string;
      /** ulaşılan saat (dk) ve puan */
      min: number;
      score: number;
      hoursDone: number;
      pacePay: number;
      week: number;
    };

export type ResultFx =
  | {
      rule: 'day';
      pay: Pay;
      twist: Twist | null;
      weekEnd: boolean;
      finale: boolean;
      /** Hikâye dilimi finali (F4E): tutanakta Kal / kilitli İstifa + gerçek son ilerlemesi */
      storyEnd: boolean;
      goals: string[];
    }
  | { rule: 'daily'; pay: Pay; daily: DailyEnd }
  | {
      rule: 'interview';
      pay: Pay;
      goals: string[];
      badgeNew: boolean;
      /** bu run'da biten başarımlar: karnede gösterilecekler (≤ ACH.max) + Sicil'e kalan sayı */
      ach: { shown: AchDef[]; more: number };
      /** Aday Beyan Formu sonucu (formsuz run'da null): karnede ₺ çarpanı + ilk bitiş primi satırı */
      form: IvFormFx | null;
    }
  | { rule: 'overtime'; pay: number; capped: boolean; newBest: boolean; newPer: boolean };

/**
 * Gün tutanağının gövde metni (F4F). Hikâye finali (`storyEnd`): boş (final anı; hafta sonu ve twist'in "yarın"ı
 * Hikâye dilimine ait değil, onaylı final gövde satırı yok). Survivor finali: yeniden yapılanma notu. Değilse `over()`.
 */
export const dayText = (fx: { finale: boolean; storyEnd: boolean }, over: () => string): string =>
  fx.storyEnd ? '' : fx.finale ? FINAL.memo : over();

/** Run'ın geçerli kuralı: Fazla Mesai'ye "Kal" ile geçildiyse `overtime`, değilse modun kuralı. */
export const ruleOf = (cfg: Pick<RunConfig, 'mode' | 'iv'>, inOt: boolean): ResultRule =>
  inOt ? 'overtime' : cfg.iv ? 'interview' : modeDef(cfg.mode).result;

/** Survivor finali: 3. haftanın Cuma'sı kazanılınca (bir kez) yeniden yapılanma + İstifa / Kal. */
export const isFinale = (
  sv: Pick<SaveData, 'finale'>,
  run: Pick<RunResult, 'win' | 'week'>,
  friday: boolean,
) => run.win && friday && (run.week ?? 1) >= 3 && !sv.finale;

const RULES: { [K in ResultRule]: (sv: SaveData, res: Extract<ShiftResult, { rule: K }>) => ResultFx } = {
  day(sv, { run, friday, goals, slice }) {
    // F4E: Hikâye dilimi 2 hafta; son haftanın Cuma'sı her turda final (Kal → normal son, İstifa → gerçek son).
    // F4H: Survivor finali (3. hafta) yalnız Survivor takviminde; Hikâye takvimi onu tetiklemez
    const storyEnd = !!slice && isStoryFinale(run, friday),
      finale = storyEnd || (!slice && isFinale(sv, run, friday));
    // akşam twist'i: dinamik üretim çekirdeği (kendi katman tohumu + taze seçim; geçmiş sv.hist)
    const persona = run.persona ?? 'pinar',
      recentTw = recentOf(sv.hist, 'twist', persona);
    const fixed = run.win ? fixedTwist(slice ?? null, persona, sv.day) : null;
    const twist = fixed
      ? fixed
      : run.win
        ? pickTwist(
            persona,
            recentTw.length ? recentTw : sv.lastTwist,
            layerRng('twist', persona, sv.day, sv.runs),
            slice ?? null,
          )
        : null;
    if (twist) sv.hist = remember(sv.hist ?? {}, 'twist', persona, twist.id);
    if (fixed) {
      // satır koşulu `seen: twists.<id>` (ocakta Murat'ın Cuma satırı) + pano ipucu (Cuma'yı kazanmak)
      const seen = `twists.${fixed.id}`;
      if (sv.lines && !sv.lines.seen.includes(seen)) sv.lines.seen.push(seen);
      if (fixed.fixed?.clue) addClue(sv, fixed.fixed.clue);
    }
    if (storyEnd) for (const id of finalClues()) addClue(sv, id); // h2-cum: Cuma'yı kazan (final girişi)
    const pay = payout(run, twist?.id);
    const { weekEnd } = applyDayEnd(sv, run, pay, twist);
    // R16: run sayaçları kayda, yeni biten hedefler tutanağa (kayıpta da; madde kapalıyken boş)
    const done = goals ? addRunGoals(sv, goals.gl, { t: goals.t, w: goals.w }, goals.ctx) : [];
    if (run.win) markOtUnlock(sv); // Cuma kazanıldıysa Fazla Mesai açılır (kural overtime.ts)
    if (sv.lines) noteShift(sv.lines, run.win, run.killer); // diyalog koşulları: bugünkü deneme, son Fesih nedeni
    return { rule: 'day', pay, twist, weekEnd, finale, storyEnd, goals: done };
  },
  daily(sv, { run, plan, first }) {
    const pay = payout(run, null),
      score = dailyScore({ kills: run.kills, t: run.t, level: run.level, win: run.win });
    return {
      rule: 'daily',
      pay,
      daily: applyDailyEnd(sv, { key: plan.key, score, kills: run.kills, pay, first }),
    };
  },
  interview(sv, { run, iv, ach, goals }) {
    const { pay, badgeNew, form } = applyInterviewEnd(sv, run, iv);
    const done = goals ? addRunGoals(sv, goals.gl, { t: goals.t, w: goals.w }, goals.ctx) : [];
    if (sv.lines) noteShift(sv.lines, run.win, run.killer);
    // §7.3 başarımlar: iv sayaçları güncellendikten sonra; duyuru karnede en çok ACH.max, fazlası Sicil'de "yeni"
    const bands = ach ? karneBands(sv, applyAch(sv, ach)) : { shown: [], more: 0 };
    return { rule: 'interview', pay, goals: done, badgeNew, ach: bands, form };
  },
  overtime(sv, r) {
    const rec = recordOt(sv, r.persona, r.min, r.score, r.how === 'dawn'),
      pay = payOt(sv, { hoursDone: r.hoursDone, how: r.how, pacePay: r.pacePay, week: r.week });
    otOf(sv).seen = true;
    return { rule: 'overtime', pay: pay.v, capped: pay.capped, ...rec };
  },
};

/** Sonuç kuralı bu modda geçerli mi: modun kuralı ya da (gün kuralı olan modda "Kal" ile) Fazla Mesai. */
export const ruleFits = (cfg: Pick<RunConfig, 'mode' | 'iv'>, rule: ResultRule) => {
  if (rule === 'interview') return !!cfg.iv;
  const own = modeDef(cfg.mode).result;
  return rule === own || (rule === 'overtime' && own === 'day');
};

/**
 * Sonucu kayda uygula (bellekte; yazma çağıranda). Kural sonuçtan gelir (`ruleOf` ile seçilir, `ruleFits` testte
 * korunur); hata atmaz: `update()` içinde yakalanmayan hata kare döngüsünü durdurur.
 */
export function applyResult(sv: SaveData, _cfg: Pick<RunConfig, 'mode' | 'iv'>, res: ShiftResult): ResultFx {
  return (RULES[res.rule] as (sv: SaveData, r: ShiftResult) => ResultFx)(sv, res);
}
