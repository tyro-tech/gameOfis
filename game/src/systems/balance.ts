/**
 * Tek denge tablosu okuyucusu (docs/design/balance-spec.md §6, veri `data/balance.json`). Zorluk, tempo ve ilerleme
 * sayıları yalnız buradan okunur; kodda sihirli denge sayısı kalmaz. Alanlar çağrı anında okunur (`BAL.enemy.hpT`),
 * böylece bot `TUNE` kancası (geliştirme sunucusu, `game/tools/balance.mjs`) tabloyu kayıt etmeden ezebilir.
 * `_` ile başlayan alanlar açıklamadır. Şema testi `balance.test.ts`: eksik/bozuk sayı build'e girmez.
 */
import BAL_ from '../data/balance.json';

export interface PaceCfg {
  scale: number;
  xp: number;
  bossHp: number;
  waveDiv: number;
  pay: number;
  ultiFill: number;
}
interface Ramp {
  per: number;
  cap: number;
}
export interface GapCfg {
  min: number;
  from: number;
  per: number;
  max: number;
}
export interface GradeStepFx {
  curse?: number;
  ehp?: number;
  boss?: number;
  modAll?: boolean;
  spawn?: number;
  revive?: number;
}
export interface ContractTune {
  maxW?: number;
  wDmg?: number;
  pW?: number;
  hp?: number;
  xp?: number;
  xpNeed?: number;
  picks?: number;
  pay?: number;
}
export interface Balance {
  pace: { quick: PaceCfg; full: PaceCfg };
  week: { hp: Ramp; spawn: Ramp; boss: Ramp; pay: Ramp; easeWeeks: number; peppersCap: number };
  ease: { t: number; from: number; spawnFrom: number; spawnUp: number };
  enemy: {
    hpT: number;
    gemT: number;
    waveBase: number;
    spawn: { base: number; perT: number; floor: number };
    cap: number;
    enCap: number;
    direktor: { from: number; p: number };
  };
  boss: { gate: { t: number; keep: number; k: number } };
  xp: {
    need: { base: number; lin: number; quad: number; early: { from: number; per: number } };
    overflowKeep: number;
  };
  promo: { gap: GapCfg; perkChance: number; evoLv: number; evoOwnW: number; maxWeapons: number };
  player: { dmgBase: number };
  momentum: {
    tau: number;
    hot: number;
    cool: number;
    buildSecs: number;
    buildFrom: number;
    buildTo: number;
    peakMax: number;
    relief: number;
    reliefMul: number;
    min: number;
    max: number;
    dayBias: { from: number; per: number; cap: number };
  };
  contract: { tune: Record<string, ContractTune>; payFloor: number };
  grade: { freezeWeek: number; payPer: number; steps: GradeStepFx[] };
}

export const BAL = BAL_ as unknown as Balance;

/** Mesai temposu (kısa / tam). */
export const paceOf = (quick: boolean, b: Balance = BAL): PaceCfg => (quick ? b.pace.quick : b.pace.full);

/** Sıradan düşman canı çarpanı (oyun saati t; hafta/gün çarpanlarından önce). */
export const enemyHpMul = (t: number, b: Balance = BAL) => 1 + t / b.enemy.hpT;

/** Devrilen düşmanın puan çarpanı (oyun saati t). */
export const gemMul = (t: number, b: Balance = BAL) => 1 + t / b.enemy.gemT;

/** Doğuş aralığı tabanı (sn; hafta, gün, momentum bölmeden önce). */
export const spawnGap = (t: number, b: Balance = BAL) =>
  Math.max(b.enemy.spawn.floor, b.enemy.spawn.base - t * b.enemy.spawn.perT);

/** Dalga başına düşman sayısı. */
export const waveSize = (t: number, quick: boolean, b: Balance = BAL) =>
  b.enemy.waveBase + Math.floor(t / paceOf(quick, b).waveDiv);

/** İşe alışma döneminde doğma sıklığı çarpanı (ease.spawnFrom → 1). */
export const spawnEaseMul = (t: number, b: Balance = BAL) =>
  b.ease.spawnFrom + b.ease.spawnUp * Math.min(1, t / b.ease.t);

/**
 * Seviye `lv`'den sonraki terfi için bekleme (gerçek sn): max(min, min(max, (sv − from) × per)). Bozuk girdide `min`.
 * Bugün `per` 0: sabit 3 sn (eski `lvlReady = rt + 3`).
 */
export function promoGap(lv: number, cfg: GapCfg = BAL.promo.gap): number {
  if (!Number.isFinite(lv)) return cfg.min;
  const g = Math.max(cfg.min, Math.min(cfg.max, (lv - cfg.from) * cfg.per));
  return Number.isFinite(g) ? g : cfg.min;
}

/** Şema denetimi: beklenen her sayı alanı sonlu mu (birim testi; `TUNE` sonrası hata ayıklama). Boş dizi = sağlam. */
export function balanceProblems(b: unknown): string[] {
  const out: string[] = [];
  const num = (path: string) => {
    const v = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], b);
    if (typeof v !== 'number' || !Number.isFinite(v)) out.push(path);
  };
  for (const q of ['quick', 'full'])
    for (const k of ['scale', 'xp', 'bossHp', 'waveDiv', 'pay', 'ultiFill']) num(`pace.${q}.${k}`);
  for (const k of ['hp', 'spawn', 'boss', 'pay']) for (const f of ['per', 'cap']) num(`week.${k}.${f}`);
  for (const k of [
    'week.easeWeeks',
    'week.peppersCap',
    'ease.t',
    'ease.from',
    'ease.spawnFrom',
    'ease.spawnUp',
    'enemy.hpT',
    'enemy.gemT',
    'enemy.waveBase',
    'enemy.spawn.base',
    'enemy.spawn.perT',
    'enemy.spawn.floor',
    'enemy.cap',
    'enemy.enCap',
    'enemy.direktor.from',
    'enemy.direktor.p',
    'boss.gate.t',
    'boss.gate.keep',
    'boss.gate.k',
    'xp.need.base',
    'xp.need.lin',
    'xp.need.quad',
    'xp.need.early.from',
    'xp.need.early.per',
    'xp.overflowKeep',
    'promo.gap.min',
    'promo.gap.from',
    'promo.gap.per',
    'promo.gap.max',
    'promo.perkChance',
    'promo.evoLv',
    'promo.evoOwnW',
    'promo.maxWeapons',
    'player.dmgBase',
    'momentum.dayBias.from',
    'momentum.dayBias.per',
    'momentum.dayBias.cap',
    'contract.payFloor',
    'grade.freezeWeek',
    'grade.payPer',
  ])
    num(k);
  for (const k of [
    'tau',
    'hot',
    'cool',
    'buildSecs',
    'buildFrom',
    'buildTo',
    'peakMax',
    'relief',
    'reliefMul',
  ])
    num(`momentum.${k}`);
  num('momentum.min');
  num('momentum.max');
  const steps = (b as Balance | undefined)?.grade?.steps;
  if (!Array.isArray(steps) || !steps.length) out.push('grade.steps');
  return out;
}
