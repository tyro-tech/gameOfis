import type { GameScene } from '../scenes/GameScene';

/**
 * Karaktere özel terfi ayrıcalıkları (data/perks.json). Her terfide 3 karttan biri o personanın ayrıcalığıdır;
 * kart seviyesi `s.perks[id]` (1..max). Çarpan etkileri `GameScene.recompute`'ta, buradakiler olay/zaman etkileri.
 *
 * - story (Pınar): öldürünce 0,5 sn "story" süresi (en çok 3 sn), bu sürede hız +%20/+%30/+%40.
 * - sinir (Pınar): 8 / 6,5 / 5 sn'de bir 60 px itme dalgası, 12/18/24 hasar.
 * - tazminat (Mahmut): can %25'in altına inince %50 can; seviye kadar kez.
 * - kovacak (Mahmut): 50 px içinde 8+ düşman varken temas hasarı −%20/−%30/−%40.
 * - hotfix (İbrahim): %10/%18/%25 kritik (×2).
 * - fatura (Serkan): her 20 öldürmede +₺1/2/3 ek prim (mesai sonu `RunResult.bonus`).
 */
const lv = (s: GameScene, id: string) => s.perks[id] ?? 0;

export function perkStep(s: GameScene, dt: number) {
  const p = s.p;
  if (s.storyT > 0) s.storyT = Math.max(0, s.storyT - dt);
  const sn = lv(s, 'sinir');
  if (sn) {
    s.sinirT -= dt;
    if (s.sinirT <= 0) {
      s.sinirT = [8, 6.5, 5][sn - 1];
      const dmg = [12, 18, 24][sn - 1],
        R = 60;
      for (const e of s.en) {
        if (e.dead) continue;
        const dx = e.x - p.x,
          dy = e.y - p.y;
        if (dx * dx + dy * dy < R * R) s.hit(e, dmg, dx, dy, 'sinir', true);
      }
      s.addFx({ k: 'fring', x: p.x, y: p.y, R, T: 0.45 });
    }
  }
  const tz = lv(s, 'tazminat');
  if (tz && s.tazUsed < tz && p.hp > 0 && p.hp < p.maxHp * 0.25) {
    s.tazUsed++;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5);
    s.floatText(p.x, p.y - 26, 'TAZMİNAT!', '#ffd84d');
  }
}

/** Temas hasarı çarpanı (Beni Kim Kovacak). */
export function perkCrowd(s: GameScene) {
  const k = lv(s, 'kovacak');
  if (!k) return 1;
  const p = s.p;
  let n = 0;
  for (const e of s.en)
    if (!e.dead && Math.abs(e.x - p.x) < 50 && Math.abs(e.y - p.y) < 50 && ++n >= 8) break;
  return n >= 8 ? 1 - [0.2, 0.3, 0.4][k - 1] : 1;
}

/** Hotfix: bu vuruş kritik mi? */
export function perkCrit(s: GameScene) {
  const h = lv(s, 'hotfix');
  return h > 0 && s.rng.next() < [0.1, 0.18, 0.25][h - 1];
}

/** Öldürme anı: Story Modu süresi, Fatura Kes primi. */
export function perkKill(s: GameScene) {
  if (lv(s, 'story')) s.storyT = Math.min(3, s.storyT + 0.5);
  const f = lv(s, 'fatura');
  if (f && s.p.kills % 20 === 0) {
    s.bonusPay += f;
    if (s.p.kills % 60 === 0) s.floatText(s.p.x, s.p.y - 26, `FATURA +₺${s.bonusPay}`, '#5be0a3');
  }
}
