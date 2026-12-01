import type { Enemy, GameScene } from '../scenes/GameScene';

/**
 * Ofis böcekleri davranışı (docs/design/content-plan-v3.md §5). GameScene her adımda `bugsPre` çağırır, düşman
 * hareketinde `bugSpeed`/`bugSteer`, temas anında `tryLatch` kullanır; dirilme `hit()` içinde.
 *
 * - Kadrolu Hamamböceği (`hamam`): sıçrayarak koşar (hız dalgalanır), yavaşlatmaya bağışık, ölünce bir kez %50 canla kalkar.
 * - Fitne Fücur (`fitne`): S çizer; 50 px içindeki düşmanları kışkırtır (+%25 hız); arkasında 3 sn kalan dedikodu izi
 *   bırakır, üstüne basarsan ×0,75 yavaşlarsın.
 * - Ticket Kenesi (`kene`): sana yapışır (en çok 3); yapışan başına ×0,85 hız ve saniyede 2 hasar. Tek vuruşta düşer.
 */
export interface Trail {
  x: number;
  y: number;
  t: number;
}
export const TRAIL_LIFE = 3;
const MAX_LATCH = 3;

export function bugsPre(s: GameScene, dt: number) {
  for (const q of s.trail) q.t -= dt;
  s.trail = s.trail.filter((q) => q.t > 0);
  for (const f of s.en) {
    if (f.type !== 'fitne' || f.dead) continue;
    f.dropT = (f.dropT ?? 0) - dt;
    if (f.dropT <= 0) {
      f.dropT = 0.45;
      s.trail.push({ x: f.x, y: f.y, t: TRAIL_LIFE });
    }
    for (const e of s.en)
      if (e !== f && !e.dead && !e.boss && Math.abs(e.x - f.x) < 50 && Math.abs(e.y - f.y) < 40)
        e.buffT = 0.3;
  }
  const p = s.p;
  let slow = 1,
    n = 0;
  for (const q of s.trail)
    if (Math.abs(q.x - p.x) < 9 && Math.abs(q.y - p.y) < 7) {
      slow = 0.75;
      break;
    }
  for (const e of s.en) if (e.latched && !e.dead) n++;
  slow *= Math.max(0.55, 1 - 0.15 * n);
  s.bugSlow = slow;
  s.latched = n;
  if (n && s.ultiShield <= 0) {
    const d = 2 * n * dt * p.dtk;
    p.hp -= d;
    s.ultiBar?.onTouch(d); // sürekli (adım başı): tavan saniye başına
    s.killer = 'kene';
  }
}

/** Düşman hız çarpanı (hamamböceği sıçraması, fitne kışkırtması). */
export function bugSpeed(e: Enemy, slowed: boolean) {
  let m = slowed && e.type !== 'hamam' ? 0.55 : 1;
  if ((e.buffT ?? 0) > 0) m *= 1.25;
  if (e.type === 'hamam') m *= 0.35 + 1.6 * Math.max(0, Math.sin(e.anim * 5 + e.ph));
  return m;
}

/** Fitne'nin S çizmesi: hıza dik yönde salınım ekler. */
export function bugSteer(e: Enemy, dx: number, dy: number, v: [number, number]) {
  if (e.type !== 'fitne') return v;
  const w = Math.sin(e.anim * 4 + e.ph) * 26;
  return [v[0] - dy * w, v[1] + dx * w] as [number, number];
}

/** Kene temas edince yapışır (sınır dolu değilse). */
export function tryLatch(s: GameScene, e: Enemy) {
  if (e.type !== 'kene' || e.latched || s.latched >= MAX_LATCH) return;
  e.latched = true;
  e.lx = e.x - s.p.x;
  e.ly = e.y - s.p.y;
  s.latched++;
  s.floatText(e.x, e.y - 14, 'YAPIŞTI', '#d9505a');
  if (s.rng.next() < 0.5) s.enemySay(e);
}

/** Hamamböceği dirilmesi: true dönerse ölmez. */
export function tryRevive(s: GameScene, e: Enemy) {
  if (e.type !== 'hamam' || e.revived) return false;
  e.revived = true;
  e.hp = e.maxhp * 0.5;
  s.floatText(e.x, e.y - 22, 'KADROLU!', '#e6b422');
  s.enemySay(e, 'Ben ölmem, kadroluyum.');
  return true;
}
