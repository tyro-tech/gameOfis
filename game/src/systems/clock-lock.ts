/**
 * Tek saat kilidi (ADR 0018 §4, Faz 0 adım 3). Saf modül: Phaser yok, rastgelelik yok (Vitest `clock-lock.test.ts`).
 *
 * Oyun saatini (`GameScene.t`) durdurmak isteyen her kaynak burada bir kilit tutar; saat yalnız hiç kilit yokken akar.
 * Eskiden üç yer birbirinden habersiz durduruyordu: boss giriş kartı (`holdForReveal`), Son Dakika Müdürü (ayakta
 * kaldıkça) ve boss lider (`leadHolds`); Genel Müdür'ün 18:00 mesaisi de dördüncü kaynaktı.
 *
 * Kurallar
 * - **Sahiplik:** kilidi yalnız sahibi (kaynak) alır ve bırakır; kaynaklar birbirinin kilidine dokunmaz. Aynı kaynak
 *   ikinci kez alırsa tek kilit kalır (sayaç değil; süresi verilmişse yenilenir).
 * - **Sebep:** her kaynağın kapsamı ve oyuncuya/teste okunur sebebi `LOCKS`'ta.
 * - **Kapsam:** `world` kilidi simülasyonu tümden dondurur (giriş kartı: adım yok, saat de durur); `clock` kilidi yalnız
 *   saati durdurur, dünya (düşman, boss, mermi) akar.
 * - **Üst üste binme:** kilitler bağımsızdır; saat herhangi bir kilit varken durur, sonuncusu kalkınca akar. Biri
 *   kalkınca öteki sürer (ör. boss lider öfkeden sonra serbest kalsa da Son Dakika Müdürü ayaktaysa saat durur).
 * - **Sonsuz kilit yok:** süreli kilit (`ttl` sn) `tick` ile azalır, dolunca kendiliğinden kalkar ve `tick` onu
 *   döndürür (sahibi yan etkisini uygular: giriş kartı bekçisi). Süresiz kaynakların kendi çözücüsü var: Son Dakika
 *   Müdürü `M55_MAX` sn sonra çekilir, Genel Müdür 60 sn, boss lider öfke + `release` sn (Fazla Mesai'de lider
 *   süresizdir ama modun kendi saati var).
 *
 * F5O: `boss` her boss sahadayken (devrilene dek, en çok `balance.json boss.hold` sn; balance.ts `bossHoldsClock`).
 *
 * Seviye kaynakları (`boss`, `m55`, `gm`, `lead`) her adımın başında sahibinin durumundan `set` edilir; böylece sahibi
 * ölse/silinse de kilit sızmaz.
 */
export type LockSrc = 'intro' | 'boss' | 'm55' | 'gm' | 'lead';
export type LockScope = 'world' | 'clock';

export const LOCKS: Readonly<Record<LockSrc, { scope: LockScope; why: string }>> = {
  intro: { scope: 'world', why: 'boss giriş kartı açık' },
  boss: { scope: 'clock', why: 'boss sahada: mesai bekler' },
  m55: { scope: 'clock', why: 'Son Dakika Müdürü ayakta' },
  gm: { scope: 'clock', why: 'Genel Müdür hâlâ ofiste' },
  lead: { scope: 'clock', why: 'boss lider: toplantı sürüyor' },
};
/** Sabit sıra (rapor ve test çıktısı kaynak ekleniş sırasından bağımsız) */
const ORDER = Object.keys(LOCKS) as LockSrc[];

export class ClockLock {
  /** kaynak → kalan süre (sn; Infinity = süresiz) */
  private on = new Map<LockSrc, number>();

  /**
   * Kilidi al (`on`) ya da bırak. `ttl` (sn) verilirse süreli: her alışta süre yenilenir. Bozuk ttl (NaN, ≤ 0)
   * süresiz sayılmaz: kilit hiç alınmaz (sonsuz kilit riski yerine kilitsiz).
   */
  set(src: LockSrc, on: boolean, ttl = Infinity) {
    if (!on) {
      this.on.delete(src);
      return;
    }
    if (!(ttl > 0)) return;
    this.on.set(src, ttl);
  }
  has(src: LockSrc) {
    return this.on.has(src);
  }
  /** Simülasyon donuk mu (bir `world` kilidi var) */
  get world() {
    for (const s of this.on.keys()) if (LOCKS[s].scope === 'world') return true;
    return false;
  }
  /** Saat duruyor mu (herhangi bir kilit) */
  get held() {
    return this.on.size > 0;
  }
  /** Tutan kaynaklar (sabit sırayla) */
  holders(): LockSrc[] {
    return ORDER.filter((s) => this.on.has(s));
  }
  /** Tutan kaynakların sebepleri (test, hata ayıklama) */
  why(): string[] {
    return this.holders().map((s) => LOCKS[s].why);
  }
  /** Süreli kilitleri `dt` sn ilerlet; süresi dolanları bırakıp döndür. Bozuk dt (NaN, ≤ 0) hiçbir şey yapmaz. */
  tick(dt: number): LockSrc[] {
    if (!(dt > 0)) return [];
    const out: LockSrc[] = [];
    for (const [s, left] of this.on) {
      if (left === Infinity) continue;
      const l = left - dt;
      if (l > 0) this.on.set(s, l);
      else out.push(s);
    }
    for (const s of out) this.on.delete(s);
    return ORDER.filter((s) => out.includes(s));
  }
  /** Hepsini bırak (run başı) */
  clear() {
    this.on.clear();
  }
}
