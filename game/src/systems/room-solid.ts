/**
 * Oda fiziği (Cenk 2026-12-18: "odaya girince dışardan biri üstünden geçemesin ya da dışardan attığı şey oda içine
 * etki edemesin, anca oda içindeyken müdahale edebilsin"). Mod verisi `modes.json wallRules` (`walls.ts wallRuleOf`);
 * kural yoksa `GameScene.room` null ve hiçbir kanca çalışmaz (Hikâye, Fazla Mesai, eğitim, mülakatsız Survivor bayt
 * bayt bugünkü). Saf (Phaser yok), Vitest `room-solid.test.ts`.
 *
 * - Düşman: hareketi sonradan `slide` ile kısıtlanır (`ENEMY_BOX`, boss dahil herkes kapıdan girebilsin); oyuncuyu
 *   kovalarken duvarın ardındaysa akış alanıyla (`flow-field.ts`) kapıya yönelir. İtişme ve savurma da kayar.
 * - Görüş hattı (`sees`): oyuncu silahının isabeti, alan etkisi, hedef seçimi, temas ve boss saldırısı yalnız aradaki
 *   duvar/cam hücresinden geçmeyen doğruda işler (eşya kesmez). Mermi yer noktası duvar/cam hücresine girince söner.
 */
import { FlowField } from './flow-field';
import { ENEMY_BOX, slide, type WallGrid, type WallRule } from './walls';

/** Düşman kutusu + kayma ayarı (oyuncununkiyle aynı süzülme/alt adım). */
export const ENEMY_CFG = { ...ENEMY_BOX, nudge: 8, step: 6 } as const;
/** Mermilerin çizim yüksekliği → yer noktası farkı (kahraman `p.y - 12`'den atar, boss mermisi `p.y - 10`'a uçar). */
export const SHOT_GROUND = 10;

interface Body {
  x: number;
  y: number;
}

export class RoomSolid {
  readonly field: FlowField;
  private tmp = { x: 0, y: 0 };
  /** ölçüm: duvarda sönen mermi, engellenen isabet, kısıtlanan düşman adımı */
  readonly stat = { shot: 0, los: 0, block: 0 };

  constructor(
    readonly g: WallGrid,
    readonly rule: WallRule,
  ) {
    this.field = new FlowField(g);
  }

  get map(): string | null {
    return this.rule.map ?? null;
  }

  /** (ax, ay) → (bx, by) yer noktaları arasında duvar/cam yok mu. `shots` kapalıysa hep true. */
  sees(ax: number, ay: number, bx: number, by: number): boolean {
    if (!this.rule.shots) return true;
    const ok = this.g.clear(ax, ay, bx, by);
    if (!ok) this.stat.los++;
    return ok;
  }

  /** Mermi yer noktası duvar/cam hücresinde mi (söner). */
  wallAt(x: number, y: number): boolean {
    return !!this.rule.shots && this.g.solidAt(x, y);
  }

  /** Oyuncu ayağı (px, py), simülasyon saati t: akış alanını tazele (hücre değişince, en sık `minDt`). */
  step(px: number, py: number, t: number) {
    if (this.rule.enemies) this.field.update(px, py, t);
  }

  /** Oyuncuyu kovalayan (x, y)'deki düşmanın ara hedefi; doğrudan yol varsa null. */
  steer(x: number, y: number): { x: number; y: number } | null {
    if (!this.rule.enemies) return null;
    return this.field.toward(x, y, this.tmp) ? this.tmp : null;
  }

  /** Düşman (ox, oy)'dan bugünkü yerine yürüdü: aynı yolu duvar/eşyaya kayarak yeniden yürü. Tıkanan eksen bitleri. */
  move(e: Body, ox: number, oy: number): number {
    if (!this.rule.enemies) return 0;
    const dx = e.x - ox,
      dy = e.y - oy;
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || (dx === 0 && dy === 0)) return 0;
    e.x = ox;
    e.y = oy;
    const b = slide(this.g, e, dx, dy, ENEMY_CFG);
    if (b) this.stat.block++;
    return b;
  }

  /** İtme (itişme, savurma): `e`'yi (dx, dy) kaydır, duvardan geçirme. */
  push(e: Body, dx: number, dy: number): number {
    if (!this.rule.enemies) {
      e.x += dx;
      e.y += dy;
      return 0;
    }
    return slide(this.g, e, dx, dy, ENEMY_CFG);
  }

  /**
   * Seken tepsi duvar/camdan seker: (ox, oy)'dan (t.x, t.y)'ye gelirken yer noktası katı hücreye girdiyse eski yere
   * döner, geçtiği eksenin hızı ters. Sektiyse true.
   */
  bounce(
    t: { x: number; y: number; vx: number; vy: number },
    ox: number,
    oy: number,
    ground = SHOT_GROUND,
  ): boolean {
    if (!this.wallAt(t.x, t.y + ground)) return false;
    const fx = this.g.solidAt(t.x, oy + ground),
      fy = this.g.solidAt(ox, t.y + ground);
    if (fx || !fy) t.vx = -t.vx;
    if (fy || !fx) t.vy = -t.vy;
    t.x = ox;
    t.y = oy;
    return true;
  }
}

/** Kural varsa oda fiziği, yoksa null (GameScene `room`). */
export function makeRoom(g: WallGrid | undefined, rule: WallRule | null): RoomSolid | null {
  return g && rule && (rule.enemies || rule.shots) ? new RoomSolid(g, rule) : null;
}

/**
 * Sahne yardımcısı: kahraman (ya da `from`) `e`'ye ulaşabilir mi. `room` yoksa (kural kapalı, test sahnesi) hep true.
 */
export function reach(s: { room?: RoomSolid | null; p: Body }, e: Body, from?: Body | null): boolean {
  const rm = s.room;
  if (!rm) return true;
  const f = from ?? s.p;
  return rm.sees(f.x, f.y, e.x, e.y);
}
