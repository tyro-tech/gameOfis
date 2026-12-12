/**
 * Terfi kartı seçimi: tek dokunuş + açılış kilidi (Cenk 2026-12-02: "basarak dolmayı hiç beğenmedim … tek basarak
 * mühür vurma"; basılı tutma ve dolan halka kalktı, eski `of_hold` kaydı yok sayılır).
 * Yanlış dokunma koruması basılı tutmasız (kök neden 2026-12-01: kart `pointerup` ile seçiliyordu; joystick parmağı
 * kartlar açılırken kalkınca basılmadan seçim oluyordu). Saf mantık, Phaser yok; UIScene.showCards olayları buraya verir:
 * 1. Açılıştan sonra dokunmatikte `ARM_TOUCH`, fare/klavyede `ARM_PC` ms girdi yok sayılır.
 * 2. Seçim yalnız kartın üstünde başlayan basışla olur (`down`); başka yerde başlayıp kartta kalkan parmak seçmez.
 *    Bir parmak sayılır, ikincisi yok sayılır.
 * 3. Aynı kartta bırakınca seçilir (dokunmatik ve fare aynı).
 * 4. İptal: karttan çıkma ya da `SLOP` px'ten fazla kayma (parmak kalkana kadar ölü).
 * Seçimden sonra KABUL mührü (T30f; eskiden ONAY) `STAMP_MS` ms'de çakılır (UIScene), sonra `choose`.
 */
export const ARM_TOUCH = 500,
  ARM_PC = 350,
  SLOP = 16,
  /** Faz D §3.9: telefonda basılı tut → ayrıntı alt sayfası (seçmez) */
  HOLD_MS = 350;
/** KABUL mührü: iniş (ms), toplam (iniş + çöküş + mürekkep; sonra seçim) */
export const STAMP_DROP = 130,
  STAMP_MS = 350;

interface Press {
  id: number;
  /** basılı kart (-1: iptal edildi, parmak kalkana kadar ölü) */
  card: number;
  x: number;
  y: number;
  /** basış zamanı (ms) */
  t: number;
}

export class TapPick {
  private cur: Press | null = null;
  constructor(private readonly openAt: number) {}
  /** girdi açık mı (açılış kilidi geçti mi) */
  armed(now: number, touch: boolean) {
    return now >= this.openAt + (touch ? ARM_TOUCH : ARM_PC);
  }
  /** klavye (Enter, 1/2/3): yalnız PC kilidi */
  keyOk(now: number) {
    return this.armed(now, false);
  }
  /** basılı (iptal edilmemiş) kart, yoksa -1 */
  get card() {
    return this.cur ? this.cur.card : -1;
  }
  /** kartta basış başladı; kabul edildiyse true (kart seçili hâle geçer) */
  down(id: number, card: number, x: number, y: number, now: number, touch: boolean) {
    if (!this.armed(now, touch)) return false;
    if (this.cur && this.cur.id !== id) return false; // ikinci parmak
    this.cur = { id, card, x, y, t: now };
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
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x - c.x, y - c.y) > SLOP) c.card = -1;
  }
  /** parmak/fare kalktı (`card`: altında kalan kart, yoksa -1). Seçilen kart, yoksa -1. */
  up(id: number, card: number) {
    const c = this.cur;
    if (!c || c.id !== id) return -1;
    this.cur = null;
    return c.card >= 0 && c.card === card ? c.card : -1;
  }
  /**
   * Basılı tutma (Faz D §3.9): kart `HOLD_MS` boyunca kaymadan basılıysa kart, değilse -1. Çağıran ayrıntıyı açar ve
   * `cancel()` der: parmak kalkınca seçim olmaz.
   */
  held(now: number) {
    const c = this.cur;
    return c && c.card >= 0 && now - c.t >= HOLD_MS ? c.card : -1;
  }
  /** tüm basışı bırak (katman kapandı, seçim yapıldı) */
  cancel() {
    this.cur = null;
  }
}
