/**
 * Grup doğuşu (F6L, plan F6K E1; `docs/design` dalga bölümü): sıradan dalganın bütçesi aynı birikir, yalnız
 * NEREDEN ve NE ZAMAN doğduğu değişir. Saf modül: Phaser yok, rastgelelik yalnız kendi tohumlu akışı
 * (`streamRng(seed, 'waves')`), Vitest `waves.test.ts`.
 *
 * - Bütçe: eski doğuş sayacı (`spawnT`, `waveSize`) aynen işler; her dalganın `n` düşmanı `feed` ile girer.
 *   `share` kadarı grup kasasına, kalanı hemen dağınık "gezgin" olarak doğar (eski halka, rastgele açı).
 * - Kapılar: run başına `gates` [en az, en çok] sabit "sanal kapı" açısı (oyuncuya göre yön; harita yok).
 * - Ritim (oyun saati `hourT`): saatin başında `rest` gerçek sn grup yok (mola), kalan dilim `perHour`
 *   [en az, en çok] eşit yuvaya bölünür; her yuvanın sonunda bir pencere açılır, kasa o pencere boyunca tek
 *   kapıdan dökülür. Saatin son penceresi saat biterken kapanır: kasa her saat sonunda boşalır (doğan sayı eski
 *   kiple eşit kalır).
 * - Biçim (Cenk: "her zaman dipdibe gelmemeli"): pencere açılınca grubun ana tipi seçilir (`StepCtx.lead`), tip
 *   `form` eşlemesiyle `forms`'tan biçim alır (pack / spread / stream; yoksa `formDef`). Dökülme süresi = beklenen
 *   grup büyüklüğü × `per`, biçimin `flow` aralığında; yay ve derinlik sahnede (`waves-fx`).
 * - Boss: sahnede canlı boss varken ya da `preBoss` gerçek sn içinde boss geliyorsa pencere dökmez ve grup payı
 *   gezgine gider (boss dövüşünde doğuş eskisiyle aynı); molaya girerken kasada kalan boss sonrası ilk pencereye.
 * - Kasa tavanı `carry` saatlik grup bütçesi; taşan gezgine (saat kilitli uzun beklemede yığılmasın).
 */
import { BAL, paceOf, spawnGap, waveSize, type Balance } from './balance';
import { streamRng } from './gen';
import type { Rng } from './rng';

/** `balance.json waves` (alan açıklamaları veride, `_alan`) */
export type WavesCfg = Balance['waves'];

export const wavesCfg = (b: Balance = BAL): WavesCfg => b.waves;

/** Özellik açık mı: `?groups=0` kapatır, `?groups=1` açar; yoksa veri bayrağı `waves.on`. */
export function groupsOn(search: string, cfg: WavesCfg = wavesCfg()): boolean {
  const m = /[?&]groups=([01])\b/.exec(search);
  return m ? m[1] === '1' : !!cfg.on;
}

const TAU = Math.PI * 2;

/** Run başına sabit kapı açıları (radyan, [0, 2π)); eşit aralık + sapma, sıra açıya göre. */
export function gateAngles(rng: Rng, cfg: WavesCfg = wavesCfg()): number[] {
  const [lo, hi] = cfg.gates,
    k = Math.max(1, lo + rng.int(Math.max(1, hi - lo + 1))),
    a0 = rng.next() * TAU,
    step = TAU / k;
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    const a = a0 + i * step + (rng.next() - 0.5) * cfg.jit * step;
    out.push(((a % TAU) + TAU) % TAU);
  }
  return out.sort((x, y) => x - y);
}

/** Eski kipte doğuş hızı (düşman / gerçek sn; hafta, gün, momentum hariç): pencere süresi ve kasa tavanı tahmini. */
export const nominalRate = (t: number, b: Balance = BAL) => waveSize(t, b) / spawnGap(t, b);

/** Bir saat penceresi (oyun sn, mutlak). */
export interface WaveWin {
  /** saat içindeki sıra */
  i: number;
  s: number;
  e: number;
  /** kapı sırası (`gates`), pencere açılınca seçilir; -1 = henüz açılmadı */
  gate: number;
  /** grup ana tipi (pencere açılınca `StepCtx.lead`; null = seçilmedi) */
  lead: string | null;
  /** doğuş biçimi (`forms` anahtarı), pencere açılınca */
  form: string;
  /** dökülme başlangıcı (oyun sn; biçimin süresine göre, `s` ≤ ps < e) */
  ps: number;
  /** beklenen grup büyüklüğü (süre hesabı) */
  nHat: number;
  /** bu pencereden doğan üye sayısı (sahne: cephede aralıklı dizilim) */
  k: number;
  /** boss yüzünden atlandı (kasa taşındı) */
  skip: boolean;
}

/** `step` çıktısı: bu adımda `gate` kapısından dökülecek düşman sayısı. */
export interface Pour {
  n: number;
  gate: number;
  /** pencere (aynı grup birden çok adımda dökülür; tip seçimi pencere başına bir kez) */
  win: WaveWin;
}

export interface StepCtx {
  /** sahnede canlı boss var (grup yok) */
  bossOn: boolean;
  /** (t0, t1] oyun sn aralığında çizelgede boss var mı (boss öncesi mola) */
  bossIn?: (t0: number, t1: number) => boolean;
  /** pencere açılırken grubun ana tipini seç (sahne `pickType`); yoksa biçim `formDef` */
  lead?: () => string;
}

/** Ana tipin doğuş biçimi (`form` eşlemesi, yoksa `formDef`). */
export const formOf = (lead: string | null, cfg: WavesCfg = wavesCfg()) =>
  (lead !== null && cfg.form[lead]) || cfg.formDef;

/** Grup üyesinin puan çarpanı (G1, `waves.xpMul`; yoksa 1, negatif olmaz). Gezgin ve dolgu tam puan. */
export const memberXp = (cfg: WavesCfg = wavesCfg()) => Math.max(0, cfg.xpMul ?? 1);

export class WaveDirector {
  readonly gates: number[];
  readonly rng: Rng;
  /** grup kasası (düşman, kesirli) */
  fund = 0;
  /** dökülmüş ama henüz tam sayıya ulaşmamış grup payı (kesir) */
  private owed = 0;
  /** gezgin kasası (kesirli payın artığı) */
  private wFund = 0;
  private hour = -1;
  private wins: WaveWin[] = [];
  private lastT = 0;
  private lastGate = -1;
  /** açılan kapı sırası (test ve tanı: aynı tohum aynı sıra) */
  readonly order: number[] = [];
  /** sayaçlar: dağınık / grup olarak doğması istenen */
  nWander = 0;
  nGroup = 0;

  constructor(
    seed: number,
    readonly cfg: WavesCfg = wavesCfg(),
    readonly scale = paceOf().scale,
    private bal: Balance = BAL,
  ) {
    this.rng = streamRng(seed, 'waves');
    this.gates = gateAngles(this.rng, cfg);
  }

  /** Saatlik grup bütçesi tahmini (düşman), oyun saati t'de. */
  private hourBudget(t: number) {
    return nominalRate(t, this.bal) * this.cfg.share * (this.cfg.hourT / this.scale);
  }

  /**
   * Eski dalga sayacı doldu: `n` düşmanlık bütçe girer. Dönüş: ŞİMDİ dağınık doğacak gezgin sayısı.
   * `quiet` (boss canlı ya da boss öncesi mola): grup payı da gezgine gider. `t`: oyun saati (kasa tavanı için).
   */
  feed(n: number, quiet: boolean, t: number): number {
    if (!(n > 0)) return 0;
    const g = quiet ? 0 : n * this.cfg.share;
    this.wFund += n - g;
    this.fund += g;
    const cap = this.cfg.carry * this.hourBudget(t);
    if (this.fund > cap) {
      this.wFund += this.fund - cap;
      this.fund = cap;
    }
    const k = Math.floor(this.wFund + 1e-9);
    this.wFund -= k;
    this.nWander += k;
    return k;
  }

  /** Saat `h`'nin pencereleri (oyun sn, mutlak). */
  private plan(h: number): WaveWin[] {
    const C = this.cfg,
      [lo, hi] = C.perHour,
      k = Math.max(1, lo + this.rng.int(Math.max(1, hi - lo + 1))),
      h0 = h * C.hourT,
      restG = Math.min(C.hourT * 0.9, C.rest * this.scale),
      L = (C.hourT - restG) / k,
      nHat = (this.hourBudget(h0) * L) / C.hourT,
      // pencere en uzun biçim kadar önce açılır (tip o an seçilir); dökülme biçimin süresine göre `ps`'den başlar
      dMax = Math.max(...Object.values(C.forms).map((f) => f.flow?.[1] ?? 0)) * this.scale;
    const out: WaveWin[] = [];
    for (let i = 0; i < k; i++) {
      const e = h0 + restG + (i + 1) * L,
        s = e - Math.min(dMax, L);
      out.push({ i, s, e, gate: -1, lead: null, form: C.formDef, ps: s, nHat, k: 0, skip: false });
    }
    return out;
  }

  private open(w: WaveWin, ctx: StepCtx) {
    const C = this.cfg;
    w.lead = ctx.lead ? ctx.lead() : null;
    w.form = formOf(w.lead, C);
    const F = C.forms[w.form],
      d = Math.min(F.flow[1], Math.max(F.flow[0], w.nHat * C.per)) * this.scale;
    w.ps = Math.max(w.s, w.e - d);
    const n = this.gates.length;
    let g = this.rng.int(n);
    if (n > 1 && g === this.lastGate) g = (g + 1 + this.rng.int(n - 1)) % n;
    w.gate = g;
    this.lastGate = g;
    this.order.push(g);
  }

  /**
   * Oyun saati `t`'ye ilerle (sahne her adımda, `t` arttıktan sonra çağırır). Dönüş: bu adımda dökülecekler
   * (çoğu adım boş). Saat değişince önceki saatin kapanmamış penceresi boşaltılır.
   */
  step(t: number, ctx: StepCtx): Pour[] {
    const out: Pour[] = [];
    if (!Number.isFinite(t)) return out;
    const t0 = this.lastT;
    this.lastT = Math.max(t0, t);
    const C = this.cfg,
      h = Math.floor(t / C.hourT);
    if (this.hour < 0) {
      this.hour = h;
      this.wins = this.plan(h);
    }
    while (h > this.hour) {
      this.run(t0, Infinity, ctx, out); // biten saatin kalan pencereleri (son pencere saat sonunda kapanır)
      this.hour++;
      this.wins = this.plan(this.hour);
    }
    this.run(t0, t, ctx, out);
    return out;
  }

  /** `t` anında döken pencere (dolgu serpiştirmesi için; yoksa null). */
  active(t: number): WaveWin | null {
    for (const w of this.wins) if (w.gate >= 0 && !w.skip && t >= w.ps && t <= w.e) return w;
    return null;
  }

  /** (t0, t1] aralığında pencereleri işle; t1 = Infinity: hepsini kapat. */
  private run(t0: number, t1: number, ctx: StepCtx, out: Pour[]) {
    const quietAt = (w: WaveWin) => ctx.bossOn || !!ctx.bossIn?.(w.s, w.e + this.cfg.preBoss * this.scale);
    for (const w of this.wins) {
      if (w.e <= t0 && w.gate >= 0) continue; // önceki adımlarda kapandı
      if (w.skip) continue;
      if (t1 < w.s) break; // henüz açılmadı (sıralı)
      if (w.gate < 0) {
        if (quietAt(w)) {
          w.skip = true; // boss: pencere atlanır, kasa sonraki pencereye
          continue;
        }
        this.open(w, ctx);
      }
      if (ctx.bossOn) continue; // açıkken boss geldi: dökme durur, kalan kasada
      if (t1 < w.ps) continue; // biçimin dökülme anı gelmedi
      const from = Math.max(t0, w.ps),
        end = Math.min(t1, w.e),
        rem = w.e - from,
        frac = end >= w.e || rem <= 1e-9 ? 1 : Math.max(0, (end - from) / rem),
        x = this.fund * frac;
      // kasa pencere boyunca düzgün akar (kalan süreye oranla); tam sayı kısmı doğar, kesir `owed`da bekler
      this.fund -= x;
      this.owed += x;
      const k = Math.floor(this.owed + 1e-9);
      if (k > 0) {
        this.owed -= k;
        this.nGroup += k;
        out.push({ n: k, gate: w.gate, win: w });
      }
    }
  }
}
