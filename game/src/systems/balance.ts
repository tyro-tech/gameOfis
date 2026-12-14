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
  bossDmg: number;
  /** F2H: from. haftadan itibaren boss saldırı hasarı ek çarpanı (yalnız bu tempo; yoksa 1) */
  bossDmgWk?: { from: number; mul: number };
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
/** T30g seçim bütçesi (`xp.budget`; systems/xp-budget.ts, docs/design/2026-12-12-parametric-progression.md §1) */
export interface Budget {
  /** 1: eşik bütçeden; 0: eski `xp.need` eğrisi (geri dönüş) */
  on: number;
  /** hedef terfi kartı sayısı (T anına kadar) */
  N: number;
  /** ilk kartların aralıkları (gerçek sn); yoksa [t1] */
  early?: number[];
  t1: number;
  /** N. kartın aralığı (gerçek sn); N'den sonra her kart */
  gLate: number;
  /** N. kartın anı (gerçek sn) */
  T: number;
  /** gelir modeli I = a + b·τ (puan/gerçek sn, maaş hariç) */
  inc: { a: number; b: number };
  /** seviye → eşik çarpanı (duvar) */
  walls: Record<string, number>;
}
/** T30g gem düşme şansı (`drop`; systems/gem-drop.ts) */
export interface DropCfg {
  on: number;
  p0: number;
  pXp: number;
  take: number;
  bigAt: number;
  bigScale: number;
  /** renk eşiği: değer < mid küçük (mavi), < big orta (yeşil), üstü büyük (altın) */
  tier: { mid: number; big: number };
}
export interface Balance {
  /** F6B: tek tempo (tam mesai kalktı); anahtar `quick` veri uyumu için kaldı */
  pace: {
    quick: PaceCfg;
    card: {
      gap: number;
      maxPending: number;
      /** T39 hız tavanı (card-pace `floorGap`): önceki seçim ekranından sonra çubuk en erken bu kadar gerçek sn'de dolar */
      floor?: { base: number; per: number; from: number; max: number };
      /** T39 ek seçim (zarf, boss ödülü, saat kartı): ekran başına en çok, ilk `after` gerçek sn'de kullanılmaz */
      extra?: { max: number; after: number };
      /** T40: boss girişinden sonra seçim ekranı açılmayan gerçek sn */
      bossCalm?: number;
    };
  };
  week: {
    hp: Ramp;
    spawn: Ramp;
    boss: Ramp;
    bossDmg: Ramp;
    pay: Ramp;
    easeWeeks: number;
    peppersCap: number;
  };
  day: { hp: number; spawn: number; boss: number; bossDmg: number };
  ease: { t: number; from: number; spawnFrom: number; spawnUp: number };
  enemy: {
    hpT: number;
    gemT: number;
    gemNorm: number;
    touchT: { quick: number };
    touchWeek: number;
    waveBase: number;
    spawn: { base: number; perT: number; floor: number };
    cap: number;
    enCap: number;
    direktor: { from: number; p: number };
    opening: { n: number; at: number; gap: number; inset: number; vy: number; spd: number };
  };
  /** F6L grup doğuşu (systems/waves.ts) */
  waves: {
    on: number;
    share: number;
    gates: [number, number];
    jit: number;
    perHour: [number, number];
    hourT: number;
    rest: number;
    preBoss: number;
    per: number;
    forms: Record<string, { arc: number; r: number; flow: [number, number] }>;
    form: Record<string, string>;
    formDef: string;
    filler: string[];
    fillArc: number;
    mono: number;
    carry: number;
    /** grup üyesi puan çarpanı (G1; yoksa 1) */
    xpMul?: number;
    /** E2 uyarı rozeti ön süresi (gerçek sn) ve aynı anda en çok rozet */
    warn: number;
    warnMax: number;
    /** ana tip → uyarı ikonu (`zone_<ikon>_0`); yoksa `iconDef` */
    icon: Record<string, string>;
    iconDef: string;
  };
  boss: {
    gate: { t: number; keep: number; k: number };
    dmgMul: number;
    dmgW: Record<string, number>;
    hpW?: Record<string, number>;
    enter?: Record<string, { inset: number; vy: number }>;
    ramp: { t0: number; T: number; max: number; w: Record<string, number> };
    leave: { next: number; wk?: { from: number; next: number }; skip: string[] };
    gems: { n: number; v: number };
    hold?: { quick: number };
  };
  xp: {
    need: { base: number; lin: number; quad: number; pow: number; early: { from: number; per: number } };
    budget: Budget;
    overflowKeep: number;
    salary: { frac: number; T: number };
  };
  promo: {
    gap: GapCfg;
    perkChance: number;
    evoLv: number;
    evoOwnW: number;
    maxWeapons: number;
    /** silah kademesi (T30g: 3) */
    maxLv: number;
    /** pasif kademesi (T30g: 3) */
    pasMaxLv: number;
  };
  drop: DropCfg;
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

/** Mesai temposu (F6B: tek tempo; tam mesai kalktı). */
export const paceOf = (b: Balance = BAL): PaceCfg => b.pace.quick;

/** Sıradan düşman canı çarpanı (oyun saati t; hafta/gün çarpanlarından önce). */
export const enemyHpMul = (t: number, b: Balance = BAL) => 1 + t / b.enemy.hpT;

/**
 * Doğma hızının nominal büyümesi (t = 0'da 1): dalga büyüklüğü / doğuş aralığı (sürekli; hafta, gün, momentum hariç).
 * Kalabalığı temizleyen oyuncunun devirme hızı bununla büyür.
 */
export const spawnGrowth = (t: number, b: Balance = BAL) => {
  const x = Math.max(0, t),
    S = b.enemy.spawn;
  const g0 = b.enemy.waveBase / Math.max(S.floor, S.base);
  return (b.enemy.waveBase + x / paceOf(b).waveDiv) / Math.max(S.floor, S.base - x * S.perT) / g0;
};

/**
 * Devrilen sıradan düşmanın puan çarpanı (oyun saati t). gemNorm 1 (Faz A): (1 + t/gemT) / spawnGrowth: puan arzı
 * kübik değil doğrusal büyür (docs/design/balance-spec.md §5b). gemNorm 0: eski kural 1 + t/gemT.
 */
export const gemMul = (t: number, b: Balance = BAL) =>
  b.enemy.gemNorm ? (1 + Math.max(0, t) / b.enemy.gemT) / spawnGrowth(t, b) : 1 + t / b.enemy.gemT;

/** Sıradan düşman temas hasarı çarpanı: (1 + t/touchT) × (touchWeek ? hafta canı çarpanı : 1). touchT 0 = kapalı. */
export const touchMul = (t: number, weekHp = 1, b: Balance = BAL) => {
  const T = b.enemy.touchT.quick;
  return (
    (T > 0 ? 1 + Math.max(0, t) / T : 1) *
    (b.enemy.touchWeek && Number.isFinite(weekHp) && weekHp > 0 ? weekHp : 1)
  );
};

/** Boss canı saat rampası (doğuş oyun sn'si t, tür): 1 + w × (min(max, 1 + max(0, t − t0) / T) − 1). */
export function bossRampMul(t: number, type: string, b: Balance = BAL): number {
  const R = b.boss.ramp;
  if (!Number.isFinite(t) || !(R.T > 0)) return 1;
  const w = R.w?.[type] ?? 1;
  return 1 + w * (Math.min(R.max, 1 + Math.max(0, t - R.t0) / R.T) - 1);
}

/** Boss canı tür ağırlığı (yoksa 1; K12: 12:00 Hayro Şef kısa kanca). Fazla Mesai hariç (çağıran karar verir). */
export const bossHpW = (type: string, b: Balance = BAL) => {
  const w = b.boss.hpW?.[type];
  return typeof w === 'number' && Number.isFinite(w) && w > 0 ? w : 1;
};

/**
 * F5O (Cenk 2026-12-09: "her bossta zaman durmalı"): boss sahadayken (giriş kartından devrilene dek) oyun saati durur,
 * mesai bitmez (saat kilidi `boss`, systems/clock-lock.ts). Sonsuz kilit yok: boss doğuştan `boss.hold.quick`
 * simülasyon sn sonra saat yine akar (boss sahada kalır; Kilitçioğlu emsali). Segment, kopya ve çekilen sayılmaz.
 * Bozuk ya da eksik ayar → kilit yok (eski davranış).
 */
export function bossHoldsClock(
  bosses: readonly (BossLike & { decoy?: boolean })[],
  rt: number,
  b: Balance = BAL,
): boolean {
  const max = b.boss.hold?.quick;
  if (typeof max !== 'number' || !(max > 0) || !Number.isFinite(rt)) return false;
  return bosses.some((e) => !e.dead && !e.seg && !e.decoy && rt - (e.born ?? rt) < max);
}

interface BossLike {
  type: string;
  born?: number;
  dead?: boolean;
  seg?: boolean;
}
/** Sıradaki toplantı: sonra doğan, başka türden en az `next` canlı boss varsa `e` ödülsüz çekilir (skip çekilmez; next 0 = kapalı). */
export function bossLeaves(
  e: BossLike,
  bosses: readonly BossLike[],
  b: Balance = BAL,
  next = b.boss.leave?.next,
): boolean {
  const L = b.boss.leave;
  if (!next || L.skip.includes(e.type)) return false;
  // next = kaç yeni boss gelince çekilir (1: sıradaki gelince; 2: bir boss'la üst üste biner, üçüncüde çekilir)
  return (
    bosses.filter((o) => o !== e && !o.dead && !o.seg && o.type !== e.type && (o.born ?? 0) > (e.born ?? 0))
      .length >= next
  );
}

/** Hafta (not haftası) için `boss.leave` eşiği: `wk.from`. haftadan itibaren `wk.next`, öncesi `next` (F2F). */
export function bossLeaveNext(week: number, b: Balance = BAL): number {
  const L = b.boss.leave,
    W = L.wk;
  return W && Number.isFinite(week) && week >= W.from ? W.next : L.next;
}

/** Doğuş aralığı tabanı (sn; hafta, gün, momentum bölmeden önce). */
export const spawnGap = (t: number, b: Balance = BAL) =>
  Math.max(b.enemy.spawn.floor, b.enemy.spawn.base - t * b.enemy.spawn.perT);

/** Dalga başına düşman sayısı. */
export const waveSize = (t: number, b: Balance = BAL) => b.enemy.waveBase + Math.floor(t / paceOf(b).waveDiv);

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
  for (const k of ['scale', 'xp', 'bossHp', 'waveDiv', 'pay', 'ultiFill', 'bossDmg']) num(`pace.quick.${k}`);
  for (const k of ['hp', 'spawn', 'boss', 'bossDmg', 'pay'])
    for (const f of ['per', 'cap']) num(`week.${k}.${f}`);
  for (const k of ['hp', 'spawn', 'boss', 'bossDmg']) num(`day.${k}`);
  // F6L doğuş biçimleri: her biçimde arc, r, flow; eşlemedeki biçim adları tanımlı olmalı
  const W = (b as { waves?: Partial<Balance['waves']> } | null)?.waves;
  const forms = W?.forms ?? {};
  for (const f of Object.keys(forms).filter((k) => !k.startsWith('_')))
    for (const k of ['arc', 'r', 'flow.0', 'flow.1']) num(`waves.forms.${f}.${k}`);
  for (const [ty, f] of Object.entries(W?.form ?? {}))
    if (!ty.startsWith('_') && !(f in forms)) out.push(`waves.form.${ty}`);
  if (!W?.formDef || !(W.formDef in forms)) out.push('waves.formDef');
  if (!Array.isArray(W?.filler)) out.push('waves.filler');
  // E2 uyarı ikonları: eşleme ve varsayılan dolu metin (karenin varlığı waves.test'te, office-art ile)
  if (typeof W?.iconDef !== 'string' || !W.iconDef) out.push('waves.iconDef');
  for (const [ty, ic] of Object.entries(W?.icon ?? {}))
    if (!ty.startsWith('_') && (typeof ic !== 'string' || !ic)) out.push(`waves.icon.${ty}`);
  for (const k of [
    'week.easeWeeks',
    'week.peppersCap',
    'ease.t',
    'ease.from',
    'ease.spawnFrom',
    'ease.spawnUp',
    'enemy.hpT',
    'enemy.gemT',
    'enemy.gemNorm',
    'enemy.touchT.quick',
    'enemy.touchWeek',
    'boss.ramp.t0',
    'boss.ramp.T',
    'boss.ramp.max',
    'boss.leave.next',
    'boss.leave.wk.from',
    'boss.leave.wk.next',
    'boss.gems.n',
    'boss.gems.v',
    'xp.need.pow',
    'enemy.waveBase',
    'enemy.spawn.base',
    'enemy.spawn.perT',
    'enemy.spawn.floor',
    'enemy.cap',
    'enemy.enCap',
    'enemy.direktor.from',
    'enemy.direktor.p',
    'enemy.opening.n',
    'enemy.opening.at',
    'enemy.opening.gap',
    'enemy.opening.inset',
    'enemy.opening.vy',
    'enemy.opening.spd',
    'waves.on',
    'waves.share',
    'waves.gates.0',
    'waves.gates.1',
    'waves.jit',
    'waves.perHour.0',
    'waves.perHour.1',
    'waves.hourT',
    'waves.rest',
    'waves.preBoss',
    'waves.per',
    'waves.fillArc',
    'waves.mono',
    'waves.carry',
    'waves.warn',
    'waves.warnMax',
    'boss.gate.t',
    'boss.gate.keep',
    'boss.gate.k',
    'boss.dmgMul',
    'xp.need.base',
    'xp.need.lin',
    'xp.need.quad',
    'xp.need.early.from',
    'xp.need.early.per',
    'xp.overflowKeep',
    'xp.salary.frac',
    'xp.salary.T',
    'pace.card.gap',
    'pace.card.maxPending',
    'pace.card.floor.base',
    'pace.card.floor.per',
    'pace.card.floor.from',
    'pace.card.floor.max',
    'pace.card.extra.max',
    'pace.card.extra.after',
    'pace.card.bossCalm',
    'promo.gap.min',
    'promo.gap.from',
    'promo.gap.per',
    'promo.gap.max',
    'promo.perkChance',
    'promo.evoLv',
    'promo.evoOwnW',
    'promo.maxWeapons',
    'promo.maxLv',
    'promo.pasMaxLv',
    'xp.budget.on',
    'xp.budget.N',
    'xp.budget.t1',
    'xp.budget.gLate',
    'xp.budget.T',
    'xp.budget.inc.a',
    'xp.budget.inc.b',
    'drop.on',
    'drop.p0',
    'drop.pXp',
    'drop.take',
    'drop.bigAt',
    'drop.bigScale',
    'drop.tier.mid',
    'drop.tier.big',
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
  // T30g: bütçenin ilk aralıkları pozitif sayı; evrim eşiği silah kademesini aşamaz (evrim hiç açılmaz)
  const B = (b as Balance | undefined)?.xp?.budget;
  if (
    B?.early !== undefined &&
    !(Array.isArray(B.early) && B.early.every((g) => Number.isFinite(g) && g > 0))
  )
    out.push('xp.budget.early');
  const P = (b as Balance | undefined)?.promo;
  if (P && !(P.evoLv >= 1 && P.evoLv <= P.maxLv)) out.push('promo.evoLv>maxLv');
  return out;
}

/**
 * Boss saldırı hasarı çarpanı (tür, hafta+gün `wsBossDmg`, hafta no `week`): taban × tür ağırlığı × tempo ×
 * hafta/gün × tempo-hafta (`pace.quick.bossDmgWk`, F2H).
 */
export const bossDmgMul = (type: string, wsBossDmg = 1, week = 1, b: Balance = BAL) => {
  const P = paceOf(b),
    wk = P.bossDmgWk;
  return (
    b.boss.dmgMul * (b.boss.dmgW?.[type] ?? 1) * P.bossDmg * wsBossDmg * (wk && week >= wk.from ? wk.mul : 1)
  );
};
