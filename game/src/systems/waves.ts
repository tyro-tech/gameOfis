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
 *   kapıdan dökülür (süre `flow`: beklenen grup büyüklüğü × per, [min, max] gerçek sn). Saatin son penceresi saat
 *   biterken kapanır: kasa her saat sonunda boşalır (doğan sayı eski kiple eşit kalır).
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
  /** grup tipi (sahne `pickType` ile seçer; null = karışık) */
  lead: string | null;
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
}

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
      d = Math.min(C.flow.max, Math.max(C.flow.min, nHat * C.flow.per)) * this.scale;
    const out: WaveWin[] = [];
    for (let i = 0; i < k; i++) {
      const e = h0 + restG + (i + 1) * L;
      out.push({ i, s: e - Math.min(d, L), e, gate: -1, lead: null, skip: false });
    }
    return out;
  }

  private open(w: WaveWin) {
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
        this.open(w);
      }
      if (ctx.bossOn) continue; // açıkken boss geldi: dökme durur, kalan kasada
      const from = Math.max(t0, w.s),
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
