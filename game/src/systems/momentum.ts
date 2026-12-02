/**
 * Momentum: mesai içi gerilim yönetmeni (docs/design/dynamic-variety.md → "Çekirdek algoritma"). Left 4 Dead'in "AI Director"
 * fikrinin küçük, kuru sürümü: oyuncunun üstündeki baskıyı (can kaybı hızı, kalabalık, düşük can) "ısı"ya (0–1)
 * çevirir ve üç evreyle doğma hızını oynatır:
 *   birikme (build): çarpan 0,88 → 1,05'e ~20 sn'de tırmanır (ortalama ≈ 1: zorluk değil ritim); ısı 0,7'yi geçince
 *   doruk (peak):    en çok 6 sn tutar (ısı 0,45'in altına düşerse erken biter)
 *   nefes (relief):  6 sn ×0,85; oyuncu toparlanır, sonra yeniden birikme.
 * Boss sahnedeyken doruk boss'tur: çarpan en çok 1,0. Günlük eğilim (`dayBias`): üst üste kazananlara biraz baharat.
 * Etki bandı küçük (toplam 0,85–1,2): denge `npm run game:balance` ile ölçülür. Saf sınıf; GameScene her adımda çağırır.
 */
import { BAL } from './balance';

export type Phase = 'build' | 'peak' | 'relief';
/** Sayılar `balance.json` momentum (tau, hot, cool, build*, peakMax, relief*, min, max, dayBias). */
export const MOM = BAL.momentum;

export class Momentum {
  heat = 0;
  phase: Phase = 'build';
  phaseT = 0;
  private lastHp = 1;
  /** gözlem için: evre sayaçları (test/istatistik) */
  peaks = 0;
  constructor(private bias = 0) {}

  /** Anlık baskı (0–1): kayıp hızı (canın %6'sı/sn = tam), kalabalık oranı, düşük can. */
  static pressure(lostPerSec: number, crowd: number, hp: number) {
    const low = hp < 0.35 ? ((0.35 - hp) / 0.35) * 0.4 : 0;
    return Math.max(0, Math.min(1, (lostPerSec / 0.06) * 0.5 + crowd * 0.35 + low));
  }

  update(dt: number, hpRatio: number, crowd: number, boss: boolean) {
    const lost = Math.max(0, this.lastHp - hpRatio) / Math.max(1e-3, dt);
    this.lastHp = hpRatio;
    const p = Momentum.pressure(lost, Math.max(0, Math.min(1, crowd)), hpRatio);
    this.heat += (p - this.heat) * (1 - Math.exp(-dt / MOM.tau));
    this.phaseT += dt;
    if (this.phase === 'build' && this.heat >= MOM.hot) this.go('peak');
    else if (this.phase === 'peak' && (this.phaseT >= MOM.peakMax || this.heat < MOM.cool)) this.go('relief');
    else if (this.phase === 'relief' && this.phaseT >= MOM.relief) this.go('build');
    this.boss = boss;
  }
  private boss = false;
  /** Öğle Arası (Faz 2 R12) kapanınca: nefes evresi baştan (`MOM.relief` sn ×0,85), ısı sıfır. */
  rest() {
    this.heat = 0;
    this.go('relief');
  }
  private go(ph: Phase) {
    if (ph === 'peak') this.peaks++;
    this.phase = ph;
    this.phaseT = 0;
  }
  /** Doğma hızı çarpanı (spawn aralığı bununla bölünür). */
  get spawnMul() {
    let m: number;
    if (this.phase === 'relief') m = MOM.reliefMul;
    else if (this.phase === 'peak') m = MOM.buildTo;
    else m = MOM.buildFrom + (MOM.buildTo - MOM.buildFrom) * Math.min(1, this.phaseT / MOM.buildSecs);
    m *= 1 + this.bias;
    if (this.boss) m = Math.min(1, m);
    return Math.max(MOM.min, Math.min(MOM.max, m));
  }
}

/** Günlük eğilim: üst üste kazanılan her gün +per (`from`. günden sonra, en çok `cap`; bugün +%3, en çok +%9). */
export function dayBias(streak: number) {
  const D = MOM.dayBias;
  return Math.max(0, Math.min(D.cap, D.per * (streak - D.from)));
}
