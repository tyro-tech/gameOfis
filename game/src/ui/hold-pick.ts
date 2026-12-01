/**
 * Terfi kartı seçimi: basılı tutarak seçme ve açılış kilidi (Cenk geri bildirimi, docs/ux/2026-12-01-cenk-feedback.md §c).
 * Kök neden: kart `pointerup` ile seçiliyordu; joystick parmağı kartlar açılırken kalkınca, basılmadan seçim oluyordu.
 * Kurallar (saf mantık, Phaser yok; UIScene.showCards olayları buraya verir, her kare `tick` sorar):
 * 1. Açılıştan sonra dokunmatikte `ARM_TOUCH`, fare/klavyede `ARM_PC` ms girdi yok sayılır.
 * 2. Seçim yalnız kartın üstünde başlayan basışla olur (`down`); başka yerde başlayıp kartta kalkan parmak seçmez.
 *    Bir parmak sayılır, ikincisi yok sayılır.
 * 3. Dokunmatikte `hold` ms basılı kalınca seçilir (0 = dokun-bırak). Fare her zaman anında (tık).
 * 4. İptal: bırakma, karttan çıkma ya da `SLOP` px'ten fazla kayma. Basılıyken başka karta kaymak o kartta sıfırdan başlatır.
 */
export const ARM_TOUCH = 500,
  ARM_PC = 350,
  SLOP = 16;
/** Ayarlar > Erişim "Kart seçimi (dokunmatik)" adımları (ms; 0 = dokun). Varsayılan 800 (★ Cenk). */
export const HOLD_STEPS = [0, 500, 800, 1500, 2500] as const;
export const HOLD_DEFAULT = 800;
/** adım etiketi (kalıp sözcük, espri değil) */
export function holdLabel(ms: number) {
  if (ms <= 0) return 'Dokun (hemen)';
  const s = `${(ms / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} sn`;
  return `${ms <= 500 ? 'Kısa' : ms <= 800 ? 'Normal' : ms <= 1500 ? 'Uzun' : 'Çok uzun'} ${s}`;
}
/** sıradaki / önceki adım (uçlarda durur); bilinmeyen değer en yakın adıma oturur */
export function holdStep(ms: number, dir: number) {
  let i = 0;
  HOLD_STEPS.forEach((v, k) => {
    if (Math.abs(v - ms) < Math.abs(HOLD_STEPS[i] - ms)) i = k;
  });
  return HOLD_STEPS[Math.max(0, Math.min(HOLD_STEPS.length - 1, i + Math.sign(dir)))];
}

interface Press {
  id: number;
  /** basılı kart (-1: iptal edildi, parmak kalkana kadar ölü) */
  card: number;
  x: number;
  y: number;
  t0: number;
  touch: boolean;
}

export class HoldPick {
  private cur: Press | null = null;
  constructor(
    private readonly openAt: number,
    /** dokunmatik basılı tutma süresi (ms), 0 = dokun */
    readonly hold: number,
  ) {}
  /** girdi açık mı (açılış kilidi geçti mi) */
  armed(now: number, touch: boolean) {
    return now >= this.openAt + (touch ? ARM_TOUCH : ARM_PC);
  }
  /** klavye (Enter, 1/2/3): yalnız PC kilidi */
  keyOk(now: number) {
    return this.armed(now, false);
  }
  /** basılı tutma bu basışta gerekiyor mu (fare: hayır) */
  private needs(p: Press) {
    return p.touch && this.hold > 0;
  }
  /** kartta basış başladı; kabul edildiyse true (kart seçili hâle geçer) */
  down(id: number, card: number, x: number, y: number, now: number, touch: boolean) {
    if (!this.armed(now, touch)) return false;
    if (this.cur && this.cur.id !== id) return false; // ikinci parmak
    this.cur = { id, card, x, y, t0: now, touch };
    return true;
  }
  /** basılıyken başka karta girdi: o kartta sıfırdan (yalnız kartta başlamış basış için) */
  enter(id: number, card: number, x: number, y: number, now: number) {
    const c = this.cur;
    if (!c || c.id !== id || c.card === card) return false;
    Object.assign(c, { card, x, y, t0: now });
    return true;
  }
  /** karttan çıktı: iptal */
  leave(id: number, card: number) {
    const c = this.cur;
    if (c && c.id === id && c.card === card) c.card = -1;
  }
  /** kayma: SLOP'u aşınca iptal */
  move(id: number, x: number, y: number) {
    const c = this.cur;
    if (!c || c.id !== id || c.card < 0) return;
    if (Math.hypot(x - c.x, y - c.y) > SLOP) c.card = -1;
  }
  /** parmak/fare kalktı (`card`: altında kalan kart, yoksa -1). Anında modda seçilen kart, yoksa -1. */
  up(id: number, card: number) {
    const c = this.cur;
    if (!c || c.id !== id) return -1;
    this.cur = null;
    return !this.needs(c) && c.card >= 0 && c.card === card ? c.card : -1;
  }
  /** tüm basışı bırak (katman kapandı, seçim yapıldı) */
  cancel() {
    this.cur = null;
  }
  /** her kare: basılı kart ve doluluk (0–1); `pick` ≥ 0 ise süre doldu, seçim yapılır */
  tick(now: number): { card: number; k: number; pick: number } {
    const c = this.cur;
    if (!c || c.card < 0) return { card: -1, k: 0, pick: -1 };
    if (!this.needs(c)) return { card: c.card, k: 0, pick: -1 };
    const k = Math.min(1, (now - c.t0) / this.hold);
    if (k < 1) return { card: c.card, k, pick: -1 };
    const card = c.card;
    this.cur = null;
    return { card, k: 1, pick: card };
  }
}
