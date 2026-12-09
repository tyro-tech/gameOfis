/**
 * F5V boss çubuğu efektleri (Cenk 2026-12-10: "boss'un canını biraz daha güzel göster"). Saf (Phaser'sız, birim testli
 * `boss-bar-fx.test.ts`); çizim `ui/boss-bar.ts`. Yalnız kozmetik: simülasyona dokunmaz, gerçek zamanla (ms) ilerler.
 *
 * - Kayıp can izi (fighting game "ghost bar"): hasarda kaybedilen dilim önce kısa beyaz parlar (`flashMs`), iz
 *   `holdMs` bekler, sonra dolguya doğru erir (kalan farkla orantılı, en az `drainMin`/sn). Sürekli isabette bekleme
 *   yeniden başlamaz: iz erimeye devam eder, dolgunun hep biraz gerisinde kalır. İyileşmede iz dolguyla birlikte çıkar.
 * - Azaltılmış hareket: iz ve parlama yok (çubuk doğrudan can), öfke nabzı yok.
 */
export const BB_FX = {
  /** beyaz parlama süresi (ms) */
  flashMs: 90,
  /** izin erimeden önce beklediği süre (ms) */
  holdMs: 420,
  /** erime hızı: en az bu oran/sn, ayrıca kalan farkın `drainK` katı/sn */
  drainMin: 0.3,
  drainK: 3,
  /** öfke nabzı: tam dönem (ms); iki kademe (pixel art, yumuşak geçiş yok). 640 ms ≈ 1,6 yanıp sönme/sn (< 3/sn) */
  pulseMs: 640,
  /** eşik çentikleri (can oranı) */
  notches: [0.5, 0.25] as readonly number[],
  /** bir karede en çok bu kadar ms ilerlenir (sekme arka plandan dönünce iz sıçramasın) */
  maxDt: 100,
};

export interface TrailView {
  /** can oranı (0–1) */
  fill: number;
  /** kayıp can izinin sağ kenarı (≥ fill) */
  ghost: number;
  /** beyaz parlamanın sağ kenarı (fill ≤ flash ≤ ghost; parlama yoksa = fill) */
  flash: number;
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1);
const EPS = 1e-6;

export class GhostTrail {
  private k = 1;
  private ghost = 1;
  private flashTo = 1;
  private flashT = 0;
  private holdT = 0;
  /** yeni boss / çubuk yeniden göründü: iz yok */
  reset(k = 1) {
    this.k = this.ghost = this.flashTo = clamp01(k);
    this.flashT = this.holdT = 0;
  }
  step(k0: number, dtMs: number, calm: boolean): TrailView {
    const k = clamp01(k0),
      dt = Math.max(0, Math.min(Number.isFinite(dtMs) ? dtMs : 0, BB_FX.maxDt));
    if (calm) {
      this.reset(k);
      return { fill: k, ghost: k, flash: k };
    }
    if (k < this.k - EPS) {
      // isabet: iz dinlenmedeyse (dolguyla aynı yerde) bekleme başlar; parlama son dilimden
      if (this.ghost <= this.k + EPS) this.holdT = BB_FX.holdMs;
      this.flashTo = this.flashT > 0 ? Math.max(this.flashTo, this.k) : this.k;
      this.flashT = BB_FX.flashMs;
    }
    this.k = k;
    if (k > this.ghost) this.ghost = k;
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.flashTo = k;
    }
    if (this.holdT > 0) this.holdT = Math.max(0, this.holdT - dt);
    else if (this.ghost > k) {
      const v = Math.max(BB_FX.drainMin, (this.ghost - k) * BB_FX.drainK);
      this.ghost = Math.max(k, this.ghost - (v * dt) / 1000);
    }
    const ghost = Math.max(this.ghost, k),
      flash = this.flashT > 0 ? Math.min(ghost, Math.max(this.flashTo, k)) : k;
    return { fill: k, ghost, flash };
  }
}

/** oran → tam sayı piksel genişliği; canlıyken en az 1 px (son vuruşa dek görünür) */
export const barPx = (w: number, k: number) => (k > 0 ? Math.max(1, Math.round(w * clamp01(k))) : 0);

/** eşik çentiklerinin x'leri (çubuğun içinde, tam sayı) */
export const notchXs = (w: number, at: readonly number[] = BB_FX.notches) => at.map((f) => Math.round(w * f));

/** öfke nabzı açık kademede mi (iki kademe; azaltılmış harekette hep kapalı) */
export const rageLit = (nowMs: number, calm: boolean) =>
  !calm && Math.floor(nowMs / (BB_FX.pulseMs / 2)) % 2 === 0;

/** BL1 lider etiketi (" · 1:15") → süre ("1:15"); yoksa boş */
export const tagText = (tag: string) => tag.replace(/^\s*·\s*/, '').trim();

/** iki rengi karıştır (t: 0 → a, 1 → b), tam sayı RGB */
export function mix(a: number, b: number, t: number) {
  const ch = (c: number, s: number) => (c >> s) & 255,
    m = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}

/** mürekkep konturu ve plaka yazısı (pixel art outline rengi) */
export const INK = 0x15171c;
/** kayıp can izi (kırmızımsı) ve parlama */
export const GHOST_COL = 0xd2394c,
  FLASH_COL = 0xffffff;
