/**
 * Kahraman ölüm anı (T24, Cenk 2026-12-12 "Evet, ekle"). Saf modül: Phaser yok, rastgelelik yok (Vitest
 * `hero-death.test.ts`).
 *
 * Can bitip ikinci şans (`p.revive`) da kalmayınca tutanak hemen açılmaz: önce kahramanın `<spr>_death_*` kareleri
 * oynar (atlasta 7 kare, 12 fps ≈ 0,6 sn), son karede `hold` sn durur, sonra mevcut mesai sonu akışı (`GameScene.end`)
 * değişmeden çalışır. Bu sürede dünya (düşman, mermi, saat, hasar) ve girdi donuktur; `GameScene.step` yalnız bu
 * sayacı ilerletir. Kare sayısı 0 ise (atlasta ölüm karesi olmayan persona, ör. Murat Bey) animasyon atlanır: idle'a
 * düşmez, tutanak hemen açılır.
 *
 * Zaman simülasyon saniyesi: headless testlerde `step(dt)` ile, `manual` kipte ayrıca gerçek kare süresiyle ilerler;
 * ikisi aynı sayaca yazar, `done` bir kez döner.
 */
export const DEATH = {
  /** atlas animasyonu ile aynı (BootScene `fps.death`) */
  fps: 12,
  /** son karede bekleme (sn) */
  hold: 0.4,
} as const;

export interface Dying {
  /** geçen süre (sn) */
  t: number;
  /** ölüm karesi sayısı (> 0) */
  n: number;
  /** süre doldu, mesai sonu çağrıldı (son kare ekranda kalır) */
  done: boolean;
}

/** Ölüm anı başlat; kare yoksa (ya da sayı bozuksa) null: animasyon atlanır. */
export function deathStart(frames: number): Dying | null {
  return Number.isFinite(frames) && frames > 0 ? { t: 0, n: Math.floor(frames), done: false } : null;
}

/** Toplam süre (sn): kareler + son karede bekleme. */
export function deathLen(d: Pick<Dying, 'n'>) {
  return d.n / DEATH.fps + DEATH.hold;
}

/** Sayacı ilerlet; süre bu çağrıda dolduysa true (bir kez). Bozuk dt (NaN, negatif) sayılmaz. */
export function deathStep(d: Dying, dt: number) {
  if (d.done) return false;
  if (Number.isFinite(dt) && dt > 0) d.t += dt;
  if (d.t < deathLen(d)) return false;
  d.done = true;
  return true;
}

/** Ekrandaki kare indisi (0..n-1); son karede kalır. */
export function deathFrame(d: Dying) {
  return Math.max(0, Math.min(d.n - 1, Math.floor(d.t * DEATH.fps)));
}
