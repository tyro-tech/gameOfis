import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import type { GameScene } from '../scenes/GameScene';
import { Audio } from './audio';
import { dailyBegin, dailyPlan, todayKey, type DailyPlan } from './daily';
import { runPay } from './faz2';
import type { RunResult } from './meta';
import { applyResult, type ResultFx } from './run-result';
import { Save } from './save';

/**
 * R21 Günün Vakası sahne yapıştırıcısı (saf kurallar `systems/daily.ts`). Akış:
 * başlık satırı → `goDaily` → `GameScene.init` `dailyEnter` (deneme kaydı diske, sonra `Save.hold` + günün değerleri
 * bellekte) → normal kısa mesai → `GameScene.end` → `dailyEnd` (`Save.release` + `applyDailyEnd`: yalnız
 * `stats.daily` + ilk deneme primi) → 18:00 kartı (kazanınca) → Vaka tutanağı (`ui/daily-ui.ts`).
 * Yarıda bırakılırsa (Ana menü, sekme kapanması) `dailyAbort` kaydı Vaka öncesine döndürür.
 */

/** Vaka'yı başlat (başlık satırı, tutanaktaki "Tekrar dene"): açık oyun sahnelerini kapatır. */
export function goDaily(scene: Phaser.Scene, plan: DailyPlan = dailyPlan(todayKey())) {
  const sm = scene.scene;
  for (const k of ['Game', 'UI', 'Cut', 'Shop', 'Agenda'])
    if (k !== scene.scene.key && sm.isActive(k)) sm.stop(k);
  sm.start('Game', { persona: plan.persona, daily: plan });
}

/**
 * Run başı (`GameScene.init`): denemeyi kayda yaz (yarıda bırakılsa da ilk deneme harcanır), sonra kaydı tut ve
 * run boyunca günün değerlerini koy (gün, mesai sayısı, gündem, lanet; geçmiş boş: herkese aynı satırlar).
 */
export function dailyEnter(plan: DailyPlan): { first: boolean } {
  if (Save.held) Save.release(); // önceki Vaka kapanmadan yenisi: önce geri al
  const { first } = dailyBegin(Save.data, plan.key);
  Save.write();
  Save.hold();
  Object.assign(Save.data, {
    day: plan.day,
    runs: plan.runs,
    next: null,
    morn: null,
    agenda: plan.agenda,
    curse: plan.curse,
    secim: null,
    dayPick: null,
    hist: {},
    lastMood: null,
    lastArrive: null,
    lastTwist: null,
  });
  return { first };
}

/** Yarıda kaldı (sahne kapandı, bitiş yazılmadı): kayıt Vaka öncesine (deneme kaydı kalır). */
export function dailyAbort() {
  if (Save.held) Save.release();
}

/** `GameScene.end` Vaka dalı: asıl gün sonu (`applyDayEnd`) YOK; yalnız `stats.daily` + ilk deneme primi. */
export function dailyEnd(g: GameScene, plan: DailyPlan, first: boolean, win: boolean) {
  g.over = true;
  g.joy = null;
  Audio.sfx(win ? 'win' : 'lose');
  if (win) Haptic.win();
  else Haptic.lose();
  const p = g.p,
    run: RunResult = {
      win,
      kills: p.kills,
      level: p.level,
      t: g.t,
      rule: plan.rule,
      quick: true,
      week: plan.week,
      persona: g.persona,
      secs: g.rt,
      agenda: g.agenda,
      curse: g.curse,
      f2pay: runPay(g.f2),
      f2skips: g.f2.skips,
      f2lunch: g.f2.lunchPick === 'skip',
      bonus: g.bonusPay,
    };
  // kayda etki modun kuralından (systems/run-result.ts `daily`): Vaka kaydı run boyunca tutuldu, bırakırken uygulanır
  let fx!: Extract<ResultFx, { rule: 'daily' }>;
  Save.release((sv) => {
    fx = applyResult(sv, g.cfg, { rule: 'daily', run, plan, first }) as typeof fx;
  });
  const { pay, daily: d } = fx;
  const msg = {
    win,
    total: d.prim,
    pay,
    twist: null,
    weekEnd: false,
    killer: g.killer,
    best: 0,
    text: '',
    daily: { ...d, plan },
  };
  const over = () => g.events.emit('over', msg);
  if (win) g.events.emit('shiftend', { kills: p.kills, level: p.level, onDone: over });
  else over();
}
